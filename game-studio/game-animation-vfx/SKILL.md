---
name: game-animation-vfx
description: >-
  Animate gameplay events, landing poses, transitions, trails, particles and impactful action effects. Use for เพิ่มความสะใจ, ตัวละครแข็ง, ภาพเอฟเฟกต์บังเกม or tuning anticipation, contact and recovery.
---

# Game Animation & VFX

## Put contact on the right frame

Record the gameplay event and its position. Define preparation, contact and recovery in milliseconds. For direct input, show an immediate response and animate the preparation within the action. For hazards, show the warning before damage is possible. Align foot contact with ground height and recover the neutral pose without cumulative scaling.

Try a landing with a brief foot-anchored compression, a small dust puff and a soft return over about 120 ms. On a light landing drop the puff. Stretch a fast dash along velocity and decay its trail behind the body. Keep the real hit region and the displayed threat consistent throughout.

## Budget by consequence

Choose one localized response for frequent events. Add a second signal for a change of state. Reserve camera motion and hit pauses for rare events with readable recovery. If a freeze changes simulation time, specify which clock owns input, cooldowns and animation. Use a single deadline for overlapping freezes.

Test two events one frame apart, interrupt with retry and compare motion enabled versus reduced. Check identical physical trajectories for cosmetic changes. Bound particle counts and expire by elapsed time. Remove trails and camera movement when reduced motion is requested. Keep an icon, pose or text to communicate the change.
