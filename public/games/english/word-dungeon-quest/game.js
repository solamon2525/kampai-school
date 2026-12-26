/* game.js — Word Dungeon Quest v1.0 (Godot 4.4.1 Shared WASM + _shared v2 bridge, Pause/A11y, Bilingual TTS, Seeded KampaiVersus & #rival-strip) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG;
  var DATA = window.GAME_DATA;
  var $ = function (id) { return document.getElementById(id); };

  KAMPAI.setSlug(CFG.SLUG);
  KAMPAI.sound.defaultBgm(CFG.BGM || 'none');
  KAMPAI.sound.mountToggles();

  function readSfxFlag() { try { return localStorage.getItem('mr_sfx') !== '0'; } catch (_e) { return true; } }
  function readBgmFlag() { try { return localStorage.getItem('mr_bgm') !== '0'; } catch (_e) { return true; } }
  function writeStoredBool(key, val) { try { localStorage.setItem(key, val ? '1' : '0'); } catch (_e) {} }

  // Preserve synced defaults returned by KampaiGodot.createBridgeState (never clobber!)
  window.KAMPAI_GODOT_READY = false;
  var bridgeIn = window.KampaiGodot.createBridgeState({
    startSeq: 0,
    seed: 1337,
    mode: 'normal',
    paused: true,
    opponents: [],
    tLeft: false,
    tRight: false,
    tUp: false,
    tDown: false,
    tAction: false,
    tActionJust: false
  });
  if (!Array.isArray(bridgeIn.opponents)) bridgeIn.opponents = [];
  window.KAMPAI_BRIDGE_IN = bridgeIn;

  var settings = {
    bgmVol: Math.round((typeof bridgeIn.bgmVol === 'number' ? bridgeIn.bgmVol : 0.8) * 100),
    sfxVol: Math.round((typeof bridgeIn.sfxVol === 'number' ? bridgeIn.sfxVol : 1) * 100),
    reduceShake: Boolean(bridgeIn.reduceShake),
    reduceFlash: Boolean(bridgeIn.reduceFlash)
  };

  var lastScore = 0;
  var lastCorrect = 0;
  var lastWrong = 0;
  var lastLives = CFG.LIVES;
  var lastReportedScore = -1;
  var lastReportedCorrect = -1;
  var gameActive = false;
  var pauseOpen = false;
  var roundMode = 'normal';
  var fromVersusEnd = false;
  var toastTimer = null;
  var rivalSyncTimer = null;
  var rivalCacheKey = '';

  function syncSettingsUI() {
    if ($('vol-bgm')) $('vol-bgm').value = String(settings.bgmVol);
    if ($('vol-sfx')) $('vol-sfx').value = String(settings.sfxVol);
    if ($('chk-reduce-shake')) $('chk-reduce-shake').checked = Boolean(settings.reduceShake);
    if ($('chk-reduce-flash')) $('chk-reduce-flash').checked = Boolean(settings.reduceFlash);
    bridgeIn.bgmVol = Math.max(0, Math.min(1, settings.bgmVol / 100));
    bridgeIn.sfxVol = Math.max(0, Math.min(1, settings.sfxVol / 100));
    bridgeIn.reduceShake = Boolean(settings.reduceShake);
    bridgeIn.reduceFlash = Boolean(settings.reduceFlash);
  }
  syncSettingsUI();

  window.onVolumeChange = function () {
    var bv = $('vol-bgm') ? Math.max(0, Math.min(100, Number($('vol-bgm').value) || 0)) : 80;
    var sv = $('vol-sfx') ? Math.max(0, Math.min(100, Number($('vol-sfx').value) || 0)) : 100;
    settings.bgmVol = bv;
    settings.sfxVol = sv;
    bridgeIn.bgmVol = bv / 100;
    bridgeIn.sfxVol = sv / 100;
    try {
      localStorage.setItem('mr_bgm_vol', String(bv / 100));
      localStorage.setItem('mr_sfx_vol', String(sv / 100));
    } catch (_e) {}
    if (KAMPAI.sound && typeof KAMPAI.sound.setBgmVolume === 'function') KAMPAI.sound.setBgmVolume(bv / 100);
    if (KAMPAI.sound && typeof KAMPAI.sound.setSfxVolume === 'function') KAMPAI.sound.setSfxVolume(sv / 100);
  };

  window.onSettingsChange = function () {
    var rs = $('chk-reduce-shake') ? Boolean($('chk-reduce-shake').checked) : false;
    var rf = $('chk-reduce-flash') ? Boolean($('chk-reduce-flash').checked) : false;
    settings.reduceShake = rs;
    settings.reduceFlash = rf;
    bridgeIn.reduceShake = rs;
    bridgeIn.reduceFlash = rf;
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

  function showPckNotice(msg) {
    var el = $('pck-notice');
    if (!el) return;
    if (!msg) { el.classList.add('hidden'); el.textContent = ''; return; }
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function releaseTouchState() {
    bridgeIn.tLeft = false;
    bridgeIn.tRight = false;
    bridgeIn.tUp = false;
    bridgeIn.tDown = false;
    bridgeIn.tAction = false;
    bridgeIn.tActionJust = false;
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
    bridgeIn.paused = pauseOpen;
    var modal = $('pause-modal');
    if (modal) modal.classList.toggle('hidden', !pauseOpen);
    if (!pauseOpen && $('godot-canvas')) $('godot-canvas').focus();
  };

  document.addEventListener('click', function (e) {
    if (e.target && (e.target.id === 'kbtn-sfx' || e.target.id === 'kbtn-bgm')) {
      setTimeout(function () {
        bridgeIn.sfxOn = readSfxFlag();
        bridgeIn.bgmOn = readBgmFlag();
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
    var strip = $('rival-strip');
    var isOnline = gameActive && roundMode === 'online';
    var rawList = (isOnline && vs && typeof vs.opponents === 'function') ? (vs.opponents() || []) : [];
    var safeList = Array.isArray(rawList) ? rawList : [];
    bridgeIn.opponents = safeList;
    if (!strip) return;

    var rivals = safeList.filter(function (o) { return o && !o.me; }).slice(0, 6);
    if (!isOnline || !rivals.length) {
      if (rivalCacheKey !== '') {
        rivalCacheKey = '';
        strip.textContent = '';
      }
      strip.classList.add('hidden');
      return;
    }

    var nextKey = rivals.map(function (o) {
      var val = Math.round(Number(o.v != null ? o.v : o.score) || 0);
      return String(o.id || o.name || '') + ':' + val + ':' + (o.done ? '1' : '0');
    }).join('|');

    if (nextKey !== rivalCacheKey) {
      rivalCacheKey = nextKey;
      strip.textContent = '';
      rivals.forEach(function (o) {
        var chip = document.createElement('span');
        chip.className = 'rival-chip';
        var val = Math.round(Number(o.v != null ? o.v : o.score) || 0);
        var name = o.name ? String(o.name) : 'คู่แข่ง';
        chip.textContent = '🏁 ' + name + ': ' + val.toLocaleString() + (o.done ? ' ✓' : '');
        strip.appendChild(chip);
      });
    }
    strip.classList.remove('hidden');
  }

  function reportScoreToVersus(score, correct) {
    if (!vs || !gameActive) return;
    if (roundMode !== 'online' && roundMode !== 'versus_local') return;
    var s = Math.round(Number(score) || 0);
    var c = Math.max(0, Math.round(Number(correct) || 0));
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
    if ($('word-count')) $('word-count').textContent = String(lastCorrect);
    if ($('hud-center') && d.stageName) $('hud-center').textContent = String(d.stageName);
    var lifeEl = $('life-container');
    if (lifeEl) {
      var maxL = Number(d.maxLives) || CFG.MAX_LIVES;
      var hearts = '';
      for (var i = 0; i < maxL; i++) hearts += i < lastLives ? '❤️' : '🖤';
      lifeEl.textContent = hearts;
    }
  }

  function showToast(text, tone) {
    var el = $('lesson-toast');
    if (!el) return;
    el.textContent = text;
    el.className = tone === 'good' ? 'good' : (tone === 'info' ? 'info' : 'bad');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'hidden'; }, tone === 'good' ? 2400 : 3800);
  }

  window.KAMPAI_BRIDGE_OUT = {
    onHud: function (d) {
      var prevScore = lastScore;
      updateHudDisplay(d || {});
      if (lastScore > prevScore && $('score-container')) {
        $('score-container').classList.add('pop');
        setTimeout(function () { if ($('score-container')) $('score-container').classList.remove('pop'); }, 140);
      }
      reportScoreToVersus(lastScore, lastCorrect);
      syncVersusOpponents();
    },
    onScoreReport: function (d) {
      if (d && typeof d === 'object') {
        var s = d.score != null ? (Number(d.score) || 0) : lastScore;
        var c = d.correct != null ? (Number(d.correct) || 0) : lastCorrect;
        lastScore = s;
        lastCorrect = c;
        if (d.wrong != null) lastWrong = Number(d.wrong) || 0;
        reportScoreToVersus(s, c);
      }
      syncVersusOpponents();
    },
    onToast: function (d) {
      if (!d) return;
      var tone = d.tone || 'info';
      showToast(String(d.message || ''), tone);
      if (tone !== 'info') KAMPAI.sound.fxFlash(tone === 'good');
      // Bilingual readout ONLY after pick or explicit safe audio-clue trigger
      if (d.speakWord && d.speakThai && typeof KAMPAI.sound.speakBilingual === 'function') {
        KAMPAI.sound.speakBilingual(String(d.speakWord), String(d.speakThai), {});
      } else if (d.speakWord && typeof KAMPAI.sound.speak === 'function') {
        KAMPAI.sound.speak(String(d.speakWord), 'en-US', true);
      } else if (d.speakThai && typeof KAMPAI.sound.speak === 'function') {
        KAMPAI.sound.speak(String(d.speakThai), 'th-TH', true);
      }
    },
    onRoundEnd: function (d) {
      if (d) {
        lastScore = Number(d.score) || 0;
        lastCorrect = Number(d.correct) || 0;
        lastWrong = Number(d.wrong) || 0;
        lastLives = typeof d.lives === 'number' ? d.lives : 0;
      }
      endGame(Boolean(d && (d.wonAll != null ? d.wonAll : d.won)), false);
    }
  };

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stopSpeakSafe();
      if (gameActive && !pauseOpen) window.togglePause(true);
      else if (!gameActive) bridgeIn.paused = true;
    } else if (!gameActive) {
      bridgeIn.paused = true;
    }
  });

  window.addEventListener('beforeunload', function () {
    stopSpeakSafe();
    stopRivalSync();
    if (window.KampaiJuice && typeof KampaiJuice.reset === 'function') KampaiJuice.reset();
    if (vs && typeof vs.leave === 'function') vs.leave();
  });

  function updateTouchVisibility() {
    var isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.innerWidth < 900;
    document.body.classList.toggle('show-touch', isTouchDevice);
  }
  updateTouchVisibility();
  window.addEventListener('resize', updateTouchVisibility);

  function bindTouchBtn(id, onDown, onUp) {
    var el = $(id);
    if (!el) return;
    var down = function (e) { e.preventDefault(); el.classList.add('active'); onDown(); };
    var up = function (e) { if (e) e.preventDefault(); el.classList.remove('active'); onUp(); };
    el.addEventListener('pointerdown', down, { passive: false });
    el.addEventListener('pointerup', up, { passive: false });
    el.addEventListener('pointercancel', up, { passive: false });
    el.addEventListener('pointerleave', up, { passive: false });
  }
  bindTouchBtn('tbtn-left', function () { bridgeIn.tLeft = true; }, function () { bridgeIn.tLeft = false; });
  bindTouchBtn('tbtn-right', function () { bridgeIn.tRight = true; }, function () { bridgeIn.tRight = false; });
  bindTouchBtn('tbtn-up', function () { bridgeIn.tUp = true; }, function () { bridgeIn.tUp = false; });
  bindTouchBtn('tbtn-down', function () { bridgeIn.tDown = true; }, function () { bridgeIn.tDown = false; });
  bindTouchBtn('tbtn-action', function () {
    if (!bridgeIn.tAction) bridgeIn.tActionJust = true;
    bridgeIn.tAction = true;
  }, function () {
    bridgeIn.tAction = false;
  });

  // XSS-safe DOM rendering for student chip & leaderboard
  function renderPlayer() {
    var s = KAMPAI.student;
    var st = KAMPAI.stats;
    var chip = $('player-chip');
    if (!s || !chip) return;
    chip.textContent = '';
    if (s.photoUrl) {
      var img = document.createElement('img');
      img.src = String(s.photoUrl);
      img.alt = '';
      chip.appendChild(img);
    } else {
      var init = document.createElement('div');
      init.className = 'pc-init';
      init.textContent = String(s.displayName || '?').charAt(0);
      chip.appendChild(init);
    }
    var label = document.createElement('span');
    label.textContent = String(s.displayName || '') + (st ? ' · สถิติ ' + (st.personalBest || 0).toLocaleString() : '');
    chip.appendChild(label);
    chip.style.display = 'flex';
  }

  function renderMyStats() {
    var st = KAMPAI.stats;
    if (!st) return;
    if ($('ms-best')) $('ms-best').textContent = (st.personalBest || 0).toLocaleString();
    if ($('ms-plays')) $('ms-plays').textContent = (st.playsCount || 0).toLocaleString();
    if ($('my-stats')) $('my-stats').style.display = 'flex';
  }

  function renderLeaderboard(listId) {
    var el = $(listId);
    if (!el) return;
    el.textContent = '';
    var rows = KAMPAI.leaderboard || [];
    if (!rows.length) {
      var empty = document.createElement('li');
      empty.className = 'lb-loading';
      empty.textContent = 'ยังไม่มีผู้เล่น — เป็นคนแรกสิ!';
      el.appendChild(empty);
      return;
    }
    var medals = ['🥇', '🥈', '🥉'];
    rows.slice(0, 5).forEach(function (r) {
      var li = document.createElement('li');
      if (r.isMe) li.className = 'is-me';
      var rank = document.createElement('span');
      rank.textContent = String(medals[r.rank - 1] || r.rank);
      li.appendChild(rank);
      if (r.photoUrl) {
        var av = document.createElement('img');
        av.className = 'lb-avatar';
        av.src = String(r.photoUrl);
        av.alt = '';
        li.appendChild(av);
      }
      var name = document.createElement('span');
      name.textContent = String(r.displayName || '') + (r.isMe ? ' (คุณ)' : '') + ' · ' + (r.personalBest || 0).toLocaleString();
      li.appendChild(name);
      el.appendChild(li);
    });
  }

  function bootMenu() {
    if ($('game-title') && DATA.title) $('game-title').textContent = DATA.title;
    if ($('game-subtitle') && DATA.subtitle) $('game-subtitle').textContent = DATA.subtitle;
    var tips = $('tips-list');
    if (tips && !tips.children.length) {
      (DATA.tips || []).forEach(function (t) {
        var li = document.createElement('li');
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
  updateHudDisplay({ score: 0, correct: 0, wrong: 0, lives: CFG.LIVES, maxLives: CFG.MAX_LIVES, stageName: 'Act 1: Whispering Crypt' });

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
        var msg = err && err.message ? err.message : String(err);
        showPckNotice('ยังไม่ได้ส่งออกไฟล์แพ็กเกม (' + CFG.PCK_PATH + ') — Export ด้วย node scripts/export-godot-pck.mjs --project godot-projects/word-dungeon-quest --out public/games/english/word-dungeon-quest/' + CFG.PCK_PATH + ' (' + msg + ')');
      }
    });
  }

  function triggerGodotRound(seedVal) {
    syncSettingsUI();
    bridgeIn.seed = seedVal;
    bridgeIn.mode = roundMode === 'versus_local' ? 'online' : roundMode;
    bridgeIn.paused = false;
    bridgeIn.sfxOn = readSfxFlag();
    bridgeIn.bgmOn = readBgmFlag();
    bridgeIn.startSeq += 1;
    if ($('godot-canvas')) $('godot-canvas').focus();
  }

  var vs = window.KampaiVersus ? KampaiVersus.create({
    duration: CFG.ONLINE_DURATION || CFG.TIME_SECONDS,
    title: CFG.TITLE,
    rankBy: 'score',
    onPlay: function (opts) {
      rivalCacheKey = '';
      var mode = (opts && opts.mode === 'local') ? 'versus_local' : 'online';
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

  window.openVersus = function () { if (vs) vs.openMenu(); };

  window.goHomeSafe = function () {
    stopSpeakSafe();
    stopRivalSync();
    if (vs && typeof vs.leave === 'function') vs.leave();
    KAMPAI.goHome();
  };

  function calcStars(s) {
    var t = CFG.STAR_THRESHOLDS || [500, 1100, 1600];
    if (s >= t[2]) return 3;
    if (s >= t[1]) return 2;
    if (s >= t[0]) return 1;
    return 0;
  }

  window.startGame = function (rngOpt, modeOpt) {
    var rand = typeof rngOpt === 'function' ? rngOpt : Math.random;
    var seedVal = Math.max(1, Math.floor(rand() * 2147483647));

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
    bridgeIn.opponents = [];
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
    updateHudDisplay({ score: 0, correct: 0, wrong: 0, lives: CFG.LIVES, maxLives: CFG.MAX_LIVES, stageName: 'Act 1: Whispering Crypt' });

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
    bridgeIn.paused = true;
    bridgeIn.opponents = [];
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

    var stars = calcStars(lastScore);
    KAMPAI.submitScore(lastScore, {
      mode: 'normal',
      stars: stars,
      correct: lastCorrect,
      wrong: lastWrong,
      won: Boolean(wonAll)
    });

    if ($('go-title')) $('go-title').textContent = wonAll ? '🏆 ปราบ Grammar Boss สำเร็จ!' : 'จบการผจญภัย!';
    if ($('go-summary')) {
      $('go-summary').textContent = 'ถอดรหัสถูก ' + lastCorrect + ' รูน · พลาด ' + lastWrong + ' ครั้ง · พลังชีวิตเหลือ ' + lastLives + '/' + CFG.MAX_LIVES;
    }
    if ($('kampai-result')) {
      $('kampai-result').textContent = wonAll ? '✨ พิชิตดันเจียนครบทั้ง 3 องก์!' : 'บันทึกคะแนนรอบนี้เรียบร้อยแล้ว';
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
