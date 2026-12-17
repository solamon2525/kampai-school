# Cross-Math Puzzle Worksheet (ใบงานตารางคณิตศาสตร์ไขว้ ป.1–ป.6) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a procedural, uniquely solvable, A4-printable and on-screen playable elementary Cross-Math Grid worksheet (`public/games/math/cross-math-worksheet.html`) modeled on the user's interlocking 4-quadrant reference puzzle, complete with step-by-step deductive solution reveal, cloud saved sets (`?set=`), multi-grade elementary progression (ป.1–ป.6), and catalog registration.

**Architecture:** Separate pure mathematical puzzle generation and deductive solving into a standalone UMD/global engine (`public/games/math/cross-math-engine.js`) that constructs guaranteed-valid interlocking equation topologies (`5×5`, `7×7`, `9×9`, and the exact `11×11` 4-quadrant reference layout) algebraically from seeded RNG, then carves blanks strictly verified by a forward 1-unknown deductive solver that records the exact Thai reasoning chain. Mount a dedicated A4 worksheet UI (`public/games/math/cross-math-worksheet.html`) onto Kampai's shared `worksheet-runtime.js`, `worksheet-sets.js`, `worksheet-modes.js/css`, and `kampai-qr.js` stack so teachers get zero-shift step-by-step reveal (`◀`/`▶`), interactive student play/check/hint on screen, multi-page numbering, and permanent cloud saved sets.

**Tech Stack:** Standalone HTML5 / CSS Grid / Vanilla JS (`public/games/math/cross-math-engine.js`, `public/games/math/cross-math-worksheet.html`), Kampai shared worksheet stack (`worksheet-runtime.js?v=2.0.0`, `worksheet-sets.js`, `worksheet-modes.css?v=2.0.0`, `worksheet-modes.js?v=2.0.0`, `qrcode-generator.min.js?v=2.0.0`, `kampai-qr.js?v=2.0.0`), Node native `node:test` for 500-seed math proofs, Playwright Chromium for HTTP + A4 print + responsive checks, Supabase SQL migration (`617_publish_cross_math_worksheet.sql`), and React service registry (`src/services/worksheet-sets.service.ts`, `src/components/admin/system/SystemOverview.tsx`).

**Spec:** User `/writing-plans` request (2026-12-17) with two reference A4 Cross-Math images (interlocking `11×11` 4-quadrant `+ − × ÷` blank student sheet & red-solution teacher answer key), `WORKSHEET.md`, and `.agents/skills/kampai-worksheet-builder/references/worksheet-contract.md`.

## Global Constraints

- **A4 Fixed Geometry & Print Parity:** Every `.sheet` locks `width: 210mm; height: 297mm; min-height: 297mm; max-height: 297mm; overflow: hidden;` identically on screen and `@media print`; content, parent slip, and `.sheet-foot` must fit with zero clipping and zero height shift when revealing answers (`WORKSHEET.md` §7.1).
- **Elementary-School Math Integrity:** All cell numbers and intermediate results must be positive integers; every division `A ÷ B = C` must divide evenly with zero remainder (`A % B === 0`); reject trivial neutral padding (`× 1`, `÷ 1`, `+ 0`, `− 0`, `x ÷ x = 1`) (`worksheet-contract.md` line 60).
- **100% Unique Step-by-Step Deductive Solvability:** Every generated puzzle must be solved from start to finish by repeated 1-unknown single-equation deduction without trial-and-error guessing; every blank cell has an ordered Thai explanation step.
- **Deterministic Seed & Fresh Open:** Same seed + config reproduces identical grids and blank positions across all pages; normal open without `?seed=`/`?set=` generates a fresh random seed without polluting the URL (`freshOpenSeed = true`); "สุ่มใหม่" clears `seed` and `set` (`clearSeed: true, clearSet: true`).
- **Shared Runtime & Asset Version Contract:** Load `worksheet-modes.css`, `worksheet-modes.js`, `worksheet-runtime.js`, `qrcode-generator.min.js`, and `kampai-qr.js` with matching `?v=2.0.0`; load teachers strictly via `KampaiWorksheet.loadTeachers()`; print strictly via `KampaiWorksheet.printA4()` (never raw `window.print()`); zero hardcoded Supabase URL/key/`/rest/v1/`.
- **CSS Custom Properties & Monochrome Print:** Declare all colors in `:root` custom properties and use `var(...)`; grid lines, operator symbols, shaded separator blocks, and blank writing squares must stay crisp in black-and-white print.
- **Zero-Spoiler Student Print vs Interactive Play:** Student interactive typing/check/hint controls are `.no-print` screen-only; printed sheets always render clean writable white squares when answers are hidden, and crisp red answer numbers when revealed.
- **Documentation & Catalog Parity:** Update `WORKSHEET.md`, `scripts/verify-worksheet.mjs` (`freshOpenTargets` & `scaffoldRules`), `src/services/worksheet-sets.service.ts` (`WORKSHEET_KEY_PATHS`), `src/components/admin/system/SystemOverview.tsx` (`versionHistory`), and register in a new migration `supabase/migrations/617_publish_cross_math_worksheet.sql` (never edit applied migrations).

## Review Focus

1. **Unsolvable or Ambiguous Blanks on Interlocking Cycles:** Carving too many blanks in a 4-quadrant `11×11` grid can leave a 2-unknown deadlock cycle (`□ + □ = 360`) that elementary students cannot deduce without algebra; pinned by 500-seed unique deductive solver proof in Task 1.
2. **Degenerate / Boring Elementary Numbers (`× 1`, `÷ 1`, `+ 0`, Large Overflow Digits):** Random factor draws can silently produce `15 × 1 = 15`, `400 ÷ 400 = 1`, negative subtractions, or 5-digit numbers overflowing grid cells; pinned by strict range & non-triviality assertions across all 4 grades (`p12`, `p3`, `p4`, `p56`) in Task 1.
3. **Interactive Screen Inputs Bleeding into Print or Fighting Teacher Step Reveal:** Typed student guesses, check-mark colors, or focus outlines could accidentally appear on printed A4 worksheets or override teacher step-by-step answers; pinned by print-media DOM/style and reveal-precedence Playwright checks in Task 3.
4. **A4 Overflow on Dense `11×11` Grid + Teaching Modes (`exit`, `diagnostic`, `remedial`, `differentiated` A–B–C):** Adding mode banners, diagnostic summary grid, remedial guide box, or teacher name on top of an `11×11` grid can push `.sheet-foot` past `297mm`; pinned by A4 `print` and `screen` bounding-box assertions across every mode in Task 3.
5. **Multi-Page Duplicate Puzzles & Cloud Set Config Round-Trip:** Generating 2–10 pages can repeat identical grids or fail to restore `grade`/`topology`/`ops`/`blankLevel`/`numbering` when reopening a saved `?set=` link; pinned by 10-page uniqueness and `currentConfig`/`applyConfig` round-trip tests in Tasks 1 and 3.

---

## File Structure Map

| File | Action | Responsibility |
|---|---|---|
| `public/games/math/cross-math-engine.js` | Create | Pure deterministic Cross-Math puzzle generator, 4 grid topologies (`5×5`, `7×7`, `9×9`, `11×11`), 4 elementary grade profiles, deductive blank carver, step-by-step Thai explainer, and integrity verifier (`window.CrossMathEngine` + Node CommonJS/ESM interop). |
| `tests/cross-math-engine.test.mjs` | Create | Node unit & 500-seed stress tests proving algebraic validity, unique 1-unknown deductive solvability, non-trivial operands, grade ranges, multi-page uniqueness, and deterministic seed reproduction. |
| `public/games/math/cross-math-worksheet.html` | Create | Standalone A4 printable worksheet + interactive on-screen play/hint/check + step-by-step teacher reveal (`◀`/`▶`/all + `#stepExplainBar`) + cloud saved sets (`WORKSHEET_KEY = 'math/cross-math'`). |
| `scripts/verify-cross-math-worksheet.mjs` | Create | Playwright HTTP verifier covering fresh-open seed, deterministic `?seed=`, all grades/topologies/modes, step-by-step reveal without A4 height shift, interactive student play/check/hint, `360×800` & `1280×720` responsiveness, A4 print/screen fit, and screenshot capture. |
| `public/games/math/cross-math-cover.svg` & `cross-math-cover.png` | Create | Kid-friendly 16:9 (`1280×720`) educational worksheet cover matching Kampai cover standards. |
| `src/services/worksheet-sets.service.ts` | Modify | Register `'math/cross-math': '/games/math/cross-math-worksheet.html'` in `WORKSHEET_KEY_PATHS`. |
| `supabase/migrations/617_publish_cross_math_worksheet.sql` | Create | Publish worksheet in `educational_hub_items` (`worksheets` category) and map elementary curriculum indicators in `indicator_games`. |
| `scripts/verify-worksheet.mjs` | Modify | Add `public/games/math/cross-math-worksheet.html` to `freshOpenTargets` and `scaffoldRules` (`cm-grid`, `cm-cell-num`, `cm-cell-blank`, `cm-step-bar`). |
| `WORKSHEET.md` & `src/components/admin/system/SystemOverview.tsx` | Modify | Record `v2.9.8` release entry atomically per DESIGN.md Rule 14.9. |

---

### Task 1: Pure Cross-Math Generator, Topologies & Step-by-Step Deductive Solver

**Files:**
- Create: `public/games/math/cross-math-engine.js`
- Test: `tests/cross-math-engine.test.mjs`

**Interfaces:**
- Consumes: Deterministic RNG `{ random: () => number, randomInt: (min, max) => number }` (compatible with `KampaiWorksheetSets.createRng(seed)`).
- Produces (on `window.CrossMathEngine` in browser and `module.exports` / `globalThis.CrossMathEngine` in Node):
  - `TOPOLOGIES`: frozen metadata map `{ starter_5x5, twin_7x7, triple_9x9, master_11x11 }` with `{ id, label, rows, cols, eqCount, idealPerPage }`.
  - `GRADE_PROFILES`: frozen map `{ p12, p3, p4, p56 }` with `{ id, label, indicators, defaultTopology, defaultOps, minVal, maxVal, maxMulA, maxMulB, maxDivisor, maxQuotient }`.
  - `createSeededRng(seed: number): { random(): number, randomInt(min: number, max: number): number }`.
  - `generateCrossMathPuzzle(options: { grade?: 'p12'|'p3'|'p4'|'p56', topology?: 'auto'|'starter_5x5'|'twin_7x7'|'triple_9x9'|'master_11x11', opsMode?: 'auto'|'addsub'|'all4', blankLevel?: 'easy'|'medium'|'hard', seed?: number }, rng?: Rng): CrossMathPuzzle`.
  - `solveStepByStep(puzzle: CrossMathPuzzle): { solved: boolean, unique: boolean, steps: SolveStep[], values: Record<string, number>, unsolvedIds: string[] }`.
  - `verifyPuzzle(puzzle: CrossMathPuzzle): { ok: boolean, errors: string[] }`.
  - Return shapes:
    - `CrossMathPuzzle`: `{ topologyId, grade, opsMode, blankLevel, rows, cols, cells: GridCell[], equations: EquationDef[], blanks: string[], solveSteps: SolveStep[], canonicalKey: string, stats: { equationCount, numberCount, blankCount, reverseStepCount } }`.
    - `GridCell`: `{ id: string, r: number, c: number, kind: 'num'|'op'|'eq'|'block', value: number|string, given?: boolean, stepNo?: number }`.
    - `EquationDef`: `{ id: string, orientation: 'row'|'col', aId: string, op: '+'|'−'|'×'|'÷', bId: string, cId: string, cellIds: string[] }`.
    - `SolveStep`: `{ stepNo: number, targetId: string, targetRole: 'a'|'b'|'c', equationId: string, orientation: 'row'|'col', equationCellIds: string[], answer: number, formulaText: string, thinkingText: string }`.

- [ ] **Step 1: Write failing unit & 500-seed stress tests in `tests/cross-math-engine.test.mjs`**

```javascript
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
  const puzzle = engine.generateCrossMathPuzzle({ grade: 'p56', topology: 'master_11x11', opsMode: 'all4', blankLevel: 'medium', seed: 20261217 });
  assert.equal(puzzle.rows, 11);
  assert.equal(puzzle.cols, 11);
  assert.equal(puzzle.equations.length, 20);
  const blocks = puzzle.cells.filter((c) => c.kind === 'block');
  assert.equal(blocks.length, 2);
  assert.deepEqual(blocks.map((b) => `${b.r},${b.c}`).sort(), ['3,3', '7,7']);
  const check = engine.verifyPuzzle(puzzle);
  assert.equal(check.ok, true, check.errors.join(' | '));
});

test('500-seed stress test across all grades, topologies, ops modes, and blank levels guarantees exact integer math, unique deductive steps, and zero trivial ops', () => {
  const engine = loadEngine();
  const combos = [
    { grade: 'p12', topology: 'starter_5x5', opsMode: 'addsub', blankLevel: 'easy' },
    { grade: 'p12', topology: 'twin_7x7', opsMode: 'addsub', blankLevel: 'medium' },
    { grade: 'p3', topology: 'twin_7x7', opsMode: 'all4', blankLevel: 'medium' },
    { grade: 'p3', topology: 'triple_9x9', opsMode: 'all4', blankLevel: 'hard' },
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
  // Blank every number cell to force an unsolvable deadlock
  const broken = structuredClone(puzzle);
  broken.cells.forEach((c) => { if (c.kind === 'num') c.given = false; });
  const res = engine.solveStepByStep(broken);
  assert.equal(res.solved, false);
  assert.ok(res.unsolvedIds.length > 0);
});
```

- [ ] **Step 2: Run unit test to verify it fails**

Run: `node --test d:\kampai-school-main\tests\cross-math-engine.test.mjs`
Expected: FAIL with `ENOENT: no such file or directory, open 'public/games/math/cross-math-engine.js'`

- [ ] **Step 3: Implement `public/games/math/cross-math-engine.js`**

Implement the IIFE module attaching frozen `CrossMathEngine` to `window` and `globalThis`:
- Constructive algebraic builders for all 4 topologies (`starter_5x5` = 4 eqs / 1 loop; `twin_7x7` = 8 eqs / 2 interlocked loops; `triple_9x9` = 13 eqs / 3 interlocked loops; `master_11x11` = exact 20-equation 4-quadrant reference graph with decorative blocks at `(3,3)` and `(7,7)`).
- Parameterize `master_11x11` algebraically quadrant-by-quadrant:
  1. Top-Left loop (`(0,0) ÷ (0,2) = (0,4)` or `−`, `(0,4) × (2,4) = (4,4)` or `+`, `(0,0) − (2,0) = (4,0)`, `(4,0) + (4,2) = (4,4)`).
  2. Inner bridges (`(2,2) ÷ (2,4) = (2,6)` and `(2,2) − (4,2) = (6,2)` with `(2,2) > (4,2)`).
  3. Top-Right loop (`(0,6) × (2,6) = (4,6)`, `(0,6) × (0,8) = (0,10)`, `(0,10) ÷ (2,10) = (4,10)` choosing factor `d` dividing `(0,10)` with `(4,10) < (4,6)`, closing `(4,6) − (4,8) = (4,10)`).
  4. Bridge Col 8 (`(4,8) ÷ (6,8) = (8,8)` or `−` in `addsub` mode, selecting clean divisor `(6,8) >= 2` of `(4,8)`).
  5. Bottom-Left loop (`(6,0) ÷ (8,0) = (10,0)` with `(6,0) > (6,2)`, `(6,0) − (6,2) = (6,4)`, `(10,0) × (10,2) = (10,4)` with `(10,4) > (6,4)`, closing `(6,4) + (8,4) = (10,4)`).
  6. Bridge Row 8 (`(8,4) − (8,6) = (8,8)` if `(8,4) > (8,8)` else `(8,4) + (8,6) = (8,8)`).
  7. Bottom-Right loop (`(6,6) × (6,8) = (6,10)`, `(6,6) + (8,6) = (10,6)`, pick `(10,10) > max((6,10), (10,6))`, closing `(6,10) + (8,10) = (10,10)` and `(10,6) + (10,8) = (10,10)`).
- Enforce elementary bounds per `GRADE_PROFILES`:
  - `p12`: `1..100` (`+`, `−` only, operands `>= 2`).
  - `p3`: `2..250` (`+ − × ÷`, factors `2..9`, quotients `2..20`).
  - `p4`: `2..999` (`+ − × ÷`, factors `2..15`, divisors `2..15`).
  - `p56`: `2..999` (2-digit × 2-digit & 3-digit ÷ 2-digit matching reference image scale `432 ÷ 18 = 24`, `23 × 14 = 322`, `76 + 461 = 537`).
- Implement `carveBlanks(grid, blankLevel, rng)`:
  - Target blank ratio: `easy = 0.42`, `medium = 0.62`, `hard = 0.74` (minimum 1 blank per equation where possible, prioritizing a mix of direct `c` blanks and reverse `a`/`b` blanks).
  - After tentatively removing each candidate cell, run `solveStepByStep(grid)` and commit the removal ONLY if `res.solved === true && res.unique === true`.
- Implement `solveStepByStep(puzzle)` generating Thai `formulaText` and `thinkingText` for every step (`คิดตรง` for `c` unknown, `คิดย้อนกลับ` using inverse operation for `a` or `b` unknown, e.g., `275 + □ = 360 → คิดย้อนกลับ 360 − 275 = 85`).
- Implement `verifyPuzzle(puzzle)` asserting: every equation holds with exact integer arithmetic, zero `× 1` / `÷ 1` / `+ 0` / `− 0` / `x ÷ x = 1`, all numbers positive integers within grade limit, and `solveStepByStep` solves 100% of blanks matching true cell values.

- [ ] **Step 4: Run unit & 500-seed stress tests to verify they pass**

Run: `node --test d:\kampai-school-main\tests\cross-math-engine.test.mjs`
Expected: PASS (`5 tests, 5 pass, 0 fail`)

- [ ] **Step 5: Commit Task 1**

```bash
git add public/games/math/cross-math-engine.js tests/cross-math-engine.test.mjs
git commit -m "feat(worksheet): add deterministic Cross-Math puzzle generator and deductive solver engine"
```

---

### Task 2: A4 Printable & Interactive Cross-Math Worksheet UI (`cross-math-worksheet.html`)

**Files:**
- Create: `public/games/math/cross-math-worksheet.html`

**Interfaces:**
- Consumes: `window.CrossMathEngine` (from Task 1), `window.KampaiWorksheet` (`worksheet-runtime.js?v=2.0.0`), `window.KampaiWorksheetSets` (`worksheet-sets.js`), `window.KampaiQR` (`kampai-qr.js?v=2.0.0`), `worksheet-modes.css?v=2.0.0`, `worksheet-modes.js?v=2.0.0`.
- Produces:
  - Global `window.render`, `window.randomize`, and frozen `window.CrossMathWorksheet = Object.freeze({ currentConfig, applyConfig, getPagesData, revealNext, revealPrev, toggleAllAnswers, checkStudentInputs, showNextHint, clearStudentInputs })`.
  - DOM hooks satisfying `WORKSHEET.md`, `verify-worksheet.mjs`, and `verify-all-worksheets-numbering.mjs`:
    - `<meta name="worksheet-source-media" content="/games/math/math-24-thinking-media.html">`
    - `<meta name="curriculum-indicators" content="ค 1.1 ป.1/4, ค 1.1 ป.2/4, ค 1.1 ป.3/5, ค 1.1 ป.4/10, ค 1.1 ป.5/1, ค 1.1 ป.6/1">`
    - `.toolbar-ctrls` with `#selStyle`, `#selPageCount`, `#selGrade`, `#selTopology`, `#selOps`, `#selBlankLevel`, `#selCount` (`data-fixed-count="1"`), `#inpSchool`, `#selTeacher`, `#btnRandom`, `#btnHint`, `#btnCheckPlay`, `#btnClearPlay`, `#btnAnswerPrev`, `#btnAnswerNext`, `#answerStepLabel`, `#btnAnswers`, `#btnPrint`.
    - `#stepExplainBar` (`.cm-step-bar.no-print`) displaying the active Thai deductive explanation during step-by-step teacher reveal (`ขั้นที่ k / N: ...`) or student hint without shifting A4 sheet dimensions.
    - `#pages > section.sheet` containing `.sheet-head` (`.sheet-title` with `<h2>` + `<span class="level">`, `.student`, `.directions`, `.qr-box`), `.questions > article.q` (`<span class="q-num">`, `.cm-grid` with `.cm-cell-num`, `.cm-cell-op`, `.cm-cell-blank`, `.cm-cell-block`, screen-only `<input class="cm-input">` + `.cm-ans-val` red reveal slot + `.cm-step-tag` step badge), `.parent-slip`, and `<footer class="sheet-foot">`.

- [ ] **Step 1: Create `public/games/math/cross-math-worksheet.html` following the exact visual aesthetic of the reference images and `WORKSHEET.md` contract**

Key layout & UX details pinned by the spec:
- **Visual Fidelity to Reference Images:** Clean bold Thai title box (`เกมตารางคณิตศาสตร์: บวก ลบ คูณ หาร`) + subtitle (`จงเติมตัวเลขลงในช่องว่างให้ได้คำตอบที่ถูกต้องทั้งแนวตั้งและแนวนอน`), sharp square grid cells (`border: 1.4px solid var(--cm-grid-border)`), grey decorative separator squares (`background: var(--cm-block-bg)`), bold black given numbers and operators (`+ − × ÷ =`), spacious white blank squares for pencil handwriting, and high-contrast crimson solution numbers (`color: var(--cm-ans-red)`) when revealed.
- **Responsive Cell Sizing for A4 Fit:**
  - `11×11` (1 puzzle/page): CSS variable `--cm-cell: 15.2mm` (`11 × 15.2mm = 167.2mm` wide × `167.2mm` tall — fits comfortably inside `198mm × 215mm` A4 content area with generous room for header, directions, parent slip, footer, and mode boxes!).
  - `9×9` (1 puzzle/page): `--cm-cell: 17.8mm`.
  - `7×7` (1 puzzle/page: `20.5mm`; 2 puzzles/page: `13.2mm`).
  - `5×5` (1 puzzle/page: `24mm`; 2 puzzles/page: `16.5mm`).
  - In `exit` / `diagnostic` / `remedial` teaching modes (`body.worksheet-mode-exit|diagnostic|remedial`), automatically scale `--cm-cell` down by ~12% (`13.2mm` on `11×11`) so the reflection box / teacher diagnostic checklist / remedial guide fits inside `297mm` with zero clipping.
- **Step-by-Step Deductive Reveal (`◀ ขั้นก่อน`, `▶ เฉลยขั้นถัดไป`, `👁 เฉลยทั้งหมด`, `ArrowLeft`/`ArrowRight`):**
  - Iterates strictly in `puzzle.solveSteps` order across all rendered pages (`1..totalSteps`).
  - Current step `k`: highlights every cell in `step.equationCellIds` (`.cm-eq-active`), pulses/outlines the target blank cell (`.cm-cell-current`), reveals `.cm-ans-val` in crimson + subtle corner badge `k` (`.cm-step-tag`), and updates `#stepExplainBar` with `ขั้นที่ k / total: ${step.thinkingText}`.
  - Previous steps `1..k-1` stay revealed in `.cm-revealed`; steps `> k` stay blank.
  - All reveal styles happen inside fixed-size square cells (`position: absolute; inset: 0`) so A4 sheet height shifts by `0.0px`.
- **Interactive On-Screen Play (`.no-print` only):**
  - Each blank cell includes an `<input type="text" inputmode="numeric" class="cm-input">` hidden in `@media print` and disabled/hidden when teacher reveal is active.
  - `✓ ตรวจคำตอบ` compares entered integers against `cell.value`, toggles `.cm-play-ok` / `.cm-play-wrong` classes, and prints score in `#stepExplainBar`.
  - `💡 ใบ้ขั้นถัดไป` finds the first unsolved step in `solveSteps` whose student input is empty or incorrect, highlights its equation cells (`.cm-hint-eq`), and displays a non-spoiler clue (`เริ่มดูสมการนี้: ${step.formulaText}` with `□` instead of the answer!).
  - `↺ ล้างที่พิมพ์` clears all typed inputs and check classes.
- **Differentiated Mode (`A–B–C`) & Multi-Page Uniqueness:**
  - When `#selUseMode === 'differentiated'`, Page 1 generates `blankLevel: 'easy'`, Page 2 `medium`, Page 3 `hard` using distinct page seeds (`renderSeed + pageIdx * 1009`) and distinct `canonicalKey` retry guard.
  - `WORKSHEET_KEY = 'math/cross-math'`, `freshOpenSeed = true`, `clearSeed: true, clearSet: true` on randomize, and full config persistence in `currentConfig()` / `applyConfig()`.

- [ ] **Step 2: Run target static check (`verify:worksheet`)**

Run: `pnpm verify:worksheet d:\kampai-school-main\public\games\math\cross-math-worksheet.html`
Expected: PASS (excluding `worksheet catalog registration` until Task 4 creates migration `617`; verify zero HTML/runtime/contract issues right away).

- [ ] **Step 3: Commit Task 2 (paired with Task 3 verification or WIP commit after Task 3 passes)**

*(Hold commit until Task 3 browser verification passes, or commit cleanly once Task 3 confirms zero A4/interactive bugs.)*

---

### Task 3: Comprehensive Playwright Browser & A4 Print Verifier (`verify-cross-math-worksheet.mjs`)

**Files:**
- Create: `scripts/verify-cross-math-worksheet.mjs`
- Modify (if defects found): `public/games/math/cross-math-worksheet.html`

**Interfaces:**
- Consumes: Local HTTP server serving `public/`, Playwright Chromium, `public/games/math/cross-math-worksheet.html`.
- Produces: Executable verification script `node scripts/verify-cross-math-worksheet.mjs [--screenshots=<dir>]` exiting `0` only when every mathematical, interactive, reveal, responsive, and A4 print check passes.

- [ ] **Step 1: Create `scripts/verify-cross-math-worksheet.mjs`**

Assertions to verify in real Chromium over local HTTP (intercepting external HTTPS `/rest/v1/staff` with sample Thai teacher):
1. **Fresh-open seed:** Opening without query params renders a valid grid and does NOT write `?seed=` to `window.location`.
2. **Deterministic `?seed=` & Randomize:** Opening `?seed=20261217` twice yields identical grid numbers and blank positions; clicking `#btnRandom` clears `?seed=` and yields a different `canonicalKey`.
3. **All 4 Grades & All 4 Topologies:** Switching `p12` (`5×5`, `+ −`), `p3` (`7×7`), `p4` (`9×9`), `p56` (`11×11`) renders the exact expected cell count, equation count, zero `.pageerror`, and passes `window.CrossMathEngine.verifyPuzzle()` on every generated page.
4. **Step-by-Step Deductive Reveal (`◀`/`▶`/All) + Zero A4 Shift:**
   - Initially `0` `.cm-revealed` cells and `#stepExplainBar` hidden/idle.
   - Click `#btnAnswerNext` 3 times → `.cm-revealed` count is `1`, `2`, `3`; active equation cells `.cm-eq-active` exist; `#stepExplainBar` contains `'ขั้นที่ 3'` and `'='`; `.sheet` height changes by `< 0.5px`.
   - Press `ArrowLeft` → count returns to `2`.
   - Click `#btnAnswers` → all blanks revealed; clicking again hides all blanks.
5. **Interactive Student Play + Hint + Print Isolation:**
   - Click `#btnHint` → `.cm-hint-eq` highlights first solvable equation and `#stepExplainBar` shows `'□'` WITHOUT leaking the numeric answer of that step.
   - Fill Step 1's `.cm-input` with the correct answer and Step 2's `.cm-input` with `99999` → click `#btnCheckPlay` → Step 1 has `.cm-play-ok`, Step 2 has `.cm-play-wrong`.
   - Emulate `@media print` while answers are hidden → verify `.cm-input` is hidden (`display: none` or transparent) so typed drafts never dirty student printouts!
   - Click `#btnClearPlay` → all inputs empty and check classes removed.
6. **Multi-Page Continuous Numbering & Differentiated A–B–C:**
   - 2 pages × 1 puzzle (`p56`, `11×11`) → 2 distinct `canonicalKey`s, `.page-badge` `'หน้า 1 / 2'` & `'หน้า 2 / 2'`, `.q-num` `['1', '2']`, `#btnPrint` contains `'2 หน้า'`.
   - 2 pages × 2 puzzles (`p12`, `5×5`, `#selCount='2'`) → `.q-num` `['1', '2', '3', '4']`.
   - `differentiated` (`A–B–C`) → 3 sheets (`easy` / `medium` / `hard` blank counts increasing `A < B <= C` or distinct tiers), `auto` numbering restarts `1` per sheet.
7. **A4 Print & Screen Fit Across Toughest Scenarios:**
   - Check `11×11` `standard` (answers hidden & revealed), `11×11` `exit`, `diagnostic`, `remedial`, `differentiated`, `booklet`, `5×5` 2-up, `7×7` 2-up on BOTH `screen` and `print`: `scrollHeight <= clientHeight + 1`, `scrollWidth <= clientWidth + 1`, `.sheet-foot` bottom `<= sheetRect.bottom - 0.5`, `.page-badge` present.
8. **Responsive Viewports (`360×800` & `1280×720`):** Zero horizontal overflow (`scrollWidth <= clientWidth + 1`) and all toolbar controls fit.
9. **Optional `--screenshots=<dir>`:** Capture `cm-desktop-11x11.png` (interactive screen + toolbar), `cm-step3-reveal.png` (active step-by-step highlight + `#stepExplainBar`), `cm-a4-11x11-blank.png` (print blank sheet matching reference image 2), `cm-a4-11x11-answers.png` (print red answers matching reference image 1), `cm-a4-p12-2up.png` (ป.1–ป.2 2 puzzles/page), and `cm-mobile-360.png`.

- [ ] **Step 2: Run Playwright verifier and inspect ALL captured screenshots visually**

Run: `node d:\kampai-school-main\scripts\verify-cross-math-worksheet.mjs "--screenshots=C:\Users\Administrator\.gemini\antigravity\brain\3fba86fd-a223-455d-b24a-c0df98bf7b2f\scratch"`
Expected: PASS (`✅ Cross-Math worksheet verified...`) and visually inspect every PNG via `read_file` to verify crisp typography, generous handwriting boxes, unclipped footer, and visual fidelity to the user's reference images. Fix any visual spacing issue and re-run until spotless.

- [ ] **Step 3: Commit Tasks 2 & 3**

```bash
git add public/games/math/cross-math-worksheet.html scripts/verify-cross-math-worksheet.mjs
git commit -m "feat(worksheet): build Cross-Math A4 printable & interactive worksheet with step-by-step reveal"
```

---

### Task 4: Cover Art, Catalog Registration, Service Mapping, Verifier Hook & Docs (`v2.9.8`)

**Files:**
- Create: `public/games/math/cross-math-cover.svg` & `public/games/math/cross-math-cover.png` (1280×720 16:9)
- Create: `supabase/migrations/617_publish_cross_math_worksheet.sql`
- Modify: `src/services/worksheet-sets.service.ts:32-48`
- Modify: `scripts/verify-worksheet.mjs:95-110` and `280-295`
- Modify: `WORKSHEET.md:243`
- Modify: `src/components/admin/system/SystemOverview.tsx:120-125` and `291-305`

**Interfaces:**
- Consumes: `/games/math/cross-math-worksheet.html`, `WORKSHEET_KEY = 'math/cross-math'`.
- Produces:
  - `WORKSHEET_KEY_PATHS['math/cross-math'] = '/games/math/cross-math-worksheet.html'` and `'cross-math': '/games/math/cross-math-worksheet.html'`.
  - Idempotent migration `617_publish_cross_math_worksheet.sql` registering `educational_hub_items` (`game_slug = 'cross-math-worksheet'`, `external_url = '/games/math/cross-math-worksheet.html'`, `thumbnail_url = '/games/math/cross-math-cover.png'`, `subject = 'คณิตศาสตร์'`, `grade_levels = ARRAY['ป.1','ป.2','ป.3','ป.4','ป.5','ป.6']`, `is_published = true`) and `indicator_games` (`ค 1.1 ป.1/4`, `ค 1.1 ป.2/4`, `ค 1.1 ป.3/5`, `ค 1.1 ป.4/10`, `ค 1.1 ป.5/1`, `ค 1.1 ป.6/1`).

- [ ] **Step 1: Create crisp 16:9 cover (`cross-math-cover.svg` → rasterized 1280×720 `cross-math-cover.png`)**

Design a clean kid-friendly vector 16:9 (`1280×720`) educational cover featuring an interlocking Cross-Math grid illustration, vibrant elementary palette, bilingual title (`Cross-Math Grid` / `ใบงานตารางคณิตศาสตร์ไขว้ ป.1–ป.6`), centered in the 60% safe zone, and rasterize to `public/games/math/cross-math-cover.png` (`1280×720`).

- [ ] **Step 2: Create migration `supabase/migrations/617_publish_cross_math_worksheet.sql`**

Follow the exact idempotent `DO $$ ... END $$;` pattern from `supabase/migrations/616_publish_vocab_story_p4_worksheet.sql`, looking up `worksheets` category and `owner_staff_id`, inserting/updating `educational_hub_items`, and inserting `indicator_games` with `ON CONFLICT DO NOTHING`.

- [ ] **Step 3: Update `src/services/worksheet-sets.service.ts`, `scripts/verify-worksheet.mjs`, `WORKSHEET.md`, and `src/components/admin/system/SystemOverview.tsx`**

- Add `'math/cross-math'` and `'cross-math'` in `WORKSHEET_KEY_PATHS`.
- Add `'public/games/math/cross-math-worksheet.html'` to `freshOpenTargets` and `['cross-math-worksheet.html', ['cm-grid', 'cm-cell-num', 'cm-cell-blank', 'cm-step-bar'], '...']` to `scaffoldRules` in `scripts/verify-worksheet.mjs`.
- Prepend `v2.9.8` entry to `WORKSHEET.md` and `SystemOverview.tsx` (`SYSTEM_OVERVIEW_META` + `versionHistory`).

- [ ] **Step 4: Run complete verification suite & production build**

Run all checks after final edit:
1. `node --test d:\kampai-school-main\tests\cross-math-engine.test.mjs` → Expected: 5/5 pass
2. `pnpm verify:worksheet d:\kampai-school-main\public\games\math\cross-math-worksheet.html` → Expected: PASS (all checks, 0 failures)
3. `pnpm verify:worksheet` → Expected: PASSED 148 worksheet(s), 0 failure(s)
4. `node d:\kampai-school-main\scripts\verify-cross-math-worksheet.mjs` → Expected: PASS
5. `node d:\kampai-school-main\scripts\verify-all-worksheets-numbering.mjs` → Expected: All 148 worksheets verified
6. `node d:\kampai-school-main\tests\worksheet-page-count.test.mjs` → Expected: PASS
7. `node --test d:\kampai-school-main\tests\math-p4-worksheets.test.mjs` → Expected: 46/46 pass
8. `pnpm build` → Expected: exit code 0

- [ ] **Step 5: Apply migration (if authorized for Supabase target) & run `pnpm verify:worksheet:production`, then commit & push**

- Apply `617_publish_cross_math_worksheet.sql` to Supabase project `lkpqssbqxxpasidfqhpb` via Supabase MCP `apply_migration` and run `pnpm verify:worksheet:production` to confirm 100% live catalog parity.
- Stage ONLY task files explicitly, commit on `main`, push `origin main`, and update `walkthrough.md` with rendered screenshots.

---

## Self-Review Checklist
- **Spec Coverage:** Every user requirement mapped — reference 4-quadrant grid (`Task 1` & `Task 2`), procedural number generation & variety across ป.1–ป.6 (`Task 1`), fun interactive on-screen play/hint/check (`Task 2` & `Task 3`), step-by-step deductive reveal with Thai reasoning (`Task 1` & `Task 2`), saved sets cloud persistence (`Task 2` & `Task 4`), A4 printability verified in real Chromium (`Task 3` & `Task 4`).
- **Type & Interface Consistency:** `TOPOLOGIES`, `GRADE_PROFILES`, `generateCrossMathPuzzle`, `solveStepByStep`, `verifyPuzzle`, `WORKSHEET_KEY = 'math/cross-math'`, and CSS classes (`cm-grid`, `cm-cell-num`, `cm-cell-blank`, `cm-step-bar`) match verbatim across Tasks 1–4.
- **Review Focus Coverage:** All 5 failure modes have explicit automated tests in Tasks 1 and 3.
