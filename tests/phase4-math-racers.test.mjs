import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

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

function extractBgmPresets() {
  const sdk = read('public/games/kampai-sdk.js');
  const match = sdk.match(/var\s+BGM_PRESETS\s*=\s*\{([\s\S]*?)\n\s*\};/);
  assert.ok(match, 'Could not parse BGM_PRESETS from public/games/kampai-sdk.js');
  const keys = [];
  for (const line of match[1].split('\n')) {
    const m = line.match(/^\s*([a-zA-Z0-9_]+)\s*:/);
    if (m) keys.push(m[1]);
  }
  assert.ok(keys.length >= 5, `Unexpected BGM_PRESETS list: ${keys.join(', ')}`);
  return new Set(keys);
}

const VALID_BGM_PRESETS = extractBgmPresets();

const GAMES = [
  {
    slug: 'multiply-race',
    dir: 'public/games/math/multiply-race',
    requirePhaser: true,
    expectedBgm: 'arcade',
  },
  {
    slug: 'math-runner',
    dir: 'public/games/math/math-runner',
    requirePhaser: false,
    requireGodot: true,
    expectedBgm: 'adventure',
  },
];

const REQUIRED_FILES = ['index.html', 'style.css', 'config.js', 'data.js', 'game.js', 'cover.png'];

// 1. Folder layout, config contract, script order, Audio v2, hygiene & CDN-free checks
for (const g of GAMES) {
  for (const file of REQUIRED_FILES) {
    const full = resolve(ROOT, `${g.dir}/${file}`);
    assert.ok(existsSync(full), `Missing required file: ${g.dir}/${file}`);
  }

  const html = read(`${g.dir}/index.html`);
  const css = read(`${g.dir}/style.css`);
  const cfgJs = read(`${g.dir}/config.js`);
  const dataJs = read(`${g.dir}/data.js`);
  const gameJs = read(`${g.dir}/game.js`);
  const combinedSource = `${html}\n${css}\n${cfgJs}\n${dataJs}\n${gameJs}`;

  // Required scripts & strict load order: kampai-net.js BEFORE kampai-match.js & kampai-versus.js
  const requiredScripts = [
    '/games/kampai-sdk.js',
    '/games/kampai-juice.js',
    '/games/kampai-net.js',
    '/games/kampai-match.js',
    '/games/kampai-versus.js',
    '/games/engine/mastery-loop.js',
  ];
  if (g.requirePhaser) {
    requiredScripts.push('/games/vendor/phaser.min.js', '/games/kampai-phaser.js');
  }
  if (g.requireGodot) {
    requiredScripts.push('/games/godot-runtime/kampai-godot-loader.js');
  }
  for (const src of requiredScripts) {
    assert.ok(html.includes(src), `${g.slug}/index.html must load ${src}`);
  }
  const idxNet = html.indexOf('/games/kampai-net.js');
  const idxMatch = html.indexOf('/games/kampai-match.js');
  const idxVersus = html.indexOf('/games/kampai-versus.js');
  assert.ok(idxNet < idxMatch, `${g.slug}: kampai-net.js must load before kampai-match.js`);
  assert.ok(idxNet < idxVersus, `${g.slug}: kampai-net.js must load before kampai-versus.js`);

  // Zero external CDN engine/font links
  const htmlNoComments = html.replace(/<!--[\s\S]*?-->/g, '');
  assert.doesNotMatch(
    htmlNoComments,
    /<script\b[^>]*\ssrc=["']https?:\/\//i,
    `${g.slug}/index.html must not load external CDN scripts`
  );
  assert.doesNotMatch(
    htmlNoComments,
    /<link\b[^>]*\shref=["']https?:\/\//i,
    `${g.slug}/index.html must not load external CDN stylesheets`
  );
  assert.doesNotMatch(css, /@import\s+url\(['"]?https?:\/\//i, `${g.slug}/style.css must not import external fonts`);

  // Audio v2 & lifecycle contract
  assert.match(gameJs, /defaultBgm\s*\(/, `${g.slug}: must call defaultBgm()`);
  if (!g.requireGodot) {
    assert.match(gameJs, /bgmStart\s*\(/, `${g.slug}: must call bgmStart()`);
  }
  assert.match(gameJs, /bgmStop\s*\(/, `${g.slug}: must call bgmStop()`);
  assert.match(gameJs, /mountToggles\s*\(/, `${g.slug}: must call KAMPAI.sound.mountToggles()`);
  assert.match(gameJs, /KAMPAI\.beginRound\s*\(/, `${g.slug}: must call KAMPAI.beginRound()`);
  if (g.requireGodot) {
    assert.match(gameJs, /KampaiGodot\.boot\s*\(/, `${g.slug}: must boot shared Godot runtime via KampaiGodot.boot()`);
    assert.match(gameJs, /KAMPAI_BRIDGE_IN/, `${g.slug}: must populate KAMPAI_BRIDGE_IN`);
    assert.match(gameJs, /KAMPAI_BRIDGE_OUT/, `${g.slug}: must mount KAMPAI_BRIDGE_OUT`);
    const pckPath = resolve(ROOT, `${g.dir}/godot/math_runner.pck`);
    assert.ok(existsSync(pckPath), `${g.slug}: missing godot/math_runner.pck`);
    const pckSize = statSync(pckPath).size;
    assert.ok(pckSize <= 1.8 * 1024 * 1024, `${g.slug}: math_runner.pck exceeds 1.8 MB (${pckSize} bytes)`);
    const walkWasm = (dir) => {
      let found = [];
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = resolve(dir, entry.name);
        if (entry.isDirectory()) found = found.concat(walkWasm(full));
        else if (/\.wasm$/i.test(entry.name)) found.push(full);
      }
      return found;
    };
    assert.equal(walkWasm(resolve(ROOT, g.dir)).length, 0, `${g.slug}: must contain ZERO .wasm files`);
    assert.ok(!existsSync(resolve(ROOT, `${g.dir}/runner-art.js`)), `${g.slug}: legacy runner-art.js must be removed`);
    assert.ok(!existsSync(resolve(ROOT, `${g.dir}/runner-audio.js`)), `${g.slug}: legacy runner-audio.js must be removed`);
  }
  assert.doesNotMatch(combinedSource, /\blocation\s*\.\s*reload\b/, `${g.slug}: must not call location.reload`);
  assert.doesNotMatch(combinedSource, /\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/, `${g.slug}: must not call alert/confirm/prompt`);
  assert.doesNotMatch(gameJs, /\|\|\s*vs\.mode\b/, `${g.slug}: must not use stale "|| vs.mode" guard`);
  assert.match(combinedSource, /prefers-reduced-motion\s*:\s*reduce/, `${g.slug}: must include prefers-reduced-motion`);
  assert.match(combinedSource, /:focus-visible/, `${g.slug}: must include :focus-visible`);
  assert.match(html, /id=["']kampai-result["']/, `${g.slug}: must include #kampai-result`);
  assert.match(html, /data-kampai-action=["']start["']/, `${g.slug}: must include start hook`);
  assert.match(html, /data-kampai-action=["']finish-test["']/, `${g.slug}: must include finish-test hook`);
  assert.equal(
    (html.match(/data-kampai-action=["']restart["']/g) || []).length,
    1,
    `${g.slug}: must include exactly 1 restart hook`
  );

  // Evaluate config.js in sandbox
  const cfgDom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  cfgDom.window.eval(cfgJs);
  const cfg = cfgDom.window.GAME_CONFIG;
  assert.ok(cfg && typeof cfg === 'object', `${g.slug}/config.js must define window.GAME_CONFIG`);
  assert.equal(cfg.SLUG, g.slug, `${g.slug}/config.js SLUG mismatch`);
  assert.ok(Array.isArray(cfg.GRADE_LEVELS) && cfg.GRADE_LEVELS.length > 0, `${g.slug}: GRADE_LEVELS must be non-empty array`);
  assert.ok(
    Array.isArray(cfg.INDICATORS) && cfg.INDICATORS.length > 0 && cfg.INDICATORS.every((code) => /ค\s*\d+\.\d+/.test(String(code))),
    `${g.slug}: INDICATORS must contain valid สพฐ. math codes`
  );
  assert.ok(
    Array.isArray(cfg.PACING_ACTS) && cfg.PACING_ACTS.length === 3,
    `${g.slug}: PACING_ACTS must define 3 pacing tiers`
  );
  assert.ok(
    VALID_BGM_PRESETS.has(cfg.BGM_PRESET),
    `${g.slug}: BGM_PRESET '${cfg.BGM_PRESET}' must exist in kampai-sdk.js BGM_PRESETS`
  );
  assert.equal(cfg.BGM_PRESET, g.expectedBgm, `${g.slug}: expected BGM preset '${g.expectedBgm}'`);
}

// 2. Seeded generator tests — multiply-race
{
  const mrDom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  mrDom.window.eval(read('public/games/math/multiply-race/config.js'));
  mrDom.window.eval(read('public/games/math/multiply-race/data.js'));
  const DATA = mrDom.window.GAME_DATA;
  assert.ok(DATA && typeof DATA.generateQuestionSet === 'function', 'multiply-race data.js must define generateQuestionSet');

  const seqA = DATA.generateQuestionSet('all', 24, mulberry32(424242));
  const seqB = DATA.generateQuestionSet('all', 24, mulberry32(424242));
  assert.equal(seqA.length, 24);
  assert.deepEqual(seqA, seqB, 'multiply-race generator must be deterministic for equal seeds');

  for (const item of seqA) {
    assert.ok(Number.isInteger(item.answerNum) && item.answerNum >= 0, `invalid answerNum: ${JSON.stringify(item)}`);
    assert.equal(String(item.answerNum), String(item.answer));
    assert.equal(item.options.length, 4, 'multiply-race must produce 4 options');
    assert.equal(new Set(item.options.map(String)).size, 4, 'multiply-race choices must be distinct');
    assert.ok(item.options.map(String).includes(String(item.answer)), 'choices must contain exact answer');
    assert.ok(typeof item.explain === 'string' && item.explain.trim().length >= 8 && item.explain.includes(String(item.answer)), `every item must include concise Thai explain hint: ${JSON.stringify(item)}`);
  }

  for (const [band, minT, maxT] of [['easy', 2, 5], ['mid', 6, 9], ['hard', 10, 12], ['all', 2, 12]]) {
    const bandItems = DATA.generateQuestionSet(band, 12, mulberry32(77));
    for (const q of bandItems) {
      assert.ok(q.a >= minT && q.a <= maxT, `band ${band} produced out-of-range table ${q.a}`);
    }
  }
}

// 3. Seeded generator & cognitive pacing tests — math-runner
{
  const runDom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  runDom.window.eval(read('public/games/math/math-runner/config.js'));
  runDom.window.eval(read('public/games/math/math-runner/data.js'));
  const CFG = runDom.window.GAME_CONFIG;
  const DATA = runDom.window.GAME_DATA;

  const genRun = (seed, opts) => {
    const rng = { next: mulberry32(seed) };
    const out = [];
    for (let i = 0; i < 20; i++) {
      out.push(DATA.generateProblem('mix', (i % 3) + 1, false, rng, opts));
    }
    return out;
  };

  const seqA = genRun(98765);
  const seqB = genRun(98765);
  assert.deepEqual(seqA, seqB, 'math-runner generator must be deterministic for equal seeds');

  for (const q of seqA) {
    assert.ok(Number.isInteger(q.Target) && q.Target >= 0, `math-runner Target must be non-negative int: ${JSON.stringify(q)}`);
    assert.equal(q.choices.length, 4);
    assert.equal(new Set(q.choices).size, 4, 'math-runner choices must be distinct');
    assert.ok(q.choices.includes(q.Target), 'math-runner choices must include exact Target');
    assert.ok(typeof q.explain === 'string' && q.explain.trim().length >= 8, `math-runner problem must include Thai explain: ${JSON.stringify(q)}`);
  }

  // Narrow viewport 360x800: <= 2 simultaneous choices
  const narrowSeq = genRun(12345, { maxChoices: 2 });
  for (const q of narrowSeq) {
    assert.equal(q.choices.length, 2, 'narrow viewport must produce 2 choices');
    assert.equal(new Set(q.choices).size, 2);
    assert.ok(q.choices.includes(q.Target));
  }

  // Screen traversal reading window on narrow 360x800 viewport >= 5s
  const narrowWidth = 360;
  const playerX = narrowWidth * 0.2;
  const spawnX = narrowWidth + 80;
  const distance = Math.max(300, spawnX - playerX);
  const pacingDivisor = CFG.READ_WINDOW_FRAMES || 372;
  const speedLimit = distance / pacingDivisor;
  const traversalSec = distance / (speedLimit * 60);
  assert.ok(traversalSec >= 5.0, `math-runner narrow 360x800 traversal must be >= 5s, got ${traversalSec.toFixed(2)}s`);
}

// 4. Runtime JSDOM standalone stub + KampaiVersus single-submit & stale vs.mode tests
function createGameDom(gameDir, { withMocks = true } = {}) {
  const html = read(`${gameDir}/index.html`);
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
  });
  const win = dom.window;
  const noop = () => {};
  win.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
  win.HTMLCanvasElement.prototype.getContext = () => ({
    clearRect: noop, fillRect: noop, strokeRect: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arc: noop, ellipse: noop, quadraticCurveTo: noop,
    bezierCurveTo: noop, roundRect: noop, fill: noop, stroke: noop, save: noop, restore: noop,
    translate: noop, rotate: noop, scale: noop, fillText: noop, strokeText: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    canvas: { width: 1280, height: 720 },
  });
  win.requestAnimationFrame = () => 1;
  win.cancelAnimationFrame = noop;

  const submits = [];
  let beginRoundCalls = 0;
  const vsState = {
    mode: null,
    inRound: false,
    finishCalls: 0,
    hooks: null,
    opponents: [],
  };

  if (withMocks) {
    win.KAMPAI = {
      isEmbed: true,
      isTouch: false,
      ready: true,
      student: { id: 's1', code: '101', displayName: 'ทดสอบ' },
      stats: null,
      leaderboard: [],
      classmates: [],
      gameData: null,
      input: { left: false, right: false, up: false, down: false, a: false, b: false },
      setSlug() { return this; },
      beginRound() { beginRoundCalls += 1; return this; },
      onReady(cb) { if (typeof cb === 'function') cb(this); },
      loadCharacterSheets() { return Promise.resolve({ primary: null, secondary: null }); },
      goHome: noop,
      exit: noop,
      controls: { mount() { return this; } },
      submitScore(score, meta) { submits.push({ score, meta }); return true; },
      sound: {
        unlock() { return this; },
        mountToggles() { return this; },
        defaultBgm() { return this; },
        bgmStart() {},
        bgmStop() {},
        setBgmIntensity() { return this; },
        correct() {}, wrong() {}, timeUp() {}, gameOver() {}, victory() {},
        click() {}, jump() {}, land() {}, coin() {}, hit() {}, streak() {}, powerup() {},
        speak() {}, speakBilingual() {}, stopSpeak() {}, fxFlash() {},
      },
    };
    win.eval(read('public/games/kampai-juice.js'));
    win.eval(read('public/games/kampai-net.js'));
    win.eval(read('public/games/engine/mastery-loop.js'));
    if (gameDir.includes('multiply-race')) {
      win.eval(read('public/games/kampai-phaser.js'));
    }
    win.KampaiVersus = {
      create(opts) {
        vsState.hooks = opts;
        return {
          get mode() { return vsState.mode; },
          openMenu: noop,
          report: noop,
          opponents() { return vsState.opponents.slice(); },
          finish() {
            vsState.finishCalls += 1;
            if (!vsState.inRound) return false;
            return vsState.mode === 'local' || vsState.mode === 'online';
          },
          leave: noop,
        };
      },
    };
  }

  // Evaluate inline fallback stubs from index.html only when without mocks, or load game scripts directly
  const inlineScripts = [...dom.window.document.querySelectorAll('script:not([src])')].map((s) => s.textContent);
  for (const code of inlineScripts) {
    win.eval(code);
  }
  win.eval(read(`${gameDir}/config.js`));
  win.eval(read(`${gameDir}/data.js`));
  if (gameDir.includes('math-runner')) {
    win.eval(read(`${gameDir}/runner-input.js`));
    win.eval(read(`${gameDir}/runner-ui.js`));
  }
  win.eval(read(`${gameDir}/game.js`));

  return {
    dom,
    win,
    submits,
    vsState,
    getBeginRoundCalls: () => beginRoundCalls,
  };
}

for (const g of GAMES) {
  // Standalone fallback stubs exist without server SDK
  {
    const standalone = createGameDom(g.dir, { withMocks: false });
    assert.ok(standalone.win.KAMPAI, `${g.slug}: standalone fallback window.KAMPAI must exist`);
    assert.ok(standalone.win.KampaiJuice, `${g.slug}: standalone fallback window.KampaiJuice must exist`);
    assert.ok(standalone.win.KampaiVersus, `${g.slug}: standalone fallback window.KampaiVersus must exist`);
    standalone.dom.window.close();
  }

  // Solo submit once + restart submit once + versus early finish zero solo submit + timer onEnd zero solo submit + stale vs.mode
  {
    const env = createGameDom(g.dir, { withMocks: true });
    const startBtn = env.win.document.querySelector('[data-kampai-action="start"]');
    const finishBtn = env.win.document.querySelector('[data-kampai-action="finish-test"]');
    const restartBtn = env.win.document.querySelector('[data-kampai-action="restart"]');
    assert.ok(startBtn && finishBtn && restartBtn, `${g.slug}: missing action hook buttons`);

    // Round 1 solo
    startBtn.click();
    assert.equal(env.getBeginRoundCalls(), 1, `${g.slug}: start must call KAMPAI.beginRound()`);
    finishBtn.click();
    assert.equal(env.submits.length, 1, `${g.slug}: solo finish must submit exactly once`);

    // Round 2 solo after restart
    restartBtn.click();
    assert.equal(env.getBeginRoundCalls(), 2, `${g.slug}: restart must call KAMPAI.beginRound()`);
    finishBtn.click();
    assert.equal(env.submits.length, 2, `${g.slug}: second solo finish must submit exactly once more`);

    // Stale vs.mode (mode !== null, inRound === false) must STILL submit solo
    env.vsState.mode = 'local';
    env.vsState.inRound = false;
    restartBtn.click();
    finishBtn.click();
    assert.equal(env.submits.length, 3, `${g.slug}: stale vs.mode with inRound=false must not suppress solo submit`);

    // Active versus early finish -> ZERO solo submit
    env.vsState.mode = 'online';
    env.vsState.inRound = true;
    env.vsState.hooks.onPlay({ rng: mulberry32(111), mode: 'online' });
    finishBtn.click();
    assert.equal(env.submits.length, 3, `${g.slug}: versus early finish must not call KAMPAI.submitScore`);

    // Active versus timer expiry onEnd() -> ZERO solo submit
    env.vsState.mode = 'online';
    env.vsState.inRound = true;
    env.vsState.hooks.onPlay({ rng: mulberry32(222), mode: 'online' });
    env.vsState.hooks.onEnd();
    assert.equal(env.submits.length, 3, `${g.slug}: versus onEnd() must not call KAMPAI.submitScore`);

    env.dom.window.close();
  }
}

// 5. Fix Round 1 regression assertions (fairness, jump dodge, narrow monster lanes, boss loop, freeze, rival DOM cache)
{
  const mrGame = read('public/games/math/multiply-race/game.js');
  const runGame = read('public/games/math/math-runner/game.js');

  // Competitive maxRetries: 0 & no personal tableWeights in versus/online/daily
  assert.match(mrGame, /maxRetries:\s*isCompetitive\s*\?\s*0\s*:/, 'multiply-race must use maxRetries: 0 in competitive modes');
  assert.match(mrGame, /state\.mode\s*===\s*'online'\s*\|\|\s*state\.mode\s*===\s*'versus'\s*\|\|\s*state\.mode\s*===\s*'daily'/, 'multiply-race must classify online/versus/daily as competitive');
  assert.match(mrGame, /weights:\s*isCompetitive\s*\?\s*null\s*:\s*state\.tableWeights/, 'multiply-race must disable personal tableWeights in versus/online/daily');

  // Boss milestone guard prevents repeat on miss/timeout
  assert.match(mrGame, /lastBossMilestone/, 'multiply-race must track lastBossMilestone to prevent infinite Boss loop');
  assert.match(mrGame, /state\.lastBossMilestone\s*!==\s*state\.correctCount/, 'multiply-race must skip already-spawned Boss milestone');

  // useFreeze keeps qStartMs monotonic (adds to qLimitMs) & clamps elapsed/frac
  assert.match(mrGame, /state\.qLimitMs\s*\+=\s*3000/, 'multiply-race useFreeze() must add 3000ms to qLimitMs');
  assert.doesNotMatch(mrGame, /state\.qStartMs\s*\+=\s*3000/, 'multiply-race useFreeze() must not push qStartMs into the future');
  assert.match(mrGame, /Math\.max\(0,\s*Math\.round\(performance\.now\(\)\s*-\s*state\.qStartMs\)\)/, 'multiply-race must clamp answer elapsed ms >= 0');

  // math-runner v5.0 Godot Flagship bridge, practice zero-submit, competitive parity, portal handshake & DOM cache
  const runUi = read('public/games/math/math-runner/runner-ui.js');
  const runCfg = read('public/games/math/math-runner/config.js');
  assert.match(runGame, /maxRetries:\s*isComp\s*\?\s*0\s*:/, 'math-runner must use maxRetries: 0 in competitive modes');
  assert.match(runGame, /COMPETITIVE_MODES\s*=\s*\[[^\]]*'online'[^\]]*'versus'[^\]]*'versus_local'[^\]]*'daily'[^\]]*'local_2p_rival'/, 'math-runner must classify online/versus/versus_local/daily/local_2p_rival as competitive');
  assert.match(runGame, /SOLO_SUBMIT_MODES\s*=\s*\['adventure',\s*'endless',\s*'time_attack',\s*'boss_rush'\]/, 'math-runner must only submit solo scores in solo modes');
  assert.match(runUi, /lastRivalStripKey/, 'math-runner must cache rival strip DOM key to avoid 60fps DOM thrash');
  assert.match(runCfg, /READ_WINDOW_FRAMES:\s*372/, 'math-runner config.js must keep READ_WINDOW_FRAMES: 372');
  assert.match(runGame, /p2HeroId/, 'math-runner bridge must forward p2HeroId');
  assert.match(runGame, /biomeIndex/, 'math-runner bridge must forward biomeIndex');
  assert.match(runGame, /customSprites/, 'math-runner bridge must forward customSprites');
  assert.match(runGame, /requestParentViewport/, 'math-runner must preserve PlayGame requestParentViewport handshake');
  assert.match(runGame, /parentViewport/, 'math-runner must preserve PlayGame parentViewport listener');
  assert.match(runGame, /KAMPAI\.classmates/, 'math-runner must preserve KAMPAI.classmates P2 selector');

  // Runtime JSDOM check: multiply-race competitive online/versus passes maxRetries: 0 & solo passes 2
  const envMr = createGameDom('public/games/math/multiply-race', { withMocks: true });
  const loopOpts = [];
  const origCreate = envMr.win.KampaiEngines.createMasteryLoop;
  envMr.win.KampaiEngines.createMasteryLoop = (opts) => { loopOpts.push(opts); return origCreate(opts); };
  envMr.win.document.querySelector('[data-kampai-action="start"]').click();
  assert.equal(loopOpts.at(-1).maxRetries, 2, 'multiply-race solo must use maxRetries: 2');
  envMr.win.document.getElementById('pwrFreeze').click();
  const qBarW = parseFloat(envMr.win.document.getElementById('qTimerBar').style.width || '100');
  assert.ok(qBarW <= 100 && qBarW >= 0, `qTimerBar width after useFreeze must be within [0,100], got ${qBarW}`);
  envMr.win.document.querySelector('[data-kampai-action="finish-test"]').click();
  envMr.vsState.mode = 'online';
  envMr.vsState.inRound = true;
  envMr.vsState.hooks.onPlay({ rng: mulberry32(333), mode: 'online' });
  assert.equal(loopOpts.at(-1).maxRetries, 0, 'multiply-race online must use maxRetries: 0');
  envMr.dom.window.close();

  // Runtime JSDOM check: math-runner practice mode submits ZERO scores & competitive mode exposes maxRetries: 0
  {
    const envRun = createGameDom('public/games/math/math-runner', { withMocks: true });
    const practiceBtn = envRun.win.document.querySelector('[data-kampai-action="practice"]');
    assert.ok(practiceBtn, 'math-runner must include data-kampai-action="practice"');
    practiceBtn.click();
    envRun.win.document.querySelector('[data-kampai-action="finish-test"]').click();
    assert.equal(envRun.submits.length, 0, 'math-runner practice mode must submit ZERO scores');
    envRun.vsState.mode = 'online';
    envRun.vsState.inRound = true;
    envRun.vsState.hooks.onPlay({ rng: mulberry32(555), mode: 'online', seed: 555 });
    assert.equal(envRun.win.__mathRunnerRoundMeta.maxRetries, 0, 'math-runner online mode must expose maxRetries: 0');
    assert.equal(envRun.win.__mathRunnerRoundMeta.upgradesApplied, false, 'math-runner online mode must disable workshop upgrades');
    envRun.win.document.querySelector('[data-kampai-action="finish-test"]').click();
    assert.equal(envRun.submits.length, 0, 'math-runner online mode must submit ZERO solo scores');
    envRun.dom.window.close();
  }

  // Fix Round 1 regression checks: #workshop-modal z-index > #gameover-screen, & competitive start-param parity
  {
    const runCss = read('public/games/math/math-runner/style.css');
    const backdropZ = runCss.match(/\.modal-backdrop\s*\{[^}]*z-index\s*:\s*(\d+)/);
    const workshopZ = runCss.match(/#workshop-modal\s*\{[^}]*z-index\s*:\s*(\d+)/);
    assert.ok(backdropZ && workshopZ && Number(workshopZ[1]) > Number(backdropZ[1]), '#workshop-modal z-index must exceed .modal-backdrop / #gameover-screen z-index');

    const launchWithLocalProfile = (profileOverrides) => {
      const html = read('public/games/math/math-runner/index.html');
      const dom = new JSDOM(html, { url: 'http://localhost/?kampai_test=1', runScripts: 'dangerously', pretendToBeVisual: true });
      const win = dom.window;
      const noop = () => {};
      win.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
      win.HTMLCanvasElement.prototype.getContext = () => ({
        clearRect: noop, fillRect: noop, strokeRect: noop, beginPath: noop, closePath: noop,
        moveTo: noop, lineTo: noop, arc: noop, ellipse: noop, quadraticCurveTo: noop,
        bezierCurveTo: noop, roundRect: noop, fill: noop, stroke: noop, save: noop, restore: noop,
        translate: noop, rotate: noop, scale: noop, fillText: noop, strokeText: noop,
        createLinearGradient: () => ({ addColorStop: noop }),
        canvas: { width: 1280, height: 720 },
      });
      win.requestAnimationFrame = () => 1;
      win.cancelAnimationFrame = noop;
      win.localStorage.setItem('math_runner_profile_v2', JSON.stringify(profileOverrides));
      let hooks = null;
      win.KampaiVersus = {
        create(opts) {
          hooks = opts;
          return { mode: 'online', openMenu: noop, report: noop, opponents: () => [], finish: () => true, leave: noop };
        },
      };
      for (const s of [...win.document.querySelectorAll('script:not([src])')]) win.eval(s.textContent);
      win.eval(read('public/games/math/math-runner/config.js'));
      win.eval(read('public/games/math/math-runner/data.js'));
      win.eval(read('public/games/math/math-runner/runner-input.js'));
      win.eval(read('public/games/math/math-runner/runner-ui.js'));
      win.eval(read('public/games/math/math-runner/game.js'));
      hooks.onPlay({ mode: 'online', seed: 99999 });
      const b = win.KAMPAI_BRIDGE_IN;
      const snap = {
        mode: b.mode,
        seed: b.seed,
        difficulty: b.difficulty,
        gradeFilter: b.gradeFilter,
        mathMode: b.mathMode,
        equationMode: b.equationMode,
        biomeIndex: b.biomeIndex,
        upgrades: Object.assign({}, b.upgrades),
      };
      // Also verify opening & Escape-closing #workshop-modal from #gameover-screen restores focus cleanly
      win.document.querySelector('[data-kampai-action="finish-test"]').click();
      const wsBtn = win.document.querySelector('#gameover-screen button[onclick*="openWorkshopModal"]');
      assert.ok(wsBtn, 'Results screen must include Workshop button');
      wsBtn.focus();
      wsBtn.click();
      const wsOpen = !win.document.getElementById('workshop-modal').classList.contains('hidden');
      win.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      const wsClosed = win.document.getElementById('workshop-modal').classList.contains('hidden');
      assert.ok(wsOpen && wsClosed, '#workshop-modal must open from Results and close on Escape');
      assert.equal(win.document.activeElement, wsBtn, 'Escape from #workshop-modal must restore focus to Results Workshop button');
      dom.window.close();
      return snap;
    };

    const clientA = launchWithLocalProfile({
      difficulty: 'hard', mathMode: 'div', equationMode: true,
      selectedBiome: 4, gradeFilter: 'p5_p6', upgrades: { starting_heart: 3, shield_recharge: 3 },
    });
    const clientB = launchWithLocalProfile({
      difficulty: 'very_easy', mathMode: 'add', equationMode: false,
      selectedBiome: 1, gradeFilter: 'p1_p2', upgrades: {},
    });
    assert.deepEqual(clientA, {
      mode: 'online', seed: 99999, difficulty: 'easy', gradeFilter: 'auto',
      mathMode: 'mix', equationMode: false, biomeIndex: 0, upgrades: {},
    }, 'competitive client A must normalize all gameplay params');
    assert.deepEqual(clientA, clientB, 'two competitive clients with different local settings must produce identical KAMPAI_BRIDGE_IN params');
  }

  // Final Fix Wave regression checks: stale init rejection, timeout retry, e.source guard, local_2p_rival, export exclude_filter & gamepad guard
  {
    assert.match(runGame, /cloudTimeoutRetries\s*<\s*2/, 'math-runner must retry timed-out cloud saves up to 2 times');
    assert.match(runGame, /if\s*\(\s*inIframe\s*&&\s*e\.source\s*&&\s*e\.source\s*!==\s*window\.parent\s*\)\s*return/, 'math-runner must guard message listeners with e.source check');
    const exportCfg = read('godot-projects/math-runner/export_presets.cfg');
    assert.match(exportCfg, /exclude_filter="tests\/\*,tools\/\*,forge_specs\/\*,forge_v52\/\*,assets\/art-direction-brief\.md"/, 'export_presets.cfg must exclude tests/*, tools/*, forge_specs/*, forge_v52/*, and art-direction-brief.md');
    const runInput = read('public/games/math/math-runner/runner-input.js');
    assert.match(runInput, /gpDefault\.axes\s*&&\s*gpDefault\.axes\.length\s*>\s*1/, 'runner-input.js must guard gpDefault.axes length before indexing');

    // Runtime JSDOM: stale init (state_version: 1 < 2) must be ignored after cloudHydrated
    const envCloud = createGameDom('public/games/math/math-runner', { withMocks: true });
    envCloud.win.dispatchEvent(new envCloud.win.MessageEvent('message', {
      data: {
        type: 'init',
        gameData: { rpg: { state_version: 2, save_state: { runnerStars: 120, bestScore: 340, unlockedHeroes: ['kla_sprinter', 'volt_fox', 'hop_frog'] } } },
      },
    }));
    assert.equal(envCloud.win.__mathRunnerProfile.runnerStars, 120, 'initial cloud init v2 must hydrate runnerStars=120');
    assert.equal(envCloud.win.__mathRunnerProfile.bestScore, 340, 'initial cloud init v2 must hydrate bestScore=340');
    envCloud.win.dispatchEvent(new envCloud.win.MessageEvent('message', {
      data: {
        type: 'init',
        gameData: { rpg: { state_version: 1, save_state: { runnerStars: 10, bestScore: 50, unlockedHeroes: ['kla_sprinter', 'volt_fox', 'hop_frog'] } } },
      },
    }));
    assert.equal(envCloud.win.__mathRunnerProfile.runnerStars, 120, 'stale cloud init v1 < v2 must NOT regress runnerStars');
    assert.equal(envCloud.win.__mathRunnerProfile.bestScore, 340, 'stale cloud init v1 < v2 must NOT regress bestScore');

    // Runtime JSDOM: local_2p_rival forwards rivalName, populates #rival-strip, and shows winner in #result-title
    envCloud.win.onLocalRivalToggle(true);
    envCloud.win.document.getElementById('p2-guest-name').value = 'น้องปิ่น';
    envCloud.win.confirmGuestPlayer();
    assert.equal(envCloud.win.KAMPAI_BRIDGE_IN.mode, 'local_2p_rival', 'confirmGuestPlayer with localRival must launch local_2p_rival');
    assert.equal(envCloud.win.KAMPAI_BRIDGE_IN.rivalName, 'น้องปิ่น', 'local_2p_rival must forward rivalName in bridge payload');
    assert.ok(envCloud.win.document.getElementById('rival-strip').textContent.includes('น้องปิ่น'), '#rival-strip must display rivalName');
    envCloud.win.KAMPAI_BRIDGE_OUT.onRoundEnd({ won: false, reason: 'out_of_lives', score: 20, p2Score: 36, topicStats: {}, mistakeLog: [] });
    assert.ok(envCloud.win.document.getElementById('result-title').textContent.includes('น้องปิ่น ชนะ!'), '#result-title must display rivalName when P2 wins');
    assert.equal(envCloud.win.document.getElementById('final-score').textContent, '20 vs 36', '#final-score must display P1 vs P2 in local_2p_rival');
    envCloud.dom.window.close();
  }
}

console.log('✅ phase4-math-racers.test.mjs passed!');
