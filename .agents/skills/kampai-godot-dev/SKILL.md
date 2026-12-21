---
name: kampai-godot-dev
description: Use when building, updating, exporting, or verifying Kampai Godot 4.4.1 flagship games using the shared WASM runtime and .pck packs.
---

# Kampai Godot Dev

Godot 4.4.1 is reserved for **5–10 flagship showcase games** needing rich 2D/physics/shader depth. See [godot-flagship criteria](../kampai-game-dev/references/godot-flagship.md) and [quality contract](../kampai-game-dev/references/quality-contract.md).

## Shared runtime architecture (never duplicate `.wasm`)

- Single hosted runtime: `/games/godot-runtime/godot44.{wasm,js}` (+ audio worklets).
- Loader: `/games/godot-runtime/kampai-godot-loader.js` (`window.KampaiGodot`).
- Per-game payload lives in `public/games/<subject>/<slug>/godot/<slug>.pck` (**target `<= 2 MB`**, hard cap **`<= 5 MB`**). Never commit per-game `.wasm` copies (`shared-runtime-hygiene` fails `> 5 MB`).
- Scaffold with `pnpm create:game -- --subject <subject> --slug <slug> --type godot-flagship`.

## Shared GDScript addons (`godot-projects/_shared/`)

Wire these autoloads under `/root` in every flagship project:

- **`kampai_bridge.gd`** (`KampaiBridge`): sets `window.KAMPAI_GODOT_READY = true`, polls `window.KAMPAI_BRIDGE_IN` (`sfxOn`, `bgmOn`, `sfxVol`, `bgmVol`, `reduceShake`, `reduceFlash`, `paused`, `seed`, `mode`, `opponents`/`versusOpponents`), syncs `/root/KampaiAudio` and `/root/KampaiJuice`, emits `onHud`/`onScoreReport`/`onToast`/`onRoundEnd` on `window.KAMPAI_BRIDGE_OUT`.
- **`kampai_juice.gd`** (`KampaiJuice`): exact `TIERS` parity with `kampai-juice.js` (`small`/`medium`/`large`), `reduce_shake`/`reduce_flash`, `pop()` (`TRANS_BACK`/`EASE_OUT`), WCAG 2.3.1 `<= 3` flashes per `1000ms`. `hit_stop(duration, slow)` increments monotonic **`_hit_stop_id`** and awaits `tree.create_timer(safe_dur, true, false, true)` (`ignore_time_scale = true`) — restoring `Engine.time_scale = 1.0` only if `my_id == _hit_stop_id` so overlapping hits never unfreeze early.
- **`kampai_audio.gd`** (`KampaiAudio`): syncs `Master`/`SFX`/`BGM` (or legacy `Music`) buses with squared perceptual gain, `play_varied()` pitch jitter + throttling, and `set_music_duck()` on `MusicDuck`.

## Web shell integration (`KampaiGodot`)

```js
const bridge = KampaiGodot.createBridgeState({ seed: 1337, mode: 'normal' });
KampaiGodot.boot({
  canvas: document.getElementById('godot-canvas'),
  mainPack: './godot/<slug>.pck',
  loadingEl: document.getElementById('godot-loading'),
  progressEl: document.getElementById('godot-progress'),
  onReady: (engine) => { /* enable HUD/start when ready */ },
  onError: (err) => { /* recovery UI auto-shown for WebGL2/load failures */ },
});
```

- `?kampai_test=1` skips WASM boot in CI unless `?godot_live=1` (or `force: true`) is passed.
- WebGL2 unavailability automatically triggers `showRecoveryUI()` with retry/reload actions.
- Pause/Settings modal exposes audio and accessibility controls synced to `window.KAMPAI_BRIDGE_IN`, `KAMPAI.sound`, and `KampaiJuice.settings`: `vol-bgm` (`0–100` → `bgmVol` `0–1`), `vol-sfx` (`0–100` → `sfxVol` `0–1`), `reduceShake`, and `reduceFlash`.
- Keep bottom-right clear (`>= 66px`) for `#kampai-snd`.

## Export `.pck` only

```powershell
node scripts/export-godot-pck.mjs --project godot-projects/<slug> --out public/games/<subject>/<slug>/godot/<slug>.pck --preset Web
```

- Use `--check-only` to verify `GODOT_BIN` / PATH detection.
- If Godot 4.4.1 CLI is absent, the script prints exact manual Editor steps (`Project -> Export... -> Web -> Export PCK/ZIP...`).

## Verify before shipping

1. Run `pnpm verify:game:all -- public/games/<subject>/<slug>` (checks `audio-v2`, `game-feel`, `shared-runtime-hygiene`, and `Browser Perf Gate`).
2. Run live WASM/WebGL2 SwiftShader verification:
   - `pnpm verify:godot:live -- public/games/<subject>/<slug>`
   - or `pnpm verify:game:browser -- public/games/<subject>/<slug> --godot-live`
   Confirm `window.KAMPAI_GODOT_READY === true`, non-blank canvas, and zero console/page errors.
3. Update `game_docs` + bump version in a new migration before publishing.
