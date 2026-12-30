extends Node2D
## Live Gameplay Orchestrator for Math Runner (M2 v5.0-beta).
## Connects ContentRegistry, GameState, KampaiAudio, KampaiJuice, KampaiBridge,
## all 5 gameplay systems, 5 entity types, P1/P2 runners, and event-driven HUD deltas.

const RUNNER_SCRIPT: GDScript = preload("res://scripts/runner_controller.gd")
const MATH_DIRECTOR_SCRIPT: GDScript = preload("res://scripts/systems/math_director.gd")
const TRACK_DIRECTOR_SCRIPT: GDScript = preload("res://scripts/systems/track_director.gd")
const HAZARD_SPAWNER_SCRIPT: GDScript = preload("res://scripts/systems/hazard_spawner.gd")
const BOSS_DIRECTOR_SCRIPT: GDScript = preload("res://scripts/systems/boss_director.gd")
const POWERUP_SYSTEM_SCRIPT: GDScript = preload("res://scripts/systems/powerup_system.gd")
const ANSWER_GATE_SCRIPT: GDScript = preload("res://scripts/entities/answer_gate.gd")
const BOSS_ENTITY_SCRIPT: GDScript = preload("res://scripts/entities/boss_entity.gd")
const RIVAL_GHOST_SCRIPT: GDScript = preload("res://scripts/entities/rival_ghost.gd")

const HUD_THROTTLE_SEC: float = 0.10
const TIME_ATTACK_SEC: float = 60.0
const STAR_THRESHOLDS: Array[int] = [80, 200, 400]

@onready var _camera: Camera2D = $GameCamera
@onready var _p1_runner: Node2D = $P1Runner
@onready var _p2_runner: Node2D = $P2Runner

var _world_layer: Node2D = null
var _gate_layer: Node2D = null
var _boss_entity: Node2D = null
var _rival_ghost: Node2D = null

var _math_director: RefCounted = null
var _track_director: RefCounted = null
var _hazard_spawner: RefCounted = null
var _boss_director: RefCounted = null
var _powerup_system: RefCounted = null

var _track_rng: RandomNumberGenerator = RandomNumberGenerator.new()
var _boss_rng: RandomNumberGenerator = RandomNumberGenerator.new()

var _p2_enabled: bool = false
var _rival_enabled: bool = false
var _viewport_w: float = 640.0
var _difficulty: String = "easy"
var _grade_filter: String = "auto"
var _math_mode: String = "mixed"
var _equation_mode: bool = false
var _hero_id: String = "kla_sprinter"
var _biome_palette: Dictionary = {
	"sky_top": "#38bdf8",
	"sky_mid": "#bae6fd",
	"ground": "#15803d",
	"lane_a": "#84cc16",
	"lane_b": "#65a30d",
	"border": "#3f6212",
	"accent": "#fef08a",
}

var _beat_index: int = 0
var _current_beat_id: String = "teach"
var _current_problem: Dictionary = {}
var _current_wave: Dictionary = {}
var _current_scroll_speed: float = 92.0
var _wave_gate_x: float = 690.0
var _wave_spawn_x: float = 690.0
var _wave_resolved: bool = false
var _gate_nodes: Array[Node2D] = []
var _explain_toast: String = ""
var _explain_timer: float = 0.0
var _wave_respawn_timer: float = 0.0
var _coins_collected: int = 0

var _hud_throttle_acc: float = 0.0
var _hud_push_count: int = 0
var _last_discrete_sig: String = ""
var _last_hud_snapshot: Dictionary = {}
var _last_round_end_payload: Dictionary = {}
var _boss_score_mult: float = 1.0
var _fever_bonus_sec: float = 0.0

func _ready() -> void:
	_ensure_runtime_nodes()
	_init_systems()

	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if bridge != null:
		if not bridge.is_connected("external_start_requested", _on_external_start):
			bridge.connect("external_start_requested", _on_external_start)
		if not bridge.is_connected("external_pause_changed", _on_external_pause):
			bridge.connect("external_pause_changed", _on_external_pause)
		if not bridge.is_connected("bridge_state_updated", _on_bridge_state_updated):
			bridge.connect("bridge_state_updated", _on_bridge_state_updated)
		if not bridge.is_connected("external_versus_opponents", _on_versus_opponents):
			bridge.connect("external_versus_opponents", _on_versus_opponents)

	if is_instance_valid(_p1_runner) and not _p1_runner.is_connected("landed", _on_runner_landed):
		_p1_runner.connect("landed", _on_runner_landed)

	_apply_biome(0)
	_sync_players_visibility()
	queue_redraw()

func _exit_tree() -> void:
	_clear_gates()
	if _hazard_spawner != null:
		_hazard_spawner.call("cleanup")
	if _boss_director != null:
		_boss_director.call("clear")

func _ensure_runtime_nodes() -> void:
	if _world_layer == null:
		_world_layer = Node2D.new()
		_world_layer.name = "WorldLayer"
		add_child(_world_layer)
	if _gate_layer == null:
		_gate_layer = Node2D.new()
		_gate_layer.name = "GateLayer"
		add_child(_gate_layer)
	if _boss_entity == null:
		_boss_entity = BOSS_ENTITY_SCRIPT.new() as Node2D
		_boss_entity.name = "BossEntity"
		_boss_entity.visible = false
		add_child(_boss_entity)
	if _rival_ghost == null:
		_rival_ghost = RIVAL_GHOST_SCRIPT.new() as Node2D
		_rival_ghost.name = "RivalGhost"
		_rival_ghost.visible = false
		add_child(_rival_ghost)

func _init_systems() -> void:
	_math_director = MATH_DIRECTOR_SCRIPT.new() as RefCounted
	_track_director = TRACK_DIRECTOR_SCRIPT.new() as RefCounted
	_hazard_spawner = HAZARD_SPAWNER_SCRIPT.new() as RefCounted
	_hazard_spawner.call("configure", _world_layer, 24, 32)
	_boss_director = BOSS_DIRECTOR_SCRIPT.new() as RefCounted
	_boss_director.connect("boss_spawned", _on_boss_spawned)
	_boss_director.connect("boss_phase_changed", _on_boss_phase_changed)
	_boss_director.connect("boss_damaged", _on_boss_damaged)
	_boss_director.connect("boss_defeated", _on_boss_defeated)
	_powerup_system = POWERUP_SYSTEM_SCRIPT.new() as RefCounted

func _process(delta: float) -> void:
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if is_instance_valid(_camera) and juice != null:
		# Apply screen shake strictly to Camera2D offset/rotation — never player transform.
		_camera.offset = juice.call("sample_camera_offset", delta) as Vector2
		_camera.rotation = float(juice.call("sample_camera_roll"))

func _physics_process(delta: float) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or not bool(gs.get("is_running")) or bool(gs.get("is_paused")):
		return

	var safe_dt: float = clampf(delta, 0.0, 0.05)
	var elapsed: float = float(gs.get("elapsed_sec")) + safe_dt
	gs.set("elapsed_sec", elapsed)

	if str(gs.get("mode")) == "time_attack" and elapsed >= TIME_ATTACK_SEC:
		var won_ta: bool = int(gs.get("score")) >= STAR_THRESHOLDS[0]
		_finish_run(won_ta, "time_up")
		return

	if _explain_timer > 0.0:
		_explain_timer = maxf(0.0, _explain_timer - safe_dt)
		if _explain_timer <= 0.0:
			_explain_toast = ""

	if _powerup_system != null:
		_powerup_system.call("step", safe_dt, gs)

	var slow_debuff: float = float(_p1_runner.get("slow_debuff_mult")) if is_instance_valid(_p1_runner) and "slow_debuff_mult" in _p1_runner else 1.0
	var pw_speed_mult: float = float(_powerup_system.call("get_speed_mult")) if _powerup_system != null else 1.0
	# DDA scaling is baked into _current_scroll_speed + gate_x at wave spawn.
	# Cap gate travel speed at _current_scroll_speed so turbo_star (1.22x) NEVER shrinks the >= 5.5s reading window.
	var eff_speed: float = _current_scroll_speed * pw_speed_mult * slow_debuff
	var gate_speed: float = minf(_current_scroll_speed, eff_speed)

	if _hazard_spawner != null:
		_hazard_spawner.call("step_all", safe_dt, eff_speed)
		_handle_collision_events(_hazard_spawner.call("check_runner_collisions", _p1_runner, _powerup_system, safe_dt) as Array, 0)
		if _p2_enabled and is_instance_valid(_p2_runner):
			_handle_collision_events(_hazard_spawner.call("check_runner_collisions", _p2_runner, _powerup_system, safe_dt) as Array, 1)

	if _boss_director != null and bool(_boss_director.get("active")):
		var protected_lanes: Array = _current_wave.get("safe_lanes", []) as Array
		var corridor_active: bool = (not _wave_resolved) and (_wave_gate_x >= TRACK_DIRECTOR_SCRIPT.RUNNER_X - 24.0)
		var fired_attacks: Array = _boss_director.call("step", safe_dt, 540.0, protected_lanes, corridor_active) as Array
		for atk_v: Variant in fired_attacks:
			if typeof(atk_v) == TYPE_DICTIONARY and _hazard_spawner != null:
				_hazard_spawner.call("spawn_obstacle", atk_v as Dictionary)
		var bhud: Dictionary = _boss_director.call("get_hud_state") as Dictionary
		gs.set("boss_active", true)
		gs.set("boss_hp", int(bhud.get("hp", 0)))
		gs.set("boss_max_hp", int(bhud.get("maxHp", 0)))
		gs.set("boss_phase", int(bhud.get("phase", 1)))
		gs.set("boss_name_th", str(bhud.get("nameTh", "")))
		if is_instance_valid(_boss_entity):
			_boss_entity.call("apply_state", bhud)
			_boss_entity.call("step", safe_dt)
	else:
		gs.set("boss_active", false)
		if is_instance_valid(_boss_entity):
			_boss_entity.visible = false

	if _rival_enabled and is_instance_valid(_rival_ghost):
		_rival_ghost.call("step", safe_dt, int(gs.get("score")))

	_step_gates(safe_dt, gate_speed)

	if _wave_resolved:
		_wave_respawn_timer -= safe_dt
		if _wave_respawn_timer <= 0.0 and bool(gs.get("is_running")):
			_spawn_next_wave()

	_hud_throttle_acc += safe_dt
	var force_periodic: bool = _hud_throttle_acc >= HUD_THROTTLE_SEC
	if force_periodic:
		_hud_throttle_acc = 0.0
	_push_hud_delta(force_periodic)

func _extract_player_input(state: Dictionary, slot: int) -> Dictionary:
	var inputs_raw: Variant = state.get("inputs", null)
	if typeof(inputs_raw) == TYPE_DICTIONARY:
		var inputs_dict: Dictionary = inputs_raw as Dictionary
		var key: String = "p2" if slot == 1 else "p1"
		var slot_raw: Variant = inputs_dict.get(key, null)
		if typeof(slot_raw) == TYPE_DICTIONARY:
			return slot_raw as Dictionary
	if slot == 1:
		var p2_raw: Variant = state.get("p2Input", null)
		return p2_raw as Dictionary if typeof(p2_raw) == TYPE_DICTIONARY else {}
	var p1_raw: Variant = state.get("p1Input", null)
	return p1_raw as Dictionary if typeof(p1_raw) == TYPE_DICTIONARY else state

func _on_external_start(seed_val: int, mode_name: String, payload: Dictionary) -> void:
	_ensure_runtime_nodes()
	if _math_director == null:
		_init_systems()

	var gs: Node = get_node_or_null("/root/GameState")
	var cr: Node = get_node_or_null("/root/ContentRegistry")
	if gs == null:
		return

	# Store workshop bonuses first; GameState.get_effective_workshop_bonus zeroes them in competitive modes.
	var upg_raw: Variant = payload.get("upgrades", {})
	gs.set("workshop_bonuses", (upg_raw as Dictionary).duplicate(true) if typeof(upg_raw) == TYPE_DICTIONARY else {})

	_difficulty = str(payload.get("difficulty", "easy"))
	_grade_filter = str(payload.get("gradeFilter", "auto"))
	_math_mode = str(payload.get("mathMode", "mixed"))
	_equation_mode = bool(payload.get("equationMode", false)) or _math_mode == "equation"
	_hero_id = str(payload.get("heroId", "kla_sprinter"))
	_viewport_w = maxf(320.0, float(payload.get("viewportW", 640.0)))

	gs.set("difficulty", _difficulty)
	gs.set("grade_filter", _grade_filter)
	gs.set("math_mode", _math_mode)
	gs.set("equation_mode", "equation" if _equation_mode else "standard")

	var start_lives: int = 3 if (mode_name == "online" or mode_name == "versus" or mode_name == "daily" or mode_name == "local_2p_rival") else 5
	# Set gs.mode BEFORE evaluating competitive-guarded workshop bonuses so stale mode never leaks upgrades.
	gs.set("mode", mode_name)
	gs.call("start_run", mode_name, seed_val, start_lives + int(gs.call("get_effective_workshop_bonus", "starting_heart", 0.0)))

	_p2_enabled = (mode_name == "local_2p")
	_rival_enabled = (mode_name == "local_2p_rival" or mode_name == "online" or mode_name == "versus" or mode_name == "daily")
	_sync_players_visibility()
	if is_instance_valid(_rival_ghost):
		_rival_ghost.call("configure", _rival_enabled, "คู่แข่ง", 2)

	# Apply hero traits + competitive-guarded workshop bonuses
	var hero_data: Dictionary = cr.call("get_hero", _hero_id) as Dictionary if cr != null else {}
	var dash_bonus: float = float(gs.call("get_effective_workshop_bonus", "dash_cooldown", 0.0))
	var magnet_bonus: float = float(gs.call("get_effective_workshop_bonus", "coin_magnet_range", 0.0))
	_fever_bonus_sec = float(hero_data.get("fever_bonus_sec", 0.0)) + float(gs.call("get_effective_workshop_bonus", "fever_duration", 0.0))
	_boss_score_mult = maxf(1.0, float(hero_data.get("boss_score_mult", 1.0)))

	if is_instance_valid(_p1_runner):
		_p1_runner.reset_state()
		var traits: Dictionary = hero_data.duplicate(true)
		traits["dash_cd_mult"] = maxf(0.55, float(traits.get("dash_cd_mult", 1.0)) * (1.0 - dash_bonus))
		traits["pickup_radius_mult"] = float(traits.get("pickup_radius_mult", 1.0)) * (1.0 + magnet_bonus)
		_p1_runner.apply_hero_traits(traits)
		if hero_data.has("color"):
			_p1_runner.set("body_color", Color(str(hero_data["color"])))
		gs.set("shield_layers", int(traits.get("starting_barrier", 0)))
		_p1_runner.sync_input_bridge(_extract_player_input(payload, 0))
	if is_instance_valid(_p2_runner):
		_p2_runner.reset_state()
		_p2_runner.sync_input_bridge(_extract_player_input(payload, 1))

	_coins_collected = 0
	_beat_index = 0
	_explain_toast = ""
	_explain_timer = 0.0
	_wave_respawn_timer = 0.0
	_last_discrete_sig = ""
	_hud_throttle_acc = 0.0
	_hud_push_count = 0
	_last_round_end_payload.clear()

	_powerup_system.call("reset")
	_hazard_spawner.call("release_all")
	_boss_director.call("clear")
	_clear_gates()

	_track_rng = gs.call("make_rng", "track") as RandomNumberGenerator
	_boss_rng = gs.call("make_rng", "boss") as RandomNumberGenerator
	var math_rng: RandomNumberGenerator = gs.call("make_rng", "math") as RandomNumberGenerator
	_math_director.call("begin_session", math_rng, {
		"grade_filter": _grade_filter,
		"math_mode": _math_mode,
		"difficulty": _difficulty,
		"equation_mode": _equation_mode,
		"competitive": bool(gs.call("is_competitive_mode")),
		"max_choices": int(TRACK_DIRECTOR_SCRIPT.call("get_choice_count", _viewport_w)),
	})

	_apply_biome(0)
	if mode_name == "boss_rush":
		_spawn_biome_boss(0)
	_spawn_next_wave()
	_push_hud_delta(true)

func _on_external_pause(paused: bool) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.set("is_paused", paused)

func _on_bridge_state_updated(state: Dictionary) -> void:
	if is_instance_valid(_p1_runner):
		_p1_runner.apply_bridge_input(_extract_player_input(state, 0))
	if _p2_enabled and is_instance_valid(_p2_runner):
		_p2_runner.apply_bridge_input(_extract_player_input(state, 1))

func _on_versus_opponents(opponents: Array) -> void:
	if not _rival_enabled or not is_instance_valid(_rival_ghost) or opponents.is_empty():
		return
	var opp: Variant = opponents[0]
	if typeof(opp) == TYPE_DICTIONARY:
		var od: Dictionary = opp as Dictionary
		_rival_ghost.call("set_rival_state", int(od.get("score", 0)), int(od.get("lane", -1)))

func _on_runner_landed(slot: int, was_fast_fall: bool) -> void:
	if slot != 0 or not was_fast_fall or not is_instance_valid(_p1_runner):
		return
	if bool(_p1_runner.get("fast_fall_shockwave")) and _hazard_spawner != null:
		var cleared: int = int(_hazard_spawner.call("clear_all_hazards"))
		if cleared > 0:
			var gs: Node = get_node_or_null("/root/GameState")
			if gs != null:
				gs.call("add_score", cleared * 10, 0)
			_trigger_juice("medium")

func _apply_biome(idx: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var cr: Node = get_node_or_null("/root/ContentRegistry")
	var clamped: int = clampi(idx, 0, 5)
	if gs != null:
		gs.call("set_biome_index", clamped)
	var bdata: Dictionary = cr.call("get_biome_by_index", clamped) as Dictionary if cr != null else {}
	if not bdata.is_empty():
		var g_mult: float = float(bdata.get("gravity_mult", 1.0))
		var fric: float = float(bdata.get("lane_friction", 1.0))
		if is_instance_valid(_p1_runner):
			_p1_runner.call("set_biome_modifiers", g_mult, fric)
		if is_instance_valid(_p2_runner):
			_p2_runner.call("set_biome_modifiers", g_mult, fric)
		var pal: Variant = bdata.get("palette", {})
		if typeof(pal) == TYPE_DICTIONARY and not (pal as Dictionary).is_empty():
			_biome_palette = (pal as Dictionary).duplicate(true)
	queue_redraw()

func _spawn_biome_boss(idx: int) -> void:
	var cr: Node = get_node_or_null("/root/ContentRegistry")
	var bdata: Dictionary = cr.call("get_biome_by_index", clampi(idx, 0, 5)) as Dictionary if cr != null else {}
	var boss_id: String = str(bdata.get("boss_id", "gale_mill_guardian"))
	var boss_data: Dictionary = cr.call("get_boss", boss_id) as Dictionary if cr != null else {}
	if boss_data.is_empty():
		return
	_boss_director.call("spawn_boss", boss_data, _boss_rng)
	if is_instance_valid(_boss_entity):
		_boss_entity.call("apply_state", _boss_director.call("get_hud_state") as Dictionary)

func _spawn_next_wave() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or _math_director == null or _track_director == null:
		return
	_clear_gates()

	var beat: Dictionary = _track_director.call("get_beat", _beat_index) as Dictionary
	_current_beat_id = str(beat.get("id", "flow"))
	var biome_id: String = str(gs.get("current_biome_id"))
	var mode_now: String = str(gs.get("mode"))

	if mode_now != "boss_rush" and _current_beat_id == "boss_gate" and not bool(_boss_director.get("active")):
		_spawn_biome_boss(int(gs.get("biome_index")))

	var choice_lanes: Array = TRACK_DIRECTOR_SCRIPT.call("get_choice_lanes", _viewport_w) as Array
	var force_eq: bool = _equation_mode or bool(_boss_director.call("should_force_equation"))
	_current_problem = _math_director.call("next_problem", force_eq, choice_lanes.size()) as Dictionary

	var choices: Array = _current_problem.get("choices", []) as Array
	var answer: int = int(_current_problem.get("answer", 0))
	var correct_lane: int = choice_lanes[0]
	for i: int in range(mini(choices.size(), choice_lanes.size())):
		if int(choices[i]) == answer:
			correct_lane = choice_lanes[i]
			break

	var safe_spd: float = float(TRACK_DIRECTOR_SCRIPT.call("compute_safe_scroll_speed", _viewport_w, _difficulty))
	var dda_mult: float = float(TRACK_DIRECTOR_SCRIPT.call("compute_adaptive_speed_mult", int(gs.get("streak")), bool(gs.call("is_competitive_mode"))))
	_current_wave = _track_director.call(
		"generate_wave",
		_track_rng,
		biome_id,
		_current_beat_id,
		correct_lane,
		choice_lanes,
		_difficulty,
		_viewport_w,
		safe_spd * dda_mult
	) as Dictionary
	_current_scroll_speed = float(_current_wave.get("scroll_speed", 92.0))
	_wave_gate_x = float(_current_wave.get("gate_x", 690.0))
	_wave_spawn_x = _wave_gate_x
	_wave_resolved = false

	_hazard_spawner.call("spawn_wave", _current_wave)

	for i: int in range(mini(choices.size(), choice_lanes.size())):
		var li: int = choice_lanes[i]
		var val: int = int(choices[i])
		var gate: Node2D = ANSWER_GATE_SCRIPT.new() as Node2D
		gate.call("configure", _wave_gate_x, li, RunnerController.LANE_Y[li], val, val == answer, i)
		_gate_layer.add_child(gate)
		_gate_nodes.append(gate)

	if not bool(_boss_director.get("active")):
		_beat_index += 1
	_push_hud_delta(true)

func _step_gates(dt: float, scroll_speed: float) -> void:
	if _gate_nodes.is_empty():
		return
	_wave_gate_x -= scroll_speed * dt
	var hit_gate: Node2D = null
	var hit_slot: int = 0
	for gate: Node2D in _gate_nodes:
		if not is_instance_valid(gate):
			continue
		gate.set("x", _wave_gate_x)
		gate.call("sync_visual")
		if not _wave_resolved:
			if is_instance_valid(_p1_runner) and bool(_p1_runner.call("overlaps_25d", _wave_gate_x, float(gate.get("half_w")), float(gate.get("lane_y")), float(gate.get("z_min")), float(gate.get("z_max")))):
				hit_gate = gate
				hit_slot = 0
			elif _p2_enabled and is_instance_valid(_p2_runner) and bool(_p2_runner.call("overlaps_25d", _wave_gate_x, float(gate.get("half_w")), float(gate.get("lane_y")), float(gate.get("z_min")), float(gate.get("z_max")))):
				hit_gate = gate
				hit_slot = 1

	if hit_gate != null and not _wave_resolved:
		_resolve_gate_hit(hit_gate, hit_slot)
	elif not _wave_resolved and _wave_gate_x < TRACK_DIRECTOR_SCRIPT.RUNNER_X - 64.0:
		_resolve_missed_wave()

func _resolve_gate_hit(gate: Node2D, slot: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null:
		return
	_wave_resolved = true
	var is_correct: bool = bool(gate.get("is_correct"))
	# Reveal strictly AFTER collision (No-Spoiler Pedagogy).
	gate.call("reveal_result", is_correct)
	_wave_respawn_timer = 0.55

	var mres: Dictionary = _math_director.call("record_answer", _current_problem, is_correct) as Dictionary
	gs.set("mistake_log", _math_director.call("get_mistake_log"))
	gs.set("topic_stats", _math_director.call("get_topic_stats"))
	gs.call("set_streak", int(mres.get("streak", 0)))
	gs.call("set_fever", bool(mres.get("fever", false)))

	if is_correct:
		var score_mult: float = float(_powerup_system.call("get_score_mult")) * (1.5 if bool(mres.get("fever", false)) else 1.0)
		var pts: int = int(round(10.0 * score_mult))
		gs.call("add_score", pts, slot)
		if is_instance_valid(_p1_runner) and slot == 0:
			_p1_runner.call("reduce_dash_cooldown", 0.35)
		var syn: String = str(mres.get("synergy_triggered", ""))
		if not syn.is_empty():
			gs.set("active_synergy", syn)
			_powerup_system.call("apply_synergy", syn, gs, _p1_runner, _hazard_spawner, _fever_bonus_sec)
		if bool(_boss_director.get("active")):
			_boss_director.call("resolve_answer", true, 1)
		_trigger_juice("small")
	else:
		_explain_toast = str(mres.get("explain", ""))
		_explain_timer = 2.4
		if _difficulty != "very_easy" and str(gs.get("mode")) != "practice":
			_damage_runner(slot)
		if bool(_boss_director.get("active")):
			_boss_director.call("resolve_answer", false, 1)
		_trigger_juice("medium")
	_push_hud_delta(true)

func _resolve_missed_wave() -> void:
	_wave_resolved = true
	_wave_respawn_timer = 0.35
	var mres: Dictionary = _math_director.call("record_answer", _current_problem, false) as Dictionary
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.set("mistake_log", _math_director.call("get_mistake_log"))
		gs.set("topic_stats", _math_director.call("get_topic_stats"))
		gs.call("set_streak", 0)
		gs.call("set_fever", false)
	_explain_toast = str(mres.get("explain", ""))
	_explain_timer = 2.0
	_push_hud_delta(true)

func _handle_collision_events(events: Array, slot: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null:
		return
	var runner: Node2D = _p2_runner if slot == 1 else _p1_runner
	for ev_v: Variant in events:
		if typeof(ev_v) != TYPE_DICTIONARY:
			continue
		var ev: Dictionary = ev_v as Dictionary
		var t: String = str(ev.get("type", ""))
		if t == "bounce":
			_trigger_juice("small")
		elif t == "shatter":
			gs.call("add_score", int(ev.get("score", 25)), slot)
			_trigger_juice("medium")
		elif t == "slow":
			_trigger_juice("small")
		elif t == "hit":
			_damage_runner(slot)
		elif t == "pickup":
			var pid: String = str(ev.get("pickup_id", "coin"))
			if pid == "coin":
				_coins_collected += 1
				var cpts: int = int(round(float(ev.get("value", 10)) * float(_powerup_system.call("get_score_mult"))))
				gs.call("add_score", cpts, slot)
			else:
				_powerup_system.call("apply_pickup", pid, gs, runner, _hazard_spawner, _fever_bonus_sec)
				_trigger_juice("small")

func _damage_runner(slot: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or not bool(gs.get("is_running")):
		return
	var runner: Node2D = _p2_runner if slot == 1 else _p1_runner
	if _powerup_system != null and bool(_powerup_system.call("consume_shield", gs)):
		if is_instance_valid(runner):
			runner.set("hurt_iframe_timer", 0.9)
		_trigger_juice("small")
		return
	if is_instance_valid(runner):
		runner.set("hurt_iframe_timer", 1.1)
	var next_lives: int = int(gs.get("lives")) - 1
	gs.call("set_lives", next_lives)
	_trigger_juice("medium")
	if next_lives <= 0:
		_finish_run(false, "out_of_lives")

func _on_boss_spawned(_id: String, b_name: String, max_hp: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.set("boss_active", true)
		gs.set("boss_name_th", b_name)
		gs.set("boss_hp", max_hp)
		gs.set("boss_max_hp", max_hp)
		gs.set("boss_phase", 1)

func _on_boss_phase_changed(_id: String, phase: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.set("boss_phase", phase)
	_trigger_juice("large")

func _on_boss_damaged(_id: String, hp: int, max_hp: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.set("boss_hp", hp)
		gs.set("boss_max_hp", max_hp)
	_trigger_juice("medium")

func _on_boss_defeated(_id: String, reward_score: int, reward_stars: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null:
		return
	gs.set("boss_active", false)
	gs.set("boss_defeated_count", int(gs.get("boss_defeated_count")) + 1)
	if _hazard_spawner != null:
		_hazard_spawner.call("clear_boss_hazards")
	gs.call("add_score", int(round(float(reward_score) * _boss_score_mult)), 0)
	var star_bonus: float = 1.0 + float(gs.call("get_effective_workshop_bonus", "star_bonus", 0.0))
	gs.set("runner_stars_earned", int(gs.get("runner_stars_earned")) + int(round(float(reward_stars) * star_bonus)))
	_trigger_juice("large")

	var cur_idx: int = int(gs.get("biome_index"))
	var mode_now: String = str(gs.get("mode"))
	if mode_now == "adventure" or mode_now == "boss_rush":
		if cur_idx >= 5:
			_finish_run(true, "all_bosses_cleared")
			return
		_apply_biome(cur_idx + 1)
		_beat_index = 0
		if mode_now == "boss_rush":
			_spawn_biome_boss(cur_idx + 1)
	else:
		_apply_biome((cur_idx + 1) % 6)
		_beat_index = 0

func force_end_run(won: bool, reason: String = "manual") -> void:
	_finish_run(won, reason)

func _finish_run(won: bool, reason: String) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null:
		return
	var score_val: int = int(gs.get("score"))
	var stars: int = 0
	for thr: int in STAR_THRESHOLDS:
		if score_val >= thr:
			stars += 1
	var mastery_pct: int = int(_math_director.call("get_mastery_pct")) if _math_director != null else 0
	var mistakes: Array = _math_director.call("get_mistake_log") as Array if _math_director != null else []
	var tstats: Dictionary = _math_director.call("get_topic_stats") as Dictionary if _math_director != null else {}
	var r_stars: int = int(gs.get("runner_stars_earned")) + int(_coins_collected / 3)
	gs.set("runner_stars_earned", r_stars)

	_last_round_end_payload = {
		"won": won,
		"reason": reason,
		"mode": str(gs.get("mode")),
		"score": score_val,
		"p2Score": int(gs.get("p2_score")),
		"stars": stars,
		"bossesDefeated": int(gs.get("boss_defeated_count")),
		"runnerStars": r_stars,
		"topicStats": tstats,
		"mistakeLog": mistakes,
		"masteryPct": mastery_pct,
	}
	gs.call("end_run", won, reason)
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if bridge != null:
		bridge.call("push_round_end", _last_round_end_payload)

func _build_hud_payload() -> Dictionary:
	var gs: Node = get_node_or_null("/root/GameState")
	var cr: Node = get_node_or_null("/root/ContentRegistry")
	if gs == null:
		return {}
	var b_idx: int = int(gs.get("biome_index"))
	var b_data: Dictionary = cr.call("get_biome_by_index", b_idx) as Dictionary if cr != null else {}
	var read_prog: float = clampf((_wave_spawn_x - _wave_gate_x) / maxf(1.0, _wave_spawn_x - TRACK_DIRECTOR_SCRIPT.RUNNER_X), 0.0, 1.0)
	var dash_cd: float = 0.0
	if is_instance_valid(_p1_runner):
		var max_cd: float = maxf(0.1, RunnerController.DASH_COOLDOWN * float(_p1_runner.get("dash_cd_mult")))
		dash_cd = clampf(float(_p1_runner.get("dash_cooldown_timer")) / max_cd, 0.0, 1.0)
	var time_left: float = maxf(0.0, TIME_ATTACK_SEC - float(gs.get("elapsed_sec"))) if str(gs.get("mode")) == "time_attack" else -1.0

	return {
		"score": int(gs.get("score")),
		"p2Score": int(gs.get("p2_score")),
		"lives": int(gs.get("lives")),
		"maxLives": int(gs.get("max_lives")),
		"shield": int(gs.get("shield_layers")),
		"streak": int(gs.get("streak")),
		"fever": bool(gs.get("fever_active")),
		"biomeIndex": b_idx,
		"biomeName": str(b_data.get("name_th", "")),
		"beatType": _current_beat_id,
		"prompt": str(_current_problem.get("prompt", "")),
		"readProgress": snappedf(read_prog, 0.01),
		"dashCdRatio": snappedf(dash_cd, 0.01),
		"timeLeft": snappedf(time_left, 0.1) if time_left >= 0.0 else -1.0,
		"boss": _boss_director.call("get_hud_state") if _boss_director != null else {"active": false},
		"synergy": str(gs.get("active_synergy")),
		"activeBuffs": _powerup_system.call("get_hud_buffs") if _powerup_system != null else {},
		"explainToast": _explain_toast,
	}

func _push_hud_delta(allow_continuous: bool = false) -> void:
	var payload: Dictionary = _build_hud_payload()
	if payload.is_empty():
		return
	var boss_dict: Dictionary = payload["boss"] as Dictionary
	var boss_disc: String = "%s|%s|%d|%d|%d|%d" % [
		str(bool(boss_dict.get("active", false))),
		str(boss_dict.get("id", "")),
		int(boss_dict.get("hp", 0)),
		int(boss_dict.get("maxHp", 0)),
		int(boss_dict.get("phase", 1)),
		int(boss_dict.get("telegraphLane", -1)),
	]
	var disc_sig: String = "%d|%d|%d|%d|%d|%s|%d|%s|%s|%s|%s|%s" % [
		int(payload["score"]),
		int(payload["p2Score"]),
		int(payload["lives"]),
		int(payload["shield"]),
		int(payload["streak"]),
		str(payload["fever"]),
		int(payload["biomeIndex"]),
		str(payload["beatType"]),
		str(payload["prompt"]),
		boss_disc,
		str(payload["synergy"]),
		str(payload["explainToast"]),
	]
	if disc_sig != _last_discrete_sig or allow_continuous:
		_last_discrete_sig = disc_sig
		_last_hud_snapshot = payload.duplicate(true)
		_hud_push_count += 1
		var bridge: Node = get_node_or_null("/root/KampaiBridge")
		if bridge != null:
			bridge.call("push_hud", _last_hud_snapshot)

func get_hud_push_count() -> int:
	return _hud_push_count

func reset_hud_push_count() -> void:
	_hud_push_count = 0

func get_last_hud_snapshot() -> Dictionary:
	return _last_hud_snapshot.duplicate(true)

func get_last_round_end_payload() -> Dictionary:
	return _last_round_end_payload.duplicate(true)

func _trigger_juice(tier: String) -> void:
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null and is_instance_valid(_p1_runner):
		juice.call("feedback", _p1_runner.position, tier, _p1_runner)

func _clear_gates() -> void:
	for gate: Node2D in _gate_nodes:
		if is_instance_valid(gate):
			gate.free()
	_gate_nodes.clear()

func _sync_players_visibility() -> void:
	if is_instance_valid(_p2_runner):
		_p2_runner.visible = _p2_enabled
		_p2_runner.process_mode = Node.PROCESS_MODE_INHERIT if _p2_enabled else Node.PROCESS_MODE_DISABLED

func _draw() -> void:
	var sky_top := Color(str(_biome_palette.get("sky_top", "#0f172a")))
	var sky_mid := Color(str(_biome_palette.get("sky_mid", "#1e293b")))
	var ground := Color(str(_biome_palette.get("ground", "#172033")))
	var lane_a := Color(str(_biome_palette.get("lane_a", "#1e293b")))
	var lane_b := Color(str(_biome_palette.get("lane_b", "#243247")))
	var border := Color(str(_biome_palette.get("border", "#334155")))
	var accent := Color(str(_biome_palette.get("accent", "#38bdf8")))

	draw_rect(Rect2(0.0, 0.0, 640.0, 126.0), sky_top)
	draw_rect(Rect2(0.0, 68.0, 640.0, 58.0), sky_mid)
	draw_rect(Rect2(0.0, 126.0, 640.0, 234.0), ground)

	var lane_ys: Array[float] = RUNNER_SCRIPT.LANE_Y
	for i: int in range(lane_ys.size()):
		var ly: float = lane_ys[i]
		var band_color: Color = lane_a if i % 2 == 0 else lane_b
		draw_rect(Rect2(0.0, ly - 24.0, 640.0, 48.0), band_color)
		draw_line(Vector2(0.0, ly - 24.0), Vector2(640.0, ly - 24.0), border, 2.0)
		draw_line(Vector2(0.0, ly), Vector2(640.0, ly), Color(accent, 0.20), 1.0)
	draw_line(Vector2(0.0, 320.0), Vector2(640.0, 320.0), border, 2.0)
