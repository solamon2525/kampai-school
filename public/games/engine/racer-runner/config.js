/* Racer Runner Blueprint Config v2.0.0 — plain script IIFE */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);

  root.GAME_CONFIG = {
    SLUG: 'racer-runner',
    ENGINE: 'racer-runner',
    TITLE: 'เทอร์โบรันเนอร์',
    SUBTITLE: 'เปลี่ยนเลนด้วย A/D, ลูกศรซ้าย-ขวา, ปัดหน้าจอ หรือปุ่ม 3 เลนเพื่อพุ่งผ่านประตูคำตอบที่ถูกต้อง!',
    WIDTH: 1280,
    HEIGHT: 720,
    DURATION_SEC: 60,
    LIVES: 4,
    POINTS_PER_CORRECT: 20,
    FEVER_THRESHOLD: 4,
    MAX_RETRIES: 2,
    BASE_SPEED: 220,
    ACT_SPEED_STEP: 45,
    TURBO_BONUS_SPEED: 140,
    EXPLAIN_MS: 2600,
    BGM_PRESET: 'adventure',
    BACKGROUND_COLOR: '#161b33',
  };
})(typeof window !== 'undefined' ? window : globalThis);
