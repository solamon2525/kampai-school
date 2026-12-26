/* game.js — "Thai Instruments" (Core v2 + KampaiJuice + KampaiVersus 3 modes + Audio v2) */

let currentScore = 0;
let currentLives = 3;
let correctCount = 0;
let streak = 0;
let currentTab = 'explore';
let selectedInstrumentIndex = 0;
let currentCategoryFilter = 'ทั้งหมด';
let currentQuestionIndex = 0;
let quizList = [];
let audioCtx = null;
let melodyTimers = [];
let keyTimers = [];
let qrand = Math.random;
let singleMode = true, started = false, isGameOver = false, fromVersusEnd = false, isPaused = false;
let startedAt = 0, pausedAt = 0, pausedTotalMs = 0;
let vs = null, lastRivalKey = '';

const CONFIG = window.GAME_CONFIG;
KAMPAI.setSlug(CONFIG.SLUG);
const INSTRUMENTS = window.GAME_DATA.instruments;
const ALL_QUIZZES = window.GAME_DATA.quizzes;

const NOTE_FREQS = {
  'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23,
  'G4': 392.00, 'A4': 440.00, 'B4': 493.88, 'C5': 523.25
};

// Confetti Pool (KampaiJuice)
const canvasConf = document.getElementById('confetti-canvas');
const ctxConf = canvasConf.getContext('2d');
const confettiPool = KampaiJuice.createParticlePool(120);
let confettiRaf = 0, lastConfettiTs = 0;

function resizeConfetti() {
  canvasConf.width = window.innerWidth;
  canvasConf.height = window.innerHeight;
}
resizeConfetti();
window.addEventListener('resize', resizeConfetti);

function stopConfetti() {
  if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = 0; }
  confettiPool.clear();
  ctxConf.clearRect(0, 0, canvasConf.width, canvasConf.height);
}
function launchConfetti(x, y, count) {
  resizeConfetti();
  confettiPool.spawn(x, y, { count: count || 48, shape: 'confetti', speed: 240, spread: Math.PI * 2 });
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
  ctxConf.clearRect(0, 0, canvasConf.width, canvasConf.height);
  confettiPool.update(dt);
  confettiPool.draw(ctxConf);
  if (confettiPool.activeCount() > 0) confettiRaf = requestAnimationFrame(stepConfetti);
}

function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function clearMelodyTimers() {
  while (melodyTimers.length) clearTimeout(melodyTimers.pop());
}
function clearKeyTimers() {
  while (keyTimers.length) clearTimeout(keyTimers.pop());
}

// ═══ Rival Strip & Versus ═══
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
    title: 'เครื่องดนตรีไทย',
    onPlay: ({ rng }) => startVersus(rng),
    onEnd: () => {
      fromVersusEnd = true;
      isGameOver = true;
      started = false;
      clearMelodyTimers();
      clearKeyTimers();
      stopConfetti();
      KampaiJuice.reset();
      KAMPAI.sound.stopSpeak();
      KAMPAI.sound.bgmStop();
      suspendAudioContext();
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
  sdk.sound.defaultBgm(CONFIG.BGM || 'none');
});

function setExploreTabEnabled(enabled) {
  const exploreBtn = document.getElementById('tab-explore');
  if (!exploreBtn) return;
  exploreBtn.disabled = !enabled;
  exploreBtn.style.display = enabled ? '' : 'none';
  exploreBtn.setAttribute('aria-disabled', enabled ? 'false' : 'true');
}

function resetCommonState() {
  clearMelodyTimers();
  clearKeyTimers();
  stopConfetti();
  KampaiJuice.reset();
  KAMPAI.sound.stopSpeak();
  KAMPAI.beginRound();
  currentScore = 0; currentLives = CONFIG.LIVES; correctCount = 0; streak = 0;
  currentQuestionIndex = 0; isGameOver = false; isPaused = false;
  pausedAt = 0; pausedTotalMs = 0; startedAt = Date.now();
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
  renderInstruments();
  selectInstrument(0);
  document.getElementById('life-container').style.display = '';
  switchTab('explore');
  if (CONFIG.BGM && CONFIG.BGM !== 'none') KAMPAI.sound.bgmStart();
}

function startVersus(rng) {
  KAMPAI.sound.unlock();
  singleMode = false;
  fromVersusEnd = false;
  qrand = typeof rng === 'function' ? rng : Math.random;
  started = true;
  resetCommonState();
  renderInstruments();
  selectInstrument(0);
  setExploreTabEnabled(false);
  document.getElementById('life-container').style.display = 'none';
  switchTab('quiz', true);
  if (CONFIG.BGM && CONFIG.BGM !== 'none') KAMPAI.sound.bgmStart();
}

function restartGame() {
  startGame();
}

function goHomeSafe() {
  clearMelodyTimers();
  clearKeyTimers();
  stopConfetti();
  KampaiJuice.reset();
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();
  suspendAudioContext();
  if (vs && typeof vs.leave === 'function') vs.leave(false);
  KAMPAI.goHome();
}

function finishForTest() {
  if (!started) startGame();
  endGame();
}

function switchTab(tab, force) {
  if (!singleMode && !force && (tab !== 'quiz' || currentTab === 'quiz')) return;
  clearMelodyTimers();
  currentTab = tab;
  document.getElementById('tab-explore').classList.toggle('active', tab === 'explore');
  document.getElementById('tab-quiz').classList.toggle('active', tab === 'quiz');
  document.getElementById('explore-view').style.display = tab === 'explore' ? 'block' : 'none';
  document.getElementById('quiz-view').style.display = tab === 'quiz' ? 'block' : 'none';
  const modeText = document.getElementById('mode-text');
  if (tab === 'quiz') {
    modeText.textContent = singleMode ? 'โหมดทายเสียง' : 'โหมดแข่งขัน';
    initQuiz();
  } else {
    modeText.textContent = 'ทำความรู้จัก';
    clearQuizFeedback();
  }
}

// ═══ EXPLORE TAB ═══
function filterCategory(category, clickedBtn) {
  currentCategoryFilter = category;
  document.querySelectorAll('.filter-btn').forEach((btn) => btn.classList.remove('active'));
  clickedBtn.classList.add('active');
  KAMPAI.sound.play('click');
  renderInstruments();
}

function renderInstruments() {
  const grid = document.getElementById('instruments-grid');
  grid.innerHTML = '';
  INSTRUMENTS.forEach((inst, idx) => {
    if (currentCategoryFilter !== 'ทั้งหมด' && inst.category !== currentCategoryFilter) return;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `inst-card ${idx === selectedInstrumentIndex ? 'active' : ''}`;
    card.id = `inst-card-${idx}`;
    card.style.minHeight = '44px';
    card.style.minWidth = '44px';
    card.onclick = () => { KAMPAI.sound.play('click'); selectInstrument(idx); };
    card.innerHTML = `<div class="card-emoji">${escHtml(inst.emoji)}</div><div class="card-title">${escHtml(inst.nameTh)}</div><div class="card-tag">${escHtml(inst.category)}</div>`;
    grid.appendChild(card);
  });
}

function selectInstrument(index) {
  selectedInstrumentIndex = index;
  document.querySelectorAll('.inst-card').forEach((card) => card.classList.remove('active'));
  const activeCard = document.getElementById(`inst-card-${index}`);
  if (activeCard) activeCard.classList.add('active');
  const inst = INSTRUMENTS[index];
  document.getElementById('inst-emoji').textContent = inst.emoji;
  document.getElementById('inst-title').textContent = `${inst.nameTh} (${inst.nameEn})`;
  document.getElementById('inst-cat').textContent = inst.category;
  document.getElementById('inst-desc').textContent = inst.descTh;
}

// ═══ WEB AUDIO SYNTHESIZER (respects #kbtn-sfx mute & volume) ═══
function isSfxAllowed() {
  try { return localStorage.getItem('mr_sfx') !== '0'; } catch (e) { return true; }
}
function getSfxVol() {
  try {
    const raw = localStorage.getItem('mr_sfx_vol');
    if (raw === null || raw === '') return 1.0;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1.0;
  } catch (e) { return 1.0; }
}
function getAudioContext() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}
function suspendAudioContext() {
  if (audioCtx && audioCtx.state === 'running') audioCtx.suspend().catch(() => {});
}

function playNote(noteName, overrideSettings = null) {
  highlightKeyElement(noteName);
  if (!isSfxAllowed()) return;
  const vol = getSfxVol();
  if (!(vol > 0)) return;
  const freq = NOTE_FREQS[noteName];
  if (!freq) return;
  const inst = overrideSettings || INSTRUMENTS[selectedInstrumentIndex];
  if (!inst || !inst.synth) return;
  const settings = inst.synth;

  try {
    const actx = getAudioContext();
    if (!actx) return;
    const osc = actx.createOscillator();
    const gainNode = actx.createGain();
    const filter = actx.createBiquadFilter();

    osc.type = settings.type;
    const finalFreq = freq * (settings.frequencyMultiplier || 1.0);
    osc.frequency.setValueAtTime(finalFreq, actx.currentTime);
    if (settings.pitchDecay) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, finalFreq / 3), actx.currentTime + (settings.decay || 0.2));
    }
    if (settings.vibrato) {
      const lfo = actx.createOscillator();
      const lfoGain = actx.createGain();
      lfo.frequency.value = 6.0;
      lfoGain.gain.value = finalFreq * 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start();
      lfo.stop(actx.currentTime + 1.2);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(settings.filterCutoff || 2000, actx.currentTime);

    const now = actx.currentTime;
    const a = settings.attack || 0.01;
    const d = settings.decay || 0.15;
    const s = settings.sustain !== undefined ? settings.sustain : 0.5;
    const r = settings.release || 0.15;

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(0.55 * vol, now + a);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(0.001, s * 0.55 * vol), now + a + d);

    if (settings.noiseAmount) {
      const bufferSize = Math.max(1, Math.floor(actx.sampleRate * 0.8));
      const noiseBuffer = actx.createBuffer(1, bufferSize, actx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;
      const whiteNoise = actx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      const noiseFilter = actx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = finalFreq;
      noiseFilter.Q.value = 8;
      const noiseGain = actx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.linearRampToValueAtTime(settings.noiseAmount * 0.09 * vol, now + a);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + a + d + 0.3);
      whiteNoise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(filter);
      whiteNoise.start(now);
      whiteNoise.stop(now + a + d + 0.32);
    }

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(actx.destination);
    osc.start(now);

    const playDuration = s === 0 ? (a + d) : 0.65;
    const stopTime = now + playDuration;
    gainNode.gain.setValueAtTime(Math.max(0.001, gainNode.gain.value), stopTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, stopTime + r);
    osc.stop(stopTime + r + 0.02);
  } catch (e) { /* audio blocked */ }
}

function highlightKeyElement(noteName) {
  document.querySelectorAll('.music-key').forEach((key) => {
    const label = key.querySelector('.note-name')?.textContent;
    if (label === noteName) {
      key.classList.add('active');
      const t = setTimeout(() => key.classList.remove('active'), 120);
      keyTimers.push(t);
    }
  });
}

// ═══ QUIZ TAB ═══
function initQuiz() {
  clearMelodyTimers();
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
  clearMelodyTimers();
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

  const soundArea = document.getElementById('sound-player-area');
  if (qData.type === 'sound') {
    soundArea.style.display = 'flex';
    const t = setTimeout(() => { if (!isPaused && !isGameOver) playQuizSound(); }, 450);
    melodyTimers.push(t);
  } else {
    soundArea.style.display = 'none';
  }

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

function playQuizSound() {
  clearMelodyTimers();
  if (isPaused || isGameOver) return;
  const qData = quizList[currentQuestionIndex];
  if (!qData || qData.type !== 'sound') return;
  const inst = INSTRUMENTS.find((i) => i.id === qData.instrumentId);
  if (!inst) return;
  ['C4', 'G4', 'C5'].forEach((note, idx) => {
    const t = setTimeout(() => {
      if (currentTab === 'quiz' && !isPaused && !isGameOver && quizList[currentQuestionIndex] === qData) {
        playNote(note, inst);
      }
    }, idx * 320);
    melodyTimers.push(t);
  });
}

function checkAnswer(selectedIdx, clickedBtn) {
  if (isGameOver || fromVersusEnd) return;
  clearMelodyTimers();
  const btns = document.querySelectorAll('.option-btn');
  btns.forEach((btn) => { btn.disabled = true; });
  const qData = quizList[currentQuestionIndex];
  const r = clickedBtn.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;

  const fbTitle = document.getElementById('feedback-title');
  const fbExplain = document.getElementById('feedback-explanation');
  const fbOverlay = document.getElementById('quiz-feedback');

  if (selectedIdx === qData.answer) {
    clickedBtn.classList.add('correct');
    currentScore += CONFIG.BASE_SCORE;
    correctCount++; streak++;
    fbTitle.textContent = 'ถูกต้องแล้ว! 🎉';
    fbTitle.className = 'correct';
    KAMPAI.sound.correct();
    if (streak >= 2) KAMPAI.sound.streak(streak);
    KampaiJuice.feedback('medium', { x: cx, y: cy, color: '#4ade80', text: `+${CONFIG.BASE_SCORE}`, targetEl: clickedBtn });
    if (!singleMode && vs) vs.report(currentScore, { correct: correctCount });
  } else {
    clickedBtn.classList.add('wrong');
    if (btns[qData.answer]) btns[qData.answer].classList.add('correct');
    streak = 0;
    if (singleMode) currentLives--;
    fbTitle.textContent = 'ตอบผิด 😢';
    fbTitle.className = 'wrong';
    KAMPAI.sound.wrong();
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

function endGame() {
  if (fromVersusEnd || isGameOver) return;
  if (vs && typeof vs.finish === 'function' && vs.finish(currentScore, { correct: correctCount })) return;
  isGameOver = true;
  started = false;
  clearMelodyTimers();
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
    summaryEl.textContent = `หมดโควตาพลังชีวิตเสียก่อน! คุณทำคะแนนได้ ${currentScore} คะแนน`;
    document.getElementById('go-title').textContent = 'เกมโอเวอร์!';
    KAMPAI.sound.gameOver();
  } else {
    summaryEl.textContent = `เยี่ยมมาก! คุณทำแบบทดสอบได้ ${currentScore} คะแนน (ตอบถูก ${correctCount} ข้อ)`;
    document.getElementById('go-title').textContent = 'สำเร็จลุล่วง! 🎭';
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
    clearMelodyTimers();
    if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = 0; }
    KAMPAI.sound.stopSpeak();
    KAMPAI.sound.bgmStop();
    suspendAudioContext();
  } else if (isPaused) {
    isPaused = false;
    if (started && !isGameOver) {
      pausedTotalMs += Math.max(0, Date.now() - pausedAt);
      if (CONFIG.BGM && CONFIG.BGM !== 'none') KAMPAI.sound.bgmStart();
    }
    pausedAt = 0;
    if (confettiPool.activeCount() > 0 && !confettiRaf) {
      lastConfettiTs = performance.now();
      confettiRaf = requestAnimationFrame(stepConfetti);
    }
  }
});

function cleanupBeforeExit() {
  clearMelodyTimers();
  clearKeyTimers();
  stopConfetti();
  KampaiJuice.reset();
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();
  if (audioCtx) { try { audioCtx.close(); } catch (e) { /* */ } audioCtx = null; }
  if (vs && typeof vs.leave === 'function') vs.leave(false);
}
window.addEventListener('beforeunload', cleanupBeforeExit);
window.addEventListener('pagehide', cleanupBeforeExit);
