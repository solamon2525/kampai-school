/* config.js — พารามิเตอร์ & แคตตาล็อก Math Runner v5.2 (Hi-Bit Chibi Character & 14-Action Overhaul) */
window.GAME_CONFIG = {
  SLUG: 'math-runner',
  TITLE: 'Math Runner: วิ่งสู้สูตรคูณ',
  VERSION: '5.2.0',

  // Curriculum metadata (สพฐ. คณิตศาสตร์ ประถมศึกษา ป.1–ป.6)
  GRADE_LEVELS: ['ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'],
  INDICATORS: [
    'ค 1.1 ป.1/4',
    'ค 1.1 ป.2/5',
    'ค 1.1 ป.3/6',
    'ค 1.1 ป.4/7',
    'ค 1.1 ป.5/4',
    'ค 1.1 ป.6/11',
  ],

  // Audio v2
  BGM_PRESET: 'adventure',

  // 3-Act Pacing Tiers (Warm-up -> Flow/Fever -> Climax)
  PACING_ACTS: [
    { act: 1, name: 'วอร์มอัพ', speedMul: 0.92, bgmIntensity: 0.45 },
    { act: 2, name: 'ผจญภัยเต็มสปีด', speedMul: 1.0, bgmIntensity: 0.68 },
    { act: 3, name: 'เส้นชัยสายฟ้า', speedMul: 1.08, bgmIntensity: 0.90 },
  ],

  // Core Gameplay Balance
  LIVES: 5,
  MAX_LIVES: 8,
  TIME_SECONDS: 60,

  // Safe Pacing & Cognitive Window (>= 5.5s even on 360x800 narrow phones)
  BLOCK_START_SPEED: 2.8,
  BLOCK_MAX_SPEED: 3.8,
  SPEED_RAMP: 0.15,
  READ_WINDOW_FRAMES: 372,
  MIN_READ_WINDOW_SEC: 5.5,
  NARROW_VIEWPORT_BREAKPOINT: 520,
  NARROW_MAX_CHOICES: 2,

  // Jump feel (Coyote time + Jump buffer)
  COYOTE_TIME_SEC: 0.1,
  JUMP_BUFFER_SEC: 0.12,
  JUMP_VELOCITY: 470,
  GRAVITY: 1450,

  // Mastery Loop & Fever
  FEVER_THRESHOLD: 4,
  MAX_RETRIES: 2,
  EXPLAIN_MS: 2200,

  // Scoring & Stars
  CORRECT_POINTS: 10,
  WRONG_PENALTY: 0,
  STAR_THRESHOLDS: [80, 200, 400],

  // Difficulty Presets (match Godot MathDirector)
  DIFF: {
    very_easy: { label: 'ง่ายมาก', desc: 'ป.1–ป.2 · ตอบผิดไม่เสียหัวใจ', tierMode: 'fixed1', speedMul: 0.85, monsterMul: 0, equationChance: 0, wrongLosesHeart: false },
    easy: { label: 'ง่าย', desc: 'ป.3–ป.4 · สมดุลทุกด่าน', tierMode: 'score', speedMul: 1.0, monsterMul: 0.8, equationChance: 0, wrongLosesHeart: true },
    hard: { label: 'ยาก', desc: 'ป.5–ป.6 · มีสมการ ? + ร้อยละ/เศษส่วน', tierMode: 'boost', speedMul: 1.15, monsterMul: 1.2, equationChance: 0.35, wrongLosesHeart: true },
  },

  // Competitive / Versus
  ENABLE_ONLINE: true,
  ONLINE_DURATION: 60,

  // 5 Play Modes (+ Rival toggle inside local_2p & KampaiVersus Online)
  MODES: [
    { id: 'adventure', name: 'ผจญภัย 6 ด่าน', desc: 'ลุย 6 ชีวนิเวศ ปราบบอสครบทุกดินแดน', lives: 5, icon: 'map' },
    { id: 'endless', name: 'ไร้สิ้นสุด', desc: 'วิ่งทำคะแนนสูงสุด วนด่านต่อเนื่อง', lives: 5, icon: 'infinity' },
    { id: 'time_attack', name: 'แข่งเวลา 60 วิ', desc: 'เก็บแต้มให้ได้มากที่สุดภายใน 60 วินาที', lives: 5, icon: 'clock' },
    { id: 'boss_rush', name: 'บอสรัช 6 บอส', desc: 'ดวลบอสทั้ง 6 ตัวติดต่อกันแบบเข้มข้น', lives: 5, icon: 'crown' },
    { id: 'local_2p', name: 'เล่น 2 คน (เครื่องนี้)', desc: 'ชวนเพื่อนหรือ P2 วิ่งพร้อมกันบนจอเดียว', lives: 5, icon: 'users' },
  ],

  GRADE_FILTERS: [
    { id: 'auto', label: 'อัตโนมัติ (ตามระดับความยาก)' },
    { id: 'p1_p2', label: 'ป.1–ป.2 (พื้นฐาน)' },
    { id: 'p3_p4', label: 'ป.3–ป.4 (กลาง)' },
    { id: 'p5_p6', label: 'ป.5–ป.6 (รวมร้อยละ/เศษส่วน)' },
  ],

  MATH_MODES: [
    { id: 'mixed', label: 'ผสม', symbol: 'Mix' },
    { id: 'add', label: 'บวก', symbol: '+' },
    { id: 'sub', label: 'ลบ', symbol: '−' },
    { id: 'mul', label: 'คูณ', symbol: '×' },
    { id: 'div', label: 'หาร', symbol: '÷' },
  ],

  // 6 Heroes (synced verbatim with godot-projects/math-runner/data/heroes.json)
  HEROES: [
    {
      id: 'kla_sprinter',
      name_th: 'ต้นกล้านักวิ่ง',
      role_th: 'สายสปีดเปลี่ยนเลนไว',
      portrait: 'portraits/kla_sprinter.png',
      starter: true,
      unlock_cost: 0,
      color: '#38bdf8',
      accent: '#e0f2fe',
      lane_speed_mult: 1.15,
      dash_cd_mult: 1.0,
      dash_dist_mult: 1.0,
      jump_height_mult: 1.0,
      fast_fall_shockwave: false,
      starting_barrier: 0,
      pickup_radius_mult: 1.0,
      fever_bonus_sec: 0.0,
      has_air_glide: false,
      boss_score_mult: 1.0,
      stats: { speed: 9, dash: 6, jump: 6, shield: 5, magnet: 6 },
    },
    {
      id: 'volt_fox',
      name_th: 'จิ้งจอกสายฟ้า',
      role_th: 'พุ่งแดชเร็วและไกล',
      portrait: 'portraits/volt_fox.png',
      starter: true,
      unlock_cost: 0,
      color: '#facc15',
      accent: '#fef08a',
      lane_speed_mult: 1.0,
      dash_cd_mult: 0.80,
      dash_dist_mult: 1.12,
      jump_height_mult: 1.0,
      fast_fall_shockwave: false,
      starting_barrier: 0,
      pickup_radius_mult: 1.0,
      fever_bonus_sec: 0.0,
      has_air_glide: false,
      boss_score_mult: 1.0,
      stats: { speed: 7, dash: 10, jump: 6, shield: 4, magnet: 5 },
    },
    {
      id: 'hop_frog',
      name_th: 'กบสปริงเด้ง',
      role_th: 'กระโดดสูง ทุบพื้นแตกกระจาย',
      portrait: 'portraits/hop_frog.png',
      starter: true,
      unlock_cost: 0,
      color: '#4ade80',
      accent: '#dcfce7',
      lane_speed_mult: 1.0,
      dash_cd_mult: 1.0,
      dash_dist_mult: 1.0,
      jump_height_mult: 1.12,
      fast_fall_shockwave: true,
      starting_barrier: 0,
      pickup_radius_mult: 1.0,
      fever_bonus_sec: 0.0,
      has_air_glide: false,
      boss_score_mult: 1.0,
      stats: { speed: 6, dash: 6, jump: 10, shield: 5, magnet: 5 },
    },
    {
      id: 'aegis_knight',
      name_th: 'อัศวินโล่แก้ว',
      role_th: 'เริ่มด่านพร้อมเกราะป้องกัน 1 ชั้น',
      portrait: 'portraits/aegis_knight.png',
      starter: false,
      unlock_cost: 120,
      color: '#818cf8',
      accent: '#e0e7ff',
      lane_speed_mult: 1.0,
      dash_cd_mult: 1.0,
      dash_dist_mult: 1.0,
      jump_height_mult: 1.0,
      fast_fall_shockwave: false,
      starting_barrier: 1,
      pickup_radius_mult: 1.0,
      fever_bonus_sec: 0.0,
      has_air_glide: false,
      boss_score_mult: 1.0,
      stats: { speed: 5, dash: 6, jump: 6, shield: 10, magnet: 5 },
    },
    {
      id: 'magnet_mage',
      name_th: 'จอมเวทแม่เหล็ก',
      role_th: 'ดูดเหรียญกว้าง ฟีเวอร์นานขึ้น',
      portrait: 'portraits/magnet_mage.png',
      starter: false,
      unlock_cost: 220,
      color: '#e879f9',
      accent: '#fae8ff',
      lane_speed_mult: 1.0,
      dash_cd_mult: 1.0,
      dash_dist_mult: 1.0,
      jump_height_mult: 1.0,
      fast_fall_shockwave: false,
      starting_barrier: 0,
      pickup_radius_mult: 1.45,
      fever_bonus_sec: 2.5,
      has_air_glide: false,
      boss_score_mult: 1.0,
      stats: { speed: 6, dash: 5, jump: 5, shield: 6, magnet: 10 },
    },
    {
      id: 'astro_kid',
      name_th: 'นักบินอวกาศจิ๋ว',
      role_th: 'ร่อนกลางอากาศ โบนัสคะแนนบอส +15%',
      portrait: 'portraits/astro_kid.png',
      starter: false,
      unlock_cost: 350,
      color: '#fb923c',
      accent: '#ffedd5',
      lane_speed_mult: 1.0,
      dash_cd_mult: 1.0,
      dash_dist_mult: 1.0,
      jump_height_mult: 1.0,
      fast_fall_shockwave: false,
      starting_barrier: 0,
      pickup_radius_mult: 1.0,
      fever_bonus_sec: 0.0,
      has_air_glide: true,
      boss_score_mult: 1.15,
      stats: { speed: 7, dash: 7, jump: 9, shield: 5, magnet: 7 },
    },
  ],

  // 6 Biomes (synced verbatim with godot-projects/math-runner/data/biomes.json)
  BIOMES: [
    { id: 'windmill_meadow', index: 0, name_th: 'ทุ่งกังหันสายลม', mechanic_th: 'ลมหนุนเร่งจังหวะ', color: '#84cc16', sky: '#38bdf8', boss_id: 'gale_mill_guardian', hazards: ['hay_bale', 'windmill_beam'] },
    { id: 'luminous_mushroom', index: 1, name_th: 'ป่าเห็ดเรืองแสง', mechanic_th: 'เห็ดสปริงเด้งข้ามคาน', color: '#2dd4bf', sky: '#312e81', boss_id: 'mycelium_math_king', hazards: ['spore_trampoline', 'hanging_vine'] },
    { id: 'sun_pyramid', index: 2, name_th: 'ทะเลทรายพีระมิด', mechanic_th: 'ทรายดูดชะลอ + เสาทุบได้', color: '#f59e0b', sky: '#fde68a', boss_id: 'sphinx_of_equations', hazards: ['quicksand_pit', 'sandstone_pillar'] },
    { id: 'crystal_glacier', index: 3, name_th: 'แดนหิมะผลึกแก้ว', mechanic_th: 'พื้นน้ำแข็งลื่นเปลี่ยนเลนไว', color: '#38bdf8', sky: '#e0f2fe', boss_id: 'glacier_yeti', hazards: ['icicle_overhang', 'frozen_crate'] },
    { id: 'molten_caldera', index: 4, name_th: 'ภูเขาไฟหลอมทอง', mechanic_th: 'ปล่องแมกมาพร้อมสัญญาณเตือน 1.2 วิ', color: '#f97316', sky: '#991b1b', boss_id: 'caldera_drake', hazards: ['magma_vent', 'ember_bar'] },
    { id: 'starlight_cosmos', index: 5, name_th: 'ห้วงอวกาศดวงดาว', mechanic_th: 'แรงโน้มถ่วงต่ำลอยตัวนาน', color: '#a855f7', sky: '#172554', boss_id: 'chrono_star_emperor', hazards: ['laser_gate', 'meteor_roller'] },
  ],

  // 6 Bosses (synced verbatim with godot-projects/math-runner/data/bosses.json)
  BOSSES: [
    { id: 'gale_mill_guardian', name_th: 'ผู้พิทักษ์กังหันลม', biome_id: 'windmill_meadow', shield_layers: 3, score_reward: 200, star_reward: 25, color: '#facc15', force_equation_phase2: false, note_th: 'กลิ้งถังลม (กระโดด) · คานลม (สไลด์)' },
    { id: 'mycelium_math_king', name_th: 'ราชาเห็ดคำนวณ', biome_id: 'luminous_mushroom', shield_layers: 3, score_reward: 240, star_reward: 30, color: '#c084fc', force_equation_phase2: false, note_th: 'คลื่นสปอร์ (กระโดด) · ม่านเถาวัลย์ (สไลด์)' },
    { id: 'sphinx_of_equations', name_th: 'สฟิงซ์ปริศนาสมการ', biome_id: 'sun_pyramid', shield_layers: 3, score_reward: 280, star_reward: 35, color: '#fbbf24', force_equation_phase2: true, note_th: 'บล็อกทราย (แดชทำลายได้) · เฟส 2 สมการ ?' },
    { id: 'glacier_yeti', name_th: 'เยติผลึกน้ำแข็ง', biome_id: 'crystal_glacier', shield_layers: 3, score_reward: 320, star_reward: 40, color: '#38bdf8', force_equation_phase2: false, note_th: 'ลูกหิมะกลิ้ง (กระโดด) · ม่านน้ำแข็ง (สไลด์)' },
    { id: 'caldera_drake', name_th: 'มังกรภูเขาไฟหลอมทอง', biome_id: 'molten_caldera', shield_layers: 3, score_reward: 360, star_reward: 45, color: '#fb7185', force_equation_phase2: true, note_th: 'คลื่นแมกมา (กระโดด) · เฟส 2 สมการ ?' },
    { id: 'chrono_star_emperor', name_th: 'จักรพรรดิดาราเวลา', biome_id: 'starlight_cosmos', shield_layers: 4, score_reward: 500, star_reward: 65, color: '#fde047', force_equation_phase2: true, note_th: 'บอสใหญ่ 4 เกราะ · เลเซอร์กวาด & อุกกาบาต' },
  ],

  // 12 Hazards (synced verbatim with godot-projects/math-runner/data/obstacles.json)
  HAZARDS: [
    { id: 'hay_bale', name_th: 'กองฟางทอง', biome_id: 'windmill_meadow', counter_action: 'jump', beneficial: false, color: '#eab308' },
    { id: 'windmill_beam', name_th: 'คานกังหันลม', biome_id: 'windmill_meadow', counter_action: 'slide', beneficial: false, color: '#b45309' },
    { id: 'spore_trampoline', name_th: 'เห็ดเด้งเรืองแสง', biome_id: 'luminous_mushroom', counter_action: 'bounce', beneficial: true, color: '#2dd4bf' },
    { id: 'hanging_vine', name_th: 'เถาวัลย์ห้อย', biome_id: 'luminous_mushroom', counter_action: 'slide', beneficial: false, color: '#10b981' },
    { id: 'quicksand_pit', name_th: 'บ่อทรายดูด', biome_id: 'sun_pyramid', counter_action: 'jump', beneficial: false, color: '#92400e' },
    { id: 'sandstone_pillar', name_th: 'เสาหินทราย', biome_id: 'sun_pyramid', counter_action: 'dash', beneficial: false, color: '#fbbf24' },
    { id: 'icicle_overhang', name_th: 'แท่งน้ำแข็งห้อย', biome_id: 'crystal_glacier', counter_action: 'slide', beneficial: false, color: '#e0f2fe' },
    { id: 'frozen_crate', name_th: 'กล่องผลึกน้ำแข็ง', biome_id: 'crystal_glacier', counter_action: 'dash', beneficial: false, color: '#67e8f9' },
    { id: 'magma_vent', name_th: 'ปล่องแมกมาพุ่ง', biome_id: 'molten_caldera', counter_action: 'jump', beneficial: false, color: '#ef4444' },
    { id: 'ember_bar', name_th: 'คานถ่านไฟร้อน', biome_id: 'molten_caldera', counter_action: 'slide', beneficial: false, color: '#f97316' },
    { id: 'laser_gate', name_th: 'ประตูเลเซอร์ดวงดาว', biome_id: 'starlight_cosmos', counter_action: 'slide', beneficial: false, color: '#f43f5e' },
    { id: 'meteor_roller', name_th: 'อุกกาบาตกลิ้ง', biome_id: 'starlight_cosmos', counter_action: 'jump', beneficial: false, color: '#a855f7' },
  ],

  // 6 Refundable Runner Workshop Upgrades (synced verbatim with upgrades.json)
  UPGRADES: [
    { id: 'starting_heart', name_th: 'หัวใจเริ่มต้น', desc_th: 'เพิ่มหัวใจเริ่มต้น +1 ดวงต่อระดับ', max_level: 3, costs: [30, 70, 130], bonus_key: 'starting_heart', per_level: 1.0, unit: 'ดวง', competitive_disabled: true },
    { id: 'dash_cooldown', name_th: 'คูลดาวน์พุ่งไวขึ้น', desc_th: 'ลดคูลดาวน์พุ่งแดช −8% ต่อระดับ', max_level: 3, costs: [35, 75, 140], bonus_key: 'dash_cooldown', per_level: 0.08, unit: '×100%', competitive_disabled: true },
    { id: 'coin_magnet_range', name_th: 'ระยะดูดเหรียญ', desc_th: 'ขยายรัศมีดูดเหรียญ +20% ต่อระดับ', max_level: 3, costs: [25, 60, 120], bonus_key: 'coin_magnet_range', per_level: 0.20, unit: '×100%', competitive_disabled: true },
    { id: 'shield_recharge', name_th: 'ชาร์จเกราะเร็วขึ้น', desc_th: 'ตอบถูกครบ 5/4/3 ข้อ ฟื้นเกราะ +1 ชั้น (สูงสุด 2 ชั้น)', max_level: 3, costs: [40, 85, 150], bonus_key: 'shield_recharge', per_level: 0.15, unit: '×100%', competitive_disabled: true },
    { id: 'fever_duration', name_th: 'ฟีเวอร์อยู่นานขึ้น', desc_th: 'เพิ่มเวลาฟีเวอร์ & บัฟ +1.5 วินาทีต่อระดับ', max_level: 3, costs: [35, 80, 145], bonus_key: 'fever_duration', per_level: 1.5, unit: 'วิ', competitive_disabled: true },
    { id: 'star_bonus', name_th: 'โบนัสดาวนักวิ่ง', desc_th: 'รับดาวนักวิ่งจากบอสเพิ่ม +12% ต่อระดับ', max_level: 3, costs: [45, 95, 170], bonus_key: 'star_bonus', per_level: 0.12, unit: '×100%', competitive_disabled: true },
  ],

  // 4 Operator Synergies (synced verbatim with powerups.json)
  SYNERGIES: [
    { id: 'heart_spark', op: '+', name_th: 'ประกายหัวใจ', effect_th: 'ตอบ + ติดกัน 2 ข้อ: ฟื้นหัวใจ 1 ดวง หรือเพิ่มเกราะป้องกัน', color: '#f43f5e' },
    { id: 'obstacle_cutter', op: '−', name_th: 'ดาบตัดอุปสรรค', effect_th: 'ตอบ − ติดกัน 2 ข้อ: ล้างสิ่งกีดขวางทั้งสนามทันที', color: '#38bdf8' },
    { id: 'score_surge', op: '×', name_th: 'คลื่นคะแนนทวีคูณ', effect_th: 'ตอบ × ติดกัน 2 ข้อ: คะแนนคูณ 2 นาน 4 วินาที', color: '#facc15' },
    { id: 'chrono_lens', op: '÷', name_th: 'เลนส์ชะลอเวลา', effect_th: 'ตอบ ÷ ติดกัน 2 ข้อ: ชะลอความเร็วสนามนาน 4 วินาที', color: '#2dd4bf' },
  ],

  DEFAULT_BINDINGS: {
    p1: {
      up: { type: 'keyboard', key: 'ArrowUp', code: 'ArrowUp', label: '▲ Up' },
      down: { type: 'keyboard', key: 'ArrowDown', code: 'ArrowDown', label: '▼ Down' },
      jump: { type: 'keyboard', key: ' ', code: 'Space', label: 'Space' },
      slide: { type: 'keyboard', key: 'ArrowLeft', code: 'ArrowLeft', label: '◀ Left' },
      dash: { type: 'keyboard', key: 'ArrowRight', code: 'ArrowRight', label: '▶ Right' },
    },
    p2: {
      up: { type: 'keyboard', key: 'w', code: 'KeyW', label: 'W' },
      down: { type: 'keyboard', key: 's', code: 'KeyS', label: 'S' },
      jump: { type: 'keyboard', key: 'Shift', code: 'ShiftLeft', label: 'L-Shift' },
      slide: { type: 'keyboard', key: 'a', code: 'KeyA', label: 'A' },
      dash: { type: 'keyboard', key: 'd', code: 'KeyD', label: 'D' },
    },
  },
};
