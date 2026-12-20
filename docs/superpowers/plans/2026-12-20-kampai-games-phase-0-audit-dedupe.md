# Phase 0: Catalog Audit, Deduplication & Tier Classification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a machine-readable, test-backed inventory manifest classifying all 170 playable entries in `public/games/`, safely unpublish confirmed legacy duplicates without touching `game_sessions` history, and properly tag misfiled `*-hub`/`*-chart` files as `teaching-media`.

**Architecture:** Build a reusable Node ESM audit script (`scripts/audit-games-catalog.mjs`) that scans `public/games/` (excluding `*-media.html`, `*-worksheet.html`, `_template*`, `engine/`, `vendor/`, `godot-runtime/`), extracts exact integration/feature/cover/size telemetry per game, assigns deterministic Tier labels (`tier-a-godot`, `tier-b-web-flagship`, `tier-c-engine-candidate`, `tier-c-retrofit`, `reclassify-media`, `archive-duplicate`), and emits both `docs/game-evolution/catalog-manifest.json` and `docs/game-evolution/catalog-manifest.md`. Follow with non-destructive tagging & SQL unpublish migrations.

**Tech Stack:** Node.js ESM (`node:fs`, `node:path`, `node:assert/strict`), `package.json` pnpm scripts, PostgreSQL / Supabase migrations (`educational_hub_items`).

**Spec:** [docs/superpowers/specs/2026-12-20-kampai-games-evolution-design.md](../specs/2026-12-20-kampai-games-evolution-design.md)

---

## Global Constraints

- Package manager: `pnpm` only (`pnpm-lock.yaml`).
- Do NOT modify `*-media.html` (116 files), `*-worksheet.html` (147 files), or teacher-uploaded Supabase Storage Blob games.
- When retiring duplicates, set `is_published = false` ONLY — never mutate, merge, or delete historical `game_sessions` rows.
- Never edit applied Supabase migrations; always resolve the next 3-digit migration number dynamically (`ls supabase/migrations/ | sort | tail`).
- Teaching media files tagged with `<meta name="kampai-content-kind" content="teaching-media">` must NOT call `submitScore`/`sendGameEnd` or wire `KampaiVersus`/`KampaiMatch`.

## Review Focus

1. **Thai/URL-encoded filenames (e.g., `thai/ตกปลามาตรา ตัวสะกด2.html`):** Audit script must preserve exact UTF-8 path and compute valid `externalUrl` without crashing or dropping spaces/Thai characters — pinned in Task 1.
2. **Duplicate slug collision (folder + single-file with same slug, e.g., `thai/attack-on-noun/` and `thai/attack-on-noun.html`, `math/math-hand-raising/` and `math/math-hand-raising.html`):** Manifest must key entries by unique `entryId` (`subject/slug#folder` vs `subject/slug#single`) so neither entry overwrites the other — pinned in Task 1.
3. **Accidental inclusion of asset-only subdirectories (`career/illustrations`, `english/vocab-hub-assets`, `english/vocab-hub-covers`):** Scanner must require `index.html` inside directories before treating them as games — pinned in Task 1.
4. **Misclassifying playable quiz hubs as non-scored media:** Only pure reference charts/hubs with zero score submission (or explicit teaching-media intent) get tagged `teaching-media`; scored hubs keep `tracked_game = true` — pinned in Task 2.
5. **Non-destructive duplicate unpublish SQL:** Migration must be idempotent (`UPDATE ... WHERE external_url = ...`) and include zero `DELETE` statements on `game_sessions` or `educational_hub_items` — pinned in Task 3.

---

### Task 1: Build Catalog Audit Script (`scripts/audit-games-catalog.mjs`)

**Files:**
- Create: `scripts/audit-games-catalog.mjs`
- Modify: `package.json` (add `"audit:games-catalog": "node scripts/audit-games-catalog.mjs"`)
- Test: `tests/audit-games-catalog.test.mjs`

**Interfaces:**
- Consumes: `public/games/{subject}/` filesystem entries, `docs/game-evolution/tier-overrides.json` (optional manual tier/duplicate override table).
- Produces: Exported `scanCatalog(rootDir, opts)` returning `{ generatedAt: string, summary: CatalogSummary, entries: CatalogEntry[] }` where each `CatalogEntry` has `{ entryId, subject, slug, kind: 'folder'|'single', relPath, externalUrl, usesSdk, usesVersus, usesMatchOnly, usesSound, usesJuice, usesPhaser, usesGodot, godotWasmBytes, usesAr, uses3d, usesOrient, usesEngine, usesReact, hasCanvas, isTeachingMedia, hasCover, coverRatioOk, payloadBytes, tier, eligibleForUpgrade, duplicateOf }`; CLI writes `docs/game-evolution/catalog-manifest.json` and `docs/game-evolution/catalog-manifest.md`, and supports `--strict-catalog` (exits 1 if any `eligibleForUpgrade` entry lacks SDK, Versus, Sound, or Juice).

- [ ] **Step 1: Write the failing test**

Create `tests/audit-games-catalog.test.mjs`:

```js
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scanCatalog } from '../scripts/audit-games-catalog.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'kampai-audit-'));
try {
  // Asset-only dir (must be skipped)
  mkdirSync(join(tmp, 'public/games/english/vocab-hub-assets'), { recursive: true });
  writeFileSync(join(tmp, 'public/games/english/vocab-hub-assets/img.png'), 'x');
  // Media & worksheet (must be excluded from playable entries)
  mkdirSync(join(tmp, 'public/games/thai'), { recursive: true });
  writeFileSync(join(tmp, 'public/games/thai/foo-media.html'), '<html></html>');
  writeFileSync(join(tmp, 'public/games/thai/foo-worksheet.html'), '<html></html>');
  // Same slug as both folder and single-file + Thai filename with spaces
  mkdirSync(join(tmp, 'public/games/thai/attack-on-noun'), { recursive: true });
  writeFileSync(join(tmp, 'public/games/thai/attack-on-noun/index.html'), '<script src="/games/kampai-sdk.js"></script><script src="/games/kampai-versus.js"></script>');
  writeFileSync(join(tmp, 'public/games/thai/attack-on-noun.html'), '<canvas></canvas>');
  writeFileSync(join(tmp, 'public/games/thai/ตกปลามาตรา ตัวสะกด2.html'), '<canvas></canvas>');

  const res = scanCatalog(tmp);
  assert.equal(res.entries.length, 3, 'should find exactly 3 playable entries and ignore asset dir/media/worksheet');
  const ids = res.entries.map((e) => e.entryId).sort();
  assert.deepEqual(ids, [
    'thai/attack-on-noun#folder',
    'thai/attack-on-noun#single',
    'thai/ตกปลามาตรา ตัวสะกด2#single',
  ]);
  const thaiEntry = res.entries.find((e) => e.slug === 'ตกปลามาตรา ตัวสะกด2');
  assert.equal(thaiEntry.externalUrl, '/games/thai/' + encodeURIComponent('ตกปลามาตรา ตัวสะกด2.html'));
  assert.equal(thaiEntry.usesSdk, false);
  console.log('✅ audit-games-catalog unit test passed');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/audit-games-catalog.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `scripts/audit-games-catalog.mjs`.

- [ ] **Step 3: Implement `scripts/audit-games-catalog.mjs` and wire `package.json`**

Implement `scanCatalog(rootDir, opts)` and CLI runner in `scripts/audit-games-catalog.mjs`:
- Exclude top-level dirs: `_template*`, `engine`, `media-lab-assets`, `ar-calibration`, `vendor`, `godot-runtime`.
- Ignore `*-media.html`, `*-worksheet.html`, and directories without `index.html`.
- Detect Godot `.wasm` files inside each game folder (`godotWasmBytes`), detect `kampai-juice.js`, `phaser`, `KAMPAI.sound`, `KampaiVersus`, `KampaiMatch`, `kampai-3d.js`, `kampai-ar.js`/`kampai-hands.js`, `kampai-orient.js`, `games/engine/`, and cover dimensions (`16:9 ± 0.03`).
- Apply tier assignment rules using optional `docs/game-evolution/tier-overrides.json`:
  - `archive-duplicate` (`eligibleForUpgrade: false`) for entries listed in `duplicates` map
  - `reclassify-media` (`eligibleForUpgrade: false`) for `isTeachingMedia` or entries listed in `reclassifyMedia`
  - `tier-a-godot` for Godot games (`math/math-survivors`, `thai/thai-mario-vocab`, plus overrides)
  - `tier-b-web-flagship` for Top 10 (`multiply-race`, `math-runner`, `24`, `math-jumper`, `pizza-master-chef`, `tank-commander`, `energy-rocket`, `waste-sort`, `vocab-race`, `spelling`)
  - `tier-c-engine-candidate` vs `tier-c-retrofit` for remaining playable entries
- Add `"audit:games-catalog": "node scripts/audit-games-catalog.mjs"` to `package.json`.

- [ ] **Step 4: Run unit test and live catalog scan**

Run: `node tests/audit-games-catalog.test.mjs`
Expected: PASS (`✅ audit-games-catalog unit test passed`).

Run: `pnpm audit:games-catalog -- --dry-run`
Expected: Prints summary matching ~170 entries with counts for `NO-SDK`, `NO-SND`, `SOLO-ONLY`, and Godot duplicate `.wasm` bytes (`87,398,380` bytes across 2 files).

- [ ] **Step 5: Commit**

```bash
git add scripts/audit-games-catalog.mjs tests/audit-games-catalog.test.mjs package.json
git commit -m "feat(games): add catalog audit script and unit tests"
```

---

### Task 2: Author Tier Override Table & Generate Official 170-Game Manifest

**Files:**
- Create: `docs/game-evolution/tier-overrides.json`
- Create: `docs/game-evolution/catalog-manifest.json` (generated)
- Create: `docs/game-evolution/catalog-manifest.md` (generated)
- Modify: pure reference hub/chart HTML files confirmed as non-scored media (add `<meta name="kampai-content-kind" content="teaching-media">` and remove any dead score submit/versus wiring only on confirmed pure charts like `thai/thai-matra-chart.html`, `thai/thai-sara-chart.html`, `english/phonics-chart.html`, `english/sight-words-p4.html`)
- Test: `tests/catalog-manifest-integrity.test.mjs`

**Interfaces:**
- Consumes: `scanCatalog` from Task 1.
- Produces: Committed `docs/game-evolution/tier-overrides.json` (`{ version: 1, duplicates: Record<entryId, canonicalEntryId>, reclassifyMedia: string[], tierAGodot: string[], tierBWebFlagship: string[], engineCandidates: Record<entryId, engineName> }`) and generated `catalog-manifest.json` / `catalog-manifest.md` consumed by Phases 4, 5, and 6.

- [ ] **Step 1: Write the failing manifest integrity test**

Create `tests/catalog-manifest-integrity.test.mjs`:

```js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync('docs/game-evolution/catalog-manifest.json', 'utf8'));
assert.ok(manifest.entries.length >= 165, 'manifest must cover full catalog');
const ids = new Set(manifest.entries.map((e) => e.entryId));
assert.equal(ids.size, manifest.entries.length, 'entryIds must be unique');

// Confirmed duplicates must point to an existing canonical entryId and be ineligible
for (const dupId of ['thai/waipot#single', 'thai/attack-noun#single', 'thai/attnoun#single', 'thai/attack-on-noun#single', 'thai/ตกปลามาตรา ตัวสะกด2#single']) {
  const row = manifest.entries.find((e) => e.entryId === dupId);
  assert.ok(row, `missing duplicate entry ${dupId}`);
  assert.equal(row.tier, 'archive-duplicate');
  assert.equal(row.eligibleForUpgrade, false);
  assert.ok(ids.has(row.duplicateOf), `canonical ${row.duplicateOf} must exist`);
}
// Every reclassify-media entry must carry teaching-media meta and zero submitScore calls
for (const row of manifest.entries.filter((e) => e.tier === 'reclassify-media')) {
  assert.equal(row.isTeachingMedia, true, `${row.entryId} must have teaching-media meta tag`);
  assert.equal(row.eligibleForUpgrade, false);
}
// Top 10 Tier B must all be present
assert.equal(manifest.entries.filter((e) => e.tier === 'tier-b-web-flagship').length, 10);
console.log('✅ catalog manifest integrity passed');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/catalog-manifest-integrity.test.mjs`
Expected: FAIL with `ENOENT` for `docs/game-evolution/catalog-manifest.json`.

- [ ] **Step 3: Create `docs/game-evolution/tier-overrides.json`, tag confirmed pure charts, and generate manifest**

- Author `docs/game-evolution/tier-overrides.json` mapping:
  - Confirmed duplicates (`thai/waipot#single` → `thai/wipod#single`, `thai/attack-noun#single`, `thai/attnoun#single`, `thai/attack-on-noun#single` → `thai/attack-on-noun#folder`, `thai/ตกปลามาตรา ตัวสะกด2#single` → `thai/ppp#single` or canonical highest-play-count slug verified via DB query, `math/math-hand-raising#single` → `math/math-hand-raising#folder`).
  - Confirmed pure teaching-media charts/hubs (inspect each `*-chart.html` and `*-hub` first; tag ONLY pure reference media with `<meta name="kampai-content-kind" content="teaching-media">`, leave scored quiz/practice games as active games).
  - Tier A Godot (`math/math-survivors#folder`, `thai/thai-mario-vocab#folder`), Tier B Top 10 (`multiply-race`, `math-runner`, `24`, `math-jumper`, `pizza-master-chef`, `tank-commander`, `energy-rocket`, `waste-sort`, `vocab-race`, `spelling`), and initial `engineCandidates` hints for Phase 6.
- Run `pnpm audit:games-catalog` to write `docs/game-evolution/catalog-manifest.json` and `docs/game-evolution/catalog-manifest.md`.

- [ ] **Step 4: Run integrity test and `verify:game` on tagged media files**

Run: `node tests/catalog-manifest-integrity.test.mjs`
Expected: PASS (`✅ catalog manifest integrity passed`).

Run: `pnpm verify:game public/games/thai/thai-matra-chart.html` (and each newly tagged chart)
Expected: PASS (`Check 5 — teaching media: ไม่ส่งคะแนน`, `Check 11 — teaching media: ไม่มีระบบแข่งขัน`).

- [ ] **Step 5: Commit**

```bash
git add docs/game-evolution/ public/games/
git commit -m "docs(games): commit 170-game tier manifest and tag pure reference charts"
```

---

### Task 3: Safe Non-Destructive Duplicate Unpublish Migration

**Files:**
- Create: `supabase/migrations/<NNN>_unpublish_legacy_duplicate_games.sql` (resolve `<NNN>` dynamically from latest migration + 1)
- Test: `tests/phase0-migration-safety.test.mjs`

**Interfaces:**
- Consumes: `docs/game-evolution/catalog-manifest.json` (`archive-duplicate` & `reclassify-media` lists).
- Produces: Idempotent SQL migration setting `is_published = false` on non-canonical duplicates and `tracked_game = false` on confirmed pure `teaching-media` rows in `educational_hub_items` without deleting or modifying `game_sessions`.

- [ ] **Step 1: Write the failing safety test**

Create `tests/phase0-migration-safety.test.mjs`:

```js
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const files = readdirSync('supabase/migrations').filter((f) => f.endsWith('_unpublish_legacy_duplicate_games.sql'));
assert.equal(files.length, 1, 'expected one duplicate unpublish migration file');
const sql = readFileSync(`supabase/migrations/${files[0]}`, 'utf8');
assert.match(sql, /SET\s+is_published\s*=\s*false/i);
assert.doesNotMatch(sql, /\bDELETE\s+FROM\s+public\.game_sessions\b/i, 'must never delete student game_sessions');
assert.doesNotMatch(sql, /\bUPDATE\s+public\.game_sessions\b/i, 'must not mutate historical game_sessions');
assert.doesNotMatch(sql, /\bDELETE\s+FROM\s+public\.educational_hub_items\b/i, 'must unpublish, not delete items');
console.log('✅ Phase 0 migration safety verified:', files[0]);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/phase0-migration-safety.test.mjs`
Expected: FAIL (`expected one duplicate unpublish migration file`).

- [ ] **Step 3: Resolve next `<NNN>` and write idempotent SQL migration**

Check latest migration number via `Get-ChildItem supabase/migrations | Sort-Object Name -Descending | Select-Object -First 3`. Create `supabase/migrations/<NNN>_unpublish_legacy_duplicate_games.sql` updating `educational_hub_items` (`is_published = false, updated_at = now()`) for every `archive-duplicate` `external_url` from `catalog-manifest.json`, and `tracked_game = false` for newly tagged pure `teaching-media` URLs. Before applying to remote DB (`lkpqssbqxxpasidfqhpb`), query play counts on the duplicate pairs to confirm canonical choices match highest play count.

- [ ] **Step 4: Run safety test and verify remote DB rows (within authorized scope)**

Run: `node tests/phase0-migration-safety.test.mjs`
Expected: PASS (`✅ Phase 0 migration safety verified`).

Apply migration via authorized Supabase path (`supabase db push` or Supabase MCP `apply_migration`) and verify with `SELECT external_url, is_published, tracked_game FROM public.educational_hub_items WHERE external_url IN (...)`.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/*_unpublish_legacy_duplicate_games.sql tests/phase0-migration-safety.test.mjs
git commit -m "chore(db): safely unpublish legacy duplicate games preserving student history"
```
