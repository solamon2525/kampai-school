extends Node
## Data-Driven Content Registry for Math Runner (Kampai Godot 4.4.1).
## Loads and validates all 7 JSON data packs under res://data/*.json using
## JSON.new().parse() to avoid stderr spam on malformed payloads.

const DATA_FILES: Dictionary = {
	"heroes": "res://data/heroes.json",
	"biomes": "res://data/biomes.json",
	"obstacles": "res://data/obstacles.json",
	"bosses": "res://data/bosses.json",
	"powerups": "res://data/powerups.json",
	"curriculum_packs": "res://data/curriculum_packs.json",
	"upgrades": "res://data/upgrades.json",
}

const EXPECTED_COUNTS: Dictionary = {
	"heroes": 6,
	"biomes": 6,
	"obstacles": 12,
	"bosses": 6,
	"powerups": 7,
	"synergies": 4,
	"curriculum_packs": 4,
	"upgrades": 6,
}

var heroes: Dictionary = {}
var hero_order: Array[String] = []
var biomes: Dictionary = {}
var biome_order: Array[String] = []
var obstacles: Dictionary = {}
var obstacle_order: Array[String] = []
var bosses: Dictionary = {}
var boss_order: Array[String] = []
var powerups: Dictionary = {}
var powerup_order: Array[String] = []
var synergies: Dictionary = {}
var synergy_order: Array[String] = []
var _synergy_by_op: Dictionary = {}
var curriculum_packs: Dictionary = {}
var curriculum_pack_order: Array[String] = []
var upgrades: Dictionary = {}
var upgrade_order: Array[String] = []

var _load_errors: Array[String] = []
var _loaded: bool = false

func _ready() -> void:
	ensure_loaded()

func ensure_loaded() -> void:
	if _loaded:
		return
	_loaded = true
	_load_errors.clear()
	_load_pack("heroes", heroes, hero_order)
	_load_pack("biomes", biomes, biome_order)
	_load_pack("obstacles", obstacles, obstacle_order)
	_load_pack("bosses", bosses, boss_order)
	var pw_root: Dictionary = _load_pack("powerups", powerups, powerup_order)
	_parse_array_into(pw_root, "synergies", synergies, synergy_order)
	_rebuild_synergy_op_index()
	_load_pack("curriculum_packs", curriculum_packs, curriculum_pack_order)
	_load_pack("upgrades", upgrades, upgrade_order)
	_validate_schemas_and_refs()

func reload() -> void:
	_loaded = false
	ensure_loaded()

func _rebuild_synergy_op_index() -> void:
	_synergy_by_op.clear()
	for syn_id: String in synergy_order:
		var syn: Dictionary = synergies[syn_id] as Dictionary
		var op: String = _normalize_op(str(syn.get("op", "")))
		if not op.is_empty():
			_synergy_by_op[op] = syn_id

static func _normalize_op(op: String) -> String:
	var s: String = op.strip_edges()
	if s == "−" or s == "–":
		return "-"
	if s == "*" or s == "x" or s == "X":
		return "×"
	if s == "/":
		return "÷"
	return s

func parse_pack_json(pack_key: String, raw_text: String) -> Dictionary:
	var dict_out: Dictionary = {}
	var order_out: Array[String] = []
	var errs: Array[String] = []
	var json := JSON.new()
	var err: Error = json.parse(raw_text)
	if err != OK:
		errs.append("%s: JSON parse error line %d: %s" % [pack_key, json.get_error_line(), json.get_error_message()])
		return {"ok": false, "errors": errs, "dict": dict_out, "order": order_out, "root": {}}
	var parsed: Variant = json.data
	if typeof(parsed) != TYPE_DICTIONARY:
		errs.append("%s: root must be a JSON object" % pack_key)
		return {"ok": false, "errors": errs, "dict": dict_out, "order": order_out, "root": {}}
	var root_dict: Dictionary = parsed as Dictionary
	errs.append_array(_extract_entries(root_dict, pack_key, dict_out, order_out))
	return {
		"ok": errs.is_empty(),
		"errors": errs,
		"dict": dict_out,
		"order": order_out,
		"root": root_dict,
	}

func _extract_entries(root_dict: Dictionary, array_key: String, target_dict: Dictionary, target_order: Array[String]) -> Array[String]:
	var errs: Array[String] = []
	target_dict.clear()
	target_order.clear()
	var entries_raw: Variant = root_dict.get(array_key, null)
	if typeof(entries_raw) != TYPE_ARRAY:
		errs.append("%s: expected array under key '%s'" % [array_key, array_key])
		return errs
	for item_v: Variant in (entries_raw as Array):
		if typeof(item_v) != TYPE_DICTIONARY:
			errs.append("%s: non-dictionary entry" % array_key)
			continue
		var entry: Dictionary = item_v as Dictionary
		var raw_id: Variant = entry.get("id", null)
		if typeof(raw_id) != TYPE_STRING:
			errs.append("%s: entry id must be a non-null string" % array_key)
			continue
		var entry_id: String = (raw_id as String).strip_edges()
		if entry_id.is_empty():
			errs.append("%s: entry missing id" % array_key)
			continue
		if target_dict.has(entry_id):
			errs.append("%s: duplicate id '%s'" % [array_key, entry_id])
			continue
		target_dict[entry_id] = entry.duplicate(true)
		target_order.append(entry_id)
	return errs

func _parse_array_into(root_dict: Dictionary, array_key: String, target_dict: Dictionary, target_order: Array[String]) -> void:
	if root_dict.is_empty():
		target_dict.clear()
		target_order.clear()
		return
	var errs: Array[String] = _extract_entries(root_dict, array_key, target_dict, target_order)
	_load_errors.append_array(errs)

func _load_pack(pack_key: String, target_dict: Dictionary, target_order: Array[String]) -> Dictionary:
	target_dict.clear()
	target_order.clear()
	var path: String = str(DATA_FILES.get(pack_key, ""))
	if path.is_empty() or not FileAccess.file_exists(path):
		_load_errors.append("%s: missing data pack %s" % [pack_key, path])
		return {}
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		_load_errors.append("%s: cannot open %s" % [pack_key, path])
		return {}
	var raw_text: String = f.get_as_text()
	f.close()
	var parsed: Dictionary = parse_pack_json(pack_key, raw_text)
	var errs: Array = parsed.get("errors", []) as Array
	for e: Variant in errs:
		_load_errors.append(str(e))
	var d: Dictionary = parsed.get("dict", {}) as Dictionary
	var ord: Array = parsed.get("order", []) as Array
	for k: Variant in ord:
		var ks: String = str(k)
		target_dict[ks] = d[ks]
		target_order.append(ks)
	return parsed.get("root", {}) as Dictionary

func _validate_schemas_and_refs() -> void:
	var counts: Dictionary = {
		"heroes": hero_order.size(),
		"biomes": biome_order.size(),
		"obstacles": obstacle_order.size(),
		"bosses": boss_order.size(),
		"powerups": powerup_order.size(),
		"synergies": synergy_order.size(),
		"curriculum_packs": curriculum_pack_order.size(),
		"upgrades": upgrade_order.size(),
	}
	for k: String in EXPECTED_COUNTS.keys():
		var expected: int = int(EXPECTED_COUNTS[k])
		var got: int = int(counts.get(k, 0))
		if got != expected:
			_load_errors.append("%s: expected %d entries, got %d" % [k, expected, got])

	for bid: String in biome_order:
		var b: Dictionary = biomes[bid] as Dictionary
		var boss_id: String = str(b.get("boss_id", ""))
		if not bosses.has(boss_id):
			_load_errors.append("biomes.%s: unknown boss_id '%s'" % [bid, boss_id])
		var h_list: Variant = b.get("hazards", [])
		if typeof(h_list) == TYPE_ARRAY:
			for h_id_v: Variant in (h_list as Array):
				var h_id: String = str(h_id_v)
				if not obstacles.has(h_id):
					_load_errors.append("biomes.%s: unknown hazard '%s'" % [bid, h_id])

	for oid: String in obstacle_order:
		var o: Dictionary = obstacles[oid] as Dictionary
		var ob_biome: String = str(o.get("biome_id", ""))
		if not biomes.has(ob_biome):
			_load_errors.append("obstacles.%s: unknown biome_id '%s'" % [oid, ob_biome])

	for boss_id: String in boss_order:
		var bs: Dictionary = bosses[boss_id] as Dictionary
		var bb: String = str(bs.get("biome_id", ""))
		if not biomes.has(bb):
			_load_errors.append("bosses.%s: unknown biome_id '%s'" % [boss_id, bb])
		if float(bs.get("telegraph_sec", 0.0)) < 1.2:
			_load_errors.append("bosses.%s: telegraph_sec must be >= 1.2" % boss_id)

func validate_all() -> Dictionary:
	ensure_loaded()
	return {
		"ok": _load_errors.is_empty(),
		"errors": _load_errors.duplicate(),
	}

func _get_entry(source: Dictionary, id: String) -> Dictionary:
	ensure_loaded()
	if not source.has(id):
		return {}
	return (source[id] as Dictionary).duplicate(true)

func get_hero(id: String) -> Dictionary:
	return _get_entry(heroes, id)

func get_biome(id: String) -> Dictionary:
	return _get_entry(biomes, id)

func get_biome_by_index(idx: int) -> Dictionary:
	ensure_loaded()
	for bid: String in biome_order:
		var b: Dictionary = biomes[bid] as Dictionary
		if int(b.get("index", -1)) == idx:
			return b.duplicate(true)
	return {}

func get_obstacle(id: String) -> Dictionary:
	return _get_entry(obstacles, id)

func get_obstacles_for_biome(biome_id: String) -> Array[Dictionary]:
	ensure_loaded()
	var out: Array[Dictionary] = []
	for oid: String in obstacle_order:
		var o: Dictionary = obstacles[oid] as Dictionary
		if str(o.get("biome_id", "")) == biome_id:
			out.append(o.duplicate(true))
	return out

func get_boss(id: String) -> Dictionary:
	return _get_entry(bosses, id)

func get_boss_for_biome(biome_id: String) -> Dictionary:
	ensure_loaded()
	for bid: String in boss_order:
		var bs: Dictionary = bosses[bid] as Dictionary
		if str(bs.get("biome_id", "")) == biome_id:
			return bs.duplicate(true)
	return {}

func get_powerup(id: String) -> Dictionary:
	return _get_entry(powerups, id)

func get_synergy_for_op(op: String) -> Dictionary:
	ensure_loaded()
	var norm: String = _normalize_op(op)
	if not _synergy_by_op.has(norm):
		return {}
	var syn_id: String = str(_synergy_by_op[norm])
	return _get_entry(synergies, syn_id)

func get_curriculum_pack(id: String) -> Dictionary:
	return _get_entry(curriculum_packs, id)

func get_upgrade(id: String) -> Dictionary:
	return _get_entry(upgrades, id)
