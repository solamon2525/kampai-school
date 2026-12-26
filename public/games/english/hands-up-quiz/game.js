/* game.js — เกม AR "ยกมือตอบ" (KampaiAR hands + KampaiJuice + KampaiVersus + English TTS) */
(function () {
    'use strict';
    var CFG = window.GAME_CONFIG, DATA = window.GAME_DATA;
    var $ = function (id) { return document.getElementById(id); };
    var ZONE_IDX = { left: 0, both: 1, right: 2 };
    var ZONE_EL = { left: 'zoneLeft', both: 'zoneCenter', right: 'zoneRight' };
    var COLS = ['left', 'both', 'right'];
    var isTestMode = /[?&]kampai_test=1\b/.test(location.search || '');

    KAMPAI.setSlug(CFG.SLUG);
    KAMPAI.sound.mountToggles();
    KAMPAI.sound.defaultBgm(CFG.BGM || 'cheerful');

    var ST = {
        score: 0, correct: 0, streak: 0, round: 0, questions: [],
        timer: null, nextTimer: null, sec: 0, startedAt: 0,
        roundLocked: true, started: false, paused: false, finished: false
    };
    var ar = null;
    var qrand = Math.random;
    var lastRivalKey = '';
    var fromVersusEnd = false;

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function setIntensity(v) {
        if (KAMPAI.sound && typeof KAMPAI.sound.setBgmIntensity === 'function') {
            KAMPAI.sound.setBgmIntensity(Math.max(0, Math.min(1, v)));
        }
    }

    function extractWord(qObj) {
        if (!qObj) return '';
        if (qObj.speak) return String(qObj.speak);
        var parts = String(qObj.q || '').split('=');
        return (parts[0] || '').trim();
    }

    function updateRivals(list) {
        var el = $('rival-strip');
        if (!el) return;
        var rivals = (Array.isArray(list) ? list : []).filter(function (o) { return o && !o.me; });
        if (!rivals.length) {
            if (lastRivalKey !== '') { el.innerHTML = ''; el.classList.remove('on'); lastRivalKey = ''; }
            return;
        }
        var key = rivals.map(function (o) { return (o.name || '') + ':' + (o.v != null ? o.v : (o.score || 0)); }).join('|');
        if (key === lastRivalKey) return;
        lastRivalKey = key;
        el.innerHTML = rivals.map(function (o) {
            var val = o.v != null ? o.v : (o.score || 0);
            return '<span class="rv-chip">⚔️ ' + esc(o.name || 'คู่แข่ง') + ': ' + esc(val) + '</span>';
        }).join('');
        el.classList.add('on');
    }

    var vs = KampaiVersus.create({
        duration: Math.max(60, (CFG.ROUNDS || 8) * 10),
        title: 'ยกมือตอบ (AR)',
        rankBy: 'score',
        onPlay: function (ctx) {
            cleanupTimers();
            stopCamera();
            qrand = (ctx && ctx.rng) ? ctx.rng : Math.random;
            startGame(qrand);
        },
        onEnd: function () {
            fromVersusEnd = true;
            ST.roundLocked = true;
            ST.started = false;
            cleanupTimers();
            stopCamera();
            KAMPAI.sound.bgmStop();
            fromVersusEnd = false;
        },
        onOpponent: updateRivals
    });

    function renderPlayer() {
        var s = KAMPAI.student, stt = KAMPAI.stats, chip = $('player-chip');
        if (!s || !chip) return;
        var av = s.photoUrl ? '<img src="' + esc(s.photoUrl) + '" alt="">' : '<div class="ini">' + esc((s.displayName || '?')[0]) + '</div>';
        var best = stt ? ' · <b style="color:#fbbf24">สถิติ ' + (stt.personalBest || 0) + '</b>' : '';
        chip.innerHTML = av + '<span>' + esc(s.displayName) + best + '</span>';
        chip.style.display = 'flex';
    }
    function renderLeaderboard() {
        var rows = KAMPAI.leaderboard || [], box = $('lbBox'), list = $('lbList');
        if (!rows.length) { box.style.display = 'none'; return; }
        var medals = ['🥇', '🥈', '🥉'];
        list.innerHTML = rows.slice(0, 5).map(function (r) {
            return '<li class="' + (r.isMe ? 'me' : '') + '"><span class="lb-rank">' + (medals[r.rank - 1] || r.rank) + '</span>' +
                '<span class="lb-name">' + esc(r.displayName) + (r.isMe ? ' (คุณ)' : '') + '</span>' +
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
        var icon = ar && ar.mode === 'camera' ? '🎥 ยกมือตอบ' : '✋ แตะ';
        $('status-tag').textContent = icon + (ST.sec > 0 ? ' · ⏱ ' + ST.sec + 's' : '');
    }

    function cleanupTimers() {
        if (ST.timer) { clearInterval(ST.timer); ST.timer = null; }
        if (ST.nextTimer) { clearTimeout(ST.nextTimer); ST.nextTimer = null; }
    }
    function stopCamera() {
        if (ar && typeof ar.stop === 'function') {
            try { ar.stop(); } catch (e) {}
        }
        var vid = $('arVideo');
        if (vid && vid.srcObject) {
            try {
                if (typeof vid.srcObject.getTracks === 'function') {
                    vid.srcObject.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
                }
            } catch (e) {}
            try { vid.srcObject = null; } catch (e) {}
        }
    }

    function buildAR() {
        return KampaiAR.create({
            video: '#arVideo', canvas: '#arCanvas',
            detector: CFG.DETECTOR, mode: CFG.MODE, zones: CFG.ZONES, holdMs: CFG.HOLD_MS, tuning: CFG.TUNING,
            onZone: function (zone) {
                COLS.forEach(function (z) { $(ZONE_EL[z]).classList.toggle('active-zone', z === zone); });
            },
            onHoldProgress: function (zone, pct) {
                if (!zone || !ZONE_EL[zone]) return;
                var fill = $(ZONE_EL[zone]).querySelector('.zone-fill');
                if (fill) fill.style.width = (pct * 100) + '%';
            },
            onCommit: function (zone) { commitAnswer(zone); },
            onStatus: function () { setStatus(); }
        });
    }

    function shuffle(arr, rnd) {
        var r = rnd || Math.random;
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(r() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function speakCurrent() {
        var q = ST.questions[ST.round];
        var w = extractWord(q);
        if (!w) return;
        try { KAMPAI.sound.speak(w, 'en-US'); } catch (e) {}
    }

    function startGame(rng) {
        cleanupTimers();
        qrand = (typeof rng === 'function') ? rng : Math.random;
        ST.score = 0; ST.correct = 0; ST.streak = 0; ST.round = 0;
        ST.started = true; ST.paused = false; ST.finished = false; ST.startedAt = Date.now();
        ST.questions = shuffle(DATA.questions, qrand).slice(0, CFG.ROUNDS);
        $('scorePill').textContent = '⭐ 0';
        var rs = $('kampai-result'); if (rs) rs.innerHTML = '';
        updateRivals([]);
        KAMPAI.beginRound();
        if (window.KampaiJuice && KampaiJuice.reset) KampaiJuice.reset();
        KAMPAI.sound.unlock();
        setIntensity(0.25);
        showScreen('gameScreen');

        if (!ar) ar = buildAR();
        var beginPlay = function () {
            $('loading').classList.remove('on');
            if (!ST.started) return;
            KAMPAI.sound.bgmStart();
            loadRound();
        };

        if (isTestMode) {
            stopCamera();
            beginPlay();
            return;
        }

        $('loading').classList.add('on');
        ar.start().then(beginPlay, beginPlay);
    }

    function loadRound() {
        var q = ST.questions[ST.round];
        if (!q) { finishGame(); return; }
        ST.roundLocked = false;
        $('question').textContent = q.q;
        $('roundPill').textContent = 'ข้อ ' + (ST.round + 1) + '/' + ST.questions.length;
        COLS.forEach(function (z, i) {
            var el = $(ZONE_EL[z]);
            el.classList.remove('active-zone', 'correct', 'wrong');
            el.querySelector('.choice').textContent = q.choices[i];
            el.querySelector('.zone-fill').style.width = '0%';
        });
        var pct = ST.round / Math.max(1, ST.questions.length);
        setIntensity(pct >= 0.7 ? 0.9 : pct >= 0.35 ? 0.55 : 0.25);
        speakCurrent();
        if (ar) ar.setActive(true);
        startTimer();
    }

    function startTimer() {
        if (ST.timer) clearInterval(ST.timer);
        ST.sec = CFG.ROUND_SEC; setStatus();
        ST.timer = setInterval(function () {
            if (ST.paused || !ST.started) return;
            ST.sec--; setStatus();
            if (ST.sec <= 0) { clearInterval(ST.timer); ST.timer = null; commitAnswer(ar ? ar.zone : null); }
        }, 1000);
    }

    function commitAnswer(zone) {
        if (ST.roundLocked || !ST.started) return;
        ST.roundLocked = true;
        if (ar) ar.setActive(false);
        if (ST.timer) { clearInterval(ST.timer); ST.timer = null; }
        var bonusSec = Math.max(0, ST.sec);
        ST.sec = 0; setStatus();
        var q = ST.questions[ST.round];
        var idx = zone != null && ZONE_IDX[zone] != null ? ZONE_IDX[zone] : -1;
        var correct = idx === q.answer;
        var correctZone = COLS[q.answer];
        var correctEl = $(ZONE_EL[correctZone]);
        correctEl.classList.add('correct');
        if (zone && ZONE_EL[zone] && !correct) $(ZONE_EL[zone]).classList.add('wrong');
        var rect = correctEl.getBoundingClientRect ? correctEl.getBoundingClientRect() : { left: 180, top: 300, width: 100, height: 100 };
        var fx = rect.left + rect.width / 2, fy = rect.top + rect.height / 2;

        if (correct) {
            ST.correct++;
            ST.streak++;
            var pts = 100 + bonusSec * 5;
            ST.score += pts;
            $('scorePill').textContent = '⭐ ' + ST.score;
            KAMPAI.sound.correct();
            if (ST.streak >= 3 && typeof KAMPAI.sound.streak === 'function') KAMPAI.sound.streak(ST.streak);
            if (window.KampaiJuice) KampaiJuice.feedback(ST.streak >= 3 ? 'large' : 'medium', { color: '#34d399', flashColor: '#34d399', targetEl: $('scorePill'), text: '+' + pts, x: fx, y: fy });
            if (vs && typeof vs.report === 'function') vs.report(ST.score, { correct: ST.correct });
        } else {
            ST.streak = 0;
            KAMPAI.sound.wrong();
            if (window.KampaiJuice) KampaiJuice.feedback('small', { color: '#f87171', targetEl: $('question'), text: '✗', x: fx, y: fy });
        }

        var word = extractWord(q);
        if (word && typeof KAMPAI.sound.speakBilingual === 'function') {
            KAMPAI.sound.speakBilingual(word, q.choices[q.answer], { interrupt: false });
        }

        ST.nextTimer = setTimeout(function () {
            ST.round++;
            if (ST.round < ST.questions.length) loadRound(); else finishGame();
        }, 1600);
    }

    function finishGame() {
        if (ST.finished) return;
        ST.finished = true;
        ST.started = false;
        ST.roundLocked = true;
        cleanupTimers();
        stopCamera();
        try { KAMPAI.sound.stopSpeak(); } catch (e) {}
        KAMPAI.sound.bgmStop();
        if (!fromVersusEnd && vs && typeof vs.finish === 'function' && vs.finish(ST.score, { correct: ST.correct })) return;

        var total = ST.questions.length || CFG.ROUNDS;
        var won = ST.correct >= Math.ceil(total * 0.5);
        if (won && typeof KAMPAI.sound.victory === 'function') KAMPAI.sound.victory();
        else KAMPAI.sound.gameOver();
        if (window.KampaiJuice) KampaiJuice.feedback(won ? 'large' : 'small', { color: won ? '#fbbf24' : '#94a3b8' });

        var elapsedSec = Math.max(0, Math.round((Date.now() - (ST.startedAt || Date.now())) / 1000));
        $('resLogo').textContent = won ? '🏆' : '🎉';
        $('resTitle').textContent = won ? 'เก่งมาก!' : 'ลองอีกครั้งนะ!';
        $('final-score').textContent = ST.score;
        $('final-detail').textContent = 'ถูก ' + ST.correct + '/' + total + ' ข้อ · เวลา ' + elapsedSec + ' วินาที';
        showScreen('resultScreen');
        KAMPAI.submitScore(ST.score, { mode: 'normal', correct: ST.correct, total: total, elapsedSec: elapsedSec });
    }

    function cleanup() {
        cleanupTimers();
        ST.started = false;
        ST.roundLocked = true;
        stopCamera();
        try { KAMPAI.sound.stopSpeak(); } catch (e) {}
        KAMPAI.sound.bgmStop();
        if (window.KampaiJuice && KampaiJuice.reset) KampaiJuice.reset();
    }

    document.addEventListener('visibilitychange', function () {
        ST.paused = !!document.hidden;
    });

    $('startBtn').addEventListener('click', function () { startGame(Math.random); });
    $('restartBtn').addEventListener('click', function () { startGame(Math.random); });
    $('versusBtn').addEventListener('click', function () { cleanup(); KAMPAI.sound.unlock(); if (vs && vs.openMenu) vs.openMenu(); });
    $('listenBtn').addEventListener('click', speakCurrent);
    $('finishTestBtn').addEventListener('click', finishGame);
    COLS.forEach(function (z) {
        var el = $(ZONE_EL[z]);
        el.addEventListener('click', function () {
            if (!ST.roundLocked && ST.started) {
                if (ar && typeof ar.tap === 'function') ar.tap(z);
                else commitAnswer(z);
            }
        });
        el.addEventListener('keydown', function (e) {
            if ((e.key === 'Enter' || e.key === ' ') && !ST.roundLocked && ST.started) {
                e.preventDefault();
                if (ar && typeof ar.tap === 'function') ar.tap(z);
                else commitAnswer(z);
            }
        });
    });
    $('quitBtn').addEventListener('click', function () { cleanup(); if (vs && vs.leave) vs.leave(); KAMPAI.goHome(); });
    $('homeBtn').addEventListener('click', function () { cleanup(); if (vs && vs.leave) vs.leave(); KAMPAI.goHome(); });
    window.addEventListener('beforeunload', cleanup);
})();
