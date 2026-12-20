# Kampai School Educational Games Evolution — Design Specification

**Date:** 2026-12-20  
**Status:** Ready for Approval (Builder Check Passed & Incorporated)  
**Target Repository:** `D:\School คำไผ่\kampai-school` (`solamon2525/kampai-school`)  
**Chosen Architecture:** Approach 2 — Hybrid Tiered (Web-Native Engine Core 90% + Godot 4.4 Shared-WASM Flagships 10%)

---

## 1. Intent & Why

Kampai School currently hosts **170 playable entries** in `public/games/` across 10 subject areas (excluding 116 `*-media.html` teaching media files and 147 `*-worksheet.html` worksheets). While the portal integration (`kampai-sdk.js`, `PlayGame.tsx`, leaderboard, XP, `game_docs`) and baseline verification (`verify-game.mjs`) are mature, an audit of the catalog reveals major structural and experiential gaps:

- **Inconsistent integration & legacy debt:** 13 files still lack `kampai-sdk.js`, 46 do not use `KAMPAI.sound`, 79 are solo-only without `KampaiVersus`, and several legacy duplicates/untagged hubs remain mixed with active games (`waipot`/`wipod`, `attack-noun`/`attack-on-noun`/`attnoun`, `ppp`/`ตกปลามาตรา ตัวสะกด2`, `*-hub`/`*-chart`).
- **Basic audio & missing game feel ("juice"):** `KAMPAI.sound` provides only 4 basic WebAudio tones (`correct`, `wrong`, `timeUp`, `gameOver`), 6 simple synth arpeggio BGM presets, and a single CSS `fxFlash`. Games lack engine-grade tactile feedback (trauma-based screen shake, hit-stop, easing/squash-stretch, pooled particles, floating numbers, pitch-varied SFX, combo escalation, BGM ducking during TTS).
- **Godot WASM duplication:** The two existing Godot 4.4 games (`math/math-survivors` and `thai/thai-mario-vocab`) each ship an identical **43.7 MB** `.wasm` binary (identical SHA-256 `E4A43DBAE28662B2A68F6136857A94DB6695430901515800B9883F6327CB7116`), blocking scalability and wasting student bandwidth.
- **Standards & skills omit fun and feel:** `GAME.md`, `.agents/skills/kampai-game-dev/`, `public/GAME-PROMPT.md`, and `scripts/verify-game.mjs` enforce technical integration, scoring, and accessibility, but do **not** define or verify game feel, visual/audio polish, engine selection, or pedagogy-embedded gameplay mechanics.

**Why now:** Students play these games on school mobile phones, tablets, Chromebooks, and classroom projectors. Elevating the shared engine core, skills, standards, and catalog in disciplined phases transforms the collection from "functional HTML drills" into **engine-grade, joyful, knowledge-building multiplayer games** that load fast on school Wi-Fi and stay maintainable by both teachers and AI agents.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Engine-Grade Game Feel ("Juice") Everywhere:** Ship a lightweight, zero-dependency `public/games/kampai-juice.js` (trauma screen shake, real-time hit-stop with race guard, easing curves, squash & stretch, pooled particle bursts, floating popups, hit flash, combo fever) and **Audio Engine v2** in `kampai-sdk.js` (16+ layered procedural SFX with pitch variation, combo pitch climb, enhanced BGM synth + MP3 support, automatic BGM ducking during TTS, volume controls) usable by every web game.
2. **Engine-Grade Web Architecture (90% of Catalog):** Standardize 2D action/arcade/physics games on pinned local **Phaser 3** (`public/games/vendor/phaser.min.js`), 3D games on **Three.js + `kampai-3d.js`**, and high-volume curriculum games on upgraded **Shared Genre Engines** (`public/games/engine/`).
3. **Godot 4.4 Shared-WASM Flagship Track (10% of Catalog):** Deduplicate the 43.7 MB Godot 4.4 WebAssembly binary into a single shared runtime (`public/games/godot-runtime/godot44.{wasm,js}`) so Godot flagship games load only their compact `.pck` (~300 KB–2 MB) and share browser cache, controlled via a standardized `kampai_bridge.gd` v2 + `kampai-godot-loader.js`.
4. **Pedagogy-Embedded Fun Mechanics:** Move games beyond static multiple-choice overlays toward intrinsic learning loops (spatial/timing/crafting/combining/boss-weakness mechanics), constructive mistake feedback (explain + re-queue missed items for mastery, never auto-reveal counters prematurely), and elementary-appropriate pacing.
5. **Universal 3-Mode Multiplayer + Smooth Netcode:** Wire every playable game to `KampaiVersus` (Solo, 2P Local Hot-Seat with deterministic seeded RNG, Online via `KampaiMatch`), using `kampai-net.js` snapshot interpolation for realtime action/racing games and 2P Co-op/Rival modes where genre-appropriate.
6. **Upgraded Standards, Skills, Templates & Automated Gates:** Evolve `GAME.md`, `.agents/skills/kampai-game-dev/`, add `.agents/skills/kampai-godot-dev/`, update `public/GAME-PROMPT.md`, `scripts/create-game.mjs`, templates, and `scripts/verify-game*.mjs` so every future game meets the new standard automatically.
7. **Full Catalog Coverage Across Multi-Phase Rollout:** Audit, classify, deduplicate, and upgrade all 170 entries across 7 independently shippable phases.

### Non-Goals
- **Not rebuilding all 170 games in Godot or Unity WebGL:** Running 100+ WebAssembly bundles degrades load times and RAM on low-end school mobile devices and slows AI-driven iteration.
- **Not modifying non-game media, worksheets, or teacher-uploaded Storage Blob games:** The 116 `*-media.html` and 147 `*-worksheet.html` files are out of scope (except reclassifying misfiled `*-hub`/`*-chart` files inside `public/games/` with `<meta name="kampai-content-kind" content="teaching-media">`). Teacher-uploaded single-file games in Supabase Storage (loaded via Blob URL where relative paths break per `GAME.md`) are also explicitly out of scope for folder/engine migrations.
- **Not rewriting the portal wrapper (`PlayGame.tsx`) or Supabase schema:** Preserve the existing `postMessage` contract (`init`, `gameStart`, `gameEnd`, `gameResult`, `navigate`, `rt*`, `rpgSave`); only additive, backward-compatible extensions are permitted.
- **Not editing applied migrations:** Every DB update uses a new numbered `supabase/migrations/NNN_*.sql` file with idempotent `educational_hub_items` and `game_docs` upsert + bumped version.

### Anti-Goals (Failure Modes to Explicitly Avoid)
- **Over-juiced nausea / photosensitivity:** Triggering heavy shake or >3 large flashes/second on routine actions, or ignoring `prefers-reduced-motion` / `reduceShake` / `reduceFlash`.
- **Chocolate-covered broccoli:** Adding particles and screen shake onto a dull, slow quiz without fixing pacing, interactivity, or learning feedback.
- **School Wi-Fi / firewall breakage:** Relying on unpinned third-party CDNs for core engines (Phaser/Godot runtime must be self-hosted under `public/games/`) or showing a blank screen without a loading progress bar.
- **Scoring or multiplayer regressions:** Breaking round-2+ `KAMPAI.beginRound()` / `submitScore()`, causing double submission in `KampaiVersus`, or breaking seeded RNG fairness between P1 and P2.
- **Big-bang paralysis:** Blocking all releases until all 170 games are rewritten. Every phase must ship independently verifiable, production-ready value.

---

## 3. Global Constraints

Inherited from `CLAUDE.md`, `GAME.md`, and `.agents/skills/kampai-game-dev/references/quality-contract.md`:

- **Package manager:** `pnpm` only (`pnpm-lock.yaml`).
- **Script loading in `public/games/`:** Plain sequential `<script src>` tags (no ES Module `import`/`export` in standalone game files so `verify:game` JSDOM and browser evaluation stay uniform). Global exports use `window.KAMPAI`, `window.KampaiJuice`, `window.KampaiVersus`, `window.KampaiMatch`, `window.KampaiNet`, `window.Kampai3D`, `window.KampaiGodot`, `window.GAME_CONFIG`, `window.GAME_DATA`.
- **Portal & Security Rules:** Zero Firebase SDK, zero player-name `<input>`, integer scores only (`Math.round`), `KAMPAI.goHome()` for exit, no `location.reload()` on restart.
- **Responsive & Accessibility:** Zero horizontal overflow at `360×800`, `768×1024`, and `1280×720`; all interactive targets `>= 44×44px`; visible `:focus-visible` outlines; `@media (prefers-reduced-motion: reduce)` CSS + runtime `reduceShake`/`reduceFlash` settings; color and sound are never the sole feedback signals; AR games must always include a working tap fallback.
- **Covers & Metadata:** `1280×720` (16:9) cover images with `>= 10%` top safe zone for Thai titles; every modified game bumps `game_docs.version` and `updated_at = now()` in a new idempotent migration.
- **Release Gate:** Every modified game must pass `pnpm verify:game:all -- <path>` (static `--strict` + Playwright 3 viewports + 2 complete rounds + zero console/page errors). Shared SDK/engine/template/tooling changes must pass `pnpm test:game-tooling` plus smoke verification on representative consumer games.
- **Performance Budgets:**
  - Cached shared runtimes (zero-build readable JS preserved — no bundler introduced for `public/games/kampai-*.js`): `kampai-sdk.js` + `kampai-juice.js` `<= 25 KB` combined gzipped over-the-wire (`<= 100 KB` combined uncompressed source); vendored `phaser.min.js` self-hosted and browser-cached (`~350 KB` gzipped); shared `godot44.wasm` (`43.7 MB` raw / `~11 MB` gzipped) hosted once in `public/games/godot-runtime/`.
  - Per-game web payload (excluding shared runtimes): target `<= 500 KB`, warning `> 1.5 MB`.
  - Per-game Godot `.pck`: target `<= 2 MB`, hard cap `<= 5 MB`.
  - Main loop: delta-time clamped (`dt = Math.min(rawDt, 0.05)`) to prevent tunneling on frame spikes; pause timers/physics on `document.visibilityState === 'hidden'`.
- **URL, Slug & Live Data Continuity:**
  - Always preserve existing `game_slug` when upgrading a game so `/play/[slug]`, `game_sessions`, XP, and leaderboards remain unbroken.
  - When promoting a single-file `.html` game to a 5-file folder (`/games/{subject}/{slug}/index.html`), update `educational_hub_items.external_url` in the migration AND add a `vercel.json` redirect from `/games/{subject}/{slug}.html` → `/games/{subject}/{slug}/index.html`.
  - When retiring legacy duplicates in Phase 0, set `is_published = false` on non-canonical duplicates without mutating or deleting historical `game_sessions` rows (canonical slug chosen by highest play count, breaking ties by fuller SDK/feature completeness).

---

## 4. Approaches Considered

| Approach | Summary | Tradeoffs | Decision |
|---|---|---|---|
| **1. 100% Web-Native (Phaser 3 + Three.js + Core v2)** | Standardize everything on Phaser 3 / Three.js / Core v2; freeze existing Godot projects in maintenance mode. | Fastest loads & single tech stack, but abandons existing Godot 4.4 investments (`math-survivors`, `thai-mario-vocab`) and visual editor/shader workflows for showcase titles. | Not chosen |
| **2. Hybrid Tiered (Web Engine Core 90% + Godot 4.4 Shared-WASM Flagships 10%)** | Upgrade all web games via Core v2 (`kampai-juice.js`, Audio v2), Phaser 3 + Genre Engines for 90% of catalog, AND standardize Godot 4.4 with a single shared `.wasm` runtime for 5–10 flagship titles. | Best balance: instant school-Wi-Fi performance & rapid batch upgrades across 150+ web games, while leveraging Godot 4.4 power for signature showcase games without 43.7 MB WASM bloat per game. Requires maintaining 2 clear engine tracks under one `KAMPAI` contract. | **Selected by User** |
| **3. Godot 4 Primary for Full Catalog** | Remake major games in Godot 4 via shared WASM shell; only patch SDK on remaining HTML games. | Too heavy for multi-game classroom sessions on low-end mobile/iOS; weaker integration with MediaPipe AR and `KampaiNet`; much slower AI authoring/verification turnaround. | Not chosen |

---

## 5. System Architecture & Standards Design

### 5.1 Layered Engine Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    Portal Wrapper (PlayGame.tsx + DB)                   │
│         Student Auth · XP/Levels · Leaderboard · BGM · Character        │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ postMessage Contract
┌───────────────────────────────▼─────────────────────────────────────────┐
│                        KAMPAI Shared Core v2                            │
│  kampai-sdk.js (Auth/Score/Audio v2/TTS+Ducking/Sprites/Controls)       │
│  kampai-juice.js (Trauma Shake/Hit-Stop/Easing/Particles/Popups/Flash)  │
│  kampai-versus.js + kampai-match.js + kampai-net.js (3 Modes + Lerp)    │
│  kampai-orient.js · kampai-ar.js · kampai-hands.js · kampai-3d.js       │
└──────────────┬──────────────────────────┬───────────────────────────────┘
               │                          │
   ┌───────────▼────────────┐   ┌─────────▼───────────────────────────┐
   │  Web Track (90% Games) │   │   Godot 4.4 Flagship Track (10%)    │
   │ 1. Phaser 3 Runtime    │   │ public/games/godot-runtime/         │
   │    (vendor/phaser.min) │   │   godot44.wasm (1 shared copy!)     │
   │ 2. Shared Genre Engines│   │   godot44.js + kampai-godot-loader  │
   │    (public/games/engine│   │ godot-projects/_shared/             │
   │     platformer, arena, │   │   kampai_bridge.gd v2               │
   │     racer, puzzle, etc)│   │   kampai_juice.gd                   │
   │ 3. Vanilla Canvas / 3D │   │   kampai_audio.gd                   │
   │    + Core v2 Retrofit  │   │ Per-game folder: index.html + .pck  │
   └────────────────────────┘   └─────────────────────────────────────┘
```

### 5.2 Shared Game Feel Module (`public/games/kampai-juice.js`)

Implements the engine-neutral `game-feel` principles for both **Canvas 2D / Phaser / Three.js** and **DOM-based** games, exposed as `window.KampaiJuice`:

- **Trauma Camera Shake (Smooth, Non-Jitter):**
  - `addTrauma(amount)` clamps `trauma` in `[0, 1]`; decays linearly (`decay = 1.25 / sec`).
  - Effective intensity = `trauma * trauma` sampled via incommensurate sine waves (`0.6*sin(t*11 + seed) + 0.4*sin(t*23 + seed*2)`), never per-frame `Math.random()`.
  - Outputs `{ offsetX, offsetY, roll }` via `sampleCamera(dt)` for Canvas/Camera2D transforms, OR applies transient CSS `transform` on a designated visual container (never on physics hitboxes).
- **Real-Time Hit-Stop (Race-Safe):**
  - `hitStop(durationSec, slowScale = 0.05)` increments a monotonic `_hitStopId`; uses real wall-clock `performance.now()` (never game-scaled timers) so overlapping hits never restore `timeScale` early and inputs still buffer through the freeze.
  - Exposes `getTimeScale()` for game loops (`const simDt = realDt * KampaiJuice.getTimeScale()`).
- **Easing & Squash-and-Stretch Helpers:**
  - Standard curves: `easeOutBack` (UI/entity pop), `easeOutCubic` (settle), `easeInCubic` (wind-up), `easeOutBounce`, `easeInOutSine`.
  - `popElement(el, { sx: 1.25, sy: 0.78, dur: 180 })` for DOM elements; `createSpringScale()` for Canvas sprites.
- **Pooled Particle Emitter & Floating Numbers:**
  - Pre-allocated particle ring buffer (default pool size `120`, zero per-hit GC churn) supporting burst shapes (`spark`, `star`, `ring`, `confetti`, `dust`).
  - `spawnFloatingText(x, y, text, { color, scale, driftX })` for `+100`, `COMBO ×5!`, `เยี่ยม!`, or concise correction cues.
- **Importance Tiers (`feedback(tier, opts)`):**
  - `'small'`: trauma `0.15`, 0 hit-stop, 3–4 particles, `tick`/`coin` SFX (UI tap, step, minor collect).
  - `'medium'`: trauma `0.40`, `0.045s` hit-stop, 8–12 particles, brief tint flash, `correct`/`hit` SFX (correct answer, jump land, enemy hit).
  - `'large'`: trauma `0.78`, `0.11s` hit-stop, 24–36 particles, flash + subtle zoom punch + floating text, `levelUp`/`bossWarn`/`victory` SFX (boss defeat, fever trigger, level clear).
- **WCAG / Photosensitivity Accessibility (Built-In & Persistent):**
  - Persists `kampai_reduce_shake` and `kampai_reduce_flash` in `localStorage`, auto-honors `window.matchMedia('(prefers-reduced-motion: reduce)')`.
  - Hard flash rate limiter: enforces `<= 3` large-area flashes in any rolling `1000ms` window (WCAG 2.3.1), degrading excess flashes to a gentle static border tint.

### 5.3 Audio Engine v2 (Additive Upgrade inside `public/games/kampai-sdk.js`)

Backward-compatible with all 124 games already calling `KAMPAI.sound.*`:

- **Expanded Procedural WebAudio SFX Palette (16+ cues):**
  - Preserve existing: `correct()`, `wrong()`, `timeUp()`, `gameOver()`.
  - Add: `play(name, opts)` + shorthand helpers `click()`, `hover()`, `jump()`, `land()`, `coin()`, `hit()`, `dash()`, `powerup()`, `streak(comboCount)`, `countdown(n)`, `levelUp()`, `bossWarn()`, `victory()`.
  - **Pitch/Timbre Micro-Variation:** Automatic `±6%` pitch jitter on repeated cues so footsteps/coins/answers never sound robotic; `streak(n)` climbs a pleasant pentatonic scale up to combo 10 then triggers a harmonic chime.
- **Adaptive BGM & TTS Ducking:**
  - Retain `defaultBgm(preset)` / `setBgmUrl(url)` MP3 priority.
  - Upgrade built-in synth presets (`cheerful`, `calm`, `warm`, `playful`, `bright`, `mellow` + new `arcade`, `adventure`, `boss`) with warmer bass + lead + gentle hi-hat/marimba pulse and tempo/intensity hook `setBgmIntensity(0..1)` (e.g., fever mode or final 15 seconds).
  - **Auto-Ducking:** When `speak()` or `speakBilingual()` plays TTS, smoothly duck BGM gain to `25%` over `120ms`, then restore over `300ms` after speech ends.
- **Volume & Accessibility Controls:**
  - Support `setSfxVolume(0..1)` and `setBgmVolume(0..1)` persisted to `localStorage` and exposed to both HTML games and Godot's `KAMPAI_BRIDGE_IN`.

### 5.4 Visual Polish & Art Direction Standard

Every upgraded or new game follows 5 concrete visual rules (documented in `GAME.md` and `kampai-game-dev`):
1. **Readable Elementary Palette & Contrast:** Bright, high-contrast focal objects against softer, layered backgrounds (sky/midground/foreground parallax or subtle atmospheric gradient); text contrast `>= 4.5:1` with subtle pill/scrim backing over busy canvases.
2. **Character Studio Integration:** Action/platformer/runner/top-down games opt in to `KAMPAI.loadCharacterSheets()` + `KAMPAI.pickCharacterFrame()` with clean bundled fallback sprites so students can bring their school character into games.
3. **Multi-Channel Clarity (Never Color/Sound Alone):** Every correct/wrong/hazard/powerup state displays distinct iconography/silhouette + animation + text/number cue + audio cue.
4. **Clean, Non-Cluttered HUD:** Top HUD reserved strictly for essential play metrics (Score, Timer/Lives, Streak/Fever, Current Prompt); bottom-right safe margin reserved for `#kampai-snd` (`z-index: 40`); bottom-left reserved for touch D-pad/joystick on coarse pointers.
5. **16:9 Covers & Safe Top:** Every game ships a `1280×720` cover passing `Check 9` and `Check 9b` (`>= 10%` top safe zone for Thai vowel/tone marks).

### 5.5 Pedagogy-Embedded Fun Mechanics ("สร้างความรู้ + สนุกจริง")

To prevent "quiz popups glued onto an unrelated game", **Tier A (Godot Flagships), Tier B (Top 10–30 Flagships), all Shared Genre Engines, and all newly created games** must satisfy a **4-Pillar Learning-Gameplay Contract** (any Tier C game migrated onto a Shared Genre Engine inherits these 4 pillars automatically; unique standalone Tier C games receive the Core v2 Polish Retrofit in Phase 6 without rewriting custom game loops from scratch):

1. **Intrinsic Learning Loop:** Answering or applying curriculum knowledge directly drives core game physics/progression (e.g., matching prime factors powers turret ammo, spelling builds bridge tiles, classifying nutrients cooks combo dishes, fractions slice/balance platforms) rather than pausing the game for an unrelated trivia screen.
2. **Constructive Mistake Feedback + Mastery Re-Queue:** Never display auto-counted hints that spoil thinking while solving. On a wrong attempt, immediately show a brief (`1.5–2.5s`), clear visual explanation of *why* the correct answer works, and re-insert the missed concept into the round's active queue (spaced retry) so students actually master it before the round ends.
3. **3-Act Micro-Pacing (60–180s Rounds):** Every standard round follows Warm-Up (first 20% easy confidence builders) → Flow & Escalation (combo fever + varied mechanics) → Climax/Boss or Final Rush (last 20%), keeping obstacle density and traversal speeds tuned for elementary students (`>= 5s` screen traversal where reading is required).
4. **Curriculum Metadata Traceability:** `config.js` / `data.js` and `game_docs` record target `gradeLevels` (e.g., `ป.1–ป.6`), subject, curriculum indicator codes (ตัวชี้วัด สพฐ. where applicable), and verified answer generation (no unsolvable math 24 sets, no zero denominators, authentic Thai/English wordlists).

### 5.6 Hybrid Engine Standards (Web Track vs Godot 4.4 Flagship Track)

#### Track A: Web-Native Engine Core (90% of Catalog)
- **Phaser 3 (`public/games/vendor/phaser.min.js`):** Official engine for new/overhauled 2D games needing physics, tilemaps, sprite animations, cameras, or complex entity interactions (Platformers, Top-Down Action, Shooters, Arcade Racers). Paired with a tiny `public/games/kampai-phaser.js` helper that binds `KAMPAI.input`, `KampaiJuice` trauma/hit-stop to `scene.cameras.main` + `scene.time.timeScale`, `KAMPAI.sound`, `KampaiVersus`, and `KampaiNet`.
- **Shared Genre Engines (`public/games/engine/`):** Expand and upgrade the existing engines so data-only curriculum games share one engine-grade codebase:
  - Existing to upgrade: `platformer-2d/`, `quiz/`, `matching/`, `classify-bucket-engine.js`, `connect-match-engine.js`, `vocab-quiz-engine.js`.
  - New genre engines to add: `top-down-arena/` (Phaser 3), `racer-runner/` (Phaser 3 + `KampaiNet`), `puzzle-board/` (grid/tile logic with undo + cascades), and `ar-motion/` (unifying `KampaiAR`/`KampaiHands` + `KampaiJuice` + `KampaiVersus`).
  - **3D Games:** Upgrade `public/games/kampai-3d.js` with trauma camera offset, pooled 3D burst particles, and hit-stop helpers for the 12 existing 3D games.
- **Vanilla Canvas / DOM Retrofit:** Games with unique custom mechanics that do not fit a shared genre engine retain their custom `game.js` and receive direct Core v2 integration (`kampai-sdk.js` Audio v2 + `kampai-juice.js` + `KampaiVersus` + Quality Contract v2).

#### Track B: Godot 4.4 Shared-WASM Flagship Track (10% of Catalog, 5–10 Signature Games)
- **Single Shared Runtime (`public/games/godot-runtime/`):**
  - Host **one** `godot44.wasm` + `godot44.js` (exact Godot 4.4.1 web export template) plus `kampai-godot-loader.js`.
  - Each Godot game folder (`public/games/{subject}/{slug}/`) stores **only** `index.html`, `style.css`, `config.js`, `data.js`, `game.js`, `cover.png`, and `godot/{slug}.pck` (`~300 KB–2 MB`).
  - `kampai-godot-loader.js` configures Godot's `Engine({ executable: '/games/godot-runtime/godot44', mainPack: './godot/{slug}.pck', ... })`, displays a themed loading bar with fallback error recovery if WebGL2 fails, and handles clean teardown/restart without reloading the iframe.
- **Shared Godot Addon Library (`godot-projects/_shared/`):**
  - `kampai_bridge.gd` v2: unified bidirectional bridge (`KAMPAI_BRIDGE_IN` / `KAMPAI_BRIDGE_OUT`) supporting 1P, 2P Co-op/Rival, `KampaiVersus` seeded hot-seat & online score sync (`onScoreReport`), pause on `visibilitychange`, audio volume/mute flags, and `reduceShake`/`reduceFlash`.
  - `kampai_juice.gd`: standardized Godot 4 `Camera2D` trauma shake, real-time hit-stop (`ignore_time_scale=true` + `_hit_stop_id`), squash-and-stretch tween helper, and importance-tier feedback presets matching `kampai-juice.js`.
  - `kampai_audio.gd`: standardized bus layout (`Master`, `SFX`, `BGM`), pitch-randomized playback, and bridge volume sync.
- **Godot 4.4.1 `.pck` Export & Live Browser Verification:**
  - Provide `scripts/export-godot-pck.mjs` which auto-detects `GODOT_BIN` (or standard local Godot 4.4.1 paths) to export `.pck`-only outputs into `public/games/{subject}/{slug}/godot/{slug}.pck`, with clear fallback instructions for manual export via the Godot 4.4.1 Editor using standardized `export_presets.cfg` when CLI is absent.
  - Default `pnpm verify:game:all` retains the fast `?kampai_test=1` DOM/bridge contract mode for CI speed and stability; add `pnpm verify:game:browser -- --godot-live <path>` (Chromium SwiftShader WebGL2) that boots shared `godot44.wasm` + `.pck`, asserts `window.KAMPAI_GODOT_READY === true`, verifies non-blank canvas rendering, and executes a live JS↔Godot bridge round-trip (mandatory before shipping any Godot flagship change).
- **Flagship Selection Criteria:** A game uses Godot 4.4 **only** when it genuinely benefits from Godot's scene editor, custom shaders, rich particle systems, or multi-entity physics (e.g., Roguelite Survivors, Mario-style Platformer, Tower Defense, Action RPG) — capped at 1–2 flagships per major subject (5–10 total).

### 5.7 Multiplayer & Netcode Standard

- **Mandatory 3 Modes (`KampaiVersus`):** Every playable game (non-teaching-media) supports:
  1. **Solo** (scores submitted once via `KAMPAI.submitScore`).
  2. **2P Local Hot-Seat** (or simultaneous 2P split-control/co-op where supported like `math-survivors`, plus turn-based seeded hot-seat via `KampaiVersus` for mobile/single-keyboard compatibility).
  3. **Online Realtime** (4-digit room code via `KampaiMatch`, delegated by `KampaiVersus`).
- **Deterministic Seeded Fairness:** Every competitive round derives questions, item spawns, and hazard sequences strictly from the `rng` function passed to `onPlay({ rng })` (never raw `Math.random()`).
- **Smooth Realtime Movement:** Action/racing/co-op online games load `/games/kampai-net.js` before `kampai-match.js` and read interpolated `match.opponents()` values per frame.

### 5.8 Standards, Skills, Templates & Automated Verification v2

| Asset | Upgrade Scope |
|---|---|
| `GAME.md` | Add **Engine Decision Tree v2** (Shared Genre Engine vs Phaser 3 vs Vanilla+Juice vs 3D vs Godot 4.4 Flagship), **Game Feel & Audio v2 Standard**, **Pedagogy-in-Mechanics Contract**, and **Godot Shared-WASM Standard**. |
| `.agents/skills/kampai-game-dev/SKILL.md` & `references/` | Route tasks cleanly to new focused references: `game-feel-audio.md`, `pedagogy-mechanics.md`, `phaser-engine.md`, `godot-flagship.md`; update `quality-contract.md` and `test-matrix.md`. Integrate principles from `game-feel`, `audio-design`, `level-design`, `game-ui-ux`, and `phaser-core` without duplicating bulky prose. |
| `.agents/skills/kampai-godot-dev/SKILL.md` (New) | Dedicated skill for Godot 4.4 flagship creation/updates: shared `_shared/*.gd` autoloads, export preset pointing to `.pck`-only output, shared `godot-runtime` integration, `verify:game:all` browser testing with headless WebGL fallback. |
| `public/GAME-PROMPT.md` | Sync external AI prompt to include `kampai-juice.js`, Audio v2 cues, `KampaiVersus`, and the 4-pillar learning-gameplay rules. |
| Templates & `scripts/create-game.mjs` | Upgrade `_template-folder/`, `_template-versus.html`, `_template-orient/`, `_template-ar*` to include `kampai-juice.js` + Audio v2 + Quality Contract v2 hooks; add `_template-phaser/` and `_template-godot/`; extend `create-game.mjs` with `--type phaser` and `--type godot-flagship`. |
| `scripts/verify-game.mjs` & `verify-game-browser.mjs` | Add named checks (warning in compat mode, fail in `--strict` for upgraded/new games): **Check 13 (`audio-v2`)** `KAMPAI.sound` + `mountToggles` usage; **Check 14 (`game-feel`)** `kampai-juice.js` or Godot `kampai_juice` / explicit feedback & shake-reduction toggle; **Check 15 (`shared-runtime-hygiene`)** fail if a Godot game bundles its own duplicate `.wasm` (>5 MB) instead of `/games/godot-runtime/`, or imports unpinned CDN game engines; **Browser Perf Gate** verify zero console/page errors, canvas/render liveness (exempting `?kampai_test=1` Godot bypass, covered instead by `--godot-live`), and no runaway timers after round end. |

---

## 6. Multi-Phase Rollout Plan (7 Shippable Phases — Strictly Acyclic Dependency Order)

Each phase produces working, verified, deployable software with its own implementation plan (`docs/superpowers/plans/`). Runtimes and engines ship **before** templates and strict verifier gates so every exit gate passes without circular dependencies or throwaway stubs:

| Phase | Name | Deliverables | Exit Gate |
|---|---|---|---|
| **Phase 0** | **Catalog Audit, Dedupe & Tier Classification** | Build `scripts/audit-games-catalog.mjs` outputting JSON + Markdown matrix of all 170 entries (SDK, Versus, Sound, Cover, Engine, Play Count, Tier A/B/C/Media/Archive). Safely unpublish (`is_published = false`) confirmed legacy duplicates (`waipot`/`wipod`, `attack-noun` dupes, `ppp`/`ตกปลามาตรา ตัวสะกด2`) while preserving historical `game_sessions`, and tag pure `*-hub`/`*-chart` media via migration. | Complete 170-entry tier manifest committed; duplicate items unpublished safely in DB & verified. |
| **Phase 1** | **Kampai Core v2 & Godot Shared-WASM Foundation** | Implement `public/games/kampai-juice.js`, upgrade `public/games/kampai-sdk.js` (Audio v2 + ducking + volume API, `<= 25 KB` gzipped combined), create `public/games/godot-runtime/` (single shared `godot44.wasm` + `godot44.js` + `kampai-godot-loader.js`), `godot-projects/_shared/` (`kampai_bridge.gd` v2, `kampai_juice.gd`, `kampai_audio.gd`), and `scripts/export-godot-pck.mjs`; migrate `math-survivors` & `thai-mario-vocab` to shared WASM. | Core v2 unit + browser tests pass; 43.7 MB duplicate `.wasm` removed; both existing Godot games pass `verify:game:all` + live WASM boot verification. |
| **Phase 2** | **Phaser 3 Runtime & Shared Genre Engines v2** | Vendor pinned `public/games/vendor/phaser.min.js` + `kampai-phaser.js`; upgrade existing engines (`platformer-2d`, `quiz`, `matching`, `classify-bucket`, `connect-match`, `vocab-quiz`, `kampai-3d.js`); build new Phaser/Web genre engines (`top-down-arena`, `racer-runner`, `puzzle-board`, `ar-motion`) with Core v2 + `KampaiVersus` + `KampaiNet` + 4-Pillar mastery re-queue. | Every genre engine has a verified showcase/smoke fixture passing `verify:game:all` at 3 viewports + 2 rounds. |
| **Phase 3** | **Standards, Skills, Templates & Verifier v2** | Upgrade `GAME.md`, `.agents/skills/kampai-game-dev/` (+4 new references), create `.agents/skills/kampai-godot-dev/`, sync `public/GAME-PROMPT.md`, upgrade templates (`_template-folder`, `_template-versus.html`, `_template-orient`, `_template-ar*`) + add `_template-phaser/` & `_template-godot/`, extend `scripts/create-game.mjs` (`--type phaser|godot-flagship`), add Checks 13–15 to `verify-game.mjs` and Browser Perf Gate + `--godot-live` to `verify-game-browser.mjs`. | `pnpm test:game-tooling` passes; all scaffolds (`standard`, `versus`, `orient`, `ar-*`, `phaser`, `godot-flagship`) pass `verify:game:all --strict` against real runtimes from Phases 1–2. |
| **Phase 4** | **Tier B Wave 1 — Top 10 Flagship Web Games** | Deep 4-Pillar visual, audio, game-feel, pedagogy-mechanic & multiplayer overhaul of the 10 most-played games (`multiply-race`, `math-runner`, `math-24`, `math-jumper`, `pizza-master-chef`, `tank-commander`, `energy-rocket`, `waste-sort`, `vocab-race`, `spelling`), preserving `game_slug` and adding `vercel.json` redirects for any single-file → folder promotions. | All 10 games pass `verify:game:all --strict`, cover checks, `vercel.json` redirect smoke check, and live DB `game_docs` version bumps. |
| **Phase 5** | **Tier A — Godot 4.4 Flagship Expansion (5–8 Signature Games)** | Polish `math-survivors` & `thai-mario-vocab` to full v2 standard (`kampai_bridge.gd` v2 + `kampai_juice.gd` + `kampai_audio.gd`), plus build/promote 3–6 cross-subject Godot 4.4 flagships (target: 1 each for English, Science, Tech, Social/General) using the shared `.wasm` runtime and `kampai-godot-dev` skill. | All Tier A flagships load from shared `godot-runtime`, `.pck <= 2 MB` target, 3-mode playable, pass `verify:game:all` + `--godot-live`. |
| **Phase 6** | **Tier C — Full Catalog Subject-by-Subject Upgrade (~120+ Games)** | Execute in 4 manageable waves: **6A** Math & Tech → **6B** Thai & English → **6C** Science & Social → **6D** Arts, Career, Health, AR & 3D. Eliminate all remaining `NO-SDK` (13), `NO-SND` (46), and `SOLO-ONLY` (79) gaps. Games matching a Genre Engine migrate onto Engines v2 (inheriting full 4-Pillar mechanics); unique standalone games receive **Core v2 Polish Retrofit** (SDK + Audio v2 + `kampai-juice.js` + `KampaiVersus` + HUD/visual polish + 16:9 cover + `game_docs`). | 100% of active published repo games pass `verify:game:all` (0 failures), 100% have 3 modes, Audio v2, Juice/accessibility, and up-to-date `game_docs`. |

---

## 7. Decisions Made vs. Left to the Builder

### Fixed Decisions (Locked by This Spec)
- **Hybrid Tiered Architecture (Approach 2):** Web-Native Core (Phaser 3 + Three.js + Shared Genre Engines + Core v2) for ~90% of catalog; Godot 4.4 Shared-WASM strictly for 5–10 Flagship games.
- **Self-Hosted Runtimes Only:** Vendored Phaser 3 and single shared Godot 4.4 `.wasm` live under `public/games/` — no unpinned external engine CDNs.
- **Backward-Compatible `KAMPAI` Contract:** All Core v2 Audio and Juice features are additive; legacy games continue functioning during phased rollout.
- **Strict Accessibility & WCAG Flash Limits:** `reduceShake`, `reduceFlash`, `<= 3` large flashes/sec cap, `prefers-reduced-motion`, and `>= 44px` touch targets are non-negotiable across both Web and Godot tracks.
- **Migration & `game_docs` Discipline:** Never edit applied migrations; every batch/game release ships a new numbered SQL migration bumping `game_docs.version` and `updated_at = now()`.

### Engineering Calls Made After Builder Check (For Owner Review)
- **Acyclic Phase Reordering:** Moved **Core v2 + Shared Godot WASM (Phase 1)** and **Phaser 3 + Genre Engines (Phase 2)** ahead of **Standards/Skills/Templates/Verifier v2 (Phase 3)** so templates and strict verifier gates test real runtimes with zero circular dependencies.
- **Zero-Build Budget Adjustment:** Set the `kampai-sdk.js` + `kampai-juice.js` budget to `<= 25 KB` gzipped (`<= 100 KB` uncompressed source) so `public/games/kampai-*.js` stays bundler-free and human-readable.
- **Two-Tier Godot Verification:** Retained fast `?kampai_test=1` DOM/bridge verification in default CI `verify:game:all`, paired with explicit `--godot-live` Chromium SwiftShader WebGL2 boot checks before shipping Godot flagships.
- **Slug Preservation & `vercel.json` Redirects:** Locked `game_slug` preservation + `vercel.json` redirects when single-file games promote to 5-file folders, and explicitly excluded teacher-uploaded Supabase Storage Blob games.

### Left to the Builder (Decided During Planning/Implementation)
- Exact internal implementation details of WebAudio synth oscillators/envelopes and Phaser scene helper class structure, provided public signatures in Phase 2/3 plans match this spec.
- Exact Phaser 3 minor patch version (`3.88.x` or latest stable 3.x UMD minified build) chosen during Phase 3 vendoring.
- Specific game-by-game assignment between Genre Engine migration vs Custom Vanilla+Juice retrofit within Phase 6 waves (informed by Phase 0's automated audit output and real play-count data).
- Specific curriculum theme choices for the 3–6 new Godot 4.4 subject flagships in Phase 5 (confirmed with the teacher before Phase 5 implementation starts).
