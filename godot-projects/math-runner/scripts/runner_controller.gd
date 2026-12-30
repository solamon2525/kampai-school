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

const LANE_Y: Array[float] = [152.0, 200.0, 248.0, 296.0]
const LANE_SWITCH_DUR: float = 0.11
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
	reset_state()

func reset_state() -> void:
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
	# Initialize sequence cursors and bridge hold state without firing actions (prevents frame-0 phantom inputs on restart).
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
			# Only cut on a true bridge true -> false edge when InputMap is not holding jump.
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
		# Preserve taps queued right at the start of a 0.11s switch so rapid double-taps never drop.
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
	dashed.emit(slot)
	return true

func reduce_dash_cooldown(ratio: float) -> void:
	var r: float = clampf(ratio, 0.0, 1.0)
	dash_cooldown_timer = maxf(0.0, dash_cooldown_timer * (1.0 - r))

func step_physics(dt: float) -> void:
	var safe_dt: float = maxf(0.0, dt)
	if safe_dt == 0.0:
		_sync_visual_position()
		return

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

	# Dash horizontal offset
	if is_dashing:
		dash_timer = maxf(0.0, dash_timer - safe_dt)
		var dash_progress: float = 1.0 - (dash_timer / maxf(0.001, DASH_DURATION))
		var target_offset: float = DASH_X_OFFSET * dash_dist_mult
		dash_offset_x = target_offset * sin(clampf(dash_progress, 0.0, 1.0) * PI * 0.5)
		if dash_timer <= 0.0:
			is_dashing = false
	else:
		dash_offset_x = move_toward(dash_offset_x, 0.0, DASH_X_OFFSET * dash_dist_mult * safe_dt * 6.0)

	# Elastic lane interpolation + buffered chaining (scaled by biome friction)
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

	# Vertical kinematics (Velocity Verlet for exact jump peak regardless of apex hang)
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

func _sync_visual_position() -> void:
	position = Vector2(base_x + dash_offset_x, lane_y - altitude_z)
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
	# Ground shadow anchored on the lane plane regardless of altitude_z.
	var shadow_scale: float = clampf(1.0 - altitude_z / (JUMP_HEIGHT * 1.6), 0.42, 1.0)
	var shadow_w: float = 16.0 * shadow_scale
	draw_rect(Rect2(-shadow_w, altitude_z - 3.0, shadow_w * 2.0, 6.0), Color(0.02, 0.04, 0.09, 0.45 * shadow_scale))

	# Minimal crisp silhouette sized strictly to hurtbox for M1 visual sanity check.
	var h: float = get_current_hurtbox_h()
	var w: float = HURTBOX_HALF_W * 2.0
	var fill: Color = Color("#fde047") if is_invincible() else body_color
	draw_rect(Rect2(-HURTBOX_HALF_W, -h, w, h), fill)
	draw_rect(Rect2(-HURTBOX_HALF_W + 2.0, -h + 2.0, w - 4.0, 6.0), Color(1.0, 1.0, 1.0, 0.35))
	draw_rect(Rect2(-HURTBOX_HALF_W, -h, w, h), Color("#0f172a"), false, 2.0)
