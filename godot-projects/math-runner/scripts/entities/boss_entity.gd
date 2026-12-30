class_name BossEntity
extends Node2D
## Runtime visual & spatial representation for the 6 biome Math Bosses.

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

func apply_state(hud_state: Dictionary) -> void:
	active = bool(hud_state.get("active", false))
	visible = active
	if not active:
		return
	boss_id = str(hud_state.get("id", ""))
	name_th = str(hud_state.get("nameTh", ""))
	hp = int(hud_state.get("hp", 0))
	max_hp = maxi(1, int(hud_state.get("maxHp", 3)))
	phase = int(hud_state.get("phase", 1))
	tint = Color(str(hud_state.get("color", "#facc15")))
	telegraph_lane = int(hud_state.get("telegraphLane", -1))
	telegraph_ratio = float(hud_state.get("telegraphRatio", 0.0))
	lane_index = telegraph_lane if telegraph_lane >= 0 else 1
	lane_y = RunnerController.LANE_Y[clampi(lane_index, 0, 3)]
	position = Vector2(x, lane_y)
	queue_redraw()

func step(dt: float) -> void:
	if not active:
		return
	_bob_t += dt * (4.5 if phase == 2 else 2.6)
	position = Vector2(x, lane_y + sin(_bob_t) * 6.0)
	queue_redraw()

func _draw() -> void:
	if not active:
		return
	# Telegraph lane warning beam extending left from boss
	if telegraph_lane >= 0 and telegraph_ratio > 0.0:
		var pulse: float = 0.25 + 0.35 * absf(sin(_bob_t * 3.0))
		draw_rect(Rect2(-520.0, -18.0, 500.0, 36.0), Color("#ef4444", pulse))
		draw_line(Vector2(-520.0, 0.0), Vector2(-20.0, 0.0), Color("#fde047", 0.8), 2.0)

	# Outer shield aura ring(s) matching remaining Equation Shield layers
	for i: int in range(hp):
		var rad: float = 36.0 + float(i) * 6.0
		var ring_col: Color = Color("#f43f5e", 0.65) if phase == 2 else Color("#38bdf8", 0.60)
		draw_arc(Vector2(0.0, -34.0), rad, 0.0, TAU, 24, ring_col, 2.0)

	# Boss body silhouette (upgraded with Hi-bit sprites in M3)
	var body_col: Color = Color("#fb7185") if phase == 2 else tint
	draw_rect(Rect2(-half_w, -68.0, half_w * 2.0, 62.0), body_col)
	draw_rect(Rect2(-half_w, -68.0, half_w * 2.0, 62.0), Color("#0f172a"), false, 2.5)
	# Glowing eyes
	draw_rect(Rect2(-18.0, -48.0, 10.0, 8.0), Color("#0f172a"))
	draw_rect(Rect2(6.0, -48.0, 10.0, 8.0), Color("#0f172a"))
	draw_rect(Rect2(-15.0, -45.0, 4.0, 4.0), Color("#fef08a"))
	draw_rect(Rect2(9.0, -45.0, 4.0, 4.0), Color("#fef08a"))
