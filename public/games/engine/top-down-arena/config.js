/* Top-Down Arena Blueprint Config v2.0.0 — plain script IIFE */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);

  root.GAME_CONFIG = {
    SLUG: 'top-down-arena',
    ENGINE: 'top-down-arena',
    TITLE: 'อารีน่าพิชิตโจทย์',
    SUBTITLE: 'ขยับด้วย WASD / ลูกศร / ปุ่มสัมผัส แล้วชนหรือยิงลูกบอลคำตอบที่ตรงกับโจทย์!',
    WIDTH: 1280,
    HEIGHT: 720,
    DURATION_SEC: 60,
    LIVES: 4,
    POINTS_PER_CORRECT: 20,
    FEVER_THRESHOLD: 4,
    MAX_RETRIES: 2,
    PLAYER_SPEED: 340,
    BOLT_SPEED: 760,
    EXPLAIN_MS: 2600,
    BGM_PRESET: 'arcade',
    BACKGROUND_COLOR: '#0b192c',
  };
})(typeof window !== 'undefined' ? window : globalThis);
