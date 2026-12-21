/* game.js — Godot 4.4.1 Shared WASM wrapper template (KAMPAI SDK + KampaiJuice + KampaiVersus + Pause/Settings) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG;
  var DATA = window.GAME_DATA;
  var $ = function (id) { return document.getElementById(id); };

  KAMPAI.setSlug(CFG.SLUG);
  KAMPAI.sound.defaultBgm(CFG.BGM || 'adventure');
  KAMPAI.sound.mountToggles();

  // Create synced bridge state (reads sfxOn/bgmOn/sfxVol/bgmVol/reduceShake/reduceFlash)
  var bridgeIn = KampaiGodot.createBridgeState({
    mode: 'normal',
    seed: 1337,
    paused: true,
    startSeq: 0,
  });
  window.KAMPAI_BRIDGE_IN = bridgeIn;
  if (typeof window.KAMPAI_BRIDGE_OUT === 'undefined') window.KAMPAI_BRIDGE_OUT = null;

  var gameActive = false;
  var ended = false;
  var pauseOpen = false;
  var pollTimer = null;
  var roundMode = 'normal';
  var lastOut = { score: 0, correct: 0, wrong: 0, streak: 0, remaining: CFG.DURATION_SEC, gameOver: false, won: false };

  function syncSettingsUI() {
    var jSet = KampaiJuice.settings && typeof KampaiJuice.settings.get === 'function' ? KampaiJuice.settings.get() : { reduceShake: false, reduceFlash: false };
    var bgmVol = typeof KAMPAI.sound.getBgmVolume === 'function' ? KAMPAI.sound.getBgmVolume() : bridgeIn.bgmVol;
    var sfxVol = typeof KAMPAI.sound.getSfxVolume === 'function' ? KAMPAI.sound.getSfxVolume() : bridgeIn.sfxVol;
    if ($('vol-bgm')) $('vol-bgm').value = String(Math.round((bgmVol != null ? bgmVol : 0.8) * 100));
    if ($('vol-sfx')) $('vol-sfx').value = String(Math.round((sfxVol != null ? sfxVol : 1) * 100));
    if ($('chk-reduce-shake')) $('chk-reduce-shake').checked = Boolean(jSet.reduceShake);
    if ($('chk-reduce-flash')) $('chk-reduce-flash').checked = Boolean(jSet.reduceFlash);
    bridgeIn.bgmVol = bgmVol != null ? bgmVol : 0.8;
    bridgeIn.sfxVol = sfxVol != null ? sfxVol : 1;
    bridgeIn.reduceShake = Boolean(jSet.reduceShake);
    bridgeIn.reduceFlash = Boolean(jSet.reduceFlash);
  }
  syncSettingsUI();

  function applyAudioAndJuiceSettings() {
    var bgmVol = $('vol-bgm') ? Math.max(0, Math.min(1, Number($('vol-bgm').value) / 100)) : 0.8;
    var sfxVol = $('vol-sfx') ? Math.max(0, Math.min(1, Number($('vol-sfx').value) / 100)) : 1;
    var reduceShake = $('chk-reduce-shake') ? Boolean($('chk-reduce-shake').checked) : false;
    var reduceFlash = $('chk-reduce-flash') ? Boolean($('chk-reduce-flash').checked) : false;
    if (typeof KAMPAI.sound.setBgmVolume === 'function') KAMPAI.sound.setBgmVolume(bgmVol);
    if (typeof KAMPAI.sound.setSfxVolume === 'function') KAMPAI.sound.setSfxVolume(sfxVol);
    if (KampaiJuice.settings && typeof KampaiJuice.settings.set === 'function') KampaiJuice.settings.set({ reduceShake: reduceShake, reduceFlash: reduceFlash });
    bridgeIn.bgmVol = bgmVol;
    bridgeIn.sfxVol = sfxVol;
    bridgeIn.reduceShake = reduceShake;
    bridgeIn.reduceFlash = reduceFlash;
  }

  function renderPlayer() {
    var s = KAMPAI.student, st = KAMPAI.stats, chip = $('player-chip');
    if (!s || !chip) return;
    chip.textContent = s.displayName + (st ? ' · สถิติ ' + (st.personalBest || 0) : '');
    chip.hidden = false;
  }
  function renderMyStats() {
    var st = KAMPAI.stats, wrap = $('my-stats');
    if (!st || !wrap) return;
    $('ms-best').textContent = (st.personalBest || 0).toLocaleString();
    $('ms-plays').textContent = (st.playsCount || 0).toLocaleString();
    wrap.hidden = false;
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
      var name = document.createElement('span');
      name.style.flex = '1';
      name.textContent = String(r.displayName || '') + (r.isMe ? ' (คุณ)' : '');
      var best = document.createElement('b');
      best.textContent = (r.personalBest || 0).toLocaleString();
      li.appendChild(rank);
      li.appendChild(name);
      li.appendChild(best);
      el.appendChild(li);
    });
  }
  function renderTips() {
    var list = $('tips-list');
    if (!list) return;
    list.innerHTML = '';
    (DATA.tips || []).forEach(function (tip) {
      var li = document.createElement('li');
      li.textContent = '• ' + tip;
      list.appendChild(li);
    });
  }
  if ($('game-title')) $('game-title').textContent = DATA.title || CFG.TITLE;
  if ($('game-subtitle')) $('game-subtitle').textContent = CFG.SUBTITLE;
  renderTips();
  KAMPAI.onReady(function () {
    renderPlayer();
    renderMyStats();
    renderLeaderboard('score-list');
  });

  function formatTime(sec) {
    var s = Math.max(0, Math.floor(sec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function showPckNotice(message) {
    var el = $('pck-notice');
    if (!el) return;
    if (!message) { el.classList.add('hidden'); el.textContent = ''; return; }
    el.textContent = message;
    el.classList.remove('hidden');
  }

  function togglePause(force) {
    pauseOpen = typeof force === 'boolean' ? force : !pauseOpen;
    if (pauseOpen) syncSettingsUI();
    bridgeIn.paused = pauseOpen || !gameActive;
    if ($('pause-modal')) $('pause-modal').classList.toggle('hidden', !pauseOpen);
  }

  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }
  function startPolling() {
    stopPolling();
    pollTimer = setInterval(function () {
      if (!gameActive || ended) return;
      var out = window.KAMPAI_BRIDGE_OUT;
      if (!out || typeof out !== 'object') return;
      var nextScore = Number(out.score) || 0;
      var nextWrong = Number(out.wrong) || 0;
      var nextStreak = Number(out.streak) || 0;
      if (nextScore > lastOut.score) {
        KampaiJuice.feedback('medium', { x: window.innerWidth / 2, y: 80, text: '+' + (nextScore - lastOut.score), color: '#facc15', targetEl: $('score-value') });
        if (vs) vs.report(Math.round(nextScore), { correct: Number(out.correct) || 0 });
      } else if (nextWrong > lastOut.wrong) {
        KampaiJuice.feedback('small', { x: window.innerWidth / 2, y: 80, color: '#fb7185' });
      }
      lastOut.score = nextScore;
      lastOut.correct = Number(out.correct) || 0;
      lastOut.wrong = nextWrong;
      lastOut.streak = nextStreak;
      if ($('score-value')) $('score-value').textContent = String(Math.round(nextScore));
      if ($('timer-value') && out.remaining != null) $('timer-value').textContent = formatTime(Number(out.remaining));
      if ($('streak-pill') && $('streak-value')) {
        $('streak-value').textContent = String(nextStreak);
        $('streak-pill').hidden = nextStreak < 2;
      }
      if (out.gameOver) finishGame(false, Boolean(out.won));
    }, 120);
  }

  var vs = (CFG.ENABLE_ONLINE && window.KampaiVersus) ? window.KampaiVersus.create({
    duration: CFG.ONLINE_DURATION || CFG.DURATION_SEC,
    title: CFG.TITLE,
    rankBy: 'score',
    onPlay: function (info) { startGame('online', info && info.rng); },
    onEnd: function () { finishGame(true, false); },
  }) : null;

  function bootGodot(onReady) {
    return KampaiGodot.boot({
      canvas: $('godot-canvas'),
      mainPack: CFG.PCK_PATH,
      loadingEl: $('godot-loading'),
      progressEl: $('godot-progress'),
      onReady: function (engine) {
        showPckNotice('');
        if (onReady) onReady(engine);
      },
      onError: function (err) {
        if ($('kampai-godot-recovery')) return;
        var msg = err && err.message ? err.message : String(err);
        showPckNotice('ยังไม่ได้ส่งออกไฟล์แพ็กเกม (' + CFG.PCK_PATH + ') หรือเปิด WebGL2 ไม่ได้ — Export ด้วย scripts/export-godot-pck.mjs (' + msg + ')');
      },
    });
  }

  function startGame(modeOpt, rngOpt) {
    roundMode = modeOpt === 'online' ? 'online' : 'normal';
    gameActive = true;
    ended = false;
    pauseOpen = false;
    lastOut = { score: 0, correct: 0, wrong: 0, streak: 0, remaining: CFG.DURATION_SEC, gameOver: false, won: false };
    window.KAMPAI_BRIDGE_OUT = null;
    showPckNotice('');

    KAMPAI.beginRound();
    KampaiJuice.reset();
    KAMPAI.sound.unlock();
    KAMPAI.sound.defaultBgm(CFG.BGM || 'adventure');
    KAMPAI.sound.bgmStart(CFG.BGM || 'adventure');

    $('blocker').classList.add('hidden');
    $('gameover-screen').classList.add('hidden');
    $('pause-modal').classList.add('hidden');
    $('hud-bar').classList.remove('hidden');
    if ($('score-value')) $('score-value').textContent = '0';
    if ($('timer-value')) $('timer-value').textContent = formatTime(CFG.DURATION_SEC);
    if ($('streak-pill')) $('streak-pill').hidden = true;

    var seed = typeof rngOpt === 'function'
      ? Math.max(1, Math.floor(rngOpt() * 2147483647))
      : Math.max(1, Math.floor(Math.random() * 2147483647));

    startPolling();
    bootGodot(function () {
      if (!gameActive || ended) return;
      syncSettingsUI();
      bridgeIn.seed = seed;
      bridgeIn.mode = roundMode;
      bridgeIn.paused = pauseOpen || !gameActive;
      bridgeIn.startSeq += 1;
      if ($('godot-canvas')) $('godot-canvas').focus();
    }).catch(function () { /* Friendly notice already shown via onError */ });
  }

  function finishGame(fromVersusEnd, won) {
    if (ended && !fromVersusEnd) return;
    ended = true;
    gameActive = false;
    pauseOpen = false;
    bridgeIn.paused = true;
    stopPolling();
    KampaiJuice.reset();
    KAMPAI.sound.bgmStop();
    $('hud-bar').classList.add('hidden');
    $('pause-modal').classList.add('hidden');
    if (fromVersusEnd) return;

    var finalScore = Math.round(lastOut.score || 0);
    var details = { mode: roundMode, correct: lastOut.correct || 0, wrong: lastOut.wrong || 0, won: Boolean(won) };
    if (vs && vs.finish && vs.finish(finalScore, details)) return;

    if (finalScore > 0 || won) KAMPAI.sound.victory();
    else KAMPAI.sound.gameOver();
    KAMPAI.submitScore(finalScore, details);

    var t = CFG.STAR_THRESHOLDS || [100, 250, 500];
    var stars = finalScore >= t[2] ? 3 : finalScore >= t[1] ? 2 : finalScore >= t[0] ? 1 : 0;
    $('go-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    $('final-score').textContent = finalScore.toLocaleString();
    $('go-summary').textContent = 'ตอบถูก ' + details.correct + ' ข้อ · พลาด ' + details.wrong + ' ครั้ง';
    $('kampai-result').textContent = won ? '🏆 พิชิตภารกิจสำเร็จ!' : 'บันทึกคะแนนรอบนี้เรียบร้อยแล้ว';
    $('gameover-screen').classList.remove('hidden');
    renderLeaderboard('score-list-gameover');
  }

  $('btn-start').addEventListener('click', function () { startGame('normal'); });
  $('btn-versus').addEventListener('click', function () { if (vs && vs.openMenu) vs.openMenu(); });
  $('btn-settings').addEventListener('click', function () { togglePause(true); });
  $('pause-btn').addEventListener('click', function () { togglePause(); });
  $('btn-resume').addEventListener('click', function () { togglePause(false); });
  $('btn-restart').addEventListener('click', function () { startGame(roundMode); });
  $('btn-finish-test').addEventListener('click', function () { finishGame(false, false); });
  $('btn-home-start').addEventListener('click', function () { KAMPAI.goHome(); });
  $('btn-home-pause').addEventListener('click', function () { KAMPAI.goHome(); });
  $('btn-home-end').addEventListener('click', function () { KAMPAI.goHome(); });

  ['vol-bgm', 'vol-sfx', 'chk-reduce-shake', 'chk-reduce-flash'].forEach(function (id) {
    var el = $(id);
    if (!el) return;
    el.addEventListener('input', applyAudioAndJuiceSettings);
    el.addEventListener('change', applyAudioAndJuiceSettings);
  });

  document.addEventListener('click', function (e) {
    if (e.target && (e.target.id === 'kbtn-sfx' || e.target.id === 'kbtn-bgm')) {
      setTimeout(function () {
        try {
          bridgeIn.sfxOn = localStorage.getItem('mr_sfx') !== '0';
          bridgeIn.bgmOn = localStorage.getItem('mr_bgm') !== '0';
        } catch (_e) { /* storage unavailable */ }
      }, 20);
    }
  });
  document.addEventListener('visibilitychange', function () {
    if (gameActive && document.hidden && !pauseOpen) togglePause(true);
  });
  window.addEventListener('beforeunload', function () {
    stopPolling();
    KampaiJuice.reset();
    KAMPAI.sound.bgmStop();
  });
})();
