extends Node
## Data-Driven Content Registry for Shining Math Soul v1.0.
## Loads all 9 JSON registries under res://data/.

var classes: Dictionary = {}
var class_order: Array[String] = []
var palettes: Dictionary = {}
var palette_order: Array[String] = []
var souls: Dictionary = {}
var soul_order: Array[String] = []
var monsters: Dictionary = {}
var monster_order: Array[String] = []
var bosses: Dictionary = {}
var dungeons: Dictionary = {}
var dungeon_order: Array[String] = []
var equipment: Dictionary = {}
var ores: Dictionary = {}
var ore_order: Array[String] = []
var ore_tiers: Array = []
var ore_recipes: Array = []
var colosseum_ranks: Array = []
var colosseum_duration_sec: float = 90.0
var skills: Dictionary = {}
var skill_order: Array[String] = []
var passives: Dictionary = {}
var passive_order: Array[String] = []
var loaded_ok: bool = false

func _ready() -> void:
	reload_all()

func _load_json(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		push_error("ContentRegistry: missing file " + path)
		return {}
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		return {}
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		push_error("ContentRegistry: invalid JSON root in " + path)
		return {}
	return parsed as Dictionary

func reload_all() -> bool:
	classes.clear()
	class_order.clear()
	palettes.clear()
	palette_order.clear()
	souls.clear()
	soul_order.clear()
	monsters.clear()
	monster_order.clear()
	bosses.clear()
	dungeons.clear()
	dungeon_order.clear()
	equipment.clear()
	ores.clear()
	ore_order.clear()
	ore_tiers.clear()
	ore_recipes.clear()
	colosseum_ranks.clear()
	skills.clear()
	skill_order.clear()
	passives.clear()
	passive_order.clear()

	var c_raw: Dictionary = _load_json("res://data/classes.json")
	for p: Variant in c_raw.get("palettes", []):
		if p is Dictionary and p.has("id"):
			var pid: String = str(p["id"])
			palettes[pid] = p
			palette_order.append(pid)
	for c: Variant in c_raw.get("classes", []):
		if c is Dictionary and c.has("id"):
			var cid: String = str(c["id"])
			classes[cid] = c
			class_order.append(cid)

	var s_raw: Dictionary = _load_json("res://data/souls.json")
	for s: Variant in s_raw.get("souls", []):
		if s is Dictionary and s.has("id"):
			var sid: String = str(s["id"])
			souls[sid] = s
			soul_order.append(sid)

	var m_raw: Dictionary = _load_json("res://data/monsters.json")
	for m: Variant in m_raw.get("monsters", []):
		if m is Dictionary and m.has("id"):
			var mid: String = str(m["id"])
			monsters[mid] = m
			monster_order.append(mid)

	var b_raw: Dictionary = _load_json("res://data/bosses.json")
	for b: Variant in b_raw.get("bosses", []):
		if b is Dictionary and b.has("id"):
			bosses[str(b["id"])] = b

	var d_raw: Dictionary = _load_json("res://data/dungeons.json")
	for d: Variant in d_raw.get("dungeons", []):
		if d is Dictionary and d.has("id"):
			var did: String = str(d["id"])
			dungeons[did] = d
			dungeon_order.append(did)

	equipment = _load_json("res://data/equipment.json")

	var o_raw: Dictionary = _load_json("res://data/ores.json")
	for o: Variant in o_raw.get("ores", []):
		if o is Dictionary and o.has("id"):
			var oid: String = str(o["id"])
			ores[oid] = o
			ore_order.append(oid)
	ore_tiers = o_raw.get("grade_tiers", [])
	ore_recipes = o_raw.get("secret_recipes", [])

	var col_raw: Dictionary = _load_json("res://data/colosseum.json")
	colosseum_duration_sec = float(col_raw.get("duration_sec", 90.0))
	colosseum_ranks = col_raw.get("ranks", [])

	var sk_raw: Dictionary = _load_json("res://data/weapons_skills.json")
	for sk: Variant in sk_raw.get("skills", []):
		if sk is Dictionary and sk.has("id"):
			var skid: String = str(sk["id"])
			skills[skid] = sk
			skill_order.append(skid)
	for pa: Variant in sk_raw.get("passives", []):
		if pa is Dictionary and pa.has("id"):
			var paid: String = str(pa["id"])
			passives[paid] = pa
			passive_order.append(paid)

	loaded_ok = (
		classes.size() >= 8
		and palettes.size() >= 8
		and souls.size() >= 6
		and monsters.size() >= 24
		and bosses.size() >= 7
		and dungeons.size() >= 6
		and ores.size() >= 5
		and colosseum_ranks.size() >= 10
		and skills.size() >= 8
		and passives.size() >= 4
	)
	return loaded_ok

func get_class_def(cid: String) -> Dictionary:
	return classes.get(cid, classes.get("warrior", {}))

func get_palette_def(pid: String) -> Dictionary:
	return palettes.get(pid, palettes.get("royal_blue", {}))

func get_soul_def(sid: String) -> Dictionary:
	return souls.get(sid, souls.get("flame_dragon", {}))

func get_monster_def(mid: String) -> Dictionary:
	return monsters.get(mid, monsters.get("goblin_scout", {}))

func get_boss_def(bid: String) -> Dictionary:
	return bosses.get(bid, bosses.get("boss_gobovich", {}))

func get_dungeon_def(did: String) -> Dictionary:
	return dungeons.get(did, dungeons.get("goblin_fort", {}))

func get_monsters_for_dungeon(did: String) -> Array[String]:
	var out: Array[String] = []
	for mid: String in monster_order:
		var m: Dictionary = monsters[mid]
		var list: Array = m.get("dungeons", [])
		if list.has(did):
			out.append(mid)
	if out.is_empty():
		out.append("goblin_scout")
	return out

func get_colosseum_rank(rank_num: int) -> Dictionary:
	var idx: int = clampi(rank_num - 1, 0, max(0, colosseum_ranks.size() - 1))
	if colosseum_ranks.is_empty():
		return {}
	return colosseum_ranks[idx]
