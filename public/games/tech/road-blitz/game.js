/* game.js — Road Blitz v3.0 (ซิ่งทางหลวงดิจิทัล — 3 Stages, Computing Gates, Near-Miss, Boss & Cloud Save) */
const GAME_SLUG = 'road-blitz';

(function (global) {
  'use strict';

  var CFG = global.GAME_CONFIG;
  var DATA = global.GAME_DATA;

  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas.getContext('2d');
  var appEl = document.getElementById('app-container');

  // HUD & Overlays
  var hudOverlay = document.getElementById('hud-overlay');
  var hudStage = document.getElementById('hud-stage');
  var hudDistance = document.getElementById('hud-distance');
  var hudScore = document.getElementById('hud-score');
  var hudArmor = document.getElementById('hud-armor');
  var hudCombo = document.getElementById('hud-combo');
  var hudSpeed = document.getElementById('hud-speed');
  var fuelTrack = document.getElementById('fuel-track');
  var fuelBarFill = document.getElementById('fuel-bar-fill');
  var nitroBarFill = document.getElementById('nitro-bar-fill');
  var gateBannerEl = document.getElementById('gate-banner');
  var gateTopicEl = document.getElementById('gate-topic');
  var gateEtaEl = document.getElementById('gate-eta');
  var gatePromptEl = document.getElementById('gate-prompt');
  var safetyTipEl = document.getElementById('safety-tip');
  var touchControls = document.getElementById('touch-controls');
  var btnTouchNitro = document.getElementById('btn-touch-nitro');

  var startScreen = document.getElementById('start-screen');
  var guideModal = document.getElementById('guide-modal');
  var pauseScreen = document.getElementById('pause-screen');
  var stageClearScreen = document.getElementById('stage-clear-screen');
  var gameOverScreen = document.getElementById('game-over-screen');
  var msBest = document.getElementById('ms-best');
  var msPlays = document.getElementById('ms-plays');

  var art = new global.RoadArt();
  var sound = new global.RoadSound();
  var juicePool = (global.KampaiJuice && global.KampaiJuice.createParticlePool)
    ? global.KampaiJuice.createParticlePool(100)
    : null;

  // ═══ PERSISTENCE & SUPABASE CLOUD SAVE ═══
  var STORAGE_KEY = 'kampai_road_blitz_v3';
  var cloudVersion = 1;
  var profile = {
    schema_version: 1,
    bestScore: parseInt(localStorage.getItem('road_blitz_best_score') || '0', 10) || 0,
    runs: 0,
    wins: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    selectedGrade: 'p34',
    selectedSkin: 'red',
    topicMastery: {}
  };

  function loadLocalProfile() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') profile = Object.assign({}, profile, parsed);
      }
    } catch (e) {}
  }

  function saveLocalProfile() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      localStorage.setItem('road_blitz_best_score', String(profile.bestScore || 0));
    } catch (e) {}
  }

  function mergeCloudProfile(payload) {
    if (!payload || !payload.save_state) return;
    if (typeof payload.state_version === 'number') cloudVersion = payload.state_version;
    var s = payload.save_state;
    profile.bestScore = Math.max(profile.bestScore || 0, Number(s.bestScore) || 0);
    profile.runs = Math.max(profile.runs || 0, Number(s.runs) || 0);
    profile.wins = Math.max(profile.wins || 0, Number(s.wins) || 0);
    profile.totalCorrect = Math.max(profile.totalCorrect || 0, Number(s.totalCorrect) || 0);
    profile.totalAnswered = Math.max(profile.totalAnswered || 0, Number(s.totalAnswered) || 0);
    if (s.selectedGrade) profile.selectedGrade = s.selectedGrade;
    if (s.selectedSkin) profile.selectedSkin = s.selectedSkin;
    if (s.topicMastery && typeof s.topicMastery === 'object') {
      profile.topicMastery = Object.assign({}, profile.topicMastery, s.topicMastery);
    }
    saveLocalProfile();
    syncMenuSelectors();
    updateCloudStrip('☁️ ซิงก์โปรไฟล์แล้ว');
  }

  function pushCloudSave() {
    saveLocalProfile();
    try {
      if (global.parent && global.parent !== global) {
        var key = 'rb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        global.parent.postMessage({
          type: 'road_blitz_save_profile',
          expectedVersion: cloudVersion,
          idempotencyKey: key,
          state: Object.assign({}, profile, { schema_version: 1 })
        }, '*');
        updateCloudStrip('☁️ กำลังบันทึก...');
      }
    } catch (e) {}
  }

  global.addEventListener('message', function (ev) {
    var d = ev && ev.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'init' && d.gameData && d.gameData.rpg) {
      mergeCloudProfile(d.gameData.rpg);
    } else if (d.type === 'rpgSaveResult') {
      if (d.rpg && d.rpg.save_state) mergeCloudProfile(d.rpg);
      updateCloudStrip(d.ok ? '☁️ บันทึกคลาวด์แล้ว' : '💾 บันทึกในเครื่องแล้ว');
    } else if (d.rpg && d.rpg.save_state) {
      mergeCloudProfile(d.rpg);
    }
  });

  function updateCloudStrip(statusText) {
    var bestEl = document.getElementById('menu-best');
    var accEl = document.getElementById('menu-acc');
    var stEl = document.getElementById('cloud-status');
    if (bestEl) bestEl.textContent = String(profile.bestScore || 0);
    if (accEl) {
      accEl.textContent = profile.totalAnswered > 0
        ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100) + '%'
        : '—';
    }
    if (stEl && statusText) stEl.textContent = statusText;
  }

  // ═══ KAMPAI SDK + VERSUS ═══
  if (global.KAMPAI) {
    global.KAMPAI.setSlug(GAME_SLUG);
    global.KAMPAI.onReady(function (k) {
      try {
        global.KAMPAI.sound.defaultBgm(CFG.defaultBgmPreset || 'arcade');
        global.KAMPAI.sound.mountToggles();
        if (k && k.stats) {
          if (k.stats.personalBest) profile.bestScore = Math.max(profile.bestScore, k.stats.personalBest);
          if (msBest) msBest.textContent = String(k.stats.bestScore || 0);
          if (msPlays) msPlays.textContent = String(k.stats.playCount || 0);
          updateCloudStrip();
        }
        if (k && k.rpg && k.rpg.save_state) mergeCloudProfile(k.rpg);
      } catch (e) {}
    });
  }

  var vs = (global.KampaiVersus && global.KampaiVersus.create) ? global.KampaiVersus.create({
    duration: 60,
    title: 'Road Blitz — ซิ่งทางหลวงดิจิทัล',
    rankBy: 'score',
    onPlay: function (ctxVs) {
      startGame({ mode: 'versus', rng: ctxVs && ctxVs.rng });
    },
    onEnd: function () {
      state.fromVersusEnd = true;
      finishRound('หมดเวลาการแข่งขัน!', false);
    }
  }) : null;

  // ═══ LOGICAL VIEWPORT (100% uniform 1:1 pixels on desktop, tablet & portrait phone!) ═══
  var viewW = CFG.canvasWidth;
  var viewH = CFG.canvasHeight;
  var activeRoadW = CFG.roadWidth;

  function resizeCanvas() {
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    var rect = appEl.getBoundingClientRect();
    var w = Math.max(320, Math.round(rect.width));
    var h = Math.max(240, Math.round(rect.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (w >= h) {
      viewH = 720;
      viewW = Math.round((w / h) * viewH);
    } else {
      viewW = 540;
      viewH = Math.round((h / w) * viewW);
    }
    activeRoadW = Math.min(CFG.roadWidth, viewW - 56);
    if (player && state.phase !== 'PLAYING') {
      player.x = viewW * 0.5;
      player.y = getPlayerY();
    }
  }

  function getPlayerY() {
    return viewH > viewW ? (viewH - 255) : (viewH - 155);
  }

  function getLaneGeometry() {
    var roadLeft = (viewW - activeRoadW) * 0.5;
    var innerLeft = roadLeft + CFG.shoulderWidth;
    var innerW = activeRoadW - CFG.shoulderWidth * 2;
    var laneW = innerW / CFG.laneCount;
    return { roadLeft: roadLeft, innerLeft: innerLeft, innerW: innerW, laneW: laneW };
  }

  function getLaneCenterX(laneIdx) {
    var g = getLaneGeometry();
    return g.innerLeft + (laneIdx + 0.5) * g.laneW;
  }

  function getLaneIndexForX(x) {
    var g = getLaneGeometry();
    var rel = Math.floor((x - g.innerLeft) / g.laneW);
    return Math.max(0, Math.min(CFG.laneCount - 1, rel));
  }

  // ═══ GAME STATE ═══
  var state = {
    phase: 'MENU', // MENU | PLAYING | PAUSED | STAGE_CLEAR | OVER
    mode: 'adventure', // adventure | practice | versus
    rng: Math.random,
    deck: null,
    stageIdx: 0,
    score: 0,
    distance: 0,
    stageStartDist: 0,
    fuel: CFG.initialFuel,
    armor: CFG.maxArmor,
    nitro: 0,
    nitroTimer: 0,
    speed: CFG.baseSpeed,
    scrollPx: 0,
    combo: 0,
    nearMisses: 0,
    correctGates: 0,
    fever: false,
    trafficTimer: 0,
    fuelTimer: 0,
    hazardTimer: 0,
    exhaustTimer: 0,
    nextGateDist: 1450,
    toastTimer: 0,
    pausedByVis: false,
    fromVersusEnd: false,
    submitted: false,
    skinIdx: 0,
    gate: null,
    boss: { active: false, x: 480, y: -140, targetY: 165, shieldHp: 0, maxShield: CFG.bossHitsToBreak, hitFlash: 0, lane: 1, laneTimer: 0 }
  };

  var player = {
    x: 480,
    y: 565,
    width: CFG.carWidth,
    height: CFG.carHeight,
    vx: 0,
    tilt: 0,
    isSpinning: false,
    spinAngle: 0,
    spinTimer: 0,
    invulnTimer: 0
  };

  var keys = { left: false, right: false, boost: false, brake: false };
  var traffic = [];
  var pickups = [];
  var hazards = [];
  var rafId = 0;
  var lastTs = 0;

  global.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function showToast(text, kind, duration) {
    safetyTipEl.textContent = text;
    safetyTipEl.className = 'diag-toast ' + (kind || '');
    safetyTipEl.classList.remove('hidden');
    state.toastTimer = duration || 2.8;
  }

  function getSkinIndex(skinId) {
    for (var i = 0; i < CFG.skins.length; i++) {
      if (CFG.skins[i].id === skinId) return CFG.skins[i].idx;
    }
    return 0;
  }

  function updateHUD() {
    var st = DATA.stages[state.stageIdx];
    hudStage.textContent = st.shortName;
    hudDistance.textContent = (state.distance / 1000).toFixed(1) + ' / ' + (st.targetDistance / 1000).toFixed(1) + ' KM';
    hudScore.textContent = String(state.score);
    hudSpeed.textContent = Math.round(state.speed * 0.42) + ' KM/H';

    if (state.mode === 'practice') {
      hudArmor.textContent = '♾️ ฝึกซ้อม';
    } else {
      var s = '';
      for (var i = 0; i < CFG.maxArmor; i++) s += (i < state.armor ? '🛡️' : '🖤');
      hudArmor.textContent = s;
    }

    if (state.combo >= 2) {
      hudCombo.textContent = state.fever ? ('🔥 x' + state.combo + ' FEVER') : ('🔥 x' + state.combo);
      hudCombo.classList.remove('hidden');
    } else {
      hudCombo.classList.add('hidden');
    }

    var fp = Math.max(0, Math.min(100, state.fuel));
    fuelBarFill.style.width = fp + '%';
    fuelTrack.classList.toggle('fuel-low', fp < 26);

    var np = Math.max(0, Math.min(100, state.nitro));
    nitroBarFill.style.width = np + '%';
    var ready = state.nitro >= 100 || state.nitroTimer > 0;
    nitroBarFill.classList.toggle('ready', ready);
    btnTouchNitro.classList.toggle('ready', ready);
  }

  function triggerNitro() {
    if (state.phase !== 'PLAYING') return;
    if (state.nitro < 100 || state.nitroTimer > 0) return;
    state.nitro = 0;
    state.nitroTimer = CFG.nitroDuration;
    sound.play('nitro', 0.85);
    art.spawnFx('fx_nitro', player.x, player.y + 42, 1.75, 0.45);
    art.addPopup(player.x, player.y - 54, '⚡ NITRO OVERDRIVE!', '#38bdf8', 30);
    art.triggerFlash('#38bdf8');
    if (global.KampaiJuice) {
      global.KampaiJuice.feedback('medium', { pool: juicePool, x: player.x, y: player.y, color: '#38bdf8', text: 'NITRO!' });
    }
    updateHUD();
  }

  // ═══ KNOWLEDGE HIGHWAY GATE & BOSS FIREWALL ═══
  function spawnKnowledgeGate(isBossGate) {
    var q = state.deck.nextGateQuestion();
    // Place gate cleanly ahead so elementary students have >= 5.5s to read before reaching player.y!
    var approachSpeed = Math.max(250, state.speed * 0.42);
    var startY = player.y - approachSpeed * CFG.gateApproachSeconds;
    state.gate = {
      active: true,
      resolved: false,
      pickedLane: -1,
      isBossGate: !!isBossGate,
      question: q,
      choices: q.choices,
      correctLane: q.correctLane,
      y: Math.min(-180, startY),
      speed: approachSpeed
    };
    gateBannerEl.classList.toggle('boss-gate', !!isBossGate);
    gateTopicEl.textContent = (isBossGate ? '⚡ ทลายไฟร์วอลล์บอส · ' : '💻 ') + q.topicLabel;
    gatePromptEl.textContent = q.prompt;
    gateEtaEl.textContent = 'เลือกเลนคำตอบ!';
    gateBannerEl.classList.remove('hidden');
    sound.speakThai(q.prompt);
  }

  function resolveKnowledgeGate() {
    var g = state.gate;
    if (!g || g.resolved) return;
    g.resolved = true;
    var lane = getLaneIndexForX(player.x);
    g.pickedLane = lane;
    var isCorrect = (lane === g.correctLane);
    var rec = state.deck.record(g.question, isCorrect);

    if (isCorrect) {
      state.correctGates++;
      state.combo++;
      var wasFever = state.fever;
      state.fever = state.combo >= CFG.feverThreshold;
      var mult = (state.nitroTimer > 0 ? 1.5 : 1) * (state.fever ? 1.5 : 1);
      var pts = Math.round(CFG.gateCorrectScore * mult);
      state.score += pts;
      state.fuel = Math.min(CFG.maxFuel, state.fuel + CFG.gateFuelBonus);
      state.nitro = Math.min(100, state.nitro + 45);

      sound.play('gate_ok', 0.85);
      sound.setBgmIntensity(Math.min(1, 0.25 + state.combo * 0.16));
      art.spawnFx('fx_gate_ok', player.x, player.y - 20, 1.85, 0.55);
      art.burst(player.x, player.y - 20, '#4ade80', 18, 280);
      art.addPopup(player.x, player.y - 52, '✅ +' + pts + ' +FUEL!', '#4ade80', 30);
      art.triggerFlash('#22c55e');

      if (!wasFever && state.fever) {
        sound.play('fever', 0.85);
        showToast('🔥 FEVER OVERDRIVE! คะแนน ×1.5!', 'ok', 2.4);
      } else {
        showToast(rec.diagnostic, 'ok', 2.8);
      }

      if (global.KampaiJuice) {
        global.KampaiJuice.feedback('large', { pool: juicePool, x: player.x, y: player.y - 30, color: '#4ade80', text: '+' + pts });
      }
      if (vs) vs.report(state.score, { correct: state.correctGates });

      // Boss Firewall Laser Attack!
      if (state.boss.active) {
        state.boss.shieldHp--;
        state.boss.hitFlash = 0.35;
        art.addLaser(player.x, player.y - 40, state.boss.x, state.boss.y + 40, '#38bdf8');
        sound.play('shield_hit', 0.88);
        art.spawnFx('fx_hit', state.boss.x, state.boss.y + 20, 1.65, 0.42);
        if (global.KampaiJuice) global.KampaiJuice.addTrauma(0.32);

        if (state.boss.shieldHp <= 0) {
          state.score += CFG.bossBreakScore;
          sound.play('crash', 0.9);
          art.spawnFx('fx_crash', state.boss.x, state.boss.y, 2.2, 0.72);
          art.burst(state.boss.x, state.boss.y, '#f97316', 32, 380);
          art.addPopup(state.boss.x, state.boss.y, '💥 FIREWALL BREAK +' + CFG.bossBreakScore, '#fb923c', 32);
          art.triggerFlash('#f97316');
          state.boss.active = false;
          gateBannerEl.classList.add('hidden');
          if (vs) vs.report(state.score, { correct: state.correctGates });
          triggerStageClear();
          return;
        }
      }
    } else {
      state.combo = 0;
      state.fever = false;
      state.speed = Math.max(CFG.minSpeed, state.speed * 0.68);
      sound.play('gate_wrong', 0.85);
      sound.setBgmIntensity(0.15);
      art.spawnFx('fx_hit', player.x, player.y - 16, 1.5, 0.4);
      art.addPopup(player.x, player.y - 50, '⚡ EMP ชะลอ!', '#fda4af', 28);
      art.triggerFlash('#ef4444');
      showToast(rec.diagnostic, 'warn', 3.6);
      if (global.KampaiJuice) global.KampaiJuice.addTrauma(0.28);
    }

    setTimeout(function () {
      if (state.gate === g) {
        gateBannerEl.classList.add('hidden');
      }
    }, 850);
    updateHUD();
  }

  function startBossEncounter() {
    var st = DATA.stages[state.stageIdx];
    state.boss.active = true;
    state.boss.x = getLaneCenterX(1);
    state.boss.y = -150;
    state.boss.targetY = viewH > viewW ? 260 : 185;
    state.boss.shieldHp = CFG.bossHitsToBreak;
    state.boss.maxShield = CFG.bossHitsToBreak;
    state.boss.hitFlash = 0;
    state.boss.lane = 1;
    state.boss.laneTimer = 2.6;
    // Clear crowded traffic during boss firewall duel so gates stay crystal-clear
    traffic = traffic.filter(function (t) { return t.y > player.y + 40; });
    sound.play('boss_warn', 0.88);
    showToast('⚠️ ' + st.bossName + ' ปิดทางหลวง! ตอบประตูโค้ดดิ้งถูก 2 ครั้งเพื่อทลายไฟร์วอลล์!', 'boss', 3.4);
    sound.speakThai('บอสปรากฏตัว พุ่งผ่านเลนคำตอบที่ถูกต้องเพื่อทำลายไฟร์วอลล์');
    if (!state.gate || !state.gate.active) {
      spawnKnowledgeGate(true);
    }
  }

  // ═══ SPAWNING (Fair, Never Blocking All 3 Lanes!) ═══
  function spawnTraffic() {
    // Pause traffic spawning when a Knowledge Gate is right near the player so reading stays comfortable
    if (state.gate && state.gate.active && state.gate.y > -60 && state.gate.y < player.y + 120) return;

    var rand = state.rng;
    var lane = Math.floor(rand() * CFG.laneCount);
    // Guarantee we NEVER wall off all 3 lanes simultaneously!
    var occupiedLanes = {};
    for (var i = 0; i < traffic.length; i++) {
      if (traffic[i].y < 210) occupiedLanes[traffic[i].lane] = true;
    }
    if (Object.keys(occupiedLanes).length >= 2) return;
    if (occupiedLanes[lane]) lane = (lane + 1) % CFG.laneCount;
    if (occupiedLanes[lane]) return;

    var typeIdx = Math.floor(rand() * DATA.rivalTypes.length);
    var rType = DATA.rivalTypes[typeIdx];
    var spawnY = state.boss.active ? (state.boss.y + 135) : -140;
    traffic.push({
      type: rType,
      lane: lane,
      targetLane: lane,
      x: getLaneCenterX(lane),
      y: spawnY,
      speedRatio: rType.speedRatio,
      signalDir: 0,
      signalTimer: 0,
      tilt: 0,
      nearMissed: false,
      willWeave: rType.weaves && rand() < 0.35
    });
  }

  function spawnFuelCan() {
    var lane = Math.floor(state.rng() * CFG.laneCount);
    pickups.push({
      lane: lane,
      x: getLaneCenterX(lane),
      y: -60,
      size: CFG.pickupSize,
      phase: state.rng() * Math.PI * 2
    });
  }

  function spawnOilSlick() {
    var lane = Math.floor(state.rng() * CFG.laneCount);
    hazards.push({
      lane: lane,
      x: getLaneCenterX(lane),
      y: -60,
      width: CFG.slickWidth,
      height: CFG.slickHeight
    });
  }

  // ═══ PHYSICS & UPDATE ═══
  function update(dt) {
    var st = DATA.stages[state.stageIdx];

    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) safetyTipEl.classList.add('hidden');
    }
    if (state.nitroTimer > 0) {
      state.nitroTimer = Math.max(0, state.nitroTimer - dt);
    }
    if (player.invulnTimer > 0) {
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    }

    // Target Speed & Fuel Management
    var targetSpd = CFG.baseSpeed + state.stageIdx * 36;
    var drain = CFG.normalFuelDrainPerSec;
    if (state.nitroTimer > 0) {
      targetSpd = CFG.maxSpeed + CFG.nitroBonusSpeed;
      drain = CFG.normalFuelDrainPerSec * 0.4;
    } else if (keys.boost) {
      targetSpd = CFG.maxSpeed;
      drain = CFG.boostFuelDrainPerSec;
    } else if (keys.brake) {
      targetSpd = CFG.minSpeed;
      drain = CFG.normalFuelDrainPerSec * 0.55;
    }

    state.speed += (targetSpd - state.speed) * Math.min(1, dt * 6);
    state.scrollPx += state.speed * dt;

    var distDelta = state.speed * CFG.metersPerPixel * dt;
    state.distance += distDelta;
    state.score += Math.floor(distDelta * CFG.distanceScoreRate * (state.fever ? 1.5 : 1));

    // Fuel decay (unlimited in Practice mode)
    if (state.mode !== 'practice') {
      state.fuel -= drain * dt;
      if (state.fuel <= 0) {
        state.fuel = 0;
        updateHUD();
        finishRound('⛽ น้ำมันหมดกลางทาง! เก็บถังแดงหรือตอบประตูโค้ดดิ้งเพื่อเติมพลัง', false);
        return;
      }
    } else {
      state.fuel = Math.max(40, state.fuel - drain * 0.25 * dt);
    }

    // Player steering & gentle banking tilt
    var g = getLaneGeometry();
    var minX = g.innerLeft + player.width * 0.52;
    var maxX = g.innerLeft + g.innerW - player.width * 0.52;

    if (player.isSpinning) {
      player.spinAngle += 11 * dt;
      player.spinTimer -= dt;
      if (player.spinTimer <= 0) {
        player.isSpinning = false;
        player.spinAngle = 0;
      }
    } else {
      var steerDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      player.x += steerDir * CFG.steerSpeed * dt;
      player.x = Math.max(minX, Math.min(maxX, player.x));
      var targetTilt = steerDir * 0.14;
      player.tilt += (targetTilt - player.tilt) * Math.min(1, dt * 14);
    }
    player.y = getPlayerY();

    // Exhaust particles
    state.exhaustTimer += dt;
    if (state.exhaustTimer >= (state.nitroTimer > 0 ? 0.035 : 0.09)) {
      state.exhaustTimer = 0;
      art.addExhaust(player.x - 12, player.y + 52, state.nitroTimer > 0);
      art.addExhaust(player.x + 12, player.y + 52, state.nitroTimer > 0);
    }

    // Boss trigger near end of Adventure Stage (80% distance)
    var stageDistProgress = (state.distance - state.stageStartDist) / Math.max(1, st.targetDistance - state.stageStartDist);
    if (state.mode === 'adventure' && !state.boss.active && stageDistProgress >= 0.78) {
      startBossEncounter();
    }

    // Update Boss Truck movement
    if (state.boss.active) {
      state.boss.y += (state.boss.targetY - state.boss.y) * Math.min(1, dt * 2.6);
      if (state.boss.hitFlash > 0) state.boss.hitFlash = Math.max(0, state.boss.hitFlash - dt);
      state.boss.laneTimer -= dt;
      if (state.boss.laneTimer <= 0) {
        state.boss.laneTimer = 2.4;
        state.boss.lane = Math.floor(state.rng() * CFG.laneCount);
      }
      var targetBossX = getLaneCenterX(state.boss.lane);
      state.boss.x += (targetBossX - state.boss.x) * Math.min(1, dt * 2.5);
    }

    // Trigger Knowledge Gates periodically OR during Boss Duel
    if (!state.gate || !state.gate.active) {
      if (state.boss.active) {
        spawnKnowledgeGate(true);
      } else if (state.distance >= state.nextGateDist) {
        state.nextGateDist = state.distance + CFG.gateIntervalMeters;
        spawnKnowledgeGate(false);
      }
    } else {
      var gate = state.gate;
      gate.y += gate.speed * dt;
      var remainingSec = Math.max(0, (player.y - gate.y) / Math.max(1, gate.speed));
      if (!gate.resolved) {
        gateEtaEl.textContent = remainingSec > 0.2 ? ('อีก ' + remainingSec.toFixed(1) + ' วิ') : 'พุ่งผ่าน!';
        if (gate.y >= player.y - 24) {
          resolveKnowledgeGate();
          if (state.phase !== 'PLAYING') return;
        }
      }
      if (gate.y > viewH + 100) {
        gate.active = false;
        gateBannerEl.classList.add('hidden');
      }
    }

    // Spawners
    state.trafficTimer += dt;
    var trafficGap = Math.max(0.75, 1.38 / st.spawnRate);
    if (state.trafficTimer >= trafficGap) {
      state.trafficTimer = 0;
      spawnTraffic();
    }

    state.fuelTimer += dt;
    var fuelGap = state.fuel < 40 ? 2.4 : 4.2;
    if (state.fuelTimer >= fuelGap) {
      state.fuelTimer = 0;
      spawnFuelCan();
    }

    state.hazardTimer += dt;
    if (state.hazardTimer >= 4.4 / st.spawnRate) {
      state.hazardTimer = 0;
      spawnOilSlick();
    }

    // Update Traffic + Fair Turn-Signal Telegraph + Near-Miss Combo!
    for (var i = traffic.length - 1; i >= 0; i--) {
      var t = traffic[i];
      var relSpeed = Math.max(120, state.speed * (1 - t.speedRatio * 0.55));
      t.y += relSpeed * dt;

      // Telegraph turn signal before gentle lane drift
      if (t.willWeave && t.y > 120 && t.y < player.y - 180 && t.signalDir === 0 && t.targetLane === t.lane) {
        var dir = t.lane === 0 ? 1 : (t.lane === 2 ? -1 : (state.rng() < 0.5 ? -1 : 1));
        t.signalDir = dir;
        t.signalTimer = 0.65;
      }
      if (t.signalTimer > 0) {
        t.signalTimer -= dt;
        if (t.signalTimer <= 0 && t.signalDir !== 0) {
          t.targetLane = Math.max(0, Math.min(2, t.lane + t.signalDir));
        }
      }
      var tx = getLaneCenterX(t.targetLane);
      var dxLane = tx - t.x;
      if (Math.abs(dxLane) > 2) {
        var stepX = Math.sign(dxLane) * Math.min(Math.abs(dxLane), 185 * dt);
        t.x += stepX;
        t.tilt = Math.sign(dxLane) * 0.1;
      } else {
        t.lane = t.targetLane;
        t.signalDir = 0;
        t.tilt *= 0.85;
      }

      // Collision check (forgiving inner box)
      var hitX = Math.abs(player.x - t.x) < (player.width * 0.42 + t.type.width * 0.42);
      var hitY = Math.abs(player.y - t.y) < (player.height * 0.42 + t.type.height * 0.42);
      if (hitX && hitY) {
        if (state.nitroTimer > 0) {
          // Nitro Energy Bumper blasts rival safely aside!
          sound.play('shield_hit', 0.82);
          art.spawnFx('fx_hit', t.x, t.y, 1.5, 0.38);
          art.burst(t.x, t.y, '#38bdf8', 14, 280);
          art.addPopup(t.x, t.y - 30, '🛡️ NITRO BASH +120', '#38bdf8', 24);
          state.score += 120;
          traffic.splice(i, 1);
          continue;
        }
        if (player.invulnTimer <= 0) {
          state.combo = 0;
          state.fever = false;
          player.invulnTimer = 1.4;
          state.speed = CFG.minSpeed;
          sound.play('crash', 0.85);
          sound.setBgmIntensity(0.1);
          art.spawnFx('fx_crash', player.x, player.y - 10, 1.45, 0.48);
          art.burst(player.x, player.y, '#f97316', 20, 310);
          art.triggerFlash('#ef4444');
          showToast('💥 ชน ' + t.type.name + '! สังเกตไฟเลี้ยวและเว้นระยะล่วงหน้า', 'warn', 2.4);
          if (global.KampaiJuice) global.KampaiJuice.addTrauma(0.5);
          traffic.splice(i, 1);

          if (state.mode !== 'practice') {
            state.armor--;
            updateHUD();
            if (state.armor <= 0) {
              finishRound('💥 เกราะรถพังจากการชน ' + t.type.name + '!', false);
              return;
            }
          }
          continue;
        }
      }

      // Near-Miss Detection!
      if (!t.nearMissed && t.y > player.y + 42) {
        t.nearMissed = true;
        var horizDist = Math.abs(player.x - t.x);
        if (horizDist < 118 && horizDist >= (player.width * 0.42 + t.type.width * 0.42)) {
          state.nearMisses++;
          state.combo++;
          var nmPts = Math.round(CFG.nearMissScore * (state.fever ? 1.5 : 1));
          state.score += nmPts;
          state.nitro = Math.min(100, state.nitro + 18);
          sound.play('nearmiss', 0.68);
          art.burst(player.x, player.y, '#38bdf8', 10, 220);
          art.addPopup(player.x, player.y - 46, '⚡ เฉียดฉิว +' + nmPts, '#7dd3fc', 24);
          if (vs) vs.report(state.score, { correct: state.correctGates });
        }
      }

      if (t.y > viewH + 180) traffic.splice(i, 1);
    }

    // Update Fuel Pickups
    for (var p = pickups.length - 1; p >= 0; p--) {
      var pk = pickups[p];
      pk.y += state.speed * dt;
      if (Math.hypot(player.x - pk.x, player.y - pk.y) < 56) {
        state.fuel = Math.min(CFG.maxFuel, state.fuel + CFG.fuelCanBonus);
        state.nitro = Math.min(100, state.nitro + 15);
        state.score += CFG.fuelPickupScore;
        sound.play('fuel', 0.8);
        art.spawnFx('fx_fuel', pk.x, pk.y, 1.45, 0.42);
        art.burst(pk.x, pk.y, '#fef08a', 12, 220);
        art.addPopup(pk.x, pk.y - 26, '⛽ +FUEL +' + CFG.fuelPickupScore, '#fef08a', 24);
        if (vs) vs.report(state.score, { correct: state.correctGates });
        pickups.splice(p, 1);
        continue;
      }
      if (pk.y > viewH + 80) pickups.splice(p, 1);
    }

    // Update Oil Hazards
    for (var h = hazards.length - 1; h >= 0; h--) {
      var hz = hazards[h];
      hz.y += state.speed * dt;
      if (!player.isSpinning && state.nitroTimer <= 0 && player.invulnTimer <= 0 && Math.hypot(player.x - hz.x, player.y - hz.y) < 46) {
        player.isSpinning = true;
        player.spinTimer = 0.65;
        state.combo = 0;
        state.fever = false;
        sound.play('oil', 0.8);
        art.burst(hz.x, hz.y, '#38bdf8', 12, 210);
        art.addPopup(hz.x, hz.y - 26, '🌀 ลื่นคราบน้ำมัน!', '#38bdf8', 24);
        showToast('💡 คราบน้ำมันทำให้รถหมุน! หักหลบไปเลนข้าง ๆ ล่วงหน้า', 'warn', 2.2);
        hazards.splice(h, 1);
        continue;
      }
      if (hz.y > viewH + 80) hazards.splice(h, 1);
    }

    // Versus score tick
    if (vs && state.mode === 'versus') {
      vs.report(state.score, { correct: state.correctGates });
    }

    // Engine sound pitch
    sound.updateEngine((state.speed - 250) / 520, true);
    updateHUD();
  }

  function renderFrame(rawDt) {
    var scaleX = canvas.width / viewW;
    var scaleY = canvas.height / viewH;
    var cam = (global.KampaiJuice && global.KampaiJuice.sampleCamera)
      ? global.KampaiJuice.sampleCamera(rawDt)
      : { offsetX: 0, offsetY: 0 };

    ctx.save();
    ctx.setTransform(scaleX, 0, 0, scaleY, cam.offsetX * scaleX, cam.offsetY * scaleY);

    var rState = {
      stage: DATA.stages[state.stageIdx],
      scrollPx: state.scrollPx,
      nitroTimer: state.nitroTimer,
      boosting: keys.boost,
      fever: state.fever,
      skinIdx: state.skinIdx
    };
    var rCfg = Object.assign({}, CFG, { roadWidth: activeRoadW });

    art.drawWorld(ctx, viewW, viewH, rState, rCfg);
    for (var h = 0; h < hazards.length; h++) art.drawHazard(ctx, hazards[h]);
    for (var p = 0; p < pickups.length; p++) art.drawFuelCan(ctx, pickups[p]);
    if (state.gate && state.gate.active) art.drawKnowledgeGate(ctx, state.gate, viewW, rCfg);
    for (var t = 0; t < traffic.length; t++) art.drawTraffic(ctx, traffic[t], rState.stage.headlights);
    art.drawBoss(ctx, state.boss);
    art.drawPlayer(ctx, player, rState);
    art.drawOverlayEffects(ctx, viewW, viewH, rState);
    if (juicePool) juicePool.draw(ctx);

    ctx.restore();
  }

  function loop(ts) {
    if (state.phase !== 'PLAYING') { rafId = 0; return; }
    var now = ts || performance.now();
    var rawDt = Math.min(0.05, Math.max(0.001, (now - (lastTs || now)) / 1000));
    lastTs = now;
    if (state.pausedByVis) { rafId = requestAnimationFrame(loop); return; }

    var tScale = (global.KampaiJuice && global.KampaiJuice.getTimeScale)
      ? global.KampaiJuice.getTimeScale()
      : 1;
    var dt = rawDt * tScale;

    if (juicePool) juicePool.update(dt);
    update(dt);
    if (state.phase !== 'PLAYING') return;
    art.update(dt);
    renderFrame(rawDt);
    rafId = requestAnimationFrame(loop);
  }

  function cleanupRound() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    sound.stopEngine();
    sound.bgmStop();
    keys.left = false; keys.right = false; keys.boost = false; keys.brake = false;
  }

  function startGame(options) {
    var opts = options || {};
    cleanupRound();
    resizeCanvas();

    state.phase = 'PLAYING';
    state.mode = opts.mode || 'adventure';
    state.rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    state.deck = DATA.createQuizDeck({ gradeId: profile.selectedGrade, rng: state.rng });
    state.stageIdx = 0;
    state.score = 0;
    state.distance = 0;
    state.stageStartDist = 0;
    state.fuel = CFG.initialFuel;
    state.armor = CFG.maxArmor;
    state.nitro = 0;
    state.nitroTimer = 0;
    state.speed = CFG.baseSpeed;
    state.scrollPx = 0;
    state.combo = 0;
    state.nearMisses = 0;
    state.correctGates = 0;
    state.fever = false;
    state.trafficTimer = 0.6;
    state.fuelTimer = 2.2;
    state.hazardTimer = 2.5;
    state.nextGateDist = 680;
    state.pausedByVis = false;
    state.fromVersusEnd = false;
    state.submitted = false;
    state.skinIdx = getSkinIndex(profile.selectedSkin);
    state.gate = null;
    state.boss.active = false;
    state.boss.shieldHp = 0;

    traffic = [];
    pickups = [];
    hazards = [];
    art.reset();
    if (global.KampaiJuice) { try { global.KampaiJuice.reset(); } catch (e) {} }
    if (juicePool) { try { juicePool.clear(); } catch (e) {} }

    player.x = getLaneCenterX(1);
    player.y = getPlayerY();
    player.tilt = 0;
    player.isSpinning = false;
    player.spinAngle = 0;
    player.spinTimer = 0;
    player.invulnTimer = 0;

    document.body.setAttribute('data-phase', 'playing');
    startScreen.classList.add('hidden');
    guideModal.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    stageClearScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    gateBannerEl.classList.add('hidden');
    hudOverlay.classList.remove('hidden');
    touchControls.classList.remove('hidden');

    updateHUD();
    showToast('🏁 ' + DATA.stages[0].name + ' — พร้อมซิ่ง!', 'ok', 2.4);

    try { if (global.KAMPAI && global.KAMPAI.beginRound) global.KAMPAI.beginRound(); } catch (e) {}
    sound.unlock();
    sound.setBgmPreset(DATA.stages[0].bgmPreset);
    sound.bgmStart();
    sound.setBgmIntensity(0.2);
    sound.startEngine();

    lastTs = 0;
    rafId = requestAnimationFrame(loop);
  }

  function triggerStageClear() {
    // Check if all 3 Stages cleared -> Grand Victory!
    if (state.stageIdx + 1 >= DATA.stages.length) {
      sound.play('stage_clear', 0.9);
      finishRound('🏆 พิชิตทางหลวงดิจิทัลครบทั้ง 3 ด่านแล้ว!', true);
      return;
    }
    state.phase = 'STAGE_CLEAR';
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    sound.updateEngine(0, false);
    sound.play('stage_clear', 0.88);
    var nextStage = DATA.stages[state.stageIdx + 1];
    document.getElementById('stage-clear-msg').textContent = 'เตรียมเข้าสู่ ' + nextStage.name + '!';
    document.getElementById('clear-score').textContent = String(state.score);
    document.getElementById('clear-dist').textContent = (state.distance / 1000).toFixed(1) + ' KM';
    document.getElementById('clear-correct').textContent = String(state.correctGates);
    document.getElementById('btn-next-stage').textContent = 'ลุย ' + nextStage.shortName + ' ▶';
    stageClearScreen.classList.remove('hidden');
  }

  function advanceToNextStage() {
    state.stageIdx = Math.min(DATA.stages.length - 1, state.stageIdx + 1);
    state.stageStartDist = state.distance;
    state.nextGateDist = state.distance + 1250;
    state.fuel = CFG.maxFuel;
    state.armor = Math.min(CFG.maxArmor, state.armor + 1);
    state.gate = null;
    state.boss.active = false;
    traffic = [];
    hazards = [];
    stageClearScreen.classList.add('hidden');
    gateBannerEl.classList.add('hidden');
    state.phase = 'PLAYING';
    sound.setBgmPreset(DATA.stages[state.stageIdx].bgmPreset);
    sound.bgmStart();
    updateHUD();
    showToast('🚀 เข้าสู่ ' + DATA.stages[state.stageIdx].name + '!', 'ok', 2.6);
    lastTs = 0;
    rafId = requestAnimationFrame(loop);
  }

  function finishRound(reason, isVictory) {
    if (state.phase === 'OVER') return;
    state.phase = 'OVER';
    cleanupRound();

    document.body.setAttribute('data-phase', 'over');
    hudOverlay.classList.add('hidden');
    touchControls.classList.add('hidden');
    gateBannerEl.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    stageClearScreen.classList.add('hidden');
    safetyTipEl.classList.add('hidden');

    var summary = state.deck ? state.deck.getSummary() : { correct: 0, wrong: 0, total: 0, accuracy: 0, topicStats: {}, mistakes: [] };

    if (!state.fromVersusEnd && state.mode === 'versus' && vs && typeof vs.finish === 'function') {
      if (vs.finish(state.score, { correct: state.correctGates, distanceKm: (state.distance / 1000).toFixed(1) })) return;
    }

    // Update Cloud Save profile
    profile.runs = (profile.runs || 0) + 1;
    if (state.mode === 'adventure') {
      if (state.score > (profile.bestScore || 0)) profile.bestScore = state.score;
      if (isVictory) profile.wins = (profile.wins || 0) + 1;
    }
    profile.totalCorrect = (profile.totalCorrect || 0) + summary.correct;
    profile.totalAnswered = (profile.totalAnswered || 0) + summary.total;
    Object.keys(summary.topicStats || {}).forEach(function (k) {
      var st = summary.topicStats[k];
      if (!st.correct && !st.wrong) return;
      var cur = profile.topicMastery[k] || { correct: 0, wrong: 0 };
      cur.correct += st.correct;
      cur.wrong += st.wrong;
      profile.topicMastery[k] = cur;
    });
    pushCloudSave();

    document.getElementById('result-badge').textContent = state.mode === 'practice'
      ? '📚 สรุปการฝึกซ้อม (ไม่บันทึกคะแนนแข่ง)'
      : (isVictory ? '🏆 แชมป์ทางหลวงดิจิทัล!' : '🏁 สรุปผลการแข่งขัน');
    document.getElementById('over-title').textContent = isVictory ? 'VICTORY!' : 'GAME OVER';
    document.getElementById('game-over-reason').textContent = reason || 'จบการแข่งขัน!';
    document.getElementById('final-score').textContent = String(state.score);
    document.getElementById('final-dist').textContent = (state.distance / 1000).toFixed(1) + ' KM';
    document.getElementById('best-score').textContent = String(profile.bestScore);
    document.getElementById('res-correct').textContent = String(summary.correct);
    document.getElementById('res-acc').textContent = summary.accuracy + '%';
    document.getElementById('res-nearmiss').textContent = String(state.nearMisses);

    var revSec = document.getElementById('review-section');
    var listEl = document.getElementById('mistake-list');
    if (summary.mistakes && summary.mistakes.length > 0) {
      listEl.innerHTML = summary.mistakes.map(function (m) {
        return '<div class="mistake-row"><b>' + m.prompt + '</b> → คำตอบ: <b>' + m.correctText + '</b><br>' + m.explain + '</div>';
      }).join('');
      revSec.hidden = false;
    } else {
      listEl.innerHTML = '';
      revSec.hidden = true;
    }

    gameOverScreen.classList.remove('hidden');

    if (isVictory || state.score >= 1200) sound.play('stage_clear', 0.85);
    else {
      try { if (global.KAMPAI && global.KAMPAI.sound) global.KAMPAI.sound.gameOver(); } catch (e) {}
    }

    // Submit score EXACTLY ONCE in Solo Adventure (never in Practice mode!)
    if (!state.submitted && state.mode === 'adventure' && global.KAMPAI && typeof global.KAMPAI.submitScore === 'function') {
      state.submitted = true;
      global.KAMPAI.submitScore(state.score, {
        mode: 'adventure',
        grade: profile.selectedGrade,
        distanceKm: (state.distance / 1000).toFixed(1),
        stage: state.stageIdx + 1,
        correct: summary.correct,
        accuracy: summary.accuracy
      });
    }
  }

  function returnToMenu() {
    cleanupRound();
    state.phase = 'MENU';
    document.body.setAttribute('data-phase', 'menu');
    hudOverlay.classList.add('hidden');
    touchControls.classList.add('hidden');
    gateBannerEl.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    stageClearScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    safetyTipEl.classList.add('hidden');
    startScreen.classList.remove('hidden');
    updateCloudStrip();
  }

  function togglePause() {
    if (state.phase === 'PLAYING') {
      state.phase = 'PAUSED';
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      sound.updateEngine(0, false);
      sound.bgmStop();
      pauseScreen.classList.remove('hidden');
    } else if (state.phase === 'PAUSED') {
      state.phase = 'PLAYING';
      pauseScreen.classList.add('hidden');
      sound.bgmStart();
      lastTs = 0;
      rafId = requestAnimationFrame(loop);
    }
  }

  function syncMenuSelectors() {
    document.querySelectorAll('#grade-pills [data-grade]').forEach(function (b) {
      var act = b.getAttribute('data-grade') === profile.selectedGrade;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    document.querySelectorAll('#skin-pills [data-skin]').forEach(function (b) {
      var act = b.getAttribute('data-skin') === profile.selectedSkin;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
  }

  // ═══ INPUT & UI BINDINGS ═══
  document.getElementById('grade-pills').addEventListener('click', function (e) {
    var b = e.target.closest('[data-grade]');
    if (!b) return;
    sound.unlock(); sound.play('click', 0.55);
    profile.selectedGrade = b.getAttribute('data-grade');
    syncMenuSelectors(); saveLocalProfile();
  });

  document.getElementById('skin-pills').addEventListener('click', function (e) {
    var b = e.target.closest('[data-skin]');
    if (!b) return;
    sound.unlock(); sound.play('click', 0.55);
    profile.selectedSkin = b.getAttribute('data-skin');
    syncMenuSelectors(); saveLocalProfile();
  });

  document.getElementById('btn-start-game').addEventListener('click', function () {
    sound.unlock(); sound.play('click', 0.65);
    startGame({ mode: 'adventure' });
  });
  document.getElementById('btn-practice').addEventListener('click', function () {
    sound.unlock(); sound.play('click', 0.65);
    startGame({ mode: 'practice' });
  });
  document.getElementById('btn-versus').addEventListener('click', function () {
    sound.unlock(); sound.play('click', 0.65);
    if (vs && typeof vs.openMenu === 'function') vs.openMenu();
  });
  document.getElementById('btn-guide').addEventListener('click', function () {
    sound.unlock(); sound.play('click', 0.55);
    guideModal.classList.remove('hidden');
  });
  document.getElementById('btn-guide-close').addEventListener('click', function () {
    sound.play('click', 0.55);
    guideModal.classList.add('hidden');
  });
  document.getElementById('btn-home').addEventListener('click', function () {
    if (global.KAMPAI) global.KAMPAI.goHome();
  });
  document.getElementById('btn-back-home').addEventListener('click', function () {
    if (global.KAMPAI) global.KAMPAI.goHome();
  });
  document.getElementById('btn-pause').addEventListener('click', function () { sound.play('click', 0.55); togglePause(); });
  document.getElementById('btn-resume-game').addEventListener('click', function () { sound.play('click', 0.55); togglePause(); });
  document.getElementById('btn-pause-restart').addEventListener('click', function () { sound.play('click', 0.6); startGame({ mode: state.mode }); });
  document.getElementById('btn-pause-menu').addEventListener('click', function () { sound.play('click', 0.55); returnToMenu(); });
  document.getElementById('btn-next-stage').addEventListener('click', function () { sound.play('click', 0.65); advanceToNextStage(); });
  document.getElementById('btn-retry-game').addEventListener('click', function () {
    sound.play('click', 0.65);
    startGame({ mode: state.mode === 'versus' ? 'adventure' : state.mode });
  });
  document.getElementById('btn-over-menu').addEventListener('click', function () { sound.play('click', 0.55); returnToMenu(); });
  document.getElementById('btn-finish-test').addEventListener('click', function () { finishRound('ทดสอบจบเกม', false); });
  gateBannerEl.addEventListener('click', function () {
    if (state.gate && state.gate.question) sound.speakThai(state.gate.question.prompt);
  });

  global.addEventListener('keydown', function (e) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.boost = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.brake = true;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (state.phase === 'PLAYING') { triggerNitro(); e.preventDefault(); }
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state.phase === 'PLAYING' || state.phase === 'PAUSED') togglePause();
    }
  });
  global.addEventListener('keyup', function (e) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.boost = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.brake = false;
  });

  function bindHold(el, keyName) {
    var on = function (e) { e.preventDefault(); keys[keyName] = true; el.classList.add('active'); sound.unlock(); };
    var off = function (e) { e.preventDefault(); keys[keyName] = false; el.classList.remove('active'); };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
  }
  bindHold(document.getElementById('btn-touch-left'), 'left');
  bindHold(document.getElementById('btn-touch-right'), 'right');
  bindHold(document.getElementById('btn-touch-boost'), 'boost');

  btnTouchNitro.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    btnTouchNitro.classList.add('active');
    sound.unlock();
    triggerNitro();
    setTimeout(function () { btnTouchNitro.classList.remove('active'); }, 150);
  });

  document.addEventListener('visibilitychange', function () {
    state.pausedByVis = document.hidden;
    if (document.hidden) { sound.updateEngine(0, false); sound.bgmStop(); }
    else if (state.phase === 'PLAYING') { lastTs = 0; sound.bgmStart(); }
  });

  loadLocalProfile();
  syncMenuSelectors();
  updateCloudStrip();
  art.loadAll().then(function () {
    if (state.phase === 'MENU') renderFrame(0.016);
  });
})(typeof window !== 'undefined' ? window : globalThis);
