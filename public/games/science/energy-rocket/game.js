/* game.js — Energy Rocket Orbital Launch + KampaiHands AR + Tap Fallback + KampaiNet Altitude Race (IIFE) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG || {};
  var DATA = window.GAME_DATA || {};
  var K = window.KAMPAI;
  var J = window.KampaiJuice;

  if (K && typeof K.setSlug === 'function') K.setSlug(CFG.SLUG || 'energy-rocket');

  function $(id) { return document.getElementById(id); }

  function soundCall(name, a, b) {
    try {
      if (K && K.sound && typeof K.sound[name] === 'function') K.sound[name](a, b);
    } catch (_) { /* audio never blocks gameplay */ }
  }

  function juiceFeedback(tier, opts) {
    try {
      if (J && typeof J.feedback === 'function') J.feedback(tier, opts);
    } catch (_) { /* juice never blocks gameplay */ }
  }

  function isNarrowViewport() {
    return (window.innerWidth || 1280) <= 520;
  }

  var state = {
    started: false,
    ended: false,
    destroyed: false,
    charging: false,
    stageLocked: false,
    mode: 'solo', // solo | versus | online
    vsInRound: false,
    vsMode: null,
    rng: Math.random,
    masteryLoop: null,
    stageIndex: 0,
    stagesPlanned: CFG.ROUNDS || 6,
    currentStage: null,
    quizAnswered: false,
    charge: 0,
    altitude: 0,
    score: 0,
    launchedCount: 0,
    correctCount: 0,
    streak: 0,
    maxStreak: 0,
    act: 1,
    secLeft: CFG.ROUND_SEC || 20,
    cameraOn: false,
    rivalsSmoothed: {},
    lastRivalStripKey: '',
    stars: [],
    timerId: null,
    nextTimerId: null,
    explainTimerId: null,
    rafId: 0,
    lastTs: 0,
    launchAnimT: 0,
  };

  var hands = null;
  var prevLeftHand = null;
  var prevRightHand = null;
  var camRequestId = 0;
  var vs = null;
  var arCanvas = $('arCanvas');
  var arCtx = null;
  try {
    arCtx = arCanvas && typeof arCanvas.getContext === 'function' ? arCanvas.getContext('2d') : null;
  } catch (_) { arCtx = null; }
  var orbitalCanvas = $('orbitalCanvas');
  var orbitalCtx = null;
  try {
    orbitalCtx = orbitalCanvas && typeof orbitalCanvas.getContext === 'function' ? orbitalCanvas.getContext('2d') : null;
  } catch (_) { orbitalCtx = null; }
  var particlePool = (J && typeof J.createParticlePool === 'function') ? J.createParticlePool(100) : null;

  function initStars() {
    state.stars = [];
    for (var i = 0; i < 42; i++) {
      state.stars.push({
        x: (i * 97) % 1000 / 1000,
        y: (i * 193) % 1000 / 1000,
        r: (i % 3) + 1,
      });
    }
  }
  initStars();

  function isCompetitiveMode() {
    return state.vsInRound && (state.vsMode === 'local' || state.vsMode === 'online');
  }

  function clearTimers() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    if (state.nextTimerId) { clearTimeout(state.nextTimerId); state.nextTimerId = null; }
    if (state.explainTimerId) { clearTimeout(state.explainTimerId); state.explainTimerId = null; }
    if (state.rafId && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
  }

  // ── Check 10 AR Cleanup + async camRequestId race guard ──
  function stopHands() {
    camRequestId += 1;
    if (hands) {
      try { hands.stop(); } catch (_) { /* ignore */ }
      hands = null;
    }
    prevLeftHand = null;
    prevRightHand = null;
    if (arCtx && arCanvas) {
      arCtx.clearRect(0, 0, arCanvas.width, arCanvas.height);
    }
    state.cameraOn = false;
    var vid = $('arVideo');
    if (vid) vid.hidden = true;
    if ($('btnCamera')) {
      $('btnCamera').classList.remove('cam-on');
      $('btnCamera').textContent = '📷 กล้อง AR';
    }
    if ($('statusTag')) $('statusTag').textContent = '✋ โหมดแตะหน้าจอ (ไม่ใช้กล้อง)';
  }

  function handleHandsStatus(status) {
    if (status === 'camera-on') {
      if (!state.started || state.ended || state.destroyed) return;
      state.cameraOn = true;
      var vid = $('arVideo');
      if (vid) vid.hidden = false;
      if ($('btnCamera')) {
        $('btnCamera').classList.add('cam-on');
        $('btnCamera').textContent = '🚫 ปิดกล้อง';
      }
      if ($('statusTag')) $('statusTag').textContent = '🎥 ขยับมือหน้ากล้องเพื่อเติมพลัง!';
    } else if (status === 'no-camera' || status === 'error' || status === 'no-hands-lib' || status === 'stopped') {
      state.cameraOn = false;
      var v = $('arVideo');
      if (v) v.hidden = true;
      if ($('btnCamera')) {
        $('btnCamera').classList.remove('cam-on');
        $('btnCamera').textContent = '📷 กล้อง AR';
      }
      if ($('statusTag')) $('statusTag').textContent = '✋ โหมดแตะหน้าจอ (ไม่พบกล้อง)';
    }
  }

  function toggleCamera() {
    if (state.cameraOn || hands) {
      stopHands();
      return;
    }
    if (!window.KampaiHands || typeof window.KampaiHands.create !== 'function') {
      handleHandsStatus('no-hands-lib');
      return;
    }
    var reqId = ++camRequestId;
    var inst = window.KampaiHands.create({
      video: '#arVideo',
      canvas: '#arCanvas',
      tuning: CFG.HANDS_TUNING || {},
      onStatus: function (st) {
        if (reqId !== camRequestId) return;
        handleHandsStatus(st);
      },
    });
    hands = inst;
    if (inst && typeof inst.start === 'function') {
      Promise.resolve(inst.start()).then(function (ok) {
        if (reqId !== camRequestId || !state.started || state.ended || state.destroyed) {
          if (inst && typeof inst.stop === 'function') {
            try { inst.stop(); } catch (_) { /* ignore */ }
          }
          if (hands === inst) hands = null;
          return;
        }
        if (!ok) handleHandsStatus('no-camera');
      }).catch(function () {
        if (reqId !== camRequestId) return;
        stopHands();
        handleHandsStatus('error');
      });
    }
  }

  // ── Safe DOM Helpers (zero innerHTML) ──
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(function (el) {
      el.classList.toggle('active', el.id === id);
    });
  }

  function renderPlayer() {
    var chip = $('player-chip');
    var s = K && K.student;
    var st = K && K.stats;
    if (!chip || !s) return;
    chip.textContent = '';
    var ini = document.createElement('div');
    ini.className = 'ini';
    ini.textContent = String(s.displayName || '?').charAt(0);
    var span = document.createElement('span');
    span.textContent = s.displayName + (st ? (' · สถิติ ' + Number(st.personalBest || 0).toLocaleString()) : '');
    chip.appendChild(ini);
    chip.appendChild(span);
    chip.hidden = false;
  }

  function renderLeaderboard(listId, rows) {
    var el = $(listId);
    if (!el) return;
    el.textContent = '';
    var list = Array.isArray(rows) ? rows : [];
    if (!list.length) {
      var li = document.createElement('li');
      li.style.justifyContent = 'center';
      li.style.color = '#64748b';
      li.textContent = 'ยังไม่มีผู้เล่น — เป็นคนแรกสิ!';
      el.appendChild(li);
      return;
    }
    var medals = ['🥇', '🥈', '🥉'];
    list.slice(0, 5).forEach(function (r) {
      var li = document.createElement('li');
      var rank = document.createElement('span');
      rank.className = 'lb-rank';
      rank.textContent = medals[(r.rank || 0) - 1] || String(r.rank || '·');
      var name = document.createElement('span');
      name.className = 'lb-name';
      name.textContent = String(r.displayName || r.display_name || '?') + ((r.isMe || r.is_me) ? ' (คุณ)' : '');
      var sc = document.createElement('span');
      sc.className = 'lb-score';
      sc.textContent = Number(r.personalBest != null ? r.personalBest : (r.score || 0)).toLocaleString();
      li.appendChild(rank);
      li.appendChild(name);
      li.appendChild(sc);
      el.appendChild(li);
    });
  }

  function showExplain(title, text, good, durMs) {
    var el = $('explainBanner');
    if (!el) return;
    if (state.explainTimerId) { clearTimeout(state.explainTimerId); state.explainTimerId = null; }
    el.classList.toggle('good', Boolean(good));
    if ($('expTitle')) $('expTitle').textContent = title;
    if ($('expText')) $('expText').textContent = text;
    el.hidden = false;
    state.explainTimerId = setTimeout(function () {
      el.hidden = true;
    }, durMs || CFG.EXPLAIN_MS || 2000);
  }

  function updateRivalStrip() {
    var strip = $('rivalStrip');
    if (!strip) return;
    if (!isCompetitiveMode() || !vs || typeof vs.opponents !== 'function') {
      strip.hidden = true;
      state.lastRivalStripKey = '';
      return;
    }
    var opps = (vs.opponents() || []).filter(function (o) { return o && !o.me; });
    if (!opps.length) {
      strip.hidden = true;
      state.lastRivalStripKey = '';
      return;
    }
    var key = opps.map(function (o) {
      var val = typeof o.v === 'number' ? Math.round(o.v) : (Number(o.score) || 0);
      return (o.id || o.name || '') + ':' + val;
    }).join('|');
    if (key === state.lastRivalStripKey) return;
    state.lastRivalStripKey = key;
    strip.textContent = '';
    opps.slice(0, 4).forEach(function (o) {
      var val = typeof o.v === 'number' ? Math.round(o.v) : (Number(o.score) || 0);
      var sp = document.createElement('span');
      sp.textContent = '🚀 ' + (o.name || 'คู่แข่ง') + ' ' + val;
      strip.appendChild(sp);
    });
    strip.hidden = false;
  }

  function updateActAndBgm() {
    var acts = CFG.PACING_ACTS || [];
    var actNum = 1;
    for (var i = 0; i < acts.length; i++) {
      if (state.altitude >= (acts[i].altMin || 0)) actNum = acts[i].act;
    }
    state.act = actNum;
    var actCfg = acts[Math.max(0, Math.min(acts.length - 1, actNum - 1))] || { bgmIntensity: 0.45 };
    try {
      if (K && K.sound && typeof K.sound.setBgmIntensity === 'function') {
        K.sound.setBgmIntensity(actCfg.bgmIntensity || 0.45);
      }
    } catch (_) { /* ignore */ }
  }

  function pollHandsFrame() {
    if (!hands || !state.cameraOn || hands.mode !== 'camera') return;
    if (arCtx && arCanvas) {
      var aw = window.innerWidth || 1280;
      var ah = window.innerHeight || 720;
      if (arCanvas.width !== aw || arCanvas.height !== ah) {
        arCanvas.width = aw;
        arCanvas.height = ah;
      }
      arCtx.clearRect(0, 0, arCanvas.width, arCanvas.height);
      if (typeof hands.drawSkeleton === 'function') {
        if (hands.leftLandmarks) hands.drawSkeleton(arCtx, hands.leftLandmarks, '#38bdf8', 'L');
        if (hands.rightLandmarks) hands.drawSkeleton(arCtx, hands.rightLandmarks, '#f97316', 'R');
      }
    }
    if (!state.charging || state.ended) return;
    var delta = 0;
    var lh = hands.leftHand;
    if (lh && lh.active && typeof lh.x === 'number' && typeof lh.y === 'number') {
      if (prevLeftHand) delta += Math.hypot(lh.x - prevLeftHand.x, lh.y - prevLeftHand.y);
      prevLeftHand = { x: lh.x, y: lh.y };
    } else {
      prevLeftHand = null;
    }
    var rh = hands.rightHand;
    if (rh && rh.active && typeof rh.x === 'number' && typeof rh.y === 'number') {
      if (prevRightHand) delta += Math.hypot(rh.x - prevRightHand.x, rh.y - prevRightHand.y);
      prevRightHand = { x: rh.x, y: rh.y };
    } else {
      prevRightHand = null;
    }
    if (delta > 0.008) {
      addCharge(Math.min(0.18, delta * (CFG.HAND_ENERGY_K || 1.2)));
    }
  }

  function updateHud() {
    if ($('scoreVal')) $('scoreVal').textContent = String(state.score);
    if ($('altVal')) $('altVal').textContent = String(Math.round(state.altitude));
    if ($('roundPill')) {
      var shown = Math.min(state.stageIndex + 1, Math.max(1, state.stagesPlanned));
      var retryTag = (state.currentStage && state.currentStage._isRetry) ? ' (ทบทวน)' : '';
      $('roundPill').textContent = 'จรวด ' + shown + '/' + state.stagesPlanned + retryTag;
    }
    if ($('timeVal')) $('timeVal').textContent = String(Math.max(0, state.secLeft));
    var timerPill = $('timerPill');
    if (timerPill) {
      timerPill.hidden = isCompetitiveMode();
      timerPill.classList.toggle('warn', !isCompetitiveMode() && state.secLeft <= 6);
    }
    var pct = Math.round(state.charge * 100);
    if ($('meterFill')) $('meterFill').style.width = pct + '%';
    if ($('meterPct')) $('meterPct').textContent = pct + '%';
  }

  // ── Parallax Orbital Launch Canvas + Thruster Particles + Camera Rumble ──
  function renderOrbitalFrame(ts) {
    state.rafId = 0;
    if (!orbitalCtx || !orbitalCanvas) return;
    var now = ts || Date.now();
    var dt = state.lastTs ? Math.min(0.05, Math.max(0.001, (now - state.lastTs) / 1000)) : 0.016;
    state.lastTs = now;

    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 720;
    if (orbitalCanvas.width !== w || orbitalCanvas.height !== h) {
      orbitalCanvas.width = w;
      orbitalCanvas.height = h;
    }

    var ctx = orbitalCtx;
    ctx.clearRect(0, 0, w, h);

    pollHandsFrame();

    // Camera rumble scaled by reduceShake inside KampaiJuice
    var cam = (J && typeof J.sampleCamera === 'function')
      ? J.sampleCamera(dt, { maxOffsetX: 8, maxOffsetY: 8, maxRoll: 0 })
      : { offsetX: 0, offsetY: 0 };

    ctx.save();
    ctx.translate(cam.offsetX || 0, cam.offsetY || 0);

    // Parallax atmosphere -> stratosphere -> deep space gradient
    var frac = Math.min(1, state.altitude / 900);
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    if (frac < 0.45) {
      grad.addColorStop(0, '#0ea5e9');
      grad.addColorStop(0.65, '#1e3a8a');
      grad.addColorStop(1, '#0f172a');
    } else if (frac < 0.8) {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.55, '#1e1b4b');
      grad.addColorStop(1, '#312e81');
    } else {
      grad.addColorStop(0, '#020617');
      grad.addColorStop(1, '#1e1b4b');
    }
    ctx.fillStyle = grad;
    ctx.globalAlpha = state.cameraOn ? 0.42 : 1;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;

    // Stars fade in as rocket ascends
    var starAlpha = Math.max(0.15, Math.min(1, frac * 1.4));
    ctx.fillStyle = 'rgba(255,255,255,' + starAlpha.toFixed(2) + ')';
    for (var i = 0; i < state.stars.length; i++) {
      var st = state.stars[i];
      var sy = ((st.y + state.altitude * 0.0012 + (state.launchAnimT * 0.25)) % 1) * h;
      ctx.beginPath();
      ctx.arc(st.x * w, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shared score-based race rail so player and rivals share an identical apples-to-apples axis
    var opps = (isCompetitiveMode() && vs && typeof vs.opponents === 'function')
      ? (vs.opponents() || []).filter(function (o) { return o && !o.me; })
      : [];
    var rivalValues = opps.map(function (o) {
      return typeof o.v === 'number' ? o.v : (Number(o.score) || 0);
    });
    var railMax = Math.max.apply(null, [600, state.score].concat(rivalValues));

    var railX = w - 28;
    var railTop = 100;
    var railBot = h - 190;
    if (railBot > railTop + 40) {
      ctx.strokeStyle = 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(railX, railBot);
      ctx.lineTo(railX, railTop);
      ctx.stroke();

      // Player marker (score / shared railMax)
      var py = railBot - Math.min(1, state.score / railMax) * (railBot - railTop);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(railX, py, 7, 0, Math.PI * 2);
      ctx.fill();

      // Interpolated rival markers from KampaiNet / KampaiVersus on the same score axis
      if (opps.length) {
        var cols = ['#fb923c', '#f472b6', '#22d3ee', '#a78bfa'];
        for (var oi = 0; oi < opps.length; oi++) {
          var o = opps[oi];
          var rid = String(o.id || o.name || oi);
          var rv = rivalValues[oi];
          var ty = railBot - Math.min(1, rv / railMax) * (railBot - railTop);
          var curY = state.rivalsSmoothed[rid] !== undefined ? state.rivalsSmoothed[rid] : ty;
          curY += (ty - curY) * Math.min(1, dt * 6);
          state.rivalsSmoothed[rid] = curY;
          ctx.fillStyle = cols[oi % cols.length];
          ctx.beginPath();
          ctx.arc(railX, curY, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    if (isCompetitiveMode()) updateRivalStrip();

    // Rocket sprite positioned cleanly in middle band
    var rx = w / 2;
    var baseRy = h * 0.56;
    var ry = baseRy - state.charge * (h * 0.14) - state.launchAnimT * (h * 0.45);
    if (state.launchAnimT > 0) state.launchAnimT = Math.min(1, state.launchAnimT + dt * 1.4);

    // Thruster flame + pooled sparks
    if (state.charge > 0.05 && particlePool) {
      particlePool.spawn(rx, ry + 34, {
        shape: 'spark',
        count: Math.max(1, Math.round(state.charge * 3)),
        angle: Math.PI / 2,
        spread: 0.7,
        colors: ['#fde047', '#f97316', '#ef4444'],
      });
    }
    if (particlePool) {
      particlePool.update(dt);
      particlePool.draw(ctx);
    }

    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚀', rx, ry);

    ctx.restore();

    if (state.started && !state.destroyed && typeof window.requestAnimationFrame === 'function') {
      state.rafId = window.requestAnimationFrame(renderOrbitalFrame);
    }
  }

  function ensureRenderLoop() {
    if (!state.rafId && orbitalCtx && typeof window.requestAnimationFrame === 'function') {
      state.lastTs = 0;
      state.rafId = window.requestAnimationFrame(renderOrbitalFrame);
    }
  }

  // ── Core Gameplay: Charge, Energy Question, Launch ──
  function addCharge(amount) {
    if (!state.charging || state.ended) return;
    state.charge = Math.max(0, Math.min(1, state.charge + amount));
    state.altitude += amount * 22;
    if (J && typeof J.addTrauma === 'function') J.addTrauma(Math.min(0.18, amount * 0.5));
    updateActAndBgm();
    updateHud();
    if (state.charge >= 1) {
      launchStage(true);
    }
  }

  function renderChoices(st) {
    var grid = $('choicesGrid');
    if (!grid) return;
    grid.textContent = '';
    if (!st || !Array.isArray(st.options)) return;
    st.options.forEach(function (optText) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = optText;
      btn.addEventListener('click', function () {
        if (!state.charging || state.quizAnswered || state.stageLocked) return;
        state.quizAnswered = true;
        var ok = optText === st.answer;
        btn.classList.add(ok ? 'correct' : 'wrong');
        var rec = state.masteryLoop ? state.masteryLoop.record(st.id, ok) : { streak: 0, fever: false, reQueued: false };
        if (ok) {
          state.correctCount += 1;
          state.streak = rec.streak;
          if (state.streak > state.maxStreak) state.maxStreak = state.streak;
          state.score += 50 + (rec.fever ? 25 : 0);
          soundCall('correct');
          juiceFeedback('medium', { x: (window.innerWidth || 1280) / 2, y: (window.innerHeight || 720) * 0.45 });
          showExplain('✅ ถูกต้อง! +42% เชื้อเพลิง', st.fact, true, 1600);
          if (isCompetitiveMode() && vs && typeof vs.report === 'function') vs.report(state.score, { correct: state.correctCount });
          addCharge(CFG.QUIZ_BOOST || 0.42);
        } else {
          state.streak = 0;
          soundCall('wrong');
          juiceFeedback('small', { x: (window.innerWidth || 1280) / 2, y: (window.innerHeight || 720) * 0.45 });
          Array.prototype.forEach.call(grid.children, function (c) {
            if (c.textContent === st.answer) c.classList.add('correct');
          });
          var note = rec.reQueued ? ' (จะนำกลับมาให้ทบทวนอีก!)' : '';
          showExplain('💡 ' + st.answer, st.explain + note, false, CFG.EXPLAIN_MS || 2000);
        }
        updateHud();
      });
      grid.appendChild(btn);
    });
  }

  function loadNextStage() {
    if (state.ended) return;
    if (!state.masteryLoop) { endGame('clear'); return; }
    var st = state.masteryLoop.next();
    if (!st) { endGame('clear'); return; }
    state.currentStage = st;
    state.quizAnswered = false;
    state.stageLocked = false;
    state.charge = 0;
    state.launchAnimT = 0;
    state.charging = true;
    state.secLeft = CFG.ROUND_SEC || 20;

    if ($('chainBadge')) $('chainBadge').textContent = st.chain || st.name;
    if ($('promptText')) $('promptText').textContent = st.prompt;
    renderChoices(st);
    updateHud();

    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    if (!isCompetitiveMode()) {
      state.timerId = setInterval(function () {
        if (!state.charging || state.ended) return;
        state.secLeft -= 1;
        updateHud();
        if (state.secLeft <= 0) {
          launchStage(false);
        }
      }, 1000);
    }
  }

  function launchStage(full) {
    if (!state.charging || state.stageLocked) return;
    state.charging = false;
    state.stageLocked = true;
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    state.launchedCount += 1;
    state.launchAnimT = 0.05;

    if (full) {
      state.score += 100 + Math.max(0, state.secLeft) * 5;
      state.altitude += 120;
      soundCall('victory');
      if (particlePool) {
        particlePool.spawn((window.innerWidth || 1280) / 2, (window.innerHeight || 720) * 0.45, {
          shape: 'confetti',
          count: 26,
        });
      }
      juiceFeedback('large', { x: (window.innerWidth || 1280) / 2, y: (window.innerHeight || 720) * 0.45 });
      showExplain('🚀 ทะยานสู่วงโคจร!', state.currentStage ? state.currentStage.fact : '', true, 1200);
    } else {
      state.score += Math.round(state.charge * 60);
      state.altitude += Math.round(state.charge * 60);
      soundCall('timeUp');
    }

    if (isCompetitiveMode() && vs && typeof vs.report === 'function') {
      vs.report(state.score, { correct: state.correctCount });
    }
    updateActAndBgm();
    updateHud();

    state.nextTimerId = setTimeout(function () {
      state.stageIndex += 1;
      loadNextStage();
    }, full ? 1200 : 900);
  }

  function beginRound(modeName, rngFn) {
    clearTimers();
    stopHands();
    state.destroyed = false;
    state.ended = false;
    state.started = true;
    state.mode = modeName || 'solo';
    state.rng = typeof rngFn === 'function' ? rngFn : Math.random;
    state.stageIndex = 0;
    state.score = 0;
    state.altitude = 0;
    state.launchedCount = 0;
    state.correctCount = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.act = 1;
    state.rivalsSmoothed = {};
    state.lastRivalStripKey = '';

    var maxChoices = isNarrowViewport() ? 2 : 4;
    var items = DATA.generateRound(CFG.ROUNDS || 6, maxChoices, state.rng);
    state.stagesPlanned = items.length;
    var competitive = isCompetitiveMode();
    state.masteryLoop = window.KampaiEngines.createMasteryLoop({
      items: items,
      roundSize: items.length,
      maxRetries: competitive ? 0 : (CFG.MAX_RETRIES || 2),
      feverThreshold: CFG.FEVER_THRESHOLD || 3,
      rng: state.rng,
    });

    showScreen('gameScreen');
    if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') KAMPAI.beginRound();
    soundCall('unlock');
    try {
      if (K && K.sound && typeof K.sound.bgmStart === 'function') K.sound.bgmStart();
    } catch (_) { /* ignore */ }
    updateActAndBgm();
    ensureRenderLoop();
    loadNextStage();
  }

  function endGame(reason) {
    if (state.ended) return;
    state.ended = true;
    state.started = false;
    state.charging = false;
    clearTimers();
    stopHands();
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) { /* ignore */ }

    var handedToVersus = false;
    if (isCompetitiveMode() && vs && typeof vs.finish === 'function') {
      handedToVersus = Boolean(vs.finish(state.score, { correct: state.correctCount }));
    }
    var suppressSoloSubmit = handedToVersus || (reason === 'versus_end');
    state.vsInRound = false;
    state.vsMode = null;

    if (!suppressSoloSubmit && window.KAMPAI && typeof window.KAMPAI.submitScore === 'function') {
      KAMPAI.submitScore(state.score, {
        mode: state.mode === 'solo' ? 'normal' : state.mode,
        correct: state.correctCount,
        maxStreak: state.maxStreak,
      });
    }

    soundCall(state.launchedCount >= 1 ? 'victory' : 'gameOver');
    showScreen('resultScreen');
    if ($('finalScore')) $('finalScore').textContent = String(state.score);
    if ($('finalDetail')) {
      $('finalDetail').textContent = 'ปล่อยจรวด ' + state.launchedCount + ' ลูก · ความสูง ' + Math.round(state.altitude) + ' กม. · ตอบถูก ' + state.correctCount;
    }
  }

  function leaveVersusIfActive() {
    if (state.vsInRound && vs && typeof vs.leave === 'function') {
      try { vs.leave(false); } catch (_) { /* ignore */ }
    }
    state.vsInRound = false;
    state.vsMode = null;
  }

  function destroy() {
    state.destroyed = true;
    clearTimers();
    stopHands();
    leaveVersusIfActive();
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) { /* ignore */ }
  }

  function ensureVersus() {
    if (vs) return vs;
    if (window.KampaiVersus && typeof window.KampaiVersus.create === 'function') {
      vs = window.KampaiVersus.create({
        duration: CFG.DURATION_SEC || 90,
        title: CFG.TITLE || 'จรวดพลังงาน',
        rankBy: 'score',
        onPlay: function (opts) {
          var m = (opts && opts.mode) || 'local';
          state.vsInRound = true;
          state.vsMode = m;
          beginRound(m === 'local' ? 'versus' : 'online', (opts && opts.rng) || Math.random);
        },
        onEnd: function () {
          endGame('versus_end');
        },
      });
    }
    return vs;
  }

  // Event bindings
  if ($('startBtn')) $('startBtn').addEventListener('click', function () {
    state.vsInRound = false;
    state.vsMode = null;
    beginRound('solo', Math.random);
  });
  if ($('restartBtn')) $('restartBtn').addEventListener('click', function () {
    state.vsInRound = false;
    state.vsMode = null;
    beginRound('solo', Math.random);
  });
  if ($('pushBtn')) $('pushBtn').addEventListener('click', function () {
    soundCall('click');
    addCharge(CFG.TAP_BOOST || 0.18);
  });
  if ($('btnCamera')) $('btnCamera').addEventListener('click', toggleCamera);
  if ($('vsBtn')) $('vsBtn').addEventListener('click', function () {
    soundCall('unlock');
    var inst = ensureVersus();
    if (inst && typeof inst.openMenu === 'function') inst.openMenu();
  });
  if ($('quitBtn')) $('quitBtn').addEventListener('click', function () { destroy(); if (K && K.goHome) K.goHome(); });
  if ($('homeBtn')) $('homeBtn').addEventListener('click', function () { destroy(); if (K && K.goHome) K.goHome(); });
  if ($('btnFinishTest')) $('btnFinishTest').addEventListener('click', function () {
    if (!state.started && !state.ended) beginRound('solo', Math.random);
    endGame('test');
  });

  window.addEventListener('beforeunload', destroy);

  try {
    if (K && K.sound) {
      if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(CFG.BGM_PRESET || 'adventure');
      if (typeof K.sound.mountToggles === 'function') K.sound.mountToggles();
    }
  } catch (_) { /* audio never blocks gameplay */ }
  ensureVersus();
  if (K && typeof K.onReady === 'function') {
    K.onReady(function () {
      renderPlayer();
      renderLeaderboard('lbList', K.leaderboard);
    });
  } else {
    renderLeaderboard('lbList', []);
  }

  window.KAMPAI_GAME = {
    start: function () { state.vsInRound = false; state.vsMode = null; beginRound('solo', Math.random); },
    restart: function () { state.vsInRound = false; state.vsMode = null; beginRound('solo', Math.random); },
    refreshRivals: updateRivalStrip,
    pollHandsFrame: pollHandsFrame,
    getCharge: function () { return state.charge; },
    getScore: function () { return state.score; },
    destroy: destroy,
  };
})();
