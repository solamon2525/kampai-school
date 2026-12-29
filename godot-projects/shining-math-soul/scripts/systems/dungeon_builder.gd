class_name DungeonBuilder
extends Node2D
## Builds vibrant Shining Soul II pseudo-3D stone/wood/crypt/chaos rooms & Royal Colosseum arena.
## Each room is 768x480 px (32x20 tiles at 24px) — compact, punchy, readable on 360x800 and 1280x720!

const ROOM_W: float = 768.0
const ROOM_H: float = 480.0
const TILE: float = 24.0
const WALL_PAD: float = 28.0

var room_rect: Rect2 = Rect2(WALL_PAD, WALL_PAD, ROOM_W - WALL_PAD * 2.0, ROOM_H - WALL_PAD * 2.0)

func build_room(dungeon_id: String, is_colosseum: bool, room_index: int) -> void:
	for c: Node in get_children():
		c.queue_free()

	var floor_a: Color = Color("#3f4a3c")
	var floor_b: Color = Color("#343e31")
	var wall_col: Color = Color("#5c4a38")
	var accent_col: Color = Color("#f59e0b")

	if is_colosseum:
		floor_a = Color("#926b42")
		floor_b = Color("#7f5c37")
		wall_col = Color("#475569")
		accent_col = Color("#facc15")
	else:
		var ddef: Dictionary = ContentRegistry.get_dungeon_def(dungeon_id)
		floor_a = Color(str(ddef.get("floor_a", "#3f4a3c")))
		floor_b = Color(str(ddef.get("floor_b", "#343e31")))
		wall_col = Color(str(ddef.get("wall_col", "#5c4a38")))
		accent_col = Color(str(ddef.get("accent_col", "#f59e0b")))

	# Base floor background
	var bg := ColorRect.new()
	bg.size = Vector2(ROOM_W, ROOM_H)
	bg.color = floor_b
	bg.z_index = -20
	add_child(bg)

	# Checkerboard dungeon flagstones
	var cols: int = int(ROOM_W / TILE)
	var rows: int = int(ROOM_H / TILE)
	for r: int in range(1, rows - 1):
		for c: int in range(1, cols - 1):
			if (r + c) % 2 == 0:
				var sq := ColorRect.new()
				sq.position = Vector2(c * TILE, r * TILE)
				sq.size = Vector2(TILE - 1.0, TILE - 1.0)
				sq.color = floor_a
				sq.z_index = -19
				add_child(sq)

	# Center carpet / Royal Colosseum sand ring
	var center := Vector2(ROOM_W * 0.5, ROOM_H * 0.5)
	var emblem := Polygon2D.new()
	var pts := PackedVector2Array()
	var rad_x: float = 165.0 if is_colosseum else 118.0
	var rad_y: float = 112.0 if is_colosseum else 78.0
	for i: int in range(28):
		var a: float = float(i) * (TAU / 28.0)
		pts.append(center + Vector2(cos(a) * rad_x, sin(a) * rad_y))
	emblem.polygon = pts
	emblem.color = Color(accent_col.r, accent_col.g, accent_col.b, 0.14)
	emblem.z_index = -17
	add_child(emblem)

	var ring := Line2D.new()
	ring.width = 2.5
	ring.default_color = Color(accent_col.r, accent_col.g, accent_col.b, 0.42)
	for p: Vector2 in pts:
		ring.add_point(p)
	ring.add_point(pts[0])
	ring.z_index = -16
	add_child(ring)

	# Pseudo-3D perimeter walls with top bevel + physics boundaries
	_add_wall(Rect2(0, 0, ROOM_W, WALL_PAD), wall_col, accent_col)
	_add_wall(Rect2(0, ROOM_H - WALL_PAD, ROOM_W, WALL_PAD), wall_col, accent_col)
	_add_wall(Rect2(0, 0, WALL_PAD, ROOM_H), wall_col, accent_col)
	_add_wall(Rect2(ROOM_W - WALL_PAD, 0, WALL_PAD, ROOM_H), wall_col, accent_col)

	# Decorative torches around wall perimeter
	var torch_spots: Array[Vector2] = [
		Vector2(140, WALL_PAD + 4), Vector2(ROOM_W * 0.5, WALL_PAD + 4), Vector2(ROOM_W - 140, WALL_PAD + 4),
		Vector2(140, ROOM_H - WALL_PAD - 6), Vector2(ROOM_W - 140, ROOM_H - WALL_PAD - 6),
	]
	for tp: Vector2 in torch_spots:
		var glow := Sprite2D.new()
		glow.texture = PixelArt.get_tex("glow_dot")
		glow.position = tp
		glow.scale = Vector2(2.6, 2.6)
		glow.modulate = Color(accent_col.r, accent_col.g, accent_col.b, 0.48)
		glow.z_index = -12
		add_child(glow)
		var flame := ColorRect.new()
		flame.size = Vector2(6, 6)
		flame.position = tp - Vector2(3, 3)
		flame.color = Color("#fef08a")
		flame.z_index = -11
		add_child(flame)

	# 2 room pillars in rooms 1-2 (clear center for boss rooms & Colosseum!)
	if not is_colosseum and room_index < 3:
		for px: float in [ROOM_W * 0.28, ROOM_W * 0.72]:
			_add_pillar(Vector2(px, ROOM_H * 0.5), wall_col, accent_col)

func _add_wall(rect: Rect2, col: Color, trim: Color) -> void:
	var vis := ColorRect.new()
	vis.position = rect.position
	vis.size = rect.size
	vis.color = col
	vis.z_index = -14
	add_child(vis)

	var edge := ColorRect.new()
	edge.position = rect.position + Vector2(2, 2)
	edge.size = rect.size - Vector2(4, 4)
	edge.color = col.darkened(0.28)
	edge.z_index = -13
	add_child(edge)

	var line := ColorRect.new()
	line.position = Vector2(rect.position.x, rect.end.y - 3.0)
	line.size = Vector2(rect.size.x, 3.0)
	line.color = Color(trim.r, trim.g, trim.b, 0.55)
	line.z_index = -12
	add_child(line)

	var body := StaticBody2D.new()
	body.collision_layer = 1
	body.collision_mask = 0
	var cs := CollisionShape2D.new()
	var sh := RectangleShape2D.new()
	sh.size = rect.size
	cs.shape = sh
	cs.position = rect.position + rect.size * 0.5
	body.add_child(cs)
	add_child(body)

func _add_pillar(pos: Vector2, col: Color, trim: Color) -> void:
	var body := StaticBody2D.new()
	body.position = pos
	body.collision_layer = 1
	body.collision_mask = 0
	var cs := CollisionShape2D.new()
	var sh := RectangleShape2D.new()
	sh.size = Vector2(26, 26)
	cs.shape = sh
	body.add_child(cs)

	var base := ColorRect.new()
	base.position = Vector2(-14, -18)
	base.size = Vector2(28, 32)
	base.color = col.darkened(0.15)
	body.add_child(base)
	var cap := ColorRect.new()
	cap.position = Vector2(-16, -22)
	cap.size = Vector2(32, 10)
	cap.color = trim
	body.add_child(cap)
	add_child(body)
