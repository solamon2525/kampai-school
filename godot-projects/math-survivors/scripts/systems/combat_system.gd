class_name CombatSystem
extends RefCounted
## Unified Damage Resolution & Per-Weapon DPS Telemetry Pipeline for Math Survivors v6.0.
## Handles wrong-answer monster fortification armor, Shield Beacon buffs, directional shields,
## Prime Sentinel armor, Boss natural armor + barrier + multi-charge Equation Shield,
## Operator Math Synergies (+ − × ÷ eq), Relic bonuses, and Meta-Talent combat modifiers.

static func _gs() -> Node:
	var ml: MainLoop = Engine.get_main_loop()
	if ml is SceneTree:
		return (ml as SceneTree).root.get_node_or_null("GameState")
	return null

static func resolve_hit(
	attacker_idx: int,
	weapon_id: String,
	enemy: ArenaEnemy,
	base_dmg: float,
	hit_origin: Vector2,
	options: Dictionary = {}
) -> Dictionary:
	if not is_instance_valid(enemy) or not enemy.alive:
		return {"final_dmg": 0.0, "killed": false, "is_crit": false, "shield_blocked": false, "executed": false, "shattered": false, "boss_shield_broken_all": false}

	var gs: Node = _gs()
	var dmg: float = maxf(1.0, base_dmg)
	var is_super_math: bool = bool(options.get("is_super_math", false))
	var ignores_shield: bool = bool(options.get("ignores_shield", false)) or is_super_math
	var is_crit: bool = bool(options.get("is_crit", false))
	var shield_blocked: bool = false
	var executed: bool = false
	var shattered: bool = false
	var boss_shield_broken_all: bool = false

	# 1. Active Operator Synergy buffs from solving Math Orbs
	var op_buff: String = str(gs.call("get_active_operator_buff", attacker_idx)) if gs != null else ""
	if op_buff == "pierce":
		ignores_shield = true
	if op_buff == "shred":
		dmg *= 1.30
	if not is_crit and not is_super_math and gs != null:
		var crit_chance: float = float(gs.call("get_crit_chance", attacker_idx))
		if op_buff == "surge":
			crit_chance += 0.35
		var wrng: RandomNumberGenerator = gs.get("wave_rng") as RandomNumberGenerator
		if crit_chance > 0.0 and wrng != null and wrng.randf() < crit_chance:
			is_crit = true
			dmg *= 1.75

	# 2. Relic & Meta-Talent global damage multipliers
	if not is_super_math and gs != null:
		dmg *= float(gs.call("get_global_damage_bonus", attacker_idx))

	# 2b. Wrong-Answer Monster Fortification Armor (makes monsters harder to kill!)
	if not is_super_math and gs != null:
		var pen_red: float = float(gs.call("get_wrong_penalty_dmg_reduction"))
		if pen_red > 0.0:
			dmg *= (1.0 - clampf(pen_red, 0.0, 0.40))
			if enemy.is_fortified:
				shield_blocked = true

	# 3. Prime Sentinel armor shatter on Super Math
	if enemy.behavior == "prime_armor":
		if is_super_math:
			enemy.shatter_prime_armor()
			shattered = true
			dmg = maxf(dmg, enemy.max_hp * 1.1)
		elif not enemy.prime_shattered and not ignores_shield:
			var a_mult: float = float(enemy.behavior_params.get("armor_mult", 0.55))
			if op_buff == "shred":
				a_mult = lerpf(a_mult, 1.0, 0.5)
			dmg *= a_mult
			shield_blocked = true

	# 4. Shielded Knight front-cone mitigation
	if enemy.behavior == "shielded" and not ignores_shield:
		if enemy.is_hit_from_front(hit_origin):
			var red: float = float(enemy.behavior_params.get("front_reduction", 0.60))
			if op_buff == "shred":
				red *= 0.5
			dmg *= (1.0 - clampf(red, 0.0, 0.85))
			shield_blocked = true

	# 4b. Shield Beacon linked aura mitigation
	if enemy.beacon_shield_timer > 0.0 and not ignores_shield:
		var b_red: float = enemy.beacon_dmg_reduction * (0.5 if op_buff == "shred" else 1.0)
		dmg *= (1.0 - clampf(b_red, 0.0, 0.55))
		shield_blocked = true

	# 5. Elite Affix damage reduction (armored / thorns)
	if enemy.affix_dmg_reduction > 0.0 and not ignores_shield:
		var aff_red: float = enemy.affix_dmg_reduction * (0.5 if op_buff == "shred" else 1.0)
		dmg *= (1.0 - clampf(aff_red, 0.0, 0.75))

	# 6. Boss Natural Armor, Vulnerable Window & Multi-Charge Phase 2 Equation Shield
	if enemy.is_boss:
		if enemy.boss_shield_active:
			if is_super_math:
				boss_shield_broken_all = enemy.break_one_boss_shield()
				shattered = true
				dmg = maxf(120.0, round(enemy.max_hp * 0.12))
			else:
				dmg = maxf(2.0, dmg * 0.10)
				shield_blocked = true
		else:
			if is_super_math:
				dmg = clampf(dmg, 120.0, maxf(140.0, round(enemy.max_hp * 0.14)))
			elif enemy.boss_armor_reduction > 0.0 and not ignores_shield:
				var boss_red: float = enemy.boss_armor_reduction * (0.5 if op_buff == "shred" else 1.0)
				dmg *= (1.0 - clampf(boss_red, 0.0, 0.40))
			if enemy.boss_vulnerable_timer > 0.0:
				dmg *= 1.25

	# 7. Operator Execute (mix / eq / pct synergy)
	if op_buff == "execute" and not enemy.boss_shield_active:
		var hp_ratio: float = enemy.hp / maxf(1.0, enemy.max_hp)
		if hp_ratio <= 0.25:
			if enemy.is_boss:
				dmg *= 1.30
				executed = true
			else:
				dmg = maxf(dmg, enemy.hp + 10.0)
				executed = true

	var final_dmg: float = maxf(1.0, round(dmg))
	if is_super_math or is_crit:
		enemy.suppress_split_on_death = true

	if gs != null:
		gs.call("record_weapon_damage", attacker_idx, weapon_id, final_dmg)
	var killed: bool = enemy.take_damage(final_dmg, attacker_idx)
	return {
		"final_dmg": final_dmg,
		"killed": killed,
		"is_crit": is_crit,
		"shield_blocked": shield_blocked,
		"executed": executed,
		"shattered": shattered,
		"boss_shield_broken_all": boss_shield_broken_all,
	}
