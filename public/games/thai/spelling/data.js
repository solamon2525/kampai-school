/* data.js — Thai Spelling Forge (มือปราบคำผิด) 342 OBEC misspelled pairs across 10 categories (IIFE) */
(function (global) {
  'use strict';

  var CATS = [
  {
    "key": "r_cluster",
    "label": "กะ/ตะ/สะ/ปะ ไม่มี ร",
    "icon": "🔤"
  },
  {
    "key": "visanchanee",
    "label": "ประวิสรรชนีย์ (สระอะ)",
    "icon": "✨"
  },
  {
    "key": "silent_karan",
    "label": "ตัวการันต์ (ทัณฑฆาต)",
    "icon": "🔇"
  },
  {
    "key": "ro_han",
    "label": "ร หัน (รร)",
    "icon": "🔥"
  },
  {
    "key": "final_consonant",
    "label": "ตัวสะกดไม่ตรงมาตรา",
    "icon": "⚒️"
  },
  {
    "key": "vowel_mark",
    "label": "สระและพยัญชนะซ่อนรูป",
    "icon": "🧩"
  },
  {
    "key": "r_l_sound",
    "label": "ร.เรือ / ล.ลิง สับสน",
    "icon": "⚓"
  },
  {
    "key": "loanword",
    "label": "คำทับศัพท์สมัยใหม่",
    "icon": "🌐"
  },
  {
    "key": "food_nature",
    "label": "อาหาร พืช สัตว์ ธรรมชาติ",
    "icon": "🌿"
  },
  {
    "key": "advanced_boss",
    "label": "คำยากระดับบอส",
    "icon": "👑"
  }
];

  var WORDS = [
  {
    "id": "sp-001",
    "correct": "กะเพรา",
    "wrong": "กระเพรา",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "กะเพรา ไม่มี ร.เรือ ควบกล้ำที่ตัว ก"
  },
  {
    "id": "sp-002",
    "correct": "กะทิ",
    "wrong": "กระทิ",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "กะทิ ไม่มี ร.เรือ ควบกล้ำที่ตัว ก"
  },
  {
    "id": "sp-003",
    "correct": "ปะการัง",
    "wrong": "ประการัง",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ปะการัง ไม่มี ร.เรือ ควบกล้ำที่ตัว ป"
  },
  {
    "id": "sp-004",
    "correct": "กะทัดรัด",
    "wrong": "กระทัดรัด",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "กะทัดรัด ไม่มี ร.เรือ ที่คำว่า กะ"
  },
  {
    "id": "sp-005",
    "correct": "กะหล่ำ",
    "wrong": "กระหล่ำ",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "กะหล่ำปลี ไม่มี ร.เรือ ควบกล้ำ"
  },
  {
    "id": "sp-006",
    "correct": "กะทันหัน",
    "wrong": "กระทันหัน",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "กะทันหัน ไม่มี ร.เรือ ควบกล้ำ"
  },
  {
    "id": "sp-007",
    "correct": "กะละแม",
    "wrong": "กระละแม",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "กะละแม ขนมหวาน ไม่มี ร.เรือ"
  },
  {
    "id": "sp-008",
    "correct": "กะโหลก",
    "wrong": "กระโหลก",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "กะโหลกศีรษะ ไม่มี ร.เรือ"
  },
  {
    "id": "sp-009",
    "correct": "กะพริบ",
    "wrong": "กระพริบ",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "กะพริบตา กะ ไม่มี ร.เรือ (แต่ พริบ มี ร.เรือ)"
  },
  {
    "id": "sp-010",
    "correct": "กะละมัง",
    "wrong": "กระละมัง",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "กะละมัง ไม่มี ร.เรือ"
  },
  {
    "id": "sp-011",
    "correct": "กะปรี้กะเปร่า",
    "wrong": "กระปรี้กระเปร่า",
    "cat": "r_cluster",
    "difficulty": 3,
    "explain": "กะปรี้กะเปร่า คำว่า กะ ไม่มี ร.เรือ"
  },
  {
    "id": "sp-012",
    "correct": "ตะกร้า",
    "wrong": "ตระกร้า",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ตะกร้า ไม่มี ร.เรือ ที่ตัว ต"
  },
  {
    "id": "sp-013",
    "correct": "ตะไคร้",
    "wrong": "ตระไคร้",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ตะไคร้ คำว่า ตะ ไม่มี ร.เรือ"
  },
  {
    "id": "sp-014",
    "correct": "ตะหลิว",
    "wrong": "ตระหลิว",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ตะหลิว ไม่มี ร.เรือ"
  },
  {
    "id": "sp-015",
    "correct": "ตะขาบ",
    "wrong": "ตระขาบ",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ตะขาบ สัตว์มีพิษ ไม่มี ร.เรือ"
  },
  {
    "id": "sp-016",
    "correct": "ตะลึง",
    "wrong": "ตระลึง",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ตกตะลึง ไม่มี ร.เรือ"
  },
  {
    "id": "sp-017",
    "correct": "ตะเกียง",
    "wrong": "ตระเกียง",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ตะเกียงส่องสว่าง ไม่มี ร.เรือ"
  },
  {
    "id": "sp-018",
    "correct": "ตะขิดตะขวง",
    "wrong": "ตระขิดตระขวง",
    "cat": "r_cluster",
    "difficulty": 3,
    "explain": "ตะขิดตะขวงใจ ไม่มี ร.เรือ"
  },
  {
    "id": "sp-019",
    "correct": "ปะทะ",
    "wrong": "ประทะ",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ชนปะทะ ใช้ ปะ ไม่มี ร.เรือ"
  },
  {
    "id": "sp-020",
    "correct": "ชะลอ",
    "wrong": "ชระลอ",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ชะลอความเร็ว ไม่มี ร.เรือ"
  },
  {
    "id": "sp-021",
    "correct": "สะกิด",
    "wrong": "สระกิด",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "สะกิดเตือน ไม่มี ร.เรือ"
  },
  {
    "id": "sp-022",
    "correct": "สะใภ้",
    "wrong": "สระใภ้",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ลูกสะใภ้ ไม่มี ร.เรือ"
  },
  {
    "id": "sp-023",
    "correct": "สะอึก",
    "wrong": "สระอึก",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "สะอึกสะอื้น ไม่มี ร.เรือ"
  },
  {
    "id": "sp-024",
    "correct": "สะพาน",
    "wrong": "สระพาน",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ข้ามสะพาน ไม่มี ร.เรือ"
  },
  {
    "id": "sp-025",
    "correct": "สะดุด",
    "wrong": "สระดุด",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "สะดุดล้ม ไม่มี ร.เรือ"
  },
  {
    "id": "sp-026",
    "correct": "สะเดา",
    "wrong": "สระเดา",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ต้นสะเดา ผักรสขม ไม่มี ร.เรือ"
  },
  {
    "id": "sp-027",
    "correct": "สะดือ",
    "wrong": "สระดือ",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "สะดือ ไม่มี ร.เรือ"
  },
  {
    "id": "sp-028",
    "correct": "สะกด",
    "wrong": "สระกด",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "สะกดคำ ไม่มี ร.เรือ"
  },
  {
    "id": "sp-029",
    "correct": "ขะมักเขม้น",
    "wrong": "ขมักเขม้น",
    "cat": "visanchanee",
    "difficulty": 3,
    "explain": "ขะมักเขม้น ต้องมีสระอะที่ตัว ข"
  },
  {
    "id": "sp-030",
    "correct": "ทแยง",
    "wrong": "ทะแยง",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "เส้นทแยงมุม ไม่ประวิสรรชนีย์ (ไม่มีสระอะ)"
  },
  {
    "id": "sp-031",
    "correct": "ทยอย",
    "wrong": "ทะยอย",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "ทยอยเดิน ไม่ประวิสรรชนีย์ (ไม่มีสระอะ)"
  },
  {
    "id": "sp-032",
    "correct": "พะวง",
    "wrong": "พวง",
    "cat": "visanchanee",
    "difficulty": 1,
    "explain": "พะวงหน้าพะวงหลัง ต้องมีสระอะ"
  },
  {
    "id": "sp-033",
    "correct": "พะแนง",
    "wrong": "แพนง",
    "cat": "visanchanee",
    "difficulty": 1,
    "explain": "แกงพะแนง ใช้ พ.พาน สระอะ"
  },
  {
    "id": "sp-034",
    "correct": "พะยูน",
    "wrong": "พยูร",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "พะยูน สัตว์ทะเล ใช้ น.หนู สะกด"
  },
  {
    "id": "sp-035",
    "correct": "ระเห็จ",
    "wrong": "ระเหจ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ระเห็จไป ใช้ จ.จาน สะกด"
  },
  {
    "id": "sp-036",
    "correct": "ระหกระเหิน",
    "wrong": "ระหกระเหริน",
    "cat": "r_l_sound",
    "difficulty": 3,
    "explain": "ระหกระเหิน ไม่มี ร.เรือ ในพยางค์หลัง"
  },
  {
    "id": "sp-037",
    "correct": "ละเอียด",
    "wrong": "ละเอีด",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "ต้องมี ย.ยักษ์ ควบอยู่ในสระเอีย"
  },
  {
    "id": "sp-038",
    "correct": "คะเน",
    "wrong": "คเน",
    "cat": "visanchanee",
    "difficulty": 1,
    "explain": "กะคะเน ต้องมีสระอะที่ตัว ค"
  },
  {
    "id": "sp-039",
    "correct": "ละมุด",
    "wrong": "ลุดมุด",
    "cat": "visanchanee",
    "difficulty": 1,
    "explain": "ผลละมุด ใช้ ล.ลิง สระอะ"
  },
  {
    "id": "sp-040",
    "correct": "มังคุด",
    "wrong": "มังขุด",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "มังคุด ใช้ ค.ควาย สะกด"
  },
  {
    "id": "sp-041",
    "correct": "กาลเทศะ",
    "wrong": "กาละเทศะ",
    "cat": "visanchanee",
    "difficulty": 2,
    "explain": "กาลเทศะ เขียนติดกัน ไม่ต้องมีสระอะตรงกลาง"
  },
  {
    "id": "sp-042",
    "correct": "ภารกิจ",
    "wrong": "ภาระกิจ",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "ภารกิจ เขียนติดกันโดยไม่ประวิสรรชนีย์"
  },
  {
    "id": "sp-043",
    "correct": "อิสรภาพ",
    "wrong": "อิสระภาพ",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "อิสรภาพ ไม่ประวิสรรชนีย์ตรงกลาง"
  },
  {
    "id": "sp-044",
    "correct": "สุขภาพ",
    "wrong": "สุขะภาพ",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "สุขภาพ ไม่ประวิสรรชนีย์"
  },
  {
    "id": "sp-045",
    "correct": "ธุรการ",
    "wrong": "ธุระการ",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "งานธุรการ ไม่ประวิสรรชนีย์ตรงกลาง"
  },
  {
    "id": "sp-046",
    "correct": "วัฒนธรรม",
    "wrong": "วัฒนะธรรม",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "วัฒนธรรม เขียนติดกันไม่มีสระอะตรงกลาง"
  },
  {
    "id": "sp-047",
    "correct": "ประวัติศาสตร์",
    "wrong": "ประวัติศาสตร์ย์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "ประวัติศาสตร์ มี ตร์ การันต์"
  },
  {
    "id": "sp-048",
    "correct": "สมรรถภาพ",
    "wrong": "สมรรถนะภาพ",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "สมรรถภาพ ใช้ ถ.ถุง ไม่มี นะ ตรงกลาง"
  },
  {
    "id": "sp-049",
    "correct": "ศิลปวัฒนธรรม",
    "wrong": "ศิลปะวัฒนธรรม",
    "cat": "ro_han",
    "difficulty": 3,
    "explain": "ศิลปวัฒนธรรม เขียนสมาสติดกัน"
  },
  {
    "id": "sp-050",
    "correct": "เกษตรกรรม",
    "wrong": "เกษตระกรรม",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "เกษตรกรรม เขียนติดกัน"
  },
  {
    "id": "sp-051",
    "correct": "จิตสำนึก",
    "wrong": "จิตตะสำนึก",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "จิตสำนึก เขียนติดกัน"
  },
  {
    "id": "sp-052",
    "correct": "ธรรมเนียม",
    "wrong": "ธรรมะเนียม",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "ธรรมเนียมประเพณี ไม่มีสระอะ"
  },
  {
    "id": "sp-053",
    "correct": "พรรณนา",
    "wrong": "พันนา",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "พรรณนา ใช้ รร (ร หัน) และ ณ.เณร"
  },
  {
    "id": "sp-054",
    "correct": "คมนาคม",
    "wrong": "คมมะนาคม",
    "cat": "visanchanee",
    "difficulty": 1,
    "explain": "กระทรวงคมนาคม ไม่มีสระอะตรงกลาง"
  },
  {
    "id": "sp-055",
    "correct": "สาธารณประโยชน์",
    "wrong": "สาธารณะประโยชน์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "สาธารณประโยชน์ คำสมาสไม่มีสระอะ"
  },
  {
    "id": "sp-056",
    "correct": "ราชการ",
    "wrong": "ราชชการ",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "ข้าราชการ ไม่มี ช ซ้อนตรงกลาง"
  },
  {
    "id": "sp-057",
    "correct": "ชลประทาน",
    "wrong": "ชลละประทาน",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "กรมชลประทาน เขียนติดกัน"
  },
  {
    "id": "sp-058",
    "correct": "พยาบาล",
    "wrong": "พะยาบาล",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "นางพยาบาล ไม่ประวิสรรชนีย์ที่ตัว พ"
  },
  {
    "id": "sp-059",
    "correct": "พลศึกษา",
    "wrong": "พละศึกษา",
    "cat": "visanchanee",
    "difficulty": 2,
    "explain": "วิชาพลศึกษา เขียนสมาสไม่มีสระอะ"
  },
  {
    "id": "sp-060",
    "correct": "สุขอนามัย",
    "wrong": "สุขอานามัย",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "สุขอนามัย หมายถึงความสะอาดและสุขภาพ"
  },
  {
    "id": "sp-061",
    "correct": "อนุญาต",
    "wrong": "อนุญาติ",
    "cat": "vowel_mark",
    "difficulty": 1,
    "explain": "อนุญาต ไม่มีสระอิ (ถ้า ญาติพี่น้อง ถึงจะมีสระอิ)"
  },
  {
    "id": "sp-062",
    "correct": "สังเกต",
    "wrong": "สังเกตุ",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "สังเกต ไม่มีสระอุ (แต่ สาเหตุ มีสระอุ)"
  },
  {
    "id": "sp-063",
    "correct": "โอกาส",
    "wrong": "โอกาศ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "โอกาส ต้องใช้ ส.เสือ สะกด (อากาศ ถึงจะใช้ ศ.ศาลา)"
  },
  {
    "id": "sp-064",
    "correct": "ลายเซ็น",
    "wrong": "ลายเซ็นต์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ลายเซ็น มาจาก Sign เป็นคำกริยา จึงไม่มีตัวการันต์"
  },
  {
    "id": "sp-065",
    "correct": "จำนง",
    "wrong": "จำนงค์",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "ความจำนง ไม่มีตัวการันต์"
  },
  {
    "id": "sp-066",
    "correct": "รางวัล",
    "wrong": "รางวัลย์",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "รางวัล ไม่มี ย์ การันต์"
  },
  {
    "id": "sp-067",
    "correct": "เครื่องสำอาง",
    "wrong": "เครื่องสำอางค์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "เครื่องสำอาง ไม่มี ค์ การันต์"
  },
  {
    "id": "sp-068",
    "correct": "โควตา",
    "wrong": "โควต้า",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "คำทับศัพท์ ไม่ต้องใส่ไม้โท"
  },
  {
    "id": "sp-069",
    "correct": "สูจิบัตร",
    "wrong": "สูจิบัตรย์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "สูจิบัตร ไม่มีตัวการันต์"
  },
  {
    "id": "sp-070",
    "correct": "ทัศนคติ",
    "wrong": "ทรรศนคติ",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "ทัศนคติ ใช้ ศ.ศาลา สระอะกึ่งมาตรา"
  },
  {
    "id": "sp-071",
    "correct": "ประณีต",
    "wrong": "ปราณีต",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "ประณีตบรรจง ใช้ ปร สระอะ ไม่ใช่ ปรา"
  },
  {
    "id": "sp-072",
    "correct": "ไต้หวัน",
    "wrong": "ใต้หวัน",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "เกาะไต้หวัน ใช้ไม้มลาย (ไ)"
  },
  {
    "id": "sp-073",
    "correct": "ไต้ฝุ่น",
    "wrong": "ใต้ฝุ่น",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "พายุไต้ฝุ่น ใช้ไม้มลาย (ไ)"
  },
  {
    "id": "sp-074",
    "correct": "น้ำแข็งไส",
    "wrong": "น้ำแข็งใส",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "น้ำแข็งไส ใช้ไม้มลาย (มาจากการไสน้ำแข็ง)"
  },
  {
    "id": "sp-075",
    "correct": "ใฝ่รู้",
    "wrong": "ไฝ่รู้",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "ใฝ่รู้ใฝ่เรียน ใช้ไม้ม้วน (ใ)"
  },
  {
    "id": "sp-076",
    "correct": "หลงใหล",
    "wrong": "หลงไหล",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "หลงใหลได้ปลื้ม ใช้ไม้ม้วน (ใ)"
  },
  {
    "id": "sp-077",
    "correct": "คลั่งไคล้",
    "wrong": "คลั่งใคร้",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "คลั่งไคล้ หลงรัก ใช้ไม้มลาย (ไ)"
  },
  {
    "id": "sp-078",
    "correct": "ผู้ใหญ่",
    "wrong": "ผู้ไหย่",
    "cat": "vowel_mark",
    "difficulty": 2,
    "explain": "ผู้ใหญ่ ใช้ไม้ม้วน 20 ม้วนจำจงดี"
  },
  {
    "id": "sp-079",
    "correct": "สะบัดช่อ",
    "wrong": "สะบัดช่อร์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "สะบัดช่อ ไม่มีตัวการันต์"
  },
  {
    "id": "sp-080",
    "correct": "ลำไย",
    "wrong": "ลำใย",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "ผลไม้ลำไย ใช้ไม้มลาย (ไ)"
  },
  {
    "id": "sp-081",
    "correct": "บันได",
    "wrong": "บรรได",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "บันได ใช้ บัน ไม้หันอากาศ"
  },
  {
    "id": "sp-082",
    "correct": "บันทึก",
    "wrong": "บรรทึก",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "บันทึก ใช้ บัน ไม้หันอากาศ"
  },
  {
    "id": "sp-083",
    "correct": "บันเทิง",
    "wrong": "บรรเทิง",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "ความบันเทิง ใช้ บัน ไม้หันอากาศ"
  },
  {
    "id": "sp-084",
    "correct": "บันดาล",
    "wrong": "บรรดาล",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "ดลบันดาล ใช้ บัน ไม้หันอากาศ"
  },
  {
    "id": "sp-085",
    "correct": "บรรยาย",
    "wrong": "บันยาย",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "บรรยาย ใช้ บรร (ร หัน)"
  },
  {
    "id": "sp-086",
    "correct": "บรรยากาศ",
    "wrong": "บันยากาศ",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "บรรยากาศ ต้องใช้ บรร (ร หัน)"
  },
  {
    "id": "sp-087",
    "correct": "บรรลุ",
    "wrong": "บันลุ",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "บรรลุเป้าหมาย ใช้ บรร (ร หัน)"
  },
  {
    "id": "sp-088",
    "correct": "บรรทุก",
    "wrong": "บันทุก",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "รถบรรทุก ใช้ บรร (ร หัน)"
  },
  {
    "id": "sp-089",
    "correct": "บรรเทา",
    "wrong": "บันเทา",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "บรรเทาความเจ็บปวด ใช้ บรร (ร หัน)"
  },
  {
    "id": "sp-090",
    "correct": "บรรจง",
    "wrong": "บันจง",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "คัดลายมือบรรจง ใช้ บรร (ร หัน)"
  },
  {
    "id": "sp-091",
    "correct": "บรรจุ",
    "wrong": "บันจุ",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "บรรจุหีบห่อ ใช้ บรร (ร หัน)"
  },
  {
    "id": "sp-092",
    "correct": "บรรทัด",
    "wrong": "บันทัด",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "ขึ้นบรรทัดใหม่ ใช้ บรร (ร หัน)"
  },
  {
    "id": "sp-093",
    "correct": "กรรไกร",
    "wrong": "กันไกร",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "กรรไกร ใช้ รร (ร หัน)"
  },
  {
    "id": "sp-094",
    "correct": "กรรเชียง",
    "wrong": "กันเชียง",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "ว่ายน้ำท่ากรรเชียง ใช้ รร (ร หัน)"
  },
  {
    "id": "sp-095",
    "correct": "พรรษา",
    "wrong": "พันษา",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "เข้าพรรษา ใช้ รร (ร หัน)"
  },
  {
    "id": "sp-096",
    "correct": "วรรณกรรม",
    "wrong": "วันนะกรรม",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "วรรณกรรม ใช้ รร (ร หัน) และ ณ.เณร"
  },
  {
    "id": "sp-097",
    "correct": "สรรพคุณ",
    "wrong": "สับพะคุน",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "สรรพคุณทางยา ใช้ สรรพ"
  },
  {
    "id": "sp-098",
    "correct": "กฎหมาย",
    "wrong": "กฏหมาย",
    "cat": "vowel_mark",
    "difficulty": 1,
    "explain": "กฎหมาย ใช้ ฎ.ชฎา (มีหยักเดียวที่ฐาน)"
  },
  {
    "id": "sp-099",
    "correct": "กฎเกณฑ์",
    "wrong": "กฏเกณฑ์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "กฎเกณฑ์ ใช้ ฎ.ชฎา (หยักเดียว)"
  },
  {
    "id": "sp-100",
    "correct": "ปรากฏ",
    "wrong": "ปรากฎ",
    "cat": "vowel_mark",
    "difficulty": 1,
    "explain": "ปรากฏ ใช้ ฏ.ปฏัก (มีสองหยักที่ฐาน)"
  },
  {
    "id": "sp-101",
    "correct": "มงกุฎ",
    "wrong": "มงกุฏ",
    "cat": "vowel_mark",
    "difficulty": 1,
    "explain": "มงกุฎ ใช้ ฎ.ชฎา (หยักเดียว)"
  },
  {
    "id": "sp-102",
    "correct": "ราษฎร",
    "wrong": "ราษฏร",
    "cat": "vowel_mark",
    "difficulty": 1,
    "explain": "ราษฎร ใช้ ฎ.ชฎา (หยักเดียว)"
  },
  {
    "id": "sp-103",
    "correct": "กบฏ",
    "wrong": "กบฎ",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "คนทรยศเป็นกบฏ ใช้ ฏ.ปฏัก (สองหยัก)"
  },
  {
    "id": "sp-104",
    "correct": "ปฏิบัติ",
    "wrong": "ปฎิบัติ",
    "cat": "vowel_mark",
    "difficulty": 2,
    "explain": "ปฏิบัติ ใช้ ฏ.ปฏัก (มีสองหยักที่ฐาน)"
  },
  {
    "id": "sp-105",
    "correct": "ปฏิกิริยา",
    "wrong": "ปฎิกิริยา",
    "cat": "vowel_mark",
    "difficulty": 2,
    "explain": "ปฏิกิริยา ใช้ ฏ.ปฏัก (มีสองหยักที่ฐาน)"
  },
  {
    "id": "sp-106",
    "correct": "ปฏิทิน",
    "wrong": "ปฎิทิน",
    "cat": "vowel_mark",
    "difficulty": 1,
    "explain": "ปฏิทินดูวันเดือนปี ใช้ ฏ.ปฏัก (สองหยัก)"
  },
  {
    "id": "sp-107",
    "correct": "กิตติมศักดิ์",
    "wrong": "กิติมศักดิ์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "กิตติมศักดิ์ มี ต.เต่า ซ้อนสองตัว"
  },
  {
    "id": "sp-108",
    "correct": "อัศจรรย์",
    "wrong": "อัสจรรย์",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "มหัศจรรย์/อัศจรรย์ ใช้ ศ.ศาลา"
  },
  {
    "id": "sp-109",
    "correct": "รสชาติ",
    "wrong": "รสชาด",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "ใช้ ต.เต่า + สระอิ เพราะหมายถึง ชาติกำเนิด"
  },
  {
    "id": "sp-110",
    "correct": "อากาศ",
    "wrong": "อาภาษ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "อากาศบริสุทธิ์ ใช้ ศ.ศาลา สะกด"
  },
  {
    "id": "sp-111",
    "correct": "บริสุทธิ์",
    "wrong": "บริสุทธ์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "บริสุทธิ์ ต้องมี สระอิ ใต้ตัวการันต์ (ธิ์)"
  },
  {
    "id": "sp-112",
    "correct": "อนุรักษ์",
    "wrong": "อนุลักษ์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "อนุรักษ์ ใช้ ร.เรือ และ ษ์ การันต์"
  },
  {
    "id": "sp-113",
    "correct": "ปรารถนา",
    "wrong": "ปารถนา",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "ความปรารถนา ต้องมี ร.เรือ คั่นกลาง"
  },
  {
    "id": "sp-114",
    "correct": "อดีต",
    "wrong": "อดิต",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "วันวานในอดีต สระอี อยู่บน ด.เด็ก"
  },
  {
    "id": "sp-115",
    "correct": "ประพฤติ",
    "wrong": "ประพฤติ์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ความประพฤติ ไม่มีตัวการันต์"
  },
  {
    "id": "sp-116",
    "correct": "วิกฤต",
    "wrong": "วิกฤติ",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "วิกฤตการณ์ ใช้ วิกฤต ไม่มีสระอิ"
  },
  {
    "id": "sp-117",
    "correct": "ประสูติ",
    "wrong": "ประสูตร",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "วันคล้ายวันประสูติ ใช้ ติ ไม่มี ร"
  },
  {
    "id": "sp-118",
    "correct": "มารยาท",
    "wrong": "มารยาตร",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "มีมารยาทงดงาม ไม่มี ตร สะกด"
  },
  {
    "id": "sp-119",
    "correct": "รัฐบาล",
    "wrong": "ลัดบาล",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "รัฐบาล ใช้ ร.เรือ และ ฐ.ฐาน สะกด"
  },
  {
    "id": "sp-120",
    "correct": "ทิฐิ",
    "wrong": "ทิฏฐิ",
    "cat": "vowel_mark",
    "difficulty": 1,
    "explain": "ความทิฐิ (ดื้อรั้น) ใช้ ฐ.ฐาน"
  },
  {
    "id": "sp-121",
    "correct": "พินิจ",
    "wrong": "พินิศ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "พินิจพิเคราะห์ ใช้ จ.จาน สะกด"
  },
  {
    "id": "sp-122",
    "correct": "วิจิตร",
    "wrong": "วิจิต",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "วิจิตรงดงาม มี ร.เรือ ตามหลัง ต.เต่า"
  },
  {
    "id": "sp-123",
    "correct": "สรรเสริญ",
    "wrong": "สันเสริญ",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "สรรเสริญเยินยอ ใช้ รร (ร หัน)"
  },
  {
    "id": "sp-124",
    "correct": "พิสูจน์",
    "wrong": "พิสูตร์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "พิสูจน์ความจริง ใช้ น์ (น.หนู การันต์)"
  },
  {
    "id": "sp-125",
    "correct": "กิจวัตร",
    "wrong": "กิจวัตรย์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "กิจวัตรประจำวัน ไม่มี ย์ การันต์"
  },
  {
    "id": "sp-126",
    "correct": "ประสิทธิ์",
    "wrong": "ประสิทธ์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ประสิทธิ์ประสาทวิชา มีสระอิใต้การันต์"
  },
  {
    "id": "sp-127",
    "correct": "สถิต",
    "wrong": "สถิตย์",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "สถิตในใจ ไม่มีตัวการันต์"
  },
  {
    "id": "sp-128",
    "correct": "กษัตริย์",
    "wrong": "กษัตริย",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "พระมหากษัตริย์ มี ย์ การันต์"
  },
  {
    "id": "sp-129",
    "correct": "ศีรษะ",
    "wrong": "ศรีษะ",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "สระอี ต้องอยู่บนหัวตัว ศ.ศาลา ไม่ใช่ ร.เรือ"
  },
  {
    "id": "sp-130",
    "correct": "สาบสูญ",
    "wrong": "สาปสูญ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "สาบสูญ ใช้ บ.ใบไม้ สะกด (คำสาป ถึงใช้ ป.ปลา)"
  },
  {
    "id": "sp-131",
    "correct": "คำสาป",
    "wrong": "คำสาบ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "คำสาปแช่ง ใช้ ป.ปลา สะกด"
  },
  {
    "id": "sp-132",
    "correct": "อภิเษก",
    "wrong": "อภิเสก",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ราชาภิเษก ใช้ ษ.ฤๅษี สะกด"
  },
  {
    "id": "sp-133",
    "correct": "ทิพยเนตร",
    "wrong": "ทิพย์เนตร",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ทิพยเนตร ในคำสมาสไม่ใส่การันต์"
  },
  {
    "id": "sp-134",
    "correct": "วิเศษ",
    "wrong": "วิเสษ",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "อาหารจานวิเศษ ใช้ ศ.ศาลา"
  },
  {
    "id": "sp-135",
    "correct": "ปฏิเสธ",
    "wrong": "ปฎิเสธ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ปฏิเสธ ใช้ ฏ.ปฏัก และ ธ.ธง สะกด"
  },
  {
    "id": "sp-136",
    "correct": "ประดิษฐ์",
    "wrong": "ประดิษ",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ประดิษฐ์สิ่งของ มี ฐ์ การันต์"
  },
  {
    "id": "sp-137",
    "correct": "คำนวณ",
    "wrong": "คำนวน",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "คำนวณ ใช้ ณ.เณร สะกด"
  },
  {
    "id": "sp-138",
    "correct": "จำนวน",
    "wrong": "จำนวณ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "จำนวนนับ ใช้ น.หนู สะกด"
  },
  {
    "id": "sp-139",
    "correct": "บริเวณ",
    "wrong": "บริเวน",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "บริเวณรอบโรงเรียน ใช้ ณ.เณร สะกด"
  },
  {
    "id": "sp-140",
    "correct": "ประมาณ",
    "wrong": "ประมาน",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ประมาณการ ใช้ ณ.เณร สะกด"
  },
  {
    "id": "sp-141",
    "correct": "ทรมาน",
    "wrong": "ทรมาณ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "เจ็บปวดทรมาน ใช้ น.หนู สะกด"
  },
  {
    "id": "sp-142",
    "correct": "เกษียณ",
    "wrong": "เกษียน",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "เกษียณอายุราชการ ใช้ ณ.เณร สะกด"
  },
  {
    "id": "sp-143",
    "correct": "รำคาญ",
    "wrong": "รำคาณ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ส่งเสียงรำคาญ ใช้ ญ.หญิง สะกด"
  },
  {
    "id": "sp-144",
    "correct": "สำคัญ",
    "wrong": "สำคัณ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "บทเรียนสำคัญ ใช้ ญ.หญิง สะกด"
  },
  {
    "id": "sp-145",
    "correct": "กาญจนบุรี",
    "wrong": "กานจนบุรี",
    "cat": "final_consonant",
    "difficulty": 2,
    "explain": "จังหวัดกาญจนบุรี ใช้ ญ.หญิง สะกด"
  },
  {
    "id": "sp-146",
    "correct": "เชี่ยวชาญ",
    "wrong": "เชี่ยวชาน",
    "cat": "final_consonant",
    "difficulty": 2,
    "explain": "ผู้เชี่ยวชาญ ใช้ ญ.หญิง สะกด"
  },
  {
    "id": "sp-147",
    "correct": "สัญญาณ",
    "wrong": "สัญญาน",
    "cat": "vowel_mark",
    "difficulty": 1,
    "explain": "สัญญาณไฟจราจร ใช้ ญ.หญิง และ ณ.เณร"
  },
  {
    "id": "sp-148",
    "correct": "วิญญาณ",
    "wrong": "วิญญาน",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ดวงวิญญาณ ใช้ ณ.เณร สะกด"
  },
  {
    "id": "sp-149",
    "correct": "โบราณ",
    "wrong": "โบราร",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ของเก่าโบราณ ใช้ ณ.เณร สะกด"
  },
  {
    "id": "sp-150",
    "correct": "วาฬ",
    "wrong": "วาล",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ปลาวาฬ ใช้ ฬ.จุฬา สะกด"
  },
  {
    "id": "sp-151",
    "correct": "จราจร",
    "wrong": "จลาจล",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "ตำรวจจราจร ใช้ ร.เรือ (จลาจล คือความวุ่นวาย)"
  },
  {
    "id": "sp-152",
    "correct": "จลาจล",
    "wrong": "จราจล",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "เกิดเหตุจลาจล ใช้ ล.ลิง ทั้งสองตัว"
  },
  {
    "id": "sp-153",
    "correct": "อาวรณ์",
    "wrong": "อาวอน",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "ความอาลัยอาวรณ์ มี ณ์ การันต์"
  },
  {
    "id": "sp-154",
    "correct": "บัญชี",
    "wrong": "บันชี",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "สมุดบัญชีเงินฝาก ใช้ ญ.หญิง สะกด"
  },
  {
    "id": "sp-155",
    "correct": "อัญชัน",
    "wrong": "อันชัน",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ดอกอัญชันสีน้ำเงิน ใช้ ญ.หญิง สะกด"
  },
  {
    "id": "sp-156",
    "correct": "สัญจร",
    "wrong": "สันจร",
    "cat": "vowel_mark",
    "difficulty": 1,
    "explain": "การสัญจรไปมา ใช้ ญ.หญิง"
  },
  {
    "id": "sp-157",
    "correct": "เหรียญ",
    "wrong": "เหรียน",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "เหรียญรางวัล ใช้ ญ.หญิง สะกด"
  },
  {
    "id": "sp-158",
    "correct": "กตัญญู",
    "wrong": "กตันญู",
    "cat": "vowel_mark",
    "difficulty": 1,
    "explain": "ความกตัญญูกตเวที ใช้ ญ.หญิง"
  },
  {
    "id": "sp-159",
    "correct": "ผลาญ",
    "wrong": "ผลาน",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "เผาผลาญ ทำลาย ใช้ ญ.หญิง สะกด"
  },
  {
    "id": "sp-160",
    "correct": "กล้าหาญ",
    "wrong": "กล้าหาน",
    "cat": "final_consonant",
    "difficulty": 2,
    "explain": "ทหารกล้าหาญ ใช้ ญ.หญิง สะกด"
  },
  {
    "id": "sp-161",
    "correct": "ชาญฉลาด",
    "wrong": "ชานฉลาด",
    "cat": "final_consonant",
    "difficulty": 2,
    "explain": "เด็กที่ชาญฉลาด ใช้ ญ.หญิง สะกด"
  },
  {
    "id": "sp-162",
    "correct": "บุคลากร",
    "wrong": "บุคคลากร",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "บุคลากร ไม่มี ค.ควาย ซ้อนทับ"
  },
  {
    "id": "sp-163",
    "correct": "กรรมการ",
    "wrong": "กรรมาการ",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "คณะกรรมการ ไม่มีสระอาตรงกลาง"
  },
  {
    "id": "sp-164",
    "correct": "การเคหะ",
    "wrong": "กานเคหะ",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "การเคหะแห่งชาติ ใช้ ร.เรือ สะกด"
  },
  {
    "id": "sp-165",
    "correct": "กาลเวลา",
    "wrong": "กานเวลา",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "กาลเวลาหมุนเวียน ใช้ ล.ลิง สะกด"
  },
  {
    "id": "sp-166",
    "correct": "พิธีการ",
    "wrong": "พิธีการ์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "พิธีการสำคัญ ไม่มีตัวการันต์"
  },
  {
    "id": "sp-167",
    "correct": "ผูกพัน",
    "wrong": "ผูกพันธ์",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "ผูกพัน ไม่มีตัวการันต์ (สายสัมพันธ์ ถึงมี ธ์)"
  },
  {
    "id": "sp-168",
    "correct": "ความสัมพันธ์",
    "wrong": "ความสัมพัน",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "สัมพันธ์ ต้องมี ธ์ (ธ.ธง การันต์)"
  },
  {
    "id": "sp-169",
    "correct": "สังสรรค์",
    "wrong": "สังสรร",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "พบปะสังสรรค์ ต้องมี ค์ (ค.ควาย การันต์)"
  },
  {
    "id": "sp-170",
    "correct": "สร้างสรรค์",
    "wrong": "สร้างสรร",
    "cat": "ro_han",
    "difficulty": 3,
    "explain": "ความคิดสร้างสรรค์ ต้องมี ค์ การันต์"
  },
  {
    "id": "sp-171",
    "correct": "รังสรรค์",
    "wrong": "รังสรร",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "รังสรรค์สิ่งใหม่ ต้องมี ค์ การันต์"
  },
  {
    "id": "sp-172",
    "correct": "สวรรค์",
    "wrong": "สวรร",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "สรวงสวรรค์ ต้องมี ค์ การันต์"
  },
  {
    "id": "sp-173",
    "correct": "มหัศจรรย์",
    "wrong": "มหัศจรร",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "สิ่งมหัศจรรย์ ต้องมี ย์ การันต์"
  },
  {
    "id": "sp-174",
    "correct": "สัญลักษณ์",
    "wrong": "สัญลักษ์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "สัญลักษณ์จราจร ต้องมี ณ์ การันต์"
  },
  {
    "id": "sp-175",
    "correct": "ประสบการณ์",
    "wrong": "ประสพการณ์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "สั่งสมประสบการณ์ ใช้ บ.ใบไม้ ในคำว่า สบ"
  },
  {
    "id": "sp-176",
    "correct": "ภาพยนตร์",
    "wrong": "ภาพยนต์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ภาพยนตร์ ต้องมี ตร์ การันต์"
  },
  {
    "id": "sp-177",
    "correct": "เครื่องยนต์",
    "wrong": "เครื่องยล",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "เครื่องยนต์ ต้องมี ต์ การันต์"
  },
  {
    "id": "sp-178",
    "correct": "อารมณ์",
    "wrong": "อารมย์",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "อารมณ์ดี ต้องมี ณ์ (ณ.เณร การันต์)"
  },
  {
    "id": "sp-179",
    "correct": "สมบูรณ์",
    "wrong": "สมบรูณ์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "สมบูรณ์แบบ ต้องมี ณ์ การันต์ และสระอูใต้ บ"
  },
  {
    "id": "sp-180",
    "correct": "เหตุการณ์",
    "wrong": "เหตุการ",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "เกิดเหตุการณ์ ต้องมี ณ์ การันต์"
  },
  {
    "id": "sp-181",
    "correct": "ดวงจันทร์",
    "wrong": "ดวงจันทน์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ดวงจันทร์บนฟ้า (ดวงดาว) ใช้ ทร์ การันต์"
  },
  {
    "id": "sp-182",
    "correct": "ดอกไม้จันทน์",
    "wrong": "ดอกไม้จันทร์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "ดอกไม้จันทน์ (ไม้หอม) ใช้ ทน์ การันต์"
  },
  {
    "id": "sp-183",
    "correct": "วันศุกร์",
    "wrong": "วันศุกข์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "วันศุกร์ ใช้ กร์ การันต์"
  },
  {
    "id": "sp-184",
    "correct": "ความทุกข์",
    "wrong": "ความทุก",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "พ้นจากความทุกข์ ต้องมี ข์ การันต์"
  },
  {
    "id": "sp-185",
    "correct": "ทัศนศิลป์",
    "wrong": "ทัศนสิน",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "งานทัศนศิลป์ มี ป์ (ป.ปลา การันต์)"
  },
  {
    "id": "sp-186",
    "correct": "วรรณยุกต์",
    "wrong": "วรรณยุกติ์",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "วรรณยุกต์ไทย ไม่มีสระอิใต้การันต์"
  },
  {
    "id": "sp-187",
    "correct": "อนุสาวรีย์",
    "wrong": "อนุสาวลีย์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "อนุสาวรีย์ ใช้ ร.เรือ และ ย์ การันต์"
  },
  {
    "id": "sp-188",
    "correct": "ปาฏิหาริย์",
    "wrong": "ปาฎิหาริย์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "ปาฏิหาริย์ ใช้ ฏ.ปฏัก และมี ย์ การันต์"
  },
  {
    "id": "sp-189",
    "correct": "มัคคุเทศก์",
    "wrong": "มัคคุเทศ",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "มัคคุเทศก์นำเที่ยว ต้องมี ก์ การันต์"
  },
  {
    "id": "sp-190",
    "correct": "ประโยชน์",
    "wrong": "ประโยช",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ทำตัวให้เป็นประโยชน์ มี น์ การันต์"
  },
  {
    "id": "sp-191",
    "correct": "มนุษย์",
    "wrong": "มนุษ",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "เพื่อนมนุษย์ มี ย์ การันต์"
  },
  {
    "id": "sp-192",
    "correct": "พันธุ์ไม้",
    "wrong": "พันธุไม้",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "พืชพันธุ์ไม้ มี ธุ์ (สระอุใต้การันต์)"
  },
  {
    "id": "sp-193",
    "correct": "เจตนารมณ์",
    "wrong": "เจตจำนงค์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "เจตนารมณ์ มี ณ์ (ณ.เณร การันต์)"
  },
  {
    "id": "sp-194",
    "correct": "ประสงค์",
    "wrong": "ประสง",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "จุดประสงค์ มี ค์ การันต์"
  },
  {
    "id": "sp-195",
    "correct": "ทรัพย์สิน",
    "wrong": "ซับสิน",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ทรัพย์สินเงินทอง ใช้ ทร ควบกล้ำ"
  },
  {
    "id": "sp-196",
    "correct": "ทิวทัศน์",
    "wrong": "ทิวทัศ",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "ทิวทัศน์ธรรมชาติ มี น์ การันต์"
  },
  {
    "id": "sp-197",
    "correct": "สิทธิ์",
    "wrong": "สิทธิ",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "รักษาสิทธิ์ของตนเอง มี ธิ์ การันต์"
  },
  {
    "id": "sp-198",
    "correct": "ศักดิ์ศรี",
    "wrong": "ศักดิศรี",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ศักดิ์ศรีความเป็นมนุษย์ มี ดิ์ การันต์"
  },
  {
    "id": "sp-199",
    "correct": "สัตว์",
    "wrong": "สัต",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "สัตว์เลี้ยงแสนรัก มี ว์ การันต์"
  },
  {
    "id": "sp-200",
    "correct": "แพทย์",
    "wrong": "แพทย",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "คุณหมอแพทย์ มี ย์ การันต์"
  },
  {
    "id": "sp-201",
    "correct": "สัปดาห์",
    "wrong": "สัปดา",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "หนึ่งสัปดาห์มีเจ็ดวัน มี ห์ การันต์"
  },
  {
    "id": "sp-202",
    "correct": "สวดมนต์",
    "wrong": "สวดมนต",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ไหว้พระสวดมนต์ มี ต์ การันต์"
  },
  {
    "id": "sp-203",
    "correct": "ประดิษฐ์",
    "wrong": "ประดิส",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ประดิษฐ์หุ่นยนต์ มี ฐ์ การันต์"
  },
  {
    "id": "sp-204",
    "correct": "สัมภาษณ์",
    "wrong": "สัมพาด",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "สัมภาษณ์งาน มี ณ์ การันต์"
  },
  {
    "id": "sp-205",
    "correct": "ไอศกรีม",
    "wrong": "ไอศครีม",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "ไอศกรีม ใช้ ก.ไก่ ควบกล้ำ (Ice Cream)"
  },
  {
    "id": "sp-206",
    "correct": "คลินิก",
    "wrong": "คลีนิค",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "คลินิก ใช้สระอิ และสะกดด้วย ก.ไก่"
  },
  {
    "id": "sp-207",
    "correct": "อินเทอร์เน็ต",
    "wrong": "อินเตอร์เน็ต",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "อินเทอร์เน็ต ใช้ ท.ทหาร (Internet)"
  },
  {
    "id": "sp-208",
    "correct": "พลาสติก",
    "wrong": "พลาสติค",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "พลาสติก (Plastic) ใช้ ก.ไก่ สะกด"
  },
  {
    "id": "sp-209",
    "correct": "ออฟฟิศ",
    "wrong": "ออฟฟิต",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ออฟฟิศ (Office) ใช้ ศ.ศาลา สะกด"
  },
  {
    "id": "sp-210",
    "correct": "คลิก",
    "wrong": "คลิ๊ก",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "คลิก (Click) อักษรต่ำ ไม่ใช้ไม้ตรี"
  },
  {
    "id": "sp-211",
    "correct": "ลิงก์",
    "wrong": "ลิ้งค์",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "ลิงก์ (Link) ใช้ ก์ การันต์ และไม่มีไม้โท"
  },
  {
    "id": "sp-212",
    "correct": "เฟซบุ๊ก",
    "wrong": "เฟสบุ๊ค",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "เฟซบุ๊ก (Facebook) ทับศัพท์มาตรฐานใช้ ซ และ ก"
  },
  {
    "id": "sp-213",
    "correct": "โพสต์",
    "wrong": "โพส",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "โพสต์ข้อความ (Post) ต้องมี ต์ การันต์"
  },
  {
    "id": "sp-214",
    "correct": "โปรไฟล์",
    "wrong": "โปรไฟล์ท",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "โปรไฟล์ (Profile) ไม่ต้องมี ท์ หรือ ต์"
  },
  {
    "id": "sp-215",
    "correct": "เกม",
    "wrong": "เกมส์",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "เกมทั่วไป (Game) ไม่มี ส์ การันต์"
  },
  {
    "id": "sp-216",
    "correct": "แอปพลิเคชัน",
    "wrong": "แอพพลิเคชั่น",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "แอปพลิเคชัน ใช้ ป.ปลา และ ช.ช้าง สะกด"
  },
  {
    "id": "sp-217",
    "correct": "เว็บไซต์",
    "wrong": "เวปไซด์",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "เว็บไซต์ (Website) ใช้ บ สะกด และ ต์ การันต์"
  },
  {
    "id": "sp-218",
    "correct": "อีเมล",
    "wrong": "อีเมล์",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "อีเมล (Email) มาตรฐานไม่มี ล์ การันต์"
  },
  {
    "id": "sp-219",
    "correct": "เมาส์",
    "wrong": "เม้าส์",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "เมาส์คอมพิวเตอร์ (Mouse) ไม่ต้องใส่ไม้ตรี"
  },
  {
    "id": "sp-220",
    "correct": "เค้ก",
    "wrong": "เค๊ก",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "ขนมเค้ก เป็นอักษรต่ำ ใช้ไม้โท"
  },
  {
    "id": "sp-221",
    "correct": "คุกกี้",
    "wrong": "คุ้กกี้",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "ขนมคุกกี้ ไม่ต้องใส่ไม้โทที่ตัว ค"
  },
  {
    "id": "sp-222",
    "correct": "โน้ต",
    "wrong": "โน๊ต",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "สมุดโน้ต เสียงยาวอักษรต่ำ ใช้ไม้โท"
  },
  {
    "id": "sp-223",
    "correct": "เชิ้ต",
    "wrong": "เชิ๊ต",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "เสื้อเชิ้ต อักษรต่ำ ใช้ไม้โท"
  },
  {
    "id": "sp-224",
    "correct": "กราฟิก",
    "wrong": "กราฟฟิค",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "งานกราฟิก ใช้ ฟ.ฟัน ตัวเดียว และ ก สะกด"
  },
  {
    "id": "sp-225",
    "correct": "คอนเสิร์ต",
    "wrong": "คอนเสิรต์",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "ชมคอนเสิร์ต ร อยู่หน้า ต์ การันต์"
  },
  {
    "id": "sp-226",
    "correct": "แท็กซี่",
    "wrong": "แท๊กซี่",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "รถแท็กซี่ ใช้ไม้โท"
  },
  {
    "id": "sp-227",
    "correct": "ช็อกโกแลต",
    "wrong": "ช็อคโกแลต",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "ช็อกโกแลต ใช้ ก.ไก่ สะกด"
  },
  {
    "id": "sp-228",
    "correct": "สตรอว์เบอร์รี",
    "wrong": "สตอเบอรี่",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "สตรอว์เบอร์รี มี ว การันต์ และ ร ควบกล้ำ"
  },
  {
    "id": "sp-229",
    "correct": "ซอส",
    "wrong": "ซ็อส",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "ซอสมะเขือเทศ ไม่ต้องใส่ไม้ไต่คู้"
  },
  {
    "id": "sp-230",
    "correct": "ฟลุต",
    "wrong": "ฟลุ๊ต",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "เครื่องดนตรีฟลุต ไม่ต้องใส่ไม้ตรี"
  },
  {
    "id": "sp-231",
    "correct": "ฟิล์ม",
    "wrong": "ฟิมล์",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "ฟิล์มถ่ายรูป ล อยู่หน้า ม์ การันต์"
  },
  {
    "id": "sp-232",
    "correct": "ลิปสติก",
    "wrong": "ลิปสติค",
    "cat": "final_consonant",
    "difficulty": 2,
    "explain": "ลิปสติก ใช้ ก.ไก่ สะกด"
  },
  {
    "id": "sp-233",
    "correct": "กอล์ฟ",
    "wrong": "ก๊อล์ฟ",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "ตีกอล์ฟ ใช้ ล์ การันต์ ไม่ใส่ไม้ตรี"
  },
  {
    "id": "sp-234",
    "correct": "ปาล์ม",
    "wrong": "ปาร์ม",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "ต้นปาล์มน้ำมัน ใช้ ล์ การันต์"
  },
  {
    "id": "sp-235",
    "correct": "การ์ตูน",
    "wrong": "กาตูน",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "หนังสือการ์ตูน มี ร์ การันต์"
  },
  {
    "id": "sp-236",
    "correct": "การ์ด",
    "wrong": "กาด",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "การ์ดอวยพร มี ด สะกด และ ร์ การันต์"
  },
  {
    "id": "sp-237",
    "correct": "ชอล์ก",
    "wrong": "ชอร์ก",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "ชอล์กเขียนกระดาน ใช้ ล์ การันต์"
  },
  {
    "id": "sp-238",
    "correct": "เสิร์ฟ",
    "wrong": "เสริฟ",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "เสิร์ฟอาหาร ร อยู่หน้า ฟ์ การันต์"
  },
  {
    "id": "sp-239",
    "correct": "เช็คบิล",
    "wrong": "เช็คบิน",
    "cat": "final_consonant",
    "difficulty": 2,
    "explain": "เช็กบิลค่าอาหาร ใช้ ก สะกด (เช็ก)"
  },
  {
    "id": "sp-240",
    "correct": "สติกเกอร์",
    "wrong": "สติ๊กเกอร์",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "แผ่นสติกเกอร์ ไม่ต้องใส่ไม้ตรี"
  },
  {
    "id": "sp-241",
    "correct": "แฮมเบอร์เกอร์",
    "wrong": "แฮมเบอเก้อ",
    "cat": "loanword",
    "difficulty": 3,
    "explain": "แฮมเบอร์เกอร์ มี ร์ การันต์"
  },
  {
    "id": "sp-242",
    "correct": "คัตเตอร์",
    "wrong": "คัทเตอร์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "มีดคัตเตอร์ ใช้ ต.เต่า"
  },
  {
    "id": "sp-243",
    "correct": "ก๋วยเตี๋ยว",
    "wrong": "ก๊วยเตี๋ยว",
    "cat": "food_nature",
    "difficulty": 3,
    "explain": "ก๋วยเตี๋ยว ใช้ไม้จัตวา (ก๋)"
  },
  {
    "id": "sp-244",
    "correct": "หมูหย็อง",
    "wrong": "หมูหยอง",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "หมูหย็อง ต้องมีไม้ไต่คู้ให้ออกเสียงสั้น"
  },
  {
    "id": "sp-245",
    "correct": "มัสมั่น",
    "wrong": "มัสหมั่น",
    "cat": "final_consonant",
    "difficulty": 2,
    "explain": "แกงมัสมั่น ใช้ ม.ม้า สะกด ไม่ใช่ ห นำ"
  },
  {
    "id": "sp-246",
    "correct": "ข้าวเหนียวมูน",
    "wrong": "ข้าวเหนียวมูล",
    "cat": "final_consonant",
    "difficulty": 3,
    "explain": "มูนข้าวเหนียว ใช้ น.หนู สะกด"
  },
  {
    "id": "sp-247",
    "correct": "ผัดไทย",
    "wrong": "ผัดไท",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ผัดไทย อาหารประจำชาติ ใช้ ย สะกด"
  },
  {
    "id": "sp-248",
    "correct": "แกงจืด",
    "wrong": "แกงจึด",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "แกงจืดเต้าหู้หมูสับ ใช้ สระอือ"
  },
  {
    "id": "sp-249",
    "correct": "กะปิ",
    "wrong": "กระปิ",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "น้ำพริกกะปิ คำว่า กะ ไม่มี ร.เรือ"
  },
  {
    "id": "sp-250",
    "correct": "ต้มยำกุ้ง",
    "wrong": "ต้มยำกุ้งส์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ต้มยำกุ้ง ไม่มีตัวการันต์"
  },
  {
    "id": "sp-251",
    "correct": "ปาท่องโก๋",
    "wrong": "ปาท่องโก้",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "ปาท่องโก๋ ใช้ไม้จัตวาที่ โก๋"
  },
  {
    "id": "sp-252",
    "correct": "ซาลาเปา",
    "wrong": "ซาลาเป๋า",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "ซาลาเปาไส้หมูแดง ใช้ เปา สามัญ"
  },
  {
    "id": "sp-253",
    "correct": "บะหมี่",
    "wrong": "หมี่",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "บะหมี่เกี๊ยวหมูแดง มี บะ นำหน้า"
  },
  {
    "id": "sp-254",
    "correct": "โจ๊ก",
    "wrong": "โจ้ก",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "โจ๊กหมูใส่ไข่ ใช้ไม้ตรี"
  },
  {
    "id": "sp-255",
    "correct": "แคบหมู",
    "wrong": "แค๊บหมู",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "แคบหมูทอดกรอบ ไม่ใส่ไม้ตรี"
  },
  {
    "id": "sp-256",
    "correct": "ปลาร้า",
    "wrong": "ปลาร่า",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "ส้มตำปลาร้า ใช้ไม้โท (ร้า)"
  },
  {
    "id": "sp-257",
    "correct": "ขนมจีน",
    "wrong": "ขนมจึน",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "ขนมจีนน้ำยาปลา ใช้ สระอี"
  },
  {
    "id": "sp-258",
    "correct": "ห่อหมก",
    "wrong": "ห่อหม๊ก",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "ห่อหมกปลาช่อน ไม่มีไม้ตรี"
  },
  {
    "id": "sp-259",
    "correct": "ตะโก้",
    "wrong": "ตระโก้",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ขนมตะโก้เผือก ไม่มี ร.เรือ"
  },
  {
    "id": "sp-260",
    "correct": "บัวลอย",
    "wrong": "บัวลอยด์",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "ขนมบัวลอยไข่หวาน ไม่มีตัวการันต์"
  },
  {
    "id": "sp-261",
    "correct": "ฝอยทอง",
    "wrong": "ฝอยทองก์",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "ขนมฝอยทอง ไม่มีตัวการันต์"
  },
  {
    "id": "sp-262",
    "correct": "ทองหยิบ",
    "wrong": "ทองหยิบท์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ขนมทองหยิบ ไม่มีตัวการันต์"
  },
  {
    "id": "sp-263",
    "correct": "ข้าวเกรียบ",
    "wrong": "ข้าวเกียบ",
    "cat": "food_nature",
    "difficulty": 3,
    "explain": "ข้าวเกรียบกุ้ง มี ร ควบกล้ำ"
  },
  {
    "id": "sp-264",
    "correct": "ชาไทย",
    "wrong": "ชาไท",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ชาไทยเย็น ใช้ ย สะกด"
  },
  {
    "id": "sp-265",
    "correct": "โอเลี้ยง",
    "wrong": "โอ้เลี้ยง",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "โอเลี้ยงเย็นชื่นใจ ไม่ใส่ไม้โท"
  },
  {
    "id": "sp-266",
    "correct": "ลอดช่อง",
    "wrong": "รอดช่อง",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "ลอดช่องน้ำกะทิ ใช้ ล.ลิง"
  },
  {
    "id": "sp-267",
    "correct": "ทับทิมกรอบ",
    "wrong": "ทับทิมกอบ",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "ทับทิมกรอบ มี ร ควบกล้ำ"
  },
  {
    "id": "sp-268",
    "correct": "ข้าวซอย",
    "wrong": "เข้าซอย",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "ข้าวซอยไก่ภาคเหนือ ใช้ ข้าว"
  },
  {
    "id": "sp-269",
    "correct": "ไก่ย่าง",
    "wrong": "ไก่ย่างก์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ไก่ย่างส้มตำ ไม่มีตัวการันต์"
  },
  {
    "id": "sp-270",
    "correct": "แหนม",
    "wrong": "แนม",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "แหนมหมูเปรี้ยวอร่อย มี ห นำ"
  },
  {
    "id": "sp-271",
    "correct": "เฉาก๊วย",
    "wrong": "เฉากวย",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "เฉาก๊วยโบราณ ใช้ไม้ตรี"
  },
  {
    "id": "sp-272",
    "correct": "ลูกชุบ",
    "wrong": "ลูกชุป",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "ขนมลูกชุบ ใช้ บ.ใบไม้ สะกด"
  },
  {
    "id": "sp-273",
    "correct": "โคตร",
    "wrong": "โครต",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "โคตร (วงศ์ตระกูล) ร.เรือ อยู่หลัง ต.เต่า"
  },
  {
    "id": "sp-274",
    "correct": "เลือดกำเดา",
    "wrong": "เลือดกำเดาว์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "เลือดกำเดา ไม่มี ว์ การันต์"
  },
  {
    "id": "sp-275",
    "correct": "อธิษฐาน",
    "wrong": "อธิฐาน",
    "cat": "vowel_mark",
    "difficulty": 2,
    "explain": "ตั้งจิตอธิษฐาน มี ษ.ฤๅษี"
  },
  {
    "id": "sp-276",
    "correct": "มะม่วง",
    "wrong": "มะม้วง",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "ผลมะม่วงสุก ใช้ไม้เอก"
  },
  {
    "id": "sp-277",
    "correct": "ขมีขมัน",
    "wrong": "ขมี่ขมัน",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "ทำงานอย่างขมีขมัน ไม่มีไม้เอก"
  },
  {
    "id": "sp-278",
    "correct": "ถมึงทึง",
    "wrong": "ทมึงทึง",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "หน้าตาถมึงทึง ใช้ ถ.ถุง"
  },
  {
    "id": "sp-279",
    "correct": "ชะนี",
    "wrong": "ชระนี",
    "cat": "r_cluster",
    "difficulty": 1,
    "explain": "ชะนีร้องโหยหวน ไม่มี ร.เรือ"
  },
  {
    "id": "sp-280",
    "correct": "กระดาน",
    "wrong": "กะดาน",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "กระดานดำ มี ร.เรือ ควบกล้ำ"
  },
  {
    "id": "sp-281",
    "correct": "กระดาษ",
    "wrong": "กะดาษ",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "แผ่นกระดาษวาดรูป มี ร.เรือ ควบกล้ำ"
  },
  {
    "id": "sp-282",
    "correct": "กระจก",
    "wrong": "กะจก",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "กระจกเงาส่องหน้า มี ร.เรือ ควบกล้ำ"
  },
  {
    "id": "sp-283",
    "correct": "กระต่าย",
    "wrong": "กะต่าย",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "กระต่ายสีขาว มี ร.เรือ ควบกล้ำ"
  },
  {
    "id": "sp-284",
    "correct": "กระเป๋า",
    "wrong": "กะเป๋า",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "กระเป๋านักเรียน มี ร.เรือ ควบกล้ำ"
  },
  {
    "id": "sp-285",
    "correct": "กระดุม",
    "wrong": "กะดุม",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "ติดกระดุมเสื้อ มี ร.เรือ ควบกล้ำ"
  },
  {
    "id": "sp-286",
    "correct": "กระรอก",
    "wrong": "กะรอก",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "กระรอกน้อยบนต้นไม้ มี ร.เรือ ควบกล้ำ"
  },
  {
    "id": "sp-287",
    "correct": "กระแต",
    "wrong": "กะแต",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "กระแตวิ่งเร็ว มี ร.เรือ ควบกล้ำ"
  },
  {
    "id": "sp-288",
    "correct": "กระสุน",
    "wrong": "กะสุน",
    "cat": "r_l_sound",
    "difficulty": 1,
    "explain": "ลูกกระสุน มี ร.เรือ ควบกล้ำ"
  },
  {
    "id": "sp-289",
    "correct": "กุมภาพันธ์",
    "wrong": "กุมภาพัน",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "เดือนกุมภาพันธ์ มี ธ์ การันต์"
  },
  {
    "id": "sp-290",
    "correct": "พฤศจิกายน",
    "wrong": "พฤษจิกายน",
    "cat": "vowel_mark",
    "difficulty": 2,
    "explain": "เดือนพฤศจิกายน ใช้ ศ.ศาลา"
  },
  {
    "id": "sp-291",
    "correct": "พฤษภาคม",
    "wrong": "พฤศภาคม",
    "cat": "vowel_mark",
    "difficulty": 2,
    "explain": "เดือนพฤษภาคม ใช้ ษ.ฤๅษี"
  },
  {
    "id": "sp-292",
    "correct": "ภาพลักษณ์",
    "wrong": "ภาพลักษ์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ภาพลักษณ์องค์กร มี ณ์ การันต์"
  },
  {
    "id": "sp-293",
    "correct": "ทัศนียภาพ",
    "wrong": "ทัศนียภาพย์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ทัศนียภาพสวยงาม ไม่มีตัวการันต์"
  },
  {
    "id": "sp-294",
    "correct": "เอกสารสิทธิ์",
    "wrong": "เอกสารสิทธิ",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "เอกสารสิทธิ์ที่ดิน มี ธิ์ การันต์"
  },
  {
    "id": "sp-295",
    "correct": "อเนกประสงค์",
    "wrong": "เอนกประสงค์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "ห้องอเนกประสงค์ สระเอ อยู่หน้า อ"
  },
  {
    "id": "sp-296",
    "correct": "สังเวช",
    "wrong": "สังเวชน์",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "สลดสังเวชใจ ไม่มีตัวการันต์"
  },
  {
    "id": "sp-297",
    "correct": "ทะเลสาบ",
    "wrong": "ทะเลสาป",
    "cat": "final_consonant",
    "difficulty": 2,
    "explain": "ทะเลสาบสงขลา ใช้ บ.ใบไม้ สะกด"
  },
  {
    "id": "sp-298",
    "correct": "รังเกียจ",
    "wrong": "รังเกียรติ",
    "cat": "final_consonant",
    "difficulty": 2,
    "explain": "รังเกียจ ใช้ จ.จาน สะกด (เกียรติยศ ใช้ ติ)"
  },
  {
    "id": "sp-299",
    "correct": "เกียรติยศ",
    "wrong": "เกียรติยศน์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "รักษาเกียรติยศ ไม่มีตัวการันต์"
  },
  {
    "id": "sp-300",
    "correct": "ปราศจาก",
    "wrong": "ปราศจากข์",
    "cat": "vowel_mark",
    "difficulty": 2,
    "explain": "ปราศจากโรคภัย ใช้ ศ.ศาลา"
  },
  {
    "id": "sp-301",
    "correct": "อาเจียน",
    "wrong": "อาเจียร",
    "cat": "final_consonant",
    "difficulty": 2,
    "explain": "คลื่นไส้อาเจียน ใช้ น.หนู สะกด"
  },
  {
    "id": "sp-302",
    "correct": "กองกูณฑ์",
    "wrong": "กองกูน",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "กองกูณฑ์ (กองไฟ) มี ฑ์ การันต์"
  },
  {
    "id": "sp-303",
    "correct": "มัจฉา",
    "wrong": "มัจฉาชาติ",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "มัจฉาว่ายในน้ำ ใช้ จ สะกด"
  },
  {
    "id": "sp-304",
    "correct": "รโหฐาน",
    "wrong": "ระโหฐาน",
    "cat": "visanchanee",
    "difficulty": 1,
    "explain": "ห้องรโหฐาน ไม่มีสระอะ"
  },
  {
    "id": "sp-305",
    "correct": "ไสยศาสตร์",
    "wrong": "ไสยสาสตร์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "วิชาไสยศาสตร์ ใช้ ศ.ศาลา"
  },
  {
    "id": "sp-306",
    "correct": "นฤมิต",
    "wrong": "นฤมิตร",
    "cat": "final_consonant",
    "difficulty": 1,
    "explain": "เนรมิต/นฤมิต ใช้ ต.เต่า สะกด"
  },
  {
    "id": "sp-307",
    "correct": "อุดมการณ์",
    "wrong": "อุดมการ",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ยึดมั่นอุดมการณ์ มี ณ์ การันต์"
  },
  {
    "id": "sp-308",
    "correct": "มิตรภาพ",
    "wrong": "มิตภาพ",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "มิตรภาพระหว่างเพื่อน มี ร.เรือ ควบ"
  },
  {
    "id": "sp-309",
    "correct": "มรดก",
    "wrong": "มรดรก",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "มรดกทางวัฒนธรรม ใช้ ด สะกด"
  },
  {
    "id": "sp-310",
    "correct": "บังสุกุล",
    "wrong": "บังสุกุลย์",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ผ้าบังสุกุล ไม่มีตัวการันต์"
  },
  {
    "id": "sp-311",
    "correct": "อภิปราย",
    "wrong": "อภิปลาย",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "การอภิปรายในสภา ใช้ ปร ควบกล้ำ"
  },
  {
    "id": "sp-312",
    "correct": "สัมฤทธิ์",
    "wrong": "สัมฤทธิ",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "สัมฤทธิผลสำเร็จ มี ธิ์ การันต์"
  },
  {
    "id": "sp-313",
    "correct": "ผัดผ่อน",
    "wrong": "ผลัดผ่อน",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "ผัดผ่อน (ขอเลื่อนเวลา) ไม่ต้องมี ล.ลิง ควบกล้ำ"
  },
  {
    "id": "sp-314",
    "correct": "ผลัดเวร",
    "wrong": "ผัดเวร",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "ผลัดเวร (สับเปลี่ยนหน้าที่) ต้องมี ล.ลิง ควบกล้ำ"
  },
  {
    "id": "sp-315",
    "correct": "ผลัดผ้า",
    "wrong": "ผัดผ้า",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "ผลัดเปลี่ยนเสื้อผ้า ต้องมี ล.ลิง ควบกล้ำ"
  },
  {
    "id": "sp-316",
    "correct": "ผัดวันประกันพรุ่ง",
    "wrong": "ผลัดวันประกันพรุ่ง",
    "cat": "r_l_sound",
    "difficulty": 3,
    "explain": "ผัดวัน (เลื่อนเวลาออกไป) ไม่ต้องมี ล.ลิง"
  },
  {
    "id": "sp-317",
    "correct": "ตักบาตร",
    "wrong": "ตักบาต",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "ตักบาตรตอนเช้า ต้องมี ร.เรือ สะกด"
  },
  {
    "id": "sp-318",
    "correct": "บิณฑบาต",
    "wrong": "บิณฑบาตร",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "พระออกบิณฑบาต ไม่มี ร.เรือ สะกด"
  },
  {
    "id": "sp-319",
    "correct": "บาดเจ็บ",
    "wrong": "บาตรเจ็บ",
    "cat": "final_consonant",
    "difficulty": 2,
    "explain": "หกล้มบาดเจ็บ ใช้ ด.เด็ก สะกด"
  },
  {
    "id": "sp-320",
    "correct": "ข้าวสาร",
    "wrong": "ข้าวสาล",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "หุงข้าวสาร ใช้ ร.เรือ สะกด"
  },
  {
    "id": "sp-321",
    "correct": "สัญชาตญาณ",
    "wrong": "สัณชาตญาณ",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "สัญชาตญาณสัตว์ ใช้ ญ.หญิง ทั้งสองที่"
  },
  {
    "id": "sp-322",
    "correct": "วิพากษ์วิจารณ์",
    "wrong": "วิพากษ์วิจารย์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "วิพากษ์วิจารณ์ มี ษ์ และ ณ์ การันต์"
  },
  {
    "id": "sp-323",
    "correct": "เกษตรศาสตร์",
    "wrong": "เกษตรศาสตร์ย์",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "มหาวิทยาลัยเกษตรศาสตร์ มี ตร์ การันต์"
  },
  {
    "id": "sp-324",
    "correct": "พิธีรีตอง",
    "wrong": "พิธีลีตอง",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "พิธีรีตองมากมาย ใช้ ร.เรือ"
  },
  {
    "id": "sp-325",
    "correct": "ละล้าละลัง",
    "wrong": "ระล้าระลัง",
    "cat": "r_l_sound",
    "difficulty": 3,
    "explain": "ลังเลละล้าละลัง ใช้ ล.ลิง"
  },
  {
    "id": "sp-326",
    "correct": "เล่ห์เหลี่ยม",
    "wrong": "เล่ห์เลี่ยม",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "เล่ห์เหลี่ยมกลโกง คำว่า เหลี่ยม มี ห นำ"
  },
  {
    "id": "sp-327",
    "correct": "เสน่ห์",
    "wrong": "สเน่ห์",
    "cat": "silent_karan",
    "difficulty": 1,
    "explain": "มีเสน่ห์ดึงดูดใจ มี ห์ การันต์"
  },
  {
    "id": "sp-328",
    "correct": "อุปถัมภ์",
    "wrong": "อุปถัมภ",
    "cat": "silent_karan",
    "difficulty": 2,
    "explain": "ผู้อุปถัมภ์ค้ำชู มี ภ์ การันต์"
  },
  {
    "id": "sp-329",
    "correct": "กักขฬะ",
    "wrong": "กักขละ",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "กิริยากักขฬะ ใช้ ฬ.จุฬา"
  },
  {
    "id": "sp-330",
    "correct": "ทรุดโทรม",
    "wrong": "ซุดโซม",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "บ้านเรือนทรุดโทรม ใช้ ทร ออกเสียง ซ"
  },
  {
    "id": "sp-331",
    "correct": "พุทรา",
    "wrong": "พุดซา",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "ผลพุทราหวาน ใช้ ทร ออกเสียง ซ"
  },
  {
    "id": "sp-332",
    "correct": "ต้นไทร",
    "wrong": "ต้นไซ",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "ต้นไทรใหญ่ร่มรื่น ใช้ ทร ออกเสียง ซ"
  },
  {
    "id": "sp-333",
    "correct": "แทรกแซง",
    "wrong": "แซกแซง",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "แทรกแซงเรื่องผู้อื่น ใช้ ทร"
  },
  {
    "id": "sp-334",
    "correct": "ทราบ",
    "wrong": "ซาบ",
    "cat": "advanced_boss",
    "difficulty": 3,
    "explain": "รับทราบข้อความ ใช้ ทร ออกเสียง ซ"
  },
  {
    "id": "sp-335",
    "correct": "อินทรี",
    "wrong": "อินทรีย์",
    "cat": "food_nature",
    "difficulty": 1,
    "explain": "นกอินทรีบินเร็ว (ถ้า อินทรีย์ หมายถึง ร่างกาย/สารอินทรีย์)"
  },
  {
    "id": "sp-336",
    "correct": "สารอินทรีย์",
    "wrong": "สารอินทรี",
    "cat": "silent_karan",
    "difficulty": 3,
    "explain": "ปุ๋ยหมักสารอินทรีย์ มี ย์ การันต์"
  },
  {
    "id": "sp-337",
    "correct": "สรรหา",
    "wrong": "สันหา",
    "cat": "ro_han",
    "difficulty": 1,
    "explain": "คัดสรรหาบุคลากร ใช้ รร (ร หัน)"
  },
  {
    "id": "sp-338",
    "correct": "รื่นรมย์",
    "wrong": "รื่นรม",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "บรรยากาศรื่นรมย์ มี ย์ การันต์"
  },
  {
    "id": "sp-339",
    "correct": "รื่นเริง",
    "wrong": "ลื่นเริง",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "งานรื่นเริงบันเทิงใจ ใช้ ร.เรือ"
  },
  {
    "id": "sp-340",
    "correct": "ลื่นล้ม",
    "wrong": "รื่นล้ม",
    "cat": "r_l_sound",
    "difficulty": 2,
    "explain": "ถนนเปียกจนลื่นล้ม ใช้ ล.ลิง"
  },
  {
    "id": "sp-341",
    "correct": "รูปพรรณ",
    "wrong": "รูปพัน",
    "cat": "ro_han",
    "difficulty": 2,
    "explain": "รูปพรรณสัณฐาน ใช้ รร และ ณ.เณร"
  },
  {
    "id": "sp-342",
    "correct": "ทองรูปพรรณ",
    "wrong": "ทองรูปพัน",
    "cat": "ro_han",
    "difficulty": 3,
    "explain": "เครื่องประดับทองรูปพรรณ ใช้ รร และ ณ"
  }
];

  function safeR(rng) {
    var r = Number(rng());
    if (!isFinite(r) || r < 0) return 0;
    if (r >= 1) return 1 - 1e-9;
    return r;
  }

  var THAI_COMBINING_RE = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;

  function isCombining(ch) {
    return Boolean(ch && THAI_COMBINING_RE.test(ch));
  }

  // Compute common prefix/suffix to highlight exact differing characters safely
  // Expands backward past Thai combining marks so diff spans always start on a base character (no dotted circle ◌)
  function diffSegments(correct, wrong) {
    var a = Array.from(String(correct || ''));
    var b = Array.from(String(wrong || ''));
    var pre = 0;
    while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
    var sa = a.length - 1;
    var sb = b.length - 1;
    while (sa >= pre && sb >= pre && a[sa] === b[sb]) { sa--; sb--; }
    while (pre > 0 && (isCombining(a[pre]) || isCombining(b[pre]))) {
      pre--;
    }
    while (sa + 1 < a.length && sb + 1 < b.length && (isCombining(a[sa + 1]) || isCombining(b[sb + 1]))) {
      sa++;
      sb++;
    }
    var cDiff = a.slice(pre, Math.max(pre, sa + 1)).join('');
    var wDiff = b.slice(pre, Math.max(pre, sb + 1)).join('');
    // If one side deleted/inserted a trailing combining mark leaving an empty slice, step back one base char
    while (pre > 0 && ((!cDiff && wDiff) || (!wDiff && cDiff) || isCombining(cDiff.charAt(0)) || isCombining(wDiff.charAt(0)))) {
      pre--;
      cDiff = a.slice(pre, Math.max(pre, sa + 1)).join('');
      wDiff = b.slice(pre, Math.max(pre, sb + 1)).join('');
    }
    return {
      prefix: a.slice(0, pre).join(''),
      correctDiff: cDiff || '∅',
      wrongDiff: wDiff || '∅',
      suffix: a.slice(Math.max(pre, sa + 1)).join('')
    };
  }

  function makeExtraDistractor(item) {
    var c = String(item.correct || '');
    var w = String(item.wrong || '');
    var swaps = [['กะ', 'กระ'], ['ตะ', 'ตระ'], ['สะ', 'สระ'], ['ปะ', 'ประ'], ['ร', 'ล'], ['ล', 'ร'], ['ณ', 'น'], ['น', 'ณ'], ['ษ', 'ส'], ['ศ', 'ส'], ['ส', 'ศ'], ['ฎ', 'ด'], ['ฏ', 'ต'], ['ญ', 'ย'], ['์', ''], ['ะ', ''], ['ค', 'ก'], ['ข', 'ค'], ['ท', 'ธ'], ['พ', 'ภ']];
    for (var i = 0; i < swaps.length; i++) {
      var cand = c.replace(swaps[i][0], swaps[i][1]);
      if (cand && cand !== c && cand !== w && cand.length >= 2) return cand;
    }
    var suffixes = ['า', 'ะ', 'น', 'ร', 'ต', 'ย', '์', 'ๆ'];
    for (var s = 0; s < suffixes.length; s++) {
      var candS = w + suffixes[s];
      if (candS !== c && candS !== w) return candS;
    }
    for (var s2 = 0; s2 < suffixes.length; s2++) {
      var candC = c + suffixes[s2];
      if (candC !== c && candC !== w) return candC;
    }
    return c + 'ะ';
  }

  function buildItemOptions(item, maxChoices, rng) {
    var rFn = typeof rng === 'function' ? rng : Math.random;
    var third = makeExtraDistractor(item);
    var raw = [
      { text: item.correct, isCorrect: true },
      { text: item.wrong, isCorrect: false },
      { text: third, isCorrect: false }
    ];
    // Fixed Fisher-Yates (always 2 rng calls) regardless of viewport cap
    for (var i = raw.length - 1; i > 0; i--) {
      var j = Math.floor(safeR(rFn) * (i + 1));
      var tmp = raw[i];
      raw[i] = raw[j];
      raw[j] = tmp;
    }
    var cap = Math.max(2, Math.min(3, Number(maxChoices) || 3));
    if (cap >= 3) return raw;
    return raw.filter(function (o) { return o.isCorrect || o.text === item.wrong; }).slice(0, 2);
  }

  function generateRound(opts, rng) {
    var o = opts || {};
    var rFn = typeof rng === 'function' ? rng : Math.random;
    var pool = o.cat && o.cat !== 'all' ? WORDS.filter(function (w) { return w.cat === o.cat; }) : WORDS.slice();
    if (!pool.length) pool = WORDS.slice();
    var count = Math.max(1, Number(o.count) || Math.min(18, pool.length));
    var maxChoices = o.maxChoices || 3;
    var picked = pool.slice();
    for (var i = picked.length - 1; i > 0; i--) {
      var j = Math.floor(safeR(rFn) * (i + 1));
      var tmp = picked[i];
      picked[i] = picked[j];
      picked[j] = tmp;
    }
    return picked.slice(0, Math.min(count, picked.length)).map(function (item) {
      return {
        id: item.id,
        correct: item.correct,
        wrong: item.wrong,
        cat: item.cat,
        difficulty: item.difficulty,
        explain: item.explain,
        diff: diffSegments(item.correct, item.wrong),
        options: buildItemOptions(item, maxChoices, rFn)
      };
    });
  }

  global.GAME_DATA = {
    CATS: CATS,
    WORDS: WORDS,
    diffSegments: diffSegments,
    buildItemOptions: buildItemOptions,
    generateRound: generateRound
  };
})(window);
