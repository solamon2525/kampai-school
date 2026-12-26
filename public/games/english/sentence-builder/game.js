/* game.js — Sentence Builder Game Logic (Core v2 + Juice + 3-mode KampaiVersus) */

const CFG = window.GAME_CONFIG;
const DATA = window.GAME_DATA;

KAMPAI.setSlug(CFG.SLUG);
KAMPAI.sound.defaultBgm(CFG.BGM || 'cheerful');

function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function setIntensity(v) {
  if (KAMPAI.sound && typeof KAMPAI.sound.setBgmIntensity === 'function') {
    KAMPAI.sound.setBgmIntensity(Math.max(0, Math.min(1, v)));
  }
}

function getPosClass(word) {
  const clean = word.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"").toLowerCase();
  const pronouns = ['i', 'you', 'he', 'she', 'we', 'they', 'it', 'my', 'your', 'their', 'his', 'her', 'us', 'me', 'them', 'him'];
  const verbs = ['go', 'went', 'play', 'played', 'likes', 'reads', 'eat', 'drinks', 'rises', 'walks', 'fly', 'ate', 'saw', 'drank', 'cooked', 'studied', 'ran', 'had', 'sang', 'will', 'do', 'does', 'is', 'are', 'can', 'swim', 'wake', 'have', 'has', 'was', 'were', 'am', 'like', 'likes', 'visit', 'help', 'rain', 'buy', 'live', 'read', 'see', 'love'];
  const preps = ['to', 'in', 'for', 'at', 'after', 'with', 'on', 'by', 'from', 'under', 'about'];
  const articles = ['a', 'an', 'the'];
  const adjs = ['two', 'beautiful', 'big', 'new', 'good', 'many', 'funny', 'red', 'blue', 'green', 'yellow', 'happy', 'sad', 'tall', 'small', 'old', 'young', 'hot', 'cold', 'fast', 'slow'];
  const adverbs = ['very', 'fast', 'slowly', 'quickly', 'today', 'yesterday', 'tomorrow', 'always', 'never', 'often', 'sometimes', 'now', 'then', 'up', 'down'];
  if (pronouns.includes(clean)) return 'pos-pronoun';
  if (verbs.includes(clean)) return 'pos-verb';
  if (preps.includes(clean)) return 'pos-prep';
  if (articles.includes(clean)) return 'pos-art';
  if (adjs.includes(clean)) return 'pos-adj';
  if (adverbs.includes(clean)) return 'pos-adverb';
  return 'pos-noun';
}

// ═══ State Variables ═══
let currentMode = 'timed';
let lastSoloMode = 'timed';
let selectedCatId = null;
let currentSentences = [];
let sentenceIndex = 0;
let score = 0;
let correctCount = 0;
let combo = 1;
let comboStreak = 0;
let isOver = false;
let paused = false;
let startedAt = 0, pausedAt = 0, pausedTotalMs = 0;
let lastTs = 0;
let confettiRaf = null;

let placedWords = [];
let currentSentenceObj = null;
let sentenceStartTime = 0;
let timerVal = CFG.TIME_SECONDS;
let timerInterval = null;
let nextTimer = null;
let qrand = Math.random;
let fromVersusEnd = false;
let lastRivalKey = '';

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

function renderCategories() {
  const container = document.getElementById('cat-row');
  if (!container) return;
  container.innerHTML = DATA.CATEGORIES.map((cat, idx) => {
    const isSel = idx === 0 ? 'sel' : '';
    if (idx === 0) selectedCatId = cat.id;
    return `<button type="button" class="cat-chip ${isSel}" id="cat-btn-${cat.id}" onclick="selectCategory('${cat.id}')"><span>${cat.emoji}</span> ${esc(cat.label)}</button>`;
  }).join('');
}
function selectCategory(catId) {
  selectedCatId = catId;
  DATA.CATEGORIES.forEach(cat => {
    const el = document.getElementById(`cat-btn-${cat.id}`);
    if (el) el.classList.toggle('sel', cat.id === catId);
  });
}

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
  duration: CFG.ONLINE_DURATION || 90,
  title: 'สร้างประโยค (Sentence Builder)',
  rankBy: 'score',
  onPlay: ({ rng }) => {
    clearTimers();
    qrand = rng || Math.random;
    startGame('versus', qrand);
  },
  onEnd: () => {
    fromVersusEnd = true;
    isOver = true;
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
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
  if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = null; }
}

function shuffleArr(arr, rnd) {
  const r = rnd || qrand || Math.random;
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ═══ Confetti Engine ═══
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function spawnConfetti(x, y) {
  const colors = ['#f43f5e', '#3b82f6', '#10b981', '#eab308', '#a855f7', '#ff7849'];
  for (let i = 0; i < 36; i++) {
    confettiParticles.push({
      x, y,
      vx: (Math.random() - 0.5) * 520,
      vy: (Math.random() - 0.5) * 520 - 180,
      radius: Math.random() * 4 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 320
    });
  }
  if (confettiParticles.length > 140) confettiParticles.splice(0, confettiParticles.length - 140);
}

function updateConfetti(dt) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = confettiParticles.length - 1; i >= 0; i--) {
    const p = confettiParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 860 * dt;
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

function drawLoop(ts) {
  if (isOver) { confettiRaf = null; return; }
  const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
  lastTs = ts;
  if (!paused) updateConfetti(dt);
  confettiRaf = requestAnimationFrame(drawLoop);
}

function speakSentence() {
  if (!currentSentenceObj) return;
  try {
    if (KAMPAI.sound.speakBilingual) {
      KAMPAI.sound.speakBilingual(currentSentenceObj.correct, currentSentenceObj.thai || '', { force: 'en', interrupt: true });
    } else {
      KAMPAI.sound.speak(currentSentenceObj.correct, 'en-US');
    }
  } catch (_) {}
}

// ═══ Game Lifecycle ═══
function startGame(mode, rng) {
  clearTimers();
  currentMode = mode || 'timed';
  if (currentMode === 'timed' || currentMode === 'practice') lastSoloMode = currentMode;
  qrand = (typeof rng === 'function') ? rng : Math.random;
  score = 0; correctCount = 0; combo = 1; comboStreak = 0; sentenceIndex = 0;
  isOver = false; paused = false;
  startedAt = Date.now(); pausedAt = 0; pausedTotalMs = 0; lastTs = 0;
  confettiParticles = [];

  const cat = DATA.CATEGORIES.find(c => c.id === selectedCatId);
  const rawSentences = (currentMode === 'versus')
    ? DATA.CATEGORIES.reduce((a, c) => a.concat(c.sentences), [])
    : (cat ? cat.sentences : DATA.CATEGORIES[0].sentences);
  currentSentences = shuffleArr(rawSentences, qrand).slice(0, CFG.SENTENCES_PER_ROUND);

  KAMPAI.beginRound();
  if (window.KampaiJuice && KampaiJuice.reset) KampaiJuice.reset();
  KAMPAI.sound.unlock();
  setIntensity(0.25);

  document.getElementById('blocker').style.display = 'none';
  document.getElementById('gameover-screen').style.display = 'none';
  document.getElementById('hud').style.display = 'flex';
  document.getElementById('score-value').innerText = score;
  const rs = document.getElementById('kampai-result'); if (rs) rs.innerHTML = '';
  hideComboBadge();
  updateRivals([]);

  const timerContainer = document.getElementById('timer-container');
  if (currentMode === 'timed') {
    timerVal = CFG.TIME_SECONDS;
    document.getElementById('timer-value').innerText = timerVal;
    timerContainer.style.display = 'block';
    timerContainer.classList.remove('low');
    timerInterval = setInterval(() => {
      if (paused || isOver) return;
      const elapsed = Math.floor((Date.now() - startedAt - pausedTotalMs) / 1000);
      timerVal = Math.max(0, CFG.TIME_SECONDS - elapsed);
      document.getElementById('timer-value').innerText = timerVal;
      timerContainer.classList.toggle('low', timerVal <= 15);
      setIntensity(timerVal <= 20 ? 0.9 : timerVal <= 50 ? 0.55 : 0.25);
      if (timerVal <= 0) endGame();
    }, 250);
  } else {
    timerContainer.style.display = 'none';
  }

  document.getElementById('hint-cost').innerText = `(-${CFG.HINT_PENALTY} pts)`;
  KAMPAI.sound.bgmStart();
  loadSentence(0);
  confettiRaf = requestAnimationFrame(drawLoop);
}

function restartGame() {
  startGame(lastSoloMode || 'timed', Math.random);
}

function loadSentence(index) {
  if (isOver) return;
  if (index >= currentSentences.length) { endGame(); return; }
  sentenceIndex = index;
  currentSentenceObj = currentSentences[index];
  sentenceStartTime = Date.now();
  placedWords = Array(currentSentenceObj.words.length).fill(null);

  document.getElementById('progress-text').innerText = `${index + 1} / ${currentSentences.length}`;
  document.getElementById('progress-bar').style.width = `${(index / currentSentences.length) * 100}%`;

  const transEl = document.getElementById('thai-translation');
  transEl.classList.remove('show');
  transEl.innerText = '';
  document.getElementById('sentence-zone').className = '';

  const slotsContainer = document.getElementById('sentence-slots');
  slotsContainer.innerHTML = currentSentenceObj.words.map((_, i) => `<div class="word-slot" id="slot-${i}" data-index="${i}"></div>`).join('');

  const bankWords = shuffleArr(currentSentenceObj.words.map((w, idx) => ({ text: w, originalIndex: idx })), qrand);
  const bankContainer = document.getElementById('word-bank');
  bankContainer.innerHTML = bankWords.map((item, idx) => {
    const posClass = getPosClass(item.text);
    return `<button type="button" class="word-card ${posClass}" id="bank-card-${idx}" onclick="clickBankCard('${item.text.replace(/'/g, "\\'")}', ${idx}, '${posClass}')">${esc(item.text)}</button>`;
  }).join('');
}

function clickBankCard(text, bankIndex, posClass) {
  if (isOver) return;
  const card = document.getElementById(`bank-card-${bankIndex}`);
  if (!card || card.classList.contains('placed')) return;
  const emptySlotIdx = placedWords.indexOf(null);
  if (emptySlotIdx === -1) return;

  placedWords[emptySlotIdx] = { text, posClass, bankIndex };
  card.classList.add('placed');
  const slot = document.getElementById(`slot-${emptySlotIdx}`);
  slot.innerHTML = `<button type="button" class="word-card ${posClass}" onclick="removeSlotCard(${emptySlotIdx})">${esc(text)}</button>`;
  checkSentenceComplete();
}

function removeSlotCard(slotIdx) {
  if (isOver) return;
  const placed = placedWords[slotIdx];
  if (!placed) return;
  const card = document.getElementById(`bank-card-${placed.bankIndex}`);
  if (card) card.classList.remove('placed');
  placedWords[slotIdx] = null;
  document.getElementById(`slot-${slotIdx}`).innerHTML = '';
  document.getElementById('sentence-zone').classList.remove('wrong-shake');
}

function checkSentenceComplete() {
  if (placedWords.includes(null)) return;
  const builtSentence = placedWords.map(w => w.text).join(' ');
  const correct = currentSentenceObj.correct;
  const zone = document.getElementById('sentence-zone');
  const rect = zone.getBoundingClientRect ? zone.getBoundingClientRect() : { left: 180, top: 240, width: 140, height: 80 };
  const fx = rect.left + rect.width / 2, fy = rect.top + rect.height / 2;

  if (builtSentence === correct) {
    zone.classList.add('correct-glow');
    if (KAMPAI.sound.speakBilingual) KAMPAI.sound.speakBilingual(correct, currentSentenceObj.thai || '', { interrupt: true });
    else KAMPAI.sound.speak(correct, 'en-US');

    const transEl = document.getElementById('thai-translation');
    transEl.innerText = currentSentenceObj.thai;
    transEl.classList.add('show');

    spawnConfetti(fx, fy);
    KAMPAI.sound.correct();

    const duration = (Date.now() - sentenceStartTime) / 1000;
    const speedBonus = Math.max(0, Math.min(CFG.SPEED_BONUS_MAX, Math.round(CFG.SPEED_BONUS_MAX - duration)));
    comboStreak++;
    if (comboStreak >= CFG.COMBO_STEP) {
      combo = Math.min(combo + 1, CFG.COMBO_MAX);
      showComboBadge();
      if (typeof KAMPAI.sound.streak === 'function') KAMPAI.sound.streak(comboStreak);
    }
    const earned = CFG.BASE_SCORE + speedBonus + (combo * 5);
    score += earned; correctCount++;
    document.getElementById('score-value').innerText = score;
    if (window.KampaiJuice) KampaiJuice.feedback(comboStreak >= 3 ? 'large' : 'medium', { color: '#10b981', flashColor: '#10b981', targetEl: document.getElementById('score-container'), text: '+' + earned, x: fx, y: fy });
    if (vs && typeof vs.report === 'function') vs.report(score, { correct: correctCount });
    setIntensity(correctCount >= 5 ? 0.9 : correctCount >= 3 ? 0.55 : 0.25);

    document.querySelectorAll('#sentence-slots .word-card').forEach(d => { d.disabled = true; d.removeAttribute('onclick'); });
    nextTimer = setTimeout(() => { loadSentence(sentenceIndex + 1); }, 1800);
  } else {
    zone.classList.add('wrong-shake');
    KAMPAI.sound.wrong();
    if (window.KampaiJuice) KampaiJuice.feedback('small', { color: '#ef4444', targetEl: zone, text: '✗', x: fx, y: fy });
    combo = 1; comboStreak = 0; hideComboBadge();
    setTimeout(() => { zone.classList.remove('wrong-shake'); }, 500);
  }
}

function useHint() {
  if (isOver || !currentSentenceObj) return;
  score = Math.max(0, score - CFG.HINT_PENALTY);
  document.getElementById('score-value').innerText = score;
  const correctWords = currentSentenceObj.words;
  let firstWrongIdx = -1;
  for (let i = 0; i < correctWords.length; i++) {
    if (!placedWords[i] || placedWords[i].text !== correctWords[i]) { firstWrongIdx = i; break; }
  }
  if (firstWrongIdx === -1) return;
  for (let i = firstWrongIdx; i < correctWords.length; i++) { if (placedWords[i]) removeSlotCard(i); }
  const targetText = correctWords[firstWrongIdx];
  const bankCards = document.querySelectorAll('#word-bank .word-card');
  let targetBankIdx = -1;
  for (let i = 0; i < bankCards.length; i++) {
    const cardEl = bankCards[i];
    if (cardEl.innerText.trim() === targetText && !cardEl.classList.contains('placed')) {
      targetBankIdx = parseInt(cardEl.id.split('-').pop(), 10);
      break;
    }
  }
  if (targetBankIdx !== -1) clickBankCard(targetText, targetBankIdx, getPosClass(targetText));
}

function showComboBadge() {
  const badge = document.getElementById('combo-badge');
  badge.innerText = `Combo x${combo}! 🔥`;
  badge.classList.add('show');
}
function hideComboBadge() { document.getElementById('combo-badge').classList.remove('show'); }

function endGame() {
  if (isOver) return;
  isOver = true;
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
  const subCat = DATA.CATEGORIES.find(c => c.id === selectedCatId);
  KAMPAI.submitScore(score, { mode: currentMode, category: subCat ? subCat.label : 'General', correct: correctCount, elapsedSec });

  document.getElementById('star-display').innerText = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  document.getElementById('go-title').innerText = won ? '🏆 เก่งมาก!' : 'จบเกม!';
  document.getElementById('final-score').innerText = score;
  document.getElementById('go-summary').innerText = `โหมด: ${currentMode === 'timed' ? 'แข่งเวลา' : 'ฝึกซ้อม'} · ถูก ${correctCount} ประโยค · เวลา ${elapsedSec} วิ`;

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

renderCategories();
