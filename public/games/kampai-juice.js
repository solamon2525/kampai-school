/* Kampai School Shared Game Feel Engine v2.0.0 - zero-dependency IIFE */
(function () {
  'use strict';

  var TWO_PI = Math.PI * 2;
  var KEY_SHAKE = 'kampai_reduce_shake';
  var KEY_FLASH = 'kampai_reduce_flash';
  var COLORS = ['#facc15', '#38bdf8', '#fb7185', '#4ade80', '#a78bfa', '#fb923c'];
  var hasOwn = Object.prototype.hasOwnProperty;

  // Tier specs pinned verbatim to contract
  var TIERS = {
    small:  { trauma: 0.15, hitStop: 0,     particles: 4,  flash: false, shape: 'spark',    scale: 1.0,  popSx: 1.08, popSy: 0.94 },
    medium: { trauma: 0.40, hitStop: 0.045, particles: 10, flash: true,  shape: 'star',     scale: 1.15, popSx: 1.20, popSy: 0.85 },
    large:  { trauma: 0.78, hitStop: 0.11,  particles: 28, flash: true,  shape: 'confetti', scale: 1.40, popSx: 1.32, popSy: 0.75 }
  };

  var SHAPES = {
    spark:    { s0: 140, s1: 190, vy0: 0,    sz0: 4, sz1: 3, end: 0.5, rel: 0, l0: 0.28, l1: 0.24, g: 280, d: 0.93, vr: 0,  ang: 1 },
    star:     { s0: 90,  s1: 140, vy0: -35,  sz0: 6, sz1: 5, end: 1,   rel: 0, l0: 0.50, l1: 0.35, g: 240, d: 0.96, vr: 9,  ang: 0 },
    ring:     { s0: 0,   s1: 0,   vy0: 0,    sz0: 8, sz1: 0, end: 3.4, rel: 1, l0: 0.42, l1: 0,    g: 0,   d: 1,    vr: 0,  ang: 0 },
    confetti: { s0: 110, s1: 190, vy0: -120, sz0: 5, sz1: 3, end: 0.7, rel: 1, l0: 0.85, l1: 0.45, g: 340, d: 0.95, vr: 14, ang: 0 },
    dust:     { s0: 25,  s1: 55,  vy0: -20,  sz0: 5, sz1: 5, end: 1.9, rel: 1, l0: 0.45, l1: 0.35, g: -20, d: 0.91, vr: 0,  ang: 0 }
  };

  // Precomputed unit 5-point star vertices (zero trig inside draw loop)
  var STAR_PTS = [];
  for (var si = 0; si < 10; si++) {
    var sa = -Math.PI / 2 + si * (Math.PI / 5);
    var sr = si % 2 === 0 ? 1 : 0.45;
    STAR_PTS.push(Math.cos(sa) * sr, Math.sin(sa) * sr);
  }

  function clamp01(v) { return v <= 0 ? 0 : (v >= 1 ? 1 : v); }
  function wave(t, s) { return 0.6 * Math.sin(t * 11 + s) + 0.4 * Math.sin(t * 23 + s * 2); }
  function joinTf(base, extra) { return base ? base + ' ' + extra : extra; }

  function nowMs() {
    var p = (typeof window !== 'undefined' && window.performance) || (typeof performance !== 'undefined' && performance);
    return (p && typeof p.now === 'function') ? p.now() : Date.now();
  }

  function readFlag(k) {
    try { return typeof localStorage !== 'undefined' && localStorage.getItem(k) === '1'; }
    catch (e) { return false; }
  }
  function writeFlag(k, v) {
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(k, v ? '1' : '0'); }
    catch (e) { /* storage unavailable */ }
  }
  function reducedMotion() {
    try {
      return typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
        Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }
  function sched(fn) {
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      return { id: window.requestAnimationFrame(fn), raf: true };
    }
    return { id: setTimeout(fn, 16), raf: false };
  }
  function cancelSched(h) {
    if (!h) return;
    if (h.raf && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(h.id);
    } else {
      clearTimeout(h.id);
    }
  }

  var _reduceShake = readFlag(KEY_SHAKE);
  var _reduceFlash = readFlag(KEY_FLASH);
  var _trauma = 0, _shakeTime = 0;
  var _hitStopId = 0, _hitStops = [];
  var _flashTimes = [], _flashEl = null, _flashTimer = null;
  var _elEffects = [], _floats = [];

  function shakeOff() { return _reduceShake || reducedMotion(); }
  function flashOff() { return _reduceFlash || reducedMotion(); }

  var ease = {
    outBack: function (k) {
      if (k <= 0) return 0;
      if (k >= 1) return 1;
      k -= 1;
      return 1 + 2.70158 * k * k * k + 1.70158 * k * k;
    },
    outCubic: function (k) { k = 1 - clamp01(k); return 1 - k * k * k; },
    inCubic: function (k) { k = clamp01(k); return k * k * k; },
    outBounce: function (k) {
      k = clamp01(k);
      var n = 7.5625, d = 2.75;
      if (k < 1 / d) return n * k * k;
      if (k < 2 / d) { k -= 1.5 / d; return n * k * k + 0.75; }
      if (k < 2.5 / d) { k -= 2.25 / d; return n * k * k + 0.9375; }
      k -= 2.625 / d;
      return n * k * k + 0.984375;
    },
    inOutSine: function (k) { return (1 - Math.cos(Math.PI * clamp01(k))) / 2; }
  };

  function addTrauma(amount) {
    if (shakeOff()) { _trauma = 0; return 0; }
    var n = Number(amount);
    if (!isFinite(n)) return _trauma;
    _trauma = clamp01(_trauma + n);
    return _trauma;
  }

  function sampleCamera(dtSec, opts) {
    if (shakeOff()) { _trauma = 0; return { offsetX: 0, offsetY: 0, roll: 0, trauma: 0 }; }
    var o = opts || {};
    var dt = Number(dtSec);
    if (!isFinite(dt) || dt < 0) dt = 0;
    _shakeTime += dt;
    if (dt > 0 && _trauma > 0) _trauma = Math.max(0, _trauma - (o.decay === undefined ? 1.25 : o.decay) * dt);
    if (_trauma === 0) return { offsetX: 0, offsetY: 0, roll: 0, trauma: 0 };
    var mag = _trauma * _trauma;
    return {
      offsetX: (o.maxOffsetX === undefined ? 12 : o.maxOffsetX) * mag * wave(_shakeTime, 1.7),
      offsetY: (o.maxOffsetY === undefined ? 9 : o.maxOffsetY) * mag * wave(_shakeTime, 4.3),
      roll: (o.maxRoll === undefined ? 0.08 : o.maxRoll) * mag * wave(_shakeTime, 9.1),
      trauma: _trauma
    };
  }

  function cancelEl(el) {
    for (var i = _elEffects.length - 1; i >= 0; i--) {
      if (_elEffects[i].el === el) {
        var e = _elEffects.splice(i, 1)[0];
        cancelSched(e.frame);
        try { el.style.transform = e.base; } catch (err) { /* detached */ }
      }
    }
  }

  function runElEffect(el, initTf, durMs, render) {
    cancelEl(el);
    var base = el.style.transform || '';
    var start = nowMs();
    var entry = { el: el, base: base, frame: null };
    _elEffects.push(entry);
    el.style.transform = joinTf(base, initTf);
    function step() {
      var idx = _elEffects.indexOf(entry);
      if (idx === -1) return;
      var elapsed = nowMs() - start;
      if (elapsed >= durMs) {
        _elEffects.splice(idx, 1);
        el.style.transform = base;
        return;
      }
      el.style.transform = joinTf(base, render(elapsed, elapsed / durMs));
      entry.frame = sched(step);
    }
    entry.frame = sched(step);
  }

  function shakeElement(el, traumaAmount) {
    if (!el || !el.style || shakeOff()) return;
    var raw = traumaAmount === undefined ? 0.45 : Number(traumaAmount);
    if (!isFinite(raw) || raw <= 0) return;
    var t0 = clamp01(raw);
    var durMs = Math.min(420, Math.max(120, t0 * 400));
    var m0 = t0 * t0;
    var initTf = 'translate(' + (10 * m0 * wave(0.05, 2.1)).toFixed(2) + 'px,' +
      (7 * m0 * wave(0.05, 5.3)).toFixed(2) + 'px)';
    runElEffect(el, initTf, durMs, function (elapsed, k) {
      var mag = (t0 * (1 - k)) * (t0 * (1 - k));
      var sec = elapsed / 1000;
      return 'translate(' + (10 * mag * wave(sec, 2.1)).toFixed(2) + 'px,' +
        (7 * mag * wave(sec, 5.3)).toFixed(2) + 'px) rotate(' + (3.5 * mag * wave(sec, 8.7)).toFixed(2) + 'deg)';
    });
  }

  function popElement(el, opts) {
    if (!el || !el.style || reducedMotion()) return;
    var o = opts || {};
    var sx = o.sx === undefined ? 1.22 : o.sx;
    var sy = o.sy === undefined ? 0.82 : o.sy;
    var durMs = o.durMs === undefined ? 240 : Math.max(16, o.durMs);
    runElEffect(el, 'scale(' + sx + ', ' + sy + ')', durMs, function (_, k) {
      var e = ease.outBack(k);
      return 'scale(' + (sx + (1 - sx) * e).toFixed(3) + ', ' + (sy + (1 - sy) * e).toFixed(3) + ')';
    });
  }

  function hitStop(durationSec, slowScale) {
    var id = ++_hitStopId;
    var dur = durationSec === undefined ? 0.06 : Number(durationSec);
    if (!isFinite(dur) || dur <= 0) return id;
    var scale = slowScale === undefined ? 0.05 : Number(slowScale);
    scale = isFinite(scale) ? clamp01(scale) : 0.05;
    var now = nowMs();
    var endMs = now + Math.min(1.0, dur) * 1000;
    for (var i = _hitStops.length - 1; i >= 0; i--) {
      if (_hitStops[i].endMs <= now) _hitStops.splice(i, 1);
    }
    _hitStops.push({ endMs: endMs, scale: scale });
    return id;
  }

  function getTimeScale(explicitNow) {
    var hasExplicit = explicitNow !== undefined && explicitNow !== null;
    var now = hasExplicit ? Number(explicitNow) : nowMs();
    var min = 1;
    for (var i = _hitStops.length - 1; i >= 0; i--) {
      var h = _hitStops[i];
      if (h.endMs <= now) {
        if (!hasExplicit) _hitStops.splice(i, 1);
      } else if (h.scale < min) {
        min = h.scale;
      }
    }
    return min;
  }

  function createSpringScale(opts) {
    var o = opts || {};
    var stiffness = o.stiffness === undefined ? 220 : o.stiffness;
    var damping = o.damping === undefined ? 14 : o.damping;
    var sx = 1, sy = 1, vx = 0, vy = 0;
    return {
      trigger: function (tx, ty) {
        if (reducedMotion()) return;
        sx = tx === undefined ? 1.25 : tx;
        sy = ty === undefined ? 0.75 : ty;
        vx = 0; vy = 0;
      },
      update: function (dtSec) {
        var rem = Number(dtSec);
        if (!isFinite(rem) || rem <= 0) return { sx: sx, sy: sy };
        if (rem > 0.25) rem = 0.25;
        while (rem > 0) {
          var h = rem > 0.016 ? 0.016 : rem;
          vx += (-stiffness * (sx - 1) - damping * vx) * h;
          vy += (-stiffness * (sy - 1) - damping * vy) * h;
          sx += vx * h; sy += vy * h;
          rem -= h;
        }
        if (Math.abs(sx - 1) + Math.abs(sy - 1) + Math.abs(vx) + Math.abs(vy) < 0.002) {
          sx = 1; sy = 1; vx = 0; vy = 0;
        }
        return { sx: sx, sy: sy };
      },
      reset: function () { sx = 1; sy = 1; vx = 0; vy = 0; }
    };
  }

  function createParticlePool(capacity) {
    var cap = Math.floor(Number(capacity));
    if (!isFinite(cap) || cap < 1) cap = 120;
    var items = new Array(cap);
    for (var i = 0; i < cap; i++) {
      items[i] = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0, size: 4, sizeEnd: 0, rot: 0, vRot: 0, gravity: 0, drag: 0.96, color: '#facc15', shape: 'spark' };
    }
    var cursor = 0, active = 0;

    function spawn(x, y, opts) {
      var o = opts;
      var count = (o && o.count !== undefined) ? Math.floor(o.count) : 8;
      if (count <= 0) return;
      var shape = (o && o.shape && hasOwn.call(SHAPES, o.shape)) ? o.shape : 'spark';
      var cfg = SHAPES[shape];
      var palette = (o && o.colors && o.colors.length) ? o.colors : COLORS;
      var fixedColor = (o && o.color) ? o.color : null;
      var baseAng = (o && o.angle !== undefined) ? o.angle : 0;
      var spread = (o && o.spread !== undefined) ? o.spread : TWO_PI;

      for (var n = 0; n < count; n++) {
        var p = items[cursor];
        cursor = (cursor + 1) % cap;
        if (!p.active) { p.active = true; active++; }
        var ang = baseAng + (Math.random() - 0.5) * spread;
        var spd = (o && o.speed !== undefined) ? o.speed : (cfg.s0 + Math.random() * cfg.s1);
        p.x = x; p.y = y; p.shape = shape;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd + cfg.vy0;
        p.rot = cfg.ang ? ang : Math.random() * TWO_PI;
        p.vRot = cfg.vr ? (Math.random() - 0.5) * cfg.vr : 0;
        p.size = (o && o.size !== undefined) ? o.size : (cfg.sz0 + Math.random() * cfg.sz1);
        p.sizeEnd = cfg.rel ? p.size * cfg.end : cfg.end;
        p.maxLife = (o && o.life !== undefined) ? o.life : (cfg.l0 + Math.random() * cfg.l1);
        p.life = p.maxLife;
        p.gravity = (o && o.gravity !== undefined) ? o.gravity : cfg.g;
        p.drag = (o && o.drag !== undefined) ? o.drag : cfg.d;
        p.color = fixedColor || palette[cursor % palette.length];
      }
    }

    function update(dtSec) {
      var dt = Number(dtSec);
      if (!isFinite(dt) || dt <= 0 || active === 0) return;
      var stepScale = dt * 60;
      for (var i = 0; i < cap; i++) {
        var p = items[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) { p.active = false; active--; continue; }
        var damp = p.drag === 1 ? 1 : Math.pow(p.drag, stepScale);
        p.vx *= damp;
        p.vy = p.vy * damp + p.gravity * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vRot * dt;
      }
    }

    function draw(ctx) {
      if (!ctx || active === 0) return;
      for (var i = 0; i < cap; i++) {
        var p = items[i];
        if (!p.active) continue;
        var t = p.maxLife > 0 ? clamp01(p.life / p.maxLife) : 0;
        var size = p.size + (p.sizeEnd - p.size) * (1 - t);
        if (size < 0.2) continue;
        ctx.save();
        ctx.globalAlpha = t;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.shape === 'ring') {
          ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1, 3 * t);
          ctx.beginPath(); ctx.arc(0, 0, size, 0, TWO_PI); ctx.stroke();
        } else if (p.shape === 'star') {
          ctx.fillStyle = p.color; ctx.beginPath();
          ctx.moveTo(STAR_PTS[0] * size, STAR_PTS[1] * size);
          for (var j = 2; j < 20; j += 2) ctx.lineTo(STAR_PTS[j] * size, STAR_PTS[j + 1] * size);
          ctx.closePath(); ctx.fill();
        } else if (p.shape === 'confetti') {
          ctx.fillStyle = p.color; ctx.fillRect(-size, -size * 0.5, size * 2, size);
        } else if (p.shape === 'dust') {
          ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, 0, size, 0, TWO_PI); ctx.fill();
        } else {
          ctx.fillStyle = p.color; ctx.fillRect(-size * 1.4, -size * 0.35, size * 2.8, size * 0.7);
        }
        ctx.restore();
      }
    }

    function clear() {
      for (var i = 0; i < cap; i++) items[i].active = false;
      active = 0; cursor = 0;
    }

    return { spawn: spawn, update: update, draw: draw, clear: clear, activeCount: function () { return active; } };
  }

  function spawnFloatingText(x, y, text, opts) {
    if (typeof document === 'undefined') return;
    var o = opts || {};
    var parent = o.parent || document.body;
    if (!parent || typeof parent.appendChild !== 'function') return;
    var scale = o.scale === undefined ? 1 : o.scale;
    var el = document.createElement('div');
    el.className = 'kampai-juice-float';
    el.textContent = String(text);
    var s = el.style;
    s.position = parent === document.body ? 'fixed' : 'absolute';
    s.left = x + 'px'; s.top = y + 'px';
    s.transform = 'translate(-50%, -50%) scale(' + scale + ')';
    s.pointerEvents = 'none'; s.fontWeight = '800';
    s.fontSize = Math.round(20 * scale) + 'px';
    s.color = o.color || '#facc15';
    s.textShadow = '0 2px 6px rgba(0,0,0,0.45)';
    s.zIndex = '9999'; s.whiteSpace = 'nowrap'; s.opacity = '1';
    parent.appendChild(el);

    var reduced = reducedMotion();
    var durMs = reduced ? 600 : 750;
    var start = nowMs();
    var entry = { el: el, frame: null };
    _floats.push(entry);

    function step() {
      var idx = _floats.indexOf(entry);
      if (idx === -1) return;
      var k = (nowMs() - start) / durMs;
      if (k >= 1) {
        _floats.splice(idx, 1);
        if (el.parentNode) el.parentNode.removeChild(el);
        return;
      }
      if (!reduced) {
        var pop = k < 0.2 ? (0.85 + 0.3 * ease.outBack(k / 0.2)) : (1.15 - 0.15 * ((k - 0.2) / 0.8));
        s.transform = 'translate(-50%, calc(-50% - ' + (48 * ease.outCubic(k)).toFixed(1) + 'px)) scale(' + (scale * pop).toFixed(3) + ')';
      }
      s.opacity = String(Math.max(0, 1 - k * k).toFixed(3));
      entry.frame = sched(step);
    }
    entry.frame = sched(step);
  }

  function ensureFlashEl() {
    if (_flashEl && _flashEl.isConnected) return _flashEl;
    if (typeof document === 'undefined' || !document.body) return null;
    _flashEl = document.getElementById('kampai-juice-flash');
    if (!_flashEl) {
      _flashEl = document.createElement('div');
      _flashEl.id = 'kampai-juice-flash';
      var s = _flashEl.style;
      s.position = 'fixed'; s.inset = '0'; s.pointerEvents = 'none'; s.zIndex = '9998';
      s.display = 'none'; s.backgroundColor = 'transparent'; s.boxShadow = 'none';
      document.body.appendChild(_flashEl);
    }
    return _flashEl;
  }

  function clearFlash() {
    if (_flashTimer) { clearTimeout(_flashTimer); _flashTimer = null; }
    if (_flashEl) {
      _flashEl.style.display = 'none';
      _flashEl.style.backgroundColor = 'transparent';
      _flashEl.style.boxShadow = 'none';
      _flashEl.style.opacity = '0';
    }
  }

  function flash(opts) {
    var o = opts || {};
    var color = o.color || '#ffffff';
    var durMs = o.durationMs === undefined ? 140 : Math.max(40, Math.min(400, o.durationMs));
    var now = nowMs();
    var kept = [];
    for (var i = 0; i < _flashTimes.length; i++) {
      if (now - _flashTimes[i] < 1000) kept.push(_flashTimes[i]);
    }
    _flashTimes = kept;
    var el = ensureFlashEl();
    if (_flashTimer) { clearTimeout(_flashTimer); _flashTimer = null; }

    // WCAG 2.3.1: <= 3 flashes per rolling 1000ms; degrade to static border tint
    if (flashOff() || _flashTimes.length >= 3) {
      if (el) {
        el.style.backgroundColor = 'transparent';
        el.style.boxShadow = 'inset 0 0 0 5px ' + color;
        el.style.opacity = '0.4';
        el.style.display = 'block';
        _flashTimer = setTimeout(clearFlash, durMs);
      }
      return false;
    }
    _flashTimes.push(now);
    if (el) {
      el.style.boxShadow = 'none';
      el.style.backgroundColor = color;
      el.style.opacity = '0.28';
      el.style.display = 'block';
      _flashTimer = setTimeout(clearFlash, durMs);
    }
    return true;
  }

  function playSfx(name) {
    if (!name || typeof window === 'undefined' || !window.KAMPAI || !window.KAMPAI.sound) return;
    try {
      var snd = window.KAMPAI.sound;
      if (typeof snd.play === 'function') snd.play(name);
      else if (typeof snd[name] === 'function') snd[name]();
    } catch (e) { /* audio failures never block gameplay */ }
  }

  function feedback(tier, opts) {
    var cfg = hasOwn.call(TIERS, tier) ? TIERS[tier] : TIERS.small;
    var o = opts || {};
    addTrauma(cfg.trauma);
    if (cfg.hitStop > 0) hitStop(cfg.hitStop, 0.05);
    if (cfg.flash) flash({ color: o.flashColor || o.color || '#ffffff' });
    if (o.pool && typeof o.pool.spawn === 'function') {
      o.pool.spawn(o.x || 0, o.y || 0, { count: cfg.particles, shape: o.shape || cfg.shape, color: o.color });
    }
    if (o.targetEl) popElement(o.targetEl, { sx: cfg.popSx, sy: cfg.popSy });
    if (o.text !== undefined && o.text !== null && o.text !== '') {
      spawnFloatingText(o.x || 0, o.y || 0, o.text, { color: o.color, scale: cfg.scale, parent: o.parent });
    }
    if (o.sfx) playSfx(o.sfx);
  }

  var settings = {
    get: function () { return { reduceShake: _reduceShake, reduceFlash: _reduceFlash }; },
    set: function (patch) {
      if (patch && typeof patch === 'object') {
        if (typeof patch.reduceShake === 'boolean') {
          _reduceShake = patch.reduceShake;
          writeFlag(KEY_SHAKE, _reduceShake);
          if (_reduceShake) _trauma = 0;
        }
        if (typeof patch.reduceFlash === 'boolean') {
          _reduceFlash = patch.reduceFlash;
          writeFlag(KEY_FLASH, _reduceFlash);
        }
      }
      return settings.get();
    }
  };

  function reset() {
    _trauma = 0; _shakeTime = 0; _hitStops = []; _flashTimes = [];
    clearFlash();
    while (_elEffects.length > 0) {
      var e = _elEffects.pop();
      cancelSched(e.frame);
      try { e.el.style.transform = e.base; } catch (err) { /* detached */ }
    }
    while (_floats.length > 0) {
      var fl = _floats.pop();
      cancelSched(fl.frame);
      try { if (fl.el.parentNode) fl.el.parentNode.removeChild(fl.el); } catch (err) { /* detached */ }
    }
  }

  window.KampaiJuice = {
    version: '2.0.0', ease: ease, addTrauma: addTrauma, sampleCamera: sampleCamera,
    shakeElement: shakeElement, hitStop: hitStop, getTimeScale: getTimeScale,
    popElement: popElement, createSpringScale: createSpringScale,
    createParticlePool: createParticlePool, spawnFloatingText: spawnFloatingText,
    flash: flash, feedback: feedback, settings: settings, reset: reset
  };
})();
