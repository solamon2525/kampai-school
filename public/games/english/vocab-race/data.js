/* data.js — Vocab Race (แข่งคำศัพท์) 165 OBEC words across 12 categories (IIFE) */
(function (global) {
  'use strict';

  var CATS = [
  {
    "key": "animals",
    "label": "🐾 สัตว์"
  },
  {
    "key": "colors",
    "label": "🎨 สี"
  },
  {
    "key": "family",
    "label": "👪 ครอบครัว"
  },
  {
    "key": "food",
    "label": "🍚 อาหาร"
  },
  {
    "key": "body",
    "label": "🧍 ร่างกาย"
  },
  {
    "key": "numbers",
    "label": "🔢 ตัวเลข"
  },
  {
    "key": "school",
    "label": "🏫 โรงเรียน"
  },
  {
    "key": "fruits",
    "label": "🍎 ผลไม้"
  },
  {
    "key": "verbs",
    "label": "🏃 คำกริยา"
  },
  {
    "key": "weather",
    "label": "🌦️ อากาศ"
  },
  {
    "key": "jobs",
    "label": "👩‍🏫 อาชีพ"
  },
  {
    "key": "transport",
    "label": "🚗 ยานพาหนะ"
  }
];

  var WORDS = [
  {
    "id": "vr-001",
    "numId": 0,
    "th": "แมว",
    "en": "cat",
    "emoji": "🐱",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The cat is small.",
    "exTh": "แมวตัวเล็ก",
    "explain": "cat แปลว่า แมว · ตัวอย่าง: \"The cat is small.\" (แมวตัวเล็ก)"
  },
  {
    "id": "vr-002",
    "numId": 1,
    "th": "หมา",
    "en": "dog",
    "emoji": "🐶",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The dog can run.",
    "exTh": "หมาวิ่งได้",
    "explain": "dog แปลว่า หมา · ตัวอย่าง: \"The dog can run.\" (หมาวิ่งได้)"
  },
  {
    "id": "vr-003",
    "numId": 2,
    "th": "นก",
    "en": "bird",
    "emoji": "🐦",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "A bird can fly.",
    "exTh": "นกบินได้",
    "explain": "bird แปลว่า นก · ตัวอย่าง: \"A bird can fly.\" (นกบินได้)"
  },
  {
    "id": "vr-004",
    "numId": 3,
    "th": "ปลา",
    "en": "fish",
    "emoji": "🐟",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "A fish lives in water.",
    "exTh": "ปลาอาศัยอยู่ในน้ำ",
    "explain": "fish แปลว่า ปลา · ตัวอย่าง: \"A fish lives in water.\" (ปลาอาศัยอยู่ในน้ำ)"
  },
  {
    "id": "vr-005",
    "numId": 4,
    "th": "วัว",
    "en": "cow",
    "emoji": "🐄",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The cow gives milk.",
    "exTh": "วัวให้นม",
    "explain": "cow แปลว่า วัว · ตัวอย่าง: \"The cow gives milk.\" (วัวให้นม)"
  },
  {
    "id": "vr-006",
    "numId": 5,
    "th": "หมู",
    "en": "pig",
    "emoji": "🐷",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The pig is pink.",
    "exTh": "หมูสีชมพู",
    "explain": "pig แปลว่า หมู · ตัวอย่าง: \"The pig is pink.\" (หมูสีชมพู)"
  },
  {
    "id": "vr-007",
    "numId": 6,
    "th": "เป็ด",
    "en": "duck",
    "emoji": "🦆",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The duck can swim.",
    "exTh": "เป็ดว่ายน้ำได้",
    "explain": "duck แปลว่า เป็ด · ตัวอย่าง: \"The duck can swim.\" (เป็ดว่ายน้ำได้)"
  },
  {
    "id": "vr-008",
    "numId": 7,
    "th": "ช้าง",
    "en": "elephant",
    "emoji": "🐘",
    "cat": "animals",
    "g": 2,
    "difficulty": 3,
    "ex": "The elephant is big.",
    "exTh": "ช้างตัวใหญ่",
    "explain": "elephant แปลว่า ช้าง · ตัวอย่าง: \"The elephant is big.\" (ช้างตัวใหญ่)"
  },
  {
    "id": "vr-009",
    "numId": 8,
    "th": "เสือ",
    "en": "tiger",
    "emoji": "🐯",
    "cat": "animals",
    "g": 2,
    "difficulty": 2,
    "ex": "The tiger is strong.",
    "exTh": "เสือแข็งแรง",
    "explain": "tiger แปลว่า เสือ · ตัวอย่าง: \"The tiger is strong.\" (เสือแข็งแรง)"
  },
  {
    "id": "vr-010",
    "numId": 9,
    "th": "ลิง",
    "en": "monkey",
    "emoji": "🐵",
    "cat": "animals",
    "g": 2,
    "difficulty": 2,
    "ex": "The monkey likes bananas.",
    "exTh": "ลิงชอบกล้วย",
    "explain": "monkey แปลว่า ลิง · ตัวอย่าง: \"The monkey likes bananas.\" (ลิงชอบกล้วย)"
  },
  {
    "id": "vr-011",
    "numId": 10,
    "th": "กระต่าย",
    "en": "rabbit",
    "emoji": "🐰",
    "cat": "animals",
    "g": 2,
    "difficulty": 2,
    "ex": "The rabbit has long ears.",
    "exTh": "กระต่ายมีหูยาว",
    "explain": "rabbit แปลว่า กระต่าย · ตัวอย่าง: \"The rabbit has long ears.\" (กระต่ายมีหูยาว)"
  },
  {
    "id": "vr-012",
    "numId": 11,
    "th": "ม้า",
    "en": "horse",
    "emoji": "🐴",
    "cat": "animals",
    "g": 2,
    "difficulty": 2,
    "ex": "The horse can run fast.",
    "exTh": "ม้าวิ่งเร็วได้",
    "explain": "horse แปลว่า ม้า · ตัวอย่าง: \"The horse can run fast.\" (ม้าวิ่งเร็วได้)"
  },
  {
    "id": "vr-013",
    "numId": 12,
    "th": "สิงโต",
    "en": "lion",
    "emoji": "🦁",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The lion is the king of the jungle.",
    "exTh": "สิงโตเป็นเจ้าป่า",
    "explain": "lion แปลว่า สิงโต · ตัวอย่าง: \"The lion is the king of the jungle.\" (สิงโตเป็นเจ้าป่า)"
  },
  {
    "id": "vr-014",
    "numId": 13,
    "th": "หมี",
    "en": "bear",
    "emoji": "🐻",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The big bear sleeps in winter.",
    "exTh": "หมีตัวใหญ่นอนในฤดูหนาว",
    "explain": "bear แปลว่า หมี · ตัวอย่าง: \"The big bear sleeps in winter.\" (หมีตัวใหญ่นอนในฤดูหนาว)"
  },
  {
    "id": "vr-015",
    "numId": 14,
    "th": "ยีราฟ",
    "en": "giraffe",
    "emoji": "🦒",
    "cat": "animals",
    "g": 2,
    "difficulty": 2,
    "ex": "The giraffe has a very long neck.",
    "exTh": "ยีราฟมีคอยาวมาก",
    "explain": "giraffe แปลว่า ยีราฟ · ตัวอย่าง: \"The giraffe has a very long neck.\" (ยีราฟมีคอยาวมาก)"
  },
  {
    "id": "vr-016",
    "numId": 15,
    "th": "ม้าลาย",
    "en": "zebra",
    "emoji": "🦓",
    "cat": "animals",
    "g": 2,
    "difficulty": 2,
    "ex": "The zebra has black and white stripes.",
    "exTh": "ม้าลายมีลายสีดำและขาว",
    "explain": "zebra แปลว่า ม้าลาย · ตัวอย่าง: \"The zebra has black and white stripes.\" (ม้าลายมีลายสีดำและขาว)"
  },
  {
    "id": "vr-017",
    "numId": 16,
    "th": "งู",
    "en": "snake",
    "emoji": "🐍",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The green snake moves quietly.",
    "exTh": "งูสีเขียวเลื้อยอย่างเงียบๆ",
    "explain": "snake แปลว่า งู · ตัวอย่าง: \"The green snake moves quietly.\" (งูสีเขียวเลื้อยอย่างเงียบๆ)"
  },
  {
    "id": "vr-018",
    "numId": 17,
    "th": "กบ",
    "en": "frog",
    "emoji": "🐸",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The frog jumps into the water.",
    "exTh": "กบกระโดดลงไปในน้ำ",
    "explain": "frog แปลว่า กบ · ตัวอย่าง: \"The frog jumps into the water.\" (กบกระโดดลงไปในน้ำ)"
  },
  {
    "id": "vr-019",
    "numId": 18,
    "th": "แกะ",
    "en": "sheep",
    "emoji": "🐑",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The sheep gives soft wool.",
    "exTh": "แกะให้ขนที่นุ่ม",
    "explain": "sheep แปลว่า แกะ · ตัวอย่าง: \"The sheep gives soft wool.\" (แกะให้ขนที่นุ่ม)"
  },
  {
    "id": "vr-020",
    "numId": 19,
    "th": "เต่า",
    "en": "turtle",
    "emoji": "🐢",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The slow turtle walks slowly.",
    "exTh": "เต่าเดินช้า",
    "explain": "turtle แปลว่า เต่า · ตัวอย่าง: \"The slow turtle walks slowly.\" (เต่าเดินช้า)"
  },
  {
    "id": "vr-021",
    "numId": 20,
    "th": "โลมา",
    "en": "dolphin",
    "emoji": "🐬",
    "cat": "animals",
    "g": 2,
    "difficulty": 2,
    "ex": "The friendly dolphin can jump high.",
    "exTh": "โลมาแสนรู้กระโดดได้สูง",
    "explain": "dolphin แปลว่า โลมา · ตัวอย่าง: \"The friendly dolphin can jump high.\" (โลมาแสนรู้กระโดดได้สูง)"
  },
  {
    "id": "vr-022",
    "numId": 21,
    "th": "ผึ้ง",
    "en": "bee",
    "emoji": "🐝",
    "cat": "animals",
    "g": 1,
    "difficulty": 1,
    "ex": "The little bee makes sweet honey.",
    "exTh": "ผึ้งตัวน้อยทำน้ำผึ้งหวาน",
    "explain": "bee แปลว่า ผึ้ง · ตัวอย่าง: \"The little bee makes sweet honey.\" (ผึ้งตัวน้อยทำน้ำผึ้งหวาน)"
  },
  {
    "id": "vr-023",
    "numId": 22,
    "th": "ผีเสื้อ",
    "en": "butterfly",
    "emoji": "🦋",
    "cat": "animals",
    "g": 2,
    "difficulty": 3,
    "ex": "The beautiful butterfly flies near flowers.",
    "exTh": "ผีเสื้อแสนสวยบินใกล้ดอกไม้",
    "explain": "butterfly แปลว่า ผีเสื้อ · ตัวอย่าง: \"The beautiful butterfly flies near flowers.\" (ผีเสื้อแสนสวยบินใกล้ดอกไม้)"
  },
  {
    "id": "vr-024",
    "numId": 23,
    "th": "สีแดง",
    "en": "red",
    "emoji": "🟥",
    "cat": "colors",
    "g": 1,
    "difficulty": 1,
    "ex": "The apple is red.",
    "exTh": "แอปเปิลสีแดง",
    "explain": "red แปลว่า สีแดง · ตัวอย่าง: \"The apple is red.\" (แอปเปิลสีแดง)"
  },
  {
    "id": "vr-025",
    "numId": 24,
    "th": "สีน้ำเงิน",
    "en": "blue",
    "emoji": "🟦",
    "cat": "colors",
    "g": 1,
    "difficulty": 1,
    "ex": "The sky is blue.",
    "exTh": "ท้องฟ้าสีฟ้า",
    "explain": "blue แปลว่า สีน้ำเงิน · ตัวอย่าง: \"The sky is blue.\" (ท้องฟ้าสีฟ้า)"
  },
  {
    "id": "vr-026",
    "numId": 25,
    "th": "สีเขียว",
    "en": "green",
    "emoji": "🟩",
    "cat": "colors",
    "g": 1,
    "difficulty": 1,
    "ex": "The leaf is green.",
    "exTh": "ใบไม้สีเขียว",
    "explain": "green แปลว่า สีเขียว · ตัวอย่าง: \"The leaf is green.\" (ใบไม้สีเขียว)"
  },
  {
    "id": "vr-027",
    "numId": 26,
    "th": "สีเหลือง",
    "en": "yellow",
    "emoji": "🟨",
    "cat": "colors",
    "g": 1,
    "difficulty": 1,
    "ex": "The sun is yellow.",
    "exTh": "ดวงอาทิตย์สีเหลือง",
    "explain": "yellow แปลว่า สีเหลือง · ตัวอย่าง: \"The sun is yellow.\" (ดวงอาทิตย์สีเหลือง)"
  },
  {
    "id": "vr-028",
    "numId": 27,
    "th": "สีดำ",
    "en": "black",
    "emoji": "⬛",
    "cat": "colors",
    "g": 1,
    "difficulty": 1,
    "ex": "The cat is black.",
    "exTh": "แมวสีดำ",
    "explain": "black แปลว่า สีดำ · ตัวอย่าง: \"The cat is black.\" (แมวสีดำ)"
  },
  {
    "id": "vr-029",
    "numId": 28,
    "th": "สีขาว",
    "en": "white",
    "emoji": "⬜",
    "cat": "colors",
    "g": 1,
    "difficulty": 1,
    "ex": "The milk is white.",
    "exTh": "นมสีขาว",
    "explain": "white แปลว่า สีขาว · ตัวอย่าง: \"The milk is white.\" (นมสีขาว)"
  },
  {
    "id": "vr-030",
    "numId": 29,
    "th": "สีส้ม",
    "en": "orange",
    "emoji": "🟧",
    "cat": "colors",
    "g": 1,
    "difficulty": 1,
    "ex": "The ball is orange.",
    "exTh": "ลูกบอลสีส้ม",
    "explain": "orange แปลว่า สีส้ม · ตัวอย่าง: \"The ball is orange.\" (ลูกบอลสีส้ม)"
  },
  {
    "id": "vr-031",
    "numId": 30,
    "th": "สีม่วง",
    "en": "purple",
    "emoji": "🟪",
    "cat": "colors",
    "g": 2,
    "difficulty": 2,
    "ex": "The grape is purple.",
    "exTh": "องุ่นสีม่วง",
    "explain": "purple แปลว่า สีม่วง · ตัวอย่าง: \"The grape is purple.\" (องุ่นสีม่วง)"
  },
  {
    "id": "vr-032",
    "numId": 31,
    "th": "สีชมพู",
    "en": "pink",
    "emoji": "🌸",
    "cat": "colors",
    "g": 1,
    "difficulty": 1,
    "ex": "The flower is pink.",
    "exTh": "ดอกไม้สีชมพู",
    "explain": "pink แปลว่า สีชมพู · ตัวอย่าง: \"The flower is pink.\" (ดอกไม้สีชมพู)"
  },
  {
    "id": "vr-033",
    "numId": 32,
    "th": "สีน้ำตาล",
    "en": "brown",
    "emoji": "🟫",
    "cat": "colors",
    "g": 2,
    "difficulty": 2,
    "ex": "The bear is brown.",
    "exTh": "หมีสีน้ำตาล",
    "explain": "brown แปลว่า สีน้ำตาล · ตัวอย่าง: \"The bear is brown.\" (หมีสีน้ำตาล)"
  },
  {
    "id": "vr-034",
    "numId": 33,
    "th": "พ่อ",
    "en": "father",
    "emoji": "👨",
    "cat": "family",
    "g": 1,
    "difficulty": 1,
    "ex": "My father is tall.",
    "exTh": "พ่อของฉันสูง",
    "explain": "father แปลว่า พ่อ · ตัวอย่าง: \"My father is tall.\" (พ่อของฉันสูง)"
  },
  {
    "id": "vr-035",
    "numId": 34,
    "th": "แม่",
    "en": "mother",
    "emoji": "👩",
    "cat": "family",
    "g": 1,
    "difficulty": 1,
    "ex": "My mother is kind.",
    "exTh": "แม่ของฉันใจดี",
    "explain": "mother แปลว่า แม่ · ตัวอย่าง: \"My mother is kind.\" (แม่ของฉันใจดี)"
  },
  {
    "id": "vr-036",
    "numId": 35,
    "th": "พี่ชาย/น้องชาย",
    "en": "brother",
    "emoji": "👦",
    "cat": "family",
    "g": 1,
    "difficulty": 1,
    "ex": "I have one brother.",
    "exTh": "ฉันมีพี่ชายหนึ่งคน",
    "explain": "brother แปลว่า พี่ชาย/น้องชาย · ตัวอย่าง: \"I have one brother.\" (ฉันมีพี่ชายหนึ่งคน)"
  },
  {
    "id": "vr-037",
    "numId": 36,
    "th": "พี่สาว/น้องสาว",
    "en": "sister",
    "emoji": "👧",
    "cat": "family",
    "g": 1,
    "difficulty": 1,
    "ex": "She is my sister.",
    "exTh": "เธอเป็นน้องสาวของฉัน",
    "explain": "sister แปลว่า พี่สาว/น้องสาว · ตัวอย่าง: \"She is my sister.\" (เธอเป็นน้องสาวของฉัน)"
  },
  {
    "id": "vr-038",
    "numId": 37,
    "th": "เด็กทารก",
    "en": "baby",
    "emoji": "👶",
    "cat": "family",
    "g": 1,
    "difficulty": 1,
    "ex": "The baby is cute.",
    "exTh": "เด็กทารกน่ารัก",
    "explain": "baby แปลว่า เด็กทารก · ตัวอย่าง: \"The baby is cute.\" (เด็กทารกน่ารัก)"
  },
  {
    "id": "vr-039",
    "numId": 38,
    "th": "ปู่/ตา",
    "en": "grandfather",
    "emoji": "👴",
    "cat": "family",
    "g": 2,
    "difficulty": 3,
    "ex": "My grandfather is old.",
    "exTh": "ปู่ของฉันแก่แล้ว",
    "explain": "grandfather แปลว่า ปู่/ตา · ตัวอย่าง: \"My grandfather is old.\" (ปู่ของฉันแก่แล้ว)"
  },
  {
    "id": "vr-040",
    "numId": 39,
    "th": "ย่า/ยาย",
    "en": "grandmother",
    "emoji": "👵",
    "cat": "family",
    "g": 2,
    "difficulty": 3,
    "ex": "My grandmother loves me.",
    "exTh": "ย่าของฉันรักฉัน",
    "explain": "grandmother แปลว่า ย่า/ยาย · ตัวอย่าง: \"My grandmother loves me.\" (ย่าของฉันรักฉัน)"
  },
  {
    "id": "vr-041",
    "numId": 40,
    "th": "ครอบครัว",
    "en": "family",
    "emoji": "👪",
    "cat": "family",
    "g": 1,
    "difficulty": 1,
    "ex": "I love my family.",
    "exTh": "ฉันรักครอบครัวของฉัน",
    "explain": "family แปลว่า ครอบครัว · ตัวอย่าง: \"I love my family.\" (ฉันรักครอบครัวของฉัน)"
  },
  {
    "id": "vr-042",
    "numId": 41,
    "th": "ข้าว",
    "en": "rice",
    "emoji": "🍚",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "I eat rice every day.",
    "exTh": "ฉันกินข้าวทุกวัน",
    "explain": "rice แปลว่า ข้าว · ตัวอย่าง: \"I eat rice every day.\" (ฉันกินข้าวทุกวัน)"
  },
  {
    "id": "vr-043",
    "numId": 42,
    "th": "ไข่",
    "en": "egg",
    "emoji": "🥚",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "The egg is white.",
    "exTh": "ไข่สีขาว",
    "explain": "egg แปลว่า ไข่ · ตัวอย่าง: \"The egg is white.\" (ไข่สีขาว)"
  },
  {
    "id": "vr-044",
    "numId": 43,
    "th": "นม",
    "en": "milk",
    "emoji": "🥛",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "I drink milk.",
    "exTh": "ฉันดื่มนม",
    "explain": "milk แปลว่า นม · ตัวอย่าง: \"I drink milk.\" (ฉันดื่มนม)"
  },
  {
    "id": "vr-045",
    "numId": 44,
    "th": "ขนมปัง",
    "en": "bread",
    "emoji": "🍞",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "I like to eat bread.",
    "exTh": "ฉันชอบกินขนมปัง",
    "explain": "bread แปลว่า ขนมปัง · ตัวอย่าง: \"I like to eat bread.\" (ฉันชอบกินขนมปัง)"
  },
  {
    "id": "vr-046",
    "numId": 45,
    "th": "น้ำ",
    "en": "water",
    "emoji": "💧",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "I drink water.",
    "exTh": "ฉันดื่มน้ำ",
    "explain": "water แปลว่า น้ำ · ตัวอย่าง: \"I drink water.\" (ฉันดื่มน้ำ)"
  },
  {
    "id": "vr-047",
    "numId": 46,
    "th": "ไก่",
    "en": "chicken",
    "emoji": "🍗",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "The chicken is hot.",
    "exTh": "ไก่ร้อน",
    "explain": "chicken แปลว่า ไก่ · ตัวอย่าง: \"The chicken is hot.\" (ไก่ร้อน)"
  },
  {
    "id": "vr-048",
    "numId": 47,
    "th": "ก๋วยเตี๋ยว",
    "en": "noodle",
    "emoji": "🍜",
    "cat": "food",
    "g": 2,
    "difficulty": 2,
    "ex": "I eat noodles.",
    "exTh": "ฉันกินก๋วยเตี๋ยว",
    "explain": "noodle แปลว่า ก๋วยเตี๋ยว · ตัวอย่าง: \"I eat noodles.\" (ฉันกินก๋วยเตี๋ยว)"
  },
  {
    "id": "vr-049",
    "numId": 48,
    "th": "ซุป",
    "en": "soup",
    "emoji": "🥣",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "The soup is hot.",
    "exTh": "ซุปร้อน",
    "explain": "soup แปลว่า ซุป · ตัวอย่าง: \"The soup is hot.\" (ซุปร้อน)"
  },
  {
    "id": "vr-050",
    "numId": 49,
    "th": "พิซซ่า",
    "en": "pizza",
    "emoji": "🍕",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "I love hot cheese pizza.",
    "exTh": "ฉันชอบพิซซ่าชีสร้อนๆ",
    "explain": "pizza แปลว่า พิซซ่า · ตัวอย่าง: \"I love hot cheese pizza.\" (ฉันชอบพิซซ่าชีสร้อนๆ)"
  },
  {
    "id": "vr-051",
    "numId": 50,
    "th": "ชีส/เนยแข็ง",
    "en": "cheese",
    "emoji": "🧀",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "Cheese is made from milk.",
    "exTh": "ชีสทำมาจากนม",
    "explain": "cheese แปลว่า ชีส/เนยแข็ง · ตัวอย่าง: \"Cheese is made from milk.\" (ชีสทำมาจากนม)"
  },
  {
    "id": "vr-052",
    "numId": 51,
    "th": "แซนด์วิช",
    "en": "sandwich",
    "emoji": "🥪",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "I eat a ham sandwich for lunch.",
    "exTh": "ฉันกินแซนด์วิชแฮมเป็นอาหารกลางวัน",
    "explain": "sandwich แปลว่า แซนด์วิช · ตัวอย่าง: \"I eat a ham sandwich for lunch.\" (ฉันกินแซนด์วิชแฮมเป็นอาหารกลางวัน)"
  },
  {
    "id": "vr-053",
    "numId": 52,
    "th": "แฮมเบอร์เกอร์",
    "en": "hamburger",
    "emoji": "🍔",
    "cat": "food",
    "g": 2,
    "difficulty": 3,
    "ex": "A hamburger has meat and vegetables.",
    "exTh": "แฮมเบอร์เกอร์มีเนื้อและผัก",
    "explain": "hamburger แปลว่า แฮมเบอร์เกอร์ · ตัวอย่าง: \"A hamburger has meat and vegetables.\" (แฮมเบอร์เกอร์มีเนื้อและผัก)"
  },
  {
    "id": "vr-054",
    "numId": 53,
    "th": "สลัดผัก",
    "en": "salad",
    "emoji": "🥗",
    "cat": "food",
    "g": 2,
    "difficulty": 2,
    "ex": "Eat fresh salad to stay healthy.",
    "exTh": "กินสลัดสดเพื่อสุขภาพที่ดี",
    "explain": "salad แปลว่า สลัดผัก · ตัวอย่าง: \"Eat fresh salad to stay healthy.\" (กินสลัดสดเพื่อสุขภาพที่ดี)"
  },
  {
    "id": "vr-055",
    "numId": 54,
    "th": "เค้ก",
    "en": "cake",
    "emoji": "🍰",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "We have cake on birthday.",
    "exTh": "พวกเรามีเค้กในวันเกิด",
    "explain": "cake แปลว่า เค้ก · ตัวอย่าง: \"We have cake on birthday.\" (พวกเรามีเค้กในวันเกิด)"
  },
  {
    "id": "vr-056",
    "numId": 55,
    "th": "ไอศกรีม",
    "en": "ice cream",
    "emoji": "🍨",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "Cold ice cream is delicious in summer.",
    "exTh": "ไอศกรีมเย็นอร่อยในหน้าร้อน",
    "explain": "ice cream แปลว่า ไอศกรีม · ตัวอย่าง: \"Cold ice cream is delicious in summer.\" (ไอศกรีมเย็นอร่อยในหน้าร้อน)"
  },
  {
    "id": "vr-057",
    "numId": 56,
    "th": "คุกกี้",
    "en": "cookie",
    "emoji": "🍪",
    "cat": "food",
    "g": 1,
    "difficulty": 1,
    "ex": "Bake sweet chocolate cookies.",
    "exTh": "อบคุกกี้ช็อกโกแลตแสนหวาน",
    "explain": "cookie แปลว่า คุกกี้ · ตัวอย่าง: \"Bake sweet chocolate cookies.\" (อบคุกกี้ช็อกโกแลตแสนหวาน)"
  },
  {
    "id": "vr-058",
    "numId": 57,
    "th": "ตา",
    "en": "eye",
    "emoji": "👁️",
    "cat": "body",
    "g": 1,
    "difficulty": 1,
    "ex": "I see with my eyes.",
    "exTh": "ฉันมองด้วยตา",
    "explain": "eye แปลว่า ตา · ตัวอย่าง: \"I see with my eyes.\" (ฉันมองด้วยตา)"
  },
  {
    "id": "vr-059",
    "numId": 58,
    "th": "หู",
    "en": "ear",
    "emoji": "👂",
    "cat": "body",
    "g": 1,
    "difficulty": 1,
    "ex": "I hear with my ears.",
    "exTh": "ฉันฟังด้วยหู",
    "explain": "ear แปลว่า หู · ตัวอย่าง: \"I hear with my ears.\" (ฉันฟังด้วยหู)"
  },
  {
    "id": "vr-060",
    "numId": 59,
    "th": "จมูก",
    "en": "nose",
    "emoji": "👃",
    "cat": "body",
    "g": 1,
    "difficulty": 1,
    "ex": "I smell with my nose.",
    "exTh": "ฉันดมด้วยจมูก",
    "explain": "nose แปลว่า จมูก · ตัวอย่าง: \"I smell with my nose.\" (ฉันดมด้วยจมูก)"
  },
  {
    "id": "vr-061",
    "numId": 60,
    "th": "ปาก",
    "en": "mouth",
    "emoji": "👄",
    "cat": "body",
    "g": 1,
    "difficulty": 1,
    "ex": "I eat with my mouth.",
    "exTh": "ฉันกินด้วยปาก",
    "explain": "mouth แปลว่า ปาก · ตัวอย่าง: \"I eat with my mouth.\" (ฉันกินด้วยปาก)"
  },
  {
    "id": "vr-062",
    "numId": 61,
    "th": "มือ",
    "en": "hand",
    "emoji": "✋",
    "cat": "body",
    "g": 1,
    "difficulty": 1,
    "ex": "I have two hands.",
    "exTh": "ฉันมีสองมือ",
    "explain": "hand แปลว่า มือ · ตัวอย่าง: \"I have two hands.\" (ฉันมีสองมือ)"
  },
  {
    "id": "vr-063",
    "numId": 62,
    "th": "เท้า",
    "en": "foot",
    "emoji": "🦶",
    "cat": "body",
    "g": 1,
    "difficulty": 1,
    "ex": "I kick with my foot.",
    "exTh": "ฉันเตะด้วยเท้า",
    "explain": "foot แปลว่า เท้า · ตัวอย่าง: \"I kick with my foot.\" (ฉันเตะด้วยเท้า)"
  },
  {
    "id": "vr-064",
    "numId": 63,
    "th": "ขา",
    "en": "leg",
    "emoji": "🦵",
    "cat": "body",
    "g": 1,
    "difficulty": 1,
    "ex": "My leg is strong.",
    "exTh": "ขาของฉันแข็งแรง",
    "explain": "leg แปลว่า ขา · ตัวอย่าง: \"My leg is strong.\" (ขาของฉันแข็งแรง)"
  },
  {
    "id": "vr-065",
    "numId": 64,
    "th": "ฟัน",
    "en": "tooth",
    "emoji": "🦷",
    "cat": "body",
    "g": 2,
    "difficulty": 2,
    "ex": "I have a white tooth.",
    "exTh": "ฉันมีฟันสีขาว",
    "explain": "tooth แปลว่า ฟัน · ตัวอย่าง: \"I have a white tooth.\" (ฉันมีฟันสีขาว)"
  },
  {
    "id": "vr-066",
    "numId": 65,
    "th": "หนึ่ง",
    "en": "one",
    "emoji": "1️⃣",
    "cat": "numbers",
    "g": 1,
    "difficulty": 1,
    "ex": "I have one cat.",
    "exTh": "ฉันมีแมวหนึ่งตัว",
    "explain": "one แปลว่า หนึ่ง · ตัวอย่าง: \"I have one cat.\" (ฉันมีแมวหนึ่งตัว)"
  },
  {
    "id": "vr-067",
    "numId": 66,
    "th": "สอง",
    "en": "two",
    "emoji": "2️⃣",
    "cat": "numbers",
    "g": 1,
    "difficulty": 1,
    "ex": "I see two birds.",
    "exTh": "ฉันเห็นนกสองตัว",
    "explain": "two แปลว่า สอง · ตัวอย่าง: \"I see two birds.\" (ฉันเห็นนกสองตัว)"
  },
  {
    "id": "vr-068",
    "numId": 67,
    "th": "สาม",
    "en": "three",
    "emoji": "3️⃣",
    "cat": "numbers",
    "g": 1,
    "difficulty": 1,
    "ex": "There are three apples.",
    "exTh": "มีแอปเปิลสามลูก",
    "explain": "three แปลว่า สาม · ตัวอย่าง: \"There are three apples.\" (มีแอปเปิลสามลูก)"
  },
  {
    "id": "vr-069",
    "numId": 68,
    "th": "สี่",
    "en": "four",
    "emoji": "4️⃣",
    "cat": "numbers",
    "g": 1,
    "difficulty": 1,
    "ex": "I have four pens.",
    "exTh": "ฉันมีปากกาสี่ด้าม",
    "explain": "four แปลว่า สี่ · ตัวอย่าง: \"I have four pens.\" (ฉันมีปากกาสี่ด้าม)"
  },
  {
    "id": "vr-070",
    "numId": 69,
    "th": "ห้า",
    "en": "five",
    "emoji": "5️⃣",
    "cat": "numbers",
    "g": 1,
    "difficulty": 1,
    "ex": "I count to five.",
    "exTh": "ฉันนับถึงห้า",
    "explain": "five แปลว่า ห้า · ตัวอย่าง: \"I count to five.\" (ฉันนับถึงห้า)"
  },
  {
    "id": "vr-071",
    "numId": 70,
    "th": "หก",
    "en": "six",
    "emoji": "6️⃣",
    "cat": "numbers",
    "g": 1,
    "difficulty": 1,
    "ex": "There are six eggs.",
    "exTh": "มีไข่หกฟอง",
    "explain": "six แปลว่า หก · ตัวอย่าง: \"There are six eggs.\" (มีไข่หกฟอง)"
  },
  {
    "id": "vr-072",
    "numId": 71,
    "th": "เจ็ด",
    "en": "seven",
    "emoji": "7️⃣",
    "cat": "numbers",
    "g": 2,
    "difficulty": 2,
    "ex": "A week has seven days.",
    "exTh": "หนึ่งสัปดาห์มีเจ็ดวัน",
    "explain": "seven แปลว่า เจ็ด · ตัวอย่าง: \"A week has seven days.\" (หนึ่งสัปดาห์มีเจ็ดวัน)"
  },
  {
    "id": "vr-073",
    "numId": 72,
    "th": "แปด",
    "en": "eight",
    "emoji": "8️⃣",
    "cat": "numbers",
    "g": 1,
    "difficulty": 1,
    "ex": "I see eight stars.",
    "exTh": "ฉันเห็นดาวแปดดวง",
    "explain": "eight แปลว่า แปด · ตัวอย่าง: \"I see eight stars.\" (ฉันเห็นดาวแปดดวง)"
  },
  {
    "id": "vr-074",
    "numId": 73,
    "th": "เก้า",
    "en": "nine",
    "emoji": "9️⃣",
    "cat": "numbers",
    "g": 2,
    "difficulty": 2,
    "ex": "She is nine years old.",
    "exTh": "เธออายุเก้าขวบ",
    "explain": "nine แปลว่า เก้า · ตัวอย่าง: \"She is nine years old.\" (เธออายุเก้าขวบ)"
  },
  {
    "id": "vr-075",
    "numId": 74,
    "th": "สิบ",
    "en": "ten",
    "emoji": "🔟",
    "cat": "numbers",
    "g": 1,
    "difficulty": 1,
    "ex": "I have ten fingers.",
    "exTh": "ฉันมีสิบนิ้ว",
    "explain": "ten แปลว่า สิบ · ตัวอย่าง: \"I have ten fingers.\" (ฉันมีสิบนิ้ว)"
  },
  {
    "id": "vr-076",
    "numId": 75,
    "th": "หนังสือ",
    "en": "book",
    "emoji": "📖",
    "cat": "school",
    "g": 1,
    "difficulty": 1,
    "ex": "I read a book.",
    "exTh": "ฉันอ่านหนังสือ",
    "explain": "book แปลว่า หนังสือ · ตัวอย่าง: \"I read a book.\" (ฉันอ่านหนังสือ)"
  },
  {
    "id": "vr-077",
    "numId": 76,
    "th": "ปากกา",
    "en": "pen",
    "emoji": "🖊️",
    "cat": "school",
    "g": 1,
    "difficulty": 1,
    "ex": "I write with a pen.",
    "exTh": "ฉันเขียนด้วยปากกา",
    "explain": "pen แปลว่า ปากกา · ตัวอย่าง: \"I write with a pen.\" (ฉันเขียนด้วยปากกา)"
  },
  {
    "id": "vr-078",
    "numId": 77,
    "th": "ดินสอ",
    "en": "pencil",
    "emoji": "✏️",
    "cat": "school",
    "g": 1,
    "difficulty": 1,
    "ex": "This is my pencil.",
    "exTh": "นี่คือดินสอของฉัน",
    "explain": "pencil แปลว่า ดินสอ · ตัวอย่าง: \"This is my pencil.\" (นี่คือดินสอของฉัน)"
  },
  {
    "id": "vr-079",
    "numId": 78,
    "th": "กระเป๋า",
    "en": "bag",
    "emoji": "🎒",
    "cat": "school",
    "g": 1,
    "difficulty": 1,
    "ex": "My bag is big.",
    "exTh": "กระเป๋าของฉันใบใหญ่",
    "explain": "bag แปลว่า กระเป๋า · ตัวอย่าง: \"My bag is big.\" (กระเป๋าของฉันใบใหญ่)"
  },
  {
    "id": "vr-080",
    "numId": 79,
    "th": "ไม้บรรทัด",
    "en": "ruler",
    "emoji": "📏",
    "cat": "school",
    "g": 2,
    "difficulty": 2,
    "ex": "I use a ruler.",
    "exTh": "ฉันใช้ไม้บรรทัด",
    "explain": "ruler แปลว่า ไม้บรรทัด · ตัวอย่าง: \"I use a ruler.\" (ฉันใช้ไม้บรรทัด)"
  },
  {
    "id": "vr-081",
    "numId": 80,
    "th": "กรรไกร",
    "en": "scissors",
    "emoji": "✂️",
    "cat": "school",
    "g": 2,
    "difficulty": 3,
    "ex": "Cut it with scissors.",
    "exTh": "ตัดด้วยกรรไกร",
    "explain": "scissors แปลว่า กรรไกร · ตัวอย่าง: \"Cut it with scissors.\" (ตัดด้วยกรรไกร)"
  },
  {
    "id": "vr-082",
    "numId": 81,
    "th": "นาฬิกา",
    "en": "clock",
    "emoji": "🕐",
    "cat": "school",
    "g": 2,
    "difficulty": 2,
    "ex": "The clock is on the wall.",
    "exTh": "นาฬิกาอยู่บนผนัง",
    "explain": "clock แปลว่า นาฬิกา · ตัวอย่าง: \"The clock is on the wall.\" (นาฬิกาอยู่บนผนัง)"
  },
  {
    "id": "vr-083",
    "numId": 82,
    "th": "สีเทียน",
    "en": "crayon",
    "emoji": "🖍️",
    "cat": "school",
    "g": 2,
    "difficulty": 2,
    "ex": "I color with a crayon.",
    "exTh": "ฉันระบายสีด้วยสีเทียน",
    "explain": "crayon แปลว่า สีเทียน · ตัวอย่าง: \"I color with a crayon.\" (ฉันระบายสีด้วยสีเทียน)"
  },
  {
    "id": "vr-084",
    "numId": 83,
    "th": "ยางลบ",
    "en": "eraser",
    "emoji": "🧹",
    "cat": "school",
    "g": 1,
    "difficulty": 1,
    "ex": "Use an eraser to erase mistakes.",
    "exTh": "ใช้ยางลบลบข้อผิดพลาด",
    "explain": "eraser แปลว่า ยางลบ · ตัวอย่าง: \"Use an eraser to erase mistakes.\" (ใช้ยางลบลบข้อผิดพลาด)"
  },
  {
    "id": "vr-085",
    "numId": 84,
    "th": "โต๊ะเรียน",
    "en": "desk",
    "emoji": "🪑",
    "cat": "school",
    "g": 1,
    "difficulty": 1,
    "ex": "Keep your desk clean and tidy.",
    "exTh": "รักษาโต๊ะเรียนให้สะอาดเป็นระเบียบ",
    "explain": "desk แปลว่า โต๊ะเรียน · ตัวอย่าง: \"Keep your desk clean and tidy.\" (รักษาโต๊ะเรียนให้สะอาดเป็นระเบียบ)"
  },
  {
    "id": "vr-086",
    "numId": 85,
    "th": "เก้าอี้",
    "en": "chair",
    "emoji": "🪑",
    "cat": "school",
    "g": 1,
    "difficulty": 1,
    "ex": "Please sit on the chair.",
    "exTh": "กรุณานั่งบนเก้าอี้",
    "explain": "chair แปลว่า เก้าอี้ · ตัวอย่าง: \"Please sit on the chair.\" (กรุณานั่งบนเก้าอี้)"
  },
  {
    "id": "vr-087",
    "numId": 86,
    "th": "สมุด",
    "en": "notebook",
    "emoji": "📓",
    "cat": "school",
    "g": 1,
    "difficulty": 1,
    "ex": "I write homework in my notebook.",
    "exTh": "ฉันทำการบ้านในสมุด",
    "explain": "notebook แปลว่า สมุด · ตัวอย่าง: \"I write homework in my notebook.\" (ฉันทำการบ้านในสมุด)"
  },
  {
    "id": "vr-088",
    "numId": 87,
    "th": "กระดานไวท์บอร์ด",
    "en": "whiteboard",
    "emoji": "📋",
    "cat": "school",
    "g": 2,
    "difficulty": 3,
    "ex": "Look at the whiteboard carefully.",
    "exTh": "มองที่กระดานไวท์บอร์ดอย่างตั้งใจ",
    "explain": "whiteboard แปลว่า กระดานไวท์บอร์ด · ตัวอย่าง: \"Look at the whiteboard carefully.\" (มองที่กระดานไวท์บอร์ดอย่างตั้งใจ)"
  },
  {
    "id": "vr-089",
    "numId": 88,
    "th": "คอมพิวเตอร์",
    "en": "computer",
    "emoji": "💻",
    "cat": "school",
    "g": 2,
    "difficulty": 3,
    "ex": "We learn coding on the computer.",
    "exTh": "พวกเราเรียนเขียนโค้ดบนคอมพิวเตอร์",
    "explain": "computer แปลว่า คอมพิวเตอร์ · ตัวอย่าง: \"We learn coding on the computer.\" (พวกเราเรียนเขียนโค้ดบนคอมพิวเตอร์)"
  },
  {
    "id": "vr-090",
    "numId": 89,
    "th": "กระเป๋าสะพาย",
    "en": "backpack",
    "emoji": "🎒",
    "cat": "school",
    "g": 2,
    "difficulty": 3,
    "ex": "My backpack carries all my school books.",
    "exTh": "กระเป๋าสะพายใส่หนังสือเรียนทั้งหมดของฉัน",
    "explain": "backpack แปลว่า กระเป๋าสะพาย · ตัวอย่าง: \"My backpack carries all my school books.\" (กระเป๋าสะพายใส่หนังสือเรียนทั้งหมดของฉัน)"
  },
  {
    "id": "vr-091",
    "numId": 90,
    "th": "กาว",
    "en": "glue",
    "emoji": "🧴",
    "cat": "school",
    "g": 1,
    "difficulty": 1,
    "ex": "Stick the paper with glue.",
    "exTh": "ติดกระดาษด้วยกาว",
    "explain": "glue แปลว่า กาว · ตัวอย่าง: \"Stick the paper with glue.\" (ติดกระดาษด้วยกาว)"
  },
  {
    "id": "vr-092",
    "numId": 91,
    "th": "กบเหลาดินสอ",
    "en": "sharpener",
    "emoji": "✏️",
    "cat": "school",
    "g": 2,
    "difficulty": 3,
    "ex": "Sharpen your pencil with a sharpener.",
    "exTh": "เหลาดินสอด้วยกบเหลา",
    "explain": "sharpener แปลว่า กบเหลาดินสอ · ตัวอย่าง: \"Sharpen your pencil with a sharpener.\" (เหลาดินสอด้วยกบเหลา)"
  },
  {
    "id": "vr-093",
    "numId": 92,
    "th": "แผนที่",
    "en": "map",
    "emoji": "🗺️",
    "cat": "school",
    "g": 2,
    "difficulty": 2,
    "ex": "Find our country on the world map.",
    "exTh": "ค้นหาประเทศของเราบนแผนที่โลก",
    "explain": "map แปลว่า แผนที่ · ตัวอย่าง: \"Find our country on the world map.\" (ค้นหาประเทศของเราบนแผนที่โลก)"
  },
  {
    "id": "vr-094",
    "numId": 93,
    "th": "แอปเปิล",
    "en": "apple",
    "emoji": "🍎",
    "cat": "fruits",
    "g": 1,
    "difficulty": 1,
    "ex": "I eat a red apple.",
    "exTh": "ฉันกินแอปเปิลสีแดง",
    "explain": "apple แปลว่า แอปเปิล · ตัวอย่าง: \"I eat a red apple.\" (ฉันกินแอปเปิลสีแดง)"
  },
  {
    "id": "vr-095",
    "numId": 94,
    "th": "กล้วย",
    "en": "banana",
    "emoji": "🍌",
    "cat": "fruits",
    "g": 1,
    "difficulty": 1,
    "ex": "The banana is yellow.",
    "exTh": "กล้วยสีเหลือง",
    "explain": "banana แปลว่า กล้วย · ตัวอย่าง: \"The banana is yellow.\" (กล้วยสีเหลือง)"
  },
  {
    "id": "vr-096",
    "numId": 95,
    "th": "ส้ม",
    "en": "orange",
    "emoji": "🍊",
    "cat": "fruits",
    "g": 1,
    "difficulty": 1,
    "ex": "The orange is sweet.",
    "exTh": "ส้มหวาน",
    "explain": "orange แปลว่า ส้ม · ตัวอย่าง: \"The orange is sweet.\" (ส้มหวาน)"
  },
  {
    "id": "vr-097",
    "numId": 96,
    "th": "มะม่วง",
    "en": "mango",
    "emoji": "🥭",
    "cat": "fruits",
    "g": 1,
    "difficulty": 1,
    "ex": "I like mango.",
    "exTh": "ฉันชอบมะม่วง",
    "explain": "mango แปลว่า มะม่วง · ตัวอย่าง: \"I like mango.\" (ฉันชอบมะม่วง)"
  },
  {
    "id": "vr-098",
    "numId": 97,
    "th": "องุ่น",
    "en": "grape",
    "emoji": "🍇",
    "cat": "fruits",
    "g": 2,
    "difficulty": 2,
    "ex": "Grapes are purple.",
    "exTh": "องุ่นสีม่วง",
    "explain": "grape แปลว่า องุ่น · ตัวอย่าง: \"Grapes are purple.\" (องุ่นสีม่วง)"
  },
  {
    "id": "vr-099",
    "numId": 98,
    "th": "แตงโม",
    "en": "watermelon",
    "emoji": "🍉",
    "cat": "fruits",
    "g": 2,
    "difficulty": 3,
    "ex": "Watermelon is sweet.",
    "exTh": "แตงโมหวาน",
    "explain": "watermelon แปลว่า แตงโม · ตัวอย่าง: \"Watermelon is sweet.\" (แตงโมหวาน)"
  },
  {
    "id": "vr-100",
    "numId": 99,
    "th": "สตรอว์เบอร์รี",
    "en": "strawberry",
    "emoji": "🍓",
    "cat": "fruits",
    "g": 2,
    "difficulty": 3,
    "ex": "The strawberry is red.",
    "exTh": "สตรอว์เบอร์รีสีแดง",
    "explain": "strawberry แปลว่า สตรอว์เบอร์รี · ตัวอย่าง: \"The strawberry is red.\" (สตรอว์เบอร์รีสีแดง)"
  },
  {
    "id": "vr-101",
    "numId": 100,
    "th": "สับปะรด",
    "en": "pineapple",
    "emoji": "🍍",
    "cat": "fruits",
    "g": 2,
    "difficulty": 3,
    "ex": "Pineapple is yellow.",
    "exTh": "สับปะรดสีเหลือง",
    "explain": "pineapple แปลว่า สับปะรด · ตัวอย่าง: \"Pineapple is yellow.\" (สับปะรดสีเหลือง)"
  },
  {
    "id": "vr-102",
    "numId": 101,
    "th": "มะพร้าว",
    "en": "coconut",
    "emoji": "🥥",
    "cat": "fruits",
    "g": 2,
    "difficulty": 2,
    "ex": "The coconut is brown.",
    "exTh": "มะพร้าวสีน้ำตาล",
    "explain": "coconut แปลว่า มะพร้าว · ตัวอย่าง: \"The coconut is brown.\" (มะพร้าวสีน้ำตาล)"
  },
  {
    "id": "vr-103",
    "numId": 102,
    "th": "มะนาว",
    "en": "lemon",
    "emoji": "🍋",
    "cat": "fruits",
    "g": 2,
    "difficulty": 2,
    "ex": "The lemon is sour.",
    "exTh": "มะนาวเปรี้ยว",
    "explain": "lemon แปลว่า มะนาว · ตัวอย่าง: \"The lemon is sour.\" (มะนาวเปรี้ยว)"
  },
  {
    "id": "vr-104",
    "numId": 103,
    "th": "วิ่ง",
    "en": "run",
    "emoji": "🏃",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "I can run fast.",
    "exTh": "ฉันวิ่งเร็วได้",
    "explain": "run แปลว่า วิ่ง · ตัวอย่าง: \"I can run fast.\" (ฉันวิ่งเร็วได้)"
  },
  {
    "id": "vr-105",
    "numId": 104,
    "th": "กิน",
    "en": "eat",
    "emoji": "🍽️",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "I eat breakfast.",
    "exTh": "ฉันกินข้าวเช้า",
    "explain": "eat แปลว่า กิน · ตัวอย่าง: \"I eat breakfast.\" (ฉันกินข้าวเช้า)"
  },
  {
    "id": "vr-106",
    "numId": 105,
    "th": "ดื่ม",
    "en": "drink",
    "emoji": "🥤",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "I drink water.",
    "exTh": "ฉันดื่มน้ำ",
    "explain": "drink แปลว่า ดื่ม · ตัวอย่าง: \"I drink water.\" (ฉันดื่มน้ำ)"
  },
  {
    "id": "vr-107",
    "numId": 106,
    "th": "นอน",
    "en": "sleep",
    "emoji": "😴",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "I sleep at night.",
    "exTh": "ฉันนอนตอนกลางคืน",
    "explain": "sleep แปลว่า นอน · ตัวอย่าง: \"I sleep at night.\" (ฉันนอนตอนกลางคืน)"
  },
  {
    "id": "vr-108",
    "numId": 107,
    "th": "อ่าน",
    "en": "read",
    "emoji": "📕",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "I read a book.",
    "exTh": "ฉันอ่านหนังสือ",
    "explain": "read แปลว่า อ่าน · ตัวอย่าง: \"I read a book.\" (ฉันอ่านหนังสือ)"
  },
  {
    "id": "vr-109",
    "numId": 108,
    "th": "เขียน",
    "en": "write",
    "emoji": "✍️",
    "cat": "verbs",
    "g": 2,
    "difficulty": 2,
    "ex": "I write my name.",
    "exTh": "ฉันเขียนชื่อของฉัน",
    "explain": "write แปลว่า เขียน · ตัวอย่าง: \"I write my name.\" (ฉันเขียนชื่อของฉัน)"
  },
  {
    "id": "vr-110",
    "numId": 109,
    "th": "เดิน",
    "en": "walk",
    "emoji": "🚶",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "I walk to school.",
    "exTh": "ฉันเดินไปโรงเรียน",
    "explain": "walk แปลว่า เดิน · ตัวอย่าง: \"I walk to school.\" (ฉันเดินไปโรงเรียน)"
  },
  {
    "id": "vr-111",
    "numId": 110,
    "th": "กระโดด",
    "en": "jump",
    "emoji": "🤸",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "I can jump high.",
    "exTh": "ฉันกระโดดสูงได้",
    "explain": "jump แปลว่า กระโดด · ตัวอย่าง: \"I can jump high.\" (ฉันกระโดดสูงได้)"
  },
  {
    "id": "vr-112",
    "numId": 111,
    "th": "ร้องเพลง",
    "en": "sing",
    "emoji": "🎤",
    "cat": "verbs",
    "g": 2,
    "difficulty": 2,
    "ex": "I sing a song.",
    "exTh": "ฉันร้องเพลง",
    "explain": "sing แปลว่า ร้องเพลง · ตัวอย่าง: \"I sing a song.\" (ฉันร้องเพลง)"
  },
  {
    "id": "vr-113",
    "numId": 112,
    "th": "ว่ายน้ำ",
    "en": "swim",
    "emoji": "🏊",
    "cat": "verbs",
    "g": 2,
    "difficulty": 2,
    "ex": "I can swim.",
    "exTh": "ฉันว่ายน้ำได้",
    "explain": "swim แปลว่า ว่ายน้ำ · ตัวอย่าง: \"I can swim.\" (ฉันว่ายน้ำได้)"
  },
  {
    "id": "vr-114",
    "numId": 113,
    "th": "เล่น",
    "en": "play",
    "emoji": "⚽",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "I play football.",
    "exTh": "ฉันเล่นฟุตบอล",
    "explain": "play แปลว่า เล่น · ตัวอย่าง: \"I play football.\" (ฉันเล่นฟุตบอล)"
  },
  {
    "id": "vr-115",
    "numId": 114,
    "th": "เต้น",
    "en": "dance",
    "emoji": "💃",
    "cat": "verbs",
    "g": 2,
    "difficulty": 2,
    "ex": "I like to dance.",
    "exTh": "ฉันชอบเต้น",
    "explain": "dance แปลว่า เต้น · ตัวอย่าง: \"I like to dance.\" (ฉันชอบเต้น)"
  },
  {
    "id": "vr-116",
    "numId": 115,
    "th": "ฟัง",
    "en": "listen",
    "emoji": "👂",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "Listen to the teacher carefully.",
    "exTh": "ฟังครูอย่างตั้งใจ",
    "explain": "listen แปลว่า ฟัง · ตัวอย่าง: \"Listen to the teacher carefully.\" (ฟังครูอย่างตั้งใจ)"
  },
  {
    "id": "vr-117",
    "numId": 116,
    "th": "พูด",
    "en": "speak",
    "emoji": "🗣️",
    "cat": "verbs",
    "g": 2,
    "difficulty": 2,
    "ex": "We speak English in class.",
    "exTh": "พวกเราพูดภาษาอังกฤษในชั้นเรียน",
    "explain": "speak แปลว่า พูด · ตัวอย่าง: \"We speak English in class.\" (พวกเราพูดภาษาอังกฤษในชั้นเรียน)"
  },
  {
    "id": "vr-118",
    "numId": 117,
    "th": "มองดู",
    "en": "look",
    "emoji": "👀",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "Look at the board.",
    "exTh": "มองดูที่กระดาน",
    "explain": "look แปลว่า มองดู · ตัวอย่าง: \"Look at the board.\" (มองดูที่กระดาน)"
  },
  {
    "id": "vr-119",
    "numId": 118,
    "th": "นั่ง",
    "en": "sit",
    "emoji": "🪑",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "Please sit down.",
    "exTh": "กรุณานั่งลง",
    "explain": "sit แปลว่า นั่ง · ตัวอย่าง: \"Please sit down.\" (กรุณานั่งลง)"
  },
  {
    "id": "vr-120",
    "numId": 119,
    "th": "ยืน",
    "en": "stand",
    "emoji": "🧍",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "Stand up, please.",
    "exTh": "กรุณายืนขึ้น",
    "explain": "stand แปลว่า ยืน · ตัวอย่าง: \"Stand up, please.\" (กรุณายืนขึ้น)"
  },
  {
    "id": "vr-121",
    "numId": 120,
    "th": "เปิด",
    "en": "open",
    "emoji": "🚪",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "Open your book.",
    "exTh": "เปิดหนังสือของคุณ",
    "explain": "open แปลว่า เปิด · ตัวอย่าง: \"Open your book.\" (เปิดหนังสือของคุณ)"
  },
  {
    "id": "vr-122",
    "numId": 121,
    "th": "ปิด",
    "en": "close",
    "emoji": "🚪",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "Close the door softly.",
    "exTh": "ปิดประตูเบาๆ",
    "explain": "close แปลว่า ปิด · ตัวอย่าง: \"Close the door softly.\" (ปิดประตูเบาๆ)"
  },
  {
    "id": "vr-123",
    "numId": 122,
    "th": "ล้าง/ทำความสะอาด",
    "en": "wash",
    "emoji": "🧼",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "Wash your hands before eating.",
    "exTh": "ล้างมือก่อนรับประทานอาหาร",
    "explain": "wash แปลว่า ล้าง/ทำความสะอาด · ตัวอย่าง: \"Wash your hands before eating.\" (ล้างมือก่อนรับประทานอาหาร)"
  },
  {
    "id": "vr-124",
    "numId": 123,
    "th": "ทำอาหาร",
    "en": "cook",
    "emoji": "🍳",
    "cat": "verbs",
    "g": 2,
    "difficulty": 2,
    "ex": "My father can cook tasty soup.",
    "exTh": "พ่อของฉันทำซุปอร่อย",
    "explain": "cook แปลว่า ทำอาหาร · ตัวอย่าง: \"My father can cook tasty soup.\" (พ่อของฉันทำซุปอร่อย)"
  },
  {
    "id": "vr-125",
    "numId": 124,
    "th": "วาดรูป",
    "en": "draw",
    "emoji": "🎨",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "Draw a cute cat.",
    "exTh": "วาดรูปแมวน่ารัก",
    "explain": "draw แปลว่า วาดรูป · ตัวอย่าง: \"Draw a cute cat.\" (วาดรูปแมวน่ารัก)"
  },
  {
    "id": "vr-126",
    "numId": 125,
    "th": "บิน",
    "en": "fly",
    "emoji": "🕊️",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "Birds can fly high in the sky.",
    "exTh": "นกบินได้สูงบนท้องฟ้า",
    "explain": "fly แปลว่า บิน · ตัวอย่าง: \"Birds can fly high in the sky.\" (นกบินได้สูงบนท้องฟ้า)"
  },
  {
    "id": "vr-127",
    "numId": 126,
    "th": "ยิ้ม",
    "en": "smile",
    "emoji": "😊",
    "cat": "verbs",
    "g": 1,
    "difficulty": 1,
    "ex": "Always smile to your friends.",
    "exTh": "ยิ้มให้เพื่อนๆ เสมอ",
    "explain": "smile แปลว่า ยิ้ม · ตัวอย่าง: \"Always smile to your friends.\" (ยิ้มให้เพื่อนๆ เสมอ)"
  },
  {
    "id": "vr-128",
    "numId": 127,
    "th": "ดวงอาทิตย์",
    "en": "sun",
    "emoji": "☀️",
    "cat": "weather",
    "g": 1,
    "difficulty": 1,
    "ex": "The sun is hot.",
    "exTh": "ดวงอาทิตย์ร้อน",
    "explain": "sun แปลว่า ดวงอาทิตย์ · ตัวอย่าง: \"The sun is hot.\" (ดวงอาทิตย์ร้อน)"
  },
  {
    "id": "vr-129",
    "numId": 128,
    "th": "ฝน",
    "en": "rain",
    "emoji": "🌧️",
    "cat": "weather",
    "g": 1,
    "difficulty": 1,
    "ex": "I see the rain.",
    "exTh": "ฉันเห็นฝน",
    "explain": "rain แปลว่า ฝน · ตัวอย่าง: \"I see the rain.\" (ฉันเห็นฝน)"
  },
  {
    "id": "vr-130",
    "numId": 129,
    "th": "เมฆ",
    "en": "cloud",
    "emoji": "☁️",
    "cat": "weather",
    "g": 1,
    "difficulty": 1,
    "ex": "The cloud is white.",
    "exTh": "เมฆสีขาว",
    "explain": "cloud แปลว่า เมฆ · ตัวอย่าง: \"The cloud is white.\" (เมฆสีขาว)"
  },
  {
    "id": "vr-131",
    "numId": 130,
    "th": "ลม",
    "en": "wind",
    "emoji": "🌬️",
    "cat": "weather",
    "g": 2,
    "difficulty": 2,
    "ex": "The wind is cold.",
    "exTh": "ลมหนาว",
    "explain": "wind แปลว่า ลม · ตัวอย่าง: \"The wind is cold.\" (ลมหนาว)"
  },
  {
    "id": "vr-132",
    "numId": 131,
    "th": "หิมะ",
    "en": "snow",
    "emoji": "❄️",
    "cat": "weather",
    "g": 2,
    "difficulty": 2,
    "ex": "Snow is white and cold.",
    "exTh": "หิมะสีขาวและเย็น",
    "explain": "snow แปลว่า หิมะ · ตัวอย่าง: \"Snow is white and cold.\" (หิมะสีขาวและเย็น)"
  },
  {
    "id": "vr-133",
    "numId": 132,
    "th": "พายุ",
    "en": "storm",
    "emoji": "⛈️",
    "cat": "weather",
    "g": 2,
    "difficulty": 2,
    "ex": "The storm is loud.",
    "exTh": "พายุเสียงดัง",
    "explain": "storm แปลว่า พายุ · ตัวอย่าง: \"The storm is loud.\" (พายุเสียงดัง)"
  },
  {
    "id": "vr-134",
    "numId": 133,
    "th": "รุ้ง",
    "en": "rainbow",
    "emoji": "🌈",
    "cat": "weather",
    "g": 2,
    "difficulty": 2,
    "ex": "The rainbow is beautiful.",
    "exTh": "รุ้งสวยงาม",
    "explain": "rainbow แปลว่า รุ้ง · ตัวอย่าง: \"The rainbow is beautiful.\" (รุ้งสวยงาม)"
  },
  {
    "id": "vr-135",
    "numId": 134,
    "th": "ร้อน",
    "en": "hot",
    "emoji": "🥵",
    "cat": "weather",
    "g": 1,
    "difficulty": 1,
    "ex": "Today is hot.",
    "exTh": "วันนี้อากาศร้อน",
    "explain": "hot แปลว่า ร้อน · ตัวอย่าง: \"Today is hot.\" (วันนี้อากาศร้อน)"
  },
  {
    "id": "vr-136",
    "numId": 135,
    "th": "หนาว",
    "en": "cold",
    "emoji": "🥶",
    "cat": "weather",
    "g": 1,
    "difficulty": 1,
    "ex": "Today is cold.",
    "exTh": "วันนี้อากาศหนาว",
    "explain": "cold แปลว่า หนาว · ตัวอย่าง: \"Today is cold.\" (วันนี้อากาศหนาว)"
  },
  {
    "id": "vr-137",
    "numId": 136,
    "th": "แดดจ้า",
    "en": "sunny",
    "emoji": "☀️",
    "cat": "weather",
    "g": 1,
    "difficulty": 1,
    "ex": "It is a sunny morning.",
    "exTh": "เป็นเช้าที่แดดจ้า",
    "explain": "sunny แปลว่า แดดจ้า · ตัวอย่าง: \"It is a sunny morning.\" (เป็นเช้าที่แดดจ้า)"
  },
  {
    "id": "vr-138",
    "numId": 137,
    "th": "ฝนตก",
    "en": "rainy",
    "emoji": "🌧️",
    "cat": "weather",
    "g": 1,
    "difficulty": 1,
    "ex": "Take an umbrella on rainy days.",
    "exTh": "พกร่มในวันฝนตก",
    "explain": "rainy แปลว่า ฝนตก · ตัวอย่าง: \"Take an umbrella on rainy days.\" (พกร่มในวันฝนตก)"
  },
  {
    "id": "vr-139",
    "numId": 138,
    "th": "มีเมฆมาก",
    "en": "cloudy",
    "emoji": "⛅",
    "cat": "weather",
    "g": 2,
    "difficulty": 2,
    "ex": "The sky is cloudy today.",
    "exTh": "ท้องฟ้ามีเมฆมากวันนี้",
    "explain": "cloudy แปลว่า มีเมฆมาก · ตัวอย่าง: \"The sky is cloudy today.\" (ท้องฟ้ามีเมฆมากวันนี้)"
  },
  {
    "id": "vr-140",
    "numId": 139,
    "th": "ลมแรง",
    "en": "windy",
    "emoji": "🌬️",
    "cat": "weather",
    "g": 2,
    "difficulty": 2,
    "ex": "It is too windy to ride a bicycle.",
    "exTh": "ลมแรงเกินกว่าจะขี่จักรยาน",
    "explain": "windy แปลว่า ลมแรง · ตัวอย่าง: \"It is too windy to ride a bicycle.\" (ลมแรงเกินกว่าจะขี่จักรยาน)"
  },
  {
    "id": "vr-141",
    "numId": 140,
    "th": "อบอุ่น",
    "en": "warm",
    "emoji": "🌤️",
    "cat": "weather",
    "g": 1,
    "difficulty": 1,
    "ex": "Spring weather is warm and pleasant.",
    "exTh": "อากาศฤดูใบไม้ผลิอบอุ่นสบาย",
    "explain": "warm แปลว่า อบอุ่น · ตัวอย่าง: \"Spring weather is warm and pleasant.\" (อากาศฤดูใบไม้ผลิอบอุ่นสบาย)"
  },
  {
    "id": "vr-142",
    "numId": 141,
    "th": "เย็นสบาย",
    "en": "cool",
    "emoji": "🍃",
    "cat": "weather",
    "g": 2,
    "difficulty": 2,
    "ex": "In the evening the air is cool.",
    "exTh": "ตอนเย็นอากาศเย็นสบาย",
    "explain": "cool แปลว่า เย็นสบาย · ตัวอย่าง: \"In the evening the air is cool.\" (ตอนเย็นอากาศเย็นสบาย)"
  },
  {
    "id": "vr-143",
    "numId": 142,
    "th": "ครู",
    "en": "teacher",
    "emoji": "👩‍🏫",
    "cat": "jobs",
    "g": 1,
    "difficulty": 1,
    "ex": "My teacher is kind.",
    "exTh": "ครูของฉันใจดี",
    "explain": "teacher แปลว่า ครู · ตัวอย่าง: \"My teacher is kind.\" (ครูของฉันใจดี)"
  },
  {
    "id": "vr-144",
    "numId": 143,
    "th": "หมอ",
    "en": "doctor",
    "emoji": "👨‍⚕️",
    "cat": "jobs",
    "g": 2,
    "difficulty": 2,
    "ex": "The doctor helps people.",
    "exTh": "หมอช่วยเหลือผู้คน",
    "explain": "doctor แปลว่า หมอ · ตัวอย่าง: \"The doctor helps people.\" (หมอช่วยเหลือผู้คน)"
  },
  {
    "id": "vr-145",
    "numId": 144,
    "th": "พยาบาล",
    "en": "nurse",
    "emoji": "👩‍⚕️",
    "cat": "jobs",
    "g": 2,
    "difficulty": 2,
    "ex": "The nurse is nice.",
    "exTh": "พยาบาลใจดี",
    "explain": "nurse แปลว่า พยาบาล · ตัวอย่าง: \"The nurse is nice.\" (พยาบาลใจดี)"
  },
  {
    "id": "vr-146",
    "numId": 145,
    "th": "ตำรวจ",
    "en": "police",
    "emoji": "👮",
    "cat": "jobs",
    "g": 2,
    "difficulty": 2,
    "ex": "The police is brave.",
    "exTh": "ตำรวจกล้าหาญ",
    "explain": "police แปลว่า ตำรวจ · ตัวอย่าง: \"The police is brave.\" (ตำรวจกล้าหาญ)"
  },
  {
    "id": "vr-147",
    "numId": 146,
    "th": "ชาวนา",
    "en": "farmer",
    "emoji": "🧑‍🌾",
    "cat": "jobs",
    "g": 2,
    "difficulty": 2,
    "ex": "The farmer grows rice.",
    "exTh": "ชาวนาปลูกข้าว",
    "explain": "farmer แปลว่า ชาวนา · ตัวอย่าง: \"The farmer grows rice.\" (ชาวนาปลูกข้าว)"
  },
  {
    "id": "vr-148",
    "numId": 147,
    "th": "พ่อครัว",
    "en": "cook",
    "emoji": "👨‍🍳",
    "cat": "jobs",
    "g": 1,
    "difficulty": 1,
    "ex": "The cook makes food.",
    "exTh": "พ่อครัวทำอาหาร",
    "explain": "cook แปลว่า พ่อครัว · ตัวอย่าง: \"The cook makes food.\" (พ่อครัวทำอาหาร)"
  },
  {
    "id": "vr-149",
    "numId": 148,
    "th": "นักบิน",
    "en": "pilot",
    "emoji": "👨‍✈️",
    "cat": "jobs",
    "g": 2,
    "difficulty": 2,
    "ex": "The pilot flies a plane.",
    "exTh": "นักบินขับเครื่องบิน",
    "explain": "pilot แปลว่า นักบิน · ตัวอย่าง: \"The pilot flies a plane.\" (นักบินขับเครื่องบิน)"
  },
  {
    "id": "vr-150",
    "numId": 149,
    "th": "คนขับรถ",
    "en": "driver",
    "emoji": "🚕",
    "cat": "jobs",
    "g": 2,
    "difficulty": 2,
    "ex": "The driver drives a car.",
    "exTh": "คนขับขับรถ",
    "explain": "driver แปลว่า คนขับรถ · ตัวอย่าง: \"The driver drives a car.\" (คนขับขับรถ)"
  },
  {
    "id": "vr-151",
    "numId": 150,
    "th": "นักร้อง",
    "en": "singer",
    "emoji": "🧑‍🎤",
    "cat": "jobs",
    "g": 2,
    "difficulty": 2,
    "ex": "The singer can sing.",
    "exTh": "นักร้องร้องเพลงได้",
    "explain": "singer แปลว่า นักร้อง · ตัวอย่าง: \"The singer can sing.\" (นักร้องร้องเพลงได้)"
  },
  {
    "id": "vr-152",
    "numId": 151,
    "th": "นักดับเพลิง",
    "en": "firefighter",
    "emoji": "👨‍🚒",
    "cat": "jobs",
    "g": 2,
    "difficulty": 3,
    "ex": "The firefighter puts out fires safely.",
    "exTh": "นักดับเพลิงดับไฟอย่างปลอดภัย",
    "explain": "firefighter แปลว่า นักดับเพลิง · ตัวอย่าง: \"The firefighter puts out fires safely.\" (นักดับเพลิงดับไฟอย่างปลอดภัย)"
  },
  {
    "id": "vr-153",
    "numId": 152,
    "th": "ทันตแพทย์",
    "en": "dentist",
    "emoji": "🦷",
    "cat": "jobs",
    "g": 2,
    "difficulty": 2,
    "ex": "The dentist checks my teeth twice a year.",
    "exTh": "ทันตแพทย์ตรวจฟันฉันปีละสองครั้ง",
    "explain": "dentist แปลว่า ทันตแพทย์ · ตัวอย่าง: \"The dentist checks my teeth twice a year.\" (ทันตแพทย์ตรวจฟันฉันปีละสองครั้ง)"
  },
  {
    "id": "vr-154",
    "numId": 153,
    "th": "ทหาร",
    "en": "soldier",
    "emoji": "🪖",
    "cat": "jobs",
    "g": 2,
    "difficulty": 2,
    "ex": "The brave soldier protects our country.",
    "exTh": "ทหารผู้กล้าหาญปกป้องประเทศ",
    "explain": "soldier แปลว่า ทหาร · ตัวอย่าง: \"The brave soldier protects our country.\" (ทหารผู้กล้าหาญปกป้องประเทศ)"
  },
  {
    "id": "vr-155",
    "numId": 154,
    "th": "นักบินอวกาศ",
    "en": "astronaut",
    "emoji": "👨‍🚀",
    "cat": "jobs",
    "g": 2,
    "difficulty": 3,
    "ex": "The astronaut travels to the moon in a rocket.",
    "exTh": "นักบินอวกาศเดินทางไปดวงจันทร์ด้วยจรวด",
    "explain": "astronaut แปลว่า นักบินอวกาศ · ตัวอย่าง: \"The astronaut travels to the moon in a rocket.\" (นักบินอวกาศเดินทางไปดวงจันทร์ด้วยจรวด)"
  },
  {
    "id": "vr-156",
    "numId": 155,
    "th": "นักวิทยาศาสตร์",
    "en": "scientist",
    "emoji": "🔬",
    "cat": "jobs",
    "g": 2,
    "difficulty": 3,
    "ex": "The scientist does experiments in the lab.",
    "exTh": "นักวิทยาศาสตร์ทำการทดลองในห้องแล็บ",
    "explain": "scientist แปลว่า นักวิทยาศาสตร์ · ตัวอย่าง: \"The scientist does experiments in the lab.\" (นักวิทยาศาสตร์ทำการทดลองในห้องแล็บ)"
  },
  {
    "id": "vr-157",
    "numId": 156,
    "th": "ศิลปิน/จิตรกร",
    "en": "artist",
    "emoji": "🎨",
    "cat": "jobs",
    "g": 2,
    "difficulty": 2,
    "ex": "The artist paints wonderful pictures.",
    "exTh": "ศิลปินวาดภาพที่ยอดเยี่ยม",
    "explain": "artist แปลว่า ศิลปิน/จิตรกร · ตัวอย่าง: \"The artist paints wonderful pictures.\" (ศิลปินวาดภาพที่ยอดเยี่ยม)"
  },
  {
    "id": "vr-158",
    "numId": 157,
    "th": "รถยนต์",
    "en": "car",
    "emoji": "🚗",
    "cat": "transport",
    "g": 1,
    "difficulty": 1,
    "ex": "The car is red.",
    "exTh": "รถยนต์สีแดง",
    "explain": "car แปลว่า รถยนต์ · ตัวอย่าง: \"The car is red.\" (รถยนต์สีแดง)"
  },
  {
    "id": "vr-159",
    "numId": 158,
    "th": "รถบัส",
    "en": "bus",
    "emoji": "🚌",
    "cat": "transport",
    "g": 1,
    "difficulty": 1,
    "ex": "I go by bus.",
    "exTh": "ฉันไปโดยรถบัส",
    "explain": "bus แปลว่า รถบัส · ตัวอย่าง: \"I go by bus.\" (ฉันไปโดยรถบัส)"
  },
  {
    "id": "vr-160",
    "numId": 159,
    "th": "จักรยาน",
    "en": "bike",
    "emoji": "🚲",
    "cat": "transport",
    "g": 1,
    "difficulty": 1,
    "ex": "I ride a bike.",
    "exTh": "ฉันขี่จักรยาน",
    "explain": "bike แปลว่า จักรยาน · ตัวอย่าง: \"I ride a bike.\" (ฉันขี่จักรยาน)"
  },
  {
    "id": "vr-161",
    "numId": 160,
    "th": "รถไฟ",
    "en": "train",
    "emoji": "🚆",
    "cat": "transport",
    "g": 2,
    "difficulty": 2,
    "ex": "The train is fast.",
    "exTh": "รถไฟเร็ว",
    "explain": "train แปลว่า รถไฟ · ตัวอย่าง: \"The train is fast.\" (รถไฟเร็ว)"
  },
  {
    "id": "vr-162",
    "numId": 161,
    "th": "เรือ",
    "en": "boat",
    "emoji": "⛵",
    "cat": "transport",
    "g": 1,
    "difficulty": 1,
    "ex": "The boat is on the water.",
    "exTh": "เรืออยู่บนน้ำ",
    "explain": "boat แปลว่า เรือ · ตัวอย่าง: \"The boat is on the water.\" (เรืออยู่บนน้ำ)"
  },
  {
    "id": "vr-163",
    "numId": 162,
    "th": "เครื่องบิน",
    "en": "airplane",
    "emoji": "✈️",
    "cat": "transport",
    "g": 2,
    "difficulty": 3,
    "ex": "The airplane can fly.",
    "exTh": "เครื่องบินบินได้",
    "explain": "airplane แปลว่า เครื่องบิน · ตัวอย่าง: \"The airplane can fly.\" (เครื่องบินบินได้)"
  },
  {
    "id": "vr-164",
    "numId": 163,
    "th": "มอเตอร์ไซค์",
    "en": "motorcycle",
    "emoji": "🏍️",
    "cat": "transport",
    "g": 2,
    "difficulty": 3,
    "ex": "He rides a motorcycle.",
    "exTh": "เขาขี่มอเตอร์ไซค์",
    "explain": "motorcycle แปลว่า มอเตอร์ไซค์ · ตัวอย่าง: \"He rides a motorcycle.\" (เขาขี่มอเตอร์ไซค์)"
  },
  {
    "id": "vr-165",
    "numId": 164,
    "th": "รถบรรทุก",
    "en": "truck",
    "emoji": "🚚",
    "cat": "transport",
    "g": 2,
    "difficulty": 2,
    "ex": "The truck is big.",
    "exTh": "รถบรรทุกคันใหญ่",
    "explain": "truck แปลว่า รถบรรทุก · ตัวอย่าง: \"The truck is big.\" (รถบรรทุกคันใหญ่)"
  }
];

  var BADGE_DEF = {
    first_play: ['🎮', 'นักผจญภัย'],
    streak10: ['🔥', 'ถูกติด 10'],
    score200: ['🏆', '200 คะแนน'],
    perfect: ['💯', 'แม่นเต็มร้อย'],
    words50: ['📚', 'สะสม 50 คำ']
  };

  function safeR(rng) {
    var r = Number(rng());
    if (!isFinite(r) || r < 0) return 0;
    if (r >= 1) return 1 - 1e-9;
    return r;
  }

  function shuffleInPlace(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(safeR(rng) * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function filterPool(opts) {
    var o = opts || {};
    if (Array.isArray(o.customPool) && o.customPool.length) return o.customPool.slice();
    var list = WORDS.slice();
    if (o.cat) {
      list = list.filter(function (w) { return w.cat === o.cat; });
    } else if (Array.isArray(o.cats) && o.cats.length) {
      var allow = {};
      o.cats.forEach(function (c) { allow[c] = true; });
      list = list.filter(function (w) { return allow[w.cat]; });
    }
    if (o.grade && o.grade !== 'all') {
      var gNum = Number(o.grade);
      var byG = list.filter(function (w) { return w.g === gNum; });
      if (byG.length >= 4) list = byG;
    }
    return list.length ? list : WORDS.slice();
  }

  // Always consumes a FIXED number of rng() calls per question (3 distractor picks + 3 shuffle steps)
  // so narrow (maxChoices=2) and desktop (maxChoices=4) share the exact same seeded target & order.
  function buildQuestion(target, kind, maxChoices, rng) {
    var rFn = typeof rng === 'function' ? rng : Math.random;
    var same = WORDS.filter(function (w) { return w.cat === target.cat && w.id !== target.id && w.en !== target.en; });
    var other = WORDS.filter(function (w) { return w.cat !== target.cat && w.id !== target.id && w.en !== target.en; });
    var picked = [target];
    var usedIds = {};
    var usedEn = {};
    usedIds[target.id] = true;
    usedEn[target.en] = true;

    for (var slot = 0; slot < 3; slot++) {
      var src = same.length ? same : other;
      var idx = Math.floor(safeR(rFn) * src.length);
      var cand = src[idx];
      var guard = 0;
      while (cand && (usedIds[cand.id] || usedEn[cand.en]) && guard < src.length) {
        idx = (idx + 1) % src.length;
        cand = src[idx];
        guard++;
      }
      if (!cand || usedIds[cand.id] || usedEn[cand.en]) {
        cand = other.find(function (w) { return !usedIds[w.id] && !usedEn[w.en]; }) || null;
      }
      if (cand) {
        usedIds[cand.id] = true;
        usedEn[cand.en] = true;
        picked.push(cand);
        var si = same.indexOf(cand);
        if (si >= 0) same.splice(si, 1);
        var oi = other.indexOf(cand);
        if (oi >= 0) other.splice(oi, 1);
      }
    }

    shuffleInPlace(picked, rFn);
    var cap = Math.max(2, Math.min(4, Number(maxChoices) || 4));
    var finalOpts = picked.slice(0, cap);
    if (!finalOpts.some(function (o) { return o.id === target.id; })) {
      finalOpts[cap - 1] = target;
      var swapIdx = (target.numId || 0) % cap;
      var tmp = finalOpts[swapIdx];
      finalOpts[swapIdx] = finalOpts[cap - 1];
      finalOpts[cap - 1] = tmp;
    }
    return {
      id: target.id,
      difficulty: target.difficulty,
      explain: target.explain,
      target: target,
      kind: kind,
      options: finalOpts
    };
  }

  function generateQuestionSet(opts, rng) {
    var o = opts || {};
    var rFn = typeof rng === 'function' ? rng : Math.random;
    var pool = filterPool(o);
    var count = Math.max(1, Number(o.count) || Math.min(20, pool.length));
    var maxChoices = o.maxChoices || 4;
    var out = [];
    for (var i = 0; i < count; i++) {
      var word = pool[Math.floor(safeR(rFn) * pool.length)];
      var kr = safeR(rFn);
      var kind = kr < 0.45 ? 'th2en' : (kr < 0.78 ? 'en2th' : 'listen');
      out.push(buildQuestion(word, kind, maxChoices, rFn));
    }
    return out;
  }

  function dailyWord() {
    var d = new Date();
    var seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    var a = seed >>> 0;
    a = Math.imul(a ^ (a >>> 15), 1 | a);
    a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
    return WORDS[((a ^ (a >>> 14)) >>> 0) % WORDS.length];
  }

  global.GAME_DATA = {
    CATS: CATS,
    WORDS: WORDS,
    BADGE_DEF: BADGE_DEF,
    filterPool: filterPool,
    buildQuestion: buildQuestion,
    generateQuestionSet: generateQuestionSet,
    dailyWord: dailyWord
  };
})(window);
