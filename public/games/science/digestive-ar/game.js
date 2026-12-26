/**
 * GAME LOGIC — Digestive System AR Explorer
 * กายวิภาคระบบย่อยอาหาร ป.4-6 — ลากวางจำลองด้วย AR/เมาส์/สัมผัส
 */
(function () {
    'use strict';

    var CFG  = window.GAME_CONFIG;
    var DATA = window.GAME_DATA;

    // ─── SDK init ───
    KAMPAI.setSlug(CFG.SLUG);
    KAMPAI.onReady(function () {
        KAMPAI.sound.defaultBgm(CFG.BGM_PRESET || 'calm');
        KAMPAI.sound.mountToggles();
        renderPlayer();
        renderMyStats();
        renderLeaderboard('score-list');
    });

    // ปุ่มเสียง SDK — มุมล่างขวา (default)

    // ─── Player + Leaderboard (boilerplate) ───
    function renderPlayer() {
        var s = KAMPAI.student, st = KAMPAI.stats;
        if (!s) return;
        var chip = document.getElementById('player-chip');
        var av = s.photoUrl ? '<img src="' + s.photoUrl + '" alt="">' : '<div class="pc-init">' + (s.displayName || '?')[0] + '</div>';
        var best = st ? ' · <span class="pc-best">สถิติสูงสุด ' + st.personalBest.toLocaleString() + '</span>' : '';
        chip.innerHTML = av + '<span>' + s.displayName + best + '</span>';
        chip.style.display = 'flex';
    }

    function renderMyStats() {
        var st = KAMPAI.stats;
        if (!st) return;
        document.getElementById('ms-best').innerText = (st.personalBest || 0).toLocaleString();
        document.getElementById('ms-plays').innerText = (st.playsCount || 0).toLocaleString();
        document.getElementById('my-stats').style.display = 'flex';
    }

    function renderLeaderboard(listId) {
        var el = document.getElementById(listId);
        if (!el) return;
        var rows = KAMPAI.leaderboard || [];
        if (!rows.length) { el.innerHTML = '<li class="lb-loading">ยังไม่มีผู้เล่น — เป็นคนแรกสิ!</li>'; return; }
        var medals = ['🥇','🥈','🥉'];
        el.innerHTML = rows.slice(0, 5).map(function (r) {
            var av = r.photoUrl ? '<img class="lb-avatar" src="' + r.photoUrl + '" alt="">' : '<div class="lb-avatar-init">' + (r.displayName || '?')[0] + '</div>';
            return '<li class="' + (r.isMe ? 'is-me' : '') + '">' +
                '<span class="lb-rank">' + (medals[r.rank - 1] || r.rank) + '</span>' + av +
                '<div class="lb-info"><div class="lb-name">' + r.displayName + (r.isMe ? ' (คุณ)' : '') + '</div>' +
                '<div class="lb-sub">' + (r.personalBest || 0).toLocaleString() + ' คะแนน · ' + (r.classLabel || '') + '</div></div>' +
            '</li>';
        }).join('');
    }

    KAMPAI.onReady(function () {
        renderPlayer();
        renderMyStats();
        renderLeaderboard('score-list');
    });

    /** ==========================================
     * GAME STATE & VARIABLES
     * ========================================== */
    var score = 0;
    var isGameStarted = false;
    var isGameOver = false;
    var startTime = 0;
    var paused = false;
    var pausedAt = 0;
    var pausedTotalMs = 0;
    var hands = null;
    var isARMode = false;
    var chips = [];
    var draggedChip = null;
    var virtualCursor = { x: window.innerWidth / 2, y: window.innerHeight / 2, isGrabbing: false, rawX: 0, rawY: 0 };
    var skeletonPoints = [];
    var currentRng = Math.random;
    var fromVersusEnd = false;
    var lastRivalKey = '';
    var winTimer = 0;
    var pendingWin = false;
    var rafId = 0;
    var lastFrameTs = 0;
    var isTestMode = /[?&]kampai_test=1\b/.test(location.search || '');

    function setBgmLevel(v) {
        var c = Math.max(0, Math.min(1, Number(v) || 0));
        if (KAMPAI.sound && typeof KAMPAI.sound.setBgmIntensity === 'function') KAMPAI.sound.setBgmIntensity(c);
    }
    function stopSpeakSafe() {
        if (KAMPAI.sound && typeof KAMPAI.sound.stopSpeak === 'function') KAMPAI.sound.stopSpeak();
    }
    function escHtml(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function clearTimers() {
        if (winTimer) { clearTimeout(winTimer); winTimer = 0; }
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }
    function updateRivalStrip(list) {
        var el = document.getElementById('rival-strip');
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
            return '<span class="rival-chip">🏁 ' + escHtml(o.name || 'คู่แข่ง') + ': ' + val + '</span>';
        }).join('');
        el.classList.add('on');
    }

    var vs = window.KampaiVersus ? KampaiVersus.create({
        duration: 90,
        title: 'ระบบย่อยอาหาร · ดวล',
        rankBy: 'score',
        onPlay: function (info) {
            fromVersusEnd = false;
            lastRivalKey = '';
            updateRivalStrip([]);
            startRound((info && info.rng) || Math.random);
        },
        onEnd: function () {
            fromVersusEnd = true;
            isGameOver = true;
            isGameStarted = false;
            pendingWin = false;
            clearTimers();
            cleanupCam();
            stopSpeakSafe();
            KAMPAI.sound.bgmStop();
        },
        onOpponent: updateRivalStrip
    }) : null;

    var canvas = document.getElementById('overlay-canvas');
    var ctx = canvas.getContext('2d');
    var chipsContainer = document.getElementById('chips-container');
    var scoreDisplay = document.getElementById('score-display');
    var cursorEl = document.getElementById('ar-cursor');
    var arStatus = document.getElementById('ar-status');

    // Resize Canvas to fit screen
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    /** ==========================================
     * OBJECT POOL & PARTICLE SYSTEM
     * ========================================== */
    var MAX_PARTICLES = 60;
    var particlePool = Array.from({ length: MAX_PARTICLES }, function () { return { active: false }; });

    function spawnParticles(x, y, color) {
        var spawned = 0;
        for (var i = 0; i < MAX_PARTICLES; i++) {
            if (!particlePool[i].active && spawned < 20) {
                particlePool[i] = {
                    active: true,
                    x: x, y: y,
                    vx: (Math.random() - 0.5) * 15,
                    vy: (Math.random() - 0.5) * 15 - 5,
                    life: 1.0,
                    decay: Math.random() * 0.02 + 0.02,
                    color: color,
                    size: Math.random() * 6 + 3
                };
                spawned++;
            }
        }
    }

    function spawnConfetti() {
        var colors = ['#ff69b4', '#34d399', '#60a5fa', '#fbbf24', '#a78bfa'];
        for (var i = 0; i < 80; i++) {
            var div = document.createElement('div');
            div.className = 'confetti';
            div.style.left = Math.random() * 100 + 'vw';
            div.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            div.style.width = (Math.random() * 10 + 5) + 'px';
            div.style.height = (Math.random() * 20 + 10) + 'px';
            div.style.animationDuration = (Math.random() * 3 + 2) + 's';
            div.style.animationDelay = (Math.random() * 2) + 's';
            document.getElementById('victory-screen').appendChild(div);
        }
    }

    /** ==========================================
     * CHIPS SYSTEM
     * ========================================== */
    function resetBoard() {
        clearTimers();
        pendingWin = false;
        draggedChip = null;
        chips.forEach(function (c) {
            if (c.el && c.el.parentNode) c.el.parentNode.removeChild(c.el);
        });
        chips = [];
        chipsContainer.innerHTML = '';
        DATA.organs.forEach(function (organ) {
            var dz = document.getElementById('dz-' + organ.id);
            if (dz) {
                dz.style.backgroundColor = '';
                dz.style.borderColor = '';
                var ph = dz.querySelector('.dz-placeholder');
                if (ph) ph.style.opacity = '1';
            }
            var svgNode = document.getElementById('svg-' + organ.id);
            if (svgNode) svgNode.style.opacity = '0.15';
        });
        var gb = document.getElementById('svg-gallbladder');
        if (gb) gb.style.opacity = '0.15';
        var vicScreen = document.getElementById('victory-screen');
        if (vicScreen) {
            vicScreen.querySelectorAll('.confetti').forEach(function (n) { n.remove(); });
            vicScreen.classList.add('hidden', 'opacity-0');
        }
        for (var i = 0; i < MAX_PARTICLES; i++) particlePool[i].active = false;
    }

    function createChips() {
        var shuffled = [].concat(DATA.organs);
        for (var i = shuffled.length - 1; i > 0; i--) {
            var j = Math.floor(currentRng() * (i + 1));
            var tmp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = tmp;
        }
        shuffled.forEach(function (organ) {
            var chip = document.createElement('div');
            chip.className = 'btn-3d px-3 py-2 md:px-4 md:py-3 rounded-xl cursor-grab text-white font-semibold text-sm md:text-base flex flex-col items-center justify-center text-center absolute';
            chip.style.backgroundColor = organ.color;
            chip.style.width = '120px';
            chip.style.height = '60px';
            chip.style.transition = 'transform 0.1s ease-out, left 0.3s, top 0.3s';
            chip.innerHTML = '<div>' + organ.name + '</div><div class="text-[10px] md:text-xs font-normal opacity-90">' + organ.desc + '</div>';
            chip.dataset.id = organ.id;
            chip.dataset.color = organ.color;
            
            chipsContainer.appendChild(chip);
            chips.push({
                el: chip,
                id: organ.id,
                color: organ.color,
                isLocked: false,
                targetDZ: document.getElementById('dz-' + organ.id),
                x: 0, y: 0, 
                originX: 0, originY: 0
            });
        });
        arrangeChipsTray();
    }

    function arrangeChipsTray() {
        var yPos = window.innerHeight - 100; // inside footer
        var unlocked = chips.filter(function (c) { return !c.isLocked; });
        var trayWidth = window.innerWidth;
        var startX = trayWidth / 2 - (unlocked.length * 130) / 2;
        if (startX < 20) startX = 20;

        unlocked.forEach(function (chip, i) {
            chip.originX = startX + (i * 130);
            if (chip.originX > trayWidth - 130) {
                 chip.originX = 20 + ((i % 4) * 130);
                 chip.originY = yPos + 60; // Wrap if screen is too small
            } else {
                 chip.originY = yPos;
            }
            
            if (!draggedChip || draggedChip.id !== chip.id) {
                chip.x = chip.originX;
                chip.y = chip.originY;
                chip.el.style.left = chip.x + 'px';
                chip.el.style.top = chip.y + 'px';
            }
        });
    }

    /** ==========================================
     * DRAG & DROP LOGIC
     * ========================================== */
    function handleGrab(x, y) {
        if (!isGameStarted) return;
        virtualCursor.isGrabbing = true;
        cursorEl.classList.add('grabbing');
        
        // Find if user grabbed an unlocked chip
        for (var i = chips.length - 1; i >= 0; i--) {
            var chip = chips[i];
            if (!chip.isLocked) {
                var rect = chip.el.getBoundingClientRect();
                // Hit testing with padding
                if (x > rect.left - 20 && x < rect.right + 20 && y > rect.top - 20 && y < rect.bottom + 20) {
                    draggedChip = chip;
                    chip.el.style.transition = 'none'; // Disable transition for 1-1 smooth dragging
                    chip.el.style.zIndex = 50;
                    break;
                }
            }
        }
    }

    function handleRelease() {
        if (!isGameStarted) return;
        virtualCursor.isGrabbing = false;
        cursorEl.classList.remove('grabbing');

        if (draggedChip) {
            var targetDZ = draggedChip.targetDZ;
            var dzRect = targetDZ.getBoundingClientRect();
            var chipRect = draggedChip.el.getBoundingClientRect();
            
            var chipCx = chipRect.left + chipRect.width / 2;
            var chipCy = chipRect.top + chipRect.height / 2;
            var dzCx = dzRect.left + dzRect.width / 2;
            var dzCy = dzRect.top + dzRect.height / 2;

            var distance = Math.hypot(chipCx - dzCx, chipCy - dzCy);

            if (distance < 90) { // Lock Range
                KAMPAI.sound.correct();
                draggedChip.isLocked = true;
                
                // Snap chip to center of drop zone
                draggedChip.x = dzRect.left + (dzRect.width - chipRect.width) / 2;
                draggedChip.y = dzRect.top + (dzRect.height - chipRect.height) / 2;
                
                draggedChip.el.style.transition = 'left 0.3s, top 0.3s';
                draggedChip.el.style.left = draggedChip.x + 'px';
                draggedChip.el.style.top = draggedChip.y + 'px';
                
                // UI updates on drop zone
                targetDZ.style.backgroundColor = draggedChip.color + '40'; // Soft opacity background
                targetDZ.style.borderColor = draggedChip.color;
                var placeholder = targetDZ.querySelector('.dz-placeholder');
                if (placeholder) placeholder.style.opacity = '0';
                
                // Show real organ path in SVG (change opacity from placeholder state)
                var realOrganSvg = document.getElementById('svg-' + draggedChip.id);
                if (realOrganSvg) {
                    realOrganSvg.style.transition = 'opacity 0.5s';
                    realOrganSvg.style.opacity = '1.0';
                }

                // Gallbladder highlight special trigger if liver is correct
                if (draggedChip.id === 'liver') {
                    var gallbladder = document.getElementById('svg-gallbladder');
                    if (gallbladder) gallbladder.style.opacity = '1.0';
                }

                spawnParticles(dzCx, dzCy, draggedChip.color);
                if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
                    KampaiJuice.feedback('medium', { x: dzCx, y: dzCy, color: draggedChip.color, text: '+50', targetEl: targetDZ });
                }

                score++;
                scoreDisplay.innerText = score;
                setBgmLevel(Math.min(0.95, 0.3 + score * 0.1));
                if (vs && typeof vs.report === 'function') vs.report(score * 50, { correct: score });
                checkWin();
            } else {
                KAMPAI.sound.wrong();
                if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function') {
                    KampaiJuice.feedback('small', { x: chipCx, y: chipCy, color: '#ef4444', targetEl: draggedChip.el });
                }
                draggedChip.el.style.transition = 'left 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.3s';
                draggedChip.x = draggedChip.originX;
                draggedChip.y = draggedChip.originY;
                draggedChip.el.style.left = draggedChip.x + 'px';
                draggedChip.el.style.top = draggedChip.y + 'px';
            }

            draggedChip.el.style.zIndex = 10;
            draggedChip = null;
        }
    }

    function finishRound() {
        if (isGameOver) return;
        isGameOver = true;
        isGameStarted = false;
        pendingWin = false;
        clearTimers();
        cleanupCam();
        stopSpeakSafe();
        KAMPAI.sound.bgmStop();

        var timeTaken = Math.max(1, Math.round((Date.now() - startTime - pausedTotalMs) / 1000));
        var finalScore = Math.max(10, score * 50 + (score >= 6 ? Math.max(0, 120 - timeTaken) : 0));

        if (!fromVersusEnd && vs && typeof vs.finish === 'function' && vs.finish(finalScore, { correct: score })) return;
        if (fromVersusEnd) return;

        if (score >= 6 && KAMPAI.sound && typeof KAMPAI.sound.victory === 'function') KAMPAI.sound.victory();
        else if (KAMPAI.sound && typeof KAMPAI.sound.gameOver === 'function') KAMPAI.sound.gameOver();
        if (window.KampaiJuice && typeof KampaiJuice.feedback === 'function' && score > 0) {
            KampaiJuice.feedback('large', { x: window.innerWidth / 2, y: window.innerHeight * 0.35, color: '#34d399', text: finalScore + '!' });
        }

        KAMPAI.submitScore(finalScore, {
            timeTakenSeconds: timeTaken,
            correct: score,
            mode: 'normal'
        });

        document.getElementById('victory-time').innerText = 'เวลาที่ใช้: ' + timeTaken + ' วินาที · จัดวางถูก ' + score + '/6 (' + finalScore + ' คะแนน)';

        var vicScreen = document.getElementById('victory-screen');
        vicScreen.classList.remove('hidden');
        void vicScreen.offsetWidth;
        vicScreen.classList.remove('opacity-0');
        spawnConfetti();

        renderLeaderboard('score-list-gameover');
    }

    function checkWin() {
        if (score >= 6) {
            pendingWin = true;
            if (winTimer) clearTimeout(winTimer);
            if (!paused) {
                winTimer = setTimeout(function () {
                    winTimer = 0;
                    if (!isGameOver && !paused) finishRound();
                }, 600);
            }
        }
    }

    /** ==========================================
     * MOUSE & TOUCH FALLBACK
     * ========================================== */
    function updateCursorPos(e) {
        var clientX = e.touches ? e.touches[0].clientX : e.clientX;
        var clientY = e.touches ? e.touches[0].clientY : e.clientY;
        virtualCursor.x = clientX;
        virtualCursor.y = clientY;
        
        cursorEl.style.left = virtualCursor.x + 'px';
        cursorEl.style.top = virtualCursor.y + 'px';

        if (draggedChip) {
            draggedChip.x = virtualCursor.x - 60; // Offset by half chip width
            draggedChip.y = virtualCursor.y - 30; // Offset by half chip height
            draggedChip.el.style.left = draggedChip.x + 'px';
            draggedChip.el.style.top = draggedChip.y + 'px';
        }
    }

    window.addEventListener('mousedown', function (e) {
        updateCursorPos(e);
        handleGrab(virtualCursor.x, virtualCursor.y);
    });
    window.addEventListener('mousemove', function (e) {
        updateCursorPos(e);
    });
    window.addEventListener('mouseup', function () {
        handleRelease();
    });

    window.addEventListener('touchstart', function (e) {
        updateCursorPos(e);
        handleGrab(virtualCursor.x, virtualCursor.y);
    });
    window.addEventListener('touchmove', function (e) {
        updateCursorPos(e);
    });
    window.addEventListener('touchend', function () {
        handleRelease();
    });

    /** ==========================================
     * KAMPAI HANDS AR CONTROLS (single source)
     * ========================================== */
    async function initMediaPipe() {
        var videoEl = document.getElementById('input_video');
        var statusEl = document.getElementById('loading-status');
        if (isTestMode || !window.KampaiHands || !window.Hands || !window.Camera) {
            isARMode = false;
            arStatus.innerText = 'Simulator Mode 🖱️';
            cursorEl.style.opacity = '0';
            if (statusEl) statusEl.classList.add('hidden');
            return;
        }
        if (statusEl) statusEl.classList.remove('hidden');
        try {
            cleanupCam();
            hands = window.KampaiHands.create({
                video: videoEl,
                hands: { maxNumHands: 1, modelComplexity: 0, minConfidence: 0.7 },
                getCanvasSize: function () { return { w: canvas.width, h: canvas.height }; },
                onStatus: function (s) {
                    if (s === 'camera-on') {
                        isARMode = true;
                        arStatus.innerText = 'AR Mode Active 📸';
                        arStatus.className = 'px-3 py-1 rounded-full text-xs md:text-sm font-semibold bg-green-100 text-green-700 shadow-sm';
                        cursorEl.style.opacity = '1';
                    } else if (s === 'no-camera' || s === 'stopped') {
                        isARMode = false;
                        arStatus.innerText = 'Simulator Mode 🖱️';
                        cursorEl.style.opacity = '0';
                    }
                }
            });
            await hands.start();
            // Guard synthetic test stream (non-MediaStream)
            if (videoEl && videoEl.srcObject && typeof MediaStream !== 'undefined' && !(videoEl.srcObject instanceof MediaStream)) {
                cleanupCam();
            }
        } catch (err) {
            console.warn('Camera not available or blocked. Using Simulator mode.', err);
            cleanupCam();
            isARMode = false;
            arStatus.innerText = 'Simulator Mode 🖱️';
            cursorEl.style.opacity = '0';
        }
        if (statusEl) statusEl.classList.add('hidden');
    }

    var lerp = function (start, end, amt) {
        return (1 - amt) * start + amt * end;
    };

    function pollARHand() {
        if (!isARMode || !hands) { skeletonPoints = []; return; }
        var landmarks = hands.leftLandmarks || hands.rightLandmarks;
        if (!landmarks || landmarks.length < 9) { skeletonPoints = []; return; }
        skeletonPoints = landmarks;
        var indexTip = landmarks[8];
        var thumbTip = landmarks[4];
        virtualCursor.rawX = (1 - indexTip.x) * window.innerWidth;
        virtualCursor.rawY = indexTip.y * window.innerHeight;
        virtualCursor.x = lerp(virtualCursor.x, virtualCursor.rawX, 0.22);
        virtualCursor.y = lerp(virtualCursor.y, virtualCursor.rawY, 0.22);
        cursorEl.style.left = virtualCursor.x + 'px';
        cursorEl.style.top = virtualCursor.y + 'px';
        var pinchDistance = Math.hypot(indexTip.x - thumbTip.x, indexTip.y - thumbTip.y);
        if (!virtualCursor.isGrabbing && pinchDistance < 0.038) handleGrab(virtualCursor.x, virtualCursor.y);
        else if (virtualCursor.isGrabbing && pinchDistance > 0.055) handleRelease();
        if (draggedChip) {
            draggedChip.x = virtualCursor.x - 60;
            draggedChip.y = virtualCursor.y - 30;
            draggedChip.el.style.left = draggedChip.x + 'px';
            draggedChip.el.style.top = draggedChip.y + 'px';
        }
    }

    /** ==========================================
     * MAIN ANIMATION RENDER LOOP (CANVAS)
     * ========================================== */
    function getCenter(el) {
        var rect = el.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }

    var dashOffset = 0;
    function renderLoop(now) {
        var dt = lastFrameTs ? Math.min(0.05, Math.max(0, (now - lastFrameTs) / 1000)) : 0.016;
        lastFrameTs = now || performance.now();
        if (!paused) {
            pollARHand();
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            dashOffset -= 30 * dt;

        // 1. Draw connecting holographic paths
        DATA.organs.forEach(function (organ) {
            var dz = document.getElementById('dz-' + organ.id);
            var svgNode = document.getElementById(organ.svgId);
            if (dz && svgNode) {
                var dzCenter = getCenter(dz);
                var svgCenter = getCenter(svgNode);
                
                ctx.beginPath();
                ctx.moveTo(svgCenter.x, svgCenter.y);
                // Create Bezier Curve
                var cpX = (svgCenter.x + dzCenter.x) / 2;
                var cpY = svgCenter.y - 40; 
                ctx.quadraticCurveTo(cpX, cpY, dzCenter.x, dzCenter.y);
                
                ctx.strokeStyle = "rgba(96, 165, 250, 0.4)"; // Hologram blue
                ctx.lineWidth = 3;
                ctx.setLineDash([8, 6]);
                ctx.lineDashOffset = dashOffset;
                ctx.stroke();

                // Small connector dot at organ center
                ctx.beginPath();
                ctx.arc(svgCenter.x, svgCenter.y, 4, 0, Math.PI * 2);
                ctx.fillStyle = organ.color;
                ctx.fill();
            }
        });

        // 2. Draw particle bursts
        for (var i = 0; i < MAX_PARTICLES; i++) {
            var p = particlePool[i];
            if (p.active) {
                var step = dt * 60;
                p.vy += 0.22 * step; // Gravity
                p.x += p.vx * step;
                p.y += p.vy * step;
                p.life -= p.decay * step;

                if (p.life <= 0) {
                    p.active = false;
                } else {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
                    ctx.fillStyle = p.color;
                    ctx.globalAlpha = p.life;
                    ctx.fill();
                    ctx.globalAlpha = 1.0;
                }
            }
        }

        // 3. Draw AR skeletal hand lines (Index & Thumb joints)
        if (isARMode && skeletonPoints.length > 0) {
            ctx.strokeStyle = "rgba(59, 130, 246, 0.5)"; // Blue laser
            ctx.lineWidth = 4;
            ctx.setLineDash([]);
            
            var connections = [[0,1],[1,2],[2,3],[3,4], [0,5],[5,6],[6,7],[7,8]];
            connections.forEach(function (pair) {
                var p1 = skeletonPoints[pair[0]];
                var p2 = skeletonPoints[pair[1]];
                ctx.beginPath();
                ctx.moveTo((1 - p1.x) * canvas.width, p1.y * canvas.height);
                ctx.lineTo((1 - p2.x) * canvas.width, p2.y * canvas.height);
                ctx.stroke();
            });
            
            skeletonPoints.forEach(function (p, idx) {
                if (idx <= 8) {
                    ctx.beginPath();
                    ctx.arc((1 - p.x) * canvas.width, p.y * canvas.height, 4, 0, Math.PI * 2);
                    ctx.fillStyle = "rgba(191, 219, 254, 0.9)";
                    ctx.fill();
                }
            });
        }
        }

        if (isGameStarted) {
            rafId = requestAnimationFrame(renderLoop);
        }
    }

    /** ==========================================
     * INITIALIZATION & ACTION
     * ========================================== */
    async function startRound(rng) {
        currentRng = rng || Math.random;
        resetBoard();
        score = 0;
        isGameOver = false;
        isGameStarted = true;
        paused = false;
        pausedAt = 0;
        pausedTotalMs = 0;
        startTime = Date.now();
        lastFrameTs = 0;
        scoreDisplay.innerText = '0';
        if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
        KAMPAI.beginRound();
        createChips();
        document.getElementById('blocker').style.display = 'none';
        KAMPAI.sound.unlock();
        setBgmLevel(0.3);
        KAMPAI.sound.bgmStart();
        rafId = requestAnimationFrame(renderLoop);
        await initMediaPipe();
    }

    document.getElementById('btn-start').addEventListener('click', function () {
        if (vs && typeof vs.leave === 'function') vs.leave();
        fromVersusEnd = false;
        lastRivalKey = '';
        updateRivalStrip([]);
        startRound(Math.random);
    });

    var versusBtn = document.getElementById('btn-versus');
    if (versusBtn) versusBtn.addEventListener('click', function () {
        cleanupCam();
        if (vs && typeof vs.openMenu === 'function') vs.openMenu();
    });

    var restartBtn = document.getElementById('btn-restart');
    if (restartBtn) restartBtn.addEventListener('click', function () {
        if (vs && typeof vs.leave === 'function') vs.leave();
        fromVersusEnd = false;
        lastRivalKey = '';
        updateRivalStrip([]);
        startRound(Math.random);
    });

    var finishTestBtn = document.getElementById('finish-test-btn');
    if (finishTestBtn) finishTestBtn.addEventListener('click', finishRound);

    var homeBtn = document.getElementById('btn-home');
    if (homeBtn) homeBtn.addEventListener('click', function () {
        clearTimers();
        cleanupCam();
        stopSpeakSafe();
        if (vs && typeof vs.leave === 'function') vs.leave();
        KAMPAI.sound.bgmStop();
        KAMPAI.goHome();
    });

    var quitBtn = document.getElementById('btn-quit');
    if (quitBtn) quitBtn.addEventListener('click', function () {
        isGameStarted = false;
        isGameOver = true;
        pendingWin = false;
        clearTimers();
        cleanupCam();
        stopSpeakSafe();
        if (vs && typeof vs.leave === 'function') vs.leave();
        KAMPAI.sound.bgmStop();
        resetBoard();
        document.getElementById('blocker').style.display = 'flex';
    });

    function cleanupCam() {
        if (hands) {
            try { hands.stop(); } catch (e) {}
            hands = null;
        }
        var videoEl = document.getElementById('input_video');
        if (videoEl && videoEl.srcObject) {
            try {
                if (typeof videoEl.srcObject.getTracks === 'function') {
                    videoEl.srcObject.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
                }
            } catch (e) {}
            videoEl.srcObject = null;
        }
        isARMode = false;
        skeletonPoints = [];
    }

    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            paused = true;
            pausedAt = Date.now();
            if (winTimer) { clearTimeout(winTimer); winTimer = 0; }
            stopSpeakSafe();
        } else if (paused) {
            paused = false;
            if (pausedAt) { pausedTotalMs += Math.max(0, Date.now() - pausedAt); pausedAt = 0; }
            lastFrameTs = 0;
            if (pendingWin && !isGameOver) {
                winTimer = setTimeout(function () { winTimer = 0; if (!isGameOver && !paused) finishRound(); }, 200);
            }
        }
    });

    window.addEventListener('beforeunload', function () {
        clearTimers();
        cleanupCam();
        stopSpeakSafe();
        KAMPAI.sound.bgmStop();
    });
    window.addEventListener('pagehide', function () {
        clearTimers();
        cleanupCam();
        stopSpeakSafe();
        KAMPAI.sound.bgmStop();
    });

})();
