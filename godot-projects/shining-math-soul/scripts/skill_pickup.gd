class_name SkillPickup
extends Area2D
## Zero-Pause 1-of-3 Ground Skill Pedestal (walk into 1 to apply and dismiss siblings).

signal picked(pickup: SkillPickup, player_idx: int)

const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

var group_id: int = 0
var owner_player_idx: int = 0
var option_data: Dictionary = {}

var _ring: Polygon2D
var _icon_sp: Sprite2D
var _title_lbl: Label
var _desc_panel: PanelContainer
var _desc_lbl: Label
var _age: float = 0.0
var _chosen: bool = false

func _ready() -> void:
	add_to_group("skill_pickup")
	collision_layer = 16
	collision_mask = 2

	var col := CollisionShape2D.new()
	var sh := CircleShape2D.new()
	sh.radius = 17.0
	col.shape = sh
	add_child(col)

	var elem_col: Color = CombatSystem.element_color(str(option_data.get("element", "light")))

	_ring = Polygon2D.new()
	var pts := PackedVector2Array()
	for i: int in range(24):
		var a: float = float(i) * (TAU / 24.0)
		pts.append(Vector2(cos(a), sin(a)) * 18.0)
	_ring.polygon = pts
	_ring.color = Color(elem_col.r, elem_col.g, elem_col.b, 0.28)
	_ring.z_index = -1
	add_child(_ring)

	_icon_sp = Sprite2D.new()
	_icon_sp.texture = PixelArt.get_tex("loot_ore")
	_icon_sp.modulate = elem_col
	_icon_sp.scale = Vector2(1.15, 1.15)
	add_child(_icon_sp)

	var nm: String = str(option_data.get("name", "สกิล"))
	if nm.length() > 16:
		nm = nm.substr(0, 15) + "..."
	var lv: int = int(option_data.get("next_lv", 1))
	_title_lbl = Label.new()
	_title_lbl.text = "%s Lv.%d" % [nm, lv]
	_title_lbl.position = Vector2(-64, -30)
	_title_lbl.custom_minimum_size = Vector2(128, 16)
	_title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title_lbl.add_theme_font_override("font", THAI_FONT)
	_title_lbl.add_theme_font_size_override("font_size", 10)
	_title_lbl.add_theme_color_override("font_color", Color("#fef08a"))
	_title_lbl.add_theme_color_override("font_outline_color", Color("#0b0f1e"))
	_title_lbl.add_theme_constant_override("outline_size", 3)
	add_child(_title_lbl)

	_desc_panel = PanelContainer.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.05, 0.08, 0.16, 0.90)
	sb.border_color = elem_col
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(6)
	sb.content_margin_left = 6
	sb.content_margin_right = 6
	sb.content_margin_top = 2
	sb.content_margin_bottom = 2
	_desc_panel.add_theme_stylebox_override("panel", sb)
	_desc_panel.position = Vector2(-78, 18)
	_desc_panel.visible = false
	_desc_panel.z_index = 30
	add_child(_desc_panel)

	var d_txt: String = str(option_data.get("desc", ""))
	if d_txt.length() > 36:
		d_txt = d_txt.substr(0, 35) + "..."
	_desc_lbl = Label.new()
	_desc_lbl.text = d_txt
	_desc_lbl.add_theme_font_override("font", THAI_FONT)
	_desc_lbl.add_theme_font_size_override("font_size", 9)
	_desc_lbl.add_theme_color_override("font_color", Color("#e2e8f0"))
	_desc_panel.add_child(_desc_lbl)

	body_entered.connect(_on_body_entered)

func _process(delta: float) -> void:
	_age += delta
	if _icon_sp:
		_icon_sp.position.y = sin(_age * 4.5) * 2.5
	if _ring:
		var sc: float = 0.95 + 0.12 * sin(_age * 5.0)
		_ring.scale = Vector2(sc, sc)

func update_proximity(hero_pos: Vector2) -> void:
	if _desc_panel:
		_desc_panel.visible = global_position.distance_to(hero_pos) <= 58.0

func _on_body_entered(body: Node) -> void:
	if _chosen or _age < 0.25 or not body.is_in_group("hero"):
		return
	var p_idx: int = int(body.get("player_idx")) if "player_idx" in body else 0
	if GameState.is_two_player() and p_idx != owner_player_idx:
		return
	_chosen = true
	call_deferred("_emit_picked", p_idx)

func _emit_picked(p_idx: int) -> void:
	picked.emit(self, p_idx)
