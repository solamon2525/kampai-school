/* Puzzle Board Genre Engine v2.0.0 — plain script IIFE (sequence-order, equation-tile, match-combine) */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);
  root.KampaiEngines = root.KampaiEngines || {};

  var MODE_LABELS = {
    'sequence-order': '🔢 เรียงลำดับ',
    'equation-tile': '➕ สร้างสมการ',
    'match-combine': '🔗 จับคู่ผสมผสาน',
  };

  var OP_SET = { '+': true, '-': true, '−': true, '*': true, '×': true, '/': true, '÷': true, '(': true, ')': true };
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

  function normalizeOp(tok) {
    var s = String(tok || '').trim();
    if (s === '−') return '-';
    if (s === '×') return '*';
    if (s === '÷') return '/';
    return s;
  }

  /* Safe recursive-descent arithmetic evaluator (zero eval / Function) */
  function evaluateEquationTokens(tokens) {
    if (!Array.isArray(tokens) || tokens.length === 0) return NaN;
    var norm = tokens.map(normalizeOp);
    var pos = 0;

    function peek() { return pos < norm.length ? norm[pos] : null; }
    function next() { return pos < norm.length ? norm[pos++] : null; }

    function parseExpr() {
      var val = parseTerm();
      if (!isFinite(val)) return NaN;
      while (peek() === '+' || peek() === '-') {
        var op = next();
        var rhs = parseTerm();
        if (!isFinite(rhs)) return NaN;
        val = op === '+' ? (val + rhs) : (val - rhs);
      }
      return val;
    }

    function parseTerm() {
      var val = parsePrimary();
      if (!isFinite(val)) return NaN;
      while (peek() === '*' || peek() === '/') {
        var op = next();
        var rhs = parsePrimary();
        if (!isFinite(rhs)) return NaN;
        if (op === '*') {
          val *= rhs;
        } else {
          if (Math.abs(rhs) < 1e-12) return NaN;
          val /= rhs;
        }
      }
      return val;
    }

    function parsePrimary() {
      var tok = peek();
      if (tok === null) return NaN;
      if (tok === '(') {
        next();
        var inner = parseExpr();
        if (next() !== ')') return NaN;
        return inner;
      }
      if (/^-?\d+(?:\.\d+)?$/.test(tok)) {
        next();
        return Number(tok);
      }
      return NaN;
    }

    var result = parseExpr();
    if (pos !== norm.length || !isFinite(result)) return NaN;
    return result;
  }

  function mergeConfig(custom) {
    var base = root.GAME_CONFIG || {};
    var out = {
      SLUG: 'puzzle-board',
      TITLE: 'กระดานพัซเซิลพิชิตโจทย์',
      SUBTITLE: 'เรียงลำดับ สร้างสมการ และจับคู่แผ่นคำให้ถูกต้อง พร้อมปุ่มย้อนกลับ 1 ขั้น!',
      PUZZLE_TYPE: 'all',
      DURATION_SEC: 90,
      LIVES: 4,
      POINTS_PER_CORRECT: 25,
      POINTS_PER_PAIR: 15,
      FEVER_THRESHOLD: 4,
      MAX_RETRIES: 2,
      EXPLAIN_MS: 2600,
      BGM_PRESET: 'playful',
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
    return out;
  }

  function normalizeItems(rawData) {
    var list = rawData && Array.isArray(rawData.items) ? rawData.items : [];
    return list.map(function (it, idx) {
      var pType = it.puzzleType === 'equation-tile' || it.puzzleType === 'match-combine'
        ? it.puzzleType
        : 'sequence-order';
      return {
        id: it.id != null ? String(it.id) : 'pb-' + idx,
        puzzleType: pType,
        prompt: it.prompt != null ? String(it.prompt) : '?',
        tiles: Array.isArray(it.tiles) ? it.tiles.map(String) : [],
        answer: Array.isArray(it.answer) ? it.answer.map(String) : [],
        pairs: Array.isArray(it.pairs)
          ? it.pairs.map(function (p, pi) {
              return {
                id: p.id != null ? String(p.id) : 'pair-' + pi,
                left: p.left != null ? String(p.left) : '',
                right: p.right != null ? String(p.right) : '',
              };
            })
          : [],
        target: it.target != null ? Number(it.target) : null,
        minTokens: it.minTokens != null ? Number(it.minTokens) : 3,
        maxSlots: it.maxSlots != null ? Number(it.maxSlots) : (Array.isArray(it.answer) && it.answer.length ? it.answer.length : 5),
        difficulty: Number(it.difficulty) || 1,
        explain: it.explain != null ? String(it.explain) : (it.hint != null ? String(it.hint) : ''),
      };
    });
  }

  function buildBoardTiles(item, rng) {
    if (!item) return [];
    var raw = [];
    var i;
    if (item.puzzleType === 'match-combine') {
      for (i = 0; i < item.pairs.length; i++) {
        var pair = item.pairs[i];
        raw.push({ id: pair.id + ':L', label: pair.left, pairId: pair.id, side: 'left', isOp: false });
        raw.push({ id: pair.id + ':R', label: pair.right, pairId: pair.id, side: 'right', isOp: false });
      }
      return shuffleWithRng(raw, rng);
    }
    var source = item.tiles.length ? item.tiles : item.answer;
    for (i = 0; i < source.length; i++) {
      var lbl = String(source[i]);
      raw.push({ id: item.id + '-t' + i, label: lbl, pairId: null, side: null, isOp: Boolean(OP_SET[lbl]) });
    }
    return shuffleWithRng(raw, rng);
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
    var allItems = normalizeItems(data);
    var doc = root.document;
    var J = root.KampaiJuice || null;
    var K = root.KAMPAI || null;

    var fxCanvas = doc.getElementById('fxCanvas');
    var fxCtx = null;
    try {
      fxCtx = fxCanvas && typeof fxCanvas.getContext === 'function' ? fxCanvas.getContext('2d') : null;
    } catch (e) { fxCtx = null; }
    var particlePool = (J && typeof J.createParticlePool === 'function') ? J.createParticlePool(140) : null;

    var shellEl = doc.getElementById('gameShell');
    var hud = doc.getElementById('hud');
    var boardArea = doc.getElementById('boardArea');
    var promptCard = doc.getElementById('promptCard');
    var modeTag = doc.getElementById('modeTag');
    var qPromptEl = doc.getElementById('qPrompt');
    var targetBadge = doc.getElementById('targetBadge');
    var explainBanner = doc.getElementById('explainBanner');
    var traySection = doc.getElementById('traySection');
    var trayLabel = doc.getElementById('trayLabel');
    var answerTray = doc.getElementById('answerTray');
    var bankLabel = doc.getElementById('bankLabel');
    var tileBank = doc.getElementById('tileBank');
    var btnUndo = doc.getElementById('btnUndo');
    var btnClear = doc.getElementById('btnClear');
    var btnCheck = doc.getElementById('btnCheck');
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
      playing: false,
      paused: false,
      ended: false,
      destroyed: false,
      filter: cfg.PUZZLE_TYPE || 'all',
      score: 0,
      lives: cfg.LIVES,
      timeLeft: cfg.DURATION_SEC,
      step: 1,
      totalItems: allItems.length,
      act: 1,
      streak: 0,
      maxStreak: 0,
      correct: 0,
      wrong: 0,
      masteryPct: 0,
      fever: false,
      lastExplain: '',
      currentItem: null,
      tiles: [],
      placedIds: [],
      selectedTileId: null,
      matchedPairIds: [],
      wrongFlashIds: [],
      undoStack: [],
      masteryLoop: null,
      rng: Math.random,
    };

    var timerId = null;
    var explainTimer = null;
    var flashTimer = null;
    var fxRafId = 0;
    var fxLastTs = 0;
    var vs = null;
    var cleanupFns = [];
    var puzzleVersion = 0;
    var renderedPuzzleKey = null;
    var tileBtnMap = {};
    var slotBtns = [];
    var lastMatchedPairIds = [];

    function on(target, ev, fn, opts) {
      if (!target || typeof target.addEventListener !== 'function') return;
      target.addEventListener(ev, fn, opts);
      cleanupFns.push(function () { target.removeEventListener(ev, fn, opts); });
    }

    function resolveRng(explicitRng) {
      if (typeof explicitRng === 'function') return explicitRng;
      var seedVal = cfg.seed != null ? cfg.seed : cfg.SEED;
      if (seedVal != null && isFinite(Number(seedVal))) {
        return mulberry32(Number(seedVal));
      }
      return Math.random;
    }

    function filteredItems() {
      if (!state.filter || state.filter === 'all') return allItems;
      var subset = allItems.filter(function (it) { return it.puzzleType === state.filter; });
      return subset.length > 0 ? subset : allItems;
    }

    function resizeFxCanvas() {
      if (!fxCanvas || !fxCtx) return;
      var w = root.innerWidth || 1280;
      var h = root.innerHeight || 720;
      if (fxCanvas.width !== w || fxCanvas.height !== h) {
        fxCanvas.width = w;
        fxCanvas.height = h;
      }
    }

    function stopFxLoop() {
      if (fxRafId && typeof root.cancelAnimationFrame === 'function') {
        root.cancelAnimationFrame(fxRafId);
      }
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
      var y = (root.innerHeight || 480) * 0.42;
      if (el && typeof el.getBoundingClientRect === 'function') {
        var r = el.getBoundingClientRect();
        if (r.width > 0 || r.height > 0) {
          x = r.left + r.width / 2;
          y = r.top + r.height / 2;
        }
      }
      resizeFxCanvas();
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

    function clearFlash() {
      if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
      state.wrongFlashIds = [];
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

    function pushUndo(extra) {
      var snap = {
        placedIds: state.placedIds.slice(),
        selectedTileId: state.selectedTileId,
        matchedPairIds: state.matchedPairIds.slice(),
        scoreDelta: (extra && extra.scoreDelta) ? extra.scoreDelta : 0,
      };
      state.undoStack.push(snap);
      if (state.undoStack.length > 24) state.undoStack.shift();
      updateActionButtons();
    }

    function updateActionButtons() {
      var isMatch = state.currentItem && state.currentItem.puzzleType === 'match-combine';
      if (btnUndo) btnUndo.disabled = !state.playing || state.ended || state.undoStack.length === 0;
      if (btnClear) {
        btnClear.hidden = Boolean(isMatch);
        btnClear.disabled = !state.playing || state.ended || state.placedIds.length === 0;
      }
      if (btnCheck) {
        btnCheck.hidden = Boolean(isMatch);
        btnCheck.disabled = !state.playing || state.ended || state.placedIds.length === 0;
      }
    }

    function updateHud() {
      if (scoreEl) scoreEl.textContent = String(Math.round(state.score));
      if (stepEl) stepEl.textContent = String(Math.min(state.step, Math.max(1, state.totalItems)));
      if (totalEl) totalEl.textContent = String(Math.max(1, state.totalItems));
      if (timeEl) timeEl.textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
      if (lifeEl) lifeEl.textContent = String(Math.max(0, state.lives));
      if (streakPill && streakEl) {
        streakEl.textContent = String(state.streak);
        streakPill.hidden = state.streak < 2;
        streakPill.classList.toggle('fever', state.fever);
      }
      if (promptCard) promptCard.classList.toggle('fever', state.fever);
      updateActionButtons();
    }

    function findTile(tileId) {
      for (var i = 0; i < state.tiles.length; i++) {
        if (state.tiles[i].id === tileId) return state.tiles[i];
      }
      return null;
    }

    function getMaxSlots(item) {
      if (!item) return 0;
      if (item.puzzleType === 'sequence-order') return item.answer.length || item.tiles.length;
      if (item.puzzleType === 'equation-tile') return Math.max(1, item.maxSlots || 5);
      return 0;
    }

    function renderBoard() {
      var item = state.currentItem;
      if (!item) {
        clearChildren(answerTray);
        clearChildren(tileBank);
        renderedPuzzleKey = null;
        tileBtnMap = {};
        slotBtns = [];
        lastMatchedPairIds = [];
        return;
      }

      var currentKey = puzzleVersion + ':' + item.id;
      var isFreshBoard = renderedPuzzleKey !== currentKey;
      var isMatch = item.puzzleType === 'match-combine';

      if (modeTag) {
        modeTag.textContent = (state.fever ? '🔥 FEVER ×2 • ' : '') + (MODE_LABELS[item.puzzleType] || MODE_LABELS['sequence-order']);
        modeTag.className = 'mode-tag type-' + item.puzzleType;
      }
      if (qPromptEl) qPromptEl.textContent = item.prompt;

      if (targetBadge) {
        if (item.puzzleType === 'equation-tile' && item.target != null) {
          var liveTokens = state.placedIds.map(function (id) {
            var t = findTile(id);
            return t ? t.label : '';
          });
          var liveVal = liveTokens.length ? evaluateEquationTokens(liveTokens) : NaN;
          var liveStr = isFinite(liveVal) ? (' • ค่าปัจจุบัน: ' + (Math.round(liveVal * 100) / 100)) : '';
          targetBadge.textContent = 'เป้าหมาย = ' + item.target + liveStr;
          targetBadge.hidden = false;
        } else if (isMatch) {
          targetBadge.textContent = 'จับคู่แล้ว ' + state.matchedPairIds.length + '/' + item.pairs.length + ' คู่';
          targetBadge.hidden = false;
        } else {
          targetBadge.textContent = '';
          targetBadge.hidden = true;
        }
      }

      // Tray (hidden in match-combine) — build slots once per puzzle, update in place on interactions
      if (traySection) traySection.hidden = isMatch;
      if (!isMatch && answerTray) {
        if (trayLabel) {
          trayLabel.textContent = item.puzzleType === 'equation-tile'
            ? 'เรียงตัวเลขและเครื่องหมาย (แตะเพื่อนำออก)'
            : 'ช่องคำตอบตามลำดับ (แตะเพื่อนำออก)';
        }
        var slotCount = getMaxSlots(item);
        if (isFreshBoard || slotBtns.length !== slotCount) {
          clearChildren(answerTray);
          slotBtns = [];
          for (var sb = 0; sb < slotCount; sb++) {
            var newSlot = doc.createElement('button');
            newSlot.type = 'button';
            newSlot.dataset.slotIndex = String(sb);
            (function (slotIndex) {
              newSlot.addEventListener('click', function () { removeSlot(slotIndex); });
            })(sb);
            answerTray.appendChild(newSlot);
            slotBtns.push(newSlot);
          }
        }
        for (var s = 0; s < slotBtns.length; s++) {
          var placedId = state.placedIds[s] || null;
          var placedTile = placedId ? findTile(placedId) : null;
          var slotBtn = slotBtns[s];
          slotBtn.className = 'slot-btn' + (placedTile ? ' filled' : '');
          slotBtn.textContent = placedTile ? placedTile.label : String(s + 1);
          slotBtn.disabled = !placedTile || !state.playing || state.ended;
          slotBtn.setAttribute('aria-label', placedTile ? ('นำ ' + placedTile.label + ' ออกจากช่องที่ ' + (s + 1)) : ('ช่องที่ ' + (s + 1) + ' ว่าง'));
        }
      }

      // Tile Bank — build nodes once per puzzle to preserve DOM identity, keyboard focus, and animations
      if (bankLabel) {
        bankLabel.textContent = isMatch
          ? 'แตะ 2 แผ่นที่คู่กันเพื่อรวมและเคลียร์กระดาน'
          : 'แตะแผ่นคำด้านล่างเพื่อวางลงช่องคำตอบ';
      }
      if (tileBank) {
        tileBank.className = 'tile-bank' + (isMatch ? ' match-grid' : '');
        if (isFreshBoard) {
          clearChildren(tileBank);
          tileBtnMap = {};
          lastMatchedPairIds = [];
          for (var b = 0; b < state.tiles.length; b++) {
            var newTile = state.tiles[b];
            var newBtn = doc.createElement('button');
            newBtn.type = 'button';
            newBtn.className = 'tile-btn';
            newBtn.textContent = newTile.label;
            newBtn.dataset.tileId = newTile.id;
            newBtn.setAttribute('aria-label', 'แผ่น ' + newTile.label);
            (function (tid, elBtn) {
              elBtn.addEventListener('click', function () { selectTile(tid, elBtn); });
            })(newTile.id, newBtn);
            tileBank.appendChild(newBtn);
            tileBtnMap[newTile.id] = newBtn;
          }
          renderedPuzzleKey = currentKey;
        }
        for (var i = 0; i < state.tiles.length; i++) {
          var tile = state.tiles[i];
          var btn = tileBtnMap[tile.id];
          if (!btn) continue;
          var isPlaced = state.placedIds.indexOf(tile.id) !== -1;
          var isMatched = Boolean(tile.pairId && state.matchedPairIds.indexOf(tile.pairId) !== -1);
          var isJustMatched = isMatched && lastMatchedPairIds.indexOf(tile.pairId) === -1;
          var isSelected = state.selectedTileId === tile.id;
          var isWrongFlash = state.wrongFlashIds.indexOf(tile.id) !== -1;

          btn.classList.toggle('is-op', Boolean(tile.isOp));
          btn.classList.toggle('side-left', tile.side === 'left');
          btn.classList.toggle('side-right', tile.side === 'right');
          btn.classList.toggle('fresh-in', isFreshBoard);
          btn.classList.toggle('placed', isPlaced);
          btn.classList.toggle('matched', isMatched);
          btn.classList.toggle('just-matched', isJustMatched);
          btn.classList.toggle('selected', isSelected);
          btn.classList.toggle('wrong-flash', isWrongFlash);
          btn.disabled = isPlaced || isMatched || !state.playing || state.ended;
          btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        }
        lastMatchedPairIds = state.matchedPairIds.slice();
      }

      updateHud();
    }

    function recordMastery(item, isCorrect) {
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
      return mInfo;
    }

    function handleWrongAttempt(item, explanation, targetEl) {
      state.wrong += 1;
      state.lives -= 1;
      var mInfo = recordMastery(item, false);
      var explainText = mInfo.explanation || explanation || item.explain || 'ลองตรวจสอบคำตอบอีกครั้งนะ';
      state.lastExplain = explainText;
      showExplain(explainText);
      soundCall('wrong');
      if (J && typeof J.shakeElement === 'function') J.shakeElement(targetEl || promptCard, 0.55);
      spawnFx(targetEl || promptCard, 'small', '#fb7185', 'ลองอีกนิด!');
      updateBgmByState();
      if (state.lives <= 0) {
        state.lives = 0;
        updateHud();
        finishGame(false, true);
        return { correct: false, reQueued: Boolean(mInfo.reQueued), explanation: explainText, gameOver: true };
      }
      updateHud();
      return { correct: false, reQueued: Boolean(mInfo.reQueued), explanation: explainText, gameOver: false };
    }

    function handlePuzzleCleared(item, sourceEl) {
      var prevAct = state.act;
      var mInfo = recordMastery(item, true);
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

      updateBgmByState();
      var hasNext = pullNextItem();
      if (!hasNext) finishGame(false);
      return {
        correct: true,
        streak: state.streak,
        fever: state.fever,
        reQueued: false,
        explanation: '',
      };
    }

    function selectTile(tileId, elBtn) {
      if (!state.playing || state.ended || !state.currentItem) return { ok: false };
      var item = state.currentItem;
      var tile = findTile(tileId);
      if (!tile) return { ok: false };

      if (item.puzzleType === 'match-combine') {
        if (tile.pairId && state.matchedPairIds.indexOf(tile.pairId) !== -1) return { ok: false };

        if (!state.selectedTileId) {
          pushUndo({ scoreDelta: 0 });
          state.selectedTileId = tile.id;
          soundCall('click');
          if (J && typeof J.popElement === 'function' && elBtn) J.popElement(elBtn, { sx: 1.12, sy: 0.92, durMs: 160 });
          renderBoard();
          return { ok: true, selected: tile.id };
        }

        if (state.selectedTileId === tile.id) {
          pushUndo({ scoreDelta: 0 });
          state.selectedTileId = null;
          soundCall('click');
          renderBoard();
          return { ok: true, selected: null };
        }

        var first = findTile(state.selectedTileId);
        state.selectedTileId = null;
        if (first && first.pairId === tile.pairId && first.id !== tile.id) {
          var mult = state.fever ? 2 : 1;
          var pairDelta = Math.round((cfg.POINTS_PER_PAIR || 15) * mult);
          pushUndo({ scoreDelta: pairDelta });
          state.matchedPairIds.push(tile.pairId);
          state.score += pairDelta;
          clearExplain();
          soundCall('correct');
          spawnFx(elBtn || promptCard, 'small', '#4ade80', '+' + pairDelta);
          if (vs && typeof vs.report === 'function') vs.report(Math.round(state.score), { correct: state.correct });

          if (state.matchedPairIds.length >= item.pairs.length) {
            return handlePuzzleCleared(item, elBtn);
          }
          renderBoard();
          return { correct: true, matchedPairId: tile.pairId, reQueued: false };
        }

        // Wrong pair attempt
        var wrongRes = handleWrongAttempt(item, item.explain || ('คู่ไม่ตรงกัน ลองดู ' + (first ? first.label : '') + ' อีกครั้ง'), elBtn);
        if (wrongRes.gameOver) return wrongRes;
        clearFlash();
        state.wrongFlashIds = first ? [first.id, tile.id] : [tile.id];
        renderBoard();
        flashTimer = setTimeout(function () {
          state.wrongFlashIds = [];
          flashTimer = null;
          if (state.playing && !state.ended) renderBoard();
        }, 380);
        return wrongRes;
      }

      // sequence-order & equation-tile
      if (state.placedIds.indexOf(tile.id) !== -1) return { ok: false };
      var maxSlots = getMaxSlots(item);
      if (state.placedIds.length >= maxSlots) return { ok: false };

      pushUndo({ scoreDelta: 0 });
      state.placedIds.push(tile.id);
      soundCall('click');
      if (J && typeof J.popElement === 'function' && elBtn) J.popElement(elBtn, { sx: 1.12, sy: 0.9, durMs: 160 });
      renderBoard();
      return { ok: true, placedIds: state.placedIds.slice() };
    }

    function removeSlot(slotIndex) {
      if (!state.playing || state.ended) return false;
      if (slotIndex < 0 || slotIndex >= state.placedIds.length) return false;
      pushUndo({ scoreDelta: 0 });
      state.placedIds.splice(slotIndex, 1);
      soundCall('click');
      renderBoard();
      return true;
    }

    function clearSelection() {
      if (!state.playing || state.ended) return false;
      if (!state.placedIds.length && !state.selectedTileId) return false;
      pushUndo({ scoreDelta: 0 });
      state.placedIds = [];
      state.selectedTileId = null;
      soundCall('click');
      renderBoard();
      return true;
    }

    function undo() {
      if (!state.playing || state.ended || state.undoStack.length === 0) return false;
      var snap = state.undoStack.pop();
      state.placedIds = snap.placedIds.slice();
      state.selectedTileId = snap.selectedTileId;
      state.matchedPairIds = snap.matchedPairIds.slice();
      if (snap.scoreDelta) {
        state.score = Math.max(0, state.score - snap.scoreDelta);
        if (vs && typeof vs.report === 'function') vs.report(Math.round(state.score), { correct: state.correct });
      }
      soundCall('click');
      if (J && typeof J.popElement === 'function' && btnUndo) J.popElement(btnUndo, { sx: 1.1, sy: 0.92, durMs: 140 });
      renderBoard();
      return true;
    }

    function submitPuzzle() {
      if (!state.playing || state.ended || !state.currentItem) {
        return { correct: false, reQueued: false, explanation: '' };
      }
      var item = state.currentItem;
      if (item.puzzleType === 'match-combine') {
        return { correct: state.matchedPairIds.length >= item.pairs.length, reQueued: false, explanation: '' };
      }

      var chosen = state.placedIds.map(function (id) {
        var t = findTile(id);
        return t ? t.label : '';
      });

      var isCorrect = false;
      if (item.puzzleType === 'equation-tile') {
        var minTok = item.minTokens || 3;
        var val = chosen.length >= minTok ? evaluateEquationTokens(chosen) : NaN;
        if (isFinite(val) && item.target != null && Math.abs(val - item.target) < 1e-6) {
          isCorrect = true;
        }
      } else {
        if (chosen.length === item.answer.length) {
          isCorrect = true;
          for (var i = 0; i < item.answer.length; i++) {
            if (chosen[i] !== item.answer[i]) { isCorrect = false; break; }
          }
        }
      }

      if (isCorrect) {
        return handlePuzzleCleared(item, btnCheck || promptCard);
      }

      var res = handleWrongAttempt(item, item.explain, answerTray || promptCard);
      if (res.gameOver) return res;
      var hasNext = pullNextItem();
      if (!hasNext) finishGame(false);
      return res;
    }

    function pullNextItem() {
      clearFlash();
      if (state.masteryLoop) {
        state.currentItem = state.masteryLoop.next();
      } else {
        var list = filteredItems();
        var idx = state.correct + state.wrong;
        state.currentItem = idx < list.length ? list[idx] : null;
      }
      state.placedIds = [];
      state.selectedTileId = null;
      state.matchedPairIds = [];
      state.undoStack = [];
      if (!state.currentItem) {
        state.tiles = [];
        renderBoard();
        return false;
      }
      state.act = state.currentItem.act || state.act || 1;
      state.step = Math.max(1, state.correct + 1);
      puzzleVersion += 1;
      state.tiles = buildBoardTiles(state.currentItem, state.rng);
      updateBgmByState();
      renderBoard();
      return true;
    }

    function hideGameplayUI() {
      if (hud) hud.hidden = true;
      if (boardArea) boardArea.hidden = true;
    }

    function showSoloResult(finalScore, details, keepExplain) {
      if (finalScoreEl) finalScoreEl.textContent = String(finalScore);
      if (resultSlot) {
        var summary =
          'ผ่าน ' + details.correct + ' กระดาน • พลาด ' + details.wrong +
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
      clearFlash();
      soundCall('bgmStop');
      if (!keepExplain) clearExplain();
      hideGameplayUI();
      if (fromVersusEnd) return;

      var finalScore = Math.round(state.score);
      var details = {
        mode: 'normal',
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

    function startGame(rngArg) {
      if (state.destroyed) return;
      if (root.KAMPAI && typeof root.KAMPAI.beginRound === 'function') root.KAMPAI.beginRound();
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
      state.placedIds = [];
      state.selectedTileId = null;
      state.matchedPairIds = [];
      state.undoStack = [];
      clearExplain();
      clearFlash();
      if (particlePool) particlePool.clear();
      if (J && typeof J.reset === 'function') J.reset();

      var activeItems = filteredItems();
      state.totalItems = activeItems.length;

      if (root.KampaiEngines && typeof root.KampaiEngines.createMasteryLoop === 'function') {
        state.masteryLoop = root.KampaiEngines.createMasteryLoop({
          items: activeItems,
          rng: state.rng,
          roundSize: activeItems.length,
          maxRetries: cfg.MAX_RETRIES,
          feverThreshold: cfg.FEVER_THRESHOLD,
        });
      } else {
        state.masteryLoop = null;
      }

      if (startModal) startModal.classList.add('off');
      if (endModal) endModal.classList.add('off');
      if (hud) hud.hidden = false;
      if (boardArea) boardArea.hidden = false;

      if (K && K.sound) {
        if (typeof K.sound.mountToggles === 'function') K.sound.mountToggles();
        if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(cfg.BGM_PRESET);
        if (typeof K.sound.bgmStart === 'function') K.sound.bgmStart(cfg.BGM_PRESET);
      }

      if (!pullNextItem()) {
        finishGame(false);
        return;
      }
      startTimer();
    }

    function setPuzzleTypeFilter(filter) {
      state.filter = filter || 'all';
      var chips = doc.querySelectorAll('[data-puzzle-filter]');
      for (var i = 0; i < chips.length; i++) {
        var chip = chips[i];
        var match = chip.getAttribute('data-puzzle-filter') === state.filter;
        chip.classList.toggle('active', match);
        chip.setAttribute('aria-pressed', match ? 'true' : 'false');
      }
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

      on(btnUndo, 'click', function () { undo(); });
      on(btnClear, 'click', function () { clearSelection(); });
      on(btnCheck, 'click', function () { submitPuzzle(); });

      var chips = doc.querySelectorAll('[data-puzzle-filter]');
      for (var i = 0; i < chips.length; i++) {
        (function (chip) {
          on(chip, 'click', function () {
            soundCall('click');
            setPuzzleTypeFilter(chip.getAttribute('data-puzzle-filter'));
          });
        })(chips[i]);
      }

      on(root, 'resize', resizeFxCanvas);
      on(doc, 'visibilitychange', function () {
        state.paused = Boolean(doc.hidden);
      });
      on(doc, 'keydown', function (ev) {
        if (!state.playing || state.ended) return;
        var target = ev.target;
        var tag = target && target.tagName ? target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        var isInteractive = tag === 'button' || tag === 'a'
          || (target && typeof target.getAttribute === 'function' && target.getAttribute('role') === 'button')
          || (target && typeof target.closest === 'function' && Boolean(target.closest('button, a, [role="button"], input, textarea, select')));
        var key = ev.key || '';
        if (((ev.ctrlKey || ev.metaKey) && key.toLowerCase() === 'z') || key === 'Backspace') {
          if (state.undoStack.length > 0) {
            ev.preventDefault();
            undo();
          }
        } else if (key === 'Enter' && !isInteractive && state.currentItem && state.currentItem.puzzleType !== 'match-combine') {
          if (state.placedIds.length > 0) {
            ev.preventDefault();
            submitPuzzle();
          }
        }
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
      clearExplain();
      clearFlash();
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
      if (shellEl && shellEl.classList) shellEl.classList.remove('fever');
      if (activeInstance === api) activeInstance = null;
    }

    var api = {
      start: startGame,
      restart: startGame,
      finish: finishGame,
      destroy: destroy,
      undo: undo,
      selectTile: selectTile,
      removeSlot: removeSlot,
      clearSelection: clearSelection,
      submitPuzzle: submitPuzzle,
      setPuzzleTypeFilter: setPuzzleTypeFilter,
      getUndoDepth: function () { return state.undoStack.length; },
      getState: function () {
        return {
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
          filter: state.filter,
          masteryPct: state.masteryPct,
          currentItem: state.currentItem,
          tiles: state.tiles.slice(),
          placedIds: state.placedIds.slice(),
          selectedTileId: state.selectedTileId,
          matchedPairIds: state.matchedPairIds.slice(),
        };
      },
    };

    activeInstance = api;
    wireUi();
    setPuzzleTypeFilter(state.filter);
    resizeFxCanvas();
    return api;
  }

  root.KampaiEngines.PuzzleBoard = {
    mount: mount,
    evaluateEquationTokens: evaluateEquationTokens,
  };

  function autoMount() {
    if (root.__KAMPAI_SUPPRESS_AUTO_MOUNT__) return;
    if (root.GAME_CONFIG && root.GAME_DATA && root.document && root.document.getElementById('gameShell')) {
      mount(root.GAME_CONFIG, root.GAME_DATA);
    }
  }

  if (root.document && root.document.readyState === 'loading') {
    root.document.addEventListener('DOMContentLoaded', autoMount);
  } else {
    autoMount();
  }
})(typeof window !== 'undefined' ? window : globalThis);
