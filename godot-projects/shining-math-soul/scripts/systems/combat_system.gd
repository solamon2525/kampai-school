class_name CombatSystem
extends Object
## Elemental Matrix (6 Elements), Status Effects, Critical Hits,
## Wrong-Answer Penalty Armor, Boss Armor & Burst Cap for Shining Math Soul.

static func element_multiplier(atk_elem: String, target_weak: String, target_resist: String, target_family: String, chaos_bonus: bool) -> Dictionary:
	var mult: float = 1.0
	var tag: String = ""
	if not atk_elem.is_empty() and atk_elem == target_weak:
		mult = 1.45
		tag = "WEAK"
	elif not atk_elem.is_empty() and atk_elem == target_resist:
		mult = 0.72
		tag = "RESIST"
	if atk_elem == "light" and (target_family == "undead_crypt" or target_family == "chaos_legion"):
		mult *= 1.35
		tag = "SMITE"
	if chaos_bonus and (target_family == "undead_crypt" or target_family == "pirate_fleet"):
		mult *= 1.50
		tag = "CHAOS"
	return {"mult": mult, "tag": tag}

static func resolve_damage(params: Dictionary) -> Dictionary:
	var raw_dmg: float = float(params.get("raw_dmg", 20.0))
	var atk_elem: String = str(params.get("element", "light"))
	var target_weak: String = str(params.get("weak_to", ""))
	var target_resist: String = str(params.get("resist", ""))
	var target_family: String = str(params.get("family", ""))
	var is_boss: bool = bool(params.get("is_boss", false))
	var boss_max_hp: float = float(params.get("boss_max_hp", 1000.0))
	var boss_armor: float = float(params.get("boss_armor", 0.0))
	var boss_shield_active: bool = bool(params.get("boss_shield_active", false))
	var boss_vulnerable: bool = bool(params.get("boss_vulnerable", false))
	var beacon_shield: bool = bool(params.get("beacon_shield", false))
	var wrong_tier: int = int(params.get("wrong_penalty_tier", 0))
	var pierce_armor: bool = bool(params.get("pierce_armor", false))
	var is_burst: bool = bool(params.get("is_burst", false))
	var crit_chance: float = float(params.get("crit_chance", 0.1))
	var chaos_bonus: bool = bool(params.get("chaos_bonus", false))
	var poison_shred: bool = bool(params.get("poisoned", false))
	var rng: RandomNumberGenerator = params.get("rng", null)

	var em: Dictionary = element_multiplier(atk_elem, target_weak, target_resist, target_family, chaos_bonus)
	var dmg: float = raw_dmg * float(em["mult"])

	var is_crit: bool = false
	if rng != null and rng.randf() < crit_chance:
		is_crit = true
		dmg *= 1.75

	if not pierce_armor:
		var total_dr: float = float(wrong_tier) * 0.07
		if is_boss:
			total_dr += boss_armor
		if beacon_shield:
			total_dr += 0.25
		if poison_shred:
			total_dr = maxf(0.0, total_dr - 0.20)
		dmg *= (1.0 - clampf(total_dr, 0.0, 0.65))

	if is_boss:
		if boss_shield_active:
			dmg *= 0.28
		elif boss_vulnerable:
			dmg *= 1.25
		if is_burst:
			var cap: float = boss_max_hp * 0.16
			dmg = minf(dmg, cap)

	return {
		"damage": maxf(2.0, dmg),
		"is_crit": is_crit,
		"elem_tag": str(em["tag"]),
	}

static func element_color(elem: String) -> Color:
	match elem:
		"fire": return Color("#f97316")
		"ice": return Color("#38bdf8")
		"thunder": return Color("#facc15")
		"poison": return Color("#84cc16")
		"light": return Color("#fef08a")
		"dark": return Color("#c084fc")
		_: return Color("#e2e8f0")

static func status_for_element(elem: String) -> String:
	match elem:
		"fire": return "burn"
		"ice": return "freeze"
		"thunder": return "shock"
		"poison": return "poison"
		"dark": return "dark"
		_: return ""
