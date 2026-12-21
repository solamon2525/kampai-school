# Risk-based Test Matrix

Cite named verifier checks (never hardcoded total counts).

| Risk | Required verification |
|---|---|
| New or modified game artifacts | Static contract (`audio-v2`, `game-feel`, `shared-runtime-hygiene`), migration/`game_docs`, jsdom render, three viewports, console/page errors, overflow, two rounds, direct-open fallback |
| Core v2 juice / audio / flash | `KampaiJuice` tier & `reduceShake`/`reduceFlash` toggles, `prefers-reduced-motion: reduce`, WCAG 2.3.1 `<= 3` flashes/s degradation, `#kampai-snd` bottom clearance (`>= 66px`), TTS ducking restores BGM |
| Timed / animation / Phaser | `Browser Perf Gate` (zero lingering timers after round end, canvas liveness, zero console/page errors), visibility pause, cleanup on scene `shutdown`/`destroy`, restart, extreme frame gap (`dt` clamp), hit-stop time-scale recovery |
| Phaser headless / JSDOM | `KampaiPhaser.isHeadlessStub()` fallback renders DOM board cleanly without crashing in jsdom |
| Godot 4.4 flagship (`.pck`) | `shared-runtime-hygiene` (no duplicate `.wasm`, `.pck <= 5 MB`), `Browser Perf Gate` in `?kampai_test=1`, plus real WASM/WebGL2 SwiftShader boot via `pnpm verify:godot:live` / `verify:game:browser -- --godot-live` (`window.KAMPAI_GODOT_READY === true`, non-blank canvas) |
| Versus / online | Seed determinism, solo twice, local P1/P2 isolation, online unavailable/disconnect |
| Orientation | Portrait/landscape, rotate during play, state preservation, overlay pause |
| AR / camera | Mock stream in CI, denial/unavailable, cleanup/restart, tap fallback, manual real device |
| React / wrapper | Build, focused component tests, React best-practices review when multiple TSX files change |
| New dependency / network boundary | Security diff review, zero external game-engine CDN, failure/offline behavior |

Documentation-only changes run `node tests/skills-metadata.test.mjs`, `node tests/docs-contracts-sync.test.mjs`, and `pnpm test:game-tooling` when contracts are asserted. For game artifacts, run `pnpm verify:game:all -- <path>` once at release (includes strict static + browser verifier); add `--godot-live` for Godot flagships.
