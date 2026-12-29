# tools/make_tileset.gd
# Generates a rich 12x4 multi-biome pixel-art TileSet
# (arcane_temple, crystal_forest, lava_citadel, clockwork_glacier)
# Columns per biome row:
#  0: Primary seamless ground (brick/grass/basalt/glacier)
#  1: Secondary ground variation (soft value shift)
#  2: Grand avenue stone walkway
#  3: Sanctuary plaza ornate floor
#  4: Solid perimeter wall (physics collider)
#  5: Soft wall drop shadow (DecoLayer, transparent)
#  6: Biome feature floor (grate / Crystal Speed Pad [speed_boost=true] / ember grate / Frost Gear Pad [ice_slide=true])
#  7: Avenue border trim (DecoLayer, subtle edge)
#  8: Scenic water / crystal pond / molten lava / frozen mirror pool (physics collider)
#  9: Pool stone rim / bank (DecoLayer frame)
# 10: Subtle floor wear / soft fern / frost crystal patch (low-contrast DecoLayer)
# 11: Stone pedestal plinth for torches & pillars (DecoLayer)
# Run: godot --headless --path . --script res://tools/make_tileset.gd
extends SceneTree

const TILE_PX: int = 24
const COLS: int = 12
const ROWS: int = 4

func _initialize() -> void:
	var img := Image.create_empty(TILE_PX * COLS, TILE_PX * ROWS, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))

	# ── Row 0: Arcane Temple (Royal Indigo Flagstones, Gold Trim, Sapphire Pools) ──
	_paint_flagstone(img, 0, 0, Color("#151e3d"), Color("#1d2952"), Color("#0d1329"), false)
	_paint_flagstone(img, 1, 0, Color("#131b37"), Color("#1a254a"), Color("#0b1024"), true)
	_paint_avenue(img, 2, 0, Color("#1f2c56"), Color("#293a6e"), Color("#111936"))
	_paint_plaza(img, 3, 0, Color("#242052"), Color("#342d73"), Color("#4f468c"))
	_paint_wall(img, 4, 0, Color("#271d45"), Color("#4c3a7d"), Color("#140f26"), Color("#6366f1"))
	_paint_shadow(img, 5, 0)
	_paint_grate(img, 6, 0, Color("#151e3d"), Color("#0c1226"), Color("#263566"))
	_paint_trim(img, 7, 0, Color("#3b4a82"), Color("#151e3d"))
	_paint_pool(img, 8, 0, Color("#0c3b66"), Color("#155e99"), Color("#228be6"))
	_paint_pool_rim(img, 9, 0, Color("#293a6e"), Color("#0d1329"))
	_paint_soft_moss(img, 10, 0, Color("#1e2d57"), Color("#26396b"))
	_paint_plinth(img, 11, 0, Color("#283666"), Color("#3e518f"), Color("#101730"))

	# ── Row 1: Crystal Forest (Emerald Meadow, Pale Jade Paths, Crystal Speed Pads) ──
	_paint_meadow(img, 0, 1, Color("#10332b"), Color("#154238"), Color("#0b2620"), false)
	_paint_meadow(img, 1, 1, Color("#0e2e27"), Color("#133b32"), Color("#09211c"), true)
	_paint_avenue(img, 2, 1, Color("#1c4a40"), Color("#265e52"), Color("#0f2e28"))
	_paint_plaza(img, 3, 1, Color("#194d48"), Color("#24665f"), Color("#2f8077"))
	_paint_wall(img, 4, 1, Color("#123d38"), Color("#266b62"), Color("#081f1c"), Color("#2dd4bf"))
	_paint_shadow(img, 5, 1)
	_paint_speed_pad(img, 6, 1)
	_paint_trim(img, 7, 1, Color("#2b7063"), Color("#10332b"))
	_paint_pool(img, 8, 1, Color("#0e5461"), Color("#157787"), Color("#22a8bd"))
	_paint_pool_rim(img, 9, 1, Color("#24594e"), Color("#0b2620"))
	_paint_soft_moss(img, 10, 1, Color("#174d3e"), Color("#1f6350"))
	_paint_plinth(img, 11, 1, Color("#1f574c"), Color("#30786a"), Color("#0b2620"))

	# ── Row 2: Lava Citadel (Obsidian Basalt, Forged Bronze Roads, Molten Pools) ──
	_paint_flagstone(img, 0, 2, Color("#26141b"), Color("#331b24"), Color("#170b10"), false)
	_paint_flagstone(img, 1, 2, Color("#211118"), Color("#2d1820"), Color("#14090e"), true)
	_paint_avenue(img, 2, 2, Color("#361d26"), Color("#472732"), Color("#1c0e14"))
	_paint_plaza(img, 3, 2, Color("#3d1c24"), Color("#522631"), Color("#6e353f"))
	_paint_wall(img, 4, 2, Color("#38151d"), Color("#632630"), Color("#1c090e"), Color("#ea580c"))
	_paint_shadow(img, 5, 2)
	_paint_grate(img, 6, 2, Color("#26141b"), Color("#471717"), Color("#42232c"))
	_paint_trim(img, 7, 2, Color("#6e3535"), Color("#26141b"))
	_paint_pool(img, 8, 2, Color("#7c2d12"), Color("#c2410c"), Color("#ea580c"))
	_paint_pool_rim(img, 9, 2, Color("#4a252d"), Color("#170b10"))
	_paint_soft_moss(img, 10, 2, Color("#331b22"), Color("#45232c"))
	_paint_plinth(img, 11, 2, Color("#45222b"), Color("#66343f"), Color("#170b10"))

	# ── Row 3: Clockwork Glacier (Sapphire Ice Flagstones, Frost Gear Plaza, Mirror Ice Pools) ──
	_paint_flagstone(img, 0, 3, Color("#12263f"), Color("#1b385c"), Color("#0a1626"), false)
	_paint_flagstone(img, 1, 3, Color("#102238"), Color("#183252"), Color("#081321"), true)
	_paint_avenue(img, 2, 3, Color("#1d3b5e"), Color("#295280"), Color("#0d1e33"))
	_paint_plaza(img, 3, 3, Color("#1a3e63"), Color("#265687"), Color("#56a3d9"))
	_paint_wall(img, 4, 3, Color("#183454"), Color("#386ea1"), Color("#0b192b"), Color("#7dd3fc"))
	_paint_shadow(img, 5, 3)
	_paint_frost_gear_pad(img, 6, 3)
	_paint_trim(img, 7, 3, Color("#38bdf8"), Color("#12263f"))
	_paint_pool(img, 8, 3, Color("#0c4a6e"), Color("#0284c7"), Color("#bae6fd"))
	_paint_pool_rim(img, 9, 3, Color("#3b6e9c"), Color("#0b192b"))
	_paint_soft_moss(img, 10, 3, Color("#1d456b"), Color("#2b5e8f"))
	_paint_plinth(img, 11, 3, Color("#244c75"), Color("#3e74a8"), Color("#0b192b"))

	var atlas_path := "res://tiles/arena_atlas.png"
	var atlas_tex: Texture2D = null
	if FileAccess.file_exists(atlas_path):
		atlas_tex = ResourceLoader.load(atlas_path) as Texture2D
	if atlas_tex == null:
		var err_img := img.save_png(atlas_path)
		if err_img != OK:
			push_error("Failed saving arena_atlas.png: " + error_string(err_img))
			quit(1)
			return
		atlas_tex = ResourceLoader.load(atlas_path) as Texture2D
		if atlas_tex == null:
			atlas_tex = ImageTexture.create_from_image(img)
	var ts := TileSet.new()
	ts.tile_size = Vector2i(TILE_PX, TILE_PX)
	ts.add_physics_layer()
	ts.set_physics_layer_collision_layer(0, 1)

	# Typed custom data layers (godot-tilemap pattern)
	ts.add_custom_data_layer()
	ts.set_custom_data_layer_name(0, "tile_kind")
	ts.set_custom_data_layer_type(0, TYPE_STRING)
	ts.add_custom_data_layer()
	ts.set_custom_data_layer_name(1, "speed_boost")
	ts.set_custom_data_layer_type(1, TYPE_BOOL)
	ts.add_custom_data_layer()
	ts.set_custom_data_layer_name(2, "ice_slide")
	ts.set_custom_data_layer_type(2, TYPE_BOOL)

	var source := TileSetAtlasSource.new()
	source.texture = atlas_tex
	source.texture_region_size = Vector2i(TILE_PX, TILE_PX)
	ts.add_source(source, 0)

	var full_box := PackedVector2Array([
		Vector2(-12, -12), Vector2(12, -12), Vector2(12, 12), Vector2(-12, 12)
	])

	for ry: int in range(ROWS):
		for tx: int in range(COLS):
			source.create_tile(Vector2i(tx, ry))
			var td := source.get_tile_data(Vector2i(tx, ry), 0)
			if tx == 4:
				td.set_custom_data("tile_kind", "wall")
				td.add_collision_polygon(0)
				td.set_collision_polygon_points(0, 0, full_box)
			elif tx == 8:
				td.set_custom_data("tile_kind", "pool")
				td.add_collision_polygon(0)
				td.set_collision_polygon_points(0, 0, full_box)
			elif tx == 6 and ry == 1:
				td.set_custom_data("tile_kind", "speed_pad")
				td.set_custom_data("speed_boost", true)
			elif tx == 6 and ry == 3:
				td.set_custom_data("tile_kind", "ice_pad")
				td.set_custom_data("ice_slide", true)
			elif tx == 2:
				td.set_custom_data("tile_kind", "avenue")
			elif tx == 3:
				td.set_custom_data("tile_kind", "plaza")
			else:
				td.set_custom_data("tile_kind", "floor")

	var err_res := ResourceSaver.save(ts, "res://tiles/arena_tileset.tres")
	print("Saved rich 12x4 multi-biome arena_tileset.tres: ", error_string(err_res))
	quit(0 if err_res == OK else 1)

# Seamless running-bond temple/citadel flagstones (zero grid-box feel, zero item-like dots)
func _paint_flagstone(img: Image, cx: int, cy: int, base: Color, hi: Color, mortar: Color, alt: bool) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(TILE_PX):
		for x: int in range(TILE_PX):
			var col: Color = base
			var row_band: int = y / 12
			var lx: int = (x + (12 if (row_band == 1) != alt else 0)) % 24
			var ly: int = y % 12
			if ly == 0 or lx == 0:
				col = mortar
			elif ly == 1 or lx == 1:
				col = hi
			elif ly == 11:
				col = base.darkened(0.14)
			elif ((x * 5 + y * 3) % 19 == 0) and ly > 2 and ly < 10:
				col = base.darkened(0.06)
			img.set_pixel(ox + x, oy + y, col)

# Soft organic emerald forest meadow (no hard square borders!)
func _paint_meadow(img: Image, cx: int, cy: int, base: Color, tuft: Color, shade: Color, alt: bool) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(TILE_PX):
		for x: int in range(TILE_PX):
			var col: Color = base
			var wave: int = (x * 3 + y * 5 + (7 if alt else 0)) % 17
			if wave == 0 or wave == 1:
				col = shade
			elif wave == 9:
				col = tuft
			img.set_pixel(ox + x, oy + y, col)
	# Soft grass blade strokes (gentle organic blades, not dots)
	var blades: Array = [Vector2i(4, 7), Vector2i(15, 5), Vector2i(9, 17), Vector2i(19, 14)] if not alt else [Vector2i(6, 11), Vector2i(16, 18), Vector2i(12, 4)]
	for b_v: Variant in blades:
		var b: Vector2i = b_v
		img.set_pixel(ox + b.x, oy + b.y, tuft)
		img.set_pixel(ox + b.x, oy + mini(23, b.y + 1), shade)
		img.set_pixel(ox + mini(23, b.x + 1), oy + b.y, tuft)

# Grand avenue dressed stone walkway
func _paint_avenue(img: Image, cx: int, cy: int, base: Color, hi: Color, edge: Color) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(TILE_PX):
		for x: int in range(TILE_PX):
			var col: Color = base
			if y == 0 or x == 0:
				col = edge
			elif y == 1 or x == 1:
				col = hi
			elif y == 12 and x > 2 and x < 21:
				col = edge.lightened(0.08)
			elif x == 12 and y > 2 and y < 21:
				col = edge.lightened(0.08)
			elif y == 23 or x == 23:
				col = base.darkened(0.18)
			img.set_pixel(ox + x, oy + y, col)

# Central sanctuary ornate diamond-inlay tile (low-contrast architectural elegance)
func _paint_plaza(img: Image, cx: int, cy: int, base: Color, mid: Color, trim: Color) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(TILE_PX):
		for x: int in range(TILE_PX):
			var col: Color = base
			var d: int = abs(x - 11) + abs(y - 11)
			if x == 0 or y == 0:
				col = base.darkened(0.28)
			elif d == 9 or d == 10:
				col = trim
			elif d < 9:
				col = mid
			img.set_pixel(ox + x, oy + y, col)

# 3D top-down fortress masonry wall
func _paint_wall(img: Image, cx: int, cy: int, body: Color, cap: Color, dark: Color, trim: Color) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(TILE_PX):
		for x: int in range(TILE_PX):
			var col: Color = body
			if y < 2:
				col = cap.lightened(0.12)
			elif y < 6:
				col = cap
			elif y == 6:
				col = trim.darkened(0.32)
			elif y >= 21:
				col = dark
			else:
				var brick_row: int = (y - 7) / 5
				var bx: int = (x + (6 if brick_row % 2 == 1 else 0)) % 12
				if (y - 7) % 5 == 0 or bx == 0:
					col = dark
				elif (y - 7) % 5 == 1:
					col = body.lightened(0.1)
			img.set_pixel(ox + x, oy + y, col)

# Soft translucent south-cast shadow on DecoLayer
func _paint_shadow(img: Image, cx: int, cy: int) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(10):
		var a: float = lerpf(0.42, 0.0, float(y) / 10.0)
		for x: int in range(TILE_PX):
			img.set_pixel(ox + x, oy + y, Color(0.02, 0.03, 0.07, a))

# Subtle recessed architectural floor grate (no bright dots)
func _paint_grate(img: Image, cx: int, cy: int, base: Color, pit: Color, bar: Color) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(TILE_PX):
		for x: int in range(TILE_PX):
			var col: Color = base
			if x >= 4 and x <= 19 and y >= 4 and y <= 19:
				if x == 4 or x == 19 or y == 4 or y == 19:
					col = bar
				elif x % 4 == 0:
					col = bar
				else:
					col = pit
			img.set_pixel(ox + x, oy + y, col)

# Crystal Forest directional Speed Pad (clearly a large floor chevron pad)
func _paint_speed_pad(img: Image, cx: int, cy: int) -> void:
	_paint_avenue(img, cx, cy, Color("#12473f"), Color("#1a6156"), Color("#0a2924"))
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(3, 21):
		for x: int in range(3, 21):
			var dx: int = abs(x - 11)
			var dy: int = abs(y - 11)
			if dx + dy == 8 or dx + dy == 7:
				img.set_pixel(ox + x, oy + y, Color("#2dd4bf"))
			elif dx <= 5 and (y == 10 - dx or y == 11 - dx or y == 15 - dx or y == 16 - dx):
				img.set_pixel(ox + x, oy + y, Color("#99f6e4"))

# Clockwork Glacier frosted gear pad (ice_slide = true)
func _paint_frost_gear_pad(img: Image, cx: int, cy: int) -> void:
	_paint_avenue(img, cx, cy, Color("#153c61"), Color("#22588a"), Color("#0a2138"))
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(3, 21):
		for x: int in range(3, 21):
			var dx: int = abs(x - 11)
			var dy: int = abs(y - 11)
			var dist: int = dx + dy
			if dist == 8 or dist == 7:
				img.set_pixel(ox + x, oy + y, Color("#38bdf8"))
			elif dx == 0 or dy == 0 or dx == dy:
				if dist <= 7:
					img.set_pixel(ox + x, oy + y, Color("#e0f2fe"))

# Subtle road trim overlay on DecoLayer
func _paint_trim(img: Image, cx: int, cy: int, trim: Color, _bg: Color) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(TILE_PX):
		for x: int in range(TILE_PX):
			if x == 0 or x == 23 or y == 0 or y == 23:
				img.set_pixel(ox + x, oy + y, Color(trim.r, trim.g, trim.b, 0.55))
			elif (x == 1 or x == 22 or y == 1 or y == 22) and (x + y) % 2 == 0:
				img.set_pixel(ox + x, oy + y, Color(trim.r, trim.g, trim.b, 0.25))

# Scenic reflection water / crystal pond / molten lava pool
func _paint_pool(img: Image, cx: int, cy: int, deep: Color, mid: Color, ripple: Color) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(TILE_PX):
		for x: int in range(TILE_PX):
			var col: Color = deep
			if (x + y * 2) % 11 < 3:
				col = mid
			if (y == 6 and x >= 5 and x <= 11) or (y == 16 and x >= 12 and x <= 18):
				col = ripple
			img.set_pixel(ox + x, oy + y, col)

# Raised stone rim bordering scenic pools (DecoLayer)
func _paint_pool_rim(img: Image, cx: int, cy: int, stone: Color, dark: Color) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(TILE_PX):
		for x: int in range(TILE_PX):
			if x < 3 or x >= 21 or y < 3 or y >= 21:
				var col: Color = stone if (x == 1 or y == 1 or x == 22 or y == 22) else dark
				img.set_pixel(ox + x, oy + y, col)

# Soft low-contrast foliage/stone detail on DecoLayer
func _paint_soft_moss(img: Image, cx: int, cy: int, c1: Color, c2: Color) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for p_v: Variant in [
		Vector2i(4, 5), Vector2i(5, 5), Vector2i(5, 6), Vector2i(6, 6), Vector2i(6, 7),
		Vector2i(16, 15), Vector2i(17, 15), Vector2i(17, 16), Vector2i(18, 16), Vector2i(15, 17),
		Vector2i(16, 17), Vector2i(7, 16), Vector2i(8, 16), Vector2i(8, 17)
	]:
		var p: Vector2i = p_v
		img.set_pixel(ox + p.x, oy + p.y, c2 if (p.x + p.y) % 2 == 0 else c1)

# Architectural pedestal base under torches and pillars
func _paint_plinth(img: Image, cx: int, cy: int, mid: Color, hi: Color, dark: Color) -> void:
	var ox: int = cx * TILE_PX
	var oy: int = cy * TILE_PX
	for y: int in range(3, 22):
		for x: int in range(3, 21):
			var col: Color = mid
			if y == 21:
				col = Color(0.02, 0.03, 0.07, 0.45)
			elif x == 3 or x == 20 or y == 3 or y == 20:
				col = dark
			elif x == 4 or y == 4:
				col = hi
			img.set_pixel(ox + x, oy + y, col)
