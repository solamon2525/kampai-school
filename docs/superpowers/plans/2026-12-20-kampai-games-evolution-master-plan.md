# Kampai School Educational Games Evolution — Master Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement each phase plan task-by-task in strict order. Each phase plan is independently shippable and verifiable. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Elevate all 170 playable educational game entries in `kampai-school` across visuals, audio, engine-grade game feel ("juice"), pedagogy-embedded mechanics, 3-mode multiplayer, Godot 4.4 Shared-WASM flagships, and upgraded creation standards/skills/verifiers across 7 strictly acyclic phases.

**Architecture:** Hybrid Tiered architecture combining a zero-build **Kampai Core v2** (`kampai-sdk.js` Audio v2 + `kampai-juice.js`), vendored **Phaser 3** + `window.KampaiEngines` shared genre engines + `kampai-3d.js` for ~90% of the catalog, and a single deduplicated **Godot 4.4.1 Shared-WASM runtime** (`public/games/godot-runtime/godot44.{wasm,js}`) + `godot-projects/_shared/` autoloads for 5–8 flagship titles (~10%). Runtimes and engines ship in Phases 1–2 *before* updated skills, templates, and strict verifier gates ship in Phase 3.

**Tech Stack:** Plain sequential Vanilla JS (ES5/ES6, zero bundler in `public/games/`), Phaser 3 UMD (vendored locally), Three.js (`kampai-3d.js`), Godot 4.4.1 GDScript + WebAssembly `.pck`, Web Audio API / Web Speech API, Node.js ESM (`node:assert/strict`, `jsdom`), Playwright Chromium (3 viewports + SwiftShader `--godot-live`), Supabase PostgreSQL migrations (`educational_hub_items`, `game_docs`), Vercel (`vercel.json`).

**Spec:** [docs/superpowers/specs/2026-12-20-kampai-games-evolution-design.md](../specs/2026-12-20-kampai-games-evolution-design.md)

---

## Global Constraints

Copied verbatim from the spec — every phase plan and task inherits these constraints:

- **Package manager:** `pnpm` only (`pnpm-lock.yaml`). Never run `npm install` or `yarn`.
- **Zero-build sequential scripts in `public/games/`:** Plain `<script src>` loading order (`config.js` → `data.js` → `game.js`); no ES Module `import`/`export` syntax in standalone game files. Globals: `window.KAMPAI`, `window.KampaiJuice`, `window.KampaiVersus`, `window.KampaiMatch`, `window.KampaiNet`, `window.Kampai3D`, `window.KampaiGodot`, `window.KampaiPhaser`, `window.KampaiEngines`, `window.GAME_CONFIG`, `window.GAME_DATA`.
- **Portal & Security Rules:** Zero Firebase SDK; zero player-name `<input>`; integer scores only (`Math.round`); `KAMPAI.beginRound()` at every playable round start; solo calls `KAMPAI.submitScore()` exactly once at real end; practice calls it zero times; `KampaiVersus` owns local hot-seat & online completion; `KAMPAI.goHome()` for exit; restart cleans up in-memory without `location.reload()`.
- **Responsive & Accessibility:** Zero horizontal overflow at `360×800`, `768×1024`, and `1280×720`; all interactive targets `>= 44×44px`; visible `:focus-visible`; `@media (prefers-reduced-motion: reduce)` + runtime `reduceShake`/`reduceFlash`; hard WCAG 2.3.1 limit of `<= 3` large flashes per rolling `1000ms`; color and sound are never sole signals; AR always provides tap fallback.
- **Performance Budgets:** `kampai-sdk.js` + `kampai-juice.js` combined `<= 25 KB` gzipped (`<= 100 KB` uncompressed readable source, zero build step); vendored `phaser.min.js` cached once (`~350 KB` gzipped); single shared `godot44.wasm` in `public/games/godot-runtime/`; per-game web payload target `<= 500 KB` (warn `> 1.5 MB`); per-game Godot `.pck` target `<= 2 MB` (hard cap `<= 5 MB`); main loop delta-time clamped (`dt <= 0.05s`) and paused on `visibilitychange` (`hidden`).
- **URL, Slug & Data Continuity:** Preserve existing `game_slug` on upgrades; add `vercel.json` redirects when promoting single-file `.html` → 5-file folder `/games/{subject}/{slug}/index.html`; retire duplicates via `is_published = false` only (never mutate/delete historical `game_sessions`); teacher-uploaded Supabase Storage Blob games are out of scope for folder/engine migrations.
- **Database & Covers:** `1280×720` (16:9) covers with `>= 10%` top safe zone (`Check 9` & `9b`); never edit applied migrations — always create a new numbered `supabase/migrations/NNN_*.sql` file upserting `game_docs` with bumped `version` and `updated_at = now()`; apply to Supabase project `lkpqssbqxxpasidfqhpb` within authorized scope and verify rows.
- **Release Gate:** Every modified game must pass `pnpm verify:game:all -- <path>`; every Godot flagship additionally passes `pnpm verify:game:browser -- --godot-live <path>`; shared core/engine/template/verifier changes must pass `pnpm test:game-tooling` + targeted Node unit tests.

---

## Review Focus

Program-wide failure modes across phases (each pinned by tests in its owning phase plan):

1. **Cross-phase global namespace collision or missing fallback stub:** Opening a game standalone (`file://` or direct `/games/...`) without one optional script (`kampai-juice.js`, `kampai-net.js`) must never throw `ReferenceError` — pinned in Phase 1 Task 1 & Phase 3 Task 3.
2. **Migration number collision across long multi-phase execution:** Because other work in `kampai-school` may add migrations between phases (latest at planning time: `619`), every phase plan resolves `NNN` dynamically at execution time via `nextMigrationNumber()` (`ls supabase/migrations/ | sort | tail`) rather than hardcoding `620..630` — pinned in Phase 0 Task 3 & Phase 3 Task 4.
3. **Cache poisoning of shared WASM / Phaser / Core v2 scripts:** Adding immutable Vercel cache headers on versioned/unversioned paths could trap stale JS in student browsers — pinned in Phase 1 Task 4 (`?v=` query or separate cache policy for immutable `godot44.wasm`/`phaser.min.js` vs short-cache `kampai-*.js`).
4. **Silent score loss or double submission after adding Core v2 / Genre Engine wrappers:** Integrating `KampaiJuice` hit-stop or `KampaiEngines` round transitions must never block or duplicate `KAMPAI.submitScore` / `KampaiVersus.finish` — pinned in Phase 2 Task 5 & Phase 4 Task 1–4.
5. **Unintended edits to teacher-uploaded Storage games or non-game teaching media (`*-media.html`, `*-worksheet.html`):** Batch scripts and Phase 6 waves must filter strictly by the Phase 0 manifest `eligibleForUpgrade: true` flag — pinned in Phase 0 Task 1 & Phase 6 Task 1.

---

## Phase Dependency Graph & Plan Index

```text
Phase 0 (Audit, Dedupe & Tier Manifest)
   │
   ▼
Phase 1 (Kampai Core v2: Juice + Audio v2 + Shared Godot 4.4 WASM Runtime)
   │
   ▼
Phase 2 (Phaser 3 Runtime + Shared Genre Engines v2 + Kampai3D Juice)
   │
   ▼
Phase 3 (Standards GAME.md + Skills v2 + Templates + create-game + Verifier v2)
   │
   ├──────────────────────────┬──────────────────────────┐
   ▼                          ▼                          ▼
Phase 4                    Phase 5                    Phase 6
(Tier B: Top 10            (Tier A: Godot 4.4         (Tier C: Full Catalog
 Web Flagships)             Flagships 5–8 Games)       Waves 6A → 6D)
```

| Phase | Plan File | Independently Shippable Outcome | Primary Exit Gate |
|---|---|---|---|
| **Phase 0** | [phase-0-audit-dedupe.md](./2026-12-20-kampai-games-phase-0-audit-dedupe.md) | Automated 170-game catalog manifest (`docs/game-evolution/catalog-manifest.json` + `.md`), duplicate unpublish migration, `*-hub`/`*-chart` teaching-media tagging | `node tests/audit-games-catalog.test.mjs` + `pnpm audit:games-catalog` + DB verified |
| **Phase 1** | [phase-1-core-v2-godot-shared.md](./2026-12-20-kampai-games-phase-1-core-v2-godot-shared.md) | `kampai-juice.js`, `kampai-sdk.js` Audio v2 (`<= 25 KB` gzipped combined), single shared `public/games/godot-runtime/godot44.{wasm,js}`, `godot-projects/_shared/`, `scripts/export-godot-pck.mjs`, both existing Godot games migrated (reclaims 43.7 MB) | `node tests/kampai-juice.test.mjs` + `node tests/kampai-audio-v2.test.mjs` + `node tests/godot-shared-runtime.test.mjs` + `verify:game:all` on both Godot games |
| **Phase 2** | [phase-2-phaser-genre-engines.md](./2026-12-20-kampai-games-phase-2-phaser-genre-engines.md) | Vendored `phaser.min.js` + `kampai-phaser.js`, shared mastery re-queue helper, upgraded `window.KampaiEngines` + `kampai-3d.js`, 4 new genre engines (`top-down-arena`, `racer-runner`, `puzzle-board`, `ar-motion`) | `node tests/kampai-phaser.test.mjs` + `node tests/mastery-loop.test.mjs` + `node tests/kampai-engines-upgrade.test.mjs` + `node tests/kampai-phaser-engines.test.mjs` + `node tests/kampai-puzzle-ar-engines.test.mjs` + `verify:game:all` on every engine fixture |
| **Phase 3** | [phase-3-standards-skills-verifier.md](./2026-12-20-kampai-games-phase-3-standards-skills-verifier.md) | `GAME.md` v2, `.agents/skills/kampai-game-dev/` v2 (+4 refs), `.agents/skills/kampai-godot-dev/`, `public/GAME-PROMPT.md`, upgraded templates + `_template-phaser` + `_template-godot`, `create-game.mjs` v2, `verify-game.mjs` Checks 13–15 + `verify-game-browser.mjs` Perf Gate & `--godot-live` | `pnpm test:game-tooling` + `node tests/verify-game-v2.test.mjs` + `verify:game:all --strict` on all scaffolds + `--godot-live` on `math-survivors` |
| **Phase 4** | [phase-4-top10-web-flagships.md](./2026-12-20-kampai-games-phase-4-top10-web-flagships.md) | Full 4-Pillar + Core v2 + Phaser/Canvas + 3-Mode overhaul of Top 10 most-played web games + `vercel.json` redirects + `game_docs` migrations | All 10 pass `pnpm verify:game:all -- <path>` (`--strict`), 16:9 covers, redirect test & live DB check |
| **Phase 5** | [phase-5-godot-flagships.md](./2026-12-20-kampai-games-phase-5-godot-flagships.md) | `math-survivors` & `thai-mario-vocab` upgraded to `kampai_bridge.gd` v2 / `kampai_juice.gd` / `kampai_audio.gd` + 4 new cross-subject Godot 4.4 flagships (English, Science, Tech, Social) sharing `godot44.wasm` | All Tier A flagships `.pck <= 2 MB`, 0 duplicate `.wasm`, pass `verify:game:all` + `--godot-live` |
| **Phase 6** | [phase-6-catalog-batch-upgrade.md](./2026-12-20-kampai-games-phase-6-catalog-batch-upgrade.md) | Remaining ~120+ Tier C games upgraded across 4 subject waves (6A Math+Tech, 6B Thai+English, 6C Science+Social, 6D Arts+Career+Health+AR+3D): Genre Engine migration or Core v2 Polish Retrofit + 16:9 covers + `game_docs` | `pnpm audit:games-catalog -- --strict-catalog` reports 0 `NO-SDK`, 0 `NO-SND`, 0 `SOLO-ONLY`, 100% `verify:game:all` green |

---

## Execution Protocol Across Phases

- [ ] **Phase 0:** Execute [2026-12-20-kampai-games-phase-0-audit-dedupe.md](./2026-12-20-kampai-games-phase-0-audit-dedupe.md) completely and merge/verify before starting Phase 1.
- [ ] **Phase 1:** Execute [2026-12-20-kampai-games-phase-1-core-v2-godot-shared.md](./2026-12-20-kampai-games-phase-1-core-v2-godot-shared.md) completely and confirm shared runtimes live before starting Phase 2.
- [ ] **Phase 2:** Execute [2026-12-20-kampai-games-phase-2-phaser-genre-engines.md](./2026-12-20-kampai-games-phase-2-phaser-genre-engines.md) completely before starting Phase 3.
- [ ] **Phase 3:** Execute [2026-12-20-kampai-games-phase-3-standards-skills-verifier.md](./2026-12-20-kampai-games-phase-3-standards-skills-verifier.md) completely so new gates enforce quality on Phases 4–6.
- [ ] **Phase 4:** Execute [2026-12-20-kampai-games-phase-4-top10-web-flagships.md](./2026-12-20-kampai-games-phase-4-top10-web-flagships.md) (Top 10 Web Flagships).
- [ ] **Phase 5:** Execute [2026-12-20-kampai-games-phase-5-godot-flagships.md](./2026-12-20-kampai-games-phase-5-godot-flagships.md) (Godot 4.4 Flagships — confirm subject themes with teacher before Task 3).
- [ ] **Phase 6:** Execute [2026-12-20-kampai-games-phase-6-catalog-batch-upgrade.md](./2026-12-20-kampai-games-phase-6-catalog-batch-upgrade.md) wave-by-wave (6A → 6B → 6C → 6D).
- [ ] **Program Closeout:** Update `src/components/admin/system/SystemOverview.tsx` (`versionHistory`) per `CLAUDE.md` Rule 14.9 on each milestone release.
