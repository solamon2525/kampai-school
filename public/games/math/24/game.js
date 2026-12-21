/* game.js — Math 24 (คณิตคิดเร็ว 24) Core v2 Tactile Card Table (IIFE) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG || {};
  var DATA = window.GAME_DATA || {};
  var K = window.KAMPAI;
  var J = window.KampaiJuice;

  if (window.KAMPAI && typeof window.KAMPAI.setSlug === 'function') window.KAMPAI.setSlug(CFG.SLUG || '24');

  function $(id) { return document.getElementById(id); }

  function soundCall(name, arg) {
    try {
      if (K && K.sound && typeof K.sound[name] === 'function') K.sound[name](arg);
    } catch (_) { /* audio never blocks gameplay */ }
  }

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  function makeCard(id, num, den, fallbackVal) {
    if (den && Number.isInteger(num) && Number.isInteger(den) && Math.abs(num) <= 1e7 && Math.abs(den) <= 1e7) {
      if (den < 0) { num = -num; den = -den; }
      if (num === 0) den = 1;
      else {
        var g = gcd(num, den);
        num = num / g;
        den = den / g;
      }
      return { id: id, num: num, den: den, val: num / den, exact: true };
    }
    return { id: id, num: null, den: null, val: fallbackVal, exact: false };
  }

  function formatCard(card) {
    if (card.exact && card.den !== null && card.den !== 1) return card.num + '/' + card.den;
    if (card.exact && card.den === 1) return String(card.num);
    return String(Math.round(card.val * 100) / 100);
  }

  function combineCards(a, b, op) {
    if (a.exact && b.exact) {
      if (op === '+') return makeCard(null, a.num * b.den + b.num * a.den, a.den * b.den, a.val + b.val);
      if (op === '-') return makeCard(null, a.num * b.den - b.num * a.den, a.den * b.den, a.val - b.val);
      if (op === '*') return makeCard(null, a.num * b.num, a.den * b.den, a.val * b.val);
      if (op === '/') {
        if (b.num === 0) return null;
        return makeCard(null, a.num * b.den, a.den * b.num, a.val / b.val);
      }
    }
    if (op === '+') return makeCard(null, null, null, a.val + b.val);
    if (op === '-') return makeCard(null, null, null, a.val - b.val);
    if (op === '*') return makeCard(null, null, null, a.val * b.val);
    if (op === '/') {
      if (Math.abs(b.val) < 1e-9) return null;
      return makeCard(null, null, null, a.val / b.val);
    }
    return null;
  }

  // State
  var state = {
    started: false,
    ended: false,
    locked: false,
    mode: 'solo', // solo | versus | online
    difficulty: 'all',
    score: 0,
    solvedCount: 0,
    streak: 0,
    maxStreak: 0,
    timeLeft: CFG.DURATION_SEC || 90,
    act: 1,
    fever: false,
    rng: Math.random,
    masteryLoop: null,
    currentItem: null,
    originalSet: [],
    currentSolution: '',
    currentSteps: [],
    currentHint: '',
    hintTapCount: 0,
    activeNumbers: [],
    selectedIndices: [],
    selectedOperator: null,
    historyStack: [],
    reviewItems: [],
    nextId: 10,
    timerId: null,
    nextTimerId: null,
    hintTimerId: null,
  };

  var vs = null;
  var fxCanvas = $('fxCanvas');
  var fxCtx = null;
  var confettiPool = (J && typeof J.createParticlePool === 'function') ? J.createParticlePool(90) : null;
  var fxRafId = 0;
  var fxLastTs = 0;

  try {
    if (fxCanvas && typeof fxCanvas.getContext === 'function') {
      fxCtx = fxCanvas.getContext('2d');
    }
  } catch (_) { fxCtx = null; }

  function resizeFx() {
    if (!fxCanvas) return;
    fxCanvas.width = window.innerWidth || 360;
    fxCanvas.height = window.innerHeight || 640;
  }
  resizeFx();
  window.addEventListener('resize', resizeFx);

  function pumpFx(ts) {
    if (!fxCtx || !confettiPool) { fxRafId = 0; return; }
    var dt = fxLastTs ? Math.min(0.05, Math.max(0.001, (ts - fxLastTs) / 1000)) : 0.016;
    fxLastTs = ts;
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    confettiPool.update(dt);
    confettiPool.draw(fxCtx);
    if (confettiPool.activeCount() > 0) {
      fxRafId = requestAnimationFrame(pumpFx);
    } else {
      fxRafId = 0;
      fxLastTs = 0;
    }
  }

  function kickConfetti(x, y) {
    if (!confettiPool) return;
    confettiPool.spawn(x, y, {
      count: 28,
      shape: 'confetti',
      colors: ['#facc15', '#38bdf8', '#4ade80', '#fb7185', '#a78bfa', '#fb923c'],
    });
    if (!fxRafId && fxCtx && typeof requestAnimationFrame === 'function') {
      fxLastTs = 0;
      fxRafId = requestAnimationFrame(pumpFx);
    }
  }

  // Safe DOM helpers
  function showToast(msg) {
    var layer = $('toastLayer');
    if (!layer) return;
    var node = document.createElement('div');
    node.className = 'toast-msg';
    node.textContent = String(msg);
    layer.appendChild(node);
    setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 2600);
  }

  function renderLeaderboard(listId, rows) {
    var ul = $(listId);
    if (!ul) return;
    ul.textContent = '';
    var list = Array.isArray(rows) ? rows : [];
    if (!list.length) {
      var li = document.createElement('li');
      li.className = 'lb-empty';
      li.textContent = 'ยังไม่มีผู้เล่น — เป็นคนแรกสิ!';
      ul.appendChild(li);
      return;
    }
    var medals = ['🥇', '🥈', '🥉'];
    list.slice(0, 5).forEach(function (r, idx) {
      var li = document.createElement('li');
      var name = document.createElement('span');
      name.textContent = (medals[idx] || String(idx + 1) + '.') + ' ' + String(r.displayName || r.display_name || 'นักเรียน');
      var pts = document.createElement('strong');
      pts.textContent = Number(r.personalBest != null ? r.personalBest : (r.score || 0)).toLocaleString();
      li.appendChild(name);
      li.appendChild(pts);
      ul.appendChild(li);
    });
  }

  function clearTimers() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    if (state.nextTimerId) { clearTimeout(state.nextTimerId); state.nextTimerId = null; }
    if (state.hintTimerId) { clearTimeout(state.hintTimerId); state.hintTimerId = null; }
  }

  function hideHintBanner() {
    if (state.hintTimerId) { clearTimeout(state.hintTimerId); state.hintTimerId = null; }
    var el = $('hint-banner');
    if (el) {
      el.textContent = '';
      el.hidden = true;
    }
  }

  function showHintBanner(text, autoHideMs) {
    var el = $('hint-banner');
    if (!el) return;
    if (state.hintTimerId) { clearTimeout(state.hintTimerId); state.hintTimerId = null; }
    el.textContent = String(text);
    el.hidden = false;
    if (autoHideMs && autoHideMs > 0) {
      state.hintTimerId = setTimeout(function () {
        el.hidden = true;
        state.hintTimerId = null;
      }, autoHideMs);
    }
  }

  function setInstruct(text, tone) {
    var el = $('instruct');
    if (!el) return;
    el.textContent = String(text);
    el.className = 'instruction-box' + (tone ? ' ' + tone : '');
  }

  function computeAct() {
    if (state.timeLeft <= (CFG.FINAL_CLIMAX_SEC || 15) || state.solvedCount >= 6) return 3;
    if (state.solvedCount >= 3 || state.timeLeft <= 55) return 2;
    return 1;
  }

  function updateBgmIntensity() {
    var level = 0.45;
    if (state.fever) level = 1.0;
    else if (state.act === 3) level = 0.90;
    else if (state.act === 2) level = 0.68;
    try {
      if (K && K.sound && typeof K.sound.setBgmIntensity === 'function') K.sound.setBgmIntensity(level);
    } catch (_) {}
  }

  function updateHud() {
    var sc = $('score-val');
    var tm = $('timer-val');
    var tc = $('timer-card');
    var lv = $('level-val');
    var ac = $('act-val');
    var cb = $('combo-badge');
    if (sc) sc.textContent = String(state.score);
    if (tc) tc.hidden = state.mode !== 'solo';
    if (tm) {
      tm.textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
      tm.className = 'hud-val ' + (state.timeLeft <= (CFG.FINAL_CLIMAX_SEC || 15) ? 'warn' : 'sky');
    }
    if (lv) lv.textContent = String(state.solvedCount);
    if (ac) ac.textContent = String(state.act);
    if (cb) {
      cb.hidden = state.streak < 2;
      cb.textContent = (state.fever ? '🔥 FEVER · ต่อเนื่อง ' : '🔥 ต่อเนื่อง ') + state.streak;
      cb.classList.toggle('fever', state.fever);
    }
  }

  function opSymbol(op) {
    if (op === '*') return '×';
    if (op === '/') return '÷';
    if (op === '-') return '−';
    return '+';
  }

  function opThai(op) {
    if (op === '*') return 'คูณ';
    if (op === '/') return 'หาร';
    if (op === '-') return 'ลบ';
    return 'บวก';
  }

  function syncOperatorButtons() {
    var btns = document.querySelectorAll('.op-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('selected', btns[i].dataset.op === state.selectedOperator);
    }
  }

  function renderCards(popNewId) {
    var box = $('cards-box');
    if (!box) return;
    box.textContent = '';
    state.activeNumbers.forEach(function (card) {
      var el = document.createElement('button');
      el.type = 'button';
      var label = formatCard(card);
      var isSel = state.selectedIndices.indexOf(card.id) !== -1;
      el.className = 'num-card' + (isSel ? ' selected' : '') + (label.indexOf('/') !== -1 ? ' fraction' : '');
      el.dataset.id = String(card.id);
      el.dataset.val = label;
      el.setAttribute('data-corner', label);
      el.setAttribute('aria-pressed', isSel ? 'true' : 'false');
      el.textContent = label;
      if (popNewId != null && card.id === popNewId) {
        el.classList.add('combined-pop');
        if (J && typeof J.popElement === 'function') J.popElement(el, { sx: 1.28, sy: 0.78, durMs: 280 });
      }
      el.addEventListener('click', function () { selectCard(card.id); });
      box.appendChild(el);
    });
    var undoBtn = $('btnUndo');
    if (undoBtn) undoBtn.disabled = state.historyStack.length === 0;
  }

  function buildMasteryDeck() {
    var isCompetitive = state.mode === 'online' || state.mode === 'versus';
    var diffArg = state.difficulty === 'all' ? null : state.difficulty;
    var items = (typeof DATA.buildMasteryItems === 'function')
      ? DATA.buildMasteryItems(diffArg, state.rng, CFG.DECK_SIZE || 36)
      : [];
    if (window.KampaiEngines && typeof window.KampaiEngines.createMasteryLoop === 'function' && items.length) {
      state.masteryLoop = window.KampaiEngines.createMasteryLoop({
        items: items,
        rng: state.rng,
        roundSize: items.length,
        maxRetries: isCompetitive ? 0 : (CFG.MAX_RETRIES || 2),
        feverThreshold: CFG.FEVER_THRESHOLD || 3,
      });
    } else {
      state.masteryLoop = null;
    }
  }

  function pickNextPuzzle() {
    var item = null;
    if (state.masteryLoop) {
      item = state.masteryLoop.next();
      if (!item) {
        buildMasteryDeck();
        item = state.masteryLoop ? state.masteryLoop.next() : null;
      }
    }
    if (!item && typeof DATA.getRandom === 'function') {
      item = DATA.getRandom(state.difficulty === 'all' ? null : state.difficulty, state.rng);
    }
    if (!item) {
      item = { id: 'fallback-3388', nums: [3, 3, 8, 8], originalNums: [3, 3, 8, 8], solution: '(8 ÷ (3 − (8 ÷ 3))) = 24', hint: 'สร้างเศษส่วน 1/3 แล้วนำไปหาร 8', difficulty: 3 };
    }
    return item;
  }

  function recordWorkedSolutionForReview(item) {
    if (!item) return;
    var exists = state.reviewItems.some(function (r) { return r.id === item.id; });
    if (!exists) {
      state.reviewItems.push({
        id: item.id,
        nums: (item.originalNums || item.nums).slice(),
        solution: state.currentSolution || item.solution,
        steps: state.currentSteps.slice(),
      });
    }
  }

  function loadNewSet(preserveBanner) {
    state.locked = false;
    state.hintTapCount = 0;
    state.historyStack = [];
    if (!preserveBanner) hideHintBanner();

    var item = pickNextPuzzle();
    state.currentItem = item;
    state.originalSet = item.nums.slice();

    // Exact rational solver generates clean step-by-step worked solution (never displayed upfront!)
    var solved = (typeof DATA.solve24 === 'function') ? DATA.solve24(item.originalNums || item.nums) : null;
    state.currentSolution = (solved && solved.solution) ? solved.solution : item.solution;
    state.currentSteps = (solved && Array.isArray(solved.steps)) ? solved.steps : [];
    state.currentHint = item.hint || (solved && solved.hint) || 'ลองแยกตัวประกอบของ 24 เช่น 6×4, 8×3 หรือ 12×2';

    state.activeNumbers = item.nums.map(function (n, idx) {
      return makeCard(idx + 1, n, 1, n);
    });
    state.nextId = 10;
    state.selectedIndices = [];
    state.selectedOperator = null;

    setInstruct('แตะเลือกการ์ดใบแรกที่ต้องการคำนวณ', '');
    syncOperatorButtons();
    renderCards(null);
  }

  function selectCard(id) {
    if (!state.started || state.ended || state.locked) return;
    var card = state.activeNumbers.find(function (c) { return c.id === id; });
    if (!card) return;

    if (state.selectedIndices.length === 0) {
      soundCall('click');
      state.selectedIndices = [id];
      setInstruct('เลือกเลข ' + formatCard(card) + ' แล้ว — แตะเลือกเครื่องหมาย (+, −, ×, ÷)', '');
      renderCards(null);
      return;
    }

    if (state.selectedIndices.length === 1 && state.selectedIndices[0] === id && !state.selectedOperator) {
      soundCall('click');
      state.selectedIndices = [];
      setInstruct('แตะเลือกการ์ดใบแรกที่ต้องการคำนวณ', '');
      renderCards(null);
      return;
    }

    if (state.selectedIndices.length === 1 && state.selectedOperator) {
      if (state.selectedIndices[0] === id) return;
      var firstId = state.selectedIndices[0];
      var op = state.selectedOperator;
      var c1 = state.activeNumbers.find(function (c) { return c.id === firstId; });
      if (!c1) return;

      var combined = combineCards(c1, card, op);
      if (!combined) {
        soundCall('wrong');
        if (J && typeof J.shakeElement === 'function') J.shakeElement($('cards-box'), 0.25);
        setInstruct('❌ ห้ามหารด้วยศูนย์! ลองเลือกใบอื่นหรือเปลี่ยนเครื่องหมาย', 'warn');
        return;
      }

      // Snapshot EXACT prior card set + selected card + selected operator for undo
      state.historyStack.push({
        activeNumbers: state.activeNumbers.map(function (item) {
          return { id: item.id, num: item.num, den: item.den, val: item.val, exact: item.exact };
        }),
        selectedIndices: [firstId],
        selectedOperator: op,
      });

      soundCall('click');
      combined.id = state.nextId++;
      state.activeNumbers = state.activeNumbers.filter(function (c) { return c.id !== firstId && c.id !== id; });
      state.activeNumbers.push(combined);
      state.selectedIndices = [];
      state.selectedOperator = null;
      syncOperatorButtons();
      renderCards(combined.id);

      checkBoardState();
    } else if (state.selectedIndices.length === 1 && !state.selectedOperator) {
      soundCall('click');
      state.selectedIndices = [id];
      setInstruct('เปลี่ยนเป็นเลข ' + formatCard(card) + ' แล้ว — แตะเลือกเครื่องหมาย (+, −, ×, ÷)', '');
      renderCards(null);
    }
  }

  function selectOperator(op) {
    if (!state.started || state.ended || state.locked) return;
    if (state.selectedIndices.length !== 1) {
      soundCall('wrong');
      setInstruct('⚠️ กรุณาแตะเลือกการ์ดใบแรกก่อนเลือกเครื่องหมาย', 'warn');
      return;
    }
    soundCall('click');
    state.selectedOperator = op;
    syncOperatorButtons();
    setInstruct('แตะการ์ดใบที่สองเพื่อนำมา' + opThai(op) + ' (' + opSymbol(op) + ')', '');
  }

  function is24(card) {
    if (!card) return false;
    if (card.exact && card.den === 1 && card.num === 24) return true;
    return Math.abs(card.val - 24) < 1e-6;
  }

  function checkBoardState() {
    if (state.activeNumbers.length !== 1) {
      setInstruct('แตะเลือกการ์ดใบต่อไปเพื่อคำนวณต่อ', '');
      return;
    }
    var lastCard = state.activeNumbers[0];
    if (is24(lastCard)) {
      state.locked = true;
      state.solvedCount++;
      var mInfo = state.masteryLoop && state.currentItem
        ? state.masteryLoop.record(state.currentItem.id, true)
        : { streak: state.streak + 1, fever: (state.streak + 1) >= (CFG.FEVER_THRESHOLD || 3) };
      state.streak = mInfo.streak;
      if (state.streak > state.maxStreak) state.maxStreak = state.streak;
      state.fever = Boolean(mInfo.fever);
      state.act = computeAct();

      var gained = (CFG.BASE_SCORE || 100) + Math.max(0, state.streak - 1) * (CFG.STREAK_BONUS || 25);
      if (state.fever) gained += 30;
      state.score += gained;

      updateHud();
      updateBgmIntensity();
      hideHintBanner();
      setInstruct('🎉 ยอดเยี่ยม! ได้ 24 แต้มพอดี (+' + gained + ' คะแนน)', 'good');

      soundCall('correct');
      if (state.streak >= 2) soundCall('streak', state.streak);
      if (state.fever) soundCall('powerup');

      var box = $('cards-box');
      var cx = (window.innerWidth || 360) / 2;
      var cy = (window.innerHeight || 640) * 0.42;
      if (box && typeof box.getBoundingClientRect === 'function') {
        var rect = box.getBoundingClientRect();
        if (rect.width > 0) { cx = rect.left + rect.width / 2; cy = rect.top + rect.height / 2; }
      }
      if (J && typeof J.feedback === 'function') {
        J.feedback('large', { color: '#facc15', x: cx, y: cy - 28, text: '+' + gained + (state.fever ? ' 🔥' : '') });
      }
      if (J && typeof J.popElement === 'function') J.popElement($('score-val'));
      kickConfetti(cx, cy);

      if (vs && typeof vs.report === 'function') vs.report(state.score, { correct: state.solvedCount });

      state.nextTimerId = setTimeout(function () {
        state.nextTimerId = null;
        if (!state.ended) loadNewSet(false);
      }, CFG.NEXT_DELAY_MS || 1150);
    } else {
      soundCall('wrong');
      if (J && typeof J.feedback === 'function') J.feedback('small', { color: '#fb7185' });
      if (J && typeof J.shakeElement === 'function') J.shakeElement($('cards-box'), 0.35);
      setInstruct('ผลลัพธ์คือ ' + formatCard(lastCard) + ' (ยังไม่เท่ากับ 24) กดย้อนกลับหรือล้างกระดานนะ', 'warn');
    }
  }

  function undoMove() {
    if (!state.started || state.ended || state.locked) return;
    soundCall('click');
    if (state.historyStack.length === 0) {
      setInstruct('กระดานอยู่ในสถานะเริ่มต้นของข้อนี้แล้ว', '');
      return;
    }
    var prev = state.historyStack.pop();
    state.activeNumbers = prev.activeNumbers;
    state.selectedIndices = prev.selectedIndices.slice();
    state.selectedOperator = prev.selectedOperator;
    syncOperatorButtons();
    renderCards(null);
    setInstruct('ย้อนกลับแล้ว — เครื่องหมาย ' + opSymbol(state.selectedOperator) + ' พร้อมให้เลือกใบที่สองต่อ', '');
  }

  function resetBoard() {
    if (!state.started || state.ended || state.locked) return;
    soundCall('click');
    state.historyStack = [];
    state.activeNumbers = state.originalSet.map(function (n, idx) {
      return makeCard(idx + 1, n, 1, n);
    });
    state.selectedIndices = [];
    state.selectedOperator = null;
    syncOperatorButtons();
    renderCards(null);
    setInstruct('ล้างกระดานเรียบร้อย เริ่มแตะการ์ดใบแรกได้เลย', '');
  }

  function formatWorkedSolution() {
    if (state.currentSteps && state.currentSteps.length === 3) {
      return 'เฉลยทีละขั้น: ' + state.currentSteps.join('  →  ') + '  (' + state.currentSolution + ')';
    }
    return 'เฉลย: ' + state.currentSolution;
  }

  function showHint() {
    if (!state.started || state.ended) return;
    soundCall('click');
    state.hintTapCount++;
    if (state.hintTapCount === 1) {
      showHintBanner('💡 คำใบ้: ' + state.currentHint, 0);
    } else {
      showHintBanner('🔍 ' + formatWorkedSolution(), 0);
    }
  }

  function skipQuestion() {
    if (!state.started || state.ended || state.locked) return;
    soundCall('wrong');
    state.score = Math.max(0, state.score - (CFG.SKIP_PENALTY || 20));
    state.streak = 0;
    state.fever = false;
    updateHud();
    updateBgmIntensity();
    if (vs && typeof vs.report === 'function') vs.report(state.score, { correct: state.solvedCount });

    // Reveal worked solution and space-requeue skipped item in solo (maxRetries: 0 in competitive)
    var revealText = '⏭️ ข้ามข้อ (−' + (CFG.SKIP_PENALTY || 20) + ') · ' + formatWorkedSolution();
    recordWorkedSolutionForReview(state.currentItem);
    if (state.masteryLoop && state.currentItem) {
      state.masteryLoop.record(state.currentItem.id, false);
    }
    loadNewSet(true);
    showHintBanner(revealText, Math.max(2200, CFG.HINT_EXPLAIN_MS || 2200));
  }

  // Round lifecycle
  function startRound(modeName, opts) {
    var o = opts || {};
    clearTimers();
    hideHintBanner();
    if (J && typeof J.reset === 'function') J.reset();
    if (confettiPool) confettiPool.clear();

    state.mode = modeName || 'solo';
    state.rng = typeof o.rng === 'function' ? o.rng : Math.random;
    state.started = true;
    state.ended = false;
    state.locked = false;
    state.score = 0;
    state.solvedCount = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.timeLeft = CFG.DURATION_SEC || 90;
    state.act = 1;
    state.fever = false;
    state.reviewItems = [];
    state.historyStack = [];

    $('start-screen').classList.remove('on');
    $('gameover-screen').classList.remove('on');

    if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') window.KAMPAI.beginRound();
    try {
      if (K && K.sound) {
        if (typeof K.sound.unlock === 'function') K.sound.unlock();
        if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(CFG.BGM_PRESET || 'playful');
        if (typeof K.sound.bgmStart === 'function') K.sound.bgmStart(CFG.BGM_PRESET || 'playful');
      }
    } catch (_) {}
    updateBgmIntensity();
    updateHud();

    buildMasteryDeck();
    loadNewSet(false);

    // Local timer only in solo mode (versus/online timer is owned by KampaiVersus)
    if (state.mode === 'solo') {
      state.timerId = setInterval(function () {
        if (!state.started || state.ended) return;
        state.timeLeft = Math.max(0, state.timeLeft - 1);
        var nextAct = computeAct();
        if (nextAct !== state.act) {
          state.act = nextAct;
          updateBgmIntensity();
        }
        updateHud();
        if (state.timeLeft <= 0) finishGame(false, true);
      }, 1000);
    }
  }

  function renderReviewList() {
    var wrap = $('reviewWrap');
    var ul = $('reviewList');
    if (!wrap || !ul) return;
    ul.textContent = '';
    if (!state.reviewItems.length) {
      wrap.hidden = true;
      return;
    }
    state.reviewItems.slice(0, 5).forEach(function (entry) {
      var li = document.createElement('li');
      var numsTxt = entry.nums.join(', ');
      var solTxt = (entry.steps && entry.steps.length === 3) ? entry.steps.join(' → ') : entry.solution;
      li.textContent = '[' + numsTxt + ']  →  ' + solTxt;
      ul.appendChild(li);
    });
    wrap.hidden = false;
  }

  function finishGame(fromVersusEnd, fromTimeout) {
    if (state.ended) return;
    state.ended = true;
    state.started = false;
    state.locked = true;
    clearTimers();

    if (fromTimeout && state.currentItem) {
      recordWorkedSolutionForReview(state.currentItem);
      showHintBanner('⏰ หมดเวลา! ' + formatWorkedSolution(), 0);
    }

    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) {}

    if (fromVersusEnd) return;

    var finalScore = Math.round(state.score);
    var details = {
      solved_levels: state.solvedCount,
      difficulty: state.difficulty,
      maxStreak: state.maxStreak,
      act: state.act,
    };

    // Strict single-submit handoff — NEVER check stale vs.mode!
    if (vs && typeof vs.finish === 'function' && vs.finish(finalScore, details)) return;

    if (window.KAMPAI && typeof window.KAMPAI.submitScore === 'function') {
      window.KAMPAI.submitScore(finalScore, details);
    }

    $('final-score').textContent = String(finalScore);
    $('final-detail').textContent = 'ผ่าน ' + state.solvedCount + ' ข้อ · ต่อเนื่องสูงสุด ' + state.maxStreak + ' · ระดับ ' + state.difficulty;
    renderReviewList();
    $('gameover-screen').classList.add('on');
    soundCall(finalScore > 0 ? 'victory' : (fromTimeout ? 'timeUp' : 'gameOver'));
  }

  function returnToMenu() {
    clearTimers();
    hideHintBanner();
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) {}
    state.ended = true;
    state.started = false;
    $('gameover-screen').classList.remove('on');
    $('start-screen').classList.add('on');
  }

  // Classroom Projector & A4 Printable Worksheet
  function toggleProjectorMode() {
    soundCall('unlock');
    if (window.KampaiClassroom && typeof window.KampaiClassroom.toggleProjector === 'function') {
      window.KampaiClassroom.toggleProjector();
    } else {
      document.body.classList.toggle('kampai-projector-mode');
    }
  }

  function open24Worksheet() {
    soundCall('unlock');
    if (!window.KampaiWorksheet || typeof window.KampaiWorksheet.openPrintModal !== 'function') {
      showToast('ระบบสร้างใบงานยังไม่พร้อมใช้งาน');
      return;
    }
    var items = (typeof DATA.generateWorksheetItems === 'function') ? DATA.generateWorksheetItems(state.rng) : [];
    if (!items.length) {
      showToast('ไม่พบฐานข้อมูลโจทย์เกม 24');
      return;
    }
    window.KampaiWorksheet.openPrintModal({
      title: 'แบบฝึกหัดคณิตคิดเร็ว 24 (24 Challenge)',
      subtitle: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์ • ฝึกทักษะการคิดคำนวณและแก้ปัญหา',
      instructions: 'คำชี้แจง: ให้นักเรียนนำตัวเลขทั้ง 4 ตัวมาดำเนินการด้วย +, −, ×, ÷ ให้ได้ผลลัพธ์เท่ากับ 24 โดยใช้เลขแต่ละตัวเพียงครั้งเดียว',
      items: items,
      itemCount: 12,
      includeAnswerKey: true,
    });
  }

  // KampaiVersus setup (3 modes: solo, local hot-seat, online)
  if (window.KampaiVersus && typeof window.KampaiVersus.create === 'function') {
    vs = window.KampaiVersus.create({
      duration: CFG.DURATION_SEC || 90,
      title: CFG.TITLE || 'คณิตคิดเร็ว 24',
      rankBy: 'score',
      onPlay: function (info) {
        var m = (info && info.mode === 'online') ? 'online' : 'versus';
        startRound(m, { rng: info && info.rng, player: info && info.player });
      },
      onEnd: function () {
        finishGame(true, true);
      },
    });
  }

  // UI Wiring
  Array.prototype.forEach.call(document.querySelectorAll('.diff-chip'), function (btn) {
    btn.addEventListener('click', function () {
      soundCall('click');
      state.difficulty = btn.dataset.diff || 'all';
      Array.prototype.forEach.call(document.querySelectorAll('.diff-chip'), function (b) {
        b.classList.toggle('active', b === btn);
      });
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('.op-btn'), function (btn) {
    btn.addEventListener('click', function () { selectOperator(btn.dataset.op); });
  });

  $('btnUndo').addEventListener('click', undoMove);
  $('btnReset').addEventListener('click', resetBoard);
  $('btnHint').addEventListener('click', showHint);
  $('btnSkip').addEventListener('click', skipQuestion);
  $('btnStart').addEventListener('click', function () { startRound('solo', {}); });
  $('btnRestart').addEventListener('click', function () { startRound('solo', {}); });
  $('btnMenu').addEventListener('click', returnToMenu);
  $('btnVersus').addEventListener('click', function () {
    soundCall('unlock');
    if (vs && typeof vs.openMenu === 'function') vs.openMenu();
  });
  $('btnVersusOver').addEventListener('click', function () {
    soundCall('unlock');
    if (vs && typeof vs.openMenu === 'function') vs.openMenu();
  });
  $('btnProjector').addEventListener('click', toggleProjectorMode);
  $('btnProjectorHdr').addEventListener('click', toggleProjectorMode);
  $('btnWorksheet').addEventListener('click', open24Worksheet);
  $('btnWorksheetHdr').addEventListener('click', open24Worksheet);
  $('btnFinishTest').addEventListener('click', function () { finishGame(false, false); });

  // Keyboard shortcuts
  window.addEventListener('keydown', function (e) {
    if (!state.started || state.ended) return;
    if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
      selectOperator(e.key);
    } else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') {
      undoMove();
    } else if (e.key === 'h' || e.key === 'H') {
      showHint();
    }
  });

  window.addEventListener('kampai:projector:next', function () {
    if (state.started && !state.ended) loadNewSet(false);
  });
  window.addEventListener('kampai:projector:flip', function () {
    if (state.started && !state.ended) showHint();
  });

  // Boot Audio v2
  if (window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.mountToggles === 'function') window.KAMPAI.sound.mountToggles();
  if (window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.defaultBgm === 'function') window.KAMPAI.sound.defaultBgm(CFG.BGM_PRESET || 'playful');
  if (K && typeof K.onReady === 'function') {
    K.onReady(function () {
      renderLeaderboard('scoreList', K.leaderboard);
    });
  }
})();
