/* game.js — ลอจิกเกม Animal Feast (KAMPAI SDK + Diet Matching) */
(function () {
    'use strict';
    var CFG = window.GAME_CONFIG, DATA = window.GAME_DATA;
    var $ = function (id) { return document.getElementById(id); };

    // ── กำหนดค่า SDK ──
    KAMPAI.setSlug(CFG.SLUG);
    KAMPAI.sound.mountToggles();
    KAMPAI.sound.defaultBgm(CFG.BGM || 'cheerful');

    // ── ตัวแปรสถานะเกม ──
    var gameState = 'start';
    var timeLeft = CFG.GAME_DURATION;
    var score = 0;
    var combo = 0;
    var maxCombo = 0;
    var correctCount = 0;
    var totalFed = 0;
    var currentAnimal = null;
    var previousAnimalId = null;
    var isFeedingLocked = false;
    var isGameOver = false;
    var mainTimer = null;
    var feedPopupTimer = null;
    var nextTimer = 0;
    var pendingNext = null;
    var currentRng = Math.random;
    var fromVersusEnd = false;
    var isVersusRound = false;
    var lastRivalKey = '';
    var paused = false;
    var pausedAt = 0;
    var startedAt = 0;
    var pausedTotalMs = 0;

    function setBgmLevel(v) {
        var c = Math.max(0, Math.min(1, Number(v) || 0));
        if (KAMPAI.sound && typeof KAMPAI.sound.setBgmIntensity === 'function') KAMPAI.sound.setBgmIntensity(c);
    }
    function stopSpeakSafe() {
        if (KAMPAI.sound && typeof KAMPAI.sound.stopSpeak === 'function') KAMPAI.sound.stopSpeak();
    }
    function clearTimers() {
        if (mainTimer) { clearInterval(mainTimer); mainTimer = null; }
        if (feedPopupTimer) { clearTimeout(feedPopupTimer); feedPopupTimer = null; }
        if (nextTimer) { clearTimeout(nextTimer); nextTimer = 0; }
    }
    function scheduleNextAnimal(delayMs) {
        if (nextTimer) { clearTimeout(nextTimer); nextTimer = 0; }
        pendingNext = { delayMs: delayMs };
        if (paused || gameState !== 'playing') return;
        nextTimer = setTimeout(function () {
            nextTimer = 0;
            pendingNext = null;
            if (gameState === 'playing' && !paused) nextAnimal();
        }, delayMs);
    }
    function updateRivalStrip(list) {
        var el = $('rival-strip');
        if (!el) return;
        var rivals = (list || []).filter(function (o) { return o && !o.me; });
        if (!rivals.length) {
            if (lastRivalKey !== '') {
                lastRivalKey = '';
                el.innerHTML = '';
                el.classList.remove('on');
            }
            return;
        }
        var key = rivals.map(function (o) {
            return (o.id || o.name || '') + ':' + (o.v != null ? o.v : (o.score || 0));
        }).join('|');
        if (key === lastRivalKey) return;
        lastRivalKey = key;
        el.innerHTML = rivals.map(function (o) {
            var val = o.v != null ? o.v : (o.score || 0);
            return '<span class="rival-chip">🏁 ' + escapeHtml(o.name || 'คู่แข่ง') + ': ' + val + '</span>';
        }).join('');
        el.classList.add('on');
    }

    // ── Versus Mode ──
    var vs = window.KampaiVersus ? KampaiVersus.create({
        duration: CFG.GAME_DURATION,
        title: 'Animal Feast',
        rankBy: 'score',
        onPlay: function (info) {
            fromVersusEnd = false;
            lastRivalKey = '';
            updateRivalStrip([]);
            startRound((info && info.rng) || Math.random, true);
        },
        onEnd: function () {
            fromVersusEnd = true;
            isGameOver = true;
            gameState = 'gameover';
            isFeedingLocked = true;
            pendingNext = null;
            clearTimers();
            stopSpeakSafe();
            KAMPAI.sound.bgmStop();
        },
        onOpponent: updateRivalStrip
    }) : null;

    // ── ผู้เล่นและลีดเดอร์บอร์ด ──
    function renderPlayer() {
        var s = KAMPAI.student, stt = KAMPAI.stats, chip = $('player-chip');
        if (!s || !chip) return;
        var av = s.photoUrl ? '<img src="' + s.photoUrl + '" alt="">' : '<div class="ini">' + ((s.displayName || '?')[0]) + '</div>';
        var best = stt ? ' · <b style="color:#16a34a">สถิติสูงสุด ' + (stt.personalBest || 0) + '</b>' : '';
        chip.innerHTML = av + '<span>' + escapeHtml(s.displayName) + best + '</span>';
        chip.style.display = 'flex';
    }

    function renderLeaderboard() {
        var rows = KAMPAI.leaderboard || [];
        var box = $('lbBox'), list = $('lbList');
        var boxEnd = $('lbBoxEnd'), listEnd = $('lbListEnd');
        if (!rows.length) {
            if (box) box.style.display = 'none';
            if (boxEnd) boxEnd.style.display = 'none';
            return;
        }
        var medals = ['🥇', '🥈', '🥉'];
        var html = rows.slice(0, 5).map(function (r, idx) {
            return '<li class="' + (r.isMe ? 'me' : '') + '">' +
                '<span class="lb-rank">' + (medals[idx] || '#' + (idx + 1)) + '</span>' +
                '<span class="lb-name">' + escapeHtml(r.displayName) + (r.isMe ? ' (คุณ)' : '') + '</span>' +
                '<span class="lb-score">' + (r.personalBest || 0) + '</span></li>';
        }).join('');
        if (list) list.innerHTML = html;
        if (box) box.style.display = 'block';
        if (listEnd) listEnd.innerHTML = html;
        if (boxEnd) boxEnd.style.display = 'block';
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str).replace(/[&<>"']/g, function (m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
        });
    }

    KAMPAI.onReady(function () {
        renderPlayer();
        renderLeaderboard();
    });

    function showScreen(screenId) {
        ['startScreen', 'gameScreen', 'resultScreen'].forEach(function (id) {
            var el = $(id);
            if (el) el.classList.toggle('active', id === screenId);
        });
    }

    // ── สุ่มสัตว์ตัวถัดไป ──
    function nextAnimal() {
        isFeedingLocked = false;
        var list = DATA.animals;
        var candidate;
        var guard = 0;
        do {
            candidate = list[Math.floor(currentRng() * list.length)];
            guard++;
        } while (candidate.id === previousAnimalId && list.length > 1 && guard < 12);

        previousAnimalId = candidate.id;
        currentAnimal = candidate;

        var avatarEl = $('animalAvatar');
        avatarEl.className = 'animal-avatar-box';
        avatarEl.innerText = candidate.icon;

        $('animalName').innerText = candidate.name;
        $('animalSpeech').innerText = candidate.speech;
        $('animalFact').innerText = '💡 ' + candidate.dietName + ' · ' + candidate.fact;
    }

    // ── เริ่มต้นและจบเกม ──
    function startGame() {
        if (vs && typeof vs.leave === 'function') vs.leave();
        fromVersusEnd = false;
        lastRivalKey = '';
        updateRivalStrip([]);
        startRound(Math.random, false);
    }

    function startRound(rng, versusMode) {
        clearTimers();
        pendingNext = null;
        stopSpeakSafe();
        currentRng = rng || Math.random;
        isVersusRound = !!versusMode;
        isGameOver = false;
        paused = false;
        pausedAt = 0;
        pausedTotalMs = 0;
        startedAt = Date.now();
        score = 0;
        combo = 0;
        maxCombo = 0;
        correctCount = 0;
        totalFed = 0;
        timeLeft = CFG.GAME_DURATION;
        previousAnimalId = null;

        var cb = $('comboBanner');
        if (cb) cb.style.display = 'none';
        if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
        KAMPAI.beginRound();

        gameState = 'playing';
        showScreen('gameScreen');
        updateHUD();

        KAMPAI.sound.unlock();
        setBgmLevel(0.35);
        KAMPAI.sound.bgmStart();

        nextAnimal();

        if (!isVersusRound) {
            mainTimer = setInterval(function () {
                if (paused || isGameOver) return;
                timeLeft--;
                updateHUD();
                if (timeLeft <= 10) setBgmLevel(0.85);
                if (timeLeft <= 0) {
                    endGame();
                }
            }, 1000);
        }
    }

    function endGame() {
        if (isGameOver) return;
        isGameOver = true;
        gameState = 'gameover';
        isFeedingLocked = true;
        pendingNext = null;
        clearTimers();
        stopSpeakSafe();

        KAMPAI.sound.bgmStop();
        if (!fromVersusEnd && vs && typeof vs.finish === 'function' && vs.finish(score, { correct: correctCount })) return;
        if (fromVersusEnd) return;

        var elapsedSec = Math.max(0, Math.round((Date.now() - startedAt - pausedTotalMs) / 1000));
        if (score > 0 && KAMPAI.sound && typeof KAMPAI.sound.victory === 'function') KAMPAI.sound.victory();
        else if (KAMPAI.sound && typeof KAMPAI.sound.gameOver === 'function') KAMPAI.sound.gameOver();
        if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function' && score > 0) {
            KampaiJuice.feedback('large', { x: window.innerWidth / 2, y: window.innerHeight * 0.3, color: '#facc15', text: score + '!' });
        }

        $('final-score').innerText = score;
        var stars = '⭐⭐⭐';
        if (score < 100) stars = '⭐☆☆';
        else if (score < 250) stars = '⭐⭐☆';
        $('go-stars').innerText = stars;

        $('final-detail').innerText = 'ป้อนอาหารถูกต้อง ' + correctCount + ' จาก ' + totalFed + ' ตัว · คอมโบสูงสุด: ' + maxCombo + ' ครั้ง';

        showScreen('resultScreen');

        KAMPAI.submitScore(score, {
            correctCount: correctCount,
            correct: correctCount,
            totalFed: totalFed,
            maxCombo: maxCombo,
            elapsedSec: elapsedSec
        });
    }

    // ── ป้อนอาหารและตรวจสอบ ──
    function feed(foodChoice) {
        if (gameState !== 'playing' || isFeedingLocked || !currentAnimal) return;
        isFeedingLocked = true;
        totalFed++;

        var isCorrect = false;
        var diet = currentAnimal.diet;

        if (diet === 'herbivore') {
            isCorrect = (foodChoice === 'plant');
        } else if (diet === 'carnivore') {
            isCorrect = (foodChoice === 'meat');
        } else if (diet === 'omnivore') {
            // สัตว์กินทั้งสองอย่าง ป้อนอะไรก็ถูก!
            isCorrect = true;
        }

        var avatarEl = $('animalAvatar');
        var rect = avatarEl ? avatarEl.getBoundingClientRect() : null;
        var fx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
        var fy = rect ? rect.top + rect.height / 2 : window.innerHeight * 0.4;

        if (isCorrect) {
            correctCount++;
            combo++;
            if (combo > maxCombo) maxCombo = combo;

            var earnedPts = CFG.POINTS_CORRECT + (combo > 1 ? (combo - 1) * CFG.COMBO_BONUS : 0);
            score += earnedPts;

            avatarEl.classList.add('munch');
            KAMPAI.sound.correct();
            setBgmLevel(Math.min(0.95, 0.35 + combo * 0.1));
            if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
                KampaiJuice.feedback(combo >= 3 ? 'medium' : 'small', { x: fx, y: fy, color: '#22c55e', text: '+' + earnedPts, targetEl: avatarEl });
            }

            var omniMsg = diet === 'omnivore' ? ' (กินได้ทั้งพืชและเนื้อ!)' : '';
            showPopup('🎉 อร่อยมาก! +' + earnedPts + omniMsg, 'correct');

            if (combo >= 3) {
                var cb = $('comboBanner');
                cb.innerText = '🔥 COMBO x' + combo;
                cb.style.display = 'block';
            }
            if (vs && typeof vs.report === 'function') vs.report(score, { correct: correctCount });
        } else {
            combo = 0;
            setBgmLevel(0.35);
            score = Math.max(0, score + CFG.PENALTY_WRONG);

            avatarEl.classList.add('sad');
            KAMPAI.sound.wrong();
            if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
                KampaiJuice.feedback('small', { x: fx, y: fy, color: '#ef4444', targetEl: avatarEl });
            }

            var expected = diet === 'herbivore' ? 'กินเฉพาะพืช/ผัก/ผลไม้!' : 'กินเฉพาะเนื้อ/ปลา!';
            showPopup('❌ ' + currentAnimal.name + ' ' + expected + ' ' + CFG.PENALTY_WRONG, 'wrong');

            $('comboBanner').style.display = 'none';
            if (vs && typeof vs.report === 'function') vs.report(score, { correct: correctCount });
        }

        updateHUD();
        scheduleNextAnimal(isCorrect ? 450 : 650);
    }

    function showPopup(text, type) {
        var el = $('feedPopup');
        if (!el) return;
        el.innerText = text;
        el.className = 'show ' + type;

        if (feedPopupTimer) clearTimeout(feedPopupTimer);
        feedPopupTimer = setTimeout(function () {
            el.className = '';
        }, 800);
    }

    function updateHUD() {
        $('scorePill').innerText = '⭐ ' + score;
        $('timerPill').innerText = '⏱ ' + timeLeft + 's';
    }

    // ── ผูก Event Listeners ──
    function init() {
        $('startBtn').addEventListener('click', startGame);
        $('restartBtn').addEventListener('click', startGame);
        $('quitBtn').addEventListener('click', function () {
            gameState = 'start';
            isGameOver = true;
            pendingNext = null;
            clearTimers();
            stopSpeakSafe();
            if (vs && typeof vs.leave === 'function') vs.leave();
            KAMPAI.sound.bgmStop();
            showScreen('startScreen');
        });
        $('homeBtn').addEventListener('click', function () {
            clearTimers();
            stopSpeakSafe();
            if (vs && typeof vs.leave === 'function') vs.leave();
            KAMPAI.sound.bgmStop();
            KAMPAI.goHome();
        });
        if ($('finishTestBtn')) {
            $('finishTestBtn').addEventListener('click', endGame);
        }

        // ปุ่มป้อนอาหาร
        $('plantBtn').addEventListener('click', function () { feed('plant'); });
        $('meatBtn').addEventListener('click', function () { feed('meat'); });

        // คีย์บอร์ด
        window.addEventListener('keydown', function (e) {
            if (gameState !== 'playing') return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
                feed('plant');
            } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
                feed('meat');
            }
        });

        if ($('versusBtn')) {
            $('versusBtn').addEventListener('click', function () {
                if (vs) vs.openMenu();
            });
        }

        document.addEventListener('visibilitychange', function () {
            if (document.hidden) {
                paused = true;
                pausedAt = Date.now();
                if (nextTimer) { clearTimeout(nextTimer); nextTimer = 0; }
                stopSpeakSafe();
            } else if (paused) {
                paused = false;
                if (pausedAt) { pausedTotalMs += Math.max(0, Date.now() - pausedAt); pausedAt = 0; }
                if (pendingNext && gameState === 'playing' && !isGameOver) scheduleNextAnimal(pendingNext.delayMs);
            }
        });

        window.addEventListener('beforeunload', function () {
            clearTimers();
            stopSpeakSafe();
            KAMPAI.sound.bgmStop();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
