/* game.js — มาริโอตะลุยคำไทย v2.0 (Godot 4.4.1 WASM + _shared v2 bridge, Pause/A11y, TTS ducking, seeded KampaiVersus & #rival-strip) */
(function () {
  'use strict';

  const CFG = window.GAME_CONFIG;
  const DATA = window.GAME_DATA;

  KAMPAI.setSlug(CFG.SLUG);
  KAMPAI.sound.defaultBgm('none');
  KAMPAI.sound.mountToggles();

  const $ = function (id) { return document.getElementById(id); };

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
  function readStoredVol(key, fallbackPct) {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null && raw !== '') {
        const n = Number(raw);
        if (isFinite(n)) return Math.max(0, Math.min(100, Math.round(n * 100)));
      }
    } catch (_) {}
    return fallbackPct;
  }

  function loadSettings() {
    const rm = prefersReducedMotion();
    const storedShake = readStoredBool('kampai_reduce_shake');
    const storedFlash = readStoredBool('kampai_reduce_flash');
    return {
      bgmVol: readStoredVol('mr_bgm_vol', 80),
      sfxVol: readStoredVol('mr_sfx_vol', 100),
      reduceShake: storedShake !== null ? storedShake : rm,
      reduceFlash: storedFlash !== null ? storedFlash : rm
    };
  }

  let settings = loadSettings();
  let lastScore = 0;
  let lastCorrect = 0;
  let lastWrong = 0;
  let lastLives = CFG.LIVES;
  let lastReportedScore = -1;
  let lastReportedCorrect = -1;
  let gameActive = false;
  let pauseOpen = false;
  let roundMode = 'normal';
  let fromVersusEnd = false;
  let toastTimer = null;
  let rivalSyncTimer = null;
  let rivalCacheKey = '';

  // ── สื่อสารกับ Godot ผ่าน KampaiGodot.createBridgeState (v2) ──
  window.KAMPAI_GODOT_READY = false;
  const bridgeDefaults = {
    startSeq: 0,
    seed: 1337,
    mode: 'normal',
    paused: false,
    sfxOn: readSfxFlag(),
    bgmOn: readBgmFlag(),
    sfxVol: settings.sfxVol / 100,
    bgmVol: settings.bgmVol / 100,
    reduceShake: !!settings.reduceShake,
    reduceFlash: !!settings.reduceFlash,
    opponents: [],
    tLeft: false,
    tRight: false,
    tJump: false,
    tJumpJust: false
  };
  window.KAMPAI_BRIDGE_IN = window.KampaiGodot.createBridgeState(bridgeDefaults);
  window.KAMPAI_BRIDGE_IN.reduceShake = !!settings.reduceShake;
  window.KAMPAI_BRIDGE_IN.reduceFlash = !!settings.reduceFlash;
  window.KAMPAI_BRIDGE_IN.sfxVol = settings.sfxVol / 100;
  window.KAMPAI_BRIDGE_IN.bgmVol = settings.bgmVol / 100;
  window.KAMPAI_BRIDGE_IN.opponents = [];

  if (window.KampaiJuice && KampaiJuice.settings && typeof KampaiJuice.settings.set === 'function') {
    KampaiJuice.settings.set({ reduceShake: !!settings.reduceShake, reduceFlash: !!settings.reduceFlash });
  }

  function syncSettingsUI() {
    if ($('vol-bgm')) $('vol-bgm').value = String(settings.bgmVol);
    if ($('vol-sfx')) $('vol-sfx').value = String(settings.sfxVol);
    if ($('chk-reduce-shake')) $('chk-reduce-shake').checked = !!settings.reduceShake;
    if ($('chk-reduce-flash')) $('chk-reduce-flash').checked = !!settings.reduceFlash;
    window.KAMPAI_BRIDGE_IN.bgmVol = Math.max(0, Math.min(1, settings.bgmVol / 100));
    window.KAMPAI_BRIDGE_IN.sfxVol = Math.max(0, Math.min(1, settings.sfxVol / 100));
    window.KAMPAI_BRIDGE_IN.reduceShake = !!settings.reduceShake;
    window.KAMPAI_BRIDGE_IN.reduceFlash = !!settings.reduceFlash;
  }
  syncSettingsUI();

  window.onVolumeChange = function () {
    const bv = $('vol-bgm') ? Math.max(0, Math.min(100, Number($('vol-bgm').value) || 0)) : 80;
    const sv = $('vol-sfx') ? Math.max(0, Math.min(100, Number($('vol-sfx').value) || 0)) : 100;
    settings.bgmVol = bv;
    settings.sfxVol = sv;
    window.KAMPAI_BRIDGE_IN.bgmVol = bv / 100;
    window.KAMPAI_BRIDGE_IN.sfxVol = sv / 100;
    try {
      localStorage.setItem('mr_bgm_vol', String(bv / 100));
      localStorage.setItem('mr_sfx_vol', String(sv / 100));
    } catch (_) {}
    if (KAMPAI.sound && typeof KAMPAI.sound.setBgmVolume === 'function') KAMPAI.sound.setBgmVolume(bv / 100);
    if (KAMPAI.sound && typeof KAMPAI.sound.setSfxVolume === 'function') KAMPAI.sound.setSfxVolume(sv / 100);
  };

  window.onSettingsChange = function () {
    const rs = $('chk-reduce-shake') ? !!$('chk-reduce-shake').checked : false;
    const rf = $('chk-reduce-flash') ? !!$('chk-reduce-flash').checked : false;
    settings.reduceShake = rs;
    settings.reduceFlash = rf;
    window.KAMPAI_BRIDGE_IN.reduceShake = rs;
    window.KAMPAI_BRIDGE_IN.reduceFlash = rf;
    writeStoredBool('kampai_reduce_shake', rs);
    writeStoredBool('kampai_reduce_flash', rf);
    if (window.KampaiJuice && KampaiJuice.settings && typeof KampaiJuice.settings.set === 'function') {
      KampaiJuice.settings.set({ reduceShake: rs, reduceFlash: rf });
    }
  };

  function stopSpeakSafe() {
    if (KAMPAI.sound && typeof KAMPAI.sound.stopSpeak === 'function') {
      KAMPAI.sound.stopSpeak();
    }
  }

  function releaseTouchState() {
    window.KAMPAI_BRIDGE_IN.tLeft = false;
    window.KAMPAI_BRIDGE_IN.tRight = false;
    window.KAMPAI_BRIDGE_IN.tJump = false;
    window.KAMPAI_BRIDGE_IN.tJumpJust = false;
    document.querySelectorAll('#touch-controls .tbtn.active').forEach(function (el) {
      el.classList.remove('active');
    });
  }

  window.togglePause = function (forceState) {
    if (!gameActive) return;
    pauseOpen = typeof forceState === 'boolean' ? forceState : !pauseOpen;
    if (pauseOpen) {
      syncSettingsUI();
      releaseTouchState();
      stopSpeakSafe();
    }
    window.KAMPAI_BRIDGE_IN.paused = pauseOpen || KampaiOrient.isPaused();
    const modal = $('pause-modal');
    if (modal) modal.classList.toggle('hidden', !pauseOpen);
    if (!pauseOpen) {
      const canvas = $('godot-canvas');
      if (canvas) canvas.focus();
    }
  };

  document.addEventListener('click', function (e) {
    if (e.target && (e.target.id === 'kbtn-sfx' || e.target.id === 'kbtn-bgm')) {
      setTimeout(function () {
        window.KAMPAI_BRIDGE_IN.sfxOn = readSfxFlag();
        window.KAMPAI_BRIDGE_IN.bgmOn = readBgmFlag();
      }, 20);
    }
  });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && gameActive) {
      e.preventDefault();
      window.togglePause();
    }
  });

  function stopRivalSync() {
    if (rivalSyncTimer) {
      clearInterval(rivalSyncTimer);
      rivalSyncTimer = null;
    }
  }

  function syncVersusOpponents() {
    const strip = $('rival-strip');
    const isOnline = gameActive && roundMode === 'online';
    const rawList = (isOnline && vs && typeof vs.opponents === 'function') ? (vs.opponents() || []) : [];
    const safeList = Array.isArray(rawList) ? rawList : [];
    window.KAMPAI_BRIDGE_IN.opponents = safeList;
    if (!strip) return;

    const rivals = safeList.filter(function (o) { return o && !o.me; }).slice(0, 6);
    if (!isOnline || !rivals.length) {
      if (rivalCacheKey !== '') {
        rivalCacheKey = '';
        strip.textContent = '';
      }
      strip.classList.add('hidden');
      return;
    }

    const nextKey = rivals.map(function (o) {
      const val = Math.round(Number(o.v != null ? o.v : o.score) || 0);
      return String(o.id || o.name || '') + ':' + val + ':' + (o.done ? '1' : '0');
    }).join('|');

    if (nextKey !== rivalCacheKey) {
      rivalCacheKey = nextKey;
      strip.textContent = '';
      rivals.forEach(function (o) {
        const chip = document.createElement('span');
        chip.className = 'rival-chip';
        const val = Math.round(Number(o.v != null ? o.v : o.score) || 0);
        const name = o.name ? String(o.name) : 'คู่แข่ง';
        chip.textContent = '🏁 ' + name + ': ' + val.toLocaleString() + (o.done ? ' ✓' : '');
        strip.appendChild(chip);
      });
    }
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

  function updateHudDisplay(d) {
    lastScore = Number(d.score) || 0;
    lastCorrect = Number(d.correct) || 0;
    lastWrong = Number(d.wrong) || 0;
    lastLives = typeof d.lives === 'number' ? d.lives : CFG.LIVES;

    const scoreEl = $('score-value');
    const wordEl = $('word-count');
    const centerEl = $('hud-center');
    const lifeEl = $('life-container');
    if (scoreEl) scoreEl.textContent = String(lastScore);
    if (wordEl) wordEl.textContent = String(lastCorrect);
    if (centerEl && d.stageName) centerEl.textContent = String(d.stageName);
    if (lifeEl) {
      const maxL = Number(d.maxLives) || CFG.MAX_LIVES;
      let hearts = '';
      for (let i = 0; i < maxL; i++) hearts += i < lastLives ? '❤️' : '🖤';
      lifeEl.textContent = hearts;
    }
  }

  function showToast(text, tone) {
    const el = $('lesson-toast');
    if (!el) return;
    el.textContent = text;
    el.className = tone === 'good' ? 'good' : (tone === 'info' ? 'info' : 'bad');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.className = 'hidden';
    }, tone === 'good' ? 2400 : 3800);
  }

  window.KAMPAI_BRIDGE_OUT = {
    onHud: function (d) {
      const prevScore = lastScore;
      updateHudDisplay(d);
      if (lastScore > prevScore) {
        const sc = $('score-container');
        if (sc) {
          sc.classList.add('pop');
          setTimeout(function () { sc.classList.remove('pop'); }, 140);
        }
      }
      // Deduplicated fallback for pre-export .pck builds that do not emit onScoreReport yet
      reportScoreToVersus(lastScore, lastCorrect);
      syncVersusOpponents();
    },
    onScoreReport: function (d) {
      if (d && typeof d === 'object') {
        const s = d.score != null ? (Number(d.score) || 0) : lastScore;
        const c = d.correct != null ? (Number(d.correct) || 0) : lastCorrect;
        lastScore = s;
        lastCorrect = c;
        if (d.wrong != null) lastWrong = Number(d.wrong) || 0;
        reportScoreToVersus(s, c);
      }
      syncVersusOpponents();
    },
    onToast: function (d) {
      const isGood = d.tone ? d.tone === 'good' : !!d.good;
      const tone = d.tone || (isGood ? 'good' : 'bad');
      showToast(d.message || '', tone);
      KAMPAI.sound.fxFlash(isGood);
      if (d.speakWord) {
        KAMPAI.sound.speak(String(d.speakWord), 'th-TH', true);
      }
    },
    onRoundEnd: function (d) {
      lastScore = Number(d.score) || 0;
      lastCorrect = Number(d.correct) || 0;
      lastWrong = Number(d.wrong) || 0;
      lastLives = typeof d.lives === 'number' ? d.lives : 0;
      const won = d.wonAll != null ? !!d.wonAll : !!d.won;
      endGame(won, false);
    }
  };

  // ── KampaiOrient ──
  KampaiOrient.init({
    prefer: CFG.ORIENTATION || 'landscape',
    lockOnStart: !!CFG.LOCK_ORIENTATION_ON_START,
    overlayLandscape: 'กรุณาหมุนเครื่องเป็น<b>แนวนอน</b><br>มาริโอตะลุยคำไทยเล่นถนัดที่สุดในแนวนอน',
    overlayPortrait: 'กรุณาหมุนเครื่องเป็น<b>แนวตั้ง</b>',
    onPauseChange: function (paused) {
      window.KAMPAI_BRIDGE_IN.paused = gameActive ? (pauseOpen || !!paused) : !!paused;
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stopSpeakSafe();
      if (gameActive && !pauseOpen) {
        window.togglePause(true);
      } else if (!gameActive) {
        window.KAMPAI_BRIDGE_IN.paused = true;
      }
    } else if (!gameActive) {
      window.KAMPAI_BRIDGE_IN.paused = KampaiOrient.isPaused();
    }
  });

  window.addEventListener('beforeunload', function () {
    stopSpeakSafe();
    stopRivalSync();
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
    if (vs && typeof vs.leave === 'function') vs.leave();
  });

  // ── Touch Controls ──
  function updateTouchVisibility() {
    const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.innerWidth < 900;
    document.body.classList.toggle('show-touch', isTouchDevice);
  }
  updateTouchVisibility();
  window.addEventListener('resize', updateTouchVisibility);

  function bindTouchBtn(id, onDown, onUp) {
    const el = $(id);
    if (!el) return;
    const down = function (e) { e.preventDefault(); el.classList.add('active'); onDown(); };
    const up = function (e) { if (e) e.preventDefault(); el.classList.remove('active'); onUp(); };
    el.addEventListener('pointerdown', down, { passive: false });
    el.addEventListener('pointerup', up, { passive: false });
    el.addEventListener('pointercancel', up, { passive: false });
    el.addEventListener('pointerleave', up, { passive: false });
  }
  bindTouchBtn('tbtn-left', function () { window.KAMPAI_BRIDGE_IN.tLeft = true; }, function () { window.KAMPAI_BRIDGE_IN.tLeft = false; });
  bindTouchBtn('tbtn-right', function () { window.KAMPAI_BRIDGE_IN.tRight = true; }, function () { window.KAMPAI_BRIDGE_IN.tRight = false; });
  bindTouchBtn('tbtn-jump', function () {
    if (!window.KAMPAI_BRIDGE_IN.tJump) window.KAMPAI_BRIDGE_IN.tJumpJust = true;
    window.KAMPAI_BRIDGE_IN.tJump = true;
  }, function () {
    window.KAMPAI_BRIDGE_IN.tJump = false;
  });

  // ── Menus & Leaderboard ──
  function renderPlayer() {
    const s = KAMPAI.student;
    const st = KAMPAI.stats;
    if (!s) return;
    const chip = $('player-chip');
    if (!chip) return;
    const av = s.photoUrl
      ? '<img src="' + s.photoUrl + '" alt="" style="object-fit:cover">'
      : '<div class="pc-init">' + (s.displayName || '?')[0] + '</div>';
    const best = st ? ' · <span class="pc-best">สถิติ ' + (st.personalBest || 0).toLocaleString() + '</span>' : '';
    chip.innerHTML = av + '<span>' + s.displayName + best + '</span>';
    chip.style.display = 'flex';
  }

  function renderMyStats() {
    const st = KAMPAI.stats;
    if (!st) return;
    const bestEl = $('ms-best');
    const playsEl = $('ms-plays');
    const boxEl = $('my-stats');
    if (bestEl) bestEl.innerText = (st.personalBest || 0).toLocaleString();
    if (playsEl) playsEl.innerText = (st.playsCount || 0).toLocaleString();
    if (boxEl) boxEl.style.display = 'flex';
  }

  function renderLeaderboard(listId) {
    const el = $(listId);
    if (!el) return;
    const rows = KAMPAI.leaderboard || [];
    if (!rows.length) {
      el.innerHTML = '<li class="lb-loading">ยังไม่มีผู้เล่น — เป็นคนแรกสิ!</li>';
      return;
    }
    const medals = ['🥇', '🥈', '🥉'];
    el.innerHTML = rows.slice(0, 5).map(function (r) {
      const av = r.photoUrl
        ? '<img class="lb-avatar" src="' + r.photoUrl + '" alt="" style="width:32px;height:32px;border-radius:50%;object-fit:cover">'
        : '';
      return '<li class="' + (r.isMe ? 'is-me' : '') + '">' +
        '<span>' + (medals[r.rank - 1] || r.rank) + '</span>' + av +
        '<span>' + r.displayName + (r.isMe ? ' (คุณ)' : '') + ' · ' + (r.personalBest || 0).toLocaleString() + '</span>' +
      '</li>';
    }).join('');
  }

  function bootMenu() {
    const tips = $('tips-list');
    if (tips && !tips.children.length) {
      (DATA.tips || []).forEach(function (t) {
        const li = document.createElement('li');
        li.textContent = t;
        tips.appendChild(li);
      });
    }
  }

  KAMPAI.onReady(function () {
    renderPlayer();
    renderMyStats();
    renderLeaderboard('score-list');
  });
  bootMenu();
  updateHudDisplay({ score: 0, correct: 0, wrong: 0, lives: CFG.LIVES, maxLives: CFG.MAX_LIVES, stageName: 'ด่าน 1-1: ทุ่งคำวิสรรชนีย์' });

  // ── Boot Shared Godot 4.4.1 Engine ──
  function bootGodotEngine(onReady) {
    return window.KampaiGodot.boot({
      canvas: $('godot-canvas'),
      mainPack: 'godot/thai_mario.pck',
      loadingEl: $('godot-loading'),
      progressEl: $('godot-progress'),
      autoPause: false,
      onReady: onReady,
      onError: function (err) {
        showToast('⚠️ โหลด Godot Web ไม่สำเร็จ: ' + (err && err.message ? err.message : err), 'bad');
      }
    });
  }

  function triggerGodotRound(seedVal) {
    syncSettingsUI();
    window.KAMPAI_BRIDGE_IN.seed = seedVal;
    window.KAMPAI_BRIDGE_IN.mode = roundMode === 'versus_local' ? 'online' : roundMode;
    window.KAMPAI_BRIDGE_IN.paused = false;
    window.KAMPAI_BRIDGE_IN.sfxOn = readSfxFlag();
    window.KAMPAI_BRIDGE_IN.bgmOn = readBgmFlag();
    window.KAMPAI_BRIDGE_IN.startSeq += 1;
    const canvas = $('godot-canvas');
    if (canvas) canvas.focus();
  }

  // ── KampaiVersus ──
  const vs = window.KampaiVersus ? KampaiVersus.create({
    duration: CFG.TIME_SECONDS,
    title: 'มาริโอตะลุยคำไทย',
    rankBy: 'score',
    onPlay: function (opts) {
      rivalCacheKey = '';
      const mode = (opts && opts.mode === 'local') ? 'versus_local' : 'online';
      startGame(opts && opts.rng ? opts.rng : Math.random, mode);
    },
    onEnd: function () {
      fromVersusEnd = true;
      endGame(false, true);
    },
    onOpponent: function () {
      syncVersusOpponents();
    }
  }) : null;

  window.openVersus = function () {
    if (vs) vs.openMenu();
  };

  window.goHomeSafe = function () {
    stopSpeakSafe();
    stopRivalSync();
    if (vs && typeof vs.leave === 'function') vs.leave();
    KAMPAI.goHome();
  };

  function calcStars(s) {
    const t = CFG.STAR_THRESHOLDS || [600, 1500, 2600];
    if (s >= t[2]) return 3;
    if (s >= t[1]) return 2;
    if (s >= t[0]) return 1;
    return 0;
  }

  window.startGame = function (rngOpt, modeOpt) {
    if (!KampaiOrient.canStart()) return;
    const rand = typeof rngOpt === 'function' ? rngOpt : Math.random;
    const seedVal = Math.max(1, Math.floor(rand() * 2147483647));

    roundMode = (modeOpt === 'online' || modeOpt === 'versus_local') ? modeOpt : 'normal';
    fromVersusEnd = false;
    pauseOpen = false;
    gameActive = true;
    lastReportedScore = -1;
    lastReportedCorrect = -1;
    rivalCacheKey = '';
    stopSpeakSafe();
    stopRivalSync();
    window.KAMPAI_BRIDGE_IN.opponents = [];
    if ($('pause-modal')) $('pause-modal').classList.add('hidden');
    if ($('rival-strip')) {
      $('rival-strip').classList.add('hidden');
      $('rival-strip').textContent = '';
    }

    KAMPAI.beginRound();
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
    KampaiOrient.notifyGameStart();
    KampaiOrient.setPlaying(true);

    if (roundMode === 'online') {
      syncVersusOpponents();
      rivalSyncTimer = setInterval(syncVersusOpponents, 500);
    }

    document.body.classList.add('is-playing');
    if ($('blocker')) $('blocker').style.display = 'none';
    if ($('gameover-screen')) $('gameover-screen').style.display = 'none';
    updateHudDisplay({ score: 0, correct: 0, wrong: 0, lives: CFG.LIVES, maxLives: CFG.MAX_LIVES, stageName: 'ด่าน 1-1: ทุ่งคำวิสรรชนีย์' });

    bootGodotEngine(function () {
      if (!gameActive) return;
      triggerGodotRound(seedVal);
    }).catch(function () {});
  };

  window.endGame = function (wonAll, fromVersus) {
    if (fromVersus) fromVersusEnd = true;
    if (!gameActive && !fromVersus) return;
    gameActive = false;
    pauseOpen = false;
    stopSpeakSafe();
    stopRivalSync();
    releaseTouchState();
    window.KAMPAI_BRIDGE_IN.paused = true;
    window.KAMPAI_BRIDGE_IN.opponents = [];
    if ($('pause-modal')) $('pause-modal').classList.add('hidden');
    if ($('rival-strip')) {
      $('rival-strip').classList.add('hidden');
      $('rival-strip').textContent = '';
    }
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
    document.body.classList.remove('is-playing');
    KampaiOrient.setPlaying(false);

    if (fromVersus || fromVersusEnd) return;
    if (vs && (roundMode === 'online' || roundMode === 'versus_local') && vs.finish(lastScore, { correct: lastCorrect })) {
      return;
    }

    const stars = calcStars(lastScore);
    KAMPAI.submitScore(lastScore, {
      mode: 'normal',
      stars: stars,
      correct: lastCorrect,
      wrong: lastWrong
    });

    const goTitle = $('go-title');
    if (goTitle) goTitle.textContent = wonAll ? '🏆 พิชิตครบ 3 ด่าน!' : 'จบการผจญภัย!';
    const goSummary = $('go-summary');
    if (goSummary) {
      goSummary.textContent = 'เก็บคำถูก ' + lastCorrect + ' คำ · พลาด ' + lastWrong + ' ครั้ง · หัวใจเหลือ ' + lastLives + '/' + CFG.MAX_LIVES;
    }
    $('final-score').innerText = lastScore.toLocaleString();
    $('go-stars').innerText = '☆☆☆'.split('').map(function (_s, i) {
      return i < stars ? '★' : '☆';
    }).join('');
    $('gameover-screen').style.display = 'flex';
    renderLeaderboard('score-list-gameover');
  };

  window.finishForTest = function () {
    if (!gameActive) window.startGame();
    endGame(false, false);
  };

  window.restartGame = function () {
    stopSpeakSafe();
    stopRivalSync();
    if (vs && typeof vs.leave === 'function') vs.leave();
    if ($('pause-modal')) $('pause-modal').classList.add('hidden');
    if ($('gameover-screen')) $('gameover-screen').style.display = 'none';
    window.startGame();
  };
})();
