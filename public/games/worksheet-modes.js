(function enhanceWorksheetModes() {
  const baseRender = typeof window.render === 'function'
    ? window.render
    : (window.KampaiTopicWorksheet && typeof window.KampaiTopicWorksheet.render === 'function'
      ? window.KampaiTopicWorksheet.render
      : null);
  const controls = document.querySelector('.toolbar-ctrls');
  const pageCountSelect = document.getElementById('selPageCount');
  const styleSelect = document.getElementById('selStyle');
  const countSelect = document.getElementById('selCount');

  if (typeof baseRender !== 'function' || !controls || !pageCountSelect || !styleSelect) return;

  function normalizePageCountOptions(selectEl) {
    if (!selectEl || selectEl.dataset.fixedPages) return;
    const isColorFillPack = Boolean(document.querySelector('script[src*="color-fill-pack.js"]'));
    if (isColorFillPack) return;

    const previousValue = selectEl.value || '1';
    const extraOptions = Array.from(selectEl.options)
      .filter((opt) => Number(opt.value) > 10)
      .map((opt) => ({ value: opt.value, text: opt.textContent }));

    const optionsHtml = [];
    for (let n = 1; n <= 10; n += 1) {
      const label = n === 1 ? 'สร้าง 1 หน้า' : `สร้าง ${n} หน้าพร้อมกัน`;
      optionsHtml.push(`<option value="${n}">${label}</option>`);
    }
    extraOptions.forEach((opt) => {
      optionsHtml.push(`<option value="${opt.value}">${opt.text}</option>`);
    });

    selectEl.innerHTML = optionsHtml.join('');
    if (Array.from(selectEl.options).some((opt) => opt.value === previousValue)) {
      selectEl.value = previousValue;
    }
  }

  normalizePageCountOptions(pageCountSelect);

  const modeSelect = document.createElement('select');
  modeSelect.className = 't-select';
  modeSelect.id = 'selUseMode';
  modeSelect.setAttribute('aria-label', 'วัตถุประสงค์การใช้ใบงาน');
  modeSelect.innerHTML = [
    '<option value="standard">ใช้สอน: ใบงานปกติ</option>',
    '<option value="differentiated">ใช้สอน: แยกระดับ A–B–C</option>',
    '<option value="exit">ใช้สอน: ตรวจเร็วท้ายคาบ</option>',
    '<option value="diagnostic">ใช้สอน: วินิจฉัยก่อนเรียน</option>',
    '<option value="remedial">ใช้สอน: ซ่อมเสริมเฉพาะจุด</option>'
  ].join('');
  styleSelect.insertAdjacentElement('afterend', modeSelect);

  let numberingSelect = document.getElementById('selNumbering');
  const createdNumberingSelect = !numberingSelect;
  if (!numberingSelect) {
    numberingSelect = document.createElement('select');
    numberingSelect.className = 't-select';
    numberingSelect.id = 'selNumbering';
    numberingSelect.setAttribute('aria-label', 'การรันเลขข้อข้ามหน้า');
    numberingSelect.innerHTML = [
      '<option value="auto" selected>เลขข้อ: ต่อเนื่องอัตโนมัติ</option>',
      '<option value="always_continuous">เลขข้อ: ต่อเนื่องเสมอ</option>',
      '<option value="per_page">เลขข้อ: เริ่ม 1 ทุกหน้า</option>'
    ].join('');
    pageCountSelect.insertAdjacentElement('afterend', numberingSelect);
  }

  let savedPageCount = pageCountSelect.value;
  let savedStyle = styleSelect.value;
  let savedCount = countSelect?.value || '';
  let previousMode = 'standard';

  const subjectGuides = [
    {
      match: 'data-chart-worksheet',
      skills: ['อ่านตารางข้อมูล', 'กำหนดสเกล', 'สร้างแผนภูมิ', 'เปรียบเทียบค่า', 'สรุปจากข้อมูล'],
      steps: ['อ่านชื่อชุดข้อมูลและหน่วย', 'หาค่ามากสุดเพื่อกำหนดสเกล', 'วางแท่งหรือสัญลักษณ์ให้ตรงค่า', 'คำนวณผลต่างหรือผลรวม', 'เขียนข้อสรุปพร้อมหน่วย']
    },
    {
      match: 'fact-opinion-worksheet',
      skills: ['อ่านใจความ', 'หาคำบอกเหตุ', 'จำแนกข้อความ', 'ยกหลักฐาน', 'อธิบายเหตุผล'],
      steps: ['อ่านข้อความให้จบ', 'ขีดคำที่แสดงข้อมูลหรือความรู้สึก', 'ถามว่าตรวจสอบได้หรือไม่', 'เลือกประเภทข้อความ', 'เขียนหลักฐานสนับสนุน']
    },
    {
      match: 'phonics-worksheet',
      skills: ['รู้รูปตัวอักษร', 'เชื่อมเสียง', 'หาเสียงต้น/ท้าย', 'แยกเสียงประสม', 'เขียนคำตัวอย่าง'],
      steps: ['ดูตัวอักษรหรือกลุ่มเสียง', 'ฟังเสียงจากสื่อ', 'ออกเสียงช้า ๆ', 'วงคำที่มีเสียงเป้าหมาย', 'เขียนคำเพิ่มอีกหนึ่งคำ']
    },
    {
      match: 'water-cycle-worksheet',
      skills: ['เรียงลำดับ', 'ใช้คำวิทยาศาสตร์', 'เชื่อมเหตุและผล', 'อ่านแผนภาพ', 'อธิบายความเป็นวัฏจักร'],
      steps: ['หาพลังงานเริ่มต้น', 'เรียงระเหยและควบแน่น', 'เชื่อมหยาดน้ำฟ้ากับการรวมตัว', 'เขียนเหตุผลของแต่ละลูกศร', 'ตรวจว่าลำดับวนกลับจุดเริ่มได้']
    },
    {
      match: 'food-label-worksheet',
      skills: ['อ่านหน่วยบริโภค', 'หาค่าสารอาหาร', 'คูณตามจำนวนที่กิน', 'เปรียบเทียบค่า', 'ตัดสินใจพร้อมเหตุผล'],
      steps: ['อ่านหนึ่งหน่วยบริโภค', 'วงค่าที่โจทย์ถาม', 'คูณเมื่อกินมากกว่าหนึ่งหน่วย', 'เปรียบเทียบกับเป้าหมายสุขภาพ', 'เขียนคำเลือกโดยอ้างค่าจากฉลาก']
    },
    {
      match: 'rect-area-worksheet',
      skills: ['เลือกสูตร', 'อ่านค่าจากรูป', 'แทนค่า', 'คำนวณ', 'เขียนหน่วย²'],
      steps: ['ระบุชนิดรูป', 'วงค่าที่โจทย์ให้', 'เลือกสูตรพื้นที่', 'แทนค่าและคำนวณ', 'เติมตารางหน่วย']
    },
    {
      match: 'multiplication-worksheet',
      skills: ['ค่าประจำหลัก', 'ตั้งคูณ', 'คูณทีละหลัก', 'ทดเลข', 'ตรวจผลคูณ'],
      steps: ['จัดตัวเลขให้ตรงหลัก', 'คูณจากหลักหน่วย', 'เขียนตัวทด', 'รวมผลคูณย่อย', 'ประมาณค่าเพื่อตรวจ']
    },
    {
      match: 'division-worksheet',
      skills: ['ตั้งหาร', 'เลือกจำนวนคูณ', 'ลบระหว่างขั้น', 'จัดการเศษ', 'ตรวจผลหาร'],
      steps: ['เขียนตัวตั้งและตัวหาร', 'หารทีละหลัก', 'คูณกลับ', 'ลบแล้วดึงหลักถัดไป', 'ตรวจด้วยผลหาร × ตัวหาร']
    },
    {
      match: 'short-division-worksheet',
      skills: ['ตั้งหารสั้น', 'หารทีละหลัก', 'ทดเศษ', 'เขียนผลหาร', 'ตรวจด้วยคูณ'],
      steps: ['เขียนตัวหาร ) ตัวตั้ง', 'หารทีละหลัก', 'ทดเศษตัวเล็กหน้าหลักถัดไป', 'เขียนผลหารใต้เส้น', 'ตรวจด้วยผลหาร × ตัวหาร']
    },
    {
      match: 'divide-by-2-worksheet',
      skills: ['แบ่งครึ่ง', 'คิดครึ่งหนึ่ง', 'แยกหลัก', 'ตรวจด้วย ×2', 'สรุปคำตอบ'],
      steps: ['อ่านตัวตั้งที่เป็นเลขคู่', 'คิด ? + ? = ตัวตั้ง', 'แยกหลักเมื่อเลขใหญ่', 'ตรวจคำตอบ × 2', 'เขียนคำตอบ']
    },
    {
      match: 'math-24-worksheet',
      skills: ['วางแผนหา 24', 'ใช้เลขครบ 4 ตัว', 'คำนวณทีละขั้น', 'ตรวจผล', 'เลือกกลยุทธ์'],
      steps: ['ดูเลข 4 ตัวและเป้า 24', 'หาคู่คูณ/บวกใกล้ 24', 'คำนวณทีละขั้น', 'ตรวจใช้ครบ 4 ตัว', 'ยืนยันผลได้ 24']
    },
    {
      match: 'angle-worksheet',
      skills: ['ดูรูปมุม', 'เทียบกับ 90°', 'จำแนกชนิด', 'อ่านขนาด', 'อธิบายเหตุผล'],
      steps: ['หาจุดมุมและแขนมุม', 'เทียบกับมุมฉาก 90°', 'เลือกแหลม/ฉาก/ป้าน/ตรง', 'อ่านหรือประมาณองศา', 'เขียนเหตุผลสั้น ๆ']
    },
    {
      match: 'decimal-worksheet',
      skills: ['อ่านค่าประจำหลัก', 'จัดจุดทศนิยม', 'เปรียบเทียบ', 'บวกลบ', 'ใช้ในชีวิตจริง'],
      steps: ['เขียนตารางหลัก', 'จัดจุดทศนิยมให้ตรง', 'เทียบหรือคำนวณทีละหลัก', 'ตรวจด้วยประมาณค่า', 'ตอบพร้อมหน่วย']
    },
    {
      match: 'number-line-worksheet',
      skills: ['ระบุตำแหน่ง', 'เปรียบเทียบซ้าย–ขวา', 'เรียงลำดับ', 'กระโดดบวกลบ', 'ทำเครื่องหมาย'],
      steps: ['ดูปลายเส้นและขีด', 'หาตำแหน่งของจำนวน', 'เทียบซ้ายน้อยกว่าขวามากกว่า', 'กระโดดทีละช่องถ้าโจทย์บวกลบ', 'ทำเครื่องหมายและสรุป']
    },
    {
      match: 'plant-parts-worksheet',
      skills: ['ระบุส่วนพืช', 'อธิบายหน้าที่', 'เชื่อมอาหาร', 'เรียงการเติบโต', 'ให้เหตุผล'],
      steps: ['ดูรูป/โจทย์', 'เลือกส่วน ราก ลำต้น ใบ ดอก', 'อธิบายหน้าที่', 'เชื่อมชีวิตประจำวัน', 'สรุปคำตอบ']
    },
    {
      match: 'food-chain-worksheet',
      skills: ['เรียงห่วงโซ่', 'ระบุบทบาท', 'อ่านลูกศรพลังงาน', 'วิเคราะห์ผลกระทบ', 'ยกตัวอย่าง'],
      steps: ['หาผู้ผลิต', 'เรียงผู้บริโภค', 'ระบุผู้ย่อยสลาย', 'ดูทิศทางลูกศร', 'วิเคราะห์ถ้าขาดตัวใด']
    },
    {
      match: 'moon-phases-worksheet',
      skills: ['เรียงข้างขึ้น', 'เรียกชื่อเฟส', 'ดูรูปร่าง', 'อธิบายเหตุ', 'เชื่อมดวงอาทิตย์'],
      steps: ['ดูวงจันทร์', 'เรียงลำดับ', 'เรียกชื่อเฟส', 'เชื่อมแสงอาทิตย์', 'สรุป']
    },
    {
      match: 'digestive-worksheet',
      skills: ['เรียงทางเดินอาหาร', 'หน้าที่อวัยวะ', 'เปรียบเทียบส่วน', 'ดูแลสุขภาพ', 'ให้เหตุผล'],
      steps: ['เรียงปาก→…→ลำไส้', 'จับคู่หน้าที่', 'เปรียบเทียบส่วน', 'เชื่อมพฤติกรรมสุขภาพ', 'สรุป']
    },
    {
      match: 'food-groups-worksheet',
      skills: ['จัดหมู่ 5 หมู่', 'อธิบายประโยชน์', 'จัดจานสมดุล', 'เลือกอาหาร', 'วางแผนมื้อ'],
      steps: ['ดูอาหาร', 'เลือกหมู่', 'อธิบายประโยชน์', 'วางแผนจาน', 'สรุป']
    },
    {
      match: 'handwash-worksheet',
      skills: ['เรียง 7 ขั้น', 'อธิบายวิธีทำ', 'บอกเหตุผล', 'เลือกเวลาล้าง', 'ไม่ข้ามขั้น'],
      steps: ['นึก 7 ขั้น', 'เรียงลำดับ', 'อธิบายวิธี', 'บอกทำไม', 'เชื่อมชีวิตประจำวัน']
    },
    {
      match: 'bone-muscle-worksheet',
      skills: ['ระบุกระดูก/กล้ามเนื้อ/ข้อต่อ', 'อธิบายหน้าที่', 'วิธีดูแล', 'เชื่อมอาหารออกกำลัง', 'ป้องกันบาดเจ็บ'],
      steps: ['ระบุส่วน', 'อธิบายหน้าที่', 'หาปัญหา', 'เลือกวิธีดูแล', 'สรุปผล']
    },
    {
      match: 'waste-sort-worksheet',
      skills: ['จำแนกถัง', 'ใช้เกณฑ์แยก', 'อธิบายเหตุผล', 'แนวปฏิบัติโรงเรียน', 'ลดขยะ'],
      steps: ['สังเกตขยะ', 'ใช้เกณฑ์', 'เลือกถัง', 'อธิบายเหตุผล', 'บอกแนวปฏิบัติ']
    },
    {
      match: 'community-jobs-worksheet',
      skills: ['ระบุอาชีพ', 'จัดกลุ่มบริการ/ผลิต/ค้า', 'อธิบายหน้าที่', 'ประโยชน์ชุมชน', 'สำรวจตัวเอง'],
      steps: ['อ่านหน้าที่', 'ระบุอาชีพ', 'จัดกลุ่ม', 'บอกประโยชน์', 'เชื่อมความสนใจ']
    },
    {
      match: 'good-citizen-worksheet',
      skills: ['อ่านสถานการณ์', 'เลือกการกระทำ', 'เชื่อมคุณธรรม', 'ให้เหตุผล', 'นำไปใช้'],
      steps: ['อ่านสถานการณ์', 'เลือกพฤติกรรม', 'วงคุณธรรม', 'เขียนเหตุผล', 'นำไปใช้']
    },
    {
      match: 'sufficiency-worksheet',
      skills: ['จำ 3 ห่วง', 'จำ 2 เงื่อนไข', 'เลือกห่วงตามสถานการณ์', 'วางแผนพอเพียง', 'ให้เหตุผล'],
      steps: ['ดูแผนภาพ 3 ห่วง', 'ดู 2 เงื่อนไข', 'อ่านสถานการณ์', 'เลือกห่วง/เงื่อนไข', 'เขียนการกระทำ']
    },
    {
      match: 'reading-hub-worksheet',
      skills: ['อ่านใจความ', 'หาหลักฐาน', 'แยกรายละเอียด', 'อนุมาน', 'สรุป'],
      steps: ['อ่านข้อความทั้งหมด', 'ขีดหลักฐาน', 'ติ๊ก ใจความ/รายละเอียด/อนุมาน', 'เขียนสรุปสั้น', 'ตรวจว่าตรงหลักฐาน']
    },
    {
      match: 'writing-hub-worksheet',
      skills: ['วางแผนเรื่อง', 'เขียนเริ่ม–เหตุการณ์–จบ', 'ตรวจภาษา', 'แก้ประโยค', 'เขียนใหม่'],
      steps: ['ใส่ช่อง เริ่ม|เหตุการณ์|จบ', 'ร่างประโยค', 'หาจุดผิด', 'แก้ในช่องถูก', 'อ่านทวน']
    },
    {
      match: 'grammar-hub-worksheet',
      skills: ['จำแนกชนิดคำ', 'หาประธาน', 'หากริยา', 'หากรรม', 'จัด S→V→O'],
      steps: ['อ่านประโยค', 'ติ๊กชนิดคำ', 'ใส่ช่อง S V O', 'ตรวจลำดับ', 'สรุปกฎ']
    },
    {
      match: 'sentence-hub-worksheet',
      skills: ['จำแนกชนิดประโยค', 'รวมประโยค', 'แยกส่วน', 'ใช้คำเชื่อม', 'ตรวจความหมาย'],
      steps: ['อ่านประโยค', 'ติ๊กชนิด', 'ใช้ word-bank รวม', 'จัด SVO', 'อ่านทวนความหมาย']
    },
    {
      match: 'grammar-mini-worksheet',
      skills: ['แยกเอก/พหู', 'เลือก is/are', 'เลือก a/an', 'เลือก this/that', 'เขียนประโยค'],
      steps: ['หา clue เอก/พหูหรือเสียงต้น', 'เลือกกฎ', 'เขียนประโยค', 'ยก evidence', 'ตรวจ']
    },
    {
      match: 'sight-words-worksheet',
      skills: ['จำความหมายคำ', 'ใช้ word-bank', 'เติมในประโยค', 'เปรียบเทียบคำ', 'สร้างประโยค'],
      steps: ['ดูคำใน bank', 'เลือกความหมาย', 'เติมในประโยค', 'เขียนประโยคเอง', 'ตรวจคำสะกด']
    },
    {
      match: 'follow-instructions-worksheet',
      skills: ['อ่านคำกริยาคำสั่ง', 'หาคำเป้า', 'Circle', 'Underline', 'Tick'],
      steps: ['อ่านคำสั่งครบ', 'วงคำกริยา', 'หาคำเป้า', 'ทำตามคำสั่ง', 'ตรวจว่าทำครบ']
    },
    {
      match: 'fraction-hub-worksheet',
      skills: ['อ่านเศษ/ส่วน', 'ดูแถบเศษส่วน', 'เปรียบเทียบ', 'ย่อขยาย', 'บวกลบส่วนเท่า'],
      steps: ['ดูแถบหรือสัญลักษณ์', 'หาเศษกับส่วน', 'เปรียบเทียบหรือทำส่วนเท่า', 'คำนวณ', 'สรุปคำตอบ']
    },
    {
      match: 'word-problem-hub-worksheet',
      skills: ['อ่านโจทย์', 'เลือกเครื่องหมาย', 'เขียนสมการ', 'คำนวณ', 'ตรวจคำตอบ'],
      steps: ['ขีดคำสำคัญ', 'เลือก + − × ÷', 'เขียนสมการ', 'คำนวณ', 'ตรวจด้วยย้อนกลับ']
    },
    {
      match: 'bar-chart-worksheet',
      skills: ['อ่านตาราง', 'อ่านแท่ง', 'เปรียบเทียบ', 'หาผลรวม', 'กำหนดสเกล'],
      steps: ['อ่านค่าจากตาราง', 'ดูความสูงแท่ง', 'เปรียบเทียบหรือรวม', 'ตรวจสเกล', 'สรุป']
    },
    {
      match: 'decimal-hub-worksheet',
      skills: ['อ่านทศนิยม', 'จัดค่าประจำหลัก', 'เปรียบเทียบ', 'บวกลบจัดจุด', 'สรุป'],
      steps: ['เขียนตารางหลัก', 'จัดจุดให้ตรง', 'เทียบหรือคำนวณ', 'ตรวจ', 'ตอบ']
    },
    {
      match: 'geometry-hub-worksheet',
      skills: ['จำแนกรูป', 'จำแนกมุม', 'หาเส้นรอบ', 'หาพื้นที่', 'เลือกสูตร'],
      steps: ['ดูรูป', 'ติ๊กชนิด', 'เลือกสูตร', 'คำนวณ', 'สรุปพร้อมหน่วย']
    },
    {
      match: 'fraction-pieces-worksheet',
      skills: ['อ่านแถบเศษส่วน', 'เปรียบเทียบ', 'ย่อขยาย', 'บวกส่วนเท่า', 'สรุป'],
      steps: ['ดูแถบ', 'หาเศษ/ส่วน', 'เทียบหรือคำนวณ', 'ย่อถ้าได้', 'ตอบ']
    },
    {
      match: 'script-hub-worksheet',
      skills: ['จำแนกพยัญชนะ', 'รู้สระ', 'รู้วรรณยุกต์', 'สะกดคำ', 'แยกพยางค์'],
      steps: ['ดูตัวอักษร', 'นึกกฎ', 'เลือกชนิด', 'เขียน/สะกด', 'ตรวจ']
    },
    {
      match: 'idiom-hub-worksheet',
      skills: ['อ่านสำนวน', 'หาความหมาย', 'ใช้ในบริบท', 'ยกตัวอย่าง', 'สรุป'],
      steps: ['อ่านสำนวน', 'ตีความ', 'เลือกความหมาย', 'ใช้ในประโยค', 'ตรวจ']
    },
    {
      match: 'poetry-hub-worksheet',
      skills: ['อ่านบทร้อยกรอง', 'หาสัมผัส', 'รู้ฉันทลักษณ์', 'ตีความ', 'สรุป'],
      steps: ['อ่านบท', 'หาสัมผัส/จังหวะ', 'ใช้กฎ', 'ตีความ', 'สรุป']
    },
    {
      match: 'punctuation-hub-worksheet',
      skills: ['รู้เครื่องหมาย', 'เลือกใช้', 'ใส่ในประโยค', 'ตรวจความหมาย', 'สรุป'],
      steps: ['ดูประโยค', 'เลือกเครื่องหมาย', 'ใส่ตำแหน่ง', 'อ่านทวน', 'สรุป']
    },
    {
      match: 'literature-hub-worksheet',
      skills: ['อ่านเรื่อง', 'วิเคราะห์ตัวละคร', 'หาข้อคิด', 'เชื่อมชีวิต', 'สรุป'],
      steps: ['อ่านใจความ', 'วิเคราะห์', 'หาข้อคิด', 'เชื่อมตนเอง', 'สรุป']
    },
    {
      match: 'thai-word-types-worksheet',
      skills: ['จำแนกนาม', 'จำแนกกริยา', 'จำแนกคุณศัพท์', 'วิเคราะห์ในประโยค', 'สรุป'],
      steps: ['ดูคำ', 'ดูหน้าที่', 'ติ๊กชนิด', 'ตรวจในประโยค', 'สรุป']
    },
    {
      match: 'thailand-hub-worksheet',
      skills: ['รู้ภูมิภาค', 'วัฒนธรรม', 'ประวัติศาสตร์', 'หน้าที่พลเมือง', 'ให้เหตุผล'],
      steps: ['จำแนกหัวข้อ', 'หาหลักฐาน', 'เลือกคำตอบ', 'เขียนเหตุผล', 'สรุป']
    },
    {
      match: 'color-wheel-worksheet',
      skills: ['รู้แม่สี', 'ผสมสี', 'วรรณะอุ่น/เย็น', 'คู่ตัด', 'เลือกตามอารมณ์'],
      steps: ['ดูวงล้อ', 'ระบุแม่สี/คู่ผสม', 'ได้สีผลลัพธ์', 'จัดวรรณะ', 'สรุป']
    },
    {
      match: 'vocab-grammar-worksheet',
      skills: ['อ่านคำ', 'จำแนกหลักภาษา', 'เลือกคำตอบ', 'เขียนสะกด', 'ตรวจความหมาย'],
      steps: ['อ่านคำให้ครบพยางค์', 'สังเกตตัวสะกดหรือหน้าที่คำ', 'นึกถึงกฎที่เกี่ยวข้อง', 'เขียนคำตอบให้ครบ', 'อ่านทวนความหมาย']
    },
    {
      match: 'grammar-vocab-worksheet',
      skills: ['อ่านคำสั่ง', 'รู้คำศัพท์', 'เลือกกฎไวยากรณ์', 'ผันคำ', 'ตรวจประโยค'],
      steps: ['อ่านประโยคทั้งหมด', 'หาคำสำคัญ', 'เลือกกฎไวยากรณ์', 'เติมหรือผันคำ', 'อ่านประโยคซ้ำอีกครั้ง']
    },
    {
      match: 'science-explorer-worksheet',
      skills: ['สังเกตข้อมูล', 'จำแนก', 'เชื่อมเหตุผล', 'ใช้คำวิทยาศาสตร์', 'สรุปผล'],
      steps: ['อ่านข้อมูลหรือภาพ', 'ระบุสิ่งที่โจทย์ถาม', 'เชื่อมกับหลักวิทยาศาสตร์', 'ตัดตัวเลือกที่ไม่เกี่ยว', 'สรุปด้วยคำของตนเอง']
    },
    {
      match: 'coding-social-worksheet',
      skills: ['อ่านคำสั่ง', 'เรียงขั้นตอน', 'แปลสัญลักษณ์', 'เลือกอย่างปลอดภัย', 'อธิบายเหตุผล'],
      steps: ['หาเป้าหมายของภารกิจ', 'แยกเป็นขั้นตอนสั้น ๆ', 'อ่านสัญลักษณ์ทีละตัว', 'ตรวจความปลอดภัยและมารยาท', 'อธิบายเหตุผลของคำตอบ']
    },
    {
      match: 'states-of-matter-worksheet',
      skills: ['จำแนกสถานะ', 'อธิบายสมบัติ', 'เปลี่ยนสถานะ', 'ยกตัวอย่าง', 'สรุป'],
      steps: ['ดูตัวอย่าง', 'เลือกสถานะ', 'อธิบายสมบัติ', 'เชื่อมการเปลี่ยนสถานะ', 'สรุป']
    },
    {
      match: 'vertebrate-sort-worksheet',
      skills: ['จำแนกสัตว์มีกระดูกสันหลัง', 'ใช้เกณฑ์', 'ยกตัวอย่าง', 'เปรียบเทียบ', 'สรุป'],
      steps: ['ดูลักษณะ', 'ใช้เกณฑ์กลุ่ม', 'จัดกลุ่ม', 'ยกตัวอย่าง', 'สรุป']
    },
    {
      match: 'thailand-map-worksheet',
      skills: ['อ่านแผนที่', 'ระบุภูมิภาค', 'หาจังหวัด', 'เปรียบเทียบ', 'สรุป'],
      steps: ['ดูแผนที่', 'หาภูมิภาค', 'ระบุตำแหน่ง', 'เชื่อมความรู้', 'สรุป']
    },
    {
      match: 'sukhothai-timeline-worksheet',
      skills: ['เรียงเหตุการณ์', 'อ่านเส้นเวลา', 'เชื่อมประวัติ', 'ให้เหตุผล', 'สรุป'],
      steps: ['ดูเส้นเวลา', 'เรียงเหตุการณ์', 'เชื่อมบุคคล/สถานที่', 'อธิบายความสำคัญ', 'สรุป']
    },
    {
      match: 'dictionary-worksheet',
      skills: ['หาคำในพจนานุกรม', 'อ่านคำจำกัดความ', 'ใช้ในประโยค', 'เลือกความหมาย', 'สรุป'],
      steps: ['หาคำ', 'อ่านความหมาย', 'เลือกความหมายที่ตรงบริบท', 'สร้างประโยค', 'ตรวจ']
    },
    {
      match: 'synonym-worksheet',
      skills: ['หาคำพ้อง', 'เปรียบเทียบความหมาย', 'ใช้แทนกัน', 'เลือกคำเหมาะบริบท', 'สรุป'],
      steps: ['อ่านคำ', 'นึกคำพ้อง', 'เทียบความหมาย', 'ใช้ในประโยค', 'ตรวจ']
    },
    {
      match: 'implied-meaning-worksheet',
      skills: ['อ่านนัย', 'หาเจตนา', 'แยกความหมายตรง/อ้อม', 'ให้เหตุผล', 'สรุป'],
      steps: ['อ่านข้อความ', 'หาคำใบ้', 'ตีความนัย', 'เลือกคำตอบ', 'อธิบาย']
    },
    {
      match: 'narration-style-worksheet',
      skills: ['จำแนกการเล่า', 'มุมมองผู้เล่า', 'น้ำเสียง', 'เชื่อมตัวอย่าง', 'สรุป'],
      steps: ['อ่านข้อความ', 'ดูมุมมอง', 'จำแนกสไตล์', 'ยกหลักฐาน', 'สรุป']
    },
    {
      match: 'sentence-structure-worksheet',
      skills: ['วิเคราะห์โครงสร้าง', 'หาประธานกริยา', 'จัดเรียง', 'ตรวจความหมาย', 'สรุป'],
      steps: ['อ่านประโยค', 'หาส่วนประกอบ', 'จัดโครงสร้าง', 'ตรวจ', 'สรุป']
    },
    {
      match: 'color-mix-worksheet',
      skills: ['จำแม่สี', 'ผสมสีทุติยภูมิ', 'แยกวรรณะ', 'เลือกสีตามอารมณ์', 'สรุป'],
      steps: ['ดูแม่สี', 'ผสมคู่สี', 'ตั้งชื่อสีที่ได้', 'จัดวรรณะ', 'สรุป']
    },
    {
      match: 'clock-worksheet',
      skills: ['แยกเข็มสั้น/ยาว', 'อ่านชั่วโมง', 'อ่านนาที', 'คิดเวลาผ่านไป', 'เขียนเวลา'],
      steps: ['ดูเข็มสั้น = ชั่วโมง', 'ดูเข็มยาว = นาที (×5)', 'อ่านเวลารวม', 'บวก/ลบเวลาถ้าโจทย์ถาม', 'เขียนคำตอบพร้อมหน่วย']
    },
    {
      match: 'money-change-worksheet',
      skills: ['อ่านราคา', 'อ่านเงินที่จ่าย', 'ตั้งลบ', 'หาเงินทอน', 'ตรวจว่าพอจ่าย'],
      steps: ['วงราคาของและเงินที่จ่าย', 'ตรวจว่าจ่าย ≥ ราคา', 'ตั้งสมการ จ่าย − ราคา', 'คำนวณเงินทอน', 'ตอบพร้อมหน่วยบาท']
    },
    {
      match: 'light-sort-worksheet',
      skills: ['สังเกตวัสดุ', 'ดูแสงผ่าน', 'จัดทึบแสง', 'จัดโปร่งแสง', 'จัดโปร่งใส'],
      steps: ['ดูวัสดุในโจทย์', 'ถามว่าแสงผ่านไหม', 'ถามว่าภาพชัดไหม', 'ติ๊ก ทึบ/โปร่งแสง/โปร่งใส', 'เขียนเหตุผลสั้น']
    },
    {
      match: 'first-aid-worksheet',
      skills: ['อ่านสถานการณ์', 'ใช้ RICE', 'ห้ามเลือด', 'ดูแลแผลไหม้', 'เรียกผู้ใหญ่'],
      steps: ['ระบุอาการบาดเจ็บ', 'เลือกหลัก RICE หรือห้ามเลือด/ไหม้', 'ลงขั้นตอนช่วยเหลือ', 'บอกสิ่งที่ห้ามทำ', 'สรุปเมื่อไหร่ต้องเรียกผู้ใหญ่']
    },
    {
      match: 'exercise-care-worksheet',
      skills: ['อบอุ่นร่างกาย', 'พักเป็นช่วง', 'ใช้ RICE', 'ดื่มน้ำ', 'ขอความช่วยเหลือ'],
      steps: ['ดูสถานการณ์ก่อน/ระหว่าง/หลังออกกำลัง', 'เลือกอบอุ่น พัก หรือ RICE', 'ลงขั้นตอนดูแล', 'เชื่อมความปลอดภัย', 'สรุปการป้องกันบาดเจ็บ']
    },
    {
      match: 'symmetry-worksheet',
      skills: ['หาแกนสมมาตร', 'พับเทียบรูป', 'จำแนกสมมาตร', 'ตรวจตัวอักษร', 'วาดแกน'],
      steps: ['ดูรูปหรือตัวอักษร', 'นึกเส้นพับกลาง', 'เทียบสองข้างทับกันไหม', 'ติ๊ก สมมาตร/ไม่สมมาตร', 'วาดหรือสรุปแกน']
    },
    {
      match: 'online-safety-worksheet',
      skills: ['ตั้งรหัสผ่านดี', 'ปกป้องข้อมูลส่วนตัว', 'ไม่คลิกลิงก์แปลก', 'ขออนุญาตผู้ใหญ่', 'รายงานอันตราย'],
      steps: ['อ่านสถานการณ์ออนไลน์', 'ติ๊กหัวข้อเสี่ยง', 'เลือกการกระทำที่ปลอดภัย', 'เขียนเหตุผล', 'สรุปเมื่อไหร่ต้องบอกผู้ใหญ่']
    },
    {
      match: 'past-tense-mini-worksheet',
      skills: ['เลือก was/were', 'ผันกริยา -ed', 'จำ irregular', 'ใช้คำบอกเวลาอดีต', 'เขียนประโยคอดีต'],
      steps: ['ดูประธานและคำบอกเวลา', 'ติ๊ก was/were / -ed / irregular', 'แปลงรูปฐานเป็นอดีต', 'เติมในประโยค', 'อ่านทวนความหมาย']
    }
  ];

  function getSubjectGuide() {
    return subjectGuides.find((guide) => window.location.pathname.includes(guide.match)) || {
      skills: ['อ่านโจทย์', 'เลือกหลัก', 'ลงมือทำ', 'เขียนคำตอบ', 'ตรวจคำตอบ'],
      steps: ['อ่านโจทย์ช้า ๆ', 'ขีดเส้นใต้คำสำคัญ', 'เลือกหลักหรือวิธีคิด', 'ลงมือทำ', 'ตรวจคำตอบอีกครั้ง']
    };
  }

  function setForcedControls(mode) {
    const forced = mode !== 'standard';
    if (previousMode === 'standard' && forced) {
      savedPageCount = pageCountSelect.value;
      savedStyle = styleSelect.value;
      if (countSelect) savedCount = countSelect.value;
    }
    if (!forced && previousMode !== 'standard') {
      pageCountSelect.value = savedPageCount;
      styleSelect.value = savedStyle;
      if (countSelect && savedCount) countSelect.value = savedCount;
    }
    if (forced) {
      styleSelect.value = 'standard';
      pageCountSelect.value = mode === 'differentiated' ? '3' : '1';
      if (countSelect) countSelect.value = countSelect.dataset.standardCount || countSelect.dataset.fixedCount || '10';
    }
    pageCountSelect.disabled = forced;
    styleSelect.disabled = forced;
    if (countSelect) countSelect.disabled = forced;
    previousMode = mode;
  }

  function addBadge(sheet, text) {
    const titleRow = sheet.querySelector('.sheet-title');
    if (!titleRow) return;
    const badge = document.createElement('span');
    badge.className = 'worksheet-mode-badge';
    badge.textContent = text;
    titleRow.appendChild(badge);
  }

  function addNote(sheet, html) {
    const directions = sheet.querySelector('.directions');
    if (!directions) return;
    const note = document.createElement('div');
    note.className = 'worksheet-mode-note';
    note.innerHTML = html;
    directions.appendChild(note);
  }

  function trimToFive(sheet) {
    const questions = sheet.querySelector('.questions');
    if (!questions) return [];
    const items = Array.from(questions.querySelectorAll('.q'));
    const fixedCount = Number(document.getElementById('selCount')?.dataset.fixedCount);
    const limit = Number.isInteger(fixedCount) && fixedCount > 0 ? fixedCount : 5;
    items.slice(limit).forEach((item) => item.remove());
    questions.classList.toggle('worksheet-mode-five', limit === 5);
    return items.slice(0, limit);
  }

  function addExitReflection(sheet) {
    const box = document.createElement('div');
    box.className = 'worksheet-mode-reflection';
    box.innerHTML = '<strong>สะท้อนการเรียนรู้:</strong> วันนี้ฉันเข้าใจ ________________________________ &nbsp; สิ่งที่ยังสงสัย ________________________________';
    sheet.querySelector('.questions')?.insertAdjacentElement('afterend', box);
  }

  const DIAG_HINT_KEY = 'kampai_ws_diag_hint';

  function worksheetPathKey() {
    try {
      return (window.location.pathname || '').split('/').pop() || 'worksheet';
    } catch (_) {
      return 'worksheet';
    }
  }

  function saveDiagnosticHint(topic) {
    try {
      const payload = {
        path: worksheetPathKey(),
        topic: topic || '',
        at: Date.now(),
      };
      sessionStorage.setItem(DIAG_HINT_KEY, JSON.stringify(payload));
    } catch (_) { /* ignore */ }
  }

  function readDiagnosticHint() {
    try {
      const raw = sessionStorage.getItem(DIAG_HINT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.path !== worksheetPathKey()) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function applyTopicHintIfAny() {
    const topicSelect = document.getElementById('selTopic');
    if (!topicSelect) return;
    const hint = readDiagnosticHint();
    if (!hint || !hint.topic || hint.topic === 'mixed') return;
    const opt = Array.from(topicSelect.options).find((o) => o.value === hint.topic);
    if (opt) topicSelect.value = hint.topic;
  }

  function openRemedialFromDiagnostic() {
    const topicSelect = document.getElementById('selTopic');
    const topic = topicSelect ? topicSelect.value : '';
    saveDiagnosticHint(topic);
    modeSelect.value = 'remedial';
    applyTopicHintIfAny();
    enhancedRender();
    try {
      const box = document.querySelector('.worksheet-mode-sample, .worksheet-mode-guide');
      if (box && typeof box.scrollIntoView === 'function') {
        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } catch (_) { /* ignore */ }
  }

  function addDiagnosticSummary(sheet) {
    const guide = getSubjectGuide();
    const box = document.createElement('div');
    box.className = 'worksheet-mode-summary';
    box.innerHTML = '<strong>บันทึกวินิจฉัยสำหรับครู</strong><div class="worksheet-mode-summary-grid">'
      + guide.skills.map((skill, index) => '<div class="worksheet-mode-summary-item">ข้อ ' + (index + 1) + ' · ' + skill + '<br>[ ] ผ่าน &nbsp; [ ] ซ่อม</div>').join('')
      + '</div>'
      + '<div class="worksheet-mode-remedial-actions" style="margin-top:8px">'
      + '<button type="button" class="btn green" id="btnOpenRemedial">🔧 เปิดโหมดซ่อมเสริมชุดนี้</button>'
      + '<p style="font-size:7.5pt;margin-top:4px;color:var(--ws-muted,#64748b)">คง seed/จำนวนข้อเดิม · สลับเป็นซ่อมเสริม + กล่องตัวอย่าง · จำทักษะจากตัวเลือกด้านบนไว้ใน session</p>'
      + '</div>';
    sheet.querySelector('.questions')?.insertAdjacentElement('afterend', box);
    const btn = box.querySelector('#btnOpenRemedial');
    if (btn) btn.onclick = openRemedialFromDiagnostic;
  }

  function addRemedialGuide(sheet) {
    const guide = getSubjectGuide();
    const markers = ['①', '②', '③', '④', '⑤'];
    const box = document.createElement('div');
    box.className = 'worksheet-mode-guide';
    box.innerHTML = guide.match === 'division-worksheet'
      ? '<strong>จำวิธีตั้งหาร:</strong> ' + guide.steps.join(' → ')
      : '<strong>ตัวช่วยทีละขั้น:</strong> ' + guide.steps.map((step, index) => markers[index] + ' ' + step).join(' ');
    sheet.querySelector('.sheet-head')?.insertAdjacentElement('afterend', box);
  }

  function addRemedialSample(sheet) {
    const box = document.createElement('div');
    box.className = 'worksheet-mode-sample';
    box.innerHTML = '<strong>ตัวอย่างก่อนทำ (1 ข้อ):</strong> ครูสาธิตข้อแรกบนจอ/กระดาน → นักเรียนพูดตามขั้น → แล้วค่อยทำข้อที่เหลือเอง · อย่ารีบข้ามตัวอย่าง';
    const guide = sheet.querySelector('.worksheet-mode-guide');
    if (guide) guide.insertAdjacentElement('afterend', box);
    else sheet.querySelector('.sheet-head')?.insertAdjacentElement('afterend', box);
  }

  function decorateDifferentiated(sheets) {
    const fixedCount = Number(countSelect?.dataset.fixedCount || 0);
    const reviewNote = fixedCount
      ? '<strong>ตัวช่วย:</strong> ทำตามแนวตั้งหารให้ตรงหลัก แล้วตรวจจากตัวอย่างในบทเรียน'
      : '<strong>ตัวช่วย:</strong> ทำทีละขั้น ขีดเส้นใต้คำสำคัญ และตรวจตัวอย่างจากบทเรียน';
    const levels = [
      { badge: 'ชุด A · ทบทวน', note: reviewNote, count: fixedCount || 5 },
      { badge: 'ชุด B · มาตรฐาน', note: '<strong>เป้าหมาย:</strong> ทำด้วยตนเองให้ครบ แล้วตรวจคำตอบอีกครั้ง', count: fixedCount || 10 },
      { badge: 'ชุด C · ท้าทาย', note: '<strong>ท้าทาย:</strong> ตอบให้ถูกต้องและเขียนเหตุผลหรือวิธีคิดประกอบทุกข้อ', count: fixedCount || 5 }
    ];
    sheets.slice(0, 3).forEach((sheet, index) => {
      const level = levels[index];
      sheet.classList.add('worksheet-mode-differentiated', 'worksheet-level-' + (index + 1));
      addBadge(sheet, level.badge);
      addNote(sheet, level.note);
      if (level.count === 5) trimToFive(sheet);
      sheet.dataset.wsDecorated = 'differentiated';
    });
  }

  function applyModeDecorations() {
    const mode = modeSelect.value;
    document.body.classList.remove('worksheet-mode-exit', 'worksheet-mode-diagnostic', 'worksheet-mode-remedial');
    const sheets = Array.from(document.querySelectorAll('#pages > .sheet:not(.cover-sheet):not(.teacher-key-sheet)'));
    if (!sheets.length) return;
    if (sheets[0].dataset.wsDecorated === mode) {
      if (mode === 'exit' || mode === 'diagnostic' || mode === 'remedial') {
        document.body.classList.add('worksheet-mode-' + mode);
      }
      return;
    }

    if (mode === 'differentiated') {
      decorateDifferentiated(sheets);
      return;
    }

    const sheet = sheets[0];
    if (mode === 'standard') {
      sheets.forEach((item) => { item.dataset.wsDecorated = 'standard'; });
      return;
    }
    document.body.classList.add('worksheet-mode-' + mode);
    trimToFive(sheet);
    sheet.dataset.wsDecorated = mode;

    if (mode === 'exit') {
      addBadge(sheet, 'ตรวจเร็วท้ายคาบ · 5 ข้อ');
      addNote(sheet, '<strong>เวลาแนะนำ:</strong> 5 นาที · ทำด้วยตนเองโดยไม่เปิดหนังสือ');
      addExitReflection(sheet);
    } else if (mode === 'diagnostic') {
      addBadge(sheet, 'วินิจฉัยก่อนเรียน');
      addNote(sheet, '<strong>สำหรับครู:</strong> ใช้ผลแต่ละข้อระบุทักษะที่ผ่านและจุดที่ควรซ่อมเสริม');
      addDiagnosticSummary(sheet);
    } else if (mode === 'remedial') {
      applyTopicHintIfAny();
      addBadge(sheet, 'ซ่อมเสริมเฉพาะจุด');
      addNote(sheet, '<strong>เป้าหมาย:</strong> เน้นความเข้าใจทีละขั้น ไม่เน้นความเร็ว');
      addRemedialGuide(sheet);
      addRemedialSample(sheet);
    }
  }

  const THEME_COLOR_VARS = [
    '--ws-accent', '--cf-accent', '--sd-green', '--ra-brand', '--mw-green',
    '--as-navy', '--ang-navy', '--dc-navy', '--ln-navy', '--fh-navy',
    '--rd-navy', '--tm-navy', '--wp-navy', '--vs-navy'
  ];

  function shouldUseContinuousNumbering() {
    const pref = document.getElementById('selNumbering')?.value || 'auto';
    if (pref === 'always_continuous') return true;
    if (pref === 'per_page') return false;
    if (modeSelect.value === 'differentiated') return false;
    if (document.getElementById('selMultiStrategy')?.value === 'sets') return false;
    return true;
  }

  function resolvePageBadgeBg(sheet) {
    const qNum = sheet.querySelector('.q-num');
    if (qNum) {
      const bg = getComputedStyle(qNum).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') return bg;
    }
    const h2 = sheet.querySelector('.sheet-title h2, .page-head h2');
    if (h2) {
      const col = getComputedStyle(h2).color;
      if (col && col !== 'rgba(0, 0, 0, 0)' && col !== 'transparent') return col;
    }
    return '';
  }

  function upsertPageBadge(sheet, pageNo, totalPages) {
    const label = 'หน้า ' + pageNo + ' / ' + totalPages;
    const existing = sheet.querySelector('.page-badge');
    if (existing) {
      existing.textContent = label;
      return;
    }

    const badge = document.createElement('span');
    badge.className = 'page-badge';
    badge.textContent = label;

    const titleRow = sheet.querySelector('.sheet-title');
    const pageHead = sheet.querySelector('.page-head');
    const sheetMeta = sheet.querySelector('.sheet-meta');

    if (titleRow && !titleRow.matches('h1, h2, h3')) {
      const modeBadge = titleRow.querySelector('.worksheet-mode-badge');
      if (modeBadge) titleRow.insertBefore(badge, modeBadge);
      else titleRow.appendChild(badge);
    } else if (pageHead) {
      badge.classList.add('cf-page-badge');
      pageHead.appendChild(badge);
    } else if (sheetMeta) {
      const sheetBadge = sheetMeta.querySelector('.sheet-badge');
      if (sheetBadge) sheetBadge.insertAdjacentElement('afterend', badge);
      else sheetMeta.insertAdjacentElement('afterbegin', badge);
    } else {
      return;
    }

    const styles = getComputedStyle(sheet);
    const hasThemeVar = THEME_COLOR_VARS.some((varName) => styles.getPropertyValue(varName).trim() !== '');
    if (!hasThemeVar) {
      const fallbackBg = resolvePageBadgeBg(sheet);
      if (fallbackBg) badge.style.setProperty('--ws-page-badge-bg', fallbackBg);
    }
  }

  function syncNumberingAndBadges() {
    const customNumbering = document.body?.dataset?.wsCustomNumbering === '1';
    const sheets = Array.from(document.querySelectorAll('#pages > .sheet:not(.cover-sheet):not(.teacher-key-sheet)'));
    if (!sheets.length) return;

    const totalPages = sheets.length;
    const pref = document.getElementById('selNumbering')?.value || 'auto';
    const globalContinuous = shouldUseContinuousNumbering();
    let runningNumber = 0;

    sheets.forEach((sheet, sheetIdx) => {
      upsertPageBadge(sheet, sheetIdx + 1, totalPages);
      if (customNumbering) return;

      const continuous = sheet.dataset.wsNumbering === 'per_page' && pref === 'auto'
        ? false
        : globalContinuous;

      const cards = Array.from(sheet.querySelectorAll('.q'));
      if (cards.length) {
        cards.forEach((card, localIdx) => {
          const qNumEl = card.querySelector('.q-num');
          if (!qNumEl) return;
          const num = continuous ? (++runningNumber) : (localIdx + 1);
          qNumEl.textContent = String(num);
          const digits = num >= 100 ? '3' : num >= 10 ? '2' : '1';
          qNumEl.setAttribute('data-ws-digits', digits);
          card.setAttribute('data-ws-qdigits', digits);
          if (getComputedStyle(qNumEl).position === 'absolute') {
            card.setAttribute('data-ws-qabs', '1');
          } else {
            card.removeAttribute('data-ws-qabs');
          }
        });
      } else {
        Array.from(sheet.querySelectorAll('.q-num')).forEach((qNumEl, localIdx) => {
          const num = continuous ? (++runningNumber) : (localIdx + 1);
          qNumEl.textContent = String(num);
          qNumEl.setAttribute('data-ws-digits', num >= 100 ? '3' : num >= 10 ? '2' : '1');
        });
      }
    });
  }

  let isSyncingModes = false;
  function syncModesAndNumbering() {
    if (isSyncingModes) return;
    isSyncingModes = true;
    try {
      applyModeDecorations();
      syncNumberingAndBadges();
    } finally {
      isSyncingModes = false;
    }
  }

  function triggerRandomize() {
    if (typeof window.randomize === 'function') {
      window.randomize();
      return true;
    }
    if (window.KampaiTopicWorksheet && typeof window.KampaiTopicWorksheet.randomize === 'function') {
      window.KampaiTopicWorksheet.randomize();
      return true;
    }
    return false;
  }

  function enhancedRender() {
    const mode = modeSelect.value;
    setForcedControls(mode);
    isSyncingModes = true;
    try {
      baseRender();
      applyModeDecorations();
      syncNumberingAndBadges();
    } finally {
      isSyncingModes = false;
    }
    syncPrintLabel();
  }

  function enhancedRandomize() {
    const mode = modeSelect.value;
    setForcedControls(mode);
    isSyncingModes = true;
    try {
      if (!triggerRandomize()) baseRender();
      applyModeDecorations();
      syncNumberingAndBadges();
    } finally {
      isSyncingModes = false;
    }
    syncPrintLabel();
  }

  function syncPrintLabel() {
    if (!printBtn) return;
    const titleEl = document.getElementById('kampaiSetTitle');
    const title = (titleEl && titleEl.value ? titleEl.value : '').trim();
    printBtn.textContent = title ? ('🖨 พิมพ์: ' + title) : '🖨 พิมพ์ A4';
    printBtn.title = title ? ('พิมพ์ชุด «' + title + '»') : 'พิมพ์ A4';
  }

  modeSelect.onchange = () => {
    if (modeSelect.value === 'remedial') applyTopicHintIfAny();
    enhancedRender();
  };
  document.getElementById('btnRandom').onclick = enhancedRandomize;
  document.querySelectorAll('#selStyle, #selPageCount, #selGrade, #selCount, #selTopic, #selTeacher').forEach((control) => {
    control.onchange = enhancedRender;
  });
  const schoolInput = document.getElementById('inpSchool');
  if (schoolInput) schoolInput.oninput = enhancedRender;

  // Present / projector mode (?present=1)
  const presentBtn = document.createElement('button');
  presentBtn.type = 'button';
  presentBtn.className = 'btn';
  presentBtn.id = 'btnPresent';
  presentBtn.title = 'โหมดโปรเจคเตอร์ — ตัวอักษรใหญ่ ซ่อนตัวเลือกพิมพ์';
  presentBtn.textContent = '📽 โปรเจคเตอร์';
  const printBtn = document.getElementById('btnPrint');
  if (printBtn) printBtn.insertAdjacentElement('beforebegin', presentBtn);
  else controls.appendChild(presentBtn);

  function setPresentMode(on) {
    document.body.classList.toggle('present-mode', on);
    presentBtn.textContent = on ? '📄 โหมดปกติ' : '📽 โปรเจคเตอร์';
    presentBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    try {
      const url = new URL(window.location.href);
      if (on) url.searchParams.set('present', '1');
      else url.searchParams.delete('present');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    } catch (_) { /* ignore */ }
  }

  presentBtn.onclick = () => setPresentMode(!document.body.classList.contains('present-mode'));
  try {
    if (new URLSearchParams(window.location.search).get('present') === '1') setPresentMode(true);
  } catch (_) { /* ignore */ }

  // Set title mounts async via worksheet-sets — listen for later input
  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'kampaiSetTitle') syncPrintLabel();
  });
  document.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'kampaiSetTitle') syncPrintLabel();
  });
  if (createdNumberingSelect && numberingSelect) {
    numberingSelect.onchange = () => {
      syncModesAndNumbering();
    };
  }
  const pagesHost = document.getElementById('pages');
  let observerScheduled = false;
  if (pagesHost && typeof MutationObserver === 'function') {
    const observer = new MutationObserver(() => {
      if (isSyncingModes || observerScheduled) return;
      observerScheduled = true;
      Promise.resolve().then(() => {
        observerScheduled = false;
        syncModesAndNumbering();
      });
    });
    observer.observe(pagesHost, { childList: true });
  }
  window.KampaiWorksheetModes = Object.freeze({ sync: syncModesAndNumbering });

  setTimeout(syncPrintLabel, 800);

  enhancedRender();
})();
