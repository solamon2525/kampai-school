class_name LootDrop
extends Area2D
## Ground Loot Drop with Shining Soul II Rarity Pillars & Deferred Area2D Pickup (zero physics flush errors).
## Supports: xp_gem, ore, mystery_gear, monster_card, herb, antidote.

signal collected(drop: LootDrop, player_idx: int)

const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

var loot_kind: String = "xp_gem"
var payload: Dictionary = {}
var tint: Color = Color.WHITE
var label_text: String = ""

var _sp: Sprite2D
var _beam: ColorRect
var _lbl: Label
var _age: float = 0.0
var _picked: bool = false

func _ready() -> void:
	add_to_group("loot_drop")
	collision_layer = 16
	collision_mask = 2

	var col := CollisionShape2D.new()
	var sh := CircleShape2D.new()
	sh.radius = 13.0
	col.shape = sh
	add_child(col)

	if loot_kind in ["mystery_gear", "monster_card", "ore"]:
		_beam = ColorRect.new()
		_beam.size = Vector2(10.0, 44.0)
		_beam.position = Vector2(-5.0, -42.0)
		_beam.color = Color(tint.r, tint.g, tint.b, 0.42)
		_beam.z_index = -1
		add_child(_beam)

	_sp = Sprite2D.new()
	_sp.texture = _tex_for_kind()
	_sp.modulate = tint if loot_kind == "ore" else Color.WHITE
	add_child(_sp)

	if not label_text.is_empty():
		_lbl = Label.new()
		_lbl.text = label_text
		_lbl.position = Vector2(-52, -26)
		_lbl.custom_minimum_size = Vector2(104, 14)
		_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_lbl.add_theme_font_override("font", THAI_FONT)
		_lbl.add_theme_font_size_override("font_size", 9)
		_lbl.add_theme_color_override("font_color", tint)
		_lbl.add_theme_color_override("font_outline_color", Color("#0b0f1e"))
		_lbl.add_theme_constant_override("outline_size", 3)
		add_child(_lbl)

	body_entered.connect(_on_body_entered)

func _tex_for_kind() -> Texture2D:
	match loot_kind:
		"mystery_gear": return PixelArt.get_tex("loot_mystery")
		"monster_card": return PixelArt.get_tex("loot_card")
		"ore": return PixelArt.get_tex("loot_ore")
		"herb": return PixelArt.get_tex("loot_herb")
		"antidote": return PixelArt.get_tex("loot_antidote")
		_: return PixelArt.get_tex("xp_gem")

func _process(delta: float) -> void:
	_age += delta
	if _sp:
		_sp.position.y = sin(_age * 5.2) * 2.2
	if _beam:
		_beam.modulate.a = 0.32 + 0.22 * sin(_age * 6.5)

func pull_toward(target: Vector2, delta: float) -> void:
	if _picked or loot_kind != "xp_gem":
		return
	var d: Vector2 = target - global_position
	var dist: float = d.length()
	if dist > 1.0 and dist < GameState.get_player_stat(0, "pickup_radius"):
		global_position += d.normalized() * 195.0 * delta

func _on_body_entered(body: Node) -> void:
	if _picked or not body.is_in_group("hero"):
		return
	_picked = true
	var p_idx: int = int(body.get("player_idx")) if "player_idx" in body else 0
	call_deferred("_emit_collected", p_idx)

func _emit_collected(p_idx: int) -> void:
	collected.emit(self, p_idx)
	queue_free()
