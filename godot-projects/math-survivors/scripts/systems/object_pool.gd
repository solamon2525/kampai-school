class_name ArenaObjectPool
extends Node
## Upgraded Reusable Node Pool for Math Survivors v6.0 WebAssembly VFX:
## - Centered & de-overlapped damage/status popups with pop animation
## - Additive glow sparks & projectile motion trail dots (BLEND_MODE_ADD)
## - Hollow multi-wave Shader Shockwave Rings (shockwave_ring.gdshader)
## - Sky Light Pillars for Super Math & World-Space Skill Pedestals

const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")
const SHOCKWAVE_SHADER: Shader = preload("res://shaders/shockwave_ring.gdshader")
const MAX_POPUPS: int = 52
const MAX_SPARKS: int = 112
const MAX_RINGS: int = 28
const MAX_TRAILS: int = 84
const MAX_PILLARS: int = 8

var _world: Node2D = null
var _add_mat: CanvasItemMaterial = null
var _popups: Array[Dictionary] = []
var _popup_cursor: int = 0
var _sparks: Array[Dictionary] = []
var _spark_cursor: int = 0
var _rings: Array[Dictionary] = []
var _ring_cursor: int = 0
var _trails: Array[Dictionary] = []
var _trail_cursor: int = 0
var _pillars: Array[Dictionary] = []
var _pillar_cursor: int = 0

func attach_world(world_root: Node2D) -> void:
	_world = world_root
	if _add_mat == null:
		_add_mat = CanvasItemMaterial.new()
		_add_mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	clear_pool_nodes()
	_preallocate()

func clear_pool_nodes() -> void:
	for arr: Array in [_popups, _sparks, _rings, _trails, _pillars]:
		for item: Dictionary in arr:
			var nd: Node = item.get("node") as Node
			if is_instance_valid(nd):
				nd.queue_free()
		arr.clear()
	_popup_cursor = 0
	_spark_cursor = 0
	_ring_cursor = 0
	_trail_cursor = 0
	_pillar_cursor = 0

func _preallocate() -> void:
	if _world == null:
		return
	for _i: int in range(MAX_POPUPS):
		var lbl := Label.new()
		lbl.visible = false
		lbl.z_index = 18
		lbl.custom_minimum_size = Vector2(124, 18)
		lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		lbl.pivot_offset = Vector2(62, 9)
		lbl.add_theme_font_override("font", THAI_FONT)
		lbl.add_theme_font_size_override("font_size", 11)
		lbl.add_theme_color_override("font_outline_color", Color("#0f172a"))
		lbl.add_theme_constant_override("outline_size", 3)
		_world.add_child(lbl)
		_popups.append({"node": lbl, "active": false, "age": 0.0, "dur": 0.55, "start_y": 0.0})

	var spark_tex: ImageTexture = PixelArt.get_tex("spark")
	for _j: int in range(MAX_SPARKS):
		var sp := Sprite2D.new()
		sp.texture = spark_tex
		sp.material = _add_mat
		sp.visible = false
		sp.z_index = 12
		_world.add_child(sp)
		_sparks.append({"node": sp, "active": false, "age": 0.0, "dur": 0.42, "vel": Vector2.ZERO, "base_sc": 1.0})

	var sq_tex: ImageTexture = PixelArt.get_tex("white_square")
	for _r: int in range(MAX_RINGS):
		var rsp := Sprite2D.new()
		rsp.texture = sq_tex
		var smat := ShaderMaterial.new()
		smat.shader = SHOCKWAVE_SHADER
		rsp.material = smat
		rsp.visible = false
		rsp.z_index = 7
		_world.add_child(rsp)
		_rings.append({"node": rsp, "mat": smat, "active": false, "age": 0.0, "dur": 0.40})

	var glow_tex: ImageTexture = PixelArt.get_tex("glow_dot")
	for _t: int in range(MAX_TRAILS):
		var tsp := Sprite2D.new()
		tsp.texture = glow_tex
		tsp.material = _add_mat
		tsp.visible = false
		tsp.z_index = 8
		_world.add_child(tsp)
		_trails.append({"node": tsp, "active": false, "age": 0.0, "dur": 0.22, "start_sc": 0.7})

	for _p: int in range(MAX_PILLARS):
		var psp := Sprite2D.new()
		psp.texture = glow_tex
		psp.material = _add_mat
		psp.visible = false
		psp.z_index = 14
		_world.add_child(psp)
		_pillars.append({"node": psp, "active": false, "age": 0.0, "dur": 0.44, "base_w": 1.4})

func reset_all() -> void:
	for arr: Array in [_popups, _sparks, _rings, _trails, _pillars]:
		for item: Dictionary in arr:
			item["active"] = false
			var nd: CanvasItem = item.get("node") as CanvasItem
			if is_instance_valid(nd):
				nd.visible = false

func spawn_damage_popup(at: Vector2, text: String, col: Color, dur: float = 0.56) -> void:
	if not GameState.show_damage_numbers:
		return
	spawn_popup(at, text, col, dur)

func spawn_popup(at: Vector2, text: String, col: Color, dur: float = 0.56) -> void:
	if _popups.is_empty():
		return
	var entry: Dictionary = _popups[_popup_cursor]
	_popup_cursor = (_popup_cursor + 1) % _popups.size()
	var lbl: Label = entry["node"] as Label
	if not is_instance_valid(lbl):
		return
	var jitter_x: float = randf_range(-9.0, 9.0)
	var jitter_y: float = randf_range(-4.0, 4.0)
	lbl.text = text
	lbl.position = at + Vector2(-62.0 + jitter_x, -16.0 + jitter_y)
	lbl.scale = Vector2(1.22, 1.22)
	lbl.add_theme_color_override("font_color", col)
	lbl.modulate = Color.WHITE
	lbl.visible = true
	entry["active"] = true
	entry["age"] = 0.0
	entry["dur"] = maxf(0.18, dur)
	entry["start_y"] = lbl.position.y

func spawn_burst(at: Vector2, col: Color, amt: int) -> void:
	if _sparks.is_empty():
		return
	var n: int = clampi(amt, 1, 22)
	for i: int in range(n):
		var entry: Dictionary = _sparks[_spark_cursor]
		_spark_cursor = (_spark_cursor + 1) % _sparks.size()
		var sp: Sprite2D = entry["node"] as Sprite2D
		if not is_instance_valid(sp):
			continue
		var ang: float = (float(i) / float(n)) * TAU + randf_range(-0.28, 0.28)
		var spd: float = randf_range(48.0, 145.0)
		var bsc: float = randf_range(0.85, 1.55)
		sp.position = at
		sp.modulate = col
		sp.scale = Vector2(bsc, bsc)
		sp.visible = true
		entry["active"] = true
		entry["age"] = 0.0
		entry["dur"] = randf_range(0.26, 0.46)
		entry["vel"] = Vector2(cos(ang), sin(ang)) * spd
		entry["base_sc"] = bsc

func spawn_ring(at: Vector2, max_rad: float, col: Color, dur: float = 0.42, double_wave: bool = true) -> void:
	if _rings.is_empty():
		return
	var entry: Dictionary = _rings[_ring_cursor]
	_ring_cursor = (_ring_cursor + 1) % _rings.size()
	var rsp: Sprite2D = entry["node"] as Sprite2D
	var smat: ShaderMaterial = entry["mat"] as ShaderMaterial
	if not is_instance_valid(rsp) or smat == null:
		return
	var diameter: float = maxf(24.0, max_rad * 2.0)
	var sc: float = diameter / 4.0
	rsp.position = at
	rsp.scale = Vector2(sc, sc)
	smat.set_shader_parameter("ring_color", Color(col.r, col.g, col.b, 0.92))
	smat.set_shader_parameter("progress", 0.02)
	smat.set_shader_parameter("thickness", 0.16)
	smat.set_shader_parameter("double_wave", 1.0 if double_wave else 0.0)
	rsp.visible = true
	entry["active"] = true
	entry["age"] = 0.0
	entry["dur"] = maxf(0.14, dur)

func spawn_trail(at: Vector2, col: Color, size: float = 0.65, dur: float = 0.22) -> void:
	if _trails.is_empty():
		return
	var entry: Dictionary = _trails[_trail_cursor]
	_trail_cursor = (_trail_cursor + 1) % _trails.size()
	var tsp: Sprite2D = entry["node"] as Sprite2D
	if not is_instance_valid(tsp):
		return
	tsp.position = at
	tsp.modulate = Color(col.r, col.g, col.b, 0.78)
	tsp.scale = Vector2(size, size)
	tsp.visible = true
	entry["active"] = true
	entry["age"] = 0.0
	entry["dur"] = maxf(0.08, dur)
	entry["start_sc"] = size

func spawn_pillar(at: Vector2, col: Color, width_sc: float = 1.6, dur: float = 0.42) -> void:
	if _pillars.is_empty():
		return
	var entry: Dictionary = _pillars[_pillar_cursor]
	_pillar_cursor = (_pillar_cursor + 1) % _pillars.size()
	var psp: Sprite2D = entry["node"] as Sprite2D
	if not is_instance_valid(psp):
		return
	var alpha_cap: float = 0.45 if KampaiJuice.reduce_flash else 0.85
	psp.position = at + Vector2(0.0, -72.0)
	psp.modulate = Color(col.r, col.g, col.b, alpha_cap)
	psp.scale = Vector2(width_sc, 8.5)
	psp.visible = true
	entry["active"] = true
	entry["age"] = 0.0
	entry["dur"] = maxf(0.18, dur)
	entry["base_w"] = width_sc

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
		lbl.position.y = float(p["start_y"]) - 22.0 * (1.0 - pow(1.0 - t, 2.0))
		var sc_p: float = lerpf(1.22, 1.0, clampf(t * 4.0, 0.0, 1.0))
		lbl.scale = Vector2(sc_p, sc_p)
		lbl.modulate.a = 1.0 if t < 0.45 else clampf(1.0 - (t - 0.45) / 0.55, 0.0, 1.0)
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
		s["vel"] = vel * maxf(0.0, 1.0 - delta * 4.8)
		var sc_s: float = float(s["base_sc"]) * (1.0 - ts * 0.65)
		sp.scale = Vector2(sc_s, sc_s)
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
		var rsp: Sprite2D = r["node"] as Sprite2D
		var smat: ShaderMaterial = r["mat"] as ShaderMaterial
		if not is_instance_valid(rsp) or smat == null:
			r["active"] = false
			continue
		var eased: float = 1.0 - pow(1.0 - tr, 2.1)
		smat.set_shader_parameter("progress", eased)
		if tr >= 1.0:
			rsp.visible = false
			r["active"] = false

	for tr_d: Dictionary in _trails:
		if not bool(tr_d["active"]):
			continue
		tr_d["age"] = float(tr_d["age"]) + delta
		var dur_t: float = float(tr_d["dur"])
		var tt: float = clampf(float(tr_d["age"]) / dur_t, 0.0, 1.0)
		var tsp: Sprite2D = tr_d["node"] as Sprite2D
		if not is_instance_valid(tsp):
			tr_d["active"] = false
			continue
		var sc_t: float = float(tr_d["start_sc"]) * (1.0 - tt * 0.72)
		tsp.scale = Vector2(sc_t, sc_t)
		tsp.modulate.a = (1.0 - tt) * 0.72
		if tt >= 1.0:
			tsp.visible = false
			tr_d["active"] = false

	for pil: Dictionary in _pillars:
		if not bool(pil["active"]):
			continue
		pil["age"] = float(pil["age"]) + delta
		var dur_p: float = float(pil["dur"])
		var tp: float = clampf(float(pil["age"]) / dur_p, 0.0, 1.0)
		var psp: Sprite2D = pil["node"] as Sprite2D
		if not is_instance_valid(psp):
			pil["active"] = false
			continue
		var w_now: float = float(pil["base_w"]) * (1.0 - tp * 0.75)
		psp.scale = Vector2(maxf(0.1, w_now), 8.5 * (1.0 - tp * 0.25))
		psp.modulate.a = (1.0 - tp) * (0.45 if KampaiJuice.reduce_flash else 0.85)
		if tp >= 1.0:
			psp.visible = false
			pil["active"] = false

func get_active_counts() -> Dictionary:
	var pc: int = 0
	var sc: int = 0
	var rc: int = 0
	var tc: int = 0
	for p: Dictionary in _popups:
		if bool(p["active"]): pc += 1
	for s: Dictionary in _sparks:
		if bool(s["active"]): sc += 1
	for r: Dictionary in _rings:
		if bool(r["active"]): rc += 1
	for t: Dictionary in _trails:
		if bool(t["active"]): tc += 1
	return {"popups": pc, "sparks": sc, "rings": rc, "trails": tc}
