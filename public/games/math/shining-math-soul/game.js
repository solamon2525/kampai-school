(function () {
  'use strict';

  const GAME_SLUG = 'shining-math-soul';
  const CFG = window.GAME_CONFIG;
  const DATA = window.GAME_DATA;

  // Fallback stub for standalone execution
  if (!window.KAMPAI) {
    window.KAMPAI = {
      onReady: function (cb) { cb({ student: null, stats: { bestScore: 0, plays: 0 }, leaderboard: [] }); },
      beginRound: function () {},
      submitScore: function () {},
      goHome: function () { window.history.back(); },
      sound: { unlock: function () {}, bgmStart: function () {}, bgmStop: function () {}, defaultBgm: function () {}, mountToggles: function () {}, correct: function () {}, wrong: function () {}, speak: function () {}, stopSpeak: function () {} },
    };
  }

  const prefersReduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let settings = { sfxOn: true, bgmOn: true, sfxVol: 0.85, bgmVol: 0.55, reduceShake: prefersReduced, reduceFlash: prefersReduced };
  try {
    const savedSet = JSON.parse(localStorage.getItem(CFG.SETTINGS_KEY) || 'null');
    if (savedSet && typeof savedSet === 'object') settings = Object.assign(settings, savedSet);
  } catch (_) {}

  let localProfile = null;
  try { localProfile = JSON.parse(localStorage.getItem(CFG.LOCAL_SAVE_KEY) || 'null'); } catch (_) {}

  let cloudStateVersion = 1;
  let cloudAvailable = false;
  let godotBooted = false;
  let godotBooting = false;
  let gameActive = false;
  let pauseOpen = false;
  let roundSubmitted = false;
  let rivalTimer = null;
  let toastTimer = null;
  let activeLaunchCfg = null;
  let selectedPlayMode = 'solo';
  let fromVersusEnd = false;

  const bridge = window.KampaiGodot
    ? window.KampaiGodot.createBridgeState({ seed: 1337, mode: 'solo' })
    : (window.KAMPAI_BRIDGE_IN = { seed: 1337, mode: 'solo', startSeq: 0 });

  Object.assign(bridge, {
    sfxOn: settings.sfxOn,
    bgmOn: settings.bgmOn,
    sfxVol: settings.sfxVol,
    bgmVol: settings.bgmVol,
    reduceShake: settings.reduceShake,
    reduceFlash: settings.reduceFlash,
    paused: false,
    touchX: 0,
    touchY: 0,
    chargeHeld: false,
    dashSeq: 0,
    dashP2Seq: 0,
    soulSeq: 0,
    rerollSeq: 0,
    startSeq: 0,
    opponents: [],
  });
  window.KAMPAI_BRIDGE_IN = bridge;

  function saveSettings() {
    try { localStorage.setItem(CFG.SETTINGS_KEY, JSON.stringify(settings)); } catch (_) {}
    bridge.sfxOn = settings.sfxOn;
    bridge.bgmOn = settings.bgmOn;
    bridge.sfxVol = settings.sfxVol;
    bridge.bgmVol = settings.bgmVol;
    bridge.reduceShake = settings.reduceShake;
    bridge.reduceFlash = settings.reduceFlash;
    if (window.KampaiJuice && window.KampaiJuice.settings) {
      window.KampaiJuice.settings.reduceShake = settings.reduceShake;
      window.KampaiJuice.settings.reduceFlash = settings.reduceFlash;
    }
  }

  function persistProfile(prof) {
    try { localStorage.setItem(CFG.LOCAL_SAVE_KEY, JSON.stringify(prof)); } catch (_) {}
    if (cloudAvailable && window.parent && window.parent !== window) {
      window.parent.postMessage({
        type: 'rpgSave',
        expectedVersion: cloudStateVersion,
        idempotencyKey: 'sms_' + Date.now() + '_' + Math.floor(Math.random() * 99999),
        state: prof,
      }, '*');
    }
  }

  // Cloud Save postMessage handshake with PlayGame.tsx (standard rpgSave / rpgSaveResult protocol)
  window.addEventListener('message', function (ev) {
    const msg = ev && ev.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'rpgSaveResult' && msg.rpg) {
      cloudAvailable = true;
      cloudStateVersion = msg.rpg.state_version || cloudStateVersion;
      if (!msg.ok && msg.rpg.save_state && window.KlantolHub) {
        window.KlantolHub.setProfile(msg.rpg.save_state);
      }
    }
  });

  // KampaiVersus 3-mode integration (solo / local hot-seat / online)
  const vs = window.KampaiVersus
    ? window.KampaiVersus.create({
        gameSlug: CFG.GAME_SLUG,
        onPlay: function (ctx) {
          fromVersusEnd = false;
          const base = window.KlantolHub ? window.KlantolHub.getLaunchConfig() : { mode: 'solo' };
          base.mode = ctx.mode === 'online' ? 'online' : (ctx.mode === 'local' ? 'coop' : base.mode);
          base.seed = (ctx.seed || Math.floor(Math.random() * 0x7FFFFFFF)) & 0x7FFFFFFF;
          launchGodotRun(base);
        },
        onEnd: function () {
          fromVersusEnd = true;
          stopRivalSync();
          gameActive = false;
          setHudVisible(false);
        },
      })
    : {
        report: function () {},
        opponents: function () { return []; },
        leave: function () {},
        startOnline: function () {},
        finish: function () {},
      };

  function startRivalSync() {
    stopRivalSync();
    const strip = document.getElementById('rival-strip');
    rivalTimer = setInterval(function () {
      if (!gameActive) return;
      const opps = (vs.opponents ? vs.opponents() : []).filter(function (o) { return !o.me; });
      bridge.opponents = opps;
      if (strip) {
        if (opps.length > 0) {
          strip.textContent = opps.map(function (o) { return '⚔️ ' + (o.name || 'คู่แข่ง') + ': ' + (o.score || 0); }).join(' · ');
          strip.classList.remove('hidden');
        } else {
          strip.classList.add('hidden');
        }
      }
    }, 900);
  }

  function stopRivalSync() {
    if (rivalTimer) { clearInterval(rivalTimer); rivalTimer = null; }
    bridge.opponents = [];
    const strip = document.getElementById('rival-strip');
    if (strip) strip.classList.add('hidden');
  }

  function setHudVisible(vis) {
    const hud = document.getElementById('hud');
    if (hud) hud.classList.toggle('hidden', !vis);
  }

  function showToast(message, tone, speakWord) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = message;
    t.className = tone === 'good' ? 'good' : (tone === 'warn' ? 'warn' : '');
    t.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 3200);
    if (speakWord && KAMPAI.sound && KAMPAI.sound.speak) {
      KAMPAI.sound.speak(speakWord, 'th-TH');
    }
  }

  function togglePause(forcePause) {
    if (!gameActive) return;
    pauseOpen = typeof forcePause === 'boolean' ? forcePause : !pauseOpen;
    bridge.paused = pauseOpen;
    const modal = document.getElementById('pause-modal');
    if (modal) modal.classList.toggle('hidden', !pauseOpen);
  }

  function ensureGodotBoot(cb) {
    if (godotBooted && window.KAMPAI_GODOT_READY) { cb(); return; }
    if (godotBooting) return;
    godotBooting = true;
    const loadEl = document.getElementById('godot-loading');
    const progEl = document.getElementById('godot-progress');
    if (loadEl) loadEl.classList.remove('hidden');

    if (window.KampaiGodot && typeof window.KampaiGodot.boot === 'function') {
      const p = window.KampaiGodot.boot({
        canvas: document.getElementById('godot-canvas'),
        mainPack: CFG.PCK_URL,
        loadingEl: loadEl,
        progressEl: progEl,
        autoPause: false,
        onReady: function () {
          godotBooted = true;
          godotBooting = false;
          if (loadEl) loadEl.classList.add('hidden');
          cb();
        },
        onError: function () {
          godotBooting = false;
        },
      });
      if (p && typeof p.then === 'function') {
        p.then(function (info) {
          if (info && info.skippedForTest) {
            godotBooted = true;
            godotBooting = false;
            if (loadEl) loadEl.classList.add('hidden');
            cb();
          }
        }).catch(function () { godotBooting = false; });
      }
    } else {
      godotBooted = true;
      godotBooting = false;
      if (loadEl) loadEl.classList.add('hidden');
      cb();
    }
  }

  function launchGodotRun(cfg) {
    if (KAMPAI.sound && KAMPAI.sound.unlock) KAMPAI.sound.unlock();
    activeLaunchCfg = cfg;
    selectedPlayMode = cfg.mode || 'solo';
    roundSubmitted = false;

    document.getElementById('blocker').classList.add('hidden');
    document.getElementById('gameover-screen').classList.add('hidden');
    document.getElementById('pause-modal').classList.add('hidden');

    ensureGodotBoot(function () {
      gameActive = true;
      pauseOpen = false;
      setHudVisible(true);
      KAMPAI.beginRound();

      Object.assign(bridge, {
        mode: cfg.mode || 'solo',
        seed: (cfg.seed || (Date.now() & 0x7FFFFFFF)) & 0x7FFFFFFF,
        dungeonId: cfg.dungeonId || 'goblin_fort',
        colosseumRank: cfg.colosseumRank || 0,
        advanceMode: Boolean(cfg.advanceMode),
        classP1: cfg.classP1 || 'warrior',
        classP2: cfg.classP2 || 'archer',
        paletteP1: cfg.paletteP1 || 'royal_blue',
        paletteP2: cfg.paletteP2 || 'crimson_flame',
        soulId: cfg.soulId || 'flame_dragon',
        gradeFilter: cfg.gradeFilter || 'auto',
        topicFilter: cfg.topicFilter || 'all',
        equippedGear: cfg.equippedGear || {},
        paused: false,
        chargeHeld: false,
        startSeq: (bridge.startSeq || 0) + 1,
      });

      if (cfg.mode === 'online') startRivalSync();
      else stopRivalSync();
    });
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec || 0));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function renderHud(h) {
    if (!gameActive || !h) return;
    const setTxt = function (id, val) { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('hud-score', String(h.score || 0));
    setTxt('hud-time', formatTime(h.timeLeft));
    setTxt('hud-stage', h.stageLabel || '');
    setTxt('hud-lv', 'Lv.' + (h.level || 1) + ' · กำจัด ' + (h.roomKills || 0) + '/' + (h.roomGoal || 10));
    setTxt('hud-hp', (h.hp || 0) + '/' + (h.maxHp || 100) + (h.poisoned ? ' 🧪' : ''));
    setTxt('hud-barrier', h.barrier > 0 ? ' 🛡️+' + h.barrier : '');

    const xpFill = document.getElementById('hud-xp-fill');
    if (xpFill) xpFill.style.width = Math.min(100, Math.round(((h.xp || 0) / Math.max(1, h.xpNeed || 100)) * 100)) + '%';

    // Math banner + countdown bar
    const mb = document.getElementById('math-banner');
    if (mb) {
      if (h.mathQuestion) {
        mb.classList.remove('hidden');
        setTxt('mb-grade', h.mathGrade || 'ป.4');
        setTxt('mb-prompt', h.mathQuestion);
        const tl = Math.max(0, Math.ceil(h.mathTimeLeft || 0));
        const tEl = document.getElementById('mb-timer');
        if (tEl) {
          tEl.textContent = '⏳ ' + tl + 's';
          tEl.classList.toggle('urgent', (h.mathTimeLeft || 0) <= 3.5);
        }
        const bf = document.getElementById('mb-bar-fill');
        if (bf) {
          const pct = Math.max(0, Math.min(100, ((h.mathTimeLeft || 0) / Math.max(1, h.mathTimeMax || 14)) * 100));
          bf.style.width = pct + '%';
          bf.style.background = pct < 25 ? '#ef4444' : (pct < 50 ? '#facc15' : '#4ade80');
        }
      } else {
        mb.classList.add('hidden');
      }
    }

    // Boss bar
    const bb = document.getElementById('boss-bar');
    if (bb) {
      const b = h.boss || {};
      if (b.name) {
        bb.classList.remove('hidden');
        setTxt('boss-name', '👑 ' + b.name + (b.phase2 ? ' [เฟส 2]' : ''));
        setTxt('boss-shield-pips', b.shieldCharges > 0 ? '🛡️ เกราะสมการ ×' + b.shieldCharges : (b.vulnerable ? '💥 เปราะบาง +25%!' : ''));
        setTxt('boss-hp-txt', (b.hp || 0) + '/' + (b.maxHp || 1000));
        const bf2 = document.getElementById('boss-hp-fill');
        if (bf2) bf2.style.width = Math.max(0, Math.min(100, ((b.hp || 0) / Math.max(1, b.maxHp || 1000)) * 100)) + '%';
      } else {
        bb.classList.add('hidden');
      }
    }

    // Wrong-answer penalty & no-drop indicator
    const pb = document.getElementById('penalty-bar');
    if (pb) {
      const pills = [];
      if ((h.wrongPenaltyTier || 0) > 0) {
        pills.push('<span class="pen-pill">💢 มอนอึด Lv.' + h.wrongPenaltyTier + ' (+' + (h.wrongPenaltyTier * 20) + '% HP · เกราะ ' + (h.wrongPenaltyTier * 7) + '%)</span>');
      }
      if (h.lootLocked) {
        pills.push('<span class="pen-nodrop">🚫 งดดรอปของ — ตอบถูก 1 ข้อเพื่อปลด!</span>');
      }
      pb.innerHTML = pills.join('');
      pb.classList.toggle('hidden', pills.length === 0);
    }

    // Loot tray & ground skill strip
    setTxt('lt-mystery', '❓ ' + (h.mysteryCount || 0) + '/3');
    setTxt('lt-ores', '💠 ' + (h.oresCount || 0));
    setTxt('lt-cards', '🃏 ' + (h.cardsCount || 0));

    const sd = document.getElementById('skill-drop-strip');
    if (sd) {
      sd.classList.toggle('hidden', !(h.activeSkillDrops > 0));
      const rb = document.getElementById('sd-reroll-btn');
      if (rb) rb.textContent = '🎲 รีสกิล (' + (h.rerollsLeft || 0) + ') [R]';
    }

    // Charge & Soul buttons
    const cFill = document.getElementById('charge-fill');
    const cLbl = document.getElementById('charge-label');
    if (cFill) cFill.style.width = Math.round((h.chargeRatio || 0) * 100) + '%';
    if (cLbl) cLbl.textContent = h.chargeTier > 0 ? '⚡ ปล่อย Lv.' + h.chargeTier + '!' : '⚡ ชาร์จค้าง';

    const sBtn = document.getElementById('soul-btn');
    const sFill = document.getElementById('soul-fill');
    const sLbl = document.getElementById('soul-label');
    const sPct = Math.min(100, Math.round(((h.soulGauge || 0) / Math.max(1, h.soulMax || 100)) * 100));
    if (sFill) sFill.style.width = sPct + '%';
    if (sLbl) sLbl.textContent = h.soulReady ? '🔮 ปล่อยวิญญาณ! [Q]' : '🔮 ' + sPct + '% [Q]';
    if (sBtn) {
      sBtn.disabled = !h.soulReady;
      sBtn.classList.toggle('ready', Boolean(h.soulReady));
    }

    // Weapon dock
    const wd = document.getElementById('weapon-dock');
    if (wd && h.skills) {
      wd.innerHTML = Object.keys(h.skills).map(function (k) {
        return '<span class="w-chip">' + k + ' Lv.' + h.skills[k] + '</span>';
      }).join('');
    }
  }

  // Bridge OUT from Godot
  window.KAMPAI_BRIDGE_OUT = {
    onHud: renderHud,
    onScoreReport: function (p) {
      if (gameActive && vs && typeof vs.report === 'function') {
        vs.report(p.score || 0, { correct: p.correct || 0 });
      }
    },
    onToast: function (p) {
      showToast(p.message || '', p.tone || 'info', p.speakWord || '');
    },
    onRoundEnd: function (res) {
      gameActive = false;
      pauseOpen = false;
      setHudVisible(false);
      stopRivalSync();
      if (KAMPAI.sound && KAMPAI.sound.stopSpeak) KAMPAI.sound.stopSpeak();

      if (window.KlantolHub) window.KlantolHub.applyRunRewards(res);

      // Scoring ownership: Solo submits once; KampaiVersus owns competitive finish!
      if (!roundSubmitted) {
        roundSubmitted = true;
        if (res.mode === 'online' || res.mode === 'rival') {
          if (vs && typeof vs.finish === 'function') vs.finish({ score: res.score || 0, correct: res.solved || 0 });
        } else {
          KAMPAI.submitScore(res.score || 0, {
            correct: res.solved || 0,
            total: (res.solved || 0) + (res.wrong || 0),
            mode: res.mode || 'solo',
          });
        }
      }

      if (fromVersusEnd) return;
      const go = document.getElementById('gameover-screen');
      const title = document.getElementById('go-title');
      const meta = document.getElementById('go-meta');
      const stats = document.getElementById('go-stats');
      const loot = document.getElementById('go-loot');
      if (title) title.textContent = res.won ? '🏆 ชัยชนะแห่งปราสาทคลานทอล!' : '🛡️ พักฟื้นที่เมืองคลานทอล';
      if (meta) {
        const dObj = DATA.DUNGEONS.find(function (d) { return d.id === res.dungeonId; });
        meta.textContent = res.colosseumRank > 0
          ? 'โคลอสเซียม Rank ' + res.colosseumRank
          : ((dObj ? dObj.name : 'ดันเจี้ยน') + (res.advanceMode ? ' · Advance Mode (NG+)' : ''));
      }
      if (stats) {
        const acc = Math.round(((res.solved || 0) / Math.max(1, (res.solved || 0) + (res.wrong || 0))) * 100);
        stats.innerHTML =
          '<div class="go-stat">⭐ คะแนน<br><b>' + (res.score || 0) + '</b></div>' +
          '<div class="go-stat">🧮 ตอบถูก<br><b>' + (res.solved || 0) + ' (' + acc + '%)</b></div>' +
          '<div class="go-stat">⚔️ กำจัดมอน<br><b>' + (res.kills || 0) + ' ตัว</b></div>' +
          '<div class="go-stat">💎 ผลึกที่ได้<br><b>+' + (res.shardsEarned || 0) + '</b></div>';
      }
      if (loot) {
        const oreCnt = Object.values(res.oresEarned || {}).reduce(function (a, b) { return a + b; }, 0);
        const cardCnt = Object.values(res.cardsEarned || {}).reduce(function (a, b) { return a + b; }, 0);
        const appCnt = (res.appraisedEarned || []).length;
        loot.innerHTML = '🎁 <b>ของรางวัลกลับเมืองคลานทอล:</b> แร่ตีเหล็ก +' + oreCnt + ' ก้อน · การ์ดมอน +' + cardCnt + ' ใบ · อุปกรณ์ประเมินแล้ว +' + appCnt + ' ชิ้น';
      }
      if (go) go.classList.remove('hidden');
    },
  };

  window.__rerollGround = function () {
    bridge.rerollSeq = (bridge.rerollSeq || 0) + 1;
  };

  window.finishForTest = function () {
    window.KAMPAI_BRIDGE_OUT.onRoundEnd({
      won: true, cause: 'test', score: 350, solved: 3, wrong: 0, kills: 12, bossKills: 1,
      bestStreak: 3, mode: 'solo', dungeonId: 'goblin_fort', colosseumRank: 0,
      advanceMode: false, shardsEarned: 45, oresEarned: { mithril: 1 }, cardsEarned: { goblin_scout: 1 }, appraisedEarned: [],
    });
  };

  window.restartGame = function () {
    stopRivalSync();
    if (vs && typeof vs.leave === 'function') vs.leave();
    const cfg = activeLaunchCfg || (window.KlantolHub ? window.KlantolHub.getLaunchConfig() : { mode: selectedPlayMode });
    if (cfg.mode === 'online') cfg.mode = selectedPlayMode === 'online' ? 'solo' : selectedPlayMode;
    launchGodotRun(cfg);
  };

  function returnToHub() {
    stopRivalSync();
    if (vs && typeof vs.leave === 'function') vs.leave();
    gameActive = false;
    pauseOpen = false;
    bridge.paused = false;
    setHudVisible(false);
    document.getElementById('pause-modal').classList.add('hidden');
    document.getElementById('gameover-screen').classList.add('hidden');
    document.getElementById('blocker').classList.remove('hidden');
    if (window.KlantolHub) window.KlantolHub.renderAll();
  }

  function wireControls() {
    const startBtn = document.getElementById('start-btn');
    if (startBtn) {
      startBtn.onclick = function () {
        const cfg = window.KlantolHub ? window.KlantolHub.getLaunchConfig() : { mode: 'solo' };
        if (cfg.mode === 'online' && vs && typeof vs.startOnline === 'function') {
          vs.startOnline();
        } else {
          launchGodotRun(cfg);
        }
      };
    }

    const pauseBtn = document.getElementById('pause-btn');
    if (pauseBtn) pauseBtn.onclick = function () { togglePause(); };
    const resumeBtn = document.getElementById('resume-btn');
    if (resumeBtn) resumeBtn.onclick = function () { togglePause(false); };
    const backHub = document.getElementById('back-hub-btn');
    if (backHub) backHub.onclick = returnToHub;
    const goHub = document.getElementById('go-hub-btn');
    if (goHub) goHub.onclick = returnToHub;

    // Hold-to-Charge touch/mouse button
    const chargeBtn = document.getElementById('charge-btn');
    if (chargeBtn) {
      const setHold = function (v) { bridge.chargeHeld = v; };
      chargeBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); setHold(true); });
      chargeBtn.addEventListener('pointerup', function () { setHold(false); });
      chargeBtn.addEventListener('pointercancel', function () { setHold(false); });
      chargeBtn.addEventListener('pointerleave', function () { setHold(false); });
    }

    const soulBtn = document.getElementById('soul-btn');
    if (soulBtn) soulBtn.onclick = function () { bridge.soulSeq = (bridge.soulSeq || 0) + 1; };
    const dashBtn = document.getElementById('dash-btn');
    if (dashBtn) dashBtn.onclick = function () { bridge.dashSeq = (bridge.dashSeq || 0) + 1; };

    // Virtual touch joystick
    const joy = document.getElementById('touch-joy');
    const knob = document.getElementById('touch-knob');
    if (joy && knob) {
      let activeId = null;
      const updateJoy = function (clientX, clientY) {
        const rect = joy.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = clientX - cx;
        const dy = clientY - cy;
        const maxR = rect.width * 0.38;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, maxR);
        const ang = Math.atan2(dy, dx);
        const nx = dist > 4 ? (Math.cos(ang) * clamped) / maxR : 0;
        const ny = dist > 4 ? (Math.sin(ang) * clamped) / maxR : 0;
        bridge.touchX = nx;
        bridge.touchY = ny;
        knob.style.transform = 'translate(calc(-50% + ' + (nx * maxR) + 'px), calc(-50% + ' + (ny * maxR) + 'px))';
      };
      joy.addEventListener('pointerdown', function (e) { activeId = e.pointerId; joy.setPointerCapture(e.pointerId); updateJoy(e.clientX, e.clientY); });
      joy.addEventListener('pointermove', function (e) { if (e.pointerId === activeId) updateJoy(e.clientX, e.clientY); });
      const endJoy = function () { activeId = null; bridge.touchX = 0; bridge.touchY = 0; knob.style.transform = 'translate(-50%, -50%)'; };
      joy.addEventListener('pointerup', endJoy);
      joy.addEventListener('pointercancel', endJoy);
    }

    // Settings controls
    const vBgm = document.getElementById('vol-bgm');
    const vSfx = document.getElementById('vol-sfx');
    const cShake = document.getElementById('chk-reduce-shake');
    const cFlash = document.getElementById('chk-reduce-flash');
    if (vBgm) { vBgm.value = String(Math.round(settings.bgmVol * 100)); vBgm.oninput = function () { settings.bgmVol = Number(vBgm.value) / 100; saveSettings(); }; }
    if (vSfx) { vSfx.value = String(Math.round(settings.sfxVol * 100)); vSfx.oninput = function () { settings.sfxVol = Number(vSfx.value) / 100; saveSettings(); }; }
    if (cShake) { cShake.checked = settings.reduceShake; cShake.onchange = function () { settings.reduceShake = cShake.checked; saveSettings(); }; }
    if (cFlash) { cFlash.checked = settings.reduceFlash; cFlash.onchange = function () { settings.reduceFlash = cFlash.checked; saveSettings(); }; }

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && gameActive) togglePause();
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (gameActive && document.hidden && !pauseOpen) {
      togglePause(true);
    }
  });

  window.addEventListener('beforeunload', function () {
    stopRivalSync();
    if (vs && typeof vs.leave === 'function') vs.leave();
  });

  // Boot SDK & Klantol Citadel Hub
  KAMPAI.onReady(function (k) {
    if (KAMPAI.sound) {
      if (KAMPAI.sound.defaultBgm) KAMPAI.sound.defaultBgm(CFG.BGM_PRESET);
      if (KAMPAI.sound.mountToggles) KAMPAI.sound.mountToggles();
    }
    if (k && k.student) {
      const chip = document.getElementById('player-chip');
      if (chip) {
        chip.textContent = '🧙 ' + (k.student.name || 'นักเรียน');
        chip.classList.remove('hidden');
      }
    }
    let initProf = localProfile || {
      bestScore: (k && k.stats && k.stats.bestScore) || 0,
      runs: (k && k.stats && k.stats.plays) || 0,
    };
    if (k && k.rpg && k.rpg.save_state) {
      cloudAvailable = true;
      cloudStateVersion = k.rpg.state_version || 1;
      initProf = k.rpg.save_state;
    }
    if (window.KlantolHub) {
      window.KlantolHub.init(initProf, launchGodotRun, persistProfile);
    }
    wireControls();
    saveSettings();
  });
})();
