/* config.js — ค่าคงที่ของเกม Math Survivors v7.0: Production Vampire Survivors UX/UI (Royal-Gothic Arcade) */
window.GAME_CONFIG = {
  SLUG: 'math-survivors',
  VERSION: '7.0.0',
  TITLE_TH: 'อารีนาคณิตศาสตร์ ป.4–ป.6',
  TITLE_EN: 'Math Survivors',
  BGM: 'none',
  ENABLE_ONLINE: true,
  ONLINE_DURATION: 120,
  RUN_DURATION_SEC: 180,
  BOSS_RUSH_DURATION_SEC: 240,
  ARENA_SIZE: 1920,
  SAFE_SPAWN_MIN_DIST: 250,
  SAFE_SPAWN_MAX_DIST: 380,
  MAX_ENEMIES: 96,
  MAX_HP: 100,
  BASE_SPEED: 185,
  BASE_PICKUP_RADIUS: 82,
  MATH_ORB_INTERVAL_SEC: 1.8,
  MATH_CORRECT_SCORE: 150,
  MATH_STREAK_BONUS: 25,
  MATH_WRONG_DAMAGE: 12,
  STAR_THRESHOLDS: [900, 2400, 4500],
  BIOMES: [
    { id: 'arcane_temple', name: 'วิหารรูน', icon: '🏛️', mult: '×1.0', desc: 'ลานกว้าง เสาหินหลบทาง สมดุล' },
    { id: 'crystal_forest', name: 'ป่าคริสตัล', icon: '💎', mult: '×1.1', desc: 'แท่นเร่งความเร็ว +45%' },
    { id: 'lava_citadel', name: 'ปราสาทลาวา', icon: '🌋', mult: '×1.25', desc: 'วงเตือนลาวาปะทุ โบนัสสูง' },
    { id: 'clockwork_glacier', name: 'ป้อมน้ำแข็ง', icon: '❄️', mult: '×1.35', desc: 'ลานเฟืองน้ำแข็ง+คลื่นหิมะ' }
  ],
  GRADE_FILTERS: [
    { id: 'auto', label: 'อัตโนมัติ (ป.4→ป.6)' },
    { id: 'p4', label: 'เฉพาะ ป.4' },
    { id: 'p5', label: 'เฉพาะ ป.5' },
    { id: 'p6', label: 'เฉพาะ ป.6' }
  ],
  TOPIC_FILTERS: [
    { id: 'all', label: 'ทุกหัวข้อ' },
    { id: 'add_sub', label: 'บวก–ลบ (+ −)' },
    { id: 'mul_div', label: 'คูณ–หาร (× ÷)' },
    { id: 'mix_eq', label: 'ระคน & สมการ (□)' },
    { id: 'pct_frac', label: 'ร้อยละ & เศษส่วน' },
    { id: 'geometry', label: 'เรขาคณิต (พื้นที่/มุม)' }
  ],
  ACTS: [
    { id: 1, name: 'องก์ 1 · ป.4 บวกลบคูณหาร', startSec: 0, spawnRate: 0.72, hpMult: 1.0, speedMult: 1.0, bossAt: 52, bossName: '👑 ราชาสไลม์บวกลบ' },
    { id: 2, name: 'องก์ 2 · ป.5 คูณหารระคน', startSec: 60, spawnRate: 0.56, hpMult: 1.55, speedMult: 1.15, bossAt: 112, bossName: '🛡️ แม่ทัพอัศวินคูณหาร' },
    { id: 3, name: 'องก์ 3 · ป.6 สมการมังกร', startSec: 120, spawnRate: 0.42, hpMult: 2.25, speedMult: 1.28, bossAt: 168, bossName: '🐉 จักรพรรดิมังกรสมการ' }
  ]
};
