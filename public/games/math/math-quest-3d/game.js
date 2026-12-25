// game.js — Math Quest 3D (Three.js r128 + Kampai3D with safe 2D fallback + KampaiVersus + Core v2 Juice)
(function () {
  'use strict';

  const GAME_SLUG = 'math-quest-3d';
  const CFG = window.GAME_CONFIG || {};
  const DATA = window.GAME_DATA || { questions: [] };
  const STAR_GOAL = CFG.starGoal || 10;
  const PTS_STAR = CFG.pointsPerNumber || 10;
  const PTS_QUIZ = CFG.pointsPerQuiz || 30;
  const ARENA = 10;

  if (window.KAMPAI && KAMPAI.setSlug) KAMPAI.setSlug(GAME_SLUG);
  if (window.KAMPAI && KAMPAI.sound) {
    KAMPAI.sound.defaultBgm(CFG.BGM || 'adventure');
    KAMPAI.sound.mountToggles();
  }

  const canvas = document.getElementById('game-canvas');
  const blocker = document.getElementById('blocker');
  const hud = document.getElementById('hud');
  const scoreEl = document.getElementById('score');
  const starsEl = document.getElementById('stars');
  const playerChip = document.getElementById('player-chip');
  const quizModal = document.getElementById('quiz-modal');
  const quizQuestionEl = document.getElementById('quiz-question');
  const quizOptionsEl = document.getElementById('quiz-options');
  const goScreen = document.getElementById('gameover-screen');
  const goTitle = document.getElementById('go-title');
  const finalScoreEl = document.getElementById('final-score');
  const goSummaryEl = document.getElementById('go-summary');
  const toastEl = document.getElementById('feedback-toast');

  const state = {
    running: false,
    paused: false,
    quizActive: false,
    score: 0,
    stars: 0,
    correct: 0,
    streak: 0,
    isVersus: false,
    rng: Math.random,
    playerX: 0,
    playerZ: 0,
    targetX: null,
    targetZ: null,
    starsList: [],
    bugsList: [],
    qIndex: 0
  };

  let toastTimer = null;
  let rafId = null;
  let lastTs = 0;

  // Detect WebGL safely on a probe canvas so headless Chromium never logs a WebGL error
  let use3D = false;
  let scene = null, camera = null, renderer = null, worldGroup = null, playerMesh = null;
  let ctx2d = null;

  function canUseWebGL() {
    try {
      if (!window.THREE || !THREE.WebGLRenderer) return false;
      const probe = document.createElement('canvas');
      return !!(probe.getContext('webgl2') || probe.getContext('webgl'));
    } catch (e) {
      return false;
    }
  }

  function initRenderer() {
    if (canUseWebGL()) {
      try {
        scene = new THREE.Scene();
        scene.background = new THREE.Color('#0f172a');
        camera = new THREE.PerspectiveCamera(50, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 100);
        camera.position.set(0, 14, 14);
        camera.lookAt(0, 0, 0);
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

        scene.add(new THREE.AmbientLight(0xffffff, 0.7));
        const dir = new THREE.DirectionalLight(0xfff4cc, 0.9);
        dir.position.set(8, 16, 10);
        scene.add(dir);

        const ground = new THREE.Mesh(
          new THREE.BoxGeometry(ARENA * 2 + 1, 0.6, ARENA * 2 + 1),
          new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.85 })
        );
        ground.position.y = -0.35;
        scene.add(ground);

        worldGroup = new THREE.Group();
        scene.add(worldGroup);

        playerMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1, 1.2, 1),
          new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.4 })
        );
        playerMesh.position.set(0, 0.6, 0);
        scene.add(playerMesh);

        use3D = true;
        return;
      } catch (e) {
        use3D = false;
      }
    }
    ctx2d = canvas.getContext('2d');
    resize();
  }

  function resize() {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    if (use3D && camera && renderer) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    } else if (canvas) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  window.addEventListener('resize', resize);

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.style.display = 'none'; }, 2200);
  }

  function updateHud() {
    if (scoreEl) scoreEl.textContent = state.score;
    if (starsEl) starsEl.textContent = state.stars + '/' + STAR_GOAL;
  }

  function clearEntities() {
    if (use3D && worldGroup && window.Kampai3D && typeof Kampai3D.clearGroup === 'function') {
      Kampai3D.clearGroup(worldGroup);
    }
    state.starsList = [];
    state.bugsList = [];
  }

  function spawnStar() {
    const x = (state.rng() - 0.5) * (ARENA * 1.7);
    const z = (state.rng() - 0.5) * (ARENA * 1.7);
    let mesh = null;
    if (use3D && worldGroup) {
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.75, 0.75),
        new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#b45309', emissiveIntensity: 0.4 })
      );
      mesh.position.set(x, 0.65, z);
      worldGroup.add(mesh);
    }
    state.starsList.push({ x, z, mesh, phase: state.rng() * 6.28 });
  }

  function spawnBug() {
    const side = state.rng() > 0.5 ? 1 : -1;
    const x = side * (ARENA * 0.8);
    const z = (state.rng() - 0.5) * (ARENA * 1.6);
    let mesh = null;
    if (use3D && worldGroup) {
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.7, 0.9),
        new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 })
      );
      mesh.position.set(x, 0.4, z);
      worldGroup.add(mesh);
    }
    state.bugsList.push({ x, z, mesh, speed: 1.5 + state.rng() * 0.6 });
  }

  function openQuiz() {
    const qs = DATA.questions || [];
    if (!qs.length || !quizModal) return;
    const q = qs[state.qIndex % qs.length];
    state.qIndex++;
    state.quizActive = true;
    quizQuestionEl.textContent = q.question;
    quizOptionsEl.innerHTML = '';
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-btn';
      btn.textContent = opt;
      btn.onclick = () => {
        quizModal.classList.add('hidden');
        state.quizActive = false;
        if (idx === q.answerIndex) {
          state.score += PTS_QUIZ;
          state.correct++;
          state.streak++;
          if (KAMPAI.sound) {
            KAMPAI.sound.correct();
            if (state.streak >= 3 && typeof KAMPAI.sound.streak === 'function') KAMPAI.sound.streak(state.streak);
          }
          if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
            KampaiJuice.feedback('medium', { color: '#facc15', flashColor: '#22c55e', targetEl: scoreEl, x: window.innerWidth / 2, y: window.innerHeight * 0.35, text: '+' + PTS_QUIZ });
          }
          showToast('✓ ถูกต้อง! +' + PTS_QUIZ + ' คะแนน');
        } else {
          state.streak = 0;
          if (KAMPAI.sound) KAMPAI.sound.wrong();
          if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
            KampaiJuice.feedback('small', { color: '#ef4444' });
          }
          showToast('✗ ' + (q.explanation || 'ลองใหม่อีกครั้งนะ'));
        }
        updateHud();
        if (vs) vs.report(state.score, { correct: state.correct });
        if (state.stars >= STAR_GOAL) endGame(true, false);
      };
      quizOptionsEl.appendChild(btn);
    });
    quizModal.classList.remove('hidden');
  }

  function startGame(rng, fromVersus) {
    if (window.KAMPAI && typeof KAMPAI.beginRound === 'function') KAMPAI.beginRound();
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
    clearEntities();

    state.running = true;
    state.paused = false;
    state.quizActive = false;
    state.isVersus = !!fromVersus;
    state.rng = rng || Math.random;
    state.score = 0;
    state.stars = 0;
    state.correct = 0;
    state.streak = 0;
    state.playerX = 0;
    state.playerZ = 0;
    state.targetX = null;
    state.targetZ = null;
    lastTs = performance.now();

    if (blocker) blocker.classList.add('hidden');
    if (goScreen) goScreen.classList.add('hidden');
    if (quizModal) quizModal.classList.add('hidden');
    if (hud) hud.style.display = 'flex';
    updateHud();

    for (let i = 0; i < 4; i++) spawnStar();
    for (let i = 0; i < 2; i++) spawnBug();

    if (window.KAMPAI && KAMPAI.sound) {
      KAMPAI.sound.unlock();
      KAMPAI.sound.defaultBgm(CFG.BGM || 'adventure');
      if (typeof KAMPAI.sound.setBgmIntensity === 'function') KAMPAI.sound.setBgmIntensity(0);
      KAMPAI.sound.bgmStart();
    }
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function endGame(won, fromVersusEnd) {
    state.running = false;
    state.quizActive = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (quizModal) quizModal.classList.add('hidden');
    if (hud) hud.style.display = 'none';
    if (window.KAMPAI && KAMPAI.sound) KAMPAI.sound.bgmStop();

    if (fromVersusEnd) {
      state.isVersus = false;
      return;
    }
    if (vs && typeof vs.finish === 'function' && vs.finish(state.score, { correct: state.correct })) {
      return;
    }
    state.isVersus = false;

    if (window.KAMPAI && KAMPAI.sound) {
      if (won && typeof KAMPAI.sound.play === 'function') KAMPAI.sound.play('win');
      else KAMPAI.sound.gameOver();
    }
    if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
      KampaiJuice.feedback(won ? 'large' : 'medium', { color: won ? '#facc15' : '#60a5fa', x: window.innerWidth / 2, y: window.innerHeight * 0.35 });
    }
    if (window.KAMPAI && KAMPAI.submitScore) {
      KAMPAI.submitScore(state.score, { mode: 'normal', stars: state.stars, correct: state.correct });
    }
    if (goTitle) goTitle.textContent = won ? '🏆 ยินดีด้วย! ชนะแล้ว!' : 'จบการผจญภัย!';
    if (finalScoreEl) finalScoreEl.textContent = state.score;
    if (goSummaryEl) goSummaryEl.textContent = 'เก็บดาวได้ ' + state.stars + '/' + STAR_GOAL + ' ดวง · ตอบถูก ' + state.correct + ' ข้อ';
    if (goScreen) goScreen.classList.remove('hidden');
  }

  const keys = {};
  window.addEventListener('keydown', (e) => { keys[e.code] = true; });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  document.addEventListener('visibilitychange', () => {
    state.paused = document.hidden;
    if (!document.hidden) lastTs = performance.now();
  });

  function setTapTarget(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    state.targetX = Math.max(-ARENA + 1, Math.min(ARENA - 1, nx * ARENA));
    state.targetZ = Math.max(-ARENA + 1, Math.min(ARENA - 1, ny * ARENA));
  }
  canvas.addEventListener('click', (e) => { if (state.running && !state.quizActive) setTapTarget(e.clientX, e.clientY); });
  canvas.addEventListener('touchstart', (e) => {
    if (!state.running || state.quizActive || !e.touches[0]) return;
    setTapTarget(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  function stepGame(dt) {
    if (state.quizActive) return;
    let dx = 0, dz = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dz -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dz += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    if (dx !== 0 || dz !== 0) {
      state.targetX = null;
      state.targetZ = null;
      const len = Math.hypot(dx, dz) || 1;
      state.playerX += (dx / len) * 6 * dt;
      state.playerZ += (dz / len) * 6 * dt;
    } else if (state.targetX !== null && state.targetZ !== null) {
      const tx = state.targetX - state.playerX;
      const tz = state.targetZ - state.playerZ;
      const d = Math.hypot(tx, tz);
      if (d > 0.2) {
        state.playerX += (tx / d) * 6 * dt;
        state.playerZ += (tz / d) * 6 * dt;
      } else {
        state.targetX = null;
        state.targetZ = null;
      }
    }
    state.playerX = Math.max(-ARENA + 0.8, Math.min(ARENA - 0.8, state.playerX));
    state.playerZ = Math.max(-ARENA + 0.8, Math.min(ARENA - 0.8, state.playerZ));

    for (let i = state.starsList.length - 1; i >= 0; i--) {
      const s = state.starsList[i];
      s.phase += dt * 3;
      if (Math.hypot(state.playerX - s.x, state.playerZ - s.z) < 1.15) {
        if (use3D && worldGroup && s.mesh) worldGroup.remove(s.mesh);
        if (use3D && window.Kampai3D && typeof Kampai3D.spawnBurst3D === 'function') {
          Kampai3D.spawnBurst3D(worldGroup, { x: s.x, y: 0.7, z: s.z }, { color: '#facc15', count: 8 });
          if (typeof Kampai3D.addCameraTrauma === 'function') Kampai3D.addCameraTrauma(0.18);
        }
        state.starsList.splice(i, 1);
        state.stars++;
        state.score += PTS_STAR;
        state.streak++;
        if (KAMPAI.sound) {
          KAMPAI.sound.correct();
          if (typeof KAMPAI.sound.setBgmIntensity === 'function') {
            KAMPAI.sound.setBgmIntensity(state.stars >= 7 ? 2 : state.stars >= 3 ? 1 : 0);
          }
        }
        if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
          KampaiJuice.feedback('small', { color: '#facc15', targetEl: starsEl });
        }
        updateHud();
        if (vs) vs.report(state.score, { correct: state.correct });
        spawnStar();
        if (state.stars % 3 === 0 && !state.isVersus && state.stars < STAR_GOAL) {
          openQuiz();
          return;
        }
        if (state.stars >= STAR_GOAL) {
          endGame(true, false);
          return;
        }
      }
    }

    for (let i = 0; i < state.bugsList.length; i++) {
      const b = state.bugsList[i];
      const bx = state.playerX - b.x;
      const bz = state.playerZ - b.z;
      const bd = Math.hypot(bx, bz) || 1;
      b.x += (bx / bd) * b.speed * dt;
      b.z += (bz / bd) * b.speed * dt;
      if (bd < 0.95) {
        if (use3D && window.Kampai3D && typeof Kampai3D.addCameraTrauma === 'function') Kampai3D.addCameraTrauma(0.45);
        if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') KampaiJuice.feedback('medium', { color: '#ef4444' });
        endGame(false, false);
        return;
      }
    }
  }

  function render2D() {
    if (!ctx2d) return;
    const w = canvas.width, h = canvas.height;
    ctx2d.fillStyle = '#0f172a';
    ctx2d.fillRect(0, 0, w, h);

    const size = Math.min(w, h) * 0.78;
    const ox = (w - size) / 2;
    const oy = (h - size) / 2;
    const mapX = (x) => ox + ((x + ARENA) / (ARENA * 2)) * size;
    const mapY = (z) => oy + ((z + ARENA) / (ARENA * 2)) * size;

    ctx2d.fillStyle = '#15803d';
    ctx2d.strokeStyle = '#4ade80';
    ctx2d.lineWidth = 4;
    ctx2d.fillRect(ox, oy, size, size);
    ctx2d.strokeRect(ox, oy, size, size);

    ctx2d.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx2d.lineWidth = 1;
    for (let i = 1; i < 10; i++) {
      const gx = ox + (size / 10) * i;
      const gy = oy + (size / 10) * i;
      ctx2d.beginPath(); ctx2d.moveTo(gx, oy); ctx2d.lineTo(gx, oy + size); ctx2d.stroke();
      ctx2d.beginPath(); ctx2d.moveTo(ox, gy); ctx2d.lineTo(ox + size, gy); ctx2d.stroke();
    }

    state.starsList.forEach((s) => {
      const sx = mapX(s.x), sy = mapY(s.z) + Math.sin(s.phase) * 3;
      ctx2d.fillStyle = '#facc15';
      ctx2d.beginPath(); ctx2d.arc(sx, sy, 12, 0, Math.PI * 2); ctx2d.fill();
    });
    state.bugsList.forEach((b) => {
      ctx2d.fillStyle = '#ef4444';
      ctx2d.fillRect(mapX(b.x) - 12, mapY(b.z) - 12, 24, 24);
    });
    ctx2d.fillStyle = '#38bdf8';
    ctx2d.fillRect(mapX(state.playerX) - 14, mapY(state.playerZ) - 14, 28, 28);
  }

  function loop(ts) {
    if (!state.running) return;
    rafId = requestAnimationFrame(loop);
    const now = ts || performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - (lastTs || now)) / 1000));
    lastTs = now;
    if (state.paused) return;

    stepGame(dt);

    if (use3D && renderer && scene && camera) {
      if (playerMesh) playerMesh.position.set(state.playerX, 0.6, state.playerZ);
      state.starsList.forEach((s) => {
        if (s.mesh) {
          s.mesh.position.set(s.x, 0.65 + Math.sin(s.phase) * 0.2, s.z);
          s.mesh.rotation.y += dt * 2;
        }
      });
      state.bugsList.forEach((b) => {
        if (b.mesh) b.mesh.position.set(b.x, 0.4, b.z);
      });
      if (window.Kampai3D && typeof Kampai3D.updateJuice === 'function') {
        Kampai3D.updateJuice(dt, camera);
      }
      renderer.render(scene, camera);
    } else {
      render2D();
    }
  }

  const vs = window.KampaiVersus ? KampaiVersus.create({
    duration: CFG.VERSUS_DURATION || 60,
    title: 'Math Quest 3D',
    rankBy: 'score',
    onPlay: (info) => startGame((info && info.rng) || Math.random, true),
    onEnd: () => endGame(false, true)
  }) : null;
  window.vs = vs;

  document.getElementById('start-button').addEventListener('click', () => startGame(Math.random, false));
  document.getElementById('versus-button').addEventListener('click', () => { if (vs) vs.openMenu(); });
  document.getElementById('retry-button').addEventListener('click', () => startGame(Math.random, false));
  document.getElementById('finish-test-btn').addEventListener('click', () => endGame(true, false));
  document.getElementById('home-button').addEventListener('click', () => { endGame(false, true); KAMPAI.goHome(); });
  document.getElementById('go-home-button').addEventListener('click', () => KAMPAI.goHome());

  if (window.KAMPAI && KAMPAI.onReady) {
    KAMPAI.onReady((k) => {
      if (k.student && playerChip) {
        playerChip.textContent = '👤 ' + (k.student.displayName || 'นักคิดเลข');
        playerChip.style.display = 'flex';
      }
      if (k.stats) {
        const bestEl = document.getElementById('ms-best');
        const playsEl = document.getElementById('ms-plays');
        if (bestEl) bestEl.textContent = k.stats.personalBest || 0;
        if (playsEl) playsEl.textContent = k.stats.playsCount || 0;
      }
    });
  }

  initRenderer();
  if (!use3D) render2D();
})();
