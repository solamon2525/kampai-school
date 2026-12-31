class_name RivalGhost
extends Node2D
## Translucent rival runner sprite for local_2p_rival / online / versus / daily modes.
## Renders Agent Sprite Forge SpriteFrames (volt_fox.tres) or custom Character Studio sheet.

const CUSTOM_LOADER: GDScript = preload("res://scripts/systems/custom_sprite_loader.gd")
const DEFAULT_GHOST_FRAMES: SpriteFrames = preload("res://assets/sprites/heroes/volt_fox.tres")

var x: float = 136.0
var lane_index: int = 2
var lane_y: float = 248.0
var z_min: float = 0.0
var z_max: float = 36.0
var half_w: float = 12.0

var rival_name: String = "คู่แข่ง"
var rival_score: int = 0
var active: bool = false
var _target_lane_y: float = 248.0
var _hover_t: float = 0.0
var _custom_tex: Texture2D = null

func configure(p_active: bool, p_name: String = "คู่แข่ง", start_lane: int = 2) -> void:
	active = p_active
	visible = p_active
	rival_name = p_name
	lane_index = clampi(start_lane, 0, 3)
	lane_y = RunnerController.LANE_Y[lane_index]
	_target_lane_y = lane_y
	rival_score = 0
	position = Vector2(x, lane_y)
	queue_redraw()

func set_custom_sprite_texture(tex: Texture2D) -> void:
	_custom_tex = tex
	queue_redraw()

func set_rival_state(p_score: int, p_lane: int = -1, p_name: String = "") -> void:
	rival_score = maxi(0, p_score)
	if not p_name.is_empty():
		rival_name = p_name
	if p_lane >= 0:
		lane_index = clampi(p_lane, 0, 3)
		_target_lane_y = RunnerController.LANE_Y[lane_index]

func step(dt: float, p1_score: int) -> void:
	if not active:
		return
	_hover_t += dt * 3.0
	lane_y = move_toward(lane_y, _target_lane_y, 240.0 * dt)
	var lead_offset: float = clampf(float(rival_score - p1_score) * 0.6, -40.0, 90.0)
	x = 136.0 + lead_offset
	position = Vector2(x, lane_y - absf(sin(_hover_t)) * 4.0)
	queue_redraw()

func _draw() -> void:
	if not active:
		return
	var ghost_col := Color(1.0, 0.72, 0.90, 0.56)
	if _custom_tex != null:
		var src: Rect2 = CUSTOM_LOADER.call("compute_frame_rect", _custom_tex, "run", _hover_t) as Rect2
		draw_texture_rect_region(_custom_tex, Rect2(-26.0, -48.0, 52.0, 52.0), src, ghost_col)
		return
	if DEFAULT_GHOST_FRAMES != null and DEFAULT_GHOST_FRAMES.has_animation("run"):
		var count: int = DEFAULT_GHOST_FRAMES.get_frame_count("run")
		if count > 0:
			var fidx: int = int(floor(_hover_t * 3.0)) % count
			var frame_tex: Texture2D = DEFAULT_GHOST_FRAMES.get_frame_texture("run", fidx)
			if frame_tex != null:
				draw_texture_rect(frame_tex, Rect2(-32.0, -59.0, 64.0, 64.0), false, ghost_col)
				return
	draw_rect(Rect2(-12.0, -36.0, 24.0, 36.0), Color("#f472b6", 0.42))
	draw_rect(Rect2(-12.0, -36.0, 24.0, 36.0), Color("#fbcfe8", 0.78), false, 1.5)
