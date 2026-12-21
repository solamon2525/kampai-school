/* Matching Blueprint Engine v2 — Mastery Loop, Core v2 Juice, Audio v2 & Versus */
(function () {
  'use strict';

  var K = window.KAMPAI;
  var J = window.KampaiJuice || null;
  const GAME_SLUG = 'matching-builder';
  var FEVER_THRESHOLD = 4;

  var app = document.getElementById('app');
  var hud = document.getElementById('hud');
  var scoreEl = document.getElementById('scoreVal');
  var doneEl = document.getElementById('doneVal');
  var streakPill = document.getElementById('streakPill');
  var streakEl = document.getElementById('streakVal');
  var timeEl = document.getElementById('timeVal');
  var timePill = document.getElementById('timePill');

  var startScreen = document.getElementById('startScreen');
  var startTitle = document.getElementById('startTitle');
  var startSubtitle = document.getElementById('startSubtitle');
  var playScreen = document.getElementById('playScreen');
  var explainBanner = document.getElementById('explainBanner');
  var board = document.getElementById('board');
  var endScreen = document.getElementById('endScreen');
  var finalScoreEl = document.getElementById('finalScore');
  var endVerdict = document.getElementById('endVerdict');
  var endStats = document.getElementById('endStats');
  var resultSlot = document.getElementById('kampai-result');

  var DEFAULT_BP = {
    version: 1, engine: 'matching',
    meta: { title: 'จับคู่คำ', subject: 'thai' },
    rules: { timeLimitSec: 0, pointsPerCorrect: 10, mistakesAllowed: 3, shuffleRight: true },
    theme: { bgPreset: 'ocean', accentColor: '#0ea5e9' },
    pairs: [
      { id: 'd1', left: 'ดำ', right: 'ขาว', difficulty: 1, explain: 'ดำ ตรงข้ามกับ ขาว' },
      { id: 'd2', left: 'สูง', right: 'ต่ำ', difficulty: 2, explain: 'สูง ตรงข้ามกับ ต่ำ' },
      { id: 'd3', left: 'ร้อน', right: 'เย็น', difficulty: 3, explain: 'ร้อน ตรงข้ามกับ เย็น' }
    ]
  };

  var vs = null;
  var bp, lefts, rights, selectedLeft, matched, score, mistakes, streak, total, timeLeft, timeLimit;
  var playing, paused, ended, masteryLoop, pairMap = {}, flashTimers = [], rafId = 0, lastFrame = 0;
  var activeRng = Math.random;

  function soundCall(name, arg) {
    try {
      if (K && K.sound && typeof K.sound[name] === 'function') K.sound[name](arg);
    } catch (_) {}
  }

  function safeRandom(rng) {
    var fn = typeof rng === 'function' ? rng : Math.random;
    var raw = Number(fn());
    if (!Number.isFinite(raw) || raw < 0) return 0;
    if (raw >= 1) return 1 - Number.EPSILON;
    return raw;
  }

  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(safeRandom(rng) * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function getBlueprint() {
    if (K && K.blueprint) return K.blueprint;
    if (K && K.gameData && K.gameData.blueprint) return K.gameData.blueprint;
    return DEFAULT_BP;
  }

  function applyTheme() {
    var preset = (bp.theme && bp.theme.bgPreset) || 'ocean';
    app.className = 'bg-' + preset;
  }

  function clearFlashTimers() {
    while (flashTimers.length) clearTimeout(flashTimers.pop());
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function showExplain(text) {
    if (!explainBanner) return;
    var clean = String(text || '').trim();
    if (!clean) {
      explainBanner.textContent = '';
      explainBanner.classList.remove('on');
      return;
    }
    explainBanner.textContent = '💡 ' + clean;
    explainBanner.classList.add('on');
  }

  function resetRun(rng) {
    clearFlashTimers();
    stopLoop();
    activeRng = typeof rng === 'function' ? rng : Math.random;
    bp = getBlueprint();
    applyTheme();
    var rawPairs = (bp.pairs || []).map(function (p, idx) {
      return {
        id: p.id != null ? String(p.id) : ('pair-' + idx),
        left: p.left,
        right: p.right,
        difficulty: p.difficulty || 2,
        explain: p.explain ? String(p.explain).trim() : ''
      };
    });
    pairMap = {};
    rawPairs.forEach(function (p) { pairMap[p.id] = p; });

    if (window.KampaiEngines && typeof window.KampaiEngines.createMasteryLoop === 'function') {
      masteryLoop = window.KampaiEngines.createMasteryLoop({
        items: rawPairs,
        rng: activeRng,
        roundSize: rawPairs.length,
        maxRetries: 2,
        feverThreshold: FEVER_THRESHOLD
      });
      var ordered = [];
      for (var i = 0; i < rawPairs.length; i++) {
        var nextItem = masteryLoop.next();
        if (!nextItem) break;
        ordered.push(nextItem);
      }
      lefts = ordered;
    } else {
      masteryLoop = null;
      lefts = rawPairs.slice();
    }
    rights = (bp.rules && bp.rules.shuffleRight === false)
      ? lefts.slice()
      : shuffle(lefts.slice(), activeRng);
    selectedLeft = null;
    matched = new Set();
    score = 0;
    mistakes = 0;
    streak = 0;
    total = lefts.length;
    timeLimit = (bp.rules && bp.rules.timeLimitSec) || 0;
    timeLeft = timeLimit;
    playing = false;
    paused = false;
    ended = false;
    showExplain('');
    if (J && typeof J.reset === 'function') J.reset();

    startTitle.textContent = '🔗 ' + ((bp.meta && bp.meta.title) || 'จับคู่คำ');
    var parts = [];
    if (bp.meta && bp.meta.grade) parts.push(bp.meta.grade);
    parts.push('ทั้งหมด ' + total + ' คู่');
    if (timeLimit > 0) parts.push('เวลา ' + timeLimit + ' วินาที');
    startSubtitle.textContent = parts.join(' · ');
  }

  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }

  function loop(now) {
    if (!playing || ended) { rafId = 0; return; }
    var rawDt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (!paused && timeLimit > 0) {
      timeLeft -= rawDt;
      timeEl.textContent = String(Math.max(0, Math.ceil(timeLeft)));
      if (timeLeft <= 0) { finishGame(); return; }
    }
    rafId = requestAnimationFrame(loop);
  }

  function startGame(rng) {
    if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') KAMPAI.beginRound();
    resetRun(rng);
    hide(startScreen);
    hide(endScreen);
    show(playScreen);
    hud.classList.add('on');
    timePill.style.display = timeLimit > 0 ? '' : 'none';
    playing = true;
    lastFrame = performance.now();
    renderBoard();
    updateHud();
    if (K && K.sound) {
      if (typeof K.sound.mountToggles === 'function') K.sound.mountToggles();
      if (K.sound.defaultBgm) K.sound.defaultBgm('playful');
      if (K.sound.bgmStart) K.sound.bgmStart();
      soundCall('setBgmIntensity', 0.4);
    }
    if (timeLimit > 0) rafId = requestAnimationFrame(loop);
  }

  function renderBoard() {
    board.innerHTML = '';
    var maxLen = Math.max(lefts.length, rights.length);
    for (var i = 0; i < maxLen; i++) {
      if (lefts[i]) board.appendChild(makeTile(lefts[i].left, 'left', lefts[i].id));
      if (rights[i]) board.appendChild(makeTile(rights[i].right, 'right', rights[i].id));
    }
  }

  function makeTile(text, side, pairId) {
    var tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.textContent = text;
    tile.dataset.side = side;
    tile.dataset.pairId = pairId;
    if (matched.has(pairId)) tile.classList.add('dead');
    tile.addEventListener('click', function () { onTile(tile); });
    return tile;
  }

  function onTile(tile) {
    if (!playing || paused || ended || tile.disabled || tile.classList.contains('dead') || tile.classList.contains('correct')) return;
    var side = tile.dataset.side;
    var pairKey = tile.dataset.pairId;
    if (matched.has(pairKey)) return;

    if (side === 'left') {
      if (selectedLeft) selectedLeft.classList.remove('selected');
      selectedLeft = tile;
      tile.classList.add('selected');
      soundCall('click');
      return;
    }

    if (!selectedLeft) {
      flash(tile, 'wrong');
      return;
    }

    var leftPair = selectedLeft.dataset.pairId;
    var rightPair = tile.dataset.pairId;
    if (matched.has(leftPair) || matched.has(rightPair)) return;
    var pairObj = pairMap[leftPair] || null;
    if (leftPair === rightPair) {
      matched.add(leftPair);
      var mInfo = masteryLoop ? masteryLoop.record(leftPair, true) : null;
      score += (bp.rules && bp.rules.pointsPerCorrect) || 10;
      streak = mInfo ? mInfo.streak : streak + 1;
      selectedLeft.classList.remove('selected');
      selectedLeft.classList.add('correct');
      selectedLeft.disabled = true;
      tile.classList.add('correct');
      tile.disabled = true;
      showExplain('');
      if (J && typeof J.feedback === 'function') {
        J.feedback(streak >= FEVER_THRESHOLD ? 'medium' : 'small', { targetEl: tile, color: streak >= FEVER_THRESHOLD ? '#facc15' : '#22c55e' });
      }
      if (streak >= 2) soundCall('streak', streak);
      else soundCall('correct');
      soundCall('setBgmIntensity', streak >= FEVER_THRESHOLD ? 1 : 0.6);
      if (vs && vs.report) vs.report(score, { correct: matched.size });
      selectedLeft = null;
      updateHud();
      if (matched.size === total) finishGame();
    } else {
      mistakes += 1;
      streak = 0;
      if (masteryLoop) masteryLoop.record(leftPair, false);
      flash(selectedLeft, 'wrong');
      flash(tile, 'wrong');
      if (J && typeof J.feedback === 'function') J.feedback('small', { targetEl: tile, color: '#ef4444' });
      soundCall('wrong');
      soundCall('setBgmIntensity', 0.4);
      showExplain((pairObj && pairObj.explain) || 'ยังไม่ตรงคู่ ลองเทียบความหมายใหม่อีกครั้ง');
      var allowed = (bp.rules && bp.rules.mistakesAllowed) || Infinity;
      if (mistakes > allowed) {
        finishGame();
        return;
      }
      selectedLeft.classList.remove('selected');
      selectedLeft = null;
      updateHud();
    }
  }

  function flash(el, cls) {
    el.classList.add(cls);
    var id = setTimeout(function () { el.classList.remove(cls); }, 320);
    flashTimers.push(id);
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    doneEl.textContent = matched.size + '/' + total;
    if (streakPill && streakEl) {
      streakEl.textContent = String(streak);
      streakPill.style.display = streak >= 2 ? '' : 'none';
      streakPill.classList.toggle('fever', streak >= FEVER_THRESHOLD);
    }
    if (timeLimit > 0) timeEl.textContent = String(Math.max(0, Math.ceil(timeLeft)));
  }

  function finishGame(fromVersusEnd) {
    if (ended) return;
    ended = true;
    playing = false;
    soundCall('bgmStop');
    clearFlashTimers();
    stopLoop();
    hud.classList.remove('on');
    hide(playScreen);

    var correct = matched.size;
    var pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    var st = masteryLoop ? masteryLoop.stats() : { maxStreak: streak };
    endVerdict.textContent = correct === total ? '🎉 ครบทุกคู่!' : '💪 ลองใหม่อีกครั้ง';
    finalScoreEl.textContent = String(score);
    endStats.textContent = 'จับคู่ถูก ' + correct + '/' + total + ' · ผิด ' + mistakes + ' ครั้ง · ' + pct + '%';
    if (resultSlot) resultSlot.textContent = 'คอมโบสูงสุด ' + st.maxStreak + ' · แม่นยำ ' + pct + '%';

    if (fromVersusEnd) return;
    if (vs && ((vs.finish && vs.finish(score, { correct: correct })) || vs.mode)) return;
    show(endScreen);
    if (correct === total) soundCall('victory');
    else soundCall('gameOver');
    if (window.KAMPAI && typeof window.KAMPAI.submitScore === 'function') {
      window.KAMPAI.setSlug(GAME_SLUG);
      KAMPAI.submitScore(score, { mode: 'normal', correct: correct, total: total, mistakes: mistakes });
    }
  }

  document.addEventListener('visibilitychange', function () {
    paused = Boolean(document.hidden);
    if (!paused) lastFrame = performance.now();
  });

  document.getElementById('btnStart').addEventListener('click', function () { startGame(); });
  document.getElementById('btnVersus').addEventListener('click', function () {
    if (vs && vs.openMenu) vs.openMenu();
  });
  document.getElementById('btnRetry').addEventListener('click', function () { startGame(); });
  document.getElementById('btnHome').addEventListener('click', function () {
    if (K && typeof K.goHome === 'function') K.goHome();
  });
  document.getElementById('btnFinishTest').addEventListener('click', function () { finishGame(); });

  window.addEventListener('message', function (e) {
    var d = e && e.data;
    if (!d || d.type !== 'blueprintPreview' || !d.blueprint) return;
    if (K) K.blueprint = d.blueprint;
    clearFlashTimers();
    stopLoop();
    playing = false;
    hud.classList.remove('on');
    hide(playScreen);
    hide(endScreen);
    show(startScreen);
    resetRun();
  });

  if (K && typeof K.setSlug === 'function') K.setSlug(GAME_SLUG);
  if (window.KampaiVersus && typeof window.KampaiVersus.create === 'function') {
    vs = window.KampaiVersus.create({
      duration: 90,
      title: 'Matching Blueprint',
      rankBy: 'score',
      onPlay: function (info) { startGame(info && info.rng); },
      onEnd: function () { finishGame(true); },
    });
  }
  if (K && typeof K.onReady === 'function') {
    K.onReady(function () { resetRun(); });
  } else {
    resetRun();
  }
})();
