/* config.js — Math Jumper v4.0 (ตะลุยฟ้าคว้าคำตอบ — SKYBOUND Sky-Islands Flagship Config) */
window.GAME_CONFIG = {
  SLUG: 'math-jumper',
  VERSION: '4.0.0',
  TITLE: 'Math Jumper',
  SUBTITLE: 'กระโดดขึ้นก้อนเมฆคำตอบที่ถูกต้อง พิชิตเกาะลอยฟ้าสู่อวกาศ!',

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
  BACKGROUND_COLOR: '#0284c7',

  // 3-Act Sky-Islands Pacing Tiers (Sunlit Sky-Islands -> Sunset Cloud-Citadel -> Starry Math Galaxy)
  PACING_ACTS: [
    { act: 1, name: 'หุบเขาเมฆลอยฟ้า', bgKey: 'mj-bg-sky', bgmIntensity: 0.45, topHex: 0x38bdf8, botHex: 0xe0f2fe, minHeight: 0 },
    { act: 2, name: 'วิหารเมฆสนธยา', bgKey: 'mj-bg-sunset', bgmIntensity: 0.68, topHex: 0xf97316, botHex: 0xfde68a, minHeight: 450 },
    { act: 3, name: 'กาแล็กซีดาวคณิต!', bgKey: 'mj-bg-space', bgmIntensity: 0.90, topHex: 0x1e1b4b, botHex: 0x312e81, minHeight: 1100 },
  ],

  // 3 Selectable Sky-Hero Skins (Cloud Saved!)
  SKINS: [
    { id: 'sky', label: 'ผ้าคลุมทอง', assetKey: 'mj-hero-sky', file: './assets/hero_sky.webp', swatch: '#ef4444' },
    { id: 'astro', label: 'กัปตันอวกาศ', assetKey: 'mj-hero-astro', file: './assets/hero_astro.webp', swatch: '#0ea5e9' },
    { id: 'owl', label: 'จอมเวทมรกต', assetKey: 'mj-hero-owl', file: './assets/hero_owl.webp', swatch: '#10b981' },
  ],

  // Sky Milestones for celebratory Rocket Bonus!
  MILESTONES: [300, 600, 1000, 1500, 2200],

  // Platformer feel & elementary cognitive pacing
  COYOTE_TIME_SEC: 0.12,
  JUMP_BUFFER_SEC: 0.12,
  READ_WINDOW_SEC: 5.5,
  DURATION_SEC: 90,
  FEVER_THRESHOLD: 4,
  MAX_RETRIES: 2,
  EXPLAIN_MS: 2400,
  DECK_SIZE: 36,

  // Speed/gravity presets
  DIFFICULTY_PRESETS: {
    very_easy: { label: 'ง่ายมาก', gravity: 640, jumpVy: -630, boostVy: -960, glideVy: 130, decisionSec: 7.5 },
    easy: { label: 'ง่าย', gravity: 780, jumpVy: -690, boostVy: -1040, glideVy: 150, decisionSec: 6.2 },
    hard: { label: 'ยาก', gravity: 930, jumpVy: -750, boostVy: -1120, glideVy: 180, decisionSec: 5.2 },
  },
};
