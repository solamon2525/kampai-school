/* game.js — เรือสำเภาท่องสยาม (Godot 4.4.1 Shared WASM + _shared v2 bridge, Pause/A11y, TTS, seeded KampaiVersus & #rival-strip) */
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
  function writeStoredBool(key, val) { try { localStorage.setItem(key, val ? '1' : '0'); } catch (_) {} }

  // ── Shared bridge state preserving KampaiGodot.createBridgeState synced defaults ──
  window.KAMPAI_GODOT_READY = false;
  window.KAMPAI_BRIDGE_IN = window.KampaiGodot.createBridgeState({
    startSeq: 0,
    seed: 1337,
    mode: 'normal',
    paused: true,
    sfxOn: readSfxFlag(),
    bgmOn: readBgmFlag(),
    opponents: [],
    tLeft: false,
    tRight: false,
    tUp: false,
    tDown: false,
    tAction: false,
    actionSeq: 0,
    choiceSeq: 0,
    choiceIdx: -1
  });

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

  function syncSettingsUI() {
    const b = window.KAMPAI_BRIDGE_IN;
    const bgmPct = Math.round(Math.max(0, Math.min(1, Number(b.bgmVol != null ? b.bgmVol : 0.8))) * 100);
    const sfxPct = Math.round(Math.max(0, Math.min(1, Number(b.sfxVol != null ? b.sfxVol : 1))) * 100);
    if ($('vol-bgm')) $('vol-bgm').value = String(bgmPct);
    if ($('vol-sfx')) $('vol-sfx').value = String(sfxPct);
    if ($('chk-reduce-shake')) $('chk-reduce-shake').checked = !!b.reduceShake;
    if ($('chk-reduce-flash')) $('chk-reduce-flash').checked = !!b.reduceFlash;
  }
  syncSettingsUI();

  window.onVolumeChange = function () {
    const bv = $('vol-bgm') ? Math.max(0, Math.min(100, Number($('vol-bgm').value) || 0)) : 80;
    const sv = $('vol-sfx') ? Math.max(0, Math.min(100, Number($('vol-sfx').value) || 0)) : 100;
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
    window.KAMPAI_BRIDGE_IN.reduceShake = rs;
    window.KAMPAI_BRIDGE_IN.reduceFlash = rf;
    writeStoredBool('kampai_reduce_shake', rs);
    writeStoredBool('kampai_reduce_flash', rf);
    if (window.KampaiJuice && KampaiJuice.settings && typeof KampaiJuice.settings.set === 'function') {
      KampaiJuice.settings.set({ reduceShake: rs, reduceFlash: rf });
    }
  };

  function stopSpeakSafe() {
    if (KAMPAI.sound && typeof KAMPAI.sound.stopSpeak === 'function') KAMPAI.sound.stopSpeak();
  }

  function showPckNotice(msg) {
    const el = $('pck-notice');
    if (!el) return;
    if (!msg) {
      el.classList.add('hidden');
      el.textContent = '';
      return;
    }
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function releaseTouchState() {
    window.KAMPAI_BRIDGE_IN.tLeft = false;
    window.KAMPAI_BRIDGE_IN.tRight = false;
    window.KAMPAI_BRIDGE_IN.tUp = false;
    window.KAMPAI_BRIDGE_IN.tDown = false;
    window.KAMPAI_BRIDGE_IN.tAction = false;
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
    window.KAMPAI_BRIDGE_IN.paused = pauseOpen || !gameActive;
    const modal = $('pause-modal');
    if (modal) modal.classList.toggle('hidden', !pauseOpen);
    if (!pauseOpen && $('godot-canvas')) $('godot-canvas').focus();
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

    if ($('score-value')) $('score-value').textContent = String(lastScore);
    if ($('ports-count')) $('ports-count').textContent = String(lastCorrect);
    if ($('hud-center') && d.stageName) $('hud-center').textContent = String(d.stageName);
    if ($('sail-container')) {
      const maxL = Number(d.maxLives) || CFG.MAX_LIVES;
      let sails = '';
      for (let i = 0; i < maxL; i++) sails += i < lastLives ? '⛵' : '▫️';
      $('sail-container').textContent = sails;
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
      updateHudDisplay(d || {});
      if (lastScore > prevScore) {
        const sc = $('score-container');
        if (sc) {
          sc.classList.add('pop');
          setTimeout(function () { sc.classList.remove('pop'); }, 140);
        }
      }
      reportScoreToVersus(lastScore, lastCorrect);
      syncVersusOpponents();
    },
    onScoreReport: function (d) {
      if (d && typeof d === 'object') {
        lastScore = d.score != null ? (Number(d.score) || 0) : lastScore;
        lastCorrect = d.correct != null ? (Number(d.correct) || 0) : lastCorrect;
        if (d.wrong != null) lastWrong = Number(d.wrong) || 0;
        reportScoreToVersus(lastScore, lastCorrect);
      }
      syncVersusOpponents();
    },
    onToast: function (d) {
      if (!d) return;
      const isGood = d.tone ? d.tone === 'good' : !!d.good;
      const tone = d.tone || (isGood ? 'good' : 'bad');
      showToast(String(d.message || ''), tone);
      if (tone !== 'info' && KAMPAI.sound && typeof KAMPAI.sound.fxFlash === 'function') KAMPAI.sound.fxFlash(isGood);
      if (d.speakWord && KAMPAI.sound && typeof KAMPAI.sound.speak === 'function') {
        KAMPAI.sound.speak(String(d.speakWord), 'th-TH', true);
      }
    },
    onRoundEnd: function (d) {
      if (d) {
        lastScore = Number(d.score) || 0;
        lastCorrect = Number(d.correct) || 0;
        lastWrong = Number(d.wrong) || 0;
        lastLives = typeof d.lives === 'number' ? d.lives : 0;
      }
      endGame(!!(d && (d.wonAll != null ? d.wonAll : d.won)), false);
    }
  };

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stopSpeakSafe();
      if (gameActive && !pauseOpen) window.togglePause(true);
      else window.KAMPAI_BRIDGE_IN.paused = true;
    } else if (!gameActive) {
      window.KAMPAI_BRIDGE_IN.paused = true;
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
  bindTouchBtn('tbtn-up', function () { window.KAMPAI_BRIDGE_IN.tUp = true; }, function () { window.KAMPAI_BRIDGE_IN.tUp = false; });
  bindTouchBtn('tbtn-down', function () { window.KAMPAI_BRIDGE_IN.tDown = true; }, function () { window.KAMPAI_BRIDGE_IN.tDown = false; });
  bindTouchBtn('tbtn-action', function () {
    window.KAMPAI_BRIDGE_IN.tAction = true;
    window.KAMPAI_BRIDGE_IN.actionSeq += 1;
  }, function () {
    window.KAMPAI_BRIDGE_IN.tAction = false;
  });

  // ── XSS-safe UI renderers ──
  function renderPlayer() {
    const s = KAMPAI.student;
    const st = KAMPAI.stats;
    const chip = $('player-chip');
    if (!s || !chip) return;
    chip.textContent = '';
    if (s.photoUrl) {
      const img = document.createElement('img');
      img.src = String(s.photoUrl);
      img.alt = '';
      chip.appendChild(img);
    } else {
      const init = document.createElement('div');
      init.className = 'pc-init';
      init.textContent = String(s.displayName || '?').charAt(0);
      chip.appendChild(init);
    }
    const label = document.createElement('span');
    label.textContent = String(s.displayName || '') + (st ? ' · สถิติ ' + (st.personalBest || 0).toLocaleString() : '');
    chip.appendChild(label);
    chip.style.display = 'flex';
  }

  function renderMyStats() {
    const st = KAMPAI.stats;
    if (!st) return;
    if ($('ms-best')) $('ms-best').textContent = (st.personalBest || 0).toLocaleString();
    if ($('ms-plays')) $('ms-plays').textContent = (st.playsCount || 0).toLocaleString();
    if ($('my-stats')) $('my-stats').style.display = 'flex';
  }

  function renderLeaderboard(listId) {
    const el = $(listId);
    if (!el) return;
    el.textContent = '';
    const rows = KAMPAI.leaderboard || [];
    if (!rows.length) {
      const empty = document.createElement('li');
      empty.className = 'lb-loading';
      empty.textContent = 'ยังไม่มีผู้เล่น — เป็นคนแรกสิ!';
      el.appendChild(empty);
      return;
    }
    const medals = ['🥇', '🥈', '🥉'];
    rows.slice(0, 5).forEach(function (r) {
      const li = document.createElement('li');
      if (r.isMe) li.className = 'is-me';
      const rank = document.createElement('span');
      rank.textContent = String(medals[r.rank - 1] || r.rank);
      li.appendChild(rank);
      const txt = document.createElement('span');
      txt.textContent = String(r.displayName || '') + (r.isMe ? ' (คุณ)' : '') + ' · ' + (r.personalBest || 0).toLocaleString();
      li.appendChild(txt);
      el.appendChild(li);
    });
  }

  function bootMenu() {
    if ($('game-title') && DATA.title) $('game-title').textContent = DATA.title;
    if ($('game-subtitle') && DATA.subtitle) $('game-subtitle').textContent = DATA.subtitle;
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
  updateHudDisplay({ score: 0, correct: 0, wrong: 0, lives: CFG.LIVES, maxLives: CFG.MAX_LIVES, stageName: 'องก์ที่ 1: แผนที่ 6 ภูมิภาคแห่งสยาม' });

  function bootGodotEngine(onReady) {
    return window.KampaiGodot.boot({
      canvas: $('godot-canvas'),
      mainPack: CFG.PCK_PATH,
      loadingEl: $('godot-loading'),
      progressEl: $('godot-progress'),
      autoPause: false,
      onReady: function (engine) {
        showPckNotice('');
        if (onReady) onReady(engine);
      },
      onError: function (err) {
        if ($('kampai-godot-recovery')) return;
        const msg = err && err.message ? err.message : String(err);
        showPckNotice('ยังไม่ได้ส่งออกไฟล์แพ็กเกม (' + CFG.PCK_PATH + ') — Export ด้วย scripts/export-godot-pck.mjs (' + msg + ')');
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
    if ($('godot-canvas')) $('godot-canvas').focus();
  }

  const vs = window.KampaiVersus ? KampaiVersus.create({
    duration: CFG.ONLINE_DURATION || CFG.TIME_SECONDS,
    title: 'เรือสำเภาท่องสยาม',
    rankBy: 'score',
    onPlay: function (opts) {
      rivalCacheKey = '';
      const mode = (opts && opts.mode === 'local') ? 'versus_local' : 'online';
      window.startGame(opts && opts.rng ? opts.rng : Math.random, mode);
    },
    onEnd: function () {
      fromVersusEnd = true;
      window.endGame(false, true);
    },
    onOpponent: function () {
      syncVersusOpponents();
    }
  }) : null;

  window.openVersus = function () { if (vs) vs.openMenu(); };

  window.goHomeSafe = function () {
    stopSpeakSafe();
    stopRivalSync();
    if (vs && typeof vs.leave === 'function') vs.leave();
    KAMPAI.goHome();
  };

  function calcStars(s) {
    const t = CFG.STAR_THRESHOLDS || [900, 1800, 2800];
    if (s >= t[2]) return 3;
    if (s >= t[1]) return 2;
    if (s >= t[0]) return 1;
    return 0;
  }

  window.startGame = function (rngOpt, modeOpt) {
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
    showPckNotice('');
    window.KAMPAI_BRIDGE_IN.opponents = [];
    if ($('pause-modal')) $('pause-modal').classList.add('hidden');
    if ($('rival-strip')) {
      $('rival-strip').classList.add('hidden');
      $('rival-strip').textContent = '';
    }

    KAMPAI.beginRound();
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();

    if (roundMode === 'online') {
      syncVersusOpponents();
      rivalSyncTimer = setInterval(syncVersusOpponents, 500);
    }

    document.body.classList.add('is-playing');
    if ($('blocker')) $('blocker').style.display = 'none';
    if ($('gameover-screen')) $('gameover-screen').style.display = 'none';
    updateHudDisplay({ score: 0, correct: 0, wrong: 0, lives: CFG.LIVES, maxLives: CFG.MAX_LIVES, stageName: 'องก์ที่ 1: แผนที่ 6 ภูมิภาคแห่งสยาม' });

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

    if (fromVersus || fromVersusEnd) {
      if ($('gameover-screen')) $('gameover-screen').style.display = 'none';
      return;
    }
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

    if ($('go-title')) $('go-title').textContent = wonAll ? '🏆 ล่องสำเภาครบ 3 องก์!' : 'จบการเดินเรือ!';
    if ($('go-summary')) {
      $('go-summary').textContent = 'เทียบท่าสำเร็จ ' + lastCorrect + ' ภารกิจ · พลาด ' + lastWrong + ' ครั้ง · ใบเรือเหลือ ' + lastLives + '/' + CFG.MAX_LIVES;
    }
    if ($('kampai-result')) {
      $('kampai-result').textContent = wonAll ? 'ยอดพ่อค้าสำเภาผู้รอบรู้แห่งสยาม!' : 'บันทึกคะแนนรอบนี้เรียบร้อยแล้ว';
    }
    if ($('final-score')) $('final-score').textContent = lastScore.toLocaleString();
    if ($('go-stars')) $('go-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    if ($('gameover-screen')) $('gameover-screen').style.display = 'flex';
    renderLeaderboard('score-list-gameover');
  };

  window.finishForTest = function () {
    if (!gameActive) window.startGame();
    window.endGame(false, false);
  };

  window.restartGame = function () {
    stopSpeakSafe();
    stopRivalSync();
    if (vs && typeof vs.leave === 'function') vs.leave();
    if ($('pause-modal')) $('pause-modal').classList.add('hidden');
    if ($('gameover-screen')) $('gameover-screen').style.display = 'none';
    window.startGame(Math.random, 'normal');
  };
})();
