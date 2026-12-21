/* config.js — Multiply Race (แข่งสูตรคูณ) Phaser 3 Flagship Config */
window.GAME_CONFIG = {
  SLUG: 'multiply-race',
  TITLE: 'แข่งสูตรคูณ',
  SUBTITLE: 'เลือกเลนคำตอบแม่ 2–12 ให้ไวเพื่อเปิดไนโตรพุ่งแซงคู่แข่ง!',

  // Curriculum metadata (สพฐ. คณิตศาสตร์ ประถมศึกษา)
  GRADE_LEVELS: ['ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'],
  INDICATORS: ['ค 1.1 ป.2/5', 'ค 1.1 ป.3/6', 'ค 1.1 ป.4/7', 'ค 1.1 ป.4/10'],

  // Audio v2
  BGM_PRESET: 'arcade',

  // Canvas logical viewport
  WIDTH: 1280,
  HEIGHT: 720,
  BACKGROUND_COLOR: '#0f172a',

  // 3-Act Pacing Tiers (Warm-up -> Flow/Fever -> Final 15s Turbo Climax)
  PACING_ACTS: [
    { act: 1, name: 'วอร์มอัพ', speedAdd: 0, bgmIntensity: 0.45, skyHex: 0x0f2547, minProgress: 0 },
    { act: 2, name: 'สปีดโฟลว์', speedAdd: 48, bgmIntensity: 0.68, skyHex: 0x1e1b4b, minProgress: 0.25 },
    { act: 3, name: 'เทอร์โบ 15 วิ!', speedAdd: 96, bgmIntensity: 0.88, skyHex: 0x3b123f, minProgress: 0.72 },
  ],

  // Gameplay balance
  DURATION_SEC: 60,
  LIVES: 4,
  BASE_SPEED: 235,
  ACT_SPEED_STEP: 48,
  TURBO_BONUS_SPEED: 165,
  POINTS_BASE: 10,
  SPEED_BONUS_MAX: 10,
  FEVER_THRESHOLD: 4,
  MAX_RETRIES: 2,
  EXPLAIN_MS: 2200,
  FINAL_CLIMAX_SEC: 15,

  // Legacy-preserved multiplication mechanics
  TABLES: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  FACTORS: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  BOSS_TABLES: [7, 8, 9, 11, 12],
  BOSS_INTERVAL: 10,
  DAILY_TOTAL: 10,
  ENABLE_ONLINE: true,
  ONLINE_DURATION: 60,
};
