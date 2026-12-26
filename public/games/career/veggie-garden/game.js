/* game.js — "สวนผักพอเพียง" (Core v2 + KampaiJuice + KampaiVersus 3 modes) */

const CFG = window.GAME_CONFIG;
const DATA = window.GAME_DATA;
KAMPAI.setSlug(CFG.SLUG);

const $ = (id) => document.getElementById(id);
function escHtml(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

/* ═══ ข้อมูลนักเรียน + leaderboard ═══ */
function renderPlayer() {
    const s = KAMPAI.student, st = KAMPAI.stats;
    if (!s) return;
    const av = s.photoUrl ? `<img src="${escHtml(s.photoUrl)}" alt="">` : `<div class="pc-init">${escHtml((s.displayName || '?')[0])}</div>`;
    const best = st ? ` · <span class="pc-best">สถิติ ${(st.personalBest || 0).toLocaleString()}</span>` : '';
    $('player-chip').innerHTML = av + `<span>${escHtml(s.displayName || '')}${best}</span>`;
    const cs = $('player-chip-start');
    cs.innerHTML = av + `<span>${escHtml(s.displayName || '')}${best}</span>`;
    cs.style.display = 'flex';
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

KAMPAI.onReady(function () {
    renderPlayer();
    renderMyStats();
    renderLeaderboard('score-list');
    KAMPAI.sound.mountToggles();
    KAMPAI.sound.defaultBgm(CFG.BGM || 'cheerful');
});

/* ═══ Rival Strip & Versus ═══ */
let vs = null, fromVersusEnd = false, singleMode = true, lastRivalKey = '';
function updateRivalStrip(list) {
    const el = $('rival-strip');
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
        rankBy: 'correct',
        duration: CFG.ONLINE_DURATION,
        title: 'สวนผักพอเพียง',
        onPlay: function (ctx) {
            singleMode = false;
            fromVersusEnd = false;
            startGame('online', ctx && ctx.rng);
        },
        onEnd: function () {
            fromVersusEnd = true;
            isGameOver = true;
            locked = true;
            started = false;
            clearTimers();
            KampaiJuice.reset();
            KAMPAI.sound.stopSpeak();
            KAMPAI.sound.bgmStop();
            $('gameover').classList.remove('on');
        },
        onOpponent: updateRivalStrip
    });
    return vs;
}
function openOnline() {
    KAMPAI.sound.unlock();
    ensureVersus().openMenu();
}

/* ═══ GAME LOGIC — สวนผักพอเพียง ═══ */
let mode = 'race', score = 0, lives = CFG.LIVES, roundStreak = 0, maxStreak = 0, roundsDone = 0, correctCount = 0;
let crop = null, N = 0, nextExpected = 1, mistakesThisRound = 0, lastCropIdx = -1;
let started = false, isGameOver = false, locked = false, isPaused = false;
let roundRemainingMs = 0, ROUND_BONUS_MS = 16000, lastFrameTs = 0, rafId = 0;
let startedAt = 0, pausedAt = 0, pausedTotalMs = 0;
let nextTimer = 0, pendingNextFn = null, pendingNextEndAt = 0;
let popTimer = 0, bumpTimer = 0, growTimer = 0;
let qrand = Math.random;

function clearTimers() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (nextTimer) { clearTimeout(nextTimer); nextTimer = 0; }
    if (popTimer) { clearTimeout(popTimer); popTimer = 0; }
    if (bumpTimer) { clearTimeout(bumpTimer); bumpTimer = 0; }
    if (growTimer) { clearTimeout(growTimer); growTimer = 0; }
    pendingNextFn = null; pendingNextEndAt = 0;
}
function scheduleNext(ms, fn) {
    if (nextTimer) { clearTimeout(nextTimer); nextTimer = 0; }
    pendingNextFn = fn;
    pendingNextEndAt = Date.now() + ms;
    if (isPaused) return;
    nextTimer = setTimeout(() => {
        nextTimer = 0;
        const cb = pendingNextFn;
        pendingNextFn = null; pendingNextEndAt = 0;
        if (!isGameOver && !fromVersusEnd && started && cb) cb();
    }, ms);
}

function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = (qrand() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}
function comboMult() { return Math.min(CFG.COMBO_MAX, 1 + Math.floor(roundStreak / CFG.COMBO_STEP)); }
function updateCombo() {
    const b = $('combo-badge');
    const m = comboMult();
    if (roundStreak >= 1 && m > 1) {
        b.textContent = `🔥 x${m} · ${roundStreak} ต้น`;
        b.classList.add('on', 'bump');
        if (bumpTimer) clearTimeout(bumpTimer);
        bumpTimer = setTimeout(() => { bumpTimer = 0; b.classList.remove('bump'); }, 120);
    } else b.classList.remove('on');
}
function setScore(n) {
    score = Math.max(0, Math.round(n));
    $('score-value').textContent = score;
    const w = $('score-container');
    w.classList.add('pop');
    if (popTimer) clearTimeout(popTimer);
    popTimer = setTimeout(() => { popTimer = 0; w.classList.remove('pop'); }, 150);
}
function setLives(n) {
    lives = Math.max(0, n);
    let s = ''; for (let i = 0; i < CFG.LIVES; i++) s += (i < lives) ? '❤️' : '🖤';
    $('life-container').textContent = s;
    if (lives <= 0 && mode === 'race') endGame();
}
function flash(msg, good) { const f = $('feedback'); f.textContent = msg; f.className = good ? 'good' : 'bad'; }
function setNextHint() { $('next-n').textContent = nextExpected; }
function growTo(done) {
    const g = $('growth');
    g.textContent = (done >= N) ? crop.icon : DATA.GROWTH[Math.min(done, DATA.GROWTH.length - 1)];
    g.classList.add('pop');
    if (growTimer) clearTimeout(growTimer);
    growTimer = setTimeout(() => { growTimer = 0; g.classList.remove('pop'); }, 200);
}

function pickCrop() {
    let i = (qrand() * DATA.CROPS.length) | 0;
    if (i === lastCropIdx) i = (i + 1) % DATA.CROPS.length;
    lastCropIdx = i;
    return DATA.CROPS[i];
}

function chooseMode(m) {
    KAMPAI.sound.unlock();
    if (vs && typeof vs.leave === 'function') vs.leave(false);
    singleMode = true;
    fromVersusEnd = false;
    startGame(m, null);
}

function startGame(m, rng) {
    clearTimers();
    KampaiJuice.reset();
    KAMPAI.sound.stopSpeak();
    KAMPAI.beginRound();
    mode = m || 'race';
    qrand = (mode === 'online' && typeof rng === 'function') ? rng : Math.random;
    started = true; isGameOver = false; isPaused = false;
    pausedAt = 0; pausedTotalMs = 0; startedAt = Date.now();
    score = 0; lives = CFG.LIVES; roundStreak = 0; maxStreak = 0; roundsDone = 0; correctCount = 0; lastCropIdx = -1;
    lastRivalKey = '';
    const rs = $('rival-strip');
    if (rs) { rs.innerHTML = ''; rs.classList.remove('on'); }
    const kr = $('kampai-result');
    if (kr) kr.innerHTML = '';
    $('start').classList.remove('on');
    $('gameover').classList.remove('on');
    $('play').classList.add('on');
    $('player-chip').style.display = KAMPAI.student ? 'flex' : 'none';
    if (mode === 'race') { $('life-container').style.display = 'block'; $('timer-wrap').classList.add('on'); }
    else { $('life-container').style.display = 'none'; $('timer-wrap').classList.remove('on'); }
    setScore(0); setLives(CFG.LIVES); updateCombo();
    KAMPAI.sound.setBgmIntensity(0);
    KAMPAI.sound.bgmStart();
    newRound();
}

function restartGame() {
    chooseMode(mode === 'practice' ? 'practice' : 'race');
}

function goHomeSafe() {
    clearTimers();
    KampaiJuice.reset();
    KAMPAI.sound.stopSpeak();
    KAMPAI.sound.bgmStop();
    if (vs && typeof vs.leave === 'function') vs.leave(false);
    KAMPAI.goHome();
}

function finishForTest() {
    if (!started) chooseMode('race');
    endGame();
}

function newRound() {
    if (isGameOver || fromVersusEnd) return;
    locked = false;
    crop = pickCrop();
    N = crop.steps.length;
    nextExpected = 1; mistakesThisRound = 0;
    ROUND_BONUS_MS = 4000 + N * 2800;
    roundRemainingMs = ROUND_BONUS_MS;
    $('crop-tag').textContent = '🌱 กำลังปลูก: ' + crop.icon + ' ' + crop.crop;
    growTo(0);
    setNextHint();
    $('feedback').textContent = ''; $('feedback').className = '';

    const track = $('track');
    track.innerHTML = '';
    for (let i = 1; i <= N; i++) {
        const slot = document.createElement('div');
        slot.className = 'slot'; slot.id = 'slot-' + i;
        slot.innerHTML = `<span class="sn">${i}</span>`;
        track.appendChild(slot);
    }

    const pool = $('pool');
    pool.innerHTML = '';
    const order = shuffled(crop.steps.map((s, i) => ({ e: s.e, name: s.name, ord: i + 1 })));
    order.forEach((s) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'card';
        b.dataset.step = s.ord;
        b.onclick = () => tapCard(s.ord, b);
        b.innerHTML = `<span class="emo">${escHtml(s.e)}</span><span class="lab">${escHtml(s.name)}</span>`;
        pool.appendChild(b);
    });

    if (mode === 'race') {
        $('timer-bar').style.width = '100%';
        lastFrameTs = performance.now();
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(tickTimer);
    }
}

function tickTimer(now) {
    rafId = 0;
    if (mode !== 'race' || locked || isPaused || isGameOver || fromVersusEnd) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastFrameTs) / 1000));
    lastFrameTs = now;
    roundRemainingMs = Math.max(0, roundRemainingMs - dt * 1000);
    const frac = ROUND_BONUS_MS > 0 ? roundRemainingMs / ROUND_BONUS_MS : 0;
    $('timer-bar').style.width = (frac * 100) + '%';
    if (roundRemainingMs > 0) rafId = requestAnimationFrame(tickTimer);
}

function tapCard(stepN, btn) {
    if (locked || isGameOver || fromVersusEnd || isPaused) return;
    if (btn.classList.contains('done')) return;
    const r = btn.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;

    if (stepN === nextExpected) {
        btn.classList.add('done');
        const o = document.createElement('span'); o.className = 'order'; o.textContent = nextExpected; btn.appendChild(o);
        const slot = $('slot-' + nextExpected);
        const step = crop.steps[stepN - 1];
        if (slot) { slot.classList.add('filled'); slot.innerHTML = `<span class="sn">${nextExpected}</span><span class="se">${escHtml(step.e)}</span><span class="sr">${escHtml(step.name)}</span>`; }
        KAMPAI.sound.correct();
        correctCount++;
        setScore(score + CFG.STEP_POINTS);
        KampaiJuice.feedback('small', { x: cx, y: cy, color: '#a3e635', text: `+${CFG.STEP_POINTS}`, targetEl: btn });
        nextExpected++;
        growTo(nextExpected - 1);
        setNextHint();
        flash('ถูกต้อง! ปลูกต่อ ✓', true);
        if (nextExpected > N) roundComplete();
    } else {
        btn.classList.add('bad');
        setTimeout(() => btn.classList.remove('bad'), 420);
        KAMPAI.sound.wrong();
        KampaiJuice.shakeElement(btn, 0.35);
        flash('ยังไม่ใช่ — ขั้นที่ ' + nextExpected + ' ต้องทำก่อน', false);
        if (mode === 'race') { mistakesThisRound++; setLives(lives - 1); }
    }
}

function roundComplete() {
    locked = true;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    roundsDone++;
    let bonus = CFG.ROUND_BONUS;
    if (mode === 'race' && ROUND_BONUS_MS > 0) {
        bonus += Math.round((roundRemainingMs / ROUND_BONUS_MS) * CFG.TIME_BONUS_MAX);
    }
    if (mistakesThisRound === 0) { roundStreak++; maxStreak = Math.max(maxStreak, roundStreak); }
    else roundStreak = 0;
    const mult = comboMult();
    bonus *= mult;
    setScore(score + bonus);
    updateCombo();
    growTo(N);
    KAMPAI.sound.setBgmIntensity(Math.min(1, roundStreak / 4));
    if (roundStreak >= 2) KAMPAI.sound.streak(roundStreak);
    const gr = $('growth').getBoundingClientRect();
    KampaiJuice.feedback('large', { x: gr.left + gr.width / 2, y: gr.top + gr.height / 2, color: '#fde047', text: `+${bonus}`, targetEl: $('growth') });
    flash(`เยี่ยม! เก็บเกี่ยว ${crop.icon} +${bonus}` + (mult > 1 ? ` (x${mult})` : ''), true);
    if (!singleMode && vs) vs.report(score, { correct: roundsDone });
    scheduleNext(1050, newRound);
}

function endGame() {
    if (fromVersusEnd || isGameOver) return;
    if (vs && typeof vs.finish === 'function' && vs.finish(score, { correct: roundsDone })) return;
    isGameOver = true; locked = true; started = false;
    clearTimers();
    KAMPAI.sound.stopSpeak();
    KAMPAI.sound.bgmStop();
    if (roundsDone >= 2 || score >= 60) { KAMPAI.sound.victory(); $('go-title').textContent = 'เก็บเกี่ยวเก่งมาก! 🌾'; }
    else { KAMPAI.sound.gameOver(); $('go-title').textContent = 'จบเกม! 🌾'; }
    const elapsedSec = Math.max(0, Math.round((Date.now() - startedAt - pausedTotalMs) / 1000));
    if (mode === 'race') KAMPAI.submitScore(score, { mode: 'normal', rounds: roundsDone, maxStreak, durationSec: elapsedSec });
    $('play').classList.remove('on');
    $('timer-wrap').classList.remove('on');
    $('final-score').textContent = score;
    $('final-detail').textContent = `ปลูกครบ ${roundsDone} ต้น · ดีที่สุด ${maxStreak} ต้นติด`
        + (mode === 'practice' ? ' · (โหมดฝึก ไม่นับอันดับ)' : '');
    $('gameover').classList.add('on');
    renderLeaderboard('score-list-gameover');
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        if (!started || isGameOver || isPaused) return;
        isPaused = true;
        pausedAt = Date.now();
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        if (nextTimer) { clearTimeout(nextTimer); nextTimer = 0; }
        KAMPAI.sound.stopSpeak();
        KAMPAI.sound.bgmStop();
    } else if (isPaused) {
        isPaused = false;
        pausedTotalMs += Math.max(0, Date.now() - pausedAt);
        pausedAt = 0;
        if (!started || isGameOver || fromVersusEnd) return;
        KAMPAI.sound.bgmStart();
        if (pendingNextFn) {
            const rem = Math.max(100, pendingNextEndAt - Date.now());
            const cb = pendingNextFn;
            scheduleNext(rem, cb);
        } else if (mode === 'race' && !locked) {
            lastFrameTs = performance.now();
            rafId = requestAnimationFrame(tickTimer);
        }
    }
});

function cleanupBeforeExit() {
    clearTimers();
    KampaiJuice.reset();
    KAMPAI.sound.stopSpeak();
    KAMPAI.sound.bgmStop();
    if (vs && typeof vs.leave === 'function') vs.leave(false);
}
window.addEventListener('beforeunload', cleanupBeforeExit);
window.addEventListener('pagehide', cleanupBeforeExit);
