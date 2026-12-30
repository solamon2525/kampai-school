class_name PickupItem
extends Node2D
## Pooled 2.5D collectible coin & 7 runner powerups with Hi-bit sprites.

const COIN_SHEET: Texture2D = preload("res://assets/sprites/props/coin_sheet.png")
const POWERUP_SHEET: Texture2D = preload("res://assets/sprites/props/powerup_sheet.png")
const POWERUP_FRAMES: Dictionary = {
	"shield_bubble": 0,
	"turbo_star": 1,
	"coin_magnet": 2,
	"double_score": 3,
	"slow_hourglass": 4,
	"heart_fruit": 5,
	"math_bomb": 6,
}

var x: float = 0.0
var lane_index: int = 0
var lane_y: float = 200.0
var z_min: float = 0.0
var z_max: float = 34.0
var half_w: float = 12.0

var pickup_id: String = "coin"
var value: int = 10
var tint: Color = Color("#fde047")
var collected: bool = false
var _phase: float = 0.0

func configure(desc: Dictionary) -> void:
	pickup_id = str(desc.get("pickup_id", desc.get("id", "coin")))
	x = float(desc.get("x", 640.0))
	lane_index = int(desc.get("lane_index", 1))
	lane_y = float(desc.get("lane_y", RunnerController.LANE_Y[clampi(lane_index, 0, 3)]))
	z_min = float(desc.get("z_min", 0.0))
	z_max = float(desc.get("z_max", 34.0))
	half_w = float(desc.get("half_w", 12.0))
	value = int(desc.get("value", 10))
	tint = Color(str(desc.get("color", "#fde047")))
	collected = false
	_phase = fmod(absf(x) * 0.05, TAU)
	sync_visual()

func step(dt: float, scroll_speed: float) -> void:
	x -= scroll_speed * dt
	_phase += dt * 4.5
	sync_visual()

func sync_visual() -> void:
	var z_mid: float = (z_min + z_max) * 0.5
	var bob: float = sin(_phase) * 3.0
	position = Vector2(x, lane_y - (z_mid - 16.0) + bob)
	queue_redraw()

func _draw() -> void:
	if pickup_id == "coin":
		if COIN_SHEET != null:
			var frame_idx: int = int(floor(_phase * 1.4)) % 4
			draw_texture_rect_region(COIN_SHEET, Rect2(-12.0, -26.0, 24.0, 24.0), Rect2(float(frame_idx) * 24.0, 0.0, 24.0, 24.0))
			return
		draw_circle(Vector2(0.0, -14.0), 8.0, tint)
		return
	if POWERUP_SHEET != null and POWERUP_FRAMES.has(pickup_id):
		var p_idx: int = int(POWERUP_FRAMES[pickup_id])
		draw_texture_rect_region(POWERUP_SHEET, Rect2(-15.0, -30.0, 30.0, 30.0), Rect2(float(p_idx) * 32.0, 0.0, 32.0, 32.0))
		return
	draw_rect(Rect2(-10.0, -24.0, 20.0, 20.0), tint)
	draw_rect(Rect2(-10.0, -24.0, 20.0, 20.0), Color("#131C35"), false, 2.0)
