class_name FieldItem
extends Area2D

signal picked_up(item: FieldItem, picker_idx: int)
signal expired(item: FieldItem)

const ITEM_META: Dictionary = {
	"potion_hp": {"tex": "item_potion_hp", "color": Color("#fb7185"), "label": "🍖 ยาฟื้นฟู"},
	"magnet_all": {"tex": "item_magnet_all", "color": Color("#38bdf8"), "label": "🧲 แม่เหล็กทั้งจอ"},
	"math_bomb": {"tex": "item_math_bomb", "color": Color("#facc15"), "label": "💣 ระเบิดสมการ"},
	"fury_orb": {"tex": "item_fury_orb", "color": Color("#fb923c"), "label": "⚡ โอเวอร์ไดรฟ์"},
	"aegis_orb": {"tex": "item_aegis_orb", "color": Color("#67e8f9"), "label": "🛡️ เกราะอมตะ"},
	"mastery_shard": {"tex": "item_mastery_shard", "color": Color("#c084fc"), "label": "🔮 ผลึกมาสเตอรี่"},
	"relic_chest": {"tex": "relic_chest", "color": Color("#facc15"), "label": "💎 หีบวัตถุโบราณ"},
}

var item_kind: String = "potion_hp"
var target_heroes: Array[MathHero] = []
var _picked: bool = false
var _age: float = 0.0
var _max_age: float = 22.0
var _base_y: float = 0.0
var _sprite: Sprite2D

func setup(p_kind: String, p_heroes: Array[MathHero]) -> void:
	item_kind = p_kind if ITEM_META.has(p_kind) else "potion_hp"
	target_heroes = p_heroes

func _ready() -> void:
	collision_layer = 16
	collision_mask = 2
	z_index = 5
	_base_y = position.y

	var meta: Dictionary = ITEM_META[item_kind]
	var col: Color = meta["color"]

	# Soft halo ring so field loot clearly stands out from floor tiles
	var halo := Polygon2D.new()
	var pts := PackedVector2Array()
	for i: int in range(18):
		var a: float = float(i) * (TAU / 18.0)
		pts.append(Vector2(cos(a), sin(a)) * 13.0)
	halo.polygon = pts
	halo.color = Color(col.r, col.g, col.b, 0.24)
	halo.z_index = -1
	add_child(halo)

	_sprite = Sprite2D.new()
	_sprite.texture = PixelArt.get_tex(str(meta["tex"]))
	add_child(_sprite)

	var cshape := CollisionShape2D.new()
	var circ := CircleShape2D.new()
	circ.radius = 14.0
	cshape.shape = circ
	add_child(cshape)

	body_entered.connect(_on_body_entered)

func _physics_process(delta: float) -> void:
	if _picked:
		return
	_age += delta
	if _age >= _max_age:
		_picked = true
		expired.emit(self)
		queue_free()
		return
	if _sprite:
		_sprite.position.y = sin(_age * 5.0) * 2.5
		if _age > _max_age - 4.0:
			_sprite.modulate.a = 0.35 if int(_age * 10.0) % 2 == 0 else 1.0

	# Gentle magnetic pull when hero walks close (58px)
	var nearest: MathHero = null
	var best_d: float = 58.0
	for h: MathHero in target_heroes:
		if is_instance_valid(h) and h.is_alive_active():
			var d: float = global_position.distance_to(h.global_position)
			if d < best_d:
				best_d = d
				nearest = h
	if nearest != null:
		global_position += (nearest.global_position - global_position).normalized() * 240.0 * delta

func _on_body_entered(body: Node2D) -> void:
	if _picked or not (body is MathHero):
		return
	var h: MathHero = body as MathHero
	if not h.is_alive_active():
		return
	_picked = true
	set_deferred("monitoring", false)
	call_deferred("_finish_pickup", h.player_idx)

func _finish_pickup(p_idx: int) -> void:
	picked_up.emit(self, p_idx)
	queue_free()
