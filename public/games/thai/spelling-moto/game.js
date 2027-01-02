/* game.js — มอไซต์จอมลุยมาตรา v2.0 (SKYBOUND-Grade 120Hz Physics + 3 Biomes + Boss + Cloud Save) */
const GAME_SLUG = 'thai-spelling-moto';
(function (global) {
  'use strict';

  var CFG = global.MOTO_CONFIG;
  var DATA = global.MOTO_DATA;
  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas.getContext('2d');
  var container = document.getElementById('game-container');

  // UI elements
  var hudEl = document.getElementById('hud');
  var mobileControlsEl = document.getElementById('mobile-controls');
  var startScreenEl = document.getElementById('start-screen');
  var gameOverEl = document.getElementById('game-over-screen');
  var guideModalEl = document.getElementById('guide-modal');
  var pauseModalEl = document.getElementById('pause-modal');
  var scoreEl = document.getElementById('score');
  var livesEl = document.getElementById('lives-box');
  var comboBadgeEl = document.getElementById('combo-badge');
  var biomeBadgeEl = document.getElementById('biome-badge');
  var missionBannerEl = document.getElementById('mission-display');
  var missionTagEl = document.getElementById('mission-tag');
  var missionTitleEl = document.getElementById('mission-title');
  var missionSubEl = document.getElementById('mission-sub');
  var missionPipsEl = document.getElementById('mission-pips');
  var nitroFillEl = document.getElementById('nitro-fill');
  var btnNitroEl = document.getElementById('btn-nitro');
  var diagToastEl = document.getElementById('diag-toast');

  var art = new global.MotoArt();
  var sound = new global.MotoSound();
  var juicePool = (global.KampaiJuice && global.KampaiJuice.createParticlePool)
    ? global.KampaiJuice.createParticlePool(110)
    : null;

  // ═══ PERSISTENCE & CLOUD SAVE STATE ═══
  var STORAGE_KEY = 'kampai_spelling_moto_v2';
  var cloudVersion = 1;
  var profile = {
    schema_version: 1,
    bestScore: 0,
    runs: 0,
    wins: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    selectedGrade: 'p34',
    selectedSkin: 'red',
    mattraMastery: {}
  };

  function loadLocalProfile() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          profile = Object.assign({}, profile, parsed);
        }
      }
    } catch (e) {}
  }

  function saveLocalProfile() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch (e) {}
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
    if (s.mattraMastery && typeof s.mattraMastery === 'object') {
      profile.mattraMastery = Object.assign({}, profile.mattraMastery, s.mattraMastery);
    }
    saveLocalProfile();
    syncMenuSelectors();
    updateCloudStrip('☁️ ซิงก์โปรไฟล์แล้ว');
  }

  function pushCloudSave() {
    saveLocalProfile();
    try {
      if (global.parent && global.parent !== global) {
        var key = 'sm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        global.parent.postMessage({
          type: 'spelling_moto_save_profile',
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

  // ═══ KAMPAI SDK + VERSUS BRIDGE ═══
  if (global.KAMPAI) {
    global.KAMPAI.setSlug(GAME_SLUG);
    global.KAMPAI.onReady(function (sdk) {
      try {
        global.KAMPAI.sound.defaultBgm('arcade');
        global.KAMPAI.sound.mountToggles();
        if (sdk && sdk.rpg && sdk.rpg.save_state) mergeCloudProfile(sdk.rpg);
      } catch (e) {}
    });
  }

  var vs = (global.KampaiVersus && global.KampaiVersus.create) ? global.KampaiVersus.create({
    duration: 60,
    title: CFG.title,
    rankBy: 'score',
    onPlay: function (ctxVs) {
      startGame({ mode: 'versus', rng: ctxVs && ctxVs.rng });
    },
    onEnd: function () {
      state.fromVersusEnd = true;
      finishRound(false);
    }
  }) : null;

  // ═══ RUNTIME STATE ═══
  var state = {
    phase: 'MENU', // MENU | PLAYING | PAUSED | OVER
    mode: 'adventure', // adventure | practice | versus
    rng: Math.random,
    deck: null,
    score: 0,
    lives: CFG.maxLives,
    combo: 0,
    maxCombo: 0,
    correctCount: 0,
    answeredCount: 0,
    biomeIdx: 0,
    biomesCleared: 0,
    prevBiome: null,
    biomeBlend: 0,
    currentRule: DATA.MATTRAS[0],
    missionProgress: 0,
    missionsCleared: 0,
    nitro: 0,
    nitroTimer: 0,
    fever: false,
    distance: 0,
    scrollSpeed: CFG.baseScrollSpeed,
    spawnTimer: 0,
    platformTimer: 0,
    orbSerial: 0,
    smokeTimer: 0,
    pausedByVis: false,
    fromVersusEnd: false,
    submitted: false,
    toastTimer: 0,
    recentWords: [],
    skinAsset: 'hero_moto_red',
    boss: {
      active: false,
      x: 1480,
      targetX: 1090,
      y: 520,
      shieldHp: 0,
      maxShield: CFG.bossHitsToBreak,
      hitFlash: 0
    }
  };

  var player = {
    x: 160,
    y: 440,
    width: 118,
    height: 82,
    vx: 0,
    dy: 0,
    grounded: false,
    groundY: 540,
    jumpCount: 0,
    maxJumps: 2,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    slopeAngle: 0,
    hurtTimer: 0,
    invulnTimer: 0
  };

  var keys = { left: false, right: false };
  var platforms = [];
  var words = [];
  var rafId = 0;
  var lastTs = 0;

  // Logical coordinate projection (1280x720 fitted cleanly to viewport)
  var viewW = CFG.logicalWidth;
  var viewH = CFG.logicalHeight;

  function resizeCanvas() {
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    var rect = container.getBoundingClientRect();
    var w = Math.max(320, Math.round(rect.width));
    var h = Math.max(240, Math.round(rect.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    // Strict uniform 1:1 pixel aspect ratio on every viewport (desktop, tablet, portrait phone!)
    if (w >= h) {
      viewH = CFG.logicalHeight;
      viewW = Math.round((w / h) * viewH);
    } else {
      viewW = 680;
      viewH = Math.round((h / w) * viewW);
    }
  }
  global.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function getGroundY(worldX) {
    // Lift highway slightly higher on portrait mobile so bike stays comfortably above touch controls
    var bottomMargin = viewH > viewW ? 265 : 152;
    var base = viewH - bottomMargin;
    var wave1 = Math.sin(worldX * 0.0028) * (viewH > viewW ? 32 : 44);
    var wave2 = Math.sin(worldX * 0.0085) * 12;
    return base + wave1 + wave2;
  }

  function showToast(text, kind, duration) {
    diagToastEl.textContent = text;
    diagToastEl.className = 'diag-toast ' + (kind || '');
    diagToastEl.classList.remove('hidden');
    state.toastTimer = duration || 2.6;
  }

  function updateMissionUI(animate) {
    var rule = state.currentRule;
    var isBoss = state.boss.active;
    missionBannerEl.classList.toggle('boss-mode', isBoss);
    missionTagEl.textContent = isBoss ? ('⚡ ศึกบอส · ' + CFG.biomes[state.biomeIdx].bossName) : 'ภารกิจมาตรา (แตะฟังเสียง)';
    missionTitleEl.textContent = 'เก็บ ' + rule.title;
    missionSubEl.textContent = '(' + rule.badge + ')';

    var totalPips = isBoss ? state.boss.maxShield : CFG.wordsPerMission;
    var litCount = isBoss ? (state.boss.maxShield - state.boss.shieldHp) : state.missionProgress;
    var html = '';
    for (var i = 0; i < totalPips; i++) {
      html += '<i class="' + (i < litCount ? 'lit' : '') + '"></i>';
    }
    missionPipsEl.innerHTML = html;

    if (animate) {
      missionBannerEl.classList.remove('mission-pop');
      void missionBannerEl.offsetWidth;
      missionBannerEl.classList.add('mission-pop');
      setTimeout(function () { missionBannerEl.classList.remove('mission-pop'); }, 320);
    }
  }

  function updateHudStats() {
    scoreEl.textContent = String(state.score);
    if (state.mode === 'practice') {
      livesEl.textContent = '♾️ ฝึกซ้อม';
    } else {
      var hearts = '';
      for (var i = 0; i < CFG.maxLives; i++) hearts += (i < state.lives ? '❤️' : '🖤');
      livesEl.textContent = hearts;
    }
    if (state.combo >= 2) {
      comboBadgeEl.textContent = state.fever ? ('🔥 x' + state.combo + ' FEVER!') : ('🔥 x' + state.combo);
      comboBadgeEl.classList.remove('hidden');
    } else {
      comboBadgeEl.classList.add('hidden');
    }
    biomeBadgeEl.textContent = CFG.biomes[state.biomeIdx].name;
    var pct = Math.max(0, Math.min(100, Math.round(state.nitro)));
    nitroFillEl.style.width = pct + '%';
    var ready = state.nitro >= 100 || state.nitroTimer > 0;
    nitroFillEl.classList.toggle('ready', ready);
    btnNitroEl.classList.toggle('ready', ready);
  }

  function triggerJump() {
    if (state.phase !== 'PLAYING') return;
    player.jumpBufferTimer = CFG.jumpBuffer;
  }

  function executeJump() {
    var isFirst = player.grounded || player.coyoteTimer > 0;
    if (isFirst) {
      player.dy = CFG.jumpVelocity;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpCount = 1;
      player.jumpBufferTimer = 0;
      sound.play('jump', 0.72);
      art.burst(player.x + 26, player.y + player.height, '#e2e8f0', 8, 170);
      return true;
    }
    if (player.jumpCount < player.maxJumps) {
      player.dy = CFG.doubleJumpVelocity;
      player.jumpCount++;
      player.jumpBufferTimer = 0;
      sound.play('double_jump', 0.75);
      art.spawnFx('fx_nitro', player.x + 20, player.y + player.height - 10, 1.15, 0.34);
      art.burst(player.x + 40, player.y + player.height, '#38bdf8', 12, 220);
      return true;
    }
    return false;
  }

  function triggerNitro() {
    if (state.phase !== 'PLAYING') return;
    if (state.nitro < 100 || state.nitroTimer > 0) return;
    state.nitro = 0;
    state.nitroTimer = CFG.nitroDuration;
    sound.play('nitro', 0.85);
    art.spawnFx('fx_nitro', player.x + 20, player.y + 42, 1.85, 0.45);
    art.addPopup(player.x + 60, player.y - 18, '⚡ NITRO BOOST!', '#38bdf8', 32);
    art.triggerFlash('#38bdf8');
    if (global.KampaiJuice) {
      global.KampaiJuice.feedback('medium', { pool: juicePool, x: player.x + 60, y: player.y + 30, color: '#38bdf8', text: 'NITRO!' });
    }
    updateHudStats();
  }

  function spawnPlatform() {
    var width = 185 + state.rng() * 125;
    var groundAtSpawn = getGroundY(state.distance + viewW + 60);
    var y = Math.max(210, groundAtSpawn - (145 + state.rng() * 85));
    platforms.push({
      x: viewW + 70,
      y: y,
      width: width,
      height: 22
    });
  }

  function spawnWordOrb() {
    // Balanced 48% target ratio in normal play, 58% during Boss Shield Break so pace stays exciting!
    var wantCorrect = state.rng() < (state.boss.active ? 0.58 : 0.48);
    var word = state.deck.pickWord(state.currentRule.id, wantCorrect, state.recentWords);
    state.recentWords.push(word.text);
    if (state.recentWords.length > 6) state.recentWords.shift();

    ctx.font = '800 28px Kanit, sans-serif';
    var tw = Math.max(88, ctx.measureText(word.text).width + 46);
    var th = 52;
    var spawnX = viewW + 80;
    // Prevent overlapping existing word orbs horizontally
    for (var i = 0; i < words.length; i++) {
      if (spawnX - words[i].x < 190) {
        spawnX = words[i].x + 215;
      }
    }

    var highLane = state.rng() > 0.48;
    var y;
    if (highLane) {
      var groundH = getGroundY(state.distance + spawnX);
      y = Math.max(155, groundH - (170 + state.rng() * 95));
      // Keep cleanly above any nearby sky-bridge deck
      for (var p = 0; p < platforms.length; p++) {
        var pl = platforms[p];
        if (spawnX + tw > pl.x - 20 && spawnX < pl.x + pl.width + 20 && Math.abs(y - pl.y) < 62) {
          y = pl.y - th - 18;
        }
      }
    } else {
      y = getGroundY(state.distance + spawnX) - th - 14;
    }

    words.push({
      id: word.id,
      text: word.text,
      ruleId: word.ruleId,
      explain: word.explain,
      x: spawnX,
      y: y,
      width: tw,
      height: th,
      onGround: !highLane,
      paletteIdx: state.orbSerial++,
      phase: state.rng() * Math.PI * 2
    });
  }

  function startBossEncounter() {
    var biome = CFG.biomes[state.biomeIdx];
    state.boss.active = true;
    state.boss.x = viewW + 220;
    state.boss.targetX = viewW - 195;
    state.boss.shieldHp = CFG.bossHitsToBreak;
    state.boss.maxShield = CFG.bossHitsToBreak;
    state.boss.hitFlash = 0;
    sound.play('boss_warn', 0.85);
    showToast('⚠️ ' + biome.bossName + ' ปรากฏตัว! เก็บคำ ' + state.currentRule.title + ' 3 คำเพื่อทำลายเกราะ!', 'boss', 3.4);
    sound.speakThai('บอสปรากฏตัว เก็บ' + state.currentRule.title);
    updateMissionUI(true);
  }

  function advanceMissionOrBiome() {
    state.missionsCleared++;
    // Advance biome every Boss victory (in adventure mode)
    if (state.mode === 'adventure') {
      state.biomesCleared++;
      if (state.biomeIdx + 1 >= CFG.biomes.length) {
        // Cleared all 3 Biomes! Grand Victory!
        sound.play('victory', 0.9);
        art.spawnFx('fx_boss_break', state.boss.x, state.boss.y - 60, 2.2, 0.72);
        finishRound(true);
        return;
      }
      state.prevBiome = CFG.biomes[state.biomeIdx];
      state.biomeIdx++;
      state.biomeBlend = 1.0;
      showToast('🎉 พิชิตบอสสำเร็จ! เข้าสู่ ' + CFG.biomes[state.biomeIdx].name, 'ok', 3.2);
    } else {
      state.prevBiome = CFG.biomes[state.biomeIdx];
      state.biomeIdx = (state.biomeIdx + 1) % CFG.biomes.length;
      state.biomeBlend = 1.0;
    }

    state.currentRule = state.deck.nextMissionRule(state.currentRule.id);
    state.missionProgress = 0;
    state.boss.active = false;
    sound.play('mission', 0.8);
    art.spawnFx('fx_mission', player.x + 60, player.y + 30, 1.8, 0.55);
    sound.speakThai('เปลี่ยนภารกิจ เก็บ' + state.currentRule.title);
    updateMissionUI(true);
    updateHudStats();
  }

  function handleWordCollision(w) {
    var isCorrect = (w.ruleId === state.currentRule.id);
    var rec = state.deck.record(w, state.currentRule.id, isCorrect);
    state.answeredCount++;

    if (isCorrect) {
      state.correctCount++;
      state.combo++;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      var wasFever = state.fever;
      state.fever = state.combo >= CFG.feverThreshold;

      var mult = (state.nitroTimer > 0 ? 1.5 : 1) * (state.fever ? 1.5 : 1);
      var pts = Math.round((20 + Math.min(30, state.combo * 5)) * mult);
      state.score += pts;
      state.nitro = Math.min(100, state.nitro + 28);

      sound.play(state.combo >= 3 ? 'combo' : 'collect', 0.78, 1 + Math.min(0.25, state.combo * 0.03));
      sound.setBgmIntensity(Math.min(1, state.combo / 5));
      sound.speakThai(w.text);

      art.spawnFx('fx_collect', w.x + w.width * 0.5, w.y + w.height * 0.5, 1.55, 0.45);
      art.burst(w.x + w.width * 0.5, w.y + w.height * 0.5, '#fef08a', 14, 260);
      art.addPopup(w.x + w.width * 0.5, w.y - 8, '+' + pts + (state.combo >= 2 ? (' ×' + state.combo) : ''), '#fef08a', state.fever ? 34 : 28);

      if (!wasFever && state.fever) {
        sound.play('fever', 0.85);
        art.triggerFlash('#facc15');
        showToast('🔥 FEVER MODE! คะแนน ×1.5 + ออร่าทอง!', 'ok', 2.2);
      } else {
        showToast('✅ ' + rec.diagnostic, 'ok', 1.8);
      }

      if (global.KampaiJuice) {
        global.KampaiJuice.feedback(state.fever ? 'large' : 'medium', {
          pool: juicePool, x: w.x + w.width * 0.5, y: w.y + w.height * 0.5,
          color: '#facc15', text: '+' + pts
        });
      }
      if (vs) vs.report(state.score, { correct: state.correctCount });

      // Boss Shield Break vs Mission Progress
      if (state.boss.active) {
        state.boss.shieldHp--;
        state.boss.hitFlash = 0.28;
        sound.play('shield_hit', 0.85);
        art.spawnFx('fx_collect', state.boss.x - 40, state.boss.y - 75, 1.8, 0.42);
        if (global.KampaiJuice) global.KampaiJuice.addTrauma(0.28);
        if (state.boss.shieldHp <= 0) {
          var bossBonus = 250;
          state.score += bossBonus;
          sound.play('boss_break', 0.92);
          art.spawnFx('fx_boss_break', state.boss.x, state.boss.y - 70, 2.0, 0.65);
          art.burst(state.boss.x, state.boss.y - 70, '#f97316', 28, 360);
          art.addPopup(state.boss.x - 20, state.boss.y - 140, '💥 BOSS BREAK +' + bossBonus, '#fb923c', 36);
          art.triggerFlash('#f97316');
          if (global.KampaiJuice) global.KampaiJuice.addTrauma(0.55);
          if (vs) vs.report(state.score, { correct: state.correctCount });
          advanceMissionOrBiome();
        } else {
          updateMissionUI(true);
        }
      } else {
        state.missionProgress++;
        if (state.missionProgress >= CFG.wordsPerMission) {
          if (state.mode === 'versus') {
            // Fast mission rotation in 60s Versus duel
            state.currentRule = state.deck.nextMissionRule(state.currentRule.id);
            state.missionProgress = 0;
            sound.play('mission', 0.8);
            sound.speakThai('เก็บ' + state.currentRule.title);
            updateMissionUI(true);
          } else {
            startBossEncounter();
          }
        } else {
          updateMissionUI(false);
        }
      }
      updateHudStats();
      return;
    }

    // Wrong Mattra touched!
    // Nitro Invincible Shield protects the player from losing life!
    if (state.nitroTimer > 0) {
      sound.play('shield_hit', 0.65);
      art.spawnFx('fx_wrong', w.x + w.width * 0.5, w.y + w.height * 0.5, 1.25, 0.36);
      showToast('🛡️ โล่ไนโตรกันไว้ให้! ' + rec.diagnostic, 'warn', 2.5);
      return;
    }

    if (player.invulnTimer > 0) return;

    state.combo = 0;
    state.fever = false;
    player.hurtTimer = 0.45;
    player.invulnTimer = 1.2;
    sound.play('wrong', 0.82);
    sound.setBgmIntensity(0);

    art.spawnFx('fx_wrong', w.x + w.width * 0.5, w.y + w.height * 0.5, 1.45, 0.4);
    art.burst(w.x + w.width * 0.5, w.y + w.height * 0.5, '#fb7185', 14, 230);
    art.addPopup(w.x + w.width * 0.5, w.y - 10, '❌ ผิดมาตรา!', '#fda4af', 28);
    art.triggerFlash('#ef4444');
    showToast('💡 ' + rec.diagnostic, 'warn', 3.4);

    if (global.KampaiJuice) {
      global.KampaiJuice.addTrauma(0.36);
      global.KampaiJuice.feedback('small', { pool: juicePool, x: player.x + 60, y: player.y + 30, color: '#ef4444', text: '✗' });
    }

    if (state.mode !== 'practice') {
      state.lives--;
      updateHudStats();
      if (state.lives <= 0) {
        finishRound(false);
        return;
      }
    }
    updateHudStats();
  }

  function updatePhysics(dt) {
    if (state.biomeBlend > 0) {
      state.biomeBlend = Math.max(0, state.biomeBlend - dt * 1.4);
    }
    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) diagToastEl.classList.add('hidden');
    }
    if (state.nitroTimer > 0) {
      state.nitroTimer = Math.max(0, state.nitroTimer - dt);
      if (state.nitroTimer === 0) updateHudStats();
    }

    // Dynamic highway speed (elementary readable base + gentle progression + Nitro surge)
    var targetScroll = Math.min(CFG.maxScrollSpeed, CFG.baseScrollSpeed + state.biomeIdx * 18 + (state.fever ? 24 : 0));
    if (state.nitroTimer > 0) targetScroll += CFG.nitroSpeedBoost;
    state.scrollSpeed += (targetScroll - state.scrollSpeed) * Math.min(1, dt * 5);
    state.distance += state.scrollSpeed * dt;

    // Horizontal rider movement
    if (keys.right) player.vx += CFG.moveAccel * dt;
    else if (keys.left) player.vx -= CFG.moveAccel * dt;
    else {
      var drag = CFG.moveFriction * dt;
      if (Math.abs(player.vx) <= drag) player.vx = 0;
      else player.vx -= Math.sign(player.vx) * drag;
    }
    player.vx = Math.max(-CFG.maxMoveSpeed, Math.min(CFG.maxMoveSpeed, player.vx));
    player.x += player.vx * dt;
    var maxX = state.boss.active ? Math.min(viewW - 330, viewW * 0.65) : (viewW - player.width - 28);
    player.x = Math.max(24, Math.min(maxX, player.x));

    // Jump buffer + coyote time
    if (player.grounded) player.coyoteTimer = CFG.coyoteTime;
    else player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);

    if (player.jumpBufferTimer > 0) {
      player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
      executeJump();
    }

    // Vertical physics
    var prevBottom = player.y + player.height;
    player.dy += CFG.gravity * dt;
    player.y += player.dy * dt;

    var worldCenterX = state.distance + player.x + player.width * 0.5;
    var groundY = getGroundY(worldCenterX);
    player.groundY = groundY;
    var wasGrounded = player.grounded;
    player.grounded = false;

    // Check sky-bridge landing first when descending
    if (player.dy >= 0) {
      for (var p = 0; p < platforms.length; p++) {
        var pl = platforms[p];
        if (player.x + player.width * 0.78 > pl.x && player.x + player.width * 0.22 < pl.x + pl.width) {
          if (prevBottom <= pl.y + 14 && player.y + player.height >= pl.y) {
            player.y = pl.y - player.height;
            player.dy = 0;
            player.grounded = true;
            player.jumpCount = 0;
            player.slopeAngle = 0;
            break;
          }
        }
      }
    }

    // Check curved highway landing
    if (!player.grounded && player.y + player.height >= groundY) {
      player.y = groundY - player.height;
      if (!wasGrounded && player.dy > 260) {
        sound.play('land', 0.45);
        art.burst(player.x + 48, groundY, '#e2e8f0', 6, 120);
      }
      player.dy = 0;
      player.grounded = true;
      player.jumpCount = 0;
      var rearY = getGroundY(worldCenterX - 38);
      var frontY = getGroundY(worldCenterX + 38);
      var targetAngle = Math.atan2(frontY - rearY, 76);
      player.slopeAngle += (targetAngle - player.slopeAngle) * Math.min(1, dt * 16);
    } else if (!player.grounded) {
      var airPitch = Math.max(-0.34, Math.min(0.28, player.dy * 0.00042));
      player.slopeAngle += (airPitch - player.slopeAngle) * Math.min(1, dt * 10);
    }

    if (player.hurtTimer > 0) player.hurtTimer = Math.max(0, player.hurtTimer - dt);
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);

    // Exhaust smoke trail
    state.smokeTimer += dt;
    if (state.smokeTimer >= (state.nitroTimer > 0 ? 0.04 : 0.11)) {
      state.smokeTimer = 0;
      art.addSmoke(player.x + 6, player.y + player.height - 20, state.nitroTimer > 0);
    }

    // Boss positioning
    if (state.boss.active) {
      state.boss.targetX = viewW - 185;
      state.boss.x += (state.boss.targetX - state.boss.x) * Math.min(1, dt * 3.2);
      state.boss.y = getGroundY(state.distance + state.boss.x) - 6;
      if (state.boss.hitFlash > 0) state.boss.hitFlash = Math.max(0, state.boss.hitFlash - dt);
    }

    // Spawn platforms & word orbs (elementary-paced intervals)
    state.platformTimer += dt;
    if (state.platformTimer >= 2.25) {
      state.platformTimer = 0;
      spawnPlatform();
    }
    state.spawnTimer += dt;
    var spawnEvery = state.boss.active ? 1.42 : 1.55;
    if (state.spawnTimer >= spawnEvery) {
      state.spawnTimer = 0;
      spawnWordOrb();
    }

    // Update platforms
    for (var i = platforms.length - 1; i >= 0; i--) {
      platforms[i].x -= state.scrollSpeed * dt;
      if (platforms[i].x + platforms[i].width < -100) platforms.splice(i, 1);
    }

    // Update word orbs & collision
    for (var j = words.length - 1; j >= 0; j--) {
      var w = words[j];
      w.x -= state.scrollSpeed * dt;
      if (w.onGround) {
        w.y = getGroundY(state.distance + w.x + w.width * 0.5) - w.height - 14;
      }
      if (w.x + w.width < -120) {
        words.splice(j, 1);
        continue;
      }
      // Generous forgiving hitbox for joyful arcade feel
      if (
        player.x + 14 < w.x + w.width &&
        player.x + player.width - 10 > w.x &&
        player.y + 8 < w.y + w.height &&
        player.y + player.height - 6 > w.y
      ) {
        words.splice(j, 1);
        handleWordCollision(w);
        if (state.phase !== 'PLAYING') return;
      }
    }

    // Update subtle engine purr pitch
    var engFactor = (state.scrollSpeed - 180) / 200 + (Math.abs(player.vx) / 700) + (player.grounded ? 0 : 0.25);
    sound.updateEngine(engFactor, true);
  }

  function renderFrame(dt) {
    var scaleX = canvas.width / viewW;
    var scaleY = canvas.height / viewH;
    var cam = (global.KampaiJuice && global.KampaiJuice.sampleCamera)
      ? global.KampaiJuice.sampleCamera(dt)
      : { offsetX: 0, offsetY: 0 };

    ctx.save();
    ctx.setTransform(scaleX, 0, 0, scaleY, cam.offsetX * scaleX, cam.offsetY * scaleY);

    var renderState = {
      biome: CFG.biomes[state.biomeIdx],
      prevBiome: state.prevBiome,
      biomeBlend: state.biomeBlend,
      distance: state.distance,
      nitroTimer: state.nitroTimer,
      fever: state.fever,
      skinAsset: state.skinAsset
    };

    art.drawBackdrop(ctx, viewW, viewH, renderState);
    art.drawHighway(ctx, viewW, viewH, renderState, getGroundY);

    for (var i = 0; i < platforms.length; i++) {
      art.drawPlatform(ctx, platforms[i], renderState.biome);
    }
    for (var j = 0; j < words.length; j++) {
      art.drawWordOrb(ctx, words[j]);
    }

    art.drawBoss(ctx, state.boss, viewW);
    art.drawPlayer(ctx, player, renderState);
    art.drawEffects(ctx, viewW, viewH, renderState);
    if (juicePool) juicePool.draw(ctx);

    ctx.restore();
  }

  function loop(ts) {
    if (state.phase !== 'PLAYING') {
      rafId = 0;
      return;
    }
    var now = ts || performance.now();
    var rawDt = Math.min(0.05, Math.max(0.001, (now - (lastTs || now)) / 1000));
    lastTs = now;

    if (state.pausedByVis) {
      rafId = requestAnimationFrame(loop);
      return;
    }

    var tScale = (global.KampaiJuice && global.KampaiJuice.getTimeScale)
      ? global.KampaiJuice.getTimeScale()
      : 1;
    var dt = rawDt * tScale;

    if (juicePool) juicePool.update(dt);
    updatePhysics(dt);
    if (state.phase !== 'PLAYING') return;
    art.update(dt);
    renderFrame(rawDt);

    rafId = requestAnimationFrame(loop);
  }

  function cleanupRound() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    sound.stopEngine();
    sound.bgmStop();
    keys.left = false;
    keys.right = false;
  }

  function getSkinAsset(skinId) {
    for (var i = 0; i < CFG.skins.length; i++) {
      if (CFG.skins[i].id === skinId) return CFG.skins[i].asset;
    }
    return 'hero_moto_red';
  }

  function startGame(options) {
    var opts = options || {};
    cleanupRound();

    state.phase = 'PLAYING';
    state.mode = opts.mode || 'adventure';
    state.rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    state.deck = DATA.createMotoDeck({ gradeId: profile.selectedGrade, rng: state.rng });
    state.score = 0;
    state.lives = CFG.maxLives;
    state.combo = 0;
    state.maxCombo = 0;
    state.correctCount = 0;
    state.answeredCount = 0;
    state.biomeIdx = 0;
    state.biomesCleared = 0;
    state.prevBiome = null;
    state.biomeBlend = 0;
    state.currentRule = state.deck.nextMissionRule(null);
    state.missionProgress = 0;
    state.missionsCleared = 0;
    state.nitro = 0;
    state.nitroTimer = 0;
    state.fever = false;
    state.distance = 0;
    state.scrollSpeed = CFG.baseScrollSpeed;
    state.spawnTimer = 0.65;
    state.platformTimer = 0.9;
    state.orbSerial = 0;
    state.pausedByVis = false;
    state.fromVersusEnd = false;
    state.submitted = false;
    state.recentWords = [];
    state.skinAsset = getSkinAsset(profile.selectedSkin);
    state.boss.active = false;
    state.boss.shieldHp = 0;

    platforms = [];
    words = [];
    art.reset();
    if (global.KampaiJuice) {
      try { global.KampaiJuice.reset(); } catch (e) {}
    }
    if (juicePool) {
      try { juicePool.clear(); } catch (e) {}
    }

    resizeCanvas();
    player.x = 150;
    player.groundY = getGroundY(player.x + player.width * 0.5);
    player.y = player.groundY - player.height;
    player.vx = 0;
    player.dy = 0;
    player.grounded = true;
    player.jumpCount = 0;
    player.coyoteTimer = CFG.coyoteTime;
    player.jumpBufferTimer = 0;
    player.slopeAngle = 0;
    player.hurtTimer = 0;
    player.invulnTimer = 0;

    // Seed an immediate reachable sky-bridge and first word so action starts immediately
    spawnPlatform();
    spawnWordOrb();

    document.body.setAttribute('data-phase', 'playing');
    startScreenEl.classList.add('hidden');
    gameOverEl.classList.add('hidden');
    guideModalEl.classList.add('hidden');
    pauseModalEl.classList.add('hidden');
    hudEl.hidden = false;
    mobileControlsEl.hidden = false;

    updateMissionUI(true);
    updateHudStats();
    showToast('🏁 ' + CFG.biomes[0].name + ' · เก็บ ' + state.currentRule.title + '!', 'ok', 2.4);

    try { if (global.KAMPAI && global.KAMPAI.beginRound) global.KAMPAI.beginRound(); } catch (e) {}
    sound.unlock();
    sound.bgmStart();
    sound.setBgmIntensity(0);
    sound.startEngine();
    sound.speakThai('เริ่มการแข่งขัน เก็บ' + state.currentRule.title);

    lastTs = 0;
    rafId = requestAnimationFrame(loop);
  }

  function finishRound(isVictory) {
    if (state.phase === 'OVER') return;
    state.phase = 'OVER';
    cleanupRound();

    document.body.setAttribute('data-phase', 'over');
    hudEl.hidden = true;
    mobileControlsEl.hidden = true;
    pauseModalEl.classList.add('hidden');
    diagToastEl.classList.add('hidden');

    var summary = state.deck ? state.deck.getSummary() : { correct: 0, wrong: 0, total: 0, accuracy: 0, mattraStats: {}, mistakes: [] };

    // Handle Versus completion first
    if (!state.fromVersusEnd && state.mode === 'versus' && vs && typeof vs.finish === 'function') {
      if (vs.finish(state.score, { correct: state.correctCount })) return;
    }

    // Update profile & Cloud Save (even in practice, update mastery; only update bestScore/wins in Adventure)
    profile.runs = (profile.runs || 0) + 1;
    if (state.mode === 'adventure') {
      if (state.score > (profile.bestScore || 0)) profile.bestScore = state.score;
      if (isVictory) profile.wins = (profile.wins || 0) + 1;
    }
    profile.totalCorrect = (profile.totalCorrect || 0) + summary.correct;
    profile.totalAnswered = (profile.totalAnswered || 0) + summary.total;
    Object.keys(summary.mattraStats || {}).forEach(function (k) {
      var st = summary.mattraStats[k];
      if (!st.correct && !st.wrong) return;
      var cur = profile.mattraMastery[k] || { correct: 0, wrong: 0 };
      cur.correct += st.correct;
      cur.wrong += st.wrong;
      profile.mattraMastery[k] = cur;
    });
    pushCloudSave();

    // Populate result modal
    var badgeEl = document.getElementById('result-badge');
    var titleEl = document.getElementById('over-title');
    badgeEl.textContent = state.mode === 'practice'
      ? '📚 สรุปการฝึกซ้อม (ไม่บันทึกคะแนนแข่ง)'
      : (isVictory ? '🏆 แชมป์มอไซต์จอมลุยมาตรา!' : '🏁 สรุปผลการซิ่ง');
    titleEl.textContent = isVictory ? 'พิชิตครบทั้ง 3 ด่านแล้ว!' : 'จบการแข่งขัน!';

    document.getElementById('final-score').textContent = String(state.score);
    document.getElementById('res-correct').textContent = String(summary.correct);
    document.getElementById('res-acc').textContent = summary.accuracy + '%';
    document.getElementById('res-combo').textContent = String(state.maxCombo);
    document.getElementById('res-biomes').textContent = state.biomesCleared + '/3';

    var reviewSec = document.getElementById('review-section');
    var mistakeList = document.getElementById('mistake-list');
    if (summary.mistakes && summary.mistakes.length > 0) {
      mistakeList.innerHTML = summary.mistakes.map(function (m) {
        return '<div class="mistake-row"><b>' + m.word + '</b> → อยู่ <b>' + m.actualTitle + '</b> (ไม่ใช่ ' + m.targetTitle + ')<br>' + m.explain + '</div>';
      }).join('');
      reviewSec.hidden = false;
    } else {
      mistakeList.innerHTML = '';
      reviewSec.hidden = true;
    }

    gameOverEl.classList.remove('hidden');

    if (isVictory || state.score >= 120) sound.play('victory', 0.85);
    else {
      try { if (global.KAMPAI && global.KAMPAI.sound) global.KAMPAI.sound.gameOver(); } catch (e) {}
    }

    // Submit score EXACTLY ONCE in Solo Adventure (NEVER in Practice mode!)
    if (!state.submitted && state.mode === 'adventure' && global.KAMPAI && typeof global.KAMPAI.submitScore === 'function') {
      state.submitted = true;
      global.KAMPAI.submitScore(state.score, {
        mode: 'adventure',
        grade: profile.selectedGrade,
        correct: state.correctCount,
        accuracy: summary.accuracy,
        biomesCleared: state.biomesCleared
      });
    }
  }

  function returnToMenu() {
    cleanupRound();
    state.phase = 'MENU';
    document.body.setAttribute('data-phase', 'menu');
    hudEl.hidden = true;
    mobileControlsEl.hidden = true;
    pauseModalEl.classList.add('hidden');
    gameOverEl.classList.add('hidden');
    diagToastEl.classList.add('hidden');
    startScreenEl.classList.remove('hidden');
    updateCloudStrip();
  }

  function togglePause() {
    if (state.phase === 'PLAYING') {
      state.phase = 'PAUSED';
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      sound.updateEngine(0, false);
      sound.bgmStop();
      pauseModalEl.classList.remove('hidden');
    } else if (state.phase === 'PAUSED') {
      state.phase = 'PLAYING';
      pauseModalEl.classList.add('hidden');
      sound.bgmStart();
      lastTs = 0;
      rafId = requestAnimationFrame(loop);
    }
  }

  function syncMenuSelectors() {
    var gradeBtns = document.querySelectorAll('#grade-pills [data-grade]');
    gradeBtns.forEach(function (b) {
      var active = b.getAttribute('data-grade') === profile.selectedGrade;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    var skinBtns = document.querySelectorAll('#skin-pills [data-skin]');
    skinBtns.forEach(function (b) {
      var active = b.getAttribute('data-skin') === profile.selectedSkin;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function populateGuideMattras() {
    var grid = document.getElementById('mattra-cheat-grid');
    if (!grid) return;
    grid.innerHTML = DATA.MATTRAS.map(function (m) {
      return '<div class="cheat-item"><b>' + m.title + '</b><span>' + m.badge + '</span></div>';
    }).join('');
  }

  // ═══ EVENT LISTENERS ═══
  document.getElementById('grade-pills').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-grade]');
    if (!btn) return;
    sound.unlock();
    sound.play('click', 0.55);
    profile.selectedGrade = btn.getAttribute('data-grade');
    syncMenuSelectors();
    saveLocalProfile();
  });

  document.getElementById('skin-pills').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-skin]');
    if (!btn) return;
    sound.unlock();
    sound.play('click', 0.55);
    profile.selectedSkin = btn.getAttribute('data-skin');
    syncMenuSelectors();
    saveLocalProfile();
  });

  document.getElementById('btn-start').addEventListener('click', function () {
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
    guideModalEl.classList.remove('hidden');
  });
  document.getElementById('btn-guide-close').addEventListener('click', function () {
    sound.play('click', 0.55);
    guideModalEl.classList.add('hidden');
  });
  document.getElementById('btn-home').addEventListener('click', function () {
    if (global.KAMPAI) global.KAMPAI.goHome();
  });
  document.getElementById('btn-pause').addEventListener('click', function () {
    sound.play('click', 0.55);
    togglePause();
  });
  document.getElementById('btn-resume').addEventListener('click', function () {
    sound.play('click', 0.55);
    togglePause();
  });
  document.getElementById('btn-pause-restart').addEventListener('click', function () {
    sound.play('click', 0.6);
    startGame({ mode: state.mode });
  });
  document.getElementById('btn-pause-menu').addEventListener('click', function () {
    sound.play('click', 0.55);
    returnToMenu();
  });
  document.getElementById('btn-restart').addEventListener('click', function () {
    sound.play('click', 0.65);
    startGame({ mode: state.mode === 'versus' ? 'adventure' : state.mode });
  });
  document.getElementById('btn-over-menu').addEventListener('click', function () {
    sound.play('click', 0.55);
    returnToMenu();
  });
  document.getElementById('btn-over-home').addEventListener('click', function () {
    if (global.KAMPAI) global.KAMPAI.goHome();
  });
  document.getElementById('btn-finish-test').addEventListener('click', function () {
    finishRound(false);
  });
  missionBannerEl.addEventListener('click', function () {
    sound.speakThai('ภารกิจ เก็บ' + state.currentRule.title + ' ' + state.currentRule.hint);
  });

  // Keyboard controls
  global.addEventListener('keydown', function (e) {
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (state.phase === 'PLAYING') {
        triggerJump();
        e.preventDefault();
      }
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK' || e.code === 'KeyE') {
      triggerNitro();
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (state.phase === 'PLAYING' || state.phase === 'PAUSED') togglePause();
    }
  });
  global.addEventListener('keyup', function (e) {
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  });

  // Pointer & Touch controls (supports both touch & mouse cleanly!)
  function bindHoldButton(el, keyName) {
    var down = function (e) { e.preventDefault(); keys[keyName] = true; el.classList.add('active'); sound.unlock(); };
    var up = function (e) { e.preventDefault(); keys[keyName] = false; el.classList.remove('active'); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  }
  bindHoldButton(document.getElementById('btn-left'), 'left');
  bindHoldButton(document.getElementById('btn-right'), 'right');

  var btnJump = document.getElementById('btn-jump');
  btnJump.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    btnJump.classList.add('active');
    sound.unlock();
    triggerJump();
    setTimeout(function () { btnJump.classList.remove('active'); }, 140);
  });

  btnNitroEl.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    btnNitroEl.classList.add('active');
    sound.unlock();
    triggerNitro();
    setTimeout(function () { btnNitroEl.classList.remove('active'); }, 160);
  });

  document.addEventListener('visibilitychange', function () {
    state.pausedByVis = document.hidden;
    if (document.hidden) {
      sound.updateEngine(0, false);
      sound.bgmStop();
    } else if (state.phase === 'PLAYING') {
      lastTs = 0;
      sound.bgmStart();
    }
  });

  // Initialize!
  loadLocalProfile();
  syncMenuSelectors();
  updateCloudStrip();
  populateGuideMattras();
  art.loadAll().then(function () {
    if (state.phase === 'MENU') {
      renderFrame(0.016);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
