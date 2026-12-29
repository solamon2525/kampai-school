/* game.js — Math Survivors v7.0 (Vampire Survivors Edition: Royal-Gothic Arcade Screen Stack, 100vw XP Bar, 6+6 Slot Matrix, Non-Blocking Celebration Banner, 3-Column Tactical Pause, Refundable PowerUps, 2-Column DPS Ledger) */
(function () {
  'use strict';

  const CFG = window.GAME_CONFIG;
  const DATA = window.GAME_DATA;
  const GEN = window.MathGen;
  const CODEX = window.MathSurvivorsCodex;
  const VSUI = window.MathSurvivorsVsUI;

  KAMPAI.setSlug(CFG.SLUG);
  KAMPAI.sound.defaultBgm(CFG.BGM);
  KAMPAI.sound.mountToggles();

  const $ = function (id) { return document.getElementById(id); };
  const joyCanvas = $('joy-overlay');
  const joyCtx = joyCanvas ? joyCanvas.getContext('2d') : null;
  const mmCanvas = $('minimap-canvas');
  const mmCtx = mmCanvas ? mmCanvas.getContext('2d') : null;

  function readSfxFlag() { try { return localStorage.getItem('mr_sfx') !== '0'; } catch (_) { return true; } }
  function readBgmFlag() { try { return localStorage.getItem('mr_bgm') !== '0'; } catch (_) { return true; } }
  function prefersReducedMotion() {
    try {
      return typeof window.matchMedia === 'function' &&
        Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }
  function readStoredBool(key) {
    try {
      const v = localStorage.getItem(key);
      if (v === '1') return true;
      if (v === '0') return false;
    } catch (_) {}
    return null;
  }
  function writeStoredBool(key, val) {
    try { localStorage.setItem(key, val ? '1' : '0'); } catch (_) {}
  }

  function getBiomeLabel(mapId) {
    const found = (CFG.BIOMES || []).find(function (b) { return b.id === mapId; });
    return found ? (found.icon + ' ' + found.name) : mapId;
  }

  function getModeLabel(modeId) {
    const labels = {
      normal: '👤 เดี่ยว 1P',
      endless: '♾️ ไร้สิ้นสุด',
      boss_rush: '👑 บอสรัช',
      coop_team: '🤝 2P ช่วยกัน',
      coop_rival: '⚔️ 2P แข่งกัน'
    };
    return labels[modeId] || '👤 เดี่ยว 1P';
  }

  function getGradeLabel(g) {
    const found = (CFG.GRADE_FILTERS || []).find(function (x) { return x.id === g; });
    return found ? found.label : 'อัตโนมัติ';
  }

  // ── Persistent Profile State (v1 -> v2 Migration + Supabase Cloud Save via KAMPAI.rpg) ──
  const PROFILE_KEY_V1 = 'math_survivors_profile_v1';
  const PROFILE_KEY = 'math_survivors_profile_v2';
  const DMG_NUMS_KEY = 'math_survivors_dmg_nums';
  let cloudStateVersion = 1;
  let cloudSavePending = false;

  function defaultProfile() {
    const rm = prefersReducedMotion();
    const storedShake = readStoredBool('kampai_reduce_shake');
    const storedFlash = readStoredBool('kampai_reduce_flash');
    const storedDmg = readStoredBool(DMG_NUMS_KEY);
    return {
      schema_version: 2,
      bestScore: 0,
      bestWave: 1,
      runs: 0,
      wins: 0,
      totalSolved: 0,
      totalBossKills: 0,
      alchemistUnlocked: false,
      unlocks: [],
      shards: 0,
      talents: {},
      bestiary: {},
      relicsSeen: [],
      topicMastery: {},
      endlessBestSec: 0,
      bossRushClears: 0,
      gradeFilter: 'auto',
      topicFilter: 'all',
      reduceShake: storedShake !== null ? storedShake : rm,
      reduceFlash: storedFlash !== null ? storedFlash : rm,
      showDamageNumbers: storedDmg !== null ? storedDmg : true,
      bgmVol: 80,
      sfxVol: 100
    };
  }

  function normalizeProfile(raw) {
    const base = defaultProfile();
    if (!raw || typeof raw !== 'object') return base;
    const storedShake = readStoredBool('kampai_reduce_shake');
    const storedFlash = readStoredBool('kampai_reduce_flash');
    const storedDmg = readStoredBool(DMG_NUMS_KEY);
    return {
      schema_version: 2,
      bestScore: Number(raw.bestScore) || 0,
      bestWave: Number(raw.bestWave) || 1,
      runs: Number(raw.runs) || 0,
      wins: Number(raw.wins) || 0,
      totalSolved: Number(raw.totalSolved) || 0,
      totalBossKills: Number(raw.totalBossKills) || 0,
      alchemistUnlocked: !!raw.alchemistUnlocked,
      unlocks: Array.isArray(raw.unlocks) ? raw.unlocks.slice(0, 32) : [],
      shards: Math.max(0, Number(raw.shards) || 0),
      talents: raw.talents && typeof raw.talents === 'object' ? Object.assign({}, raw.talents) : {},
      bestiary: raw.bestiary && typeof raw.bestiary === 'object' ? Object.assign({}, raw.bestiary) : {},
      relicsSeen: Array.isArray(raw.relicsSeen) ? raw.relicsSeen.slice(0, 32) : [],
      topicMastery: raw.topicMastery && typeof raw.topicMastery === 'object' ? Object.assign({}, raw.topicMastery) : {},
      endlessBestSec: Math.max(0, Number(raw.endlessBestSec) || 0),
      bossRushClears: Math.max(0, Number(raw.bossRushClears) || 0),
      gradeFilter: typeof raw.gradeFilter === 'string' ? raw.gradeFilter : 'auto',
      topicFilter: typeof raw.topicFilter === 'string' ? raw.topicFilter : 'all',
      reduceShake: storedShake !== null ? storedShake : (typeof raw.reduceShake === 'boolean' ? raw.reduceShake : base.reduceShake),
      reduceFlash: storedFlash !== null ? storedFlash : (typeof raw.reduceFlash === 'boolean' ? raw.reduceFlash : base.reduceFlash),
      showDamageNumbers: storedDmg !== null ? storedDmg : (typeof raw.showDamageNumbers === 'boolean' ? raw.showDamageNumbers : true),
      bgmVol: typeof raw.bgmVol === 'number' ? raw.bgmVol : 80,
      sfxVol: typeof raw.sfxVol === 'number' ? raw.sfxVol : 100
    };
  }

  function loadProfile() {
    try {
      const v2 = localStorage.getItem(PROFILE_KEY);
      if (v2) return normalizeProfile(JSON.parse(v2));
      const v1 = localStorage.getItem(PROFILE_KEY_V1);
      if (v1) {
        const migrated = normalizeProfile(JSON.parse(v1));
        localStorage.setItem(PROFILE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    } catch (_) {}
    return defaultProfile();
  }

  function mergeProfiles(localP, cloudP) {
    const c = normalizeProfile(cloudP);
    const out = normalizeProfile(localP);
    out.bestScore = Math.max(out.bestScore, c.bestScore);
    out.bestWave = Math.max(out.bestWave, c.bestWave);
    out.runs = Math.max(out.runs, c.runs);
    out.wins = Math.max(out.wins, c.wins);
    out.totalSolved = Math.max(out.totalSolved, c.totalSolved);
    out.totalBossKills = Math.max(out.totalBossKills, c.totalBossKills);
    out.alchemistUnlocked = out.alchemistUnlocked || c.alchemistUnlocked;
    out.shards = Math.max(out.shards, c.shards);
    out.endlessBestSec = Math.max(out.endlessBestSec, c.endlessBestSec);
    out.bossRushClears = Math.max(out.bossRushClears, c.bossRushClears);
    c.unlocks.forEach(function (u) { if (out.unlocks.indexOf(u) === -1) out.unlocks.push(u); });
    c.relicsSeen.forEach(function (r) { if (out.relicsSeen.indexOf(r) === -1) out.relicsSeen.push(r); });
    Object.keys(c.talents).forEach(function (k) { out.talents[k] = Math.max(Number(out.talents[k]) || 0, Number(c.talents[k]) || 0); });
    Object.keys(c.bestiary).forEach(function (k) { out.bestiary[k] = Math.max(Number(out.bestiary[k]) || 0, Number(c.bestiary[k]) || 0); });
    return out;
  }

  function saveProfile(p, syncCloud) {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (_) {}
    if (syncCloud && KAMPAI && KAMPAI.rpg && typeof KAMPAI.rpg.save === 'function' && KAMPAI.isEmbed && !cloudSavePending) {
      cloudSavePending = true;
      const key = 'msv7_' + Date.now() + '_' + Math.floor(Math.random() * 100000);
      KAMPAI.rpg.save({
        schema_version: 2,
        bestScore: p.bestScore,
        bestWave: p.bestWave,
        runs: p.runs,
        wins: p.wins,
        totalSolved: p.totalSolved,
        totalBossKills: p.totalBossKills,
        alchemistUnlocked: p.alchemistUnlocked,
        unlocks: p.unlocks,
        shards: p.shards,
        talents: p.talents,
        bestiary: p.bestiary,
        relicsSeen: p.relicsSeen,
        endlessBestSec: p.endlessBestSec,
        bossRushClears: p.bossRushClears
      }, cloudStateVersion, key, []);
      setTimeout(function () { cloudSavePending = false; }, 1200);
    }
  }

  let profile = loadProfile();

  if (KAMPAI && KAMPAI.rpg && typeof KAMPAI.rpg.onSaved === 'function') {
    KAMPAI.rpg.onSaved(function (ok, payload) {
      cloudSavePending = false;
      if (payload && typeof payload.state_version === 'number') {
        cloudStateVersion = payload.state_version;
      }
      if (!ok && payload && payload.save_state) {
        profile = mergeProfiles(profile, payload.save_state);
        saveProfile(profile, false);
        renderMyStats();
      }
    });
  }

  let selectedPlayMode = 'normal';
  let selectedMap = 'arcane_temple';
  let selectedGrade = profile.gradeFilter || 'auto';
  let selectedTopic = profile.topicFilter || 'all';
  let p1Hero = 'mage';
  let p2Hero = 'knight';
  let activeSlot = 0;
  let seedMode = 'random';

  let gameActive = false;
  let roundMode = 'normal';
  let submittedThisRound = false;
  let pauseOpen = false;
  let toastTimer = null;
  let rivalSyncTimer = null;
  let lastReportedScore = -1;
  let lastReportedCorrect = -1;
  let lastCelebrationSeq = 0;
  let hasActiveGroundDrops = false;
  let lastSnapshot = {
    score: 0, p1Score: 0, p2Score: 0, twoPlayer: false, correct: 0, wrong: 0, level: 1,
    kills: 0, actIndex: 0, elapsed: 0, bestStreak: 0, bossKills: 0, evolutions: 0,
    hp: 129, maxHp: 129, barrier: 0, wrongPenaltyTier: 0,
    alchemistUnlockEligible: false, seed: 1337, weapons: [], weaponSlots: [], passiveSlots: [],
    liveStats: {}, relics: [], players: [], dpsByWeapon: [], topicStats: {}, missedLog: [],
    bestiaryDelta: {}, shardsEarned: 0, activeSkillDrops: []
  };

  // ── KAMPAI Bridge Input State (synced with KampaiGodot.createBridgeState v2) ──
  window.KAMPAI_GODOT_READY = false;
  const bridgeDefaults = {
    startSeq: 0,
    rerollSeq: 0, rerollPlayerIdx: 0,
    dashSeq: 0, dash2Seq: 0,
    seed: 1337,
    mode: 'normal',
    mapId: 'arcane_temple',
    gradeFilter: selectedGrade,
    topicFilter: selectedTopic,
    talents: profile.talents || {},
    heroId: 'mage',
    p1Hero: 'mage',
    p2Hero: 'knight',
    paused: false,
    sfxOn: readSfxFlag(),
    bgmOn: readBgmFlag(),
    sfxVol: profile.sfxVol / 100,
    bgmVol: profile.bgmVol / 100,
    reduceShake: !!profile.reduceShake,
    reduceFlash: !!profile.reduceFlash,
    showDamageNumbers: profile.showDamageNumbers !== false,
    opponents: [],
    joyDx: 0, joyDy: 0,
    joy2Dx: 0, joy2Dy: 0
  };
  window.KAMPAI_BRIDGE_IN = (window.KampaiGodot && typeof window.KampaiGodot.createBridgeState === 'function')
    ? window.KampaiGodot.createBridgeState(bridgeDefaults)
    : bridgeDefaults;
  window.KAMPAI_BRIDGE_IN.reduceShake = !!profile.reduceShake;
  window.KAMPAI_BRIDGE_IN.reduceFlash = !!profile.reduceFlash;
  window.KAMPAI_BRIDGE_IN.showDamageNumbers = profile.showDamageNumbers !== false;
  window.KAMPAI_BRIDGE_IN.sfxVol = profile.sfxVol / 100;
  window.KAMPAI_BRIDGE_IN.bgmVol = profile.bgmVol / 100;
  window.KAMPAI_BRIDGE_IN.opponents = [];

  if (window.KampaiJuice && KampaiJuice.settings && typeof KampaiJuice.settings.set === 'function') {
    KampaiJuice.settings.set({ reduceShake: !!profile.reduceShake, reduceFlash: !!profile.reduceFlash });
  }
  if ($('vol-bgm')) $('vol-bgm').value = String(profile.bgmVol);
  if ($('vol-sfx')) $('vol-sfx').value = String(profile.sfxVol);
  if ($('chk-reduce-shake')) $('chk-reduce-shake').checked = !!profile.reduceShake;
  if ($('chk-reduce-flash')) $('chk-reduce-flash').checked = !!profile.reduceFlash;
  if ($('chk-dmg-nums')) $('chk-dmg-nums').checked = profile.showDamageNumbers !== false;
  if ($('sel-grade')) $('sel-grade').value = selectedGrade;
  if ($('sel-topic')) $('sel-topic').value = selectedTopic;

  document.addEventListener('click', function (e) {
    if (e.target && (e.target.id === 'kbtn-sfx' || e.target.id === 'kbtn-bgm')) {
      setTimeout(function () {
        window.KAMPAI_BRIDGE_IN.sfxOn = readSfxFlag();
        window.KAMPAI_BRIDGE_IN.bgmOn = readBgmFlag();
      }, 20);
    }
  });

  // ── Arcade Screen Stack & Modal Navigation Hooks ──
  window.openMenuScreen = function (name) {
    if (VSUI) VSUI.showMenuScreen(name);
    updateLoadoutSummary();
  };
  window.setPauseTab = function (tab) {
    if (VSUI) VSUI.setPauseTab(tab);
  };
  window.openCodexModal = function () { if (CODEX) CODEX.openCodex(profile); };
  window.closeCodexModal = function () { if (CODEX) CODEX.closeCodex(); };
  window.switchCodexTab = function (tab) { if (CODEX) CODEX.switchCodexTab(tab, profile); };
  window.openTalentsModal = function () { if (CODEX) CODEX.openTalents(profile); };
  window.closeTalentsModal = function () { if (CODEX) CODEX.closeTalents(); };

  window.__selectTalent = function (talentId) {
    if (VSUI) VSUI.selectTalent(talentId, profile);
  };

  window.__buyTalent = function (talentId) {
    const def = (DATA.TALENTS || []).find(function (t) { return t.id === talentId; });
    if (!def || !CODEX) return;
    const cur = Number((profile.talents && profile.talents[talentId]) || 0);
    if (cur >= def.max) return;
    const cost = CODEX.getTalentCost(def, cur);
    if ((profile.shards || 0) < cost) {
      showToast('💎 ผลึกไม่พอ (ต้องใช้ ' + cost + ' Shards)', 'bad');
      return;
    }
    profile.shards -= cost;
    profile.talents = profile.talents || {};
    profile.talents[talentId] = cur + 1;
    saveProfile(profile, true);
    CODEX.renderTalents(profile);
    renderMyStats();
    showToast('✨ อัปเกรด ' + def.name + ' Lv.' + (cur + 1) + ' สำเร็จ!', 'good');
  };

  window.__refundAllTalents = function () {
    if (!VSUI) return;
    const refundAmt = VSUI.computeTotalTalentRefund(profile);
    if (refundAmt <= 0) {
      showToast('ℹ️ ยังไม่มีแต้ม PowerUp ที่อัปเกรดไว้', 'info');
      return;
    }
    profile.shards = (Number(profile.shards) || 0) + refundAmt;
    profile.talents = {};
    saveProfile(profile, true);
    VSUI.renderRefundablePowerUps(profile);
    renderMyStats();
    showToast('🔄 คืนแต้ม PowerUp ฟรี 100%! ได้รับคืน +' + refundAmt.toLocaleString() + ' 💎', 'good');
  };

  window.onCurriculumChange = function () {
    selectedGrade = $('sel-grade') ? $('sel-grade').value : 'auto';
    selectedTopic = $('sel-topic') ? $('sel-topic').value : 'all';
    profile.gradeFilter = selectedGrade;
    profile.topicFilter = selectedTopic;
    saveProfile(profile, false);
    updateLoadoutSummary();
  };

  // ── 7 Balanced Classes Logic ──
  function getHeroDef(id) {
    return DATA.HEROES.find(function (h) { return h.id === id; }) || DATA.HEROES[0];
  }

  function isHeroUnlocked(heroId) {
    if (heroId === 'mage' || heroId === 'knight' || heroId === 'ranger') return true;
    if (heroId === 'inventor') return (profile.totalSolved || 0) >= 15;
    if (heroId === 'alchemist') return !!profile.alchemistUnlocked;
    if (heroId === 'berserker') return (profile.totalBossKills || 0) >= 2;
    if (heroId === 'chronomancer') return (profile.wins || 0) >= 1;
    return false;
  }

  function getUnlockProgressText(h) {
    if (isHeroUnlocked(h.id)) return '✅ ปลดล็อกพร้อมใช้งาน';
    if (h.id === 'inventor') return '🔒 ตอบถูกสะสม ' + (profile.totalSolved || 0) + '/15 ข้อ (ลองฟรีได้ในฝึกซ้อม)';
    if (h.id === 'alchemist') return '🔒 ผ่านองก์ 1 โดย HP ≥ 50% (ลองฟรีได้ในฝึกซ้อม)';
    if (h.id === 'berserker') return '🔒 โค่นบอส ' + (profile.totalBossKills || 0) + '/2 ตัว (ลองฟรีได้ในฝึกซ้อม)';
    if (h.id === 'chronomancer') return '🔒 ชนะครบ 3 องก์ ' + (profile.wins || 0) + '/1 ครั้ง (ลองฟรีได้ในฝึกซ้อม)';
    return '🔒 ล็อก';
  }

  function countUnlockedHeroes() {
    return DATA.HEROES.filter(function (h) { return isHeroUnlocked(h.id); }).length;
  }

  function updateLoadoutSummary() {
    const h1 = getHeroDef(p1Hero);
    const h2 = getHeroDef(p2Hero);
    const is2P = selectedPlayMode === 'coop_team' || selectedPlayMode === 'coop_rival';
    if ($('lo-hero')) $('lo-hero').textContent = is2P ? (h1.icon + ' ' + h1.name + ' & ' + h2.icon + ' ' + h2.name) : (h1.icon + ' ' + h1.name);
    if ($('lo-map')) $('lo-map').textContent = getBiomeLabel(selectedMap);
    if ($('lo-mode')) $('lo-mode').textContent = getModeLabel(selectedPlayMode);
    if ($('lo-cur')) $('lo-cur').textContent = '🎓 ' + getGradeLabel(selectedGrade);
    if ($('stage-hero-summary')) $('stage-hero-summary').textContent = is2P ? (h1.icon + ' P1 + ' + h2.icon + ' P2') : (h1.icon + ' ' + h1.name);
    if ($('stage-p1-lbl')) $('stage-p1-lbl').textContent = h1.icon + ' ' + h1.name;
    if ($('stage-p2-lbl')) $('stage-p2-lbl').textContent = h2.icon + ' ' + h2.name;
    if ($('stage-2p-bar')) $('stage-2p-bar').classList.toggle('hidden', !is2P);
  }

  function renderHeroDetail(heroId) {
    const box = $('hero-detail-bar');
    if (!box) return;
    const h = getHeroDef(heroId);
    const unlocked = isHeroUnlocked(h.id);
    const stats = [
      { k: 'อึด VIT', v: h.vit, c: '#22c55e' },
      { k: 'เร็ว SPD', v: h.spd, c: '#38bdf8' },
      { k: 'แกร่ง ATK', v: h.atk, c: '#f97316' },
      { k: 'เวท MAG', v: h.mag, c: '#c084fc' },
      { k: 'รัว AGI', v: h.agi, c: '#facc15' }
    ];
    box.innerHTML =
      '<div class="hd-info">' +
        '<div class="hd-title">' + h.icon + ' ' + h.name + '</div>' +
        '<div class="hd-weapon">อาวุธประจำตัว: ' + h.weapon + '</div>' +
        '<div class="hd-trait">' + h.trait + '</div>' +
        '<div class="' + (unlocked ? 'hd-unlock-ok' : 'hd-lock') + '">' + getUnlockProgressText(h) + '</div>' +
      '</div>' +
      '<div class="hd-stats">' +
        stats.map(function (st) {
          return '<div class="st-col"><span>' + st.k + '</span><div class="st-track"><div class="st-fill" style="width:' + Math.min(100, st.v * 10) + '%;background:' + st.c + '"></div></div><span class="st-val-num">' + st.v + '</span></div>';
        }).join('') +
      '</div>';
  }

  const HERO_PORTRAITS = { mage: 'assets/portraits/hero_mage.png' };

  function renderHeroPicker() {
    const wrap = $('hero-picker');
    if (!wrap) return;
    const is2P = selectedPlayMode === 'coop_team' || selectedPlayMode === 'coop_rival';
    wrap.innerHTML = DATA.HEROES.map(function (h) {
      const ok = isHeroUnlocked(h.id);
      const isP1 = p1Hero === h.id;
      const isP2 = is2P && p2Hero === h.id;
      const cls = ['hero-card'];
      if (!ok) cls.push('locked');
      if (isP1 && isP2) cls.push('sel-both');
      else if (isP1) cls.push('sel-p1');
      else if (isP2) cls.push('sel-p2');
      let badges = '';
      if (isP1) badges += '<span class="hc-b-p1">P1</span>';
      if (isP2) badges += '<span class="hc-b-p2">P2</span>';
      if (!ok) badges += '<span class="hc-b-lock">🔒</span>';
      const icoHtml = HERO_PORTRAITS[h.id]
        ? '<img class="hc-portrait" src="' + HERO_PORTRAITS[h.id] + '" alt="' + h.name + '">'
        : h.icon;
      return '<button type="button" class="' + cls.join(' ') + '" data-hero="' + h.id + '" onclick="selectHero(\'' + h.id + '\')">' +
        '<div class="hc-ico">' + icoHtml + '</div>' +
        '<div class="hc-name">' + h.name + '</div>' +
        '<div class="hc-badges">' + badges + '</div>' +
      '</button>';
    }).join('');

    if ($('slot-p1-name')) $('slot-p1-name').textContent = getHeroDef(p1Hero).name;
    if ($('slot-p2-name')) $('slot-p2-name').textContent = getHeroDef(p2Hero).name;
    renderHeroDetail(activeSlot === 1 && is2P ? p2Hero : p1Hero);
    updateLoadoutSummary();
  }

  window.selectPlayMode = function (m) {
    const valid = ['normal', 'endless', 'boss_rush', 'coop_team', 'coop_rival'];
    selectedPlayMode = valid.indexOf(m) !== -1 ? m : 'normal';
    const is2P = selectedPlayMode === 'coop_team' || selectedPlayMode === 'coop_rival';
    const isComp = selectedPlayMode === 'coop_rival';
    if (!is2P) activeSlot = 0;
    document.querySelectorAll('.mode-tab').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-mode') === selectedPlayMode);
    });
    if ($('slot-switcher')) $('slot-switcher').classList.toggle('hidden', !is2P);
    if ($('sel-grade')) $('sel-grade').disabled = isComp;
    if ($('sel-topic')) $('sel-topic').disabled = isComp;
    const labelMap = {
      coop_team: '🤝 เริ่ม 2P ช่วยกัน',
      coop_rival: '⚔️ เริ่ม 2P แข่งกัน',
      endless: '♾️ เริ่มโหมดไร้สิ้นสุด',
      boss_rush: '👑 เริ่มบอสรัช 4 บอส',
      normal: '▶ เริ่มลุยด่วน (1 คลิก)'
    };
    const txt = labelMap[selectedPlayMode] || '▶ เริ่มลุยด่วน (1 คลิก)';
    if ($('btn-start-main')) $('btn-start-main').textContent = txt;
    if ($('btn-start-stage')) $('btn-start-stage').textContent = txt;
    window.setActiveSlot(activeSlot);
    renderHeroPicker();
  };

  window.setActiveSlot = function (slotIdx) {
    activeSlot = slotIdx === 1 ? 1 : 0;
    if ($('btn-slot-p1')) $('btn-slot-p1').classList.toggle('active', activeSlot === 0);
    if ($('btn-slot-p2')) $('btn-slot-p2').classList.toggle('active', activeSlot === 1);
    renderHeroDetail(activeSlot === 1 ? p2Hero : p1Hero);
  };

  window.selectMap = function (mapId) {
    selectedMap = mapId;
    document.querySelectorAll('#map-picker .sel-card').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-map') === mapId);
    });
    updateLoadoutSummary();
  };

  window.selectHero = function (heroId) {
    const is2P = selectedPlayMode === 'coop_team' || selectedPlayMode === 'coop_rival';
    if (is2P && activeSlot === 1) p2Hero = heroId;
    else p1Hero = heroId;
    renderHeroPicker();
    if (!isHeroUnlocked(heroId)) {
      showToast('💡 อาชีพนี้ยังไม่ปลดล็อก — กด "ฝึกซ้อม" เพื่อทดลองเล่นฟรีได้ทันที!', 'info');
    }
  };

  window.setSeedMode = function (mode) {
    seedMode = mode === 'daily' ? 'daily' : 'random';
    if ($('btn-seed-random')) $('btn-seed-random').classList.toggle('active', seedMode === 'random');
    if ($('btn-seed-daily')) $('btn-seed-daily').classList.toggle('active', seedMode === 'daily');
  };

  function syncSettingsUI() {
    if ($('vol-bgm')) $('vol-bgm').value = String(profile.bgmVol);
    if ($('vol-sfx')) $('vol-sfx').value = String(profile.sfxVol);
    if ($('vol-bgm-pct')) $('vol-bgm-pct').textContent = Math.round(profile.bgmVol) + '%';
    if ($('vol-sfx-pct')) $('vol-sfx-pct').textContent = Math.round(profile.sfxVol) + '%';
    if ($('chk-reduce-shake')) $('chk-reduce-shake').checked = !!profile.reduceShake;
    if ($('chk-reduce-flash')) $('chk-reduce-flash').checked = !!profile.reduceFlash;
    if ($('chk-dmg-nums')) $('chk-dmg-nums').checked = profile.showDamageNumbers !== false;
    window.KAMPAI_BRIDGE_IN.bgmVol = Math.max(0, Math.min(1, profile.bgmVol / 100));
    window.KAMPAI_BRIDGE_IN.sfxVol = Math.max(0, Math.min(1, profile.sfxVol / 100));
    window.KAMPAI_BRIDGE_IN.reduceShake = !!profile.reduceShake;
    window.KAMPAI_BRIDGE_IN.reduceFlash = !!profile.reduceFlash;
    window.KAMPAI_BRIDGE_IN.showDamageNumbers = profile.showDamageNumbers !== false;
  }

  window.onVolumeChange = function () {
    const bv = $('vol-bgm') ? Math.max(0, Math.min(100, Number($('vol-bgm').value) || 0)) : 80;
    const sv = $('vol-sfx') ? Math.max(0, Math.min(100, Number($('vol-sfx').value) || 0)) : 100;
    profile.bgmVol = bv; profile.sfxVol = sv;
    if ($('vol-bgm-pct')) $('vol-bgm-pct').textContent = Math.round(bv) + '%';
    if ($('vol-sfx-pct')) $('vol-sfx-pct').textContent = Math.round(sv) + '%';
    window.KAMPAI_BRIDGE_IN.bgmVol = bv / 100; window.KAMPAI_BRIDGE_IN.sfxVol = sv / 100;
    try { localStorage.setItem('mr_bgm_vol', String(bv / 100)); localStorage.setItem('mr_sfx_vol', String(sv / 100)); } catch (_) {}
    if (KAMPAI.sound && typeof KAMPAI.sound.setBgmVolume === 'function') KAMPAI.sound.setBgmVolume(bv / 100);
    if (KAMPAI.sound && typeof KAMPAI.sound.setSfxVolume === 'function') KAMPAI.sound.setSfxVolume(sv / 100);
    saveProfile(profile, false);
  };

  window.onSettingsChange = function () {
    const rs = $('chk-reduce-shake') ? !!$('chk-reduce-shake').checked : false;
    const rf = $('chk-reduce-flash') ? !!$('chk-reduce-flash').checked : false;
    const dn = $('chk-dmg-nums') ? !!$('chk-dmg-nums').checked : true;
    profile.reduceShake = rs;
    profile.reduceFlash = rf;
    profile.showDamageNumbers = dn;
    window.KAMPAI_BRIDGE_IN.reduceShake = rs;
    window.KAMPAI_BRIDGE_IN.reduceFlash = rf;
    window.KAMPAI_BRIDGE_IN.showDamageNumbers = dn;
    writeStoredBool('kampai_reduce_shake', rs);
    writeStoredBool('kampai_reduce_flash', rf);
    writeStoredBool(DMG_NUMS_KEY, dn);
    if (window.KampaiJuice && KampaiJuice.settings && typeof KampaiJuice.settings.set === 'function') {
      KampaiJuice.settings.set({ reduceShake: rs, reduceFlash: rf });
    }
    saveProfile(profile, false);
  };

  window.togglePause = function (forceState) {
    if (!gameActive) return;
    pauseOpen = typeof forceState === 'boolean' ? forceState : !pauseOpen;
    if (pauseOpen) syncSettingsUI();
    window.KAMPAI_BRIDGE_IN.paused = pauseOpen;
    if (pauseOpen) {
      if (VSUI) {
        VSUI.renderTacticalPause(lastSnapshot, getHeroDef(p1Hero), mmCanvas);
        VSUI.openModalFocus('pause-modal');
      } else if ($('pause-modal')) {
        $('pause-modal').classList.remove('hidden');
      }
    } else {
      if (VSUI) VSUI.closeModalFocus('pause-modal');
      else if ($('pause-modal')) $('pause-modal').classList.add('hidden');
      if (godotCanvas) godotCanvas.focus();
    }
  };

  window.triggerDash = function (playerIdx) {
    if (!gameActive || pauseOpen) return;
    if (playerIdx === 1) window.KAMPAI_BRIDGE_IN.dash2Seq += 1;
    else window.KAMPAI_BRIDGE_IN.dashSeq += 1;
  };

  window.__rerollGround = function (playerIdx) {
    if (!gameActive || pauseOpen || !hasActiveGroundDrops) return;
    window.KAMPAI_BRIDGE_IN.rerollPlayerIdx = playerIdx || 0;
    window.KAMPAI_BRIDGE_IN.rerollSeq += 1;
    if (godotCanvas) godotCanvas.focus();
  };

  function stopRivalSync() {
    if (rivalSyncTimer) {
      clearInterval(rivalSyncTimer);
      rivalSyncTimer = null;
    }
  }

  function syncVersusOpponents() {
    const strip = $('rival-strip');
    const isOnline = gameActive && roundMode === 'online';
    const list = (isOnline && vs && typeof vs.opponents === 'function') ? (vs.opponents() || []) : [];
    const safeList = Array.isArray(list) ? list : [];
    window.KAMPAI_BRIDGE_IN.opponents = safeList;
    if (!strip) return;
    if (!isOnline || !safeList.length) {
      strip.classList.add('hidden');
      strip.textContent = '';
      return;
    }
    strip.textContent = '';
    safeList.slice(0, 6).forEach(function (opp) {
      const chip = document.createElement('span');
      chip.className = 'rival-chip' + (opp && opp.me ? ' is-me' : '');
      const label = (opp && opp.name ? String(opp.name) : 'ผู้เล่น') + ': ' + Math.round(Number(opp && opp.score) || 0).toLocaleString();
      chip.textContent = label;
      strip.appendChild(chip);
    });
    strip.classList.remove('hidden');
  }

  function reportScoreToVersus(score, correct) {
    if (!vs || !gameActive) return;
    if (roundMode !== 'online' && roundMode !== 'versus_local') return;
    const s = Math.round(Number(score) || 0);
    const c = Math.max(0, Math.round(Number(correct) || 0));
    if (s === lastReportedScore && c === lastReportedCorrect) return;
    lastReportedScore = s;
    lastReportedCorrect = c;
    vs.report(s, { correct: c });
  }

  function setGameplayHudVisible(show, is2P) {
    if ($('vs-xp-edge')) $('vs-xp-edge').classList.toggle('hidden', !show);
    if ($('hud-bar')) $('hud-bar').classList.toggle('hidden', !show);
    if ($('minimap-box')) $('minimap-box').classList.toggle('hidden', !show);
    if ($('dash-btn')) $('dash-btn').classList.toggle('hidden', !show);
    if ($('dash-btn-p2')) $('dash-btn-p2').classList.toggle('hidden', !(show && is2P));
    const chip = $('player-chip');
    if (chip) {
      const hasStudent = !!KAMPAI.student;
      chip.classList.toggle('hidden', !(show && !is2P && hasStudent));
    }
  }

  window.backToMenu = function () {
    gameActive = false; pauseOpen = false; hasActiveGroundDrops = false;
    stopRivalSync();
    window.KAMPAI_BRIDGE_IN.paused = true;
    window.KAMPAI_BRIDGE_IN.opponents = [];
    if (vs && typeof vs.leave === 'function') vs.leave();
    if (VSUI) VSUI.hideCelebrationBanner();
    setGameplayHudVisible(false, false);
    ['gameover-screen', 'pause-modal', 'boss-bar', 'shrine-bar', 'math-banner', 'penalty-bar', 'fever-badge', 'buff-bar', 'skill-drop-strip', 'coop-hud', 'rival-strip', 'toast'].forEach(function (id) {
      if ($(id)) $(id).classList.add('hidden');
    });
    $('blocker').classList.remove('hidden');
    if (VSUI) VSUI.showMenuScreen('title', true);
    renderMyStats();
  };

  // ── UI Rendering ──
  function renderPlayer() {
    const s = KAMPAI.student, st = KAMPAI.stats;
    const chip = $('player-chip');
    if (!s || !chip) return;
    const av = s.photoUrl ? '<img src="' + s.photoUrl + '" alt="">' : '<div class="pc-init">' + (s.displayName || '?')[0] + '</div>';
    const best = st ? ' · <span class="pc-best">สถิติ ' + (st.personalBest || 0).toLocaleString() + '</span>' : '';
    chip.innerHTML = av + '<span>' + s.displayName + best + '</span>';
    const is2P = roundMode === 'coop_team' || roundMode === 'coop_rival';
    chip.classList.toggle('hidden', !(gameActive && !is2P));
  }

  function renderMyStats() {
    const st = KAMPAI.stats;
    const best = Math.max(st ? (st.personalBest || 0) : 0, profile.bestScore || 0);
    if ($('ms-best')) $('ms-best').innerText = best.toLocaleString();
    if ($('ms-plays')) $('ms-plays').innerText = String(Math.max(st ? (st.totalPlays || 0) : 0, profile.runs || 0));
    if ($('ms-solved')) $('ms-solved').innerText = (profile.totalSolved || 0).toLocaleString();
    if ($('ms-unlocks')) $('ms-unlocks').innerText = countUnlockedHeroes() + '/' + DATA.HEROES.length;
    if ($('ms-shards')) $('ms-shards').innerText = (profile.shards || 0).toLocaleString();
    if ($('my-stats')) $('my-stats').style.display = 'flex';
    renderHeroPicker();
  }

  function renderLeaderboard(listId) {
    const el = $(listId);
    if (!el) return;
    const rows = KAMPAI.leaderboard || [];
    if (!rows.length) { el.innerHTML = '<li class="lb-loading">ยังไม่มีผู้เล่น — เป็นคนแรกสิ!</li>'; return; }
    const medals = ['🥇', '🥈', '🥉'];
    el.innerHTML = rows.slice(0, 5).map(function (r) {
      const av = r.photoUrl ? '<img src="' + r.photoUrl + '" alt="" style="width:24px;height:24px;border-radius:50%;object-fit:cover">' : '';
      return '<li class="' + (r.isMe ? 'is-me' : '') + '"><span>' + (medals[r.rank - 1] || r.rank) + '</span>' + av +
        '<span>' + r.displayName + (r.isMe ? ' (คุณ)' : '') + ' · ' + (r.personalBest || 0).toLocaleString() + '</span></li>';
    }).join('');
  }

  function bootTips() {
    const list = $('tips-list');
    if (!list || list.children.length) return;
    DATA.TIPS.forEach(function (t) {
      const li = document.createElement('li');
      li.textContent = t;
      list.appendChild(li);
    });
  }

  KAMPAI.onReady(function () {
    const cloud = KAMPAI.rpg && KAMPAI.rpg.state;
    if (cloud && cloud.save_state) {
      if (typeof cloud.state_version === 'number') cloudStateVersion = cloud.state_version;
      profile = mergeProfiles(profile, cloud.save_state);
      saveProfile(profile, false);
    }
    renderPlayer();
    renderMyStats();
    renderLeaderboard('score-list');
  });
  bootTips();
  renderMyStats();
  if (VSUI) VSUI.showMenuScreen('title', true);

  function showToast(msg, tone) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = tone || 'info';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'hidden'; }, 2800);
  }

  function drawMinimap(mm) {
    if (!mmCtx || !mmCanvas || !mm || !mm.arena) return;
    const w = mmCanvas.width, h = mmCanvas.height;
    const scaleX = w / mm.arena, scaleY = h / mm.arena;
    mmCtx.clearRect(0, 0, w, h);
    mmCtx.fillStyle = 'rgba(10, 13, 26, 0.85)';
    mmCtx.fillRect(0, 0, w, h);

    if (Array.isArray(mm.orbs)) {
      mmCtx.fillStyle = '#facc15';
      mm.orbs.forEach(function (o) { mmCtx.beginPath(); mmCtx.arc(o.x * scaleX, o.y * scaleY, 3.0, 0, Math.PI * 2); mmCtx.fill(); });
    }
    if (Array.isArray(mm.skills)) {
      mmCtx.fillStyle = '#22c55e';
      mm.skills.forEach(function (s) { mmCtx.beginPath(); mmCtx.arc(s.x * scaleX, s.y * scaleY, 2.8, 0, Math.PI * 2); mmCtx.fill(); });
    }
    if (mm.shrine) {
      mmCtx.fillStyle = '#a855f7';
      mmCtx.fillRect(mm.shrine.x * scaleX - 3, mm.shrine.y * scaleY - 3, 6, 6);
    }
    if (mm.chest) { mmCtx.fillStyle = '#fef08a'; mmCtx.fillRect(mm.chest.x * scaleX - 3, mm.chest.y * scaleY - 3, 6, 6); }
    if (mm.boss) { mmCtx.fillStyle = '#e11d48'; mmCtx.beginPath(); mmCtx.arc(mm.boss.x * scaleX, mm.boss.y * scaleY, 4.2, 0, Math.PI * 2); mmCtx.fill(); }
    mmCtx.fillStyle = '#38bdf8';
    mmCtx.beginPath(); mmCtx.arc(mm.hx * scaleX, mm.hy * scaleY, 3.3, 0, Math.PI * 2); mmCtx.fill();
    if (mm.p2) {
      mmCtx.fillStyle = '#fb923c';
      mmCtx.beginPath(); mmCtx.arc(mm.p2.x * scaleX, mm.p2.y * scaleY, 3.3, 0, Math.PI * 2); mmCtx.fill();
    }
  }

  function updateMathCountdownDom(leftSec, maxSec) {
    const banner = $('math-banner');
    const fill = $('mb-timer-fill');
    const valEl = $('mb-timer-val');
    if (!banner || banner.classList.contains('hidden')) return;
    const maxV = Math.max(0.1, Number(maxSec) || 14);
    const leftV = Math.max(0, Number(leftSec) || 0);
    const ratio = Math.max(0, Math.min(1, leftV / maxV));
    const ceilSec = Math.ceil(leftV);
    const cls = ratio <= 0.25 ? 'danger' : (ratio <= 0.50 ? 'warn' : '');
    if (fill) {
      fill.style.width = Math.round(ratio * 100) + '%';
      fill.className = cls;
    }
    if (valEl) {
      valEl.textContent = '⏳ ' + ceilSec + 's';
      valEl.className = 'mb-timer-pill' + (cls ? (' ' + cls) : '');
    }
    banner.classList.toggle('urgent', ratio <= 0.25);
  }

  function updateHudDom(d) {
    lastSnapshot = {
      score: Number(d.score) || 0,
      p1Score: Number(d.p1Score) || 0,
      p2Score: Number(d.p2Score) || 0,
      twoPlayer: !!d.twoPlayer,
      correct: Number(d.correct) || 0,
      wrong: Number(d.wrong) || 0,
      level: Number(d.level) || 1,
      kills: Number(d.kills) || 0,
      elapsed: Number(d.elapsed) || 0,
      hp: Number(d.hp) || 0,
      maxHp: Number(d.maxHp) || CFG.MAX_HP,
      barrier: Number(d.barrier) || 0,
      wrongPenaltyTier: Number(d.wrongPenaltyTier) || 0,
      itemsCollected: Number(d.itemsCollected) || 0,
      masteryLv: Number(d.masteryLv) || 1,
      actIndex: Number(d.actIndex) || 0,
      bestStreak: Number(d.bestStreak) || 0,
      bossKills: Number(d.bossKills) || 0,
      evolutions: Number(d.evolutions) || 0,
      alchemistUnlockEligible: !!d.alchemistUnlockEligible,
      seed: Number(d.seed) || 1337,
      weapons: Array.isArray(d.weapons) ? d.weapons : [],
      weaponSlots: Array.isArray(d.weaponSlots) ? d.weaponSlots : [],
      passiveSlots: Array.isArray(d.passiveSlots) ? d.passiveSlots : [],
      liveStats: d.liveStats && typeof d.liveStats === 'object' ? d.liveStats : {},
      relics: Array.isArray(d.relics) ? d.relics : [],
      players: Array.isArray(d.players) ? d.players : [],
      dpsByWeapon: Array.isArray(d.dpsByWeapon) ? d.dpsByWeapon : [],
      topicStats: d.topicStats && typeof d.topicStats === 'object' ? d.topicStats : {},
      missedLog: Array.isArray(d.missedLog) ? d.missedLog : [],
      bestiaryDelta: d.bestiaryDelta && typeof d.bestiaryDelta === 'object' ? d.bestiaryDelta : {},
      shardsEarned: Number(d.shardsEarned) || 0,
      activeSkillDrops: Array.isArray(d.activeSkillDrops) ? d.activeSkillDrops : []
    };

    const isEndless = !!d.endless || roundMode === 'endless';
    const secVal = isEndless
      ? Math.max(0, Math.floor(Number(d.elapsed) || 0))
      : Math.max(0, Math.ceil(typeof d.remaining === 'number' ? d.remaining : CFG.RUN_DURATION_SEC));
    const mm = String(Math.floor(secVal / 60)).padStart(2, '0');
    const ss = String(secVal % 60).padStart(2, '0');
    if ($('timer-value')) $('timer-value').textContent = (isEndless ? '∞ ' : '') + mm + ':' + ss;
    if ($('kills-value')) $('kills-value').textContent = lastSnapshot.kills.toLocaleString();
    if ($('score-value')) $('score-value').textContent = lastSnapshot.score.toLocaleString();
    if ($('hp-text')) $('hp-text').textContent = lastSnapshot.hp + '/' + lastSnapshot.maxHp;
    const barEl = $('barrier-badge');
    if (barEl) {
      barEl.textContent = lastSnapshot.barrier > 0 ? (' +🛡️' + lastSnapshot.barrier) : '';
      barEl.classList.toggle('hidden', lastSnapshot.barrier <= 0);
    }
    if ($('act-label') && d.actName) $('act-label').textContent = String(d.actName);

    // 100vw Edge XP Bar & 6+6 Dual-Row Bevel Slot Matrix
    if (VSUI) {
      VSUI.renderEdgeXpBar(d.xp, d.xpNeed, lastSnapshot.level);
      VSUI.renderSlotMatrix(lastSnapshot);
    }

    // Non-Blocking Sunburst Celebration Banner Watcher
    const cSeq = Number(d.celebrationSeq) || 0;
    if (gameActive && cSeq > lastCelebrationSeq && d.lastCelebration && d.lastCelebration.title) {
      lastCelebrationSeq = cSeq;
      if (VSUI) VSUI.triggerCelebrationBanner(d.lastCelebration, !!profile.reduceFlash);
    }

    // Math question countdown timer sync
    if (Number(d.mathTimeMax) > 0) {
      updateMathCountdownDom(d.mathTimeLeft, d.mathTimeMax);
    }

    // Wrong-Answer Penalty Bar
    const penBar = $('penalty-bar');
    if (penBar) {
      const tier = Number(d.wrongPenaltyTier) || 0;
      const locked = !!d.lootLocked;
      const penChips = [];
      if (tier > 0) {
        penChips.push('<span class="pen-chip pen-fortify">💢 มอนอึด Lv.' + tier + ' (+' + (Number(d.wrongPenaltyHpPct) || tier * 20) + '% HP · เกราะ ' + (Number(d.wrongPenaltyArmorPct) || tier * 7) + '%)</span>');
      }
      if (locked) {
        penChips.push('<span class="pen-chip pen-nodrop">🚫 มอนงดดรอปของ — ตอบถูก 1 ข้อเพื่อปลด!</span>');
      }
      penBar.innerHTML = penChips.join('');
      penBar.classList.toggle('hidden', !gameActive || !penChips.length);
    }

    // 2P HUD strip
    const coopHud = $('coop-hud');
    if (coopHud) {
      const show2P = gameActive && lastSnapshot.twoPlayer && lastSnapshot.players.length >= 2;
      coopHud.classList.toggle('hidden', !show2P);
      if ($('hp-pill')) $('hp-pill').classList.toggle('hidden', show2P);
      if (show2P) {
        const p1 = lastSnapshot.players[0], p2 = lastSnapshot.players[1];
        const p1Pill = $('p1-hud-pill'), p2Pill = $('p2-hud-pill');
        if ($('p1-hud-hp')) $('p1-hud-hp').textContent = p1.downed ? '🆘 ล้ม! เดินมาชุบ' : (p1.respawnSec > 0 ? '⏳ ' + p1.respawnSec.toFixed(1) + 'วิ' : p1.icon + ' ❤️ ' + p1.hp + '/' + p1.maxHp);
        if ($('p2-hud-hp')) $('p2-hud-hp').textContent = p2.downed ? '🆘 ล้ม! เดินมาชุบ' : (p2.respawnSec > 0 ? '⏳ ' + p2.respawnSec.toFixed(1) + 'วิ' : p2.icon + ' ❤️ ' + p2.hp + '/' + p2.maxHp);
        if (p1Pill) p1Pill.classList.toggle('downed', !!p1.downed);
        if (p2Pill) p2Pill.classList.toggle('downed', !!p2.downed);

        const rBar = $('rival-bar');
        const isRival = roundMode === 'coop_rival';
        if (rBar) {
          rBar.classList.toggle('hidden', !isRival);
          if (isRival) {
            const s1 = lastSnapshot.p1Score, s2 = lastSnapshot.p2Score;
            if ($('rival-s1')) $('rival-s1').textContent = '🔵 ' + s1.toLocaleString();
            if ($('rival-s2')) $('rival-s2').textContent = s2.toLocaleString() + ' 🟠';
            const tot = Math.max(1, s1 + s2);
            const pct1 = s1 === s2 ? 50 : Math.max(10, Math.min(90, Math.round((s1 / tot) * 100)));
            if ($('rival-fill-p1')) $('rival-fill-p1').style.width = pct1 + '%';
          }
        }
        const d2 = typeof p2.dashRatio === 'number' ? p2.dashRatio : 1;
        if ($('dash-fill-p2')) $('dash-fill-p2').style.width = Math.round(d2 * 100) + '%';
        if ($('dash-btn-p2')) $('dash-btn-p2').classList.toggle('ready', d2 >= 0.99);
      }
    }

    // Boss HP Bar
    const bBar = $('boss-bar');
    if (bBar) {
      if (gameActive && d.boss && d.boss.name) {
        bBar.classList.remove('hidden');
        const p2Tag = Number(d.boss.phase) >= 2 ? ' [P2]' : '';
        const charges = Math.max(0, Number(d.boss.shieldCharges) || 0);
        const shieldIcons = charges > 0 ? (' ' + '🛡️'.repeat(charges) + ' เกราะสมการ!') : '';
        const barrierTxt = Number(d.boss.barrier) > 0 ? (' +🛡️' + d.boss.barrier) : '';
        const vulnTxt = Number(d.boss.vulnerableSec) > 0.1 ? (' 💥 อ่อนแอ +25% (' + Math.ceil(d.boss.vulnerableSec) + 'วิ)') : '';
        if ($('boss-name')) $('boss-name').textContent = d.boss.name + p2Tag + ' (' + d.boss.hp + '/' + d.boss.maxHp + barrierTxt + ')' + shieldIcons + vulnTxt;
        if ($('boss-track')) {
          $('boss-track').classList.toggle('shielded', !!d.boss.shield);
          $('boss-track').classList.toggle('vulnerable', !d.boss.shield && Number(d.boss.vulnerableSec) > 0.1);
        }
        if ($('boss-fill')) $('boss-fill').style.width = Math.max(0, Math.min(100, Math.round((d.boss.hp / Math.max(1, d.boss.maxHp)) * 100))) + '%';
      } else {
        bBar.classList.add('hidden');
      }
    }

    // Arena Shrine Bar
    const sBar = $('shrine-bar');
    if (sBar) {
      if (gameActive && d.shrine && d.shrine.name) {
        const pct = Math.round((Number(d.shrine.progress) || 0) * 100);
        sBar.textContent = (d.shrine.icon || '🏛️') + ' ' + d.shrine.name + (pct > 0 ? (' ' + pct + '%') : ' · เดินเข้าหา!');
        sBar.classList.remove('hidden');
      } else {
        sBar.classList.add('hidden');
      }
    }

    // Non-Blocking Ground Skill Drop Strip + Reroll Button
    const sdStrip = $('skill-drop-strip');
    const activeDrops = lastSnapshot.activeSkillDrops || [];
    hasActiveGroundDrops = gameActive && activeDrops.length > 0;
    if (sdStrip) {
      if (hasActiveGroundDrops) {
        const firstGrp = activeDrops[0];
        const rr = Number(firstGrp.rerollsLeft) || 0;
        const rrBtn = rr > 0
          ? '<button type="button" class="sd-reroll-btn" onclick="window.__rerollGround(' + (Number(firstGrp.playerIdx) || 0) + ')">🎲 รีสกิล (' + rr + ') [R]</button>'
          : '';
        sdStrip.innerHTML = '<span class="sd-label">✨ เดินชนเลือก 1/3 สกิลบนพื้น</span>' + rrBtn;
        sdStrip.classList.remove('hidden');
      } else {
        sdStrip.classList.add('hidden');
      }
    }

    if ($('fever-badge')) $('fever-badge').classList.toggle('hidden', !gameActive || !(Number(d.feverSec) > 0.1));

    const buffBar = $('buff-bar');
    if (buffBar) {
      const chips = [];
      if (d.opBuff && Number(d.opBuffSec) > 0.1) chips.push('<span class="buff-chip buff-op">' + d.opBuff + ' ' + Math.ceil(Number(d.opBuffSec)) + 'วิ</span>');
      if (Number(d.furySec) > 0.1) chips.push('<span class="buff-chip buff-fury">⚡ FURY ' + Math.ceil(Number(d.furySec)) + 'วิ</span>');
      if (Number(d.aegisSec) > 0.1) chips.push('<span class="buff-chip buff-aegis">🛡️ AEGIS ' + Math.ceil(Number(d.aegisSec)) + 'วิ</span>');
      buffBar.innerHTML = chips.join('');
      buffBar.classList.toggle('hidden', !chips.length || !gameActive);
    }

    const dashRatio = typeof d.dashRatio === 'number' ? d.dashRatio : 1;
    if ($('dash-fill')) $('dash-fill').style.width = Math.round(dashRatio * 100) + '%';
    if ($('dash-btn')) $('dash-btn').classList.toggle('ready', dashRatio >= 0.99);

    if (d.minimap) drawMinimap(d.minimap);
  }

  window.KAMPAI_BRIDGE_OUT = {
    onHud: function (d) {
      updateHudDom(d);
      reportScoreToVersus(lastSnapshot.score, lastSnapshot.correct);
      syncVersusOpponents();
    },
    onScoreReport: function (d) {
      if (d && typeof d === 'object') {
        const s = d.score != null ? (Number(d.score) || 0) : lastSnapshot.score;
        const c = d.correct != null ? (Number(d.correct) || 0) : lastSnapshot.correct;
        lastSnapshot.score = s;
        lastSnapshot.correct = c;
        if (d.wrong != null) lastSnapshot.wrong = Number(d.wrong) || 0;
        reportScoreToVersus(s, c);
      }
      syncVersusOpponents();
    },
    onQuestion: function (q) {
      const banner = $('math-banner');
      if (!banner) return;
      if (!q || !q.prompt) {
        banner.classList.add('hidden');
        banner.classList.remove('urgent');
        return;
      }
      if ($('mb-grade')) $('mb-grade').textContent = q.grade || 'ป.4';
      if ($('mb-q')) $('mb-q').textContent = q.prompt;
      if ($('mb-hint')) $('mb-hint').textContent = q.synergyName ? q.synergyName : 'ชนลูกแก้วคำตอบ!';
      banner.classList.remove('hidden');
      updateMathCountdownDom(q.timeLeft != null ? q.timeLeft : 14, q.timeMax != null ? q.timeMax : 14);
    },
    onToast: function (d) {
      showToast(d.message || '', d.tone || 'info');
      KAMPAI.sound.fxFlash(d.tone === 'good');
      if (d.speakWord) KAMPAI.sound.speak(String(d.speakWord), 'th-TH', true);
    },
    onRoundEnd: function (d) {
      updateHudDom(d);
      finishGame(!!d.won, false, d.cause || '');
    }
  };

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if ($('codex-modal') && !$('codex-modal').classList.contains('hidden')) {
        e.preventDefault();
        window.closeCodexModal();
        return;
      }
      if ($('talents-modal') && !$('talents-modal').classList.contains('hidden')) {
        e.preventDefault();
        window.closeTalentsModal();
        return;
      }
      if (gameActive) {
        e.preventDefault();
        window.togglePause();
        return;
      }
      if ($('blocker') && !$('blocker').classList.contains('hidden') && VSUI && VSUI.goMenuBack()) {
        e.preventDefault();
        return;
      }
    }
    if ((e.key === 'r' || e.key === 'R') && gameActive && !pauseOpen && hasActiveGroundDrops) {
      e.preventDefault();
      window.__rerollGround(0);
    }
  });

  // ── Multi-Touch Dual Analog Joystick ──
  const joys = [
    { active: false, pointerId: null, originX: 0, originY: 0, dx: 0, dy: 0, color: 'rgba(56, 189, 248, 0.78)' },
    { active: false, pointerId: null, originX: 0, originY: 0, dx: 0, dy: 0, color: 'rgba(251, 146, 60, 0.78)' }
  ];
  function resizeJoyCanvas() { if (joyCanvas) { joyCanvas.width = window.innerWidth; joyCanvas.height = window.innerHeight; } }
  resizeJoyCanvas();
  window.addEventListener('resize', resizeJoyCanvas);

  function drawJoyOverlay() {
    if (!joyCtx || !joyCanvas) return;
    joyCtx.clearRect(0, 0, joyCanvas.width, joyCanvas.height);
    if (!gameActive || pauseOpen) return;
    joys.forEach(function (j) {
      if (!j.active) return;
      joyCtx.strokeStyle = 'rgba(255,255,255,0.45)';
      joyCtx.lineWidth = 2;
      joyCtx.beginPath();
      joyCtx.arc(j.originX, j.originY, 42, 0, Math.PI * 2);
      joyCtx.stroke();
      joyCtx.fillStyle = j.color;
      joyCtx.beginPath();
      joyCtx.arc(j.originX + j.dx * 32, j.originY + j.dy * 32, 16, 0, Math.PI * 2);
      joyCtx.fill();
    });
  }
  function resetJoysticks() {
    joys.forEach(function (j) { j.active = false; j.pointerId = null; j.dx = 0; j.dy = 0; });
    window.KAMPAI_BRIDGE_IN.joyDx = 0; window.KAMPAI_BRIDGE_IN.joyDy = 0;
    window.KAMPAI_BRIDGE_IN.joy2Dx = 0; window.KAMPAI_BRIDGE_IN.joy2Dy = 0;
    drawJoyOverlay();
  }

  const godotCanvas = $('godot-canvas');
  if (godotCanvas) {
    godotCanvas.addEventListener('pointerdown', function (e) {
      if (!gameActive || pauseOpen) return;
      const is2P = roundMode === 'coop_team' || roundMode === 'coop_rival';
      const idx = (is2P && e.clientX >= window.innerWidth * 0.5) ? 1 : 0;
      const j = joys[idx];
      j.active = true; j.pointerId = e.pointerId; j.originX = e.clientX; j.originY = e.clientY; j.dx = 0; j.dy = 0;
      drawJoyOverlay();
    });
  }
  window.addEventListener('pointermove', function (e) {
    joys.forEach(function (j, idx) {
      if (!j.active || e.pointerId !== j.pointerId) return;
      const vx = e.clientX - j.originX, vy = e.clientY - j.originY;
      const len = Math.hypot(vx, vy);
      if (len > 8) { const mag = Math.min(1, len / 46); j.dx = (vx / len) * mag; j.dy = (vy / len) * mag; }
      else { j.dx = 0; j.dy = 0; }
      if (idx === 0) { window.KAMPAI_BRIDGE_IN.joyDx = j.dx; window.KAMPAI_BRIDGE_IN.joyDy = j.dy; }
      else { window.KAMPAI_BRIDGE_IN.joy2Dx = j.dx; window.KAMPAI_BRIDGE_IN.joy2Dy = j.dy; }
      drawJoyOverlay();
    });
  });
  function releaseJoy(e) {
    if (e.type === 'blur') { resetJoysticks(); return; }
    joys.forEach(function (j, idx) {
      if (j.active && e.pointerId === j.pointerId) {
        j.active = false; j.pointerId = null; j.dx = 0; j.dy = 0;
        if (idx === 0) { window.KAMPAI_BRIDGE_IN.joyDx = 0; window.KAMPAI_BRIDGE_IN.joyDy = 0; }
        else { window.KAMPAI_BRIDGE_IN.joy2Dx = 0; window.KAMPAI_BRIDGE_IN.joy2Dy = 0; }
        drawJoyOverlay();
      }
    });
  }
  window.addEventListener('pointerup', releaseJoy);
  window.addEventListener('pointercancel', releaseJoy);
  window.addEventListener('blur', releaseJoy);

  document.addEventListener('visibilitychange', function () {
    if (gameActive && document.hidden && !pauseOpen) {
      window.togglePause(true);
    }
  });
  window.addEventListener('beforeunload', function () {
    stopRivalSync();
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
    if (KAMPAI.sound && typeof KAMPAI.sound.bgmStop === 'function') KAMPAI.sound.bgmStop();
    if (vs && typeof vs.leave === 'function') vs.leave();
  });

  // ── Lazy Boot Shared Godot 4.4.1 Engine ──
  function bootGodotEngine(onReady) {
    return window.KampaiGodot.boot({
      canvas: godotCanvas,
      mainPack: 'godot/math_survivors.pck',
      loadingEl: $('godot-loading'),
      progressEl: $('godot-progress'),
      autoPause: false,
      onReady: onReady,
      onError: function (err) {
        showToast('⚠️ โหลด Godot Web ไม่สำเร็จ: ' + (err && err.message ? err.message : err), 'bad');
      }
    });
  }

  // ── KampaiVersus ──
  const vs = window.KampaiVersus ? KampaiVersus.create({
    duration: CFG.ONLINE_DURATION,
    title: CFG.TITLE_TH,
    rankBy: 'score',
    onPlay: function (opts) {
      const m = (opts && opts.mode === 'local') ? 'versus_local' : 'online';
      window.startGame(m, opts && opts.rng ? opts.rng : null);
    },
    onEnd: function () { finishGame(false, true, 'หมดเวลาแข่งขัน!'); },
    onOpponent: function () { syncVersusOpponents(); }
  }) : null;
  window.openVersus = function () { if (vs) vs.openMenu(); };

  function getDailyUtcSeed() {
    const d = new Date();
    return GEN.hashSeed(d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), CFG.SLUG);
  }
  function calcStars(s) {
    const t = CFG.STAR_THRESHOLDS || [900, 2400, 4500];
    return s >= t[2] ? 3 : s >= t[1] ? 2 : s >= t[0] ? 1 : 0;
  }
  function evaluateAchievements(won) {
    const newly = [];
    function grant(id, cond) {
      if (cond && profile.unlocks.indexOf(id) === -1) {
        profile.unlocks.push(id);
        const found = DATA.ACHIEVEMENTS.find(function (a) { return a.id === id; });
        if (found) newly.push(found.title);
      }
    }
    grant('first_math', lastSnapshot.correct >= 3);
    grant('streak_5', lastSnapshot.bestStreak >= 5);
    grant('boss_slayer', lastSnapshot.bossKills >= 1);
    grant('survivor_win', won && roundMode === 'normal');
    grant('boss_rush_clear', won && roundMode === 'boss_rush');
    grant('endless_5m', roundMode === 'endless' && lastSnapshot.elapsed >= 300);
    return newly;
  }

  window.startSelectedMode = function () { window.startGame(selectedPlayMode); };

  window.startGame = function (modeOpt, rngOpt) {
    const allowed = ['normal', 'endless', 'boss_rush', 'practice', 'online', 'versus_local', 'coop_team', 'coop_rival'];
    roundMode = allowed.indexOf(modeOpt) !== -1 ? modeOpt : 'normal';
    const is2P = roundMode === 'coop_team' || roundMode === 'coop_rival';
    const isComp = roundMode === 'online' || roundMode === 'versus_local' || roundMode === 'coop_rival';
    const effP1 = (roundMode === 'practice' || isHeroUnlocked(p1Hero)) ? p1Hero : 'mage';
    const effP2 = (roundMode === 'practice' || isHeroUnlocked(p2Hero)) ? p2Hero : 'knight';

    submittedThisRound = false;
    pauseOpen = false;
    hasActiveGroundDrops = false;
    lastCelebrationSeq = 0;
    gameActive = true;
    lastReportedScore = -1;
    lastReportedCorrect = -1;
    stopRivalSync();
    if (VSUI) {
      VSUI.resetSlotMatrixCache();
      VSUI.hideCelebrationBanner();
    }
    window.KAMPAI_BRIDGE_IN.opponents = [];
    if ($('rival-strip')) $('rival-strip').classList.add('hidden');

    let seedVal = 1337;
    if (typeof rngOpt === 'function') seedVal = Math.max(1, Math.floor(rngOpt() * 2147483647));
    else if (seedMode === 'daily') seedVal = getDailyUtcSeed();
    else seedVal = Math.max(1, Math.floor(Math.random() * 2147483647));

    KAMPAI.beginRound();
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
    if (roundMode === 'online') {
      syncVersusOpponents();
      rivalSyncTimer = setInterval(syncVersusOpponents, 500);
    }
    ['blocker', 'gameover-screen', 'pause-modal', 'codex-modal', 'talents-modal', 'boss-bar', 'shrine-bar', 'math-banner', 'penalty-bar', 'fever-badge', 'skill-drop-strip', 'toast'].forEach(function (id) {
      if ($(id)) $(id).classList.add('hidden');
    });
    setGameplayHudVisible(true, is2P);
    $('dash-btn').classList.toggle('two-p', is2P);
    if ($('dash-label-p1')) $('dash-label-p1').textContent = is2P ? '⚡ P1 พุ่ง' : '⚡ พุ่ง';

    const h1 = getHeroDef(effP1), h2 = getHeroDef(effP2);
    const hpBonus = isComp ? 0 : (Number((profile.talents && profile.talents.max_hp) || 0) * 12);
    const hp1 = Math.round(85 + h1.vit * 11 + hpBonus), hp2 = Math.round(85 + h2.vit * 11 + hpBonus);
    const initPlayers = [{ idx: 0, heroId: effP1, icon: h1.icon, hp: hp1, maxHp: hp1, score: 0, downed: false, respawnSec: 0, dashRatio: 1 }];
    if (is2P) initPlayers.push({ idx: 1, heroId: effP2, icon: h2.icon, hp: hp2, maxHp: hp2, score: 0, downed: false, respawnSec: 0, dashRatio: 1 });

    updateHudDom({
      score: 0, p1Score: 0, p2Score: 0, twoPlayer: is2P, endless: roundMode === 'endless',
      remaining: roundMode === 'coop_rival' ? 120 : (roundMode === 'boss_rush' ? CFG.BOSS_RUSH_DURATION_SEC : CFG.RUN_DURATION_SEC),
      actName: getBiomeLabel(selectedMap) + ' · ' + CFG.ACTS[0].name, hp: hp1, maxHp: hp1, level: 1, xp: 0, xpNeed: is2P ? 140 : 110,
      weaponSlots: [{ id: 'sig:' + effP1, icon: h1.icon, name: h1.weapon, lv: 1, maxLv: 6, evolved: false, isSignature: true }],
      passiveSlots: [],
      weapons: [{ icon: h1.icon, name: h1.weapon, lv: 'M1', mastery: true }],
      relics: [], seed: seedVal, dashRatio: 1, players: initPlayers
    });

    bootGodotEngine(function () {
      if (!gameActive) return;
      syncSettingsUI();
      window.KAMPAI_BRIDGE_IN.seed = seedVal;
      window.KAMPAI_BRIDGE_IN.mode = roundMode === 'versus_local' ? 'online' : roundMode;
      window.KAMPAI_BRIDGE_IN.mapId = selectedMap;
      window.KAMPAI_BRIDGE_IN.gradeFilter = isComp ? 'auto' : selectedGrade;
      window.KAMPAI_BRIDGE_IN.topicFilter = isComp ? 'all' : selectedTopic;
      window.KAMPAI_BRIDGE_IN.talents = isComp ? {} : Object.assign({}, profile.talents || {});
      window.KAMPAI_BRIDGE_IN.heroId = effP1;
      window.KAMPAI_BRIDGE_IN.p1Hero = effP1;
      window.KAMPAI_BRIDGE_IN.p2Hero = effP2;
      window.KAMPAI_BRIDGE_IN.paused = false;
      window.KAMPAI_BRIDGE_IN.sfxOn = readSfxFlag();
      window.KAMPAI_BRIDGE_IN.bgmOn = readBgmFlag();
      window.KAMPAI_BRIDGE_IN.startSeq += 1;
      if (godotCanvas) godotCanvas.focus();
    }).catch(function () {});
  };

  function finishGame(won, fromVersus, causeText) {
    if (!gameActive && !fromVersus) return;
    gameActive = false; pauseOpen = false; hasActiveGroundDrops = false;
    stopRivalSync();
    window.KAMPAI_BRIDGE_IN.paused = true;
    window.KAMPAI_BRIDGE_IN.opponents = [];
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
    if (VSUI) VSUI.hideCelebrationBanner();
    setGameplayHudVisible(false, false);
    ['pause-modal', 'boss-bar', 'shrine-bar', 'math-banner', 'penalty-bar', 'fever-badge', 'buff-bar', 'skill-drop-strip', 'coop-hud', 'rival-strip', 'toast'].forEach(function (id) {
      if ($(id)) $(id).classList.add('hidden');
    });
    resetJoysticks();

    if (fromVersus) return;
    if (vs && (roundMode === 'online' || roundMode === 'versus_local') && vs.finish(lastSnapshot.score, { correct: lastSnapshot.correct })) return;

    const prevUnlocked = countUnlockedHeroes();
    profile.runs += 1;
    profile.totalSolved = (profile.totalSolved || 0) + lastSnapshot.correct;
    profile.totalBossKills = (profile.totalBossKills || 0) + lastSnapshot.bossKills;
    if (won && roundMode !== 'practice') profile.wins = (profile.wins || 0) + 1;
    if (won && roundMode === 'boss_rush') profile.bossRushClears = (profile.bossRushClears || 0) + 1;
    if (roundMode === 'endless' && lastSnapshot.elapsed > (profile.endlessBestSec || 0)) {
      profile.endlessBestSec = Math.round(lastSnapshot.elapsed);
    }
    if (lastSnapshot.alchemistUnlockEligible) profile.alchemistUnlocked = true;
    if ((roundMode === 'normal' || roundMode === 'endless' || roundMode === 'boss_rush') && lastSnapshot.score > profile.bestScore) {
      profile.bestScore = lastSnapshot.score;
    }
    if (lastSnapshot.actIndex + 1 > profile.bestWave) profile.bestWave = lastSnapshot.actIndex + 1;

    const gainedShards = roundMode === 'practice' ? Math.min(10, lastSnapshot.shardsEarned || 0) : (lastSnapshot.shardsEarned || 0);
    profile.shards = (profile.shards || 0) + gainedShards;
    profile.bestiary = profile.bestiary || {};
    Object.keys(lastSnapshot.bestiaryDelta || {}).forEach(function (mid) {
      profile.bestiary[mid] = (Number(profile.bestiary[mid]) || 0) + (Number(lastSnapshot.bestiaryDelta[mid]) || 0);
    });
    profile.relicsSeen = Array.isArray(profile.relicsSeen) ? profile.relicsSeen : [];
    (lastSnapshot.relics || []).forEach(function (r) {
      if (r && r.id && profile.relicsSeen.indexOf(r.id) === -1) profile.relicsSeen.push(r.id);
    });

    const newUnlocks = evaluateAchievements(won);
    const newlyUnlockedClasses = countUnlockedHeroes() - prevUnlocked;
    saveProfile(profile, true);
    renderMyStats();

    if ((roundMode === 'normal' || roundMode === 'endless' || roundMode === 'boss_rush') && !submittedThisRound) {
      submittedThisRound = true;
      KAMPAI.submitScore(lastSnapshot.score, { mode: roundMode, stars: calcStars(lastSnapshot.score), correct: lastSnapshot.correct, wrong: lastSnapshot.wrong });
    }

    const displayScore = roundMode === 'coop_rival' ? Math.max(lastSnapshot.p1Score, lastSnapshot.p2Score) : lastSnapshot.score;
    const stars = calcStars(displayScore);
    const badgeMap = {
      practice: '🛡️ โหมดฝึกซ้อม (ไม่บันทึกคะแนน)',
      endless: '♾️ โหมดไร้สิ้นสุด (Endless)',
      boss_rush: '👑 โหมดบอสรัช (4 บอสต่อเนื่อง)',
      coop_team: '🤝 โหมดโคออฟ 2P ช่วยกัน',
      coop_rival: '⚔️ โหมดแข่งกัน 2P (120 วินาที)',
      normal: '⚔️ สรุปผลอารีนา 1P'
    };
    $('go-badge').textContent = badgeMap[roundMode] || '⚔️ สรุปผลอารีนา';
    if (roundMode === 'coop_rival') {
      $('go-title').textContent = causeText || '⚔️ จบการแข่งขัน 2P!';
      $('final-score').textContent = '🔵 ' + lastSnapshot.p1Score.toLocaleString() + '  vs  ' + lastSnapshot.p2Score.toLocaleString() + ' 🟠';
    } else {
      $('go-title').textContent = won ? (causeText || '🏆 พิชิตอารีนาคณิตศาสตร์สำเร็จ!') : '⚔️ จบการผจญภัย!';
      $('final-score').textContent = displayScore.toLocaleString();
    }
    $('go-stars').textContent = '☆☆☆'.split('').map(function (_s, i) { return i < stars ? '★' : '☆'; }).join('');
    $('go-summary').textContent = 'กำจัด ' + lastSnapshot.kills + ' ตัว · Relic ' + (lastSnapshot.relics || []).length + ' ชิ้น · มาสเตอรี่ Lv.' + (lastSnapshot.masteryLv || 1) + ' · ตอบถูก ' + lastSnapshot.correct + ' ข้อ · เลเวล ' + lastSnapshot.level;
    $('go-meta').innerHTML =
      '<div>🌱 <b>Seed:</b> #' + lastSnapshot.seed + ' · <b>แมพ:</b> ' + getBiomeLabel(selectedMap) + ' · <b>เวลา:</b> ' + Math.round(lastSnapshot.elapsed || 0) + ' วิ · <b>ผลลัพธ์:</b> ' + (causeText || 'สิ้นสุดรอบ') + '</div>' +
      (newlyUnlockedClasses > 0 ? '<div>🎉 <b>ปลดล็อกอาชีพใหม่ +' + newlyUnlockedClasses + ' อาชีพ!</b></div>' : '') +
      (newUnlocks.length ? '<div>🏅 <b>ปลดล็อกตราใหม่:</b> ' + newUnlocks.join(', ') + '</div>' : '');

    if (CODEX && $('go-analytics')) {
      CODEX.renderPostRunAnalytics($('go-analytics'), Object.assign({}, lastSnapshot, { shardsEarned: gainedShards }));
    }

    $('gameover-screen').classList.remove('hidden');
    renderLeaderboard('score-list-gameover');
  }

  window.finishForTest = function () {
    if (!gameActive) window.startGame('normal');
    finishGame(false, false, 'ทดสอบจบเกม');
  };
  window.restartGame = function () {
    stopRivalSync();
    if (vs && typeof vs.leave === 'function') vs.leave();
    const nextMode = (roundMode === 'online' || roundMode === 'versus_local')
      ? (selectedPlayMode || 'normal')
      : roundMode;
    window.startGame(nextMode);
  };
})();
