class_name PixelArt
extends Object
## Crisp Shining Soul II 16-bit GBA Pixel Art Generator (1px dark outline + 1px transparent padding).
## All 8 hero classes use canonical palette-swap key colors (#3b82f6 primary, #1e3a8a secondary, #facc15 accent)
## so palette_swap.gdshader cleanly supports 8 Shining Soul II color palettes per class.

static var _cache: Dictionary = {}

const KEY_PRI: Color = Color("#3b82f6")
const KEY_SEC: Color = Color("#1e3a8a")
const KEY_ACC: Color = Color("#facc15")
const SKIN: Color = Color("#fde68a")
const OUTLINE: Color = Color("#0b0f1e")

static func get_tex(key: String) -> Texture2D:
	if _cache.has(key):
		return _cache[key]
	var tex: Texture2D = _build_tex(key)
	_cache[key] = tex
	return tex

static func make_frames(anim_map: Dictionary, fps: float = 5.0) -> SpriteFrames:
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

static func _blank_img(w: int, h: int) -> Image:
	var img := Image.create(w, h, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	return img

static func _put(img: Image, x: int, y: int, col: Color) -> void:
	if x >= 1 and y >= 1 and x < img.get_width() - 1 and y < img.get_height() - 1:
		img.set_pixel(x, y, col)

static func _rect(img: Image, x0: int, y0: int, w: int, h: int, col: Color) -> void:
	for yy: int in range(y0, y0 + h):
		for xx: int in range(x0, x0 + w):
			_put(img, xx, yy, col)

static func _add_outline(img: Image, outline_col: Color = OUTLINE) -> void:
	var w: int = img.get_width()
	var h: int = img.get_height()
	var mark: Array[Vector2i] = []
	for y: int in range(1, h - 1):
		for x: int in range(1, w - 1):
			if img.get_pixel(x, y).a > 0.1:
				continue
			if img.get_pixel(x - 1, y).a > 0.1 or img.get_pixel(x + 1, y).a > 0.1 \
				or img.get_pixel(x, y - 1).a > 0.1 or img.get_pixel(x, y + 1).a > 0.1:
				mark.append(Vector2i(x, y))
	for pt: Vector2i in mark:
		img.set_pixel(pt.x, pt.y, outline_col)

static func _build_hero(class_id: String, frame: int, is_run: bool) -> ImageTexture:
	var img: Image = _blank_img(22, 22)
	var bob: int = 1 if (frame == 1 and not is_run) else 0
	var leg_shift: int = (1 if frame == 0 else -1) if is_run else 0

	# Shadowed boots
	_rect(img, 7 + leg_shift, 16, 3, 3, KEY_SEC)
	_rect(img, 12 - leg_shift, 16, 3, 3, KEY_SEC)
	# Body armor/tunic (uses KEY_PRI + KEY_SEC + KEY_ACC for palette swap!)
	_rect(img, 6, 10 + bob, 10, 6, KEY_PRI)
	_rect(img, 7, 13 + bob, 8, 2, KEY_ACC) # Golden belt/trim
	_rect(img, 5, 11 + bob, 2, 4, KEY_SEC) # Cloak left
	_rect(img, 15, 11 + bob, 2, 4, KEY_SEC) # Cloak right
	# Head
	_rect(img, 7, 5 + bob, 8, 5, SKIN)
	_put(img, 9, 7 + bob, OUTLINE)
	_put(img, 12, 7 + bob, OUTLINE)

	match class_id:
		"warrior":
			_rect(img, 6, 3 + bob, 10, 3, KEY_PRI) # Knight helm
			_rect(img, 10, 2 + bob, 2, 3, KEY_ACC) # Crest
			_rect(img, 16, 7 + bob, 3, 7, Color("#e2e8f0")) # Shining sword
			_rect(img, 3, 10 + bob, 3, 5, KEY_ACC) # Shield
		"archer":
			_rect(img, 6, 3 + bob, 9, 3, KEY_PRI) # Ranger hood
			_rect(img, 13, 2 + bob, 3, 2, KEY_ACC) # Feather
			_rect(img, 16, 8 + bob, 2, 8, Color("#d97706")) # Bow
			_put(img, 18, 11 + bob, Color("#38bdf8")) # Arrow tip
		"sorceress":
			_rect(img, 5, 4 + bob, 12, 2, KEY_PRI) # Wizard brim
			_rect(img, 7, 2 + bob, 8, 2, KEY_SEC) # Hat tip
			_rect(img, 16, 6 + bob, 2, 10, Color("#a16207")) # Staff
			_rect(img, 15, 4 + bob, 4, 3, Color("#fb923c")) # Fire gem
		"priestess":
			_rect(img, 6, 3 + bob, 10, 3, Color("#f8fafc")) # Halo veil
			_rect(img, 8, 2 + bob, 6, 1, KEY_ACC) # Halo
			_rect(img, 16, 7 + bob, 2, 9, KEY_ACC) # Holy wand
			_rect(img, 15, 5 + bob, 4, 2, Color("#fef08a"))
		"dragonute":
			_rect(img, 6, 4 + bob, 10, 6, KEY_PRI) # Dragon scales head
			_rect(img, 5, 2 + bob, 2, 3, KEY_ACC) # Left horn
			_rect(img, 15, 2 + bob, 2, 3, KEY_ACC) # Right horn
			_put(img, 9, 7 + bob, Color("#fef08a")) # Glowing dragon eye
			_put(img, 12, 7 + bob, Color("#fef08a"))
			_rect(img, 3, 9 + bob, 3, 4, Color("#f97316")) # Wing left
			_rect(img, 16, 9 + bob, 3, 4, Color("#f97316")) # Wing right
		"ninja":
			_rect(img, 6, 4 + bob, 10, 6, KEY_SEC) # Ninja mask
			_rect(img, 7, 6 + bob, 8, 2, SKIN) # Eye slit
			_put(img, 9, 6 + bob, OUTLINE)
			_put(img, 12, 6 + bob, OUTLINE)
			_rect(img, 4, 9 + bob, 3, 2, KEY_ACC) # Flowing scarf
			_rect(img, 16, 10 + bob, 3, 3, Color("#cbd5e1")) # Shuriken
		"brawler":
			_rect(img, 6, 3 + bob, 3, 3, KEY_SEC) # Wolf ear L
			_rect(img, 13, 3 + bob, 3, 3, KEY_SEC) # Wolf ear R
			_rect(img, 6, 4 + bob, 10, 5, Color("#cbd5e1")) # Wolf head
			_put(img, 9, 6 + bob, Color("#facc15"))
			_put(img, 12, 6 + bob, Color("#facc15"))
			_rect(img, 3, 12 + bob, 3, 3, Color("#facc15")) # Claw L
			_rect(img, 16, 12 + bob, 3, 3, Color("#facc15")) # Claw R
		"dark_wizard":
			_rect(img, 5, 3 + bob, 12, 3, KEY_SEC) # Vampire collar/hood
			_rect(img, 7, 5 + bob, 8, 5, Color("#e2e8f0")) # Pale face
			_put(img, 9, 7 + bob, Color("#f43f5e")) # Crimson eyes
			_put(img, 12, 7 + bob, Color("#f43f5e"))
			_rect(img, 16, 7 + bob, 3, 4, Color("#c084fc")) # Dark orb

	_add_outline(img)
	return ImageTexture.create_from_image(img)

static func _build_monster(mid: String, frame: int) -> ImageTexture:
	var img: Image = _blank_img(20, 20)
	var bob: int = 1 if frame == 1 else 0
	var h: int = abs(mid.hash())
	var body_col: Color = Color("#4ade80")
	var accent_col: Color = Color("#facc15")
	if mid.begins_with("goblin") or mid.begins_with("orc"):
		body_col = Color("#4ade80") if mid != "orc_captain" else Color("#15803d")
		accent_col = Color("#ef4444") if mid.contains("bomber") else Color("#d97706")
	elif mid.contains("skeleton") or mid.contains("mummy") or mid.contains("wraith") or mid.contains("necro"):
		body_col = Color("#e2e8f0") if mid.contains("skeleton") else (Color("#84cc16") if mid.contains("mummy") else Color("#a855f7"))
		accent_col = Color("#38bdf8")
	elif mid.contains("pirate") or mid.contains("cannon") or mid.contains("siren") or mid.contains("kraken"):
		body_col = Color("#fb7185") if mid.contains("pirate") else (Color("#38bdf8") if mid.contains("siren") else Color("#2dd4bf"))
		accent_col = Color("#facc15")
	elif mid.contains("gizmo") or mid.contains("prism") or mid.contains("shield") or mid.contains("gravity"):
		body_col = Color("#38bdf8") if mid.contains("prism") else Color("#818cf8")
		accent_col = Color("#facc15")
	elif mid.contains("slime") or mid.contains("spider") or mid.contains("eye") or mid.contains("wyrm"):
		body_col = Color("#a3e635") if mid.contains("slime") else (Color("#c084fc") if mid.contains("spider") else Color("#f43f5e"))
		accent_col = Color("#fde047")
	elif mid == "treasure_goblin":
		body_col = Color("#facc15")
		accent_col = Color("#ffffff")
	else:
		body_col = Color("#f43f5e") if (h % 2 == 0) else Color("#7c3aed")
		accent_col = Color("#fbbf24")

	# Distinct silhouette based on monster archetype
	if mid.contains("slime"):
		_rect(img, 4, 9 + bob, 12, 7 - bob, body_col)
		_rect(img, 6, 7 + bob, 8, 3, body_col.lightened(0.2))
	elif mid.contains("eye") or mid.contains("gizmo") or mid.contains("prism"):
		_rect(img, 5, 5 + bob, 10, 10, body_col)
		_rect(img, 7, 7 + bob, 6, 6, Color("#ffffff"))
		_rect(img, 9, 9 + bob, 2, 2, accent_col)
		_rect(img, 3, 9 - bob, 2, 2, accent_col)
		_rect(img, 15, 9 + bob, 2, 2, accent_col)
	elif mid.contains("shield") or mid.contains("gravity"):
		_rect(img, 6, 3 + bob, 8, 13, body_col)
		_rect(img, 8, 5 + bob, 4, 4, accent_col)
		_rect(img, 4, 14, 12, 3, body_col.darkened(0.3))
	else:
		_rect(img, 5, 5 + bob, 10, 9, body_col)
		_rect(img, 6, 14, 3, 3 - bob, body_col.darkened(0.25))
		_rect(img, 11, 14, 3, 3, body_col.darkened(0.25))
		_rect(img, 4, 3 + bob, 3, 3, accent_col)
		_rect(img, 13, 3 + bob, 3, 3, accent_col)

	# Glowing eyes
	_put(img, 7, 8 + bob, Color("#0f172a"))
	_put(img, 12, 8 + bob, Color("#0f172a"))
	_put(img, 7, 7 + bob, Color("#fef08a"))
	_put(img, 12, 7 + bob, Color("#fef08a"))
	_add_outline(img)
	return ImageTexture.create_from_image(img)

static func _build_boss(bid: String, frame: int) -> ImageTexture:
	var img: Image = _blank_img(34, 34)
	var bob: int = 1 if frame == 1 else 0
	var primary: Color = Color("#ef4444")
	var accent: Color = Color("#facc15")
	match bid:
		"boss_gobovich":
			primary = Color("#22c55e"); accent = Color("#f97316")
		"boss_stone_golem":
			primary = Color("#64748b"); accent = Color("#38bdf8")
		"boss_spectral_captain":
			primary = Color("#0d9488"); accent = Color("#a3e635")
		"boss_chaos_lord":
			primary = Color("#7c3aed"); accent = Color("#f43f5e")
		"boss_deatharte":
			primary = Color("#1e293b"); accent = Color("#f43f5e")
		"boss_orihalcon_dragon":
			primary = Color("#f59e0b"); accent = Color("#fef08a")
		"boss_eternal_chaos":
			primary = Color("#581c87"); accent = Color("#fbbf24")

	if bid == "boss_deatharte":
		# Wolf mount body + dark armored knight + long halberd!
		_rect(img, 6, 18 + bob, 20, 9, Color("#334155"))
		_rect(img, 24, 15 + bob, 6, 6, Color("#475569")) # Wolf head
		_put(img, 27, 17 + bob, Color("#f43f5e"))
		_rect(img, 8, 27, 4, 4, Color("#0f172a"))
		_rect(img, 20, 27, 4, 4, Color("#0f172a"))
		_rect(img, 11, 8 + bob, 10, 11, primary) # Knight armor
		_rect(img, 12, 4 + bob, 8, 5, Color("#0f172a")) # Dark helm
		_rect(img, 14, 6 + bob, 4, 2, accent) # Crimson visor
		_rect(img, 4, 4 + bob, 3, 22, Color("#cbd5e1")) # Long Halberd
		_rect(img, 2, 4 + bob, 6, 4, accent) # Halberd blade
	else:
		_rect(img, 7, 10 + bob, 20, 16, primary)
		_rect(img, 10, 5 + bob, 14, 7, primary.lightened(0.15))
		_rect(img, 8, 2 + bob, 4, 5, accent) # Crown/Horn L
		_rect(img, 22, 2 + bob, 4, 5, accent) # Crown/Horn R
		_rect(img, 14, 2 + bob, 6, 4, accent) # Crown center
		_rect(img, 12, 8 + bob, 3, 3, Color("#fef08a")) # Eye L
		_rect(img, 19, 8 + bob, 3, 3, Color("#fef08a")) # Eye R
		_rect(img, 4, 13 + bob, 4, 10, accent.darkened(0.15)) # Arm L
		_rect(img, 26, 13 + bob, 4, 10, accent.darkened(0.15)) # Arm R
		_rect(img, 9, 26, 5, 5, primary.darkened(0.3))
		_rect(img, 20, 26, 5, 5, primary.darkened(0.3))

	_add_outline(img)
	return ImageTexture.create_from_image(img)

static func _build_tex(key: String) -> Texture2D:
	if key.begins_with("hero_"):
		var parts: PackedStringArray = key.split("_")
		# hero_<class_id>_<idle|run>_<0|1>
		var frame_idx: int = int(parts[parts.size() - 1])
		var anim_kind: String = parts[parts.size() - 2]
		var cid: String = "_".join(parts.slice(1, parts.size() - 2))
		return _build_hero(cid, frame_idx, anim_kind == "run")
	if key.begins_with("boss_"):
		var parts: PackedStringArray = key.split("_")
		var f_idx: int = int(parts[parts.size() - 1])
		var bid: String = "_".join(parts.slice(0, parts.size() - 1))
		return _build_boss(bid, f_idx)
	if key.begins_with("mob_"):
		var parts: PackedStringArray = key.split("_")
		var f_idx: int = int(parts[parts.size() - 1])
		var mid: String = "_".join(parts.slice(1, parts.size() - 1))
		return _build_monster(mid, f_idx)

	match key:
		"prop_barrel":
			var img: Image = _blank_img(18, 18)
			_rect(img, 4, 3, 10, 12, Color("#92400e"))
			_rect(img, 4, 5, 10, 2, Color("#64748b"))
			_rect(img, 4, 11, 10, 2, Color("#64748b"))
			_rect(img, 6, 4, 2, 10, Color("#b45309"))
			_add_outline(img)
			return ImageTexture.create_from_image(img)
		"prop_crate":
			var img: Image = _blank_img(18, 18)
			_rect(img, 3, 3, 12, 12, Color("#b45309"))
			_rect(img, 5, 5, 8, 8, Color("#d97706"))
			_rect(img, 3, 8, 12, 2, Color("#78350f"))
			_rect(img, 8, 3, 2, 12, Color("#78350f"))
			_add_outline(img)
			return ImageTexture.create_from_image(img)
		"prop_chest":
			var img: Image = _blank_img(20, 18)
			_rect(img, 3, 5, 14, 10, Color("#b45309"))
			_rect(img, 3, 4, 14, 4, Color("#d97706"))
			_rect(img, 3, 8, 14, 2, Color("#facc15"))
			_rect(img, 8, 7, 4, 4, Color("#fef08a"))
			_add_outline(img)
			return ImageTexture.create_from_image(img)
		"prop_mimic":
			var img: Image = _blank_img(22, 20)
			_rect(img, 3, 5, 16, 12, Color("#7c2d12"))
			_rect(img, 3, 4, 16, 4, Color("#c2410c"))
			_rect(img, 5, 9, 12, 3, Color("#ffffff")) # Teeth
			_rect(img, 6, 6, 3, 2, Color("#facc15")) # Eyes
			_rect(img, 13, 6, 3, 2, Color("#facc15"))
			_add_outline(img)
			return ImageTexture.create_from_image(img)
		"decoy_log":
			var img: Image = _blank_img(16, 16)
			_rect(img, 4, 4, 8, 9, Color("#92400e"))
			_rect(img, 5, 3, 6, 2, Color("#fde68a"))
			_rect(img, 5, 7, 6, 2, Color("#4ade80")) # Ninja leaf ribbon
			_add_outline(img)
			return ImageTexture.create_from_image(img)
		"loot_mystery":
			var img: Image = _blank_img(18, 18)
			_rect(img, 4, 4, 10, 10, Color("#4f46e5"))
			_rect(img, 5, 5, 8, 8, Color("#818cf8"))
			_rect(img, 7, 6, 4, 2, Color("#fef08a"))
			_rect(img, 9, 8, 2, 2, Color("#fef08a"))
			_rect(img, 8, 11, 2, 2, Color("#fef08a"))
			_add_outline(img)
			return ImageTexture.create_from_image(img)
		"loot_card":
			var img: Image = _blank_img(16, 18)
			_rect(img, 3, 2, 10, 14, Color("#fef08a"))
			_rect(img, 4, 3, 8, 12, Color("#1e1b4b"))
			_rect(img, 6, 5, 4, 5, Color("#38bdf8"))
			_rect(img, 5, 11, 6, 2, Color("#facc15"))
			_add_outline(img)
			return ImageTexture.create_from_image(img)
		"loot_ore":
			var img: Image = _blank_img(16, 16)
			_rect(img, 5, 3, 6, 10, Color("#ffffff"))
			_rect(img, 3, 5, 10, 6, Color("#e2e8f0"))
			_rect(img, 6, 5, 4, 4, Color("#ffffff"))
			_add_outline(img)
			return ImageTexture.create_from_image(img)
		"loot_herb":
			var img: Image = _blank_img(16, 16)
			_rect(img, 6, 4, 4, 8, Color("#22c55e"))
			_rect(img, 4, 6, 8, 4, Color("#4ade80"))
			_add_outline(img)
			return ImageTexture.create_from_image(img)
		"loot_antidote":
			var img: Image = _blank_img(16, 16)
			_rect(img, 6, 3, 4, 3, Color("#fde047"))
			_rect(img, 4, 6, 8, 7, Color("#2dd4bf"))
			_rect(img, 6, 8, 4, 3, Color("#ccfbf1"))
			_add_outline(img)
			return ImageTexture.create_from_image(img)
		"xp_gem":
			var img: Image = _blank_img(12, 12)
			_rect(img, 4, 2, 4, 8, Color("#38bdf8"))
			_rect(img, 2, 4, 8, 4, Color("#7dd3fc"))
			_put(img, 5, 4, Color("#ffffff"))
			_add_outline(img)
			return ImageTexture.create_from_image(img)
		"orb_frame":
			var img: Image = _blank_img(56, 56)
			var c: Vector2 = Vector2(27.5, 27.5)
			for y: int in range(56):
				for x: int in range(56):
					var d: float = Vector2(x, y).distance_to(c)
					if d <= 24.5 and d >= 20.5:
						img.set_pixel(x, y, Color("#facc15"))
					elif d < 20.5:
						img.set_pixel(x, y, Color(0.08, 0.12, 0.28, 0.92))
					elif d <= 26.2 and d > 24.5:
						img.set_pixel(x, y, OUTLINE)
			return ImageTexture.create_from_image(img)
		"glow_dot":
			var img: Image = _blank_img(24, 24)
			var c: Vector2 = Vector2(11.5, 11.5)
			for y: int in range(24):
				for x: int in range(24):
					var d: float = Vector2(x, y).distance_to(c) / 11.5
					if d < 1.0:
						var a: float = pow(1.0 - d, 2.0)
						img.set_pixel(x, y, Color(1.0, 1.0, 1.0, a))
			return ImageTexture.create_from_image(img)
		"spark":
			var img: Image = _blank_img(8, 8)
			_rect(img, 2, 2, 4, 4, Color("#ffffff"))
			_put(img, 3, 1, Color("#ffffff"))
			_put(img, 4, 6, Color("#ffffff"))
			return ImageTexture.create_from_image(img)
		"white_square":
			var img := Image.create(32, 32, false, Image.FORMAT_RGBA8)
			img.fill(Color.WHITE)
			return ImageTexture.create_from_image(img)
		"shadow":
			var img: Image = _blank_img(20, 10)
			var c: Vector2 = Vector2(9.5, 4.5)
			for y: int in range(10):
				for x: int in range(20):
					var nx: float = (float(x) - c.x) / 8.5
					var ny: float = (float(y) - c.y) / 3.8
					if nx * nx + ny * ny <= 1.0:
						img.set_pixel(x, y, Color(0.0, 0.0, 0.0, 0.36))
			return ImageTexture.create_from_image(img)
		_:
			var img: Image = _blank_img(16, 16)
			_rect(img, 4, 4, 8, 8, Color("#38bdf8"))
			_rect(img, 6, 6, 4, 4, Color("#fef08a"))
			_add_outline(img)
			return ImageTexture.create_from_image(img)
