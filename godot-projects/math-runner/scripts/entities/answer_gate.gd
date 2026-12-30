class_name AnswerGate
extends Node2D
## 2.5D Answer Gate entity for Math Runner.
## Strict No-Spoiler Pedagogy: visual rendering NEVER inspects `is_correct`
## until `resolved` is set to true AFTER player collision.

const GATE_NEUTRAL_TEX: Texture2D = preload("res://assets/sprites/props/answer_gate_neutral.png")
const GATE_OK_TEX: Texture2D = preload("res://assets/sprites/props/answer_gate_ok.png")
const GATE_WRONG_TEX: Texture2D = preload("res://assets/sprites/props/answer_gate_wrong.png")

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

func get_current_texture() -> Texture2D:
	if not resolved:
		return GATE_NEUTRAL_TEX
	return GATE_OK_TEX if revealed_correct else GATE_WRONG_TEX

func sync_visual() -> void:
	position = Vector2(x, lane_y)
	queue_redraw()

func _draw() -> void:
	# Ground contact shadow
	draw_rect(Rect2(-half_w - 2.0, -3.0, half_w * 2.0 + 4.0, 6.0), Color(0.02, 0.04, 0.09, 0.36))

	# Strictly identical neutral rune gate prior to collision (no-spoiler guarantee).
	var tex: Texture2D = get_current_texture()
	if tex != null:
		draw_texture_rect(tex, Rect2(-22.0, -56.0, 44.0, 60.0), false)
	else:
		var frame_col: Color = Color("#38bdf8") if not resolved else (Color("#4ade80") if revealed_correct else Color("#f43f5e"))
		draw_rect(Rect2(-half_w, -40.0, half_w * 2.0, 40.0), Color("#0f172a", 0.90))
		draw_rect(Rect2(-half_w, -40.0, half_w * 2.0, 40.0), frame_col, false, 2.5)

	# Bold high-contrast answer digits centered inside the warm bright plaque
	var font: Font = ThemeDB.fallback_font
	if font != null:
		var label: String = str(choice_value)
		var fsize: int = 16 if label.length() <= 3 else 13
		var sz: Vector2 = font.get_string_size(label, HORIZONTAL_ALIGNMENT_CENTER, -1, fsize)
		var text_col: Color = Color("#131C35")
		draw_string(font, Vector2(-sz.x * 0.5, -18.0), label, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, text_col)
