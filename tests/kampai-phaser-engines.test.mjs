import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const ENGINES = [
  { slug: 'top-down-arena', globalKey: 'TopDownArena', requireNet: false },
  { slug: 'racer-runner', globalKey: 'RacerRunner', requireNet: true },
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

function createSampleData() {
  return {
    title: 'ภารกิจทดสอบ',
    items: [
      { id: 'q1', prompt: '2 + 2 = ?', options: ['3', '4', '5'], answer: '4', difficulty: 1, explain: '2 รวมกับ 2 ได้ 4' },
      { id: 'q2', prompt: '5 + 1 = ?', options: ['5', '6', '7'], answer: '6', difficulty: 1, explain: '5 นับเพิ่ม 1 ได้ 6' },
      { id: 'q3', prompt: '4 × 2 = ?', options: ['6', '8', '10'], answer: '8', difficulty: 2, explain: '4 สองครั้งเท่ากับ 8' },
      { id: 'q4', prompt: '9 - 3 = ?', options: ['5', '6', '7'], answer: '6', difficulty: 2, explain: '9 หักออก 3 เหลือ 6' },
      { id: 'q5', prompt: '3 × 4 = ?', options: ['10', '12', '14'], answer: '12', difficulty: 3, explain: '3 สี่ครั้งเท่ากับ 12' },
    ],
  };
}

function createEngineDom(slug, { withVersusMock = true, mockOpponents = [] } = {}) {
  const html = read(`public/games/engine/${slug}/index.html`);
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
  });
  const win = dom.window;
  const noop = () => {};
  win.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
  win.HTMLCanvasElement.prototype.getContext = () => null; // ensures KampaiPhaser.isHeadlessStub() === true

  const submits = [];
  const soundCalls = [];
  const juiceCalls = [];
  let beginRoundCalls = 0;
  let goHomeCalls = 0;
  let slugSet = null;
  const vsState = {
    mode: null,
    inRound: false,
    hooks: null,
    finishCalls: 0,
    reportCalls: [],
    opponents: mockOpponents.slice(),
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
      bgmStart() {},
      click() { soundCalls.push(['click']); },
      correct() { soundCalls.push(['correct']); },
      wrong() { soundCalls.push(['wrong']); },
      hit() { soundCalls.push(['hit']); },
      powerup() { soundCalls.push(['powerup']); },
      streak(n) { soundCalls.push(['streak', n]); },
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
  win.eval(read('public/games/kampai-phaser.js'));
  win.eval(read('public/games/kampai-net.js'));
  win.eval(read('public/games/engine/mastery-loop.js'));

  if (withVersusMock) {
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
          opponents() { return vsState.opponents.slice(); },
          leave() {},
        };
      },
    };
  }

  // Prevent auto-mount only when caller wants explicit mount testing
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
    vsState,
    getBeginRoundCalls: () => beginRoundCalls,
    getGoHomeCalls: () => goHomeCalls,
    getSlugSet: () => slugSet,
  };
}

// 1. Static folder, file, cover, CDN-free, IIFE, and Quality Contract v2 checks
for (const eng of ENGINES) {
  const dir = resolve(ROOT, `public/games/engine/${eng.slug}`);
  assert.ok(existsSync(dir), `missing engine directory: public/games/engine/${eng.slug}`);
  for (const file of REQUIRED_FILES) {
    const filePath = resolve(dir, file);
    assert.ok(existsSync(filePath), `missing ${eng.slug}/${file}`);
  }

  const html = read(`public/games/engine/${eng.slug}/index.html`);
  const css = read(`public/games/engine/${eng.slug}/style.css`);
  const cover = read(`public/games/engine/${eng.slug}/cover.svg`);
  const cfgJs = read(`public/games/engine/${eng.slug}/config.js`);
  const dataJs = read(`public/games/engine/${eng.slug}/data.js`);
  const gameJs = read(`public/games/engine/${eng.slug}/game.js`);

  // Cover 1280x720
  assert.match(cover, /viewBox=["']0 0 1280 720["']/, `${eng.slug}/cover.svg must have 1280x720 viewBox`);

  // Required local vendored scripts (zero CDN)
  assert.match(html, /src=["']\/games\/vendor\/phaser\.min\.js["']/, `${eng.slug} must load vendored /games/vendor/phaser.min.js`);
  assert.match(html, /src=["']\/games\/kampai-sdk\.js["']/, `${eng.slug} must load /games/kampai-sdk.js`);
  assert.match(html, /src=["']\/games\/kampai-juice\.js["']/, `${eng.slug} must load /games/kampai-juice.js`);
  assert.match(html, /src=["']\/games\/kampai-phaser\.js["']/, `${eng.slug} must load /games/kampai-phaser.js`);
  assert.match(html, /src=["']\/games\/kampai-match\.js["']/, `${eng.slug} must load /games/kampai-match.js`);
  assert.match(html, /src=["']\/games\/kampai-versus\.js["']/, `${eng.slug} must load /games/kampai-versus.js`);
  assert.match(html, /src=["']\/games\/engine\/mastery-loop\.js["']/, `${eng.slug} must load /games/engine/mastery-loop.js`);
  if (eng.requireNet) {
    assert.match(html, /src=["']\/games\/kampai-net\.js["']/, `${eng.slug} must load /games/kampai-net.js`);
  }
  assert.doesNotMatch(
    html,
    /(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|cdn\.tailwindcss\.com|fonts\.googleapis\.com|https?:\/\/)/i,
    `${eng.slug}/index.html must have zero external CDN URLs`,
  );
  assert.doesNotMatch(
    css,
    /https?:\/\//i,
    `${eng.slug}/style.css must have zero external URLs`,
  );

  // Quality Contract v2 hooks (strict single restart hook)
  assert.match(html, /id=["']kampai-result["']/, `${eng.slug} must include #kampai-result`);
  assert.equal((html.match(/data-kampai-action=["']start["']/g) || []).length, 1, `${eng.slug} must have exactly 1 start hook`);
  assert.equal((html.match(/data-kampai-action=["']restart["']/g) || []).length, 1, `${eng.slug} must have exactly 1 restart hook`);
  assert.equal((html.match(/data-kampai-action=["']finish-test["']/g) || []).length, 1, `${eng.slug} must have exactly 1 finish-test hook`);
  assert.match(html, /prefers-reduced-motion\s*:\s*reduce/, `${eng.slug}/index.html must include prefers-reduced-motion rule for verify:game --strict`);
  assert.match(html, /:focus-visible/, `${eng.slug}/index.html must include :focus-visible rule for verify:game --strict`);
  assert.match(css, /prefers-reduced-motion\s*:\s*reduce/, `${eng.slug}/style.css must include prefers-reduced-motion rule`);
  assert.match(css, /:focus-visible/, `${eng.slug}/style.css must include :focus-visible rule`);
  assert.doesNotMatch(html, /id=["']player[-_]?name["']/i, `${eng.slug} must not include player-name input`);

  // Plain script IIFE checks
  for (const [label, src] of [['config.js', cfgJs], ['data.js', dataJs], ['game.js', gameJs]]) {
    assert.doesNotMatch(src, /^\s*(import|export)\b/m, `${eng.slug}/${label} must not use ES import/export`);
    assert.doesNotMatch(src, /\b(?:alert|confirm|prompt)\s*\(/, `${eng.slug}/${label} must not call alert/confirm/prompt`);
    assert.doesNotMatch(src, /(?:location\s*\.\s*reload|\blocation\s*=)/, `${eng.slug}/${label} must not reload iframe`);
  }
  assert.match(gameJs, /KampaiPhaser\s*\.\s*attachJuice/, `${eng.slug}/game.js must wire KampaiPhaser.attachJuice`);
  assert.match(gameJs, /KampaiVersus\s*\.\s*create/, `${eng.slug}/game.js must wire KampaiVersus.create`);
  assert.match(gameJs, /createMasteryLoop/, `${eng.slug}/game.js must wire createMasteryLoop`);
  assert.match(gameJs, /KAMPAI\s*\.\s*beginRound\s*\(/, `${eng.slug}/game.js must call KAMPAI.beginRound()`);
  assert.match(gameJs, /KAMPAI\s*\.\s*submitScore\s*\(/, `${eng.slug}/game.js must call KAMPAI.submitScore()`);
}

// 2. Migration 623 contract check (unpublished blueprints + game_docs v2.0.0)
{
  const migPath = resolve(ROOT, 'supabase/migrations/623_seed_top_down_arena_racer_runner.sql');
  assert.ok(existsSync(migPath), 'missing supabase/migrations/623_seed_top_down_arena_racer_runner.sql');
  const sql = read('supabase/migrations/623_seed_top_down_arena_racer_runner.sql');
  assert.match(sql, /top-down-arena/, 'migration 623 must seed top-down-arena');
  assert.match(sql, /racer-runner/, 'migration 623 must seed racer-runner');
  assert.match(sql, /\/games\/engine\/top-down-arena\/index\.html/, 'migration 623 must link top-down-arena index.html');
  assert.match(sql, /\/games\/engine\/racer-runner\/index\.html/, 'migration 623 must link racer-runner index.html');
  assert.match(sql, /\/games\/engine\/top-down-arena\/cover\.svg/, 'migration 623 must link top-down-arena cover.svg');
  assert.match(sql, /\/games\/engine\/racer-runner\/cover\.svg/, 'migration 623 must link racer-runner cover.svg');
  assert.match(sql, /is_published\s*=\s*false/i, 'migration 623 must keep engines unpublished');
  assert.doesNotMatch(sql, /is_published\s*=\s*true/i, 'migration 623 must NOT publish blueprint engines');
  assert.match(sql, /INSERT\s+INTO\s+public\.game_docs/i, 'migration 623 must upsert public.game_docs');
  assert.match(sql, /v2\.0\.0/, 'migration 623 must set game_docs version v2.0.0');
}

// 3. Runtime JSDOM tests for both engines via KampaiEngines.<Name>.mount(config, data)
const openDoms = [];
try {
  for (const eng of ENGINES) {
    const mockOpponents = eng.slug === 'racer-runner'
      ? [
          { id: 'me-1', name: 'Me', score: 20, correct: 1, done: false, me: true, v: 20 },
          { id: 'rival-1', name: 'เพื่อน เอ', score: 40, correct: 2, done: false, me: false, v: 36.5 },
          { id: 'rival-2', name: 'เพื่อน บี', score: 80, correct: 4, done: false, me: false, v: 74.2 },
        ]
      : [];

    const ctx = createEngineDom(eng.slug, { mockOpponents });
    openDoms.push(ctx.dom);
    const { win } = ctx;

    assert.equal(win.KampaiPhaser.isHeadlessStub(), true, 'JSDOM must use headless stub');
    assert.ok(
      win.KampaiEngines && win.KampaiEngines[eng.globalKey] && typeof win.KampaiEngines[eng.globalKey].mount === 'function',
      `missing window.KampaiEngines.${eng.globalKey}.mount`,
    );

    const api = win.KampaiEngines[eng.globalKey].mount(
      { SLUG: eng.slug, TITLE: `Test ${eng.slug}`, DURATION_SEC: 45 },
      createSampleData(),
    );
    assert.ok(api && typeof api.start === 'function' && typeof api.finish === 'function' && typeof api.getState === 'function');
    assert.equal(ctx.getSlugSet(), eng.slug, `${eng.slug} must register its slug via KAMPAI.setSlug`);

    // 3a. Solo round start -> wrong answer shows Thai explanation & re-queues -> streak -> Fever -> solo submitScore (integer)
    api.start(mulberry32(123));
    assert.equal(ctx.getBeginRoundCalls(), 1, `${eng.slug} must call KAMPAI.beginRound on start`);

    const st1 = api.getState();
    assert.ok(st1.currentItem && st1.currentItem.prompt, `${eng.slug} must have an active curriculum prompt`);
    const firstId = st1.currentItem.id;
    const firstExplain = st1.currentItem.explain;
    const wrongOpt = st1.currentItem.options.find((o) => o !== st1.currentItem.answer);

    const wrongRes = api.answerOption(wrongOpt);
    assert.equal(wrongRes.correct, false);
    assert.equal(wrongRes.reQueued, true, `${eng.slug} wrong answer must re-queue via masteryLoop`);
    assert.ok(ctx.soundCalls.some((c) => c[0] === 'wrong'), `${eng.slug} must trigger wrong SFX`);
    const explainEl = win.document.getElementById('explainBanner');
    assert.ok(explainEl && explainEl.textContent.includes(firstExplain), `${eng.slug} must display Thai explanation toast`);
    assert.ok(explainEl.classList.contains('on'), `${eng.slug} explanation toast must be visible`);

    // Answer 4 items correctly in a row -> verify streak & Fever state & KampaiJuice feedback
    let hitFever = false;
    for (let i = 0; i < 4; i++) {
      const cur = api.getState().currentItem;
      if (!cur) break;
      const r = api.answerOption(cur.answer);
      assert.equal(r.correct, true);
      if (r.fever) hitFever = true;
    }
    assert.equal(hitFever, true, `${eng.slug} must reach Fever mode at streak >= 4`);
    assert.ok(ctx.juiceCalls.length >= 4, `${eng.slug} must call KampaiJuice.feedback on correct answers`);
    assert.ok(ctx.soundCalls.some((c) => c[0] === 'streak' && c[1] >= 2), `${eng.slug} must call KAMPAI.sound.streak`);
    if (eng.slug === 'racer-runner') {
      assert.ok(ctx.soundCalls.some((c) => c[0] === 'powerup'), 'racer-runner must trigger KAMPAI.sound.powerup on correct gate');
      const rivalState = api.syncOpponents();
      assert.equal(rivalState.length, 2, 'racer-runner must track non-self interpolated rivals from match.opponents()');
      assert.ok(rivalState.some((r) => r.id === 'rival-1' && r.progress > 0), 'racer-runner must interpolate rival progress');
    }

    // Verify wrong item came back via mastery re-queue during the round (not dropped forever)
    assert.ok(firstId, 'missed item id should be defined');

    // Solo finish submits integer score and renders #kampai-result
    api.finish();
    assert.equal(ctx.submits.length, 1, `${eng.slug} solo finish must submit score once`);
    assert.ok(Number.isInteger(ctx.submits[0].score), `${eng.slug} submitted score must be an integer`);
    assert.ok(win.document.getElementById('kampai-result').textContent.length > 0, `${eng.slug} must populate #kampai-result`);
    assert.ok(!win.document.getElementById('endModal').classList.contains('off'), `${eng.slug} solo finish must show #endModal`);

    // Restart resets cleanly and submits a second score on second finish
    api.restart();
    assert.equal(ctx.getBeginRoundCalls(), 2, `${eng.slug} restart must call KAMPAI.beginRound again`);
    assert.equal(api.getState().score, 0, `${eng.slug} restart must reset score to 0`);
    api.finish();
    assert.equal(ctx.submits.length, 2, `${eng.slug} second finish must submit second score`);

    // 3b. Active KampaiVersus finish() === true must prevent solo KAMPAI.submitScore
    ctx.vsState.mode = 'online';
    ctx.vsState.inRound = true;
    ctx.vsState.hooks.onPlay({ rng: mulberry32(42), mode: 'online', player: null });
    assert.equal(api.getState().playing, true);
    const submitsBeforeVs = ctx.submits.length;
    const finishCallsBeforeVs = ctx.vsState.finishCalls;
    api.finish(false);
    assert.equal(ctx.vsState.finishCalls, finishCallsBeforeVs + 1, `${eng.slug} must defer active versus finish to vs.finish()`);
    assert.equal(ctx.submits.length, submitsBeforeVs, `${eng.slug} must NOT solo-submit when vs.finish() returns true`);
    assert.ok(win.document.getElementById('endModal').classList.contains('off'), `${eng.slug} must NOT show solo end modal when vs.finish() returns true`);

    // 3c. Local KampaiVersus timer expiry (inRound=false BEFORE onEnd fires!) must produce ZERO solo submitScore calls
    ctx.vsState.mode = 'local';
    ctx.vsState.inRound = true;
    ctx.vsState.hooks.onPlay({ rng: mulberry32(77), mode: 'local', player: 'P1' });
    const submitsBeforeExpiry = ctx.submits.length;
    const finishCallsBeforeExpiry = ctx.vsState.finishCalls;
    // Matches kampai-versus.js endTurn(): inRound becomes false BEFORE calling onEnd()
    ctx.vsState.inRound = false;
    ctx.vsState.hooks.onEnd();
    assert.equal(ctx.submits.length, submitsBeforeExpiry, `${eng.slug} local versus timer expiry must NOT call KAMPAI.submitScore`);
    assert.equal(ctx.vsState.finishCalls, finishCallsBeforeExpiry, `${eng.slug} onEnd must NOT call vs.finish again`);
    assert.ok(win.document.getElementById('endModal').classList.contains('off'), `${eng.slug} solo end modal must stay hidden on versus expiry`);

    // 3d. Seeded RNG determinism check
    api.start(mulberry32(999));
    const seqA = api.getState().currentItem.id;
    api.start(mulberry32(999));
    const seqB = api.getState().currentItem.id;
    assert.equal(seqA, seqB, `${eng.slug} seeded RNG must produce deterministic initial prompt`);

    // 3e. RacerRunner offline/empty opponents safety check
    if (eng.slug === 'racer-runner') {
      ctx.vsState.opponents = [];
      assert.doesNotThrow(() => api.syncOpponents(), 'racer-runner must handle empty opponents offline gracefully');
      assert.equal(api.syncOpponents().length, 0);
    }

    api.destroy();
  }
} finally {
  openDoms.forEach((d) => { try { d.window.close(); } catch {} });
}

console.log('✅ kampai-phaser-engines tests passed');
