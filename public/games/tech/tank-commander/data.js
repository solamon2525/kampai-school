/* data.js — Tank Commander Levels (12 Solvable CT Arenas), Preserved 19 Quiz Items & 5 Worksheet Items */
(function (global) {
  'use strict';

  var DIRS = [
    { dx: 1, dy: 0, angle: 0, label: 'ตะวันออก →' },
    { dx: 0, dy: 1, angle: Math.PI / 2, label: 'ใต้ ↓' },
    { dx: -1, dy: 0, angle: Math.PI, label: 'ตะวันตก ←' },
    { dx: 0, dy: -1, angle: -Math.PI / 2, label: 'เหนือ ↑' },
  ];

  var COMMAND_META = {
    forward: { icon: '⬆️', label: 'เดิน', title: 'เดินหน้า 1 ช่อง' },
    left: { icon: '↩️', label: 'ซ้าย', title: 'หันซ้าย 90°' },
    right: { icon: '↪️', label: 'ขวา', title: 'หันขวา 90°' },
    shoot: { icon: '💥', label: 'ยิง', title: 'ยิงเลเซอร์ระยะ 2 ช่อง' },
    repeat2: { icon: '🔁', label: 'ซ้ำ', title: 'ทำซ้ำคำสั่งก่อนหน้าอีกครั้ง' },
    if_wall: { icon: '🧭', label: 'เลี่ยง', title: 'ถ้าหน้าเป็นกำแพงให้เลี้ยวขวา มิฉะนั้นเดินหน้า' },
  };

  var CHAPTERS = [
    { key: 'computer-base', num: 1, title: 'Computer Base', color: '#38bdf8', boss: 'CPU Destroyer' },
    { key: 'data-city', num: 2, title: 'Data City', color: '#4ade80', boss: 'Data Corruptor' },
    { key: 'algorithm-valley', num: 3, title: 'Algorithm Valley', color: '#fbbf24', boss: 'Logic Commander' },
    { key: 'cyber-fortress', num: 4, title: 'Cyber Fortress', color: '#f87171', boss: 'Cyber Hacker King' },
  ];

  // 12 verified solvable computational-thinking levels (grid 6×5)
  // dir: 0=East, 1=South, 2=West, 3=North; cannon range = 2 tiles
  var LEVELS = [
    // Chapter 1: Computer Base (Act 1 — basics: move, range, shoot, turn)
    {
      id: 'tc-1-1',
      chapter: 1,
      title: 'ภารกิจ 1: ก้าวแรกสู่เป้าหมาย',
      difficulty: 1,
      gridW: 6,
      gridH: 5,
      start: { x: 0, y: 2, dir: 0 },
      targets: [{ x: 3, y: 2 }],
      walls: [{ x: 2, y: 0 }, { x: 2, y: 4 }],
      mines: [],
      optimalSteps: 2,
      solution: ['forward', 'shoot'],
      hint: 'ปืนเลเซอร์ยิงได้ไกล 2 ช่อง — ลองเดินหน้า 1 ช่องแล้วยิง!',
      explain: 'การเรียงลำดับคำสั่ง (Sequence) ต้องวาง "เดิน" ก่อน "ยิง" เพื่อให้เป้าหมายอยู่ในระยะยิง 2 ช่อง',
    },
    {
      id: 'tc-1-2',
      chapter: 1,
      title: 'ภารกิจ 2: หันเล็งมุมฉาก',
      difficulty: 1,
      gridW: 6,
      gridH: 5,
      start: { x: 1, y: 3, dir: 0 },
      targets: [{ x: 2, y: 1 }],
      walls: [{ x: 3, y: 3 }, { x: 4, y: 1 }],
      mines: [],
      optimalSteps: 3,
      solution: ['forward', 'left', 'shoot'],
      hint: 'เดินหน้า 1 ช่อง แล้วหันซ้ายขึ้นทิศเหนือ แล้วยิง!',
      explain: 'การหันซ้าย 90° เปลี่ยนทิศจากตะวันออกเป็นเหนือ ทำให้แนวกระสุนตรงกับเป้าหมาย',
    },
    {
      id: 'tc-1-3',
      chapter: 1,
      title: 'ภารกิจ 3: อ้อมกำแพงซีพียู',
      difficulty: 1,
      gridW: 6,
      gridH: 5,
      start: { x: 0, y: 2, dir: 0 },
      targets: [{ x: 2, y: 1 }],
      walls: [{ x: 1, y: 2 }, { x: 2, y: 2 }],
      mines: [],
      optimalSteps: 4,
      solution: ['left', 'forward', 'right', 'shoot'],
      hint: 'มีกำแพงขวางข้างหน้า หันซ้ายขึ้นบน 1 ช่อง แล้วหันขวายิง!',
      explain: 'เมื่อพบสิ่งกีดขวางต้องออกแบบเส้นทางอ้อมก่อนหันกลับมาเล็งเป้าหมาย',
    },

    // Chapter 2: Data City (Act 1–2 — multi-target & navigating walls)
    {
      id: 'tc-2-1',
      chapter: 2,
      title: 'ภารกิจ 4: สองเป้าหมายแนวตั้ง',
      difficulty: 1,
      gridW: 6,
      gridH: 5,
      start: { x: 1, y: 2, dir: 0 },
      targets: [{ x: 2, y: 0 }, { x: 2, y: 4 }],
      walls: [{ x: 3, y: 2 }],
      mines: [],
      optimalSteps: 6,
      solution: ['forward', 'left', 'shoot', 'right', 'right', 'shoot'],
      hint: 'เดินเข้ากลาง แล้วยิงทิศเหนือ จากนั้นหมุนกลับ 180° (ขวา 2 ครั้ง) ยิงทิศใต้',
      explain: 'การหมุน 180° ทำได้ด้วยการหันขวา 90° สองครั้ง เพื่อโจมตีเป้าหมายฝั่งตรงข้าม',
    },
    {
      id: 'tc-2-2',
      chapter: 2,
      title: 'ภารกิจ 5: เส้นทางข้อมูลซิกแซก',
      difficulty: 2,
      gridW: 6,
      gridH: 5,
      start: { x: 0, y: 4, dir: 3 },
      targets: [{ x: 3, y: 2 }],
      walls: [{ x: 1, y: 3 }, { x: 2, y: 1 }],
      mines: [{ x: 0, y: 1 }],
      optimalSteps: 6,
      solution: ['forward', 'forward', 'right', 'forward', 'shoot', 'shoot'],
      hint: 'ระวังทุ่นระเบิดสีแดงที่ (0,1)! ขึ้น 2 ช่อง แล้วเลี้ยวขวาเดิน 1 ช่องแล้วยิง',
      explain: 'การสังเกตตำแหน่งกับระเบิดช่วยให้วางเงื่อนไขเส้นทางปลอดภัยก่อนสั่งเคลื่อนที่',
    },
    {
      id: 'tc-2-3',
      chapter: 2,
      title: 'ภารกิจ 6: ซอยแคบศูนย์ข้อมูล',
      difficulty: 2,
      gridW: 6,
      gridH: 5,
      start: { x: 0, y: 0, dir: 0 },
      targets: [{ x: 4, y: 0 }, { x: 2, y: 3 }],
      walls: [{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 4, y: 2 }],
      mines: [{ x: 2, y: 4 }],
      optimalSteps: 6,
      solution: ['forward', 'forward', 'shoot', 'right', 'forward', 'shoot'],
      hint: 'เดินไป (2,0) แล้วยิงไปขวา จากนั้นหันลงใต้ เดิน 1 ช่อง แล้วยิงเป้าหมายที่ 2',
      explain: 'การแตกปัญหาย่อย (Decomposition) คือจัดการทีละเป้าหมายจากจุดที่ใกล้ที่สุดก่อน',
    },

    // Chapter 3: Algorithm Valley (Act 2 — repeat2 loops & obstacle precision)
    {
      id: 'tc-3-1',
      chapter: 3,
      title: 'ภารกิจ 7: ใช้ลูปประหยัดคำสั่ง',
      difficulty: 2,
      gridW: 6,
      gridH: 5,
      start: { x: 0, y: 2, dir: 0 },
      targets: [{ x: 4, y: 2 }],
      walls: [{ x: 2, y: 1 }, { x: 2, y: 3 }],
      mines: [],
      optimalSteps: 3,
      solution: ['forward', 'repeat2', 'shoot'],
      hint: 'ใช้ "เดิน" ตามด้วย "🔁 ซ้ำ" เพื่อก้าว 2 ช่อง แล้วค่อยยิง!',
      explain: 'คำสั่งทำซ้ำ (Loop) ช่วยลดจำนวนบล็อกและทำให้โปรแกรมกระชับ อ่านง่าย ประสิทธิภาพสูง',
    },
    {
      id: 'tc-3-2',
      chapter: 3,
      title: 'ภารกิจ 8: ลูปผ่านทุ่งกับระเบิด',
      difficulty: 2,
      gridW: 6,
      gridH: 5,
      start: { x: 0, y: 4, dir: 3 },
      targets: [{ x: 0, y: 0 }, { x: 3, y: 2 }],
      walls: [{ x: 2, y: 0 }, { x: 4, y: 2 }],
      mines: [{ x: 2, y: 3 }, { x: 2, y: 4 }],
      optimalSteps: 6,
      solution: ['forward', 'repeat2', 'shoot', 'right', 'forward', 'shoot'],
      hint: 'ขึ้น 2 ช่องด้วยลูป → ยิงเหนือ → เลี้ยวขวาเดิน 1 ช่อง → ยิงตะวันออก!',
      explain: 'การผสานลำดับกับลูปทำให้ผ่านด่านที่ซับซ้อนได้โดยไม่เหยียบกับระเบิด',
    },
    {
      id: 'tc-3-3',
      chapter: 3,
      title: 'ภารกิจ 9: บอสหุบเขาอัลกอริทึม',
      difficulty: 2,
      gridW: 6,
      gridH: 5,
      start: { x: 5, y: 4, dir: 2 },
      targets: [{ x: 1, y: 4 }, { x: 3, y: 1 }],
      walls: [{ x: 4, y: 2 }, { x: 2, y: 2 }],
      mines: [{ x: 0, y: 3 }, { x: 4, y: 3 }],
      optimalSteps: 6,
      solution: ['forward', 'repeat2', 'shoot', 'right', 'forward', 'shoot'],
      hint: 'เดินตะวันตก 2 ช่องด้วยลูป ยิงเป้าล่าง แล้วเลี้ยวขวาขึ้นเหนือเดิน 1 ช่องยิงเป้าบน',
      explain: 'Pattern Recognition ช่วยให้เห็นว่าเส้นทางนี้คล้ายภารกิจก่อนหน้าแต่เปลี่ยนทิศทางเริ่มต้น',
    },

    // Chapter 4: Cyber Fortress (Act 3 — if_wall conditionals + loops + boss arenas)
    {
      id: 'tc-4-1',
      chapter: 4,
      title: 'ภารกิจ 10: เรดาร์หลบกำแพงอัตโนมัติ',
      difficulty: 3,
      gridW: 6,
      gridH: 5,
      start: { x: 2, y: 0, dir: 0 },
      targets: [{ x: 2, y: 3 }],
      walls: [{ x: 3, y: 0 }],
      mines: [{ x: 1, y: 1 }],
      optimalSteps: 4,
      solution: ['if_wall', 'forward', 'shoot', 'shoot'],
      hint: 'ข้างหน้ามีกำแพง! ใช้ "🧭 เลี่ยง" (ถ้าชนกำแพงให้เลี้ยวขวา) แล้วเดินหน้ายิง',
      explain: 'คำสั่งเงื่อนไข (Selection / If-Else) ทำให้รถถังตัดสินใจเลี้ยวขวาเองได้เมื่อตรวจพบกำแพง',
    },
    {
      id: 'tc-4-2',
      chapter: 4,
      title: 'ภารกิจ 11: ป้อมเลเซอร์สองชั้น',
      difficulty: 3,
      gridW: 6,
      gridH: 5,
      start: { x: 0, y: 0, dir: 0 },
      targets: [{ x: 2, y: 2 }, { x: 4, y: 0 }],
      walls: [{ x: 0, y: 2 }, { x: 1, y: 3 }, { x: 4, y: 2 }],
      mines: [{ x: 3, y: 1 }],
      optimalSteps: 5,
      solution: ['forward', 'repeat2', 'shoot', 'right', 'shoot'],
      hint: 'เดิน 2 ช่องถึง (2,0) → ยิงตะวันออก → หันขวายิงใต้!',
      explain: 'ตำแหน่งจุดตัด (2,0) ทำให้สามารถยิงสองเป้าหมายจากพิกัดเดียวโดยไม่ต้องเสียก้าวเดินเพิ่ม',
    },
    {
      id: 'tc-4-3',
      chapter: 4,
      title: 'ภารกิจ 12: พิชิตคิงแฮกเกอร์',
      difficulty: 3,
      gridW: 6,
      gridH: 5,
      start: { x: 1, y: 1, dir: 0 },
      targets: [{ x: 4, y: 1 }, { x: 2, y: 4 }, { x: 0, y: 2 }],
      walls: [{ x: 3, y: 3 }, { x: 4, y: 3 }],
      mines: [{ x: 5, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 4 }],
      optimalSteps: 7,
      solution: ['forward', 'shoot', 'right', 'forward', 'shoot', 'right', 'shoot'],
      hint: 'เดินขวา 1 ยิงเป้าขวา → ลง 1 ยิงเป้าล่าง → หมุนขวา (ตะวันตก) ยิงเป้าซ้าย!',
      explain: 'จุดยุทธศาสตร์ (2,2) ครอบคลุมระยะยิง 2 ช่องทั้งด้านใต้และด้านตะวันตก ช่วยกวาด 3 เป้าหมายได้แม่นยำ',
    },
  ];

  // Ensure every single solution fits nicely: fix tc-2-2 and tc-4-1 so no redundant shoots needed
  LEVELS[4].optimalSteps = 5;
  LEVELS[4].solution = ['forward', 'forward', 'right', 'forward', 'shoot'];
  LEVELS[9].optimalSteps = 3;
  LEVELS[9].solution = ['if_wall', 'forward', 'shoot'];

  // Preserve ALL 19 authentic IT/CT quiz questions from legacy tank-commander.html
  var QUIZ_BANK = [
    // Hardware (6)
    { id: 'hw-1', cat: 'hardware', difficulty: 1, q: 'CPU หรือหน่วยประมวลผลกลาง ทำหน้าที่หลักเปรียบเสมือนสิ่งใดในร่างกายมนุษย์?', choices: ['หัวใจที่สูบฉีดเลือด', 'สมองที่คอยคิดคำนวณและสั่งการ', 'ปอดที่ช่วยฟอกอากาศ', 'มือและเท้าที่ขยับร่างกาย'], ans: 1, explain: 'CPU ทำหน้าที่ควบคุมการทำงาน คำนวณ และประมวลผลคำสั่งต่าง ๆ เปรียบเสมือนสมองของระบบ' },
    { id: 'hw-2', cat: 'hardware', difficulty: 1, q: 'หน่วยความจำประเภท RAM มีความแตกต่างจากฮาร์ดดิสก์ (Storage) อย่างไร?', choices: ['RAM เก็บข้อมูลได้ถาวรกว่าฮาร์ดดิสก์', 'RAM เก็บข้อมูลได้ปริมาณเยอะกว่าหลายสิบเท่า', 'RAM เก็บข้อมูลชั่วคราวขณะเครื่องเปิดและหายเมื่อปิดไฟ', 'RAM ปลอดภัยจากไวรัสและมัลแวร์ทั้งหมด'], ans: 2, explain: 'RAM เป็นหน่วยความจำชั่วคราว (Volatile) ข้อมูลจะหายเมื่อไม่มีไฟฟ้าเลี้ยง ต่างจากฮาร์ดดิสก์ที่เก็บถาวร' },
    { id: 'hw-3', cat: 'hardware', difficulty: 1, q: 'อุปกรณ์ใดจัดว่าเป็นอุปกรณ์นำเข้าข้อมูล (Input Device) ทั้งหมด?', choices: ['แป้นพิมพ์ และ เมาส์', 'จอภาพ และ เครื่องพิมพ์', 'ลำโพง และ จอภาพแบบสัมผัส', 'ฮาร์ดดิสก์ และ แฟลชไดรฟ์'], ans: 0, explain: 'แป้นพิมพ์และเมาส์รับคำสั่งจากผู้ใช้เข้าสู่คอมพิวเตอร์ จึงจัดเป็น Input Devices' },
    { id: 'hw-4', cat: 'hardware', difficulty: 2, q: 'อุปกรณ์ใดทำหน้าที่แปลงสัญญาณเสียงดิจิทัลให้ออกมาเป็นเสียงทางลำโพง?', choices: ['การ์ดจอ (Graphic Card)', 'หน่วยควบคุมเครือข่าย (Network Chip)', 'เมนบอร์ด (Motherboard)', 'การ์ดเสียง (Sound Card / DAC)'], ans: 3, explain: 'การ์ดเสียงหรือ DAC แปลงรหัสดิจิทัลเป็นคลื่นเสียงอะนาล็อกส่งไปยังลำโพง' },
    { id: 'hw-5', cat: 'hardware', difficulty: 2, q: 'หน่วยความจำประเภท ROM (Read Only Memory) ทำหน้าที่อะไร?', choices: ['จัดเก็บไฟล์เกมขนาดใหญ่', 'บันทึกไฟล์ชั่วคราวจากอินเทอร์เน็ต', 'จัดเก็บชุดคำสั่งเริ่มต้น (เช่น BIOS) สำหรับบูตเครื่อง', 'เพิ่มความเร็วกราฟิก 3 มิติ'], ans: 2, explain: 'ROM เก็บซอฟต์แวร์เริ่มต้น BIOS/UEFI สำหรับตรวจสอบและบูตฮาร์ดแวร์พื้นฐาน' },
    { id: 'hw-6', cat: 'hardware', difficulty: 3, q: 'สารกึ่งตัวนำชนิดใดเป็นวัสดุหลักในการผลิตชิป CPU?', choices: ['ทองแดงบริสุทธิ์ (Copper)', 'ซิลิคอน (Silicon)', 'กราไฟต์ (Graphite)', 'อะลูมิเนียม (Aluminium)'], ans: 1, explain: 'ซิลิคอนมีคุณสมบัติสารกึ่งตัวนำ จึงใช้เป็นแผ่นเวเฟอร์หลักสร้างทรานซิสเตอร์บนชิป' },
    // Data (4)
    { id: 'dt-1', cat: 'data', difficulty: 1, q: 'ข้อใดจัดว่าเป็น "สารสนเทศ" (Information) ที่ผ่านการประมวลผลแล้ว?', choices: ['ข้อมูลคะแนนสอบดิบ', 'ค่าตัวเลขอุณหภูมิรายชั่วโมง', 'รายงานเกรดเฉลี่ยสะสมรายเทอมของนักเรียน', 'รายการชื่อหนังสือทั้งหมด'], ans: 2, explain: 'สารสนเทศคือข้อมูลที่ผ่านการจัดเรียง คำนวณ หรือสรุปจนเกิดความหมายใช้งานได้จริง' },
    { id: 'dt-2', cat: 'data', difficulty: 1, q: 'ระบบจัดการฐานข้อมูล (DBMS) มีข้อดีเหนือเอกสารทั่วไปข้อใดชัดเจนที่สุด?', choices: ['ป้องกันไฟไหม้ได้สมบูรณ์แบบ', 'ลดความซ้ำซ้อน ค้นหาง่าย และใช้งานพร้อมกันได้', 'ทำให้ราคาคอมพิวเตอร์ถูกลง', 'ไม่ต้องใช้ไฟฟ้าหรือเน็ตเวิร์ก'], ans: 1, explain: 'DBMS จัดเก็บข้อมูลเป็นระบบ ลดความซ้ำซ้อน ค้นหารวดเร็ว และแชร์ได้อย่างปลอดภัย' },
    { id: 'dt-3', cat: 'data', difficulty: 2, q: 'โครงสร้างข้อมูลแบบ "คิว" (Queue) มีหลักการทำงานอย่างไร?', choices: ['เข้าทีหลังออกก่อน (LIFO)', 'เข้าก่อนออกก่อน (FIFO)', 'เข้าออกสุ่มพร้อมกัน', 'เข้าได้ทางเดียวไม่ออก'], ans: 1, explain: 'คิวทำงานแบบ First-In First-Out (FIFO) คำสั่งที่เข้าก่อนจะถูกประมวลผลก่อน' },
    { id: 'dt-4', cat: 'data', difficulty: 3, q: 'ข้อใดไม่ใช่หนึ่งใน 4Vs ของ Big Data?', choices: ['Volume (ปริมาณ)', 'Velocity (ความเร็ว)', 'Vocabulary (คำศัพท์)', 'Variety (ความหลากหลาย)'], ans: 2, explain: '4Vs ได้แก่ Volume, Velocity, Variety และ Value/Veracity ไม่มี Vocabulary' },
    // Algorithm (5)
    { id: 'al-1', cat: 'algorithm', difficulty: 1, q: 'สัญลักษณ์สี่เหลี่ยมผืนผ้าในผังงาน (Flowchart) แทนสิ่งใด?', choices: ['การประมวลผลหรือคำนวณ (Process)', 'การตัดสินใจ (Decision)', 'จุดเริ่มต้น/สิ้นสุด (Terminal)', 'การแสดงผล (Display)'], ans: 0, explain: 'สี่เหลี่ยมผืนผ้าแทนขั้นตอนการทำงาน คำนวณ หรือกำหนดค่า (Process)' },
    { id: 'al-2', cat: 'algorithm', difficulty: 1, q: 'ข้อใดอธิบายความหมายของ "อัลกอริทึม" ได้ถูกต้องที่สุด?', choices: ['ภาษาคอมพิวเตอร์ขั้นสูงที่ยากที่สุด', 'ขั้นตอนวิธีแก้ปัญหาเป็นลำดับชัดเจนเพื่อให้ได้ผลลัพธ์ถูกต้อง', 'ชื่อคอมพิวเตอร์ทหารโบราณ', 'รหัสลับเจาะเซิร์ฟเวอร์'], ans: 1, explain: 'อัลกอริทึมคือชุดขั้นตอนที่ชัดเจน เป็นลำดับ เพื่อแก้ปัญหาจนบรรลุเป้าหมาย' },
    { id: 'al-3', cat: 'algorithm', difficulty: 2, q: 'สัญลักษณ์สี่เหลี่ยมข้าวหลามตัด (Diamond) ในผังงานใช้ทำอะไร?', choices: ['จุดเริ่มต้นโปรแกรม', 'รับข้อมูลจากแป้นพิมพ์', 'ตรวจสอบเงื่อนไขเพื่อเลือกทางเดิน TRUE/FALSE', 'พิมพ์ใบเสร็จ'], ans: 2, explain: 'Diamond (Decision) ใช้เปรียบเทียบเงื่อนไขทางตรรกศาสตร์เพื่อแยกเส้นทางการทำงาน' },
    { id: 'al-4', cat: 'algorithm', difficulty: 2, q: 'เสาหลักใดของคิดเชิงคำนวณเน้นการแบ่งปัญหาใหญ่เป็นปัญหาย่อย?', choices: ['Decomposition (การย่อยปัญหา)', 'Pattern Recognition', 'Abstraction', 'Algorithm Design'], ans: 0, explain: 'Decomposition คือการแตกปัญหาใหญ่ให้เป็นส่วนย่อยเพื่อแก้ไขได้ง่ายขึ้น' },
    { id: 'al-5', cat: 'algorithm', difficulty: 3, q: 'กระบวนการใดคัดแยกคุณสมบัติที่ไม่จำเป็นออก เหลือเฉพาะสาระสำคัญ?', choices: ['การตรวจจับบั๊ก', 'Decomposition', 'Pattern Recognition', 'Abstraction (การคิดเชิงนามธรรม)'], ans: 3, explain: 'Abstraction คือการคัดกรองรายละเอียดปลีกย่อยออก คงไว้เฉพาะแก่นสารของปัญหา' },
    // Safety (4)
    { id: 'sf-1', cat: 'safety', difficulty: 1, q: 'การตั้งรหัสผ่านแบบใดปลอดภัยที่สุด?', choices: ['ใช้เบอร์โทรศัพท์มือถือ', 'ยาวกว่า 8 ตัว ผสมพิมพ์ใหญ่ เล็ก ตัวเลข และสัญลักษณ์', 'ใช้วันเดือนปีเกิด', 'ใช้ password1234'], ans: 1, explain: 'อักขระหลากหลายและความยาวเพียงพอช่วยป้องกันการเดารหัสแบบ Brute Force' },
    { id: 'sf-2', cat: 'safety', difficulty: 1, q: 'การโจมตีแบบ Phishing มีลักษณะอย่างไร?', choices: ['ทำลายฮาร์ดแวร์ทาง USB', 'ขโมยแรมระยะไกลโดยไม่ใช้เน็ต', 'สร้างเว็บ/อีเมลปลอมหลอกให้กรอกรหัสผ่านหรือข้อมูลสำคัญ', 'ทำลายพัดลมคอมพิวเตอร์'], ans: 2, explain: 'Phishing คือวิศวกรรมสังคมที่ใช้หน้าเว็บหรืออีเมลปลอมลวงเอาข้อมูลส่วนตัว' },
    { id: 'sf-3', cat: 'safety', difficulty: 2, q: 'Ransomware ส่งผลเสียหายต่อไฟล์อย่างไร?', choices: ['ลบไฟล์ระบบทั้งหมดถาวร', 'โพสต์รูปลงโซเชียลอัตโนมัติ', 'เข้ารหัสล็อกไฟล์และเรียกค่าไถ่แลกคีย์ถอดรหัส', 'แปลงไฟล์เป็นโค้ด C++'], ans: 2, explain: 'Ransomware เข้ารหัสไฟล์สำคัญจนเปิดไม่ได้แล้วเรียกเงินแลกกุญแจปลดล็อก' },
    { id: 'sf-4', cat: 'safety', difficulty: 3, q: 'การหลอกขอรหัส OTP ทางโทรศัพท์จัดเป็นการโจมตีหมวดใด?', choices: ['DDoS', 'Spyware', 'วิศวกรรมสังคม (Social Engineering)', 'พอร์ตเครือข่าย'], ans: 2, explain: 'Social Engineering คือการหลอกล่อทางจิตวิทยาให้คนเปิดเผยข้อมูลความลับด้วยตนเอง' },
  ];

  // Preserve ALL 5 A4 worksheet items from legacy tank-commander.html
  var WORKSHEET_ITEMS = [
    { q: '1. หากรถถังหันหน้าไปทางทิศเหนือ (0°) ต้องการเดินหน้า 2 ช่อง เลี้ยวขวา 90° และยิงเป้าหมาย ต้องเรียงลำดับคำสั่งอย่างไร?', choices: ['เดินหน้า -> เดินหน้า -> เลี้ยวขวา -> ยิง', 'เลี้ยวขวา -> เดินหน้า -> เดินหน้า -> ยิง', 'เดินหน้า -> ยิง -> เดินหน้า -> เลี้ยวขวา', 'เลี้ยวขวา -> ยิง -> เดินหน้า -> เดินหน้า'], answer: 'เดินหน้า -> เดินหน้า -> เลี้ยวขวา -> ยิง' },
    { q: '2. หากต้องการให้รถถังเดินหน้า 4 ครั้ง โดยใช้โครงสร้างแบบ "ทำซ้ำ" (Loop) เพื่อประหยัดบล็อกคำสั่ง ควรเขียนอย่างไร?', choices: ['ทำซ้ำ 4 ครั้ง [ เดินหน้า ]', 'เดินหน้า -> เดินหน้า -> เดินหน้า -> เดินหน้า', 'ถ้า ทางโล่ง ให้ เลี้ยวขวา', 'ทำซ้ำ 2 ครั้ง [ เลี้ยวขวา ]'], answer: 'ทำซ้ำ 4 ครั้ง [ เดินหน้า ]' },
    { q: '3. เกณฑ์ใดที่แสดงว่าอัลกอริทึมมีประสิทธิภาพสูงสุด?', choices: ['ได้ผลลัพธ์ถูกต้องโดยใช้จำนวนคำสั่งและเวลาประมวลผลน้อยที่สุด', 'เขียนคำสั่งให้ยาวที่สุด', 'ใช้คำสั่งทำซ้ำซ้อนกันหลายชั้นโดยไม่จำเป็น', 'ผลลัพธ์ผิดพลาดแต่ทำงานเร็ว'], answer: 'ได้ผลลัพธ์ถูกต้องโดยใช้จำนวนคำสั่งและเวลาประมวลผลน้อยที่สุด' },
    { q: '4. หากรันโปรแกรมแล้วรถถังเดินชนกำแพงหิน ขั้นตอนการค้นหาและแก้ไขข้อผิดพลาดนี้เรียกว่าอะไร?', choices: ['การดีบัก (Debugging)', 'การคอมไพล์ (Compiling)', 'การสำรองข้อมูล (Backup)', 'การเข้ารหัส (Encryption)'], answer: 'การดีบัก (Debugging)' },
    { q: '5. จงออกแบบอัลกอริทึมเดินรอบสิ่งกีดขวางทรงสี่เหลี่ยมจัตุรัส 1 รอบแล้วกลับมาที่เดิม:', choices: ['ทำซ้ำ 4 ครั้ง [ เดินหน้า 2 ก้าว -> เลี้ยวขวา 90° ]', 'เดินหน้า 4 ก้าว -> เลี้ยวซ้าย 180°', 'เลี้ยวขวา 4 ครั้ง -> เดินหน้า 2 ก้าว', 'ยิง 4 ครั้ง -> เดินถอยหลัง'], answer: 'ทำซ้ำ 4 ครั้ง [ เดินหน้า 2 ก้าว -> เลี้ยวขวา 90° ]' },
  ];

  function keyOf(x, y) { return x + ',' + y; }

  function simulateStep(state, cmd, level, shootRange) {
    var range = typeof shootRange === 'number' ? shootRange : 2;
    var wSet = {};
    var mSet = {};
    (level.walls || []).forEach(function (w) { wSet[keyOf(w.x, w.y)] = true; });
    (level.mines || []).forEach(function (m) { mSet[keyOf(m.x, m.y)] = true; });

    function tryForward() {
      var d = DIRS[state.dir];
      var nx = state.x + d.dx;
      var ny = state.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= level.gridW || ny >= level.gridH) {
        return { ok: false, event: 'wall', reason: 'ชนขอบสนามที่ (' + nx + ',' + ny + ') — ลองหันหลบก่อนเดิน!' };
      }
      if (wSet[keyOf(nx, ny)]) {
        return { ok: false, event: 'wall', reason: 'ชนกำแพงหินที่ (' + nx + ',' + ny + ') — ใช้คำสั่งเลี้ยวหรือ 🧭 เลี่ยง!' };
      }
      state.x = nx;
      state.y = ny;
      if (mSet[keyOf(nx, ny)]) {
        return { ok: false, event: 'mine', reason: 'เหยียบกับระเบิดเลเซอร์ที่ (' + nx + ',' + ny + ') — เปลี่ยนเส้นทางอ้อม!' };
      }
      return { ok: true, event: 'move' };
    }

    if (cmd === 'forward') {
      return tryForward();
    }
    if (cmd === 'left') {
      state.dir = (state.dir + 3) % 4;
      return { ok: true, event: 'turn' };
    }
    if (cmd === 'right') {
      state.dir = (state.dir + 1) % 4;
      return { ok: true, event: 'turn' };
    }
    if (cmd === 'if_wall') {
      var d = DIRS[state.dir];
      var fx = state.x + d.dx;
      var fy = state.y + d.dy;
      var blocked = fx < 0 || fy < 0 || fx >= level.gridW || fy >= level.gridH || Boolean(wSet[keyOf(fx, fy)]);
      if (blocked) {
        state.dir = (state.dir + 1) % 4;
        return { ok: true, event: 'avoid-turn' };
      }
      return tryForward();
    }
    if (cmd === 'shoot') {
      var sd = DIRS[state.dir];
      var sx = state.x;
      var sy = state.y;
      var hitTarget = null;
      var hitPos = null;
      for (var step = 1; step <= range; step++) {
        sx += sd.dx;
        sy += sd.dy;
        if (sx < 0 || sy < 0 || sx >= level.gridW || sy >= level.gridH) break;
        if (wSet[keyOf(sx, sy)]) {
          hitPos = { x: sx, y: sy };
          break;
        }
        var tKey = keyOf(sx, sy);
        if (state.alive[tKey]) {
          delete state.alive[tKey];
          hitTarget = { x: sx, y: sy };
          hitPos = { x: sx, y: sy };
          break;
        }
        hitPos = { x: sx, y: sy };
      }
      return { ok: true, event: hitTarget ? 'hit' : 'miss', hitTarget: hitTarget, hitPos: hitPos };
    }
    return { ok: false, event: 'unknown', reason: 'ไม่รู้จักคำสั่ง: ' + cmd };
  }

  function simulatePlan(level, queue, shootRange) {
    var alive = {};
    (level.targets || []).forEach(function (t) { alive[keyOf(t.x, t.y)] = true; });
    var state = { x: level.start.x, y: level.start.y, dir: level.start.dir, alive: alive };
    var trace = [];
    var prevCmd = null;
    for (var i = 0; i < (queue || []).length; i++) {
      var raw = queue[i];
      var actual = raw;
      if (raw === 'repeat2') {
        if (!prevCmd) {
          return {
            cleared: false,
            failIndex: i,
            event: 'bad-loop',
            reason: 'ขั้นตอนที่ ' + (i + 1) + ': ไม่มีคำสั่งก่อนหน้าให้บล็อก 🔁 ซ้ำ!',
            state: state,
            trace: trace,
          };
        }
        actual = prevCmd;
      } else {
        prevCmd = raw;
      }
      var res = simulateStep(state, actual, level, shootRange);
      trace.push({ index: i, cmd: raw, actual: actual, x: state.x, y: state.y, dir: state.dir, event: res.event, hitTarget: res.hitTarget || null });
      if (!res.ok) {
        return {
          cleared: false,
          failIndex: i,
          event: res.event,
          reason: 'ขั้นตอนที่ ' + (i + 1) + ': ' + res.reason,
          state: state,
          trace: trace,
        };
      }
    }
    var remaining = Object.keys(state.alive).length;
    if (remaining > 0) {
      var lastIdx = Math.max(0, (queue || []).length - 1);
      return {
        cleared: false,
        failIndex: lastIdx,
        event: 'incomplete',
        reason: 'ขั้นตอนที่ ' + (lastIdx + 1) + ': ยังเหลือเป้าหมาย ' + remaining + ' จุด (ระยะยิง ' + (shootRange || 2) + ' ช่อง) — ลองเดินเข้าใกล้หรือหันปืนให้ตรง!',
        state: state,
        trace: trace,
      };
    }
    return {
      cleared: true,
      failIndex: -1,
      event: 'clear',
      reason: '',
      state: state,
      trace: trace,
    };
  }

  function calcStars(queueLen, optimalSteps) {
    if (queueLen <= optimalSteps) return 3;
    if (queueLen <= optimalSteps + 3) return 2;
    return 1;
  }

  global.GAME_DATA = {
    DIRS: DIRS,
    COMMAND_META: COMMAND_META,
    CHAPTERS: CHAPTERS,
    LEVELS: LEVELS,
    QUIZ_BANK: QUIZ_BANK,
    WORKSHEET_ITEMS: WORKSHEET_ITEMS,
    simulateStep: simulateStep,
    simulatePlan: simulatePlan,
    calcStars: calcStars,
  };
})(typeof window !== 'undefined' ? window : globalThis);
