class_name ForgeCalculator
extends Object
## Authentic Shining Soul II 3-Ore Blacksmith Grade Calculator & Loot Generator.
## Formula: Grade = sum(ore_value / ore_divisor) across 3 ores placed on the anvil.
## Divisors: bone=1, scale=2, mithril=10, dark_matter=20, orihalcon=25.
## Tiers: Lv.0 (0..99), Lv.1 (100..299), Lv.2 (300..499), Lv.3 (500+).

const DIVISORS: Dictionary = {
	"bone": 1,
	"scale": 2,
	"mithril": 10,
	"dark_matter": 20,
	"orihalcon": 25,
}

static var _eq_cache: Dictionary = {}

static func _get_eq() -> Dictionary:
	if not _eq_cache.is_empty():
		return _eq_cache
	if FileAccess.file_exists("res://data/equipment.json"):
		var f: FileAccess = FileAccess.open("res://data/equipment.json", FileAccess.READ)
		if f:
			var parsed: Variant = JSON.parse_string(f.get_as_text())
			if parsed is Dictionary:
				_eq_cache = parsed as Dictionary
	return _eq_cache

static func compute_grade(ore_entries: Array) -> Dictionary:
	var total: int = 0
	var terms: Array[String] = []
	var ore_ids: Array[String] = []
	for entry: Variant in ore_entries:
		if not (entry is Dictionary):
			continue
		var d: Dictionary = entry as Dictionary
		var oid: String = str(d.get("id", "bone"))
		var val: int = int(d.get("value", 20))
		var div: int = int(DIVISORS.get(oid, 1))
		var part: int = int(val / max(1, div))
		total += part
		ore_ids.append(oid)
		terms.append("%d ÷ %d = %d" % [val, div, part])

	var tier: int = 0
	var rarity: String = "common"
	if total >= 500:
		tier = 3
		rarity = "soul_set"
	elif total >= 300:
		tier = 2
		rarity = "rare"
	elif total >= 100:
		tier = 1
		rarity = "magic"

	var secret_id: String = detect_secret_recipe(ore_ids, total)
	if secret_id == "chaos_weapon":
		rarity = "chaos"
		tier = max(tier, 2)
	elif secret_id == "soul_set_armor":
		rarity = "soul_set"
		tier = 3

	return {
		"grade": total,
		"tier": tier,
		"rarity": rarity,
		"secret_recipe": secret_id,
		"breakdown": terms,
	}

static func detect_secret_recipe(ore_ids: Array[String], grade: int) -> String:
	if ore_ids.size() < 3:
		return ""
	var sorted_ids: Array[String] = ore_ids.duplicate()
	sorted_ids.sort()
	if sorted_ids == ["dark_matter", "mithril", "orihalcon"]:
		return "chaos_weapon"
	if sorted_ids == ["orihalcon", "orihalcon", "orihalcon"] and grade >= 500:
		return "soul_set_armor"
	return ""

static func roll_mystery_gear(rng: RandomNumberGenerator, difficulty: int, advance_mode: bool, guaranteed_rare: bool = false) -> Dictionary:
	var eq: Dictionary = _get_eq()
	var slots: Array = ["weapon", "armor", "accessory"]
	var slot: String = slots[rng.randi_range(0, slots.size() - 1)]

	var roll: float = rng.randf() + float(difficulty) * 0.08 + (0.18 if advance_mode else 0.0)
	var rarity: String = "common"
	var tier: int = 0
	var mult: float = 1.0
	if roll >= 1.25:
		rarity = "soul_set"; tier = 3; mult = 2.3
	elif roll >= 0.98:
		rarity = "chaos"; tier = 2; mult = 1.9
	elif guaranteed_rare or roll >= 0.68:
		rarity = "rare"; tier = 2; mult = 1.55
	elif roll >= 0.35:
		rarity = "magic"; tier = 1; mult = 1.25

	var prefixes: Array = eq.get("prefixes", [])
	var suffixes: Array = eq.get("suffixes", [])
	var pref: Dictionary = prefixes[rng.randi_range(0, max(0, prefixes.size() - 1))] if not prefixes.is_empty() else {"id": "fire", "name": "แห่งเพลิง", "element": "fire", "stat": "dmg_pct", "val": 0.08}
	var suff: Dictionary = suffixes[rng.randi_range(0, max(0, suffixes.size() - 1))] if not suffixes.is_empty() else {"id": "might", "name": "of Might", "th": "จอมพลัง", "stat": "atk_pct", "val": 0.10}

	var base_list: Array = eq.get("base_items", {}).get(slot, [])
	var base_name: String = str(base_list[clampi(tier, 0, max(0, base_list.size() - 1))].get("name", "ไอเทมคลานทอล")) if not base_list.is_empty() else "ไอเทมคลานทอล"

	var stats: Dictionary = {}
	var p_stat: String = str(pref.get("stat", "dmg_pct"))
	var s_stat: String = str(suff.get("stat", "atk_pct"))
	stats[p_stat] = float(stats.get(p_stat, 0.0)) + float(pref.get("val", 0.06)) * mult
	stats[s_stat] = float(stats.get(s_stat, 0.0)) + float(suff.get("val", 0.08)) * mult

	var full_name: String = "%s%s (%s)" % [base_name, str(pref.get("name", "")), str(suff.get("th", ""))]
	var rating: int = int(round((tier + 1) * 100.0 * mult))
	return {
		"id": "gear_%d_%d" % [Time.get_ticks_msec() % 100000, rng.randi_range(100, 999)],
		"name": full_name,
		"slot": slot,
		"rarity": rarity,
		"tier": tier,
		"element": str(pref.get("element", "light")),
		"plus": 0,
		"stats": stats,
		"power_rating": rating,
		"appraised": false,
		"chaos_bonus": rarity == "chaos",
	}

static func forge_from_ores(ore_entries: Array, slot: String, math_answer_correct: bool, rng: RandomNumberGenerator) -> Dictionary:
	var res: Dictionary = compute_grade(ore_entries)
	var eq: Dictionary = _get_eq()
	var tier: int = int(res["tier"])
	var rarity: String = str(res["rarity"])
	var secret: String = str(res["secret_recipe"])

	var mult: float = 1.0
	match rarity:
		"magic": mult = 1.25
		"rare": mult = 1.55
		"chaos": mult = 1.90
		"soul_set": mult = 2.30

	var use_slot: String = slot
	if secret == "chaos_weapon":
		use_slot = "weapon"
	elif secret == "soul_set_armor":
		use_slot = "armor"

	var prefixes: Array = eq.get("prefixes", [])
	var suffixes: Array = eq.get("suffixes", [])
	var pref: Dictionary = prefixes[rng.randi_range(0, max(0, prefixes.size() - 1))] if not prefixes.is_empty() else {"id": "light", "name": "แห่งแสง", "element": "light", "stat": "hp", "val": 20}
	var suff: Dictionary = suffixes[rng.randi_range(0, max(0, suffixes.size() - 1))] if not suffixes.is_empty() else {"id": "might", "name": "of Might", "th": "จอมพลัง", "stat": "atk_pct", "val": 0.10}

	var base_list: Array = eq.get("base_items", {}).get(use_slot, [])
	var base_name: String = str(base_list[clampi(tier, 0, max(0, base_list.size() - 1))].get("name", "ไอเทมตีเหล็ก")) if not base_list.is_empty() else "ไอเทมตีเหล็ก"
	var full_name: String = "%s%s (%s)" % [base_name, str(pref.get("name", "")), str(suff.get("th", ""))]
	if secret == "chaos_weapon":
		full_name = "ดาบเคออสแห่งสมการ (Chaos Weapon)"
	elif secret == "soul_set_armor":
		full_name = "เกราะเซ็ตวิญญาณนิรันดร์ (Soul Set)"

	var plus_val: int = (rng.randi_range(1, 3) if math_answer_correct else 0)
	var stats: Dictionary = {}
	var p_stat: String = str(pref.get("stat", "dmg_pct"))
	var s_stat: String = str(suff.get("stat", "atk_pct"))
	stats[p_stat] = float(stats.get(p_stat, 0.0)) + float(pref.get("val", 0.08)) * mult
	stats[s_stat] = float(stats.get(s_stat, 0.0)) + float(suff.get("val", 0.10)) * mult
	if secret == "soul_set_armor":
		stats["leech"] = float(stats.get("leech", 0.0)) + 2.0
		stats["armor"] = float(stats.get("armor", 0.0)) + 16.0

	var rating: int = int(round((tier + 1) * 115.0 * mult * (1.0 + float(plus_val) * 0.12)))
	return {
		"id": "forge_%d_%d" % [Time.get_ticks_msec() % 100000, rng.randi_range(100, 999)],
		"name": full_name + (" +%d" % plus_val if plus_val > 0 else ""),
		"slot": use_slot,
		"rarity": rarity,
		"tier": tier,
		"grade": int(res["grade"]),
		"element": str(pref.get("element", "light")),
		"plus": plus_val,
		"stats": stats,
		"power_rating": rating,
		"appraised": true,
		"chaos_bonus": secret == "chaos_weapon" or rarity == "chaos",
	}
