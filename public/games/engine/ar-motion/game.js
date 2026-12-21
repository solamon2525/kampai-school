/* AR Motion Unified Genre Engine v2.0.0 — plain script IIFE (KampaiHands + KampaiAR + Tap Fallback) */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);
  root.KampaiEngines = root.KampaiEngines || {};

  var ZONE_LABELS = ['โซนซ้าย', 'โซนกลาง', 'โซนขวา', 'โซนขวาสุด'];
  var activeInstance = null;

  function mulberry32(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleWithRng(arr, rng) {
    var copy = arr.slice();
    var r = typeof rng === 'function' ? rng : Math.random;
    for (var i = copy.length - 1; i > 0; i--) {
      var raw = Number(r());
      var safe = (!isFinite(raw) || raw < 0) ? 0 : (raw >= 1 ? 0.999999 : raw);
      var j = Math.floor(safe * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function mergeConfig(custom) {
    var base = root.GAME_CONFIG || {};
    var out = {
      SLUG: 'ar-motion',
      TITLE: 'ขยับกายพิชิตคำตอบ',
      SUBTITLE: 'ใช้นิ้วจิ้ม ขยับตัวเข้าโซน หรือแตะหน้าจอเลือกคำตอบที่ถูกต้องได้ทันที แม้ไม่มีกล้อง!',
      AR_MODE: 'hands',
      AUTO_START_CAMERA: false,
      HOLD_MS: 1400,
      HIT_COOLDOWN_MS: 650,
      DURATION_SEC: 60,
      LIVES: 4,
      POINTS_PER_CORRECT: 20,
      FEVER_THRESHOLD: 4,
      MAX_RETRIES: 2,
      EXPLAIN_MS: 2600,
      BGM_PRESET: 'cheerful',
      HANDS_TUNING: { maxNumHands: 2, minConfidence: 0.6, smoothing: 0.45 },
      AR_TUNING: { diffThreshold: 32, minMotionRatio: 0.014, smoothing: 0.75, intervalMs: 55 },
      seed: null,
    };
    var k;
    for (k in base) {
      if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    }
    if (custom && typeof custom === 'object') {
      for (k in custom) {
        if (Object.prototype.hasOwnProperty.call(custom, k)) out[k] = custom[k];
      }
    }
    if (custom && custom.mode && (custom.mode === 'hands' || custom.mode === 'zone')) {
      out.AR_MODE = custom.mode;
    }
    return out;
  }

  function normalizeItems(rawData) {
    var list = rawData && Array.isArray(rawData.items) ? rawData.items : [];
    return list.map(function (it, idx) {
      var opts = Array.isArray(it.options) ? it.options.map(String) : [];
      return {
        id: it.id != null ? String(it.id) : 'ar-' + idx,
        prompt: it.prompt != null ? String(it.prompt) : '?',
        options: opts,
        answer: it.answer != null ? String(it.answer) : (opts[0] != null ? opts[0] : ''),
        difficulty: Number(it.difficulty) || 1,
        explain: it.explain != null ? String(it.explain) : (it.hint != null ? String(it.hint) : ''),
      };
    });
  }

  function buildTargetOptions(item, rng) {
    if (!item) return [];
    var raw = Array.isArray(item.options) ? item.options.filter(function (o) { return o !== '' && o != null; }).map(String) : [];
    var ans = item.answer != null ? String(item.answer) : '';
    var dedup = [];
    for (var i = 0; i < raw.length; i++) {
      if (dedup.indexOf(raw[i]) === -1) dedup.push(raw[i]);
    }
    if (ans && dedup.indexOf(ans) === -1) dedup.unshift(ans);
    var distractors = dedup.filter(function (o) { return o !== ans; });
    distractors = shuffleWithRng(distractors, rng).slice(0, ans ? 3 : 4);
    var chosen = ans ? [ans].concat(distractors) : distractors;
    return shuffleWithRng(chosen, rng);
  }

  function soundCall(name, arg) {
    try {
      var K = root.KAMPAI;
      if (K && K.sound && typeof K.sound[name] === 'function') K.sound[name](arg);
    } catch (e) { /* audio never blocks gameplay */ }
  }

  function clearChildren(el) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function mount(customConfig, customData) {
    if (activeInstance && typeof activeInstance.destroy === 'function') {
      activeInstance.destroy();
      activeInstance = null;
    }

    var cfg = mergeConfig(customConfig);
    var data = customData && typeof customData === 'object' ? customData : (root.GAME_DATA || { items: [] });
    var items = normalizeItems(data);
    var doc = root.document;
    var J = root.KampaiJuice || null;
    var K = root.KAMPAI || null;

    var videoEl = doc.getElementById('arVideo');
    var arCanvas = doc.getElementById('arCanvas');
    var arCtx = null;
    try {
      arCtx = arCanvas && typeof arCanvas.getContext === 'function' ? arCanvas.getContext('2d') : null;
    } catch (e) { arCtx = null; }

    var fxCanvas = doc.getElementById('fxCanvas');
    var fxCtx = null;
    try {
      fxCtx = fxCanvas && typeof fxCanvas.getContext === 'function' ? fxCanvas.getContext('2d') : null;
    } catch (e) { fxCtx = null; }
    var particlePool = (J && typeof J.createParticlePool === 'function') ? J.createParticlePool(140) : null;

    var hud = doc.getElementById('hud');
    var playArea = doc.getElementById('playArea');
    var cameraStatus = doc.getElementById('cameraStatus');
    var btnCamera = doc.getElementById('btnCamera');
    var promptCard = doc.getElementById('promptCard');
    var arModeTag = doc.getElementById('arModeTag');
    var qPromptEl = doc.getElementById('qPrompt');
    var energyTrack = doc.getElementById('energyTrack');
    var energyFill = doc.getElementById('energyFill');
    var explainBanner = doc.getElementById('explainBanner');
    var targetsGrid = doc.getElementById('targetsGrid');
    var scoreEl = doc.getElementById('scoreVal');
    var stepEl = doc.getElementById('stepVal');
    var totalEl = doc.getElementById('totalVal');
    var streakPill = doc.getElementById('streakPill');
    var streakEl = doc.getElementById('streakVal');
    var timeEl = doc.getElementById('timeVal');
    var lifeEl = doc.getElementById('lifeVal');
    var startModal = doc.getElementById('startModal');
    var endModal = doc.getElementById('endModal');
    var titleEl = doc.getElementById('gameTitle');
    var subtitleEl = doc.getElementById('gameSubtitle');
    var finalScoreEl = doc.getElementById('finalScore');
    var resultSlot = doc.getElementById('kampai-result');

    if (titleEl) titleEl.textContent = (data && data.title) || cfg.TITLE;
    if (subtitleEl) subtitleEl.textContent = cfg.SUBTITLE;
    if (root.KAMPAI && typeof root.KAMPAI.setSlug === 'function') root.KAMPAI.setSlug(cfg.SLUG);

    var state = {
      arMode: cfg.AR_MODE === 'zone' ? 'zone' : 'hands',
      cameraOn: false,
      playing: false,
      paused: false,
      ended: false,
      destroyed: false,
      score: 0,
      lives: cfg.LIVES,
      timeLeft: cfg.DURATION_SEC,
      step: 1,
      act: 1,
      streak: 0,
      maxStreak: 0,
      correct: 0,
      wrong: 0,
      masteryPct: 0,
      fever: false,
      lastExplain: '',
      currentItem: null,
      options: [],
      questionToken: 0,
      answeredToken: -1,
      lastHitAt: 0,
      masteryLoop: null,
      rng: Math.random,
    };

    var hands = null;
    var arZone = null;
    var arZoneCount = 0;
    var camRequestId = 0;
    var lastHandsStatus = null;
    var vs = null;
    var timerId = null;
    var explainTimer = null;
    var handsRafId = 0;
    var fxRafId = 0;
    var fxLastTs = 0;
    var cleanupFns = [];

    function on(target, ev, fn, opts) {
      if (!target || typeof target.addEventListener !== 'function') return;
      target.addEventListener(ev, fn, opts);
      cleanupFns.push(function () { target.removeEventListener(ev, fn, opts); });
    }

    function resolveRng(explicitRng) {
      if (typeof explicitRng === 'function') return explicitRng;
      var seedVal = cfg.seed != null ? cfg.seed : cfg.SEED;
      if (seedVal != null && isFinite(Number(seedVal))) return mulberry32(Number(seedVal));
      return Math.random;
    }

    function setCameraBadge(text, isOn) {
      state.cameraOn = Boolean(isOn);
      if (cameraStatus) {
        cameraStatus.textContent = text;
        cameraStatus.classList.toggle('cam-on', state.cameraOn);
      }
      if (videoEl) videoEl.hidden = !state.cameraOn;
      if (btnCamera) btnCamera.textContent = state.cameraOn ? '🚫 ปิดกล้อง AR' : '📷 เปิดกล้อง AR';
      if (energyTrack) energyTrack.hidden = !(state.cameraOn && state.arMode === 'zone');
    }

    function handleArStatus(status) {
      if (state.arMode === 'hands') lastHandsStatus = status;
      if (status === 'camera-on') {
        if (!state.playing || state.ended || state.destroyed) return;
        setCameraBadge('กล้อง AR พร้อมใช้งาน', true);
      } else if (status === 'no-camera' || status === 'error') {
        setCameraBadge('โหมดแตะหน้าจอ (ไม่พบกล้อง)', false);
      } else if (status === 'no-hands-lib') {
        setCameraBadge('โหมดแตะหน้าจอ (ไม่พบไลบรารีมือ AR)', false);
      } else if (status === 'no-video' || status === 'stopped') {
        setCameraBadge('โหมดแตะหน้าจอ (ไม่ใช้กล้อง)', false);
      }
    }

    function resizeCanvases() {
      var w = root.innerWidth || 1280;
      var h = root.innerHeight || 720;
      if (arCanvas && (arCanvas.width !== w || arCanvas.height !== h)) {
        arCanvas.width = w;
        arCanvas.height = h;
      }
      if (fxCanvas && (fxCanvas.width !== w || fxCanvas.height !== h)) {
        fxCanvas.width = w;
        fxCanvas.height = h;
      }
    }

    function clearArCanvas() {
      if (arCtx && arCanvas) arCtx.clearRect(0, 0, arCanvas.width, arCanvas.height);
    }

    function stopHandsLoop() {
      if (handsRafId && typeof root.cancelAnimationFrame === 'function') {
        root.cancelAnimationFrame(handsRafId);
      }
      handsRafId = 0;
    }

    function stopHands() {
      stopHandsLoop();
      if (hands) {
        try { hands.stop(); } catch (e) { /* ignore */ }
        hands = null;
      }
      clearArCanvas();
    }

    function stopArZone() {
      if (arZone) {
        try { arZone.stop(); } catch (e) { /* ignore */ }
        arZone = null;
      }
      arZoneCount = 0;
      clearArCanvas();
    }

    function stopAllTrackers() {
      camRequestId += 1;
      stopHands();
      stopArZone();
      lastHandsStatus = null;
      setCameraBadge('โหมดแตะหน้าจอ (ไม่ใช้กล้อง)', false);
    }

    function createHandsController() {
      stopHands();
      if (!root.KampaiHands || typeof root.KampaiHands.create !== 'function') return null;
      hands = root.KampaiHands.create({
        video: videoEl,
        hands: cfg.HANDS_TUNING || {},
        getCanvasSize: function () {
          return { w: (arCanvas && arCanvas.width) || root.innerWidth || 1280, h: (arCanvas && arCanvas.height) || root.innerHeight || 720 };
        },
        onStatus: handleArStatus,
      });
      return hands;
    }

    function zoneIdsForCount(count) {
      var n = Math.max(1, count);
      var out = [];
      for (var i = 0; i < n; i++) out.push('zone-' + i);
      return out;
    }

    function updateZoneVisuals(activeZoneId, progress) {
      if (!targetsGrid) return;
      var btns = targetsGrid.querySelectorAll('button.target-btn');
      for (var i = 0; i < btns.length; i++) {
        var btn = btns[i];
        var zid = btn.dataset.zoneId;
        var isMatch = activeZoneId && zid === activeZoneId;
        btn.classList.toggle('zone-hover', Boolean(isMatch));
        var fill = btn.querySelector('.hold-fill');
        if (fill) {
          fill.style.width = isMatch && typeof progress === 'number'
            ? (Math.max(0, Math.min(1, progress)) * 100).toFixed(0) + '%'
            : '0%';
        }
      }
    }

    function createZoneController(count) {
      stopArZone();
      if (!root.KampaiAR || typeof root.KampaiAR.create !== 'function') return null;
      var zones = zoneIdsForCount(count);
      arZoneCount = zones.length;
      arZone = root.KampaiAR.create({
        video: videoEl,
        canvas: arCanvas,
        zones: zones,
        holdMs: cfg.HOLD_MS || 1400,
        detector: 'framediff',
        tuning: cfg.AR_TUNING || {},
        onStatus: handleArStatus,
        onEnergy: function (e) {
          if (energyFill) energyFill.style.width = (Math.max(0, Math.min(1, Number(e) || 0)) * 100).toFixed(0) + '%';
        },
        onZone: function (z) { updateZoneVisuals(z, 0); },
        onHoldProgress: function (z, p) { updateZoneVisuals(z, p); },
        onCommit: function (z) {
          var idx = parseInt(String(z).replace('zone-', ''), 10);
          if (!isNaN(idx) && state.options[idx] !== undefined) {
            var btn = targetsGrid ? targetsGrid.querySelector('button[data-zone-id="' + z + '"]') : null;
            selectTarget(state.options[idx], btn);
          }
        },
      });
      return arZone;
    }

    function startHandsLoop() {
      stopHandsLoop();
      function tick() {
        if (!state.playing || state.ended || state.destroyed || state.arMode !== 'hands' || !hands || hands.mode !== 'camera') {
          handsRafId = 0;
          return;
        }
        resizeCanvases();
        if (arCtx && arCanvas) {
          arCtx.clearRect(0, 0, arCanvas.width, arCanvas.height);
          if (hands.leftLandmarks && typeof hands.drawSkeleton === 'function') {
            hands.drawSkeleton(arCtx, hands.leftLandmarks, '#38bdf8', 'มือซ้าย');
          }
          if (hands.rightLandmarks && typeof hands.drawSkeleton === 'function') {
            hands.drawSkeleton(arCtx, hands.rightLandmarks, '#facc15', 'มือขวา');
          }
        }
        var now = Date.now();
        if (now - state.lastHitAt >= (cfg.HIT_COOLDOWN_MS || 650) && targetsGrid && typeof hands.collectHitProbes === 'function') {
          var probes = hands.collectHitProbes();
          if (probes && probes.length > 0) {
            var btns = targetsGrid.querySelectorAll('button.target-btn');
            outer: for (var p = 0; p < probes.length; p++) {
              var pt = probes[p];
              for (var b = 0; b < btns.length; b++) {
                var rect = btns[b].getBoundingClientRect();
                if (pt.x >= rect.left && pt.x <= rect.right && pt.y >= rect.top && pt.y <= rect.bottom) {
                  state.lastHitAt = now;
                  selectTarget(btns[b].dataset.value, btns[b]);
                  break outer;
                }
              }
            }
          }
        }
        if (typeof root.requestAnimationFrame === 'function') {
          handsRafId = root.requestAnimationFrame(tick);
        }
      }
      if (typeof root.requestAnimationFrame === 'function') {
        handsRafId = root.requestAnimationFrame(tick);
      }
    }

    function enableCamera() {
      if (state.cameraOn) {
        camRequestId += 1;
        stopHandsLoop();
        if (state.arMode === 'hands' && hands) {
          stopHands();
          createHandsController();
        } else if (state.arMode === 'zone' && arZone) {
          stopArZone();
          if (state.options.length > 0) {
            createZoneController(state.options.length);
            if (arZone && typeof arZone.setActive === 'function' && state.playing && !state.ended) arZone.setActive(true);
          }
        }
        setCameraBadge('โหมดแตะหน้าจอ (ไม่ใช้กล้อง)', false);
        return Promise.resolve(false);
      }

      if (!root.navigator || !root.navigator.mediaDevices || typeof root.navigator.mediaDevices.getUserMedia !== 'function') {
        setCameraBadge('โหมดแตะหน้าจอ (ไม่พบกล้อง)', false);
        return Promise.resolve(false);
      }

      resizeCanvases();
      var reqId = ++camRequestId;
      if (state.arMode === 'hands') {
        lastHandsStatus = null;
        if (!hands) createHandsController();
        var reqHands = hands;
        if (!reqHands || typeof reqHands.start !== 'function') {
          setCameraBadge('โหมดแตะหน้าจอ (ไม่ใช้กล้อง)', false);
          return Promise.resolve(false);
        }
        return Promise.resolve(reqHands.start()).then(function () {
          if (reqId !== camRequestId || state.ended || state.destroyed || !state.playing || hands !== reqHands) {
            if (reqHands && typeof reqHands.stop === 'function') {
              try { reqHands.stop(); } catch (e) { /* ignore */ }
            }
            if (hands === reqHands) hands = null;
            return false;
          }
          if (reqHands.mode !== 'camera') {
            var nonCamMsg = lastHandsStatus === 'no-hands-lib'
              ? 'โหมดแตะหน้าจอ (ไม่พบไลบรารีมือ AR)'
              : (lastHandsStatus === 'no-camera' ? 'โหมดแตะหน้าจอ (ไม่พบกล้อง)' : 'โหมดแตะหน้าจอ (ไม่ใช้กล้อง)');
            setCameraBadge(nonCamMsg, false);
            return false;
          }
          setCameraBadge('กล้อง AR พร้อมใช้งาน', true);
          startHandsLoop();
          return true;
        }).catch(function () {
          if (reqId !== camRequestId || state.ended || state.destroyed || !state.playing || hands !== reqHands) {
            if (reqHands && typeof reqHands.stop === 'function') {
              try { reqHands.stop(); } catch (e) { /* ignore */ }
            }
            if (hands === reqHands) hands = null;
            return false;
          }
          var keepNoLib = lastHandsStatus === 'no-hands-lib';
          if (hands) {
            try { hands.stop(); } catch (e) { /* ignore */ }
            hands = null;
          }
          stopHandsLoop();
          clearArCanvas();
          setCameraBadge(keepNoLib ? 'โหมดแตะหน้าจอ (ไม่พบไลบรารีมือ AR)' : 'โหมดแตะหน้าจอ (ไม่พบกล้อง)', false);
          return false;
        });
      }

      if (!arZone || arZoneCount !== state.options.length) {
        if (state.options.length > 0) createZoneController(state.options.length);
      }
      var reqZone = arZone;
      if (!reqZone || typeof reqZone.start !== 'function') {
        setCameraBadge('โหมดแตะหน้าจอ (ไม่ใช้กล้อง)', false);
        return Promise.resolve(false);
      }
      if (typeof reqZone.setActive === 'function' && state.playing && !state.ended) reqZone.setActive(true);
      return Promise.resolve(reqZone.start()).then(function (ok) {
        if (reqId !== camRequestId || state.ended || state.destroyed || !state.playing || arZone !== reqZone) {
          if (reqZone && typeof reqZone.stop === 'function') {
            try { reqZone.stop(); } catch (e) { /* ignore */ }
          }
          if (arZone === reqZone) arZone = null;
          return false;
        }
        if (ok && reqZone.mode !== 'tap') {
          setCameraBadge('กล้อง AR พร้อมใช้งาน', true);
          return true;
        }
        setCameraBadge('โหมดแตะหน้าจอ (ไม่พบกล้อง)', false);
        return false;
      }).catch(function () {
        if (reqId !== camRequestId || state.ended || state.destroyed || !state.playing || arZone !== reqZone) {
          if (reqZone && typeof reqZone.stop === 'function') {
            try { reqZone.stop(); } catch (e) { /* ignore */ }
          }
          if (arZone === reqZone) arZone = null;
          return false;
        }
        stopArZone();
        setCameraBadge('โหมดแตะหน้าจอ (ไม่พบกล้อง)', false);
        return false;
      });
    }

    function stopFxLoop() {
      if (fxRafId && typeof root.cancelAnimationFrame === 'function') root.cancelAnimationFrame(fxRafId);
      fxRafId = 0;
    }

    function tickFx(ts) {
      if (state.destroyed || !fxCtx || !particlePool) { fxRafId = 0; return; }
      var dt = fxLastTs ? Math.min(0.05, Math.max(0.001, (ts - fxLastTs) / 1000)) : 0.016;
      fxLastTs = ts;
      particlePool.update(dt);
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      particlePool.draw(fxCtx);
      if (particlePool.activeCount() > 0 && typeof root.requestAnimationFrame === 'function') {
        fxRafId = root.requestAnimationFrame(tickFx);
      } else {
        fxRafId = 0;
        fxLastTs = 0;
      }
    }

    function spawnFx(el, tier, color, text) {
      var x = (root.innerWidth || 640) / 2;
      var y = (root.innerHeight || 480) * 0.45;
      if (el && typeof el.getBoundingClientRect === 'function') {
        var r = el.getBoundingClientRect();
        if (r.width > 0 || r.height > 0) {
          x = r.left + r.width / 2;
          y = r.top + r.height / 2;
        }
      }
      resizeCanvases();
      if (J && typeof J.feedback === 'function') {
        J.feedback(tier, {
          pool: particlePool,
          x: x,
          y: y,
          color: color,
          text: text,
          targetEl: el || promptCard,
          parent: doc.body,
        });
      }
      if (fxCtx && particlePool && !fxRafId && typeof root.requestAnimationFrame === 'function') {
        fxLastTs = 0;
        fxRafId = root.requestAnimationFrame(tickFx);
      }
    }

    function clearExplain() {
      if (explainTimer) { clearTimeout(explainTimer); explainTimer = null; }
      if (explainBanner) {
        explainBanner.textContent = '';
        explainBanner.classList.remove('on');
      }
    }

    function showExplain(text) {
      if (!explainBanner) return;
      if (explainTimer) { clearTimeout(explainTimer); explainTimer = null; }
      var clean = String(text || '').trim();
      if (!clean) {
        explainBanner.textContent = '';
        explainBanner.classList.remove('on');
        return;
      }
      explainBanner.textContent = '💡 ' + clean;
      explainBanner.classList.add('on');
      explainTimer = setTimeout(function () {
        if (explainBanner) explainBanner.classList.remove('on');
        explainTimer = null;
      }, Math.max(1800, cfg.EXPLAIN_MS || 2600));
    }

    function stopTimer() {
      if (timerId) { clearInterval(timerId); timerId = null; }
    }

    function startTimer() {
      stopTimer();
      timerId = setInterval(function () {
        if (!state.playing || state.paused || state.ended || state.destroyed) return;
        state.timeLeft -= 0.1;
        if (state.timeLeft <= 0) {
          state.timeLeft = 0;
          updateHud();
          finishGame(false);
          return;
        }
        updateHud();
      }, 100);
    }

    function updateBgmByState() {
      if (state.fever) soundCall('setBgmIntensity', 1);
      else if (state.act === 3) soundCall('setBgmIntensity', 0.85);
      else if (state.act === 2) soundCall('setBgmIntensity', 0.6);
      else soundCall('setBgmIntensity', 0.4);
    }

    function updateHud() {
      if (scoreEl) scoreEl.textContent = String(Math.round(state.score));
      if (stepEl) stepEl.textContent = String(Math.min(state.step, Math.max(1, items.length)));
      if (totalEl) totalEl.textContent = String(Math.max(1, items.length));
      if (timeEl) timeEl.textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
      if (lifeEl) lifeEl.textContent = String(Math.max(0, state.lives));
      if (streakPill && streakEl) {
        streakEl.textContent = String(state.streak);
        streakPill.hidden = state.streak < 2;
        streakPill.classList.toggle('fever', state.fever);
      }
      if (promptCard) promptCard.classList.toggle('fever', state.fever);
      if (arModeTag) {
        var prefix = state.fever ? '🔥 FEVER ×2 • ' : '';
        arModeTag.textContent = prefix + (state.arMode === 'zone' ? '🧍 โหมดขยับโซน (Zone)' : '✋ โหมดนิ้วจิ้ม (Hands)');
      }
      if (qPromptEl) {
        qPromptEl.textContent = state.currentItem ? state.currentItem.prompt : 'พร้อมลุย!';
      }
    }

    function renderTargets() {
      if (!targetsGrid) return;
      targetsGrid.className = 'targets-grid mode-' + state.arMode;
      clearChildren(targetsGrid);
      for (var i = 0; i < state.options.length; i++) {
        var optText = state.options[i];
        var zoneId = 'zone-' + i;
        var btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'target-btn color-' + (i % 4);
        btn.dataset.value = optText;
        btn.dataset.zoneId = zoneId;
        btn.setAttribute('aria-label', 'เลือก ' + optText);

        var labelSpan = doc.createElement('span');
        labelSpan.textContent = optText;
        btn.appendChild(labelSpan);

        if (state.arMode === 'zone') {
          var zTag = doc.createElement('span');
          zTag.className = 'zone-tag';
          zTag.textContent = ZONE_LABELS[i] || ('โซน ' + (i + 1));
          btn.appendChild(zTag);

          var holdBar = doc.createElement('span');
          holdBar.className = 'hold-bar';
          holdBar.setAttribute('aria-hidden', 'true');
          var holdFill = doc.createElement('span');
          holdFill.className = 'hold-fill';
          holdBar.appendChild(holdFill);
          btn.appendChild(holdBar);
        }

        (function (val, zId, elBtn) {
          elBtn.addEventListener('click', function () {
            if (state.arMode === 'zone' && arZone && typeof arZone.tap === 'function') {
              var tok = state.questionToken;
              arZone.tap(zId);
              if (state.playing && !state.ended && state.questionToken === tok && state.answeredToken !== tok) {
                selectTarget(val, elBtn);
              }
            } else {
              selectTarget(val, elBtn);
            }
          });
        })(optText, zoneId, btn);

        targetsGrid.appendChild(btn);
      }
      updateHud();
    }

    function selectTarget(optionText, sourceEl) {
      if (!state.playing || state.ended || !state.currentItem) {
        return { correct: false, streak: state.streak, fever: state.fever, reQueued: false, explanation: '' };
      }
      if (state.answeredToken === state.questionToken) {
        return { correct: false, streak: state.streak, fever: state.fever, reQueued: false, explanation: '' };
      }
      state.answeredToken = state.questionToken;
      if (arZone && typeof arZone.setActive === 'function') arZone.setActive(false);

      var item = state.currentItem;
      var chosen = String(optionText);
      var isCorrect = chosen === String(item.answer);
      var prevAct = state.act;
      var mInfo = state.masteryLoop
        ? state.masteryLoop.record(item.id, isCorrect)
        : {
            streak: isCorrect ? state.streak + 1 : 0,
            fever: (isCorrect ? state.streak + 1 : 0) >= cfg.FEVER_THRESHOLD,
            act: state.act,
            reQueued: false,
            explanation: item.explain || '',
            masteryPct: 0,
          };

      state.streak = mInfo.streak;
      if (state.streak > state.maxStreak) state.maxStreak = state.streak;
      state.fever = Boolean(mInfo.fever);
      state.act = mInfo.act || state.act;
      state.masteryPct = mInfo.masteryPct || 0;

      if (isCorrect) {
        var mult = state.fever ? 2 : 1;
        var delta = Math.round(cfg.POINTS_PER_CORRECT * mult);
        state.score += delta;
        state.correct += 1;
        clearExplain();
        var tier = state.fever ? 'large' : 'medium';
        spawnFx(sourceEl || promptCard, tier, state.fever ? '#facc15' : '#4ade80', '+' + delta + (state.fever ? ' FEVER!' : ''));
        if (mInfo.act > prevAct) soundCall('levelUp');
        else if (state.streak >= 2) soundCall('streak', state.streak);
        else soundCall('correct');
        if (vs && typeof vs.report === 'function') vs.report(Math.round(state.score), { correct: state.correct });
      } else {
        state.wrong += 1;
        state.lives -= 1;
        var explainText = mInfo.explanation || item.explain || 'ทบทวนโจทย์นี้อีกครั้งนะ';
        state.lastExplain = explainText;
        showExplain(explainText);
        if (J && typeof J.shakeElement === 'function') J.shakeElement(sourceEl || promptCard, 0.5);
        spawnFx(sourceEl || promptCard, 'small', '#fb7185', 'ลองอีกนิด!');
        soundCall('wrong');
        if (state.lives <= 0) {
          state.lives = 0;
          updateHud();
          finishGame(false, true);
          return {
            correct: false,
            streak: state.streak,
            fever: state.fever,
            reQueued: Boolean(mInfo.reQueued),
            explanation: explainText,
          };
        }
      }

      updateBgmByState();
      var hasNext = pullNextItem();
      if (!hasNext) finishGame(false);
      return {
        correct: isCorrect,
        streak: state.streak,
        fever: state.fever,
        reQueued: Boolean(mInfo.reQueued),
        explanation: isCorrect ? '' : (mInfo.explanation || item.explain || ''),
      };
    }

    function pullNextItem() {
      if (state.masteryLoop) {
        state.currentItem = state.masteryLoop.next();
      } else {
        var idx = state.correct + state.wrong;
        state.currentItem = idx < items.length ? items[idx] : null;
      }
      if (!state.currentItem) {
        state.options = [];
        renderTargets();
        return false;
      }
      state.options = buildTargetOptions(state.currentItem, state.rng);
      if (!state.options.length) {
        state.currentItem = null;
        renderTargets();
        return false;
      }
      state.questionToken += 1;
      state.answeredToken = -1;
      state.act = state.currentItem.act || state.act || 1;
      state.step = Math.max(1, state.correct + 1);
      state.lastHitAt = Date.now();
      renderTargets();

      if (state.arMode === 'zone') {
        if (!arZone || arZoneCount !== state.options.length) {
          if (state.cameraOn) setCameraBadge('โหมดแตะหน้าจอ (ไม่ใช้กล้อง)', false);
          createZoneController(state.options.length);
        }
        if (arZone && typeof arZone.setActive === 'function') arZone.setActive(true);
      }
      updateBgmByState();
      return true;
    }

    function hideGameplayUI() {
      if (hud) hud.hidden = true;
      if (playArea) playArea.hidden = true;
    }

    function showSoloResult(finalScore, details, keepExplain) {
      if (finalScoreEl) finalScoreEl.textContent = String(finalScore);
      if (resultSlot) {
        var summary =
          'ตอบถูก ' + details.correct + ' ข้อ • พลาด ' + details.wrong +
          ' • คอมโบสูงสุด ' + details.maxStreak + ' • แม่นยำ ' + details.masteryPct + '%';
        if (keepExplain && state.lastExplain) {
          summary += ' • 💡 ' + state.lastExplain;
        }
        resultSlot.textContent = summary;
      }
      if (endModal) endModal.classList.remove('off');
      if (finalScore > 0) soundCall('victory');
      else soundCall('gameOver');
    }

    function finishGame(fromVersusEnd, keepExplain) {
      if (state.ended) return;
      state.ended = true;
      state.playing = false;
      stopTimer();
      stopFxLoop();
      stopAllTrackers();
      soundCall('bgmStop');
      if (!keepExplain) clearExplain();
      hideGameplayUI();
      if (fromVersusEnd) return;

      var finalScore = Math.round(state.score);
      var details = {
        mode: 'normal',
        arMode: state.arMode,
        correct: state.correct,
        wrong: state.wrong,
        maxStreak: state.maxStreak,
        masteryPct: Math.round(state.masteryPct),
      };
      if (vs && ((vs.finish && vs.finish(finalScore, details)) || vs.mode)) return;

      showSoloResult(finalScore, details, keepExplain);
      if (root.KAMPAI && typeof root.KAMPAI.submitScore === 'function') {
        if (typeof root.KAMPAI.setSlug === 'function') root.KAMPAI.setSlug(cfg.SLUG);
        root.KAMPAI.submitScore(finalScore, details);
      }
    }

    function setArMode(nextMode) {
      var target = nextMode === 'zone' ? 'zone' : 'hands';
      if (state.arMode !== target) {
        stopAllTrackers();
        state.arMode = target;
      }
      var modeBtns = doc.querySelectorAll('[data-ar-mode]');
      for (var i = 0; i < modeBtns.length; i++) {
        var btn = modeBtns[i];
        var active = btn.getAttribute('data-ar-mode') === state.arMode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      updateHud();
    }

    function startGame(rngArg) {
      if (state.destroyed) return;
      if (root.KAMPAI && typeof root.KAMPAI.beginRound === 'function') root.KAMPAI.beginRound();
      stopAllTrackers();
      state.rng = resolveRng(rngArg);
      state.playing = true;
      state.paused = false;
      state.ended = false;
      state.score = 0;
      state.lives = cfg.LIVES;
      state.timeLeft = cfg.DURATION_SEC;
      state.step = 1;
      state.act = 1;
      state.streak = 0;
      state.maxStreak = 0;
      state.correct = 0;
      state.wrong = 0;
      state.masteryPct = 0;
      state.fever = false;
      state.lastExplain = '';
      state.questionToken += 1;
      state.answeredToken = -1;
      clearExplain();
      if (particlePool) particlePool.clear();
      if (J && typeof J.reset === 'function') J.reset();

      if (root.KampaiEngines && typeof root.KampaiEngines.createMasteryLoop === 'function') {
        state.masteryLoop = root.KampaiEngines.createMasteryLoop({
          items: items,
          rng: state.rng,
          roundSize: items.length,
          maxRetries: cfg.MAX_RETRIES,
          feverThreshold: cfg.FEVER_THRESHOLD,
        });
      } else {
        state.masteryLoop = null;
      }

      if (startModal) startModal.classList.add('off');
      if (endModal) endModal.classList.add('off');
      if (hud) hud.hidden = false;
      if (playArea) playArea.hidden = false;

      if (K && K.sound) {
        if (typeof K.sound.mountToggles === 'function') K.sound.mountToggles();
        if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(cfg.BGM_PRESET);
        if (typeof K.sound.bgmStart === 'function') K.sound.bgmStart(cfg.BGM_PRESET);
      }

      setCameraBadge('โหมดแตะหน้าจอ (ไม่ใช้กล้อง)', false);
      if (state.arMode === 'hands') {
        createHandsController();
      }
      if (!pullNextItem()) {
        finishGame(false);
        return;
      }
      if (cfg.AUTO_START_CAMERA) {
        enableCamera();
      }
      startTimer();
    }

    function wireUi() {
      var btnStart = doc.getElementById('btnStart');
      var btnVersus = doc.getElementById('btnVersus');
      var btnRetry = doc.getElementById('btnRetry');
      var btnHome = doc.getElementById('btnHome');
      var btnFinishTest = doc.getElementById('btnFinishTest');

      on(btnStart, 'click', function () { soundCall('click'); startGame(); });
      on(btnVersus, 'click', function () {
        soundCall('click');
        if (vs && typeof vs.openMenu === 'function') vs.openMenu();
      });
      on(btnRetry, 'click', function () { soundCall('click'); startGame(); });
      on(btnHome, 'click', function () {
        soundCall('click');
        if (root.KAMPAI && typeof root.KAMPAI.goHome === 'function') root.KAMPAI.goHome();
      });
      on(btnFinishTest, 'click', function () { finishGame(false); });
      on(btnCamera, 'click', function () { soundCall('click'); enableCamera(); });

      var modeBtns = doc.querySelectorAll('[data-ar-mode]');
      for (var i = 0; i < modeBtns.length; i++) {
        (function (btn) {
          on(btn, 'click', function () {
            soundCall('click');
            setArMode(btn.getAttribute('data-ar-mode'));
          });
        })(modeBtns[i]);
      }

      on(root, 'resize', resizeCanvases);
      on(doc, 'visibilitychange', function () {
        state.paused = Boolean(doc.hidden);
      });

      if (root.KampaiVersus && typeof root.KampaiVersus.create === 'function') {
        vs = root.KampaiVersus.create({
          duration: cfg.DURATION_SEC,
          title: (data && data.title) || cfg.TITLE,
          rankBy: 'score',
          onPlay: function (info) { startGame(info && info.rng); },
          onEnd: function () { finishGame(true); },
        });
      }
    }

    function destroy() {
      if (state.destroyed) return;
      state.destroyed = true;
      state.playing = false;
      state.ended = true;
      stopTimer();
      stopFxLoop();
      stopAllTrackers();
      clearExplain();
      soundCall('bgmStop');
      if (particlePool) particlePool.clear();
      if (J && typeof J.reset === 'function') J.reset();
      for (var i = 0; i < cleanupFns.length; i++) {
        try { cleanupFns[i](); } catch (e) { /* ignore */ }
      }
      cleanupFns = [];
      if (vs && typeof vs.leave === 'function') {
        try { vs.leave(false); } catch (e) { /* ignore */ }
      }
      vs = null;
      if (activeInstance === api) activeInstance = null;
    }

    var api = {
      start: startGame,
      restart: startGame,
      finish: finishGame,
      destroy: destroy,
      setArMode: setArMode,
      enableCamera: enableCamera,
      selectTarget: selectTarget,
      getDebugRefs: function () {
        return { hands: hands, arZone: arZone, cameraOn: state.cameraOn };
      },
      getState: function () {
        return {
          arMode: state.arMode,
          cameraOn: state.cameraOn,
          playing: state.playing,
          paused: state.paused,
          ended: state.ended,
          score: Math.round(state.score),
          lives: state.lives,
          timeLeft: state.timeLeft,
          streak: state.streak,
          maxStreak: state.maxStreak,
          correct: state.correct,
          wrong: state.wrong,
          fever: state.fever,
          masteryPct: state.masteryPct,
          currentItem: state.currentItem,
          options: state.options.slice(),
        };
      },
    };

    activeInstance = api;
    wireUi();
    setArMode(state.arMode);
    resizeCanvases();
    return api;
  }

  root.KampaiEngines.ArMotion = {
    mount: mount,
  };

  function autoMount() {
    if (root.__KAMPAI_SUPPRESS_AUTO_MOUNT__) return;
    if (root.GAME_CONFIG && root.GAME_DATA && root.document && root.document.getElementById('arShell')) {
      mount(root.GAME_CONFIG, root.GAME_DATA);
    }
  }

  if (root.document && root.document.readyState === 'loading') {
    root.document.addEventListener('DOMContentLoaded', autoMount);
  } else {
    autoMount();
  }
})(typeof window !== 'undefined' ? window : globalThis);
