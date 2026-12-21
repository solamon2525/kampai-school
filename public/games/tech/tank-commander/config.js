/* config.js — Tank Commander : Computational-Thinking Command-Queue Arena */
window.GAME_CONFIG = {
  SLUG: 'tank-commander',
  TITLE: 'ผู้บังคับการรถถัง โค้ดดิ้ง',
  SUBTITLE: 'วางลำดับคำสั่ง เดิน · เลี้ยว · ยิง · ทำซ้ำ · เงื่อนไข เพื่อพิชิตฐานไซเบอร์!',

  // Curriculum metadata (สพฐ. วิทยาการคำนวณ ม.1–3)
  GRADE_LEVELS: ['ม.1', 'ม.2', 'ม.3'],
  INDICATORS: ['ว 4.2 ม.1/1', 'ว 4.2 ม.1/2', 'ว 4.2 ม.2/2', 'ว 4.2 ม.3/1'],

  // Audio v2
  BGM_PRESET: 'arcade',

  // Logical Phaser 3 canvas viewport
  WIDTH: 1280,
  HEIGHT: 720,
  BACKGROUND_COLOR: '#020617',

  // 3-Act Pacing Tiers (Warm-up -> Loops & Hazards -> Conditionals & Cyber Climax)
  PACING_ACTS: [
    { act: 1, name: 'วอร์มอัพเส้นทาง', stepMs: 420, bgmIntensity: 0.45, gridTint: 0x0b2545 },
    { act: 2, name: 'หุบเขาอัลกอริทึม', stepMs: 360, bgmIntensity: 0.68, gridTint: 0x1e1b4b },
    { act: 3, name: 'ป้อมปราการไซเบอร์', stepMs: 310, bgmIntensity: 0.88, gridTint: 0x3b0f2c },
  ],

  // Gameplay balance
  DURATION_SEC: 120,
  SHOOT_RANGE: 2,
  MAX_QUEUE_LEN: 20,
  MAX_RETRIES: 2,
  FEVER_THRESHOLD: 3,
  EXPLAIN_MS: 2200,
  BASE_CLEAR_SCORE: 100,
  STAR_BONUS: 50,
  QUIZ_BONUS: 40,
};
