/* config.js — มอไซต์จอมลุยมาตรา v2.0 (Spelling Moto Master) */
(function (global) {
  'use strict';

  var MOTO_CONFIG = {
    slug: 'thai-spelling-moto',
    version: '2.0.0',
    title: 'มอไซต์จอมลุยมาตรา',
    subtitle: 'Spelling Moto Master',
    subject: 'ภาษาไทย',
    gradeLevels: ['ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'],
    indicators: ['ท 4.1 ป.1/2', 'ท 4.1 ป.2/1', 'ท 4.1 ป.3/1', 'ท 4.1 ป.4/1', 'ท 4.1 ป.4/4'],

    // Logical simulation resolution (16:9 scaled crisply to any viewport)
    logicalWidth: 1280,
    logicalHeight: 720,

    // Fixed-timestep physics (120Hz sub-stepped feel, dt clamped <= 0.05s)
    gravity: 2150,
    jumpVelocity: -770,
    doubleJumpVelocity: -690,
    coyoteTime: 0.13,
    jumpBuffer: 0.14,
    moveAccel: 2600,
    moveFriction: 2200,
    maxMoveSpeed: 420,
    baseScrollSpeed: 218,       // ~5.8s traversal across 1280px (>= 5s elementary read pacing)
    maxScrollSpeed: 268,
    nitroSpeedBoost: 135,
    nitroDuration: 4.5,
    feverThreshold: 4,
    maxLives: 4,
    wordsPerMission: 4,         // 4 correct words complete a Mattra Mission & trigger Boss/Next Zone
    bossHitsToBreak: 3,         // 3 correct Mattra hits shatter Boss Shield!

    // 3 Scenic Thai Biomes (3-Act Adventure Pacing)
    biomes: [
      {
        id: 'dawn',
        name: 'ด่าน 1 · อรุณรุ่งทุ่งคำไผ่',
        subtitle: 'Golden Rice Terraces & Wat',
        bgKey: 'bg_dawn',
        roadTop: '#334155',
        roadBody: '#1e293b',
        curbA: '#ef4444',
        curbB: '#f8fafc',
        stripe: '#fde047',
        grassTop: '#4ade80',
        grassMid: '#16a34a',
        earth: '#713f12',
        ambientCol: '#fef08a',
        skyTint: 'rgba(254, 240, 138, 0.09)',
        bossName: 'รถบรรทุกยักษ์สะกดผิด Mk-I'
      },
      {
        id: 'sunset',
        name: 'ด่าน 2 · สนธยาดอยสูง',
        subtitle: 'Crimson Mountain Pass & Lanterns',
        bgKey: 'bg_sunset',
        roadTop: '#312e81',
        roadBody: '#1e1b4b',
        curbA: '#f97316',
        curbB: '#fef3c7',
        stripe: '#fbbf24',
        grassTop: '#fb7185',
        grassMid: '#881337',
        earth: '#3b0764',
        ambientCol: '#fed7aa',
        skyTint: 'rgba(251, 146, 60, 0.10)',
        bossName: 'เจ้าจอมสลับมาตรา Mk-II'
      },
      {
        id: 'night',
        name: 'ด่าน 3 · อ่าวครามราตรี',
        subtitle: 'Sapphire Coastal Neon Highway',
        bgKey: 'bg_night',
        roadTop: '#0f172a',
        roadBody: '#020617',
        curbA: '#22d3ee',
        curbB: '#e0f2fe',
        stripe: '#38bdf8',
        grassTop: '#06b6d4',
        grassMid: '#0e7490',
        earth: '#082f49',
        ambientCol: '#67e8f9',
        skyTint: 'rgba(34, 211, 238, 0.08)',
        bossName: 'จักรพรรดิอักษรเพี้ยน Mk-III'
      }
    ],

    // 3 Selectable Sportbike Skins (Cloud Saved!)
    skins: [
      { id: 'red', label: 'แดงคำไผ่ #1', asset: 'hero_moto_red', swatch: '#ef4444', ring: '#facc15' },
      { id: 'aqua', label: 'ฟ้าอันดามัน', asset: 'hero_moto_aqua', swatch: '#0ea5e9', ring: '#fde047' },
      { id: 'emerald', label: 'มรกตพญานาค', asset: 'hero_moto_emerald', swatch: '#10b981', ring: '#fbbf24' }
    ],

    // Grade Tiers
    grades: [
      { id: 'p12', label: 'ป.1–ป.2', desc: 'ตัวสะกดตรงมาตรา', maxDiff: 1 },
      { id: 'p34', label: 'ป.3–ป.4', desc: 'ตรง & ไม่ตรงมาตรา', maxDiff: 2 },
      { id: 'p56', label: 'ป.5–ป.6', desc: 'ครบทุกมาตราขั้นเทพ', maxDiff: 3 }
    ]
  };

  global.MOTO_CONFIG = MOTO_CONFIG;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MOTO_CONFIG;
  }
})(typeof window !== 'undefined' ? window : globalThis);
