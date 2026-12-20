# Phase 2: Phaser 3 Runtime & Shared Genre Engines v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Vendor a pinned self-hosted **Phaser 3** runtime + `kampai-phaser.js` bridge, add a shared **4-Pillar Mastery Re-Queue** utility, upgrade all existing `window.KampaiEngines` modules + `kampai-3d.js` with Core v2 Juice & Audio v2, and build 4 new reusable Genre Engines (`top-down-arena`, `racer-runner`, `puzzle-board`, `ar-motion`) ready to power Phases 4 and 6.

**Architecture:** All web engines remain plain sequential `<script>` modules registered on `window.KampaiEngines` (matching existing `classify-bucket-engine.js`, `connect-match-engine.js`, `vocab-quiz-engine.js`). Phaser 3 is vendored once at `public/games/vendor/phaser.min.js` with immutable Vercel caching and wrapped by `public/games/kampai-phaser.js` so scenes bind automatically to `KAMPAI.input`, `KampaiJuice` camera trauma/hit-stop, `KAMPAI.sound`, `KampaiVersus`, and `KampaiNet`. A shared `public/games/engine/mastery-loop.js` implements 3-act pacing, constructive mistake explanations, and spaced mastery re-queue across every genre engine.

**Tech Stack:** Phaser 3.88.x UMD (`public/games/vendor/phaser.min.js`), Vanilla JS IIFE (`public/games/engine/`), Three.js (`public/games/kampai-3d.js`), `kampai-sdk.js` v2, `kampai-juice.js`, `kampai-versus.js`, `kampai-net.js`, Node.js ESM (`jsdom`, `node:assert/strict`), Playwright (`verify:game:all`).

**Spec:** [docs/superpowers/specs/2026-12-20-kampai-games-evolution-design.md](../specs/2026-12-20-kampai-games-evolution-design.md)

---

## Global Constraints

- Self-hosted Phaser 3 ONLY (`public/games/vendor/phaser.min.js`) — zero runtime CDN dependency.
- All engine scripts load cleanly in JSDOM (`verify:game` Check 7) without throwing when WebGL/Canvas is stubbed (Phaser helper falls back cleanly in JSDOM).
- Every genre engine wires 3 modes via `KampaiVersus`, uses `onPlay({ rng })` for deterministic P1/P2 question and obstacle sequences, clamps `dt <= 0.05s`, pauses on `visibilitychange`, and honors `prefers-reduced-motion` / `KampaiJuice.settings`.
- Every genre engine implements the **4-Pillar Learning-Gameplay Contract**: intrinsic learning mechanic, wrong-answer explanation + spaced mastery re-queue (never spoiling answer counts beforehand), 3-act round pacing (Warm-Up → Flow/Fever → Climax), and `gradeLevels` / curriculum metadata passthrough.

## Review Focus

1. **JSDOM Check 7 crash when loading Phaser 3:** `verify-game.mjs` evaluates `<script>` inside JSDOM which lacks full WebGL2; `kampai-phaser.js` must detect JSDOM / missing `Phaser` and provide a lightweight safe mount so `verify:game` Check 7 passes while real browsers run full Phaser 3 — pinned in Task 1.
2. **Infinite mastery re-queue preventing round completion:** Re-queuing missed questions must cap retries per item (default `maxRetries: 2`) and respect the round timer so a student is never trapped forever on one question — pinned in Task 2.
3. **Seeded RNG divergence in `KampaiEngines`:** Existing `classify-bucket-engine.js` and `connect-match-engine.js` used `Math.random()` directly inside `shuffle`; upgrading them must accept an optional `rng` function (defaulting to `Math.random`) so `KampaiVersus` P1 and P2 receive identical decks — pinned in Task 3.
4. **3D particle/camera memory leaks in `kampai-3d.js`:** Adding trauma offset and burst particles to `Kampai3D` must reuse pooled geometries/materials and dispose cleanly on `clearGroup()` / round restart — pinned in Task 3.
5. **Double score submission inside engine shells:** When an engine runs under `KampaiVersus` local/online mode, `vs.finish(score, info)` must short-circuit solo `KAMPAI.submitScore` so scores are never submitted twice — pinned in Task 4 & Task 5.

---

### Task 1: Vendor Pinned Phaser 3 & Build `public/games/kampai-phaser.js`

**Files:**
- Create: `public/games/vendor/phaser.min.js` (pinned Phaser 3.88.2 UMD minified build + license header)
- Create: `public/games/vendor/VERSION.json` (`{ "phaser": "3.88.2", "sha256": "..." }`)
- Create: `public/games/kampai-phaser.js`
- Modify: `vercel.json` (add `Cache-Control: public, max-age=31536000, immutable` for `/games/vendor/(.*)`)
- Test: `tests/kampai-phaser.test.mjs`

**Interfaces:**
- Consumes: `window.Phaser`, `window.KAMPAI`, `window.KampaiJuice`.
- Produces: `window.KampaiPhaser` with:
  - `createConfig({ parent, width, height, physics?, scene, backgroundColor? }): PhaserConfig` (sets `Phaser.Scale.FIT`, `CENTER_BOTH`, clamped physics timestep, and `Phaser.CANVAS` fallback when WebGL unavailable)
  - `attachJuice(scene): { update(dtMs), feedback(tier, opts), bindCamera(), cleanup() }` (wires `KampaiJuice.sampleCamera` to `scene.cameras.main.setScroll/setRotation` visual offset and `KampaiJuice.getTimeScale()` to `scene.time.timeScale` / `scene.physics.world.timeScale`, pauses on `visibilitychange`, cleans up on `scene.events.once('shutdown')`)
  - `readInput(scene, cursors?): { left, right, up, down, a, b }` (merges `KAMPAI.input` touch/keyboard with Phaser keys)
  - `isHeadlessStub(): boolean` (returns `true` inside JSDOM without full canvas rendering)

- [ ] **Step 1: Write the failing test**

Create `tests/kampai-phaser.test.mjs`:

```js
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

assert.ok(existsSync('public/games/vendor/phaser.min.js'), 'missing vendored phaser.min.js');
assert.ok(existsSync('public/games/vendor/VERSION.json'), 'missing vendor VERSION.json');

const dom = new JSDOM('<!doctype html><html><body><div id="game"></div></body></html>', { url: 'http://localhost/' });
dom.window.eval(readFileSync('public/games/kampai-juice.js', 'utf8'));
dom.window.eval(readFileSync('public/games/kampai-phaser.js', 'utf8'));

const KP = dom.window.KampaiPhaser;
assert.equal(KP.isHeadlessStub(), true);
const cfg = KP.createConfig({ parent: 'game', width: 1280, height: 720, scene: [] });
assert.equal(cfg.width, 1280);
assert.equal(cfg.height, 720);

// attachJuice binds safely to mock scene and cleans up on shutdown
let timeScaleSet = 1;
const listeners = {};
const mockScene = {
  cameras: { main: { scrollX: 0, scrollY: 0, setRotation() {}, setScroll() {} } },
  time: { set timeScale(v) { timeScaleSet = v; }, get timeScale() { return timeScaleSet; } },
  events: { once(ev, cb) { listeners[ev] = cb; } },
};
const handle = KP.attachJuice(mockScene);
dom.window.KampaiJuice.hitStop(0.1, 0.05);
handle.update(16);
assert.equal(timeScaleSet, 0.05);
listeners.shutdown();
console.log('✅ kampai-phaser tests passed');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/kampai-phaser.test.mjs`
Expected: FAIL (`missing vendored phaser.min.js`).

- [ ] **Step 3: Vendor Phaser 3.88.x UMD, implement `kampai-phaser.js`, and add Vercel cache header**

Download/copy pinned `phaser.min.js` (official Phaser 3.88.2 dist minified UMD) into `public/games/vendor/phaser.min.js`, record version + SHA-256 in `public/games/vendor/VERSION.json`, implement `public/games/kampai-phaser.js`, and add immutable caching for `/games/vendor/(.*)` in `vercel.json`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/kampai-phaser.test.mjs`
Expected: PASS (`✅ kampai-phaser tests passed`).

- [ ] **Step 5: Commit**

```bash
git add public/games/vendor/ public/games/kampai-phaser.js vercel.json tests/kampai-phaser.test.mjs
git commit -m "feat(engine): vendor pinned Phaser 3 runtime and add kampai-phaser bridge"
```

---

### Task 2: Build Shared 4-Pillar Mastery Loop (`public/games/engine/mastery-loop.js`)

**Files:**
- Create: `public/games/engine/mastery-loop.js`
- Test: `tests/mastery-loop.test.mjs`

**Interfaces:**
- Consumes: Seeded `rng()` function, curriculum item array `[{ id, prompt, answer, explain, difficulty?: 1|2|3, indicatorCode? }]`.
- Produces: `window.KampaiEngines.createMasteryLoop({ items, rng, roundSize?, maxRetries?, feverThreshold? })` returning:
  - `next(): MasteryItem | null` (orders Act 1 easy warm-up → Act 2 flow → Act 3 climax; injects missed items after 2 intervening items up to `maxRetries: 2`)
  - `record(itemId: string, correct: boolean): { streak, fever, act: 1|2|3, reQueued: boolean, explanation: string, masteryPct: number }`
  - `stats(): { answered, correct, wrong, maxStreak, masteredCount, missedIds }`

- [ ] **Step 1: Write the failing test**

Create `tests/mastery-loop.test.mjs`:

```js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
dom.window.eval(readFileSync('public/games/engine/mastery-loop.js', 'utf8'));

function mulberry32(a) { return () => { let t = a += 0x6D2B79F5; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const items = Array.from({ length: 10 }, (_, i) => ({
  id: `q${i}`, prompt: `P${i}`, answer: `A${i}`, explain: `Because ${i}`, difficulty: i < 3 ? 1 : i < 7 ? 2 : 3,
}));

// Deterministic across identical seeds
const loopA = dom.window.KampaiEngines.createMasteryLoop({ items, rng: mulberry32(42), maxRetries: 2 });
const loopB = dom.window.KampaiEngines.createMasteryLoop({ items, rng: mulberry32(42), maxRetries: 2 });
const firstA = loopA.next();
const firstB = loopB.next();
assert.equal(firstA.id, firstB.id);
assert.equal(firstA.difficulty, 1, 'Act 1 warm-up must pull difficulty 1 first');

// Wrong answer re-queues item up to maxRetries=2 then stops (no infinite loop)
const r1 = loopA.record(firstA.id, false);
assert.equal(r1.reQueued, true);
assert.equal(r1.explanation, firstA.explain);
let seenAgain = 0;
for (let step = 0; step < 30; step++) {
  const it = loopA.next();
  if (!it) break;
  if (it.id === firstA.id) { seenAgain++; loopA.record(it.id, false); }
  else loopA.record(it.id, true);
}
assert.equal(seenAgain, 2, 'missed item must re-appear exactly maxRetries times');
console.log('✅ mastery-loop tests passed');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/mastery-loop.test.mjs`
Expected: FAIL (`ENOENT` for `public/games/engine/mastery-loop.js`).

- [ ] **Step 3: Implement `public/games/engine/mastery-loop.js`**

Implement `window.KampaiEngines.createMasteryLoop` with Fisher-Yates shuffle parameterized by `rng`, 3-act difficulty bucket ordering (`20%` Act 1 easy, `60%` Act 2 medium/mixed, `20%` Act 3 hard/climax), streak + fever tracking (`feverThreshold = 4`), and capped spaced retry queue (`maxRetries = 2`, offset `+2` items ahead).

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/mastery-loop.test.mjs`
Expected: PASS (`✅ mastery-loop tests passed`).

- [ ] **Step 5: Commit**

```bash
git add public/games/engine/mastery-loop.js tests/mastery-loop.test.mjs
git commit -m "feat(engine): add shared 4-pillar mastery re-queue and 3-act pacing helper"
```

---

### Task 3: Upgrade Existing `window.KampaiEngines` Modules & `kampai-3d.js` with Core v2

**Files:**
- Modify: `public/games/engine/classify-bucket-engine.js`
- Modify: `public/games/engine/connect-match-engine.js`
- Modify: `public/games/engine/vocab-quiz-engine.js`
- Modify: `public/games/engine/platformer-2d/index.html` & `public/games/engine/platformer-2d/game.js`
- Modify: `public/games/engine/quiz/index.html` & `public/games/engine/quiz/game.js`
- Modify: `public/games/engine/matching/index.html` & `public/games/engine/matching/game.js`
- Modify: `public/games/kampai-3d.js`
- Test: `tests/kampai-engines-upgrade.test.mjs`

**Interfaces:**
- Consumes: `window.KampaiJuice`, `window.KAMPAI.sound` v2, `window.KampaiEngines.createMasteryLoop`.
- Produces:
  - Deterministic `rng` option on `classify-bucket-engine.js`, `connect-match-engine.js`, `vocab-quiz-engine.js`, plus optional `onWrongExplain(item)` & Core v2 `KampaiJuice.feedback` / `KAMPAI.sound.streak` hooks.
  - `platformer-2d/game.js` upgraded with coyote time (`0.1s`), jump buffer (`0.1s`), squash & stretch on jump/land, pooled dust/star particles, trauma camera shake, and `KAMPAI.sound.jump()/land()/coin()/streak()`.
  - `Kampai3D` extended with `addCameraTrauma(amount)`, `updateJuice(dtSec, camera)`, `spawnBurst3D(scene, pos, color, count)` (pooled geometry/material, disposed cleanly inside `clearGroup()`).

- [ ] **Step 1: Write the failing test**

Create `tests/kampai-engines-upgrade.test.mjs` verifying:
- `classify-bucket-engine.js` & `connect-match-engine.js` produce identical shuffled orders when passed the same seeded `rng`.
- `Kampai3D.addCameraTrauma`, `Kampai3D.updateJuice`, and `Kampai3D.spawnBurst3D` exist and run cleanly under JSDOM mock `THREE`, and `clearGroup` cleans pooled burst meshes without leaking.
- `platformer-2d/index.html`, `quiz/index.html`, `matching/index.html` load `/games/kampai-juice.js`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/kampai-engines-upgrade.test.mjs`
Expected: FAIL (`Kampai3D.addCameraTrauma is not a function` / missing `kampai-juice.js`).

- [ ] **Step 3: Implement upgrades across the 6 existing engines and `kampai-3d.js`**

- Parameterize `shuffle(arr, rng)` in `classify-bucket-engine.js`, `connect-match-engine.js`, and `vocab-quiz-engine.js` (defaulting to `Math.random` for backward compatibility) and hook optional `KampaiJuice.feedback` + `KAMPAI.sound.streak(streak)` + wrong-answer explanation display.
- Upgrade `platformer-2d`, `quiz`, and `matching` shells to load `kampai-juice.js` + `mastery-loop.js`, wire Audio v2 cues, and enforce `dt <= 0.05s` + `visibilitychange` pause.
- Add pooled 3D burst particles and trauma camera offset helper to `public/games/kampai-3d.js` (respecting `KampaiJuice.settings.get().reduceShake` and disposing properly in `clearGroup`).

- [ ] **Step 4: Run unit tests + `verify:game:all` on upgraded engine shells**

Run: `node tests/kampai-engines-upgrade.test.mjs`
Expected: PASS.

Run: `pnpm verify:game:all -- public/games/engine/platformer-2d` (and `quiz`, `matching`)
Expected: PASS across all 3 viewports + 2 rounds.

- [ ] **Step 5: Commit**

```bash
git add public/games/engine/ public/games/kampai-3d.js tests/kampai-engines-upgrade.test.mjs
git commit -m "feat(engine): upgrade existing KampaiEngines and Kampai3D with Core v2 juice, audio, and seeded RNG"
```

---

### Task 4: Build New Genre Engines (`top-down-arena` & `racer-runner` on Phaser 3)

**Files:**
- Create: `public/games/engine/top-down-arena/{index.html,style.css,config.js,data.js,game.js,cover.svg}`
- Create: `public/games/engine/racer-runner/{index.html,style.css,config.js,data.js,game.js,cover.svg}`
- Test: `tests/kampai-phaser-engines.test.mjs`

**Interfaces:**
- Consumes: `/games/vendor/phaser.min.js`, `/games/kampai-phaser.js`, `/games/kampai-sdk.js`, `/games/kampai-juice.js`, `/games/kampai-net.js`, `/games/kampai-match.js`, `/games/kampai-versus.js`, `/games/engine/mastery-loop.js`.
- Produces:
  - `window.KampaiEngines.TopDownArena.mount(config, data)`: Phaser 3 top-down arena where moving/shooting/collecting curriculum targets drives wave defense & combo fever; includes virtual joystick + WASD/Arrows, `KampaiJuice` hit-stop/shake/particles, mistake explanation toast + mastery re-queue, and `KampaiVersus` 3 modes.
  - `window.KampaiEngines.RacerRunner.mount(config, data)`: Phaser 3 3-lane runner/racer where choosing the right curriculum gate/lane triggers turbo boost + particles, wrong gate triggers explanation + stumble + re-queue, and online mode renders smooth rival racers via `kampai-net.js` (`match.opponents()`).

- [ ] **Step 1: Write the failing test**

Create `tests/kampai-phaser-engines.test.mjs` validating both engine folders exist, load vendored `/games/vendor/phaser.min.js` (no external CDN), load `kampai-juice.js` + `kampai-versus.js` + `mastery-loop.js`, and expose `KampaiEngines.TopDownArena.mount` & `KampaiEngines.RacerRunner.mount` cleanly in JSDOM without double-submitting scores when `vs.finish()` returns `true`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/kampai-phaser-engines.test.mjs`
Expected: FAIL (`ENOENT` for `top-down-arena` / `racer-runner`).

- [ ] **Step 3: Implement `top-down-arena` and `racer-runner` Phaser 3 genre engines**

Build both data-driven engine folders reading `window.GAME_CONFIG` + `window.GAME_DATA` (with default demo curriculum datasets so each folder is immediately playable and verifiable standalone), wiring `KampaiPhaser.attachJuice`, `KAMPAI.sound` v2, `KampaiVersus`, `KampaiNet` (`racer-runner`), and all Quality Contract v2 hooks (`data-kampai-action="start|finish-test|restart"`, `#kampai-result`, `:focus-visible`, `prefers-reduced-motion`, `>= 44px` touch targets, `1280×720` SVG cover).

- [ ] **Step 4: Run unit tests + `verify:game:all` on both new Phaser engines**

Run: `node tests/kampai-phaser-engines.test.mjs`
Expected: PASS.

Run: `pnpm verify:game:all -- public/games/engine/top-down-arena` and `pnpm verify:game:all -- public/games/engine/racer-runner`
Expected: PASS (3 viewports + 2 rounds + zero console/page errors).

- [ ] **Step 5: Commit**

```bash
git add public/games/engine/top-down-arena/ public/games/engine/racer-runner/ tests/kampai-phaser-engines.test.mjs
git commit -m "feat(engine): add Phaser 3 top-down-arena and racer-runner genre engines"
```

---

### Task 5: Build New Genre Engines (`puzzle-board` & `ar-motion`)

**Files:**
- Create: `public/games/engine/puzzle-board/{index.html,style.css,config.js,data.js,game.js,cover.svg}`
- Create: `public/games/engine/ar-motion/{index.html,style.css,config.js,data.js,game.js,cover.svg}`
- Test: `tests/kampai-puzzle-ar-engines.test.mjs`

**Interfaces:**
- Consumes: `kampai-sdk.js`, `kampai-juice.js`, `kampai-versus.js`, `mastery-loop.js`, plus `kampai-hands.js` / `kampai-ar.js` (for `ar-motion`).
- Produces:
  - `window.KampaiEngines.PuzzleBoard.mount(config, data)`: Grid/tile logic engine supporting match-combine, sequence-order, and equation-tile puzzles with single-step undo, eased tile pop/cascade animations, combo multiplier, mistake explanation + re-queue, and `KampaiVersus` seeded boards.
  - `window.KampaiEngines.ArMotion.mount(config, data)`: Unified AR engine supporting `mode: 'hands' | 'zone'` (delegating to `KampaiHands` or `KampaiAR`), mandatory zero-camera tap fallback, `hands.stop(); hands = null;` clean restart per `AR-GAME.md §4.12`, `KampaiJuice` burst feedback, and `KampaiVersus` turn-based camera rounds.

- [ ] **Step 1: Write the failing test**

Create `tests/kampai-puzzle-ar-engines.test.mjs` verifying both engine exports, seeded puzzle determinism, undo restoring prior grid state, `ar-motion` clean restart (`hands = null`), tap fallback availability without camera, and zero double score submission under `KampaiVersus`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/kampai-puzzle-ar-engines.test.mjs`
Expected: FAIL (`ENOENT` for `puzzle-board` / `ar-motion`).

- [ ] **Step 3: Implement `puzzle-board` and `ar-motion` genre engines**

Build both data-driven engine folders with complete Quality Contract v2 compliance, Core v2 Juice & Audio v2, 4-Pillar Mastery Loop, and `1280×720` covers.

- [ ] **Step 4: Run unit tests + `verify:game:all` on both engines**

Run: `node tests/kampai-puzzle-ar-engines.test.mjs`
Expected: PASS.

Run: `pnpm verify:game:all -- public/games/engine/puzzle-board` and `pnpm verify:game:all -- public/games/engine/ar-motion`
Expected: PASS (including Check 10 AR compliance on `ar-motion`).

- [ ] **Step 5: Commit**

```bash
git add public/games/engine/puzzle-board/ public/games/engine/ar-motion/ tests/kampai-puzzle-ar-engines.test.mjs
git commit -m "feat(engine): add puzzle-board and ar-motion shared genre engines"
```
