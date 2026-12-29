class_name SkillPickup
extends Area2D
## Non-blocking World-Space Skill Pedestal (1-of-3 Ground Choice) for Math Survivors v6.0.
## Drops directly into the arena on Level Up or Boss Chest without pausing the game.
## Walking into one pedestal grants that upgrade immediately and dismisses the sibling choices.

signal picked(pickup: SkillPickup, picker_idx: int)

const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

var owner_idx: int = 0
var drop_group_id: int = 0
var source_kind: String = "levelup"
var option: Dictionary = {}
var target_heroes: Array[MathHero] = []

var _consumed: bool = false
var _grace: float = 0.35
var _age: float = 0.0
var _accent_col: Color = Color("#38bdf8")

var _visual: Node2D
var _ring_outer: Polygon2D
var _glow_sp: Sprite2D
var _icon_sp: Sprite2D
var _title_lbl: Label
var _desc_lbl: Label
var _owner_lbl: Label

static func get_accent_color(opt: Dictionary) -> Color:
	if bool(opt.get("isEvo", false)):
		return Color("#f472b6")
	if bool(opt.get("isRelic", false)) or str(opt.get("kind", "")) == "relic":
		return Color("#2dd4bf")
	if bool(opt.get("isMastery", false)) or str(opt.get("kind", "")) == "mastery":
		return Color("#facc15")
	if str(opt.get("kind", "")) == "weapon":
		return Color("#38bdf8")
	return Color("#4ade80")

static func get_icon_tex_key(opt: Dictionary) -> String:
	var kind: String = str(opt.get("kind", "heal"))
	var cid: String = str(opt.get("id", ""))
	if kind == "mastery":
		return "item_mastery_shard"
	if kind == "relic":
		return "relic_chest"
	if kind == "evolution":
		match cid:
			"orbs": return "evo_orb"
			"boomerang": return "evo_disc"
			_: return "evo_bolt"
	if kind == "weapon":
		match cid:
			"wand": return "wand_bolt"
			"orbs": return "pi_orb"
			"lightning": return "skill_lightning"
			"boomerang": return "boomerang"
			"nova": return "skill_nova"
			"fraction_beam": return "skill_beam"
			"matrix_mine": return "matrix_mine"
			"prism_turret": return "prism_drone"
			_: return "wand_bolt"
	if kind == "passive":
		match cid:
			"haste": return "skill_haste"
			"boots": return "skill_boots"
			"magnet": return "item_magnet_all"
			"vitality": return "skill_vitality"
			_: return "item_mastery_shard"
	return "item_potion_hp"

func setup(p_owner_idx: int, p_group_id: int, p_opt: Dictionary, p_heroes: Array[MathHero], p_source: String = "levelup") -> void:
	owner_idx = p_owner_idx
	drop_group_id = p_group_id
	option = p_opt.duplicate(true)
	target_heroes = p_heroes
	source_kind = p_source
	_accent_col = get_accent_color(option)

func _ready() -> void:
	collision_layer = 16
	collision_mask = 2

	var col := CollisionShape2D.new()
	var circ := CircleShape2D.new()
	circ.radius = 20.0
	col.shape = circ
	add_child(col)

	# Ground pedestal ring
	_ring_outer = Polygon2D.new()
	var pts := PackedVector2Array()
	for i: int in range(24):
		var a: float = float(i) * (TAU / 24.0)
		pts.append(Vector2(cos(a), sin(a)) * 21.0)
	_ring_outer.polygon = pts
	_ring_outer.color = Color(_accent_col.r, _accent_col.g, _accent_col.b, 0.28)
	_ring_outer.z_index = -1
	add_child(_ring_outer)

	# Crisp perimeter ring stroke
	var border := Line2D.new()
	border.width = 2.4
	border.default_color = Color(_accent_col.r, _accent_col.g, _accent_col.b, 0.92)
	border.closed = true
	for i2: int in range(24):
		var a2: float = float(i2) * (TAU / 24.0)
		border.add_point(Vector2(cos(a2), sin(a2)) * 21.0)
	add_child(border)

	_visual = Node2D.new()
	_visual.position = Vector2(0.0, -30.0)
	add_child(_visual)

	var add_mat := CanvasItemMaterial.new()
	add_mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD

	_glow_sp = Sprite2D.new()
	_glow_sp.texture = PixelArt.get_tex("glow_dot")
	_glow_sp.material = add_mat
	_glow_sp.modulate = Color(_accent_col.r, _accent_col.g, _accent_col.b, 0.80)
	_glow_sp.scale = Vector2(2.1, 2.1)
	_visual.add_child(_glow_sp)

	_icon_sp = Sprite2D.new()
	_icon_sp.texture = PixelArt.get_tex(get_icon_tex_key(option))
	_icon_sp.scale = Vector2(1.2, 1.2)
	_visual.add_child(_icon_sp)

	var short_name: String = str(option.get("name", "สกิล"))
	if short_name.length() > 16:
		short_name = short_name.substr(0, 15) + "…"
	var tag_lv: String = "EVO!" if bool(option.get("isEvo", false)) else ("RELIC" if str(option.get("kind", "")) == "relic" else ("Lv.%d" % int(option.get("nextLv", 1)) if str(option.get("kind", "")) != "heal" else "+HP"))

	_title_lbl = Label.new()
	_title_lbl.text = "%s\n%s" % [short_name, tag_lv]
	_title_lbl.position = Vector2(-56, -42)
	_title_lbl.custom_minimum_size = Vector2(112, 26)
	_title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title_lbl.add_theme_font_override("font", THAI_FONT)
	_title_lbl.add_theme_font_size_override("font_size", 9)
	_title_lbl.add_theme_color_override("font_color", Color("#fef08a") if bool(option.get("isMastery", false)) or bool(option.get("isEvo", false)) else Color("#ffffff"))
	_title_lbl.add_theme_color_override("font_outline_color", Color("#0f172a"))
	_title_lbl.add_theme_constant_override("outline_size", 3)
	_title_lbl.z_index = 12
	add_child(_title_lbl)

	_desc_lbl = Label.new()
	var desc_s: String = str(option.get("desc", ""))
	if desc_s.length() > 38:
		desc_s = desc_s.substr(0, 37) + "…"
	_desc_lbl.text = desc_s
	_desc_lbl.position = Vector2(-68, 22)
	_desc_lbl.custom_minimum_size = Vector2(136, 18)
	_desc_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_desc_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_desc_lbl.add_theme_font_override("font", THAI_FONT)
	_desc_lbl.add_theme_font_size_override("font_size", 8)
	_desc_lbl.add_theme_color_override("font_color", Color("#f8fafc"))
	_desc_lbl.add_theme_color_override("font_outline_color", Color("#0f172a"))
	_desc_lbl.add_theme_constant_override("outline_size", 3)
	var d_bg := StyleBoxFlat.new()
	d_bg.bg_color = Color(0.06, 0.09, 0.16, 0.86)
	d_bg.corner_radius_top_left = 4
	d_bg.corner_radius_top_right = 4
	d_bg.corner_radius_bottom_left = 4
	d_bg.corner_radius_bottom_right = 4
	d_bg.content_margin_left = 4
	d_bg.content_margin_right = 4
	d_bg.content_margin_top = 2
	d_bg.content_margin_bottom = 2
	_desc_lbl.add_theme_stylebox_override("normal", d_bg)
	_desc_lbl.visible = false
	_desc_lbl.z_index = 14
	add_child(_desc_lbl)

	if GameState.is_two_player():
		_owner_lbl = Label.new()
		_owner_lbl.text = "P1" if owner_idx == 0 else "P2"
		_owner_lbl.position = Vector2(-16, -54)
		_owner_lbl.custom_minimum_size = Vector2(32, 12)
		_owner_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_owner_lbl.add_theme_font_override("font", THAI_FONT)
		_owner_lbl.add_theme_font_size_override("font_size", 9)
		_owner_lbl.add_theme_color_override("font_color", Color("#38bdf8") if owner_idx == 0 else Color("#fb923c"))
		_owner_lbl.add_theme_color_override("font_outline_color", Color("#0f172a"))
		_owner_lbl.add_theme_constant_override("outline_size", 3)
		_owner_lbl.z_index = 13
		add_child(_owner_lbl)

	# Drop-in bounce animation
	var tw: Tween = create_tween()
	tw.tween_property(_visual, "position:y", 0.0, 0.30).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)

	body_entered.connect(_on_body_entered)

func _physics_process(delta: float) -> void:
	if _consumed:
		return
	_age += delta
	if _grace > 0.0:
		_grace = maxf(0.0, _grace - delta)
		if _grace <= 0.0:
			_check_overlap_now()

	if _age >= 0.30 and is_instance_valid(_visual):
		_visual.position.y = sin(_age * 4.2) * 3.0
	if is_instance_valid(_glow_sp):
		var pulse: float = 1.9 + sin(_age * 5.2) * 0.28
		_glow_sp.scale = Vector2(pulse, pulse)
	if is_instance_valid(_ring_outer):
		_ring_outer.rotation += delta * 0.8

	# Show proximity detail description only when owner hero walks very close (<= 58px)
	if is_instance_valid(_desc_lbl) and owner_idx < target_heroes.size():
		var h: MathHero = target_heroes[owner_idx]
		if is_instance_valid(h) and h.is_alive_active():
			_desc_lbl.visible = global_position.distance_to(h.global_position) <= 58.0
		else:
			_desc_lbl.visible = false

func _check_overlap_now() -> void:
	if _consumed or owner_idx >= target_heroes.size():
		return
	var h: MathHero = target_heroes[owner_idx]
	if is_instance_valid(h) and h.is_alive_active() and global_position.distance_to(h.global_position) <= 26.0:
		_trigger_pick(h.player_idx)

func _on_body_entered(body: Node2D) -> void:
	if _consumed or _grace > 0.0 or not (body is MathHero):
		return
	var h: MathHero = body as MathHero
	if not h.is_alive_active():
		return
	if h.player_idx != owner_idx:
		return
	_trigger_pick(h.player_idx)

func _trigger_pick(p_idx: int) -> void:
	if _consumed:
		return
	_consumed = true
	set_deferred("monitoring", false)
	call_deferred("_finish_pick", p_idx)

func _finish_pick(p_idx: int) -> void:
	picked.emit(self, p_idx)
	queue_free()

func dismiss_unpicked() -> void:
	if _consumed:
		return
	_consumed = true
	set_deferred("monitoring", false)
	var tw: Tween = create_tween().set_parallel(true)
	tw.tween_property(self, "scale", Vector2(0.15, 0.15), 0.18).set_ease(Tween.EASE_IN)
	tw.tween_property(self, "modulate:a", 0.0, 0.18)
	tw.chain().tween_callback(queue_free)
