/* config.js — Energy Rocket (จรวดพลังงาน) Orbital Launch + AR Hands + KampaiNet Race */
window.GAME_CONFIG = {
  SLUG: 'energy-rocket',
  TITLE: 'จรวดพลังงาน',
  SUBTITLE: 'ตอบการเปลี่ยนรูปพลังงาน + ขยับมือ AR หรือแตะออกแรงส่งจรวดสู่วงโคจร!',

  // Curriculum metadata (สพฐ. วิทยาศาสตร์ ประถมศึกษา — แรงและพลังงาน)
  GRADE_LEVELS: ['ป.4', 'ป.5', 'ป.6'],
  INDICATORS: ['ว 2.3 ป.4/1', 'ว 2.3 ป.5/1', 'ว 2.3 ป.6/1'],

  // Audio v2
  BGM_PRESET: 'adventure',

  // 3-Act Pacing Tiers (Launchpad -> Stratosphere -> Deep Space Orbit)
  PACING_ACTS: [
    { act: 1, name: 'ฐานปล่อยจรวด', altMin: 0, bgmIntensity: 0.45, skyTop: '#0ea5e9', skyBot: '#0f172a' },
    { act: 2, name: 'ชั้นบรรยากาศสตราโตสเฟียร์', altMin: 300, bgmIntensity: 0.68, skyTop: '#1e1b4b', skyBot: '#0c1638' },
    { act: 3, name: 'วงโคจรอวกาศลึก!', altMin: 650, bgmIntensity: 0.88, skyTop: '#020617', skyBot: '#1e1b4b' },
  ],

  // Gameplay balance
  ROUNDS: 6,
  DURATION_SEC: 90,
  ROUND_SEC: 20,
  QUESTION_MIN_MS: 5000,
  QUIZ_BOOST: 0.42,     // Correct energy answer adds 42% rocket charge!
  TAP_BOOST: 0.18,      // Zero-camera tap fallback boost per tap
  HAND_ENERGY_K: 1.2,   // Pull-based AR hand movement delta multiplier (normalized 0..1)
  MAX_RETRIES: 2,
  FEVER_THRESHOLD: 3,
  EXPLAIN_MS: 2000,
  HANDS_TUNING: { maxNumHands: 2, minConfidence: 0.55, smoothing: 0.45 },
};
