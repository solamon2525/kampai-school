extends Node
## GameState autoload for Eco Tower Defense (OBEC P.3–P.6 Science).
## 42 curated items across 3 Acts:
##   Act 1 (14): Ecosystem food chains (producers / herbivores / carnivores / decomposers)
##   Act 2 (14): Habitat adaptations & biodiversity (River Basin)
##   Act 3 (14): Renewable energy vs pollution & invasive-species defense (Solar City)
## Deterministic positive 32-bit RNG seeding & Solo-only mastery re-queue.

signal state_changed
signal round_finished(won_all: bool)

const MAX_LIVES: int = 10
const TOTAL_WAVES: int = 6 # 2 waves per Act (Act 1: 1-2, Act 2: 3-4, Act 3: 5-6 Boss)
const VALID_TOWER_TYPES: Array[String] = ["producer", "solar", "wind", "decomposer"]

const TOWER_COSTS: Dictionary = {
	"producer": 40,
	"solar": 55,
	"wind": 50,
	"decomposer": 45,
}

# 42 OBEC-aligned elementary Science items — 0 duplicate distractors, non-spoiling strategyHint!
const CURRICULUM_BANK: Array[Dictionary] = [
	# ─── ACT 1: FOOD CHAINS & TROPHIC ROLES (14 items) ───
	{
		"id": "ec_01", "act": 1, "category": "Food Chain", "towerType": "producer",
		"prompt": "ในโซ่อาหาร สิ่งมีชีวิตใดทำหน้าที่เป็น 'ผู้ผลิต' (Producer)?",
		"choices": ["ต้นข้าว", "ตั๊กแตน", "กบ", "เหยี่ยว"], "correct": 0,
		"strategyHint": "เลือกสิ่งมีชีวิตที่สร้างอาหารเองได้ด้วยแสงแดดและการสังเคราะห์ด้วยแสง",
		"explanation": "ต้นข้าวเป็นพืชสีเขียว สร้างอาหารเองได้จึงเป็นผู้ผลิตเริ่มต้นของโซ่อาหาร",
	},
	{
		"id": "ec_02", "act": 1, "category": "Food Chain", "towerType": "producer",
		"prompt": "พืชสีเขียวสร้างอาหารได้เองโดยอาศัยพลังงานจากสิ่งใด?",
		"choices": ["เสียงฟ้าร้อง", "แสงอาทิตย์", "แรงลม", "แสงจากหลอดไฟอย่างเดียว"], "correct": 1,
		"strategyHint": "นึกถึงแหล่งพลังงานธรรมชาติที่ส่องลงมายังใบไม้ในเวลากลางวัน",
		"explanation": "พืชใช้แสงอาทิตย์ น้ำ และคาร์บอนไดออกไซด์ ในกระบวนการสังเคราะห์ด้วยแสง",
	},
	{
		"id": "ec_03", "act": 1, "category": "Food Chain", "towerType": "decomposer",
		"prompt": "เห็ด รา และแบคทีเรีย จัดอยู่ในกลุ่มใดของระบบนิเวศ?",
		"choices": ["ผู้ผลิต", "ผู้บริโภคพืช", "ผู้ย่อยสลาย", "ผู้ล่าสูงสุด"], "correct": 2,
		"strategyHint": "สิ่งมีชีวิตกลุ่มนี้ช่วยเปลี่ยนซากพืชซากสัตว์ให้กลายเป็นแร่ธาตุในดิน",
		"explanation": "เห็ด รา และแบคทีเรียเป็นผู้ย่อยสลาย (Decomposer) คืนธาตุอาหารสู่ธรรมชาติ",
	},
	{
		"id": "ec_04", "act": 1, "category": "Food Chain", "towerType": "producer",
		"prompt": "ในโซ่อาหาร 'หญ้า → กระต่าย → สุนัขจิ้งจอก' ลูกศร (→) หมายถึงอะไร?",
		"choices": ["ทิศทางการเดิน", "ขนาดตัวที่ใหญ่กว่า", "ที่อยู่อาศัย", "การถ่ายทอดพลังงาน"], "correct": 3,
		"strategyHint": "สังเกตว่าพลังงานเดินทางจากสิ่งที่เป็นอาหารไปยังผู้ที่กิน",
		"explanation": "ลูกศรในโซ่อาหารชี้จากผู้ถูกกินไปยังผู้กิน แสดงทิศทางการถ่ายทอดพลังงาน",
	},
	{
		"id": "ec_05", "act": 1, "category": "Food Chain", "towerType": "producer",
		"prompt": "สัตว์ข้อใดเป็น 'ผู้บริโภคพืช' (Herbivore)?",
		"choices": ["วัวและกวาง", "เสือและสิงโต", "งูและเหยี่ยว", "ฉลามและจระเข้"], "correct": 0,
		"strategyHint": "เลือกกลุ่มสัตว์ที่กินใบไม้ หญ้า หรือผลไม้เป็นอาหารหลัก",
		"explanation": "วัวและกวางกินพืชเป็นอาหารหลัก จึงเป็นผู้บริโภคพืช (ลำดับที่ 1)",
	},
	{
		"id": "ec_06", "act": 1, "category": "Food Chain", "towerType": "wind",
		"prompt": "สัตว์ข้อใดเป็น 'ผู้บริโภคสัตว์' (Carnivore)?",
		"choices": ["กระต่าย", "เสือ", "หนอนผีเสื้อ", "ช้าง"], "correct": 1,
		"strategyHint": "เลือกสัตว์ที่มีเขี้ยวและกรงเล็บสำหรับล่าสัตว์อื่นเป็นอาหาร",
		"explanation": "เสือกินเนื้อสัตว์อื่นเป็นอาหาร จึงเป็นผู้บริโภคสัตว์ (Carnivore)",
	},
	{
		"id": "ec_07", "act": 1, "category": "Food Chain", "towerType": "decomposer",
		"prompt": "หากในทุ่งนาไม่มี 'กบ' เลย จำนวนตั๊กแตนในระยะแรกจะเปลี่ยนแปลงอย่างไร?",
		"choices": ["ลดลงทันที", "ไม่เปลี่ยนแปลง", "เพิ่มขึ้นมาก", "กลายเป็นพืช"], "correct": 2,
		"strategyHint": "คิดว่าเมื่อผู้ล่าหายไป เหยื่อจะรอดชีวิตและขยายพันธุ์ได้มากขึ้นหรือไม่",
		"explanation": "กบเป็นตัวควบคุมจำนวนตั๊กแตน หากขาดกบ ตั๊กแตนจะเพิ่มขึ้นและทำลายต้นข้าว",
	},
	{
		"id": "ec_08", "act": 1, "category": "Food Chain", "towerType": "producer",
		"prompt": "การกินอาหารทั้งพืชและสัตว์ เช่น มนุษย์และหมี เรียกว่าอะไร?",
		"choices": ["ผู้ผลิต", "ผู้ย่อยสลาย", "ผู้บริโภคพืชอย่างเดียว", "ผู้บริโภคทั้งพืชและสัตว์"], "correct": 3,
		"strategyHint": "ดูคำที่รวมลักษณะของทั้งสองกลุ่มเข้าด้วยกัน",
		"explanation": "สัตว์ที่กินได้ทั้งพืชและสัตว์เรียกว่า Omnivore (ผู้บริโภคทั้งพืชและสัตว์)",
	},
	{
		"id": "ec_09", "act": 1, "category": "Food Chain", "towerType": "decomposer",
		"prompt": "โซ่อาหารหลายสายที่เชื่อมโยงกันซับซ้อนเรียกว่าอะไร?",
		"choices": ["สายใยอาหาร", "วงจรน้ำ", "วัฏจักรคาร์บอน", "ห่วงโซ่โลหะ"], "correct": 0,
		"strategyHint": "นึกถึงโครงข่ายเส้นใยที่ถักทอเชื่อมกันหลายทิศทาง",
		"explanation": "สายใยอาหาร (Food Web) คือการเชื่อมโยงกันของโซ่อาหารหลายสายในระบบนิเวศ",
	},
	{
		"id": "ec_10", "act": 1, "category": "Food Chain", "towerType": "solar",
		"prompt": "ข้อใดคือสิ่งไม่มีชีวิต (Abiotic factor) ในระบบนิเวศสระน้ำ?",
		"choices": ["ปลาตะเพียน", "แสงแดดและน้ำ", "ดอกบัว", "สาหร่ายหางกระรอก"], "correct": 1,
		"strategyHint": "คัดตัวเลือกที่ไม่หายใจ ไม่กินอาหาร และไม่สืบพันธุ์ออก",
		"explanation": "แสงแดด น้ำ อุณหภูมิ และแร่ธาตุ เป็นปัจจัยทางกายภาพ (สิ่งไม่มีชีวิต)",
	},
	{
		"id": "ec_11", "act": 1, "category": "Food Chain", "towerType": "producer",
		"prompt": "ถ้าหญ้า → หนู → งู → นกฮูก ผู้บริโภคลำดับที่ 2 คือสัตว์ใด?",
		"choices": ["หญ้า", "หนู", "งู", "นกฮูก"], "correct": 2,
		"strategyHint": "อย่าลืมว่าผู้ผลิตไม่ใช่ผู้บริโภค เริ่มนับลำดับที่ 1 จากสัตว์ที่กินพืช",
		"explanation": "หนูเป็นผู้บริโภคลำดับ 1 ส่วนงูที่กินหนูคือผู้บริโภคลำดับที่ 2",
	},
	{
		"id": "ec_12", "act": 1, "category": "Food Chain", "towerType": "decomposer",
		"prompt": "ไส้เดือนดินมีประโยชน์ต่อระบบนิเวศดินอย่างไร?",
		"choices": ["กัดกินรากไม้จนตาย", "ทำให้ดินแข็งเป็นหิน", "ไล่น้ำฝนออกจากดิน", "พรวนดินและเพิ่มปุ๋ย"], "correct": 3,
		"strategyHint": "คิดถึงการเคลื่อนที่ใต้ดินที่ช่วยเพิ่มช่องอากาศและมูลที่อุดมธาตุอาหาร",
		"explanation": "ไส้เดือนช่วยย่อยอินทรียวัตถุ ทำให้ดินร่วนซุย มีอากาศ และอุดมด้วยปุ๋ย",
	},
	{
		"id": "ec_13", "act": 1, "category": "Food Chain", "towerType": "wind",
		"prompt": "ข้อใดเป็นลำดับโซ่อาหารในแหล่งน้ำที่ถูกต้อง?",
		"choices": ["สาหร่าย → กุ้ง → ปลาใหญ่", "ปลาใหญ่ → กุ้ง → สาหร่าย", "กุ้ง → สาหร่าย → ปลาใหญ่", "ก้อนหิน → ปลาเล็ก → นก"], "correct": 0,
		"strategyHint": "โซ่อาหารที่สมบูรณ์ต้องเริ่มต้นด้วยผู้ผลิตและส่งพลังงานต่อไปยังผู้ล่า",
		"explanation": "สาหร่าย (ผู้ผลิต) → กุ้ง (ผู้บริโภคพืช) → ปลาใหญ่ (ผู้บริโภคสัตว์)",
	},
	{
		"id": "ec_14", "act": 1, "category": "Food Chain", "towerType": "solar",
		"prompt": "พลังงานจากสิ่งมีชีวิตหนึ่งไปยังอีกสิ่งหนึ่งในโซ่อาหารมีแนวโน้มอย่างไร?",
		"choices": ["เพิ่มขึ้นเป็นสองเท่า", "ลดลงเรื่อยๆ ตามลำดับขั้น", "เท่ากันทุกตัวเสมอ", "หายไปตั้งแต่ผู้ผลิต"], "correct": 1,
		"strategyHint": "สัตว์ใช้พลังงานส่วนใหญ่ไปกับการเคลื่อนไหวและให้ความอบอุ่นแก่ร่างกาย",
		"explanation": "พลังงานถูกถ่ายทอดต่อได้เพียงบางส่วน (ประมาณ 10%) จึงค่อยๆ ลดลงตามขั้น",
	},

	# ─── ACT 2: HABITAT ADAPTATIONS & BIODIVERSITY (14 items) ───
	{
		"id": "ad_01", "act": 2, "category": "Adaptation", "towerType": "producer",
		"prompt": "ต้นกระบองเพชรเปลี่ยนใบเป็นหนามเพื่อปรับตัวอย่างไรในทะเลทราย?",
		"choices": ["ดักจับนก", "รับลมแรงขึ้น", "ลดการสูญเสียน้ำ", "เร่งให้รากสั้นลง"], "correct": 2,
		"strategyHint": "ทะเลทรายมีฝนตกน้อยมาก พืชจึงต้องเก็บความชุ่มชื้นไว้ในลำต้น",
		"explanation": "ใบที่เล็กเป็นหนามช่วยลดพื้นที่คายน้ำ ทำให้กระบองเพชรอยู่รอดในที่แห้งแล้งได้",
	},
	{
		"id": "ad_02", "act": 2, "category": "Adaptation", "towerType": "wind",
		"prompt": "ปลาหายใจเอาออกซิเจนที่ละลายในน้ำเข้าสู่ร่างกายด้วยอวัยวะใด?",
		"choices": ["ปอด", "ผิวหนังแห้ง", "ครีบหลัง", "เหงือก"], "correct": 3,
		"strategyHint": "เป็นอวัยวะสีแดงคล้ายแผ่นซี่อยู่ด้านข้างส่วนหัวของปลา",
		"explanation": "ปลามีเหงือก (Gills) ซึ่งมีเส้นเลือดฝอยจำนวนมากสำหรับแลกเปลี่ยนแก๊สในน้ำ",
	},
	{
		"id": "ad_03", "act": 2, "category": "Adaptation", "towerType": "producer",
		"prompt": "ต้นโกงกางในป่าชายเลนมีรากค้ำจุนจำนวนมากเพื่อประโยชน์ใด?",
		"choices": ["ยึดดินเลนและต้านคลื่นลม", "เก็บผลไม้ใต้ดิน", "พรางตัวจากปลา", "สร้างแสงในตอนกลางคืน"], "correct": 0,
		"strategyHint": "คิดถึงพื้นดินที่นิ่มและมีคลื่นทะเลซัดเข้าออกตลอดเวลา",
		"explanation": "รากค้ำจุนช่วยให้ต้นโกงกางยืนต้นมั่นคงบนดินเลนที่เปียกชื้นและมีน้ำขึ้นน้ำลง",
	},
	{
		"id": "ad_04", "act": 2, "category": "Adaptation", "towerType": "solar",
		"prompt": "หมีขั้วโลกมีขนสีขาวหนาและชั้นไขมันหนาเพื่ออะไร?",
		"choices": ["ว่ายน้ำร้อนได้เร็ว", "พรางตัวกับหิมะและกันหนาว", "บินข้ามภูเขา", "ขุดทรายทะเลทราย"], "correct": 1,
		"strategyHint": "เชื่อมโยงสีของสิ่งแวดล้อมกับอุณหภูมิที่เย็นจัดบริเวณขั้วโลก",
		"explanation": "ขนสีขาวช่วยพรางตัวในหิมะ ส่วนไขมันและขนหนาช่วยรักษาความอบอุ่นให้ร่างกาย",
	},
	{
		"id": "ad_05", "act": 2, "category": "Adaptation", "towerType": "producer",
		"prompt": "ก้านใบของผักตบชวาที่พองออกและมีช่องอากาศมากช่วยเรื่องใด?",
		"choices": ["ทำให้จมลงก้นบ่อ", "ป้องกันแมลงทุกชนิด", "ช่วยให้ลอยน้ำได้ดี", "ดูดทรายขึ้นมา"], "correct": 2,
		"strategyHint": "นึกถึงห่วงยางที่มีอากาศอยู่ข้างในเมื่อนำไปวางบนผิวน้ำ",
		"explanation": "โพรงอากาศในก้านใบผักตบชวาช่วยให้พืชนำลำต้นลอยรับแสงแดดบนผิวน้ำได้",
	},
	{
		"id": "ad_06", "act": 2, "category": "Adaptation", "towerType": "wind",
		"prompt": "เป็ดและกบมี 'พังผืด' ระหว่างนิ้วเท้าเพื่อปรับตัวด้านใด?",
		"choices": ["ปีนต้นไม้สูง", "ขุดโพรงหิน", "จับแมลงกลางอากาศ", "ช่วยพายและว่ายน้ำได้ดี"], "correct": 3,
		"strategyHint": "เปรียบเทียบรูปร่างของเท้าที่มีแผ่นหนังเชื่อมกันกับใบพายเรือ",
		"explanation": "พังผืดระหว่างนิ้วเท้าเพิ่มพื้นที่ดันน้ำ ทำให้ว่ายน้ำได้คล่องตัวและเร็วขึ้น",
	},
	{
		"id": "ad_07", "act": 2, "category": "Adaptation", "towerType": "decomposer",
		"prompt": "ตั๊กแตนใบไม้มีลำตัวคล้ายใบไม้เพื่อวัตถุประสงค์ใด?",
		"choices": ["พรางตัวหลบศัตรู", "ว่ายน้ำใต้ดิน", "เพิ่มน้ำหนักตัว", "ส่งเสียงดังที่สุด"], "correct": 0,
		"strategyHint": "หากรูปร่างและสีกลมกลืนกับสิ่งแวดล้อม ผู้ล่าจะมองเห็นได้ยากขึ้น",
		"explanation": "การพรางตัว (Camouflage) ช่วยลดโอกาสที่จะถูกผู้ล่าจับกินเป็นอาหาร",
	},
	{
		"id": "ad_08", "act": 2, "category": "Adaptation", "towerType": "producer",
		"prompt": "ความสัมพันธ์ระหว่าง 'ผึ้งกับดอกไม้' เป็นแบบใด?",
		"choices": ["ผึ้งได้ประโยชน์ ดอกไม้เสียประโยชน์", "พึ่งพาอาศัยได้ประโยชน์ทั้งคู่", "ไม่มีฝ่ายใดได้ประโยชน์", "ดอกไม้กินผึ้งเสมอ"], "correct": 1,
		"strategyHint": "ผึ้งได้น้ำหวาน ส่วนดอกไม้ได้รับการช่วยผสมเกสรหรือไม่?",
		"explanation": "ผึ้งได้น้ำหวานเป็นอาหาร และช่วยถ่ายละอองเรณูให้ดอกไม้ จึงได้ประโยชน์ร่วมกัน",
	},
	{
		"id": "ad_09", "act": 2, "category": "Adaptation", "towerType": "wind",
		"prompt": "อูฐเก็บสะสมไขมันไว้ในโหนกบนหลังเพื่อช่วยให้อยู่รอดในสถานการณ์ใด?",
		"choices": ["ใต้น้ำลึก", "บนยอดเขาน้ำแข็ง", "เมื่อขาดอาหารและน้ำในทะเลทราย", "กลางพายุหิมะ"], "correct": 2,
		"strategyHint": "ทะเลทรายมีช่วงเวลาที่หายากทั้งพืชอาหารและแหล่งน้ำ",
		"explanation": "ไขมันในโหนกอูฐสามารถสลายเป็นพลังงานเมื่อต้องเดินทางไกลในเขตแห้งแล้ง",
	},
	{
		"id": "ad_10", "act": 2, "category": "Adaptation", "towerType": "producer",
		"prompt": "ข้อใดคือความสำคัญของ 'ป่าชายเลน' ต่อสัตว์ทะเลวัยอ่อน?",
		"choices": ["ทำให้น้ำทะเลแห้ง", "เพิ่มมลพิษพลาสติก", "ไล่ปลาทุกชนิดออกไป", "เป็นแหล่งอนุบาลสัตว์น้ำวัยอ่อน"], "correct": 3,
		"strategyHint": "รากไม้ที่ซับซ้อนช่วยบังคลื่นและเป็นที่หลบภัยสำหรับลูกปลาและลูกปู",
		"explanation": "ป่าชายเลนเป็นแหล่งพักพิง อาหาร และอนุบาลสัตว์น้ำวัยอ่อนที่สำคัญมาก",
	},
	{
		"id": "ad_11", "act": 2, "category": "Adaptation", "towerType": "decomposer",
		"prompt": "นกฮูกมีตาขนาดใหญ่และมองเห็นได้ดีในที่มืดเพื่อปรับตัวเข้ากับอะไร?",
		"choices": ["การออกหากินเวลากลางคืน", "การว่ายน้ำในคลอง", "การขุดดินหาแร่", "การนอนกลางแดดจัด"], "correct": 0,
		"strategyHint": "สัตว์บางชนิดพักผ่อนตอนกลางวันและออกล่าเหยื่อหลังพระอาทิตย์ตก",
		"explanation": "นกฮูกเป็นสัตว์หากินกลางคืน ดวงตาใหญ่ช่วยรับแสงน้อยได้ดีในความมืด",
	},
	{
		"id": "ad_12", "act": 2, "category": "Adaptation", "towerType": "solar",
		"prompt": "สัตว์ข้อใดจัดอยู่ในความสัมพันธ์แบบ 'ปรสิต' (ฝ่ายหนึ่งได้ อีกฝ่ายเสีย)?",
		"choices": ["ผึ้งกับดอกไม้", "เห็บกับสุนัข", "ปลาการ์ตูนกับดอกไม้ทะเล", "นกเอี้ยงกับควาย"], "correct": 1,
		"strategyHint": "เลือกคู่ที่มีตัวเล็กเกาะดูดเลือดและทำให้เจ้าบ้านอ่อนแอลง",
		"explanation": "เห็บดูดเลือดสุนัขเป็นอาหาร ทำให้สุนัขเสียประโยชน์และอาจติดเชื้อได้",
	},
	{
		"id": "ad_13", "act": 2, "category": "Adaptation", "towerType": "producer",
		"prompt": "ความหลากหลายทางชีวภาพ (Biodiversity) ที่สูงส่งผลดีต่อระบบนิเวศอย่างไร?",
		"choices": ["ทำให้ดินเสื่อมเร็ว", "ทำให้โซ่อาหารพังง่าย", "ช่วยให้ระบบนิเวศสมดุลและฟื้นตัวได้ดี", "ทำให้ไม่มีผู้ผลิต"], "correct": 2,
		"strategyHint": "เมื่อมีสิ่งมีชีวิตหลายชนิดคอยพึ่งพากัน หากชนิดหนึ่งลดลง ระบบจะทนทานกว่าหรือไม่",
		"explanation": "ความหลากหลายสูงช่วยให้สายใยอาหารมั่นคงและปรับตัวต่อการเปลี่ยนแปลงได้ดีกว่า",
	},
	{
		"id": "ad_14", "act": 2, "category": "Adaptation", "towerType": "wind",
		"prompt": "การที่พืชดอกมีสีสดใสและกลิ่นหอมเป็นการปรับตัวเพื่ออะไร?",
		"choices": ["ขับไล่แสงแดด", "ทำให้ใบเหี่ยวเร็ว", "สร้างพายุฝน", "ดึงดูดแมลงให้มาช่วยผสมเกสร"], "correct": 3,
		"strategyHint": "สีและกลิ่นของกลีบดอกช่วยให้แมลงสังเกตเห็นและบินเข้ามาหา",
		"explanation": "สีสวยและกลิ่นหอมช่วยล่อผึ้ง ผีเสื้อ และแมลงอื่นมาช่วยถ่ายละอองเรณู",
	},

	# ─── ACT 3: RENEWABLE ENERGY VS POLLUTION (14 items) ───
	{
		"id": "re_01", "act": 3, "category": "Renewable Energy", "towerType": "solar",
		"prompt": "พลังงานใดต่อไปนี้เป็น 'พลังงานหมุนเวียนสะอาด' ที่ไม่ก่อควันพิษ?",
		"choices": ["พลังงานแสงอาทิตย์", "ถ่านหิน", "น้ำมันดิบ", "ขยะพลาสติกเผาไฟ"], "correct": 0,
		"strategyHint": "เลือกแหล่งพลังงานจากธรรมชาติที่ใช้แล้วไม่หมดไปและไม่ปล่อยควันดำ",
		"explanation": "พลังงานแสงอาทิตย์เป็นพลังงานสะอาด หมุนเวียนได้ และช่วยลดก๊าซเรือนกระจก",
	},
	{
		"id": "re_02", "act": 3, "category": "Renewable Energy", "towerType": "wind",
		"prompt": "กังหันลมผลิตไฟฟ้าเปลี่ยนพลังงานใดให้เป็นพลังงานไฟฟ้า?",
		"choices": ["พลังงานเสียง", "พลังงานจลน์จากลม", "พลังงานจากควันไฟ", "พลังงานนิวเคลียร์"], "correct": 1,
		"strategyHint": "สังเกตการหมุนของใบพัดขนาดใหญ่เมื่ออากาศเคลื่อนที่ผ่าน",
		"explanation": "การเคลื่อนที่ของอากาศ (พลังงานลม/จลน์) หมุนใบพัดกังหันเพื่อปั่นไฟฟ้า",
	},
	{
		"id": "re_03", "act": 3, "category": "Pollution", "towerType": "decomposer",
		"prompt": "หลัก 3Rs ข้อใดหมายถึง 'การลดการใช้' เพื่อลดปริมาณขยะตั้งแต่ต้น?",
		"choices": ["Reuse", "Recycle", "Reduce", "Repair"], "correct": 2,
		"strategyHint": "นึกถึงการนำถุงผ้าไปซื้อของเพื่อลดจำนวนถุงพลาสติกใหม่",
		"explanation": "Reduce = ลดการใช้, Reuse = ใช้ซ้ำ, Recycle = นำกลับมาแปรรูปใช้ใหม่",
	},
	{
		"id": "re_04", "act": 3, "category": "Pollution", "towerType": "decomposer",
		"prompt": "การทิ้งน้ำมันและขยะพลาสติกลงแม่น้ำก่อให้เกิดผลเสียข้อใด?",
		"choices": ["น้ำสะอาดขึ้นทันที", "เพิ่มออกซิเจนให้ปลา", "ทำให้พืชน้ำโตแข็งแรง", "น้ำเน่าเสียและสัตว์น้ำตาย"], "correct": 3,
		"strategyHint": "คราบน้ำมันบนผิวน้ำจะปิดกั้นอากาศไม่ให้ละลายลงสู่ผิวน้ำ",
		"explanation": "มลพิษทางน้ำลดออกซิเจนในน้ำและทำลายที่อยู่อาศัยของสัตว์น้ำ",
	},
	{
		"id": "re_05", "act": 3, "category": "Renewable Energy", "towerType": "solar",
		"prompt": "แผงโซลาร์เซลล์ควรติดตั้งในบริเวณใดจึงจะผลิตไฟฟ้าได้ดีที่สุด?",
		"choices": ["บนหลังคาที่รับแสงแดดเต็มที่", "ในห้องใต้ดินมืดสนิท", "ใต้ต้นไม้ทึบตลอดวัน", "ในตู้เสื้อผ้า"], "correct": 0,
		"strategyHint": "แผงเซลล์แสงอาทิตย์ต้องสัมผัสกับแสงจากดวงอาทิตย์โดยตรง",
		"explanation": "ติดตั้งในที่โล่งรับแสงอาทิตย์โดยตรงจะให้ประสิทธิภาพการผลิตไฟสูงสุด",
	},
	{
		"id": "re_06", "act": 3, "category": "Pollution", "towerType": "producer",
		"prompt": "การปลูกต้นไม้ในเมืองช่วยลดปัญหาภาวะโลกร้อนได้อย่างไร?",
		"choices": ["ปล่อยควันดำเพิ่ม", "ดูดซับก๊าซคาร์บอนไดออกไซด์", "ทำให้เมืองร้อนขึ้น", "ลดปริมาณออกซิเจน"], "correct": 1,
		"strategyHint": "พืชใช้ก๊าซเรือนกระจกชนิดใดเป็นวัตถุดิบในการสังเคราะห์ด้วยแสง?",
		"explanation": "ต้นไม้ดูดซับ CO₂ และปล่อยออกซิเจน ช่วยลดก๊าซเรือนกระจกและเพิ่มร่มเงา",
	},
	{
		"id": "re_07", "act": 3, "category": "Pollution", "towerType": "wind",
		"prompt": "ฝุ่นละออง PM2.5 ที่เป็นอันตรายต่อปอดมักเพิ่มสูงขึ้นจากสาเหตุใด?",
		"choices": ["การปั่นจักรยานไปโรงเรียน", "การใช้พัดลมพลังงานลม", "การเผาในที่โล่งและควันท่อไอเสีย", "การตากผ้ากลางแดด"], "correct": 2,
		"strategyHint": "เลือกกิจกรรมที่เกิดการเผาไหม้ไม่สมบูรณ์และปล่อยควันจำนวนมาก",
		"explanation": "ควันจากเครื่องยนต์และการเผาเศษพืชเป็นแหล่งกำเนิดหลักของฝุ่นจิ๋ว PM2.5",
	},
	{
		"id": "re_08", "act": 3, "category": "Renewable Energy", "towerType": "producer",
		"prompt": "ข้อใดคือตัวอย่างของการ 'ใช้ซ้ำ' (Reuse) ที่ช่วยลดขยะพลาสติก?",
		"choices": ["เผาขวดน้ำหลังบ้าน", "ทิ้งกล่องลงคลอง", "ซื้อแก้วใหม่ทุกครั้ง", "นำขวดแก้วกลับมาล้างใส่น้ำดื่มอีกครั้ง"], "correct": 3,
		"strategyHint": "เลือกวิธีที่นำสิ่งของเดิมกลับมาใช้งานโดยไม่ต้องหลอมแปรรูปใหม่",
		"explanation": "การนำสิ่งของเดิมกลับมาใช้อีกครั้งคือ Reuse ช่วยประหยัดทรัพยากร",
	},
	{
		"id": "re_09", "act": 3, "category": "Pollution", "towerType": "decomposer",
		"prompt": "เศษอาหารและใบไม้แห้งควรแยกทิ้งลงถังขยะสีใดเพื่อนำไปทำปุ๋ย?",
		"choices": ["ถังสีเขียว (ขยะอินทรีย์)", "ถังสีแดง (ขยะอันตราย)", "ถังสีน้ำเงิน (ขยะทั่วไป)", "ถังสีเหลือง (รีไซเคิล)"], "correct": 0,
		"strategyHint": "นึกถึงสีของธรรมชาติและปุ๋ยหมักชีวภาพที่ย่อยสลายได้เอง",
		"explanation": "ถังสีเขียวสำหรับขยะอินทรีย์ที่ย่อยสลายได้ เช่น เศษอาหารและใบไม้",
	},
	{
		"id": "re_10", "act": 3, "category": "Renewable Energy", "towerType": "wind",
		"prompt": "เขื่อนพลังน้ำผลิตไฟฟ้าได้สะอาดโดยอาศัยอะไร?",
		"choices": ["การเผาถ่านหินใต้น้ำ", "แรงไหลของน้ำหมุนกังหัน", "ควันจากโรงงาน", "ก๊าซจากถุงพลาสติก"], "correct": 1,
		"strategyHint": "นึกถึงการเคลื่อนที่ของน้ำจากที่สูงลงสู่ที่ต่ำผ่านใบพัดเครื่องกำเนิดไฟ",
		"explanation": "พลังน้ำเปลี่ยนพลังงานศักย์และจลน์ของน้ำไหลให้เป็นไฟฟ้าสะอาด",
	},
	{
		"id": "re_11", "act": 3, "category": "Pollution", "towerType": "decomposer",
		"prompt": "'ชนิดพันธุ์ต่างถิ่นที่รุกราน' (Invasive Species) ส่งผลเสียต่อระบบนิเวศอย่างไร?",
		"choices": ["เพิ่มพันธุ์พื้นเมืองทันที", "ลดความต้องการอาหาร", "แย่งอาหารและที่อยู่จนสัตว์พื้นเมืองลดลง", "ทำให้น้ำสะอาดขึ้น"], "correct": 2,
		"strategyHint": "คิดถึงพืชหรือสัตว์ที่โตเร็วและไม่มีผู้ล่าตามธรรมชาติในพื้นที่ใหม่",
		"explanation": "ชนิดพันธุ์รุกรานแย่งทรัพยากร ทำให้ความหลากหลายของพันธุ์พื้นเมืองลดลง",
	},
	{
		"id": "re_12", "act": 3, "category": "Renewable Energy", "towerType": "solar",
		"prompt": "ข้อใดช่วยประหยัดพลังงานไฟฟ้าที่โรงเรียนได้จริง?",
		"choices": ["เปิดแอร์ทิ้งไว้ตอนเปิดหน้าต่าง", "เปิดไฟทุกดวงตอนกลางวันแดดจ้า", "เสียบปลั๊กอุปกรณ์ทิ้งไว้ทั้งคืน", "ปิดไฟและพัดลมทุกครั้งเมื่อออกจากห้อง"], "correct": 3,
		"strategyHint": "เลือกพฤติกรรมที่หยุดใช้กระแสไฟฟ้าเมื่อไม่มีความจำเป็น",
		"explanation": "การปิดสวิตช์ไฟและเครื่องใช้ไฟฟ้าเมื่อไม่ใช้งานช่วยลดพลังงานและค่าไฟทันที",
	},
	{
		"id": "re_13", "act": 3, "category": "Pollution", "towerType": "solar",
		"prompt": "ถ่านไฟฉายเก่าและหลอดไฟฟลูออเรสเซนต์ควรแยกทิ้งลงถังขยะสีใด?",
		"choices": ["ถังสีแดง (ขยะอันตราย)", "ถังสีเขียว (ขยะอินทรีย์)", "ถังสีเหลือง (รีไซเคิล)", "ทิ้งรวมกับเศษอาหาร"], "correct": 0,
		"strategyHint": "สิ่งเหล่านี้มีสารเคมีและโลหะหนักที่ต้องเตือนให้ระวังเป็นพิเศษ",
		"explanation": "ถังสีแดงใช้สำหรับขยะอันตรายที่มีสารพิษ เพื่อป้องกันการปนเปื้อนสู่ดินและน้ำ",
	},
	{
		"id": "re_14", "act": 3, "category": "Renewable Energy", "towerType": "decomposer",
		"prompt": "พลังงานชีวมวล (Biomass) สามารถผลิตได้จากวัตถุดิบธรรมชาติข้อใด?",
		"choices": ["ก้อนหินและทราย", "เศษวัสดุการเกษตร เช่น แกลบและชานอ้อย", "ก๊าซพิษจากรถยนต์", "ขวดพลาสติกใหม่"], "correct": 1,
		"strategyHint": "เลือกวัสดุเหลือทิ้งจากพืชหรือการเพาะปลูกที่นำกลับมาแปรเป็นพลังงานได้",
		"explanation": "ชีวมวลนำเศษพืชและวัสดุเหลือใช้ทางการเกษตรมาเปลี่ยนเป็นความร้อนหรือไฟฟ้า",
	},
]

var rng := RandomNumberGenerator.new()
var current_seed: int = 1337
var mode_name: String = "normal"

var score: int = 0
var eco_energy: int = 90
var correct_count: int = 0
var wrong_count: int = 0
var streak: int = 0
var lives: int = MAX_LIVES
var max_lives: int = MAX_LIVES

var current_wave: int = 1 # 1..TOTAL_WAVES
var current_act: int = 1 # 1..3
var round_active: bool = false
var won_all: bool = false
var game_over: bool = false
var _round_finished_emitted: bool = false

var _deck_act1: Array[Dictionary] = []
var _deck_act2: Array[Dictionary] = []
var _deck_act3: Array[Dictionary] = []
var _cursor_act1: int = 0
var _cursor_act2: int = 0
var _cursor_act3: int = 0
var mistake_queue: Array[Dictionary] = []
var _active_question: Dictionary = {}
var _active_is_review: bool = false

func _ready() -> void:
	start_new_round(1337, "normal")

static func sanitize_seed(raw_seed: int) -> int:
	var masked: int = raw_seed & 0x7FFFFFFF
	return masked if masked > 0 else 1337

func is_competitive() -> bool:
	return mode_name == "online"

func get_act_for_wave(wave_num: int) -> int:
	if wave_num <= 2:
		return 1
	if wave_num <= 4:
		return 2
	return 3

func get_stage_name() -> String:
	var act: int = current_act
	if act == 1:
		return "Act 1 · Forest Trail (Wave %d/%d)" % [current_wave, TOTAL_WAVES]
	if act == 2:
		return "Act 2 · River Basin (Wave %d/%d)" % [current_wave, TOTAL_WAVES]
	return "Act 3 · Solar City & Smog Boss (Wave %d/%d)" % [current_wave, TOTAL_WAVES]

func start_new_round(seed_val: int = 1337, mode_opt: String = "normal") -> void:
	current_seed = sanitize_seed(seed_val)
	mode_name = mode_opt if not mode_opt.is_empty() else "normal"
	rng = RandomNumberGenerator.new()
	rng.seed = current_seed

	score = 0
	eco_energy = 90
	correct_count = 0
	wrong_count = 0
	streak = 0
	lives = MAX_LIVES
	max_lives = MAX_LIVES
	current_wave = 1
	current_act = 1
	round_active = true
	won_all = false
	game_over = false
	_round_finished_emitted = false
	mistake_queue.clear()
	_active_question = {}
	_active_is_review = false

	_deck_act1 = _build_shuffled_act_deck(1)
	_deck_act2 = _build_shuffled_act_deck(2)
	_deck_act3 = _build_shuffled_act_deck(3)
	_cursor_act1 = 0
	_cursor_act2 = 0
	_cursor_act3 = 0

	draw_next_question()
	state_changed.emit()

func _build_shuffled_act_deck(act_num: int) -> Array[Dictionary]:
	var pool: Array[Dictionary] = []
	for item: Dictionary in CURRICULUM_BANK:
		if int(item["act"]) == act_num:
			pool.append(_clone_with_shuffled_choices(item))
	for i: int in range(pool.size() - 1, 0, -1):
		var j: int = rng.randi_range(0, i)
		var tmp: Dictionary = pool[i]
		pool[i] = pool[j]
		pool[j] = tmp
	return pool

func _clone_with_shuffled_choices(item: Dictionary) -> Dictionary:
	var cloned: Dictionary = item.duplicate(true)
	var orig_choices: Array = item["choices"]
	var correct_idx: int = int(item["correct"])
	var correct_text: String = str(orig_choices[correct_idx])
	var shuffled: Array[String] = []
	for c: Variant in orig_choices:
		shuffled.append(str(c))
	for i: int in range(shuffled.size() - 1, 0, -1):
		var j: int = rng.randi_range(0, i)
		var tmp: String = shuffled[i]
		shuffled[i] = shuffled[j]
		shuffled[j] = tmp
	cloned["choices"] = shuffled
	cloned["correct"] = shuffled.find(correct_text)
	return cloned

func draw_next_question() -> Dictionary:
	current_act = get_act_for_wave(current_wave)
	# Strictly disable mistake re-queue in competitive 'online' mode!
	if not is_competitive() and not mistake_queue.is_empty():
		var retry_item: Dictionary = mistake_queue.pop_front() as Dictionary
		_active_question = _clone_with_shuffled_choices(retry_item)
		_active_is_review = true
		return _active_question

	_active_is_review = false
	if current_act == 1:
		if _cursor_act1 >= _deck_act1.size():
			_cursor_act1 = 0
		_active_question = _deck_act1[_cursor_act1]
		_cursor_act1 += 1
	elif current_act == 2:
		if _cursor_act2 >= _deck_act2.size():
			_cursor_act2 = 0
		_active_question = _deck_act2[_cursor_act2]
		_cursor_act2 += 1
	else:
		if _cursor_act3 >= _deck_act3.size():
			_cursor_act3 = 0
		_active_question = _deck_act3[_cursor_act3]
		_cursor_act3 += 1
	return _active_question

func get_current_question() -> Dictionary:
	return _active_question

func is_current_review() -> bool:
	return _active_is_review

func get_tower_cost(tower_type: String, current_level: int = 0) -> int:
	var base: int = int(TOWER_COSTS.get(tower_type, 45))
	return base if current_level <= 0 else base + current_level * 10

func spend_eco_energy(amount: int) -> bool:
	var clean_amt: int = maxi(0, amount)
	if eco_energy < clean_amt:
		return false
	eco_energy -= clean_amt
	state_changed.emit()
	return true

func submit_answer(choice_idx: int) -> Dictionary:
	if _active_question.is_empty() or game_over:
		return {"ok": false, "correct": false}

	var expected: int = int(_active_question["correct"])
	var choices: Array = _active_question["choices"]
	var correct_label: String = str(choices[expected])
	var is_correct: bool = (choice_idx == expected)
	var tower_type: String = str(_active_question.get("towerType", "producer"))
	var expl: String = str(_active_question.get("explanation", ""))
	var hint_text: String = str(_active_question.get("strategyHint", ""))
	var points: int = 0
	var energy_gain: int = 0

	if is_correct:
		correct_count += 1
		streak += 1
		points = 100 + mini(streak - 1, 5) * 20
		var min_build_cost: int = get_tower_cost(tower_type, 0)
		energy_gain = maxi(min_build_cost, 45 + mini(streak - 1, 4) * 10)
		score += points
		eco_energy += energy_gain
	else:
		wrong_count += 1
		streak = 0
		energy_gain = 10 # small emergency trickle so player never hard-locks
		eco_energy += energy_gain
		if not is_competitive():
			mistake_queue.append(_active_question.duplicate(true))

	state_changed.emit()
	return {
		"ok": true,
		"correct": is_correct,
		"points": points,
		"energyGain": energy_gain,
		"towerType": tower_type,
		"correctAnswer": correct_label,
		"strategyHint": hint_text,
		"explanation": expl,
		"score": score,
		"ecoEnergy": eco_energy,
		"wasReview": _active_is_review,
	}

func _emit_round_finished(p_won: bool) -> void:
	if _round_finished_emitted:
		return
	_round_finished_emitted = true
	round_finished.emit(p_won)

func damage_eco_base(amount: int = 1) -> bool:
	if game_over:
		return true
	lives = maxi(0, lives - maxi(1, amount))
	if lives <= 0:
		game_over = true
		round_active = false
		won_all = false
	state_changed.emit()
	if game_over:
		_emit_round_finished(false)
	return game_over

func advance_wave() -> bool:
	if game_over:
		return true
	if current_wave >= TOTAL_WAVES:
		won_all = true
		game_over = true
		round_active = false
		score += 250 + lives * 30
		state_changed.emit()
		_emit_round_finished(true)
		return true
	current_wave += 1
	current_act = get_act_for_wave(current_wave)
	eco_energy += 30
	state_changed.emit()
	return false

static func validate_curriculum_bank() -> Dictionary:
	var errors: Array[String] = []
	var seen_ids: Dictionary = {}
	var act_counts: Dictionary = {1: 0, 2: 0, 3: 0}
	for item: Dictionary in CURRICULUM_BANK:
		var item_id: String = str(item.get("id", ""))
		if item_id.is_empty() or seen_ids.has(item_id):
			errors.append("Duplicate or empty id: %s" % item_id)
		seen_ids[item_id] = true

		var act_num: int = int(item.get("act", 0))
		if not act_counts.has(act_num):
			errors.append("Invalid act for %s: %d" % [item_id, act_num])
		else:
			act_counts[act_num] = int(act_counts[act_num]) + 1

		var choices: Array = item.get("choices", [])
		if choices.size() != 4:
			errors.append("Item %s does not have 4 choices" % item_id)
		var unique_c: Dictionary = {}
		for c: Variant in choices:
			var key: String = str(c).strip_edges().to_lower()
			if key.is_empty() or unique_c.has(key):
				errors.append("Item %s has duplicate/empty distractor: %s" % [item_id, str(c)])
			unique_c[key] = true

		var corr: int = int(item.get("correct", -1))
		if corr < 0 or corr >= choices.size():
			errors.append("Item %s correct index out of range" % item_id)
		if not VALID_TOWER_TYPES.has(str(item.get("towerType", ""))):
			errors.append("Item %s invalid towerType" % item_id)
		if str(item.get("strategyHint", "")).strip_edges().is_empty():
			errors.append("Item %s missing strategyHint" % item_id)
		if str(item.get("explanation", "")).strip_edges().is_empty():
			errors.append("Item %s missing explanation" % item_id)
		if str(item.get("category", "")).strip_edges().is_empty():
			errors.append("Item %s missing category" % item_id)

	if CURRICULUM_BANK.size() < 36:
		errors.append("Bank size %d < 36" % CURRICULUM_BANK.size())
	for a: int in [1, 2, 3]:
		if int(act_counts[a]) < 10:
			errors.append("Act %d has too few items: %d" % [a, int(act_counts[a])])

	return {"valid": errors.is_empty(), "count": CURRICULUM_BANK.size(), "act_counts": act_counts, "errors": errors}
