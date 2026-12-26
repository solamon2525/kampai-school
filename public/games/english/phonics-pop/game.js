/* game.js — Phonics Pop Game Logic (Core v2 + Juice + 3-mode KampaiVersus) */

const CFG = window.GAME_CONFIG;
const DATA = window.GAME_DATA;

KAMPAI.setSlug(CFG.SLUG);
KAMPAI.sound.defaultBgm(CFG.BGM || 'playful');

function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function setIntensity(v) {
  if (KAMPAI.sound && typeof KAMPAI.sound.setBgmIntensity === 'function') {
    KAMPAI.sound.setBgmIntensity(Math.max(0, Math.min(1, v)));
  }
}

// ═══ State Variables ═══
let currentMode = 'letters';
let currentLevel = 1;
let score = 0;
let lives = CFG.LIVES;
let combo = 1;
let comboStreak = 0;
let isOver = false;
let isPlaying = false;
let paused = false;
let startedAt = 0, pausedAt = 0, pausedTotalMs = 0;
let lastTs = 0;

let activeBalloons = [];
let targetItem = null;
let animationFrameId = null;
let correctCount = 0;
let soundTimeout = null;
let startTimeout = null;
let nextRoundTimeout = null;
let qrand = Math.random;
let fromVersusEnd = false;
let lastRivalKey = '';

// Confetti Setup
const canvas = document.getElementById('confetti-canvas');
const ctx = canvas.getContext('2d');
let confettiParticles = [];

// ═══ UI Helpers & Leaderboard ═══
function renderPlayer() {
  const s = KAMPAI.student, st = KAMPAI.stats;
  if (!s) return;
  const chip = document.getElementById('player-chip');
  const av = s.photoUrl ? `<img src="${esc(s.photoUrl)}" alt="">` : `<div class="pc-init">${esc((s.displayName||'?')[0])}</div>`;
  const best = st ? ` · <span class="pc-best">สถิติ ${st.personalBest.toLocaleString()}</span>` : '';
  chip.innerHTML = av + `<span>${esc(s.displayName)}${best}</span>`;
  chip.style.display = 'flex';
}
function renderMyStats() {
  const st = KAMPAI.stats;
  if (!st) return;
  document.getElementById('ms-best').innerText = (st.personalBest || 0).toLocaleString();
  document.getElementById('ms-plays').innerText = (st.playsCount || 0).toLocaleString();
  document.getElementById('my-stats').style.display = 'flex';
}
function renderLeaderboard(listId) {
  const el = document.getElementById(listId);
  if (!el) return;
  const rows = KAMPAI.leaderboard || [];
  if (!rows.length) { el.innerHTML = '<li class="lb-loading">ยังไม่มีผู้เล่น — เป็นคนแรกสิ!</li>'; return; }
  const medals = ['🥇','🥈','🥉'];
  el.innerHTML = rows.slice(0, 5).map((r) => {
    const av = r.photoUrl ? `<img class="lb-avatar" src="${esc(r.photoUrl)}" alt="">` : `<div class="lb-avatar-init">${esc((r.displayName||'?')[0])}</div>`;
    return `<li class="${r.isMe ? 'is-me' : ''}">
      <span class="lb-rank">${medals[r.rank-1] || r.rank}</span>${av}
      <div class="lb-info"><div class="lb-name">${esc(r.displayName)}${r.isMe ? ' (คุณ)' : ''}</div>
      <div class="lb-sub">${(r.personalBest||0).toLocaleString()} คะแนน · ${esc(r.classLabel||'')}</div></div>
    </li>`;
  }).join('');
}

KAMPAI.onReady(function () {
  renderPlayer();
  renderMyStats();
  renderLeaderboard('score-list');
});
KAMPAI.sound.mountToggles();

// ═══ 3-Mode KampaiVersus ═══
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

const vs = KampaiVersus.create({
  duration: 60,
  title: 'Phonics Pop',
  rankBy: 'score',
  onPlay: ({ rng }) => {
    clearTimers();
    qrand = rng || Math.random;
    startGame(currentMode || 'words', qrand);
  },
  onEnd: () => {
    fromVersusEnd = true;
    isOver = true; isPlaying = false;
    clearTimers();
    try { KAMPAI.sound.stopSpeak(); } catch (_) {}
    KAMPAI.sound.bgmStop();
    fromVersusEnd = false;
  },
  onOpponent: updateRivals
});

function openVersus() {
  clearTimers();
  try { KAMPAI.sound.stopSpeak(); KAMPAI.sound.bgmStop(); } catch (_) {}
  KAMPAI.sound.unlock();
  vs.openMenu();
}

function goHomeSafe() {
  clearTimers();
  try { KAMPAI.sound.stopSpeak(); KAMPAI.sound.bgmStop(); } catch (_) {}
  if (vs && vs.leave) vs.leave();
  KAMPAI.goHome();
}

function clearTimers() {
  if (animationFrameId) { cancelAnimationFrame(animationFrameId); animationFrameId = null; }
  if (soundTimeout) { clearTimeout(soundTimeout); soundTimeout = null; }
  if (startTimeout) { clearTimeout(startTimeout); startTimeout = null; }
  if (nextRoundTimeout) { clearTimeout(nextRoundTimeout); nextRoundTimeout = null; }
}

// ═══ Confetti Engine ═══
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function spawnConfetti(x, y, count) {
  const colors = ['#f43f5e', '#3b82f6', '#10b981', '#eab308', '#a855f7', '#ff7849', '#ffc82c'];
  const n = count || 36;
  for (let i = 0; i < n; i++) {
    confettiParticles.push({
      x: x, y: y,
      vx: (Math.random() - 0.5) * 600,
      vy: (Math.random() - 0.5) * 600 - 200,
      radius: Math.random() * 5 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 360
    });
  }
  if (confettiParticles.length > 160) confettiParticles.splice(0, confettiParticles.length - 160);
}

function updateConfetti(dt) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = confettiParticles.length - 1; i >= 0; i--) {
    const p = confettiParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt;
    p.alpha -= 1.0 * dt;
    p.rotation += p.rotationSpeed * dt;
    if (p.alpha <= 0) { confettiParticles.splice(i, 1); continue; }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation * Math.PI / 180);
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2);
    ctx.restore();
  }
}

// ═══ Audio playback ═══
function sayTarget() {
  if (!targetItem) return;
  const wave = document.getElementById('sound-wave');
  wave.classList.add('active');
  if (soundTimeout) clearTimeout(soundTimeout);
  soundTimeout = setTimeout(() => { wave.classList.remove('active'); }, 1200);
  KAMPAI.sound.speakBilingual(targetItem.speak, targetItem.thaiHint || targetItem.thai || targetItem.speak, { force: 'en', interrupt: true });
}
function replaySound() { sayTarget(); }

// ═══ Gameplay Functions ═══
function startGame(mode, rng) {
  clearTimers();
  currentMode = mode || currentMode || 'letters';
  qrand = (typeof rng === 'function') ? rng : Math.random;
  currentLevel = 1;
  score = 0;
  lives = CFG.LIVES;
  combo = 1;
  comboStreak = 0;
  correctCount = 0;
  isOver = false;
  isPlaying = true;
  paused = false;
  startedAt = Date.now(); pausedAt = 0; pausedTotalMs = 0; lastTs = 0;
  activeBalloons = [];
  confettiParticles = [];

  KAMPAI.beginRound();
  if (window.KampaiJuice && KampaiJuice.reset) KampaiJuice.reset();
  KAMPAI.sound.unlock();
  setIntensity(0.25);

  document.getElementById('blocker').style.display = 'none';
  document.getElementById('gameover-screen').style.display = 'none';
  document.getElementById('hud').style.display = 'flex';
  document.getElementById('level-value').innerText = currentLevel;
  document.getElementById('score-value').innerText = score;
  const rs = document.getElementById('kampai-result'); if (rs) rs.innerHTML = '';
  hideComboBadge();
  updateRivals([]);
  updateLivesDisplay();

  KAMPAI.sound.bgmStart();
  document.getElementById('balloon-container').innerHTML = '';

  pickRound();
  animationFrameId = requestAnimationFrame(tick);
}

function restartGame() {
  startGame(currentMode || 'letters', Math.random);
}

function updateLivesDisplay() {
  const container = document.getElementById('life-container');
  let hearts = '';
  for (let i = 0; i < CFG.LIVES; i++) hearts += i < lives ? '❤️' : '🤍';
  container.innerHTML = hearts;
}

function getItemsForMode() {
  if (currentMode === 'letters') return DATA.LETTERS;
  if (currentMode === 'blends') return DATA.BLENDS;
  return DATA.CVC_WORDS;
}

function pickRound() {
  if (isOver) return;
  const dataset = getItemsForMode();
  if (!dataset || dataset.length === 0) return;

  targetItem = dataset[Math.floor(qrand() * dataset.length)];
  const hintEl = document.getElementById('emoji-hint');
  if (currentMode === 'words' && targetItem.emoji) {
    hintEl.innerText = targetItem.emoji;
    hintEl.style.display = 'block';
  } else {
    hintEl.style.display = 'none';
  }

  const distractors = [];
  let guard = 0;
  while (distractors.length < CFG.BALLOONS_PER_ROUND - 1 && guard < 100) {
    guard++;
    const candidate = dataset[Math.floor(qrand() * dataset.length)];
    if (candidate.id !== targetItem.id && !distractors.some(d => d.id === candidate.id)) distractors.push(candidate);
  }
  const roundItems = [targetItem, ...distractors].sort(() => qrand() - 0.5);

  const container = document.getElementById('balloon-container');
  container.innerHTML = '';
  activeBalloons = [];

  const colors = ['#f43f5e', '#3b82f6', '#10b981', '#eab308', '#a855f7', '#ff7849', '#ff6b6b'];
  const gameWidth = container.clientWidth || window.innerWidth;
  const spacing = gameWidth / CFG.BALLOONS_PER_ROUND;
  const speed = Math.min(CFG.BALLOON_SPEED_START + (currentLevel - 1) * 0.18, CFG.BALLOON_SPEED_MAX);

  roundItems.forEach((item, index) => {
    const balloon = document.createElement('button');
    balloon.type = 'button';
    balloon.className = 'balloon';
    balloon.style.border = 'none';
    const displayVal = item.display || item.word || item.id;
    if (displayVal.length > 5) balloon.classList.add('long-text');
    balloon.innerHTML = `<span class="balloon-text">${esc(displayVal)}</span>`;

    const randomOffset = (qrand() - 0.5) * 15;
    const posX = spacing * index + spacing / 2 - 45 + randomOffset;
    const posY = -120 - (qrand() * 80);
    balloon.style.left = Math.max(10, Math.min(gameWidth - 100, posX)) + 'px';
    balloon.style.bottom = posY + 'px';
    const randomColor = colors[Math.floor(qrand() * colors.length)];
    balloon.style.background = randomColor;

    balloon.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onPop(item, balloon, posX + 45, window.innerHeight - (posY + 55), randomColor);
    });
    balloon.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPop(item, balloon, posX + 45, window.innerHeight - (posY + 55), randomColor);
      }
    });

    container.appendChild(balloon);
    activeBalloons.push({
      el: balloon, x: posX, y: posY,
      speed: (speed + (qrand() * 0.25)) * 60, // px/sec
      item: item, isTarget: item.id === targetItem.id, color: randomColor
    });
  });

  sayTarget();
}

function onPop(item, element, clientX, clientY, color) {
  if (isOver || element.classList.contains('wrong') || element.classList.contains('correct')) return;

  if (item.id === targetItem.id) {
    element.classList.add('correct');
    spawnConfetti(clientX, clientY, 28);
    const pts = CFG.BASE_SCORE * combo;
    score += pts;
    document.getElementById('score-value').innerText = score;
    comboStreak++;
    if (comboStreak >= CFG.COMBO_STEP) {
      combo = Math.min(combo + 1, CFG.COMBO_MAX);
      showComboBadge();
      if (typeof KAMPAI.sound.streak === 'function') KAMPAI.sound.streak(comboStreak);
    }
    correctCount++;
    if (correctCount % CFG.LEVEL_EVERY === 0) {
      currentLevel++;
      document.getElementById('level-value').innerText = currentLevel;
      if (typeof KAMPAI.sound.levelUp === 'function') KAMPAI.sound.levelUp();
    }
    setIntensity(currentLevel >= 4 ? 0.9 : currentLevel >= 2 ? 0.55 : 0.25);
    KAMPAI.sound.correct();
    if (window.KampaiJuice) KampaiJuice.feedback(comboStreak >= 3 ? 'large' : 'medium', { color, flashColor: '#4ade80', targetEl: document.getElementById('score-container'), text: '+' + pts, x: clientX, y: clientY });
    if (vs && typeof vs.report === 'function') vs.report(score, { correct: correctCount });
    KAMPAI.sound.speakBilingual(targetItem.speak, targetItem.thaiHint || targetItem.thai || targetItem.speak, { interrupt: false });

    activeBalloons = [];
    document.getElementById('balloon-container').innerHTML = '';
    nextRoundTimeout = setTimeout(pickRound, 850);
  } else {
    element.classList.add('wrong');
    KAMPAI.sound.wrong();
    combo = 1; comboStreak = 0; hideComboBadge();
    lives--;
    updateLivesDisplay();
    if (window.KampaiJuice) KampaiJuice.feedback('small', { color: '#ef4444', targetEl: element, text: '✗', x: clientX, y: clientY });
    if (lives <= 0) endGame();
  }
}

function showComboBadge() {
  const badge = document.getElementById('combo-badge');
  badge.innerText = `Combo x${combo}! 🔥`;
  badge.classList.add('show');
}
function hideComboBadge() {
  document.getElementById('combo-badge').classList.remove('show');
}

// ═══ Main Game Loop (dt clamped <= 0.05) ═══
function tick(ts) {
  if (isOver) { animationFrameId = null; return; }
  const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
  lastTs = ts;

  if (!paused) {
    const containerHeight = window.innerHeight;
    let targetEscaped = false;
    for (let i = activeBalloons.length - 1; i >= 0; i--) {
      const b = activeBalloons[i];
      b.y += b.speed * dt;
      b.el.style.bottom = b.y + 'px';
      if (b.y > containerHeight + 120) {
        b.el.remove();
        if (b.isTarget) targetEscaped = true;
        activeBalloons.splice(i, 1);
      }
    }
    if (targetEscaped) {
      KAMPAI.sound.wrong();
      if (window.KampaiJuice) KampaiJuice.feedback('small', { color: '#ef4444', text: '✗' });
      lives--;
      updateLivesDisplay();
      combo = 1; comboStreak = 0; hideComboBadge();
      if (lives <= 0) { endGame(); return; }
      activeBalloons.forEach(b => b.el.remove());
      activeBalloons = [];
      nextRoundTimeout = setTimeout(pickRound, 850);
    }
    updateConfetti(dt);
  }
  animationFrameId = requestAnimationFrame(tick);
}

function endGame() {
  if (isOver) return;
  isOver = true;
  isPlaying = false;
  clearTimers();
  try { KAMPAI.sound.stopSpeak(); } catch (e) {}
  KAMPAI.sound.bgmStop();
  if (!fromVersusEnd && vs && typeof vs.finish === 'function' && vs.finish(score, { correct: correctCount })) return;

  let stars = 0;
  if (score >= CFG.STAR_THRESHOLDS[2]) stars = 3;
  else if (score >= CFG.STAR_THRESHOLDS[1]) stars = 2;
  else if (score >= CFG.STAR_THRESHOLDS[0]) stars = 1;
  const won = stars >= 1;
  if (won && typeof KAMPAI.sound.victory === 'function') KAMPAI.sound.victory();
  else KAMPAI.sound.gameOver();
  if (window.KampaiJuice) KampaiJuice.feedback(won ? 'large' : 'small', { color: won ? '#facc15' : '#94a3b8' });

  const elapsedSec = Math.max(0, Math.round((Date.now() - (startedAt || Date.now()) - pausedTotalMs) / 1000));
  KAMPAI.submitScore(score, { mode: currentMode, level: currentLevel, correct: correctCount, elapsedSec });

  document.getElementById('star-row').innerText = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  document.getElementById('go-title').innerText = won ? '🏆 เก่งมาก!' : '🎉 จบเกม!';
  document.getElementById('final-score').innerText = score;
  const modeName = currentMode === 'letters' ? 'Letters' : (currentMode === 'blends' ? 'Blends' : 'Words');
  document.getElementById('go-summary').innerText = `โหมด: ${modeName} · เลเวลสูงสุด: ${currentLevel} · เวลา ${elapsedSec} วิ`;

  document.getElementById('hud').style.display = 'none';
  document.getElementById('gameover-screen').style.display = 'flex';
  renderLeaderboard('score-list-gameover');
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    paused = true;
    pausedAt = Date.now();
  } else if (paused) {
    paused = false;
    lastTs = 0;
    if (pausedAt) pausedTotalMs += Date.now() - pausedAt;
    pausedAt = 0;
  }
});

window.addEventListener('beforeunload', () => {
  clearTimers();
  try { KAMPAI.sound.stopSpeak(); KAMPAI.sound.bgmStop(); } catch (_) {}
});
