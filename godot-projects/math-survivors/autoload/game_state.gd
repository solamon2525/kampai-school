extends Node
## Core State, Progression, Roguelite Relics, Operator Synergies, Curriculum Filters,
## PvP-Safe Meta-Talents, and Telemetry Store for Math Survivors v5.0.

signal hud_updated
signal toast_requested(message: String, tone: String, speak_word: String)
signal question_updated(q_data: Dictionary)
signal skill_drop_requested(player_idx: int, options: Array, source_kind: String)
signal round_ended(won: bool, cause: String)

const RUN_DURATION_SOLO: float = 180.0
const RUN_DURATION_RIVAL: float = 120.0
const RUN_DURATION_BOSS_RUSH: float = 240.0
const WRONG_PENALTY_MAX_TIER: int = 5
const XP_START_1P: int = 110
const XP_START_2P: int = 140
const XP_GROWTH_MULT: float = 1.42
const XP_GROWTH_FLAT: float = 45.0
const ARENA_TILES: int = 80
const TILE_PX: float = 24.0
const ARENA_PX: float = ARENA_TILES * TILE_PX

const MAPS: Dictionary = {
	"arcane_temple": {"id": "arcane_temple", "name": "วิหารรูนโบราณ", "row": 0, "bgm": "arena", "score_mult": 1.0, "pillar": "pillar"},
	"crystal_forest": {"id": "crystal_forest", "name": "ป่าคริสตัลคณิต", "row": 1, "bgm": "forest", "score_mult": 1.1, "pillar": "crystal_pillar"},
	"lava_citadel": {"id": "lava_citadel", "name": "ปราสาทลาวาสมการ", "row": 2, "bgm": "lava", "score_mult": 1.25, "pillar": "lava_pillar"},
	"clockwork_glacier": {"id": "clockwork_glacier", "name": "ป้อมนาฬิกาน้ำแข็ง", "row": 3, "bgm": "glacier", "score_mult": 1.35, "pillar": "ice_pillar"},
}

# 7 Balanced Classes — Every class totals EXACTLY 25 stat points AND owns a unique signature action + exclusive Mastery tree
const HEROES: Dictionary = {
	"mage": {"id": "mage", "name": "จอมเวทดาวฤกษ์", "icon": "✨", "starter": true, "sig_action": "arcane_bolt", "sig_stat": "mag", "sig_name": "บอลเวทประกายดาว", "weapon": "wand", "vit": 4, "spd": 5, "atk": 3, "mag": 8, "agi": 5, "trait": "ร่ายบอลเวทติดตาม · Arcane Mastery: ดาวแตกกระจาย + ดาวตกเสริม"},
	"knight": {"id": "knight", "name": "อัศวินโล่พาย", "icon": "🛡️", "starter": true, "sig_action": "sword_slash", "sig_stat": "atk", "sig_name": "ฟันดาบคลื่นแสง", "weapon": "orbs", "vit": 8, "spd": 4, "atk": 7, "mag": 2, "agi": 4, "trait": "ฟันดาบโค้งผลักศัตรู + โล่บล็อก · Vanguard Mastery: ดาบกว้าง 180° & ปัดกระสุนบอส"},
	"ranger": {"id": "ranger", "name": "พรานความเร็ว", "icon": "🏹", "starter": true, "sig_action": "bow_volley", "sig_stat": "atk", "sig_name": "ยิงธนูพายุ", "weapon": "boomerang", "vit": 3, "spd": 8, "atk": 6, "mag": 1, "agi": 7, "trait": "ยิงลูกธนูเร็วเจาะทะลุ + Dash ไว 2 วิ · Marksman Mastery: ธนูแฝด & คริติคอล ×1.8"},
	"inventor": {"id": "inventor", "name": "นักประดิษฐ์สายฟ้า", "icon": "⚡", "starter": false, "sig_action": "arc_cannon", "sig_stat": "mag", "sig_name": "ปืนอาร์คสายฟ้า", "weapon": "lightning", "vit": 3, "spd": 6, "atk": 3, "mag": 7, "agi": 6, "trait": "ยิงอาร์คสายฟ้า + เสาเทสลา · Tinker Mastery: เสาเทสลาคู่ & คลื่นช็อตวงกว้าง"},
	"alchemist": {"id": "alchemist", "name": "หมอยาพฤกษา", "icon": "💚", "starter": false, "sig_action": "potion_flask", "sig_stat": "mag", "sig_name": "ปาขวดยาพฤกษา", "weapon": "nova", "vit": 6, "spd": 5, "atk": 2, "mag": 7, "agi": 5, "trait": "ปาขวดยาสร้างบ่อพิษ/ฮีลเพื่อน · Botany Mastery: ปา 3 ขวด + บ่อยากว้างฮีลทีม"},
	"berserker": {"id": "berserker", "name": "นักรบคลั่งสมการ", "icon": "⚔️", "starter": false, "sig_action": "greatsword_cleave", "sig_stat": "atk", "sig_name": "กวาดดาบใหญ่คลั่ง", "weapon": "orbs", "vit": 6, "spd": 5, "atk": 9, "mag": 1, "agi": 4, "trait": "ฟันดาบยักษ์ 210° ยิ่งเลือดต่ำยิ่งแรง · Berserk Mastery: หมุนฟัน 360° & คลื่นเพลิง"},
	"chronomancer": {"id": "chronomancer", "name": "ปราชญ์กาลเวลา", "icon": "🌌", "starter": false, "sig_action": "chrono_pulse", "sig_stat": "mag", "sig_name": "คลื่นวงแหวนเวลา", "weapon": "wand", "vit": 4, "spd": 5, "atk": 2, "mag": 8, "agi": 6, "trait": "ปล่อยวงแหวนหน่วงเวลาศัตรู · Chrono Mastery: ระเบิด 2 ชั้น & แช่แข็ง -65%"},
}

const CLASS_MASTERIES: Dictionary = {
	"mage": {
		"title": "Arcane Mastery", "icon": "🌟",
		"nodes": [
			{"id": "split_star", "icon": "✨", "name": "ดาวแตกกระจาย", "max": 2, "desc": "บอลเวทแตกสะเก็ดดาวเสริม 2–3 นัดเมื่อชนศัตรู"},
			{"id": "homing_surge", "icon": "🔮", "name": "ร่ายเวทติดตาม", "max": 2, "desc": "ยิงบอลเวทเพิ่ม +1 นัดและเลี้ยวติดตามเป้าหมายแรงขึ้น"},
			{"id": "arcane_nova", "icon": "🌠", "name": "ฝนดาวตกสมการ", "max": 2, "desc": "Super Math กว้าง +30% + ยิงดาวตกทะลุเพิ่ม 4 นัด"},
		]
	},
	"knight": {
		"title": "Vanguard Mastery", "icon": "⚔️",
		"nodes": [
			{"id": "wide_arc", "icon": "🗡️", "name": "ดาบคลื่นแสงกว้าง", "max": 2, "desc": "ขยายวงฟันดาบเป็น 180° + ระยะฟันไกลและแรงขึ้น +30%"},
			{"id": "parry_slash", "icon": "🛡️", "name": "ฟันปัดกระสุนบอส", "max": 2, "desc": "คลื่นดาบทำลายกระสุนศัตรูได้ + ผลักศัตรูกระเด็นแรงขึ้น"},
			{"id": "fortress_cd", "icon": "💎", "name": "เกราะพายอมตะ", "max": 2, "desc": "เกราะ Fortress Guard รีไวขึ้นเหลือ 4 วิ + ฮีล +5 เมื่อบล็อก"},
		]
	},
	"ranger": {
		"title": "Marksman Mastery", "icon": "🏹",
		"nodes": [
			{"id": "multi_arrow", "icon": "🏹", "name": "ศรพายุแฝด", "max": 2, "desc": "ยิงธนูเพิ่มเป็น 3–5 ดอกต่อชุดพร้อมเจาะทะลุ"},
			{"id": "crit_eye", "icon": "🎯", "name": "สายตาเหยี่ยวคริติคอล", "max": 2, "desc": "โอกาสติดคริติคอล +25% (ดาเมจ ×1.8) พร้อมเอฟเฟกต์สีทอง"},
			{"id": "dash_volley", "icon": "💨", "name": "พุ่งยิงสายลม", "max": 2, "desc": "ทุกครั้งที่ Dash ยิงลูกธนูรอบตัว 6 ดอกทันที"},
		]
	},
	"inventor": {
		"title": "Tinker Mastery", "icon": "⚡",
		"nodes": [
			{"id": "dual_coil", "icon": "🔋", "name": "เสาเทสลาคู่", "max": 2, "desc": "วางเสาเทสลาช่วยยิงได้พร้อมกัน 2 ป้อม และอยู่นาน 7 วิ"},
			{"id": "arc_chain", "icon": "⚡", "name": "สายฟ้าชิ่งทวีคูณ", "max": 2, "desc": "ปืนอาร์คชิ่งเพิ่ม +3 เป้าหมายและแรงขึ้น +25%"},
			{"id": "coil_nova", "icon": "🌩️", "name": "คลื่นช็อตโอเวอร์โหลด", "max": 2, "desc": "เสาเทสลาปล่อยคลื่นไฟฟ้าช็อตศัตรูรอบฐานทุกครั้งที่ยิง"},
		]
	},
	"alchemist": {
		"title": "Botany Mastery", "icon": "🧪",
		"nodes": [
			{"id": "multi_flask", "icon": "🧪", "name": "ปาขวดยาต่อเนื่อง", "max": 2, "desc": "โยนขวดยาเพิ่มเป็น 2–3 ขวดพร้อมกันกระจายทั่วฝูง"},
			{"id": "wide_pool", "icon": "🌿", "name": "บ่อยาพฤกษาใหญ่", "max": 2, "desc": "บ่อกรดพิษกว้าง +40% และอยู่นานขึ้น 4.5 วิ"},
			{"id": "heal_pool", "icon": "💚", "name": "น้ำอมฤตฟื้นฟูทีม", "max": 2, "desc": "บ่อยาฟื้นฟูเลือดให้ตัวเองและเพื่อนเมื่อเดินผ่าน"},
		]
	},
	"berserker": {
		"title": "Berserk Mastery", "icon": "🔥",
		"nodes": [
			{"id": "whirlwind", "icon": "🌀", "name": "กวาดดาบยักษ์ 360°", "max": 2, "desc": "ขยายมุมฟันดาบใหญ่เป็น 360° กวาดรอบตัวทุกทิศทาง"},
			{"id": "blood_thirst", "icon": "🩸", "name": "กระหายเลือดสมการ", "max": 2, "desc": "ดูดเลือด +3 HP ทุก 8 ตัวที่สังหาร + แรงขึ้น +20%"},
			{"id": "flame_wave", "icon": "🔥", "name": "คลื่นเพลิงพิโรธ", "max": 2, "desc": "ทุกการฟันดาบใหญ่ปล่อยคลื่นไฟพุ่งทะลุออกไปข้างหน้า"},
		]
	},
	"chronomancer": {
		"title": "Chrono Mastery", "icon": "⏳",
		"nodes": [
			{"id": "double_echo", "icon": "🌌", "name": "คลื่นเวลาระเบิดซ้ำ", "max": 2, "desc": "วงแหวนเวลาระเบิดดาเมจซ้ำจังหวะสองหลังผ่านไป 0.45 วิ"},
			{"id": "deep_freeze", "icon": "❄️", "name": "แช่แข็งห้วงเวลา", "max": 2, "desc": "คลื่นเวลาและ Dash หน่วงศัตรูช้าลงเป็น -65% นาน 3.5 วิ"},
			{"id": "chrono_haste", "icon": "⏱️", "name": "เร่งจังหวะนิรันดร์", "max": 2, "desc": "ลดคูลดาวน์ท่าทั้งทีม -12% และยืด Fever +4 วิ"},
		]
	},
}

const ACTS: Array = [
	{"id": 1, "name": "องก์ 1 · ป.4 บวกลบคูณหาร", "start": 0.0, "spawn_rate": 0.72, "hp_mult": 1.0, "spd_mult": 1.0, "boss_at": 52.0, "boss_id": "boss_slime_king", "boss_name": "👑 ราชาสไลม์บวกลบ"},
	{"id": 2, "name": "องก์ 2 · ป.5 คูณหารระคน", "start": 60.0, "spawn_rate": 0.56, "hp_mult": 1.55, "spd_mult": 1.15, "boss_at": 112.0, "boss_id": "boss_divisor_warlord", "boss_name": "🛡️ แม่ทัพอัศวินคูณหาร"},
	{"id": 3, "name": "องก์ 3 · ป.6 สมการมังกร", "start": 120.0, "spawn_rate": 0.42, "hp_mult": 2.25, "spd_mult": 1.28, "boss_at": 168.0, "boss_id": "boss_equation_dragon", "boss_name": "🐉 จักรพรรดิมังกรสมการ"},
]

const WEAPONS: Dictionary = {
	"wand": {"name": "คทาประกายดาวเสริม", "icon": "✨", "stat": "mag", "max": 5, "pair": "haste", "evo_name": "ฝนดาวตกจักรวาล", "evo_icon": "🌟", "evo_desc": "วิวัฒนาการ! ยิงดาวตก 5 นัดรัวเจาะทะลุ", "desc": ["ยิงลำแสงดาวเสริมอัตโนมัติ", "ยิงเพิ่ม 2 นัดต่อชุด", "ความเสียหาย +35% ยิงไวขึ้น", "ยิงกระจาย 3 นัด เจาะทะลุ", "ดาวตก 4 นัด (พร้อมวิวัฒนาการคู่ ⏱️)"]},
	"orbs": {"name": "วงแหวนพาย (π)", "icon": "🛡️", "stat": "atk", "max": 5, "pair": "vitality", "evo_name": "โล่สุริยะอมตะ", "evo_icon": "☀️", "evo_desc": "วิวัฒนาการ! วงแหวนสุริยะ 6 ดวง + ดูดเลือด", "desc": ["ลูกแก้วโล่ 2 ดวงหมุนป้องกันรอบตัว", "เพิ่มเป็น 3 ดวง หมุนไวขึ้น", "ขยายรัศมี + ความเสียหาย +30%", "เพิ่มเป็น 4 ดวง กวาดรอบทิศ", "วงแหวน 5 ดวง (พร้อมวิวัฒนาการคู่ ❤️)"]},
	"lightning": {"name": "สายฟ้าเสริมสมการ", "icon": "⚡", "stat": "mag", "max": 5, "pair": "magnet", "evo_name": "พายุแม่เหล็กไฟฟ้า", "evo_icon": "🌩️", "evo_desc": "วิวัฒนาการ! สายฟ้าชิ่ง 8 ตัว + ดูดเพชร", "desc": ["ฟาดสายฟ้าเสริมชิ่งศัตรู 2 ตัว", "ชิ่ง 3 ตัว + คูลดาวน์ไวขึ้น", "พลังโจมตี +40% ระยะกว้างขึ้น", "ชิ่ง 4 ตัว พร้อมประกายไฟ", "สายฟ้าชิ่ง 6 ตัว (พร้อมวิวัฒนาการคู่ 🧲)"]},
	"boomerang": {"name": "จักรเศษส่วน", "icon": "🌀", "stat": "atk", "max": 5, "pair": "boots", "evo_name": "กงจักรเวลา", "evo_icon": "💫", "evo_desc": "วิวัฒนาการ! จักรยักษ์ 6 ทิศลดความเร็วศัตรู 40%", "desc": ["ขว้างจักรเวทพุ่งทะลุแล้วย้อนกลับ", "เพิ่มขนาด + ขว้าง 2 ทิศทาง", "ความเร็วหมุนและพลังทำลาย +35%", "ขว้าง 3 แฉก กวาดหน้า-หลัง", "จักรสุริยะ 4 ทิศ (พร้อมวิวัฒนาการคู่ 👟)"]},
	"nova": {"name": "คลื่นระเบิดคูณสิบ", "icon": "💥", "stat": "mag", "max": 5, "pair": "haste", "evo_name": "คลื่นซูเปอร์โนวา", "evo_icon": "☄️", "evo_desc": "วิวัฒนาการ! ระเบิดวงเวท 2 จังหวะทั้งจอ", "desc": ["คลื่นวงเวทรอบตัวผลักศัตรู", "รัศมีระเบิดกว้างขึ้น +25%", "คูลดาวน์สั้นลง 20% ผลักแรงขึ้น", "ความเสียหาย +45% รัศมีกว้างมาก", "คลื่นคูณร้อย (พร้อมวิวัฒนาการคู่ ⏱️)"]},
	"fraction_beam": {"name": "เลเซอร์เศษส่วน", "icon": "🔦", "stat": "mag", "max": 5, "pair": "haste", "evo_name": "ลำแสงอนันต์", "evo_icon": "🌈", "evo_desc": "วิวัฒนาการ! ยิงลำแสงคู่เจาะทะลุทั้งแถว + ทะลุโล่ 100%", "desc": ["ยิงลำแสงเจาะทะลุแนวตรงใส่มอนสเตอร์", "ลำแสงกว้างและแรงขึ้น +30%", "เจาะทะลุโล่อัศวิน + ลดคูลดาวน์", "ยิงลำแสงคู่แนวหน้า-หลัง", "ลำแสงเข้มข้นสูง (พร้อมวิวัฒนาการคู่ ⏱️)"]},
	"matrix_mine": {"name": "กับดักเมทริกซ์", "icon": "💣", "stat": "atk", "max": 5, "pair": "vitality", "evo_name": "สนามทุ่นระเบิดสมการ", "evo_icon": "🌋", "evo_desc": "วิวัฒนาการ! วางระเบิดคลัสเตอร์ 3 ลูก + เผาไหม้ศัตรู", "desc": ["วางกับดักสมการตามทางเดิน ระเบิดเมื่อศัตรูเหยียบ", "วางทีละ 2 ลูก + รัศมีกว้างขึ้น", "แรงขึ้น +40% และทำให้ศัตรูติดมึนสั้นๆ", "วางได้พร้อมกันสูงสุด 5 ลูก", "ระเบิดแรงสูง (พร้อมวิวัฒนาการคู่ ❤️)"]},
	"prism_turret": {"name": "ปริซึมสะท้อนแสง", "icon": "🔺", "stat": "mag", "max": 5, "pair": "magnet", "evo_name": "ดาวเทียมเรขาคณิต", "evo_icon": "🛰️", "evo_desc": "วิวัฒนาการ! โดรนปริซึมคู่ยิงลำแสงชิ่ง 3 เป้าหมาย", "desc": ["เรียกปริซึมลอยตามตัว ยิงเลเซอร์ชิ่งใกล้ตัว", "ยิงไวขึ้น + ชิ่งเพิ่มเป็น 2 เป้าหมาย", "ความเสียหาย +35% ระยะไกลขึ้น", "เพิ่มเป็น 2 ปริซึมรอบตัว", "ปริซึมกำลังสูง (พร้อมวิวัฒนาการคู่ 🧲)"]},
}

const PASSIVES: Dictionary = {
	"haste": {"name": "นาฬิกาความเร็ว", "icon": "⏱️", "max": 4, "desc": "ลดคูลดาวน์ท่าและอาวุธทุกชนิด -12%"},
	"boots": {"name": "รองเท้าลมกรด", "icon": "👟", "max": 4, "desc": "วิ่งเร็วขึ้น +14%"},
	"magnet": {"name": "แม่เหล็กเพชร EXP", "icon": "🧲", "max": 4, "desc": "ดูดเพชร EXP กว้างขึ้น +45%"},
	"vitality": {"name": "หัวใจศิลา", "icon": "❤️", "max": 4, "desc": "Max HP +25 และฮีลทันที +30 HP"},
}

const TALENT_CAPS: Dictionary = {
	"max_hp": 5,
	"move_spd": 5,
	"xp_gain": 5,
	"atk_power": 5,
	"crit_rate": 5,
	"cd_haste": 5,
	"reroll_slot": 3,
	"start_barrier": 3,
	"shard_bonus": 5,
	"relic_luck": 3,
}

var is_active: bool = false
var is_ended: bool = false
var mode: String = "normal"
var map_id: String = "arcane_temple"
var grade_filter: String = "auto"
var topic_filter: String = "all"
var meta_talents: Dictionary = {}
var _pending_grade_filter: String = "auto"
var _pending_topic_filter: String = "all"
var _pending_talents: Dictionary = {}

var run_seed: int = 1337
var run_duration: float = RUN_DURATION_SOLO
var elapsed: float = 0.0
var act_index: int = 0
var endless_loop: int = 0
var boss_rush_stage: int = 0
var reduce_shake: bool = false
var reduce_flash: bool = false
var show_damage_numbers: bool = true
var celebration_seq: int = 0
var last_celebration: Dictionary = {}
var mistake_queue: Array[Dictionary] = []
var _questions_since_requeue: int = 0

var wrong_penalty_tier: int = 0
var loot_locked: bool = false
var math_time_left: float = 0.0
var math_time_max: float = 0.0
var active_skill_drops_hud: Array = []

var players: Array[Dictionary] = []
var team_xp: int = 0
var team_xp_need: int = XP_START_1P
var team_level: int = 1
var team_streak: int = 0
var best_streak: int = 0
var boss_kills: int = 0
var items_collected: int = 0
var min_hp_ratio_act1: float = 1.0

var boss_info: Dictionary = {}
var minimap_info: Dictionary = {}
var shrine_info: Dictionary = {}

# Analytics & Codex Telemetry
var damage_by_weapon: Dictionary = {}
var topic_stats: Dictionary = {}
var missed_log: Array[Dictionary] = []
var bestiary_kills: Dictionary = {}
var shards_earned: int = 0

var wave_rng := RandomNumberGenerator.new()
var math_rng := RandomNumberGenerator.new()
var draft_rng := RandomNumberGenerator.new()

static func hash_seed(base_seed: int, tag: String) -> int:
	var h: int = (base_seed & 0x7fffffff) ^ 0x45d9f3b
	for i: int in range(tag.length()):
		h = int((h * 33 + tag.unicode_at(i)) & 0x7fffffff)
	return maxi(1, h)

static func get_hero_cfg(hid: String) -> Dictionary:
	return HEROES.get(hid, HEROES["mage"])

static func get_mastery_cfg(hid: String) -> Dictionary:
	return CLASS_MASTERIES.get(hid, CLASS_MASTERIES["mage"])

static func compute_class_metrics(hid: String) -> Dictionary:
	var c: Dictionary = get_hero_cfg(hid)
	var vit: int = int(c["vit"])
	var spd: int = int(c["spd"])
	var atk: int = int(c["atk"])
	var mag: int = int(c["mag"])
	var agi: int = int(c["agi"])
	var max_hp: float = 85.0 + float(vit) * 11.0
	var defense: float = float(vit) * 4.5
	var ehp: float = max_hp * (100.0 + defense) / 100.0
	var phys_mult: float = 0.76 + float(atk) * 0.08
	var mag_mult: float = 0.76 + float(mag) * 0.08
	var area_mult: float = 0.85 + float(mag) * 0.05
	var cd_mult: float = clampf(1.24 - float(agi) * 0.06, 0.45, 1.5)
	var move_spd: float = 122.0 + float(spd) * 9.0
	var w_stat: String = str(c["sig_stat"])
	var primary_mult: float = phys_mult if w_stat == "atk" else (mag_mult * (1.0 + (area_mult - 1.0) * 0.3))
	var power_index: float = (ehp / 175.0) * 0.35 + (primary_mult / cd_mult) * 0.45 + (move_spd / 167.0) * 0.20
	return {
		"total_pts": vit + spd + atk + mag + agi,
		"max_hp": max_hp,
		"defense": defense,
		"ehp": ehp,
		"phys_mult": phys_mult,
		"mag_mult": mag_mult,
		"area_mult": area_mult,
		"cd_mult": cd_mult,
		"move_spd": move_spd,
		"power_index": power_index,
	}

func is_two_player() -> bool:
	return mode == "coop_team" or mode == "coop_rival"

func is_competitive_mode() -> bool:
	return mode == "online" or mode == "coop_rival"

func is_endless_mode() -> bool:
	return mode == "endless"

func is_boss_rush_mode() -> bool:
	return mode == "boss_rush"

func configure_run_options(p_grade: String, p_topic: String, p_talents: Dictionary) -> void:
	_pending_grade_filter = p_grade if ["auto", "p4", "p5", "p6"].has(p_grade) else "auto"
	_pending_topic_filter = p_topic if ["all", "add_sub", "mul_div", "mix_eq", "pct_frac", "geometry"].has(p_topic) else "all"
	_pending_talents = {}
	for k: String in TALENT_CAPS.keys():
		if p_talents.has(k):
			_pending_talents[k] = clampi(int(p_talents[k]), 0, int(TALENT_CAPS[k]))

func get_talent_lv(talent_id: String) -> int:
	if is_competitive_mode():
		return 0
	return clampi(int(meta_talents.get(talent_id, 0)), 0, int(TALENT_CAPS.get(talent_id, 0)))

func get_map_cfg() -> Dictionary:
	return MAPS.get(map_id, MAPS["arcane_temple"])

func _make_player_state(idx: int, hid: String) -> Dictionary:
	var hcfg: Dictionary = get_hero_cfg(hid)
	var m: Dictionary = compute_class_metrics(hid)
	var mcfg: Dictionary = get_mastery_cfg(hid)
	var bonus_hp: float = float(get_talent_lv("max_hp")) * 12.0
	var start_bar: float = float(get_talent_lv("start_barrier")) * 12.0
	var start_rerolls: int = 2 + get_talent_lv("reroll_slot")
	return {
		"idx": idx,
		"hero_id": str(hcfg["id"]),
		"name": str(hcfg["name"]),
		"icon": str(hcfg["icon"]),
		"sig_action": str(hcfg["sig_action"]),
		"sig_stat": str(hcfg["sig_stat"]),
		"sig_name": str(hcfg["sig_name"]),
		"mastery_title": str(mcfg["title"]),
		"mastery_lv": 1,
		"mastery_nodes": {},
		"hp": float(m["max_hp"]) + bonus_hp,
		"max_hp": float(m["max_hp"]) + bonus_hp,
		"barrier": start_bar,
		"max_barrier": 60.0,
		"defense": float(m["defense"]),
		"base_spd": float(m["move_spd"]),
		"phys_mult": float(m["phys_mult"]),
		"mag_mult": float(m["mag_mult"]),
		"area_mult": float(m["area_mult"]),
		"base_cd_mult": float(m["cd_mult"]),
		"weapons": {},
		"passives": {},
		"relics": [],
		"banished_ids": [],
		"rerolls_left": start_rerolls,
		"banishes_left": 1,
		"second_wind_used": false,
		"op_buff_id": "",
		"op_buff_name": "",
		"op_buff_timer": 0.0,
		"score": 0,
		"kills": 0,
		"correct": 0,
		"wrong": 0,
		"evolutions": 0,
		"fever_timer": 0.0,
		"fury_timer": 0.0,
		"aegis_timer": 0.0,
		"speed_boost_timer": 0.0,
		"slow_debuff_timer": 0.0,
		"rapid_buff_timer": 0.0,
		"guard_ready": str(hcfg["id"]) == "knight",
		"guard_cd": 0.0,
		"dash_ratio": 1.0,
		"downed": false,
		"revive_progress": 0.0,
		"respawn_timer": 0.0,
		"draft_options": [],
		"draft_picked": false,
	}

func start_new_round(p_seed: int, p_mode: String = "normal", p_map: String = "arcane_temple", p1_hero: String = "mage", p2_hero: String = "knight") -> void:
	ContentRegistry.ensure_loaded()
	run_seed = maxi(1, p_seed)
	mode = p_mode
	map_id = p_map if MAPS.has(p_map) else "arcane_temple"
	if mode == "coop_rival":
		run_duration = RUN_DURATION_RIVAL
	elif mode == "endless":
		run_duration = 999999.0
	elif mode == "boss_rush":
		run_duration = RUN_DURATION_BOSS_RUSH
	else:
		run_duration = RUN_DURATION_SOLO

	# Enforce competitive fairness: Online & Coop Rival lock curriculum & disable Meta-Talents!
	if is_competitive_mode():
		grade_filter = "auto"
		topic_filter = "all"
		meta_talents = {}
	else:
		grade_filter = _pending_grade_filter
		topic_filter = _pending_topic_filter
		meta_talents = _pending_talents.duplicate(true)

	is_active = true
	is_ended = false
	elapsed = 0.0
	act_index = 0
	endless_loop = 0
	boss_rush_stage = 0

	wrong_penalty_tier = 0
	loot_locked = false
	math_time_left = 0.0
	math_time_max = 0.0
	active_skill_drops_hud = []

	team_xp = 0
	team_xp_need = XP_START_2P if is_two_player() else XP_START_1P
	team_level = 1
	team_streak = 0
	best_streak = 0
	boss_kills = 0
	items_collected = 0
	min_hp_ratio_act1 = 1.0

	players.clear()
	players.append(_make_player_state(0, p1_hero))
	if is_two_player():
		players.append(_make_player_state(1, p2_hero))

	# Boss Rush grants starter lv.2 secondary weapon for brisk pacing!
	if is_boss_rush_mode():
		for i: int in range(players.size()):
			var starter_w: String = str(get_hero_cfg(str(players[i]["hero_id"]))["weapon"])
			players[i]["weapons"][starter_w] = 2

	boss_info = {}
	minimap_info = {}
	shrine_info = {}
	celebration_seq = 0
	last_celebration = {}
	mistake_queue.clear()
	_questions_since_requeue = 0
	damage_by_weapon.clear()
	topic_stats.clear()
	missed_log.clear()
	bestiary_kills.clear()
	shards_earned = 0

	wave_rng.seed = hash_seed(run_seed, "wave")
	math_rng.seed = hash_seed(run_seed, "math")
	draft_rng.seed = hash_seed(run_seed, "draft")
	hud_updated.emit()

func get_player(idx: int) -> Dictionary:
	return players[clampi(idx, 0, players.size() - 1)]

func get_mastery_node_lv(idx: int, node_id: String) -> int:
	var p: Dictionary = get_player(idx)
	return int((p["mastery_nodes"] as Dictionary).get(node_id, 0))

func get_relic_count(idx: int, relic_id: String) -> int:
	var p: Dictionary = get_player(idx)
	var arr: Array = p.get("relics", []) as Array
	var cnt: int = 0
	for r_v: Variant in arr:
		if str(r_v) == relic_id:
			cnt += 1
	return cnt

func has_relic(idx: int, relic_id: String) -> bool:
	return get_relic_count(idx, relic_id) > 0

func grant_relic(idx: int, relic_id: String = "") -> Dictionary:
	ContentRegistry.ensure_loaded()
	var p: Dictionary = get_player(idx)
	var chosen_id: String = relic_id
	if chosen_id.is_empty():
		var unowned: Array[String] = []
		for rid: String in ContentRegistry.relic_order:
			if not has_relic(idx, rid):
				unowned.append(rid)
		var pool: Array[String] = unowned if not unowned.is_empty() else ContentRegistry.relic_order
		if pool.is_empty():
			return {"ok": false, "id": "", "name": "", "icon": "💎", "desc": ""}
		chosen_id = pool[draft_rng.randi() % pool.size()]
	var cfg: Dictionary = ContentRegistry.get_relic(chosen_id)
	if cfg.is_empty():
		return {"ok": false, "id": "", "name": "", "icon": "💎", "desc": ""}

	(p["relics"] as Array).append(chosen_id)
	var mods: Dictionary = cfg.get("stat_mods", {}) as Dictionary
	if mods.has("defense_flat"):
		p["defense"] = float(p["defense"]) + float(mods["defense_flat"])
	if mods.has("bonus_reroll"):
		p["rerolls_left"] = int(p["rerolls_left"]) + int(mods["bonus_reroll"])
	add_score(idx, 140)
	hud_updated.emit()
	return {
		"ok": true,
		"id": chosen_id,
		"name": str(cfg.get("name", chosen_id)),
		"icon": str(cfg.get("icon", "💎")),
		"desc": str(cfg.get("desc", "")),
	}

func activate_operator_synergy(idx: int, op: String) -> Dictionary:
	var syn: Dictionary = MathDirector.get_synergy_for_op(op)
	var p: Dictionary = get_player(idx)
	var sid: String = str(syn["id"])
	p["op_buff_id"] = sid
	p["op_buff_name"] = str(syn["name"])
	p["op_buff_timer"] = float(syn.get("dur", 6.0))
	if sid == "overcharge":
		var gain: float = 18.0 if op == "geo" else 15.0
		p["barrier"] = minf(float(p["max_barrier"]), float(p["barrier"]) + gain)
	if team_streak >= 3 and has_relic(idx, "combo_grimoire"):
		var b_gain: float = 12.0 * float(get_relic_count(idx, "combo_grimoire"))
		p["barrier"] = minf(float(p["max_barrier"]), float(p["barrier"]) + b_gain)
	hud_updated.emit()
	return syn

func get_active_operator_buff(idx: int) -> String:
	var p: Dictionary = get_player(idx)
	if float(p.get("op_buff_timer", 0.0)) > 0.0:
		return str(p.get("op_buff_id", ""))
	return ""

func get_crit_chance(idx: int) -> float:
	var base_c: float = float(get_talent_lv("crit_rate")) * 0.03
	base_c += float(get_relic_count(idx, "lucky_dice")) * 0.08
	return clampf(base_c, 0.0, 0.75)

func get_extra_pierce(idx: int) -> int:
	return get_relic_count(idx, "prism_lens")

func get_global_damage_bonus(idx: int) -> float:
	var mult: float = 1.0 + float(get_talent_lv("atk_power")) * 0.05
	mult += float(get_relic_count(idx, "prime_crystal")) * 0.16
	return mult

func get_area_mult(idx: int) -> float:
	var p: Dictionary = get_player(idx)
	var base_a: float = float(p["area_mult"])
	base_a *= (1.0 + float(get_relic_count(idx, "pi_compass")) * 0.18)
	return clampf(base_a, 0.85, 2.2)

func get_cooldown_mult(idx: int) -> float:
	var p: Dictionary = get_player(idx)
	var h: int = int(p["passives"].get("haste", 0))
	var mult: float = float(p["base_cd_mult"]) * pow(0.88, float(h))
	mult *= (1.0 - float(get_talent_lv("cd_haste")) * 0.03)
	mult *= pow(0.90, float(get_relic_count(idx, "lightning_capacitor")))
	for pl: Dictionary in players:
		var ch_lv: int = int((pl["mastery_nodes"] as Dictionary).get("chrono_haste", 0))
		if ch_lv > 0:
			mult *= pow(0.88, float(ch_lv))
	if float(p["fever_timer"]) > 0.0:
		mult *= 0.75
	if float(p["rapid_buff_timer"]) > 0.0:
		mult *= 0.65
	if float(p["fury_timer"]) > 0.0:
		mult *= 0.60
	return clampf(mult, 0.28, 1.5)

func get_move_speed(idx: int) -> float:
	var p: Dictionary = get_player(idx)
	var b: int = int(p["passives"].get("boots", 0))
	var spd: float = float(p["base_spd"]) * (1.0 + float(b) * 0.14 + float(get_talent_lv("move_spd")) * 0.03 + float(get_relic_count(idx, "emerald_boots")) * 0.12)
	if float(p["speed_boost_timer"]) > 0.0:
		spd *= 1.45
	if float(p["slow_debuff_timer"]) > 0.0:
		spd *= 0.78
	return spd

func get_pickup_radius(idx: int) -> float:
	var p: Dictionary = get_player(idx)
	if float(p["fever_timer"]) > 0.0:
		return 1400.0
	var m: int = int(p["passives"].get("magnet", 0))
	var r_mult: float = 1.0 + float(m) * 0.45 + float(get_relic_count(idx, "magnet_ring")) * 0.35
	return 82.0 * r_mult

func get_damage_mult(idx: int, weapon_id: String) -> float:
	var p: Dictionary = get_player(idx)
	var stat_kind: String = str(p["sig_stat"]) if weapon_id == "signature" else str(WEAPONS.get(weapon_id, {"stat": "mag"})["stat"])
	var mult: float = float(p["phys_mult"]) if stat_kind == "atk" else float(p["mag_mult"])
	if weapon_id == "signature":
		mult *= (1.0 + float(int(p["mastery_lv"]) - 1) * 0.14)
	if float(p["fury_timer"]) > 0.0:
		mult *= 1.30
	if str(p["hero_id"]) == "berserker":
		var ratio: float = clampf(float(p["hp"]) / maxf(1.0, float(p["max_hp"])), 0.0, 1.0)
		var missing: float = clampf(1.0 - ratio, 0.0, 0.6) / 0.6
		mult *= (1.0 + missing * 0.55 + float(get_mastery_node_lv(idx, "blood_thirst")) * 0.15)
	return mult

func apply_damage_to_player(idx: int, raw_dmg: float) -> float:
	var p: Dictionary = get_player(idx)
	if bool(p["downed"]) or float(p["respawn_timer"]) > 0.0:
		return 0.0
	if float(p["aegis_timer"]) > 0.0:
		return -2.0
	if str(p["hero_id"]) == "knight" and bool(p["guard_ready"]):
		p["guard_ready"] = false
		var f_lv: int = get_mastery_node_lv(idx, "fortress_cd")
		p["guard_cd"] = 4.0 if f_lv >= 1 else 6.0
		if f_lv >= 1:
			p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 5.0 * float(f_lv))
		return -1.0
	var def_val: float = float(p["defense"])
	var mitigated: float = maxf(1.0, round(raw_dmg * 100.0 / (100.0 + def_val)))
	# Barrier absorbs damage first!
	var bar: float = float(p.get("barrier", 0.0))
	if bar > 0.0:
		var absorbed: float = minf(bar, mitigated)
		p["barrier"] = bar - absorbed
		mitigated -= absorbed
		if mitigated <= 0.0:
			hud_updated.emit()
			return -4.0 # Absorbed by Barrier!
	p["hp"] = maxf(0.0, float(p["hp"]) - mitigated)
	# Phoenix Feather Second Wind!
	if float(p["hp"]) <= 0.0 and has_relic(idx, "phoenix_feather") and not bool(p.get("second_wind_used", false)):
		p["second_wind_used"] = true
		p["hp"] = float(p["max_hp"]) * 0.50
		p["aegis_timer"] = maxf(float(p["aegis_timer"]), 2.5)
		hud_updated.emit()
		return -3.0 # Phoenix Revive!
	if act_index == 0:
		min_hp_ratio_act1 = minf(min_hp_ratio_act1, float(p["hp"]) / maxf(1.0, float(p["max_hp"])))
	hud_updated.emit()
	return mitigated

func grant_mastery_shard(idx: int) -> Dictionary:
	var p: Dictionary = get_player(idx)
	var hid: String = str(p["hero_id"])
	var mcfg: Dictionary = get_mastery_cfg(hid)
	var nodes: Array = mcfg["nodes"]
	var cands: Array = []
	for nd: Dictionary in nodes:
		var nid: String = str(nd["id"])
		var cur: int = int((p["mastery_nodes"] as Dictionary).get(nid, 0))
		if cur < int(nd["max"]):
			cands.append(nd)
	if cands.is_empty():
		p["mastery_lv"] = mini(6, int(p["mastery_lv"]) + 1)
		add_score(idx, 180)
		hud_updated.emit()
		return {"upgraded": false, "label": "มาสเตอรี่เต็ม! +180 คะแนน", "masteryLv": int(p["mastery_lv"])}
	var chosen: Dictionary = cands[draft_rng.randi() % cands.size()]
	var cid: String = str(chosen["id"])
	var next_lv: int = int((p["mastery_nodes"] as Dictionary).get(cid, 0)) + 1
	p["mastery_nodes"][cid] = next_lv
	p["mastery_lv"] = mini(6, int(p["mastery_lv"]) + 1)
	add_score(idx, 120)
	hud_updated.emit()
	return {"upgraded": true, "nodeId": cid, "label": "%s %s Lv.%d" % [str(chosen["icon"]), str(chosen["name"]), next_lv], "masteryLv": int(p["mastery_lv"])}

func add_score(idx: int, pts: int) -> void:
	var p: Dictionary = get_player(idx)
	var mult: float = float(get_map_cfg()["score_mult"])
	p["score"] = maxi(0, int(p["score"]) + int(round(float(pts) * mult)))
	hud_updated.emit()

func total_score() -> int:
	var s: int = 0
	for p: Dictionary in players:
		s += int(p["score"])
	return s

func can_evolve(idx: int, weapon_id: String) -> bool:
	var p: Dictionary = get_player(idx)
	if not WEAPONS.has(weapon_id):
		return false
	if int(p["weapons"].get(weapon_id, 0)) != 5:
		return false
	var pair_id: String = str(WEAPONS[weapon_id]["pair"])
	return int(p["passives"].get(pair_id, 0)) >= 1

func get_wrong_penalty_hp_mult() -> float:
	return 1.0 + float(clampi(wrong_penalty_tier, 0, WRONG_PENALTY_MAX_TIER)) * 0.20

func get_wrong_penalty_dmg_reduction() -> float:
	return clampf(float(clampi(wrong_penalty_tier, 0, WRONG_PENALTY_MAX_TIER)) * 0.07, 0.0, 0.35)

func get_math_question_duration() -> float:
	var eff_act: int = act_index + 1
	if not is_competitive_mode():
		if grade_filter == "p4":
			eff_act = 1
		elif grade_filter == "p5":
			eff_act = 2
		elif grade_filter == "p6":
			eff_act = 3
	var base_sec: float = 14.0 if eff_act <= 1 else (16.0 if eff_act == 2 else 18.0)
	if is_endless_mode() and endless_loop > 0:
		base_sec = maxf(12.0, base_sec - float(mini(4, endless_loop)))
	return base_sec

func register_math_wrong_penalty() -> Dictionary:
	wrong_penalty_tier = mini(WRONG_PENALTY_MAX_TIER, wrong_penalty_tier + 1)
	loot_locked = true
	hud_updated.emit()
	return {
		"tier": wrong_penalty_tier,
		"hpPct": wrong_penalty_tier * 20,
		"armorPct": wrong_penalty_tier * 7,
		"lootLocked": true,
	}

func register_math_correct_relief() -> Dictionary:
	var unlocked_loot: bool = loot_locked
	var prev_tier: int = wrong_penalty_tier
	loot_locked = false
	if wrong_penalty_tier > 0:
		if team_streak >= 2:
			wrong_penalty_tier = 0
		else:
			wrong_penalty_tier = maxi(0, wrong_penalty_tier - 1)
	hud_updated.emit()
	return {
		"unlockedLoot": unlocked_loot,
		"prevTier": prev_tier,
		"tier": wrong_penalty_tier,
	}

func add_xp(idx: int, amount: int) -> bool:
	var xp_mult: float = 1.0 + float(get_talent_lv("xp_gain")) * 0.06 + float(get_relic_count(idx, "golden_abacus_charm")) * 0.18
	var eff_amt: int = maxi(1, int(round(float(amount) * xp_mult)))
	team_xp += eff_amt
	add_score(idx, 3)
	if team_xp >= team_xp_need:
		team_xp -= team_xp_need
		team_level += 1
		team_xp_need = int(round(float(team_xp_need) * XP_GROWTH_MULT + XP_GROWTH_FLAT))
		for i: int in range(players.size()):
			var opts: Array = build_skill_drop_options(i)
			players[i]["draft_options"] = opts
			skill_drop_requested.emit(i, opts, "levelup")
		hud_updated.emit()
		return true
	hud_updated.emit()
	return false

func build_skill_drop_options(idx: int) -> Array:
	return _build_draft_for(idx)

func build_boss_reward_options(idx: int) -> Array:
	ContentRegistry.ensure_loaded()
	var p: Dictionary = get_player(idx)
	var out: Array = []

	# 1. Guaranteed ready Weapon Evolution if available
	for wid: String in WEAPONS.keys():
		if can_evolve(idx, wid):
			var w: Dictionary = WEAPONS[wid]
			out.append({
				"kind": "evolution", "id": wid, "icon": w["evo_icon"], "name": w["evo_name"],
				"nextLv": 6, "isNew": false, "isEvo": true, "isMastery": false, "isRelic": false,
				"desc": str(w["evo_desc"]), "synergy": "🌟 วิวัฒนาการขั้นสุดยอด!"
			})
			break

	# 2. Fresh Roguelite Relic choice(s)
	var unowned: Array[String] = []
	for rid: String in ContentRegistry.relic_order:
		if not has_relic(idx, rid):
			unowned.append(rid)
	var rel_pool: Array[String] = unowned if not unowned.is_empty() else ContentRegistry.relic_order.duplicate()
	_shuffle_with(draft_rng, rel_pool)
	for rid2: String in rel_pool:
		if out.size() >= 2:
			break
		var cfg: Dictionary = ContentRegistry.get_relic(rid2)
		if cfg.is_empty():
			continue
		out.append({
			"kind": "relic", "id": rid2, "icon": str(cfg.get("icon", "💎")), "name": str(cfg.get("name", rid2)),
			"nextLv": 1, "isNew": true, "isEvo": false, "isMastery": false, "isRelic": true,
			"desc": str(cfg.get("desc", "")), "synergy": "💎 วัตถุโบราณบอส"
		})

	# 3. Fill remaining up to 3 with exclusive Class Mastery or standard upgrade
	var fallback_opts: Array = _build_draft_for(idx)
	for fopt: Variant in fallback_opts:
		if out.size() >= 3:
			break
		var fd: Dictionary = fopt as Dictionary
		var dup: bool = false
		for existing: Variant in out:
			var ed: Dictionary = existing as Dictionary
			if str(ed.get("kind", "")) == str(fd.get("kind", "")) and str(ed.get("id", "")) == str(fd.get("id", "")):
				dup = true
				break
		if not dup:
			out.append(fd)
	while out.size() < 3:
		out.append({
			"kind": "heal", "id": "heal", "icon": "💖", "name": "ฟื้นฟู +50 HP",
			"nextLv": 1, "isNew": false, "isEvo": false, "isMastery": false, "isRelic": false,
			"desc": "ฟื้นฟู +50 HP และรับ +180 คะแนน", "synergy": ""
		})
	return out

func consume_reroll_for_ground(player_idx: int, source_kind: String = "levelup") -> Array:
	var p: Dictionary = get_player(player_idx)
	if int(p["rerolls_left"]) <= 0:
		return []
	p["rerolls_left"] = int(p["rerolls_left"]) - 1
	var opts: Array = build_boss_reward_options(player_idx) if source_kind == "boss_chest" else build_skill_drop_options(player_idx)
	p["draft_options"] = opts
	hud_updated.emit()
	return opts

func apply_world_skill_pickup(player_idx: int, opt: Dictionary) -> Dictionary:
	var kind: String = str(opt.get("kind", "heal"))
	var id: String = str(opt.get("id", ""))
	if kind == "relic":
		var rel: Dictionary = grant_relic(player_idx, id)
		return {
			"kind": "relic",
			"icon": str(rel.get("icon", "💎")),
			"name": str(rel.get("name", id)),
			"label": "%s %s" % [str(rel.get("icon", "💎")), str(rel.get("name", id))],
			"desc": str(rel.get("desc", "")),
		}
	_apply_upgrade_item(player_idx, opt)
	hud_updated.emit()
	var icon_s: String = str(opt.get("icon", "✨"))
	var name_s: String = str(opt.get("name", "สกิล"))
	var lv_s: String = "EVO!" if bool(opt.get("isEvo", false)) else ("Lv.%d" % int(opt.get("nextLv", 1)) if kind != "heal" else "")
	return {
		"kind": kind,
		"icon": icon_s,
		"name": name_s,
		"label": ("%s %s %s" % [icon_s, name_s, lv_s]).strip_edges(),
		"desc": str(opt.get("desc", "")),
	}

func _build_draft_for(idx: int) -> Array:
	var p: Dictionary = get_player(idx)
	var hid: String = str(p["hero_id"])
	var mcfg: Dictionary = get_mastery_cfg(hid)
	var banished: Array = p.get("banished_ids", []) as Array

	var mastery_pool: Array = []
	for nd: Dictionary in (mcfg["nodes"] as Array):
		var nid: String = str(nd["id"])
		if banished.has("mastery:" + nid):
			continue
		var cur_m: int = int((p["mastery_nodes"] as Dictionary).get(nid, 0))
		if cur_m < int(nd["max"]):
			mastery_pool.append({
				"kind": "mastery", "id": nid, "icon": str(nd["icon"]), "name": str(nd["name"]),
				"nextLv": cur_m + 1, "isNew": cur_m == 0, "isEvo": false, "isMastery": true,
				"desc": str(nd["desc"]), "synergy": "🌟 " + str(mcfg["title"]) + " เฉพาะ" + str(p["name"])
			})
	_shuffle_with(draft_rng, mastery_pool)

	var evo_pool: Array = []
	var pool: Array = []
	for id: String in WEAPONS.keys():
		var w: Dictionary = WEAPONS[id]
		var cur: int = int(p["weapons"].get(id, 0))
		if can_evolve(idx, id):
			evo_pool.append({"kind": "evolution", "id": id, "icon": w["evo_icon"], "name": w["evo_name"], "nextLv": 6, "isNew": false, "isEvo": true, "isMastery": false, "desc": str(w["evo_desc"]), "synergy": "🌟 วิวัฒนาการขั้นสุดยอด!"})
		elif cur < int(w["max"]) and not banished.has("weapon:" + id):
			var descs: Array = w["desc"]
			var p_info: Dictionary = PASSIVES[str(w["pair"])]
			pool.append({"kind": "weapon", "id": id, "icon": w["icon"], "name": w["name"], "nextLv": cur + 1, "isNew": cur == 0, "isEvo": false, "isMastery": false, "desc": str(descs[mini(cur, descs.size() - 1)]), "synergy": "คู่ผสม: %s %s → %s" % [str(p_info["icon"]), str(p_info["name"]), str(w["evo_name"])]})
	for id: String in PASSIVES.keys():
		if banished.has("passive:" + id):
			continue
		var pv: Dictionary = PASSIVES[id]
		var cur2: int = int(p["passives"].get(id, 0))
		if cur2 < int(pv["max"]):
			pool.append({"kind": "passive", "id": id, "icon": pv["icon"], "name": pv["name"], "nextLv": cur2 + 1, "isNew": cur2 == 0, "isEvo": false, "isMastery": false, "desc": str(pv["desc"]), "synergy": ""})
	_shuffle_with(draft_rng, pool)

	var chosen: Array = []
	if not mastery_pool.is_empty():
		chosen.append(mastery_pool[0])
	for e: Variant in evo_pool:
		if chosen.size() < 3:
			chosen.append(e)
	for item: Variant in pool:
		if chosen.size() < 3:
			chosen.append(item)
	if chosen.is_empty():
		chosen = [{"kind": "heal", "id": "heal", "icon": "💖", "name": "ฟื้นฟูพลัง & โบนัส", "nextLv": 1, "isNew": false, "isEvo": false, "isMastery": false, "desc": "ฟื้นฟู +35 HP และรับ +120", "synergy": ""}]
	return chosen

func _apply_upgrade_item(idx: int, opt: Dictionary) -> void:
	var p: Dictionary = get_player(idx)
	var kind: String = str(opt.get("kind", "heal"))
	var id: String = str(opt.get("id", ""))
	if kind == "mastery":
		p["mastery_nodes"][id] = int((p["mastery_nodes"] as Dictionary).get(id, 0)) + 1
		p["mastery_lv"] = mini(6, int(p["mastery_lv"]) + 1)
		add_score(idx, 100)
	elif kind == "evolution":
		p["weapons"][id] = 6
		p["evolutions"] = int(p["evolutions"]) + 1
		add_score(idx, 250)
		var w_evo: Dictionary = WEAPONS.get(id, {})
		push_celebration("evo", str(w_evo.get("evo_icon", "🌟")), str(w_evo.get("evo_name", id)), "วิวัฒนาการอาวุธขั้นสุดยอด!")
	elif kind == "weapon":
		p["weapons"][id] = int(p["weapons"].get(id, 0)) + 1
	elif kind == "passive":
		p["passives"][id] = int(p["passives"].get(id, 0)) + 1
		if id == "vitality":
			p["max_hp"] = float(p["max_hp"]) + 25.0
			p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 30.0)
	elif kind == "relic":
		grant_relic(idx, id)
	else:
		p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 40.0)
		add_score(idx, 140)

# ── Telemetry, Celebrations & Meta-Progression Shards ──
func push_celebration(kind: String, icon: String, title: String, subtitle: String) -> void:
	celebration_seq += 1
	last_celebration = {
		"seq": celebration_seq,
		"kind": kind,
		"icon": icon,
		"title": title,
		"subtitle": subtitle,
	}
	hud_updated.emit()

func record_weapon_damage(idx: int, weapon_id: String, dmg: float) -> void:
	if dmg <= 0.0:
		return
	var key: String = weapon_id
	if key == "signature" and idx >= 0 and idx < players.size():
		key = "sig:" + str(players[idx]["hero_id"])
	damage_by_weapon[key] = float(damage_by_weapon.get(key, 0.0)) + dmg

func record_math_outcome(op: String, ok: bool, q_data: Dictionary = {}, picked_val: int = 0) -> void:
	var key: String = op if not op.is_empty() else "add"
	if not topic_stats.has(key):
		topic_stats[key] = {"correct": 0, "wrong": 0}
	var st: Dictionary = topic_stats[key] as Dictionary
	if ok:
		st["correct"] = int(st["correct"]) + 1
	else:
		st["wrong"] = int(st["wrong"]) + 1
		if missed_log.size() < 12 and not q_data.is_empty():
			missed_log.append({
				"prompt": str(q_data.get("prompt", "")),
				"answer": int(q_data.get("answer", 0)),
				"picked": picked_val,
				"explain": str(q_data.get("explain", "")),
				"op": key,
			})

func record_enemy_kill(monster_id: String) -> void:
	if monster_id.is_empty():
		return
	bestiary_kills[monster_id] = int(bestiary_kills.get(monster_id, 0)) + 1

func compute_shards_earned(won: bool) -> int:
	var tot_c: int = 0
	var tot_k: int = 0
	for p: Dictionary in players:
		tot_c += int(p["correct"])
		tot_k += int(p["kills"])
	var base: float = 8.0 + float(tot_c) * 3.0 + float(boss_kills) * 14.0 + float(tot_k) * 0.12 + (20.0 if won else 0.0)
	if is_endless_mode():
		base += float(endless_loop) * 18.0
	var bonus_mult: float = 1.0 + float(get_talent_lv("shard_bonus")) * 0.10
	return maxi(5, int(round(base * bonus_mult)))

func finish_round(won: bool, cause: String) -> void:
	if is_ended:
		return
	is_ended = true
	is_active = false
	shards_earned = compute_shards_earned(won)
	hud_updated.emit()
	round_ended.emit(won, cause)

func build_math_hint(q_data: Dictionary) -> String:
	return MathDirector.build_hint(q_data)

func queue_mistake(q_data: Dictionary) -> void:
	if is_competitive_mode() or q_data.is_empty():
		return
	var p_txt: String = str(q_data.get("prompt", ""))
	if p_txt.is_empty():
		return
	for existing: Dictionary in mistake_queue:
		if str(existing.get("prompt", "")) == p_txt:
			return
	if mistake_queue.size() >= 8:
		mistake_queue.pop_front()
	var item: Dictionary = q_data.duplicate(true)
	item["isRequeue"] = true
	if not item.has("hint") or str(item["hint"]).is_empty():
		item["hint"] = build_math_hint(item)
	mistake_queue.append(item)

func pop_next_question(act: int, rng: RandomNumberGenerator = null) -> Dictionary:
	var r := rng if rng != null else math_rng
	if not is_competitive_mode() and not mistake_queue.is_empty() and _questions_since_requeue >= 1:
		_questions_since_requeue = 0
		var rq: Dictionary = mistake_queue.pop_front()
		var ch: Array = (rq.get("choices", []) as Array).duplicate()
		_shuffle_with(r, ch)
		var typed_ch: Array[int] = []
		for v: Variant in ch:
			typed_ch.append(int(v))
		rq["choices"] = typed_ch
		rq["isRequeue"] = true
		return rq
	_questions_since_requeue += 1
	return generate_question(act, r)

func generate_question(act: int, rng: RandomNumberGenerator = null) -> Dictionary:
	var r := rng if rng != null else math_rng
	var gf: String = "auto" if is_competitive_mode() else grade_filter
	var tf: String = "all" if is_competitive_mode() else topic_filter
	return MathDirector.generate_question(act, r, gf, tf)

func _shuffle_with(r: RandomNumberGenerator, arr: Array) -> void:
	for i: int in range(arr.size() - 1, 0, -1):
		var j: int = r.randi() % (i + 1)
		var tmp: Variant = arr[i]; arr[i] = arr[j]; arr[j] = tmp

func _serialize_weapons(p: Dictionary) -> Array:
	var w_list: Array = []
	w_list.append({"icon": str(p["icon"]), "name": str(p["sig_name"]), "lv": "M" + str(int(p["mastery_lv"])), "evo": int(p["mastery_lv"]) >= 6, "mastery": true})
	for id: String in p["weapons"].keys():
		if not WEAPONS.has(id):
			continue
		var w: Dictionary = WEAPONS[id]
		var lv: int = int(p["weapons"][id])
		if lv >= 6:
			w_list.append({"icon": w["evo_icon"], "name": w["evo_name"], "lv": "MAX", "evo": true, "mastery": false})
		else:
			w_list.append({"icon": w["icon"], "name": w["name"], "lv": lv, "evo": false, "mastery": false})
	for id: String in p["passives"].keys():
		var pv: Dictionary = PASSIVES[id]
		w_list.append({"icon": pv["icon"], "name": pv["name"], "lv": p["passives"][id], "evo": false, "mastery": false})
	return w_list

func _serialize_relics(p: Dictionary) -> Array:
	var out: Array = []
	var counts: Dictionary = {}
	for rid_v: Variant in (p.get("relics", []) as Array):
		var rid: String = str(rid_v)
		counts[rid] = int(counts.get(rid, 0)) + 1
	for rid2: String in counts.keys():
		var cfg: Dictionary = ContentRegistry.get_relic(rid2)
		out.append({
			"id": rid2,
			"icon": str(cfg.get("icon", "💎")),
			"name": str(cfg.get("name", rid2)),
			"count": int(counts[rid2]),
		})
	return out

func _serialize_weapon_slots(p: Dictionary) -> Array:
	var slots: Array = []
	slots.append({
		"id": "sig:" + str(p["hero_id"]),
		"name": str(p["sig_name"]),
		"icon": str(p["icon"]),
		"lv": int(p["mastery_lv"]),
		"maxLv": 6,
		"evolved": int(p["mastery_lv"]) >= 6,
		"pairId": "",
		"isSignature": true,
	})
	for id: String in p["weapons"].keys():
		if slots.size() >= 6:
			break
		if not WEAPONS.has(id):
			continue
		var w: Dictionary = WEAPONS[id]
		var lv: int = int(p["weapons"][id])
		var is_evo: bool = lv >= 6
		slots.append({
			"id": id,
			"name": str(w["evo_name"] if is_evo else w["name"]),
			"icon": str(w["evo_icon"] if is_evo else w["icon"]),
			"lv": lv,
			"maxLv": 5,
			"evolved": is_evo,
			"pairId": str(w["pair"]),
			"isSignature": false,
		})
	return slots

func _serialize_passive_slots(p: Dictionary) -> Array:
	var slots: Array = []
	for id: String in p["passives"].keys():
		if slots.size() >= 6:
			break
		if not PASSIVES.has(id):
			continue
		var pv: Dictionary = PASSIVES[id]
		slots.append({
			"id": id,
			"name": str(pv["name"]),
			"icon": str(pv["icon"]),
			"lv": int(p["passives"][id]),
			"maxLv": int(pv["max"]),
			"kind": "passive",
		})
	var relics_arr: Array = _serialize_relics(p)
	for rel_v: Variant in relics_arr:
		if slots.size() >= 6:
			break
		var rel: Dictionary = rel_v as Dictionary
		slots.append({
			"id": str(rel["id"]),
			"name": str(rel["name"]),
			"icon": str(rel["icon"]),
			"lv": int(rel["count"]),
			"maxLv": 3,
			"kind": "relic",
		})
	return slots

func _serialize_live_stats(idx: int) -> Dictionary:
	var p: Dictionary = get_player(idx)
	var cd_mult: float = get_cooldown_mult(idx)
	var power_mult: float = get_damage_mult(idx, "signature") * get_global_damage_bonus(idx)
	return {
		"hp": int(ceil(maxf(0.0, float(p["hp"])))),
		"maxHp": int(ceil(float(p["max_hp"]))),
		"barrier": int(ceil(maxf(0.0, float(p.get("barrier", 0.0))))),
		"armor": int(round(float(p["defense"]))),
		"moveSpeed": int(round(get_move_speed(idx))),
		"powerPct": int(round(power_mult * 100.0)),
		"areaPct": int(round(get_area_mult(idx) * 100.0)),
		"cooldownPct": int(round((1.0 - cd_mult) * 100.0)),
		"cooldownMult": snappedf(cd_mult, 0.01),
		"critPct": int(round(get_crit_chance(idx) * 100.0)),
		"pickupRadius": int(round(get_pickup_radius(idx))),
		"curseTier": wrong_penalty_tier,
	}

func _serialize_dps() -> Array:
	var rows: Array = []
	var dur: float = maxf(1.0, elapsed)
	for k: String in damage_by_weapon.keys():
		var total_d: float = float(damage_by_weapon[k])
		var label: String = k
		var icon: String = "⚔️"
		if k.begins_with("sig:"):
			var hid: String = k.substr(4)
			var hc: Dictionary = get_hero_cfg(hid)
			label = str(hc["sig_name"])
			icon = str(hc["icon"])
		elif k == "super_math":
			label = "Super Math คลื่นคำตอบ"
			icon = "✨"
		elif k == "math_bomb":
			label = "ระเบิดสมการ"
			icon = "💣"
		elif WEAPONS.has(k):
			label = str(WEAPONS[k]["name"])
			icon = str(WEAPONS[k]["icon"])
		rows.append({"id": k, "icon": icon, "name": label, "total": int(round(total_d)), "dps": int(round(total_d / dur))})
	rows.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a["total"]) > int(b["total"]))
	return rows

func build_hud_payload() -> Dictionary:
	var act: Dictionary = ACTS[clampi(act_index, 0, ACTS.size() - 1)]
	var mcfg: Dictionary = get_map_cfg()
	var p1: Dictionary = players[0] if not players.is_empty() else _make_player_state(0, "mage")
	var p_arr: Array = []
	var tot_kills: int = 0
	var tot_correct: int = 0
	var tot_wrong: int = 0
	var tot_evo: int = 0
	for p: Dictionary in players:
		tot_kills += int(p["kills"])
		tot_correct += int(p["correct"])
		tot_wrong += int(p["wrong"])
		tot_evo += int(p["evolutions"])
		p_arr.append({
			"idx": int(p["idx"]),
			"heroId": str(p["hero_id"]),
			"name": str(p["name"]),
			"icon": str(p["icon"]),
			"sigName": str(p["sig_name"]),
			"masteryTitle": str(p["mastery_title"]),
			"masteryLv": int(p["mastery_lv"]),
			"hp": int(ceil(maxf(0.0, float(p["hp"])))),
			"maxHp": int(ceil(float(p["max_hp"]))),
			"barrier": int(ceil(maxf(0.0, float(p.get("barrier", 0.0))))),
			"score": int(p["score"]),
			"correct": int(p["correct"]),
			"wrong": int(p["wrong"]),
			"kills": int(p["kills"]),
			"downed": bool(p["downed"]),
			"respawnSec": maxf(0.0, float(p["respawn_timer"])),
			"furySec": maxf(0.0, float(p["fury_timer"])),
			"aegisSec": maxf(0.0, float(p["aegis_timer"])),
			"opBuff": str(p.get("op_buff_name", "")) if float(p.get("op_buff_timer", 0.0)) > 0.0 else "",
			"opBuffSec": maxf(0.0, float(p.get("op_buff_timer", 0.0))),
			"rerollsLeft": int(p.get("rerolls_left", 0)),
			"banishesLeft": int(p.get("banishes_left", 0)),
			"dashRatio": float(p["dash_ratio"]),
			"guardReady": bool(p["guard_ready"]),
			"weapons": _serialize_weapons(p),
			"relics": _serialize_relics(p),
		})

	var act_label: String = str(mcfg["name"]) + " · " + (
		("โหมดไร้สิ้นสุด รอบ %d" % [endless_loop + 1]) if is_endless_mode() and endless_loop > 0
		else (("บอสรัช %d/4" % [mini(4, boss_rush_stage + 1)]) if is_boss_rush_mode() else str(act["name"]))
	)

	return {
		"mode": mode,
		"twoPlayer": is_two_player(),
		"score": int(p1["score"]) if mode == "coop_rival" else total_score(),
		"p1Score": int(p1["score"]),
		"p2Score": int(players[1]["score"]) if players.size() > 1 else 0,
		"elapsed": elapsed,
		"remaining": 0.0 if is_endless_mode() else maxf(0.0, run_duration - elapsed),
		"endless": is_endless_mode(),
		"endlessLoop": endless_loop,
		"bossRushStage": boss_rush_stage,
		"actIndex": act_index,
		"actName": act_label,
		"mapId": map_id,
		"gradeFilter": grade_filter,
		"topicFilter": topic_filter,
		"hp": int(ceil(maxf(0.0, float(p1["hp"])))),
		"maxHp": int(ceil(float(p1["max_hp"]))),
		"barrier": int(ceil(maxf(0.0, float(p1.get("barrier", 0.0))))),
		"level": team_level,
		"xp": team_xp,
		"xpNeed": team_xp_need,
		"kills": tot_kills,
		"correct": tot_correct,
		"wrong": tot_wrong,
		"itemsCollected": items_collected,
		"streak": team_streak,
		"bestStreak": best_streak,
		"bossKills": boss_kills,
		"evolutions": tot_evo,
		"masteryLv": int(p1["mastery_lv"]),
		"masteryTitle": str(p1["mastery_title"]),
		"furySec": maxf(0.0, float(p1["fury_timer"])),
		"aegisSec": maxf(0.0, float(p1["aegis_timer"])),
		"opBuff": str(p1.get("op_buff_name", "")) if float(p1.get("op_buff_timer", 0.0)) > 0.0 else "",
		"opBuffSec": maxf(0.0, float(p1.get("op_buff_timer", 0.0))),
		"rerollsLeft": int(p1.get("rerolls_left", 0)),
		"banishesLeft": int(p1.get("banishes_left", 0)),
		"alchemistUnlockEligible": elapsed >= 60.0 and min_hp_ratio_act1 >= 0.5,
		"feverSec": maxf(0.0, float(p1["fever_timer"])),
		"dashRatio": float(p1["dash_ratio"]),
		"wrongPenaltyTier": wrong_penalty_tier,
		"wrongPenaltyHpPct": wrong_penalty_tier * 20,
		"wrongPenaltyArmorPct": wrong_penalty_tier * 7,
		"lootLocked": loot_locked,
		"mathTimeLeft": maxf(0.0, math_time_left),
		"mathTimeMax": maxf(0.0, math_time_max),
		"activeSkillDrops": active_skill_drops_hud,
		"boss": boss_info,
		"shrine": shrine_info,
		"minimap": minimap_info,
		"seed": run_seed,
		"mistakeQueueSize": mistake_queue.size(),
		"weapons": _serialize_weapons(p1),
		"weaponSlots": _serialize_weapon_slots(p1),
		"passiveSlots": _serialize_passive_slots(p1),
		"liveStats": _serialize_live_stats(0),
		"celebrationSeq": celebration_seq,
		"lastCelebration": last_celebration.duplicate(true),
		"showDamageNumbers": show_damage_numbers,
		"relics": _serialize_relics(p1),
		"dpsByWeapon": _serialize_dps(),
		"topicStats": topic_stats.duplicate(true),
		"missedLog": missed_log.duplicate(true),
		"bestiaryDelta": bestiary_kills.duplicate(true),
		"shardsEarned": shards_earned,
		"players": p_arr,
	}
