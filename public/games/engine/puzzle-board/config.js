/* Puzzle Board Blueprint Config v2.0.0 — plain script IIFE */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);

  root.GAME_CONFIG = {
    SLUG: 'puzzle-board',
    ENGINE: 'puzzle-board',
    TITLE: 'กระดานพัซเซิลพิชิตโจทย์',
    SUBTITLE: 'เรียงลำดับ สร้างสมการ และจับคู่แผ่นคำให้ถูกต้อง พร้อมปุ่มย้อนกลับ 1 ขั้น!',
    PUZZLE_TYPE: 'all',
    DURATION_SEC: 90,
    LIVES: 4,
    POINTS_PER_CORRECT: 25,
    POINTS_PER_PAIR: 15,
    FEVER_THRESHOLD: 4,
    MAX_RETRIES: 2,
    EXPLAIN_MS: 2600,
    BGM_PRESET: 'playful',
  };
})(typeof window !== 'undefined' ? window : globalThis);
