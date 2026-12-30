class_name PowerupSystem
extends RefCounted
## Manages all 7 runner pickups and 4 operator math synergies.

var star_timer: float = 0.0
var magnet_timer: float = 0.0
var double_timer: float = 0.0
var slow_timer: float = 0.0

func reset() -> void:
	star_timer = 0.0
	magnet_timer = 0.0
	double_timer = 0.0
	slow_timer = 0.0

func apply_pickup(
	pickup_id: String,
	game_state: Node,
	runner: Node2D,
	hazard_spawner: RefCounted = null,
	extra_bonus_sec: float = 0.0
) -> Dictionary:
	var result: Dictionary = {"pickup_id": pickup_id, "cleared": 0, "healed": false, "shield_added": false}
	match pickup_id:
		"shield_bubble":
			if game_state != null:
				var cur: int = int(game_state.get("shield_layers"))
				game_state.set("shield_layers", mini(2, cur + 1))
				result["shield_added"] = true
		"turbo_star":
			star_timer = maxf(star_timer, 6.0 + extra_bonus_sec)
			if is_instance_valid(runner):
				runner.set("star_buff_timer", star_timer)
			if game_state != null:
				game_state.set("star_timer", star_timer)
		"coin_magnet":
			magnet_timer = maxf(magnet_timer, 6.0 + extra_bonus_sec)
			if game_state != null:
				game_state.set("magnet_timer", magnet_timer)
		"double_score":
			double_timer = maxf(double_timer, 8.0 + extra_bonus_sec)
			if game_state != null:
				game_state.set("double_timer", double_timer)
		"slow_hourglass":
			slow_timer = maxf(slow_timer, 5.0 + extra_bonus_sec)
			if game_state != null:
				game_state.set("slow_timer", slow_timer)
		"heart_fruit":
			if game_state != null:
				var lv: int = int(game_state.get("lives"))
				var ml: int = int(game_state.get("max_lives"))
				if lv < ml:
					game_state.call("set_lives", lv + 1)
					result["healed"] = true
		"math_bomb":
			if hazard_spawner != null:
				result["cleared"] = int(hazard_spawner.call("clear_all_hazards"))
	return result

func apply_synergy(
	synergy_id: String,
	game_state: Node,
	_runner: Node2D,
	hazard_spawner: RefCounted = null,
	extra_bonus_sec: float = 0.0
) -> Dictionary:
	var result: Dictionary = {"synergy_id": synergy_id, "cleared": 0}
	match synergy_id:
		"heart_spark":
			if game_state != null:
				var lv: int = int(game_state.get("lives"))
				var ml: int = int(game_state.get("max_lives"))
				if lv < ml:
					game_state.call("set_lives", lv + 1)
				else:
					game_state.set("shield_layers", mini(2, int(game_state.get("shield_layers")) + 1))
		"obstacle_cutter":
			if hazard_spawner != null:
				result["cleared"] = int(hazard_spawner.call("clear_all_hazards"))
		"score_surge":
			double_timer = maxf(double_timer, 4.0 + extra_bonus_sec)
			if game_state != null:
				game_state.set("double_timer", double_timer)
		"chrono_lens":
			slow_timer = maxf(slow_timer, 4.0 + extra_bonus_sec)
			if game_state != null:
				game_state.set("slow_timer", slow_timer)
	return result

func step(dt: float, game_state: Node = null) -> void:
	var safe_dt: float = maxf(0.0, dt)
	star_timer = maxf(0.0, star_timer - safe_dt)
	magnet_timer = maxf(0.0, magnet_timer - safe_dt)
	double_timer = maxf(0.0, double_timer - safe_dt)
	slow_timer = maxf(0.0, slow_timer - safe_dt)
	if game_state != null:
		game_state.set("star_timer", star_timer)
		game_state.set("magnet_timer", magnet_timer)
		game_state.set("double_timer", double_timer)
		game_state.set("slow_timer", slow_timer)

func get_score_mult() -> float:
	return 2.0 if double_timer > 0.0 else 1.0

func get_speed_mult() -> float:
	var mult: float = 1.0
	if star_timer > 0.0:
		mult *= 1.22
	if slow_timer > 0.0:
		mult *= 0.72
	return mult

func is_magnet_active() -> bool:
	return magnet_timer > 0.0

func is_star_active() -> bool:
	return star_timer > 0.0

func consume_shield(game_state: Node) -> bool:
	if game_state == null:
		return false
	var cur: int = int(game_state.get("shield_layers"))
	if cur <= 0:
		return false
	game_state.set("shield_layers", cur - 1)
	return true

func get_hud_buffs() -> Dictionary:
	return {
		"star": snappedf(star_timer, 0.1),
		"magnet": snappedf(magnet_timer, 0.1),
		"double": snappedf(double_timer, 0.1),
		"slow": snappedf(slow_timer, 0.1),
	}
