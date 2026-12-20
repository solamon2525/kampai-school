import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const enginePath = resolve(ROOT, 'public/games/engine/mastery-loop.js');

// Read engine source (Step 2 RED should fail with ENOENT before implementation exists)
const engineSrc = readFileSync(enginePath, 'utf8');

// Zero ES import/export syntax allowed in plain <script> IIFE files under public/games/
assert.doesNotMatch(
  engineSrc,
  /(^|\s)(import|export)\s+/m,
  'mastery-loop.js must not use ES import/export syntax',
);

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost/',
  runScripts: 'dangerously',
});
dom.window.eval(engineSrc);

assert.equal(
  typeof dom.window.KampaiEngines?.createMasteryLoop,
  'function',
  'window.KampaiEngines.createMasteryLoop must be a function',
);

function mulberry32(a) {
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const toArr = (arr) => {
  assert.ok(Array.isArray(arr), 'expected an array');
  return Array.from(arr);
};
const toObj = (obj) => {
  assert.equal(typeof obj, 'object');
  assert.ok(obj !== null);
  return { ...obj, ...(Array.isArray(obj.missedIds) ? { missedIds: toArr(obj.missedIds) } : {}) };
};

function makeItems() {
  return Array.from({ length: 10 }, (_, i) => ({
    id: `q${i}`,
    prompt: `P${i}`,
    answer: `A${i}`,
    explain: `Because ${i}`,
    difficulty: i < 3 ? 1 : i < 7 ? 2 : 3,
    indicatorCode: `TH1.${i}`,
    extra: { tag: `tag-${i}` },
  }));
}

function drain(loop, answerFn = () => true, maxSteps = 100) {
  const seen = [];
  const results = [];
  for (let step = 0; step < maxSteps; step++) {
    const it = loop.next();
    if (!it) break;
    seen.push(it);
    results.push(loop.record(it.id, answerFn(it, step)));
  }
  return { seen, results };
}

// 1. Brief contract: deterministic across identical seeds + Act 1 pulls difficulty 1
{
  const items = makeItems();
  const loopA = dom.window.KampaiEngines.createMasteryLoop({
    items,
    rng: mulberry32(42),
    maxRetries: 2,
  });
  const loopB = dom.window.KampaiEngines.createMasteryLoop({
    items,
    rng: mulberry32(42),
    maxRetries: 2,
  });
  const firstA = loopA.next();
  const firstB = loopB.next();
  assert.equal(firstA.id, firstB.id);
  assert.equal(firstA.difficulty, 1, 'Act 1 warm-up must pull difficulty 1 first');
  assert.equal(firstA._isRetry, false);
  assert.equal(firstA.act, 1);
  assert.equal(firstA.indicatorCode, 'TH1.' + firstA.id.slice(1));
  assert.deepEqual(firstA.extra, { tag: 'tag-' + firstA.id.slice(1) });

  // Full sequence determinism
  const seqA = [firstA.id, ...drain(loopA).seen.map((x) => x.id)];
  const seqB = [firstB.id, ...drain(loopB).seen.map((x) => x.id)];
  assert.deepEqual(seqA, seqB, 'identical seeds must produce identical full round order');

  // Wrong answer re-queues item up to maxRetries=2 then stops (no infinite loop)
  const loopRetry = dom.window.KampaiEngines.createMasteryLoop({
    items,
    rng: mulberry32(42),
    maxRetries: 2,
  });
  const first = loopRetry.next();
  const r1 = loopRetry.record(first.id, false);
  assert.equal(r1.reQueued, true);
  assert.equal(r1.explanation, first.explain);
  assert.equal(r1.streak, 0);
  assert.equal(r1.fever, false);
  assert.equal(r1.act, 1);
  assert.equal(r1.masteryPct, 0);

  let seenAgain = 0;
  const appearanceIndices = [0];
  let idx = 1;
  for (let step = 0; step < 30; step++) {
    const it = loopRetry.next();
    if (!it) break;
    if (it.id === first.id) {
      seenAgain++;
      assert.equal(it._isRetry, true, 're-queued item must set _isRetry: true');
      appearanceIndices.push(idx);
      const res = loopRetry.record(it.id, false);
      assert.equal(
        res.reQueued,
        seenAgain < 2,
        'reQueued must be true until maxRetries is exhausted',
      );
    } else {
      loopRetry.record(it.id, true);
    }
    idx++;
  }
  assert.equal(seenAgain, 2, 'missed item must re-appear exactly maxRetries times');
  assert.equal(
    appearanceIndices[1] - appearanceIndices[0],
    3,
    'first retry must appear after 2 intervening items (delta 3)',
  );
  assert.equal(
    appearanceIndices[2] - appearanceIndices[1],
    3,
    'second retry must appear after 2 intervening items (delta 3)',
  );
  assert.equal(loopRetry.next(), null, 'loop must terminate cleanly with null');

  const st = loopRetry.stats();
  assert.equal(st.answered, 12);
  assert.equal(st.correct, 9);
  assert.equal(st.wrong, 3);
  assert.equal(st.masteredCount, 9);
  assert.deepEqual(toArr(st.missedIds), [first.id]);
}

// 2. Spaced re-queue when fewer than 2 items remain (inserts at end)
{
  const shortItems = [
    { id: 'e1', prompt: 'E1', answer: 'A', explain: 'exp1', difficulty: 1 },
    { id: 'h1', prompt: 'H1', answer: 'B', explain: 'exp2', difficulty: 3 },
  ];
  const loop = dom.window.KampaiEngines.createMasteryLoop({
    items: shortItems,
    rng: mulberry32(7),
    maxRetries: 1,
  });
  const first = loop.next();
  assert.equal(first.id, 'e1');
  const r1 = loop.record(first.id, false);
  assert.equal(r1.reQueued, true);
  assert.equal(loop.next().id, 'h1');
  const retry = loop.next();
  assert.equal(retry.id, 'e1');
  assert.equal(retry._isRetry, true);
  const r2 = loop.record(retry.id, true);
  assert.equal(r2.reQueued, false);
  assert.equal(r2.masteryPct, 50); // h1 wasn't recorded yet
  assert.equal(loop.next(), null);
}

// 3. Last item missed with empty remaining queue retries maxRetries times cleanly
{
  const oneItem = [{ id: 'only', prompt: 'P', answer: 'A', explain: 'E', difficulty: 1 }];
  const loop = dom.window.KampaiEngines.createMasteryLoop({
    items: oneItem,
    rng: mulberry32(1),
    maxRetries: 2,
  });
  assert.equal(loop.next().id, 'only');
  assert.equal(loop.record('only', false).reQueued, true);
  assert.equal(loop.next()._isRetry, true);
  assert.equal(loop.record('only', false).reQueued, true);
  assert.equal(loop.next()._isRetry, true);
  assert.equal(loop.record('only', false).reQueued, false);
  assert.equal(loop.next(), null);
  assert.equal(loop.stats().wrong, 3);
}

// 4. maxRetries: 0 disables re-queuing entirely
{
  const items = makeItems();
  const loop = dom.window.KampaiEngines.createMasteryLoop({
    items,
    rng: mulberry32(99),
    maxRetries: 0,
  });
  const { seen, results } = drain(loop, () => false);
  assert.equal(seen.length, 10, 'maxRetries: 0 must not re-queue any item');
  assert.ok(results.every((r) => r.reQueued === false));
  assert.equal(loop.stats().missedIds.length, 10);
  assert.equal(loop.stats().masteredCount, 0);
}

// 5. Default options: omitted rng, default maxRetries=2, default feverThreshold=4
{
  const items = makeItems();
  const loop = dom.window.KampaiEngines.createMasteryLoop({ items });
  const { seen, results } = drain(loop, () => true);
  assert.equal(seen.length, 10);
  assert.equal(results[0].fever, false);
  assert.equal(results[1].fever, false);
  assert.equal(results[2].fever, false);
  assert.equal(results[3].fever, true, 'default feverThreshold must trigger at streak 4');
  assert.equal(results[3].streak, 4);
  assert.equal(results[9].streak, 10);
  assert.equal(results[9].fever, true);
  assert.equal(results[9].masteryPct, 100);
  assert.equal(loop.stats().maxStreak, 10);
}

// 6. Custom feverThreshold & streak reset preserves maxStreak
{
  const items = makeItems();
  const loop = dom.window.KampaiEngines.createMasteryLoop({
    items,
    rng: mulberry32(12),
    feverThreshold: 2,
    maxRetries: 1,
  });
  const answers = [true, true, true, false, true, true];
  let step = 0;
  const out = [];
  while (step < answers.length) {
    const it = loop.next();
    out.push(loop.record(it.id, answers[step]));
    step++;
  }
  assert.deepEqual(
    out.map((r) => [r.streak, r.fever]),
    [
      [1, false],
      [2, true],
      [3, true],
      [0, false],
      [1, false],
      [2, true],
    ],
  );
  assert.equal(loop.stats().maxStreak, 3);
}

// 7. 3-Act pacing proportions (20/60/20 on 10 items) and monotonic act even across retries
{
  const items = makeItems();
  const loop = dom.window.KampaiEngines.createMasteryLoop({
    items,
    rng: mulberry32(123),
    maxRetries: 2,
  });
  const { seen, results } = drain(loop, () => true);
  assert.deepEqual(
    seen.map((it) => it.act),
    [1, 1, 2, 2, 2, 2, 2, 2, 3, 3],
    '10 items must follow exact 20/60/20 act proportions',
  );
  assert.deepEqual(
    results.map((r) => r.act),
    [1, 1, 2, 2, 2, 2, 2, 2, 3, 3],
  );
  assert.equal(seen[0].difficulty, 1);
  assert.equal(seen[1].difficulty, 1);
  assert.equal(seen[8].difficulty, 3);
  assert.equal(seen[9].difficulty, 3);

  // Verify difficulty never regresses across full round
  for (let i = 1; i < seen.length; i++) {
    assert.ok(seen[i].difficulty >= seen[i - 1].difficulty, 'difficulty must be non-decreasing');
  }

  // Miss an Act 1 item, verify act stays monotonic (never drops from 2 back to 1)
  const retryLoop = dom.window.KampaiEngines.createMasteryLoop({
    items,
    rng: mulberry32(123),
    maxRetries: 1,
  });
  let prevAct = 1;
  const firstItem = retryLoop.next();
  retryLoop.record(firstItem.id, false);
  let recovered = false;
  for (let i = 0; i < 20; i++) {
    const it = retryLoop.next();
    if (!it) break;
    assert.ok(it.act >= prevAct, `act must never regress (${it.act} < ${prevAct})`);
    prevAct = it.act;
    const res = retryLoop.record(it.id, true);
    assert.ok(res.act >= prevAct);
    if (it.id === firstItem.id) {
      recovered = true;
      assert.equal(it.act, 2, 'Act 1 item retried during Act 2 should report act 2');
    }
  }
  assert.equal(recovered, true);
  const st = retryLoop.stats();
  assert.equal(st.masteredCount, 10);
  assert.deepEqual(toArr(st.missedIds), [], 'mastered retry must be removed from missedIds');
}

// 8. roundSize slicing (20/60/20 balanced slice, prioritizes d1/d2/d3)
{
  const items = makeItems();
  const loop5 = dom.window.KampaiEngines.createMasteryLoop({
    items,
    rng: mulberry32(55),
    roundSize: 5,
  });
  const { seen } = drain(loop5, () => true);
  assert.equal(seen.length, 5);
  assert.deepEqual(seen.map((x) => x.act), [1, 2, 2, 2, 3]);
  assert.equal(seen[0].difficulty, 1);
  assert.equal(seen[1].difficulty, 2);
  assert.equal(seen[2].difficulty, 2);
  assert.equal(seen[3].difficulty, 2);
  assert.equal(seen[4].difficulty, 3);

  // roundSize larger than pool clamps to pool.length
  const loopBig = dom.window.KampaiEngines.createMasteryLoop({
    items,
    rng: mulberry32(55),
    roundSize: 99,
  });
  assert.equal(drain(loopBig).seen.length, 10);

  // roundSize: 0 returns null immediately
  const loopZero = dom.window.KampaiEngines.createMasteryLoop({
    items,
    rng: mulberry32(55),
    roundSize: 0,
  });
  assert.equal(loopZero.next(), null);
  assert.deepEqual(toObj(loopZero.stats()), {
    answered: 0,
    correct: 0,
    wrong: 0,
    maxStreak: 0,
    masteredCount: 0,
    missedIds: [],
  });
}

// 9. Missing difficulty defaults to 2 and still paces Act 1 -> 2 -> 3
{
  const plainItems = Array.from({ length: 5 }, (_, i) => ({
    id: `p${i}`,
    prompt: `P${i}`,
    answer: `A${i}`,
    explain: `E${i}`,
  }));
  const loop = dom.window.KampaiEngines.createMasteryLoop({
    items: plainItems,
    rng: mulberry32(3),
  });
  const { seen } = drain(loop, () => true);
  assert.equal(seen.length, 5);
  assert.deepEqual(seen.map((x) => x.act), [1, 2, 2, 2, 3]);
}

// 10. Empty / invalid items handled gracefully
{
  for (const bad of [[], undefined, null]) {
    const loop = dom.window.KampaiEngines.createMasteryLoop({ items: bad });
    assert.equal(loop.next(), null);
    const rec = loop.record('missing', false);
    assert.deepEqual(toObj(rec), {
      streak: 0,
      fever: false,
      act: 1,
      reQueued: false,
      explanation: '',
      masteryPct: 0,
    });
    assert.deepEqual(toObj(loop.stats()), {
      answered: 0,
      correct: 0,
      wrong: 0,
      maxStreak: 0,
      masteredCount: 0,
      missedIds: [],
    });
  }
}

// 11. Immutability + defensive copy of stats().missedIds
{
  const frozenItems = makeItems().map((it) => Object.freeze({ ...it, extra: Object.freeze(it.extra) }));
  Object.freeze(frozenItems);
  const loop = dom.window.KampaiEngines.createMasteryLoop({
    items: frozenItems,
    rng: mulberry32(8),
  });
  const first = loop.next();
  assert.ok(first !== frozenItems.find((x) => x.id === first.id));
  loop.record(first.id, false);
  const st1 = loop.stats();
  st1.missedIds.push('tampered');
  assert.deepEqual(toArr(loop.stats().missedIds), [first.id]);
}

// 12. Unknown itemId, double-record guard, duplicate IDs, and extreme rng values
{
  const dupItems = [
    { id: 'd1', prompt: 'One', answer: '1', explain: 'exp1', difficulty: 1 },
    { id: 'd1', prompt: 'Dup', answer: '1b', explain: 'exp1b', difficulty: 1 },
    { id: 'd2', prompt: 'Two', answer: '2', explain: 'exp2', difficulty: 2 },
    { id: 'd3', prompt: 'Three', answer: '3', explain: 'exp3', difficulty: 3 },
  ];
  const loop = dom.window.KampaiEngines.createMasteryLoop({
    items: dupItems,
    rng: () => 1, // boundary value >= 1
    maxRetries: 2,
  });
  const a = loop.next();
  assert.ok(a, 'rng returning 1 must not produce undefined item');
  assert.equal(a.prompt, 'One', 'duplicate ID keeps first entry');
  const unknown = loop.record('no-such-id', false);
  assert.equal(unknown.reQueued, false);
  assert.equal(unknown.explanation, '');
  assert.equal(loop.stats().answered, 0);

  // Double-record wrong answer for same item before next() does not duplicate queue entry
  const rA1 = loop.record(a.id, false);
  const rA2 = loop.record(a.id, false);
  assert.equal(rA1.reQueued, true);
  assert.equal(rA2.reQueued, false);

  const rest = [];
  for (let i = 0; i < 10; i++) {
    const it = loop.next();
    if (!it) break;
    rest.push(it.id);
    loop.record(it.id, true);
  }
  assert.equal(rest.filter((id) => id === a.id).length, 1, 'must not duplicate queued retry');

  const negLoop = dom.window.KampaiEngines.createMasteryLoop({
    items: dupItems,
    rng: () => -0.5, // boundary value < 0
  });
  assert.equal(drain(negLoop).seen.length, 3, 'duplicate input IDs must deduplicate to 3');
}

console.log('✅ mastery-loop tests passed');
