class_name ArenaVfx
extends Node2D
## High-Impact Additive VFX, Shockwave Shader Rings, Jagged Lightning, Slash Arcs & Clean Thai Popups.
## Never puts color emoji inside Godot world Labels (thai_bold.ttf renders clean Thai/ASCII only).

const SHOCKWAVE_SHADER: Shader = preload("res://shaders/shockwave_ring.gdshader")
const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

var _rng: RandomNumberGenerator = RandomNumberGenerator.new()

func _ready() -> void:
	_rng.randomize()

func spawn_popup(pos: Vector2, text: String, col: Color = Color.WHITE, font_size: int = 12) -> void:
	var lbl := Label.new()
	lbl.text = text
	lbl.z_index = 40
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.custom_minimum_size = Vector2(120, 18)
	lbl.position = pos + Vector2(-60.0 + _rng.randf_range(-10.0, 10.0), -18.0 + _rng.randf_range(-6.0, 4.0))
	lbl.add_theme_font_override("font", THAI_FONT)
	lbl.add_theme_font_size_override("font_size", font_size)
	lbl.add_theme_color_override("font_color", col)
	lbl.add_theme_color_override("font_outline_color", Color("#0b0f1e"))
	lbl.add_theme_constant_override("outline_size", 3)
	add_child(lbl)
	var tw: Tween = create_tween()
	tw.set_parallel(true)
	tw.tween_property(lbl, "position:y", lbl.position.y - 24.0, 0.65).set_ease(Tween.EASE_OUT)
	tw.tween_property(lbl, "modulate:a", 0.0, 0.65).set_delay(0.18)
	tw.chain().tween_callback(lbl.queue_free)

func spawn_shockwave(pos: Vector2, radius: float, col: Color, dur: float = 0.36) -> void:
	var sp := Sprite2D.new()
	sp.texture = PixelArt.get_tex("white_square")
	sp.position = pos
	sp.z_index = 18
	var sc: float = (radius * 2.0) / 32.0
	sp.scale = Vector2(sc, sc)
	var mat := ShaderMaterial.new()
	mat.shader = SHOCKWAVE_SHADER
	mat.set_shader_parameter("ring_color", col)
	mat.set_shader_parameter("progress", 0.05)
	mat.set_shader_parameter("thickness", 0.14)
	sp.material = mat
	add_child(sp)
	var tw: Tween = create_tween()
	tw.tween_method(func(v: float) -> void:
		if is_instance_valid(mat):
			mat.set_shader_parameter("progress", v)
	, 0.05, 1.0, dur)
	tw.tween_callback(sp.queue_free)

func spawn_sparks(pos: Vector2, col: Color, count: int = 8, speed: float = 95.0) -> void:
	var add_mat := CanvasItemMaterial.new()
	add_mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	for i: int in range(count):
		var sp := Sprite2D.new()
		sp.texture = PixelArt.get_tex("spark")
		sp.position = pos
		sp.z_index = 22
		sp.modulate = col
		sp.material = add_mat
		add_child(sp)
		var ang: float = _rng.randf_range(0.0, TAU)
		var dist: float = _rng.randf_range(speed * 0.25, speed * 0.55)
		var tw: Tween = create_tween()
		tw.set_parallel(true)
		tw.tween_property(sp, "position", pos + Vector2(cos(ang), sin(ang)) * dist, 0.28).set_ease(Tween.EASE_OUT)
		tw.tween_property(sp, "scale", Vector2(0.15, 0.15), 0.28)
		tw.tween_property(sp, "modulate:a", 0.0, 0.28)
		tw.chain().tween_callback(sp.queue_free)

func spawn_lightning(from_pos: Vector2, to_pos: Vector2, col: Color = Color("#facc15")) -> void:
	var pts := PackedVector2Array()
	var segs: int = 6
	var dir: Vector2 = to_pos - from_pos
	var perp: Vector2 = Vector2(-dir.y, dir.x).normalized()
	for i: int in range(segs + 1):
		var t: float = float(i) / float(segs)
		var p: Vector2 = from_pos.lerp(to_pos, t)
		if i > 0 and i < segs:
			p += perp * _rng.randf_range(-10.0, 10.0)
		pts.append(p)
	var add_mat := CanvasItemMaterial.new()
	add_mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	var outer := Line2D.new()
	outer.points = pts
	outer.width = 5.0
	outer.default_color = Color(col.r, col.g, col.b, 0.72)
	outer.material = add_mat
	outer.z_index = 24
	add_child(outer)
	var core := Line2D.new()
	core.points = pts
	core.width = 2.0
	core.default_color = Color(1.0, 1.0, 1.0, 0.95)
	core.z_index = 25
	add_child(core)
	var tw: Tween = create_tween()
	tw.set_parallel(true)
	tw.tween_property(outer, "modulate:a", 0.0, 0.20)
	tw.tween_property(core, "modulate:a", 0.0, 0.18)
	tw.chain().tween_callback(func() -> void:
		outer.queue_free()
		core.queue_free()
	)

func spawn_slash_arc(pos: Vector2, angle: float, radius: float, sweep_rad: float, col: Color) -> void:
	var add_mat := CanvasItemMaterial.new()
	add_mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	var line := Line2D.new()
	line.width = 7.0
	line.default_color = col
	line.material = add_mat
	line.z_index = 22
	var core := Line2D.new()
	core.width = 2.5
	core.default_color = Color.WHITE
	core.z_index = 23
	var steps: int = 12
	for i: int in range(steps + 1):
		var a: float = angle - sweep_rad * 0.5 + sweep_rad * (float(i) / float(steps))
		var pt: Vector2 = pos + Vector2(cos(a), sin(a)) * radius
		line.add_point(pt)
		core.add_point(pt)
	add_child(line)
	add_child(core)
	var tw: Tween = create_tween()
	tw.set_parallel(true)
	tw.tween_property(line, "modulate:a", 0.0, 0.18)
	tw.tween_property(core, "modulate:a", 0.0, 0.15)
	tw.chain().tween_callback(func() -> void:
		line.queue_free()
		core.queue_free()
	)

func spawn_sky_pillar(pos: Vector2, col: Color, width: float = 28.0) -> void:
	var add_mat := CanvasItemMaterial.new()
	add_mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	var rect := ColorRect.new()
	rect.color = Color(col.r, col.g, col.b, 0.72)
	rect.size = Vector2(width, 220.0)
	rect.position = Vector2(pos.x - width * 0.5, pos.y - 210.0)
	rect.material = add_mat
	rect.z_index = 24
	add_child(rect)
	var tw: Tween = create_tween()
	tw.set_parallel(true)
	tw.tween_property(rect, "modulate:a", 0.0, 0.35)
	tw.tween_property(rect, "scale:x", 0.2, 0.35)
	tw.chain().tween_callback(rect.queue_free)
