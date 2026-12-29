class_name WarpGate
extends Area2D
## Glowing Dungeon Room Warp Gate (connects Room 1 -> Room 2 -> Boss Room 3 with zero cutscenes!).

signal gate_entered(player_idx: int)

const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

var active: bool = false
var _ring: Polygon2D
var _core: Polygon2D
var _lbl: Label
var _age: float = 0.0
var _triggered: bool = false

func _ready() -> void:
	collision_layer = 16
	collision_mask = 2

	var col := CollisionShape2D.new()
	var sh := CircleShape2D.new()
	sh.radius = 22.0
	col.shape = sh
	add_child(col)

	_ring = _make_circle(24.0, Color(0.22, 0.74, 0.97, 0.45))
	add_child(_ring)
	_core = _make_circle(14.0, Color(0.95, 0.98, 1.0, 0.85))
	add_child(_core)

	_lbl = Label.new()
	_lbl.text = "ประตูห้องถัดไป"
	_lbl.position = Vector2(-60, -38)
	_lbl.custom_minimum_size = Vector2(120, 18)
	_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl.add_theme_font_override("font", THAI_FONT)
	_lbl.add_theme_font_size_override("font_size", 11)
	_lbl.add_theme_color_override("font_color", Color("#7dd3fc"))
	_lbl.add_theme_color_override("font_outline_color", Color("#0b0f1e"))
	_lbl.add_theme_constant_override("outline_size", 3)
	add_child(_lbl)

	visible = false
	body_entered.connect(_on_body_entered)

func _make_circle(rad: float, col: Color) -> Polygon2D:
	var p := Polygon2D.new()
	var pts := PackedVector2Array()
	for i: int in range(24):
		var a: float = float(i) * (TAU / 24.0)
		pts.append(Vector2(cos(a), sin(a)) * rad)
	p.polygon = pts
	p.color = col
	return p

func open_gate(label_txt: String = "ประตูห้องถัดไป") -> void:
	active = true
	_triggered = false
	visible = true
	if _lbl:
		_lbl.text = label_txt
	AudioSynth.play("warp_gate")

func close_gate() -> void:
	active = false
	_triggered = false
	visible = false

func _process(delta: float) -> void:
	if not active:
		return
	_age += delta
	if _ring:
		var s: float = 0.94 + 0.14 * sin(_age * 6.0)
		_ring.scale = Vector2(s, s)
	if _core:
		_core.rotation += delta * 2.5

func _on_body_entered(body: Node) -> void:
	if not active or _triggered or not body.is_in_group("hero"):
		return
	_triggered = true
	var p_idx: int = int(body.get("player_idx")) if "player_idx" in body else 0
	call_deferred("_emit_enter", p_idx)

func _emit_enter(p_idx: int) -> void:
	gate_entered.emit(p_idx)
