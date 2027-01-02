extends Node2D
## Live Gameplay Orchestrator for Math Runner (M3 v5.0-rc).
## Connects ContentRegistry, GameState, KampaiAudio, KampaiJuice, KampaiBridge,
## Hi-bit BiomeParallax, AudioDirector, 4 GL Compatibility shaders,
## Character Studio Base64 PNG bridge, floating combat text pool, and all entities.

const RUNNER_SCRIPT: GDScript = preload("res://scripts/runner_controller.gd")
const MATH_DIRECTOR_SCRIPT: GDScript = preload("res://scripts/systems/math_director.gd")
const TRACK_DIRECTOR_SCRIPT: GDScript = preload("res://scripts/systems/track_director.gd")
const HAZARD_SPAWNER_SCRIPT: GDScript = preload("res://scripts/systems/hazard_spawner.gd")
const BOSS_DIRECTOR_SCRIPT: GDScript = preload("res://scripts/systems/boss_director.gd")
const POWERUP_SYSTEM_SCRIPT: GDScript = preload("res://scripts/systems/powerup_system.gd")
const BIOME_PARALLAX_SCRIPT: GDScript = preload("res://scripts/systems/biome_parallax.gd")
const AUDIO_DIRECTOR_SCRIPT: GDScript = preload("res://scripts/systems/audio_director.gd")
const CUSTOM_SPRITE_LOADER: GDScript = preload("res://scripts/systems/custom_sprite_loader.gd")
const ANSWER_GATE_SCRIPT: GDScript = preload("res://scripts/entities/answer_gate.gd")
const BOSS_ENTITY_SCRIPT: GDScript = preload("res://scripts/entities/boss_entity.gd")
const RIVAL_GHOST_SCRIPT: GDScript = preload("res://scripts/entities/rival_ghost.gd")
const SPEED_LINES_SHADER: Shader = preload("res://shaders/speed_lines.gdshader")
const BIOME_TINT_SHADER: Shader = preload("res://shaders/biome_tint.gdshader")
const RUNNER_FX_FRAMES: SpriteFrames = preload("res://assets/sprites/fx/runner_fx.tres")

const HUD_THROTTLE_SEC: float = 0.10
const TIME_ATTACK_SEC: float = 60.0
const STAR_THRESHOLDS: Array[int] = [80, 200, 400]
const MAX_POPUPS: int = 10
const MAX_FX_BURSTS: int = 12

@onready var _camera: Camera2D = $GameCamera
@onready var _p1_runner: Node2D = $P1Runner
@onready var _p2_runner: Node2D = $P2Runner

var _parallax: Node2D = null
var _audio_director: Node = null
var _world_layer: Node2D = null
var _gate_layer: Node2D = null
var _boss_entity: Node2D = null
var _rival_ghost: Node2D = null
var _overlay_layer: CanvasLayer = null
var _biome_tint_rect: ColorRect = null
var _biome_tint_mat: ShaderMaterial = null
var _speed_lines_rect: ColorRect = null
var _speed_lines_mat: ShaderMaterial = null
var _popup_layer: Node2D = null
var _popups: Array[Dictionary] = []
var _fx_layer: Node2D = null
var _fx_pool: Array[AnimatedSprite2D] = []
var _fx_cursor: int = 0

var _math_director: RefCounted = null
var _track_director: RefCounted = null
var _hazard_spawner: RefCounted = null
var _boss_director: RefCounted = null
var _powerup_system: RefCounted = null

var _track_rng: RandomNumberGenerator = RandomNumberGenerator.new()
var _boss_rng: RandomNumberGenerator = RandomNumberGenerator.new()
var _rival_rng: RandomNumberGenerator = RandomNumberGenerator.new()

var _p2_enabled: bool = false
var _rival_enabled: bool = false
var _local_rival_active: bool = false
var _local_rival_name: String = "คู่แข่ง"
var _local_rival_score: int = 0
var _local_rival_next_tick: float = 6.2
var _local_rival_lane: int = 2
var _viewport_w: float = 640.0
var _difficulty: String = "easy"
var _grade_filter: String = "auto"
var _math_mode: String = "mixed"
var _equation_mode: bool = false
var _hero_id: String = "kla_sprinter"
var _last_custom_sig: String = ""
var _shader_time: float = 0.0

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
var _biomes_cleared_this_run: Array[String] = []

var _hud_throttle_acc: float = 0.0
var _hud_push_count: int = 0
var _last_discrete_sig: String = ""
var _last_hud_snapshot: Dictionary = {}
var _last_round_end_payload: Dictionary = {}
var _boss_score_mult: float = 1.0
var _fever_bonus_sec: float = 0.0
var _shield_recharge_bonus: float = 0.0
var _shield_recharge_progress: int = 0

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

	if is_instance_valid(_p1_runner):
		if not _p1_runner.is_connected("landed", _on_runner_landed):
			_p1_runner.connect("landed", _on_runner_landed)
		if not _p1_runner.is_connected("jumped", _on_runner_jumped):
			_p1_runner.connect("jumped", _on_runner_jumped)
		if not _p1_runner.is_connected("slid", _on_runner_slid):
			_p1_runner.connect("slid", _on_runner_slid)
		if not _p1_runner.is_connected("dashed", _on_runner_dashed):
			_p1_runner.connect("dashed", _on_runner_dashed)
		if not _p1_runner.is_connected("lane_changed", _on_runner_lane_changed):
			_p1_runner.connect("lane_changed", _on_runner_lane_changed)

	_apply_biome(0)
	if OS.has_feature("web"):
		if is_instance_valid(_p1_runner):
			_p1_runner.set("use_input_map", false)
		if is_instance_valid(_p2_runner):
			_p2_runner.set("use_input_map", false)
	_sync_players_visibility()

func _exit_tree() -> void:
	_clear_gates()
	clear_fx_bursts()
	if _hazard_spawner != null:
		_hazard_spawner.call("cleanup")
	if _boss_director != null:
		_boss_director.call("clear")

func _ensure_runtime_nodes() -> void:
	if _parallax == null:
		_parallax = BIOME_PARALLAX_SCRIPT.new() as Node2D
		_parallax.name = "BiomeParallax"
		add_child(_parallax)
		move_child(_parallax, 0)
	if _audio_director == null:
		_audio_director = AUDIO_DIRECTOR_SCRIPT.new() as Node
		_audio_director.name = "AudioDirector"
		add_child(_audio_director)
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
	if _popup_layer == null:
		_popup_layer = Node2D.new()
		_popup_layer.name = "FloatingTextLayer"
		_popup_layer.z_index = 40
		add_child(_popup_layer)
	if _fx_layer == null:
		_fx_layer = Node2D.new()
		_fx_layer.name = "FxBurstLayer"
		_fx_layer.z_index = 35
		add_child(_fx_layer)
		_fx_pool.clear()
		for _fi: int in range(MAX_FX_BURSTS):
			var sp := AnimatedSprite2D.new()
			sp.sprite_frames = RUNNER_FX_FRAMES
			sp.centered = true
			sp.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
			sp.visible = false
			sp.animation_finished.connect(_on_fx_burst_finished.bind(sp))
			_fx_layer.add_child(sp)
			_fx_pool.append(sp)
	if _overlay_layer == null:
		_overlay_layer = CanvasLayer.new()
		_overlay_layer.name = "ShaderOverlayLayer"
		_overlay_layer.layer = 2
		add_child(_overlay_layer)

		_biome_tint_rect = ColorRect.new()
		_biome_tint_rect.name = "BiomeTintRect"
		_biome_tint_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
		_biome_tint_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_biome_tint_mat = ShaderMaterial.new()
		_biome_tint_mat.shader = BIOME_TINT_SHADER
		_biome_tint_rect.material = _biome_tint_mat
		_overlay_layer.add_child(_biome_tint_rect)

		_speed_lines_rect = ColorRect.new()
		_speed_lines_rect.name = "SpeedLinesRect"
		_speed_lines_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
		_speed_lines_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_speed_lines_mat = ShaderMaterial.new()
		_speed_lines_mat.shader = SPEED_LINES_SHADER
		_speed_lines_mat.set_shader_parameter("intensity", 0.0)
		_speed_lines_rect.material = _speed_lines_mat
		_overlay_layer.add_child(_speed_lines_rect)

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
	_shader_time += delta
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if is_instance_valid(_camera) and juice != null:
		_camera.offset = juice.call("sample_camera_offset", delta) as Vector2
		_camera.rotation = float(juice.call("sample_camera_roll"))
	_update_overlay_shaders()
	_step_popups(delta)

func _update_overlay_shaders() -> void:
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	var gs: Node = get_node_or_null("/root/GameState")
	var reduced: bool = juice != null and (bool(juice.get("reduce_flash")) or bool(juice.get("reduce_shake")))
	if _biome_tint_mat != null:
		_biome_tint_mat.set_shader_parameter("time_sec", _shader_time)
		_biome_tint_mat.set_shader_parameter("reduced_motion", 1.0 if reduced else 0.0)
	if _speed_lines_mat != null:
		var fever_on: bool = gs != null and bool(gs.get("fever_active"))
		var dashing: bool = is_instance_valid(_p1_runner) and bool(_p1_runner.get("is_dashing"))
		var running: bool = gs != null and bool(gs.get("is_running")) and not bool(gs.get("is_paused"))
		var cruise_i: float = 0.16 if (running and _current_scroll_speed >= 215.0) else 0.0
		var target_i: float = 0.85 if dashing else (0.55 if fever_on else cruise_i)
		_speed_lines_mat.set_shader_parameter("intensity", target_i)
		_speed_lines_mat.set_shader_parameter("scroll_time", _shader_time)
		_speed_lines_mat.set_shader_parameter("reduced_motion", 1.0 if reduced else 0.0)
	if _is_reduce_flash() and get_fx_pool_active_count() > 0:
		clear_fx_bursts()

func _is_reduce_flash() -> bool:
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	return juice != null and bool(juice.get("reduce_flash"))

func _on_fx_burst_finished(sp: AnimatedSprite2D) -> void:
	if is_instance_valid(sp):
		sp.stop()
		sp.visible = false

func spawn_fx_burst(clip_name: String, world_pos: Vector2, scale_val: float = 1.0) -> AnimatedSprite2D:
	if _is_reduce_flash():
		clear_fx_bursts()
		return null
	if _fx_layer == null or _fx_pool.is_empty():
		return null
	if RUNNER_FX_FRAMES == null or not RUNNER_FX_FRAMES.has_animation(clip_name):
		return null
	var chosen: AnimatedSprite2D = null
	for sp: AnimatedSprite2D in _fx_pool:
		if is_instance_valid(sp) and not sp.visible:
			chosen = sp
			break
	if chosen == null:
		chosen = _fx_pool[_fx_cursor % _fx_pool.size()]
		_fx_cursor = (_fx_cursor + 1) % _fx_pool.size()
	if not is_instance_valid(chosen):
		return null
	chosen.position = world_pos
	chosen.scale = Vector2(scale_val, scale_val)
	chosen.visible = true
	chosen.animation = StringName(clip_name)
	chosen.frame = 0
	chosen.frame_progress = 0.0
	chosen.play(StringName(clip_name))
	return chosen

func clear_fx_bursts() -> void:
	for sp: AnimatedSprite2D in _fx_pool:
		if is_instance_valid(sp):
			sp.stop()
			sp.visible = false

func get_fx_pool_active_count() -> int:
	var n: int = 0
	for sp: AnimatedSprite2D in _fx_pool:
		if is_instance_valid(sp) and sp.visible:
			n += 1
	return n

func get_fx_layer() -> Node2D:
	return _fx_layer

func _spawn_popup(pos: Vector2, text: String, col: Color = Color("#fef08a")) -> void:
	if _popup_layer == null:
		return
	while _popups.size() >= MAX_POPUPS:
		var old: Dictionary = _popups.pop_front() as Dictionary
		var old_lbl: Label = old.get("label", null) as Label
		if is_instance_valid(old_lbl):
			old_lbl.queue_free()
	var lbl := Label.new()
	lbl.text = text
	lbl.position = pos + Vector2(-24.0, -56.0)
	lbl.add_theme_font_size_override("font_size", 14)
	lbl.add_theme_color_override("font_color", col)
	lbl.add_theme_color_override("font_outline_color", Color("#131C35"))
	lbl.add_theme_constant_override("outline_size", 3)
	_popup_layer.add_child(lbl)
	_popups.append({"label": lbl, "life": 0.72, "max_life": 0.72})

func _step_popups(dt: float) -> void:
	if _popups.is_empty():
		return
	var kept: Array[Dictionary] = []
	for p: Dictionary in _popups:
		var lbl: Label = p["label"] as Label
		var life: float = float(p["life"]) - dt
		if life <= 0.0 or not is_instance_valid(lbl):
			if is_instance_valid(lbl):
				lbl.queue_free()
			continue
		p["life"] = life
		lbl.position.y -= 28.0 * dt
		lbl.modulate.a = clampf(life / float(p["max_life"]), 0.0, 1.0)
		kept.append(p)
	_popups = kept

func _apply_custom_sprites(payload: Dictionary) -> void:
	var cs_raw: Variant = payload.get("customSprites", null)
	if typeof(cs_raw) != TYPE_DICTIONARY:
		return
	var cs: Dictionary = cs_raw as Dictionary
	var p1_b64: String = str(cs.get("p1B64", ""))
	var p2_b64: String = str(cs.get("p2B64", ""))
	var use_p1: bool = bool(cs.get("useCustomP1", false))
	var use_p2: bool = bool(cs.get("useCustomP2", false))
	var sig: String = "%s|%d|%s|%d" % [str(use_p1), p1_b64.hash(), str(use_p2), p2_b64.hash()]
	if sig == _last_custom_sig:
		return
	_last_custom_sig = sig

	if is_instance_valid(_p1_runner):
		var tex1: ImageTexture = CUSTOM_SPRITE_LOADER.call("decode_png_base64", p1_b64) as ImageTexture if use_p1 else null
		_p1_runner.call("set_custom_sprite_texture", tex1, tex1 != null)
	if is_instance_valid(_p2_runner):
		var tex2: ImageTexture = CUSTOM_SPRITE_LOADER.call("decode_png_base64", p2_b64) as ImageTexture if use_p2 else null
		_p2_runner.call("set_custom_sprite_texture", tex2, tex2 != null)
	if is_instance_valid(_rival_ghost):
		var rtex: ImageTexture = CUSTOM_SPRITE_LOADER.call("decode_png_base64", p2_b64) as ImageTexture if use_p2 else null
		_rival_ghost.call("set_custom_sprite_texture", rtex)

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
	var eff_speed: float = _current_scroll_speed * pw_speed_mult * slow_debuff
	var gate_speed: float = minf(_current_scroll_speed, eff_speed)
	var anim_scale: float = clampf(eff_speed / 155.0, 1.0, 1.75)
	if is_instance_valid(_p1_runner):
		_p1_runner.call("set_run_speed_scale", anim_scale)
	if _p2_enabled and is_instance_valid(_p2_runner):
		_p2_runner.call("set_run_speed_scale", anim_scale)

	if is_instance_valid(_parallax):
		_parallax.call("step", safe_dt, eff_speed)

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
		if not fired_attacks.is_empty() and is_instance_valid(_boss_entity) and _boss_entity.has_method("trigger_attack"):
			_boss_entity.call("trigger_attack")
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
		if _local_rival_active:
			_step_local_rival(elapsed, gs)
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

	var upg_raw: Variant = payload.get("upgrades", {})
	gs.set("workshop_bonuses", (upg_raw as Dictionary).duplicate(true) if typeof(upg_raw) == TYPE_DICTIONARY else {})

	_difficulty = str(payload.get("difficulty", "easy"))
	_grade_filter = str(payload.get("gradeFilter", "auto"))
	_math_mode = str(payload.get("mathMode", "mixed"))
	_equation_mode = bool(payload.get("equationMode", false)) or _math_mode == "equation"
	_hero_id = str(payload.get("heroId", "kla_sprinter"))
	var p2_hero_id: String = str(payload.get("p2HeroId", "volt_fox"))
	var start_biome: int = clampi(int(payload.get("biomeIndex", 0)), 0, 5)
	_viewport_w = maxf(320.0, float(payload.get("viewportW", 640.0)))

	gs.set("difficulty", _difficulty)
	gs.set("grade_filter", _grade_filter)
	gs.set("math_mode", _math_mode)
	gs.set("equation_mode", "equation" if _equation_mode else "standard")

	var start_lives: int = 3 if (mode_name == "online" or mode_name == "versus" or mode_name == "daily" or mode_name == "local_2p_rival") else 5
	gs.set("mode", mode_name)
	gs.call("start_run", mode_name, seed_val, start_lives + int(gs.call("get_effective_workshop_bonus", "starting_heart", 0.0)))

	_p2_enabled = (mode_name == "local_2p")
	_rival_enabled = (mode_name == "local_2p_rival" or mode_name == "online" or mode_name == "versus" or mode_name == "daily")
	_local_rival_active = (mode_name == "local_2p_rival")
	var r_name: String = str(payload.get("rivalName", "คู่แข่ง")).strip_edges().substr(0, 16)
	_local_rival_name = r_name if not r_name.is_empty() else "คู่แข่ง"
	_local_rival_score = 0
	_local_rival_lane = 2
	_rival_rng = gs.call("make_rng", "rival_ghost") as RandomNumberGenerator
	_local_rival_next_tick = _rival_rng.randf_range(5.6, 6.8)
	_sync_players_visibility()
	if is_instance_valid(_rival_ghost):
		_rival_ghost.call("configure", _rival_enabled, _local_rival_name, _local_rival_lane)

	var hero_data: Dictionary = cr.call("get_hero", _hero_id) as Dictionary if cr != null else {}
	var dash_bonus: float = float(gs.call("get_effective_workshop_bonus", "dash_cooldown", 0.0))
	var magnet_bonus: float = float(gs.call("get_effective_workshop_bonus", "coin_magnet_range", 0.0))
	_shield_recharge_bonus = maxf(0.0, float(gs.call("get_effective_workshop_bonus", "shield_recharge", 0.0)))
	_shield_recharge_progress = 0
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
		var p2_hero_data: Dictionary = cr.call("get_hero", p2_hero_id) as Dictionary if cr != null else {}
		if not p2_hero_data.is_empty():
			var p2_traits: Dictionary = p2_hero_data.duplicate(true)
			_p2_runner.apply_hero_traits(p2_traits)
			if p2_hero_data.has("color"):
				_p2_runner.set("body_color", Color(str(p2_hero_data["color"])))
		_p2_runner.sync_input_bridge(_extract_player_input(payload, 1))

	_last_custom_sig = ""
	_apply_custom_sprites(payload)

	_coins_collected = 0
	_biomes_cleared_this_run.clear()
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
	clear_fx_bursts()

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

	_apply_biome(start_biome)
	if _audio_director != null:
		_audio_director.call("set_fever_intensity", false)
		_audio_director.call("clear_duck")
	if mode_name == "boss_rush":
		_spawn_biome_boss(start_biome)
	_spawn_next_wave()
	_push_hud_delta(true)

func _on_external_pause(paused: bool) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.set("is_paused", paused)

func _on_bridge_state_updated(state: Dictionary) -> void:
	_apply_custom_sprites(state)
	if is_instance_valid(_p1_runner):
		_p1_runner.apply_bridge_input(_extract_player_input(state, 0))
	if _p2_enabled and is_instance_valid(_p2_runner):
		_p2_runner.apply_bridge_input(_extract_player_input(state, 1))

func _step_local_rival(elapsed: float, gs: Node) -> void:
	var advanced: bool = false
	while elapsed >= _local_rival_next_tick:
		_local_rival_score += _rival_rng.randi_range(10, 14)
		_local_rival_lane = _rival_rng.randi_range(0, 3)
		_local_rival_next_tick += _rival_rng.randf_range(5.6, 6.8)
		advanced = true
	if advanced:
		gs.set("p2_score", _local_rival_score)
		if is_instance_valid(_rival_ghost):
			_rival_ghost.call("set_rival_state", _local_rival_score, _local_rival_lane, _local_rival_name)

func _on_versus_opponents(opponents: Array) -> void:
	if not _rival_enabled or not is_instance_valid(_rival_ghost) or opponents.is_empty():
		return
	var opp: Variant = opponents[0]
	if typeof(opp) == TYPE_DICTIONARY:
		var od: Dictionary = opp as Dictionary
		_rival_ghost.call("set_rival_state", int(od.get("score", 0)), int(od.get("lane", -1)))

func _on_runner_jumped(_slot: int) -> void:
	if _audio_director != null:
		_audio_director.call("play_sfx", "jump")

func _on_runner_slid(slot: int) -> void:
	if _audio_director != null:
		_audio_director.call("play_sfx", "slide")
	var actor: Node2D = _p2_runner if slot == 1 else _p1_runner
	if is_instance_valid(actor):
		spawn_fx_burst("dust_puff", actor.position + Vector2(-6.0, -10.0), 0.95)

func _on_runner_dashed(slot: int) -> void:
	if _audio_director != null:
		_audio_director.call("play_sfx", "dash")
	var actor: Node2D = _p2_runner if slot == 1 else _p1_runner
	if is_instance_valid(actor):
		spawn_fx_burst("dash_burst", actor.position + Vector2(-4.0, -22.0), 1.0)

func _on_runner_lane_changed(_slot: int, _new_lane: int) -> void:
	if _audio_director != null:
		_audio_director.call("play_sfx", "lane_whoosh")

func _on_runner_landed(slot: int, was_fast_fall: bool) -> void:
	if _audio_director != null:
		_audio_director.call("play_sfx", "fast_fall" if was_fast_fall else "land")
	var actor: Node2D = _p2_runner if slot == 1 else _p1_runner
	if is_instance_valid(actor):
		spawn_fx_burst("slam_shockwave" if was_fast_fall else "dust_puff", actor.position + Vector2(0.0, -10.0), 1.25 if was_fast_fall else 0.9)
	if slot != 0 or not was_fast_fall or not is_instance_valid(_p1_runner):
		return
	if bool(_p1_runner.get("fast_fall_shockwave")) and _hazard_spawner != null:
		var cleared: int = int(_hazard_spawner.call("clear_all_hazards"))
		if cleared > 0:
			var gs: Node = get_node_or_null("/root/GameState")
			if gs != null:
				gs.call("add_score", cleared * 10, 0)
			_spawn_popup(_p1_runner.position, "SHATTER x%d!" % cleared, Color("#4ade80"))
			_trigger_juice("medium")

func _apply_biome(idx: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var cr: Node = get_node_or_null("/root/ContentRegistry")
	var clamped: int = clampi(idx, 0, 5)
	if gs != null:
		gs.call("set_biome_index", clamped)
	var bdata: Dictionary = cr.call("get_biome_by_index", clamped) as Dictionary if cr != null else {}
	var bid: String = str(bdata.get("id", "windmill_meadow"))
	if not bdata.is_empty():
		var g_mult: float = float(bdata.get("gravity_mult", 1.0))
		var fric: float = float(bdata.get("lane_friction", 1.0))
		if is_instance_valid(_p1_runner):
			_p1_runner.call("set_biome_modifiers", g_mult, fric)
		if is_instance_valid(_p2_runner):
			_p2_runner.call("set_biome_modifiers", g_mult, fric)
	if is_instance_valid(_parallax):
		_parallax.call("set_biome", bid)
		if _biome_tint_mat != null:
			var tint_c: Color = _parallax.call("get_biome_tint", bid) as Color
			_biome_tint_mat.set_shader_parameter("tint_color", Color(tint_c.r, tint_c.g, tint_c.b, 0.14))
	if _audio_director != null and not bool(_boss_director.get("active")):
		_audio_director.call("play_biome_bgm", bid)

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
	if _audio_director != null:
		_audio_director.call("play_boss_bgm")
		_audio_director.call("play_sfx", "boss_warn")
		_audio_director.call("duck_for_event", 1.2)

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
	var correct_choice_idx: int = 0
	for i: int in range(choices.size()):
		if int(choices[i]) == answer:
			correct_choice_idx = i
			break

	var safe_spd: float = float(TRACK_DIRECTOR_SCRIPT.call("compute_safe_scroll_speed", _viewport_w, _difficulty))
	var beat_mult: float = float(beat.get("speed_mult", 1.0))
	var dda_mult: float = float(TRACK_DIRECTOR_SCRIPT.call("compute_adaptive_speed_mult", int(gs.get("streak")), bool(gs.call("is_competitive_mode"))))
	_current_wave = _track_director.call(
		"generate_wave",
		_track_rng,
		biome_id,
		_current_beat_id,
		choice_lanes[mini(correct_choice_idx, choice_lanes.size() - 1)],
		choice_lanes,
		_difficulty,
		_viewport_w,
		safe_spd * beat_mult * dda_mult,
		correct_choice_idx
	) as Dictionary
	_current_scroll_speed = float(_current_wave.get("scroll_speed", 205.0))
	_wave_gate_x = float(_current_wave.get("gate_x", 1200.0))
	_wave_spawn_x = _wave_gate_x
	_wave_resolved = false

	_hazard_spawner.call("spawn_wave", _current_wave)

	var wave_gates: Array = _current_wave.get("gates", []) as Array
	for g_v: Variant in wave_gates:
		var g: Dictionary = g_v as Dictionary
		var ci: int = int(g.get("choice_index", 0))
		if ci < 0 or ci >= choices.size():
			continue
		var li: int = int(g.get("lane_index", 0))
		var gx: float = float(g.get("x", _wave_gate_x))
		var val: int = int(choices[ci])
		var gate: Node2D = ANSWER_GATE_SCRIPT.new() as Node2D
		gate.call("configure", gx, li, RunnerController.LANE_Y[li], val, val == answer, ci)
		_gate_layer.add_child(gate)
		_gate_nodes.append(gate)

	if not bool(_boss_director.get("active")):
		_beat_index += 1
	_push_hud_delta(true)

func _step_gates(dt: float, scroll_speed: float) -> void:
	if _gate_nodes.is_empty():
		return
	var hit_gate: Node2D = null
	var hit_slot: int = 0
	var max_gx: float = -9999.0
	for gate: Node2D in _gate_nodes:
		if not is_instance_valid(gate):
			continue
		var gx: float = float(gate.get("x")) - scroll_speed * dt
		gate.set("x", gx)
		if gx > max_gx:
			max_gx = gx
		# Hide gates that scrolled safely behind the runner (dodging wrong gates is allowed!)
		if not _wave_resolved and gx < TRACK_DIRECTOR_SCRIPT.RUNNER_X - 64.0:
			gate.visible = false
			continue
		gate.call("sync_visual")
		if not _wave_resolved and gate.visible and hit_gate == null:
			if is_instance_valid(_p1_runner) and bool(_p1_runner.call("overlaps_25d", gx, float(gate.get("half_w")), float(gate.get("lane_y")), float(gate.get("z_min")), float(gate.get("z_max")))):
				hit_gate = gate
				hit_slot = 0
			elif _p2_enabled and is_instance_valid(_p2_runner) and bool(_p2_runner.call("overlaps_25d", gx, float(gate.get("half_w")), float(gate.get("lane_y")), float(gate.get("z_min")), float(gate.get("z_max")))):
				hit_gate = gate
				hit_slot = 1

	_wave_gate_x = max_gx
	if hit_gate != null and not _wave_resolved:
		_resolve_gate_hit(hit_gate, hit_slot)
	elif not _wave_resolved and max_gx < TRACK_DIRECTOR_SCRIPT.RUNNER_X - 64.0:
		_resolve_missed_wave()

func _resolve_gate_hit(gate: Node2D, slot: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null:
		return
	_wave_resolved = true
	var is_correct: bool = bool(gate.get("is_correct"))
	gate.call("reveal_result", is_correct)
	# Hide remaining unhit gates in the staggered queue so the next wave starts clean.
	for other: Node2D in _gate_nodes:
		if is_instance_valid(other) and other != gate:
			other.visible = false
	_wave_respawn_timer = 0.28

	var prev_fever: bool = bool(gs.get("fever_active"))
	var mres: Dictionary = _math_director.call("record_answer", _current_problem, is_correct) as Dictionary
	gs.set("mistake_log", _math_director.call("get_mistake_log"))
	gs.set("topic_stats", _math_director.call("get_topic_stats"))
	var new_streak: int = int(mres.get("streak", 0))
	var new_fever: bool = bool(mres.get("fever", false))
	gs.call("set_streak", new_streak)
	gs.call("set_fever", new_fever)
	if _p1_runner != null:
		_p1_runner.call("set_fever_pose", new_fever)
	if _p2_runner != null:
		_p2_runner.call("set_fever_pose", new_fever)
	if _audio_director != null:
		_audio_director.call("set_fever_intensity", new_fever)

	var actor: Node2D = _p2_runner if slot == 1 else _p1_runner
	if is_correct:
		var score_mult: float = float(_powerup_system.call("get_score_mult")) * (1.5 if new_fever else 1.0)
		var pts: int = int(round(10.0 * score_mult))
		gs.call("add_score", pts, slot)
		if is_instance_valid(actor):
			actor.call("trigger_happy_pose", 0.55)
			spawn_fx_burst("answer_smash", actor.position + Vector2(12.0, -24.0), 1.1)
			_spawn_popup(actor.position, "+%d" % pts, Color("#4ade80"))
			if slot == 0:
				actor.call("reduce_dash_cooldown", 0.35)
				if _shield_recharge_bonus > 0.0:
					var cur_sh: int = int(gs.get("shield_layers"))
					if cur_sh < 2:
						_shield_recharge_progress += 1
						var r_lvl: int = clampi(int(round(_shield_recharge_bonus / 0.15)), 1, 3)
						var r_needed: int = maxi(2, 6 - r_lvl)
						if _shield_recharge_progress >= r_needed:
							_shield_recharge_progress = 0
							gs.set("shield_layers", mini(2, cur_sh + 1))
							if is_instance_valid(actor):
								_spawn_popup(actor.position + Vector2(0.0, -34.0), "SHIELD +1!", Color("#38bdf8"))
							if _audio_director != null:
								_audio_director.call("play_sfx", "powerup", 1.15)
					else:
						_shield_recharge_progress = 0
		if _audio_director != null:
			_audio_director.call("play_sfx", "answer_ok", 1.0, new_streak)
			if new_fever and not prev_fever:
				_audio_director.call("play_sfx", "fever")
				if is_instance_valid(actor):
					_spawn_popup(actor.position + Vector2(0.0, -18.0), "FEVER!", Color("#fde047"))
		var syn: String = str(mres.get("synergy_triggered", ""))
		if not syn.is_empty():
			gs.set("active_synergy", syn)
			_powerup_system.call("apply_synergy", syn, gs, _p1_runner, _hazard_spawner, _fever_bonus_sec)
			if is_instance_valid(actor):
				_spawn_popup(actor.position + Vector2(18.0, -24.0), "SYNERGY!", Color("#38bdf8"))
		if bool(_boss_director.get("active")):
			_boss_director.call("resolve_answer", true, 1)
		_trigger_juice("small")
	else:
		_explain_toast = str(mres.get("explain", ""))
		_explain_timer = 2.4
		if _audio_director != null:
			_audio_director.call("play_sfx", "answer_wrong")
			_audio_director.call("duck_for_event", 1.4)
		if is_instance_valid(actor):
			actor.call("trigger_hit_flash", 0.90, Color("#f43f5e"))
		if _difficulty != "very_easy" and str(gs.get("mode")) != "practice":
			_damage_runner(slot)
		if bool(_boss_director.get("active")):
			_boss_director.call("resolve_answer", false, 1)
		_trigger_juice("medium")
	_push_hud_delta(true)

func _resolve_missed_wave() -> void:
	_wave_resolved = true
	_wave_respawn_timer = 0.25
	var mres: Dictionary = _math_director.call("record_answer", _current_problem, false) as Dictionary
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.set("mistake_log", _math_director.call("get_mistake_log"))
		gs.set("topic_stats", _math_director.call("get_topic_stats"))
		gs.call("set_streak", 0)
		gs.call("set_fever", false)
	if _p1_runner != null:
		_p1_runner.call("set_fever_pose", false)
	if _p2_runner != null:
		_p2_runner.call("set_fever_pose", false)
	if _audio_director != null:
		_audio_director.call("set_fever_intensity", false)
		_audio_director.call("play_sfx", "answer_wrong")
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
			if _audio_director != null:
				_audio_director.call("play_sfx", "jump", 1.25)
			if is_instance_valid(runner):
				_spawn_popup(runner.position, "BOUNCE!", Color("#2dd4bf"))
			_trigger_juice("small")
		elif t == "shatter":
			var spts: int = int(ev.get("score", 25))
			gs.call("add_score", spts, slot)
			if _audio_director != null:
				_audio_director.call("play_sfx", "boss_hit", 1.25)
			if is_instance_valid(runner):
				_spawn_popup(runner.position, "SHATTER +%d" % spts, Color("#fef08a"))
			_trigger_juice("medium")
		elif t == "slow":
			_trigger_juice("small")
		elif t == "hit":
			if str(gs.get("mode")) != "practice":
				_damage_runner(slot)
		elif t == "pickup":
			var pid: String = str(ev.get("pickup_id", "coin"))
			if pid == "coin":
				_coins_collected += 1
				var cpts: int = int(round(float(ev.get("value", 10)) * float(_powerup_system.call("get_score_mult"))))
				gs.call("add_score", cpts, slot)
				if _audio_director != null:
					_audio_director.call("play_sfx", "coin")
				spawn_fx_burst("coin_sparkle", runner.position + Vector2(6.0, -24.0), 0.75)
			else:
				_powerup_system.call("apply_pickup", pid, gs, runner, _hazard_spawner, _fever_bonus_sec)
				if _audio_director != null:
					_audio_director.call("play_sfx", "powerup")
				if is_instance_valid(runner):
					_spawn_popup(runner.position, "POWERUP!", Color("#e879f9"))
				_trigger_juice("small")

func _damage_runner(slot: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or not bool(gs.get("is_running")):
		return
	var runner: Node2D = _p2_runner if slot == 1 else _p1_runner
	if _powerup_system != null and bool(_powerup_system.call("consume_shield", gs)):
		if is_instance_valid(runner):
			runner.set("hurt_iframe_timer", 0.9)
			runner.call("trigger_hit_flash", 0.75, Color("#38bdf8"))
			spawn_fx_burst("shield_crack", runner.position + Vector2(0.0, -22.0), 1.0)
			_spawn_popup(runner.position, "SHIELD BREAK!", Color("#38bdf8"))
		if _audio_director != null:
			_audio_director.call("play_sfx", "shield_break")
		_trigger_juice("small")
		return
	if is_instance_valid(runner):
		runner.set("hurt_iframe_timer", 1.1)
		runner.call("trigger_hit_flash", 0.95, Color("#f43f5e"))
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
	if is_instance_valid(_boss_entity):
		_spawn_popup(Vector2(480.0, 140.0), "BOSS!", Color("#fb7185"))

func _on_boss_phase_changed(_id: String, phase: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.set("boss_phase", phase)
	if _audio_director != null:
		_audio_director.call("play_sfx", "boss_warn", 1.2)
	_trigger_juice("large")

func _on_boss_damaged(_id: String, hp: int, max_hp: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.set("boss_hp", hp)
		gs.set("boss_max_hp", max_hp)
	if _audio_director != null:
		_audio_director.call("play_sfx", "boss_hit")
	if is_instance_valid(_boss_entity):
		_boss_entity.call("trigger_hit_flash", 0.95)
		spawn_fx_burst("boss_hit_burst", _boss_entity.position + Vector2(0.0, -34.0), 1.25)
		_spawn_popup(_boss_entity.position, "SHIELD HIT!", Color("#fef08a"))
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
	if _audio_director != null:
		_audio_director.call("play_sfx", "boss_defeat")
		_audio_director.call("duck_for_event", 1.6)
	_spawn_popup(Vector2(360.0, 140.0), "VICTORY!", Color("#fde047"))
	if _p1_runner != null:
		_p1_runner.call("trigger_victory_pose", 1.8)
	if _p2_runner != null:
		_p2_runner.call("trigger_victory_pose", 1.8)
	_trigger_juice("large")

	var cur_idx: int = int(gs.get("biome_index"))
	var cr: Node = get_node_or_null("/root/ContentRegistry")
	var cleared_biome_id: String = ""
	if cr != null and cr.has_method("get_biome_by_index"):
		var b_data: Dictionary = cr.call("get_biome_by_index", cur_idx) as Dictionary
		cleared_biome_id = str(b_data.get("id", ""))
	if cleared_biome_id.length() > 0 and not _biomes_cleared_this_run.has(cleared_biome_id):
		_biomes_cleared_this_run.append(cleared_biome_id)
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
	if _audio_director != null:
		_audio_director.call("set_fever_intensity", false)
		_audio_director.call("duck_for_event", 2.0)
	if _p1_runner != null:
		_p1_runner.call("set_fever_pose", false)
		if won:
			_p1_runner.call("trigger_victory_pose", 3.0)
		else:
			_p1_runner.call("set_defeat_pose", true)
	if _p2_runner != null:
		_p2_runner.call("set_fever_pose", false)
		if won:
			_p2_runner.call("trigger_victory_pose", 3.0)
		else:
			_p2_runner.call("set_defeat_pose", true)

	_last_round_end_payload = {
		"won": won,
		"reason": reason,
		"mode": str(gs.get("mode")),
		"score": score_val,
		"p2Score": int(gs.get("p2_score")),
		"stars": stars,
		"bossesDefeated": int(gs.get("boss_defeated_count")),
		"runnerStars": r_stars,
		"biomesCleared": _biomes_cleared_this_run.duplicate(),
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

func get_audio_director() -> Node:
	return _audio_director

func get_biome_parallax() -> Node2D:
	return _parallax

func _trigger_juice(tier: String) -> void:
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null and is_instance_valid(_p1_runner):
		var pop_target: Node = _p1_runner.call("get_pop_target") as Node if _p1_runner.has_method("get_pop_target") else _p1_runner
		juice.call("feedback", _p1_runner.position, tier, pop_target)

func _clear_gates() -> void:
	for gate: Node2D in _gate_nodes:
		if is_instance_valid(gate):
			gate.free()
	_gate_nodes.clear()

func _sync_players_visibility() -> void:
	if is_instance_valid(_p2_runner):
		_p2_runner.visible = _p2_enabled
		_p2_runner.process_mode = Node.PROCESS_MODE_INHERIT if _p2_enabled else Node.PROCESS_MODE_DISABLED
