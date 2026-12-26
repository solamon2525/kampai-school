/* game.js — ลอจิกเกม "ฟังแล้วสะกด" (listen-spell)
   Core v2: Audio v2 + TTS ducking + KampaiJuice + 3-mode KampaiVersus */

const CFG = window.GAME_CONFIG;
const CATEGORIES = window.GAME_DATA.CATEGORIES;
const ALPHA = window.GAME_DATA.ALPHA;
KAMPAI.setSlug(CFG.SLUG);
KAMPAI.sound.defaultBgm(CFG.BGM || 'playful');

function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function setIntensity(v) {
  if (KAMPAI.sound && typeof KAMPAI.sound.setBgmIntensity === 'function') {
    KAMPAI.sound.setBgmIntensity(Math.max(0, Math.min(1, v)));
  }
}

/* ═══ ข้อมูลนักเรียน + leaderboard ═══ */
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
KAMPAI.onReady(function () { renderPlayer(); renderMyStats(); renderLeaderboard('score-list'); });
KAMPAI.sound.mountToggles();

/* ═══ 3-Mode KampaiVersus ═══ */
let qrand = Math.random;
let fromVersusEnd = false;
let lastRivalKey = '';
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
    rankBy: 'correct',
    duration: CFG.ONLINE_DURATION || 60,
    title: 'แข่งสะกดคำ',
    onPlay: function ({ rng }) {
        qrand = rng || Math.random;
        startGame('versus', qrand);
    },
    onEnd: function () {
        fromVersusEnd = true;
        isOver = true;
        clearTimers();
        try { KAMPAI.sound.stopSpeak(); } catch (_) {}
        KAMPAI.sound.bgmStop();
        fromVersusEnd = false;
    },
    onOpponent: updateRivals,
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

/* ═══ GAME LOGIC ═══ */
let selectedCat = 'all', wordPool = [];
function allWords(){ return CATEGORIES.reduce((a,c)=>a.concat(c.words), []); }
function currentWords(){
  if (selectedCat === 'all') return allWords();
  const c = CATEGORIES.find(x=>x.id===selectedCat);
  return c ? c.words : allWords();
}
function renderCats(){
  const items = [{id:'all', label:'ทั้งหมด', emoji:'🌈', count:allWords().length}]
    .concat(CATEGORIES.map(c=>({id:c.id, label:c.label, emoji:c.emoji, count:c.words.length})));
  document.getElementById('cat-row').innerHTML = items.map(c=>
    `<button type="button" class="cat-chip ${c.id===selectedCat?'sel':''}" data-cat="${c.id}" onclick="selectCat('${c.id}')">${c.emoji} ${c.label} <span class="cc-count">${c.count}</span></button>`
  ).join('');
}
function selectCat(id){ selectedCat = id; renderCats(); }

let mode = 'race', lastSoloMode = 'race', score = 0, lives = 3, combo = 0, solved = 0, isOver = false, paused = false;
let cur = null, slots = [], tiles = [], wordStartTs = 0, recent = [];
let startedAt = 0, pausedAt = 0, pausedTotalMs = 0, timeLeft = CFG.RACE_SECONDS, timerId = null, nextTimer = null;

function clearTimers() {
  if (timerId) { clearInterval(timerId); timerId = null; }
  if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
}

function shuffle(a, rnd){
  const r = rnd || qrand || Math.random;
  a = a.slice();
  for(let i=a.length-1;i>0;i--){ const j=(r()*(i+1))|0; [a[i],a[j]]=[a[j],a[i]]; }
  return a;
}

function setScore(n){
  score = Math.max(0,n);
  const v=document.getElementById('score-value'); v.innerText=score;
  if (window.KampaiJuice && KampaiJuice.popElement) KampaiJuice.popElement(document.getElementById('score-container'), { sx: 1.15, sy: 0.9 });
}
function setLives(n){
  lives=Math.max(0,n); let s='';
  for(let i=0;i<CFG.LIVES;i++) s+=(i<lives)?'❤️':'🖤';
  document.getElementById('life-container').innerText=s;
  if(lives<=0) endGame();
}

function sayWord(){
  if(!cur) return;
  try { KAMPAI.sound.stopSpeak(); } catch(_) {}
  KAMPAI.sound.speakBilingual(cur.w, cur.t || cur.w, { force:'en', interrupt:true });
}

function pickWord(){
  if (isOver) return;
  const rnd = qrand || Math.random;
  let pool = wordPool.filter(x => !recent.includes(x.w));
  if (!pool.length) { recent = []; pool = wordPool; }
  cur = pool[(rnd()*pool.length)|0];
  const cap = Math.min(8, Math.floor(wordPool.length/2));
  recent.push(cur.w); while (recent.length > cap) recent.shift();

  const letters = cur.w.split('');
  let extra = letters.length >= 7 ? CFG.DISTRACTOR.len7 : letters.length >= 5 ? CFG.DISTRACTOR.len5 : 0;
  const tray = letters.slice();
  while (extra-- > 0) {
    let c, g = 0;
    do { c = ALPHA[(rnd()*26)|0]; g++; } while (letters.includes(c) && rnd()<0.5 && g < 20);
    tray.push(c);
  }
  tiles = shuffle(tray, rnd).map((ch,i)=>({ ch, used:false, id:i }));
  slots = letters.map(()=>null);

  document.getElementById('hint-emoji').innerText = cur.e;
  document.getElementById('hint-th').innerText = '('+cur.t+')';
  renderCombo();
  renderSlots(); renderTiles();
  wordStartTs = Date.now();
  sayWord();
}

function renderCombo(){ const b=document.getElementById('combo-badge'); b.innerText = combo>=CFG.COMBO_MIN ? ('🔥 คอมโบ x'+combo) : ''; }

function renderSlots(){
  const el = document.getElementById('slots');
  el.innerHTML = slots.map((tid,i)=>{
    const ch = tid===null ? '' : tiles.find(t=>t.id===tid).ch;
    return `<button type="button" class="slot ${tid!==null?'filled':''}" data-i="${i}" onclick="removeFromSlot(${i})" aria-label="slot ${i+1}">${ch}</button>`;
  }).join('');
}
function renderTiles(){
  const el = document.getElementById('tiles');
  el.innerHTML = tiles.map(t=>`<button type="button" class="tile ${t.used?'used':''}" data-id="${t.id}" onclick="placeTile(${t.id})">${t.ch}</button>`).join('');
}

function placeTile(id){
  if (isOver) return;
  const t = tiles.find(x=>x.id===id); if(!t || t.used) return;
  const slot = slots.indexOf(null); if (slot===-1) return;
  slots[slot] = id; t.used = true;
  renderSlots(); renderTiles();
  if (slots.every(s=>s!==null)) checkAnswer();
}
function removeFromSlot(i){
  if (isOver) return;
  const id = slots[i]; if (id===null) return;
  const t = tiles.find(x=>x.id===id); if(t) t.used=false;
  slots[i] = null;
  renderSlots(); renderTiles();
}

function checkAnswer(){
  const guess = slots.map(id=>tiles.find(t=>t.id===id).ch).join('');
  const slotEls = document.querySelectorAll('#slots .slot');
  const slotsBox = document.getElementById('slots');
  const r = slotsBox.getBoundingClientRect ? slotsBox.getBoundingClientRect() : { left: 180, top: 300, width: 100, height: 50 };
  const fx = r.left + r.width / 2, fy = r.top + r.height / 2;
  if (guess === cur.w){
    slotEls.forEach(s=>s.classList.add('correct'));
    KAMPAI.sound.correct();
    KAMPAI.sound.speakBilingual(cur.w, cur.t || cur.w, { interrupt:false });
    const secs = (Date.now()-wordStartTs)/1000;
    const speedBonus = Math.max(0, Math.round(CFG.SPEED_BONUS_MAX - secs));
    combo++;
    const gain = CFG.BASE_SCORE + speedBonus + (combo>=CFG.COMBO_MIN ? combo*2 : 0);
    setScore(score + gain); solved++;
    if (combo >= 3 && typeof KAMPAI.sound.streak === 'function') KAMPAI.sound.streak(combo);
    if (window.KampaiJuice) KampaiJuice.feedback(combo >= 3 ? 'large' : 'medium', { color: '#4ade80', flashColor: '#4ade80', text: '+' + gain, x: fx, y: fy });
    if (vs && typeof vs.report === 'function') vs.report(score, { correct: solved });
    setIntensity(solved >= 6 ? 0.9 : solved >= 3 ? 0.55 : 0.25);
    nextTimer = setTimeout(nextWord, 650);
  } else {
    slotEls.forEach(s=>s.classList.add('wrong'));
    KAMPAI.sound.wrong();
    if (window.KampaiJuice) KampaiJuice.feedback('small', { color: '#ef4444', targetEl: slotsBox, text: '✗', x: fx, y: fy });
    combo = 0; renderCombo();
    if (mode === 'practice'){
      nextTimer = setTimeout(()=>{ setLives(lives-1); if(lives>0 && !isOver) nextWord(); }, 700);
    } else {
      nextTimer = setTimeout(nextWord, 800);
    }
  }
}

function nextWord(){ if(isOver) return; pickWord(); }

function tickTimer(){
  if (paused || isOver) return;
  const elapsed = Math.floor((Date.now() - startedAt - pausedTotalMs) / 1000);
  timeLeft = Math.max(0, CFG.RACE_SECONDS - elapsed);
  const tv = document.getElementById('timer-value'); tv.innerText = timeLeft;
  document.getElementById('timer-container').classList.toggle('low', timeLeft<=10);
  setIntensity(timeLeft <= 12 ? 0.9 : timeLeft <= 35 ? 0.55 : 0.25);
  if (timeLeft<=0){ endGame(); }
}

function startGame(m, rng){
  clearTimers();
  mode = m;
  if (m === 'race' || m === 'practice') lastSoloMode = m;
  qrand = (typeof rng === 'function') ? rng : Math.random;
  KAMPAI.beginRound();
  if (window.KampaiJuice && KampaiJuice.reset) KampaiJuice.reset();
  KAMPAI.sound.unlock();
  document.getElementById('blocker').style.display='none';
  document.getElementById('gameover-screen').style.display='none';
  document.getElementById('play').style.display='flex';
  document.getElementById('player-chip').style.display = KAMPAI.student ? 'flex' : 'none';
  const rs = document.getElementById('kampai-result'); if (rs) rs.innerHTML = '';
  updateRivals([]);
  score=0; combo=0; solved=0; lives=CFG.LIVES; isOver=false; paused=false; recent=[];
  startedAt = Date.now(); pausedAt = 0; pausedTotalMs = 0;
  wordPool = (m === 'versus') ? allWords() : currentWords();
  setScore(0);
  setIntensity(0.25);
  if (m==='race'){
    timeLeft=CFG.RACE_SECONDS; document.getElementById('timer-value').innerText=CFG.RACE_SECONDS;
    document.getElementById('timer-container').style.display='block';
    document.getElementById('timer-container').classList.remove('low');
    document.getElementById('life-container').style.display='none';
    document.getElementById('stop-btn').style.display='block';
    timerId = setInterval(tickTimer, 250);
  } else if (m==='practice'){
    document.getElementById('timer-container').style.display='none';
    document.getElementById('life-container').style.display='block';
    document.getElementById('stop-btn').style.display='block';
    setLives(CFG.LIVES);
  } else {
    document.getElementById('timer-container').style.display='none';
    document.getElementById('life-container').style.display='none';
    document.getElementById('stop-btn').style.display='none';
  }
  KAMPAI.sound.bgmStart();
  pickWord();
}

function restartGame() {
  startGame(lastSoloMode || 'race', Math.random);
}

function endGame(){
  if (isOver) return;
  isOver = true;
  clearTimers();
  try{ KAMPAI.sound.stopSpeak(); }catch(e){}
  KAMPAI.sound.bgmStop();
  if (!fromVersusEnd && vs && typeof vs.finish === 'function' && vs.finish(score, { correct: solved })) return;

  const won = solved >= 3;
  if (won && typeof KAMPAI.sound.victory === 'function') KAMPAI.sound.victory();
  else KAMPAI.sound.gameOver();
  if (window.KampaiJuice) KampaiJuice.feedback(won ? 'large' : 'small', { color: won ? '#facc15' : '#94a3b8' });

  const elapsedSec = Math.max(0, Math.round((Date.now() - (startedAt || Date.now()) - pausedTotalMs) / 1000));
  KAMPAI.submitScore(score, { mode: mode==='race'?'normal':'tutorial', words: solved, elapsedSec });
  document.getElementById('play').style.display='none';
  document.getElementById('stop-btn').style.display='none';
  document.getElementById('timer-container').style.display='none';
  document.getElementById('life-container').style.display='none';
  document.getElementById('go-title').innerText = won ? 'เก่งมาก!' : 'จบเกม!';
  document.getElementById('final-score').innerText = score;
  const catObj = CATEGORIES.find(c=>c.id===selectedCat);
  const catLabel = catObj ? catObj.emoji+' '+catObj.label : '🌈 ทั้งหมด';
  document.getElementById('go-summary').innerText = 'สะกดถูก '+solved+' คำ · '+elapsedSec+' วิ · '+catLabel+' · โหมด '+(mode==='race'?'แข่งเวลา':'ฝึก');
  document.getElementById('gameover-screen').style.display='flex';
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
  clearTimers();
  try { KAMPAI.sound.stopSpeak(); KAMPAI.sound.bgmStop(); } catch(_) {}
});

renderCats();
