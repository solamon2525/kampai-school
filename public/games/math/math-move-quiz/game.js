/* game.js — ลอจิกเกม "ขยับตอบเลข" (อ่าน config/data + KAMPAI SDK + KampaiAR engine)
   กล้องจริงเต็มจอ + แผนคำตอบซ้าย/ขวา · เอียงตัวค้างจนแถบเต็ม · ไม่มีกล้อง → แตะแผง */
(function () {
    'use strict';
    var CFG = window.GAME_CONFIG, DATA = window.GAME_DATA;
    var $ = function (id) { return document.getElementById(id); };
    var SIDES = ['left', 'right'];
    var ZONE_EL = { left: 'panelLeft', right: 'panelRight' };

    KAMPAI.setSlug(CFG.SLUG);
    KAMPAI.sound.mountToggles();
    KAMPAI.sound.defaultBgm(CFG.BGM || 'cheerful');

    var ST = { score: 0, round: 0, questions: [], timer: null, feedbackTimer: null, sec: 0, roundLocked: true, started: false, correctCount: 0, wrongCount: 0, timeUpCount: 0, streak: 0, isVersus: false };
    var ar = null;
    var masteryLoop = null;
    var qrand = Math.random;
    var vs = window.KampaiVersus ? KampaiVersus.create({
        duration: (CFG.ROUNDS || 10) * 10,
        title: 'ขยับตอบเลข',
        rankBy: 'score',
        onPlay: function (info) {
            qrand = (info && info.rng) ? info.rng : Math.random;
            ST.isVersus = true;
            startGame(true);
        },
        onEnd: function () {
            finishGame(true);
        }
    }) : null;
    window.vs = vs;

    function showExplain(msg) {
        var el = $('explain-tag');
        if (!el) return;
        if (!msg) { el.style.display = 'none'; el.textContent = ''; }
        else { el.textContent = msg; el.style.display = 'block'; }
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
        var holdSec = Math.round((CFG.HOLD_MS || 4000) / 1000);
        var mode = ar && ar.mode === 'camera' ? '🎥 เอียงตัวค้าง ~' + holdSec + 'วิ' : '✋ แตะแผง';
        $('status-tag').textContent = mode + (ST.sec > 0 ? ' · ⏱ ' + ST.sec + 's' : '');
    }

    function stopAR() {
        if (ar) {
            ar.stop();
            ar = null;
        }
    }

    function buildAR() {
        return KampaiAR.create({
            video: '#arVideo', canvas: '#arCanvas',
            detector: CFG.DETECTOR, zones: CFG.ZONES, holdMs: CFG.HOLD_MS, tuning: CFG.TUNING,
            onZone: function (zone) {
                SIDES.forEach(function (z) { $(ZONE_EL[z]).classList.toggle('active-zone', z === zone); });
            },
            onHoldProgress: function (zone, pct) {
                SIDES.forEach(function (z) {
                    var el = $(ZONE_EL[z]);
                    var fill = el && el.querySelector('.hold-fill');
                    if (fill) fill.style.width = (z === zone ? pct * 100 : 0) + '%';
                });
            },
            onCommit: function (zone) { commitAnswer(zone); },
            onStatus: function () { setStatus(); }
        });
    }

    function shuffle(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(qrand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
        return a;
    }

    function resetPanels() {
        SIDES.forEach(function (z) {
            var el = $(ZONE_EL[z]);
            if (!el) return;
            el.classList.remove('active-zone', 'correct', 'wrong');
            var fill = el.querySelector('.hold-fill');
            if (fill) fill.style.width = '0%';
        });
    }

    async function startGame(fromVersus) {
        if (!fromVersus) { qrand = Math.random; ST.isVersus = false; }
        if (window.KAMPAI && typeof KAMPAI.beginRound === 'function') KAMPAI.beginRound();
        if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
        if (ST.feedbackTimer) { clearTimeout(ST.feedbackTimer); ST.feedbackTimer = null; }
        if (ST.timer) { clearInterval(ST.timer); ST.timer = null; }
        showExplain('');
        showScreen('gameScreen');
        $('loading').classList.add('on');
        KAMPAI.sound.unlock();
        stopAR();
        ar = buildAR();
        try {
            await ar.start();
        } catch (e) {
            console.warn('Camera failed, tap fallback:', e);
        }
        $('loading').classList.remove('on');
        if (typeof KAMPAI.sound.setBgmIntensity === 'function') KAMPAI.sound.setBgmIntensity(0);
        KAMPAI.sound.bgmStart();
        ST.score = 0;
        ST.round = 0;
        ST.correctCount = 0;
        ST.wrongCount = 0;
        ST.timeUpCount = 0;
        ST.streak = 0;
        ST.started = true;
        ST.questions = shuffle(DATA.questions).slice(0, CFG.ROUNDS);
        if (window.KampaiEngines && window.KampaiEngines.createMasteryLoop) {
            var seedItems = ST.questions.map(function (item, idx) {
                return Object.assign({ id: 'mq-' + idx, difficulty: idx < 3 ? 1 : idx < 8 ? 2 : 3, explain: item.q + ' คำตอบคือ ' + item.choices[item.answer] }, item);
            });
            masteryLoop = window.KampaiEngines.createMasteryLoop({
                items: seedItems,
                roundSize: seedItems.length,
                maxRetries: ST.isVersus ? 0 : 2,
                rng: qrand
            });
        } else {
            masteryLoop = null;
        }
        $('scorePill').textContent = '⭐ 0';
        loadRound();
    }

    function loadRound() {
        var q = masteryLoop ? masteryLoop.next() : ST.questions[ST.round];
        if (!q) { finishGame(false); return; }
        ST.currentQ = q;
        ST.roundLocked = false;
        showExplain('');
        if (q.act && typeof KAMPAI.sound.setBgmIntensity === 'function') {
            KAMPAI.sound.setBgmIntensity((q.act) >= 3 ? 0.9 : (q.act) === 2 ? 0.55 : 0.25);
        }
        $('question').textContent = q.q;
        $('roundPill').textContent = 'ข้อ ' + Math.min(ST.round + 1, ST.questions.length) + '/' + ST.questions.length;
        resetPanels();
        SIDES.forEach(function (z, i) {
            $(ZONE_EL[z]).querySelector('.choice').textContent = q.choices[i];
        });
        if (ar) ar.setActive(true);
        startTimer();
    }

    function startTimer() {
        if (ST.timer) clearInterval(ST.timer);
        ST.sec = CFG.ROUND_SEC;
        setStatus();
        ST.timer = setInterval(function () {
            ST.sec--;
            setStatus();
            if (ST.sec <= 0) {
                clearInterval(ST.timer);
                ST.timer = null;
                ST.timeUpCount++;
                KAMPAI.sound.timeUp();
                commitAnswer(null);
            }
        }, 1000);
    }

    function commitAnswer(zone) {
        if (ST.roundLocked) return;
        ST.roundLocked = true;
        if (ar) ar.setActive(false);
        if (ST.timer) { clearInterval(ST.timer); ST.timer = null; }

        var bonusPerSec = CFG.BONUS_PER_SEC != null ? CFG.BONUS_PER_SEC : 2;
        var baseScore = CFG.SCORE_BASE != null ? CFG.SCORE_BASE : 100;
        var bonus = Math.max(0, ST.sec) * bonusPerSec;
        ST.sec = 0;
        setStatus();

        var q = ST.currentQ || ST.questions[ST.round];
        if (!q) { finishGame(false); return; }
        var correctSide = SIDES[q.answer];
        var correct = zone === correctSide;

        resetPanels();
        $(ZONE_EL[correctSide]).classList.add('correct');
        if (zone && !correct) $(ZONE_EL[zone]).classList.add('wrong');

        if (correct) {
            ST.score += baseScore + bonus;
            ST.correctCount++;
            ST.streak++;
            if (masteryLoop && q.id) {
                var mRes = masteryLoop.record(q.id, true);
                if (typeof KAMPAI.sound.setBgmIntensity === 'function') {
                    KAMPAI.sound.setBgmIntensity(mRes.fever ? 0.95 : (mRes.act >= 3 ? 0.9 : (mRes.act === 2 ? 0.55 : 0.25)));
                }
            }
            $('scorePill').textContent = '⭐ ' + ST.score;
            showExplain('✓ ถูกต้อง! ' + (q.explain || ''));
            KAMPAI.sound.correct();
            if (ST.streak >= 3 && typeof KAMPAI.sound.streak === 'function') KAMPAI.sound.streak(ST.streak);
            if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
                KampaiJuice.feedback('medium', { color: '#22c55e', flashColor: '#22c55e', targetEl: $('scorePill'), x: window.innerWidth / 2, y: window.innerHeight * 0.35, text: '+' + (baseScore + bonus) });
            }
            if (vs) vs.report(ST.score, { correct: ST.correctCount });
        } else {
            ST.wrongCount++;
            ST.streak = 0;
            if (masteryLoop && q.id) masteryLoop.record(q.id, false);
            showExplain('✗ คำตอบที่ถูก: ' + q.choices[q.answer] + ' (' + q.q + ')');
            KAMPAI.sound.wrong();
            if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
                KampaiJuice.feedback('small', { color: '#ef4444', targetEl: $('question') });
            }
        }

        var pause = CFG.FEEDBACK_MS != null ? CFG.FEEDBACK_MS : 2200;
        if (ST.feedbackTimer) clearTimeout(ST.feedbackTimer);
        ST.feedbackTimer = setTimeout(function () {
            if (!ST.started) return;
            ST.round++;
            if (masteryLoop || ST.round < ST.questions.length) loadRound();
            else finishGame(false);
        }, pause);
    }

    function finishGame(fromVersusEnd) {
        if (ST.timer) { clearInterval(ST.timer); ST.timer = null; }
        if (ST.feedbackTimer) { clearTimeout(ST.feedbackTimer); ST.feedbackTimer = null; }
        ST.started = false;
        stopAR();
        KAMPAI.sound.bgmStop();
        if (fromVersusEnd) { ST.isVersus = false; return; }
        if (vs && typeof vs.finish === 'function' && vs.finish(ST.score, { correct: ST.correctCount })) return;
        ST.isVersus = false;
        if (ST.correctCount >= 5 && typeof KAMPAI.sound.victory === 'function') KAMPAI.sound.victory();
        else KAMPAI.sound.gameOver();
        if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
            KampaiJuice.feedback(ST.correctCount >= 5 ? 'large' : 'medium', { color: '#facc15', x: window.innerWidth / 2, y: window.innerHeight * 0.35 });
        }
        showScreen('resultScreen');
        $('final-score').textContent = ST.score;
        $('final-detail').textContent = 'จาก ' + (ST.questions.length || CFG.ROUNDS) + ' ข้อ · ถูก ' + ST.correctCount + ' · ผิด/หมดเวลา ' + ST.wrongCount;
        KAMPAI.submitScore(ST.score, {
            mode: 'normal',
            correct: ST.correctCount,
            wrong: ST.wrongCount,
            timeUp: ST.timeUpCount
        });
    }

    function cleanup() {
        if (ST.timer) { clearInterval(ST.timer); ST.timer = null; }
        if (ST.feedbackTimer) { clearTimeout(ST.feedbackTimer); ST.feedbackTimer = null; }
        stopAR();
        KAMPAI.sound.bgmStop();
        ST.started = false;
        ST.roundLocked = true;
    }

    $('startBtn').addEventListener('click', function () { startGame(false); });
    if ($('versusBtn')) $('versusBtn').addEventListener('click', function () { if (vs) vs.openMenu(); });
    if ($('finishTestBtn')) $('finishTestBtn').addEventListener('click', function () { finishGame(false); });
    $('restartBtn').addEventListener('click', function () {
        cleanup();
        startGame(false);
    });
    SIDES.forEach(function (z) {
        $(ZONE_EL[z]).addEventListener('click', function () {
            if (ar && !ST.roundLocked) ar.tap(z);
        });
    });
    $('quitBtn').addEventListener('click', function () { cleanup(); KAMPAI.goHome(); });
    $('homeBtn').addEventListener('click', function () { cleanup(); KAMPAI.goHome(); });
    window.addEventListener('beforeunload', cleanup);
})();
