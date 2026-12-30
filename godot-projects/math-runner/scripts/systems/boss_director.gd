class_name BossDirector
extends RefCounted
## Orchestrates all 6 unique 2-phase Math Bosses with Equation Shields
## and >= 1.2s telegraphed lane attacks.

signal boss_spawned(boss_id: String, name_th: String, max_hp: int)
signal boss_phase_changed(boss_id: String, phase: int)
signal boss_attack_telegraphed(boss_id: String, attack: Dictionary)
signal boss_attack_fired(boss_id: String, attack: Dictionary)
signal boss_damaged(boss_id: String, hp: int, max_hp: int)
signal boss_defeated(boss_id: String, reward_score: int, reward_stars: int)

const MIN_TELEGRAPH_SEC: float = 1.2

var boss_id: String = ""
var name_th: String = ""
var biome_id: String = ""
var hp: int = 0
var max_hp: int = 3
var phase: int = 1
var phase2_threshold: float = 0.5
var telegraph_sec: float = MIN_TELEGRAPH_SEC
var force_equation_phase2: bool = false
var score_reward: int = 200
var star_reward: int = 25
var color_hex: String = "#facc15"
var attack_patterns: Array[Dictionary] = []
var active: bool = false

var _rng: RandomNumberGenerator = RandomNumberGenerator.new()
var _attack_cooldown: float = 1.0
var _telegraph_remaining: float = 0.0
var _pending_attack: Dictionary = {}

func spawn_boss(boss_data: Dictionary, rng: RandomNumberGenerator) -> void:
	_rng = rng if rng != null else RandomNumberGenerator.new()
	boss_id = str(boss_data.get("id", "gale_mill_guardian"))
	name_th = str(boss_data.get("name_th", "บอสคณิตศาสตร์"))
	biome_id = str(boss_data.get("biome_id", "windmill_meadow"))
	max_hp = maxi(1, int(boss_data.get("shield_layers", 3)))
	hp = max_hp
	phase = 1
	phase2_threshold = clampf(float(boss_data.get("phase2_threshold", 0.5)), 0.1, 0.9)
	telegraph_sec = maxf(MIN_TELEGRAPH_SEC, float(boss_data.get("telegraph_sec", MIN_TELEGRAPH_SEC)))
	force_equation_phase2 = bool(boss_data.get("force_equation_phase2", false))
	score_reward = int(boss_data.get("score_reward", 200))
	star_reward = int(boss_data.get("star_reward", 25))
	color_hex = str(boss_data.get("color", "#facc15"))
	attack_patterns.clear()
	for pat_v: Variant in (boss_data.get("attack_patterns", []) as Array):
		if typeof(pat_v) == TYPE_DICTIONARY:
			attack_patterns.append((pat_v as Dictionary).duplicate(true))
	if attack_patterns.is_empty():
		attack_patterns.append({"id": "boss_roll", "counter_action": "jump", "z_min": 0.0, "z_max": 28.0, "half_w": 18.0})
	_attack_cooldown = 1.1
	_telegraph_remaining = 0.0
	_pending_attack.clear()
	active = true
	boss_spawned.emit(boss_id, name_th, max_hp)

func step(
	dt: float,
	spawn_x: float = 540.0,
	protected_lanes: Array = [],
	corridor_active: bool = false
) -> Array[Dictionary]:
	var fired: Array[Dictionary] = []
	if not active:
		return fired

	var safe_dt: float = maxf(0.0, dt)
	if not _pending_attack.is_empty():
		var pending_lane: int = int(_pending_attack.get("lane_index", -1))
		if corridor_active and protected_lanes.has(pending_lane):
			# Never let a previously telegraphed attack intrude on an active fair corridor.
			_pending_attack.clear()
			_telegraph_remaining = 0.0
			_attack_cooldown = 0.4
			return fired
		_telegraph_remaining -= safe_dt
		if _telegraph_remaining <= 0.0:
			var atk: Dictionary = _pending_attack.duplicate(true)
			atk["x"] = spawn_x
			atk["telegraph_sec"] = 0.0
			atk["is_boss_attack"] = true
			atk["color"] = "#fb7185" if phase == 2 else color_hex
			_pending_attack.clear()
			_telegraph_remaining = 0.0
			_attack_cooldown = 2.0 if phase == 2 else 2.8
			fired.append(atk)
			boss_attack_fired.emit(boss_id, atk)
		return fired

	_attack_cooldown -= safe_dt
	if _attack_cooldown <= 0.0:
		var candidate_lanes: Array[int] = []
		for li: int in range(4):
			if corridor_active and protected_lanes.has(li):
				continue
			candidate_lanes.append(li)
		if candidate_lanes.is_empty():
			_attack_cooldown = 0.25
			return fired
		var pat: Dictionary = attack_patterns[_rng.randi_range(0, attack_patterns.size() - 1)].duplicate(true)
		var lane_idx: int = candidate_lanes[_rng.randi_range(0, candidate_lanes.size() - 1)]
		pat["obstacle_id"] = str(pat.get("id", "boss_attack"))
		pat["biome_id"] = biome_id
		pat["lane_index"] = lane_idx
		pat["lane_y"] = RunnerController.LANE_Y[lane_idx]
		pat["beneficial"] = false
		pat["telegraph_sec"] = telegraph_sec
		_pending_attack = pat
		_telegraph_remaining = telegraph_sec
		boss_attack_telegraphed.emit(boss_id, pat.duplicate(true))
	return fired

func resolve_answer(is_correct: bool, damage: int = 1) -> Dictionary:
	if not active:
		return {"hit": false, "defeated": false, "hp": hp, "max_hp": max_hp, "phase": phase}
	if not is_correct:
		return {"hit": false, "defeated": false, "hp": hp, "max_hp": max_hp, "phase": phase}

	hp = maxi(0, hp - maxi(1, damage))
	boss_damaged.emit(boss_id, hp, max_hp)

	var entered_phase2: bool = false
	if hp > 0 and phase == 1 and (float(hp) / float(max_hp)) <= phase2_threshold:
		phase = 2
		entered_phase2 = true
		boss_phase_changed.emit(boss_id, phase)

	var defeated: bool = (hp <= 0)
	if defeated:
		active = false
		_pending_attack.clear()
		_telegraph_remaining = 0.0
		boss_defeated.emit(boss_id, score_reward, star_reward)

	return {
		"hit": true,
		"defeated": defeated,
		"entered_phase2": entered_phase2,
		"hp": hp,
		"max_hp": max_hp,
		"phase": phase,
		"reward_score": score_reward if defeated else 0,
		"reward_stars": star_reward if defeated else 0,
	}

func should_force_equation() -> bool:
	return active and phase == 2 and force_equation_phase2

func get_hud_state() -> Dictionary:
	if not active:
		return {"active": false}
	return {
		"active": true,
		"id": boss_id,
		"nameTh": name_th,
		"hp": hp,
		"maxHp": max_hp,
		"phase": phase,
		"color": color_hex,
		"telegraphLane": int(_pending_attack.get("lane_index", -1)) if not _pending_attack.is_empty() else -1,
		"telegraphRatio": clampf(_telegraph_remaining / maxf(0.01, telegraph_sec), 0.0, 1.0) if not _pending_attack.is_empty() else 0.0,
	}

func clear() -> void:
	active = false
	hp = 0
	phase = 1
	_pending_attack.clear()
	_telegraph_remaining = 0.0
