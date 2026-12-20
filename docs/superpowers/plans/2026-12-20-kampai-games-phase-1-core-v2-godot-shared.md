# Phase 1: Kampai Core v2 (Juice + Audio v2) & Godot 4.4 Shared-WASM Runtime Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the zero-build **Kampai Core v2** shared runtime (`public/games/kampai-juice.js` + `public/games/kampai-sdk.js` Audio Engine v2 within `<= 25 KB` gzipped combined) AND consolidate Godot 4.4.1 into a single shared `.wasm` runtime (`public/games/godot-runtime/`) + shared GDScript addon library (`godot-projects/_shared/`), reclaiming 43.7 MB immediately by migrating `math-survivors` and `thai-mario-vocab`.

**Architecture:** All shared web modules stay plain sequential `<script>` IIFEs with zero bundler. `kampai-juice.js` implements engine-neutral trauma camera shake, race-safe wall-clock hit-stop, easing curves, DOM/Canvas squash & stretch, a 120-slot pooled particle ring buffer, floating popups, importance tiers (`small`/`medium`/`large`), and a WCAG 2.3.1 rolling 1-second flash rate limiter (`<= 3` flashes/sec). `kampai-sdk.js` expands `KAMPAI.sound` additively (16+ pitch-varied SFX, combo scale, multi-voice synth BGM + intensity hook, automatic TTS ducking, persisted volume sliders). Godot web exports share one `godot44.wasm` + `godot44.js` loaded by `kampai-godot-loader.js`.

**Tech Stack:** Vanilla ES5/ES6 IIFE (`public/games/kampai-*.js`), Web Audio API, Web Speech API, Godot 4.4.1 GDScript & WebAssembly export, Node.js ESM tests (`jsdom`, `node:assert/strict`, `node:zlib`), Playwright (`verify:game:all`).

**Spec:** [docs/superpowers/specs/2026-12-20-kampai-games-evolution-design.md](../specs/2026-12-20-kampai-games-evolution-design.md)

---

## Global Constraints

- Zero build step for `public/games/kampai-*.js`; plain `<script src>` loading; no ES `import`/`export`.
- Combined size budget: `gzip(kampai-sdk.js) + gzip(kampai-juice.js) <= 25,600` bytes (`<= 25 KB`), uncompressed combined `<= 102,400` bytes (`<= 100 KB`).
- 100% backward compatible with all 157 existing SDK games (`correct/wrong/timeUp/gameOver/speak/speakBilingual/fxFlash/defaultBgm/bgmStart/bgmStop/mountToggles` retain exact existing behavior).
- WCAG 2.3.1 photosensitivity: never emit `> 3` large flashes in any rolling `1000ms` window; honor `prefers-reduced-motion: reduce`, `kampai_reduce_shake`, and `kampai_reduce_flash`.
- Single shared Godot 4.4.1 runtime at `public/games/godot-runtime/godot44.{wasm,js}` — zero per-game `.wasm` copies left in `math-survivors` or `thai-mario-vocab`.

## Review Focus

1. **Overlapping hit-stops restoring timeScale prematurely:** Two `hitStop()` calls 30ms apart must let only the newest call restore `timeScale` to `1.0`, and must use wall-clock `performance.now()` so timeScale `0` never deadlocks — pinned in Task 1.
2. **Photosensitivity burst (>3 flashes in 1 second):** Rapid spamming of `flash()` / `feedback('large')` must clamp full-screen flashes to `<= 3` per rolling `1000ms`, degrading excess calls to a gentle static border tint — pinned in Task 1.
3. **WebAudio suspended / missing `AudioContext` (JSDOM, iOS Safari before gesture, headless CI):** Every `KAMPAI.sound.*` call must fail silently without throwing or blocking game logic — pinned in Task 2.
4. **TTS speech error/cancellation leaving BGM permanently ducked:** If `SpeechSynthesisUtterance` triggers `onerror` or `stopSpeak()` is called mid-utterance, BGM gain must reliably restore to full user volume — pinned in Task 2.
5. **Godot shared runtime path resolution & `kampai_test=1` compatibility:** Migrating `math-survivors` and `thai-mario-vocab` to `/games/godot-runtime/godot44` must resolve relative `.pck` URLs cleanly under `/games/{subject}/{slug}/` while preserving `?kampai_test=1` fast CI runs AND real WebGL2 boot — pinned in Task 4.

---

### Task 1: Build `public/games/kampai-juice.js` (Shared Game Feel Engine)

**Files:**
- Create: `public/games/kampai-juice.js`
- Test: `tests/kampai-juice.test.mjs`

**Interfaces:**
- Consumes: Optional `window.KAMPAI.sound` (gracefully degrades if absent).
- Produces: `window.KampaiJuice` with:
  - `version: '2.0.0'`
  - `ease`: `{ outBack(k), outCubic(k), inCubic(k), outBounce(k), inOutSine(k) }`
  - `addTrauma(amount: number): number` (clamps `[0, 1]`; scales by `0` when `reduceShake` or `prefers-reduced-motion`)
  - `sampleCamera(dtSec: number, opts?: { maxOffsetX?: number, maxOffsetY?: number, maxRoll?: number, decay?: number }): { offsetX: number, offsetY: number, roll: number, trauma: number }`
  - `shakeElement(el: HTMLElement, traumaAmount: number): void`
  - `hitStop(durationSec?: number, slowScale?: number): number` (returns monotonic id)
  - `getTimeScale(nowMs?: number): number`
  - `popElement(el: HTMLElement, opts?: { sx?: number, sy?: number, durMs?: number }): void`
  - `createSpringScale(opts?: { stiffness?: number, damping?: number })` → `{ trigger(sx, sy), update(dtSec): { sx, sy }, reset() }` (for Canvas sprite squash & stretch returning to `{ sx: 1, sy: 1 }`)
  - `createParticlePool(capacity?: number)` → `{ spawn(x, y, opts), update(dtSec), draw(ctx), clear(), activeCount() }` (default capacity `120`, zero per-hit heap allocations)
  - `spawnFloatingText(x: number, y: number, text: string, opts?: { color?: string, scale?: number, parent?: HTMLElement }): void`
  - `flash(opts?: { color?: string, durationMs?: number }): boolean` (returns `false` when rate-limited by WCAG `<= 3/sec` window or `reduceFlash`)
  - `feedback(tier: 'small'|'medium'|'large', opts?: { x?: number, y?: number, text?: string, sfx?: string, pool?: ParticlePool, targetEl?: HTMLElement }): void`
  - `settings`: `{ get(), set({ reduceShake?, reduceFlash? }) }` persisted in `localStorage` (`kampai_reduce_shake`, `kampai_reduce_flash`)
  - `reset(): void` (clears trauma, hit-stop, flash history, active DOM popups on round cleanup)

- [ ] **Step 1: Write the failing test**

Create `tests/kampai-juice.test.mjs` using `JSDOM` + `node:assert/strict`:

```js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const code = readFileSync('public/games/kampai-juice.js', 'utf8');
const dom = new JSDOM('<!doctype html><html><body><div id="stage"></div></body></html>', { url: 'http://localhost/' });
dom.window.eval(code);
const J = dom.window.KampaiJuice;

// 1. Trauma accumulates, clamps at 1, uses quadratic output, decays to 0
assert.equal(J.addTrauma(0.6), 0.6);
assert.equal(J.addTrauma(0.8), 1.0);
const s1 = J.sampleCamera(0.016);
assert.ok(Math.abs(s1.offsetX) <= 16 && Math.abs(s1.offsetY) <= 12);
for (let i = 0; i < 120; i++) J.sampleCamera(0.016);
assert.equal(J.sampleCamera(0.016).trauma, 0);

// 2. Overlapping hit-stop race guard (wall-clock)
let fakeNow = 1000;
dom.window.performance.now = () => fakeNow;
J.hitStop(0.08, 0.05); // ends 1080
fakeNow = 1030;
J.hitStop(0.10, 0.05); // ends 1130
fakeNow = 1090;
assert.equal(J.getTimeScale(fakeNow), 0.05, 'older hit-stop must not restore early');
fakeNow = 1135;
assert.equal(J.getTimeScale(fakeNow), 1.0, 'newest hit-stop restores timeScale');

// 3. Pooled particles never exceed capacity
const pool = J.createParticlePool(120);
for (let i = 0; i < 200; i++) pool.spawn(10, 10, { count: 1, shape: 'star' });
assert.equal(pool.activeCount(), 120);
pool.update(2.0);
assert.equal(pool.activeCount(), 0);

// 4. WCAG 2.3.1 flash rate limiter (<= 3 per rolling 1000ms)
J.reset();
fakeNow = 5000;
assert.equal(J.flash({}), true);
assert.equal(J.flash({}), true);
assert.equal(J.flash({}), true);
assert.equal(J.flash({}), false, '4th flash within 1000ms must be throttled');
fakeNow = 6050;
assert.equal(J.flash({}), true, 'flash allowed again after 1000ms window');

// 5. Canvas spring squash & stretch returns to rest (1, 1)
const spr = J.createSpringScale();
spr.trigger(1.3, 0.7);
let sc = spr.update(0.016);
assert.notEqual(sc.sx, 1);
for (let i = 0; i < 120; i++) sc = spr.update(0.016);
assert.ok(Math.abs(sc.sx - 1) < 0.01 && Math.abs(sc.sy - 1) < 0.01, 'spring scale must return to rest');

// 6. Reduced-shake accessibility
J.settings.set({ reduceShake: true });
assert.equal(J.addTrauma(0.8), 0);
console.log('✅ kampai-juice unit tests passed');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/kampai-juice.test.mjs`
Expected: FAIL with `ENOENT` for `public/games/kampai-juice.js`.

- [ ] **Step 3: Implement `public/games/kampai-juice.js`**

Write the zero-dependency IIFE in `public/games/kampai-juice.js` implementing every method in the `Interfaces` block:
- Trauma camera sampler uses summed incommensurate sines (`0.6 * Math.sin(t * 11 + seed) + 0.4 * Math.sin(t * 23 + seed * 2)`), default `maxOffsetX: 12`, `maxOffsetY: 9`, `maxRoll: 0.08`, `decay: 1.25`.
- Importance tier table pinned verbatim to spec: `small` (`trauma: 0.15`, `hitStop: 0`, `particles: 4`), `medium` (`trauma: 0.40`, `hitStop: 0.045`, `particles: 10`, `flash: true`), `large` (`trauma: 0.78`, `hitStop: 0.11`, `particles: 28`, `flash: true`).
- Ring-buffer particle pool supports `spark`, `star`, `ring`, `confetti`, `dust` with zero per-hit allocations.
- Automatically reads `matchMedia('(prefers-reduced-motion: reduce)')` and `localStorage` keys `kampai_reduce_shake` / `kampai_reduce_flash`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/kampai-juice.test.mjs`
Expected: PASS (`✅ kampai-juice unit tests passed`).

- [ ] **Step 5: Commit**

```bash
git add public/games/kampai-juice.js tests/kampai-juice.test.mjs
git commit -m "feat(games): add shared kampai-juice game feel engine"
```

---

### Task 2: Upgrade `public/games/kampai-sdk.js` with Audio Engine v2 & Budget Guard

**Files:**
- Modify: `public/games/kampai-sdk.js:637-771`
- Test: `tests/kampai-audio-v2.test.mjs`

**Interfaces:**
- Consumes: Existing `window.KAMPAI.sound` state (`_sfxOn`, `_ttsOn`, `_bgmOn`, `_actx`, `_bgmGain`, `_bgmAudio`).
- Produces: Additive methods on `window.KAMPAI.sound`:
  - `play(name: string, opts?: { pitch?: number, jitter?: number, volume?: number }): boolean`
  - Shorthands: `click()`, `hover()`, `jump()`, `land()`, `coin()`, `hit()`, `dash()`, `powerup()`, `streak(comboCount: number)`, `countdown(n: number)`, `levelUp()`, `bossWarn()`, `victory()`
  - `setBgmIntensity(level: number): Sound` (clamped `0..1`; scales synth tempo/harmony accent during fever/final rush)
  - `setSfxVolume(vol: number): Sound` / `getSfxVolume(): number` (persisted `mr_sfx_vol`, default `1.0`)
  - `setBgmVolume(vol: number): Sound` / `getBgmVolume(): number` (persisted `mr_bgm_vol`, default `0.8`)
  - Presets extended with `'arcade'`, `'adventure'`, `'boss'` (multi-voice bass + melody + soft percussion pulse)
  - `isDucked(): boolean` — reports whether automatic TTS BGM ducking is currently active
  - Automatic BGM ducking to `25%` (`0.25 * userBgmVol`) over `120ms` while `speak()` / `speakBilingual()` is active, restoring over `300ms` on `onend`, `onerror`, or `stopSpeak()`.

- [ ] **Step 1: Write the failing test (including size budget assertion)**

Create `tests/kampai-audio-v2.test.mjs`:

```js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { JSDOM } from 'jsdom';

const sdkCode = readFileSync('public/games/kampai-sdk.js', 'utf8');
const juiceCode = readFileSync('public/games/kampai-juice.js', 'utf8');

// Budget check: <= 25 KB gzipped combined, <= 100 KB uncompressed combined
const rawTotal = Buffer.byteLength(sdkCode) + Buffer.byteLength(juiceCode);
const gzTotal = gzipSync(sdkCode).length + gzipSync(juiceCode).length;
assert.ok(rawTotal <= 102400, `raw combined ${rawTotal} > 100 KB`);
assert.ok(gzTotal <= 25600, `gzip combined ${gzTotal} > 25 KB`);

// Zero-AudioContext resilience (JSDOM has no AudioContext)
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
dom.window.eval(sdkCode);
const S = dom.window.KAMPAI.sound;

for (const fn of ['correct', 'wrong', 'timeUp', 'gameOver', 'click', 'hover', 'jump', 'land', 'coin', 'hit', 'dash', 'powerup', 'levelUp', 'bossWarn', 'victory']) {
  assert.equal(typeof S[fn], 'function', `missing KAMPAI.sound.${fn}`);
  assert.doesNotThrow(() => S[fn]());
}
assert.doesNotThrow(() => S.streak(5));
assert.doesNotThrow(() => S.countdown(3));
assert.doesNotThrow(() => S.play('coin', { jitter: 0.06 }));
assert.doesNotThrow(() => S.setBgm('arcade').setBgmIntensity(0.8));

// Volume persistence
S.setSfxVolume(0.6);
S.setBgmVolume(0.4);
assert.equal(S.getSfxVolume(), 0.6);
assert.equal(S.getBgmVolume(), 0.4);
assert.equal(dom.window.localStorage.getItem('mr_sfx_vol'), '0.6');
assert.equal(dom.window.localStorage.getItem('mr_bgm_vol'), '0.4');

// TTS ducking restores cleanly on both onerror and stopSpeak
const utterances = [];
dom.window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; utterances.push(this); } };
dom.window.speechSynthesis = { speaking: false, pending: false, getVoices: () => [], speak(u) { this._last = u; }, cancel() {} };
S.speak('apple', 'en-US', false);
assert.equal(S.isDucked(), true);
utterances[utterances.length - 1].onerror?.();
assert.equal(S.isDucked(), false, 'utterance onerror must restore BGM ducking');
S.speak('banana', 'en-US', false);
assert.equal(S.isDucked(), true);
S.stopSpeak();
assert.equal(S.isDucked(), false, 'stopSpeak must clear ducking state');
console.log(`✅ kampai-audio-v2 passed (raw=${rawTotal}B, gzip=${gzTotal}B)`);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/kampai-audio-v2.test.mjs`
Expected: FAIL (`missing KAMPAI.sound.click`).

- [ ] **Step 3: Implement Audio Engine v2 in `public/games/kampai-sdk.js`**

Update the `AUDIO` section (`public/games/kampai-sdk.js:637-771`):
- Add `mr_sfx_vol` / `mr_bgm_vol` persistence, `setSfxVolume`/`getSfxVolume`/`setBgmVolume`/`getBgmVolume`, and scale all `_blip`/`_note` and BGM (`_bgmGain` / `_bgmAudio.volume`) outputs through them.
- Add `SFX_RECIPES` table for all 16 cues with default `±6%` pitch micro-variation (`1 + (Math.random() * 2 - 1) * jitter`); implement `streak(combo)` climbing a C-major pentatonic scale capped at step 10 + harmonic sparkle.
- Add `'arcade'`, `'adventure'`, `'boss'` to `BGM_PRESETS` and enhance `_bgmTick()` with bass + melody + gentle filtered noise/triangle hi-hat accent scaled by `_bgmIntensity` (`0..1`).
- Wrap `speak()` and `speakBilingual()` with `_setDucked(true)` on start and `_setDucked(false)` on `onend`, `onerror`, and `stopSpeak()`, ramping `_bgmGain` / `_bgmAudio.volume` smoothly to `0.25x` and back. Keep `KAMPAI.version = '2.0.0'`.

- [ ] **Step 4: Run Audio v2 tests + existing game tooling regression**

Run: `node tests/kampai-audio-v2.test.mjs && pnpm test:game-tooling`
Expected: Both PASS, and combined size stays `<= 25 KB` gzipped.

- [ ] **Step 5: Commit**

```bash
git add public/games/kampai-sdk.js tests/kampai-audio-v2.test.mjs
git commit -m "feat(sdk): upgrade KAMPAI.sound to Audio Engine v2 with ducking and 16+ SFX"
```

---

### Task 3: Create Shared Godot 4.4.1 Runtime, `_shared/*.gd` Library & Export Script

**Files:**
- Create: `public/games/godot-runtime/godot44.wasm` (copied from verified identical `math_survivors.wasm`, SHA-256 `E4A43DBAE28662B2A68F6136857A94DB6695430901515800B9883F6327CB7116`)
- Create: `public/games/godot-runtime/godot44.js` (copied from Godot 4.4.1 web loader JS)
- Create: `public/games/godot-runtime/kampai-godot-loader.js`
- Create: `godot-projects/_shared/kampai_bridge.gd`
- Create: `godot-projects/_shared/kampai_juice.gd`
- Create: `godot-projects/_shared/kampai_audio.gd`
- Create: `scripts/export-godot-pck.mjs`
- Modify: `vercel.json` (add immutable cache header for `/games/godot-runtime/godot44.(wasm|js)`)
- Test: `tests/godot-shared-runtime.test.mjs`

**Interfaces:**
- Consumes: `window.KAMPAI`, `window.KampaiJuice` (settings sync).
- Produces: `window.KampaiGodot` with:
  - `RUNTIME_BASE: '/games/godot-runtime/godot44'`
  - `boot({ canvas, mainPack, loadingEl?, progressEl?, onProgress?, onError? }): Promise<EngineInstance>` (caches script load, handles `?kampai_test=1` fast skip unless `?godot_live=1` is present, shows visible WebGL2 recovery UI on failure)
  - `createBridgeState(defaults)`: builds standardized `window.KAMPAI_BRIDGE_IN` synced with `KAMPAI.sound` mute/volume and `KampaiJuice.settings` (`reduceShake`, `reduceFlash`)
  - `godot-projects/_shared/kampai_bridge.gd` v2 emitting `external_start_requested`, `external_pause_changed`, `external_versus_opponents`, pushing `onHud`, `onScoreReport`, `onToast`, `onRoundEnd`.
  - `godot-projects/_shared/kampai_juice.gd` exposing `add_trauma(amount)`, `hit_stop(duration, slow)`, `pop(node)`, `feedback(pos, tier)` honoring `reduce_shake` / `reduce_flash`.

- [ ] **Step 1: Write the failing test**

Create `tests/godot-shared-runtime.test.mjs`:

```js
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { JSDOM } from 'jsdom';

assert.ok(existsSync('public/games/godot-runtime/godot44.wasm'), 'missing shared godot44.wasm');
assert.ok(existsSync('public/games/godot-runtime/godot44.js'), 'missing shared godot44.js');
assert.ok(existsSync('public/games/godot-runtime/kampai-godot-loader.js'), 'missing loader');
assert.ok(existsSync('godot-projects/_shared/kampai_bridge.gd'), 'missing shared bridge gd');
assert.ok(existsSync('godot-projects/_shared/kampai_juice.gd'), 'missing shared juice gd');
assert.ok(existsSync('godot-projects/_shared/kampai_audio.gd'), 'missing shared audio gd');

const wasmHash = createHash('sha256').update(readFileSync('public/games/godot-runtime/godot44.wasm')).digest('hex').toUpperCase();
assert.equal(wasmHash, 'E4A43DBAE28662B2A68F6136857A94DB6695430901515800B9883F6327CB7116');

// Loader fast-skips in ?kampai_test=1 without ?godot_live=1
const dom = new JSDOM('<!doctype html><html><body><canvas id="c"></canvas></body></html>', { url: 'http://localhost/games/math/x/index.html?kampai_test=1' });
dom.window.eval(readFileSync('public/games/godot-runtime/kampai-godot-loader.js', 'utf8'));
assert.equal(dom.window.KampaiGodot.RUNTIME_BASE, '/games/godot-runtime/godot44');
const res = await dom.window.KampaiGodot.boot({ canvas: dom.window.document.getElementById('c'), mainPack: 'godot/x.pck' });
assert.equal(res.skippedForTest, true);

// Vercel immutable cache header for godot44.wasm only (not mutable kampai-*.js)
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
assert.ok(vercel.headers.some((h) => h.source.includes('godot-runtime/godot44')), 'missing cache header for shared godot44 runtime');
console.log('✅ godot shared runtime tests passed');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/godot-shared-runtime.test.mjs`
Expected: FAIL (`missing shared godot44.wasm`).

- [ ] **Step 3: Create shared runtime, loader, GDScript modules, export script, and Vercel cache rule**

- Copy `public/games/math/math-survivors/godot/math_survivors.wasm` → `public/games/godot-runtime/godot44.wasm` and `math_survivors.js` → `public/games/godot-runtime/godot44.js` (first verify `math_survivors.js` and `thai_mario.js` are identical or parameterize cleanly via `Engine({ executable: '/games/godot-runtime/godot44', mainPack })`).
- Implement `public/games/godot-runtime/kampai-godot-loader.js` (`window.KampaiGodot`) with WebGL2 capability pre-check, visible recovery message on error, `visibilitychange` auto-pause hook, and `?kampai_test=1` bypass (overridden when `?godot_live=1` is set).
- Implement `godot-projects/_shared/{kampai_bridge.gd, kampai_juice.gd, kampai_audio.gd}` following the `game-feel` skill patterns (`Camera2D` trauma^2 with summed sines, real-time `ignore_time_scale=true` hit-stop with `_hit_stop_id`, `TRANS_BACK` squash & stretch).
- Implement `scripts/export-godot-pck.mjs` (`--project <dir> --out <pck-path>`) checking `process.env.GODOT_BIN` and standard Windows paths; if found, runs `--headless --export-pack Web <out>`, otherwise prints exact Godot 4.4.1 Editor manual export steps and exits cleanly with non-zero code on missing `--check-only`.
- Add `Cache-Control: public, max-age=31536000, immutable` for `/games/godot-runtime/godot44.(wasm|js)` in `vercel.json` (do NOT mark `kampai-godot-loader.js` immutable).

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/godot-shared-runtime.test.mjs`
Expected: PASS (`✅ godot shared runtime tests passed`).

- [ ] **Step 5: Commit**

```bash
git add public/games/godot-runtime/ godot-projects/_shared/ scripts/export-godot-pck.mjs vercel.json tests/godot-shared-runtime.test.mjs
git commit -m "feat(godot): add single shared Godot 4.4.1 WASM runtime and _shared GDScript modules"
```

---

### Task 4: Migrate `math-survivors` & `thai-mario-vocab` to Shared Godot Runtime (Reclaim 43.7 MB)

**Files:**
- Modify: `public/games/math/math-survivors/index.html` & `public/games/math/math-survivors/game.js:673-715`
- Modify: `public/games/thai/thai-mario-vocab/index.html` & `public/games/thai/thai-mario-vocab/game.js:215-270`
- Delete: `public/games/math/math-survivors/godot/math_survivors.wasm`, `public/games/math/math-survivors/godot/math_survivors.js`
- Delete: `public/games/thai/thai-mario-vocab/godot/thai_mario.wasm`, `public/games/thai/thai-mario-vocab/godot/thai_mario.js`
- Create: `supabase/migrations/<NNN>_migrate_godot_games_shared_runtime.sql` (bump `game_docs.version` on both games)
- Test: `tests/godot-no-duplicate-wasm.test.mjs`

**Interfaces:**
- Consumes: `window.KampaiGodot.boot` from Task 3.
- Produces: Both games boot from `/games/godot-runtime/godot44` loading only `godot/{slug}.pck`, keeping `game_slug` unchanged.

- [ ] **Step 1: Write the failing duplicate-WASM regression test**

Create `tests/godot-no-duplicate-wasm.test.mjs`:

```js
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

function findWasm(dir, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) findWasm(p, out);
    else if (ent.name.endsWith('.wasm')) out.push(p.replaceAll('\\', '/'));
  }
  return out;
}
const found = findWasm('public/games');
assert.deepEqual(found, ['public/games/godot-runtime/godot44.wasm'], `unexpected extra wasm files: ${found.join(', ')}`);
console.log('✅ only single shared godot44.wasm exists in public/games');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/godot-no-duplicate-wasm.test.mjs`
Expected: FAIL listing `math_survivors.wasm` and `thai_mario.wasm`.

- [ ] **Step 3: Switch both games to `kampai-godot-loader.js`, delete per-game `.wasm`/`.js`, and bump `game_docs`**

- Add `<script src="/games/godot-runtime/kampai-godot-loader.js"></script>` to `index.html` of both `math-survivors` and `thai-mario-vocab`.
- Replace local `ensureGodotScript()` / `bootGodotEngine()` in both `game.js` files with `KampaiGodot.boot({ canvas, mainPack: 'godot/<name>.pck', loadingEl, progressEl })`.
- Remove duplicate `.wasm` and `.js` copies inside `public/games/math/math-survivors/godot/` and `public/games/thai/thai-mario-vocab/godot/` (keep `.pck` intact!).
- Create migration `<NNN>_migrate_godot_games_shared_runtime.sql` bumping `game_docs.version` and `updated_at = now()` for `math-survivors` and `thai-mario-vocab`.

- [ ] **Step 4: Run duplicate-WASM test and `verify:game:all` on both games**

Run: `node tests/godot-no-duplicate-wasm.test.mjs`
Expected: PASS.

Run: `pnpm verify:game:all -- public/games/math/math-survivors` and `pnpm verify:game:all -- public/games/thai/thai-mario-vocab`
Expected: Both PASS (`status: "passed"` across 360×800, 768×1024, 1280×720 + 2 rounds).

- [ ] **Step 5: Commit**

```bash
git add public/games/math/math-survivors/ public/games/thai/thai-mario-vocab/ supabase/migrations/*_migrate_godot_games_shared_runtime.sql tests/godot-no-duplicate-wasm.test.mjs
git commit -m "refactor(godot): migrate math-survivors and thai-mario-vocab to shared WASM runtime"
```
