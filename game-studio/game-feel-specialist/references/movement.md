# Movement trials

Use world pixels, seconds and pixels per second consistently. Resolve intent before simulation. Advance physics by fixed steps with bounded catch-up, consume each discrete press once and preserve held state across steps. Drop stale wall time and held inputs on focus loss.

## Shape a jump from a target

Let h be desired height and t be time to the apex. For constant acceleration start with launch speed 2h/t and gravity 2h/t². With h = 120 px and t = 0.36 s, try 667 px/s and 1852 px/s². Use downward acceleration g × m after the apex. An uncapped descent to the same elevation takes approximately t/√m. Verify with the simulation integrator because discrete steps, head contact, jump cuts and a terminal speed can change this prediction.

- Short hop — on release while rising cut upward speed once. Never apply a release from a previous jump to a new held press. Check a press and release between renders.
- Late jump — keep a brief eligibility deadline after walking off. Consume on jump. Never refresh it from a side contact or spend it twice.
- Early jump — remember one press through landing until its deadline. Check the immediate grounded path independently so zero buffer does not disable jumping. Clear on respawn.
- Dash — define duration and distance independently. Check swept travel against obstacles. Report nominal reach without walls separately from actual displacement. Keep the recovery state explicit.
- Stop — with constant deceleration a, stopping distance is v²/(2a). At 360 px/s and 2400 px/s² expect roughly 27 px. Retest on a short ledge, then reverse midair.

## Repeatable lab exercise

In this project open [Game Feel Lab](../../../public/game-feel-lab.html). Choose the balanced profile, set downward gravity to 1× in A, copy A to B, switch to B and set 2×. Inspect flight time and height, then try the same jump from the same platform. The chart models a full hold on flat ground. It does not predict a cut, dash or contact with another shelf.

For an input trial try late and early presses with a 0 ms window and again at 100 ms. Check inside and outside each boundary. A recorded trace proves acceptance, not the player's intent. For an effects trial compare no effects with full feedback using the same physics.

Record device, build, scene, starting position, input trace, changed parameter, expected invariant, actual A and B results and preferred tradeoff. Distinguish calculated metrics from a rendered response or a human report.
