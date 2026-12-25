# Phase 6: Tier C — Full Catalog Subject-by-Subject Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Systematically upgrade all remaining 125 eligible Tier C playable games in `public/games/` across 4 manageable subject waves (**6A:** Math & Tech → **6B:** Thai & English → **6C:** Science & Social → **6D:** Arts, Career, Health, AR & 3D), eliminating every remaining post-Phase-4 gap (`NO-SDK=0`, `NO-SND=22`, `SOLO-ONLY=46`, `MATCH-ONLY=16`, `MISSING-COVER=13`; the 13 original `NO-SDK` entries were redirect stubs already reclassified in Phase 0) until 100% of active repo games pass `pnpm verify:game:all` and `pnpm audit:games-catalog -- --strict-catalog`.

**Architecture:** Driven directly by the Phase 0 manifest (`docs/game-evolution/catalog-manifest.json`), each Tier C game follows one of two deterministic paths locked by the spec:
1. **Genre Engine Migration (`tier-c-engine-candidate`):** Repetitive quiz, matching, classification, platformer, runner, puzzle, or AR drills migrate onto a Phase 2 Shared Genre Engine (`window.KampaiEngines.*`), inheriting full **4-Pillar Learning-Gameplay** (intrinsic mechanics, mistake explanations + mastery re-queue, 3-act pacing), Core v2 Juice & Audio v2, and 3-mode `KampaiVersus` automatically.
2. **Core v2 Polish Retrofit (`tier-c-retrofit`):** Unique standalone custom games keep their distinctive core gameplay loop and receive a standardized **Core v2 Polish Retrofit**: wire `kampai-sdk.js` Audio v2 + `mountToggles()`, wire `kampai-juice.js` feedback on key events (correct/wrong/hit/level-up/win) + `reset()` on restart, wire `KampaiVersus` 3 modes (seeded `rng`), satisfy Quality Contract v2 (`beginRound`, `#kampai-result`, `data-kampai-action` hooks, `>= 44px` touch targets, `:focus-visible`, `prefers-reduced-motion`, `dt <= 0.05s`, `visibilitychange` pause), ensure a 1280×720 16:9 safe-top cover, and bump `game_docs.version`.

**Tech Stack:** `docs/game-evolution/catalog-manifest.json`, `scripts/audit-games-catalog.mjs`, `scripts/verify-game-all.mjs`, `kampai-sdk.js` v2, `kampai-juice.js`, `kampai-versus.js`, `kampai-net.js`, `kampai-3d.js`, `window.KampaiEngines.*`, `vercel.json`, Supabase SQL migrations (`game_docs`).

**Spec:** [docs/superpowers/specs/2026-12-20-kampai-games-evolution-design.md](../specs/2026-12-20-kampai-games-evolution-design.md)

---

## Global Constraints

- Only touch entries where `catalog-manifest.json` has `eligibleForUpgrade: true` (never modify `archive-duplicate`, `reclassify-media`, `*-media.html`, `*-worksheet.html`, or teacher-uploaded Supabase Storage Blob games).
- Preserve every game's existing `game_slug`; if any single-file `.html` is converted to a 5-file folder, add a `vercel.json` redirect and update `educational_hub_items.external_url` in that wave's SQL migration.
- React/Babel legacy games (6 files: `math/detective`, `math/mth`, `thai/kingdom`, `thai/waipot` [archived], `thai/wipod`, `thai/wizard-thai`) must keep `_mkIcon` (reading `node[2]`) and avoid shadowing JS globals (`Map`, `Set`, `Image`, `Text`, etc. — Check 8).
- Ship **one batch SQL migration per wave** (`<NNN>_phase6a_...sql` .. `<NNN>_phase6d_...sql`) upserting `game_docs` (`version` bumped + `updated_at = now()`) for every game modified in that wave.
- Every single modified game must pass `pnpm verify:game:all -- <path>` before the wave commits.

## Review Focus

1. **Batch verifier runner masking individual failures:** Running `verify:game:all` across 25–45 games per wave manually is error-prone; we need a deterministic wave verification runner (`scripts/verify-wave.mjs`) that reads `catalog-manifest.json`, runs `verify:game:all` on every eligible entry in the wave, and exits non-zero if even 1 game fails — pinned in Task 1.
2. **Legacy `NO-SDK` / reclassified stub regression guard:** Post-Phase-4 reality has `NO-SDK=0` across all 125 eligible Tier C games (`NO-SND=22`, `SOLO-ONLY=46`, `MATCH-ONLY=16`, `MISSING-COVER=13`) because the 13 original `NO-SDK` entries were redirect stubs already reclassified in Phase 0; every retrofit must still ensure no custom localStorage score bypass or `<input id="player-name">` regresses and replace any legacy exit links with `KAMPAI.goHome()` — pinned in Task 2–5.
3. **React/Babel legacy games crashing on Check 7 or Check 8 after adding `KampaiJuice` / `KampaiVersus`:** React controls the DOM inside `#root`; `KampaiVersus` and `KampaiJuice` overlays must mount outside `#root` (on `document.body`) and never shadow `Map`/`Image`/`Text` globals — pinned in Task 2 (`math/detective`, `math/mth`) & Task 3 (`thai/kingdom`, `thai/wipod`, `thai/wizard-thai`).
4. **AR & 3D games leaking camera tracks or WebGL contexts across 2 rounds:** Wave 6D must verify `hands.stop(); hands = null;` on all 11 AR games (`AR-GAME.md §4.12`) and `Kampai3D.clearGroup()` disposal on all 12 3D games across 2 consecutive Playwright rounds — pinned in Task 5.
5. **Cover aspect-ratio / safe-top regressions on older games:** Every wave must verify `Check 9` (`1280×720`) and `Check 9b` (`cover-safe-top`), fixing risky covers via `pnpm fix:covers-safe-top` or `pnpm build:game-covers-svg-png` — pinned in Task 2–6.

---

### Task 1: Build Wave Batch Verifier (`scripts/verify-wave.mjs`)

**Files:**
- Create: `scripts/verify-wave.mjs`
- Modify: `package.json` (add `"verify:wave": "node scripts/verify-wave.mjs"`)
- Test: `tests/verify-wave.test.mjs`

**Interfaces:**
- Consumes: `docs/game-evolution/catalog-manifest.json` (from Phase 0), `scripts/verify-game-all.mjs`.
- Produces: CLI `pnpm verify:wave -- --subjects math,tech [--tier tier-c-engine-candidate,tier-c-retrofit] [--dry-run] [--limit N]` outputting JSON summary `.artifacts/game-verify/wave-report.json` (`{ total, passed, failed, skipped, failures: [{ entryId, relPath, error }] }`), strictly filtering `eligibleForUpgrade === true`, exiting `1` if `failed > 0`.

- [ ] **Step 1: Write the failing test**

Create `tests/verify-wave.test.mjs` testing `selectWaveEntries(manifest, { subjects: ['math', 'tech'] })` ensuring it excludes `archive-duplicate`, `reclassify-media`, `tier-a-godot`, and `tier-b-web-flagship` when `--tier` targets Tier C, and verifies `--dry-run` exits `0` with deterministic sorted order.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/verify-wave.test.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `scripts/verify-wave.mjs`).

- [ ] **Step 3: Implement `scripts/verify-wave.mjs` and register in `package.json`**

Implement `selectWaveEntries` + sequential runner invoking `scripts/verify-game-all.mjs -- <relPath>` per selected entry, aggregating pass/fail counts into `.artifacts/game-verify/wave-report.json`, and exiting `1` on any failure.

- [ ] **Step 4: Run test and dry-run**

Run: `node tests/verify-wave.test.mjs && pnpm verify:wave -- --subjects math,tech --dry-run`
Expected: PASS listing exact Wave 6A eligible Tier C entries.

- [ ] **Step 5: Commit**

```bash
git add scripts/verify-wave.mjs tests/verify-wave.test.mjs package.json
git commit -m "feat(tooling): add manifest-driven wave batch verifier for Phase 6 rollout"
```

---

### Task 2: Wave 6A — Math & Tech Tier C Upgrade (~50 Games)

**Files:**
- Modify/Promote: All `eligibleForUpgrade: true` Tier C games in `public/games/math/` (~44 games, including `NO-SDK` `fraction-pieces`, React `detective` & `mth`, `NO-SND` `fraction-adventure`/`fraction-tank`/`math-jumper`[done in P4], and `SOLO-ONLY` games) and `public/games/tech/` (~12 games, including `binary-bits`, `blockly`, `cyberdrop`, `logic-gates`, `robot-path`, `typing`, `word-shield`)
- Modify: `vercel.json` (any single-file → folder redirects added in Wave 6A)
- Create: `supabase/migrations/<NNN>_phase6a_math_tech_v2.sql` (batch `game_docs` upsert + bumped versions + any updated `external_url`)

**Interfaces:**
- Consumes: `scripts/verify-wave.mjs`, `window.KampaiEngines.*`, `kampai-sdk.js` v2, `kampai-juice.js`, `kampai-versus.js`, `kampai-3d.js` (for `block-3d`, `coord-3d`, `math-quest-3d`).
- Produces: 100% of eligible Math & Tech Tier C games passing `verify:game:all --strict`, with 0 `NO-SDK`, 0 `NO-SND`, 0 `SOLO-ONLY`, and 16:9 safe-top covers.

- [ ] **Step 1: Generate Wave 6A worklist from manifest**

Run: `pnpm verify:wave -- --subjects math,tech --dry-run`
Confirm exact split between `tier-c-engine-candidate` (migrate to Genre Engines v2) and `tier-c-retrofit` (Core v2 Polish Retrofit).

- [ ] **Step 2: Migrate `tier-c-engine-candidate` Math & Tech games onto Genre Engines v2**

Move qualifying quiz/matching/sorting/platformer/puzzle drills onto `window.KampaiEngines.*` (preserving `game_slug`, datasets, and curriculum indicators) so they inherit 4-Pillar mechanics, Core v2 Juice/Audio, and `KampaiVersus`.

- [ ] **Step 3: Execute Core v2 Polish Retrofit on `tier-c-retrofit` Math & Tech games**

Work in sub-batches of 8–10 games (starting with `NO-SDK`, React `detective`/`mth`, and `SOLO-ONLY` tech games like `blockly`, `typing`, `word-shield`): wire `kampai-sdk.js` Audio v2 + `mountToggles()`, `kampai-juice.js` feedback & `reset()`, `KampaiVersus` seeded 3 modes, Quality Contract v2 hooks (`beginRound`, `#kampai-result`, `data-kampai-action`, `>= 44px`, `:focus-visible`, `prefers-reduced-motion`, `dt <= 0.05s`, `visibilitychange`), and fix any non-16:9 / unsafe-top covers.

- [ ] **Step 4: Run Wave 6A full verification gate & ship migration**

Run: `pnpm verify:wave -- --subjects math,tech`
Expected: `failed: 0` across all Wave 6A entries.

Write and apply `<NNN>_phase6a_math_tech_v2.sql` (batch `game_docs` version bumps + `updated_at = now()`) and refresh `pnpm audit:games-catalog`.

- [ ] **Step 5: Commit**

```bash
git add public/games/math/ public/games/tech/ vercel.json supabase/migrations/*_phase6a_math_tech_v2.sql docs/game-evolution/
git commit -m "feat(phase6a): upgrade all Tier C Math and Tech games to Core v2, Genre Engines, and 3-mode Versus"
```

---

### Task 3: Wave 6B — Thai & English Tier C Upgrade (~55 Games)

**Files:**
- Modify/Promote: All `eligibleForUpgrade: true` Tier C games in `public/games/thai/` (~38 games after duplicates/media excluded, including `NO-SDK` `fact-opinion`/`sentence-structure`/`thai-word-types`, React `kingdom`/`wipod`/`wizard-thai`, and `NO-SND` legacy action games like `fishing`, `flappy-bird`, `nitro-arena`, `sonnum`, `spelling-moto`, `thai-edu-rpg`, `tug-of-war`, `word-ninja-noun`) and `public/games/english/` (~15 games, including `NO-SDK` `follow-instructions`/`grammar-mini`, `room-3d`, `snake-3d`, `voxel-quiz-adventure`, `vocab-move`, `listen-spell`, `phonics-pop`, `reading-quest`, `sentence-builder`)
- Modify: `vercel.json` (any single-file → folder redirects)
- Create: `supabase/migrations/<NNN>_phase6b_thai_english_v2.sql`

**Interfaces:**
- Consumes: `KAMPAI.sound.speak` / `speakBilingual` (TTS + auto-ducking), `KampaiJuice`, `KampaiVersus`, `window.KampaiEngines.*`, `Kampai3D`.
- Produces: 100% of eligible Thai & English Tier C games passing `verify:game:all --strict`, with TTS audio enabled on vocabulary/reading/phonics games.

- [ ] **Step 1: Generate Wave 6B worklist from manifest**

Run: `pnpm verify:wave -- --subjects thai,english --dry-run`

- [ ] **Step 2: Migrate qualifying Thai & English drills onto Shared Genre Engines v2**

Migrate eligible quiz/vocab/matching/classification/sentence games onto `vocab-quiz-engine.js`, `connect-match-engine.js`, `classify-bucket-engine.js`, `puzzle-board`, or `platformer-2d` with `speak()`/`speakBilingual()` wired.

- [ ] **Step 3: Execute Core v2 Polish Retrofit on custom & React Thai/English games**

Upgrade `NO-SDK` games, React games (`kingdom`, `wipod`, `wizard-thai` — ensuring zero global shadow per Check 8 and `#root`-safe overlays), 3D English games (`room-3d`, `snake-3d`, `voxel-quiz-adventure` using `Kampai3D` juice), and custom Thai arcade games (`fishing`, `flappy-bird`, `thai-edu-rpg`, `tug-of-war`, `word-ninja-noun`, `balloon-fighter`, `battle-city`) with Audio v2, `KampaiJuice`, `KampaiVersus`, Quality Contract v2, and 16:9 covers.

- [ ] **Step 4: Run Wave 6B full verification gate & ship migration**

Run: `pnpm verify:wave -- --subjects thai,english`
Expected: `failed: 0`.

Write and apply `<NNN>_phase6b_thai_english_v2.sql` and refresh `pnpm audit:games-catalog`.

- [ ] **Step 5: Commit**

```bash
git add public/games/thai/ public/games/english/ vercel.json supabase/migrations/*_phase6b_thai_english_v2.sql docs/game-evolution/
git commit -m "feat(phase6b): upgrade all Tier C Thai and English games to Core v2, TTS ducking, and 3-mode Versus"
```

---

### Task 4: Wave 6C — Science & Social Tier C Upgrade (~23 Games)

**Files:**
- Modify/Promote: All `eligibleForUpgrade: true` Tier C games in `public/games/science/` (~17 games excluding `energy-rocket` done in Phase 4) and `public/games/social/` (~6 games, including `NO-SDK` `sukhothai-timeline` and `thailand-map`, plus `sufficiency-sim`, `social-quiz`)
- Modify: `vercel.json` (any redirects)
- Create: `supabase/migrations/<NNN>_phase6c_science_social_v2.sql`

**Interfaces:**
- Consumes: `window.KampaiEngines.*`, `kampai-sdk.js` v2, `kampai-juice.js`, `kampai-versus.js`, `kampai-3d.js`.
- Produces: 100% of eligible Science & Social Tier C games passing `verify:game:all --strict`.

- [ ] **Step 1: Generate Wave 6C worklist from manifest**

Run: `pnpm verify:wave -- --subjects science,social --dry-run`

- [ ] **Step 2: Upgrade all Science & Social Tier C games (Genre Engine migration + Core v2 Polish Retrofit)**

Convert `NO-SDK` social games (`sukhothai-timeline`, `thailand-map`) to full `KAMPAI` SDK + `KampaiJuice` + `KampaiVersus`; upgrade Science interactive labs/games (`circuit-builder`, `blocky-safari`, etc.) with Core v2 Audio/Juice, tactile particles, Quality Contract v2, and 16:9 covers.

- [ ] **Step 3: Run Wave 6C full verification gate & ship migration**

Run: `pnpm verify:wave -- --subjects science,social`
Expected: `failed: 0`.

Write and apply `<NNN>_phase6c_science_social_v2.sql` and refresh `pnpm audit:games-catalog`.

- [ ] **Step 4: Commit**

```bash
git add public/games/science/ public/games/social/ vercel.json supabase/migrations/*_phase6c_science_social_v2.sql docs/game-evolution/
git commit -m "feat(phase6c): upgrade all Tier C Science and Social games to Core v2 and 3-mode Versus"
```

---

### Task 5: Wave 6D — Arts, Career, Health, General/Demo, AR & 3D Final Sweep (~20 Games)

**Files:**
- Modify/Promote: All remaining `eligibleForUpgrade: true` Tier C games in `public/games/arts/` (6), `public/games/career/` (3 excluding `waste-sort`), `public/games/health/` (4), `public/games/general/` (`pixel-forest-explorer`), `public/games/demo/` (`ar-zone-quiz`), PLUS final audit sweep across all 11 AR games (`ar-zone-quiz`, `english-ar-quiz`, `hands-up-quiz`, `catch-numbers`, `jump-even-odd`, `math-move-quiz`, `archery-verb`, `balloon-burst`, `ai-hand-gesture-game`, `fraction-garden-ar`, `math-hand-raising`) and 12 3D games.
- Modify: `vercel.json` (any redirects)
- Create: `supabase/migrations/<NNN>_phase6d_arts_career_health_ar_v2.sql`

**Interfaces:**
- Consumes: `window.KampaiEngines.ArMotion`, `kampai-ar.js`, `kampai-hands.js`, `kampai-3d.js`, `kampai-juice.js`, `kampai-sdk.js` v2, `kampai-versus.js`.
- Produces: 100% of remaining subjects + every AR game passing Check 10 (`hands.stop(); hands = null;` + tap fallback) + every 3D game using pooled `Kampai3D` juice without WebGL leaks.

- [ ] **Step 1: Generate Wave 6D worklist from manifest**

Run: `pnpm verify:wave -- --subjects arts,career,health,general,demo --dry-run`

- [ ] **Step 2: Upgrade Arts, Career, Health, and General/Demo games**

Upgrade `color-wheel`, `line-trace`, `rhythm-master`, `thai-instruments` (upgrade `KampaiMatch`-only → full `KampaiVersus` 3 modes + Audio v2 + `KampaiJuice`), `color-mix`, `symmetry-art`, `cashier`, `community-jobs-match`, `veggie-garden`, `bone-muscle-quest`, `first-aid-rush`, `handwash-order`, `plate-builder`, and `pixel-forest-explorer`.

- [ ] **Step 3: Sweep all 11 AR games & 12 3D games for lifecycle & juice parity**

Verify every AR game uses `KampaiHands` / `KampaiAR` / `ArMotion` with `hands.stop(); hands = null;`, working tap fallback, `KampaiJuice`, and `KampaiVersus` turn-based camera rounds (`SOLO-ONLY` AR games like `english-ar-quiz`, `hands-up-quiz`, `jump-even-odd`, `math-move-quiz`, `ai-hand-gesture-game` upgraded to `KampaiVersus`). Verify every 3D game calls `Kampai3D.clearGroup()` on restart.

- [ ] **Step 4: Run Wave 6D verification gate & ship migration**

Run: `pnpm verify:wave -- --subjects arts,career,health,general,demo`
Expected: `failed: 0`.

Write and apply `<NNN>_phase6d_arts_career_health_ar_v2.sql` and refresh `pnpm audit:games-catalog`.

- [ ] **Step 5: Commit**

```bash
git add public/games/ vercel.json supabase/migrations/*_phase6d_arts_career_health_ar_v2.sql docs/game-evolution/
git commit -m "feat(phase6d): complete Arts, Career, Health, AR, and 3D Tier C upgrades"
```

---

### Task 6: Program-Wide Strict Catalog Audit & Production Release Closeout

**Files:**
- Modify: `docs/game-evolution/catalog-manifest.json` & `docs/game-evolution/catalog-manifest.md` (regenerated final state)
- Modify: `src/components/admin/system/SystemOverview.tsx` (final program closeout entry in `versionHistory`)
- Test: Program-wide strict commands

**Interfaces:**
- Consumes: All deliverables from Phases 0–6.
- Produces: Verified 100% compliant catalog manifest, clean production build, and complete `versionHistory` documentation.

- [ ] **Step 1: Run full strict catalog audit across all 170 entries**

Run: `pnpm audit:games-catalog -- --strict-catalog`
Expected: Exit `0` — `0` `NO-SDK`, `0` `NO-SND`, `0` `SOLO-ONLY`, `0` missing `kampai-juice.js`/`KampaiGodot`, `0` duplicate `.wasm` across all `eligibleForUpgrade: true` games.

- [ ] **Step 2: Run all tooling, Core v2, engine, Godot, and web build gates**

Run:
- `pnpm test:game-tooling`
- `node tests/audit-games-catalog.test.mjs && node tests/catalog-manifest-integrity.test.mjs && node tests/kampai-juice.test.mjs && node tests/kampai-audio-v2.test.mjs && node tests/godot-shared-runtime.test.mjs && node tests/godot-no-duplicate-wasm.test.mjs && node tests/godot-pck-budget.test.mjs && node tests/kampai-phaser.test.mjs && node tests/mastery-loop.test.mjs && node tests/kampai-engines-upgrade.test.mjs && node tests/kampai-phaser-engines.test.mjs && node tests/kampai-puzzle-ar-engines.test.mjs && node tests/verify-game-v2.test.mjs && node tests/verify-browser-godot-live.test.mjs && node tests/docs-contracts-sync.test.mjs && node tests/skills-metadata.test.mjs && node tests/verify-wave.test.mjs`
- `pnpm build`
Expected: All PASS with zero errors.

- [ ] **Step 3: Update `SystemOverview.tsx` `versionHistory` and commit final manifest**

Record the program completion milestone in `src/components/admin/system/SystemOverview.tsx` per `CLAUDE.md` Rule 14.9.

```bash
git add docs/game-evolution/ src/components/admin/system/SystemOverview.tsx
git commit -m "docs(games): finalize full catalog v2 evolution manifest and system overview"
```
