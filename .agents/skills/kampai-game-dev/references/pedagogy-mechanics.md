# Pedagogy in Mechanics (4-Pillar Standard)

Every new game, shared genre engine, and Tier A/B flagship must embed learning inside gameplay instead of bolting popup quizzes onto unrelated action loops.

## 4-Pillar Learning-Gameplay rubric

1. **Intrinsic Integration** — Knowledge drives physics, movement, scoring, or progression directly. Wrong answers have meaningful, recoverable in-world consequences; right answers unlock energy, gates, speed, or combos.
2. **Scaffolded 3-Act Pacing** — Schedule items via `createMasteryLoop`: Act 1 Warm-Up (~20%, `difficulty: 1`) builds confidence, Act 2 Flow & Escalation (`difficulty: 2`) introduces combos/fever (`feverThreshold: 4`), Act 3 Climax (~20%, `difficulty: 3`) tests mastery.
3. **Diagnostic Feedback & Spaced Re-Queue (No Spoilers)** — Never leak the answer with highlight tints, pre-counted slots, or elimination hints while the student is thinking. On error, show concise `explain` feedback and re-queue the missed item back into the round.
4. **Elementary-First Pacing & Metadata** — Allow `>= 5s` traversal/read time before a prompt expires or collides. Keep Thai typography legible with `>= 4.5:1` contrast and declare `gradeLevels`/curriculum indicators in `config.js`, `data.js`, and `game_docs`.

## `KampaiEngines.createMasteryLoop`

Source: `/games/engine/mastery-loop.js` (`window.KampaiEngines.createMasteryLoop`).

```js
const loop = KampaiEngines.createMasteryLoop({
  items,            // [{ id, difficulty: 1|2|3, explain, ...payload }]
  roundSize: 10,    // optional; defaults to items.length
  rng: vsRng,       // seeded RNG from KampaiVersus / KampaiMatch for competitive parity
  maxRetries: 2,    // default 2; missed items re-queue at offset 2
  feverThreshold: 4 // default 4 consecutive correct answers
});
const item = loop.next(); // cloned item with { act, _isRetry }, or null when finished
const res = loop.record(item.id, isCorrect);
// res -> { streak, fever, act, reQueued, explanation, masteryPct }
const summary = loop.stats();
// summary -> { answered, correct, wrong, maxStreak, masteredCount, missedIds }
```

- Always read **`record(id, ok)`** for `masteryPct` (`record().masteryPct`) and **`stats()`** for `missedIds` and `masteredCount` (`stats().missedIds`, `stats().masteredCount`).
- Pass the framework RNG in competitive modes so P1/P2 and online peers receive identical 3-Act sequences.
- Use `res.explanation` on incorrect answers to teach briefly without pausing longer than needed; celebrate `res.fever === true` via `KampaiJuice.feedback('large', ...)` and `KAMPAI.sound.setBgmIntensity(0.85)`.

## Intrinsic mechanic recipes by subject

| Subject | Intrinsic mechanic | Wrong-answer consequence |
|---|---|---|
| **Math** | Fuse equation orbs to open locks, turbo-charge lane gates, or defeat wave shields | Shield deflect + brief `explain` step breakdown + re-queue |
| **Thai** | Catch/jump onto correct tone/spelling tiles to build a crossing bridge | Tile cracks with spoken cue (`speak()`) + re-queue |
| **English** | Match audio (`speakBilingual`) to target crate/portal before timer drains | Slow-down + repeat pronunciation + re-queue |
| **Science** | Sort organisms/materials into charged containment buckets or complete circuits | Energy discharge + property `explain` + re-queue |
| **Social / Health / Arts** | Route scenarios to accurate zone/era/palette gates or compose symmetry patterns | Gentle hint toast (`explain`) + retry after 2 items |

## Anti-spoiler & timing checklist

- Hide per-bucket target counts, answer-length clues, or color-coded correct buttons during active input.
- Ensure at least `>= 5s` between prompt reveal and unavoidable hazard contact for elementary reading load.
- Never penalize a student for `prefers-reduced-motion: reduce` or TTS-off settings; visual text must always stand alone.
