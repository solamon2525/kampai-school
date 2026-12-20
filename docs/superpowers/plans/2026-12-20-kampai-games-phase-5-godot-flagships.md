# Phase 5: Tier A — Godot 4.4 Shared-WASM Flagship Games Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Elevate the 2 existing Godot 4.4 games (`math-survivors`, `thai-mario-vocab`) to full `_shared/` v2 standards (`kampai_bridge.gd` v2, `kampai_juice.gd`, `kampai_audio.gd`) and ship **4 new cross-subject Godot 4.4 Flagship games** (English, Science, Tech, Social — bringing the school's Godot Flagship Showcase to 6 signature titles) all sharing the single `public/games/godot-runtime/godot44.wasm` binary.

**Architecture:** Every Godot flagship lives in `godot-projects/{slug}/` using the shared autoloads from `godot-projects/_shared/` (`kampai_bridge.gd` v2, `kampai_juice.gd`, `kampai_audio.gd`), exports **only** a compact `.pck` (`<= 2 MB` target, hard cap `<= 5 MB`) to `public/games/{subject}/{slug}/godot/{slug}.pck`, and pairs with a web shell scaffolded from `_template-godot/` (`KampaiGodot.boot`, `KampaiVersus`, Pause/Accessibility modal, 1280×720 cover). Before executing Task 3 (the 4 new titles), confirm final curriculum themes with the teacher per the spec's "Left to the Builder" gate.

**Tech Stack:** Godot 4.4.1 GDScript (`godot-projects/`), Shared Godot 4.4.1 WebAssembly runtime (`public/games/godot-runtime/godot44.{wasm,js}`), `kampai-godot-loader.js`, `kampai-sdk.js` v2, `kampai-versus.js`, `scripts/export-godot-pck.mjs`, Playwright `verify:game:all` + `verify:godot:live` (SwiftShader WebGL2), Supabase SQL migrations (`game_docs`).

**Spec:** [docs/superpowers/specs/2026-12-20-kampai-games-evolution-design.md](../specs/2026-12-20-kampai-games-evolution-design.md)

---

## Global Constraints

- **Zero duplicate `.wasm` binaries:** Every Tier A game loads `/games/godot-runtime/godot44` via `KampaiGodot.boot` — `tests/godot-no-duplicate-wasm.test.mjs` and Check 15 (`shared-runtime-hygiene`) must pass.
- **`.pck` budget:** Target `<= 2 MB` per game, hard cap `<= 5 MB` (keep art procedural/pixel/vector-atlas and audio synth/short OGG so school Wi-Fi loads stay fast).
- **Mandatory Dual Verification:** Every Godot flagship must pass BOTH `pnpm verify:game:all -- <path>` (fast CI 3 viewports + 2 rounds) AND `pnpm verify:godot:live -- <path>` (real SwiftShader WebGL2 WASM + `.pck` boot + live bridge round-trip).
- **Full 4-Pillar Pedagogy + 3-Mode Multiplayer:** Every flagship embeds curriculum knowledge into core Godot gameplay mechanics, shows constructive mistake feedback + mastery re-queue, runs 3-act pacing, and supports Solo + 2P Local + Online via `KampaiVersus` (plus 2P Co-op/Rival where genre fits).
- **Accessibility:** Honor `reduceShake`, `reduceFlash`, `vol-bgm`, `vol-sfx`, and `visibilitychange` auto-pause synced from HTML bridge into Godot `KampaiBridge`.

## Review Focus

1. **Godot export CLI unavailable on CI/agent machine:** If `GODOT_BIN` is absent during execution, `scripts/export-godot-pck.mjs` must fail fast with exact manual export instructions rather than silently shipping stale `.pck` files — pinned in Task 1 & Task 2.
2. **Oversized `.pck` assets (>5 MB) bloating school Wi-Fi loads:** Automated `.pck` budget test must check every `public/games/**/godot/*.pck` file against the 5 MB hard cap (warning above 2 MB) — pinned in Task 1.
3. **Bridge schema mismatch between `math-survivors` custom signals and `_shared/kampai_bridge.gd` v2:** Upgrading `math-survivors` must preserve its 7-class dual-draft, boss-chest, and 2P Co-op/Rival signals as additive extensions on top of `_shared/kampai_bridge.gd` v2 — pinned in Task 1.
4. **Online `KampaiVersus` seed desync inside Godot:** Both `onPlay({ rng, seed })` and `KAMPAI_BRIDGE_IN.seed` must pass a deterministic 32-bit integer seed into Godot's `RandomNumberGenerator.seed` so P1/P2 wave/question sequences match — pinned in Task 2 & Task 3.
5. **Unconfirmed teacher themes for new subject flagships:** Task 3 includes an explicit teacher confirmation checkpoint before creating new `godot-projects/` folders so built games align 100% with actual classroom teaching plans — pinned in Task 3 Step 1.

---

### Task 1: Upgrade `math-survivors` to `_shared/` v2 (`kampai_bridge`, `kampai_juice`, `kampai_audio`) & Enforce `.pck` Budget Test

**Files:**
- Modify: `godot-projects/math-survivors/project.godot` & `autoload/{kampai_bridge.gd, audio_synth.gd}` (adopt `_shared/` v2 patterns while retaining `external_draft_picked`, `external_chest_answered`, `external_dash_requested`)
- Modify: `godot-projects/math-survivors/scripts/{main.gd, hero.gd}` (wire `kampai_juice` trauma/hit-stop + `reduce_flash` WCAG cap + wrong-orb constructive hint toast & mastery re-queue)
- Export: `public/games/math/math-survivors/godot/math_survivors.pck`
- Modify: `public/games/math/math-survivors/{index.html,game.js}` (add `chk-reduce-flash` sync + `KampaiVersus` live `onScoreReport`)
- Create: `supabase/migrations/<NNN>_phase5_math_survivors_v4_1.sql`
- Test: `tests/godot-pck-budget.test.mjs`

**Interfaces:**
- Consumes: `godot-projects/_shared/{kampai_bridge.gd, kampai_juice.gd, kampai_audio.gd}`, `scripts/export-godot-pck.mjs`, `window.KampaiGodot`.
- Produces: `tests/godot-pck-budget.test.mjs` enforcing every `.pck <= 5 MB` (warn `> 2 MB`) + upgraded `math-survivors` passing `verify:game:all` and `verify:godot:live`.

- [ ] **Step 1: Write the failing `.pck` budget & bridge v2 test**

Create `tests/godot-pck-budget.test.mjs` asserting:
- Every `*.pck` under `public/games/` is `> 0` bytes and `<= 5 * 1024 * 1024` bytes (`5 MB`), printing a warning if `> 2 MB`.
- `public/games/math/math-survivors/index.html` exposes `chk-reduce-flash` and `chk-reduce-shake` synced to `KAMPAI_BRIDGE_IN`.
- `godot-projects/math-survivors/autoload/kampai_bridge.gd` handles `reduceFlash` and pushes `onScoreReport`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/godot-pck-budget.test.mjs`
Expected: FAIL (`chk-reduce-flash` / `onScoreReport` missing).

- [ ] **Step 3: Upgrade `math-survivors` Godot project + HTML shell, export `.pck`, and create migration**

- Sync `reduceFlash`, `onScoreReport`, `kampai_juice` trauma/hit-stop & mistake re-queue into `godot-projects/math-survivors/`.
- Export updated `.pck` via `node scripts/export-godot-pck.mjs --project godot-projects/math-survivors --out public/games/math/math-survivors/godot/math_survivors.pck` (or Godot 4.4.1 Editor manual export if `GODOT_BIN` is absent).
- Bump `game_docs.version` (`v4.1.0`) in `<NNN>_phase5_math_survivors_v4_1.sql`.

- [ ] **Step 4: Run tests + `verify:game:all` + `verify:godot:live`**

Run: `node tests/godot-pck-budget.test.mjs && node tests/godot-no-duplicate-wasm.test.mjs && pnpm verify:game:all -- public/games/math/math-survivors && pnpm verify:godot:live -- public/games/math/math-survivors`
Expected: All PASS.

- [ ] **Step 5: Commit**

```bash
git add godot-projects/math-survivors/ public/games/math/math-survivors/ supabase/migrations/*_phase5_math_survivors_v4_1.sql tests/godot-pck-budget.test.mjs
git commit -m "feat(godot): upgrade math-survivors to _shared v2 bridge, juice, and mastery loop"
```

---

### Task 2: Upgrade `thai-mario-vocab` to `_shared/` v2 & Seeded `KampaiVersus`

**Files:**
- Modify: `godot-projects/thai-mario-vocab/` (adopt `_shared/{kampai_bridge.gd, kampai_juice.gd, kampai_audio.gd}`, wire deterministic `RandomNumberGenerator.seed` from `KAMPAI_BRIDGE_IN.seed`, add mistake vocabulary explanation + spaced question-block re-queue)
- Export: `public/games/thai/thai-mario-vocab/godot/thai_mario.pck`
- Modify: `public/games/thai/thai-mario-vocab/{index.html,game.js}` (wire `KampaiGodot.createBridgeState`, `chk-reduce-shake`, `chk-reduce-flash`, `onScoreReport` → `vs.report`, TTS Thai word reading with Audio v2 ducking)
- Create: `supabase/migrations/<NNN>_phase5_thai_mario_vocab_v2.sql`

**Interfaces:**
- Consumes: `godot-projects/_shared/*.gd`, `window.KampaiGodot`, `window.KampaiVersus`, `window.KAMPAI.sound.speak`.
- Produces: Upgraded `thai-mario-vocab` passing `verify:game:all`, `verify:godot:live`, and `tests/godot-pck-budget.test.mjs`.

- [ ] **Step 1: Extend `tests/godot-pck-budget.test.mjs` with `thai-mario-vocab` v2 assertions**

Add checks verifying `thai-mario-vocab/index.html` includes `chk-reduce-flash`, `kampai-godot-loader.js`, and `godot-projects/thai-mario-vocab/` sets deterministic RNG seed from bridge `seed`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/godot-pck-budget.test.mjs`
Expected: FAIL (`thai-mario-vocab` missing `chk-reduce-flash` / deterministic bridge seed).

- [ ] **Step 3: Upgrade `thai-mario-vocab`, export `.pck`, and write `game_docs` migration**

Implement `_shared/` v2 integration, coyote time + jump buffer + landing squash/dust, TTS readout on word-block hit with BGM ducking, and mistake word-meaning toast + retry block; export `.pck`; bump `game_docs.version` in new migration.

- [ ] **Step 4: Run tests + `verify:game:all` + `verify:godot:live`**

Run: `node tests/godot-pck-budget.test.mjs && pnpm verify:game:all -- public/games/thai/thai-mario-vocab && pnpm verify:godot:live -- public/games/thai/thai-mario-vocab`
Expected: All PASS.

- [ ] **Step 5: Commit**

```bash
git add godot-projects/thai-mario-vocab/ public/games/thai/thai-mario-vocab/ supabase/migrations/*_phase5_thai_mario_vocab_v2.sql tests/godot-pck-budget.test.mjs
git commit -m "feat(godot): upgrade thai-mario-vocab to _shared v2 bridge, juice, and seeded versus"
```

---

### Task 3: Build Cross-Subject Godot 4.4 Flagships — Wave 5A (English & Science)

**Files:**
- Create: `godot-projects/<english-flagship-slug>/` & `public/games/english/<english-flagship-slug>/` (default proposal: `english/word-dungeon-quest` — Top-down Action-RPG decoding phonics/sentences to unlock rooms & defeat grammar bosses, with bilingual TTS)
- Create: `godot-projects/<science-flagship-slug>/` & `public/games/science/<science-flagship-slug>/` (default proposal: `science/eco-tower-defense` — Tower Defense balancing ecosystems, food chains, and renewable energy towers against pollution waves)
- Create: `supabase/migrations/<NNN>_seed_phase5a_godot_flagships.sql` (seed `educational_hub_items` + `game_docs` v1.0.0)

**Interfaces:**
- Consumes: `pnpm create:game -- --type godot-flagship`, `godot-projects/_shared/*.gd`, `public/games/godot-runtime/godot44.wasm`, `.agents/skills/kampai-godot-dev/SKILL.md`.
- Produces: 2 new subject flagships with `.pck <= 2 MB`, 1280×720 covers, 4-Pillar pedagogy, and 3-mode `KampaiVersus`.

- [ ] **Step 1: Confirm curriculum themes & grade targets with teacher**

Present the 4 proposed cross-subject Godot flagship concepts (English, Science, Tech, Social) to the user and lock final slugs/grade indicators before scaffolding.

- [ ] **Step 2: Scaffold both web shells with `pnpm create:game -- --type godot-flagship` and initialize Godot projects**

Run `pnpm create:game -- --subject english --slug <en-slug> --type godot-flagship` and `--subject science --slug <sci-slug> --type godot-flagship`, configure `export_presets.cfg` for `.pck`-only export, and copy/link `godot-projects/_shared/*.gd`.

- [ ] **Step 3: Implement both Godot 4.4 flagship games, export `.pck`, generate 1280×720 covers, and finalize migration**

Build gameplay scenes with `_shared/kampai_juice.gd` (trauma shake, hit-stop, particles, squash & stretch), `_shared/kampai_audio.gd`, 3-act wave/level pacing, constructive mistake explanations + mastery re-queue, and `KampaiVersus` seeded rounds; export `.pck`; verify 16:9 safe-top covers.

- [ ] **Step 4: Run full verification suite on both games**

Run: `node tests/godot-pck-budget.test.mjs && node tests/godot-no-duplicate-wasm.test.mjs && pnpm verify:game:all -- public/games/english/<en-slug> && pnpm verify:godot:live -- public/games/english/<en-slug> && pnpm verify:game:all -- public/games/science/<sci-slug> && pnpm verify:godot:live -- public/games/science/<sci-slug>`
Expected: All PASS.

- [ ] **Step 5: Commit**

```bash
git add godot-projects/ public/games/english/ public/games/science/ supabase/migrations/*_seed_phase5a_godot_flagships.sql
git commit -m "feat(godot): ship English and Science Godot 4.4 shared-WASM flagship games"
```

---

### Task 4: Build Cross-Subject Godot 4.4 Flagships — Wave 5B (Tech & Social)

**Files:**
- Create: `godot-projects/<tech-flagship-slug>/` & `public/games/tech/<tech-flagship-slug>/` (default proposal: `tech/cyber-bot-factory` — Physics Logic-Circuit & Algorithm Puzzle-Action game teaching loops, conditionals, debugging, and digital safety)
- Create: `godot-projects/<social-flagship-slug>/` & `public/games/social/<social-flagship-slug>/` (default proposal: `social/siam-voyage-chronicle` — Top-down Exploration & Trade Adventure across Thai geography, history eras, and Sufficiency Economy resource management)
- Create: `supabase/migrations/<NNN>_seed_phase5b_godot_flagships.sql`
- Modify: `src/components/admin/system/SystemOverview.tsx` (add Phase 5 milestone to `versionHistory`)

**Interfaces:**
- Consumes: `pnpm create:game -- --type godot-flagship`, `godot-projects/_shared/*.gd`, `public/games/godot-runtime/godot44.wasm`.
- Produces: 2 additional Godot 4.4 flagships completing the 6-title cross-subject Tier A showcase (Math, Thai, English, Science, Tech, Social) on a single shared 43.7 MB WASM runtime.

- [ ] **Step 1: Scaffold both web shells via `pnpm create:game -- --type godot-flagship`**

Run `pnpm create:game` for both confirmed Tech and Social slugs; verify generated TODOs and migration numbers.

- [ ] **Step 2: Implement both Godot 4.4 projects with `_shared/` v2, export `.pck`, and create 1280×720 covers**

Build both flagship games satisfying the 4-Pillar Pedagogy Contract, `KampaiJuice` / `KampaiAudio` standards, 3-mode `KampaiVersus`, and `.pck <= 2 MB` target.

- [ ] **Step 3: Run full verification suite on all 6 Tier A Godot games**

Run: `node tests/godot-pck-budget.test.mjs && node tests/godot-no-duplicate-wasm.test.mjs && pnpm verify:game:all -- public/games/tech/<tech-slug> && pnpm verify:godot:live -- public/games/tech/<tech-slug> && pnpm verify:game:all -- public/games/social/<social-slug> && pnpm verify:godot:live -- public/games/social/<social-slug>`
Expected: All PASS; only 1 `.wasm` exists across all 6 Godot games.

- [ ] **Step 4: Apply migrations (within authorized scope) and verify DB `game_docs` + `pnpm audit:games-catalog`**

Verify all 6 Tier A rows exist with `is_published = true`, `tracked_game = true`, and bumped `build_version`.

- [ ] **Step 5: Commit**

```bash
git add godot-projects/ public/games/tech/ public/games/social/ supabase/migrations/*_seed_phase5b_godot_flagships.sql src/components/admin/system/SystemOverview.tsx docs/game-evolution/
git commit -m "feat(godot): ship Tech and Social Godot 4.4 flagships completing 6-subject Tier A showcase"
```
