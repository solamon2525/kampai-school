/* config.js — Waste Sort (แยกขยะ 4 ถัง) Conveyor-Belt Sorting Factory */
window.GAME_CONFIG = {
  SLUG: 'waste-sort',
  TITLE: 'แยกขยะ 4 ถัง',
  SUBTITLE: 'แยกขยะมาตรฐานกรมควบคุมมลพิษ 80 ชนิดบนสายพานโรงงานคัดแยก!',

  // Curriculum metadata (สพฐ. การงานอาชีพ & วิทยาศาสตร์ ป.4–6)
  GRADE_LEVELS: ['ป.4', 'ป.5', 'ป.6'],
  INDICATORS: ['ง 1.1 ป.4/1', 'ง 1.1 ป.5/2', 'ง 1.1 ป.6/1', 'ว 2.1 ป.6/1'],

  // Audio v2
  BGM_PRESET: 'playful',

  // 3-Act Conveyor Pacing Tiers (GUARANTEED >= 5000ms reading window in every act!)
  PACING_ACTS: [
    { act: 1, name: 'สายพานเริ่มต้น', beltMs: 7600, bgmIntensity: 0.45 },
    { act: 2, name: 'โรงงานเร่งสปีด', beltMs: 6400, bgmIntensity: 0.68 },
    { act: 3, name: 'ชั่วโมงเร่งด่วน!', beltMs: 5400, bgmIntensity: 0.88 },
  ],

  // Gameplay balance
  DURATION_SEC: 60,
  ROUND_SIZE: 24,
  LIVES: 3,
  MAX_RETRIES: 2,
  FEVER_THRESHOLD: 4,
  EXPLAIN_MS: 2100, // >= 1800ms concise disposal-rule explanation on wrong bin
};
