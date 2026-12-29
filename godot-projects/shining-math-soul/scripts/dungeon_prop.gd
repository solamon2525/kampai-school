class_name DungeonProp
extends Area2D
## Destructible Shining Soul II Props: Wooden Barrels, Supply Crates & Treasure/Mimic Chests.
## Smashing drops Ores, Herbs, Antidotes, ? Mystery Gear, or awakens a Mimic ambush!

signal broken(prop: DungeonProp, pos: Vector2, is_mimic_trap: bool)

var prop_kind: String = "barrel" # barrel | crate | chest
var is_mimic_trap: bool = false
var hp: float = 24.0
var _sp: Sprite2D
var _broken: bool = false

func _ready() -> void:
	add_to_group("dungeon_prop")
	collision_layer = 8
	collision_mask = 2

	var col := CollisionShape2D.new()
	var sh := CircleShape2D.new()
	sh.radius = 11.0
	col.shape = sh
	add_child(col)

	var shadow := Sprite2D.new()
	shadow.texture = PixelArt.get_tex("shadow")
	shadow.position = Vector2(0, 8)
	shadow.z_index = -2
	add_child(shadow)

	_sp = Sprite2D.new()
	_sp.texture = PixelArt.get_tex("prop_" + prop_kind)
	add_child(_sp)

	body_entered.connect(_on_body_entered)

func configure(kind: String, mimic: bool = false) -> void:
	prop_kind = kind
	is_mimic_trap = mimic
	hp = 30.0 if kind == "chest" else 20.0
	if _sp:
		_sp.texture = PixelArt.get_tex("prop_" + prop_kind)

func _on_body_entered(body: Node) -> void:
	if _broken or not body.is_in_group("hero"):
		return
	# Walking/Dashing into chests or barrels smashes them immediately!
	hit_prop(40.0)

func hit_prop(dmg: float) -> void:
	if _broken:
		return
	hp -= dmg
	if _sp:
		KampaiJuice.pop(_sp, Vector2(1.22, 0.80), 0.12)
	if hp <= 0.0:
		_broken = true
		call_deferred("_emit_broken")

func _emit_broken() -> void:
	AudioSynth.play_varied("barrel_smash")
	broken.emit(self, global_position, is_mimic_trap)
	queue_free()
