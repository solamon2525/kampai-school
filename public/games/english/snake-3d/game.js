// game.js — Spelling Snake 3D (Core v2 + Kampai3D juice + KampaiJuice + TTS + 3-mode KampaiVersus)
(function() {
  const CONFIG = window.GAME_CONFIG || {
    SLUG: 'snake-3d', GRID_SIZE: 15, INITIAL_SPEED: 350, SPEED_UP_RATIO: 0.96, MIN_SPEED: 120, LIVES_LIMIT: 3, DISTRACTORS_COUNT: 4
  };

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function setIntensity(v) { if (KAMPAI.sound && typeof KAMPAI.sound.setBgmIntensity === 'function') KAMPAI.sound.setBgmIntensity(Math.max(0, Math.min(1, v))); }

  let score = 0, wordsCompleted = 0, lives = CONFIG.LIVES_LIMIT, currentCategory = null;
  let wordList = [], currentWordIndex = 0, targetWord = '', targetMeaning = '', targetEmoji = '', spelledWord = '';
  let snake = [], dir = { x: 0, z: -1 }, nextDir = { x: 0, z: -1 }, lettersInMap = [], powerUps = [];
  let gameInterval = null, powerUpTimeout = null, crashTimer = null, wordTimer = null, flashTimer = null;
  let speed = CONFIG.INITIAL_SPEED, isPlaying = false, isGameOver = false, isTransitioning = false, paused = false;
  let startedAt = 0, pausedAt = 0, pausedTotalMs = 0, lastAnimTs = 0;
  let gameRng = Math.random, animLoopRunning = false, rafId = 0, smoothLookTarget = null;
  let fromVersusEnd = false, lastRivalKey = '';
  let useFallback2D = false, fbCanvas = null, fbCtx = null;
  let scene, camera, renderer, gridContainer, snakeContainer, lettersContainer, particlesContainer;

  const scoreValEl = document.getElementById('score-val');
  const targetMeaningEl = document.getElementById('target-meaning');
  const spellingSlotsEl = document.getElementById('spelling-slots');
  const menuScreen = document.getElementById('menu-screen');
  const topicsListEl = document.getElementById('topics-list');
  const gameoverScreen = document.getElementById('gameover-screen');

  KAMPAI.sound.defaultBgm('cheerful');
  KAMPAI.sound.mountToggles();
  KAMPAI.onReady(function(K) {
    try {
      const s = K.student;
      if (s) {
        const chip = document.getElementById('player-chip');
        if (chip) {
          const av = s.photoUrl ? '<img src="' + esc(s.photoUrl) + '" alt="">' : '<div class="pc-init">' + esc((s.displayName || '?')[0]) + '</div>';
          chip.innerHTML = av + '<span>' + esc(s.displayName) + '</span>';
          chip.style.display = 'flex';
        }
      }
    } catch (e) {}
  });

  function updateRivals(list) {
    const el = document.getElementById('rival-strip'); if (!el) return;
    const rivals = (Array.isArray(list) ? list : []).filter((o) => o && !o.me);
    if (!rivals.length) {
      if (lastRivalKey !== '') { el.innerHTML = ''; el.classList.remove('on'); lastRivalKey = ''; }
      return;
    }
    const key = rivals.map((o) => (o.name || '') + ':' + (o.v != null ? o.v : (o.score || 0))).join('|');
    if (key === lastRivalKey) return;
    lastRivalKey = key;
    el.innerHTML = rivals.map((o) => `<span class="rv-chip">⚔️ ${esc(o.name || 'คู่แข่ง')}: ${esc(o.v != null ? o.v : (o.score || 0))}</span>`).join('');
    el.classList.add('on');
  }

  function clearTimers() {
    clearInterval(gameInterval); gameInterval = null;
    clearTimeout(powerUpTimeout); powerUpTimeout = null;
    clearTimeout(crashTimer); crashTimer = null;
    clearTimeout(wordTimer); wordTimer = null;
    clearInterval(flashTimer); flashTimer = null;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; animLoopRunning = false; }
  }

  const vs = KampaiVersus.create({
    duration: 60,
    title: 'งูกินคำศัพท์ 3 มิติ',
    rankBy: 'score',
    onPlay: function({ rng }) {
      if (!currentCategory) currentCategory = (window.GAME_TOPICS && window.GAME_TOPICS[0]?.slug) || 'animals';
      menuScreen.style.display = 'none';
      gameoverScreen.style.display = 'none';
      startGame(rng);
    },
    onEnd: function() {
      fromVersusEnd = true;
      isGameOver = true; isPlaying = false;
      clearTimers();
      try { KAMPAI.sound.stopSpeak(); } catch (_) {}
      try { KAMPAI.sound.bgmStop(); } catch (_) {}
      fromVersusEnd = false;
    },
    onOpponent: updateRivals
  });

  function goHomeSafe() {
    clearTimers();
    try { KAMPAI.sound.stopSpeak(); KAMPAI.sound.bgmStop(); } catch (_) {}
    if (vs && vs.leave) vs.leave();
    KAMPAI.goHome();
  }

  initMenu();
  init3D();

  document.getElementById('btn-start').addEventListener('click', () => {
    try { KAMPAI.sound.unlock(); } catch (_) {}
    if (!currentCategory) currentCategory = (window.GAME_TOPICS && window.GAME_TOPICS[0]?.slug) || 'animals';
    menuScreen.style.display = 'none';
    startGame(Math.random);
  });
  document.getElementById('btn-versus').addEventListener('click', () => {
    clearTimers(); try { KAMPAI.sound.unlock(); } catch (_) {} vs.openMenu();
  });
  document.getElementById('btn-restart').addEventListener('click', () => {
    try { KAMPAI.sound.unlock(); } catch (_) {}
    gameoverScreen.style.display = 'none';
    startGame(Math.random);
  });
  document.getElementById('btn-exit').addEventListener('click', goHomeSafe);
  document.getElementById('quit-btn').addEventListener('click', goHomeSafe);
  document.getElementById('listen-btn').addEventListener('click', speakTargetWord);
  document.getElementById('finishTestBtn').addEventListener('click', endGame);

  function speakTargetWord() {
    if (!targetWord) return;
    try { KAMPAI.sound.speak(targetWord.toLowerCase(), 'en-US'); } catch (_) {}
  }

  function initMenu() {
    topicsListEl.innerHTML = '';
    const topics = window.GAME_TOPICS || [];
    topics.forEach(t => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'topic-btn';
      btn.innerHTML = `<div class="topic-icon">${t.icon}</div><div class="topic-info"><div class="topic-name">${esc(t.title)}</div><div class="topic-count">${t.count} คำศัพท์</div></div>`;
      btn.addEventListener('click', () => {
        try { KAMPAI.sound.unlock(); } catch (_) {}
        currentCategory = t.slug;
        menuScreen.style.display = 'none';
        startGame(Math.random);
      });
      topicsListEl.appendChild(btn);
    });
    document.getElementById('dpad').style.display = 'none';
  }

  function startGame(rng) {
    clearTimers();
    gameRng = (typeof rng === 'function') ? rng : Math.random;
    score = 0; wordsCompleted = 0; lives = CONFIG.LIVES_LIMIT; currentWordIndex = 0;
    speed = CONFIG.INITIAL_SPEED; isGameOver = false; isPlaying = true; isTransitioning = false; paused = false;
    startedAt = Date.now(); pausedAt = 0; pausedTotalMs = 0; lastAnimTs = 0;
    if (smoothLookTarget) smoothLookTarget.set(0, 0, 0);
    const rs = document.getElementById('kampai-result'); if (rs) rs.innerHTML = '';
    updateRivals([]);
    KAMPAI.beginRound();
    if (window.KampaiJuice && KampaiJuice.reset) KampaiJuice.reset();
    setIntensity(0.25);
    updateScoreUI(); updateLivesUI();
    document.getElementById('dpad').style.display = ('ontouchstart' in window) ? 'grid' : 'none';
    try { KAMPAI.sound.bgmStart(); } catch (_) {}
    if (!currentCategory) currentCategory = (window.GAME_TOPICS && window.GAME_TOPICS[0]?.slug) || 'animals';
    wordList = shuffle([...(window.GAME_DATA[currentCategory] || [])]);
    nextWord();
    if (!animLoopRunning) { animLoopRunning = true; rafId = requestAnimationFrame(animate); }
  }

  function nextWord() {
    if (isGameOver || !wordList.length) return;
    if (currentWordIndex >= wordList.length) { wordList = shuffle([...window.GAME_DATA[currentCategory]]); currentWordIndex = 0; }
    const wordData = wordList[currentWordIndex];
    targetWord = wordData.en.toUpperCase();
    targetMeaning = wordData.th;
    targetEmoji = wordData.emoji;
    spelledWord = '';
    targetMeaningEl.innerHTML = `${targetEmoji} ${esc(targetMeaning)}`;
    buildSpellingSlots();
    resetSnake();
    spawnLetters();
    speakTargetWord();
    startTickLoop();
    isTransitioning = false;
  }

  function buildSpellingSlots() {
    spellingSlotsEl.innerHTML = '';
    for (let i = 0; i < targetWord.length; i++) {
      const slot = document.createElement('div');
      slot.className = 'letter-slot'; slot.id = `slot-${i}`; slot.textContent = targetWord[i];
      spellingSlotsEl.appendChild(slot);
    }
  }
  function updateLivesUI() {
    for (let i = 1; i <= 3; i++) {
      const heart = document.getElementById(`h-${i}`);
      if (heart) heart.classList.toggle('lost', i > lives);
    }
  }
  function updateScoreUI() { scoreValEl.textContent = String(score).padStart(4, '0'); }

  function clearContainer(c) {
    if (!c) return;
    if (window.Kampai3D && Kampai3D.clearGroup) { Kampai3D.clearGroup(c); return; }
    while (c.children && c.children.length > 0) c.remove(c.children[0]);
  }

  function resetSnake() {
    clearContainer(snakeContainer);
    clearContainer(particlesContainer);
    powerUps = [];
    snake = [];
    dir = { x: 0, z: -1 }; nextDir = { x: 0, z: -1 };
    const mid = Math.floor(CONFIG.GRID_SIZE / 2);
    createSnakeSegment(mid, mid, true);
    createSnakeSegment(mid, mid + 1, false);
    createSnakeSegment(mid, mid + 2, false);
  }

  function createSnakeSegment(x, z, isHead = false) {
    let mesh = null;
    if (!useFallback2D && snakeContainer) {
      const size = isHead ? 0.95 : 0.85;
      const geo = new THREE.BoxGeometry(size, size, size);
      const mat = new THREE.MeshPhongMaterial({ color: isHead ? 0x2e7d32 : 0x7cb342, flatShading: true, shininess: 10 });
      mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.position.set(x - CONFIG.GRID_SIZE / 2 + 0.5, isHead ? 0.48 : 0.43, z - CONFIG.GRID_SIZE / 2 + 0.5);
      if (isHead) {
        const eyeGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat); leftEye.position.set(-0.35, 0.2, -0.4); mesh.add(leftEye);
        const leftPupil = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), pupilMat); leftPupil.position.set(0, 0, -0.06); leftEye.add(leftPupil);
        const rightEye = leftEye.clone(); rightEye.position.x = 0.35; mesh.add(rightEye);
      }
      snakeContainer.add(mesh);
    }
    if (isHead) snake.unshift({ x, z, mesh });
    else snake.push({ x, z, mesh });
  }

  function spawnLetters() {
    clearContainer(lettersContainer);
    lettersInMap = [];
    const nextCharIndex = spelledWord.length;
    if (nextCharIndex >= targetWord.length) return;
    const correctChar = targetWord[nextCharIndex];
    const lettersToSpawn = [correctChar];
    while (lettersToSpawn.length < 1 + CONFIG.DISTRACTORS_COUNT) {
      const randomChar = String.fromCharCode(65 + Math.floor(gameRng() * 26));
      if (randomChar !== correctChar) lettersToSpawn.push(randomChar);
    }
    if (gameRng() < 0.5 && targetWord.length > 1) lettersToSpawn.push(correctChar);
    const occupied = new Set();
    snake.forEach(seg => occupied.add(`${seg.x},${seg.z}`));
    lettersToSpawn.forEach(char => {
      let x, z, key, found = false, attempts = 0;
      while (!found && attempts < 100) {
        attempts++;
        x = Math.floor(gameRng() * CONFIG.GRID_SIZE); z = Math.floor(gameRng() * CONFIG.GRID_SIZE); key = `${x},${z}`;
        if (!occupied.has(key)) { occupied.add(key); found = true; }
      }
      if (found) createLetterBox(x, z, char, char === correctChar);
    });
  }

  function createLetterBox(x, z, char, isCorrect) {
    if (!isCorrect && gameRng() < 0.15) spawnPowerUp(x, z);
    let hoverGroup = null;
    if (!useFallback2D && lettersContainer) {
      const geo = new THREE.BoxGeometry(0.85, 0.85, 0.85);
      const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = isCorrect ? '#f57c00' : '#455a64'; ctx.fillRect(0, 0, 128, 128);
        ctx.lineWidth = 10; ctx.strokeStyle = isCorrect ? '#ffd54f' : '#90a4ae'; ctx.strokeRect(5, 5, 118, 118);
        ctx.font = 'bold 72px monospace'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(char, 64, 64);
      }
      const texture = new THREE.CanvasTexture(canvas);
      const mat = new THREE.MeshPhongMaterial({ map: texture, flatShading: true, shininess: 30 });
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true;
      mesh.position.set(x - CONFIG.GRID_SIZE / 2 + 0.5, 0.6, z - CONFIG.GRID_SIZE / 2 + 0.5);
      hoverGroup = new THREE.Group(); hoverGroup.add(mesh); lettersContainer.add(hoverGroup);
    }
    lettersInMap.push({ x, z, char, isCorrect, mesh: hoverGroup, createdTime: Date.now() + gameRng() * 100 });
  }

  const POWERUP_TYPES = ['boost', 'shrink', 'time'];
  function spawnPowerUp(x, z) {
    const type = POWERUP_TYPES[Math.floor(gameRng() * POWERUP_TYPES.length)];
    let mesh = null;
    if (!useFallback2D && particlesContainer) {
      const colorMap = { boost: 0x2196f3, shrink: 0xe91e63, time: 0xffc107 };
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshPhongMaterial({ color: colorMap[type], emissive: colorMap[type], flatShading: true }));
      mesh.position.set(x - CONFIG.GRID_SIZE / 2 + 0.5, 0.5, z - CONFIG.GRID_SIZE / 2 + 0.5);
      particlesContainer.add(mesh);
    }
    powerUps.push({ x, z, type, mesh, collected: false });
  }

  function checkPowerUpCollision(nx, nz) {
    for (let i = 0; i < powerUps.length; i++) {
      const pu = powerUps[i];
      if (!pu.collected && pu.x === nx && pu.z === nz) {
        pu.collected = true;
        if (pu.mesh && particlesContainer) particlesContainer.remove(pu.mesh);
        if (pu.type === 'boost') {
          const orig = speed; speed = Math.max(CONFIG.MIN_SPEED, speed * 0.7); startTickLoop();
          clearTimeout(powerUpTimeout);
          powerUpTimeout = setTimeout(() => { speed = orig; if (isPlaying && !isGameOver) startTickLoop(); }, 5000);
          KAMPAI.sound.correct();
        } else if (pu.type === 'shrink' && snake.length > 3) {
          for (let k = 0; k < 2; k++) { const tail = snake.pop(); if (tail.mesh && snakeContainer) snakeContainer.remove(tail.mesh); }
          refreshSnakeBodyScaling();
          KAMPAI.sound.correct();
        } else if (pu.type === 'time') {
          score += 5; updateScoreUI(); KAMPAI.sound.correct();
        }
        powerUps.splice(i, 1); break;
      }
    }
  }

  function burstAtWorld(wx, wy, wz, color, count) {
    if (!useFallback2D && window.Kampai3D && Kampai3D.spawnBurst3D && particlesContainer) {
      Kampai3D.spawnBurst3D(particlesContainer, { x: wx, y: wy, z: wz }, color || '#ffd54f', count || 12);
    }
  }

  function gameTick() {
    if (!isPlaying || isGameOver || isTransitioning || paused) return;
    dir = nextDir;
    const head = snake[0];
    const newX = head.x + dir.x, newZ = head.z + dir.z;
    if (newX < 0 || newX >= CONFIG.GRID_SIZE || newZ < 0 || newZ >= CONFIG.GRID_SIZE) { handleCrash(); return; }
    for (let i = 0; i < snake.length - 1; i++) { if (snake[i].x === newX && snake[i].z === newZ) { handleCrash(); return; } }

    let ateLetter = false, hitIndex = -1;
    for (let i = 0; i < lettersInMap.length; i++) { if (lettersInMap[i].x === newX && lettersInMap[i].z === newZ) { hitIndex = i; break; } }

    if (hitIndex >= 0) {
      const targetL = lettersInMap[hitIndex];
      const wx = newX - CONFIG.GRID_SIZE / 2 + 0.5, wz = newZ - CONFIG.GRID_SIZE / 2 + 0.5;
      if (targetL.isCorrect) {
        spelledWord += targetL.char;
        const slotEl = document.getElementById(`slot-${spelledWord.length - 1}`);
        if (slotEl) slotEl.classList.add('filled');
        KAMPAI.sound.correct();
        burstAtWorld(wx, 0.7, wz, '#ffd54f', 12);
        if (window.Kampai3D && Kampai3D.addCameraTrauma) Kampai3D.addCameraTrauma(0.18);
        if (window.KampaiJuice) KampaiJuice.feedback('small', { color: '#4ade80', targetEl: spellingSlotsEl, text: targetL.char });
        ateLetter = true;
        if (targetL.mesh && lettersContainer) lettersContainer.remove(targetL.mesh);
        lettersInMap.splice(hitIndex, 1);
        if (spelledWord === targetWord) { handleWordSpelledComplete(); return; }
        else spawnLetters();
      } else {
        KAMPAI.sound.wrong();
        if (window.Kampai3D && Kampai3D.addCameraTrauma) Kampai3D.addCameraTrauma(0.35);
        if (window.KampaiJuice) KampaiJuice.feedback('small', { color: '#ef4444', targetEl: spellingSlotsEl, text: '✗' });
        flashSnakeRed();
        lives--; updateLivesUI();
        if (targetL.mesh && lettersContainer) lettersContainer.remove(targetL.mesh);
        lettersInMap.splice(hitIndex, 1);
        if (lives <= 0) { endGame(); return; }
      }
    }

    if (!ateLetter) {
      checkPowerUpCollision(newX, newZ);
      const tail = snake.pop(); tail.x = newX; tail.z = newZ;
      if (tail.mesh) tail.mesh.position.set(newX - CONFIG.GRID_SIZE / 2 + 0.5, 0.43, newZ - CONFIG.GRID_SIZE / 2 + 0.5);
      snake.unshift(tail);
    } else {
      createSnakeSegment(newX, newZ, true);
      const oldHead = snake[1];
      if (oldHead && oldHead.mesh) {
        oldHead.mesh.scale.set(0.9, 0.9, 0.9);
        if (oldHead.mesh.material && oldHead.mesh.material.color) oldHead.mesh.material.color.setHex(0x7cb342);
        while (oldHead.mesh.children && oldHead.mesh.children.length > 0) oldHead.mesh.remove(oldHead.mesh.children[0]);
      }
    }

    const headMesh = snake[0].mesh;
    if (headMesh) {
      headMesh.position.set(newX - CONFIG.GRID_SIZE / 2 + 0.5, 0.48, newZ - CONFIG.GRID_SIZE / 2 + 0.5);
      if (dir.x === 1) headMesh.rotation.y = -Math.PI / 2;
      else if (dir.x === -1) headMesh.rotation.y = Math.PI / 2;
      else if (dir.z === 1) headMesh.rotation.y = Math.PI;
      else if (dir.z === -1) headMesh.rotation.y = 0;
    }
    refreshSnakeBodyScaling();
  }

  function refreshSnakeBodyScaling() {
    for (let i = 1; i < snake.length; i++) {
      const m = snake[i].mesh;
      if (m && m.scale) { const sc = 0.9 - (i / snake.length) * 0.3; m.scale.set(sc, sc, sc); }
    }
  }

  function flashSnakeRed() {
    snake.forEach(seg => {
      if (seg.mesh && seg.mesh.material && seg.mesh.material.color) seg.mesh.material.color.setHex(0xef5350);
    });
    setTimeout(() => {
      snake.forEach((seg, idx) => {
        if (seg.mesh && seg.mesh.material && seg.mesh.material.color) seg.mesh.material.color.setHex(idx === 0 ? 0x2e7d32 : 0x7cb342);
      });
    }, 450);
  }

  function handleCrash() {
    KAMPAI.sound.wrong();
    if (window.Kampai3D && Kampai3D.addCameraTrauma) Kampai3D.addCameraTrauma(0.5);
    if (window.KampaiJuice) KampaiJuice.feedback('medium', { color: '#ef4444', flashColor: '#ef4444' });
    flashSnakeRed();
    lives--; updateLivesUI();
    if (lives <= 0) { endGame(); return; }
    isTransitioning = true;
    clearInterval(gameInterval); gameInterval = null;
    crashTimer = setTimeout(() => {
      if (isGameOver) return;
      resetSnake(); spawnLetters(); startTickLoop(); isTransitioning = false;
    }, 900);
  }

  function handleWordSpelledComplete() {
    isTransitioning = true;
    clearInterval(gameInterval); gameInterval = null;
    score += 10; wordsCompleted++;
    updateScoreUI();
    setIntensity(wordsCompleted >= 5 ? 0.9 : wordsCompleted >= 2 ? 0.55 : 0.25);
    if (window.KampaiJuice) KampaiJuice.feedback('large', { color: '#facc15', flashColor: '#4ade80', targetEl: document.getElementById('score-panel'), text: '+10' });
    if (typeof KAMPAI.sound.streak === 'function' && wordsCompleted >= 2) KAMPAI.sound.streak(wordsCompleted);
    if (KAMPAI.sound.speakBilingual) KAMPAI.sound.speakBilingual(targetWord.toLowerCase(), targetMeaning, { interrupt: false });
    if (vs && typeof vs.report === 'function') vs.report(score, { correct: wordsCompleted });
    let flashCount = 0;
    flashTimer = setInterval(() => {
      flashCount++;
      snake.forEach((seg, i) => {
        if (seg.mesh && seg.mesh.material && seg.mesh.material.color) seg.mesh.material.color.setHex(flashCount % 2 === 0 ? 0xffd54f : (i === 0 ? 0x2e7d32 : 0x7cb342));
      });
      if (flashCount >= 4) {
        clearInterval(flashTimer); flashTimer = null;
        currentWordIndex++;
        speed = Math.max(CONFIG.MIN_SPEED, speed * CONFIG.SPEED_UP_RATIO);
        nextWord();
      }
    }, 140);
  }

  function endGame() {
    if (isGameOver) return;
    isGameOver = true; isPlaying = false;
    clearTimers();
    try { KAMPAI.sound.stopSpeak(); } catch (_) {}
    try { KAMPAI.sound.bgmStop(); } catch (_) {}
    if (!fromVersusEnd && vs && typeof vs.finish === 'function' && vs.finish(score, { correct: wordsCompleted })) return;

    const won = wordsCompleted >= 2;
    if (won && typeof KAMPAI.sound.victory === 'function') KAMPAI.sound.victory();
    else KAMPAI.sound.gameOver();
    if (window.KampaiJuice) KampaiJuice.feedback(won ? 'large' : 'small', { color: won ? '#facc15' : '#94a3b8' });

    const elapsedSec = Math.max(0, Math.round((Date.now() - (startedAt || Date.now()) - pausedTotalMs) / 1000));
    try { KAMPAI.submitScore(score, { mode: 'snake-3d', category: currentCategory, words: wordsCompleted, elapsedSec }); } catch (_) {}
    document.getElementById('go-title').textContent = won ? '🏆 ยอดเยี่ยม!' : 'ภารกิจสิ้นสุด!';
    document.getElementById('go-desc').textContent = `สะกดสำเร็จ ${wordsCompleted} คำ · เวลา ${elapsedSec} วิ`;
    document.getElementById('go-score').innerHTML = `คะแนน: <b>${score}</b> แต้ม`;
    gameoverScreen.style.display = 'flex';
    document.getElementById('dpad').style.display = 'none';
  }

  function startTickLoop() {
    clearInterval(gameInterval);
    gameInterval = setInterval(gameTick, speed);
  }

  window.addEventListener('keydown', e => {
    if (!isPlaying || isGameOver || isTransitioning || paused) return;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { if (dir.z !== 1) nextDir = { x: 0, z: -1 }; }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { if (dir.z !== -1) nextDir = { x: 0, z: 1 }; }
    else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { if (dir.x !== 1) nextDir = { x: -1, z: 0 }; }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { if (dir.x !== -1) nextDir = { x: 1, z: 0 }; }
  });

  [['dp-up',{x:0,z:-1}],['dp-down',{x:0,z:1}],['dp-left',{x:-1,z:0}],['dp-right',{x:1,z:0}]].forEach(([id, td]) => {
    const el = document.getElementById(id); if (!el) return;
    const fn = e => {
      e.preventDefault(); if (!isPlaying || isGameOver || isTransitioning || paused) return;
      if (td.x !== 0 && dir.x === -td.x) return; if (td.z !== 0 && dir.z === -td.z) return;
      nextDir = td;
    };
    el.addEventListener('touchstart', fn, { passive: false });
    el.addEventListener('mousedown', fn);
  });

  function initFallback2D() {
    useFallback2D = true;
    const container = document.getElementById('canvas-container');
    fbCanvas = document.createElement('canvas');
    fbCanvas.style.cssText = 'display:block;width:100%;height:100%;';
    container.appendChild(fbCanvas);
    fbCtx = fbCanvas.getContext('2d');
    onWindowResize();
  }

  function drawFallback2D() {
    if (!fbCtx || !fbCanvas) return;
    const w = fbCanvas.width, h = fbCanvas.height;
    fbCtx.fillStyle = '#0f172a'; fbCtx.fillRect(0, 0, w, h);
    const sz = Math.min(w, h) * 0.72, cell = sz / CONFIG.GRID_SIZE;
    const ox = (w - sz) / 2, oy = (h - sz) / 2;
    fbCtx.fillStyle = '#8bc34a'; fbCtx.fillRect(ox, oy, sz, sz);
    lettersInMap.forEach(l => {
      fbCtx.fillStyle = l.isCorrect ? '#f57c00' : '#455a64';
      fbCtx.fillRect(ox + l.x * cell, oy + l.z * cell, cell - 1, cell - 1);
      fbCtx.fillStyle = '#fff'; fbCtx.font = `bold ${Math.max(10, Math.floor(cell * 0.65))}px sans-serif`;
      fbCtx.textAlign = 'center'; fbCtx.textBaseline = 'middle';
      fbCtx.fillText(l.char, ox + (l.x + 0.5) * cell, oy + (l.z + 0.5) * cell);
    });
    snake.forEach((seg, i) => {
      fbCtx.fillStyle = i === 0 ? '#2e7d32' : '#7cb342';
      fbCtx.fillRect(ox + seg.x * cell + 1, oy + seg.z * cell + 1, cell - 2, cell - 2);
    });
  }

  function init3D() {
    const container = document.getElementById('canvas-container');
    try {
      if (!window.THREE || typeof THREE.WebGLRenderer !== 'function') throw new Error('no THREE');
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x80deea);
      scene.fog = new THREE.FogExp2(0x80deea, 0.05);
      camera = new THREE.PerspectiveCamera(50, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 100);
      camera.position.set(0, 17, 13); camera.lookAt(0, 0, -1);
      smoothLookTarget = new THREE.Vector3(0, 0, 0);
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      if (renderer.shadowMap) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
      container.appendChild(renderer.domElement);
      gridContainer = new THREE.Group(); scene.add(gridContainer);
      snakeContainer = new THREE.Group(); scene.add(snakeContainer);
      lettersContainer = new THREE.Group(); scene.add(lettersContainer);
      particlesContainer = new THREE.Group(); scene.add(particlesContainer);
      scene.add(new THREE.AmbientLight(0xffffff, 0.6));
      const dirLight = new THREE.DirectionalLight(0xffffff, 0.8); dirLight.position.set(5, 22, 5);
      scene.add(dirLight);
      buildVoxelFloor(); buildBoundaryWalls();
    } catch (_) {
      renderer = null;
      initFallback2D();
    }
    window.addEventListener('resize', onWindowResize, false);
  }

  function buildVoxelFloor() {
    const geo = new THREE.BoxGeometry(1, 0.3, 1);
    const lMat = new THREE.MeshPhongMaterial({ color: 0x8bc34a, flatShading: true });
    const aMat = new THREE.MeshPhongMaterial({ color: 0x9ccc65, flatShading: true });
    for (let r = 0; r < CONFIG.GRID_SIZE; r++) {
      for (let c = 0; c < CONFIG.GRID_SIZE; c++) {
        const mesh = new THREE.Mesh(geo, (r + c) % 2 === 0 ? lMat : aMat);
        mesh.position.set(c - CONFIG.GRID_SIZE / 2 + 0.5, -0.15, r - CONFIG.GRID_SIZE / 2 + 0.5);
        gridContainer.add(mesh);
      }
    }
  }
  function buildBoundaryWalls() {
    const size = CONFIG.GRID_SIZE, geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshPhongMaterial({ color: 0x78909c, flatShading: true });
    const place = (x, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x - size / 2 + 0.5, 0.5, z - size / 2 + 0.5); gridContainer.add(m); };
    for (let c = -1; c <= size; c++) { place(c, -1); place(c, size); }
    for (let r = 0; r < size; r++) { place(-1, r); place(size, r); }
  }

  function onWindowResize() {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    if (useFallback2D && fbCanvas) { fbCanvas.width = w; fbCanvas.height = h; drawFallback2D(); return; }
    if (!camera || !renderer) return;
    camera.aspect = w / h; if (camera.updateProjectionMatrix) camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function animate(ts) {
    if (!isPlaying && !isGameOver) { animLoopRunning = false; rafId = 0; return; }
    animLoopRunning = true;
    const dt = lastAnimTs ? Math.min(0.05, Math.max(0, (ts - lastAnimTs) / 1000)) : 0.016;
    lastAnimTs = ts;
    if (!paused) {
      if (useFallback2D) drawFallback2D();
      else if (renderer && scene && camera) {
        const now = Date.now();
        lettersInMap.forEach(l => { if (l.mesh) l.mesh.position.y = Math.sin((now + l.createdTime) * 0.003) * 0.12; });
        if (snake.length > 0 && snake[0].mesh && smoothLookTarget) {
          const hp = snake[0].mesh.position;
          smoothLookTarget.x += (hp.x - smoothLookTarget.x) * 0.05;
          smoothLookTarget.z += (hp.z - smoothLookTarget.z) * 0.05;
          camera.lookAt(smoothLookTarget.x, 0, smoothLookTarget.z);
        }
        if (window.Kampai3D && Kampai3D.updateJuice) Kampai3D.updateJuice(dt, camera);
        renderer.render(scene, camera);
      }
    }
    rafId = requestAnimationFrame(animate);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { paused = true; pausedAt = Date.now(); }
    else if (paused) { paused = false; lastAnimTs = 0; if (pausedAt) pausedTotalMs += Date.now() - pausedAt; pausedAt = 0; }
  });

  window.addEventListener('beforeunload', () => {
    clearTimers();
    try { KAMPAI.sound.stopSpeak(); KAMPAI.sound.bgmStop(); } catch (_) {}
    clearContainer(snakeContainer); clearContainer(lettersContainer); clearContainer(particlesContainer);
  });

  function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(gameRng() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }
})();
