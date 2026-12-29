class_name ShiningHero
extends CharacterBody2D
## Playable Hero for Shining Math Soul:
## - 8 Shining Soul II classes + 8 Color Palettes (palette_swap.gdshader)
## - Hybrid movement + Dash (Ninja leaves Decoy Log!)
## - Hold-to-Charge 3-Tier visual ring (Lv.1 0.55s -> Lv.2 1.15s -> Lv.3 1.85s)
## - Soul Burst trigger + KampaiJuice.pop() & reduce_flash compliance

signal charge_released(player_idx: int, tier: int, aim_dir: Vector2)
signal dashed(player_idx: int, from_pos: Vector2, is_ninja: bool)
signal soul_triggered(player_idx: int)

const PALETTE_SHADER: Shader = preload("res://shaders/palette_swap.gdshader")
const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

const CHARGE_T1: float = 0.55
const CHARGE_T2: float = 1.15
const CHARGE_T3: float = 1.85
const DASH_DURATION: float = 0.22
const DASH_SPEED: float = 410.0

var player_idx: int = 0
var class_id: String = "warrior"
var palette_id: String = "royal_blue"
var aim_dir: Vector2 = Vector2.RIGHT
var invuln_timer: float = 0.0

var _anim: AnimatedSprite2D
var _shadow: Sprite2D
var _mat: ShaderMaterial
var _charge_ring: Line2D
var _soul_halo: Polygon2D
var _tag_lbl: Label

var _dash_timer: float = 0.0
var _dash_cd: float = 0.0
var _dash_dir: Vector2 = Vector2.RIGHT
var _flash_val: float = 0.0
var _charge_sec: float = 0.0
var _charge_tier: int = 0
var _was_charging: bool = false

func _ready() -> void:
	add_to_group("hero")
	collision_layer = 2
	collision_mask = 1

	var col := CollisionShape2D.new()
	var sh := CircleShape2D.new()
	sh.radius = 9.0
	col.shape = sh
	add_child(col)

	_shadow = Sprite2D.new()
	_shadow.texture = PixelArt.get_tex("shadow")
	_shadow.position = Vector2(0, 9)
	_shadow.z_index = -2
	add_child(_shadow)

	_soul_halo = _make_ring_poly(19.0, Color(0.98, 0.80, 0.08, 0.25))
	_soul_halo.position = Vector2(0, 5)
	_soul_halo.scale = Vector2(1.0, 0.55)
	_soul_halo.z_index = -1
	_soul_halo.visible = false
	add_child(_soul_halo)

	_charge_ring = Line2D.new()
	_charge_ring.width = 2.6
	_charge_ring.z_index = 4
	_charge_ring.visible = false
	add_child(_charge_ring)

	_anim = AnimatedSprite2D.new()
	_mat = ShaderMaterial.new()
	_mat.shader = PALETTE_SHADER
	_anim.material = _mat
	add_child(_anim)

	_tag_lbl = Label.new()
	_tag_lbl.position = Vector2(-16, -26)
	_tag_lbl.custom_minimum_size = Vector2(32, 14)
	_tag_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_tag_lbl.add_theme_font_override("font", THAI_FONT)
	_tag_lbl.add_theme_font_size_override("font_size", 10)
	_tag_lbl.add_theme_color_override("font_outline_color", Color("#0b0f1e"))
	_tag_lbl.add_theme_constant_override("outline_size", 3)
	_tag_lbl.visible = false
	add_child(_tag_lbl)

	configure(player_idx, class_id, palette_id)

func _make_ring_poly(rad: float, col: Color) -> Polygon2D:
	var p := Polygon2D.new()
	var pts := PackedVector2Array()
	for i: int in range(24):
		var a: float = float(i) * (TAU / 24.0)
		pts.append(Vector2(cos(a), sin(a)) * rad)
	p.polygon = pts
	p.color = col
	return p

func configure(p_idx: int, cid: String, pal_id: String) -> void:
	player_idx = p_idx
	class_id = cid
	palette_id = pal_id
	if _anim:
		var prefix: String = "hero_" + class_id + "_"
		_anim.sprite_frames = PixelArt.make_frames({
			"idle": [prefix + "idle_0", prefix + "idle_1"],
			"run": [prefix + "run_0", prefix + "run_1"],
		}, 6.0)
		_anim.play("idle")
	apply_palette(pal_id)
	if _tag_lbl:
		_tag_lbl.text = "P1" if player_idx == 0 else "P2"
		_tag_lbl.add_theme_color_override("font_color", Color("#38bdf8") if player_idx == 0 else Color("#fb923c"))
		_tag_lbl.visible = GameState.is_two_player()

func apply_palette(pal_id: String) -> void:
	palette_id = pal_id
	if _mat == null:
		return
	var pal: Dictionary = ContentRegistry.get_palette_def(pal_id)
	_mat.set_shader_parameter("dst_primary", Color(str(pal.get("primary", "#3b82f6"))))
	_mat.set_shader_parameter("dst_secondary", Color(str(pal.get("secondary", "#1e3a8a"))))
	_mat.set_shader_parameter("dst_accent", Color(str(pal.get("accent", "#facc15"))))
	_mat.set_shader_parameter("swap_strength", 0.0 if pal_id == "royal_blue" else 1.0)

func trigger_dash() -> void:
	if _dash_cd > 0.0 or _dash_timer > 0.0:
		return
	var from_p: Vector2 = global_position
	_dash_dir = aim_dir.normalized() if aim_dir.length() > 0.1 else Vector2.RIGHT
	_dash_timer = DASH_DURATION
	var swift_lv: int = int(GameState.players[player_idx]["passives"].get("swift_boots", 0)) if player_idx < GameState.players.size() else 0
	var base_cd: float = 2.1 if (class_id == "archer" or class_id == "ninja") else 2.7
	_dash_cd = maxf(1.2, base_cd - float(swift_lv) * 0.25)
	invuln_timer = maxf(invuln_timer, 0.30)
	AudioSynth.play_varied("dash")
	KampaiJuice.pop(_anim, Vector2(1.26, 0.78), 0.14)
	dashed.emit(player_idx, from_p, class_id == "ninja")

func take_hit_visual() -> void:
	invuln_timer = 0.65
	_flash_val = 1.0
	if _anim:
		KampaiJuice.pop(_anim, Vector2(0.82, 1.22), 0.16)
		if KampaiJuice.reduce_flash:
			_anim.modulate = Color(1.0, 1.0, 1.0, 0.72)

func _physics_process(delta: float) -> void:
	if not GameState.run_active:
		velocity = Vector2.ZERO
		return
	if player_idx >= GameState.players.size() or not bool(GameState.players[player_idx].get("alive", true)):
		visible = false
		return
	visible = true

	if invuln_timer > 0.0:
		invuln_timer = maxf(0.0, invuln_timer - delta)
		if invuln_timer <= 0.0 and _anim:
			_anim.modulate = Color.WHITE
	if _dash_cd > 0.0:
		_dash_cd = maxf(0.0, _dash_cd - delta)
	if _flash_val > 0.0:
		_flash_val = maxf(0.0, _flash_val - delta * 5.0)
	if _mat:
		_mat.set_shader_parameter("flash_amount", 0.0 if KampaiJuice.reduce_flash else _flash_val)

	# Poison DoT tick
	var pstate: Dictionary = GameState.players[player_idx]
	if float(pstate.get("poison_sec", 0.0)) > 0.0:
		pstate["poison_sec"] = maxf(0.0, float(pstate["poison_sec"]) - delta)
		pstate["hp"] = maxf(1.0, float(pstate["hp"]) - 2.6 * delta)

	# Input vector
	var inp: Vector2 = _read_move_input()
	if inp.length() > 0.1:
		aim_dir = inp.normalized()

	# Dash input
	var dash_act: String = "p1_dash" if player_idx == 0 else "p2_dash"
	if Input.is_action_just_pressed(dash_act):
		trigger_dash()

	# Soul Burst input
	var soul_act: String = "p1_soul" if player_idx == 0 else "p2_soul"
	if Input.is_action_just_pressed(soul_act) and GameState.can_trigger_soul():
		soul_triggered.emit(player_idx)

	# Hold-to-Charge 3-Tier logic
	_process_charge(delta)

	# Movement speed (slightly slower 75% while charging!)
	var spd: float = GameState.get_player_stat(player_idx, "move_speed")
	if _dash_timer > 0.0:
		_dash_timer = maxf(0.0, _dash_timer - delta)
		velocity = _dash_dir * DASH_SPEED
	else:
		var mult: float = 0.75 if _charge_sec > 0.05 else 1.0
		velocity = inp * spd * mult

	move_and_slide()

	if _anim:
		if velocity.length() > 8.0:
			_anim.play("run")
			if absf(velocity.x) > 4.0:
				_anim.flip_h = velocity.x < 0.0
		else:
			_anim.play("idle")

	if _soul_halo:
		_soul_halo.visible = GameState.can_trigger_soul()
		if _soul_halo.visible:
			var sc: float = 1.0 + 0.12 * sin(Time.get_ticks_msec() * 0.008)
			_soul_halo.scale = Vector2(sc, sc * 0.55)

func _read_move_input() -> Vector2:
	var v: Vector2 = Vector2.ZERO
	if player_idx == 0:
		if Input.is_action_pressed("p1_left") or (not GameState.is_two_player() and Input.is_action_pressed("p2_left")):
			v.x -= 1.0
		if Input.is_action_pressed("p1_right") or (not GameState.is_two_player() and Input.is_action_pressed("p2_right")):
			v.x += 1.0
		if Input.is_action_pressed("p1_up") or (not GameState.is_two_player() and Input.is_action_pressed("p2_up")):
			v.y -= 1.0
		if Input.is_action_pressed("p1_down") or (not GameState.is_two_player() and Input.is_action_pressed("p2_down")):
			v.y += 1.0
		if v.length() < 0.1 and KampaiBridge.touch_vec.length() > 0.12:
			v = KampaiBridge.touch_vec
	else:
		if Input.is_action_pressed("p2_left"): v.x -= 1.0
		if Input.is_action_pressed("p2_right"): v.x += 1.0
		if Input.is_action_pressed("p2_up"): v.y -= 1.0
		if Input.is_action_pressed("p2_down"): v.y += 1.0
	return v.normalized() if v.length() > 1.0 else v

func _process_charge(delta: float) -> void:
	var charge_act: String = "p1_charge" if player_idx == 0 else "p2_charge"
	var held: bool = Input.is_action_pressed(charge_act) or (player_idx == 0 and KampaiBridge.touch_charge_held)
	var spd_mult: float = GameState.get_player_stat(player_idx, "charge_speed")
	var pstate: Dictionary = GameState.players[player_idx]

	if held:
		_was_charging = true
		_charge_sec = minf(CHARGE_T3 + 0.1, _charge_sec + delta * spd_mult)
		var prev_tier: int = _charge_tier
		if _charge_sec >= CHARGE_T3:
			_charge_tier = 3
		elif _charge_sec >= CHARGE_T2:
			_charge_tier = 2
		elif _charge_sec >= CHARGE_T1:
			_charge_tier = 1
		else:
			_charge_tier = 0
		if _charge_tier > prev_tier:
			AudioSynth.play("charge_lv%d" % _charge_tier)
			KampaiJuice.pop(_anim, Vector2(1.16, 0.88), 0.12)
	elif _was_charging:
		_was_charging = false
		if _charge_tier >= 1:
			charge_released.emit(player_idx, _charge_tier, aim_dir)
		_charge_sec = 0.0
		_charge_tier = 0

	var ratio: float = clampf(_charge_sec / CHARGE_T3, 0.0, 1.0)
	pstate["charge_ratio"] = ratio
	pstate["charge_tier"] = _charge_tier
	_update_charge_visual(ratio, _charge_tier)

func _update_charge_visual(ratio: float, tier: int) -> void:
	var col: Color = Color("#38bdf8")
	if tier >= 3:
		col = Color("#f472b6")
	elif tier == 2:
		col = Color("#facc15")
	if _mat:
		_mat.set_shader_parameter("charge_glow", ratio if not KampaiJuice.reduce_flash else ratio * 0.4)
		_mat.set_shader_parameter("charge_color", col)
	if _charge_ring == null:
		return
	_charge_ring.visible = ratio > 0.04
	if not _charge_ring.visible:
		return
	_charge_ring.clear_points()
	_charge_ring.default_color = col
	var rad: float = 15.0 + float(tier) * 3.0
	var segs: int = max(3, int(round(24.0 * ratio)))
	var rot: float = Time.get_ticks_msec() * 0.005
	for i: int in range(segs + 1):
		var a: float = rot + (TAU * float(i) / 24.0)
		_charge_ring.add_point(Vector2(cos(a) * rad, sin(a) * rad * 0.65 + 6.0))
