# Phase 4: Tier B Wave 1 — Top 10 Most-Played Web Flagship Games Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a full **4-Pillar Learning-Gameplay + Visual + Audio v2 + Game Feel + 3-Mode Multiplayer** overhaul for the 10 most-played web games in Kampai School (based on production `game_sessions` usage), turning them into the gold-standard web reference games for the school.

**Architecture:** Group the 10 games into 4 focused mechanical batches (Math Speed & Racing, Math Platforming & Logic, Thai & English Language Action, Science/Tech/Career Applied Systems). Single-file games promoted to 5-file folders (`index.html`, `style.css`, `config.js`, `data.js`, `game.js`, `cover.png`) **preserve their exact `game_slug`**, update `educational_hub_items.external_url`, and register `vercel.json` redirects from `/games/{subject}/{slug}.html` → `/games/{subject}/{slug}/index.html`. Every game runs on Phaser 3 (`kampai-phaser.js`), a Phase 2 Shared Genre Engine, or upgraded Canvas + `kampai-juice.js` + `mastery-loop.js` + `KAMPAI.sound` v2 + `KampaiVersus` (+ `KampaiNet` for racers/runners).

**Tech Stack:** Phaser 3 (`vendor/phaser.min.js`), `kampai-phaser.js`, `kampai-sdk.js` v2, `kampai-juice.js`, `kampai-versus.js`, `kampai-net.js`, `engine/mastery-loop.js`, HTML5 Canvas / CSS variables, Playwright `verify:game:all --strict`, Supabase SQL migrations (`game_docs`), `vercel.json`.

**Spec:** [docs/superpowers/specs/2026-12-20-kampai-games-evolution-design.md](../specs/2026-12-20-kampai-games-evolution-design.md)

---

## Global Constraints

- Exact Top 10 target list & preserved `game_slug`s:
  1. `math/multiply-race` (308 plays)
  2. `math/math-runner` (168 plays)
  3. `math/24` (125 plays)
  4. `math/math-jumper` (114 plays)
  5. `thai/pizza-master-chef` (76 plays)
  6. `tech/tank-commander` (76 plays)
  7. `science/energy-rocket` (74 plays)
  8. `career/waste-sort` (59 plays)
  9. `english/vocab-race` (49 plays)
  10. `thai/spelling` (41 plays)
- Every single game must satisfy all 4 Pedagogy-Gameplay pillars: intrinsic mechanic (not trivia popup), concise mistake explanation + spaced mastery re-queue (never spoiling answer counts beforehand), 3-act micro-pacing (Warm-Up → Flow/Fever → Climax), and `gradeLevels` + สพฐ. curriculum indicators in `config.js` / `game_docs`.
- Every game must pass `pnpm verify:game:all -- <path>` (static `--strict` including Checks 13–15 + Playwright 3 viewports + 2 rounds + Browser Perf Gate).
- Every single-file → folder promotion adds a matching entry in `vercel.json` `redirects[]` and updates `external_url` + bumps `game_docs.version` & `updated_at = now()` in a new numbered SQL migration.

## Review Focus

1. **Unsolvable Math 24 hands or invalid arithmetic in `multiply-race` / `math-runner` / `math-jumper`:** Every generated Math 24 quartet must pass an automated solver proof (`eval24(nums) !== null`); division/subtraction questions must yield non-negative integers appropriate for K-6 — pinned in Task 1 & Task 2.
2. **Broken legacy bookmarks when promoting `.html` → folder `index.html`:** Any promoted game must have an exact `vercel.json` redirect tested by a redirect validation script — pinned in Task 5.
3. **Elementary reading traversal time & cognitive overload:** Moving obstacles/gates in `math-runner`, `math-jumper`, `vocab-race`, `energy-rocket`, and `tank-commander` must allow `>= 5s` visual reading/decision window with `<= 2` simultaneous choices on narrow `360×800` viewports — pinned in Task 1–4 gameplay tests.
4. **Language games missing TTS or leaving BGM un-ducked:** `vocab-race`, `spelling`, and `pizza-master-chef` must wire `KAMPAI.sound.speak()` / `speakBilingual()` with Audio v2 auto-ducking and toggle buttons visible without overlapping HUD — pinned in Task 3.
5. **Online rival jitter in racing/runner games:** `multiply-race`, `math-runner`, `vocab-race`, and `energy-rocket` must load `/games/kampai-net.js` before `kampai-match.js` and read interpolated `match.opponents()` per frame — pinned in Task 1, 3, 4.

---

### Task 1: Overhaul Math Speed & Racing Flagships (`multiply-race`, `math-runner`)

**Files:**
- Promote/Create: `public/games/math/multiply-race/{index.html,style.css,config.js,data.js,game.js,cover.png}` (retain slug `multiply-race`, remove old `multiply-race.html` after redirect added in Task 5)
- Modify: `public/games/math/math-runner/{index.html,style.css,config.js,data.js,game.js}`
- Test: `tests/phase4-math-racers.test.mjs`

**Interfaces:**
- Consumes: `window.KampaiPhaser` / `window.KampaiEngines.RacerRunner`, `window.KampaiJuice`, `window.KAMPAI.sound` v2, `window.KampaiNet`, `window.KampaiVersus`, `window.KampaiEngines.createMasteryLoop`.
- Produces: Two engine-grade Phaser 3 / Canvas racing & runner flagships where solving multiplication/arithmetic gates directly drives nitro boost, lane switching, fever aura, and interpolated online rival cars (`match.opponents()`).

- [ ] **Step 1: Write the failing curriculum & contract test**

Create `tests/phase4-math-racers.test.mjs` asserting:
- `multiply-race/config.js` & `math-runner/config.js` declare `SLUG`, `GRADE_LEVELS`, `INDICATORS`, and valid 3-act pacing tiers.
- Both `index.html` load `/games/kampai-juice.js`, `/games/kampai-net.js`, `/games/kampai-versus.js`, and `/games/engine/mastery-loop.js`.
- Seeded question generators in both games produce 100% valid integer answers and identical sequences for equal seeds.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/phase4-math-racers.test.mjs`
Expected: FAIL (`public/games/math/multiply-race/config.js` not found / missing `kampai-juice.js`).

- [ ] **Step 3: Overhaul `multiply-race` and `math-runner`**

- **`multiply-race`:** Promote to 5-file folder on Phaser 3 / `RacerRunner` architecture; add parallax highway, tire-smoke & nitro burst particles (`KampaiJuice`), hit-stop on fever boost, `KAMPAI.sound.streak()` combo pitch climb + `arcade` BGM intensity scaling in final 15s, mistake explanation banner showing visual array/group hint (e.g., `7 × 8 = (7 × 5) + (7 × 3) = 56`) + spaced retry via `createMasteryLoop`, and smooth online rival cars via `kampai-net.js`.
- **`math-runner`:** Upgrade with Character Studio sprite support (`KAMPAI.loadCharacterSheets()`), coyote time + jump buffering, squash & stretch landing dust, 3-act obstacle pacing (`>= 5s` read window), wrong-gate constructive hint + re-queue, and `KampaiNet` online ghosts.

- [ ] **Step 4: Run unit tests + `verify:game:all` on both games**

Run: `node tests/phase4-math-racers.test.mjs`
Expected: PASS.

Run: `pnpm verify:game:all -- public/games/math/multiply-race` and `pnpm verify:game:all -- public/games/math/math-runner`
Expected: Both PASS (`status: "passed"` with zero strict warnings).

- [ ] **Step 5: Commit**

```bash
git add public/games/math/multiply-race/ public/games/math/math-runner/ tests/phase4-math-racers.test.mjs
git commit -m "feat(games): overhaul multiply-race and math-runner with Phaser/Core v2 and 4-pillar mastery"
```

---

### Task 2: Overhaul Math Logic & Platformer Flagships (`math-24` (`24`), `math-jumper`)

**Files:**
- Promote/Create: `public/games/math/24/{index.html,style.css,config.js,data.js,game.js,cover.png}` (retain slug `24`)
- Promote/Create: `public/games/math/math-jumper/{index.html,style.css,config.js,data.js,game.js,cover.png}` (retain slug `math-jumper`)
- Test: `tests/phase4-math-logic-platformer.test.mjs`

**Interfaces:**
- Consumes: `window.KampaiJuice`, `window.KAMPAI.sound` v2, `window.KampaiPhaser`, `window.KampaiVersus`, `window.KampaiEngines.createMasteryLoop`.
- Produces: Verified solvable Math 24 puzzle engine (`solve24(cards)` returning a step-by-step hint ONLY on mistake/skip, never spoiling beforehand) and upgraded Phaser 3 vertical/side math platformer (`math-jumper`) with Character Studio sprite support.

- [ ] **Step 1: Write the failing solver & contract test**

Create `tests/phase4-math-logic-platformer.test.mjs` testing `solve24` across all curated datasets in `math/24/data.js` (100% must evaluate to `24` within `1e-6`, zero divide-by-zero), seeded determinism, and Core v2/Versus presence in both `24` and `math-jumper`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/phase4-math-logic-platformer.test.mjs`
Expected: FAIL (`public/games/math/24/data.js` not found).

- [ ] **Step 3: Overhaul `math/24` and `math/math-jumper`**

- **`math/24`:** Tactile card-combine table with eased `easeOutBack` card merging, single-step undo, combo flame on streaks, `KampaiJuice.feedback('large')` confetti + chord burst on hitting `24`, step-by-step worked solution reveal on timeout/give-up (plus mastery re-queue of skipped difficulty band), and 3-mode `KampaiVersus` with identical seeded hands.
- **`math/math-jumper`:** Upgrade on Phaser 3 (`kampai-phaser.js`) with coyote time, jump buffering, squash & stretch spring bounce, answer-platform crumbling/sparkle telegraphing, Character Studio sprites, mistake hint toast + re-queue, and `KampaiVersus`.

- [ ] **Step 4: Run tests + `verify:game:all` on both games**

Run: `node tests/phase4-math-logic-platformer.test.mjs`
Expected: PASS (100% solvable Math 24 sets).

Run: `pnpm verify:game:all -- public/games/math/24` and `pnpm verify:game:all -- public/games/math/math-jumper`
Expected: Both PASS (`--strict`).

- [ ] **Step 5: Commit**

```bash
git add public/games/math/24/ public/games/math/math-jumper/ tests/phase4-math-logic-platformer.test.mjs
git commit -m "feat(games): overhaul math-24 and math-jumper with verified solver, Phaser feel, and Core v2"
```

---

### Task 3: Overhaul Language Action Flagships (`pizza-master-chef`, `vocab-race`, `spelling`)

**Files:**
- Promote/Create: `public/games/thai/pizza-master-chef/{index.html,style.css,config.js,data.js,game.js,cover.png}` (retain slug `pizza-master-chef`)
- Promote/Create: `public/games/english/vocab-race/{index.html,style.css,config.js,data.js,game.js,cover.png}` (retain slug `vocab-race`)
- Promote/Create: `public/games/thai/spelling/{index.html,style.css,config.js,data.js,game.js,cover.png}` (retain slug `spelling`)
- Test: `tests/phase4-language-flagships.test.mjs`

**Interfaces:**
- Consumes: `window.KAMPAI.sound.speak` / `speakBilingual` (with Audio v2 auto-ducking), `window.KampaiJuice`, `window.KampaiNet`, `window.KampaiVersus`, `window.KampaiEngines.createMasteryLoop`.
- Produces: Three tactile language games with intrinsic gameplay loops (topping assembly & oven combo rush for `pizza-master-chef`; lane-racing with live TTS listening prompts & interpolated online rivals for `vocab-race`; syllable/tone-mark anvil forging with visual vowel/spelling breakdown on mistake for `spelling`).

- [ ] **Step 1: Write the failing language & TTS contract test**

Create `tests/phase4-language-flagships.test.mjs` verifying all 3 folders declare `GRADE_LEVELS` + OBEC word metadata, wire `KAMPAI.sound.speak` or `speakBilingual`, `kampai-juice.js`, `mastery-loop.js`, `kampai-versus.js`, and `kampai-net.js` (`vocab-race`), with zero duplicate/empty words in `data.js`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/phase4-language-flagships.test.mjs`
Expected: FAIL (`public/games/thai/pizza-master-chef/data.js` not found).

- [ ] **Step 3: Overhaul `pizza-master-chef`, `vocab-race`, and `spelling`**

- **`pizza-master-chef`:** Kitchen order assembly where dragging/tapping matching Thai grammar/word-type toppings triggers sizzling particle bursts, squash & stretch oven pop, customer combo tips, concise grammar explanation on wrong topping + order re-queue, and `KampaiVersus` 2P kitchen duel.
- **`vocab-race`:** Upgrade onto `RacerRunner` + `KampaiNet` + bilingual TTS (`speakBilingual`) with BGM ducking, icon + word dual-cue gates, mistake meaning card + spaced retry.
- **`spelling`:** Interactive Thai spelling forge with tactile letter-tile snapping, phonetic TTS readout, highlighted syllable/final-consonant rule explanation on mistake + mastery re-queue, and 3-mode `KampaiVersus`.

- [ ] **Step 4: Run tests + `verify:game:all` on all 3 games**

Run: `node tests/phase4-language-flagships.test.mjs`
Expected: PASS.

Run: `pnpm verify:game:all -- public/games/thai/pizza-master-chef`, `pnpm verify:game:all -- public/games/english/vocab-race`, `pnpm verify:game:all -- public/games/thai/spelling`
Expected: All 3 PASS (`--strict`).

- [ ] **Step 5: Commit**

```bash
git add public/games/thai/pizza-master-chef/ public/games/english/vocab-race/ public/games/thai/spelling/ tests/phase4-language-flagships.test.mjs
git commit -m "feat(games): overhaul pizza-master-chef, vocab-race, and spelling with Core v2 and TTS ducking"
```

---

### Task 4: Overhaul STEM & Applied Flagships (`tank-commander`, `energy-rocket`, `waste-sort`)

**Files:**
- Promote/Create: `public/games/tech/tank-commander/{index.html,style.css,config.js,data.js,game.js,cover.png}` (retain slug `tank-commander`)
- Modify: `public/games/science/energy-rocket/{index.html,style.css,config.js,data.js,game.js}`
- Promote/Create: `public/games/career/waste-sort/{index.html,style.css,config.js,data.js,game.js,cover.png}` (retain slug `waste-sort`)
- Test: `tests/phase4-stem-flagships.test.mjs`

**Interfaces:**
- Consumes: `window.KampaiPhaser`, `window.KampaiJuice`, `window.KAMPAI.sound` v2, `window.KampaiNet`, `window.KampaiVersus`, `window.KampaiEngines.createMasteryLoop`.
- Produces: Three applied STEM/Career games where domain knowledge drives gameplay physics:
  - `tank-commander`: Phaser 3 computational-thinking command-queue arena (build step/loop/condition sequence → execute with punchy recoil, hit-stop, shell sparks, and step-by-step trace highlight on bug + retry).
  - `energy-rocket`: Multi-stage orbital launch where matching renewable/energy-transformation stages fuels thruster particles, parallax atmosphere → space transition, camera rumble (scaled by `reduceShake`), and `KampaiNet` race altitude bar.
  - `waste-sort`: Conveyor-belt sorting factory with 4 color+icon+text Thai recycling bins (ขยะอินทรีย์/รีไซเคิล/ทั่วไป/อันตราย), belt speed escalation, bin lid squash & stretch + spark burst, concise disposal-rule explanation on wrong bin + re-queue.

- [ ] **Step 1: Write the failing STEM contract test**

Create `tests/phase4-stem-flagships.test.mjs` verifying all 3 folders load Core v2 (`kampai-juice.js`, `KAMPAI.sound` v2), `KampaiVersus`, `mastery-loop.js`, `1280×720` covers (`Check 9`), and valid non-empty domain datasets with `explain` strings on every item.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/phase4-stem-flagships.test.mjs`
Expected: FAIL (`public/games/tech/tank-commander/config.js` not found).

- [ ] **Step 3: Overhaul `tank-commander`, `energy-rocket`, and `waste-sort`**

Implement all 3 upgraded games preserving existing `game_slug`s, ensuring touch-friendly `>= 44px` controls on `360×800` and zero horizontal overflow.

- [ ] **Step 4: Run tests + `verify:game:all` on all 3 games**

Run: `node tests/phase4-stem-flagships.test.mjs`
Expected: PASS.

Run: `pnpm verify:game:all -- public/games/tech/tank-commander`, `pnpm verify:game:all -- public/games/science/energy-rocket`, `pnpm verify:game:all -- public/games/career/waste-sort`
Expected: All 3 PASS (`--strict`).

- [ ] **Step 5: Commit**

```bash
git add public/games/tech/tank-commander/ public/games/science/energy-rocket/ public/games/career/waste-sort/ tests/phase4-stem-flagships.test.mjs
git commit -m "feat(games): overhaul tank-commander, energy-rocket, and waste-sort with Core v2 and 4-pillar mechanics"
```

---

### Task 5: Wire `vercel.json` Redirects, Clean Replaced Single-Files & Ship Phase 4 `game_docs` Migration

**Files:**
- Modify: `vercel.json` (add redirects for all 8 single-file → folder promoted Top 10 games: `multiply-race`, `24`, `math-jumper`, `pizza-master-chef`, `vocab-race`, `spelling`, `tank-commander`, `waste-sort`)
- Delete: the 8 superseded legacy single-file `.html` entrypoints once redirects & folder paths are verified
- Create: `supabase/migrations/<NNN>_phase4_top10_web_flagships_v2.sql` (update `external_url` for promoted games + atomic `game_docs` upsert bumping all 10 games to `v2.0.0` with `updated_at = now()`)
- Modify: `src/components/admin/system/SystemOverview.tsx` (add Phase 4 milestone entry to `versionHistory` per `CLAUDE.md` Rule 14.9)
- Test: `tests/phase4-redirects-and-migration.test.mjs`

**Interfaces:**
- Consumes: All 10 verified folders from Tasks 1–4.
- Produces: Seamless legacy URL redirects + synced `educational_hub_items` / `game_docs` metadata in Supabase.

- [ ] **Step 1: Write the failing redirect & migration test**

Create `tests/phase4-redirects-and-migration.test.mjs` asserting:
- Every one of the 8 promoted `.html` paths has a matching `{ source, destination }` redirect in `vercel.json` whose destination folder `index.html` exists on disk.
- The Phase 4 SQL migration updates `external_url` and upserts `public.game_docs` with `version` and `updated_at = now()` for all 10 slugs.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/phase4-redirects-and-migration.test.mjs`
Expected: FAIL (redirects and migration not yet created).

- [ ] **Step 3: Update `vercel.json`, remove replaced single-file duplicates, create & apply migration, and log milestone**

- Add the 8 redirects to `vercel.json`, remove the 8 old `.html` files so `audit-games-catalog` shows zero dual entries, resolve next `<NNN>` dynamically, write `<NNN>_phase4_top10_web_flagships_v2.sql`, and add the milestone note to `SystemOverview.tsx`.
- Apply migration to `lkpqssbqxxpasidfqhpb` within authorized scope and verify `educational_hub_items.external_url` + `build_version` for all 10 slugs.

- [ ] **Step 4: Run tests + `pnpm audit:games-catalog` + `pnpm build`**

Run: `node tests/phase4-redirects-and-migration.test.mjs && pnpm audit:games-catalog && pnpm build`
Expected: All PASS with zero errors.

- [ ] **Step 5: Commit**

```bash
git add vercel.json public/games/ supabase/migrations/*_phase4_top10_web_flagships_v2.sql src/components/admin/system/SystemOverview.tsx docs/game-evolution/ tests/phase4-redirects-and-migration.test.mjs
git commit -m "chore(phase4): add Top 10 URL redirects, remove superseded single files, and sync game_docs"
```
