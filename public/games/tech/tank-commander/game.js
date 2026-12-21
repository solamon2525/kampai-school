/* game.js — Tank Commander Phaser 3 Command-Queue Arena (plain script IIFE, zero innerHTML) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG || {};
  var DATA = window.GAME_DATA || {};
  var K = window.KAMPAI;
  var J = window.KampaiJuice;
  var KP = window.KampaiPhaser || null;

  var WORLD_W = CFG.WIDTH || 1280;
  var WORLD_H = CFG.HEIGHT || 720;
  var SHOOT_RANGE = CFG.SHOOT_RANGE || 2;
  var MAX_QUEUE = CFG.MAX_QUEUE_LEN || 20;

  if (K && typeof K.setSlug === 'function') K.setSlug(CFG.SLUG || 'tank-commander');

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

  var state = {
    started: false,
    ended: false,
    chapterFilter: 'all',
    mode: 'solo', // solo | versus | online
    vsInRound: false,
    vsMode: null,
    rng: Math.random,
    masteryLoop: null,
    currentLevel: null,
    levelsCleared: 0,
    levelsAttempted: 0,
    totalStars: 0,
    score: 0,
    act: 1,
    timeLeft: CFG.DURATION_SEC || 120,
    streak: 0,
    maxStreak: 0,
    queue: [],
    execIndex: -1,
    bugIndex: -1,
    isRunning: false,
    isPaused: false,
    levelClearing: false,
    tank: { x: 0, y: 0, dir: 0, recoil: 0, alive: {} },
    prevCmd: null,
    laserBeam: null,
    quizIndex: 0,
    quizLocked: false,
    quizFromGame: false,
    answeredQuizIds: {},
    timerId: null,
    stepTimerId: null,
    bannerTimerId: null,
    fxRafId: 0,
    fxLastTs: 0,
  };

  var vs = null;
  var phaserGame = null;
  var activeScene = null;
  var juiceHandle = null;
  var fxCanvas = $('fxCanvas');
  var fxCtx = null;
  try {
    fxCtx = fxCanvas && typeof fxCanvas.getContext === 'function' ? fxCanvas.getContext('2d') : null;
  } catch (_) { fxCtx = null; }
  var particlePool = (J && typeof J.createParticlePool === 'function') ? J.createParticlePool(120) : null;

  function isCompetitiveMode() {
    return state.vsInRound && (state.vsMode === 'local' || state.vsMode === 'online');
  }

  function clearTimers() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    if (state.stepTimerId) { clearTimeout(state.stepTimerId); state.stepTimerId = null; }
    if (state.bannerTimerId) { clearTimeout(state.bannerTimerId); state.bannerTimerId = null; }
  }

  function keyOf(x, y) { return x + ',' + y; }

  function gridMetrics(level) {
    var cols = (level && level.gridW) || 6;
    var rows = (level && level.gridH) || 5;
    var topPad = 104;
    var botPad = 236;
    var sidePad = 80;
    var availW = WORLD_W - sidePad * 2;
    var availH = WORLD_H - topPad - botPad;
    var cell = Math.floor(Math.min(availW / cols, availH / rows));
    var ox = Math.floor((WORLD_W - cell * cols) / 2);
    var oy = Math.floor(topPad + (availH - cell * rows) / 2);
    return { cols: cols, rows: rows, cell: cell, ox: ox, oy: oy };
  }

  // ── FX Particle Loop (canvas overlay scaled to viewport) ──
  function resizeFx() {
    if (!fxCanvas) return;
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 720;
    if (fxCanvas.width !== w || fxCanvas.height !== h) {
      fxCanvas.width = w;
      fxCanvas.height = h;
    }
  }

  function spawnSparkAtCell(gx, gy, shape, count, colors) {
    if (!particlePool || !state.currentLevel) return;
    var m = gridMetrics(state.currentLevel);
    var wx = m.ox + (gx + 0.5) * m.cell;
    var wy = m.oy + (gy + 0.5) * m.cell;
    var vw = window.innerWidth || WORLD_W;
    var vh = window.innerHeight || WORLD_H;
    var scale = Math.min(vw / WORLD_W, vh / WORLD_H);
    var offX = (vw - WORLD_W * scale) / 2;
    var offY = (vh - WORLD_H * scale) / 2;
    particlePool.spawn(offX + wx * scale, offY + wy * scale, {
      shape: shape || 'spark',
      count: count || 14,
      colors: colors || ['#fbbf24', '#38bdf8', '#f87171', '#fef08a'],
    });
  }

  function tickFx(ts) {
    state.fxRafId = 0;
    if (!fxCtx || !fxCanvas) return;
    var now = ts || Date.now();
    var dt = state.fxLastTs ? Math.min(0.05, Math.max(0.001, (now - state.fxLastTs) / 1000)) : 0.016;
    state.fxLastTs = now;
    resizeFx();
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    if (particlePool) {
      particlePool.update(dt);
      particlePool.draw(fxCtx);
    }
    if (state.started && typeof window.requestAnimationFrame === 'function') {
      state.fxRafId = window.requestAnimationFrame(tickFx);
    }
  }

  function ensureFxLoop() {
    if (!state.fxRafId && fxCtx && typeof window.requestAnimationFrame === 'function') {
      state.fxLastTs = 0;
      state.fxRafId = window.requestAnimationFrame(tickFx);
    }
  }

  // ── Safe DOM helpers (zero innerHTML) ──
  function renderPlayer() {
    var chip = $('player-chip');
    var s = K && K.student;
    var st = K && K.stats;
    if (!chip || !s) return;
    chip.textContent = '';
    var init = document.createElement('div');
    init.className = 'pc-init';
    init.textContent = String(s.displayName || '?').charAt(0);
    var span = document.createElement('span');
    span.textContent = s.displayName + (st ? (' · สถิติ ' + Number(st.personalBest || 0).toLocaleString()) : '');
    chip.appendChild(init);
    chip.appendChild(span);
    chip.hidden = false;
  }

  function renderLeaderboard(listId, rows) {
    var el = $(listId);
    if (!el) return;
    el.textContent = '';
    var list = Array.isArray(rows) ? rows : [];
    if (!list.length) {
      var empty = document.createElement('li');
      empty.className = 'lb-empty';
      empty.textContent = 'ยังไม่มีผู้เล่น — เป็นคนแรกสิ!';
      el.appendChild(empty);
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
      var sub = document.createElement('span');
      sub.className = 'lb-sub';
      sub.textContent = Number(r.personalBest != null ? r.personalBest : (r.score || 0)).toLocaleString() + ' แต้ม';
      li.appendChild(rank);
      li.appendChild(name);
      li.appendChild(sub);
      el.appendChild(li);
    });
  }

  function showBanner(title, text, isOk, durationMs) {
    var banner = $('bugBanner');
    if (!banner) return;
    if (state.bannerTimerId) { clearTimeout(state.bannerTimerId); state.bannerTimerId = null; }
    banner.classList.toggle('is-ok', Boolean(isOk));
    if ($('bugTitle')) $('bugTitle').textContent = title;
    if ($('bugText')) $('bugText').textContent = text;
    banner.hidden = false;
    if (durationMs && durationMs > 0) {
      state.bannerTimerId = setTimeout(function () {
        banner.hidden = true;
      }, durationMs);
    }
  }

  function hideBanner() {
    if (state.bannerTimerId) { clearTimeout(state.bannerTimerId); state.bannerTimerId = null; }
    if ($('bugBanner')) $('bugBanner').hidden = true;
  }

  function updateActAndBgm() {
    var acts = CFG.PACING_ACTS || [];
    var actCfg = acts[Math.min(acts.length - 1, Math.max(0, state.act - 1))] || { bgmIntensity: 0.45 };
    try {
      if (K && K.sound && typeof K.sound.setBgmIntensity === 'function') {
        K.sound.setBgmIntensity(actCfg.bgmIntensity || 0.45);
      }
    } catch (_) { /* ignore */ }
  }

  function updateHud() {
    if ($('scoreVal')) $('scoreVal').textContent = String(state.score);
    if ($('starsVal')) $('starsVal').textContent = String(state.totalStars);
    if ($('actVal')) $('actVal').textContent = String(state.act);
    if ($('timeVal')) $('timeVal').textContent = String(Math.max(0, state.timeLeft));
    var timerPill = $('timerPill');
    if (timerPill) {
      timerPill.hidden = isCompetitiveMode();
      timerPill.classList.toggle('warn', !isCompetitiveMode() && state.timeLeft <= 20);
    }
    if ($('levelPill') && state.currentLevel) {
      $('levelPill').textContent = 'ผ่าน ' + state.levelsCleared + ' ด่าน';
    }
    if ($('btnQuiz')) {
      $('btnQuiz').hidden = isCompetitiveMode();
      $('btnQuiz').disabled = isCompetitiveMode();
    }
    if ($('missionStrip') && state.currentLevel) {
      $('missionStrip').textContent = state.currentLevel.title + ' — ' + state.currentLevel.hint;
    }
    updateEfficiencyUI();
  }

  function updateEfficiencyUI() {
    var badge = $('algoEfficiencyBadge');
    if (!badge || !state.currentLevel) return;
    var opt = state.currentLevel.optimalSteps || 4;
    var stars = DATA.calcStars(state.queue.length, opt);
    badge.textContent = '⭐'.repeat(stars) + ' ' + state.queue.length + '/' + opt + ' คำสั่ง';
  }

  function renderQueueUI() {
    var list = $('cmd-queue-list');
    if (!list) return;
    list.textContent = '';
    if (!state.queue.length) {
      var empty = document.createElement('span');
      empty.className = 'cmd-empty';
      empty.textContent = 'แตะปุ่มด้านล่างเพื่อต่อบล็อกคำสั่ง...';
      list.appendChild(empty);
      updateEfficiencyUI();
      return;
    }
    state.queue.forEach(function (cmd, idx) {
      var meta = (DATA.COMMAND_META && DATA.COMMAND_META[cmd]) || { icon: '❓', label: cmd };
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cmd-block-chip';
      if (idx === state.execIndex) btn.classList.add('executing');
      if (idx === state.bugIndex) btn.classList.add('bug');
      btn.title = 'ลำดับที่ ' + (idx + 1) + ': ' + meta.label + ' (แตะเพื่อลบ)';
      var icon = document.createElement('span');
      icon.textContent = meta.icon;
      var txt = document.createElement('span');
      txt.textContent = (idx + 1) + '.' + meta.label;
      btn.appendChild(icon);
      btn.appendChild(txt);
      btn.addEventListener('click', function () {
        if (state.isRunning && !state.isPaused) return;
        state.queue.splice(idx, 1);
        state.bugIndex = -1;
        soundCall('click');
        renderQueueUI();
      });
      list.appendChild(btn);
    });
    updateEfficiencyUI();
  }

  function renderHeadlessBoard() {
    var board = $('headlessBoard');
    if (!board || board.hidden || !state.currentLevel) return;
    board.textContent = '';
    var lvl = state.currentLevel;
    var grid = document.createElement('div');
    grid.className = 'hl-grid';
    var wSet = {};
    var mSet = {};
    (lvl.walls || []).forEach(function (w) { wSet[keyOf(w.x, w.y)] = true; });
    (lvl.mines || []).forEach(function (m) { mSet[keyOf(m.x, m.y)] = true; });
    var arrows = ['▶', '▼', '◀', '▲'];
    for (var y = 0; y < lvl.gridH; y++) {
      for (var x = 0; x < lvl.gridW; x++) {
        var cell = document.createElement('div');
        cell.className = 'hl-cell';
        var k = keyOf(x, y);
        if (state.tank.x === x && state.tank.y === y) cell.textContent = arrows[state.tank.dir] || '▶';
        else if (wSet[k]) cell.textContent = '🧱';
        else if (mSet[k]) cell.textContent = '💣';
        else if (state.tank.alive[k]) cell.textContent = '🎯';
        grid.appendChild(cell);
      }
    }
    board.appendChild(grid);
  }

  function setRunControls(running) {
    if ($('btnCmdRun')) $('btnCmdRun').hidden = running;
    if ($('btnCmdPause')) $('btnCmdPause').hidden = !running;
  }

  function resetTankToLevel() {
    var lvl = state.currentLevel;
    if (!lvl) return;
    var alive = {};
    (lvl.targets || []).forEach(function (t) { alive[keyOf(t.x, t.y)] = true; });
    state.tank = {
      x: lvl.start.x,
      y: lvl.start.y,
      dir: lvl.start.dir,
      recoil: 0,
      alive: alive,
    };
    state.prevCmd = null;
    state.laserBeam = null;
    renderHeadlessBoard();
  }

  function loadLevel(lvl) {
    state.currentLevel = lvl;
    state.queue = [];
    state.execIndex = -1;
    state.bugIndex = -1;
    state.isRunning = false;
    state.isPaused = false;
    state.levelClearing = false;
    setRunControls(false);
    if (lvl && lvl.act) state.act = lvl.act;
    resetTankToLevel();
    renderQueueUI();
    hideBanner();
    if ($('algoStepperStatus')) {
      $('algoStepperStatus').textContent = lvl && lvl._isRetry ? '🔁 ทบทวนด่านอีกครั้ง' : 'พร้อมรับคำสั่ง';
    }
    updateActAndBgm();
    updateHud();
  }

  function nextLevel() {
    if (!state.masteryLoop) { endGame('clear'); return; }
    var nxt = state.masteryLoop.next();
    if (!nxt) {
      endGame('clear');
      return;
    }
    loadLevel(nxt);
  }

  // ── Command Queue Actions ──
  function addCommand(cmd) {
    if (!state.started || state.ended || state.levelClearing) return;
    if (state.isRunning && !state.isPaused) return;
    if (state.queue.length >= MAX_QUEUE) {
      showBanner('คิวเต็มแล้ว', 'สามารถใส่คำสั่งได้สูงสุด ' + MAX_QUEUE + ' บล็อก', false, 1600);
      return;
    }
    state.queue.push(cmd);
    state.bugIndex = -1;
    soundCall('click');
    renderQueueUI();
  }

  function undoCommand() {
    if (state.levelClearing) return;
    if (state.isRunning && !state.isPaused) return;
    if (!state.queue.length) return;
    state.queue.pop();
    state.bugIndex = -1;
    soundCall('click');
    renderQueueUI();
  }

  function clearQueue() {
    if (state.levelClearing) return;
    if (state.stepTimerId) { clearTimeout(state.stepTimerId); state.stepTimerId = null; }
    state.isRunning = false;
    state.isPaused = false;
    state.execIndex = -1;
    state.bugIndex = -1;
    state.queue = [];
    setRunControls(false);
    resetTankToLevel();
    renderQueueUI();
    if ($('algoStepperStatus')) $('algoStepperStatus').textContent = 'ล้างคิวแล้ว';
  }

  function handleLevelCleared() {
    state.levelClearing = true;
    var lvl = state.currentLevel;
    var stars = DATA.calcStars(state.queue.length, lvl.optimalSteps || 4);
    var rec = state.masteryLoop ? state.masteryLoop.record(lvl.id, true) : { streak: ++state.streak, fever: false };
    state.streak = rec.streak;
    if (state.streak > state.maxStreak) state.maxStreak = state.streak;
    state.levelsCleared += 1;
    state.levelsAttempted += 1;
    state.totalStars += stars;
    var gained = (CFG.BASE_CLEAR_SCORE || 100) + stars * (CFG.STAR_BONUS || 50) + (rec.fever ? 50 : 0);
    state.score += gained;
    if (isCompetitiveMode() && vs && typeof vs.report === 'function') {
      vs.report(state.score, { correct: state.levelsCleared });
    }
    soundCall(stars === 3 ? 'victory' : 'correct');
    juiceFeedback(stars === 3 ? 'large' : 'medium', { x: (window.innerWidth || 1280) / 2, y: (window.innerHeight || 720) * 0.4 });
    spawnSparkAtCell(state.tank.x, state.tank.y, 'confetti', 24);
    showBanner('🎉 เคลียร์ด่าน! +' + gained + ' แต้ม', 'ได้ ' + '⭐'.repeat(stars) + ' (' + state.queue.length + '/' + lvl.optimalSteps + ' คำสั่ง) — ' + lvl.explain, true, 2200);
    if ($('algoStepperStatus')) $('algoStepperStatus').textContent = '🎉 สำเร็จ ' + stars + ' ดาว!';
    updateHud();
    return { cleared: true, stars: stars, gained: gained, failIndex: -1, reason: '' };
  }

  function handleLevelFailed(failIndex, reason) {
    var lvl = state.currentLevel;
    state.bugIndex = failIndex;
    state.execIndex = -1;
    state.isRunning = false;
    state.isPaused = false;
    state.levelClearing = false;
    setRunControls(false);
    state.streak = 0;
    state.levelsAttempted += 1;
    var rec = state.masteryLoop ? state.masteryLoop.record(lvl.id, false) : { reQueued: false };
    soundCall('wrong');
    juiceFeedback('small', { x: (window.innerWidth || 1280) / 2, y: (window.innerHeight || 720) * 0.45 });
    spawnSparkAtCell(state.tank.x, state.tank.y, 'spark', 14, ['#ef4444', '#fb923c', '#fde047']);
    var note = rec.reQueued ? ' (ด่านนี้จะกลับมาให้แก้ใหม่!)' : '';
    showBanner('🐞 พบจุดบกพร่อง (Debugging)', reason + note, false, 3400);
    if ($('algoStepperStatus')) $('algoStepperStatus').textContent = '🐞 บั๊กที่ขั้นตอน #' + (failIndex + 1) + ' — แก้ไขแล้วลองใหม่!';
    renderQueueUI();
    updateHud();
    return { cleared: false, stars: 0, gained: 0, failIndex: failIndex, reason: reason, reQueued: Boolean(rec.reQueued) };
  }

  function runSingleExecStep(idx) {
    var lvl = state.currentLevel;
    var raw = state.queue[idx];
    if (raw === 'repeat2') {
      if (!state.prevCmd) {
        return { ok: false, event: 'bad-loop', reason: 'ขั้นตอนที่ ' + (idx + 1) + ': ไม่มีคำสั่งก่อนหน้าให้บล็อก 🔁 ซ้ำ!' };
      }
    }
    var actual = raw === 'repeat2' ? state.prevCmd : raw;
    if (raw !== 'repeat2') state.prevCmd = raw;
    var res = DATA.simulateStep(state.tank, actual, lvl, SHOOT_RANGE);
    if (res.event === 'hit' && res.hitTarget) {
      state.tank.recoil = 10;
      state.laserBeam = { x1: state.tank.x, y1: state.tank.y, x2: res.hitTarget.x, y2: res.hitTarget.y, ttl: 0.22 };
      if (J && typeof J.hitStop === 'function') J.hitStop(0.055);
      if (J && typeof J.addTrauma === 'function') J.addTrauma(0.32);
      soundCall('hit');
      spawnSparkAtCell(res.hitTarget.x, res.hitTarget.y, 'star', 18, ['#fbbf24', '#38bdf8', '#f87171']);
    } else if (res.event === 'miss') {
      state.tank.recoil = 6;
      var endPos = res.hitPos || { x: state.tank.x, y: state.tank.y };
      state.laserBeam = { x1: state.tank.x, y1: state.tank.y, x2: endPos.x, y2: endPos.y, ttl: 0.16 };
      soundCall('click');
    } else if (res.event === 'move' || res.event === 'turn' || res.event === 'avoid-turn') {
      soundCall('click');
    }
    renderHeadlessBoard();
    if (!res.ok) {
      return { ok: false, event: res.event, reason: 'ขั้นตอนที่ ' + (idx + 1) + ': ' + res.reason };
    }
    return { ok: true, event: res.event };
  }

  function stepLoop() {
    if (!state.isRunning || state.isPaused || state.ended) return;
    if (state.execIndex >= state.queue.length) {
      state.isRunning = false;
      state.execIndex = -1;
      setRunControls(false);
      var rem = Object.keys(state.tank.alive).length;
      if (rem === 0) {
        handleLevelCleared();
        state.stepTimerId = setTimeout(nextLevel, 1600);
      } else {
        handleLevelFailed(Math.max(0, state.queue.length - 1), 'ยังเหลือเป้าหมาย ' + rem + ' จุด (ระยะยิง ' + SHOOT_RANGE + ' ช่อง) — ลองเดินเข้าใกล้หรือหันปืนให้ตรง!');
      }
      return;
    }
    renderQueueUI();
    var r = runSingleExecStep(state.execIndex);
    if (!r.ok) {
      handleLevelFailed(state.execIndex, r.reason);
      return;
    }
    var acts = CFG.PACING_ACTS || [];
    var actCfg = acts[Math.min(acts.length - 1, Math.max(0, state.act - 1))] || { stepMs: 380 };
    state.stepTimerId = setTimeout(function () {
      state.execIndex += 1;
      stepLoop();
    }, actCfg.stepMs || 380);
  }

  function cmdRun() {
    if (!state.started || state.ended || state.levelClearing) return;
    if (!state.queue.length) {
      showBanner('ยังไม่มีคำสั่ง', 'แตะปุ่ม เดิน · เลี้ยว · ยิง เพื่อสร้างคิวคำสั่งก่อนกดรัน!', false, 1800);
      return;
    }
    if (state.isRunning && !state.isPaused) return;
    hideBanner();
    state.bugIndex = -1;
    if (!state.isPaused || state.execIndex < 0 || state.execIndex >= state.queue.length) {
      resetTankToLevel();
      state.execIndex = 0;
    }
    state.isRunning = true;
    state.isPaused = false;
    setRunControls(true);
    if ($('algoStepperStatus')) $('algoStepperStatus').textContent = 'กำลังรันคำสั่ง...';
    stepLoop();
  }

  function cmdPause() {
    if (state.stepTimerId) { clearTimeout(state.stepTimerId); state.stepTimerId = null; }
    state.isPaused = true;
    state.isRunning = false;
    setRunControls(false);
    if ($('algoStepperStatus')) $('algoStepperStatus').textContent = 'พักที่ขั้น #' + (Math.max(0, state.execIndex) + 1);
  }

  function cmdStepTrace() {
    if (!state.started || state.ended || state.levelClearing) return;
    if (!state.queue.length) {
      showBanner('ยังไม่มีคำสั่ง', 'เพิ่มคำสั่งเข้าคิวก่อนกดก้าวทีละขั้น', false, 1600);
      return;
    }
    if (state.stepTimerId) { clearTimeout(state.stepTimerId); state.stepTimerId = null; }
    state.isRunning = false;
    state.isPaused = true;
    setRunControls(false);
    hideBanner();
    if (state.execIndex < 0 || state.execIndex >= state.queue.length) {
      resetTankToLevel();
      state.execIndex = 0;
      state.bugIndex = -1;
    }
    renderQueueUI();
    var r = runSingleExecStep(state.execIndex);
    if ($('algoStepperStatus')) $('algoStepperStatus').textContent = 'ดีบักขั้น ' + (state.execIndex + 1) + '/' + state.queue.length;
    if (!r.ok) {
      handleLevelFailed(state.execIndex, r.reason);
      return;
    }
    state.execIndex += 1;
    if (state.execIndex >= state.queue.length) {
      var rem = Object.keys(state.tank.alive).length;
      if (rem === 0) {
        handleLevelCleared();
        state.stepTimerId = setTimeout(nextLevel, 1600);
      } else {
        handleLevelFailed(Math.max(0, state.queue.length - 1), 'จบคิวแล้วแต่ยังเหลือเป้าหมาย ' + rem + ' จุด');
      }
      state.execIndex = -1;
    }
  }

  // Deterministic synchronous executor (used for instant preview & automated tests)
  function executeQueueSync() {
    if (!state.currentLevel) return { cleared: false, failIndex: 0, reason: 'ไม่มีด่าน' };
    if (state.levelClearing) return { cleared: false, failIndex: -1, reason: 'กำลังเปลี่ยนด่าน' };
    resetTankToLevel();
    var sim = DATA.simulatePlan(state.currentLevel, state.queue, SHOOT_RANGE);
    state.tank.x = sim.state.x;
    state.tank.y = sim.state.y;
    state.tank.dir = sim.state.dir;
    state.tank.alive = sim.state.alive;
    renderHeadlessBoard();
    if (sim.cleared) {
      return handleLevelCleared();
    }
    return handleLevelFailed(sim.failIndex, sim.reason);
  }

  // ── Phaser 3 Tactical Grid Scene (single reused instance) ──
  function bootPhaser() {
    if (phaserGame) return;
    if (!KP || (typeof KP.isHeadlessStub === 'function' && KP.isHeadlessStub())) {
      if ($('headlessBoard')) $('headlessBoard').hidden = false;
      renderHeadlessBoard();
      return;
    }

    function TankArenaScene() {
      window.Phaser.Scene.call(this, { key: 'TankArenaScene' });
    }
    TankArenaScene.prototype = Object.create(window.Phaser.Scene.prototype);
    TankArenaScene.prototype.constructor = TankArenaScene;

    TankArenaScene.prototype.create = function () {
      activeScene = this;
      this.gfx = this.add.graphics();
      this.pulseT = 0;
      if (KP && typeof KP.attachJuice === 'function') {
        juiceHandle = KP.attachJuice(this);
      }
      this.events.once('shutdown', function () {
        if (juiceHandle && typeof juiceHandle.destroy === 'function') juiceHandle.destroy();
        juiceHandle = null;
      });
    };

    TankArenaScene.prototype.update = function (_, deltaMs) {
      var dt = Math.min(0.05, Math.max(0.001, (deltaMs || 16) / 1000));
      if (juiceHandle && typeof juiceHandle.update === 'function') juiceHandle.update(deltaMs || 16);
      this.pulseT += dt;
      var g = this.gfx;
      g.clear();

      var lvl = state.currentLevel || (DATA.LEVELS && DATA.LEVELS[0]);
      if (!lvl) return;
      var m = gridMetrics(lvl);

      // Arena backdrop
      var actCfg = (CFG.PACING_ACTS && CFG.PACING_ACTS[Math.max(0, Math.min(2, state.act - 1))]) || { gridTint: 0x0b2545 };
      g.fillStyle(0x020617, 1);
      g.fillRect(0, 0, WORLD_W, WORLD_H);
      g.fillStyle(actCfg.gridTint || 0x0b2545, 0.55);
      g.fillRoundedRect(m.ox - 12, m.oy - 12, m.cell * m.cols + 24, m.cell * m.rows + 24, 18);
      g.lineStyle(3, 0x0284c7, 0.7);
      g.strokeRoundedRect(m.ox - 12, m.oy - 12, m.cell * m.cols + 24, m.cell * m.rows + 24, 18);

      // Grid cells
      var wSet = {};
      var mSet = {};
      (lvl.walls || []).forEach(function (w) { wSet[keyOf(w.x, w.y)] = true; });
      (lvl.mines || []).forEach(function (mn) { mSet[keyOf(mn.x, mn.y)] = true; });

      for (var y = 0; y < m.rows; y++) {
        for (var x = 0; x < m.cols; x++) {
          var px = m.ox + x * m.cell;
          var py = m.oy + y * m.cell;
          g.fillStyle((x + y) % 2 === 0 ? 0x0f172a : 0x162238, 0.92);
          g.fillRoundedRect(px + 3, py + 3, m.cell - 6, m.cell - 6, 8);
          g.lineStyle(1, 0x38bdf8, 0.22);
          g.strokeRoundedRect(px + 3, py + 3, m.cell - 6, m.cell - 6, 8);

          var k = keyOf(x, y);
          if (wSet[k]) {
            g.fillStyle(0x334155, 1);
            g.fillRoundedRect(px + 6, py + 6, m.cell - 12, m.cell - 12, 8);
            g.lineStyle(2, 0x64748b, 0.9);
            g.strokeRoundedRect(px + 10, py + 10, m.cell - 20, m.cell - 20, 4);
          } else if (mSet[k]) {
            var pulse = 0.55 + Math.sin(this.pulseT * 6) * 0.25;
            g.fillStyle(0x7f1d1d, 0.95);
            g.fillCircle(px + m.cell / 2, py + m.cell / 2, m.cell * 0.26);
            g.lineStyle(3, 0xef4444, pulse);
            g.strokeCircle(px + m.cell / 2, py + m.cell / 2, m.cell * 0.34);
          } else if (state.tank.alive[k]) {
            var tp = 0.8 + Math.sin(this.pulseT * 5) * 0.12;
            g.fillStyle(0xf59e0b, 0.25);
            g.fillCircle(px + m.cell / 2, py + m.cell / 2, m.cell * 0.36);
            g.fillStyle(0xef4444, tp);
            g.fillCircle(px + m.cell / 2, py + m.cell / 2, m.cell * 0.24);
            g.lineStyle(3, 0xfef08a, 1);
            g.strokeCircle(px + m.cell / 2, py + m.cell / 2, m.cell * 0.24);
            g.fillStyle(0xffffff, 1);
            g.fillCircle(px + m.cell / 2, py + m.cell / 2, m.cell * 0.08);
          }
        }
      }

      // Draw cannon range indicator (2 tiles ahead)
      var d = (DATA.DIRS && DATA.DIRS[state.tank.dir]) || { dx: 1, dy: 0, angle: 0 };
      for (var rs = 1; rs <= SHOOT_RANGE; rs++) {
        var rx = state.tank.x + d.dx * rs;
        var ry = state.tank.y + d.dy * rs;
        if (rx < 0 || ry < 0 || rx >= m.cols || ry >= m.rows) break;
        if (wSet[keyOf(rx, ry)]) break;
        g.lineStyle(2, 0xfbbf24, 0.45);
        g.strokeCircle(m.ox + (rx + 0.5) * m.cell, m.oy + (ry + 0.5) * m.cell, m.cell * 0.16);
      }

      // Tank hull + turret + recoil kick
      if (state.tank.recoil > 0) state.tank.recoil = Math.max(0, state.tank.recoil - dt * 50);
      var tx = m.ox + (state.tank.x + 0.5) * m.cell - d.dx * state.tank.recoil;
      var ty = m.oy + (state.tank.y + 0.5) * m.cell - d.dy * state.tank.recoil;
      g.fillStyle(0x0284c7, 1);
      g.fillRoundedRect(tx - m.cell * 0.28, ty - m.cell * 0.28, m.cell * 0.56, m.cell * 0.56, 10);
      g.lineStyle(3, 0x7dd3fc, 1);
      g.strokeRoundedRect(tx - m.cell * 0.28, ty - m.cell * 0.28, m.cell * 0.56, m.cell * 0.56, 10);
      g.fillStyle(0xfacc15, 1);
      g.fillCircle(tx, ty, m.cell * 0.16);
      g.lineStyle(8, 0xe0f2fe, 1);
      g.lineBetween(tx, ty, tx + d.dx * m.cell * 0.42, ty + d.dy * m.cell * 0.42);

      // Laser beam flash
      if (state.laserBeam && state.laserBeam.ttl > 0) {
        state.laserBeam.ttl -= dt;
        var lx1 = m.ox + (state.laserBeam.x1 + 0.5) * m.cell;
        var ly1 = m.oy + (state.laserBeam.y1 + 0.5) * m.cell;
        var lx2 = m.ox + (state.laserBeam.x2 + 0.5) * m.cell;
        var ly2 = m.oy + (state.laserBeam.y2 + 0.5) * m.cell;
        g.lineStyle(8, 0x38bdf8, 0.95);
        g.lineBetween(lx1, ly1, lx2, ly2);
        g.lineStyle(3, 0xffffff, 1);
        g.lineBetween(lx1, ly1, lx2, ly2);
      }
    };

    var config = KP.createConfig({
      parent: 'phaserMount',
      width: WORLD_W,
      height: WORLD_H,
      backgroundColor: CFG.BACKGROUND_COLOR || '#020617',
      scene: [TankArenaScene],
    });
    phaserGame = new window.Phaser.Game(config);
  }

  // ── Round Lifecycle ──
  function beginRound(modeName, rngFn) {
    clearTimers();
    state.ended = false;
    state.started = true;
    state.mode = modeName || 'solo';
    state.rng = typeof rngFn === 'function' ? rngFn : Math.random;
    state.score = 0;
    state.levelsCleared = 0;
    state.levelsAttempted = 0;
    state.totalStars = 0;
    state.act = 1;
    state.timeLeft = CFG.DURATION_SEC || 120;
    state.streak = 0;
    state.maxStreak = 0;
    state.levelClearing = false;
    state.answeredQuizIds = {};

    var pool = (DATA.LEVELS || []).slice();
    if (state.chapterFilter !== 'all') {
      var chNum = Number(state.chapterFilter);
      var filtered = pool.filter(function (l) { return l.chapter === chNum; });
      if (filtered.length) pool = filtered;
    }

    var competitive = isCompetitiveMode();
    state.masteryLoop = window.KampaiEngines.createMasteryLoop({
      items: pool,
      roundSize: pool.length,
      maxRetries: competitive ? 0 : (CFG.MAX_RETRIES || 2),
      feverThreshold: CFG.FEVER_THRESHOLD || 3,
      rng: state.rng,
    });

    if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') KAMPAI.beginRound();
    if ($('startModal')) $('startModal').classList.remove('on');
    if ($('endModal')) $('endModal').classList.remove('on');
    if ($('quizModal')) $('quizModal').classList.remove('on');
    if ($('hud')) $('hud').hidden = false;
    if ($('algoPanel')) $('algoPanel').hidden = false;

    soundCall('unlock');
    try {
      if (K && K.sound && typeof K.sound.bgmStart === 'function') K.sound.bgmStart();
    } catch (_) { /* ignore */ }
    bootPhaser();
    ensureFxLoop();
    nextLevel();

    if (!isCompetitiveMode()) {
      state.timerId = setInterval(function () {
        if (!state.started || state.ended) return;
        state.timeLeft -= 1;
        if (state.timeLeft <= 25 && state.act < 3) { state.act = 3; updateActAndBgm(); }
        updateHud();
        if (state.timeLeft <= 0) {
          soundCall('timeUp');
          endGame('time');
        }
      }, 1000);
    }
  }

  function endGame(reason) {
    if (state.ended) return;
    state.ended = true;
    state.started = false;
    state.isRunning = false;
    clearTimers();
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) { /* ignore */ }

    var handedToVersus = false;
    if (isCompetitiveMode() && vs && typeof vs.finish === 'function') {
      handedToVersus = Boolean(vs.finish(state.score, { correct: state.levelsCleared }));
    }
    var suppressSoloSubmit = handedToVersus || (reason === 'versus_end');
    state.vsInRound = false;
    state.vsMode = null;

    if (!suppressSoloSubmit && window.KAMPAI && typeof window.KAMPAI.submitScore === 'function') {
      KAMPAI.submitScore(state.score, {
        mode: state.mode === 'solo' ? 'normal' : state.mode,
        correct: state.levelsCleared,
        maxStreak: state.maxStreak,
      });
    }

    soundCall(state.levelsCleared >= 1 ? 'victory' : 'gameOver');
    if ($('hud')) $('hud').hidden = true;
    if ($('algoPanel')) $('algoPanel').hidden = true;
    hideBanner();

    var avgStars = state.levelsCleared > 0 ? Math.min(3, Math.round(state.totalStars / state.levelsCleared)) : 0;
    if ($('finalScore')) $('finalScore').textContent = String(state.score);
    if ($('finalStars')) $('finalStars').textContent = '⭐'.repeat(avgStars) + '☆'.repeat(3 - avgStars);
    if ($('finalDetail')) {
      $('finalDetail').textContent = 'พิชิต ' + state.levelsCleared + ' ด่าน · สะสม ' + state.totalStars + ' ดาว · ต่อเนื่องสูงสุด ' + state.maxStreak;
    }
    renderLeaderboard('scoreListGameover', K && K.leaderboard);
    if ($('endModal')) $('endModal').classList.add('on');
  }

  // ── Bonus IT/CT Quiz (preserves all 19 legacy questions) ──
  function renderQuizQuestion() {
    var bank = DATA.QUIZ_BANK || [];
    if (!bank.length) return;
    var q = bank[state.quizIndex % bank.length];
    state.quizLocked = false;
    if ($('quizCatBadge')) $('quizCatBadge').textContent = String(q.cat || 'CT').toUpperCase() + ' (' + ((state.quizIndex % bank.length) + 1) + '/' + bank.length + ')';
    if ($('quizQuestion')) $('quizQuestion').textContent = q.q;
    if ($('quizExp')) { $('quizExp').hidden = true; $('quizExp').textContent = ''; }
    if ($('btnQuizNext')) $('btnQuizNext').hidden = true;
    var box = $('quizChoices');
    if (!box) return;
    box.textContent = '';
    q.choices.forEach(function (label, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-choice';
      btn.textContent = ['A', 'B', 'C', 'D'][idx] + '. ' + label;
      btn.addEventListener('click', function () {
        if (state.quizLocked) return;
        state.quizLocked = true;
        var ok = idx === q.ans;
        btn.classList.add(ok ? 'correct' : 'wrong');
        if (!ok && box.children[q.ans]) box.children[q.ans].classList.add('correct');
        if (ok) {
          soundCall('correct');
          if (state.started && !isCompetitiveMode() && !state.answeredQuizIds[q.id]) {
            state.answeredQuizIds[q.id] = true;
            state.score += CFG.QUIZ_BONUS || 40;
            updateHud();
          }
        } else {
          soundCall('wrong');
        }
        if ($('quizExp')) {
          $('quizExp').textContent = (ok ? '✅ ถูกต้อง! ' : '💡 เฉลย: ') + q.explain;
          $('quizExp').hidden = false;
        }
        if ($('btnQuizNext')) $('btnQuizNext').hidden = false;
      });
      box.appendChild(btn);
    });
  }

  function openQuiz(fromGame) {
    if (fromGame && isCompetitiveMode()) return;
    state.quizFromGame = Boolean(fromGame);
    if ($('quizModal')) $('quizModal').classList.add('on');
    renderQuizQuestion();
  }

  function leaveVersusIfActive() {
    if (state.vsInRound && vs && typeof vs.leave === 'function') {
      try { vs.leave(false); } catch (_) { /* ignore */ }
    }
    state.vsInRound = false;
    state.vsMode = null;
  }

  function openA4Worksheet() {
    if (window.KampaiWorksheet && typeof window.KampaiWorksheet.openPrintModal === 'function') {
      window.KampaiWorksheet.openPrintModal({
        title: 'ใบงานวิทยาการคำนวณ: ผู้บังคับการรถถัง (Tank Commander)',
        subtitle: 'การคิดเชิงคำนวณ · การออกแบบอัลกอริทึมและผังลำดับคำสั่ง (ว 4.2 ม.1–3)',
        schoolName: 'โรงเรียนบ้านคำไผ่',
        instructions: 'คำชี้แจง: ให้นักเรียนออกแบบลำดับคำสั่งเพื่อบังคับรถถังหลบหลีกสิ่งกีดขวางและทำลายเป้าหมายให้มีประสิทธิภาพสูงสุด',
        items: DATA.WORKSHEET_ITEMS || [],
      });
    } else if (typeof window.print === 'function') {
      window.print();
    }
  }

  function toggleProjector() {
    if (window.KampaiClassroom && typeof window.KampaiClassroom.toggleProjector === 'function') {
      window.KampaiClassroom.toggleProjector();
    } else {
      document.body.classList.toggle('kampai-projector-mode');
    }
  }

  function ensureVersus() {
    if (vs) return vs;
    if (window.KampaiVersus && typeof window.KampaiVersus.create === 'function') {
      vs = window.KampaiVersus.create({
        duration: CFG.DURATION_SEC || 120,
        title: CFG.TITLE || 'ผู้บังคับการรถถัง โค้ดดิ้ง',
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
  document.querySelectorAll('.chip-btn[data-chap]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.chapterFilter = btn.dataset.chap || 'all';
      document.querySelectorAll('.chip-btn[data-chap]').forEach(function (b) { b.classList.toggle('sel', b === btn); });
      soundCall('click');
    });
  });

  document.querySelectorAll('.cmd-btn[data-cmd]').forEach(function (btn) {
    btn.addEventListener('click', function () { addCommand(btn.dataset.cmd); });
  });

  if ($('btnCmdRun')) $('btnCmdRun').addEventListener('click', cmdRun);
  if ($('btnCmdPause')) $('btnCmdPause').addEventListener('click', cmdPause);
  if ($('btnCmdStep')) $('btnCmdStep').addEventListener('click', cmdStepTrace);
  if ($('btnCmdUndo')) $('btnCmdUndo').addEventListener('click', undoCommand);
  if ($('btnCmdClear')) $('btnCmdClear').addEventListener('click', clearQueue);

  if ($('btnStart')) $('btnStart').addEventListener('click', function () {
    state.vsInRound = false;
    state.vsMode = null;
    beginRound('solo', Math.random);
  });
  if ($('btnRestart')) $('btnRestart').addEventListener('click', function () {
    state.vsInRound = false;
    state.vsMode = null;
    beginRound('solo', Math.random);
  });
  if ($('btnVersus')) $('btnVersus').addEventListener('click', function () {
    soundCall('unlock');
    var inst = ensureVersus();
    if (inst && typeof inst.openMenu === 'function') inst.openMenu();
  });
  if ($('btnStopHud')) $('btnStopHud').addEventListener('click', function () { endGame('manual'); });
  if ($('btnMenu')) $('btnMenu').addEventListener('click', function () {
    clearTimers();
    if (state.vsInRound && vs && typeof vs.leave === 'function') {
      try { vs.leave(false); } catch (_) { /* ignore */ }
    }
    state.vsInRound = false;
    state.vsMode = null;
    state.started = false;
    state.ended = false;
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) { /* ignore */ }
    if ($('endModal')) $('endModal').classList.remove('on');
    if ($('hud')) $('hud').hidden = true;
    if ($('algoPanel')) $('algoPanel').hidden = true;
    if ($('startModal')) $('startModal').classList.add('on');
  });
  if ($('btnHome')) $('btnHome').addEventListener('click', function () {
    clearTimers();
    soundCall('bgmStop');
    if (K && typeof K.goHome === 'function') K.goHome();
  });
  if ($('btnProjector')) $('btnProjector').addEventListener('click', toggleProjector);
  if ($('btnProjHud')) $('btnProjHud').addEventListener('click', toggleProjector);
  if ($('btnWorksheet')) $('btnWorksheet').addEventListener('click', openA4Worksheet);
  if ($('btnWorksheetEnd')) $('btnWorksheetEnd').addEventListener('click', openA4Worksheet);
  if ($('btnQuiz')) $('btnQuiz').addEventListener('click', function () { openQuiz(true); });
  if ($('btnQuizMenu')) $('btnQuizMenu').addEventListener('click', function () { openQuiz(false); });
  if ($('btnQuizNext')) $('btnQuizNext').addEventListener('click', function () {
    state.quizIndex += 1;
    renderQuizQuestion();
  });
  if ($('btnQuizClose')) $('btnQuizClose').addEventListener('click', function () {
    if ($('quizModal')) $('quizModal').classList.remove('on');
  });
  if ($('btnFinishTest')) $('btnFinishTest').addEventListener('click', function () {
    if (!state.started && !state.ended) beginRound('solo', Math.random);
    endGame('test');
  });

  window.addEventListener('beforeunload', function () {
    clearTimers();
    leaveVersusIfActive();
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) { /* ignore */ }
  });

  // Boot Audio v2 & SDK
  try {
    if (K && K.sound) {
      if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(CFG.BGM_PRESET || 'arcade');
      if (typeof K.sound.mountToggles === 'function') K.sound.mountToggles();
    }
  } catch (_) { /* audio never blocks gameplay */ }
  ensureVersus();
  if (K && typeof K.onReady === 'function') {
    K.onReady(function () {
      renderPlayer();
      renderLeaderboard('scoreList', K.leaderboard);
    });
  } else {
    renderLeaderboard('scoreList', []);
  }

  window.KAMPAI_GAME = {
    start: function () { state.vsInRound = false; state.vsMode = null; beginRound('solo', Math.random); },
    restart: function () { state.vsInRound = false; state.vsMode = null; beginRound('solo', Math.random); },
    getCurrentLevel: function () { return state.currentLevel; },
    getScore: function () { return state.score; },
    loadQueue: function (cmds) {
      state.queue = Array.isArray(cmds) ? cmds.slice(0, MAX_QUEUE) : [];
      state.bugIndex = -1;
      state.execIndex = -1;
      renderQueueUI();
    },
    executeQueueSync: executeQueueSync,
    openQuiz: openQuiz,
  };
})();
