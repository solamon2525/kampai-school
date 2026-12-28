---
name: game-audio-designer
description: >-
  Design original game sound cues, event priorities, layering, mixing and mute behavior. Use for เสียงตอบสนอง, เสียงซ้อน, เสียงแจ้งเตือน, audio accessibility or playtest feedback about noisy actions.
---

# Game Audio Designer

## Map actions to cues

Write an event sheet with trigger, intent, attack, duration, priority, repeat policy, mute fallback and stop condition. Tie cues to accepted state transitions. A press that was rejected must not sound like success. Decide which events deserve silence.

- Movement can use a very short noise or contact cue gated by surface change and speed.
- A pickup should be distinguishable from a danger warning by envelope and timbre. Let the warning remain intelligible during a chain.
- Give the end state a single confirmation. Stop or fade old loops before restart.

## Mix and verify

Begin muted until an explicit user gesture enables audio. Reuse a single context. Limit simultaneous voices and discard expired events after resume. Route effects through a master gain so mute stops even an active tail. Keep sound choices persistent across retries. Use original or authorized assets and record their origin.

Test rapid duplicate triggers, blocked audio, background and return, mute during a sustained cue, and retry. Inspect cue timing against the visible contact at normal speed. Record whether a listener can distinguish the events on a small speaker. If listening is unavailable, report only trigger and signal evidence. Make the same outcomes identifiable visually with audio off.
