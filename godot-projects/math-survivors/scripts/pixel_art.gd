class_name PixelArt
extends RefCounted

static var _cache: Dictionary = {}
static var _frames_cache: Dictionary = {}

# Foot-anchor offsets (centered=true AnimatedSprite2D) for Forge Hi-bit SpriteFrames
# Formula: Vector2(frame_w / 2.0 - anchor_x, frame_h / 2.0 - anchor_y + foot_pad)
const HIBIT_SPRITE_OFFSETS: Dictionary = {
	"hero_mage": Vector2(4.0, -13.0),
	"boss_slime_king": Vector2(0.0, -24.0),
	"slime": Vector2(0.0, -6.0),
	"mitosis_slime": Vector2(0.0, -5.0),
	"swarm_wasp": Vector2(2.0, -7.0),
	"orbit_spinner": Vector2(0.0, -6.0),
}

static func get_tex(key: String) -> ImageTexture:
	if _cache.has(key):
		return _cache[key] as ImageTexture
	for folder: String in ["props", "atmosphere"]:
		var res_path: String = "res://assets/sprites/%s/%s.png" % [folder, key]
		if ResourceLoader.exists(res_path):
			var loaded: Resource = ResourceLoader.load(res_path)
			if loaded is Texture2D:
				var img: Image = (loaded as Texture2D).get_image()
				if img != null and not img.is_empty():
					var itex := ImageTexture.create_from_image(img)
					_cache[key] = itex
					return itex
	var tex: ImageTexture = _build(key)
	_cache[key] = tex
	return tex

static func has_hibit_sprite(key: String) -> bool:
	return HIBIT_SPRITE_OFFSETS.has(key)

static func get_sprite_offset(key: String) -> Vector2:
	return HIBIT_SPRITE_OFFSETS.get(key, Vector2.ZERO) as Vector2

static func get_hero_frames(hero_id: String) -> SpriteFrames:
	var cache_key: String = "hero_" + hero_id
	if _frames_cache.has(cache_key):
		return _frames_cache[cache_key] as SpriteFrames
	var tres_path: String = "res://assets/sprites/heroes/hero_%s.tres" % hero_id
	if ResourceLoader.exists(tres_path):
		var res: Resource = ResourceLoader.load(tres_path)
		if res is SpriteFrames:
			_frames_cache[cache_key] = res
			return res as SpriteFrames
	var prefix: String = "hero_" + hero_id + "_"
	var sf: SpriteFrames = make_frames({
		"idle": [prefix + "idle_0", prefix + "idle_1"],
		"run": [prefix + "run_0", prefix + "run_1"],
	}, 7.0)
	_frames_cache[cache_key] = sf
	return sf

static func get_enemy_frames(enemy_id: String, is_boss: bool, fallback_keys: Array) -> SpriteFrames:
	var folder: String = "bosses" if is_boss else "monsters"
	var cache_key: String = folder + ":" + enemy_id
	if _frames_cache.has(cache_key):
		return _frames_cache[cache_key] as SpriteFrames
	var tres_path: String = "res://assets/sprites/%s/%s.tres" % [folder, enemy_id]
	if ResourceLoader.exists(tres_path):
		var res: Resource = ResourceLoader.load(tres_path)
		if res is SpriteFrames:
			_frames_cache[cache_key] = res
			return res as SpriteFrames
	var sf: SpriteFrames = make_frames({"move": fallback_keys}, 6.5)
	_frames_cache[cache_key] = sf
	return sf

static func make_frames(anim_map: Dictionary, fps: float = 7.0) -> SpriteFrames:
	var sf := SpriteFrames.new()
	if sf.has_animation("default"):
		sf.remove_animation("default")
	for anim_name: String in anim_map.keys():
		sf.add_animation(anim_name)
		sf.set_animation_speed(anim_name, fps)
		sf.set_animation_loop(anim_name, true)
		var keys: Array = anim_map[anim_name]
		for k: Variant in keys:
			sf.add_frame(anim_name, get_tex(str(k)))
	return sf

static func _from_grid(grid: Array[String], pal: Dictionary, px_scale: int = 2) -> ImageTexture:
	var h: int = grid.size()
	var w: int = grid[0].length()
	var pad: int = px_scale
	var img := Image.create_empty(w * px_scale + pad * 2, h * px_scale + pad * 2, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	for y: int in range(h):
		var row: String = grid[y]
		for x: int in range(mini(w, row.length())):
			var ch: String = row[x]
			if not pal.has(ch):
				continue
			var col: Color = pal[ch]
			for dy: int in range(px_scale):
				for dx: int in range(px_scale):
					img.set_pixel(pad + x * px_scale + dx, pad + y * px_scale + dy, col)
	return ImageTexture.create_from_image(img)

static func _hero_pal(hero_id: String) -> Dictionary:
	match hero_id:
		"knight":
			return {"K": Color("#0f172a"), "B": Color("#0ea5e9"), "D": Color("#0369a1"), "I": Color("#94a3b8"), "Y": Color("#fde047"), "G": Color("#f59e0b"), "S": Color("#fed7aa"), "W": Color("#ffffff"), "C": Color("#e2e8f0")}
		"ranger":
			return {"K": Color("#0f172a"), "B": Color("#16a34a"), "D": Color("#14532d"), "I": Color("#22c55e"), "Y": Color("#fef08a"), "G": Color("#854d0e"), "S": Color("#fed7aa"), "W": Color("#ffffff"), "C": Color("#86efac")}
		"inventor":
			return {"K": Color("#0f172a"), "B": Color("#7c3aed"), "D": Color("#4c1d95"), "I": Color("#d97706"), "Y": Color("#38bdf8"), "G": Color("#facc15"), "S": Color("#fed7aa"), "W": Color("#ffffff"), "C": Color("#f472b6")}
		"alchemist":
			return {"K": Color("#0f172a"), "B": Color("#10b981"), "D": Color("#065f46"), "I": Color("#059669"), "Y": Color("#a7f3d0"), "G": Color("#34d399"), "S": Color("#fed7aa"), "W": Color("#ffffff"), "C": Color("#6ee7b7")}
		"berserker":
			return {"K": Color("#0f172a"), "B": Color("#dc2626"), "D": Color("#7f1d1d"), "I": Color("#991b1b"), "Y": Color("#fb923c"), "G": Color("#fde047"), "S": Color("#fed7aa"), "W": Color("#ffffff"), "C": Color("#fca5a5")}
		"chronomancer":
			return {"K": Color("#0f172a"), "B": Color("#312e81"), "D": Color("#1e1b4b"), "I": Color("#6366f1"), "Y": Color("#22d3ee"), "G": Color("#facc15"), "S": Color("#fed7aa"), "W": Color("#ffffff"), "C": Color("#a5f3fc")}
		_:
			return {"K": Color("#0f172a"), "B": Color("#2563eb"), "D": Color("#1e3a8a"), "I": Color("#4338ca"), "Y": Color("#facc15"), "G": Color("#f59e0b"), "S": Color("#fed7aa"), "W": Color("#ffffff"), "C": Color("#38bdf8")}

static func _build(key: String) -> ImageTexture:
	if key.begins_with("hero_"):
		var parts: PackedStringArray = key.split("_")
		var hid: String = "mage"
		var pose: String = "idle_0"
		if parts.size() >= 4:
			hid = parts[1]
			pose = parts[2] + "_" + parts[3]
		elif parts.size() == 3:
			pose = parts[1] + "_" + parts[2]
		var pal: Dictionary = _hero_pal(hid)
		if hid == "knight" or hid == "berserker":
			# Armored horned / plumed helm silhouette
			match pose:
				"idle_0":
					return _from_grid([
						"....K......K....",
						"...KIKKKKKKIK...",
						"...KIIIIIIIIK...",
						"...KIYYYYYYIK...",
						"...KISWKKWSIK...",
						"...KIIIIIIIIK...",
						"..KKDBBBBBBDKK..",
						".KYYDBBBBBBDYYK.",
						".KYYBBBBBBBBYYK.",
						"..KKBBBBBBBBKK..",
						"...KDBBKKBBDK...",
						"...KDDK..KDDK...",
						"...KKK....KKK...",
						"................",
					], pal, 2)
				"idle_1":
					return _from_grid([
						"................",
						"....K......K....",
						"...KIKKKKKKIK...",
						"...KIIIIIIIIK...",
						"...KIYYYYYYIK...",
						"...KISWKKWSIK...",
						"...KIIIIIIIIK...",
						"..KKDBBBBBBDKK..",
						".KYYDBBBBBBDYYK.",
						".KYYBBBBBBBBYYK.",
						"..KKBBBBBBBBKK..",
						"...KDDK..KDDK...",
						"...KKK....KKK...",
						"................",
					], pal, 2)
				"run_0":
					return _from_grid([
						"...K......K.....",
						"..KIKKKKKKIK....",
						"..KIIIIIIIIK....",
						"..KIYYYYYYIK....",
						"..KISWKKWSIK....",
						"..KIIIIIIIIK....",
						".KKDBBBBBBDKK...",
						"KYYDBBBBBBDYYK..",
						".KKBBBBBBBBKK...",
						"..KBBBK..KBBK...",
						".KDDK......KDDK.",
						".KKK........KKK.",
						"................",
						"................",
					], pal, 2)
				_:
					return _from_grid([
						"....K......K....",
						"...KIKKKKKKIK...",
						"...KIIIIIIIIK...",
						"...KIYYYYYYIK...",
						"...KISWKKWSIK...",
						"...KIIIIIIIIK...",
						"..KKDBBBBBBDKK..",
						".KYYDBBBBBBDYYK.",
						"..KKBBBBBBBBKK..",
						"....KBBKKBBK....",
						"....KDDKKDDK....",
						"....KKK..KKK....",
						"................",
						"................",
					], pal, 2)

		match pose:
			"idle_0":
				return _from_grid([
					".......KK.......",
					"......KIIK......",
					".....KIYYIK.....",
					"....KIIIIIIK....",
					"...KIIIIIIIIK...",
					"..KYYYYYYYYYYK..",
					".KKKKKSSSSKKKKK.",
					"....KSSKKSSK....",
					"....KSSSSSSK....",
					"...KDBBBBBBDK...",
					"..KDBBBYYBBBDK..",
					"..KDBBBBBBBBDKYK",
					"...KBBBBBBBBKGY.",
					"...KDBBKKBBDK.K.",
					"...KDDK..KDDK...",
					"...KKK....KKK...",
				], pal, 2)
			"idle_1":
				return _from_grid([
					"................",
					".......KK.......",
					"......KIIK......",
					".....KIYYIK.....",
					"....KIIIIIIK....",
					"...KIIIIIIIIK...",
					"..KYYYYYYYYYYK..",
					".KKKKKSSSSKKKKK.",
					"....KSSKKSSK....",
					"....KSSSSSSK....",
					"...KDBBBBBBDK.YK",
					"..KDBBBYYBBBDKGY",
					"..KDBBBBBBBBDKK.",
					"...KBBBBBBBBK...",
					"...KDDK..KDDK...",
					"...KKK....KKK...",
				], pal, 2)
			"run_0":
				return _from_grid([
					"......KK........",
					".....KIIK.......",
					"....KIYYIK......",
					"...KIIIIIIK.....",
					"..KIIIIIIIIK....",
					".KYYYYYYYYYYK...",
					"KKKKKSSSSKKKKK..",
					"...KSSKKSSK.....",
					"...KSSSSSSK.....",
					"..KDBBBBBBDK....",
					".KDBBBYYBBBDKYK.",
					"..KBBBBBBBBKGY..",
					"..KBBBK..KBBK...",
					".KDDK......KDDK.",
					".KKK........KKK.",
					"................",
				], pal, 2)
			_:
				return _from_grid([
					".......KK.......",
					"......KIIK......",
					".....KIYYIK.....",
					"....KIIIIIIK....",
					"...KIIIIIIIIK...",
					"..KYYYYYYYYYYK..",
					".KKKKKSSSSKKKKK.",
					"....KSSKKSSK....",
					"....KSSSSSSK....",
					"...KDBBBBBBDK...",
					"..KDBBBYYBBBDKYK",
					"...KBBBBBBBBKGY.",
					"....KBBKKBBK.K..",
					"....KDDKKDDK....",
					"....KKK..KKK....",
					"................",
				], pal, 2)

	match key:
		"tesla_coil":
			return _from_grid([
				"..KKKK..",
				".KCCCCK.",
				"KCWWWWCK",
				".KCCCCK.",
				"..KYYK..",
				"..KDDK..",
				".KDDDDK.",
				"KKKKKKKK",
			], {"K": Color("#0f172a"), "C": Color("#38bdf8"), "W": Color("#ffffff"), "Y": Color("#facc15"), "D": Color("#475569")}, 2)
		"slime_0":
			var p := {"K": Color("#0f172a"), "C": Color("#38bdf8"), "L": Color("#bae6fd"), "D": Color("#0284c7"), "W": Color("#ffffff")}
			return _from_grid(["....KKKKKK....","..KKCCCCCCKK..",".KCLLCCCCCCCK.","KCLWWCCCCCCCCK","KCCWKCCCCCCWKK","KCCCKCCCCCCCK.","KCCCCCCCCCCDK.","KCCDDDDDDDDDK.",".KKKKKKKKKKK.."], p, 2)
		"slime_1":
			var p2 := {"K": Color("#0f172a"), "C": Color("#38bdf8"), "L": Color("#bae6fd"), "D": Color("#0284c7"), "W": Color("#ffffff")}
			return _from_grid(["..............","...KKKKKKKK...",".KKCLLCCCCCKK.","KCCLWWCCCCCCCK","KCCCWKCCCCWKCK","KCCCCCCCCCCCDK","KCCDDDDDDDDDDK",".KKKKKKKKKKKK.",".............."], p2, 2)
		"bat_0":
			var bp := {"K": Color("#0f172a"), "P": Color("#a855f7"), "L": Color("#d8b4fe"), "D": Color("#6b21a8"), "R": Color("#f43f5e")}
			return _from_grid(["K............K","KPK........KPK","KPPKK.KK.KKPPK","KPPDPPPPPPDppK".to_upper().substr(0,14),".KDDPRPPPRDDK.","..KPPPPPPPPK..","...KDDDDDDK...","....KK..KK...."], bp, 2)
		"bat_1":
			var bp2 := {"K": Color("#0f172a"), "P": Color("#a855f7"), "L": Color("#d8b4fe"), "D": Color("#6b21a8"), "R": Color("#f43f5e")}
			return _from_grid(["....KK..KK....","...KPPPPPPK...","..KPPRPPPRPK..",".KDDPPPPPPDDK.","KPPKDDDDDDKPPK","KPK........KPK","KK..........KK",".............."], bp2, 2)
		"golem_0":
			var gp := {"K": Color("#0f172a"), "G": Color("#f59e0b"), "L": Color("#fde047"), "D": Color("#92400e"), "R": Color("#ef4444")}
			return _from_grid(["...KKKKKKKK...","..KGGGGGGGGK..",".KGGLLGGLLGGK.",".KGRRGGGGGRGK.","KKGGGGGGGGGGKK","KDDGGGGGGGGDDK","KDDGDDDDDDGDDK","KDDKDDDDDDKDDK",".KK.KDDDDK.KK.","....KDDKDDK...","....KKK.KKK..."], gp, 2)
		"golem_1":
			var gp2 := {"K": Color("#0f172a"), "G": Color("#f59e0b"), "L": Color("#fde047"), "D": Color("#92400e"), "R": Color("#ef4444")}
			return _from_grid(["...KKKKKKKK...","..KGGGGGGGGK..",".KGGLLGGLLGGK.",".KGRRGGGGGRGK.","KKGGGGGGGGGGKK","KDDGGGGGGGGDDK","KDDGDDDDDDGDDK",".KK.KDDDDK.KK.","...KDDKKDDK...","...KKK..KKK...",".............."], gp2, 2)
		"knight_0":
			var kp := {"K": Color("#0f172a"), "R": Color("#f43f5e"), "L": Color("#fda4af"), "D": Color("#9f1239"), "Y": Color("#fde047")}
			return _from_grid([".K..........K.","KRK.KKKKKK.KRK",".KKRRRRRRRRKK.","..KRRRRRRRRK..","..KRYYKKYYRK..","..KRRRRRRRRK..",".KDRRRRRRRRDK.","KDRRDDDDDDRRDK",".KK.KDDDDK.KK.","....KDDKDDK...","....KKK.KKK..."], kp, 2)
		"knight_1":
			var kp2 := {"K": Color("#0f172a"), "R": Color("#f43f5e"), "L": Color("#fda4af"), "D": Color("#9f1239"), "Y": Color("#fde047")}
			return _from_grid([".K..........K.","KRK.KKKKKK.KRK",".KKRRRRRRRRKK.","..KRRRRRRRRK..","..KRYYKKYYRK..","..KRRRRRRRRK..",".KDRRRRRRRRDK.",".KKRDDDDDDRKK.","...KDDDDDDK...","...KDDKKDDK...","...KKK..KKK..."], kp2, 2)
		"boss_0":
			var bsp := {"K": Color("#0f172a"), "Y": Color("#facc15"), "O": Color("#f97316"), "D": Color("#9a3412"), "R": Color("#ef4444"), "W": Color("#ffffff")}
			return _from_grid(["..KY......YK..","..KYY.KK.YYK..","...KYYYYYYK...",".KKOOOOOOOOOKK".substr(0,14),"KOOYYOOOOYYOOK","KOOWROOOORWOOK","KOOOOOOOOOOOOK","KOOYYYYYYYYOOK","KDDDDDDDDDDDDK",".KDDDKKKKDDDK.",".KDDK....KDDK.",".KKK......KKK."], bsp, 3)
		"boss_1":
			var bsp2 := {"K": Color("#0f172a"), "Y": Color("#facc15"), "O": Color("#f97316"), "D": Color("#9a3412"), "R": Color("#ef4444"), "W": Color("#ffffff")}
			return _from_grid(["..............","..KY......YK..","..KYY.KK.YYK..","...KYYYYYYK...",".KKOOOOOOOOOKK".substr(0,14),"KOOYYOOOOYYOOK","KOOWROOOORWOOK","KOOOOOOOOOOOOK","KOOYYYYYYYYOOK","KDDDDDDDDDDDDK","..KDDKKKKDDK..","..KKK....KKK.."], bsp2, 3)
		"chest_0":
			return _from_grid([".KKKKKKKKKK.","KYYYYYYYYYYK","KYBBBBBBBBYK","KYBBYYYYBBYK","KYYYYWWYYYYK","KYBBYYYYBBYK","KYBBBBBBBBYK","KYYYYYYYYYYK",".KKKKKKKKKK."], {"K": Color("#0f172a"), "Y": Color("#facc15"), "B": Color("#92400e"), "W": Color("#ffffff")}, 2)
		"chest_1":
			return _from_grid(["....W..W....",".KKKKKKKKKK.","KYYYYYYYYYYK","KYBBBBBBBBYK","KYYYYWWYYYYK","KYBBYYYYBBYK","KYBBBBBBBBYK","KYYYYYYYYYYK",".KKKKKKKKKK."], {"K": Color("#0f172a"), "Y": Color("#fde047"), "B": Color("#b45309"), "W": Color("#ffffff")}, 2)
		"wand_bolt":
			return _from_grid(["..WW..",".WCCW.","WCYYCW","WCYYCW",".WCCW.","..WW.."], {"W": Color("#ffffff"), "C": Color("#38bdf8"), "Y": Color("#fde047")}, 2)
		"evo_bolt":
			return _from_grid(["...WW...","..WPPW..",".WPYYPW.","WPYWWYPW","WPYWWYPW",".WPYYPW.","..WPPW..","...WW..."], {"W": Color("#ffffff"), "P": Color("#f472b6"), "Y": Color("#fde047")}, 2)
		"pi_orb":
			return _from_grid([".KKKKK.","KYYYYYK","KYWWWYK","KYWKYWK","KYYYYYK",".KKKKK."], {"K": Color("#0f172a"), "Y": Color("#facc15"), "W": Color("#ffffff")}, 2)
		"evo_orb":
			return _from_grid([".KKKKKK.","KOOOOOOK","KOYYYYOK","KOYWWYOK","KOYYYYOK","KOOOOOOK",".KKKKKK."], {"K": Color("#0f172a"), "O": Color("#fb923c"), "Y": Color("#fde047"), "W": Color("#ffffff")}, 2)
		"boomerang":
			return _from_grid(["...KK...","..KPPK..",".KPWWPK.","KPWYYWPK","KPWYYWPK",".KPWWPK.","..KPPK..","...KK..."], {"K": Color("#0f172a"), "P": Color("#c084fc"), "W": Color("#ffffff"), "Y": Color("#fde047")}, 2)
		"evo_disc":
			return _from_grid(["...KK...","..KCCK..",".KCWWCK.","KCWYYWCK","KCWYYWCK",".KCWWCK.","..KCCK..","...KK..."], {"K": Color("#0f172a"), "C": Color("#22d3ee"), "W": Color("#ffffff"), "Y": Color("#fde047")}, 3)
		"boss_shot":
			return _from_grid([".KKKK.","KRRRRK","KRWWKR","KRRRRK",".KKKK."], {"K": Color("#0f172a"), "R": Color("#ef4444"), "W": Color("#fef08a")}, 2)
		"arrow_bolt":
			return _from_grid(["......KK.","KK...KWWK","KGGKKWWGK","KK...KWWK","......KK."], {"K": Color("#0f172a"), "G": Color("#34d399"), "W": Color("#fef08a")}, 2)
		"potion_flask":
			return _from_grid(["..KKK..","..KCK..",".KGGGK.","KGWGGGK","KGGGGGK","KDDDDDK",".KKKKK."], {"K": Color("#0f172a"), "C": Color("#d97706"), "G": Color("#4ade80"), "W": Color("#dcfce7"), "D": Color("#15803d")}, 2)
		"chrono_shard":
			return _from_grid(["..KK..",".KPPK.","KPWWPK","KPCCPK",".KPPK.","..KK.."], {"K": Color("#0f172a"), "P": Color("#a855f7"), "W": Color("#ffffff"), "C": Color("#38bdf8")}, 2)
		"item_potion_hp":
			return _from_grid(["..KKKK..","..KYYK..",".KRRRRK.","KRWWRRRK","KRRRRRRK","KRDDDRRK",".KDDDDK.","..KKKK.."], {"K": Color("#0f172a"), "Y": Color("#fde047"), "R": Color("#f43f5e"), "W": Color("#ffffff"), "D": Color("#9f1239")}, 2)
		"item_magnet_all":
			return _from_grid([".KK..KK.","KCCKKRRK","KCCKKRRK","KCCKKRRK","KWWKKWWK",".KWWWWK.","..KKKK.."], {"K": Color("#0f172a"), "C": Color("#38bdf8"), "R": Color("#ef4444"), "W": Color("#e2e8f0")}, 2)
		"item_math_bomb":
			return _from_grid(["....WY..","...K....",".KKKKKK.","KDDDDDDK","KDWWDDDK","KDDYYDDK","KDDDDDDK",".KKKKKK."], {"K": Color("#0f172a"), "D": Color("#334155"), "W": Color("#ffffff"), "Y": Color("#facc15")}, 2)
		"item_fury_orb":
			return _from_grid(["...KK...","..KYYK..",".KOYOYK.","KOYYYYOK","KOOYYOOK",".KOOOOK.","..KKKK.."], {"K": Color("#0f172a"), "Y": Color("#fef08a"), "O": Color("#f97316")}, 2)
		"item_aegis_orb":
			return _from_grid([".KKKKKK.","KCCCCCCK","KCWWWWCK","KCWCCWCK",".KCCCCK.","..KCCK..","...KK..."], {"K": Color("#0f172a"), "C": Color("#22d3ee"), "W": Color("#ecfeff")}, 2)
		"item_mastery_shard":
			return _from_grid(["...KK...","..KYYK..",".KPYWPK.","KPPWWPPK",".KPYPPK.","..KPPK..","...KK..."], {"K": Color("#0f172a"), "P": Color("#c084fc"), "Y": Color("#facc15"), "W": Color("#ffffff")}, 2)
		"xp_gem_small":
			return _from_grid(["..KK..",".KCCK.","KCWWCK","KCCCCK",".KDDK.","..KK.."], {"K": Color("#0f172a"), "C": Color("#38bdf8"), "W": Color("#ffffff"), "D": Color("#0284c7")}, 2)
		"xp_gem_big":
			return _from_grid(["..KK..",".KYYK.","KYWWYK","KYYYYK",".KGGK.","..KK.."], {"K": Color("#0f172a"), "Y": Color("#facc15"), "W": Color("#ffffff"), "G": Color("#d97706")}, 3)
		"torch_0":
			return _from_grid(["...Y...","..YYO..",".YOOOY.",".OOROO.","..KKK..","..KDK..","..KDK..","..KKK.."], {"Y": Color("#fef08a"), "O": Color("#fb923c"), "R": Color("#ef4444"), "K": Color("#1e293b"), "D": Color("#64748b")}, 2)
		"torch_1":
			return _from_grid(["..Y....",".YYY...",".OYYYO.",".OOROO.","..KKK..","..KDK..","..KDK..","..KKK.."], {"Y": Color("#fef08a"), "O": Color("#fb923c"), "R": Color("#ef4444"), "K": Color("#1e293b"), "D": Color("#64748b")}, 2)
		"pillar":
			return _from_grid(["KKKKKKKK","KLLLLLLK","KCCCCCCK",".KDDDDK.",".KDYYDK.",".KDDDDK.",".KDCCDK.",".KDDDDK.","KLLLLLLK","KKKKKKKK"], {"K": Color("#0f172a"), "L": Color("#64748b"), "C": Color("#475569"), "D": Color("#334155"), "Y": Color("#38bdf8")}, 2)
		"crystal_pillar":
			return _from_grid(["...KK...","..KCCK..",".KCLCCK.","KCLWWCCK","KCLCCCDK",".KCCDDK.",".KDDDDK.","..KKKK.."], {"K": Color("#0f172a"), "C": Color("#2dd4bf"), "L": Color("#99f6e4"), "W": Color("#ffffff"), "D": Color("#0f766e")}, 2)
		"lava_pillar":
			return _from_grid(["KKKKKKKK","KRRRRRRK","KDDDDDDK",".KDOODK.",".KDYYDK.",".KDOODK.",".KDDDDK.","KRRRRRRK","KKKKKKKK"], {"K": Color("#0f172a"), "R": Color("#991b1b"), "D": Color("#450a0a"), "O": Color("#f97316"), "Y": Color("#fde047")}, 2)
		"orb_frame":
			var sz: int = 56
			var mid: float = 27.5
			var img := Image.create_empty(sz, sz, false, Image.FORMAT_RGBA8)
			img.fill(Color(0, 0, 0, 0))
			for y: int in range(sz):
				for x: int in range(sz):
					var dx: float = float(x) - mid
					var dy: float = float(y) - mid
					var d: float = sqrt(dx * dx + dy * dy)
					if d <= 22.0 and d >= 18.5:
						img.set_pixel(x, y, Color("#facc15"))
					elif d < 18.5:
						img.set_pixel(x, y, Color(0.11, 0.10, 0.29, 0.92))
			return ImageTexture.create_from_image(img)
		"glow_dot":
			var gd_sz: int = 24
			var gd_mid: float = 11.5
			var gd_img := Image.create_empty(gd_sz, gd_sz, false, Image.FORMAT_RGBA8)
			gd_img.fill(Color(0, 0, 0, 0))
			for y: int in range(gd_sz):
				for x: int in range(gd_sz):
					var nd: float = Vector2(float(x) - gd_mid, float(y) - gd_mid).length() / gd_mid
					var a: float = pow(clampf(1.0 - nd, 0.0, 1.0), 2.1)
					gd_img.set_pixel(x, y, Color(1.0, 1.0, 1.0, a))
			return ImageTexture.create_from_image(gd_img)
		"white_square":
			var ws := Image.create_empty(4, 4, false, Image.FORMAT_RGBA8)
			ws.fill(Color.WHITE)
			return ImageTexture.create_from_image(ws)
		"spark":
			var si := Image.create_empty(6, 6, false, Image.FORMAT_RGBA8)
			si.fill(Color(0, 0, 0, 0))
			for sy: int in range(6):
				for sx: int in range(6):
					var sd: float = Vector2(float(sx) - 2.5, float(sy) - 2.5).length() / 2.8
					if sd <= 1.0:
						si.set_pixel(sx, sy, Color(1.0, 1.0, 1.0, pow(1.0 - sd, 0.7)))
			return ImageTexture.create_from_image(si)
		"shadow":
			var sh := Image.create_empty(20, 8, false, Image.FORMAT_RGBA8)
			sh.fill(Color(0, 0, 0, 0))
			for y: int in range(8):
				for x: int in range(20):
					var nx: float = (float(x) - 9.5) / 9.5
					var ny: float = (float(y) - 3.5) / 3.5
					if nx * nx + ny * ny <= 1.0:
						sh.set_pixel(x, y, Color(0, 0, 0, 0.42))
			return ImageTexture.create_from_image(sh)
		_:
			var m_tex: ImageTexture = MonsterSprites.build_texture(key)
			if m_tex != null:
				return m_tex
			return get_tex("spark")
