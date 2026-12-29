class_name MathOrb
extends Area2D
## 56x56 Math Answer Orb with Radial Countdown Arc & Deferred Pickup Emit.

signal orb_picked(orb: MathOrb, value: int, player_idx: int)

const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

var value: int = 0
var is_correct: bool = false

var _frame: Sprite2D
var _lbl: Label
var _arc: Line2D
var _age: float = 0.0
var _picked: bool = false

func _ready() -> void:
	add_to_group("math_orb")
	collision_layer = 16
	collision_mask = 2

	var col := CollisionShape2D.new()
	var sh := CircleShape2D.new()
	sh.radius = 22.0
	col.shape = sh
	add_child(col)

	_frame = Sprite2D.new()
	_frame.texture = PixelArt.get_tex("orb_frame")
	add_child(_frame)

	_arc = Line2D.new()
	_arc.width = 3.2
	_arc.default_color = Color("#4ade80")
	_arc.z_index = 2
	add_child(_arc)

	_lbl = Label.new()
	_lbl.text = str(value)
	_lbl.position = Vector2(-26, -12)
	_lbl.custom_minimum_size = Vector2(52, 24)
	_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_lbl.add_theme_font_override("font", THAI_FONT)
	_lbl.add_theme_font_size_override("font_size", 15)
	_lbl.add_theme_color_override("font_color", Color("#fef08a"))
	_lbl.add_theme_color_override("font_outline_color", Color("#0b0f1e"))
	_lbl.add_theme_constant_override("outline_size", 4)
	add_child(_lbl)

	body_entered.connect(_on_body_entered)

func set_timer_ratio(ratio: float) -> void:
	if _arc == null:
		return
	var r: float = clampf(ratio, 0.0, 1.0)
	_arc.clear_points()
	if r < 0.25:
		_arc.default_color = Color("#ef4444")
	elif r < 0.50:
		_arc.default_color = Color("#facc15")
	else:
		_arc.default_color = Color("#4ade80")
	var segs: int = max(2, int(round(28.0 * r)))
	for i: int in range(segs + 1):
		var a: float = -PI * 0.5 + (TAU * float(i) / 28.0)
		_arc.add_point(Vector2(cos(a), sin(a)) * 25.0)

func _process(delta: float) -> void:
	_age += delta
	var bob: float = sin(_age * 4.0) * 2.5
	if _frame:
		_frame.position.y = bob
	if _lbl:
		_lbl.position.y = -12.0 + bob
	if _arc:
		_arc.position.y = bob

func _on_body_entered(body: Node) -> void:
	if _picked or _age < 0.30 or not body.is_in_group("hero"):
		return
	_picked = true
	var p_idx: int = int(body.get("player_idx")) if "player_idx" in body else 0
	call_deferred("_emit_picked", p_idx)

func _emit_picked(p_idx: int) -> void:
	orb_picked.emit(self, value, p_idx)
