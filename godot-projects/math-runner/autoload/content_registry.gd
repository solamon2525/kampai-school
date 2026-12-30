extends Node
## Data-Driven Content Registry for Math Runner (Kampai Godot 4.4.1).
## Gracefully loads optional JSON data packs under res://data/*.json in M1
## and exposes typed getters + validation for M2 content packs.

const DATA_FILES: Dictionary = {
	"heroes": "res://data/heroes.json",
	"biomes": "res://data/biomes.json",
	"bosses": "res://data/bosses.json",
	"obstacles": "res://data/obstacles.json",
	"powerups": "res://data/powerups.json",
}

var heroes: Dictionary = {}
var hero_order: Array[String] = []
var biomes: Dictionary = {}
var biome_order: Array[String] = []
var bosses: Dictionary = {}
var boss_order: Array[String] = []
var obstacles: Dictionary = {}
var obstacle_order: Array[String] = []
var powerups: Dictionary = {}
var powerup_order: Array[String] = []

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
	_load_pack("bosses", bosses, boss_order)
	_load_pack("obstacles", obstacles, obstacle_order)
	_load_pack("powerups", powerups, powerup_order)

func reload() -> void:
	_loaded = false
	ensure_loaded()

func _load_pack(pack_key: String, target_dict: Dictionary, target_order: Array[String]) -> void:
	target_dict.clear()
	target_order.clear()
	var path: String = str(DATA_FILES.get(pack_key, ""))
	if path.is_empty() or not FileAccess.file_exists(path):
		# Optional in M1 — missing pack stays cleanly empty with zero warnings.
		return
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		_load_errors.append("%s: cannot open %s" % [pack_key, path])
		return
	var raw_text: String = f.get_as_text()
	f.close()
	var parsed: Variant = JSON.parse_string(raw_text)
	if typeof(parsed) != TYPE_DICTIONARY:
		_load_errors.append("%s: invalid JSON root in %s" % [pack_key, path])
		return
	var root_dict: Dictionary = parsed as Dictionary
	var entries: Variant = root_dict.get(pack_key, [])
	if typeof(entries) != TYPE_ARRAY:
		_load_errors.append("%s: expected array under key '%s'" % [pack_key, pack_key])
		return
	for item_v: Variant in (entries as Array):
		if typeof(item_v) != TYPE_DICTIONARY:
			_load_errors.append("%s: non-dictionary entry" % pack_key)
			continue
		var entry: Dictionary = item_v as Dictionary
		var entry_id: String = str(entry.get("id", "")).strip_edges()
		if entry_id.is_empty():
			_load_errors.append("%s: entry missing id" % pack_key)
			continue
		if target_dict.has(entry_id):
			_load_errors.append("%s: duplicate id '%s'" % [pack_key, entry_id])
			continue
		target_dict[entry_id] = entry.duplicate(true)
		target_order.append(entry_id)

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

func get_boss(id: String) -> Dictionary:
	return _get_entry(bosses, id)

func get_obstacle(id: String) -> Dictionary:
	return _get_entry(obstacles, id)

func get_powerup(id: String) -> Dictionary:
	return _get_entry(powerups, id)
