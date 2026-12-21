---
name: kampai-game-dev
description: Use when creating, porting, or changing Kampai games, Core v2 juice/audio, Phaser/Godot tracks, scoring, or game release checks.
---

# Kampai Game Dev

Use `GAME.md` as the source of truth for SDK v2, scoring, three modes, Core v2 juice/audio, `game_docs`, and release gates. Read only the references needed for the current change.

## Read by task

| Change | Read |
|---|---|
| Text/content or focused fix | Target files and affected `GAME.md` contract; no scaffold ceremony |
| Scoring, restart, or SDK | `GAME.md` SDK/scoring sections, [quality contract](references/quality-contract.md), wrapper ownership |
| New game or substantial gameplay | `GAME.md` Engine Decision Tree v2, [standard games](references/standard-games.md), [pedagogy](references/pedagogy-mechanics.md), [quality contract](references/quality-contract.md) |
| Juice, SFX, BGM, TTS, flash cap | [game feel & audio v2](references/game-feel-audio.md) |
| Learning loop / 3-act pacing | [pedagogy in mechanics](references/pedagogy-mechanics.md) |
| Phaser 3 (self-hosted) | [Phaser engine](references/phaser-engine.md) |
| Godot 4.4 flagship (`.pck`) | [Godot flagship](references/godot-flagship.md) and [kampai-godot-dev](../kampai-godot-dev/SKILL.md) |
| Local/online behavior | [versus & online](references/versus-online.md) and `GAME.md` framework sections |
| Orientation | [orientation](references/orientation.md) and affected `ORIENT-GAME.md` sections |
| Camera/body/hands | [AR games](references/ar-games.md) and affected `AR-GAME.md` sections |

For a new game, state the player goal, grade levels, round boundaries, scoring, inputs, engine track, and acceptance checks. Ask only about missing decisions that materially change the result; approved designs need no re-approval.

## Implement within the contract

- Retain solo, local hot-seat, and online via `KampaiVersus` as required by `GAME.md`.
- Load `/games/kampai-sdk.js` (Audio v2) and `/games/kampai-juice.js` (`KampaiJuice` v2.0.0) on new/upgraded web games. Reserve bottom-right clearance (`>= 66px`) for `#kampai-snd`.
- Call `KAMPAI.beginRound()` at every playable round start. Solo calls `KAMPAI.submitScore()` once at a real end; practice never submits; framework owns competitive completion.
- Apply the 4-Pillar Learning-Gameplay rubric and `KampaiEngines.createMasteryLoop` where learning items are scheduled.
- Zero CDN game engines: host Phaser 3.88.2 at `/games/vendor/phaser.min.js` and Godot 4.4.1 WASM solely at `/games/godot-runtime/godot44.{wasm,js}`.
- Scaffold new games with `pnpm create:game -- --subject <subject> --slug <slug> --type standard|versus|orient|ar-zone|ar-hands|phaser|godot-flagship`; never overwrite an existing path.
- Register game changes and versioned `game_docs` in a new migration per `GAME.md`. Never edit an applied migration. Documentation-only updates skip migrations and version bumps.

## Verify once per final change

Run the narrowest check while iterating. Before shipping a changed game, run `pnpm verify:game:all -- <game-path>` once (runs strict static checks including `audio-v2`, `game-feel`, `shared-runtime-hygiene`, plus Playwright `Browser Perf Gate`). Never hardcode total check counts; cite named checks.

Use [test matrix](references/test-matrix.md) for extra risk rows: Godot games also require `--godot-live` (`pnpm verify:godot:live`); camera changes need real-device and tap-fallback evidence; shared SDK/template edits require `pnpm test:game-tooling` and affected consumers. Build only when React/wrapper/build code changes.

For docs-only updates, run `node tests/skills-metadata.test.mjs`, `node tests/docs-contracts-sync.test.mjs`, and `pnpm test:game-tooling` if contracts are asserted.

## Ship

Follow root `AGENTS.md` for fallbacks, docs, and scoped commits. Stop publishing if any required gate fails or is unavailable; report the exact named gate, migration/`game_docs`, commit, and deploy state separately.

## Optional specialist routing

Load specialist skills (Playwright player journey, React TSX, security diff review, cover art) only when their workflow applies. Missing optional skills do not replace required evidence.
