/* game.js — Multiply Race (แข่งสูตรคูณ) Phaser 3 Highway Flagship */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG || {};
  var DATA = window.GAME_DATA || {};
  var K = window.KAMPAI;
  var J = window.KampaiJuice;
  var KP = window.KampaiPhaser || null;

  var WORLD_W = CFG.WIDTH || 1280;
  var WORLD_H = CFG.HEIGHT || 720;
  var LANE_CENTERS = [340, 540, 740, 940];
  var PLAYER_Y = 508;
  var GATE_START_Y = 170;
  var GATE_COLORS = [0x0ea5e9, 0x6366f1, 0x10b981, 0xf59e0b];
  var RIVAL_COLORS = [0xf97316, 0xec4899, 0x22d3ee, 0xa855f7];

  if (window.KAMPAI && typeof KAMPAI.setSlug === 'function') KAMPAI.setSlug(CFG.SLUG || 'multiply-race');

  function $(id) { return document.getElementById(id); }

  function soundCall(name, arg) {
    try {
      if (K && K.sound && typeof K.sound[name] === 'function') K.sound[name](arg);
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

  // State
  var state = {
    started: false,
    ended: false,
    paused: false,
    locked: false,
    mode: 'race', // race | endless | practice | daily | online | versus
    band: 'all',
    selectedTable: null,
    score: 0,
    lives: CFG.LIVES || 4,
    timeLeft: CFG.DURATION_SEC || 60,
    act: 1,
    lane: 1,
    streak: 0,
    maxStreak: 0,
    correctCount: 0,
    answered: 0,
    masteryPct: 0,
    fever: false,
    isBoss: false,
    lastBossMilestone: 0,
    turboTimer: 0,
    stumbleTimer: 0,
    currentSpeed: CFG.BASE_SPEED || 235,
    currentItem: null,
    options: [],
    gateY: GATE_START_Y,
    qStartMs: 0,
    qLimitMs: 6500,
    powerups: { fifty: 1, freeze: 1, skip: 1 },
    wrongQuestions: [],
    practicePool: null,
    practicePoolOrig: null,
    tableWeights: {},
    tableBadges: {},
    perTableStats: {},
    dailyStatus: null,
    dailyLeaderboard: [],
    researchStudies: [],
    rivals: [],
    rivalMaxScore: 100,
    rng: Math.random,
    masteryLoop: null,
    isSpectator: false,
    nextTimerId: null,
    explainTimerId: null,
    bossTimerId: null,
    raceTimerId: null,
    qRafId: 0,
    hiddenAt: 0,
  };

  var phaserGame = null;
  var activeScene = null;
  var juiceHandle = null;
  var vs = null;

  // ── Safe DOM helpers (zero untrusted innerHTML) ──
  function makeAvatarNode(photoUrl, name, initClass, imgClass) {
    if (photoUrl) {
      var img = document.createElement('img');
      img.className = imgClass;
      img.src = String(photoUrl);
      img.alt = '';
      return img;
    }
    var div = document.createElement('div');
    div.className = initClass;
    div.textContent = String(name || '?').charAt(0);
    return div;
  }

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
      var nm = r.displayName || r.display_name || '?';
      var av = makeAvatarNode(r.photoUrl || r.photo_url, nm, 'lb-avatar-init', 'lb-avatar');
      var info = document.createElement('div');
      info.className = 'lb-info';
      var nameEl = document.createElement('div');
      nameEl.className = 'lb-name';
      nameEl.textContent = nm + ((r.isMe || r.is_me) ? ' (คุณ)' : '');
      var subEl = document.createElement('div');
      subEl.className = 'lb-sub';
      var sc = Number(r.personalBest != null ? r.personalBest : (r.score || 0));
      subEl.textContent = r.correct_count != null
        ? (sc.toLocaleString() + ' คะแนน · ตอบถูก ' + r.correct_count + '/10')
        : (sc.toLocaleString() + ' คะแนน' + (r.classLabel ? ' · ' + r.classLabel : ''));
      info.appendChild(nameEl);
      info.appendChild(subEl);
      li.appendChild(rank);
      li.appendChild(av);
      li.appendChild(info);
      el.appendChild(li);
    });
  }

  function renderPlayer() {
    var s = K && K.student;
    var st = K && K.stats;
    var chip = $('player-chip');
    if (!s || !chip) return;
    chip.textContent = '';
    chip.appendChild(makeAvatarNode(s.photoUrl, s.displayName, 'pc-init', ''));
    var span = document.createElement('span');
    span.textContent = s.displayName + (st ? (' · สถิติ ' + (st.personalBest || 0).toLocaleString()) : '');
    chip.appendChild(span);
    chip.hidden = false;
  }

  function loadMastery() {
    var list = K && K.gameData && Array.isArray(K.gameData.mastery) ? K.gameData.mastery : [];
    state.tableWeights = {};
    state.tableBadges = {};
    list.forEach(function (r) {
      state.tableWeights[r.table_num] = r.weight || 1;
      state.tableBadges[r.table_num] = r.badge_level || 0;
    });
    var box = $('masteryBox');
    var grid = $('masteryGrid');
    if (!box || !grid) return;
    if (!Object.keys(state.tableBadges).length) {
      box.hidden = true;
      return;
    }
    var medals = ['', '🥉', '🥈', '🥇'];
    grid.textContent = '';
    (CFG.TABLES || DATA.TABLES).forEach(function (t) {
      var lvl = state.tableBadges[t] || 0;
      var cell = document.createElement('div');
      cell.className = 'mbadge' + (lvl ? ' on' : '');
      var num = document.createElement('div');
      num.className = 'mb-num';
      num.textContent = String(t);
      var med = document.createElement('div');
      med.className = 'mb-medal';
      med.textContent = medals[lvl] || '·';
      cell.appendChild(num);
      cell.appendChild(med);
      grid.appendChild(cell);
    });
    box.hidden = false;
  }

  function loadDaily() {
    var d = K && K.gameData && K.gameData.daily;
    var box = $('dailyBox');
    if (!d || !d.status) {
      if (box) box.hidden = true;
      return;
    }
    state.dailyStatus = d.status;
    state.dailyLeaderboard = Array.isArray(d.leaderboard) ? d.leaderboard : [];
    if (box) box.hidden = false;
    var dateEl = $('dailyDate');
    if (dateEl) dateEl.textContent = state.dailyStatus.challenge_date || '';
    var btn = $('btnDaily');
    if (btn) {
      btn.textContent = state.dailyStatus.played
        ? ('✓ ชาเลนจ์วันนี้ (' + state.dailyStatus.score + ')')
        : '📅 ชาเลนจ์วันนี้';
    }
    renderLeaderboard('dailyList', state.dailyLeaderboard);
  }

  function loadResearch() {
    var preBtn = $('btnResearchPre');
    var postBtn = $('btnResearchPost');
    if (!preBtn || !postBtn) return;
    var g = (K && K.gameData) || {};
    var list = g.research && Array.isArray(g.research.studies) ? g.research.studies : [];
    state.researchStudies = list.filter(function (s) { return s && s.id && s.game_slug === CFG.SLUG; });
    if (!state.researchStudies.length) {
      preBtn.hidden = true;
      postBtn.hidden = true;
      return;
    }
    var rem = state.researchStudies[0].rounds && typeof state.researchStudies[0].rounds.remaining === 'number'
      ? state.researchStudies[0].rounds.remaining
      : null;
    preBtn.hidden = false;
    postBtn.hidden = false;
    preBtn.textContent = rem === null ? '🧪 ก่อนเรียน' : (rem > 0 ? '🧪 ก่อนเรียน (' + rem + ')' : '✓ ก่อนเรียนครบ');
    postBtn.textContent = rem === null ? '📈 หลังเรียน' : (rem > 0 ? '📈 หลังเรียน (' + rem + ')' : '✓ หลังเรียนครบ');
  }

  function showToast(msg) {
    var layer = $('toastLayer');
    if (!layer) return;
    var node = document.createElement('div');
    node.className = 'toast-msg';
    node.textContent = String(msg);
    layer.appendChild(node);
    setTimeout(function () { node.remove(); }, 2800);
  }

  // ── Timers & Cleanup ──
  function clearTimers() {
    if (state.nextTimerId) { clearTimeout(state.nextTimerId); state.nextTimerId = null; }
    if (state.explainTimerId) { clearTimeout(state.explainTimerId); state.explainTimerId = null; }
    if (state.bossTimerId) { clearTimeout(state.bossTimerId); state.bossTimerId = null; }
    if (state.raceTimerId) { clearInterval(state.raceTimerId); state.raceTimerId = null; }
    if (state.qRafId) { cancelAnimationFrame(state.qRafId); state.qRafId = 0; }
  }

  function hideExplain() {
    if (state.explainTimerId) { clearTimeout(state.explainTimerId); state.explainTimerId = null; }
    var el = $('explainBanner');
    if (el) { el.textContent = ''; el.classList.remove('on'); }
  }

  function showExplain(text) {
    var el = $('explainBanner');
    if (!el) return;
    hideExplain();
    var clean = String(text || '').trim();
    if (!clean) return;
    el.textContent = '💡 ' + clean;
    el.classList.add('on');
    state.explainTimerId = setTimeout(function () {
      if (el) el.classList.remove('on');
      state.explainTimerId = null;
    }, Math.max(1900, CFG.EXPLAIN_MS || 2200));
  }

  function computeAct(mInfoAct) {
    if (mInfoAct === 3 || state.correctCount >= 20) return 3;
    if ((state.mode === 'race' || state.mode === 'online' || state.mode === 'versus') && state.timeLeft <= (CFG.FINAL_CLIMAX_SEC || 15)) return 3;
    if (mInfoAct === 2 || state.correctCount >= 10 || (state.mode === 'race' && state.timeLeft <= 40)) return 2;
    return 1;
  }

  function updateBgmIntensity() {
    var intensity = 0.45;
    if (state.fever) intensity = 1.0;
    else if (state.act === 3 || state.isBoss) intensity = 0.88;
    else if (state.act === 2) intensity = 0.68;
    try { if (K && K.sound && typeof K.sound.setBgmIntensity === 'function') K.sound.setBgmIntensity(intensity); } catch (_) {}
  }

  function updateHud() {
    var scEl = $('scoreVal');
    if (scEl) scEl.textContent = String(Math.round(state.score));
    var spEl = $('speedVal');
    if (spEl) spEl.textContent = String(Math.round(state.currentSpeed * 0.55));
    var actEl = $('actVal');
    if (actEl) actEl.textContent = String(state.act);
    var tEl = $('timeVal');
    var tPill = $('timePill');
    if (tEl) tEl.textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
    if (tPill) {
      tPill.hidden = state.mode !== 'race' && state.mode !== 'online' && state.mode !== 'versus';
      tPill.classList.toggle('warn', state.timeLeft <= (CFG.FINAL_CLIMAX_SEC || 15));
    }
    var lPill = $('lifePill');
    if (lPill) {
      lPill.hidden = state.mode !== 'race';
      var hearts = '';
      var maxL = CFG.LIVES || 4;
      for (var i = 0; i < maxL; i++) hearts += i < state.lives ? '❤️' : '🖤';
      lPill.textContent = hearts;
    }
    var cb = $('comboBadge');
    if (cb) {
      var mult = Math.min(5, 1 + Math.floor(state.streak / 5));
      cb.hidden = state.streak < 2;
      cb.textContent = state.fever ? ('🔥 FEVER x' + mult + ' · ' + state.streak) : ('🔥 x' + mult + ' · ' + state.streak);
      cb.classList.toggle('fever', state.fever);
    }
  }

  function refreshPowerups() {
    var f = $('pwrFifty'), fr = $('pwrFreeze'), sk = $('pwrSkip');
    if (f) { f.disabled = state.powerups.fifty <= 0; f.classList.toggle('used', state.powerups.fifty <= 0); }
    if (fr) { fr.disabled = state.powerups.freeze <= 0; fr.classList.toggle('used', state.powerups.freeze <= 0); }
    if (sk) { sk.disabled = state.powerups.skip <= 0; sk.classList.toggle('used', state.powerups.skip <= 0); }
  }

  function renderAnswerButtons() {
    var wrap = $('answers');
    if (!wrap) return;
    wrap.textContent = '';
    state.options.forEach(function (val, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ans' + (state.lane === idx ? ' steered' : '');
      btn.dataset.v = String(val);
      btn.dataset.idx = String(idx);
      var k = document.createElement('span');
      k.className = 'k';
      k.textContent = 'กด ' + (idx + 1);
      var num = document.createElement('span');
      num.textContent = String(val);
      btn.appendChild(k);
      btn.appendChild(num);
      btn.addEventListener('click', function () {
        setLane(idx);
        answerQuestion(Number(val), btn);
      });
      wrap.appendChild(btn);
    });
  }

  function highlightSteeredLane() {
    var wrap = $('answers');
    if (!wrap) return;
    var btns = wrap.querySelectorAll('.ans');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('steered', i === state.lane);
    }
  }

  function setLane(nextLane) {
    var clamped = Math.max(0, Math.min(3, Number(nextLane) | 0));
    if (state.lane !== clamped) {
      state.lane = clamped;
      soundCall('click');
      highlightSteeredLane();
      if (activeScene && typeof activeScene.puffTire === 'function') {
        activeScene.puffTire();
      }
    }
  }

  function recordPerTable(tableNum, isCorrect, ms) {
    if (!state.perTableStats[tableNum]) state.perTableStats[tableNum] = { correct: 0, wrong: 0, totalMs: 0 };
    var s = state.perTableStats[tableNum];
    if (isCorrect) { s.correct++; s.totalMs += ms; }
    else s.wrong++;
  }

  function buildPerTablePayload() {
    return Object.keys(state.perTableStats).map(function (t) {
      var s = state.perTableStats[t];
      return {
        table: Number(t),
        correct: s.correct,
        wrong: s.wrong,
        avgMs: s.correct > 0 ? Math.round(s.totalMs / s.correct) : undefined,
      };
    }).filter(function (x) { return x.correct > 0 || x.wrong > 0; });
  }

  // ── Online Rival Interpolation via KampaiNet/KampaiMatch ──
  function syncOpponents() {
    var raw = [];
    try {
      if (vs && typeof vs.opponents === 'function') raw = vs.opponents() || [];
    } catch (_) { raw = []; }
    var maxScore = Math.max(100, state.score);
    var i;
    for (i = 0; i < raw.length; i++) {
      if (!raw[i] || raw[i].me) continue;
      var rvVal = typeof raw[i].v === 'number' ? raw[i].v : Number(raw[i].score || 0);
      if (rvVal > maxScore) maxScore = rvVal;
    }
    state.rivalMaxScore = maxScore;

    var list = [];
    var idx = 0;
    for (i = 0; i < raw.length; i++) {
      var o = raw[i];
      if (!o || o.me) continue;
      var interpV = typeof o.v === 'number' ? o.v : Number(o.score || 0);
      list.push({
        id: String(o.id || ('rival-' + idx)),
        name: String(o.name || 'คู่แข่ง'),
        score: Math.round(Number(o.score || 0)),
        progress: Math.max(0, Math.min(1, interpV / maxScore)),
        lane: idx % 4,
        color: RIVAL_COLORS[idx % RIVAL_COLORS.length],
      });
      idx++;
    }
    state.rivals = list;

    var strip = $('rivalStrip');
    if (strip) {
      strip.textContent = '';
      if (!list.length || !state.started || state.ended) {
        strip.hidden = true;
      } else {
        strip.hidden = false;
        list.forEach(function (rv) {
          var chip = document.createElement('span');
          chip.className = 'rival-chip';
          chip.textContent = '🏎️ ' + rv.name + ': ' + rv.score;
          strip.appendChild(chip);
        });
      }
    }
    if (activeScene && typeof activeScene.syncRivalSprites === 'function') {
      activeScene.syncRivalSprites(list);
    }
  }

  // ── Question & Mastery Loop ──
  function buildMasteryDeck() {
    var isCompetitive = state.mode === 'online' || state.mode === 'versus' || state.mode === 'daily';
    var pool = state.selectedTable ? [state.selectedTable] : DATA.getPoolForBand(state.band);
    var items = DATA.generateQuestionSet(pool, 36, state.rng, {
      weights: isCompetitive ? null : state.tableWeights,
      includeBoss: state.mode === 'race' || state.mode === 'endless',
    });
    if (window.KampaiEngines && typeof window.KampaiEngines.createMasteryLoop === 'function') {
      state.masteryLoop = window.KampaiEngines.createMasteryLoop({
        items: items,
        rng: state.rng,
        roundSize: items.length,
        maxRetries: isCompetitive ? 0 : (CFG.MAX_RETRIES || 2),
        feverThreshold: CFG.FEVER_THRESHOLD || 4,
      });
    } else {
      state.masteryLoop = null;
    }
  }

  function showBossBanner() {
    var el = $('bossBanner');
    if (!el) return;
    el.hidden = false;
    if (state.bossTimerId) clearTimeout(state.bossTimerId);
    state.bossTimerId = setTimeout(function () {
      if (el) el.hidden = true;
      state.bossTimerId = null;
    }, 1100);
  }

  function setFeedback(msg, good) {
    var el = $('feedbackLine');
    if (!el) return;
    el.textContent = msg;
    el.className = 'feedback-line ' + (good ? 'good' : 'bad');
  }

  function nextQuestion() {
    if (state.ended || !state.started || state.isSpectator) return;
    state.locked = false;

    var bossDue = (state.mode === 'race' || state.mode === 'endless')
      && state.correctCount > 0
      && state.correctCount % (CFG.BOSS_INTERVAL || 10) === 0
      && state.lastBossMilestone !== state.correctCount;
    var q = null;

    if (state.practicePool && state.practicePool.length) {
      var p = state.practicePool.shift();
      if (!state.practicePool.length) state.practicePool = state.practicePoolOrig.slice();
      q = DATA.generateQuestion([p.a], state.rng, { fixedA: p.a, fixedB: p.b });
    } else if (bossDue) {
      state.lastBossMilestone = state.correctCount;
      q = DATA.generateQuestion(DATA.BOSS_TABLES, state.rng, { isBoss: true, index: state.answered });
    } else if (state.masteryLoop) {
      q = state.masteryLoop.next();
      if (!q) {
        buildMasteryDeck();
        q = state.masteryLoop ? state.masteryLoop.next() : null;
      }
    }
    if (!q) {
      var fallbackPool = state.selectedTable ? [state.selectedTable] : DATA.getPoolForBand(state.band);
      q = DATA.generateQuestion(fallbackPool, state.rng, { index: state.answered });
    }

    state.currentItem = q;
    state.options = q.options.slice();
    state.isBoss = Boolean(q.isBoss || bossDue);
    state.act = computeAct(q && q.act);
    state.gateY = GATE_START_Y;
    state.qStartMs = performance.now();

    if (state.isBoss) showBossBanner();

    var promptEl = $('questionPrompt');
    if (promptEl) {
      promptEl.textContent = q.a + ' × ' + q.b + ' = ?';
      promptEl.classList.toggle('boss', state.isBoss);
      promptEl.classList.toggle('fever', state.fever && !state.isBoss);
    }

    if (state.mode === 'daily') {
      setFeedback('ข้อ ' + Math.min(state.answered + 1, CFG.DAILY_TOTAL || 10) + '/' + (CFG.DAILY_TOTAL || 10), true);
    } else {
      setFeedback('', true);
    }

    renderAnswerButtons();
    updateHud();
    updateBgmIntensity();
    if (activeScene && typeof activeScene.syncGates === 'function') activeScene.syncGates();

    if (state.mode !== 'online' && state.mode !== 'versus' && K && K.sound && typeof K.sound.speak === 'function') {
      K.sound.speak(q.a + ' คูณ ' + q.b, 'th-TH');
    }

    if (state.mode === 'race' || state.mode === 'endless' || state.mode === 'daily') {
      var baseMs = (state.mode === 'endless' || state.mode === 'daily')
        ? 6800
        : Math.max(3600, 6800 - state.correctCount * 110);
      if (state.isBoss) baseMs += 2000;
      state.qLimitMs = baseMs;
      var bar = $('qTimerBar');
      if (bar) { bar.style.width = '100%'; bar.classList.remove('warn'); }
      if (state.qRafId) cancelAnimationFrame(state.qRafId);
      state.qRafId = requestAnimationFrame(tickQuestionTimer);
    }
  }

  function tickQuestionTimer() {
    if (state.ended || !state.started || state.locked) return;
    if (state.paused) {
      state.qRafId = requestAnimationFrame(tickQuestionTimer);
      return;
    }
    var elapsed = Math.max(0, performance.now() - state.qStartMs);
    var frac = Math.min(1, Math.max(0, 1 - elapsed / Math.max(1, state.qLimitMs)));
    var bar = $('qTimerBar');
    if (bar) {
      bar.style.width = (frac * 100) + '%';
      bar.classList.toggle('warn', frac < 0.33);
    }
    if (frac <= 0) {
      onTimeUp();
      return;
    }
    state.qRafId = requestAnimationFrame(tickQuestionTimer);
  }

  function revealCorrectButtons() {
    if (!state.currentItem) return;
    var ans = Number(state.currentItem.answerNum);
    var btns = document.querySelectorAll('#answers .ans');
    for (var i = 0; i < btns.length; i++) {
      if (Number(btns[i].dataset.v) === ans) btns[i].classList.add('correct');
      else btns[i].classList.add('dim');
    }
  }

  function scheduleNext(ms) {
    if (state.nextTimerId) clearTimeout(state.nextTimerId);
    state.nextTimerId = setTimeout(function () {
      state.nextTimerId = null;
      if (state.ended) return;
      if (state.mode === 'daily' && state.answered >= (CFG.DAILY_TOTAL || 10)) finishGame(false);
      else nextQuestion();
    }, ms);
  }

  function onTimeUp() {
    if (state.locked || state.ended || !state.currentItem) return;
    state.locked = true;
    if (state.qRafId) { cancelAnimationFrame(state.qRafId); state.qRafId = 0; }
    var q = state.currentItem;
    state.answered++;
    state.streak = 0;
    state.fever = false;
    state.stumbleTimer = 0.85;
    if (state.masteryLoop) state.masteryLoop.record(q.id, false);
    if (state.mode !== 'online') {
      state.wrongQuestions.push({ a: q.a, b: q.b, ans: q.answerNum, explain: q.explain });
      recordPerTable(q.a, false, state.qLimitMs);
    }
    soundCall('timeUp');
    juiceFeedback('small', { color: '#fb7185' });
    if (activeScene && typeof activeScene.stumbleCar === 'function') activeScene.stumbleCar();
    revealCorrectButtons();
    setFeedback('หมดเวลา! คำตอบคือ ' + q.answerNum, false);
    showExplain(q.explain);
    updateHud();
    if (state.mode === 'race') {
      state.lives = Math.max(0, state.lives - 1);
      updateHud();
      if (state.lives <= 0) { finishGame(false); return; }
    }
    scheduleNext(1950);
  }

  function answerQuestion(val, btn) {
    if (state.locked || state.ended || !state.started || !state.currentItem) return;
    state.locked = true;
    if (state.qRafId) { cancelAnimationFrame(state.qRafId); state.qRafId = 0; }

    var q = state.currentItem;
    var ans = Number(q.answerNum);
    var isCorrect = Number(val) === ans;
    var ms = Math.max(0, Math.round(performance.now() - state.qStartMs));
    state.answered++;

    var mInfo = state.masteryLoop
      ? state.masteryLoop.record(q.id, isCorrect)
      : { streak: isCorrect ? state.streak + 1 : 0, fever: (isCorrect ? state.streak + 1 : 0) >= (CFG.FEVER_THRESHOLD || 4), masteryPct: 0, explanation: q.explain };

    state.streak = mInfo.streak;
    if (state.streak > state.maxStreak) state.maxStreak = state.streak;
    state.fever = Boolean(mInfo.fever);
    state.masteryPct = mInfo.masteryPct || state.masteryPct;
    state.act = computeAct(mInfo && mInfo.act);

    var fxX = LANE_CENTERS[state.lane];
    var fxY = PLAYER_Y - 26;

    if (isCorrect) {
      if (btn) btn.classList.add('correct');
      hideExplain();
      state.correctCount++;
      state.turboTimer = state.fever ? 1.5 : 0.95;
      state.stumbleTimer = 0;
      if (state.mode !== 'online') recordPerTable(q.a, true, ms);

      var mult = Math.min(5, 1 + Math.floor(state.streak / 5));
      var gained = CFG.POINTS_BASE || 10;
      if (state.mode === 'race' || state.mode === 'endless') {
        var frac = Math.min(1, Math.max(0, 1 - ms / Math.max(1, state.qLimitMs)));
        gained += Math.round(frac * (CFG.SPEED_BONUS_MAX || 10));
      }
      gained *= mult;
      if (state.fever) gained += 6;
      if (state.isBoss) gained *= 3;
      if (state.streak === 10) gained += 50;
      if (state.streak === 20) gained += 100;
      state.score += gained;

      var tier = state.fever || state.isBoss ? 'large' : 'medium';
      juiceFeedback(tier, { color: state.fever ? '#facc15' : '#4ade80' });
      if (J && typeof J.popElement === 'function') J.popElement($('scorePill'));
      if (activeScene && typeof activeScene.burstAt === 'function') {
        activeScene.burstAt(fxX, fxY, state.fever ? 0xfacc15 : 0x38bdf8, state.fever ? 28 : 16);
        activeScene.floatText(fxX, fxY - 28, '+' + gained + (state.fever ? ' TURBO!' : ''), state.fever ? '#fef08a' : '#7dd3fc');
      }
      soundCall('correct');
      if (state.streak >= 2) soundCall('streak', state.streak);
      if (state.fever) soundCall('powerup');
      setFeedback('+' + gained + (mult > 1 ? ' (x' + mult + ')' : '') + ' ✓' + (state.isBoss ? ' 🔥 BOSS' : ''), true);
      if (vs && typeof vs.report === 'function') vs.report(Math.round(state.score), { correct: state.correctCount });
      updateHud();
      updateBgmIntensity();
      scheduleNext(state.mode === 'practice' ? 560 : 420);
    } else {
      if (btn) btn.classList.add('wrong');
      revealCorrectButtons();
      state.stumbleTimer = 0.85;
      state.turboTimer = 0;
      if (state.mode !== 'online') {
        state.wrongQuestions.push({ a: q.a, b: q.b, ans: ans, explain: q.explain });
        recordPerTable(q.a, false, ms);
      }
      soundCall('wrong');
      juiceFeedback('small', { color: '#fb7185' });
      if (activeScene && typeof activeScene.stumbleCar === 'function') activeScene.stumbleCar();
      if (activeScene && typeof activeScene.burstAt === 'function') {
        activeScene.burstAt(fxX, fxY, 0xfb7185, 12);
        activeScene.floatText(fxX, fxY - 28, 'สะดุดนิดนึง!', '#fda4af');
      }
      setFeedback('ผิด! คำตอบคือ ' + ans, false);
      showExplain(mInfo.explanation || q.explain);
      if (state.mode === 'race') {
        state.lives = Math.max(0, state.lives - 1);
        updateHud();
        if (state.lives <= 0) { finishGame(false); return; }
      }
      if (vs && typeof vs.report === 'function') vs.report(Math.round(state.score), { correct: state.correctCount });
      updateHud();
      updateBgmIntensity();
      scheduleNext(1950);
    }
  }

  // ── Power-ups ──
  function use5050() {
    if (state.powerups.fifty <= 0 || state.locked || !state.started || !state.currentItem) return;
    state.powerups.fifty--;
    var ans = Number(state.currentItem.answerNum);
    var wrongBtns = Array.prototype.slice.call(document.querySelectorAll('#answers .ans'))
      .filter(function (b) { return Number(b.dataset.v) !== ans && !b.disabled; });
    wrongBtns.slice(0, 2).forEach(function (b) { b.classList.add('dim'); b.disabled = true; });
    soundCall('click');
    refreshPowerups();
  }

  function useFreeze() {
    if (state.powerups.freeze <= 0 || state.locked || !state.started) return;
    if (state.mode !== 'race' && state.mode !== 'endless') return;
    state.powerups.freeze--;
    state.qLimitMs += 3000;
    state.timeLeft = Math.min(CFG.DURATION_SEC || 60, state.timeLeft + 3);
    soundCall('powerup');
    setFeedback('⏱ +3 วิ!', true);
    refreshPowerups();
    updateHud();
  }

  function useSkip() {
    if (state.powerups.skip <= 0 || state.locked || !state.started) return;
    state.powerups.skip--;
    state.locked = true;
    if (state.qRafId) { cancelAnimationFrame(state.qRafId); state.qRafId = 0; }
    soundCall('click');
    refreshPowerups();
    scheduleNext(220);
  }

  // ── Round Lifecycle ──
  function startRound(modeName, opts) {
    var o = opts || {};
    clearTimers();
    hideExplain();
    if (J && typeof J.reset === 'function') J.reset();

    state.mode = modeName || 'race';
    state.selectedTable = o.table || null;
    state.rng = typeof o.rng === 'function' ? o.rng : Math.random;
    state.isSpectator = Boolean(o.role === 'spectator');
    state.started = true;
    state.ended = false;
    state.paused = false;
    state.locked = state.isSpectator;
    state.score = 0;
    state.lives = CFG.LIVES || 4;
    state.timeLeft = CFG.DURATION_SEC || 60;
    state.act = 1;
    state.lane = 1;
    state.streak = 0;
    state.maxStreak = 0;
    state.correctCount = 0;
    state.answered = 0;
    state.masteryPct = 0;
    state.fever = false;
    state.isBoss = false;
    state.lastBossMilestone = 0;
    state.turboTimer = 0;
    state.stumbleTimer = 0;
    state.currentSpeed = CFG.BASE_SPEED || 235;
    state.powerups = { fifty: 1, freeze: 1, skip: 1 };
    state.wrongQuestions = [];
    state.perTableStats = {};
    state.rivals = [];
    state.rivalMaxScore = 100;

    if (!state.isSpectator && state.mode !== 'practice' && window.KAMPAI && typeof KAMPAI.beginRound === 'function') {
      KAMPAI.beginRound();
    }

    $('startModal').classList.remove('on');
    $('endModal').classList.remove('on');
    $('hud').hidden = false;
    $('answers').hidden = state.isSpectator;
    $('qTimerWrap').hidden = !(state.mode === 'race' || state.mode === 'endless' || state.mode === 'daily');
    $('powerups').hidden = !(state.mode === 'race' || state.mode === 'endless');
    $('pwrStop').hidden = state.mode !== 'endless';
    refreshPowerups();

    try {
      if (K && K.sound) {
        if (typeof K.sound.unlock === 'function') K.sound.unlock();
        if (typeof K.sound.defaultBgm === 'function') K.sound.defaultBgm(CFG.BGM_PRESET || 'arcade');
        if (typeof K.sound.bgmStart === 'function') K.sound.bgmStart(CFG.BGM_PRESET || 'arcade');
      }
    } catch (_) {}
    updateBgmIntensity();
    updateHud();

    if (activeScene && typeof activeScene.resetRound === 'function') activeScene.resetRound();

    if (state.isSpectator) {
      $('questionPrompt').textContent = '👀 ผู้ชม';
      setFeedback('ดูคะแนนคู่แข่งสดด้านบน', true);
      syncOpponents();
      return;
    }

    buildMasteryDeck();
    nextQuestion();
    syncOpponents();

    if (state.mode === 'race') {
      state.raceTimerId = setInterval(function () {
        if (!state.started || state.ended || state.paused) return;
        state.timeLeft = Math.max(0, state.timeLeft - 0.1);
        var nextAct = computeAct();
        if (nextAct !== state.act) {
          state.act = nextAct;
          updateBgmIntensity();
          if (state.act === 3 && activeScene && typeof activeScene.floatText === 'function') {
            activeScene.floatText(WORLD_W / 2, 260, '⚡ 15 วิสุดท้าย! เทอร์โบ!', '#fde047');
          }
        }
        syncOpponents();
        updateHud();
        if (state.timeLeft <= 0) finishGame(false);
      }, 100);
    }
  }

  function renderWrongReview() {
    var wrap = $('reviewWrap');
    var ul = $('reviewList');
    if (!wrap || !ul) return;
    if (!state.wrongQuestions.length || state.mode === 'online') {
      wrap.hidden = true;
      return;
    }
    var seen = {};
    var unique = [];
    state.wrongQuestions.forEach(function (q) {
      var k = q.a + 'x' + q.b;
      if (!seen[k]) { seen[k] = true; unique.push(q); }
    });
    ul.textContent = '';
    unique.slice(0, 5).forEach(function (q) {
      var li = document.createElement('li');
      li.textContent = q.explain || (q.a + ' × ' + q.b + ' = ' + q.ans);
      ul.appendChild(li);
    });
    wrap.hidden = false;
  }

  function finishGame(fromVersusEnd) {
    if (state.ended) return;
    state.ended = true;
    state.started = false;
    state.locked = true;
    clearTimers();
    hideExplain();
    try {
      if (K && K.sound) {
        if (typeof K.sound.stopSpeak === 'function') K.sound.stopSpeak();
        if (typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
      }
    } catch (_) {}

    if (activeScene && typeof activeScene.stopRoundVisuals === 'function') activeScene.stopRoundVisuals();
    $('hud').hidden = true;
    $('answers').hidden = true;
    $('rivalStrip').hidden = true;

    if (fromVersusEnd) return;

    var finalScore = Math.round(state.score);
    var details = {
      mode: state.mode === 'endless' ? 'endless' : (state.mode === 'daily' ? 'daily' : 'normal'),
      correct: state.correctCount,
      maxStreak: state.maxStreak,
      masteryPct: Math.round(state.masteryPct),
      act: state.act,
      perTable: buildPerTablePayload(),
    };

    // Strict single-submit handoff — never check stale vs.mode!
    if (vs && typeof vs.finish === 'function' && vs.finish(finalScore, details)) return;

    if (state.mode !== 'practice' && window.KAMPAI && typeof KAMPAI.submitScore === 'function') {
      KAMPAI.submitScore(finalScore, details);
    }

    $('finalScore').textContent = String(finalScore);
    $('finalDetail').textContent = 'ตอบถูก ' + state.correctCount + ' ข้อ · ต่อเนื่องสูงสุด ' + state.maxStreak +
      (state.mode === 'practice' ? ' · (โหมดฝึก ไม่นับอันดับ)' : '');
    var slot = $('kampai-result');
    if (slot) slot.textContent = 'ความแม่นยำ ' + Math.round(state.masteryPct) + '% · ด่าน Act ' + state.act;
    renderWrongReview();
    renderLeaderboard('scoreListGameover', K && K.leaderboard);
    $('endModal').classList.add('on');
    soundCall(finalScore > 0 ? 'victory' : 'gameOver');
  }

  function returnToMenu() {
    clearTimers();
    hideExplain();
    try {
      if (K && K.sound) {
        if (typeof K.sound.stopSpeak === 'function') K.sound.stopSpeak();
        if (typeof K.sound.bgmStop === 'function') K.sound.bgmStop();
      }
    } catch (_) {}
    state.ended = true;
    state.started = false;
    $('hud').hidden = true;
    $('answers').hidden = true;
    $('endModal').classList.remove('on');
    $('startModal').classList.add('on');
  }

  // ── Phaser 3 Highway Scene (reused across restarts!) ──
  function createPhaserScene() {
    var P = window.Phaser;
    if (!P || !P.Scene) return null;
    return {
      key: 'MultiplyRaceScene',
      create: function () {
        var scene = this;
        activeScene = scene;
        if (KP && typeof KP.attachJuice === 'function') juiceHandle = KP.attachJuice(scene);

        var g = scene.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0xffffff, 1);
        g.fillCircle(6, 6, 6);
        g.generateTexture('mr-spark', 12, 12);
        g.clear();

        g.fillStyle(0xe2e8f0, 0.72);
        g.fillCircle(10, 10, 10);
        g.generateTexture('mr-smoke', 20, 20);
        g.clear();

        // Hero racer car
        g.fillStyle(0x2563eb, 1);
        g.lineStyle(4, 0xfef08a, 1);
        g.fillRoundedRect(4, 4, 64, 98, 16);
        g.strokeRoundedRect(4, 4, 64, 98, 16);
        g.fillStyle(0x38bdf8, 1);
        g.fillRoundedRect(14, 14, 44, 14, 6);
        g.fillStyle(0x0f172a, 1);
        g.fillRoundedRect(12, 32, 48, 26, 7);
        g.fillStyle(0xfef08a, 1);
        g.fillRoundedRect(10, 8, 14, 8, 3);
        g.fillRoundedRect(48, 8, 14, 8, 3);
        g.fillStyle(0xf43f5e, 1);
        g.fillRoundedRect(10, 92, 14, 8, 3);
        g.fillRoundedRect(48, 92, 14, 8, 3);
        g.generateTexture('mr-car', 72, 106);
        g.clear();

        // Rival car
        g.fillStyle(0xffffff, 1);
        g.fillRoundedRect(4, 4, 52, 82, 14);
        g.fillStyle(0x0f172a, 0.8);
        g.fillRoundedRect(10, 20, 40, 20, 6);
        g.generateTexture('mr-rival', 60, 90);
        g.destroy();

        // Sky & roadside parallax backdrop
        scene.skyRect = scene.add.rectangle(WORLD_W / 2, WORLD_H / 2, WORLD_W, WORLD_H, 0x0f2547);
        scene.add.rectangle(WORLD_W / 2, WORLD_H / 2, 840, WORLD_H, 0x1e293b);

        // Parallax roadside props (trees / lamps / grandstand pillars)
        scene.props = [];
        for (var p = 0; p < 10; p++) {
          var py = p * 84;
          scene.props.push(scene.add.circle(120, py, 20, p % 2 === 0 ? 0x10b981 : 0x0ea5e9, 0.45));
          scene.props.push(scene.add.circle(1160, py, 20, p % 2 === 0 ? 0x10b981 : 0x0ea5e9, 0.45));
          scene.props.push(scene.add.rectangle(195, py, 14, 42, p % 2 === 0 ? 0xef4444 : 0xf8fafc, 0.85));
          scene.props.push(scene.add.rectangle(1085, py, 14, 42, p % 2 === 0 ? 0xef4444 : 0xf8fafc, 0.85));
        }

        // Road shoulders & lane dashes
        scene.add.rectangle(220, WORLD_H / 2, 12, WORLD_H, 0xfacc15);
        scene.add.rectangle(1060, WORLD_H / 2, 12, WORLD_H, 0xfacc15);
        scene.stripes = [];
        var dividers = [440, 640, 840];
        for (var r = 0; r < 10; r++) {
          for (var d = 0; d < dividers.length; d++) {
            scene.stripes.push(scene.add.rectangle(dividers[d], r * 84, 7, 42, 0xcbd5e1, 0.65));
          }
        }

        // Nitro speed lines
        scene.speedLines = [];
        for (var s = 0; s < 10; s++) {
          var lx = s % 2 === 0 ? (60 + s * 14) : (1110 + (s - 1) * 14);
          var ln = scene.add.rectangle(lx, s * 86, 4, 68, 0x7dd3fc, 0.55);
          ln.setVisible(false);
          scene.speedLines.push(ln);
        }

        // 4 highway answer gates
        scene.gates = [];
        for (var i = 0; i < 4; i++) {
          var gx = LANE_CENTERS[i];
          var box = scene.add.rectangle(gx, GATE_START_Y, 166, 62, GATE_COLORS[i], 0.92).setStrokeStyle(4, 0xf8fafc, 0.85);
          var lbl = scene.add.text(gx, GATE_START_Y, '', {
            fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#ffffff',
          }).setOrigin(0.5);
          box.setVisible(false);
          lbl.setVisible(false);
          scene.gates.push({ box: box, label: lbl });
        }

        scene.rivalSprites = {};

        // Car aura & exhaust flame
        scene.aura = scene.add.ellipse(LANE_CENTERS[1], PLAYER_Y + 2, 102, 126, 0xfacc15, 0.28);
        scene.aura.setVisible(false);
        scene.flameL = scene.add.ellipse(LANE_CENTERS[1] - 14, PLAYER_Y + 62, 14, 30, 0x38bdf8, 0.9);
        scene.flameR = scene.add.ellipse(LANE_CENTERS[1] + 14, PLAYER_Y + 62, 14, 30, 0x38bdf8, 0.9);
        scene.flameL.setVisible(false);
        scene.flameR.setVisible(false);
        scene.car = scene.physics.add.sprite(LANE_CENTERS[1], PLAYER_Y, 'mr-car');
        scene.car.setDepth(6);

        scene.sparkEmitter = scene.add.particles(0, 0, 'mr-spark', {
          speed: { min: 110, max: 320 },
          scale: { start: 1.2, end: 0 },
          lifespan: 460,
          alpha: { start: 1, end: 0 },
          emitting: false,
        });
        scene.smokeEmitter = scene.add.particles(0, 0, 'mr-smoke', {
          speed: { min: 30, max: 90 },
          angle: { min: 65, max: 115 },
          scale: { start: 0.7, end: 1.45 },
          lifespan: 380,
          alpha: { start: 0.45, end: 0 },
          emitting: false,
        });

        scene.burstAt = function (x, y, color, count) {
          scene.sparkEmitter.setParticleTint(color || 0x38bdf8);
          scene.sparkEmitter.explode(count || 16, x, y);
        };
        scene.puffTire = function () {
          scene.smokeEmitter.explode(4, scene.car.x, scene.car.y + 46);
        };
        scene.floatText = function (x, y, text, color) {
          var t = scene.add.text(x, y, String(text), {
            fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
            fontSize: '26px',
            fontStyle: 'bold',
            color: color || '#fef08a',
            stroke: '#0f172a',
            strokeThickness: 5,
          }).setOrigin(0.5).setDepth(12);
          scene.tweens.add({
            targets: t,
            y: y - 62,
            alpha: 0,
            duration: 720,
            ease: 'Cubic.Out',
            onComplete: function () { t.destroy(); },
          });
        };
        scene.stumbleCar = function () {
          scene.car.setTint(0xfb7185);
          scene.time.delayedCall(280, function () {
            if (scene.car && scene.car.active) scene.car.clearTint();
          });
        };
        scene.syncGates = function () {
          var vis = state.started && !state.ended && !state.isSpectator && Boolean(state.currentItem);
          for (var gIdx = 0; gIdx < 4; gIdx++) {
            var gObj = scene.gates[gIdx];
            gObj.box.setVisible(vis);
            gObj.label.setVisible(vis);
            gObj.box.y = state.gateY;
            gObj.label.y = state.gateY;
            gObj.label.setText(state.options[gIdx] || '');
            gObj.box.setFillStyle(state.isBoss ? 0xdc2626 : (state.fever ? 0xd97706 : GATE_COLORS[gIdx]), 0.92);
          }
        };
        scene.syncRivalSprites = function (rivals) {
          var keep = {};
          var denom = Math.max(100, state.rivalMaxScore || 100);
          var myProg = Math.max(0, Math.min(1, state.score / denom));
          for (var rIdx = 0; rIdx < rivals.length; rIdx++) {
            var rv = rivals[rIdx];
            keep[rv.id] = true;
            var targetY = Math.max(185, Math.min(PLAYER_Y + 70, PLAYER_Y - (rv.progress - myProg) * 240));
            var rx = LANE_CENTERS[rv.lane];
            var entry = scene.rivalSprites[rv.id];
            if (!entry) {
              var spr = scene.add.sprite(rx, targetY, 'mr-rival').setAlpha(0.75).setTint(rv.color).setDepth(4);
              var nm = scene.add.text(rx, targetY - 52, rv.name, {
                fontFamily: 'Sarabun, Noto Sans Thai, system-ui, sans-serif',
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: '#0f172a',
                padding: { x: 6, y: 2 },
              }).setOrigin(0.5).setDepth(5);
              entry = { sprite: spr, label: nm, targetX: rx, targetY: targetY };
              scene.rivalSprites[rv.id] = entry;
            } else {
              entry.targetX = rx;
              entry.targetY = targetY;
            }
            entry.sprite.setVisible(state.started && !state.ended);
            entry.label.setVisible(state.started && !state.ended);
          }
          Object.keys(scene.rivalSprites).forEach(function (id) {
            if (!keep[id]) {
              scene.rivalSprites[id].sprite.destroy();
              scene.rivalSprites[id].label.destroy();
              delete scene.rivalSprites[id];
            }
          });
        };
        scene.resetRound = function () {
          state.lane = 1;
          scene.car.setPosition(LANE_CENTERS[1], PLAYER_Y).setAngle(0).clearTint();
          scene.aura.setVisible(false);
          scene.flameL.setVisible(false);
          scene.flameR.setVisible(false);
          scene.syncRivalSprites([]);
          scene.syncGates();
        };
        scene.stopRoundVisuals = function () {
          for (var gIdx = 0; gIdx < 4; gIdx++) {
            scene.gates[gIdx].box.setVisible(false);
            scene.gates[gIdx].label.setVisible(false);
          }
          scene.aura.setVisible(false);
          scene.flameL.setVisible(false);
          scene.flameR.setVisible(false);
          for (var sl = 0; sl < scene.speedLines.length; sl++) scene.speedLines[sl].setVisible(false);
          scene.syncRivalSprites([]);
        };

        if (state.started && !state.ended) {
          scene.syncGates();
          scene.syncRivalSprites(state.rivals);
        }
      },
      update: function (_time, delta) {
        if (juiceHandle) juiceHandle.update(delta);
        var scene = this;
        var dt = Math.min(0.05, Math.max(0, (delta || 16) / 1000));
        if (!state.started || state.paused || state.ended) return;

        if (state.turboTimer > 0) state.turboTimer = Math.max(0, state.turboTimer - dt);
        if (state.stumbleTimer > 0) state.stumbleTimer = Math.max(0, state.stumbleTimer - dt);
        var targetSpeed = (CFG.BASE_SPEED || 235) + (state.act - 1) * (CFG.ACT_SPEED_STEP || 48);
        if (state.turboTimer > 0 || state.fever) targetSpeed += (CFG.TURBO_BONUS_SPEED || 165);
        if (state.stumbleTimer > 0) targetSpeed = Math.max(115, targetSpeed * 0.55);
        state.currentSpeed += (targetSpeed - state.currentSpeed) * Math.min(1, dt * 6);

        var scroll = state.currentSpeed * dt * 1.65;
        var i;
        for (i = 0; i < scene.stripes.length; i++) {
          scene.stripes[i].y += scroll;
          if (scene.stripes[i].y > WORLD_H + 40) scene.stripes[i].y -= 10 * 84;
        }
        for (i = 0; i < scene.props.length; i++) {
          scene.props[i].y += scroll;
          if (scene.props[i].y > WORLD_H + 40) scene.props[i].y -= 10 * 84;
        }
        var boosting = state.turboTimer > 0 || state.fever;
        for (i = 0; i < scene.speedLines.length; i++) {
          var ln = scene.speedLines[i];
          ln.setVisible(boosting);
          if (boosting) {
            ln.y += scroll * 1.9;
            if (ln.y > WORLD_H + 70) ln.y = -70;
          }
        }

        // Smooth hero car lane slide + banking tilt + nitro exhaust
        var tx = LANE_CENTERS[state.lane];
        var dx = tx - scene.car.x;
        scene.car.x += dx * Math.min(1, dt * 14);
        scene.car.setAngle(Math.max(-14, Math.min(14, dx * 0.08)));

        scene.aura.setVisible(boosting);
        scene.aura.setPosition(scene.car.x, scene.car.y + 2);
        scene.aura.setFillStyle(state.fever ? 0xfacc15 : 0x38bdf8, 0.25);

        scene.flameL.setVisible(boosting);
        scene.flameR.setVisible(boosting);
        if (boosting) {
          var flick = 24 + Math.sin(performance.now() * 0.05) * 8;
          scene.flameL.setPosition(scene.car.x - 14, scene.car.y + 58);
          scene.flameR.setPosition(scene.car.x + 14, scene.car.y + 58);
          scene.flameL.setSize(12, flick);
          scene.flameR.setSize(12, flick);
          scene.flameL.setFillStyle(state.fever ? 0xfacc15 : 0x38bdf8, 0.9);
          scene.flameR.setFillStyle(state.fever ? 0xfacc15 : 0x38bdf8, 0.9);
        }

        // Dynamic sky color by Act / Boss / Fever
        scene.skyRect.setFillStyle(
          state.isBoss ? 0x450a0a : (state.fever ? 0x3b1f05 : (state.act === 3 ? 0x3b123f : (state.act === 2 ? 0x1e1b4b : 0x0f2547)))
        );

        // Smoothly scroll highway gates toward player car (visual pacing synced to question timer)
        if (!state.locked && state.currentItem) {
          var elapsed = performance.now() - state.qStartMs;
          var prog = state.qLimitMs > 0 ? Math.min(0.88, elapsed / state.qLimitMs) : 0.25;
          state.gateY = GATE_START_Y + prog * (PLAYER_Y - 120 - GATE_START_Y);
          scene.syncGates();
        }

        // Smooth 60fps rival interpolation
        Object.keys(scene.rivalSprites).forEach(function (id) {
          var e = scene.rivalSprites[id];
          if (!e || !e.sprite.visible) return;
          var k = Math.min(1, dt * 8);
          e.sprite.x += (e.targetX - e.sprite.x) * k;
          e.sprite.y += (e.targetY - e.sprite.y) * k;
          e.label.setPosition(e.sprite.x, e.sprite.y - 52);
        });
      },
    };
  }

  function bootPhaser() {
    var mountEl = $('phaserMount');
    var headlessBoard = $('headlessBoard');
    if (KP && !KP.isHeadlessStub() && window.Phaser && window.Phaser.Game && mountEl) {
      var phaserCfg = KP.createConfig({
        parent: mountEl,
        width: WORLD_W,
        height: WORLD_H,
        backgroundColor: CFG.BACKGROUND_COLOR || '#0f172a',
        physics: { default: 'arcade', arcade: { gravity: { y: 0 }, fps: 60, fixedStep: true } },
        scene: [createPhaserScene()],
      });
      phaserGame = new window.Phaser.Game(phaserCfg);
      if (headlessBoard) headlessBoard.hidden = true;
    } else if (headlessBoard) {
      headlessBoard.hidden = false;
    }
  }

  // ── KampaiVersus Setup (strict single-submit handoff) ──
  if (window.KampaiVersus && typeof window.KampaiVersus.create === 'function') {
    vs = window.KampaiVersus.create({
      duration: CFG.ONLINE_DURATION || 60,
      title: CFG.TITLE || 'แข่งสูตรคูณ',
      rankBy: 'score',
      onPlay: function (info) {
        var m = (info && info.mode === 'online') ? 'online' : 'versus';
        startRound(m, { rng: info && info.rng, role: info && info.role });
      },
      onEnd: function () {
        finishGame(true);
      },
      onOpponent: function () {
        syncOpponents();
      },
    });
  }

  // ── Classroom Projector & A4 Worksheet ──
  function openProjectorMode() {
    soundCall('unlock');
    if (window.KampaiClassroom && typeof window.KampaiClassroom.toggleProjector === 'function') {
      window.KampaiClassroom.toggleProjector();
      if (!state.started) startRound('practice', { table: null });
    }
  }

  function openMultiplicationWorksheet() {
    soundCall('unlock');
    var items = DATA.generateWorksheetProblems(40, state.band, state.rng);
    if (window.KampaiWorksheet && typeof window.KampaiWorksheet.openPrintModal === 'function') {
      window.KampaiWorksheet.openPrintModal({
        title: 'แบบฝึกหัดแข่งสูตรคูณ (แม่ 2 - 12)',
        subtitle: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์ • ฝึกคิดคำนวณเร็ว',
        instructions: 'คำชี้แจง: ให้นักเรียนหาผลลัพธ์ของการคูณในแต่ละข้อให้ถูกต้องและแม่นยำ',
        items: items,
        itemCount: 20,
        includeAnswerKey: true,
      });
    } else {
      showToast('ระบบสร้างใบงานยังไม่พร้อมใช้งาน');
    }
  }

  function startDaily() {
    soundCall('unlock');
    if (state.started) return;
    if (!state.dailyStatus) { showToast('กำลังโหลดชาเลนจ์วันนี้...'); return; }
    if (state.dailyStatus.played) {
      showToast('เล่นชาเลนจ์วันนี้แล้ว · คะแนน ' + state.dailyStatus.score);
      return;
    }
    var seed = parseInt(String(state.dailyStatus.challenge_date || '20260101').replace(/-/g, ''), 10) || 1;
    startRound('daily', { rng: mulberry32(seed) });
  }

  function startResearch(phase) {
    soundCall('unlock');
    var study = state.researchStudies && state.researchStudies[0];
    if (!study || !study.id) { showToast('ยังไม่มีงานวิจัยสำหรับชั้นนี้'); return; }
    var path = '/play/' + CFG.SLUG + '?study=' + encodeURIComponent(study.id) +
      '&mode=race&autostart=1&phase=' + encodeURIComponent(phase === 'posttest' ? 'posttest' : 'pretest');
    if (window.parent && window.parent !== window) {
      try { window.parent.postMessage({ type: 'navigate', to: path }, '*'); } catch (_) {}
    } else {
      showToast('กรุณาเปิดผ่านระบบห้องเรียน /play');
    }
  }

  // ── UI Wiring ──
  Array.prototype.forEach.call(document.querySelectorAll('.band-btn'), function (btn) {
    btn.addEventListener('click', function () {
      state.band = btn.dataset.band || 'all';
      Array.prototype.forEach.call(document.querySelectorAll('.band-btn'), function (b) {
        b.classList.toggle('sel', b === btn);
      });
      soundCall('click');
    });
  });

  $('btnStart').addEventListener('click', function () {
    state.practicePool = null;
    state.practicePoolOrig = null;
    startRound('race', { table: null });
  });
  $('btnEndless').addEventListener('click', function () {
    state.practicePool = null;
    startRound('endless', { table: null });
  });
  $('btnPractice').addEventListener('click', function () {
    soundCall('unlock');
    var picker = $('tablePicker');
    if (!picker) return;
    if (!picker.hidden && picker.childElementCount > 0) {
      picker.hidden = true;
      return;
    }
    picker.textContent = '';
    (CFG.TABLES || DATA.TABLES).forEach(function (t) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'tchip';
      chip.textContent = String(t);
      chip.addEventListener('click', function () {
        state.practicePool = null;
        startRound('practice', { table: t });
      });
      picker.appendChild(chip);
    });
    picker.hidden = false;
  });
  $('btnVersus').addEventListener('click', function () {
    soundCall('unlock');
    if (vs && typeof vs.openMenu === 'function') vs.openMenu();
  });
  $('btnDaily').addEventListener('click', startDaily);
  $('btnProjector').addEventListener('click', openProjectorMode);
  $('btnWorksheet').addEventListener('click', openMultiplicationWorksheet);
  $('btnResearchPre').addEventListener('click', function () { startResearch('pretest'); });
  $('btnResearchPost').addEventListener('click', function () { startResearch('posttest'); });

  $('pwrFifty').addEventListener('click', use5050);
  $('pwrFreeze').addEventListener('click', useFreeze);
  $('pwrSkip').addEventListener('click', useSkip);
  $('pwrStop').addEventListener('click', function () { finishGame(false); });

  $('btnRestart').addEventListener('click', function () {
    state.practicePool = null;
    startRound(state.mode === 'online' || state.mode === 'versus' ? 'race' : state.mode, { table: state.selectedTable });
  });
  $('btnMenu').addEventListener('click', returnToMenu);
  $('btnHome').addEventListener('click', function () { if (window.KAMPAI && typeof KAMPAI.goHome === 'function') KAMPAI.goHome(); });
  $('btnPracticeWrong').addEventListener('click', function () {
    if (!state.wrongQuestions.length) return;
    state.practicePoolOrig = state.wrongQuestions.slice();
    state.practicePool = state.practicePoolOrig.slice();
    startRound('practice', { table: null });
  });
  $('btnFinishTest').addEventListener('click', function () { finishGame(false); });

  // Keyboard 1-4 / Numpad + Arrow/AD lane steering + Projector events
  window.addEventListener('keydown', function (e) {
    if (!state.started || state.ended || state.locked) return;
    var map = { '1': 0, '2': 1, '3': 2, '4': 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };
    if (Object.prototype.hasOwnProperty.call(map, e.key)) {
      var idx = map[e.key];
      var btns = document.querySelectorAll('#answers .ans');
      if (btns[idx] && !btns[idx].disabled) {
        setLane(idx);
        answerQuestion(Number(btns[idx].dataset.v), btns[idx]);
      }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') setLane(state.lane - 1);
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') setLane(state.lane + 1);
    else if (e.key === 'Enter' || e.key === ' ') {
      var chosenBtn = document.querySelectorAll('#answers .ans')[state.lane];
      if (chosenBtn && !chosenBtn.disabled) answerQuestion(Number(chosenBtn.dataset.v), chosenBtn);
    }
  });

  window.addEventListener('kampai:projector:next', function () {
    if (state.started && !state.ended) nextQuestion();
  });
  window.addEventListener('kampai:projector:flip', function () {
    if (state.started && !state.ended) { revealCorrectButtons(); if (state.currentItem) showExplain(state.currentItem.explain); }
  });

  document.addEventListener('visibilitychange', function () {
    if (!state.started || state.ended) return;
    if (document.hidden) {
      state.paused = true;
      state.hiddenAt = performance.now();
      try { if (K && K.sound && typeof K.sound.bgmStop === 'function') K.sound.bgmStop(); } catch (_) {}
    } else {
      state.paused = false;
      if (state.hiddenAt) {
        state.qStartMs += performance.now() - state.hiddenAt;
        state.hiddenAt = 0;
      }
      try { if (K && K.sound && typeof K.sound.bgmStart === 'function') K.sound.bgmStart(CFG.BGM_PRESET || 'arcade'); } catch (_) {}
    }
  });

  // Boot SDK & Audio v2
  if (window.KAMPAI && KAMPAI.sound && typeof KAMPAI.sound.mountToggles === 'function') KAMPAI.sound.mountToggles();
  if (window.KAMPAI && KAMPAI.sound && typeof KAMPAI.sound.defaultBgm === 'function') KAMPAI.sound.defaultBgm(CFG.BGM_PRESET || 'arcade');

  bootPhaser();

  if (K && typeof K.onReady === 'function') {
    K.onReady(function () {
      renderPlayer();
      renderLeaderboard('scoreList', K.leaderboard);
      loadMastery();
      loadDaily();
      loadResearch();
    });
  }
  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'init') {
      setTimeout(function () { renderPlayer(); renderLeaderboard('scoreList', K && K.leaderboard); loadMastery(); loadDaily(); loadResearch(); }, 50);
    }
  });
})();
