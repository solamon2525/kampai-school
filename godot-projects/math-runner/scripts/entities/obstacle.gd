class_name ObstacleEntity
extends Node2D
## 2.5D biome hazard / interactive obstacle entity (pooled).
## Handles telegraph countdown (e.g. magma_vent 1.2s), bounce pads,
## dash-breakable barriers, and quicksand slow zones with Hi-bit sprites.

static var _tex_cache: Dictionary = {}

var x: float = 0.0
var lane_index: int = 0
var lane_y: float = 200.0
var z_min: float = 0.0
var z_max: float = 28.0
var half_w: float = 16.0

var obstacle_id: String = "hay_bale"
var biome_id: String = "windmill_meadow"
var counter_action: String = "jump"
var breakable_by_dash: bool = false
var beneficial: bool = false
var telegraph_sec: float = 0.0
var telegraph_remaining: float = 0.0
var bounce_z: float = 86.0
var slow_sec: float = 1.6
var slow_mult: float = 0.65
var shatter_score: int = 25
var tint: Color = Color("#eab308")
var consumed: bool = false
var is_boss_attack: bool = false

func _get_tex(oid: String) -> Texture2D:
	if _tex_cache.has(oid):
		return _tex_cache[oid] as Texture2D
	var path: String = "res://assets/sprites/obstacles/%s.png" % oid
	var tex: Texture2D = load(path) as Texture2D if ResourceLoader.exists(path) else null
	_tex_cache[oid] = tex
	return tex

func configure(desc: Dictionary) -> void:
	obstacle_id = str(desc.get("obstacle_id", desc.get("id", "hay_bale")))
	biome_id = str(desc.get("biome_id", "windmill_meadow"))
	x = float(desc.get("x", 640.0))
	lane_index = int(desc.get("lane_index", 1))
	lane_y = float(desc.get("lane_y", RunnerController.LANE_Y[clampi(lane_index, 0, 3)]))
	z_min = float(desc.get("z_min", 0.0))
	z_max = float(desc.get("z_max", 28.0))
	half_w = float(desc.get("half_w", 16.0))
	counter_action = str(desc.get("counter_action", "jump"))
	breakable_by_dash = bool(desc.get("breakable_by_dash", false))
	beneficial = bool(desc.get("beneficial", false))
	telegraph_sec = maxf(0.0, float(desc.get("telegraph_sec", 0.0)))
	telegraph_remaining = telegraph_sec
	bounce_z = float(desc.get("bounce_z", 86.0))
	slow_sec = float(desc.get("slow_sec", 1.6))
	slow_mult = float(desc.get("slow_mult", 0.65))
	shatter_score = int(desc.get("shatter_score", 25))
	tint = Color(str(desc.get("color", "#eab308")))
	consumed = false
	is_boss_attack = bool(desc.get("is_boss_attack", false))
	sync_visual()

func step(dt: float, scroll_speed: float) -> void:
	x -= scroll_speed * dt
	if telegraph_remaining > 0.0:
		telegraph_remaining = maxf(0.0, telegraph_remaining - dt)
	sync_visual()

func is_hazard_active() -> bool:
	return (not consumed) and (telegraph_remaining <= 0.0)

func sync_visual() -> void:
	position = Vector2(x, lane_y)
	queue_redraw()

func get_sprite_draw_rect() -> Rect2:
	if counter_action == "slide":
		return Rect2(-26.0, -52.0, 52.0, 52.0)
	return Rect2(-26.0, -48.0, 52.0, 52.0)

func get_telegraph_alpha() -> float:
	if telegraph_remaining <= 0.0:
		return 0.0
	var kj: Node = get_node_or_null("/root/KampaiJuice")
	if kj != null and bool(kj.get("reduce_flash")):
		return 0.72
	return 0.45 + 0.45 * absf(sin(telegraph_remaining * 10.0))

func _draw() -> void:
	draw_rect(Rect2(-half_w, -3.0, half_w * 2.0, 6.0), Color(0.02, 0.04, 0.09, 0.40))

	if telegraph_remaining > 0.0:
		var pulse: float = get_telegraph_alpha()
		draw_rect(Rect2(-half_w, -6.0, half_w * 2.0, 12.0), Color("#ef4444", pulse * 0.55))
		draw_rect(Rect2(-half_w, -6.0, half_w * 2.0, 12.0), Color("#fde047", pulse), false, 2.0)
		return

	var tex: Texture2D = _get_tex(obstacle_id)
	if tex != null:
		draw_texture_rect(tex, get_sprite_draw_rect(), false)
		return

	# Clean fallback for boss attack IDs without standalone obstacle textures
	var draw_top: float = -z_max
	var draw_h: float = maxf(10.0, z_max - z_min)
	if counter_action == "slide":
		draw_rect(Rect2(-half_w, draw_top, half_w * 2.0, minf(draw_h, 28.0)), tint)
		draw_rect(Rect2(-half_w, draw_top, half_w * 2.0, minf(draw_h, 28.0)), Color("#131C35"), false, 2.0)
	else:
		var box_h: float = clampf(draw_h, 16.0, 48.0)
		draw_rect(Rect2(-half_w, -box_h, half_w * 2.0, box_h), tint)
		draw_rect(Rect2(-half_w, -box_h, half_w * 2.0, box_h), Color("#131C35"), false, 2.0)
		if breakable_by_dash:
			draw_line(Vector2(-half_w * 0.5, -box_h + 4.0), Vector2(2.0, -box_h * 0.5), Color("#f8fafc"), 2.0)
			draw_line(Vector2(2.0, -box_h * 0.5), Vector2(half_w * 0.4, -6.0), Color("#f8fafc"), 2.0)
