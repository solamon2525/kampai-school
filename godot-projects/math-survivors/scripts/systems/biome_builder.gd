class_name BiomeBuilder
extends RefCounted
## Multi-Biome Arena Generator supporting 4 distinct biomes from data/biomes.json:
## arcane_temple (row 0), crystal_forest (row 1), lava_citadel (row 2), clockwork_glacier (row 3).

static var _torch_glow_tex: ImageTexture = null

static func _node_root(name_str: String) -> Node:
	var ml: MainLoop = Engine.get_main_loop()
	if ml is SceneTree:
		return (ml as SceneTree).root.get_node_or_null(name_str)
	return null

static func _get_torch_glow_tex() -> ImageTexture:
	if _torch_glow_tex != null:
		return _torch_glow_tex
	var sz: int = 84
	var half: float = float(sz) * 0.5
	var img := Image.create_empty(sz, sz, false, Image.FORMAT_RGBA8)
	for y: int in range(sz):
		for x: int in range(sz):
			var d: float = Vector2(float(x) - half + 0.5, float(y) - half + 0.5).length() / half
			var a: float = pow(clampf(1.0 - d, 0.0, 1.0), 2.2) * 0.34
			img.set_pixel(x, y, Color(1.0, 1.0, 1.0, a))
	_torch_glow_tex = ImageTexture.create_from_image(img)
	return _torch_glow_tex

static func build_arena(
	map_id: String,
	floor_layer: TileMapLayer,
	deco_layer: TileMapLayer,
	wall_layer: TileMapLayer,
	props_root: Node2D
) -> Dictionary:
	floor_layer.clear()
	deco_layer.clear()
	wall_layer.clear()
	for child: Node in props_root.get_children():
		child.queue_free()

	var cr: Node = _node_root("ContentRegistry")
	var gs: Node = _node_root("GameState")
	var bcfg: Dictionary = (cr.call("get_biome", map_id) as Dictionary) if cr != null else {}
	var row_y: int = clampi(int(bcfg.get("row", 0)), 0, 3)
	var pillar_key: String = str(bcfg.get("pillar", "pillar"))
	var glow_hex: String = str(bcfg.get("torch_glow", "#ffb840"))
	var torch_glow_col := Color(glow_hex)
	torch_glow_col.a = 0.16

	var n: int = 80
	var mid: int = n / 2
	var map_rng := RandomNumberGenerator.new()
	map_rng.seed = int(gs.call("hash_seed", 20261201, map_id)) if gs != null else 20261201

	var speed_pads: Array[Vector2] = []
	var ice_pads: Array[Vector2] = []

	# 1. Base terrain + 2-tile perimeter fortress walls + cast shadows
	for y: int in range(n):
		for x: int in range(n):
			if x <= 1 or y <= 1 or x >= n - 2 or y >= n - 2:
				wall_layer.set_cell(Vector2i(x, y), 0, Vector2i(4, row_y))
				continue
			var patch: int = ((x / 2) * 3 + (y / 2) * 5) % 4
			var base_col: int = 0 if (patch == 0 or patch == 2 or map_rng.randf() < 0.55) else 1
			floor_layer.set_cell(Vector2i(x, y), 0, Vector2i(base_col, row_y))
			if y == 2:
				deco_layer.set_cell(Vector2i(x, y), 0, Vector2i(5, row_y))
			elif map_rng.randf() < 0.045:
				deco_layer.set_cell(Vector2i(x, y), 0, Vector2i(10, row_y))

	# 2. Outer Ring Road (kiting boulevard)
	for y: int in range(mid - 24, mid + 25):
		for x: int in range(mid - 24, mid + 25):
			var dx: int = abs(x - mid)
			var dy: int = abs(y - mid)
			var ring_d: int = maxi(dx, dy)
			if ring_d >= 22 and ring_d <= 24:
				floor_layer.set_cell(Vector2i(x, y), 0, Vector2i(2, row_y))
				if ring_d == 22 or ring_d == 24:
					deco_layer.set_cell(Vector2i(x, y), 0, Vector2i(7, row_y))

	# 3. Grand Cross Avenues
	for i: int in range(3, n - 3):
		for w: int in range(-2, 2):
			floor_layer.set_cell(Vector2i(i, mid + w), 0, Vector2i(2, row_y))
			if w == -2 or w == 1:
				deco_layer.set_cell(Vector2i(i, mid + w), 0, Vector2i(7, row_y))
			else:
				deco_layer.erase_cell(Vector2i(i, mid + w))
			floor_layer.set_cell(Vector2i(mid + w, i), 0, Vector2i(2, row_y))
			if w == -2 or w == 1:
				deco_layer.set_cell(Vector2i(mid + w, i), 0, Vector2i(7, row_y))
			else:
				deco_layer.erase_cell(Vector2i(mid + w, i))

	# 4. Central Octagonal Sanctuary Plaza
	for y: int in range(mid - 8, mid + 8):
		for x: int in range(mid - 8, mid + 8):
			var dx: int = abs(x - mid)
			var dy: int = abs(y - mid)
			var oct: int = dx + dy
			if dx <= 7 and dy <= 7 and oct <= 11:
				deco_layer.erase_cell(Vector2i(x, y))
				if dx == 7 or dy == 7 or oct == 11:
					floor_layer.set_cell(Vector2i(x, y), 0, Vector2i(2, row_y))
					deco_layer.set_cell(Vector2i(x, y), 0, Vector2i(7, row_y))
				else:
					floor_layer.set_cell(Vector2i(x, y), 0, Vector2i(3, row_y))

	# Plaza feature tiles
	if map_id != "crystal_forest" and map_id != "clockwork_glacier":
		for g_cell: Vector2i in [
			Vector2i(mid - 1, mid - 5), Vector2i(mid, mid - 5),
			Vector2i(mid - 1, mid + 4), Vector2i(mid, mid + 4),
			Vector2i(mid - 5, mid - 1), Vector2i(mid - 5, mid),
			Vector2i(mid + 4, mid - 1), Vector2i(mid + 4, mid),
		]:
			floor_layer.set_cell(g_cell, 0, Vector2i(6, row_y))

	# 5. Four Scenic Biome Pools in outer quadrants
	var pool_centers: Array[Vector2i] = [
		Vector2i(mid - 14, mid - 14), Vector2i(mid + 13, mid - 14),
		Vector2i(mid - 14, mid + 13), Vector2i(mid + 13, mid + 13),
	]
	for pc: Vector2i in pool_centers:
		for py: int in range(pc.y - 3, pc.y + 5):
			for px: int in range(pc.x - 3, pc.x + 5):
				floor_layer.set_cell(Vector2i(px, py), 0, Vector2i(3, row_y))
				deco_layer.erase_cell(Vector2i(px, py))
		for py: int in range(pc.y - 1, pc.y + 3):
			for px: int in range(pc.x - 1, pc.x + 3):
				wall_layer.set_cell(Vector2i(px, py), 0, Vector2i(8, row_y))
				deco_layer.set_cell(Vector2i(px, py), 0, Vector2i(9, row_y))
		for px: int in range(pc.x - 1, pc.x + 3):
			deco_layer.set_cell(Vector2i(px, pc.y + 3), 0, Vector2i(5, row_y))
		_place_torch_at(floor_layer, deco_layer, props_root, Vector2i(pc.x - 3, pc.y - 3), row_y, torch_glow_col)
		_place_torch_at(floor_layer, deco_layer, props_root, Vector2i(pc.x + 4, pc.y - 3), row_y, torch_glow_col)
		_place_torch_at(floor_layer, deco_layer, props_root, Vector2i(pc.x - 3, pc.y + 4), row_y, torch_glow_col)
		_place_torch_at(floor_layer, deco_layer, props_root, Vector2i(pc.x + 4, pc.y + 4), row_y, torch_glow_col)

	# 6. Sanctuary Torches & Landmark Pillars
	for tc: Vector2i in [
		Vector2i(mid - 6, mid - 6), Vector2i(mid + 5, mid - 6),
		Vector2i(mid - 6, mid + 5), Vector2i(mid + 5, mid + 5),
		Vector2i(mid - 3, mid - 12), Vector2i(mid + 2, mid - 12),
		Vector2i(mid - 3, mid + 11), Vector2i(mid + 2, mid + 11),
		Vector2i(mid - 12, mid - 3), Vector2i(mid - 12, mid + 2),
		Vector2i(mid + 11, mid - 3), Vector2i(mid + 11, mid + 2),
	]:
		_place_torch_at(floor_layer, deco_layer, props_root, tc, row_y, torch_glow_col)

	for pil_cell: Vector2i in [
		Vector2i(mid - 3, mid - 19), Vector2i(mid + 2, mid - 19),
		Vector2i(mid - 3, mid + 18), Vector2i(mid + 2, mid + 18),
		Vector2i(mid - 19, mid - 3), Vector2i(mid - 19, mid + 2),
		Vector2i(mid + 18, mid - 3), Vector2i(mid + 18, mid + 2),
		Vector2i(mid - 26, mid - 26), Vector2i(mid + 25, mid - 26),
		Vector2i(mid - 26, mid + 25), Vector2i(mid + 25, mid + 25),
	]:
		_place_pillar_at(floor_layer, deco_layer, props_root, pil_cell, row_y, pillar_key)

	# 7. Special Biome Floor Pads
	var pad_cells: Array[Vector2i] = [
		Vector2i(mid - 1, mid - 10), Vector2i(mid, mid - 10),
		Vector2i(mid - 1, mid + 9), Vector2i(mid, mid + 9),
		Vector2i(mid - 10, mid - 1), Vector2i(mid - 10, mid),
		Vector2i(mid + 9, mid - 1), Vector2i(mid + 9, mid),
		Vector2i(mid - 23, mid - 1), Vector2i(mid + 23, mid - 1),
		Vector2i(mid - 1, mid - 23), Vector2i(mid - 1, mid + 23),
	]
	if map_id == "crystal_forest":
		for pad_cell: Vector2i in pad_cells:
			floor_layer.set_cell(pad_cell, 0, Vector2i(6, row_y))
			deco_layer.erase_cell(pad_cell)
			speed_pads.append(floor_layer.map_to_local(pad_cell))
	elif map_id == "clockwork_glacier":
		for pad_cell2: Vector2i in pad_cells:
			floor_layer.set_cell(pad_cell2, 0, Vector2i(6, row_y))
			deco_layer.erase_cell(pad_cell2)
			ice_pads.append(floor_layer.map_to_local(pad_cell2))

	_add_biome_ambient_particles(map_id, props_root)
	return {"speed_pads": speed_pads, "ice_pads": ice_pads}

static func _add_biome_ambient_particles(map_id: String, props_root: Node2D) -> void:
	var p := CPUParticles2D.new()
	p.name = "BiomeAmbientParticles"
	p.position = Vector2(960.0, 960.0)
	p.z_index = 6
	p.amount = 36
	p.lifetime = 4.2
	p.preprocess = 2.0
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = Vector2(860.0, 860.0)
	p.texture = PixelArt.get_tex("spark")
	p.scale_amount_min = 0.55
	p.scale_amount_max = 1.15
	match map_id:
		"crystal_forest":
			p.color = Color(0.37, 0.92, 0.83, 0.42)
			p.gravity = Vector2(4.0, -7.0)
			p.initial_velocity_min = 6.0
			p.initial_velocity_max = 14.0
		"lava_citadel":
			p.color = Color(0.98, 0.55, 0.16, 0.48)
			p.gravity = Vector2(6.0, -18.0)
			p.initial_velocity_min = 10.0
			p.initial_velocity_max = 24.0
		"clockwork_glacier":
			p.color = Color(0.85, 0.96, 1.0, 0.46)
			p.gravity = Vector2(-10.0, 14.0)
			p.initial_velocity_min = 8.0
			p.initial_velocity_max = 18.0
		_:
			p.color = Color(0.98, 0.84, 0.34, 0.34)
			p.gravity = Vector2(2.0, -5.0)
			p.initial_velocity_min = 4.0
			p.initial_velocity_max = 10.0
	props_root.add_child(p)

static func _place_torch_at(floor_layer: TileMapLayer, deco_layer: TileMapLayer, props_root: Node2D, cell: Vector2i, row_y: int, glow_col: Color) -> void:
	deco_layer.set_cell(cell, 0, Vector2i(11, row_y))
	var world_p: Vector2 = floor_layer.map_to_local(cell)
	var glow := Sprite2D.new()
	glow.texture = _get_torch_glow_tex()
	glow.modulate = Color(glow_col.r, glow_col.g, glow_col.b, 1.0)
	glow.position = world_p
	glow.z_index = -1
	props_root.add_child(glow)
	var torch := AnimatedSprite2D.new()
	torch.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	torch.sprite_frames = PixelArt.make_frames({"burn": ["torch_0", "torch_1", "torch_2", "torch_3"]}, 8.5)
	torch.play("burn")
	torch.position = world_p + Vector2(0, -6)
	props_root.add_child(torch)

static func _place_pillar_at(floor_layer: TileMapLayer, deco_layer: TileMapLayer, props_root: Node2D, cell: Vector2i, row_y: int, pillar_key: String) -> void:
	deco_layer.set_cell(cell, 0, Vector2i(11, row_y))
	var world_p: Vector2 = floor_layer.map_to_local(cell)
	var pil_body := StaticBody2D.new()
	pil_body.collision_layer = 1
	pil_body.collision_mask = 0
	pil_body.position = world_p
	var psp := Sprite2D.new()
	psp.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	psp.texture = PixelArt.get_tex(pillar_key)
	psp.position = Vector2(0, -9)
	pil_body.add_child(psp)
	var pcol := CollisionShape2D.new()
	var prect := RectangleShape2D.new()
	prect.size = Vector2(16, 16)
	pcol.shape = prect
	pil_body.add_child(pcol)
	props_root.add_child(pil_body)
