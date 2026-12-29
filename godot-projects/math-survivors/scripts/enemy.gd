class_name ArenaEnemy
extends CharacterBody2D
## Data-Driven Arena Enemy & Multi-Phase Boss for Math Survivors v5.0.
## Supports all 18 monsters across 6 tactical families, 6 Elite Affixes with
## combined hit-flash + outline aura shader, and 4 unique Multi-Phase Bosses
## with Phase 2 Equation Shield breaks.

signal defeated(enemy: ArenaEnemy, killer_idx: int)
signal boss_attack_requested(boss: ArenaEnemy, target_pos: Vector2, pattern: String)
signal boss_phase_shifted(boss: ArenaEnemy)
signal enemy_shot_requested(enemy: ArenaEnemy, origin: Vector2, dir: Vector2, speed: float, dmg: float, color: Color)
signal hazard_requested(enemy: ArenaEnemy, pos: Vector2, rad: float, warn_sec: float, dmg: float, kind: String)
signal summon_requested(enemy: ArenaEnemy, monster_id: String, count: int, origin: Vector2, hp_scale: float)
signal heal_pulse_requested(enemy: ArenaEnemy, origin: Vector2, rad: float, pct: float)
signal beacon_buff_requested(enemy: ArenaEnemy, origin: Vector2, rad: float, dur: float, dmg_reduction: float)
signal bomber_exploded(enemy: ArenaEnemy, origin: Vector2, rad: float, hero_dmg: float, friendly_dmg: float)
signal vortex_pulse_requested(enemy: ArenaEnemy, origin: Vector2, rad: float)
signal fled_away(enemy: ArenaEnemy)

const ELITE_AURA_SHADER: Shader = preload("res://shaders/elite_aura.gdshader")
const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

# Legacy fallback map if ContentRegistry is not ready during isolated unit tests
const ARCHETYPES: Dictionary = {
	"slime": {"name": "สไลม์บวกเลข", "family": "swarm", "behavior": "hopper", "hp": 22.0, "speed": 56.0, "radius": 11.0, "dmg": 8.0, "xp": 10, "score": 12, "color": "#38bdf8", "frames": ["slime_0", "slime_1"]},
	"bat": {"name": "ค้างคาวลบเลข", "family": "charger", "behavior": "flanker", "hp": 18.0, "speed": 88.0, "radius": 10.0, "dmg": 9.0, "xp": 14, "score": 16, "color": "#c084fc", "frames": ["bat_0", "bat_1"]},
	"golem": {"name": "โกเลมสูตรคูณ", "family": "charger", "behavior": "bruiser", "hp": 64.0, "speed": 42.0, "radius": 14.0, "dmg": 15.0, "xp": 30, "score": 34, "color": "#f59e0b", "frames": ["golem_0", "golem_1"]},
	"knight": {"name": "อัศวินโล่ตัวหาร", "family": "support", "behavior": "shielded", "hp": 84.0, "speed": 62.0, "radius": 13.0, "dmg": 15.0, "xp": 36, "score": 40, "color": "#f43f5e", "frames": ["knight_0", "knight_1"]},
	"boss_slime_king": {"name": "👑 ราชาสไลม์บวกลบ", "family": "boss", "behavior": "boss", "hp": 420.0, "speed": 58.0, "radius": 21.0, "dmg": 20.0, "xp": 160, "score": 360, "color": "#38bdf8", "frames": ["boss_slime_0", "boss_slime_1"]},
}

var enemy_type: String = "slime"
var family: String = "swarm"
var behavior: String = "hopper"
var behavior_params: Dictionary = {}
var display_name: String = "สไลม์บวกเลข"
var boss_act: int = 0
var hp: float = 22.0
var max_hp: float = 22.0
var move_speed: float = 56.0
var hit_radius: float = 11.0
var contact_dmg: float = 8.0
var xp_reward: int = 10
var score_reward: int = 12
var burst_color: Color = Color("#38bdf8")
var sprite_frames_keys: Array = ["slime_0", "slime_1"]

var is_boss: bool = false
var boss_phase: int = 1
var boss_phase2_threshold: float = 0.50
var boss_shield_active: bool = false
var boss_shield_charges: int = 0
var boss_max_shield_charges: int = 1
var boss_armor_reduction: float = 0.0
var boss_barrier: float = 0.0
var boss_vulnerable_timer: float = 0.0
var boss_p1_patterns: Array = ["slam_ring"]
var boss_p2_patterns: Array = ["radial_6"]
var _boss_pattern_cursor: int = 0
var _boss_atk_base_cd: float = 3.8
var _boss_atk_p2_cd: float = 2.8

var is_fortified: bool = false
var beacon_shield_timer: float = 0.0
var beacon_dmg_reduction: float = 0.0
var _hydra_burst_done: bool = false

var affix_id: String = ""
var affix_name: String = ""
var affix_color: Color = Color.TRANSPARENT
var affix_dmg_reduction: float = 0.0
var visual_scale: float = 1.0

var alive: bool = true
var orb_cd: float = 0.0
var slow_timer: float = 0.0
var slow_mult: float = 0.55
var stun_timer: float = 0.0
var enrage_timer: float = 0.0
var prime_shattered: bool = false
var suppress_split_on_death: bool = false
var twin_group_id: int = -1
var last_hit_by: int = 0
var facing_dir: Vector2 = Vector2.RIGHT
var target_heroes: Array[MathHero] = []

var _anim: AnimatedSprite2D
var _mat: ShaderMaterial
var _hp_bg: ColorRect
var _hp_fill: ColorRect
var _shield_ring: Polygon2D
var _badge_lbl: Label
var _telegraph_line: Line2D
var _flash: float = 0.0

var _age: float = 0.0
var _behavior_cd: float = 1.4
var _action_state: String = "chase"
var _state_timer: float = 0.0
var _charge_dir: Vector2 = Vector2.RIGHT
var _sniper_dir: Vector2 = Vector2.RIGHT
var _summon_total: int = 0
var _vortex_cd: float = 3.5
var _escape_timer: float = 15.0
var _boss_atk_cd: float = 3.2
var _flank_sign: float = 1.0
var _prime_badge_val: int = 13
var _attack_anim_timer: float = 0.0
var _base_sprite_offset: Vector2 = Vector2.ZERO

func _autoload(name_str: String) -> Node:
	var ml: MainLoop = Engine.get_main_loop()
	if ml is SceneTree:
		return (ml as SceneTree).root.get_node_or_null(name_str)
	return null

func _play_sfx(key: String) -> void:
	var synth: Node = _autoload("AudioSynth")
	if synth != null:
		synth.call("play_sfx", key)

func setup(
	p_type: String,
	act_hp_mult: float,
	act_spd_mult: float,
	p_boss: bool = false,
	p_custom_name: String = "",
	p_act_idx: int = 0,
	p_affix_id: String = "",
	p_hp_scale: float = 1.0
) -> void:
	is_boss = p_boss
	boss_act = p_act_idx
	var cr: Node = _autoload("ContentRegistry")
	var gs: Node = _autoload("GameState")
	var resolved_type: String = p_type
	var def: Dictionary = {}
	if p_boss:
		if cr != null and (cr.get("bosses") as Dictionary).has(p_type):
			def = cr.call("get_boss", p_type) as Dictionary
		elif cr != null:
			def = cr.call("get_boss_for_act", p_act_idx + 1) as Dictionary
			resolved_type = str(def.get("id", "boss_slime_king"))
		if def.is_empty():
			def = ARCHETYPES["boss_slime_king"]
			resolved_type = "boss_slime_king"
	else:
		if cr != null:
			def = cr.call("get_monster", p_type) as Dictionary
		if def.is_empty():
			def = ARCHETYPES.get(p_type, ARCHETYPES["slime"])
		resolved_type = str(def.get("id", p_type))

	enemy_type = resolved_type
	family = str(def.get("family", "boss" if p_boss else "swarm"))
	behavior = "boss" if p_boss else str(def.get("behavior", "hopper"))
	behavior_params = (def.get("behavior_params", {}) as Dictionary).duplicate(true)
	display_name = p_custom_name if not p_custom_name.is_empty() else str(def.get("name", "สไลม์"))

	var coop_boss_mult: float = 1.55 if (p_boss and gs != null and str(gs.get("mode")) == "coop_team") else 1.0
	var base_hp: float = float(def.get("hp", 22.0))
	max_hp = base_hp * act_hp_mult * p_hp_scale * coop_boss_mult
	move_speed = float(def.get("speed", 56.0)) * act_spd_mult
	hit_radius = float(def.get("radius", 11.0))
	contact_dmg = float(def.get("dmg", 8.0))
	xp_reward = int(def.get("xp", 10))
	score_reward = int(def.get("score", 12))
	burst_color = Color(str(def.get("color", "#38bdf8")))
	sprite_frames_keys = (def.get("frames", ["slime_0", "slime_1"]) as Array).duplicate()

	if p_boss:
		boss_phase = 1
		boss_phase2_threshold = float(def.get("phase2_threshold", 0.50))
		boss_shield_active = false
		boss_shield_charges = 0
		boss_max_shield_charges = maxi(1, int(def.get("shield_charges", 1)))
		boss_armor_reduction = float(def.get("armor_reduction", 0.18))
		boss_barrier = 0.0
		boss_vulnerable_timer = 0.0
		_boss_atk_base_cd = float(def.get("attack_cd", 3.4))
		_boss_atk_p2_cd = float(def.get("phase2_cd", 2.4))
		_boss_atk_cd = _boss_atk_base_cd * 0.75
		boss_p1_patterns = (def.get("p1_patterns", ["slam_ring"]) as Array).duplicate()
		boss_p2_patterns = (def.get("p2_patterns", ["radial_6"]) as Array).duplicate()
	elif not p_affix_id.is_empty() and cr != null:
		var aff: Dictionary = cr.call("get_affix", p_affix_id) as Dictionary
		if not aff.is_empty():
			affix_id = p_affix_id
			affix_name = str(aff.get("name", ""))
			affix_color = Color(str(aff.get("color", "#facc15")))
			max_hp *= float(aff.get("hp_mult", 1.8))
			move_speed *= float(aff.get("speed_mult", 1.0))
			affix_dmg_reduction = float(aff.get("dmg_reduction", 0.0))
			visual_scale = float(aff.get("scale", 1.22))
			hit_radius *= clampf(visual_scale, 1.0, 1.28)
			xp_reward = int(round(float(xp_reward) * 2.2))
			score_reward = int(round(float(score_reward) * 2.5))
			display_name = "%s%s %s" % [str(aff.get("icon", "★")), affix_name, display_name]

	hp = max_hp
	var wrng: RandomNumberGenerator = (gs.get("wave_rng") as RandomNumberGenerator) if gs != null else null
	_flank_sign = -1.0 if ((wrng.randi() if wrng != null else randi()) % 2 == 0) else 1.0
	if behavior == "prime_armor":
		var badges: Array = behavior_params.get("prime_badges", [7, 11, 13, 17, 19, 23, 29]) as Array
		if not badges.is_empty():
			_prime_badge_val = int(badges[(wrng.randi() if wrng != null else randi()) % badges.size()])
	elif behavior == "treasure_flee":
		_escape_timer = float(behavior_params.get("escape_sec", 15.0))
	elif behavior == "ranged" or behavior == "artillery" or behavior == "sniper" or behavior == "spread_caster":
		_behavior_cd = float(behavior_params.get("fire_cd", 3.0)) * 0.65
	elif behavior == "healer":
		_behavior_cd = float(behavior_params.get("heal_cd", 4.0)) * 0.7
	elif behavior == "aura_buffer":
		_behavior_cd = float(behavior_params.get("buff_cd", 2.6)) * 0.65
	elif behavior == "gravity_well":
		_behavior_cd = float(behavior_params.get("well_cd", 3.8)) * 0.7
	elif behavior == "dash_feint":
		_behavior_cd = float(behavior_params.get("feint_cd", 2.4)) * 0.65
	elif behavior == "summoner":
		_behavior_cd = float(behavior_params.get("summon_cd", 5.5)) * 0.65
	elif behavior == "teleporter":
		_behavior_cd = float(behavior_params.get("blink_cd", 4.8)) * 0.7
	elif behavior == "charger":
		_behavior_cd = 1.6
	elif behavior == "trail_hazard":
		_behavior_cd = float(behavior_params.get("trail_cd", 1.35))
	if gs != null and not p_boss and int(gs.get("wrong_penalty_tier")) > 0:
		is_fortified = true

func _ready() -> void:
	add_to_group("enemies")
	collision_layer = 4
	collision_mask = 1

	var sh := Sprite2D.new()
	sh.texture = PixelArt.get_tex("shadow")
	sh.position = Vector2(0, hit_radius * 0.85)
	sh.scale = Vector2(1.55, 1.25) if is_boss else Vector2(0.9 * visual_scale, 0.9 * visual_scale)
	add_child(sh)

	_anim = AnimatedSprite2D.new()
	_anim.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_anim.sprite_frames = PixelArt.get_enemy_frames(enemy_type, is_boss, sprite_frames_keys)
	_base_sprite_offset = PixelArt.get_sprite_offset(enemy_type)
	_anim.offset = _base_sprite_offset
	_anim.play(&"move")
	_anim.scale = Vector2(visual_scale, visual_scale)
	_mat = ShaderMaterial.new()
	_mat.shader = ELITE_AURA_SHADER
	_anim.material = _mat
	add_child(_anim)

	_refresh_aura_shader()

	var col := CollisionShape2D.new()
	var circ := CircleShape2D.new()
	circ.radius = hit_radius
	col.shape = circ
	add_child(col)

	if is_boss or not affix_id.is_empty() or is_fortified or behavior == "prime_armor" or behavior == "treasure_flee" or behavior == "hydra_phase":
		_ensure_hp_bar()

	if behavior == "prime_armor":
		_badge_lbl = Label.new()
		_badge_lbl.text = str(_prime_badge_val)
		_badge_lbl.position = Vector2(-14, -hit_radius - 26)
		_badge_lbl.custom_minimum_size = Vector2(28, 14)
		_badge_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_badge_lbl.add_theme_font_override("font", THAI_FONT)
		_badge_lbl.add_theme_font_size_override("font_size", 10)
		_badge_lbl.add_theme_color_override("font_color", Color("#fef08a"))
		_badge_lbl.add_theme_color_override("font_outline_color", Color("#0f172a"))
		_badge_lbl.add_theme_constant_override("outline_size", 3)
		add_child(_badge_lbl)

	if is_boss:
		_shield_ring = Polygon2D.new()
		var pts := PackedVector2Array()
		for k: int in range(28):
			var a: float = float(k) * (TAU / 28.0)
			pts.append(Vector2(cos(a), sin(a)) * (hit_radius + 10.0))
		_shield_ring.polygon = pts
		_shield_ring.color = Color(0.22, 0.74, 0.97, 0.34)
		_shield_ring.visible = false
		_shield_ring.z_index = 2
		add_child(_shield_ring)

	if behavior == "charger" or behavior == "sniper":
		_telegraph_line = Line2D.new()
		_telegraph_line.width = 2.2
		_telegraph_line.default_color = Color(0.98, 0.25, 0.25, 0.85) if behavior == "charger" else Color(0.13, 0.83, 0.93, 0.85)
		_telegraph_line.visible = false
		_telegraph_line.z_index = 6
		add_child(_telegraph_line)

func _ensure_hp_bar() -> void:
	if is_instance_valid(_hp_bg) and is_instance_valid(_hp_fill):
		return
	var bw: float = 54.0 if is_boss else (30.0 if (not affix_id.is_empty() or behavior == "hydra_phase" or behavior == "prime_armor") else 24.0)
	_hp_bg = ColorRect.new()
	_hp_bg.color = Color("#0f172a")
	_hp_bg.position = Vector2(-bw * 0.5, -hit_radius - 13.0)
	_hp_bg.size = Vector2(bw, 5.0)
	add_child(_hp_bg)
	_hp_fill = ColorRect.new()
	_hp_fill.color = Color("#facc15") if behavior == "treasure_flee" else (Color("#ef4444") if (is_boss or is_fortified) else affix_color if not affix_id.is_empty() else Color("#fde047"))
	_hp_fill.position = Vector2(-bw * 0.5 + 1.0, -hit_radius - 12.0)
	_hp_fill.size = Vector2(bw - 2.0, 3.0)
	add_child(_hp_fill)
	_update_hp_bar()

func _refresh_aura_shader() -> void:
	if _mat == null:
		return
	if is_boss and boss_shield_active:
		_mat.set_shader_parameter("aura_strength", 1.0)
		_mat.set_shader_parameter("aura_color", Color("#38bdf8"))
	elif is_boss and boss_vulnerable_timer > 0.0:
		_mat.set_shader_parameter("aura_strength", 1.0)
		_mat.set_shader_parameter("aura_color", Color("#fde047"))
	elif is_boss and boss_phase >= 2:
		_mat.set_shader_parameter("aura_strength", 0.95)
		_mat.set_shader_parameter("aura_color", Color("#f43f5e"))
	elif is_fortified:
		_mat.set_shader_parameter("aura_strength", 0.88)
		_mat.set_shader_parameter("aura_color", Color("#ef4444"))
	elif beacon_shield_timer > 0.0:
		_mat.set_shader_parameter("aura_strength", 0.82)
		_mat.set_shader_parameter("aura_color", Color("#60a5fa"))
	elif not affix_id.is_empty():
		_mat.set_shader_parameter("aura_strength", 0.90)
		_mat.set_shader_parameter("aura_color", affix_color)
	elif behavior == "prime_armor" and not prime_shattered:
		_mat.set_shader_parameter("aura_strength", 0.85)
		_mat.set_shader_parameter("aura_color", Color("#facc15"))
	elif behavior == "treasure_flee":
		_mat.set_shader_parameter("aura_strength", 0.95)
		_mat.set_shader_parameter("aura_color", Color("#fde047"))
	else:
		_mat.set_shader_parameter("aura_strength", 0.0)

func apply_wrong_fortify() -> void:
	if not alive:
		return
	if is_boss:
		boss_barrier = minf(max_hp * 0.25, boss_barrier + max_hp * 0.08)
		_refresh_aura_shader()
		return
	var bonus: float = maxf(6.0, round(max_hp * 0.25))
	max_hp += bonus
	hp = minf(max_hp, hp + bonus)
	is_fortified = true
	if is_inside_tree():
		_ensure_hp_bar()
		if is_instance_valid(_hp_fill):
			_hp_fill.color = Color("#ef4444")
		_update_hp_bar()
	_refresh_aura_shader()

func apply_beacon_shield(dur: float, dmg_red: float) -> void:
	beacon_shield_timer = maxf(beacon_shield_timer, dur)
	beacon_dmg_reduction = maxf(beacon_dmg_reduction, dmg_red)
	_refresh_aura_shader()

func apply_slow(sec: float, mult: float = 0.52) -> void:
	slow_timer = maxf(slow_timer, sec)
	slow_mult = minf(slow_mult, mult) if slow_timer > 0.0 else mult

func apply_stun(sec: float) -> void:
	if is_boss:
		sec *= 0.35
	stun_timer = maxf(stun_timer, sec)

func trigger_twin_enrage() -> void:
	enrage_timer = float(behavior_params.get("enrage_dur", 4.0))

func apply_knockback(dir: Vector2, dist: float) -> void:
	if is_boss:
		dist *= 0.15
	elif behavior == "bruiser":
		var res: float = float(behavior_params.get("kb_resist", 0.75))
		dist *= (1.0 - res)
	global_position += dir.normalized() * dist

func is_hit_from_front(hit_origin: Vector2) -> bool:
	var to_hit: Vector2 = hit_origin - global_position
	if to_hit.length_squared() < 1.0:
		return false
	var half_arc: float = deg_to_rad(float(behavior_params.get("shield_arc_deg", 110.0)) * 0.5)
	return absf(facing_dir.angle_to(to_hit.normalized())) <= half_arc

func shatter_prime_armor() -> void:
	prime_shattered = true
	if is_instance_valid(_badge_lbl):
		_badge_lbl.visible = false
	_refresh_aura_shader()

func break_one_boss_shield() -> bool:
	if not boss_shield_active:
		return false
	boss_shield_charges = maxi(0, boss_shield_charges - 1)
	apply_stun(1.0)
	if boss_shield_charges <= 0:
		boss_shield_active = false
		boss_vulnerable_timer = 5.0
		if is_instance_valid(_shield_ring):
			_shield_ring.visible = false
		_refresh_aura_shader()
		return true
	_refresh_aura_shader()
	return false

func break_boss_shield() -> void:
	boss_shield_charges = 0
	boss_shield_active = false
	boss_vulnerable_timer = 5.0
	if is_instance_valid(_shield_ring):
		_shield_ring.visible = false
	_refresh_aura_shader()

func heal_percent(pct: float) -> float:
	if not alive or hp >= max_hp:
		return 0.0
	var amt: float = maxf(2.0, round(max_hp * pct))
	hp = minf(max_hp, hp + amt)
	_update_hp_bar()
	return amt

func _update_hp_bar() -> void:
	if is_instance_valid(_hp_fill) and is_instance_valid(_hp_bg):
		var max_w: float = _hp_bg.size.x - 2.0
		_hp_fill.size.x = max_w * clampf(hp / maxf(1.0, max_hp), 0.0, 1.0)

func _nearest_living_hero() -> MathHero:
	var best: MathHero = null
	var bd: float = 1e9
	for h: MathHero in target_heroes:
		if is_instance_valid(h) and h.is_alive_active():
			var d: float = h.global_position.distance_to(global_position)
			if d < bd:
				bd = d
				best = h
	return best

func _physics_process(delta: float) -> void:
	if not alive:
		return
	_age += delta
	if orb_cd > 0.0:
		orb_cd = maxf(0.0, orb_cd - delta)
	if slow_timer > 0.0:
		slow_timer = maxf(0.0, slow_timer - delta)
	else:
		slow_mult = 0.55
	if enrage_timer > 0.0:
		enrage_timer = maxf(0.0, enrage_timer - delta)
	if beacon_shield_timer > 0.0:
		beacon_shield_timer = maxf(0.0, beacon_shield_timer - delta)
		if beacon_shield_timer <= 0.0:
			beacon_dmg_reduction = 0.0
			_refresh_aura_shader()
	if boss_vulnerable_timer > 0.0:
		boss_vulnerable_timer = maxf(0.0, boss_vulnerable_timer - delta)
		if boss_vulnerable_timer <= 0.0:
			_refresh_aura_shader()
	if _flash > 0.0:
		_flash = maxf(0.0, _flash - delta * 7.5)
		if _mat:
			_mat.set_shader_parameter("flash_amount", _flash)
	if is_instance_valid(_shield_ring):
		_shield_ring.visible = boss_shield_active
		if boss_shield_active:
			_shield_ring.rotation += delta * 2.4

	if _anim:
		if stun_timer > 0.0:
			_anim.modulate = Color("#fde047")
		elif _action_state == "arming":
			_anim.modulate = Color("#fb923c") if int(_age * 16.0) % 2 == 0 else Color("#ffffff")
		elif enrage_timer > 0.0:
			_anim.modulate = Color("#fb7185")
		elif slow_timer > 0.0:
			_anim.modulate = Color("#67e8f9")
		else:
			_anim.modulate = Color.WHITE

	if stun_timer > 0.0:
		stun_timer = maxf(0.0, stun_timer - delta)
		velocity = Vector2.ZERO
		if is_instance_valid(_telegraph_line):
			_telegraph_line.visible = false
		_play_enemy_anim(&"stun", &"move")
		return

	if _attack_anim_timer > 0.0:
		_attack_anim_timer = maxf(0.0, _attack_anim_timer - delta)

	var target_hero: MathHero = _nearest_living_hero()
	if target_hero == null:
		velocity = Vector2.ZERO
		return

	var to_hero: Vector2 = target_hero.global_position - global_position
	var dist: float = to_hero.length()
	var dir: Vector2 = to_hero / maxf(1.0, dist)
	var eff_spd: float = move_speed * (slow_mult if slow_timer > 0.0 else 1.0)
	if enrage_timer > 0.0:
		eff_spd *= float(behavior_params.get("enrage_speed_mult", 1.35))
	if is_boss and boss_phase >= 2:
		eff_spd *= 1.15

	# Elite Vortex Affix pulse
	if affix_id == "vortex":
		_vortex_cd -= delta
		if _vortex_cd <= 0.0:
			_vortex_cd = 3.5
			vortex_pulse_requested.emit(self, global_position, 98.0)

	# Dispatch per-behavior movement & abilities
	_step_behavior(delta, target_hero, dir, dist, eff_spd)

	if velocity.length_squared() > 4.0:
		facing_dir = velocity.normalized()
		if _anim:
			_anim.flip_h = velocity.x < 0.0
			_anim.offset = Vector2(-_base_sprite_offset.x if _anim.flip_h else _base_sprite_offset.x, _base_sprite_offset.y)

	# 3-State Monster/Boss Animation Selection (move / attack-telegraph / stun)
	var is_acting: bool = (
		_attack_anim_timer > 0.0
		or _action_state == "telegraph"
		or _action_state == "charging"
		or _action_state == "aiming"
		or _action_state == "arming"
		or _action_state == "feinting"
		or _action_state == "hop"
	)
	_play_enemy_anim(&"attack" if is_acting else &"move", &"move")

	move_and_slide()
	if behavior == "charger" and _action_state == "charging" and get_slide_collision_count() > 0:
		_action_state = "chase"
		_behavior_cd = float(behavior_params.get("cooldown_sec", 3.4))
		apply_stun(float(behavior_params.get("wall_stun_sec", 1.25)))

	# Contact damage (Treasure Golden Abacus deals 0 contact damage)
	if contact_dmg > 0.0:
		for h: MathHero in target_heroes:
			if not is_instance_valid(h) or not h.is_alive_active():
				continue
			var hd: Vector2 = h.global_position - global_position
			var hdist: float = hd.length()
			if hdist < hit_radius + 11.0:
				h.trigger_hurt(contact_dmg, display_name)
				global_position -= (hd / maxf(1.0, hdist)) * 12.0

func _step_behavior(delta: float, target_hero: MathHero, dir: Vector2, dist: float, eff_spd: float) -> void:
	match behavior:
		"hopper":
			_behavior_cd -= delta
			if _action_state == "hop":
				_state_timer -= delta
				velocity = dir * eff_spd * float(behavior_params.get("hop_boost", 1.55))
				if _state_timer <= 0.0:
					_action_state = "chase"
			else:
				velocity = dir * eff_spd * 0.88
				if _behavior_cd <= 0.0:
					_action_state = "hop"
					_state_timer = float(behavior_params.get("hop_dur", 0.28))
					_behavior_cd = float(behavior_params.get("hop_cd", 1.6))
		"zigzag":
			var perp := Vector2(-dir.y, dir.x)
			var freq: float = float(behavior_params.get("wave_freq", 6.2))
			var amp: float = float(behavior_params.get("wave_amp", 72.0))
			velocity = dir * eff_spd + perp * sin(_age * freq) * amp
		"flanker":
			var swoop_d: float = float(behavior_params.get("swoop_dist", 95.0))
			var move_d: Vector2 = dir if dist <= swoop_d else dir.rotated(float(behavior_params.get("flank_angle", 0.55)) * _flank_sign)
			velocity = move_d * eff_spd
		"orbiter":
			var perp_o := Vector2(-dir.y, dir.x) * _flank_sign
			var min_d: float = float(behavior_params.get("min_orbit_dist", 38.0))
			var in_pull: float = float(behavior_params.get("shrink_rate", 24.0)) if dist > min_d else 0.0
			var tang_spd: float = eff_spd * clampf(float(behavior_params.get("orbit_speed", 1.85)) * 0.65, 0.7, 1.5)
			velocity = dir * in_pull + perp_o * tang_spd
		"dash_feint":
			if _action_state == "feinting":
				velocity = _charge_dir * float(behavior_params.get("dash_speed", 215.0))
				_state_timer -= delta
				if _state_timer <= 0.0:
					_action_state = "chase"
					_behavior_cd = float(behavior_params.get("feint_cd", 2.4))
			else:
				velocity = dir * eff_spd * 0.85
				_behavior_cd -= delta
				if _behavior_cd <= 0.0 and dist <= 220.0:
					_flank_sign = -_flank_sign
					var diag_a: float = float(behavior_params.get("diag_angle", 0.58)) * _flank_sign
					_charge_dir = dir.rotated(diag_a).normalized()
					_action_state = "feinting"
					_state_timer = float(behavior_params.get("dash_dur", 0.34))
					hazard_requested.emit(self, global_position, 18.0, 0.01, 0.0, "blink_fx")
		"charger":
			var charge_range: float = float(behavior_params.get("charge_range", 175.0))
			if _action_state == "telegraph":
				velocity = Vector2.ZERO
				_state_timer -= delta
				if is_instance_valid(_telegraph_line):
					_telegraph_line.visible = true
					_telegraph_line.clear_points()
					_telegraph_line.add_point(Vector2.ZERO)
					_telegraph_line.add_point(_charge_dir * 165.0)
				if _state_timer <= 0.0:
					_action_state = "charging"
					_state_timer = float(behavior_params.get("charge_dur", 0.52))
					if is_instance_valid(_telegraph_line):
						_telegraph_line.visible = false
			elif _action_state == "charging":
				velocity = _charge_dir * float(behavior_params.get("charge_speed", 260.0))
				_state_timer -= delta
				if _state_timer <= 0.0:
					_action_state = "chase"
					_behavior_cd = float(behavior_params.get("cooldown_sec", 3.4))
			else:
				velocity = dir * eff_spd
				_behavior_cd -= delta
				if _behavior_cd <= 0.0 and dist <= charge_range and dist >= 45.0:
					_action_state = "telegraph"
					_charge_dir = dir
					_state_timer = float(behavior_params.get("telegraph_sec", 0.70))
					_play_sfx("charge_warn")
		"bruiser":
			velocity = dir * eff_spd
			_behavior_cd -= delta
			var slam_r: float = float(behavior_params.get("slam_range", 56.0))
			if _behavior_cd <= 0.0 and dist <= slam_r + 16.0:
				_behavior_cd = float(behavior_params.get("slam_cd", 3.8))
				hazard_requested.emit(self, global_position, float(behavior_params.get("slam_rad", 52.0)), 0.75, contact_dmg, "slam")
		"ranged":
			var keep_d: float = float(behavior_params.get("keep_dist", 165.0))
			if dist < keep_d - 28.0:
				velocity = -dir * eff_spd * 0.75
			elif dist > keep_d + 24.0:
				velocity = dir * eff_spd
			else:
				velocity = Vector2(-dir.y, dir.x) * eff_spd * 0.45 * _flank_sign
			_behavior_cd -= delta
			if _behavior_cd <= 0.0 and dist <= 320.0:
				_behavior_cd = float(behavior_params.get("fire_cd", 2.8))
				enemy_shot_requested.emit(self, global_position, dir, float(behavior_params.get("proj_speed", 150.0)), float(behavior_params.get("proj_dmg", 11.0)), Color("#c084fc"))
		"spread_caster":
			var keep_sc: float = float(behavior_params.get("keep_dist", 185.0))
			if dist < keep_sc - 30.0:
				velocity = -dir * eff_spd * 0.72
			elif dist > keep_sc + 28.0:
				velocity = dir * eff_spd
			else:
				velocity = Vector2(-dir.y, dir.x) * eff_spd * 0.35 * _flank_sign
			_behavior_cd -= delta
			if _behavior_cd <= 0.0 and dist <= 340.0:
				_behavior_cd = float(behavior_params.get("fire_cd", 3.3))
				var spread_r: float = deg_to_rad(float(behavior_params.get("spread_deg", 24.0)))
				var pspd: float = float(behavior_params.get("proj_speed", 155.0))
				var pdmg: float = float(behavior_params.get("proj_dmg", 10.0))
				for k: int in range(-1, 2):
					enemy_shot_requested.emit(self, global_position, dir.rotated(float(k) * spread_r), pspd, pdmg, Color("#38bdf8"))
		"artillery":
			var keep_a: float = float(behavior_params.get("keep_dist", 210.0))
			velocity = dir * eff_spd if dist > keep_a else (-dir * eff_spd * 0.55 if dist < keep_a - 45.0 else Vector2.ZERO)
			_behavior_cd -= delta
			if _behavior_cd <= 0.0 and dist <= 360.0:
				_behavior_cd = float(behavior_params.get("fire_cd", 3.6))
				hazard_requested.emit(self, target_hero.global_position, float(behavior_params.get("aoe_rad", 38.0)), float(behavior_params.get("warn_sec", 0.95)), float(behavior_params.get("aoe_dmg", 13.0)), "mortar")
		"sniper":
			var keep_s: float = float(behavior_params.get("keep_dist", 230.0))
			if _action_state == "aiming":
				velocity = Vector2.ZERO
				_state_timer -= delta
				if is_instance_valid(_telegraph_line):
					_telegraph_line.visible = true
					_telegraph_line.clear_points()
					_telegraph_line.add_point(Vector2.ZERO)
					_telegraph_line.add_point(_sniper_dir * 290.0)
				if _state_timer <= 0.0:
					_action_state = "chase"
					if is_instance_valid(_telegraph_line):
						_telegraph_line.visible = false
					_behavior_cd = float(behavior_params.get("fire_cd", 4.0))
					enemy_shot_requested.emit(self, global_position, _sniper_dir, float(behavior_params.get("beam_speed", 340.0)), float(behavior_params.get("beam_dmg", 14.0)), Color("#22d3ee"))
			else:
				velocity = dir * eff_spd if dist > keep_s else (-dir * eff_spd * 0.65 if dist < keep_s - 50.0 else Vector2.ZERO)
				_behavior_cd -= delta
				if _behavior_cd <= 0.0 and dist <= 370.0:
					_action_state = "aiming"
					_sniper_dir = dir
					_state_timer = float(behavior_params.get("aim_sec", 0.90))
					_play_sfx("sniper_warn")
		"healer":
			velocity = dir * eff_spd * 0.85 if dist > 110.0 else (-dir * eff_spd * 0.55)
			_behavior_cd -= delta
			if _behavior_cd <= 0.0:
				_behavior_cd = float(behavior_params.get("heal_cd", 4.0))
				heal_pulse_requested.emit(self, global_position, float(behavior_params.get("heal_rad", 115.0)), float(behavior_params.get("heal_pct", 0.14)))
		"aura_buffer":
			velocity = dir * eff_spd * 0.78 if dist > 135.0 else (-dir * eff_spd * 0.48)
			_behavior_cd -= delta
			if _behavior_cd <= 0.0:
				_behavior_cd = float(behavior_params.get("buff_cd", 2.6))
				beacon_buff_requested.emit(self, global_position, float(behavior_params.get("buff_rad", 125.0)), float(behavior_params.get("buff_dur", 3.0)), float(behavior_params.get("dmg_reduction", 0.35)))
		"gravity_well":
			velocity = dir * eff_spd
			_behavior_cd -= delta
			if _behavior_cd <= 0.0 and dist <= 260.0:
				_behavior_cd = float(behavior_params.get("well_cd", 3.8))
				hazard_requested.emit(self, global_position, float(behavior_params.get("well_rad", 42.0)), float(behavior_params.get("well_dur", 3.6)), 0.0, "gravity_well")
		"summoner":
			velocity = dir * eff_spd * 0.80 if dist > 140.0 else (-dir * eff_spd * 0.50)
			_behavior_cd -= delta
			var max_sp: int = int(behavior_params.get("max_spawns", 9))
			if _behavior_cd <= 0.0 and _summon_total < max_sp:
				_behavior_cd = float(behavior_params.get("summon_cd", 5.5))
				var cnt: int = mini(int(behavior_params.get("summon_count", 3)), max_sp - _summon_total)
				_summon_total += cnt
				summon_requested.emit(self, str(behavior_params.get("summon_type", "swarm_wasp")), cnt, global_position, 0.75)
		"bomber":
			if _action_state == "arming":
				velocity = dir * eff_spd * 0.30
				_state_timer -= delta
				if _anim:
					var pulse: float = 1.0 + (1.0 - maxf(0.0, _state_timer) / 0.75) * 0.35
					_anim.scale = Vector2(visual_scale * pulse, visual_scale * pulse)
				if _state_timer <= 0.0:
					alive = false
					bomber_exploded.emit(self, global_position, float(behavior_params.get("blast_rad", 64.0)), float(behavior_params.get("hero_dmg", 16.0)), float(behavior_params.get("friendly_dmg", 38.0)))
					queue_free()
			else:
				velocity = dir * eff_spd
				if dist <= float(behavior_params.get("arm_dist", 52.0)):
					_action_state = "arming"
					_state_timer = float(behavior_params.get("fuse_sec", 0.75))
		"teleporter":
			velocity = dir * eff_spd
			_behavior_cd -= delta
			if _behavior_cd <= 0.0 and dist > 75.0:
				_behavior_cd = float(behavior_params.get("blink_cd", 4.8))
				var blink_d: float = minf(float(behavior_params.get("blink_dist", 105.0)), maxf(24.0, dist - 55.0))
				var dest: Vector2 = global_position + dir * blink_d
				dest.x = clampf(dest.x, 54.0, 1866.0)
				dest.y = clampf(dest.y, 54.0, 1866.0)
				global_position = dest
				hazard_requested.emit(self, dest, 22.0, 0.01, 0.0, "blink_fx")
		"trail_hazard":
			velocity = dir * eff_spd
			_behavior_cd -= delta
			if _behavior_cd <= 0.0:
				_behavior_cd = float(behavior_params.get("trail_cd", 1.35))
				hazard_requested.emit(self, global_position, float(behavior_params.get("trail_rad", 26.0)), float(behavior_params.get("trail_dur", 3.4)), 0.0, "frost_patch")
		"treasure_flee":
			_escape_timer -= delta
			if _escape_timer <= 0.0:
				alive = false
				fled_away.emit(self)
				queue_free()
				return
			# Flee away from nearest hero while curving away from arena borders
			var flee: Vector2 = -dir
			var margin: float = 110.0
			if global_position.x < margin: flee.x += 1.2
			elif global_position.x > 1920.0 - margin: flee.x -= 1.2
			if global_position.y < margin: flee.y += 1.2
			elif global_position.y > 1920.0 - margin: flee.y -= 1.2
			velocity = flee.normalized() * eff_spd
		"boss":
			velocity = dir * eff_spd
			_boss_atk_cd -= delta
			if _boss_atk_cd <= 0.0 and dist < 420.0:
				var pats: Array = boss_p2_patterns if boss_phase >= 2 else boss_p1_patterns
				var pat: String = str(pats[_boss_pattern_cursor % maxi(1, pats.size())]) if not pats.is_empty() else "slam_ring"
				_boss_pattern_cursor += 1
				_boss_atk_cd = _boss_atk_p2_cd if boss_phase >= 2 else _boss_atk_base_cd
				_attack_anim_timer = 0.72
				boss_attack_requested.emit(self, target_hero.global_position, pat)
		_:
			# splitter, shielded, prime_armor, twin_link default chase
			velocity = dir * eff_spd

func _play_enemy_anim(state_name: StringName, fallback_name: StringName) -> void:
	if _anim == null or _anim.sprite_frames == null:
		return
	var target: StringName = state_name if _anim.sprite_frames.has_animation(state_name) else fallback_name
	if _anim.animation != target:
		_anim.play(target)

func take_damage(amount: float, attacker_idx: int = 0) -> bool:
	if not alive:
		return false
	last_hit_by = attacker_idx
	var rem: float = amount
	if is_boss and boss_barrier > 0.0:
		var abs_b: float = minf(boss_barrier, rem)
		boss_barrier -= abs_b
		rem -= abs_b
	hp -= rem
	_flash = 1.0
	if _mat:
		_mat.set_shader_parameter("flash_amount", 1.0)
	_update_hp_bar()

	# Factor Hydra half-HP 4-way emerald burst + enrage!
	if behavior == "hydra_phase" and not _hydra_burst_done and hp > 0.0 and (hp / maxf(1.0, max_hp)) <= 0.50:
		_hydra_burst_done = true
		enrage_timer = 5.0
		var fdmg: float = float(behavior_params.get("fire_dmg", 12.0))
		for hi: int in range(4):
			var hang: float = float(hi) * (PI * 0.5)
			enemy_shot_requested.emit(self, global_position, Vector2.RIGHT.rotated(hang), 155.0, fdmg, Color("#10b981"))

	# Boss Phase 2 transition at 50% HP + Multi-Charge Equation Shield activation!
	if is_boss and boss_phase == 1 and hp > 0.0 and (hp / maxf(1.0, max_hp)) <= boss_phase2_threshold:
		boss_phase = 2
		boss_shield_charges = boss_max_shield_charges
		boss_shield_active = boss_shield_charges > 0
		_boss_pattern_cursor = 0
		_boss_atk_cd = 1.2
		_refresh_aura_shader()
		boss_phase_shifted.emit(self)

	if hp <= 0.0:
		alive = false
		if not suppress_split_on_death:
			if behavior == "splitter" or behavior == "hydra_phase":
				var cnt: int = int(behavior_params.get("split_count", 2))
				var child_t: String = str(behavior_params.get("split_child", "slime"))
				var hp_sc: float = float(behavior_params.get("split_hp_scale", 0.48))
				summon_requested.emit(self, child_t, cnt, global_position, hp_sc)
			elif affix_id == "splitter":
				summon_requested.emit(self, enemy_type, 2, global_position, 0.55)
		if affix_id == "thorns":
			for i: int in range(4):
				var ang: float = float(i) * (PI * 0.5) + PI * 0.25
				enemy_shot_requested.emit(self, global_position, Vector2.RIGHT.rotated(ang), 165.0, 10.0, Color("#fb7185"))
		defeated.emit(self, last_hit_by)
		queue_free()
		return true
	return false
