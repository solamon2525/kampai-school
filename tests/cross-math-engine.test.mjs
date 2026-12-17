import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function loadEngine() {
  const code = readFileSync('public/games/math/cross-math-engine.js', 'utf8');
  const sandbox = { window: {}, globalThis: {} };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox);
  return sandbox.CrossMathEngine;
}

test('CrossMathEngine exports frozen topologies, grade profiles, and API', () => {
  const engine = loadEngine();
  assert.ok(engine);
  assert.deepEqual(Object.keys(engine.TOPOLOGIES), ['starter_5x5', 'twin_7x7', 'triple_9x9', 'master_11x11']);
  assert.deepEqual(Object.keys(engine.GRADE_PROFILES), ['p12', 'p3', 'p4', 'p56']);
  assert.equal(engine.TOPOLOGIES.master_11x11.rows, 11);
  assert.equal(engine.TOPOLOGIES.master_11x11.cols, 11);
  assert.equal(engine.TOPOLOGIES.master_11x11.eqCount, 20);
});

test('master_11x11 matches reference 4-quadrant interlocking topology with 2 decorative blocks', () => {
  const engine = loadEngine();
  const puzzle = engine.generateCrossMathPuzzle({
    grade: 'p56',
    topology: 'master_11x11',
    opsMode: 'all4',
    blankLevel: 'medium',
    seed: 20261217,
  });
  assert.equal(puzzle.rows, 11);
  assert.equal(puzzle.cols, 11);
  assert.equal(puzzle.equations.length, 20);
  const blocks = puzzle.cells.filter((c) => c.kind === 'block');
  assert.equal(blocks.length, 2);
  assert.deepEqual(Array.from(blocks.map((b) => `${b.r},${b.c}`).sort()), ['3,3', '7,7']);
  const check = engine.verifyPuzzle(puzzle);
  assert.equal(check.ok, true, check.errors.join(' | '));
});

test('500-seed stress test across all grades, topologies, ops modes, and blank levels guarantees exact integer math, unique deductive steps, and zero trivial ops', () => {
  const engine = loadEngine();
  const combos = [
    { grade: 'p12', topology: 'starter_5x5', opsMode: 'addsub', blankLevel: 'easy' },
    { grade: 'p12', topology: 'twin_7x7', opsMode: 'addsub', blankLevel: 'medium' },
    { grade: 'p12', topology: 'triple_9x9', opsMode: 'addsub', blankLevel: 'medium' },
    { grade: 'p12', topology: 'master_11x11', opsMode: 'addsub', blankLevel: 'medium' },
    { grade: 'p3', topology: 'twin_7x7', opsMode: 'all4', blankLevel: 'medium' },
    { grade: 'p3', topology: 'triple_9x9', opsMode: 'all4', blankLevel: 'hard' },
    { grade: 'p3', topology: 'master_11x11', opsMode: 'all4', blankLevel: 'medium' },
    { grade: 'p4', topology: 'triple_9x9', opsMode: 'all4', blankLevel: 'medium' },
    { grade: 'p4', topology: 'master_11x11', opsMode: 'all4', blankLevel: 'medium' },
    { grade: 'p56', topology: 'master_11x11', opsMode: 'all4', blankLevel: 'hard' },
    { grade: 'p56', topology: 'master_11x11', opsMode: 'addsub', blankLevel: 'hard' },
  ];
  for (let i = 0; i < 500; i += 1) {
    const opt = { ...combos[i % combos.length], seed: 100001 + i * 7919 };
    const puzzle = engine.generateCrossMathPuzzle(opt);
    const report = engine.verifyPuzzle(puzzle);
    assert.equal(report.ok, true, `combo ${JSON.stringify(opt)} failed: ${report.errors.join('; ')}`);
    assert.equal(puzzle.solveSteps.length, puzzle.blanks.length);
    for (const step of puzzle.solveSteps) {
      assert.ok(step.thinkingText.length > 5 && step.formulaText.includes('='));
    }
    if (opt.opsMode === 'addsub') {
      assert.ok(puzzle.equations.every((eq) => eq.op === '+' || eq.op === '−'));
    }
    if (opt.grade === 'p12') {
      assert.ok(puzzle.cells.filter((c) => c.kind === 'num').every((c) => c.value >= 1 && c.value <= 100));
    }
  }
});

test('Same seed reproduces identical puzzle; 10 sequential seeds produce 10 distinct canonical keys', () => {
  const engine = loadEngine();
  const a = engine.generateCrossMathPuzzle({ grade: 'p4', topology: 'master_11x11', seed: 987654 });
  const b = engine.generateCrossMathPuzzle({ grade: 'p4', topology: 'master_11x11', seed: 987654 });
  assert.deepEqual(a, b);
  const keys = new Set();
  for (let p = 0; p < 10; p += 1) {
    const pz = engine.generateCrossMathPuzzle({ grade: 'p4', topology: 'master_11x11', seed: 987654 + p * 1009 });
    keys.add(pz.canonicalKey);
  }
  assert.equal(keys.size, 10);
});

test('solveStepByStep rejects ambiguous 2-unknown deadlock cycle', () => {
  const engine = loadEngine();
  const puzzle = engine.generateCrossMathPuzzle({ grade: 'p12', topology: 'starter_5x5', opsMode: 'addsub', seed: 42 });
  const broken = structuredClone(puzzle);
  broken.cells.forEach((c) => {
    if (c.kind === 'num') c.given = false;
  });
  const res = engine.solveStepByStep(broken);
  assert.equal(res.solved, false);
  assert.ok(res.unsolvedIds.length > 0);
});
