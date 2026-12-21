import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const ENGINES = [
  { slug: 'puzzle-board', globalKey: 'PuzzleBoard', requireAr: false },
  { slug: 'ar-motion', globalKey: 'ArMotion', requireAr: true },
];
const REQUIRED_FILES = ['index.html', 'style.css', 'config.js', 'data.js', 'game.js', 'cover.svg'];

function read(relPath) {
  return readFileSync(resolve(ROOT, relPath), 'utf8');
}

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createPuzzleData() {
  return {
    title: 'ทดสอบพัซเซิล 3 โหมด',
    items: [
      {
        id: 'seq-1',
        puzzleType: 'sequence-order',
        prompt: 'เรียงลำดับตัวเลขจากน้อยไปมาก',
        tiles: ['30', '10', '40', '20'],
        answer: ['10', '20', '30', '40'],
        difficulty: 1,
        explain: 'เรียงจากค่าน้อยสุดไปมากสุด: 10 → 20 → 30 → 40',
      },
      {
        id: 'eq-1',
        puzzleType: 'equation-tile',
        prompt: 'สร้างสมการให้ได้ผลลัพธ์ = 14',
        tiles: ['2', '+', '3', '×', '4', '1'],
        target: 14,
        minTokens: 3,
        maxSlots: 5,
        answer: ['2', '+', '3', '×', '4'],
        difficulty: 2,
        explain: 'คูณก่อนบวก: 3 × 4 = 12 แล้วบวก 2 ได้ 14',
      },
      {
        id: 'match-1',
        puzzleType: 'match-combine',
        prompt: 'จับคู่เศษส่วนกับทศนิยมที่เท่ากัน',
        pairs: [
          { id: 'p1', left: '1/2', right: '0.5' },
          { id: 'p2', left: '1/4', right: '0.25' },
        ],
        difficulty: 2,
        explain: '1÷2 = 0.5 และ 1÷4 = 0.25',
      },
      {
        id: 'seq-2',
        puzzleType: 'sequence-order',
        prompt: 'เรียงประโยคให้สมบูรณ์',
        tiles: ['แมว', 'กิน', 'ปลา'],
        answer: ['แมว', 'กิน', 'ปลา'],
        difficulty: 3,
        explain: 'ประธาน + กริยา + กรรม = แมว กิน ปลา',
      },
      {
        id: 'seq-3',
        puzzleType: 'sequence-order',
        prompt: 'เรียงวันในสัปดาห์',
        tiles: ['จันทร์', 'อังคาร', 'พุธ'],
        answer: ['จันทร์', 'อังคาร', 'พุธ'],
        difficulty: 1,
        explain: 'ลำดับวันคือ จันทร์ → อังคาร → พุธ',
      },
    ],
  };
}

function createArData() {
  return {
    title: 'ทดสอบ AR Motion',
    items: [
      { id: 'ar-1', prompt: 'ผลไม้สีแดงคือข้อใด?', options: ['แอปเปิล', 'กล้วย', 'มะนาว'], answer: 'แอปเปิล', difficulty: 1, explain: 'แอปเปิลสุกมีสีแดง' },
      { id: 'ar-2', prompt: '5 + 5 = ?', options: ['8', '10', '12'], answer: '10', difficulty: 1, explain: '5 รวมกับ 5 ได้ 10' },
      { id: 'ar-3', prompt: 'สัตว์เลี้ยงลูกด้วยนม?', options: ['โลมา', 'ปลากัด', 'กบ'], answer: 'โลมา', difficulty: 2, explain: 'โลมาเป็นสัตว์เลี้ยงลูกด้วยนมที่อาศัยในน้ำ' },
      { id: 'ar-4', prompt: '3 × 3 = ?', options: ['6', '9', '12'], answer: '9', difficulty: 2, explain: '3 สามครั้งเท่ากับ 9' },
      { id: 'ar-5', prompt: 'ทิศตรงข้ามทิศเหนือ?', options: ['ทิศใต้', 'ทิศตะวันออก', 'ทิศตะวันตก'], answer: 'ทิศใต้', difficulty: 3, explain: 'เหนือตรงข้ามกับใต้' },
    ],
  };
}

function createEngineDom(slug, { withMediaDevices = false, rejectCamera = false, mockHandsLib = false, mockArTracker = false } = {}) {
  const html = read(`public/games/engine/${slug}/index.html`);
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
  });
  const win = dom.window;
  const noop = () => {};
  win.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
  win.HTMLCanvasElement.prototype.getContext = () => null;

  if (!withMediaDevices) {
    Object.defineProperty(win.navigator, 'mediaDevices', { configurable: true, value: undefined });
  } else {
    Object.defineProperty(win.navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: rejectCamera
          ? async () => { throw new Error('PermissionDeniedError'); }
          : async () => ({
              active: true,
              getTracks: () => [{ stop() {} }],
              getVideoTracks: () => [{ stop() {} }],
            }),
      },
    });
  }

  const submits = [];
  const soundCalls = [];
  const juiceCalls = [];
  let beginRoundCalls = 0;
  let goHomeCalls = 0;
  let slugSet = null;
  const handsLog = { creates: 0, starts: 0, stops: 0, instances: [] };
  const arLog = { creates: 0, starts: 0, stops: 0, detectors: [], instances: [] };
  const vsState = {
    mode: null,
    inRound: false,
    hooks: null,
    finishCalls: 0,
    reportCalls: [],
  };

  win.KAMPAI = {
    input: { left: false, right: false, up: false, down: false, a: false, b: false, jump: false },
    setSlug(s) { slugSet = s; return this; },
    beginRound() { beginRoundCalls += 1; return this; },
    onReady(cb) { if (typeof cb === 'function') cb(this); },
    goHome() { goHomeCalls += 1; },
    submitScore(score, meta) { submits.push({ score, meta }); return true; },
    sound: {
      mountToggles() {},
      defaultBgm(preset) { soundCalls.push(['defaultBgm', preset]); },
      bgmStart(preset) { soundCalls.push(['bgmStart', preset]); },
      bgmStop() { soundCalls.push(['bgmStop']); },
      click() { soundCalls.push(['click']); },
      correct() { soundCalls.push(['correct']); },
      wrong() { soundCalls.push(['wrong']); },
      streak(n) { soundCalls.push(['streak', n]); },
      levelUp() { soundCalls.push(['levelUp']); },
      victory() { soundCalls.push(['victory']); },
      gameOver() { soundCalls.push(['gameOver']); },
      setBgmIntensity(v) { soundCalls.push(['setBgmIntensity', v]); },
    },
  };

  win.eval(read('public/games/kampai-juice.js'));
  const origFeedback = win.KampaiJuice.feedback.bind(win.KampaiJuice);
  win.KampaiJuice.feedback = (tier, opts) => {
    juiceCalls.push({ tier, opts });
    return origFeedback(tier, opts);
  };
  win.eval(read('public/games/engine/mastery-loop.js'));

  if (slug === 'ar-motion') {
    if (mockHandsLib) {
      win.KampaiHands = {
        create(opts) {
          handsLog.creates += 1;
          const inst = {
            mode: 'tap',
            opts,
            start() {
              handsLog.starts += 1;
              if (rejectCamera) {
                this.mode = 'tap';
                if (opts.onStatus) opts.onStatus('no-camera');
                return Promise.reject(new Error('no camera'));
              }
              this.mode = 'camera';
              if (opts.onStatus) opts.onStatus('camera-on');
              return Promise.resolve(true);
            },
            stop() {
              handsLog.stops += 1;
              this.mode = 'tap';
              if (opts.onStatus) opts.onStatus('stopped');
            },
            collectHitProbes() { return []; },
            drawSkeleton() {},
            leftLandmarks: null,
            rightLandmarks: null,
          };
          handsLog.instances.push(inst);
          return inst;
        },
      };
    } else {
      win.eval(read('public/games/kampai-hands.js'));
    }

    if (mockArTracker) {
      win.KampaiAR = {
        create(opts) {
          arLog.creates += 1;
          arLog.detectors.push(opts.detector);
          let active = false;
          let committed = null;
          const inst = {
            mode: 'tap',
            opts,
            setActive(b) { active = Boolean(b); if (b) committed = null; },
            start() {
              arLog.starts += 1;
              if (rejectCamera || !withMediaDevices) {
                this.mode = 'tap';
                if (opts.onStatus) opts.onStatus('no-camera');
                return Promise.resolve(false);
              }
              this.mode = 'camera';
              if (opts.onStatus) opts.onStatus('camera-on');
              return Promise.resolve(true);
            },
            stop() {
              arLog.stops += 1;
              active = false;
              committed = null;
            },
            tap(z) {
              if (!active || committed) return;
              committed = z;
              if (opts.onCommit) opts.onCommit(z);
            },
          };
          arLog.instances.push(inst);
          return inst;
        },
      };
    } else {
      win.eval(read('public/games/kampai-ar.js'));
    }
  }

  win.KampaiVersus = {
    create(cfg) {
      vsState.hooks = cfg;
      return {
        get mode() { return vsState.mode; },
        openMenu() {},
        report(score, info) { vsState.reportCalls.push({ score, info }); },
        finish(score, info) {
          vsState.finishCalls += 1;
          if (!vsState.inRound) return false;
          return vsState.mode === 'local' || vsState.mode === 'online';
        },
        opponents() { return []; },
        leave() {},
      };
    },
  };

  win.__KAMPAI_SUPPRESS_AUTO_MOUNT__ = true;
  win.eval(read(`public/games/engine/${slug}/config.js`));
  win.eval(read(`public/games/engine/${slug}/data.js`));
  win.eval(read(`public/games/engine/${slug}/game.js`));

  return {
    dom,
    win,
    submits,
    soundCalls,
    juiceCalls,
    handsLog,
    arLog,
    vsState,
    getBeginRoundCalls: () => beginRoundCalls,
    getGoHomeCalls: () => goHomeCalls,
    getSlugSet: () => slugSet,
  };
}

// 1. Static folder, file, cover, CDN-free, IIFE, Quality Contract v2, and AR Check 10 checks
for (const eng of ENGINES) {
  const dir = resolve(ROOT, `public/games/engine/${eng.slug}`);
  assert.ok(existsSync(dir), `missing engine directory: public/games/engine/${eng.slug}`);
  for (const file of REQUIRED_FILES) {
    assert.ok(existsSync(resolve(dir, file)), `missing ${eng.slug}/${file}`);
  }

  const html = read(`public/games/engine/${eng.slug}/index.html`);
  const css = read(`public/games/engine/${eng.slug}/style.css`);
  const cover = read(`public/games/engine/${eng.slug}/cover.svg`);
  const cfgJs = read(`public/games/engine/${eng.slug}/config.js`);
  const dataJs = read(`public/games/engine/${eng.slug}/data.js`);
  const gameJs = read(`public/games/engine/${eng.slug}/game.js`);

  assert.match(cover, /viewBox=["']0 0 1280 720["']/, `${eng.slug}/cover.svg must have 1280x720 viewBox`);

  // Zero CDN local scripts
  assert.match(html, /src=["']\/games\/kampai-sdk\.js["']/, `${eng.slug} must load /games/kampai-sdk.js`);
  assert.match(html, /src=["']\/games\/kampai-juice\.js["']/, `${eng.slug} must load /games/kampai-juice.js`);
  assert.match(html, /src=["']\/games\/kampai-match\.js["']/, `${eng.slug} must load /games/kampai-match.js`);
  assert.match(html, /src=["']\/games\/kampai-versus\.js["']/, `${eng.slug} must load /games/kampai-versus.js`);
  assert.match(html, /src=["']\/games\/engine\/mastery-loop\.js["']/, `${eng.slug} must load /games/engine/mastery-loop.js`);
  if (eng.requireAr) {
    assert.match(html, /src=["']\/games\/kampai-hands\.js["']/, 'ar-motion must load /games/kampai-hands.js');
    assert.match(html, /src=["']\/games\/kampai-ar\.js["']/, 'ar-motion must load /games/kampai-ar.js');
    assert.match(gameJs, /KampaiHands\s*\.\s*create\s*\(/, 'ar-motion must wire KampaiHands.create');
    assert.match(gameJs, /KampaiAR\s*\.\s*create\s*\(/, 'ar-motion must wire KampaiAR.create');
    assert.match(gameJs, /hands\.stop\(\)/, 'ar-motion must call hands.stop()');
    assert.match(gameJs, /hands\s*=\s*null/, 'ar-motion must set hands = null after hands.stop() per AR-GAME.md §4.12');
  }
  assert.doesNotMatch(
    html,
    /(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|cdn\.tailwindcss\.com|fonts\.googleapis\.com|https?:\/\/)/i,
    `${eng.slug}/index.html must have zero external CDN URLs`,
  );
  assert.doesNotMatch(css, /https?:\/\//i, `${eng.slug}/style.css must have zero external URLs`);

  // Quality Contract v2 hooks
  assert.match(html, /id=["']kampai-result["']/, `${eng.slug} must include #kampai-result`);
  assert.equal((html.match(/data-kampai-action=["']start["']/g) || []).length, 1, `${eng.slug} must have 1 start hook`);
  assert.equal((html.match(/data-kampai-action=["']restart["']/g) || []).length, 1, `${eng.slug} must have 1 restart hook`);
  assert.equal((html.match(/data-kampai-action=["']finish-test["']/g) || []).length, 1, `${eng.slug} must have 1 finish-test hook`);
  assert.match(html, /prefers-reduced-motion\s*:\s*reduce/, `${eng.slug}/index.html must include prefers-reduced-motion`);
  assert.match(html, /:focus-visible/, `${eng.slug}/index.html must include :focus-visible`);
  assert.match(css, /prefers-reduced-motion\s*:\s*reduce/, `${eng.slug}/style.css must include prefers-reduced-motion`);
  assert.match(css, /:focus-visible/, `${eng.slug}/style.css must include :focus-visible`);

  // Plain script IIFE, zero innerHTML, zero dialogs, zero reload
  for (const [label, src] of [['config.js', cfgJs], ['data.js', dataJs], ['game.js', gameJs]]) {
    assert.doesNotMatch(src, /^\s*(import|export)\b/m, `${eng.slug}/${label} must not use ES import/export`);
    assert.doesNotMatch(src, /\b(?:alert|confirm|prompt)\s*\(/, `${eng.slug}/${label} must not call alert/confirm/prompt`);
    assert.doesNotMatch(src, /(?:location\s*\.\s*reload|\blocation\s*=)/, `${eng.slug}/${label} must not reload iframe`);
    assert.doesNotMatch(src, /\.innerHTML\s*=/, `${eng.slug}/${label} must use textContent/DOM nodes instead of innerHTML`);
  }
  assert.match(gameJs, /KampaiVersus\s*\.\s*create/, `${eng.slug}/game.js must wire KampaiVersus.create`);
  assert.match(gameJs, /createMasteryLoop/, `${eng.slug}/game.js must wire createMasteryLoop`);
  assert.match(gameJs, /KAMPAI\s*\.\s*beginRound\s*\(/, `${eng.slug}/game.js must call KAMPAI.beginRound()`);
  assert.match(gameJs, /KAMPAI\s*\.\s*submitScore\s*\(/, `${eng.slug}/game.js must call KAMPAI.submitScore()`);
}

// 1b. Verify BGM_PRESET keys straight against kampai-sdk.js BGM_PRESETS
{
  const sdkSrc = read('public/games/kampai-sdk.js');
  const presetsBlock = sdkSrc.match(/var\s+BGM_PRESETS\s*=\s*\{([\s\S]*?)\n\s*\};/);
  assert.ok(presetsBlock, 'could not locate BGM_PRESETS in kampai-sdk.js');
  const validPresets = new Set(
    [...presetsBlock[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)].map((m) => m[1]),
  );
  for (const eng of ENGINES) {
    const cfgDom = new JSDOM('<!doctype html><html></html>', { runScripts: 'dangerously' });
    cfgDom.window.eval(read(`public/games/engine/${eng.slug}/config.js`));
    const preset = cfgDom.window.GAME_CONFIG.BGM_PRESET;
    assert.ok(validPresets.has(preset), `${eng.slug}/config.js BGM_PRESET='${preset}' is invalid`);
    cfgDom.window.close();
  }
}

// 2. Migration 624 contract check (unpublished blueprints + game_docs v2.0.0)
{
  const migPath = resolve(ROOT, 'supabase/migrations/624_seed_puzzle_board_ar_motion.sql');
  assert.ok(existsSync(migPath), 'missing supabase/migrations/624_seed_puzzle_board_ar_motion.sql');
  const sql = read('supabase/migrations/624_seed_puzzle_board_ar_motion.sql');
  assert.match(sql, /puzzle-board/, 'migration 624 must seed puzzle-board');
  assert.match(sql, /ar-motion/, 'migration 624 must seed ar-motion');
  assert.match(sql, /\/games\/engine\/puzzle-board\/index\.html/, 'migration 624 must link puzzle-board index.html');
  assert.match(sql, /\/games\/engine\/ar-motion\/index\.html/, 'migration 624 must link ar-motion index.html');
  assert.match(sql, /\/games\/engine\/puzzle-board\/cover\.svg/, 'migration 624 must link puzzle-board cover.svg');
  assert.match(sql, /\/games\/engine\/ar-motion\/cover\.svg/, 'migration 624 must link ar-motion cover.svg');
  assert.match(sql, /is_published\s*=\s*false/i, 'migration 624 must keep engines unpublished');
  assert.doesNotMatch(sql, /is_published\s*=\s*true/i, 'migration 624 must NOT publish blueprint engines');
  assert.match(sql, /INSERT\s+INTO\s+public\.game_docs/i, 'migration 624 must upsert public.game_docs');
  assert.match(sql, /v2\.0\.0/, 'migration 624 must set game_docs version v2.0.0');
}

const openDoms = [];
try {
  // 3. PuzzleBoard runtime tests
  {
    const ctx = createEngineDom('puzzle-board');
    openDoms.push(ctx.dom);
    const { win } = ctx;
    assert.ok(win.KampaiEngines?.PuzzleBoard?.mount, 'missing KampaiEngines.PuzzleBoard.mount');

    // 3a. Deterministic seeded tile ordering across two identical-seed mounts
    const apiSeedA = win.KampaiEngines.PuzzleBoard.mount({ SLUG: 'puzzle-board', seed: 4242 }, createPuzzleData());
    apiSeedA.start();
    const orderA = apiSeedA.getState().tiles.map((t) => t.label);
    const idA = apiSeedA.getState().currentItem.id;
    apiSeedA.destroy();

    const apiSeedB = win.KampaiEngines.PuzzleBoard.mount({ SLUG: 'puzzle-board', seed: 4242 }, createPuzzleData());
    apiSeedB.start();
    const orderB = apiSeedB.getState().tiles.map((t) => t.label);
    const idB = apiSeedB.getState().currentItem.id;
    assert.equal(idA, idB, 'identical config.seed must pick identical first puzzle');
    assert.deepEqual(Array.from(orderA), Array.from(orderB), 'identical config.seed must produce identical shuffled tile order');
    apiSeedB.destroy();

    // 3b. Sequence-order + single-step undo + wrong answer explanation + mastery re-queue
    const seqOnly = {
      title: 'Seq Only',
      items: [
        createPuzzleData().items[0],
        createPuzzleData().items[3],
        createPuzzleData().items[4],
      ],
    };
    const beginRoundBefore = ctx.getBeginRoundCalls();
    const apiSeq = win.KampaiEngines.PuzzleBoard.mount({ SLUG: 'puzzle-board', seed: 101 }, seqOnly);
    apiSeq.start();
    assert.ok(ctx.soundCalls.some((c) => c[0] === 'defaultBgm'), 'puzzle-board must call defaultBgm');
    assert.ok(ctx.soundCalls.some((c) => c[0] === 'bgmStart'), 'puzzle-board must call bgmStart on start');
    assert.equal(ctx.getBeginRoundCalls(), beginRoundBefore + 1, 'puzzle-board must call KAMPAI.beginRound on start');

    const firstSeqItem = apiSeq.getState().currentItem;
    const firstSeqId = firstSeqItem.id;
    const t0 = apiSeq.getState().tiles[0];
    const t1 = apiSeq.getState().tiles[1];
    apiSeq.selectTile(t0.id);
    assert.equal(apiSeq.getState().placedIds.length, 1, 'selecting tile must place it in tray');
    apiSeq.selectTile(t1.id);
    assert.equal(apiSeq.getState().placedIds.length, 2, 'selecting second tile must place it in tray');
    const undone = apiSeq.undo();
    assert.equal(undone, true, 'undo() must return true when history exists');
    assert.deepEqual(Array.from(apiSeq.getState().placedIds), [t0.id], 'undo() must restore exact prior tray state');
    apiSeq.undo();
    assert.deepEqual(Array.from(apiSeq.getState().placedIds), [], 'second undo() must empty tray back to start');

    // Trigger wrong sequence submission
    const wrongOrder = firstSeqItem.answer.slice().reverse();
    for (const label of wrongOrder) {
      const tile = apiSeq.getState().tiles.find((t) => t.label === label && !apiSeq.getState().placedIds.includes(t.id));
      apiSeq.selectTile(tile.id);
    }
    const seqWrong = apiSeq.submitPuzzle();
    assert.equal(seqWrong.correct, false, 'reversed sequence must be wrong');
    assert.equal(seqWrong.reQueued, true, 'wrong puzzle answer must re-queue via masteryLoop');
    assert.ok(win.document.getElementById('explainBanner').textContent.includes(firstSeqItem.explain), 'wrong puzzle must show Thai explanation');

    // Drain correctly and confirm the missed item actually reappears
    let seqReappeared = false;
    for (let i = 0; i < 6; i++) {
      const cur = apiSeq.getState().currentItem;
      if (!cur) break;
      if (cur.id === firstSeqId) seqReappeared = true;
      for (const label of cur.answer) {
        const tile = apiSeq.getState().tiles.find((t) => t.label === label && !apiSeq.getState().placedIds.includes(t.id));
        apiSeq.selectTile(tile.id);
      }
      const res = apiSeq.submitPuzzle();
      assert.equal(res.correct, true, `correct sequence for ${cur.id} must pass`);
    }
    assert.equal(seqReappeared, true, `missed puzzle '${firstSeqId}' must actually reappear via masteryLoop re-queue`);
    assert.ok(ctx.submits.length === 1 && Number.isInteger(ctx.submits[0].score), 'solo puzzle finish must submit integer score once');
    assert.ok(ctx.soundCalls.some((c) => c[0] === 'bgmStop'), 'puzzle-board must call bgmStop on finish');
    assert.ok(win.document.getElementById('kampai-result').textContent.length > 0, 'puzzle-board must populate #kampai-result');
    apiSeq.destroy();

    // 3c. Equation-tile precedence + undo
    const eqOnly = { title: 'Eq Only', items: [createPuzzleData().items[1]] };
    const apiEq = win.KampaiEngines.PuzzleBoard.mount({ SLUG: 'puzzle-board', seed: 7 }, eqOnly);
    apiEq.start();
    const pickLabel = (lbl) => {
      const tile = apiEq.getState().tiles.find((t) => t.label === lbl && !apiEq.getState().placedIds.includes(t.id));
      assert.ok(tile, `missing equation tile '${lbl}'`);
      apiEq.selectTile(tile.id);
      return tile;
    };
    pickLabel('2');
    pickLabel('+');
    pickLabel('1');
    apiEq.undo(); // remove '1'
    assert.equal(apiEq.getState().placedIds.length, 2, 'equation undo must revert last token');
    pickLabel('3');
    pickLabel('×');
    pickLabel('4');
    const eqRes = apiEq.submitPuzzle(); // 2 + 3 * 4 = 14 (precedence!)
    assert.equal(eqRes.correct, true, 'equation 2 + 3 × 4 must evaluate to 14');
    apiEq.destroy();

    // 3d. Match-combine + undo selection + undo matched pair (score rollback) + wrong pair re-queue
    const matchOnly = { title: 'Match Only', items: [createPuzzleData().items[2]] };
    const apiMatch = win.KampaiEngines.PuzzleBoard.mount({ SLUG: 'puzzle-board', seed: 9, LIVES: 4 }, matchOnly);
    apiMatch.start();
    const tilesM = apiMatch.getState().tiles;
    const tHalf = tilesM.find((t) => t.label === '1/2');
    const tPoint5 = tilesM.find((t) => t.label === '0.5');
    const tQuarter = tilesM.find((t) => t.label === '1/4');
    const tPoint25 = tilesM.find((t) => t.label === '0.25');

    // Select + undo selection
    apiMatch.selectTile(tHalf.id);
    assert.equal(apiMatch.getState().selectedTileId, tHalf.id);
    apiMatch.undo();
    assert.equal(apiMatch.getState().selectedTileId, null, 'match-combine undo must clear selectedTileId');

    // Wrong pair triggers explanation & re-queue
    apiMatch.selectTile(tHalf.id);
    const wrongPairRes = apiMatch.selectTile(tPoint25.id);
    assert.equal(wrongPairRes.correct, false, 'mismatched pair must return correct: false');
    assert.equal(wrongPairRes.reQueued, true, 'mismatched pair must re-queue item via masteryLoop');
    assert.ok(win.document.getElementById('explainBanner').textContent.includes('0.5'));

    // Correct pair + undo matched pair restores tile & rolls back score
    apiMatch.selectTile(tHalf.id);
    apiMatch.selectTile(tPoint5.id);
    assert.equal(apiMatch.getState().matchedPairIds.includes('p1'), true, 'matched pair p1 must clear');
    const scoreAfterMatch = apiMatch.getState().score;
    assert.ok(scoreAfterMatch > 0, 'matching a pair must add score');
    apiMatch.undo();
    assert.equal(apiMatch.getState().matchedPairIds.includes('p1'), false, 'undo must restore cleared pair p1');
    assert.equal(apiMatch.getState().score, 0, 'undoing matched pair must roll back score delta');

    // Re-match both pairs to complete
    apiMatch.selectTile(tHalf.id);
    apiMatch.selectTile(tPoint5.id);
    apiMatch.selectTile(tQuarter.id);
    apiMatch.selectTile(tPoint25.id);
    assert.equal(apiMatch.getState().currentItem.id, 'match-1', 're-queued match item should appear again');
    apiMatch.destroy();

    // 3e. KampaiVersus double-submission guard (early finish + local timer expiry onEnd) + death explanation
    const apiVs = win.KampaiEngines.PuzzleBoard.mount({ SLUG: 'puzzle-board', seed: 55, LIVES: 1 }, createPuzzleData());
    ctx.vsState.mode = 'online';
    ctx.vsState.inRound = true;
    ctx.vsState.hooks.onPlay({ rng: mulberry32(42), mode: 'online', player: null });
    const submitsBeforeVs = ctx.submits.length;
    const finishesBeforeVs = ctx.vsState.finishCalls;
    apiVs.finish(false);
    assert.equal(ctx.vsState.finishCalls, finishesBeforeVs + 1, 'puzzle-board must call vs.finish on active versus finish');
    assert.equal(ctx.submits.length, submitsBeforeVs, 'puzzle-board must NOT solo-submit when vs.finish returns true');

    ctx.vsState.mode = 'local';
    ctx.vsState.inRound = true;
    ctx.vsState.hooks.onPlay({ rng: mulberry32(77), mode: 'local', player: 'P1' });
    const submitsBeforeExp = ctx.submits.length;
    const finishesBeforeExp = ctx.vsState.finishCalls;
    ctx.vsState.inRound = false;
    ctx.vsState.hooks.onEnd();
    assert.equal(ctx.submits.length, submitsBeforeExp, 'puzzle-board local timer expiry must NOT call KAMPAI.submitScore');
    assert.equal(ctx.vsState.finishCalls, finishesBeforeExp, 'puzzle-board onEnd must NOT call vs.finish again');
    assert.ok(win.document.getElementById('endModal').classList.contains('off'), 'solo endModal must stay hidden on versus expiry');

    // Final loss preserves explanation in #kampai-result
    ctx.vsState.mode = null;
    ctx.vsState.inRound = false;
    apiVs.start(mulberry32(1));
    const lossItem = apiVs.getState().currentItem;
    if (lossItem.puzzleType === 'sequence-order') {
      const rev = lossItem.answer.slice().reverse();
      for (const label of rev) {
        const tile = apiVs.getState().tiles.find((t) => t.label === label && !apiVs.getState().placedIds.includes(t.id));
        apiVs.selectTile(tile.id);
      }
      apiVs.submitPuzzle();
    } else if (lossItem.puzzleType === 'equation-tile') {
      apiVs.selectTile(apiVs.getState().tiles[0].id);
      apiVs.submitPuzzle();
    } else {
      const p0 = apiVs.getState().tiles.find((t) => t.side === 'left');
      const wrongR = apiVs.getState().tiles.find((t) => t.side === 'right' && t.pairId !== p0.pairId);
      apiVs.selectTile(p0.id);
      apiVs.selectTile(wrongR.id);
    }
    assert.ok(
      win.document.getElementById('kampai-result').textContent.includes(lossItem.explain),
      'puzzle-board final wrong-answer loss must preserve Thai explanation in #kampai-result',
    );
    const bgmStopsBeforeDestroy = ctx.soundCalls.filter((c) => c[0] === 'bgmStop').length;
    apiVs.destroy();
    assert.equal(ctx.soundCalls.filter((c) => c[0] === 'bgmStop').length, bgmStopsBeforeDestroy + 1, 'puzzle-board must call bgmStop on destroy');
    // 3f. Fix Round 1: Enter on focused button must NOT prematurely submit; tileBank updates in place preserving DOM identity & matchCascade
    {
      const apiFix = win.KampaiEngines.PuzzleBoard.mount({ SLUG: 'puzzle-board', seed: 12, LIVES: 3 }, createPuzzleData());
      apiFix.start();
      const firstItem = apiFix.getState().currentItem;
      if (firstItem.puzzleType === 'match-combine') {
        apiFix.setPuzzleTypeFilter('sequence-order');
        apiFix.start();
      }
      const bankBtnsBefore = Array.from(win.document.querySelectorAll('#tileBank button.tile-btn'));
      assert.ok(bankBtnsBefore.length >= 2);
      const firstBtnNode = bankBtnsBefore[0];
      firstBtnNode.click();
      const bankBtnsAfter = Array.from(win.document.querySelectorAll('#tileBank button.tile-btn'));
      assert.equal(bankBtnsAfter[0], firstBtnNode, 'clicking .tile-btn must update DOM node in place without recreating #tileBank');
      assert.equal(firstBtnNode.classList.contains('placed'), true, 'in-place update must mark clicked tile as placed');
      assert.equal(firstBtnNode.classList.contains('fresh-in'), false, 'intra-puzzle update must clear fresh-in so tilePopIn does not replay');

      // Pressing Enter while focused on a .tile-btn must NOT trigger global submitPuzzle
      const livesBeforeEnter = apiFix.getState().lives;
      const itemIdBeforeEnter = apiFix.getState().currentItem.id;
      const enterOnBtn = new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      firstBtnNode.dispatchEvent(enterOnBtn);
      assert.equal(apiFix.getState().lives, livesBeforeEnter, 'Enter on focused .tile-btn must NOT submit incomplete puzzle');
      assert.equal(apiFix.getState().currentItem.id, itemIdBeforeEnter, 'Enter on focused .tile-btn must stay on current puzzle');
      assert.equal(apiFix.getState().placedIds.length, 1, 'Enter on focused .tile-btn must preserve placed tray');

      // Match-combine just-matched class applies only to newly matched pair, not previously matched pair
      apiFix.setPuzzleTypeFilter('match-combine');
      apiFix.start(mulberry32(3));
      const mItem = apiFix.getState().currentItem;
      assert.ok(mItem.pairs.length >= 2);
      const pairA = mItem.pairs[0];
      const pairB = mItem.pairs[1];
      const findBtn = (lbl) => Array.from(win.document.querySelectorAll('#tileBank button.tile-btn')).find((b) => b.textContent === lbl);
      const aL = findBtn(pairA.left);
      const aR = findBtn(pairA.right);
      const bL = findBtn(pairB.left);
      const bR = findBtn(pairB.right);
      aL.click();
      aR.click();
      assert.equal(aL.classList.contains('matched'), true);
      assert.equal(aL.classList.contains('just-matched'), true, 'newly matched pair A must receive just-matched');
      // Next interaction updates DOM in place and removes just-matched from pair A
      bL.click();
      assert.equal(findBtn(pairA.left), aL, 'match-combine must keep same DOM node in place');
      assert.equal(aL.classList.contains('just-matched'), false, 'previously matched pair A must not replay matchCascade');
      bR.click();
      apiFix.destroy();
    }
  }

  // 4. ArMotion runtime tests — hands mode (no camera, clean stop + null), zone mode, mastery drain, versus guard
  {
    const ctxHands = createEngineDom('ar-motion', {
      withMediaDevices: false,
      mockHandsLib: true,
      mockArTracker: true,
    });
    openDoms.push(ctxHands.dom);
    const { win } = ctxHands;
    assert.ok(win.KampaiEngines?.ArMotion?.mount, 'missing KampaiEngines.ArMotion.mount');

    const api = win.KampaiEngines.ArMotion.mount(
      { SLUG: 'ar-motion', AR_MODE: 'hands', seed: 303 },
      createArData(),
    );
    api.start();
    assert.equal(ctxHands.handsLog.creates, 1, 'ar-motion hands mode must call KampaiHands.create');
    assert.ok(win.document.getElementById('cameraStatus').textContent.includes('โหมดแตะหน้าจอ'), 'ar-motion without camera must show friendly tap fallback badge');
    assert.ok(ctxHands.soundCalls.some((c) => c[0] === 'defaultBgm'), 'ar-motion must call defaultBgm');
    assert.ok(ctxHands.soundCalls.some((c) => c[0] === 'bgmStart'), 'ar-motion must call bgmStart on start');

    // Wrong answer via tap button triggers explanation & mastery re-queue
    const st0 = api.getState();
    const firstId = st0.currentItem.id;
    const firstExplain = st0.currentItem.explain;
    const wrongOpt = st0.currentItem.options.find((o) => o !== st0.currentItem.answer);
    const wrongRes = api.selectTarget(wrongOpt);
    assert.equal(wrongRes.correct, false);
    assert.equal(wrongRes.reQueued, true, 'ar-motion wrong answer must re-queue via masteryLoop');
    assert.ok(win.document.getElementById('explainBanner').textContent.includes(firstExplain), 'ar-motion must show Thai explanation banner');

    // Drain correctly to verify real re-queue + Fever at streak >= 4
    let hitFever = false;
    let reappeared = false;
    for (let i = 0; i < 6; i++) {
      const cur = api.getState().currentItem;
      if (!cur) break;
      if (cur.id === firstId) reappeared = true;
      const btns = [...win.document.querySelectorAll('#targetsGrid button.target-btn')];
      const rightBtn = btns.find((b) => b.dataset.value === cur.answer);
      assert.ok(rightBtn, `ar-motion tap button must exist for answer '${cur.answer}'`);
      rightBtn.click();
      if (api.getState().fever) hitFever = true;
    }
    assert.equal(reappeared, true, `ar-motion missed item '${firstId}' must actually reappear via masteryLoop re-queue`);
    assert.equal(hitFever, true, 'ar-motion must reach Fever at streak >= 4');
    assert.ok(ctxHands.soundCalls.some((c) => c[0] === 'streak' && c[1] >= 2), 'ar-motion must call KAMPAI.sound.streak');
    assert.ok(ctxHands.juiceCalls.length >= 4, 'ar-motion must trigger KampaiJuice.feedback');

    // Clean stop + hands = null on finish
    api.finish();
    assert.ok(ctxHands.handsLog.stops >= 1, 'ar-motion must call hands.stop() on finish');
    assert.equal(api.getDebugRefs().hands, null, 'ar-motion must set hands = null after stop on finish');
    assert.equal(ctxHands.submits.length, 1, 'ar-motion solo finish must submit score once');
    assert.ok(Number.isInteger(ctxHands.submits[0].score), 'ar-motion submitted score must be an integer');

    // Restart recreates hands cleanly and nulls on destroy
    api.restart();
    assert.equal(ctxHands.handsLog.creates, 2, 'ar-motion restart must create a fresh hands controller');
    assert.notEqual(api.getDebugRefs().hands, null, 'ar-motion hands should be live after restart');
    api.finish();
    assert.equal(api.getDebugRefs().hands, null, 'ar-motion must null hands after second finish');

    // KampaiVersus double-submission guard (early finish + timer expiry onEnd)
    ctxHands.vsState.mode = 'online';
    ctxHands.vsState.inRound = true;
    ctxHands.vsState.hooks.onPlay({ rng: mulberry32(42), mode: 'online', player: null });
    const submitsBeforeVs = ctxHands.submits.length;
    const finishesBeforeVs = ctxHands.vsState.finishCalls;
    api.finish(false);
    assert.equal(ctxHands.vsState.finishCalls, finishesBeforeVs + 1, 'ar-motion must defer active versus finish to vs.finish()');
    assert.equal(ctxHands.submits.length, submitsBeforeVs, 'ar-motion must NOT solo-submit when vs.finish() returns true');

    ctxHands.vsState.mode = 'local';
    ctxHands.vsState.inRound = true;
    ctxHands.vsState.hooks.onPlay({ rng: mulberry32(77), mode: 'local', player: 'P1' });
    const submitsBeforeExp = ctxHands.submits.length;
    const finishesBeforeExp = ctxHands.vsState.finishCalls;
    ctxHands.vsState.inRound = false;
    ctxHands.vsState.hooks.onEnd();
    assert.equal(ctxHands.submits.length, submitsBeforeExp, 'ar-motion local timer expiry must NOT call KAMPAI.submitScore');
    assert.equal(ctxHands.vsState.finishCalls, finishesBeforeExp, 'ar-motion onEnd must NOT call vs.finish again');
    assert.ok(win.document.getElementById('endModal').classList.contains('off'), 'ar-motion solo endModal must stay hidden on versus expiry');

    // Switch to zone mode and verify KampaiAR.create({ detector: 'framediff' }) + clean stop
    api.setArMode('zone');
    api.start(mulberry32(55));
    assert.equal(ctxHands.arLog.creates, 1, 'ar-motion zone mode must call KampaiAR.create');
    assert.equal(ctxHands.arLog.detectors[0], 'framediff', 'ar-motion zone mode must use local framediff detector (zero CDN)');
    const zCur = api.getState().currentItem;
    const zBtns = [...win.document.querySelectorAll('#targetsGrid button.target-btn')];
    const zRight = zBtns.find((b) => b.dataset.value === zCur.answer);
    assert.ok(zRight, 'zone tap button must exist');
    zRight.click();
    assert.ok(api.getState().correct >= 1, 'tapping zone button must score via KampaiAR tap fallback');

    const bgmStopsBeforeDestroy = ctxHands.soundCalls.filter((c) => c[0] === 'bgmStop').length;
    api.destroy();
    assert.ok(ctxHands.arLog.stops >= 1, 'ar-motion destroy must stop arZone');
    assert.equal(api.getDebugRefs().arZone, null, 'ar-motion destroy must null arZone');
    assert.equal(api.getDebugRefs().hands, null, 'ar-motion destroy must keep hands null');
    assert.equal(ctxHands.soundCalls.filter((c) => c[0] === 'bgmStop').length, bgmStopsBeforeDestroy + 1, 'ar-motion must call bgmStop on destroy');
  }

  // 4b. ArMotion rejected getUserMedia falls back cleanly with zero thrown errors
  {
    const ctxDeny = createEngineDom('ar-motion', {
      withMediaDevices: true,
      rejectCamera: true,
      mockHandsLib: false,
      mockArTracker: false,
    });
    openDoms.push(ctxDeny.dom);
    const { win } = ctxDeny;
    const apiDeny = win.KampaiEngines.ArMotion.mount({ SLUG: 'ar-motion', AR_MODE: 'zone', LIVES: 1 }, createArData());
    apiDeny.start();
    await apiDeny.enableCamera();
    assert.ok(win.document.getElementById('cameraStatus').textContent.includes('โหมดแตะหน้าจอ'), 'rejected camera must fall back to tap mode badge');
    const lossItem = apiDeny.getState().currentItem;
    const wrongOpt = lossItem.options.find((o) => o !== lossItem.answer);
    apiDeny.selectTarget(wrongOpt);
    assert.ok(
      win.document.getElementById('kampai-result').textContent.includes(lossItem.explain),
      'ar-motion final wrong-answer loss must preserve Thai explanation in #kampai-result',
    );
    apiDeny.destroy();
  }

  // 4c. Fix Round 1: pending enableCamera() race guard (hands & zone) + accurate 'no-hands-lib' badge + zone count change recreation
  {
    const ctxRace = createEngineDom('ar-motion', {
      withMediaDevices: true,
      mockHandsLib: true,
      mockArTracker: true,
    });
    openDoms.push(ctxRace.dom);
    const { win } = ctxRace;

    let resolveHandsStart;
    let resolveZoneStart;
    const origHandsCreate = win.KampaiHands.create;
    win.KampaiHands.create = (opts) => {
      const inst = origHandsCreate(opts);
      inst.start = () => {
        ctxRace.handsLog.starts += 1;
        return new Promise((res) => {
          resolveHandsStart = () => {
            inst.mode = 'camera';
            res(true);
          };
        });
      };
      return inst;
    };
    const origArCreate = win.KampaiAR.create;
    win.KampaiAR.create = (opts) => {
      const inst = origArCreate(opts);
      inst.start = () => {
        ctxRace.arLog.starts += 1;
        return new Promise((res) => {
          resolveZoneStart = () => {
            inst.mode = 'camera';
            res(true);
          };
        });
      };
      return inst;
    };

    // Pending hands.start() cancelled by finish()
    const apiRace = win.KampaiEngines.ArMotion.mount({ SLUG: 'ar-motion', AR_MODE: 'hands', seed: 11 }, createArData());
    apiRace.start();
    const handsCamPromise = apiRace.enableCamera();
    const reqHandsInst = apiRace.getDebugRefs().hands;
    assert.ok(reqHandsInst, 'expected live hands instance while start() pending');
    apiRace.finish();
    const stopsAfterFinish = ctxRace.handsLog.stops;
    resolveHandsStart();
    const handsResult = await handsCamPromise;
    assert.equal(handsResult, false, 'stale hands.start() resolution must return false');
    assert.ok(ctxRace.handsLog.stops > stopsAfterFinish, 'stale hands.start() resolution must call reqHands.stop()');
    assert.equal(apiRace.getDebugRefs().hands, null, 'stale hands.start() must leave hands null');
    assert.equal(win.document.getElementById('cameraStatus').classList.contains('cam-on'), false, 'stale hands.start() must NOT mark badge cam-on');

    // Pending arZone.start() cancelled by destroy() + mixed 3/4 option zone recreation
    const mixedData = {
      title: 'Mixed Zones',
      items: [
        { id: 'm1', prompt: 'Q3', options: ['a', 'b', 'c'], answer: 'a', difficulty: 1, explain: 'e1' },
        { id: 'm2', prompt: 'Q4', options: ['a', 'b', 'c', 'd'], answer: 'b', difficulty: 2, explain: 'e2' },
      ],
    };
    const apiZ = win.KampaiEngines.ArMotion.mount({ SLUG: 'ar-motion', AR_MODE: 'zone', seed: 12 }, mixedData);
    apiZ.start();
    assert.equal(ctxRace.arLog.creates, 1);
    apiZ.selectTarget(apiZ.getState().currentItem.answer);
    assert.equal(ctxRace.arLog.creates, 2, 'zone mode must recreate KampaiAR when item option count changes from 3 to 4');
    const zoneCamPromise = apiZ.enableCamera();
    const stopsBeforeDestroy = ctxRace.arLog.stops;
    apiZ.destroy();
    const stopsAfterDestroy = ctxRace.arLog.stops;
    resolveZoneStart();
    const zoneResult = await zoneCamPromise;
    assert.equal(zoneResult, false, 'stale arZone.start() resolution must return false');
    assert.ok(stopsAfterDestroy >= stopsBeforeDestroy + 1, 'destroy must stop arZone');
    assert.ok(ctxRace.arLog.stops > stopsAfterDestroy, 'stale arZone.start() resolution must call reqZone.stop()');
    assert.equal(win.document.getElementById('cameraStatus').classList.contains('cam-on'), false, 'stale arZone.start() must NOT mark badge cam-on');

    // Real KampaiHands without MediaPipe globals preserves accurate 'no-hands-lib' message (not 'ไม่พบกล้อง')
    const ctxNoLib = createEngineDom('ar-motion', {
      withMediaDevices: true,
      mockHandsLib: false,
      mockArTracker: false,
    });
    openDoms.push(ctxNoLib.dom);
    const apiNoLib = ctxNoLib.win.KampaiEngines.ArMotion.mount({ SLUG: 'ar-motion', AR_MODE: 'hands', seed: 13 }, createArData());
    apiNoLib.start();
    const okNoLib = await apiNoLib.enableCamera();
    const badgeText = ctxNoLib.win.document.getElementById('cameraStatus').textContent;
    assert.equal(okNoLib, false);
    assert.ok(badgeText.includes('ไม่พบไลบรารีมือ AR'), `expected 'ไม่พบไลบรารีมือ AR' badge, got '${badgeText}'`);
    assert.ok(!badgeText.includes('ไม่พบกล้อง'), `no-hands-lib badge must NOT claim 'ไม่พบกล้อง', got '${badgeText}'`);
    assert.equal(apiNoLib.getDebugRefs().hands, null, 'failed hands.start() must clean up hands = null');
    apiNoLib.destroy();
  }
} finally {
  openDoms.forEach((d) => { try { d.window.close(); } catch {} });
}

console.log('✅ kampai-puzzle-ar-engines tests passed');
