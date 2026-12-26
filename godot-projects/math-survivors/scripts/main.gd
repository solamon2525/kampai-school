extends Node2D

const ARENA_TILESET: TileSet = preload("res://tiles/arena_tileset.tres")
const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")
const HERO_SCENE: PackedScene = preload("res://scenes/player.tscn")

@onready var floor_layer: TileMapLayer = $FloorLayer
@onready var deco_layer: TileMapLayer = $DecoLayer
@onready var wall_layer: TileMapLayer = $WallLayer
@onready var props_root: Node2D = $PropsContainer
@onready var world_root: Node2D = $WorldContainer
@onready var heroes_root: Node2D = $HeroesContainer
@onready var cam: Camera2D = $SharedCamera
@onready var radar_layer: CanvasLayer = $RadarLayer

var _heroes: Array[MathHero] = []
var _spawn_acc: float = 0.0
var _math_cd: float = 1.1
var _lava_cd: float = 5.5
var _active_q: Dictionary = {}
var _orbs: Array[MathOrb] = []
var _enemies: Array[ArenaEnemy] = []
var _gems: Array[XpGem] = []
var _projectiles: Array[Dictionary] = []
var _enemy_shots: Array[Dictionary] = []
var _turrets: Array[Dictionary] = []
var _flasks: Array[Dictionary] = []
var _acid_pools: Array[Dictionary] = []
var _field_items: Array[FieldItem] = []
var _speed_pads: Array[Vector2] = []
var _active_chest: BossChest = null

var _pi_orbs_by_p: Array = []
var _orb_angles: Array[float] = []
var _orb_hits: Array[int] = []
var _lightning_casts: Array[int] = []
var _cds: Array = []
var _bosses_spawned: Dictionary = {}

var _flash_rect: ColorRect = null
var _flash_border: Panel = null
var _flash_tw: Tween = null
var _hud_acc: float = 0.0

func _ready() -> void:
	floor_layer.tile_set = ARENA_TILESET
	deco_layer.tile_set = ARENA_TILESET
	wall_layer.tile_set = ARENA_TILESET
	cam.limit_left = 0
	cam.limit_top = 0
	cam.limit_right = int(GameState.ARENA_PX)
	cam.limit_bottom = int(GameState.ARENA_PX)

	KampaiBridge.external_start_requested.connect(_on_external_start)
	KampaiBridge.external_draft_picked.connect(_on_external_draft)
	KampaiBridge.external_chest_answered.connect(_on_external_chest_answered)
	KampaiBridge.external_dash_requested.connect(_on_external_dash)
	KampaiBridge.external_pause_changed.connect(_on_external_pause)
	KampaiJuice.flash_requested.connect(_on_juice_flash)
	_setup_juice_flash_overlay()

	_build_arena_map("arcane_temple")

	if not OS.has_feature("web") and not GameState.is_active:
		_start_round(1337, "normal", "arcane_temple", "mage", "knight")
	else:
		GameState.start_new_round(1337, "normal", "arcane_temple", "mage", "knight")
		GameState.is_active = false
		_spawn_heroes("mage", "knight")
		for h: MathHero in _heroes:
			h.controls_locked = true

func _build_arena_map(map_id: String) -> void:
	floor_layer.clear()
	deco_layer.clear()
	wall_layer.clear()
	_speed_pads.clear()
	for child: Node in props_root.get_children():
		child.queue_free()

	var mcfg: Dictionary = GameState.MAPS.get(map_id, GameState.MAPS["arcane_temple"])
	var row_y: int = int(mcfg["row"])
	var pillar_key: String = str(mcfg["pillar"])
	var n: int = GameState.ARENA_TILES
	var mid: int = n / 2 # 40
	var map_rng := RandomNumberGenerator.new()
	map_rng.seed = GameState.hash_seed(20261201, map_id)

	var torch_glow_col: Color = Color(1.0, 0.72, 0.25, 0.14) if map_id != "crystal_forest" else Color(0.18, 0.90, 0.78, 0.14)

	# 1. Base seamless organic terrain + 2-tile thick fortress walls + cast shadows
	for y: int in range(n):
		for x: int in range(n):
			if x <= 1 or y <= 1 or x >= n - 2 or y >= n - 2:
				wall_layer.set_cell(Vector2i(x, y), 0, Vector2i(4, row_y))
				continue
			# Smooth multi-tile organic ground variation (no harsh 1x1 checkerboard)
			var patch: int = ((x / 2) * 3 + (y / 2) * 5) % 4
			var base_col: int = 0 if (patch == 0 or patch == 2 or map_rng.randf() < 0.55) else 1
			floor_layer.set_cell(Vector2i(x, y), 0, Vector2i(base_col, row_y))
			if y == 2:
				deco_layer.set_cell(Vector2i(x, y), 0, Vector2i(5, row_y)) # Wall cast shadow
			elif map_rng.randf() < 0.045:
				deco_layer.set_cell(Vector2i(x, y), 0, Vector2i(10, row_y)) # Soft low-contrast moss/wear

	# 2. Outer Ring Road (kiting boulevard at dist 22..24 from center)
	for y: int in range(mid - 24, mid + 25):
		for x: int in range(mid - 24, mid + 25):
			var dx: int = abs(x - mid)
			var dy: int = abs(y - mid)
			var ring_d: int = maxi(dx, dy)
			if ring_d >= 22 and ring_d <= 24:
				floor_layer.set_cell(Vector2i(x, y), 0, Vector2i(2, row_y))
				if ring_d == 22 or ring_d == 24:
					deco_layer.set_cell(Vector2i(x, y), 0, Vector2i(7, row_y))

	# 3. Grand Cross Avenues (N-S & E-W 4-tile wide stone boulevards)
	for i: int in range(3, n - 3):
		for w: int in range(-2, 2):
			# Horizontal avenue
			floor_layer.set_cell(Vector2i(i, mid + w), 0, Vector2i(2, row_y))
			if w == -2 or w == 1:
				deco_layer.set_cell(Vector2i(i, mid + w), 0, Vector2i(7, row_y))
			else:
				deco_layer.erase_cell(Vector2i(i, mid + w))
			# Vertical avenue
			floor_layer.set_cell(Vector2i(mid + w, i), 0, Vector2i(2, row_y))
			if w == -2 or w == 1:
				deco_layer.set_cell(Vector2i(mid + w, i), 0, Vector2i(7, row_y))
			else:
				deco_layer.erase_cell(Vector2i(mid + w, i))

	# 4. Central Octagonal Sanctuary Plaza (spacious boss/combat stage around center)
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

	# Subtle biome floor grates around the plaza cardinal gates (temple & lava)
	if map_id != "crystal_forest":
		for g_cell: Vector2i in [
			Vector2i(mid - 1, mid - 5), Vector2i(mid, mid - 5),
			Vector2i(mid - 1, mid + 4), Vector2i(mid, mid + 4),
			Vector2i(mid - 5, mid - 1), Vector2i(mid - 5, mid),
			Vector2i(mid + 4, mid - 1), Vector2i(mid + 4, mid),
		]:
			floor_layer.set_cell(g_cell, 0, Vector2i(6, row_y))

	# 5. Four Scenic Biome Reflection / Crystal / Molten Pools in outer quadrants
	var pool_centers: Array[Vector2i] = [
		Vector2i(mid - 14, mid - 14), Vector2i(mid + 13, mid - 14),
		Vector2i(mid - 14, mid + 13), Vector2i(mid + 13, mid + 13),
	]
	for pc: Vector2i in pool_centers:
		# Ornate courtyard apron around pool
		for py: int in range(pc.y - 3, pc.y + 5):
			for px: int in range(pc.x - 3, pc.x + 5):
				floor_layer.set_cell(Vector2i(px, py), 0, Vector2i(3, row_y))
				deco_layer.erase_cell(Vector2i(px, py))
		# 4x4 Collidable scenic pool + stone rim
		for py: int in range(pc.y - 1, pc.y + 3):
			for px: int in range(pc.x - 1, pc.x + 3):
				wall_layer.set_cell(Vector2i(px, py), 0, Vector2i(8, row_y))
				deco_layer.set_cell(Vector2i(px, py), 0, Vector2i(9, row_y))
		# Cast shadow south of pool
		for px: int in range(pc.x - 1, pc.x + 3):
			deco_layer.set_cell(Vector2i(px, pc.y + 3), 0, Vector2i(5, row_y))
		# Corner braziers framing each courtyard
		_place_torch_at(Vector2i(pc.x - 3, pc.y - 3), row_y, torch_glow_col)
		_place_torch_at(Vector2i(pc.x + 4, pc.y - 3), row_y, torch_glow_col)
		_place_torch_at(Vector2i(pc.x - 3, pc.y + 4), row_y, torch_glow_col)
		_place_torch_at(Vector2i(pc.x + 4, pc.y + 4), row_y, torch_glow_col)

	# 6. Central Plaza Sanctuary Torches + Avenue Landmark Pillars
	for tc: Vector2i in [
		Vector2i(mid - 6, mid - 6), Vector2i(mid + 5, mid - 6),
		Vector2i(mid - 6, mid + 5), Vector2i(mid + 5, mid + 5),
		Vector2i(mid - 3, mid - 12), Vector2i(mid + 2, mid - 12),
		Vector2i(mid - 3, mid + 11), Vector2i(mid + 2, mid + 11),
		Vector2i(mid - 12, mid - 3), Vector2i(mid - 12, mid + 2),
		Vector2i(mid + 11, mid - 3), Vector2i(mid + 11, mid + 2),
	]:
		_place_torch_at(tc, row_y, torch_glow_col)

	for pil_cell: Vector2i in [
		Vector2i(mid - 3, mid - 19), Vector2i(mid + 2, mid - 19),
		Vector2i(mid - 3, mid + 18), Vector2i(mid + 2, mid + 18),
		Vector2i(mid - 19, mid - 3), Vector2i(mid - 19, mid + 2),
		Vector2i(mid + 18, mid - 3), Vector2i(mid + 18, mid + 2),
		Vector2i(mid - 26, mid - 26), Vector2i(mid + 25, mid - 26),
		Vector2i(mid - 26, mid + 25), Vector2i(mid + 25, mid + 25),
	]:
		_place_pillar_at(pil_cell, row_y, pillar_key)

	# 7. Crystal Forest Speed Pads (col 6, row 1 — custom data speed_boost = true)
	if map_id == "crystal_forest":
		for pad_cell: Vector2i in [
			Vector2i(mid - 1, mid - 10), Vector2i(mid, mid - 10),
			Vector2i(mid - 1, mid + 9), Vector2i(mid, mid + 9),
			Vector2i(mid - 10, mid - 1), Vector2i(mid - 10, mid),
			Vector2i(mid + 9, mid - 1), Vector2i(mid + 9, mid),
			Vector2i(mid - 23, mid - 1), Vector2i(mid + 23, mid - 1),
			Vector2i(mid - 1, mid - 23), Vector2i(mid - 1, mid + 23),
		]:
			floor_layer.set_cell(pad_cell, 0, Vector2i(6, row_y))
			deco_layer.erase_cell(pad_cell)
			_speed_pads.append(floor_layer.map_to_local(pad_cell))

var _torch_glow_tex: ImageTexture = null

func _get_torch_glow_tex() -> ImageTexture:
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

func _place_torch_at(cell: Vector2i, row_y: int, glow_col: Color) -> void:
	deco_layer.set_cell(cell, 0, Vector2i(11, row_y))
	var world_p: Vector2 = floor_layer.map_to_local(cell)
	var glow := Sprite2D.new()
	glow.texture = _get_torch_glow_tex()
	glow.modulate = Color(glow_col.r, glow_col.g, glow_col.b, 1.0)
	glow.position = world_p
	glow.z_index = -1
	props_root.add_child(glow)
	var torch := AnimatedSprite2D.new()
	torch.sprite_frames = PixelArt.make_frames({"burn": ["torch_0", "torch_1"]}, 6.0)
	torch.play("burn")
	torch.position = world_p + Vector2(0, -3)
	props_root.add_child(torch)

func _place_pillar_at(cell: Vector2i, row_y: int, pillar_key: String) -> void:
	deco_layer.set_cell(cell, 0, Vector2i(11, row_y))
	var world_p: Vector2 = floor_layer.map_to_local(cell)
	var pil_body := StaticBody2D.new()
	pil_body.collision_layer = 1
	pil_body.collision_mask = 0
	pil_body.position = world_p
	var psp := Sprite2D.new()
	psp.texture = PixelArt.get_tex(pillar_key)
	psp.position = Vector2(0, -3)
	pil_body.add_child(psp)
	var pcol := CollisionShape2D.new()
	var prect := RectangleShape2D.new()
	prect.size = Vector2(16, 16)
	pcol.shape = prect
	pil_body.add_child(pcol)
	props_root.add_child(pil_body)

func _spawn_heroes(p1_hero: String, p2_hero: String) -> void:
	for c: Node in heroes_root.get_children():
		c.queue_free()
	_heroes.clear()
	_pi_orbs_by_p.clear()
	_orb_angles.clear()
	_orb_hits.clear()
	_lightning_casts.clear()
	_cds.clear()

	var center := Vector2(GameState.ARENA_PX * 0.5, GameState.ARENA_PX * 0.5)
	var count: int = GameState.players.size()
	for idx: int in range(count):
		var h: MathHero = HERO_SCENE.instantiate() as MathHero
		var hid: String = p1_hero if idx == 0 else p2_hero
		heroes_root.add_child(h)
		h.configure(idx, hid)
		var spawn_pos: Vector2 = center if count == 1 else (center + Vector2(-38.0 if idx == 0 else 38.0, 0.0))
		h.reset_at(spawn_pos)
		h.hit_by_enemy.connect(_on_hero_hurt)
		h.dashed.connect(_on_hero_dashed)
		_heroes.append(h)
		_pi_orbs_by_p.append([])
		_orb_angles.append(float(idx) * PI)
		_orb_hits.append(0)
		_lightning_casts.append(0)
		_cds.append({"sig": 0.22, "wand": 0.25, "lightning": 0.7, "boomerang": 0.9, "nova": 1.4})

	cam.position = center
	cam.zoom = Vector2.ONE

func _on_external_start(seed_val: int, mode_name: String, map_id: String, p1_hero: String, p2_hero: String) -> void:
	_start_round(seed_val, mode_name, map_id, p1_hero, p2_hero)

func _on_external_draft(player_idx: int, card_idx: int) -> void:
	var all_done: bool = GameState.pick_draft(player_idx, card_idx)
	AudioSynth.play_sfx("draft_pick")
	_sync_all_pi_orbs()
	if all_done:
		AudioSynth.set_music_duck(false)
		get_tree().paused = false
		for h: MathHero in _heroes:
			if is_instance_valid(h):
				h.controls_locked = false

func _on_external_chest_answered(answer_val: int) -> void:
	var res: Dictionary = GameState.resolve_boss_chest(answer_val)
	AudioSynth.set_music_duck(false)
	get_tree().paused = false
	for h: MathHero in _heroes:
		if is_instance_valid(h):
			h.controls_locked = false
	_sync_all_pi_orbs()
	var rewards: Array = res.get("rewards", [])
	var r_txt: String = ", ".join(rewards) if not rewards.is_empty() else "โบนัสพิเศษ"
	if bool(res.get("correct", false)):
		AudioSynth.duck_pulse(-6.0, 0.45)
		AudioSynth.play_sfx("chest")
		GameState.toast_requested.emit("🎁 เปิดหีบสำเร็จ! ได้รับ " + r_txt + " (+300)", "good", str(res.get("answer", "")))
	else:
		AudioSynth.play_sfx("math_bad")
		GameState.toast_requested.emit("📦 หีบปลอบใจ: ได้ " + r_txt + " (คำตอบคือ %s)" % str(res.get("answer", "")), "info", "")

func _on_external_dash(player_idx: int) -> void:
	if GameState.is_active and not GameState.is_levelup and not GameState.is_chest_open:
		if player_idx >= 0 and player_idx < _heroes.size() and is_instance_valid(_heroes[player_idx]):
			_heroes[player_idx].request_dash()

func _on_external_pause(paused: bool) -> void:
	if not GameState.is_levelup and not GameState.is_chest_open:
		AudioSynth.set_music_duck(paused)
		AudioSynth.play_sfx("ui_click")
		get_tree().paused = paused

func _start_round(seed_val: int, mode_name: String, map_id: String, p1_hero: String, p2_hero: String) -> void:
	get_tree().paused = false
	AudioSynth.set_music_duck(false)
	KampaiJuice.reset()
	KampaiJuice.reduce_shake = GameState.reduce_shake
	KampaiJuice.reduce_flash = GameState.reduce_flash
	if _flash_tw and _flash_tw.is_valid():
		_flash_tw.kill()
	if is_instance_valid(_flash_rect):
		_flash_rect.visible = false
	if is_instance_valid(_flash_border):
		_flash_border.visible = false
	_clear_dynamic_world()
	GameState.start_new_round(seed_val, mode_name, map_id, p1_hero, p2_hero)
	_build_arena_map(GameState.map_id)
	_spawn_heroes(p1_hero, p2_hero)

	_spawn_acc = 0.0
	_math_cd = 1.0
	_lava_cd = 4.5
	_active_q = {}
	_active_chest = null
	_bosses_spawned.clear()
	floor_layer.modulate = Color("#ffffff")

	_sync_all_pi_orbs()
	AudioSynth.start_bgm(str(GameState.get_map_cfg()["bgm"]))

func _clear_dynamic_world() -> void:
	for c: Node in world_root.get_children():
		c.queue_free()
	for r: Node in radar_layer.get_children():
		r.queue_free()
	_pi_orbs_by_p.clear()
	_orbs.clear()
	_enemies.clear()
	_gems.clear()
	_projectiles.clear()
	_enemy_shots.clear()
	_turrets.clear()
	_flasks.clear()
	_acid_pools.clear()
	_field_items.clear()
	_active_chest = null

func _sync_all_pi_orbs() -> void:
	for idx: int in range(GameState.players.size()):
		if idx >= _pi_orbs_by_p.size():
			continue
		var arr: Array = _pi_orbs_by_p[idx]
		for o: Variant in arr:
			if is_instance_valid(o):
				(o as Node).queue_free()
		arr.clear()
		var p: Dictionary = GameState.players[idx]
		var lv: int = int(p["weapons"].get("orbs", 0))
		if lv <= 0:
			continue
		var cnt: int = 6 if lv >= 6 else (5 if lv >= 5 else (4 if lv >= 4 else (3 if lv >= 2 else 2)))
		var tex_key: String = "evo_orb" if lv >= 6 else "pi_orb"
		for _i: int in range(cnt):
			var sp := Sprite2D.new()
			sp.texture = PixelArt.get_tex(tex_key)
			sp.z_index = 9
			world_root.add_child(sp)
			arr.append(sp)

func _get_focus_center() -> Vector2:
	var sum := Vector2.ZERO
	var cnt: int = 0
	for h: MathHero in _heroes:
		if is_instance_valid(h) and h.is_alive_active():
			sum += h.global_position
			cnt += 1
	if cnt > 0:
		return sum / float(cnt)
	if not _heroes.is_empty() and is_instance_valid(_heroes[0]):
		return _heroes[0].global_position
	return Vector2(GameState.ARENA_PX * 0.5, GameState.ARENA_PX * 0.5)

func _update_shared_camera(delta: float) -> void:
	if _heroes.is_empty():
		return
	var target_pos: Vector2 = _get_focus_center()
	var target_zoom: float = 1.0

	if GameState.is_two_player() and _heroes.size() >= 2 and is_instance_valid(_heroes[0]) and is_instance_valid(_heroes[1]):
		var h0: MathHero = _heroes[0]
		var h1: MathHero = _heroes[1]
		var both_active: bool = h0.is_alive_active() and h1.is_alive_active()
		var sep_vec: Vector2 = h1.global_position - h0.global_position
		var sep: float = sep_vec.length()
		if both_active and sep > 540.0:
			var excess: float = (sep - 540.0) * 0.5
			var nrm: Vector2 = sep_vec / maxf(1.0, sep)
			h0.global_position += nrm * excess
			h1.global_position -= nrm * excess
			sep = 540.0
		target_pos = (h0.global_position + h1.global_position) * 0.5
		target_zoom = clampf(1.0 - maxf(0.0, sep - 190.0) / 980.0, 0.72, 1.0)

	var follow_a: float = 1.0 - exp(-8.5 * delta)
	var zoom_a: float = 1.0 - exp(-6.0 * delta)
	cam.position = cam.position.lerp(target_pos, follow_a)
	var z: float = lerpf(cam.zoom.x, target_zoom, zoom_a)
	cam.zoom = Vector2(z, z)

func _process(delta: float) -> void:
	var real_dt: float = delta / maxf(Engine.time_scale, 0.0001)
	cam.offset = KampaiJuice.sample_camera_offset(delta)

	_update_shared_camera(real_dt)

	if not GameState.is_active or GameState.is_ended or GameState.is_levelup or GameState.is_chest_open:
		return

	GameState.elapsed += delta
	for i: int in range(GameState.players.size()):
		var p: Dictionary = GameState.players[i]
		if float(p["fever_timer"]) > 0.0:
			p["fever_timer"] = maxf(0.0, float(p["fever_timer"]) - delta)
		if float(p["fury_timer"]) > 0.0:
			p["fury_timer"] = maxf(0.0, float(p["fury_timer"]) - delta)
		if float(p["aegis_timer"]) > 0.0:
			p["aegis_timer"] = maxf(0.0, float(p["aegis_timer"]) - delta)
		if float(p["speed_boost_timer"]) > 0.0:
			p["speed_boost_timer"] = maxf(0.0, float(p["speed_boost_timer"]) - delta)
		if float(p["slow_debuff_timer"]) > 0.0:
			p["slow_debuff_timer"] = maxf(0.0, float(p["slow_debuff_timer"]) - delta)
		if float(p["rapid_buff_timer"]) > 0.0:
			p["rapid_buff_timer"] = maxf(0.0, float(p["rapid_buff_timer"]) - delta)
		if float(p["respawn_timer"]) > 0.0:
			p["respawn_timer"] = maxf(0.0, float(p["respawn_timer"]) - delta)
			if float(p["respawn_timer"]) <= 0.0 and i < _heroes.size() and is_instance_valid(_heroes[i]):
				p["hp"] = float(p["max_hp"])
				_heroes[i].invuln_timer = 1.8
				_spawn_burst(_heroes[i].global_position, Color("#38bdf8") if i == 0 else Color("#fb923c"), 14)
				_spawn_popup(_heroes[i].global_position + Vector2(0, -24), "⚡ P%d เกิดใหม่!" % [i + 1], Color("#4ade80"))

	# Co-op Team Revive Ring logic
	if GameState.mode == "coop_team" and _heroes.size() >= 2:
		_update_coop_revive(delta)

	if GameState.elapsed >= GameState.run_duration:
		AudioSynth.stop_bgm(0.4)
		AudioSynth.play_sfx("victory", 0.0)
		if GameState.mode == "coop_rival" and GameState.players.size() >= 2:
			var s1: int = int(GameState.players[0]["score"])
			var s2: int = int(GameState.players[1]["score"])
			var msg: String = "🏆 P1 ชนะขาด (%d vs %d)!" % [s1, s2] if s1 > s2 else ("🏆 P2 ชนะขาด (%d vs %d)!" % [s2, s1] if s2 > s1 else "🤝 เสมอกันสุดมันส์ (%d vs %d)!" % [s1, s2])
			GameState.finish_round(true, msg)
		else:
			GameState.finish_round(true, "เอาชีวิตรอดครบ 3 องก์!")
		return

	# Crystal Forest Speed Pads (read TileSet custom_data "speed_boost" via local_to_map)
	if GameState.map_id == "crystal_forest":
		for i: int in range(_heroes.size()):
			var h: MathHero = _heroes[i]
			if not is_instance_valid(h) or not h.is_alive_active():
				continue
			if float(GameState.players[i]["speed_boost_timer"]) <= 0.2:
				var cell: Vector2i = floor_layer.local_to_map(floor_layer.to_local(h.global_position))
				var td: TileData = floor_layer.get_cell_tile_data(cell)
				if td != null and bool(td.get_custom_data("speed_boost")):
					GameState.players[i]["speed_boost_timer"] = 2.2
					AudioSynth.play_sfx("speed_pad")
					_spawn_burst(h.global_position, Color("#22d3ee"), 8)
					_spawn_popup(h.global_position + Vector2(0, -18), "💨 SPEED +45%!", Color("#22d3ee"))

	# Lava Citadel Telegraphed Lava Vents
	if GameState.map_id == "lava_citadel":
		_lava_cd -= delta
		if _lava_cd <= 0.0:
			_lava_cd = 5.2
			var base_p: Vector2 = _get_focus_center()
			var vent_pos := base_p + Vector2(GameState.wave_rng.randf_range(-100.0, 100.0), GameState.wave_rng.randf_range(-100.0, 100.0))
			vent_pos.x = clampf(vent_pos.x, 60.0, GameState.ARENA_PX - 60.0)
			vent_pos.y = clampf(vent_pos.y, 60.0, GameState.ARENA_PX - 60.0)
			_trigger_telegraphed_hazard(vent_pos, 42.0, 1.0, 12.0, "ลาวาปะทุ")

	for a: int in range(GameState.ACTS.size() - 1, -1, -1):
		var act_d: Dictionary = GameState.ACTS[a]
		if GameState.elapsed >= float(act_d["start"]):
			if GameState.act_index != a:
				GameState.act_index = a
				GameState.toast_requested.emit("🔥 เข้าสู่ " + str(act_d["name"]), "info", "")
			break

	var cur_act: Dictionary = GameState.ACTS[GameState.act_index]
	if not _bosses_spawned.has(cur_act["id"]) and GameState.elapsed >= float(cur_act["boss_at"]):
		_bosses_spawned[cur_act["id"]] = true
		AudioSynth.play_sfx("boss")
		AudioSynth.start_bgm("boss")
		GameState.toast_requested.emit("⚠️ " + str(cur_act["boss_name"]) + " ปรากฏตัว!", "bad", "")
		_spawn_enemy("boss", true, str(cur_act["boss_name"]))

	_spawn_acc += delta
	if _spawn_acc >= float(cur_act["spawn_rate"]):
		_spawn_acc = 0.0
		var max_mobs: int = 96 if GameState.mode == "coop_team" else 68
		var burst: int = (2 if GameState.act_index == 0 else 3) + (1 if GameState.mode == "coop_team" else 0)
		for _k: int in range(burst):
			if _enemies.size() >= max_mobs:
				break
			var r: float = GameState.wave_rng.randf()
			var t: String = "slime"
			if GameState.act_index == 0:
				t = "slime" if r < 0.72 else "bat"
			elif GameState.act_index == 1:
				t = "slime" if r < 0.36 else ("bat" if r < 0.74 else "golem")
			else:
				t = "bat" if r < 0.25 else ("golem" if r < 0.65 else "knight")
			_spawn_enemy(t, false, "")

	if _active_q.is_empty():
		_math_cd -= delta
		if _math_cd <= 0.0:
			_spawn_math_challenge()

	for i: int in range(_heroes.size()):
		if is_instance_valid(_heroes[i]) and _heroes[i].is_alive_active():
			_update_signature_action(i, _heroes[i], delta)
			_update_weapons_for(i, _heroes[i], delta)
	_update_turrets(delta)
	_update_flasks(delta)
	_update_acid_pools(delta)
	_update_projectiles(delta)
	_update_enemy_shots(delta)

	_hud_acc += delta
	if _hud_acc >= 0.20:
		_hud_acc = 0.0
		_sync_boss_and_minimap()
		GameState.hud_updated.emit()

func _update_coop_revive(delta: float) -> void:
	for downed_idx: int in range(2):
		var dp: Dictionary = GameState.players[downed_idx]
		if not bool(dp["downed"]):
			continue
		var helper_idx: int = 1 - downed_idx
		var dh: MathHero = _heroes[downed_idx]
		var hh: MathHero = _heroes[helper_idx]
		if not is_instance_valid(dh) or not is_instance_valid(hh) or not hh.is_alive_active():
			continue
		if hh.global_position.distance_to(dh.global_position) <= MathHero.REVIVE_RADIUS + 10.0:
			var speed_sec: float = 1.25 if hh.hero_id == "alchemist" else 2.5
			dp["revive_progress"] = float(dp["revive_progress"]) + delta / speed_sec
			if float(dp["revive_progress"]) >= 1.0:
				_revive_player(downed_idx)
		else:
			dp["revive_progress"] = maxf(0.0, float(dp["revive_progress"]) - delta * 0.25)

func _revive_player(idx: int) -> void:
	var p: Dictionary = GameState.players[idx]
	p["downed"] = false
	p["revive_progress"] = 0.0
	p["hp"] = float(p["max_hp"]) * 0.5
	if idx < _heroes.size() and is_instance_valid(_heroes[idx]):
		_heroes[idx].invuln_timer = 2.0
		_spawn_ring(_heroes[idx].global_position, 72.0, Color("#4ade80"))
		_spawn_popup(_heroes[idx].global_position + Vector2(0, -24), "💚 ชุบชีวิต P%d!" % [idx + 1], Color("#4ade80"))
	AudioSynth.play_sfx("revive", 0.02)
	GameState.toast_requested.emit("💚 ชุบชีวิต P%d กลับมาลุยต่อ (50%% HP)!" % [idx + 1], "good", "")

func _on_hero_dashed(player_idx: int, from_pos: Vector2) -> void:
	var p: Dictionary = GameState.get_player(player_idx)
	var hid: String = str(p["hero_id"])
	if hid == "chronomancer":
		var df_lv: int = GameState.get_mastery_node_lv(player_idx, "deep_freeze")
		var slow_mult: float = 0.35 if df_lv >= 1 else 0.50
		var slow_dur: float = 3.5 if df_lv >= 1 else 2.5
		AudioSynth.play_sfx("time_slow")
		_spawn_ring(from_pos, 145.0, Color("#818cf8"))
		for e: ArenaEnemy in _enemies:
			if is_instance_valid(e) and e.alive and e.global_position.distance_to(from_pos) <= 145.0:
				e.apply_slow(slow_dur, slow_mult)
		_spawn_popup(from_pos + Vector2(0, -20), "⏳ TIME SLOW!", Color("#a5b4fc"))
	elif hid == "ranger":
		var dv_lv: int = GameState.get_mastery_node_lv(player_idx, "dash_volley")
		if dv_lv >= 1:
			var count: int = 4 + dv_lv * 2
			var dmg: float = 28.0 * GameState.get_damage_mult(player_idx, "signature")
			for i: int in range(count):
				_spawn_arrow(player_idx, from_pos, float(i) * (TAU / float(count)), dmg, 2, false)
			AudioSynth.play_sfx("bow_shot")

func _sync_boss_and_minimap() -> void:
	var active_boss: ArenaEnemy = null
	for e: ArenaEnemy in _enemies:
		if is_instance_valid(e) and e.alive and e.is_boss:
			active_boss = e
			break
	if active_boss:
		GameState.boss_info = {"name": active_boss.display_name, "hp": int(ceil(active_boss.hp)), "maxHp": int(ceil(active_boss.max_hp))}
	else:
		GameState.boss_info = {}

	var orb_pts: Array = []
	for o: MathOrb in _orbs:
		if is_instance_valid(o) and not o.consumed:
			orb_pts.append({"x": o.global_position.x, "y": o.global_position.y})
	var h0: Vector2 = _heroes[0].global_position if not _heroes.is_empty() and is_instance_valid(_heroes[0]) else Vector2(960, 960)
	var h2: Variant = {"x": _heroes[1].global_position.x, "y": _heroes[1].global_position.y} if _heroes.size() > 1 and is_instance_valid(_heroes[1]) else null
	GameState.minimap_info = {
		"arena": GameState.ARENA_PX,
		"hx": h0.x,
		"hy": h0.y,
		"p2": h2,
		"orbs": orb_pts,
		"boss": {"x": active_boss.global_position.x, "y": active_boss.global_position.y} if active_boss else null,
		"chest": {"x": _active_chest.global_position.x, "y": _active_chest.global_position.y} if is_instance_valid(_active_chest) else null,
	}

func _trigger_telegraphed_hazard(at: Vector2, rad: float, warn_sec: float, dmg: float, label: String) -> void:
	AudioSynth.play_sfx("lava_warn")
	var warn := Polygon2D.new()
	var pts := PackedVector2Array()
	for k: int in range(20):
		var a: float = float(k) * (TAU / 20.0)
		pts.append(Vector2(cos(a), sin(a)) * rad)
	warn.polygon = pts
	warn.color = Color(0.94, 0.27, 0.27, 0.30)
	warn.position = at
	warn.z_index = 3
	world_root.add_child(warn)
	var tw: Tween = warn.create_tween()
	tw.tween_property(warn, "color:a", 0.65, warn_sec)
	tw.chain().tween_callback(func() -> void:
		if is_instance_valid(warn):
			warn.queue_free()
		if not GameState.is_active or GameState.is_ended:
			return
		AudioSynth.play_sfx("lava_boom")
		_spawn_ring(at, rad, Color("#f97316"))
		_spawn_burst(at, Color("#fb923c"), 10)
		for h: MathHero in _heroes:
			if is_instance_valid(h) and h.is_alive_active() and h.global_position.distance_to(at) <= rad + 8.0:
				h.trigger_hurt(dmg, label)
	)

func _on_boss_attack(boss: ArenaEnemy, target_pos: Vector2) -> void:
	if not is_instance_valid(boss) or not boss.alive:
		return
	if boss.boss_act == 0:
		_trigger_telegraphed_hazard(target_pos, 52.0, 0.85, 14.0, boss.display_name)
	else:
		var count: int = 4 if boss.boss_act == 1 else 8
		var base_a: float = (target_pos - boss.global_position).angle()
		_spawn_ring(boss.global_position, 44.0, Color("#ef4444"))
		for i: int in range(count):
			var ang: float = base_a + float(i) * (TAU / float(count))
			var sp := Sprite2D.new()
			sp.texture = PixelArt.get_tex("boss_shot")
			sp.position = boss.global_position
			sp.z_index = 10
			world_root.add_child(sp)
			_enemy_shots.append({"node": sp, "vel": Vector2.RIGHT.rotated(ang) * 145.0, "life": 2.4, "dmg": 13.0, "src": boss.display_name})

func _update_enemy_shots(delta: float) -> void:
	for i: int in range(_enemy_shots.size() - 1, -1, -1):
		var s: Dictionary = _enemy_shots[i]
		var sp: Sprite2D = s["node"]
		if not is_instance_valid(sp):
			_enemy_shots.remove_at(i)
			continue
		sp.position += (s["vel"] as Vector2) * delta
		s["life"] = float(s["life"]) - delta
		for h: MathHero in _heroes:
			if is_instance_valid(h) and h.is_alive_active() and sp.global_position.distance_to(h.global_position) < 15.0:
				h.trigger_hurt(float(s["dmg"]), str(s["src"]))
				s["life"] = 0.0
				break
		if float(s["life"]) <= 0.0:
			sp.queue_free()
			_enemy_shots.remove_at(i)

func _spawn_enemy(p_type: String, p_boss: bool, p_name: String) -> void:
	var act_d: Dictionary = GameState.ACTS[GameState.act_index]
	var center: Vector2 = _get_focus_center()
	var ang: float = GameState.wave_rng.randf() * TAU
	var dist: float = GameState.wave_rng.randf_range(240.0, 380.0)
	var pos := Vector2(
		clampf(center.x + cos(ang) * dist, 50.0, GameState.ARENA_PX - 50.0),
		clampf(center.y + sin(ang) * dist, 50.0, GameState.ARENA_PX - 50.0)
	)
	var en := ArenaEnemy.new()
	en.setup(p_type, float(act_d["hp_mult"]), float(act_d["spd_mult"]), p_boss, p_name, GameState.act_index)
	en.target_heroes = _heroes
	en.position = pos
	en.defeated.connect(_on_enemy_defeated)
	if p_boss:
		en.boss_attack_requested.connect(_on_boss_attack)
	world_root.add_child(en)
	_enemies.append(en)

func _on_enemy_defeated(en: ArenaEnemy, killer_idx: int) -> void:
	_enemies.erase(en)
	var k_idx: int = clampi(killer_idx, 0, GameState.players.size() - 1)
	var kp: Dictionary = GameState.players[k_idx]
	kp["kills"] = int(kp["kills"]) + 1
	GameState.add_score(k_idx, en.score_reward)
	# Berserker Blood Math + Blood Thirst mastery lifesteal
	if str(kp["hero_id"]) == "berserker" and not bool(kp["downed"]):
		var bt_lv: int = GameState.get_mastery_node_lv(k_idx, "blood_thirst")
		var step_kills: int = 8 if bt_lv >= 1 else 15
		if int(kp["kills"]) % step_kills == 0:
			var heal_v: float = 3.0 if bt_lv >= 1 else 2.0
			kp["hp"] = minf(float(kp["max_hp"]), float(kp["hp"]) + heal_v)
			if k_idx < _heroes.size() and is_instance_valid(_heroes[k_idx]):
				_spawn_popup(_heroes[k_idx].global_position + Vector2(0, -18), "+%d HP 🩸" % int(heal_v), Color("#fb7185"))

	AudioSynth.play_sfx("boss_die" if en.is_boss else "enemy_die")
	if en.is_boss:
		AudioSynth.duck_pulse(-6.5, 0.5)
	_spawn_burst(en.global_position, en.burst_color, 18 if en.is_boss else 7)
	_maybe_drop_field_item(en)

	var gems_n: int = 7 if en.is_boss else 1
	for _i: int in range(gems_n):
		var g := XpGem.new()
		var offset := Vector2((GameState.wave_rng.randf() - 0.5) * 32.0, (GameState.wave_rng.randf() - 0.5) * 32.0) if gems_n > 1 else Vector2.ZERO
		g.setup(int(ceil(float(en.xp_reward) / float(gems_n))), en.is_boss or en.xp_reward >= 25, _heroes)
		g.position = en.global_position + offset
		g.collected.connect(_on_gem_collected)
		world_root.add_child(g)
		_gems.append(g)

	if en.is_boss:
		GameState.boss_kills += 1
		KampaiJuice.add_trauma(0.55)
		KampaiJuice.hit_stop(0.08, 0.08)
		KampaiJuice.request_flash(Color("#facc15"), 0.14)
		AudioSynth.start_bgm(str(GameState.get_map_cfg()["bgm"]))
		var chest := BossChest.new()
		chest.position = en.global_position
		chest.opened.connect(_on_boss_chest_opened)
		world_root.add_child(chest)
		_active_chest = chest
		GameState.toast_requested.emit("👑 โค่น %s สำเร็จ! เก็บหีบสมบัติทองคำ!" % en.display_name, "good", "")

func _on_boss_chest_opened(_chest: BossChest, opener_idx: int) -> void:
	_active_chest = null
	AudioSynth.set_music_duck(true)
	AudioSynth.play_sfx("chest")
	for h: MathHero in _heroes:
		if is_instance_valid(h):
			h.controls_locked = true
	get_tree().paused = true
	GameState.open_boss_chest(opener_idx)

func _on_gem_collected(amt: int, collector_idx: int) -> void:
	AudioSynth.play_gem(GameState.team_streak)
	if GameState.add_xp(collector_idx, amt):
		AudioSynth.set_music_duck(true)
		AudioSynth.play_sfx("levelup", 0.02)
		for h: MathHero in _heroes:
			if is_instance_valid(h):
				h.controls_locked = true
		get_tree().paused = true

func _on_hero_hurt(player_idx: int, source_name: String, raw_dmg: float) -> void:
	var actual: float = GameState.apply_damage_to_player(player_idx, raw_dmg)
	var h: MathHero = _heroes[player_idx] if player_idx < _heroes.size() else null
	if actual < 0.0:
		# Aegis (-2) or Knight Fortress Guard (-1) blocked!
		if is_instance_valid(h):
			_spawn_ring(h.global_position, 56.0, Color("#22d3ee") if actual < -1.5 else Color("#38bdf8"))
			_spawn_popup(h.global_position + Vector2(0, -24), "🛡️ AEGIS!" if actual < -1.5 else "🛡️ BLOCKED!", Color("#38bdf8"))
			for e: ArenaEnemy in _enemies:
				if is_instance_valid(e) and e.alive and e.global_position.distance_to(h.global_position) < 72.0:
					e.global_position += (e.global_position - h.global_position).normalized() * 38.0
		AudioSynth.play_sfx("shield_block")
		return
	if actual <= 0.0:
		return

	KampaiJuice.add_trauma(0.36)
	KampaiJuice.request_flash(Color("#ef4444"), 0.12)
	AudioSynth.play_sfx("hurt")
	if is_instance_valid(h):
		_spawn_popup(h.global_position + Vector2(0, -22), "-%d HP" % int(actual), Color("#f87171"))
	_handle_player_hp_check(player_idx, "ถูก " + source_name + " โจมตี")

func _handle_player_hp_check(player_idx: int, cause: String) -> void:
	var p: Dictionary = GameState.get_player(player_idx)
	if float(p["hp"]) > 0.0:
		return
	if GameState.mode == "coop_rival":
		p["score"] = maxi(0, int(p["score"]) - 80)
		p["respawn_timer"] = 2.5
		if player_idx < _heroes.size() and is_instance_valid(_heroes[player_idx]):
			_spawn_popup(_heroes[player_idx].global_position + Vector2(0, -24), "-80 · เกิดใหม่ 2.5วิ", Color("#f87171"))
		GameState.toast_requested.emit("💥 P%d พลาดท่า! หัก -80 คะแนน (เกิดใหม่ใน 2.5 วิ)" % [player_idx + 1], "bad", "")
		GameState.hud_updated.emit()
		return
	if GameState.mode == "coop_team":
		p["downed"] = true
		p["revive_progress"] = 0.0
		var any_alive: bool = false
		for pl: Dictionary in GameState.players:
			if not bool(pl["downed"]):
				any_alive = true
		if any_alive:
			AudioSynth.play_sfx("player_down")
			GameState.toast_requested.emit("🆘 P%d ล้มลง! เดินเข้าวงเขียวเพื่อชุบ หรือเก็บลูกแก้วคำตอบถูก!" % [player_idx + 1], "bad", "")
			GameState.hud_updated.emit()
			return
		AudioSynth.stop_bgm(0.35)
		AudioSynth.play_sfx("gameover", 0.0)
		GameState.finish_round(false, "ทีมล้มลงทั้งคู่ (" + cause + ")")
		return
	AudioSynth.stop_bgm(0.35)
	AudioSynth.play_sfx("gameover", 0.0)
	GameState.finish_round(false, cause)

func _is_blocked_cell(world_pos: Vector2) -> bool:
	var c: Vector2i = wall_layer.local_to_map(wall_layer.to_local(world_pos))
	return wall_layer.get_cell_source_id(c) != -1

func _find_walkable_pos(desired: Vector2, fallback: Vector2) -> Vector2:
	var p := Vector2(clampf(desired.x, 76.0, GameState.ARENA_PX - 76.0), clampf(desired.y, 76.0, GameState.ARENA_PX - 76.0))
	if not _is_blocked_cell(p):
		return p
	for step_i: int in range(1, 6):
		var cand: Vector2 = p.lerp(fallback, float(step_i) * 0.18)
		if not _is_blocked_cell(cand):
			return cand
	return fallback

func _spawn_math_challenge() -> void:
	_active_q = GameState.pop_next_question(GameState.act_index + 1)
	if bool(_active_q.get("isRequeue", false)):
		var rq_hint: String = str(_active_q.get("hint", GameState.build_math_hint(_active_q)))
		GameState.toast_requested.emit("🔁 ทบทวนโจทย์เดิม! คำใบ้: " + rq_hint, "info", "")
	_orbs.clear()
	var center: Vector2 = _get_focus_center()
	var base_ang: float = GameState.math_rng.randf() * TAU
	var choices: Array = _active_q["choices"]
	var ans: int = int(_active_q["answer"])
	var radius: float = 135.0 if GameState.is_two_player() else 145.0
	for i: int in range(choices.size()):
		var ang: float = base_ang + float(i) * (TAU / 3.0)
		var raw_pos := Vector2(center.x + cos(ang) * radius, center.y + sin(ang) * radius)
		var orb := MathOrb.new()
		orb.setup(int(choices[i]), int(choices[i]) == ans, float(i) * 1.4)
		orb.position = _find_walkable_pos(raw_pos, center)
		orb.picked.connect(_on_math_orb_picked)
		world_root.add_child(orb)
		_orbs.append(orb)
	GameState.question_updated.emit(_active_q)

func _on_math_orb_picked(orb: MathOrb, picker_idx: int) -> void:
	if _active_q.is_empty():
		return
	var q := _active_q.duplicate()
	_active_q = {}
	for o: MathOrb in _orbs:
		if is_instance_valid(o):
			o.queue_free()
	_orbs.clear()
	GameState.question_updated.emit({})

	var p_idx: int = clampi(picker_idx, 0, GameState.players.size() - 1)
	var p: Dictionary = GameState.players[p_idx]
	var h: MathHero = _heroes[p_idx]
	var tag: String = ("P%d " % [p_idx + 1]) if GameState.is_two_player() else ""

	if orb.is_correct:
		p["correct"] = int(p["correct"]) + 1
		GameState.team_streak += 1
		GameState.best_streak = maxi(GameState.best_streak, GameState.team_streak)
		if GameState.team_streak >= 3:
			var f_dur: float = 12.0 if str(p["hero_id"]) == "chronomancer" else 8.0
			if GameState.mode == "coop_team":
				for pl: Dictionary in GameState.players:
					pl["fever_timer"] = maxf(float(pl["fever_timer"]), f_dur)
			else:
				p["fever_timer"] = maxf(float(p["fever_timer"]), f_dur)

		var base_pts: int = 200 if GameState.mode == "coop_rival" else 150
		var bonus: int = base_pts + mini(4, GameState.team_streak - 1) * 25
		GameState.add_score(p_idx, bonus)

		var heal_amt: float = 25.0 if (str(p["hero_id"]) == "alchemist" and GameState.mode == "coop_team") else 15.0
		if GameState.mode == "coop_team":
			for idx2: int in range(GameState.players.size()):
				var pl2: Dictionary = GameState.players[idx2]
				if bool(pl2["downed"]):
					_revive_player(idx2)
				else:
					pl2["hp"] = minf(float(pl2["max_hp"]), float(pl2["hp"]) + heal_amt)
		else:
			p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + heal_amt)

		# Rival mode: slow rival for 2.0s!
		if GameState.mode == "coop_rival" and GameState.players.size() >= 2:
			var rival_idx: int = 1 - p_idx
			GameState.players[rival_idx]["slow_debuff_timer"] = 2.0
			if rival_idx < _heroes.size() and is_instance_valid(_heroes[rival_idx]):
				_spawn_popup(_heroes[rival_idx].global_position + Vector2(0, -24), "❄️ โดนหน่วง 2 วิ!", Color("#38bdf8"))

		KampaiJuice.add_trauma(0.45)
		KampaiJuice.hit_stop(0.06, 0.08)
		KampaiJuice.request_flash(Color("#38bdf8"), 0.14)
		AudioSynth.duck_pulse(-6.5, 0.45)
		AudioSynth.play_sfx("fever" if GameState.team_streak == 3 else "math_ok", 0.02)
		var fever_tag: String = " 🔥 FEVER!" if float(p["fever_timer"]) > 0.0 else ""
		GameState.toast_requested.emit("✅ %sตอบถูก! %s (+%d & ฮีล +%d HP)%s" % [tag, str(q["explain"]), bonus, int(heal_amt), fever_tag], "good", str(q["answer"]))

		var blast_rad: float = 240.0 * (1.3 if str(p["hero_id"]) == "mage" else 1.0)
		var blast_centers: Array[Vector2] = []
		if GameState.mode == "coop_team":
			for hh: MathHero in _heroes:
				if is_instance_valid(hh) and hh.is_alive_active():
					blast_centers.append(hh.global_position)
		else:
			blast_centers.append(h.global_position)

		for c_pos: Vector2 in blast_centers:
			_spawn_ring(c_pos, blast_rad, Color("#38bdf8"))
		_spawn_popup(h.global_position + Vector2(0, -28), "%sSUPER MATH +%d!" % [tag, bonus], Color("#4ade80"))

		for e: ArenaEnemy in _enemies.duplicate():
			if not is_instance_valid(e) or not e.alive:
				continue
			for c_pos: Vector2 in blast_centers:
				if e.global_position.distance_to(c_pos) < blast_rad + 10.0:
					var dmg: float = 150.0 if e.is_boss else 9999.0
					_spawn_popup(e.global_position, str(int(dmg)), Color("#38bdf8"))
					e.take_damage(dmg, p_idx)
					break

		# Mage Arcane Echo + Arcane Nova mastery: extra piercing star bolts!
		if str(p["hero_id"]) == "mage":
			var an_lv: int = GameState.get_mastery_node_lv(p_idx, "arcane_nova")
			var bolt_n: int = 2 + an_lv * 2
			var near_e: ArenaEnemy = _find_nearest_from(h.global_position, 440.0)
			var b_ang: float = (near_e.global_position - h.global_position).angle() if near_e else 0.0
			for s_i: int in range(bolt_n):
				var sp := Sprite2D.new()
				sp.texture = PixelArt.get_tex("evo_bolt")
				sp.position = h.global_position
				sp.z_index = 8
				world_root.add_child(sp)
				var spread: float = (float(s_i) - float(bolt_n - 1) * 0.5) * 0.16
				_projectiles.append({
					"kind": "bolt", "owner": p_idx, "node": sp,
					"vel": Vector2.RIGHT.rotated(b_ang + spread) * 395.0,
					"dmg": 55.0 * GameState.get_damage_mult(p_idx, "signature"), "pierce": 3, "hit": [], "life": 1.3, "evo": true, "homing": true
				})
		_math_cd = 1.8
	else:
		p["wrong"] = int(p["wrong"]) + 1
		GameState.team_streak = 0
		p["fever_timer"] = 0.0
		AudioSynth.play_sfx("math_bad")
		p["hp"] = maxf(0.0, float(p["hp"]) - 12.0)
		if GameState.mode == "coop_rival":
			p["score"] = maxi(0, int(p["score"]) - 40)
		GameState.queue_mistake(q)
		var hint_txt: String = str(q.get("hint", GameState.build_math_hint(q)))
		var requeue_note: String = "" if GameState.is_competitive_mode() else " · จะวนกลับมาให้ทบทวน"
		KampaiJuice.add_trauma(0.35)
		KampaiJuice.request_flash(Color("#fb7185"), 0.12)
		GameState.toast_requested.emit("❌ %sชน %d (ที่ถูก: %s · %s) 💡 คำใบ้: %s%s" % [tag, orb.value, str(q["answer"]), str(q["explain"]), hint_txt, requeue_note], "bad", "")
		_spawn_popup(h.global_position + Vector2(0, -22), "-12 HP", Color("#f87171"))
		_handle_player_hp_check(p_idx, "ชนลูกแก้วคำตอบผิด (%d)" % orb.value)
		_math_cd = 2.4
	GameState.hud_updated.emit()

func _find_nearest_from(origin: Vector2, max_dist: float) -> ArenaEnemy:
	var best: ArenaEnemy = null
	var bd: float = max_dist
	for e: ArenaEnemy in _enemies:
		if not is_instance_valid(e) or not e.alive:
			continue
		var d: float = e.global_position.distance_to(origin)
		if d < bd:
			bd = d
			best = e
	return best

# ── 7 Distinct Class Signature Actions (v4.0) ──
func _spawn_arrow(idx: int, origin: Vector2, ang: float, dmg: float, pierce: int, is_crit: bool) -> void:
	var sp := Sprite2D.new()
	sp.texture = PixelArt.get_tex("arrow_bolt")
	sp.position = origin
	sp.rotation = ang
	sp.z_index = 9
	if is_crit:
		sp.modulate = Color("#fde047")
		sp.scale = Vector2(1.25, 1.25)
	world_root.add_child(sp)
	_projectiles.append({
		"kind": "bolt", "owner": idx, "node": sp, "vel": Vector2.RIGHT.rotated(ang) * 470.0,
		"dmg": dmg, "pierce": pierce, "hit": [], "life": 1.1, "evo": false, "crit": is_crit, "rotate_vel": true
	})

func _spawn_slash_arc(origin: Vector2, aim_ang: float, arc_rad: float, radius: float, col: Color) -> void:
	var poly := Polygon2D.new()
	var pts := PackedVector2Array()
	var segs: int = 16
	var half: float = arc_rad * 0.5
	var inner_r: float = radius * 0.42
	for i: int in range(segs + 1):
		var a: float = aim_ang - half + (arc_rad * float(i) / float(segs))
		pts.append(Vector2(cos(a), sin(a)) * radius)
	for i: int in range(segs, -1, -1):
		var a: float = aim_ang - half + (arc_rad * float(i) / float(segs))
		pts.append(Vector2(cos(a), sin(a)) * inner_r)
	poly.polygon = pts
	poly.color = col
	poly.position = origin
	poly.z_index = 11
	world_root.add_child(poly)
	var tw: Tween = poly.create_tween().set_parallel(true)
	poly.scale = Vector2(0.75, 0.75)
	tw.tween_property(poly, "scale", Vector2(1.08, 1.08), 0.16).set_ease(Tween.EASE_OUT)
	tw.tween_property(poly, "modulate:a", 0.0, 0.19)
	tw.chain().tween_callback(poly.queue_free)

func _update_signature_action(idx: int, hero: MathHero, delta: float) -> void:
	var p: Dictionary = GameState.players[idx]
	var cd_map: Dictionary = _cds[idx]
	var cd_mult: float = GameState.get_cooldown_mult(idx)
	var area_mult: float = float(p["area_mult"])
	var dmg_mult: float = GameState.get_damage_mult(idx, "signature")
	var action: String = str(p["sig_action"])

	cd_map["sig"] = float(cd_map["sig"]) - delta
	if float(cd_map["sig"]) > 0.0:
		return

	match action:
		"arcane_bolt":
			# Mage: Homing Magic Star Bolts + Split Star mastery
			var target: ArenaEnemy = _find_nearest_from(hero.global_position, 420.0)
			if target == null:
				cd_map["sig"] = 0.14
				return
			var hs_lv: int = GameState.get_mastery_node_lv(idx, "homing_surge")
			var split_lv: int = GameState.get_mastery_node_lv(idx, "split_star")
			var shots: int = 1 + hs_lv
			var base_a: float = (target.global_position - hero.global_position).angle()
			var dmg: float = 28.0 * dmg_mult
			hero.play_attack_lunge(Vector2.RIGHT.rotated(base_a))
			for s: int in range(shots):
				var spread: float = 0.0 if shots == 1 else (float(s) - float(shots - 1) * 0.5) * 0.22
				var sp := Sprite2D.new()
				sp.texture = PixelArt.get_tex("evo_bolt" if split_lv > 0 else "wand_bolt")
				sp.position = hero.global_position
				sp.z_index = 8
				world_root.add_child(sp)
				_projectiles.append({
					"kind": "bolt", "owner": idx, "node": sp, "vel": Vector2.RIGHT.rotated(base_a + spread) * 355.0,
					"dmg": dmg, "pierce": 1 + (1 if hs_lv >= 2 else 0), "hit": [], "life": 1.35, "evo": split_lv > 0,
					"homing": true, "homing_str": 4.2 + float(hs_lv) * 2.2, "split_lv": split_lv
				})
			AudioSynth.play_sfx("wand")
			cd_map["sig"] = 0.56 * cd_mult

		"sword_slash":
			# Knight: Sweeping Golden-Cyan Sword Slash Arc + Knockback + Parry Boss Shots
			var target: ArenaEnemy = _find_nearest_from(hero.global_position, 130.0)
			var wide_lv: int = GameState.get_mastery_node_lv(idx, "wide_arc")
			var parry_lv: int = GameState.get_mastery_node_lv(idx, "parry_slash")
			var aim_dir: Vector2 = (target.global_position - hero.global_position).normalized() if target else hero.get_facing_dir()
			var aim_ang: float = aim_dir.angle()
			var arc_rad: float = deg_to_rad(135.0 + float(wide_lv) * 24.0)
			var reach: float = (70.0 + float(wide_lv) * 14.0) * clampf(area_mult, 0.95, 1.25)
			var dmg: float = (34.0 + float(wide_lv) * 10.0) * dmg_mult
			hero.play_attack_lunge(aim_dir)
			_spawn_slash_arc(hero.global_position, aim_ang, arc_rad, reach, Color(0.98, 0.85, 0.22, 0.65))
			_spawn_slash_arc(hero.global_position, aim_ang, arc_rad * 0.82, reach * 0.82, Color(0.38, 0.85, 1.0, 0.55))
			AudioSynth.play_sfx("sword_slash")
			var hit_any: bool = false
			for e: ArenaEnemy in _enemies.duplicate():
				if not is_instance_valid(e) or not e.alive:
					continue
				var dv: Vector2 = e.global_position - hero.global_position
				if dv.length() <= reach + e.hit_radius:
					var diff: float = absf(wrapf(dv.angle() - aim_ang, -PI, PI))
					if diff <= arc_rad * 0.55:
						hit_any = true
						var kb: float = 32.0 + float(parry_lv) * 14.0
						e.global_position += dv.normalized() * kb
						_spawn_popup(e.global_position, str(int(dmg)), Color("#fde047"))
						e.take_damage(dmg, idx)
			if hit_any:
				AudioSynth.play_sfx("enemy_hit")
			# Vanguard Parry mastery: slash destroys enemy projectiles!
			if parry_lv > 0:
				for j: int in range(_enemy_shots.size() - 1, -1, -1):
					var sh: Dictionary = _enemy_shots[j]
					var shp: Sprite2D = sh["node"]
					if is_instance_valid(shp) and shp.global_position.distance_to(hero.global_position) <= reach + 16.0:
						_spawn_burst(shp.global_position, Color("#38bdf8"), 5)
						_spawn_popup(shp.global_position, "⚔️ PARRY!", Color("#38bdf8"))
						shp.queue_free()
						_enemy_shots.remove_at(j)
			cd_map["sig"] = 0.68 * cd_mult

		"bow_volley":
			# Ranger: Rapid Piercing Emerald Arrow Volley + Crit Eye mastery
			var target: ArenaEnemy = _find_nearest_from(hero.global_position, 440.0)
			if target == null:
				cd_map["sig"] = 0.14
				return
			var ma_lv: int = GameState.get_mastery_node_lv(idx, "multi_arrow")
			var crit_lv: int = GameState.get_mastery_node_lv(idx, "crit_eye")
			var arrows: int = 2 + ma_lv + (1 if ma_lv >= 2 else 0)
			var base_a: float = (target.global_position - hero.global_position).angle()
			hero.play_attack_lunge(Vector2.RIGHT.rotated(base_a))
			for i: int in range(arrows):
				var spread: float = (float(i) - float(arrows - 1) * 0.5) * 0.11
				var is_crit: bool = crit_lv > 0 and GameState.wave_rng.randf() < (0.25 * float(crit_lv))
				var dmg: float = 22.0 * dmg_mult * (1.8 if is_crit else 1.0)
				_spawn_arrow(idx, hero.global_position, base_a + spread, dmg, 2 + (1 if ma_lv >= 1 else 0), is_crit)
			AudioSynth.play_sfx("bow_shot")
			cd_map["sig"] = 0.54 * cd_mult

		"arc_cannon":
			# Inventor: Chain Lightning Arc Cannon + Dual Tesla Coil Turrets
			var first: ArenaEnemy = _find_nearest_from(hero.global_position, 360.0)
			if first == null:
				cd_map["sig"] = 0.18
				return
			var chain_lv: int = GameState.get_mastery_node_lv(idx, "arc_chain")
			var dual_lv: int = GameState.get_mastery_node_lv(idx, "dual_coil")
			var chains: int = 3 + chain_lv * 2
			var dmg: float = (28.0 + float(chain_lv) * 7.0) * dmg_mult
			hero.play_attack_lunge((first.global_position - hero.global_position).normalized())
			var line := Line2D.new()
			line.width = 3.5
			line.default_color = Color("#38bdf8")
			line.z_index = 11
			line.add_point(hero.global_position)
			var hit_list: Array[ArenaEnemy] = []
			var cur: ArenaEnemy = first
			for _c: int in range(chains):
				if cur == null or not is_instance_valid(cur):
					break
				hit_list.append(cur)
				line.add_point(cur.global_position)
				_spawn_popup(cur.global_position, str(int(dmg)), Color("#38bdf8"))
				var next_e: ArenaEnemy = null
				var nd: float = 185.0
				for cand: ArenaEnemy in _enemies:
					if is_instance_valid(cand) and cand.alive and not hit_list.has(cand):
						var d: float = cand.global_position.distance_to(cur.global_position)
						if d < nd:
							nd = d
							next_e = cand
				cur.take_damage(dmg, idx)
				cur = next_e
			world_root.add_child(line)
			var ltw: Tween = line.create_tween()
			ltw.tween_property(line, "modulate:a", 0.0, 0.22)
			ltw.chain().tween_callback(line.queue_free)
			AudioSynth.play_sfx("lightning")
			_lightning_casts[idx] += 1
			if _lightning_casts[idx] >= 3:
				_lightning_casts[idx] = 0
				_spawn_tesla_turret(idx, hero.global_position, 26.0 * dmg_mult, 5.0 + float(dual_lv) * 1.5, 1 + dual_lv)
			cd_map["sig"] = 1.05 * cd_mult

		"potion_flask":
			# Alchemist: Lobbed Parabolic Potion Flasks -> Acid/Healing Ground Pools
			var target: ArenaEnemy = _find_nearest_from(hero.global_position, 320.0)
			var mf_lv: int = GameState.get_mastery_node_lv(idx, "multi_flask")
			var wp_lv: int = GameState.get_mastery_node_lv(idx, "wide_pool")
			var hp_lv: int = GameState.get_mastery_node_lv(idx, "heal_pool")
			var count: int = 1 + mf_lv
			var base_pos: Vector2 = target.global_position if target else (hero.global_position + hero.get_facing_dir() * 90.0)
			hero.play_attack_lunge((base_pos - hero.global_position).normalized())
			for i: int in range(count):
				var off := Vector2.ZERO if i == 0 else Vector2(GameState.wave_rng.randf_range(-65.0, 65.0), GameState.wave_rng.randf_range(-65.0, 65.0))
				var dest: Vector2 = _find_walkable_pos(base_pos + off, hero.global_position)
				var sp := Sprite2D.new()
				sp.texture = PixelArt.get_tex("potion_flask")
				sp.position = hero.global_position
				sp.z_index = 10
				world_root.add_child(sp)
				_flasks.append({
					"owner": idx, "node": sp, "start": hero.global_position, "dest": dest,
					"t": 0.0, "dur": 0.42,
					"rad": (48.0 + float(wp_lv) * 14.0) * clampf(area_mult, 0.9, 1.35),
					"pool_dur": 3.2 + float(wp_lv) * 0.8,
					"dmg": 18.0 * dmg_mult, "heal_lv": hp_lv
				})
			AudioSynth.play_sfx("boomerang", 0.08)
			cd_map["sig"] = 1.15 * cd_mult

		"greatsword_cleave":
			# Berserker: Massive Fiery Greatsword Cleave (210° -> 360° Whirlwind) + Flame Wave
			var target: ArenaEnemy = _find_nearest_from(hero.global_position, 145.0)
			var ww_lv: int = GameState.get_mastery_node_lv(idx, "whirlwind")
			var fw_lv: int = GameState.get_mastery_node_lv(idx, "flame_wave")
			var aim_dir: Vector2 = (target.global_position - hero.global_position).normalized() if target else hero.get_facing_dir()
			var aim_ang: float = aim_dir.angle()
			var arc_rad: float = TAU if ww_lv >= 1 else deg_to_rad(210.0)
			var reach: float = 78.0 + float(ww_lv) * 14.0
			var dmg: float = 42.0 * dmg_mult
			hero.play_attack_lunge(aim_dir)
			_spawn_slash_arc(hero.global_position, aim_ang, arc_rad, reach, Color(0.96, 0.25, 0.25, 0.68))
			_spawn_slash_arc(hero.global_position, aim_ang, arc_rad * 0.85, reach * 0.78, Color(0.98, 0.60, 0.15, 0.58))
			AudioSynth.play_sfx("greatsword")
			var hit_any: bool = false
			for e: ArenaEnemy in _enemies.duplicate():
				if not is_instance_valid(e) or not e.alive:
					continue
				var dv: Vector2 = e.global_position - hero.global_position
				if dv.length() <= reach + e.hit_radius:
					var diff: float = absf(wrapf(dv.angle() - aim_ang, -PI, PI))
					if ww_lv >= 1 or diff <= arc_rad * 0.55:
						hit_any = true
						e.global_position += dv.normalized() * 20.0
						_spawn_popup(e.global_position, str(int(dmg)), Color("#fb7185"))
						e.take_damage(dmg, idx)
			if hit_any:
				AudioSynth.play_sfx("enemy_hit")
			if fw_lv > 0:
				for f_i: int in range(fw_lv):
					var sp := Sprite2D.new()
					sp.texture = PixelArt.get_tex("boss_shot")
					sp.modulate = Color("#fb923c")
					sp.position = hero.global_position
					sp.z_index = 9
					world_root.add_child(sp)
					var spr: float = (float(f_i) - float(fw_lv - 1) * 0.5) * 0.22
					_projectiles.append({
						"kind": "bolt", "owner": idx, "node": sp, "vel": Vector2.RIGHT.rotated(aim_ang + spr) * 330.0,
						"dmg": 28.0 * dmg_mult, "pierce": 3, "hit": [], "life": 0.9, "evo": true
					})
			cd_map["sig"] = 0.78 * cd_mult

		"chrono_pulse":
			# Chronomancer: Expanding Violet Clockwork Ring + Slow + Double Echo mastery
			var df_lv: int = GameState.get_mastery_node_lv(idx, "deep_freeze")
			var de_lv: int = GameState.get_mastery_node_lv(idx, "double_echo")
			var rad: float = 115.0 * area_mult
			var dmg: float = 30.0 * dmg_mult
			var slow_mult: float = 0.35 if df_lv >= 1 else 0.55
			var slow_dur: float = 3.5 if df_lv >= 1 else 2.5
			var center_p: Vector2 = hero.global_position
			hero.play_attack_lunge(hero.get_facing_dir())
			AudioSynth.play_sfx("chrono_tick")
			_detonate_chrono_ring(idx, center_p, rad, dmg, slow_dur, slow_mult, Color("#a855f7"))
			if de_lv > 0:
				var echo_tw: Tween = hero.create_tween()
				echo_tw.tween_interval(0.42)
				echo_tw.tween_callback(func() -> void:
					if GameState.is_active and not GameState.is_ended:
						AudioSynth.play_sfx("chrono_tick", 0.12)
						_detonate_chrono_ring(idx, center_p, rad * 1.15, dmg * (0.65 + float(de_lv) * 0.2), slow_dur, slow_mult, Color("#38bdf8"))
				)
			cd_map["sig"] = 1.12 * cd_mult

func _detonate_chrono_ring(idx: int, at: Vector2, rad: float, dmg: float, slow_dur: float, slow_mult: float, col: Color) -> void:
	_spawn_ring(at, rad, col)
	for e: ArenaEnemy in _enemies.duplicate():
		if is_instance_valid(e) and e.alive and e.global_position.distance_to(at) <= rad + e.hit_radius:
			e.apply_slow(slow_dur, slow_mult)
			_spawn_popup(e.global_position, str(int(dmg)), col)
			e.take_damage(dmg, idx)

func _update_flasks(delta: float) -> void:
	for i: int in range(_flasks.size() - 1, -1, -1):
		var f: Dictionary = _flasks[i]
		var sp: Sprite2D = f["node"]
		if not is_instance_valid(sp):
			_flasks.remove_at(i)
			continue
		f["t"] = float(f["t"]) + delta
		var prog: float = clampf(float(f["t"]) / maxf(0.05, float(f["dur"])), 0.0, 1.0)
		var base_p: Vector2 = (f["start"] as Vector2).lerp(f["dest"] as Vector2, prog)
		sp.position = base_p + Vector2(0.0, -sin(prog * PI) * 34.0)
		sp.rotation += 11.0 * delta
		if prog >= 1.0:
			AudioSynth.play_sfx("flask_break")
			_spawn_burst(f["dest"], Color("#4ade80"), 9)
			_create_acid_pool(int(f["owner"]), f["dest"], float(f["rad"]), float(f["pool_dur"]), float(f["dmg"]), int(f["heal_lv"]))
			sp.queue_free()
			_flasks.remove_at(i)

func _create_acid_pool(owner_idx: int, pos: Vector2, rad: float, dur: float, dmg: float, heal_lv: int) -> void:
	var poly := Polygon2D.new()
	var pts := PackedVector2Array()
	for k: int in range(20):
		var a: float = float(k) * (TAU / 20.0)
		pts.append(Vector2(cos(a), sin(a)) * rad)
	poly.polygon = pts
	poly.color = Color(0.20, 0.83, 0.45, 0.30)
	poly.position = pos
	poly.z_index = 2
	world_root.add_child(poly)
	_acid_pools.append({"owner": owner_idx, "node": poly, "pos": pos, "rad": rad, "life": dur, "tick": 0.1, "dmg": dmg, "heal_lv": heal_lv})

func _update_acid_pools(delta: float) -> void:
	for i: int in range(_acid_pools.size() - 1, -1, -1):
		var pool: Dictionary = _acid_pools[i]
		var poly: Polygon2D = pool["node"]
		if not is_instance_valid(poly):
			_acid_pools.remove_at(i)
			continue
		pool["life"] = float(pool["life"]) - delta
		pool["tick"] = float(pool["tick"]) - delta
		if float(pool["tick"]) <= 0.0:
			pool["tick"] = 0.45
			var pos: Vector2 = pool["pos"]
			var rad: float = float(pool["rad"])
			for e: ArenaEnemy in _enemies.duplicate():
				if is_instance_valid(e) and e.alive and e.global_position.distance_to(pos) <= rad + e.hit_radius:
					_spawn_popup(e.global_position, str(int(pool["dmg"])), Color("#4ade80"))
					e.take_damage(float(pool["dmg"]), int(pool["owner"]))
			# Botany Heal Pool: heals allies stepping inside!
			var h_lv: int = int(pool["heal_lv"])
			if h_lv > 0 or GameState.mode == "coop_team":
				for h_idx: int in range(_heroes.size()):
					var hh: MathHero = _heroes[h_idx]
					if is_instance_valid(hh) and hh.is_alive_active() and hh.global_position.distance_to(pos) <= rad:
						var pl: Dictionary = GameState.players[h_idx]
						if float(pl["hp"]) < float(pl["max_hp"]):
							var h_amt: float = 2.0 + float(h_lv) * 2.0
							pl["hp"] = minf(float(pl["max_hp"]), float(pl["hp"]) + h_amt)
		if float(pool["life"]) <= 0.5:
			poly.modulate.a = clampf(float(pool["life"]) / 0.5, 0.0, 1.0)
		if float(pool["life"]) <= 0.0:
			poly.queue_free()
			_acid_pools.remove_at(i)

# ── Real-Time Field Loot Drops (No Waiting for Level Up!) ──
func _maybe_drop_field_item(en: ArenaEnemy) -> void:
	if en.is_boss:
		_spawn_field_item("mastery_shard", en.global_position + Vector2(-18, 0))
		_spawn_field_item("potion_hp", en.global_position + Vector2(18, 0))
		return
	var active_count: int = 0
	for it: FieldItem in _field_items:
		if is_instance_valid(it):
			active_count += 1
	if active_count >= 10:
		return
	var is_elite: bool = en.enemy_type == "golem" or en.enemy_type == "knight"
	var drop_chance: float = 0.28 if is_elite else 0.14
	if GameState.wave_rng.randf() > drop_chance:
		return
	var r: float = GameState.wave_rng.randf()
	var kind: String = "potion_hp"
	if is_elite:
		if r < 0.34: kind = "mastery_shard"
		elif r < 0.56: kind = "potion_hp"
		elif r < 0.72: kind = "fury_orb"
		elif r < 0.84: kind = "magnet_all"
		elif r < 0.93: kind = "aegis_orb"
		else: kind = "math_bomb"
	else:
		if r < 0.32: kind = "potion_hp"
		elif r < 0.52: kind = "mastery_shard"
		elif r < 0.68: kind = "fury_orb"
		elif r < 0.82: kind = "magnet_all"
		elif r < 0.92: kind = "aegis_orb"
		else: kind = "math_bomb"
	_spawn_field_item(kind, en.global_position)

func _spawn_field_item(kind: String, pos: Vector2) -> void:
	var item := FieldItem.new()
	item.setup(kind, _heroes)
	item.position = _find_walkable_pos(pos, _get_focus_center())
	item.picked_up.connect(_on_field_item_picked)
	world_root.add_child(item)
	_field_items.append(item)

func _on_field_item_picked(item: FieldItem, picker_idx: int) -> void:
	_field_items.erase(item)
	GameState.items_collected += 1
	var p_idx: int = clampi(picker_idx, 0, GameState.players.size() - 1)
	var p: Dictionary = GameState.players[p_idx]
	var h: MathHero = _heroes[p_idx]
	var tag: String = ("P%d " % [p_idx + 1]) if GameState.is_two_player() else ""

	match item.item_kind:
		"potion_hp":
			p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 25.0)
			if GameState.mode == "coop_team":
				for idx2: int in range(GameState.players.size()):
					if idx2 != p_idx and not bool(GameState.players[idx2]["downed"]):
						GameState.players[idx2]["hp"] = minf(float(GameState.players[idx2]["max_hp"]), float(GameState.players[idx2]["hp"]) + 10.0)
			AudioSynth.play_sfx("item_pickup")
			_spawn_burst(h.global_position, Color("#fb7185"), 10)
			_spawn_popup(h.global_position + Vector2(0, -24), "🍖 +25 HP!", Color("#fb7185"))
		"magnet_all":
			AudioSynth.play_sfx("item_pickup")
			_spawn_ring(h.global_position, 140.0, Color("#38bdf8"))
			for g: XpGem in _gems:
				if is_instance_valid(g):
					g.global_position = g.global_position.lerp(h.global_position, 0.85)
			_spawn_popup(h.global_position + Vector2(0, -24), "🧲 ดูดเพชรทั้งจอ!", Color("#38bdf8"))
			GameState.toast_requested.emit("🧲 %sเก็บแม่เหล็ก! ดูดเพชร EXP ทั้งสนาม!" % tag, "info", "")
		"math_bomb":
			AudioSynth.duck_pulse(-6.0, 0.4)
			AudioSynth.play_sfx("bomb_blast")
			KampaiJuice.add_trauma(0.50)
			KampaiJuice.hit_stop(0.06, 0.08)
			KampaiJuice.request_flash(Color("#facc15"), 0.14)
			_spawn_ring(h.global_position, 290.0, Color("#facc15"))
			for e: ArenaEnemy in _enemies.duplicate():
				if is_instance_valid(e) and e.alive and e.global_position.distance_to(h.global_position) <= 300.0:
					var dmg: float = 160.0 if e.is_boss else 9999.0
					_spawn_popup(e.global_position, str(int(dmg)), Color("#facc15"))
					e.take_damage(dmg, p_idx)
			_spawn_popup(h.global_position + Vector2(0, -24), "💣 BOOM!", Color("#facc15"))
			GameState.toast_requested.emit("💣 %sเก็บระเบิดสมการ ล้างฝูงศัตรู!" % tag, "good", "")
		"fury_orb":
			p["fury_timer"] = maxf(float(p["fury_timer"]), 7.0)
			AudioSynth.play_sfx("item_pickup")
			_spawn_burst(h.global_position, Color("#fb923c"), 12)
			_spawn_popup(h.global_position + Vector2(0, -24), "⚡ FURY +40% 7วิ!", Color("#fb923c"))
		"aegis_orb":
			p["aegis_timer"] = maxf(float(p["aegis_timer"]), 4.0)
			AudioSynth.play_sfx("shield_block")
			_spawn_ring(h.global_position, 64.0, Color("#22d3ee"))
			_spawn_popup(h.global_position + Vector2(0, -24), "🛡️ AEGIS อมตะ 4วิ!", Color("#67e8f9"))
		"mastery_shard":
			var res: Dictionary = GameState.grant_mastery_shard(p_idx)
			AudioSynth.duck_pulse(-5.0, 0.4)
			AudioSynth.play_sfx("mastery_up", 0.02)
			_spawn_ring(h.global_position, 96.0, Color("#c084fc"))
			_spawn_popup(h.global_position + Vector2(0, -26), "🔮 " + str(res["label"]), Color("#e879f9"))
			GameState.toast_requested.emit("🔮 %sอัปมาสเตอรี่กลางสนาม: %s!" % [tag, str(res["label"])], "good", "")
	GameState.hud_updated.emit()

func _update_weapons_for(idx: int, hero: MathHero, delta: float) -> void:
	var p: Dictionary = GameState.players[idx]
	var cd_map: Dictionary = _cds[idx]
	var cd_mult: float = GameState.get_cooldown_mult(idx)
	var area_mult: float = float(p["area_mult"])

	# 1. Star Wand / Cosmic Barrage
	var w_lv: int = int(p["weapons"].get("wand", 0))
	if w_lv > 0:
		cd_map["wand"] = float(cd_map["wand"]) - delta
		if float(cd_map["wand"]) <= 0.0:
			var target: ArenaEnemy = _find_nearest_from(hero.global_position, 390.0)
			if target:
				var evo: bool = w_lv >= 6
				var base_ang: float = (target.global_position - hero.global_position).angle()
				var shots: int = 5 if evo else (4 if w_lv >= 5 else (3 if w_lv >= 4 else (2 if w_lv >= 2 else 1)))
				var dmg: float = (64.0 if evo else (16.0 + float(w_lv) * 7.0)) * GameState.get_damage_mult(idx, "wand")
				for s: int in range(shots):
					var spread: float = 0.0 if shots == 1 else (float(s) - float(shots - 1) * 0.5) * 0.14
					var ang: float = base_ang + spread
					var sp := Sprite2D.new()
					sp.texture = PixelArt.get_tex("evo_bolt" if evo else "wand_bolt")
					sp.position = hero.global_position
					sp.z_index = 8
					world_root.add_child(sp)
					_projectiles.append({
						"kind": "bolt", "owner": idx, "node": sp, "vel": Vector2.RIGHT.rotated(ang) * (410.0 if evo else 340.0),
						"dmg": dmg, "pierce": 4 if evo else (2 if w_lv >= 4 else 1), "hit": [], "life": 1.3, "evo": evo
					})
				AudioSynth.play_sfx("wand")
				cd_map["wand"] = (0.34 if evo else (0.50 if w_lv >= 3 else 0.64)) * cd_mult
			else:
				cd_map["wand"] = 0.14

	# 2. Orbiting Pi Orbs / Solar Halo
	var orb_lv: int = int(p["weapons"].get("orbs", 0))
	var pi_orbs: Array = _pi_orbs_by_p[idx]
	if orb_lv > 0 and not pi_orbs.is_empty():
		var evo2: bool = orb_lv >= 6
		var radius: float = (64.0 if evo2 else (46.0 if orb_lv < 3 else 56.0)) * clampf(area_mult, 0.9, 1.3)
		_orb_angles[idx] = fmod(_orb_angles[idx] + (5.2 if evo2 else (3.1 + float(orb_lv) * 0.35)) * delta, TAU)
		var dmg2: float = (48.0 if evo2 else (13.0 + float(orb_lv) * 5.0)) * GameState.get_damage_mult(idx, "orbs")
		for i: int in range(pi_orbs.size()):
			var sp2: Sprite2D = pi_orbs[i]
			if not is_instance_valid(sp2):
				continue
			var ang2: float = _orb_angles[idx] + float(i) * (TAU / float(pi_orbs.size()))
			sp2.position = hero.global_position + Vector2(cos(ang2), sin(ang2)) * radius
			for e: ArenaEnemy in _enemies.duplicate():
				if is_instance_valid(e) and e.alive and e.orb_cd <= 0.0:
					if e.global_position.distance_to(sp2.position) < e.hit_radius + (13.0 if evo2 else 10.0):
						e.orb_cd = 0.28 if evo2 else 0.36
						AudioSynth.play_sfx("orb_clang")
						_spawn_popup(e.global_position, str(int(dmg2)), Color("#fb923c") if evo2 else Color("#fde047"))
						e.take_damage(dmg2, idx)
						if evo2:
							_orb_hits[idx] += 1
							if _orb_hits[idx] >= 10:
								_orb_hits[idx] = 0
								p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 1.0)

	# 3. Chain Lightning / Tesla Storm (+ Inventor Tesla Coil Turret)
	var l_lv: int = int(p["weapons"].get("lightning", 0))
	if l_lv > 0:
		cd_map["lightning"] = float(cd_map["lightning"]) - delta
		if float(cd_map["lightning"]) <= 0.0:
			var first: ArenaEnemy = _find_nearest_from(hero.global_position, 340.0)
			if first:
				var evo3: bool = l_lv >= 6
				var chains: int = 8 if evo3 else (6 if l_lv >= 5 else (4 if l_lv >= 4 else (3 if l_lv >= 2 else 2)))
				var dmg3: float = (82.0 if evo3 else (22.0 + float(l_lv) * 9.0)) * GameState.get_damage_mult(idx, "lightning")
				var line := Line2D.new()
				line.width = 4.0 if evo3 else 3.0
				line.default_color = Color("#38bdf8") if evo3 else Color("#fde047")
				line.z_index = 11
				line.add_point(hero.global_position)
				var hit_list: Array[ArenaEnemy] = []
				var cur: ArenaEnemy = first
				for _c: int in range(chains):
					if cur == null or not is_instance_valid(cur):
						break
					hit_list.append(cur)
					line.add_point(cur.global_position)
					_spawn_popup(cur.global_position, str(int(dmg3)), Color("#38bdf8") if evo3 else Color("#fde047"))
					if evo3:
						for g: XpGem in _gems:
							if is_instance_valid(g) and g.global_position.distance_to(cur.global_position) < 90.0:
								g.global_position = g.global_position.lerp(hero.global_position, 0.55)
					var next_e: ArenaEnemy = null
					var nd: float = 175.0
					for cand: ArenaEnemy in _enemies:
						if is_instance_valid(cand) and cand.alive and not hit_list.has(cand):
							var d: float = cand.global_position.distance_to(cur.global_position)
							if d < nd:
								nd = d
								next_e = cand
					cur.take_damage(dmg3, idx)
					cur = next_e
				world_root.add_child(line)
				var ltw: Tween = line.create_tween()
				ltw.tween_property(line, "modulate:a", 0.0, 0.24)
				ltw.chain().tween_callback(line.queue_free)
				AudioSynth.play_sfx("lightning")

				if str(p["hero_id"]) == "inventor":
					_lightning_casts[idx] += 1
					if _lightning_casts[idx] >= 4:
						_lightning_casts[idx] = 0
						_spawn_tesla_turret(idx, hero.global_position, 24.0 * GameState.get_damage_mult(idx, "lightning"))

				cd_map["lightning"] = (1.15 if evo3 else (1.5 if l_lv >= 2 else 1.9)) * cd_mult
			else:
				cd_map["lightning"] = 0.24

	# 4. Boomerang Disc / Chrono Discs
	var b_lv: int = int(p["weapons"].get("boomerang", 0))
	if b_lv > 0:
		cd_map["boomerang"] = float(cd_map["boomerang"]) - delta
		if float(cd_map["boomerang"]) <= 0.0:
			var evo4: bool = b_lv >= 6
			var blades: int = 6 if evo4 else (4 if b_lv >= 5 else (3 if b_lv >= 4 else (2 if b_lv >= 2 else 1)))
			var near: ArenaEnemy = _find_nearest_from(hero.global_position, 360.0)
			var base_a: float = (near.global_position - hero.global_position).angle() if near else 0.0
			var dmg4: float = (72.0 if evo4 else (20.0 + float(b_lv) * 8.0)) * GameState.get_damage_mult(idx, "boomerang")
			for b: int in range(blades):
				var ang4: float = base_a + float(b) * (TAU / float(blades))
				var sp4 := Sprite2D.new()
				sp4.texture = PixelArt.get_tex("evo_disc" if evo4 else "boomerang")
				sp4.position = hero.global_position
				sp4.z_index = 9
				world_root.add_child(sp4)
				_projectiles.append({
					"kind": "boomerang", "owner": idx, "node": sp4, "dir": Vector2.RIGHT.rotated(ang4),
					"speed": 310.0 if evo4 else (250.0 + float(b_lv) * 20.0), "age": 0.0, "max_age": 1.6, "dmg": dmg4, "cd_map": {}, "evo": evo4
				})
			AudioSynth.play_sfx("boomerang")
			cd_map["boomerang"] = (1.55 if evo4 else 2.0) * cd_mult

	# 5. Nova Burst / Omega Nova
	var n_lv: int = int(p["weapons"].get("nova", 0))
	if n_lv > 0:
		cd_map["nova"] = float(cd_map["nova"]) - delta
		if float(cd_map["nova"]) <= 0.0:
			var evo5: bool = n_lv >= 6
			var rad: float = (230.0 if evo5 else (95.0 + float(n_lv) * 20.0)) * area_mult
			var dmg5: float = (95.0 if evo5 else (24.0 + float(n_lv) * 12.0)) * GameState.get_damage_mult(idx, "nova")
			AudioSynth.play_sfx("nova")
			_spawn_ring(hero.global_position, rad, Color("#f43f5e") if evo5 else Color("#fb923c"))
			if evo5:
				_spawn_ring(hero.global_position, rad * 0.65, Color("#fde047"))
			for e: ArenaEnemy in _enemies.duplicate():
				if is_instance_valid(e) and e.alive and e.global_position.distance_to(hero.global_position) <= rad + e.hit_radius:
					e.global_position += (e.global_position - hero.global_position).normalized() * (28.0 if evo5 else 18.0)
					_spawn_popup(e.global_position, str(int(dmg5)), Color("#f43f5e") if evo5 else Color("#fb923c"))
					e.take_damage(dmg5, idx)
			cd_map["nova"] = (1.85 if evo5 else (2.3 if n_lv >= 3 else 2.9)) * cd_mult

func _spawn_tesla_turret(owner_idx: int, pos: Vector2, dmg: float, life_sec: float = 5.0, max_count: int = 1) -> void:
	var owned: Array = []
	for t: Dictionary in _turrets:
		if int(t["owner"]) == owner_idx and is_instance_valid(t["node"]):
			owned.append(t)
	while owned.size() >= max_count:
		var old_t: Dictionary = owned.pop_front()
		if is_instance_valid(old_t["node"]):
			(old_t["node"] as Node).queue_free()
		_turrets.erase(old_t)
	var sp := Sprite2D.new()
	sp.texture = PixelArt.get_tex("tesla_coil")
	sp.position = pos
	sp.z_index = 5
	world_root.add_child(sp)
	_turrets.append({"owner": owner_idx, "node": sp, "life": life_sec, "cd": 0.25, "dmg": dmg})
	_spawn_popup(pos + Vector2(0, -18), "⚡ เสาเทสลา!", Color("#38bdf8"))

func _update_turrets(delta: float) -> void:
	for i: int in range(_turrets.size() - 1, -1, -1):
		var t: Dictionary = _turrets[i]
		var sp: Sprite2D = t["node"]
		if not is_instance_valid(sp):
			_turrets.remove_at(i)
			continue
		t["life"] = float(t["life"]) - delta
		t["cd"] = float(t["cd"]) - delta
		if float(t["cd"]) <= 0.0:
			var target: ArenaEnemy = _find_nearest_from(sp.global_position, 175.0)
			if target:
				t["cd"] = 0.62
				var owner_i: int = int(t["owner"])
				var line := Line2D.new()
				line.width = 2.5
				line.default_color = Color("#38bdf8")
				line.z_index = 11
				line.add_point(sp.global_position + Vector2(0, -6))
				line.add_point(target.global_position)
				world_root.add_child(line)
				var ltw: Tween = line.create_tween()
				ltw.tween_property(line, "modulate:a", 0.0, 0.18)
				ltw.chain().tween_callback(line.queue_free)
				AudioSynth.play_sfx("tesla")
				_spawn_popup(target.global_position, str(int(t["dmg"])), Color("#38bdf8"))
				target.take_damage(float(t["dmg"]), owner_i)
				if GameState.get_mastery_node_lv(owner_i, "coil_nova") >= 1:
					_spawn_ring(sp.global_position, 68.0, Color("#38bdf8"))
					for ne: ArenaEnemy in _enemies.duplicate():
						if is_instance_valid(ne) and ne.alive and ne != target and ne.global_position.distance_to(sp.global_position) <= 68.0:
							ne.take_damage(float(t["dmg"]) * 0.6, owner_i)
			else:
				t["cd"] = 0.2
		if float(t["life"]) <= 0.0:
			sp.queue_free()
			_turrets.remove_at(i)

func _update_projectiles(delta: float) -> void:
	for i: int in range(_projectiles.size() - 1, -1, -1):
		var p: Dictionary = _projectiles[i]
		var sp: Sprite2D = p["node"]
		var owner_idx: int = int(p.get("owner", 0))
		if not is_instance_valid(sp):
			_projectiles.remove_at(i)
			continue
		if p["kind"] == "bolt":
			var vel: Vector2 = p["vel"]
			if bool(p.get("homing", false)):
				var near_t: ArenaEnemy = _find_nearest_from(sp.position, 220.0)
				if near_t:
					var spd: float = vel.length()
					var desired: Vector2 = (near_t.global_position - sp.position).normalized() * spd
					vel = vel.lerp(desired, clampf(float(p.get("homing_str", 4.5)) * delta, 0.0, 0.35))
					p["vel"] = vel
			sp.position += vel * delta
			if bool(p.get("rotate_vel", false)):
				sp.rotation = vel.angle()
			p["life"] = float(p["life"]) - delta
			var hit_arr: Array = p["hit"]
			for e: ArenaEnemy in _enemies.duplicate():
				if is_instance_valid(e) and e.alive and not hit_arr.has(e):
					if e.global_position.distance_to(sp.position) < e.hit_radius + 8.0:
						hit_arr.append(e)
						AudioSynth.play_sfx("enemy_hit")
						var is_crit: bool = bool(p.get("crit", false))
						var pop_txt: String = ("💥 " + str(int(p["dmg"]))) if is_crit else str(int(p["dmg"]))
						var pop_col: Color = Color("#fde047") if is_crit else (Color("#f472b6") if bool(p.get("evo", false)) else Color("#38bdf8"))
						_spawn_popup(e.global_position, pop_txt, pop_col)
						e.take_damage(float(p["dmg"]), owner_idx)
						if bool(p.get("evo", false)) or is_crit:
							_spawn_burst(sp.position, pop_col, 5)
						# Mage Split Star mastery: spawn mini star shards on impact!
						var sp_lv: int = int(p.get("split_lv", 0))
						if sp_lv > 0:
							p["split_lv"] = 0
							var shard_n: int = 1 + sp_lv
							var base_a: float = vel.angle()
							for k: int in range(shard_n):
								var sh_sp := Sprite2D.new()
								sh_sp.texture = PixelArt.get_tex("wand_bolt")
								sh_sp.scale = Vector2(0.75, 0.75)
								sh_sp.position = sp.position
								sh_sp.z_index = 8
								world_root.add_child(sh_sp)
								var ang_off: float = (float(k) - float(shard_n - 1) * 0.5) * 0.65 + 0.35
								_projectiles.append({
									"kind": "bolt", "owner": owner_idx, "node": sh_sp,
									"vel": Vector2.RIGHT.rotated(base_a + ang_off) * 320.0,
									"dmg": float(p["dmg"]) * 0.55, "pierce": 1, "hit": [e], "life": 0.45, "evo": false
								})
						p["pierce"] = int(p["pierce"]) - 1
						if int(p["pierce"]) <= 0:
							p["life"] = 0.0
							break
			if float(p["life"]) <= 0.0:
				sp.queue_free()
				_projectiles.remove_at(i)
		else:
			p["age"] = float(p["age"]) + delta
			sp.rotation += 15.0 * delta
			var factor: float = 1.0 if float(p["age"]) < float(p["max_age"]) * 0.48 else -1.15
			sp.position += (p["dir"] as Vector2) * float(p["speed"]) * factor * delta
			var cd_map: Dictionary = p["cd_map"]
			for e: ArenaEnemy in _enemies.duplicate():
				if is_instance_valid(e) and e.alive:
					var eid: int = e.get_instance_id()
					var prev_t: float = float(cd_map.get(eid, -1.0))
					if float(p["age"]) - prev_t > 0.35 and e.global_position.distance_to(sp.position) < e.hit_radius + 14.0:
						cd_map[eid] = float(p["age"])
						AudioSynth.play_sfx("enemy_hit")
						_spawn_popup(e.global_position, str(int(p["dmg"])), Color("#22d3ee") if bool(p.get("evo", false)) else Color("#c084fc"))
						if bool(p.get("evo", false)):
							e.apply_slow(2.0)
						e.take_damage(float(p["dmg"]), owner_idx)
			if float(p["age"]) >= float(p["max_age"]):
				sp.queue_free()
				_projectiles.remove_at(i)

func _spawn_burst(at: Vector2, col: Color, amt: int) -> void:
	var p := CPUParticles2D.new()
	p.position = at
	p.texture = PixelArt.get_tex("spark")
	p.amount = amt
	p.one_shot = true
	p.explosiveness = 1.0
	p.lifetime = 0.42
	p.spread = 180.0
	p.initial_velocity_min = 40.0
	p.initial_velocity_max = 115.0
	p.color = col
	p.z_index = 10
	world_root.add_child(p)
	p.emitting = true
	var ptw: Tween = p.create_tween()
	ptw.tween_interval(0.55)
	ptw.tween_callback(p.queue_free)

func _spawn_ring(at: Vector2, max_rad: float, col: Color) -> void:
	var poly := Polygon2D.new()
	var pts := PackedVector2Array()
	for k: int in range(24):
		var a: float = float(k) * (TAU / 24.0)
		pts.append(Vector2(cos(a), sin(a)) * 12.0)
	poly.polygon = pts
	poly.color = Color(col.r, col.g, col.b, 0.38)
	poly.position = at
	poly.z_index = 7
	world_root.add_child(poly)
	var tw: Tween = poly.create_tween().set_parallel(true)
	var target_sc: float = max_rad / 12.0
	tw.tween_property(poly, "scale", Vector2(target_sc, target_sc), 0.36).set_ease(Tween.EASE_OUT)
	tw.tween_property(poly, "modulate:a", 0.0, 0.36)
	tw.chain().tween_callback(poly.queue_free)

func _spawn_popup(at: Vector2, text: String, col: Color) -> void:
	var lbl := Label.new()
	lbl.text = text
	lbl.position = at + Vector2(-16.0, -10.0)
	lbl.z_index = 14
	lbl.add_theme_font_override("font", THAI_FONT)
	lbl.add_theme_font_size_override("font_size", 11)
	lbl.add_theme_color_override("font_color", col)
	lbl.add_theme_color_override("font_outline_color", Color("#0f172a"))
	lbl.add_theme_constant_override("outline_size", 3)
	world_root.add_child(lbl)
	var tw: Tween = lbl.create_tween()
	tw.tween_property(lbl, "position:y", lbl.position.y - 18.0, 0.5)
	tw.parallel().tween_property(lbl, "modulate:a", 0.0, 0.3).set_delay(0.2)
	tw.chain().tween_callback(lbl.queue_free)

func _setup_juice_flash_overlay() -> void:
	var layer := CanvasLayer.new()
	layer.name = "FlashLayer"
	layer.layer = 90
	add_child(layer)

	_flash_rect = ColorRect.new()
	_flash_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_flash_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_flash_rect.color = Color(1.0, 1.0, 1.0, 0.0)
	_flash_rect.visible = false
	layer.add_child(_flash_rect)

	_flash_border = Panel.new()
	_flash_border.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_flash_border.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_flash_border.visible = false
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.0, 0.0, 0.0, 0.0)
	sb.border_width_left = 6
	sb.border_width_top = 6
	sb.border_width_right = 6
	sb.border_width_bottom = 6
	sb.border_color = Color.WHITE
	_flash_border.add_theme_stylebox_override("panel", sb)
	layer.add_child(_flash_border)

func _on_juice_flash(color: Color, duration: float, degraded: bool) -> void:
	if not is_instance_valid(_flash_rect) or not is_instance_valid(_flash_border):
		return
	if _flash_tw and _flash_tw.is_valid():
		_flash_tw.kill()
	var safe_dur: float = clampf(duration, 0.04, 0.4)
	if degraded:
		# WCAG 2.3.1 / reduce_flash: static gentle border tint, no full-screen strobe
		_flash_rect.visible = false
		var sb: StyleBoxFlat = _flash_border.get_theme_stylebox("panel") as StyleBoxFlat
		if sb != null:
			sb.border_color = Color(color.r, color.g, color.b, 0.40)
		_flash_border.modulate.a = 1.0
		_flash_border.visible = true
		_flash_tw = create_tween()
		_flash_tw.tween_property(_flash_border, "modulate:a", 0.0, safe_dur)
		_flash_tw.tween_callback(func() -> void:
			if is_instance_valid(_flash_border):
				_flash_border.visible = false
		)
	else:
		_flash_border.visible = false
		_flash_rect.color = Color(color.r, color.g, color.b, 0.26)
		_flash_rect.visible = true
		_flash_tw = create_tween()
		_flash_tw.tween_property(_flash_rect, "color:a", 0.0, safe_dur)
		_flash_tw.tween_callback(func() -> void:
			if is_instance_valid(_flash_rect):
				_flash_rect.visible = false
		)
