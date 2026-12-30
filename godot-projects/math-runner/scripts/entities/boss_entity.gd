class_name BossEntity
extends Node2D
## Runtime visual & spatial representation for the 6 biome Math Bosses.
## Renders 2-frame Hi-bit boss sheets (256x128), hit_flash.gdshader,
## and boss_shield.gdshader equation barrier respecting reduced motion.

const HIT_FLASH_SHADER: Shader = preload("res://shaders/hit_flash.gdshader")
const BOSS_SHIELD_SHADER: Shader = preload("res://shaders/boss_shield.gdshader")

static var _boss_tex_cache: Dictionary = {}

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
var _sprite: Sprite2D = null
var _flash_mat: ShaderMaterial = null
var _shield_mat: ShaderMaterial = null
var _shield_rect: ColorRect = null

func _ready() -> void:
	_ensure_visuals()

func _ensure_visuals() -> void:
	if _sprite != null and is_instance_valid(_sprite):
		return
	_sprite = Sprite2D.new()
	_sprite.name = "BossSprite"
	_sprite.centered = true
	_sprite.region_enabled = true
	_sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_sprite.position = Vector2(0.0, -42.0)
	_flash_mat = ShaderMaterial.new()
	_flash_mat.shader = HIT_FLASH_SHADER
	_flash_mat.set_shader_parameter("flash_amount", 0.0)
	_flash_mat.set_shader_parameter("flash_color", Color("#fef08a"))
	_sprite.material = _flash_mat
	add_child(_sprite)

	_shield_rect = ColorRect.new()
	_shield_rect.name = "BossShieldAura"
	_shield_rect.size = Vector2(118.0, 118.0)
	_shield_rect.position = Vector2(-59.0, -100.0)
	_shield_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_shield_mat = ShaderMaterial.new()
	_shield_mat.shader = BOSS_SHIELD_SHADER
	_shield_mat.set_shader_parameter("shield_ratio", 1.0)
	_shield_mat.set_shader_parameter("crack_amount", 0.0)
	_shield_mat.set_shader_parameter("pulse_time", 0.0)
	_shield_mat.set_shader_parameter("reduced_motion", 0.0)
	_shield_rect.material = _shield_mat
	add_child(_shield_rect)

func _get_boss_tex(bid: String) -> Texture2D:
	if bid.is_empty():
		return null
	if _boss_tex_cache.has(bid):
		return _boss_tex_cache[bid] as Texture2D
	var path: String = "res://assets/sprites/bosses/%s.png" % bid
	var tex: Texture2D = load(path) as Texture2D if ResourceLoader.exists(path) else null
	_boss_tex_cache[bid] = tex
	return tex

func trigger_hit_flash(amount: float = 0.95) -> void:
	var kj: Node = get_node_or_null("/root/KampaiJuice")
	var allow_full: bool = true
	if kj != null and kj.has_method("request_flash"):
		allow_full = bool(kj.call("request_flash", Color("#fef08a"), 0.14))
	elif kj != null and bool(kj.get("reduce_flash")):
		allow_full = false
	_flash_amount = clampf(amount, 0.0, 1.0) if allow_full else minf(amount, 0.25)
	if _flash_mat != null:
		_flash_mat.set_shader_parameter("flash_amount", _flash_amount)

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

func _sync_boss_visuals() -> void:
	if _sprite == null:
		return
	var tex: Texture2D = _get_boss_tex(boss_id)
	_sprite.texture = tex
	if tex != null:
		_sprite.visible = true
		var is_charging: bool = (telegraph_lane >= 0 and telegraph_ratio > 0.0) or (phase == 2 and int(floor(_bob_t * 2.0)) % 2 == 1)
		_sprite.region_rect = Rect2(128.0 if is_charging else 0.0, 0.0, 128.0, 128.0)
		_sprite.scale = Vector2(0.76, 0.76)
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

	# Fallback body silhouette only when boss sprite sheet missing
	if _sprite == null or _sprite.texture == null:
		var body_col: Color = Color("#fb7185") if phase == 2 else tint
		draw_rect(Rect2(-half_w, -68.0, half_w * 2.0, 62.0), body_col)
		draw_rect(Rect2(-half_w, -68.0, half_w * 2.0, 62.0), Color("#131C35"), false, 2.5)
