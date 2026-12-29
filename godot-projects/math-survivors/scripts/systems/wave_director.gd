class_name WaveDirector
extends RefCounted
## Budget-driven Pacing Director & Formation Spawner for Math Survivors v5.
## Supports 5 tactical formations, act-weighted 18-monster selection, Elite Affix
## promotion, Dynamic Arena Events, Endless scaling, and Boss Rush pacing.

const FORMATIONS: Array[String] = [
	"ring_surround",
	"pincer_flank",
	"vanguard_wedge",
	"corner_ambush",
	"chase_line",
]

var spawn_acc: float = 0.0
var event_acc: float = 18.0
var elite_acc: float = 28.0
var wave_count: int = 0
var endless_loop: int = 0
var next_endless_boss_at: float = 180.0
var curse_timer: float = 0.0

func _cr() -> Node:
	var ml: MainLoop = Engine.get_main_loop()
	if ml is SceneTree:
		return (ml as SceneTree).root.get_node_or_null("ContentRegistry")
	return null

func reset() -> void:
	spawn_acc = 0.0
	event_acc = 18.0
	elite_acc = 26.0
	wave_count = 0
	endless_loop = 0
	next_endless_boss_at = 180.0
	curse_timer = 0.0

func get_scaling_multipliers(elapsed: float, act_idx: int, mode_name: String, wrong_penalty_tier: int = 0) -> Dictionary:
	var base_hp: float = 1.0 if act_idx == 0 else (1.55 if act_idx == 1 else 2.25)
	var base_spd: float = 1.0 if act_idx == 0 else (1.15 if act_idx == 1 else 1.28)
	var base_rate: float = 0.72 if act_idx == 0 else (0.56 if act_idx == 1 else 0.42)
	if mode_name == "endless" and elapsed > 180.0:
		var extra_min: float = (elapsed - 180.0) / 60.0
		base_hp *= pow(1.38, extra_min)
		base_spd = minf(1.65, base_spd + extra_min * 0.06)
		base_rate = maxf(0.24, base_rate * pow(0.90, extra_min))
	if curse_timer > 0.0:
		base_hp *= 1.25
		base_spd *= 1.12
	if wrong_penalty_tier > 0:
		base_hp *= (1.0 + float(clampi(wrong_penalty_tier, 0, 5)) * 0.20)
	return {"hp_mult": base_hp, "spd_mult": base_spd, "spawn_rate": base_rate}

func pick_monster_id(act_num: int, rng: RandomNumberGenerator) -> String:
	var cr: Node = _cr()
	if cr == null:
		return "slime"
	var cands: Array = cr.call("get_monsters_for_act", act_num) as Array
	if cands.is_empty():
		return "slime"
	var total_w: float = 0.0
	for d_v: Variant in cands:
		var d: Dictionary = d_v as Dictionary
		total_w += maxf(0.05, float(d.get("weight", 1.0)))
	var roll: float = rng.randf() * total_w
	var acc: float = 0.0
	for d_v2: Variant in cands:
		var d2: Dictionary = d_v2 as Dictionary
		acc += maxf(0.05, float(d2.get("weight", 1.0)))
		if roll <= acc:
			return str(d2["id"])
	return str((cands[cands.size() - 1] as Dictionary)["id"])

func pick_affix_id(elapsed: float, rng: RandomNumberGenerator) -> String:
	if elapsed < 32.0:
		return ""
	var chance: float = clampf(0.05 + (elapsed - 32.0) * 0.0011, 0.05, 0.24)
	if curse_timer > 0.0:
		chance = minf(0.35, chance + 0.10)
	if rng.randf() > chance:
		return ""
	var cr: Node = _cr()
	if cr == null:
		return ""
	var a_order: Array = cr.get("affix_order") as Array
	if a_order.is_empty():
		return ""
	return str(a_order[rng.randi() % a_order.size()])

func build_formation_positions(formation: String, center: Vector2, count: int, arena_px: float, rng: RandomNumberGenerator) -> Array[Vector2]:
	var pts: Array[Vector2] = []
	var n: int = maxi(1, count)
	var base_ang: float = rng.randf() * TAU
	match formation:
		"ring_surround":
			var rad: float = rng.randf_range(250.0, 320.0)
			for i: int in range(n):
				var a: float = base_ang + float(i) * (TAU / float(n))
				pts.append(_clamp_pos(center + Vector2(cos(a), sin(a)) * rad, arena_px))
		"pincer_flank":
			var axis: Vector2 = Vector2.RIGHT.rotated(base_ang)
			var perp: Vector2 = Vector2(-axis.y, axis.x)
			for i: int in range(n):
				var side: float = -1.0 if i % 2 == 0 else 1.0
				var spread: float = (float(i / 2) - float(n) * 0.25) * 28.0
				pts.append(_clamp_pos(center + axis * side * 285.0 + perp * spread, arena_px))
		"vanguard_wedge":
			var dir: Vector2 = Vector2.RIGHT.rotated(base_ang)
			var perp2: Vector2 = Vector2(-dir.y, dir.x)
			for i: int in range(n):
				var row_off: float = float(i) * 18.0
				var lat: float = (float(i % 2) * 2.0 - 1.0) * float((i + 1) / 2) * 24.0
				pts.append(_clamp_pos(center + dir * (260.0 + row_off) + perp2 * lat, arena_px))
		"corner_ambush":
			for i: int in range(n):
				var corner_a: float = PI * 0.25 + float(i % 4) * (PI * 0.5)
				var d: float = rng.randf_range(250.0, 340.0)
				pts.append(_clamp_pos(center + Vector2(cos(corner_a), sin(corner_a)) * d, arena_px))
		_:
			var rad2: float = rng.randf_range(245.0, 360.0)
			for i: int in range(n):
				var a2: float = base_ang + float(i) * 0.16
				pts.append(_clamp_pos(center + Vector2(cos(a2), sin(a2)) * rad2, arena_px))
	return pts

func _clamp_pos(p: Vector2, arena_px: float) -> Vector2:
	return Vector2(clampf(p.x, 54.0, arena_px - 54.0), clampf(p.y, 54.0, arena_px - 54.0))

func pick_next_event(elapsed: float, rng: RandomNumberGenerator) -> Dictionary:
	var cr: Node = _cr()
	if cr == null:
		return {}
	var cands: Array[Dictionary] = []
	for eid_v: Variant in (cr.get("event_order") as Array):
		var ev: Dictionary = cr.call("get_event", str(eid_v)) as Dictionary
		if elapsed >= float(ev.get("min_elapsed", 25.0)):
			cands.append(ev)
	if cands.is_empty():
		return {}
	return cands[rng.randi() % cands.size()]
