# Game Quality Contract

Apply every required item unless the game type makes it impossible; document any exception. Cite named verifier checks (never hardcoded check counts).

## Lifecycle and correctness

- A round has one explicit start and one terminal end.
- `KAMPAI.beginRound()` runs when play becomes possible, including restart.
- Solo completion calls `KAMPAI.submitScore()` exactly once. Practice calls it zero times.
- Restart calls cleanup and starts in the same document; it does not reload the iframe.
- Cleanup cancels timers, animation frames, listeners, audio, subscriptions, Phaser scene events, and camera/hand instances.
- Pause on `visibilitychange` when continuing unseen would disadvantage the player.
- Competitive randomness comes from the framework-provided RNG.
- The game-over view contains the score, clear next action, and `#kampai-result` when SDK results are expected.

## Core v2 game feel, audio, and WCAG 2.3.1

- **`game-feel`:** Load `/games/kampai-juice.js` (`KampaiJuice` v2.0.0) on web games or `godot-projects/_shared/kampai_juice.gd` on Godot flagships. Use importance tiers (`small`/`medium`/`large`) consistently; honor `prefers-reduced-motion: reduce`, `reduceShake` (`kampai_reduce_shake`), and `reduceFlash` (`kampai_reduce_flash`).
- **Flash safety (WCAG 2.3.1):** Cap large-area flashes at `<= 3 flashes` per rolling `1000ms` window; degrade excess flashes (or when `reduceFlash` is enabled) to a static border tint.
- **`audio-v2`:** Load `/games/kampai-sdk.js` Audio v2 (`KAMPAI.sound`), call `defaultBgm(preset)` + `mountToggles()`, and keep HUD/controls clear of bottom-right `#kampai-snd` (`z-index: 40`, `>= 66px` bottom clearance). Use `speak()`/`speakBilingual()` for TTS with automatic `0.25x` BGM ducking.
- Keep `dt` clamped (`<= 0.05s`) and apply real-time `KampaiJuice.getTimeScale()` during hit-stops.

## Interaction and accessibility

- Support `360x800`, `768x1024`, and `1280x720` without horizontal overflow or clipped primary actions.
- Interactive controls are at least `44x44` CSS pixels with visible keyboard focus order.
- Core play has pointer/touch fallback; AR always has tap fallback.
- Color and sound are never the only signals for success, failure, or state.
- Status and result changes use appropriate text or `aria-live` regions; Thai text meets `>= 4.5:1` contrast.
- Elementary-first reading pacing provides `>= 5s` traversal where text comprehension is required, with no answer spoilers while thinking.

## Shared runtime hygiene and resilience

- **`shared-runtime-hygiene`:** Load zero third-party game engines from external CDNs. Self-host Phaser `3.88.2` at `/games/vendor/phaser.min.js` and share a single Godot `4.4.1` runtime at `/games/godot-runtime/godot44.{wasm,js}`. Never commit duplicate `.wasm` (`> 5 MB`) per game; keep Godot `.pck` payloads `<= 2 MB` target (`<= 5 MB` hard cap).
- Show a recoverable error/fallback for SDK, WebGL2, asset, network, and camera failures.
- Avoid unbounded DOM creation, listeners, intervals, and per-frame allocations (prefer `createParticlePool`).
- Direct-open mode may be non-persistent but must render and remain playable without crashing.

## Integration and documentation

- Use the KAMPAI SDK as the portal boundary.
- New or modified seeded games update `educational_hub_items` and upsert `game_docs` atomically, bumping `game_docs.version` (`updated_at = now()`).
- Cover is `1280x720` (16:9) and keeps Thai titles inside the safe area.
- Provide stable `data-kampai-action` hooks for automated start, answer/control, `finish-test` (only with `?kampai_test=1`), practice, and restart flows.
