/* Top-Down Arena Phaser 3 Genre Engine v2.0.0 — plain script IIFE */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);
  root.KampaiEngines = root.KampaiEngines || {};

  var ARENA_W = 1280;
  var ARENA_H = 720;
  var PLAY_MIN_X = 76;
  var PLAY_MAX_X = 1204;
  var PLAY_MIN_Y = 166;
  var PLAY_MAX_Y = 632;

  var ORB_PALETTE = [0x0ea5e9, 0x10b981, 0xf59e0b, 0x8b5cf6];
  var activeInstance = null;

  function mergeConfig(custom) {
    var base = root.GAME_CONFIG || {};
    var out = {
      SLUG: 'top-down-arena',
      TITLE: 'อารีน่าพิชิตโจทย์',
      SUBTITLE: 'ขยับด้วย WASD / ลูกศร / ปุ่มสัมผัส แล้วชนหรือยิงลูกบอลคำตอบที่ตรงกับโจทย์!',
      WIDTH: ARENA_W,
      HEIGHT: ARENA_H,
      DURATION_SEC: 60,
      LIVES: 4,
      POINTS_PER_CORRECT: 20,
      FEVER_THRESHOLD: 4,
      MAX_RETRIES: 2,
      PLAYER_SPEED: 340,
      BOLT_SPEED: 760,
      EXPLAIN_MS: 2600,
      BGM_PRESET: 'arcade',
      BACKGROUND_COLOR: '#0b192c',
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
      var opts = Array.isArray(it.options) ? it.options.map(function (o) { return String(o); }) : [];
      return {
        id: it.id != null ? String(it.id) : 'item-' + idx,
        prompt: it.prompt != null ? String(it.prompt) : '?',
        options: opts,
        answer: it.answer != null ? String(it.answer) : (opts[0] != null ? String(opts[0]) : ''),
        difficulty: Number(it.difficulty) || 1,
        explain: it.explain != null ? String(it.explain) : (it.hint != null ? String(it.hint) : ''),
      };
    });
  }

  function buildFourOrbOptions(item, rng) {
    if (!item) return [];
    var rawOpts = Array.isArray(item.options) ? item.options.filter(function (o) { return o !== '' && o != null; }).map(String) : [];
    var ans = item.answer != null ? String(item.answer) : '';
    if (!rawOpts.length && !ans) return [];
    var dedup = [];
    for (var i = 0; i < rawOpts.length; i++) {
      if (dedup.indexOf(rawOpts[i]) === -1) dedup.push(rawOpts[i]);
    }
    if (ans && dedup.indexOf(ans) === -1) dedup.unshift(ans);
    var distractors = dedup.filter(function (o) { return o !== ans; });
    distractors = shuffleWithRng(distractors, rng).slice(0, ans ? 3 : 4);
    var chosen = ans ? [ans].concat(distractors) : distractors;
    return shuffleWithRng(chosen, rng);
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
    var waveEl = doc.getElementById('waveVal');
    var streakPill = doc.getElementById('streakPill');
    var streakEl = doc.getElementById('streakVal');
    var timeEl = doc.getElementById('timeVal');
    var lifeEl = doc.getElementById('lifeVal');
    var qPromptEl = doc.getElementById('qPrompt');
    var explainBanner = doc.getElementById('explainBanner');
    var touchControls = doc.getElementById('touchControls');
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
      wave: 1,
      act: 1,
      streak: 0,
      maxStreak: 0,
      correct: 0,
      wrong: 0,
      masteryPct: 0,
      fever: false,
      invuln: 0,
      lastExplain: '',
      fireCooldown: 0,
      aimX: 1,
      aimY: 0,
      currentItem: null,
      options: [],
      masteryLoop: null,
      rng: Math.random,
      destroyed: false,
    };

    var touchInput = { fire: false };
    var joyInput = { x: 0, y: 0, activePointerId: null };
    var joystickBase = doc.getElementById('joystickBase');
    var joystickKnob = doc.getElementById('joystickKnob');
    var explainTimer = null;
    var timerId = null;
    var vs = null;
    var phaserGame = null;
    var activeScene = null;
    var juiceHandle = null;
    var cleanupFns = [];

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
        updateHud();
      }, 100);
    }

    function updateHud() {
      if (scoreEl) scoreEl.textContent = String(Math.round(state.score));
      if (waveEl) waveEl.textContent = String(state.wave);
      if (timeEl) timeEl.textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
      if (lifeEl) lifeEl.textContent = String(Math.max(0, state.lives));
      if (streakPill && streakEl) {
        streakEl.textContent = String(state.streak);
        streakPill.hidden = state.streak < 2;
        streakPill.classList.toggle('fever', state.fever);
      }
      if (qPromptEl) {
        var prefix = state.fever ? '🔥 FEVER ×2 • ' : '';
        qPromptEl.textContent = state.currentItem ? (prefix + state.currentItem.prompt) : 'พร้อมลุย!';
        qPromptEl.classList.toggle('fever', state.fever);
      }
    }

    function updateBgmByState() {
      if (state.fever) soundCall('setBgmIntensity', 1);
      else if (state.act === 3) soundCall('setBgmIntensity', 0.85);
      else if (state.act === 2) soundCall('setBgmIntensity', 0.6);
      else soundCall('setBgmIntensity', 0.4);
    }

    function resetJoystick() {
      joyInput.x = 0;
      joyInput.y = 0;
      joyInput.activePointerId = null;
      if (joystickKnob && joystickKnob.style) {
        joystickKnob.style.transform = 'translate(0px, 0px)';
      }
    }

    function updateJoystickFromPoint(clientX, clientY) {
      if (!joystickBase || typeof joystickBase.getBoundingClientRect !== 'function') return;
      var rect = joystickBase.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var maxR = Math.max(20, (rect.width / 2) - 22);
      var dx = clientX - cx;
      var dy = clientY - cy;
      var dist = Math.hypot(dx, dy);
      if (dist > maxR && dist > 0) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      joyInput.x = Math.max(-1, Math.min(1, dx / maxR));
      joyInput.y = Math.max(-1, Math.min(1, dy / maxR));
      if (joystickKnob && joystickKnob.style) {
        joystickKnob.style.transform = 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px)';
      }
    }

    function pullNextItem() {
      if (state.masteryLoop) {
        state.currentItem = state.masteryLoop.next();
      } else {
        var fallbackIdx = state.correct + state.wrong;
        state.currentItem = fallbackIdx < items.length ? items[fallbackIdx] : null;
      }
      if (!state.currentItem) {
        state.options = [];
        updateHud();
        return false;
      }
      state.options = buildFourOrbOptions(state.currentItem, state.rng);
      if (!state.options.length) {
        state.currentItem = null;
        updateHud();
        return false;
      }
      state.act = state.currentItem.act || state.act || 1;
      state.wave = Math.max(1, state.correct + 1);
      state.invuln = Math.max(state.invuln, 0.4);
      updateHud();
      updateBgmByState();
      if (activeScene && typeof activeScene.spawnOrbs === 'function') {
        activeScene.spawnOrbs();
      }
      return true;
    }

    function answerOption(optionText, hitX, hitY) {
      if (!state.playing || state.ended || !state.currentItem) {
        return { correct: false, streak: state.streak, fever: state.fever, reQueued: false, explanation: '' };
      }
      var item = state.currentItem;
      var chosen = String(optionText);
      var isCorrect = chosen === String(item.answer);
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

      var fxX = typeof hitX === 'number' ? hitX : ARENA_W / 2;
      var fxY = typeof hitY === 'number' ? hitY : ARENA_H / 2;

      if (isCorrect) {
        var mult = state.fever ? 2 : 1;
        var delta = Math.round(cfg.POINTS_PER_CORRECT * mult);
        state.score += delta;
        state.correct += 1;
        clearExplain();
        var tier = state.fever ? 'large' : 'medium';
        if (juiceHandle) juiceHandle.feedback(tier, { color: state.fever ? '#facc15' : '#4ade80' });
        else if (J && typeof J.feedback === 'function') J.feedback(tier, { color: state.fever ? '#facc15' : '#4ade80' });

        if (activeScene && typeof activeScene.burstAt === 'function') {
          activeScene.burstAt(fxX, fxY, state.fever ? 0xfacc15 : 0x4ade80, state.fever ? 24 : 14);
          activeScene.floatText(fxX, fxY - 18, '+' + delta + (state.fever ? ' FEVER!' : ''), state.fever ? '#fef08a' : '#86efac');
        }
        if (state.streak >= 2) soundCall('streak', state.streak);
        else soundCall('correct');
        if (vs && typeof vs.report === 'function') vs.report(Math.round(state.score), { correct: state.correct });
      } else {
        state.wrong += 1;
        state.lives -= 1;
        state.invuln = 0.85;
        if (juiceHandle) juiceHandle.feedback('small', { color: '#fb7185' });
        else if (J && typeof J.feedback === 'function') J.feedback('small', { color: '#fb7185' });

        if (activeScene && typeof activeScene.burstAt === 'function') {
          activeScene.burstAt(fxX, fxY, 0xfb7185, 10);
          activeScene.floatText(fxX, fxY - 18, 'ลองใหม่อีกนิด!', '#fda4af');
          activeScene.stumbleHero();
        }
        soundCall('wrong');
        var explainText = mInfo.explanation || item.explain || 'ทบทวนโจทย์นี้อีกครั้งนะ';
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
      if (touchControls) touchControls.hidden = true;
    }

    function showSoloResult(finalScore, details, keepExplain) {
      if (finalScoreEl) finalScoreEl.textContent = String(finalScore);
      if (resultSlot) {
        var summary =
          'ตอบถูก ' + details.correct + ' ข้อ • พลาด ' + details.wrong +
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
      touchInput.fire = false;
      resetJoystick();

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
        wave: state.wave,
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
      state.wave = 1;
      state.act = 1;
      state.streak = 0;
      state.maxStreak = 0;
      state.correct = 0;
      state.wrong = 0;
      state.masteryPct = 0;
      state.fever = false;
      state.invuln = 0.4;
      state.lastExplain = '';
      state.fireCooldown = 0;
      state.aimX = 1;
      state.aimY = 0;
      resetJoystick();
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
      if (touchControls) touchControls.hidden = false;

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
      startTimer();
    }

    function createPhaserScene() {
      var P = root.Phaser;
      if (!P || !P.Scene) return null;

      return {
        key: 'TopDownArenaScene',
        create: function () {
          var scene = this;
          activeScene = scene;

          if (root.KampaiPhaser && typeof root.KampaiPhaser.attachJuice === 'function') {
            juiceHandle = root.KampaiPhaser.attachJuice(scene);
          }

          // Procedural textures (zero external PNG/asset requests)
          var g = scene.make.graphics({ x: 0, y: 0, add: false });
          g.fillStyle(0xffffff, 1);
          g.fillCircle(6, 6, 6);
          g.generateTexture('tda-spark', 12, 12);
          g.clear();

          g.fillStyle(0x38bdf8, 1);
          g.lineStyle(5, 0xe0f2fe, 1);
          g.fillCircle(32, 32, 28);
          g.strokeCircle(32, 32, 26);
          g.fillStyle(0x0ea5e9, 1);
          g.fillTriangle(56, 32, 18, 14, 18, 50);
          g.fillStyle(0xfacc15, 1);
          g.fillCircle(34, 32, 7);
          g.generateTexture('tda-hero', 64, 64);
          g.clear();

          g.fillStyle(0xffffff, 1);
          g.fillCircle(42, 42, 40);
          g.generateTexture('tda-orb-base', 84, 84);
          g.clear();

          g.fillStyle(0xfef08a, 1);
          g.fillRoundedRect(0, 0, 22, 10, 5);
          g.generateTexture('tda-bolt', 22, 10);
          g.destroy();

          // Background arena & subtle tactical grid
          scene.bgRect = scene.add.rectangle(ARENA_W / 2, ARENA_H / 2, ARENA_W, ARENA_H, 0x0b192c);
          var grid = scene.add.graphics();
          grid.lineStyle(1, 0x38bdf8, 0.14);
          var gx;
          for (gx = 80; gx < ARENA_W; gx += 80) grid.lineBetween(gx, 140, gx, ARENA_H - 40);
          var gy;
          for (gy = 140; gy < ARENA_H - 40; gy += 80) grid.lineBetween(40, gy, ARENA_W - 40, gy);

          grid.lineStyle(3, 0x2dd4bf, 0.35);
          grid.strokeRoundedRect(46, 142, ARENA_W - 92, ARENA_H - 188, 28);
          grid.lineStyle(2, 0x38bdf8, 0.2);
          grid.strokeCircle(ARENA_W / 2, 400, 175);

          scene.physics.world.setBounds(PLAY_MIN_X - 24, PLAY_MIN_Y - 24, PLAY_MAX_X - PLAY_MIN_X + 48, PLAY_MAX_Y - PLAY_MIN_Y + 48);

          // Fever aura ring under hero
          scene.aura = scene.add.circle(ARENA_W / 2, 420, 44, 0xfacc15, 0.22);
          scene.aura.setVisible(false);

          // Player hero sprite
          scene.hero = scene.physics.add.sprite(ARENA_W / 2, 420, 'tda-hero');
          scene.hero.setCollideWorldBounds(true);
          scene.hero.setCircle(24, 8, 8);
          scene.hero.setDamping(true);
          scene.hero.setDrag(0.08);
          scene.hero.setMaxVelocity(cfg.PLAYER_SPEED);

          // Particles (Phaser 3.88.2 API)
          scene.emitter = scene.add.particles(0, 0, 'tda-spark', {
            speed: { min: 90, max: 290 },
            scale: { start: 1.1, end: 0 },
            lifespan: 460,
            alpha: { start: 1, end: 0 },
            emitting: false,
          });

          scene.orbsGroup = scene.physics.add.group();
          scene.boltsGroup = scene.physics.add.group();
          scene.orbEntries = [];

          scene.cursors = scene.input.keyboard.createCursorKeys();
          scene.wasd = scene.input.keyboard.addKeys({
            up: P.Input.Keyboard.KeyCodes.W,
            down: P.Input.Keyboard.KeyCodes.S,
            left: P.Input.Keyboard.KeyCodes.A,
            right: P.Input.Keyboard.KeyCodes.D,
            space: P.Input.Keyboard.KeyCodes.SPACE,
          });

          scene.input.on('pointerdown', function (pointer) {
            if (!state.playing || state.ended || state.paused) return;
            var dx = pointer.worldX - scene.hero.x;
            var dy = pointer.worldY - scene.hero.y;
            var len = Math.hypot(dx, dy);
            if (len > 10) {
              state.aimX = dx / len;
              state.aimY = dy / len;
              scene.hero.setRotation(Math.atan2(state.aimY, state.aimX));
              scene.fireBolt(state.aimX, state.aimY);
            }
          });

          scene.physics.add.overlap(scene.hero, scene.orbsGroup, function (_hero, orbSprite) {
            if (!state.playing || state.ended || state.invuln > 0) return;
            if (!orbSprite.active) return;
            var opt = orbSprite.getData('optionText');
            var ox = orbSprite.x;
            var oy = orbSprite.y;
            orbSprite.disableBody(true, true);
            answerOption(opt, ox, oy);
          });

          scene.physics.add.overlap(scene.boltsGroup, scene.orbsGroup, function (bolt, orbSprite) {
            if (!state.playing || state.ended || !bolt.active || !orbSprite.active) return;
            var opt = orbSprite.getData('optionText');
            var ox = orbSprite.x;
            var oy = orbSprite.y;
            bolt.destroy();
            orbSprite.disableBody(true, true);
            answerOption(opt, ox, oy);
          });

          scene.burstAt = function (x, y, color, count) {
            if (!scene.emitter) return;
            scene.emitter.setParticleTint(color || 0xfacc15);
            scene.emitter.explode(count || 12, x, y);
          };

          scene.floatText = function (x, y, text, color) {
            var txt = scene.add.text(x, y, text, {
              fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
              fontSize: '26px',
              fontStyle: 'bold',
              color: color || '#fef08a',
              stroke: '#09111f',
              strokeThickness: 5,
            }).setOrigin(0.5);
            scene.tweens.add({
              targets: txt,
              y: y - 56,
              alpha: 0,
              duration: 720,
              ease: 'Cubic.Out',
              onComplete: function () { txt.destroy(); },
            });
          };

          scene.stumbleHero = function () {
            if (!scene.hero) return;
            scene.hero.setTint(0xfb7185);
            scene.time.delayedCall(260, function () {
              if (scene.hero && scene.hero.active) scene.hero.clearTint();
            });
          };

          scene.clearOrbs = function () {
            for (var i = 0; i < scene.orbEntries.length; i++) {
              var e = scene.orbEntries[i];
              if (e.label && e.label.destroy) e.label.destroy();
              if (e.ring && e.ring.destroy) e.ring.destroy();
              if (e.sprite && e.sprite.destroy) e.sprite.destroy();
            }
            scene.orbEntries = [];
            scene.orbsGroup.clear(true, true);
          };

          scene.spawnOrbs = function () {
            scene.clearOrbs();
            if (!state.playing || state.ended || !state.options.length) return;
            state.invuln = Math.max(state.invuln, 0.4);
            var heroX = scene.hero ? scene.hero.x : ARENA_W / 2;
            var heroY = scene.hero ? scene.hero.y : 420;
            var minSafeDist = 140;
            var count = state.options.length;
            var baseRadius = 215;
            var baseSpeed = 48 + state.act * 28;
            for (var i = 0; i < count; i++) {
              var angle = (Math.PI * 2 * i) / count - Math.PI / 2;
              var ox = ARENA_W / 2 + Math.cos(angle) * baseRadius;
              var oy = 400 + Math.sin(angle) * (baseRadius * 0.72);
              var dxH = ox - heroX;
              var dyH = oy - heroY;
              var distH = Math.hypot(dxH, dyH);
              if (distH < minSafeDist) {
                var pushAng = distH > 1 ? Math.atan2(dyH, dxH) : angle;
                ox = Math.max(PLAY_MIN_X + 20, Math.min(PLAY_MAX_X - 20, heroX + Math.cos(pushAng) * 180));
                oy = Math.max(PLAY_MIN_Y + 20, Math.min(PLAY_MAX_Y - 20, heroY + Math.sin(pushAng) * 180));
                if (Math.hypot(ox - heroX, oy - heroY) < minSafeDist) {
                  ox = heroX > ARENA_W / 2 ? PLAY_MIN_X + 48 : PLAY_MAX_X - 48;
                  oy = heroY > 400 ? PLAY_MIN_Y + 48 : PLAY_MAX_Y - 48;
                }
              }
              var color = ORB_PALETTE[i % ORB_PALETTE.length];

              var ring = scene.add.circle(ox, oy, 46, color, 0.22).setStrokeStyle(3, 0xe2e8f0, 0.65);
              var sprite = scene.orbsGroup.create(ox, oy, 'tda-orb-base');
              sprite.setTint(color);
              sprite.setCircle(36, 6, 6);
              sprite.setCollideWorldBounds(true);
              sprite.setBounce(1, 1);
              sprite.setData('optionText', state.options[i]);
              var vx = Math.cos(angle + Math.PI / 2) * baseSpeed;
              var vy = Math.sin(angle + Math.PI / 2) * baseSpeed;
              sprite.setVelocity(vx, vy);

              var label = scene.add.text(ox, oy, state.options[i], {
                fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
                fontSize: state.options[i].length > 6 ? '22px' : '28px',
                fontStyle: 'bold',
                color: '#0f172a',
                align: 'center',
                wordWrap: { width: 100 },
              }).setOrigin(0.5);

              scene.orbEntries.push({ sprite: sprite, label: label, ring: ring });
            }
          };

          scene.fireBolt = function (dx, dy) {
            if (state.fireCooldown > 0 || !state.playing || state.ended) return;
            state.fireCooldown = state.fever ? 0.16 : 0.26;
            var bolt = scene.boltsGroup.create(scene.hero.x + dx * 32, scene.hero.y + dy * 32, 'tda-bolt');
            bolt.setRotation(Math.atan2(dy, dx));
            bolt.setVelocity(dx * cfg.BOLT_SPEED, dy * cfg.BOLT_SPEED);
            bolt.setCollideWorldBounds(false);
            scene.time.delayedCall(1200, function () { if (bolt && bolt.active) bolt.destroy(); });
            soundCall('click');
          };

          scene.resetRound = function () {
            scene.hero.setPosition(ARENA_W / 2, 420);
            scene.hero.setVelocity(0, 0);
            scene.hero.setRotation(0);
            scene.hero.clearTint();
            scene.boltsGroup.clear(true, true);
            scene.clearOrbs();
            scene.aura.setVisible(false);
            if (scene.bgRect) scene.bgRect.setFillStyle(0x0b192c);
          };

          scene.stopRoundVisuals = function () {
            scene.clearOrbs();
            scene.boltsGroup.clear(true, true);
            if (scene.hero) scene.hero.setVelocity(0, 0);
            if (scene.aura) scene.aura.setVisible(false);
          };

          if (state.playing && !state.ended && state.options.length > 0) {
            scene.spawnOrbs();
          }
        },
        update: function (_time, delta) {
          if (juiceHandle) juiceHandle.update(delta);
          var scene = this;
          var dt = Math.min(0.05, Math.max(0, (delta || 16) / 1000));

          if (state.invuln > 0) state.invuln = Math.max(0, state.invuln - dt);
          if (state.fireCooldown > 0) state.fireCooldown = Math.max(0, state.fireCooldown - dt);

          // Sync orb label/ring positions
          for (var i = 0; i < scene.orbEntries.length; i++) {
            var e = scene.orbEntries[i];
            if (e.sprite && e.sprite.active) {
              e.label.setPosition(e.sprite.x, e.sprite.y);
              e.ring.setPosition(e.sprite.x, e.sprite.y);
            }
          }

          if (!state.playing || state.paused || state.ended) {
            if (scene.hero) scene.hero.setVelocity(0, 0);
            return;
          }

          // Arena color shift by Act / Fever
          if (scene.bgRect) {
            scene.bgRect.setFillStyle(state.fever ? 0x261708 : (state.act === 3 ? 0x1e132f : (state.act === 2 ? 0x0b2239 : 0x0b192c)));
          }

          var input = KP && typeof KP.readInput === 'function' ? KP.readInput(scene, scene.cursors) : { left: false, right: false, up: false, down: false, a: false };
          var moveLeft = input.left || scene.wasd.left.isDown;
          var moveRight = input.right || scene.wasd.right.isDown;
          var moveUp = input.up || scene.wasd.up.isDown;
          var moveDown = input.down || scene.wasd.down.isDown;
          var fireNow = input.a || scene.wasd.space.isDown || touchInput.fire;

          var vx = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0) + joyInput.x;
          var vy = (moveDown ? 1 : 0) - (moveUp ? 1 : 0) + joyInput.y;
          var mag = Math.hypot(vx, vy);
          if (mag > 1) {
            vx /= mag;
            vy /= mag;
            mag = 1;
          }
          var speed = state.fever ? cfg.PLAYER_SPEED * 1.18 : cfg.PLAYER_SPEED;
          if (mag > 0.08) {
            state.aimX = vx / mag;
            state.aimY = vy / mag;
            scene.hero.setVelocity(vx * speed, vy * speed);
            scene.hero.setRotation(Math.atan2(state.aimY, state.aimX));
          } else {
            scene.hero.setVelocity(0, 0);
          }

          if (scene.aura) {
            scene.aura.setVisible(state.fever);
            scene.aura.setPosition(scene.hero.x, scene.hero.y);
          }

          if (fireNow) {
            scene.fireBolt(state.aimX, state.aimY);
          }
        },
      };
    }

    // Boot Phaser 3 in real browsers; clean headless stub fallback in JSDOM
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
      });
    }

    // Bind UI buttons
    function bindHoldButton(id, key) {
      var el = doc.getElementById(id);
      if (!el) return;
      var press = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        touchInput[key] = true;
        el.classList.add('active');
      };
      var release = function () {
        touchInput[key] = false;
        el.classList.remove('active');
      };
      on(el, 'pointerdown', press);
      on(el, 'pointerup', release);
      on(el, 'pointercancel', release);
      on(el, 'pointerleave', release);
    }

    if (joystickBase) {
      on(joystickBase, 'pointerdown', function (e) {
        if (e && e.preventDefault) e.preventDefault();
        joyInput.activePointerId = e.pointerId != null ? e.pointerId : 'mouse';
        if (typeof joystickBase.setPointerCapture === 'function' && e.pointerId != null) {
          try { joystickBase.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        }
        updateJoystickFromPoint(e.clientX, e.clientY);
      });
      on(joystickBase, 'pointermove', function (e) {
        var pid = e.pointerId != null ? e.pointerId : 'mouse';
        if (joyInput.activePointerId !== pid) return;
        if (e && e.preventDefault) e.preventDefault();
        updateJoystickFromPoint(e.clientX, e.clientY);
      });
      var endJoy = function (e) {
        var pid = e && e.pointerId != null ? e.pointerId : 'mouse';
        if (joyInput.activePointerId !== null && joyInput.activePointerId !== pid) return;
        resetJoystick();
      };
      on(joystickBase, 'pointerup', endJoy);
      on(joystickBase, 'pointercancel', endJoy);
    }

    bindHoldButton('btnFire', 'fire');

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
      resetJoystick();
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
      answerOption: answerOption,
      destroy: destroy,
      getState: function () {
        return {
          playing: state.playing,
          ended: state.ended,
          score: Math.round(state.score),
          lives: state.lives,
          invuln: state.invuln,
          timeLeft: state.timeLeft,
          wave: state.wave,
          act: state.act,
          streak: state.streak,
          fever: state.fever,
          joystick: { x: joyInput.x, y: joyInput.y },
          currentItem: state.currentItem,
          options: state.options.slice(),
        };
      },
    };
    activeInstance = api;
    return api;
  }

  root.KampaiEngines.TopDownArena = {
    slug: 'top-down-arena',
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
