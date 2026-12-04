/* sentence-sheet.js — ใบงาน A4 2 ส่วน: คำบังคับ (8–12 คำ) + บรรทัดคัดลายมือและแต่งเรื่อง 1 เรื่องต่อเนื่อง */
(function () {
  'use strict';

  const STORY_THEMES = [
    {
      id: 'school',
      title: 'ชีวิตในโรงเรียนและเพื่อน',
      icon: '🏫',
      words: [
        { word: 'นักเรียน', reading: 'นัก-เรียน', meaning: 'ผู้ที่ศึกษาเล่าเรียนอยู่ในโรงเรียน', pos: 'noun', example: 'นักเรียนตั้งใจฟังคุณครูอธิบายบทเรียน' },
        { word: 'คุณครู', reading: 'คุน-คฺรู', meaning: 'ผู้สั่งสอนและอบรมศิษย์ด้วยความเมตตา', pos: 'noun', example: 'คุณครูยิ้มให้กำลังใจเด็กๆ ในห้องเรียน' },
        { word: 'ห้องสมุด', reading: 'ห้อง-สะ-หฺมุด', meaning: 'สถานที่เก็บรวบรวมหนังสือสำหรับค้นคว้า', pos: 'noun', example: 'พวกเราไปอ่านนิทานในห้องสมุดตอนพักกลางวัน' },
        { word: 'การบ้าน', reading: 'กาน-บ้าน', meaning: 'งานที่ครูมอบหมายให้ทำทบทวนที่บ้าน', pos: 'noun', example: 'น้องรีบทำการบ้านให้เสร็จก่อนออกไปเล่น' },
        { word: 'หนังสือ', reading: 'หฺนัง-สือ', meaning: 'สิ่งพิมพ์หรือสมุดสำหรับอ่านหาความรู้', pos: 'noun', example: 'หนังสือเล่มนี้มีภาพประกอบสวยงามมาก' },
        { word: 'ดินสอ', reading: 'ดิน-สอ', meaning: 'เครื่องเขียนที่มีไส้สำหรับเขียนและวาดภาพ', pos: 'noun', example: 'ฉันใช้ดินสอเขียนคัดลายมืออย่างตั้งใจ' },
        { word: 'สนาม', reading: 'สะ-หฺนาม', meaning: 'ลานกว้างสำหรับเล่นกีฬาและทำกิจกรรม', pos: 'noun', example: 'เด็กๆ วิ่งเล่นกันอย่างสนุกสนานที่สนาม' },
        { word: 'เพื่อน', reading: 'เพื่อน', meaning: 'ผู้ที่คบหาสนิทสนมและช่วยเหลือกัน', pos: 'noun', example: 'เพื่อนที่ดีคอยช่วยเหลือกันยามลำบาก' },
        { word: 'กระเป๋า', reading: 'กฺระ-เป๋า', meaning: 'ภาชนะสำหรับใส่สมุด หนังสือ และเครื่องเขียน', pos: 'noun', example: 'นักเรียนจัดกระเป๋านักเรียนเตรียมไว้ตั้งแต่กลางคืน' },
        { word: 'ระเบียบ', reading: 'ระ-เบียบ', meaning: 'แบบแผนที่จัดวางไว้ให้เรียบร้อยงดงาม', pos: 'noun', example: 'ทุกคนเข้าแถวอย่างเป็นระเบียบเรียบร้อย' },
        { word: 'อ่าน', reading: 'อ่าน', meaning: 'ออกเสียงหรือทำความเข้าใจตัวหนังสือ', pos: 'verb', example: 'เราฝึกอ่านออกเสียงภาษาไทยทุกเช้า' },
        { word: 'เขียน', reading: 'เขียน', meaning: 'วาดหรือลากเส้นเป็นตัวอักษรและข้อความ', pos: 'verb', example: 'น้องเขียนเรื่องสั้นส่งคุณครูประจำชั้น' },
        { word: 'ช่วยเหลือ', reading: 'ช่วย-เหฺลือ', meaning: 'เกื้อกูลและออกแรงช่วยผู้อื่นให้สำเร็จ', pos: 'verb', example: 'เพื่อนๆ ช่วยเหลือกันเก็บกวาดห้องเรียน' },
        { word: 'แบ่งปัน', reading: 'แบ่ง-ปัน', meaning: 'เฉลี่ยสิ่งของหรือความรู้ให้ผู้อื่นร่วมใช้', pos: 'verb', example: 'ต้นกล้าแบ่งปันสีไม้ให้เพื่อนข้างโต๊ะ' },
        { word: 'เรียนรู้', reading: 'เรียน-รู้', meaning: 'ศึกษาและทำความเข้าใจสิ่งใหม่ๆ', pos: 'verb', example: 'การเรียนรู้ร่วมกันทำให้เข้าใจบทเรียนเร็วขึ้น' },
        { word: 'ตั้งใจ', reading: 'ตั้ง-ใจ', meaning: 'มุ่งมั่นเอาใจใส่ทำสิ่งใดสิ่งหนึ่งอย่างจริงจัง', pos: 'verb', example: 'นักเรียนทุกคนตั้งใจคัดลายมือให้สวยงาม' },
        { word: 'เดิน', reading: 'เดิน', meaning: 'ก้าวเท้าเคลื่อนที่ไปข้างหน้า', pos: 'verb', example: 'พวกเราเดินแถวไปห้องสมุดอย่างเงียบสงบ' },
        { word: 'ปรบมือ', reading: 'ปฺรบ-มือ', meaning: 'ตีฝ่ามือเข้าด้วยกันเพื่อแสดงความยินดี', pos: 'verb', example: 'ทั้งห้องปรบมือให้เพื่อนที่อ่านเรื่องได้ไพเราะ' },
        { word: 'ขยัน', reading: 'ขะ-หฺยัน', meaning: 'หมั่นเพียรเอาใจใส่ทำงานอย่างสม่ำเสมอ', pos: 'adj', example: 'เด็กขยันย่อมประสบความสำเร็จในการเรียน' },
        { word: 'สามัคคี', reading: 'สา-มัก-คี', meaning: 'ความพร้อมเพรียงปรองดองร่วมมือกัน', pos: 'adj', example: 'ความสามัคคีทำให้งานกลุ่มสำเร็จลุล่วงด้วยดี' },
        { word: 'สะอาด', reading: 'สะ-อาด', meaning: 'ปราศจากสิ่งสกปรก น่ามอง', pos: 'adj', example: 'ห้องเรียนของเราสะอาดสะอ้านน่าอยู่' },
        { word: 'ตรงเวลา', reading: 'ตฺรง-เว-ลา', meaning: 'มาถึงหรือทำงานทันตามกำหนดนัดหมาย', pos: 'adj', example: 'นักเรียนมาโรงเรียนตรงเวลาทุกวัน' },
        { word: 'ยิ้มแย้ม', reading: 'ยิ้ม-แย้ม', meaning: 'แสดงสีหน้าเบิกบานแจ่มใสเป็นมิตร', pos: 'adj', example: 'คุณครูทักทายนักเรียนด้วยใบหน้ายิ้มแย้ม' },
        { word: 'ภูมิใจ', reading: 'พูม-ใจ', meaning: 'รู้สึกอิ่มเอมใจในความดีหรือความสำเร็จ', pos: 'adj', example: 'ฉันภูมิใจที่เขียนเรื่องได้ครบทุกคำบังคับ' },
      ],
    },
    {
      id: 'nature',
      title: 'ธรรมชาติและสิ่งแวดล้อม',
      icon: '🌳',
      words: [
        { word: 'ต้นไม้', reading: 'ต้น-ไม้', meaning: 'พืชขนาดใหญ่ที่มีลำต้น กิ่งก้าน และใบให้ร่มเงา', pos: 'noun', example: 'ต้นไม้ใหญ่ให้ร่มเงาและช่วยฟอกอากาศ' },
        { word: 'ป่าไม้', reading: 'ป่า-ไม้', meaning: 'พื้นที่ที่มีต้นไม้ขึ้นหนาแน่นเป็นแหล่งต้นน้ำ', pos: 'noun', example: 'ป่าไม้เป็นบ้านของสัตว์ป่านานาชนิด' },
        { word: 'สายน้ำ', reading: 'สาย-น้ำ', meaning: 'ลำน้ำที่ไหลต่อเนื่องให้ความชุ่มชื้น', pos: 'noun', example: 'สายน้ำใสไหลเย็นผ่านหมู่บ้านของเรา' },
        { word: 'ภูเขา', reading: 'พู-เขา', meaning: 'พื้นที่สูงชันตามธรรมชาติที่มีป่าปกคลุม', pos: 'noun', example: 'ยามเช้ามีหมอกบางๆ ลอยเหนือยอดภูเขา' },
        { word: 'ดอกไม้', reading: 'ดอก-ไม้', meaning: 'ส่วนของพืชที่มีสีสันและกลิ่นหอม', pos: 'noun', example: 'ดอกไม้สีเหลืองบานสะพรั่งริมทางเดิน' },
        { word: 'ผีเสื้อ', reading: 'ผี-เสื้อ', meaning: 'แมลงปีกสวยที่บินตอมดูดน้ำหวานจากดอกไม้', pos: 'noun', example: 'ผีเสื้อแสนสวยบินวนเวียนอยู่ในสวน' },
        { word: 'ก้อนเมฆ', reading: 'ก้อน-เมก', meaning: 'กลุ่มไอน้ำสีขาวที่ลอยรวมตัวกันบนท้องฟ้า', pos: 'noun', example: 'ก้อนเมฆสีขาวลอยเอื่อยอยู่บนฟ้าสีคราม' },
        { word: 'แสงแดด', reading: 'แสง-แดด', meaning: 'แสงสว่างและความอบอุ่นจากดวงอาทิตย์', pos: 'noun', example: 'แสงแดดยามเช้าช่วยให้ต้นไม้เจริญเติบโต' },
        { word: 'อากาศ', reading: 'อา-กาด', meaning: 'ก๊าซรอบตัวเราที่ใช้หายใจ', pos: 'noun', example: 'ใต้ร่มไม้มีอากาศบริสุทธิ์สดชื่น' },
        { word: 'สายฝน', reading: 'สาย-ฝน', meaning: 'หยาดน้ำที่ตกลงมาจากก้อนเมฆสู่พื้นดิน', pos: 'noun', example: 'สายฝนโปรยปรายช่วยให้ผืนดินชุ่มฉ่ำ' },
        { word: 'ปลูก', reading: 'ปฺลูก', meaning: 'นำต้นไม้หรือเมล็ดพันธุ์ลงดินให้เจริญเติบโต', pos: 'verb', example: 'นักเรียนช่วยกันปลูกต้นไม้รอบสนาม' },
        { word: 'รดน้ำ', reading: 'รด-น้ำ', meaning: 'เอาน้ำราดหรือพรมลงบนต้นไม้', pos: 'verb', example: 'น้องรดน้ำแปลงดอกไม้ทุกเช้าเย็น' },
        { word: 'อนุรักษ์', reading: 'อะ-นุ-รัก', meaning: 'ดูแลรักษาและป้องกันไม่ให้เสื่อมสูญ', pos: 'verb', example: 'ทุกคนควรช่วยกันอนุรักษ์ป่าไม้และแหล่งน้ำ' },
        { word: 'เดินเล่น', reading: 'เดิน-เล่น', meaning: 'เดินพักผ่อนชมบรรยากาศอย่างสบายใจ', pos: 'verb', example: 'ครอบครัวไปเดินเล่นรับลมในสวนสาธารณะ' },
        { word: 'มองดู', reading: 'มอง-ดู', meaning: 'เพ่งสายตาชมความงามหรือสังเกตสิ่งต่างๆ', pos: 'verb', example: 'เรานั่งมองดูฝูงปลาแหวกว่ายในลำธาร' },
        { word: 'ผลิบาน', reading: 'ผฺลิ-บาน', meaning: 'ดอกไม้หรือใบอ่อนค่อยๆ คลี่คลายออก', pos: 'verb', example: 'ดอกไม้พากันผลิบานต้อนรับฤดูฝน' },
        { word: 'ดูแล', reading: 'ดู-แล', meaning: 'เอาใจใส่คอยบำรุงรักษาให้ดีอยู่เสมอ', pos: 'verb', example: 'ชาวบ้านช่วยกันดูแลลำคลองให้สะอาด' },
        { word: 'หายใจ', reading: 'หาย-ใจ', meaning: 'สูดอากาศเข้าและระบายออกเพื่อให้มีชีวิต', pos: 'verb', example: 'เราสูดหายใจรับอากาศบริสุทธิ์เต็มปอด' },
        { word: 'สดชื่น', reading: 'สด-ชื่น', meaning: 'เบิกบานแจ่มใส มีชีวิตชีวา', pos: 'adj', example: 'หลังฝนตก อากาศเย็นสบายและสดชื่นมาก' },
        { word: 'ร่มรื่น', reading: 'ร่ม-รื่น', meaning: 'มีร่มเงาเย็นสบายตาและสบายใจ', pos: 'adj', example: 'สวนหลังบ้านร่มรื่นไปด้วยต้นไม้น้อยใหญ่' },
        { word: 'ชุ่มชื้น', reading: 'ชุ่ม-ชื้น', meaning: 'มีความเปียกชื้นพอเหมาะไม่แห้งแล้ง', pos: 'adj', example: 'ผืนป่าชุ่มชื้นด้วยน้ำฝนและน้ำค้าง' },
        { word: 'สวยงาม', reading: 'สวย-งาม', meaning: 'งดงามน่าดู น่าชื่นชม', pos: 'adj', example: 'ทิวทัศน์ริมน้ำยามเย็นสวยงามมาก' },
        { word: 'เงียบสงบ', reading: 'เงียบ-สะ-หฺงบ', meaning: 'ปราศจากเสียงรบกวน ให้ความรู้สึกผ่อนคลาย', pos: 'adj', example: 'ธรรมชาติบนภูเขาเงียบสงบและบริสุทธิ์' },
        { word: 'เขียวขจี', reading: 'เขียว-ขะ-จี', meaning: 'มีสีเขียวสดใสทั่วทั้งบริเวณ', pos: 'adj', example: 'ทุ่งนาและทิวเขาดูเขียวขจีตลอดฤดูฝน' },
      ],
    },
    {
      id: 'family',
      title: 'ครอบครัวและบ้านแสนสุข',
      icon: '🏡',
      words: [
        { word: 'ครอบครัว', reading: 'คฺรอบ-คฺรัว', meaning: 'พ่อ แม่ ลูก และญาติพี่น้องที่อยู่ร่วมกัน', pos: 'noun', example: 'ครอบครัวของฉันรับประทานอาหารเย็นพร้อมหน้า' },
        { word: 'คุณแม่', reading: 'คุน-แม่', meaning: 'มารดาผู้เลี้ยงดูและให้ความรักแก่ลูก', pos: 'noun', example: 'คุณแม่เตรียมอาหารเช้าแสนอร่อยไว้ให้ทุกคน' },
        { word: 'คุณพ่อ', reading: 'คุน-พ่อ', meaning: 'บิดาผู้ดูแลและปกป้องสมาชิกในบ้าน', pos: 'noun', example: 'คุณพ่อช่วยซ่อมรั้วบ้านและตัดแต่งกิ่งไม้' },
        { word: 'น้อง', reading: 'น้อง', meaning: 'ผู้ที่เกิดทีหลังหรืออายุน้อยกว่า', pos: 'noun', example: 'พี่ช่วยสอนน้องอ่านหนังสือนิทานก่อนนอน' },
        { word: 'ครัว', reading: 'คฺรัว', meaning: 'ห้องสำหรับเตรียมและปรุงอาหารในบ้าน', pos: 'noun', example: 'กลิ่นหอมของแกงจืดลอยออกมาจากในครัว' },
        { word: 'ตลาด', reading: 'ตะ-หฺลาด', meaning: 'สถานที่ซื้อขายผัก ผลไม้ และของใช้', pos: 'noun', example: 'คุณยายเดินไปซื้อผลไม้สดที่ตลาดเช้า' },
        { word: 'กะเพรา', reading: 'กะ-เพรา', meaning: 'ผักสวนครัวใบหอมใช้ปรุงอาหารไทย', pos: 'noun', example: 'บ้านเราปลูกต้นกะเพราไว้ริมรั้วหลังบ้าน' },
        { word: 'ผลไม้', reading: 'ผน-ละ-ไม้', meaning: 'ผลของต้นไม้ที่รับประทานได้และมีวิตามิน', pos: 'noun', example: 'ทุกคนกินผลไม้หลังอาหารกลางวัน' },
        { word: 'สวน', reading: 'สวน', meaning: 'บริเวณรอบบ้านที่ใช้ปลูกผักและดอกไม้', pos: 'noun', example: 'คุณตาดูแลต้นไม้ในสวนอย่างเอาใจใส่' },
        { word: 'บ้าน', reading: 'บ้าน', meaning: 'ที่อยู่อาศัยอันอบอุ่นของสมาชิกในครอบครัว', pos: 'noun', example: 'บ้านหลังน้อยของเราสะอาดและน่าอยู่' },
        { word: 'ทำอาหาร', reading: 'ทำ-อา-หาน', meaning: 'ปรุงวัตถุดิบให้สุกเป็นกับข้าว', pos: 'verb', example: 'วันหยุดทุกคนช่วยกันทำอาหารในครัว' },
        { word: 'เก็บกวาด', reading: 'เก็บ-กฺวาด', meaning: 'ทำความสะอาดและจัดสิ่งของให้เข้าที่', pos: 'verb', example: 'ลูกๆ ช่วยกันเก็บกวาดห้องนั่งเล่น' },
        { word: 'พูดคุย', reading: 'พูด-คุย', meaning: 'สนทนาแลกเปลี่ยนเรื่องราวกันอย่างเป็นกันเอง', pos: 'verb', example: 'ตอนเย็นเรานั่งพูดคุยเล่าเรื่องที่โรงเรียน' },
        { word: 'หัวเราะ', reading: 'หัว-เราะ', meaning: 'เปล่งเสียงแสดงความขบขันและมีความสุข', pos: 'verb', example: 'เสียงหัวเราะของครอบครัวดังก้องอบอุ่น' },
        { word: 'พักผ่อน', reading: 'พัก-ผ่อน', meaning: 'หยุดพักกายและใจให้หายเหนื่อย', pos: 'verb', example: 'วันอาทิตย์ทุกคนได้พักผ่อนอยู่กับบ้าน' },
        { word: 'ล้างจาน', reading: 'ล้าง-จาน', meaning: 'ทำความสะอาดภาชนะหลังรับประทานอาหาร', pos: 'verb', example: 'ฉันอาสาล้างจานช่วยคุณแม่หลังมื้อค่ำ' },
        { word: 'เตรียม', reading: 'ตฺเรียม', meaning: 'จัดหาและตระเตรียมสิ่งของให้พร้อมใช้งาน', pos: 'verb', example: 'คุณพ่อเตรียมน้ำดื่มและผลไม้ไว้ต้อนรับแขก' },
        { word: 'ดูแล', reading: 'ดู-แล', meaning: 'เอาใจใส่คอยช่วยเหลือห่วงใยซึ่งกันและกัน', pos: 'verb', example: 'สมาชิกในบ้านคอยดูแลกันยามเจ็บป่วย' },
        { word: 'อบอุ่น', reading: 'อบ-อุ่น', meaning: 'รู้สึกสบายใจและปลอดภัยด้วยความรัก', pos: 'adj', example: 'บรรยากาศในครอบครัวเต็มไปด้วยความอบอุ่น' },
        { word: 'อร่อย', reading: 'อะ-หฺร่อย', meaning: 'มีรสชาติดีถูกปากชวนรับประทาน', pos: 'adj', example: 'ผัดผักฝีมือคุณแม่ทั้งหอมและอร่อยมาก' },
        { word: 'กตัญญู', reading: 'กะ-ตัน-ยู', meaning: 'รู้คุณและตอบแทนพระคุณผู้มีพระคุณ', pos: 'adj', example: 'ลูกที่มีความกตัญญูย่อมเป็นที่รักของทุกคน' },
        { word: 'เรียบร้อย', reading: 'เรียบ-ร้อย', meaning: 'จัดเก็บเป็นระเบียบและประพฤติตัวงดงาม', pos: 'adj', example: 'ห้องนอนที่จัดเก็บเรียบร้อยทำให้น่านอน' },
        { word: 'มีความสุข', reading: 'มี-ความ-สุก', meaning: 'รู้สึกสบายใจ เบิกบาน และพอใจ', pos: 'adj', example: 'การได้อยู่พร้อมหน้าทำให้ทุกคนมีความสุข' },
        { word: 'แข็งแรง', reading: 'แข็ง-แรง', meaning: 'มีสุขภาพสมบูรณ์ ไม่เจ็บป่วยง่าย', pos: 'adj', example: 'อาหารมีประโยชน์ช่วยให้ร่างกายแข็งแรง' },
      ],
    },
    {
      id: 'adventure',
      title: 'สัตว์น่ารักและการผจญภัย',
      icon: '🐘',
      words: [
        { word: 'ช้าง', reading: 'ช้าง', meaning: 'สัตว์เลี้ยงลูกด้วยนมขนาดใหญ่ที่มีงวง', pos: 'noun', example: 'ลูกช้างตัวน้อยเดินตามแม่ไปที่ลำธาร' },
        { word: 'กระต่าย', reading: 'กฺระ-ต่าย', meaning: 'สัตว์ขนปุยหูยาวที่กระโดดได้ว่องไว', pos: 'noun', example: 'กระต่ายสีขาวกระโดดเล่นอยู่ในทุ่งหญ้า' },
        { word: 'เต่า', reading: 'เต่า', meaning: 'สัตว์มีกระดองแข็งที่เดินช้าแต่ใจเย็น', pos: 'noun', example: 'เต่าน้อยค่อยๆ คลานลงไปเล่นน้ำในสระ' },
        { word: 'นกแก้ว', reading: 'นก-แก้ว', meaning: 'นกสีสวยที่ส่งเสียงเจื้อยแจ้วสดใส', pos: 'noun', example: 'นกแก้วบินมาเกาะกิ่งไม้ส่งเสียงทักทาย' },
        { word: 'ลำธาร', reading: 'ลำ-ทาน', meaning: 'ทางน้ำไหลสายเล็กๆ กลางป่าใสสะอาด', pos: 'noun', example: 'สัตว์ป่าพากันมาดื่มน้ำที่ลำธารใส' },
        { word: 'ถ้ำ', reading: 'ถ้ำ', meaning: 'โพรงใหญ่ใต้ภูเขาหินตามธรรมชาติ', pos: 'noun', example: 'เหล่านักสำรวจเดินผ่านปากถ้ำอย่างระวัง' },
        { word: 'แผนที่', reading: 'แผน-ที่', meaning: 'ภาพแสดงเส้นทางและตำแหน่งของสถานที่', pos: 'noun', example: 'กลุ่มเพื่อนกางแผนที่ช่วยกันหาทางกลับ' },
        { word: 'อาหาร', reading: 'อา-หาน', meaning: 'สิ่งที่กินเพื่อหล่อเลี้ยงร่างกายให้มีแรง', pos: 'noun', example: 'สัตว์น้อยใหญ่ช่วยกันหาอาหารไว้แบ่งปัน' },
        { word: 'สะพาน', reading: 'สะ-พาน', meaning: 'สิ่งก่อสร้างสำหรับเดินข้ามแม่น้ำหรือลำธาร', pos: 'noun', example: 'ลูกช้างข้ามสะพานไม้ไปอีกฝั่งอย่างปลอดภัย' },
        { word: 'รอยเท้า', reading: 'รอย-เท้า', meaning: 'ร่องรอยของเท้าที่ประทับไว้บนพื้นดิน', pos: 'noun', example: 'กระต่ายสังเกตรอยเท้าเพื่อตามหาเพื่อน' },
        { word: 'เดินทาง', reading: 'เดิน-ทาง', meaning: 'เคลื่อนที่จากที่หนึ่งไปยังอีกที่หนึ่ง', pos: 'verb', example: 'สัตว์ทั้งสามออกเดินทางสำรวจป่าใหญ่' },
        { word: 'กระโดด', reading: 'กฺระ-โดด', meaning: 'ดีดตัวลอยขึ้นจากพื้นด้วยความคล่องแคล่ว', pos: 'verb', example: 'กระต่ายกระโดดข้ามขอนไม้ได้อย่างง่ายดาย' },
        { word: 'ว่ายน้ำ', reading: 'ว่าย-น้ำ', meaning: 'เคลื่อนที่ไปในน้ำด้วยการใช้ขาหรือครีบ', pos: 'verb', example: 'เต่าและปลาว่ายน้ำแข่งกันอย่างสนุกสนาน' },
        { word: 'ค้นหา', reading: 'ค้น-หา', meaning: 'เสาะแสวงหาสิ่งที่ต้องการให้พบ', pos: 'verb', example: 'นกแก้วช่วยบินสูงเพื่อค้นหาทางออก' },
        { word: 'ซ่อน', reading: 'ซ่อน', meaning: 'แอบปกปิดตัวไม่ให้ใครมองเห็น', pos: 'verb', example: 'ลูกสัตว์ซ่อนตัวหลังพุ่มไม้เมื่อได้ยินเสียงลม' },
        { word: 'ช่วยเหลือ', reading: 'ช่วย-เหฺลือ', meaning: 'ออกแรงช่วยเพื่อนให้พ้นจากอุปสรรค', pos: 'verb', example: 'ช้างใช้งวงช่วยเหลือเต่าที่หงายท้อง' },
        { word: 'บิน', reading: 'บิน', meaning: 'กระพือปีกเคลื่อนที่ไปในอากาศ', pos: 'verb', example: 'ฝูงนกบินกลับรังก่อนพระอาทิตย์ตกดิน' },
        { word: 'แบ่งปัน', reading: 'แบ่ง-ปัน', meaning: 'เฉลี่ยอาหารหรือน้ำดื่มให้เพื่อนร่วมทาง', pos: 'verb', example: 'กระต่ายแบ่งปันแครอตให้เพื่อนๆ กินด้วยกัน' },
        { word: 'กล้าหาญ', reading: 'กฺล้า-หาน', meaning: 'ใจเด็ดเดี่ยวไม่หวาดกลัวต่ออุปสรรค', pos: 'adj', example: 'ความกล้าหาญช่วยให้ทุกคนผ่านพ้นปัญหาได้' },
        { word: 'ว่องไว', reading: 'ว่อง-ไว', meaning: 'เคลื่อนไหวได้รวดเร็วและคล่องแคล่ว', pos: 'adj', example: 'กระต่ายน้อยวิ่งได้ว่องไวมาก' },
        { word: 'ระมัดระวัง', reading: 'ระ-มัด-ระ-วัง', meaning: 'คอยสังเกตอย่างรอบคอบเพื่อไม่ให้เกิดอันตราย', pos: 'adj', example: 'ทุกคนเดินข้ามหินลื่นอย่างระมัดระวัง' },
        { word: 'ปลอดภัย', reading: 'ปฺลอด-ไพ', meaning: 'พ้นจากอันตราย ไม่ได้รับบาดเจ็บ', pos: 'adj', example: 'ในที่สุดสัตว์ทุกตัวก็กลับบ้านอย่างปลอดภัย' },
        { word: 'ตื่นเต้น', reading: 'ตื่น-เต้น', meaning: 'รู้สึกคึกคักใจเต้นแรงเมื่อพบสิ่งแปลกใหม่', pos: 'adj', example: 'การผจญภัยครั้งนี้สนุกและน่าตื่นเต้นมาก' },
        { word: 'ฉลาด', reading: 'ฉะ-หฺลาด', meaning: 'มีไหวพริบคิดแก้ปัญหาได้ดี', pos: 'adj', example: 'นกแก้วที่ฉลาดช่วยนำทางเพื่อนกลับบ้าน' },
      ],
    },
    {
      id: 'virtue',
      title: 'คุณธรรมและการทำความดี',
      icon: '🤝',
      words: [
        { word: 'ความดี', reading: 'ความ-ดี', meaning: 'การกระทำที่ถูกต้องและเป็นประโยชน์ต่อผู้อื่น', pos: 'noun', example: 'การทำความดีเริ่มต้นได้จากเรื่องเล็กๆ รอบตัว' },
        { word: 'เพื่อนบ้าน', reading: 'เพื่อน-บ้าน', meaning: 'ผู้ที่อาศัยอยู่ในละแวกบ้านใกล้เคียงกัน', pos: 'noun', example: 'เพื่อนบ้านต่างยิ้มแย้มและมีน้ำใจต่อกัน' },
        { word: 'คุณยาย', reading: 'คุน-ยาย', meaning: 'แม่ของแม่หรือผู้สูงอายุที่น่านับถือ', pos: 'noun', example: 'เด็กดีช่วยถือของให้คุณยายเดินข้ามถนน' },
        { word: 'กระเป๋า', reading: 'กฺระ-เป๋า', meaning: 'ถุงหรือซองสำหรับใส่เงินและสิ่งของส่วนตัว', pos: 'noun', example: 'น้องพบกระเป๋าสตางค์ตกอยู่หน้าร้านค้า' },
        { word: 'คำพูด', reading: 'คำ-พูด', meaning: 'ถ้อยคำที่เปล่งออกมาสื่อสารกับผู้อื่น', pos: 'noun', example: 'คำพูดไพเราะทำให้ผู้ฟังรู้สึกสบายใจ' },
        { word: 'น้ำใจ', reading: 'น้ำ-ใจ', meaning: 'ความเอื้อเฟื้อเผื่อแผ่และปรารถนาดีต่อกัน', pos: 'noun', example: 'คนไทยมีน้ำใจช่วยเหลือกันเสมอ' },
        { word: 'แบบอย่าง', reading: 'แบบ-อย่าง', meaning: 'การกระทำที่ดีงามซึ่งผู้อื่นยึดถือปฏิบัติตาม', pos: 'noun', example: 'พี่ชายเป็นแบบอย่างที่ดีเรื่องความขยัน' },
        { word: 'โอกาส', reading: 'โอ-กาด', meaning: 'จังหวะหรือเวลาที่เหมาะสมในการทำความดี', pos: 'noun', example: 'เราควรใช้โอกาสนี้กล่าวคำขอบคุณคุณครู' },
        { word: 'เก็บได้', reading: 'เก็บ-ได้', meaning: 'พบและหยิบสิ่งของที่ผู้อื่นทำหล่นไว้', pos: 'verb', example: 'เด็กชายเก็บได้นาฬิกาแล้วนำไปส่งครู' },
        { word: 'ส่งคืน', reading: 'ส่ง-คืน', meaning: 'นำของที่เก็บได้กลับไปมอบให้เจ้าของเดิม', pos: 'verb', example: 'เขารีบส่งคืนกระเป๋าให้เจ้าของทันที' },
        { word: 'ขอบคุณ', reading: 'ขอบ-คุน', meaning: 'กล่าวแสดงความซาบซึ้งเมื่อได้รับความช่วยเหลือ', pos: 'verb', example: 'คุณยายกล่าวขอบคุณเด็กน้อยด้วยความเอ็นดู' },
        { word: 'ขอโทษ', reading: 'ขอ-โทด', meaning: 'กล่าวแสดงความเสียใจเมื่อทำผิดพลาด', pos: 'verb', example: 'เมื่อเดินชนเพื่อน เธอรีบพูดขอโทษทันที' },
        { word: 'ให้อภัย', reading: 'ให้-อะ-ไพ', meaning: 'ไม่ถือโทษโกรธเคืองและพร้อมเริ่มต้นใหม่', pos: 'verb', example: 'เพื่อนที่ดีรู้จักให้อภัยกันเสมอ' },
        { word: 'เคารพ', reading: 'เคา-รบ', meaning: 'แสดงความนับถือและนอบน้อมต่อผู้ใหญ่', pos: 'verb', example: 'นักเรียนยกมือไหว้เคารพคุณครูทุกเช้า' },
        { word: 'เสียสละ', reading: 'เสีย-สะ-หฺละ', meaning: 'ยอมสละความสุขส่วนตัวเพื่อประโยชน์ส่วนรวม', pos: 'verb', example: 'เขายอมเสียสละเวลาว่างมาช่วยงานโรงเรียน' },
        { word: 'ประหยัด', reading: 'ปฺระ-หฺยัด', meaning: 'รู้จักใช้จ่ายและใช้น้ำไฟอย่างคุ้มค่า', pos: 'verb', example: 'เราช่วยกันประหยัดน้ำและปิดไฟเมื่อเลิกใช้' },
        { word: 'อดทน', reading: 'อด-ทน', meaning: 'เข้มแข็งไม่ย่อท้อต่อความเหน็ดเหนื่อยหรือรอคอย', pos: 'verb', example: 'ทุกคนเข้าแถวรอคิวอย่างอดทนและมีวินัย' },
        { word: 'ซื่อสัตย์', reading: 'ซื่อ-สัด', meaning: 'ประพฤติตรงไม่คดโกงและพูดความจริง', pos: 'adj', example: 'เด็กซื่อสัตย์ย่อมได้รับความไว้วางใจจากทุกคน' },
        { word: 'เมตตา', reading: 'เมด-ตา', meaning: 'มีความรักปรารถนาให้ผู้อื่นและสัตว์เป็นสุข', pos: 'adj', example: 'น้องมีเมตตาช่วยให้อาหารลูกสุนัขหลงทาง' },
        { word: 'สุภาพ', reading: 'สุ-พาบ', meaning: 'เรียบร้อย อ่อนน้อม ทั้งกิริยาและวาจา', pos: 'adj', example: 'การพูดจาสุภาพทำให้น่าคบหา' },
        { word: 'เอื้อเฟื้อ', reading: 'เอื้อ-เฟื้อ', meaning: 'มีใจเผื่อแผ่ยินดีช่วยเหลือผู้อื่น', pos: 'adj', example: 'เพื่อนที่เอื้อเฟื้อแบ่งปันดินสอให้กันเสมอ' },
        { word: 'กตัญญู', reading: 'กะ-ตัน-ยู', meaning: 'รู้บุญคุณและปรนนิบัติดูแลผู้มีพระคุณ', pos: 'adj', example: 'ความกตัญญูเป็นเครื่องหมายของคนดี' },
        { word: 'ยินดี', reading: 'ยิน-ดี', meaning: 'รู้สึกดีใจและเต็มใจอย่างยิ่ง', pos: 'adj', example: 'ฉันยินดีที่ได้ช่วยเหลือเพื่อนร่วมชั้น' },
        { word: 'น่าชื่นชม', reading: 'น่า-ชื่น-ชม', meaning: 'สมควรได้รับการยกย่องในความดีงาม', pos: 'adj', example: 'การกระทำของเด็กกลุ่มนี้น่าชื่นชมมาก' },
      ],
    },
    {
      id: 'community',
      title: 'ชุมชนและประเพณีไทย',
      icon: '🌾',
      words: [
        { word: 'หมู่บ้าน', reading: 'หฺมู่-บ้าน', meaning: 'ชุมชนที่มีบ้านเรือนหลายหลังอยู่รวมกัน', pos: 'noun', example: 'หมู่บ้านของเรามีคลองน้ำใสไหลผ่าน' },
        { word: 'วัด', reading: 'วัด', meaning: 'สถานที่ทำบุญและศูนย์รวมจิตใจของชุมชน', pos: 'noun', example: 'ตอนเช้าชาวบ้านพากันไปทำบุญที่วัด' },
        { word: 'ตลาดนัด', reading: 'ตะ-หฺลาด-นัด', meaning: 'ตลาดที่มีพ่อค้าแม่ค้านำของมาขายตามวันนัด', pos: 'noun', example: 'ตลาดนัดวันเสาร์มีขนมพื้นบ้านขายมากมาย' },
        { word: 'ชาวบ้าน', reading: 'ชาว-บ้าน', meaning: 'ผู้คนที่อาศัยร่วมกันในชุมชนหรือท้องถิ่น', pos: 'noun', example: 'ชาวบ้านร่วมแรงร่วมใจทำความสะอาดชุมชน' },
        { word: 'ขนมไทย', reading: 'ขะ-หฺนม-ไท', meaning: 'ขนมพื้นบ้านที่ทำจากกะทิ น้ำตาล และแป้ง', pos: 'noun', example: 'คุณป้าทำขนมไทยห่อใบตองสีสวยน่ากิน' },
        { word: 'สงกรานต์', reading: 'สง-กฺราน', meaning: 'ประเพณีวันขึ้นปีใหม่ไทยที่มีการรดน้ำดำหัว', pos: 'noun', example: 'วันสงกรานต์ครอบครัวมารวมตัวรดน้ำผู้ใหญ่' },
        { word: 'ลอยกระทง', reading: 'ลอย-กฺระ-ทง', meaning: 'ประเพณีลอยกระทงใบตองเพื่อขอขมาสายน้ำ', pos: 'noun', example: 'คืนวันเพ็ญทุกคนไปลอยกระทงริมแม่น้ำ' },
        { word: 'ประเพณี', reading: 'ปฺระ-เพ-นี', meaning: 'สิ่งที่นิยมถือปฏิบัติสืบต่อกันมาแต่โบราณ', pos: 'noun', example: 'เยาวชนช่วยกันสืบสานประเพณีไทยอันดีงาม' },
        { word: 'ดอกไม้', reading: 'ดอก-ไม้', meaning: 'ดอกมะลิและดอกดาวเรืองที่ใช้บูชาพระ', pos: 'noun', example: 'เด็กๆ ช่วยกันร้อยพวงมาลัยดอกไม้หอม' },
        { word: 'รอยยิ้ม', reading: 'รอย-ยิ้ม', meaning: 'สีหน้ายิ้มแย้มแสดงความไมตรีจิต', pos: 'noun', example: 'รอยยิ้มของทุกคนทำให้งานบุญอบอุ่นใจ' },
        { word: 'ทำบุญ', reading: 'ทำ-บุน', meaning: 'การทำความดี ตักบาตร และถวายสิ่งของ', pos: 'verb', example: 'ครอบครัวตื่นเช้าไปทำบุญตักบาตรร่วมกัน' },
        { word: 'ทักทาย', reading: 'ทัก-ทาย', meaning: 'พูดจาไต่ถามทุกข์สุขด้วยไมตรีจิต', pos: 'verb', example: 'เพื่อนบ้านทักทายกันด้วยเสียงสดใส' },
        { word: 'ร่วมมือ', reading: 'ร่วม-มือ', meaning: 'ช่วยกันลงมือทำงานให้สำเร็จพร้อมกัน', pos: 'verb', example: 'ทุกคนร่วมมือจัดเตรียมสถานที่งานวัด' },
        { word: 'ร้องเพลง', reading: 'ร้อง-เพฺลง', meaning: 'ขับร้องบทเพลงพื้นบ้านอย่างสนุกสนาน', pos: 'verb', example: 'กลุ่มเด็กๆ ร้องเพลงพื้นบ้านในงานโรงเรียน' },
        { word: 'ต้อนรับ', reading: 'ต้อน-รับ', meaning: 'เชิญชวนและดูแลผู้มาเยือนด้วยความยินดี', pos: 'verb', example: 'ชาวบ้านต้อนรับแขกผู้มาเยือนอย่างอบอุ่น' },
        { word: 'อนุรักษ์', reading: 'อะ-นุ-รัก', meaning: 'ช่วยกันรักษาศิลปวัฒนธรรมให้คงอยู่', pos: 'verb', example: 'โรงเรียนจัดกิจกรรมอนุรักษ์การละเล่นไทย' },
        { word: 'แต่งกาย', reading: 'แต่ง-กาย', meaning: 'สวมใส่เสื้อผ้าให้เหมาะสมกับโอกาส', pos: 'verb', example: 'นักเรียนแต่งกายด้วยชุดผ้าไทยสวยงาม' },
        { word: 'จัดเตรียม', reading: 'จัด-ตฺเรียม', meaning: 'รวบรวมและวางแผนจัดสิ่งของให้พร้อม', pos: 'verb', example: 'ผู้ใหญ่ช่วยกันจัดเตรียมกระทงใบตอง' },
        { word: 'สนุกสนาน', reading: 'สะ-หฺนุก-สะ-หฺนาน', meaning: 'รื่นเริงบันเทิงใจไม่น่าเบื่อ', pos: 'adj', example: 'งานประเพณีประจำปีจัดขึ้นอย่างสนุกสนาน' },
        { word: 'พร้อมเพรียง', reading: 'พฺร้อม-เพฺรียง', meaning: 'ทำสิ่งต่างๆ ร่วมกันเป็นอันหนึ่งอันเดียว', pos: 'adj', example: 'ชาวบ้านช่วยกันเก็บขยะอย่างพร้อมเพรียง' },
        { word: 'ร่มเย็น', reading: 'ร่ม-เย็น', meaning: 'สงบสุขและสบายกายสบายใจ', pos: 'adj', example: 'ชุมชนที่น่าอยู่ทำให้ผู้คนอยู่ร่วมกันอย่างร่มเย็น' },
        { word: 'งดงาม', reading: 'งด-งาม', meaning: 'สวยงามประณีตน่าภาคภูมิใจ', pos: 'adj', example: 'ขบวนแห่ในวันงานงดงามตระการตามาก' },
        { word: 'มีน้ำใจ', reading: 'มี-น้ำ-ใจ', meaning: 'เอื้ออาทรและแบ่งปันความสุขให้แก่กัน', pos: 'adj', example: 'ผู้คนในหมู่บ้านมีน้ำใจไมตรีต่อกันเสมอ' },
        { word: 'คึกคัก', reading: 'คึก-คัก', meaning: 'มีชีวิตชีวา เต็มไปด้วยผู้คนและเสียงหัวเราะ', pos: 'adj', example: 'บรรยากาศยามเช้าที่ตลาดนัดคึกคักมาก' },
      ],
    },
  ];

  // Categories compatible with general story writing when teacher picks a single category
  const INCOMPATIBLE_CATEGORY_NOTICE = {
    royal: 'คำราชาศัพท์ (เน้นเรื่องเล่าในวัง ไม่ปนกับคำทั่วไป)',
    idioms: 'สำนวนไทย',
  };

  function sanitize(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function mulberry32(seed) {
    let a = (Number(seed) || 1) >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleWithRng(items, rng) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function countGraphemes(str) {
    const text = String(str || '').trim();
    if (!text) return 0;
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      let c = 0;
      const seg = new Intl.Segmenter('th', { granularity: 'grapheme' });
      for (const _ of seg.segment(text)) c++;
      return c;
    }
    return text.length;
  }

  function countSyllables(item) {
    if (window.ThaiVocabSheet100 && typeof window.ThaiVocabSheet100.countWordSyllables === 'function') {
      return window.ThaiVocabSheet100.countWordSyllables(item);
    }
    const r = String((item && item.reading) || '').trim();
    if (r.includes('-')) return r.split(/[-\s]+/).filter(Boolean).length;
    return 1;
  }

  function sortThai(items) {
    if (window.ThaiVocabSheet100 && typeof window.ThaiVocabSheet100.sortWordsThai === 'function') {
      return window.ThaiVocabSheet100.sortWordsThai(items);
    }
    const collator = (typeof Intl !== 'undefined' && Intl.Collator) ? new Intl.Collator('th') : null;
    return items.slice().sort((a, b) => {
      const wa = String((a && a.word) || '');
      const wb = String((b && b.word) || '');
      return collator ? collator.compare(wa, wb) : wa.localeCompare(wb, 'th');
    });
  }

  function formatWord(item, highlightIrregular) {
    if (window.ThaiVocabSheet100 && typeof window.ThaiVocabSheet100.formatWordHtml === 'function') {
      return window.ThaiVocabSheet100.formatWordHtml(item, { highlightIrregular });
    }
    return sanitize(item && item.word ? item.word : '');
  }

  function parseCustomWordsText(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return [];
    const tokens = text
      .split(/[\n,;\t]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const seen = new Set();
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const w = tokens[i];
      if (seen.has(w)) continue;
      seen.add(w);
      const found = lookupWordInGameData(w);
      out.push(found || { word: w, reading: '', meaning: '', pos: '', example: '' });
    }
    return out;
  }

  function lookupWordInGameData(word) {
    if (typeof window === 'undefined' || !window.GAME_DATA || !window.GAME_DATA.words) return null;
    const wordsMap = window.GAME_DATA.words;
    const slugs = Object.keys(wordsMap);
    for (let s = 0; s < slugs.length; s++) {
      const list = Array.isArray(wordsMap[slugs[s]]) ? wordsMap[slugs[s]] : [];
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        if (it && it.content_status !== 'quarantined' && String(it.word || '').trim() === word) {
          return Object.assign({}, it, { _categorySlug: slugs[s] });
        }
      }
    }
    return null;
  }

  function pickBalancedThemeWords(themeWords, count, rng) {
    const nouns = shuffleWithRng(themeWords.filter((w) => w.pos === 'noun'), rng);
    const verbs = shuffleWithRng(themeWords.filter((w) => w.pos === 'verb'), rng);
    const adjs = shuffleWithRng(themeWords.filter((w) => w.pos === 'adj'), rng);

    // Target roughly 40% nouns, 35% verbs, 25% adjectives so every set forms a real story
    const targetNouns = Math.max(2, Math.round(count * 0.4));
    const targetVerbs = Math.max(2, Math.round(count * 0.35));
    const targetAdjs = Math.max(1, count - targetNouns - targetVerbs);

    const picked = [];
    const used = new Set();
    const takeFrom = (arr, limit) => {
      let taken = 0;
      for (let i = 0; i < arr.length && taken < limit && picked.length < count; i++) {
        if (!used.has(arr[i].word)) {
          picked.push(Object.assign({}, arr[i]));
          used.add(arr[i].word);
          taken++;
        }
      }
    };

    takeFrom(nouns, targetNouns);
    takeFrom(verbs, targetVerbs);
    takeFrom(adjs, targetAdjs);

    if (picked.length < count) {
      const rest = shuffleWithRng(themeWords.filter((w) => !used.has(w.word)), rng);
      takeFrom(rest, count - picked.length);
    }
    return picked;
  }

  function pickSentenceWords(options) {
    const opts = options || {};
    const source = opts.source || 'theme';
    const count = Math.max(4, Math.min(20, Number(opts.count) || 10));
    const seed = opts.seed != null ? Number(opts.seed) : (Date.now() & 0x7fffffff);
    const rng = mulberry32(seed);
    const shouldSort = opts.sortThai !== false;

    let selected = [];
    let sourceLabel = '';
    let themeIdUsed = opts.themeId || 'auto';

    if (source === 'custom') {
      const custom = parseCustomWordsText(opts.customWordsText);
      selected = custom.slice(0, count);
      sourceLabel = 'คำบังคับกำหนดเอง';
    } else if (source === 'pinned') {
      const pinned = Array.isArray(opts.pinnedWords) ? opts.pinnedWords : [];
      selected = shuffleWithRng(pinned, rng).slice(0, Math.min(count, pinned.length));
      sourceLabel = 'คำที่ครูปักหมุด';
    } else if (source === 'category') {
      const slug = opts.categorySlug || 'lesson';
      const grade = opts.grade && opts.grade !== 'all' ? opts.grade : null;
      const wordsMap = (typeof window !== 'undefined' && window.GAME_DATA && window.GAME_DATA.words) || {};
      const cats = (typeof window !== 'undefined' && window.GAME_DATA && window.GAME_DATA.categories) || [];
      const catMeta = cats.find((c) => c.slug === slug);
      const rawList = Array.isArray(wordsMap[slug]) ? wordsMap[slug] : [];

      // Keep words concise and story-friendly (avoid overly long phrases or high syllable counts)
      let pool = rawList.filter((item) => {
        if (!item || item.content_status === 'quarantined') return false;
        if (grade && item.grade !== grade) return false;
        const w = String(item.word || '').trim();
        if (!w || countGraphemes(w) > 10 || countGraphemes(w) < 2) return false;
        if (slug !== 'royal' && slug !== 'idioms' && countSyllables(item) > 3) return false;
        return true;
      });
      if (pool.length < count) {
        pool = rawList.filter((item) => item && item.content_status !== 'quarantined' && (!grade || item.grade === grade));
      }
      // Deduplicate by word
      const seen = new Set();
      const deduped = [];
      for (let i = 0; i < pool.length; i++) {
        const w = String(pool[i].word || '').trim();
        if (!seen.has(w)) {
          seen.add(w);
          deduped.push(Object.assign({}, pool[i], { _categorySlug: slug }));
        }
      }
      selected = shuffleWithRng(deduped, rng).slice(0, Math.min(count, deduped.length));
      sourceLabel = catMeta ? `หมวด ${catMeta.title}` : `หมวด ${slug}`;
    } else {
      // Default: 'theme' — coherent single story theme, never mixing incompatible registers
      let theme = null;
      if (opts.themeId && opts.themeId !== 'auto') {
        theme = STORY_THEMES.find((t) => t.id === opts.themeId) || null;
      }
      if (!theme) {
        const idx = Math.floor(rng() * STORY_THEMES.length);
        theme = STORY_THEMES[idx];
      }
      themeIdUsed = theme.id;
      selected = pickBalancedThemeWords(theme.words, count, rng);
      sourceLabel = `ธีม: ${theme.title}`;
    }

    if (shouldSort) {
      selected = sortThai(selected);
    }

    return {
      words: selected,
      source,
      themeId: themeIdUsed,
      sourceLabel,
      seed,
    };
  }

  function renderStudentStorySheet(words, opts) {
    const count = words.length;
    const cols = count <= 8 ? 4 : (count <= 10 ? 5 : 4);
    const rows = Math.max(1, Math.ceil(count / cols));
    const showSyllables = opts.showSyllables !== false;
    const highlightIrregular = opts.highlightIrregular !== false;
    const showMidline = opts.showMidline !== false;
    const lineCount = Number(opts.lineCount) === 12 ? 12 : 15;
    const gradeLabel = opts.grade === 'all' || !opts.grade ? 'ป.4–ป.6' : opts.grade;

    let cellsHtml = '';
    for (let r = 0; r < rows; r++) {
      cellsHtml += '<tr>';
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const item = words[idx];
        if (!item) {
          cellsHtml += '<td class="sw-word-cell sw-word-empty"></td>';
          continue;
        }
        const sylCount = countSyllables(item);
        const wordHtml = formatWord(item, true);
        cellsHtml += `
          <td class="sw-word-cell">
            <span class="sw-word-check" aria-hidden="true">☐</span>
            <span class="sw-word-num">${idx + 1}.</span>
            <div class="sw-word-main">${wordHtml}</div>
            <span class="cell-syllable" aria-label="${sylCount} พยางค์">${sylCount}</span>
          </td>`;
      }
      cellsHtml += '</tr>';
    }

    let linesHtml = '';
    for (let i = 0; i < lineCount; i++) {
      linesHtml += `
        <div class="writing-line-row">
          <div class="midline-guide"></div>
          <div class="baseline-guide"></div>
        </div>`;
    }

    return `
  <section class="sheet story-student-sheet">
    <header class="sheet-head">
      <div class="head-top">
        <div class="head-title">${sanitize(opts.title || 'ใบงานคัดลายมือและแต่งเรื่องจากคำบังคับ')}</div>
        <div class="head-meta">${sanitize(gradeLabel)} · ${sanitize(opts.sourceLabel || '')} · ${count} คำ</div>
      </div>
      <div class="student-bar">
        <span>ชื่อ–นามสกุล .................................................................</span>
        <span>ชั้น ...............</span>
        <span>เลขที่ .........</span>
        <span class="score-pill">คะแนน ........ / ${count}</span>
      </div>
    </header>

    <div class="part-box part-words">
      <div class="part-title">
        <span>ส่วนที่ 1 : คำบังคับ (${count} คำ)</span>
        <span class="part-hint">นำคำต่อไปนี้ไปคัดลายมือและแต่งเป็น 1 เรื่อง · ติ๊ก ☐ เมื่อใช้คำแล้ว</span>
      </div>
      <table class="sw-words-table">
        <tbody>${cellsHtml}</tbody>
      </table>
    </div>

    <div class="part-box part-writing">
      <div class="part-title">
        <span>ส่วนที่ 2 : คัดลายมือและแต่งเรื่องจากคำบังคับข้างต้น</span>
        <span class="part-hint">แต่งให้เป็นเนื้อเรื่องเดียวกัน 1 เรื่อง (ไม่จำกัดบรรทัดต่อคำ)</span>
      </div>
      <div class="story-title-row">
        <span class="story-title-lbl">ชื่อเรื่อง</span>
        <span class="story-title-line"></span>
      </div>
      <div class="writing-lines-wrap ${showMidline ? 'has-midline' : 'no-midline'} lines-${lineCount}">
        ${linesHtml}
      </div>
    </div>

    <footer class="sheet-foot">
      <span class="foot-left">
        <span>โรงเรียนบ้านคำไผ่ · แบบฝึกแต่งเรื่องจากคำบังคับ</span>
        <span class="foot-legend-irreg">· สีไม่ตรงมาตรา: <b class="irreg-kok">กก</b> <b class="irreg-kod">กด</b> <b class="irreg-kon">กน</b> <b class="irreg-kob">กบ</b></span>
        <span class="foot-legend-syl">· มุมล่างขวา = พยางค์</span>
      </span>
      <span>วันที่ ..... / ......... / 25..... · ผู้ตรวจ ...............................</span>
    </footer>
  </section>`;
  }

  function renderTeacherGuideSheet(words, opts) {
    const rowsHtml = words.map((item, idx) => {
      const sylCount = countSyllables(item);
      const wordHtml = formatWord(item, true);
      return `
      <div class="tk-item">
        <div class="tk-item-head">
          <span class="tk-num">${idx + 1}.</span>
          <span class="tk-word">${wordHtml}</span>
          ${item.reading ? `<span class="tk-reading">[${sanitize(item.reading)} · ${sylCount} พยางค์]</span>` : `<span class="tk-reading">[${sylCount} พยางค์]</span>`}
        </div>
        ${item.meaning ? `<div class="tk-meaning"><strong>ความหมาย:</strong> ${sanitize(item.meaning)}</div>` : ''}
        ${item.example ? `<div class="tk-example"><strong>ตัวอย่างประโยค:</strong> ${sanitize(item.example)}</div>` : ''}
      </div>`;
    }).join('');

    return `
  <section class="sheet story-teacher-sheet">
    <header class="sheet-head">
      <div class="head-top">
        <div class="head-title">แนวทางการสอนและตรวจใบงานสำหรับครู — ${sanitize(opts.sourceLabel || '')}</div>
        <div class="head-meta">${words.length} คำบังคับ</div>
      </div>
    </header>
    <div class="tk-rubric">
      <strong>เกณฑ์แนะนำการตรวจ:</strong> 1) ใช้คำบังคับครบตามจำนวน (${words.length} คำ) · 2) เนื้อเรื่องเชื่อมโยงต่อเนื่องเป็นเรื่องเดียวกัน · 3) ตัวสะกดถูกต้อง · 4) คัดลายมือตัวบรรจงเต็ม/ครึ่งบรรทัดสะอาดเรียบร้อย
    </div>
    <div class="tk-list">
      ${rowsHtml}
    </div>
    <footer class="sheet-foot">
      <span>เอกสารสำหรับครูผู้สอน · คลังคำศัพท์ภาษาไทย ป.4–ป.6</span>
      <span>ทั้งหมด ${words.length} คำ</span>
    </footer>
  </section>`;
  }

  function renderSentenceSheetDocument(config) {
    const opts = Object.assign({
      count: 10,
      source: 'theme',
      themeId: 'auto',
      sortThai: true,
      showMidline: true,
      lineCount: 15,
      showSyllables: true,
      highlightIrregular: true,
      includeTeacherKey: true,
      grade: 'all',
    }, config || {});

    const words = Array.isArray(opts.words) ? opts.words : [];
    const showMidline = opts.showMidline !== false;
    const showSyllables = opts.showSyllables !== false;
    const highlightIrregular = opts.highlightIrregular !== false;
    const docTitle = sanitize(opts.title || 'ใบงานคัดลายมือและแต่งเรื่องจากคำบังคับ');
    const studentHtml = renderStudentStorySheet(words, opts);
    const teacherHtml = opts.includeTeacherKey ? renderTeacherGuideSheet(words, opts) : '';

    const wrapClasses = [
      'pages-wrap',
      opts.highlightIrregular === false ? 'is-irregular-off' : '',
      opts.showSyllables === false ? 'is-syllables-all-off' : '',
    ].filter(Boolean).join(' ');

    const themeOptionsHtml = [
      `<option value="auto" ${opts.themeId === 'auto' ? 'selected' : ''}>🎲 สุ่มธีมเนื้อเรื่องอัตโนมัติ</option>`,
      ...STORY_THEMES.map((t) => `<option value="${t.id}" ${opts.themeId === t.id ? 'selected' : ''}>${t.icon} ${sanitize(t.title)}</option>`),
    ].join('');

    return `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
<title>${docTitle}</title>
<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  @page {
    size: A4 portrait;
    margin: 9mm 11mm;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    font-family: 'Sarabun', sans-serif;
    color: #0f172a;
    background: #e2e8f0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .preview-toolbar {
    position: sticky;
    top: 0;
    z-index: 50;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    padding: 10px 16px;
    background: #0f172a;
    color: #f8fafc;
    box-shadow: 0 4px 12px rgba(0,0,0,0.25);
  }
  .preview-toolbar-left {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .preview-toolbar-title {
    font-size: 14px;
    font-weight: 700;
    color: #fbbf24;
  }
  .preview-toolbar-hint {
    font-size: 12px;
    color: #cbd5e1;
  }
  .preview-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .pselect {
    border: 1px solid rgba(255,255,255,0.25);
    background: #1e293b;
    color: #f8fafc;
    padding: 6px 10px;
    border-radius: 8px;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .pbtn {
    border: 1px solid rgba(255,255,255,0.2);
    background: #1e293b;
    color: #f8fafc;
    padding: 6px 11px;
    border-radius: 8px;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .pbtn:hover { background: #334155; }
  .pbtn.is-active { background: #0369a1; border-color: #38bdf8; color: #ffffff; }
  .pbtn-primary { background: #0284c7; border-color: #0284c7; }
  .pbtn-primary:hover { background: #0369a1; }
  .pbtn-pdf { background: #059669; border-color: #059669; }
  .pbtn-pdf:hover { background: #047857; }

  .pages-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 16px 8px 32px;
  }
  .sheet {
    width: 188mm;
    height: 278mm;
    background: #ffffff;
    padding: 3.5mm 4.5mm;
    box-shadow: 0 6px 20px rgba(15, 23, 42, 0.18);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 2.5mm;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
  }
  .sheet:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .sheet-head {
    border-bottom: 1.5px solid #1e293b;
    padding-bottom: 1.5mm;
    flex-shrink: 0;
  }
  .head-top {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  .head-title {
    font-size: 13.5pt;
    font-weight: 800;
    color: #0f172a;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .head-meta {
    font-size: 9.5pt;
    font-weight: 600;
    color: #475569;
    white-space: nowrap;
  }
  .student-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    margin-top: 1.2mm;
    font-size: 10pt;
    font-weight: 500;
  }
  .score-pill {
    border: 1px solid #334155;
    border-radius: 4px;
    padding: 0.4mm 2mm;
    font-weight: 700;
    font-size: 9.5pt;
    white-space: nowrap;
  }

  .part-box {
    display: flex;
    flex-direction: column;
    gap: 1.5mm;
  }
  .part-words {
    flex-shrink: 0;
  }
  .part-writing {
    flex: 1 1 auto;
    min-height: 0;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 2mm 3mm 2.5mm;
    background: #ffffff;
  }
  .part-title {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    font-size: 10.5pt;
    font-weight: 700;
    color: #0f172a;
    border-left: 3.5px solid #0284c7;
    padding-left: 2mm;
  }
  .part-hint {
    font-size: 8.5pt;
    font-weight: 500;
    color: #475569;
  }

  .sw-words-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  .sw-word-cell {
    position: relative;
    border: 1px solid #475569;
    background: #f8fafc;
    height: 13mm;
    padding: 1mm 2mm;
    text-align: center;
    vertical-align: middle;
  }
  .sw-word-empty {
    background: #ffffff;
    border-style: dashed;
    border-color: #cbd5e1;
  }
  .sw-word-num {
    position: absolute;
    top: 0.5mm;
    left: 1mm;
    font-size: 7pt;
    font-weight: 600;
    color: #64748b;
    line-height: 1;
  }
  .sw-word-check {
    position: absolute;
    top: 0.4mm;
    right: 1mm;
    font-size: 8.5pt;
    color: #475569;
    line-height: 1;
  }
  .sw-word-main {
    font-size: 13.5pt;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.15;
    padding: 0 2mm;
  }
  .cell-syllable {
    position: absolute;
    bottom: 0.45mm;
    right: 0.8mm;
    font-size: 6.8pt;
    font-weight: 700;
    line-height: 1;
    padding: 0.25mm 1mm;
    border-radius: 2.5px;
    background: #e0f2fe;
    color: #0369a1;
    border: 0.5px solid #bae6fd;
  }
  .pages-wrap.is-syllables-all-off .cell-syllable,
  .pages-wrap.is-syllables-all-off .foot-legend-syl {
    display: none;
  }
  .irreg-char { font-weight: 800; }
  .irreg-kok { color: #6d28d9; }
  .irreg-kod { color: #dc2626; }
  .irreg-kon { color: #2563eb; }
  .irreg-kob { color: #059669; }
  .pages-wrap.is-irregular-off .irreg-char {
    color: inherit;
    font-weight: inherit;
  }
  .pages-wrap.is-irregular-off .foot-legend-irreg {
    display: none;
  }

  .story-title-row {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    margin-top: 1mm;
    margin-bottom: 4.5mm;
    flex-shrink: 0;
  }
  .story-title-lbl {
    font-size: 10.5pt;
    font-weight: 700;
    color: #0f172a;
    white-space: nowrap;
  }
  .story-title-line {
    flex: 1;
    border-bottom: 1.2px dotted #334155;
    height: 6.5mm;
  }

  .writing-lines-wrap {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .writing-line-row {
    flex: 1 1 0;
    min-height: 0;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
  }
  .midline-guide {
    position: absolute;
    left: 0;
    right: 0;
    top: 52%;
    border-top: 0.8px dashed #94a3b8;
    pointer-events: none;
  }
  .writing-lines-wrap.no-midline .midline-guide {
    display: none;
  }
  .baseline-guide {
    width: 100%;
    border-bottom: 1px solid #334155;
  }

  .sheet-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    border-top: 1px solid #cbd5e1;
    padding-top: 1mm;
    font-size: 8pt;
    color: #475569;
    flex-shrink: 0;
  }
  .foot-left {
    display: flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .story-teacher-sheet {
    height: auto;
    min-height: 278mm;
    overflow: visible;
    justify-content: flex-start;
  }
  .tk-rubric {
    font-size: 9.5pt;
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 2mm 3mm;
    color: #1e293b;
  }
  .tk-list {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2.5mm 4mm;
    flex: 1 1 auto;
    align-content: start;
  }
  .tk-item {
    border-bottom: 0.7px dotted #cbd5e1;
    padding-bottom: 1.5mm;
    font-size: 9pt;
    line-height: 1.35;
  }
  .tk-item-head {
    display: flex;
    align-items: baseline;
    gap: 4px;
    flex-wrap: wrap;
  }
  .tk-num { font-weight: 700; color: #0369a1; }
  .tk-word { font-size: 10.5pt; font-weight: 700; color: #0f172a; }
  .tk-reading { font-size: 8.5pt; color: #475569; }
  .tk-meaning { color: #334155; margin-top: 0.5mm; }
  .tk-example { color: #1e293b; margin-top: 0.4mm; font-style: italic; }

  @media print {
    html, body { background: #ffffff !important; }
    .no-print { display: none !important; }
    .pages-wrap { padding: 0; gap: 0; display: block; }
    .sheet {
      width: 100% !important;
      height: 278mm !important;
      padding: 0 !important;
      box-shadow: none !important;
      margin: 0 !important;
    }
    .story-teacher-sheet {
      height: auto !important;
      min-height: 278mm !important;
    }
  }
</style>
</head>
<body>
  <div class="preview-toolbar no-print">
    <div class="preview-toolbar-left">
      <div class="preview-toolbar-title">✍️ พรีวิวใบงานแต่งเรื่องจากคำบังคับ (A4 แนวตั้ง 2 ส่วน)</div>
      <div class="preview-toolbar-hint">ส่วนที่ 1 คำบังคับเกี่ยวเนื่องกัน · ส่วนที่ 2 เส้นประครึ่งบรรทัดสำหรับแต่ง 1 เรื่องต่อเนื่อง · กด "บันทึกเป็น PDF" → Save as PDF</div>
    </div>
    <div class="preview-actions">
      ${opts.source === 'theme' ? `<select class="pselect" id="sel-theme-sentence" aria-label="เลือกธีมเนื้อเรื่อง">${themeOptionsHtml}</select>` : ''}
      ${(opts.source === 'theme' || opts.source === 'category') ? `
        <select class="pselect" id="sel-count-sentence" aria-label="จำนวนคำบังคับ">
          <option value="8" ${opts.count === 8 ? 'selected' : ''}>8 คำ</option>
          <option value="10" ${opts.count === 10 ? 'selected' : ''}>10 คำ</option>
          <option value="12" ${opts.count === 12 ? 'selected' : ''}>12 คำ</option>
          <option value="15" ${opts.count === 15 ? 'selected' : ''}>15 คำ</option>
          <option value="20" ${opts.count === 20 ? 'selected' : ''}>20 คำ</option>
        </select>` : ''}
      <button type="button" class="pbtn ${showMidline ? 'is-active' : ''}" id="btn-toggle-midline">${showMidline ? '📏 เส้นครึ่งบรรทัด: เปิด' : '📏 เส้นครึ่งบรรทัด: ปิด'}</button>
      <button type="button" class="pbtn" id="btn-toggle-line-density">${opts.lineCount === 12 ? '📝 บรรทัด: 12 (กว้าง)' : '📝 บรรทัด: 15 (ปกติ)'}</button>
      <button type="button" class="pbtn ${showSyllables ? 'is-active' : ''}" id="btn-toggle-syl-sentence">${showSyllables ? '🔢 พยางค์: เปิด' : '🔢 พยางค์: ปิด'}</button>
      <button type="button" class="pbtn ${highlightIrregular ? 'is-active' : ''}" id="btn-toggle-irreg-sentence">${highlightIrregular ? '🎨 สีตัวสะกด: เปิด' : '🎨 สีตัวสะกด: ปิด'}</button>
      ${(opts.source === 'theme' || opts.source === 'category') ? '<button type="button" class="pbtn" id="btn-reroll-sentence">🎲 สุ่มชุดใหม่</button>' : ''}
      <button type="button" class="pbtn pbtn-pdf" onclick="window.print()">📄 บันทึกเป็น PDF</button>
      <button type="button" class="pbtn pbtn-primary" onclick="window.print()">🖨️ สั่งพิมพ์</button>
      <button type="button" class="pbtn" onclick="window.close()">✖️ ปิด</button>
    </div>
  </div>
  <main class="${wrapClasses}" id="sentence-pages-wrap">
    ${studentHtml}
    ${teacherHtml}
  </main>
  <script>
  (function () {
    var wrap = document.getElementById('sentence-pages-wrap');
    var btnMid = document.getElementById('btn-toggle-midline');
    var btnSyl = document.getElementById('btn-toggle-syl-sentence');
    var btnIrreg = document.getElementById('btn-toggle-irreg-sentence');
    var btnDensity = document.getElementById('btn-toggle-line-density');
    var btnReroll = document.getElementById('btn-reroll-sentence');
    var selTheme = document.getElementById('sel-theme-sentence');
    var selCount = document.getElementById('sel-count-sentence');

    var midOn = ${showMidline ? 'true' : 'false'};
    var sylOn = ${showSyllables ? 'true' : 'false'};
    var irregOn = ${highlightIrregular ? 'true' : 'false'};

    if (btnMid) {
      btnMid.addEventListener('click', function () {
        midOn = !midOn;
        var linesWrap = document.querySelector('.writing-lines-wrap');
        if (linesWrap) {
          linesWrap.classList.toggle('has-midline', midOn);
          linesWrap.classList.toggle('no-midline', !midOn);
        }
        btnMid.classList.toggle('is-active', midOn);
        btnMid.textContent = midOn ? '📏 เส้นครึ่งบรรทัด: เปิด' : '📏 เส้นครึ่งบรรทัด: ปิด';
        if (window.__onStateChangeSentence) window.__onStateChangeSentence({ showMidline: midOn });
      });
    }
    if (btnSyl) {
      btnSyl.addEventListener('click', function () {
        sylOn = !sylOn;
        if (wrap) wrap.classList.toggle('is-syllables-all-off', !sylOn);
        btnSyl.classList.toggle('is-active', sylOn);
        btnSyl.textContent = sylOn ? '🔢 พยางค์: เปิด' : '🔢 พยางค์: ปิด';
        if (window.__onStateChangeSentence) window.__onStateChangeSentence({ showSyllables: sylOn });
      });
    }
    if (btnIrreg) {
      btnIrreg.addEventListener('click', function () {
        irregOn = !irregOn;
        if (wrap) wrap.classList.toggle('is-irregular-off', !irregOn);
        btnIrreg.classList.toggle('is-active', irregOn);
        btnIrreg.textContent = irregOn ? '🎨 สีตัวสะกด: เปิด' : '🎨 สีตัวสะกด: ปิด';
        if (window.__onStateChangeSentence) window.__onStateChangeSentence({ highlightIrregular: irregOn });
      });
    }
    if (btnDensity) {
      btnDensity.addEventListener('click', function () {
        if (window.__toggleDensitySentence) window.__toggleDensitySentence();
      });
    }
    if (btnReroll) {
      btnReroll.addEventListener('click', function () {
        if (window.__rerollSentence) window.__rerollSentence();
      });
    }
    if (selTheme) {
      selTheme.addEventListener('change', function () {
        if (window.__changeThemeSentence) window.__changeThemeSentence(selTheme.value);
      });
    }
    if (selCount) {
      selCount.addEventListener('change', function () {
        if (window.__changeCountSentence) window.__changeCountSentence(Number(selCount.value));
      });
    }
  })();
  </script>
</body>
</html>`;
  }

  function openPreviewWindow(config) {
    const win = window.open('', '_blank');
    if (!win) return null;

    let currentCfg = Object.assign({
      source: 'theme',
      themeId: 'auto',
      count: 10,
      sortThai: true,
      showMidline: true,
      lineCount: 15,
      showSyllables: true,
      highlightIrregular: true,
      includeTeacherKey: true,
      grade: 'all',
      seed: (Date.now() ^ Math.floor(Math.random() * 1e6)) & 0x7fffffff,
    }, config || {});

    const writeDoc = (cfg) => {
      currentCfg = cfg;
      const picked = pickSentenceWords(cfg);
      const html = renderSentenceSheetDocument(Object.assign({}, cfg, {
        words: picked.words,
        sourceLabel: cfg.sourceLabel || picked.sourceLabel,
      }));
      win.document.open();
      win.document.write(html);
      win.document.close();

      win.__onStateChangeSentence = function (patch) {
        currentCfg = Object.assign({}, currentCfg, patch || {});
      };
      win.__toggleDensitySentence = function () {
        writeDoc(Object.assign({}, currentCfg, { lineCount: currentCfg.lineCount === 12 ? 15 : 12 }));
      };
      win.__changeThemeSentence = function (themeId) {
        writeDoc(Object.assign({}, currentCfg, {
          themeId,
          seed: (Date.now() ^ Math.floor(Math.random() * 1e6)) & 0x7fffffff,
        }));
      };
      win.__changeCountSentence = function (count) {
        writeDoc(Object.assign({}, currentCfg, { count }));
      };
      win.__rerollSentence = function () {
        writeDoc(Object.assign({}, currentCfg, {
          seed: (Date.now() ^ Math.floor(Math.random() * 1e6)) & 0x7fffffff,
        }));
      };
    };

    writeDoc(currentCfg);
    return win;
  }

  window.ThaiSentenceSheet = {
    STORY_THEMES,
    INCOMPATIBLE_CATEGORY_NOTICE,
    sanitize,
    parseCustomWordsText,
    pickSentenceWords,
    renderSentenceSheetDocument,
    openPreviewWindow,
  };
})();
