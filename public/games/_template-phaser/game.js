/* game.js — Minimal playable Phaser 3 template (single Phaser.Game instance reused across restarts) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG;
  var DATA = window.GAME_DATA;
  var KP = window.KampaiPhaser || null;
  var ARENA_W = CFG.WIDTH || 1280;
  var ARENA_H = CFG.HEIGHT || 720;
  var ORB_COLORS = [0x0ea5e9, 0x10b981, 0xf59e0b];

  var $ = function (id) { return document.getElementById(id); };

  KAMPAI.setSlug(CFG.SLUG);
  KAMPAI.sound.defaultBgm(CFG.BGM || 'arcade');
  KAMPAI.sound.mountToggles();

  function renderPlayer() {
    var s = KAMPAI.student, st = KAMPAI.stats, chip = $('player-chip');
    if (!s || !chip) return;
    chip.textContent = s.displayName + (st ? ' · สถิติ ' + (st.personalBest || 0) : '');
    chip.hidden = false;
  }
  function renderMyStats() {
    var st = KAMPAI.stats, wrap = $('my-stats');
    if (!st || !wrap) return;
    $('ms-best').textContent = (st.personalBest || 0).toLocaleString();
    $('ms-plays').textContent = (st.playsCount || 0).toLocaleString();
    wrap.hidden = false;
  }
  function renderLeaderboard(listId) {
    var el = $(listId);
    if (!el) return;
    el.textContent = '';
    var rows = KAMPAI.leaderboard || [];
    if (!rows.length) {
      var empty = document.createElement('li');
      empty.className = 'lb-loading';
      empty.textContent = 'ยังไม่มีผู้เล่น — เป็นคนแรกสิ!';
      el.appendChild(empty);
      return;
    }
    var medals = ['🥇', '🥈', '🥉'];
    rows.slice(0, 5).forEach(function (r) {
      var li = document.createElement('li');
      if (r.isMe) li.className = 'is-me';
      var rank = document.createElement('span');
      rank.textContent = String(medals[r.rank - 1] || r.rank);
      var name = document.createElement('span');
      name.style.flex = '1';
      name.textContent = String(r.displayName || '') + (r.isMe ? ' (คุณ)' : '');
      var best = document.createElement('b');
      best.textContent = (r.personalBest || 0).toLocaleString();
      li.appendChild(rank);
      li.appendChild(name);
      li.appendChild(best);
      el.appendChild(li);
    });
  }
  KAMPAI.onReady(function () {
    renderPlayer();
    renderMyStats();
    renderLeaderboard('score-list');
  });

  if ($('gameTitle')) $('gameTitle').textContent = DATA.title || CFG.TITLE;
  if ($('gameSubtitle')) $('gameSubtitle').textContent = CFG.SUBTITLE;

  var state = {
    playing: false,
    ended: false,
    paused: false,
    score: 0,
    lives: CFG.LIVES,
    timeLeft: CFG.DURATION_SEC,
    streak: 0,
    maxStreak: 0,
    correct: 0,
    wrong: 0,
    act: 1,
    fever: false,
    masteryPct: 0,
    invuln: 0,
    currentItem: null,
    options: [],
    masteryLoop: null,
    rng: Math.random,
    qCount: 0,
  };

  var touchMove = { left: false, right: false, up: false, down: false };
  var timerId = null;
  var explainTimer = null;
  var phaserGame = null;
  var activeScene = null;
  var juiceHandle = null;

  var vs = (CFG.ENABLE_ONLINE && window.KampaiVersus) ? window.KampaiVersus.create({
    duration: CFG.ONLINE_DURATION || CFG.DURATION_SEC,
    title: CFG.TITLE,
    rankBy: 'score',
    onPlay: function (info) { startGame(info && info.rng); },
    onEnd: function () { finishGame(true); },
  }) : null;

  function clearExplain() {
    if (explainTimer) { clearTimeout(explainTimer); explainTimer = null; }
    var el = $('explainBanner');
    if (el) { el.textContent = ''; el.classList.remove('on'); }
  }
  function showExplain(text) {
    var el = $('explainBanner');
    if (!el || !text) return;
    if (explainTimer) clearTimeout(explainTimer);
    el.textContent = '💡 ' + text;
    el.classList.add('on');
    explainTimer = setTimeout(function () { el.classList.remove('on'); explainTimer = null; }, 2400);
  }
  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = null; }
  }
  function updateHud() {
    if ($('scoreVal')) $('scoreVal').textContent = String(Math.round(state.score));
    if ($('qIndexVal')) $('qIndexVal').textContent = String(Math.max(1, state.qCount));
    if ($('timeVal')) $('timeVal').textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
    if ($('lifeVal')) $('lifeVal').textContent = String(Math.max(0, state.lives));
    if ($('streakPill') && $('streakVal')) {
      $('streakVal').textContent = String(state.streak);
      $('streakPill').hidden = state.streak < 2;
      $('streakPill').classList.toggle('fever', state.fever);
    }
    if ($('qPrompt')) {
      $('qPrompt').textContent = state.currentItem ? ((state.fever ? '🔥 FEVER · ' : '') + state.currentItem.prompt) : 'พร้อมลุย!';
      $('qPrompt').classList.toggle('fever', state.fever);
    }
  }
  function updateBgmIntensity() {
    if (typeof KAMPAI.sound.setBgmIntensity !== 'function') return;
    KAMPAI.sound.setBgmIntensity(state.fever ? 1 : (state.act === 3 ? 0.85 : (state.act === 2 ? 0.6 : 0.4)));
  }

  function shuffle(arr, rng) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function pullNextItem() {
    var next = state.masteryLoop ? state.masteryLoop.next() : DATA.items[state.qCount];
    if (!next) return false;
    state.currentItem = next;
    state.qCount += 1;
    state.act = next.act || state.act || 1;
    state.options = shuffle(next.options || [next.answer], state.rng);
    state.invuln = 0.35;
    updateHud();
    updateBgmIntensity();
    if (activeScene && typeof activeScene.spawnOrbs === 'function') activeScene.spawnOrbs();
    return true;
  }

  function onPickOption(choice, x, y) {
    if (!state.playing || state.ended || !state.currentItem) return;
    var item = state.currentItem;
    var ok = String(choice) === String(item.answer);
    var info = state.masteryLoop ? state.masteryLoop.record(item.id, ok) : {
      streak: ok ? state.streak + 1 : 0,
      fever: (ok ? state.streak + 1 : 0) >= CFG.FEVER_THRESHOLD,
      act: state.act,
      explanation: item.explain || '',
      masteryPct: 0,
    };
    state.streak = info.streak;
    if (state.streak > state.maxStreak) state.maxStreak = state.streak;
    state.fever = Boolean(info.fever);
    state.act = info.act || state.act;
    state.masteryPct = info.masteryPct || 0;

    if (ok) {
      var gain = CFG.POINTS_PER_CORRECT * (state.fever ? 2 : 1);
      state.score += gain;
      state.correct += 1;
      clearExplain();
      var tier = state.fever ? 'large' : 'medium';
      if (juiceHandle) juiceHandle.feedback(tier, { x: x, y: y, color: state.fever ? '#facc15' : '#4ade80' });
      else KampaiJuice.feedback(tier, { x: x, y: y, color: state.fever ? '#facc15' : '#4ade80' });
      if (activeScene && typeof activeScene.floatText === 'function') {
        activeScene.floatText(x, y, '+' + gain, state.fever ? '#fef08a' : '#86efac');
      }
      if (state.streak >= 2) KAMPAI.sound.streak(state.streak);
      else KAMPAI.sound.correct();
      if (vs) vs.report(Math.round(state.score), { correct: state.correct });
    } else {
      state.wrong += 1;
      state.lives -= 1;
      if (juiceHandle) juiceHandle.feedback('small', { x: x, y: y, color: '#fb7185' });
      else KampaiJuice.feedback('small', { x: x, y: y, color: '#fb7185' });
      KAMPAI.sound.wrong();
      showExplain(info.explanation || item.explain || 'ลองใหม่อีกครั้งนะ');
      if (state.lives <= 0) {
        state.lives = 0;
        updateHud();
        finishGame(false);
        return;
      }
    }
    if (!pullNextItem()) finishGame(false);
  }

  function startGame(rngOpt) {
    KAMPAI.beginRound();
    KampaiJuice.reset();
    clearExplain();
    stopTimer();
    state.rng = typeof rngOpt === 'function' ? rngOpt : Math.random;
    state.playing = true;
    state.ended = false;
    state.paused = false;
    state.score = 0;
    state.lives = CFG.LIVES;
    state.timeLeft = CFG.DURATION_SEC;
    state.streak = 0;
    state.maxStreak = 0;
    state.correct = 0;
    state.wrong = 0;
    state.act = 1;
    state.fever = false;
    state.masteryPct = 0;
    state.qCount = 0;
    touchMove.left = touchMove.right = touchMove.up = touchMove.down = false;

    if (window.KampaiEngines && typeof window.KampaiEngines.createMasteryLoop === 'function') {
      state.masteryLoop = window.KampaiEngines.createMasteryLoop({
        items: DATA.items,
        rng: state.rng,
        roundSize: DATA.items.length,
        maxRetries: CFG.MAX_RETRIES,
        feverThreshold: CFG.FEVER_THRESHOLD,
      });
    } else {
      state.masteryLoop = null;
    }

    $('startModal').classList.add('off');
    $('endModal').classList.add('off');
    $('hud').hidden = false;
    $('touchPad').hidden = false;

    KAMPAI.sound.unlock();
    KAMPAI.sound.defaultBgm(CFG.BGM || 'arcade');
    KAMPAI.sound.bgmStart(CFG.BGM || 'arcade');

    if (activeScene && typeof activeScene.resetRound === 'function') activeScene.resetRound();
    if (!pullNextItem()) { finishGame(false); return; }

    timerId = setInterval(function () {
      if (!state.playing || state.paused || state.ended) return;
      state.timeLeft -= 0.25;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        updateHud();
        finishGame(false);
        return;
      }
      updateHud();
    }, 250);
  }

  function finishGame(fromVersusEnd) {
    if (state.ended && !fromVersusEnd) return;
    state.ended = true;
    state.playing = false;
    stopTimer();
    clearExplain();
    KampaiJuice.reset();
    KAMPAI.sound.bgmStop();
    $('hud').hidden = true;
    $('touchPad').hidden = true;
    if (activeScene && typeof activeScene.clearOrbs === 'function') activeScene.clearOrbs();
    if (fromVersusEnd) return;

    var finalScore = Math.round(state.score);
    var details = { mode: 'normal', correct: state.correct, wrong: state.wrong, maxStreak: state.maxStreak, masteryPct: state.masteryPct };
    if (vs && vs.finish && vs.finish(finalScore, details)) return;

    if (finalScore > 0) KAMPAI.sound.victory();
    else KAMPAI.sound.gameOver();
    KAMPAI.submitScore(finalScore, details);

    var thresholds = CFG.STAR_THRESHOLDS || [20, 60, 120];
    var stars = finalScore >= thresholds[2] ? 3 : finalScore >= thresholds[1] ? 2 : finalScore >= thresholds[0] ? 1 : 0;
    $('go-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    $('finalScore').textContent = String(finalScore);
    if ($('go-summary')) $('go-summary').textContent = 'ถูก ' + state.correct + ' ข้อ · พลาด ' + state.wrong + ' · แม่นยำ ' + state.masteryPct + '%';
    $('kampai-result').textContent = 'บันทึกคะแนนรอบนี้เรียบร้อยแล้ว';
    $('endModal').classList.remove('off');
    renderLeaderboard('score-list-gameover');
  }

  function createScene() {
    var P = window.Phaser;
    return {
      key: 'TemplatePhaserScene',
      create: function () {
        var scene = this;
        activeScene = scene;
        if (KP && typeof KP.attachJuice === 'function') juiceHandle = KP.attachJuice(scene);

        var g = scene.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0x38bdf8, 1);
        g.lineStyle(4, 0xe0f2fe, 1);
        g.fillCircle(28, 28, 24);
        g.strokeCircle(28, 28, 22);
        g.fillStyle(0xfacc15, 1);
        g.fillCircle(28, 28, 7);
        g.generateTexture('tp-hero', 56, 56);
        g.clear();
        g.fillStyle(0xffffff, 1);
        g.fillCircle(44, 44, 42);
        g.generateTexture('tp-orb', 88, 88);
        g.destroy();

        scene.add.rectangle(ARENA_W / 2, ARENA_H / 2, ARENA_W, ARENA_H, 0x091529);
        scene.physics.world.setBounds(48, 150, ARENA_W - 96, ARENA_H - 210);

        scene.hero = scene.physics.add.sprite(ARENA_W / 2, ARENA_H * 0.62, 'tp-hero');
        scene.hero.setCollideWorldBounds(true);

        scene.orbs = scene.physics.add.group();
        scene.orbLabels = [];
        scene.cursors = scene.input.keyboard.createCursorKeys();
        scene.wasd = scene.input.keyboard.addKeys({
          up: P.Input.Keyboard.KeyCodes.W,
          down: P.Input.Keyboard.KeyCodes.S,
          left: P.Input.Keyboard.KeyCodes.A,
          right: P.Input.Keyboard.KeyCodes.D,
        });

        scene.physics.add.overlap(scene.hero, scene.orbs, function (_hero, orb) {
          if (!state.playing || state.ended || state.invuln > 0 || !orb.active) return;
          var choice = orb.getData('choice');
          var ox = orb.x, oy = orb.y;
          orb.disableBody(true, true);
          onPickOption(choice, ox, oy);
        });

        scene.clearOrbs = function () {
          scene.orbLabels.forEach(function (t) { if (t && t.destroy) t.destroy(); });
          scene.orbLabels = [];
          scene.orbs.clear(true, true);
        };
        scene.spawnOrbs = function () {
          scene.clearOrbs();
          if (!state.playing || state.ended || !state.options.length) return;
          var n = state.options.length;
          for (var i = 0; i < n; i++) {
            var ox = (ARENA_W / (n + 1)) * (i + 1);
            var oy = 290;
            var orb = scene.orbs.create(ox, oy, 'tp-orb');
            orb.setTint(ORB_COLORS[i % ORB_COLORS.length]);
            orb.setData('choice', state.options[i]);
            orb.setInteractive({ useHandCursor: true });
            orb.on('pointerdown', (function (val, sp) {
              return function () { if (state.playing && !state.ended) onPickOption(val, sp.x, sp.y); };
            })(state.options[i], orb));
            var txt = scene.add.text(ox, oy, String(state.options[i]), {
              fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
              fontSize: '28px',
              fontStyle: 'bold',
              color: '#0f172a',
            }).setOrigin(0.5);
            scene.orbLabels.push(txt);
          }
        };
        scene.floatText = function (x, y, text, color) {
          var t = scene.add.text(x, y, text, {
            fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
            fontSize: '28px',
            fontStyle: 'bold',
            color: color || '#fef08a',
          }).setOrigin(0.5);
          scene.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 650, onComplete: function () { t.destroy(); } });
        };
        scene.resetRound = function () {
          scene.hero.setPosition(ARENA_W / 2, ARENA_H * 0.62);
          scene.hero.setVelocity(0, 0);
          scene.clearOrbs();
        };

        if (state.playing && !state.ended && state.options.length) scene.spawnOrbs();
      },
      update: function (_t, delta) {
        if (juiceHandle) juiceHandle.update(delta);
        var scene = this;
        var dt = Math.min(0.05, Math.max(0, (delta || 16) / 1000));
        if (state.invuln > 0) state.invuln = Math.max(0, state.invuln - dt);
        if (!state.playing || state.paused || state.ended) {
          if (scene.hero) scene.hero.setVelocity(0, 0);
          return;
        }
        var inp = (KP && typeof KP.readInput === 'function') ? KP.readInput(scene, scene.cursors) : { left: false, right: false, up: false, down: false };
        var vx = ((inp.right || scene.wasd.right.isDown || touchMove.right) ? 1 : 0) - ((inp.left || scene.wasd.left.isDown || touchMove.left) ? 1 : 0);
        var vy = ((inp.down || scene.wasd.down.isDown || touchMove.down) ? 1 : 0) - ((inp.up || scene.wasd.up.isDown || touchMove.up) ? 1 : 0);
        var mag = Math.hypot(vx, vy);
        if (mag > 0) {
          scene.hero.setVelocity((vx / mag) * CFG.PLAYER_SPEED, (vy / mag) * CFG.PLAYER_SPEED);
        } else {
          scene.hero.setVelocity(0, 0);
        }
      },
    };
  }

  // Boot single Phaser 3 instance (reused across restarts; headless fallback when WebGL/2D unavailable)
  if (KP && !KP.isHeadlessStub() && window.Phaser && window.Phaser.Game && $('phaserMount')) {
    var phaserCfg = KP.createConfig({
      parent: $('phaserMount'),
      width: ARENA_W,
      height: ARENA_H,
      backgroundColor: CFG.BACKGROUND_COLOR,
      physics: { default: 'arcade', arcade: { gravity: { y: 0 }, fps: 60, fixedStep: true } },
      scene: [createScene()],
    });
    phaserGame = new window.Phaser.Game(phaserCfg);
    if ($('headlessBoard')) $('headlessBoard').hidden = true;
  } else if ($('headlessBoard')) {
    $('headlessBoard').hidden = false;
  }

  function bindHold(id, key) {
    var el = $(id);
    if (!el) return;
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); touchMove[key] = true; el.classList.add('active'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      el.addEventListener(ev, function () { touchMove[key] = false; el.classList.remove('active'); });
    });
  }
  bindHold('btnLeft', 'left');
  bindHold('btnRight', 'right');
  bindHold('btnUp', 'up');
  bindHold('btnDown', 'down');

  $('btnStart').addEventListener('click', function () { startGame(); });
  $('btnVersus').addEventListener('click', function () { if (vs && vs.openMenu) vs.openMenu(); });
  $('btnRetry').addEventListener('click', function () { startGame(); });
  $('btnHomeStart').addEventListener('click', function () { KAMPAI.goHome(); });
  $('btnHomeEnd').addEventListener('click', function () { KAMPAI.goHome(); });
  $('btnFinishTest').addEventListener('click', function () { finishGame(false); });
  document.addEventListener('visibilitychange', function () { state.paused = Boolean(document.hidden); });
  window.addEventListener('beforeunload', function () {
    stopTimer();
    clearExplain();
    KAMPAI.sound.bgmStop();
    if (juiceHandle) juiceHandle.cleanup();
    if (phaserGame && typeof phaserGame.destroy === 'function') phaserGame.destroy(true);
  });
})();
