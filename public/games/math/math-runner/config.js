/* config.js — พารามิเตอร์เกม Math Runner (Core v2 + 4-Pillar Mastery) */
window.GAME_CONFIG = {
  SLUG: 'math-runner',
  TITLE: 'Math Runner: วิ่งสู้สูตรคูณ',

  // Curriculum metadata (สพฐ. คณิตศาสตร์ ประถมศึกษา)
  GRADE_LEVELS: ['ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'],
  INDICATORS: ['ค 1.1 ป.1/4', 'ค 1.1 ป.2/5', 'ค 1.1 ป.3/6', 'ค 1.1 ป.4/7'],

  // Audio v2
  BGM_PRESET: 'adventure',

  // 3-Act Pacing Tiers (Warm-up -> Flow/Fever -> Climax)
  PACING_ACTS: [
    { act: 1, name: 'วอร์มอัพ', speedMul: 0.92, bgmIntensity: 0.45 },
    { act: 2, name: 'ผจญภัยเต็มสปีด', speedMul: 1.0, bgmIntensity: 0.68 },
    { act: 3, name: 'เส้นชัยสายฟ้า', speedMul: 1.08, bgmIntensity: 0.90 },
  ],

  // ── การเล่น (Rule G: Forgiving Balance) ──
  LIVES: 6,
  MAX_LIVES: 8,
  TIME_SECONDS: 60,

  // ── ความเร็วเลื่อนบล็อกคำตอบ & Child Cognitive Pacing ──
  // Traversal time from spawn to player is ALWAYS >= 5.5s even on narrow 360x800 viewports.
  BLOCK_START_SPEED: 2.8,
  BLOCK_MAX_SPEED: 3.8,
  SPEED_RAMP: 0.15,
  READ_WINDOW_FRAMES: 372,     // 372 / 60fps = 6.2s reading window
  MIN_READ_WINDOW_SEC: 5.5,
  NARROW_VIEWPORT_BREAKPOINT: 520,
  NARROW_MAX_CHOICES: 2,

  // ── Jump feel (Coyote time + Jump buffer) ──
  COYOTE_TIME_SEC: 0.1,
  JUMP_BUFFER_SEC: 0.1,
  JUMP_VELOCITY: 470,
  GRAVITY: 1450,

  // ── Mastery Loop & Fever ──
  FEVER_THRESHOLD: 4,
  MAX_RETRIES: 2,
  EXPLAIN_MS: 2200,

  // ── คะแนน + ดาว ──
  CORRECT_POINTS: 10,
  WRONG_PENALTY: 5,
  STAR_THRESHOLDS: [80, 200, 400],

  // ── มอนสเตอร์ และ ไอเทม (Low Cognitive Clutter) ──
  MONSTER_SPAWN_CHANCE: 0.20,
  ITEM_SPAWN_CHANCE: 0.20,
  ITEM_POP_CHANCE: 0.30,

  BUFF_INVINCIBLE_DURATION: 8,
  DEBUFF_SLOW_DURATION: 5,
  DEBUFF_CONFUSED_DURATION: 5,
  BUFF_DOUBLE_DURATION: 8,
  BUFF_MAGNET_DURATION: 6,

  // ── หัวใจ ──
  COMBO_HEART_EVERY: 6,

  // ── ความยาก ──
  DIFF: {
    very_easy: { tierMode: 'fixed1', speedMul: 0.85, monsterMul: 0, equationChance: 0, wrongLosesHeart: false },
    easy: { tierMode: 'score', speedMul: 1.0, monsterMul: 0.8, equationChance: 0, wrongLosesHeart: true },
    hard: { tierMode: 'boost', speedMul: 1.15, monsterMul: 1.2, equationChance: 0.4, wrongLosesHeart: true },
  },

  // ── การแข่งขัน ──
  ENABLE_ONLINE: true,
  ONLINE_DURATION: 60,
};
