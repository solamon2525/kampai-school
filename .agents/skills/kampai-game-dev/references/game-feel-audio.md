# Game Feel & Audio v2

Load `/games/kampai-juice.js` (`window.KampaiJuice` v2.0.0) alongside `/games/kampai-sdk.js` (Audio v2) in every new or upgraded web game.

## `KampaiJuice` tiers (`feedback(tier, opts)`)

| Tier | `trauma` | `hitStop` (s) | `particles` (`shape`) | `flash` | `scale` (`popSx × popSy`) | Use case |
|---|---:|---:|---|---|---|---|
| `small` | `0.15` | `0` | `4` (`spark`) | `false` | `1.0` (`1.08 × 0.94`) | Button tap, coin/minor pickup |
| `medium` | `0.40` | `0.045` | `10` (`star`) | `true` | `1.15` (`1.20 × 0.85`) | Correct answer, landing, hit |
| `large` | `0.78` | `0.11` | `28` (`confetti`) | `true` | `1.40` (`1.32 × 0.75`) | Boss win, Fever, stage clear |

`opts`: `{ x, y, color, flashColor, shape, pool, targetEl, text, parent, sfx }`.

## `KampaiJuice` API & hit-stop pitfall

- Camera shake: `addTrauma(amount)`, `sampleCamera(dtSec, opts)` -> `{ offsetX, offsetY, roll, trauma }` (squared trauma summed-sine; defaults: `decay: 1.25`, `maxOffsetX: 12`, `maxOffsetY: 9`, `maxRoll: 0.08`). DOM fallback: `shakeElement(el, traumaAmount)`.
- Real-time hit-stop: `hitStop(durationSec, slowScale)` (default `0.06s`, `0.05` scale; capped `<= 1.0s`), `getTimeScale(explicitNow)`. Uses wall-clock `performance.now()` plus active **`_hitStops`** window array, returning the lowest unexpired `scale` so overlapping hits never unfreeze early. Multiply simulation step by it (`simDt = realDt * KampaiJuice.getTimeScale()`), never wall timers.
- Motion/FX: `ease` (`outBack`, `outCubic`, `inCubic`, `outBounce`, `inOutSine`), `popElement(el, opts)`, `createSpringScale(opts)`, `createParticlePool(capacity)` (default `120`; shapes: `spark`, `star`, `ring`, `confetti`, `dust`), `spawnFloatingText(x, y, text, opts)`, `reset()`.
- Accessibility: `settings.get()` / `settings.set({ reduceShake, reduceFlash })` persist to `localStorage` keys `kampai_reduce_shake` and `kampai_reduce_flash`. Both also honor `prefers-reduced-motion: reduce`.

## WCAG 2.3.1 flash cap

- `flash({ color, durationMs })` tracks timestamps in a rolling `1000ms` window and enforces **`<= 3 flashes/sec`**.
- The 4th request inside `1000ms` (or when `reduceFlash` / reduced motion is active) degrades to a static inset border tint (`inset 0 0 0 5px`) and returns `false`.

## `KAMPAI.sound` v2 (`public/games/kampai-sdk.js`)

- **17 SFX cues (`SFX_RECIPES`):** `correct`, `wrong`, `timeUp`, `gameOver`, `click`, `hover`, `jump`, `land`, `coin`, `hit`, `dash`, `powerup`, `streak`, `countdown`, `levelUp`, `bossWarn`, `victory`.
- Call directly (e.g. `KAMPAI.sound.correct()`) or via `play(name, { pitch, jitter, volume })` with default `jitter = 0.06` (±6% pitch randomization).
- Dynamic helpers: `streak(n)` steps pentatonic scale 1–10 (adds harmonic chime at `>= 5`); `countdown(n)` plays 3/2/1 ticks and GO chord for `<= 0`.
- **10 `BGM_PRESETS`:** `none`, `cheerful`, `calm`, `warm`, `playful`, `bright`, `mellow`, `arcade`, `adventure`, `boss`.
- Adaptive BGM: `defaultBgm(preset)` (fallback if admin didn't configure one), `setBgm(preset)`, `setBgmUrl(url)` (MP3 loops before synth), `bgmStart()`, `bgmStop()`, `setBgmIntensity(0..1)` (speeds BPM up to +25%, opens lowpass filter, adds harmony/percussion).
- Volume & persistence: `getSfxVolume()` / `setSfxVolume(0..1)` (`mr_sfx_vol`, default `1.0`), `getBgmVolume()` / `setBgmVolume(0..1)` (`mr_bgm_vol`, default `0.8`).
- TTS auto-ducking: `speak(text, lang, interrupt)`, `speakBilingual(enText, thText, opts)`, `stopSpeak()`, `getVoiceMode()` / `setVoiceMode('en'|'th'|'both')`, `isDucked()`. While speaking, BGM ducks to **`0.25x`** over `120ms` and restores over `300ms`.
- Controls clearance: `mountToggles({ ttsOptIn })` mounts `#kampai-snd` fixed bottom-right (`z-index: 40`, `44×44px` buttons, `bottom: max(10px, env(safe-area-inset-bottom))`). Reserve **`>= 66px`** bottom clearance so game HUD/actions never overlap `#kampai-snd`.
