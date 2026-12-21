/* game.js — ลอจิกเกม Math Runner */
const CFG = window.GAME_CONFIG;
const DATA = window.GAME_DATA;
KAMPAI.setSlug(CFG.SLUG);

/* ── ข้อมูลผู้เล่น + กระดานคะแนน (SDK, safe DOM) ── */
function makeSafeAvatar(photoUrl, name, imgClass, initClass) {
  if (photoUrl) {
    const img = document.createElement('img');
    if (imgClass) img.className = imgClass;
    img.src = String(photoUrl);
    img.alt = '';
    return img;
  }
  const init = document.createElement('div');
  init.className = initClass;
  init.textContent = String(name || '?').charAt(0);
  return init;
}

function renderPlayer() {
  const s = KAMPAI.student, st = KAMPAI.stats;
  if (!s) return;
  const chip = document.getElementById('player-chip');
  if (!chip) return;
  const av = makeSafeAvatar(s.photoUrl, s.displayName, '', 'pc-init');
  const label = document.createElement('span');
  label.textContent = s.displayName + (st ? ' · สถิติ ' + (st.personalBest || 0).toLocaleString() : '');
  chip.replaceChildren(av, label);
  chip.style.display = 'flex';
}

function renderMyStats() {
  const st = KAMPAI.stats;
  if (!st) return;
  document.getElementById('ms-best').textContent = (st.personalBest || 0).toLocaleString();
  document.getElementById('ms-plays').textContent = (st.playsCount || 0).toLocaleString();
  document.getElementById('my-stats').style.display = 'flex';
}

function renderLeaderboard(listId) {
  const el = document.getElementById(listId);
  if (!el) return;
  const rows = KAMPAI.leaderboard || [];
  el.textContent = '';
  if (!rows.length) {
    const empty = document.createElement('li');
    empty.className = 'lb-loading';
    empty.textContent = 'ยังไม่มีอันดับ — เล่นก่อนใครได้เลย!';
    el.appendChild(empty);
    return;
  }
  const medals = ['🥇', '🥈', '🥉'];
  rows.slice(0, 5).forEach((r) => {
    const li = document.createElement('li');
    if (r.isMe) li.className = 'me';
    const entry = document.createElement('div');
    entry.className = 'lb-entry' + (r.isMe ? ' me' : '');
    const rank = document.createElement('span');
    rank.className = 'lb-rank';
    rank.textContent = medals[r.rank - 1] || String(r.rank);
    const av = makeSafeAvatar(r.photoUrl, r.displayName, 'lb-avatar', 'lb-avatar-init');
    const info = document.createElement('div');
    info.className = 'lb-info';
    const nm = document.createElement('div');
    nm.className = 'lb-name';
    nm.textContent = r.displayName + (r.isMe ? ' (คุณ)' : '');
    info.appendChild(nm);
    entry.append(rank, av, info);
    const sc = document.createElement('span');
    sc.className = 'lb-score';
    sc.textContent = (r.personalBest || 0).toLocaleString();
    li.append(entry, sc);
    el.appendChild(li);
  });
}

// ── Core v2: Character Studio sheets + Juice springs/particles + Mastery Loop + Hop physics ──
let charSheets = { primary: null, secondary: null };
let masteryLoop = null;
let hintTimerId = null;
let p1Spring = null;
let p2Spring = null;
let particlePool = null;
let rivalList = [];
let rivalMaxScore = 100;
let lastRivalStripKey = '';
let currentEffDt = 0.016;
let p1HopY = 0, p1HopVy = 0, p1Coyote = 0, p1JumpBuffer = 0, p1Grounded = true;
let p1AnimTime = 0;

function ensureJuiceObjects() {
  const J = window.KampaiJuice;
  if (!J) return;
  if (!p1Spring && typeof J.createSpringScale === 'function') p1Spring = J.createSpringScale({ stiffness: 260, damping: 15 });
  if (!p2Spring && typeof J.createSpringScale === 'function') p2Spring = J.createSpringScale({ stiffness: 260, damping: 15 });
  if (!particlePool && typeof J.createParticlePool === 'function') particlePool = J.createParticlePool(180);
}
ensureJuiceObjects();

function sdkSfx(name, arg) {
  try {
    if (window.KAMPAI && KAMPAI.sound && typeof KAMPAI.sound[name] === 'function') {
      KAMPAI.sound[name](arg);
    }
  } catch (_) {}
}

function updateBgmIntensityByState() {
  const act = (mode === 'time' && gameTimeLeft <= 15) ? 3 : (level >= 4 ? 3 : (level >= 2 ? 2 : 1));
  const fever = combo >= (CFG.FEVER_THRESHOLD || 4);
  const intensity = fever ? 1.0 : (act === 3 ? 0.90 : (act === 2 ? 0.68 : 0.45));
  sdkSfx('setBgmIntensity', intensity);
}

function showHintBanner(text) {
  const el = document.getElementById('hint-banner');
  if (!el) return;
  if (hintTimerId) { clearTimeout(hintTimerId); hintTimerId = null; }
  const clean = String(text || '').trim();
  if (!clean) { el.classList.add('hidden'); el.textContent = ''; return; }
  el.textContent = '💡 ' + clean;
  el.classList.remove('hidden');
  hintTimerId = setTimeout(() => {
    el.classList.add('hidden');
    hintTimerId = null;
  }, Math.max(1900, CFG.EXPLAIN_MS || 2200));
}

function clearHintBanner() {
  if (hintTimerId) { clearTimeout(hintTimerId); hintTimerId = null; }
  const el = document.getElementById('hint-banner');
  if (el) { el.classList.add('hidden'); el.textContent = ''; }
}

function loadCharacterSprites() {
  if (window.KAMPAI && typeof KAMPAI.loadCharacterSheets === 'function') {
    KAMPAI.loadCharacterSheets().then((res) => {
      if (res) charSheets = res;
    }).catch(() => {});
  }
}

function syncRivalGhosts() {
  let raw = [];
  try {
    if (vs && typeof vs.opponents === 'function') raw = vs.opponents() || [];
  } catch (_) { raw = []; }
  let maxSc = Math.max(100, score);
  for (let i = 0; i < raw.length; i++) {
    if (!raw[i] || raw[i].me) continue;
    const rv = typeof raw[i].v === 'number' ? raw[i].v : Number(raw[i].score || 0);
    if (rv > maxSc) maxSc = rv;
  }
  rivalMaxScore = maxSc;
  const list = [];
  for (let i = 0; i < raw.length; i++) {
    const o = raw[i];
    if (!o || o.me) continue;
    const interpV = typeof o.v === 'number' ? o.v : Number(o.score || 0);
    list.push({
      id: String(o.id || ('rv-' + i)),
      name: String(o.name || 'คู่แข่ง'),
      score: Math.round(Number(o.score || 0)),
      progress: Math.max(0, Math.min(1, interpV / maxSc)),
      lane: i % 4,
    });
  }
  rivalList = list;
  const strip = document.getElementById('rival-strip');
  if (!strip) return;
  const stripKey = (!list.length || !started || isGameOver)
    ? ''
    : list.map((rv) => rv.id + ':' + rv.score).join('|');
  if (stripKey === lastRivalStripKey) return;
  lastRivalStripKey = stripKey;
  strip.textContent = '';
  if (!stripKey) {
    strip.classList.add('hidden');
    return;
  }
  strip.classList.remove('hidden');
  list.forEach((rv) => {
    const chip = document.createElement('span');
    chip.className = 'rival-chip';
    chip.textContent = '🏃 ' + rv.name + ': ' + rv.score;
    strip.appendChild(chip);
  });
}

KAMPAI.onReady(function () {
  renderPlayer();
  renderMyStats();
  renderLeaderboard('score-list');
  setTimeout(loadControlBindings, 0);
  loadCharacterSprites();
});

// ติดตั้งระบบควบคุมปุ่มลัด
KAMPAI.controls.mount({ dpad: false, buttons: [] });
KAMPAI.sound.mountToggles({ ttsOptIn: true });

/* ── มือถือ: บังคับแนวนอน + ปุ่ม ▲▼ วิชวล (เฉพาะจอสัมผัส) ── */
let gamePaused = false;
// ⚠️ ประกาศ started/isGameOver "ก่อน" บล็อกมือถือ — checkOrientation()/syncDpad() อ้างถึงตั้งแต่ load
// (line 89 เรียกตอนโหลด) ถ้าประกาศทีหลังจะ TDZ ReferenceError → สคริปต์ค้าง → กดเริ่มเกมไม่ได้บนมือถือ
let isGameOver = false, started = false;
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) document.body.classList.add('is-touch');

function syncDpad() {
  const playing = started && !isGameOver;
  const dp = document.getElementById('dpad'); if (!dp) return;
  dp.classList.toggle('on', playing);
  const L = document.getElementById('dpad-left'), R = document.getElementById('dpad-right');
  if (L) L.style.display = playing ? 'flex' : 'none';  // ซ้าย = ผู้เล่นเดี่ยว หรือ P1 (2 คน)
  if (R) R.style.display = (playing && mode === 'local_2p') ? 'flex' : 'none';  // ขวา = P2 (เฉพาะ 2 คน)
}
let landscapeLocked = false;
let parentViewport = null; // จาก PlayGame postMessage (embed)
const inIframe = window.self !== window.top;
const isEmbed = inIframe || /[?&]embed=1/.test(location.search);

function isDevicePortrait() {
  // embed ใน iframe: เชื่อ parent (top window) ก่อน
  if (parentViewport && typeof parentViewport.landscape === 'boolean') {
    return !parentViewport.landscape;
  }
  if (inIframe) {
    try {
      const t = screen.orientation && screen.orientation.type;
      if (typeof t === 'string') {
        if (t.indexOf('landscape') === 0) return false;
        if (t.indexOf('portrait') === 0) return true;
      }
    } catch (e) { /* */ }
    if (typeof window.orientation === 'number') {
      return Math.abs(window.orientation) !== 90;
    }
    if (window.matchMedia) {
      if (window.matchMedia('(orientation: landscape)').matches) return false;
      if (window.matchMedia('(orientation: portrait)').matches) return true;
    }
    return true; // รอ parentViewport
  }
  try {
    const t = screen.orientation && screen.orientation.type;
    if (typeof t === 'string') {
      if (t.indexOf('landscape') === 0) return false;
      if (t.indexOf('portrait') === 0) return true;
    }
  } catch (e) { /* */ }
  if (typeof window.orientation === 'number') {
    return Math.abs(window.orientation) !== 90;
  }
  if (window.matchMedia) {
    if (window.matchMedia('(orientation: landscape)').matches) return false;
    if (window.matchMedia('(orientation: portrait)').matches) return true;
  }
  if (window.visualViewport) {
    const { width, height } = window.visualViewport;
    if (width && height && width !== height) return height > width;
  }
  return window.innerHeight > window.innerWidth;
}

function getViewportSize() {
  // canvas/touch ต้องใช้ขนาด iframe จริง — อย่าใช้ parent innerWidth (ไม่ตรง display)
  const vv = window.visualViewport;
  return {
    w: vv ? vv.width : window.innerWidth,
    h: vv ? vv.height : window.innerHeight,
  };
}

async function lockLandscape() {
  if (landscapeLocked) return;
  try {
    if (screen.orientation && typeof screen.orientation.lock === 'function') {
      await screen.orientation.lock('landscape');
      landscapeLocked = true;
    }
  } catch (e) { /* iframe / ไม่มี user gesture */ }
}

function updateRotateOverlay() {
  if (inIframe) {
    // PlayGame แสดง overlay ทั้งหน้า — iframe ไม่ซ้ำ; หยุดเกมเมื่อ parent/เครื่องเป็นแนวตั้ง
    document.body.classList.remove('show-rotate');
    const portraitBlock = document.body.classList.contains('is-touch')
      && (parentViewport?.landscape === false
        || (parentViewport?.landscape !== true && isDevicePortrait()));
    gamePaused = (portraitBlock || (document.hidden && mode !== 'online')) && started && !isGameOver;
    return;
  }
  const portraitBlock = document.body.classList.contains('is-touch') && isDevicePortrait();
  document.body.classList.toggle('show-rotate', portraitBlock);
  gamePaused = (portraitBlock || (document.hidden && mode !== 'online')) && started && !isGameOver;
}

let canvasReady = false;

function checkOrientation() {
  updateRotateOverlay();
  if (!document.body.classList.contains('show-rotate') && canvasReady) {
    resize();
    syncDpad();
  }
}

function requireLandscape() {
  if (!document.body.classList.contains('is-touch')) {
    lockLandscape();
    return true;
  }
  // embed (/play/*): PlayGame ส่ง parentHandlesOrientation — อย่าบล็อกปุ่มเริ่มในเมนู
  // portrait หลัง gameStart → parent overlay + gamePaused (updateRotateOverlay)
  if (inIframe) {
    if (!isDevicePortrait()) lockLandscape();
    return true;
  }
  if (isDevicePortrait()) {
    checkOrientation();
    return false;
  }
  lockLandscape();
  return true;
}

function notifyParentGameStart() {
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'gameStart' }, '*');
    }
  } catch (e) { /* */ }
}

function onViewportChange() {
  checkOrientation();
}

window.addEventListener('resize', onViewportChange);
window.addEventListener('orientationchange', () => {
  setTimeout(onViewportChange, 100);
  setTimeout(onViewportChange, 400);
});
try {
  const _mq = window.matchMedia('(orientation: portrait)');
  (_mq.addEventListener ? _mq.addEventListener('change', onViewportChange) : _mq.addListener(onViewportChange));
} catch (e) { /* */ }
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', onViewportChange);
  window.visualViewport.addEventListener('scroll', onViewportChange);
}
window.addEventListener('message', (e) => {
  const d = e.data;
  if (d && d.type === 'parentViewport') {
    parentViewport = d;
    onViewportChange();
  }
});
if (inIframe) {
  function pingParentForViewport() {
    try { window.parent.postMessage({ type: 'requestParentViewport' }, '*'); } catch (err) { /* */ }
  }
  pingParentForViewport();
  let pingCount = 0;
  const pingIv = setInterval(() => {
    pingParentForViewport();
    if (++pingCount >= 40) clearInterval(pingIv);
  }, 250);
  window.addEventListener('orientationchange', () => {
    pingParentForViewport();
    setTimeout(pingParentForViewport, 150);
    setTimeout(pingParentForViewport, 450);
  });
}
document.body.addEventListener('touchstart', () => lockLandscape(), { once: true, passive: true });
updateRotateOverlay();

// สลับเลนจากปุ่มวิชวล (confused-aware) — slot:'left'=เดี่ยว/P1 · 'right'=P2(2คน)
function nudgeLane(slot, dir) {
  if (!started || isGameOver || gamePaused) return;
  let confused, kind;
  if (slot === 'left') {
    if (mode === 'local_2p') { kind = 'p1'; confused = p1ConfusedTime > 0; }
    else { kind = 'single'; confused = p1ConfusedTime > 0; }
  } else if (mode === 'local_2p') { kind = 'p2'; confused = p2ConfusedTime > 0; }
  else { kind = 'single'; confused = p1ConfusedTime > 0; }
  const d = confused ? (dir === 'up' ? 1 : -1) : (dir === 'up' ? -1 : 1);
  if (kind === 'p1') targetP1Lane = Math.max(0, Math.min(3, targetP1Lane + d));
  else if (kind === 'p2') targetP2Lane = Math.max(0, Math.min(3, targetP2Lane + d));
  else targetPlayerLane = Math.max(0, Math.min(3, targetPlayerLane + d));

}
document.querySelectorAll('#dpad .dbtn').forEach((btn) => {
  const slot = btn.dataset.slot, dir = btn.dataset.dir;
  // touchstart + stopPropagation → ไม่ดับเบิลกับ window touch เดิม (handleTouchInput)
  btn.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); btn.classList.add('active'); nudgeLane(slot, dir); }, { passive: false });
  btn.addEventListener('touchend', (e) => { e.preventDefault(); btn.classList.remove('active'); }, { passive: false });
  btn.addEventListener('touchcancel', () => btn.classList.remove('active'));
});

/* ── ตั้งค่าเครื่องหมายคณิตศาสตร์ & ความยาก ── */
let currentMathMode = 'mix';
let currentDifficulty = 'easy';
let isEquationMode = false;

function selectMathMode(mode) {
  currentMathMode = mode;
  document.querySelectorAll('#math-mode-group .mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.val === mode);
  });
  KAMPAI.sound.correct();
}

function selectDifficulty(diff) {
  currentDifficulty = diff;
  document.querySelectorAll('#diff-group .diff-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.val === diff);
  });
  KAMPAI.sound.correct();
}

/* ── โหมดแข่งขัน 2 คน (KampaiVersus: เครื่องนี้ hot-seat + ออนไลน์) ── */
let vs = null;
let match = null;
if (CFG.ENABLE_ONLINE && window.KampaiVersus) {
  vs = KampaiVersus.create({
    duration: CFG.ONLINE_DURATION || 60,
    title: 'แข่งวิ่งสูตรคูณ',
    rankBy: 'score',
    onPlay: function (info) {
      startVersusRound(info);
    },
    onEnd: function () {
      endGame(true);
    },
    onOpponent: function () {
      syncRivalGhosts();
    }
  });
}

function openVersusMenu() {
  if (vs) vs.openMenu();
  else if (match) match.openMenu();
  else startLocalTwoPlayer();
}

function openOnlineMultiplayer() {
  openVersusMenu();
}

/* ── โครงสร้างและฟิสิกส์เกม ── */
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
let cw = 0, ch = 0;

function resize() {
  if (!canvasReady) return;
  const { w, h } = getViewportSize();
  cw = canvas.width = Math.round(w);
  ch = canvas.height = Math.round(h);
}
canvasReady = true;
resize();
checkOrientation();

const $ = (id) => document.getElementById(id);

let mode = 'adventure'; // adventure | time | local_2p | online
let score = 0, lives = CFG.LIVES, level = 1, combo = 0;
let correctAnswersCount = 0;
let gameTimeLeft = CFG.TIME_SECONDS;
let timerIntervalId = null;

let keysPressed = {};
let speedStep = 0; // ขั้นบันไดสปีดเกม
let p1SpeedStep = 0;
let p1BlockSpeed = CFG.BLOCK_START_SPEED;
let p1CorrectAnswersCount = 0;
let p2SpeedStep = 0;
let p2BlockSpeed = CFG.BLOCK_START_SPEED;
let p2CorrectAnswersCount = 0;
let touchMoveDirX = 0, p1TouchMoveDirX = 0, p2TouchMoveDirX = 0;

// ข้อมูลสำหรับ 1 Player และ Online
let playerLane = 1; // 0, 1, 2
let targetPlayerLane = 1;
let playerY = 0;
let playerX = 0;
let activeQuestion = null;
let floatBlocks = []; // { x, y, lane, value, isCorrect }

// ข้อมูลสำหรับ Local 2 Players
let p1Lane = 1, targetP1Lane = 1, p1Y = 0, p1Score = 0, p1Lives = 3;
let p1X = 0;
let p2Lane = 1, targetP2Lane = 1, p2Y = 0, p2Score = 0, p2Lives = 3;
let p2X = 0;
let p1Question = null, p2Question = null;
let p1Blocks = [], p2Blocks = [];
let p1Combo = 0, p2Combo = 0;

// อิลลัสเตเตอร์/ฉากหลังเคลื่อนไหว
let bgOffset = 0;
let coinParticles = [];
let floatingTexts = [];
let redFlashAlpha = 0;
let p1RedFlash = 0, p2RedFlash = 0;

// Seeded RNG สำหรับออนไลน์
let onlineRng = null;
let animationFrameId = null;

// มอนสเตอร์ และ ไอเทม
let activeMonsters = []; // สำหรับ 1P / Online
let activeItems = [];    // สำหรับ 1P / Online
let p1Monsters = [], p2Monsters = []; // สำหรับ 2P
let p1Items = [], p2Items = [];       // สำหรับ 2P

// บัฟ / ดีบัฟ (เฟรมคงเหลือ)
let p1InvincibleTime = 0, p1SlowTime = 0, p1ConfusedTime = 0, p1IsGiant = false;
let p2InvincibleTime = 0, p2SlowTime = 0, p2ConfusedTime = 0, p2IsGiant = false;
let p1HasShield = false;
let p2HasShield = false;
// ── บัฟไอเทมใหม่ + หัวใจ + ความยาก ──
let p1DoubleTime = 0, p1MagnetTime = 0;
let p2DoubleTime = 0, p2MagnetTime = 0;
let maxLives = CFG.LIVES;
let diff = CFG.DIFF.easy;
let lastPlayerLane = 1, lastP1Lane = 1, lastP2Lane = 1;
let playerTrail = [];
let p1Trail = [];
let p2Trail = [];
const airborne = [];
let attempts = 0, bestChain = 0;
const review = new Set();
function updateStageDisplay() {
  $('level-badge').textContent = level + ' · ' + RunnerArt.themes[level-1][0];
  $('route-progress').value = level;
}

function resetRun() {
  document.body.classList.toggle('dual-run', mode === 'local_2p');
  document.body.classList.add('running');
  lastTimestamp = 0;
  coinParticles.length = 0;
  floatingTexts.length = 0;
  if (mode !== 'local_2p') {
    $('player-chip').style.display = 'none';
    renderPlayer();
  }
  correctAnswersCount = 0;
  clearHintBanner();
  ensureJuiceObjects();
  if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
  if (particlePool) particlePool.clear();
  if (p1Spring) p1Spring.reset();
  if (p2Spring) p2Spring.reset();
  p1HopY = 0; p1HopVy = 0; p1Coyote = CFG.COYOTE_TIME_SEC || 0.1; p1JumpBuffer = 0; p1Grounded = true;
  p1AnimTime = 0;
  rivalList = [];
  lastRivalStripKey = '';
  KAMPAI.sound.defaultBgm(CFG.BGM_PRESET || 'adventure');
  updateBgmIntensityByState();
  attempts = bestChain = 0;
  review.clear();
  airborne.length = 0;
  if (mode === 'local_2p') {
    lastP2Lane = targetP2Lane;
    p1Y = ch * (.4 + targetP1Lane / 6.5);
    p2Y = ch * (.4 + targetP2Lane / 6.5);
  } else playerY = ch * (.4 + targetPlayerLane / 6.5);
  $('combo-badge').classList.add('hidden');
  updateStageDisplay();
  RunnerAudio.unlock();
  sdkSfx('click');
}
function stopRunAudio() {
  RunnerAudio.silence();
  KAMPAI.sound.stopSpeak();
  KAMPAI.sound.bgmStop();
}
document.addEventListener('visibilitychange', () => {
  if (!started || isGameOver) return;
  updateRotateOverlay();
  if (document.hidden) stopRunAudio();
  else if (!gamePaused) KAMPAI.sound.bgmStart();
});
document.getElementById('kbtn-sfx')?.addEventListener('click', () => RunnerAudio.silence());

let windForce = 0; // -1 (ซ้าย), 0 (สงบ), 1 (ขวา)
let windTimer = 600; // 10 วินาที (60 FPS)
let windParticles = [];

// ฉากหลังเคลื่อนแยกกันสำหรับ 2P เพื่อรองรับการสโลว์ต่างกัน
let p1BgOffset = 0;
let p2BgOffset = 0;

function getTierByScore(val) {
  if (val > 350) return 5;
  if (val > 220) return 4;
  if (val > 120) return 3;
  if (val > 50) return 2;
  return 1;
}

function buildMasteryPoolForRunner() {
  if (!window.KampaiEngines || typeof window.KampaiEngines.createMasteryLoop !== 'function') {
    masteryLoop = null;
    return;
  }
  const isCompetitive = mode === 'online' || mode === 'versus' || mode === 'daily';
  const d = curDiff();
  const baseTier = d.tierMode === 'fixed1' ? 1 : (d.tierMode === 'boost' ? 3 : 2);
  const narrow = cw < (CFG.NARROW_VIEWPORT_BREAKPOINT || 520);
  const rngFn = (onlineRng && typeof onlineRng.next === 'function') ? () => onlineRng.next() : Math.random;
  const pool = window.GAME_DATA.buildQuestionPool(currentMathMode, baseTier, 24, onlineRng, {
    equation: Boolean(heartsActive() && eqBox && eqBox.checked),
    maxChoices: narrow ? (CFG.NARROW_MAX_CHOICES || 2) : 4,
  });
  masteryLoop = window.KampaiEngines.createMasteryLoop({
    items: pool,
    rng: rngFn,
    roundSize: pool.length,
    maxRetries: isCompetitive ? 0 : (CFG.MAX_RETRIES || 2),
    feverThreshold: CFG.FEVER_THRESHOLD || 4,
  });
}

function generateNewQuestion(playerIndex = 1) {
  let tierScore = score;
  if (mode === 'local_2p') {
    tierScore = Math.max(p1Score, p2Score);
  }
  const d = curDiff();
  let tier = getTierByScore(tierScore);
  if (d.tierMode === 'fixed1') tier = 1;
  else if (d.tierMode === 'boost') tier = Math.min(4, tier + 1);
  const eqRng = (onlineRng && typeof onlineRng.next === 'function')
    ? () => onlineRng.next()
    : Math.random;
  isEquationMode = (heartsActive() && eqBox.checked) ||
    (d.equationChance > 0 && eqRng() < d.equationChance);
  const narrow = cw < (CFG.NARROW_VIEWPORT_BREAKPOINT || 520);
  const qOpts = { maxChoices: (narrow && mode !== 'local_2p') ? (CFG.NARROW_MAX_CHOICES || 2) : 4 };

  let q = null;
  if (masteryLoop && !isEquationMode && mode !== 'local_2p') {
    q = masteryLoop.next();
    if (q && q.choices && q.choices.length !== qOpts.maxChoices) {
      q.choices = window.GAME_DATA.generateChoices(q.Target, onlineRng, qOpts);
    }
  }
  if (!q) {
    q = window.GAME_DATA.generateProblem(currentMathMode, tier, isEquationMode, onlineRng, qOpts);
  }

  activeQuestion = q;
  floatBlocks = spawnBlocksForQuestion(q);
  spawnMonstersAndItemsForQuestion(1, q);

  const bar = $('math-problem-bar');
  if (bar) {
    bar.textContent = q.displayStr;
    if (localStorage.getItem('mr_tts') === '1' && !gamePaused) {
      const words = (dict) => q.displayStr.replace(/[×÷+?=−-]/g, op => dict[op] || dict['-']);
      KAMPAI.sound.speakBilingual?.(
        words({ '×': 'times', '÷': 'divided by', '+': 'plus', '-': 'minus', '?': 'what', '=': 'equals' }),
        words({ '×': 'คูณ', '÷': 'หาร', '+': 'บวก', '-': 'ลบ', '?': 'เท่าไร', '=': 'เท่ากับ' })
      );
    }
  }
}

function spawnBlocksForQuestion(q) {
  const blocks = [];
  const startX = cw + 80;
  const count = q.choices.length;
  // On narrow viewports (<= 2 choices), center choices cleanly in lanes [1, 2]
  const lanes = count === 2 ? [1, 2] : [0, 1, 2, 3];
  for (let i = 0; i < count; i++) {
    blocks.push({
      x: startX,
      lane: lanes[i],
      value: q.choices[i],
      isCorrect: q.choices[i] === q.Target,
      hitResolved: false,
      isChosen: false
    });
  }
  return blocks;
}

/* ── บันทึกการแมปปุ่มควบคุม (Keyboard / Gamepad) ── */
const DEFAULT_BINDINGS = {
  p1: {
    up: { type: 'keyboard', key: 'ArrowUp', label: 'ArrowUp' },
    down: { type: 'keyboard', key: 'ArrowDown', label: 'ArrowDown' },
    left: { type: 'keyboard', key: 'ArrowLeft', label: 'ArrowLeft' },
    right: { type: 'keyboard', key: 'ArrowRight', label: 'ArrowRight' }
  },
  p2: {
    up: { type: 'keyboard', key: 'w', label: 'W' },
    down: { type: 'keyboard', key: 's', label: 'S' },
    left: { type: 'keyboard', key: 'a', label: 'A' },
    right: { type: 'keyboard', key: 'd', label: 'D' }
  }
};

let controlBindings = JSON.parse(JSON.stringify(DEFAULT_BINDINGS));
let mappingState = { active: false, player: null, action: null };
let prevGamepadState = {
  p1: { up: false, down: false, left: false, right: false },
  p2: { up: false, down: false, left: false, right: false }
};

function loadControlBindings() {
  const saved = localStorage.getItem('math_runner_bindings');
  if (saved) {
    try {
      controlBindings = JSON.parse(saved);
    } catch (e) {
      controlBindings = JSON.parse(JSON.stringify(DEFAULT_BINDINGS));
    }
  }
  updateBindingButtonsUI();
}

function saveControlBindings() {
  localStorage.setItem('math_runner_bindings', JSON.stringify(controlBindings));
  updateBindingButtonsUI();
}

function updateBindingButtonsUI() {
  ['p1', 'p2'].forEach(p => {
    ['up', 'down', 'left', 'right'].forEach(act => {
      const btn = document.getElementById(`bind-${p}-${act}`);
      if (btn) {
        const bind = controlBindings[p][act];
        btn.innerText = bind ? bind.label : '...';
      }
    });
  });
}

function isActionPressed(player, action) {
  const bind = controlBindings[player][action];
  if (!bind) return false;

  if (bind.type === 'keyboard') {
    return keysPressed[bind.key] || keysPressed[bind.key.toLowerCase()] || keysPressed[bind.key.toUpperCase()];
  }

  if (bind.type === 'gamepad') {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = gamepads[bind.padIndex];
    if (gp) {
      if (bind.subType === 'button') {
        const btn = gp.buttons[bind.index];
        return btn && btn.pressed;
      }
      if (bind.subType === 'axis') {
        const val = gp.axes[bind.index];
        if (bind.direction === 'positive') {
          return val > 0.5;
        } else {
          return val < -0.5;
        }
      }
    }
  }
  return false;
}

function isKeyBoundTo(key, player, action) {
  const bind = controlBindings[player][action];
  if (!bind || bind.type !== 'keyboard') return false;
  return bind.key.toLowerCase() === key.toLowerCase();
}

let menuMappingInterval = null;
function openMappingModal() {
  $('control-mapping-modal').classList.remove('hidden');
  updateBindingButtonsUI();
  
  if (menuMappingInterval) clearInterval(menuMappingInterval);
  menuMappingInterval = setInterval(() => {
    if (mappingState.active) {
      pollGamepadInputs();
    }
  }, 16);
}

function closeMappingModal() {
  $('control-mapping-modal').classList.add('hidden');
  if (menuMappingInterval) {
    clearInterval(menuMappingInterval);
    menuMappingInterval = null;
  }
}

function startBinding(player, action) {
  mappingState.active = true;
  mappingState.player = player;
  mappingState.action = action;
  $('binding-overlay').classList.remove('hidden');
}

function bindKeyboardKey(key) {
  let displayLabel = key;
  if (key === ' ') displayLabel = 'Space';
  else if (key === 'ArrowUp') displayLabel = '▲';
  else if (key === 'ArrowDown') displayLabel = '▼';
  else if (key === 'ArrowLeft') displayLabel = '◀';
  else if (key === 'ArrowRight') displayLabel = '▶';

  controlBindings[mappingState.player][mappingState.action] = {
    type: 'keyboard',
    key: key,
    label: displayLabel
  };

  saveControlBindings();
  completeBinding();
}

function bindGamepadButton(padIndex, subType, index, direction = '') {
  let displayLabel = `J${padIndex + 1}-`;
  if (subType === 'button') {
    displayLabel += `B${index}`;
  } else if (subType === 'axis') {
    displayLabel += `A${index}${direction === 'positive' ? '+' : '-'}`;
  }

  controlBindings[mappingState.player][mappingState.action] = {
    type: 'gamepad',
    padIndex: padIndex,
    subType: subType,
    index: index,
    direction: direction,
    label: displayLabel
  };

  saveControlBindings();
  completeBinding();
}

function completeBinding() {
  mappingState.active = false;
  mappingState.player = null;
  mappingState.action = null;
  $('binding-overlay').classList.add('hidden');
}

function resetToDefaultControls() {
  controlBindings = JSON.parse(JSON.stringify(DEFAULT_BINDINGS));
  saveControlBindings();
}

function pollGamepadInputs() {
  if (!mappingState.active && (!started || isGameOver)) return;

  const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
  
  if (mappingState.active) {
    for (let i = 0; i < gamepads.length; i++) {
      const gp = gamepads[i];
      if (!gp) continue;

      for (let b = 0; b < gp.buttons.length; b++) {
        if (gp.buttons[b] && gp.buttons[b].pressed) {
          bindGamepadButton(i, 'button', b);
          return;
        }
      }

      for (let a = 0; a < gp.axes.length; a++) {
        const val = gp.axes[a];
        if (val > 0.6) {
          bindGamepadButton(i, 'axis', a, 'positive');
          return;
        }
        if (val < -0.6) {
          bindGamepadButton(i, 'axis', a, 'negative');
          return;
        }
      }
    }
    return;
  }

  ['p1', 'p2'].forEach(p => {
    ['up', 'down', 'left', 'right'].forEach(act => {
      const isPressed = isActionPressed(p, act);
      const wasPressed = prevGamepadState[p][act];

      prevGamepadState[p][act] = isPressed;

      if (isPressed && !wasPressed) {
        // จำกัดการสลับเลนตรงนี้เฉพาะจอยเกม (Gamepad) เพื่อป้องกันการทริกเกอร์ซ้ำซ้อนกับคีย์บอร์ดใน keydown
        const bind = controlBindings[p][act];
        if (bind && bind.type === 'gamepad') {
          if (mode === 'local_2p') {
            if (p === 'p1') {
              if (act === 'up') {
                const dir = (p1ConfusedTime > 0) ? 1 : -1;
                targetP1Lane = Math.max(0, Math.min(3, targetP1Lane + dir));
              } else if (act === 'down') {
                const dir = (p1ConfusedTime > 0) ? -1 : 1;
                targetP1Lane = Math.max(0, Math.min(3, targetP1Lane + dir));
              }
            } else {
              if (act === 'up') {
                const dir = (p2ConfusedTime > 0) ? 1 : -1;
                targetP2Lane = Math.max(0, Math.min(3, targetP2Lane + dir));
              } else if (act === 'down') {
                const dir = (p2ConfusedTime > 0) ? -1 : 1;
                targetP2Lane = Math.max(0, Math.min(3, targetP2Lane + dir));
              }
            }
          } else {
            if (act === 'up') {
              const dir = (p1ConfusedTime > 0) ? 1 : -1;
              targetPlayerLane = Math.max(0, Math.min(3, targetPlayerLane + dir));
            } else if (act === 'down') {
              const dir = (p1ConfusedTime > 0) ? -1 : 1;
              targetPlayerLane = Math.max(0, Math.min(3, targetPlayerLane + dir));
            }
          }
        }
      }
    });
  });
}

/* ── อินพุตการควบคุม ── */
window.addEventListener('keydown', e => {
  keysPressed[e.key] = true;
  keysPressed[e.key.toLowerCase()] = true;

  // ป้องกันการทริกเกอร์ซ้ำเมื่อกดปุ่มค้างไว้ (Key Repeat) เพื่อให้ขยับทีละ 1 เลนเท่านั้นต่อการกด
  if (e.repeat) return;

  if (mappingState.active) {
    e.preventDefault();
    bindKeyboardKey(e.key);
    return;
  }

  if (!started || isGameOver) return;

  if (e.key === ' ' || e.code === 'Space') {
    e.preventDefault();
    p1JumpBuffer = CFG.JUMP_BUFFER_SEC || 0.1;
    return;
  }
  
  if (mode === 'local_2p') {
    if (isKeyBoundTo(e.key, 'p1', 'up')) {
      const dir = (p1ConfusedTime > 0) ? 1 : -1;
      targetP1Lane = Math.max(0, Math.min(3, targetP1Lane + dir));
    }
    if (isKeyBoundTo(e.key, 'p1', 'down')) {
      const dir = (p1ConfusedTime > 0) ? -1 : 1;
      targetP1Lane = Math.max(0, Math.min(3, targetP1Lane + dir));
    }
    if (isKeyBoundTo(e.key, 'p2', 'up')) {
      const dir = (p2ConfusedTime > 0) ? 1 : -1;
      targetP2Lane = Math.max(0, Math.min(3, targetP2Lane + dir));
    }
    if (isKeyBoundTo(e.key, 'p2', 'down')) {
      const dir = (p2ConfusedTime > 0) ? -1 : 1;
      targetP2Lane = Math.max(0, Math.min(3, targetP2Lane + dir));
    }
  } else {
    if (isKeyBoundTo(e.key, 'p1', 'up') || isKeyBoundTo(e.key, 'p2', 'up')) {
      const dir = (p1ConfusedTime > 0) ? 1 : -1;
      targetPlayerLane = Math.max(0, Math.min(3, targetPlayerLane + dir));
    }
    if (isKeyBoundTo(e.key, 'p1', 'down') || isKeyBoundTo(e.key, 'p2', 'down')) {
      const dir = (p1ConfusedTime > 0) ? -1 : 1;
      targetPlayerLane = Math.max(0, Math.min(3, targetPlayerLane + dir));
    }
  }
});

window.addEventListener('keyup', e => {
  keysPressed[e.key.toLowerCase()] = false;
  keysPressed[e.key] = false;
});

// สัมผัสหน้าจอมือถือ (การควบคุมแบบสัมผัสสัมพัทธ์ Tap-to-Move)
function handleTouchInput(e) {
  if (!started || isGameOver || gamePaused) return;
  
  // 1. คำนวณความเร็วเคลื่อนที่แนวนอน (แกน X) จากทุกนิ้วที่สัมผัสค้างอยู่
  touchMoveDirX = 0;
  p1TouchMoveDirX = 0;
  p2TouchMoveDirX = 0;

  for (let i = 0; i < e.touches.length; i++) {
    const touch = e.touches[i];
    const tx = touch.clientX;

    if (mode === 'local_2p') {
      if (tx < cw / 2) {
        if (tx > p1X + 25) p1TouchMoveDirX = 1;
        else if (tx < p1X - 25) p1TouchMoveDirX = -1;
      } else {
        if (tx > p2X + 25) p2TouchMoveDirX = 1;
        else if (tx < p2X - 25) p2TouchMoveDirX = -1;
      }
    } else {
      if (tx > playerX + 35) touchMoveDirX = 1;
      else if (tx < playerX - 35) touchMoveDirX = -1;
    }
  }

  // 2. การเปลี่ยนเลนในแนวตั้ง
  if (mode === 'local_2p') {
    // ในโหมด 2 คน: ให้ขยับทีละ 1 ช่องเฉพาะเมื่อเริ่มจิ้มสัมผัสพิกัดใหม่ (touchstart) 
    // โดยใช้ e.changedTouches เพื่อป้องกันบั๊กการกดครั้งเดียวจั้มข้ามช่องเมื่อมีนิ้วของอีกผู้เล่นสัมผัสค้างอยู่
    if (e.type === 'touchstart' && e.changedTouches) {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        const tx = touch.clientX;
        const ty = touch.clientY;

        if (tx < cw / 2) {
          // P1 ขยับเลน
          if (ty < ch / 2) {
            const dir = (p1ConfusedTime > 0) ? 1 : -1;
            targetP1Lane = Math.max(0, Math.min(3, targetP1Lane + dir));
          } else {
            const dir = (p1ConfusedTime > 0) ? -1 : 1;
            targetP1Lane = Math.max(0, Math.min(3, targetP1Lane + dir));
          }
        } else {
          // P2 ขยับเลน
          if (ty < ch / 2) {
            const dir = (p2ConfusedTime > 0) ? 1 : -1;
            targetP2Lane = Math.max(0, Math.min(3, targetP2Lane + dir));
          } else {
            const dir = (p2ConfusedTime > 0) ? -1 : 1;
            targetP2Lane = Math.max(0, Math.min(3, targetP2Lane + dir));
          }
        }
      }
    }
  } else {
    // ในโหมดคนเดียว: ขยับเลนขึ้น/ลงทีละ 1 ช่องสัมพัทธ์เมื่อเริ่มจิ้มสัมผัสพิกัดใหม่ (touchstart) ห้ามข้ามเลนทางลัด
    if (e.type === 'touchstart' && e.changedTouches) {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        const ty = touch.clientY;
        
        if (ty < ch / 2) {
          const dir = (p1ConfusedTime > 0) ? 1 : -1;
          targetPlayerLane = Math.max(0, Math.min(3, targetPlayerLane + dir));
        } else {
          const dir = (p1ConfusedTime > 0) ? -1 : 1;
          targetPlayerLane = Math.max(0, Math.min(3, targetPlayerLane + dir));
        }
      }
    }
  }
}

window.addEventListener('touchstart', e => {
  // ป้องกันเฉพาะเมื่อเกมกำลังรันอยู่เพื่อไม่ให้รบกวนหน้าเว็บหลัก
  if (started && !isGameOver) {
    e.preventDefault();
    handleTouchInput(e);
  }
}, { passive: false });

window.addEventListener('touchmove', e => {
  if (started && !isGameOver) {
    e.preventDefault();
    handleTouchInput(e);
  }
}, { passive: false });

window.addEventListener('touchend', e => {
  if (started && !isGameOver) {
    e.preventDefault();
    handleTouchInput(e);
  }
}, { passive: false });

/* ── แอนิเมชันวาดรูป ── */

function drawRunner(ctx, x, y, frame, slot, giant, invincible, slow, confused, shield, ghost = false) {
  const local = mode === 'local_2p';
  const lane = local ? (slot === 1 ? targetP1Lane : targetP2Lane) : targetPlayerLane;
  const streak = local ? (slot === 1 ? p1Combo : p2Combo) : combo;
  const baseLaneY = ch * (.4 + lane / 6.5);
  const hopOff = (!ghost && slot === 1 && !local) ? p1HopY : 0;
  const jumping = (!ghost && slot === 1 && !local) ? !p1Grounded : Math.abs(y - baseLaneY) > 3;
  if (!ghost) {
    if (airborne[slot] && !jumping) {
      sdkSfx('land');
      const sp = slot === 1 ? p1Spring : p2Spring;
      if (sp) sp.trigger(1.24, 0.78);
      if (particlePool) particlePool.spawn(x, y - 2, { count: 6, shape: 'dust', color: '#e2e8f0' });
    }
    airborne[slot] = jumping;
  }
  const sp = ghost ? null : (slot === 1 ? p1Spring : p2Spring);
  const squash = sp ? sp.update(currentEffDt) : null;
  const sheet = slot === 2 ? (charSheets.secondary || charSheets.primary) : charSheets.primary;
  RunnerArt.hero(ctx, x, y - hopOff, frame, slot, giant, invincible, slow, confused, shield, ghost, streak, jumping, squash, sheet, p1AnimTime);
}

// อัปเดตแรงลมและอนุภาคสายลม
function updateWind(timeScale) {
  if (!started || isGameOver) return;

  // 1. อัปเดตระบบแรงลมเปลี่ยนทุก 10 วินาที
  windTimer -= timeScale;
  if (windTimer <= 0) {
    windTimer = 600;
    const forces = [-1, 0, 1];
    const prevForce = windForce;
    let nextForce;
    do {
      nextForce = forces[Math.floor(Math.random() * forces.length)];
    } while (nextForce === prevForce && forces.length > 1);
    
    windForce = nextForce;
    if (windForce) RunnerAudio.play('wind');

    // แจ้งเตือนทางตัวอักษรลอย
    let msg = '';
    let color = '#ffffff';
    if (windForce === 0) {
      msg = '💨 ลมสงบลงแล้ว';
      color = '#e2e8f0';
    } else if (windForce === 1) {
      msg = '💨 ลมพัดแรงไปทางขวา (วิ่งเร็วขึ้น!)';
      color = '#38bdf8';
    } else if (windForce === -1) {
      msg = '💨 ลมพัดแรงไปทางซ้าย (วิ่งเร็วขึ้น!)';
      color = '#f87171';
    }

    addFloatingText(cw * 0.5, ch * 0.4, msg, color);
  }

  // 2. สปอนอนุภาคสายลม
  if (windForce !== 0 && Math.random() < 0.15 && windParticles.length < 30) {
    const pY = ch * 0.35 + Math.random() * (ch * 0.55);
    const pLength = 40 + Math.random() * 40;
    const pAlpha = 0.08 + Math.random() * 0.15; // จางๆ สบายตา
    const pVx = windForce * (6 + Math.random() * 4);
    const pX = windForce === 1 ? -pLength : cw;
    windParticles.push({
      x: pX,
      y: pY,
      vx: pVx,
      length: pLength,
      alpha: pAlpha
    });
  }

  // 3. อัปเดตตำแหน่งอนุภาค
  for (let i = windParticles.length - 1; i >= 0; i--) {
    const p = windParticles[i];
    p.x += p.vx;
    if ((p.vx > 0 && p.x > cw + 50) || (p.vx < 0 && p.x < -p.length - 50)) {
      windParticles.splice(i, 1);
    }
  }
}

// วาดสายลมจางๆ บนฉากหลัง
function drawWindParticles(ctx) {
  ctx.save();
  ctx.lineWidth = 1.5;
  for (let i = 0; i < windParticles.length; i++) {
    const p = windParticles[i];
    ctx.strokeStyle = `rgba(255, 255, 255, ${p.alpha})`;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.length * (p.vx > 0 ? 1 : -1), p.y);
    ctx.stroke();
  }
  ctx.restore();
}

// วาดแผงแสดงแรงลมที่ด้านบนของจอ
function drawWindIndicator(ctx) {
  if (!started || isGameOver) return;

  ctx.save();
  
  const w = 180;
  const h = 34;
  const x = cw * 0.5 - w * 0.5;
  const y = Math.min(ch * .165, 100);
  
  // Glassmorphic dark container
  ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 17);
  ctx.fill();
  ctx.stroke();

  // Draw Text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  const cycle = Math.floor(Date.now() / 250) % 3;
  let text = '';
  let textColor = '#ffffff';

  if (windForce === 0) {
    text = '💨 ลมสงบ';
    textColor = '#cbd5e1';
  } else if (windForce === 1) {
    const arrows = cycle === 0 ? '  ' : cycle === 1 ? '▶ ' : '▶▶';
    text = `💨 ${arrows}`;
    textColor = '#38bdf8';
  } else if (windForce === -1) {
    const arrows = cycle === 0 ? '  ' : cycle === 1 ? ' ◀' : '◀◀';
    text = `${arrows} 💨`;
    textColor = '#f87171';
  }

  ctx.shadowColor = textColor;
  ctx.shadowBlur = 4;
  ctx.fillStyle = textColor;
  ctx.font = 'bold 15px Fredoka One, Sarabun, sans-serif';
  ctx.fillText(text, cw * 0.5, y + h * 0.5);

  ctx.restore();
}


// วาดไอคอนตกใจแจ้งเตือนมอนสเตอร์กำลังมาสวนเลน
function drawWarningIcon(ctx, x, y, spawnSide, ticks) {
  ctx.save();
  ctx.translate(x, y - 10); // จัดให้อยู่กลางเลนแนวตั้ง

  // ความโปร่งใสกระพริบตาม ticks
  const alpha = 0.4 + Math.sin(ticks * 0.25) * 0.4;
  ctx.globalAlpha = alpha;

  // วาดวงกลมแจ้งเตือนสีแดงขอบดำ
  ctx.fillStyle = '#ff3333';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // วาดเครื่องหมายตกใจตรงกลาง
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Fredoka One, Sarabun';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 0);

  // วาดลูกศรชี้บอกทิศทางกระพริบเข้าหาจอ
  ctx.fillStyle = '#ffffff';
  if (spawnSide === 'right') {
    // วิ่งมาจากขวา -> ลูกศรชี้ซ้าย ◀
    ctx.fillText('◀', -30 + Math.sin(ticks * 0.3) * 5, 0);
  } else {
    // วิ่งมาจากซ้าย -> ลูกศรชี้ขวา ▶
    ctx.fillText('▶', 30 - Math.sin(ticks * 0.3) * 5, 0);
  }

  ctx.restore();
}

// วาดมอนสเตอร์ กุมบ้า กระดองเต่า เต่าหนาม
function drawMonster(ctx, x, y, type, frame) {
  ctx.save();
  let yOffset = 0;
  if (type === 'goomba') yOffset = -24;
  else if (type === 'koopa') yOffset = -22;
  else if (type === 'spiny') yOffset = -20;
  ctx.translate(x, y + yOffset);

  if (type === 'goomba') {
    // ขาเดินสลับ
    const legSwing = Math.sin(frame * 0.2) * 5;
    ctx.fillStyle = '#000000';
    ctx.fillRect(-12 + legSwing, 10, 8, 8);
    ctx.fillRect(4 - legSwing, 10, 8, 8);

    // หัวเห็ดสีน้ำตาลส้มขอบดำ
    ctx.fillStyle = '#a0522d';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, 10);
    ctx.quadraticCurveTo(-24, -18, 0, -18);
    ctx.quadraticCurveTo(24, -18, 20, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // ลำตัวด้านล่าง
    ctx.fillStyle = '#f5deb3';
    ctx.fillRect(-10, 4, 20, 8);
    ctx.strokeRect(-10, 4, 20, 8);

    // คิ้วโกรธตาเอียง
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.lineTo(0, -3);
    ctx.lineTo(12, -8);
    ctx.stroke();

    // ตา
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-6, -1, 3.5, 0, Math.PI * 2);
    ctx.arc(6, -1, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(-6, -1, 1.5, 0, Math.PI * 2);
    ctx.arc(6, -1, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } 
  else if (type === 'koopa') {
    // กระดองเต่าสีเขียวขอบดำหมุนๆ
    ctx.rotate(frame * 0.15);
    ctx.fillStyle = '#2ecc71';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // ลายกระดองด้านใน
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 / 6) * i;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * 16, Math.sin(angle) * 16);
      ctx.stroke();
    }
  } 
  else if (type === 'spiny') {
    // ตัวเต่าหนามสีแดง
    ctx.fillStyle = '#f1c40f';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.fillRect(-15, 6, 30, 8);
    ctx.strokeRect(-15, 6, 30, 8);

    // กระดองแดง
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath();
    ctx.arc(0, 6, 16, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // หนามแหลมชี้ขึ้น
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 2;
    const spikeAngles = [-Math.PI * 0.8, -Math.PI * 0.6, -Math.PI * 0.5, -Math.PI * 0.4, -Math.PI * 0.2];
    spikeAngles.forEach(ang => {
      ctx.beginPath();
      const sx = Math.cos(ang) * 16;
      const sy = Math.sin(ang) * 16 + 6;
      ctx.moveTo(sx, sy);
      ctx.lineTo(Math.cos(ang) * 26, Math.sin(ang) * 26 + 6);
      ctx.lineTo(Math.cos(ang + 0.1) * 16, Math.sin(ang + 0.1) * 16 + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  ctx.restore();
}

// วาดไอเทมประเภทต่างๆ
function drawItem(ctx, x, y, type, frame) {
  // ไอเทมใหม่ (double/magnet/bomb/oneup): กรอบกลมเรืองแสง + สัญลักษณ์ อ่านง่าย
  const NEW_EMOJI = { magnet: '🧲', bomb: '💣', oneup: '🍀' };
  if (type === 'double' || NEW_EMOJI[type]) {
    ctx.save();
    const pulse = Math.sin(frame * 0.15) * 3;
    ctx.translate(x, y - 26);
    const col = type === 'bomb' ? '#34495e' : type === 'oneup' ? '#27ae60' : type === 'magnet' ? '#c0392b' : '#e67e22';
    ctx.shadowColor = col; ctx.shadowBlur = 8 + pulse;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#000000'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (type === 'double') { ctx.font = 'bold 17px Fredoka One, sans-serif'; ctx.fillStyle = '#e67e22'; ctx.fillText('×2', 0, 1); }
    else { ctx.font = '20px sans-serif'; ctx.fillText(NEW_EMOJI[type], 0, 1); }
    ctx.restore();
    return;
  }
  ctx.save();
  let yOffset = 0;
  if (type === 'mushroom') yOffset = -22;
  else if (type === 'star') yOffset = -38;
  else if (type === 'shield') yOffset = -28;
  else if (type === 'poison') yOffset = -22;
  else if (type === 'lightning') yOffset = -30;
  else if (type === 'egg') yOffset = -22;
  else if (type === 'heart') yOffset = -30;
  ctx.translate(x, y + yOffset);

  if (type === 'mushroom') {
    // ก้านเห็ดขาวครีม
    ctx.fillStyle = '#f5deb3';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.fillRect(-8, 2, 16, 14);
    ctx.strokeRect(-8, 2, 16, 14);
    ctx.fillStyle = '#000000';
    ctx.fillRect(-3, 6, 2, 4);
    ctx.fillRect(1, 6, 2, 4);

    // หมวกแดงขอบดำ
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath();
    ctx.arc(0, 2, 17, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // จุดสีขาวลายเห็ด
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-8, -4, 4.5, 0, Math.PI * 2);
    ctx.arc(8, -4, 4.5, 0, Math.PI * 2);
    ctx.arc(0, -10, 5, 0, Math.PI * 2);
    ctx.fill();
  } 
  else if (type === 'star') {
    const pulse = Math.sin(frame * 0.15) * 5;
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 10 + pulse;
    
    ctx.fillStyle = '#f1c40f';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = (Math.PI * 2 / 5) * i - Math.PI / 2;
      ctx.lineTo(Math.cos(angle) * 16, Math.sin(angle) * 16);
      const innerAngle = angle + Math.PI / 5;
      ctx.lineTo(Math.cos(innerAngle) * 7, Math.sin(innerAngle) * 7);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#000000';
    ctx.fillRect(-3, -3, 2, 6);
    ctx.fillRect(1, -3, 2, 6);
  } 
  else if (type === 'poison') {
    ctx.fillStyle = '#4b0082';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.fillRect(-8, 2, 16, 14);
    ctx.strokeRect(-8, 2, 16, 14);
    
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(-4, 6, 2, 3);
    ctx.fillRect(2, 6, 2, 3);

    ctx.fillStyle = '#9400d3';
    ctx.beginPath();
    ctx.arc(0, 2, 17, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2c003e';
    ctx.beginPath();
    ctx.arc(-8, -4, 4.5, 0, Math.PI * 2);
    ctx.arc(8, -4, 4.5, 0, Math.PI * 2);
    ctx.arc(0, -10, 5, 0, Math.PI * 2);
    ctx.fill();
  } 
  else if (type === 'lightning') {
    ctx.fillStyle = '#f1c40f';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(8, -4);
    ctx.lineTo(2, -4);
    ctx.lineTo(10, 18);
    ctx.lineTo(-4, 2);
    ctx.lineTo(2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } 
  else if (type === 'egg') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2ecc71';
    ctx.beginPath();
    ctx.arc(-5, -4, 3, 0, Math.PI * 2);
    ctx.arc(5, 5, 3.5, 0, Math.PI * 2);
    ctx.arc(2, -8, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } 
  else if (type === 'shield') {
    const pulse = Math.sin(frame * 0.15) * 4;
    ctx.shadowColor = '#00d2ff';
    ctx.shadowBlur = 8 + pulse;
    ctx.fillStyle = '#00d2ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(14, -12);
    ctx.lineTo(12, 4);
    ctx.quadraticCurveTo(0, 16, 0, 18);
    ctx.quadraticCurveTo(0, 16, -12, 4);
    ctx.lineTo(-14, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(8, -8);
    ctx.lineTo(6, 2);
    ctx.quadraticCurveTo(0, 10, 0, 12);
    ctx.quadraticCurveTo(0, 10, -6, 2);
    ctx.lineTo(-8, -8);
    ctx.closePath();
    ctx.fill();
  }
  else if (type === 'heart') {
    ctx.fillStyle = '#e74c3c';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.bezierCurveTo(-6, -14, -16, -8, -16, 0);
    ctx.bezierCurveTo(-16, 8, -6, 12, 0, 18);
    ctx.bezierCurveTo(6, 12, 16, 8, 16, 0);
    ctx.bezierCurveTo(16, -8, 6, -14, 0, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// ฟังก์ชันเก็บไอเทมและประมวลผลบัฟ/ดีบัฟ
// ── ระบบหัวใจกลาง (ใช้ทั้งผจญภัย + แข่งเวลา · ไม่ใช้กับ 2P/ออนไลน์) ──
function heartsActive() { return mode === 'adventure' || mode === 'time'; }
function curDiff() { return (mode === 'adventure' || mode === 'time') ? diff : CFG.DIFF.easy; }  // กันความยากรั่วเข้า online/2P
function renderLives() {
  const el = $('life-container'); if (!el) return;
  let s = ''; for (let i = 0; i < maxLives; i++) s += (i < lives) ? '❤️' : '🖤';
  el.innerText = s;
}
function gainLife(n) {
  if (!heartsActive()) return;
  lives = Math.min(maxLives, lives + (n || 1)); renderLives();
}
function loseLife(n) {
  if (!heartsActive()) return;
  lives = Math.max(0, lives - (n || 1)); renderLives();
  if (lives <= 0) endGame();
}

function collectItem(playerIndex, type, x, y) {
  RunnerAudio.play(type === 'shield' ? 'shield_collect' : type);
  if (playerIndex === 1) {
    if (type === 'mushroom') {
      p1IsGiant = true;
      addFloatingText(x, y, '🍄 ขยายร่าง!', '#2ecc71');
    } else if (type === 'star') {
      p1InvincibleTime = CFG.BUFF_INVINCIBLE_DURATION * 60;
      addFloatingText(x, y, '⭐ ร่างอมตะ!', '#FFD700');
    } else if (type === 'shield') {
      p1HasShield = true;
      addFloatingText(x, y, '🛡️ โล่ป้องกัน!', '#00d2ff');
    } else if (type === 'poison') {
      p1ConfusedTime = CFG.DEBUFF_CONFUSED_DURATION * 60;
      p1Combo = 0;
      addFloatingText(x, y, '🌀 ปุ่มสลับข้าง!', '#ff4757');
      p1RedFlash = 0.35;
    } else if (type === 'lightning') {
      p1SlowTime = CFG.DEBUFF_SLOW_DURATION * 60;
      p1Combo = 0;
      addFloatingText(x, y, '⚡ เชื่องช้า!', '#9b5de5');
      p1RedFlash = 0.35;
    } else if (type === 'egg') {
      if (mode === 'local_2p') p1Score += 15; else {
        score += 15;
        $('score-value').innerText = score;
      }
      addFloatingText(x, y, '+15 แต้ม!', '#FFD700');
      spawnCoins(x, y);
    } else if (type === 'heart') {
      if (heartsActive() && lives < maxLives) {
        gainLife(1);
        addFloatingText(x, y, '❤️ +1 ชีวิต!', '#ff4757');
      } else {
        if (mode === 'local_2p') p1Score += 10; else { score += 10; $('score-value').innerText = score; }
        addFloatingText(x, y, '+10 แต้ม!', '#FFD700');
      }
    } else if (type === 'double') {
      p1DoubleTime = CFG.BUFF_DOUBLE_DURATION * 60;
      addFloatingText(x, y, '✖️2 คะแนนคูณสอง!', '#e67e22');
    } else if (type === 'magnet') {
      p1MagnetTime = CFG.BUFF_MAGNET_DURATION * 60;
      addFloatingText(x, y, '🧲 แม่เหล็กดูดของ!', '#c0392b');
    } else if (type === 'bomb') {
      const cleared = activeMonsters.length;
      activeMonsters = [];
      if (cleared > 0) { score += cleared * 5; $('score-value').innerText = score; }
      addFloatingText(x, y, `💣 เคลียร์มอนสเตอร์ ${cleared} ตัว!`, '#34495e');
      redFlashAlpha = 0.25;
    } else if (type === 'oneup') {
      if (heartsActive()) { gainLife(1); addFloatingText(x, y, '🍀 1-UP! +หัวใจ', '#27ae60'); }
      else { score += 20; $('score-value').innerText = score; addFloatingText(x, y, '🍀 +20 แต้ม!', '#27ae60'); }
    }
  } else {
    if (type === 'mushroom') {
      p2IsGiant = true;
      addFloatingText(x, y, '🍄 P2 ขยายร่าง!', '#2ecc71');
    } else if (type === 'star') {
      p2InvincibleTime = CFG.BUFF_INVINCIBLE_DURATION * 60;
      addFloatingText(x, y, '⭐ P2 อมตะ!', '#FFD700');
    } else if (type === 'shield') {
      p2HasShield = true;
      addFloatingText(x, y, '🛡️ P2 โล่ป้องกัน!', '#00d2ff');
    } else if (type === 'poison') {
      p2ConfusedTime = CFG.DEBUFF_CONFUSED_DURATION * 60;
      p2Combo = 0;
      addFloatingText(x, y, '🌀 P2 ปุ่มสลับข้าง!', '#ff4757');
      p2RedFlash = 0.35;
    } else if (type === 'lightning') {
      p2SlowTime = CFG.DEBUFF_SLOW_DURATION * 60;
      p2Combo = 0;
      addFloatingText(x, y, '⚡ P2 เชื่องช้า!', '#9b5de5');
      p2RedFlash = 0.35;
    } else if (type === 'egg') {
      p2Score += 15;
      addFloatingText(x, y, '+15 P2!', '#FFD700');
      spawnCoins(x, y);
    } else if (type === 'heart') {
      p2Score += 10;
      addFloatingText(x, y, '+10 P2!', '#FFD700');
    } else if (type === 'double') {
      p2Score += 20;
      addFloatingText(x, y, '✖️2 +20 P2!', '#e67e22');
    } else if (type === 'magnet') {
      p2Score += 10;
      addFloatingText(x, y, '🧲 +10 P2!', '#c0392b');
    } else if (type === 'bomb') {
      const cleared = activeMonsters.length;
      activeMonsters = [];
      if (cleared > 0) p2Score += cleared * 5;
      addFloatingText(x, y, `💣 P2 เคลียร์ ${cleared}!`, '#34495e');
    } else if (type === 'oneup') {
      p2Score += 20;
      addFloatingText(x, y, '🍀 +20 P2!', '#27ae60');
    }
  }
}

// ฟังก์ชันชนมอนสเตอร์
function hitMonster(playerIndex, type, x, y) {
  const isInvincible = playerIndex === 2 ? (p2InvincibleTime > 0) : (p1InvincibleTime > 0);
  const isGiant = playerIndex === 2 ? p2IsGiant : p1IsGiant;
  const hasShield = playerIndex === 2 ? p2HasShield : p1HasShield;

  if (isInvincible) {
    // อมตะ: วิ่งชนมอนสเตอร์ปลิว
    KAMPAI.sound.correct();
    spawnCoins(x, y);
    if (mode === 'local_2p') {
      if (playerIndex === 1) p1Score += 20; else p2Score += 20;
    } else {
      score += 20;
      $('score-value').innerText = score;
    }
    addFloatingText(x, y, '💥 +20 ชนปลิว!', '#FFD700');
  } else if (isGiant) {
    // ตัวโต: บังตัวเสียหายแทนเกราะ
    if (playerIndex === 1) p1IsGiant = false; else p2IsGiant = false;
    addFloatingText(x, y, '💥 หดตัว!', '#ff4757');
    RunnerAudio.play('hit');
    if (playerIndex === 1) p1RedFlash = 0.45; else p2RedFlash = 0.45;
  } else if (hasShield) {
    // โล่ป้องกัน: ดูดซับความเสียหายแล้วแตกออก
    if (playerIndex === 1) p1HasShield = false; else p2HasShield = false;
    addFloatingText(x, y, '🛡️ เกราะแตก!', '#00d2ff');
    RunnerAudio.play('shield_break');
    if (playerIndex === 1) p1RedFlash = 0.35; else p2RedFlash = 0.35;
  } else {
    // โดนชนจังๆ
    KAMPAI.sound.wrong();
    if (playerIndex === 1) p1RedFlash = 0.55; else p2RedFlash = 0.55;
    
    if (mode === 'local_2p') {
      if (playerIndex === 1) {
        p1Combo = 0;
        p1Score = Math.max(0, p1Score - CFG.WRONG_PENALTY);
        addFloatingText(x, y, `💥 P1 -${CFG.WRONG_PENALTY}!`, '#ff4757');
      } else {
        p2Combo = 0;
        p2Score = Math.max(0, p2Score - CFG.WRONG_PENALTY);
        addFloatingText(x, y, `💥 P2 -${CFG.WRONG_PENALTY}!`, '#ff4757');
      }
    } else {
      combo = 0;
      $('combo-badge').classList.add('hidden');
      redFlashAlpha = 0.55;

      if (heartsActive()) {
        addFloatingText(x, y, '💥 เจ็บ!', '#ff4757');
        loseLife(1);
      } else {
        score = Math.max(0, score - CFG.WRONG_PENALTY);
        $('score-value').innerText = score;
        addFloatingText(x, y, `💥 -${CFG.WRONG_PENALTY}!`, '#ff4757');
      }
    }

    // สปีดลดลง (ขั้นบันได)
    if (mode === 'local_2p') {
      if (playerIndex === 1) {
        p1SpeedStep = Math.max(0, p1SpeedStep - 1);
        p1CorrectAnswersCount = p1SpeedStep * 5;
        p1BlockSpeed = Math.min(CFG.BLOCK_MAX_SPEED, CFG.BLOCK_START_SPEED + p1SpeedStep * 1.2);
        addFloatingText(x, y, '⚠️ P1 สปีดลดลง!', '#ff4757');
      } else {
        p2SpeedStep = Math.max(0, p2SpeedStep - 1);
        p2CorrectAnswersCount = p2SpeedStep * 5;
        p2BlockSpeed = Math.min(CFG.BLOCK_MAX_SPEED, CFG.BLOCK_START_SPEED + p2SpeedStep * 1.2);
        addFloatingText(x, y, '⚠️ P2 สปีดลดลง!', '#ff4757');
      }
    } else {
      p1SpeedStep = Math.max(0, p1SpeedStep - 1);
      p1CorrectAnswersCount = p1SpeedStep * 5;
      p1BlockSpeed = Math.min(CFG.BLOCK_MAX_SPEED, CFG.BLOCK_START_SPEED + p1SpeedStep * 1.2);
      addFloatingText(x, y, '⚠️ สปีดลดลง!', '#ff4757');
    }
  }
}

// ฟังก์ชันสุ่มเกิดมอนสเตอร์และไอเทม
function spawnMonstersAndItemsForQuestion(playerIndex, q) {
  const random = () => {
    if (onlineRng && typeof onlineRng.next === 'function') {
      return onlineRng.next();
    }
    return Math.random();
  };

  // Rule G: Max 1 active decision point on screen at once
  if (activeMonsters.length > 0 || activeItems.length > 0) return;

  // 1. สุ่มเกิดมอนสเตอร์ (ง่ายมาก = 0) — อิงเลนจริงจาก floatBlocks กันเกิดทับเลนคำตอบถูกบนจอแคบ
  if (random() < CFG.MONSTER_SPAWN_CHANCE * curDiff().monsterMul) {
    const wrongLanes = floatBlocks.filter(b => !b.isCorrect).map(b => b.lane);
    if (wrongLanes.length > 0) {
      const chosenLane = wrongLanes[Math.floor(random() * wrongLanes.length)];
      const mType = window.GAME_DATA.generateMonsterType(onlineRng);
      const spawnSide = random() < 0.5 ? 'right' : 'left';
      
      const monsterObj = {
        spawnSide: spawnSide,
        lane: chosenLane,
        type: mType,
        hitResolved: false,
        warningTicks: 90,
        x: spawnSide === 'right' ? cw + 100 : -100
      };
      
      activeMonsters.push(monsterObj);
      return; // อย่าเกิดไอเทมในรอบเดียวกับมอนสเตอร์
    }
  }

  // 2. สุ่มเกิดไอเทม
  if (random() < CFG.ITEM_SPAWN_CHANCE) {
    const itemLane = Math.floor(random() * 4);
    const iType = window.GAME_DATA.generateItemType(onlineRng);
    const itemObj = {
      x: cw + 300,
      lane: itemLane,
      type: iType,
      hitResolved: false,
      isPopped: false
    };

    activeItems.push(itemObj);
  }
}

// เอฟเฟกต์ยิงเหรียญกระจาย (Coins Burst)
function spawnCoins(x, y) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const target = $('score-container').getBoundingClientRect();
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI * i / 4;
    coinParticles.push({
      x, y, startX: x, startY: y,
      arcX: Math.cos(angle) * 90, arcY: Math.sin(angle) * 72 - 80,
      endX: target.left + target.width / 2, endY: target.top + target.height / 2,
      age: 0, duration: 32 + i * 2, life: 1,
    });
  }
}

// เอฟเฟกต์ตัวอักษรลอยขึ้น
function addFloatingText(x, y, text, color, playerIndex) {
  floatingTexts.push({
    x: x, y: y, text: text, color: color, vy: -2, alpha: 1.0, playerIndex: playerIndex,
    update: function() { this.y += this.vy; this.alpha -= 0.02; },
    draw: function(ctx) { ctx.globalAlpha = this.alpha; ctx.fillStyle = this.color; ctx.font = 'bold 24px Fredoka One'; ctx.fillText(this.text, this.x, this.y); ctx.globalAlpha = 1.0; }
  });
}

/* ── ลูปการประมวลผลฟิสิกส์ & เรนเดอร์ ── */

let lastTimestamp = 0;

// Give the answer priority over both rendering and collision for a passing obstacle.
function overlapsAnswer(entity) {
  const clearance = 38 + 42 * Math.max(.48, Math.min(1.85, ch / 720));
  return floatBlocks.some(b => b.lane === entity.lane && Math.abs(b.x - entity.x) < clearance);
}

function loop(timestamp) {
  if (isGameOver || !started) return;
  if (gamePaused) {
    lastTimestamp = timestamp;
    animationFrameId = requestAnimationFrame(loop);
    return;
  }

  const currentTs = timestamp || performance.now();
  if (!lastTimestamp) lastTimestamp = currentTs;
  let dt = (currentTs - lastTimestamp) / 1000;
  lastTimestamp = currentTs;

  if (dt > 0.05) dt = 0.05;
  if (dt < 0.001) dt = 0.0166;

  // Core v2 hit-stop & camera trauma sample
  const J = window.KampaiJuice;
  const juiceScale = (J && typeof J.getTimeScale === 'function') ? J.getTimeScale() : 1;
  const cam = (J && typeof J.sampleCamera === 'function') ? J.sampleCamera(dt) : { offsetX: 0, offsetY: 0, roll: 0 };
  const effDt = dt * Math.max(0.05, Math.min(1, juiceScale));
  currentEffDt = effDt;
  const timeScale = effDt * 60;
  p1AnimTime += effDt;

  // Coyote time (0.1s) + Jump buffering (0.1s) vertical hop
  if (mode !== 'local_2p') {
    if (p1Grounded) p1Coyote = CFG.COYOTE_TIME_SEC || 0.1;
    else p1Coyote = Math.max(0, p1Coyote - dt);
    if (p1JumpBuffer > 0) p1JumpBuffer = Math.max(0, p1JumpBuffer - dt);
    if (p1JumpBuffer > 0 && p1Coyote > 0) {
      p1HopVy = CFG.JUMP_VELOCITY || 470;
      p1Grounded = false;
      p1Coyote = 0;
      p1JumpBuffer = 0;
      if (p1Spring) p1Spring.trigger(0.82, 1.24);
      sdkSfx('jump');
    }
    if (!p1Grounded) {
      p1HopY += p1HopVy * effDt;
      p1HopVy -= (CFG.GRAVITY || 1450) * effDt;
      if (p1HopY <= 0) {
        p1HopY = 0;
        p1HopVy = 0;
        p1Grounded = true;
      }
    }
  }

  pollGamepadInputs();
  if (particlePool) particlePool.update(effDt);
  if (vs && typeof vs.opponents === 'function') syncRivalGhosts();

  // ตรวจสอบการเปลี่ยนเลนเพื่อเล่นเสียง SFX
  if (mode === 'local_2p') {
    if (targetP1Lane !== lastP1Lane) {
      sdkSfx('jump');
      if (p1Spring) p1Spring.trigger(0.86, 1.18);
      lastP1Lane = targetP1Lane;
    }
    if (targetP2Lane !== lastP2Lane) {
      sdkSfx('jump');
      if (p2Spring) p2Spring.trigger(0.86, 1.18);
      lastP2Lane = targetP2Lane;
    }
  } else {
    if (targetPlayerLane !== lastPlayerLane) {
      sdkSfx('jump');
      if (p1Spring) p1Spring.trigger(0.86, 1.18);
      lastPlayerLane = targetPlayerLane;
    }
  }

  if (p1InvincibleTime > 0) p1InvincibleTime = Math.max(0, p1InvincibleTime - timeScale);
  if (p1SlowTime > 0) p1SlowTime = Math.max(0, p1SlowTime - timeScale);
  if (p1ConfusedTime > 0) p1ConfusedTime = Math.max(0, p1ConfusedTime - timeScale);
  if (p1DoubleTime > 0) p1DoubleTime = Math.max(0, p1DoubleTime - timeScale);
  if (p1MagnetTime > 0) p1MagnetTime = Math.max(0, p1MagnetTime - timeScale);
  if (p2InvincibleTime > 0) p2InvincibleTime = Math.max(0, p2InvincibleTime - timeScale);
  if (p2SlowTime > 0) p2SlowTime = Math.max(0, p2SlowTime - timeScale);
  if (p2ConfusedTime > 0) p2ConfusedTime = Math.max(0, p2ConfusedTime - timeScale);
  if (p2DoubleTime > 0) p2DoubleTime = Math.max(0, p2DoubleTime - timeScale);
  if (p2MagnetTime > 0) p2MagnetTime = Math.max(0, p2MagnetTime - timeScale);

  updateWind(timeScale);

  // Child Cognitive Pacing: Ensure traversal time from spawn to player >= 5.5s (6.2s default)
  const distanceToPlayer = Math.max(300, (cw + 80) - playerX);
  const pacingSpeedLimit = distanceToPlayer / (CFG.READ_WINDOW_FRAMES || 372);

  let blockSpeed = p1BlockSpeed;
  if (mode === 'local_2p') {
    const maxSpeedStep = Math.max(p1SpeedStep, p2SpeedStep);
    blockSpeed = Math.min(CFG.BLOCK_MAX_SPEED, CFG.BLOCK_START_SPEED + maxSpeedStep * 0.3);
    blockSpeed += Math.min(1.0, Math.max(p1Combo, p2Combo) * 0.1);
  } else {
    blockSpeed = (p1SlowTime > 0) ? p1BlockSpeed * 0.65 : p1BlockSpeed;
    blockSpeed += Math.min(1.0, combo * 0.1);
    blockSpeed *= curDiff().speedMul;
  }
  blockSpeed = Math.min(blockSpeed * Math.max(1, cw / 1280), pacingSpeedLimit);

  const p1Speed = blockSpeed * timeScale;


  const forwardBaseSpeed = 6.5;
  const backwardBaseSpeed = 3.5;
  
  const p1ForwardSpeed = (((p1SlowTime > 0) ? forwardBaseSpeed * 0.65 : forwardBaseSpeed) + (windForce === 1 ? 2.0 : 0)) * timeScale;
  const p1BackwardSpeed = (((p1SlowTime > 0) ? backwardBaseSpeed * 0.65 : backwardBaseSpeed) + (windForce === -1 ? 1.5 : 0)) * timeScale;
  
  const p2ForwardSpeed = (((p2SlowTime > 0) ? forwardBaseSpeed * 0.65 : forwardBaseSpeed) + (windForce === 1 ? 2.0 : 0)) * timeScale;
  const p2BackwardSpeed = (((p2SlowTime > 0) ? backwardBaseSpeed * 0.65 : backwardBaseSpeed) + (windForce === -1 ? 1.5 : 0)) * timeScale;
  
  const singleForwardSpeed = (((p1SlowTime > 0) ? forwardBaseSpeed * 0.65 : forwardBaseSpeed) + (windForce === 1 ? 2.0 : 0)) * timeScale;
  const singleBackwardSpeed = (((p1SlowTime > 0) ? backwardBaseSpeed * 0.65 : backwardBaseSpeed) + (windForce === -1 ? 1.5 : 0)) * timeScale;

  if (mode === 'local_2p') {
    if (isActionPressed('p1', 'right') || p1TouchMoveDirX === 1) p1X += p1ForwardSpeed;
    if (isActionPressed('p1', 'left') || p1TouchMoveDirX === -1) p1X -= p1BackwardSpeed;
    p1X = Math.max(20, Math.min(cw - 20, p1X));

    if (isActionPressed('p2', 'right') || p2TouchMoveDirX === 1) p2X += p2ForwardSpeed;
    if (isActionPressed('p2', 'left') || p2TouchMoveDirX === -1) p2X -= p2BackwardSpeed;
    p2X = Math.max(20, Math.min(cw - 20, p2X));
  } else {
    if (isActionPressed('p1', 'right') || isActionPressed('p2', 'right') || touchMoveDirX === 1) playerX += singleForwardSpeed;
    if (isActionPressed('p1', 'left') || isActionPressed('p2', 'left') || touchMoveDirX === -1) playerX -= singleBackwardSpeed;
    playerX = Math.max(20, Math.min(cw - 20, playerX));
  }

  bgOffset += blockSpeed * timeScale;
  ctx.clearRect(0, 0, cw, ch);
  ctx.save();
  if (cam.offsetX || cam.offsetY || cam.roll) {
    ctx.translate(cw * 0.5 + cam.offsetX, ch * 0.5 + cam.offsetY);
    ctx.rotate(cam.roll);
    ctx.translate(-cw * 0.5, -ch * 0.5);
  }

  if (mode === 'local_2p') {
    // ══════════════════════════════════════════════════════════
    //  โหมด 2 คน (เล่นจอเดียวกัน แบบแย่งกัน)
    // ══════════════════════════════════════════════════════════
    RunnerArt.scene(ctx, cw, ch, bgOffset, level);
    drawWindParticles(ctx);

    const laneHeight = ch / 6.5;
    const getLanesY = (lane) => ch * 0.40 + lane * laneHeight;

    // คำนวณตำแหน่ง Y ของผู้เล่น 1 และ 2
    p1Y += (getLanesY(targetP1Lane) - p1Y) * Math.min(1, 0.25 * timeScale);
    p2Y += (getLanesY(targetP2Lane) - p2Y) * Math.min(1, 0.25 * timeScale);

    // บันทึกรอยเท้าผู้เล่นเพื่อทำเงาตามตัว
    p1Trail.push({ x: p1X, y: p1Y });
    if (p1Trail.length > 15) p1Trail.shift();
    p2Trail.push({ x: p2X, y: p2Y });
    if (p2Trail.length > 15) p2Trail.shift();

    // วาดเงาตามหลัง (Ghost Trails) P1
    if (p1Combo >= 5) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      if (p1Trail.length >= 6) {
        const pt = p1Trail[p1Trail.length - 6];
        drawRunner(ctx, pt.x, pt.y, bgOffset, 1, p1IsGiant, p1InvincibleTime, p1SlowTime, p1ConfusedTime, p1HasShield, true);
      }
      ctx.globalAlpha = 0.12;
      if (p1Trail.length >= 12) {
        const pt = p1Trail[p1Trail.length - 12];
        drawRunner(ctx, pt.x, pt.y, bgOffset, 1, p1IsGiant, p1InvincibleTime, p1SlowTime, p1ConfusedTime, p1HasShield, true);
      }
      ctx.restore();
    }

    // วาดเงาตามหลัง (Ghost Trails) P2
    if (p2Combo >= 5) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      if (p2Trail.length >= 6) {
        const pt = p2Trail[p2Trail.length - 6];
        drawRunner(ctx, pt.x, pt.y, bgOffset, 2, p2IsGiant, p2InvincibleTime, p2SlowTime, p2ConfusedTime, p2HasShield, true);
      }
      ctx.globalAlpha = 0.12;
      if (p2Trail.length >= 12) {
        const pt = p2Trail[p2Trail.length - 12];
        drawRunner(ctx, pt.x, pt.y, bgOffset, 2, p2IsGiant, p2InvincibleTime, p2SlowTime, p2ConfusedTime, p2HasShield, true);
      }
      ctx.restore();
    }

    // วาดผู้เล่น 1 (สีแดง)
    drawRunner(ctx, p1X, p1Y, bgOffset, 1, p1IsGiant, p1InvincibleTime, p1SlowTime, p1ConfusedTime, p1HasShield);
    // วาดผู้เล่น 2 (สีเขียว)
    drawRunner(ctx, p2X, p2Y, bgOffset, 2, p2IsGiant, p2InvincibleTime, p2SlowTime, p2ConfusedTime, p2HasShield);

    // วาดข้อความ Combo เหนือหัวผู้เล่นเมื่อได้ Combo >= 3
    if (p1Combo >= 3) {
      ctx.save();
      ctx.fillStyle = '#FF4136';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.font = 'bold 15px Fredoka One, Sarabun';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 4;
      const pulse = Math.sin(bgOffset * 0.2) * 3;
      ctx.fillText(`🔥 COMBO x${p1Combo}`, p1X, p1Y - (p1IsGiant ? 90 : 70) + pulse);
      ctx.strokeText(`🔥 COMBO x${p1Combo}`, p1X, p1Y - (p1IsGiant ? 90 : 70) + pulse);
      ctx.restore();
    }
    if (p2Combo >= 3) {
      ctx.save();
      ctx.fillStyle = '#2ecc70';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.font = 'bold 15px Fredoka One, Sarabun';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 4;
      const pulse = Math.sin(bgOffset * 0.2) * 3;
      ctx.fillText(`🔥 COMBO x${p2Combo}`, p2X, p2Y - (p2IsGiant ? 90 : 70) + pulse);
      ctx.strokeText(`🔥 COMBO x${p2Combo}`, p2X, p2Y - (p2IsGiant ? 90 : 70) + pulse);
      ctx.restore();
    }

    // วาดและประมวลผลกล่องคำถาม (ชอยส์คำตอบ)
    for (let i = floatBlocks.length - 1; i >= 0; i--) {
      const b = floatBlocks[i];
      b.x -= p1Speed;
      const by = getLanesY(b.lane);
      RunnerArt.block(ctx, b.x, by, b.value, b.isCorrect, b.isChosen, b.hitResolved);

      // ชนสำหรับ P1
      if (!b.hitResolved && b.x <= p1X + 25 && b.x >= p1X - 25) {
        if (p1Lane === b.lane) {
          b.hitResolved = true;
          b.isChosen = true;
          resolveHit(1, b.isCorrect, b.x, by);
        }
      }
      // ชนสำหรับ P2
      if (!b.hitResolved && b.x <= p2X + 25 && b.x >= p2X - 25) {
        if (p2Lane === b.lane) {
          b.hitResolved = true;
          b.isChosen = true;
          resolveHit(2, b.isCorrect, b.x, by);
        }
      }

      // ลบบล็อกเมื่อวิ่งเลยขอบจอซ้ายไปแล้วทีละกล่องอย่างอิสระ
      if (b.x < -50) {
        floatBlocks.splice(i, 1);
      }
    }

    // วาดและประมวลผลมอนสเตอร์
    for (let i = activeMonsters.length - 1; i >= 0; i--) {
      const m = activeMonsters[i];
      const my = getLanesY(m.lane);

      if (m.warningTicks > 0) {
        const before = m.warningTicks;
        m.warningTicks = Math.max(0, m.warningTicks - timeScale);
        m.x = m.spawnSide === 'right' ? cw + 100 : -100; // ล็อคให้อยู่ด้านนอกระหว่างแจ้งเตือน
        
        if (Math.ceil(before / 30) !== Math.ceil(m.warningTicks / 30)) {
          RunnerAudio.play('warning');
        }
        
        // วาดไอคอนแจ้งเตือนตรงขอบจอตามฝั่งที่มันจะวิ่งออกมา
        const wx = m.spawnSide === 'right' ? cw - 45 : 45;
        drawWarningIcon(ctx, wx, my, m.spawnSide, m.warningTicks);
      } else {
        // วิ่งสวนเลนเข้าหาผู้เล่น (ขวาไปซ้าย หรือ ซ้ายไปขวา)
        if (m.spawnSide === 'right') {
          m.x -= (blockSpeed + 4.5) * timeScale; // สปีดวิ่งเร็วสวนเลนมาทางซ้าย
        } else {
          m.x += 4.5 * timeScale; // วิ่งตามหลังมาเพื่อแซงขวากลับไปชน
        }
        
        if (overlapsAnswer(m)) continue;
        drawMonster(ctx, m.x, my, m.type, bgOffset);

        // ชนสำหรับ P1
        if (!m.hitResolved && m.x <= p1X + 28 && m.x >= p1X - 28) {
          if (p1Lane === m.lane) {
            m.hitResolved = true;
            hitMonster(1, m.type, m.x, my);
          }
        }
        // ชนสำหรับ P2
        if (!m.hitResolved && m.x <= p2X + 28 && m.x >= p2X - 28) {
          if (p2Lane === m.lane) {
            m.hitResolved = true;
            hitMonster(2, m.type, m.x, my);
          }
        }
      }

      // ลบมอนสเตอร์เมื่อหลุดหน้าจอตามทิศทางของมัน
      if (m.spawnSide === 'right' && m.x < -100) {
        activeMonsters.splice(i, 1);
      } else if (m.spawnSide === 'left' && m.x > cw + 100) {
        activeMonsters.splice(i, 1);
      }
    }

    // วาดและประมวลผลไอเทม
    for (let i = activeItems.length - 1; i >= 0; i--) {
      const it = activeItems[i];
      const itSpeed = it.isPopped ? p1Speed * 1.35 : p1Speed;
      it.x -= itSpeed;
      const ity = getLanesY(it.lane);
      if (overlapsAnswer(it)) continue;
      drawItem(ctx, it.x, ity, it.type, bgOffset);

      // ชนสำหรับ P1
      if (!it.hitResolved && it.x <= p1X + 28 && it.x >= p1X - 28) {
        if (p1Lane === it.lane) {
          it.hitResolved = true;
          collectItem(1, it.type, it.x, ity);
        }
      }
      // ชนสำหรับ P2
      if (!it.hitResolved && it.x <= p2X + 28 && it.x >= p2X - 28) {
        if (p2Lane === it.lane) {
          it.hitResolved = true;
          collectItem(2, it.type, it.x, ity);
        }
      }
      if (it.x < -50) activeItems.splice(i, 1);
    }

    // เกิดโจทย์ถัดไปเมื่อคำถามลอยเลยขอบจอซ้ายไปแล้วทั้งหมด
    if (started && !isGameOver && floatBlocks.length === 0) {
      generateNewQuestion(1);
    }

    const totals = 'P1  ' + p1Score + '   ·   P2  ' + p2Score;
    if ($('score-value').textContent !== totals) $('score-value').textContent = totals;

    // วาดเหรียญกระจาย
    for (let i = 0; i < coinParticles.length; i++) {
      const c = coinParticles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, c.life);
      ctx.fillStyle = '#FFD700';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFB300';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // วาดอักษรคะแนนลอย
    for (let i = 0; i < floatingTexts.length; i++) {
      const f = floatingTexts[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.alpha);
      ctx.fillStyle = f.color;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.font = 'bold 26px Fredoka One, Sarabun';
      ctx.textAlign = 'center';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    drawWindIndicator(ctx);

    // ซิงค์เลนปัจจุบัน
    p1Lane = targetP1Lane;
    p2Lane = targetP2Lane;

    // อัปเดตสถานะแฟลชแดงแบบไม่แสดงผลทางภาพ
    if (p1RedFlash > 0) p1RedFlash -= 0.04;
    if (p2RedFlash > 0) p2RedFlash -= 0.04;

  } else {
    // ══════════════════════════════════════════════════════════
    //  โหมด 1 คน หรือ โหมดออนไลน์ (เต็มจอเดี่ยว)
    // ══════════════════════════════════════════════════════════
    
    RunnerArt.scene(ctx, cw, ch, bgOffset, level);
    drawWindParticles(ctx);
    
    // คำนวณตำแหน่ง Y
    const laneHeight = ch / 6.5;
    const getLanesY = (lane) => ch * 0.40 + lane * laneHeight;
    playerY += (getLanesY(targetPlayerLane) - playerY) * Math.min(1, 0.25 * timeScale);

    // บันทึกรอยเท้าเพื่อทำเงาตามตัว
    playerTrail.push({ x: playerX, y: playerY });
    if (playerTrail.length > 15) playerTrail.shift();

    // วาดเงาตามหลัง (Ghost Trails)
    if (combo >= 5) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      if (playerTrail.length >= 6) {
        const pt = playerTrail[playerTrail.length - 6];
        drawRunner(ctx, pt.x, pt.y, bgOffset, 1, p1IsGiant, p1InvincibleTime, p1SlowTime, p1ConfusedTime, p1HasShield, true);
      }
      ctx.globalAlpha = 0.12;
      if (playerTrail.length >= 12) {
        const pt = playerTrail[playerTrail.length - 12];
        drawRunner(ctx, pt.x, pt.y, bgOffset, 1, p1IsGiant, p1InvincibleTime, p1SlowTime, p1ConfusedTime, p1HasShield, true);
      }
      ctx.restore();
    }

    // วาดผู้เล่น (P1) พร้อมบัฟ + เงาคู่แข่งออนไลน์ (KampaiNet interpolated)
    if (rivalList.length > 0) {
      const myProg = Math.max(0, Math.min(1, score / Math.max(100, rivalMaxScore)));
      rivalList.forEach((rv) => {
        const rx = Math.max(48, Math.min(cw - 60, playerX + (rv.progress - myProg) * Math.min(340, cw * 0.35)));
        const ry = getLanesY(rv.lane);
        ctx.save();
        ctx.globalAlpha = 0.45;
        drawRunner(ctx, rx, ry, bgOffset, 2, false, 0, 0, 0, false, true);
        ctx.globalAlpha = 0.9;
        ctx.font = 'bold 12px Sarabun, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(rx - 36, ry - 86, 72, 18);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillText(rv.name.slice(0, 8), rx, ry - 73);
        ctx.restore();
      });
    }
    drawRunner(ctx, playerX, playerY, bgOffset, 1, p1IsGiant, p1InvincibleTime, p1SlowTime, p1ConfusedTime, p1HasShield);


    // วาดบล็อกชอยส์คำตอบ
    for (let i = floatBlocks.length - 1; i >= 0; i--) {
      const b = floatBlocks[i];
      b.x -= p1Speed;
      const by = getLanesY(b.lane);
      RunnerArt.block(ctx, b.x, by, b.value, b.isCorrect, b.isChosen, b.hitResolved);

      // ชน — เฉพาะก้อนที่อยู่เลนเดียวกับผู้เล่น (ก้อนเลนอื่นลอยผ่านเป็นอิสระ ไม่จาง · ตอบได้หลายก้อนต่อคำถาม)
      if (!b.hitResolved && playerLane === b.lane && b.x <= playerX + 25 && b.x >= playerX - 25) {
        b.hitResolved = true;
        b.isChosen = true;
        resolveHit(1, b.isCorrect, b.x, by);
      }

      // ลบบล็อกเมื่อวิ่งเลยขอบจอซ้ายไปแล้วทีละกล่องอย่างอิสระ
      if (b.x < -50) {
        floatBlocks.splice(i, 1);
      }
    }

    // วาดและประมวลผลมอนสเตอร์ 1P
    for (let i = activeMonsters.length - 1; i >= 0; i--) {
      const m = activeMonsters[i];
      const my = getLanesY(m.lane);

      if (m.warningTicks > 0) {
        const before = m.warningTicks;
        m.warningTicks = Math.max(0, m.warningTicks - timeScale);
        m.x = m.spawnSide === 'right' ? cw + 100 : -100; // ล็อคให้อยู่ด้านนอกระหว่างแจ้งเตือน
        
        if (Math.ceil(before / 30) !== Math.ceil(m.warningTicks / 30)) {
          RunnerAudio.play('warning');
        }
        
        // วาดไอคอนแจ้งเตือนตรงขอบจอตามฝั่งที่มันจะวิ่งออกมา
        const wx = m.spawnSide === 'right' ? cw - 45 : 45;
        drawWarningIcon(ctx, wx, my, m.spawnSide, m.warningTicks);
      } else {
        // วิ่งสวนเลนเข้าหาผู้เล่น (ขวาไปซ้าย หรือ ซ้ายไปขวา)
        if (m.spawnSide === 'right') {
          m.x -= (p1Speed + 4.5 * timeScale); // สปีดวิ่งเร็วสวนเลนมาทางซ้าย
        } else {
          m.x += 4.5 * timeScale; // วิ่งตามหลังมาเพื่อแซงขวากลับไปชน
        }
        
        if (overlapsAnswer(m)) continue;
        drawMonster(ctx, m.x, my, m.type, bgOffset);

        if (!m.hitResolved && m.x <= playerX + 28 && m.x >= playerX - 28) {
          if (playerLane === m.lane) {
            m.hitResolved = true;
            if (p1HopY > 18) {
              sdkSfx('coin');
              addFloatingText(m.x, my - 36, 'DODGE!', '#38bdf8');
              if (window.KampaiJuice && typeof KampaiJuice.spawnFloatingText === 'function') {
                KampaiJuice.spawnFloatingText(m.x, my - 42, 'DODGE!', { color: '#38bdf8' });
              }
            } else {
              hitMonster(1, m.type, m.x, my);
            }
          }
        }
      }

      // ลบมอนสเตอร์เมื่อหลุดหน้าจอตามทิศทางของมัน
      if (m.spawnSide === 'right' && m.x < -100) {
        activeMonsters.splice(i, 1);
      } else if (m.spawnSide === 'left' && m.x > cw + 100) {
        activeMonsters.splice(i, 1);
      }
    }

    // วาดและประมวลผลไอเทม 1P
    for (let i = activeItems.length - 1; i >= 0; i--) {
      const it = activeItems[i];
      const itSpeed = it.isPopped ? p1Speed * 1.35 : p1Speed;
      it.x -= itSpeed;
      // 🧲 แม่เหล็ก: ดูดไอเทมเข้าเลนผู้เล่นเมื่อเข้าใกล้
      if (p1MagnetTime > 0 && it.x < playerX + 320 && it.x > playerX - 40) it.lane = playerLane;
      const ity = getLanesY(it.lane);
      if (overlapsAnswer(it)) continue;
      drawItem(ctx, it.x, ity, it.type, bgOffset);

      if (!it.hitResolved && it.x <= playerX + 28 && it.x >= playerX - 28) {
        if (playerLane === it.lane) {
          it.hitResolved = true;
          collectItem(1, it.type, it.x, ity);
        }
      }
      if (it.x < -50) activeItems.splice(i, 1);
    }

    // เกิดโจทย์ถัดไปเมื่อคำถามลอยเลยขอบจอซ้ายไปแล้วทั้งหมด
    if (started && !isGameOver && floatBlocks.length === 0) {
      generateNewQuestion(1);
    }

    playerLane = targetPlayerLane;

    // อัปเดตสถานะแฟลชแดงแบบไม่แสดงผลทางภาพ
    if (redFlashAlpha > 0) {
      redFlashAlpha -= 0.04;
    }

    // วาดเหรียญ 1P
    for (let i = 0; i < coinParticles.length; i++) {
      const c = coinParticles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, c.life);
      ctx.fillStyle = '#FFD700'; // เหรียญสีทอง
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFB300';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // วาดอักษรคะแนนลอย 1P
    for (let i = 0; i < floatingTexts.length; i++) {
      const f = floatingTexts[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.alpha);
      ctx.fillStyle = f.color;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.font = 'bold 26px Fredoka One, Sarabun';
      ctx.textAlign = 'center';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    drawWindIndicator(ctx);
  }

  // ── เอฟเฟกต์ร่วม (เหรียญกระจาย + อักษรลอย) ──
  
  // เหรียญกระจาย
  for (let i = coinParticles.length - 1; i >= 0; i--) {
    const c = coinParticles[i];
    c.age += timeScale;
    const t = Math.min(1, c.age / c.duration);
    const arc = 4 * t * (1 - t);
    c.x = c.startX + (c.endX - c.startX) * t ** 3 + c.arcX * arc;
    c.y = c.startY + (c.endY - c.startY) * t ** 2 + c.arcY * arc;
    c.life = Math.min(1, (1 - t) * 4);
    if (t === 1) coinParticles.splice(i, 1);
  }

  // อักษรคะแนนลอย
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const f = floatingTexts[i];
    f.y += f.vy * timeScale;
    f.alpha -= 0.02 * timeScale;
    if (f.alpha <= 0) floatingTexts.splice(i, 1);
  }

  // Pooled Juice particles & restore camera trauma transform
  if (particlePool) particlePool.draw(ctx);
  ctx.restore();

  if (!isGameOver) animationFrameId = requestAnimationFrame(loop);
}

// ตรวจสอบผลการชนเลือกคำตอบ
function resolveHit(playerIndex, isCorrect, x, y) {
  const isInvincible = playerIndex === 2 ? (p2InvincibleTime > 0) : (p1InvincibleTime > 0);

  // ก้อนแต่ละก้อนเป็นอิสระ — ทำเครื่องหมายเฉพาะก้อนที่ชนจริง (ทำใน collision loop แล้ว)
  // ไม่มาร์กก้อนอื่นให้จาง เพื่อให้ผู้เล่นสลับเลนชนก้อนอื่นต่อได้ (ตอบได้หลายก้อนต่อคำถาม)

  if (isCorrect) {
    // ตอบถูก
    const chain = mode === 'local_2p' ? (playerIndex === 1 ? p1Combo : p2Combo) : combo;
    attempts++;
    bestChain = Math.max(bestChain, chain + 1);
    const mInfo = (masteryLoop && activeQuestion && mode !== 'local_2p')
      ? masteryLoop.record(activeQuestion.id, true)
      : null;
    RunnerArt.react(playerIndex, true);
    sdkSfx('coin');
    if (chain + 1 >= 2) sdkSfx('streak', chain + 1);
    spawnCoins(x, y);
    if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
      const isFever = (chain + 1) >= (CFG.FEVER_THRESHOLD || 4);
      KampaiJuice.feedback(isFever ? 'large' : 'medium', {
        pool: particlePool, x, y, color: isFever ? '#facc15' : '#4ade80',
        shape: isFever ? 'confetti' : 'star', targetEl: $('score-container'),
      });
    }
    updateBgmIntensityByState();

    let base = CFG.CORRECT_POINTS;
    if (isInvincible) {
      base *= 2;
    }
    
    if (mode === 'local_2p') {
      correctAnswersCount++; // สะสมการตอบถูกร่วมกัน
      if (playerIndex === 1) {
        p1Combo++;
        p1CorrectAnswersCount++;
        const multiplier = Math.min(5, 1 + Math.floor(p1Combo / 3));
        const gain = base * multiplier;
        p1Score += gain;
        addFloatingText(x, y, `+${gain} P1! ${isInvincible ? '⭐x2' : ''}`, '#FFD700');
      } else {
        p2Combo++;
        p2CorrectAnswersCount++;
        const multiplier = Math.min(5, 1 + Math.floor(p2Combo / 3));
        const gain = base * multiplier;
        p2Score += gain;
        addFloatingText(x, y, `+${gain} P2! ${isInvincible ? '⭐x2' : ''}`, '#FFD700');
      }
    } else {
      combo++;
      correctAnswersCount++;
      p1CorrectAnswersCount++;
      // คอมโบครบทุก N ครั้ง → ได้หัวใจ 1 ดวง (เฉพาะโหมดที่มีหัวใจ)
      if (heartsActive() && combo % CFG.COMBO_HEART_EVERY === 0 && lives < maxLives) {
        gainLife(1);
        RunnerAudio.play('heart');
        addFloatingText(x, y - 34, '❤️ คอมโบ! +หัวใจ', '#ff4757');
      }
      const multiplier = Math.min(5, 1 + Math.floor(combo / 3));
      let gain = base * multiplier;
      if (p1DoubleTime > 0) gain *= 2;   // ไอเทม ✖️2 คะแนนคูณสอง
      score += gain;
      $('score-value').innerText = score;
      
      const b = $('combo-badge');
      if (multiplier > 1) {
        b.innerText = `ติดกัน ${combo} · แต้ม ×${multiplier}`;
        b.classList.remove('hidden');
      } else {
        b.classList.add('hidden');
      }
      
      addFloatingText(x, y, `+${gain} ${isInvincible ? '⭐x2' : ''}`, '#FFD700');
      
      // อัปเดตคะแนนสดโหมดการแข่งขัน
      if (vs) {
        vs.report(score, { correct: correctAnswersCount });
      } else if (mode === 'online' && match) {
        match.report(score, { correct: correctAnswersCount });
      }
    }

    // ไต่ระดับความเร็วขั้นบันได
    if (mode === 'local_2p') {
      if (playerIndex === 1) {
        const newSpeedStep = Math.floor(p1CorrectAnswersCount / 5);
        if (newSpeedStep > p1SpeedStep) {
          p1SpeedStep = newSpeedStep;
          addFloatingText(cw * 0.5, ch * 0.2, '⚡ P1 สปีดอัป!', '#FFD700');
        }
        p1BlockSpeed = Math.min(CFG.BLOCK_MAX_SPEED, CFG.BLOCK_START_SPEED + p1SpeedStep * 1.2);
      } else {
        const newSpeedStep = Math.floor(p2CorrectAnswersCount / 5);
        if (newSpeedStep > p2SpeedStep) {
          p2SpeedStep = newSpeedStep;
          addFloatingText(cw * 0.5, ch * 0.7, '⚡ P2 สปีดอัป!', '#FFD700');
        }
        p2BlockSpeed = Math.min(CFG.BLOCK_MAX_SPEED, CFG.BLOCK_START_SPEED + p2SpeedStep * 1.2);
      }
    } else {
      const newSpeedStep = Math.floor(p1CorrectAnswersCount / 5);
      if (newSpeedStep > p1SpeedStep) {
        p1SpeedStep = newSpeedStep;
        addFloatingText(cw * 0.5, ch * 0.2, '⚡ สปีดอัป!', '#FFD700');
      }
      p1BlockSpeed = Math.min(CFG.BLOCK_MAX_SPEED, CFG.BLOCK_START_SPEED + p1SpeedStep * 1.2);
    }
  } else {
    // ตอบผิด
    if (isInvincible) {
      // อมตะ: ไม่มีผลเสียเมื่อตอบผิด
      KAMPAI.sound.correct();
      addFloatingText(x, y, '⭐ อมตะป้องกัน!', '#FFD700');
      return;
    }

    const hasShield = playerIndex === 2 ? p2HasShield : p1HasShield;
    if (hasShield) {
      // โล่ป้องกัน: ดูดซับผลการตอบผิด
      if (playerIndex === 1) p1HasShield = false; else p2HasShield = false;
      addFloatingText(x, y, '🛡️ เกราะแตก ป้องกันเสียหาย!', '#00d2ff');
      RunnerAudio.play('shield_break');
      if (playerIndex === 1) p1RedFlash = 0.35; else p2RedFlash = 0.35;
      return;
    }

    attempts++;
    const mInfo = (masteryLoop && activeQuestion && mode !== 'local_2p')
      ? masteryLoop.record(activeQuestion.id, false)
      : null;
    RunnerArt.react(playerIndex, false);
    sdkSfx('wrong');
    if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
      KampaiJuice.feedback('small', { pool: particlePool, x, y, color: '#fb7185' });
    }
    if (activeQuestion && mode !== 'local_2p') {
      const explainMsg = (mInfo && mInfo.explanation) || activeQuestion.explain || activeQuestion.displayStr.replace('?', activeQuestion.Target);
      showHintBanner(explainMsg);
    }
    if (heartsActive()) {
      const solution = activeQuestion.displayStr.replace('?', activeQuestion.Target);
      review.add(solution);
      $('math-problem-bar').textContent = solution;
    }
    updateBgmIntensityByState();
    
    if (mode === 'local_2p') {
      if (playerIndex === 1) {
        p1Combo = 0;
        p1Score = Math.max(0, p1Score - CFG.WRONG_PENALTY);
        p1RedFlash = 0.55;
        addFloatingText(x, y, `-${CFG.WRONG_PENALTY} P1`, '#f87171');
      } else {
        p2Combo = 0;
        p2Score = Math.max(0, p2Score - CFG.WRONG_PENALTY);
        p2RedFlash = 0.55;
        addFloatingText(x, y, `-${CFG.WRONG_PENALTY} P2`, '#f87171');
      }
    } else {
      combo = 0;
      $('combo-badge').classList.add('hidden');
      redFlashAlpha = 0.55;

      // เสียแต้มเสมอ + เสียหัวใจตามความยาก (ง่ายมาก = ไม่เสียหัวใจ · loseLife จะ no-op ถ้าไม่ใช่โหมดมีหัวใจ)
      score = Math.max(0, score - CFG.WRONG_PENALTY);
      $('score-value').innerText = score;
      addFloatingText(x, y, `-${CFG.WRONG_PENALTY}`, '#f87171');
      if (curDiff().wrongLosesHeart) loseLife(1);
    }

    // สปีดลดลง (ขั้นบันได)
    if (mode === 'local_2p') {
      if (playerIndex === 1) {
        p1SpeedStep = Math.max(0, p1SpeedStep - 1);
        p1CorrectAnswersCount = p1SpeedStep * 5;
        p1BlockSpeed = Math.min(CFG.BLOCK_MAX_SPEED, CFG.BLOCK_START_SPEED + p1SpeedStep * 1.2);
        addFloatingText(x, y, '⚠️ P1 สปีดลดลง!', '#ff4757');
      } else {
        p2SpeedStep = Math.max(0, p2SpeedStep - 1);
        p2CorrectAnswersCount = p2SpeedStep * 5;
        p2BlockSpeed = Math.min(CFG.BLOCK_MAX_SPEED, CFG.BLOCK_START_SPEED + p2SpeedStep * 1.2);
        addFloatingText(x, y, '⚠️ P2 สปีดลดลง!', '#ff4757');
      }
    } else {
      p1SpeedStep = Math.max(0, p1SpeedStep - 1);
      p1CorrectAnswersCount = p1SpeedStep * 5;
      p1BlockSpeed = Math.min(CFG.BLOCK_MAX_SPEED, CFG.BLOCK_START_SPEED + p1SpeedStep * 1.2);
      addFloatingText(x, y, '⚠️ สปีดลดลง!', '#ff4757');
    }
  }

  // อัปเกรดเลเวลตามระดับคะแนน/ด่าน
  const currentMaxScore = mode === 'local_2p' ? Math.max(p1Score, p2Score) : score;
  const nextLvl = currentMaxScore >= 500 ? 6 : getTierByScore(currentMaxScore);
  if (nextLvl > level) {
    level = nextLvl;
    RunnerAudio.play('stage');
    updateStageDisplay();
    addFloatingText(cw * 0.5, ch * 0.35, `⚡ ด่าน ${level}!`, '#FFD700');
  }
}

/* ── ฟังก์ชันเริ่ม/จบ เกม ── */

function startSinglePlayer(m) {
  notifyParentGameStart();
  if (!requireLandscape()) return;
  KAMPAI.beginRound();

  mode = m;
  started = true;
  isGameOver = false;
  score = 0;
  lives = CFG.LIVES;
  maxLives = CFG.MAX_LIVES;
  diff = CFG.DIFF[currentDifficulty] || CFG.DIFF.easy;
  p1DoubleTime = 0; p1MagnetTime = 0;
  level = 1;
  combo = 0;
  correctAnswersCount = 0;
  floatBlocks = [];
  activeMonsters = [];
  activeItems = [];
  p1InvincibleTime = 0; p1SlowTime = 0; p1ConfusedTime = 0; p1IsGiant = false;
  p1HasShield = false;
  p2HasShield = false;
  playerTrail = [];
  p1Trail = [];
  p2Trail = [];
  lastPlayerLane = 1;
  lastP1Lane = 1;
  lastP2Lane = 1;
  windForce = 0;
  windTimer = 600;
  windParticles = [];
  playerLane = 1;
  targetPlayerLane = 1;
  playerX = cw * 0.2;
  p1SpeedStep = 0;
  p1BlockSpeed = CFG.BLOCK_START_SPEED;
  p1CorrectAnswersCount = 0;
  bgOffset = 0;

  const chip2 = $('player-chip-p2');
  if (chip2) chip2.style.display = 'none';

  $('score-container').style.display = 'block';
  $('score-value').innerText = 0;
  $('blocker').style.display = 'none';
  $('hud-container').style.display = 'flex';
  
  // หัวใจแสดงทั้งโหมดผจญภัย + แข่งเวลา (เริ่ม CFG.LIVES สูงสุด CFG.MAX_LIVES)
  $('life-container').style.display = 'block';
  renderLives();
  if (m === 'time') {
    $('timer-container').style.display = 'block';
    gameTimeLeft = CFG.TIME_SECONDS;
    $('timer-value').innerText = gameTimeLeft;
    if (timerIntervalId) clearInterval(timerIntervalId);
    timerIntervalId = setInterval(tickTimer, 1000);
  } else {
    $('timer-container').style.display = 'none';
  }

  KAMPAI.sound.unlock();
  KAMPAI.sound.bgmStop();
  resetRun();
  KAMPAI.sound.bgmStart();
  
  onlineRng = null;
  buildMasteryPoolForRunner();
  generateNewQuestion(1);
  
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  checkOrientation(); syncDpad();   // มือถือ: เช็คแนวจอ + แสดงปุ่ม ▲▼ ตามโหมด
  animationFrameId = requestAnimationFrame(loop);
}

let p1Student = { displayName: 'ผู้เล่น 1', photoUrl: null, isGuest: true };
let p2Student = { displayName: 'ผู้เล่น 2', photoUrl: null, isGuest: true };

function startLocalTwoPlayer() {
  notifyParentGameStart();
  if (!requireLandscape()) return;

  // ตั้งค่าข้อมูล P1
  if (KAMPAI.student) {
    p1Student = {
      displayName: KAMPAI.student.displayName || 'ผู้เล่น 1',
      photoUrl: KAMPAI.student.photoUrl || null,
      isGuest: false
    };
  } else {
    p1Student = { displayName: 'ผู้เล่น 1', photoUrl: null, isGuest: true };
  }

  openP2Selector();
}

function openP2Selector() {
  const modal = $('p2-selector-modal');
  const listEl = $('p2-classmate-list');
  if (!modal || !listEl) return;

  modal.classList.remove('hidden');
  
  // โหลดรายชื่อเพื่อนร่วมชั้นจาก KAMPAI.classmates (หากไม่มี ให้ใช้ leaderboard เป็น fallback)
  const rows = (KAMPAI.classmates && KAMPAI.classmates.length > 0)
    ? KAMPAI.classmates
    : (KAMPAI.leaderboard || []);
  
  // กรองตัวเราออก (P1)
  const classmates = rows.filter(r => {
    const rId = r.id || r.studentId;
    if (KAMPAI.student) {
      return rId !== KAMPAI.student.id;
    }
    return true;
  });

  listEl.textContent = '';
  if (classmates.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'lb-loading';
    empty.textContent = 'ไม่พบเพื่อนร่วมชั้นในระบบ (ป้อนชื่อเป็นผู้เยือนด้านล่างได้เลย)';
    listEl.appendChild(empty);
  } else {
    classmates.forEach((c) => {
      const li = document.createElement('li');
      li.className = 'classmate-item';
      const row = document.createElement('div');
      row.className = 'classmate-avatar-row';
      const av = makeSafeAvatar(c.photoUrl, c.displayName, 'classmate-avatar', 'classmate-avatar-init');
      const info = document.createElement('div');
      const nm = document.createElement('div');
      nm.className = 'classmate-name';
      nm.textContent = c.displayName || '';
      const cls = document.createElement('div');
      cls.className = 'classmate-class';
      cls.textContent = c.studentCode || c.classLabel || '';
      info.append(nm, cls);
      row.append(av, info);
      li.appendChild(row);
      if (c.classNumber || c.personalBest) {
        const pb = document.createElement('span');
        pb.className = 'classmate-pb';
        pb.textContent = c.classNumber ? ('เลขที่: ' + c.classNumber) : ('PB: ' + c.personalBest);
        li.appendChild(pb);
      }
      li.addEventListener('click', () => {
        selectClassmateP2(c.displayName || '', c.photoUrl || '', c.studentCode || '', c.id || c.studentId || '');
      });
      listEl.appendChild(li);
    });
  }
}

function closeP2Selector() {
  $('p2-selector-modal').classList.add('hidden');
}

function selectClassmateP2(name, photoUrl, studentCode = '', id = '') {
  p2Student = {
    displayName: name,
    photoUrl: photoUrl || null,
    studentCode: studentCode || null,
    id: id || null,
    isGuest: !studentCode
  };
  closeP2Selector();
  launchLocalTwoPlayer();
}

function confirmGuestPlayer() {
  const input = $('p2-guest-name');
  let name = input ? input.value.trim() : '';
  if (!name) name = 'ผู้เล่น 2 (Guest)';
  
  p2Student = {
    displayName: name,
    photoUrl: null,
    isGuest: true
  };
  
  if (input) input.value = ''; // เคลียร์ฟอร์ม
  closeP2Selector();
  launchLocalTwoPlayer();
}

function launchLocalTwoPlayer() {
  notifyParentGameStart();
  if (!requireLandscape()) return;
  KAMPAI.beginRound();

  mode = 'local_2p';
  started = true;
  isGameOver = false;
  p1Score = 0;
  p2Score = 0;
  p1Combo = 0;
  p2Combo = 0;
  p1Lane = 1;
  targetP1Lane = 1;
  p1X = cw * 0.2;
  p2Lane = 2;
  targetP2Lane = 2;
  p2X = cw * 0.2;
  level = 1;
  p1SpeedStep = 0;
  p1BlockSpeed = CFG.BLOCK_START_SPEED;
  p1CorrectAnswersCount = 0;
  p2SpeedStep = 0;
  p2BlockSpeed = CFG.BLOCK_START_SPEED;
  p2CorrectAnswersCount = 0;
  floatBlocks = [];
  activeMonsters = [];
  activeItems = [];
  p1InvincibleTime = 0; p1SlowTime = 0; p1ConfusedTime = 0; p1IsGiant = false;
  p2InvincibleTime = 0; p2SlowTime = 0; p2ConfusedTime = 0; p2IsGiant = false;
  p1HasShield = false;
  p2HasShield = false;
  playerTrail = [];
  p1Trail = [];
  p2Trail = [];
  lastPlayerLane = 1;
  lastP1Lane = 1;
  lastP2Lane = 1;
  windForce = 0;
  windTimer = 600;
  windParticles = [];
  bgOffset = 0;

  $('blocker').style.display = 'none';
  $('hud-container').style.display = 'flex';
  $('score-container').style.display = 'block';
  $('life-container').style.display = 'none';
  $('timer-container').style.display = 'block';
  $('timer-value').textContent = CFG.TIME_SECONDS;

  // แสดงผลโปรไฟล์ชิป P1 & P2
  renderPlayerChips2P();

  KAMPAI.sound.unlock();
  KAMPAI.sound.bgmStop();
  resetRun();
  KAMPAI.sound.bgmStart();

  onlineRng = null;
  buildMasteryPoolForRunner();
  generateNewQuestion(1);
  
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  checkOrientation(); syncDpad();   // มือถือ: เช็คแนวจอ + แสดงปุ่ม ▲▼ ตามโหมด
  animationFrameId = requestAnimationFrame(loop);
  
  // โหมด 2 คนในจอเดียวจะแข่งเวลากัน 60 วินาท
  gameTimeLeft = CFG.TIME_SECONDS;
  if (timerIntervalId) clearInterval(timerIntervalId);
  timerIntervalId = setInterval(tickTimer, 1000);
}

function renderPlayerChips2P() {
  [p1Student, p2Student].forEach((student, i) => {
    const chip = $(i ? 'player-chip-p2' : 'player-chip');
    const avatar = document.createElement(student.photoUrl ? 'img' : 'div');
    if (student.photoUrl) {
      avatar.src = student.photoUrl;
      avatar.alt = '';
    } else {
      avatar.className = 'pc-init';
      avatar.textContent = student.displayName[0];
    }
    const name = document.createElement('span');
    name.textContent = 'P' + (i + 1) + ' · ' + student.displayName;
    chip.replaceChildren(avatar, name);
    chip.style.display = 'flex';
  });
}

function startVersusRound(info) {
  notifyParentGameStart();
  if (!requireLandscape()) return;
  KAMPAI.beginRound();

  mode = (info && info.mode === 'online') ? 'online' : 'versus';
  started = true;
  isGameOver = false;
  score = 0;
  level = 1;
  combo = 0;
  correctAnswersCount = 0;
  floatBlocks = [];
  activeMonsters = [];
  activeItems = [];
  p1InvincibleTime = 0; p1SlowTime = 0; p1ConfusedTime = 0; p1IsGiant = false;
  p1HasShield = false;
  p2HasShield = false;
  playerTrail = [];
  p1Trail = [];
  p2Trail = [];
  lastPlayerLane = 1;
  lastP1Lane = 1;
  lastP2Lane = 1;
  windForce = 0;
  windTimer = 600;
  windParticles = [];
  playerLane = 1;
  targetPlayerLane = 1;
  playerX = cw * 0.2;
  p1SpeedStep = 0;
  p1BlockSpeed = CFG.BLOCK_START_SPEED;
  p1CorrectAnswersCount = 0;
  p2SpeedStep = 0;
  p2BlockSpeed = CFG.BLOCK_START_SPEED;
  p2CorrectAnswersCount = 0;
  bgOffset = 0;

  const chip2 = $('player-chip-p2');
  if (chip2) chip2.style.display = 'none';

  $('score-container').style.display = 'block';
  $('score-value').innerText = '0';
  $('blocker').style.display = 'none';
  $('hud-container').style.display = 'flex';
  $('life-container').style.display = 'none';
  $('timer-container').style.display = 'none';

  KAMPAI.sound.unlock();
  KAMPAI.sound.bgmStop();
  resetRun();
  KAMPAI.sound.bgmStart();

  if (info && info.rng) {
    onlineRng = { next: info.rng };
  } else if (info && info.seed) {
    const mulberry32 = (a) => {
      return () => {
        let t = a += 0x6D2B79F5;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    onlineRng = { next: mulberry32(info.seed) };
  } else {
    onlineRng = null;
  }

  buildMasteryPoolForRunner();
  generateNewQuestion(1);

  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  checkOrientation();
  syncDpad();
  lastTimestamp = 0;
  animationFrameId = requestAnimationFrame(loop);
}

function startGame(onlineMode, opts) {
  notifyParentGameStart();
  if (!requireLandscape()) return;
  KAMPAI.beginRound();

  mode = onlineMode;
  started = true;
  isGameOver = false;
  score = 0;
  level = 1;
  combo = 0;
  correctAnswersCount = 0;
  floatBlocks = [];
  activeMonsters = [];
  activeItems = [];
  p1InvincibleTime = 0; p1SlowTime = 0; p1ConfusedTime = 0; p1IsGiant = false;
  p1HasShield = false;
  p2HasShield = false;
  playerTrail = [];
  p1Trail = [];
  p2Trail = [];
  lastPlayerLane = 1;
  lastP1Lane = 1;
  lastP2Lane = 1;
  windForce = 0;
  windTimer = 600;
  windParticles = [];
  playerLane = 1;
  targetPlayerLane = 1;
  playerX = cw * 0.2;
  p1SpeedStep = 0;
  p1BlockSpeed = CFG.BLOCK_START_SPEED;
  p1CorrectAnswersCount = 0;
  p2SpeedStep = 0;
  p2BlockSpeed = CFG.BLOCK_START_SPEED;
  p2CorrectAnswersCount = 0;
  bgOffset = 0;

  const chip2 = $('player-chip-p2');
  if (chip2) chip2.style.display = 'none';

  $('score-container').style.display = 'block';
  $('score-value').innerText = 0;
  $('blocker').style.display = 'none';
  $('hud-container').style.display = 'flex';
  $('life-container').style.display = 'none';
  $('timer-container').style.display = 'none';

  KAMPAI.sound.unlock();
  KAMPAI.sound.bgmStop();
  resetRun();
  KAMPAI.sound.bgmStart();

  // จัดการ Seeded RNG โหมดออนไลน์
  if (opts && opts.seed) {
    // ฟังก์ชันสร้างตัวเลขสุ่มจากรหัสเมลเบอร์รี่ seed
    const mulberry32 = (a) => {
      return () => {
        let t = a += 0x6D2B79F5;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    onlineRng = { next: mulberry32(opts.seed) };
  }

  generateNewQuestion(1);
  
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  checkOrientation(); syncDpad();   // มือถือ: เช็คแนวจอ + แสดงปุ่ม ▲▼ ตามโหมด
  animationFrameId = requestAnimationFrame(loop);
}

function tickTimer() {
  if (gamePaused) return;   // หมุนจอ: ไม่ตัดเวลา
  gameTimeLeft--;
  $('timer-value').innerText = gameTimeLeft;
  if (gameTimeLeft <= 3) RunnerAudio.play('countdown');
  if (gameTimeLeft <= 0) {
    endGame();
  }
}

function endGame(versusEnded = false) {
  if (isGameOver || !started) return;
  isGameOver = true;
  document.body.classList.remove('running','dual-run');
  $('hud-container').style.display = 'none';
  $('combo-badge').classList.add('hidden');
  syncDpad();
  if (timerIntervalId) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
  stopRunAudio();
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  animationFrameId = null;

  // If playing in KampaiVersus mode (hot-seat or online), let KampaiVersus handle handoff/results
  clearHintBanner();
  const rivalStrip = document.getElementById('rival-strip');
  if (rivalStrip) rivalStrip.classList.add('hidden');
  if (versusEnded || (vs && typeof vs.finish === 'function' && vs.finish(score, { correct: correctAnswersCount }))) return;

  KAMPAI.sound.gameOver();

  let finalScore = score;
  let summary = '';
  
  if (mode === 'local_2p') {
    finalScore = Math.max(p1Score, p2Score);
    const p1Name = p1Student.displayName || 'ผู้เล่น 1';
    const p2Name = p2Student.displayName || 'ผู้เล่น 2';
    if (p1Score > p2Score) {
      summary = `🏆 ${p1Name} ชนะ! ด้วยคะแนน ${p1Score} ต่อ ${p2Score}`;
    } else if (p2Score > p1Score) {
      summary = `🏆 ${p2Name} ชนะ! ด้วยคะแนน ${p2Score} ต่อ ${p1Score}`;
    } else {
      summary = `🤝 เสมอกัน! ${p1Name} และ ${p2Name} ด้วยคะแนน ${p1Score} เท่ากัน`;
    }
  } else {
    summary = 'ตอบถูก ' + correctAnswersCount + '/' + attempts + ' ครั้ง · ' +
      (attempts ? Math.round(100 * correctAnswersCount / attempts) : 0) + '%\n' +
      'คอมโบสูงสุด ' + bestChain + ' · ด่าน ' + level + ' ' + RunnerArt.themes[level-1][0];
    if (review.size) summary += '\nลองทบทวน  ' + [...review].slice(-3).join('   •   ');
  }

  $('final-score').innerText = finalScore;
  $('go-summary').innerText = summary;
  $('result-title').textContent = finalScore >= CFG.STAR_THRESHOLDS[2] ? 'ยอดเยี่ยม!' :
    finalScore > 0 ? 'เก่งมาก!' : 'ลองอีกครั้งนะ';
  const mascot = $('result-hero');
  const brush = mascot.getContext('2d');
  brush.clearRect(0,0,120,100);
  brush.save();
  brush.scale(1.9,1.9);
  RunnerArt.hero(brush,32,50,11,mode === 'local_2p' && p2Score > p1Score ? 2 : 1,
    false,0,0,0,false,false,0,finalScore>0);
  brush.restore();

  // คำนวณดาว
  let stars = '☆☆☆';
  if (finalScore >= CFG.STAR_THRESHOLDS[2]) stars = '⭐⭐⭐';
  else if (finalScore >= CFG.STAR_THRESHOLDS[1]) stars = '⭐⭐';
  else if (finalScore >= CFG.STAR_THRESHOLDS[0]) stars = '⭐';
  $('go-stars').innerText = stars;

  // ส่งแต้มคะแนนขึ้นระบบพอร์ทัล
  if (mode !== 'online') {
    const starCount = stars.split('⭐').length - 1;
    const submitOpts = {
      mode: mode,
      correct: correctAnswersCount,
      stars: starCount,
      level: level
    };
    if (mode === 'local_2p') {
      submitOpts.opponent = p2Student.displayName;
      submitOpts.opponent_score = p2Score;
      submitOpts.my_score = p1Score;
      if (p2Student.studentCode) {
        submitOpts.opponent_code = p2Student.studentCode;
      }
      if (p2Student.id) {
        submitOpts.opponent_id = p2Student.id;
      }
    }
    KAMPAI.submitScore(finalScore, submitOpts);
  } else if (match) {
    // ออนไลน์ให้ KampaiMatch ทำหน้าที่อัปโหลดคะแนน (หลังแสดงผล XP สำเร็จ)
    match.finish();
  }

  $('gameover-screen').classList.remove('hidden');
  renderLeaderboard('score-list-gameover');
}

function restartGame() {
  $('gameover-screen').classList.add('hidden');
  if (mode === 'local_2p') {
    startLocalTwoPlayer();
  } else if (mode === 'versus' || mode === 'online') {
    if (vs) vs.openMenu();
    else startSinglePlayer('adventure');
  } else if (mode === 'time' || mode === 'adventure') {
    startSinglePlayer(mode);
  } else {
    startSinglePlayer('adventure');
  }
}

function resetGame() {
  document.body.classList.remove('running','dual-run');
  stopRunAudio();
  clearHintBanner();
  if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
  if (window.parent && typeof window.parent.postMessage === 'function') {
    window.parent.postMessage({ type: 'gameStart' }, '*');
  }

  $('gameover-screen').classList.add('hidden');
  $('hud-container').style.display = 'none';
  $('blocker').style.display = 'flex';
  $('combo-badge').classList.add('hidden');
  
  const chip2 = $('player-chip-p2');
  if (chip2) {
    chip2.style.display = 'none';
  }
  p2Student = { displayName: 'ผู้เล่น 2', photoUrl: null, isGuest: true };
  
  started = false;
  isGameOver = false;
  gamePaused = false;
  syncDpad();   // ซ่อนปุ่ม ▲▼ เมื่อกลับจอเริ่ม
  ctx.clearRect(0, 0, cw, ch);
  renderLeaderboard('score-list');
  
  if (timerIntervalId) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  
  score = 0;
  p1Score = 0;
  p2Score = 0;
  combo = 0;
  p1Combo = 0;
  p2Combo = 0;
  correctAnswersCount = 0;
  lives = CFG.LIVES;
  level = 1;
  p1SpeedStep = 0;
  p1BlockSpeed = CFG.BLOCK_START_SPEED;
  p1CorrectAnswersCount = 0;
  p2SpeedStep = 0;
  p2BlockSpeed = CFG.BLOCK_START_SPEED;
  p2CorrectAnswersCount = 0;
  playerX = cw * 0.2;
  p1X = cw * 0.2;
  p2X = cw * 0.2;
  
  activeMonsters = [];
  activeItems = [];
  p1Monsters = [];
  p2Monsters = [];
  p1Items = [];
  p2Items = [];
  floatBlocks = [];
  p1Blocks = [];
  p2Blocks = [];
  coinParticles = [];
  floatingTexts = [];
  
  p1InvincibleTime = 0; p1SlowTime = 0; p1ConfusedTime = 0; p1IsGiant = false;
  p2InvincibleTime = 0; p2SlowTime = 0; p2ConfusedTime = 0; p2IsGiant = false;
  p1HasShield = false;
  p2HasShield = false;
  playerTrail = [];
  p1Trail = [];
  p2Trail = [];
  lastPlayerLane = 1;
  lastP1Lane = 1;
  lastP2Lane = 1;
  windForce = 0;
  windTimer = 600;
  windParticles = [];
  
  playerLane = 1;
  targetPlayerLane = 1;
  p1Lane = 1;
  targetP1Lane = 1;
  p2Lane = 1;
  targetP2Lane = 1;
  
  bgOffset = 0;
  p1BgOffset = 0;
  p2BgOffset = 0;
  
  redFlashAlpha = 0;
  p1RedFlash = 0;
  p2RedFlash = 0;
}

// ตรวจสอบสมการ
const eqBox = $('equation-mode');
if (eqBox) {
  eqBox.addEventListener('change', () => {
    isEquationMode = eqBox.checked;
    KAMPAI.sound.correct();
  });
}

// ฟังก์ชันออกจากเกมและทำความสะอาดสเตทและ PvP
function exitGame() {
  stopRunAudio();
  if (timerIntervalId) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  if (vs) {
    try { vs.leave(); } catch (e) { /* */ }
  }
  if (match) {
    try { match.leave(); } catch (e) { /* */ }
  }
  KAMPAI.goHome();
}

window.selectMathMode = selectMathMode;
window.selectDifficulty = selectDifficulty;
window.startSinglePlayer = startSinglePlayer;
window.startLocalTwoPlayer = startLocalTwoPlayer;
window.openOnlineMultiplayer = openOnlineMultiplayer;
window.openMappingModal = openMappingModal;
window.closeMappingModal = closeMappingModal;
window.confirmGuestPlayer = confirmGuestPlayer;
window.selectClassmateP2 = selectClassmateP2;
window.closeP2Selector = closeP2Selector;
window.resetToDefaultControls = resetToDefaultControls;
window.startBinding = startBinding;
window.restartGame = restartGame;
window.openVersusMenu = openVersusMenu;
window.startVersusRound = startVersusRound;
window.exitGame = exitGame;

// ล้าง Match เมื่อผู้เล่นปิดหน้าต่างหรือนำทางออกไป
window.addEventListener('beforeunload', () => {
  if (match) {
    try {
      match.leave();
    } catch (e) {
      console.error(e);
    }
  }
});

$('try-lanes').addEventListener('click', event => {
  if (event.target.tagName !== 'BUTTON') return;
  const right = event.target.textContent === '12';
  $('try-result').textContent = right ? 'ถูกต้อง! 3 × 4 = 12' : 'ลองนับ 4 + 4 + 4 อีกครั้ง';
  if (right) KAMPAI.sound.correct();
  else KAMPAI.sound.wrong();
});
