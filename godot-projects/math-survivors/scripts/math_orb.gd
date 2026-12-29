class_name MathOrb
extends Area2D
## Collectible Math Answer Orb with radial countdown arc, urgent blink warning,
## and decoupled visual bobbing (so the collision body stays rock-solid).

signal picked(orb: MathOrb, picker_idx: int)

const AURA_SHADER: Shader = preload("res://shaders/arcane_aura.gdshader")
const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

var value: int = 0
var is_correct: bool = false
var consumed: bool = false
var time_ratio: float = 1.0

var _t: float = 0.0
var _visual: Node2D
var _ring: Sprite2D
var _arc_line: Line2D

func setup(p_value: int, p_correct: bool, phase_offset: float) -> void:
	value = p_value
	is_correct = p_correct
	_t = phase_offset

func _ready() -> void:
	collision_layer = 8
	collision_mask = 2

	var col := CollisionShape2D.new()
	var circ := CircleShape2D.new()
	circ.radius = 22.0
	col.shape = circ
	add_child(col)

	_visual = Node2D.new()
	add_child(_visual)

	_ring = Sprite2D.new()
	_ring.texture = PixelArt.get_tex("orb_frame")
	var mat := ShaderMaterial.new()
	mat.shader = AURA_SHADER
	_ring.material = mat
	_visual.add_child(_ring)

	_arc_line = Line2D.new()
	_arc_line.width = 3.2
	_arc_line.default_color = Color("#4ade80")
	_arc_line.z_index = 2
	_visual.add_child(_arc_line)
	_redraw_timer_arc()

	var lbl := Label.new()
	lbl.text = str(value)
	lbl.position = Vector2(-28, -13)
	lbl.custom_minimum_size = Vector2(56, 26)
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lbl.add_theme_font_override("font", THAI_FONT)
	lbl.add_theme_font_size_override("font_size", 15)
	lbl.add_theme_color_override("font_color", Color("#fef08a"))
	lbl.add_theme_color_override("font_outline_color", Color("#0f172a"))
	lbl.add_theme_constant_override("outline_size", 4)
	lbl.z_index = 3
	_visual.add_child(lbl)

	body_entered.connect(_on_body_entered)

func set_time_ratio(ratio: float) -> void:
	time_ratio = clampf(ratio, 0.0, 1.0)
	_redraw_timer_arc()

func _redraw_timer_arc() -> void:
	if not is_instance_valid(_arc_line):
		return
	_arc_line.clear_points()
	var segs: int = maxi(2, int(ceil(28.0 * time_ratio)))
	if time_ratio <= 0.01:
		return
	var rad: float = 24.5
	var start_a: float = -PI * 0.5
	var span: float = TAU * time_ratio
	for i: int in range(segs + 1):
		var a: float = start_a + (span * float(i) / float(segs))
		_arc_line.add_point(Vector2(cos(a), sin(a)) * rad)
	if time_ratio > 0.50:
		_arc_line.default_color = Color("#4ade80")
	elif time_ratio > 0.25:
		_arc_line.default_color = Color("#facc15")
	else:
		_arc_line.default_color = Color("#f43f5e")

func _process(delta: float) -> void:
	if consumed:
		return
	_t += delta * 3.4
	if is_instance_valid(_visual):
		_visual.position.y = sin(_t) * 3.0
		if time_ratio <= 0.25 and not KampaiJuice.reduce_flash:
			_visual.modulate.a = 0.55 if int(_t * 4.5) % 2 == 0 else 1.0
		else:
			_visual.modulate.a = 1.0

func _on_body_entered(body: Node2D) -> void:
	if consumed or not (body is MathHero):
		return
	var h: MathHero = body as MathHero
	if not h.is_alive_active():
		return
	consumed = true
	set_deferred("monitoring", false)
	call_deferred("_finish_pick", h.player_idx)

func _finish_pick(p_idx: int) -> void:
	picked.emit(self, p_idx)
