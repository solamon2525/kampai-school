/* game.js — Waste Sort Conveyor-Belt Sorting Factory (80 PCD Items, zero innerHTML, IIFE) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG || {};
  var DATA = window.GAME_DATA || {};
  var K = window.KAMPAI;
  var J = window.KampaiJuice;

  if (K && typeof K.setSlug === 'function') K.setSlug(CFG.SLUG || 'waste-sort');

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
    locked: false,
    mode: 'race', // race | practice | versus | online
    vsInRound: false,
    vsMode: null,
    rng: Math.random,
    masteryLoop: null,
    cur: null,
    score: 0,
    lives: CFG.LIVES || 3,
    timeLeft: CFG.DURATION_SEC || 60,
    act: 1,
    streak: 0,
    maxStreak: 0,
    correctCount: 0,
    beltOffset: 0,
    itemStartMs: 0,
    itemLimitMs: 7600,
    timerId: null,
    nextTimerId: null,
    explainTimerId: null,
    rafId: 0,
    lastTs: 0,
  };

  var vs = null;
  var beltCanvas = $('beltCanvas');
  var beltCtx = null;
  try {
    beltCtx = beltCanvas && typeof beltCanvas.getContext === 'function' ? beltCanvas.getContext('2d') : null;
  } catch (_) { beltCtx = null; }
  var particlePool = (J && typeof J.createParticlePool === 'function') ? J.createParticlePool(96) : null;
  var lidSprings = {};

  (DATA.BINS || []).forEach(function (b) {
    lidSprings[b.key] = (J && typeof J.createSpringScale === 'function')
      ? J.createSpringScale({ stiffness: 260, damping: 14 })
      : null;
  });

  function isCompetitiveMode() {
    return state.vsInRound && (state.vsMode === 'local' || state.vsMode === 'online');
  }

  function currentActCfg() {
    var acts = CFG.PACING_ACTS || [{ act: 1, beltMs: 7600, bgmIntensity: 0.45 }];
    return acts[Math.max(0, Math.min(acts.length - 1, state.act - 1))] || acts[0];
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
      var sub = document.createElement('span');
      sub.className = 'lb-sub';
      sub.textContent = Number(r.personalBest != null ? r.personalBest : (r.score || 0)).toLocaleString();
      li.appendChild(rank);
      li.appendChild(name);
      li.appendChild(sub);
      el.appendChild(li);
    });
  }

  function renderBins() {
    var dock = $('binsDock');
    if (!dock) return;
    dock.textContent = '';
    (DATA.BINS || []).forEach(function (b, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bin ' + b.cls;
      btn.dataset.bin = b.key;
      var lid = document.createElement('span');
      lid.className = 'bin-lid';
      lid.id = 'lid-' + b.key;
      var ico = document.createElement('span');
      ico.className = 'b-ico';
      ico.textContent = b.ico;
      var lbl = document.createElement('span');
      lbl.className = 'b-label';
      lbl.textContent = b.label;
      var sub = document.createElement('span');
      sub.className = 'b-sub';
      sub.textContent = b.sub;
      var key = document.createElement('span');
      key.className = 'b-key';
      key.textContent = 'กด ' + (idx + 1);
      btn.appendChild(lid);
      btn.appendChild(ico);
      btn.appendChild(lbl);
      btn.appendChild(sub);
      btn.appendChild(key);
      btn.addEventListener('click', function () { chooseBin(b.key); });
      dock.appendChild(btn);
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
    }, Math.max(1800, durMs || CFG.EXPLAIN_MS || 2100));
  }

  function updateActAndBgm() {
    if (state.correctCount >= 12) state.act = 3;
    else if (state.correctCount >= 5) state.act = 2;
    else state.act = 1;
    var actCfg = currentActCfg();
    try {
      if (K && K.sound && typeof K.sound.setBgmIntensity === 'function') {
        K.sound.setBgmIntensity(actCfg.bgmIntensity || 0.45);
      }
    } catch (_) { /* ignore */ }
  }

  function updateHud() {
    if ($('scoreVal')) $('scoreVal').textContent = String(state.score);
    if ($('actVal')) $('actVal').textContent = String(state.act);
    if ($('timeVal')) $('timeVal').textContent = String(Math.max(0, state.timeLeft));
    var timerPill = $('timerPill');
    if (timerPill) {
      timerPill.hidden = isCompetitiveMode() || state.mode === 'practice';
      timerPill.classList.toggle('warn', !timerPill.hidden && state.timeLeft <= 15);
    }
    var combo = $('comboBadge');
    if (combo) {
      var mult = Math.min(5, 1 + Math.floor(state.streak / 4));
      combo.hidden = state.streak < 3;
      combo.textContent = '🔥 x' + mult + ' · ' + state.streak;
    }
    if ($('lifePill')) {
      var hearts = '';
      for (var i = 0; i < (CFG.LIVES || 3); i++) hearts += (i < state.lives ? '❤️' : '🖤');
      $('lifePill').textContent = hearts;
      $('lifePill').hidden = isCompetitiveMode();
    }
  }

  // ── Animated Conveyor-Belt Canvas + Spring Bin Lids + Pooled Sparks ──
  function renderBeltFrame(ts) {
    state.rafId = 0;
    if (!beltCtx || !beltCanvas) return;
    var now = ts || Date.now();
    var dt = state.lastTs ? Math.min(0.05, Math.max(0.001, (now - state.lastTs) / 1000)) : 0.016;
    state.lastTs = now;

    var w = beltCanvas.clientWidth || 340;
    var h = beltCanvas.clientHeight || 220;
    if (beltCanvas.width !== w || beltCanvas.height !== h) {
      beltCanvas.width = w;
      beltCanvas.height = h;
    }

    var ctx = beltCtx;
    ctx.clearRect(0, 0, w, h);

    // Belt speed escalates across Act 1 -> Act 2 -> Act 3 (guaranteed >= 5000ms crossing!)
    var actCfg = currentActCfg();
    var beltMs = Math.max(5000, actCfg.beltMs || 7600);
    var pxPerSec = w / (beltMs / 1000);
    state.beltOffset = (state.beltOffset + pxPerSec * dt) % 44;

    var beltY = h * 0.68;
    var beltH = 38;
    // Conveyor track body
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, beltY, w, beltH);
    ctx.fillStyle = '#475569';
    for (var sx = -44 + state.beltOffset; sx < w + 44; sx += 44) {
      ctx.fillRect(sx, beltY + 4, 16, beltH - 8);
    }
    // Hazard edge stripes
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, beltY, w, 4);
    ctx.fillRect(0, beltY + beltH - 4, w, 4);

    // Rollers
    ctx.fillStyle = '#64748b';
    for (var rx = 24; rx < w; rx += 88) {
      ctx.beginPath();
      ctx.arc(rx, beltY + beltH + 10, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Update spring squash & stretch on recycling bin lids
    (DATA.BINS || []).forEach(function (b) {
      var sp = lidSprings[b.key];
      var lidEl = $('lid-' + b.key);
      if (sp && lidEl) {
        var sc = sp.update(dt);
        lidEl.style.transform = 'scale(' + sc.sx.toFixed(3) + ', ' + sc.sy.toFixed(3) + ')';
      }
    });

    // Item traversal progress bar (always >= 5000ms window!)
    if (state.started && !state.locked && state.cur) {
      var elapsed = Date.now() - state.itemStartMs;
      var frac = Math.max(0, 1 - elapsed / state.itemLimitMs);
      var bar = $('beltProgressBar');
      if (bar) {
        bar.style.width = Math.round(frac * 100) + '%';
        bar.classList.toggle('warn', frac < 0.3);
      }
      if (frac <= 0) {
        handleBeltTimeout();
      }
    }

    // Pooled spark / confetti bursts
    if (particlePool) {
      particlePool.update(dt);
      particlePool.draw(ctx);
    }

    if (state.started && typeof window.requestAnimationFrame === 'function') {
      state.rafId = window.requestAnimationFrame(renderBeltFrame);
    }
  }

  function ensureBeltLoop() {
    if (!state.rafId && beltCtx && typeof window.requestAnimationFrame === 'function') {
      state.lastTs = 0;
      state.rafId = window.requestAnimationFrame(renderBeltFrame);
    }
  }

  function loadNextItem() {
    if (state.ended) return;
    if (!state.masteryLoop) { endGame('clear'); return; }
    var nxt = state.masteryLoop.next();
    if (!nxt) { endGame('clear'); return; }
    state.cur = nxt;
    state.locked = false;
    state.itemLimitMs = Math.max(5000, currentActCfg().beltMs || 7600);
    state.itemStartMs = Date.now();

    if ($('itemEmoji')) $('itemEmoji').textContent = nxt.emoji;
    if ($('itemTh')) $('itemTh').textContent = nxt.th;
    if ($('itemHint')) $('itemHint').textContent = (nxt._isRetry ? '🔁 ทบทวนอีกครั้ง · ' : '') + (nxt.hint || 'พิจารณาประเภทขยะ');
    if ($('feedbackLine')) { $('feedbackLine').textContent = ''; $('feedbackLine').className = 'feedback-line'; }
    document.querySelectorAll('.bin').forEach(function (el) { el.classList.remove('correct', 'wrong'); });
    updateHud();
  }

  function handleBeltTimeout() {
    if (state.locked || !state.cur || state.ended) return;
    resolveSort(null, true);
  }

  function resolveSort(binKey, isTimeout) {
    if (state.locked || !state.cur || state.ended) return { correct: false, reQueued: false };
    state.locked = true;
    var item = state.cur;
    var ok = !isTimeout && binKey === item.bin;

    var rec = state.masteryLoop ? state.masteryLoop.record(item.id, ok) : { streak: 0, fever: false, reQueued: false };
    var chosenBtn = binKey ? document.querySelector('.bin[data-bin="' + binKey + '"]') : null;
    var correctBtn = document.querySelector('.bin[data-bin="' + item.bin + '"]');

    if (lidSprings[binKey]) lidSprings[binKey].trigger(1.3, 0.72);
    if (chosenBtn && J && typeof J.popElement === 'function') J.popElement(chosenBtn, { sx: 1.12, sy: 0.88, durMs: 220 });

    if (ok) {
      if (correctBtn) correctBtn.classList.add('correct');
      state.correctCount += 1;
      state.streak = rec.streak;
      if (state.streak > state.maxStreak) state.maxStreak = state.streak;
      var mult = Math.min(5, 1 + Math.floor(state.streak / 4));
      var gained = 10 * mult + (rec.fever ? 10 : 0);
      state.score += gained;
      if (isCompetitiveMode() && vs && typeof vs.report === 'function') vs.report(state.score, { correct: state.correctCount });
      soundCall(state.streak >= 3 ? 'streak' : 'correct');
      juiceFeedback(rec.fever ? 'large' : 'medium', { x: (window.innerWidth || 1280) / 2, y: (window.innerHeight || 720) * 0.45 });
      if (particlePool) {
        particlePool.spawn((beltCanvas && beltCanvas.width ? beltCanvas.width / 2 : 170), (beltCanvas && beltCanvas.height ? beltCanvas.height * 0.5 : 100), {
          shape: rec.fever ? 'confetti' : 'star',
          count: 18,
          colors: ['#4ade80', '#facc15', '#38bdf8'],
        });
      }
      if ($('feedbackLine')) {
        $('feedbackLine').textContent = '+' + gained + ' ถูกต้อง! ' + (DATA.BIN_NAME[item.bin] || '');
        $('feedbackLine').className = 'feedback-line good';
      }
      updateActAndBgm();
      updateHud();
      state.nextTimerId = setTimeout(loadNextItem, 650);
      return { correct: true, reQueued: false };
    }

    if (chosenBtn) chosenBtn.classList.add('wrong');
    if (correctBtn) correctBtn.classList.add('correct');
    state.streak = 0;
    if (J && typeof J.shakeElement === 'function' && $('itemCard')) J.shakeElement($('itemCard'), 0.45);
    soundCall(isTimeout ? 'timeUp' : 'wrong');
    juiceFeedback('small', { x: (window.innerWidth || 1280) / 2, y: (window.innerHeight || 720) * 0.45 });
    var ruleNote = (DATA.BIN_NAME[item.bin] || '') + ' — ' + item.explain + (rec.reQueued ? ' (จะนำกลับมาให้ฝึกอีกครั้ง!)' : '');
    showExplain((isTimeout ? '⏱ หมดเวลาสายพาน! ' : '❌ ทิ้งผิดถัง! ') + item.th, ruleNote, false, CFG.EXPLAIN_MS || 2100);
    if ($('feedbackLine')) {
      $('feedbackLine').textContent = 'ต้องทิ้ง ' + (DATA.BIN_NAME[item.bin] || '');
      $('feedbackLine').className = 'feedback-line bad';
    }

    if (!isCompetitiveMode()) {
      state.lives = Math.max(0, state.lives - 1);
    }
    updateHud();
    if (!isCompetitiveMode() && state.lives <= 0) {
      state.nextTimerId = setTimeout(function () { endGame('lives'); }, 1850);
    } else {
      state.nextTimerId = setTimeout(loadNextItem, Math.max(1850, CFG.EXPLAIN_MS || 2100));
    }
    return { correct: false, reQueued: Boolean(rec.reQueued) };
  }

  function chooseBin(binKey) {
    return resolveSort(binKey, false);
  }

  function beginRound(modeName, rngFn) {
    clearTimers();
    state.ended = false;
    state.started = true;
    state.locked = false;
    state.mode = modeName || 'race';
    state.rng = typeof rngFn === 'function' ? rngFn : Math.random;
    state.score = 0;
    state.lives = CFG.LIVES || 3;
    state.timeLeft = CFG.DURATION_SEC || 60;
    state.act = 1;
    state.streak = 0;
    state.maxStreak = 0;
    state.correctCount = 0;

    var competitive = isCompetitiveMode();
    state.masteryLoop = window.KampaiEngines.createMasteryLoop({
      items: (DATA.ITEMS || []).slice(),
      roundSize: competitive ? 24 : (CFG.ROUND_SIZE || 24),
      maxRetries: competitive ? 0 : (CFG.MAX_RETRIES || 2),
      feverThreshold: CFG.FEVER_THRESHOLD || 4,
      rng: state.rng,
    });

    if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') KAMPAI.beginRound();
    if ($('startModal')) $('startModal').classList.remove('on');
    if ($('endModal')) $('endModal').classList.remove('on');
    if ($('hud')) $('hud').hidden = false;
    if ($('beltProgressWrap')) $('beltProgressWrap').hidden = false;
    if ($('playStage')) $('playStage').hidden = false;

    renderBins();
    soundCall('unlock');
    try {
      if (K && K.sound && typeof K.sound.bgmStart === 'function') K.sound.bgmStart();
    } catch (_) { /* ignore */ }
    updateActAndBgm();
    ensureBeltLoop();
    loadNextItem();

    if (!isCompetitiveMode() && state.mode === 'race') {
      state.timerId = setInterval(function () {
        if (!state.started || state.ended) return;
        state.timeLeft -= 1;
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
    state.locked = true;
    clearTimers();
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
        mode: state.mode === 'race' ? 'normal' : state.mode,
        correct: state.correctCount,
        maxStreak: state.maxStreak,
      });
    }

    soundCall(state.correctCount >= 3 ? 'victory' : 'gameOver');
    if ($('hud')) $('hud').hidden = true;
    if ($('beltProgressWrap')) $('beltProgressWrap').hidden = true;
    if ($('playStage')) $('playStage').hidden = true;
    if ($('explainBanner')) $('explainBanner').hidden = true;
    if ($('finalScore')) $('finalScore').textContent = String(state.score);
    if ($('finalDetail')) {
      $('finalDetail').textContent = 'แยกถูก ' + state.correctCount + ' ชิ้น · ต่อเนื่องสูงสุด ' + state.maxStreak;
    }
    renderLeaderboard('scoreListGameover', K && K.leaderboard);
    if ($('endModal')) $('endModal').classList.add('on');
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
        duration: CFG.DURATION_SEC || 60,
        title: CFG.TITLE || 'แยกขยะ 4 ถัง',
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

  function leaveVersusIfActive() {
    if (state.vsInRound && vs && typeof vs.leave === 'function') {
      try { vs.leave(false); } catch (_) { /* ignore */ }
    }
    state.vsInRound = false;
    state.vsMode = null;
  }

  // Event bindings
  if ($('btnStart')) $('btnStart').addEventListener('click', function () {
    state.vsInRound = false;
    state.vsMode = null;
    beginRound('race', Math.random);
  });
  if ($('btnPractice')) $('btnPractice').addEventListener('click', function () {
    state.vsInRound = false;
    state.vsMode = null;
    beginRound('practice', Math.random);
  });
  if ($('btnRestart')) $('btnRestart').addEventListener('click', function () {
    state.vsInRound = false;
    state.vsMode = null;
    beginRound('race', Math.random);
  });
  if ($('btnVersus')) $('btnVersus').addEventListener('click', function () {
    soundCall('unlock');
    var inst = ensureVersus();
    if (inst && typeof inst.openMenu === 'function') inst.openMenu();
  });
  if ($('btnProjector')) $('btnProjector').addEventListener('click', toggleProjector);
  if ($('btnProjHud')) $('btnProjHud').addEventListener('click', toggleProjector);
  if ($('btnHome')) $('btnHome').addEventListener('click', function () {
    clearTimers();
    soundCall('bgmStop');
    if (K && typeof K.goHome === 'function') K.goHome();
  });
  if ($('btnFinishTest')) $('btnFinishTest').addEventListener('click', function () {
    if (!state.started && !state.ended) beginRound('race', Math.random);
    endGame('test');
  });

  window.addEventListener('keydown', function (e) {
    if (!state.started || state.ended || state.locked) return;
    var idx = ['1', '2', '3', '4'].indexOf(e.key);
    if (idx < 0) return;
    var b = (DATA.BINS || [])[idx];
    if (b) chooseBin(b.key);
  });

  window.addEventListener('beforeunload', function () {
    clearTimers();
    leaveVersusIfActive();
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) { /* ignore */ }
  });

  renderBins();
  try {
    if (K && K.sound) {
      if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(CFG.BGM_PRESET || 'playful');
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
    start: function () { state.vsInRound = false; state.vsMode = null; beginRound('race', Math.random); },
    restart: function () { state.vsInRound = false; state.vsMode = null; beginRound('race', Math.random); },
    getCurrentItem: function () { return state.cur; },
    debugSort: function (binKey) { return resolveSort(binKey, false); },
  };
})();
