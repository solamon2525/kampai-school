/* game.js — Math Runner v5.1 Godot 4.4.1 Agent Sprite Forge Controller (SDK v2, KampaiVersus, Character Studio Bridge, PlayGame Landscape Handshake) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG;
  var DATA = window.GAME_DATA;
  var UI = window.MathRunnerUI;
  var INPUT = window.MathRunnerInput;

  KAMPAI.setSlug(CFG.SLUG);
  KAMPAI.sound.defaultBgm(CFG.BGM_PRESET || 'adventure');
  KAMPAI.sound.mountToggles();

  function $(id) { return document.getElementById(id); }

  function readSfxFlag() { try { return localStorage.getItem('mr_sfx') !== '0'; } catch (_) { return true; } }
  function readBgmFlag() { try { return localStorage.getItem('mr_bgm') !== '0'; } catch (_) { return true; } }
  function readStoredBool(key) {
    try {
      var v = localStorage.getItem(key);
      if (v === '1') return true;
      if (v === '0') return false;
    } catch (_) {}
    return null;
  }
  function writeStoredBool(key, val) {
    try { localStorage.setItem(key, val ? '1' : '0'); } catch (_) {}
  }
  function prefersReducedMotion() {
    try {
      return typeof window.matchMedia === 'function' && Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }

  /* ── Profile Persistence v2 (Supabase Cloud Save + Delta Reconciliation) ── */
  var PROFILE_KEY = 'math_runner_profile_v2';
  var cloudStateVersion = 1;
  var cloudSavePending = false;
  var cloudSaveDirty = false;
  var cloudSaveReqId = 0;
  var cloudConflictRetries = 0;
  var cloudTimeoutRetries = 0;
  var cloudHydrated = false;
  var inIframe = window.self !== window.top;
  var pendingStarDelta = 0;
  var inFlightStarDelta = 0;
  var pendingRefundedAll = false;
  var hasUnsavedLocalDelta = false;

  function normalizeTopicMastery(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).slice(0, 16).forEach(function (k) {
      var v = raw[k];
      if (v && typeof v === 'object') {
        var c = Math.max(0, Math.round(Number(v.correct) || 0));
        var w = Math.max(0, Math.round(Number(v.wrong) || 0));
        var t = Math.max(c + w, Math.round(Number(v.total) || 0));
        out[k] = { correct: c, wrong: w, total: t };
      } else {
        var n = Math.max(0, Math.round(Number(v) || 0));
        if (n > 0) out[k] = { correct: n, wrong: 0, total: n };
      }
    });
    return out;
  }

  function defaultProfile() {
    var rm = prefersReducedMotion();
    var rs = readStoredBool('kampai_reduce_shake');
    var rf = readStoredBool('kampai_reduce_flash');
    var lp = readStoredBool('math_runner_large_prompt');
    return {
      schema_version: 2,
      bestScore: 0,
      playsCount: 0,
      runs: 0,
      wins: 0,
      totalSolved: 0,
      runnerStars: 0,
      bossesDefeated: 0,
      totalBossKills: 0,
      unlockedHeroes: ['kla_sprinter', 'volt_fox', 'hop_frog'],
      upgrades: {},
      biomesCleared: [],
      topicMastery: {},
      selectedHero: 'kla_sprinter',
      selectedP2Hero: 'volt_fox',
      selectedBiome: 0,
      selectedMode: 'adventure',
      localRival: false,
      gradeFilter: 'auto',
      mathMode: 'mixed',
      equationMode: false,
      difficulty: 'easy',
      useCustomP1: false,
      useCustomP2: false,
      bgmVol: 80,
      sfxVol: 100,
      reduceShake: rs !== null ? rs : rm,
      reduceFlash: rf !== null ? rf : rm,
      largePrompt: lp !== null ? lp : false,
    };
  }

  function normalizeProfile(raw) {
    var base = defaultProfile();
    if (!raw || typeof raw !== 'object') return base;
    var starterIds = ['kla_sprinter', 'volt_fox', 'hop_frog'];
    var unlocked = Array.isArray(raw.unlockedHeroes) ? raw.unlockedHeroes.slice(0, 12) : starterIds.slice();
    starterIds.forEach(function (id) { if (unlocked.indexOf(id) === -1) unlocked.push(id); });
    var biomesCleared = [];
    if (Array.isArray(raw.biomesCleared)) {
      raw.biomesCleared.slice(0, 12).forEach(function (b) {
        var id = String(b || '').trim();
        if (id && biomesCleared.indexOf(id) === -1) biomesCleared.push(id);
      });
    }
    var plays = Math.max(0, Math.round(Number(raw.playsCount) || 0), Math.round(Number(raw.runs) || 0));
    var bossKills = Math.max(0, Math.round(Number(raw.bossesDefeated) || 0), Math.round(Number(raw.totalBossKills) || 0));
    var upgs = {};
    if (raw.upgrades && typeof raw.upgrades === 'object') {
      Object.keys(raw.upgrades).slice(0, 16).forEach(function (k) {
        var lv = Math.max(0, Math.round(Number(raw.upgrades[k]) || 0));
        if (lv > 0) upgs[k] = lv;
      });
    }
    return {
      schema_version: 2,
      bestScore: Math.max(0, Math.round(Number(raw.bestScore) || 0)),
      playsCount: plays,
      runs: plays,
      wins: Math.max(0, Math.round(Number(raw.wins) || 0)),
      totalSolved: Math.max(0, Math.round(Number(raw.totalSolved) || 0)),
      runnerStars: Math.max(0, Math.round(Number(raw.runnerStars) || 0)),
      bossesDefeated: bossKills,
      totalBossKills: bossKills,
      unlockedHeroes: unlocked,
      upgrades: upgs,
      biomesCleared: biomesCleared,
      topicMastery: normalizeTopicMastery(raw.topicMastery),
      selectedHero: typeof raw.selectedHero === 'string' ? raw.selectedHero : 'kla_sprinter',
      selectedP2Hero: typeof raw.selectedP2Hero === 'string' ? raw.selectedP2Hero : 'volt_fox',
      selectedBiome: Math.min(5, Math.max(0, Math.round(Number(raw.selectedBiome) || 0))),
      selectedMode: typeof raw.selectedMode === 'string' ? raw.selectedMode : 'adventure',
      localRival: Boolean(raw.localRival),
      gradeFilter: typeof raw.gradeFilter === 'string' ? raw.gradeFilter : 'auto',
      mathMode: typeof raw.mathMode === 'string' ? raw.mathMode : 'mixed',
      equationMode: Boolean(raw.equationMode),
      difficulty: CFG.DIFF && CFG.DIFF[raw.difficulty] ? raw.difficulty : 'easy',
      useCustomP1: Boolean(raw.useCustomP1),
      useCustomP2: Boolean(raw.useCustomP2),
      bgmVol: typeof raw.bgmVol === 'number' ? Math.max(0, Math.min(100, raw.bgmVol)) : 80,
      sfxVol: typeof raw.sfxVol === 'number' ? Math.max(0, Math.min(100, raw.sfxVol)) : 100,
      reduceShake: typeof raw.reduceShake === 'boolean' ? raw.reduceShake : base.reduceShake,
      reduceFlash: typeof raw.reduceFlash === 'boolean' ? raw.reduceFlash : base.reduceFlash,
      largePrompt: typeof raw.largePrompt === 'boolean' ? raw.largePrompt : base.largePrompt,
    };
  }

  function loadProfile() {
    try {
      var raw = localStorage.getItem(PROFILE_KEY);
      if (raw) return normalizeProfile(JSON.parse(raw));
    } catch (_) {}
    return defaultProfile();
  }

  function mergeProfiles(localP, cloudP) {
    var a = normalizeProfile(localP);
    var b = normalizeProfile(cloudP);
    a.bestScore = Math.max(a.bestScore, b.bestScore);
    var mergedPlays = Math.max(a.playsCount, a.runs, b.playsCount, b.runs);
    a.playsCount = mergedPlays;
    a.runs = mergedPlays;
    a.wins = Math.max(a.wins, b.wins);
    a.totalSolved = Math.max(a.totalSolved, b.totalSolved);
    a.runnerStars = Math.max(a.runnerStars, b.runnerStars);
    var mergedBosses = Math.max(a.bossesDefeated, a.totalBossKills, b.bossesDefeated, b.totalBossKills);
    a.bossesDefeated = mergedBosses;
    a.totalBossKills = mergedBosses;
    b.unlockedHeroes.forEach(function (h) { if (a.unlockedHeroes.indexOf(h) === -1) a.unlockedHeroes.push(h); });
    b.biomesCleared.forEach(function (bm) { if (a.biomesCleared.indexOf(bm) === -1) a.biomesCleared.push(bm); });
    Object.keys(b.upgrades).forEach(function (k) {
      a.upgrades[k] = Math.max(Number(a.upgrades[k]) || 0, Number(b.upgrades[k]) || 0);
    });
    Object.keys(b.topicMastery).forEach(function (k) {
      var cur = a.topicMastery[k] || { correct: 0, wrong: 0, total: 0 };
      var inc = b.topicMastery[k] || { correct: 0, wrong: 0, total: 0 };
      var c = Math.max(cur.correct, inc.correct);
      var w = Math.max(cur.wrong, inc.wrong);
      a.topicMastery[k] = { correct: c, wrong: w, total: Math.max(cur.total, inc.total, c + w) };
    });
    return a;
  }

  function saveProfile(syncCloud) {
    var syncedPlays = Math.max(0, Math.round(Number(profile.playsCount) || 0), Math.round(Number(profile.runs) || 0));
    var syncedBosses = Math.max(0, Math.round(Number(profile.bossesDefeated) || 0), Math.round(Number(profile.totalBossKills) || 0));
    profile.playsCount = syncedPlays;
    profile.runs = syncedPlays;
    profile.bossesDefeated = syncedBosses;
    profile.totalBossKills = syncedBosses;
    profile.runnerStars = Math.max(0, Math.round(Number(profile.runnerStars) || 0));
    profile.bestScore = Math.max(0, Math.round(Number(profile.bestScore) || 0));
    profile.wins = Math.max(0, Math.round(Number(profile.wins) || 0));
    profile.totalSolved = Math.max(0, Math.round(Number(profile.totalSolved) || 0));
    window.__mathRunnerProfile = profile;
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (_) {}
    if (syncCloud && KAMPAI && KAMPAI.rpg && typeof KAMPAI.rpg.save === 'function' && KAMPAI.isEmbed) {
      if (cloudSavePending) {
        cloudSaveDirty = true;
        return;
      }
      cloudSavePending = true;
      cloudSaveDirty = false;
      var reqId = ++cloudSaveReqId;
      inFlightStarDelta = pendingStarDelta;
      pendingStarDelta = 0;
      var key = 'mr5_' + Date.now() + '_' + reqId + '_' + Math.floor(Math.random() * 100000);
      KAMPAI.rpg.save(profile, cloudStateVersion, key, []);
      setTimeout(function () {
        if (reqId === cloudSaveReqId && cloudSavePending) {
          cloudSavePending = false;
          pendingStarDelta += inFlightStarDelta;
          inFlightStarDelta = 0;
          cloudSaveDirty = true;
          if (cloudTimeoutRetries < 2) {
            cloudTimeoutRetries += 1;
            setTimeout(function () {
              if (cloudSaveDirty && !cloudSavePending) saveProfile(true);
            }, 1000);
          }
        }
      }, 8000);
    }
  }

  function applyCloudInit(cloud) {
    if (!cloud || typeof cloud !== 'object') return;
    if (cloudHydrated && typeof cloud.state_version === 'number' && cloud.state_version < cloudStateVersion) return;
    if (typeof cloud.state_version === 'number') {
      cloudStateVersion = cloud.state_version;
    }
    if (!cloud.save_state || typeof cloud.save_state !== 'object') return;
    var localDirty = hasUnsavedLocalDelta || cloudSavePending || pendingStarDelta !== 0 || inFlightStarDelta !== 0;
    if (!localDirty) {
      profile = mergeProfiles(profile, cloud.save_state);
      profile.runnerStars = Math.max(0, Math.round(Number(cloud.save_state.runnerStars) || 0));
      cloudHydrated = true;
      saveProfile(false);
      refreshAllMenuUI();
    } else {
      var prevUpg = Object.assign({}, profile.upgrades);
      profile = mergeProfiles(profile, cloud.save_state);
      if (pendingRefundedAll) profile.upgrades = prevUpg;
      var totalDelta = pendingStarDelta + inFlightStarDelta;
      profile.runnerStars = Math.max(0, Math.round(Number(cloud.save_state.runnerStars) || 0) + totalDelta);
      cloudHydrated = true;
      saveProfile(false);
      refreshAllMenuUI();
    }
  }

  var profile = loadProfile();
  window.__mathRunnerProfile = profile;

  if (KAMPAI && KAMPAI.rpg && typeof KAMPAI.rpg.onSaved === 'function') {
    KAMPAI.rpg.onSaved(function (ok, payload) {
      cloudSavePending = false;
      if (payload && typeof payload.state_version === 'number') cloudStateVersion = payload.state_version;
      if (ok) {
        cloudHydrated = true;
        cloudTimeoutRetries = 0;
        inFlightStarDelta = 0;
        cloudConflictRetries = 0;
        if (cloudSaveDirty) {
          saveProfile(true);
        } else if (pendingStarDelta === 0) {
          pendingRefundedAll = false;
          hasUnsavedLocalDelta = false;
        }
        return;
      }
      // Conflict / transient error recovery: restore in-flight delta, merge monotonic fields, preserve exact star delta
      pendingStarDelta += inFlightStarDelta;
      inFlightStarDelta = 0;
      if (payload && payload.save_state) {
        var cloudStars = Math.max(0, Math.round(Number(payload.save_state.runnerStars) || 0));
        var prevUpg = Object.assign({}, profile.upgrades);
        profile = mergeProfiles(profile, payload.save_state);
        if (pendingRefundedAll) profile.upgrades = prevUpg;
        profile.runnerStars = Math.max(0, cloudStars + pendingStarDelta);
        saveProfile(false);
        refreshAllMenuUI();
        if (cloudConflictRetries < 2) {
          cloudConflictRetries += 1;
          cloudSaveDirty = false;
          saveProfile(true);
        }
      }
    });
  }

  // Late init hydration (when PlayGame.tsx posts mathRunnerQuery.data after first KAMPAI.onReady)
  window.addEventListener('message', function (e) {
    if (inIframe && e.source && e.source !== window.parent) return;
    var d = e && e.data;
    if (d && d.type === 'init' && d.gameData && d.gameData.rpg) {
      applyCloudInit(d.gameData.rpg);
    }
  });

  /* ── Runtime & Selection State ── */
  var SOLO_SUBMIT_MODES = ['adventure', 'endless', 'time_attack', 'boss_rush'];
  var COMPETITIVE_MODES = ['online', 'versus', 'versus_local', 'daily', 'local_2p_rival'];

  function isCompetitiveMode(m) {
    return COMPETITIVE_MODES.indexOf(m) !== -1;
  }

  function computeEffectiveWorkshopBonuses(modeName) {
    if (isCompetitiveMode(modeName)) return {};
    var out = {};
    var levels = profile.upgrades || {};
    CFG.UPGRADES.forEach(function (u) {
      var lv = Math.min(u.max_level, Math.max(0, Number(levels[u.id]) || 0));
      if (lv > 0) out[u.bonus_key] = Number((lv * u.per_level).toFixed(4));
    });
    return out;
  }

  var uiState = {
    selectedMode: profile.selectedMode || 'adventure',
    localRival: Boolean(profile.localRival),
    selectedBiome: profile.selectedBiome || 0,
    p1Hero: profile.selectedHero || 'kla_sprinter',
    p2Hero: profile.selectedP2Hero || 'volt_fox',
    activeSlot: 0,
    gradeFilter: profile.gradeFilter || 'auto',
    mathMode: profile.mathMode || 'mixed',
    equationMode: Boolean(profile.equationMode),
    difficulty: profile.difficulty || 'easy',
    useCustomP1: Boolean(profile.useCustomP1),
    useCustomP2: Boolean(profile.useCustomP2),
    customSprites: { p1B64: '', p2B64: '' },
  };

  var p1Student = { displayName: 'ผู้เล่น 1', photoUrl: null, isGuest: true };
  var p2Student = { displayName: 'ผู้เล่น 2', photoUrl: null, isGuest: true };
  var gameActive = false;
  var pauseOpen = false;
  var pauseOpenedFromMenu = false;
  var roundMode = 'adventure';
  var versusOwnedRound = false;
  var submittedThisRound = false;
  var lastReportedScore = -1;
  var lastReportedCorrect = -1;
  var rivalSyncTimer = null;
  var toastTimer = null;
  var hintTimer = null;
  var lastHudSnap = { score: 0, p2Score: 0, lives: 5, maxLives: 5, shield: 0, streak: 0, fever: false, activeBuffs: {} };
  var lastExplainShown = '';

  /* ── KAMPAI Godot Bridge State ── */
  window.KAMPAI_GODOT_READY = false;
  var bridgeDefaults = {
    startSeq: 0,
    mode: 'adventure',
    seed: 1337,
    difficulty: uiState.difficulty,
    gradeFilter: uiState.gradeFilter,
    mathMode: uiState.mathMode,
    equationMode: uiState.equationMode,
    heroId: uiState.p1Hero,
    p2HeroId: uiState.p2Hero,
    biomeIndex: uiState.selectedBiome,
    viewportW: window.innerWidth || 1280,
    upgrades: {},
    customSprites: { p1B64: '', p2B64: '', useCustomP1: false, useCustomP2: false },
    inputs: {
      p1: { laneUpSeq: 0, laneDownSeq: 0, jumpSeq: 0, slideSeq: 0, dashSeq: 0, jumpHeld: false, slideHeld: false },
      p2: { laneUpSeq: 0, laneDownSeq: 0, jumpSeq: 0, slideSeq: 0, dashSeq: 0, jumpHeld: false, slideHeld: false },
    },
    opponents: [],
    paused: false,
    sfxOn: readSfxFlag(),
    bgmOn: readBgmFlag(),
    sfxVol: profile.sfxVol / 100,
    bgmVol: profile.bgmVol / 100,
    reduceShake: Boolean(profile.reduceShake),
    reduceFlash: Boolean(profile.reduceFlash),
  };
  window.KAMPAI_BRIDGE_IN = (window.KampaiGodot && typeof window.KampaiGodot.createBridgeState === 'function')
    ? window.KampaiGodot.createBridgeState(bridgeDefaults)
    : bridgeDefaults;

  // Keep local audio/accessibility flags aligned
  window.KAMPAI_BRIDGE_IN.sfxVol = profile.sfxVol / 100;
  window.KAMPAI_BRIDGE_IN.bgmVol = profile.bgmVol / 100;
  window.KAMPAI_BRIDGE_IN.reduceShake = Boolean(profile.reduceShake);
  window.KAMPAI_BRIDGE_IN.reduceFlash = Boolean(profile.reduceFlash);
  if (!window.KAMPAI_BRIDGE_IN.inputs) window.KAMPAI_BRIDGE_IN.inputs = bridgeDefaults.inputs;
  if (!window.KAMPAI_BRIDGE_IN.customSprites) window.KAMPAI_BRIDGE_IN.customSprites = bridgeDefaults.customSprites;
  if (!Array.isArray(window.KAMPAI_BRIDGE_IN.opponents)) window.KAMPAI_BRIDGE_IN.opponents = [];

  if (window.KampaiJuice && KampaiJuice.settings && typeof KampaiJuice.settings.set === 'function') {
    KampaiJuice.settings.set({ reduceShake: Boolean(profile.reduceShake), reduceFlash: Boolean(profile.reduceFlash) });
  }

  /* ── Character Studio Base64 PNG Bridge ── */
  function imageToPngBase64(img) {
    if (!img) return '';
    try {
      var w = img.naturalWidth || img.width || 0;
      var h = img.naturalHeight || img.height || 0;
      if (w < 32 || h < 32) return '';
      var maxSide = 512;
      var scale = Math.max(w, h) > maxSide ? (maxSide / Math.max(w, h)) : 1;
      var cw = Math.max(32, Math.round(w * scale));
      var ch = Math.max(32, Math.round(h * scale));
      var off = document.createElement('canvas');
      off.width = cw;
      off.height = ch;
      var ctx = off.getContext('2d');
      if (!ctx) return '';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, cw, ch);
      return off.toDataURL('image/png');
    } catch (_) {
      return '';
    }
  }

  function syncCustomSpritesBridge() {
    window.KAMPAI_BRIDGE_IN.customSprites = {
      p1B64: uiState.useCustomP1 ? (uiState.customSprites.p1B64 || '') : '',
      p2B64: uiState.useCustomP2 ? (uiState.customSprites.p2B64 || '') : '',
      useCustomP1: Boolean(uiState.useCustomP1 && uiState.customSprites.p1B64),
      useCustomP2: Boolean(uiState.useCustomP2 && uiState.customSprites.p2B64),
    };
  }

  function loadCharacterSprites() {
    if (!window.KAMPAI || typeof KAMPAI.loadCharacterSheets !== 'function') return;
    KAMPAI.loadCharacterSheets().then(function (res) {
      if (!res) return;
      var p1B64 = imageToPngBase64(res.primary);
      var p2B64 = imageToPngBase64(res.secondary) || p1B64;
      uiState.customSprites = { p1B64: p1B64, p2B64: p2B64 };
      if (p1B64 && !readStoredBool('math_runner_custom_p1_set')) uiState.useCustomP1 = true;
      syncCustomSpritesBridge();
      renderHeroesView();
    }).catch(function () {});
  }

  /* ── PlayGame.tsx Mobile Landscape Handshake (preserved verbatim) ── */
  var parentViewport = null;
  var landscapeLocked = false;
  var portraitBlocked = false;
  var parentPingIv = null;
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
    document.body.classList.add('is-touch');
  }

  function isDevicePortrait() {
    if (parentViewport && typeof parentViewport.landscape === 'boolean') return !parentViewport.landscape;
    try {
      var t = screen.orientation && screen.orientation.type;
      if (typeof t === 'string') {
        if (t.indexOf('landscape') === 0) return false;
        if (t.indexOf('portrait') === 0) return true;
      }
    } catch (_) {}
    if (typeof window.orientation === 'number') return Math.abs(window.orientation) !== 90;
    if (window.matchMedia) {
      if (window.matchMedia('(orientation: landscape)').matches) return false;
      if (window.matchMedia('(orientation: portrait)').matches) return true;
    }
    return window.innerHeight > window.innerWidth;
  }

  function lockLandscape() {
    if (landscapeLocked) return;
    try {
      if (screen.orientation && typeof screen.orientation.lock === 'function') {
        var res = screen.orientation.lock('landscape');
        if (res && typeof res.then === 'function') res.then(function () { landscapeLocked = true; }).catch(function () {});
      }
    } catch (_) {}
  }

  function notifyParentGameStart() {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'gameStart' }, '*');
      }
    } catch (_) {}
  }

  function syncPauseBridge() {
    var shouldPause = !gameActive || pauseOpen || portraitBlocked || (document.hidden && roundMode !== 'online');
    window.KAMPAI_BRIDGE_IN.paused = shouldPause;
    INPUT.syncPollLoopState();
  }

  function updateRotateOverlay() {
    var isTouch = document.body.classList.contains('is-touch');
    var pBlock = isTouch && (parentViewport && parentViewport.landscape === false
      ? true
      : (parentViewport && parentViewport.landscape === true ? false : isDevicePortrait()));
    portraitBlocked = gameActive && pBlock;

    if (inIframe) {
      document.body.classList.remove('show-rotate');
    } else {
      document.body.classList.toggle('show-rotate', gameActive && pBlock);
    }
    syncPauseBridge();
    syncTouchControlsVisibility();
  }

  function syncTouchControlsVisibility() {
    var tc = $('touch-controls');
    if (!tc) return;
    var show = gameActive && !pauseOpen && !portraitBlocked && document.body.classList.contains('is-touch');
    tc.classList.toggle('hidden', !show);
  }

  function onViewportChange() {
    window.KAMPAI_BRIDGE_IN.viewportW = Math.max(320, window.innerWidth || 640);
    updateRotateOverlay();
  }

  window.addEventListener('resize', onViewportChange);
  window.addEventListener('orientationchange', function () {
    setTimeout(onViewportChange, 120);
    setTimeout(onViewportChange, 420);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', onViewportChange);
  }
  window.addEventListener('message', function (e) {
    if (inIframe && e.source && e.source !== window.parent) return;
    var d = e.data;
    if (d && d.type === 'parentViewport') {
      parentViewport = d;
      onViewportChange();
    }
  });
  if (inIframe) {
    var pingParent = function () {
      try { window.parent.postMessage({ type: 'requestParentViewport' }, '*'); } catch (_) {}
    };
    pingParent();
    var pingCount = 0;
    parentPingIv = setInterval(function () {
      pingParent();
      if (++pingCount >= 40) { clearInterval(parentPingIv); parentPingIv = null; }
    }, 250);
  }
  document.body.addEventListener('touchstart', lockLandscape, { once: true, passive: true });

  /* ── Safe Audio Toggle Sync with SDK #kampai-snd ── */
  document.addEventListener('click', function (e) {
    if (e.target && (e.target.id === 'kbtn-sfx' || e.target.id === 'kbtn-bgm')) {
      setTimeout(function () {
        window.KAMPAI_BRIDGE_IN.sfxOn = readSfxFlag();
        window.KAMPAI_BRIDGE_IN.bgmOn = readBgmFlag();
      }, 20);
    }
  });

  /* ── Helpers for Catalogs ── */
  function getHero(id) {
    return CFG.HEROES.find(function (h) { return h.id === id; }) || CFG.HEROES[0];
  }
  function isHeroUnlocked(id) {
    var h = getHero(id);
    return Boolean(h.starter || (profile.unlockedHeroes || []).indexOf(id) !== -1);
  }
  function getBiome(idx) {
    return CFG.BIOMES[Math.min(5, Math.max(0, Number(idx) || 0))] || CFG.BIOMES[0];
  }
  function getModeObj(id) {
    return CFG.MODES.find(function (m) { return m.id === id; }) || CFG.MODES[0];
  }
  function getGradeLabel(id) {
    var g = CFG.GRADE_FILTERS.find(function (x) { return x.id === id; });
    return g ? g.label : 'อัตโนมัติ';
  }

  /* ── Renderers ── */
  function makeSafeAvatar(photoUrl, name, imgCls, initCls) {
    if (photoUrl) {
      var img = document.createElement('img');
      if (imgCls) img.className = imgCls;
      img.src = String(photoUrl);
      img.alt = '';
      return img;
    }
    var init = document.createElement('span');
    init.className = initCls;
    init.textContent = String(name || '?').charAt(0);
    return init;
  }

  function renderLeaderboard(listId) {
    var el = $(listId);
    if (!el) return;
    var rows = KAMPAI.leaderboard || [];
    el.textContent = '';
    if (!rows.length) {
      var empty = document.createElement('li');
      empty.className = 'lb-loading';
      empty.textContent = 'ยังไม่มีอันดับ — วิ่งเป็นคนแรกได้เลย!';
      el.appendChild(empty);
      return;
    }
    rows.slice(0, 5).forEach(function (r) {
      var li = document.createElement('li');
      if (r.isMe) li.className = 'is-me';
      var entry = document.createElement('div');
      entry.className = 'lb-entry';
      var rank = document.createElement('span');
      rank.textContent = '#' + String(r.rank || '-');
      var av = makeSafeAvatar(r.photoUrl, r.displayName, 'lb-avatar', 'lb-avatar-init');
      var nm = document.createElement('span');
      nm.textContent = String(r.displayName || 'นักเรียน') + (r.isMe ? ' (คุณ)' : '');
      entry.append(rank, av, nm);
      var sc = document.createElement('span');
      sc.className = 'lb-score';
      sc.textContent = (Number(r.personalBest) || 0).toLocaleString();
      li.append(entry, sc);
      el.appendChild(li);
    });
  }

  function renderPlayerChip() {
    var chip1 = $('player-chip');
    var chip2 = $('player-chip-p2');
    var is2P = roundMode === 'local_2p';
    if (chip1) {
      if (gameActive && (is2P || KAMPAI.student)) {
        var name1 = is2P ? ('P1 · ' + p1Student.displayName) : (KAMPAI.student.displayName + (KAMPAI.stats ? ' · สถิติ ' + (KAMPAI.stats.personalBest || 0).toLocaleString() : ''));
        var lbl1 = document.createElement('span');
        lbl1.textContent = name1;
        chip1.replaceChildren(makeSafeAvatar(is2P ? p1Student.photoUrl : KAMPAI.student.photoUrl, is2P ? p1Student.displayName : KAMPAI.student.displayName, '', 'pc-init'), lbl1);
        chip1.classList.remove('hidden');
      } else {
        chip1.classList.add('hidden');
      }
    }
    if (chip2) {
      if (gameActive && is2P) {
        var lbl2 = document.createElement('span');
        lbl2.textContent = 'P2 · ' + p2Student.displayName;
        chip2.replaceChildren(makeSafeAvatar(p2Student.photoUrl, p2Student.displayName, '', 'pc-init'), lbl2);
        chip2.classList.remove('hidden');
      } else {
        chip2.classList.add('hidden');
      }
    }
  }

  function renderStatsRibbon() {
    var st = KAMPAI.stats;
    var best = Math.max(st ? (Number(st.personalBest) || 0) : 0, profile.bestScore || 0);
    var plays = Math.max(st ? (Number(st.playsCount || st.totalPlays) || 0) : 0, profile.playsCount || 0);
    if ($('ms-best')) $('ms-best').textContent = best.toLocaleString();
    if ($('ms-plays')) $('ms-plays').textContent = plays.toLocaleString();
    if ($('ms-stars')) $('ms-stars').textContent = (profile.runnerStars || 0).toLocaleString();
    if ($('ms-heroes')) $('ms-heroes').textContent = CFG.HEROES.filter(function (h) { return isHeroUnlocked(h.id); }).length + '/' + CFG.HEROES.length;
  }

  function renderLoadoutSummary() {
    var h1 = getHero(uiState.p1Hero);
    var h2 = getHero(uiState.p2Hero);
    var b = getBiome(uiState.selectedBiome);
    var m = getModeObj(uiState.selectedMode);
    var is2P = uiState.selectedMode === 'local_2p';
    var loHero = $('lo-hero');
    if (loHero) {
      var nodes = [UI.createHeroPortraitEl(h1, 24, 'hero-portrait-wrap-mini')];
      var name1 = document.createElement('span');
      name1.textContent = String(h1.name_th || '');
      nodes.push(name1);
      if (is2P) {
        var sep = document.createElement('span');
        sep.textContent = '&';
        nodes.push(sep, UI.createHeroPortraitEl(h2, 24, 'hero-portrait-wrap-mini'));
        var name2 = document.createElement('span');
        name2.textContent = String(h2.name_th || '');
        nodes.push(name2);
      }
      loHero.replaceChildren.apply(loHero, nodes);
    }
    if ($('lo-biome')) $('lo-biome').textContent = (b.index + 1) + '. ' + b.name_th;
    if ($('lo-mode')) $('lo-mode').textContent = (is2P && uiState.localRival) ? '2P Rival Ghost' : m.name;
    if ($('lo-cur')) $('lo-cur').textContent = getGradeLabel(uiState.gradeFilter);
  }

  function renderHeroesView() {
    UI.renderHeroScreen(uiState, profile, {
      getHero: getHero,
      isHeroUnlocked: isHeroUnlocked,
      onSelectHero: function (heroId) {
        var is2P = uiState.selectedMode === 'local_2p';
        if (is2P && uiState.activeSlot === 1) {
          uiState.p2Hero = heroId;
          profile.selectedP2Hero = heroId;
        } else {
          uiState.p1Hero = heroId;
          profile.selectedHero = heroId;
        }
        saveProfile(false);
        renderHeroesView();
        renderLoadoutSummary();
        if (!isHeroUnlocked(heroId)) {
          showToast('ฮีโร่นี้ยังไม่ปลดล็อก — ทดลองฟรีได้ในโหมดฝึกซ้อม!', 'info');
        }
      },
      onUnlockHero: function (heroId) {
        var h = getHero(heroId);
        if (isHeroUnlocked(heroId) || (profile.runnerStars || 0) < h.unlock_cost) return;
        profile.runnerStars -= h.unlock_cost;
        pendingStarDelta -= h.unlock_cost;
        hasUnsavedLocalDelta = true;
        profile.unlockedHeroes.push(heroId);
        saveProfile(true);
        showToast('ปลดล็อก ' + h.name_th + ' สำเร็จ!', 'good');
        refreshAllMenuUI();
      },
      onToggleCustomSprite: function (slot, checked) {
        if (slot === 1 && uiState.selectedMode === 'local_2p') {
          uiState.useCustomP2 = Boolean(checked);
          profile.useCustomP2 = uiState.useCustomP2;
        } else {
          uiState.useCustomP1 = Boolean(checked);
          profile.useCustomP1 = uiState.useCustomP1;
          writeStoredBool('math_runner_custom_p1_set', true);
        }
        saveProfile(false);
        syncCustomSpritesBridge();
      },
    });
  }

  function renderStageView() {
    UI.renderStageScreen(uiState, {
      onSelectMode: function (modeId) {
        uiState.selectedMode = modeId;
        profile.selectedMode = modeId;
        saveProfile(false);
        renderStageView();
        renderHeroesView();
        renderLoadoutSummary();
      },
      onSelectBiome: function (idx) {
        uiState.selectedBiome = Math.min(5, Math.max(0, Number(idx) || 0));
        profile.selectedBiome = uiState.selectedBiome;
        saveProfile(false);
        renderStageView();
        renderLoadoutSummary();
      },
      onSelectMathMode: function (mm) {
        uiState.mathMode = mm;
        profile.mathMode = mm;
        saveProfile(false);
        renderStageView();
      },
      onSelectDiff: function (d) {
        uiState.difficulty = d;
        profile.difficulty = d;
        saveProfile(false);
        renderStageView();
      },
    });
  }

  function renderWorkshopView() {
    UI.renderWorkshop(profile, {
      onBuyUpgrade: function (upgId) {
        var u = CFG.UPGRADES.find(function (x) { return x.id === upgId; });
        if (!u) return;
        var curLv = Math.min(u.max_level, Math.max(0, Number((profile.upgrades || {})[upgId]) || 0));
        if (curLv >= u.max_level) return;
        var cost = u.costs[curLv];
        if ((profile.runnerStars || 0) < cost) {
          showToast('ดาวนักวิ่งไม่พอ (ต้องใช้ ' + cost + ' ดาว)', 'bad');
          return;
        }
        profile.runnerStars -= cost;
        pendingStarDelta -= cost;
        hasUnsavedLocalDelta = true;
        profile.upgrades = profile.upgrades || {};
        profile.upgrades[upgId] = curLv + 1;
        saveProfile(true);
        showToast('อัปเกรด ' + u.name_th + ' Lv.' + (curLv + 1) + ' สำเร็จ!', 'good');
        renderStatsRibbon();
        renderWorkshopView();
      },
    });
  }

  function refreshAllMenuUI() {
    renderStatsRibbon();
    renderLoadoutSummary();
    renderHeroesView();
    renderStageView();
    renderLeaderboard('score-list');
  }

  function bootTips() {
    var list = $('tips-list');
    if (!list || list.children.length) return;
    (DATA.TIPS || []).forEach(function (t) {
      var li = document.createElement('li');
      li.textContent = t;
      list.appendChild(li);
    });
  }

  /* ── Toasts & Non-Blocking Explanations ── */
  function showToast(msg, tone) {
    var el = $('toast');
    if (!el) return;
    el.textContent = String(msg || '');
    el.className = tone || 'info';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'hidden'; }, 2600);
  }

  function showHint(text) {
    var el = $('hint-banner');
    if (!el) return;
    clearTimeout(hintTimer);
    var clean = String(text || '').trim();
    if (!clean) { el.classList.add('hidden'); return; }
    el.textContent = clean;
    el.classList.remove('hidden');
    hintTimer = setTimeout(function () { el.classList.add('hidden'); }, Math.max(2000, CFG.EXPLAIN_MS || 2200));
  }

  /* ── Settings & Audio Sync ── */
  function syncSettingsUI() {
    if ($('vol-bgm')) $('vol-bgm').value = String(profile.bgmVol);
    if ($('vol-sfx')) $('vol-sfx').value = String(profile.sfxVol);
    if ($('vol-bgm-pct')) $('vol-bgm-pct').textContent = Math.round(profile.bgmVol) + '%';
    if ($('vol-sfx-pct')) $('vol-sfx-pct').textContent = Math.round(profile.sfxVol) + '%';
    if ($('chk-reduce-shake')) $('chk-reduce-shake').checked = Boolean(profile.reduceShake);
    if ($('chk-reduce-flash')) $('chk-reduce-flash').checked = Boolean(profile.reduceFlash);
    if ($('chk-large-prompt')) $('chk-large-prompt').checked = Boolean(profile.largePrompt);
    if ($('math-banner')) $('math-banner').classList.toggle('large-prompt', Boolean(profile.largePrompt));
    window.KAMPAI_BRIDGE_IN.bgmVol = Math.max(0, Math.min(1, profile.bgmVol / 100));
    window.KAMPAI_BRIDGE_IN.sfxVol = Math.max(0, Math.min(1, profile.sfxVol / 100));
    window.KAMPAI_BRIDGE_IN.reduceShake = Boolean(profile.reduceShake);
    window.KAMPAI_BRIDGE_IN.reduceFlash = Boolean(profile.reduceFlash);
  }

  window.onVolumeChange = function () {
    var bv = $('vol-bgm') ? Math.max(0, Math.min(100, Number($('vol-bgm').value) || 0)) : 80;
    var sv = $('vol-sfx') ? Math.max(0, Math.min(100, Number($('vol-sfx').value) || 0)) : 100;
    profile.bgmVol = bv;
    profile.sfxVol = sv;
    if ($('vol-bgm-pct')) $('vol-bgm-pct').textContent = Math.round(bv) + '%';
    if ($('vol-sfx-pct')) $('vol-sfx-pct').textContent = Math.round(sv) + '%';
    window.KAMPAI_BRIDGE_IN.bgmVol = bv / 100;
    window.KAMPAI_BRIDGE_IN.sfxVol = sv / 100;
    try { localStorage.setItem('mr_bgm_vol', String(bv / 100)); localStorage.setItem('mr_sfx_vol', String(sv / 100)); } catch (_) {}
    if (KAMPAI.sound && typeof KAMPAI.sound.setBgmVolume === 'function') KAMPAI.sound.setBgmVolume(bv / 100);
    if (KAMPAI.sound && typeof KAMPAI.sound.setSfxVolume === 'function') KAMPAI.sound.setSfxVolume(sv / 100);
    saveProfile(false);
  };

  window.onSettingsChange = function () {
    profile.reduceShake = Boolean($('chk-reduce-shake') && $('chk-reduce-shake').checked);
    profile.reduceFlash = Boolean($('chk-reduce-flash') && $('chk-reduce-flash').checked);
    profile.largePrompt = Boolean($('chk-large-prompt') && $('chk-large-prompt').checked);
    writeStoredBool('kampai_reduce_shake', profile.reduceShake);
    writeStoredBool('kampai_reduce_flash', profile.reduceFlash);
    writeStoredBool('math_runner_large_prompt', profile.largePrompt);
    syncSettingsUI();
    if (window.KampaiJuice && KampaiJuice.settings && typeof KampaiJuice.settings.set === 'function') {
      KampaiJuice.settings.set({ reduceShake: profile.reduceShake, reduceFlash: profile.reduceFlash });
    }
    saveProfile(false);
  };

  /* ── Window Global UI Hooks ── */
  window.openMenuScreen = function (name) {
    UI.showMenuScreen(name);
    if (name === 'heroes') renderHeroesView();
    if (name === 'stage') renderStageView();
    renderLoadoutSummary();
  };
  window.setActiveSlot = function (slot) {
    uiState.activeSlot = slot === 1 ? 1 : 0;
    renderHeroesView();
  };
  window.onLocalRivalToggle = function (checked) {
    uiState.localRival = Boolean(checked);
    profile.localRival = uiState.localRival;
    saveProfile(false);
    renderLoadoutSummary();
  };
  window.onCurriculumChange = function () {
    uiState.gradeFilter = $('sel-grade') ? $('sel-grade').value : 'auto';
    uiState.equationMode = Boolean($('chk-equation') && $('chk-equation').checked);
    profile.gradeFilter = uiState.gradeFilter;
    profile.equationMode = uiState.equationMode;
    saveProfile(false);
    renderLoadoutSummary();
  };
  window.setPauseTab = UI.setPauseTab;
  window.setWorkshopTab = UI.setWorkshopTab;

  window.openWorkshopModal = function (tab) {
    UI.setWorkshopTab(tab || 'upgrades');
    renderWorkshopView();
    UI.openModalFocus('workshop-modal');
  };
  window.closeWorkshopModal = function () { UI.closeModalFocus('workshop-modal'); };
  window.refundAllUpgrades = function () {
    var refund = UI.computeRefundStars(profile);
    if (refund <= 0) return;
    profile.runnerStars = (profile.runnerStars || 0) + refund;
    pendingStarDelta += refund;
    pendingRefundedAll = true;
    hasUnsavedLocalDelta = true;
    profile.upgrades = {};
    saveProfile(true);
    renderStatsRibbon();
    renderWorkshopView();
    showToast('คืนแต้มฟรี 100% ได้รับ +' + refund + ' ดาว!', 'good');
  };

  window.togglePause = function (forceState) {
    if (!gameActive) return;
    pauseOpenedFromMenu = false;
    pauseOpen = typeof forceState === 'boolean' ? forceState : !pauseOpen;
    if (pauseOpen) {
      syncSettingsUI();
      UI.renderPauseGuide(getHero(uiState.p1Hero), lastHudSnap);
      INPUT.updateBindingButtonsUI();
      INPUT.releaseAllHeld();
      UI.openModalFocus('pause-modal');
    } else {
      INPUT.cancelCapture();
      UI.closeModalFocus('pause-modal');
      var cv = $('godot-canvas');
      if (cv) cv.focus();
    }
    if ($('btn-pause-resume')) $('btn-pause-resume').textContent = 'เล่นต่อ';
    if ($('btn-pause-restart')) $('btn-pause-restart').classList.remove('hidden');
    syncPauseBridge();
    syncTouchControlsVisibility();
  };

  window.openControlsFromMenu = function () {
    pauseOpenedFromMenu = true;
    pauseOpen = true;
    syncSettingsUI();
    UI.renderPauseGuide(getHero(uiState.p1Hero), lastHudSnap);
    INPUT.updateBindingButtonsUI();
    UI.setPauseTab('controls');
    if ($('btn-pause-resume')) $('btn-pause-resume').textContent = 'ปิดหน้าต่าง';
    if ($('btn-pause-restart')) $('btn-pause-restart').classList.add('hidden');
    UI.openModalFocus('pause-modal');
  };

  window.closePauseOrReturn = function () {
    if (pauseOpenedFromMenu) {
      INPUT.cancelCapture();
      pauseOpen = false;
      pauseOpenedFromMenu = false;
      UI.closeModalFocus('pause-modal');
      return;
    }
    window.togglePause(false);
  };

  window.startBinding = function (player, action) { INPUT.startCapture(player, action); };
  window.resetBindings = function () {
    INPUT.resetDefaults();
    showToast('รีเซ็ตปุ่มควบคุมกลับเป็นค่าเริ่มต้นแล้ว', 'info');
  };

  /* ── P2 Classmate / Guest Selector ── */
  window.openP2Selector = function () {
    if (KAMPAI.student) {
      p1Student = { displayName: KAMPAI.student.displayName || 'ผู้เล่น 1', photoUrl: KAMPAI.student.photoUrl || null, isGuest: false };
    } else {
      p1Student = { displayName: 'ผู้เล่น 1', photoUrl: null, isGuest: true };
    }
    var rows = (KAMPAI.classmates && KAMPAI.classmates.length > 0) ? KAMPAI.classmates : (KAMPAI.leaderboard || []);
    UI.renderClassmateList(rows, KAMPAI.student ? KAMPAI.student.id : null, function (picked) {
      p2Student = picked;
      UI.closeModalFocus('p2-selector-modal');
      launchRound(uiState.localRival ? 'local_2p_rival' : 'local_2p', null);
    });
    UI.openModalFocus('p2-selector-modal');
  };
  window.closeP2Selector = function () { UI.closeModalFocus('p2-selector-modal'); };
  window.confirmGuestPlayer = function () {
    var input = $('p2-guest-name');
    var nm = input ? input.value.trim() : '';
    p2Student = { displayName: nm || 'Guest P2', photoUrl: null, isGuest: true };
    if (input) input.value = '';
    UI.closeModalFocus('p2-selector-modal');
    launchRound(uiState.localRival ? 'local_2p_rival' : 'local_2p', null);
  };

  /* ── KampaiVersus Online / Local Hot-Seat ── */
  var vs = window.KampaiVersus ? KampaiVersus.create({
    duration: CFG.ONLINE_DURATION || 60,
    title: 'แข่งวิ่งสูตรคูณ',
    rankBy: 'score',
    onPlay: function (info) {
      var m = (info && info.mode === 'local') ? 'versus_local' : 'online';
      var seedVal = 1337;
      if (info && typeof info.seed === 'number') seedVal = Math.max(1, Math.floor(info.seed));
      else if (info && typeof info.rng === 'function') seedVal = Math.max(1, Math.floor(info.rng() * 2147483647));
      launchRound(m, seedVal);
    },
    onEnd: function () {
      finishGame({ won: false, reason: 'versus_time_up', score: lastHudSnap.score, p2Score: lastHudSnap.p2Score }, true);
    },
    onOpponent: function () { syncVersusOpponents(); },
  }) : null;

  window.openVersusMenu = function () {
    if (vs && typeof vs.openMenu === 'function') vs.openMenu();
    else window.openP2Selector();
  };

  function stopRivalSync() {
    if (rivalSyncTimer) { clearInterval(rivalSyncTimer); rivalSyncTimer = null; }
  }

  function getLocalRivalName() {
    var nm = (p2Student && p2Student.displayName) ? String(p2Student.displayName).trim().slice(0, 16) : 'คู่แข่ง';
    return nm || 'คู่แข่ง';
  }

  function syncVersusOpponents() {
    if (gameActive && roundMode === 'local_2p_rival') {
      var rn = getLocalRivalName();
      window.KAMPAI_BRIDGE_IN.opponents = [];
      UI.updateRivalStrip([
        { id: 'me', name: (p1Student && p1Student.displayName) || 'ผู้เล่น 1', score: Math.round(Number(lastHudSnap.score) || 0), me: true },
        { id: 'rival', name: rn, score: Math.round(Number(lastHudSnap.p2Score) || 0), me: false },
      ], true);
      return;
    }
    var isOnline = gameActive && roundMode === 'online';
    var raw = (isOnline && vs && typeof vs.opponents === 'function') ? (vs.opponents() || []) : [];
    var safe = Array.isArray(raw) ? raw : [];
    window.KAMPAI_BRIDGE_IN.opponents = safe.map(function (o, i) {
      return {
        id: String((o && o.id) || ('rv-' + i)),
        name: String((o && o.name) || 'คู่แข่ง'),
        score: Math.round(Number((o && o.score) || 0)),
        lane: Number.isFinite(Number(o && o.lane)) ? Number(o.lane) : (i % 4),
        me: Boolean(o && o.me),
      };
    });
    UI.updateRivalStrip(window.KAMPAI_BRIDGE_IN.opponents, isOnline);
  }

  function reportScoreToVersus(score) {
    if (!vs || !gameActive || !versusOwnedRound) return;
    var s = Math.round(Number(score) || 0);
    if (s === lastReportedScore) return;
    lastReportedScore = s;
    try { vs.report(s, { score: s }); } catch (_) {}
  }

  /* ── Gameplay HUD Updates (delta-driven from Godot KAMPAI_BRIDGE_OUT) ── */
  function setGameplayHudVisible(show) {
    ['hud-bar', 'math-banner'].forEach(function (id) {
      if ($(id)) $(id).classList.toggle('hidden', !show);
    });
    if (!show) {
      ['boss-bar', 'fever-badge', 'synergy-badge', 'buff-strip', 'hint-banner', 'toast', 'rival-strip', 'timer-container', 'p2-score-container', 'combo-badge', 'player-chip', 'player-chip-p2'].forEach(function (id) {
        if ($(id)) $(id).classList.add('hidden');
      });
      UI.resetRivalStripCache();
    }
    syncTouchControlsVisibility();
  }

  function renderHearts(lives, maxLives, shield) {
    var row = $('hearts-row');
    if (row) {
      var cap = Math.min(8, Math.max(1, Number(maxLives) || 5));
      var cur = Math.max(0, Math.min(cap, Number(lives) || 0));
      var html = '';
      for (var i = 0; i < cap; i++) {
        html += '<svg viewBox="0 0 24 24" width="16" height="16" style="opacity:' + (i < cur ? '1' : '0.24') + '" aria-hidden="true">' +
          '<path d="M12 21s-7-4.5-9-9.5C1.5 7 4.5 3.5 8 4c1.8.2 3.2 1.2 4 2.8.8-1.6 2.2-2.6 4-2.8 3.5-.5 6.5 3 5 7.5-2 5-9 9.5-9 9.5z" fill="currentColor"/></svg>';
      }
      row.innerHTML = html;
    }
    var sb = $('shield-badge');
    if (sb) {
      var sh = Math.max(0, Number(shield) || 0);
      sb.textContent = sh > 0 ? ('+' + sh + ' เกราะ') : '';
      sb.classList.toggle('hidden', sh <= 0);
    }
  }

  function updateHudDom(d) {
    if (!d || typeof d !== 'object') return;
    lastHudSnap = Object.assign({}, lastHudSnap, d);
    renderHearts(d.lives, d.maxLives, d.shield);
    if ($('score-value')) $('score-value').textContent = Math.round(Number(d.score) || 0).toLocaleString();
    var p2Box = $('p2-score-container');
    if (p2Box) {
      var showP2 = gameActive && roundMode === 'local_2p';
      p2Box.classList.toggle('hidden', !showP2);
      if ($('p2-score-value')) $('p2-score-value').textContent = Math.round(Number(d.p2Score) || 0).toLocaleString();
    }
    var comboEl = $('combo-badge');
    if (comboEl) {
      var st = Number(d.streak) || 0;
      comboEl.textContent = 'x' + st;
      comboEl.classList.toggle('hidden', !gameActive || st < 2);
    }
    var tBox = $('timer-container');
    if (tBox) {
      var tl = Number(d.timeLeft);
      var showT = gameActive && Number.isFinite(tl) && tl >= 0;
      tBox.classList.toggle('hidden', !showT);
      if (showT && $('timer-value')) $('timer-value').textContent = String(Math.ceil(tl));
    }
    if ($('biome-label') && d.biomeName) $('biome-label').textContent = String(d.biomeName);
    if ($('beat-badge') && d.beatType) $('beat-badge').textContent = String(d.beatType).replace('_', ' ').toUpperCase();
    if ($('mb-prompt') && d.prompt) $('mb-prompt').textContent = String(d.prompt);

    var fill = $('mb-timer-fill');
    if (fill) {
      var rem = Math.max(0, Math.min(1, 1 - (Number(d.readProgress) || 0)));
      fill.style.width = Math.round(rem * 100) + '%';
      fill.className = rem <= 0.25 ? 'danger' : (rem <= 0.5 ? 'warn' : '');
    }
    var cdFill = $('dash-cd-fill');
    if (cdFill) {
      var ready = Math.max(0, Math.min(1, 1 - (Number(d.dashCdRatio) || 0)));
      cdFill.style.width = Math.round(ready * 100) + '%';
    }

    var boss = d.boss || {};
    var bBar = $('boss-bar');
    if (bBar) {
      var activeBoss = gameActive && Boolean(boss.active);
      bBar.classList.toggle('hidden', !activeBoss);
      if (activeBoss) {
        if ($('boss-name')) $('boss-name').textContent = String(boss.nameTh || 'บอส') + ' (' + (boss.hp || 0) + '/' + (boss.maxHp || 1) + ')';
        if ($('boss-phase-tag')) $('boss-phase-tag').textContent = 'P' + (boss.phase || 1);
        if ($('boss-fill')) $('boss-fill').style.width = Math.round(100 * Math.max(0, (Number(boss.hp) || 0) / Math.max(1, Number(boss.maxHp) || 1))) + '%';
      }
    }

    if ($('fever-badge')) $('fever-badge').classList.toggle('hidden', !gameActive || !d.fever);
    var synEl = $('synergy-badge');
    if (synEl) {
      var synId = String(d.synergy || '');
      var synDef = synId ? CFG.SYNERGIES.find(function (s) { return s.id === synId; }) : null;
      synEl.textContent = synDef ? ('SYNERGY: ' + synDef.name_th) : '';
      synEl.classList.toggle('hidden', !gameActive || !synDef);
    }

    var buffEl = $('buff-strip');
    if (buffEl) {
      var buffs = d.activeBuffs || {};
      var map = { star: 'ดาวเทอร์โบ', magnet: 'แม่เหล็ก', double: '×2', slow: 'ชะลอเวลา' };
      var chips = Object.keys(map).filter(function (k) { return Number(buffs[k]) > 0.1; }).map(function (k) {
        return '<span class="buff-pill">' + map[k] + ' ' + Math.ceil(Number(buffs[k])) + 'วิ</span>';
      });
      buffEl.innerHTML = chips.join('');
      buffEl.classList.toggle('hidden', !gameActive || !chips.length);
    }

    var ex = String(d.explainToast || '');
    if (ex && ex !== lastExplainShown) {
      lastExplainShown = ex;
      showHint(ex);
    } else if (!ex) {
      lastExplainShown = '';
    }
  }

  window.KAMPAI_BRIDGE_OUT = {
    onHud: function (d) {
      updateHudDom(d);
      reportScoreToVersus(lastHudSnap.score);
      syncVersusOpponents();
    },
    onScoreReport: function (d) {
      if (d && typeof d === 'object') {
        if (d.score != null) lastHudSnap.score = Number(d.score) || 0;
        if (d.p2Score != null) lastHudSnap.p2Score = Number(d.p2Score) || 0;
        reportScoreToVersus(lastHudSnap.score);
      }
      syncVersusOpponents();
    },
    onToast: function (d) {
      if (!d) return;
      showToast(d.message || '', d.tone || 'info');
      if (KAMPAI.sound && typeof KAMPAI.sound.fxFlash === 'function') KAMPAI.sound.fxFlash(d.tone === 'good');
    },
    onRoundEnd: function (d) {
      finishGame(d || {}, false);
    },
  };

  /* ── Godot 4.4.1 Lazy Boot ── */
  var godotCanvas = $('godot-canvas');
  function bootGodotEngine(onReady) {
    return window.KampaiGodot.boot({
      canvas: godotCanvas,
      mainPack: 'godot/math_runner.pck',
      loadingEl: $('godot-loading'),
      progressEl: $('godot-progress'),
      autoPause: false,
      onReady: onReady,
      onError: function (err) {
        showToast('โหลด Godot ไม่สำเร็จ: ' + (err && err.message ? err.message : err), 'bad');
      },
    });
  }

  /* ── Round Lifecycle ── */
  window.startSelectedMode = function () {
    if (uiState.selectedMode === 'local_2p') {
      window.openP2Selector();
      return;
    }
    launchRound(uiState.selectedMode, null);
  };

  window.startGame = function (modeOpt) {
    launchRound(modeOpt || 'adventure', null);
  };

  function launchRound(modeName, seedOverride) {
    notifyParentGameStart();
    lockLandscape();

    var allowed = ['adventure', 'endless', 'time_attack', 'boss_rush', 'practice', 'local_2p', 'local_2p_rival', 'online', 'versus_local', 'daily'];
    roundMode = allowed.indexOf(modeName) !== -1 ? modeName : 'adventure';
    versusOwnedRound = (roundMode === 'online' || roundMode === 'versus_local');
    var isComp = isCompetitiveMode(roundMode);
    var effP1 = (roundMode === 'practice' || isHeroUnlocked(uiState.p1Hero)) ? uiState.p1Hero : 'kla_sprinter';
    var effP2 = (roundMode === 'practice' || isHeroUnlocked(uiState.p2Hero)) ? uiState.p2Hero : 'volt_fox';
    var seedVal = seedOverride || Math.max(1, Math.floor(Math.random() * 2147483647));

    gameActive = true;
    pauseOpen = false;
    pauseOpenedFromMenu = false;
    submittedThisRound = false;
    lastReportedScore = -1;
    lastReportedCorrect = -1;
    lastExplainShown = '';
    stopRivalSync();
    INPUT.resetCountersForStart();
    UI.resetRivalStripCache();

    // Stop JS menu synth BGM so Godot's procedural AudioDirector owns soundtrack cleanly
    if (KAMPAI.sound && typeof KAMPAI.sound.bgmStop === 'function') KAMPAI.sound.bgmStop();
    KAMPAI.beginRound();
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();

    if (roundMode === 'online') {
      syncVersusOpponents();
      rivalSyncTimer = setInterval(syncVersusOpponents, 500);
    }

    $('blocker').classList.add('hidden');
    ['gameover-screen', 'pause-modal', 'workshop-modal', 'p2-selector-modal'].forEach(function (id) {
      if ($(id)) $(id).classList.add('hidden');
    });

    // Normalize shared-seed competitive parameters so different local client settings never diverge
    var effDifficulty = isComp ? 'easy' : uiState.difficulty;
    var effGradeFilter = isComp ? 'auto' : uiState.gradeFilter;
    var effMathMode = isComp ? 'mix' : uiState.mathMode;
    var effEquationMode = isComp ? false : Boolean(uiState.equationMode);
    var effBiomeIndex = isComp ? 0 : uiState.selectedBiome;
    var effModeForBridge = roundMode === 'versus_local' ? 'online' : roundMode;

    lastHudSnap = {
      score: 0, p2Score: 0, lives: isComp ? 3 : 5, maxLives: isComp ? 3 : 5,
      shield: 0, streak: 0, fever: false,
      biomeName: getBiome(effBiomeIndex).name_th, beatType: 'teach',
      prompt: 'Ready?', readProgress: 0, dashCdRatio: 0,
      timeLeft: roundMode === 'time_attack' ? 60 : -1,
      boss: { active: false }, synergy: '', activeBuffs: {}, explainToast: '',
    };
    setGameplayHudVisible(true);
    renderPlayerChip();
    updateHudDom(lastHudSnap);
    if (roundMode === 'local_2p_rival') syncVersusOpponents();
    updateRotateOverlay();

    // Prepare Bridge Payload for Godot (matched 1:1 with main.gd)
    var upgBonuses = computeEffectiveWorkshopBonuses(roundMode);
    syncSettingsUI();
    syncCustomSpritesBridge();

    var startBridgePayload = {
      seed: seedVal,
      mode: effModeForBridge,
      difficulty: effDifficulty,
      gradeFilter: effGradeFilter,
      mathMode: effMathMode,
      equationMode: effEquationMode,
      heroId: effP1,
      p2HeroId: effP2,
      biomeIndex: effBiomeIndex,
      viewportW: Math.max(320, window.innerWidth || 640),
      upgrades: upgBonuses,
    };
    if (roundMode === 'local_2p_rival') {
      startBridgePayload.rivalName = getLocalRivalName();
    } else {
      delete window.KAMPAI_BRIDGE_IN.rivalName;
    }
    Object.assign(window.KAMPAI_BRIDGE_IN, startBridgePayload);

    // Competitive parity contract mirrored for mastery metadata (maxRetries: 0 in competitive modes)
    window.__mathRunnerRoundMeta = {
      mode: roundMode,
      isCompetitive: isComp,
      maxRetries: isComp ? 0 : (CFG.MAX_RETRIES || 2),
      upgradesApplied: !isComp,
      difficulty: effDifficulty,
      gradeFilter: effGradeFilter,
      mathMode: effMathMode,
      equationMode: effEquationMode,
      biomeIndex: effBiomeIndex,
    };

    bootGodotEngine(function () {
      if (!gameActive) return;
      Object.assign(window.KAMPAI_BRIDGE_IN, startBridgePayload, {
        sfxOn: readSfxFlag(),
        bgmOn: readBgmFlag(),
        paused: pauseOpen || portraitBlocked,
      });
      window.KAMPAI_BRIDGE_IN.startSeq += 1;
      if (godotCanvas) godotCanvas.focus();
    }).catch(function () {});
  }

  function calcStars(score) {
    var t = CFG.STAR_THRESHOLDS || [80, 200, 400];
    return score >= t[2] ? 3 : (score >= t[1] ? 2 : (score >= t[0] ? 1 : 0));
  }

  function finishGame(payload, fromVersus) {
    if (!gameActive && !fromVersus) return;
    gameActive = false;
    pauseOpen = false;
    stopRivalSync();
    INPUT.releaseAllHeld();
    window.KAMPAI_BRIDGE_IN.paused = true;
    window.KAMPAI_BRIDGE_IN.opponents = [];
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
    setGameplayHudVisible(false);
    ['pause-modal', 'workshop-modal', 'p2-selector-modal'].forEach(function (id) {
      if ($(id)) $(id).classList.add('hidden');
    });
    document.body.classList.remove('show-rotate');

    if (fromVersus) return;

    var res = payload || {};
    var scoreVal = Math.round(Number(res.score != null ? res.score : lastHudSnap.score) || 0);
    var p2ScoreVal = Math.round(Number(res.p2Score != null ? res.p2Score : lastHudSnap.p2Score) || 0);
    var bossesVal = Math.max(0, Number(res.bossesDefeated) || 0);
    var rStars = Math.max(0, Number(res.runnerStars) || 0);
    var masteryPct = Math.max(0, Math.min(100, Math.round(Number(res.masteryPct) || 0)));
    var stars = typeof res.stars === 'number' ? res.stars : calcStars(scoreVal);

    // If KampaiVersus owns completion, hand off & NEVER call KAMPAI.submitScore()
    if (versusOwnedRound && vs && typeof vs.finish === 'function') {
      if (vs.finish(scoreVal, { score: scoreVal, masteryPct: masteryPct })) return;
    }

    // Persistent local + cloud profile update
    if (roundMode !== 'practice') {
      profile.playsCount = (profile.playsCount || 0) + 1;
      profile.runs = profile.playsCount;
      if (res.won) profile.wins = (profile.wins || 0) + 1;
      profile.bossesDefeated = (profile.bossesDefeated || 0) + bossesVal;
      profile.totalBossKills = profile.bossesDefeated;
      profile.runnerStars = (profile.runnerStars || 0) + rStars;
      pendingStarDelta += rStars;
      hasUnsavedLocalDelta = true;
      if (res.topicStats && typeof res.topicStats === 'object') {
        profile.topicMastery = normalizeTopicMastery(profile.topicMastery);
        var solvedDelta = 0;
        Object.keys(res.topicStats).forEach(function (op) {
          var st = res.topicStats[op];
          if (!st || typeof st !== 'object') return;
          var c = Math.max(0, Math.round(Number(st.correct) || 0));
          var w = Math.max(0, Math.round(Number(st.wrong) || 0));
          var t = Math.max(c + w, Math.round(Number(st.total) || 0));
          var cur = profile.topicMastery[op] || { correct: 0, wrong: 0, total: 0 };
          profile.topicMastery[op] = {
            correct: cur.correct + c,
            wrong: cur.wrong + w,
            total: cur.total + t,
          };
          solvedDelta += c;
        });
        profile.totalSolved = (profile.totalSolved || 0) + solvedDelta;
      }
      if (!Array.isArray(profile.biomesCleared)) profile.biomesCleared = [];
      if (Array.isArray(res.biomesCleared)) {
        res.biomesCleared.forEach(function (bId) {
          var id = String(bId || '').trim();
          if (id && profile.biomesCleared.indexOf(id) === -1) profile.biomesCleared.push(id);
        });
      } else if (res.won && res.reason === 'all_bosses_cleared') {
        for (var bi = Math.max(0, Math.min(5, Number(uiState.selectedBiome) || 0)); bi <= 5; bi++) {
          var clearedBiomeId = getBiome(bi).id;
          if (clearedBiomeId && profile.biomesCleared.indexOf(clearedBiomeId) === -1) {
            profile.biomesCleared.push(clearedBiomeId);
          }
        }
      }
      if (SOLO_SUBMIT_MODES.indexOf(roundMode) !== -1 && scoreVal > (profile.bestScore || 0)) {
        profile.bestScore = scoreVal;
      }
      saveProfile(true);
    }
    refreshAllMenuUI();

    // EXACTLY ONE submitScore call in Solo modes only; ZERO in practice, local_2p, local_2p_rival, online, versus_local
    if (SOLO_SUBMIT_MODES.indexOf(roundMode) !== -1 && !versusOwnedRound && !submittedThisRound) {
      submittedThisRound = true;
      KAMPAI.submitScore(scoreVal, {
        mode: roundMode,
        stars: stars,
        bossesDefeated: bossesVal,
        masteryPct: masteryPct,
      });
    }

    var modeLabel = roundMode === 'practice'
      ? 'โหมดฝึกซ้อม (ไม่บันทึกคะแนน)'
      : (roundMode === 'local_2p' ? 'สรุปผล 2 ผู้เล่น'
        : (roundMode === 'local_2p_rival' ? 'สรุปผล Rival Ghost' : getModeObj(roundMode).name));
    if ($('go-badge')) $('go-badge').textContent = modeLabel;
    var rivalLabel = roundMode === 'local_2p_rival' ? getLocalRivalName() : p2Student.displayName;
    if ($('result-title')) {
      $('result-title').textContent = roundMode === 'local_2p'
        ? (scoreVal === p2ScoreVal ? 'เสมอกันสุดมันส์!' : (scoreVal > p2ScoreVal ? (p1Student.displayName + ' ชนะ!') : (p2Student.displayName + ' ชนะ!')))
        : (roundMode === 'local_2p_rival'
          ? (scoreVal === p2ScoreVal ? ('เสมอ ' + rivalLabel + '!') : (scoreVal > p2ScoreVal ? ('ชนะ ' + rivalLabel + '!') : (rivalLabel + ' ชนะ!')))
          : (res.won ? 'พิชิตภารกิจสำเร็จ!' : 'จบรอบการวิ่ง!'));
    }
    if ($('go-stars')) $('go-stars').textContent = '☆☆☆'.split('').map(function (_s, i) { return i < stars ? '★' : '☆'; }).join('');
    if ($('final-score')) {
      $('final-score').textContent = (roundMode === 'local_2p' || roundMode === 'local_2p_rival')
        ? (scoreVal.toLocaleString() + ' vs ' + p2ScoreVal.toLocaleString())
        : scoreVal.toLocaleString();
    }
    if ($('go-summary')) {
      $('go-summary').textContent = roundMode === 'practice'
        ? 'ฝึกฝนได้ดีมาก! พร้อมลงสนามจริงได้ทุกเมื่อ'
        : ('ความแม่นยำ ' + masteryPct + '% · โค่นบอส ' + bossesVal + ' ตัว');
    }
    if ($('go-bosses')) $('go-bosses').textContent = String(bossesVal);
    if ($('go-runner-stars')) $('go-runner-stars').textContent = '+' + rStars;
    if ($('go-mastery')) $('go-mastery').textContent = masteryPct + '%';

    UI.renderResultsReview(res);
    renderLeaderboard('score-list-gameover');
    $('gameover-screen').classList.remove('hidden');
  }

  window.finishForTest = function () {
    if (!gameActive) launchRound('adventure', null);
    finishGame({ won: false, reason: 'finish_test', score: lastHudSnap.score, p2Score: lastHudSnap.p2Score, topicStats: {}, mistakeLog: [] }, false);
  };

  window.restartGame = function () {
    stopRivalSync();
    if (vs && typeof vs.leave === 'function') vs.leave();
    var nextMode = versusOwnedRound ? (uiState.selectedMode || 'adventure') : roundMode;
    launchRound(nextMode, null);
  };

  window.backToStageMenu = function () {
    window.backToMenu();
    UI.showMenuScreen('stage');
    renderStageView();
  };

  window.backToMenu = function () {
    gameActive = false;
    pauseOpen = false;
    pauseOpenedFromMenu = false;
    stopRivalSync();
    INPUT.releaseAllHeld();
    window.KAMPAI_BRIDGE_IN.paused = true;
    window.KAMPAI_BRIDGE_IN.opponents = [];
    if (vs && typeof vs.leave === 'function') vs.leave();
    setGameplayHudVisible(false);
    ['gameover-screen', 'pause-modal', 'workshop-modal', 'p2-selector-modal'].forEach(function (id) {
      if ($(id)) $(id).classList.add('hidden');
    });
    document.body.classList.remove('show-rotate');
    $('blocker').classList.remove('hidden');
    UI.showMenuScreen('title', true);
    refreshAllMenuUI();
  };

  /* ── Global Keyboard Shortcuts (Esc / Menu Nav) ── */
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if ($('p2-selector-modal') && !$('p2-selector-modal').classList.contains('hidden')) {
      e.preventDefault();
      window.closeP2Selector();
      return;
    }
    if ($('workshop-modal') && !$('workshop-modal').classList.contains('hidden')) {
      e.preventDefault();
      window.closeWorkshopModal();
      return;
    }
    if ($('pause-modal') && !$('pause-modal').classList.contains('hidden')) {
      if ($('binding-status') && !$('binding-status').classList.contains('hidden')) return;
      e.preventDefault();
      window.closePauseOrReturn();
      return;
    }
    if (gameActive) {
      e.preventDefault();
      window.togglePause();
      return;
    }
    if ($('blocker') && !$('blocker').classList.contains('hidden')) {
      if (UI.goMenuBack()) e.preventDefault();
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (!gameActive) return;
    updateRotateOverlay();
    if (document.hidden && !pauseOpen && roundMode !== 'online') {
      window.togglePause(true);
    }
  });

  window.addEventListener('beforeunload', function () {
    stopRivalSync();
    if (parentPingIv) { clearInterval(parentPingIv); parentPingIv = null; }
    INPUT.destroy();
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
    if (KAMPAI.sound && typeof KAMPAI.sound.bgmStop === 'function') KAMPAI.sound.bgmStop();
    if (vs && typeof vs.leave === 'function') vs.leave();
  });

  /* ── Init ── */
  INPUT.init({
    isPlaying: function () { return gameActive; },
    isPaused: function () { return pauseOpen || portraitBlocked; },
    isLocal2P: function () { return roundMode === 'local_2p'; },
    isModalBlocking: function () {
      return ['pause-modal', 'workshop-modal', 'p2-selector-modal', 'gameover-screen'].some(function (id) {
        var el = $(id);
        return el && !el.classList.contains('hidden');
      });
    },
    onCaptureChange: function (active) {
      var st = $('binding-status');
      if (st) st.classList.toggle('hidden', !active);
    },
    onMenuNav: function (dir) {
      if (gameActive) return;
      if (dir === 'confirm' && document.activeElement && document.activeElement.click) {
        document.activeElement.click();
      }
    },
  });

  bootTips();
  syncSettingsUI();
  refreshAllMenuUI();
  UI.showMenuScreen('title', true);

  KAMPAI.onReady(function () {
    var cloud = KAMPAI.rpg && KAMPAI.rpg.state;
    if (cloud && cloud.save_state) applyCloudInit(cloud);
    refreshAllMenuUI();
    loadCharacterSprites();
  });
})();
