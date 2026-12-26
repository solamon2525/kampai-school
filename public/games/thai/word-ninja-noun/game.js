(function() {
    /* ================= CONFIG & WORD BANKS ================= */
    const CFG = window.GAME_CONFIG;
    const DATA = window.GAME_DATA;

    const NOUNS = DATA.NOUNS;
    const NON_NOUNS = DATA.NON_NOUNS;

    const GAME_DURATION = CFG.GAME_DURATION;
    const LIVES_START = CFG.LIVES_START;
    const LB_KEY = "wordNinjaLeaderboard";

    /* ================= DOM REFS ================= */
    const videoEl = document.getElementById('inputVideo');
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const startScreen = document.getElementById('startScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');
    const leaderboardScreen = document.getElementById('leaderboardScreen');
    const hud = document.getElementById('hud');
    const scoreBox = document.getElementById('scoreBox');
    const comboText = document.getElementById('comboText');
    const timerBox = document.getElementById('timerBox');
    const targetInstructionBanner = document.getElementById('targetInstructionBanner');
    const playerNameTag = document.getElementById('playerNameTag');
    const camBtn = document.getElementById('camBtn');
    const startBtn = document.getElementById('startBtn');
    const vsBtn = document.getElementById('vsBtn');
    const camStatus = document.getElementById('camStatus');

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    /* Decorative bamboo stripes */
    (function bamboo() {
        const app = document.getElementById('app');
        for (let i = 0; i < 14; i++) {
            const el = document.createElement('div');
            el.className = 'bamboo-stripe';
            el.style.left = (i * 7.5) + '%';
            el.style.height = (40 + Math.random() * 40) + '%';
            app.appendChild(el);
        }
    })();

    /* ================= AUDIO (Web Audio API, procedural) ================= */
    let audioCtx = null;
    function ensureAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (ksdk && ksdk.sound && typeof ksdk.sound.unlock === 'function') {
            ksdk.sound.unlock();
        }
    }
    function beep(freqStart, freqEnd, duration, type = 'sine', gainVal = 0.15) {
        if (!audioCtx) return;
        try {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freqStart, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), audioCtx.currentTime + duration);
            gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) {
            console.warn(e);
        }
    }
    function sfxSlice() {
        beep(700, 220, 0.15, 'sawtooth', 0.12);
        if (ksdk && ksdk.sound && typeof ksdk.sound.correct === 'function') {
            ksdk.sound.correct();
        }
    }
    function sfxWrong() {
        beep(180, 60, 0.35, 'square', 0.18);
        if (ksdk && ksdk.sound && typeof ksdk.sound.wrong === 'function') {
            ksdk.sound.wrong();
        }
    }
    function sfxMiss() {
        beep(260, 80, 0.25, 'triangle', 0.12);
        if (ksdk && ksdk.sound && typeof ksdk.sound.wrong === 'function') {
            ksdk.sound.wrong();
        }
    }
    function sfxCombo() {
        beep(500, 1200, 0.2, 'sine', 0.1);
        if (ksdk && ksdk.sound && typeof ksdk.sound.correct === 'function') {
            ksdk.sound.correct();
        }
    }

    /* ================= GAME STATE ================= */
    let state = 'idle'; // idle | playing | over
    let isPaused = false;
    let score = 0, lives = LIVES_START, combo = 0, timeLeft = GAME_DURATION;
    let words = []; // {text,isNoun,x,y,vx,vy,r,color,sliced,age}
    let particles = [];
    let juicePool = (window.KampaiJuice && typeof window.KampaiJuice.createParticlePool === 'function')
        ? window.KampaiJuice.createParticlePool(120)
        : null;
    let spawnTimer = 0, spawnInterval = CFG.SPAWN_INTERVAL;
    let elapsed = 0;
    let playerName = '';
    let lastFrameTime = 0;
    let gravity = CFG.GRAVITY; // px/s^2

    // Grammar category settings
    let selectedMode = 'noun'; // 'noun' | 'verb' | 'pronoun' | 'adjective' | 'mix'
    let targetCategory = 'noun'; // the current target category to slice (e.g. 'noun')
    let mixTimer = 0; // timer to track category rotation in mixed mode
    const CATEGORIES = ['noun', 'verb', 'pronoun', 'adjective'];
    const CATEGORY_NAMES_TH = {
        'noun': 'คำนาม',
        'verb': 'คำกริยา',
        'pronoun': 'คำสรรพนาม',
        'adjective': 'คำวิเศษณ์'
    };

    let handTrail = []; // {x,y,t}
    let fingertip = null; // {x,y}
    let smoothX = null, smoothY = null;
    let videoLayout = { scale: 1, dw: 1280, dh: 720, dx: 0, dy: 0 };
    let cutMarks = []; // active correct cuts to draw
    let flashColor = null, flashTime = 0;

    const COLORS = ["#e8b64c", "#7fbf8a", "#e07a5f", "#81b29a", "#f2cc8f", "#c1442d"];

    function getWordList(category) {
        if (category === 'noun') return DATA.NOUNS;
        if (category === 'verb') return DATA.VERBS;
        if (category === 'pronoun') return DATA.PRONOUNS;
        if (category === 'adjective') return DATA.ADJECTIVES;
        return DATA.NOUNS;
    }

    function updateTargetBanner() {
        if (!targetInstructionBanner) return;
        targetInstructionBanner.textContent = `ฟันเฉพาะ: ${CATEGORY_NAMES_TH[targetCategory]}`;
        targetInstructionBanner.classList.remove('hidden');
    }

    function rotateTargetCategory() {
        const choices = CATEGORIES.filter(c => c !== targetCategory);
        targetCategory = choices[Math.floor(qrand() * choices.length)];
        updateTargetBanner();
        sfxCombo();
        flashColor = 'rgba(232, 182, 76, 0.2)';
        flashTime = 0.35;
        spawnTextParticle(canvas.width / 2, canvas.height / 2, `เป้าหมายใหม่: ฟัน ${CATEGORY_NAMES_TH[targetCategory]}!`, '#ff9f43');
        if (ksdk && ksdk.sound && typeof ksdk.sound.speak === 'function') {
            ksdk.sound.speak(`ฟันเฉพาะ ${CATEGORY_NAMES_TH[targetCategory]}`, 'th-TH');
        }
    }

    /* ================= SDK / VERSUS INTEGRATION ================= */
    let ksdk = null;
    let vs = null;
    let qrand = Math.random;

    function renderPlayer() {
        const s = ksdk ? ksdk.student : null;
        const st = ksdk ? ksdk.stats : null;
        const chip = document.getElementById('player-chip');
        if (!chip) return;
        if (!s) {
            chip.style.display = 'none';
            return;
        }
        const av = s.photoUrl ? `<img src="${s.photoUrl}" alt="">` : `<div class="pc-init">${(s.displayName || s.name || '?')[0]}</div>`;
        const best = st ? ` · <span class="pc-best">สถิติ ${st.personalBest.toLocaleString()}</span>` : '';
        chip.innerHTML = av + `<span>${s.displayName || s.name}${best}</span>`;
        chip.style.display = 'flex';
    }

    if (window.KAMPAI) {
        window.KAMPAI.onReady((k) => {
            ksdk = k;
            renderPlayer();
            if (window.KAMPAI.sound) {
                if (typeof window.KAMPAI.sound.defaultBgm === 'function') window.KAMPAI.sound.defaultBgm(CFG.BGM_PRESET || 'arcade');
                if (typeof window.KAMPAI.sound.mountToggles === 'function') window.KAMPAI.sound.mountToggles();
            }
            
            // Setup Versus mode (Check 11 requirement)
            vs = window.KampaiVersus.create({
                duration: GAME_DURATION,
                title: CFG.TITLE || 'ตัดคำนามนินจา',
                rankBy: 'score',
                onPlay: ({ rng, player }) => {
                    qrand = rng || Math.random;
                    playerName = (player && player.name) ? player.name : (ksdk.student ? (ksdk.student.displayName || ksdk.student.name) : 'ผู้เล่น');
                    startGame();
                },
                onEnd: () => {
                    const rs = document.getElementById('rival-strip'); if (rs) rs.style.display = 'none';
                    endGame(true);
                },
                onOpponent: (list) => {
                    let strip = document.getElementById('rival-strip');
                    if (!strip) {
                        strip = document.createElement('div');
                        strip.id = 'rival-strip';
                        strip.setAttribute('aria-live', 'polite');
                        strip.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:120;display:none;gap:8px;background:rgba(15,23,42,.92);border:1px solid rgba(250,204,21,.5);border-radius:999px;padding:5px 14px;font-size:13px;font-weight:700;color:#fde68a;white-space:nowrap;pointer-events:none;';
                        document.body.appendChild(strip);
                    }
                    const rivals = (list || []).filter((o) => o && !o.me);
                    const key = rivals.map((o) => `${o.id || o.name}:${o.v != null ? o.v : (o.score || 0)}`).join('|');
                    if (strip.dataset.rk === key) return;
                    strip.dataset.rk = key;
                    if (!rivals.length) { strip.style.display = 'none'; return; }
                    const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
                    strip.innerHTML = rivals.slice(0, 3).map((o) => `<span>⚔️ ${esc(o.name || 'คู่แข่ง')}: <b>${o.v != null ? o.v : (o.score || 0)}</b></span>`).join(' · ');
                    strip.style.display = 'flex';
                }
            });
        });
    }

    function resetGame() {
        score = 0;
        combo = 0;
        timeLeft = GAME_DURATION;
        words = [];
        particles = [];
        if (juicePool) juicePool.clear();
        cutMarks = [];
        spawnTimer = 0;
        spawnInterval = CFG.SPAWN_INTERVAL;
        elapsed = 0;
        handTrail = [];
    }

    /* ================= WORD SPAWNING & PHYSICS ================= */
    function spawnWord() {
        const isTarget = qrand() < 0.40; // 40% chance for target category
        let category;
        if (isTarget) {
            category = targetCategory;
        } else {
            const nonTargets = CATEGORIES.filter(c => c !== targetCategory);
            category = nonTargets[Math.floor(qrand() * nonTargets.length)];
        }
        
        const bank = getWordList(category);
        const text = bank[Math.floor(qrand() * bank.length)];
        const r = Math.max(46, 20 + text.length * 7);
        const x = r + qrand() * (canvas.width - r * 2);
        
        // Launch with higher velocity so words fly completely above the screen and fall back down
        const vx = (qrand() - 0.5) * 80;
        const peakHeight = -120 - qrand() * 150; // peak is between 120px and 270px above the top edge
        const h = (canvas.height + r) - peakHeight;
        const vy = -Math.sqrt(2 * gravity * h);
        
        words.push({
            text, isTarget, category, x, y: canvas.height + r,
            vx, vy, r, sliced: false,
            color: COLORS[Math.floor(qrand() * COLORS.length)]
        });
    }

    function updateWords(dt) {
        for (const w of words) {
            w.vy += gravity * dt;
            w.x += w.vx * dt;
            w.y += w.vy * dt;
        }
        // remove offscreen
        words = words.filter(w => {
            const gone = w.y - w.r > canvas.height + 40 || w.x < -w.r - 40 || w.x > canvas.width + w.r + 40;
            if (gone && !w.sliced && w.isTarget && w.vy > 0) {
                // missed a target word that fell past bottom
                timeLeft = Math.max(0, timeLeft - 3);
                spawnTextParticle(w.x, canvas.height - 30, 'หลุดจอ! -3 วินาที', '#c1442d');
                sfxMiss();
            }
            return !gone;
        });
    }

    /* ================= PARTICLES ================= */
    function spawnParticles(x, y, color, count = 16) {
        for (let i = 0; i < count; i++) {
            const ang = qrand() * Math.PI * 2;
            const spd = 120 + qrand() * 220;
            particles.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                life: 0.5 + qrand() * 0.3,
                age: 0,
                color
            });
        }
    }
    function updateParticles(dt) {
        for (const p of particles) {
            p.age += dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += gravity * 0.6 * dt;
        }
        particles = particles.filter(p => p.age < p.life);
    }
    function spawnTextParticle(x, y, text, color = '#7fbf8a') {
        particles.push({
            x, y,
            vx: (qrand() - 0.5) * 50,
            vy: -80 - qrand() * 40,
            life: 0.9,
            age: 0,
            color,
            text
        });
    }

    function drawParticles() {
        for (const p of particles) {
            const a = 1 - (p.age / p.life);
            ctx.globalAlpha = Math.max(a, 0);
            ctx.fillStyle = p.color;
            if (p.text) {
                ctx.font = "bold 20px 'Mitr', sans-serif";
                ctx.textAlign = 'center';
                ctx.fillText(p.text, p.x, p.y);
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1;
    }

    /* ================= SCORING ================= */
    let correctCount = 0;
    function addScore(w) {
        combo++;
        correctCount++;
        const bonus = Math.min(combo, 10) * 2;
        score += 10 + bonus;
        scoreBox.textContent = score;
        comboText.textContent = 'คอมโบ x' + combo;
        spawnParticles(w.x, w.y, w.color, 22);
        
        // Time extension reward
        timeLeft = Math.min(90, timeLeft + 1.5);
        spawnTextParticle(w.x, w.y - 20, '+1.5 วินาที', '#7fbf8a');

        // Combo reward: extra time at 15 combo
        if (combo > 0 && combo % 15 === 0) {
            timeLeft = Math.min(90, timeLeft + 3.0);
            spawnTextParticle(w.x, w.y - 45, 'คอมโบโบนัส +3s ⚡', '#f6d98a');
        }

        sfxSlice();
        if (window.KampaiJuice && typeof window.KampaiJuice.feedback === 'function') {
            window.KampaiJuice.feedback(combo >= 5 ? 'medium' : 'small', { pool: juicePool, x: w.x, y: w.y, color: w.color });
        }
        if (ksdk && ksdk.sound && typeof ksdk.sound.speak === 'function') {
            ksdk.sound.speak(w.text, 'th-TH');
        }
        if (combo > 0 && combo % 5 === 0) sfxCombo();
        flashColor = 'rgba(127,191,138,0.18)';
        flashTime = 0.15;
        if (vs && vs.mode) {
            vs.report(score, { correct: correctCount });
        }
    }
    function wrongSlice(w) {
        combo = 0;
        score = Math.max(0, score - 5);
        scoreBox.textContent = score;
        comboText.textContent = 'คอมโบ x0';
        spawnParticles(w.x, w.y, '#c1442d', 18);
        if (window.KampaiJuice && typeof window.KampaiJuice.shakeElement === 'function') {
            window.KampaiJuice.shakeElement(canvas, 0.25);
        }
        
        // Time penalty
        timeLeft = Math.max(0, timeLeft - 4);
        spawnTextParticle(w.x, w.y - 20, '-4 วินาที', '#c1442d');

        sfxWrong();
        flashColor = 'rgba(193,68,45,0.22)';
        flashTime = 0.2;
        if (vs && vs.mode) {
            vs.report(score, { correct: correctCount });
        }
    }

    /* ================= HAND TRACKING (KampaiHands) ================= */
    let hands = null;
    let handsReady = false;

    function createHandsEngine() {
        if (!window.KampaiHands || typeof window.KampaiHands.create !== 'function') return null;
        return window.KampaiHands.create({
            video: videoEl,
            getCanvasSize: () => ({ w: canvas.width, h: canvas.height }),
            hands: {
                maxNumHands: 1,
                modelComplexity: 1,
                minConfidence: 0.6,
                cameraWidth: 1280,
                cameraHeight: 720
            },
            onStatus: (status) => {
                if (status === 'camera-on') {
                    handsReady = true;
                    camStatus.textContent = '✅ กล้องพร้อมแล้ว! กดเริ่มเกมได้เลย';
                    camBtn.disabled = true;
                } else if (status === 'no-camera' || status === 'no-hands-lib' || status === 'no-video') {
                    handsReady = false;
                    camStatus.textContent = '👆 โหมดแตะ/ลากนิ้วบนจอพร้อมเล่นแล้ว!';
                    camBtn.disabled = false;
                }
            }
        });
    }

    async function requestCamera() {
        camStatus.textContent = 'กำลังขอสิทธิ์กล้อง...';
        stopCamera();
        try {
            hands = createHandsEngine();
            if (!hands) throw new Error('KampaiHands unavailable');
            await hands.start();
            startBtn.disabled = false;
        } catch (err) {
            hands = null;
            handsReady = false;
            camBtn.disabled = false;
            camStatus.textContent = '👆 ไม่พบกล้อง — ใช้เมาส์หรือแตะลากบนจอเล่นได้เลย';
        }
    }

    function stopCamera() {
        if (hands && typeof hands.stop === 'function') {
            try { hands.stop(); } catch (e) { console.warn(e); }
        }
        hands = null;
        if (videoEl && videoEl.srcObject && typeof videoEl.srcObject.getTracks === 'function') {
            try {
                videoEl.srcObject.getTracks().forEach(track => track.stop());
            } catch (e) { console.warn(e); }
            videoEl.srcObject = null;
        }
        handsReady = false;
        smoothX = null;
        smoothY = null;
        if (camBtn) camBtn.disabled = false;
        if (camStatus) camStatus.textContent = '';
        if (targetInstructionBanner) {
            targetInstructionBanner.classList.add('hidden');
        }
    }
    window.__wnStopCamera = stopCamera;

    /* ================= SLICE DETECTION ================= */
    function pointSegDist(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1, dy = y2 - y1;
        const len2 = dx * dx + dy * dy;
        if (len2 === 0) return Math.hypot(px - x1, py - y1);
        let t = ((px - x1) * dx + (py - y1) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = x1 + t * dx, cy = y1 + t * dy;
        return Math.hypot(px - cx, py - cy);
    }

    function checkSlices() {
        if (handTrail.length < 2) return;
        const p2 = handTrail[handTrail.length - 1];
        const p1 = handTrail[handTrail.length - 2];
        const moveDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        if (moveDist < 6) return; // ignore near-static hand
        for (const w of words) {
            if (w.sliced) continue;
            const d = pointSegDist(w.x, w.y, p1.x, p1.y, p2.x, p2.y);
            if (d < w.r) {
                w.sliced = true;
                if (w.isTarget) {
                    addScore(w);
                    // Spawn a visual slash cut mark aligned with the slice angle passing through the word center
                    const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
                    const L = w.r * 2.2;
                    const x1 = w.x - Math.cos(angle) * L;
                    const y1 = w.y - Math.sin(angle) * L;
                    const x2 = w.x + Math.cos(angle) * L;
                    const y2 = w.y + Math.sin(angle) * L;
                    cutMarks.push({
                        x1, y1, x2, y2,
                        color: '#ffffff',
                        glowColor: w.color,
                        life: 0.35,
                        age: 0
                    });
                } else {
                    wrongSlice(w);
                }
            }
        }
    }

    /* Mouse/Touch Slicing Fallback */
    let isMouseDown = false;
    canvas.addEventListener('mousedown', (e) => {
        if (state !== 'playing') return;
        isMouseDown = true;
        updateTrailPos(e.clientX, e.clientY);
    });
    canvas.addEventListener('mousemove', (e) => {
        if (state !== 'playing' || !isMouseDown) return;
        updateTrailPos(e.clientX, e.clientY);
    });
    canvas.addEventListener('mouseup', () => {
        isMouseDown = false;
        fingertip = null;
        handTrail = [];
    });
    canvas.addEventListener('mouseleave', () => {
        isMouseDown = false;
        fingertip = null;
        handTrail = [];
    });

    canvas.addEventListener('touchstart', (e) => {
        if (state !== 'playing') return;
        const t = e.touches[0];
        updateTrailPos(t.clientX, t.clientY);
    });
    canvas.addEventListener('touchmove', (e) => {
        if (state !== 'playing') return;
        const t = e.touches[0];
        updateTrailPos(t.clientX, t.clientY);
    });
    canvas.addEventListener('touchend', () => {
        fingertip = null;
        handTrail = [];
    });

    function updateTrailPos(mx, my) {
        fingertip = { x: mx, y: my };
        handTrail.push({ x: mx, y: my, t: performance.now() });
        if (handTrail.length > 8) handTrail.shift();
    }

    /* ================= DRAWING ================= */
    function updateVideoLayout() {
        const vw = videoEl.videoWidth || 1280;
        const vh = videoEl.videoHeight || 720;
        const scale = Math.max(canvas.width / vw, canvas.height / vh);
        const dw = vw * scale, dh = vh * scale;
        const dx = (canvas.width - dw) / 2, dy = (canvas.height - dh) / 2;
        videoLayout = { scale, dw, dh, dx, dy };
    }

    function drawVideoMirrored() {
        if (videoEl.readyState < 2) return;
        ctx.save();
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        
        const vw = videoEl.videoWidth, vh = videoEl.videoHeight;
        if (vw && vh) {
            updateVideoLayout();
            const { dw, dh, dx, dy } = videoLayout;
            ctx.globalAlpha = 1.0;
            ctx.drawImage(videoEl, dx, dy, dw, dh);
        }
        ctx.restore();
    }

    function drawWords() {
        for (const w of words) {
            ctx.beginPath();
            ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
            ctx.fillStyle = w.color;
            ctx.globalAlpha = w.sliced ? 0 : 0.92;
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(255,255,255,0.4)';
            ctx.stroke();
            ctx.globalAlpha = 1;
            if (!w.sliced) {
                ctx.fillStyle = '#0f1b24';
                ctx.font = "700 " + Math.max(18, w.r * 0.5) + "px 'Mitr', sans-serif";
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(w.text, w.x, w.y + 2);
            }
        }
    }

    function drawCutMarks() {
        ctx.save();
        for (const c of cutMarks) {
            const progress = c.age / c.life;
            const alpha = 1 - progress;
            ctx.globalAlpha = alpha;
            
            // Outer glow line
            ctx.strokeStyle = c.glowColor;
            ctx.lineWidth = 14 * (1 - progress * 0.4);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(c.x1, c.y1);
            ctx.lineTo(c.x2, c.y2);
            ctx.stroke();
            
            // Inner white core line
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 4 * (1 - progress * 0.4);
            ctx.beginPath();
            ctx.moveTo(c.x1, c.y1);
            ctx.lineTo(c.x2, c.y2);
            ctx.stroke();
        }
        ctx.restore();
        ctx.globalAlpha = 1.0;
    }

    function drawTrail() {
        if (handTrail.length < 2) return;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < handTrail.length; i++) {
            const a = handTrail[i - 1], b = handTrail[i];
            const alpha = i / handTrail.length;
            ctx.strokeStyle = `rgba(232,182,76,${alpha * 0.9})`;
            ctx.lineWidth = 4 + alpha * 10;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        }
        ctx.restore();
        if (fingertip) {
            ctx.beginPath();
            ctx.arc(fingertip.x, fingertip.y, 9, 0, Math.PI * 2);
            ctx.fillStyle = '#f6d98a';
            ctx.shadowColor = '#e8b64c';
            ctx.shadowBlur = 18;
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }

    /* ================= MAIN LOOP ================= */
    function loop(ts) {
        if (!lastFrameTime) lastFrameTime = ts;
        const dt = Math.min(0.05, (ts - lastFrameTime) / 1000);
        lastFrameTime = ts;

        // Decaying slice trail points dynamically to keep drawing smooth
        const now = performance.now();
        handTrail = handTrail.filter(pt => now - pt.t < 180);

        // Update cut marks age
        for (const c of cutMarks) {
            c.age += dt;
        }
        cutMarks = cutMarks.filter(c => c.age < c.life);

        // Clear canvas with solid white background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawVideoMirrored();

        if (state === 'playing' && !isPaused) {
            if (hands && hands.mode === 'camera') {
                const ptr = hands.leftPointer && hands.leftPointer.active
                    ? hands.leftPointer
                    : (hands.rightPointer && hands.rightPointer.active ? hands.rightPointer : null);
                if (ptr) updateTrailPos(ptr.x, ptr.y);
            }
            elapsed += dt;
            spawnTimer += dt;
            
            // Mixed Mode: Rotate target category every 15 seconds
            if (selectedMode === 'mix') {
                mixTimer += dt;
                if (mixTimer >= 15) {
                    mixTimer = 0;
                    rotateTargetCategory();
                }
            }

            // difficulty ramp
            spawnInterval = Math.max(550, CFG.SPAWN_INTERVAL - elapsed * 12);
            if (spawnTimer > spawnInterval / 1000) {
                spawnTimer = 0;
                spawnWord();
            }

            updateWords(dt);
            checkSlices();
            updateParticles(dt);
            if (juicePool) juicePool.update(dt);

            timeLeft -= dt;
            if (timeLeft <= 0) {
                timeLeft = 0;
                endGame();
            }
            timerBox.textContent = Math.ceil(timeLeft);
        }

        drawWords();
        drawParticles();
        if (juicePool) juicePool.draw(ctx);
        drawCutMarks();
        drawTrail();

        if (flashTime > 0) {
            flashTime -= dt;
            ctx.fillStyle = flashColor;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    /* ================= FLOW / SCREENS ================= */
    function hideAllScreens() {
        [startScreen, gameOverScreen, leaderboardScreen].forEach(s => s.classList.add('hidden'));
    }
    function showScreen(el) {
        hideAllScreens();
        el.classList.remove('hidden');
    }

    function startGame() {
        playerName = (ksdk && ksdk.student) ? (ksdk.student.displayName || ksdk.student.name) : 'ผู้เล่น';
        isPaused = false;
        ensureAudio();
        if (window.KampaiJuice && typeof window.KampaiJuice.reset === 'function') window.KampaiJuice.reset();
        if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') window.KAMPAI.beginRound();
        resetGame();
        correctCount = 0;
        scoreBox.textContent = '0';
        comboText.textContent = 'คอมโบ x0';
        timerBox.textContent = GAME_DURATION;
        playerNameTag.textContent = '🥷 ' + playerName;
        playerNameTag.classList.remove('hidden');
        hud.classList.remove('hidden');
        hideAllScreens();
        
        if (selectedMode === 'mix') {
            targetCategory = CATEGORIES[Math.floor(qrand() * CATEGORIES.length)];
            mixTimer = 0;
        } else {
            targetCategory = selectedMode;
        }
        updateTargetBanner();

        if (ksdk && ksdk.sound) {
            if (typeof ksdk.sound.defaultBgm === 'function') ksdk.sound.defaultBgm(CFG.BGM_PRESET || 'arcade');
            if (typeof ksdk.sound.bgmStart === 'function') ksdk.sound.bgmStart();
            if (typeof ksdk.sound.speak === 'function') ksdk.sound.speak(`ฟันเฉพาะ ${CATEGORY_NAMES_TH[targetCategory]}`, 'th-TH');
        }
        
        state = 'playing';
    }

    function endGame(fromVersusEnd) {
        if (state === 'over') return;
        state = 'over';
        stopCamera();
        hud.classList.add('hidden');
        playerNameTag.classList.add('hidden');
        if (targetInstructionBanner) {
            targetInstructionBanner.classList.add('hidden');
        }
        
        if (ksdk && ksdk.sound) {
            if (typeof ksdk.sound.stopSpeak === 'function') ksdk.sound.stopSpeak();
            if (typeof ksdk.sound.bgmStop === 'function') ksdk.sound.bgmStop();
        }
        
        saveScore(playerName, score);
        
        if (!fromVersusEnd && vs && typeof vs.finish === 'function' && vs.finish(score, { correct: correctCount })) {
            return;
        }
        
        if (ksdk && ksdk.sound) {
            if (score > 0 && typeof ksdk.sound.victory === 'function') ksdk.sound.victory();
            else if (typeof ksdk.sound.gameOver === 'function') ksdk.sound.gameOver();
        }
        if (window.KampaiJuice && typeof window.KampaiJuice.feedback === 'function') {
            window.KampaiJuice.feedback(score > 0 ? 'large' : 'small', { x: canvas.width / 2, y: canvas.height / 3, color: '#f6d98a' });
        }
        
        if (window.KAMPAI) {
            KAMPAI.submitScore(score, { mode: (vs && vs.mode) || 'solo' });
        }
        
        document.getElementById('finalScore').textContent = score;
        document.getElementById('finalCombo').textContent = 'คอมโบสูงสุด: x' + combo;
        showScreen(gameOverScreen);
    }

    /* ================= LEADERBOARD ================= */
    function loadLB() {
        try {
            return JSON.parse(localStorage.getItem(LB_KEY)) || [];
        } catch (e) {
            return [];
        }
    }
    function saveScore(name, sc) {
        const lb = loadLB();
        lb.push({ name, score: sc, ts: Date.now() });
        lb.sort((a, b) => b.score - a.score);
        localStorage.setItem(LB_KEY, JSON.stringify(lb.slice(0, 20)));
    }
    function renderLB() {
        const list = document.getElementById('lbList');
        list.innerHTML = '';
        
        let lb = [];
        if (ksdk && ksdk.leaderboard && ksdk.leaderboard.length > 0) {
            lb = ksdk.leaderboard.map(item => ({
                name: item.student_name || 'ผู้เล่น',
                score: item.score
            }));
        } else {
            lb = loadLB();
        }
        
        if (lb.length === 0) {
            list.innerHTML = '<li style="justify-content:center;color:rgba(243,236,216,0.5)">ยังไม่มีคะแนน เล่นเกมก่อนนะ!</li>';
            return;
        }
        lb.slice(0, 10).forEach((entry, i) => {
            const li = document.createElement('li');
            li.innerHTML = `<span class="rank">#${i + 1}</span><span class="nm">${escapeHTML(entry.name)}</span><span class="sc">${entry.score}</span>`;
            list.appendChild(li);
        });
    }
    function escapeHTML(s) {
        return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    /* ================= EVENTS ================= */
    camBtn.addEventListener('click', requestCamera);
    startBtn.addEventListener('click', startGame);
    vsBtn.addEventListener('click', () => {
        stopCamera();
        if (vs) {
            vs.openMenu();
        } else {
            alert('Versus mode is not ready yet.');
        }
    });
    
    document.getElementById('nextPlayerBtn').addEventListener('click', () => {
        stopCamera();
        startGame();
    });
    const finishTestBtn = document.getElementById('btnFinishTest');
    if (finishTestBtn) {
        finishTestBtn.addEventListener('click', () => endGame());
    }
    document.addEventListener('visibilitychange', () => {
        isPaused = !!document.hidden;
        if (isPaused && ksdk && ksdk.sound && typeof ksdk.sound.stopSpeak === 'function') {
            ksdk.sound.stopSpeak();
        }
    });
    window.addEventListener('beforeunload', stopCamera);
    document.getElementById('showLbFromStart').addEventListener('click', () => {
        renderLB();
        showScreen(leaderboardScreen);
    });
    document.getElementById('showLbFromEnd').addEventListener('click', () => {
        renderLB();
        showScreen(leaderboardScreen);
    });
    // Bind category selection buttons
    const catButtons = document.querySelectorAll('.cat-btn');
    catButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            catButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedMode = btn.dataset.category;
        });
    });

    document.getElementById('closeLbBtn').addEventListener('click', () => {
        showScreen(state === 'over' ? gameOverScreen : startScreen);
    });
})();
