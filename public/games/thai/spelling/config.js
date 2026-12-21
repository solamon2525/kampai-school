/* config.js — Thai Spelling Forge (มือปราบคำผิด) Core v2 Config */
(function (global) {
  'use strict';

  global.GAME_CONFIG = {
    SLUG: 'spelling',
    TITLE: 'มือปราบคำผิด — โรงหลอมอักษร',
    SUBTITLE: 'ฟาดค้อนหลอมแท่งคำที่สะกดถูกต้องจาก 342 คู่คำ สพฐ. พร้อมเสียงอ่านและอธิบายหลักภาษา!',

    // Curriculum metadata (สพฐ. ภาษาไทย หลักการใช้ภาษาและการสะกดคำ ป.2–ป.6)
    GRADE_LEVELS: ['ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'],
    INDICATORS: ['ท 4.1 ป.2/1', 'ท 4.1 ป.3/1', 'ท 4.1 ป.4/2', 'ท 4.1 ป.5/2', 'ท 4.1 ป.6/1'],

    // Audio v2 (verified in kampai-sdk.js BGM_PRESETS)
    BGM_PRESET: 'adventure',

    // 3-Act Pacing Tiers
    PACING_ACTS: [
      { act: 1, name: 'จุดเตาหลอม', bgmIntensity: 0.45, minProgress: 0, glowColor: '#f59e0b' },
      { act: 2, name: 'ตีเหล็กร้อน', bgmIntensity: 0.68, minProgress: 0.3, glowColor: '#fb7185' },
      { act: 3, name: 'ศาสตราบอส 15 วิ!', bgmIntensity: 0.90, minProgress: 0.72, glowColor: '#facc15' }
    ],

    // Gameplay balance
    DURATION_SEC: 60,
    LIVES: 4,
    ROUND_ITEMS: 20,
    POINTS_BASE: 15,
    SPEED_BONUS_MAX: 10,
    FEVER_THRESHOLD: 4,
    MAX_RETRIES: 2,
    EXPLAIN_MS: 2200,
    FINAL_CLIMAX_SEC: 15,
    ENABLE_ONLINE: true,
    ONLINE_DURATION: 60
  };
})(window);
