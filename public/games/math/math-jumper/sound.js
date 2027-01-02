/* sound.js — Math Jumper v4.0 Studio WAV SFX (14 clips, -19.7 LUFS) + Audio v2 */
(function (global) {
  'use strict';

  var SFX_KEYS = [
    'jump', 'land', 'spring', 'correct', 'streak', 'fever', 'rocket',
    'coin', 'shield', 'shield_save', 'wrong', 'milestone', 'victory', 'click'
  ];

  function JumperSound() {
    this.ctx = null;
    this.buffers = {};
    this.loaded = false;
    this.loading = false;
  }

  JumperSound.prototype.isMuted = function () {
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

  JumperSound.prototype.ensureCtx = function () {
    if (!this.ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) {}
    }
    return this.ctx;
  };

  JumperSound.prototype.preload = function () {
    if (this.loaded || this.loading) return;
    this.loading = true;
    var self = this;
    var ctx = this.ensureCtx();
    if (!ctx || typeof fetch !== 'function') { this.loading = false; return; }
    var left = SFX_KEYS.length;
    SFX_KEYS.forEach(function (k) {
      fetch('./sfx/' + k + '.wav')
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

  JumperSound.prototype.unlock = function () {
    this.ensureCtx();
    this.preload();
    try {
      if (global.KAMPAI && global.KAMPAI.sound && typeof global.KAMPAI.sound.unlock === 'function') {
        global.KAMPAI.sound.unlock();
      }
    } catch (e) {}
  };

  JumperSound.prototype.play = function (key, vol, rate) {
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
    // Lightweight Audio v2 fallback before WAV decode finishes
    try {
      if (global.KAMPAI && global.KAMPAI.sound) {
        if (key === 'correct' || key === 'streak') global.KAMPAI.sound.correct();
        else if (key === 'wrong') global.KAMPAI.sound.wrong();
        else if (key === 'jump' || key === 'spring') global.KAMPAI.sound.jump();
        else if (key === 'coin') global.KAMPAI.sound.coin();
        else if (key === 'victory') global.KAMPAI.sound.victory();
      }
    } catch (e) {}
  };

  global.JumperSound = JumperSound;
})(typeof window !== 'undefined' ? window : globalThis);
