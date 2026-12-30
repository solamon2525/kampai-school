class_name PickupItem
extends Node2D
## Pooled 2.5D collectible coin & 7 runner powerups.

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
		draw_circle(Vector2(0.0, -14.0), 8.0, tint)
		draw_circle(Vector2(0.0, -14.0), 8.0, Color("#b45309"), false, 1.5)
		draw_circle(Vector2(-2.0, -16.0), 2.5, Color(1.0, 1.0, 1.0, 0.5))
	else:
		draw_rect(Rect2(-10.0, -24.0, 20.0, 20.0), tint)
		draw_rect(Rect2(-10.0, -24.0, 20.0, 20.0), Color("#0f172a"), false, 2.0)
		draw_rect(Rect2(-5.0, -19.0, 10.0, 10.0), Color(1.0, 1.0, 1.0, 0.45))
