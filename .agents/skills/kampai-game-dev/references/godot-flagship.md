# Godot 4.4 Flagship Criteria

Reserve Godot 4.4.1 for **5–10 flagship showcase games** — never use it for routine quizzes, matching boards, or lightweight mini-games.

## Engine selection criteria

| Track | When to choose | Runtime & payload |
|---|---|---|
| **Web Core v2 / Genre Engines** | Quiz, matching, classify, vocab, simple 2D board | `kampai-sdk.js` + `kampai-juice.js` + `engine/*` (tiny, instant boot) |
| **Phaser 3 (Self-Hosted)** | Custom 2D action, tilemaps, lane runners, Arcade physics | `/games/vendor/phaser.min.js` (`3.88.2`, ~317 KB gzip) |
| **Three.js (`kampai-3d.js`)** | 3D sandbox, voxel, spatial geometry | `public/games/kampai-3d.js` |
| **Godot 4.4 Flagship** | Rich custom shaders, deep GDScript physics/combat, multi-boss roguelites, bespoke animation trees | Shared `/games/godot-runtime/godot44.{wasm,js}` + per-game `.pck` (`<= 2 MB` target, `<= 5 MB` hard cap) |

## Non-negotiable shared-runtime rules

- **One shared WASM runtime:** All Godot games reuse `/games/godot-runtime/godot44.{wasm,js}` (+ audio worklets) via `public/games/godot-runtime/kampai-godot-loader.js`.
- **Never duplicate `.wasm` per game.** `shared-runtime-hygiene` fails any per-game `.wasm` copy (`> 5 MB`).
- **Flagship examples in repo:** `godot-projects/thai-mario-vocab/` and `godot-projects/math-survivors/`.
- **CI vs Live verification:** Automated `?kampai_test=1` runs skip WASM download for speed; every Godot release also requires real SwiftShader WebGL2 verification via `--godot-live` (`pnpm verify:godot:live`).

## Next steps

Follow [kampai-godot-dev](../../kampai-godot-dev/SKILL.md) for `godot-projects/_shared/*.gd` autoloads, `.pck`-only exports via `scripts/export-godot-pck.mjs`, `KampaiGodot.boot`, Pause/Settings modal wiring, and `--godot-live` checks.
