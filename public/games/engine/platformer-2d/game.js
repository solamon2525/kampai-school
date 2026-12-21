/* Platformer 2D Blueprint Engine v2 — Core v2 Juice, Audio v2, Mastery Loop & Versus */
(function () {
  'use strict';

  var K = window.KAMPAI;
  var J = window.KampaiJuice || null;
  const GAME_SLUG = 'platformer-blueprint';
  var vs = null;
  var W = 1280, H = 720;
  var GRAV = 0.42, FRICTION = 0.82, RUN = 4.5, JUMP = -9.5;
  var COYOTE_TIME = 0.1;
  var JUMP_BUFFER = 0.1;
  var FEVER_THRESHOLD = 4;

  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas.getContext('2d');
  var hud = document.getElementById('hud');
  var startModal = document.getElementById('startModal');
  var endModal = document.getElementById('endModal');
  var scoreEl = document.getElementById('scoreVal');
  var streakPill = document.getElementById('streakPill');
  var streakEl = document.getElementById('streakVal');
  var timeEl = document.getElementById('timeVal');
  var lifeEl = document.getElementById('lifeVal');
  var finalScoreEl = document.getElementById('finalScore');
  var resultSlot = document.getElementById('kampai-result');
  var qPromptEl = document.getElementById('qPrompt');
  var explainBanner = document.getElementById('explainBanner');

  var DEFAULT_BP = {
    version: 1, engine: 'platformer-2d',
    world: { width: W, height: H, groundY: 620 },
    rules: { lives: 5, timeLimitSec: 90, starPoints: 10 },
    spawn: { x: 120, y: 524 },
    platforms: [
      { id: 'ground', x: 0, y: 620, w: 1280, h: 24 },
      { id: 'p1', x: 280, y: 480, w: 180, h: 24 },
      { id: 'p2', x: 520, y: 400, w: 160, h: 24 },
      { id: 'p3', x: 760, y: 320, w: 200, h: 24 }
    ],
    collectibles: [
      { id: 's1', x: 340, y: 440, kind: 'star' },
      { id: 's2', x: 580, y: 360, kind: 'star' },
      { id: 's3', x: 820, y: 280, kind: 'star' }
    ],
    questions: []
  };

  var bp, playing, paused, score, lives, timeLeft, camX, player, stars, animT, ended;
  var streak = 0, correctCount = 0, coyoteTimer = 0, jumpBufferTimer = 0, prevJump = false;
  var qByPlat = {}, answeredQs = {}, bubbles = [], activePlatId = null, activeQuestion = null;
  var masteryLoop = null, currentMasteryItem = null, gateCooldown = 0, explainTimer = null, activeRng = Math.random;
  var controlsMounted = false;
  var spring = J && typeof J.createSpringScale === 'function' ? J.createSpringScale({ stiffness: 260, damping: 16 }) : null;
  var particles = J && typeof J.createParticlePool === 'function' ? J.createParticlePool(96) : null;
  var currentScale = { sx: 1, sy: 1 };

  function soundCall(name, arg) {
    try {
      if (K && K.sound && typeof K.sound[name] === 'function') K.sound[name](arg);
    } catch (_) {}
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
      explainBanner.classList.remove('on');
      explainTimer = null;
    }, 3200);
  }

  function rebuildQuestionMap() {
    qByPlat = {};
    var qs = (bp.questions || []).map(function (q, idx) {
      return Object.assign({}, q, {
        id: q.id != null ? String(q.id) : ('plat-q-' + (q.platformId || idx)),
        explain: q.explain || q.hint || '',
      });
    });
    qs.forEach(function (q) { if (q.platformId) qByPlat[q.platformId] = q; });
    if (qs.length > 0 && window.KampaiEngines && typeof window.KampaiEngines.createMasteryLoop === 'function') {
      masteryLoop = window.KampaiEngines.createMasteryLoop({
        items: qs,
        rng: activeRng,
        roundSize: qs.length,
        maxRetries: 2,
        feverThreshold: FEVER_THRESHOLD,
      });
      currentMasteryItem = masteryLoop.next();
    } else {
      masteryLoop = null;
      currentMasteryItem = null;
    }
    answeredQs = {};
    bubbles = [];
    activePlatId = null;
    activeQuestion = null;
    gateCooldown = 0;
  }

  function getBlueprint() {
    if (K && K.blueprint) return K.blueprint;
    if (K && K.gameData && K.gameData.blueprint) return K.gameData.blueprint;
    return DEFAULT_BP;
  }

  function resetRun(rng) {
    activeRng = typeof rng === 'function' ? rng : Math.random;
    bp = getBlueprint();
    score = 0;
    streak = 0;
    correctCount = 0;
    lives = (bp.rules && bp.rules.lives) || 5;
    timeLeft = (bp.rules && bp.rules.timeLimitSec) || 90;
    camX = 0;
    animT = 0;
    ended = false;
    paused = false;
    coyoteTimer = 0;
    jumpBufferTimer = 0;
    prevJump = false;
    currentScale = { sx: 1, sy: 1 };
    if (spring) spring.reset();
    if (particles) particles.clear();
    if (J && typeof J.reset === 'function') J.reset();
    showExplain('');
    stars = (bp.collectibles || []).map(function (c) {
      return { id: c.id, x: c.x, y: c.y, kind: c.kind || 'star', got: false };
    });
    player = {
      x: bp.spawn.x, y: bp.spawn.y, w: 48, h: 64,
      vx: 0, vy: 0, onGround: false, facing: 1, inv: 0
    };
    rebuildQuestionMap();
    if (qPromptEl) qPromptEl.style.display = 'none';
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    timeEl.textContent = String(Math.max(0, Math.ceil(timeLeft)));
    lifeEl.textContent = String(lives);
    if (streakPill && streakEl) {
      streakEl.textContent = String(streak);
      streakPill.style.display = streak >= 2 ? '' : 'none';
      streakPill.classList.toggle('fever', streak >= FEVER_THRESHOLD);
    }
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function platformAt(x, y, w, h, vy) {
    var plats = bp.platforms || [];
    var best = null, bestD = Infinity;
    for (var i = 0; i < plats.length; i++) {
      var p = plats[i];
      var box = { x: x, y: y, w: w, h: h };
      var plat = { x: p.x, y: p.y, w: p.w, h: p.h };
      if (!rectsOverlap(box, plat)) continue;
      if (vy >= 0 && y + h - vy <= p.y + 8) {
        var d = p.y - (y + h);
        var snapTol = Math.max(12, Math.abs(vy) + 8);
        if (d >= -snapTol && d < bestD) { bestD = d; best = p; }
      }
    }
    return best;
  }

  function safeRandom(rng) {
    var fn = typeof rng === 'function' ? rng : Math.random;
    var raw = Number(fn());
    if (!Number.isFinite(raw) || raw < 0) return 0;
    if (raw >= 1) return 1 - Number.EPSILON;
    return raw;
  }

  function shuffleWithRng(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(safeRandom(rng) * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function buildThreeBubbleOptions(q, rng) {
    if (!q) return [];
    var rawOpts = Array.isArray(q.options)
      ? q.options.filter(function (o) { return o !== '' && o != null; }).map(String)
      : [];
    var seen = Object.create(null);
    var dedup = [];
    for (var i = 0; i < rawOpts.length; i++) {
      var val = rawOpts[i];
      if (!seen[val]) { seen[val] = true; dedup.push(val); }
    }
    var hasAns = q.answer !== '' && q.answer != null;
    var ans = hasAns ? String(q.answer) : '';
    if (!dedup.length) return hasAns ? [ans] : [];
    if (dedup.length <= 3) {
      if (!hasAns || seen[ans]) return dedup;
      var kept = shuffleWithRng(dedup, rng).slice(0, 2);
      return shuffleWithRng([ans].concat(kept), rng);
    }
    if (!hasAns) return shuffleWithRng(dedup, rng).slice(0, 3);
    var distractors = shuffleWithRng(dedup.filter(function (o) { return o !== ans; }), rng).slice(0, 2);
    return shuffleWithRng([ans].concat(distractors), rng);
  }

  function ensureAccessibleGate() {
    if (!currentMasteryItem) return;
    var platIds = Object.keys(qByPlat);
    if (!platIds.length) return;
    var hasOpen = platIds.some(function (id) { return !answeredQs[id]; });
    if (!hasOpen) {
      if (currentMasteryItem.platformId && qByPlat[currentMasteryItem.platformId]) {
        delete answeredQs[currentMasteryItem.platformId];
      } else {
        answeredQs = {};
      }
    }
  }

  function spawnQuestionBubbles(plat, q) {
    var opts = buildThreeBubbleOptions(q, activeRng);
    if (!opts.length) return;
    var ans = q.answer != null ? String(q.answer) : '';
    activePlatId = plat.id;
    activeQuestion = q;
    player.vx = 0;
    bubbles = opts.map(function (opt, i) {
      return {
        x: plat.x + plat.w / 2 + (i - (opts.length - 1) / 2) * 72,
        y: plat.y - 48,
        text: opt,
        correct: ans !== '' && opt === ans,
        r: 26
      };
    });
    if (qPromptEl) {
      qPromptEl.textContent = q.prompt || '?';
      qPromptEl.style.display = 'block';
    }
  }

  function clearQuestionUI() {
    bubbles = [];
    activePlatId = null;
    activeQuestion = null;
    if (qPromptEl) qPromptEl.style.display = 'none';
  }

  function answerBubble(b) {
    var q = activeQuestion;
    var mInfo = masteryLoop && q ? masteryLoop.record(q.id, b.correct) : null;
    if (b.correct) {
      score += (bp.rules && bp.rules.starPoints) || 10;
      correctCount += 1;
      streak += 1;
      if (particles) particles.spawn(b.x, b.y, { count: 12, shape: 'star', color: '#facc15' });
      if (J && typeof J.feedback === 'function') {
        J.feedback(streak >= FEVER_THRESHOLD ? 'medium' : 'small', { color: '#facc15' });
      }
      if (streak >= 2) soundCall('streak', streak);
      else soundCall('correct');
      soundCall('setBgmIntensity', streak >= FEVER_THRESHOLD ? 1 : (mInfo && mInfo.act === 3 ? 0.85 : 0.6));
      showExplain('');
      var lockPlatId = (q && q.platformId) || activePlatId;
      if (lockPlatId) answeredQs[lockPlatId] = true;
      if (masteryLoop) {
        currentMasteryItem = masteryLoop.next();
        ensureAccessibleGate();
      }
      if (vs && vs.report) vs.report(score, { correct: correctCount });
    } else {
      lives -= 1;
      streak = 0;
      if (particles) particles.spawn(b.x, b.y, { count: 8, shape: 'spark', color: '#ef4444' });
      if (J && typeof J.feedback === 'function') J.feedback('small', { color: '#ef4444' });
      soundCall('wrong');
      soundCall('setBgmIntensity', mInfo && mInfo.act === 3 ? 0.85 : 0.4);
      if (q && (q.explain || q.hint)) showExplain(q.explain || q.hint);
      var wrongLockPlatId = (q && q.platformId) || activePlatId;
      if (wrongLockPlatId && !(mInfo && mInfo.reQueued)) answeredQs[wrongLockPlatId] = true;
      if (masteryLoop) {
        currentMasteryItem = masteryLoop.next();
        ensureAccessibleGate();
      }
      gateCooldown = 0.8;
      if (lives <= 0) { clearQuestionUI(); finishGame(); return; }
    }
    clearQuestionUI();
    updateHud();
  }

  function checkPlatformQuestion(plat) {
    if (!plat || bubbles.length || gateCooldown > 0 || !qByPlat[plat.id] || answeredQs[plat.id]) return;
    if (player.onGround && Math.abs(player.vx) < 0.5) {
      var qToSpawn = masteryLoop ? currentMasteryItem : qByPlat[plat.id];
      if (qToSpawn) {
        if (masteryLoop && qToSpawn.act) {
          soundCall('setBgmIntensity', streak >= FEVER_THRESHOLD ? 1 : (qToSpawn.act === 3 ? 0.85 : (qToSpawn.act === 2 ? 0.6 : 0.4)));
        }
        spawnQuestionBubbles(plat, qToSpawn);
      }
    }
  }

  function updatePlayer(dt) {
    if (bubbles.length) return;
    var step = dt * 60;
    var wasOnGround = player.onGround;
    var left = !!(K && K.input && K.input.left);
    var right = !!(K && K.input && K.input.right);
    var jump = !!(K && K.input && (K.input.jump || K.input.a || K.input.up));
    var jumpPressed = jump && !prevJump;
    prevJump = jump;

    if (jumpPressed) jumpBufferTimer = JUMP_BUFFER;
    else if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);

    if (player.onGround) coyoteTimer = COYOTE_TIME;
    else if (coyoteTimer > 0) coyoteTimer = Math.max(0, coyoteTimer - dt);

    if (left) { player.vx = -RUN; player.facing = -1; }
    else if (right) { player.vx = RUN; player.facing = 1; }
    else { player.vx *= Math.pow(FRICTION, step); if (Math.abs(player.vx) < 0.05) player.vx = 0; }

    if (jumpBufferTimer > 0 && (player.onGround || coyoteTimer > 0)) {
      player.vy = JUMP;
      player.onGround = false;
      coyoteTimer = 0;
      jumpBufferTimer = 0;
      if (spring) spring.trigger(0.78, 1.28);
      if (particles) particles.spawn(player.x + player.w / 2, player.y + player.h, { count: 6, shape: 'dust', color: '#e2e8f0' });
      soundCall('jump');
    }

    player.vy += GRAV * step;
    player.x += player.vx * step;
    player.y += player.vy * step;
    player.onGround = false;

    var plat = platformAt(player.x, player.y, player.w, player.h, player.vy * step);
    if (plat) {
      player.y = plat.y - player.h;
      var impactVy = player.vy;
      player.vy = 0;
      player.onGround = true;
      if (!wasOnGround && impactVy > 2) {
        if (spring) spring.trigger(1.26, 0.76);
        if (particles) particles.spawn(player.x + player.w / 2, player.y + player.h, { count: 6, shape: 'dust', color: '#cbd5e1' });
        soundCall('land');
      }
      checkPlatformQuestion(plat);
    }

    if (player.x < 0) player.x = 0;
    var maxW = (bp.world && bp.world.width) || W;
    if (player.x + player.w > maxW) player.x = maxW - player.w;

    if (player.y > H + 80 && player.inv <= 0) {
      lives -= 1;
      streak = 0;
      player.x = bp.spawn.x;
      player.y = bp.spawn.y;
      player.vx = 0;
      player.vy = 0;
      player.inv = 90;
      if (J && typeof J.feedback === 'function') J.feedback('medium', { color: '#ef4444' });
      soundCall('hit');
      soundCall('setBgmIntensity', 0.4);
      if (lives <= 0) { finishGame(); return; }
    }
    if (player.inv > 0) player.inv = Math.max(0, player.inv - step);

    for (var si = 0; si < stars.length; si++) {
      var s = stars[si];
      if (s.got) continue;
      if (Math.hypot(player.x + player.w / 2 - s.x, player.y + player.h / 2 - s.y) < 36) {
        s.got = true;
        score += (bp.rules && bp.rules.starPoints) || 10;
        correctCount += 1;
        streak += 1;
        if (particles) particles.spawn(s.x, s.y, { count: 12, shape: 'star', color: '#facc15' });
        if (J && typeof J.feedback === 'function') {
          J.feedback(streak >= FEVER_THRESHOLD ? 'medium' : 'small', { color: '#facc15' });
        }
        soundCall('coin');
        if (streak >= 2) soundCall('streak', streak);
        soundCall('setBgmIntensity', streak >= FEVER_THRESHOLD ? 1 : Math.min(0.9, 0.4 + streak * 0.15));
        if (vs && vs.report) vs.report(score, { correct: correctCount });
      }
    }
  }

  function finishGame(fromVersusEnd) {
    if (ended) return;
    ended = true;
    playing = false;
    soundCall('bgmStop');
    clearQuestionUI();
    showExplain('');
    hud.classList.remove('on');
    finalScoreEl.textContent = String(score);
    if (resultSlot) {
      var totalStars = stars ? stars.length : 0;
      var collected = stars ? stars.filter(function (s) { return s.got; }).length : 0;
      resultSlot.textContent = 'เก็บดาว ' + collected + '/' + totalStars + ' · ตอบถูก ' + correctCount + ' ครั้ง';
    }
    if (fromVersusEnd) return;
    if (vs && ((vs.finish && vs.finish(score, { correct: correctCount })) || vs.mode)) return;
    endModal.classList.remove('off');
    if (score > 0) soundCall('victory');
    else soundCall('gameOver');
    if (window.KAMPAI && typeof window.KAMPAI.submitScore === 'function') {
      window.KAMPAI.setSlug(GAME_SLUG);
      KAMPAI.submitScore(score, { mode: 'normal', correct: correctCount });
    }
  }

  function tick(dt) {
    if (!playing || paused || ended) return;
    timeLeft -= dt;
    if (timeLeft <= 0) { timeLeft = 0; finishGame(); return; }
    if (gateCooldown > 0) gateCooldown = Math.max(0, gateCooldown - dt);
    updatePlayer(dt);
    if (spring) currentScale = spring.update(dt);
    if (particles) particles.update(dt);
    var targetCam = player.x - W * 0.35;
    var maxCam = Math.max(0, ((bp.world && bp.world.width) || W) - W);
    camX += (Math.max(0, Math.min(maxCam, targetCam)) - camX) * 0.12;
    animT += dt * 60;
    updateHud();
    if (stars.length > 0 && stars.every(function (s) { return s.got; })) finishGame();
  }

  function drawPlatform(p) {
    ctx.fillStyle = p.id === 'ground' ? '#78716c' : '#b45309';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(p.x, p.y, p.w, 4);
  }

  function drawPlayer() {
    if (player.inv > 0 && Math.floor(player.inv / 6) % 2) return;
    var footX = player.x + player.w / 2;
    var footY = player.y + player.h;
    ctx.save();
    ctx.translate(footX, footY);
    ctx.scale(currentScale.sx * player.facing, currentScale.sy);
    if (K && K.character && K.character.sheetUrl) {
      var frame = K.pickCharacterFrame ? K.pickCharacterFrame({
        vx: player.vx, vy: player.vy, onGround: player.onGround, facing: player.facing
      }) : 0;
      var img = K._charImg;
      if (!img) {
        img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = K.character.sheetUrl;
        K._charImg = img;
      }
      if (img.complete && img.naturalWidth) {
        var fw = K.character.fw || 128;
        var fh = K.character.fh || 128;
        ctx.drawImage(img, frame * fw, 0, fw, fh, -player.w / 2, -player.h, player.w, player.h);
        ctx.restore();
        return;
      }
    }
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(-player.w / 2, -player.h, player.w, player.h);
    ctx.fillStyle = '#fff';
    ctx.fillRect(4, -player.h + 12, 8, 8);
    ctx.restore();
  }

  function render(dt) {
    var shake = J && typeof J.sampleCamera === 'function' ? J.sampleCamera(dt) : { offsetX: 0, offsetY: 0, roll: 0 };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(-camX + shake.offsetX, shake.offsetY);
    var plats = bp.platforms || [];
    for (var i = 0; i < plats.length; i++) drawPlatform(plats[i]);
    for (var j = 0; j < stars.length; j++) {
      var s = stars[j];
      if (s.got) continue;
      ctx.font = '32px serif';
      ctx.fillText('⭐', s.x - 16, s.y + 10 + Math.sin(animT * 0.08 + j) * 4);
    }
    bubbles.forEach(function (b) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = '#bae6fd';
      ctx.fill();
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px Kanit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.text, b.x, b.y);
    });
    drawPlayer();
    if (particles) particles.draw(ctx);
    ctx.restore();
  }

  var last = performance.now();
  function loop(now) {
    var rawDt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    var timeScale = J && typeof J.getTimeScale === 'function' ? J.getTimeScale() : 1;
    var dt = rawDt * timeScale;
    tick(dt);
    if (playing && !paused) render(rawDt);
    requestAnimationFrame(loop);
  }

  function startGame(rng) {
    if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') KAMPAI.beginRound();
    resetRun(rng);
    last = performance.now();
    startModal.classList.add('off');
    endModal.classList.add('off');
    hud.classList.add('on');
    playing = true;
    if (K && K.sound) {
      if (typeof K.sound.mountToggles === 'function') K.sound.mountToggles();
      if (K.sound.defaultBgm) K.sound.defaultBgm('adventure');
      if (K.sound.bgmStart) K.sound.bgmStart();
      soundCall('setBgmIntensity', 0.4);
    }
    if (!controlsMounted && K && K.controls && K.controls.mount) {
      K.controls.mount({ dpad: true, buttons: ['a'] });
      controlsMounted = true;
    }
    if (K && K.loadCharacterSheets) K.loadCharacterSheets();
  }

  document.addEventListener('visibilitychange', function () {
    paused = Boolean(document.hidden);
    if (!paused) last = performance.now();
  });

  document.getElementById('btnStart').addEventListener('click', function () { startGame(); });
  document.getElementById('btnVersus').addEventListener('click', function () {
    if (vs && vs.openMenu) vs.openMenu();
  });
  document.getElementById('btnRetry').addEventListener('click', function () {
    startGame();
  });
  document.getElementById('btnHome').addEventListener('click', function () {
    if (K && typeof K.goHome === 'function') K.goHome();
  });
  document.getElementById('btnFinishTest').addEventListener('click', function () {
    finishGame();
  });

  document.addEventListener('keydown', function (e) {
    if (!K || !K.input) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') K.input.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') K.input.right = true;
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') K.input.jump = true;
  });
  document.addEventListener('keyup', function (e) {
    if (!K || !K.input) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') K.input.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') K.input.right = false;
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') K.input.jump = false;
  });

  if (K && typeof K.setSlug === 'function') K.setSlug(GAME_SLUG);
  if (window.KampaiVersus && typeof window.KampaiVersus.create === 'function') {
    vs = window.KampaiVersus.create({
      duration: 90,
      title: 'Platformer Blueprint',
      rankBy: 'score',
      onPlay: function (info) { startGame(info && info.rng); },
      onEnd: function () { finishGame(true); },
    });
  }
  canvas.addEventListener('click', function (e) {
    if (!bubbles.length || !playing || paused) return;
    var rect = canvas.getBoundingClientRect();
    var sx = W / rect.width;
    var sy = H / rect.height;
    var wx = (e.clientX - rect.left) * sx + camX;
    var wy = (e.clientY - rect.top) * sy;
    for (var i = 0; i < bubbles.length; i++) {
      var b = bubbles[i];
      if (Math.hypot(wx - b.x, wy - b.y) < b.r + 8) { answerBubble(b); break; }
    }
  });

  window.addEventListener('message', function (e) {
    var d = e && e.data;
    if (!d || d.type !== 'blueprintPreview' || !d.blueprint) return;
    if (K) K.blueprint = d.blueprint;
    if (playing) { playing = false; hud.classList.remove('on'); }
    endModal.classList.add('off');
    startModal.classList.remove('off');
    resetRun();
  });

  if (K && typeof K.onReady === 'function') {
    K.onReady(function () {
      resetRun();
      requestAnimationFrame(loop);
    });
  } else {
    resetRun();
    requestAnimationFrame(loop);
  }
})();
