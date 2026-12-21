/* data.js — Pizza Master Chef (เชฟพิซซ่าเศษส่วน) Visual Fractions Dataset + 20 A4 Worksheet Items (IIFE) */
(function (global) {
  'use strict';

  var THAI_NUMS = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า', 'สิบ', 'สิบเอ็ด', 'สิบสอง'];

  function gcd(a, b) {
    a = Math.abs(Number(a) || 0);
    b = Math.abs(Number(b) || 0);
    while (b) {
      var t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function fractionToThai(n, d) {
    var top = THAI_NUMS[n] || String(n);
    var bot = THAI_NUMS[d] || String(d);
    if (n > d) {
      var whole = Math.floor(n / d);
      var rem = n % d;
      if (rem === 0) return (THAI_NUMS[whole] || whole) + ' ถาดเต็ม';
      return (THAI_NUMS[whole] || whole) + ' เศษ' + (THAI_NUMS[rem] || rem) + 'ส่วน' + bot;
    }
    return 'เศษ' + top + 'ส่วน' + bot;
  }

  var CUSTOMERS = ['🐰', '🐹', '🐱', '🐶', '🦄', '🐥', '🦊', '🐼', '🐨', '🐷'];
  var COMPLIMENTS = ['อร่อยมาก!', 'เยี่ยมไปเลย!', 'เพอร์เฟกต์!', 'สุดยอดเชฟ!', 'หอมฉุยเลย!', 'น่ากินสุดๆ!'];
  var TOPPINGS = [
    { key: 'pepperoni', emoji: '🍕', name: 'เปปเปอโรนี', color: '#c0392b' },
    { key: 'basil', emoji: '🍃', name: 'ใบโหระพา', color: '#2ecc71' },
    { key: 'mushroom', emoji: '🍄', name: 'เห็ดหอม', color: '#a1887f' },
    { key: 'shrimp', emoji: '🦐', name: 'กุ้งสด', color: '#fb7185' },
    { key: 'crabstick', emoji: '🦀', name: 'ปูอัด', color: '#f97316' },
    { key: 'pineapple', emoji: '🍍', name: 'สับปะรด', color: '#facc15' },
    { key: 'bacon', emoji: '🥓', name: 'เบคอน', color: '#e11d48' },
    { key: 'corn', emoji: '🌽', name: 'ข้าวโพด', color: '#fde047' }
  ];

  var EQUIVALENT_FACTS = {
    '1/2': '2/4 และ 3/6 ก็เท่ากับ 1/2 (ครึ่งถาด) เลยนะ!',
    '2/4': '2/4 = 1/2 เพราะนำ 2 หารทั้งเศษและส่วนได้ลงตัว!',
    '3/6': '3/6 = 1/2 ลดทอนด้วยแม่ 3 ได้เท่ากัน!',
    '2/8': '2/8 = 1/4 ลดทอนด้วยแม่ 2 จะเข้าใจง่ายขึ้น!',
    '4/8': '4/8 = 1/2 แบ่งครึ่งถาดพอดีเป๊ะ!',
    '2/6': '2/6 = 1/3 ลดทอนด้วยแม่ 2!',
    '3/4': '3/4 เหลืออีก 1/4 ก็จะเต็มถาดพอดี!',
    '6/8': '6/8 = 3/4 เศษส่วนสมมูลที่เท่ากันทุกส่วน!'
  };

  function makeSliceOrder(id, category, difficulty, n, d, dispN, dispD, explainOverride) {
    var isEquiv = dispN !== n || dispD !== d;
    var k = dispD > 0 ? Math.round(d / dispD) : 1;
    var thaiText = 'ขอพิซซ่า ' + fractionToThai(dispN, dispD) + ' ถาด';
    var explain = explainOverride || (
      isEquiv
        ? (dispN + '/' + dispD + ' สมมูลกับ ' + n + '/' + d + ' (คูณ ' + k + ' ทั้งเศษและส่วน) จึงต้องเลือก ' + n + ' ชิ้นจาก ' + d + ' ชิ้น')
        : (dispN + '/' + dispD + ' หมายถึงเลือก ' + n + ' ชิ้นจากพิซซ่าที่แบ่งเท่ากัน ' + d + ' ชิ้น')
    );
    return {
      id: id,
      category: category,
      difficulty: difficulty,
      kind: 'slice',
      n: n,
      d: d,
      sliceCount: d,
      totalSlices: category === 'mixed' ? d * 2 : d,
      displayN: dispN,
      displayD: dispD,
      isEquivalent: isEquiv,
      thaiText: thaiText,
      explain: explain
    };
  }

  function makeCompareOrder(id, difficulty, ln, ld, rn, rd) {
    var lv = ln / ld;
    var rv = rn / rd;
    var sign = Math.abs(lv - rv) < 1e-9 ? '=' : (lv > rv ? '>' : '<');
    var signWord = sign === '=' ? 'เท่ากับ' : (sign === '>' ? 'มากกว่า' : 'น้อยกว่า');
    return {
      id: id,
      category: 'compare',
      difficulty: difficulty,
      kind: 'compare',
      n: ln,
      d: ld,
      left: { n: ln, d: ld },
      right: { n: rn, d: rd },
      answerSign: sign,
      displayN: ln,
      displayD: ld,
      sliceCount: ld,
      totalSlices: ld,
      isEquivalent: sign === '=',
      thaiText: 'เทียบ ' + fractionToThai(ln, ld) + ' กับ ' + fractionToThai(rn, rd),
      explain: ln + '/' + ld + ' ' + signWord + ' ' + rn + '/' + rd + ' (คูณไขว้: ' + (ln * rd) + ' กับ ' + (rn * ld) + ')'
    };
  }

  // 48 rich curated visual fraction orders (zero duplicates) across classic, equivalent, compare, mixed, half
  var ORDERS = [
    // Classic (12)
    makeSliceOrder('pmc-c01', 'classic', 1, 1, 2, 1, 2),
    makeSliceOrder('pmc-c02', 'classic', 1, 1, 3, 1, 3),
    makeSliceOrder('pmc-c03', 'classic', 1, 2, 3, 2, 3),
    makeSliceOrder('pmc-c04', 'classic', 1, 1, 4, 1, 4),
    makeSliceOrder('pmc-c05', 'classic', 1, 3, 4, 3, 4),
    makeSliceOrder('pmc-c06', 'classic', 2, 2, 5, 2, 5),
    makeSliceOrder('pmc-c07', 'classic', 2, 3, 5, 3, 5),
    makeSliceOrder('pmc-c08', 'classic', 2, 5, 6, 5, 6),
    makeSliceOrder('pmc-c09', 'classic', 2, 3, 8, 3, 8),
    makeSliceOrder('pmc-c10', 'classic', 2, 5, 8, 5, 8),
    makeSliceOrder('pmc-c11', 'classic', 3, 7, 8, 7, 8),
    makeSliceOrder('pmc-c12', 'classic', 3, 7, 10, 7, 10),

    // Equivalent (12)
    makeSliceOrder('pmc-e01', 'equivalent', 1, 2, 4, 1, 2),
    makeSliceOrder('pmc-e02', 'equivalent', 1, 3, 6, 1, 2),
    makeSliceOrder('pmc-e03', 'equivalent', 1, 2, 6, 1, 3),
    makeSliceOrder('pmc-e04', 'equivalent', 2, 4, 6, 2, 3),
    makeSliceOrder('pmc-e05', 'equivalent', 2, 2, 8, 1, 4),
    makeSliceOrder('pmc-e06', 'equivalent', 2, 4, 8, 1, 2),
    makeSliceOrder('pmc-e07', 'equivalent', 2, 6, 8, 3, 4),
    makeSliceOrder('pmc-e08', 'equivalent', 2, 4, 10, 2, 5),
    makeSliceOrder('pmc-e09', 'equivalent', 3, 6, 12, 1, 2),
    makeSliceOrder('pmc-e10', 'equivalent', 3, 4, 12, 1, 3),
    makeSliceOrder('pmc-e11', 'equivalent', 3, 8, 12, 2, 3),
    makeSliceOrder('pmc-e12', 'equivalent', 3, 9, 12, 3, 4),

    // Compare (10)
    makeCompareOrder('pmc-p01', 1, 1, 2, 2, 4),
    makeCompareOrder('pmc-p02', 1, 1, 4, 1, 2),
    makeCompareOrder('pmc-p03', 1, 3, 4, 1, 2),
    makeCompareOrder('pmc-p04', 2, 2, 3, 4, 6),
    makeCompareOrder('pmc-p05', 2, 3, 6, 2, 3),
    makeCompareOrder('pmc-p06', 2, 5, 8, 1, 2),
    makeCompareOrder('pmc-p07', 2, 3, 4, 6, 8),
    makeCompareOrder('pmc-p08', 3, 2, 5, 3, 8),
    makeCompareOrder('pmc-p09', 3, 5, 6, 7, 8),
    makeCompareOrder('pmc-p10', 3, 2, 3, 5, 6),

    // Mixed (8)
    makeSliceOrder('pmc-m01', 'mixed', 2, 3, 2, 3, 2, '1 1/2 ถาด = 1 ถาดเต็ม (2 ชิ้น) + อีก 1/2 ถาด รวม 3 ชิ้น'),
    makeSliceOrder('pmc-m02', 'mixed', 2, 4, 3, 4, 3, '1 1/3 ถาด = 1 ถาดเต็ม (3 ชิ้น) + อีก 1/3 ถาด รวม 4 ชิ้น'),
    makeSliceOrder('pmc-m03', 'mixed', 2, 5, 3, 5, 3, '1 2/3 ถาด = 1 ถาดเต็ม (3 ชิ้น) + อีก 2/3 ถาด รวม 5 ชิ้น'),
    makeSliceOrder('pmc-m04', 'mixed', 2, 5, 4, 5, 4, '1 1/4 ถาด = 1 ถาดเต็ม (4 ชิ้น) + อีก 1/4 ถาด รวม 5 ชิ้น'),
    makeSliceOrder('pmc-m05', 'mixed', 2, 7, 4, 7, 4, '1 3/4 ถาด = 1 ถาดเต็ม (4 ชิ้น) + อีก 3/4 ถาด รวม 7 ชิ้น'),
    makeSliceOrder('pmc-m06', 'mixed', 3, 7, 6, 7, 6, '1 1/6 ถาด = 1 ถาดเต็ม (6 ชิ้น) + อีก 1/6 ถาด รวม 7 ชิ้น'),
    makeSliceOrder('pmc-m07', 'mixed', 3, 11, 6, 11, 6, '1 5/6 ถาด = 1 ถาดเต็ม (6 ชิ้น) + อีก 5/6 ถาด รวม 11 ชิ้น'),
    makeSliceOrder('pmc-m08', 'mixed', 3, 11, 8, 11, 8, '1 3/8 ถาด = 1 ถาดเต็ม (8 ชิ้น) + อีก 3/8 ถาด รวม 11 ชิ้น'),

    // Half-topping (6)
    makeSliceOrder('pmc-h01', 'half', 1, 1, 2, 1, 2, 'หน้าฮาล์ฟ: เลือกเฉพาะชิ้นที่มีท็อปปิ้งตามสั่งให้ครบ 1/2 ของถาด'),
    makeSliceOrder('pmc-h02', 'half', 1, 2, 4, 1, 2, 'หน้าฮาล์ฟ: 2/4 = 1/2 เลือกชิ้นท็อปปิ้งตามสั่งให้ครบ 2 ชิ้น'),
    makeSliceOrder('pmc-h03', 'half', 2, 3, 6, 1, 2, 'หน้าฮาล์ฟ: 3/6 = 1/2 เลือกชิ้นท็อปปิ้งตามสั่งให้ครบ 3 ชิ้น'),
    makeSliceOrder('pmc-h04', 'half', 2, 2, 6, 1, 3, 'หน้าฮาล์ฟ: 2/6 = 1/3 เลือกชิ้นท็อปปิ้งตามสั่งให้ครบ 2 ชิ้น'),
    makeSliceOrder('pmc-h05', 'half', 3, 4, 8, 1, 2, 'หน้าฮาล์ฟ: 4/8 = 1/2 เลือกชิ้นท็อปปิ้งตามสั่งให้ครบ 4 ชิ้น'),
    makeSliceOrder('pmc-h06', 'half', 3, 6, 8, 3, 4, 'หน้าฮาล์ฟ: 6/8 = 3/4 เลือกชิ้นท็อปปิ้งตามสั่งให้ครบ 6 ชิ้น')
  ];

  // All 20 A4 Pizza Fraction Worksheet items preserved verbatim from legacy pizza-master-chef.html
  var WORKSHEET_ITEMS = [
    { question: 'พิซซ่า 1 ถาดแบ่งออกเป็น 4 ชิ้นเท่ากัน หากรับประทานไป 1 ชิ้น คิดเป็นเศษส่วนเท่าใดของถาด', choices: ['1/4 ถาด', '1/2 ถาด', '3/4 ถาด', '2/4 ถาด'], answer: 'ก. 1/4 ถาด', explanation: 'พิซซ่าแบ่งเป็น 4 ส่วนเท่ากัน รับประทาน 1 ส่วน จึงเขียนเป็นเศษส่วนได้ว่า 1/4 ถาด', hint: 'ตัวเศษคือส่วนที่รับประทาน (1) ตัวส่วนคือจำนวนชิ้นทั้งหมด (4)' },
    { question: 'เศษส่วน 2/4 มีค่าเท่ากับเศษส่วนอย่างต่ำใด (เศษส่วนสมมูล)', choices: ['1/3', '1/2', '2/3', '3/4'], answer: 'ข. 1/2', explanation: 'นำ 2 มาหารทั้งตัวเศษและตัวส่วน: (2÷2)/(4÷2) = 1/2 ดังนั้น 2/4 จึงมีค่าเท่ากับ 1/2 (ครึ่งถาด)', hint: 'หาจำนวนนับที่หารทั้ง 2 และ 4 ลงตัว นั่นคือ 2' },
    { question: 'พิซซ่า 1 ถาดแบ่งออกเป็น 8 ชิ้นเท่ากัน ถ้าต้องการ 3/8 ถาด จะต้องหยิบกี่ชิ้น', choices: ['2 ชิ้น', '3 ชิ้น', '5 ชิ้น', '8 ชิ้น'], answer: 'ข. 3 ชิ้น', explanation: 'เศษส่วน 3/8 หมายถึง 3 ชิ้นจากทั้งหมด 8 ชิ้น ดังนั้นต้องหยิบ 3 ชิ้น', hint: 'ตัวเศษ (3) แสดงจำนวนชิ้นที่ต้องการ' },
    { question: 'เศษส่วน 4/8 มีค่าเท่ากับเศษส่วนใดต่อไปนี้', choices: ['1/4', '1/2', '3/4', '2/3'], answer: 'ข. 1/2', explanation: 'นำ 4 มาหารทั้งเศษและส่วน: (4÷4)/(8÷4) = 1/2 (หรือ 4 ใน 8 ชิ้น คิดเป็นครึ่งถาดพอดี)', hint: '4 เป็นครึ่งหนึ่งของ 8' },
    { question: 'ถ้าเชฟหั่นพิซซ่าเป็น 6 ชิ้นเท่ากัน และระบายสีไป 3 ชิ้น คิดเป็นเศษส่วนอย่างต่ำเท่าใด', choices: ['1/6', '1/3', '1/2', '2/3'], answer: 'ค. 1/2', explanation: '3 ชิ้นจาก 6 ชิ้น เขียนได้ 3/6 นำ 3 มาหารทั้งเศษและส่วนจะได้ 1/2 ถาด', hint: '3 ใน 6 ชิ้น คิดเป็นครึ่งหนึ่งของถาด' },
    { question: 'เปรียบเทียบเศษส่วน: 1/2 กับ 2/4 เครื่องหมายใดถูกต้อง', choices: ['>', '<', '=', '≠'], answer: 'ค. =', explanation: 'เนื่องจาก 1/2 และ 2/4 มีปริมาณเนื้อที่เท่ากันพอดี (เศษส่วนสมมูล) ดังนั้น 1/2 = 2/4', hint: 'ลองคูณไขว้ 1×4 = 4 และ 2×2 = 4 ผลคูณเท่ากัน' },
    { question: 'เปรียบเทียบเศษส่วน: 3/4 กับ 1/2 ข้อใดถูกต้อง', choices: ['3/4 > 1/2', '3/4 < 1/2', '3/4 = 1/2', '3/4 ≤ 1/2'], answer: 'ก. 3/4 > 1/2', explanation: 'ทำตัวส่วนให้เท่ากัน: 1/2 = 2/4 ดังนั้น 3/4 จึงมากกว่า 2/4 (3/4 > 1/2)', hint: 'แปลง 1/2 ให้มีส่วนเป็น 4 จะได้ 2/4' },
    { question: 'พิซซ่า 1 ถาดแบ่งเป็น 8 ชิ้น รับประทานไป 6 ชิ้น เหลือพิซซ่าคิดเป็นเศษส่วนอย่างต่ำเท่าใด', choices: ['1/8', '2/8', '1/4', '3/4'], answer: 'ค. 1/4', explanation: 'เหลือพิซซ่า 8 - 6 = 2 ชิ้น คิดเป็น 2/8 ถาด ทอนเป็นเศษส่วนอย่างต่ำได้ 1/4 ถาด', hint: 'หาชิ้นที่เหลือก่อน แล้วทอนด้วยแม่ 2' },
    { question: 'เศษส่วน 2/6 ทำให้เป็นเศษส่วนอย่างต่ำได้เท่ากับข้อใด', choices: ['1/2', '1/3', '1/4', '2/3'], answer: 'ข. 1/3', explanation: 'นำแม่ 2 มาหารทั้งเศษและส่วน: (2÷2)/(6÷2) = 1/3', hint: '2 หาร 2 ได้ 1 และ 2 หาร 6 ได้ 3' },
    { question: 'ลูกค้าสั่งพิซซ่า 1 ถาดเต็ม กับอีก 2 ชิ้นจากถาดที่แบ่ง 4 ชิ้น คิดเป็นจำนวนคละเท่าใด', choices: ['1 1/4', '1 1/2', '1 3/4', '2 1/4'], answer: 'ข. 1 1/2', explanation: '1 ถาดเต็ม รวมกับ 2/4 ถาด ซึ่ง 2/4 = 1/2 จึงเขียนเป็นจำนวนคละได้ 1 1/2 ถาด', hint: '1 ถาดบวกกับครึ่งถาด' },
    { question: 'ถ้ามีพิซซ่า 5/8 ถาด ต้องการให้เต็มถาด (8/8) ต้องเพิ่มอีกกี่ชิ้น', choices: ['2 ชิ้น', '3 ชิ้น', '4 ชิ้น', '5 ชิ้น'], answer: 'ข. 3 ชิ้น', explanation: '8/8 - 5/8 = 3/8 ถาด ซึ่งคิดเป็น 3 ชิ้น', hint: 'นำ 8 ลบด้วย 5' },
    { question: 'เศษส่วนใดต่อไปนี้มีค่าเท่ากับ 3/4', choices: ['4/8', '5/8', '6/8', '7/8'], answer: 'ค. 6/8', explanation: 'คูณด้วย 2 ทั้งเศษและส่วน: (3×2)/(4×2) = 6/8', hint: '3/4 ขยายส่วนเป็น 8 โดยคูณ 2' },
    { question: 'เศษส่วนแท้ (Proper Fraction) คือข้อใดต่อไปนี้', choices: ['4/3', '5/5', '3/5', '7/4'], answer: 'ค. 3/5', explanation: 'เศษส่วนแท้คือเศษส่วนที่ตัวเศษน้อยกว่าตัวส่วน เช่น 3/5', hint: 'ตัวบน (เศษ) ต้องน้อยกว่าตัวล่าง (ส่วน)' },
    { question: 'เศษส่วนเกิน (Improper Fraction) คือข้อใดต่อไปนี้', choices: ['1/2', '3/4', '5/6', '7/5'], answer: 'ง. 7/5', explanation: 'เศษส่วนเกินคือเศษส่วนที่ตัวเศษมากกว่าหรือเท่ากับตัวส่วน เช่น 7/5', hint: 'ตัวบน (เศษ) มากกว่าตัวล่าง (ส่วน)' },
    { question: 'แปลงจำนวนคละ 1 3/4 ให้เป็นเศษเกินได้เท่ากับข้อใด', choices: ['5/4', '6/4', '7/4', '8/4'], answer: 'ค. 7/4', explanation: '(จำนวนเต็ม × ตัวส่วน) + ตัวเศษ = (1 × 4) + 3 = 7 ดังนั้นได้ 7/4', hint: 'นำ 1 คูณ 4 แล้วบวก 3 ได้ตัวเศษ' },
    { question: 'ข้อใดเรียงลำดับเศษส่วนจากน้อยไปมากได้ถูกต้อง', choices: ['1/8, 1/4, 1/2', '1/2, 1/4, 1/8', '1/4, 1/8, 1/2', '1/2, 1/8, 1/4'], answer: 'ก. 1/8, 1/4, 1/2', explanation: 'เมื่อตัวเศษเท่ากัน ตัวส่วนมากจะมีค่าน้อย ดังนั้น 1/8 (น้อยสุด) < 1/4 < 1/2 (มากสุด)', hint: 'แบ่งพิซซ่า 8 ชิ้น แต่ละชิ้นย่อมเล็กกว่าแบ่ง 2 ชิ้น' },
    { question: 'ถ้าต้องการระบายสีพิซซ่าให้ได้ 2/3 ถาด จากพิซซ่าที่แบ่ง 6 ชิ้น ต้องระบายสีกี่ชิ้น', choices: ['2 ชิ้น', '3 ชิ้น', '4 ชิ้น', '5 ชิ้น'], answer: 'ค. 4 ชิ้น', explanation: 'ขยายส่วน 2/3 ให้มีส่วนเป็น 6: (2×2)/(3×2) = 4/6 ดังนั้นต้องระบาย 4 ชิ้น', hint: '2/3 ของ 6 ชิ้น = (2/3) × 6 = 4 ชิ้น' },
    { question: 'เปรียบเทียบเศษส่วน: 5/6 กับ 7/8 ข้อใดถูกต้อง', choices: ['5/6 > 7/8', '5/6 < 7/8', '5/6 = 7/8', 'ไม่สามารถเปรียบเทียบได้'], answer: 'ข. 5/6 < 7/8', explanation: 'คูณไขว้: 5×8 = 40 และ 6×7 = 42 เนื่องจาก 40 < 42 ดังนั้น 5/6 < 7/8', hint: 'ใช้วิธีคูณไขว้ 5×8 กับ 6×7' },
    { question: 'ผลบวกของ 1/4 + 2/4 มีค่าเท่ากับเท่าใด', choices: ['2/8', '3/8', '3/4', '1/2'], answer: 'ค. 3/4', explanation: 'ตัวส่วนเท่ากัน นำตัวเศษบวกกันได้ทันที: (1+2)/4 = 3/4', hint: 'ตัวส่วนคงเดิม นำ 1+2' },
    { question: 'เศษส่วน 6/8 ลดทอนเป็นเศษส่วนอย่างต่ำได้เท่ากับข้อใด', choices: ['2/4', '3/4', '3/5', '1/2'], answer: 'ข. 3/4', explanation: 'นำแม่ 2 มาหารทั้งเศษและส่วน: (6÷2)/(8÷2) = 3/4', hint: 'นำ 2 มาหาร 6 และ 8' }
  ];

  function safeR(rng) {
    var r = Number(rng());
    if (!isFinite(r) || r < 0) return 0;
    if (r >= 1) return 1 - 1e-9;
    return r;
  }

  function generateRound(mode, count, rng) {
    var rFn = typeof rng === 'function' ? rng : Math.random;
    var pool = ORDERS.slice();
    if (mode === 'equivalent' || mode === 'compare' || mode === 'mixed' || mode === 'half') {
      var filtered = ORDERS.filter(function (o) { return o.category === mode; });
      if (filtered.length) pool = filtered;
    } else if (mode === 'classic' || mode === 'speed') {
      pool = ORDERS.filter(function (o) { return o.category === 'classic' || o.category === 'equivalent'; });
    }
    var n = Math.max(1, Math.min(pool.length, Number(count) || pool.length));
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(safeR(rFn) * (i + 1));
      var tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    return pool.slice(0, n).map(function (item) {
      var cust = CUSTOMERS[Math.floor(safeR(rFn) * CUSTOMERS.length)];
      var top = TOPPINGS[Math.floor(safeR(rFn) * TOPPINGS.length)];
      var golden = safeR(rFn) < 0.14;
      var customerType = golden ? 'vip' : (safeR(rFn) < 0.12 ? 'angry' : 'normal');
      return Object.assign({}, item, {
        customerEmoji: cust,
        customerType: customerType,
        topping: top,
        isGolden: golden
      });
    });
  }

  global.GAME_DATA = {
    CUSTOMERS: CUSTOMERS,
    COMPLIMENTS: COMPLIMENTS,
    TOPPINGS: TOPPINGS,
    EQUIVALENT_FACTS: EQUIVALENT_FACTS,
    ORDERS: ORDERS,
    WORKSHEET_ITEMS: WORKSHEET_ITEMS,
    gcd: gcd,
    fractionToThai: fractionToThai,
    generateRound: generateRound
  };
})(window);
