/* config.js — Vocab Race (แข่งคำศัพท์) Phaser 3 Flagship Config */
(function (global) {
  'use strict';

  global.GAME_CONFIG = {
    SLUG: 'vocab-race',
    TITLE: 'แข่งคำศัพท์',
    SUBTITLE: 'พุ่งผ่านเลนคำศัพท์ 165 คำ 12 หมวด พร้อมเสียงพากย์สองภาษาและคู่แข่งออนไลน์!',

    // Curriculum metadata (สพฐ. ภาษาต่างประเทศ ป.1–ป.6)
    GRADE_LEVELS: ['ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'],
    INDICATORS: ['ต 1.1 ป.1/2', 'ต 1.1 ป.2/3', 'ต 1.1 ป.3/3', 'ต 1.1 ป.4/3', 'ต 1.2 ป.5/1'],

    // Audio v2 (verified in kampai-sdk.js BGM_PRESETS)
    BGM_PRESET: 'arcade',

    // Phaser logical stage
    WIDTH: 1280,
    HEIGHT: 720,
    BACKGROUND_COLOR: '#0f172a',

    // 3-Act Pacing Tiers
    PACING_ACTS: [
      { act: 1, name: 'วอร์มอัพ', speedAdd: 0, bgmIntensity: 0.45, skyHex: 0x0f2c4a, minProgress: 0 },
      { act: 2, name: 'สปีดโฟลว์', speedAdd: 36, bgmIntensity: 0.68, skyHex: 0x1e2952, minProgress: 0.3 },
      { act: 3, name: 'ไนโตรไฟนอล!', speedAdd: 72, bgmIntensity: 0.88, skyHex: 0x3b1240, minProgress: 0.72 }
    ],

    // Gameplay balance (strict >= 5s reading window per gate)
    DURATION_SEC: 60,
    LIVES: 3,
    BASE_SPEED: 195,
    TURBO_BONUS_SPEED: 150,
    MIN_READ_MS: 5200,
    START_READ_MS: 6800,
    POINTS_BASE: 10,
    SPEED_BONUS_MAX: 10,
    FEVER_THRESHOLD: 4,
    MAX_RETRIES: 2,
    EXPLAIN_MS: 2200,
    FINAL_CLIMAX_SEC: 15,
    ENABLE_ONLINE: true,
    ONLINE_DURATION: 60,
    STAR_THRESHOLDS: [0.5, 0.7, 0.88]
  };
})(window);
