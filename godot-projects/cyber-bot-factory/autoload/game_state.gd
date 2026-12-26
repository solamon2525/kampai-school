extends Node
## GameState autoload for Cyber Bot Factory (tech/cyber-bot-factory).
## 39 OBEC-aligned elementary Computing Science (วิทยาการคำนวณ ป.4–ป.6) items:
##   Act 1 (13): Sequences & Loops (ลำดับขั้นตอนและลูป)
##   Act 2 (13): Conditionals if/else & Logic Gates (เงื่อนไขและตรรกะ)
##   Act 3 (13): Debugging, Strong Passwords & Phishing Defense (แก้บั๊กและความปลอดภัยดิจิทัล)

signal hud_updated
signal toast_requested(message: String, tone: String, speak_word: String)
signal shift_changed(act_num: int, shift_name: String)
signal round_finished(won_all: bool)

const MAX_SHIELDS: int = 5
const ITEMS_PER_SHIFT: int = 6
const CORRECT_POINTS: int = 120
const STREAK_BONUS: int = 30
const FIREWALL_BLOCK_POINTS: int = 80
const SHIFT_CLEAR_BONUS: int = 250

const SHIFT_META: Dictionary = {
	1: {
		"name": "กะที่ 1: สายพานลำดับขั้นตอนและลูป",
		"bgm": "shift_1",
		"accent": Color(0.13, 0.83, 0.93),
		"bg_top": Color(0.05, 0.11, 0.22),
		"bg_bottom": Color(0.08, 0.18, 0.34),
	},
	2: {
		"name": "กะที่ 2: ประตูตรรกะ if/else & Logic",
		"bgm": "shift_2",
		"accent": Color(0.65, 0.45, 0.98),
		"bg_top": Color(0.08, 0.08, 0.24),
		"bg_bottom": Color(0.16, 0.12, 0.36),
	},
	3: {
		"name": "กะที่ 3: แก้บั๊กและเกราะไซเบอร์",
		"bgm": "shift_3",
		"accent": Color(0.98, 0.62, 0.16),
		"bg_top": Color(0.14, 0.08, 0.16),
		"bg_bottom": Color(0.24, 0.12, 0.20),
	},
}

const QUESTION_BANK: Array[Dictionary] = [
	# ── ACT 1: Sequences & Loops (13 items) ──
	{
		"id": "seq_01",
		"act": 1,
		"concept": "ลำดับขั้นตอน (Sequence)",
		"prompt": "หุ่นยนต์ต้อง 'หยิบกล่อง' แล้ว 'ทากาว' ก่อน 'ปิดฝา' ควรเรียงคำสั่งอย่างไร?",
		"codeSnippet": "1. ?  ->  2. ?  ->  3. ?",
		"choices": ["ปิดฝา -> ทากาว -> หยิบกล่อง", "หยิบกล่อง -> ทากาว -> ปิดฝา", "ทากาว -> ปิดฝา -> หยิบกล่อง", "หยิบกล่อง -> ปิดฝา -> ทากาว"],
		"correct": 1,
		"strategyHint": "ลองนึกถึงของจริง: ต้องได้สิ่งของมาก่อน จึงทำงานและจบขั้นสุดท้ายได้",
		"explanation": "คอมพิวเตอร์ทำงานทีละบรรทัดตามลำดับ จึงต้องเริ่มจากหยิบกล่อง ทากาว แล้วค่อยปิดฝา",
	},
	{
		"id": "seq_02",
		"act": 1,
		"concept": "ลูปทำซ้ำ (Repeat Loop)",
		"prompt": "ต้องสั่งหุ่นเดินหน้า 1 ช่อง ทั้งหมด 4 ครั้ง โค้ดใดสั้นและสะอาดที่สุด?",
		"codeSnippet": "MOVE(1) x 4",
		"choices": ["REPEAT 2: MOVE(1)", "MOVE(1) + TURN_LEFT", "REPEAT 4: MOVE(1)", "WAIT(4)"],
		"correct": 2,
		"strategyHint": "นับจำนวนครั้งที่งานเดียวกันเกิดซ้ำ แล้วใส่ตัวเลขนั้นในบล็อกวนซ้ำ",
		"explanation": "REPEAT 4 ช่วยลดการเขียนคำสั่งเดิมซ้ำ ๆ 4 บรรทัดให้กระชับและแก้ไขง่าย",
	},
	{
		"id": "seq_03",
		"act": 1,
		"concept": "อัลกอริทึมรูปทรง (Geometry Loop)",
		"prompt": "ถ้าต้องการให้หุ่นวาดรูปสี่เหลี่ยมจัตุรัส ต้องวนลูป 'เดินหน้า + เลี้ยวขวา 90°' กี่รอบ?",
		"codeSnippet": "REPEAT __ { FORWARD(); RIGHT(90); }",
		"choices": ["3 รอบ", "2 รอบ", "6 รอบ", "4 รอบ"],
		"correct": 3,
		"strategyHint": "สังเกตจำนวนด้านและจำนวนมุมฉากทั้งหมดของรูปทรงเป้าหมาย",
		"explanation": "สี่เหลี่ยมจัตุรัสมี 4 ด้านเท่ากันและมุม 90° ทั้ง 4 มุม จึงวนซ้ำครบ 4 รอบ",
	},
	{
		"id": "seq_04",
		"act": 1,
		"concept": "มุมในลูป (Polygon Angle)",
		"prompt": "วาดรูปสามเหลี่ยมด้านเท่า 3 รอบ ต้องหมุนมุมภายนอกครั้งละกี่องศา?",
		"codeSnippet": "REPEAT 3 { FORWARD(); RIGHT(__); }",
		"choices": ["120 องศา", "60 องศา", "90 องศา", "180 องศา"],
		"correct": 0,
		"strategyHint": "มุมวงกลมรอบเต็มคือ 360 องศา ลองแบ่งให้เท่า ๆ กันตามจำนวนรอบ",
		"explanation": "360 ÷ 3 = 120 องศา ทำให้เส้นบรรจบกลับจุดเริ่มต้นเป็นสามเหลี่ยมพอดี",
	},
	{
		"id": "seq_05",
		"act": 1,
		"concept": "ลำดับการชาร์จ (Pre-condition)",
		"prompt": "หุ่นทำความสะอาดต้องกลับแท่นก่อนปิดเครื่อง หากแบตต่ำกว่า 10% ข้อใดเรียงถูก?",
		"codeSnippet": "LOW BATTERY -> STEP 1 -> STEP 2 -> STEP 3",
		"choices": ["ปิดเครื่อง -> กลับแท่น -> ชาร์จ", "กลับแท่น -> เสียบชาร์จ -> เข้าโหมดพัก", "ถอดแบต -> วิ่งต่อ -> ปิดเครื่อง", "เข้าโหมดพัก -> ทิ้งงาน -> วิ่งวน"],
		"correct": 1,
		"strategyHint": "ต้องพาเครื่องไปถึงแหล่งจ่ายไฟก่อน แล้วจึงเติมพลังงานและพักเครื่อง",
		"explanation": "การเรียงลำดับที่ดีต้องเตรียมตำแหน่งและแหล่งพลังงานให้พร้อมก่อนเข้าโหมดพัก",
	},
	{
		"id": "seq_06",
		"act": 1,
		"concept": "ลูปนับค่า (Counter Loop)",
		"prompt": "หุ่นยนต์ผลิตนอตได้รอบละ 3 ตัว ถ้าวนลูปทั้งหมด 5 รอบ จะได้นอตกี่ตัว?",
		"codeSnippet": "total = 0; REPEAT 5 { total = total + 3; }",
		"choices": ["8 ตัว", "12 ตัว", "15 ตัว", "18 ตัว"],
		"correct": 2,
		"strategyHint": "การบวกเลขเดิมซ้ำหลายรอบ สามารถใช้การคูณมาช่วยตรวจสอบได้",
		"explanation": "total เพิ่มครั้งละ 3 ทั้งหมด 5 รอบ → 5 × 3 = 15 ตัว",
	},
	{
		"id": "seq_07",
		"act": 1,
		"concept": "ลูปซ้อนลูป (Nested Loop)",
		"prompt": "ในลูปนอก 3 รอบ มีลูปใน 2 รอบ คำสั่งไฟกะพริบด้านในจะทำงานทั้งหมดกี่ครั้ง?",
		"codeSnippet": "REPEAT 3 { REPEAT 2 { BLINK(); } }",
		"choices": ["5 ครั้ง", "3 ครั้ง", "9 ครั้ง", "6 ครั้ง"],
		"correct": 3,
		"strategyHint": "คิดเป็นจำนวนแถวคูณจำนวนครั้งในแต่ละแถว ไม่ใช่นำมาบวกกัน",
		"explanation": "ลูปซ้อนลูปนำจำนวนรอบมาคูณกัน: 3 × 2 = 6 ครั้ง",
	},
	{
		"id": "seq_08",
		"act": 1,
		"concept": "ลูปตามเงื่อนไข (While Loop)",
		"prompt": "ต้องการให้หุ่นเดินไปเรื่อย ๆ จนกว่าจะเจอกำแพง ควรใช้โครงสร้างใด?",
		"codeSnippet": "___ (not wall_ahead) { STEP(); }",
		"choices": ["WHILE", "PRINT", "STOP", "COLOR"],
		"correct": 0,
		"strategyHint": "เลือกคำสั่งที่แปลว่า 'ทำซ้ำตราบใดที่เงื่อนไขยังเป็นจริง'",
		"explanation": "WHILE เหมาะกับงานที่ไม่รู้จำนวนรอบล่วงหน้าและต้องคอยเช็กเงื่อนไขตลอด",
	},
	{
		"id": "seq_09",
		"act": 1,
		"concept": "ฟังก์ชันช่วยงาน (Decomposition)",
		"prompt": "การแบ่งงานใหญ่ 'ประกอบหุ่นทั้งตัว' เป็น 'แขน-ขา-หัว' เรียกว่าแนวคิดใด?",
		"codeSnippet": "build_bot() = head() + arms() + legs()",
		"choices": ["การสุ่มค่า", "การย่อยปัญหา (Decomposition)", "การเข้ารหัสลับ", "การพิมพ์เอกสาร"],
		"correct": 1,
		"strategyHint": "คิดถึงการหั่นงานชิ้นโตให้กลายเป็นชิ้นย่อยที่ดูแลและทำได้ทีละส่วน",
		"explanation": "การย่อยปัญหาทำให้ทีมเขียนโปรแกรมและแก้ข้อผิดพลาดทีละส่วนได้ง่ายขึ้น",
	},
	{
		"id": "seq_10",
		"act": 1,
		"concept": "ผังงาน (Flowchart Symbol)",
		"prompt": "ในผังงาน สัญลักษณ์ 'สี่เหลี่ยมผืนผ้า' ใช้แทนขั้นตอนประเภทใด?",
		"codeSnippet": "[ กระบวนการ / คำสั่ง ]",
		"choices": ["จุดเริ่มต้น-สิ้นสุด", "ทางเลือกตัดสินใจ", "การปฏิบัติงานหรือคำนวณ", "สายเชื่อมต่อหน้าใหม่"],
		"correct": 2,
		"strategyHint": "รูปวงรีใช้เริ่ม/จบ และรูปข้าวหลามตัดใช้ตัดสินใจ ส่วนกล่องเรียบใช้ลงมือทำ",
		"explanation": "สี่เหลี่ยมผืนผ้าใน Flowchart หมายถึง Process หรือขั้นตอนการปฏิบัติงาน",
	},
	{
		"id": "seq_11",
		"act": 1,
		"concept": "ตัวแปรสะสม (Accumulator)",
		"prompt": "เริ่มจาก energy = 10 จากนั้นสั่ง +5 แล้ว -3 ค่าสุดท้ายคือเท่าใด?",
		"codeSnippet": "e=10; e=e+5; e=e-3;",
		"choices": ["8", "18", "15", "12"],
		"correct": 3,
		"strategyHint": "ไล่คำนวณทีละบรรทัดจากบนลงล่าง แล้วนำค่าล่าสุดไปใช้ต่อ",
		"explanation": "10 + 5 = 15 จากนั้น 15 - 3 = 12",
	},
	{
		"id": "seq_12",
		"act": 1,
		"concept": "ลูปนับถอยหลัง (Countdown)",
		"prompt": "โค้ดนับถอยหลังปล่อยจรวด 3, 2, 1 แล้วหยุด ต้องลดค่าตัวนับทีละเท่าใด?",
		"codeSnippet": "n=3; WHILE n > 0 { SHOW(n); n = n ___; }",
		"choices": ["- 1", "+ 1", "* 2", "+ 0"],
		"correct": 0,
		"strategyHint": "ถ้าค่าตัวนับไม่ลดลง ลูปจะทำงานไปเรื่อย ๆ ไม่สิ้นสุด",
		"explanation": "การลบออกทีละ 1 (n = n - 1) ทำให้ได้ลำดับ 3 → 2 → 1 และจบที่ 0 อย่างปลอดภัย",
	},
	{
		"id": "seq_13",
		"act": 1,
		"concept": "รูปแบบซ้ำ (Pattern Recognition)",
		"prompt": "หุ่นยนต์ติดป้ายสี: แดง-ฟ้า-เขียว-แดง-ฟ้า-เขียว-... กล่องที่ 8 จะได้สีอะไร?",
		"codeSnippet": "PATTERN = [R, B, G] -> INDEX 8 = ?",
		"choices": ["แดง", "ฟ้า", "เขียว", "เหลือง"],
		"correct": 1,
		"strategyHint": "วงรอบมี 3 สี ลองไล่รอบละ 3 (ที่ 3, 6) แล้วนับต่ออีก 2 ตำแหน่ง",
		"explanation": "ตำแหน่งที่ 6 คือเขียว ตำแหน่งที่ 7 คือแดง ดังนั้นตำแหน่งที่ 8 คือฟ้า",
	},

	# ── ACT 2: Conditionals if/else & Logic Gates (13 items) ──
	{
		"id": "log_01",
		"act": 2,
		"concept": "เงื่อนไขพื้นฐาน (IF)",
		"prompt": "ถ้ามีกล่องสีแดง ให้ส่งเข้าเลน A โค้ดใดสื่อความหมายถูกต้อง?",
		"codeSnippet": "___ (box == RED) { route(A); }",
		"choices": ["IF", "LOOP", "WAIT", "DELETE"],
		"correct": 0,
		"strategyHint": "มองหาคำสั่งที่ใช้ตรวจสอบเงื่อนไขก่อนตัดสินใจทำคำสั่งภายในปีกกา",
		"explanation": "IF ใช้ตรวจว่าเงื่อนไขเป็นจริงหรือไม่ หากจริงจะทำคำสั่งภายในบล็อกทันที",
	},
	{
		"id": "log_02",
		"act": 2,
		"concept": "ทางเลือกสองทาง (IF / ELSE)",
		"prompt": "ถ้าแบตเต็ม (>80%) ให้ไปทำงาน มิฉะนั้นให้ชาร์จต่อ ควรเติมคำใดในช่องว่าง?",
		"codeSnippet": "IF battery > 80 { WORK(); } ___ { CHARGE(); }",
		"choices": ["REPEAT", "ELSE", "AND", "END"],
		"correct": 1,
		"strategyHint": "คำนี้แปลว่า 'มิฉะนั้น / กรณีอื่น' เมื่อเงื่อนไขด้านหน้าเป็นเท็จ",
		"explanation": "ELSE รับช่วงทำงานเมื่อเงื่อนไขของ IF ไม่เป็นจริง",
	},
	{
		"id": "log_03",
		"act": 2,
		"concept": "ประตูตรรกะ AND",
		"prompt": "ประตูโรงงานเปิดเมื่อ 'มีบัตรผ่าน AND รหัสถูก' หากมีบัตรแต่รหัสผิด ผลเป็นอย่างไร?",
		"codeSnippet": "TRUE AND FALSE = ?",
		"choices": ["เปิดประตูทันที", "เปิดครึ่งบาน", "ไม่เปิดประตู", "ปิดระบบไฟทั้งหมด"],
		"correct": 2,
		"strategyHint": "ตัวเชื่อม AND ต้องการให้ทุกเงื่อนไขเป็นจริงพร้อมกันทั้งหมด",
		"explanation": "TRUE AND FALSE ได้ FALSE เพราะยังมีเงื่อนไขหนึ่งที่ยังไม่เป็นจริง",
	},
	{
		"id": "log_04",
		"act": 2,
		"concept": "ประตูตรรกะ OR",
		"prompt": "สัญญาณเตือนดังเมื่อ 'ควันสูง OR อุณหภูมิสูง' ถ้าควันสูงแต่อุณหภูมิปกติ ผลคือ?",
		"codeSnippet": "TRUE OR FALSE = ?",
		"choices": ["เงียบปกติ", "รีเซ็ตเซ็นเซอร์", "เปิดพัดลมอย่างเดียว", "สัญญาณเตือนดัง"],
		"correct": 3,
		"strategyHint": "ตัวเชื่อม OR แค่มีเงื่อนไขใดเงื่อนไขหนึ่งเป็นจริง ผลรวมก็เป็นจริงแล้ว",
		"explanation": "TRUE OR FALSE ได้ TRUE จึงส่งสัญญาณเตือนเพื่อความปลอดภัยทันที",
	},
	{
		"id": "log_05",
		"act": 2,
		"concept": "ประตูตรรกะ NOT",
		"prompt": "เซ็นเซอร์ฝนคืนค่า TRUE เมื่อฝนตก ดังนั้น NOT (raining) จะมีค่า TRUE เมื่อใด?",
		"codeSnippet": "IF NOT(raining) { OPEN_ROOF(); }",
		"choices": ["เมื่อฝนไม่ตก", "เมื่อฝนตกหนัก", "เมื่อไฟดับ", "เมื่อเวลาเที่ยง"],
		"correct": 0,
		"strategyHint": "NOT ทำหน้าที่กลับค่าความจริงให้เป็นตรงกันข้ามเสมอ",
		"explanation": "NOT(FALSE) = TRUE ดังนั้นหลังคาจะเปิดเฉพาะตอนที่ไม่มีฝนตก",
	},
	{
		"id": "log_06",
		"act": 2,
		"concept": "ตัวดำเนินการเปรียบเทียบ",
		"prompt": "ต้องตรวจว่า 'คะแนนผ่านเกณฑ์ตั้งแต่ 50 ขึ้นไป (รวม 50)' ควรใช้เครื่องหมายใด?",
		"codeSnippet": "IF score ___ 50 { PASS(); }",
		"choices": ["<", ">=", "==", "!="],
		"correct": 1,
		"strategyHint": "คำว่า 'รวมค่าขอบด้วย' ต้องมีสัญลักษณ์เท่ากับประกบอยู่กับมากกว่า",
		"explanation": "เครื่องหมาย >= หมายถึงมากกว่าหรือเท่ากับ จึงรวมคะแนน 50 ว่าผ่านด้วย",
	},
	{
		"id": "log_07",
		"act": 2,
		"concept": "เงื่อนไขหลายระดับ (ELIF)",
		"prompt": "temp = 38 เมื่อตรวจ: >40 ร้อนจัด / >30 อุ่น / ELSE เย็น หุ่นจะเลือกข้อความใด?",
		"codeSnippet": "IF temp > 40 'HOT' ELIF temp > 30 'WARM' ELSE 'COOL'",
		"choices": ["ร้อนจัด", "เย็น", "อุ่น", "เกิดข้อผิดพลาด"],
		"correct": 2,
		"strategyHint": "ไล่เช็กจากบนลงล่าง เงื่อนไขแรกที่เป็นจริงจะหยุดและคืนค่านั้นทันที",
		"explanation": "38 ไม่เกิน 40 แต่เกิน 30 จึงตรงกับกิ่ง ELIF และได้ผลลัพธ์ 'อุ่น'",
	},
	{
		"id": "log_08",
		"act": 2,
		"concept": "ตัวดำเนินการเท่ากับ vs ไม่เท่ากับ",
		"prompt": "ถ้าต้องการสั่งแจ้งเตือนเมื่อสีกล่อง 'ไม่ใช่สีขาว' ควรใช้เงื่อนไขใด?",
		"codeSnippet": "IF color ___ WHITE { FLAG(); }",
		"choices": ["==", "<", "+", "!="],
		"correct": 3,
		"strategyHint": "สัญลักษณ์อัศเจรีย์ (!) ในโค้ดมักสื่อถึงการปฏิเสธหรือไม่ตรงกัน",
		"explanation": "!= หมายถึงไม่เท่ากับ จึงทำงานกับกล่องทุกสีที่แตกต่างจากสีขาว",
	},
	{
		"id": "log_09",
		"act": 2,
		"concept": "ตรรกะเลขฐานสอง (Binary 0/1)",
		"prompt": "เลขฐานสอง '101' แปลงเป็นเลขฐานสิบได้เท่าใด?",
		"codeSnippet": "4-bit weights: [8, 4, 2, 1] -> 0101",
		"choices": ["5", "3", "6", "9"],
		"correct": 0,
		"strategyHint": "บวกเฉพาะค่าน้ำหนักหลักที่มีเลข 1 เปิดอยู่ (ตำแหน่งแรกจากขวา=1, ถัดไป=2, ถัดไป=4)",
		"explanation": "0101 = (1 × 4) + (0 × 2) + (1 × 1) = 5",
	},
	{
		"id": "log_10",
		"act": 2,
		"concept": "เลขฐานสอง (Binary 110)",
		"prompt": "ถ้าเปิดสวิตช์หลัก 4 และหลัก 2 ปิดหลัก 1 (110) จะได้ค่าฐานสิบเท่าใด?",
		"codeSnippet": "BINARY 110 -> DECIMAL ?",
		"choices": ["3", "6", "7", "5"],
		"correct": 1,
		"strategyHint": "นำค่าของสวิตช์ที่เปิดอยู่ทั้งสองหลักมารวมกัน",
		"explanation": "110 = 4 + 2 + 0 = 6",
	},
	{
		"id": "log_11",
		"act": 2,
		"concept": "เงื่อนไขผสม (Compound Logic)",
		"prompt": "หุ่นข้ามถนนได้เมื่อ 'ไฟเขียว AND ไม่มีรถขวาง' ค่าใดทำให้ข้ามได้ปลอดภัย?",
		"codeSnippet": "GO = green AND (NOT car_ahead)",
		"choices": ["ไฟแดง, ไม่มีรถ", "ไฟเขียว, มีรถขวาง", "ไฟเขียว, ไม่มีรถขวาง", "ไฟแดง, มีรถขวาง"],
		"correct": 2,
		"strategyHint": "ต้องให้ทั้งสองส่วนของเงื่อนไขเป็นจริงพร้อมกัน เพื่อความปลอดภัยสูงสุด",
		"explanation": "ทั้ง green=TRUE และ NOT(car_ahead)=TRUE ต้องเป็นจริงจึงข้ามได้",
	},
	{
		"id": "log_12",
		"act": 2,
		"concept": "ผังงานรูปข้าวหลามตัด",
		"prompt": "ในผังงาน สัญลักษณ์ 'รูปข้าวหลามตัด (Decision)' ต้องมีเส้นทางออกอย่างน้อยกี่ทาง?",
		"codeSnippet": "< มีแบตพอไหม? >",
		"choices": ["0 ทาง", "1 ทาง", "4 ทางเสมอ", "2 ทาง (ใช่/ไม่ใช่)"],
		"correct": 3,
		"strategyHint": "การตัดสินใจต้องรองรับทั้งกรณีที่เป็นจริงและกรณีที่เป็นเท็จ",
		"explanation": "บล็อกเงื่อนไขต้องมีทางออก 2 ทาง ได้แก่ จริง (Yes/True) และเท็จ (No/False)",
	},
	{
		"id": "log_13",
		"act": 2,
		"concept": "อินพุต-ประมวลผล-เอาต์พุต",
		"prompt": "ในสายพานอัตโนมัติ 'เซ็นเซอร์ตรวจน้ำหนักกล่อง' จัดเป็นส่วนใดของระบบคอมพิวเตอร์?",
		"codeSnippet": "Sensor -> CPU -> Conveyor Motor",
		"choices": ["หน่วยรับเข้า (Input)", "หน่วยแสดงผล (Output)", "กระดาษบันทึก", "สายดิน"],
		"correct": 0,
		"strategyHint": "ดูว่าเป็นส่วนที่ส่งข้อมูลเข้ามาให้ระบบ หรือส่งผลลัพธ์ออกไปข้างนอก",
		"explanation": "เซ็นเซอร์รับข้อมูลจากโลกจริงเข้าสู่สมองกล จึงเป็น Input",
	},

	# ── ACT 3: Debugging & Digital Safety (13 items) ──
	{
		"id": "dbg_01",
		"act": 3,
		"concept": "แก้บั๊กลูปไม่รู้จบ (Infinite Loop)",
		"prompt": "โค้ด `i = 1; WHILE i <= 5 { WORK(); }` ค้างตลอดกาล บั๊กเกิดจากอะไร?",
		"codeSnippet": "i = 1; WHILE i <= 5 { WORK(); }",
		"choices": ["ชื่อฟังก์ชันยาวเกินไป", "ลืมเพิ่มค่าตัวแปร i ในลูป", "ใช้ตัวเลขน้อยเกินไป", "ต้องเปลี่ยนเป็นรูปสีแดง"],
		"correct": 1,
		"strategyHint": "ตรวจดูว่าค่าตัวแปรที่อยู่ในเงื่อนไขมีโอกาสเปลี่ยนจนเป็นเท็จหรือไม่",
		"explanation": "เมื่อไม่มีคำสั่ง i = i + 1 ค่า i จะเป็น 1 ตลอด ทำให้ลูปไม่ยอมหยุด",
	},
	{
		"id": "dbg_02",
		"act": 3,
		"concept": "บั๊กขอบเขต (Off-by-one)",
		"prompt": "ต้องนับรอบ 1 ถึง 5 แต่โค้ด `i < 5` หยุดที่เลข 4 ควรแก้เงื่อนไขอย่างไร?",
		"codeSnippet": "FOR i = 1 WHILE i < 5 -> stops at 4",
		"choices": ["i < 4", "i == 5", "i <= 5", "i > 5"],
		"correct": 2,
		"strategyHint": "ต้องรวมเลขเป้าหมายตัวสุดท้ายเข้าไปในเงื่อนไขการวนซ้ำด้วย",
		"explanation": "เปลี่ยนเป็น i <= 5 จะทำให้รอบที่ 5 ทำงานครบตามต้องการ",
	},
	{
		"id": "dbg_03",
		"act": 3,
		"concept": "การไล่ตรวจบั๊ก (Debugging)",
		"prompt": "เมื่อโปรแกรมทำงานผิดพลาด ขั้นตอนแรกที่โปรแกรมเมอร์ควรทำคือข้อใด?",
		"codeSnippet": "BUG DETECTED -> ?",
		"choices": ["ทุบแป้นพิมพ์", "ปิดจอแล้วเลิกทำ", "ลบไฟล์ทุกอย่างทิ้ง", "อ่านข้อความ error และไล่ตรวจทีละขั้น"],
		"correct": 3,
		"strategyHint": "การหาต้นตอต้องใช้หลักฐานและสังเกตตำแหน่งที่ผลเริ่มผิดจากคาด",
		"explanation": "การอ่าน error และ trace โค้ดทีละบรรทัดช่วยให้พบสาเหตุที่แท้จริงได้เร็ว",
	},
	{
		"id": "dbg_04",
		"act": 3,
		"concept": "รหัสผ่านที่ปลอดภัย (Strong Password)",
		"prompt": "รหัสผ่านใดแข็งแรงและเดาได้ยากที่สุด?",
		"codeSnippet": "PASSWORD STRENGTH CHECK",
		"choices": ["K@mpai!2026#Bot", "12345678", "password", "ชื่อเล่น+วันเกิด"],
		"correct": 0,
		"strategyHint": "รหัสที่ดีควรยาว ผสมตัวพิมพ์ใหญ่-เล็ก ตัวเลข สัญลักษณ์ และไม่เกี่ยวกับข้อมูลส่วนตัว",
		"explanation": "การผสมอักษรหลากหลายและสัญลักษณ์พิเศษทำให้โปรแกรมเดารหัสเจาะได้ยากมาก",
	},
	{
		"id": "dbg_05",
		"act": 3,
		"concept": "ป้องกันฟิชชิง (Phishing Defense)",
		"prompt": "มีข้อความเด้งว่า 'คุณถูกรางวัล! กรอกรหัสผ่านเพื่อรับเงินทันที' ควรทำอย่างไร?",
		"codeSnippet": "ALERT: SUSPICIOUS LINK DETECTED",
		"choices": ["รีบกรอกรหัสผ่านก่อนหมดเวลา", "ไม่กดลิงก์ ไม่กรอกรหัส และแจ้งครู/ผู้ปกครอง", "ส่งต่อให้เพื่อนทั้งห้อง", "แคปหน้าจอรหัสผ่านโพสต์ถามในเน็ต"],
		"correct": 1,
		"strategyHint": "ข้อเสนอที่เร่งรัดให้ส่งข้อมูลลับหรือรางวัลเกินจริง มักเป็นกับดักหลอกขโมยบัญชี",
		"explanation": "ฟิชชิงอาศัยความตื่นเต้นและเร่งด่วน จึงต้องหยุดคิด ไม่คลิก และปรึกษาผู้ใหญ่",
	},
	{
		"id": "dbg_06",
		"act": 3,
		"concept": "ข้อมูลส่วนบุคคล (Privacy)",
		"prompt": "ข้อใดคือข้อมูลส่วนตัวที่ 'ไม่ควร' เผยแพร่เป็นสาธารณะออนไลน์?",
		"codeSnippet": "SAFE SHARING FILTER",
		"choices": ["สีที่ชอบ", "ชื่อการ์ตูนโปรด", "ที่อยู่บ้าน เบอร์โทร และเลขบัตรประชาชน", "เมนูอาหารที่วาดเล่น"],
		"correct": 2,
		"strategyHint": "แยกแยะระหว่างความชอบทั่วไป กับข้อมูลที่คนแปลกหน้าใช้นำไปติดตามหรือสวมรอยได้",
		"explanation": "ที่อยู่ เบอร์โทร และเลขบัตรอาจถูกนำไปแอบอ้างหรือก่ออันตรายได้",
	},
	{
		"id": "dbg_07",
		"act": 3,
		"concept": "การยืนยันตัวตน 2 ชั้น (2FA)",
		"prompt": "การเปิดระบบยืนยันตัวตน 2 ชั้น (2FA) ช่วยป้องกันบัญชีอย่างไร?",
		"codeSnippet": "LOGIN = PASSWORD + OTP",
		"choices": ["ทำให้เล่นเน็ตฟรีตลอดชีพ", "เปลี่ยนสีหน้าจอสวยขึ้น", "ลบงานเก่าทั้งหมดอัตโนมัติ", "แม้คนอื่นรู้รหัสก็ยังเข้าไม่ได้ถ้าไม่มีรหัสชั้นที่ 2"],
		"correct": 3,
		"strategyHint": "คิดเหมือนประตูที่มีแม่กุญแจคล้องไว้สองดอกต่างชนิดกัน",
		"explanation": "2FA เพิ่มเกราะอีกชั้น เช่น รหัส OTP หรือการอนุมัติบนอุปกรณ์ที่เชื่อถือได้",
	},
	{
		"id": "dbg_08",
		"act": 3,
		"concept": "ลิขสิทธิ์และเครดิต (Digital Ethics)",
		"prompt": "หากนำรูปภาพของผู้อื่นมาใช้ทำรายงานโรงเรียน ควรปฏิบัติอย่างไร?",
		"codeSnippet": "CREDIT & LICENSE CHECK",
		"choices": ["ใช้ภาพที่อนุญาตและระบุแหล่งที่มา/เครดิต", "ลบลายน้ำเจ้าของออก", "อ้างว่าเป็นคนวาดเอง", "ขายภาพนั้นต่อทันที"],
		"correct": 0,
		"strategyHint": "นึกถึงความเคารพต่อผลงานและสิทธิของเจ้าของผลงานต้นฉบับ",
		"explanation": "การเคารพลิขสิทธิ์และให้เครดิตผู้สร้างคือมารยาทดิจิทัลที่ดี",
	},
	{
		"id": "dbg_09",
		"act": 3,
		"concept": "การรับมือคนแปลกหน้าออนไลน์",
		"prompt": "คนไม่รู้จักทักแชตชวนส่งรูปส่วนตัวแลกของในเกม ควรตอบสนองอย่างไร?",
		"codeSnippet": "CHAT SAFETY SHIELD",
		"choices": ["ส่งรูปให้รีบ ๆ เพราะอยากได้ของ", "ปฏิเสธ บล็อก และบอกครูหรือผู้ปกครอง", "นัดเจอคนเดียวหลังเลิกเรียน", "ให้รหัสผ่านบัญชีเกมไปแทน"],
		"correct": 1,
		"strategyHint": "ของรางวัลในเกมไม่คุ้มค่ากับความปลอดภัยในชีวิตจริง",
		"explanation": "ต้องไม่ส่งภาพส่วนตัวและแจ้งผู้ใหญ่ที่ไว้ใจได้เมื่อมีคนแปลกหน้าชวนผิดปกติ",
	},
	{
		"id": "dbg_10",
		"act": 3,
		"concept": "บั๊กเครื่องหมายสลับ (Syntax Bug)",
		"prompt": "อยากตรวจว่า x เท่ากับ 10 แต่เขียน `IF x = 10` แล้วขึ้น error มักแก้เป็นแบบใด?",
		"codeSnippet": "IF x __ 10 { BEEP(); }",
		"choices": ["+", "-", "==", "*"],
		"correct": 2,
		"strategyHint": "เครื่องหมายเดียวใช้กำหนดค่า ส่วนการเปรียบเทียบมักต้องใช้ซ้อนคู่",
		"explanation": "หลายภาษาใช้ = กำหนดค่า และ == เพื่อเปรียบเทียบว่าสองฝั่งเท่ากันหรือไม่",
	},
	{
		"id": "dbg_11",
		"act": 3,
		"concept": "การตรวจข่าวปลอม (Fake News)",
		"prompt": "ก่อนแชร์ข่าวด่วนในกลุ่มแชต ควรทำสิ่งใดเพื่อไม่ตกเป็นเครื่องมือข่าวลวง?",
		"codeSnippet": "VERIFY BEFORE SHARE",
		"choices": ["รีบส่งต่อทันทีเพื่อเป็นคนแรก", "เชื่อทุกโพสต์ที่มีตัวอักษรใหญ่ ๆ", "อ่านแค่พาดหัวแล้วแชร์", "ตรวจสอบจากแหล่งข่าวที่น่าเชื่อถือหลายแห่ง"],
		"correct": 3,
		"strategyHint": "อย่าเชื่อจากแหล่งเดียวหรือแค่ข้อความชวนตื่นตกใจ ลองเทียบข้อเท็จจริงก่อน",
		"explanation": "การเทียบข้อมูลจากหน่วยงานทางการหรือแหล่งข่าวหลักช่วยคัดกรองข่าวปลอมได้",
	},
	{
		"id": "dbg_12",
		"act": 3,
		"concept": "การใช้เครื่องสาธารณะ (Logout Safety)",
		"prompt": "เมื่อใช้งานคอมพิวเตอร์ห้องเรียนเสร็จแล้ว สิ่งสำคัญที่ต้องทำก่อนลุกคือข้อใด?",
		"codeSnippet": "SHARED PC CHECKLIST",
		"choices": ["ออกจากระบบ (Log out) ทุกบัญชีที่ล็อกอินไว้", "บันทึกรหัสผ่านไว้บนหน้าจอ", "เปิดแท็บส่วนตัวค้างไว้ให้เพื่อน", "ปิดเฉพาะเสียงลำโพง"],
		"correct": 0,
		"strategyHint": "คิดว่าคนถัดไปจะมานั่งเครื่องเดียวกันนี้ต่อจากเรา",
		"explanation": "การ Log out ช่วยป้องกันไม่ให้ผู้อื่นเข้าใช้บัญชีหรือส่งข้อความแทนเรา",
	},
	{
		"id": "dbg_13",
		"act": 3,
		"concept": "อัปเดตซอฟต์แวร์ (Patching)",
		"prompt": "เหตุใดจึงควรอัปเดตระบบปฏิบัติการและแอปจากร้านทางการอยู่เสมอ?",
		"codeSnippet": "SYSTEM UPDATE AVAILABLE",
		"choices": ["เพื่อเพิ่มไวรัสใหม่ให้เครื่อง", "เพื่ออุดช่องโหว่ความปลอดภัยและแก้บั๊ก", "เพื่อลบข้อมูลรูปภาพทุกครั้ง", "เพื่อให้เครื่องปิดเองทุกนาที"],
		"correct": 1,
		"strategyHint": "ผู้พัฒนาปล่อยเวอร์ชันใหม่เพื่อซ่อมจุดอ่อนที่ถูกค้นพบและเพิ่มเสถียรภาพ",
		"explanation": "การอัปเดตสม่ำเสมอช่วยปิดช่องโหว่ที่ผู้ไม่หวังดีอาจใช้เจาะเครื่องได้",
	},
]

var score: int = 0
var shields: int = MAX_SHIELDS
var correct_count: int = 0
var wrong_count: int = 0
var streak: int = 0
var best_streak: int = 0
var current_act: int = 1
var shift_cleared_count: int = 0
var blocked_phish: int = 0
var is_active: bool = false
var is_game_over: bool = false
var won_all: bool = false
var _round_finished_emitted: bool = false
var seed_value: int = 1337
var mode_name: String = "normal"
var mistake_queue: Array[Dictionary] = []
var rng: RandomNumberGenerator = RandomNumberGenerator.new()

func start_new_round(p_seed: int = 1337, p_mode: String = "normal") -> void:
	var clean_seed: int = p_seed & 0x7FFFFFFF
	seed_value = clean_seed if clean_seed > 0 else 1337
	mode_name = p_mode if not p_mode.is_empty() else "normal"
	rng.seed = seed_value
	mistake_queue.clear()
	score = 0
	shields = MAX_SHIELDS
	correct_count = 0
	wrong_count = 0
	streak = 0
	best_streak = 0
	current_act = 1
	shift_cleared_count = 0
	blocked_phish = 0
	is_active = true
	is_game_over = false
	won_all = false
	_round_finished_emitted = false
	hud_updated.emit()
	var meta: Dictionary = get_shift_meta(1)
	shift_changed.emit(1, str(meta.get("name", "")))

func get_shift_meta(act_num: int) -> Dictionary:
	return SHIFT_META.get(clampi(act_num, 1, 3), SHIFT_META[1])

func get_items_for_act(act_num: int) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for item: Dictionary in QUESTION_BANK:
		if int(item.get("act", 1)) == act_num:
			out.append(item.duplicate(true))
	return out

func build_deck_for_act(act_num: int) -> Array[Dictionary]:
	var items: Array[Dictionary] = get_items_for_act(act_num)
	var act_rng := RandomNumberGenerator.new()
	act_rng.seed = (seed_value + act_num * 7919) & 0x7FFFFFFF
	for i: int in range(items.size() - 1, 0, -1):
		var j: int = act_rng.randi_range(0, i)
		var tmp: Dictionary = items[i]
		items[i] = items[j]
		items[j] = tmp

	var deck: Array[Dictionary] = []
	for raw_item: Dictionary in items:
		var item: Dictionary = raw_item.duplicate(true)
		var orig_choices: Array = item.get("choices", [])
		var orig_correct: int = int(item.get("correct", 0))
		var indexed: Array[Dictionary] = []
		for ci: int in range(orig_choices.size()):
			indexed.append({"text": str(orig_choices[ci]), "is_ok": ci == orig_correct})
		for k: int in range(indexed.size() - 1, 0, -1):
			var r: int = act_rng.randi_range(0, k)
			var swap: Dictionary = indexed[k]
			indexed[k] = indexed[r]
			indexed[r] = swap
		var new_choices: Array[String] = []
		var new_correct: int = 0
		for ni: int in range(indexed.size()):
			new_choices.append(str(indexed[ni]["text"]))
			if bool(indexed[ni]["is_ok"]):
				new_correct = ni
		item["choices"] = new_choices
		item["correct"] = new_correct
		deck.append(item)
	return deck

func queue_mistake(item: Dictionary) -> void:
	# Competitive online mode strictly disables mistake re-queue for fair identical seeds
	if mode_name == "online" or item.is_empty():
		return
	var item_id: String = str(item.get("id", ""))
	if item_id.is_empty():
		return
	for existing: Dictionary in mistake_queue:
		if str(existing.get("id", "")) == item_id:
			return
	if mistake_queue.size() >= 6:
		mistake_queue.pop_front()
	var copy: Dictionary = item.duplicate(true)
	copy["is_review"] = true
	mistake_queue.append(copy)

func pop_mistake() -> Dictionary:
	if mode_name == "online" or mistake_queue.is_empty():
		return {}
	return mistake_queue.pop_front()

func submit_answer(item: Dictionary, chosen_idx: int) -> Dictionary:
	if is_game_over or item.is_empty():
		return {"ok": false, "game_over": is_game_over, "gained": 0}
	var expected: int = int(item.get("correct", 0))
	var choices_arr: Array = item.get("choices", [])
	var right_text: String = str(choices_arr[expected]) if expected >= 0 and expected < choices_arr.size() else ""
	var hint_text: String = str(item.get("strategyHint", ""))
	var exp_text: String = str(item.get("explanation", ""))

	if chosen_idx == expected:
		correct_count += 1
		streak += 1
		best_streak = maxi(best_streak, streak)
		var bonus: int = mini(streak - 1, 4) * STREAK_BONUS
		var gained: int = CORRECT_POINTS + bonus
		score += gained
		hud_updated.emit()
		toast_requested.emit("✅ ถูกต้อง! +%d — %s" % [gained, exp_text], "good", right_text)
		return {"ok": true, "game_over": false, "gained": gained, "right_text": right_text}
	else:
		wrong_count += 1
		streak = 0
		shields = maxi(0, shields - 1)
		queue_mistake(item)
		if shields <= 0:
			won_all = false
			is_game_over = true
			is_active = false
		hud_updated.emit()
		var retry_note: String = " · จะวนทบทวนอีกครั้ง!" if (not is_game_over and mode_name != "online") else ""
		toast_requested.emit("❌ ยังไม่ถูก · คำใบ้: %s%s" % [hint_text, retry_note], "bad", "")
		if is_game_over:
			_emit_round_finished(false)
		return {"ok": false, "game_over": is_game_over, "gained": 0, "hint": hint_text, "right_text": right_text}

func apply_hazard_hit(reason: String) -> bool:
	if is_game_over:
		return true
	wrong_count += 1
	streak = 0
	shields = maxi(0, shields - 1)
	if shields <= 0:
		won_all = false
		is_game_over = true
		is_active = false
	hud_updated.emit()
	toast_requested.emit("%s (เกราะเหลือ %d/%d)" % [reason, shields, MAX_SHIELDS], "bad", "")
	if is_game_over:
		_emit_round_finished(false)
	return is_game_over

func award_firewall_block() -> int:
	if is_game_over:
		return 0
	blocked_phish += 1
	score += FIREWALL_BLOCK_POINTS
	hud_updated.emit()
	toast_requested.emit("🛡️ สกัด Phishing Bot สำเร็จ! +%d" % FIREWALL_BLOCK_POINTS, "info", "")
	return FIREWALL_BLOCK_POINTS

func advance_shift() -> Dictionary:
	var bonus: int = SHIFT_CLEAR_BONUS + shields * 25
	score += bonus
	shift_cleared_count += 1
	if current_act >= 3:
		won_all = true
		is_game_over = true
		is_active = false
		hud_updated.emit()
		_emit_round_finished(true)
		return {"bonus": bonus, "won_all": true, "next_act": 3}
	current_act += 1
	hud_updated.emit()
	var meta: Dictionary = get_shift_meta(current_act)
	shift_changed.emit(current_act, str(meta.get("name", "")))
	return {"bonus": bonus, "won_all": false, "next_act": current_act}

func _emit_round_finished(p_won: bool) -> void:
	if _round_finished_emitted:
		return
	_round_finished_emitted = true
	round_finished.emit(p_won)

func finish_round(p_won: bool) -> void:
	won_all = p_won
	is_game_over = true
	is_active = false
	hud_updated.emit()
	_emit_round_finished(won_all)
