import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

/**
 * Independent safe recursive-descent arithmetic evaluator (zero eval / new Function).
 * Verifies exactness and rejects divide-by-zero (< 1e-12).
 */
function safeEvalExpr(rawExpr) {
  const expr = String(rawExpr || '')
    .replace(/\s*=\s*24\s*$/, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s+/g, '');
  let pos = 0;

  function peek() {
    return expr[pos] || '';
  }
  function consume() {
    return expr[pos++];
  }
  function parseExpr() {
    let val = parseTerm();
    if (val === null) return null;
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      if (right === null) return null;
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }
  function parseTerm() {
    let val = parseFactor();
    if (val === null) return null;
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parseFactor();
      if (right === null) return null;
      if (op === '/') {
        if (Math.abs(right) < 1e-12) return null;
        val = val / right;
      } else {
        val = val * right;
      }
    }
    return val;
  }
  function parseFactor() {
    if (peek() === '-') {
      consume();
      const inner = parseFactor();
      return inner === null ? null : -inner;
    }
    if (peek() === '+') {
      consume();
      return parseFactor();
    }
    if (peek() === '(') {
      consume();
      const inner = parseExpr();
      if (inner === null || consume() !== ')') return null;
      return inner;
    }
    const start = pos;
    while (/[0-9.]/.test(peek())) consume();
    if (pos === start) return null;
    const num = Number(expr.slice(start, pos));
    return Number.isFinite(num) ? num : null;
  }

  const out = parseExpr();
  if (out === null || pos !== expr.length || !Number.isFinite(out)) return null;
  return out;
}

function extractNumbersMultiset(rawExpr) {
  const cleaned = String(rawExpr || '')
    .replace(/\s*=\s*24\s*$/, '')
    .replace(/−/g, '-');
  return (cleaned.match(/\d+(?:\.\d+)?/g) || []).map(Number).sort((a, b) => a - b);
}

const VALID_BGM_PRESETS = extractBgmPresets();

const GAMES = [
  {
    slug: '24',
    dir: 'public/games/math/24',
    requirePhaser: false,
    expectedBgm: 'playful',
  },
  {
    slug: 'math-jumper',
    dir: 'public/games/math/math-jumper',
    requirePhaser: true,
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
    '/games/shared-classroom-tools.js',
    '/games/shared-worksheet-tools.js',
  ];
  if (g.requirePhaser) {
    requiredScripts.push('/games/vendor/phaser.min.js', '/games/kampai-phaser.js');
  }
  for (const src of requiredScripts) {
    assert.ok(html.includes(src), `${g.slug}/index.html must load ${src}`);
  }
  const idxNet = html.indexOf('/games/kampai-net.js');
  const idxMatch = html.indexOf('/games/kampai-match.js');
  const idxVersus = html.indexOf('/games/kampai-versus.js');
  assert.ok(idxNet < idxMatch, `${g.slug}: kampai-net.js must load before kampai-match.js`);
  assert.ok(idxNet < idxVersus, `${g.slug}: kampai-net.js must load before kampai-versus.js`);

  // Plain <script> IIFEs only — zero ES import/export
  for (const [name, src] of [['config.js', cfgJs], ['data.js', dataJs], ['game.js', gameJs]]) {
    assert.doesNotMatch(src, /^\s*(?:import\s|export\s)/m, `${g.slug}/${name} must be plain IIFE (no ES import/export)`);
  }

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

  // Audio v2, hygiene & accessibility contract
  assert.match(gameJs, /defaultBgm\s*\(/, `${g.slug}: must call defaultBgm()`);
  assert.match(gameJs, /bgmStart\s*\(/, `${g.slug}: must call bgmStart()`);
  assert.match(gameJs, /bgmStop\s*\(/, `${g.slug}: must call bgmStop()`);
  assert.match(gameJs, /setBgmIntensity\s*\(/, `${g.slug}: must call setBgmIntensity()`);
  assert.match(gameJs, /mountToggles\s*\(/, `${g.slug}: must call KAMPAI.sound.mountToggles()`);
  assert.match(gameJs, /KAMPAI\.beginRound\s*\(/, `${g.slug}: must call KAMPAI.beginRound()`);
  assert.doesNotMatch(gameJs, /fxFlash\s*\(/, `${g.slug}: must not double-flash with KAMPAI.sound.fxFlash alongside KampaiJuice`);
  assert.doesNotMatch(combinedSource, /\blocation\s*\.\s*reload\b/, `${g.slug}: must not call location.reload`);
  assert.doesNotMatch(combinedSource, /\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/, `${g.slug}: must not call alert/confirm/prompt`);
  assert.doesNotMatch(combinedSource, /\beval\s*\(|new\s+Function\s*\(/, `${g.slug}: must not use eval or new Function`);
  assert.doesNotMatch(gameJs, /\|\|\s*vs\.mode\b/, `${g.slug}: must not use stale "|| vs.mode" guard`);
  assert.doesNotMatch(combinedSource, /supabase\.co|eyJhbGciOi/, `${g.slug}: must not embed hardcoded Supabase credentials`);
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

  // Verify #kampai-snd bottom clearance >= 66px declared in CSS
  const clearances = [...css.matchAll(/(?:padding-bottom|bottom)\s*:\s*(?:max\(\s*)?(\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(
    clearances.some((px) => px >= 66),
    `${g.slug}/style.css must clear #kampai-snd with bottom/padding-bottom >= 66px`
  );

  // Competitive maxRetries: 0 fairness check
  assert.match(gameJs, /maxRetries:\s*isCompetitive\s*\?\s*0\s*:/, `${g.slug}: must set maxRetries: 0 in competitive modes`);

  // Evaluate config.js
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
  cfgDom.window.close();
}

// 2. math/24 automated solver proof across 100% of curated datasets + seeded determinism
{
  const dom24 = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  dom24.window.eval(read('public/games/math/24/config.js'));
  dom24.window.eval(read('public/games/math/24/data.js'));
  const DATA = dom24.window.GAME_DATA;
  const ENGINE = dom24.window.MATH_24_ENGINE;
  assert.ok(DATA && typeof DATA.solve24 === 'function', 'math/24 data.js must export GAME_DATA.solve24');
  assert.ok(typeof DATA.evaluateExpression === 'function', 'math/24 data.js must export GAME_DATA.evaluateExpression');
  assert.ok(ENGINE && typeof ENGINE.getRandom === 'function', 'math/24 data.js must preserve MATH_24_ENGINE');
  assert.equal(DATA.DATASET.length, 582, 'math/24 must preserve all 582 curated solvable quartets');
  assert.equal(DATA.BY_DIFF.easy.length, 219, 'math/24 easy tier count must be preserved (219)');
  assert.equal(DATA.BY_DIFF.medium.length, 321, 'math/24 medium tier count must be preserved (321)');
  assert.equal(DATA.BY_DIFF.master.length, 42, 'math/24 master tier count must be preserved (42)');

  // Negative proof: unsolvable set MUST return null
  assert.equal(DATA.solve24([1, 1, 1, 1]), null, 'solve24([1, 1, 1, 1]) must return null');
  assert.equal(DATA.solve24([1, 1, 1, 2]), null, 'solve24([1, 1, 1, 2]) must return null');

  // Classic hard fraction test
  const classic = DATA.solve24([3, 3, 8, 8]);
  assert.ok(classic && typeof classic.expr === 'string', 'solve24([3, 3, 8, 8]) must find fraction solution');
  const classicVal = safeEvalExpr(classic.expr);
  assert.ok(classicVal !== null && Math.abs(classicVal - 24) < 1e-6, `solve24([3,3,8,8]) expr invalid: ${classic.expr}`);
  assert.deepEqual(extractNumbersMultiset(classic.expr), [3, 3, 8, 8], 'solve24([3,3,8,8]) must use exact input numbers');

  // 100% curated dataset verification
  for (let i = 0; i < DATA.DATASET.length; i++) {
    const item = DATA.DATASET[i];
    const expectedNums = Array.from(item.nums).sort((a, b) => a - b);

    const solved = DATA.solve24(item.nums);
    assert.ok(solved && typeof solved.expr === 'string', `Set #${i} [${item.nums}] (${item.difficulty}) must be solved by solve24()`);
    const solverVal = safeEvalExpr(solved.expr);
    assert.ok(
      solverVal !== null && Math.abs(solverVal - 24) < 1e-6,
      `Set #${i} [${item.nums}] solver expr '${solved.expr}' evaluated to ${solverVal}`
    );
    assert.deepEqual(
      extractNumbersMultiset(solved.expr),
      expectedNums,
      `Set #${i} [${item.nums}] solver expr '${solved.expr}' did not use exact 4 cards`
    );
    const selfEval = DATA.evaluateExpression(solved.expr);
    assert.ok(selfEval !== null && Math.abs(selfEval - 24) < 1e-6, `DATA.evaluateExpression failed on '${solved.expr}'`);
    assert.ok(Array.isArray(solved.steps) && solved.steps.length === 3, `Set #${i} must return 3 step-by-step strings`);

    // Verify stored curated solution string as well
    const storedVal = safeEvalExpr(item.solution);
    assert.ok(
      storedVal !== null && Math.abs(storedVal - 24) < 1e-6,
      `Set #${i} [${item.nums}] stored solution '${item.solution}' evaluated to ${storedVal}`
    );
  }

  // Seeded determinism
  const drawHand = (seed) => {
    const rng = mulberry32(seed);
    return Array.from({ length: 12 }, () => ENGINE.getRandom(null, rng));
  };
  assert.deepEqual(JSON.parse(JSON.stringify(drawHand(202624))), JSON.parse(JSON.stringify(drawHand(202624))), 'math/24 seeded hands must be identical');
  const deckA = JSON.parse(JSON.stringify(DATA.getDeck('all', mulberry32(777), 16)));
  const deckB = JSON.parse(JSON.stringify(DATA.getDeck('all', mulberry32(777), 16)));
  assert.deepEqual(deckA, deckB, 'math/24 seeded decks must be identical');

  dom24.window.close();
}

// 3. math/math-jumper generator & elementary pacing proof
{
  const domMj = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  domMj.window.eval(read('public/games/math/math-jumper/config.js'));
  domMj.window.eval(read('public/games/math/math-jumper/data.js'));
  const DATA = domMj.window.GAME_DATA;
  assert.ok(DATA && typeof DATA.generateProblem === 'function', 'math-jumper data.js must export GAME_DATA.generateProblem');
  assert.ok(typeof DATA.getDecisionWindowSec === 'function', 'math-jumper data.js must export getDecisionWindowSec');

  for (const grade of ['p12', 'p34', 'p56']) {
    for (const mode of ['add', 'sub', 'mul', 'div', 'mix']) {
      const gen = (seed, maxChoices, eqMode) => {
        const rng = mulberry32(seed);
        return Array.from({ length: 15 }, (_, idx) => DATA.generateProblem({
          grade,
          mode,
          isEquationMode: eqMode,
          tier: (idx % 3) + 1,
          maxChoices,
          rng,
        }));
      };

      const runA = JSON.parse(JSON.stringify(gen(13579, 3, false)));
      const runB = JSON.parse(JSON.stringify(gen(13579, 3, false)));
      assert.deepEqual(runA, runB, `math-jumper ${grade}/${mode} must be deterministic for equal seeds`);

      for (const q of runA) {
        assert.ok(Number.isInteger(q.Target) && q.Target >= 0, `math-jumper ${grade}/${mode} non-int/negative Target: ${JSON.stringify(q)}`);
        assert.equal(q.choices.length, 3, `math-jumper desktop/tablet must generate 3 choices: ${JSON.stringify(q)}`);
        assert.equal(new Set(q.choices).size, 3, `math-jumper choices must be distinct: ${JSON.stringify(q)}`);
        assert.ok(q.choices.includes(q.Target), `math-jumper choices must include exact Target: ${JSON.stringify(q)}`);
        assert.ok(typeof q.explain === 'string' && q.explain.trim().length >= 8, `math-jumper missing Thai explain: ${JSON.stringify(q)}`);
      }

      // Equation mode check
      const eqRun = gen(24680, 3, true);
      for (const q of eqRun) {
        assert.ok(Number.isInteger(q.Target) && q.Target >= 0, `equation mode invalid Target: ${JSON.stringify(q)}`);
        assert.ok(q.displayStr.includes('?'), `equation mode must include '?': ${q.displayStr}`);
        assert.equal(new Set(q.choices).size, 3);
        assert.ok(q.choices.includes(q.Target));
        assert.ok(typeof q.explain === 'string' && q.explain.trim().length >= 8);
      }

      // Narrow viewport 360x800: <= 2 simultaneous choices + EXACT cross-viewport seed parity (seed 42)
      const narrowParity = gen(42, 2, false);
      const wideParity = gen(42, 3, false);
      const stripChoices = (arr) => arr.map(({ choices: _c, ...rest }) => rest);
      assert.deepEqual(
        JSON.parse(JSON.stringify(stripChoices(narrowParity))),
        JSON.parse(JSON.stringify(stripChoices(wideParity))),
        `math-jumper ${grade}/${mode} seed 42 must produce identical problems on 2-choice phone vs 3-choice desktop`
      );
      for (const q of narrowParity) {
        assert.ok(q.choices.length <= 2, `narrow 360x800 must produce <= 2 choices, got ${q.choices.length}`);
        assert.equal(new Set(q.choices).size, q.choices.length, 'narrow choices must be distinct');
        assert.ok(q.choices.includes(q.Target), 'narrow choices must preserve exact Target');
      }
    }
  }

  // Shield-protected combo monotonicity (no drop from 5 to 1 after shield save!)
  assert.ok(typeof DATA.computeNextCombo === 'function', 'math-jumper data.js must export computeNextCombo');
  const afterShieldMiss = DATA.computeNextCombo(5, false, true, 4);
  assert.equal(afterShieldMiss.combo, 5, 'shield-protected miss must preserve combo 5');
  assert.equal(afterShieldMiss.fever, true, 'shield-protected miss must preserve fever state');
  const afterNextCorrect = DATA.computeNextCombo(afterShieldMiss.combo, true, false, 4);
  assert.equal(afterNextCorrect.combo, 6, 'correct answer after shield-protected miss must increment 5 -> 6');
  const afterUnshieldedMiss = DATA.computeNextCombo(6, false, false, 4);
  assert.equal(afterUnshieldedMiss.combo, 0, 'unshielded miss must reset combo to 0');
  assert.equal(afterUnshieldedMiss.fever, false, 'unshielded miss must clear fever');

  // Verify game.js wires computeNextCombo, shieldGfx, monotonic platform IDs & fixed 3-choice deck generation
  const mjGame = read('public/games/math/math-jumper/game.js');
  assert.match(mjGame, /DATA\.computeNextCombo\(/, 'math-jumper must compute combo via computeNextCombo');
  assert.doesNotMatch(mjGame, /state\.combo\s*=\s*mInfo\.streak/, 'math-jumper must not clobber shield-saved combo with mInfo.streak');
  assert.match(mjGame, /scene\.shieldGfx/, 'math-jumper must draw shield aura on dedicated scene.shieldGfx');
  assert.doesNotMatch(mjGame, /id:\s*Math\.random\(\)/, 'math-jumper must use monotonic nextPlatformId instead of Math.random()');
  assert.match(mjGame, /maxChoices:\s*3/, 'math-jumper must build fixed 3-choice seeded decks for cross-viewport parity');

  // Reading/decision pacing window >= 5s on narrow 360x800 across all difficulties
  for (const diff of ['very_easy', 'easy', 'hard']) {
    const winSec = DATA.getDecisionWindowSec(diff, 360);
    assert.ok(winSec >= 5.0, `math-jumper decision window for ${diff} on 360x800 must be >= 5s, got ${winSec}`);
  }
  domMj.window.close();
}

// 4. Runtime JSDOM standalone stub, KampaiVersus single-submit, stale vs.mode, undo, anti-spoiler & competitive fairness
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
  const loopOpts = [];
  const vsState = {
    mode: null,
    inRound: false,
    finishCalls: 0,
    reports: [],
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
    const origCreateLoop = win.KampaiEngines.createMasteryLoop;
    win.KampaiEngines.createMasteryLoop = (opts) => {
      loopOpts.push(opts);
      return origCreateLoop(opts);
    };
    if (gameDir.includes('math-jumper')) {
      win.eval(read('public/games/kampai-phaser.js'));
    }
    win.KampaiVersus = {
      create(opts) {
        vsState.hooks = opts;
        return {
          get mode() { return vsState.mode; },
          openMenu: noop,
          report(score, info) { vsState.reports.push({ score, info }); },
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

  const inlineScripts = [...win.document.querySelectorAll('script:not([src])')].map((s) => s.textContent);
  for (const code of inlineScripts) win.eval(code);
  win.eval(read(`${gameDir}/config.js`));
  win.eval(read(`${gameDir}/data.js`));
  win.eval(read(`${gameDir}/game.js`));

  return {
    dom,
    win,
    submits,
    vsState,
    loopOpts,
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

  // Single-submit, restart, stale vs.mode, early versus finish, onEnd expiry, and maxRetries fairness
  {
    const env = createGameDom(g.dir, { withMocks: true });
    const startBtn = env.win.document.querySelector('[data-kampai-action="start"]');
    const finishBtn = env.win.document.querySelector('[data-kampai-action="finish-test"]');
    const restartBtn = env.win.document.querySelector('[data-kampai-action="restart"]');
    assert.ok(startBtn && finishBtn && restartBtn, `${g.slug}: missing action hook buttons`);

    // Round 1 solo
    startBtn.click();
    assert.equal(env.getBeginRoundCalls(), 1, `${g.slug}: start must call KAMPAI.beginRound()`);
    assert.equal(env.loopOpts.at(-1)?.maxRetries, 2, `${g.slug}: solo must use maxRetries: 2`);
    finishBtn.click();
    assert.equal(env.submits.length, 1, `${g.slug}: solo finish must submit exactly once`);

    // Round 2 solo after restart
    restartBtn.click();
    assert.equal(env.getBeginRoundCalls(), 2, `${g.slug}: restart must call KAMPAI.beginRound()`);
    finishBtn.click();
    assert.equal(env.submits.length, 2, `${g.slug}: second solo finish must submit exactly once more`);

    // Stale vs.mode with inRound === false MUST still submit solo
    env.vsState.mode = 'local';
    env.vsState.inRound = false;
    restartBtn.click();
    finishBtn.click();
    assert.equal(env.submits.length, 3, `${g.slug}: stale vs.mode with inRound=false must not suppress solo submit`);

    // Active versus early finish -> ZERO solo submit & maxRetries: 0
    env.vsState.mode = 'online';
    env.vsState.inRound = true;
    env.vsState.hooks.onPlay({ rng: mulberry32(111), mode: 'online', player: null });
    assert.equal(env.loopOpts.at(-1)?.maxRetries, 0, `${g.slug}: online/versus must use maxRetries: 0`);
    finishBtn.click();
    assert.equal(env.submits.length, 3, `${g.slug}: versus early finish must not call KAMPAI.submitScore`);

    // Active versus timer expiry onEnd() -> ZERO solo submit
    env.vsState.mode = 'local';
    env.vsState.inRound = true;
    env.vsState.hooks.onPlay({ rng: mulberry32(222), mode: 'local', player: 'P1' });
    assert.equal(env.loopOpts.at(-1)?.maxRetries, 0, `${g.slug}: local versus must use maxRetries: 0`);
    env.vsState.hooks.onEnd();
    assert.equal(env.submits.length, 3, `${g.slug}: versus onEnd() must not call KAMPAI.submitScore`);

    env.dom.window.close();
  }
}

// 5. math/24 runtime anti-spoiler + undo (restores exact prior cards + operator) + 2-level hint + skip re-queue
{
  const env = createGameDom('public/games/math/24', { withMocks: true });
  const doc = env.win.document;
  doc.querySelector('[data-kampai-action="start"]').click();

  const readCards = () => [...doc.querySelectorAll('.num-card')].map((el) => el.dataset.val || el.textContent.trim());
  const hintBanner = doc.getElementById('hint-banner');
  assert.ok(hintBanner, 'math/24 must have #hint-banner');
  assert.ok(
    hintBanner.hidden || hintBanner.textContent.trim() === '',
    'math/24 must NOT display spoiler/hint text before Hint/Skip/Timeout'
  );
  const instructInitial = doc.getElementById('instruct').textContent;
  assert.doesNotMatch(instructInitial, /= 24|คำใบ้|เฉลย/, 'math/24 initial instruction must not spoil solution');

  const initialCards = readCards();
  assert.equal(initialCards.length, 4, 'math/24 round must start with 4 cards');

  // Combine card 0 + card 1
  const cardsBefore = [...doc.querySelectorAll('.num-card')];
  cardsBefore[0].click();
  doc.querySelector('.op-btn[data-op="+"]').click();
  doc.querySelectorAll('.num-card')[1].click();

  assert.equal(readCards().length, 3, 'combining 2 cards must reduce card count from 4 to 3');

  // Undo MUST restore exact prior 4 cards AND selected operator '+'
  const undoBtn = doc.getElementById('btnUndo');
  assert.ok(undoBtn, 'math/24 must provide #btnUndo');
  undoBtn.click();
  assert.deepEqual(readCards(), initialCards, '#btnUndo must restore exact prior card set');
  assert.ok(
    doc.querySelector('.op-btn[data-op="+"]').classList.contains('selected'),
    '#btnUndo must restore exact prior selected operator'
  );

  // 2-level hint revealed ONLY on request
  const hintBtn = doc.getElementById('btnHint');
  assert.ok(hintBtn, 'math/24 must provide #btnHint');
  hintBtn.click();
  assert.ok(!hintBanner.hidden && hintBanner.textContent.trim().length > 0, 'first #btnHint click must reveal Level 1 hint');
  const lvl1Text = hintBanner.textContent;
  hintBtn.click();
  assert.ok(hintBanner.textContent.includes('24') && hintBanner.textContent !== lvl1Text, 'second #btnHint click must reveal worked solution');

  // Skip reveals worked solution and loads a new hand
  const skipBtn = doc.getElementById('btnSkip');
  assert.ok(skipBtn, 'math/24 must provide #btnSkip');
  skipBtn.click();
  assert.ok(!hintBanner.hidden && hintBanner.textContent.includes('เฉลย'), '#btnSkip must reveal worked solution');
  assert.equal(readCards().length, 4, '#btnSkip must advance to next 4-card hand');

  // Timer HUD card hidden in versus/online, visible in solo
  const timerCard = doc.getElementById('timer-card');
  assert.ok(timerCard, 'math/24 must provide #timer-card');
  assert.equal(timerCard.hidden, false, '#timer-card must be visible in solo mode');
  env.vsState.mode = 'online';
  env.vsState.inRound = true;
  env.vsState.reports.length = 0;
  env.vsState.hooks.onPlay({ rng: mulberry32(42), mode: 'online', player: null });
  assert.equal(timerCard.hidden, true, '#timer-card must be hidden during online/versus matches');

  // Solve the live hand via solve24() steps -> score +100 -> skip next hand -> vs.report(80)
  const liveNums = readCards().map(Number);
  const sol = env.win.GAME_DATA.solve24(liveNums);
  assert.ok(sol && sol.steps.length === 3, 'live versus hand must be solvable by solve24()');
  const opMap = { '+': '+', '−': '-', '×': '*', '÷': '/' };
  for (const step of sol.steps) {
    const m = step.match(/^(-?\d+(?:\/\d+)?)\s*([+−×÷])\s*(-?\d+(?:\/\d+)?)\s*=/);
    assert.ok(m, `Could not parse step: ${step}`);
    const [, leftVal, opSym, rightVal] = m;
    const allCards = [...doc.querySelectorAll('.num-card')];
    const firstEl = allCards.find((el) => el.dataset.val === leftVal);
    assert.ok(firstEl, `Missing left card '${leftVal}' for step '${step}'`);
    firstEl.click();
    doc.querySelector(`.op-btn[data-op="${opMap[opSym]}"]`).click();
    const secondEl = [...doc.querySelectorAll('.num-card')].find((el) => el !== firstEl && el.dataset.val === rightVal);
    assert.ok(secondEl, `Missing right card '${rightVal}' for step '${step}'`);
    secondEl.click();
  }
  assert.equal(Number(doc.getElementById('score-val').textContent), 100, 'solving live hand must award 100 points');
  assert.equal(env.vsState.reports.at(-1)?.score, 100, 'solving hand must report 100 to KampaiVersus');
  await new Promise((r) => setTimeout(r, 1250));
  skipBtn.click();
  assert.equal(Number(doc.getElementById('score-val').textContent), 80, 'skipping after solve must deduct 20 (100 -> 80)');
  assert.equal(env.vsState.reports.at(-1)?.score, 80, 'skipQuestion() must report penalized score 80 to KampaiVersus');
  assert.equal(env.vsState.reports.at(-1)?.info?.correct, 1, 'skipQuestion() must report current solved count');

  env.dom.window.close();
}

console.log('✅ phase4-math-logic-platformer.test.mjs passed!');
