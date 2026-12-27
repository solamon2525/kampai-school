class_name ArenaObjectPool
extends Node
## Reusable Node Pool for high-frequency WebAssembly VFX (damage popups, spark
## particles, and expanding shockwave rings) to eliminate GC hitching during
## 96-enemy waves and Endless runs.

const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")
const MAX_POPUPS: int = 48
const MAX_SPARKS: int = 96
const MAX_RINGS: int = 24

var _world: Node2D = null
var _popups: Array[Dictionary] = []
var _popup_cursor: int = 0
var _sparks: Array[Dictionary] = []
var _spark_cursor: int = 0
var _rings: Array[Dictionary] = []
var _ring_cursor: int = 0

func attach_world(world_root: Node2D) -> void:
	_world = world_root
	clear_pool_nodes()
	_preallocate()

func clear_pool_nodes() -> void:
	for p: Dictionary in _popups:
		var lbl: Label = p.get("node") as Label
		if is_instance_valid(lbl):
			lbl.queue_free()
	_popups.clear()
	for s: Dictionary in _sparks:
		var sp: Sprite2D = s.get("node") as Sprite2D
		if is_instance_valid(sp):
			sp.queue_free()
	_sparks.clear()
	for r: Dictionary in _rings:
		var poly: Polygon2D = r.get("node") as Polygon2D
		if is_instance_valid(poly):
			poly.queue_free()
	_rings.clear()
	_popup_cursor = 0
	_spark_cursor = 0
	_ring_cursor = 0

func _preallocate() -> void:
	if _world == null:
		return
	for _i: int in range(MAX_POPUPS):
		var lbl := Label.new()
		lbl.visible = false
		lbl.z_index = 14
		lbl.add_theme_font_override("font", THAI_FONT)
		lbl.add_theme_font_size_override("font_size", 11)
		lbl.add_theme_color_override("font_outline_color", Color("#0f172a"))
		lbl.add_theme_constant_override("outline_size", 3)
		_world.add_child(lbl)
		_popups.append({"node": lbl, "active": false, "age": 0.0, "dur": 0.5, "start_y": 0.0})

	var spark_tex: ImageTexture = PixelArt.get_tex("spark")
	for _j: int in range(MAX_SPARKS):
		var sp := Sprite2D.new()
		sp.texture = spark_tex
		sp.visible = false
		sp.z_index = 10
		_world.add_child(sp)
		_sparks.append({"node": sp, "active": false, "age": 0.0, "dur": 0.42, "vel": Vector2.ZERO})

	var pts := PackedVector2Array()
	for k: int in range(24):
		var a: float = float(k) * (TAU / 24.0)
		pts.append(Vector2(cos(a), sin(a)) * 12.0)
	for _r: int in range(MAX_RINGS):
		var poly := Polygon2D.new()
		poly.polygon = pts
		poly.visible = false
		poly.z_index = 7
		_world.add_child(poly)
		_rings.append({"node": poly, "active": false, "age": 0.0, "dur": 0.36, "target_sc": 4.0})

func reset_all() -> void:
	for p: Dictionary in _popups:
		p["active"] = false
		var lbl: Label = p["node"] as Label
		if is_instance_valid(lbl):
			lbl.visible = false
	for s: Dictionary in _sparks:
		s["active"] = false
		var sp: Sprite2D = s["node"] as Sprite2D
		if is_instance_valid(sp):
			sp.visible = false
	for r: Dictionary in _rings:
		r["active"] = false
		var poly: Polygon2D = r["node"] as Polygon2D
		if is_instance_valid(poly):
			poly.visible = false

func spawn_popup(at: Vector2, text: String, col: Color, dur: float = 0.52) -> void:
	if _popups.is_empty():
		return
	var entry: Dictionary = _popups[_popup_cursor]
	_popup_cursor = (_popup_cursor + 1) % _popups.size()
	var lbl: Label = entry["node"] as Label
	if not is_instance_valid(lbl):
		return
	lbl.text = text
	lbl.position = at + Vector2(-18.0, -10.0)
	lbl.add_theme_color_override("font_color", col)
	lbl.modulate = Color.WHITE
	lbl.visible = true
	entry["active"] = true
	entry["age"] = 0.0
	entry["dur"] = maxf(0.15, dur)
	entry["start_y"] = lbl.position.y

func spawn_burst(at: Vector2, col: Color, amt: int) -> void:
	if _sparks.is_empty():
		return
	var n: int = clampi(amt, 1, 20)
	for i: int in range(n):
		var entry: Dictionary = _sparks[_spark_cursor]
		_spark_cursor = (_spark_cursor + 1) % _sparks.size()
		var sp: Sprite2D = entry["node"] as Sprite2D
		if not is_instance_valid(sp):
			continue
		var ang: float = (float(i) / float(n)) * TAU + randf_range(-0.25, 0.25)
		var spd: float = randf_range(44.0, 125.0)
		sp.position = at
		sp.modulate = col
		sp.scale = Vector2.ONE
		sp.visible = true
		entry["active"] = true
		entry["age"] = 0.0
		entry["dur"] = randf_range(0.28, 0.45)
		entry["vel"] = Vector2(cos(ang), sin(ang)) * spd

func spawn_ring(at: Vector2, max_rad: float, col: Color, dur: float = 0.36) -> void:
	if _rings.is_empty():
		return
	var entry: Dictionary = _rings[_ring_cursor]
	_ring_cursor = (_ring_cursor + 1) % _rings.size()
	var poly: Polygon2D = entry["node"] as Polygon2D
	if not is_instance_valid(poly):
		return
	poly.position = at
	poly.scale = Vector2.ONE
	poly.color = Color(col.r, col.g, col.b, 0.38)
	poly.modulate = Color.WHITE
	poly.visible = true
	entry["active"] = true
	entry["age"] = 0.0
	entry["dur"] = maxf(0.12, dur)
	entry["target_sc"] = maxf(1.2, max_rad / 12.0)

func step(delta: float) -> void:
	for p: Dictionary in _popups:
		if not bool(p["active"]):
			continue
		p["age"] = float(p["age"]) + delta
		var dur: float = float(p["dur"])
		var t: float = clampf(float(p["age"]) / dur, 0.0, 1.0)
		var lbl: Label = p["node"] as Label
		if not is_instance_valid(lbl):
			p["active"] = false
			continue
		lbl.position.y = float(p["start_y"]) - 20.0 * t
		lbl.modulate.a = 1.0 if t < 0.4 else clampf(1.0 - (t - 0.4) / 0.6, 0.0, 1.0)
		if t >= 1.0:
			lbl.visible = false
			p["active"] = false

	for s: Dictionary in _sparks:
		if not bool(s["active"]):
			continue
		s["age"] = float(s["age"]) + delta
		var dur_s: float = float(s["dur"])
		var ts: float = clampf(float(s["age"]) / dur_s, 0.0, 1.0)
		var sp: Sprite2D = s["node"] as Sprite2D
		if not is_instance_valid(sp):
			s["active"] = false
			continue
		var vel: Vector2 = s["vel"] as Vector2
		sp.position += vel * delta
		s["vel"] = vel * maxf(0.0, 1.0 - delta * 4.5)
		sp.modulate.a = 1.0 - ts
		if ts >= 1.0:
			sp.visible = false
			s["active"] = false

	for r: Dictionary in _rings:
		if not bool(r["active"]):
			continue
		r["age"] = float(r["age"]) + delta
		var dur_r: float = float(r["dur"])
		var tr: float = clampf(float(r["age"]) / dur_r, 0.0, 1.0)
		var poly: Polygon2D = r["node"] as Polygon2D
		if not is_instance_valid(poly):
			r["active"] = false
			continue
		var eased: float = 1.0 - pow(1.0 - tr, 2.0)
		var sc: float = lerpf(1.0, float(r["target_sc"]), eased)
		poly.scale = Vector2(sc, sc)
		poly.modulate.a = 1.0 - tr
		if tr >= 1.0:
			poly.visible = false
			r["active"] = false

func get_active_counts() -> Dictionary:
	var pc: int = 0
	var sc: int = 0
	var rc: int = 0
	for p: Dictionary in _popups:
		if bool(p["active"]): pc += 1
	for s: Dictionary in _sparks:
		if bool(s["active"]): sc += 1
	for r: Dictionary in _rings:
		if bool(r["active"]): rc += 1
	return {"popups": pc, "sparks": sc, "rings": rc}
