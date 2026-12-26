extends Node
## GameState autoload for Siam Voyage Chronicle (social/siam-voyage-chronicle).
## 39 OBEC-aligned elementary Social Studies (สังคมศึกษา ป.4–ป.6) items:
##   Act 1 (13): 6 Regions of Thailand Geography & Landmarks (ภูมิศาสตร์ 6 ภูมิภาค)
##   Act 2 (13): Thai Historical Eras Sukhothai -> Ayutthaya -> Rattanakosin
##   Act 3 (13): Sufficiency Economy (3 ห่วง 2 เงื่อนไข) & Ethical Trade Scenarios

signal hud_updated
signal toast_requested(message: String, tone: String, speak_word: String)
signal era_changed(act_num: int, era_name: String)
signal round_finished(won_all: bool)

const MAX_SAILS: int = 5
const QUESTS_PER_ACT: int = 5
const CORRECT_POINTS: int = 130
const STREAK_BONUS: int = 30
const BALANCE_BONUS: int = 60
const ERA_CLEAR_BONUS: int = 260

const ERA_META: Dictionary = {
	1: {
		"name": "องก์ที่ 1: แผนที่ 6 ภูมิภาคแห่งสยาม",
		"bgm": "river",
		"accent": Color(0.22, 0.84, 0.72),
		"water_top": Color(0.06, 0.28, 0.42),
		"water_bot": Color(0.05, 0.20, 0.34),
	},
	2: {
		"name": "องก์ที่ 2: สุโขทัย → อยุธยา → รัตนโกสินทร์",
		"bgm": "history",
		"accent": Color(0.98, 0.74, 0.22),
		"water_top": Color(0.11, 0.24, 0.38),
		"water_bot": Color(0.08, 0.16, 0.30),
	},
	3: {
		"name": "องก์ที่ 3: เศรษฐกิจพอเพียงและการค้าอย่างมีจริยธรรม",
		"bgm": "sufficiency",
		"accent": Color(0.45, 0.92, 0.48),
		"water_top": Color(0.05, 0.30, 0.34),
		"water_bot": Color(0.04, 0.20, 0.24),
	},
}

const QUESTION_BANK: Array[Dictionary] = [
	# ── ACT 1: 6 Regions of Thailand Geography & Landmarks (13 items) ──
	{
		"id": "geo_01",
		"act": 1,
		"regionOrEra": "ภาคเหนือ",
		"prompt": "ยอดดอยที่สูงที่สุดในประเทศไทย ตั้งอยู่ในจังหวัดเชียงใหม่คือข้อใด?",
		"choices": ["ดอยสุเทพ", "ดอยอินทนนท์", "ภูชี้ฟ้า", "ดอยตุง"],
		"correct": 1,
		"strategyHint": "ตั้งอยู่ในอุทยานแห่งชาติที่ขึ้นชื่อเรื่องน้ำตกวชิรธารและทะเลหมอกหนาวเย็นสุดของประเทศ",
		"explanation": "ดอยอินทนนท์สูงประมาณ 2,565 เมตรเหนือระดับน้ำทะเล สูงที่สุดในไทย",
	},
	{
		"id": "geo_02",
		"act": 1,
		"regionOrEra": "ภาคตะวันออกเฉียงเหนือ",
		"prompt": "แม่น้ำสายใหญ่ที่กั้นพรมแดนไทย–ลาว และหล่อเลี้ยงภาคอีสานคือแม่น้ำใด?",
		"choices": ["แม่น้ำเจ้าพระยา", "แม่น้ำตาปี", "แม่น้ำโขง", "แม่น้ำแควน้อย"],
		"correct": 2,
		"strategyHint": "ไหลผ่านตั้งแต่เชียงราย หนองคาย นครพนม ลงไปยังประเทศกัมพูชาและเวียดนาม",
		"explanation": "แม่น้ำโขงเป็นแม่น้ำนานาชาติสายสำคัญทางตอนเหนือและตะวันออกของภาคอีสาน",
	},
	{
		"id": "geo_03",
		"act": 1,
		"regionOrEra": "ภาคกลาง",
		"prompt": "เหตุใดภาคกลางจึงได้รับสมญานามว่า 'อู่ข้าวอู่น้ำ' ของประเทศไทย?",
		"choices": ["มีภูเขาสูงและหิมะปกคลุม", "มีทะเลทรายแห้งแล้ง", "มีหน้าผาหินปูนแคบ ๆ", "เป็นที่ราบลุ่มแม่น้ำดินตะกอนอุดมสมบูรณ์"],
		"correct": 3,
		"strategyHint": "นึกถึงลักษณะภูมิประเทศบริเวณแม่น้ำสายหลักที่น้ำท่วมถึงและพัดพาดินดีมาทับถม",
		"explanation": "ที่ราบลุ่มเจ้าพระยามีดินตะกอนสมบูรณ์และน้ำท่าเพียงพอ จึงปลูกข้าวได้ดีตลอดปี",
	},
	{
		"id": "geo_04",
		"act": 1,
		"regionOrEra": "ภาคตะวันออก",
		"prompt": "ภาคตะวันออกขึ้นชื่อด้านเกษตรกรรมผลไม้ชนิดใดมากที่สุดในจังหวัดจันทบุรี–ระยอง?",
		"choices": ["ทุเรียน มังคุด และเงาะ", "สตรอว์เบอร์รีและลิ้นจี่เมืองหนาว", "อินทผลัมทะเลทราย", "แอปเปิลหิมะ"],
		"correct": 0,
		"strategyHint": "ผลไม้เขตร้อนกลิ่นหอมและผลสีม่วงรสหวานอมเปรี้ยวที่มักจัดเทศกาลช่วงเดือนพฤษภาคม",
		"explanation": "ภูมิอากาศฝนชุกและดินภูเขาไฟเก่าของจันทบุรี–ระยองเหมาะแก่ผลไม้เขตร้อนอย่างยิ่ง",
	},
	{
		"id": "geo_05",
		"act": 1,
		"regionOrEra": "ภาคตะวันตก",
		"prompt": "จังหวัดกาญจนบุรีในภาคตะวันตก มีแหล่งประวัติศาสตร์และธรรมชาติเด่นข้อใด?",
		"choices": ["หาดสมิหลาและเกาะยอ", "สะพานข้ามแม่น้ำแควและน้ำตกเอราวัณ", "ปราสาทหินพนมรุ้ง", "ดอยอ่างขาง"],
		"correct": 1,
		"strategyHint": "นึกถึงทางรถไฟสายประวัติศาสตร์สมัยสงครามโลกครั้งที่ 2 และน้ำตก 7 ชั้นสีเขียวมรกต",
		"explanation": "กาญจนบุรีมีเทือกเขาถนนธงชัย–ตะนาวศรี แม่น้ำแคว และน้ำตกเอราวัณอันเลื่องชื่อ",
	},
	{
		"id": "geo_06",
		"act": 1,
		"regionOrEra": "ภาคใต้",
		"prompt": "ชายฝั่งทะเลด้านตะวันตกของภาคใต้ (เช่น ภูเก็ต กระบี่ พังงา) ติดกับทะเลใด?",
		"choices": ["ทะเลจีนใต้", "ทะเลสาบสงขลา", "ทะเลอันดามัน", "อ่าวเบงกอลเหนือ"],
		"correct": 2,
		"strategyHint": "แยกให้ชัดระหว่างอ่าวด้านตะวันออก กับทะเลเปิดทางฝั่งตะวันตกของคาบสมุทร",
		"explanation": "ชายฝั่งตะวันตกภาคใต้ติดทะเลอันดามัน ส่วนฝั่งตะวันออกติดอ่าวไทย",
	},
	{
		"id": "geo_07",
		"act": 1,
		"regionOrEra": "ภาคเหนือ",
		"prompt": "แม่น้ำปิง วัง ยม และน่าน ไหลมารวมกันกลายเป็นแม่น้ำเจ้าพระยาที่จังหวัดใด?",
		"choices": ["เชียงราย", "พิษณุโลก", "ลพบุรี", "นครสวรรค์"],
		"correct": 3,
		"strategyHint": "จังหวัดนี้มีชื่อเรียกสถานที่บรรจบว่า 'ปากน้ำโพ' เป็นประตูสู่ภาคเหนือ",
		"explanation": "แม่น้ำทั้ง 4 สายรวมกันที่ปากน้ำโพ จังหวัดนครสวรรค์ ก่อเกิดแม่น้ำเจ้าพระยา",
	},
	{
		"id": "geo_08",
		"act": 1,
		"regionOrEra": "ภาคตะวันออกเฉียงเหนือ",
		"prompt": "แหล่งโบราณคดีบ้านเชียงที่ได้รับการขึ้นทะเบียนมรดกโลก อยู่ในจังหวัดใด?",
		"choices": ["อุดรธานี", "ภูเก็ต", "ตาก", "ตราด"],
		"correct": 0,
		"strategyHint": "ตั้งอยู่ทางตอนบนของภาคอีสาน โดดเด่นเรื่องเครื่องปั้นดินเผาลายเขียนสีแดง",
		"explanation": "บ้านเชียง จังหวัดอุดรธานี เป็นแหล่งอารยธรรมก่อนประวัติศาสตร์สำคัญของไทย",
	},
	{
		"id": "geo_09",
		"act": 1,
		"regionOrEra": "ภาคกลาง",
		"prompt": "อุทยานประวัติศาสตร์สุโขทัยและอยุธยา สะท้อนถึงความสำคัญของภูมิภาคใดเป็นพิเศษ?",
		"choices": ["พื้นที่ทะเลทรายสูง", "ที่ราบลุ่มแม่น้ำที่เป็นศูนย์กลางตั้งเมือง", "เทือกเขาหิมะ", "เกาะปะการังกลางมหาสมุทร"],
		"correct": 1,
		"strategyHint": "เมืองหลวงโบราณมักตั้งใกล้เส้นทางน้ำเพื่อการเกษตรและการคมนาคม",
		"explanation": "ลุ่มน้ำยมและเจ้าพระยาเอื้อต่อการตั้งถิ่นฐาน การค้า และการชลประทานโบราณ",
	},
	{
		"id": "geo_10",
		"act": 1,
		"regionOrEra": "ภาคตะวันออก",
		"prompt": "เกาะใดเป็นเกาะขนาดใหญ่และแหล่งท่องเที่ยวทางทะเลสำคัญของจังหวัดตราด?",
		"choices": ["เกาะพีพี", "เกาะสมุย", "เกาะช้าง", "เกาะตะรุเตา"],
		"correct": 2,
		"strategyHint": "ตั้งอยู่สุดขอบภาคตะวันออกใกล้ชายแดน มีชื่อเดียวกับสัตว์คู่บ้านคู่เมืองขนาดใหญ่",
		"explanation": "เกาะช้างอยู่ในอุทยานแห่งชาติหมู่เกาะช้าง จังหวัดตราด ทางภาคตะวันออก",
	},
	{
		"id": "geo_11",
		"act": 1,
		"regionOrEra": "ภาคตะวันตก",
		"prompt": "เทือกเขาใดทอดยาวเป็นแนวกั้นพรมแดนธรรมชาติระหว่างไทยกับเมียนมาทางภาคตะวันตก?",
		"choices": ["เทือกเขาพนมดงรัก", "เทือกเขาสันกาลาคีรี", "เทือกเขาบรรทัด", "เทือกเขาตะนาวศรี"],
		"correct": 3,
		"strategyHint": "แนวเขายาวลงมาจากกาญจนบุรี–ราชบุรี–เพชรบุรี–ประจวบคีรีขันธ์",
		"explanation": "เทือกเขาตะนาวศรีเป็นแนวพรมแดนธรรมชาติสำคัญฝั่งตะวันตกของไทย",
	},
	{
		"id": "geo_12",
		"act": 1,
		"regionOrEra": "ภาคใต้",
		"prompt": "พืชเศรษฐกิจหลักที่นิยมปลูกมากในภาคใต้เนื่องจากฝนตกชุกเกือบทั้งปีคือข้อใด?",
		"choices": ["ยางพาราและปาล์มน้ำมัน", "ข้าวสาลี", "องุ่นไวน์", "ถั่วเหลืองเมืองหนาว"],
		"correct": 0,
		"strategyHint": "เป็นไม้ยืนต้นที่ให้น้ำยางสีขาวและผลทะลายสำหรับสกัดน้ำมันพืช",
		"explanation": "ภูมิอากาศแบบมรสุมเขตร้อนฝนชุกของภาคใต้เหมาะกับยางพาราและปาล์มน้ำมัน",
	},
	{
		"id": "geo_13",
		"act": 1,
		"regionOrEra": "ภาคตะวันออกเฉียงเหนือ",
		"prompt": "ภาคอีสานมีลักษณะภูมิประเทศส่วนใหญ่แบบใดที่ต้องเก็บกักน้ำไว้ใช้หน้าแล้ง?",
		"choices": ["เกาะกลางทะเล", "ที่ราบสูงรูปแอ่งกระทะ (แอ่งโคราช–สกลนคร)", "ธารน้ำแข็ง", "ปล่องภูเขาไฟริมทะเล"],
		"correct": 1,
		"strategyHint": "ดินมักเป็นดินทรายอุ้มน้ำได้น้อยและมีลักษณะยกตัวสูงกว่าภาคกลาง",
		"explanation": "ที่ราบสูงโคราชและแอ่งสกลนครทำให้ต้องมีการสร้างอ่างเก็บน้ำและแก้มลิงช่วยเกษตรกร",
	},

	# ── ACT 2: Thai Historical Eras Sukhothai -> Ayutthaya -> Rattanakosin (13 items) ──
	{
		"id": "his_01",
		"act": 2,
		"regionOrEra": "สุโขทัย",
		"prompt": "พระมหากษัตริย์ผู้ทรงประดิษฐ์ 'ลายสือไทย' ในสมัยสุโขทัยคือพระองค์ใด?",
		"choices": ["พ่อขุนรามคำแหงมหาราช", "สมเด็จพระนเรศวรมหาราช", "สมเด็จพระนารายณ์มหาราช", "พระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลก"],
		"correct": 0,
		"strategyHint": "ทรงปรากฏพระนามในศิลาจารึกหลักที่ 1 ซึ่งเป็นหลักฐานอักษรไทยยุคแรก",
		"explanation": "พ่อขุนรามคำแหงมหาราชทรงประดิษฐ์ลายสือไทยเมื่อ พ.ศ. 1826",
	},
	{
		"id": "his_02",
		"act": 2,
		"regionOrEra": "สุโขทัย",
		"prompt": "ระบบชลประทานขุดสระกักเก็บน้ำไว้บนเนินเขาและเชิงเขาสมัยสุโขทัยเรียกว่าอะไร?",
		"choices": ["คลองรังสิต", "ตระพังและสรีดภงส์", "เขื่อนภูมิพล", "อ่างน้ำเจ้าพระยา"],
		"correct": 1,
		"strategyHint": "เป็นคำโบราณของชาวสุโขทัยที่แปลว่าสระน้ำหรือทำนบดินกั้นน้ำ",
		"explanation": "สรีดภงส์คือทำนบดินกั้นน้ำ และตระพังคือสระน้ำไว้ใช้อุปโภคบริโภคตลอดปี",
	},
	{
		"id": "his_03",
		"act": 2,
		"regionOrEra": "สุโขทัย",
		"prompt": "สินค้าส่งออกสำคัญจากเมืองสุโขทัยและศรีสัชนาลัยที่ล่องสำเภาขายต่างแดนคือ?",
		"choices": ["น้ำมันดิบ", "รถยนต์ไฟฟ้า", "เครื่องสังคโลก", "แก้วคริสตัล"],
		"correct": 2,
		"strategyHint": "เป็นเครื่องปั้นดินเผาเคลือบสีเขียวไข่กาหรือลายปลาที่เผาในเตาทุเรียง",
		"explanation": "เครื่องสังคโลกเป็นงานหัตถกรรมส่งออกชื่อดังของสุโขทัยในเอเชียตะวันออกเฉียงใต้",
	},
	{
		"id": "his_04",
		"act": 2,
		"regionOrEra": "สุโขทัย",
		"prompt": "รูปแบบการปกครองสมัยสุโขทัยตอนต้นที่ใกล้ชิดระหว่างผู้ปกครองกับราษฎรคือแบบใด?",
		"choices": ["เผด็จการทหาร", "สมบูรณาญาสิทธิราชย์แบบเทวราชา", "สหพันธรัฐ", "พ่อปกครองลูก"],
		"correct": 3,
		"strategyHint": "ราษฎรสามารถไปสั่นกระดิ่งร้องทุกข์หน้าประตูวังได้โดยตรง",
		"explanation": "พ่อขุนทรงดูแลราษฎรเสมือนคนในครอบครัว เปิดโอกาสให้ร้องทุกข์ได้ใกล้ชิด",
	},
	{
		"id": "his_05",
		"act": 2,
		"regionOrEra": "อยุธยา",
		"prompt": "กรุงศรีอยุธยามีแม่น้ำสำคัญ 3 สายล้อมรอบเป็นเกาะเมือง ได้แก่เจ้าพระยา ป่าสัก และ?",
		"choices": ["แม่น้ำลพบุรี", "แม่น้ำโขง", "แม่น้ำมูล", "แม่น้ำน่าน"],
		"correct": 0,
		"strategyHint": "ชื่อแม่น้ำนี้ตรงกับจังหวัดโบราณใกล้เคียงที่มีพระปรางค์สามยอด",
		"explanation": "แม่น้ำเจ้าพระยา ป่าสัก และลพบุรี ช่วยป้องกันข้าศึกและเอื้อต่อการค้าทางเรือ",
	},
	{
		"id": "his_06",
		"act": 2,
		"regionOrEra": "อยุธยา",
		"prompt": "กษัตริย์ผู้ทรงสถาปนากรุงศรีอยุธยาเป็นราชธานีเมื่อ พ.ศ. 1893 คือพระองค์ใด?",
		"choices": ["สมเด็จพระเจ้าตากสินมหาราช", "สมเด็จพระรามาธิบดีที่ 1 (พระเจ้าอู่ทอง)", "พ่อขุนศรีอินทราทิตย์", "สมเด็จพระมหาธรรมราชา"],
		"correct": 1,
		"strategyHint": "เป็นปฐมกษัตริย์แห่งราชวงศ์อู่ทองผู้ทรงวางรากฐานการปกครองแบบจตุสดมภ์",
		"explanation": "สมเด็จพระเจ้าอู่ทองทรงสถาปนาอยุธยาขึ้นเป็นศูนย์กลางการค้าและอำนาจยาวนาน 417 ปี",
	},
	{
		"id": "his_07",
		"act": 2,
		"regionOrEra": "อยุธยา",
		"prompt": "การค้ากับต่างชาติสมัยอยุธยารุ่งเรืองมากเพราะอะไร?",
		"choices": ["ปิดประเทศห้ามเรือเข้าออก", "อยู่บนยอดเขาสูง", "ตั้งใกล้ปากอ่าวเชื่อมต่อเส้นทางเรือสำเภานานาชาติ", "ไม่มีภาษีหรือกฎใด ๆ"],
		"correct": 2,
		"strategyHint": "เรือสินค้าจากจีน อินเดีย เปอร์เซีย และยุโรปเดินทางเข้ามาเทียบท่าได้สะดวก",
		"explanation": "ทำเลริมแม่น้ำเจ้าพระยาใกล้ทะเลทำให้อยุธยาเป็นเมืองท่าระดับโลกในยุคนั้น",
	},
	{
		"id": "his_08",
		"act": 2,
		"regionOrEra": "อยุธยา",
		"prompt": "กรมพระคลังสินค้าในสมัยอยุธยาทำหน้าที่หลักอย่างไร?",
		"choices": ["สอนวาดภาพ", "ดูแลป่าสงวน", "ออกกฎหมายจราจร", "ควบคุมและผูกขาดการค้าสินค้าสำคัญกับต่างชาติ"],
		"correct": 3,
		"strategyHint": "เกี่ยวข้องกับการซื้อขายของป่า ดีบุก ข้าว และรายได้เข้าท้องพระคลัง",
		"explanation": "พระคลังสินค้าจัดการการค้าสำเภาหลวงและจัดเก็บรายได้จากเรือต่างประเทศ",
	},
	{
		"id": "his_09",
		"act": 2,
		"regionOrEra": "ธนบุรี",
		"prompt": "หลังกรุงศรีอยุธยาเสียครั้งที่ 2 พระองค์ใดทรงกอบกู้เอกราชและตั้งกรุงธนบุรี?",
		"choices": ["สมเด็จพระเจ้าตากสินมหาราช", "สมเด็จพระนารายณ์มหาราช", "พ่อขุนผาเมือง", "พระมหาธรรมราชาที่ 1"],
		"correct": 0,
		"strategyHint": "ทรงรวบรวมไพร่พลจากจันทบุรีและตีค่ายโพธิ์สามต้นคืนได้ในเวลาไม่นาน",
		"explanation": "สมเด็จพระเจ้าตากสินมหาราชทรงกอบกู้เอกราชเมื่อ พ.ศ. 2310 และตั้งกรุงธนบุรี",
	},
	{
		"id": "his_10",
		"act": 2,
		"regionOrEra": "รัตนโกสินทร์",
		"prompt": "ปฐมกษัตริย์แห่งกรุงรัตนโกสินทร์ (รัชกาลที่ 1) ทรงสถาปนาราชธานีในปี พ.ศ. ใด?",
		"choices": ["พ.ศ. 1893", "พ.ศ. 2325", "พ.ศ. 2475", "พ.ศ. 1826"],
		"correct": 1,
		"strategyHint": "เกิดต่อจากสมัยกรุงธนบุรี (15 ปีหลัง พ.ศ. 2310)",
		"explanation": "รัชกาลที่ 1 ทรงย้ายราชธานีข้ามฝั่งแม่น้ำเจ้าพระยามาฝั่งพระนครเมื่อ พ.ศ. 2325",
	},
	{
		"id": "his_11",
		"act": 2,
		"regionOrEra": "รัตนโกสินทร์",
		"prompt": "การปฏิรูปที่สำคัญยิ่งในสมัยรัชกาลที่ 5 เพื่อมอบอิสรภาพแก่คนไทยคือเรื่องใด?",
		"choices": ["การสร้างเมืองใต้ดิน", "การยกเลิกเรือสำเภา", "การเลิกทาสและเลิกไพร่อย่างสันติ", "การปิดโรงเรียน"],
		"correct": 2,
		"strategyHint": "ทรงค่อย ๆ ปลดปล่อยลูกทาสและผู้ถูกเกณฑ์แรงงานให้มีสิทธิทำงานหาเลี้ยงตนได้",
		"explanation": "รัชกาลที่ 5 ทรงเลิกทาสแบบค่อยเป็นค่อยไปจนสำเร็จโดยไม่เกิดสงครามกลางเมือง",
	},
	{
		"id": "his_12",
		"act": 2,
		"regionOrEra": "รัตนโกสินทร์",
		"prompt": "เหตุใดสมัยรัชกาลที่ 5 จึงทรงเร่งสร้างทางรถไฟ โทรเลข และไปรษณีย์?",
		"choices": ["เพื่อให้ประชาชนเลิกค้าขาย", "เพื่อย้ายเมืองหลวงขึ้นเขา", "เพื่อเล่นเกมเท่านั้น", "เพื่อเชื่อมการคมนาคม การค้า และความมั่นคงทั่วประเทศ"],
		"correct": 3,
		"strategyHint": "นึกถึงประโยชน์ของการเดินทางและส่งข่าวสารระหว่างเมืองหลวงกับหัวเมืองไกล",
		"explanation": "สาธารณูปโภคสมัยใหม่ช่วยยกระดับเศรษฐกิจ การบริหาร และรักษาเอกราชของสยาม",
	},
	{
		"id": "his_13",
		"act": 2,
		"regionOrEra": "ลำดับยุคสมัย",
		"prompt": "ข้อใดเรียงลำดับราชธานีสำคัญในประวัติศาสตร์ไทยจากอดีตมาปัจจุบันได้ถูกต้อง?",
		"choices": ["สุโขทัย -> อยุธยา -> ธนบุรี -> รัตนโกสินทร์", "อยุธยา -> สุโขทัย -> ธนบุรี -> รัตนโกสินทร์", "ธนบุรี -> สุโขทัย -> รัตนโกสินทร์ -> อยุธยา", "รัตนโกสินทร์ -> อยุธยา -> สุโขทัย -> ธนบุรี"],
		"correct": 0,
		"strategyHint": "เริ่มจากอาณาจักรแรกที่มีลายสือไทย แล้วตามด้วยเมืองเกาะ 417 ปี ก่อนย้ายมากรุงเทพฯ",
		"explanation": "ลำดับราชธานีไทยคือ สุโขทัย → อยุธยา → ธนบุรี → รัตนโกสินทร์",
	},

	# ── ACT 3: Sufficiency Economy & Ethical Trade (13 items) ──
	{
		"id": "suf_01",
		"act": 3,
		"regionOrEra": "หลัก 3 ห่วง",
		"prompt": "องค์ประกอบ '3 ห่วง' ในปรัชญาของเศรษฐกิจพอเพียงได้แก่ข้อใด?",
		"choices": ["รวยเร็ว โชคดี แข่งขัน", "พอประมาณ มีเหตุผล มีภูมิคุ้มกัน", "ซื้อมาก ขายแพง กู้เพิ่ม", "เก็บเงียบ ไม่เรียน ไม่แบ่งปัน"],
		"correct": 1,
		"strategyHint": "เน้นความสมดุลไม่มากไม่น้อย คิดไตร่ตรองรอบคอบ และเตรียมพร้อมรับความเสี่ยง",
		"explanation": "3 ห่วงประกอบด้วย พอประมาณ มีเหตุผล และมีภูมิคุ้มกันที่ดีในตัว",
	},
	{
		"id": "suf_02",
		"act": 3,
		"regionOrEra": "หลัก 2 เงื่อนไข",
		"prompt": "นอกจาก 3 ห่วงแล้ว '2 เงื่อนไข' ที่เป็นฐานค้ำจุนเศรษฐกิจพอเพียงคืออะไร?",
		"choices": ["เงินกู้และโฆษณา", "โชคชะตาและกำลังกาย", "ความรู้และคุณธรรม", "ความเร็วและเครื่องจักร"],
		"correct": 2,
		"strategyHint": "หนึ่งอย่างเกี่ยวกับปัญญาการเรียนรู้ อีกหนึ่งอย่างเกี่ยวกับความซื่อสัตย์สุจริต",
		"explanation": "เงื่อนไขความรู้คู่คุณธรรมทำให้การตัดสินใจรอบคอบและไม่เบียดเบียนผู้อื่น",
	},
	{
		"id": "suf_03",
		"act": 3,
		"regionOrEra": "ความพอประมาณ",
		"prompt": "ข้อใดแสดงถึง 'ความพอประมาณ' ในการเลือกซื้อของเล่นหรืออุปกรณ์การเรียน?",
		"choices": ["กู้เงินซื้อรุ่นแพงสุดทุกเดือน", "ซื้อตามเพื่อนทั้งที่ของเดิมยังใหม่", "โยนของเก่าทิ้งเพื่อได้ซื้อใหม่", "เลือกของที่จำเป็น เหมาะกับงบประมาณและฐานะ"],
		"correct": 3,
		"strategyHint": "พิจารณาความจำเป็นจริงเทียบกับกำลังเงินที่มีโดยไม่สร้างหนี้เดือดร้อน",
		"explanation": "ความพอประมาณคือการกระทำแต่พอดี ไม่ฟุ่มเฟือยเกินกำลังและไม่ตระหนี่เกินไป",
	},
	{
		"id": "suf_04",
		"act": 3,
		"regionOrEra": "การมีภูมิคุ้มกัน",
		"prompt": "พ่อค้าเรือสำเภาแบ่งรายได้ส่วนหนึ่งเก็บเป็นเงินออมฉุกเฉิน สอดคล้องกับห่วงใด?",
		"choices": ["มีภูมิคุ้มกันที่ดี", "ความโลภ", "การพนันเสี่ยงโชค", "การปิดกั้นความรู้"],
		"correct": 0,
		"strategyHint": "คิดถึงการเตรียมพร้อมไว้ล่วงหน้าหากเกิดพายุหรือยอดขายตกต่ำในอนาคต",
		"explanation": "เงินออมสำรองช่วยรับมือเหตุการณ์ไม่คาดฝันได้ จึงเป็นการสร้างภูมิคุ้มกัน",
	},
	{
		"id": "suf_05",
		"act": 3,
		"regionOrEra": "ความมีเหตุผล",
		"prompt": "ก่อนลงทุนผลิตสินค้าเพิ่ม ชาวสวนเปรียบเทียบต้นทุน ความต้องการตลาด และสภาพอากาศ คือการใช้หลักใด?",
		"choices": ["การเดาตามอารมณ์", "ความมีเหตุผล", "การลอกเพื่อนโดยไม่คิด", "การโกงราคา"],
		"correct": 1,
		"strategyHint": "เป็นการวิเคราะห์ข้อมูลและผลดีผลเสียก่อนลงมือตัดสินใจ",
		"explanation": "ความมีเหตุผลคือการตัดสินใจโดยใช้ข้อมูลและคาดการณ์ผลที่จะตามมาอย่างรอบคอบ",
	},
	{
		"id": "suf_06",
		"act": 3,
		"regionOrEra": "จริยธรรมการค้า",
		"prompt": "แม่ค้าที่ติดป้ายราคาชัดเจน ชั่งน้ำหนักตรงจริง และแจ้งคุณภาพสินค้าตามจริง ยึดคุณธรรมใด?",
		"choices": ["การเอาเปรียบ", "การผูกขาด", "ความซื่อสัตย์สุจริต", "การปกปิดข้อมูล"],
		"correct": 2,
		"strategyHint": "ทำให้ลูกค้าไว้วางใจและกลับมาอุดหนุนอย่างยั่งยืนในระยะยาว",
		"explanation": "ความซื่อสัตย์เป็นหัวใจของเงื่อนไขคุณธรรมและสร้างชื่อเสียงยั่งยืนให้ชุมชน",
	},
	{
		"id": "suf_07",
		"act": 3,
		"regionOrEra": "เกษตรทฤษฎีใหม่",
		"prompt": "การแบ่งที่ดินปลูกพืชหลายชนิด ขุดสระน้ำ และเลี้ยงปลาตามทฤษฎีใหม่ ช่วยแก้ปัญหาใด?",
		"choices": ["ทำให้ดินเสียเร็วขึ้น", "ต้องพึ่งพาพ่อค้าคนกลางทั้งหมด", "ลดอาหารในครัวเรือน", "ลดความเสี่ยงหากพืชชนิดหนึ่งราคาตกหรือน้ำแล้ง"],
		"correct": 3,
		"strategyHint": "อย่าเก็บไข่ทั้งหมดไว้ในตะกร้าใบเดียว การกระจายแหล่งอาหารและรายได้ย่อมปลอดภัยกว่า",
		"explanation": "เกษตรผสมผสานสร้างความมั่นคงทางอาหารและลดความเสี่ยงทางเศรษฐกิจ",
	},
	{
		"id": "suf_08",
		"act": 3,
		"regionOrEra": "บันทึกรายรับ-รายจ่าย",
		"prompt": "การจดบันทึกรายรับ-รายจ่ายประจำวัน มีประโยชน์ที่สุดอย่างไร?",
		"choices": ["เห็นพฤติกรรมการใช้เงินและตัดรายจ่ายที่ไม่จำเป็นได้", "ทำให้ไม่ต้องทำงาน", "เพิ่มราคาสินค้าทันที", "ซ่อนเงินจากทุกคน"],
		"correct": 0,
		"strategyHint": "เมื่อมองเห็นตัวเลขจริง เราจะวางแผนออมและควบคุมการใช้จ่ายได้ชัดเจน",
		"explanation": "บัญชีครัวเรือนช่วยให้เข้าใจฐานะการเงินและวางแผนพอประมาณได้แม่นยำ",
	},
	{
		"id": "suf_09",
		"act": 3,
		"regionOrEra": "การค้าชุมชน",
		"prompt": "การอุดหนุนสินค้า OTOP ท้องถิ่นที่ผลิตอย่างปลอดภัย ช่วยเศรษฐกิจไทยอย่างไร?",
		"choices": ["ทำให้เงินไหลออกนอกชุมชนทั้งหมด", "กระจายรายได้ให้ชุมชนและสืบสานภูมิปัญญาท้องถิ่น", "ทำลายอาชีพดั้งเดิม", "ทำให้คนเลิกเรียนหนังสือ"],
		"correct": 1,
		"strategyHint": "ลองมองว่าผู้ผลิตได้เงินไปเลี้ยงครอบครัวและหมุนเวียนต่อในตลาดใกล้บ้าน",
		"explanation": "การซื้อสินค้าชุมชนช่วยสร้างงาน กระจายรายได้ และอนุรักษ์วัฒนธรรมการผลิต",
	},
	{
		"id": "suf_10",
		"act": 3,
		"regionOrEra": "สิทธิผู้บริโภค",
		"prompt": "หากนักเรียนซื้อสินค้าแล้วพบว่าชำรุดหรือหมดอายุก่อนวันระบุ ควรทำอย่างไร?",
		"choices": ["เงียบไว้และโยนทิ้ง", "ทุบทำลายร้านค้า", "นำใบเสร็จไปแจ้งร้านเพื่อขอเปลี่ยนหรือคืนเงินอย่างสุภาพ", "ส่งต่อสินค้าหมดอายุให้เพื่อน"],
		"correct": 2,
		"strategyHint": "ใช้หลักฐานการซื้อและสื่อสารอย่างมีเหตุผลตามสิทธิอันชอบธรรม",
		"explanation": "เก็บใบเสร็จและเจรจาอย่างสุภาพเป็นขั้นตอนคุ้มครองสิทธิผู้บริโภคที่ถูกต้อง",
	},
	{
		"id": "suf_11",
		"act": 3,
		"regionOrEra": "สิ่งแวดล้อมกับการค้า",
		"prompt": "โรงงานทอผ้าลงทุนบำบัดน้ำเสียก่อนปล่อยลงแม่น้ำ แสดงถึงแนวคิดใด?",
		"choices": ["ลดคุณภาพชีวิตชุมชน", "หนีความรับผิดชอบ", "เพิ่มมลพิษระยะยาว", "ความรับผิดชอบต่อสังคมและสิ่งแวดล้อม"],
		"correct": 3,
		"strategyHint": "ธุรกิจที่ดีต้องคำนึงถึงชุมชนและทรัพยากรธรรมชาติที่คนรุ่นหลังต้องใช้ร่วมกัน",
		"explanation": "การดูแลสิ่งแวดล้อมสอดคล้องกับเงื่อนไขคุณธรรมและการพัฒนาที่ยั่งยืน",
	},
	{
		"id": "suf_12",
		"act": 3,
		"regionOrEra": "การแบ่งปัน",
		"prompt": "เมื่อชุมชนปลูกผักปลอดสารได้มากเกินกิน จึงนำมาขายราคายุติธรรมและแบ่งผู้สูงอายุ แสดงถึงหลักใด?",
		"choices": ["พึ่งตนเองได้แล้วจึงแบ่งปันอย่างมีน้ำใจ", "กักตุนสินค้าเพื่อปั่นราคา", "ใช้จ่ายเกินตัว", "เพิกเฉยต่อเพื่อนบ้าน"],
		"correct": 0,
		"strategyHint": "เศรษฐกิจพอเพียงขั้นก้าวหน้าคือการรวมกลุ่มและเกื้อกูลกันในสังคม",
		"explanation": "เริ่มจากยืนด้วยตนเองได้ แล้วค่อยขยายเครือข่ายช่วยเหลือเกื้อกูลสู่ชุมชน",
	},
	{
		"id": "suf_13",
		"act": 3,
		"regionOrEra": "การออมและการลงทุน",
		"prompt": "นักเรียนได้เงินค่าขนมวันละ 40 บาท ข้อใดเป็นแผนการเงินที่สมดุลที่สุด?",
		"choices": ["ใช้หมด 40 และขอยืมเพิ่มทุกวัน", "กินพออิ่ม 25-30 บาท ออม 10-15 บาททุกวัน", "ไม่กินอาหารเลยเพื่อเก็บทั้งหมด", "ซื้อแต่ขนมหวานทั้งหมด"],
		"correct": 1,
		"strategyHint": "ทางสายกลางคือดูแลสุขภาพให้ดีพร้อมกับมีเงินออมสม่ำเสมอ",
		"explanation": "การแบ่งใช้เพื่อสุขภาพและออมบางส่วนสะท้อนความพอประมาณและมีภูมิคุ้มกัน",
	},
]

var score: int = 0
var sails: int = MAX_SAILS
var correct_count: int = 0
var wrong_count: int = 0
var streak: int = 0
var best_streak: int = 0
var current_act: int = 1
var visited_ports: int = 0
# 3 Sufficiency Economy meters (0..100)
var moderation: int = 60
var reasonableness: int = 60
var immunity: int = 60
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
	sails = MAX_SAILS
	correct_count = 0
	wrong_count = 0
	streak = 0
	best_streak = 0
	current_act = 1
	visited_ports = 0
	moderation = 60
	reasonableness = 60
	immunity = 60
	is_active = true
	is_game_over = false
	won_all = false
	_round_finished_emitted = false
	hud_updated.emit()
	var meta: Dictionary = get_era_meta(1)
	era_changed.emit(1, str(meta.get("name", "")))

func get_era_meta(act_num: int) -> Dictionary:
	return ERA_META.get(clampi(act_num, 1, 3), ERA_META[1])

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

func are_meters_balanced() -> bool:
	return moderation >= 50 and reasonableness >= 50 and immunity >= 50

func _adjust_meters(d_mod: int, d_rea: int, d_imm: int) -> void:
	moderation = clampi(moderation + d_mod, 0, 100)
	reasonableness = clampi(reasonableness + d_rea, 0, 100)
	immunity = clampi(immunity + d_imm, 0, 100)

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
		visited_ports += 1
		streak += 1
		best_streak = maxi(best_streak, streak)
		_adjust_meters(8, 8, 8)
		var bonus: int = mini(streak - 1, 4) * STREAK_BONUS
		var bal_bonus: int = BALANCE_BONUS if are_meters_balanced() else 0
		var gained: int = CORRECT_POINTS + bonus + bal_bonus
		score += gained
		hud_updated.emit()
		var bal_note: String = " (สมดุลพอเพียง +%d!)" % bal_bonus if bal_bonus > 0 else ""
		toast_requested.emit("✅ ถูกต้อง! +%d%s — %s" % [gained, bal_note, exp_text], "good", right_text)
		return {"ok": true, "game_over": false, "gained": gained, "right_text": right_text}
	else:
		wrong_count += 1
		streak = 0
		sails = maxi(0, sails - 1)
		_adjust_meters(-8, -8, -10)
		queue_mistake(item)
		if sails <= 0:
			won_all = false
			is_game_over = true
			is_active = false
		hud_updated.emit()
		var retry_note: String = " · จะวนทบทวนที่ท่าหน้า!" if (not is_game_over and mode_name != "online") else ""
		toast_requested.emit("❌ ยังไม่ถูก · คำใบ้: %s%s" % [hint_text, retry_note], "bad", "")
		if is_game_over:
			_emit_round_finished(false)
		return {"ok": false, "game_over": is_game_over, "gained": 0, "hint": hint_text, "right_text": right_text}

func apply_storm_hit(reason: String) -> bool:
	if is_game_over:
		return true
	wrong_count += 1
	streak = 0
	sails = maxi(0, sails - 1)
	_adjust_meters(-4, 0, -10)
	if sails <= 0:
		won_all = false
		is_game_over = true
		is_active = false
	hud_updated.emit()
	toast_requested.emit("%s (ใบเรือเหลือ %d/%d)" % [reason, sails, MAX_SAILS], "bad", "")
	if is_game_over:
		_emit_round_finished(false)
	return is_game_over

func advance_era() -> Dictionary:
	var bal_bonus: int = 100 if are_meters_balanced() else 0
	var bonus: int = ERA_CLEAR_BONUS + sails * 25 + bal_bonus
	score += bonus
	if current_act >= 3:
		won_all = true
		is_game_over = true
		is_active = false
		hud_updated.emit()
		_emit_round_finished(true)
		return {"bonus": bonus, "won_all": true, "next_act": 3}
	current_act += 1
	hud_updated.emit()
	var meta: Dictionary = get_era_meta(current_act)
	era_changed.emit(current_act, str(meta.get("name", "")))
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
