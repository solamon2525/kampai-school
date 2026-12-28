---
name: game-mechanics-designer
description: >-
  Design original core loops, meaningful decisions, player verbs, win and failure rules or puzzle state transitions. Use for เกมปุ่มเดียว, คิดกลไกเกม, กดมั่วก็ชนะ or a game that feels repetitive despite new content.
---

# Game Mechanics Designer

## Model one decision

Express a loop as what the player sees, what they can do right now, the cost, the state change and the next choice. Write each action as input edge, precondition, change, observable cue and recovery. Include rejection, cancellation, simultaneous events and retry. Define how a tie on the final step resolves.

Try three transformations on a weak rule. Replace a timer with a limited resource, turn a safe action into a commitment, or reveal information only after moving. Change one axis per experiment. Keep the simplest rule that creates two reasonable choices in different situations.

## Find dominant play

Test idle, constant hold, rapid taps, always choosing one option, and playing toward the objective with identical starting states. Count completions, useful decisions, retries and time. When stalling wins, change the source of progress before multiplying rewards. For a learning game make the knowledge change the decision itself.

## Worked case

In a courier game, holding builds launch distance but spends landing space. A nearby shelf rewards a short release, a distant one rewards patience. Put both in the test room. If holding forever clears both, change the landing constraint. Make the landing marker use the same trajectory calculation as the body.

For puzzles, enumerate small states or construct a reversible solution. Test reset from every failure. Hand off a one-sentence rule, a sample winning trace, a tempting losing trace and one unresolved tradeoff.
