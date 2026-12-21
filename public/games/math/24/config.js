/* config.js — Math 24 (คณิตคิดเร็ว 24) Core v2 Config */
window.GAME_CONFIG = {
  SLUG: '24',
  TITLE: 'คณิตคิดเร็ว 24',
  SUBTITLE: 'จับคู่ตัวเลข 4 ใบด้วยเครื่องหมาย +, −, ×, ÷ ให้ได้เท่ากับ 24 พอดี!',

  // Curriculum metadata (สพฐ. คณิตศาสตร์)
  GRADE_LEVELS: ['ป.1-3', 'ป.4-6', 'ม.1-3'],
  INDICATORS: ['ค 1.1 ป.2/8', 'ค 1.1 ป.4/10', 'ค 1.1 ป.5/5', 'ค 1.1 ม.1/1'],

  // Audio v2 (valid preset in kampai-sdk.js BGM_PRESETS)
  BGM_PRESET: 'playful',

  // 3-Act Pacing Tiers (Warm-up -> Flow -> Final 15s Fever Climax)
  PACING_ACTS: [
    { act: 1, name: 'วอร์มอัพ', bgmIntensity: 0.45, minSolved: 0 },
    { act: 2, name: 'จังหวะโฟลว์', bgmIntensity: 0.68, minSolved: 3 },
    { act: 3, name: 'ฟีเวอร์ 15 วิ!', bgmIntensity: 0.90, minSolved: 6 },
  ],

  // Gameplay balance
  DURATION_SEC: 90,
  FINAL_CLIMAX_SEC: 15,
  BASE_SCORE: 100,
  STREAK_BONUS: 25,
  SKIP_PENALTY: 20,
  FEVER_THRESHOLD: 3,
  MAX_RETRIES: 2,
  DECK_SIZE: 36,
  HINT_EXPLAIN_MS: 2200,
  NEXT_DELAY_MS: 1150,
};
