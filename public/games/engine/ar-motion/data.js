/* AR Motion Default Curriculum Dataset — plain script IIFE */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);

  root.GAME_DATA = {
    title: 'ขยับกายพิชิตคำตอบ — วิทย์ คณิต & ไทย',
    items: [
      { id: 'ar-1', prompt: 'ข้อใดเป็นผลไม้ที่มีวิตามินซีสูง?', options: ['ส้ม', 'ขนมปัง', 'น้ำอัดลม'], answer: 'ส้ม', difficulty: 1, explain: 'ส้มและผลไม้รสเปรี้ยวมีวิตามินซีช่วยเสริมภูมิคุ้มกัน' },
      { id: 'ar-2', prompt: '8 + 7 เท่ากับเท่าไร?', options: ['14', '15', '16'], answer: '15', difficulty: 1, explain: '8 บวก 2 ได้ 10 แล้วบวกอีก 5 เป็น 15' },
      { id: 'ar-3', prompt: 'ข้อใดเป็นอวัยวะที่ใช้หายใจ?', options: ['ปอด', 'กระเพาะ', 'ข้อศอก'], answer: 'ปอด', difficulty: 1, explain: 'ปอดทำหน้าที่แลกเปลี่ยนแก๊สออกซิเจนและคาร์บอนไดออกไซด์' },
      { id: 'ar-4', prompt: 'คำใดสะกดถูกต้อง?', options: ['อนุญาต', 'อนุญาติ', 'อนูญาต'], answer: 'อนุญาต', difficulty: 2, explain: 'คำว่า "อนุญาต" ไม่มีสระอิที่ ต เต่า' },
      { id: 'ar-5', prompt: 'สัตว์ชนิดใดเลี้ยงลูกด้วยนม?', options: ['โลมา', 'ปลากัด', 'เต่าทะเล'], answer: 'โลมา', difficulty: 2, explain: 'โลมาหายใจด้วยปอดและเลี้ยงลูกด้วยนมเหมือนมนุษย์' },
      { id: 'ar-6', prompt: '6 × 7 เท่ากับเท่าไร?', options: ['36', '42', '48'], answer: '42', difficulty: 2, explain: 'สูตรคูณแม่ 6: 6 × 7 = 42' },
      { id: 'ar-7', prompt: 'ดวงอาทิตย์ขึ้นทางทิศใด?', options: ['ทิศตะวันออก', 'ทิศตะวันตก', 'ทิศเหนือ'], answer: 'ทิศตะวันออก', difficulty: 2, explain: 'โลกหมุนจากตะวันตกไปตะวันออก ทำให้เห็นดวงอาทิตย์ขึ้นทางทิศตะวันออก' },
      { id: 'ar-8', prompt: '72 ÷ 8 เท่ากับเท่าไร?', options: ['8', '9', '10'], answer: '9', difficulty: 3, explain: '8 × 9 = 72 ดังนั้น 72 ÷ 8 = 9' },
      { id: 'ar-9', prompt: 'ดาวเคราะห์ดวงใดอยู่ใกล้ดวงอาทิตย์ที่สุด?', options: ['ดาวพุธ', 'ดาวศุกร์', 'ดาวอังคาร'], answer: 'ดาวพุธ', difficulty: 3, explain: 'ลำดับจากดวงอาทิตย์คือ พุธ ศุกร์ โลก อังคาร' },
      { id: 'ar-10', prompt: 'ข้อใดเป็นคำสุภาพของ "หมู"?', options: ['สุกร', 'โค', 'กระบือ'], answer: 'สุกร', difficulty: 3, explain: 'สุกร = หมู, โค = วัว, กระบือ = ควาย' },
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
