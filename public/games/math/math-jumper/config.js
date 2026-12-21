/* config.js — Math Jumper (ตะลุยฟ้าคว้าคำตอบ) Phaser 3 Flagship Config */
window.GAME_CONFIG = {
  SLUG: 'math-jumper',
  TITLE: 'Math Jumper',
  SUBTITLE: 'กระโดดขึ้นก้อนเมฆคำตอบที่ถูกต้อง พิชิตท้องฟ้าสู่อวกาศ!',

  // Curriculum metadata (สพฐ. คณิตศาสตร์ ประถมศึกษา ป.1–ป.6)
  GRADE_LEVELS: ['ป.1-2', 'ป.3-4', 'ป.5-6'],
  INDICATORS: [
    'ค 1.1 ป.1/4',
    'ค 1.1 ป.2/5',
    'ค 1.1 ป.3/6',
    'ค 1.1 ป.4/10',
    'ค 1.1 ป.5/5',
    'ค 1.1 ป.6/1',
  ],

  // Audio v2 (valid preset in kampai-sdk.js BGM_PRESETS)
  BGM_PRESET: 'adventure',

  // Logical Phaser world (16:9 FIT scaling)
  WIDTH: 1280,
  HEIGHT: 720,
  BACKGROUND_COLOR: '#38bdf8',

  // 3-Act Pacing Tiers (Sky -> Sunset -> Starry Space Fever)
  PACING_ACTS: [
    { act: 1, name: 'ท้องฟ้าสดใส', bgmIntensity: 0.45, topHex: 0x38bdf8, botHex: 0xe0f2fe, minHeight: 0 },
    { act: 2, name: 'ยามเย็นสุดเพลิน', bgmIntensity: 0.68, topHex: 0xf97316, botHex: 0xfde68a, minHeight: 450 },
    { act: 3, name: 'อวกาศเทอร์โบ!', bgmIntensity: 0.90, topHex: 0x1e1b4b, botHex: 0x312e81, minHeight: 1100 },
  ],

  // Platformer feel & elementary cognitive pacing
  COYOTE_TIME_SEC: 0.1,
  JUMP_BUFFER_SEC: 0.1,
  READ_WINDOW_SEC: 5.5,
  DURATION_SEC: 90,
  FEVER_THRESHOLD: 4,
  MAX_RETRIES: 2,
  EXPLAIN_MS: 2200,
  DECK_SIZE: 36,

  // Speed/gravity presets
  DIFFICULTY_PRESETS: {
    very_easy: { label: 'ง่ายมาก', gravity: 640, jumpVy: -620, boostVy: -940, glideVy: 135, decisionSec: 7.5 },
    easy: { label: 'ง่าย', gravity: 780, jumpVy: -680, boostVy: -1020, glideVy: 155, decisionSec: 6.2 },
    hard: { label: 'ยาก', gravity: 930, jumpVy: -740, boostVy: -1100, glideVy: 185, decisionSec: 5.2 },
  },
};
