/* config.js — Road Blitz v3.0 (ซิ่งทางหลวงดิจิทัล — Cyber & Coding Highway Flagship) */
(function (global) {
  'use strict';

  var GAME_CONFIG = {
    slug: 'road-blitz',
    version: '3.0.0',
    title: 'Road Blitz — ซิ่งทางหลวงดิจิทัล',
    subject: 'เทคโนโลยี',
    gradeLevels: ['ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'],
    indicators: ['ว 4.2 ป.1/1', 'ว 4.2 ป.2/1', 'ว 4.2 ป.3/2', 'ว 4.2 ป.4/2', 'ว 4.2 ป.5/2', 'ว 4.2 ป.6/1'],

    // Logical simulation dimensions (scaled uniformly 1:1 to every viewport!)
    canvasWidth: 960,
    canvasHeight: 720,

    // 3-Lane Highway Geometry (centered cleanly inside logical space)
    roadWidth: 468,
    laneCount: 3,
    shoulderWidth: 26,
    stripeLength: 42,
    stripeGap: 34,

    // Physics & Speed (px/sec & meters/sec — fixed-dt friendly!)
    minSpeed: 290,
    baseSpeed: 465,
    maxSpeed: 710,
    nitroBonusSpeed: 220,
    nitroDuration: 4.5,
    steerSpeed: 470,
    metersPerPixel: 0.28,

    // Fuel & Armor System
    maxFuel: 100,
    initialFuel: 100,
    normalFuelDrainPerSec: 3.1,
    boostFuelDrainPerSec: 6.4,
    fuelCanBonus: 32,
    gateFuelBonus: 34,
    maxArmor: 3,

    // Elementary-First Gate Pacing (>= 5.5s read time before reaching player!)
    gateApproachSeconds: 5.6,
    gateIntervalMeters: 1350,
    bossHitsToBreak: 2,

    // Entity Sizes
    carWidth: 68,
    carHeight: 106,
    truckWidth: 84,
    truckHeight: 164,
    pickupSize: 54,
    slickWidth: 74,
    slickHeight: 54,

    // Scoring
    distanceScoreRate: 0.9,
    fuelPickupScore: 200,
    nearMissScore: 150,
    gateCorrectScore: 320,
    bossBreakScore: 500,
    feverThreshold: 4,
    defaultBgmPreset: 'arcade',

    // 3 Selectable Player Supercars (Cloud Saved)
    skins: [
      { id: 'red', label: 'Blitz GT-01', swatch: '#ef4444', idx: 0 },
      { id: 'cyan', label: 'Cyber Volt-X', swatch: '#0ea5e9', idx: 1 },
      { id: 'gold', label: 'Solar Fang-7', swatch: '#f59e0b', idx: 2 }
    ],

    // 3 Grade Tiers (OBEC วิทยาการคำนวณ ป.1–ป.6)
    grades: [
      { id: 'p12', label: 'ป.1–ป.2', desc: 'อุปกรณ์ & อัลกอริทึมพื้นฐาน', maxDiff: 1 },
      { id: 'p34', label: 'ป.3–ป.4', desc: 'โค้ดดิ้ง ลูป & ปลอดภัยไซเบอร์', maxDiff: 2 },
      { id: 'p56', label: 'ป.5–ป.6', desc: 'ตรรกะ ดีบัก AI & รู้เท่าทันสื่อ', maxDiff: 3 }
    ]
  };

  global.GAME_CONFIG = GAME_CONFIG;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GAME_CONFIG;
  }
})(typeof window !== 'undefined' ? window : globalThis);
