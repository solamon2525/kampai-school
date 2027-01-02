/* sound.js — Road Blitz v3.0 Studio WAV SFX (14 clips, -19.3 LUFS) + Engine Purr + Audio v2 */
(function (global) {
  'use strict';

  var SFX_KEYS = [
    'steer', 'fuel', 'nearmiss', 'gate_ok', 'gate_wrong', 'nitro',
    'fever', 'oil', 'shield_hit', 'crash', 'boss_warn', 'stage_clear', 'countdown', 'click'
  ];

  function RoadSound() {
    this.ctx = null;
    this.buffers = {};
    this.loaded = false;
    this.loading = false;
    this.engineOsc = null;
    this.engineSub = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.engineActive = false;
  }

  RoadSound.prototype.isMuted = function () {
    try {
      if (global.KAMPAI && global.KAMPAI.sound) {
        if (global.KAMPAI.sound.muted || global.KAMPAI.sound.sfxMuted) return true;
        if (typeof global.KAMPAI.sound.isMuted === 'function' && global.KAMPAI.sound.isMuted()) return true;
      }
      var btn = document.getElementById('kampai-snd');
      if (btn && (btn.getAttribute('aria-pressed') === 'false' || btn.dataset.muted === '1' || btn.classList.contains('muted'))) {
        return true;
      }
    } catch (e) {}
    return false;
  };

  RoadSound.prototype.ensureCtx = function () {
    if (!this.ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) {}
    }
    return this.ctx;
  };

  RoadSound.prototype.preload = function () {
    if (this.loaded || this.loading) return;
    this.loading = true;
    var self = this;
    var ctx = this.ensureCtx();
    if (!ctx || typeof fetch !== 'function') { this.loading = false; return; }
    var left = SFX_KEYS.length;
    SFX_KEYS.forEach(function (k) {
      fetch('sfx/' + k + '.wav')
        .then(function (r) { return r.ok ? r.arrayBuffer() : null; })
        .then(function (ab) { return ab ? ctx.decodeAudioData(ab) : null; })
        .then(function (buf) { if (buf) self.buffers[k] = buf; })
        .catch(function () {})
        .finally(function () {
          left--;
          if (left <= 0) { self.loaded = true; self.loading = false; }
        });
    });
  };

  RoadSound.prototype.unlock = function () {
    this.ensureCtx();
    this.preload();
    try {
      if (global.KAMPAI && global.KAMPAI.sound) {
        global.KAMPAI.sound.unlock();
        global.KAMPAI.sound.defaultBgm('arcade');
      }
    } catch (e) {}
  };

  RoadSound.prototype.play = function (key, vol, rate) {
    if (this.isMuted()) return;
    var ctx = this.ensureCtx();
    if (!ctx) return;
    var buf = this.buffers[key];
    if (buf) {
      try {
        var src = ctx.createBufferSource();
        var g = ctx.createGain();
        src.buffer = buf;
        src.playbackRate.value = rate || 1;
        g.gain.value = vol !== undefined ? vol : 0.72;
        src.connect(g);
        g.connect(ctx.destination);
        src.start(0);
        return;
      } catch (e) {}
    }
    try {
      if (global.KAMPAI && global.KAMPAI.sound) {
        if (key === 'fuel' || key === 'gate_ok') global.KAMPAI.sound.correct();
        else if (key === 'gate_wrong' || key === 'oil') global.KAMPAI.sound.wrong();
        else if (key === 'stage_clear') global.KAMPAI.sound.victory();
      }
    } catch (e) {}
  };

  RoadSound.prototype.startEngine = function () {
    if (this.engineActive) return;
    var ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      var osc = ctx.createOscillator();
      var sub = ctx.createOscillator();
      var filter = ctx.createBiquadFilter();
      var gain = ctx.createGain();
      osc.type = 'sawtooth';
      sub.type = 'triangle';
      osc.frequency.setValueAtTime(58, ctx.currentTime);
      sub.frequency.setValueAtTime(29, ctx.currentTime);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(200, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      osc.connect(filter);
      sub.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      sub.start();
      this.engineOsc = osc;
      this.engineSub = sub;
      this.engineFilter = filter;
      this.engineGain = gain;
      this.engineActive = true;
    } catch (e) {}
  };

  RoadSound.prototype.updateEngine = function (speedRatio, active) {
    if (!this.engineActive || !this.ctx || !this.engineGain) return;
    var t = this.ctx.currentTime;
    var muted = this.isMuted() || !active;
    var r = Math.max(0, Math.min(1.5, speedRatio));
    try {
      this.engineGain.gain.setTargetAtTime(muted ? 0.0001 : (0.016 + r * 0.016), t, 0.08);
      this.engineOsc.frequency.setTargetAtTime(52 + r * 72, t, 0.08);
      this.engineSub.frequency.setTargetAtTime((52 + r * 72) * 0.5, t, 0.08);
      this.engineFilter.frequency.setTargetAtTime(175 + r * 280, t, 0.08);
    } catch (e) {}
  };

  RoadSound.prototype.stopEngine = function () {
    if (!this.engineActive) return;
    this.engineActive = false;
    try {
      if (this.engineGain && this.ctx) this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.03);
      if (this.engineOsc) { this.engineOsc.stop(); this.engineOsc.disconnect(); }
      if (this.engineSub) { this.engineSub.stop(); this.engineSub.disconnect(); }
      if (this.engineFilter) this.engineFilter.disconnect();
      if (this.engineGain) this.engineGain.disconnect();
    } catch (e) {}
    this.engineOsc = null;
    this.engineSub = null;
    this.engineFilter = null;
    this.engineGain = null;
  };

  RoadSound.prototype.speakThai = function (text) {
    if (this.isMuted() || !text) return;
    try {
      if (global.KAMPAI && global.KAMPAI.sound && typeof global.KAMPAI.sound.speak === 'function') {
        global.KAMPAI.sound.speak(text, 'th-TH');
      }
    } catch (e) {}
  };

  RoadSound.prototype.setBgmPreset = function (preset) {
    try {
      if (global.KAMPAI && global.KAMPAI.sound) {
        global.KAMPAI.sound.defaultBgm(preset || 'arcade');
      }
    } catch (e) {}
  };

  RoadSound.prototype.setBgmIntensity = function (v) {
    try {
      if (global.KAMPAI && global.KAMPAI.sound && typeof global.KAMPAI.sound.setBgmIntensity === 'function') {
        global.KAMPAI.sound.setBgmIntensity(Math.max(0, Math.min(1, v)));
      }
    } catch (e) {}
  };

  RoadSound.prototype.bgmStart = function () {
    try {
      if (global.KAMPAI && global.KAMPAI.sound) global.KAMPAI.sound.bgmStart();
    } catch (e) {}
  };

  RoadSound.prototype.bgmStop = function () {
    try {
      if (global.KAMPAI && global.KAMPAI.sound) global.KAMPAI.sound.bgmStop();
    } catch (e) {}
  };

  global.RoadSound = RoadSound;
})(typeof window !== 'undefined' ? window : globalThis);
