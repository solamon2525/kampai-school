extends Node
## Data-Driven Content Registry for Math Survivors v5.0+.
## Loads and validates all JSON registries under res://data/ so new monsters,
## bosses, affixes, relics, weapons, biomes, events, and seasons plug in cleanly.

const DATA_FILES: Dictionary = {
	"monsters": "res://data/monsters.json",
	"bosses": "res://data/bosses.json",
	"affixes": "res://data/affixes.json",
	"relics": "res://data/relics.json",
	"biomes": "res://data/biomes.json",
	"weapons": "res://data/weapons.json",
	"events": "res://data/events.json",
	"seasons": "res://data/seasons.json",
}

var monsters: Dictionary = {}
var monster_order: Array[String] = []
var bosses: Dictionary = {}
var boss_order: Array[String] = []
var affixes: Dictionary = {}
var affix_order: Array[String] = []
var relics: Dictionary = {}
var relic_order: Array[String] = []
var biomes: Dictionary = {}
var biome_order: Array[String] = []
var weapons: Dictionary = {}
var weapon_order: Array[String] = []
var passives: Dictionary = {}
var events: Dictionary = {}
var event_order: Array[String] = []
var seasons: Dictionary = {}
var active_season_id: String = "default"
var _loaded: bool = false

func _ready() -> void:
	ensure_loaded()

func ensure_loaded() -> void:
	if _loaded:
		return
	_loaded = true
	_load_monsters()
	_load_bosses()
	_load_affixes()
	_load_relics()
	_load_biomes()
	_load_weapons()
	_load_events()
	_load_seasons()

func _read_json(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		push_error("[ContentRegistry] Missing data file: " + path)
		return {}
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		push_error("[ContentRegistry] Cannot open: " + path)
		return {}
	var txt: String = f.get_as_text()
	f.close()
	var parsed: Variant = JSON.parse_string(txt)
	if typeof(parsed) != TYPE_DICTIONARY:
		push_error("[ContentRegistry] Invalid JSON root in: " + path)
		return {}
	return parsed as Dictionary

func _load_monsters() -> void:
	monsters.clear()
	monster_order.clear()
	var root_d: Dictionary = _read_json(str(DATA_FILES["monsters"]))
	var arr: Array = root_d.get("monsters", []) as Array
	for item_v: Variant in arr:
		if typeof(item_v) != TYPE_DICTIONARY:
			continue
		var d: Dictionary = item_v as Dictionary
		var id: String = str(d.get("id", ""))
		if id.is_empty():
			continue
		monsters[id] = d
		monster_order.append(id)

func _load_bosses() -> void:
	bosses.clear()
	boss_order.clear()
	var root_d: Dictionary = _read_json(str(DATA_FILES["bosses"]))
	var arr: Array = root_d.get("bosses", []) as Array
	for item_v: Variant in arr:
		if typeof(item_v) != TYPE_DICTIONARY:
			continue
		var d: Dictionary = item_v as Dictionary
		var id: String = str(d.get("id", ""))
		if id.is_empty():
			continue
		bosses[id] = d
		boss_order.append(id)

func _load_affixes() -> void:
	affixes.clear()
	affix_order.clear()
	var root_d: Dictionary = _read_json(str(DATA_FILES["affixes"]))
	var arr: Array = root_d.get("affixes", []) as Array
	for item_v: Variant in arr:
		if typeof(item_v) != TYPE_DICTIONARY:
			continue
		var d: Dictionary = item_v as Dictionary
		var id: String = str(d.get("id", ""))
		if id.is_empty():
			continue
		affixes[id] = d
		affix_order.append(id)

func _load_relics() -> void:
	relics.clear()
	relic_order.clear()
	var root_d: Dictionary = _read_json(str(DATA_FILES["relics"]))
	var arr: Array = root_d.get("relics", []) as Array
	for item_v: Variant in arr:
		if typeof(item_v) != TYPE_DICTIONARY:
			continue
		var d: Dictionary = item_v as Dictionary
		var id: String = str(d.get("id", ""))
		if id.is_empty():
			continue
		relics[id] = d
		relic_order.append(id)

func _load_biomes() -> void:
	biomes.clear()
	biome_order.clear()
	var root_d: Dictionary = _read_json(str(DATA_FILES["biomes"]))
	var arr: Array = root_d.get("biomes", []) as Array
	for item_v: Variant in arr:
		if typeof(item_v) != TYPE_DICTIONARY:
			continue
		var d: Dictionary = item_v as Dictionary
		var id: String = str(d.get("id", ""))
		if id.is_empty():
			continue
		biomes[id] = d
		biome_order.append(id)

func _load_weapons() -> void:
	weapons.clear()
	weapon_order.clear()
	passives.clear()
	var root_d: Dictionary = _read_json(str(DATA_FILES["weapons"]))
	var arr: Array = root_d.get("weapons", []) as Array
	for item_v: Variant in arr:
		if typeof(item_v) != TYPE_DICTIONARY:
			continue
		var d: Dictionary = item_v as Dictionary
		var id: String = str(d.get("id", ""))
		if id.is_empty():
			continue
		weapons[id] = d
		weapon_order.append(id)
	var p_arr: Array = root_d.get("passives", []) as Array
	for pv_v: Variant in p_arr:
		if typeof(pv_v) != TYPE_DICTIONARY:
			continue
		var pd: Dictionary = pv_v as Dictionary
		var pid: String = str(pd.get("id", ""))
		if not pid.is_empty():
			passives[pid] = pd

func _load_events() -> void:
	events.clear()
	event_order.clear()
	var root_d: Dictionary = _read_json(str(DATA_FILES["events"]))
	var arr: Array = root_d.get("events", []) as Array
	for item_v: Variant in arr:
		if typeof(item_v) != TYPE_DICTIONARY:
			continue
		var d: Dictionary = item_v as Dictionary
		var id: String = str(d.get("id", ""))
		if id.is_empty():
			continue
		events[id] = d
		event_order.append(id)

func _load_seasons() -> void:
	seasons.clear()
	var root_d: Dictionary = _read_json(str(DATA_FILES["seasons"]))
	active_season_id = str(root_d.get("active_season", "default"))
	var arr: Array = root_d.get("seasons", []) as Array
	for item_v: Variant in arr:
		if typeof(item_v) != TYPE_DICTIONARY:
			continue
		var d: Dictionary = item_v as Dictionary
		var id: String = str(d.get("id", ""))
		if not id.is_empty():
			seasons[id] = d

func get_monster(id: String) -> Dictionary:
	ensure_loaded()
	if monsters.has(id):
		return monsters[id] as Dictionary
	return monsters.get("slime", {}) as Dictionary

func get_monsters_for_act(act_num: int) -> Array[Dictionary]:
	ensure_loaded()
	var out: Array[Dictionary] = []
	var eff_act: int = clampi(act_num, 1, 3)
	for id: String in monster_order:
		var d: Dictionary = monsters[id] as Dictionary
		var wt: float = float(d.get("weight", 0.0))
		if wt <= 0.0:
			continue
		var acts_arr: Array = d.get("acts", [1, 2, 3]) as Array
		for a_v: Variant in acts_arr:
			if int(a_v) == eff_act:
				out.append(d)
				break
	return out

func get_boss(id: String) -> Dictionary:
	ensure_loaded()
	if bosses.has(id):
		return bosses[id] as Dictionary
	return bosses.get("boss_slime_king", {}) as Dictionary

func get_boss_for_act(act_num: int) -> Dictionary:
	ensure_loaded()
	for id: String in boss_order:
		var b: Dictionary = bosses[id] as Dictionary
		if int(b.get("act", 1)) == act_num:
			return b
	return get_boss("boss_infinity_warden")

func get_affix(id: String) -> Dictionary:
	ensure_loaded()
	return affixes.get(id, {}) as Dictionary

func get_relic(id: String) -> Dictionary:
	ensure_loaded()
	return relics.get(id, {}) as Dictionary

func get_biome(id: String) -> Dictionary:
	ensure_loaded()
	if biomes.has(id):
		return biomes[id] as Dictionary
	return biomes.get("arcane_temple", {}) as Dictionary

func get_weapon(id: String) -> Dictionary:
	ensure_loaded()
	return weapons.get(id, {}) as Dictionary

func get_event(id: String) -> Dictionary:
	ensure_loaded()
	return events.get(id, {}) as Dictionary

func get_active_season() -> Dictionary:
	ensure_loaded()
	return seasons.get(active_season_id, seasons.get("default", {})) as Dictionary

func validate_all() -> Dictionary:
	ensure_loaded()
	var errs: Array[String] = []
	if monsters.size() < 24:
		errs.append("Expected >= 24 monsters, got %d" % monsters.size())
	if bosses.size() < 4:
		errs.append("Expected >= 4 bosses, got %d" % bosses.size())
	if affixes.size() < 6:
		errs.append("Expected >= 6 affixes, got %d" % affixes.size())
	if relics.size() < 15:
		errs.append("Expected >= 15 relics, got %d" % relics.size())
	if biomes.size() < 4:
		errs.append("Expected >= 4 biomes, got %d" % biomes.size())
	if weapons.size() < 8:
		errs.append("Expected >= 8 weapons, got %d" % weapons.size())
	if events.size() < 4:
		errs.append("Expected >= 4 events, got %d" % events.size())
	for mid: String in monster_order:
		var m: Dictionary = monsters[mid] as Dictionary
		var frames: Array = m.get("frames", []) as Array
		if frames.size() < 2:
			errs.append("Monster %s missing 2 frames" % mid)
	for bid: String in boss_order:
		var b: Dictionary = bosses[bid] as Dictionary
		var frames2: Array = b.get("frames", []) as Array
		if frames2.size() < 2:
			errs.append("Boss %s missing 2 frames" % bid)
	return {"ok": errs.is_empty(), "errors": errs}
