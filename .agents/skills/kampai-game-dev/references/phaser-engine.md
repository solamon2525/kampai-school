# Phaser 3 Engine (Self-Hosted)

Use Phaser 3 for custom 2D action, physics, tilemap, or multi-lane arcade games that outgrow plain DOM/Canvas.

## Self-hosted vendor policy (zero CDN)

- **Always load** `/games/vendor/phaser.min.js` (pinned Phaser **`3.88.2`**, MIT — see `public/games/vendor/VERSION.json`).
- **Never** load Phaser from jsDelivr, unpkg, or cdnjs (`shared-runtime-hygiene` rejects external game-engine CDNs).
- Scaffold new Phaser games with:
  `pnpm create:game -- --subject <subject> --slug <slug> --type phaser`

## Reference engine shells

Inspect these working shells before writing custom boilerplate:

- `public/games/engine/top-down-arena/` (`index.html`, `config.js`, `data.js`, `game.js`, `style.css`) — WASD/joystick arena, projectile/collectible answers, Fever, `KampaiVersus`.
- `public/games/engine/racer-runner/` — 3-lane answer gates, speed boost, ghost rival strip via `KampaiNet`/`KampaiMatch`.

Load order in `index.html`:

```html
<script src="/games/vendor/phaser.min.js"></script>
<script src="/games/kampai-sdk.js"></script>
<script src="/games/kampai-juice.js"></script>
<script src="/games/kampai-phaser.js"></script>
<script src="/games/kampai-net.js"></script>
<script src="/games/kampai-match.js"></script>
<script src="/games/kampai-versus.js"></script>
<script src="/games/engine/mastery-loop.js"></script>
```

## `window.KampaiPhaser` v2.0.0 API (`public/games/kampai-phaser.js`)

- **`isHeadlessStub()`**: returns `true` when `window.Phaser` is absent, inside jsdom, or neither WebGL nor 2D canvas exists. Render a DOM fallback board (`#headlessBoard`) when `true` so static/jsdom smoke tests pass cleanly.
- **`createConfig(opts)`**: defaults to `1280x720`, `Scale.FIT` + `Scale.CENTER_BOTH`, `fps: { limit: 60, smoothStep: true }`, `physics: { default: 'arcade', arcade: { fps: 60, fixedStep: true, gravity: { y: 0 } } }`, choosing `AUTO` when WebGL exists or `CANVAS` fallback otherwise.
- **`attachJuice(scene)`** -> `{ update(dtMs), feedback(tier, opts), bindCamera(nextX, nextY, nextRot), cleanup() }`:
  - Call `juice.update(delta)` every frame inside `Scene.update(time, delta)` (internally clamps `dtSec <= 0.05`).
  - **Inverted Arcade `world.timeScale` pitfall:** Phaser Arcade multiplies `_frameTimeMS * world.timeScale`, so `attachJuice` converts `ts < 1` to `1 / Math.max(0.05, ts)` (pausing physics when `ts <= 0.01`) and rescales `world._elapsed` (clamped when slowing, reset to `0` on unpause) so fixed-step ticks neither burst nor stall after hit-stop.
  - Leave `bindCamera` unpinned while `cameras.main.startFollow(...)` runs; call `bindCamera()` with no args after programmatic camera jumps.
  - Auto-pauses scene/physics on `document.hidden` (`visibilitychange`) and resumes on return.
- **`readInput(scene, cursors)`**: merges `KAMPAI.input` (mobile D-pad/buttons) with Phaser `cursors` (`left`, `right`, `up`, `down`, `space`/`a`, `shift`/`b`).

## Scene cleanup & loop hygiene

- `attachJuice` subscribes `scene.events.once('shutdown', cleanup)` and `scene.events.once('destroy', cleanup)`. Still call `juice.cleanup()` explicitly in custom teardown before restarting in-place.
- Clear timers, Phaser tweens, particle emitters, and keyboard listeners on `shutdown` — never call `location.reload()`.
- Reserve bottom-right (`>= 66px`) for `#kampai-snd` and bottom-left for D-pad/joystick controls.
- Verify with `pnpm verify:game:all -- <path>` (`Browser Perf Gate` checks canvas liveness and zero lingering timers).
