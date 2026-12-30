class_name AtmosphereDirector
extends RefCounted
## Math Survivors v8.1 Level-Atmosphere Director (applying level-atmosphere v1.9):
## Builds & drives per-biome focal landmarks (#01/#06/#52/#53), grounding shadows (#16),
## source-bound brazier flicker (#14/#23), shared wind + traveling gusts (#20-#23),
## localized pool ripples & mist/cinders (#18/#19/#24/#25), habitat critters with
## passerby reactions (#32/#33/#38/#39), world-state/hazard linked processes (#17/#28/#47/#51),
## and environmental soundscape zone/accent modulation (#43/#44/#46/#47).
## Strictly decorative: zero colliders, zero route changes, zero false collectible cues.

var _root: Node2D = null
var _map_id: String = "arcane_temple"
var _time: float = 0.0
var _event_boost: float = 0.0
var _gear_jolt: float = 0.0
var _plaza_center: Vector2 = Vector2(960.0, 960.0)
var _pool_centers: Array[Vector2] = []
var _wind_dir: Vector2 = Vector2(0.86, 0.51)

var _focal_rotator: Sprite2D = null
var _focal_pulse_node: Sprite2D = null
var _focal_base_alpha: float = 0.92
var _torches: Array[Dictionary] = []
var _sway_nodes: Array[Dictionary] = []
var _pool_fx: Array[Dictionary] = []
var _critters: Array[Dictionary] = []
var _story_count: int = 0

static func _node_root(name_str: String) -> Node:
	var ml: MainLoop = Engine.get_main_loop()
	if ml is SceneTree:
		return (ml as SceneTree).root.get_node_or_null(name_str)
	return null

func get_stats() -> Dictionary:
	return {
		"map_id": _map_id,
		"story_props": _story_count,
		"sway_nodes": _sway_nodes.size(),
		"pool_fx": _pool_fx.size(),
		"critters": _critters.size(),
		"torches": _torches.size(),
		"wind_dir": _wind_dir,
	}

func clear() -> void:
	if is_instance_valid(_root):
		_root.queue_free()
	_root = null
	_focal_rotator = null
	_focal_pulse_node = null
	_torches.clear()
	_sway_nodes.clear()
	_pool_fx.clear()
	_critters.clear()
	_pool_centers.clear()
	_story_count = 0
	_time = 0.0
	_event_boost = 0.0
	_gear_jolt = 0.0

func build(map_id: String, floor_layer: TileMapLayer, props_root: Node2D, layout: Dictionary) -> void:
	clear()
	_map_id = map_id
	_plaza_center = layout.get("plaza_center", Vector2(960.0, 960.0)) as Vector2
	var raw_pools: Array = layout.get("pool_world_centers", []) as Array
	for pv: Variant in raw_pools:
		if pv is Vector2:
			_pool_centers.append(pv as Vector2)

	var raw_torches: Array = layout.get("torch_entries", []) as Array
	for idx: int in range(raw_torches.size()):
		var td: Dictionary = raw_torches[idx] as Dictionary
		_torches.append({
			"pos": td.get("pos", Vector2.ZERO) as Vector2,
			"glow": td.get("glow", null),
			"torch": td.get("torch", null),
			"base_pos": td.get("torch_base", Vector2.ZERO) as Vector2,
			"phase": float(idx) * 1.37,
		})

	_root = Node2D.new()
	_root.name = "AtmosphereRoot"
	_root.y_sort_enabled = true
	props_root.add_child(_root)

	match map_id:
		"crystal_forest":
			_wind_dir = Vector2(0.82, 0.57).normalized()
		"lava_citadel":
			_wind_dir = Vector2(0.38, -0.92).normalized()
		"clockwork_glacier":
			_wind_dir = Vector2(-0.84, 0.54).normalized()
		_:
			_wind_dir = Vector2(0.92, -0.39).normalized()

	var rng := RandomNumberGenerator.new()
	rng.seed = 90810 + map_id.hash()

	_build_focal_landmark()
	_build_pool_surfaces_and_mist(rng)
	_build_storytelling_and_wind_flora(floor_layer, layout, rng)
	_build_habitat_critters(layout, rng)

func _add_shadow(pos: Vector2, scale_v: Vector2 = Vector2.ONE, alpha: float = 0.72) -> void:
	var sh := Sprite2D.new()
	sh.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	sh.texture = PixelArt.get_tex("prop_shadow")
	sh.position = pos
	sh.scale = scale_v
	sh.modulate = Color(1.0, 1.0, 1.0, alpha)
	sh.z_index = -1
	_root.add_child(sh)

func _build_focal_landmark() -> void:
	# Low-contrast inlaid central sanctuary landmark (#09/#52/#53), z=-1 so hero & Math Orbs pop!
	match _map_id:
		"crystal_forest":
			var sp := Sprite2D.new()
			sp.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
			sp.texture = PixelArt.get_tex("plaza_geode_ring")
			sp.position = _plaza_center
			sp.scale = Vector2(2.0, 2.0)
			sp.modulate = Color(1.0, 1.0, 1.0, 0.88)
			sp.z_index = -1
			_root.add_child(sp)
			_focal_pulse_node = sp
			_focal_base_alpha = 0.88
		"lava_citadel":
			var sp2 := Sprite2D.new()
			sp2.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
			sp2.texture = PixelArt.get_tex("plaza_foundry_ring")
			sp2.position = _plaza_center
			sp2.scale = Vector2(2.0, 2.0)
			sp2.modulate = Color(1.0, 1.0, 1.0, 0.90)
			sp2.z_index = -1
			_root.add_child(sp2)
			_focal_pulse_node = sp2
			_focal_base_alpha = 0.90
		"clockwork_glacier":
			# Sunken rotating brass gear beneath frosted horology dial (#52 visible construction!)
			var gear := Sprite2D.new()
			gear.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
			gear.texture = PixelArt.get_tex("clock_gear_inner")
			gear.position = _plaza_center
			gear.scale = Vector2(2.0, 2.0)
			gear.modulate = Color(1.0, 1.0, 1.0, 0.78)
			gear.z_index = -1
			_root.add_child(gear)
			_focal_rotator = gear

			var dial := Sprite2D.new()
			dial.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
			dial.texture = PixelArt.get_tex("plaza_clock_dial")
			dial.position = _plaza_center
			dial.scale = Vector2(2.0, 2.0)
			dial.modulate = Color(1.0, 1.0, 1.0, 0.88)
			dial.z_index = -1
			_root.add_child(dial)
			_focal_pulse_node = dial
			_focal_base_alpha = 0.88
		_:
			var ast := Sprite2D.new()
			ast.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
			ast.texture = PixelArt.get_tex("plaza_astrolabe")
			ast.position = _plaza_center
			ast.scale = Vector2(2.0, 2.0)
			ast.modulate = Color(1.0, 1.0, 1.0, 0.86)
			ast.z_index = -1
			_root.add_child(ast)
			# Stone floor astrolabe stays cardinally aligned (#52); its golden rune sheen breathes with Acts/Fever
			_focal_pulse_node = ast
			_focal_base_alpha = 0.86

func _build_pool_surfaces_and_mist(rng: RandomNumberGenerator) -> void:
	# Pool boundary ripples (#24/#25) + strictly localized low mist / cinders (#18/#19)
	var rip_col: Color
	var mist_col: Color
	var part_col: Color
	var part_grav: Vector2
	match _map_id:
		"crystal_forest":
			rip_col = Color(0.55, 0.98, 0.90, 0.42)
			mist_col = Color(0.32, 0.92, 0.82, 0.24)
			part_col = Color(0.45, 0.96, 0.86, 0.44)
			part_grav = _wind_dir * 12.0 + Vector2(0.0, -5.0)
		"lava_citadel":
			rip_col = Color(1.0, 0.72, 0.24, 0.56)
			mist_col = Color(0.98, 0.42, 0.14, 0.24)
			part_col = Color(1.0, 0.62, 0.18, 0.54)
			part_grav = _wind_dir * 20.0 + Vector2(0.0, -10.0)
		"clockwork_glacier":
			rip_col = Color(0.85, 0.97, 1.0, 0.40)
			mist_col = Color(0.82, 0.95, 1.0, 0.26)
			part_col = Color(0.88, 0.97, 1.0, 0.48)
			part_grav = _wind_dir * 18.0
		_:
			rip_col = Color(0.56, 0.78, 1.0, 0.40)
			mist_col = Color(0.44, 0.56, 0.95, 0.20)
			part_col = Color(0.98, 0.86, 0.42, 0.36)
			part_grav = _wind_dir * 9.0 + Vector2(0.0, -4.0)

	for idx: int in range(_pool_centers.size()):
		var pc: Vector2 = _pool_centers[idx]
		var rip := Sprite2D.new()
		rip.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		rip.texture = PixelArt.get_tex("pool_ripple")
		rip.position = pc
		rip.scale = Vector2(2.0, 2.0)
		rip.modulate = rip_col
		rip.z_index = -1
		_root.add_child(rip)

		var mist := Sprite2D.new()
		mist.texture = PixelArt.get_tex("mist_puff")
		mist.position = pc + Vector2(-8.0, -4.0)
		mist.scale = Vector2(2.2, 1.7)
		mist.modulate = mist_col
		mist.z_index = 2
		_root.add_child(mist)

		# Source-anchored airborne particles strictly from each pool hollow (#19)
		var em := CPUParticles2D.new()
		em.position = pc
		em.z_index = 3
		em.amount = 7
		em.lifetime = 3.2
		em.preprocess = 1.6
		em.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
		em.emission_rect_extents = Vector2(40.0, 36.0)
		em.texture = PixelArt.get_tex("spark")
		em.color = part_col
		em.gravity = part_grav
		em.scale_amount_min = 0.45
		em.scale_amount_max = 0.95
		em.initial_velocity_min = 4.0
		em.initial_velocity_max = 11.0
		_root.add_child(em)

		_pool_fx.append({
			"center": pc,
			"ripple": rip,
			"mist": mist,
			"emitter": em,
			"rip_base": rip_col,
			"mist_base": mist_col,
			"phase": float(idx) * 1.71 + rng.randf_range(0.0, 1.2),
		})

func _place_story_prop(key: String, world_p: Vector2, flip_x: bool = false, shadow_scale: Vector2 = Vector2.ONE, sway_stiffness: float = 0.0, z_idx: int = 0) -> Sprite2D:
	if shadow_scale != Vector2.ZERO:
		_add_shadow(world_p + Vector2(0.0, 6.0), shadow_scale, 0.62)
	var sp := Sprite2D.new()
	sp.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	sp.texture = PixelArt.get_tex(key)
	sp.position = world_p
	sp.flip_h = flip_x
	sp.z_index = z_idx
	_root.add_child(sp)
	_story_count += 1
	if sway_stiffness > 0.0:
		_sway_nodes.append({
			"node": sp,
			"base_pos": world_p,
			"amp": sway_stiffness,
			"phase": world_p.x * 0.017 + world_p.y * 0.023,
		})
	return sp

func _build_storytelling_and_wind_flora(floor_layer: TileMapLayer, layout: Dictionary, rng: RandomNumberGenerator) -> void:
	# Asymmetric, purposeful clusters tucked beside plaza corners, pillars & pool alcoves (#01/#06/#12/#50)
	var mid: int = 40
	var c2w := func(cx: int, cy: int) -> Vector2:
		return floor_layer.map_to_local(Vector2i(cx, cy))

	var pillar_pts: Array = layout.get("pillar_world_positions", []) as Array

	match _map_id:
		"arcane_temple":
			# 3 Interrupted star-scholar stations (lectern + open grimoire + chalk slates #01/#06)
			_place_story_prop("lectern_scrolls", c2w.call(mid - 6, mid - 3) + Vector2(-4, -2), false, Vector2(0.95, 0.85))
			_place_story_prop("scholar_slates", c2w.call(mid - 5, mid - 4) + Vector2(2, 4), false, Vector2(0.7, 0.6), 0.0, -1)

			_place_story_prop("lectern_scrolls", c2w.call(mid + 5, mid + 2) + Vector2(4, -2), true, Vector2(0.95, 0.85))
			_place_story_prop("scholar_slates", c2w.call(mid + 4, mid + 4) + Vector2(-2, 2), true, Vector2(0.7, 0.6), 0.0, -1)

			_place_story_prop("lectern_scrolls", c2w.call(mid - 5, mid + 4) + Vector2(-2, -2), false, Vector2(0.9, 0.8))

			# Sheltered corner parchment & dust accumulation (#50 — never on swept central cross!)
			for dc: Vector2i in [
				Vector2i(mid - 8, mid - 7), Vector2i(mid + 7, mid - 8),
				Vector2i(mid - 9, mid + 7), Vector2i(mid + 8, mid + 8),
				Vector2i(mid - 16, mid - 10), Vector2i(mid + 15, mid + 10),
			]:
				_place_story_prop("corner_debris_arcane", c2w.call(dc.x, dc.y), rng.randf() < 0.5, Vector2.ZERO, 0.0, -1)

			# Wind-swaying Royal Arcane banners framing N/S sanctuary gates cleanly inside 1280x720 camera (#20/#22)
			for bc: Vector2i in [
				Vector2i(mid - 3, mid - 6), Vector2i(mid + 2, mid - 6),
				Vector2i(mid - 3, mid + 5), Vector2i(mid + 2, mid + 5),
			]:
				_place_story_prop("banner_arcane", c2w.call(bc.x, bc.y) + Vector2(0, -4), false, Vector2(0.55, 0.5), 0.13)

		"crystal_forest":
			# 3 Explorer crystal-survey stations (#01/#06 — visible crystal load & rested prism lantern)
			_place_story_prop("crystal_crate", c2w.call(mid - 6, mid - 3) + Vector2(-2, 0), false, Vector2(0.95, 0.8))
			_place_story_prop("crystal_crate", c2w.call(mid + 5, mid + 3) + Vector2(2, 0), true, Vector2(0.95, 0.8))
			_place_story_prop("crystal_crate", c2w.call(mid + 4, mid - 6) + Vector2(0, 0), false, Vector2(0.9, 0.75))

			# Organic fern clusters along sanctuary verges & pool banks (bend to traveling gust wave #21/#23!)
			for fc: Vector2i in [
				Vector2i(mid - 7, mid - 4), Vector2i(mid - 8, mid - 3), Vector2i(mid - 6, mid + 4),
				Vector2i(mid + 6, mid - 4), Vector2i(mid + 7, mid - 3), Vector2i(mid + 6, mid + 4),
				Vector2i(mid - 4, mid - 7), Vector2i(mid + 3, mid - 7), Vector2i(mid - 4, mid + 7), Vector2i(mid + 4, mid + 6),
				Vector2i(mid - 11, mid - 11), Vector2i(mid + 10, mid - 11), Vector2i(mid - 11, mid + 10), Vector2i(mid + 10, mid + 10),
				Vector2i(mid - 8, mid + 8), Vector2i(mid + 8, mid - 8),
			]:
				var fsp: Sprite2D = _place_story_prop("crystal_fern", c2w.call(fc.x, fc.y) + Vector2(rng.randf_range(-3.0, 3.0), rng.randf_range(-2.0, 2.0)), rng.randf() < 0.5, Vector2(0.65, 0.5), 0.16, -1)
				fsp.scale = Vector2.ONE * rng.randf_range(0.88, 1.12)

		"lava_citadel":
			# 3 Evacuated Obsidian Foundry workbenches (anvil + hot quenched ingot + sheltered slag #01/#06/#50)
			_place_story_prop("forge_anvil", c2w.call(mid - 6, mid - 3) + Vector2(-2, 0), false, Vector2(1.0, 0.85))
			_place_story_prop("slag_pile", c2w.call(mid - 7, mid - 4) + Vector2(0, 3), false, Vector2(0.85, 0.7), 0.0, -1)

			_place_story_prop("forge_anvil", c2w.call(mid + 5, mid + 3) + Vector2(2, 0), true, Vector2(1.0, 0.85))
			_place_story_prop("slag_pile", c2w.call(mid + 6, mid + 4) + Vector2(0, 3), true, Vector2(0.85, 0.7), 0.0, -1)

			_place_story_prop("forge_anvil", c2w.call(mid - 5, mid + 5), false, Vector2(0.95, 0.8))
			for sc: Vector2i in [
				Vector2i(mid + 6, mid - 6), Vector2i(mid - 10, mid - 12),
				Vector2i(mid + 9, mid - 12), Vector2i(mid - 10, mid + 11), Vector2i(mid + 9, mid + 11),
			]:
				_place_story_prop("slag_pile", c2w.call(sc.x, sc.y), rng.randf() < 0.5, Vector2(0.85, 0.65), 0.0, -1)

		"clockwork_glacier":
			# Warm brass expedition lanterns (#14 visible warm source against cool glacier)
			for lc: Vector2i in [
				Vector2i(mid - 6, mid - 3), Vector2i(mid + 5, mid - 3),
				Vector2i(mid - 6, mid + 2), Vector2i(mid + 5, mid + 2),
			]:
				var lp: Vector2 = c2w.call(lc.x, lc.y)
				_place_story_prop("ice_lantern", lp + Vector2(0, -4), false, Vector2(0.65, 0.55))
				var lg := Sprite2D.new()
				lg.texture = BiomeBuilder.get_torch_glow_tex()
				lg.modulate = Color(1.0, 0.84, 0.45, 0.62)
				lg.position = lp
				lg.scale = Vector2(0.75, 0.75)
				lg.z_index = -1
				_root.add_child(lg)
				_torches.append({"pos": lp, "glow": lg, "torch": null, "base_pos": lp, "phase": lp.x * 0.03})

			# Wind-sculpted leeward snow drifts tucked on the downwind (-X, +Y) side of pillars (#20/#50!)
			for pp_v: Variant in pillar_pts:
				if pp_v is Vector2:
					var pp: Vector2 = pp_v as Vector2
					_place_story_prop("snow_drift", pp + Vector2(-10.0, 8.0), false, Vector2.ZERO, 0.0, -1)

			# Arctic expedition banners whipping cleanly inside the 1280x720 sanctuary view (#20/#22)
			for gbc: Vector2i in [
				Vector2i(mid - 3, mid - 6), Vector2i(mid + 2, mid - 6),
				Vector2i(mid - 3, mid + 5), Vector2i(mid + 2, mid + 5),
			]:
				_place_story_prop("banner_glacier", c2w.call(gbc.x, gbc.y) + Vector2(0, -4), true, Vector2(0.55, 0.5), 0.17)

func _build_habitat_critters(_layout: Dictionary, rng: RandomNumberGenerator) -> void:
	# Habitat-bound critters (#32/#33/#39) — half on inner sanctuary lamps/lanters (visible on frame 1!)
	# and half around outer biome pools so habitat life greets the player both at entry and on exploration.
	var prefix: String = "critter_moth"
	var anchors: Array[Vector2] = []
	var tint := Color(1.0, 0.96, 0.84, 0.86)
	var orbit_rad: float = 16.0

	# Collect sanctuary torches sorted closest-to-plaza first so inner lamps always get habitat critters!
	var inner_torches: Array[Vector2] = []
	var outer_torches: Array[Vector2] = []
	for td: Dictionary in _torches:
		var tp: Vector2 = td["pos"] as Vector2
		if tp.distance_to(_plaza_center) <= 320.0:
			inner_torches.append(tp)
		else:
			outer_torches.append(tp)

	match _map_id:
		"crystal_forest":
			prefix = "critter_firefly"
			tint = Color(0.76, 1.0, 0.92, 0.90)
			orbit_rad = 24.0
			for tp_c: Vector2 in inner_torches:
				anchors.append(tp_c)
			for p: Vector2 in _pool_centers:
				anchors.append(p + Vector2(-28.0, -24.0))
				anchors.append(p + Vector2(28.0, 22.0))
		"lava_citadel":
			prefix = "critter_ember"
			tint = Color(1.0, 0.82, 0.48, 0.88)
			orbit_rad = 22.0
			for tp_l: Vector2 in inner_torches:
				anchors.append(tp_l)
			for p2: Vector2 in _pool_centers:
				anchors.append(p2 + Vector2(-22.0, 18.0))
				anchors.append(p2 + Vector2(24.0, -18.0))
		"clockwork_glacier":
			prefix = "critter_wisp"
			tint = Color(0.86, 0.97, 1.0, 0.86)
			orbit_rad = 18.0
			for tp_g: Vector2 in inner_torches:
				anchors.append(tp_g)
			for p3: Vector2 in _pool_centers:
				anchors.append(p3 + Vector2(22.0, -20.0))
		_:
			prefix = "critter_moth"
			tint = Color(1.0, 0.95, 0.78, 0.88)
			orbit_rad = 16.0
			for tp_a: Vector2 in inner_torches:
				anchors.append(tp_a)
			for i_o: int in range(mini(6, outer_torches.size())):
				anchors.append(outer_torches[i_o])

	var max_critters: int = mini(16, anchors.size())
	var sf: SpriteFrames = PixelArt.make_frames({"fly": [prefix + "_0", prefix + "_1"]}, 8.0)
	for i: int in range(max_critters):
		var home: Vector2 = anchors[i]
		var sp := AnimatedSprite2D.new()
		sp.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		sp.sprite_frames = sf
		sp.play("fly")
		sp.frame = i % 2
		sp.position = home + Vector2(rng.randf_range(-orbit_rad, orbit_rad), rng.randf_range(-orbit_rad, orbit_rad))
		sp.modulate = tint
		sp.z_index = 2
		_root.add_child(sp)
		_critters.append({
			"node": sp,
			"home": home,
			"pos": sp.position,
			"scare_vel": Vector2.ZERO,
			"scare_cd": 0.0,
			"phase": rng.randf_range(0.0, TAU),
			"speed": rng.randf_range(1.25, 2.15),
			"rad": orbit_rad * rng.randf_range(0.7, 1.25),
			"base_tint": tint,
		})

func pulse_biome_event(event_kind: String, world_pos: Vector2) -> void:
	# Linked processes (#28/#38/#51): world events visibly ripple through the environment!
	_event_boost = maxf(_event_boost, 1.0)
	if event_kind == "frost_pulse" and _map_id == "clockwork_glacier":
		_gear_jolt = 0.42
	elif event_kind == "speed_pad" and _map_id == "crystal_forest":
		for c: Dictionary in _critters:
			var cp: Vector2 = c["pos"] as Vector2
			if cp.distance_to(world_pos) < 220.0:
				var away: Vector2 = (cp - world_pos).normalized()
				if away.length_squared() < 0.01:
					away = Vector2.RIGHT
				c["scare_vel"] = away * 64.0
				c["scare_cd"] = 1.0
	elif event_kind == "boss_spawn":
		for c2: Dictionary in _critters:
			var cp2: Vector2 = c2["pos"] as Vector2
			var away2: Vector2 = (cp2 - _plaza_center).normalized()
			if away2.length_squared() < 0.01:
				away2 = Vector2.UP
			c2["scare_vel"] = away2 * 52.0
			c2["scare_cd"] = 1.8

func update_world(
	delta: float,
	act_idx: int,
	any_fever: bool,
	boss_active: bool,
	boss_p2: bool,
	heroes: Array,
	floor_layer: TileMapLayer
) -> void:
	if not is_instance_valid(_root):
		return
	var kj: Node = _node_root("KampaiJuice")
	var reduce_flash: bool = bool(kj.get("reduce_flash")) if kj != null else false
	var reduce_shake: bool = bool(kj.get("reduce_shake")) if kj != null else false
	var reduce_motion: bool = reduce_shake or reduce_flash
	_time += delta
	_event_boost = maxf(0.0, _event_boost - delta * 0.72)

	var intensity: float = clampf(float(act_idx) * 0.25 + (0.35 if any_fever else 0.0) + (0.28 if boss_active else 0.0) + (0.22 if boss_p2 else 0.0), 0.0, 1.0)

	# 1. Focal Landmark Rotation & Pulse (#52 + #38/#51)
	if is_instance_valid(_focal_rotator) and not reduce_motion:
		var rot_spd: float = (0.14 if _map_id == "clockwork_glacier" else 0.045) * (1.0 + intensity * 0.85)
		if _gear_jolt > 0.0:
			var step_j: float = minf(_gear_jolt, delta * 2.4)
			_gear_jolt -= step_j
			_focal_rotator.rotation += step_j * 1.4
		else:
			_focal_rotator.rotation += delta * rot_spd
	if is_instance_valid(_focal_pulse_node):
		var pulse_a: float = _focal_base_alpha + (sin(_time * 2.4) * 0.06 if not reduce_motion else 0.0) + _event_boost * 0.10
		_focal_pulse_node.modulate.a = clampf(pulse_a, 0.55, 1.0)

	# 2. Subtle Act/Mood Daylight Clock Tint on Floor (#17 — max <= 7% shift so reserved gameplay cues stay crisp!)
	if is_instance_valid(floor_layer) and not reduce_flash:
		var target_tint := Color(1.0, 1.0, 1.0, 1.0)
		if boss_p2 or any_fever:
			match _map_id:
				"crystal_forest": target_tint = Color(0.95, 1.02, 1.01, 1.0)
				"lava_citadel": target_tint = Color(1.04, 0.94, 0.92, 1.0)
				"clockwork_glacier": target_tint = Color(0.93, 0.98, 1.05, 1.0)
				_: target_tint = Color(0.98, 0.95, 1.04, 1.0)
		elif act_idx >= 2:
			target_tint = Color(0.96, 0.95, 1.01, 1.0)
		elif act_idx == 1:
			target_tint = Color(0.98, 0.98, 1.0, 1.0)
		floor_layer.modulate = floor_layer.modulate.lerp(target_tint, clampf(delta * 1.6, 0.0, 1.0))

	# 3. Source-Bound Brazier Flicker + Traveling Wind Lean (#14/#20/#21/#23)
	var gust_speed: float = 1.9 + _event_boost * 1.6
	for td: Dictionary in _torches:
		var pos: Vector2 = td["pos"] as Vector2
		var ph: float = float(td["phase"])
		var gust: float = sin(pos.dot(_wind_dir) * 0.0085 - _time * gust_speed)
		var gsp: Sprite2D = td["glow"] as Sprite2D
		if is_instance_valid(gsp):
			if reduce_motion:
				gsp.scale = Vector2.ONE
			else:
				var flick: float = 0.94 + sin(_time * 7.2 + ph) * 0.055 + sin(_time * 13.7 + ph * 1.9) * 0.025 + _event_boost * 0.14
				gsp.scale = Vector2(flick, flick)
		var tsp: AnimatedSprite2D = td["torch"] as AnimatedSprite2D
		if is_instance_valid(tsp) and not reduce_motion:
			tsp.rotation = clampf((gust * 0.045 + _event_boost * 0.05) * signf(_wind_dir.x if absf(_wind_dir.x) > 0.1 else 1.0), -0.10, 0.10)

	# 4. Traveling Gust Wave Across Banners & Ferns (#20/#21/#22/#23)
	if not reduce_motion:
		for sw: Dictionary in _sway_nodes:
			var sn: Sprite2D = sw["node"] as Sprite2D
			if not is_instance_valid(sn):
				continue
			var bp: Vector2 = sw["base_pos"] as Vector2
			var amp: float = float(sw["amp"])
			var ph2: float = float(sw["phase"])
			var wave: float = sin(bp.dot(_wind_dir) * 0.011 - _time * gust_speed)
			var local_sway: float = sin(_time * 2.6 + ph2) * 0.35
			var gust_mul: float = 1.0 + _event_boost * 0.85
			sn.skew = clampf((wave * 0.65 + local_sway) * amp * gust_mul, -0.26, 0.26)

	# 5. Localized Pool Ripples & Drifting Mist (#18/#24/#25)
	for pf: Dictionary in _pool_fx:
		var ph3: float = float(pf["phase"])
		var pc: Vector2 = pf["center"] as Vector2
		var rip: Sprite2D = pf["ripple"] as Sprite2D
		var mist: Sprite2D = pf["mist"] as Sprite2D
		var rbase: Color = pf["rip_base"] as Color
		var mbase: Color = pf["mist_base"] as Color
		if is_instance_valid(rip):
			if not reduce_motion:
				rip.position = pc + Vector2(sin(_time * 1.15 + ph3) * 2.0, cos(_time * 0.92 + ph3) * 1.5)
				rip.modulate.a = clampf(rbase.a + sin(_time * 2.2 + ph3) * 0.10 + _event_boost * 0.16, 0.18, 0.85)
		if is_instance_valid(mist):
			if not reduce_motion:
				mist.position = pc + _wind_dir * (sin(_time * 0.65 + ph3) * 10.0) + Vector2(0.0, -4.0)
				mist.modulate.a = clampf(mbase.a + sin(_time * 1.1 + ph3) * 0.06 + _event_boost * 0.10, 0.08, 0.44)

	# 6. Habitat Critters: Orbit + Non-Blocking Passerby Reaction (#32/#39/#51)
	for c: Dictionary in _critters:
		var cn: AnimatedSprite2D = c["node"] as AnimatedSprite2D
		if not is_instance_valid(cn):
			continue
		var pos_c: Vector2 = c["pos"] as Vector2
		var home_c: Vector2 = c["home"] as Vector2
		var sc_vel: Vector2 = c["scare_vel"] as Vector2
		var sc_cd: float = maxf(0.0, float(c["scare_cd"]) - delta)

		if sc_cd <= 0.0:
			for h_var: Variant in heroes:
				if h_var is Node2D and is_instance_valid(h_var):
					var hp: Vector2 = (h_var as Node2D).global_position
					var d_h: float = pos_c.distance_to(hp)
					if d_h < 58.0 and d_h > 0.5:
						sc_vel = (pos_c - hp).normalized() * 68.0
						sc_cd = 1.4
						break

		var ph_c: float = float(c["phase"]) + _time * float(c["speed"])
		var rad_c: float = float(c["rad"]) * (1.25 if boss_active else 1.0)
		var target_c: Vector2 = home_c + Vector2(cos(ph_c) * rad_c, sin(ph_c * 1.65) * rad_c * 0.62)
		if reduce_motion:
			target_c = home_c + Vector2(cos(float(c["phase"])) * rad_c * 0.5, sin(float(c["phase"])) * rad_c * 0.35)

		sc_vel = sc_vel.lerp(Vector2.ZERO, clampf(delta * 3.4, 0.0, 1.0))
		pos_c = pos_c.lerp(target_c, clampf(delta * 2.1, 0.0, 1.0)) + sc_vel * delta
		c["pos"] = pos_c
		c["scare_vel"] = sc_vel
		c["scare_cd"] = sc_cd
		cn.position = pos_c
		cn.flip_h = (target_c.x + sc_vel.x) < pos_c.x
		var bt: Color = c["base_tint"] as Color
		cn.modulate.a = clampf(bt.a * (0.72 + 0.28 * sin(_time * 4.5 + ph_c)) + (_event_boost * 0.15), 0.35, 0.96)

	# 7. Spatial Soundscape & Irregular Local Accents (#43/#44/#46/#47)
	var focus: Vector2 = _plaza_center
	var alive_n: int = 0
	var acc_p := Vector2.ZERO
	for h2_var: Variant in heroes:
		if h2_var is Node2D and is_instance_valid(h2_var):
			acc_p += (h2_var as Node2D).global_position
			alive_n += 1
	if alive_n > 0:
		focus = acc_p / float(alive_n)

	var plaza_prox: float = clampf(1.0 - focus.distance_to(_plaza_center) / 340.0, 0.0, 1.0)
	var min_pool_d: float = 9999.0
	for pv2: Vector2 in _pool_centers:
		min_pool_d = minf(min_pool_d, focus.distance_to(pv2))
	var pool_prox: float = clampf(1.0 - min_pool_d / 320.0, 0.0, 1.0)
	var synth: Node = _node_root("AudioSynth")
	if synth != null:
		synth.call("update_atmosphere_audio", delta, _map_id, plaza_prox, pool_prox, clampf(intensity + _event_boost * 0.35, 0.0, 1.0))
