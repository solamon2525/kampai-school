/* game.js — Pizza Master Chef (เชฟพิซซ่าเศษส่วน) Core v2 + Thai TTS Ducking (IIFE) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG || {};
  var DATA = window.GAME_DATA || {};
  var K = window.KAMPAI;
  var J = window.KampaiJuice;

  if (K && typeof K.setSlug === 'function') K.setSlug(CFG.SLUG || 'pizza-master-chef');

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

  function mulberry32(seed) {
    var a = (Number(seed) >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getDailySeed() {
    var d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  var state = {
    started: false,
    ended: false,
    paused: false,
    pausedPendingNext: false,
    locked: false,
    mode: 'classic', // classic | equivalent | compare | mixed | half | speed | daily | online | versus
    selectedMode: 'classic',
    ttsEnabled: true,
    score: 0,
    lives: CFG.LIVES || 4,
    timeLeft: CFG.DURATION_SEC || 60,
    durationSec: CFG.DURATION_SEC || 60,
    act: 1,
    streak: 0,
    maxStreak: 0,
    served: 0,
    answered: 0,
    currentOrder: null,
    selected: [],
    sliceToppings: [],
    targetTopping: null,
    wrongOrders: [],
    rng: Math.random,
    masteryLoop: null,
    vsInRound: false,
    vsMode: null,
    lastRivalStripKey: '',
    rotAngle: -Math.PI / 2,
    rafId: 0,
    lastFrameMs: 0,
    timerId: null,
    nextTimerId: null,
    explainTimerId: null,
    feedbackTimerId: null,
    steamPhase: 0,
    pizzaHitAreas: []
  };

  var vs = null;
  var canvas = $('pizzaCanvas');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  var miniCanvas = $('miniPieCanvas');
  var miniCtx = miniCanvas && miniCanvas.getContext ? miniCanvas.getContext('2d') : null;
  var explainCanvas = $('explainPieCanvas');
  var explainCtx = explainCanvas && explainCanvas.getContext ? explainCanvas.getContext('2d') : null;

  var ovenSpring = (J && typeof J.createSpringScale === 'function')
    ? J.createSpringScale({ stiffness: 250, damping: 14 })
    : { trigger: function () {}, update: function () { return { sx: 1, sy: 1 }; }, reset: function () {} };

  var particles = (J && typeof J.createParticlePool === 'function')
    ? J.createParticlePool(96)
    : { spawn: function () {}, update: function () {}, draw: function () {}, clear: function () {} };

  // Safe DOM helpers
  function showToast(msg) {
    var layer = $('toastLayer');
    if (!layer) return;
    var el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = String(msg);
    layer.appendChild(el);
    setTimeout(function () { el.remove(); }, 2500);
  }

  function renderLeaderboard(listId, rows) {
    var el = $(listId);
    if (!el) return;
    el.textContent = '';
    var list = Array.isArray(rows) ? rows : [];
    if (!list.length) {
      var empty = document.createElement('li');
      empty.className = 'lb-empty';
      empty.textContent = 'ยังไม่มีผู้เล่น — เป็นเชฟคนแรกสิ!';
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

  // Audio v2 & TTS (respects visible #btn-tts-toggle)
  function speakThai(text) {
    if (!state.ttsEnabled || !text) return;
    try {
      if (K && K.sound && typeof K.sound.speak === 'function') K.sound.speak(String(text), 'th-TH', true);
    } catch (_) { /* audio never blocks gameplay */ }
  }

  function updateTtsButton() {
    var btn = $('btn-tts-toggle');
    if (!btn) return;
    btn.classList.toggle('on', state.ttsEnabled);
    btn.classList.toggle('off', !state.ttsEnabled);
    btn.setAttribute('aria-pressed', state.ttsEnabled ? 'true' : 'false');
    btn.textContent = state.ttsEnabled ? '🗣️ เสียงอ่าน: เปิด' : '🔇 เสียงอ่าน: ปิด';
  }

  function toggleTts() {
    state.ttsEnabled = !state.ttsEnabled;
    updateTtsButton();
    if (!state.ttsEnabled) soundCall('stopSpeak');
    else if (state.currentOrder) speakThai(state.currentOrder.thaiText);
  }

  function clearTimers() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    if (state.nextTimerId) { clearTimeout(state.nextTimerId); state.nextTimerId = null; }
    if (state.explainTimerId) { clearTimeout(state.explainTimerId); state.explainTimerId = null; }
    if (state.feedbackTimerId) { clearTimeout(state.feedbackTimerId); state.feedbackTimerId = null; }
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = 0; }
  }

  function isCompetitiveMode() {
    return state.mode === 'online' || state.mode === 'versus' || state.mode === 'daily';
  }

  function isVersusActive() {
    return state.vsInRound === true && (state.vsMode === 'local' || state.vsMode === 'online');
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
  }

  function countSelected() {
    var c = 0;
    for (var i = 0; i < state.selected.length; i++) if (state.selected[i]) c++;
    return c;
  }

  function updateHud() {
    var scoreVal = $('scoreVal');
    var actVal = $('actVal');
    var timeVal = $('timeVal');
    var timerPill = $('timerPill');
    var lifePill = $('lifePill');
    var combo = $('comboBadge');

    if (scoreVal) scoreVal.textContent = String(state.score);
    if (actVal) actVal.textContent = String(state.act);
    if (timeVal) timeVal.textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
    if (timerPill) {
      timerPill.hidden = isVersusActive();
      timerPill.classList.toggle('warn', state.timeLeft <= 15);
    }
    if (lifePill) {
      var hearts = '';
      var maxL = CFG.LIVES || 4;
      for (var i = 0; i < maxL; i++) hearts += i < state.lives ? '❤️' : '🖤';
      lifePill.textContent = hearts;
      lifePill.hidden = isVersusActive();
    }
    if (combo) {
      if (state.streak >= 2) {
        combo.hidden = false;
        combo.textContent = '🔥 x' + Math.min(4, 1 + Math.floor(state.streak / 3)) + ' · ' + state.streak;
        combo.classList.toggle('fever', state.streak >= (CFG.FEVER_THRESHOLD || 4));
      } else {
        combo.hidden = true;
      }
    }
    updateSelectedHint();
    updateRivalStrip();
  }

  function updateSelectedHint() {
    var hint = $('selectedHint');
    var order = state.currentOrder;
    if (!hint || !order) return;
    if (order.kind === 'compare') {
      hint.textContent = 'เทียบถาดซ้าย ' + order.left.n + '/' + order.left.d + ' กับขวา ' + order.right.n + '/' + order.right.d;
    } else {
      hint.textContent = 'เลือกแล้ว ' + countSelected() + ' / ' + order.totalSlices + ' ชิ้น';
    }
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
      var chip = document.createElement('span');
      chip.textContent = '👨‍🍳 ' + (o.name || 'คู่แข่ง') + ' ' + sc;
      strip.appendChild(chip);
    });
    strip.hidden = false;
  }

  function updateActAndBgm() {
    var progress = state.durationSec > 0 ? Math.max(0, 1 - state.timeLeft / state.durationSec) : 0;
    var acts = CFG.PACING_ACTS || [];
    var nextAct = 1;
    var intensity = 0.42;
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

  function showFeedback(text, good) {
    var el = $('feedbackBanner');
    if (!el) return;
    el.textContent = String(text);
    el.className = 'feedback-banner show ' + (good ? 'good' : 'bad');
    if (state.feedbackTimerId) clearTimeout(state.feedbackTimerId);
    state.feedbackTimerId = setTimeout(function () {
      el.classList.remove('show');
    }, good ? 1100 : 1600);
  }

  function drawSinglePie(targetCtx, cx, cy, r, filled, d, fillCol) {
    var step = (Math.PI * 2) / Math.max(1, d);
    for (var i = 0; i < d; i++) {
      var a0 = -Math.PI / 2 + i * step;
      var a1 = a0 + step;
      targetCtx.beginPath();
      targetCtx.moveTo(cx, cy);
      targetCtx.arc(cx, cy, r, a0, a1);
      targetCtx.closePath();
      targetCtx.fillStyle = i < filled ? fillCol : '#fef3c7';
      targetCtx.fill();
      targetCtx.lineWidth = 1.5;
      targetCtx.strokeStyle = '#92400e';
      targetCtx.stroke();
    }
  }

  function drawPieDiagram(targetCtx, w, h, n, d, fillCol) {
    if (!targetCtx) return;
    targetCtx.clearRect(0, 0, w, h);
    var safeD = Math.max(1, Number(d) || 1);
    var safeN = Math.max(0, Number(n) || 0);
    if (safeN > safeD) {
      var wholes = Math.floor(safeN / safeD);
      var rem = safeN % safeD;
      var totalPies = wholes + (rem > 0 ? 1 : 0);
      var cellW = w / totalPies;
      var rMulti = Math.min(cellW * 0.42, h * 0.36);
      for (var p = 0; p < totalPies; p++) {
        var fillCount = p < wholes ? safeD : rem;
        drawSinglePie(targetCtx, cellW * (p + 0.5), h / 2, rMulti, fillCount, safeD, fillCol);
      }
      return;
    }
    drawSinglePie(targetCtx, w / 2, h / 2, Math.min(w, h) * 0.42, Math.min(safeN, safeD), safeD, fillCol);
  }

  function showExplain(order, isRequeued) {
    var box = $('explainBanner');
    var title = $('explainTitle');
    var text = $('explainText');
    if (!box || !title || !text) return;
    title.textContent = isRequeued ? 'ยังไม่ตรงนะ — เดี๋ยวลูกค้ากลับมาสั่งซ้ำ!' : 'ดูเฉลยเศษส่วนนี้กัน';
    text.textContent = order.explain;
    if (explainCtx) {
      drawPieDiagram(explainCtx, 76, 76, order.displayN, order.displayD, '#f59e0b');
    }
    box.hidden = false;
    if (state.explainTimerId) clearTimeout(state.explainTimerId);
    state.explainTimerId = setTimeout(function () {
      box.hidden = true;
    }, CFG.EXPLAIN_MS || 2000);
  }

  function setupHalfToppings(order) {
    var tList = DATA.TOPPINGS || [];
    var target = order.topping || tList[0];
    state.targetTopping = target;
    var arr = new Array(order.totalSlices).fill(null);
    var indices = [];
    for (var i = 0; i < order.totalSlices; i++) indices.push(i);
    for (var j = indices.length - 1; j > 0; j--) {
      var k = Math.floor(state.rng() * (j + 1));
      var tmp = indices[j];
      indices[j] = indices[k];
      indices[k] = tmp;
    }
    // Always leave at least 1 decoy slice when n < totalSlices (e.g. d=2, n=1 -> 1 target + 1 decoy)
    var countTarget = order.n < order.totalSlices
      ? Math.min(order.totalSlices - 1, order.n + (order.n + 1 < order.totalSlices ? 1 : 0))
      : order.totalSlices;
    for (var a = 0; a < countTarget; a++) arr[indices[a]] = target;
    for (var b = countTarget; b < order.totalSlices; b++) {
      var other = tList[(indices[b] + 1) % tList.length];
      if (other.key === target.key) other = tList[(indices[b] + 2) % tList.length];
      arr[indices[b]] = other;
    }
    state.sliceToppings = arr;
  }

  function loadNextOrder() {
    if (state.ended) return;
    if ($('explainBanner')) $('explainBanner').hidden = true;
    state.locked = false;

    var order = state.masteryLoop ? state.masteryLoop.next() : null;
    if (!order) {
      if (isVersusActive()) {
        // Refill deterministic loop during timed versus round
        var refill = DATA.generateRound(state.mode === 'online' || state.mode === 'versus' ? 'classic' : state.mode, 16, state.rng);
        state.masteryLoop = window.KampaiEngines.createMasteryLoop({
          items: refill,
          roundSize: refill.length,
          maxRetries: 0,
          feverThreshold: CFG.FEVER_THRESHOLD || 4,
          rng: state.rng
        });
        order = state.masteryLoop.next();
      } else {
        endGame('cleared');
        return;
      }
    }

    state.currentOrder = order;
    state.selected = new Array(order.totalSlices).fill(false);
    state.sliceToppings = [];
    state.targetTopping = null;
    if (order.category === 'half') setupHalfToppings(order);

    // Update order ticket UI
    var modeCfg = (CFG.MODES && CFG.MODES[order.category]) || { name: 'คลาสสิก' };
    if ($('modeTag')) $('modeTag').textContent = modeCfg.name;
    if ($('equivBadge')) $('equivBadge').hidden = !order.isEquivalent;
    if ($('toppingTag')) {
      if (order.category === 'half' && state.targetTopping) {
        $('toppingTag').textContent = 'เฉพาะ' + state.targetTopping.emoji + ' ' + state.targetTopping.name;
        $('toppingTag').hidden = false;
      } else {
        $('toppingTag').hidden = true;
      }
    }
    if ($('orderFraction')) {
      if (order.kind === 'compare') {
        $('orderFraction').textContent = order.left.n + '/' + order.left.d + '  ?  ' + order.right.n + '/' + order.right.d;
      } else if (order.category === 'mixed') {
        var whole = Math.floor(order.n / order.d);
        var rem = order.n % order.d;
        $('orderFraction').textContent = whole + ' ' + rem + '/' + order.d;
      } else {
        $('orderFraction').textContent = order.displayN + '/' + order.displayD;
      }
    }

    var custCard = $('customerCard');
    var custBadge = $('customerBadge');
    if ($('customerEmoji')) $('customerEmoji').textContent = order.customerEmoji || '🐰';
    if (custCard) {
      custCard.classList.toggle('vip', Boolean(order.isGolden || order.customerType === 'vip'));
      custCard.classList.toggle('angry', order.customerType === 'angry');
    }
    if (custBadge) {
      if (order.isGolden) {
        custBadge.textContent = '⭐ x2 ทอง';
        custBadge.hidden = false;
      } else if (order.customerType === 'angry') {
        custBadge.textContent = '🔥 เร่งด่วน';
        custBadge.hidden = false;
      } else {
        custBadge.hidden = true;
      }
    }

    var isCmp = order.kind === 'compare';
    if ($('compareControls')) $('compareControls').hidden = !isCmp;
    if ($('serveControls')) $('serveControls').hidden = isCmp;
    if ($('miniPieBox')) {
      $('miniPieBox').hidden = isCmp || order.category === 'mixed';
      if (!isCmp && order.category !== 'mixed' && miniCtx) {
        drawPieDiagram(miniCtx, 64, 64, order.displayN, order.displayD, '#ef4444');
      }
    }

    ovenSpring.trigger(1.16, 0.88);
    updateHud();
    speakThai(order.thaiText);
  }

  function adjustSlice(delta) {
    if (!state.started || state.paused || state.locked || !state.currentOrder || state.currentOrder.kind === 'compare') return;
    if (delta > 0) {
      for (var i = 0; i < state.selected.length; i++) {
        if (!state.selected[i]) { state.selected[i] = true; break; }
      }
    } else {
      for (var j = state.selected.length - 1; j >= 0; j--) {
        if (state.selected[j]) { state.selected[j] = false; break; }
      }
    }
    soundCall('click');
    ovenSpring.trigger(1.06, 0.95);
    updateSelectedHint();
  }

  function reportScoreIfVersus() {
    if (isVersusActive() && vs && typeof vs.report === 'function') {
      vs.report(state.score, { correct: state.served });
    }
  }

  function handleOutcome(isCorrect) {
    var order = state.currentOrder;
    if (!order || state.locked) return;
    state.locked = true;
    state.answered += 1;

    var res = state.masteryLoop
      ? state.masteryLoop.record(order.id, isCorrect)
      : { streak: isCorrect ? state.streak + 1 : 0, reQueued: false };

    state.streak = res.streak;
    if (state.streak > state.maxStreak) state.maxStreak = state.streak;

    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 720;

    if (isCorrect) {
      state.served += 1;
      var modeCfg = (CFG.MODES && CFG.MODES[order.category]) || { points: 12, bonus: 5 };
      var mult = Math.min(4, 1 + Math.floor(state.streak / 3)) * (order.isGolden ? (CFG.GOLDEN_MULT || 2) : 1);
      var gained = modeCfg.points * mult;
      state.score += gained;
      reportScoreIfVersus();

      soundCall('correct');
      if (state.streak >= 3) soundCall('streak');
      juiceFeedback(state.streak >= 4 ? 'large' : 'medium', {
        x: w / 2, y: h * 0.52
      });
      ovenSpring.trigger(1.24, 0.80);
      particles.spawn(w / 2, h * 0.52, { count: state.streak >= 4 ? 22 : 14, shape: 'star', color: '#facc15' });

      var factKey = order.displayN + '/' + order.displayD;
      var fact = (DATA.EQUIVALENT_FACTS && order.isEquivalent) ? DATA.EQUIVALENT_FACTS[factKey] : '';
      var comp = DATA.COMPLIMENTS[state.served % DATA.COMPLIMENTS.length];
      showFeedback('+' + gained + ' ' + comp + (fact ? ' · ' + fact : ''), true);
      updateHud();
      state.nextTimerId = setTimeout(loadNextOrder, 720);
    } else {
      state.wrongOrders.push(order);
      if (!isVersusActive()) {
        state.lives = Math.max(0, state.lives - 1);
      } else {
        state.score = Math.max(0, state.score - 4);
        reportScoreIfVersus();
      }
      soundCall('wrong');
      juiceFeedback('small', { x: w / 2, y: h * 0.52 });
      ovenSpring.trigger(0.90, 1.12);
      showFeedback('ยังไม่ตรงนะ ลองดูวิธีคิด!', false);
      showExplain(order, res.reQueued);
      updateHud();

      if (!isVersusActive() && state.lives <= 0) {
        state.nextTimerId = setTimeout(function () { endGame('lives'); }, 1200);
        return;
      }
      state.nextTimerId = setTimeout(loadNextOrder, CFG.EXPLAIN_MS || 2000);
    }
  }

  function serveOrder() {
    if (!state.started || state.paused || state.locked || !state.currentOrder) return;
    var order = state.currentOrder;
    if (order.kind === 'compare') return;
    var pickedCount = countSelected();
    var ok = pickedCount === order.n;
    if (ok && order.category === 'half' && state.targetTopping) {
      for (var i = 0; i < state.selected.length; i++) {
        if (state.selected[i] && (!state.sliceToppings[i] || state.sliceToppings[i].key !== state.targetTopping.key)) {
          ok = false;
          break;
        }
      }
    }
    handleOutcome(ok);
  }

  function answerCompare(sign) {
    if (!state.started || state.paused || state.locked || !state.currentOrder) return;
    if (state.currentOrder.kind !== 'compare') return;
    handleOutcome(sign === state.currentOrder.answerSign);
  }

  // Canvas Rendering (Wood counter + oven glow + interactive pizza trays + pooled particles)
  function drawPizzaTray(cx, cy, radius, totalSlices, offsetIdx, order, clickable, hitList) {
    if (!ctx) return;
    ctx.save();
    var sp = ovenSpring.update(0);
    ctx.translate(cx, cy);
    ctx.scale(sp.sx, sp.sy);

    // Shadow & pan rim
    ctx.beginPath();
    ctx.arc(0, 8, radius + 12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, radius + 9, 0, Math.PI * 2);
    ctx.fillStyle = order.isGolden ? '#facc15' : '#cbd5e1';
    ctx.fill();

    // Crust
    ctx.beginPath();
    ctx.arc(0, 0, radius + 2, 0, Math.PI * 2);
    ctx.fillStyle = '#c27834';
    ctx.fill();

    var step = (Math.PI * 2) / Math.max(1, totalSlices);
    var baseRot = order.kind === 'compare' ? -Math.PI / 2 : state.rotAngle;

    for (var i = 0; i < totalSlices; i++) {
      var globalIdx = offsetIdx + i;
      var a0 = baseRot + i * step;
      var a1 = a0 + step;
      var isSel = order.kind === 'compare'
        ? (i < order._cmpN)
        : Boolean(state.selected[globalIdx]);

      var midA = (a0 + a1) / 2;
      var pop = isSel ? 9 : 0;
      var ox = Math.cos(midA) * pop;
      var oy = Math.sin(midA) * pop;

      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.arc(ox, oy, radius - 8, a0, a1);
      ctx.closePath();

      var grad = ctx.createRadialGradient(ox, oy, 8, ox, oy, radius - 8);
      if (isSel) {
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.75, '#f59e0b');
        grad.addColorStop(1, '#d97706');
      } else {
        grad.addColorStop(0, '#451a03');
        grad.addColorStop(1, '#7c2d12');
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = isSel ? 3 : 2;
      ctx.strokeStyle = isSel ? '#fef9c3' : '#c2410c';
      ctx.stroke();

      // Topping dots / emojis
      var showTopping = isSel || order.category === 'half';
      if (showTopping) {
        var topEmoji = (order.category === 'half' && state.sliceToppings[globalIdx])
          ? state.sliceToppings[globalIdx].emoji
          : (order.topping ? order.topping.emoji : '🍕');
        var tx = ox + Math.cos(midA) * (radius * 0.56);
        var ty = oy + Math.sin(midA) * (radius * 0.56);
        ctx.font = Math.max(16, Math.round(radius * 0.22)) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(topEmoji, tx, ty);
      }

      if (clickable && hitList) {
        hitList.push({ cx: cx, cy: cy, r: radius, a0: a0, a1: a1, idx: globalIdx });
      }
    }

    ctx.restore();
  }

  function renderFrame(nowMs) {
    if (!ctx) return;
    var dt = state.lastFrameMs ? Math.min(0.05, Math.max(0.001, (nowMs - state.lastFrameMs) / 1000)) : 0.016;
    state.lastFrameMs = nowMs;
    var timeScale = (J && typeof J.getTimeScale === 'function') ? J.getTimeScale() : 1;
    var effDt = dt * timeScale;

    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 720;

    // Subtle bakery glow & camera shake
    var cam = (J && typeof J.sampleCamera === 'function') ? J.sampleCamera(dt) : { offsetX: 0, offsetY: 0, roll: 0 };
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.translate(cam.offsetX, cam.offsetY);

    var bg = ctx.createRadialGradient(w / 2, h * 0.35, 30, w / 2, h * 0.5, Math.max(w, h) * 0.8);
    if (state.act === 3) {
      bg.addColorStop(0, '#c2410c');
      bg.addColorStop(0.6, '#7f1d1d');
      bg.addColorStop(1, '#290a0a');
    } else if (state.act === 2) {
      bg.addColorStop(0, '#b91c1c');
      bg.addColorStop(0.6, '#7c2d12');
      bg.addColorStop(1, '#3b0e0e');
    } else {
      bg.addColorStop(0, '#dc2626');
      bg.addColorStop(0.6, '#991b1b');
      bg.addColorStop(1, '#450a0a');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle wood counter plank lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 2;
    for (var py = Math.round(h * 0.58); py < h; py += 38) {
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
    }

    ovenSpring.update(effDt);
    particles.update(effDt);

    var order = state.currentOrder;
    state.pizzaHitAreas = [];
    if (order && state.started) {
      if (!state.paused && order.kind !== 'compare') {
        var modeCfg = (CFG.MODES && CFG.MODES[order.category]) || { rotSpeed: 0.06 };
        state.rotAngle += modeCfg.rotSpeed * effDt * (state.act === 3 ? 1.4 : 1);
      }
      var maxR = Math.min(w * (order.kind === 'compare' || order.category === 'mixed' ? 0.19 : 0.30), h * 0.24, 165);
      var cy = h * 0.55;
      if (order.kind === 'compare') {
        var gap = Math.max(maxR + 28, Math.min(w * 0.26, 220));
        drawPizzaTray(w / 2 - gap, cy, maxR, order.left.d, 0, Object.assign({}, order, { _cmpN: order.left.n }), false, null);
        drawPizzaTray(w / 2 + gap, cy, maxR, order.right.d, 0, Object.assign({}, order, { _cmpN: order.right.n }), false, null);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold ' + Math.round(Math.max(24, maxR * 0.24)) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(order.left.n + '/' + order.left.d, w / 2 - gap, cy + maxR + 30);
        ctx.fillText(order.right.n + '/' + order.right.d, w / 2 + gap, cy + maxR + 30);
      } else if (order.category === 'mixed') {
        var mGap = Math.max(maxR + 24, Math.min(w * 0.25, 200));
        drawPizzaTray(w / 2 - mGap, cy, maxR, order.d, 0, order, true, state.pizzaHitAreas);
        drawPizzaTray(w / 2 + mGap, cy, maxR, order.d, order.d, order, true, state.pizzaHitAreas);
      } else {
        drawPizzaTray(w / 2, cy, maxR, order.sliceCount, 0, order, true, state.pizzaHitAreas);
      }
    }

    particles.draw(ctx);
    ctx.restore();

    if (isVersusActive()) updateRivalStrip();

    if (state.started && !state.ended) {
      state.rafId = requestAnimationFrame(renderFrame);
    }
  }

  function handleCanvasTap(ev) {
    if (!state.started || state.paused || state.locked || !state.currentOrder) return;
    if (state.currentOrder.kind === 'compare') return;
    var rect = canvas.getBoundingClientRect();
    var x = ev.clientX - rect.left;
    var y = ev.clientY - rect.top;
    for (var i = 0; i < state.pizzaHitAreas.length; i++) {
      var h = state.pizzaHitAreas[i];
      var dx = x - h.cx;
      var dy = y - h.cy;
      if (dx * dx + dy * dy <= (h.r + 12) * (h.r + 12)) {
        var ang = Math.atan2(dy, dx);
        var norm = (ang - h.a0) % (Math.PI * 2);
        if (norm < 0) norm += Math.PI * 2;
        var span = h.a1 - h.a0;
        if (norm <= span) {
          state.selected[h.idx] = !state.selected[h.idx];
          soundCall('click');
          ovenSpring.trigger(1.07, 0.94);
          particles.spawn(x, y, { count: 6, shape: 'spark', color: '#fde047' });
          updateSelectedHint();
          return;
        }
      }
    }
  }

  // Round lifecycle
  function beginRound(modeName, rngFn) {
    clearTimers();
    state.ended = false;
    state.paused = false;
    state.locked = false;
    state.started = true;
    state.mode = modeName || state.selectedMode || 'classic';
    state.rng = typeof rngFn === 'function' ? rngFn : Math.random;
    state.score = 0;
    state.lives = CFG.LIVES || 4;
    state.durationSec = state.mode === 'speed' ? (CFG.SPEED_DURATION_SEC || 40) : (CFG.DURATION_SEC || 60);
    state.timeLeft = state.durationSec;
    state.act = 1;
    state.streak = 0;
    state.maxStreak = 0;
    state.served = 0;
    state.answered = 0;
    state.wrongOrders = [];
    state.lastRivalStripKey = '';
    if (particles && particles.clear) particles.clear();

    var roundItems = DATA.generateRound(
      (state.mode === 'online' || state.mode === 'versus') ? 'classic' : state.mode,
      20,
      state.rng
    );
    var competitive = isCompetitiveMode();
    state.masteryLoop = window.KampaiEngines.createMasteryLoop({
      items: roundItems,
      roundSize: roundItems.length,
      maxRetries: competitive ? 0 : (CFG.MAX_RETRIES || 2),
      feverThreshold: CFG.FEVER_THRESHOLD || 4,
      rng: state.rng
    });

    if (window.KAMPAI && typeof window.KAMPAI.beginRound === 'function') KAMPAI.beginRound();
    if ($('startModal')) $('startModal').classList.remove('on');
    if ($('pauseModal')) $('pauseModal').classList.remove('on');
    if ($('endModal')) $('endModal').classList.remove('on');
    if ($('hud')) $('hud').hidden = false;
    if ($('actionDock')) $('actionDock').hidden = false;

    soundCall('unlock');
    try {
      if (K && K.sound && typeof K.sound.bgmStart === 'function') K.sound.bgmStart();
    } catch (_) { /* audio never blocks gameplay */ }
    updateActAndBgm();
    updateTtsButton();
    resizeCanvas();
    loadNextOrder();

    if (!isVersusActive()) {
      state.timerId = setInterval(function () {
        if (!state.started || state.paused || state.ended) return;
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
    state.rafId = requestAnimationFrame(renderFrame);
  }

  function endGame(reason) {
    if (state.ended) return;
    state.ended = true;
    state.started = false;
    state.paused = false;
    state.pausedPendingNext = false;
    if ($('pauseModal')) $('pauseModal').classList.remove('on');
    clearTimers();
    soundCall('stopSpeak');
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) { /* audio never blocks gameplay */ }

    var handedToVersus = false;
    if (isVersusActive() && vs && typeof vs.finish === 'function') {
      handedToVersus = Boolean(vs.finish(state.score, { correct: state.served }));
    }
    var suppressSoloSubmit = handedToVersus || (reason === 'versus_end');
    state.vsInRound = false;
    state.vsMode = null;

    if (!suppressSoloSubmit && window.KAMPAI && typeof window.KAMPAI.submitScore === 'function') {
      KAMPAI.submitScore(state.score, {
        mode: state.mode,
        correct: state.served,
        maxStreak: state.maxStreak
      });
    }

    soundCall(state.served >= 3 ? 'victory' : 'gameOver');
    if ($('hud')) $('hud').hidden = true;
    if ($('actionDock')) $('actionDock').hidden = true;
    if ($('explainBanner')) $('explainBanner').hidden = true;

    var acc = state.answered > 0 ? state.served / state.answered : 0;
    var stars = acc >= 0.85 ? 3 : (acc >= 0.6 ? 2 : (state.served > 0 ? 1 : 0));
    if ($('finalStars')) $('finalStars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    if ($('finalScore')) $('finalScore').textContent = String(state.score);
    if ($('finalDetail')) {
      $('finalDetail').textContent = 'เสิร์ฟถูก ' + state.served + ' / ' + state.answered + ' ออเดอร์ · คอมโบสูงสุด ' + state.maxStreak;
    }

    var revBox = $('reviewBox');
    var revList = $('reviewList');
    if (revBox && revList) {
      revList.textContent = '';
      var seen = {};
      var uniq = state.wrongOrders.filter(function (o) {
        if (seen[o.id]) return false;
        seen[o.id] = true;
        return true;
      });
      if (uniq.length) {
        uniq.slice(0, 6).forEach(function (o) {
          var li = document.createElement('li');
          li.textContent = '🍕 ' + o.displayN + '/' + o.displayD + ' — ' + o.explain;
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
        title: CFG.TITLE || 'เชฟพิซซ่าเศษส่วน',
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

  function openWorksheet() {
    if (window.KampaiWorksheet && typeof window.KampaiWorksheet.openPrintModal === 'function') {
      window.KampaiWorksheet.openPrintModal({
        title: 'ใบงานคณิตศาสตร์ เรื่อง เศษส่วนและเศษส่วนสมมูล (Pizza Fractions)',
        subtitle: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์ ชั้นประถมศึกษาปีที่ 3–6 • โรงเรียนคำไฮวิทยา',
        instructions: 'คำชี้แจง: ให้นักเรียนเลือกคำตอบที่ถูกต้องที่สุดเพียงข้อเดียว พร้อมสังเกตความหมายของเศษส่วนสมมูล',
        items: DATA.WORKSHEET_ITEMS || [],
        itemCount: 20,
        includeAnswerKey: true
      });
    } else {
      showToast('ระบบพิมพ์ใบงานยังไม่พร้อมใช้งาน');
    }
  }

  // Event bindings
  document.querySelectorAll('.mode-chip').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.selectedMode = btn.dataset.mode || 'classic';
      document.querySelectorAll('.mode-chip').forEach(function (b) {
        b.classList.toggle('sel', b === btn);
      });
      soundCall('click');
    });
  });

  if ($('btnStart')) $('btnStart').addEventListener('click', function () { beginRound(state.selectedMode, Math.random); });
  if ($('btnDaily')) $('btnDaily').addEventListener('click', function () { beginRound('daily', mulberry32(getDailySeed())); });
  if ($('btnVersus')) $('btnVersus').addEventListener('click', function () {
    soundCall('unlock');
    var inst = ensureVersus();
    if (inst && typeof inst.openMenu === 'function') inst.openMenu();
  });
  function leaveVersusIfActive() {
    if (state.vsInRound && vs && typeof vs.leave === 'function') {
      try { vs.leave(false); } catch (_) { /* ignore */ }
    }
    state.vsInRound = false;
    state.vsMode = null;
  }

  function exitToStartMenu() {
    clearTimers();
    leaveVersusIfActive();
    state.paused = false;
    state.pausedPendingNext = false;
    state.started = false;
    state.ended = false;
    soundCall('stopSpeak');
    try {
      if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
    } catch (_) { /* ignore */ }
    if ($('pauseModal')) $('pauseModal').classList.remove('on');
    if ($('endModal')) $('endModal').classList.remove('on');
    if ($('hud')) $('hud').hidden = true;
    if ($('actionDock')) $('actionDock').hidden = true;
    if ($('explainBanner')) $('explainBanner').hidden = true;
    if ($('startModal')) $('startModal').classList.add('on');
  }

  if ($('btnRestart')) $('btnRestart').addEventListener('click', function () {
    leaveVersusIfActive();
    beginRound(state.selectedMode, Math.random);
  });
  if ($('btnMenu')) $('btnMenu').addEventListener('click', exitToStartMenu);
  if ($('btnPause')) $('btnPause').addEventListener('click', function () {
    if (!state.started || state.ended) return;
    state.paused = true;
    state.pausedPendingNext = Boolean(state.nextTimerId || state.locked);
    if (state.nextTimerId) { clearTimeout(state.nextTimerId); state.nextTimerId = null; }
    if (state.explainTimerId) { clearTimeout(state.explainTimerId); state.explainTimerId = null; }
    if ($('pauseModal')) $('pauseModal').classList.add('on');
  });
  if ($('btnResume')) $('btnResume').addEventListener('click', function () {
    state.paused = false;
    if ($('pauseModal')) $('pauseModal').classList.remove('on');
    if (state.pausedPendingNext) {
      state.pausedPendingNext = false;
      if (!isVersusActive() && state.lives <= 0) endGame('lives');
      else loadNextOrder();
    }
  });
  if ($('btnPauseRestart')) $('btnPauseRestart').addEventListener('click', function () {
    leaveVersusIfActive();
    state.pausedPendingNext = false;
    beginRound(state.selectedMode, Math.random);
  });
  if ($('btnPauseMenu')) $('btnPauseMenu').addEventListener('click', exitToStartMenu);
  if ($('btn-tts-toggle')) $('btn-tts-toggle').addEventListener('click', toggleTts);
  if ($('btn-speak-order')) $('btn-speak-order').addEventListener('click', function () {
    if (state.currentOrder) speakThai(state.currentOrder.thaiText);
  });
  if ($('btnAddSlice')) $('btnAddSlice').addEventListener('click', function () { adjustSlice(1); });
  if ($('btnRemoveSlice')) $('btnRemoveSlice').addEventListener('click', function () { adjustSlice(-1); });
  if ($('btnServe')) $('btnServe').addEventListener('click', serveOrder);
  document.querySelectorAll('#compareControls [data-sign]').forEach(function (btn) {
    btn.addEventListener('click', function () { answerCompare(btn.dataset.sign); });
  });
  if ($('btnProjector')) $('btnProjector').addEventListener('click', function () {
    if (window.KampaiClassroom && typeof window.KampaiClassroom.toggleProjector === 'function') {
      window.KampaiClassroom.toggleProjector();
    }
  });
  if ($('btnWorksheet')) $('btnWorksheet').addEventListener('click', openWorksheet);
  if ($('btnWorksheetEnd')) $('btnWorksheetEnd').addEventListener('click', openWorksheet);
  if ($('btnFinishTest')) $('btnFinishTest').addEventListener('click', function () {
    if (!state.started && !state.ended) beginRound(state.selectedMode, Math.random);
    endGame('test');
  });
  if (canvas) canvas.addEventListener('pointerdown', handleCanvasTap);

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('keydown', function (e) {
    if (!state.started || state.paused || state.locked || !state.currentOrder) return;
    if (state.currentOrder.kind === 'compare') {
      if (e.key === '1' || e.key === '>') answerCompare('>');
      else if (e.key === '2' || e.key === '=') answerCompare('=');
      else if (e.key === '3' || e.key === '<') answerCompare('<');
      return;
    }
    if (e.key === 'ArrowRight' || e.key === '+') adjustSlice(1);
    else if (e.key === 'ArrowLeft' || e.key === '-') adjustSlice(-1);
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); serveOrder(); }
    else {
      var num = parseInt(e.key, 10);
      if (num >= 1 && num <= state.selected.length) {
        state.selected[num - 1] = !state.selected[num - 1];
        soundCall('click');
        updateSelectedHint();
      }
    }
  });

  // Boot Audio v2 + SDK
  try {
    if (K && K.sound) {
      if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(CFG.BGM_PRESET || 'playful');
      if (typeof K.sound.mountToggles === 'function') K.sound.mountToggles();
    }
  } catch (_) { /* audio never blocks gameplay */ }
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
    start: function () { beginRound(state.selectedMode, Math.random); },
    restart: function () { beginRound(state.selectedMode, Math.random); }
  };
})();
