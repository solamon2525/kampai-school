/* game.js — Math Jumper v4.0 Phaser 3 SKYBOUND Sky-Islands Flagship (IIFE) */
const GAME_SLUG = 'math-jumper';

(function () {
  'use strict';

  var CFG = window.GAME_CONFIG || {};
  var DATA = window.GAME_DATA || {};
  var K = window.KAMPAI;
  var J = window.KampaiJuice;
  var KP = window.KampaiPhaser || null;

  var IS_PORTRAIT = (window.innerHeight || 720) > (window.innerWidth || 1280) * 1.15;
  var WORLD_W = IS_PORTRAIT ? ((window.innerWidth || 360) <= 520 ? 540 : 720) : (CFG.WIDTH || 1280);
  var WORLD_H = IS_PORTRAIT
    ? Math.round(WORLD_W * Math.min(2.18, Math.max(1.28, (window.innerHeight || 800) / Math.max(1, window.innerWidth || 360))))
    : (CFG.HEIGHT || 720);
  var PLAY_LEFT = IS_PORTRAIT ? 20 : 160;
  var PLAY_RIGHT = WORLD_W - PLAY_LEFT;
  var PLAY_W = PLAY_RIGHT - PLAY_LEFT;
  var COYOTE_SEC = CFG.COYOTE_TIME_SEC || 0.12;
  var BUFFER_SEC = CFG.JUMP_BUFFER_SEC || 0.12;

  var sfx = window.JumperSound ? new window.JumperSound() : null;

  if (window.KAMPAI && typeof window.KAMPAI.setSlug === 'function') window.KAMPAI.setSlug(GAME_SLUG);

  function $(id) { return document.getElementById(id); }

  function soundCall(name, arg) {
    if (sfx) {
      var map = {
        jump: 'jump', land: 'land', powerup: 'spring', correct: 'correct',
        streak: 'streak', coin: 'coin', wrong: 'wrong', victory: 'victory', click: 'click'
      };
      if (map[name]) sfx.play(map[name], 0.76);
    }
    try {
      if (K && K.sound && typeof K.sound[name] === 'function') {
        if (!sfx || name === 'unlock' || name === 'gameOver') K.sound[name](arg);
      }
    } catch (_) {}
  }

  function juiceFeedback(tier, opts) {
    try {
      if (J && typeof J.feedback === 'function') J.feedback(tier, opts);
    } catch (_) {}
  }

  // ═══ CLOUD SAVE & LOCAL PERSISTENCE ═══
  var STORAGE_KEY = 'kampai_math_jumper_v4';
  var cloudVersion = 1;
  var profile = {
    schema_version: 1,
    bestScore: 0,
    bestHeight: 0,
    runs: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    selectedGrade: 'p34',
    selectedMode: 'mul',
    selectedDifficulty: 'easy',
    selectedSkin: 'sky',
    modeMastery: {}
  };

  function loadLocalProfile() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') profile = Object.assign({}, profile, parsed);
      }
    } catch (_) {}
  }

  function saveLocalProfile() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch (_) {}
  }

  function updateCloudStrip(statusText) {
    var b = $('menu-best');
    var h = $('menu-height');
    var s = $('cloud-status');
    if (b) b.textContent = String(profile.bestScore || 0);
    if (h) h.textContent = String(profile.bestHeight || 0) + 'm';
    if (s && statusText) s.textContent = statusText;
  }

  function mergeCloudProfile(payload) {
    if (!payload || !payload.save_state) return;
    if (typeof payload.state_version === 'number') cloudVersion = payload.state_version;
    var st = payload.save_state;
    profile.bestScore = Math.max(profile.bestScore || 0, Number(st.bestScore) || 0);
    profile.bestHeight = Math.max(profile.bestHeight || 0, Number(st.bestHeight) || 0);
    profile.runs = Math.max(profile.runs || 0, Number(st.runs) || 0);
    profile.totalCorrect = Math.max(profile.totalCorrect || 0, Number(st.totalCorrect) || 0);
    profile.totalAnswered = Math.max(profile.totalAnswered || 0, Number(st.totalAnswered) || 0);
    if (st.selectedGrade) profile.selectedGrade = st.selectedGrade;
    if (st.selectedMode) profile.selectedMode = st.selectedMode;
    if (st.selectedDifficulty) profile.selectedDifficulty = st.selectedDifficulty;
    if (st.selectedSkin) profile.selectedSkin = st.selectedSkin;
    if (st.modeMastery && typeof st.modeMastery === 'object') {
      profile.modeMastery = Object.assign({}, profile.modeMastery, st.modeMastery);
    }
    saveLocalProfile();
    applyProfileToMenu();
    updateCloudStrip('☁️ ซิงก์โปรไฟล์แล้ว');
  }

  function pushCloudSave() {
    saveLocalProfile();
    try {
      if (window.parent && window.parent !== window) {
        var key = 'mj_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        window.parent.postMessage({
          type: 'math_jumper_save_profile',
          expectedVersion: cloudVersion,
          idempotencyKey: key,
          state: Object.assign({}, profile, { schema_version: 1 }),
        }, '*');
        updateCloudStrip('☁️ กำลังบันทึก...');
      }
    } catch (_) {}
  }

  window.addEventListener('message', function (ev) {
    var d = ev && ev.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'init' && d.gameData && d.gameData.rpg) {
      mergeCloudProfile(d.gameData.rpg);
    } else if (d.type === 'rpgSaveResult') {
      if (d.rpg && d.rpg.save_state) mergeCloudProfile(d.rpg);
      updateCloudStrip(d.ok ? '☁️ บันทึกคลาวด์แล้ว' : '💾 บันทึกในเครื่องแล้ว');
    } else if (d.rpg && d.rpg.save_state) {
      mergeCloudProfile(d.rpg);
    }
  });

  // ═══ GAME STATE ═══
  var state = {
    started: false,
    ended: false,
    paused: false,
    pausedByVis: false,
    mode: 'solo', // solo | practice | versus | online
    grade: 'p34',
    mathMode: 'mul',
    isEquationMode: false,
    difficulty: 'easy',
    skin: 'sky',
    score: 0,
    heightScore: 0,
    combo: 0,
    maxCombo: 0,
    correctAnswers: 0,
    wrongAnswers: 0,
    itemsCollected: 0,
    act: 1,
    fever: false,
    rocketTimer: 0,
    nextMilestoneIdx: 0,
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
      w: 48,
      h: 64,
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
    submitted: false,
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
    return all[state.difficulty] || all.easy || { gravity: 780, jumpVy: -690, boostVy: -1040, glideVy: 150, decisionSec: 6.2 };
  }

  function maxChoicesForViewport() {
    return (window.innerWidth || 1280) <= 520 ? 2 : 3;
  }

  function rand() { return state.rng(); }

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
    unique.slice(0, 6).forEach(function (q) {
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
    }, Math.max(2000, CFG.EXPLAIN_MS || 2400));
  }

  function computeAct() {
    if (state.heightScore >= 1100 || state.correctAnswers >= 16) return 3;
    if (state.heightScore >= 450 || state.correctAnswers >= 7) return 2;
    return 1;
  }

  function updateBgmIntensity() {
    var level = 0.45;
    if (state.fever || state.rocketTimer > 0) level = 1.0;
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
    var ap = $('act-pill');
    var cb = $('combo-badge');
    var sh = $('shield-badge');
    var pr = $('practice-badge');
    var tm = $('time-display');
    var tp = $('time-pill');
    if (sc) sc.textContent = String(Math.round(state.score));
    if (ht) ht.textContent = String(Math.floor(state.heightScore));
    if (ac) ac.textContent = String(state.act);
    if (ap) {
      var actIcons = ['🌤️', '🌅', '🌌'];
      var actName = (CFG.PACING_ACTS && CFG.PACING_ACTS[state.act - 1]) ? CFG.PACING_ACTS[state.act - 1].name : ('Act ' + state.act);
      ap.textContent = (actIcons[state.act - 1] || '🌤️') + ' ' + actName;
    }
    if (cb) {
      cb.hidden = state.combo < 2;
      cb.textContent = (state.fever ? '🔥 FEVER ×' : '🔥 ×') + state.combo;
      cb.classList.toggle('fever', state.fever);
    }
    if (sh) sh.hidden = !state.shield;
    if (pr) pr.hidden = state.mode !== 'practice';
    if (tm) tm.textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
    if (tp) tp.hidden = true;
  }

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
    var firstWrong = null;
    for (var i = 0; i < allChoices.length; i++) {
      if (allChoices[i] !== target) { firstWrong = allChoices[i]; break; }
    }
    return allChoices.filter(function (c) { return c === target || c === firstWrong; }).slice(0, maxCh);
  }

  function spawnRow(y) {
    if (!state.currentProblem) return;
    var choices = choicesForViewport(state.currentProblem);
    var count = choices.length;
    var slotW = PLAY_W / count;
    var platW = Math.min(count === 2 ? 228 : 196, Math.max(138, Math.floor(slotW - 22)));
    var maxJit = Math.min(36, Math.max(8, slotW - platW - 14));
    var orderedSlots = [];
    for (var s = 0; s < count; s++) orderedSlots.push(s);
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
      var jitter = (rand() - 0.5) * maxJit;
      var px = Math.max(PLAY_LEFT + 10, Math.min(PLAY_RIGHT - platW - 10, PLAY_LEFT + slotIdx * slotW + (slotW - platW) / 2 + jitter));
      state.platforms.push({
        id: state.nextPlatformId++,
        rowId: rowId,
        x: px,
        y: y,
        w: platW,
        h: 48,
        kind: isCorrect ? 'correct' : 'wrong',
        value: val,
        broken: false,
      });
    }

    if (rand() < 0.22) {
      var sx = rand() < 0.5 ? (PLAY_LEFT + 18) : (PLAY_RIGHT - 106);
      state.platforms.push({
        id: state.nextPlatformId++,
        x: sx,
        y: y - 55,
        w: 88,
        h: 34,
        kind: 'spring',
        value: null,
        broken: false,
      });
    }

    if (rand() < 0.38) {
      var roll = rand();
      var itemType = roll < 0.16 ? 'rocket' : (roll < 0.42 ? 'shield' : 'coin');
      state.items.push({
        x: PLAY_LEFT + 54 + rand() * Math.max(40, PLAY_W - 108),
        y: y - 66,
        type: itemType,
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
    var safeW = Math.min(440, PLAY_W - 36);
    var safeY = IS_PORTRAIT ? (WORLD_H - 270) : (WORLD_H - 96);
    state.platforms.push({
      id: 0,
      x: WORLD_W / 2 - safeW / 2,
      y: safeY,
      w: safeW,
      h: 52,
      kind: 'safe',
      value: null,
      broken: false,
    });
    for (var ry = safeY - 165; ry > -120; ry -= 165) {
      spawnRow(ry);
    }
  }

  // ═══ ROUND LIFECYCLE ═══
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
    state.pausedByVis = false;
    state.submitted = false;
    state.score = 0;
    state.heightScore = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.correctAnswers = 0;
    state.wrongAnswers = 0;
    state.itemsCollected = 0;
    state.act = 1;
    state.fever = false;
    state.rocketTimer = 0;
    state.nextMilestoneIdx = 0;
    state.timeLeft = CFG.DURATION_SEC || 90;
    state.wrongQuestions = [];
    state.shield = true;
    state.roundStartTs = Date.now();

    state.player.x = WORLD_W / 2;
    state.player.y = IS_PORTRAIT ? (WORLD_H - 340) : (WORLD_H - 165);
    state.player.vx = 0;
    state.player.vy = preset().jumpVy * 0.68;
    state.player.facingRight = true;
    state.player.isGliding = false;
    state.player.coyoteTimer = COYOTE_SEC;
    state.player.bufferTimer = 0;
    state.player.graceBounceUsed = false;
    state.keys.left = false;
    state.keys.right = false;
    state.keys.jump = false;
    state.keys.jumpJustPressed = false;

    document.body.setAttribute('data-phase', 'playing');
    $('start-screen').classList.remove('on');
    $('game-over-screen').classList.remove('on');
    $('pause-modal').classList.remove('on');
    $('hud').hidden = false;
    $('touchControls').hidden = false;

    if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') window.KAMPAI.beginRound();
    if (sfx) sfx.unlock();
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

  function togglePause() {
    if (!state.started || state.ended) return;
    state.paused = !state.paused;
    $('pause-modal').classList.toggle('on', state.paused);
    try {
      if (K && K.sound) {
        if (state.paused && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
        else if (!state.paused && typeof K.sound.bgmStart === 'function') K.sound.bgmStart(CFG.BGM_PRESET || 'adventure');
      }
    } catch (_) {}
  }

  function finishGame(fromVersusEnd) {
    if (state.ended) return;
    state.ended = true;
    state.started = false;
    state.paused = false;
    clearTimers();
    hideExplain();
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) {}

    document.body.setAttribute('data-phase', 'over');
    $('hud').hidden = true;
    $('touchControls').hidden = true;
    $('pause-modal').classList.remove('on');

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

    if (vs && typeof vs.finish === 'function' && vs.finish(finalScore, details)) return;

    // Update Cloud Save profile (even in practice, save mastery; only update competitive best in solo)
    profile.runs = (profile.runs || 0) + 1;
    if (state.mode === 'solo') {
      if (finalScore > (profile.bestScore || 0)) profile.bestScore = finalScore;
      if (finalHeight > (profile.bestHeight || 0)) profile.bestHeight = finalHeight;
    }
    profile.totalCorrect = (profile.totalCorrect || 0) + state.correctAnswers;
    profile.totalAnswered = (profile.totalAnswered || 0) + state.correctAnswers + state.wrongAnswers;
    var mk = state.mathMode || 'mul';
    var mCur = profile.modeMastery[mk] || { correct: 0, wrong: 0 };
    mCur.correct += state.correctAnswers;
    mCur.wrong += state.wrongAnswers;
    profile.modeMastery[mk] = mCur;
    pushCloudSave();

    // Submit score EXACTLY ONCE in Solo mode (NEVER in Practice mode!)
    if (!state.submitted && state.mode === 'solo' && window.KAMPAI && typeof window.KAMPAI.submitScore === 'function') {
      state.submitted = true;
      window.KAMPAI.submitScore(finalScore, details);
    }

    var badge = $('over-badge');
    var title = $('over-title');
    if (badge) badge.textContent = state.mode === 'practice' ? '📚 สรุปการฝึกซ้อม (ไม่ส่งคะแนนแข่ง)' : '🏁 สรุปการผจญภัยบนท้องฟ้า';
    if (title) title.textContent = finalHeight >= 1100 ? '🌌 พิชิตกาแล็กซีดาวคณิต!' : '🏁 จบการผจญภัย!';
    $('final-score').textContent = String(finalScore);
    $('final-height').textContent = String(finalHeight);
    $('final-correct').textContent = String(state.correctAnswers);
    var fc = $('final-combo');
    if (fc) fc.textContent = String(state.maxCombo);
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
    state.paused = false;
    document.body.setAttribute('data-phase', 'menu');
    $('hud').hidden = true;
    $('touchControls').hidden = true;
    $('pause-modal').classList.remove('on');
    $('game-over-screen').classList.remove('on');
    $('start-screen').classList.add('on');
    updateCloudStrip();
  }

  // ═══ SIMULATION STEP ═══
  function stepSimulation(dt) {
    if (!state.started || state.paused || state.pausedByVis || state.ended) return;
    var p = state.player;
    var pr = preset();
    p.animTime += dt;

    var decisionMs = (typeof DATA.getDecisionWindowSec === 'function'
      ? DATA.getDecisionWindowSec(state.difficulty, window.innerWidth || 1280)
      : 5.5) * 1000;
    if (!state.hintActive && performance.now() - state.problemStartMs >= decisionMs) {
      state.hintActive = true;
    }

    var ki = (K && K.input) || {};
    var moveLeft = state.keys.left || ki.left;
    var moveRight = state.keys.right || ki.right;
    var wantJump = state.keys.jump || ki.a || ki.up;
    var speed = 460;
    if (moveLeft && !moveRight) { p.vx = -speed; p.facingRight = false; }
    else if (moveRight && !moveLeft) { p.vx = speed; p.facingRight = true; }
    else p.vx *= Math.pow(0.002, dt);

    p.x += p.vx * dt;
    if (p.x < PLAY_LEFT - 20) p.x = PLAY_RIGHT + 16;
    if (p.x > PLAY_RIGHT + 20) p.x = PLAY_LEFT - 16;

    // Sky Rocket Jetpack Surge!
    if (state.rocketTimer > 0) {
      state.rocketTimer = Math.max(0, state.rocketTimer - dt);
      p.vy = -1020;
      p.isGliding = false;
      if (state.rocketTimer === 0) updateBgmIntensity();
    } else {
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

      p.isGliding = wantJump && p.vy > 0;
      if (p.isGliding) {
        p.vy += pr.gravity * 0.24 * dt;
        if (p.vy > pr.glideVy) p.vy = pr.glideVy;
      } else {
        p.vy += pr.gravity * dt;
      }
    }

    var prevBottom = p.y + p.h / 2;
    p.y += p.vy * dt;
    var nextBottom = p.y + p.h / 2;

    if (p.vy > 0 && state.rocketTimer <= 0) {
      for (var i = 0; i < state.platforms.length; i++) {
        var plat = state.platforms[i];
        if (plat.broken) continue;
        var hitX = p.x + p.w * 0.44 > plat.x && p.x - p.w * 0.44 < plat.x + plat.w;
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
            activeScene.spawnFx('fx_boost', plat.x + plat.w / 2, plat.y, 1.75);
            activeScene.burstSpark(plat.x + plat.w / 2, plat.y, 0xfb923c, 18);
            activeScene.floatText(plat.x + plat.w / 2, plat.y - 24, '🚀 BOOST!', '#fed7aa');
          }
        } else if (plat.kind === 'correct') {
          p.vy = pr.jumpVy * 1.06 * bufferedBoost;
          plat.broken = true;
          springScale.trigger(1.30, 0.72);
          state.correctAnswers++;
          if (state.masteryLoop && state.currentProblem) {
            state.masteryLoop.record(state.currentProblem.id, true);
          }
          var wasFever = state.fever;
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
          if (!wasFever && state.fever && sfx) sfx.play('fever', 0.85);
          else if (state.combo >= 2) soundCall('streak', state.combo);
          juiceFeedback(state.fever ? 'large' : 'medium', { color: state.fever ? '#facc15' : '#4ade80' });
          if (activeScene) {
            activeScene.spawnFx(state.fever ? 'fx_fever' : 'fx_correct', plat.x + plat.w / 2, plat.y, state.fever ? 1.15 : 1.45);
            activeScene.burstSpark(plat.x + plat.w / 2, plat.y, state.fever ? 0xfacc15 : 0x4ade80, state.fever ? 24 : 16);
            activeScene.floatText(plat.x + plat.w / 2, plat.y - 28, '+' + pts + (state.fever ? ' 🔥' : ''), '#fef08a');
          }
          if (vs && typeof vs.report === 'function') vs.report(Math.round(state.score), { correct: state.correctAnswers });
          hideExplain();
          nextQuestion();
        } else if (plat.kind === 'wrong') {
          plat.broken = true;
          state.crumbling.push({ x: plat.x, y: plat.y, w: plat.w, h: plat.h, vy: 120, life: 0.65, rot: 0 });
          if (activeScene) {
            activeScene.spawnFx('fx_wrong', plat.x + plat.w / 2, plat.y + 10, 1.25);
            activeScene.burstDust(plat.x + plat.w / 2, plat.y + 16, 0x94a3b8, 14);
          }

          var shieldedSave = false;
          if (state.shield) {
            shieldedSave = true;
            state.shield = false;
            p.vy = pr.jumpVy * 0.96;
            springScale.trigger(1.22, 0.78);
            if (sfx) sfx.play('shield_save', 0.8);
            juiceFeedback('small', { color: '#38bdf8' });
            if (activeScene) activeScene.floatText(p.x, p.y - 42, '🛡️ โล่ช่วยไว้!', '#7dd3fc');
          } else {
            state.wrongAnswers++;
            if (!p.graceBounceUsed || state.mode === 'practice') {
              p.graceBounceUsed = true;
              p.vy = pr.jumpVy * 0.88;
            } else {
              p.vy = Math.max(p.vy, 120);
            }
            springScale.trigger(1.30, 0.70);
            soundCall('wrong');
            juiceFeedback('small', { color: '#fb7185' });
            if (activeScene) activeScene.floatText(p.x, p.y - 42, 'อุ๊ย! ลองใหม่นะ', '#fecdd3');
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

    // Collectibles (Star Coin / Sapphire Shield / Sky Rocket Jetpack!)
    for (var m = 0; m < state.items.length; m++) {
      var it = state.items[m];
      if (!it.active) continue;
      it.bob += dt * 4.5;
      if (Math.abs(p.x - it.x) < 48 && Math.abs(p.y - it.y) < 52) {
        it.active = false;
        state.itemsCollected++;
        if (it.type === 'rocket') {
          state.rocketTimer = 1.45;
          state.score += 150;
          if (sfx) sfx.play('rocket', 0.85);
          updateBgmIntensity();
          if (activeScene) {
            activeScene.spawnFx('fx_boost', it.x, it.y, 1.9);
            activeScene.floatText(it.x, it.y - 26, '🚀 ROCKET +150!', '#fb923c');
          }
        } else if (it.type === 'shield') {
          state.shield = true;
          state.score += 50;
          if (sfx) sfx.play('shield', 0.8);
          if (activeScene) {
            activeScene.spawnFx('fx_milestone', it.x, it.y, 1.35);
            activeScene.floatText(it.x, it.y - 26, '🛡️ +50', '#7dd3fc');
          }
        } else {
          state.score += 50;
          soundCall('coin');
          if (activeScene) {
            activeScene.burstSpark(it.x, it.y, 0xfacc15, 10);
            activeScene.floatText(it.x, it.y - 24, '⭐ +50', '#fde047');
          }
        }
        if (vs && typeof vs.report === 'function') vs.report(Math.round(state.score), { correct: state.correctAnswers });
        updateHud();
      }
    }

    // Vertical camera climb & Sky Milestones
    var scrollThreshold = WORLD_H * 0.42;
    if (p.y < scrollThreshold) {
      var shift = scrollThreshold - p.y;
      p.y = scrollThreshold;
      state.heightScore += shift * 0.14;

      var milestones = CFG.MILESTONES || [300, 600, 1000, 1500, 2200];
      if (state.nextMilestoneIdx < milestones.length && state.heightScore >= milestones[state.nextMilestoneIdx]) {
        var ms = milestones[state.nextMilestoneIdx++];
        state.score += 200;
        state.shield = true;
        if (sfx) sfx.play('milestone', 0.88);
        showToast('🏆 ทะยานถึงความสูง ' + ms + 'm! โบนัส +200 & เติมโล่!');
        if (activeScene) {
          activeScene.spawnFx('fx_milestone', p.x, p.y, 2.0);
          activeScene.floatText(WORLD_W / 2, 195, '🏆 ' + ms + 'm +200!', '#fef08a');
        }
      }

      var nextAct = computeAct();
      if (nextAct !== state.act) {
        state.act = nextAct;
        updateBgmIntensity();
        if (sfx) sfx.play('milestone', 0.85);
        var actObj = CFG.PACING_ACTS && CFG.PACING_ACTS[state.act - 1];
        showToast('✨ เข้าสู่โซนใหม่: ' + (actObj ? actObj.name : ('Act ' + state.act)));
        if (activeScene) activeScene.floatText(WORLD_W / 2, 220, '✨ ' + (actObj ? actObj.name : ('Act ' + state.act)), '#fef08a');
      }

      for (i = 0; i < state.platforms.length; i++) state.platforms[i].y += shift;
      for (m = 0; m < state.items.length; m++) state.items[m].y += shift;
      for (var c = 0; c < state.crumbling.length; c++) state.crumbling[c].y += shift;
      updateHud();
    }

    for (var cr = state.crumbling.length - 1; cr >= 0; cr--) {
      var shard = state.crumbling[cr];
      shard.y += shard.vy * dt;
      shard.vy += 460 * dt;
      shard.rot += 2.6 * dt;
      shard.life -= dt;
      if (shard.life <= 0) state.crumbling.splice(cr, 1);
    }

    state.platforms = state.platforms.filter(function (pl) { return pl.y < WORLD_H + 80; });
    state.items = state.items.filter(function (it) { return it.active && it.y < WORLD_H + 80; });
    var highestY = WORLD_H;
    for (i = 0; i < state.platforms.length; i++) {
      if (state.platforms[i].y < highestY) highestY = state.platforms[i].y;
    }
    if (highestY > 80) spawnRow(highestY - 165);

    if (p.y > WORLD_H + 90) {
      if (state.mode === 'practice') {
        p.y = WORLD_H - 130;
        p.vy = preset().boostVy * 0.94;
        soundCall('powerup');
        if (activeScene) activeScene.floatText(p.x, WORLD_H - 180, '📚 ลุยต่อเลย!', '#86efac');
      } else if (state.shield) {
        state.shield = false;
        p.y = WORLD_H - 130;
        p.vy = preset().boostVy * 0.95;
        if (sfx) sfx.play('shield_save', 0.88);
        if (activeScene) {
          activeScene.spawnFx('fx_boost', p.x, WORLD_H - 120, 1.8);
          activeScene.floatText(p.x, WORLD_H - 185, '🛡️ โล่ช่วยชีวิต!', '#7dd3fc');
        }
        updateHud();
      } else {
        finishGame(false);
      }
    }
  }

  // ═══ PHASER 3 SCENE (2× Retina WebP Backdrops, Hero Skins, Cloud Islands & PixelFX!) ═══
  function createPhaserScene() {
    var P = window.Phaser;
    if (!P || !P.Scene) return null;
    return {
      key: 'MathJumperScene',
      preload: function () {
        this.load.image('mj-bg-sky', './assets/bg_sky.webp');
        this.load.image('mj-bg-sunset', './assets/bg_sunset.webp');
        this.load.image('mj-bg-space', './assets/bg_space.webp');
        this.load.spritesheet('mj-hero-sky', './assets/hero_sky.webp', { frameWidth: 192, frameHeight: 192 });
        this.load.spritesheet('mj-hero-astro', './assets/hero_astro.webp', { frameWidth: 192, frameHeight: 192 });
        this.load.spritesheet('mj-hero-owl', './assets/hero_owl.webp', { frameWidth: 192, frameHeight: 192 });
        this.load.spritesheet('mj-platforms', './assets/platforms.webp', { frameWidth: 256, frameHeight: 112 });
        this.load.spritesheet('mj-items', './assets/items.webp', { frameWidth: 128, frameHeight: 128 });
        this.load.spritesheet('fx_correct', './fx/fx_correct.webp', { frameWidth: 112, frameHeight: 108 });
        this.load.spritesheet('fx_milestone', './fx/fx_milestone.webp', { frameWidth: 80, frameHeight: 104 });
        this.load.spritesheet('fx_wrong', './fx/fx_wrong.webp', { frameWidth: 144, frameHeight: 112 });
        this.load.spritesheet('fx_fever', './fx/fx_fever.webp', { frameWidth: 224, frameHeight: 200 });
        this.load.spritesheet('fx_boost', './fx/fx_boost.webp', { frameWidth: 100, frameHeight: 56 });
      },
      create: function () {
        var scene = this;
        activeScene = scene;
        if (KP && typeof KP.attachJuice === 'function') juiceHandle = KP.attachJuice(scene);

        // Register PixelFX animations cleanly once
        var fxAnims = [
          ['fx_correct', 10, 22],
          ['fx_milestone', 10, 18],
          ['fx_wrong', 8, 22],
          ['fx_fever', 12, 22],
          ['fx_boost', 8, 22],
        ];
        fxAnims.forEach(function (spec) {
          var key = spec[0];
          if (scene.textures.exists(key) && !scene.anims.exists(key)) {
            scene.anims.create({
              key: key,
              frames: scene.anims.generateFrameNumbers(key, { start: 0, end: spec[1] - 1 }),
              frameRate: spec[2],
              repeat: 0,
            });
          }
        });

        // Particle textures
        var g = scene.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0xffffff, 1); g.fillCircle(6, 6, 6); g.generateTexture('mj-spark', 12, 12);
        g.clear();
        g.fillStyle(0xe2e8f0, 0.9); g.fillCircle(7, 7, 7); g.generateTexture('mj-dust', 14, 14);
        g.destroy();

        // 3 Layered 2x Retina Sky-Realm Backdrops with aspect-preserving cover scaling!
        var bgScale = Math.max(WORLD_W / 1280, WORLD_H / 720);
        scene.bgSky = scene.add.graphics().setDepth(0);
        scene.bgImgs = [
          scene.textures.exists('mj-bg-sky') ? scene.add.image(WORLD_W / 2, WORLD_H / 2, 'mj-bg-sky').setScale(bgScale).setDepth(1).setAlpha(1) : null,
          scene.textures.exists('mj-bg-sunset') ? scene.add.image(WORLD_W / 2, WORLD_H / 2, 'mj-bg-sunset').setScale(bgScale).setDepth(1).setAlpha(0) : null,
          scene.textures.exists('mj-bg-space') ? scene.add.image(WORLD_W / 2, WORLD_H / 2, 'mj-bg-space').setScale(bgScale).setDepth(1).setAlpha(0) : null,
        ];

        // Subtle play corridor guide frame (edge-to-edge clean sky!)
        scene.corridorGfx = scene.add.graphics().setDepth(2);

        // Platform sprite pool (2x Retina cloud islands!) + Answer text pool
        scene.worldGfx = scene.add.graphics().setDepth(3);
        scene.platPool = [];
        for (var pp = 0; pp < 24; pp++) {
          var psp = scene.textures.exists('mj-platforms')
            ? scene.add.image(0, 0, 'mj-platforms', 0).setDepth(4).setVisible(false)
            : null;
          scene.platPool.push(psp);
        }
        scene.labelPool = [];
        for (var l = 0; l < 24; l++) {
          var lbl = scene.add.text(0, 0, '', {
            fontFamily: 'Kanit, Sarabun, system-ui, sans-serif',
            fontSize: '30px',
            fontStyle: 'bold',
            color: '#0f172a',
            stroke: '#ffffff',
            strokeThickness: 4,
          }).setOrigin(0.5).setDepth(6).setVisible(false);
          scene.labelPool.push(lbl);
        }

        // Item sprite pool (2x Retina Star-Coin / Shield / Rocket!)
        scene.itemPool = [];
        for (var it = 0; it < 14; it++) {
          var isp = scene.textures.exists('mj-items')
            ? scene.add.image(0, 0, 'mj-items', 0).setDisplaySize(56, 56).setDepth(6).setVisible(false)
            : scene.add.text(0, 0, '⭐', { fontSize: '30px' }).setOrigin(0.5).setDepth(6).setVisible(false);
          scene.itemPool.push(isp);
        }

        // Hero Container (2x Retina 4-pose Sky-Hero sprite + optional Character Studio swap)
        scene.heroContainer = scene.add.container(WORLD_W / 2, WORLD_H - 165).setDepth(9);
        scene.shieldGfx = scene.add.graphics();
        scene.heroContainer.add(scene.shieldGfx);

        var startSkinKey = getSkinAssetKey(state.skin);
        scene.heroSkinSprite = scene.textures.exists(startSkinKey)
          ? scene.add.sprite(0, -6, startSkinKey, 0).setDisplaySize(102, 102)
          : null;
        if (scene.heroSkinSprite) scene.heroContainer.add(scene.heroSkinSprite);

        scene.heroGfx = scene.add.graphics();
        scene.heroContainer.add(scene.heroGfx);
        if (scene.heroSkinSprite) scene.heroGfx.setVisible(false);
        scene.heroSprite = null;

        scene.applySkin = function (skinId) {
          var k = getSkinAssetKey(skinId);
          if (scene.heroSkinSprite && scene.textures.exists(k)) {
            scene.heroSkinSprite.setTexture(k, 0);
          }
        };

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
              scene.heroSprite = scene.add.image(0, 0, key).setDisplaySize(72, 72);
              scene.heroContainer.add(scene.heroSprite);
            } else {
              scene.heroSprite.setTexture(key);
            }
            scene.heroSprite.setCrop(0, 0, fw, fh);
            if (scene.heroSkinSprite) scene.heroSkinSprite.setVisible(false);
            scene.heroGfx.setVisible(false);
          } catch (_) {}
        };

        scene.sparkEmitter = scene.add.particles(0, 0, 'mj-spark', {
          speed: { min: 90, max: 300 },
          scale: { start: 1.1, end: 0 },
          lifespan: 460,
          alpha: { start: 1, end: 0 },
          emitting: false,
        }).setDepth(11);

        scene.dustEmitter = scene.add.particles(0, 0, 'mj-dust', {
          speed: { min: 40, max: 160 },
          scale: { start: 0.95, end: 0 },
          lifespan: 420,
          alpha: { start: 0.85, end: 0 },
          emitting: false,
        }).setDepth(11);

        scene.spawnFx = function (key, x, y, scale) {
          if (!scene.anims.exists(key)) return;
          var sp = scene.add.sprite(x, y, key, 0).setDepth(12).setScale(scale || 1.4);
          sp.play(key);
          sp.once('animationcomplete', function () { sp.destroy(); });
        };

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
            fontFamily: 'Kanit, Sarabun, system-ui, sans-serif',
            fontSize: '28px',
            fontStyle: 'bold',
            color: color || '#fef08a',
            stroke: '#0f172a',
            strokeThickness: 6,
          }).setOrigin(0.5).setDepth(14);
          scene.tweens.add({
            targets: t,
            y: y - 62,
            alpha: 0,
            duration: 760,
            ease: 'Cubic.Out',
            onComplete: function () { t.destroy(); },
          });
        };
        scene.resetRound = function () {
          scene.heroContainer.setPosition(state.player.x, state.player.y).setScale(1, 1);
          scene.applySkin(state.skin);
        };

        if (state.charSheetImg) scene.applyCharacterSheet(state.charSheetImg);
      },
      update: function (_time, delta) {
        if (juiceHandle) juiceHandle.update(delta);
        var scene = this;
        var dt = Math.min(0.05, Math.max(0.001, (delta || 16) / 1000));
        stepSimulation(dt);

        // Smooth crossfade between 3 illustrated Sky-Realm Backdrops!
        var targetIdx = Math.max(0, Math.min(2, state.act - 1));
        for (var bi = 0; bi < scene.bgImgs.length; bi++) {
          var img = scene.bgImgs[bi];
          if (!img) continue;
          var want = bi === targetIdx ? 1 : 0;
          var cur = img.alpha;
          img.setAlpha(cur + (want - cur) * Math.min(1, dt * 2.5));
        }

        // Clean edge-to-edge illustrated sky backdrop (no side curtain seams)
        scene.corridorGfx.clear();

        // Render 2x Retina Cloud-Island Platforms & labels
        scene.worldGfx.clear();
        var usedPlats = 0;
        var usedLabels = 0;
        for (var i = 0; i < state.platforms.length; i++) {
          var pl = state.platforms[i];
          if (pl.broken) continue;

          var frameIdx = 0;
          if (pl.kind === 'safe') frameIdx = 1;
          else if (pl.kind === 'spring') frameIdx = 2;
          else if (state.hintActive && pl.kind === 'correct') frameIdx = 3;

          if (usedPlats < scene.platPool.length && scene.platPool[usedPlats]) {
            var psp = scene.platPool[usedPlats++];
            psp.setFrame(frameIdx);
            psp.setPosition(pl.x + pl.w / 2, pl.y + pl.h * 0.56);
            psp.setDisplaySize(pl.w + 20, pl.h + 30);
            psp.setVisible(true);
          } else {
            scene.worldGfx.fillStyle(0xfef3c7, 1);
            scene.worldGfx.fillRoundedRect(pl.x, pl.y, pl.w, pl.h, 14);
          }

          if (pl.value !== null && usedLabels < scene.labelPool.length) {
            var lb = scene.labelPool[usedLabels++];
            lb.setText(String(pl.value));
            lb.setPosition(pl.x + pl.w / 2, pl.y + pl.h * 0.42);
            lb.setVisible(true);
          } else if (pl.kind === 'spring' && usedLabels < scene.labelPool.length) {
            var sp = scene.labelPool[usedLabels++];
            sp.setText('▲▲');
            sp.setPosition(pl.x + pl.w / 2, pl.y + pl.h * 0.42);
            sp.setVisible(true);
          }
        }
        for (var up = usedPlats; up < scene.platPool.length; up++) {
          if (scene.platPool[up]) scene.platPool[up].setVisible(false);
        }
        for (var ul = usedLabels; ul < scene.labelPool.length; ul++) {
          scene.labelPool[ul].setVisible(false);
        }

        // Crumbling cloud shards
        for (var c = 0; c < state.crumbling.length; c++) {
          var sh = state.crumbling[c];
          scene.worldGfx.fillStyle(0xcbd5e1, Math.max(0, sh.life));
          scene.worldGfx.fillRoundedRect(sh.x + 8, sh.y, sh.w * 0.4, sh.h * 0.6, 8);
          scene.worldGfx.fillRoundedRect(sh.x + sh.w * 0.52, sh.y + 6, sh.w * 0.4, sh.h * 0.6, 8);
        }

        // Render 2x Retina Collectibles (Star-Coin / Shield / Sky Rocket)
        var usedItems = 0;
        for (var m = 0; m < state.items.length && usedItems < scene.itemPool.length; m++) {
          var it = state.items[m];
          if (!it.active) continue;
          var ic = scene.itemPool[usedItems++];
          if (ic.setFrame) {
            ic.setFrame(it.type === 'rocket' ? 2 : (it.type === 'shield' ? 1 : 0));
          }
          ic.setPosition(it.x, it.y + Math.sin(it.bob) * 7);
          ic.setVisible(true);
        }
        for (var ui = usedItems; ui < scene.itemPool.length; ui++) scene.itemPool[ui].setVisible(false);

        // Hero position + squash & stretch spring bounce + 4-Pose Action Selection
        var spVal = springScale.update(dt);
        var idleY = state.started ? state.player.y : (WORLD_H - 180 + Math.sin(performance.now() * 0.004) * 12);
        scene.heroContainer.setPosition(state.player.x, idleY);
        var flipX = state.player.facingRight ? 1 : -1;
        scene.heroContainer.setScale(flipX * spVal.sx, spVal.sy);

        // Shield / Rocket / Fever Aura
        scene.shieldGfx.clear();
        if (state.rocketTimer > 0) {
          scene.shieldGfx.fillStyle(0xf97316, 0.28);
          scene.shieldGfx.lineStyle(3.5, 0xfef08a, 0.95);
          scene.shieldGfx.fillCircle(0, 0, 50);
          scene.shieldGfx.strokeCircle(0, 0, 50);
        } else if (state.shield) {
          scene.shieldGfx.fillStyle(0x38bdf8, 0.24);
          scene.shieldGfx.lineStyle(3, 0x7dd3fc, 0.92);
          scene.shieldGfx.fillCircle(0, 0, 44);
          scene.shieldGfx.strokeCircle(0, 0, 44);
        } else if (state.fever) {
          scene.shieldGfx.fillStyle(0xfacc15, 0.22);
          scene.shieldGfx.lineStyle(2.5, 0xfef08a, 0.85);
          scene.shieldGfx.fillCircle(0, 0, 46);
          scene.shieldGfx.strokeCircle(0, 0, 46);
        }

        if (scene.heroSprite && state.charSheetCfg && K && typeof K.characterFrameRect === 'function') {
          var frameIdxC = K.pickCharacterFrame({
            vx: state.player.vx / 80,
            vy: state.player.vy / 80,
            onGround: state.player.coyoteTimer > 0,
            animTime: state.player.animTime,
          }, { anim: state.charSheetCfg.anim });
          var rect = K.characterFrameRect(frameIdxC, state.charSheetCfg);
          scene.heroSprite.setCrop(rect.sx, rect.sy, rect.fw, rect.fh);
        } else if (scene.heroSkinSprite) {
          var pose = 0;
          if (state.rocketTimer > 0 || state.fever) pose = 3;
          else if (state.player.isGliding) pose = 2;
          else if (state.player.vy > 80) pose = 1;
          else pose = 0;
          scene.heroSkinSprite.setFrame(pose);
        }
      },
    };
  }

  function getSkinAssetKey(skinId) {
    var list = CFG.SKINS || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === skinId) return list[i].assetKey;
    }
    return 'mj-hero-sky';
  }

  function bootPhaser() {
    var mountEl = $('phaserMount');
    var headlessBoard = $('headlessBoard');
    if (KP && !KP.isHeadlessStub() && window.Phaser && window.Phaser.Game && mountEl) {
      var phaserCfg = KP.createConfig({
        parent: mountEl,
        width: WORLD_W,
        height: WORLD_H,
        backgroundColor: CFG.BACKGROUND_COLOR || '#0284c7',
        physics: { default: 'arcade', arcade: { gravity: { y: 0 }, fps: 60, fixedStep: true } },
        scene: [createPhaserScene()],
      });
      phaserGame = new window.Phaser.Game(phaserCfg);
      if (headlessBoard) headlessBoard.hidden = true;
    } else if (headlessBoard) {
      headlessBoard.hidden = false;
    }
  }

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
      subtitle: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์ • โรงเรียนบ้านคำไผ่',
      instructions: 'คำชี้แจง: ให้นักเรียนหาผลลัพธ์ของแต่ละข้อให้ถูกต้องและแม่นยำ',
      items: items,
      itemCount: 20,
      includeAnswerKey: true,
    });
  }

  if (window.KampaiVersus && typeof window.KampaiVersus.create === 'function') {
    vs = window.KampaiVersus.create({
      duration: CFG.DURATION_SEC || 90,
      title: CFG.TITLE || 'Math Jumper',
      rankBy: 'score',
      onPlay: function (info) {
        var m = (info && info.mode === 'online') ? 'online' : 'versus';
        startRound(m, { rng: info && info.rng, player: info && info.player });
      },
      onEnd: function () { finishGame(true); },
    });
  }

  // ═══ UI SELECTORS & BINDINGS ═══
  function setGrade(grade, autoMode) {
    state.grade = grade;
    profile.selectedGrade = grade;
    Array.prototype.forEach.call(document.querySelectorAll('.grade-btn'), function (b) {
      b.classList.toggle('active', b.dataset.grade === grade);
    });
    if (autoMode !== false) {
      if (grade === 'p12') setMode('add');
      else if (grade === 'p34') setMode('mul');
      else setMode('mix');
    }
    saveLocalProfile();
  }

  function setMode(mode) {
    state.mathMode = mode;
    profile.selectedMode = mode;
    Array.prototype.forEach.call(document.querySelectorAll('.mode-chip'), function (b) {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
    saveLocalProfile();
  }

  function setDifficulty(level) {
    state.difficulty = level;
    profile.selectedDifficulty = level;
    Array.prototype.forEach.call(document.querySelectorAll('.diff-chip'), function (b) {
      b.classList.toggle('active', b.dataset.level === level);
    });
    saveLocalProfile();
  }

  function setSkin(skinId) {
    state.skin = skinId;
    profile.selectedSkin = skinId;
    Array.prototype.forEach.call(document.querySelectorAll('.skin-chip'), function (b) {
      b.classList.toggle('active', b.dataset.skin === skinId);
    });
    if (activeScene && typeof activeScene.applySkin === 'function') activeScene.applySkin(skinId);
    saveLocalProfile();
  }

  function applyProfileToMenu() {
    setGrade(profile.selectedGrade || 'p34', false);
    setMode(profile.selectedMode || 'mul');
    setDifficulty(profile.selectedDifficulty || 'easy');
    setSkin(profile.selectedSkin || 'sky');
    updateCloudStrip();
  }

  Array.prototype.forEach.call(document.querySelectorAll('.grade-btn'), function (b) {
    b.addEventListener('click', function () { soundCall('click'); setGrade(b.dataset.grade, true); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.mode-chip'), function (b) {
    b.addEventListener('click', function () { soundCall('click'); setMode(b.dataset.mode); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.diff-chip'), function (b) {
    b.addEventListener('click', function () { soundCall('click'); setDifficulty(b.dataset.level); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.skin-chip'), function (b) {
    b.addEventListener('click', function () { soundCall('click'); setSkin(b.dataset.skin); });
  });
  $('equation-mode').addEventListener('change', function (e) {
    state.isEquationMode = Boolean(e.target.checked);
  });

  $('btnStart').addEventListener('click', function () { soundCall('click'); startRound('solo', {}); });
  $('btnPractice').addEventListener('click', function () { soundCall('click'); startRound('practice', {}); });
  $('btnRestart').addEventListener('click', function () {
    soundCall('click');
    startRound(state.mode === 'practice' ? 'practice' : 'solo', {});
  });
  $('btnMenu').addEventListener('click', function () { soundCall('click'); returnToMenu(); });
  $('btnHome').addEventListener('click', function () { if (K && K.goHome) K.goHome(); });
  $('btnOverHome').addEventListener('click', function () { if (K && K.goHome) K.goHome(); });
  $('btnPause').addEventListener('click', function () { soundCall('click'); togglePause(); });
  $('btnResume').addEventListener('click', function () { soundCall('click'); togglePause(); });
  $('btnPauseRestart').addEventListener('click', function () { soundCall('click'); startRound(state.mode === 'practice' ? 'practice' : 'solo', {}); });
  $('btnPauseMenu').addEventListener('click', function () { soundCall('click'); returnToMenu(); });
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
    if ((e.code === 'KeyP' || e.code === 'Escape') && state.started && !state.ended) {
      togglePause();
    }
  });
  window.addEventListener('keyup', function (e) {
    if (e.code === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = false;
    if (e.code === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = false;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.key === 'w' || e.key === 'W') state.keys.jump = false;
  });

  document.addEventListener('visibilitychange', function () {
    state.pausedByVis = document.hidden;
    try {
      if (K && K.sound) {
        if (document.hidden && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
        else if (!document.hidden && state.started && !state.paused && typeof K.sound.bgmStart === 'function') K.sound.bgmStart(CFG.BGM_PRESET || 'adventure');
      }
    } catch (_) {}
  });

  window.addEventListener('kampai:projector:next', function () {
    if (state.started && !state.ended) nextQuestion();
  });
  window.addEventListener('kampai:projector:flip', function () {
    if (state.started && !state.ended) state.hintActive = true;
  });

  // Boot SDK, Profile, Audio v2 & Phaser 3
  loadLocalProfile();
  applyProfileToMenu();
  if (window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.mountToggles === 'function') window.KAMPAI.sound.mountToggles();
  if (window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.defaultBgm === 'function') window.KAMPAI.sound.defaultBgm(CFG.BGM_PRESET || 'adventure');
  bootPhaser();
  if (K && typeof K.onReady === 'function') {
    K.onReady(function (sdk) {
      renderLeaderboard('scoreList', K.leaderboard);
      if (sdk && sdk.rpg && sdk.rpg.save_state) mergeCloudProfile(sdk.rpg);
      loadHeroSprite();
    });
  }
})();
