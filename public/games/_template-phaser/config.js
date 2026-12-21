/* config.js — พารามิเตอร์เกม Phaser 3 (แก้ค่าตรงนี้ที่เดียว ไม่ต้องแตะ game.js) */
window.GAME_CONFIG = {
  SLUG: '_template-phaser',     // ⚠️ TODO: เปลี่ยนเป็น slug จริง (หรือสร้างผ่าน pnpm create:game --type phaser)
  TITLE: 'Phaser Star Collector',
  SUBTITLE: 'ขยับด้วย WASD / ลูกศร / ลากนิ้ว เพื่อเก็บดาวคำตอบที่ตรงกับโจทย์!',
  WIDTH: 1280,
  HEIGHT: 720,
  DURATION_SEC: 60,
  LIVES: 3,
  POINTS_PER_CORRECT: 20,
  FEVER_THRESHOLD: 3,
  MAX_RETRIES: 2,
  PLAYER_SPEED: 380,
  STAR_THRESHOLDS: [20, 60, 120],
  BGM: 'arcade',                // none|cheerful|calm|warm|playful|bright|mellow|arcade|adventure|boss
  BACKGROUND_COLOR: '#091529',
  ENABLE_ONLINE: true,
  ONLINE_DURATION: 60,
};
