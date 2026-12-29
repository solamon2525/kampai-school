/* data.js — คลังข้อมูล Math Survivors v7.0: 7 อาชีพ, 24 มอนสเตอร์, 6 Affix, 4 บอสสุดอึด, 15 Relic, 8 อาวุธ, 10 PowerUp */
window.GAME_DATA = {
  TIPS: [
    'v7.0 ใหม่! หน้าจอ Royal-Gothic 6+6 ช่อง + แถบ EXP เต็มขอบบน + คัมภีร์ผสมอาวุธใน Pause + คืนแต้ม PowerUp ฟรี 100%!',
    'สกิลดรอปลงพื้น 3 ชิ้นเดินชนเลือกได้ทันทีแบบ Zero-Pause (ชน 1 ชิ้น อีก 2 ชิ้นจะหายไป) + กด R เพื่อรีสกิลบนพื้น!',
    'มีตัวจับเวลาวิ่งตอบโจทย์ (14–18 วิ) ไม่ตอบทันถือว่าตอบผิด! ตอบผิด = มอนอึดขึ้น + งดดรอปของจนกว่าจะตอบถูก!',
    '1P: WASD/ลูกศร + Space พุ่ง + R รีสกิลบนพื้น | 2P: P1 (WASD+Space) · P2 (ลูกศร+Enter)'
  ],

  HEROES: [
    { id: 'mage', name: 'จอมเวทดาวฤกษ์', icon: '✨', starter: true, weapon: '✨ บอลเวทประกายดาว', vit: 4, spd: 5, atk: 3, mag: 8, agi: 5, trait: 'Arcane Mastery: บอลเวทติดตาม + ดาวแตกกระจาย + ฝนดาวตกสมการ', unlockText: 'เริ่มต้น (ปลดล็อกแล้ว)' },
    { id: 'knight', name: 'อัศวินโล่พาย', icon: '🛡️', starter: true, weapon: '🗡️ ฟันดาบคลื่นแสง', vit: 8, spd: 4, atk: 7, mag: 2, agi: 4, trait: 'Vanguard Mastery: ฟันดาบกว้าง 180° + ปัดกระสุนบอส + เกราะบล็อกรีไว 4 วิ', unlockText: 'เริ่มต้น (ปลดล็อกแล้ว)' },
    { id: 'ranger', name: 'พรานความเร็ว', icon: '🏹', starter: true, weapon: '🏹 ยิงธนูพายุ', vit: 3, spd: 8, atk: 6, mag: 1, agi: 7, trait: 'Marksman Mastery: ธนูแฝด 3–5 ดอก + คริติคอล ×1.8 + Dash ยิงรอบตัว', unlockText: 'เริ่มต้น (ปลดล็อกแล้ว)' },
    { id: 'inventor', name: 'นักประดิษฐ์สายฟ้า', icon: '⚡', starter: false, weapon: '⚡ ปืนอาร์คสายฟ้า', vit: 3, spd: 6, atk: 3, mag: 7, agi: 6, trait: 'Tinker Mastery: สายฟ้าชิ่ง + เสาเทสลาคู่ + คลื่นช็อตวงกว้าง', unlockText: 'ตอบลูกแก้วถูกสะสมครบ 15 ข้อ' },
    { id: 'alchemist', name: 'หมอยาพฤกษา', icon: '💚', starter: false, weapon: '🧪 ปาขวดยาพฤกษา', vit: 6, spd: 5, atk: 2, mag: 7, agi: 5, trait: 'Botany Mastery: ปาขวดยา 3 ขวด + บ่อกรดพิษกว้าง + ฮีลตัวเองและเพื่อน', unlockText: 'ผ่านองก์ 1 โดย HP เหลือ ≥ 50%' },
    { id: 'berserker', name: 'นักรบคลั่งสมการ', icon: '⚔️', starter: false, weapon: '🔥 กวาดดาบใหญ่คลั่ง', vit: 6, spd: 5, atk: 9, mag: 1, agi: 4, trait: 'Berserk Mastery: กวาดดาบยักษ์ 360° + ดูดเลือดทุก 8 ตัว + คลื่นเพลิง', unlockText: 'โค่นบอสสะสมครบ 2 ตัว' },
    { id: 'chronomancer', name: 'ปราชญ์กาลเวลา', icon: '🌌', starter: false, weapon: '⏳ คลื่นวงแหวนเวลา', vit: 4, spd: 5, atk: 2, mag: 8, agi: 6, trait: 'Chrono Mastery: วงแหวนเวลาระเบิด 2 ชั้น + แช่แข็ง -65% + เร่งคูลดาวน์ทั้งทีม', unlockText: 'เอาชีวิตรอดชนะครบ 3 องก์ 1 ครั้ง' }
  ],

  WEAPONS: {
    wand: { id: 'wand', name: 'คทาประกายดาวเสริม', icon: '✨', maxLv: 5, pair: '⏱️ นาฬิกาความเร็ว', evoName: '🌟 ฝนดาวตกจักรวาล', desc: ['ยิงลำแสงดาวเสริมอัตโนมัติ', 'ยิงเพิ่ม 2 นัดต่อชุด', 'ดาเมจ +35% ยิงไวขึ้น', 'ยิงกระจาย 3 นัด เจาะทะลุ', 'ดาวตก 4 นัด (พร้อม Evo)'] },
    orbs: { id: 'orbs', name: 'วงแหวนพาย (π)', icon: '🛡️', maxLv: 5, pair: '❤️ หัวใจศิลา', evoName: '☀️ โล่สุริยะอมตะ', desc: ['ลูกแก้วโล่ 2 ดวงหมุนรอบตัว', 'เพิ่มเป็น 3 ดวง หมุนไวขึ้น', 'ขยายรัศมี + ดาเมจ +30%', 'เพิ่มเป็น 4 ดวง กวาดรอบทิศ', 'วงแหวน 5 ดวง (พร้อม Evo)'] },
    lightning: { id: 'lightning', name: 'สายฟ้าเสริมสมการ', icon: '⚡', maxLv: 5, pair: '🧲 แม่เหล็กเพชร EXP', evoName: '🌩️ พายุแม่เหล็กไฟฟ้า', desc: ['ฟาดสายฟ้าชิ่งศัตรู 2 ตัว', 'ชิ่ง 3 ตัว + คูลดาวน์ไวขึ้น', 'ดาเมจ +40% ระยะกว้างขึ้น', 'ชิ่ง 4 ตัว พร้อมประกายไฟ', 'สายฟ้าชิ่ง 6 ตัว (พร้อม Evo)'] },
    boomerang: { id: 'boomerang', name: 'จักรเศษส่วน', icon: '🌀', maxLv: 5, pair: '👟 รองเท้าลมกรด', evoName: '💫 กงจักรเวลา', desc: ['ขว้างจักรพุ่งทะลุย้อนกลับ', 'เพิ่มขนาด + ขว้าง 2 ทิศ', 'ความเร็วและดาเมจ +35%', 'ขว้าง 3 แฉก กวาดหน้า-หลัง', 'จักรสุริยะ 4 ทิศ (พร้อม Evo)'] },
    nova: { id: 'nova', name: 'คลื่นระเบิดคูณสิบ', icon: '💥', maxLv: 5, pair: '⏱️ นาฬิกาความเร็ว', evoName: '☄️ คลื่นซูเปอร์โนวา', desc: ['คลื่นวงเวทผลักศัตรูรอบตัว', 'รัศมีระเบิดกว้างขึ้น +25%', 'คูลดาวน์สั้นลง 20%', 'ดาเมจ +45% รัศมีกว้างมาก', 'คลื่นคูณร้อย (พร้อม Evo)'] },
    fraction_beam: { id: 'fraction_beam', name: 'เลเซอร์เศษส่วน', icon: '🔦', maxLv: 5, pair: '⏱️ นาฬิกาความเร็ว', evoName: '🌈 ลำแสงอนันต์', desc: ['ยิงเลเซอร์เจาะทะลุแนวตรง', 'ลำแสงกว้างและแรง +30%', 'เจาะโล่อัศวิน + คูลดาวน์ไว', 'ยิงลำแสงคู่หน้า-หลัง', 'ลำแสงเข้มข้นสูง (พร้อม Evo)'] },
    matrix_mine: { id: 'matrix_mine', name: 'กับดักเมทริกซ์', icon: '💣', maxLv: 5, pair: '❤️ หัวใจศิลา', evoName: '🌋 สนามทุ่นระเบิดสมการ', desc: ['วางทุ่นระเบิดสมการบนพื้น', 'วางทีละ 2 ลูก + รัศมีกว้าง', 'ดาเมจ +40% + สตั๊นศัตรู', 'วางพร้อมกันได้ 5 ลูก', 'ทุ่นแรงสูง (พร้อม Evo)'] },
    prism_turret: { id: 'prism_turret', name: 'ปริซึมสะท้อนแสง', icon: '🔺', maxLv: 5, pair: '🧲 แม่เหล็กเพชร EXP', evoName: '🛰️ ดาวเทียมเรขาคณิต', desc: ['เรียกปริซึมลอยตามตัวยิงชิ่ง', 'ยิงไวขึ้น + ชิ่ง 2 เป้าหมาย', 'ดาเมจ +35% ระยะไกลขึ้น', 'เพิ่มเป็น 2 ปริซึมรอบตัว', 'ปริซึมกำลังสูง (พร้อม Evo)'] }
  },

  PASSIVES: {
    haste: { id: 'haste', name: 'นาฬิกาความเร็ว', icon: '⏱️', maxLv: 4, desc: 'ลดเวลาคูลดาวน์ทุกอาวุธลงอีก 12%' },
    boots: { id: 'boots', name: 'รองเท้าลมกรด', icon: '👟', maxLv: 4, desc: 'วิ่งหลบฝูงมอนสเตอร์เร็วขึ้น +14%' },
    magnet: { id: 'magnet', name: 'แม่เหล็กเพชร EXP', icon: '🧲', maxLv: 4, desc: 'ระยะดูดเพชร EXP กว้างขึ้น +45%' },
    vitality: { id: 'vitality', name: 'หัวใจศิลา', icon: '❤️', maxLv: 4, desc: 'เพิ่ม Max HP +25 และฟื้นฟูทันที +30 HP' }
  },

  MONSTERS: [
    { id: 'slime', family: 'ฝูงจู่โจม', icon: '💧', tag: '+', name: 'สไลม์บวกเลข', tip: 'กระโดดพุ่งเป็นจังหวะ เก็บง่ายด้วยอาวุธวงกว้าง' },
    { id: 'mitosis_slime', family: 'ฝูงจู่โจม', icon: '🟢', tag: '÷2', name: 'สไลม์แบ่งภาค ÷2', tip: 'ตายแล้วแตกเป็นสไลม์ 2 ตัว ปิดด้วย Super Math หรือคริติคอลจะไม่แบ่งภาค' },
    { id: 'swarm_wasp', family: 'ฝูงจู่โจม', icon: '🐝', tag: '×2', name: 'แตนตัวเลข', tip: 'บินซิกแซ็กเร็วมาก ใช้สายฟ้าชิ่งหรือวงแหวนพายกวาด' },
    { id: 'orbit_spinner', family: 'ฝูงจู่โจม', icon: '⭕', tag: '360°', name: 'วงล้อเรขาคณิต', tip: 'หมุนโคจรตีวงล้อมรอบตัวผู้เล่นแล้วค่อยๆ บีบแคบเข้ามา รีบตัดวงด้วยสกิลรอบตัว' },
    { id: 'bat', family: 'นักพุ่งชน', icon: '🦇', tag: '−', name: 'ค้างคาวลบเลข', tip: 'บินตีโอบด้านข้างก่อนโฉบเข้าประชิด' },
    { id: 'mirror_phantom', family: 'นักพุ่งชน', icon: '🪞', tag: '⇄', name: 'เงาสะท้อนสมมาตร', tip: 'พุ่งสไลด์แนวทแยงสลับซ้าย–ขวาพร้อมเงาติดตา อ่านจังหวะแล้วสวนกลับ' },
    { id: 'bull_charger', family: 'นักพุ่งชน', icon: '🐂', tag: '×', name: 'กระทิงคูณแรง', tip: 'ขึ้นเส้นแดงก่อนพุ่ง ล่อให้ชนเสาหินหรือกำแพงจะติดมึน 1.25 วิ!' },
    { id: 'golem', family: 'นักพุ่งชน', icon: '🪨', tag: '×', name: 'โกเลมสูตรคูณ', tip: 'ต้านแรงกระแทกสูง หลบวงเตือนตอนมันทุบพื้น' },
    { id: 'hex_mage', family: 'ยิงระยะไกล', icon: '🧙', tag: '−x', name: 'จอมเวทติดลบ', tip: 'ยิงบอลเวทม่วงจากระยะไกล อัศวินโล่พายฟันปัดกระสุนได้' },
    { id: 'laser_prism', family: 'ยิงระยะไกล', icon: '🔺', tag: '△3', name: 'เสาปริซึมสามเหลี่ยม', tip: 'ยิงกระสุนกระจาย 3 แฉกเป็นรูปสามเหลี่ยม เดินแทรกระหว่างช่องมุมเพื่อหลบ' },
    { id: 'mortar_beetle', family: 'ยิงระยะไกล', icon: '🐞', tag: '½', name: 'ด้วงปืนใหญ่เศษส่วน', tip: 'ยิงวิถีโค้งลงวงแดงบนพื้น เดินเคลื่อนที่ต่อเนื่อง' },
    { id: 'prism_sniper', family: 'ยิงระยะไกล', icon: '🔷', tag: '90°', name: 'สไนเปอร์มุมฉาก', tip: 'ฉายเส้นเล็งฟ้า 0.9 วิก่อนยิง กด Dash ขวางทางเพื่อหลบ' },
    { id: 'knight', family: 'แนวรับ–สนับสนุน', icon: '🛡️', tag: '÷', name: 'อัศวินโล่ตัวหาร', tip: 'โล่หน้าลดดาเมจ 60% อ้อมตีหลังหรือใช้บัฟหารเพื่อเจาะโล่ 100%' },
    { id: 'rune_priest', family: 'แนวรับ–สนับสนุน', icon: '🌿', tag: '+HP', name: 'นักบวชบวกพลัง', tip: 'ฮีลเพื่อนรอบตัวทุก 4 วิ ควรรีบจัดการก่อน' },
    { id: 'shield_beacon', family: 'แนวรับ–สนับสนุน', icon: '🗼', tag: '🛡️', name: 'เสาเกราะสมการ', tip: 'ปล่อยคลื่นเชื่อมเกราะลดดาเมจ 35% ให้เพื่อนรอบตัว รีบทำลายเสานี้ก่อน!' },
    { id: 'summoner_lich', family: 'แนวรับ–สนับสนุน', icon: '💀', tag: '∑', name: 'จอมเรียกสมการ', tip: 'ร่ายเรียกแตนตัวเลขต่อเนื่อง รีบพุ่งเข้าปิดบัญชี' },
    { id: 'boom_imp', family: 'กับดักอันตราย', icon: '💣', tag: '×0', name: 'อิมพ์ระเบิดศูนย์', tip: 'เข้าใกล้จะพองตัวระเบิด ล่อไประเบิดกลางฝูงศัตรูได้!' },
    { id: 'gravity_cube', family: 'กับดักอันตราย', icon: '⬛', tag: 'x³', name: 'ลูกบาศก์แรงโน้มถ่วง', tip: 'วางบ่อแรงโน้มถ่วงสีม่วงบนพื้นดึงและหน่วงความเร็ว หลบออกด้านข้าง' },
    { id: 'phase_wraith', family: 'กับดักอันตราย', icon: '👻', tag: '?', name: 'วิญญาณสมการลวง', tip: 'วาร์ปเข้าประชิดทุก 4.8 วิ คอยเบี่ยงมุมเมื่อเห็นวงม่วง' },
    { id: 'frost_wisp', family: 'กับดักอันตราย', icon: '❄️', tag: '❄️', name: 'ภูตน้ำแข็งหน่วงเวลา', tip: 'ทิ้งร่องน้ำแข็งบนพื้นทำให้ช้าลง อย่าวิ่งตามหลังตรงๆ' },
    { id: 'prime_sentinel', family: 'มอนพิเศษคณิต', icon: '🟨', tag: 'P', name: 'ผู้พิทักษ์จำนวนเฉพาะ', tip: 'เกราะรูนจำนวนเฉพาะ แตกสลายทันทีเมื่อโดน Super Math + ดรอปผลึกมาสเตอรี่' },
    { id: 'polarity_twin', family: 'มอนพิเศษคณิต', icon: '💠', tag: '2n', name: 'แฝดคู่–คี่', tip: 'เกิดเป็นคู่ เมื่อตัวหนึ่งตายอีกตัวจะคลั่ง ควรปิดพร้อมกันด้วย AoE' },
    { id: 'factor_hydra', family: 'มอนพิเศษคณิต', icon: '🐉', tag: 'a×b', name: 'ไฮดราแยกตัวประกอบ', tip: 'เลือด <50% พ่นไฟ 4 ทิศและตายแล้วแตกเป็นลูกตัวประกอบ 2 ตัว ปิดด้วยคริ/Super Math!' },
    { id: 'golden_abacus', family: 'มอนพิเศษคณิต', icon: '🧮', tag: '★', name: 'ลูกคิดทองคำ', tip: 'วิ่งหนี 15 วิ ไล่ตีให้ทันรับ Relic Chest + กองเพชร EXP!' }
  ],

  BOSSES: [
    { id: 'boss_slime_king', act: 1, icon: '👑', name: 'ราชาสไลม์บวกลบ', tip: 'องก์ 1 (HP อึดขึ้น): ทุบพื้น 3 จังหวะ & เรียกสไลม์แบ่งภาค เฟส 2 กางเกราะสมการ 1 ชั้น ชนลูกแก้วถูกเพื่อทำลายโล่!' },
    { id: 'boss_divisor_warlord', act: 2, icon: '🛡️', name: 'แม่ทัพอัศวินคูณหาร', tip: 'องก์ 2 (อึดมาก): พุ่งหอกและกระสุนหมุน เฟส 2 กางเกราะสมการ 2 ชั้น (🛡️🛡️) ตอบถูก 2 ข้อเปิดช่วงอ่อนแอ!' },
    { id: 'boss_equation_dragon', act: 3, icon: '🐉', name: 'จักรพรรดิมังกรสมการ', tip: 'องก์ 3 (สุดอึด): พ่นไฟกรวย + ฝนปืนใหญ่ เฟส 2 กางเกราะสมการ 2 ชั้น (🛡️🛡️) + พายุกระสุน 8 ทิศ' },
    { id: 'boss_infinity_warden', act: 4, icon: '∞', name: 'มหาเทพอนันต์', tip: 'บอสไร้สิ้นสุด / บอสรัชขั้น 4: ผสานท่าบอสทุกองก์พร้อมเกราะสมการ 2 ชั้น ทวีความอึดขึ้นทุกๆ รอบ' }
  ],

  AFFIXES: [
    { id: 'swift', icon: '💨', name: 'สายลม', color: '#38bdf8', desc: 'วิ่งเร็ว +32% พร้อมออร่าฟ้า' },
    { id: 'armored', icon: '🛡️', name: 'เกราะเหล็ก', color: '#94a3b8', desc: 'HP ×2.4 ลดดาเมจ 25% (แพ้บัฟหาร)' },
    { id: 'vortex', icon: '🌀', name: 'แรงดูด', color: '#a855f7', desc: 'ดึงผู้เล่นเบาๆ ในรัศมี 95px ทุก 3.5 วิ' },
    { id: 'splitter', icon: '👯', name: 'แยกเงา', color: '#2dd4bf', desc: 'ตายแล้วแตกร่างปกติ 2 ตัว' },
    { id: 'thorns', icon: '✴️', name: 'หนามสะท้อน', color: '#fb7185', desc: 'ปล่อยหนามกระสุน 4 ทิศเมื่อตาย' },
    { id: 'scholar', icon: '📚', name: 'ปัญญาชน', color: '#facc15', desc: 'การันตีดรอป Relic Chest!' }
  ],

  RELICS: [
    { id: 'golden_abacus_charm', icon: '🧮', name: 'ลูกคิดทองคำจิ๋ว', rarity: 'common', desc: 'รับ EXP เพิ่มขึ้น +18%' },
    { id: 'pi_compass', icon: '🧭', name: 'วงเวียนพาย', rarity: 'common', desc: 'ขยายรัศมีสกิลและระเบิด +18%' },
    { id: 'frost_hourglass', icon: '⏳', name: 'นาฬิกาทรายน้ำแข็ง', rarity: 'rare', desc: 'ทุกครั้งที่ Dash ปล่อยวงแช่แข็งศัตรู' },
    { id: 'combo_grimoire', icon: '📖', name: 'ตำราคอมโบสมการ', rarity: 'rare', desc: 'สตรีค ≥ 3 รับ Barrier +12 ทุกข้อที่ถูก' },
    { id: 'prism_lens', icon: '💎', name: 'เลนส์ปริซึมหักเห', rarity: 'rare', desc: 'กระสุนและธนูเจาะทะลุเพิ่ม +1 เป้าหมาย' },
    { id: 'lucky_dice', icon: '🎲', name: 'ลูกเต๋าความน่าจะเป็น', rarity: 'common', desc: '+1 สิทธิ์รีสกิลบนพื้น (กด R) และคริติคอล +8%' },
    { id: 'vampire_fang', icon: '🩸', name: 'เขี้ยวดูดสมการ', rarity: 'rare', desc: 'ฟื้นฟู +2 HP ทุก 12 ตัวที่กำจัด' },
    { id: 'scholar_lantern', icon: '🏮', name: 'ตะเกียงนักปราชญ์', rarity: 'epic', desc: 'คะแนนลูกแก้วคณิตและหีบบอส +25%' },
    { id: 'titanium_ruler', icon: '📏', name: 'ไม้บรรทัดไทเทเนียม', rarity: 'common', desc: 'เพิ่มพลังป้องกัน +12 ทันที' },
    { id: 'lightning_capacitor', icon: '🔋', name: 'ตัวเก็บประจุเทสลา', rarity: 'rare', desc: 'ลดคูลดาวน์ท่าและอาวุธ -10%' },
    { id: 'emerald_boots', icon: '🥾', name: 'เกือกมรกตลมกรด', rarity: 'common', desc: 'วิ่งเร็วขึ้น +12% ตลอดรอบ' },
    { id: 'mirror_shield', icon: '🪞', name: 'โล่สมมาตร', rarity: 'epic', desc: 'เมื่อถูกตี สะท้อนคลื่น 36 ดาเมจผลักศัตรู' },
    { id: 'prime_crystal', icon: '🔮', name: 'ผลึกจำนวนเฉพาะ', rarity: 'epic', desc: 'พลังโจมตีทุกชนิดแรงขึ้น +16%' },
    { id: 'magnet_ring', icon: '🧲', name: 'แหวนสนามแม่เหล็ก', rarity: 'common', desc: 'ระยะดูดเพชร EXP กว้างขึ้น +35%' },
    { id: 'phoenix_feather', icon: '🪶', name: 'ขนนกฟีนิกซ์คณิต', rarity: 'legendary', desc: 'รอดตาย 1 ครั้งด้วย 50% HP + ระเบิดผลักศัตรู!' }
  ],

  TALENTS: [
    { id: 'max_hp', icon: '❤️', name: 'กายาสมการ', max: 5, baseCost: 15, stepCost: 15, desc: 'เพิ่ม Max HP เริ่มต้น +12 ต่อขั้น' },
    { id: 'atk_power', icon: '⚔️', name: 'คมดาบตรรกะ', max: 5, baseCost: 20, stepCost: 20, desc: 'พลังโจมตีทุกชนิด +5% ต่อขั้น' },
    { id: 'move_spd', icon: '👟', name: 'ฝีเท้าสายลม', max: 5, baseCost: 15, stepCost: 15, desc: 'ความเร็วเคลื่อนที่ +3% ต่อขั้น' },
    { id: 'xp_gain', icon: '📚', name: 'ปัญญาเร่งโต', max: 5, baseCost: 15, stepCost: 15, desc: 'รับ EXP เพิ่มขึ้น +6% ต่อขั้น' },
    { id: 'crit_rate', icon: '🎯', name: 'สายตาแม่นยำ', max: 5, baseCost: 20, stepCost: 20, desc: 'โอกาสคริติคอล +3% ต่อขั้น' },
    { id: 'cd_haste', icon: '⏱️', name: 'จังหวะนิรันดร์', max: 5, baseCost: 25, stepCost: 25, desc: 'ลดคูลดาวน์ท่าและอาวุธ -3% ต่อขั้น' },
    { id: 'start_barrier', icon: '🛡️', name: 'เกราะคณิตศาสตร์', max: 3, baseCost: 25, stepCost: 30, desc: 'เริ่มรอบด้วยเกราะ Barrier +12 ต่อขั้น' },
    { id: 'reroll_slot', icon: '🎲', name: 'ลูกเต๋าแห่งโชค', max: 3, baseCost: 30, stepCost: 35, desc: 'เพิ่มสิทธิ์รีสกิลบนพื้น (กด R) +1 ต่อขั้น' },
    { id: 'relic_luck', icon: '💎', name: 'ดวงหีบโบราณ', max: 3, baseCost: 25, stepCost: 30, desc: 'เพิ่มโอกาสดรอปไอเทมและหีบ +3% ต่อขั้น' },
    { id: 'shard_bonus', icon: '✨', name: 'เหมืองผลึกปัญญา', max: 5, baseCost: 20, stepCost: 20, desc: 'รับผลึก Shard จบรอบเพิ่มขึ้น +10% ต่อขั้น' }
  ],

  TOPIC_LABELS: {
    add: 'บวก (+)',
    sub: 'ลบ (−)',
    mul: 'คูณ (×)',
    div: 'หาร (÷)',
    mix: 'ระคน',
    eq: 'สมการ (□)',
    pct: 'ร้อยละ (%)',
    frac: 'เศษส่วน/ทศนิยม',
    geo: 'เรขาคณิต'
  },

  ENEMY_TYPES: {
    slime: { name: 'สไลม์บวกเลข', hp: 22, speed: 56, radius: 11, dmg: 8, xp: 10, score: 12, color: '#38bdf8', sym: '+' },
    bat: { name: 'ค้างคาวลบเลข', hp: 18, speed: 88, radius: 10, dmg: 9, xp: 14, score: 16, color: '#c084fc', sym: '−' },
    golem: { name: 'โกเลมสูตรคูณ', hp: 64, speed: 42, radius: 14, dmg: 15, xp: 30, score: 34, color: '#f59e0b', sym: '×' },
    knight: { name: 'อัศวินโล่ตัวหาร', hp: 84, speed: 62, radius: 13, dmg: 15, xp: 36, score: 40, color: '#f43f5e', sym: '÷' },
    boss: { name: 'บอสสมการ', hp: 460, speed: 66, radius: 22, dmg: 22, xp: 160, score: 360, color: '#fbbf24', sym: '∑' }
  },

  ACHIEVEMENTS: [
    { id: 'first_math', title: 'นักคำนวณฝึกหัด', desc: 'ตอบโจทย์ลูกแก้วถูกอย่างน้อย 3 ข้อใน 1 รอบ' },
    { id: 'streak_5', title: 'คอมโบคณิต 5 สมัย', desc: 'ตอบโจทย์ถูกติดกัน 5 ข้อรวด' },
    { id: 'boss_slayer', title: 'ผู้พิชิตบอสสมการ', desc: 'โค่นบอสประจำองก์ลงได้สำเร็จ' },
    { id: 'survivor_win', title: 'จอมเวทอารีนา ป.4–ป.6', desc: 'อยู่รอดครบ 3 องก์ (180 วินาที)' },
    { id: 'boss_rush_clear', title: 'ราชันย์บอสรัช', desc: 'พิชิตบอสทั้ง 4 ตัวในโหมด Boss Rush' },
    { id: 'endless_5m', title: 'ผู้พิชิตอนันต์ 5 นาที', desc: 'เอาชีวิตรอดในโหมดไร้สิ้นสุดเกิน 5 นาที' }
  ]
};

/* ── Deterministic Seeded PRNG (mulberry32) & Curriculum Generator ── */
window.MathGen = (function () {
  function mulberry32(seed) {
    let t = (seed >>> 0) || 1;
    return function () {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashSeed(baseSeed, tag) {
    let h = (baseSeed >>> 0) ^ 0x811c9dc5;
    const s = String(tag);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0) || 1;
  }

  function randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function shuffle(rng, arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function buildChoices(rng, ans, opKind) {
    const set = new Set([ans]);
    const deltas = opKind === 'mul' || opKind === 'div' || opKind === 'geo' || opKind === 'frac'
      ? [1, -1, 2, -2, 10, -10, 5, -5, 4, -4, 12, -12]
      : [10, -10, 1, -1, 20, -20, 2, -2, 100, -100, 5, -5];
    let guard = 0;
    while (set.size < 3 && guard < 40) {
      guard++;
      const d = deltas[Math.floor(rng() * deltas.length)];
      const cand = ans + d;
      if (cand > 0 && cand !== ans) set.add(cand);
    }
    while (set.size < 3) set.add(ans + set.size * 3);
    return shuffle(rng, Array.from(set));
  }

  function generateQuestion(act, rng) {
    const pick = rng();
    let prompt = '';
    let answer = 0;
    let op = 'add';
    let explain = '';
    let grade = 'ป.4';

    if (act <= 1) {
      grade = 'ป.4';
      if (pick < 0.28) {
        const a = randInt(rng, 12, 68) * 10 + randInt(rng, 1, 9);
        const b = randInt(rng, 11, 45) * 10 + randInt(rng, 1, 9);
        answer = a + b; op = 'add'; prompt = a + ' + ' + b + ' = ?'; explain = a + ' + ' + b + ' = ' + answer;
      } else if (pick < 0.56) {
        const b = randInt(rng, 120, 480); const ans = randInt(rng, 130, 520); const a = b + ans;
        answer = ans; op = 'sub'; prompt = a + ' − ' + b + ' = ?'; explain = a + ' − ' + b + ' = ' + answer;
      } else if (pick < 0.80) {
        const a = randInt(rng, 12, 36); const b = randInt(rng, 4, 9);
        answer = a * b; op = 'mul'; prompt = a + ' × ' + b + ' = ?'; explain = a + ' × ' + b + ' = ' + answer;
      } else {
        const b = randInt(rng, 4, 12); const ans = randInt(rng, 6, 18); const a = b * ans;
        answer = ans; op = 'div'; prompt = a + ' ÷ ' + b + ' = ?'; explain = b + ' × ' + ans + ' = ' + a + ' ดังนั้นตอบ ' + ans;
      }
    } else if (act === 2) {
      grade = 'ป.5';
      if (pick < 0.30) {
        const a = randInt(rng, 14, 38); const b = randInt(rng, 11, 19);
        answer = a * b; op = 'mul'; prompt = a + ' × ' + b + ' = ?'; explain = a + ' × ' + b + ' = ' + answer;
      } else if (pick < 0.58) {
        const b = randInt(rng, 11, 25); const ans = randInt(rng, 8, 24); const a = b * ans;
        answer = ans; op = 'div'; prompt = a + ' ÷ ' + b + ' = ?'; explain = a + ' ÷ ' + b + ' = ' + answer;
      } else if (pick < 0.80) {
        const a = randInt(rng, 18, 52); const b = randInt(rng, 12, 38); const c = randInt(rng, 3, 7);
        answer = (a + b) * c; op = 'mix'; prompt = '(' + a + ' + ' + b + ') × ' + c + ' = ?'; explain = 'ทำในวงเล็บก่อน: ' + (a + b) + ' × ' + c + ' = ' + answer;
      } else {
        const a = randInt(rng, 8, 16); const b = randInt(rng, 5, 9); const c = randInt(rng, 25, 95);
        answer = a * b + c; op = 'mix'; prompt = a + ' × ' + b + ' + ' + c + ' = ?'; explain = 'คูณก่อนบวก: ' + (a * b) + ' + ' + c + ' = ' + answer;
      }
    } else {
      grade = 'ป.6';
      if (pick < 0.28) {
        const x = randInt(rng, 9, 26); const k = randInt(rng, 8, 16); const rhs = x * k;
        answer = x; op = 'eq'; prompt = '□ × ' + k + ' = ' + rhs + ' (หา □)'; explain = rhs + ' ÷ ' + k + ' = ' + x;
      } else if (pick < 0.56) {
        const a = randInt(rng, 150, 320); const b = randInt(rng, 6, 15); const c = randInt(rng, 4, 12); const prod = b * c;
        if (a > prod) {
          answer = a - prod; op = 'mix'; prompt = a + ' − ' + b + ' × ' + c + ' = ?'; explain = 'คูณก่อนลบ: ' + a + ' − ' + prod + ' = ' + answer;
        } else {
          answer = prod + a; op = 'mix'; prompt = b + ' × ' + c + ' + ' + a + ' = ?'; explain = prod + ' + ' + a + ' = ' + answer;
        }
      } else if (pick < 0.80) {
        const p = randInt(rng, 4, 15); const q = randInt(rng, 3, 12); const ans = randInt(rng, 5, 18); const sum = p + q; const total = sum * ans;
        answer = ans; op = 'div'; prompt = total + ' ÷ (' + p + ' + ' + q + ') = ?'; explain = total + ' ÷ ' + sum + ' = ' + ans;
      } else {
        const pct = [10, 20, 25, 50][Math.floor(rng() * 4)]; const base = randInt(rng, 2, 16) * 20;
        answer = Math.round((pct * base) / 100); op = 'pct'; prompt = pct + '% ของ ' + base + ' = ?'; explain = '(' + pct + ' × ' + base + ') ÷ 100 = ' + answer;
      }
    }

    return { grade: grade, op: op, prompt: prompt, answer: answer, choices: buildChoices(rng, answer, op), explain: explain };
  }

  return { mulberry32: mulberry32, hashSeed: hashSeed, randInt: randInt, shuffle: shuffle, generateQuestion: generateQuestion };
})();
