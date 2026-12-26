/* game.js — Rhythm Master (Core v2 + KampaiJuice + KampaiVersus 3 modes + Audio v2) */

const CFG = window.GAME_CONFIG;
const DATA = window.GAME_DATA;

KAMPAI.setSlug(CFG.SLUG);

// ═══ Web Audio API Synth (respects KAMPAI #kbtn-sfx mute & volume) ═══
let audioCtx = null;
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
function playHitSynth(type) {
  if (!isSfxAllowed()) return;
  const vol = getSfxVol();
  if (!(vol > 0)) return;
  try {
    const actx = getAudioContext();
    if (!actx) return;
    const osc = actx.createOscillator();
    const gain = actx.createGain();
    osc.connect(gain);
    gain.connect(actx.destination);
    if (type === 'normal') {
      osc.frequency.setValueAtTime(150, actx.currentTime);
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.55 * vol, actx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.12);
      osc.start();
      osc.stop(actx.currentTime + 0.13);
    } else {
      osc.frequency.setValueAtTime(480, actx.currentTime);
      osc.type = 'triangle';
      gain.gain.setValueAtTime(0.38 * vol, actx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.15);
      osc.start();
      osc.stop(actx.currentTime + 0.16);
    }
  } catch (e) { /* audio blocked */ }
}

// ═══ State ═══
let currentSong = null;
let lastSongId = DATA.SONGS[0] ? DATA.SONGS[0].id : null;
let score = 0, hitCount = 0, lives = CFG.LIVES, combo = 0;
let isOver = false, isPlaying = false, isPaused = false, singleMode = true, fromVersusEnd = false;
let notesList = [];
let startTime = 0, pausedAt = 0, pausedTotalMs = 0;
let animFrameId = 0, confettiRaf = 0, lastConfettiTs = 0;
let startDelayTimer = 0, pendingStartDelay = false, pendingStartEndAt = 0;
let completeTimer = 0, pendingComplete = false, pendingCompleteEndAt = 0;
let hitFeedbackTimeout = 0, comboPopTimer = 0, scorePopTimer = 0, targetFlashTimer = 0;
let vs = null, lastRivalKey = '';

const hitZoneX = 100;
const speedFactor = 280;

// ═══ Confetti Pool (KampaiJuice) ═══
const canvas = document.getElementById('confetti-canvas');
const ctxCanvas = canvas.getContext('2d');
const confettiPool = KampaiJuice.createParticlePool(120);

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function stopConfetti() {
  if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = 0; }
  confettiPool.clear();
  ctxCanvas.clearRect(0, 0, canvas.width, canvas.height);
}
function spawnConfetti(x, y, count) {
  resizeCanvas();
  confettiPool.spawn(x, y, { count: count || 24, shape: 'confetti', speed: 220, spread: Math.PI * 2 });
  if (!confettiRaf && !isPaused) {
    lastConfettiTs = performance.now();
    confettiRaf = requestAnimationFrame(drawConfetti);
  }
}
function drawConfetti(now) {
  confettiRaf = 0;
  if (isPaused) return;
  const dt = Math.min(0.05, Math.max(0, (now - lastConfettiTs) / 1000));
  lastConfettiTs = now;
  ctxCanvas.clearRect(0, 0, canvas.width, canvas.height);
  confettiPool.update(dt);
  confettiPool.draw(ctxCanvas);
  if (confettiPool.activeCount() > 0) {
    confettiRaf = requestAnimationFrame(drawConfetti);
  }
}

function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function clearTimers() {
  if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = 0; }
  if (startDelayTimer) { clearTimeout(startDelayTimer); startDelayTimer = 0; }
  if (completeTimer) { clearTimeout(completeTimer); completeTimer = 0; }
  if (hitFeedbackTimeout) { clearTimeout(hitFeedbackTimeout); hitFeedbackTimeout = 0; }
  if (comboPopTimer) { clearTimeout(comboPopTimer); comboPopTimer = 0; }
  if (scorePopTimer) { clearTimeout(scorePopTimer); scorePopTimer = 0; }
  if (targetFlashTimer) { clearTimeout(targetFlashTimer); targetFlashTimer = 0; }
  pendingStartDelay = false; pendingComplete = false;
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
    duration: 45,
    title: 'จังหวะดนตรี',
    onPlay: ({ rng }) => startVersus(rng),
    onEnd: () => {
      fromVersusEnd = true;
      isOver = true;
      isPlaying = false;
      clearTimers();
      stopConfetti();
      KampaiJuice.reset();
      KAMPAI.sound.stopSpeak();
      KAMPAI.sound.bgmStop();
      suspendAudioContext();
      document.getElementById('gameover-screen').style.display = 'none';
    },
    onOpponent: updateRivalStrip
  });
  return vs;
}

function openVersus() {
  KAMPAI.sound.unlock();
  ensureVersus().openMenu();
}

// ═══ UI Helpers ═══
function renderPlayer() {
  const s = KAMPAI.student, st = KAMPAI.stats;
  if (!s) return;
  const chip = document.getElementById('player-chip');
  const av = s.photoUrl ? `<img src="${escHtml(s.photoUrl)}" alt="">` : `<div class="pc-init">${escHtml((s.displayName || '?')[0])}</div>`;
  const best = st ? ` · <span class="pc-best">สถิติ ${(st.personalBest || 0).toLocaleString()}</span>` : '';
  chip.innerHTML = av + `<span>${escHtml(s.displayName || '')}${best}</span>`;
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
  const medals = ['🥇', '🥈', '🥉'];
  el.innerHTML = rows.slice(0, 5).map((r) => {
    const av = r.photoUrl ? `<img class="lb-avatar" src="${escHtml(r.photoUrl)}" alt="">` : `<div class="lb-avatar-init">${escHtml((r.displayName || '?')[0])}</div>`;
    return `<li class="${r.isMe ? 'is-me' : ''}">
      <span class="lb-rank">${medals[r.rank - 1] || escHtml(r.rank)}</span>${av}
      <div class="lb-info"><div class="lb-name">${escHtml(r.displayName || '')}${r.isMe ? ' (คุณ)' : ''}</div>
      <div class="lb-sub">${(r.personalBest || 0).toLocaleString()} คะแนน · ${escHtml(r.classLabel || '')}</div></div>
    </li>`;
  }).join('');
}
function renderSongs() {
  const container = document.getElementById('song-list');
  if (!container) return;
  container.innerHTML = DATA.SONGS.map((s) => {
    let completed = false;
    try { completed = localStorage.getItem(`rm_completed_${s.id}`) === 'true'; } catch (e) { /* */ }
    const checkBadge = completed ? ' ✅' : '';
    return `<button type="button" class="song-card" onclick="selectSong('${escHtml(s.id)}')">
      <span class="sc-emoji">${escHtml(s.emoji)}</span>
      <div class="sc-info">
        <span class="sc-title">${escHtml(s.name)}${checkBadge}</span>
        <span class="sc-desc">${escHtml(s.description)}</span>
        <div class="sc-meta">
          <span class="sc-diff" style="background:${escHtml(s.diffColor)}">${escHtml(s.difficulty)}</span>
          <span class="sc-bpm">${escHtml(s.bpm)} BPM</span>
        </div>
      </div>
    </button>`;
  }).join('');
}

KAMPAI.onReady(function () {
  renderPlayer();
  renderMyStats();
  renderLeaderboard('score-list');
  renderSongs();
  KAMPAI.sound.mountToggles();
  KAMPAI.sound.defaultBgm(CFG.BGM || 'none');
});

window.addEventListener('keydown', (e) => {
  if (!isPlaying || isOver || isPaused) return;
  if (e.code === 'Space') { e.preventDefault(); triggerHit('normal'); }
  else if (e.code === 'Enter') { e.preventDefault(); triggerHit('gold'); }
});

function startQuick() {
  selectSong(lastSongId || DATA.SONGS[0].id);
}

function startVersus(rng) {
  KAMPAI.sound.unlock();
  singleMode = false;
  fromVersusEnd = false;
  const pickIdx = Math.floor((typeof rng === 'function' ? rng() : Math.random()) * DATA.SONGS.length);
  const chosen = DATA.SONGS[pickIdx] || DATA.SONGS[0];
  beginSong(chosen);
}

function selectSong(songId) {
  KAMPAI.sound.unlock();
  if (vs && typeof vs.leave === 'function') vs.leave(false);
  singleMode = true;
  fromVersusEnd = false;
  const found = DATA.SONGS.find((s) => s.id === songId) || DATA.SONGS[0];
  if (found) beginSong(found);
}

function beginSong(song) {
  clearTimers();
  stopConfetti();
  KampaiJuice.reset();
  KAMPAI.sound.stopSpeak();
  KAMPAI.beginRound();
  currentSong = song;
  lastSongId = song.id;
  getAudioContext();

  score = 0; hitCount = 0; lives = CFG.LIVES; combo = 0;
  isOver = false; isPlaying = true; isPaused = false;
  pausedAt = 0; pausedTotalMs = 0;
  lastRivalKey = '';
  const rs = document.getElementById('rival-strip');
  if (rs) { rs.innerHTML = ''; rs.classList.remove('on'); }
  const kr = document.getElementById('kampai-result');
  if (kr) kr.innerHTML = '';

  document.getElementById('blocker').style.display = 'none';
  document.getElementById('gameover-screen').style.display = 'none';
  document.getElementById('hud').style.display = 'flex';
  document.getElementById('play').style.display = 'flex';
  document.getElementById('score-value').innerText = '0';
  document.getElementById('combo-value').innerText = '0';
  document.getElementById('life-container').style.display = singleMode ? '' : 'none';
  updateLivesDisplay();

  const track = document.getElementById('notes-track');
  track.innerHTML = '';
  notesList = currentSong.notes.map((n, idx) => {
    const el = document.createElement('div');
    el.className = `note note-${n.type}`;
    el.id = `note-element-${idx}`;
    el.innerHTML = n.type === 'normal' ? '🔴' : '🔵';
    track.appendChild(el);
    return { time: n.time, type: n.type, hit: false, missed: false, el };
  });

  if (CFG.BGM && CFG.BGM !== 'none') KAMPAI.sound.bgmStart();
  startTime = Date.now() + 500;
  scheduleStartDelay(500);
}

function scheduleStartDelay(ms) {
  if (startDelayTimer) { clearTimeout(startDelayTimer); startDelayTimer = 0; }
  pendingStartDelay = true;
  pendingStartEndAt = Date.now() + ms;
  startDelayTimer = setTimeout(() => {
    startDelayTimer = 0;
    pendingStartDelay = false;
    if (isPlaying && !isOver && !isPaused) {
      startTime = Date.now();
      pausedTotalMs = 0;
      animFrameId = requestAnimationFrame(tick);
    }
  }, ms);
}

function scheduleCompleteSong(ms) {
  if (completeTimer) { clearTimeout(completeTimer); completeTimer = 0; }
  pendingComplete = true;
  pendingCompleteEndAt = Date.now() + ms;
  completeTimer = setTimeout(() => {
    completeTimer = 0;
    pendingComplete = false;
    if (!isOver && !fromVersusEnd) completeSong();
  }, ms);
}

function restartGame() {
  selectSong(lastSongId || DATA.SONGS[0].id);
}

function goHomeSafe() {
  clearTimers();
  stopConfetti();
  KampaiJuice.reset();
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();
  suspendAudioContext();
  if (vs && typeof vs.leave === 'function') vs.leave(false);
  KAMPAI.goHome();
}

function finishForTest() {
  if (!isPlaying) startQuick();
  completeSong();
}

function updateLivesDisplay() {
  const container = document.getElementById('life-container');
  let hearts = '';
  for (let i = 0; i < CFG.LIVES; i++) hearts += i < lives ? '❤️' : '🤍';
  container.innerHTML = hearts;
}

function triggerHit(type) {
  if (isOver || !isPlaying || isPaused) return;
  const elapsedTime = (Date.now() - startTime - pausedTotalMs) / 1000;

  let closestNote = null;
  let minDiff = Infinity;
  notesList.forEach((n) => {
    if (n.hit || n.missed) return;
    const diff = Math.abs(elapsedTime - n.time);
    if (diff < minDiff) { minDiff = diff; closestNote = n; }
  });

  const target = document.getElementById('hit-target');
  target.className = type === 'normal' ? 'active-red' : 'active-blue';
  if (hitFeedbackTimeout) clearTimeout(hitFeedbackTimeout);
  hitFeedbackTimeout = setTimeout(() => { hitFeedbackTimeout = 0; target.className = ''; }, 80);

  playHitSynth(type);
  if (!closestNote) return;

  const limit = CFG.ACCURACY_MS.GOOD / 1000;
  if (minDiff > limit) return;

  if (closestNote.type !== type) {
    closestNote.missed = true;
    closestNote.el.remove();
    showRating('miss');
    resetCombo();
    KampaiJuice.shakeElement(document.getElementById('track-container'), 0.35);
    flashTargetRed();
    if (singleMode) {
      lives--;
      updateLivesDisplay();
      if (lives <= 0) { endGame(); return; }
    }
    checkSongFinish();
    return;
  }

  closestNote.hit = true;
  closestNote.el.remove();
  hitCount++;

  const perfectLimit = CFG.ACCURACY_MS.PERFECT / 1000;
  const greatLimit = CFG.ACCURACY_MS.GREAT / 1000;
  let rating = 'good', points = CFG.BASE_SCORE;
  if (minDiff <= perfectLimit) {
    rating = 'perfect'; points = CFG.BASE_SCORE * 2;
    spawnConfetti(hitZoneX + 45, window.innerHeight / 2, 20);
  } else if (minDiff <= greatLimit) {
    rating = 'great'; points = Math.round(CFG.BASE_SCORE * 1.5);
  }

  combo++;
  document.getElementById('combo-value').innerText = combo;
  const comboEl = document.getElementById('combo-container');
  comboEl.classList.add('pop');
  if (comboPopTimer) clearTimeout(comboPopTimer);
  comboPopTimer = setTimeout(() => { comboPopTimer = 0; comboEl.classList.remove('pop'); }, 80);

  const mult = Math.min(CFG.COMBO_MULTIPLIER_MAX, 1 + Math.floor(combo / CFG.COMBO_MULTIPLIER_STEP));
  const earned = points * mult;
  score += earned;
  document.getElementById('score-value').innerText = score;
  const scoreEl = document.getElementById('score-container');
  scoreEl.style.transform = 'scale(1.15)';
  if (scorePopTimer) clearTimeout(scorePopTimer);
  scorePopTimer = setTimeout(() => { scorePopTimer = 0; scoreEl.style.transform = 'scale(1)'; }, 100);

  const r = target.getBoundingClientRect();
  KampaiJuice.feedback(rating === 'perfect' ? 'medium' : 'small', {
    x: r.left + r.width / 2, y: r.top + r.height / 2,
    color: rating === 'perfect' ? '#fbbf24' : '#4ade80',
    text: `+${earned}`, targetEl: target
  });

  if (!singleMode && vs) vs.report(score, { correct: hitCount });
  showRating(rating);
  checkSongFinish();
}

function showRating(rating) {
  const ratingEl = document.getElementById('rating-text');
  if (!ratingEl) return;
  ratingEl.innerText = rating.toUpperCase();
  ratingEl.className = `rate-${rating}`;
  void ratingEl.offsetWidth;
  ratingEl.classList.add('animate');
}

function resetCombo() {
  combo = 0;
  document.getElementById('combo-value').innerText = '0';
}

function flashTargetRed() {
  const target = document.getElementById('hit-target');
  target.style.borderColor = '#ef4444';
  target.style.boxShadow = '0 0 20px #ef4444';
  if (targetFlashTimer) clearTimeout(targetFlashTimer);
  targetFlashTimer = setTimeout(() => {
    targetFlashTimer = 0;
    target.style.borderColor = '';
    target.style.boxShadow = '';
  }, 150);
}

function checkSongFinish() {
  if (pendingComplete) return;
  if (notesList.every((n) => n.hit || n.missed)) {
    scheduleCompleteSong(1200);
  }
}

function tick() {
  animFrameId = 0;
  if (isOver || !isPlaying || isPaused) return;
  const elapsedTime = (Date.now() - startTime - pausedTotalMs) / 1000;
  let hasMissed = false;

  notesList.forEach((n) => {
    if (n.hit || n.missed) return;
    const x = hitZoneX + (n.time - elapsedTime) * speedFactor;
    if (x < -60) {
      n.missed = true;
      n.el.remove();
      hasMissed = true;
    } else {
      n.el.style.left = x + 'px';
    }
  });

  if (hasMissed) {
    showRating('miss');
    resetCombo();
    flashTargetRed();
    if (singleMode) {
      lives--;
      updateLivesDisplay();
      if (lives <= 0) { endGame(); return; }
    }
    checkSongFinish();
  }

  animFrameId = requestAnimationFrame(tick);
}

function completeSong() {
  if (fromVersusEnd || isOver) return;
  if (vs && typeof vs.finish === 'function' && vs.finish(score, { correct: hitCount })) return;
  isOver = true; isPlaying = false;
  clearTimers();
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();
  if (score >= CFG.STAR_THRESHOLDS[0]) KAMPAI.sound.victory();
  else KAMPAI.sound.gameOver();

  try { if (currentSong) localStorage.setItem(`rm_completed_${currentSong.id}`, 'true'); } catch (e) { /* */ }
  const elapsedSec = Math.max(0, Math.round((Date.now() - startTime - pausedTotalMs) / 1000));
  KAMPAI.submitScore(score, { mode: 'song', songId: currentSong ? currentSong.id : '', correct: hitCount, durationSec: elapsedSec });

  let stars = 0;
  if (score >= CFG.STAR_THRESHOLDS[2]) stars = 3;
  else if (score >= CFG.STAR_THRESHOLDS[1]) stars = 2;
  else if (score >= CFG.STAR_THRESHOLDS[0]) stars = 1;
  let starStr = '';
  for (let i = 1; i <= 3; i++) starStr += i <= stars ? '⭐' : '☆';
  document.getElementById('star-display').innerText = starStr;
  document.getElementById('go-title').innerText = '🎉 จบเพลงแล้ว!';
  document.getElementById('final-score').innerText = score;
  document.getElementById('go-summary').innerText = `เพลง: ${currentSong ? currentSong.name : ''} · เคาะถูก ${hitCount} โน้ต`;
  document.getElementById('hud').style.display = 'none';
  document.getElementById('play').style.display = 'none';
  document.getElementById('gameover-screen').style.display = 'flex';
  if (stars >= 2) spawnConfetti(window.innerWidth / 2, window.innerHeight * 0.3, 56);
  renderLeaderboard('score-list-gameover');
  renderSongs();
}

function endGame() {
  if (fromVersusEnd || isOver) return;
  if (vs && typeof vs.finish === 'function' && vs.finish(score, { correct: hitCount })) return;
  isOver = true; isPlaying = false;
  clearTimers();
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();
  KAMPAI.sound.gameOver();
  const elapsedSec = Math.max(0, Math.round((Date.now() - startTime - pausedTotalMs) / 1000));
  KAMPAI.submitScore(score, { mode: 'failed', songId: currentSong ? currentSong.id : '', correct: hitCount, durationSec: elapsedSec });

  document.getElementById('star-display').innerText = '☆☆☆';
  document.getElementById('go-title').innerText = '😢 พยายามอีกครั้ง!';
  document.getElementById('final-score').innerText = score;
  document.getElementById('go-summary').innerText = `พลังชีวิตหมดในเพลง: ${currentSong ? currentSong.name : ''}`;
  document.getElementById('hud').style.display = 'none';
  document.getElementById('play').style.display = 'none';
  document.getElementById('gameover-screen').style.display = 'flex';
  renderLeaderboard('score-list-gameover');
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (isPaused) return;
    isPaused = true;
    pausedAt = Date.now();
    if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = 0; }
    if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = 0; }
    if (startDelayTimer) { clearTimeout(startDelayTimer); startDelayTimer = 0; }
    if (completeTimer) { clearTimeout(completeTimer); completeTimer = 0; }
    KAMPAI.sound.stopSpeak();
    KAMPAI.sound.bgmStop();
    suspendAudioContext();
  } else if (isPaused) {
    isPaused = false;
    if (isPlaying && !isOver && !fromVersusEnd) {
      pausedTotalMs += Math.max(0, Date.now() - pausedAt);
      if (CFG.BGM && CFG.BGM !== 'none') KAMPAI.sound.bgmStart();
      if (pendingStartDelay) scheduleStartDelay(Math.max(50, pendingStartEndAt - Date.now()));
      else if (pendingComplete) scheduleCompleteSong(Math.max(50, pendingCompleteEndAt - Date.now()));
      else if (!animFrameId) animFrameId = requestAnimationFrame(tick);
    }
    pausedAt = 0;
    if (confettiPool.activeCount() > 0 && !confettiRaf) {
      lastConfettiTs = performance.now();
      confettiRaf = requestAnimationFrame(drawConfetti);
    }
  }
});

function cleanupBeforeExit() {
  clearTimers();
  stopConfetti();
  KampaiJuice.reset();
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();
  if (audioCtx) { try { audioCtx.close(); } catch (e) { /* */ } audioCtx = null; }
  if (vs && typeof vs.leave === 'function') vs.leave(false);
}
window.addEventListener('beforeunload', cleanupBeforeExit);
window.addEventListener('pagehide', cleanupBeforeExit);
