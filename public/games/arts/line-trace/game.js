/* game.js — "Line Trace Art" (Core v2 + KampaiJuice + KampaiVersus 3 modes) */

let currentScore = 0;
let completedShapes = 0;
let currentLevelIndex = 0;
let currentPointIndex = 0;
let drawingStarted = false;
let userDrawnPoints = [];
let levelAccuracySum = 0;
let levelAccuracyCount = 0;
let isLevelCompleted = false;
let templatesOrder = [];

const CONFIG = window.GAME_CONFIG;
KAMPAI.setSlug(CONFIG.SLUG);
const TEMPLATES = window.GAME_DATA.templates;

let canvas, ctx;
let isDrawing = false;
let eventsBound = false;
let pulseTimer = 0;
let loopRaf = 0, lastFrameTs = 0;
let started = false, isGameOver = false, isPaused = false, singleMode = true, fromVersusEnd = false;
let startedAt = 0, pausedAt = 0, pausedTotalMs = 0;
let qrand = Math.random, vs = null, lastRivalKey = '';

// Confetti pool powered by KampaiJuice
const confettiCanvas = document.getElementById('confetti-canvas');
const confettiCtx = confettiCanvas.getContext('2d');
const confettiPool = KampaiJuice.createParticlePool(120);
let confettiRaf = 0, lastConfettiTs = 0;

function resizeConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
resizeConfetti();
window.addEventListener('resize', resizeConfetti);

function stopConfetti() {
  if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = 0; }
  confettiPool.clear();
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
}

function launchConfetti(x, y, count) {
  resizeConfetti();
  confettiPool.spawn(x, y, { count: count || 40, shape: 'confetti', speed: 240, spread: Math.PI * 2 });
  if (!confettiRaf && !isPaused) {
    lastConfettiTs = performance.now();
    confettiRaf = requestAnimationFrame(stepConfetti);
  }
}

function stepConfetti(now) {
  confettiRaf = 0;
  if (isPaused) return;
  const dt = Math.min(0.05, Math.max(0, (now - lastConfettiTs) / 1000));
  lastConfettiTs = now;
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiPool.update(dt);
  confettiPool.draw(confettiCtx);
  if (confettiPool.activeCount() > 0) confettiRaf = requestAnimationFrame(stepConfetti);
}

function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function updateRivalStrip(list) {
  const el = document.getElementById('rival-strip');
  if (!el) return;
  const rivals = (Array.isArray(list) ? list : []).filter((o) => o && !o.me);
  if (!rivals.length) {
    if (lastRivalKey !== '') { lastRivalKey = ''; el.innerHTML = ''; el.classList.remove('on'); }
    return;
  }
  const key = rivals.map((o) => `${o.name || 'คู่แข่ง'}:${Math.round(o.v != null ? o.v : (o.score || 0))}`).join('|');
  if (key === lastRivalKey) return;
  lastRivalKey = key;
  el.innerHTML = rivals.map((o) => {
    const val = Math.round(o.v != null ? o.v : (o.score || 0));
    return `<span class="rv-pill">🏁 ${escHtml(o.name || 'คู่แข่ง')} · ${val}</span>`;
  }).join('');
  el.classList.add('on');
}

function ensureVersus() {
  if (vs) return vs;
  vs = KampaiVersus.create({
    rankBy: 'score',
    duration: 75,
    title: 'ลากเส้นตามแบบ',
    onPlay: ({ rng }) => startVersus(rng),
    onEnd: () => {
      fromVersusEnd = true;
      isGameOver = true;
      started = false;
      isDrawing = false;
      if (loopRaf) { cancelAnimationFrame(loopRaf); loopRaf = 0; }
      stopConfetti();
      KampaiJuice.reset();
      KAMPAI.sound.stopSpeak();
      KAMPAI.sound.bgmStop();
      document.getElementById('gameover-screen').style.display = 'none';
      document.getElementById('level-complete-overlay').style.display = 'none';
    },
    onOpponent: updateRivalStrip
  });
  return vs;
}

function openVersus() {
  KAMPAI.sound.unlock();
  ensureVersus().openMenu();
}

function shuffleOrder(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(qrand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

KAMPAI.onReady((sdk) => {
  const bestScore = sdk.stats?.personalBest || 0;
  const playCount = sdk.stats?.playsCount || 0;
  const bestEl = document.getElementById('ms-best');
  const playsEl = document.getElementById('ms-plays');
  if (bestEl) bestEl.textContent = bestScore;
  if (playsEl) playsEl.textContent = playCount;

  renderLeaderboard(sdk.leaderboard, 'score-list');

  if (sdk.student) {
    const chip = document.getElementById('player-chip');
    if (chip) {
      const studentName = sdk.student.displayName || sdk.student.name || '';
      chip.style.display = 'flex';
      chip.innerHTML = `<div class="pc-init">${escHtml(studentName.charAt(0) || '?')}</div><span>${escHtml(studentName)}</span>`;
    }
  }

  sdk.sound.mountToggles();
  sdk.sound.defaultBgm(CONFIG.BGM || 'cheerful');
});

function beginCommon(order) {
  if (loopRaf) { cancelAnimationFrame(loopRaf); loopRaf = 0; }
  stopConfetti();
  KampaiJuice.reset();
  KAMPAI.sound.stopSpeak();
  KAMPAI.beginRound();
  templatesOrder = order;
  currentScore = 0;
  completedShapes = 0;
  currentLevelIndex = 0;
  isGameOver = false;
  isPaused = false;
  pausedAt = 0;
  pausedTotalMs = 0;
  startedAt = Date.now();
  started = true;
  lastRivalKey = '';
  const rs = document.getElementById('rival-strip');
  if (rs) { rs.innerHTML = ''; rs.classList.remove('on'); }
  const kr = document.getElementById('kampai-result');
  if (kr) kr.innerHTML = '';

  document.getElementById('blocker').style.display = 'none';
  document.getElementById('gameover-screen').style.display = 'none';
  document.getElementById('level-complete-overlay').style.display = 'none';
  document.getElementById('hud').style.display = 'flex';
  document.getElementById('play').style.display = 'flex';

  canvas = document.getElementById('paint-canvas');
  ctx = canvas.getContext('2d');
  if (!eventsBound) {
    setupCanvasEvents();
    eventsBound = true;
  }

  loadLevel(0);
  KAMPAI.sound.setBgmIntensity(0);
  KAMPAI.sound.bgmStart();
  lastFrameTs = performance.now();
  loopRaf = requestAnimationFrame(gameLoop);
}

function startGame() {
  KAMPAI.sound.unlock();
  if (vs && typeof vs.leave === 'function') vs.leave(false);
  singleMode = true;
  fromVersusEnd = false;
  qrand = Math.random;
  beginCommon(TEMPLATES.slice());
}

function startVersus(rng) {
  KAMPAI.sound.unlock();
  singleMode = false;
  fromVersusEnd = false;
  qrand = typeof rng === 'function' ? rng : Math.random;
  beginCommon(shuffleOrder(TEMPLATES));
}

function restartGame() {
  startGame();
}

function goHomeSafe() {
  if (loopRaf) { cancelAnimationFrame(loopRaf); loopRaf = 0; }
  stopConfetti();
  KampaiJuice.reset();
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();
  if (vs && typeof vs.leave === 'function') vs.leave(false);
  KAMPAI.goHome();
}

function finishForTest() {
  if (!started) startGame();
  endGame();
}

function setupCanvasEvents() {
  const startDrawing = (e) => {
    if (isLevelCompleted || isGameOver || fromVersusEnd || !started) return;
    e.preventDefault();
    const coords = getCanvasCoords(e);
    if (!coords) return;
    const template = templatesOrder[currentLevelIndex];
    const startPoint = template.points[0];
    const dist = Math.hypot(coords.x - startPoint.x, coords.y - startPoint.y);

    if (dist < 38) {
      isDrawing = true;
      drawingStarted = true;
      currentPointIndex = 0;
      userDrawnPoints = [coords];
      levelAccuracySum = 100;
      levelAccuracyCount = 1;
      document.getElementById('feedback-text').textContent = 'กำลังลากเส้น... ระวังอย่าให้ออกนอกเส้นประ';
      KAMPAI.sound.play('click');
    } else {
      document.getElementById('feedback-text').textContent = '⚠️ ต้องกดเริ่มลากที่จุดวงกลมสีเหลืองกระพริบ';
      KampaiJuice.shakeElement(canvas, 0.25);
    }
  };

  const drawMove = (e) => {
    if (!isDrawing || isLevelCompleted || isGameOver || fromVersusEnd) return;
    e.preventDefault();
    const coords = getCanvasCoords(e);
    if (!coords) return;
    userDrawnPoints.push(coords);

    const template = templatesOrder[currentLevelIndex];
    const segmentStart = template.points[currentPointIndex];
    const segmentEnd = template.points[currentPointIndex + 1];
    if (!segmentEnd) return;

    const dist = getDistanceToSegment(coords, segmentStart, segmentEnd);
    let accuracy = 100 - ((dist - 12) / 33) * 100;
    accuracy = Math.max(0, Math.min(100, accuracy));
    levelAccuracySum += accuracy;
    levelAccuracyCount++;

    const currentAvgAccuracy = Math.round(levelAccuracySum / levelAccuracyCount);
    document.getElementById('accuracy-value').textContent = currentAvgAccuracy;
    document.getElementById('acc-fill').style.width = `${currentAvgAccuracy}%`;

    const distToEnd = Math.hypot(coords.x - segmentEnd.x, coords.y - segmentEnd.y);
    if (distToEnd < 22) {
      currentPointIndex++;
      if (currentPointIndex === template.points.length - 1) {
        completeLevel();
      } else {
        KAMPAI.sound.play('coin');
      }
    }
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    isDrawing = false;
    if (!isLevelCompleted && drawingStarted) {
      document.getElementById('feedback-text').textContent = 'ลากเส้นหลุดมือ! ลองกดที่จุดวงกลมกระพริบเพื่อลากใหม่อีกครั้ง';
    }
  };

  canvas.addEventListener('mousedown', startDrawing);
  canvas.addEventListener('mousemove', drawMove);
  canvas.addEventListener('mouseup', stopDrawing);
  canvas.addEventListener('mouseleave', stopDrawing);
  canvas.addEventListener('touchstart', startDrawing, { passive: false });
  canvas.addEventListener('touchmove', drawMove, { passive: false });
  canvas.addEventListener('touchend', stopDrawing);
  canvas.addEventListener('touchcancel', stopDrawing);
}

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const pt = (e.touches && e.touches.length) ? e.touches[0] : ((e.changedTouches && e.changedTouches.length) ? e.changedTouches[0] : e);
  return {
    x: ((pt.clientX - rect.left) / rect.width) * canvas.width,
    y: ((pt.clientY - rect.top) / rect.height) * canvas.height
  };
}

function getDistanceToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function loadLevel(index) {
  currentLevelIndex = index;
  currentPointIndex = 0;
  isDrawing = false;
  drawingStarted = false;
  userDrawnPoints = [];
  levelAccuracySum = 100;
  levelAccuracyCount = 1;
  isLevelCompleted = false;

  const template = templatesOrder[index];
  document.getElementById('level-value').textContent = index + 1;
  document.getElementById('shape-emoji').textContent = template.emoji;
  document.getElementById('shape-emoji').style.color = template.color;
  document.getElementById('shape-title-th').textContent = `รูป${template.nameTh}`;
  document.getElementById('shape-title-en').textContent = template.nameEn;
  document.getElementById('accuracy-value').textContent = '100';
  document.getElementById('acc-fill').style.width = '100%';
  document.getElementById('feedback-text').textContent = 'แตะจุดวงกลมกระพริบเพื่อเริ่มต้นวาด!';
  document.getElementById('level-complete-overlay').style.display = 'none';
  document.getElementById('score-value').textContent = currentScore;
}

function restartLevel() {
  if (!started || isGameOver) return;
  KAMPAI.sound.play('click');
  loadLevel(currentLevelIndex);
}

function completeLevel() {
  isLevelCompleted = true;
  isDrawing = false;
  const template = templatesOrder[currentLevelIndex];
  const finalAccuracy = Math.round(levelAccuracySum / levelAccuracyCount);
  const pointsEarned = Math.round(CONFIG.BASE_SCORE * (finalAccuracy / 100));
  currentScore += pointsEarned;
  const passed = finalAccuracy >= CONFIG.MIN_ACCURACY;
  if (passed) completedShapes++;
  document.getElementById('score-value').textContent = currentScore;

  document.getElementById('complete-title').textContent = passed ? '✨ วาดสำเร็จ!' : '❌ เกือบผ่านแล้ว!';
  document.getElementById('complete-emoji').textContent = template.emoji;
  document.getElementById('complete-emoji').style.color = template.color;
  document.getElementById('complete-accuracy').textContent = `${finalAccuracy}%`;
  document.getElementById('complete-points').textContent = pointsEarned;
  document.getElementById('level-complete-overlay').style.display = 'flex';

  const r = canvas.getBoundingClientRect();
  if (passed) {
    KAMPAI.sound.correct();
    KAMPAI.sound.setBgmIntensity(Math.min(1, completedShapes / templatesOrder.length));
    KampaiJuice.feedback('large', { x: r.left + r.width / 2, y: r.top + r.height / 2, color: '#4ade80', text: `+${pointsEarned}`, targetEl: canvas });
  } else {
    KAMPAI.sound.wrong();
    KampaiJuice.feedback('small', { x: r.left + r.width / 2, y: r.top + r.height / 2, color: '#f87171', text: `${finalAccuracy}%` });
  }

  if (!singleMode && vs) vs.report(currentScore, { correct: completedShapes });
}

function nextLevel() {
  if (isGameOver || fromVersusEnd) return;
  if (currentLevelIndex + 1 < templatesOrder.length) {
    loadLevel(currentLevelIndex + 1);
  } else {
    endGame();
  }
}

function gameLoop(now) {
  loopRaf = 0;
  if (!started || isGameOver || isPaused) return;
  const dt = Math.min(0.05, Math.max(0, (now - lastFrameTs) / 1000));
  lastFrameTs = now;
  pulseTimer += dt * 4.8;

  if (canvas && ctx && templatesOrder[currentLevelIndex]) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const template = templatesOrder[currentLevelIndex];

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 4;
    ctx.setLineDash([6, 6]);
    template.points.forEach((p, idx) => { if (idx === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();
    ctx.setLineDash([]);

    if (isLevelCompleted) {
      ctx.beginPath();
      ctx.fillStyle = template.color + '40';
      template.points.forEach((p, idx) => { if (idx === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.fill();

      ctx.beginPath();
      ctx.strokeStyle = template.color;
      ctx.lineWidth = 8;
      template.points.forEach((p, idx) => { if (idx === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.stroke();
    } else {
      if (currentPointIndex > 0) {
        ctx.beginPath();
        ctx.strokeStyle = template.color;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 0; i <= currentPointIndex; i++) {
          const p = template.points[i];
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      const nextEnd = template.points[currentPointIndex + 1];
      if (nextEnd) {
        const nextStart = template.points[currentPointIndex];
        ctx.beginPath();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 6;
        ctx.setLineDash([4, 4]);
        ctx.moveTo(nextStart.x, nextStart.y);
        ctx.lineTo(nextEnd.x, nextEnd.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (isDrawing && userDrawnPoints.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        userDrawnPoints.forEach((p, idx) => { if (idx === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
        ctx.stroke();
      }
      const targetPoint = template.points[currentPointIndex + 1] || template.points[0];
      const pulseRadius = 10 + Math.sin(pulseTimer) * 4;
      ctx.beginPath();
      ctx.arc(targetPoint.x, targetPoint.y, pulseRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#eab308';
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  loopRaf = requestAnimationFrame(gameLoop);
}

function endGame() {
  if (fromVersusEnd || isGameOver) return;
  if (vs && typeof vs.finish === 'function' && vs.finish(currentScore, { correct: completedShapes })) return;
  isGameOver = true;
  started = false;
  if (loopRaf) { cancelAnimationFrame(loopRaf); loopRaf = 0; }
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();

  const maxScore = CONFIG.BASE_SCORE * templatesOrder.length;
  let stars = 0;
  if (currentScore >= CONFIG.STAR_THRESHOLDS[2]) stars = 3;
  else if (currentScore >= CONFIG.STAR_THRESHOLDS[1]) stars = 2;
  else if (currentScore >= CONFIG.STAR_THRESHOLDS[0]) stars = 1;

  if (stars >= 1) { KAMPAI.sound.victory(); document.getElementById('go-title').textContent = '🎉 ยอดเยี่ยมมาก!'; }
  else { KAMPAI.sound.gameOver(); document.getElementById('go-title').textContent = 'จบเกม!'; }

  const elapsedSec = Math.max(0, Math.round((Date.now() - startedAt - pausedTotalMs) / 1000));
  KAMPAI.submitScore(currentScore, { stars, correct: completedShapes, durationSec: elapsedSec });
  renderLeaderboard(KAMPAI.leaderboard, 'score-list-gameover');

  let starStr = '';
  for (let i = 1; i <= 3; i++) starStr += i <= stars ? '⭐' : '☆';
  document.getElementById('star-display').textContent = starStr;
  document.getElementById('go-summary').textContent = `คุณวาดภาพครบ ${completedShapes}/${templatesOrder.length} แบบ ทำคะแนนรวมได้ ${currentScore} / ${maxScore} คะแนน!`;
  document.getElementById('final-score').textContent = currentScore;

  document.getElementById('gameover-screen').style.display = 'flex';
  document.getElementById('play').style.display = 'none';
  document.getElementById('level-complete-overlay').style.display = 'none';
  document.getElementById('hud').style.display = 'none';

  if (stars >= 2) launchConfetti(window.innerWidth / 2, window.innerHeight * 0.3, 60);
}

function renderLeaderboard(leaderboardData, containerId) {
  const listEl = document.getElementById(containerId);
  if (!listEl) return;
  listEl.innerHTML = '';
  if (!leaderboardData || leaderboardData.length === 0) {
    listEl.innerHTML = '<li class="lb-loading">ยังไม่มีประวัติคะแนน</li>';
    return;
  }
  leaderboardData.forEach((row, i) => {
    const isMe = row.isMe || (KAMPAI.student && (row.studentId === KAMPAI.student.id || row.student_id === KAMPAI.student.id));
    const li = document.createElement('li');
    if (isMe) li.className = 'me';
    const displayName = row.displayName || row.student_name || 'เพื่อนนักเรียน';
    const s = row.personalBest !== undefined ? row.personalBest : (row.score !== undefined ? row.score : 0);
    li.innerHTML = `<span><strong>#${i + 1}</strong> ${escHtml(displayName)}</span><span>⭐ ${Number(s).toLocaleString()}</span>`;
    listEl.appendChild(li);
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    isPaused = true;
    pausedAt = Date.now();
    isDrawing = false;
    if (loopRaf) { cancelAnimationFrame(loopRaf); loopRaf = 0; }
    if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = 0; }
    KAMPAI.sound.stopSpeak();
    KAMPAI.sound.bgmStop();
  } else if (isPaused) {
    isPaused = false;
    if (started && !isGameOver) {
      pausedTotalMs += Math.max(0, Date.now() - pausedAt);
      KAMPAI.sound.bgmStart();
      if (!loopRaf) {
        lastFrameTs = performance.now();
        loopRaf = requestAnimationFrame(gameLoop);
      }
    }
    pausedAt = 0;
    if (confettiPool.activeCount() > 0 && !confettiRaf) {
      lastConfettiTs = performance.now();
      confettiRaf = requestAnimationFrame(stepConfetti);
    }
  }
});

function cleanupBeforeExit() {
  if (loopRaf) { cancelAnimationFrame(loopRaf); loopRaf = 0; }
  stopConfetti();
  KampaiJuice.reset();
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();
  if (vs && typeof vs.leave === 'function') vs.leave(false);
}
window.addEventListener('beforeunload', cleanupBeforeExit);
window.addEventListener('pagehide', cleanupBeforeExit);
