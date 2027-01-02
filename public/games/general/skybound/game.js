(() => {
  'use strict';
  const $ = id => document.getElementById(id), cfg = GAME_CONFIG, audio = new SkySound();
  const test = new URLSearchParams(location.search).get('kampai_test') === '1';
  const saveKey = 'skybound.cloudbell.2';
  const legacyKey = 'skybound.cloudbell.1';
  const keys = new Map(), edges = new Set(), buttons = [...document.querySelectorAll('[data-input]')];
  const bindings = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    KeyS: 'down', ArrowDown: 'down', Space: 'jump', KeyW: 'jump', ArrowUp: 'jump',
    KeyJ: 'attack', KeyZ: 'attack', ShiftLeft: 'dash', ShiftRight: 'dash',
    KeyK: 'dash', KeyQ: '0', KeyE: '1', KeyR: '2', KeyF: '3', KeyH: 'heal',
  };

  let game = null, art = null, layer = null, phaser = null, phase = 'menu', duel = false, save = null;
  let quiz = new SkyQuiz('mixed', 'p34');
  let selectedSubject = 'mixed', selectedGrade = 'p34';
  let activeSeal = null; // { kind, payload, q, answered, ok }
  let carry = 0, noticeTime = 0, lastReport = 0, lastSave = 0, pendingStart = null;

  // Cloud Save state (synced with PlayGame.tsx -> skybound_profiles RPC)
  let cloudEnabled = false, cloudVersion = 1, cloudSaving = false, cloudDirty = false;
  let cloudStats = { bestScore: 0, wins: 0, runs: 0, totalCorrect: 0, totalAnswered: 0, mastery: {} };

  KAMPAI.setSlug(cfg.SLUG);
  KAMPAI.sound.defaultBgm('warm');
  KAMPAI.sound.mountToggles();
  KAMPAI.onReady(() => { $('exit').hidden = window.parent === window; });

  // Receive Cloud Save profile & save confirmation from PlayGame.tsx
  const inIframe = window.parent !== window;
  window.addEventListener('message', e => {
    if (inIframe && e.source && e.source !== window.parent) return;
    const d = e.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'init' && d.gameData?.rpg) {
      hydrateCloud(d.gameData.rpg);
    } else if (d.type === 'rpgSaveResult') {
      cloudSaving = false;
      if (d.rpg?.state_version) cloudVersion = d.rpg.state_version;
      if (d.ok === false && d.rpg) hydrateCloud(d.rpg);
      if (cloudDirty) { cloudDirty = false; flushCloudSave(); }
    }
  });

  function hydrateCloud(rpg) {
    if (!rpg || typeof rpg !== 'object') return;
    cloudEnabled = true;
    if (Number.isFinite(rpg.state_version)) cloudVersion = rpg.state_version;
    const st = rpg.save_state || {};
    cloudStats = {
      bestScore: Math.max(cloudStats.bestScore, Number(st.bestScore) || 0),
      wins: Math.max(cloudStats.wins, Number(st.wins) || 0),
      runs: Math.max(cloudStats.runs, Number(st.runs) || 0),
      totalCorrect: Math.max(cloudStats.totalCorrect, Number(st.totalCorrect) || 0),
      totalAnswered: Math.max(cloudStats.totalAnswered, Number(st.totalAnswered) || 0),
      mastery: { ...cloudStats.mastery, ...(st.topicMastery || {}) },
    };
    if (st.selectedSubject && SkyQuiz.SUBJECTS[st.selectedSubject]) setSubject(st.selectedSubject);
    if (st.selectedGrade && SkyQuiz.GRADES[st.selectedGrade]) setGrade(st.selectedGrade);
    if (st.runSave && [1, 2].includes(st.runSave.version) && cfg.zones[st.runSave.zone]) {
      const localClock = save?.clock || 0;
      const cloudClock = st.runSave.clock || 0;
      if (!save || cloudClock >= localClock) {
        save = st.runSave;
        try { localStorage.setItem(saveKey, JSON.stringify(save)); } catch {}
        if (phase === 'menu') updateMenu();
      }
    }
  }

  function mergeMastery(base, delta) {
    const out = JSON.parse(JSON.stringify(base || {}));
    for (const [k, v] of Object.entries(delta || {})) {
      if (!out[k]) out[k] = { correct: 0, wrong: 0, total: 0 };
      out[k].correct = Math.max(out[k].correct, v.correct || 0);
      out[k].wrong = Math.max(out[k].wrong, v.wrong || 0);
      out[k].total = Math.max(out[k].total, v.total || 0);
    }
    return out;
  }

  function flushCloudSave(ended = false, won = false, finalScore = 0) {
    if (!inIframe || duel || test) return;
    if (cloudSaving) { cloudDirty = true; return; }
    cloudSaving = true;
    const state = {
      schema_version: 1,
      bestScore: Math.max(cloudStats.bestScore, finalScore, game?.points || 0),
      runs: cloudStats.runs + (ended ? 1 : 0),
      wins: cloudStats.wins + (ended && won ? 1 : 0),
      totalCorrect: cloudStats.totalCorrect + (ended ? quiz.correct : 0),
      totalAnswered: cloudStats.totalAnswered + (ended ? quiz.total : 0),
      selectedSubject,
      selectedGrade,
      topicMastery: mergeMastery(cloudStats.mastery, quiz.exportMastery()),
      runSave: save,
    };
    if (ended) {
      cloudStats.bestScore = state.bestScore;
      cloudStats.runs = state.runs;
      cloudStats.wins = state.wins;
      cloudStats.totalCorrect = state.totalCorrect;
      cloudStats.totalAnswered = state.totalAnswered;
      cloudStats.mastery = state.topicMastery;
    }
    try {
      window.parent.postMessage({
        type: 'skybound_save_profile',
        expectedVersion: cloudVersion,
        idempotencyKey: 'sky-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        state,
      }, '*');
      setTimeout(() => { cloudSaving = false; }, 6000);
    } catch {
      cloudSaving = false;
    }
  }

  const vs = KampaiVersus.create({
    title: 'SKYBOUND', rankBy: 'score', duration: cfg.duration,
    onPlay() { start(true, false); }, onEnd() { home(); },
  });

  function matchLabels(root) {
    if (!root) return;
    const info = root.querySelector('.km-menu .km-p');
    if (info) info.textContent = 'ภายใน 4 นาที ใครทำคะแนนผจญภัยได้สูงกว่าชนะ';
    new MutationObserver(() => {
      for (const line of root.querySelectorAll('.kv-psub,.km-sub')) {
        const m = line.textContent.match(/^ตอบถูก (\d+)(?: ข้อ)?(.*)$/);
        if (m) line.textContent = 'กำจัด ' + m[1] + ' ตัว' + m[2];
      }
    }).observe(root, { childList: true, subtree: true });
  }
  matchLabels(document.querySelector('.kv-root'));
  document.querySelector('.kv-go-online')?.addEventListener('click', () => matchLabels(document.querySelector('.km-root')), { once: true });

  // Subject & Grade pickers on Title Screen
  function setSubject(s) {
    if (!SkyQuiz.SUBJECTS[s]) return;
    selectedSubject = s;
    document.querySelectorAll('#subject-picker .pill').forEach(b => b.classList.toggle('active', b.dataset.subject === s));
  }
  function setGrade(g) {
    if (!SkyQuiz.GRADES[g]) return;
    selectedGrade = g;
    document.querySelectorAll('#grade-picker .pill').forEach(b => b.classList.toggle('active', b.dataset.grade === g));
  }
  document.querySelectorAll('#subject-picker .pill').forEach(b => { b.onclick = () => setSubject(b.dataset.subject); });
  document.querySelectorAll('#grade-picker .pill').forEach(b => { b.onclick = () => setGrade(b.dataset.grade); });

  function load() {
    if (test) return;
    try {
      const raw = localStorage.getItem(saveKey) || localStorage.getItem(legacyKey);
      const value = raw ? JSON.parse(raw) : null;
      if (value && [1, 2].includes(value.version) && cfg.zones[value.zone] && Array.isArray(value.chimes)) save = value;
    } catch {}
  }

  function store(clear = false, pushCloud = false) {
    if (duel || test || !game) return;
    save = clear ? null : game.snapshot();
    if (save?.zone === 2) save.x = 155;
    try {
      if (clear) { localStorage.removeItem(saveKey); localStorage.removeItem(legacyKey); }
      else localStorage.setItem(saveKey, JSON.stringify(save));
    } catch { notify('บันทึกได้จนกว่าจะปิดหน้านี้'); }
    lastSave = game.clock;
    if (pushCloud) flushCloudSave(false, false, game.points);
  }

  function updateMenu() {
    $('start').textContent = save ? 'ผจญภัยต่อ · Lv.' + save.level : 'เริ่มผจญภัย';
    $('new').hidden = !save;
  }

  function release() {
    keys.clear(); edges.clear(); buttons.forEach(b => b.classList.remove('held'));
  }

  function setPhase(next) {
    release(); phase = next; document.body.dataset.phase = next;
    $('menu').hidden = phase !== 'menu';
    $('hud').hidden = !['play', 'seal'].includes(phase);
    $('seal-modal').hidden = phase !== 'seal';
    $('veil').hidden = ['menu', 'play', 'seal'].includes(phase);
    $('guide').hidden = phase !== 'help';
    $('inventory').hidden = phase !== 'bag';
    $('result').hidden = phase !== 'result';
    $('retry').hidden = phase !== 'result';
    $('resume').hidden = !['pause', 'bag', 'new'].includes(phase);
    $('resume').textContent = phase === 'new' ? 'เริ่มเกมใหม่' : 'เล่นต่อ';
    $('home').textContent = phase === 'new' ? 'ยกเลิก' : 'เมนูหลัก';
    $('title').textContent = ({ help: 'วิธีเล่น', bag: 'อุปกรณ์', pause: 'พักการผจญภัย', new: 'เริ่มเกมใหม่?' })[phase] || '';
    $('detail').textContent = phase === 'new' ? 'เซฟเดิมจะถูกแทนที่เมื่อเริ่มการผจญภัยใหม่' : '';
    if (!['play', 'seal'].includes(phase)) { audio.ctx?.suspend().catch(() => {}); KAMPAI.sound.bgmStop(); }
    if (phase === 'menu') updateMenu();
  }

  function home() {
    activeSeal = null;
    if (!duel && game && ['bag', 'pause', 'seal'].includes(phase)) store(false, true);
    game = null; duel = false; KampaiJuice.reset(); setPhase('menu');
  }

  function notify(text, time = 1.8) {
    $('notice').textContent = text; noticeTime = time;
  }

  // Knowledge Seal Modal Controller (Chest / Bell / Boss Rune Break)
  function openSealModal(kind, payload) {
    const q = quiz.next(kind);
    activeSeal = { kind, payload, q, answered: false, ok: false };
    const meta = {
      chest: ['✦ ผนึกหีบสมบัติ', 'ปลดผนึกหีบสมบัติ!', 'ตอบถูก: รับรางวัล x2 (+16 เหรียญ · +2 ยา · +120 คะแนน)'],
      bell:  ['🔔 ผนึกระฆังลม', 'ปลดผนึกระฆังแห่งสายลม!', 'ตอบถูก: ฟื้นพลังเต็ม + บัฟดาบปัญญา +25% นาน 20 วิ!'],
      boss:  ['⚔ ผนึกเกราะผู้พิทักษ์', 'จังหวะโจมตีจุดอ่อนบอส!', 'ตอบถูก: บอสมึนงง 3.5 วิ + ดาเมจโบนัส 350 ทันที!'],
    }[kind] || ['✦ ผนึกความรู้', 'ปลดผนึกความรู้!', ''];
    $('seal-badge').textContent = meta[0] + (q.isReview ? ' · ทบทวน' : '');
    $('seal-subject').textContent = q.subjectLabel + ' · ' + SkyQuiz.GRADES[selectedGrade];
    $('seal-title').textContent = meta[1];
    $('seal-reward').textContent = meta[2];
    $('seal-prompt').textContent = q.prompt;
    const box = $('seal-choices');
    box.replaceChildren();
    q.choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = (idx + 1) + '. ' + choice;
      btn.onclick = () => answerSeal(choice, btn);
      box.appendChild(btn);
    });
    const fb = $('seal-feedback');
    fb.hidden = true;
    fb.classList.remove('ok', 'bad');
    setPhase('seal');
  }

  function answerSeal(picked, btnEl) {
    if (!activeSeal || activeSeal.answered) return;
    activeSeal.answered = true;
    const res = quiz.record(activeSeal.q, picked);
    activeSeal.ok = res.ok;
    const allBtns = [...$('seal-choices').querySelectorAll('button')];
    allBtns.forEach(b => {
      b.disabled = true;
      const val = b.textContent.replace(/^\d+\.\s*/, '');
      if (val === activeSeal.q.answer) b.classList.add('is-ok');
      else if (b === btnEl && !res.ok) b.classList.add('is-bad');
    });
    audio.play(res.ok ? 'seal_ok' : 'seal_wrong');
    const fb = $('seal-feedback');
    fb.hidden = false;
    fb.classList.toggle('ok', res.ok);
    fb.classList.toggle('bad', !res.ok);
    $('seal-fb-title').textContent = res.ok ? '✦ ถูกต้อง! ปลดผนึกสำเร็จ!' : 'คำตอบที่ถูกต้องคือ: ' + res.answer;
    $('seal-fb-explain').textContent = res.explain;
    $('seal-continue').textContent = (!res.ok && activeSeal.kind === 'bell') ? 'ลองปลดผนึกข้อใหม่ (Enter)' : 'ลุยต่อ! (Enter)';
  }

  function closeSealModal() {
    if (!activeSeal || !activeSeal.answered) return;
    const { kind, payload, ok } = activeSeal;
    if (!ok && kind === 'bell') {
      // Bell requires solving a seal to chime (fair retry with a fresh question)
      openSealModal('bell', payload);
      return;
    }
    activeSeal = null;
    setPhase('play');
    if (game) {
      game.resolveSeal(kind, payload, ok);
      if (kind === 'chest') notify(ok ? '✦ ปลดผนึกสำเร็จ! +16 เหรียญ +2 ยา' : 'เปิดหีบแล้ว +6 เหรียญ +1 ยา', 1.6);
      if (kind === 'boss' && ok) notify('✦ เกราะแตกกระจาย! บอสมึนงง +350 ดาเมจ!', 2.0);
      store(false, true);
      hud();
    }
  }
  $('seal-continue').onclick = closeSealModal;

  function emit(event, ...args) {
    if (event === 'seal_prompt') {
      openSealModal(args[0], args[1]);
      return;
    }
    art?.effect(event, ...args);
    if (event === 'zone') {
      if (phase === 'play' && game) {
        audio.change(args[0]); store(false, true);
        notify(cfg.zones[args[0]], 1.45);
      }
      return;
    }
    audio.play(event, ...args);
    if (event === 'level') { notify('เลเวล ' + args[2] + '  ✦  พลังชีวิตเต็ม'); KampaiJuice.feedback('medium', { targetEl: $('level') }); }
    if (event === 'hit' && args[3]) KampaiJuice.feedback('small', { targetEl: $('combo') });
    if (event === 'chain') notify('SKY CHAIN  ✦  พุ่งได้อีกครั้ง', 0.95);
    if (event === 'treasure') notify('เปิดหีบ   +8 เหรียญ   +1 ยา', 1.3);
    if (event === 'locked') notify('เก็บระฆังให้ครบ 3 ใบก่อนเข้าวิหาร', 1.5);
    if (event === 'bell') { notify('ระฆังลม ' + game.gates + ' / 3  ✦  ดาบปัญญา +25% (20วิ)!', 2.2); store(false, true); }
    if (event === 'phase') notify('กำจัดตัวที่มีดาวเพื่อทำลายเกราะบอส!', 2.4);
    if (event === 'expose') notify('เกราะแตกแล้ว! โจมตีบอสได้', 1.6);
    if (event === 'trial') notify('ผู้เฝ้าระฆัง  ' + args[0] + ' / 2  ✦  กำจัดตัวที่มีดาว', 1.65);
    if (event === 'heal') notify('ฟื้นพลังแล้ว', 0.77);
  }

  function start(isDuel = false, resume = false) {
    if (phase === 'play') return;
    if (!art) { pendingStart = [isDuel, resume]; $('start').textContent = 'กำลังเตรียมฉาก…'; KAMPAI.sound.unlock(); return; }
    pendingStart = null; duel = isDuel; activeSeal = null; KampaiJuice.reset();
    quiz = new SkyQuiz(selectedSubject, selectedGrade);
    game = new SkyRun(emit, duel, resume ? save : null);
    carry = lastReport = 0; lastSave = game.clock;
    $('tools').hidden = duel; $('hud').classList.toggle('duel', duel);
    $('kampai-result').replaceChildren();
    $('learn-summary').replaceChildren();
    $('notice').textContent = ''; noticeTime = 0;
    setPhase('play'); KAMPAI.beginRound(); audio.start(game.zone);
    if (!duel) store(false, false);
    render(0, true);
  }

  function renderLearnSummary() {
    const el = $('learn-summary');
    el.replaceChildren();
    if (quiz.total === 0) return;
    const acc = quiz.accuracyPct();
    let html = `<b>สรุปการเรียนรู้ (${SkyQuiz.SUBJECTS[selectedSubject]} · ${SkyQuiz.GRADES[selectedGrade]}):</b> ตอบถูก <b>${quiz.correct}/${quiz.total} ข้อ</b> (${acc}%)`;
    if (quiz.mistakes.length) {
      html += '<br><b>ทบทวนข้อที่ควรจำ:</b><ul>' + quiz.mistakes.slice(0, 5).map(
        m => `<li><b>${m.prompt}</b> → เฉลย: <b>${m.answer}</b> (${m.explain})</li>`
      ).join('') + '</ul>';
    }
    el.innerHTML = html;
  }

  function end() {
    if (!['play', 'seal'].includes(phase) || !game) return;
    activeSeal = null;
    const score = game.points;
    if (duel) {
      setPhase('menu');
      vs.finish(score, { correct: game.kills });
      return;
    }
    store(game.won, false);
    flushCloudSave(true, game.won, score);
    setPhase('result');
    $('title').textContent = game.won ? 'เสียงระฆังกลับมาแล้ว!' : 'พลังหมดแล้ว';
    $('summary').textContent = 'Lv.' + game.level + ' · ชนะ ' + game.kills + ' ตัว · ผนึกความรู้ ' + quiz.correct + '/' + quiz.total + ' · ' + score.toLocaleString('th-TH') + ' คะแนน';
    renderLearnSummary();
    $('retry').textContent = game.won ? 'เล่นอีกครั้ง' : 'เริ่มจากจุดบันทึก';
    $('detail').textContent = game.won
      ? 'แสงแห่งวิหารกลับคืนสู่หมู่บ้านระฆังเมฆ ขอบคุณนักดาบแห่งปัญญา!'
      : 'ระฆัง ไอเทม และเลเวลถูกบันทึกไว้แล้ว ลองพุ่งหลบเมื่อเห็นเครื่องหมายเตือน';
    const stars = game.won ? 3 : game.gates === 3 ? 2 : (game.kills || quiz.correct) ? 1 : 0;
    KAMPAI.submitScore(score, {
      mode: 'normal',
      stars,
      correct: quiz.correct,
      total: quiz.total,
      accuracy: quiz.accuracyPct(),
      subject: selectedSubject,
      grade: selectedGrade,
    });
    if (game.won) KAMPAI.sound.correct(); else KAMPAI.sound.gameOver();
  }

  function inventory() {
    $('wallet').textContent = 'เหรียญ ' + game.coins + '   ·   ยา ' + game.potions + '   ·   EXP ' + game.xp + ' / ' + game.next;
    for (const [id, key, name] of [['blade', 'sword', 'ดาบ  •  พลังโจมตี +16%'], ['mail', 'armor', 'เกราะ  •  พลังชีวิต +30']]) {
      const rank = game[key], cost = 8 + 8 * rank;
      $(id).textContent = name + '   Lv.' + rank + '   ' + (rank === 5 ? 'สูงสุด' : cost + ' เหรียญ');
      $(id).disabled = rank === 5 || game.coins < cost;
    }
  }

  function pause(mode) {
    if (duel || !game || phase === 'seal') return;
    if (phase === 'play') {
      store(false, true); setPhase(mode); if (mode === 'bag') inventory();
    } else if (phase === 'pause' || phase === 'bag') {
      setPhase('play'); audio.start(game.zone);
    }
  }

  function input() {
    const held = new Set(keys.values()), pressed = key => edges.has(key);
    const state = {
      turn: +held.has('right') - +held.has('left'),
      down: held.has('down'),
      dropTap: pressed('down'),
      jump: pressed('jump'),
      dash: pressed('dash'),
      release: pressed('release'),
      heal: pressed('heal'),
      attack: held.has('attack'),
      action: ['0', '1', '2', '3'].find(pressed) || (pressed('attack') ? 'cut' : ''),
    };
    edges.clear(); return state;
  }

  function handleDown(id, action) {
    if (!action || keys.has(id) || phase !== 'play') return;
    keys.set(id, action); edges.add(action);
  }
  function handleUp(id) {
    if (keys.get(id) === 'jump') edges.add('release');
    keys.delete(id);
  }

  addEventListener('keydown', e => {
    if (e.repeat) return;
    if (phase === 'seal') {
      if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code) && activeSeal && !activeSeal.answered) {
        const idx = Number(e.code.slice(-1)) - 1;
        const btn = $('seal-choices').querySelectorAll('button')[idx];
        if (btn) btn.click();
      } else if ((e.code === 'Enter' || e.code === 'Space') && activeSeal?.answered) {
        e.preventDefault(); closeSealModal();
      }
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyB') {
      if (phase === 'help' || phase === 'new') home();
      else pause(e.code === 'KeyB' ? 'bag' : 'pause');
      return;
    }
    if (phase === 'menu' && e.code === 'Enter' && e.target === document.body) { start(false, !!save); return; }
    if (phase === 'play' && bindings[e.code]) { e.preventDefault(); handleDown(e.code, bindings[e.code]); }
  });
  addEventListener('keyup', e => handleUp(e.code));

  buttons.forEach(b => {
    b.onpointerdown = e => {
      e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('held');
      handleDown(e.pointerId, b.dataset.input);
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => { handleUp(e.pointerId); b.classList.remove('held'); };
    b.oncontextmenu = e => e.preventDefault();
  });

  addEventListener('blur', () => { release(); if (phase === 'play' && !duel) pause('pause'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && phase === 'play' && !duel) pause('pause'); });

  $('start').onclick = () => start(false, !!save);
  $('new').onclick = () => setPhase('new'); $('help').onclick = () => setPhase('help');
  $('duel').onclick = () => vs.openMenu(); $('pause').onclick = () => pause('pause'); $('bag').onclick = () => pause('bag');
  $('resume').onclick = () => phase === 'new' ? start(false, false) : pause('pause');
  $('retry').onclick = () => start(false, !game.won); $('home').onclick = home; $('exit').onclick = () => KAMPAI.goHome();
  for (const [id, key] of [['blade', 'sword'], ['mail', 'armor']]) {
    $(id).onclick = () => { game.upgrade(key); store(false, true); inventory(); };
  }
  if (test) $('finish').onclick = end;

  const ability = [...document.querySelectorAll('#skills button')];
  const icons = [
    'M9 41L26 8L40 4L36 20L14 42ZM5 27L25 45M22 25L32 13',
    'M33 6Q42 26 8 41Q34 42 42 18L33 6ZM6 25L25 12M5 33L18 25',
    'M22 4L26 29L16 21L24 38L34 19L28 27L30 4ZM3 35L18 40L12 45M45 35L30 40L36 45',
    'M24 3L30 18L45 24L30 29L24 45L18 30L3 24L18 18ZM8 7L15 14M41 7L34 14M7 42L14 34M42 42L34 34',
    'M17 4H31V9H29V16Q42 25 37 37Q32 44 17 42Q5 38 11 24L19 16V9H17ZM14 28H35M24 22V35',
  ];
  ability.forEach((b, i) => {
    const color = cfg.skills[i]?.color || '#ff857e';
    b.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 48 48" fill="' + color + '55" stroke="' + color + '" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"><path d="' + icons[i] + '"/></svg>');
    b.title = b.getAttribute('aria-label');
  });

  function hud() {
    const p = game.hero, zone = game.zone;
    $('level').textContent = 'Lv.' + game.level;
    $('cash').textContent = '◆ ' + game.coins;
    $('health').textContent = p.hp + ' / ' + game.maxHP;
    $('hp').style.width = p.hp / game.maxHP * 100 + '%';
    $('xp').style.width = game.xp / game.next * 100 + '%';
    const buffEl = $('buff-badge');
    if (game.wisdomBuff > 0) {
      buffEl.hidden = false;
      buffEl.textContent = '✦ ดาบปัญญา +25% · ' + Math.ceil(game.wisdomBuff) + 'วิ';
    } else {
      buffEl.hidden = true;
    }
    $('area').textContent = cfg.zones[zone];
    $('quest').textContent = zone === 0 ? 'เข้าประตูทางขวา  ➜' : game.gates === 3 ? 'เข้าวิหารทางขวา  ➜' : 'ตามหาระฆังลม  ' + game.gates + ' / 3';
    $('edu-stat').textContent = duel ? '' : ('ผนึกความรู้ ' + quiz.correct + '/' + quiz.total + ' · ' + SkyQuiz.SUBJECTS[selectedSubject]);
    $('combo').textContent = game.hits > 1 ? game.hits + ' HIT' : '';
    if (game.trial) $('quest').textContent = 'กำจัดผู้เฝ้าระฆัง ★ ' + game.mobs.filter(m => m.guard && m.hp > 0).length + ' ตัว';
    $('task').hidden = zone === 2; $('boss').hidden = zone !== 2;
    if (zone === 2) {
      const m = game.mobs.find(m => m.kind === 3);
      $('bossName').textContent = game.shield ? 'ทำลายเกราะ • กำจัดตัวที่มีดาว' : 'ผู้พิทักษ์ต้นไม้โบราณ　✦　' + (m?.phase || 3) + '/3';
      $('bossHP').style.width = (m ? m.hp / m.max * 100 : 0) + '%';
    }
    ability.forEach((b, i) => {
      const remain = Math.ceil(p.cd[i] || 0);
      b.classList.toggle('cool', remain > 0);
      b.querySelector('span').textContent = i === 4 ? game.potions : remain || '';
    });
  }

  function render(dt, snap = false) {
    art.update(game, dt, layer.width, snap);
    art.draw(layer.context, game, layer.width, layer.height);
    hud();
  }

  function tick(delta) {
    if (phase !== 'play' || !game) return;
    const dt = Math.min(delta / 1000, 0.09);
    if (noticeTime > 0 && (noticeTime -= dt) <= 0) $('notice').textContent = '';
    carry += dt;
    while (carry >= 1 / 120 && !game.done && phase === 'play') {
      game.step(1 / 120, input());
      carry -= 1 / 120;
    }
    render(dt);
    if (game.done) { end(); return; }
    if (duel && game.clock - lastReport > 0.25) { lastReport = game.clock; vs.report(game.points, { correct: game.kills }); }
    if (!duel && game.clock - lastSave > 5) store(false, false);
  }

  function size() {
    const ratio = innerWidth / innerHeight, H = Math.max(720, Math.round(530 / ratio));
    return { width: Math.round(H * ratio), height: H };
  }

  load(); updateMenu();
  if (!KampaiPhaser.isHeadlessStub()) {
    const names = [
      ['sky', 'sky.webp'], ['woods', 'woods.webp'], ['guardian', 'guardian.webp'],
      ['hero', 'hero.webp'], ['cast', 'cast.webp'], ['grass', 'grass.webp'],
      ['fx_slash', 'fx/fx_slash.webp'], ['fx_crit', 'fx/fx_crit.webp'],
      ['fx_slam', 'fx/fx_slam.webp'], ['fx_seal', 'fx/fx_seal.webp'],
    ];
    const config = KampaiPhaser.createConfig({
      ...size(), parent: 'stage', scene: {
        preload() {
          this.load.on('loaderror', file => {
            if (!file.key.startsWith('fx_')) $('start').textContent = 'โหลดภาพไม่สำเร็จ';
            console.error(file.key);
          });
          names.forEach(([k, url]) => this.load.image(k, url));
        },
        create() {
          const images = Object.fromEntries(
            names.filter(([k]) => this.textures.exists(k)).map(([k]) => [k, this.textures.get(k).getSourceImage()])
          );
          art = new SkyArt(images);
          const dim = size();
          layer = this.textures.createCanvas('skyFrame', dim.width, dim.height);
          const surface = this.add.image(0, 0, 'skyFrame').setOrigin(0);
          const resize = () => {
            const { width, height } = size();
            this.scale.resize(width, height); layer.setSize(width, height); surface.setSizeToFrame();
            if (game) render(0, true);
          };
          addEventListener('resize', resize); resize();
          if (pendingStart) start(...pendingStart);
        },
        update(time, delta) { tick(delta); },
      },
    });
    config.type = Phaser.CANVAS; config.scale.mode = Phaser.Scale.NONE; config.scale.autoCenter = Phaser.Scale.NO_CENTER;
    config.audio = { noAudio: true }; config.input = { keyboard: false, mouse: false, touch: false };
    phaser = new Phaser.Game(config);
    addEventListener('pagehide', e => { if (!e.persisted) phaser.destroy(true); });
  }
})();
