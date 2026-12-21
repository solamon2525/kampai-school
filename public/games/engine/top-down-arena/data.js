/* Top-Down Arena Default Curriculum Dataset — plain script IIFE */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);

  root.GAME_DATA = {
    title: 'อารีน่าพิชิตโจทย์ — คณิตคิดไว',
    items: [
      { id: 'tda-1', prompt: '7 + 5 = ?', options: ['11', '12', '13'], answer: '12', difficulty: 1, explain: '7 บวก 3 ได้ 10 แล้วบวกอีก 2 เป็น 12' },
      { id: 'tda-2', prompt: '15 − 6 = ?', options: ['8', '9', '10'], answer: '9', difficulty: 1, explain: 'นับเพิ่มจาก 6 ไปถึง 15 ได้ 9' },
      { id: 'tda-3', prompt: '6 × 3 = ?', options: ['16', '18', '21'], answer: '18', difficulty: 1, explain: '6 บวกกัน 3 ครั้งเท่ากับ 18' },
      { id: 'tda-4', prompt: '24 ÷ 4 = ?', options: ['5', '6', '7'], answer: '6', difficulty: 2, explain: '4 × 6 = 24 ดังนั้น 24 ÷ 4 = 6' },
      { id: 'tda-5', prompt: '9 × 4 = ?', options: ['32', '36', '40'], answer: '36', difficulty: 2, explain: '9 × 4 เท่ากับ (10 × 4) − 4 = 36' },
      { id: 'tda-6', prompt: '45 + 27 = ?', options: ['62', '72', '82'], answer: '72', difficulty: 2, explain: '40+20 = 60 และ 5+7 = 12 รวมเป็น 72' },
      { id: 'tda-7', prompt: '81 − 34 = ?', options: ['47', '49', '57'], answer: '47', difficulty: 2, explain: '81 − 30 = 51 แล้วลบอีก 4 ได้ 47' },
      { id: 'tda-8', prompt: '7 × 8 = ?', options: ['54', '56', '64'], answer: '56', difficulty: 3, explain: 'จำคู่สูตรคูณ 7 × 8 = 56 (เรียง 5-6-7-8)' },
      { id: 'tda-9', prompt: '96 ÷ 8 = ?', options: ['11', '12', '13'], answer: '12', difficulty: 3, explain: '8 × 10 = 80 เหลือ 16 = 8 × 2 รวมได้ 12' },
      { id: 'tda-10', prompt: '(6 × 5) + 14 = ?', options: ['40', '44', '48'], answer: '44', difficulty: 3, explain: 'คูณก่อน: 6 × 5 = 30 แล้วบวก 14 เป็น 44' },
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
