/* game.js — Vocab Race (แข่งคำศัพท์) Phaser 3 + KampaiNet Rival Interpolation + Bilingual TTS (IIFE) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG || {};
  var DATA = window.GAME_DATA || {};
  var K = window.KAMPAI;
  var J = window.KampaiJuice;
  var KP = window.KampaiPhaser || null;

  var WORLD_W = CFG.WIDTH || 1280;
  var WORLD_H = CFG.HEIGHT || 720;
  var PLAYER_Y = 505;
  var GATE_START_Y = 175;
  var GATE_COLORS = [0x0ea5e9, 0x6366f1, 0x10b981, 0xf59e0b];
  var RIVAL_COLORS = [0xf97316, 0xec4899, 0x22d3ee, 0xa855f7];

  if (K && typeof K.setSlug === 'function') K.setSlug(CFG.SLUG || 'vocab-race');

  function $(id) { return document.getElementById(id); }

  function soundCall(name, a, b, c) {
    try {
      if (K && K.sound && typeof K.sound[name] === 'function') K.sound[name](a, b, c);
    } catch (_) { /* audio never blocks gameplay */ }
  }

  function juiceFeedback(tier, opts) {
    try {
      if (J && typeof J.feedback === 'function') J.feedback(tier, opts);
    } catch (_) { /* juice never blocks gameplay */ }
  }

  function isNarrowViewport() {
    return (window.innerWidth || 1280) <= 520;
  }

  function laneCentersFor(count) {
    if (count === 2) return [460, 820];
    if (count === 3) return [380, 640, 900];
    return [310, 530, 750, 970];
  }

  var state = {
    started: false,
    ended: false,
    locked: false,
    mode: 'race', // race | practice | online | versus
    grade: 'all',
    selectedCat: null,
    ttsEnabled: true,
    score: 0,
    lives: CFG.LIVES || 3,
    timeLeft: CFG.DURATION_SEC || 60,
    act: 1,
    lane: 0,
    streak: 0,
    maxStreak: 0,
    correctCount: 0,
    answered: 0,
    currentQ: null,
    gateY: GATE_START_Y,
    qStartMs: 0,
    qLimitMs: CFG.START_READ_MS || 6800,
    turboTimer: 0,
    speed: CFG.BASE_SPEED || 195,
    missedThisGame: [],
    rivalsSmoothed: {},
    lastRivalStripKey: '',
    rng: Math.random,
    masteryLoop: null,
    vsInRound: false,
    vsMode: null,
    studyCat: null,
    studyWords: [],
    studyIdx: 0,
    studyReviewing: false,
    timerId: null,
    qRafId: 0,
    nextTimerId: null,
    explainTimerId: null
  };

  var vs = null;
  var phaserGame = null;
  var activeScene = null;
  var juiceHandle = null;

  // ── Persistent Missed Words & Badges (safe storage) ──
  function getMissedKeys() {
    try { return JSON.parse(localStorage.getItem('vr_missed') || '[]'); } catch (_) { return []; }
  }
  function saveMissedKeys(arr) {
    try { localStorage.setItem('vr_missed', JSON.stringify(arr.slice(-60))); } catch (_) { /* ignore */ }
  }
  function addMissedWord(w) {
    if (!w) return;
    state.missedThisGame.push(w);
    var k = w.cat + ':' + w.en;
    var list = getMissedKeys();
    if (list.indexOf(k) < 0) { list.push(k); saveMissedKeys(list); }
  }
  function clearMissedWord(w) {
    if (!w) return;
    var k = w.cat + ':' + w.en;
    saveMissedKeys(getMissedKeys().filter(function (x) { return x !== k; }));
  }
  function getMissedWordObjects() {
    var set = {};
    getMissedKeys().forEach(function (k) { set[k] = true; });
    return (DATA.WORDS || []).filter(function (w) { return set[w.cat + ':' + w.en]; });
  }
  function getTotalCorrect() {
    try { return parseInt(localStorage.getItem('vr_total_correct') || '0', 10) || 0; } catch (_) { return 0; }
  }
  function bumpTotalCorrect() {
    try { localStorage.setItem('vr_total_correct', String(getTotalCorrect() + 1)); } catch (_) { /* ignore */ }
  }
  function getBadges() {
    try { return JSON.parse(localStorage.getItem('vr_badges') || '{}'); } catch (_) { return {}; }
  }
  function evalBadges() {
    var b = getBadges();
    var just = [];
    function earn(k) { if (!b[k]) { b[k] = 1; just.push(k); } }
    earn('first_play');
    if (state.maxStreak >= 10) earn('streak10');
    if (state.score >= 200) earn('score200');
    if (state.answered >= 5 && state.correctCount === state.answered) earn('perfect');
    if (getTotalCorrect() >= 50) earn('words50');
    try { localStorage.setItem('vr_badges', JSON.stringify(b)); } catch (_) { /* ignore */ }
    return just;
  }

  // ── Safe DOM helpers (zero innerHTML) ──
  function renderLeaderboard(listId, rows) {
    var el = $(listId);
    if (!el) return;
    el.textContent = '';
    var list = Array.isArray(rows) ? rows : [];
    if (!list.length) {
      var empty = document.createElement('li');
      empty.className = 'lb-empty';
      empty.textContent = 'ยังไม่มีผู้เล่น — เป็นคนแรกสิ!';
      el.appendChild(empty);
      return;
    }
    var medals = ['🥇', '🥈', '🥉'];
    list.slice(0, 5).forEach(function (r) {
      var li = document.createElement('li');
      if (r.isMe || r.is_me) li.className = 'is-me';
      var rank = document.createElement('span');
      rank.className = 'lb-rank';
      rank.textContent = medals[(r.rank || 0) - 1] || String(r.rank || '·');
      var name = document.createElement('span');
      name.className = 'lb-name';
      name.textContent = String(r.displayName || r.display_name || '?') + ((r.isMe || r.is_me) ? ' (คุณ)' : '');
      var sub = document.createElement('span');
      sub.className = 'lb-sub';
      sub.textContent = Number(r.personalBest != null ? r.personalBest : (r.score || 0)).toLocaleString() + ' แต้ม';
      li.appendChild(rank);
      li.appendChild(name);
      li.appendChild(sub);
      el.appendChild(li);
    });
  }

  function renderPlayer() {
    var chip = $('player-chip');
    var s = K && K.student;
    var st = K && K.stats;
    if (!chip || !s) return;
    chip.textContent = '';
    var init = document.createElement('div');
    init.className = 'pc-init';
    init.textContent = String(s.displayName || '?').charAt(0);
    var span = document.createElement('span');
    span.textContent = s.displayName + (st ? (' · สถิติ ' + Number(st.personalBest || 0).toLocaleString()) : '');
    chip.appendChild(init);
    chip.appendChild(span);
    chip.hidden = false;
  }

  function renderDailyCard() {
    var card = $('dailyCard');
    if (!card || typeof DATA.dailyWord !== 'function') return;
    var w = DATA.dailyWord();
    if (!w) return;
    card.textContent = '';
    var em = document.createElement('div');
    em.className = 'dw-emoji';
    em.textContent = w.emoji;
    var info = document.createElement('div');
    info.className = 'dw-info';
    var en = document.createElement('div');
    en.className = 'dw-en';
    en.textContent = w.en;
    var th = document.createElement('div');
    th.className = 'dw-th';
    th.textContent = w.th;
    var ex = document.createElement('div');
    ex.className = 'dw-ex';
    ex.textContent = w.ex;
    info.appendChild(en);
    info.appendChild(th);
    info.appendChild(ex);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dw-speak';
    btn.setAttribute('aria-label', 'ฟังคำประจำวัน');
    btn.textContent = '🔊';
    btn.addEventListener('click', function () {
      soundCall('unlock');
      if (state.ttsEnabled) soundCall('speakBilingual', w.en, w.th, { force: 'both', interrupt: true });
    });
    card.appendChild(em);
    card.appendChild(info);
    card.appendChild(btn);
    card.hidden = false;
  }

  function renderBadges(elId, keys) {
    var el = $(elId);
    if (!el) return;
    el.textContent = '';
    var def = DATA.BADGE_DEF || {};
    (keys || []).forEach(function (k) {
      if (!def[k]) return;
      var span = document.createElement('span');
      span.className = 'badge-pill';
      span.textContent = def[k][0] + ' ' + def[k][1];
      el.appendChild(span);
    });
  }

  function renderReviewButton() {
    var btn = $('btnReview');
    if (!btn) return;
    var n = getMissedWordObjects().length;
    if (n > 0) {
      btn.hidden = false;
      btn.textContent = '📕 ทบทวนคำที่พลาด (' + n + ')';
    } else {
      btn.hidden = true;
    }
  }

  // ── Bilingual TTS with Audio v2 Ducking + Visible Toggle ──
  function updateTtsButton() {
    var btn = $('btn-tts-toggle');
    if (!btn) return;
    btn.classList.toggle('on', state.ttsEnabled);
    btn.classList.toggle('off', !state.ttsEnabled);
    btn.setAttribute('aria-pressed', state.ttsEnabled ? 'true' : 'false');
    btn.textContent = state.ttsEnabled ? '🗣️ พากย์: เปิด' : '🔇 พากย์: ปิด';
  }

  function speakCurrentWord(forceMode) {
    if (!state.ttsEnabled || !state.currentQ) return;
    var w = state.currentQ.target;
    var f = forceMode || (state.currentQ.kind === 'th2en' ? 'th' : 'en');
    try {
      if (K && K.sound && typeof K.sound.speakBilingual === 'function') {
        K.sound.speakBilingual(w.en, w.th, { force: f, interrupt: true });
      } else if (K && K.sound && typeof K.sound.speak === 'function') {
        K.sound.speak(f === 'th' ? w.th : w.en, f === 'th' ? 'th-TH' : 'en-US', true);
      }
    } catch (_) { /* audio never blocks gameplay */ }
  }

  function toggleTts() {
    state.ttsEnabled = !state.ttsEnabled;
    updateTtsButton();
    if (!state.ttsEnabled) soundCall('stopSpeak');
    else speakCurrentWord('both');
  }

  function isCompetitiveMode() {
    return state.mode === 'online' || state.mode === 'versus' || state.mode === 'daily';
  }

  function isVersusActive() {
    return state.vsInRound === true && (state.vsMode === 'local' || state.vsMode === 'online');
  }

  function clearTimers() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    if (state.rivalTimerId) { clearInterval(state.rivalTimerId); state.rivalTimerId = null; }
    if (state.nextTimerId) { clearTimeout(state.nextTimerId); state.nextTimerId = null; }
    if (state.explainTimerId) { clearTimeout(state.explainTimerId); state.explainTimerId = null; }
    if (state.qRafId) { cancelAnimationFrame(state.qRafId); state.qRafId = 0; }
  }

  function updateHud() {
    if ($('scoreVal')) $('scoreVal').textContent = String(state.score);
    if ($('actVal')) $('actVal').textContent = String(state.act);
    if ($('timeVal')) $('timeVal').textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
    var timePill = $('timePill');
    if (timePill) {
      timePill.hidden = isVersusActive();
      timePill.classList.toggle('warn', state.timeLeft <= 15);
    }
    var lifePill = $('lifePill');
    if (lifePill) {
      var str = '';
      var maxL = CFG.LIVES || 3;
      for (var i = 0; i < maxL; i++) str += i < state.lives ? '❤️' : '🖤';
      lifePill.textContent = str;
      lifePill.hidden = isVersusActive();
    }
    var combo = $('comboBadge');
    if (combo) {
      if (state.streak >= 2) {
        combo.hidden = false;
        combo.textContent = '🔥 x' + Math.min(5, 1 + Math.floor(state.streak / 4)) + ' · ' + state.streak;
        combo.classList.toggle('fever', state.streak >= (CFG.FEVER_THRESHOLD || 4));
      } else {
        combo.hidden = true;
      }
    }
    updateRivalStrip();
  }

  function updateRivalStrip() {
    var strip = $('rivalStrip');
    if (!strip) return;
    if (!isVersusActive() || !vs || typeof vs.opponents !== 'function') {
      strip.hidden = true;
      state.lastRivalStripKey = '';
      return;
    }
    var opps = (vs.opponents() || []).filter(function (o) { return o && !o.me; });
    if (!opps.length) {
      strip.hidden = true;
      state.lastRivalStripKey = '';
      return;
    }
    var key = opps.map(function (o) {
      var sc = typeof o.v === 'number' ? Math.round(o.v) : (Number(o.score) || 0);
      return (o.id || o.name || '') + ':' + sc;
    }).join('|');
    if (key === state.lastRivalStripKey) return;
    state.lastRivalStripKey = key;
    strip.textContent = '';
    opps.slice(0, 4).forEach(function (o) {
      var sc = typeof o.v === 'number' ? Math.round(o.v) : (Number(o.score) || 0);
      var sp = document.createElement('span');
      sp.textContent = '🏎️ ' + (o.name || 'คู่แข่ง') + ' ' + sc;
      strip.appendChild(sp);
    });
    strip.hidden = false;
  }

  function updateActAndBgm() {
    var dur = CFG.DURATION_SEC || 60;
    var progress = Math.max(0, 1 - state.timeLeft / dur);
    var acts = CFG.PACING_ACTS || [];
    var act = 1;
    var intensity = 0.45;
    for (var i = 0; i < acts.length; i++) {
      if (progress >= acts[i].minProgress) {
        act = acts[i].act;
        intensity = acts[i].bgmIntensity;
      }
    }
    if (state.streak >= (CFG.FEVER_THRESHOLD || 4)) intensity = Math.min(1, intensity + 0.12);
    state.act = act;
    try {
      if (K && K.sound && typeof K.sound.setBgmIntensity === 'function') K.sound.setBgmIntensity(intensity);
    } catch (_) { /* audio never blocks gameplay */ }
  }

  function renderAnswers() {
    var dock = $('answers');
    if (!dock || !state.currentQ) return;
    dock.textContent = '';
    var q = state.currentQ;
    q.options.forEach(function (opt, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ans-btn';
      btn.dataset.id = opt.id;
      var hint = document.createElement('span');
      hint.className = 'k-hint';
      hint.textContent = 'เลน ' + (idx + 1);
      var label = document.createElement('span');
      label.textContent = q.kind === 'th2en' ? opt.en : (q.kind === 'en2th' ? opt.th : (opt.emoji + ' ' + opt.en));
      btn.appendChild(hint);
      btn.appendChild(label);
      btn.addEventListener('click', function () { chooseLane(idx); });
      dock.appendChild(btn);
    });
  }

  function showExplain(w, isRequeued) {
    var box = $('explainBanner');
    if (!box) return;
    if ($('explainEmoji')) $('explainEmoji').textContent = w.emoji;
    if ($('explainTitle')) {
      $('explainTitle').textContent = (isRequeued ? 'จำคำนี้ไว้ เดี๋ยววนมาอีกนะ: ' : 'คำที่ถูกต้อง: ') + w.en + ' = ' + w.th;
    }
    if ($('explainText')) $('explainText').textContent = w.ex + ' (' + w.exTh + ')';
    box.hidden = false;
    if (state.explainTimerId) clearTimeout(state.explainTimerId);
    state.explainTimerId = setTimeout(function () { box.hidden = true; }, CFG.EXPLAIN_MS || 2200);
  }

  function reportScoreIfVersus() {
    if (isVersusActive() && vs && typeof vs.report === 'function') {
      vs.report(state.score, { correct: state.correctCount });
    }
  }

  function tickQuestionTimer() {
    if (!state.started || state.ended || state.locked) return;
    var elapsed = Math.max(0, performance.now() - state.qStartMs);
    var frac = Math.max(0, 1 - elapsed / state.qLimitMs);
    var bar = $('qTimerBar');
    if (bar) {
      bar.style.width = (frac * 100).toFixed(1) + '%';
      bar.classList.toggle('warn', frac < 0.30);
    }
    state.gateY = GATE_START_Y + (1 - frac) * (PLAYER_Y - 58 - GATE_START_Y);
    if (frac <= 0) {
      resolveAnswer(-1, true);
      return;
    }
    state.qRafId = requestAnimationFrame(tickQuestionTimer);
  }

  function loadNextQuestion() {
    if (state.ended) return;
    if ($('explainBanner')) $('explainBanner').hidden = true;
    state.locked = false;

    var q = state.masteryLoop ? state.masteryLoop.next() : null;
    if (!q) {
      if (isVersusActive()) {
        var refill = DATA.generateQuestionSet({
          count: 16,
          grade: state.grade,
          cat: state.mode === 'practice' ? state.selectedCat : null,
          maxChoices: isNarrowViewport() ? 2 : 4
        }, state.rng);
        state.masteryLoop = window.KampaiEngines.createMasteryLoop({
          items: refill,
          roundSize: refill.length,
          maxRetries: 0,
          feverThreshold: CFG.FEVER_THRESHOLD || 4,
          rng: state.rng
        });
        q = state.masteryLoop.next();
      } else {
        endGame('cleared');
        return;
      }
    }

    state.currentQ = q;
    state.lane = Math.min(state.lane, q.options.length - 1);
    state.gateY = GATE_START_Y;
    // Always guarantee >= 5.2s reading window even on narrow 360x800 & Act 3
    state.qLimitMs = Math.max(CFG.MIN_READ_MS || 5200, (CFG.START_READ_MS || 6800) - state.correctCount * 100);
    state.qStartMs = performance.now();

    var w = q.target;
    if ($('qEmoji')) $('qEmoji').textContent = q.kind === 'listen' ? '🔊' : w.emoji;
    if ($('qKindTag')) {
      $('qKindTag').textContent = q.kind === 'th2en' ? 'ไทย → อังกฤษ' : (q.kind === 'en2th' ? 'อังกฤษ → ไทย' : 'ฟังเสียง → เลือกภาพ');
    }
    if ($('qText')) {
      $('qText').textContent = q.kind === 'th2en' ? w.th : (q.kind === 'en2th' ? w.en : 'ฟังแล้วพุ่งเข้าเลนที่ถูก!');
    }
    if ($('promptCard')) $('promptCard').classList.toggle('fever', state.streak >= (CFG.FEVER_THRESHOLD || 4));
    if ($('feedbackLine')) { $('feedbackLine').textContent = ''; $('feedbackLine').className = 'feedback-line'; }

    renderAnswers();
    updateHud();
    if (activeScene && typeof activeScene.syncQuestion === 'function') activeScene.syncQuestion(q);
    speakCurrentWord(q.kind === 'th2en' ? 'th' : 'en');

    if (state.qRafId) cancelAnimationFrame(state.qRafId);
    state.qRafId = requestAnimationFrame(tickQuestionTimer);
  }

  function resolveAnswer(optIdx, isTimeout) {
    if (!state.started || state.ended || state.locked || !state.currentQ) return;
    state.locked = true;
    if (state.qRafId) { cancelAnimationFrame(state.qRafId); state.qRafId = 0; }
    state.answered += 1;

    var q = state.currentQ;
    var chosen = optIdx >= 0 ? q.options[optIdx] : null;
    var ok = Boolean(chosen && chosen.id === q.target.id);

    var btns = document.querySelectorAll('#answers .ans-btn');
    btns.forEach(function (b, idx) {
      var opt = q.options[idx];
      if (opt && opt.id === q.target.id) b.classList.add('correct');
      else if (idx === optIdx) b.classList.add('wrong');
      else b.classList.add('dim');
    });

    var rec = state.masteryLoop
      ? state.masteryLoop.record(q.id, ok)
      : { streak: ok ? state.streak + 1 : 0, reQueued: false };
    state.streak = rec.streak;
    if (state.streak > state.maxStreak) state.maxStreak = state.streak;

    if (ok) {
      state.correctCount += 1;
      bumpTotalCorrect();
      clearMissedWord(q.target);
      var elapsed = Math.max(0, performance.now() - state.qStartMs);
      var frac = Math.max(0, 1 - elapsed / state.qLimitMs);
      var mult = Math.min(5, 1 + Math.floor(state.streak / 4));
      var gained = ((CFG.POINTS_BASE || 10) + Math.round(frac * (CFG.SPEED_BONUS_MAX || 10))) * mult;
      state.score += gained;
      state.turboTimer = 0.65;
      reportScoreIfVersus();

      soundCall('correct');
      if (state.streak >= 3) soundCall('streak');
      juiceFeedback(state.streak >= 4 ? 'large' : 'medium', {
        x: (window.innerWidth || 1280) / 2,
        y: (window.innerHeight || 720) * 0.5
      });
      if (activeScene && typeof activeScene.burst === 'function') activeScene.burst(true);
      if ($('feedbackLine')) {
        $('feedbackLine').textContent = '+' + gained + ' เยี่ยมมาก! ' + q.target.en + ' = ' + q.target.th;
        $('feedbackLine').className = 'feedback-line good';
      }
      speakCurrentWord('en');
      updateHud();
      state.nextTimerId = setTimeout(loadNextQuestion, 680);
    } else {
      addMissedWord(q.target);
      if (!isVersusActive()) {
        state.lives = Math.max(0, state.lives - 1);
      } else {
        state.score = Math.max(0, state.score - 3);
        reportScoreIfVersus();
      }
      soundCall(isTimeout ? 'timeUp' : 'wrong');
      juiceFeedback('small', {
        x: (window.innerWidth || 1280) / 2,
        y: (window.innerHeight || 720) * 0.5
      });
      if (activeScene && typeof activeScene.burst === 'function') activeScene.burst(false);
      if ($('feedbackLine')) {
        $('feedbackLine').textContent = (isTimeout ? 'หมดเวลา! ' : 'พลาดนิดเดียว! ') + q.target.en + ' (' + q.target.th + ')';
        $('feedbackLine').className = 'feedback-line bad';
      }
      showExplain(q.target, rec.reQueued);
      updateHud();

      if (!isVersusActive() && state.lives <= 0) {
        state.nextTimerId = setTimeout(function () { endGame('lives'); }, 1400);
        return;
      }
      state.nextTimerId = setTimeout(loadNextQuestion, CFG.EXPLAIN_MS || 2200);
    }
  }

  function chooseLane(idx) {
    if (!state.started || state.ended || state.locked || !state.currentQ) return;
    if (idx < 0 || idx >= state.currentQ.options.length) return;
    state.lane = idx;
    resolveAnswer(idx, false);
  }

  // ── Phaser 3 Highway Racer Scene (single reused instance) ──
  function bootPhaser() {
    if (phaserGame) return;
    if (!KP || typeof KP.isHeadlessStub === 'function' && KP.isHeadlessStub()) {
      if ($('headlessBoard')) $('headlessBoard').hidden = false;
      return;
    }

    function VocabRaceScene() {
      window.Phaser.Scene.call(this, { key: 'VocabRaceScene' });
    }
    VocabRaceScene.prototype = Object.create(window.Phaser.Scene.prototype);
    VocabRaceScene.prototype.constructor = VocabRaceScene;

    VocabRaceScene.prototype.create = function () {
      var self = this;
      activeScene = this;
      this.roadScroll = 0;
      this.gfx = this.add.graphics();
      this.gateLabels = [];
      this.rivalNodes = {};

      // Player car container
      this.car = this.add.container(WORLD_W / 2, PLAYER_Y);
      var body = this.add.rectangle(0, 0, 56, 86, 0xfacc15, 1);
      body.setStrokeStyle(4, 0x0f172a);
      var glass = this.add.rectangle(0, -14, 38, 22, 0x38bdf8, 0.95);
      var stripe = this.add.rectangle(0, 14, 14, 32, 0xea580c, 1);
      this.car.add([body, glass, stripe]);

      if (KP && typeof KP.attachJuice === 'function') {
        juiceHandle = KP.attachJuice(this);
      }

      this.syncQuestion = function (q) {
        self.gateLabels.forEach(function (t) { t.destroy(); });
        self.gateLabels = [];
        if (!q) return;
        var lanes = laneCentersFor(q.options.length);
        q.options.forEach(function (opt, idx) {
          var txt = q.kind === 'th2en' ? opt.en : (q.kind === 'en2th' ? opt.th : (opt.emoji + ' ' + opt.en));
          var t = self.add.text(lanes[idx], state.gateY, txt, {
            fontFamily: 'Sarabun, Noto Sans Thai, sans-serif',
            fontSize: q.options.length <= 2 ? '30px' : '22px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#0f172a'
          }).setOrigin(0.5);
          t.setPadding(12, 8, 12, 8);
          self.gateLabels.push(t);
        });
      };

      this.burst = function (good) {
        if (!self.car) return;
        var col = good ? 0x4ade80 : 0xfb7185;
        for (var i = 0; i < (good ? 12 : 6); i++) {
          var ang = (Math.PI * 2 * i) / (good ? 12 : 6);
          var dot = self.add.circle(self.car.x, self.car.y, good ? 6 : 4, col, 1);
          self.tweens.add({
            targets: dot,
            x: self.car.x + Math.cos(ang) * 75,
            y: self.car.y + Math.sin(ang) * 75,
            alpha: 0,
            scale: 0.2,
            duration: 360,
            onComplete: function () { dot.destroy(); }
          });
        }
      };

      this.events.once('shutdown', function () {
        if (juiceHandle && typeof juiceHandle.destroy === 'function') juiceHandle.destroy();
        juiceHandle = null;
      });

      // Ensure the initial question drawn before Phaser booted gets its gate labels immediately
      if (state.currentQ) {
        self.syncQuestion(state.currentQ);
      }
    };

    VocabRaceScene.prototype.update = function (_, deltaMs) {
      var dt = Math.min(0.05, Math.max(0.001, (deltaMs || 16) / 1000));
      var actCfg = (CFG.PACING_ACTS && CFG.PACING_ACTS[state.act - 1]) || { speedAdd: 0, skyHex: 0x0f2c4a };
      if (state.turboTimer > 0) state.turboTimer = Math.max(0, state.turboTimer - dt);
      var spd = (CFG.BASE_SPEED || 195) + (actCfg.speedAdd || 0) + (state.turboTimer > 0 ? (CFG.TURBO_BONUS_SPEED || 150) : 0);
      this.roadScroll = (this.roadScroll + spd * dt) % 90;

      var g = this.gfx;
      g.clear();
      // Sky / background band
      g.fillStyle(actCfg.skyHex || 0x0f2c4a, 1);
      g.fillRect(0, 0, WORLD_W, WORLD_H);

      // Asphalt highway
      var roadLeft = 200;
      var roadW = WORLD_W - 400;
      g.fillStyle(0x1e293b, 1);
      g.fillRect(roadLeft, 0, roadW, WORLD_H);
      g.fillStyle(0xfacc15, 1);
      g.fillRect(roadLeft, 0, 8, WORLD_H);
      g.fillRect(roadLeft + roadW - 8, 0, 8, WORLD_H);

      // Lane stripes
      var count = (state.currentQ && state.currentQ.options.length) || (isNarrowViewport() ? 2 : 4);
      var lanes = laneCentersFor(count);
      g.fillStyle(0x94a3b8, 0.55);
      for (var s = 1; s < count; s++) {
        var xDiv = (lanes[s - 1] + lanes[s]) / 2;
        for (var y = -90 + this.roadScroll; y < WORLD_H; y += 90) {
          g.fillRect(xDiv - 4, y, 8, 46);
        }
      }

      // Draw oncoming gate bars & move Phaser labels
      if (state.started && state.currentQ) {
        this.gateLabels.forEach(function (lbl, idx) {
          var lx = lanes[idx];
          g.fillStyle(GATE_COLORS[idx % GATE_COLORS.length], 0.85);
          g.fillRoundedRect(lx - 90, state.gateY - 26, 180, 52, 14);
          lbl.setPosition(lx, state.gateY);
        });
      }

      // Smoothly move player car toward active lane
      if (this.car) {
        var targetX = lanes[Math.min(state.lane, lanes.length - 1)] || WORLD_W / 2;
        this.car.x += (targetX - this.car.x) * Math.min(1, dt * 14);
      }

      // Smooth 60fps interpolated rival racers from KampaiNet / KampaiVersus opponents()
      if (isVersusActive() && vs && typeof vs.opponents === 'function') {
        var opps = (vs.opponents() || []).filter(function (o) { return o && !o.me; });
        var seenIds = {};
        for (var ri = 0; ri < opps.length; ri++) {
          var o = opps[ri];
          var rid = String(o.id || o.name || ri);
          seenIds[rid] = true;
          var rScore = typeof o.v === 'number' ? o.v : (Number(o.score) || 0);
          var scoreDiff = rScore - state.score;
          var targetRy = Math.max(190, Math.min(PLAYER_Y + 90, PLAYER_Y - scoreDiff * 1.4));
          var targetRx = roadLeft + 70 + ((ri + 1) * (roadW - 140)) / (opps.length + 1);
          var sm = state.rivalsSmoothed[rid] || { x: targetRx, y: targetRy };
          sm.x += (targetRx - sm.x) * Math.min(1, dt * 6);
          sm.y += (targetRy - sm.y) * Math.min(1, dt * 6);
          state.rivalsSmoothed[rid] = sm;
          g.fillStyle(RIVAL_COLORS[ri % RIVAL_COLORS.length], 0.9);
          g.fillRoundedRect(sm.x - 22, sm.y - 34, 44, 68, 10);
        }
        Object.keys(state.rivalsSmoothed).forEach(function (k) {
          if (!seenIds[k]) delete state.rivalsSmoothed[k];
        });
        updateRivalStrip();
      }
    };

    var config = KP.createConfig({
      parent: 'phaserMount',
      width: WORLD_W,
      height: WORLD_H,
      backgroundColor: CFG.BACKGROUND_COLOR || '#0f172a',
      scene: [VocabRaceScene]
    });
    phaserGame = new window.Phaser.Game(config);
  }

  // ── Round Lifecycle ──
  function beginRound(modeName, rngFn, customPool) {
    clearTimers();
    state.ended = false;
    state.locked = false;
    state.started = true;
    state.mode = modeName || 'race';
    state.rng = typeof rngFn === 'function' ? rngFn : Math.random;
    state.score = 0;
    state.lives = CFG.LIVES || 3;
    state.timeLeft = CFG.DURATION_SEC || 60;
    state.act = 1;
    state.streak = 0;
    state.maxStreak = 0;
    state.correctCount = 0;
    state.answered = 0;
    state.missedThisGame = [];
    state.rivalsSmoothed = {};
    state.lastRivalStripKey = '';

    var items = DATA.generateQuestionSet({
      count: 24,
      grade: state.grade,
      cat: state.mode === 'practice' ? state.selectedCat : null,
      customPool: customPool || null,
      maxChoices: isNarrowViewport() ? 2 : 4
    }, state.rng);

    var competitive = isCompetitiveMode();
    state.masteryLoop = window.KampaiEngines.createMasteryLoop({
      items: items,
      roundSize: items.length,
      maxRetries: competitive ? 0 : (CFG.MAX_RETRIES || 2),
      feverThreshold: CFG.FEVER_THRESHOLD || 4,
      rng: state.rng
    });

    if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') KAMPAI.beginRound();
    if ($('startModal')) $('startModal').classList.remove('on');
    if ($('studyModal')) $('studyModal').classList.remove('on');
    if ($('endModal')) $('endModal').classList.remove('on');
    if ($('hud')) $('hud').hidden = false;
    if ($('answers')) $('answers').hidden = false;

    soundCall('unlock');
    try {
      if (K && K.sound && typeof K.sound.bgmStart === 'function') K.sound.bgmStart();
    } catch (_) { /* audio never blocks gameplay */ }
    updateActAndBgm();
    updateTtsButton();
    bootPhaser();
    loadNextQuestion();

    if (!isVersusActive()) {
      state.timerId = setInterval(function () {
        if (!state.started || state.ended) return;
        state.timeLeft -= 1;
        updateActAndBgm();
        updateHud();
        if (state.timeLeft <= 0) {
          soundCall('timeUp');
          endGame('time');
        }
      }, 1000);
    } else {
      state.rivalTimerId = setInterval(updateRivalStrip, 250);
    }
  }

  function endGame(reason) {
    if (state.ended) return;
    state.ended = true;
    state.started = false;
    clearTimers();
    soundCall('stopSpeak');
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) { /* audio never blocks gameplay */ }

    var handedToVersus = false;
    if (isVersusActive() && vs && typeof vs.finish === 'function') {
      handedToVersus = Boolean(vs.finish(state.score, { correct: state.correctCount }));
    }
    var suppressSoloSubmit = handedToVersus || (reason === 'versus_end');
    state.vsInRound = false;
    state.vsMode = null;

    if (!suppressSoloSubmit && window.KAMPAI && typeof window.KAMPAI.submitScore === 'function') {
      KAMPAI.submitScore(state.score, {
        mode: state.mode,
        correct: state.correctCount,
        maxStreak: state.maxStreak
      });
    }

    soundCall(state.correctCount >= 3 ? 'victory' : 'gameOver');
    if ($('hud')) $('hud').hidden = true;
    if ($('answers')) $('answers').hidden = true;
    if ($('explainBanner')) $('explainBanner').hidden = true;

    var acc = state.answered > 0 ? state.correctCount / state.answered : 0;
    var thresholds = CFG.STAR_THRESHOLDS || [0.5, 0.7, 0.88];
    var stars = 0;
    thresholds.forEach(function (t) { if (acc >= t) stars += 1; });
    if (state.correctCount > 0 && stars === 0) stars = 1;
    if ($('finalStars')) $('finalStars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    if ($('finalScore')) $('finalScore').textContent = String(state.score);
    if ($('finalDetail')) {
      $('finalDetail').textContent = 'ตอบถูก ' + state.correctCount + ' / ' + state.answered + ' คำ · คอมโบสูงสุด ' + state.maxStreak;
    }

    renderBadges('newBadges', evalBadges());

    var missedBox = $('missedBox');
    var missedList = $('missedList');
    if (missedBox && missedList) {
      missedList.textContent = '';
      var seen = {};
      var uniq = state.missedThisGame.filter(function (w) {
        if (seen[w.id]) return false;
        seen[w.id] = true;
        return true;
      });
      if (uniq.length) {
        uniq.slice(0, 8).forEach(function (w) {
          var li = document.createElement('li');
          li.textContent = w.emoji + ' ' + w.en + ' = ' + w.th;
          missedList.appendChild(li);
        });
        missedBox.hidden = false;
      } else {
        missedBox.hidden = true;
      }
    }

    renderLeaderboard('scoreListGameover', K && K.leaderboard);
    renderReviewButton();
    if ($('endModal')) $('endModal').classList.add('on');
  }

  // ── Flashcard Study Modal ──
  function renderStudyCard() {
    var w = state.studyWords[state.studyIdx];
    if (!w) return;
    if ($('fcEmoji')) $('fcEmoji').textContent = w.emoji;
    if ($('fcEn')) $('fcEn').textContent = w.en;
    if ($('fcTh')) $('fcTh').textContent = w.th;
    if ($('fcEx')) $('fcEx').textContent = w.ex;
    if ($('fcExTh')) $('fcExTh').textContent = w.exTh;
    if ($('fcProgress')) $('fcProgress').textContent = (state.studyIdx + 1) + ' / ' + state.studyWords.length;
    if ($('fcPrev')) $('fcPrev').disabled = state.studyIdx === 0;
    if ($('fcNext')) $('fcNext').disabled = state.studyIdx >= state.studyWords.length - 1;
    if (state.ttsEnabled) soundCall('speakBilingual', w.en, w.th, { force: 'both', interrupt: true });
  }

  function openStudyCategory(catKey, reviewList) {
    state.studyReviewing = Boolean(reviewList);
    state.studyCat = catKey || null;
    state.studyWords = reviewList || (DATA.WORDS || []).filter(function (w) { return w.cat === catKey; });
    if (!state.studyWords.length) return;
    state.studyIdx = 0;
    var catObj = (DATA.CATS || []).find(function (c) { return c.key === catKey; });
    if ($('studyCatLabel')) {
      $('studyCatLabel').textContent = reviewList ? '📕 ทบทวนคำที่พลาด' : (catObj ? catObj.label : 'เรียนคำศัพท์');
    }
    if ($('catPicker')) $('catPicker').hidden = true;
    if ($('startModal')) $('startModal').classList.remove('on');
    if ($('studyModal')) $('studyModal').classList.add('on');
    renderStudyCard();
  }

  function showCategoryPicker(forStudy) {
    var picker = $('catPicker');
    if (!picker) return;
    picker.textContent = '';
    (DATA.CATS || []).forEach(function (c) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cchip';
      btn.textContent = c.label;
      btn.addEventListener('click', function () {
        if (forStudy) openStudyCategory(c.key, null);
        else {
          state.selectedCat = c.key;
          picker.hidden = true;
          beginRound('practice', Math.random);
        }
      });
      picker.appendChild(btn);
    });
    picker.hidden = false;
  }

  function ensureVersus() {
    if (vs) return vs;
    if (window.KampaiVersus && typeof window.KampaiVersus.create === 'function') {
      vs = window.KampaiVersus.create({
        rankBy: 'correct',
        duration: CFG.ONLINE_DURATION || 60,
        title: CFG.TITLE || 'แข่งคำศัพท์',
        onPlay: function (opts) {
          var m = (opts && opts.mode) || 'local';
          state.vsInRound = true;
          state.vsMode = m;
          beginRound(m === 'local' ? 'versus' : 'online', (opts && opts.rng) || Math.random);
        },
        onEnd: function () {
          endGame('versus_end');
        }
      });
    }
    return vs;
  }

  // Event bindings
  document.querySelectorAll('.grade-chip').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.grade = btn.dataset.g || 'all';
      document.querySelectorAll('.grade-chip').forEach(function (b) { b.classList.toggle('sel', b === btn); });
      soundCall('click');
    });
  });

  if ($('btnStart')) $('btnStart').addEventListener('click', function () { beginRound('race', Math.random); });
  if ($('btnPractice')) $('btnPractice').addEventListener('click', function () { showCategoryPicker(false); });
  if ($('btnStudy')) $('btnStudy').addEventListener('click', function () { showCategoryPicker(true); });
  if ($('btnReview')) $('btnReview').addEventListener('click', function () { openStudyCategory(null, getMissedWordObjects()); });
  if ($('btnVersus')) $('btnVersus').addEventListener('click', function () {
    soundCall('unlock');
    var inst = ensureVersus();
    if (inst && typeof inst.openMenu === 'function') inst.openMenu();
  });
  if ($('btnRestart')) $('btnRestart').addEventListener('click', function () { beginRound('race', Math.random); });
  if ($('btnMenu')) $('btnMenu').addEventListener('click', function () {
    clearTimers();
    if (state.vsInRound && vs && typeof vs.leave === 'function') {
      try { vs.leave(false); } catch (_) { /* ignore */ }
    }
    state.vsInRound = false;
    state.vsMode = null;
    state.ended = false;
    state.started = false;
    soundCall('stopSpeak');
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) { /* ignore */ }
    if ($('endModal')) $('endModal').classList.remove('on');
    if ($('hud')) $('hud').hidden = true;
    if ($('answers')) $('answers').hidden = true;
    if ($('startModal')) $('startModal').classList.add('on');
  });
  if ($('btn-tts-toggle')) $('btn-tts-toggle').addEventListener('click', toggleTts);
  if ($('btn-speak-prompt')) $('btn-speak-prompt').addEventListener('click', function () { speakCurrentWord('both'); });
  if ($('btnProjector')) $('btnProjector').addEventListener('click', function () {
    if (window.KampaiClassroom && typeof window.KampaiClassroom.toggleProjector === 'function') {
      window.KampaiClassroom.toggleProjector();
    }
  });
  function openWorksheet() {
    window.open('/games/english/vocab-race-worksheet.html', '_blank', 'noopener');
  }
  if ($('btnWorksheet')) $('btnWorksheet').addEventListener('click', openWorksheet);
  if ($('btnWorksheetEnd')) $('btnWorksheetEnd').addEventListener('click', openWorksheet);

  if ($('fcPrev')) $('fcPrev').addEventListener('click', function () { if (state.studyIdx > 0) { state.studyIdx--; renderStudyCard(); } });
  if ($('fcNext')) $('fcNext').addEventListener('click', function () { if (state.studyIdx < state.studyWords.length - 1) { state.studyIdx++; renderStudyCard(); } });
  if ($('fcSpeakEn')) $('fcSpeakEn').addEventListener('click', function () {
    var w = state.studyWords[state.studyIdx];
    if (w && state.ttsEnabled) soundCall('speakBilingual', w.en, w.th, { force: 'en', interrupt: true });
  });
  if ($('fcSpeakTh')) $('fcSpeakTh').addEventListener('click', function () {
    var w = state.studyWords[state.studyIdx];
    if (w && state.ttsEnabled) soundCall('speakBilingual', w.en, w.th, { force: 'th', interrupt: true });
  });
  if ($('fcPlay')) $('fcPlay').addEventListener('click', function () {
    if (state.studyReviewing) beginRound('practice', Math.random, state.studyWords.slice());
    else { state.selectedCat = state.studyCat; beginRound('practice', Math.random); }
  });
  if ($('fcClose')) $('fcClose').addEventListener('click', function () {
    if ($('studyModal')) $('studyModal').classList.remove('on');
    if ($('startModal')) $('startModal').classList.add('on');
  });

  if ($('btnFinishTest')) $('btnFinishTest').addEventListener('click', function () {
    if (!state.started && !state.ended) beginRound('race', Math.random);
    endGame('test');
  });

  window.addEventListener('keydown', function (e) {
    if (!state.started || state.ended || state.locked) return;
    var idx = ['1', '2', '3', '4'].indexOf(e.key);
    if (idx >= 0) chooseLane(idx);
  });

  // Boot Audio v2 + SDK
  try {
    if (K && K.sound) {
      if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(CFG.BGM_PRESET || 'arcade');
      if (typeof K.sound.mountToggles === 'function') K.sound.mountToggles();
    }
  } catch (_) { /* audio never blocks gameplay */ }
  ensureVersus();
  renderDailyCard();
  renderReviewButton();
  renderBadges('startBadges', Object.keys(getBadges()));

  if (K && typeof K.onReady === 'function') {
    K.onReady(function () {
      renderPlayer();
      renderLeaderboard('scoreList', K.leaderboard);
    });
  } else {
    renderLeaderboard('scoreList', []);
  }

  window.KAMPAI_GAME = {
    start: function () { beginRound('race', Math.random); },
    restart: function () { beginRound('race', Math.random); }
  };
})();
