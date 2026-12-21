/* Quiz Blueprint Engine v2 — Mastery Loop, Core v2 Juice, Audio v2 & Versus */
(function () {
  'use strict';

  var K = window.KAMPAI;
  var J = window.KampaiJuice || null;
  const GAME_SLUG = 'quiz-builder';
  var FEVER_THRESHOLD = 4;

  var app = document.getElementById('app');
  var hud = document.getElementById('hud');
  var progress = document.getElementById('progress');
  var progressBar = document.getElementById('progressBar');
  var scoreEl = document.getElementById('scoreVal');
  var streakPill = document.getElementById('streakPill');
  var streakEl = document.getElementById('streakVal');
  var timeEl = document.getElementById('timeVal');
  var timePill = document.getElementById('timePill');
  var qIdxPill = document.getElementById('qIdxPill');
  var qIdxVal = document.getElementById('qIdxVal');

  var startScreen = document.getElementById('startScreen');
  var startTitle = document.getElementById('startTitle');
  var startSubtitle = document.getElementById('startSubtitle');
  var qScreen = document.getElementById('qScreen');
  var qPrompt = document.getElementById('qPrompt');
  var explainBanner = document.getElementById('explainBanner');
  var optionsEl = document.getElementById('options');
  var endScreen = document.getElementById('endScreen');
  var finalScoreEl = document.getElementById('finalScore');
  var endVerdict = document.getElementById('endVerdict');
  var endStats = document.getElementById('endStats');
  var resultSlot = document.getElementById('kampai-result');

  var DEFAULT_BP = {
    version: 1, engine: 'quiz',
    meta: { title: 'แบบทดสอบ', subject: 'thai' },
    rules: { timeLimitSec: 15, pointsPerCorrect: 10, passingScore: 50, shuffleOptions: true },
    theme: { bgPreset: 'aurora', accentColor: '#6366f1' },
    questions: [
      { id: 'd1', prompt: '2 + 3 = ?', options: ['4', '5', '6'], answer: '5', difficulty: 1, explain: '2 นับเพิ่มอีก 3 ได้ 5' },
      { id: 'd2', prompt: 'สระในคำว่า ปู คือ?', options: ['ู', 'า', 'ิ'], answer: 'ู', difficulty: 2, hint: 'ป + ู', explain: 'คำว่า ปู ประสมด้วยพยัญชนะ ป และสระ ู' }
    ]
  };

  var vs = null;
  var bp, masteryLoop, prepared = [], currentQ, qIndex, score, correctCount, streak, bestStreak = 0, total, timeLeft, timeLimit;
  var playing, paused, ended, locked, advanceTimer = null, rafId = 0, lastFrame = 0;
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
    var preset = (bp.theme && bp.theme.bgPreset) || 'aurora';
    app.className = 'bg-' + preset;
  }

  function clearAdvanceTimer() {
    if (advanceTimer) {
      clearTimeout(advanceTimer);
      advanceTimer = null;
    }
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

  function prepareQuestions(qs, rng) {
    var enabled = !(bp.rules && bp.rules.shuffleOptions === false);
    return qs.map(function (q, idx) {
      var rawOpts = Array.isArray(q.options) ? q.options.slice() : [];
      var opts = enabled ? shuffle(rawOpts, rng) : rawOpts;
      return {
        id: q.id != null ? String(q.id) : ('q-' + idx),
        prompt: q.prompt,
        options: opts,
        answer: q.answer,
        hint: q.hint || '',
        explain: q.explain || q.hint || '',
        difficulty: q.difficulty || 2
      };
    });
  }

  function resetRun(rng) {
    clearAdvanceTimer();
    stopLoop();
    activeRng = typeof rng === 'function' ? rng : Math.random;
    bp = getBlueprint();
    applyTheme();
    var qs = (bp.questions || []).filter(function (q) { return q && q.prompt; });
    prepared = prepareQuestions(qs, activeRng);
    total = prepared.length;
    if (window.KampaiEngines && typeof window.KampaiEngines.createMasteryLoop === 'function') {
      masteryLoop = window.KampaiEngines.createMasteryLoop({
        items: prepared,
        rng: activeRng,
        roundSize: prepared.length,
        maxRetries: 2,
        feverThreshold: FEVER_THRESHOLD
      });
    } else {
      masteryLoop = null;
    }
    currentQ = null;
    qIndex = 0;
    score = 0;
    correctCount = 0;
    streak = 0;
    bestStreak = 0;
    timeLimit = (bp.rules && bp.rules.timeLimitSec) || 0;
    timeLeft = timeLimit;
    playing = false;
    paused = false;
    ended = false;
    locked = false;
    showExplain('');
    if (J && typeof J.reset === 'function') J.reset();

    startTitle.textContent = '📝 ' + ((bp.meta && bp.meta.title) || 'แบบทดสอบ');
    var subtitleParts = [];
    if (bp.meta && bp.meta.grade) subtitleParts.push(bp.meta.grade);
    subtitleParts.push('ทั้งหมด ' + total + ' ข้อ');
    if (timeLimit > 0) subtitleParts.push('เวลาข้อละ ' + timeLimit + ' วินาที');
    startSubtitle.textContent = subtitleParts.join(' · ');
  }

  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }

  function loop(now) {
    if (!playing || ended) { rafId = 0; return; }
    var rawDt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (!paused && !locked && timeLimit > 0) {
      timeLeft -= rawDt;
      timeEl.textContent = String(Math.max(0, Math.ceil(timeLeft)));
      if (timeLeft <= 0) {
        lockOptions();
        markTimeout();
        soundCall('wrong');
        if (J && typeof J.feedback === 'function') J.feedback('small', { color: '#ef4444' });
        if (masteryLoop && currentQ) masteryLoop.record(currentQ.id, false);
        streak = 0;
        updateHud();
        clearAdvanceTimer();
        advanceTimer = setTimeout(nextQuestion, 900);
      }
    }
    rafId = requestAnimationFrame(loop);
  }

  function startGame(rng) {
    if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') KAMPAI.beginRound();
    resetRun(rng);
    hide(startScreen);
    hide(endScreen);
    show(qScreen);
    hud.classList.add('on');
    progress.classList.add('on');
    timePill.style.display = timeLimit > 0 ? '' : 'none';
    qIdxPill.style.display = '';
    playing = true;
    lastFrame = performance.now();
    renderQuestion();
    if (timeLimit > 0) rafId = requestAnimationFrame(loop);
    if (K && K.sound) {
      if (typeof K.sound.mountToggles === 'function') K.sound.mountToggles();
      if (K.sound.defaultBgm) K.sound.defaultBgm('focus');
      else if (K.sound.bgmStart) K.sound.bgmStart();
      soundCall('setBgmIntensity', 0.4);
    }
    if (K && K.controls && K.controls.mount) K.controls.mount({});
  }

  function renderQuestion() {
    var nextItem = masteryLoop ? masteryLoop.next() : (prepared[qIndex] || null);
    currentQ = nextItem;
    if (!currentQ) { finishGame(); return; }
    locked = false;
    timeLeft = timeLimit;
    showExplain('');
    qIdxVal.textContent = Math.min(qIndex + 1, total) + '/' + total;
    qPrompt.textContent = currentQ.prompt || '?';
    if (timeLimit > 0) timeEl.textContent = String(Math.ceil(timeLeft));
    updateProgress();
    updateHud();

    optionsEl.innerHTML = '';
    var letters = ['ก', 'ข', 'ค', 'ง', 'จ'];
    (currentQ.options || []).forEach(function (opt, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      var badge = document.createElement('span');
      badge.className = 'opt-letter';
      badge.textContent = letters[i] || String(i + 1);
      var txt = document.createElement('span');
      txt.textContent = opt;
      btn.appendChild(badge);
      btn.appendChild(txt);
      btn.addEventListener('click', function () { answerOption(opt, btn); });
      optionsEl.appendChild(btn);
    });
  }

  function lockOptions() {
    locked = true;
    var btns = optionsEl.querySelectorAll('.opt-btn');
    for (var i = 0; i < btns.length; i++) btns[i].classList.add('disabled');
  }

  function answerOption(selected, btn) {
    if (locked || ended || !playing || !currentQ) return;
    lockOptions();
    var correct = selected === currentQ.answer;
    var mInfo = masteryLoop ? masteryLoop.record(currentQ.id, correct) : null;

    var btns = optionsEl.querySelectorAll('.opt-btn');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var span = b.querySelector('span:last-child');
      var val = span ? span.textContent : '';
      if (val === currentQ.answer) b.classList.add('correct');
      else if (b === btn && !correct) b.classList.add('wrong');
    }

    if (correct) {
      var pts = (bp.rules && bp.rules.pointsPerCorrect) || 10;
      score += pts;
      correctCount += 1;
      streak = mInfo ? mInfo.streak : streak + 1;
      if (streak > bestStreak) bestStreak = streak;
      if (J && typeof J.feedback === 'function') {
        J.feedback(streak >= FEVER_THRESHOLD ? 'medium' : 'small', { targetEl: btn, color: streak >= FEVER_THRESHOLD ? '#facc15' : '#22c55e' });
      }
      if (streak >= 2) soundCall('streak', streak);
      else soundCall('correct');
      soundCall('setBgmIntensity', streak >= FEVER_THRESHOLD ? 1 : (mInfo && mInfo.act === 3 ? 0.85 : 0.6));
      if (vs && vs.report) vs.report(score, { correct: correctCount });
    } else {
      streak = 0;
      if (J && typeof J.feedback === 'function') J.feedback('small', { targetEl: btn, color: '#ef4444' });
      soundCall('wrong');
      soundCall('setBgmIntensity', mInfo && mInfo.act === 3 ? 0.85 : 0.4);
      showExplain(currentQ.explain || (mInfo && mInfo.explanation) || currentQ.hint || '');
    }
    updateHud();
    clearAdvanceTimer();
    advanceTimer = setTimeout(nextQuestion, correct ? 900 : 1800);
  }

  function markTimeout() {
    if (!currentQ) return;
    var btns = optionsEl.querySelectorAll('.opt-btn');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var span = b.querySelector('span:last-child');
      var val = span ? span.textContent : '';
      if (val === currentQ.answer) b.classList.add('correct');
    }
    showExplain('หมดเวลา · ' + (currentQ.explain || currentQ.hint || 'ลองทบทวนข้อนี้'));
  }

  function nextQuestion() {
    if (ended) return;
    qIndex += 1;
    renderQuestion();
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    if (streakPill && streakEl) {
      streakEl.textContent = String(streak);
      streakPill.style.display = streak >= 2 ? '' : 'none';
      streakPill.classList.toggle('fever', streak >= FEVER_THRESHOLD);
    }
  }

  function updateProgress() {
    var pct = total > 0 ? Math.min(100, (qIndex / total) * 100) : 0;
    progressBar.style.width = pct + '%';
  }

  function finishGame(fromVersusEnd) {
    if (ended) return;
    ended = true;
    playing = false;
    clearAdvanceTimer();
    stopLoop();
    hud.classList.remove('on');
    progress.classList.remove('on');
    hide(qScreen);

    var passScore = (bp.rules && bp.rules.passingScore) || 0;
    var passed = score >= passScore;
    var pct = total > 0 ? Math.min(100, Math.round((correctCount / total) * 100)) : 0;
    var st = masteryLoop ? masteryLoop.stats() : { maxStreak: bestStreak, masteredCount: correctCount };

    endVerdict.textContent = passed ? '🎉 ผ่านเกณฑ์!' : '💪 ลองใหม่อีกครั้ง';
    finalScoreEl.textContent = String(score);
    endStats.textContent = 'ถูก ' + correctCount + ' · คิดเป็น ' + pct + '%' + (passScore > 0 ? ' (เกณฑ์ ' + passScore + ')' : '');
    if (resultSlot) resultSlot.textContent = 'คอมโบสูงสุด ' + st.maxStreak + ' · เชี่ยวชาญ ' + st.masteredCount + '/' + total + ' ข้อ';

    if (fromVersusEnd) return;
    if (vs && ((vs.finish && vs.finish(score, { correct: correctCount })) || vs.mode)) return;
    show(endScreen);
    if (passed) soundCall('victory');
    else soundCall('gameOver');
    if (window.KAMPAI && typeof window.KAMPAI.submitScore === 'function') {
      window.KAMPAI.setSlug(GAME_SLUG);
      KAMPAI.submitScore(score, { mode: 'normal', correct: correctCount, total: total });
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
    clearAdvanceTimer();
    stopLoop();
    playing = false;
    hud.classList.remove('on');
    progress.classList.remove('on');
    hide(qScreen);
    hide(endScreen);
    show(startScreen);
    resetRun();
  });

  if (K && typeof K.setSlug === 'function') K.setSlug(GAME_SLUG);
  if (window.KampaiVersus && typeof window.KampaiVersus.create === 'function') {
    vs = window.KampaiVersus.create({
      duration: 90,
      title: 'Quiz Blueprint',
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
