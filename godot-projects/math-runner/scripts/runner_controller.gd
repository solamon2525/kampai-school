class_name RunnerController
extends Node2D
## Fixed-step 2.5D (x, lane_y, altitude_z) runner controller for Math Runner.
##
## Coordinate Convention:
##   - `lane_y`: Ground plane Y position of the runner's current lane (px).
##   - `altitude_z >= 0`: Height ABOVE the lane surface (UP is positive).
##   - `vz`: Vertical velocity in `altitude_z` space (positive rises, negative falls).
##   - `screen_y = lane_y - altitude_z` (drawn upward on screen from the lane).
##
## Strictly isolates lane collision (`absf(lane_y - entity_lane_y) <= LANE_COLLISION_HALF_BAND`)
## from visual overlap caused by jumping.

signal jumped(slot: int)
signal landed(slot: int, was_fast_fall: bool)
signal slid(slot: int)
signal dashed(slot: int)
signal lane_changed(slot: int, new_lane: int)

const HIT_FLASH_SHADER: Shader = preload("res://shaders/hit_flash.gdshader")
const CUSTOM_LOADER: GDScript = preload("res://scripts/systems/custom_sprite_loader.gd")
const SHIELD_AURA_TEX: Texture2D = preload("res://assets/sprites/props/shield_aura.png")

const LANE_Y: Array[float] = [152.0, 200.0, 248.0, 296.0]
const LANE_SWITCH_DUR: float = 0.095
const LANE_BUFFER_TIME: float = 0.10
const LANE_COLLISION_HALF_BAND: float = 22.0
const JUMP_HEIGHT: float = 82.0
const TIME_TO_APEX: float = 0.27
const RISE_GRAVITY: float = (2.0 * JUMP_HEIGHT) / (TIME_TO_APEX * TIME_TO_APEX)
const JUMP_VELOCITY: float = (2.0 * JUMP_HEIGHT) / TIME_TO_APEX
const FALL_GRAVITY_MULT: float = 1.85
const APEX_HANG_VEL_THRESHOLD: float = 90.0
const APEX_HANG_GRAVITY_MULT: float = 0.55
const VARIABLE_JUMP_CUT: float = 0.45
const COYOTE_TIME: float = 0.10
const JUMP_BUFFER_TIME: float = 0.12
const SLIDE_DURATION: float = 0.42
const STAND_HURTBOX_H: float = 36.0
const SLIDE_HURTBOX_H: float = 18.0
const FAST_FALL_SPEED: float = 780.0
const DASH_DURATION: float = 0.20
const DASH_IFRAME_DURATION: float = 0.24
const DASH_COOLDOWN: float = 2.20
const DASH_X_OFFSET: float = 42.0
const AIR_GLIDE_MAX_FALL: float = 90.0
const HURTBOX_HALF_W: float = 12.0
const MAX_AFTERIMAGES: int = 4

@export var slot: int = 0
@export var start_lane: int = 1
@export var base_x: float = 136.0
@export var use_input_map: bool = true
@export var body_color: Color = Color("#38bdf8")

# Physics state
var target_lane: int = 1
var lane_y: float = 200.0
var altitude_z: float = 0.0
var vz: float = 0.0
var is_grounded: bool = true
var has_ground_below: bool = true
var is_sliding: bool = false
var is_fast_falling: bool = false
var is_dashing: bool = false
var dash_offset_x: float = 0.0

# Timers
var coyote_timer: float = 0.0
var jump_buffer_timer: float = 0.0
var slide_timer: float = 0.0
var dash_timer: float = 0.0
var dash_iframe_timer: float = 0.0
var dash_cooldown_timer: float = 0.0
var hurt_iframe_timer: float = 0.0
var star_buff_timer: float = 0.0
var slow_debuff_timer: float = 0.0
var slow_debuff_mult: float = 1.0

# Biome physics modifiers
var gravity_mult: float = 1.0
var lane_friction: float = 1.0

# Hero trait modifiers
var lane_speed_mult: float = 1.0
var dash_cd_mult: float = 1.0
var dash_dist_mult: float = 1.0
var jump_height_mult: float = 1.0
var fast_fall_shockwave: bool = false
var pickup_radius_mult: float = 1.0
var fever_bonus_sec: float = 0.0
var boss_score_mult: float = 1.0
var has_air_glide: bool = false
var starting_barrier: int = 0
var barrier_charges: int = 0

# Visual / Agent Sprite Forge AnimatedSprite2D + Custom Studio Sprite2D + shader state
var hero_id: String = "kla_sprinter"
var _sprite_pivot: Node2D = null
var _anim_sprite: AnimatedSprite2D = null
var _sprite: Sprite2D = null
var _flash_mat: ShaderMaterial = null
var _sprite_frames: SpriteFrames = null
var _custom_tex: Texture2D = null
var _use_custom_tex: bool = false
var _is_idle_pose: bool = false
var _is_fever_pose: bool = false
var _is_defeat_pose: bool = false
var _anim_time: float = 0.0
var _happy_timer: float = 0.0
var _hurt_pose_timer: float = 0.0
var _land_pose_timer: float = 0.0
var _victory_pose_timer: float = 0.0
var _flash_amount: float = 0.0
var _afterimages: Array[Dictionary] = []
var _afterimage_acc: float = 0.0
var _current_clip: String = "run"
var _run_speed_scale: float = 1.25
var _frame_size: Vector2 = Vector2(64.0, 64.0)
var _frame_anchor: Vector2 = Vector2(32.0, 59.0)

# Internal lane switch & input state
var _lane_switching: bool = false
var _lane_start_y: float = 200.0
var _lane_switch_elapsed: float = 0.0
var _lane_buffer_dir: int = 0
var _lane_buffer_timer: float = 0.0
var _jump_held: bool = false
var _input_map_jump_held: bool = false
var _bridge_jump_held: bool = false
var _slide_held: bool = false
var _bridge_slide_held: bool = false
var _jump_cut_applied: bool = false
var _air_glide_used: bool = false
var _is_gliding: bool = false

# Zero-drop monotonic bridge sequence counters
var _last_lane_up_seq: int = 0
var _last_lane_down_seq: int = 0
var _last_jump_seq: int = 0
var _last_slide_seq: int = 0
var _last_dash_seq: int = 0

func _ready() -> void:
	_ensure_sprite_node()
	set_hero_sprite(hero_id)
	reset_state()

func _ensure_sprite_node() -> void:
	if (
		_sprite_pivot != null
		and is_instance_valid(_sprite_pivot)
		and _anim_sprite != null
		and is_instance_valid(_anim_sprite)
		and _sprite != null
		and is_instance_valid(_sprite)
	):
		return
	_sprite_pivot = Node2D.new()
	_sprite_pivot.name = "SpritePivot"
	add_child(_sprite_pivot)

	_flash_mat = ShaderMaterial.new()
	_flash_mat.shader = HIT_FLASH_SHADER
	_flash_mat.set_shader_parameter("flash_amount", 0.0)
	_flash_mat.set_shader_parameter("flash_color", Color("#fef9c3"))

	# Primary visual: Agent Sprite Forge skeletal-rigged AnimatedSprite2D (64x64, anchor 32,59)
	_anim_sprite = AnimatedSprite2D.new()
	_anim_sprite.name = "HeroAnimatedSprite"
	_anim_sprite.centered = false
	_anim_sprite.offset = Vector2(-32.0, -59.0)
	_anim_sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_anim_sprite.material = _flash_mat
	_sprite_pivot.add_child(_anim_sprite)

	# Secondary override: Character Studio Base64 PNG Sprite2D (hidden unless custom override active)
	_sprite = Sprite2D.new()
	_sprite.name = "HeroSprite"
	_sprite.centered = true
	_sprite.region_enabled = true
	_sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_sprite.material = _flash_mat
	_sprite.visible = false
	_sprite_pivot.add_child(_sprite)

func get_sprite_node() -> Sprite2D:
	_ensure_sprite_node()
	return _sprite

func get_animated_sprite_node() -> AnimatedSprite2D:
	_ensure_sprite_node()
	return _anim_sprite

func get_sprite_frames() -> SpriteFrames:
	return _sprite_frames

func get_current_animation() -> String:
	return _current_clip

func set_idle_pose(enabled: bool) -> void:
	_is_idle_pose = enabled
	_refresh_sprite_frame()

func set_fever_pose(enabled: bool) -> void:
	_is_fever_pose = enabled
	_refresh_sprite_frame()

func set_defeat_pose(enabled: bool) -> void:
	_is_defeat_pose = enabled
	_refresh_sprite_frame()

func trigger_victory_pose(duration: float = 1.6) -> void:
	_victory_pose_timer = maxf(_victory_pose_timer, duration)
	_refresh_sprite_frame()

func set_run_speed_scale(mult: float) -> void:
	_run_speed_scale = clampf(mult, 0.85, 1.80)
	_refresh_sprite_frame()

func _update_sprite_metrics() -> void:
	_frame_size = Vector2(64.0, 64.0)
	_frame_anchor = Vector2(32.0, 59.0)
	if _sprite_frames != null:
		var probe_clip: String = "idle" if _sprite_frames.has_animation(&"idle") else "run"
		if _sprite_frames.has_animation(probe_clip) and _sprite_frames.get_frame_count(probe_clip) > 0:
			var t: Texture2D = _sprite_frames.get_frame_texture(probe_clip, 0)
			if t != null and t.get_height() >= 76:
				_frame_size = Vector2(float(t.get_width()), float(t.get_height()))
				_frame_anchor = Vector2(_frame_size.x * 0.5, _frame_size.y - 6.0)
	if _anim_sprite != null and is_instance_valid(_anim_sprite):
		_anim_sprite.offset = -_frame_anchor

func _resolve_clip_name(desired: String) -> String:
	if _sprite_frames == null:
		return desired
	if _sprite_frames.has_animation(desired):
		return desired
	match desired:
		"fever_run", "land":
			if _sprite_frames.has_animation(&"run"):
				return "run"
		"glide", "slam":
			if _sprite_frames.has_animation(&"fall"):
				return "fall"
		"victory":
			if _sprite_frames.has_animation(&"happy"):
				return "happy"
		"defeat":
			if _sprite_frames.has_animation(&"hurt"):
				return "hurt"
	if _sprite_frames.has_animation(&"run"):
		return "run"
	if _sprite_frames.has_animation(&"idle"):
		return "idle"
	return desired

func trigger_hurt_pose(duration: float = 0.28) -> void:
	_hurt_pose_timer = maxf(_hurt_pose_timer, duration)
	_refresh_sprite_frame()
	if (
		not is_using_custom_sprite()
		and _anim_sprite != null
		and _sprite_frames != null
		and _sprite_frames.has_animation(&"hurt")
	):
		_anim_sprite.animation = &"hurt"
		_anim_sprite.frame = 0
		_anim_sprite.frame_progress = 0.0
		_anim_sprite.play(&"hurt")

func get_pop_target() -> Node2D:
	_ensure_sprite_node()
	return _sprite_pivot

func get_active_texture() -> Texture2D:
	if _use_custom_tex and _custom_tex != null:
		return _custom_tex
	if _sprite_frames != null and _sprite_frames.has_animation(_current_clip):
		var fcount: int = _sprite_frames.get_frame_count(_current_clip)
		if fcount > 0:
			var fidx: int = clampi(_anim_sprite.frame if _anim_sprite != null else 0, 0, fcount - 1)
			return _sprite_frames.get_frame_texture(_current_clip, fidx)
	if _sprite_frames != null and _sprite_frames.has_animation("idle") and _sprite_frames.get_frame_count("idle") > 0:
		return _sprite_frames.get_frame_texture("idle", 0)
	return null

func is_using_custom_sprite() -> bool:
	return _use_custom_tex and _custom_tex != null

func set_hero_sprite(new_hero_id: String) -> void:
	_ensure_sprite_node()
	hero_id = new_hero_id if not new_hero_id.is_empty() else "kla_sprinter"
	var path: String = "res://assets/sprites/heroes/%s.tres" % hero_id
	if ResourceLoader.exists(path):
		_sprite_frames = load(path) as SpriteFrames
	elif ResourceLoader.exists("res://assets/sprites/heroes/kla_sprinter.tres"):
		_sprite_frames = load("res://assets/sprites/heroes/kla_sprinter.tres") as SpriteFrames
	else:
		_sprite_frames = null
	_anim_sprite.sprite_frames = _sprite_frames
	_update_sprite_metrics()
	var resolved_start: String = _resolve_clip_name(_current_clip)
	if _sprite_frames != null and _sprite_frames.has_animation(resolved_start):
		_anim_sprite.play(resolved_start)
	elif _sprite_frames != null and _sprite_frames.has_animation("run"):
		_current_clip = "run"
		_anim_sprite.play("run")
	_refresh_sprite_frame()

func set_custom_sprite_texture(tex: Texture2D, use_custom: bool) -> void:
	_ensure_sprite_node()
	_custom_tex = tex
	_use_custom_tex = use_custom and (tex != null)
	_refresh_sprite_frame()

func trigger_happy_pose(duration: float = 0.65) -> void:
	_happy_timer = maxf(_happy_timer, duration)

func trigger_hit_flash(amount: float = 0.85, color: Color = Color("#fef9c3")) -> void:
	var kj: Node = get_node_or_null("/root/KampaiJuice")
	var allow_full: bool = true
	if kj != null and kj.has_method("request_flash"):
		allow_full = bool(kj.call("request_flash", color, 0.14))
	elif kj != null and bool(kj.get("reduce_flash")):
		allow_full = false
	_flash_amount = clampf(amount, 0.0, 1.0) if allow_full else minf(amount, 0.25)
	if _flash_mat != null:
		_flash_mat.set_shader_parameter("flash_color", color)
		_flash_mat.set_shader_parameter("flash_amount", _flash_amount)

func get_flash_amount() -> float:
	return _flash_amount

func get_afterimage_count() -> int:
	return _afterimages.size()

func reset_state() -> void:
	_ensure_sprite_node()
	target_lane = clampi(start_lane, 0, LANE_Y.size() - 1)
	lane_y = LANE_Y[target_lane]
	altitude_z = 0.0
	vz = 0.0
	is_grounded = true
	has_ground_below = true
	is_sliding = false
	is_fast_falling = false
	is_dashing = false
	dash_offset_x = 0.0
	coyote_timer = COYOTE_TIME
	jump_buffer_timer = 0.0
	slide_timer = 0.0
	dash_timer = 0.0
	dash_iframe_timer = 0.0
	dash_cooldown_timer = 0.0
	hurt_iframe_timer = 0.0
	star_buff_timer = 0.0
	slow_debuff_timer = 0.0
	slow_debuff_mult = 1.0
	barrier_charges = starting_barrier
	_happy_timer = 0.0
	_hurt_pose_timer = 0.0
	_land_pose_timer = 0.0
	_victory_pose_timer = 0.0
	_is_idle_pose = false
	_is_fever_pose = false
	_is_defeat_pose = false
	_current_clip = "run"
	_flash_amount = 0.0
	_afterimages.clear()
	_afterimage_acc = 0.0
	if _flash_mat != null:
		_flash_mat.set_shader_parameter("flash_amount", 0.0)
	if _sprite_pivot != null:
		_sprite_pivot.scale = Vector2.ONE
	_lane_switching = false
	_lane_start_y = lane_y
	_lane_switch_elapsed = 0.0
	_lane_buffer_dir = 0
	_lane_buffer_timer = 0.0
	_jump_held = false
	_input_map_jump_held = false
	_bridge_jump_held = false
	_slide_held = false
	_bridge_slide_held = false
	_jump_cut_applied = false
	_air_glide_used = false
	_is_gliding = false
	reset_input_bridge()
	_sync_visual_position()

func reset_input_bridge() -> void:
	_last_lane_up_seq = 0
	_last_lane_down_seq = 0
	_last_jump_seq = 0
	_last_slide_seq = 0
	_last_dash_seq = 0
	_bridge_jump_held = false
	_bridge_slide_held = false

func sync_input_bridge(input_dict: Dictionary) -> void:
	if input_dict.has("laneUpSeq") and input_dict["laneUpSeq"] != null:
		_last_lane_up_seq = maxi(0, int(input_dict["laneUpSeq"]))
	if input_dict.has("laneDownSeq") and input_dict["laneDownSeq"] != null:
		_last_lane_down_seq = maxi(0, int(input_dict["laneDownSeq"]))
	if input_dict.has("jumpSeq") and input_dict["jumpSeq"] != null:
		_last_jump_seq = maxi(0, int(input_dict["jumpSeq"]))
	if input_dict.has("slideSeq") and input_dict["slideSeq"] != null:
		_last_slide_seq = maxi(0, int(input_dict["slideSeq"]))
	if input_dict.has("dashSeq") and input_dict["dashSeq"] != null:
		_last_dash_seq = maxi(0, int(input_dict["dashSeq"]))
	if input_dict.has("jumpHeld") and input_dict["jumpHeld"] != null:
		_bridge_jump_held = bool(input_dict["jumpHeld"])
		_jump_held = _input_map_jump_held or _bridge_jump_held
	if input_dict.has("slideHeld") and input_dict["slideHeld"] != null:
		_bridge_slide_held = bool(input_dict["slideHeld"])
		_slide_held = _bridge_slide_held

func apply_hero_traits(traits: Dictionary) -> void:
	lane_speed_mult = maxf(0.1, float(traits.get("lane_speed_mult", 1.0)))
	dash_cd_mult = maxf(0.1, float(traits.get("dash_cd_mult", 1.0)))
	dash_dist_mult = maxf(0.1, float(traits.get("dash_dist_mult", 1.0)))
	jump_height_mult = maxf(0.1, float(traits.get("jump_height_mult", 1.0)))
	fast_fall_shockwave = bool(traits.get("fast_fall_shockwave", false))
	pickup_radius_mult = maxf(0.5, float(traits.get("pickup_radius_mult", 1.0)))
	fever_bonus_sec = maxf(0.0, float(traits.get("fever_bonus_sec", 0.0)))
	boss_score_mult = maxf(0.5, float(traits.get("boss_score_mult", 1.0)))
	has_air_glide = bool(traits.get("has_air_glide", false))
	starting_barrier = maxi(0, int(traits.get("starting_barrier", 0)))
	barrier_charges = starting_barrier
	if traits.has("id") and traits["id"] != null:
		set_hero_sprite(str(traits["id"]))

func set_biome_modifiers(p_gravity_mult: float, p_lane_friction: float) -> void:
	gravity_mult = clampf(p_gravity_mult, 0.35, 2.0)
	lane_friction = clampf(p_lane_friction, 0.25, 1.5)

func apply_slow_debuff(duration: float, mult: float = 0.65) -> void:
	slow_debuff_timer = maxf(slow_debuff_timer, maxf(0.0, duration))
	slow_debuff_mult = clampf(mult, 0.35, 1.0)

func bounce_to_z(target_z: float) -> void:
	var delta_z: float = maxf(24.0, target_z - altitude_z)
	is_grounded = false
	is_sliding = false
	slide_timer = 0.0
	is_fast_falling = false
	_is_gliding = false
	_air_glide_used = false
	_jump_cut_applied = true
	coyote_timer = 0.0
	jump_buffer_timer = 0.0
	vz = sqrt(2.0 * (RISE_GRAVITY * gravity_mult) * delta_z)
	_pop_sprite(Vector2(0.84, 1.24), 0.16)

func _physics_process(delta: float) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null and bool(gs.get("is_paused")):
		return
	if use_input_map:
		_poll_input_map()
	step_physics(delta)

func _poll_input_map() -> void:
	var prefix: String = "p2_" if slot == 1 else "p1_"
	var up_act: StringName = StringName(prefix + "up")
	var down_act: StringName = StringName(prefix + "down")
	var jump_act: StringName = StringName(prefix + "jump")
	var slide_act: StringName = StringName(prefix + "slide")
	var dash_act: StringName = StringName(prefix + "dash")

	if InputMap.has_action(up_act) and Input.is_action_just_pressed(up_act):
		request_lane_delta(-1)
	if InputMap.has_action(down_act) and Input.is_action_just_pressed(down_act):
		request_lane_delta(1)
	if InputMap.has_action(jump_act):
		if Input.is_action_just_pressed(jump_act):
			_input_map_jump_held = true
			_jump_held = true
			request_jump()
		elif Input.is_action_just_released(jump_act):
			_input_map_jump_held = false
			_jump_held = _bridge_jump_held
			if not _bridge_jump_held:
				release_jump()
		else:
			_input_map_jump_held = Input.is_action_pressed(jump_act)
			_jump_held = _input_map_jump_held or _bridge_jump_held
	if InputMap.has_action(slide_act):
		if Input.is_action_just_pressed(slide_act):
			_slide_held = true
			request_slide()
		else:
			_slide_held = Input.is_action_pressed(slide_act) or _bridge_slide_held
	if InputMap.has_action(dash_act) and Input.is_action_just_pressed(dash_act):
		request_dash()

func apply_bridge_input(input_dict: Dictionary) -> void:
	if input_dict.has("jumpHeld") and input_dict["jumpHeld"] != null:
		var next_bridge_jump: bool = bool(input_dict["jumpHeld"])
		var prev_bridge_jump: bool = _bridge_jump_held
		_bridge_jump_held = next_bridge_jump
		if prev_bridge_jump and not next_bridge_jump:
			if not _input_map_jump_held:
				_jump_held = false
				release_jump()
		elif next_bridge_jump:
			_jump_held = true
	if input_dict.has("slideHeld") and input_dict["slideHeld"] != null:
		_bridge_slide_held = bool(input_dict["slideHeld"])
		_slide_held = _bridge_slide_held

	if input_dict.has("laneUpSeq") and input_dict["laneUpSeq"] != null:
		var s: int = int(input_dict["laneUpSeq"])
		if s > _last_lane_up_seq:
			_last_lane_up_seq = s
			request_lane_delta(-1)
	if input_dict.has("laneDownSeq") and input_dict["laneDownSeq"] != null:
		var s: int = int(input_dict["laneDownSeq"])
		if s > _last_lane_down_seq:
			_last_lane_down_seq = s
			request_lane_delta(1)
	if input_dict.has("jumpSeq") and input_dict["jumpSeq"] != null:
		var s: int = int(input_dict["jumpSeq"])
		if s > _last_jump_seq:
			_last_jump_seq = s
			request_jump()
	if input_dict.has("slideSeq") and input_dict["slideSeq"] != null:
		var s: int = int(input_dict["slideSeq"])
		if s > _last_slide_seq:
			_last_slide_seq = s
			request_slide()
	if input_dict.has("dashSeq") and input_dict["dashSeq"] != null:
		var s: int = int(input_dict["dashSeq"])
		if s > _last_dash_seq:
			_last_dash_seq = s
			request_dash()

func set_ground_below(present: bool) -> void:
	if has_ground_below == present:
		return
	has_ground_below = present
	if not present and is_grounded:
		is_grounded = false
		coyote_timer = COYOTE_TIME

func request_lane_delta(dir: int) -> bool:
	if dir == 0:
		return false
	var step_dir: int = -1 if dir < 0 else 1
	if _lane_switching:
		var effective_dur: float = LANE_SWITCH_DUR / maxf(0.1, lane_speed_mult * lane_friction)
		var remaining: float = maxf(0.0, effective_dur - _lane_switch_elapsed)
		_lane_buffer_dir = step_dir
		_lane_buffer_timer = maxf(LANE_BUFFER_TIME, remaining)
		return true
	var next_lane: int = clampi(target_lane + step_dir, 0, LANE_Y.size() - 1)
	if next_lane == target_lane:
		return false
	target_lane = next_lane
	_lane_start_y = lane_y
	_lane_switch_elapsed = 0.0
	_lane_switching = true
	lane_changed.emit(slot, target_lane)
	return true

func request_jump() -> bool:
	if is_grounded or coyote_timer > 0.0:
		_execute_jump()
		return true
	if has_air_glide and not _air_glide_used and not is_fast_falling:
		_air_glide_used = true
		_is_gliding = true
		if vz < -AIR_GLIDE_MAX_FALL:
			vz = -AIR_GLIDE_MAX_FALL
		return true
	jump_buffer_timer = JUMP_BUFFER_TIME
	return false

func _execute_jump() -> void:
	if is_sliding:
		is_sliding = false
		slide_timer = 0.0
	is_grounded = false
	is_fast_falling = false
	_is_gliding = false
	_air_glide_used = false
	_jump_cut_applied = false
	coyote_timer = 0.0
	jump_buffer_timer = 0.0
	vz = _get_effective_jump_velocity()
	_pop_sprite(Vector2(0.84, 1.22), 0.14)
	jumped.emit(slot)

func release_jump() -> void:
	_is_gliding = false
	if not is_grounded and vz > 0.0 and not _jump_cut_applied:
		vz *= VARIABLE_JUMP_CUT
		_jump_cut_applied = true

func request_slide() -> bool:
	if is_grounded:
		is_sliding = true
		slide_timer = SLIDE_DURATION
		is_fast_falling = false
		_pop_sprite(Vector2(1.24, 0.78), 0.15)
		slid.emit(slot)
		return true
	is_sliding = false
	slide_timer = 0.0
	_is_gliding = false
	is_fast_falling = true
	vz = minf(vz, -FAST_FALL_SPEED)
	return true

func request_dash() -> bool:
	if is_dashing or dash_cooldown_timer > 0.0:
		return false
	is_dashing = true
	dash_timer = DASH_DURATION
	dash_iframe_timer = maxf(dash_iframe_timer, DASH_IFRAME_DURATION)
	dash_cooldown_timer = DASH_COOLDOWN * dash_cd_mult
	_pop_sprite(Vector2(1.28, 0.80), 0.16)
	trigger_hit_flash(0.55, Color("#fef08a"))
	dashed.emit(slot)
	return true

func reduce_dash_cooldown(ratio: float) -> void:
	var r: float = clampf(ratio, 0.0, 1.0)
	dash_cooldown_timer = maxf(0.0, dash_cooldown_timer * (1.0 - r))

func _pop_sprite(scale_vec: Vector2, duration: float = 0.15) -> void:
	if _sprite_pivot == null or not is_instance_valid(_sprite_pivot) or not is_inside_tree():
		return
	var kj: Node = get_node_or_null("/root/KampaiJuice")
	if kj != null and kj.has_method("pop"):
		kj.call("pop", _sprite_pivot, scale_vec, duration)

func step_physics(dt: float) -> void:
	var safe_dt: float = maxf(0.0, dt)
	if safe_dt == 0.0:
		_sync_visual_position()
		return

	_anim_time += safe_dt
	if _happy_timer > 0.0:
		_happy_timer = maxf(0.0, _happy_timer - safe_dt)
	if _hurt_pose_timer > 0.0:
		_hurt_pose_timer = maxf(0.0, _hurt_pose_timer - safe_dt)
	if _land_pose_timer > 0.0:
		_land_pose_timer = maxf(0.0, _land_pose_timer - safe_dt)
	if _victory_pose_timer > 0.0:
		_victory_pose_timer = maxf(0.0, _victory_pose_timer - safe_dt)
	if _flash_amount > 0.0:
		_flash_amount = maxf(0.0, _flash_amount - safe_dt * 4.2)
		if _flash_mat != null:
			_flash_mat.set_shader_parameter("flash_amount", _flash_amount)

	# Status timers
	if dash_iframe_timer > 0.0:
		dash_iframe_timer = maxf(0.0, dash_iframe_timer - safe_dt)
	if dash_cooldown_timer > 0.0:
		dash_cooldown_timer = maxf(0.0, dash_cooldown_timer - safe_dt)
	if hurt_iframe_timer > 0.0:
		hurt_iframe_timer = maxf(0.0, hurt_iframe_timer - safe_dt)
	if star_buff_timer > 0.0:
		star_buff_timer = maxf(0.0, star_buff_timer - safe_dt)
	if slow_debuff_timer > 0.0:
		slow_debuff_timer = maxf(0.0, slow_debuff_timer - safe_dt)
		if slow_debuff_timer <= 0.0:
			slow_debuff_mult = 1.0
	if jump_buffer_timer > 0.0:
		jump_buffer_timer = maxf(0.0, jump_buffer_timer - safe_dt)

	# Dash horizontal offset + afterimage ghost trail (respects reduced motion)
	var kj: Node = get_node_or_null("/root/KampaiJuice")
	var reduced: bool = kj != null and (bool(kj.get("reduce_flash")) or bool(kj.get("reduce_shake")))
	if is_dashing:
		dash_timer = maxf(0.0, dash_timer - safe_dt)
		var dash_progress: float = 1.0 - (dash_timer / maxf(0.001, DASH_DURATION))
		var target_offset: float = DASH_X_OFFSET * dash_dist_mult
		dash_offset_x = target_offset * sin(clampf(dash_progress, 0.0, 1.0) * PI * 0.5)
		if not reduced:
			_afterimage_acc += safe_dt
			if _afterimage_acc >= 0.035:
				_afterimage_acc = 0.0
				_afterimages.append({
					"pos": Vector2(base_x + dash_offset_x, lane_y - altitude_z),
					"alpha": 0.55,
					"tex": get_active_texture(),
					"custom_rect": _current_frame_rect() if is_using_custom_sprite() else Rect2(),
				})
				if _afterimages.size() > MAX_AFTERIMAGES:
					_afterimages.pop_front()
		else:
			_afterimages.clear()
		if dash_timer <= 0.0:
			is_dashing = false
	else:
		dash_offset_x = move_toward(dash_offset_x, 0.0, DASH_X_OFFSET * dash_dist_mult * safe_dt * 6.0)

	# Fade dash afterimages
	var kept_ghosts: Array[Dictionary] = []
	for g: Dictionary in _afterimages:
		var a: float = float(g["alpha"]) - safe_dt * 3.0
		if a > 0.04 and not reduced:
			g["alpha"] = a
			kept_ghosts.append(g)
	_afterimages = kept_ghosts

	# Elastic lane interpolation + buffered chaining
	if _lane_switching:
		var effective_dur: float = LANE_SWITCH_DUR / maxf(0.1, lane_speed_mult * lane_friction)
		_lane_switch_elapsed += safe_dt
		var t: float = clampf(_lane_switch_elapsed / maxf(0.001, effective_dur), 0.0, 1.0)
		var eased: float = _ease_out_back_soft(t)
		lane_y = lerpf(_lane_start_y, LANE_Y[target_lane], eased)
		if t >= 1.0:
			lane_y = LANE_Y[target_lane]
			_lane_switching = false
			if _lane_buffer_dir != 0:
				var queued_dir: int = _lane_buffer_dir
				_lane_buffer_dir = 0
				_lane_buffer_timer = 0.0
				request_lane_delta(queued_dir)
	else:
		lane_y = LANE_Y[target_lane]

	if _lane_buffer_timer > 0.0:
		_lane_buffer_timer = maxf(0.0, _lane_buffer_timer - safe_dt)
		if _lane_buffer_timer <= 0.0:
			_lane_buffer_dir = 0

	# Ground slide timer
	if is_sliding:
		slide_timer = maxf(0.0, slide_timer - safe_dt)
		if slide_timer <= 0.0:
			is_sliding = false

	# Vertical kinematics (Velocity Verlet)
	if is_grounded:
		coyote_timer = COYOTE_TIME
		altitude_z = 0.0
		vz = 0.0
		if jump_buffer_timer > 0.0:
			_execute_jump()
	else:
		if coyote_timer > 0.0:
			coyote_timer = maxf(0.0, coyote_timer - safe_dt)
		var prev_vz: float = vz
		if is_fast_falling:
			vz = minf(vz, -FAST_FALL_SPEED)
		else:
			var g: float = RISE_GRAVITY * gravity_mult
			if absf(vz) <= APEX_HANG_VEL_THRESHOLD:
				g = RISE_GRAVITY * gravity_mult * APEX_HANG_GRAVITY_MULT
			elif vz < 0.0:
				g = RISE_GRAVITY * gravity_mult * FALL_GRAVITY_MULT
			vz -= g * safe_dt
			if _is_gliding and _jump_held and vz < -AIR_GLIDE_MAX_FALL:
				vz = -AIR_GLIDE_MAX_FALL
		altitude_z += 0.5 * (prev_vz + vz) * safe_dt

		if has_ground_below and altitude_z <= 0.0 and vz <= 0.0:
			var was_ff: bool = is_fast_falling
			altitude_z = 0.0
			vz = 0.0
			is_grounded = true
			is_fast_falling = false
			_is_gliding = false
			_air_glide_used = false
			_jump_cut_applied = false
			coyote_timer = COYOTE_TIME
			_land_pose_timer = 0.14 if was_ff else 0.11
			_pop_sprite(Vector2(1.22, 0.80) if was_ff else Vector2(1.12, 0.88), 0.13)
			landed.emit(slot, was_ff)
			if jump_buffer_timer > 0.0:
				_execute_jump()

	_sync_visual_position()

func _get_effective_jump_velocity() -> float:
	var target_h: float = JUMP_HEIGHT * jump_height_mult
	return sqrt(2.0 * RISE_GRAVITY * target_h)

func _ease_out_back_soft(t: float) -> float:
	var c1: float = 0.85
	var c3: float = c1 + 1.0
	var p: float = t - 1.0
	return 1.0 + c3 * p * p * p + c1 * p * p

func _anim_state() -> String:
	if _is_defeat_pose:
		return "defeat"
	if _victory_pose_timer > 0.0:
		return "victory"
	if _hurt_pose_timer > 0.0 or hurt_iframe_timer > 0.72:
		return "hurt"
	if _happy_timer > 0.0:
		return "happy"
	if is_dashing:
		return "dash"
	if is_sliding:
		return "slide"
	if not is_grounded:
		if is_fast_falling:
			return "slam"
		if _is_gliding and _jump_held:
			return "glide"
		return "fall" if vz < -20.0 else "jump"
	if _land_pose_timer > 0.0:
		return "land"
	if _is_idle_pose:
		return "idle"
	if _is_fever_pose:
		return "fever_run"
	return "run"

func _current_frame_rect() -> Rect2:
	if not is_using_custom_sprite():
		return Rect2()
	return CUSTOM_LOADER.call("compute_frame_rect", _custom_tex, _anim_state(), _anim_time) as Rect2

func _refresh_sprite_frame() -> void:
	if _sprite == null or not is_instance_valid(_sprite) or _anim_sprite == null or not is_instance_valid(_anim_sprite):
		return
	var next_clip: String = _anim_state()
	_current_clip = next_clip

	# Shared tint / WCAG reduce_flash hurt-iframe modulation (mirrored on both nodes for compat)
	var mod := Color.WHITE
	if hurt_iframe_timer > 0.0:
		var kj: Node = get_node_or_null("/root/KampaiJuice")
		if kj != null and bool(kj.get("reduce_flash")):
			mod = Color(1.0, 1.0, 1.0, 0.65)
		elif int(floor(_anim_time * 16.0)) % 2 == 0:
			mod = Color(1.0, 1.0, 1.0, 0.52)
	elif star_buff_timer > 0.0:
		mod = Color(1.0, 0.96, 0.65, 1.0)
	_sprite.modulate = mod
	_anim_sprite.modulate = mod

	if is_using_custom_sprite():
		# Character Studio Base64 PNG override path
		_anim_sprite.visible = false
		_sprite.visible = true
		_sprite.texture = _custom_tex
		var rect: Rect2 = _current_frame_rect()
		_sprite.region_rect = rect
		var fit_scale: float = 54.0 / maxf(1.0, rect.size.y)
		_sprite.offset = Vector2(0.0, -rect.size.y * 0.405)
		_sprite.scale = Vector2(fit_scale, fit_scale)
		return

	# Agent Sprite Forge AnimatedSprite2D path (auto-sized 64x64 or 80x80)
	_sprite.visible = false
	_sprite.texture = null
	if _sprite_frames == null:
		_anim_sprite.visible = false
		return
	_anim_sprite.visible = true
	var play_clip: String = _resolve_clip_name(next_clip)
	_anim_sprite.speed_scale = _run_speed_scale if (play_clip == "run" or play_clip == "fever_run") else 1.0
	if _sprite_frames.has_animation(play_clip):
		var anim_name := StringName(play_clip)
		if _anim_sprite.animation != anim_name:
			_anim_sprite.frame = 0
			_anim_sprite.frame_progress = 0.0
			_anim_sprite.play(anim_name)
		elif not _anim_sprite.is_playing() and _sprite_frames.get_animation_loop(anim_name):
			_anim_sprite.play(anim_name)
	elif _sprite_frames.has_animation(&"run") and _anim_sprite.animation != &"run":
		_anim_sprite.play(&"run")

func _sync_visual_position() -> void:
	position = Vector2(base_x + dash_offset_x, lane_y - altitude_z)
	_refresh_sprite_frame()
	queue_redraw()

func current_x() -> float:
	return base_x + dash_offset_x

func get_current_hurtbox_h() -> float:
	return SLIDE_HURTBOX_H if is_sliding else STAND_HURTBOX_H

func get_hurtbox_z_range() -> Vector2:
	return Vector2(altitude_z, altitude_z + get_current_hurtbox_h())

func overlaps_25d(entity_x: float, entity_half_w: float, entity_lane_y: float, z_min: float, z_max: float) -> bool:
	var x_hit: bool = absf(current_x() - entity_x) <= (HURTBOX_HALF_W + entity_half_w)
	if not x_hit:
		return false
	var y_hit: bool = absf(lane_y - entity_lane_y) <= LANE_COLLISION_HALF_BAND
	if not y_hit:
		return false
	var zr: Vector2 = get_hurtbox_z_range()
	return zr.x < z_max and zr.y > z_min

func is_invincible() -> bool:
	return dash_iframe_timer > 0.0 or hurt_iframe_timer > 0.0 or star_buff_timer > 0.0

func _draw() -> void:
	# Ground contact shadow anchored on the lane plane regardless of altitude_z.
	var shadow_scale: float = clampf(1.0 - altitude_z / (JUMP_HEIGHT * 1.6), 0.42, 1.0)
	var shadow_w: float = 16.0 * shadow_scale
	draw_rect(Rect2(-shadow_w, altitude_z - 3.0, shadow_w * 2.0, 6.0), Color(0.02, 0.04, 0.09, 0.45 * shadow_scale))

	# 4-layer dash afterimage ghosts (in world coordinates relative to runner)
	var tex: Texture2D = get_active_texture()
	if not _afterimages.is_empty():
		for g: Dictionary in _afterimages:
			var g_pos: Vector2 = (g["pos"] as Vector2) - position
			var g_alpha: float = float(g["alpha"])
			var g_tex: Texture2D = g.get("tex", tex) as Texture2D
			var g_rect: Rect2 = g.get("custom_rect", Rect2()) as Rect2
			if g_tex == null:
				continue
			var ghost_col := Color(body_color.r, body_color.g, body_color.b, g_alpha)
			if g_rect.size.x > 0.0 and g_rect.size.y > 0.0:
				var dst_rect := Rect2(g_pos.x - 27.0, g_pos.y - 49.0, 54.0, 54.0)
				draw_texture_rect_region(g_tex, dst_rect, g_rect, ghost_col)
			else:
				var dst_forge := Rect2(g_pos.x - _frame_anchor.x, g_pos.y - _frame_anchor.y, _frame_size.x, _frame_size.y)
				draw_texture_rect(g_tex, dst_forge, false, ghost_col)

	# Shield bubble aura around hero when protected
	var gs: Node = get_node_or_null("/root/GameState")
	var has_shield: bool = barrier_charges > 0 or (slot == 0 and gs != null and int(gs.get("shield_layers")) > 0)
	if has_shield and SHIELD_AURA_TEX != null:
		draw_texture_rect(SHIELD_AURA_TEX, Rect2(-28.0, -48.0, 56.0, 56.0), false, Color(1.0, 1.0, 1.0, 0.78))

	# Minimal fallback silhouette ONLY if sprite texture failed to load.
	if tex == null:
		var h: float = get_current_hurtbox_h()
		var w: float = HURTBOX_HALF_W * 2.0
		var fill: Color = Color("#fde047") if is_invincible() else body_color
		draw_rect(Rect2(-HURTBOX_HALF_W, -h, w, h), fill)
		draw_rect(Rect2(-HURTBOX_HALF_W, -h, w, h), Color("#131C35"), false, 2.0)
