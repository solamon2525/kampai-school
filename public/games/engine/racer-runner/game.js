/* Racer Runner Phaser 3 Genre Engine v2.0.0 — plain script IIFE */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);
  root.KampaiEngines = root.KampaiEngines || {};

  var WORLD_W = 1280;
  var WORLD_H = 720;
  var LANE_CENTERS = [420, 640, 860];
  var PLAYER_Y = 548;
  var GATE_HIT_Y = 516;
  var GATE_COLORS = [0x0ea5e9, 0x6366f1, 0x10b981];
  var RIVAL_COLORS = [0xf97316, 0xec4899, 0x22d3ee, 0xa855f7];

  var activeInstance = null;

  function mergeConfig(custom) {
    var base = root.GAME_CONFIG || {};
    var out = {
      SLUG: 'racer-runner',
      TITLE: 'เทอร์โบรันเนอร์',
      SUBTITLE: 'เปลี่ยนเลนด้วย A/D, ลูกศรซ้าย-ขวา, ปัดหน้าจอ หรือปุ่ม 3 เลนเพื่อพุ่งผ่านประตูคำตอบที่ถูกต้อง!',
      WIDTH: WORLD_W,
      HEIGHT: WORLD_H,
      DURATION_SEC: 60,
      LIVES: 4,
      POINTS_PER_CORRECT: 20,
      FEVER_THRESHOLD: 4,
      MAX_RETRIES: 2,
      BASE_SPEED: 220,
      ACT_SPEED_STEP: 45,
      TURBO_BONUS_SPEED: 140,
      EXPLAIN_MS: 2600,
      BGM_PRESET: 'adventure',
      BACKGROUND_COLOR: '#161b33',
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
      var opts = Array.isArray(it.options) ? it.options.map(String) : [];
      var answer = it.answer != null ? String(it.answer) : (opts[0] || '');
      return {
        id: it.id != null ? String(it.id) : 'rr-item-' + idx,
        prompt: it.prompt != null ? String(it.prompt) : '?',
        options: opts,
        answer: answer,
        difficulty: Number(it.difficulty) || 1,
        explain: it.explain != null ? String(it.explain) : (it.hint != null ? String(it.hint) : ''),
      };
    });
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

  function buildThreeLaneOptions(item, rng) {
    var opts = (item.options || []).slice();
    var ans = String(item.answer || '');
    if (opts.indexOf(ans) === -1 && ans) opts.unshift(ans);
    var distractors = opts.filter(function (o) { return o !== ans; });
    distractors = shuffleWithRng(distractors, rng).slice(0, 2);
    var three = [ans].concat(distractors);
    while (three.length < 3) three.push('—');
    return shuffleWithRng(three, rng);
  }

  function soundCall(name, arg) {
    try {
      var K = root.KAMPAI;
      if (K && K.sound && typeof K.sound[name] === 'function') K.sound[name](arg);
    } catch (e) { /* audio never blocks gameplay */ }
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
    var KP = root.KampaiPhaser || null;
    var J = root.KampaiJuice || null;
    var K = root.KAMPAI || null;

    var mountEl = doc.getElementById('phaserMount');
    var headlessBoard = doc.getElementById('headlessBoard');
    var hud = doc.getElementById('hud');
    var scoreEl = doc.getElementById('scoreVal');
    var speedEl = doc.getElementById('speedVal');
    var actEl = doc.getElementById('actVal');
    var streakPill = doc.getElementById('streakPill');
    var streakEl = doc.getElementById('streakVal');
    var timeEl = doc.getElementById('timeVal');
    var lifeEl = doc.getElementById('lifeVal');
    var qPromptEl = doc.getElementById('qPrompt');
    var rivalStrip = doc.getElementById('rivalStrip');
    var explainBanner = doc.getElementById('explainBanner');
    var laneControls = doc.getElementById('laneControls');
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
      score: 0,
      lives: cfg.LIVES,
      timeLeft: cfg.DURATION_SEC,
      act: 1,
      lane: 1,
      streak: 0,
      maxStreak: 0,
      correct: 0,
      wrong: 0,
      masteryPct: 0,
      fever: false,
      turboTimer: 0,
      stumbleTimer: 0,
      lastExplain: '',
      currentSpeed: cfg.BASE_SPEED,
      gateY: 165,
      gateResolved: false,
      currentItem: null,
      laneOptions: ['', '', ''],
      masteryLoop: null,
      rng: Math.random,
      rivals: [],
      rivalMaxScore: 100,
      destroyed: false,
    };

    var explainTimer = null;
    var timerId = null;
    var vs = null;
    var phaserGame = null;
    var activeScene = null;
    var juiceHandle = null;
    var cleanupFns = [];
    var swipeStartX = null;
    var leftWasDown = false;
    var rightWasDown = false;

    function on(target, ev, fn, opts) {
      if (!target || typeof target.addEventListener !== 'function') return;
      target.addEventListener(ev, fn, opts);
      cleanupFns.push(function () { target.removeEventListener(ev, fn, opts); });
    }

    function clearExplain() {
      if (explainTimer) {
        clearTimeout(explainTimer);
        explainTimer = null;
      }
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
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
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
        if (!phaserGame) pollInput(null, null);
        syncOpponents();
        updateHud();
      }, 100);
    }

    function computeSpeedKmh() {
      return Math.round(state.currentSpeed * 0.55);
    }

    function updateLaneButtons() {
      for (var i = 0; i < 3; i++) {
        var btn = doc.getElementById('btnLane' + i);
        if (!btn) continue;
        btn.classList.toggle('active', state.lane === i);
        var opt = state.laneOptions[i];
        var arrows = ['◄ ', '▲ ', ' ►'];
        if (opt) {
          btn.textContent = i === 2 ? (opt + arrows[i]) : (arrows[i] + opt);
        } else {
          btn.textContent = i === 0 ? '◄ เลนซ้าย' : (i === 1 ? '▲ เลนกลาง' : 'เลนขวา ►');
        }
      }
    }

    function updateHud() {
      if (scoreEl) scoreEl.textContent = String(Math.round(state.score));
      if (speedEl) speedEl.textContent = String(computeSpeedKmh());
      if (actEl) actEl.textContent = String(state.act);
      if (timeEl) timeEl.textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
      if (lifeEl) lifeEl.textContent = String(Math.max(0, state.lives));
      if (streakPill && streakEl) {
        streakEl.textContent = String(state.streak);
        streakPill.hidden = state.streak < 2;
        streakPill.classList.toggle('fever', state.fever);
      }
      if (qPromptEl) {
        var prefix = state.fever ? '🔥 TURBO FEVER ×2 • ' : '';
        qPromptEl.textContent = state.currentItem ? (prefix + state.currentItem.prompt) : 'พร้อมพุ่ง!';
        qPromptEl.classList.toggle('fever', state.fever);
      }
      updateLaneButtons();
    }

    function updateBgmByState() {
      if (state.fever) soundCall('setBgmIntensity', 1);
      else if (state.act === 3) soundCall('setBgmIntensity', 0.85);
      else if (state.act === 2) soundCall('setBgmIntensity', 0.65);
      else soundCall('setBgmIntensity', 0.45);
    }

    function syncOpponents() {
      var raw = [];
      try {
        if (vs && typeof vs.opponents === 'function') raw = vs.opponents() || [];
      } catch (e) { raw = []; }

      var rivals = [];
      var maxScore = Math.max(100, state.score);
      var i;
      for (i = 0; i < raw.length; i++) {
        if (!raw[i] || raw[i].me) continue;
        var val = typeof raw[i].v === 'number' ? raw[i].v : Number(raw[i].score || 0);
        if (val > maxScore) maxScore = val;
      }
      state.rivalMaxScore = maxScore;

      // KampaiMatch.opponents() already interpolates via KampaiNet — no double buffering.
      var rivalIdx = 0;
      for (i = 0; i < raw.length; i++) {
        var opp = raw[i];
        if (!opp || opp.me) continue;
        var id = String(opp.id || ('rival-' + rivalIdx));
        var interpV = typeof opp.v === 'number' ? opp.v : Number(opp.score || 0);
        var targetProgress = Math.max(0, Math.min(1, interpV / maxScore));
        rivals.push({
          id: id,
          name: String(opp.name || 'คู่แข่ง'),
          score: Math.round(Number(opp.score || 0)),
          v: interpV,
          progress: targetProgress,
          targetProgress: targetProgress,
          lane: rivalIdx % 3,
          color: RIVAL_COLORS[rivalIdx % RIVAL_COLORS.length],
        });
        rivalIdx += 1;
      }
      state.rivals = rivals;

      if (rivalStrip) {
        if (rivals.length === 0) {
          rivalStrip.hidden = true;
          rivalStrip.innerHTML = '';
        } else {
          rivalStrip.hidden = false;
          rivalStrip.textContent = '';
          for (var r = 0; r < rivals.length; r++) {
            var chip = doc.createElement('span');
            chip.className = 'rival-chip';
            chip.textContent = '🏎️ ' + rivals[r].name + ': ' + rivals[r].score;
            rivalStrip.appendChild(chip);
          }
        }
      }
      if (activeScene && typeof activeScene.syncRivalSprites === 'function') {
        activeScene.syncRivalSprites(rivals);
      }
      return rivals;
    }

    function pollInput(scene, cursors) {
      if (!state.playing || state.paused || state.ended) {
        leftWasDown = false;
        rightWasDown = false;
        return;
      }
      var input = (root.KampaiPhaser && typeof root.KampaiPhaser.readInput === 'function')
        ? root.KampaiPhaser.readInput(scene, cursors)
        : {
            left: Boolean(cursors && cursors.left && cursors.left.isDown),
            right: Boolean(cursors && cursors.right && cursors.right.isDown),
          };
      var leftDown = Boolean(input.left || (scene && scene.keyA && scene.keyA.isDown));
      var rightDown = Boolean(input.right || (scene && scene.keyD && scene.keyD.isDown));
      if (leftDown && !leftWasDown) shiftLane(-1);
      if (rightDown && !rightWasDown) shiftLane(1);
      leftWasDown = leftDown;
      rightWasDown = rightDown;
    }

    function setLane(nextLane) {
      var clamped = Math.max(0, Math.min(2, Number(nextLane) | 0));
      if (state.lane !== clamped) {
        state.lane = clamped;
        soundCall('click');
        updateLaneButtons();
      }
    }

    function shiftLane(delta) {
      setLane(state.lane + delta);
    }

    function pullNextItem() {
      if (state.masteryLoop) {
        state.currentItem = state.masteryLoop.next();
      } else {
        var fallbackIdx = state.correct + state.wrong;
        state.currentItem = fallbackIdx < items.length ? items[fallbackIdx] : null;
      }
      if (!state.currentItem) {
        state.laneOptions = ['', '', ''];
        updateHud();
        return false;
      }
      state.act = state.currentItem.act || state.act || 1;
      state.laneOptions = buildThreeLaneOptions(state.currentItem, state.rng);
      state.gateY = 165;
      state.gateResolved = false;
      updateHud();
      updateBgmByState();
      if (activeScene && typeof activeScene.syncGates === 'function') {
        activeScene.syncGates();
      }
      return true;
    }

    function answerOption(optionText, hitLane) {
      if (!state.playing || state.ended || !state.currentItem) {
        return { correct: false, streak: state.streak, fever: state.fever, reQueued: false, explanation: '' };
      }
      var item = state.currentItem;
      var chosen = String(optionText);
      var isCorrect = chosen === String(item.answer);
      var laneIdx = typeof hitLane === 'number' ? Math.max(0, Math.min(2, hitLane)) : state.lane;
      var fxX = LANE_CENTERS[laneIdx];
      var fxY = PLAYER_Y - 24;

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
        state.turboTimer = state.fever ? 1.4 : 0.9;
        state.stumbleTimer = 0;
        clearExplain();

        var tier = state.fever ? 'large' : 'medium';
        if (juiceHandle) juiceHandle.feedback(tier, { color: state.fever ? '#facc15' : '#4ade80' });
        else if (J && typeof J.feedback === 'function') J.feedback(tier, { color: state.fever ? '#facc15' : '#4ade80' });

        if (activeScene && typeof activeScene.burstAt === 'function') {
          activeScene.burstAt(fxX, fxY, state.fever ? 0xfacc15 : 0x38bdf8, state.fever ? 26 : 16);
          activeScene.floatText(fxX, fxY - 26, '+' + delta + ' TURBO!', state.fever ? '#fef08a' : '#7dd3fc');
        }
        soundCall('powerup');
        if (state.streak >= 2) soundCall('streak', state.streak);
        if (vs && typeof vs.report === 'function') vs.report(Math.round(state.score), { correct: state.correct });
      } else {
        state.wrong += 1;
        state.lives -= 1;
        state.turboTimer = 0;
        state.stumbleTimer = 0.85;
        if (juiceHandle) juiceHandle.feedback('small', { color: '#fb7185' });
        else if (J && typeof J.feedback === 'function') J.feedback('small', { color: '#fb7185' });

        if (activeScene && typeof activeScene.burstAt === 'function') {
          activeScene.burstAt(fxX, fxY, 0xfb7185, 12);
          activeScene.floatText(fxX, fxY - 26, 'สะดุดนิดนึง!', '#fda4af');
          activeScene.stumbleCar();
        }
        soundCall('wrong');
        var explainText = mInfo.explanation || item.explain || 'ลองดูคำตอบของข้อนี้อีกครั้งนะ';
        state.lastExplain = explainText;
        showExplain(explainText);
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

    function hideGameplayUI() {
      if (hud) hud.hidden = true;
      if (laneControls) laneControls.hidden = true;
      if (rivalStrip) rivalStrip.hidden = true;
    }

    function showSoloResult(finalScore, details, keepExplain) {
      if (finalScoreEl) finalScoreEl.textContent = String(finalScore);
      if (resultSlot) {
        var summary =
          'ตอบถูก ' + details.correct + ' ด่าน • พลาด ' + details.wrong +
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
      soundCall('bgmStop');
      if (!keepExplain) clearExplain();
      hideGameplayUI();
      leftWasDown = false;
      rightWasDown = false;

      if (activeScene && typeof activeScene.stopRoundVisuals === 'function') {
        activeScene.stopRoundVisuals();
      }
      if (fromVersusEnd) return;

      var finalScore = Math.round(state.score);
      var details = {
        mode: 'normal',
        correct: state.correct,
        wrong: state.wrong,
        maxStreak: state.maxStreak,
        masteryPct: Math.round(state.masteryPct),
        act: state.act,
      };
      if (vs && ((vs.finish && vs.finish(finalScore, details)) || vs.mode)) return;

      showSoloResult(finalScore, details, keepExplain);
      if (root.KAMPAI && typeof root.KAMPAI.submitScore === 'function') {
        if (typeof root.KAMPAI.setSlug === 'function') root.KAMPAI.setSlug(cfg.SLUG);
        root.KAMPAI.submitScore(finalScore, details);
      }
    }

    function startGame(rng) {
      if (state.destroyed) return;
      if (root.KAMPAI && typeof root.KAMPAI.beginRound === 'function') root.KAMPAI.beginRound();
      state.rng = typeof rng === 'function' ? rng : Math.random;
      state.playing = true;
      state.paused = false;
      state.ended = false;
      state.score = 0;
      state.lives = cfg.LIVES;
      state.timeLeft = cfg.DURATION_SEC;
      state.act = 1;
      state.lane = 1;
      state.streak = 0;
      state.maxStreak = 0;
      state.correct = 0;
      state.wrong = 0;
      state.masteryPct = 0;
      state.fever = false;
      state.turboTimer = 0;
      state.stumbleTimer = 0;
      state.lastExplain = '';
      state.currentSpeed = cfg.BASE_SPEED;
      state.gateY = 165;
      state.gateResolved = false;
      state.rivals = [];
      state.rivalMaxScore = 100;
      leftWasDown = false;
      rightWasDown = false;
      clearExplain();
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
      if (laneControls) laneControls.hidden = false;

      if (K && K.sound) {
        if (typeof K.sound.mountToggles === 'function') K.sound.mountToggles();
        if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(cfg.BGM_PRESET);
        if (typeof K.sound.bgmStart === 'function') K.sound.bgmStart(cfg.BGM_PRESET);
      }

      if (activeScene && typeof activeScene.resetRound === 'function') {
        activeScene.resetRound();
      }
      if (!pullNextItem()) {
        finishGame(false);
        return;
      }
      syncOpponents();
      startTimer();
    }

    function createPhaserScene() {
      var P = root.Phaser;
      if (!P || !P.Scene) return null;

      return {
        key: 'RacerRunnerScene',
        create: function () {
          var scene = this;
          activeScene = scene;

          if (root.KampaiPhaser && typeof root.KampaiPhaser.attachJuice === 'function') {
            juiceHandle = root.KampaiPhaser.attachJuice(scene);
          }

          // Procedural textures
          var g = scene.make.graphics({ x: 0, y: 0, add: false });
          g.fillStyle(0xffffff, 1);
          g.fillCircle(6, 6, 6);
          g.generateTexture('rr-spark', 12, 12);
          g.clear();

          // Player car sprite
          g.fillStyle(0x38bdf8, 1);
          g.lineStyle(4, 0xe0f2fe, 1);
          g.fillRoundedRect(4, 4, 68, 100, 18);
          g.strokeRoundedRect(4, 4, 68, 100, 18);
          g.fillStyle(0x0f172a, 1);
          g.fillRoundedRect(14, 24, 48, 26, 8);
          g.fillStyle(0xfef08a, 1);
          g.fillRoundedRect(10, 8, 16, 8, 3);
          g.fillRoundedRect(50, 8, 16, 8, 3);
          g.fillStyle(0xfb7185, 1);
          g.fillRoundedRect(10, 92, 16, 8, 3);
          g.fillRoundedRect(50, 92, 16, 8, 3);
          g.generateTexture('rr-car', 76, 108);
          g.clear();

          // Rival ghost car sprite
          g.fillStyle(0xffffff, 1);
          g.fillRoundedRect(4, 4, 56, 84, 15);
          g.fillStyle(0x1e293b, 0.8);
          g.fillRoundedRect(12, 20, 40, 22, 6);
          g.generateTexture('rr-rival', 64, 92);
          g.destroy();

          // Backdrop & 3-lane track
          scene.skyRect = scene.add.rectangle(WORLD_W / 2, WORLD_H / 2, WORLD_W, WORLD_H, 0x161b33);
          scene.add.rectangle(WORLD_W / 2, WORLD_H / 2, 720, WORLD_H, 0x1e293b);
          scene.add.rectangle(280, WORLD_H / 2, 16, WORLD_H, 0xfacc15);
          scene.add.rectangle(1000, WORLD_H / 2, 16, WORLD_H, 0xfacc15);

          // Scrolling dashed lane stripes
          scene.stripes = [];
          var row;
          for (row = 0; row < 10; row++) {
            var sy = row * 84;
            scene.stripes.push(scene.add.rectangle(530, sy, 8, 44, 0xcbd5e1, 0.65));
            scene.stripes.push(scene.add.rectangle(750, sy, 8, 44, 0xcbd5e1, 0.65));
          }

          // Speed lines for turbo/fever
          scene.speedLines = [];
          for (row = 0; row < 8; row++) {
            var lx = row % 2 === 0 ? 110 + row * 18 : 1070 + (row - 1) * 16;
            var line = scene.add.rectangle(lx, row * 110, 4, 64, 0x38bdf8, 0.45);
            line.setVisible(false);
            scene.speedLines.push(line);
          }

          // Answer gate containers (3 lanes)
          scene.gates = [];
          for (var i = 0; i < 3; i++) {
            var gx = LANE_CENTERS[i];
            var box = scene.add.rectangle(gx, 165, 196, 68, GATE_COLORS[i], 0.94).setStrokeStyle(4, 0xe0f2fe, 0.85);
            var label = scene.add.text(gx, 165, '', {
              fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
              fontSize: '26px',
              fontStyle: 'bold',
              color: '#ffffff',
              align: 'center',
              wordWrap: { width: 176 },
            }).setOrigin(0.5);
            box.setVisible(false);
            label.setVisible(false);
            scene.gates.push({ box: box, label: label });
          }

          // Rival ghost sprite map
          scene.rivalSprites = {};

          // Player car + aura
          scene.aura = scene.add.ellipse(LANE_CENTERS[1], PLAYER_Y + 4, 108, 128, 0xfacc15, 0.25);
          scene.aura.setVisible(false);
          scene.car = scene.physics.add.sprite(LANE_CENTERS[1], PLAYER_Y, 'rr-car');
          scene.car.setDepth(5);

          // Particle emitter (Phaser 3.88.2 API)
          scene.emitter = scene.add.particles(0, 0, 'rr-spark', {
            speed: { min: 100, max: 300 },
            scale: { start: 1.15, end: 0 },
            lifespan: 460,
            alpha: { start: 1, end: 0 },
            emitting: false,
          });

          scene.cursors = scene.input.keyboard.createCursorKeys();
          scene.keyA = scene.input.keyboard.addKey(P.Input.Keyboard.KeyCodes.A);
          scene.keyD = scene.input.keyboard.addKey(P.Input.Keyboard.KeyCodes.D);

          scene.leftWasDown = false;
          scene.rightWasDown = false;

          scene.burstAt = function (x, y, color, count) {
            if (!scene.emitter) return;
            scene.emitter.setParticleTint(color || 0x38bdf8);
            scene.emitter.explode(count || 14, x, y);
          };

          scene.floatText = function (x, y, text, color) {
            var txt = scene.add.text(x, y, text, {
              fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
              fontSize: '26px',
              fontStyle: 'bold',
              color: color || '#fef08a',
              stroke: '#0f172a',
              strokeThickness: 5,
            }).setOrigin(0.5).setDepth(10);
            scene.tweens.add({
              targets: txt,
              y: y - 62,
              alpha: 0,
              duration: 720,
              ease: 'Cubic.Out',
              onComplete: function () { txt.destroy(); },
            });
          };

          scene.stumbleCar = function () {
            if (!scene.car) return;
            scene.car.setTint(0xfb7185);
            scene.time.delayedCall(300, function () {
              if (scene.car && scene.car.active) scene.car.clearTint();
            });
          };

          scene.syncGates = function () {
            var visible = state.playing && !state.ended && state.currentItem;
            for (var gIdx = 0; gIdx < 3; gIdx++) {
              var gObj = scene.gates[gIdx];
              gObj.box.setVisible(Boolean(visible));
              gObj.label.setVisible(Boolean(visible));
              gObj.box.y = state.gateY;
              gObj.label.y = state.gateY;
              gObj.label.setText(state.laneOptions[gIdx] || '');
              gObj.box.setFillStyle(state.fever ? 0xd97706 : GATE_COLORS[gIdx], 0.94);
            }
          };

          scene.syncRivalSprites = function (rivals) {
            var keep = {};
            var denom = Math.max(100, state.rivalMaxScore || 100);
            var myProgress = Math.max(0, Math.min(1, state.score / denom));
            for (var rIdx = 0; rIdx < rivals.length; rIdx++) {
              var rv = rivals[rIdx];
              keep[rv.id] = true;
              var targetRelY = PLAYER_Y - (rv.targetProgress - myProgress) * 260;
              targetRelY = Math.max(200, Math.min(PLAYER_Y + 80, targetRelY));
              var rx = LANE_CENTERS[rv.lane];
              var entry = scene.rivalSprites[rv.id];
              if (!entry) {
                var spr = scene.add.sprite(rx, targetRelY, 'rr-rival');
                spr.setAlpha(0.72);
                spr.setTint(rv.color);
                spr.setDepth(3);
                var nm = scene.add.text(rx, targetRelY - 54, rv.name, {
                  fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
                  fontSize: '15px',
                  fontStyle: 'bold',
                  color: '#ffffff',
                  backgroundColor: '#0f172a',
                  padding: { x: 6, y: 2 },
                }).setOrigin(0.5).setDepth(4);
                entry = { sprite: spr, label: nm, targetY: targetRelY, targetX: rx };
                scene.rivalSprites[rv.id] = entry;
              } else {
                entry.targetY = targetRelY;
                entry.targetX = rx;
              }
              entry.sprite.setVisible(state.playing && !state.ended);
              entry.label.setVisible(state.playing && !state.ended);
            }
            Object.keys(scene.rivalSprites).forEach(function (id) {
              if (!keep[id]) {
                scene.rivalSprites[id].sprite.destroy();
                scene.rivalSprites[id].label.destroy();
                delete scene.rivalSprites[id];
              }
            });
          };

          scene.resetRound = function () {
            state.lane = 1;
            scene.car.setPosition(LANE_CENTERS[1], PLAYER_Y);
            scene.car.setAngle(0);
            scene.car.clearTint();
            scene.aura.setVisible(false);
            scene.syncRivalSprites([]);
            scene.syncGates();
          };

          scene.stopRoundVisuals = function () {
            for (var gIdx = 0; gIdx < 3; gIdx++) {
              scene.gates[gIdx].box.setVisible(false);
              scene.gates[gIdx].label.setVisible(false);
            }
            scene.aura.setVisible(false);
            for (var s = 0; s < scene.speedLines.length; s++) scene.speedLines[s].setVisible(false);
            scene.syncRivalSprites([]);
          };

          if (state.playing && !state.ended && state.currentItem) {
            scene.syncGates();
            scene.syncRivalSprites(state.rivals);
          }
        },
        update: function (_time, delta) {
          if (juiceHandle) juiceHandle.update(delta);
          var scene = this;
          var dt = Math.min(0.05, Math.max(0, (delta || 16) / 1000));

          if (!state.playing || state.paused || state.ended) return;

          // Unified edge-triggered input via KampaiPhaser.readInput + A/D keys
          pollInput(scene, scene.cursors);

          // Smooth 60fps rival ghost interpolation
          Object.keys(scene.rivalSprites).forEach(function (id) {
            var entry = scene.rivalSprites[id];
            if (!entry || !entry.sprite || !entry.sprite.visible) return;
            var ease = Math.min(1, dt * 8);
            entry.sprite.y += (entry.targetY - entry.sprite.y) * ease;
            entry.sprite.x += (entry.targetX - entry.sprite.x) * ease;
            entry.label.setPosition(entry.sprite.x, entry.sprite.y - 54);
          });

          // Speed pacing: Act 1 -> 2 -> 3 + Turbo / Fever surge + stumble slow
          if (state.turboTimer > 0) state.turboTimer = Math.max(0, state.turboTimer - dt);
          if (state.stumbleTimer > 0) state.stumbleTimer = Math.max(0, state.stumbleTimer - dt);
          var targetSpeed = cfg.BASE_SPEED + (state.act - 1) * cfg.ACT_SPEED_STEP;
          if (state.turboTimer > 0 || state.fever) targetSpeed += cfg.TURBO_BONUS_SPEED;
          if (state.stumbleTimer > 0) targetSpeed = Math.max(110, targetSpeed * 0.55);
          state.currentSpeed += (targetSpeed - state.currentSpeed) * Math.min(1, dt * 6);

          // Scroll road stripes & speed lines
          var scrollPx = state.currentSpeed * dt * 1.65;
          for (var i = 0; i < scene.stripes.length; i++) {
            var st = scene.stripes[i];
            st.y += scrollPx;
            if (st.y > WORLD_H + 40) st.y -= 10 * 84;
          }
          var showLines = state.turboTimer > 0 || state.fever;
          for (var sl = 0; sl < scene.speedLines.length; sl++) {
            var line = scene.speedLines[sl];
            line.setVisible(showLines);
            if (showLines) {
              line.y += scrollPx * 1.8;
              if (line.y > WORLD_H + 60) line.y = -60;
            }
          }

          // Smooth car lane slide + banking tilt
          var targetX = LANE_CENTERS[state.lane];
          var dx = targetX - scene.car.x;
          scene.car.x += dx * Math.min(1, dt * 14);
          scene.car.setAngle(Math.max(-14, Math.min(14, dx * 0.08)));

          scene.aura.setVisible(state.fever || state.turboTimer > 0);
          scene.aura.setPosition(scene.car.x, scene.car.y + 4);
          scene.aura.setFillStyle(state.fever ? 0xfacc15 : 0x38bdf8, 0.24);

          if (scene.skyRect) {
            scene.skyRect.setFillStyle(state.fever ? 0x2d1b06 : (state.act === 3 ? 0x2a1238 : (state.act === 2 ? 0x1e2554 : 0x161b33)));
          }

          // Advance answer gates downward
          if (state.currentItem && !state.gateResolved) {
            state.gateY += (state.currentSpeed * 0.52) * dt;
            scene.syncGates();
            if (state.gateY >= GATE_HIT_Y) {
              state.gateResolved = true;
              var chosenOpt = state.laneOptions[state.lane];
              answerOption(chosenOpt, state.lane);
            }
          }
        },
      };
    }

    // Boot Phaser 3 in real browsers; clean headless stub in JSDOM
    if (KP && !KP.isHeadlessStub() && root.Phaser && root.Phaser.Game && mountEl) {
      var sceneDef = createPhaserScene();
      var phaserCfg = KP.createConfig({
        parent: mountEl,
        width: cfg.WIDTH,
        height: cfg.HEIGHT,
        backgroundColor: cfg.BACKGROUND_COLOR,
        physics: { default: 'arcade', arcade: { gravity: { y: 0 }, fps: 60, fixedStep: true } },
        scene: [sceneDef],
      });
      phaserGame = new root.Phaser.Game(phaserCfg);
      if (headlessBoard) headlessBoard.hidden = true;
    } else if (headlessBoard) {
      headlessBoard.hidden = false;
    }

    // Wire KampaiVersus (Solo + Local 2P Hot-Seat + Online 1v1)
    if (root.KampaiVersus && typeof root.KampaiVersus.create === 'function') {
      vs = root.KampaiVersus.create({
        duration: cfg.DURATION_SEC,
        title: cfg.TITLE,
        rankBy: 'score',
        onPlay: function (info) { startGame(info && info.rng); },
        onEnd: function () { finishGame(true); },
        onOpponent: function () { syncOpponents(); },
      });
    }

    // Lane buttons, swipe, keyboard fallback (headless), and lifecycle hooks
    for (var li = 0; li < 3; li++) {
      (function (laneIndex) {
        on(doc.getElementById('btnLane' + laneIndex), 'click', function () {
          setLane(laneIndex);
        });
      })(li);
    }

    var stageEl = doc.getElementById('gameStage');
    on(stageEl, 'pointerdown', function (e) {
      if (!state.playing || state.ended) return;
      swipeStartX = e.clientX;
    });
    on(stageEl, 'pointerup', function (e) {
      if (swipeStartX === null || !state.playing || state.ended) return;
      var deltaX = e.clientX - swipeStartX;
      swipeStartX = null;
      if (deltaX < -36) shiftLane(-1);
      else if (deltaX > 36) shiftLane(1);
    });
    on(stageEl, 'pointercancel', function () {
      swipeStartX = null;
    });

    on(doc.getElementById('btnStart'), 'click', function () { startGame(); });
    on(doc.getElementById('btnVersus'), 'click', function () { if (vs && vs.openMenu) vs.openMenu(); });
    on(doc.getElementById('btnRetry'), 'click', function () { startGame(); });
    on(doc.getElementById('btnHome'), 'click', function () { if (root.KAMPAI && typeof root.KAMPAI.goHome === 'function') root.KAMPAI.goHome(); });
    on(doc.getElementById('btnFinishTest'), 'click', function () { finishGame(false); });

    on(doc, 'visibilitychange', function () {
      state.paused = Boolean(doc.hidden);
    });

    function destroy() {
      if (state.destroyed) return;
      state.destroyed = true;
      state.playing = false;
      stopTimer();
      soundCall('bgmStop');
      clearExplain();
      for (var i = 0; i < cleanupFns.length; i++) {
        try { cleanupFns[i](); } catch (e) { /* */ }
      }
      cleanupFns = [];
      if (juiceHandle && typeof juiceHandle.cleanup === 'function') {
        juiceHandle.cleanup();
        juiceHandle = null;
      }
      if (phaserGame && typeof phaserGame.destroy === 'function') {
        try { phaserGame.destroy(true); } catch (e) { /* */ }
        phaserGame = null;
      }
      activeScene = null;
      if (vs && typeof vs.leave === 'function') {
        try { vs.leave(false); } catch (e) { /* */ }
      }
    }

    var api = {
      start: startGame,
      restart: function () { startGame(state.rng); },
      finish: finishGame,
      setLane: setLane,
      shiftLane: shiftLane,
      answerOption: answerOption,
      pollInput: pollInput,
      syncOpponents: syncOpponents,
      destroy: destroy,
      getState: function () {
        return {
          playing: state.playing,
          ended: state.ended,
          score: Math.round(state.score),
          lives: state.lives,
          timeLeft: state.timeLeft,
          act: state.act,
          lane: state.lane,
          speed: computeSpeedKmh(),
          streak: state.streak,
          fever: state.fever,
          rivals: state.rivals.slice(),
          rivalMaxScore: state.rivalMaxScore,
          currentItem: state.currentItem,
          options: state.laneOptions.slice(),
        };
      },
    };
    activeInstance = api;
    return api;
  }

  root.KampaiEngines.RacerRunner = {
    slug: 'racer-runner',
    mount: mount,
  };

  function autoBoot() {
    if (root.__KAMPAI_SUPPRESS_AUTO_MOUNT__) return;
    mount(root.GAME_CONFIG, root.GAME_DATA);
  }

  if (!root.__KAMPAI_SUPPRESS_AUTO_MOUNT__) {
    if (root.KAMPAI && typeof root.KAMPAI.onReady === 'function') {
      root.KAMPAI.onReady(autoBoot);
    } else if (root.document && root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', autoBoot, { once: true });
    } else {
      autoBoot();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
