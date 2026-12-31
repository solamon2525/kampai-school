class_name BossEntity
extends Node2D
## Runtime visual & spatial representation for the 6 biome Math Bosses.
## Uses Agent Sprite Forge skeletal-rigged SpriteFrames (80x80, anchor 40,74)
## with idle/telegraph/attack/hurt clips, hit_flash.gdshader, and
## boss_shield.gdshader equation barrier respecting reduced motion.

const HIT_FLASH_SHADER: Shader = preload("res://shaders/hit_flash.gdshader")
const BOSS_SHIELD_SHADER: Shader = preload("res://shaders/boss_shield.gdshader")

static var _boss_frames_cache: Dictionary = {}

var x: float = 556.0
var lane_index: int = 1
var lane_y: float = 200.0
var z_min: float = 0.0
var z_max: float = 80.0
var half_w: float = 34.0

var boss_id: String = ""
var name_th: String = ""
var hp: int = 0
var max_hp: int = 3
var phase: int = 1
var active: bool = false
var tint: Color = Color("#facc15")
var telegraph_lane: int = -1
var telegraph_ratio: float = 0.0

var _bob_t: float = 0.0
var _flash_amount: float = 0.0
var _hurt_timer: float = 0.0
var _attack_timer: float = 0.0
var _current_clip: String = "idle"
var _sprite: AnimatedSprite2D = null
var _flash_mat: ShaderMaterial = null
var _shield_mat: ShaderMaterial = null
var _shield_rect: ColorRect = null

func _ready() -> void:
	_ensure_visuals()

func _ensure_visuals() -> void:
	if _sprite != null and is_instance_valid(_sprite):
		return
	_sprite = AnimatedSprite2D.new()
	_sprite.name = "BossSprite"
	_sprite.centered = false
	_sprite.offset = Vector2(-40.0, -74.0)
	_sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_flash_mat = ShaderMaterial.new()
	_flash_mat.shader = HIT_FLASH_SHADER
	_flash_mat.set_shader_parameter("flash_amount", 0.0)
	_flash_mat.set_shader_parameter("flash_color", Color("#fef08a"))
	_sprite.material = _flash_mat
	add_child(_sprite)

	_shield_rect = ColorRect.new()
	_shield_rect.name = "BossShieldAura"
	_shield_rect.size = Vector2(112.0, 112.0)
	_shield_rect.position = Vector2(-56.0, -90.0)
	_shield_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_shield_mat = ShaderMaterial.new()
	_shield_mat.shader = BOSS_SHIELD_SHADER
	_shield_mat.set_shader_parameter("shield_ratio", 1.0)
	_shield_mat.set_shader_parameter("crack_amount", 0.0)
	_shield_mat.set_shader_parameter("pulse_time", 0.0)
	_shield_mat.set_shader_parameter("reduced_motion", 0.0)
	_shield_rect.material = _shield_mat
	add_child(_shield_rect)

func get_animated_sprite_node() -> AnimatedSprite2D:
	_ensure_visuals()
	return _sprite

func get_current_animation() -> String:
	return _current_clip

func _get_boss_frames(bid: String) -> SpriteFrames:
	if bid.is_empty():
		return null
	if _boss_frames_cache.has(bid):
		return _boss_frames_cache[bid] as SpriteFrames
	var path: String = "res://assets/sprites/bosses/%s.tres" % bid
	var frames: SpriteFrames = load(path) as SpriteFrames if ResourceLoader.exists(path) else null
	_boss_frames_cache[bid] = frames
	return frames

func trigger_hit_flash(amount: float = 0.95) -> void:
	var kj: Node = get_node_or_null("/root/KampaiJuice")
	var allow_full: bool = true
	if kj != null and kj.has_method("request_flash"):
		allow_full = bool(kj.call("request_flash", Color("#fef08a"), 0.14))
	elif kj != null and bool(kj.get("reduce_flash")):
		allow_full = false
	_flash_amount = clampf(amount, 0.0, 1.0) if allow_full else minf(amount, 0.25)
	_hurt_timer = maxf(_hurt_timer, 0.24)
	if _flash_mat != null:
		_flash_mat.set_shader_parameter("flash_amount", _flash_amount)
	_sync_boss_visuals()
	if _sprite != null and _sprite.sprite_frames != null and _sprite.sprite_frames.has_animation(&"hurt"):
		_sprite.animation = &"hurt"
		_sprite.frame = 0
		_sprite.frame_progress = 0.0
		_sprite.play(&"hurt")

func trigger_attack(duration: float = 0.34) -> void:
	_attack_timer = maxf(_attack_timer, duration)
	_sync_boss_visuals()
	if (
		_desired_animation() == "attack"
		and _sprite != null
		and _sprite.sprite_frames != null
		and _sprite.sprite_frames.has_animation(&"attack")
	):
		_sprite.animation = &"attack"
		_sprite.frame = 0
		_sprite.frame_progress = 0.0
		_sprite.play(&"attack")

func get_flash_amount() -> float:
	return _flash_amount

func apply_state(hud_state: Dictionary) -> void:
	_ensure_visuals()
	active = bool(hud_state.get("active", false))
	visible = active
	if not active:
		return
	var prev_hp: int = hp
	boss_id = str(hud_state.get("id", ""))
	name_th = str(hud_state.get("nameTh", ""))
	hp = int(hud_state.get("hp", 0))
	max_hp = maxi(1, int(hud_state.get("maxHp", 3)))
	phase = int(hud_state.get("phase", 1))
	tint = Color(str(hud_state.get("color", "#facc15")))
	telegraph_lane = int(hud_state.get("telegraphLane", -1))
	telegraph_ratio = float(hud_state.get("telegraphRatio", 0.0))
	if hp < prev_hp and prev_hp > 0:
		trigger_hit_flash(0.95)
	lane_index = telegraph_lane if telegraph_lane >= 0 else 1
	lane_y = RunnerController.LANE_Y[clampi(lane_index, 0, 3)]
	position = Vector2(x, lane_y)
	_sync_boss_visuals()
	queue_redraw()

func _desired_animation() -> String:
	if _hurt_timer > 0.0 or _flash_amount > 0.12:
		return "hurt"
	if _attack_timer > 0.0:
		return "attack"
	if telegraph_lane >= 0 and telegraph_ratio > 0.0:
		return "telegraph"
	return "idle"

func _sync_boss_visuals() -> void:
	if _sprite == null:
		return
	var frames: SpriteFrames = _get_boss_frames(boss_id)
	if _sprite.sprite_frames != frames:
		_sprite.sprite_frames = frames
	if frames != null:
		_sprite.visible = true
		var next_clip: String = _desired_animation()
		_current_clip = next_clip
		if frames.has_animation(next_clip):
			var anim_name := StringName(next_clip)
			if _sprite.animation != anim_name:
				_sprite.frame = 0
				_sprite.frame_progress = 0.0
				_sprite.play(anim_name)
			elif not _sprite.is_playing() and frames.get_animation_loop(anim_name):
				_sprite.play(anim_name)
		elif frames.has_animation(&"idle") and _sprite.animation != &"idle":
			_sprite.play(&"idle")
		_sprite.speed_scale = 1.25 if phase == 2 else 1.0
	else:
		_sprite.visible = false

	var kj: Node = get_node_or_null("/root/KampaiJuice")
	var reduced: bool = kj != null and (bool(kj.get("reduce_flash")) or bool(kj.get("reduce_shake")))
	if _shield_mat != null and _shield_rect != null:
		var ratio: float = clampf(float(hp) / float(maxi(1, max_hp)), 0.0, 1.0)
		_shield_rect.visible = active and hp > 0
		_shield_mat.set_shader_parameter("shield_ratio", ratio)
		_shield_mat.set_shader_parameter("crack_amount", clampf(1.0 - ratio, 0.0, 1.0))
		_shield_mat.set_shader_parameter("shield_color", Color("#fb7185", 0.85) if phase == 2 else Color("#38bdf8", 0.85))
		_shield_mat.set_shader_parameter("pulse_time", _bob_t)
		_shield_mat.set_shader_parameter("reduced_motion", 1.0 if reduced else 0.0)

func step(dt: float) -> void:
	if not active:
		return
	_bob_t += dt * (4.5 if phase == 2 else 2.6)
	if _hurt_timer > 0.0:
		_hurt_timer = maxf(0.0, _hurt_timer - dt)
	if _attack_timer > 0.0:
		_attack_timer = maxf(0.0, _attack_timer - dt)
	if _flash_amount > 0.0:
		_flash_amount = maxf(0.0, _flash_amount - dt * 4.5)
		if _flash_mat != null:
			_flash_mat.set_shader_parameter("flash_amount", _flash_amount)
	position = Vector2(x, lane_y + sin(_bob_t) * 6.0)
	_sync_boss_visuals()
	queue_redraw()

func _draw() -> void:
	if not active:
		return
	# Ground contact shadow
	draw_rect(Rect2(-34.0, -4.0, 68.0, 8.0), Color(0.02, 0.04, 0.09, 0.42))
	# Telegraph lane warning beam extending left from boss
	if telegraph_lane >= 0 and telegraph_ratio > 0.0:
		var kj: Node = get_node_or_null("/root/KampaiJuice")
		var pulse: float = 0.30 if (kj != null and bool(kj.get("reduce_flash"))) else (0.25 + 0.35 * absf(sin(_bob_t * 3.0)))
		draw_rect(Rect2(-520.0, -18.0, 500.0, 36.0), Color("#ef4444", pulse))
		draw_line(Vector2(-520.0, 0.0), Vector2(-20.0, 0.0), Color("#fde047", 0.8), 2.0)

	# Fallback body silhouette only when boss SpriteFrames missing
	if _sprite == null or _sprite.sprite_frames == null:
		var body_col: Color = Color("#fb7185") if phase == 2 else tint
		draw_rect(Rect2(-half_w, -68.0, half_w * 2.0, 62.0), body_col)
		draw_rect(Rect2(-half_w, -68.0, half_w * 2.0, 62.0), Color("#131C35"), false, 2.5)
