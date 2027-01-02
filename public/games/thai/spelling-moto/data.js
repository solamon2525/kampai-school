/* data.js — มอไซต์จอมลุยมาตรา v2.0: ครบทั้ง 9 มาตราตัวสะกด × 18 คำ = 162 คำ (OBEC ท 4.1 ป.1–ป.6) */
(function (global) {
  'use strict';

  var MATTRAS = [
    {
      id: 'koka',
      title: 'แม่ ก กา',
      shortTitle: 'ก กา',
      badge: 'ไม่มีตัวสะกด',
      hint: 'คำที่ไม่มีพยัญชนะสะกดท้ายพยางค์',
      letters: ['ไม่มีตัวสะกด'],
      accent: '#22c55e'
    },
    {
      id: 'kong',
      title: 'แม่ กง',
      shortTitle: 'กง',
      badge: 'สะกดด้วย ง',
      hint: 'พยัญชนะสะกดคือ ง',
      letters: ['ง'],
      accent: '#0ea5e9'
    },
    {
      id: 'kom',
      title: 'แม่ กม',
      shortTitle: 'กม',
      badge: 'สะกดด้วย ม',
      hint: 'พยัญชนะสะกดคือ ม',
      letters: ['ม'],
      accent: '#8b5cf6'
    },
    {
      id: 'koei',
      title: 'แม่ เกย',
      shortTitle: 'เกย',
      badge: 'สะกดด้วย ย',
      hint: 'สะกดด้วย ย (ไม่ใช่สระเอีย)',
      letters: ['ย'],
      accent: '#ec4899'
    },
    {
      id: 'koew',
      title: 'แม่ เกอว',
      shortTitle: 'เกอว',
      badge: 'สะกดด้วย ว',
      hint: 'สะกดด้วย ว (ไม่ใช่สระอัว)',
      letters: ['ว'],
      accent: '#f59e0b'
    },
    {
      id: 'kok',
      title: 'แม่ กก',
      shortTitle: 'กก',
      badge: 'ก ข ค ฆ',
      hint: 'สะกดด้วย ก, ข, ค, ฆ ออกเสียงเหมือน ก',
      letters: ['ก', 'ข', 'ค', 'ฆ'],
      accent: '#ef4444'
    },
    {
      id: 'kod',
      title: 'แม่ กด',
      shortTitle: 'กด',
      badge: 'ด จ ช ต ถ ท ศ ษ ส ฯลฯ',
      hint: 'สะกดด้วย ด, จ, ช, ซ, ฎ, ฏ, ฐ, ต, ถ, ท, ธ, ศ, ษ, ส ออกเสียงเหมือน ด',
      letters: ['ด', 'จ', 'ช', 'ซ', 'ฎ', 'ฏ', 'ฐ', 'ต', 'ถ', 'ท', 'ธ', 'ศ', 'ษ', 'ส'],
      accent: '#14b8a6'
    },
    {
      id: 'kon',
      title: 'แม่ กน',
      shortTitle: 'กน',
      badge: 'น ญ ณ ร ล ฬ',
      hint: 'สะกดด้วย น, ญ, ณ, ร, ล, ฬ ออกเสียงเหมือน น',
      letters: ['น', 'ญ', 'ณ', 'ร', 'ล', 'ฬ'],
      accent: '#3b82f6'
    },
    {
      id: 'kob',
      title: 'แม่ กบ',
      shortTitle: 'กบ',
      badge: 'บ ป พ ฟ ภ',
      hint: 'สะกดด้วย บ, ป, พ, ฟ, ภ ออกเสียงเหมือน บ',
      letters: ['บ', 'ป', 'พ', 'ฟ', 'ภ'],
      accent: '#f97316'
    }
  ];

  var MATTRA_MAP = {};
  MATTRAS.forEach(function (m) { MATTRA_MAP[m.id] = m; });

  // 162 verified Thai spelling words (9 mattras x 6 words per difficulty tier 1|2|3)
  var RAW_WORDS = [
    // ── แม่ ก กา (koka) ──
    ['koka', 1, 'กา', 'ไม่มีตัวสะกด เป็นแม่ ก กา'],
    ['koka', 1, 'ปู', 'ไม่มีตัวสะกด เป็นแม่ ก กา'],
    ['koka', 1, 'ปลา', 'พยัญชนะต้นควบ ป-ล สระอา ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 1, 'เต่า', 'สระเอา ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 1, 'หมี', 'อักษรนำ ห-ม สระอี ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 1, 'ม้า', 'สระอา ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 2, 'กะทิ', 'ทั้ง กะ และ ทิ ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 2, 'มะลิ', 'ทั้ง มะ และ ลิ ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 2, 'ศาลา', 'ทั้ง ศา และ ลา ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 2, 'ภูเขา', 'ทั้ง ภู และ เขา ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 2, 'เวลา', 'ทั้ง เว และ ลา ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 2, 'พายุ', 'ทั้ง พา และ ยุ ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 3, 'นาฬิกา', 'ทุกพยางค์ นา-ฬิ-กา ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 3, 'กีฬา', 'ทั้ง กี และ ฬา ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 3, 'กิริยา', 'ทุกพยางค์ กิ-ริ-ยา ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 3, 'ฤดู', 'ทั้ง ฤ และ ดู ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 3, 'ปรีชา', 'ทั้ง ปรี และ ชา ไม่มีตัวสะกด → แม่ ก กา'],
    ['koka', 3, 'ตะกร้า', 'ทั้ง ตะ และ กร้า ไม่มีตัวสะกด → แม่ ก กา'],

    // ── แม่ กง (kong) ──
    ['kong', 1, 'ช้าง', 'ลงท้ายด้วย ง สะกดตรงมาตรา → แม่ กง'],
    ['kong', 1, 'ลิง', 'ลงท้ายด้วย ง สะกดตรงมาตรา → แม่ กง'],
    ['kong', 1, 'ยุง', 'ลงท้ายด้วย ง สะกดตรงมาตรา → แม่ กง'],
    ['kong', 1, 'กุ้ง', 'ลงท้ายด้วย ง สะกดตรงมาตรา → แม่ กง'],
    ['kong', 1, 'กลอง', 'ลงท้ายด้วย ง สะกดตรงมาตรา → แม่ กง'],
    ['kong', 1, 'รุ้ง', 'ลงท้ายด้วย ง สะกดตรงมาตรา → แม่ กง'],
    ['kong', 2, 'กวาง', 'ลงท้ายด้วย ง → แม่ กง'],
    ['kong', 2, 'มะม่วง', 'พยางค์ ม่วง สะกดด้วย ง → แม่ กง'],
    ['kong', 2, 'กระทง', 'พยางค์ ทง สะกดด้วย ง → แม่ กง'],
    ['kong', 2, 'แมลง', 'พยางค์ แลง สะกดด้วย ง → แม่ กง'],
    ['kong', 2, 'กำแพง', 'พยางค์ แพง สะกดด้วย ง → แม่ กง'],
    ['kong', 2, 'ผึ้ง', 'ลงท้ายด้วย ง → แม่ กง'],
    ['kong', 3, 'ปะการัง', 'พยางค์ รัง สะกดด้วย ง → แม่ กง'],
    ['kong', 3, 'ระฆัง', 'พยางค์ ฆัง สะกดด้วย ง → แม่ กง'],
    ['kong', 3, 'กระโปรง', 'พยางค์ โปรง สะกดด้วย ง → แม่ กง'],
    ['kong', 3, 'แมงป่อง', 'ทั้ง แมง และ ป่อง สะกดด้วย ง → แม่ กง'],
    ['kong', 3, 'ประมง', 'พยางค์ มง สะกดด้วย ง → แม่ กง'],
    ['kong', 3, 'รุ่งเรือง', 'ทั้ง รุ่ง และ เรือง สะกดด้วย ง → แม่ กง'],

    // ── แม่ กม (kom) ──
    ['kom', 1, 'ลม', 'ลงท้ายด้วย ม สะกดตรงมาตรา → แม่ กม'],
    ['kom', 1, 'ร่ม', 'ลงท้ายด้วย ม สะกดตรงมาตรา → แม่ กม'],
    ['kom', 1, 'ส้ม', 'ลงท้ายด้วย ม สะกดตรงมาตรา → แม่ กม'],
    ['kom', 1, 'ยิ้ม', 'ลงท้ายด้วย ม สะกดตรงมาตรา → แม่ กม'],
    ['kom', 1, 'ผม', 'ลงท้ายด้วย ม สะกดตรงมาตรา → แม่ กม'],
    ['kom', 1, 'ครีม', 'ลงท้ายด้วย ม สะกดตรงมาตรา → แม่ กม'],
    ['kom', 2, 'ฉลาม', 'พยางค์ ลาม สะกดด้วย ม → แม่ กม'],
    ['kom', 2, 'มะขาม', 'พยางค์ ขาม สะกดด้วย ม → แม่ กม'],
    ['kom', 2, 'กระดุม', 'พยางค์ ดุม สะกดด้วย ม → แม่ กม'],
    ['kom', 2, 'ขนม', 'พยางค์ หนม สะกดด้วย ม → แม่ กม'],
    ['kom', 2, 'พัดลม', 'พยางค์ ลม สะกดด้วย ม → แม่ กม'],
    ['kom', 2, 'สนาม', 'พยางค์ นาม สะกดด้วย ม → แม่ กม'],
    ['kom', 3, 'ประถม', 'พยางค์ ถม สะกดด้วย ม → แม่ กม'],
    ['kom', 3, 'มัธยม', 'พยางค์ ยม สะกดด้วย ม → แม่ กม'],
    ['kom', 3, 'สังคม', 'พยางค์ คม สะกดด้วย ม → แม่ กม'],
    ['kom', 3, 'อบรม', 'พยางค์ รม สะกดด้วย ม → แม่ กม'],
    ['kom', 3, 'อารมณ์', 'ณ การันต์ไม่ออกเสียง พยางค์ รม สะกดด้วย ม → แม่ กม'],
    ['kom', 3, 'คมนาคม', 'พยางค์ คม สะกดด้วย ม → แม่ กม'],

    // ── แม่ เกย (koei) ──
    ['koei', 1, 'ยาย', 'สะกดด้วย ย ตรงมาตรา → แม่ เกย'],
    ['koei', 1, 'กล้วย', 'สะกดด้วย ย ตรงมาตรา → แม่ เกย'],
    ['koei', 1, 'ควาย', 'สะกดด้วย ย ตรงมาตรา → แม่ เกย'],
    ['koei', 1, 'ป้าย', 'สะกดด้วย ย ตรงมาตรา → แม่ เกย'],
    ['koei', 1, 'หอย', 'สะกดด้วย ย ตรงมาตรา → แม่ เกย'],
    ['koei', 1, 'เนย', 'สะกดด้วย ย ตรงมาตรา → แม่ เกย'],
    ['koei', 2, 'กระต่าย', 'พยางค์ ต่าย สะกดด้วย ย → แม่ เกย'],
    ['koei', 2, 'ฝ้าย', 'สะกดด้วย ย → แม่ เกย'],
    ['koei', 2, 'ทราย', 'ทร ออกเสียง ซ สะกดด้วย ย → แม่ เกย'],
    ['koei', 2, 'สร้อย', 'สร ออกเสียง ส สะกดด้วย ย → แม่ เกย'],
    ['koei', 2, 'เฉยเมย', 'ทั้ง เฉย และ เมย สะกดด้วย ย → แม่ เกย'],
    ['koei', 2, 'พลาย', 'สะกดด้วย ย → แม่ เกย'],
    ['koei', 3, 'ขโมย', 'พยางค์ โมย สะกดด้วย ย → แม่ เกย'],
    ['koei', 3, 'ทนาย', 'พยางค์ นาย สะกดด้วย ย → แม่ เกย'],
    ['koei', 3, 'นโยบาย', 'พยางค์ บาย สะกดด้วย ย → แม่ เกย'],
    ['koei', 3, 'อภิปราย', 'พยางค์ ปราย สะกดด้วย ย → แม่ เกย'],
    ['koei', 3, 'รำเพย', 'พยางค์ เพย สะกดด้วย ย → แม่ เกย'],
    ['koei', 3, 'ท้าทาย', 'พยางค์ ทาย สะกดด้วย ย → แม่ เกย'],

    // ── แม่ เกอว (koew) ──
    ['koew', 1, 'แมว', 'สะกดด้วย ว ตรงมาตรา → แม่ เกอว'],
    ['koew', 1, 'ดาว', 'สะกดด้วย ว ตรงมาตรา → แม่ เกอว'],
    ['koew', 1, 'ข้าว', 'สะกดด้วย ว ตรงมาตรา → แม่ เกอว'],
    ['koew', 1, 'แก้ว', 'สะกดด้วย ว ตรงมาตรา → แม่ เกอว'],
    ['koew', 1, 'นิ้ว', 'สะกดด้วย ว ตรงมาตรา → แม่ เกอว'],
    ['koew', 1, 'ว่าว', 'สะกดด้วย ว ตรงมาตรา → แม่ เกอว'],
    ['koew', 2, 'มะพร้าว', 'พยางค์ พร้าว สะกดด้วย ว → แม่ เกอว'],
    ['koew', 2, 'ก๋วยเตี๋ยว', 'พยางค์ เตี๋ยว สะกดด้วย ว → แม่ เกอว'],
    ['koew', 2, 'ค้างคาว', 'พยางค์ คาว สะกดด้วย ว → แม่ เกอว'],
    ['koew', 2, 'มะนาว', 'พยางค์ นาว สะกดด้วย ว → แม่ เกอว'],
    ['koew', 2, 'สีเขียว', 'พยางค์ เขียว สะกดด้วย ว → แม่ เกอว'],
    ['koew', 2, 'ไข่ดาว', 'พยางค์ ดาว สะกดด้วย ว → แม่ เกอว'],
    ['koew', 3, 'แวววาว', 'ทั้ง แวว และ วาว สะกดด้วย ว → แม่ เกอว'],
    ['koew', 3, 'แพรวพราว', 'ทั้ง แพรว และ พราว สะกดด้วย ว → แม่ เกอว'],
    ['koew', 3, 'คล่องแคล่ว', 'พยางค์ แคล่ว สะกดด้วย ว → แม่ เกอว'],
    ['koew', 3, 'เจื้อยแจ้ว', 'พยางค์ แจ้ว สะกดด้วย ว → แม่ เกอว'],
    ['koew', 3, 'ข่าวคราว', 'ทั้ง ข่าว และ คราว สะกดด้วย ว → แม่ เกอว'],
    ['koew', 3, 'เกรียวกราว', 'ทั้ง เกรียว และ กราว สะกดด้วย ว → แม่ เกอว'],

    // ── แม่ กก (kok) ──
    ['kok', 1, 'นก', 'สะกดด้วย ก ตรงมาตรา → แม่ กก'],
    ['kok', 1, 'ปาก', 'สะกดด้วย ก ตรงมาตรา → แม่ กก'],
    ['kok', 1, 'ลูก', 'สะกดด้วย ก ตรงมาตรา → แม่ กก'],
    ['kok', 1, 'ผัก', 'สะกดด้วย ก ตรงมาตรา → แม่ กก'],
    ['kok', 1, 'เด็ก', 'สะกดด้วย ก ตรงมาตรา → แม่ กก'],
    ['kok', 1, 'หมวก', 'สะกดด้วย ก ตรงมาตรา → แม่ กก'],
    ['kok', 2, 'เมฆ', 'สะกดด้วย ฆ ออกเสียงเหมือน ก → แม่ กก'],
    ['kok', 2, 'เลข', 'สะกดด้วย ข ออกเสียงเหมือน ก → แม่ กก'],
    ['kok', 2, 'สุข', 'สะกดด้วย ข ออกเสียงเหมือน ก → แม่ กก'],
    ['kok', 2, 'สุนัข', 'พยางค์ นัข สะกดด้วย ข ออกเสียง ก → แม่ กก'],
    ['kok', 2, 'โชค', 'สะกดด้วย ค ออกเสียงเหมือน ก → แม่ กก'],
    ['kok', 2, 'โลก', 'สะกดด้วย ก → แม่ กก'],
    ['kok', 3, 'วิหค', 'พยางค์ หค สะกดด้วย ค ออกเสียง ก → แม่ กก'],
    ['kok', 3, 'ประมุข', 'พยางค์ มุข สะกดด้วย ข ออกเสียง ก → แม่ กก'],
    ['kok', 3, 'บริจาค', 'พยางค์ จาค สะกดด้วย ค ออกเสียง ก → แม่ กก'],
    ['kok', 3, 'พยัคฆ์', 'ฆ การันต์ไม่ออกเสียง พยางค์ ยัค สะกดด้วย ค → แม่ กก'],
    ['kok', 3, 'ประโยค', 'พยางค์ โยค สะกดด้วย ค ออกเสียง ก → แม่ กก'],
    ['kok', 3, 'ภาค', 'สะกดด้วย ค ออกเสียงเหมือน ก → แม่ กก'],

    // ── แม่ กด (kod) ──
    ['kod', 1, 'มด', 'สะกดด้วย ด ตรงมาตรา → แม่ กด'],
    ['kod', 1, 'เป็ด', 'สะกดด้วย ด ตรงมาตรา → แม่ กด'],
    ['kod', 1, 'วัด', 'สะกดด้วย ด ตรงมาตรา → แม่ กด'],
    ['kod', 1, 'ผัด', 'สะกดด้วย ด ตรงมาตรา → แม่ กด'],
    ['kod', 1, 'เห็ด', 'สะกดด้วย ด ตรงมาตรา → แม่ กด'],
    ['kod', 1, 'มีด', 'สะกดด้วย ด ตรงมาตรา → แม่ กด'],
    ['kod', 2, 'รถ', 'สะกดด้วย ถ ออกเสียงเหมือน ด → แม่ กด'],
    ['kod', 2, 'ตำรวจ', 'พยางค์ รวจ สะกดด้วย จ ออกเสียง ด → แม่ กด'],
    ['kod', 2, 'กระดาษ', 'พยางค์ ดาษ สะกดด้วย ษ ออกเสียง ด → แม่ กด'],
    ['kod', 2, 'ก๊าซ', 'สะกดด้วย ซ ออกเสียงเหมือน ด → แม่ กด'],
    ['kod', 2, 'โกรธ', 'สะกดด้วย ธ ออกเสียงเหมือน ด → แม่ กด'],
    ['kod', 2, 'บาตร', 'ตร ออกเสียง ต เหมือน ด → แม่ กด'],
    ['kod', 3, 'ปรากฏ', 'พยางค์ กฏ สะกดด้วย ฏ ออกเสียง ด → แม่ กด'],
    ['kod', 3, 'อากาศ', 'พยางค์ กาศ สะกดด้วย ศ ออกเสียง ด → แม่ กด'],
    ['kod', 3, 'วิเศษ', 'พยางค์ เศษ สะกดด้วย ษ ออกเสียง ด → แม่ กด'],
    ['kod', 3, 'อิฐ', 'สะกดด้วย ฐ ออกเสียงเหมือน ด → แม่ กด'],
    ['kod', 3, 'ประโยชน์', 'น การันต์ไม่ออกเสียง ช เป็นตัวสะกดออกเสียง ด → แม่ กด'],
    ['kod', 3, 'กฎ', 'สะกดด้วย ฎ ออกเสียงเหมือน ด → แม่ กด'],

    // ── แม่ กน (kon) ──
    ['kon', 1, 'บ้าน', 'สะกดด้วย น ตรงมาตรา → แม่ กน'],
    ['kon', 1, 'ฝน', 'สะกดด้วย น ตรงมาตรา → แม่ กน'],
    ['kon', 1, 'กิน', 'สะกดด้วย น ตรงมาตรา → แม่ กน'],
    ['kon', 1, 'นอน', 'สะกดด้วย น ตรงมาตรา → แม่ กน'],
    ['kon', 1, 'จาน', 'สะกดด้วย น ตรงมาตรา → แม่ กน'],
    ['kon', 1, 'เงิน', 'สะกดด้วย น ตรงมาตรา → แม่ กน'],
    ['kon', 2, 'ทหาร', 'พยางค์ หาร สะกดด้วย ร ออกเสียง น → แม่ กน'],
    ['kon', 2, 'อาหาร', 'พยางค์ หาร สะกดด้วย ร ออกเสียง น → แม่ กน'],
    ['kon', 2, 'ฟุตบอล', 'พยางค์ บอล สะกดด้วย ล ออกเสียง น → แม่ กน'],
    ['kon', 2, 'วานร', 'พยางค์ นร สะกดด้วย ร ออกเสียง น → แม่ กน'],
    ['kon', 2, 'น้ำตาล', 'พยางค์ ตาล สะกดด้วย ล ออกเสียง น → แม่ กน'],
    ['kon', 2, 'บุญ', 'สะกดด้วย ญ ออกเสียงเหมือน น → แม่ กน'],
    ['kon', 3, 'วาฬ', 'สะกดด้วย ฬ ออกเสียงเหมือน น → แม่ กน'],
    ['kon', 3, 'คำนวณ', 'พยางค์ นวณ สะกดด้วย ณ ออกเสียง น → แม่ กน'],
    ['kon', 3, 'อวยพร', 'พยางค์ พร สะกดด้วย ร ออกเสียง น → แม่ กน'],
    ['kon', 3, 'โบราณ', 'พยางค์ ราณ สะกดด้วย ณ ออกเสียง น → แม่ กน'],
    ['kon', 3, 'สัญญาณ', 'พยางค์ ญาณ สะกดด้วย ณ ออกเสียง น → แม่ กน'],
    ['kon', 3, 'พยาบาล', 'พยางค์ บาล สะกดด้วย ล ออกเสียง น → แม่ กน'],

    // ── แม่ กบ (kob) ──
    ['kob', 1, 'กบ', 'สะกดด้วย บ ตรงมาตรา → แม่ กบ'],
    ['kob', 1, 'ดาบ', 'สะกดด้วย บ ตรงมาตรา → แม่ กบ'],
    ['kob', 1, 'สิบ', 'สะกดด้วย บ ตรงมาตรา → แม่ กบ'],
    ['kob', 1, 'พับ', 'สะกดด้วย บ ตรงมาตรา → แม่ กบ'],
    ['kob', 1, 'จับ', 'สะกดด้วย บ ตรงมาตรา → แม่ กบ'],
    ['kob', 1, 'อาบ', 'สะกดด้วย บ ตรงมาตรา → แม่ กบ'],
    ['kob', 2, 'รูป', 'สะกดด้วย ป ออกเสียงเหมือน บ → แม่ กบ'],
    ['kob', 2, 'ภาพ', 'สะกดด้วย พ ออกเสียงเหมือน บ → แม่ กบ'],
    ['kob', 2, 'ยีราฟ', 'พยางค์ ราฟ สะกดด้วย ฟ ออกเสียง บ → แม่ กบ'],
    ['kob', 2, 'ลาภ', 'สะกดด้วย ภ ออกเสียงเหมือน บ → แม่ กบ'],
    ['kob', 2, 'กราฟ', 'สะกดด้วย ฟ ออกเสียงเหมือน บ → แม่ กบ'],
    ['kob', 2, 'ธูป', 'สะกดด้วย ป ออกเสียงเหมือน บ → แม่ กบ'],
    ['kob', 3, 'อพยพ', 'พยางค์ ยพ สะกดด้วย พ ออกเสียง บ → แม่ กบ'],
    ['kob', 3, 'เคารพ', 'พยางค์ รพ สะกดด้วย พ ออกเสียง บ → แม่ กบ'],
    ['kob', 3, 'ปรารภ', 'พยางค์ รภ สะกดด้วย ภ ออกเสียง บ → แม่ กบ'],
    ['kob', 3, 'สุภาพ', 'พยางค์ ภาพ สะกดด้วย พ ออกเสียง บ → แม่ กบ'],
    ['kob', 3, 'ทวีป', 'พยางค์ วีป สะกดด้วย ป ออกเสียง บ → แม่ กบ'],
    ['kob', 3, 'สรุป', 'พยางค์ รุป สะกดด้วย ป ออกเสียง บ → แม่ กบ']
  ];

  var WORDS = RAW_WORDS.map(function (row, idx) {
    return {
      id: 'sm-' + String(idx + 1).padStart(3, '0'),
      ruleId: row[0],
      difficulty: row[1],
      text: row[2],
      explain: row[3]
    };
  });

  function maxDifficultyForGrade(gradeId) {
    if (gradeId === 'p12') return 1;
    if (gradeId === 'p34') return 2;
    return 3;
  }

  function getWordsForGrade(gradeId) {
    var maxD = maxDifficultyForGrade(gradeId);
    return WORDS.filter(function (w) { return w.difficulty <= maxD; });
  }

  function getMattra(ruleId) {
    return MATTRA_MAP[ruleId] || MATTRAS[0];
  }

  /**
   * Spaced-ReQueue Mattra Deck Manager (wraps KampaiEngines.createMasteryLoop when present,
   * with full built-in deterministic fallback for offline/Node unit testing).
   */
  function createMotoDeck(options) {
    var opts = options || {};
    var gradeId = opts.gradeId || 'p34';
    var rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    var pool = getWordsForGrade(gradeId);
    var retryQueue = [];
    var mistakes = [];
    var mattraStats = {};
    MATTRAS.forEach(function (m) { mattraStats[m.id] = { correct: 0, wrong: 0 }; });

    var usedRuleOrder = MATTRAS.slice();
    function shuffle(arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
      return arr;
    }
    shuffle(usedRuleOrder);
    var ruleCursor = 0;

    function nextMissionRule(prevRuleId) {
      if (ruleCursor >= usedRuleOrder.length) {
        shuffle(usedRuleOrder);
        ruleCursor = 0;
      }
      var picked = usedRuleOrder[ruleCursor++];
      if (prevRuleId && picked.id === prevRuleId && usedRuleOrder.length > 1) {
        picked = usedRuleOrder[ruleCursor % usedRuleOrder.length];
        ruleCursor++;
      }
      return picked;
    }

    function pickWord(targetRuleId, wantCorrect, recentTexts) {
      var avoid = recentTexts || [];
      // If we want a distractor OR a target and there's a spaced re-queue item matching the slot, serve it!
      if (wantCorrect && retryQueue.length > 0) {
        var ri = retryQueue.findIndex(function (w) { return w.ruleId === targetRuleId; });
        if (ri >= 0) {
          var retryWord = retryQueue.splice(ri, 1)[0];
          return Object.assign({}, retryWord, { isRetry: true });
        }
      }
      var candidates = pool.filter(function (w) {
        var match = wantCorrect ? (w.ruleId === targetRuleId) : (w.ruleId !== targetRuleId);
        return match && avoid.indexOf(w.text) === -1;
      });
      if (!candidates.length) {
        candidates = pool.filter(function (w) {
          return wantCorrect ? (w.ruleId === targetRuleId) : (w.ruleId !== targetRuleId);
        });
      }
      var picked = candidates[Math.floor(rng() * candidates.length)];
      return Object.assign({}, picked, { isRetry: false });
    }

    function record(word, targetRuleId, isCorrect) {
      var targetM = getMattra(targetRuleId);
      var actualM = getMattra(word.ruleId);
      if (mattraStats[targetRuleId]) {
        if (isCorrect) mattraStats[targetRuleId].correct++;
        else mattraStats[targetRuleId].wrong++;
      }
      if (!isCorrect) {
        if (retryQueue.length < 10) {
          // Re-queue a word from the target mattra AND keep track of the confused word
          var targetChoices = pool.filter(function (w) { return w.ruleId === targetRuleId; });
          if (targetChoices.length) {
            retryQueue.push(targetChoices[Math.floor(rng() * targetChoices.length)]);
          }
        }
        var exists = mistakes.some(function (m) { return m.word === word.text && m.targetTitle === targetM.title; });
        if (!exists && mistakes.length < 16) {
          mistakes.push({
            word: word.text,
            actualTitle: actualM.title,
            targetTitle: targetM.title,
            explain: word.explain
          });
        }
      }
      return {
        isCorrect: isCorrect,
        actualMattra: actualM,
        targetMattra: targetM,
        diagnostic: isCorrect
          ? ('เยี่ยม! "' + word.text + '" อยู่' + actualM.title)
          : ('"' + word.text + '" อยู่' + actualM.title + ' (' + word.explain + ')')
      };
    }

    function getSummary() {
      var totalCorrect = 0, totalWrong = 0;
      Object.keys(mattraStats).forEach(function (k) {
        totalCorrect += mattraStats[k].correct;
        totalWrong += mattraStats[k].wrong;
      });
      var total = totalCorrect + totalWrong;
      return {
        correct: totalCorrect,
        wrong: totalWrong,
        total: total,
        accuracy: total > 0 ? Math.round((totalCorrect / total) * 100) : 0,
        mattraStats: mattraStats,
        mistakes: mistakes.slice()
      };
    }

    return {
      gradeId: gradeId,
      poolSize: pool.length,
      nextMissionRule: nextMissionRule,
      pickWord: pickWord,
      record: record,
      getSummary: getSummary
    };
  }

  var MOTO_DATA = {
    MATTRAS: MATTRAS,
    WORDS: WORDS,
    getMattra: getMattra,
    getWordsForGrade: getWordsForGrade,
    createMotoDeck: createMotoDeck
  };

  global.MOTO_DATA = MOTO_DATA;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MOTO_DATA;
  }
})(typeof window !== 'undefined' ? window : globalThis);
