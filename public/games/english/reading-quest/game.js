/* game.js — Reading Quest Game Logic (Core v2 + Juice + 3-mode KampaiVersus) */

const CFG = window.GAME_CONFIG;
const DATA = window.GAME_DATA;

KAMPAI.setSlug(CFG.SLUG);
KAMPAI.sound.defaultBgm(CFG.BGM || 'calm');

function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function setIntensity(v) {
  if (KAMPAI.sound && typeof KAMPAI.sound.setBgmIntensity === 'function') {
    KAMPAI.sound.setBgmIntensity(Math.max(0, Math.min(1, v)));
  }
}

// ═══ State Variables ═══
let currentStory = null;
let lastStoryId = (DATA.STORIES && DATA.STORIES[0] && DATA.STORIES[0].id) || null;
let chapterIndex = 0;
let questionIndex = 0;
let score = 0;
let correctCount = 0;
let lives = CFG.LIVES;
let isOver = false;
let paused = false;
let isFirstMistake = false;
let chapterStartTime = 0;
let startedAt = 0, pausedAt = 0, pausedTotalMs = 0;
let nextTimer = null;
let qrand = Math.random;
let fromVersusEnd = false;
let lastRivalKey = '';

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

function renderStoryCatalog() {
  const grid = document.getElementById('story-grid');
  if (!grid) return;
  grid.innerHTML = DATA.STORIES.map(s => {
    const isCompleted = localStorage.getItem(`rq_completed_${s.id}`) === 'true';
    const checkBadge = isCompleted ? ' ✅' : '';
    return `<button type="button" class="story-card" onclick="selectStory('${s.id}')">
      <span class="story-emoji">${s.emoji}</span>
      <span class="story-title">${esc(s.titleTh)}${checkBadge}</span>
      <span class="story-diff" style="background:${s.diffColor}">${esc(s.difficulty)}</span>
    </button>`;
  }).join('');
}

KAMPAI.onReady(function () {
  renderPlayer();
  renderMyStats();
  renderLeaderboard('score-list');
  renderStoryCatalog();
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
  duration: 120,
  title: 'Reading Quest',
  rankBy: 'score',
  onPlay: ({ rng }) => {
    if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
    qrand = rng || Math.random;
    const pool = DATA.STORIES || [];
    const pick = pool[Math.floor(qrand() * pool.length)] || pool[0];
    if (pick) selectStory(pick.id, qrand);
  },
  onEnd: () => {
    fromVersusEnd = true;
    isOver = true;
    if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
    try { KAMPAI.sound.stopSpeak(); } catch (_) {}
    KAMPAI.sound.bgmStop();
    fromVersusEnd = false;
  },
  onOpponent: updateRivals
});

function openVersus() {
  if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
  try { KAMPAI.sound.stopSpeak(); KAMPAI.sound.bgmStop(); } catch (_) {}
  KAMPAI.sound.unlock();
  vs.openMenu();
}

function goHomeSafe() {
  if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
  try { KAMPAI.sound.stopSpeak(); KAMPAI.sound.bgmStop(); } catch (_) {}
  if (vs && vs.leave) vs.leave();
  KAMPAI.goHome();
}

function quickStart() {
  const id = lastStoryId || (DATA.STORIES[0] && DATA.STORIES[0].id);
  if (id) selectStory(id, Math.random);
}

function restartGame() {
  quickStart();
}

// ═══ Scene Illustration Drawer ═══
function renderSceneElements(sceneType) {
  const container = document.getElementById('scene-elements');
  container.className = `scene-${sceneType}`;
  let html = '';
  if (sceneType === 'park') {
    html += '<div style="position:absolute; top:15px; right:25px; font-size:36px">☀️</div><div style="position:absolute; bottom:10px; left:15px; font-size:42px">🌳</div><div style="position:absolute; bottom:10px; left:75px; font-size:32px">🌲</div><div style="position:absolute; bottom:12px; right:35px; font-size:24px">🌸</div><div style="position:absolute; bottom:12px; right:85px; font-size:24px">🌹</div><div style="position:absolute; bottom:5px; left:150px; font-size:28px">🐶</div>';
  } else if (sceneType === 'garden') {
    html += '<div style="position:absolute; top:20px; left:20px; font-size:28px">🦋</div><div style="position:absolute; bottom:10px; left:20px; font-size:36px">🌻</div><div style="position:absolute; bottom:10px; left:70px; font-size:32px">🌷</div><div style="position:absolute; bottom:10px; left:120px; font-size:34px">🌹</div><div style="position:absolute; bottom:10px; right:40px; font-size:36px">🏡</div>';
  } else if (sceneType === 'market') {
    html += '<div style="position:absolute; top:10px; left:15px; font-size:32px">🏪</div><div style="position:absolute; bottom:10px; left:90px; font-size:28px">🍎</div><div style="position:absolute; bottom:10px; left:130px; font-size:28px">🍌</div><div style="position:absolute; bottom:10px; left:170px; font-size:28px">🥕</div><div style="position:absolute; bottom:10px; right:30px; font-size:36px">👩‍🍳</div>';
  } else if (sceneType === 'storm') {
    html += '<div style="position:absolute; top:15px; left:30px; font-size:40px">⛈️</div><div style="position:absolute; top:15px; right:40px; font-size:36px">💨</div><div style="position:absolute; bottom:5px; left:0; right:0; font-size:24px; text-align:center">🌊🌊🌊🌊🌊</div><div style="position:absolute; bottom:25px; left:50%; transform:translateX(-50%); font-size:32px">🐦</div>';
  }
  container.innerHTML = html;
}

// ═══ Story Loop ═══
function selectStory(storyId, rng) {
  if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
  currentStory = DATA.STORIES.find(s => s.id === storyId) || DATA.STORIES[0];
  if (!currentStory) return;
  lastStoryId = currentStory.id;
  qrand = (typeof rng === 'function') ? rng : Math.random;

  score = 0; correctCount = 0; lives = CFG.LIVES;
  isOver = false; paused = false; isFirstMistake = false;
  startedAt = Date.now(); pausedAt = 0; pausedTotalMs = 0;

  KAMPAI.beginRound();
  if (window.KampaiJuice && KampaiJuice.reset) KampaiJuice.reset();
  KAMPAI.sound.unlock();
  setIntensity(0.25);

  document.getElementById('blocker').style.display = 'none';
  document.getElementById('gameover-screen').style.display = 'none';
  document.getElementById('hud').style.display = 'flex';
  document.getElementById('play').style.display = 'flex';
  document.getElementById('score-value').innerText = score;
  const rs = document.getElementById('kampai-result'); if (rs) rs.innerHTML = '';
  updateRivals([]);
  updateLivesDisplay();

  KAMPAI.sound.bgmStart();
  loadChapter(0);
}

function updateLivesDisplay() {
  const el = document.getElementById('life-container');
  let hearts = '';
  for (let i = 0; i < CFG.LIVES; i++) hearts += i < lives ? '❤️' : '🤍';
  el.innerHTML = hearts;
}

function loadChapter(idx) {
  chapterIndex = idx;
  chapterStartTime = Date.now();
  const ch = currentStory.chapters[idx];
  const pct = idx / Math.max(1, currentStory.chapters.length);
  setIntensity(pct >= 0.66 ? 0.85 : pct >= 0.33 ? 0.55 : 0.25);

  const dots = document.getElementById('chapter-dots');
  dots.innerHTML = currentStory.chapters.map((_, i) => `<div class="dot ${i === idx ? 'active' : (i < idx ? 'passed' : '')}"></div>`).join('');
  renderSceneElements(ch.scene);
  document.getElementById('story-title-chapter').innerText = ch.title;

  let textHtml = ch.text;
  if (ch.vocab && ch.vocab.length > 0) {
    ch.vocab.forEach(v => {
      const regex = new RegExp(`\\b${v.word}\\b`, 'gi');
      textHtml = textHtml.replace(regex, (match) => `<span class="vocab-hl" role="button" tabindex="0" onclick="showVocab('${v.word.replace(/'/g, "\\'")}', '${v.thai.replace(/'/g, "\\'")}', '${v.emoji}')">${match}</span>`);
    });
  }
  document.getElementById('story-text').innerHTML = textHtml;
  document.getElementById('action-area').style.display = 'flex';
  document.getElementById('quiz-card').style.display = 'none';

  const book = document.getElementById('book-container');
  book.classList.add('turn-page');
  setTimeout(() => book.classList.remove('turn-page'), 400);
  sayStory();
}

function sayStory() {
  if (isOver || !currentStory) return;
  const ch = currentStory.chapters[chapterIndex];
  if (ch) KAMPAI.sound.speak(ch.text, 'en-US');
}

function showVocab(word, thai, emoji) {
  document.getElementById('popup-word').innerText = `${emoji} ${word}`;
  document.getElementById('popup-translation').innerText = thai;
  document.getElementById('vocab-popup').style.display = 'flex';
  if (KAMPAI.sound.speakBilingual) KAMPAI.sound.speakBilingual(word, thai, { interrupt: true });
}
function hideVocab() { document.getElementById('vocab-popup').style.display = 'none'; }

function showQuestions() {
  try { KAMPAI.sound.stopSpeak(); } catch (e) {}
  document.getElementById('action-area').style.display = 'none';
  document.getElementById('quiz-card').style.display = 'flex';
  loadQuestion(0);
}

function loadQuestion(qIdx) {
  questionIndex = qIdx;
  const ch = currentStory.chapters[chapterIndex];
  const q = ch.questions[qIdx];
  document.getElementById('quiz-question').innerText = q.q;
  document.getElementById('quiz-question-th').innerText = q.thai || '';
  if (q.q) KAMPAI.sound.speak(q.q, 'en-US');
  document.getElementById('quiz-options').innerHTML = q.options.map((opt, i) => `<button type="button" class="option-btn" id="opt-${i}" onclick="selectOption(${i})">${esc(opt)}</button>`).join('');
}

function selectOption(optIdx) {
  if (isOver) return;
  const ch = currentStory.chapters[chapterIndex];
  const q = ch.questions[questionIndex];
  const btns = document.querySelectorAll('.option-btn');
  btns.forEach(b => b.disabled = true);
  const clickedBtn = document.getElementById(`opt-${optIdx}`);
  const r = clickedBtn && clickedBtn.getBoundingClientRect ? clickedBtn.getBoundingClientRect() : { left: 180, top: 300, width: 120, height: 48 };
  const fx = r.left + r.width / 2, fy = r.top + r.height / 2;

  if (optIdx === q.answer) {
    clickedBtn.classList.add('correct');
    KAMPAI.sound.correct();
    const duration = (Date.now() - chapterStartTime) / 1000;
    const speedBonus = duration <= CFG.CHAPTER_TIME_LIMIT ? CFG.SPEED_BONUS : 0;
    const pts = CFG.BASE_SCORE + speedBonus;
    score += pts; correctCount++;
    document.getElementById('score-value').innerText = score;
    if (window.KampaiJuice) KampaiJuice.feedback('medium', { color: '#22c55e', flashColor: '#22c55e', targetEl: document.getElementById('score-container'), text: '+' + pts, x: fx, y: fy });
    if (vs && typeof vs.report === 'function') vs.report(score, { correct: correctCount });
    nextTimer = setTimeout(() => {
      if (isOver) return;
      if (questionIndex + 1 < ch.questions.length) loadQuestion(questionIndex + 1);
      else {
        document.getElementById('quiz-card').style.display = 'none';
        if (chapterIndex + 1 < currentStory.chapters.length) loadChapter(chapterIndex + 1);
        else completeStory();
      }
    }, 1100);
  } else {
    clickedBtn.classList.add('wrong');
    const cBtn = document.getElementById(`opt-${q.answer}`);
    if (cBtn) cBtn.classList.add('correct');
    KAMPAI.sound.wrong();
    if (window.KampaiJuice) KampaiJuice.feedback('small', { color: '#ef4444', targetEl: clickedBtn, text: '✗', x: fx, y: fy });
    isFirstMistake = true;
    lives--;
    updateLivesDisplay();
    nextTimer = setTimeout(() => {
      if (isOver) return;
      if (lives <= 0) endGame();
      else {
        btns.forEach(b => { b.disabled = false; b.classList.remove('wrong', 'correct'); });
      }
    }, 1200);
  }
}

function completeStory() {
  if (isOver) return;
  isOver = true;
  if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
  if (!isFirstMistake) { score += CFG.PERFECT_BONUS; document.getElementById('score-value').innerText = score; }
  try { localStorage.setItem(`rq_completed_${currentStory.id}`, 'true'); } catch (_) {}
  try { KAMPAI.sound.stopSpeak(); } catch (e) {}
  KAMPAI.sound.bgmStop();
  if (!fromVersusEnd && vs && typeof vs.finish === 'function' && vs.finish(score, { correct: correctCount })) return;

  if (typeof KAMPAI.sound.victory === 'function') KAMPAI.sound.victory();
  else KAMPAI.sound.gameOver();
  if (window.KampaiJuice) KampaiJuice.feedback('large', { color: '#facc15' });

  const elapsedSec = Math.max(0, Math.round((Date.now() - (startedAt || Date.now()) - pausedTotalMs) / 1000));
  KAMPAI.submitScore(score, { mode: 'story', storyId: currentStory.id, correct: correctCount, elapsedSec });

  let stars = 0;
  if (score >= CFG.STAR_THRESHOLDS[2]) stars = 3;
  else if (score >= CFG.STAR_THRESHOLDS[1]) stars = 2;
  else if (score >= CFG.STAR_THRESHOLDS[0]) stars = 1;
  document.getElementById('star-display').innerText = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  document.getElementById('go-title').innerText = '🎉 นิทานสมบูรณ์!';
  document.getElementById('final-score').innerText = score;
  document.getElementById('go-summary').innerText = `เรื่อง: ${currentStory.titleTh} · เวลา ${elapsedSec} วิ · ความถูกต้อง: ${isFirstMistake ? 'ผ่านการทดสอบ' : 'ดีเลิศ (ตอบถูกหมด!)'}`;
  document.getElementById('hud').style.display = 'none';
  document.getElementById('play').style.display = 'none';
  document.getElementById('gameover-screen').style.display = 'flex';
  renderLeaderboard('score-list-gameover');
  renderStoryCatalog();
}

function endGame() {
  if (isOver) return;
  isOver = true;
  if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
  try { KAMPAI.sound.stopSpeak(); } catch (e) {}
  KAMPAI.sound.bgmStop();
  if (!fromVersusEnd && vs && typeof vs.finish === 'function' && vs.finish(score, { correct: correctCount })) return;

  KAMPAI.sound.gameOver();
  if (window.KampaiJuice) KampaiJuice.feedback('small', { color: '#94a3b8' });

  const elapsedSec = Math.max(0, Math.round((Date.now() - (startedAt || Date.now()) - pausedTotalMs) / 1000));
  const sid = currentStory ? currentStory.id : lastStoryId;
  const stitle = currentStory ? currentStory.titleTh : 'Reading Quest';
  KAMPAI.submitScore(score, { mode: 'failed', storyId: sid, correct: correctCount, elapsedSec });

  document.getElementById('star-display').innerText = '☆☆☆';
  document.getElementById('go-title').innerText = '😢 พยายามอีกครั้ง!';
  document.getElementById('final-score').innerText = score;
  document.getElementById('go-summary').innerText = `เรื่อง: ${stitle} · เวลา ${elapsedSec} วิ`;
  document.getElementById('hud').style.display = 'none';
  document.getElementById('play').style.display = 'none';
  document.getElementById('gameover-screen').style.display = 'flex';
  renderLeaderboard('score-list-gameover');
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    paused = true;
    pausedAt = Date.now();
  } else if (paused) {
    paused = false;
    if (pausedAt) pausedTotalMs += Date.now() - pausedAt;
    pausedAt = 0;
  }
});

window.addEventListener('beforeunload', () => {
  if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
  try { KAMPAI.sound.stopSpeak(); KAMPAI.sound.bgmStop(); } catch (_) {}
});

renderStoryCatalog();
