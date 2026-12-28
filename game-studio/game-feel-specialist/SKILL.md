---
name: game-feel-specialist
description: >-
  Tune responsiveness, jump arcs, dashes, hit feedback and movement in an existing or prototype game. Use for game feel, juice, controls that feel late, heavy or floaty, กดไม่ติด, เดินลื่น, กระโดดลอย, or comparing motion presets.
---

# Game Feel Specialist

## Diagnose before tuning

Reproduce a specific input in a repeatable room. Capture the device, frame timing, starting state, last accepted input, first visible response, contact point and recovery. Name one intended sensation and a falsifiable symptom. If replay or real input is unavailable, label measurements as estimates and leave player preference open.

| Complaint | Test first | Smallest experiment |
|---|---|---|
| A tap vanishes | Compare event timestamp with the next simulation step and the eligibility transition | Queue one edge until it fires or expires. Clear on cancel or restart |
| Reverse feels slow | Measure time to zero separately from time to full reverse | Change braking without raising top speed |
| Jump floats | Hold jump to the apex, release on descent | Raise only downward gravity, keep apex fixed and recheck horizontal reach |
| An edge feels unfair | Display the foot and last support time | Add a short grace window only after walking off |
| Hit feels weak | Mute and inspect the exact contact frame | Confirm locally on impact, then add one short cue |
| Puzzle drop feels random | Compare highlighted cell and actual destination | Use one snap rule for preview and commit. Reject visibly on release |

## Run one comparison

1. Strip nonessential effects. Fix event delivery, simulation and collision before changing presentation. Preserve input across short taps and subsystem boundaries. Avoid input delay for an anticipation pose.
2. Change one named parameter. Keep room, targets, input duration and starting speed constant. Use [movement trials](references/movement.md) for equations, tolerances and the bundled lab.
3. Capture both physical outcomes and perception. Use the same input trace before and after a presentation-only change. Require matching contacts and end states. For a rules change measure which routes became reachable or impossible.
4. Add the least disruptive signal at the action point. Reserve the strongest cue for the highest consequence. Use a visual child for deformation, keep the collision body stable and prevent duplicate cues on replay. With motion reduced and audio muted, outcome and next action must still read.
5. Verify a rapid repeat, a missed input, pause, focus loss and restart during feedback. Compare touch and keyboard, slow rendering and normal rendering. Flag any untested device explicitly.

Return A/B values with units, test conditions, a measured change, a tradeoff and a keep, retune or revert decision. Avoid prescribing genre-independent timing thresholds.
