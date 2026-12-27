class_name CombatSystem
extends RefCounted
## Unified Damage Resolution & Per-Weapon DPS Telemetry Pipeline for Math Survivors v5.
## Handles directional shields, Prime Sentinel armor, Boss Equation Shield,
## Elite Affix damage reduction, Operator Math Synergies (+ − × ÷ eq),
## Relic bonuses, and Meta-Talent combat modifiers (disabled in PvP).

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
		return {"final_dmg": 0.0, "killed": false, "is_crit": false, "shield_blocked": false, "executed": false, "shattered": false}

	var gs: Node = _gs()
	var dmg: float = maxf(1.0, base_dmg)
	var is_super_math: bool = bool(options.get("is_super_math", false))
	var ignores_shield: bool = bool(options.get("ignores_shield", false)) or is_super_math
	var is_crit: bool = bool(options.get("is_crit", false))
	var shield_blocked: bool = false
	var executed: bool = false
	var shattered: bool = false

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

	# 5. Elite Affix damage reduction (armored / thorns)
	if enemy.affix_dmg_reduction > 0.0 and not ignores_shield:
		var aff_red: float = enemy.affix_dmg_reduction * (0.5 if op_buff == "shred" else 1.0)
		dmg *= (1.0 - clampf(aff_red, 0.0, 0.75))

	# 6. Boss Phase 2 Equation Shield (90% reduction until broken by Super Math!)
	if enemy.is_boss and enemy.boss_shield_active:
		if is_super_math:
			enemy.break_boss_shield()
			shattered = true
			dmg = maxf(dmg, 165.0)
		else:
			dmg = maxf(2.0, dmg * 0.10)
			shield_blocked = true

	# 7. Operator Execute (mix / eq / pct synergy)
	if op_buff == "execute" and not enemy.boss_shield_active:
		var hp_ratio: float = enemy.hp / maxf(1.0, enemy.max_hp)
		if hp_ratio <= 0.25:
			if enemy.is_boss:
				dmg *= 1.35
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
	}
