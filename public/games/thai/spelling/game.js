/* game.js — Thai Spelling Forge (มือปราบคำผิด) Core v2 + Thai TTS Ducking (IIFE) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG || {};
  var DATA = window.GAME_DATA || {};
  var K = window.KAMPAI;
  var J = window.KampaiJuice;

  if (K && typeof K.setSlug === 'function') K.setSlug(CFG.SLUG || 'spelling');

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

  var state = {
    started: false,
    ended: false,
    locked: false,
    mode: 'solo', // solo | online | versus
    selectedCat: 'all',
    dictCat: 'all',
    ttsEnabled: true,
    score: 0,
    lives: CFG.LIVES || 4,
    timeLeft: CFG.DURATION_SEC || 60,
    act: 1,
    streak: 0,
    maxStreak: 0,
    correctCount: 0,
    answered: 0,
    currentItem: null,
    qStartMs: 0,
    wrongItems: [],
    lastRivalStripKey: '',
    rng: Math.random,
    masteryLoop: null,
    vsInRound: false,
    vsMode: null,
    embers: [],
    rafId: 0,
    lastFrameMs: 0,
    timerId: null,
    nextTimerId: null,
    explainTimerId: null
  };

  var vs = null;
  var canvas = $('forgeCanvas');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;

  var anvilSpring = (J && typeof J.createSpringScale === 'function')
    ? J.createSpringScale({ stiffness: 280, damping: 14 })
    : { trigger: function () {}, update: function () { return { sx: 1, sy: 1 }; }, reset: function () {} };

  var sparks = (J && typeof J.createParticlePool === 'function')
    ? J.createParticlePool(110)
    : { spawn: function () {}, update: function () {}, draw: function () {}, clear: function () {} };

  // Safe DOM helpers (zero innerHTML)
  function renderLeaderboard(listId, rows) {
    var el = $(listId);
    if (!el) return;
    el.textContent = '';
    var list = Array.isArray(rows) ? rows : [];
    if (!list.length) {
      var empty = document.createElement('li');
      empty.className = 'lb-empty';
      empty.textContent = 'ยังไม่มีผู้เล่น — เป็นช่างตีอักษรคนแรกสิ!';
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

  function populateCategories() {
    var sel = $('catSelect');
    if (!sel) return;
    (DATA.CATS || []).forEach(function (c) {
      var opt = document.createElement('option');
      opt.value = c.key;
      var count = (DATA.WORDS || []).filter(function (w) { return w.cat === c.key; }).length;
      opt.textContent = c.icon + ' ' + c.label + ' (' + count + ' คู่)';
      sel.appendChild(opt);
    });
  }

  function renderDictionary() {
    var listEl = $('dictList');
    var filterRow = $('dictFilterRow');
    if (!listEl || !filterRow) return;

    filterRow.textContent = '';
    var allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'dict-chip' + (state.dictCat === 'all' ? ' sel' : '');
    allBtn.textContent = 'ทั้งหมด (' + (DATA.WORDS || []).length + ')';
    allBtn.addEventListener('click', function () { state.dictCat = 'all'; renderDictionary(); });
    filterRow.appendChild(allBtn);

    (DATA.CATS || []).forEach(function (c) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dict-chip' + (state.dictCat === c.key ? ' sel' : '');
      btn.textContent = c.icon + ' ' + c.label;
      btn.addEventListener('click', function () { state.dictCat = c.key; renderDictionary(); });
      filterRow.appendChild(btn);
    });

    listEl.textContent = '';
    var rows = state.dictCat === 'all'
      ? (DATA.WORDS || [])
      : (DATA.WORDS || []).filter(function (w) { return w.cat === state.dictCat; });

    rows.forEach(function (w) {
      var card = document.createElement('div');
      card.className = 'dict-item';
      var top = document.createElement('div');
      top.className = 'dict-top';
      var ok = document.createElement('span');
      ok.className = 'dict-ok';
      ok.textContent = '✅ ' + w.correct;
      var spBtn = document.createElement('button');
      spBtn.type = 'button';
      spBtn.className = 'dict-speak';
      spBtn.setAttribute('aria-label', 'ฟังคำว่า ' + w.correct);
      spBtn.textContent = '🔊';
      spBtn.addEventListener('click', function () {
        soundCall('unlock');
        if (state.ttsEnabled) soundCall('speak', w.correct, 'th-TH', true);
      });
      top.appendChild(ok);
      top.appendChild(spBtn);
      var bad = document.createElement('div');
      bad.className = 'dict-bad';
      bad.textContent = '❌ มักเขียนผิด: ' + w.wrong;
      var hint = document.createElement('div');
      hint.className = 'dict-hint';
      hint.textContent = w.explain;
      card.appendChild(top);
      card.appendChild(bad);
      card.appendChild(hint);
      listEl.appendChild(card);
    });
  }

  // Audio v2 & Thai TTS
  function updateTtsButton() {
    var btn = $('btn-tts-toggle');
    if (!btn) return;
    btn.classList.toggle('on', state.ttsEnabled);
    btn.classList.toggle('off', !state.ttsEnabled);
    btn.setAttribute('aria-pressed', state.ttsEnabled ? 'true' : 'false');
    btn.textContent = state.ttsEnabled ? '🗣️ เสียงอ่าน: เปิด' : '🔇 เสียงอ่าน: ปิด';
  }

  function speakThai(text) {
    if (!state.ttsEnabled || !text) return;
    try {
      if (K && K.sound && typeof K.sound.speak === 'function') K.sound.speak(String(text), 'th-TH', true);
    } catch (_) { /* audio never blocks gameplay */ }
  }

  function toggleTts() {
    state.ttsEnabled = !state.ttsEnabled;
    updateTtsButton();
    if (!state.ttsEnabled) soundCall('stopSpeak');
    else if (state.currentItem) speakThai(state.currentItem.correct);
  }

  function isCompetitiveMode() {
    return state.mode === 'online' || state.mode === 'versus';
  }

  function isVersusActive() {
    return state.vsInRound === true && (state.vsMode === 'local' || state.vsMode === 'online');
  }

  function clearTimers() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    if (state.nextTimerId) { clearTimeout(state.nextTimerId); state.nextTimerId = null; }
    if (state.explainTimerId) { clearTimeout(state.explainTimerId); state.explainTimerId = null; }
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = 0; }
  }

  function resizeCanvas() {
    if (!canvas) return;
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 720;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (ctx && typeof ctx.setTransform === 'function') {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    state.embers = [];
    for (var i = 0; i < 28; i++) {
      state.embers.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.5 + Math.random() * 2.5,
        vy: 28 + Math.random() * 48,
        alpha: 0.25 + Math.random() * 0.55
      });
    }
  }

  function renderForgeFrame(nowMs) {
    if (!ctx) return;
    var dt = state.lastFrameMs ? Math.min(0.05, Math.max(0.001, (nowMs - state.lastFrameMs) / 1000)) : 0.016;
    state.lastFrameMs = nowMs;
    var ts = (J && typeof J.getTimeScale === 'function') ? J.getTimeScale() : 1;
    var effDt = dt * ts;
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 720;

    var cam = (J && typeof J.sampleCamera === 'function') ? J.sampleCamera(dt) : { offsetX: 0, offsetY: 0 };
    var sp = anvilSpring.update(effDt);
    var anvilEl = $('anvilIcon');
    if (anvilEl && anvilEl.style) {
      anvilEl.style.transform = 'scale(' + sp.sx.toFixed(3) + ',' + sp.sy.toFixed(3) + ')';
    }

    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.translate(cam.offsetX, cam.offsetY);

    var actCfg = (CFG.PACING_ACTS && CFG.PACING_ACTS[state.act - 1]) || { glowColor: '#f59e0b' };
    var bg = ctx.createRadialGradient(w / 2, h * 0.85, 40, w / 2, h * 0.65, Math.max(w, h) * 0.9);
    bg.addColorStop(0, actCfg.glowColor);
    bg.addColorStop(0.32, '#451a03');
    bg.addColorStop(1, '#140f17');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Rising ambient forge embers
    for (var i = 0; i < state.embers.length; i++) {
      var e = state.embers[i];
      e.y -= e.vy * effDt;
      if (e.y < -10) {
        e.y = h + 10;
        e.x = (e.x + 97) % w;
      }
      ctx.fillStyle = 'rgba(253, 224, 71, ' + e.alpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }

    sparks.update(effDt);
    sparks.draw(ctx);
    ctx.restore();

    if (isVersusActive()) updateRivalStrip();

    if (state.started && !state.ended) {
      state.rafId = requestAnimationFrame(renderForgeFrame);
    }
  }

  function updateHud() {
    if ($('scoreVal')) $('scoreVal').textContent = String(state.score);
    if ($('actVal')) $('actVal').textContent = String(state.act);
    if ($('timeVal')) $('timeVal').textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
    var timerPill = $('timerPill');
    if (timerPill) {
      timerPill.hidden = isVersusActive();
      timerPill.classList.toggle('warn', state.timeLeft <= 15);
    }
    var lifePill = $('lifePill');
    if (lifePill) {
      var str = '';
      var maxL = CFG.LIVES || 4;
      for (var i = 0; i < maxL; i++) str += i < state.lives ? '❤️' : '🖤';
      lifePill.textContent = str;
      lifePill.hidden = isVersusActive();
    }
    var combo = $('comboBadge');
    if (combo) {
      if (state.streak >= 2) {
        combo.hidden = false;
        combo.textContent = '🔥 x' + Math.min(4, 1 + Math.floor(state.streak / 3)) + ' · ' + state.streak;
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
      sp.textContent = '⚒️ ' + (o.name || 'คู่แข่ง') + ' ' + sc;
      strip.appendChild(sp);
    });
    strip.hidden = false;
  }

  function updateActAndBgm() {
    var dur = CFG.DURATION_SEC || 60;
    var progress = Math.max(0, 1 - state.timeLeft / dur);
    var acts = CFG.PACING_ACTS || [];
    var nextAct = 1;
    var intensity = 0.45;
    for (var i = 0; i < acts.length; i++) {
      if (progress >= acts[i].minProgress) {
        nextAct = acts[i].act;
        intensity = acts[i].bgmIntensity;
      }
    }
    if (state.streak >= (CFG.FEVER_THRESHOLD || 4)) intensity = Math.min(1, intensity + 0.12);
    state.act = nextAct;
    try {
      if (K && K.sound && typeof K.sound.setBgmIntensity === 'function') K.sound.setBgmIntensity(intensity);
    } catch (_) { /* audio never blocks gameplay */ }
  }

  function appendHighlightedWord(container, prefix, diffText, suffix, highlightClass) {
    container.textContent = '';
    if (prefix) container.appendChild(document.createTextNode(prefix));
    var hl = document.createElement('span');
    hl.className = highlightClass;
    hl.textContent = diffText;
    container.appendChild(hl);
    if (suffix) container.appendChild(document.createTextNode(suffix));
  }

  function showExplain(item, isRequeued) {
    var box = $('explainBanner');
    if (!box) return;
    var d = item.diff || DATA.diffSegments(item.correct, item.wrong);
    if ($('explainTitle')) {
      $('explainTitle').textContent = isRequeued ? 'จำจุดต่างไว้ — เดี๋ยวกลับมาหลอมซ้ำ!' : 'เปรียบเทียบตัวสะกด';
    }
    if ($('diffWrongWord')) {
      appendHighlightedWord($('diffWrongWord'), d.prefix, d.wrongDiff, d.suffix, 'hl-wrong');
    }
    if ($('diffCorrectWord')) {
      appendHighlightedWord($('diffCorrectWord'), d.prefix, d.correctDiff, d.suffix, 'hl-correct');
    }
    if ($('explainText')) $('explainText').textContent = item.explain;
    box.hidden = false;
    if (state.explainTimerId) clearTimeout(state.explainTimerId);
    state.explainTimerId = setTimeout(function () { box.hidden = true; }, CFG.EXPLAIN_MS || 2200);
  }

  function reportScoreIfVersus() {
    if (isVersusActive() && vs && typeof vs.report === 'function') {
      vs.report(state.score, { correct: state.correctCount });
    }
  }

  function renderIngots(item) {
    var grid = $('ingotGrid');
    if (!grid) return;
    grid.textContent = '';
    item.options.forEach(function (opt, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ingot-btn';
      btn.dataset.correct = opt.isCorrect ? '1' : '0';
      var hint = document.createElement('span');
      hint.className = 'k-hint';
      hint.textContent = 'กด ' + (idx + 1);
      var word = document.createElement('span');
      word.textContent = opt.text;
      btn.appendChild(hint);
      btn.appendChild(word);
      btn.addEventListener('click', function () { strikeIngot(idx); });
      grid.appendChild(btn);
    });
  }

  function loadNextItem() {
    if (state.ended) return;
    if ($('explainBanner')) $('explainBanner').hidden = true;
    state.locked = false;

    var item = state.masteryLoop ? state.masteryLoop.next() : null;
    if (!item) {
      if (isVersusActive()) {
        var refill = DATA.generateRound({
          cat: state.selectedCat,
          count: 16,
          maxChoices: isNarrowViewport() ? 2 : 3
        }, state.rng);
        state.masteryLoop = window.KampaiEngines.createMasteryLoop({
          items: refill,
          roundSize: refill.length,
          maxRetries: 0,
          feverThreshold: CFG.FEVER_THRESHOLD || 4,
          rng: state.rng
        });
        item = state.masteryLoop.next();
      } else {
        endGame('cleared');
        return;
      }
    }

    state.currentItem = item;
    state.qStartMs = performance.now();
    var catObj = (DATA.CATS || []).find(function (c) { return c.key === item.cat; });
    if ($('catBadge')) $('catBadge').textContent = catObj ? (catObj.icon + ' ' + catObj.label) : '⚒️ หลอมอักษร';
    if ($('progressText')) $('progressText').textContent = 'ตอบแล้ว ' + state.answered + ' คำ · ถูก ' + state.correctCount + ' คำ';
    if ($('feedbackLine')) { $('feedbackLine').textContent = ''; $('feedbackLine').className = 'feedback-line'; }

    renderIngots(item);
    updateHud();
    speakThai(item.correct);
  }

  function strikeIngot(idx) {
    if (!state.started || state.ended || state.locked || !state.currentItem) return;
    var item = state.currentItem;
    var opt = item.options[idx];
    if (!opt) return;
    state.locked = true;
    state.answered += 1;

    var btns = document.querySelectorAll('#ingotGrid .ingot-btn');
    btns.forEach(function (b, bi) {
      if (item.options[bi] && item.options[bi].isCorrect) b.classList.add('correct');
      else if (bi === idx) b.classList.add('wrong');
      else b.classList.add('dim');
    });

    var rec = state.masteryLoop
      ? state.masteryLoop.record(item.id, opt.isCorrect)
      : { streak: opt.isCorrect ? state.streak + 1 : 0, reQueued: false };
    state.streak = rec.streak;
    if (state.streak > state.maxStreak) state.maxStreak = state.streak;

    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 720;

    if (opt.isCorrect) {
      state.correctCount += 1;
      var elapsedSec = Math.max(0, (performance.now() - state.qStartMs) / 1000);
      var speedBonus = Math.max(0, Math.round((CFG.SPEED_BONUS_MAX || 10) * Math.max(0, 1 - elapsedSec / 6)));
      var mult = Math.min(4, 1 + Math.floor(state.streak / 3));
      var gained = ((CFG.POINTS_BASE || 15) + speedBonus) * mult;
      state.score += gained;
      reportScoreIfVersus();

      soundCall('correct');
      if (state.streak >= 3) soundCall('streak');
      juiceFeedback(state.streak >= 4 ? 'large' : 'medium', { x: w / 2, y: h * 0.45 });
      anvilSpring.trigger(1.30, 0.72);
      sparks.spawn(w / 2, h * 0.46, { count: state.streak >= 4 ? 26 : 16, shape: 'spark', color: '#fde047' });
      if ($('feedbackLine')) {
        $('feedbackLine').textContent = '+' + gained + ' คมกริบ! "' + item.correct + '" ถูกต้อง';
        $('feedbackLine').className = 'feedback-line good';
      }
      updateHud();
      state.nextTimerId = setTimeout(loadNextItem, 760);
    } else {
      state.wrongItems.push(item);
      if (!isVersusActive()) {
        state.lives = Math.max(0, state.lives - 1);
      } else {
        state.score = Math.max(0, state.score - 5);
        reportScoreIfVersus();
      }
      soundCall('wrong');
      juiceFeedback('small', { x: w / 2, y: h * 0.45 });
      anvilSpring.trigger(0.88, 1.15);
      if ($('feedbackLine')) {
        $('feedbackLine').textContent = 'ผิดจุด! คำถูกคือ "' + item.correct + '"';
        $('feedbackLine').className = 'feedback-line bad';
      }
      showExplain(item, rec.reQueued);
      updateHud();

      if (!isVersusActive() && state.lives <= 0) {
        state.nextTimerId = setTimeout(function () { endGame('lives'); }, 1500);
        return;
      }
      state.nextTimerId = setTimeout(loadNextItem, CFG.EXPLAIN_MS || 2200);
    }
  }

  function beginRound(modeName, rngFn) {
    clearTimers();
    state.ended = false;
    state.locked = false;
    state.started = true;
    state.mode = modeName || 'solo';
    state.rng = typeof rngFn === 'function' ? rngFn : Math.random;
    state.score = 0;
    state.lives = CFG.LIVES || 4;
    state.timeLeft = CFG.DURATION_SEC || 60;
    state.act = 1;
    state.streak = 0;
    state.maxStreak = 0;
    state.correctCount = 0;
    state.answered = 0;
    state.wrongItems = [];
    state.lastRivalStripKey = '';
    if (sparks && sparks.clear) sparks.clear();

    var items = DATA.generateRound({
      cat: state.selectedCat,
      count: CFG.ROUND_ITEMS || 20,
      maxChoices: isNarrowViewport() ? 2 : 3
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
    if ($('learningModal')) $('learningModal').classList.remove('on');
    if ($('endModal')) $('endModal').classList.remove('on');
    if ($('hud')) $('hud').hidden = false;
    if ($('forgePlay')) $('forgePlay').hidden = false;

    soundCall('unlock');
    try {
      if (K && K.sound && typeof K.sound.bgmStart === 'function') K.sound.bgmStart();
    } catch (_) { /* audio never blocks gameplay */ }
    updateActAndBgm();
    updateTtsButton();
    resizeCanvas();
    loadNextItem();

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
    }

    state.lastFrameMs = 0;
    state.rafId = requestAnimationFrame(renderForgeFrame);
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
    if ($('forgePlay')) $('forgePlay').hidden = true;
    if ($('explainBanner')) $('explainBanner').hidden = true;

    var acc = state.answered > 0 ? state.correctCount / state.answered : 0;
    var stars = acc >= 0.85 ? 3 : (acc >= 0.6 ? 2 : (state.correctCount > 0 ? 1 : 0));
    if ($('finalStars')) $('finalStars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    if ($('finalScore')) $('finalScore').textContent = String(state.score);
    if ($('finalDetail')) {
      $('finalDetail').textContent = 'หลอมถูก ' + state.correctCount + ' / ' + state.answered + ' คำ · คอมโบสูงสุด ' + state.maxStreak;
    }

    var revBox = $('reviewBox');
    var revList = $('reviewList');
    if (revBox && revList) {
      revList.textContent = '';
      var seen = {};
      var uniq = state.wrongItems.filter(function (w) {
        if (seen[w.id]) return false;
        seen[w.id] = true;
        return true;
      });
      if (uniq.length) {
        uniq.slice(0, 8).forEach(function (w) {
          var li = document.createElement('li');
          li.textContent = '✅ ' + w.correct + ' (ไม่ใช่ ' + w.wrong + ') — ' + w.explain;
          revList.appendChild(li);
        });
        revBox.hidden = false;
      } else {
        revBox.hidden = true;
      }
    }

    renderLeaderboard('scoreListGameover', K && K.leaderboard);
    if ($('endModal')) $('endModal').classList.add('on');
  }

  function ensureVersus() {
    if (vs) return vs;
    if (window.KampaiVersus && typeof window.KampaiVersus.create === 'function') {
      vs = window.KampaiVersus.create({
        rankBy: 'correct',
        duration: CFG.ONLINE_DURATION || 60,
        title: CFG.TITLE || 'มือปราบคำผิด',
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
  if ($('catSelect')) $('catSelect').addEventListener('change', function () {
    state.selectedCat = $('catSelect').value || 'all';
  });
  if ($('btnStart')) $('btnStart').addEventListener('click', function () { beginRound('solo', Math.random); });
  if ($('btnVersus')) $('btnVersus').addEventListener('click', function () {
    soundCall('unlock');
    var inst = ensureVersus();
    if (inst && typeof inst.openMenu === 'function') inst.openMenu();
  });
  if ($('btnLearn')) $('btnLearn').addEventListener('click', function () {
    renderDictionary();
    if ($('startModal')) $('startModal').classList.remove('on');
    if ($('learningModal')) $('learningModal').classList.add('on');
  });
  if ($('btnCloseLearn')) $('btnCloseLearn').addEventListener('click', function () {
    if ($('learningModal')) $('learningModal').classList.remove('on');
    if ($('startModal')) $('startModal').classList.add('on');
  });
  if ($('btnRestart')) $('btnRestart').addEventListener('click', function () { beginRound('solo', Math.random); });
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
    if ($('forgePlay')) $('forgePlay').hidden = true;
    if ($('startModal')) $('startModal').classList.add('on');
  });
  if ($('btn-tts-toggle')) $('btn-tts-toggle').addEventListener('click', toggleTts);
  if ($('btn-speak-word')) $('btn-speak-word').addEventListener('click', function () {
    if (state.currentItem) speakThai(state.currentItem.correct);
  });
  if ($('btnProjector')) $('btnProjector').addEventListener('click', function () {
    if (window.KampaiClassroom && typeof window.KampaiClassroom.toggleProjector === 'function') {
      window.KampaiClassroom.toggleProjector();
    }
  });
  function openWorksheet() {
    window.open('/games/thai/spelling-worksheet.html', '_blank', 'noopener');
  }
  if ($('btnWorksheet')) $('btnWorksheet').addEventListener('click', openWorksheet);
  if ($('btnWorksheetEnd')) $('btnWorksheetEnd').addEventListener('click', openWorksheet);
  if ($('btnFinishTest')) $('btnFinishTest').addEventListener('click', function () {
    if (!state.started && !state.ended) beginRound('solo', Math.random);
    endGame('test');
  });

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('keydown', function (e) {
    if (!state.started || state.ended || state.locked) return;
    var idx = ['1', '2', '3'].indexOf(e.key);
    if (idx >= 0) strikeIngot(idx);
  });

  // Boot Audio v2 + SDK
  try {
    if (K && K.sound) {
      if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(CFG.BGM_PRESET || 'adventure');
      if (typeof K.sound.mountToggles === 'function') K.sound.mountToggles();
    }
  } catch (_) { /* audio never blocks gameplay */ }
  populateCategories();
  ensureVersus();
  resizeCanvas();

  if (K && typeof K.onReady === 'function') {
    K.onReady(function () {
      renderPlayer();
      renderLeaderboard('scoreList', K.leaderboard);
    });
  } else {
    renderLeaderboard('scoreList', []);
  }

  window.KAMPAI_GAME = {
    start: function () { beginRound('solo', Math.random); },
    restart: function () { beginRound('solo', Math.random); }
  };
})();
