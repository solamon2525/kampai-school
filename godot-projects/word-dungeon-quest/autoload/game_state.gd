extends Node
## GameState autoload for Word Dungeon Quest (OBEC P.3–P.6 English).
## 42 curated items across 3 Acts:
##   Act 1 (14): Phonics blends & digraphs (Whispering Crypt)
##   Act 2 (14): High-frequency sight words (Library Vault)
##   Act 3 (14): Grammar & sentence building (Grammar Boss Citadel)
## Supports deterministic positive 32-bit RNG seeding and Solo-only mastery re-queue.

signal state_changed
signal round_finished(won_all: bool)

const MAX_HP: int = 5
const ROOMS_PER_ACT: int = 4
const BOSS_MAX_HP: int = 5
const TOTAL_ROOMS: int = 13 # 4 Act 1 + 4 Act 2 + 5 Boss Citadel strikes

# Carefully crafted OBEC elementary bank — 0 duplicate distractors, non-spoiling strategyHint!
const CURRICULUM_BANK: Array[Dictionary] = [
	# ─── ACT 1: PHONICS BLENDS & DIGRAPHS (14 items) ───
	{
		"id": "ph_01", "act": 1, "word": "ship", "phonics": "sh- /ʃ/",
		"prompt": "Choose the word that starts with the quiet 'sh' sound (เรือ):",
		"thaiMeaning": "เรือ",
		"choices": ["ship", "chip", "sip", "tip"], "correct": 0,
		"strategyHint": "Listen for a soft windy sound made by two letters before '-ip'.",
		"explanation": "ship starts with digraph 'sh' (/ʃɪp/) meaning เรือ.",
		"audioCue": false
	},
	{
		"id": "ph_02", "act": 1, "word": "chair", "phonics": "ch- /tʃ/",
		"prompt": "Which word begins with the 'ch' digraph (เก้าอี้)?",
		"thaiMeaning": "เก้าอี้",
		"choices": ["share", "chair", "hair", "fair"], "correct": 1,
		"strategyHint": "Pick the crisp train-like beginning sound, not the soft rushing one.",
		"explanation": "chair starts with 'ch' (/tʃeər/) meaning เก้าอี้.",
		"audioCue": false
	},
	{
		"id": "ph_03", "act": 1, "word": "three", "phonics": "th- /θ/",
		"prompt": "Pick the number word starting with unvoiced 'th' (เลขสาม):",
		"thaiMeaning": "สาม",
		"choices": ["tree", "free", "three", "knee"], "correct": 2,
		"strategyHint": "Place your tongue lightly between your teeth for the first two letters.",
		"explanation": "three uses 'th' (/θriː/) meaning สาม — distinct from 'tree' (ต้นไม้).",
		"audioCue": false
	},
	{
		"id": "ph_04", "act": 1, "word": "phone", "phonics": "ph- /f/",
		"prompt": "Which word uses 'ph' to make the /f/ sound (โทรศัพท์)?",
		"thaiMeaning": "โทรศัพท์",
		"choices": ["bone", "cone", "stone", "phone"], "correct": 3,
		"strategyHint": "Look for the two-letter spelling pair borrowed from Greek that sounds like F.",
		"explanation": "phone uses 'ph' (/foʊn/) for the /f/ sound meaning โทรศัพท์.",
		"audioCue": false
	},
	{
		"id": "ph_05", "act": 1, "word": "whale", "phonics": "wh- /w/",
		"prompt": "Find the ocean animal starting with 'wh' (ปลาวาฬ):",
		"thaiMeaning": "วาฬ",
		"choices": ["whale", "tale", "sale", "pale"], "correct": 0,
		"strategyHint": "Search for the question-style digraph pair followed by '-ale'.",
		"explanation": "whale starts with 'wh' (/weɪl/) meaning วาฬ.",
		"audioCue": false
	},
	{
		"id": "ph_06", "act": 1, "word": "blue", "phonics": "bl- /bl/",
		"prompt": "Choose the color word with the 'bl' consonant blend (สีน้ำเงิน):",
		"thaiMeaning": "สีน้ำเงิน",
		"choices": ["glue", "blue", "clue", "true"], "correct": 1,
		"strategyHint": "Say the lip sound /b/ smoothly blended into /l/.",
		"explanation": "blue blends 'b' + 'l' (/bluː/) meaning สีน้ำเงิน.",
		"audioCue": false
	},
	{
		"id": "ph_07", "act": 1, "word": "clock", "phonics": "cl- /kl/",
		"prompt": "Which item tells time and starts with 'cl' (นาฬิกา)?",
		"thaiMeaning": "นาฬิกา",
		"choices": ["block", "flock", "clock", "rock"], "correct": 2,
		"strategyHint": "Match the hard /k/ sound blended with /l/ before '-ock'.",
		"explanation": "clock starts with 'cl' (/klɒk/) meaning นาฬิกา.",
		"audioCue": false
	},
	{
		"id": "ph_08", "act": 1, "word": "flag", "phonics": "fl- /fl/",
		"prompt": "Pick the word starting with the 'fl' blend (ธงชาติ):",
		"thaiMeaning": "ธง",
		"choices": ["bag", "tag", "wag", "flag"], "correct": 3,
		"strategyHint": "Only one option starts with two consonants flowing together before '-ag'.",
		"explanation": "flag begins with 'fl' (/flæɡ/) meaning ธง.",
		"audioCue": false
	},
	{
		"id": "ph_09", "act": 1, "word": "green", "phonics": "gr- /ɡr/",
		"prompt": "Choose the leaf-color word with the 'gr' blend (สีเขียว):",
		"thaiMeaning": "สีเขียว",
		"choices": ["green", "queen", "seen", "screen"], "correct": 0,
		"strategyHint": "Look for a two-letter onset pairing G with R before the long '-ee' vowel.",
		"explanation": "green starts with 'gr' (/ɡriːn/) meaning สีเขียว.",
		"audioCue": false
	},
	{
		"id": "ph_10", "act": 1, "word": "train", "phonics": "tr- /tr/",
		"prompt": "Which vehicle runs on tracks and starts with 'tr' (รถไฟ)?",
		"thaiMeaning": "รถไฟ",
		"choices": ["rain", "train", "brain", "chain"], "correct": 1,
		"strategyHint": "Combine /t/ and /r/ ahead of the long vowel team 'ai'.",
		"explanation": "train blends 'tr' + 'ai' + 'n' (/treɪn/) meaning รถไฟ.",
		"audioCue": false
	},
	{
		"id": "ph_11", "act": 1, "word": "star", "phonics": "st- /st/",
		"prompt": "Find the night-sky word with the 'st' blend (ดวงดาว):",
		"thaiMeaning": "ดาว",
		"choices": ["car", "far", "star", "jar"], "correct": 2,
		"strategyHint": "Look for the hissing S blended straight into T before '-ar'.",
		"explanation": "star starts with 'st' (/stɑːr/) meaning ดาว.",
		"audioCue": false
	},
	{
		"id": "ph_12", "act": 1, "word": "bread", "phonics": "br- /br/",
		"prompt": "Pick the bakery food starting with the 'br' blend (ขนมปัง):",
		"thaiMeaning": "ขนมปัง",
		"choices": ["read", "head", "lead", "bread"], "correct": 3,
		"strategyHint": "Keep the voiced lip consonant plus R right in front of '-ead'.",
		"explanation": "bread uses 'br' (/bred/) with short /e/ meaning ขนมปัง.",
		"audioCue": false
	},
	{
		"id": "ph_13", "act": 1, "word": "crab", "phonics": "cr- /kr/",
		"prompt": "Which beach animal begins with the 'cr' blend (ปู)?",
		"thaiMeaning": "ปู",
		"choices": ["crab", "grab", "drab", "cab"], "correct": 0,
		"strategyHint": "Start with the hard C paired with R before '-ab'.",
		"explanation": "crab begins with 'cr' (/kræb/) meaning ปู.",
		"audioCue": false
	},
	{
		"id": "ph_14", "act": 1, "word": "spoon", "phonics": "sp- /sp/",
		"prompt": "Choose the utensil starting with the 'sp' blend (ช้อน):",
		"thaiMeaning": "ช้อน",
		"choices": ["moon", "spoon", "noon", "soon"], "correct": 1,
		"strategyHint": "Look for S combined with P before the double-O vowel team.",
		"explanation": "spoon uses 'sp' + 'oo' (/spuːn/) meaning ช้อน.",
		"audioCue": false
	},

	# ─── ACT 2: P.3–P.6 SIGHT WORDS & MEANING (14 items) ───
	{
		"id": "sw_01", "act": 2, "word": "always", "phonics": "sight",
		"prompt": "What does 'always' mean? (ฉันแปรงฟันทุกวัน...)",
		"thaiMeaning": "เสมอ / ตลอดเวลา",
		"choices": ["ไม่เคย", "เสมอ / ทุกครั้ง", "บางครั้ง", "พรุ่งนี้"], "correct": 1,
		"strategyHint": "Think about an action you do 100% of the time without skipping.",
		"explanation": "always = เสมอ / ตลอดเวลา (opposite of never).",
		"audioCue": true
	},
	{
		"id": "sw_02", "act": 2, "word": "because", "phonics": "sight",
		"prompt": "Which word explains a reason ('I stayed home ___ it rained')?",
		"thaiMeaning": "เพราะว่า",
		"choices": ["before", "because", "under", "across"], "correct": 1,
		"strategyHint": "Choose the connector that answers the question 'Why?'.",
		"explanation": "because = เพราะว่า, used to give a reason.",
		"audioCue": false
	},
	{
		"id": "sw_03", "act": 2, "word": "library", "phonics": "sight",
		"prompt": "Where do students borrow books quietly? ('library')",
		"thaiMeaning": "ห้องสมุด",
		"choices": ["โรงอาหาร", "สนามกีฬา", "ห้องสมุด", "โรงพยาบาล"], "correct": 2,
		"strategyHint": "It is a quiet school room filled with shelves of stories.",
		"explanation": "library = ห้องสมุด.",
		"audioCue": true
	},
	{
		"id": "sw_04", "act": 2, "word": "together", "phonics": "sight",
		"prompt": "We clean the classroom ___ as a team! (ด้วยกัน)",
		"thaiMeaning": "ด้วยกัน",
		"choices": ["alone", "never", "behind", "together"], "correct": 3,
		"strategyHint": "Pick the opposite of working by yourself.",
		"explanation": "together = ด้วยกัน / ร่วมกัน.",
		"audioCue": false
	},
	{
		"id": "sw_05", "act": 2, "word": "careful", "phonics": "sight",
		"prompt": "What does 'Be careful!' tell a friend crossing the road?",
		"thaiMeaning": "ระมัดระวัง",
		"choices": ["ระมัดระวัง", "รีบวิ่ง", "เสียงดัง", "ง่วงนอน"], "correct": 0,
		"strategyHint": "Notice the root word meaning attention plus '-ful'.",
		"explanation": "careful = ระมัดระวัง / รอบคอบ.",
		"audioCue": true
	},
	{
		"id": "sw_06", "act": 2, "word": "yesterday", "phonics": "sight",
		"prompt": "Which time word refers to the day before today?",
		"thaiMeaning": "เมื่อวานนี้",
		"choices": ["tomorrow", "yesterday", "tonight", "later"], "correct": 1,
		"strategyHint": "Eliminate words that point to the future.",
		"explanation": "yesterday = เมื่อวานนี้ (past time marker).",
		"audioCue": false
	},
	{
		"id": "sw_07", "act": 2, "word": "between", "phonics": "sight",
		"prompt": "The bridge sits ___ two tall mountains. (ระหว่าง)",
		"thaiMeaning": "ระหว่าง",
		"choices": ["above", "around", "between", "inside"], "correct": 2,
		"strategyHint": "Pick the preposition used specifically for a space separating two things.",
		"explanation": "between = ระหว่าง (two objects or people).",
		"audioCue": false
	},
	{
		"id": "sw_08", "act": 2, "word": "healthy", "phonics": "sight",
		"prompt": "Eating vegetables and drinking water keeps you ___.",
		"thaiMeaning": "สุขภาพดี / แข็งแรง",
		"choices": ["sleepy", "angry", "hungry", "healthy"], "correct": 3,
		"strategyHint": "Choose the positive adjective connected to strong body wellness.",
		"explanation": "healthy = สุขภาพดี / แข็งแรง.",
		"audioCue": false
	},
	{
		"id": "sw_09", "act": 2, "word": "enough", "phonics": "sight",
		"prompt": "What does 'enough' mean in Thai?",
		"thaiMeaning": "เพียงพอ",
		"choices": ["เพียงพอ", "น้อยเกินไป", "แพงมาก", "ไกลมาก"], "correct": 0,
		"strategyHint": "You have the exact right amount—no more is needed.",
		"explanation": "enough (/ɪˈnʌf/) = เพียงพอ.",
		"audioCue": true
	},
	{
		"id": "sw_10", "act": 2, "word": "important", "phonics": "sight",
		"prompt": "Washing hands before meals is very ___. (สำคัญ)",
		"thaiMeaning": "สำคัญ",
		"choices": ["noisy", "important", "heavy", "short"], "correct": 1,
		"strategyHint": "Pick the word describing something that matters greatly.",
		"explanation": "important = สำคัญ / จำเป็น.",
		"audioCue": false
	},
	{
		"id": "sw_11", "act": 2, "word": "recycle", "phonics": "sight",
		"prompt": "What does 'recycle' mean in Thai?",
		"thaiMeaning": "นำกลับมาใช้ใหม่ / รีไซเคิล",
		"choices": ["ทิ้งขยะ", "ตัดต้นไม้", "นำกลับมาแปรรูปใช้ใหม่", "ปิดไฟ"], "correct": 2,
		"strategyHint": "The prefix 're-' means 'again', just like a spinning circle.",
		"explanation": "recycle = นำกลับมาแปรรูปใช้ใหม่.",
		"audioCue": true
	},
	{
		"id": "sw_12", "act": 2, "word": "question", "phonics": "sight",
		"prompt": "Raise your hand if you have a ___ for the teacher.",
		"thaiMeaning": "คำถาม",
		"choices": ["blanket", "helmet", "pocket", "question"], "correct": 3,
		"strategyHint": "Look for the noun that ends with a '?' mark when written.",
		"explanation": "question = คำถาม.",
		"audioCue": false
	},
	{
		"id": "sw_13", "act": 2, "word": "different", "phonics": "sight",
		"prompt": "What is the meaning of 'different'?",
		"thaiMeaning": "แตกต่าง",
		"choices": ["แตกต่าง", "เหมือนกัน", "ว่างเปล่า", "ช้าลง"], "correct": 0,
		"strategyHint": "Think of two shapes or colors that do NOT match.",
		"explanation": "different = แตกต่าง (opposite of same).",
		"audioCue": true
	},
	{
		"id": "sw_14", "act": 2, "word": "brave", "phonics": "sight",
		"prompt": "The knight was ___ and entered the dark cave to save the village.",
		"thaiMeaning": "กล้าหาญ",
		"choices": ["shy", "brave", "lazy", "weak"], "correct": 1,
		"strategyHint": "Choose the trait of a hero who faces fear with courage.",
		"explanation": "brave = กล้าหาญ.",
		"audioCue": false
	},

	# ─── ACT 3: GRAMMAR & SENTENCE-BUILDING BOSS (14 items) ───
	{
		"id": "gr_01", "act": 3, "word": "an apple", "phonics": "article",
		"prompt": "Boss Rune: She eats ___ apple every morning.",
		"thaiMeaning": "การใช้ article an หน้าเสียงสระ",
		"choices": ["an", "a", "many", "two"], "correct": 0,
		"strategyHint": "Check whether the next singular noun starts with a vowel sound.",
		"explanation": "Use 'an' before singular nouns starting with a vowel sound (a, e, i, o, u).",
		"audioCue": false
	},
	{
		"id": "gr_02", "act": 3, "word": "goes", "phonics": "present",
		"prompt": "Boss Rune: Mali ___ to school by bicycle every day.",
		"thaiMeaning": "ประธานเอกพจน์เติม -es",
		"choices": ["go", "goes", "going", "gone"], "correct": 1,
		"strategyHint": "Match the singular third-person subject with the habitual present verb form.",
		"explanation": "With He/She/It (Mali), verbs ending in -o add -es in Present Simple.",
		"audioCue": false
	},
	{
		"id": "gr_03", "act": 3, "word": "are", "phonics": "be-verb",
		"prompt": "Boss Rune: The students ___ reading in the garden now.",
		"thaiMeaning": "ประธานพหูพจน์ใช้ are",
		"choices": ["is", "am", "are", "was"], "correct": 2,
		"strategyHint": "Check if the subject is singular or plural, and note the time clue 'now'.",
		"explanation": "Plural present subject 'The students' pairs with 'are' + V-ing.",
		"audioCue": false
	},
	{
		"id": "gr_04", "act": 3, "word": "played", "phonics": "past",
		"prompt": "Boss Rune: Yesterday we ___ football after class.",
		"thaiMeaning": "กริยาช่อง 2 เมื่อมี Yesterday",
		"choices": ["play", "plays", "playing", "played"], "correct": 3,
		"strategyHint": "Notice the time word at the start—choose the completed past form.",
		"explanation": "'Yesterday' signals Past Simple, so regular verb 'play' adds -ed.",
		"audioCue": false
	},
	{
		"id": "gr_05", "act": 3, "word": "children", "phonics": "plural",
		"prompt": "Boss Rune: Three ___ are playing near the big tree.",
		"thaiMeaning": "พหูพจน์เปลี่ยนรูป (irregular plural)",
		"choices": ["children", "childs", "child", "childes"], "correct": 0,
		"strategyHint": "Recall the irregular plural spelling—it does NOT just add -s.",
		"explanation": "The plural of 'child' is 'children' (irregular plural).",
		"audioCue": false
	},
	{
		"id": "gr_06", "act": 3, "word": "on", "phonics": "preposition",
		"prompt": "Boss Rune: My birthday party is ___ Sunday.",
		"thaiMeaning": "บุพบท on ใช้กับวัน",
		"choices": ["in", "on", "at", "to"], "correct": 1,
		"strategyHint": "Remember the triangle rule: months use one word, exact times another, days use a third.",
		"explanation": "Use 'on' with days of the week (on Sunday, on Monday).",
		"audioCue": false
	},
	{
		"id": "gr_07", "act": 3, "word": "at", "phonics": "preposition",
		"prompt": "Boss Rune: School starts ___ 8:30 a.m.",
		"thaiMeaning": "บุพบท at ใช้กับเวลาเฉพาะเจาะจง",
		"choices": ["in", "on", "at", "by"], "correct": 2,
		"strategyHint": "Pick the preposition used for precise clock times.",
		"explanation": "Use 'at' for specific clock times (at 8:30 a.m.).",
		"audioCue": false
	},
	{
		"id": "gr_08", "act": 3, "word": "taller", "phonics": "comparative",
		"prompt": "Boss Rune: A giraffe is ___ than a horse.",
		"thaiMeaning": "การเปรียบเทียบขั้นกว่า (comparative)",
		"choices": ["tall", "tallest", "more tall", "taller"], "correct": 3,
		"strategyHint": "The word 'than' tells you we are comparing two animals.",
		"explanation": "Short adjectives comparing two things take '-er' before 'than'.",
		"audioCue": false
	},
	{
		"id": "gr_09", "act": 3, "word": "Their", "phonics": "possessive",
		"prompt": "Boss Rune: ___ backpacks are hanging by the door.",
		"thaiMeaning": "คำแสดงความเป็นเจ้าของ (ของพวกเขา)",
		"choices": ["Their", "They", "Them", "There"], "correct": 0,
		"strategyHint": "We need the possessive word that shows who owns the backpacks.",
		"explanation": "'Their' shows ownership by a plural group (ของพวกเขา).",
		"audioCue": false
	},
	{
		"id": "gr_10", "act": 3, "word": "does not", "phonics": "negative",
		"prompt": "Boss Rune: He ___ like spicy soup.",
		"thaiMeaning": "ประโยคปฏิเสธประธานเอกพจน์",
		"choices": ["do not", "does not", "is not", "has not"], "correct": 1,
		"strategyHint": "Pair the singular subject with the matching helper verb before 'like'.",
		"explanation": "With He/She/It, Present Simple negative uses 'does not' (doesn't) + V1.",
		"audioCue": false
	},
	{
		"id": "gr_11", "act": 3, "word": "went", "phonics": "past",
		"prompt": "Boss Rune: Last week my family ___ to Chiang Mai.",
		"thaiMeaning": "กริยาช่อง 2 ของ go",
		"choices": ["go", "goes", "went", "going"], "correct": 2,
		"strategyHint": "'Last week' requires the irregular past tense of travel/go.",
		"explanation": "'went' is the Past Simple form of 'go'.",
		"audioCue": false
	},
	{
		"id": "gr_12", "act": 3, "word": "have", "phonics": "be-have",
		"prompt": "Boss Rune: Do you ___ a blue pencil?",
		"thaiMeaning": "หลัง Do/Does ใช้กริยาช่อง 1 (base form)",
		"choices": ["has", "had", "having", "have"], "correct": 3,
		"strategyHint": "When a question starts with 'Do', keep the main verb in base form.",
		"explanation": "After auxiliary 'Do/Does', always use the base verb 'have'.",
		"audioCue": false
	},
	{
		"id": "gr_13", "act": 3, "word": "biggest", "phonics": "superlative",
		"prompt": "Boss Rune: The blue whale is the ___ animal in the sea.",
		"thaiMeaning": "การเปรียบเทียบขั้นสุด (superlative)",
		"choices": ["biggest", "big", "bigger", "more big"], "correct": 0,
		"strategyHint": "The word 'the' before the blank signals number-one out of all animals.",
		"explanation": "Use '-est' (with doubled consonant: big → biggest) after 'the' for superlative.",
		"audioCue": false
	},
	{
		"id": "gr_14", "act": 3, "word": "would like", "phonics": "polite",
		"prompt": "Boss Rune: I ___ some orange juice, please.",
		"thaiMeaning": "ประโยคขออย่างสุภาพ",
		"choices": ["wanting", "would like", "likes", "am like"], "correct": 1,
		"strategyHint": "Pick the polite phrase that matches 'please' when ordering a drink.",
		"explanation": "'I would like ... please' is the polite way to request food or drink.",
		"audioCue": false
	},
]

var rng := RandomNumberGenerator.new()
var current_seed: int = 1337
var mode_name: String = "normal"

var score: int = 0
var correct_count: int = 0
var wrong_count: int = 0
var streak: int = 0
var best_streak: int = 0
var hp: int = MAX_HP
var max_hp: int = MAX_HP

var current_act: int = 1
var room_index: int = 0 # 0..TOTAL_ROOMS-1
var boss_hp: int = BOSS_MAX_HP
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

func start_new_round(seed_val: int = 1337, mode_opt: String = "normal") -> void:
	current_seed = sanitize_seed(seed_val)
	mode_name = mode_opt if not mode_opt.is_empty() else "normal"
	rng = RandomNumberGenerator.new()
	rng.seed = current_seed

	score = 0
	correct_count = 0
	wrong_count = 0
	streak = 0
	best_streak = 0
	hp = MAX_HP
	max_hp = MAX_HP
	current_act = 1
	room_index = 0
	boss_hp = BOSS_MAX_HP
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
	# Deterministic Fisher-Yates shuffle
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

func get_act_for_room(idx: int) -> int:
	if idx < ROOMS_PER_ACT:
		return 1
	if idx < ROOMS_PER_ACT * 2:
		return 2
	return 3

func get_stage_name() -> String:
	var act: int = current_act
	if act == 1:
		return "Act 1 (%d/%d): Whispering Crypt — Phonics" % [mini(room_index + 1, ROOMS_PER_ACT), ROOMS_PER_ACT]
	if act == 2:
		return "Act 2 (%d/%d): Library Vault — Sight Words" % [mini(room_index - ROOMS_PER_ACT + 1, ROOMS_PER_ACT), ROOMS_PER_ACT]
	return "Act 3: Grammar Boss Citadel (HP %d/%d)" % [maxi(0, boss_hp), BOSS_MAX_HP]

func draw_next_question() -> Dictionary:
	current_act = get_act_for_room(room_index)
	# Solo/Practice mastery re-queue pops missed items with non-spoiling strategy hints.
	# Strictly DISABLED in competitive 'online' mode so both players share identical seed order!
	if not is_competitive() and not mistake_queue.is_empty() and room_index > 0:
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

func submit_answer(choice_idx: int) -> Dictionary:
	if _active_question.is_empty() or game_over:
		return {"ok": false, "correct": false, "gameOver": game_over, "wonAll": won_all}

	var expected: int = int(_active_question["correct"])
	var choices: Array = _active_question["choices"]
	var correct_label: String = str(choices[expected])
	var is_correct: bool = (choice_idx == expected)
	var explanation: String = str(_active_question.get("explanation", ""))
	var word_en: String = str(_active_question.get("word", correct_label))
	var meaning_th: String = str(_active_question.get("thaiMeaning", ""))
	var hint_text: String = str(_active_question.get("strategyHint", ""))
	var act_at_pick: int = current_act
	var points: int = 0
	var boss_damaged: bool = false

	if is_correct:
		correct_count += 1
		streak += 1
		best_streak = maxi(best_streak, streak)
		points = 100 + mini(streak - 1, 5) * 20 + (50 if act_at_pick == 3 else 0)
		score += points
		if act_at_pick == 3:
			boss_hp = maxi(0, boss_hp - 1)
			boss_damaged = true
		room_index += 1
		if boss_hp <= 0 or room_index >= TOTAL_ROOMS:
			won_all = true
			game_over = true
			round_active = false
	else:
		wrong_count += 1
		streak = 0
		hp = maxi(0, hp - 1)
		# Mastery re-queue strictly disabled in competitive 'online' mode
		if not is_competitive():
			var retry_copy: Dictionary = _active_question.duplicate(true)
			mistake_queue.append(retry_copy)
		if hp <= 0:
			game_over = true
			round_active = false

	state_changed.emit()
	if game_over:
		_emit_round_finished(won_all)
	return {
		"ok": true,
		"correct": is_correct,
		"points": points,
		"correctAnswer": correct_label,
		"word": word_en,
		"thaiMeaning": meaning_th,
		"strategyHint": hint_text,
		"explanation": explanation,
		"bossDamaged": boss_damaged,
		"bossHp": boss_hp,
		"hp": hp,
		"score": score,
		"gameOver": game_over,
		"wonAll": won_all,
		"wasReview": _active_is_review,
	}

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
		if str(item.get("strategyHint", "")).strip_edges().is_empty():
			errors.append("Item %s missing strategyHint" % item_id)
		if str(item.get("explanation", "")).strip_edges().is_empty():
			errors.append("Item %s missing explanation" % item_id)
		if str(item.get("word", "")).strip_edges().is_empty():
			errors.append("Item %s missing word" % item_id)
		if str(item.get("phonics", "")).strip_edges().is_empty():
			errors.append("Item %s missing phonics" % item_id)
		if str(item.get("thaiMeaning", "")).strip_edges().is_empty():
			errors.append("Item %s missing thaiMeaning" % item_id)

	if CURRICULUM_BANK.size() < 36:
		errors.append("Bank size %d < 36" % CURRICULUM_BANK.size())
	for a: int in [1, 2, 3]:
		if int(act_counts[a]) < 10:
			errors.append("Act %d has too few items: %d" % [a, int(act_counts[a])])

	return {"valid": errors.is_empty(), "count": CURRICULUM_BANK.size(), "act_counts": act_counts, "errors": errors}

func _emit_round_finished(p_won: bool) -> void:
	if _round_finished_emitted:
		return
	_round_finished_emitted = true
	round_finished.emit(p_won)
