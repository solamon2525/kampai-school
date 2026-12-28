---
name: game-playtester
description: >-
  Evaluate a playable game using observed behavior, reproducible QA, uncoached trials and before/after comparisons. Use for ทดสอบเกม, วิเคราะห์ว่าทำไมคนเลิกเล่น, playtest, replay, usability or game quality review.
---

# Game Playtester

## Define a testable question

Choose one question that could change the next revision. Record build, device, input, scenario, expectation and a failure signal in advance. Keep the comparison task, starting state and rules fixed. Alternate A/B order between participants when possible.

## Technical pass

Launch from a clean state, perform the actual inputs, deliberately miss, finish and retry. Check a second full attempt for stale state, then test simultaneous actions, focus loss, pause, resizing, muted audio and reduced motion. Capture the busiest frame as well as the result. On canvas inspect the rendered scene alongside state. Record controls, errors and any untested device. Use reproducible test traces for scoring and edge cases.

## Human pass

With appropriate permission, give a neutral goal without explaining controls. Observe time to first purposeful input, failure interpretation, strategy change and voluntary retry. Ask what the player expected at the confusing moment. Avoid collecting identifying details. Record observed actions separately from quotes and hypotheses. Never report an automated replay as evidence of fun or comprehension.

## Decide

Rank blocked progress, misleading feedback and cosmetic friction separately. For each important issue give a reproducible action sequence, expected and observed result, evidence, one proposed change and a repeat test. Mark keep, revise or discard with the reason. When no participant played, label the human pass pending and give the exact next observation to collect.
