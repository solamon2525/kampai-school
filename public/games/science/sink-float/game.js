/* game.js — ลอจิกเกม "จม หรือ ลอย?" (Core v2 + KampaiJuice + KampaiVersus) */
const CFG = window.GAME_CONFIG;
const DATA = window.GAME_DATA;
KAMPAI.setSlug(CFG.SLUG);
KAMPAI.sound.mountToggles();
KAMPAI.sound.defaultBgm(CFG.BGM);

const $ = (id) => document.getElementById(id);

function escHtml(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}

function renderPlayer() {
    const s = KAMPAI.student, st = KAMPAI.stats;
    if (!s) return;
    const chip = $('player-chip');
    const av = s.photoUrl ? `<img src="${escHtml(s.photoUrl)}" alt="">` : `<div class="pc-init">${escHtml((s.displayName||'?')[0])}</div>`;
    const best = st ? ` · <span class="pc-best">สถิติ ${(st.personalBest||0).toLocaleString()}</span>` : '';
    chip.innerHTML = av + `<span>${escHtml(s.displayName)}${best}</span>`;
}
function renderMyStats() {
    const st = KAMPAI.stats;
    if (!st) return;
    $('ms-best').innerText = (st.personalBest || 0).toLocaleString();
    $('ms-plays').innerText = (st.playsCount || 0).toLocaleString();
    $('my-stats').style.display = 'flex';
}
function renderLeaderboard(listId) {
    const el = $(listId);
    if (!el) return;
    const rows = KAMPAI.leaderboard || [];
    if (!rows.length) { el.innerHTML = '<li class="lb-loading">ยังไม่มีผู้เล่น — เป็นคนแรกสิ!</li>'; return; }
    const medals = ['🥇','🥈','🥉'];
    el.innerHTML = rows.slice(0, 5).map((r) => {
        const av = r.photoUrl ? `<img class="lb-avatar" src="${escHtml(r.photoUrl)}" alt="">` : `<div class="lb-avatar-init">${escHtml((r.displayName||'?')[0])}</div>`;
        return `<li class="${r.isMe ? 'is-me' : ''}">
            <span class="lb-rank">${medals[r.rank-1] || r.rank}</span>${av}
            <div class="lb-info"><div class="lb-name">${escHtml(r.displayName)}${r.isMe ? ' (คุณ)' : ''}</div>
            <div class="lb-sub">${(r.personalBest||0).toLocaleString()} คะแนน · ${escHtml(r.classLabel||'')}</div></div>
        </li>`;
    }).join('');
}
KAMPAI.onReady(function () { renderPlayer(); renderMyStats(); renderLeaderboard('score-list'); });

const vs = KampaiVersus.create({
    rankBy: 'correct',
    duration: CFG.ONLINE_DURATION,
    title: 'จม หรือ ลอย?',
    onPlay: function (ctx) { startGame('versus', ctx && ctx.rng); },
    onEnd: function () { endGame(true); },
});

function openVersus() {
    KAMPAI.sound.unlock();
    vs.openMenu();
}

let mode = 'race', lastSoloMode = 'race';
let score = 0, lives = CFG.LIVES, streak = 0, maxStreak = 0, correct = 0, total = 0;
let active = false, isGameOver = false, locked = false, cur = null, lastIdx = -1;
let qrand = Math.random, askTs = 0, revealId = 0, pendingNextQ = false;
let timerId = 0, timeLeft = CFG.TIME_SECONDS, rivalTick = 0, rivalCacheKey = '', startedAt = 0;

function clearTimers() {
    clearTimeout(revealId); revealId = 0;
    clearInterval(timerId); timerId = 0;
    clearInterval(rivalTick); rivalTick = 0;
}

function renderRivals() {
    const strip = $('rival-strip');
    if (!strip || !vs || typeof vs.opponents !== 'function') return;
    const list = (vs.opponents() || []).filter((o) => o && !o.me);
    if (!list.length) {
        if (rivalCacheKey !== '') {
            rivalCacheKey = '';
            strip.style.display = 'none';
            strip.innerHTML = '';
        }
        return;
    }
    const key = list.map((o) => `${o.id || o.name}:${o.v != null ? o.v : (o.score || 0)}`).join('|');
    if (key === rivalCacheKey) return;
    rivalCacheKey = key;
    strip.innerHTML = list.slice(0, 3).map((o) => {
        const val = o.v != null ? o.v : (o.score || 0);
        return `<span class="rival-chip">🏁 ${escHtml(o.name || 'คู่แข่ง')}: ${val}</span>`;
    }).join('');
    strip.style.display = 'flex';
}

function comboMult() { return Math.min(CFG.COMBO_MAX, 1 + Math.floor(streak / CFG.COMBO_STEP)); }
function setScore(n) { score = Math.max(0, Math.round(n)); $('score-value').innerText = score; }
function setLives(n) {
    lives = Math.max(0, n);
    let s = ''; for (let i = 0; i < CFG.LIVES; i++) s += (i < lives) ? '❤️' : '🖤';
    $('life-container').innerText = s;
    if (lives <= 0 && mode === 'race' && !isGameOver) {
        revealId = setTimeout(() => endGame(false), 700);
    }
}
function renderCombo() {
    const b = $('combo-badge');
    b.innerText = comboMult() > 1 ? ('🔥 คอมโบ x' + comboMult() + ' · ' + streak + ' ติด') : '';
}

function pickObject() {
    const list = DATA.OBJECTS;
    let i = (qrand() * list.length) | 0;
    if (i === lastIdx) i = (i + 1) % list.length;
    lastIdx = i;
    return list[i];
}

function nextRound() {
    revealId = 0;
    pendingNextQ = false;
    if (!active || isGameOver) return;
    cur = pickObject();
    const item = $('item');
    item.className = 'idle';
    item.style.top = '';
    item.textContent = cur.e;
    $('question').innerHTML = 'ของชิ้นนี้จะ... <b>จม</b> หรือ <b>ลอย</b>?';
    $('feedback').textContent = ''; $('feedback').className = '';
    $('answer-row').classList.remove('locked');
    locked = false;
    askTs = performance.now();
}

function answer(guess) {
    if (!active || isGameOver || locked || !cur) return;
    locked = true;
    $('answer-row').classList.add('locked');
    const right = (guess === cur.floats);
    total++;

    const item = $('item');
    item.className = cur.floats ? 'float' : 'sink';
    const pickedBtn = $(guess ? 'btn-float' : 'btn-sink');
    const rect = pickedBtn.getBoundingClientRect();
    const fx = rect.left + rect.width / 2, fy = rect.top + rect.height / 2;

    const verdict = cur.floats ? 'ลอย ⬆️' : 'จม ⬇️';
    const fb = $('feedback');
    if (right) {
        streak++; correct++; maxStreak = Math.max(maxStreak, streak);
        let pts = CFG.GOOD_POINTS * comboMult();
        if (mode === 'race' && performance.now() - askTs < 2000) pts += CFG.TIME_BONUS;
        setScore(score + pts);
        renderCombo();
        KAMPAI.sound.correct();
        if (streak >= 3 && typeof KAMPAI.sound.streak === 'function') KAMPAI.sound.streak(streak);
        KAMPAI.sound.setBgmIntensity(Math.min(1, streak / 8));
        if (window.KampaiJuice) {
            KampaiJuice.feedback(streak >= 5 ? 'large' : (streak >= 3 ? 'medium' : 'small'), {
                targetEl: $('item'),
                x: fx, y: fy,
                text: `+${pts}`,
                color: '#fde047',
                flashColor: '#38bdf8',
            });
            KampaiJuice.popElement($('score-container'));
        }
        fb.className = 'good';
        fb.innerHTML = `<span class="fb-head">✓ ถูกต้อง! +${pts}</span><br>${cur.e} ${escHtml(cur.name)} <b>${verdict}</b> — ${escHtml(cur.why)}`;
        if (vs && typeof vs.report === 'function') vs.report(score, { correct });
        renderRivals();
    } else {
        streak = 0; renderCombo();
        KAMPAI.sound.wrong();
        KAMPAI.sound.setBgmIntensity(0);
        if (window.KampaiJuice) {
            KampaiJuice.shakeElement($('tank'), 0.48);
            KampaiJuice.feedback('small', { x: fx, y: fy, text: 'ยังไม่ถูก', color: '#fca5a5' });
        }
        fb.className = 'bad';
        fb.innerHTML = `<span class="fb-head">✗ ยังไม่ใช่</span><br>${cur.e} ${escHtml(cur.name)} <b>${verdict}</b> — ${escHtml(cur.why)}`;
        if (vs && typeof vs.report === 'function') vs.report(score, { correct });
        renderRivals();
        if (mode === 'race') { setLives(lives - 1); if (lives <= 0) return; }
    }

    revealId = setTimeout(() => { if (active && !isGameOver) nextRound(); }, CFG.REVEAL_MS);
}

function startGame(m, rng) {
    clearTimers();
    pendingNextQ = false;
    mode = m || 'race';
    if (mode !== 'versus') lastSoloMode = mode;
    qrand = (mode === 'versus' && typeof rng === 'function') ? rng : Math.random;
    active = true; isGameOver = false; locked = false;
    score = 0; lives = CFG.LIVES; streak = 0; maxStreak = 0; correct = 0; total = 0; lastIdx = -1;
    timeLeft = CFG.TIME_SECONDS; rivalCacheKey = ''; startedAt = Date.now();
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
    KAMPAI.beginRound();
    setScore(0); renderCombo();
    $('blocker').style.display = 'none';
    $('gameover-screen').style.display = 'none';
    $('player-chip').style.display = KAMPAI.student ? 'flex' : 'none';
    $('rival-strip').style.display = 'none';
    $('rival-strip').innerHTML = '';

    if (mode === 'race') {
        $('life-container').style.display = 'block'; setLives(CFG.LIVES);
        $('timer-container').style.display = 'inline-flex'; $('timer-value').innerText = CFG.TIME_SECONDS;
        $('timer-container').classList.remove('low');
        timerId = setInterval(tickTimer, 1000);
    } else if (mode === 'practice') {
        $('life-container').style.display = 'none';
        $('timer-container').style.display = 'none';
    } else {
        $('life-container').style.display = 'none';
        $('timer-container').style.display = 'none';
        rivalTick = setInterval(renderRivals, 450);
    }
    KAMPAI.sound.unlock();
    KAMPAI.sound.setBgmIntensity(0);
    KAMPAI.sound.bgmStart();
    nextRound();
}

function restartGame() {
    if (vs && typeof vs.leave === 'function') vs.leave();
    startGame(lastSoloMode || 'race', null);
}

function finishTest() {
    if (isGameOver && !active) return;
    isGameOver = false;
    active = true;
    endGame(false);
}

function goHomeClean() {
    if (vs && typeof vs.leave === 'function') vs.leave();
    clearTimers();
    active = false;
    pendingNextQ = false;
    KAMPAI.sound.stopSpeak();
    KAMPAI.sound.bgmStop();
    KAMPAI.goHome();
}

function tickTimer() {
    if (!active || isGameOver || mode !== 'race' || document.hidden) return;
    timeLeft = Math.max(0, timeLeft - 1);
    $('timer-value').innerText = timeLeft;
    $('timer-container').classList.toggle('low', timeLeft <= 10);
    if (timeLeft <= 0) {
        KAMPAI.sound.timeUp();
        endGame(false);
    }
}

function endGame(fromVersusEnd) {
    if (isGameOver) return;
    isGameOver = true;
    active = false;
    locked = true;
    pendingNextQ = false;
    clearTimers();
    KAMPAI.sound.stopSpeak();
    KAMPAI.sound.bgmStop();
    $('rival-strip').style.display = 'none';
    if (fromVersusEnd === true) return;
    if (vs && typeof vs.finish === 'function' && vs.finish(score, { correct })) return;

    const isWin = correct >= 5;
    if (isWin && typeof KAMPAI.sound.victory === 'function') KAMPAI.sound.victory();
    else KAMPAI.sound.gameOver();
    if (window.KampaiJuice && isWin) {
        KampaiJuice.feedback('large', { x: window.innerWidth / 2, y: window.innerHeight / 3, text: 'นักทดลองเก่ง!', color: '#fde047', flashColor: '#38bdf8' });
    }
    const elapsedMs = startedAt ? Math.max(0, Date.now() - startedAt) : 0;
    KAMPAI.submitScore(score, { mode: mode === 'race' ? 'normal' : 'practice', correct, total, maxStreak, elapsedMs });
    $('over-title').textContent = isWin ? 'ยอดเยี่ยม! 🪣' : 'จบเกม! 🪣';
    $('final-score').innerText = score;
    const acc = total ? Math.round((correct / total) * 100) : 0;
    $('go-summary').innerText = `ตอบถูก ${correct}/${total} (${acc}%) · ติดต่อกันดีสุด ${maxStreak}`
        + (mode === 'practice' ? ' · (โหมดฝึก)' : '');
    $('gameover-screen').style.display = 'flex';
    renderLeaderboard('score-list-gameover');
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        if (revealId) {
            clearTimeout(revealId);
            revealId = 0;
            if (active && locked && !isGameOver) pendingNextQ = true;
        }
        KAMPAI.sound.stopSpeak();
        KAMPAI.sound.bgmStop();
    } else if (active && !isGameOver) {
        KAMPAI.sound.bgmStart();
        if (pendingNextQ) {
            pendingNextQ = false;
            revealId = setTimeout(lives <= 0 && mode === 'race' ? () => endGame(false) : nextRound, 200);
        }
    }
});

window.addEventListener('keydown', (e) => {
    if (!active || isGameOver || locked) return;
    if (e.key === 'ArrowLeft')  { e.preventDefault(); answer(false); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); answer(true); }
});

window.addEventListener('beforeunload', () => {
    clearTimers();
    KAMPAI.sound.stopSpeak();
    KAMPAI.sound.bgmStop();
});
