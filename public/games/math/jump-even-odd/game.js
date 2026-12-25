/* game.js — เกม AR "กระโดดเลขคู่-คี่" (gesture jump/squat + KAMPAI SDK + KampaiAR engine)
   ❗ ไม่มี camera code ที่นี่ — กล้อง/ตรวจจับ gesture อยู่ใน kampai-ar.js
   กระโดด → ตอบ 'jump' (เลขคู่) · ย่อตัว → ตอบ 'squat' (เลขคี่) · ไม่มีกล้อง = แตะปุ่ม */
(function () {
    'use strict';
    var CFG = window.GAME_CONFIG, DATA = window.GAME_DATA;
    var $ = function (id) { return document.getElementById(id); };
    var ACT = ['jump', 'squat'];
    var ACT_EL = { jump: 'panelJump', squat: 'panelSquat' };

    KAMPAI.setSlug(CFG.SLUG);
    KAMPAI.sound.mountToggles();
    KAMPAI.sound.defaultBgm(CFG.BGM || 'cheerful');

    var ST = { score: 0, round: 0, totalRounds: CFG.ROUNDS, correctCount: 0, streak: 0, currentQ: null, timer: null, nextTimer: null, sec: 0, roundLocked: true, started: false, finished: false };
    var ar = null;
    var mastery = null;
    var versusActive = false;
    var qrand = Math.random;

    var vs = window.KampaiVersus ? KampaiVersus.create({
        duration: 60,
        title: 'กระโดดเลขคู่-คี่ · ดวล',
        rankBy: 'score',
        onPlay: function (opts) {
            qrand = (opts && opts.rng) || Math.random;
            versusActive = true;
            startGame(true);
        },
        onEnd: function () {
            finishGame(true);
        }
    }) : null;

    function buildPool() {
        return (DATA.questions || []).map(function (q, idx) {
            var num = Number(String(q.q).replace(/[^\d]/g, '')) || 0;
            var last = num % 10;
            var isEven = q.answer === 'jump';
            var diff = num < 20 ? 1 : (num < 100 ? 2 : 3);
            return {
                id: 'jeo-' + idx + '-' + num,
                difficulty: diff,
                q: q.q,
                answer: q.answer,
                explain: num + ' ลงท้ายด้วย ' + last + ' → ' + (isEven ? 'หาร 2 ลงตัว เป็นเลขคู่ (กระโดด)' : 'หาร 2 เหลือเศษ 1 เป็นเลขคี่ (ย่อตัว)')
            };
        });
    }

    function renderPlayer() {
        var s = KAMPAI.student, stt = KAMPAI.stats, chip = $('player-chip');
        if (!s || !chip) return;
        var av = s.photoUrl ? '<img src="' + s.photoUrl + '" alt="">' : '<div class="ini">' + ((s.displayName || '?')[0]) + '</div>';
        var best = stt ? ' · <b style="color:#fbbf24">สถิติ ' + (stt.personalBest || 0) + '</b>' : '';
        chip.innerHTML = av + '<span>' + s.displayName + best + '</span>';
        chip.style.display = 'flex';
    }
    function renderLeaderboard() {
        var rows = KAMPAI.leaderboard || [], box = $('lbBox'), list = $('lbList');
        if (!rows.length) { box.style.display = 'none'; return; }
        var medals = ['🥇', '🥈', '🥉'];
        list.innerHTML = rows.slice(0, 5).map(function (r) {
            return '<li class="' + (r.isMe ? 'me' : '') + '"><span class="lb-rank">' + (medals[r.rank - 1] || r.rank) + '</span>' +
                '<span class="lb-name">' + r.displayName + (r.isMe ? ' (คุณ)' : '') + '</span>' +
                '<span class="lb-score">' + (r.personalBest || 0) + '</span></li>';
        }).join('');
        box.style.display = 'block';
    }
    KAMPAI.onReady(function () { renderPlayer(); renderLeaderboard(); });

    function showScreen(id) {
        var els = document.querySelectorAll('.screen');
        for (var i = 0; i < els.length; i++) els[i].classList.remove('active');
        $(id).classList.add('active');
    }
    function setStatus() {
        var icon = ar && ar.mode === 'camera' ? '🎥 กระโดด/ย่อ' : '✋ แตะ';
        $('status-tag').textContent = icon + (ST.sec > 0 ? ' · ⏱ ' + ST.sec + 's' : '');
    }
    // เอฟเฟกต์ตอบรับ gesture (เด้ง panel ที่เลือก)
    function flashPanel(action) {
        var el = $(ACT_EL[action]); if (!el) return;
        el.classList.add('pulse'); setTimeout(function () { el.classList.remove('pulse'); }, 250);
    }

    // ── AR engine (gesture mode — ไม่ใช้ zone/hold) ──
    function buildAR() {
        return KampaiAR.create({
            video: '#arVideo', canvas: '#arCanvas',
            detector: CFG.DETECTOR, holdMs: CFG.HOLD_MS, tuning: CFG.TUNING,
            onGesture: function (g) { if (!ST.roundLocked && (g === 'jump' || g === 'squat')) { flashPanel(g); commitAnswer(g); } },
            onStatus: function () { setStatus(); }
        });
    }

    async function startGame(skipCamera) {
        if (ST.timer) { clearInterval(ST.timer); ST.timer = null; }
        if (ST.nextTimer) { clearTimeout(ST.nextTimer); ST.nextTimer = null; }
        if (window.KampaiJuice && KampaiJuice.reset) KampaiJuice.reset();
        showScreen('gameScreen');
        $('loading').classList.add('on');
        $('explainPill').style.display = 'none';
        $('kampai-result').innerHTML = '';
        KAMPAI.sound.unlock();
        if (typeof KAMPAI.beginRound === 'function') KAMPAI.beginRound();
        ST.score = 0; ST.round = 0; ST.correctCount = 0; ST.streak = 0; ST.started = true; ST.finished = false;
        var pool = buildPool();
        ST.totalRounds = Math.min(CFG.ROUNDS, pool.length);
        mastery = (window.KampaiEngines && typeof window.KampaiEngines.createMasteryLoop === 'function')
            ? window.KampaiEngines.createMasteryLoop({ items: pool, roundSize: ST.totalRounds, rng: qrand, maxRetries: versusActive ? 0 : 2, feverThreshold: 4 })
            : null;
        if (!skipCamera) {
            if (!ar) ar = buildAR();
            try { await ar.start(); } catch (e) {}
        }
        if (ST.finished) return;
        $('loading').classList.remove('on');
        if (KAMPAI.sound.setBgmIntensity) KAMPAI.sound.setBgmIntensity(versusActive ? 0.45 : 0.25);
        KAMPAI.sound.bgmStart();
        $('scorePill').textContent = '⭐ 0';
        $('panelJump').querySelector('.p-label').textContent = CFG.ACTIONS.jump.label;
        $('panelSquat').querySelector('.p-label').textContent = CFG.ACTIONS.squat.label;
        loadRound();
    }
    function loadRound() {
        if (ST.finished) return;
        var q = mastery ? mastery.next() : DATA.questions[ST.round];
        if (!q) { finishGame(false); return; }
        ST.currentQ = q;
        ST.roundLocked = false;
        $('explainPill').style.display = 'none';
        var act = q.act || 1;
        if (KAMPAI.sound.setBgmIntensity) KAMPAI.sound.setBgmIntensity(act === 3 ? 0.9 : (act === 2 ? 0.55 : 0.25));
        $('question').textContent = (q._isRetry ? '🔁 ' : '') + q.q;
        $('roundPill').textContent = 'ข้อ ' + Math.min(ST.round + 1, ST.totalRounds) + '/' + ST.totalRounds;
        ACT.forEach(function (a) { $(ACT_EL[a]).classList.remove('correct', 'wrong'); });
        startTimer();
    }
    function startTimer() {
        if (ST.timer) clearInterval(ST.timer);
        ST.sec = CFG.ROUND_SEC; setStatus();
        ST.timer = setInterval(function () {
            ST.sec--; setStatus();
            if (ST.sec <= 0) { clearInterval(ST.timer); ST.timer = null; commitAnswer(null); }
        }, 1000);
    }

    function commitAnswer(action) {
        if (ST.roundLocked || ST.finished || !ST.currentQ) return;
        ST.roundLocked = true;
        if (ST.timer) { clearInterval(ST.timer); ST.timer = null; }
        var timeLeft = Math.max(0, ST.sec);
        ST.sec = 0; setStatus();
        var q = ST.currentQ;
        var correct = action === q.answer;
        var res = mastery ? mastery.record(q.id, correct) : null;
        $(ACT_EL[q.answer]).classList.add('correct');
        if (action && action !== q.answer) $(ACT_EL[action]).classList.add('wrong');
        if (correct) {
            ST.correctCount++;
            ST.streak = res ? res.streak : ST.streak + 1;
            var pts = 100 + timeLeft * 5;
            ST.score += pts;
            $('scorePill').textContent = '⭐ ' + ST.score;
            KAMPAI.sound.correct();
            if (ST.streak >= 2 && KAMPAI.sound.streak) KAMPAI.sound.streak(ST.streak);
            if (window.KampaiJuice) KampaiJuice.feedback(res && res.fever ? 'large' : 'medium', { color: '#34d399', targetEl: $(ACT_EL[q.answer]), text: '+' + pts, x: window.innerWidth * 0.5, y: window.innerHeight * 0.4 });
        } else {
            ST.streak = 0;
            KAMPAI.sound.wrong();
            if (window.KampaiJuice) KampaiJuice.feedback('small', { color: '#f87171', targetEl: $('question') });
            if (q.explain) {
                $('explainPill').textContent = '💡 ' + q.explain;
                $('explainPill').style.display = 'block';
            }
        }
        if (vs && typeof vs.report === 'function') vs.report(ST.score, { correct: ST.correctCount });
        ST.nextTimer = setTimeout(function () {
            if (ST.finished) return;
            ST.round++;
            if (mastery ? !mastery.isDone() : ST.round < ST.totalRounds) loadRound(); else finishGame(false);
        }, correct ? 1100 : 1800);
    }

    function finishGame(fromVersusEnd) {
        if (ST.finished) return;
        ST.finished = true;
        ST.roundLocked = true;
        if (ST.timer) { clearInterval(ST.timer); ST.timer = null; }
        if (ST.nextTimer) { clearTimeout(ST.nextTimer); ST.nextTimer = null; }
        ST.started = false;
        if (ar) ar.stop();
        KAMPAI.sound.bgmStop();
        if (fromVersusEnd) { versusActive = false; return; }
        if (vs && typeof vs.finish === 'function' && vs.finish(ST.score, { correct: ST.correctCount })) {
            versusActive = false;
            return;
        }
        if (ST.correctCount >= 3 && KAMPAI.sound.victory) KAMPAI.sound.victory();
        else if (KAMPAI.sound.gameOver) KAMPAI.sound.gameOver();
        else KAMPAI.sound.gameOver();
        if (window.KampaiJuice && ST.correctCount >= 3) KampaiJuice.feedback('large', { color: '#facc15', x: window.innerWidth * 0.5, y: window.innerHeight * 0.35 });
        showScreen('resultScreen');
        $('final-score').textContent = ST.score;
        $('final-detail').textContent = 'ตอบถูก ' + ST.correctCount + ' จาก ' + ST.totalRounds + ' ข้อ';
        KAMPAI.submitScore(ST.score, { mode: 'normal', correct: ST.correctCount });
    }

    function cleanup() {
        if (ST.timer) { clearInterval(ST.timer); ST.timer = null; }
        if (ST.nextTimer) { clearTimeout(ST.nextTimer); ST.nextTimer = null; }
        if (ar) ar.stop();
        if (window.KampaiJuice && KampaiJuice.reset) KampaiJuice.reset();
        KAMPAI.sound.bgmStop();
    }

    // ── ปุ่ม / fallback แตะ panel / exit ──
    $('startBtn').addEventListener('click', function () { versusActive = false; qrand = Math.random; startGame(false); });
    $('versusBtn').addEventListener('click', function () { if (vs) vs.openMenu(); });
    $('restartBtn').addEventListener('click', function () { versusActive = false; qrand = Math.random; startGame(true); });
    $('finishTestBtn').addEventListener('click', function () { finishGame(false); });
    ACT.forEach(function (a) {
        $(ACT_EL[a]).addEventListener('click', function () { if (!ST.roundLocked) { flashPanel(a); commitAnswer(a); } });
    });
    $('quitBtn').addEventListener('click', function () { cleanup(); KAMPAI.goHome(); });
    $('homeBtn').addEventListener('click', function () { cleanup(); KAMPAI.goHome(); });
    window.addEventListener('beforeunload', cleanup);
})();
