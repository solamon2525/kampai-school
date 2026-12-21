/* AR Motion Blueprint Config v2.0.0 — plain script IIFE */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);

  root.GAME_CONFIG = {
    SLUG: 'ar-motion',
    ENGINE: 'ar-motion',
    TITLE: 'ขยับกายพิชิตคำตอบ',
    SUBTITLE: 'ใช้นิ้วจิ้ม ขยับตัวเข้าโซน หรือแตะหน้าจอเลือกคำตอบที่ถูกต้องได้ทันที แม้ไม่มีกล้อง!',
    AR_MODE: 'hands',
    AUTO_START_CAMERA: false,
    HOLD_MS: 1400,
    HIT_COOLDOWN_MS: 650,
    DURATION_SEC: 60,
    LIVES: 4,
    POINTS_PER_CORRECT: 20,
    FEVER_THRESHOLD: 4,
    MAX_RETRIES: 2,
    EXPLAIN_MS: 2600,
    BGM_PRESET: 'cheerful',
    HANDS_TUNING: { maxNumHands: 2, minConfidence: 0.6, smoothing: 0.45 },
    AR_TUNING: { diffThreshold: 32, minMotionRatio: 0.014, smoothing: 0.75, intervalMs: 55 },
  };
})(typeof window !== 'undefined' ? window : globalThis);
