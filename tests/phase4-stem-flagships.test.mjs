import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import sharp from 'sharp';
import { analyzeTopTitleBand } from '../scripts/lib/cover-safe-zone.mjs';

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
    slug: 'tank-commander',
    dir: 'public/games/tech/tank-commander',
    requirePhaser: true,
    requireNet: false,
    requireHands: false,
    expectedBgm: 'arcade',
    indicatorRe: /ว\s*4\.2/,
    timerHideId: 'timerPill',
  },
  {
    slug: 'energy-rocket',
    dir: 'public/games/science/energy-rocket',
    requirePhaser: false,
    requireNet: true,
    requireHands: true,
    expectedBgm: 'adventure',
    indicatorRe: /ว\s*2\.3/,
    timerHideId: 'timerPill',
  },
  {
    slug: 'waste-sort',
    dir: 'public/games/career/waste-sort',
    requirePhaser: false,
    requireNet: false,
    requireHands: false,
    expectedBgm: 'playful',
    indicatorRe: /(?:ง\s*1\.1|ว\s*2\.1)/,
    timerHideId: 'timerPill',
  },
];

const REQUIRED_FILES = ['index.html', 'style.css', 'config.js', 'data.js', 'game.js', 'cover.png'];

// 1. Folder layout, cover dimensions/safe-top, script order, Audio v2, hygiene & CDN-free checks
for (const g of GAMES) {
  for (const file of REQUIRED_FILES) {
    const full = resolve(ROOT, `${g.dir}/${file}`);
    assert.ok(existsSync(full), `Missing required file: ${g.dir}/${file}`);
  }

  // Cover 1280×720 + safe-top check
  const coverPath = resolve(ROOT, `${g.dir}/cover.png`);
  const meta = await sharp(coverPath).metadata();
  assert.equal(meta.width, 1280, `${g.slug}/cover.png width must be 1280`);
  assert.equal(meta.height, 720, `${g.slug}/cover.png height must be 720`);
  const band = await analyzeTopTitleBand(coverPath);
  assert.equal(band.risky, false, `${g.slug}/cover.png failed Check 9b safe-top: ${JSON.stringify(band)}`);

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
  if (g.requirePhaser) requiredScripts.push('/games/vendor/phaser.min.js', '/games/kampai-phaser.js');
  if (g.requireNet) requiredScripts.push('/games/kampai-net.js');
  if (g.requireHands) requiredScripts.push('/games/kampai-hands.js');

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
  if (g.requireHands) {
    assert.match(gameJs, /hands\.stop\(\);/, `${g.slug}: must contain literal hands.stop(); per Check 10`);
    assert.match(gameJs, /hands\s*=\s*null;/, `${g.slug}: must contain literal hands = null; per Check 10`);
    assert.match(gameJs, /camRequestId/, `${g.slug}: must guard async camera startup with camRequestId`);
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
    assert.doesNotMatch(src, /^\s*(?:import|export)\s/m, `${g.slug}/${name} must be a plain script IIFE`);
  }

  // Audio v2, hygiene, lifecycle & accessibility checks
  assert.match(gameJs, /defaultBgm\s*\(/, `${g.slug}: must call defaultBgm()`);
  assert.match(gameJs, /bgmStart\s*\(/, `${g.slug}: must call bgmStart()`);
  assert.match(gameJs, /bgmStop\s*\(/, `${g.slug}: must call bgmStop()`);
  assert.match(gameJs, /setBgmIntensity\s*\(/, `${g.slug}: must call setBgmIntensity()`);
  assert.match(gameJs, /mountToggles\s*\(/, `${g.slug}: must call KAMPAI.sound.mountToggles()`);
  assert.match(gameJs, /KAMPAI\.beginRound\s*\(/, `${g.slug}: must call KAMPAI.beginRound()`);
  assert.doesNotMatch(gameJs, /\bfxFlash\s*\(/, `${g.slug}: must not call fxFlash alongside KampaiJuice`);
  assert.doesNotMatch(gameJs, /\.innerHTML\s*=/, `${g.slug}/game.js must use safe DOM (no innerHTML)`);
  assert.doesNotMatch(combinedSource, /\blocation\s*\.\s*reload\b/, `${g.slug}: must not call location.reload`);
  assert.doesNotMatch(combinedSource, /\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/, `${g.slug}: must not call alert/confirm/prompt`);
  assert.doesNotMatch(gameJs, /\|\|\s*(?:vs\.mode|\(vs\s*&&\s*vs\.mode\))/, `${g.slug}: must not use stale || vs.mode guard`);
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

  // Numeric capacity passed to KampaiJuice.createParticlePool(...)
  const poolCalls = [...gameJs.matchAll(/createParticlePool\s*\(([^)]*)\)/g)];
  assert.ok(poolCalls.length >= 1, `${g.slug}: must use KampaiJuice.createParticlePool(<number>)`);
  for (const m of poolCalls) {
    assert.ok(!m[1].includes('{'), `${g.slug}: createParticlePool must receive numeric capacity, got: ${m[1]}`);
    assert.match(m[1].trim(), /^\d+$/, `${g.slug}: createParticlePool capacity must be positive integer, got: ${m[1]}`);
  }

  // Bottom clearance >= 66px for #kampai-snd floating sound toggle
  const padMatches = [...css.matchAll(/(?:padding-bottom|bottom)\s*:\s*(\d+)px/gi)].map((m) => Number(m[1]));
  assert.ok(padMatches.some((px) => px >= 66), `${g.slug}/style.css must reserve >= 66px bottom clearance for #kampai-snd`);

  // Evaluate config.js
  const cfgDom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  cfgDom.window.eval(cfgJs);
  const cfg = cfgDom.window.GAME_CONFIG;
  assert.ok(cfg && typeof cfg === 'object', `${g.slug}/config.js must define window.GAME_CONFIG`);
  assert.equal(cfg.SLUG, g.slug, `${g.slug}/config.js SLUG mismatch`);
  assert.ok(Array.isArray(cfg.GRADE_LEVELS) && cfg.GRADE_LEVELS.length > 0, `${g.slug}: GRADE_LEVELS required`);
  assert.ok(
    Array.isArray(cfg.INDICATORS) && cfg.INDICATORS.length > 0 && cfg.INDICATORS.every((c) => g.indicatorRe.test(String(c))),
    `${g.slug}: INDICATORS must contain valid OBEC codes`
  );
  assert.ok(Array.isArray(cfg.PACING_ACTS) && cfg.PACING_ACTS.length === 3, `${g.slug}: PACING_ACTS must have 3 tiers`);
  assert.ok(VALID_BGM_PRESETS.has(cfg.BGM_PRESET), `${g.slug}: invalid BGM_PRESET '${cfg.BGM_PRESET}'`);
  assert.equal(cfg.BGM_PRESET, g.expectedBgm, `${g.slug}: expected BGM_PRESET '${g.expectedBgm}'`);
  cfgDom.window.close();
}

// Verify legacy root waste-sort-cover.png also passes safe-top (used by migration 128 in Check 9b)
{
  const legacyWasteCover = resolve(ROOT, 'public/games/career/waste-sort-cover.png');
  assert.ok(existsSync(legacyWasteCover), 'legacy public/games/career/waste-sort-cover.png must remain');
  const legacyBand = await analyzeTopTitleBand(legacyWasteCover);
  assert.equal(legacyBand.risky, false, `legacy waste-sort-cover.png failed Check 9b safe-top: ${JSON.stringify(legacyBand)}`);
}

// 2. Domain dataset checks — tank-commander (solvable CT levels + 19 IT quizzes + 5 worksheet items)
{
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  dom.window.eval(read('public/games/tech/tank-commander/config.js'));
  dom.window.eval(read('public/games/tech/tank-commander/data.js'));
  const DATA = dom.window.GAME_DATA;
  assert.ok(Array.isArray(DATA.LEVELS) && DATA.LEVELS.length >= 12, 'tank-commander must have >= 12 CT levels');
  assert.ok(Array.isArray(DATA.QUIZ_BANK) && DATA.QUIZ_BANK.length >= 19, 'tank-commander must preserve all 19 quiz questions');
  assert.ok(Array.isArray(DATA.WORKSHEET_ITEMS) && DATA.WORKSHEET_ITEMS.length === 5, 'tank-commander must preserve 5 A4 worksheet items');

  const ids = new Set();
  const chapters = new Set();
  for (const lvl of DATA.LEVELS) {
    assert.ok(lvl.id && !ids.has(lvl.id), `duplicate/empty level id: ${JSON.stringify(lvl)}`);
    ids.add(lvl.id);
    chapters.add(lvl.chapter);
    assert.ok(typeof lvl.explain === 'string' && lvl.explain.trim().length >= 8, `missing Thai explain on ${lvl.id}`);
    assert.ok(Array.isArray(lvl.solution) && lvl.solution.length > 0, `missing solution on ${lvl.id}`);
    assert.ok(lvl.solution.length <= lvl.optimalSteps, `solution exceeds optimalSteps on ${lvl.id}`);
    const sim = DATA.simulatePlan(lvl, lvl.solution);
    assert.equal(sim.cleared, true, `tank-commander level ${lvl.id} solution failed simulation: ${JSON.stringify(sim)}`);
  }
  assert.equal(chapters.size, 4, 'tank-commander must span all 4 chapters');

  const qIds = new Set();
  for (const q of DATA.QUIZ_BANK) {
    assert.ok(q.id && !qIds.has(q.id), `duplicate quiz id: ${q.id}`);
    qIds.add(q.id);
    assert.ok(Array.isArray(q.choices) && q.choices.length === 4, `quiz ${q.id} must have 4 choices`);
    assert.ok(q.ans >= 0 && q.ans < 4, `quiz ${q.id} invalid ans`);
    assert.ok(typeof q.explain === 'string' && q.explain.trim().length >= 8, `missing explain on quiz ${q.id}`);
  }
  dom.window.close();
}

// 3. Domain dataset & viewport-invariant RNG checks — energy-rocket
{
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  dom.window.eval(read('public/games/science/energy-rocket/config.js'));
  dom.window.eval(read('public/games/science/energy-rocket/data.js'));
  const DATA = dom.window.GAME_DATA;
  assert.ok(Array.isArray(DATA.STAGES) && DATA.STAGES.length >= 8, 'energy-rocket must preserve >= 8 energy stages');

  const ids = new Set();
  for (const st of DATA.STAGES) {
    assert.ok(st.id && !ids.has(st.id), `duplicate/empty energy stage id: ${JSON.stringify(st)}`);
    ids.add(st.id);
    assert.ok(typeof st.name === 'string' && st.name.trim().length >= 4, `missing name on ${st.id}`);
    assert.ok(typeof st.fact === 'string' && st.fact.trim().length >= 8, `missing fact on ${st.id}`);
    assert.ok(typeof st.explain === 'string' && st.explain.trim().length >= 8, `missing explain on ${st.id}`);
    assert.ok(typeof st.answer === 'string' && st.answer.trim().length >= 2, `missing answer on ${st.id}`);
    assert.ok(Array.isArray(st.distractors) && st.distractors.length >= 3, `need >= 3 distractors on ${st.id}`);
  }

  const rngPhone = mulberry32(9911);
  const rngDesk = mulberry32(9911);
  const rDesk = DATA.generateRound(6, 4, rngDesk);
  const rDesk2 = DATA.generateRound(6, 4, mulberry32(9911));
  const rPhone = DATA.generateRound(6, 2, rngPhone);
  assert.deepEqual(rDesk, rDesk2, 'energy-rocket generator must be deterministic for equal seeds');
  assert.equal(rngPhone(), rngDesk(), 'energy-rocket RNG state must remain strictly synchronized across cap=2 and cap=4 viewports');
  for (let i = 0; i < rDesk.length; i++) {
    assert.equal(rPhone[i].id, rDesk[i].id, `energy-rocket stage ${i} must match across viewports`);
    assert.equal(rPhone[i].options.length, 2, 'narrow viewport energy-rocket must show <= 2 choices');
    assert.equal(new Set(rPhone[i].options).size, 2, 'energy-rocket phone options must be distinct');
    assert.ok(rPhone[i].options.includes(rPhone[i].answer), 'energy-rocket phone options must include answer');
    assert.equal(new Set(rDesk[i].options).size, 4, 'energy-rocket desktop options must be distinct');
  }

  // Narrow-viewport 2-choice answer slot balance (50%/50% without extra RNG draws)
  let slot0Count = 0;
  let totalQuestions = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const pRng = mulberry32(seed);
    const dRng = mulberry32(seed);
    const phoneRound = DATA.generateRound(6, 2, pRng);
    DATA.generateRound(6, 4, dRng);
    assert.equal(pRng(), dRng(), `energy-rocket seed ${seed}: RNG must stay strictly synchronized`);
    for (const q of phoneRound) {
      if (q.options[0] === q.answer) slot0Count += 1;
      totalQuestions += 1;
    }
  }
  const slot0Ratio = slot0Count / totalQuestions;
  assert.ok(
    slot0Ratio >= 0.35 && slot0Ratio <= 0.65,
    `energy-rocket cap=2 answer slot0 ratio out of balance: ${slot0Ratio.toFixed(3)} (${slot0Count}/${totalQuestions})`
  );
  dom.window.close();
}

// 4. Domain dataset checks — waste-sort (ALL 80 authentic PCD items across 4 official bins)
{
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously' });
  dom.window.eval(read('public/games/career/waste-sort/config.js'));
  dom.window.eval(read('public/games/career/waste-sort/data.js'));
  const CFG = dom.window.GAME_CONFIG;
  const DATA = dom.window.GAME_DATA;
  assert.ok(Array.isArray(DATA.BINS) && DATA.BINS.length === 4, 'waste-sort must have 4 official PCD bins');
  assert.deepEqual(
    Array.from(DATA.BINS.map((b) => b.key)),
    ['green', 'yellow', 'blue', 'red'],
    'waste-sort bins must cover green/yellow/blue/red'
  );
  assert.ok(Array.isArray(DATA.ITEMS) && DATA.ITEMS.length === 80, `waste-sort must preserve all 80 PCD items, got ${DATA.ITEMS?.length}`);

  const ids = new Set();
  const names = new Set();
  const counts = { green: 0, yellow: 0, blue: 0, red: 0 };
  for (const item of DATA.ITEMS) {
    assert.ok(item.id && !ids.has(item.id), `duplicate/empty waste id: ${JSON.stringify(item)}`);
    ids.add(item.id);
    assert.ok(item.th && !names.has(item.th), `duplicate/empty waste name: ${item.th}`);
    names.add(item.th);
    assert.ok(counts[item.bin] !== undefined, `invalid bin '${item.bin}' on ${item.th}`);
    counts[item.bin] += 1;
    assert.ok(typeof item.explain === 'string' && item.explain.trim().length >= 8, `missing explain on ${item.th}`);
    assert.ok(typeof item.emoji === 'string' && item.emoji.trim().length >= 1, `missing emoji on ${item.th}`);
  }
  assert.deepEqual(counts, { green: 20, yellow: 20, blue: 20, red: 20 }, 'each PCD bin must have 20 items');

  // Conveyor traversal time >= 5s across all 3 acts
  for (const act of CFG.PACING_ACTS) {
    assert.ok(act.beltMs >= 5000, `waste-sort act ${act.act} beltMs must be >= 5000ms, got ${act.beltMs}`);
  }
  dom.window.close();
}

// 5. Runtime JSDOM harness for all 3 games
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
  win.scrollTo = noop;

  const submits = [];
  const reports = [];
  let beginRoundCalls = 0;
  let handsStopCalls = 0;
  let handsStartResolve = null;
  let drawSkeletonCalls = 0;
  const mockHandsState = {
    mode: 'tap',
    leftHand: { x: 0.2, y: 0.5, active: false },
    rightHand: { x: 0.8, y: 0.5, active: false },
    leftLandmarks: null,
    rightLandmarks: null,
    receivedOnHands: false,
  };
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
      setSlug() { return this; },
      beginRound() { beginRoundCalls += 1; return this; },
      onReady(cb) { if (typeof cb === 'function') cb(this); },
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
        click() {}, streak() {}, powerup() {}, hit() {},
        speak() {}, stopSpeak() {},
        fxFlash() { throw new Error('fxFlash must not be called'); },
      },
    };
    win.eval(read('public/games/kampai-juice.js'));
    win.eval(read('public/games/engine/mastery-loop.js'));
    if (gameDir.includes('tank-commander')) {
      win.eval(read('public/games/kampai-phaser.js'));
    }
    if (gameDir.includes('energy-rocket')) {
      win.eval(read('public/games/kampai-net.js'));
      win.KampaiHands = {
        create(opts) {
          if (opts && typeof opts.onHands === 'function') mockHandsState.receivedOnHands = true;
          return {
            start() {
              return new Promise((res) => {
                handsStartResolve = () => {
                  mockHandsState.mode = 'camera';
                  if (opts && opts.onStatus) opts.onStatus('camera-on');
                  res(true);
                };
              });
            },
            stop() {
              mockHandsState.mode = 'stopped';
              handsStopCalls += 1;
            },
            collectHitProbes() { return []; },
            drawSkeleton() { drawSkeletonCalls += 1; },
            get mode() { return mockHandsState.mode; },
            get leftHand() { return mockHandsState.leftHand; },
            get rightHand() { return mockHandsState.rightHand; },
            get leftLandmarks() { return mockHandsState.leftLandmarks; },
            get rightLandmarks() { return mockHandsState.rightLandmarks; },
          };
        },
      };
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

  const errors = [];
  win.addEventListener('error', (ev) => errors.push(ev.error || ev.message || 'unknown error'));
  for (const s of [...win.document.querySelectorAll('script:not([src])')]) {
    win.eval(s.textContent);
  }
  win.eval(read(`${gameDir}/config.js`));
  win.eval(read(`${gameDir}/data.js`));
  win.eval(read(`${gameDir}/game.js`));

  return {
    dom,
    win,
    errors,
    submits,
    reports,
    vsState,
    mockHandsState,
    getBeginRoundCalls: () => beginRoundCalls,
    getHandsStopCalls: () => handsStopCalls,
    getDrawSkeletonCalls: () => drawSkeletonCalls,
    resolveHandsStart: () => { if (handsStartResolve) handsStartResolve(); },
  };
}

for (const g of GAMES) {
  // Standalone fallback stubs test
  {
    const ctx = createGameDom(g.dir, { withMocks: false });
    assert.ok(ctx.win.KAMPAI, `${g.slug}: missing standalone KAMPAI fallback`);
    assert.ok(ctx.win.KampaiVersus, `${g.slug}: missing standalone KampaiVersus fallback`);
    ctx.win.document.querySelector('[data-kampai-action="start"]')?.click();
    ctx.win.document.querySelector('[data-kampai-action="finish-test"]')?.click();
    assert.equal(ctx.errors.length, 0, `${g.slug}: standalone mode threw errors: ${ctx.errors.map(String).join('; ')}`);
    ctx.dom.window.close();
  }

  // Solo submit once
  {
    const ctx = createGameDom(g.dir, { withMocks: true });
    ctx.win.document.querySelector('[data-kampai-action="start"]')?.click();
    assert.ok(ctx.getBeginRoundCalls() >= 1, `${g.slug}: solo start must call KAMPAI.beginRound()`);
    ctx.win.document.querySelector('[data-kampai-action="finish-test"]')?.click();
    assert.equal(ctx.submits.length, 1, `${g.slug}: solo finish must call submitScore exactly once`);
    ctx.dom.window.close();
  }

  // Competitive versus single-submission handoff + hidden solo timer
  {
    const ctx = createGameDom(g.dir, { withMocks: true });
    ctx.vsState.mode = 'online';
    ctx.vsState.inRound = true;
    ctx.vsState.hooks.onPlay({ mode: 'online', rng: mulberry32(1234), player: null });
    const timerEl = ctx.win.document.getElementById(g.timerHideId);
    assert.ok(timerEl && timerEl.hidden, `${g.slug}: local solo timer #${g.timerHideId} must be hidden in online mode`);
    ctx.win.document.querySelector('[data-kampai-action="finish-test"]')?.click();
    assert.equal(ctx.vsState.finishCalls, 1, `${g.slug}: online finish must call vs.finish()`);
    assert.equal(ctx.submits.length, 0, `${g.slug}: online early finish must NOT call solo submitScore`);
    ctx.dom.window.close();
  }

  // Competitive versus external onEnd() expiry -> ZERO solo submitScore
  {
    const ctx = createGameDom(g.dir, { withMocks: true });
    ctx.vsState.mode = 'online';
    ctx.vsState.inRound = true;
    ctx.vsState.hooks.onPlay({ mode: 'online', rng: mulberry32(1234), player: null });
    ctx.vsState.hooks.onEnd();
    assert.equal(ctx.submits.length, 0, `${g.slug}: online onEnd() expiry must NOT call solo submitScore`);
    ctx.dom.window.close();
  }
}

// 6. tank-commander specific: valid sequence clears level w/ 1-3 stars; invalid highlights bug step + Thai trace
{
  const ctx = createGameDom('public/games/tech/tank-commander', { withMocks: true });
  ctx.vsState.mode = 'local';
  ctx.vsState.inRound = true;
  ctx.vsState.hooks.onPlay({ mode: 'local', rng: mulberry32(777), player: 'P1' });
  const api = ctx.win.KAMPAI_GAME;
  const lvl = api.getCurrentLevel();
  assert.ok(lvl && Array.isArray(lvl.solution), 'tank-commander must expose getCurrentLevel()');

  // Invalid sequence: run right into a wall or stop short without clearing
  api.loadQueue(['shoot']);
  const failRes = api.executeQueueSync();
  assert.equal(failRes.cleared, false, 'tank-commander invalid sequence must fail');
  assert.ok(typeof failRes.failIndex === 'number' && failRes.failIndex >= 0, 'invalid sequence must report failIndex');
  assert.ok(typeof failRes.reason === 'string' && failRes.reason.length >= 6, 'invalid sequence must include Thai bug trace');
  const bugChip = ctx.win.document.querySelector('.cmd-block-chip.bug');
  assert.ok(bugChip, 'invalid sequence must highlight failing .cmd-block-chip.bug');

  // Valid sequence clears level and awards 1-3 efficiency stars + reports to vs
  api.loadQueue(lvl.solution);
  const okRes = api.executeQueueSync();
  assert.equal(okRes.cleared, true, 'tank-commander valid solution must clear level');
  assert.ok(okRes.stars >= 1 && okRes.stars <= 3, 'stars must be 1-3');
  assert.ok(ctx.reports.length >= 1, 'tank-commander must call vs.report on level clear');

  // Fix Round 1: levelClearing blocks re-running / double-scoring during transition
  const scoreAfterClear = api.getScore();
  ctx.win.document.getElementById('btnCmdRun')?.click();
  const reRunRes = api.executeQueueSync();
  assert.equal(reRunRes.cleared, false, 're-run during levelClearing must be blocked');
  assert.equal(api.getScore(), scoreAfterClear, 're-run during levelClearing must NOT double-score');

  // Fix Round 1: #btnQuiz hidden & disabled in competitive mode
  const btnQuiz = ctx.win.document.getElementById('btnQuiz');
  assert.ok(btnQuiz && btnQuiz.hidden && btnQuiz.disabled, 'tank-commander #btnQuiz must be hidden & disabled in competitive mode');
  ctx.dom.window.close();

  // Fix Round 1: solo quiz awards bonus at most ONCE per question ID
  const soloCtx = createGameDom('public/games/tech/tank-commander', { withMocks: true });
  soloCtx.win.document.querySelector('[data-kampai-action="start"]')?.click();
  const qBank = soloCtx.win.GAME_DATA.QUIZ_BANK;
  soloCtx.win.KAMPAI_GAME.openQuiz(true);
  soloCtx.win.document.querySelectorAll('#quizChoices .quiz-choice')[qBank[0].ans]?.click();
  const scoreOnce = soloCtx.win.KAMPAI_GAME.getScore();
  assert.ok(scoreOnce > 0, 'solo quiz correct answer should award bonus once');
  soloCtx.win.KAMPAI_GAME.openQuiz(true);
  soloCtx.win.document.querySelectorAll('#quizChoices .quiz-choice')[qBank[0].ans]?.click();
  assert.equal(soloCtx.win.KAMPAI_GAME.getScore(), scoreOnce, 'answering same quiz question twice must NOT farm bonus');
  soloCtx.dom.window.close();
}

// 7. energy-rocket specific: zero-camera tap fallback, !o.me + o.v rival strip, shared score axis, pull-based KampaiHands, vs.leave() on destroy, beginRound once
{
  const erJs = read('public/games/science/energy-rocket/game.js');
  assert.doesNotMatch(erJs, /onHands\s*:/, 'energy-rocket must not pass dead onHands callback to KampaiHands');
  assert.match(erJs, /state\.score\s*\/\s*railMax/, 'energy-rocket orbital rail must use shared score axis');

  const ctx = createGameDom('public/games/science/energy-rocket', { withMocks: true });
  ctx.vsState.mode = 'online';
  ctx.vsState.inRound = true;
  ctx.vsState.opponents = [
    { id: 'me', name: 'ตัวเอง', v: 999, me: true },
    { id: 'r1', name: 'เอ', v: 420, me: false },
    { id: 'r2', name: 'บี', v: 310, me: false },
  ];
  ctx.vsState.hooks.onPlay({ mode: 'online', rng: mulberry32(4321), player: null });
  assert.equal(ctx.getBeginRoundCalls(), 1, 'energy-rocket must call KAMPAI.beginRound() once per round');
  const pushBtn = ctx.win.document.getElementById('pushBtn');
  assert.ok(pushBtn, 'energy-rocket must have zero-camera #pushBtn');
  for (let i = 0; i < 3; i++) pushBtn.click();
  ctx.win.KAMPAI_GAME.refreshRivals();
  const stripText = ctx.win.document.getElementById('rivalStrip')?.textContent || '';
  assert.ok(stripText.includes('เอ') && stripText.includes('420'), `rival strip should show opponent o.v, got: ${stripText}`);
  assert.ok(!stripText.includes('ตัวเอง'), 'rival strip must filter out !o.me');

  // Pull-based KampaiHands test: camera on -> wave hand -> charge rises & drawSkeleton called
  ctx.win.document.getElementById('btnCamera')?.click();
  ctx.resolveHandsStart();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(ctx.mockHandsState.receivedOnHands, false, 'KampaiHands must not receive dead onHands option');
  const chargeBefore = ctx.win.KAMPAI_GAME.getCharge();
  ctx.mockHandsState.leftHand = { x: 0.25, y: 0.5, active: true };
  ctx.mockHandsState.leftLandmarks = [{ x: 0.25, y: 0.5 }];
  ctx.win.KAMPAI_GAME.pollHandsFrame(); // baseline sample
  ctx.mockHandsState.leftHand = { x: 0.45, y: 0.5, active: true };
  ctx.win.KAMPAI_GAME.pollHandsFrame(); // delta 0.20 -> adds charge
  assert.ok(ctx.win.KAMPAI_GAME.getCharge() > chargeBefore, 'pull-based hand movement must increase rocket charge');
  assert.ok(ctx.getDrawSkeletonCalls() >= 1, 'pull-based KampaiHands must invoke drawSkeleton');

  // destroy() calls vs.leave(false) AND stops camera
  ctx.win.KAMPAI_GAME.destroy();
  assert.ok(ctx.getHandsStopCalls() >= 1, 'energy-rocket destroy() must stop camera');
  assert.ok(ctx.vsState.leaveCalls >= 1, 'energy-rocket destroy() mid-match must call vs.leave(false)');
  ctx.dom.window.close();

  // Async camRequestId race guard: finish before camera start resolves
  const raceCtx = createGameDom('public/games/science/energy-rocket', { withMocks: true });
  raceCtx.vsState.mode = 'online';
  raceCtx.vsState.inRound = true;
  raceCtx.vsState.hooks.onPlay({ mode: 'online', rng: mulberry32(4321), player: null });
  raceCtx.win.document.getElementById('btnCamera')?.click();
  raceCtx.win.document.querySelector('[data-kampai-action="finish-test"]')?.click();
  raceCtx.resolveHandsStart();
  await new Promise((r) => setTimeout(r, 10));
  assert.ok(raceCtx.getHandsStopCalls() >= 1, 'energy-rocket must stop stale camera on race finish');
  raceCtx.dom.window.close();
}

// 8. waste-sort specific: wrong bin shows explain & re-queues in solo, maxRetries: 0 in competitive
{
  // Solo: wrong bin shows explain & re-queues
  const soloCtx = createGameDom('public/games/career/waste-sort', { withMocks: true });
  soloCtx.win.document.querySelector('[data-kampai-action="start"]')?.click();
  const firstItem = soloCtx.win.KAMPAI_GAME.getCurrentItem();
  const wrongBin = ['green', 'yellow', 'blue', 'red'].find((k) => k !== firstItem.bin);
  const res = soloCtx.win.KAMPAI_GAME.debugSort(wrongBin);
  assert.equal(res.correct, false, 'wrong bin must be marked incorrect');
  assert.equal(res.reQueued, true, 'solo wrong bin must re-queue item for mastery');
  const explainText = soloCtx.win.document.getElementById('explainBanner')?.textContent || '';
  assert.ok(explainText.includes(firstItem.explain), `wrong bin must display item explain, got: ${explainText}`);
  soloCtx.dom.window.close();

  // Competitive: maxRetries: 0 (no re-queue!)
  const vsCtx = createGameDom('public/games/career/waste-sort', { withMocks: true });
  vsCtx.vsState.mode = 'online';
  vsCtx.vsState.inRound = true;
  vsCtx.vsState.hooks.onPlay({ mode: 'online', rng: mulberry32(888), player: null });
  const vsItem = vsCtx.win.KAMPAI_GAME.getCurrentItem();
  const vsWrong = ['green', 'yellow', 'blue', 'red'].find((k) => k !== vsItem.bin);
  const vsRes = vsCtx.win.KAMPAI_GAME.debugSort(vsWrong);
  assert.equal(vsRes.reQueued, false, 'competitive wrong bin must NOT re-queue (maxRetries: 0)');
  vsCtx.dom.window.close();
}

console.log('PASS: phase4-stem-flagships (all static, dataset, safe-top, AR race, mastery, and KampaiVersus checks)');
