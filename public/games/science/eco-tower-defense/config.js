/* config.js — พารามิเตอร์เกม Eco Tower Defense (Godot 4.4.1 Shared WASM) */
window.GAME_CONFIG = {
  SLUG: 'eco-tower-defense',
  TITLE: 'Eco Tower Defense — พิทักษ์ระบบนิเวศ',
  SUBTITLE: 'วางป้อมผู้ผลิต · โซลาร์ · กังหันลม · ผู้ย่อยสลาย ตอบคำถามวิทย์ฯ ป้องกันมลพิษครบ 3 องก์!',
  PCK_PATH: 'godot/eco_tower_defense.pck',
  BGM: 'none', // Procedural Eco Biome BGM runs inside Godot KampaiAudio

  ORIENTATION: 'landscape',
  LOCK_ORIENTATION_ON_START: false,

  LIVES: 10,
  MAX_LIVES: 10,
  TIME_SECONDS: 210,
  STAR_THRESHOLDS: [600, 1200, 1800],

  ENABLE_ONLINE: true,
  ONLINE_DURATION: 180
};
