class_name BiomeParallax
extends Node2D
## 7-layer Agent Sprite Forge Hi-bit parallax backdrop:
## static ordered-dither sky (single sun, zero horizontal sun tiling),
## periodic clouds, far ridge, iconic biome landmark, mid ridge/trees,
## 4 stylized track strips, periodic foreground apron, and pooled ambient particles.
## Respects KampaiJuice.reduce_flash & reduce_shake automatically.

const BIOME_ORDER: Array[String] = [
	"windmill_meadow",
	"luminous_mushroom",
	"sun_pyramid",
	"crystal_glacier",
	"molten_caldera",
	"starlight_cosmos",
]

const BIOME_TINTS: Dictionary = {
	"windmill_meadow": Color("#38bdf8"),
	"luminous_mushroom": Color("#6366f1"),
	"sun_pyramid": Color("#f59e0b"),
	"crystal_glacier": Color("#7dd3fc"),
	"molten_caldera": Color("#ef4444"),
	"starlight_cosmos": Color("#a855f7"),
}

const PARTICLE_COLORS: Dictionary = {
	"windmill_meadow": Color("#fef9c3"),
	"luminous_mushroom": Color("#2dd4bf"),
	"sun_pyramid": Color("#fde68a"),
	"crystal_glacier": Color("#e0f2fe"),
	"molten_caldera": Color("#fb923c"),
	"starlight_cosmos": Color("#fde047"),
}

const LAYER_KEYS: Array[String] = ["sky", "clouds", "far", "mid", "fg", "landmark", "track"]
const PARALLAX_SCALE: float = 2.0  # 320x180 Forge packs rendered crisp at 2x in 640x360 world
const MAX_PARTICLES: int = 24
const LANE_Y: Array[float] = [152.0, 200.0, 248.0, 296.0]
const COVERAGE_LEFT: float = -320.0
const COVERAGE_RIGHT: float = 960.0
const COVERAGE_WIDTH: float = COVERAGE_RIGHT - COVERAGE_LEFT  # 1280.0
const COVERAGE_TOP: float = -140.0
const COVERAGE_BOTTOM: float = 500.0
const SKY_TOP: float = -140.0
const SKY_BOTTOM: float = 148.0
const GROUND_TOP: float = 126.0
const GROUND_HEIGHT: float = COVERAGE_BOTTOM - GROUND_TOP  # 374.0
const FG_TOP: float = 320.0
const FG_HEIGHT: float = COVERAGE_BOTTOM - FG_TOP  # 180.0

var current_biome_id: String = "windmill_meadow"
var scroll_dist: float = 0.0
var _textures: Dictionary = {}
var _sky_top_colors: Dictionary = {}
var _sky_wing_textures: Dictionary = {}
var _fg_bottom_colors: Dictionary = {}
var _landmark_x: float = 520.0
var _particles: Array[Dictionary] = []
var _reduced_motion_override: int = -1  # -1 = auto from KampaiJuice, 0 = false, 1 = true
var _time_sec: float = 0.0

func _ready() -> void:
	z_index = -20
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_init_particles()
	set_biome("windmill_meadow")

func _init_particles() -> void:
	_particles.clear()
	var rng := RandomNumberGenerator.new()
	rng.seed = 20263
	for i: int in range(MAX_PARTICLES):
		_particles.append({
			"x": rng.randf_range(-160.0, 800.0),
			"y": rng.randf_range(24.0, 340.0),
			"vx": rng.randf_range(-28.0, -10.0),
			"vy": rng.randf_range(8.0, 26.0),
			"sz": rng.randf_range(1.5, 3.5),
			"phase": rng.randf_range(0.0, TAU),
		})

func get_coverage_rect() -> Rect2:
	return Rect2(COVERAGE_LEFT, COVERAGE_TOP, COVERAGE_WIDTH, COVERAGE_BOTTOM - COVERAGE_TOP)

func get_layer_bounds() -> Dictionary:
	return {
		"sky": Rect2(COVERAGE_LEFT, SKY_TOP, COVERAGE_WIDTH, SKY_BOTTOM - SKY_TOP),
		"ground": Rect2(COVERAGE_LEFT, GROUND_TOP, COVERAGE_WIDTH, GROUND_HEIGHT),
		"foreground": Rect2(COVERAGE_LEFT, FG_TOP, COVERAGE_WIDTH, FG_HEIGHT),
		"total": get_coverage_rect(),
	}

func set_reduced_motion_override(enabled: bool) -> void:
	_reduced_motion_override = 1 if enabled else 0
	queue_redraw()

func clear_reduced_motion_override() -> void:
	_reduced_motion_override = -1
	queue_redraw()

func is_reduced_motion() -> bool:
	if _reduced_motion_override >= 0:
		return _reduced_motion_override == 1
	var kj: Node = get_node_or_null("/root/KampaiJuice")
	if kj != null:
		return bool(kj.get("reduce_flash")) or bool(kj.get("reduce_shake"))
	return false

func get_biome_tint(biome_id: String = "") -> Color:
	var bid: String = current_biome_id if biome_id.is_empty() else biome_id
	return BIOME_TINTS.get(bid, Color("#38bdf8")) as Color

func _build_sky_wing_texture(img: Image) -> ImageTexture:
	# Exact 4x4-Bayer-preserving horizontal median strip (4xH) so sky side wings match
	# the Forge ordered-dither sky seamlessly without tiling stars or a second sun.
	var w: int = img.get_width()
	var h: int = img.get_height()
	var wing_img: Image = Image.create(4, h, false, Image.FORMAT_RGBA8)
	var rs: Array[float] = []
	var gs: Array[float] = []
	var bs: Array[float] = []
	for y: int in range(h):
		for col_mod: int in range(4):
			rs.clear()
			gs.clear()
			bs.clear()
			var x: int = col_mod
			while x < w:
				var px: Color = img.get_pixel(x, y)
				rs.append(px.r)
				gs.append(px.g)
				bs.append(px.b)
				x += 4
			if rs.is_empty():
				wing_img.set_pixel(col_mod, y, img.get_pixel(0, y))
			else:
				rs.sort()
				gs.sort()
				bs.sort()
				var mid_i: int = rs.size() / 2
				wing_img.set_pixel(col_mod, y, Color(rs[mid_i], gs[mid_i], bs[mid_i], 1.0))
	return ImageTexture.create_from_image(wing_img)

func _load_biome_textures(biome_id: String) -> Dictionary:
	if _textures.has(biome_id):
		return _textures[biome_id] as Dictionary
	var entry: Dictionary = {}
	for layer: String in LAYER_KEYS:
		var path: String = "res://assets/sprites/biomes/%s_%s.png" % [biome_id, layer]
		if ResourceLoader.exists(path):
			var tex: Texture2D = load(path) as Texture2D
			if tex != null:
				entry[layer] = tex
	_textures[biome_id] = entry

	if entry.has("sky"):
		var sky_tex: Texture2D = entry["sky"] as Texture2D
		var img: Image = sky_tex.get_image() if sky_tex != null else null
		if img != null and not img.is_empty():
			var samples: int = 8
			var r_acc: float = 0.0
			var g_acc: float = 0.0
			var b_acc: float = 0.0
			for si: int in range(samples):
				var sx: int = clampi(int(round(float(si) * float(img.get_width() - 1) / float(samples - 1))), 0, img.get_width() - 1)
				var px: Color = img.get_pixel(sx, 0)
				r_acc += px.r
				g_acc += px.g
				b_acc += px.b
			_sky_top_colors[biome_id] = Color(r_acc / float(samples), g_acc / float(samples), b_acc / float(samples), 1.0)
			_sky_wing_textures[biome_id] = _build_sky_wing_texture(img)

	if entry.has("fg"):
		var fg_tex: Texture2D = entry["fg"] as Texture2D
		var fimg: Image = fg_tex.get_image() if fg_tex != null else null
		if fimg != null and not fimg.is_empty():
			_fg_bottom_colors[biome_id] = fimg.get_pixel(0, fimg.get_height() - 1)
	return entry

func set_biome(biome_id: String) -> void:
	current_biome_id = biome_id if BIOME_ORDER.has(biome_id) else "windmill_meadow"
	_load_biome_textures(current_biome_id)
	queue_redraw()

func get_loaded_layer_count(biome_id: String = "") -> int:
	var bid: String = current_biome_id if biome_id.is_empty() else biome_id
	var entry: Dictionary = _load_biome_textures(bid)
	return entry.size()

func get_sky_draw_rect() -> Rect2:
	return Rect2(0.0, 0.0, 640.0, 360.0)

func get_active_particle_count() -> int:
	if is_reduced_motion():
		return mini(4, _particles.size())
	return _particles.size()

func step(dt: float, scroll_speed: float) -> void:
	var safe_dt: float = maxf(0.0, dt)
	_time_sec += safe_dt
	var spd: float = maxf(0.0, scroll_speed)
	scroll_dist += spd * safe_dt
	_landmark_x -= spd * 0.44 * safe_dt
	if _landmark_x < COVERAGE_LEFT - 120.0:
		_landmark_x = COVERAGE_RIGHT + 120.0

	if not is_reduced_motion():
		for p: Dictionary in _particles:
			var px: float = float(p["x"]) + (float(p["vx"]) - spd * 0.25) * safe_dt
			var py: float = float(p["y"]) + float(p["vy"]) * safe_dt
			if current_biome_id == "molten_caldera" or current_biome_id == "luminous_mushroom":
				py = float(p["y"]) - float(p["vy"]) * 0.7 * safe_dt
			if px < -168.0:
				px = 808.0
			if py > 356.0:
				py = 20.0
			elif py < 12.0:
				py = 340.0
			p["x"] = px
			p["y"] = py
	queue_redraw()

func _tile_layer(tex: Texture2D, y: float, draw_h: float, parallax_ratio: float, tint: Color = Color.WHITE, x_scale: float = 1.0) -> void:
	if tex == null:
		return
	var draw_w: float = maxf(1.0, float(tex.get_width()) * x_scale)
	var offset: float = fposmod(scroll_dist * parallax_ratio, draw_w)
	var x: float = COVERAGE_LEFT - offset
	while x < COVERAGE_RIGHT + draw_w:
		draw_texture_rect(tex, Rect2(x, y, draw_w, draw_h), false, tint)
		x += draw_w

func _draw() -> void:
	var entry: Dictionary = _load_biome_textures(current_biome_id)
	var sky_tex: Texture2D = entry.get("sky", null) as Texture2D
	var sky_wing_tex: Texture2D = _sky_wing_textures.get(current_biome_id, null) as Texture2D
	var clouds_tex: Texture2D = entry.get("clouds", null) as Texture2D
	var far_tex: Texture2D = entry.get("far", null) as Texture2D
	var mid_tex: Texture2D = entry.get("mid", null) as Texture2D
	var fg_tex: Texture2D = entry.get("fg", null) as Texture2D
	var lm_tex: Texture2D = entry.get("landmark", null) as Texture2D
	var tr_tex: Texture2D = entry.get("track", null) as Texture2D

	# Seamless sky extension covering wide landscape & tall tablet viewports (-320..960, -140..148)
	var base_tint: Color = get_biome_tint()
	var sky_fill: Color = _sky_top_colors.get(current_biome_id, base_tint.darkened(0.35)) as Color
	draw_rect(Rect2(COVERAGE_LEFT, SKY_TOP, COVERAGE_WIDTH, SKY_BOTTOM - SKY_TOP), sky_fill)
	if sky_wing_tex != null:
		var wing_w: float = float(sky_wing_tex.get_width()) * PARALLAX_SCALE
		var wx: float = COVERAGE_LEFT
		while wx < 0.0:
			draw_texture_rect(sky_wing_tex, Rect2(wx, 0.0, wing_w, 360.0), false)
			wx += wing_w
		wx = 640.0
		while wx < COVERAGE_RIGHT:
			draw_texture_rect(sky_wing_tex, Rect2(wx, 0.0, wing_w, 360.0), false)
			wx += wing_w
	if sky_tex != null:
		# Drawn ONCE at uniform 2x scale (zero double-sun repetition across 1280px viewports!)
		draw_texture_rect(sky_tex, get_sky_draw_rect(), false)

	if clouds_tex != null:
		_tile_layer(clouds_tex, 0.0, float(clouds_tex.get_height()) * PARALLAX_SCALE, 0.14, Color.WHITE, PARALLAX_SCALE)

	if far_tex != null:
		_tile_layer(far_tex, -114.0, float(far_tex.get_height()) * PARALLAX_SCALE, 0.28, Color.WHITE, PARALLAX_SCALE)

	if mid_tex != null:
		_tile_layer(mid_tex, -156.0, float(mid_tex.get_height()) * PARALLAX_SCALE, 0.58, Color.WHITE, PARALLAX_SCALE)

	# Draw landmark after mid ridge and before lane tracks so iconic silhouettes stand proud above the horizon.
	if lm_tex != null:
		var lm_bob: float = 0.0
		if not is_reduced_motion() and (current_biome_id == "starlight_cosmos" or current_biome_id == "luminous_mushroom"):
			lm_bob = sin(_time_sec * 1.4) * 3.0
		draw_texture_rect(lm_tex, Rect2(_landmark_x - 56.0, 26.0 + lm_bob, 112.0, 112.0), false)

	# Ground apron below tracks covering x=-320..960, y=126..500
	draw_rect(Rect2(COVERAGE_LEFT, GROUND_TOP, COVERAGE_WIDTH, GROUND_HEIGHT), base_tint.darkened(0.72))

	# 4 stylized Hi-bit lane track strips scrolling briskly at 1.10x across full expanded width
	for i: int in range(LANE_Y.size()):
		var ly: float = LANE_Y[i]
		var band_tint: Color = Color.WHITE if i % 2 == 0 else Color(0.90, 0.92, 0.96, 1.0)
		if tr_tex != null:
			_tile_layer(tr_tex, ly - 24.0, 48.0, 1.10, band_tint)
		else:
			draw_rect(Rect2(COVERAGE_LEFT, ly - 24.0, COVERAGE_WIDTH, 48.0), base_tint.darkened(0.42 if i % 2 == 0 else 0.52))
			draw_line(Vector2(COVERAGE_LEFT, ly - 24.0), Vector2(COVERAGE_RIGHT, ly - 24.0), Color("#131C35"), 2.0)

	# Foreground storytelling apron along bottom edge covering x=-320..960, y=320..500
	var fg_fill: Color = _fg_bottom_colors.get(current_biome_id, Color("#131C35")) as Color
	# Invariant: start solid apron fill 24px below FG_TOP (y=344) so fg_tex alpha cutouts stay intact and lane 3 is unoccluded.
	draw_rect(Rect2(COVERAGE_LEFT, FG_TOP + 24.0, COVERAGE_WIDTH, FG_HEIGHT - 24.0), fg_fill)
	if fg_tex != null:
		_tile_layer(fg_tex, 0.0, float(fg_tex.get_height()) * PARALLAX_SCALE, 1.24, Color.WHITE, PARALLAX_SCALE)
	else:
		draw_rect(Rect2(COVERAGE_LEFT, FG_TOP, COVERAGE_WIDTH, FG_HEIGHT), Color("#131C35", 0.55))
		var fg_step: float = fposmod(scroll_dist * 1.15, 64.0)
		var accent: Color = PARTICLE_COLORS.get(current_biome_id, Color("#fef08a")) as Color
		var fx: float = COVERAGE_LEFT - fg_step
		while fx < COVERAGE_RIGHT + 64.0:
			draw_rect(Rect2(fx + 10.0, 324.0, 18.0, 4.0), Color(accent, 0.35))
			draw_rect(Rect2(fx + 38.0, 332.0, 10.0, 3.0), Color(accent, 0.20))
			fx += 64.0

	# Pooled ambient particles (capped & stationary when reduced motion enabled)
	var p_count: int = get_active_particle_count()
	var p_col: Color = PARTICLE_COLORS.get(current_biome_id, Color("#fef9c3")) as Color
	for i: int in range(p_count):
		var p: Dictionary = _particles[i]
		var alpha: float = 0.38 if is_reduced_motion() else (0.35 + 0.35 * absf(sin(_time_sec * 2.2 + float(p["phase"]))))
		var sz: float = float(p["sz"])
		draw_rect(Rect2(float(p["x"]), float(p["y"]), sz, sz), Color(p_col, alpha))
