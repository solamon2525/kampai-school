/* data.js — Road Blitz v3.0: 3 Scenic Highway Stages + 45 OBEC Computing & Digital Citizenship Questions (ป.1–ป.6) */
(function (global) {
  'use strict';

  var STAGES = [
    {
      id: 1,
      key: 'day',
      name: 'ด่าน 1 · ทางหลวงเมืองสีเขียว',
      shortName: '1 · DAY',
      targetDistance: 6500,
      vergeA: '#16a34a',
      vergeB: '#15803d',
      asphalt: '#334155',
      asphaltEdge: '#1e293b',
      curbA: '#ef4444',
      curbB: '#f8fafc',
      stripe: '#fef08a',
      guardrail: '#cbd5e1',
      darkness: 0,
      headlights: false,
      spawnRate: 1.0,
      bgmPreset: 'arcade',
      sceneryType: 'town',
      bossName: 'รถไวรัสไฟร์วอลล์ Mk-I'
    },
    {
      id: 2,
      key: 'sunset',
      name: 'ด่าน 2 · สะพานสนธยาอ่าวทอง',
      shortName: '2 · SUNSET',
      targetDistance: 13500,
      vergeA: '#0284c7',
      vergeB: '#0369a1',
      asphalt: '#312e81',
      asphaltEdge: '#1e1b4b',
      curbA: '#f97316',
      curbB: '#fef3c7',
      stripe: '#fbbf24',
      guardrail: '#fdba74',
      darkness: 0.14,
      headlights: true,
      spawnRate: 1.25,
      bgmPreset: 'arcade',
      sceneryType: 'bridge',
      bossName: 'รถบรรทุกฟิชชิ่ง Mk-II'
    },
    {
      id: 3,
      key: 'night',
      name: 'ด่าน 3 · ทางด่วนไซเบอร์ราตรี',
      shortName: '3 · CYBER',
      targetDistance: 21000,
      vergeA: '#0f172a',
      vergeB: '#020617',
      asphalt: '#1e1b4b',
      asphaltEdge: '#090d16',
      curbA: '#22d3ee',
      curbB: '#e0f2fe',
      stripe: '#38bdf8',
      guardrail: '#a855f7',
      darkness: 0.36,
      headlights: true,
      spawnRate: 1.48,
      bgmPreset: 'boss',
      sceneryType: 'cyber',
      bossName: 'จักรพรรดิแรนซัมแวร์ Mk-III'
    }
  ];

  var RIVAL_TYPES = [
    { id: 'blue_sedan', name: 'รถเก๋งฟ้า', spriteIdx: 0, width: 64, height: 102, speedRatio: 0.56, weaves: false, scoreBonus: 120 },
    { id: 'yellow_taxi', name: 'แท็กซี่เมือง', spriteIdx: 1, width: 64, height: 102, speedRatio: 0.64, weaves: true, scoreBonus: 150 },
    { id: 'purple_speeder', name: 'สปอร์ตม่วง', spriteIdx: 2, width: 66, height: 104, speedRatio: 0.78, weaves: true, scoreBonus: 180 },
    { id: 'eco_ev', name: 'รถไฟฟ้า EV', spriteIdx: 3, width: 64, height: 102, speedRatio: 0.60, weaves: false, scoreBonus: 140 },
    { id: 'cargo_truck', name: 'รถบรรทุกสินค้า', spriteIdx: -1, width: 84, height: 164, speedRatio: 0.44, weaves: false, scoreBonus: 220 }
  ];

  var TOPICS = {
    hardware: 'อุปกรณ์คอมพิวเตอร์',
    algorithm: 'อัลกอริทึม & ลำดับขั้น',
    coding: 'การเขียนโปรแกรม & ลูป',
    safety: 'ความปลอดภัยไซเบอร์',
    logic: 'ตรรกะ & การดีบัก',
    media: 'AI & รู้เท่าทันสื่อ'
  };

  // 45 OBEC Computing & Digital Citizenship Questions (15 per tier: p12 / p34 / p56)
  // Format: [difficulty, topic, prompt, correctChoice, wrong1, wrong2, explain]
  var RAW_QUESTIONS = [
    // ═══ Tier 1: ป.1–ป.2 (15 ข้อ) ═══
    [1, 'hardware', 'อุปกรณ์ใดใช้คลิกเลือกรายการบนหน้าจอ?', 'เมาส์', 'ลำโพง', 'เครื่องพิมพ์', 'เมาส์ (Mouse) ใช้ชี้ตำแหน่งและคลิกเลือกรายการบนจอคอมพิวเตอร์'],
    [1, 'hardware', 'อุปกรณ์ใดใช้พิมพ์ตัวอักษรและตัวเลข?', 'คีย์บอร์ด', 'หูฟัง', 'จอภาพ', 'คีย์บอร์ด (Keyboard) เป็นอุปกรณ์รับข้อมูลแบบกดปุ่มตัวอักษร'],
    [1, 'hardware', 'อุปกรณ์ใดแสดงภาพและข้อความให้เราเห็น?', 'จอภาพ', 'ไมโครโฟน', 'เมาส์', 'จอภาพ (Monitor) เป็นอุปกรณ์แสดงผลภาพและข้อความ'],
    [1, 'hardware', 'อุปกรณ์ใดใช้พิมพ์งานออกมาเป็นกระดาษ?', 'เครื่องพิมพ์', 'ลำโพง', 'คีย์บอร์ด', 'เครื่องพิมพ์ (Printer) แสดงผลข้อมูลออกมาบนแผ่นกระดาษ'],
    [1, 'hardware', 'อุปกรณ์ใดช่วยให้เราได้ยินเสียงจากคอมพ์?', 'ลำโพง', 'เมาส์', 'สแกนเนอร์', 'ลำโพง (Speaker) และหูฟังเป็นอุปกรณ์แสดงผลด้านเสียง'],
    [1, 'algorithm', 'ก่อนแปรงฟัน ขั้นตอนแรกที่ควรทำคืออะไร?', 'บีบยาสีฟัน', 'เก็บแปรงเลย', 'เช็ดหน้าเลย', 'อัลกอริทึมคือลำดับขั้นตอนที่ชัดเจน เริ่มจากบีบยาสีฟันก่อนแปรง'],
    [1, 'algorithm', 'สัญลักษณ์ลูกศร ➔ ในแผนภาพบอกอะไร?', 'ทิศทางทำงาน', 'จบโปรแกรม', 'ลบข้อมูล', 'ลูกศรในผังงานใช้แสดงทิศทางและลำดับการทำงานของขั้นตอน'],
    [1, 'algorithm', 'ถ้าหุ่นยนต์อยู่ซ้ายประตู ต้องสั่งเดินทางใด?', 'เดินขวา ➔', 'เดินซ้าย ⬅', 'หยุดนิ่ง', 'การสั่งงานทีละขั้นต้องดูตำแหน่งเป้าหมาย หุ่นยนต์จึงต้องเดินไปทางขวา'],
    [1, 'algorithm', 'การเรียงลำดับขั้นตอนแก้ปัญหาเรียกว่าอะไร?', 'อัลกอริทึม', 'ไวรัส', 'ไฟล์ภาพ', 'อัลกอริทึม (Algorithm) คือขั้นตอนวิธีในการแก้ปัญหาอย่างเป็นลำดับ'],
    [1, 'algorithm', 'ถ้าจัดกระเป๋านักเรียน ขั้นแรกควรทำอะไร?', 'ดูตารางเรียน', 'ปิดซิปเลย', 'โยนทุกเล่ม', 'การดูตารางเรียนก่อนช่วยให้จัดหนังสือครบและไม่หนักเกินไป'],
    [1, 'safety', 'ข้อมูลใดเป็น "ข้อมูลส่วนตัว" ห้ามบอกคนแปลกหน้า?', 'รหัสผ่าน', 'สีที่ชอบ', 'ชื่อการ์ตูน', 'รหัสผ่าน ที่อยู่ และเบอร์โทรเป็นข้อมูลส่วนตัว ห้ามเปิดเผยให้คนแปลกหน้า'],
    [1, 'safety', 'หากเจอหน้าเว็บแปลก ๆ ขึ้นมา ควรทำอย่างไร?', 'บอกครู/ผู้ปกครอง', 'กดโหลดทันที', 'ใส่รหัสผ่าน', 'เมื่อพบหน้าต่างหรือลิงก์น่าสงสัย ควรแจ้งครูหรือผู้ปกครองทันที'],
    [1, 'safety', 'ใช้คอมพิวเตอร์นาน ๆ ควรพักสายตาอย่างไร?', 'มองไกลทุก 20 นาที', 'จ้องใกล้ขึ้น', 'เล่นในที่มืด', 'กฎ 20-20-20 พักสายตามองไกลช่วยถนอมดวงตาไม่ให้เมื่อยล้า'],
    [1, 'safety', 'มารยาทที่ดีในการแชตออนไลน์คือข้อใด?', 'ใช้คำสุภาพ', 'พิมพ์ด่าทอ', 'ส่งสแปมรัวๆ', 'การสื่อสารออนไลน์อย่างสุภาพช่วยสร้างสังคมดิจิทัลที่น่าอยู่'],
    [1, 'coding', 'คำสั่ง "ทำซ้ำ 3 ครั้ง" ช่วยให้โค้ดเป็นอย่างไร?', 'สั้นและชัดเจน', 'ยาวขึ้นมาก', 'พังทันที', 'คำสั่งวนซ้ำ (Loop) ช่วยลดการเขียนคำสั่งเดิมซ้ำ ๆ ให้สั้นลง'],

    // ═══ Tier 2: ป.3–ป.4 (15 ข้อ) ═══
    [2, 'coding', 'บล็อก "ทำซ้ำ (Repeat 4)" ใช้เมื่อใด?', 'ทำท่าเดิมซ้ำ', 'หยุดเกมทันที', 'เปลี่ยนสีจอ', 'Repeat / Loop ใช้สั่งให้ทำงานชุดเดิมซ้ำตามจำนวนรอบที่กำหนด'],
    [2, 'coding', 'คำสั่ง "ถ้าฝนตก → กางร่ม" คือโครงสร้างใด?', 'เงื่อนไข If', 'ตัวแปรสี', 'การพิมพ์', 'โครงสร้างเงื่อนไข (If-Then) ใช้ตัดสินใจเมื่อเหตุการณ์เป็นจริง'],
    [2, 'coding', 'ใน Scratch ตัวละครที่สั่งให้เคลื่อนไหวเรียกว่า?', 'สไปรต์ (Sprite)', 'เบราว์เซอร์', 'ฮาร์ดดิสก์', 'สไปรต์ (Sprite) คือวัตถุหรือตัวละครที่เขียนสคริปต์ควบคุมบนเวที'],
    [2, 'coding', 'การหาและแก้ไขข้อผิดพลาดในโปรแกรมเรียกว่า?', 'ดีบัก (Debug)', 'อัปโหลด', 'แชร์ลิงก์', 'การดีบัก (Debugging) คือการตรวจสอบและแก้ไขจุดผิดพลาด (Bug) ในโค้ด'],
    [2, 'coding', 'สัญลักษณ์ "สี่เหลี่ยมขนมเปียกปูน" ในผังงานคือ?', 'การตัดสินใจ', 'เริ่มต้น/จบ', 'แสดงผล', 'สี่เหลี่ยมขนมเปียกปูน (Decision) ใช้สำหรับตรวจสอบเงื่อนไข ใช่/ไม่ใช่'],
    [2, 'coding', 'สัญลักษณ์ "วงรี/แคปซูล" ในผังงานหมายถึง?', 'เริ่มต้น / จบ', 'คำนวณเลข', 'รับค่าคีย์บอร์ด', 'สัญลักษณ์ Terminator (วงรี) ใช้ระบุจุดเริ่มต้นและจุดสิ้นสุดของผังงาน'],
    [2, 'safety', 'รหัสผ่านข้อใดปลอดภัยและเดายากที่สุด?', 'Km!94@pZ', '12345678', 'password', 'รหัสผ่านที่ปลอดภัยควรยาว >= 8 ตัว ผสมตัวใหญ่-เล็ก ตัวเลข และสัญลักษณ์'],
    [2, 'safety', 'ได้รับข้อความ "คลิกรับของฟรีด่วน!" ควรทำอย่างไร?', 'ไม่คลิก & ลบทิ้ง', 'รีบกดลิงก์', 'ส่งต่อเพื่อน', 'ข้อความชวนเชื่อแจกของฟรีมักเป็นลิงก์ฟิชชิ่งหลอกขโมยข้อมูล'],
    [2, 'safety', 'ไฟล์งานโรงเรียนควรตั้งชื่อแบบใดให้หาง่าย?', 'วิทย์_ป4_พืช', 'asdfgh123', 'ไม่ตั้งชื่อ', 'การตั้งชื่อไฟล์สื่อความหมายพร้อมวิชา/วันที่ช่วยให้ค้นหาได้รวดเร็ว'],
    [2, 'safety', 'ก่อนนำภาพจากเน็ตมาส่งงาน ควรตรวจสอบอะไร?', 'แหล่งที่มา/ลิขสิทธิ์', 'ขนาดตัวอักษร', 'สีเมาส์', 'ควรให้เครดิตแหล่งที่มาและเลือกใช้ภาพที่อนุญาตให้เผยแพร่ได้'],
    [2, 'algorithm', 'ต้องการเดินเป็นรูปสี่เหลี่ยมจัตุรัส ต้องหมุนมุมกี่องศา?', '90 องศา', '45 องศา', '180 องศา', 'รูปสี่เหลี่ยมจัตุรัสมี 4 มุมฉาก จึงเดินตรงแล้วหมุน 90 องศา ซ้ำ 4 รอบ'],
    [2, 'algorithm', 'การแยกปัญหาใหญ่เป็นปัญหาย่อย ๆ เรียกว่า?', 'แยกส่วนประกอบ', 'เดาสุ่ม', 'ลบโปรแกรม', 'Decomposition คือการแตกปัญหาใหญ่ให้เล็กลงเพื่อแก้ได้ง่ายขึ้น'],
    [2, 'hardware', 'หน่วยความจำใดเก็บข้อมูลชั่วคราวขณะเปิดเครื่อง?', 'RAM', 'จอภาพ', 'สายไฟ', 'RAM เก็บข้อมูลชั่วคราวให้ CPU ทำงานเร็ว เมื่อปิดเครื่องข้อมูลจะหาย'],
    [2, 'media', 'เว็บไซต์ค้นหาข้อมูล (Search Engine) คือข้อใด?', 'Google', 'Paint', 'Calculator', 'Search Engine เช่น Google ใช้ค้นหาข้อมูลจากคีย์เวิร์ดบนอินเทอร์เน็ต'],
    [2, 'media', 'การใส่เครื่องหมาย "คำพูด" ตอนค้นหาช่วยอะไร?', 'ค้นตรงคำเป๊ะๆ', 'ลบประวัติเว็บ', 'ปิดโฆษณา', 'เครื่องหมายอัญประกาศ ("...") สั่งให้ระบบค้นหาข้อความตรงตามลำดับทุกคำ'],

    // ═══ Tier 3: ป.5–ป.6 (15 ข้อ) ═══
    [3, 'logic', 'เงื่อนไข "A และ (AND) B" เป็นจริงเมื่อใด?', 'จริงทั้ง A และ B', 'จริงแค่อันเดียว', 'เท็จทั้งคู่', 'ตัวดำเนินการ AND จะให้ผลลัพธ์เป็น "จริง" ก็ต่อเมื่อเงื่อนไขเป็นจริงทั้งหมด'],
    [3, 'logic', 'เงื่อนไข "A หรือ (OR) B" เป็นเท็จเมื่อใด?', 'เท็จทั้ง A และ B', 'จริงอันเดียว', 'จริงทั้งคู่', 'ตัวดำเนินการ OR จะเป็น "เท็จ" กรณีเดียวคือทั้งสองเงื่อนไขเป็นเท็จ'],
    [3, 'logic', 'ถ้า score = 10 แล้วทำคำสั่ง score = score + 5 จะได้?', '15', '10', '5', 'ตัวแปร score นำค่าเดิม (10) บวกเพิ่มอีก 5 กลายเป็น 15'],
    [3, 'logic', 'วนซ้ำ 5 รอบ รอบละบวก 2 (เริ่มจาก 0) สุดท้ายได้?', '10', '7', '25', '0 + (2 × 5 รอบ) = 10 การไล่ค่าตัวแปรทีละรอบช่วยตรวจสอบโค้ดได้แม่นยำ'],
    [3, 'logic', 'ตัวดำเนินการ NOT(จริง) ให้ผลลัพธ์เป็นอะไร?', 'เท็จ', 'จริง', 'ศูนย์', 'NOT คือการกลับค่าความจริง จาก จริง เป็น เท็จ และจาก เท็จ เป็น จริง'],
    [3, 'coding', 'การใช้ "ตัวแปร (Variable)" ในเกมเหมาะกับค่าใด?', 'คะแนนและเวลา', 'ชื่อเกมคงที่', 'สายชาร์จ', 'ตัวแปรใช้เก็บข้อมูลที่เปลี่ยนแปลงได้ตลอดการเล่น เช่น คะแนน ชีวิต เวลา'],
    [3, 'coding', 'เหตุใดจึงควรแยกโค้ดที่ใช้บ่อยเป็น "ฟังก์ชัน"?', 'เรียกใช้ซ้ำง่าย', 'ทำให้เครื่องช้า', 'ลบภาพในเกม', 'ฟังก์ชัน (Function) ช่วยจัดระเบียบโค้ด เรียกใช้ซ้ำได้ และแก้บั๊กง่าย'],
    [3, 'safety', 'การปลอมเว็บธนาคารหลอกขอรหัสผ่านเรียกว่า?', 'ฟิชชิ่ง (Phishing)', 'โค้ดดิ้ง', 'สตรีมมิ่ง', 'Phishing คือการปลอมอีเมลหรือเว็บไซต์เพื่อหลอกลวงขโมยรหัสผ่าน'],
    [3, 'safety', 'การยืนยันตัวตน 2 ชั้น (2FA) ช่วยป้องกันอะไร?', 'คนแอบเข้าบัญชี', 'เน็ตช้าลง', 'แบตหมดไว', '2FA เพิ่มรหัส OTP ชั้นที่สอง ทำให้แฮกเกอร์เข้าบัญชีไม่ได้แม้รู้รหัสผ่าน'],
    [3, 'safety', 'สัญลักษณ์ HTTPS ที่มีรูปแม่กุญแจหมายถึงอะไร?', 'เข้ารหัสปลอดภัย', 'เว็บเกมฟรี', 'ห้ามกดเปิด', 'HTTPS เข้ารหัสข้อมูลระหว่างเครื่องเรากับเว็บไซต์ ป้องกันการดักข้อมูล'],
    [3, 'safety', 'มัลแวร์ที่ล็อกไฟล์แล้วเรียกเงินค่าไถ่เรียกว่า?', 'แรนซัมแวร์', 'เบราว์เซอร์', 'คุกกี้', 'Ransomware เข้ารหัสล็อกไฟล์ในเครื่องแล้วเรียกค่าไถ่ ควรสำรองข้อมูลเสมอ'],
    [3, 'media', 'ก่อนแชร์ข่าวด่วนในโซเชียล ขั้นแรกควรทำอะไร?', 'เช็กแหล่งข่าวก่อน', 'แชร์ทันที', 'เติมข้อความเอง', 'ตรวจสอบแหล่งที่มาที่น่าเชื่อถือและวันเวลาของข่าวเสมอเพื่อไม่แชร์ข่าวปลอม'],
    [3, 'media', 'รอยเท้าดิจิทัล (Digital Footprint) คืออะไร?', 'ร่องรอยออนไลน์', 'ลายนิ้วมือปลดล็อก', 'ไฟล์รูปภาพ', 'ทุกโพสต์ คอมเมนต์ และประวัติการใช้งานที่ทิ้งไว้บนโลกออนไลน์คือ Digital Footprint'],
    [3, 'media', 'ข้อใดคือการใช้ AI ช่วยเรียนรู้อย่างถูกต้อง?', 'ใช้ช่วยอธิบายและตรวจทาน', 'ก๊อปส่งทั้งดุ้น', 'เชื่อ 100% ไม่เช็ก', 'AI อาจสร้างข้อมูลผิดพลาด (Hallucination) จึงควรใช้ช่วยคิดและตรวจสอบข้อเท็จจริงเสมอ'],
    [3, 'media', 'ใบอนุญาต Creative Commons (CC) ใช้เพื่ออะไร?', 'บอกสิทธิ์แบ่งปันงาน', 'ขายคอมพิวเตอร์', 'บล็อกไวรัส', 'Creative Commons ช่วยให้ผู้สร้างงานระบุเงื่อนไขการนำผลงานไปใช้ต่ออย่างถูกต้อง']
  ];

  var QUESTIONS = RAW_QUESTIONS.map(function (r, idx) {
    return {
      id: 'rbq-' + String(idx + 1).padStart(3, '0'),
      difficulty: r[0],
      topic: r[1],
      topicLabel: TOPICS[r[1]] || r[1],
      prompt: r[2],
      correct: r[3],
      distractors: [r[4], r[5]],
      explain: r[6]
    };
  });

  function maxDiffForGrade(gradeId) {
    if (gradeId === 'p12') return 1;
    if (gradeId === 'p34') return 2;
    return 3;
  }

  function getQuestionsForGrade(gradeId) {
    var maxD = maxDiffForGrade(gradeId);
    return QUESTIONS.filter(function (q) { return q.difficulty <= maxD; });
  }

  function createQuizDeck(options) {
    var opts = options || {};
    var gradeId = opts.gradeId || 'p34';
    var rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    var pool = getQuestionsForGrade(gradeId).slice();
    var retryQueue = [];
    var mistakes = [];
    var topicStats = {};
    Object.keys(TOPICS).forEach(function (k) { topicStats[k] = { correct: 0, wrong: 0 }; });

    function shuffle(arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
      return arr;
    }

    // 3-Act ordering: Warm-Up (lower diff) -> Flow -> Climax (higher diff)
    var ordered = [];
    [1, 2, 3].forEach(function (d) {
      var bucket = pool.filter(function (q) { return q.difficulty === d; });
      shuffle(bucket);
      ordered = ordered.concat(bucket);
    });
    var cursor = 0;

    function nextGateQuestion() {
      var q;
      var isRetry = false;
      if (retryQueue.length > 0) {
        q = retryQueue.shift();
        isRetry = true;
      } else {
        if (cursor >= ordered.length) {
          shuffle(ordered);
          cursor = 0;
        }
        q = ordered[cursor++];
      }
      // Shuffle choices randomly across 3 lanes (0, 1, 2) with zero position bias
      var optsArr = [
        { text: q.correct, ok: true },
        { text: q.distractors[0], ok: false },
        { text: q.distractors[1], ok: false }
      ];
      shuffle(optsArr);
      var correctLane = 0;
      for (var i = 0; i < optsArr.length; i++) {
        if (optsArr[i].ok) correctLane = i;
      }
      return {
        id: q.id,
        topic: q.topic,
        topicLabel: q.topicLabel,
        prompt: q.prompt,
        choices: optsArr.map(function (o) { return o.text; }),
        correctLane: correctLane,
        correctText: q.correct,
        explain: q.explain,
        isRetry: isRetry
      };
    }

    function record(q, isCorrect) {
      if (topicStats[q.topic]) {
        if (isCorrect) topicStats[q.topic].correct++;
        else topicStats[q.topic].wrong++;
      }
      if (!isCorrect) {
        if (retryQueue.length < 8) {
          var orig = pool.find(function (item) { return item.id === q.id; });
          if (orig) retryQueue.push(orig);
        }
        if (!mistakes.some(function (m) { return m.id === q.id; }) && mistakes.length < 15) {
          mistakes.push({
            id: q.id,
            topicLabel: q.topicLabel,
            prompt: q.prompt,
            correctText: q.correctText,
            explain: q.explain
          });
        }
      }
      return {
        isCorrect: isCorrect,
        diagnostic: isCorrect
          ? ('✅ ถูกต้อง! ' + q.explain)
          : ('💡 คำตอบคือ "' + q.correctText + '" — ' + q.explain)
      };
    }

    function getSummary() {
      var correct = 0, wrong = 0;
      Object.keys(topicStats).forEach(function (k) {
        correct += topicStats[k].correct;
        wrong += topicStats[k].wrong;
      });
      var total = correct + wrong;
      return {
        correct: correct,
        wrong: wrong,
        total: total,
        accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
        topicStats: topicStats,
        mistakes: mistakes.slice()
      };
    }

    return {
      gradeId: gradeId,
      poolSize: pool.length,
      nextGateQuestion: nextGateQuestion,
      record: record,
      getSummary: getSummary
    };
  }

  var GAME_DATA = {
    stages: STAGES,
    rivalTypes: RIVAL_TYPES,
    TOPICS: TOPICS,
    QUESTIONS: QUESTIONS,
    getQuestionsForGrade: getQuestionsForGrade,
    createQuizDeck: createQuizDeck
  };

  global.GAME_DATA = GAME_DATA;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GAME_DATA;
  }
})(typeof window !== 'undefined' ? window : globalThis);
