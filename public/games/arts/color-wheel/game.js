/* game.js — "Color Wheel Explorer" (Core v2 + KampaiJuice + KampaiVersus 3 modes) */

let currentScore = 0;
let currentLives = 3;
let correctCount = 0;
let streak = 0;
let currentTab = 'explore';
let currentTheory = 'none';
let selectedColorIndex = 0;
let currentQuestionIndex = 0;
let quizList = [];
let myPalette = [];
let qrand = Math.random;
let singleMode = true;
let started = false;
let isGameOver = false;
let fromVersusEnd = false;
let isPaused = false;
let startedAt = 0, pausedAt = 0, pausedTotalMs = 0;
let lastRivalKey = '';
let vs = null;

const CONFIG = window.GAME_CONFIG;
KAMPAI.setSlug(CONFIG.SLUG);
const COLORS = window.GAME_DATA.colors;
const THEORIES = window.GAME_DATA.theories;
const ALL_QUIZZES = window.GAME_DATA.quizzes;

// ═══ Confetti Particle Pool (KampaiJuice) ═══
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
  confettiPool.spawn(x, y, { count: count || 36, shape: 'confetti', speed: 240, spread: Math.PI * 2 });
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
  if (confettiPool.activeCount() > 0) {
    confettiRaf = requestAnimationFrame(stepConfetti);
  }
}

function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

// ═══ Rival Strip ═══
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
    duration: 60,
    title: 'วงล้อสีทฤษฎี',
    onPlay: ({ rng }) => startVersus(rng),
    onEnd: () => {
      fromVersusEnd = true;
      isGameOver = true;
      started = false;
      stopConfetti();
      KampaiJuice.reset();
      KAMPAI.sound.stopSpeak();
      KAMPAI.sound.bgmStop();
      setExploreTabEnabled(true);
      document.getElementById('gameover-screen').style.display = 'none';
      document.querySelectorAll('.option-btn').forEach((b) => { b.disabled = true; });
    },
    onOpponent: updateRivalStrip
  });
  return vs;
}

function openVersus() {
  KAMPAI.sound.unlock();
  ensureVersus().openMenu();
}

// ═══ SDK Ready ═══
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
  sdk.sound.defaultBgm(CONFIG.BGM || 'playful');
});

function setExploreTabEnabled(enabled) {
  const exploreBtn = document.getElementById('tab-explore');
  if (!exploreBtn) return;
  exploreBtn.disabled = !enabled;
  exploreBtn.style.display = enabled ? '' : 'none';
  exploreBtn.setAttribute('aria-disabled', enabled ? 'false' : 'true');
}

function resetCommonState() {
  stopConfetti();
  KampaiJuice.reset();
  KAMPAI.sound.stopSpeak();
  KAMPAI.beginRound();
  currentScore = 0;
  currentLives = CONFIG.LIVES;
  correctCount = 0;
  streak = 0;
  currentQuestionIndex = 0;
  isGameOver = false;
  isPaused = false;
  pausedAt = 0;
  pausedTotalMs = 0;
  startedAt = Date.now();
  lastRivalKey = '';
  const rs = document.getElementById('rival-strip');
  if (rs) { rs.innerHTML = ''; rs.classList.remove('on'); }
  const kr = document.getElementById('kampai-result');
  if (kr) kr.innerHTML = '';
  document.getElementById('blocker').style.display = 'none';
  document.getElementById('gameover-screen').style.display = 'none';
  document.getElementById('hud').style.display = 'flex';
  document.getElementById('main-area').style.display = 'flex';
  setExploreTabEnabled(singleMode);
  updateHUD();
}

function startGame() {
  KAMPAI.sound.unlock();
  if (vs && typeof vs.leave === 'function') vs.leave(false);
  singleMode = true;
  fromVersusEnd = false;
  qrand = Math.random;
  started = true;
  resetCommonState();
  initColorWheel();
  selectColor(0);
  setupTheorySelector();
  switchTab('explore');
  document.getElementById('life-container').style.display = '';
  KAMPAI.sound.setBgmIntensity(0);
  KAMPAI.sound.bgmStart();
}

function startVersus(rng) {
  KAMPAI.sound.unlock();
  singleMode = false;
  fromVersusEnd = false;
  qrand = typeof rng === 'function' ? rng : Math.random;
  started = true;
  resetCommonState();
  initColorWheel();
  selectColor(0);
  setupTheorySelector();
  setExploreTabEnabled(false);
  document.getElementById('life-container').style.display = 'none';
  switchTab('quiz', true);
  KAMPAI.sound.setBgmIntensity(0);
  KAMPAI.sound.bgmStart();
}

function restartGame() {
  startGame();
}

function goHomeSafe() {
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

function switchTab(tab, force) {
  if (!singleMode && !force && (tab !== 'quiz' || currentTab === 'quiz')) return;
  currentTab = tab;
  document.getElementById('tab-explore').classList.toggle('active', tab === 'explore');
  document.getElementById('tab-quiz').classList.toggle('active', tab === 'quiz');
  document.getElementById('explore-view').style.display = tab === 'explore' ? 'block' : 'none';
  document.getElementById('quiz-view').style.display = tab === 'quiz' ? 'block' : 'none';
  const modeText = document.getElementById('mode-text');
  if (tab === 'quiz') {
    modeText.textContent = singleMode ? 'โหมดทดสอบ' : 'โหมดแข่งขัน';
    initQuiz();
  } else {
    modeText.textContent = 'โหมดสำรวจ';
    clearQuizFeedback();
  }
}

// ═══ SVG Color Wheel ═══
function initColorWheel() {
  const segmentGroup = document.getElementById('wheel-segments');
  segmentGroup.innerHTML = '';
  const rInner = 65;
  const rOuter = 145;

  COLORS.forEach((color, i) => {
    const startAngle = i * 30 - 15 - 90;
    const endAngle = (i + 1) * 30 - 15 - 90;
    const pathData = getSectorPath(0, 0, rInner, rOuter, startAngle, endAngle);

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathData);
    path.setAttribute('fill', color.hex);
    path.setAttribute('class', 'wheel-sector');
    path.setAttribute('id', `sector-${i}`);
    path.setAttribute('style', `color: ${color.hex}`);
    path.setAttribute('tabindex', '0');
    path.setAttribute('role', 'button');
    path.setAttribute('aria-label', `${color.nameTh} (${color.nameEn})`);
    path.onclick = () => { KAMPAI.sound.play('click'); selectColor(i); };
    path.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); KAMPAI.sound.play('click'); selectColor(i); } };
    segmentGroup.appendChild(path);
  });
}

function getSectorPath(x, y, rInner, rOuter, startAngleDeg, endAngleDeg) {
  const toRad = Math.PI / 180;
  const s = startAngleDeg * toRad;
  const e = endAngleDeg * toRad;
  const x1i = x + rInner * Math.cos(s), y1i = y + rInner * Math.sin(s);
  const x2i = x + rInner * Math.cos(e), y2i = y + rInner * Math.sin(e);
  const x1o = x + rOuter * Math.cos(s), y1o = y + rOuter * Math.sin(s);
  const x2o = x + rOuter * Math.cos(e), y2o = y + rOuter * Math.sin(e);
  return `M ${x1i} ${y1i} L ${x1o} ${y1o} A ${rOuter} ${rOuter} 0 0 1 ${x2o} ${y2o} L ${x2i} ${y2i} A ${rInner} ${rInner} 0 0 0 ${x1i} ${y1i} Z`;
}

function selectColor(index) {
  selectedColorIndex = index;
  const color = COLORS[index];
  document.getElementById('info-title').textContent = `${color.nameTh} (${color.nameEn})`;
  document.getElementById('info-color-preview').style.backgroundColor = color.hex;
  document.getElementById('info-name-th').textContent = color.nameTh;
  document.getElementById('info-name-en').textContent = color.nameEn;
  document.getElementById('info-hex').textContent = color.hex;
  document.getElementById('info-level').textContent = color.level === 1 ? 'แม่สีขั้นที่ 1 (Primary)' : (color.level === 2 ? 'แม่สีขั้นที่ 2 (Secondary)' : 'แม่สีขั้นที่ 3 (Tertiary)');
  document.getElementById('info-tone').textContent = color.tone === 'warm' ? 'วรรณะร้อน (Warm Tone) 🔥' : (color.tone === 'cool' ? 'วรรณะเย็น (Cool Tone) ❄️' : 'เป็นได้ทั้ง 2 วรรณะ (สีกลาง) ⚖️');
  highlightWheel();
}

function setupTheorySelector() {
  const btns = document.querySelectorAll('.theory-btn');
  btns.forEach((btn) => {
    btn.onclick = () => {
      btns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentTheory = btn.getAttribute('data-theory');
      KAMPAI.sound.play('click');
      updateTheoryDescription();
      highlightWheel();
    };
  });
}

function updateTheoryDescription() {
  const titleEl = document.getElementById('theory-title');
  const descEl = document.getElementById('theory-desc');
  if (currentTheory === 'none') {
    titleEl.textContent = 'โหมดอิสระ';
    descEl.textContent = 'แตะที่สีใดก็ได้บนวงล้อสีเพื่อสำรวจชื่อ, รหัสสี, และข้อมูลวรรณะสีร้อนเย็นของสีนั้นๆ';
  } else {
    const theory = THEORIES.find((t) => t.id === currentTheory);
    if (theory) {
      titleEl.textContent = theory.nameTh;
      descEl.textContent = theory.descTh;
    }
  }
}

function highlightWheel() {
  const indices = new Set([selectedColorIndex]);
  const overlays = document.getElementById('wheel-overlays');
  overlays.innerHTML = '';
  const rCenter = 105;

  if (currentTheory === 'complementary') {
    const opp = (selectedColorIndex + 6) % 12;
    indices.add(opp);
    drawConnectionLine(selectedColorIndex, opp, rCenter, overlays);
  } else if (currentTheory === 'analogous') {
    indices.add((selectedColorIndex - 1 + 12) % 12);
    indices.add((selectedColorIndex + 1) % 12);
  } else if (currentTheory === 'triadic') {
    const t1 = (selectedColorIndex + 4) % 12;
    const t2 = (selectedColorIndex + 8) % 12;
    indices.add(t1); indices.add(t2);
    drawTriangle(selectedColorIndex, t1, t2, rCenter, overlays);
  }

  for (let i = 0; i < 12; i++) {
    const el = document.getElementById(`sector-${i}`);
    if (!el) continue;
    if (currentTheory === 'none' || indices.has(i)) {
      el.classList.remove('dimmed');
      el.classList.toggle('active', i === selectedColorIndex);
    } else {
      el.classList.add('dimmed');
      el.classList.remove('active');
    }
  }
}

function getAngleCenterCoords(index, radius) {
  const rad = (index * 30 - 90) * (Math.PI / 180);
  return { x: radius * Math.cos(rad), y: radius * Math.sin(rad) };
}

function drawConnectionLine(idx1, idx2, radius, container) {
  const p1 = getAngleCenterCoords(idx1, radius);
  const p2 = getAngleCenterCoords(idx2, radius);
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', p1.x); line.setAttribute('y1', p1.y);
  line.setAttribute('x2', p2.x); line.setAttribute('y2', p2.y);
  line.setAttribute('class', 'theory-line');
  container.appendChild(line);
}

function drawTriangle(idx1, idx2, idx3, radius, container) {
  const p1 = getAngleCenterCoords(idx1, radius);
  const p2 = getAngleCenterCoords(idx2, radius);
  const p3 = getAngleCenterCoords(idx3, radius);
  const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  poly.setAttribute('points', `${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`);
  poly.setAttribute('fill', 'none');
  poly.setAttribute('stroke', '#ffffff');
  poly.setAttribute('stroke-width', '2px');
  poly.setAttribute('stroke-dasharray', '4 4');
  poly.setAttribute('opacity', '0.7');
  container.appendChild(poly);
}

function addToPalette() {
  const color = COLORS[selectedColorIndex];
  if (myPalette.includes(color.hex)) return;
  if (myPalette.length >= 8) myPalette.shift();
  myPalette.push(color.hex);
  renderPalette();
  KAMPAI.sound.play('coin');
  KampaiJuice.popElement(document.getElementById('palette-colors'), { sx: 1.05, sy: 0.96, durMs: 160 });
}

function clearPalette() {
  myPalette = [];
  renderPalette();
  KAMPAI.sound.play('click');
}

function renderPalette() {
  const container = document.getElementById('palette-colors');
  container.innerHTML = '';
  myPalette.forEach((hex) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'palette-item';
    item.style.backgroundColor = hex;
    item.style.minWidth = '44px';
    item.style.minHeight = '44px';
    item.setAttribute('aria-label', `เลือกสี ${hex}`);
    item.onclick = () => {
      const idx = COLORS.findIndex((c) => c.hex === hex);
      if (idx !== -1) selectColor(idx);
    };
    container.appendChild(item);
  });
}

// ═══ QUIZ MODE ═══
function initQuiz() {
  currentScore = 0;
  currentLives = CONFIG.LIVES;
  correctCount = 0;
  streak = 0;
  currentQuestionIndex = 0;
  quizList = shuffle([...ALL_QUIZZES]).slice(0, 10);
  updateHUD();
  showQuestion();
}

function updateHUD() {
  document.getElementById('score-value').textContent = currentScore;
  let hearts = '';
  for (let i = 0; i < CONFIG.LIVES; i++) hearts += i < currentLives ? '❤️' : '🖤';
  document.getElementById('life-container').textContent = hearts;
}

function showQuestion() {
  clearQuizFeedback();
  if (isGameOver || fromVersusEnd) return;
  if (currentQuestionIndex >= quizList.length || (singleMode && currentLives <= 0)) {
    endGame();
    return;
  }
  const qData = quizList[currentQuestionIndex];
  document.getElementById('q-index').textContent = currentQuestionIndex + 1;
  document.getElementById('q-total').textContent = quizList.length;
  document.getElementById('question-text').textContent = qData.question;
  document.getElementById('progress-fill').style.width = `${(currentQuestionIndex / quizList.length) * 100}%`;

  const optionsContainer = document.getElementById('quiz-options');
  optionsContainer.innerHTML = '';
  qData.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-btn';
    btn.textContent = opt;
    btn.onclick = () => checkAnswer(idx, btn);
    optionsContainer.appendChild(btn);
  });
}

function checkAnswer(selectedIdx, clickedBtn) {
  if (isGameOver || fromVersusEnd) return;
  const btns = document.querySelectorAll('.option-btn');
  btns.forEach((btn) => { btn.disabled = true; });
  const qData = quizList[currentQuestionIndex];
  const rect = clickedBtn.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  const fbTitle = document.getElementById('feedback-title');
  const fbExplain = document.getElementById('feedback-explanation');
  const fbOverlay = document.getElementById('quiz-feedback');

  if (selectedIdx === qData.answer) {
    clickedBtn.classList.add('correct');
    currentScore += CONFIG.BASE_SCORE;
    correctCount++;
    streak++;
    fbTitle.textContent = 'ถูกต้องแล้ว! 🎉';
    fbTitle.className = 'correct';
    KAMPAI.sound.correct();
    if (streak >= 2) KAMPAI.sound.streak(streak);
    KAMPAI.sound.setBgmIntensity(Math.min(1, streak / 5));
    KampaiJuice.feedback('medium', { x: cx, y: cy, color: '#4ade80', text: `+${CONFIG.BASE_SCORE}`, targetEl: clickedBtn });
    if (!singleMode && vs) vs.report(currentScore, { correct: correctCount });
  } else {
    clickedBtn.classList.add('wrong');
    if (btns[qData.answer]) btns[qData.answer].classList.add('correct');
    streak = 0;
    if (singleMode) currentLives--;
    fbTitle.textContent = 'ไม่ถูกต้อง 😢';
    fbTitle.className = 'wrong';
    KAMPAI.sound.wrong();
    KAMPAI.sound.setBgmIntensity(0);
    KampaiJuice.shakeElement(document.querySelector('.question-card'), 0.4);
    if (!singleMode && vs) vs.report(currentScore, { correct: correctCount });
  }

  fbExplain.textContent = qData.explanation;
  fbOverlay.style.display = 'flex';
  updateHUD();
}

function nextQuestion() {
  currentQuestionIndex++;
  showQuestion();
}

function clearQuizFeedback() {
  document.getElementById('quiz-feedback').style.display = 'none';
}

// ═══ GAME OVER & LEADERBOARD ═══
function endGame() {
  if (fromVersusEnd || isGameOver) return;
  if (vs && typeof vs.finish === 'function' && vs.finish(currentScore, { correct: correctCount })) return;
  isGameOver = true;
  started = false;
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();

  let stars = 0;
  if (currentScore >= CONFIG.STAR_THRESHOLDS[2]) stars = 3;
  else if (currentScore >= CONFIG.STAR_THRESHOLDS[1]) stars = 2;
  else if (currentScore >= CONFIG.STAR_THRESHOLDS[0]) stars = 1;

  const elapsedSec = Math.max(0, Math.round((Date.now() - startedAt - pausedTotalMs) / 1000));
  KAMPAI.submitScore(currentScore, { stars, correct: correctCount, durationSec: elapsedSec });

  let starStr = '';
  for (let i = 1; i <= 3; i++) starStr += i <= stars ? '⭐' : '☆';
  document.getElementById('star-display').textContent = starStr;

  const summaryEl = document.getElementById('go-summary');
  if (singleMode && currentLives <= 0) {
    summaryEl.textContent = `หมดพลังชีวิต! คะแนนที่คุณทำได้คือ ${currentScore} คะแนน`;
    document.getElementById('go-title').textContent = 'เกมโอเวอร์!';
    KAMPAI.sound.gameOver();
  } else {
    summaryEl.textContent = `ยินดีด้วย! คุณผ่านแบบทดสอบทำได้ ${currentScore} คะแนน (ตอบถูก ${correctCount} ข้อ)`;
    document.getElementById('go-title').textContent = 'เก่งมาก! 🎨';
    KAMPAI.sound.victory();
  }

  document.getElementById('final-score').textContent = currentScore;
  document.getElementById('gameover-screen').style.display = 'flex';
  document.getElementById('main-area').style.display = 'none';
  document.getElementById('hud').style.display = 'none';

  if (stars >= 2) launchConfetti(window.innerWidth / 2, window.innerHeight * 0.3, 60);
  renderLeaderboard(KAMPAI.leaderboard, 'score-list-gameover');
}

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(qrand() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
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
    if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = 0; }
    KAMPAI.sound.stopSpeak();
    KAMPAI.sound.bgmStop();
  } else if (isPaused) {
    isPaused = false;
    if (started && !isGameOver) {
      pausedTotalMs += Math.max(0, Date.now() - pausedAt);
      KAMPAI.sound.bgmStart();
    }
    pausedAt = 0;
    if (confettiPool.activeCount() > 0 && !confettiRaf) {
      lastConfettiTs = performance.now();
      confettiRaf = requestAnimationFrame(stepConfetti);
    }
  }
});

function cleanupBeforeExit() {
  stopConfetti();
  KampaiJuice.reset();
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();
  if (vs && typeof vs.leave === 'function') vs.leave(false);
}
window.addEventListener('beforeunload', cleanupBeforeExit);
window.addEventListener('pagehide', cleanupBeforeExit);
