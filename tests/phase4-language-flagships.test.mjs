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

const VALID_BGM_PRESETS = extractBgmPresets();

const GAMES = [
  {
    slug: 'pizza-master-chef',
    dir: 'public/games/thai/pizza-master-chef',
    requirePhaser: false,
    requireNet: false,
    expectedBgm: 'playful',
    indicatorRe: /ค\s*\d+\.\d+/,
    ttsRe: /speak\s*\(/,
    timerHideId: 'timerPill',
  },
  {
    slug: 'vocab-race',
    dir: 'public/games/english/vocab-race',
    requirePhaser: true,
    requireNet: true,
    expectedBgm: 'arcade',
    indicatorRe: /ต\s*\d+\.\d+/,
    ttsRe: /speakBilingual\s*\(/,
    timerHideId: 'timePill',
  },
  {
    slug: 'spelling',
    dir: 'public/games/thai/spelling',
    requirePhaser: false,
    requireNet: false,
    expectedBgm: 'adventure',
    indicatorRe: /ท\s*\d+\.\d+/,
    ttsRe: /speak\s*\(/,
    timerHideId: 'timerPill',
  },
];

const REQUIRED_FILES = ['index.html', 'style.css', 'config.js', 'data.js', 'game.js', 'cover.png'];

// 1. Folder layout, config contract, script order, Audio v2, TTS toggle, hygiene & CDN-free checks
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

  // Required scripts & load order
  const requiredScripts = [
    '/games/kampai-sdk.js',
    '/games/kampai-juice.js',
    '/games/kampai-match.js',
    '/games/kampai-versus.js',
    '/games/engine/mastery-loop.js',
  ];
  if (g.requireNet) requiredScripts.push('/games/kampai-net.js');
  if (g.requirePhaser) requiredScripts.push('/games/vendor/phaser.min.js', '/games/kampai-phaser.js');

  for (const src of requiredScripts) {
    assert.ok(html.includes(src), `${g.slug}/index.html must load ${src}`);
  }
  if (g.requireNet) {
    const idxNet = html.indexOf('/games/kampai-net.js');
    const idxMatch = html.indexOf('/games/kampai-match.js');
    const idxVersus = html.indexOf('/games/kampai-versus.js');
    assert.ok(idxNet < idxMatch, `${g.slug}: kampai-net.js must load before kampai-match.js`);
    assert.ok(idxNet < idxVersus, `${g.slug}: kampai-net.js must load before kampai-versus.js`);
  }

  // Zero external CDN links & zero ES import/export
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
  for (const [name, src] of [['config.js', cfgJs], ['data.js', dataJs], ['game.js', gameJs]]) {
    assert.doesNotMatch(src, /^\s*(?:import|export)\s/m, `${g.slug}/${name} must be a plain script IIFE (no ES import/export)`);
  }

  // Audio v2, TTS toggle, double-flash ban, lifecycle & accessibility contract
  assert.match(gameJs, /defaultBgm\s*\(/, `${g.slug}: must call defaultBgm()`);
  assert.match(gameJs, /bgmStart\s*\(/, `${g.slug}: must call bgmStart()`);
  assert.match(gameJs, /bgmStop\s*\(/, `${g.slug}: must call bgmStop()`);
  assert.match(gameJs, /setBgmIntensity\s*\(/, `${g.slug}: must call setBgmIntensity()`);
  assert.match(gameJs, /mountToggles\s*\(/, `${g.slug}: must call KAMPAI.sound.mountToggles()`);
  assert.match(gameJs, /KAMPAI\.beginRound\s*\(/, `${g.slug}: must call KAMPAI.beginRound()`);
  assert.match(gameJs, g.ttsRe, `${g.slug}: must invoke KAMPAI.sound TTS API`);
  assert.match(html, /id=["']btn-tts-toggle["']/, `${g.slug}: must include visible #btn-tts-toggle button`);
  assert.doesNotMatch(gameJs, /\bfxFlash\s*\(/, `${g.slug}: must not call fxFlash alongside KampaiJuice.feedback`);
  assert.doesNotMatch(gameJs, /\.innerHTML\s*=/, `${g.slug}/game.js must use safe DOM (textContent/createElement), no innerHTML`);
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
  // Bottom clearance >= 66px for #kampai-snd floating sound toggle
  const padMatches = [...css.matchAll(/(?:padding-bottom|bottom)\s*:\s*(\d+)px/gi)].map((m) => Number(m[1]));
  assert.ok(padMatches.some((px) => px >= 66), `${g.slug}/style.css must reserve >= 66px bottom clearance for #kampai-snd`);

  // Evaluate config.js
  const cfgDom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  cfgDom.window.eval(cfgJs);
  const cfg = cfgDom.window.GAME_CONFIG;
  assert.ok(cfg && typeof cfg === 'object', `${g.slug}/config.js must define window.GAME_CONFIG`);
  assert.equal(cfg.SLUG, g.slug, `${g.slug}/config.js SLUG mismatch`);
  assert.ok(Array.isArray(cfg.GRADE_LEVELS) && cfg.GRADE_LEVELS.length > 0, `${g.slug}: GRADE_LEVELS must be non-empty array`);
  assert.ok(
    Array.isArray(cfg.INDICATORS) && cfg.INDICATORS.length > 0 && cfg.INDICATORS.every((code) => g.indicatorRe.test(String(code))),
    `${g.slug}: INDICATORS must contain valid OBEC curriculum codes`
  );
  assert.ok(Array.isArray(cfg.PACING_ACTS) && cfg.PACING_ACTS.length === 3, `${g.slug}: PACING_ACTS must define 3 pacing tiers`);
  assert.ok(VALID_BGM_PRESETS.has(cfg.BGM_PRESET), `${g.slug}: invalid BGM_PRESET '${cfg.BGM_PRESET}'`);
  assert.equal(cfg.BGM_PRESET, g.expectedBgm, `${g.slug}: expected BGM_PRESET '${g.expectedBgm}'`);
  cfgDom.window.close();
}

// 2. Domain dataset & determinism checks — pizza-master-chef (Visual Equivalent Fractions)
{
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  dom.window.eval(read('public/games/thai/pizza-master-chef/config.js'));
  dom.window.eval(read('public/games/thai/pizza-master-chef/data.js'));
  const DATA = dom.window.GAME_DATA;
  assert.ok(DATA && Array.isArray(DATA.ORDERS) && DATA.ORDERS.length >= 36, 'pizza-master-chef must export >= 36 fraction orders');
  assert.ok(Array.isArray(DATA.WORKSHEET_ITEMS) && DATA.WORKSHEET_ITEMS.length === 20, 'pizza-master-chef must preserve all 20 A4 worksheet items');
  assert.ok(DATA.EQUIVALENT_FACTS && Object.keys(DATA.EQUIVALENT_FACTS).length >= 8, 'pizza-master-chef must preserve equivalentFacts');

  const ids = new Set();
  for (const item of DATA.ORDERS) {
    assert.ok(item.id && !ids.has(item.id), `duplicate/empty pizza order id: ${JSON.stringify(item)}`);
    ids.add(item.id);
    assert.ok(Number.isInteger(item.n) && Number.isInteger(item.d) && item.d >= 2 && item.n >= 1, `invalid fraction order: ${JSON.stringify(item)}`);
    assert.ok(typeof item.explain === 'string' && item.explain.trim().length >= 8, `missing Thai explain on order ${item.id}`);
    assert.ok(typeof item.thaiText === 'string' && item.thaiText.trim().length >= 4, `missing thaiText on order ${item.id}`);
  }
  const roundA = DATA.generateRound('equivalent', 10, mulberry32(2026));
  const roundB = DATA.generateRound('equivalent', 10, mulberry32(2026));
  assert.deepEqual(roundA, roundB, 'pizza-master-chef generator must be deterministic for equal seeds');
  dom.window.close();
}

// 3. Domain dataset & viewport-invariant RNG checks — vocab-race (165 words, 12 categories)
{
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  dom.window.eval(read('public/games/english/vocab-race/config.js'));
  dom.window.eval(read('public/games/english/vocab-race/data.js'));
  const DATA = dom.window.GAME_DATA;
  assert.ok(DATA && Array.isArray(DATA.CATS) && DATA.CATS.length === 12, 'vocab-race must preserve all 12 curriculum categories');
  assert.ok(Array.isArray(DATA.WORDS) && DATA.WORDS.length >= 165, `vocab-race must preserve >= 165 words, got ${DATA?.WORDS?.length}`);

  const ids = new Set();
  const keys = new Set();
  const catCounts = {};
  for (const w of DATA.WORDS) {
    assert.ok(w.id != null && !ids.has(String(w.id)), `duplicate/empty vocab id: ${JSON.stringify(w)}`);
    ids.add(String(w.id));
    const key = `${w.cat}:${w.en}`;
    assert.ok(!keys.has(key), `duplicate vocab word ${key}`);
    keys.add(key);
    assert.ok(w.th && w.en && w.emoji && w.cat && w.ex && w.exTh, `empty field in vocab word ${JSON.stringify(w)}`);
    assert.ok(typeof w.explain === 'string' && w.explain.trim().length >= 8, `missing explain in vocab word ${w.en}`);
    catCounts[w.cat] = (catCounts[w.cat] || 0) + 1;
  }
  assert.equal(Object.keys(catCounts).length, 12, 'all 12 vocab categories must be populated');

  // Identical seeded sequences between phone (maxChoices: 2) and desktop (maxChoices: 4)
  const seqDesktop = DATA.generateQuestionSet({ count: 16, maxChoices: 4 }, mulberry32(9901));
  const seqPhone = DATA.generateQuestionSet({ count: 16, maxChoices: 2 }, mulberry32(9901));
  const seqDesktop2 = DATA.generateQuestionSet({ count: 16, maxChoices: 4 }, mulberry32(9901));
  assert.deepEqual(seqDesktop, seqDesktop2, 'vocab-race generator must be deterministic for equal seeds');
  assert.equal(seqPhone.length, seqDesktop.length);
  for (let i = 0; i < seqDesktop.length; i++) {
    assert.equal(seqPhone[i].target.id, seqDesktop[i].target.id, `index ${i}: phone and desktop must share identical target word`);
    assert.equal(seqPhone[i].kind, seqDesktop[i].kind, `index ${i}: phone and desktop must share identical question kind`);
    assert.equal(seqPhone[i].options.length, 2, 'narrow viewport must trim choices to 2');
    assert.equal(seqDesktop[i].options.length, 4, 'desktop viewport must have 4 choices');
    assert.ok(seqPhone[i].options.some((o) => o.id === seqPhone[i].target.id), 'phone choices must keep exact target');
    assert.equal(new Set(seqDesktop[i].options.map((o) => o.id)).size, 4, 'desktop choices must be distinct');
  }
  // Reading window >= 5s
  const vrCfgDom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  vrCfgDom.window.eval(read('public/games/english/vocab-race/config.js'));
  assert.ok(vrCfgDom.window.GAME_CONFIG.MIN_READ_MS >= 5000, 'vocab-race MIN_READ_MS must be >= 5000ms');
  vrCfgDom.window.close();
  dom.window.close();
}

// 4. Domain dataset & determinism checks — spelling (342 OBEC word pairs, 10 categories)
{
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  dom.window.eval(read('public/games/thai/spelling/config.js'));
  dom.window.eval(read('public/games/thai/spelling/data.js'));
  const DATA = dom.window.GAME_DATA;
  assert.ok(DATA && Array.isArray(DATA.CATS) && DATA.CATS.length === 10, 'spelling must declare 10 OBEC categories');
  assert.ok(Array.isArray(DATA.WORDS) && DATA.WORDS.length >= 342, `spelling must preserve all 342 OBEC word pairs, got ${DATA?.WORDS?.length}`);

  const ids = new Set();
  const pairs = new Set();
  const catCounts = {};
  const THAI_COMBINING_START = /^[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;
  for (const w of DATA.WORDS) {
    assert.ok(w.id && !ids.has(w.id), `duplicate/empty spelling id: ${JSON.stringify(w)}`);
    ids.add(w.id);
    const pk = `${w.correct}|${w.wrong}`;
    assert.ok(!pairs.has(pk), `duplicate spelling pair: ${pk}`);
    pairs.add(pk);
    assert.ok(w.correct && w.wrong && w.correct !== w.wrong, `invalid spelling pair: ${JSON.stringify(w)}`);
    assert.ok(typeof w.explain === 'string' && w.explain.trim().length >= 8, `missing explain on spelling item ${w.id}`);
    assert.ok(DATA.CATS.some((c) => c.key === w.cat), `unknown spelling category ${w.cat} on ${w.id}`);
    catCounts[w.cat] = (catCounts[w.cat] || 0) + 1;

    // Fix Round 1 Critical: sweep ALL 342 pairs for option uniqueness & exactly 1 isCorrect (2 & 3 choices)
    for (const cap of [2, 3]) {
      const opts = DATA.buildItemOptions(w, cap, mulberry32(42));
      assert.equal(opts.length, cap, `${w.id}: expected ${cap} options`);
      assert.equal(
        new Set(opts.map((o) => o.text)).size,
        opts.length,
        `${w.id} (cap=${cap}): duplicate option text in ${JSON.stringify(opts)}`
      );
      assert.equal(
        opts.filter((o) => o.isCorrect === true).length,
        1,
        `${w.id} (cap=${cap}): must have exactly 1 isCorrect option in ${JSON.stringify(opts)}`
      );
    }

    // Fix Round 1 Important: diff highlights must never start with a standalone Thai combining mark
    const diff = DATA.diffSegments(w.correct, w.wrong);
    assert.ok(
      !THAI_COMBINING_START.test(diff.correctDiff),
      `${w.id}: correctDiff starts with combining mark: ${JSON.stringify(diff)}`
    );
    assert.ok(
      !THAI_COMBINING_START.test(diff.wrongDiff),
      `${w.id}: wrongDiff starts with combining mark: ${JSON.stringify(diff)}`
    );
    assert.ok(
      !THAI_COMBINING_START.test(diff.suffix),
      `${w.id}: suffix starts with combining mark: ${JSON.stringify(diff)}`
    );
  }
  assert.equal(Object.keys(catCounts).length, 10, 'all 10 spelling categories must have words');

  const roundDesktop = DATA.generateRound({ count: 14, maxChoices: 3 }, mulberry32(5511));
  const roundPhone = DATA.generateRound({ count: 14, maxChoices: 2 }, mulberry32(5511));
  const roundDesktop2 = DATA.generateRound({ count: 14, maxChoices: 3 }, mulberry32(5511));
  assert.deepEqual(roundDesktop, roundDesktop2, 'spelling generator must be deterministic for equal seeds');
  for (let i = 0; i < roundDesktop.length; i++) {
    assert.equal(roundPhone[i].id, roundDesktop[i].id, `spelling index ${i}: phone and desktop must share identical target`);
    assert.equal(roundPhone[i].options.length, 2, 'narrow viewport spelling must have 2 choices');
    assert.ok(roundPhone[i].options.some((o) => o.isCorrect), 'narrow viewport spelling choices must contain correct word');
    assert.equal(new Set(roundDesktop[i].options.map((o) => o.text)).size, roundDesktop[i].options.length, 'spelling options must be distinct');
  }
  dom.window.close();
}

// 5. Runtime JSDOM harness (standalone stubs, KampaiVersus single-submit, stale vs.mode, timer hide, maxRetries, vs.report, TTS toggle)
function createGameDom(gameDir, { withMocks = true, innerWidth = 1280, innerHeight = 720 } = {}) {
  const html = read(`${gameDir}/index.html`);
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
  });
  const win = dom.window;
  const noop = () => {};
  Object.defineProperty(win, 'innerWidth', { value: innerWidth, configurable: true });
  Object.defineProperty(win, 'innerHeight', { value: innerHeight, configurable: true });
  win.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
  win.HTMLCanvasElement.prototype.getContext = () => ({
    clearRect: noop, fillRect: noop, strokeRect: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arc: noop, ellipse: noop, quadraticCurveTo: noop,
    bezierCurveTo: noop, roundRect: noop, fill: noop, stroke: noop, save: noop, restore: noop,
    translate: noop, rotate: noop, scale: noop, fillText: noop, strokeText: noop,
    setLineDash: noop, measureText: () => ({ width: 40 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    canvas: { width: innerWidth, height: innerHeight },
  });
  win.requestAnimationFrame = () => 1;
  win.cancelAnimationFrame = noop;

  const submits = [];
  const speaks = [];
  const reports = [];
  let beginRoundCalls = 0;
  const vsState = {
    mode: null,
    inRound: false,
    finishCalls: 0,
    leaveCalls: 0,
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
        speak(text, lang) { speaks.push({ fn: 'speak', text, lang }); },
        speakBilingual(en, th, opts) { speaks.push({ fn: 'speakBilingual', en, th, opts }); },
        stopSpeak() {},
        fxFlash() { throw new Error('fxFlash must not be called alongside KampaiJuice.feedback'); },
      },
    };
    win.eval(read('public/games/kampai-juice.js'));
    win.eval(read('public/games/engine/mastery-loop.js'));
    if (gameDir.includes('vocab-race')) {
      win.eval(read('public/games/kampai-net.js'));
      win.eval(read('public/games/kampai-phaser.js'));
    }
    win.KampaiVersus = {
      create(opts) {
        vsState.hooks = opts;
        return {
          get mode() { return vsState.mode; },
          openMenu: noop,
          report(score, meta) { reports.push({ score, meta }); },
          opponents() { return vsState.opponents.slice(); },
          finish() {
            vsState.finishCalls += 1;
            if (!vsState.inRound) return false;
            return vsState.mode === 'local' || vsState.mode === 'online';
          },
          leave() { vsState.leaveCalls += 1; },
        };
      },
    };
  }

  for (const s of [...win.document.querySelectorAll('script:not([src])')]) {
    win.eval(s.textContent);
  }
  win.eval(read(`${gameDir}/config.js`));
  win.eval(read(`${gameDir}/data.js`));
  win.eval(read(`${gameDir}/game.js`));

  return {
    dom,
    win,
    submits,
    speaks,
    reports,
    vsState,
    getBeginRoundCalls: () => beginRoundCalls,
  };
}

for (const g of GAMES) {
  // Standalone fallback stubs
  {
    const standalone = createGameDom(g.dir, { withMocks: false });
    assert.ok(standalone.win.KAMPAI, `${g.slug}: standalone fallback window.KAMPAI must exist`);
    assert.ok(standalone.win.KampaiJuice, `${g.slug}: standalone fallback window.KampaiJuice must exist`);
    assert.ok(standalone.win.KampaiVersus, `${g.slug}: standalone fallback window.KampaiVersus must exist`);
    standalone.dom.window.close();
  }

  // Solo single-submit, restart, stale vs.mode, versus early finish & onEnd, timer hide, maxRetries, TTS toggle
  {
    const env = createGameDom(g.dir, { withMocks: true });
    const loopOpts = [];
    const origCreate = env.win.KampaiEngines.createMasteryLoop;
    env.win.KampaiEngines.createMasteryLoop = (opts) => {
      loopOpts.push(opts);
      return origCreate(opts);
    };

    const startBtn = env.win.document.querySelector('[data-kampai-action="start"]');
    const finishBtn = env.win.document.querySelector('[data-kampai-action="finish-test"]');
    const restartBtn = env.win.document.querySelector('[data-kampai-action="restart"]');
    const ttsToggle = env.win.document.getElementById('btn-tts-toggle');
    assert.ok(startBtn && finishBtn && restartBtn && ttsToggle, `${g.slug}: missing hook or #btn-tts-toggle`);

    // Round 1 solo
    startBtn.click();
    assert.equal(env.getBeginRoundCalls(), 1, `${g.slug}: start must call KAMPAI.beginRound()`);
    assert.equal(loopOpts.at(-1).maxRetries, 2, `${g.slug}: solo must use maxRetries: 2`);
    assert.ok(env.speaks.length >= 1, `${g.slug}: start must invoke TTS readout when toggle is ON`);

    // Toggle TTS OFF -> no new speech on restart
    ttsToggle.click();
    const speaksBeforeOff = env.speaks.length;
    finishBtn.click();
    assert.equal(env.submits.length, 1, `${g.slug}: solo finish must submit exactly once`);

    // Round 2 solo after restart (with TTS off)
    restartBtn.click();
    assert.equal(env.getBeginRoundCalls(), 2, `${g.slug}: restart must call KAMPAI.beginRound()`);
    assert.equal(env.speaks.length, speaksBeforeOff, `${g.slug}: TTS must be suppressed when #btn-tts-toggle is OFF`);
    finishBtn.click();
    assert.equal(env.submits.length, 2, `${g.slug}: second solo finish must submit exactly once more`);

    // Stale vs.mode (mode !== null, inRound === false) must STILL submit solo
    env.vsState.mode = 'local';
    env.vsState.inRound = false;
    restartBtn.click();
    finishBtn.click();
    assert.equal(env.submits.length, 3, `${g.slug}: stale vs.mode with inRound=false must not suppress solo submit`);

    // Active online versus: maxRetries 0, local timer hidden, !o.me rival filter + o.v interpolation, early finish -> ZERO solo submit
    env.vsState.mode = 'online';
    env.vsState.inRound = true;
    env.vsState.opponents = [
      { id: 'me', name: 'ฉันเอง', score: 999, v: 999, me: true },
      { id: 'p2', name: 'มานี', score: 10, v: 42, me: false },
    ];
    env.vsState.hooks.onPlay({ rng: mulberry32(111), mode: 'online' });
    assert.equal(loopOpts.at(-1).maxRetries, 0, `${g.slug}: online versus must use maxRetries: 0`);
    const timerEl = env.win.document.getElementById(g.timerHideId);
    assert.ok(timerEl && timerEl.hidden, `${g.slug}: local solo timer #${g.timerHideId} must be hidden during online/versus`);
    const rivalStrip = env.win.document.getElementById('rivalStrip');
    assert.ok(rivalStrip && !rivalStrip.hidden, `${g.slug}: #rivalStrip must show non-me opponents`);
    assert.ok(!rivalStrip.textContent.includes('ฉันเอง'), `${g.slug}: #rivalStrip must filter out { me: true }`);
    assert.ok(rivalStrip.textContent.includes('มานี') && rivalStrip.textContent.includes('42'), `${g.slug}: #rivalStrip must display KampaiNet o.v score`);
    finishBtn.click();
    assert.equal(env.submits.length, 3, `${g.slug}: versus early finish must not call KAMPAI.submitScore`);

    // Active online versus timer expiry onEnd() -> ZERO solo submit
    env.vsState.mode = 'online';
    env.vsState.inRound = true;
    env.vsState.hooks.onPlay({ rng: mulberry32(222), mode: 'online' });
    env.vsState.hooks.onEnd();
    assert.equal(env.submits.length, 3, `${g.slug}: versus onEnd() must not call KAMPAI.submitScore`);

    // Pizza pause menu exit calls vs.leave(false) and clears vsInRound so next solo round submits normally
    if (g.slug === 'pizza-master-chef') {
      const beforeLeave = env.vsState.leaveCalls;
      env.vsState.mode = 'online';
      env.vsState.inRound = true;
      env.vsState.hooks.onPlay({ rng: mulberry32(333), mode: 'online' });
      env.win.document.getElementById('btnPause').click();
      env.win.document.getElementById('btnPauseMenu').click();
      assert.equal(env.vsState.leaveCalls, beforeLeave + 1, 'pizza-master-chef pause menu must call vs.leave()');
      env.vsState.inRound = false;
      env.vsState.mode = null;
      startBtn.click();
      finishBtn.click();
      assert.equal(env.submits.length, 4, 'pizza-master-chef solo round after pause-menu exit must submit normally');
    }

    env.dom.window.close();
  }
}

// 6. Fix Round 1 static regression checks across all 3 games
for (const g of GAMES) {
  const gameJs = read(`${g.dir}/game.js`);
  assert.doesNotMatch(gameJs, /createParticlePool\s*\(\s*\{/, `${g.slug}: createParticlePool must take numeric capacity, not an object`);
  assert.doesNotMatch(gameJs, /\|\|\s*\(\s*vs\s*&&\s*vs\.mode\s*\)/, `${g.slug}: onPlay must not fall back to stale vs.mode`);
  assert.match(gameJs, /!o\.me/, `${g.slug}: must filter out { me: true } from vs.opponents()`);
  assert.match(gameJs, /typeof o\.v === 'number'/, `${g.slug}: must read KampaiNet interpolated o.v score`);
}
{
  const pmcGame = read('public/games/thai/pizza-master-chef/game.js');
  assert.match(pmcGame, /drawSinglePie\(/, 'pizza-master-chef must draw multi-pie diagrams for mixed fractions (n > d)');
  assert.match(pmcGame, /safeN > safeD/, 'pizza-master-chef drawPieDiagram must handle improper/mixed fractions');
}

console.log('✅ phase4-language-flagships.test.mjs passed!');
