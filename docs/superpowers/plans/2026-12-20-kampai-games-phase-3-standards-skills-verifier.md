# Phase 3: Standards, Skills, Templates & Automated Verifier v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Codify the Hybrid Tiered engine architecture, Game Feel ("juice"), Audio v2, and 4-Pillar Learning-Gameplay standards across `GAME.md`, `.agents/skills/kampai-game-dev/`, a new `.agents/skills/kampai-godot-dev/` skill, `public/GAME-PROMPT.md`, game templates, `scripts/create-game.mjs`, and `scripts/verify-game*.mjs` (Checks 13–15 + Browser Perf Gate + `--godot-live`).

**Architecture:** Because Phases 1–2 have already shipped real `kampai-juice.js`, `kampai-sdk.js` Audio v2, `godot-runtime/godot44.wasm`, `vendor/phaser.min.js`, and `kampai-phaser.js`, every upgraded template and new scaffold (`--type phaser`, `--type godot-flagship`) runs against real local runtimes and passes `verify:game:all --strict` end-to-end. Verifier Checks 13–15 emit warnings in legacy compatibility mode and fail in `--strict` mode (matching existing Check 12 ergonomics), except duplicate Godot `.wasm` (>5 MB inside a game folder), which always fails.

**Tech Stack:** Markdown standards & Agent Skills (`SKILL.md` + focused `references/*.md`), HTML/JS templates (`public/games/_template-*`), Node.js ESM CLI tools (`scripts/create-game.mjs`, `scripts/verify-game.mjs`, `scripts/verify-game-browser.mjs`, `scripts/test-game-tooling.mjs`), Playwright Chromium (SwiftShader WebGL2 for `--godot-live`).

**Spec:** [docs/superpowers/specs/2026-12-20-kampai-games-evolution-design.md](../specs/2026-12-20-kampai-games-evolution-design.md)

---

## Global Constraints

- Follow `GAME.md` and `.agents/skills/kampai-game-dev/` progressive disclosure rules: keep `SKILL.md` concise (`<= 80` lines) and route detailed recipes into focused `references/*.md` files.
- Never hardcode total check counts (e.g., "9/9") in docs or verifier messages — always reference named checks per `GAME.md` v1.65.0 rule.
- Preserve backward compatibility in non-strict `pnpm verify:game <legacy-file>` so legacy games not yet upgraded in Phase 6 do not break unrelated edits, while `--strict` (used by `verify:game:all` release gate) enforces Checks 13–15.
- Every template must include fallback stubs (`window.KAMPAI`, `window.KampaiJuice`, `window.KampaiVersus`) so standalone direct-open never throws `ReferenceError`.
- Documentation/skill-only changes do NOT create SQL migrations or bump game versions.

## Review Focus

1. **Skill/template drift breaking `pnpm test:game-tooling`:** Adding `_template-phaser` and `_template-godot` without extending `test-game-tooling.mjs` could let broken hooks or reload restarts slip into new scaffolds — pinned in Task 3.
2. **False failures on `teaching-media` files under Checks 13–15:** Check 13 (`audio-v2`) and Check 14 (`game-feel`) must skip or downgrade gracefully when `<meta name="kampai-content-kind" content="teaching-media">` is present, matching Check 5 & Check 11 — pinned in Task 4.
3. **Unpinned external CDN engine imports slipping past static review:** Loading `cdn.jsdelivr.net/npm/phaser` or `unpkg.com/phaser` must fail Check 15 (`shared-runtime-hygiene`) and direct the author to `/games/vendor/phaser.min.js` — pinned in Task 4.
4. **Godot `--godot-live` hanging indefinitely on headless machines without GPU:** `verify-game-browser.mjs --godot-live` must launch Chromium with `--use-gl=angle --use-angle=swiftshader --enable-webgl`, enforce a bounded `45s` boot timeout for `window.KAMPAI_GODOT_READY === true`, and report a clear diagnostic if WebGL2 fails rather than hanging — pinned in Task 5.
5. **Runaway intervals/RAF loops after game-over:** Browser Perf Gate must assert that after round end, no unhandled console/page errors occur and canvas/DOM remains responsive without growing unbounded DOM nodes — pinned in Task 5.

---

### Task 1: Upgrade `GAME.md` & Sync `public/GAME-PROMPT.md`

**Files:**
- Modify: `GAME.md`
- Modify: `public/GAME-PROMPT.md`
- Test: `tests/docs-contracts-sync.test.mjs`

**Interfaces:**
- Consumes: Final APIs from Phase 1 (`KampaiJuice`, `KAMPAI.sound` v2, `KampaiGodot`) and Phase 2 (`KampaiPhaser`, `KampaiEngines.*`, `mastery-loop.js`).
- Produces: Authoritative `GAME.md` v2 sections: **Engine Decision Tree v2**, **Game Feel & Audio v2 Standard** (importance tiers + WCAG `<= 3/sec` flash rule + `reduceShake`), **4-Pillar Pedagogy-in-Mechanics Standard**, **Phaser 3 & Shared Genre Engine Contract**, **Godot 4.4 Shared-WASM Standard**, and synced `public/GAME-PROMPT.md` for external AI tools.

- [ ] **Step 1: Write the failing documentation contract test**

Create `tests/docs-contracts-sync.test.mjs`:

```js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const gameMd = readFileSync('GAME.md', 'utf8');
const promptMd = readFileSync('public/GAME-PROMPT.md', 'utf8');

for (const term of ['kampai-juice.js', 'KampaiJuice', 'phaser.min.js', 'godot-runtime/godot44', 'KampaiGodot', '4-Pillar', 'audio-v2', 'game-feel', 'shared-runtime-hygiene', '--type phaser', '--type godot-flagship']) {
  assert.ok(gameMd.includes(term), `GAME.md missing required v2 contract term: ${term}`);
}
for (const term of ['kampai-juice.js', 'KampaiJuice', 'KAMPAI.sound.streak', 'reduceShake', '4-Pillar']) {
  assert.ok(promptMd.includes(term), `public/GAME-PROMPT.md missing required v2 term: ${term}`);
}
console.log('✅ GAME.md and GAME-PROMPT.md contract sync passed');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/docs-contracts-sync.test.mjs`
Expected: FAIL (`GAME.md missing required v2 contract term: kampai-juice.js`).

- [ ] **Step 3: Update `GAME.md` and `public/GAME-PROMPT.md`**

Add concise, scannable v2 sections to `GAME.md` (preserving all existing integration/scoring/migration/cover rules) and sync `public/GAME-PROMPT.md` including the `window.KampaiJuice` standalone fallback stub, Audio v2 cue cheat sheet, and the 4-Pillar learning-gameplay checklist. Update version footer in `GAME.md` to `v2.0.0`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/docs-contracts-sync.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add GAME.md public/GAME-PROMPT.md tests/docs-contracts-sync.test.mjs
git commit -m "docs(games): upgrade GAME.md and GAME-PROMPT.md to v2 hybrid engine and game-feel standards"
```

---

### Task 2: Upgrade `.agents/skills/kampai-game-dev/` & Create `.agents/skills/kampai-godot-dev/`

**Files:**
- Modify: `.agents/skills/kampai-game-dev/SKILL.md`
- Modify: `.agents/skills/kampai-game-dev/references/quality-contract.md`
- Modify: `.agents/skills/kampai-game-dev/references/test-matrix.md`
- Create: `.agents/skills/kampai-game-dev/references/game-feel-audio.md`
- Create: `.agents/skills/kampai-game-dev/references/pedagogy-mechanics.md`
- Create: `.agents/skills/kampai-game-dev/references/phaser-engine.md`
- Create: `.agents/skills/kampai-game-dev/references/godot-flagship.md`
- Create: `.agents/skills/kampai-godot-dev/SKILL.md`
- Test: `tests/skills-metadata.test.mjs`

**Interfaces:**
- Consumes: `GAME.md` v2, Phase 1–2 APIs (`KampaiJuice`, `KAMPAI.sound`, `KampaiPhaser`, `KampaiEngines`, `KampaiGodot`, `godot-projects/_shared/*.gd`).
- Produces: Valid YAML-frontmatter skills (`kampai-game-dev` v2 + `kampai-godot-dev`) with zero broken relative links and routing tables covering every game archetype.

- [ ] **Step 1: Write the failing skill validation test**

Create `tests/skills-metadata.test.mjs`:

```js
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const skills = [
  '.agents/skills/kampai-game-dev/SKILL.md',
  '.agents/skills/kampai-godot-dev/SKILL.md',
];
for (const sp of skills) {
  assert.ok(existsSync(sp), `missing skill: ${sp}`);
  const src = readFileSync(sp, 'utf8');
  assert.match(src, /^---\r?\nname:\s+[a-z0-9-]+\r?\ndescription:\s+.+/m, `invalid frontmatter in ${sp}`);
  // Verify every relative markdown link target exists
  for (const m of src.matchAll(/\]\((references\/[^)]+)\)/g)) {
    const target = resolve(dirname(sp), m[1]);
    assert.ok(existsSync(target), `broken reference link in ${sp}: ${m[1]}`);
  }
}
const qc = readFileSync('.agents/skills/kampai-game-dev/references/quality-contract.md', 'utf8');
assert.match(qc, /KampaiJuice|game-feel/i);
assert.match(qc, /3 flashes|WCAG 2\.3\.1/i);
console.log('✅ game skills metadata & references validation passed');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/skills-metadata.test.mjs`
Expected: FAIL (`missing skill: .agents/skills/kampai-godot-dev/SKILL.md`).

- [ ] **Step 3: Author skill updates and focused reference docs**

- Update `.agents/skills/kampai-game-dev/SKILL.md` routing table to link `game-feel-audio.md`, `pedagogy-mechanics.md`, `phaser-engine.md`, and `godot-flagship.md`, plus mention `--type phaser|godot-flagship` in `pnpm create:game`.
- Write the 4 concise references (`<= 120` lines each):
  - `game-feel-audio.md`: exact `KampaiJuice` tier presets, trauma/hit-stop pitfalls, `KAMPAI.sound` 16 cues + pitch jitter + TTS ducking, WCAG 2.3.1 flash cap.
  - `pedagogy-mechanics.md`: 4-Pillar Learning-Gameplay rubric, `createMasteryLoop`, intrinsic mechanic recipes by subject, anti-spoiler rule, elementary traversal timing (`>= 5s`).
  - `phaser-engine.md`: `/games/vendor/phaser.min.js` + `KampaiPhaser.createConfig/attachJuice/readInput`, scene shutdown cleanup, JSDOM safety.
  - `godot-flagship.md`: criteria for choosing Godot 4.4 vs Web, linking to `kampai-godot-dev`.
- Update `quality-contract.md` and `test-matrix.md` to include Core v2 Juice/Audio, shared runtime hygiene, and `--godot-live` checks.
- Create `.agents/skills/kampai-godot-dev/SKILL.md` covering `godot-projects/_shared/{kampai_bridge,kampai_juice,kampai_audio}.gd`, `.pck`-only export via `scripts/export-godot-pck.mjs`, `KampaiGodot.boot`, and `verify:game:browser -- --godot-live`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/skills-metadata.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add .agents/skills/kampai-game-dev/ .agents/skills/kampai-godot-dev/ tests/skills-metadata.test.mjs
git commit -m "feat(skills): upgrade kampai-game-dev v2 and add kampai-godot-dev skill"
```

---

### Task 3: Upgrade All Game Templates, Add `_template-phaser/` & `_template-godot/`, and Extend `create-game.mjs`

**Files:**
- Modify: `public/games/_template-folder/{index.html,game.js}`
- Modify: `public/games/_template-versus.html`
- Modify: `public/games/_template-orient/{index.html,game.js}`
- Modify: `public/games/_template-ar/{index.html,game.js}`
- Modify: `public/games/_template-ar-hands/{index.html,game.js}`
- Create: `public/games/_template-phaser/{index.html,style.css,config.js,data.js,game.js,cover.svg}`
- Create: `public/games/_template-godot/{index.html,style.css,config.js,data.js,game.js,cover.svg,godot/.gitkeep}`
- Modify: `scripts/create-game.mjs` (support `--type phaser` and `--type godot-flagship`)
- Modify: `scripts/test-game-tooling.mjs` (cover all 7 templates + new generator types + `kampai-juice.js` & `KAMPAI.sound.mountToggles` checks)

**Interfaces:**
- Consumes: `kampai-juice.js`, `kampai-sdk.js` v2, `kampai-phaser.js`, `vendor/phaser.min.js`, `godot-runtime/kampai-godot-loader.js`.
- Produces: `pnpm create:game -- --subject <subj> --slug <slug> --type standard|versus|orient|ar-zone|ar-hands|phaser|godot-flagship`.

- [ ] **Step 1: Update `scripts/test-game-tooling.mjs` first with failing assertions for new templates & generator types**

Add assertions in `scripts/test-game-tooling.mjs` for:
- `create-game.mjs --type phaser --dry-run` and `--type godot-flagship --dry-run` exiting `0`.
- `_template-phaser/index.html` and `_template-godot/index.html` included in the template loop.
- Every template includes `kampai-juice.js` (or `KampaiGodot` for `_template-godot`), `KAMPAI.sound.mountToggles`, and `KampaiJuice` fallback stub.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test:game-tooling`
Expected: FAIL (`type ไม่รองรับ: phaser`, missing `_template-phaser`).

- [ ] **Step 3: Upgrade existing 5 templates, create `_template-phaser/` & `_template-godot/`, and update `create-game.mjs`**

- Wire `/games/kampai-juice.js` + standalone `window.KampaiJuice` stub + `KampaiJuice.feedback('medium', ...)` + `KampaiJuice.reset()` on restart into `_template-folder`, `_template-versus.html`, `_template-orient`, `_template-ar`, and `_template-ar-hands`.
- Create `_template-phaser/` using `/games/vendor/phaser.min.js` + `/games/kampai-phaser.js` + `/games/engine/mastery-loop.js` + `KampaiVersus` + `1280×720` SVG cover.
- Create `_template-godot/` using `/games/godot-runtime/kampai-godot-loader.js` + `KampaiGodot.boot` + `KampaiGodot.createBridgeState` + Pause/Settings modal (`vol-bgm`, `vol-sfx`, `chk-reduce-shake`, `chk-reduce-flash`) + `KampaiVersus` + `1280×720` SVG cover.
- Extend `allowedTypes` and `typeConfig` in `scripts/create-game.mjs` for `phaser` and `godot-flagship`.

- [ ] **Step 4: Run `pnpm test:game-tooling` and browser-verify both new templates**

Run: `pnpm test:game-tooling`
Expected: PASS (`✅ game tooling regression checks passed (7 templates + ...)`).

Run: `pnpm verify:game:browser -- public/games/_template-phaser` and `pnpm verify:game:browser -- public/games/_template-godot`
Expected: Both PASS across `360×800`, `768×1024`, `1280×720` + 2 rounds.

- [ ] **Step 5: Commit**

```bash
git add public/games/_template-* scripts/create-game.mjs scripts/test-game-tooling.mjs
git commit -m "feat(templates): add Phaser and Godot flagship templates and wire KampaiJuice across all scaffolds"
```

---

### Task 4: Add Static Checks 13–15 to `scripts/verify-game.mjs`

**Files:**
- Modify: `scripts/verify-game.mjs`
- Modify: `scripts/test-game-tooling.mjs` (assert Checks 13–15 patterns in `verify-game.mjs`)
- Test: `tests/verify-game-v2.test.mjs`

**Interfaces:**
- Consumes: `scanSource`, `html`, `gameDir`, `isTeachingMedia`, `strictMode` inside `scripts/verify-game.mjs`.
- Produces: 3 new named checks in CLI stdout and `.artifacts/game-verify/static.json`:
  - **Check 13 (`audio-v2`):** Requires `KAMPAI.sound` + `mountToggles` (skip for `teaching-media`; warn in non-strict, fail in `--strict`).
  - **Check 14 (`game-feel`):** Requires `kampai-juice.js` / `KampaiJuice` (or Godot `kampai-godot-loader.js` + `reduceShake` control) (skip for `teaching-media`; warn in non-strict, fail in `--strict`).
  - **Check 15 (`shared-runtime-hygiene`):** **Always FAIL** if (a) any `.wasm` file `> 5 MB` exists inside `gameDir` (must use `/games/godot-runtime/godot44.wasm`) OR (b) `html` loads Phaser/Pixi/Three game runtime from an unpinned external CDN (`cdn.jsdelivr.net/npm/phaser`, `unpkg.com/phaser`, `cdnjs.cloudflare.com/ajax/libs/phaser`).

- [ ] **Step 1: Write the failing test**

Create `tests/verify-game-v2.test.mjs` spawning `scripts/verify-game.mjs --json` against temporary fixtures inside `tmp/` verifying:
1. A fixture loading `https://cdn.jsdelivr.net/npm/phaser@3/dist/phaser.min.js` FAILS Check 15 (`shared-runtime-hygiene`).
2. A fixture folder containing a dummy 6 MB `local.wasm` FAILS Check 15 (`shared-runtime-hygiene`).
3. A `teaching-media` fixture skips Checks 13 & 14 without warnings.
4. A normal game missing `kampai-juice.js` WARNS in default mode (`exit 0`) and FAILS in `--strict` mode (`exit 1`).

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/verify-game-v2.test.mjs`
Expected: FAIL (`shared-runtime-hygiene` check not found in report).

- [ ] **Step 3: Implement Checks 13–15 in `scripts/verify-game.mjs` and register in `test-game-tooling.mjs`**

Add Check 13 (`audio-v2`), Check 14 (`game-feel`), and Check 15 (`shared-runtime-hygiene`) cleanly right after Check 12 in `scripts/verify-game.mjs`, and add pattern assertions for `audio-v2`, `game-feel`, and `shared-runtime-hygiene` in `scripts/test-game-tooling.mjs`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node tests/verify-game-v2.test.mjs && pnpm test:game-tooling`
Expected: Both PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/verify-game.mjs scripts/test-game-tooling.mjs tests/verify-game-v2.test.mjs
git commit -m "feat(verifier): add audio-v2, game-feel, and shared-runtime-hygiene checks to verify-game"
```

---

### Task 5: Add Browser Perf Gate & `--godot-live` SwiftShader Check to `scripts/verify-game-browser.mjs`

**Files:**
- Modify: `scripts/verify-game-browser.mjs`
- Modify: `package.json` (add `"verify:godot:live": "node scripts/verify-game-browser.mjs --godot-live"`)
- Test: `tests/verify-browser-godot-live.test.mjs`

**Interfaces:**
- Consumes: CLI flags `--godot-live`, `public/games/godot-runtime/godot44.wasm`.
- Produces:
  - **Browser Perf Gate** on every `verify:game:browser` run: asserts non-zero canvas bounding box when `<canvas>` exists (exempting `?kampai_test=1` Godot bypass), zero uncaught console/page errors after game-over, and bounded DOM node count (`<= 2500` nodes after 2 rounds to catch runaway popup/particle leaks).
  - **`--godot-live` mode:** Launches Playwright Chromium with `['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']`, appends `?godot_live=1` (NOT `kampai_test=1`), waits up to `45s` for `window.KAMPAI_GODOT_READY === true`, confirms `#godot-canvas` has non-zero size, sends a start sequence via `KAMPAI_BRIDGE_IN`, and verifies at least one `KAMPAI_BRIDGE_OUT` HUD/state update returns.

- [ ] **Step 1: Write the failing test**

Create `tests/verify-browser-godot-live.test.mjs` checking `--godot-live` flag parsing, SwiftShader launch args presence in `scripts/verify-game-browser.mjs`, DOM node ceiling assertion, and `package.json` script `verify:godot:live`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/verify-browser-godot-live.test.mjs`
Expected: FAIL (`--godot-live` not handled in `scripts/verify-game-browser.mjs`).

- [ ] **Step 3: Implement Browser Perf Gate & `--godot-live` in `scripts/verify-game-browser.mjs`**

Add `const godotLive = cliArgs.includes('--godot-live')`, SwiftShader launch args when `godotLive` is enabled, `KAMPAI_GODOT_READY` wait + bridge round-trip check, and DOM node count (`document.querySelectorAll('*').length <= 2500`) + post-round quiet check across all runs. Add `"verify:godot:live"` script in `package.json`.

- [ ] **Step 4: Run tests and live Godot smoke check on `math-survivors`**

Run: `node tests/verify-browser-godot-live.test.mjs && pnpm test:game-tooling`
Expected: PASS.

Run: `pnpm verify:godot:live -- public/games/math/math-survivors`
Expected: PASS (`status: "passed"`, `KAMPAI_GODOT_READY: true`, live HUD update received).

- [ ] **Step 5: Commit**

```bash
git add scripts/verify-game-browser.mjs package.json tests/verify-browser-godot-live.test.mjs
git commit -m "feat(verifier): add browser perf gate and --godot-live SwiftShader verification"
```
