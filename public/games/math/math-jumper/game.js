/* game.js — Math Jumper Phaser 3 Vertical Island Platformer (IIFE) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG || {};
  var DATA = window.GAME_DATA || {};
  var K = window.KAMPAI;
  var J = window.KampaiJuice;
  var KP = window.KampaiPhaser || null;

  var WORLD_W = CFG.WIDTH || 1280;
  var WORLD_H = CFG.HEIGHT || 720;
  var PLAY_LEFT = 190;
  var PLAY_RIGHT = 1090;
  var PLAY_W = PLAY_RIGHT - PLAY_LEFT;
  var COYOTE_SEC = CFG.COYOTE_TIME_SEC || 0.1;
  var BUFFER_SEC = CFG.JUMP_BUFFER_SEC || 0.1;

  if (window.KAMPAI && typeof window.KAMPAI.setSlug === 'function') window.KAMPAI.setSlug(CFG.SLUG || 'math-jumper');

  function $(id) { return document.getElementById(id); }

  function soundCall(name, arg) {
    try {
      if (K && K.sound && typeof K.sound[name] === 'function') K.sound[name](arg);
    } catch (_) { /* audio never blocks gameplay */ }
  }

  function juiceFeedback(tier, opts) {
    try {
      if (J && typeof J.feedback === 'function') J.feedback(tier, opts);
    } catch (_) {}
  }

  // State
  var state = {
    started: false,
    ended: false,
    paused: false,
    mode: 'solo', // solo | versus | online
    grade: 'p34',
    mathMode: 'mul',
    isEquationMode: false,
    difficulty: 'easy',
    score: 0,
    heightScore: 0,
    combo: 0,
    maxCombo: 0,
    correctAnswers: 0,
    wrongAnswers: 0,
    itemsCollected: 0,
    act: 1,
    fever: false,
    timeLeft: CFG.DURATION_SEC || 90,
    rng: Math.random,
    masteryLoop: null,
    currentProblem: null,
    problemStartMs: 0,
    hintActive: false,
    wrongQuestions: [],
    shield: false,
    charSheetImg: null,
    charSheetCfg: null,
    player: {
      x: WORLD_W / 2,
      y: WORLD_H - 160,
      vx: 0,
      vy: 0,
      w: 44,
      h: 58,
      facingRight: true,
      isGliding: false,
      coyoteTimer: 0,
      bufferTimer: 0,
      graceBounceUsed: false,
      animTime: 0,
    },
    platforms: [],
    items: [],
    crumbling: [],
    nextRowId: 1,
    nextPlatformId: 1,
    keys: { left: false, right: false, jump: false, jumpJustPressed: false },
    timerId: null,
    explainTimerId: null,
    roundStartTs: 0,
  };

  var phaserGame = null;
  var activeScene = null;
  var juiceHandle = null;
  var springScale = (J && typeof J.createSpringScale === 'function')
    ? J.createSpringScale({ stiffness: 260, damping: 14 })
    : { trigger: function () {}, update: function () { return { sx: 1, sy: 1 }; }, reset: function () {} };
  var vs = null;

  function preset() {
    var all = CFG.DIFFICULTY_PRESETS || {};
    return all[state.difficulty] || all.easy || { gravity: 780, jumpVy: -680, boostVy: -1020, glideVy: 155, decisionSec: 6.2 };
  }

  function maxChoicesForViewport() {
    return (window.innerWidth || 1280) <= 520 ? 2 : 3;
  }

  function rand() {
    return state.rng();
  }

  // Safe DOM helpers
  function showToast(msg) {
    var layer = $('toastLayer');
    if (!layer) return;
    var node = document.createElement('div');
    node.className = 'toast-msg';
    node.textContent = String(msg);
    layer.appendChild(node);
    setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 2500);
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
      var nm = document.createElement('span');
      nm.textContent = (medals[idx] || String(idx + 1) + '.') + ' ' + String(r.displayName || r.display_name || 'นักเรียน');
      var pts = document.createElement('strong');
      pts.textContent = Number(r.personalBest != null ? r.personalBest : (r.score || 0)).toLocaleString();
      li.appendChild(nm);
      li.appendChild(pts);
      ul.appendChild(li);
    });
  }

  function renderReviewList() {
    var wrap = $('reviewWrap');
    var ul = $('reviewList');
    if (!wrap || !ul) return;
    ul.textContent = '';
    if (!state.wrongQuestions.length) {
      wrap.hidden = true;
      return;
    }
    var seen = {};
    var unique = [];
    state.wrongQuestions.forEach(function (q) {
      if (!seen[q.displayStr]) { seen[q.displayStr] = true; unique.push(q); }
    });
    unique.slice(0, 5).forEach(function (q) {
      var li = document.createElement('li');
      li.textContent = q.explain || (q.displayStr + ' → ' + q.Target);
      ul.appendChild(li);
    });
    wrap.hidden = false;
  }

  function clearTimers() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    if (state.explainTimerId) { clearTimeout(state.explainTimerId); state.explainTimerId = null; }
  }

  function hideExplain() {
    if (state.explainTimerId) { clearTimeout(state.explainTimerId); state.explainTimerId = null; }
    var el = $('explainBanner');
    if (el) { el.textContent = ''; el.classList.remove('on'); }
  }

  function showExplain(text) {
    var el = $('explainBanner');
    if (!el) return;
    hideExplain();
    var clean = String(text || '').trim();
    if (!clean) return;
    el.textContent = '💡 ' + clean;
    el.classList.add('on');
    state.explainTimerId = setTimeout(function () {
      el.classList.remove('on');
      state.explainTimerId = null;
    }, Math.max(1900, CFG.EXPLAIN_MS || 2200));
  }

  function computeAct() {
    if (state.heightScore >= 1100 || state.correctAnswers >= 16) return 3;
    if (state.heightScore >= 450 || state.correctAnswers >= 7) return 2;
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
    var sc = $('score-display');
    var ht = $('height-display');
    var ac = $('act-display');
    var cb = $('combo-badge');
    var sh = $('shield-badge');
    var tm = $('time-display');
    var tp = $('time-pill');
    if (sc) sc.textContent = String(Math.round(state.score));
    if (ht) ht.textContent = String(Math.floor(state.heightScore));
    if (ac) ac.textContent = String(state.act);
    if (cb) {
      cb.hidden = state.combo < 2;
      cb.textContent = (state.fever ? '🔥 FEVER ×' : '🔥 ×') + state.combo;
      cb.classList.toggle('fever', state.fever);
    }
    if (sh) sh.hidden = !state.shield;
    if (tm) tm.textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
    if (tp) tp.hidden = true; // KampaiVersus renders live .kv-hud timer in competitive modes
  }

  // ── Character Studio sprite loading (with procedural fallback) ──
  function loadHeroSprite() {
    if (!K || typeof K.loadCharacterSheets !== 'function') return;
    try {
      K.loadCharacterSheets().then(function (res) {
        if (res && res.primary) {
          state.charSheetImg = res.primary;
          state.charSheetCfg = K.character || null;
          if (activeScene && typeof activeScene.applyCharacterSheet === 'function') {
            activeScene.applyCharacterSheet(res.primary);
          }
        }
      }).catch(function () {});
    } catch (_) {}
  }

  // ── Mastery Loop & Questions ──
  function buildMasteryDeck() {
    var isCompetitive = state.mode === 'online' || state.mode === 'versus';
    // Always build 3-choice decks so RNG consumption & problem sequence match across phone and desktop!
    var items = (typeof DATA.generateQuestionSet === 'function')
      ? DATA.generateQuestionSet(CFG.DECK_SIZE || 36, {
          grade: state.grade,
          mode: state.mathMode,
          isEquationMode: state.isEquationMode,
          maxChoices: 3,
          rng: state.rng,
        })
      : [];
    if (window.KampaiEngines && typeof window.KampaiEngines.createMasteryLoop === 'function' && items.length) {
      state.masteryLoop = window.KampaiEngines.createMasteryLoop({
        items: items,
        rng: state.rng,
        roundSize: items.length,
        maxRetries: isCompetitive ? 0 : (CFG.MAX_RETRIES || 2),
        feverThreshold: CFG.FEVER_THRESHOLD || 4,
      });
    } else {
      state.masteryLoop = null;
    }
  }

  function nextQuestion() {
    var q = null;
    if (state.masteryLoop) {
      q = state.masteryLoop.next();
      if (!q) {
        buildMasteryDeck();
        q = state.masteryLoop ? state.masteryLoop.next() : null;
      }
    }
    if (!q && typeof DATA.generateProblem === 'function') {
      q = DATA.generateProblem({
        grade: state.grade,
        mode: state.mathMode,
        isEquationMode: state.isEquationMode,
        tier: state.act,
        maxChoices: 3,
        rng: state.rng,
      });
    }
    state.currentProblem = q;
    state.problemStartMs = performance.now();
    state.hintActive = false;
    state.player.graceBounceUsed = false;

    var probEl = $('math-problem');
    if (probEl && q) {
      probEl.textContent = q.displayStr;
      if (J && typeof J.popElement === 'function') J.popElement(probEl, { sx: 1.15, sy: 0.9, durMs: 220 });
    }

    // Refresh upcoming answer rows right above the player so correct answer is always reachable
    retuneUpcomingRows();
  }

  function retuneUpcomingRows() {
    if (!state.currentProblem) return;
    var target = state.currentProblem.Target;
    var choices = state.currentProblem.choices || [target];
    var distractors = choices.filter(function (c) { return c !== target; });
    var rows = {};
    state.platforms.forEach(function (p) {
      if (p.broken || p.y >= state.player.y + 10 || p.kind === 'spring' || p.kind === 'safe') return;
      var key = String(p.rowId != null ? p.rowId : Math.round(p.y / 60));
      if (!rows[key]) rows[key] = [];
      rows[key].push(p);
    });
    Object.keys(rows).forEach(function (k) {
      var list = rows[k];
      if (!list.length) return;
      list[0].kind = 'correct';
      list[0].value = target;
      for (var i = 1; i < list.length; i++) {
        list[i].kind = 'wrong';
        list[i].value = distractors[(i - 1) % Math.max(1, distractors.length)] != null
          ? distractors[(i - 1) % distractors.length]
          : target + i;
      }
    });
  }

  function choicesForViewport(problem) {
    var target = problem.Target;
    var allChoices = Array.isArray(problem.choices) && problem.choices.length ? problem.choices : [target];
    var maxCh = maxChoicesForViewport();
    if (allChoices.length <= maxCh) return allChoices.slice();
    // Deterministically keep exact Target + first distractor(s) with ZERO extra rng() calls
    var firstWrong = null;
    for (var i = 0; i < allChoices.length; i++) {
      if (allChoices[i] !== target) { firstWrong = allChoices[i]; break; }
    }
    return allChoices.filter(function (c) { return c === target || c === firstWrong; }).slice(0, maxCh);
  }

  // ── Platform Spawning ──
  function spawnRow(y) {
    if (!state.currentProblem) return;
    var choices = choicesForViewport(state.currentProblem);
    var count = choices.length;
    var slotW = PLAY_W / count;
    var platW = count === 2 ? 230 : 185;
    var orderedSlots = [];
    for (var s = 0; s < count; s++) orderedSlots.push(s);
    // Shuffle slot positions using active rng
    for (var sh = orderedSlots.length - 1; sh > 0; sh--) {
      var j = Math.floor(rand() * (sh + 1));
      var tmp = orderedSlots[sh];
      orderedSlots[sh] = orderedSlots[j];
      orderedSlots[j] = tmp;
    }

    var rowId = ++state.nextRowId;
    for (var i = 0; i < count; i++) {
      var slotIdx = orderedSlots[i];
      var val = choices[i];
      var isCorrect = val === state.currentProblem.Target;
      var jitter = (rand() - 0.5) * 44;
      var px = Math.max(PLAY_LEFT + 12, Math.min(PLAY_RIGHT - platW - 12, PLAY_LEFT + slotIdx * slotW + (slotW - platW) / 2 + jitter));
      state.platforms.push({
        id: state.nextPlatformId++,
        rowId: rowId,
        x: px,
        y: y,
        w: platW,
        h: 40,
        kind: isCorrect ? 'correct' : 'wrong',
        value: val,
        broken: false,
      });
    }

    // Occasional bonus spring pad on the side margin
    if (rand() < 0.22) {
      var sx = rand() < 0.5 ? (PLAY_LEFT + 28) : (PLAY_RIGHT - 108);
      state.platforms.push({
        id: state.nextPlatformId++,
        x: sx,
        y: y - 55,
        w: 80,
        h: 28,
        kind: 'spring',
        value: null,
        broken: false,
      });
    }

    // Occasional coin or shield pickup
    if (rand() < 0.36) {
      state.items.push({
        x: PLAY_LEFT + 90 + rand() * (PLAY_W - 180),
        y: y - 62,
        type: rand() < 0.35 ? 'shield' : 'coin',
        active: true,
        bob: rand() * Math.PI * 2,
      });
    }
  }

  function initWorldPlatforms() {
    state.platforms = [];
    state.items = [];
    state.crumbling = [];
    state.nextPlatformId = 1;
    // Wide safe starting cloud under hero
    state.platforms.push({
      id: 0,
      x: WORLD_W / 2 - 220,
      y: WORLD_H - 96,
      w: 440,
      h: 42,
      kind: 'safe',
      value: null,
      broken: false,
    });
    spawnRow(WORLD_H - 250);
    spawnRow(WORLD_H - 420);
    spawnRow(WORLD_H - 590);
    spawnRow(WORLD_H - 760);
  }

  // ── Round Lifecycle ──
  function startRound(modeName, opts) {
    var o = opts || {};
    clearTimers();
    hideExplain();
    if (J && typeof J.reset === 'function') J.reset();
    springScale.reset();

    state.mode = modeName || 'solo';
    state.rng = typeof o.rng === 'function' ? o.rng : Math.random;
    state.started = true;
    state.ended = false;
    state.paused = false;
    state.score = 0;
    state.heightScore = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.correctAnswers = 0;
    state.wrongAnswers = 0;
    state.itemsCollected = 0;
    state.act = 1;
    state.fever = false;
    state.timeLeft = CFG.DURATION_SEC || 90;
    state.wrongQuestions = [];
    state.shield = true; // Friendly starter shield for elementary confidence
    state.roundStartTs = Date.now();

    state.player.x = WORLD_W / 2;
    state.player.y = WORLD_H - 160;
    state.player.vx = 0;
    state.player.vy = preset().jumpVy * 0.65;
    state.player.facingRight = true;
    state.player.isGliding = false;
    state.player.coyoteTimer = COYOTE_SEC;
    state.player.bufferTimer = 0;
    state.player.graceBounceUsed = false;
    state.keys.left = false;
    state.keys.right = false;
    state.keys.jump = false;
    state.keys.jumpJustPressed = false;

    $('start-screen').classList.remove('on');
    $('game-over-screen').classList.remove('on');
    $('hud').hidden = false;
    $('touchControls').hidden = false;

    if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') window.KAMPAI.beginRound();
    try {
      if (K && K.sound) {
        if (typeof K.sound.unlock === 'function') K.sound.unlock();
        if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(CFG.BGM_PRESET || 'adventure');
        if (typeof K.sound.bgmStart === 'function') K.sound.bgmStart(CFG.BGM_PRESET || 'adventure');
      }
    } catch (_) {}
    updateBgmIntensity();
    updateHud();

    buildMasteryDeck();
    nextQuestion();
    initWorldPlatforms();
    if (activeScene && typeof activeScene.resetRound === 'function') activeScene.resetRound();
    loadHeroSprite();
  }

  function finishGame(fromVersusEnd) {
    if (state.ended) return;
    state.ended = true;
    state.started = false;
    clearTimers();
    hideExplain();
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) {}

    $('hud').hidden = true;
    $('touchControls').hidden = true;

    if (fromVersusEnd) return;

    var finalScore = Math.round(state.score);
    var finalHeight = Math.floor(state.heightScore);
    var details = {
      mode: state.mathMode + (state.isEquationMode ? '_eq' : ''),
      grade: state.grade,
      duration: Math.max(1, Math.floor((Date.now() - state.roundStartTs) / 1000)),
      height: finalHeight,
      difficulty: state.difficulty,
      correct: state.correctAnswers,
      wrongAnswers: state.wrongAnswers,
      itemsCollected: state.itemsCollected,
      maxCombo: state.maxCombo,
    };

    // Strict single-submit handoff — NEVER check stale vs.mode!
    if (vs && typeof vs.finish === 'function' && vs.finish(finalScore, details)) return;

    if (window.KAMPAI && typeof window.KAMPAI.submitScore === 'function') {
      window.KAMPAI.submitScore(finalScore, details);
    }

    $('final-score').textContent = String(finalScore);
    $('final-height').textContent = String(finalHeight);
    $('final-correct').textContent = String(state.correctAnswers);
    renderReviewList();
    renderLeaderboard('scoreListGameover', K && K.leaderboard);
    $('game-over-screen').classList.add('on');
    soundCall(finalScore > 0 ? 'victory' : 'gameOver');
  }

  function returnToMenu() {
    clearTimers();
    hideExplain();
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) {}
    state.ended = true;
    state.started = false;
    $('hud').hidden = true;
    $('touchControls').hidden = true;
    $('game-over-screen').classList.remove('on');
    $('start-screen').classList.add('on');
  }

  // ── Simulation Step (called inside Phaser update) ──
  function stepSimulation(dt) {
    if (!state.started || state.paused || state.ended) return;
    var p = state.player;
    var pr = preset();
    p.animTime += dt;

    // Gentle hint telegraph only AFTER decision window >= 5s has elapsed
    var decisionMs = (typeof DATA.getDecisionWindowSec === 'function'
      ? DATA.getDecisionWindowSec(state.difficulty, window.innerWidth || 1280)
      : 5.5) * 1000;
    if (!state.hintActive && performance.now() - state.problemStartMs >= decisionMs) {
      state.hintActive = true;
    }

    // Horizontal input (keyboard + touch buttons + KAMPAI.input)
    var ki = (K && K.input) || {};
    var moveLeft = state.keys.left || ki.left;
    var moveRight = state.keys.right || ki.right;
    var wantJump = state.keys.jump || ki.a || ki.up;
    var speed = 440;
    if (moveLeft && !moveRight) { p.vx = -speed; p.facingRight = false; }
    else if (moveRight && !moveLeft) { p.vx = speed; p.facingRight = true; }
    else p.vx *= Math.pow(0.002, dt);

    p.x += p.vx * dt;
    if (p.x < PLAY_LEFT - 20) p.x = PLAY_RIGHT + 16;
    if (p.x > PLAY_RIGHT + 20) p.x = PLAY_LEFT - 16;

    // Jump buffer (0.1s) & Coyote time (0.1s)
    if (state.keys.jumpJustPressed) {
      p.bufferTimer = BUFFER_SEC;
      state.keys.jumpJustPressed = false;
    } else if (p.bufferTimer > 0) {
      p.bufferTimer = Math.max(0, p.bufferTimer - dt);
    }

    if (p.coyoteTimer > 0) {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      if (p.bufferTimer > 0) {
        p.vy = pr.jumpVy * 1.06;
        p.coyoteTimer = 0;
        p.bufferTimer = 0;
        springScale.trigger(0.76, 1.28);
        soundCall('jump');
        if (activeScene) activeScene.burstDust(p.x, p.y + p.h / 2, 0xe0f2fe, 8);
      }
    }

    // Air glide holding Space / Jump while descending
    p.isGliding = wantJump && p.vy > 0;
    if (p.isGliding) {
      p.vy += pr.gravity * 0.24 * dt;
      if (p.vy > pr.glideVy) p.vy = pr.glideVy;
    } else {
      p.vy += pr.gravity * dt;
    }

    var prevBottom = p.y + p.h / 2;
    p.y += p.vy * dt;
    var nextBottom = p.y + p.h / 2;

    // Landing collision (descending only)
    if (p.vy > 0) {
      for (var i = 0; i < state.platforms.length; i++) {
        var plat = state.platforms[i];
        if (plat.broken) continue;
        var hitX = p.x + p.w * 0.42 > plat.x && p.x - p.w * 0.42 < plat.x + plat.w;
        var hitY = prevBottom <= plat.y + 18 && nextBottom >= plat.y - 4 && nextBottom <= plat.y + plat.h + 26;
        if (!hitX || !hitY) continue;

        p.y = plat.y - p.h / 2;
        p.coyoteTimer = COYOTE_SEC;
        var bufferedBoost = p.bufferTimer > 0 ? 1.09 : 1.0;
        p.bufferTimer = 0;

        if (plat.kind === 'safe') {
          p.vy = pr.jumpVy * bufferedBoost;
          springScale.trigger(1.26, 0.74);
          soundCall('land');
          soundCall('jump');
          if (activeScene) activeScene.burstDust(p.x, plat.y, 0xffffff, 8);
        } else if (plat.kind === 'spring') {
          p.vy = pr.boostVy;
          plat.broken = true;
          springScale.trigger(0.70, 1.38);
          soundCall('powerup');
          juiceFeedback('medium', { color: '#fb923c' });
          if (activeScene) {
            activeScene.burstSpark(plat.x + plat.w / 2, plat.y, 0xfb923c, 18);
            activeScene.floatText(plat.x + plat.w / 2, plat.y - 24, 'BOOST!', '#fed7aa');
          }
        } else if (plat.kind === 'correct') {
          p.vy = pr.jumpVy * 1.05 * bufferedBoost;
          plat.broken = true;
          springScale.trigger(1.30, 0.72);
          state.correctAnswers++;
          if (state.masteryLoop && state.currentProblem) {
            state.masteryLoop.record(state.currentProblem.id, true);
          }
          // state.combo is the single source of truth so shield-saved combos never snap back down!
          var comboRes = (typeof DATA.computeNextCombo === 'function')
            ? DATA.computeNextCombo(state.combo, true, false, CFG.FEVER_THRESHOLD || 4)
            : { combo: state.combo + 1, fever: (state.combo + 1) >= (CFG.FEVER_THRESHOLD || 4) };
          state.combo = comboRes.combo;
          if (state.combo > state.maxCombo) state.maxCombo = state.combo;
          state.fever = Boolean(comboRes.fever);
          var pts = 100 + Math.min(200, state.combo * 20) + (state.fever ? 40 : 0);
          state.score += pts;
          state.act = computeAct();
          updateBgmIntensity();
          updateHud();

          soundCall('correct');
          soundCall('jump');
          if (state.combo >= 2) soundCall('streak', state.combo);
          juiceFeedback(state.fever ? 'large' : 'medium', { color: state.fever ? '#facc15' : '#4ade80' });
          if (activeScene) {
            activeScene.burstSpark(plat.x + plat.w / 2, plat.y, state.fever ? 0xfacc15 : 0x4ade80, state.fever ? 24 : 16);
            activeScene.floatText(plat.x + plat.w / 2, plat.y - 26, '+' + pts + (state.fever ? ' 🔥' : ''), '#fef08a');
          }
          if (vs && typeof vs.report === 'function') vs.report(Math.round(state.score), { correct: state.correctAnswers });
          hideExplain();
          nextQuestion();
        } else if (plat.kind === 'wrong') {
          // Crumble wrong platform with dust telegraph
          plat.broken = true;
          state.crumbling.push({ x: plat.x, y: plat.y, w: plat.w, h: plat.h, vy: 120, life: 0.65, rot: 0 });
          if (activeScene) activeScene.burstDust(plat.x + plat.w / 2, plat.y + 16, 0x94a3b8, 14);

          var shieldedSave = false;
          if (state.shield) {
            shieldedSave = true;
            state.shield = false;
            p.vy = pr.jumpVy * 0.96;
            springScale.trigger(1.22, 0.78);
            soundCall('wrong');
            juiceFeedback('small', { color: '#38bdf8' });
            if (activeScene) activeScene.floatText(p.x, p.y - 40, '🛡️ โล่ช่วยไว้!', '#7dd3fc');
          } else {
            state.wrongAnswers++;
            // Forgiving recovery bounce so student can read the Thai explain toast
            if (!p.graceBounceUsed) {
              p.graceBounceUsed = true;
              p.vy = pr.jumpVy * 0.85;
            } else {
              p.vy = Math.max(p.vy, 120);
            }
            springScale.trigger(1.30, 0.70);
            soundCall('wrong');
            juiceFeedback('small', { color: '#fb7185' });
            if (activeScene) activeScene.floatText(p.x, p.y - 40, 'อุ๊ย! ลองใหม่นะ', '#fecdd3');
          }
          var wrongCombo = (typeof DATA.computeNextCombo === 'function')
            ? DATA.computeNextCombo(state.combo, false, shieldedSave, CFG.FEVER_THRESHOLD || 4)
            : { combo: shieldedSave ? state.combo : 0, fever: shieldedSave ? state.fever : false };
          state.combo = wrongCombo.combo;
          state.fever = Boolean(wrongCombo.fever);

          if (state.currentProblem) {
            state.wrongQuestions.push(state.currentProblem);
            var rec = state.masteryLoop ? state.masteryLoop.record(state.currentProblem.id, false) : null;
            showExplain((rec && rec.explanation) || state.currentProblem.explain);
          }
          updateBgmIntensity();
          updateHud();
        }
        break;
      }
    }

    // Items pickup (coin / shield)
    for (var m = 0; m < state.items.length; m++) {
      var it = state.items[m];
      if (!it.active) continue;
      it.bob += dt * 4.5;
      if (Math.abs(p.x - it.x) < 44 && Math.abs(p.y - it.y) < 48) {
        it.active = false;
        state.itemsCollected++;
        state.score += 50;
        if (it.type === 'shield') state.shield = true;
        soundCall('coin');
        if (activeScene) {
          activeScene.burstSpark(it.x, it.y, it.type === 'shield' ? 0x38bdf8 : 0xfacc15, 10);
          activeScene.floatText(it.x, it.y - 24, it.type === 'shield' ? '🛡️ +50' : '+50', '#fde047');
        }
        if (vs && typeof vs.report === 'function') vs.report(Math.round(state.score), { correct: state.correctAnswers });
        updateHud();
      }
    }

    // Vertical camera scroll as hero climbs above 40% height
    var scrollThreshold = WORLD_H * 0.42;
    if (p.y < scrollThreshold) {
      var shift = scrollThreshold - p.y;
      p.y = scrollThreshold;
      state.heightScore += shift * 0.14;
      var nextAct = computeAct();
      if (nextAct !== state.act) {
        state.act = nextAct;
        updateBgmIntensity();
        if (activeScene) activeScene.floatText(WORLD_W / 2, 210, '✨ Act ' + state.act + '!', '#fef08a');
      }
      for (i = 0; i < state.platforms.length; i++) state.platforms[i].y += shift;
      for (m = 0; m < state.items.length; m++) state.items[m].y += shift;
      for (var c = 0; c < state.crumbling.length; c++) state.crumbling[c].y += shift;
      updateHud();
    }

    // Update crumbling shards
    for (var cr = state.crumbling.length - 1; cr >= 0; cr--) {
      var shard = state.crumbling[cr];
      shard.y += shard.vy * dt;
      shard.vy += 460 * dt;
      shard.rot += 2.6 * dt;
      shard.life -= dt;
      if (shard.life <= 0) state.crumbling.splice(cr, 1);
    }

    // Cull offscreen & spawn higher rows
    state.platforms = state.platforms.filter(function (pl) { return pl.y < WORLD_H + 80; });
    state.items = state.items.filter(function (it) { return it.active && it.y < WORLD_H + 80; });
    var highestY = WORLD_H;
    for (i = 0; i < state.platforms.length; i++) {
      if (state.platforms[i].y < highestY) highestY = state.platforms[i].y;
    }
    if (highestY > 80) spawnRow(highestY - 165);

    // Fall out check
    if (p.y > WORLD_H + 90) {
      if (state.shield) {
        state.shield = false;
        p.y = WORLD_H - 130;
        p.vy = preset().boostVy * 0.92;
        soundCall('powerup');
        if (activeScene) activeScene.floatText(p.x, WORLD_H - 180, '🛡️ ช่วยชีวิต!', '#7dd3fc');
        updateHud();
      } else {
        finishGame(false);
      }
    }
  }

  // ── Phaser 3 Scene (reused across restarts!) ──
  function createPhaserScene() {
    var P = window.Phaser;
    if (!P || !P.Scene) return null;
    return {
      key: 'MathJumperScene',
      create: function () {
        var scene = this;
        activeScene = scene;
        if (KP && typeof KP.attachJuice === 'function') juiceHandle = KP.attachJuice(scene);

        // Particle dot textures
        var g = scene.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0xffffff, 1);
        g.fillCircle(6, 6, 6);
        g.generateTexture('mj-spark', 12, 12);
        g.clear();
        g.fillStyle(0xe2e8f0, 0.9);
        g.fillCircle(7, 7, 7);
        g.generateTexture('mj-dust', 14, 14);
        g.destroy();

        // Sky backdrop + parallax clouds & stars
        scene.bgSky = scene.add.graphics();
        scene.clouds = [];
        for (var c = 0; c < 10; c++) {
          var cx = Math.random() * WORLD_W;
          var cy = Math.random() * WORLD_H;
          var cloud = scene.add.ellipse(cx, cy, 110 + (c % 3) * 38, 44 + (c % 2) * 14, 0xffffff, 0.52);
          cloud.speed = 12 + (c % 4) * 8;
          scene.clouds.push(cloud);
        }
        scene.stars = [];
        for (var s = 0; s < 28; s++) {
          var st = scene.add.circle((s * 173) % WORLD_W, (s * 97) % WORLD_H, 1.5 + (s % 3), 0xfef08a, 0.85);
          st.setVisible(false);
          scene.stars.push(st);
        }

        // Dynamic platform graphics & label pool
        scene.worldGfx = scene.add.graphics();
        scene.labelPool = [];
        for (var l = 0; l < 18; l++) {
          var lbl = scene.add.text(0, 0, '', {
            fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#0f172a',
          }).setOrigin(0.5).setDepth(5);
          lbl.setVisible(false);
          scene.labelPool.push(lbl);
        }
        scene.itemPool = [];
        for (var it = 0; it < 12; it++) {
          var icon = scene.add.text(0, 0, '', { fontSize: '30px' }).setOrigin(0.5).setDepth(6);
          icon.setVisible(false);
          scene.itemPool.push(icon);
        }

        // Procedural Hero Container (with Character Studio optional sprite swap)
        scene.heroContainer = scene.add.container(WORLD_W / 2, WORLD_H - 160).setDepth(8);
        scene.shieldGfx = scene.add.graphics();
        scene.heroGfx = scene.add.graphics();
        scene.heroContainer.add(scene.shieldGfx);
        scene.heroContainer.add(scene.heroGfx);
        scene.heroSprite = null;

        scene.applyCharacterSheet = function (img) {
          if (!img || !scene.textures) return;
          try {
            var key = 'mj-char-sheet';
            if (scene.textures.exists(key)) scene.textures.remove(key);
            scene.textures.addImage(key, img);
            var cfg = state.charSheetCfg || {};
            var fw = cfg.fw || 128;
            var fh = cfg.fh || 128;
            if (!scene.heroSprite) {
              scene.heroSprite = scene.add.image(0, 0, key).setDisplaySize(64, 64);
              scene.heroContainer.add(scene.heroSprite);
            } else {
              scene.heroSprite.setTexture(key);
            }
            scene.heroSprite.setCrop(0, 0, fw, fh);
            scene.heroGfx.setVisible(false);
          } catch (_) {
            if (scene.heroGfx) scene.heroGfx.setVisible(true);
          }
        };

        scene.sparkEmitter = scene.add.particles(0, 0, 'mj-spark', {
          speed: { min: 90, max: 290 },
          scale: { start: 1.1, end: 0 },
          lifespan: 460,
          alpha: { start: 1, end: 0 },
          emitting: false,
        });
        scene.dustEmitter = scene.add.particles(0, 0, 'mj-dust', {
          speed: { min: 40, max: 160 },
          scale: { start: 0.95, end: 0 },
          lifespan: 420,
          alpha: { start: 0.85, end: 0 },
          emitting: false,
        });

        scene.burstSpark = function (x, y, color, count) {
          scene.sparkEmitter.setParticleTint(color || 0xfacc15);
          scene.sparkEmitter.explode(count || 14, x, y);
        };
        scene.burstDust = function (x, y, color, count) {
          scene.dustEmitter.setParticleTint(color || 0xe2e8f0);
          scene.dustEmitter.explode(count || 10, x, y);
        };
        scene.floatText = function (x, y, text, color) {
          var t = scene.add.text(x, y, String(text), {
            fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
            fontSize: '26px',
            fontStyle: 'bold',
            color: color || '#fef08a',
            stroke: '#0f172a',
            strokeThickness: 5,
          }).setOrigin(0.5).setDepth(14);
          scene.tweens.add({
            targets: t,
            y: y - 58,
            alpha: 0,
            duration: 740,
            ease: 'Cubic.Out',
            onComplete: function () { t.destroy(); },
          });
        };
        scene.resetRound = function () {
          scene.heroContainer.setPosition(state.player.x, state.player.y).setScale(1, 1);
        };

        if (state.charSheetImg) scene.applyCharacterSheet(state.charSheetImg);
      },
      update: function (_time, delta) {
        if (juiceHandle) juiceHandle.update(delta);
        var scene = this;
        var dt = Math.min(0.05, Math.max(0.001, (delta || 16) / 1000));
        stepSimulation(dt);

        // Background sky gradient by Act
        var actIdx = Math.max(0, Math.min(2, state.act - 1));
        var actCfg = (CFG.PACING_ACTS && CFG.PACING_ACTS[actIdx]) || { topHex: 0x38bdf8, botHex: 0xe0f2fe };
        scene.bgSky.clear();
        scene.bgSky.fillGradientStyle(actCfg.topHex, actCfg.topHex, actCfg.botHex, actCfg.botHex, 1);
        scene.bgSky.fillRect(0, 0, WORLD_W, WORLD_H);

        // Playfield vertical subtle sky-lane guide rails
        scene.bgSky.fillStyle(0xffffff, state.act === 3 ? 0.04 : 0.09);
        scene.bgSky.fillRect(PLAY_LEFT, 0, PLAY_W, WORLD_H);

        // Clouds / Stars
        for (var ci = 0; ci < scene.clouds.length; ci++) {
          var cl = scene.clouds[ci];
          cl.setVisible(state.act !== 3);
          cl.x += cl.speed * dt;
          if (cl.x > WORLD_W + 90) cl.x = -90;
        }
        for (var si = 0; si < scene.stars.length; si++) {
          scene.stars[si].setVisible(state.act === 3);
        }

        // Render platforms & crumbling shards
        scene.worldGfx.clear();
        var usedLabels = 0;
        for (var i = 0; i < state.platforms.length; i++) {
          var pl = state.platforms[i];
          if (pl.broken) continue;
          var fill = 0xfef3c7;
          var border = 0xf59e0b;
          if (pl.kind === 'safe') { fill = 0xe0f2fe; border = 0x0284c7; }
          else if (pl.kind === 'spring') { fill = 0xfb923c; border = 0xc2410c; }
          else if (state.hintActive && pl.kind === 'correct') {
            // Subtle warm golden glow telegraph AFTER >= 5s decision window
            fill = 0xfef08a;
            border = 0xfacc15;
            scene.worldGfx.fillStyle(0xfacc15, 0.28);
            scene.worldGfx.fillRoundedRect(pl.x - 7, pl.y - 7, pl.w + 14, pl.h + 14, 18);
          }

          scene.worldGfx.fillStyle(0x0f172a, 0.16);
          scene.worldGfx.fillRoundedRect(pl.x, pl.y + 6, pl.w, pl.h, 14);
          scene.worldGfx.fillStyle(fill, 1);
          scene.worldGfx.lineStyle(4, border, 1);
          scene.worldGfx.fillRoundedRect(pl.x, pl.y, pl.w, pl.h, 14);
          scene.worldGfx.strokeRoundedRect(pl.x, pl.y, pl.w, pl.h, 14);

          if (pl.value !== null && usedLabels < scene.labelPool.length) {
            var lb = scene.labelPool[usedLabels++];
            lb.setText(String(pl.value));
            lb.setPosition(pl.x + pl.w / 2, pl.y + pl.h / 2);
            lb.setVisible(true);
          } else if (pl.kind === 'spring' && usedLabels < scene.labelPool.length) {
            var sp = scene.labelPool[usedLabels++];
            sp.setText('▲▲');
            sp.setPosition(pl.x + pl.w / 2, pl.y + pl.h / 2);
            sp.setVisible(true);
          }
        }
        for (var ul = usedLabels; ul < scene.labelPool.length; ul++) {
          scene.labelPool[ul].setVisible(false);
        }

        // Crumbling platform shards
        for (var c = 0; c < state.crumbling.length; c++) {
          var sh = state.crumbling[c];
          scene.worldGfx.fillStyle(0x94a3b8, Math.max(0, sh.life));
          scene.worldGfx.fillRoundedRect(sh.x + 8, sh.y, sh.w * 0.4, sh.h * 0.65, 6);
          scene.worldGfx.fillRoundedRect(sh.x + sh.w * 0.52, sh.y + 6, sh.w * 0.4, sh.h * 0.65, 6);
        }

        // Items
        var usedItems = 0;
        for (var m = 0; m < state.items.length && usedItems < scene.itemPool.length; m++) {
          var it = state.items[m];
          if (!it.active) continue;
          var ic = scene.itemPool[usedItems++];
          ic.setText(it.type === 'shield' ? '🛡️' : '🪙');
          ic.setPosition(it.x, it.y + Math.sin(it.bob) * 6);
          ic.setVisible(true);
        }
        for (var ui = usedItems; ui < scene.itemPool.length; ui++) scene.itemPool[ui].setVisible(false);

        // Hero position + squash & stretch spring bounce
        var spVal = springScale.update(dt);
        var idleY = state.started ? state.player.y : (WORLD_H - 180 + Math.sin(performance.now() * 0.004) * 12);
        scene.heroContainer.setPosition(state.player.x, idleY);
        var flipX = state.player.facingRight ? 1 : -1;
        scene.heroContainer.setScale(flipX * spVal.sx, spVal.sy);

        // Dedicated shield aura layer (visible for both procedural hero AND Character Studio sprites!)
        scene.shieldGfx.clear();
        if (state.shield) {
          scene.shieldGfx.fillStyle(0x38bdf8, 0.25);
          scene.shieldGfx.lineStyle(3, 0x7dd3fc, 0.9);
          scene.shieldGfx.fillCircle(0, 0, 38);
          scene.shieldGfx.strokeCircle(0, 0, 38);
        }

        if (scene.heroSprite && state.charSheetCfg && K && typeof K.characterFrameRect === 'function') {
          var frameIdx = K.pickCharacterFrame({
            vx: state.player.vx / 80,
            vy: state.player.vy / 80,
            onGround: state.player.coyoteTimer > 0,
            animTime: state.player.animTime,
          }, { anim: state.charSheetCfg.anim });
          var rect = K.characterFrameRect(frameIdx, state.charSheetCfg);
          scene.heroSprite.setCrop(rect.sx, rect.sy, rect.fw, rect.fh);
        } else {
          // Crisp procedural hero drawing
          var hg = scene.heroGfx;
          hg.clear();
          // Fluttering golden cape
          var wingLift = state.player.isGliding ? -16 : Math.sin(performance.now() * 0.015) * 6;
          hg.fillStyle(0xfacc15, 1);
          hg.fillTriangle(-14, -6, -34, 8 + wingLift, -14, 18);
          // Body suit
          hg.fillStyle(0xef4444, 1);
          hg.lineStyle(3, 0x7f1d1d, 1);
          hg.fillRoundedRect(-20, -24, 40, 46, 14);
          hg.strokeRoundedRect(-20, -24, 40, 46, 14);
          // Expressive eyes
          hg.fillStyle(0xffffff, 1);
          hg.fillCircle(8, -10, 7);
          hg.fillStyle(0x0f172a, 1);
          hg.fillCircle(10, -10 + Math.max(-2, Math.min(2, state.player.vy * 0.004)), 3);
          // Smile
          hg.lineStyle(3, 0xffffff, 1);
          hg.beginPath();
          hg.arc(5, -1, 7, 0.2, Math.PI - 0.35);
          hg.strokePath();
          // Boots
          hg.fillStyle(0x1e293b, 1);
          hg.fillRoundedRect(-14, 20, 12, 10, 4);
          hg.fillRoundedRect(2, 20, 12, 10, 4);
        }
      },
    };
  }

  function bootPhaser() {
    var mountEl = $('phaserMount');
    var headlessBoard = $('headlessBoard');
    if (KP && !KP.isHeadlessStub() && window.Phaser && window.Phaser.Game && mountEl) {
      var phaserCfg = KP.createConfig({
        parent: mountEl,
        width: WORLD_W,
        height: WORLD_H,
        backgroundColor: CFG.BACKGROUND_COLOR || '#38bdf8',
        physics: { default: 'arcade', arcade: { gravity: { y: 0 }, fps: 60, fixedStep: true } },
        scene: [createPhaserScene()],
      });
      phaserGame = new window.Phaser.Game(phaserCfg);
      if (headlessBoard) headlessBoard.hidden = true;
    } else if (headlessBoard) {
      headlessBoard.hidden = false;
    }
  }

  // ── Classroom Projector & A4 Printable Worksheet ──
  function openProjectorMode() {
    soundCall('unlock');
    if (window.KampaiClassroom && typeof window.KampaiClassroom.toggleProjector === 'function') {
      window.KampaiClassroom.toggleProjector();
    } else {
      document.body.classList.toggle('kampai-projector-mode');
    }
  }

  function openMathJumperWorksheet() {
    soundCall('unlock');
    if (!window.KampaiWorksheet || typeof window.KampaiWorksheet.openPrintModal !== 'function') {
      showToast('ระบบสร้างใบงานยังไม่พร้อมใช้งาน');
      return;
    }
    var items = (typeof DATA.generateWorksheetProblems === 'function')
      ? DATA.generateWorksheetProblems(20, state.grade, state.mathMode, state.rng)
      : [];
    var gradeLabel = state.grade === 'p12'
      ? 'ป.1-2 (การบวกและการลบ)'
      : (state.grade === 'p56' ? 'ป.5-6 (การบวก ลบ คูณ หารระคน)' : 'ป.3-4 (การคูณและการหาร)');
    window.KampaiWorksheet.openPrintModal({
      title: 'แบบฝึกหัด Math Jumper (' + gradeLabel + ')',
      subtitle: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์ • โรงเรียนคำไฮวิทยา',
      instructions: 'คำชี้แจง: ให้นักเรียนหาผลลัพธ์ของแต่ละข้อให้ถูกต้องและแม่นยำ',
      items: items,
      itemCount: 20,
      includeAnswerKey: true,
    });
  }

  // ── KampaiVersus Setup (strict single-submit handoff) ──
  if (window.KampaiVersus && typeof window.KampaiVersus.create === 'function') {
    vs = window.KampaiVersus.create({
      duration: CFG.DURATION_SEC || 90,
      title: CFG.TITLE || 'Math Jumper',
      rankBy: 'score',
      onPlay: function (info) {
        var m = (info && info.mode === 'online') ? 'online' : 'versus';
        startRound(m, { rng: info && info.rng, player: info && info.player });
      },
      onEnd: function () {
        finishGame(true);
      },
    });
  }

  // ── UI Bindings ──
  function setGrade(grade) {
    state.grade = grade;
    Array.prototype.forEach.call(document.querySelectorAll('.grade-btn'), function (b) {
      b.classList.toggle('active', b.dataset.grade === grade);
    });
    if (grade === 'p12') setMode('add');
    else if (grade === 'p34') setMode('mul');
    else setMode('mix');
  }

  function setMode(mode) {
    state.mathMode = mode;
    Array.prototype.forEach.call(document.querySelectorAll('.mode-chip'), function (b) {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
  }

  function setDifficulty(level) {
    state.difficulty = level;
    Array.prototype.forEach.call(document.querySelectorAll('.diff-chip'), function (b) {
      b.classList.toggle('active', b.dataset.level === level);
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('.grade-btn'), function (b) {
    b.addEventListener('click', function () { soundCall('click'); setGrade(b.dataset.grade); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.mode-chip'), function (b) {
    b.addEventListener('click', function () { soundCall('click'); setMode(b.dataset.mode); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.diff-chip'), function (b) {
    b.addEventListener('click', function () { soundCall('click'); setDifficulty(b.dataset.level); });
  });
  $('equation-mode').addEventListener('change', function (e) {
    state.isEquationMode = Boolean(e.target.checked);
  });

  $('btnStart').addEventListener('click', function () { startRound('solo', {}); });
  $('btnRestart').addEventListener('click', function () { startRound('solo', {}); });
  $('btnMenu').addEventListener('click', returnToMenu);
  $('btnVersus').addEventListener('click', function () {
    soundCall('unlock');
    if (vs && typeof vs.openMenu === 'function') vs.openMenu();
  });
  $('btnProjector').addEventListener('click', openProjectorMode);
  $('btnWorksheet').addEventListener('click', openMathJumperWorksheet);
  $('btnFinishTest').addEventListener('click', function () { finishGame(false); });

  function bindHoldButton(id, keyName, isJump) {
    var el = $(id);
    if (!el) return;
    var down = function (e) {
      e.preventDefault();
      state.keys[keyName] = true;
      if (isJump) state.keys.jumpJustPressed = true;
      el.classList.add('active');
    };
    var up = function (e) {
      if (e) e.preventDefault();
      state.keys[keyName] = false;
      el.classList.remove('active');
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  }
  bindHoldButton('btnLeft', 'left', false);
  bindHoldButton('btnRight', 'right', false);
  bindHoldButton('btnJump', 'jump', true);

  window.addEventListener('keydown', function (e) {
    if (e.code === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = true;
    if (e.code === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = true;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      if (state.started && !state.ended) e.preventDefault();
      if (!state.keys.jump) state.keys.jumpJustPressed = true;
      state.keys.jump = true;
    }
  });
  window.addEventListener('keyup', function (e) {
    if (e.code === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = false;
    if (e.code === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = false;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.key === 'w' || e.key === 'W') state.keys.jump = false;
  });

  window.addEventListener('kampai:projector:next', function () {
    if (state.started && !state.ended) nextQuestion();
  });
  window.addEventListener('kampai:projector:flip', function () {
    if (state.started && !state.ended) state.hintActive = true;
  });

  // Boot SDK & Audio v2
  if (window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.mountToggles === 'function') window.KAMPAI.sound.mountToggles();
  if (window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.defaultBgm === 'function') window.KAMPAI.sound.defaultBgm(CFG.BGM_PRESET || 'adventure');
  bootPhaser();
  if (K && typeof K.onReady === 'function') {
    K.onReady(function () {
      renderLeaderboard('scoreList', K.leaderboard);
      loadHeroSprite();
    });
  }
})();
