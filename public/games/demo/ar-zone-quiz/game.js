(function () {
    'use strict';
    var CFG = window.GAME_CONFIG, DATA = window.GAME_DATA;
    var $ = function (id) { return document.getElementById(id); };
    var escHtml = function (v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    };
    var isTestMode = /(?:\?|&)kampai_test=1(?:&|$)/.test(location.search);
    var ZONE_IDX = { left: 0, center: 1, right: 2 };
    var ZONE_EL = { left: 'zoneLeft', center: 'zoneCenter', right: 'zoneRight' };
    var VERSUS_DURATION = 60;

    KAMPAI.setSlug(CFG.SLUG);

    var ST = {
        score: 0, correctCount: 0, streak: 0, maxStreak: 0,
        round: 0, questions: [], timeLeftMs: CFG.ROUND_SEC * 1000,
        roundLocked: true, started: false, paused: false, ended: false,
        singleMode: true, startedAt: 0
    };
    var ar = null;
    var qrand = Math.random;
    var rafId = 0, lastTs = 0, nextTimerId = 0, pendingNext = false, rivalCacheKey = '';
    var startSeq = 0;

    function clearTimers() {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        if (nextTimerId) { clearTimeout(nextTimerId); nextTimerId = 0; }
    }

    function stopVideoStream() {
        var v = $('arVideo');
        if (!v) return;
        try {
            var stream = v.srcObject;
            if (stream && typeof stream.getTracks === 'function') {
                stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) { /* */ } });
            }
            v.srcObject = null;
        } catch (e) { /* */ }
    }

    function teardownAR() {
        try {
            if (ar && typeof ar.stop === 'function') ar.stop();
        } catch (e) { /* */ }
        ar = null;
        stopVideoStream();
    }

    function stopMedia() {
        if (KAMPAI.sound && typeof KAMPAI.sound.stopSpeak === 'function') KAMPAI.sound.stopSpeak();
        if (KAMPAI.sound && typeof KAMPAI.sound.bgmStop === 'function') KAMPAI.sound.bgmStop();
    }

    function resetRivalStrip() {
        rivalCacheKey = '';
        var strip = $('rival-strip');
        if (strip) { strip.classList.remove('on'); strip.innerHTML = ''; }
    }

    function updateRivalStrip(list) {
        var strip = $('rival-strip');
        if (!strip) return;
        var rivals = Array.isArray(list) ? list.filter(function (o) { return o && !o.me; }) : [];
        if (!rivals.length) {
            if (rivalCacheKey !== '') { rivalCacheKey = ''; strip.classList.remove('on'); strip.innerHTML = ''; }
            return;
        }
        var key = rivals.map(function (o) {
            return (o.id || o.name) + ':' + (o.v != null ? o.v : (o.score || 0)) + ':' + (o.done ? 1 : 0);
        }).join('|');
        if (key === rivalCacheKey) return;
        rivalCacheKey = key;
        strip.innerHTML = rivals.slice(0, 3).map(function (o) {
            var val = o.v != null ? o.v : (o.score || 0);
            return '<span class="rival-pill">🏁 ' + escHtml(o.name || 'คู่แข่ง') + ': ' + escHtml(val) + (o.done ? ' ✓' : '') + '</span>';
        }).join('');
        strip.classList.add('on');
    }

    function shuffleWithRng(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(qrand() * (i + 1));
            var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
    }

    function syncCanvasSize() {
        var c = $('arCanvas');
        if (!c) return;
        var w = window.innerWidth || 360;
        var h = window.innerHeight || 640;
        if (c.width !== w || c.height !== h) {
            c.width = w;
            c.height = h;
        }
    }

    function renderPlayer() {
        var s = KAMPAI.student, stt = KAMPAI.stats, chip = $('player-chip');
        if (!s || !chip) return;
        var av = s.photoUrl ? '<img src="' + escHtml(s.photoUrl) + '" alt="">' : '<div class="ini">' + escHtml((s.displayName || '?')[0]) + '</div>';
        var best = stt ? ' · <b style="color:#fbbf24">สถิติ ' + Number(stt.personalBest || 0) + '</b>' : '';
        chip.innerHTML = av + '<span>' + escHtml(s.displayName || '') + best + '</span>';
        chip.style.display = 'flex';
    }

    function renderLeaderboard() {
        var rows = KAMPAI.leaderboard || [], box = $('lbBox'), list = $('lbList');
        if (!rows.length) { box.style.display = 'none'; return; }
        var medals = ['🥇', '🥈', '🥉'];
        list.innerHTML = rows.slice(0, 5).map(function (r) {
            return '<li class="' + (r.isMe ? 'me' : '') + '"><span class="lb-rank">' + (medals[r.rank - 1] || escHtml(r.rank)) + '</span>' +
                '<span class="lb-name">' + escHtml(r.displayName || '') + (r.isMe ? ' (คุณ)' : '') + '</span>' +
                '<span class="lb-score">' + Number(r.personalBest || 0) + '</span></li>';
        }).join('');
        box.style.display = 'block';
    }

    function showScreen(id) {
        var els = document.querySelectorAll('.screen');
        for (var i = 0; i < els.length; i++) els[i].classList.remove('active');
        $(id).classList.add('active');
    }

    function setStatus() {
        var icon = ar && ar.mode === 'camera' ? '🎥 กล้อง' : '✋ แตะ';
        var sec = Math.max(0, Math.ceil(ST.timeLeftMs / 1000));
        $('status-tag').textContent = icon + (sec > 0 ? ' · ⏱ ' + sec + 's' : '');
    }

    function buildAR() {
        return KampaiAR.create({
            video: '#arVideo', canvas: '#arCanvas',
            detector: CFG.DETECTOR, zones: CFG.ZONES, holdMs: CFG.HOLD_MS, tuning: CFG.TUNING,
            onZone: function (zone) {
                ['left', 'center', 'right'].forEach(function (z) { $(ZONE_EL[z]).classList.toggle('active-zone', z === zone); });
            },
            onHoldProgress: function (zone, pct) {
                var fill = $(ZONE_EL[zone]).querySelector('.zone-fill');
                if (fill) fill.style.width = (pct * 100) + '%';
            },
            onCommit: function (zone) { commitAnswer(zone); },
            onStatus: function () { setStatus(); }
        });
    }

    var vs = KampaiVersus.create({
        duration: VERSUS_DURATION,
        title: 'AR Zone Quiz',
        rankBy: 'correct',
        onPlay: function (info) {
            ST.singleMode = false;
            resetRivalStrip();
            startRound(info && info.rng);
        },
        onOpponent: function (list) { updateRivalStrip(list); },
        onEnd: function () {
            finishGame(true);
        }
    });

    function openVersus() {
        cleanup();
        if (KAMPAI.sound && typeof KAMPAI.sound.unlock === 'function') KAMPAI.sound.unlock();
        vs.openMenu();
    }

    function startSingle() {
        if (vs && typeof vs.leave === 'function') vs.leave();
        resetRivalStrip();
        ST.singleMode = true;
        startRound(Math.random);
    }

    function restartGame() {
        cleanup();
        if (vs && typeof vs.leave === 'function') vs.leave();
        resetRivalStrip();
        ST.singleMode = true;
        startRound(Math.random);
    }

    async function startRound(rng) {
        var mySeq = ++startSeq;
        clearTimers();
        teardownAR();
        if (KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
        if (KAMPAI.sound && typeof KAMPAI.sound.stopSpeak === 'function') KAMPAI.sound.stopSpeak();
        qrand = rng || Math.random;
        ST.score = 0; ST.correctCount = 0; ST.streak = 0; ST.maxStreak = 0;
        ST.round = 0; ST.paused = false; ST.ended = false; ST.roundLocked = true;
        ST.started = true; ST.startedAt = Date.now(); ST.timeLeftMs = CFG.ROUND_SEC * 1000;
        pendingNext = false;
        ST.questions = shuffleWithRng(DATA.questions).slice(0, CFG.ROUNDS);
        $('scorePill').textContent = '⭐ 0';
        showScreen('gameScreen');
        syncCanvasSize();
        KAMPAI.beginRound();
        if (KAMPAI.sound && typeof KAMPAI.sound.unlock === 'function') KAMPAI.sound.unlock();
        if (KAMPAI.sound && typeof KAMPAI.sound.setBgmIntensity === 'function') KAMPAI.sound.setBgmIntensity(0);
        if (KAMPAI.sound && typeof KAMPAI.sound.bgmStart === 'function') KAMPAI.sound.bgmStart();

        if (!isTestMode) {
            $('loading').classList.add('on');
            ar = buildAR();
            try { await ar.start(); } catch (e) { /* fallback to tap */ }
            $('loading').classList.remove('on');
            if (mySeq !== startSeq || ST.ended || !ST.started) {
                teardownAR();
                return;
            }
        } else {
            $('loading').classList.remove('on');
            ar = null;
        }
        loadRound();
    }

    function loadRound() {
        pendingNext = false;
        nextTimerId = 0;
        if (!ST.started || ST.ended || ST.paused) return;
        var q = ST.questions[ST.round];
        if (!q) { finishGame(false); return; }
        ST.roundLocked = false;
        $('question').textContent = q.q;
        $('roundPill').textContent = 'ข้อ ' + (ST.round + 1) + '/' + ST.questions.length;
        ['left', 'center', 'right'].forEach(function (z, i) {
            var el = $(ZONE_EL[z]);
            el.classList.remove('active-zone', 'correct', 'wrong');
            el.querySelector('.choice').textContent = q.choices[i];
            el.querySelector('.zone-fill').style.width = '0%';
        });
        if (ar && typeof ar.setActive === 'function') ar.setActive(true);
        ST.timeLeftMs = CFG.ROUND_SEC * 1000;
        setStatus();
        lastTs = performance.now();
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(tickTimer);
    }

    function tickTimer(now) {
        if (!ST.started || ST.ended || ST.paused || ST.roundLocked) { rafId = 0; return; }
        var dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
        lastTs = now;
        ST.timeLeftMs = Math.max(0, ST.timeLeftMs - dt * 1000);
        setStatus();
        if (ST.timeLeftMs <= 0) {
            if (KAMPAI.sound && typeof KAMPAI.sound.timeUp === 'function') KAMPAI.sound.timeUp();
            commitAnswer(ar ? ar.zone : null);
            return;
        }
        rafId = requestAnimationFrame(tickTimer);
    }

    function scheduleNextRound(delayMs) {
        if (nextTimerId) clearTimeout(nextTimerId);
        pendingNext = true;
        nextTimerId = setTimeout(function () {
            if (!ST.paused && ST.started && !ST.ended) {
                ST.round++;
                if (ST.round < ST.questions.length) loadRound(); else finishGame(false);
            }
        }, delayMs);
    }

    function commitAnswer(zone) {
        if (ST.roundLocked || ST.ended || !ST.started || ST.paused) return;
        ST.roundLocked = true;
        if (ar && typeof ar.setActive === 'function') ar.setActive(false);
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        var secBonus = Math.max(0, Math.ceil(ST.timeLeftMs / 1000));
        ST.timeLeftMs = 0;
        setStatus();

        var q = ST.questions[ST.round];
        var idx = zone != null && ZONE_IDX[zone] != null ? ZONE_IDX[zone] : -1;
        var isCorrect = idx === q.answer;
        var correctZone = ['left', 'center', 'right'][q.answer];
        $(ZONE_EL[correctZone]).classList.add('correct');
        if (zone && !isCorrect) $(ZONE_EL[zone]).classList.add('wrong');

        if (isCorrect) {
            ST.correctCount++;
            ST.streak++;
            ST.maxStreak = Math.max(ST.maxStreak, ST.streak);
            var pts = 100 + secBonus * 5;
            ST.score += pts;
            $('scorePill').textContent = '⭐ ' + ST.score;
            if (KAMPAI.sound && typeof KAMPAI.sound.correct === 'function') KAMPAI.sound.correct();
            if (ST.streak >= 2 && KAMPAI.sound && typeof KAMPAI.sound.streak === 'function') KAMPAI.sound.streak(ST.streak);
            if (KAMPAI.sound && typeof KAMPAI.sound.setBgmIntensity === 'function') KAMPAI.sound.setBgmIntensity(Math.min(1, ST.streak / 5));
            if (KampaiJuice && typeof KampaiJuice.feedback === 'function') {
                KampaiJuice.feedback(ST.streak >= 3 ? 'medium' : 'small', {
                    x: window.innerWidth / 2, y: window.innerHeight * 0.5, color: '#34d399', text: '+' + pts, targetEl: $('scorePill')
                });
            }
        } else {
            ST.streak = 0;
            if (KAMPAI.sound && typeof KAMPAI.sound.wrong === 'function') KAMPAI.sound.wrong();
            if (KAMPAI.sound && typeof KAMPAI.sound.setBgmIntensity === 'function') KAMPAI.sound.setBgmIntensity(0);
            if (KampaiJuice && typeof KampaiJuice.shakeElement === 'function') KampaiJuice.shakeElement($('question'));
        }
        if (vs && typeof vs.report === 'function') vs.report(ST.score, { correct: ST.correctCount, item: q.q });
        scheduleNextRound(1200);
    }

    function finishGame(fromVersusEnd) {
        if (ST.ended && !fromVersusEnd) return;
        startSeq++;
        ST.started = false; ST.ended = true; ST.roundLocked = true; pendingNext = false;
        clearTimers();
        teardownAR();
        stopMedia();
        resetRivalStrip();
        $('loading').classList.remove('on');
        if (fromVersusEnd) {
            $('resultScreen').classList.remove('active');
            return;
        }
        if (vs && typeof vs.finish === 'function' && vs.finish(ST.score, { correct: ST.correctCount })) {
            $('resultScreen').classList.remove('active');
            return;
        }
        var elapsedSec = Math.max(0, Math.round((Date.now() - ST.startedAt) / 1000));
        if (ST.correctCount >= Math.ceil(ST.questions.length / 2) && KAMPAI.sound && typeof KAMPAI.sound.victory === 'function') {
            KAMPAI.sound.victory();
        } else if (KAMPAI.sound && typeof KAMPAI.sound.gameOver === 'function') {
            KAMPAI.sound.gameOver();
        }
        if (KampaiJuice && typeof KampaiJuice.feedback === 'function' && ST.score > 0) {
            KampaiJuice.feedback('large', { x: window.innerWidth / 2, y: window.innerHeight * 0.35, color: '#fbbf24' });
        }
        showScreen('resultScreen');
        $('final-score').textContent = String(ST.score);
        $('final-detail').textContent = 'ถูก ' + ST.correctCount + '/' + ST.questions.length + ' ข้อ · ต่อเนื่องสูงสุด ' + ST.maxStreak + ' · ' + elapsedSec + ' วินาที';
        KAMPAI.submitScore(ST.score, { mode: 'normal', correct: ST.correctCount, maxStreak: ST.maxStreak, elapsedSec: elapsedSec });
    }

    function cleanup() {
        startSeq++;
        ST.started = false; ST.ended = true; ST.roundLocked = true; pendingNext = false;
        clearTimers();
        teardownAR();
        stopMedia();
        if (vs && typeof vs.leave === 'function') vs.leave(false);
        if (KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
        resetRivalStrip();
        $('loading').classList.remove('on');
    }

    function goHome() {
        cleanup();
        if (vs && typeof vs.leave === 'function') vs.leave();
        KAMPAI.goHome();
    }

    function handleZoneTap(z) {
        if (!ST.started || ST.ended || ST.roundLocked || ST.paused) return;
        if (ar && typeof ar.tap === 'function') ar.tap(z);
        else commitAnswer(z);
    }

    $('startBtn').addEventListener('click', startSingle);
    $('versusBtn').addEventListener('click', openVersus);
    $('restartBtn').addEventListener('click', restartGame);
    $('finishTestBtn').addEventListener('click', function () { if (ST.started && !ST.ended) finishGame(false); });
    $('speakBtn').addEventListener('click', function () {
        var q = ST.questions[ST.round];
        if (q && KAMPAI.sound && typeof KAMPAI.sound.speak === 'function') {
            KAMPAI.sound.speak(q.q, 'th-TH');
        }
    });
    ['left', 'center', 'right'].forEach(function (z) {
        var el = $(ZONE_EL[z]);
        el.addEventListener('click', function () { handleZoneTap(z); });
        el.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleZoneTap(z); }
        });
    });
    $('quitBtn').addEventListener('click', goHome);
    $('homeBtn').addEventListener('click', goHome);

    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            ST.paused = true;
            if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
            if (nextTimerId) { clearTimeout(nextTimerId); nextTimerId = 0; }
            if (ar && typeof ar.setActive === 'function') ar.setActive(false);
            stopMedia();
        } else if (ST.paused) {
            ST.paused = false;
            if (ST.started && !ST.ended) {
                if (KAMPAI.sound && typeof KAMPAI.sound.bgmStart === 'function') KAMPAI.sound.bgmStart();
                if (pendingNext) {
                    scheduleNextRound(250);
                } else if (!ST.roundLocked) {
                    if (ar && typeof ar.setActive === 'function') ar.setActive(true);
                    lastTs = performance.now();
                    rafId = requestAnimationFrame(tickTimer);
                }
            }
        }
    });

    window.addEventListener('resize', syncCanvasSize);
    window.addEventListener('pagehide', cleanup);
    window.addEventListener('beforeunload', cleanup);

    KAMPAI.onReady(function () {
        renderPlayer();
        renderLeaderboard();
        KAMPAI.sound.mountToggles();
        KAMPAI.sound.defaultBgm(CFG.BGM || 'cheerful');
    });
})();
