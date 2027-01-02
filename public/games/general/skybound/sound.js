// Studio WAV SFX (sound-effects skill) + procedural Web Audio fallback, routed via KAMPAI.sound.
window.SkySound = class SkySound {
  constructor() {
    this.ctx = null;
    this.noise = null;
    this.buffers = new Map();
    this.loading = false;
  }

  static WAV_IDS = [
    'jump', 'double_jump', 'land', 'dash', 'slash', 'skill',
    'hit', 'crit', 'hurt', 'coin', 'boom', 'seal_ok', 'seal_wrong', 'level_up',
  ];

  start(zone) {
    const Type = window.AudioContext || window.webkitAudioContext;
    KAMPAI.sound.unlock();
    if (Type && !this.ctx) {
      const c = (this.ctx = new Type());
      this.noise = c.createBuffer(1, Math.round(c.sampleRate * 0.6), c.sampleRate);
      const a = this.noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = 2 * Math.random() - 1;
      this._preloadWavs();
    }
    this.ctx?.resume().catch(() => {});
    this.change(zone);
  }

  _preloadWavs() {
    if (this.loading || !this.ctx || typeof fetch !== 'function') return;
    this.loading = true;
    for (const id of SkySound.WAV_IDS) {
      fetch(`sfx/${id}.wav`)
        .then(r => (r.ok ? r.arrayBuffer() : null))
        .then(ab => (ab && this.ctx ? this.ctx.decodeAudioData(ab) : null))
        .then(buf => { if (buf) this.buffers.set(id, buf); })
        .catch(() => {});
    }
  }

  change(zone) {
    KAMPAI.sound.bgmStop();
    KAMPAI.sound.defaultBgm(['warm', 'adventure', 'boss'][zone] || 'warm');
    KAMPAI.sound.bgmStart();
  }

  _isMuted() {
    if (typeof KAMPAI?.sound?.isSfxEnabled === 'function' && !KAMPAI.sound.isSfxEnabled()) return true;
    return !!document.getElementById('kbtn-sfx')?.classList.contains('off');
  }

  _playWav(id, gain = 0.85, rateJitter = 0.05) {
    const c = this.ctx;
    const buf = this.buffers.get(id);
    if (!c || !buf) return false;
    const vol = (typeof KAMPAI?.sound?.getSfxVolume === 'function' ? KAMPAI.sound.getSfxVolume() : 1) * gain;
    if (vol <= 0.001) return true;
    try {
      const src = c.createBufferSource();
      src.buffer = buf;
      if (rateJitter > 0) src.playbackRate.value = 1 + (Math.random() * 2 - 1) * rateJitter;
      const g = c.createGain();
      g.gain.value = Math.min(1.0, vol);
      src.connect(g).connect(c.destination);
      src.start(c.currentTime);
      return true;
    } catch {
      return false;
    }
  }

  play(event, x, y, n, crit) {
    const c = this.ctx;
    if (!c || this._isMuted()) return;

    // Prefer studio WAV SFX when decoded
    const wavMap = {
      jump: n ? 'double_jump' : 'jump',
      land: 'land',
      dash: 'dash',
      cast: n === 'cut' ? 'slash' : 'skill',
      hit: crit ? 'crit' : 'hit',
      hurt: 'hurt',
      coin: 'coin',
      boom: 'boom',
      kill: 'crit',
      seal_ok: 'seal_ok',
      seal_wrong: 'seal_wrong',
      bell: 'level_up',
      treasure: 'seal_ok',
      level: 'level_up',
      heal: 'seal_ok',
      upgrade: 'level_up',
    };
    const wid = wavMap[event];
    if (wid && this._playWav(wid, event === 'coin' ? 0.65 : 0.88, event === 'hit' || event === 'cast' ? 0.07 : 0.03)) {
      return;
    }

    // Procedural Web Audio fallback
    const vol = typeof KAMPAI?.sound?.getSfxVolume === 'function' ? KAMPAI.sound.getSfxVolume() : 1;
    function pulse(type, from, to, duration, strength, noise) {
      const node = noise ? c.createBufferSource() : c.createOscillator();
      const g = c.createGain();
      const t = c.currentTime;
      let pitch;
      if (noise) {
        node.buffer = noise;
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.Q.value = 1.7;
        node.connect(f).connect(g);
        pitch = f.frequency;
      } else {
        node.type = type;
        node.connect(g);
        pitch = node.frequency;
      }
      pitch.setValueAtTime(from, t);
      pitch.exponentialRampToValueAtTime(to, t + duration);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(strength * vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      g.connect(c.destination);
      node.start(t);
      node.stop(t + duration);
    }
    const air = (a, b, t, g) => pulse('', a, b, t, g, this.noise);
    switch (event) {
      case 'jump': pulse('sine', n ? 480 : 225, n ? 1160 : 640, 0.19, 0.09); break;
      case 'land': air(510, 100, 0.12, 0.18); break;
      case 'dash': air(120, 2400, 0.27, 0.42); break;
      case 'cast': air(n === 'cut' ? 4700 : 2600, 245, n === 'cut' ? 0.19 : 0.42, 0.54); break;
      case 'hit': air(1200, 78, 0.17, 0.56); pulse('triangle', crit ? 243 : 164, 44, 0.17, 0.19); break;
      case 'hurt': pulse('sawtooth', 175, 46, 0.21, 0.08); break;
      case 'coin': pulse('sine', 1170, 1800, 0.091, 0.058); break;
      case 'boom': air(480, 51, 0.54, 0.67); pulse('sine', 130, 32, 0.43, 0.28); break;
      case 'warn': pulse('triangle', 248, 125, 0.54, 0.12); break;
      case 'kill': air(1650, 230, 0.31, 0.36); break;
      case 'seal_wrong': pulse('sawtooth', 220, 150, 0.18, 0.10); break;
      case 'seal_ok': case 'bell': case 'treasure': case 'heal': case 'upgrade': case 'level':
        KAMPAI.sound.correct();
        break;
    }
  }
};
