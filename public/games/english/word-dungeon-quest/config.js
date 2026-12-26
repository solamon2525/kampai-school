/* config.js — พารามิเตอร์เกม Word Dungeon Quest (Godot 4.4.1 Shared WASM) */
window.GAME_CONFIG = {
  SLUG: 'word-dungeon-quest',
  TITLE: 'Word Dungeon Quest — ดันเจียนคำศัพท์',
  SUBTITLE: 'ผจญภัยดันเจียน 3 องก์ ถอดรหัส Phonics · Sight Words · Grammar Boss พร้อมเสียงอ่านอังกฤษ–ไทย',
  PCK_PATH: 'godot/word_dungeon_quest.pck',
  BGM: 'none', // Procedural Dungeon Chiptune BGM runs inside Godot KampaiAudio

  ORIENTATION: 'landscape',
  LOCK_ORIENTATION_ON_START: false,

  LIVES: 5,
  MAX_LIVES: 5,
  TIME_SECONDS: 180,
  STAR_THRESHOLDS: [500, 1100, 1600],

  ENABLE_ONLINE: true,
  ONLINE_DURATION: 150
};
