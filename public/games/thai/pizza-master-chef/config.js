/* config.js — Pizza Master Chef (เชฟพิซซ่าเศษส่วน) Core v2 Config */
(function (global) {
  'use strict';

  global.GAME_CONFIG = {
    SLUG: 'pizza-master-chef',
    TITLE: 'เชฟพิซซ่าเศษส่วน',
    SUBTITLE: 'หั่นและเลือกชิ้นพิซซ่าให้ตรงกับออเดอร์เศษส่วนและเศษส่วนสมมูล พร้อมเสียงอ่านภาษาไทย!',

    // Curriculum metadata (สพฐ. คณิตศาสตร์ เศษส่วน ป.3–ป.6)
    GRADE_LEVELS: ['ป.3', 'ป.4', 'ป.5', 'ป.6'],
    INDICATORS: ['ค 1.1 ป.3/3', 'ค 1.1 ป.3/4', 'ค 1.1 ป.4/3', 'ค 1.1 ป.5/1'],

    // Audio v2 (verified in kampai-sdk.js BGM_PRESETS)
    BGM_PRESET: 'playful',

    // 3-Act Pacing Tiers
    PACING_ACTS: [
      { act: 1, name: 'เตาวอร์ม', bgmIntensity: 0.42, minProgress: 0, dens: [2, 3, 4] },
      { act: 2, name: 'ช่วงเร่งเสิร์ฟ', bgmIntensity: 0.65, minProgress: 0.3, dens: [3, 4, 6, 8] },
      { act: 3, name: 'เชฟเดือด 15 วิ!', bgmIntensity: 0.88, minProgress: 0.72, dens: [4, 6, 8, 10, 12] }
    ],

    // Gameplay balance
    DURATION_SEC: 60,
    SPEED_DURATION_SEC: 40,
    LIVES: 4,
    MAX_RETRIES: 2,
    FEVER_THRESHOLD: 4,
    EXPLAIN_MS: 2000,
    FINAL_CLIMAX_SEC: 15,
    COMBO_BONUS: 5,
    GOLDEN_MULT: 2,
    VIP_MULT: 2,
    BOSS_MULT: 3,
    ENABLE_ONLINE: true,
    ONLINE_DURATION: 60,

    // Culinary modes preserved from legacy
    MODES: {
      classic: { time: 60, name: 'คลาสสิก', points: 10, bonus: 5, rotSpeed: 0.08 },
      equivalent: { time: 60, name: 'เศษส่วนสมมูล', points: 18, bonus: 6, rotSpeed: 0.06 },
      compare: { time: 60, name: 'เทียบเศษส่วน', points: 15, bonus: 5, rotSpeed: 0 },
      mixed: { time: 60, name: 'จำนวนคละ', points: 24, bonus: 8, rotSpeed: 0.05 },
      half: { time: 60, name: 'หน้าฮาล์ฟ', points: 16, bonus: 6, rotSpeed: 0.06 },
      speed: { time: 40, name: 'สปีดเชฟ', points: 14, bonus: 8, rotSpeed: 0.25 },
      daily: { time: 60, name: 'ชาเลนจ์วันนี้', points: 15, bonus: 6, rotSpeed: 0.1 }
    }
  };
})(window);
