/* Puzzle Board Default Curriculum Dataset (Thai + Math across 3 puzzle types) — plain script IIFE */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);

  root.GAME_DATA = {
    title: 'กระดานพัซเซิลพิชิตโจทย์ — ไทย & คณิต',
    items: [
      {
        id: 'pb-seq-1',
        puzzleType: 'sequence-order',
        prompt: 'เรียงจำนวนต่อไปนี้จากน้อยไปมาก',
        tiles: ['36', '18', '45', '27'],
        answer: ['18', '27', '36', '45'],
        difficulty: 1,
        explain: 'เรียงจากค่าน้อยไปมาก: 18 < 27 < 36 < 45 (เพิ่มขึ้นทีละ 9)',
      },
      {
        id: 'pb-seq-2',
        puzzleType: 'sequence-order',
        prompt: 'เรียงประโยคภาษาไทยให้ได้ใจความสมบูรณ์',
        tiles: ['หนังสือ', 'น้อง', 'อ่าน'],
        answer: ['น้อง', 'อ่าน', 'หนังสือ'],
        difficulty: 1,
        explain: 'โครงสร้างประโยคพื้นฐานคือ ประธาน (น้อง) + กริยา (อ่าน) + กรรม (หนังสือ)',
      },
      {
        id: 'pb-match-1',
        puzzleType: 'match-combine',
        prompt: 'จับคู่เศษส่วนกับทศนิยมที่เท่ากัน',
        pairs: [
          { id: 'f1', left: '1/2', right: '0.5' },
          { id: 'f2', left: '1/4', right: '0.25' },
          { id: 'f3', left: '3/4', right: '0.75' },
        ],
        difficulty: 1,
        explain: 'หารตัวเศษด้วยตัวส่วน: 1÷2 = 0.5, 1÷4 = 0.25 และ 3÷4 = 0.75',
      },
      {
        id: 'pb-eq-1',
        puzzleType: 'equation-tile',
        prompt: 'สร้างสมการให้ได้คำตอบเท่ากับ 12',
        tiles: ['4', '+', '8', '×', '2', '3'],
        target: 12,
        minTokens: 3,
        maxSlots: 3,
        answer: ['4', '+', '8'],
        difficulty: 1,
        explain: 'ตัวอย่างที่ถูกต้อง: 4 + 8 = 12',
      },
      {
        id: 'pb-eq-2',
        puzzleType: 'equation-tile',
        prompt: 'สร้างสมการให้ได้คำตอบเท่ากับ 14 (ระวังลำดับการคูณก่อนบวก!)',
        tiles: ['2', '+', '3', '×', '4', '1'],
        target: 14,
        minTokens: 3,
        maxSlots: 5,
        answer: ['2', '+', '3', '×', '4'],
        difficulty: 2,
        explain: 'คูณก่อนบวกเสมอ: 3 × 4 = 12 แล้วบวก 2 เท่ากับ 14',
      },
      {
        id: 'pb-match-2',
        puzzleType: 'match-combine',
        prompt: 'จับคู่สำนวนไทยกับความหมายที่ตรงกัน',
        pairs: [
          { id: 'th1', left: 'น้ำขึ้นให้รีบตัก', right: 'มีโอกาสดีควรรีบทำ' },
          { id: 'th2', left: 'ช้าๆ ได้พร้าเล่มงาม', right: 'ค่อยๆ ทำรอบคอบจะสำเร็จดี' },
          { id: 'th3', left: 'ขี่ช้างจับตั๊กแตน', right: 'ลงทุนมากแต่ได้ผลน้อย' },
        ],
        difficulty: 2,
        explain: 'จำใจความสำคัญของสำนวน: น้ำขึ้น=โอกาส, พร้าเล่มงาม=งานประณีต, ขี่ช้าง=ลงทุนเกินจำเป็น',
      },
      {
        id: 'pb-seq-3',
        puzzleType: 'sequence-order',
        prompt: 'เรียงขั้นตอนการปลูกต้นไม้ให้ถูกต้อง',
        tiles: ['รดน้ำทุกวัน', 'เตรียมดิน', 'หยอดเมล็ด', 'กลบดิน'],
        answer: ['เตรียมดิน', 'หยอดเมล็ด', 'กลบดิน', 'รดน้ำทุกวัน'],
        difficulty: 2,
        explain: 'ลำดับคือ เตรียมดิน → หยอดเมล็ด → กลบดิน → รดน้ำทุกวัน',
      },
      {
        id: 'pb-eq-3',
        puzzleType: 'equation-tile',
        prompt: 'สร้างสมการให้ได้คำตอบเท่ากับ 20',
        tiles: ['6', '×', '4', '−', '4', '2'],
        target: 20,
        minTokens: 3,
        maxSlots: 5,
        answer: ['6', '×', '4', '−', '4'],
        difficulty: 3,
        explain: 'คูณก่อนลบ: 6 × 4 = 24 แล้วลบ 4 เหลือ 20',
      },
      {
        id: 'pb-match-3',
        puzzleType: 'match-combine',
        prompt: 'จับคู่หน่วยการวัดกับความหมายเทียบเท่า',
        pairs: [
          { id: 'u1', left: '1 กิโลเมตร', right: '1,000 เมตร' },
          { id: 'u2', left: '1 เมตร', right: '100 เซนติเมตร' },
          { id: 'u3', left: '1 กิโลกรัม', right: '1,000 กรัม' },
        ],
        difficulty: 3,
        explain: 'คำอุปสรรค "กิโล" หมายถึง 1,000 และ "เซนติ" หมายถึง 1/100',
      },
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
