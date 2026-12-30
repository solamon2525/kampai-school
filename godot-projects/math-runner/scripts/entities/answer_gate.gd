class_name AnswerGate
extends Node2D
## 2.5D Answer Gate entity for Math Runner.
## Strict No-Spoiler Pedagogy: visual rendering NEVER inspects `is_correct`
## until `resolved` is set to true AFTER player collision.

const GATE_HALF_W: float = 18.0
const GATE_Z_MIN: float = 0.0
const GATE_Z_MAX: float = 180.0

var x: float = 690.0
var lane_index: int = 0
var lane_y: float = 152.0
var z_min: float = GATE_Z_MIN
var z_max: float = GATE_Z_MAX
var half_w: float = GATE_HALF_W

var choice_value: int = 0
var choice_index: int = 0
var is_correct: bool = false
var resolved: bool = false
var was_hit: bool = false
var revealed_correct: bool = false

func configure(p_x: float, p_lane_idx: int, p_lane_y: float, p_value: int, p_correct: bool, p_choice_idx: int = 0) -> void:
	x = p_x
	lane_index = p_lane_idx
	lane_y = p_lane_y
	z_min = GATE_Z_MIN
	z_max = GATE_Z_MAX
	half_w = GATE_HALF_W
	choice_value = p_value
	choice_index = p_choice_idx
	is_correct = p_correct
	resolved = false
	was_hit = false
	revealed_correct = false
	sync_visual()

func reveal_result(correct_flash: bool) -> void:
	resolved = true
	was_hit = true
	revealed_correct = correct_flash
	queue_redraw()

func sync_visual() -> void:
	position = Vector2(x, lane_y)
	queue_redraw()

func _draw() -> void:
	# Neutral identical gate styling prior to collision (no-spoiler guarantee).
	var frame_col: Color = Color("#38bdf8")
	var bg_col: Color = Color("#0f172a", 0.90)
	if resolved:
		frame_col = Color("#4ade80") if revealed_correct else Color("#f43f5e")
		bg_col = Color("#14532d", 0.92) if revealed_correct else Color("#881337", 0.92)

	var rect := Rect2(-half_w, -38.0, half_w * 2.0, 38.0)
	draw_rect(Rect2(-half_w, -3.0, half_w * 2.0, 6.0), Color(0.02, 0.04, 0.09, 0.35))
	draw_rect(rect, bg_col)
	draw_rect(rect, frame_col, false, 2.5)
	draw_rect(Rect2(-half_w + 2.0, -36.0, half_w * 2.0 - 4.0, 5.0), Color(1.0, 1.0, 1.0, 0.16))

	var font: Font = ThemeDB.fallback_font
	if font != null:
		var label: String = str(choice_value)
		var fsize: int = 16
		var sz: Vector2 = font.get_string_size(label, HORIZONTAL_ALIGNMENT_CENTER, -1, fsize)
		draw_string(font, Vector2(-sz.x * 0.5, -13.0), label, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, Color("#f8fafc"))
