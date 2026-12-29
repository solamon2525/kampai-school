class_name ShiningEnemy
extends Area2D
## Monster & Boss Entity for Shining Math Soul:
## - 24 monsters (6 families) + 7 bosses (incl. Deatharte 4-hit Halberd Sweep)
## - 6 elemental statuses (burn, freeze, shock, poison, dark) via status_overlay.gdshader
## - Boss Phase 2 Multi-Charge Equation Shield + 5s Vulnerable window
## - Wrong-answer fortification (+25% HP / Boss +8% barrier) + Beacon Shield buff

signal died(enemy: ShiningEnemy, killer_idx: int)
signal fired_projectile(pos: Vector2, dir: Vector2, dmg: float, col: Color, elem: String)
signal boss_phase2_triggered(enemy: ShiningEnemy)
signal summon_requested(pos: Vector2, mob_id: String)

const STATUS_SHADER: Shader = preload("res://shaders/status_overlay.gdshader")
const ELITE_SHADER: Shader = preload("res://shaders/elite_aura.gdshader")
const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

var enemy_id: String = "goblin_scout"
var display_name: String = "ก๊อบลิน"
var family: String = "goblin_horde"
var element: String = "none"
var weak_to: String = "fire"
var resist: String = "none"
var behavior: String = "hopper"

var is_boss: bool = false
var is_elite: bool = false
var is_mimic: bool = false
var fortified: bool = false

var max_hp: float = 36.0
var hp: float = 36.0
var boss_barrier: float = 0.0
var move_speed: float = 60.0
var touch_dmg: float = 12.0
var xp_reward: int = 16
var score_reward: int = 30
var armor_reduction: float = 0.0

# Boss Phase 2 Multi-Charge Equation Shield
var boss_phase2: bool = false
var boss_shield_charges: int = 0
var boss_shield_max: int = 0
var boss_vulnerable_sec: float = 0.0
var boss_pattern_p1: String = ""
var boss_pattern_p2: String = ""
var boss_reward_ore: String = "mithril"

# Status timers
var burn_sec: float = 0.0
var freeze_sec: float = 0.0
var shock_sec: float = 0.0
var poison_sec: float = 0.0
var dark_sec: float = 0.0
var beacon_shield_sec: float = 0.0

var _anim: AnimatedSprite2D
var _shadow: Sprite2D
var _hp_bg: ColorRect
var _hp_fill: ColorRect
var _shield_ring: Polygon2D
var _mat: ShaderMaterial
var _flash_val: float = 0.0
var _ai_timer: float = 0.0
var _shoot_cd: float = 2.0
var _dash_vel: Vector2 = Vector2.ZERO
var _knock_vel: Vector2 = Vector2.ZERO
var _dead: bool = false
var _rng: RandomNumberGenerator = RandomNumberGenerator.new()

func _ready() -> void:
	add_to_group("enemy")
	collision_layer = 4
	collision_mask = 2
	_rng.randomize()

	var col := CollisionShape2D.new()
	var sh := CircleShape2D.new()
	sh.radius = 18.0 if is_boss else (13.0 if is_elite else 10.0)
	col.shape = sh
	add_child(col)

	_shadow = Sprite2D.new()
	_shadow.texture = PixelArt.get_tex("shadow")
	_shadow.position = Vector2(0, 14 if is_boss else 8)
	_shadow.scale = Vector2(1.8, 1.8) if is_boss else Vector2.ONE
	_shadow.z_index = -2
	add_child(_shadow)

	_shield_ring = Polygon2D.new()
	var pts := PackedVector2Array()
	var rad: float = 24.0 if is_boss else 15.0
	for i: int in range(6):
		var a: float = float(i) * (TAU / 6.0)
		pts.append(Vector2(cos(a), sin(a)) * rad)
	_shield_ring.polygon = pts
	_shield_ring.color = Color(0.55, 0.35, 0.98, 0.32)
	_shield_ring.visible = false
	_shield_ring.z_index = -1
	add_child(_shield_ring)

	_anim = AnimatedSprite2D.new()
	_mat = ShaderMaterial.new()
	_mat.shader = ELITE_SHADER if (is_boss or is_elite) else STATUS_SHADER
	_anim.material = _mat
	add_child(_anim)

	var bar_w: float = 38.0 if is_boss else 22.0
	var bar_y: float = -24.0 if is_boss else -15.0
	_hp_bg = ColorRect.new()
	_hp_bg.color = Color(0.05, 0.07, 0.14, 0.85)
	_hp_bg.position = Vector2(-bar_w * 0.5, bar_y)
	_hp_bg.size = Vector2(bar_w, 4.0)
	add_child(_hp_bg)

	_hp_fill = ColorRect.new()
	_hp_fill.color = Color("#ef4444") if is_boss else Color("#fb923c")
	_hp_fill.position = Vector2(-bar_w * 0.5, bar_y)
	_hp_fill.size = Vector2(bar_w, 4.0)
	add_child(_hp_fill)

	_apply_visual()

func setup_monster(mdef: Dictionary, hp_mult: float, spd_mult: float, p_elite: bool = false) -> void:
	is_boss = false
	is_elite = p_elite
	enemy_id = str(mdef.get("id", "goblin_scout"))
	display_name = str(mdef.get("name", enemy_id))
	family = str(mdef.get("family", "goblin_horde"))
	element = str(mdef.get("element", "none"))
	weak_to = str(mdef.get("weak_to", "fire"))
	resist = str(mdef.get("resist", "none"))
	behavior = str(mdef.get("behavior", "hopper"))
	var elite_hp: float = 2.4 if is_elite else 1.0
	var penalty_hp: float = 1.0 + float(GameState.wrong_penalty_tier) * 0.20
	max_hp = float(mdef.get("hp", 34.0)) * hp_mult * elite_hp * penalty_hp
	hp = max_hp
	move_speed = float(mdef.get("spd", 60.0)) * spd_mult * (1.12 if is_elite else 1.0)
	touch_dmg = float(mdef.get("dmg", 12.0)) * (1.25 if is_elite else 1.0)
	xp_reward = int(float(mdef.get("xp", 16)) * (2.2 if is_elite else 1.0))
	score_reward = int(float(mdef.get("score", 30)) * (2.5 if is_elite else 1.0))

func setup_boss(bdef: Dictionary, hp_mult: float) -> void:
	is_boss = true
	is_elite = false
	enemy_id = str(bdef.get("id", "boss_gobovich"))
	display_name = str(bdef.get("name", enemy_id))
	family = "chaos_legion"
	element = str(bdef.get("element", "dark"))
	weak_to = str(bdef.get("weak_to", "light"))
	resist = element
	behavior = "boss"
	max_hp = float(bdef.get("hp", 1000.0)) * hp_mult
	hp = max_hp
	move_speed = float(bdef.get("spd", 56.0))
	touch_dmg = float(bdef.get("dmg", 22.0))
	armor_reduction = float(bdef.get("armor_reduction", 0.16))
	boss_shield_max = int(bdef.get("shield_charges", 2))
	boss_shield_charges = 0
	boss_pattern_p1 = str(bdef.get("pattern_p1", "axe_charge"))
	boss_pattern_p2 = str(bdef.get("pattern_p2", "jump_slam_wave"))
	boss_reward_ore = str(bdef.get("reward_ore", "mithril"))
	xp_reward = 140
	score_reward = int(bdef.get("reward_score", 500))

func _apply_visual() -> void:
	if _anim == null:
		return
	if is_mimic:
		_anim.sprite_frames = PixelArt.make_frames({"walk": ["prop_mimic", "prop_chest"]}, 6.0)
	elif is_boss:
		_anim.sprite_frames = PixelArt.make_frames({"walk": [enemy_id + "_0", enemy_id + "_1"]}, 5.0)
		_anim.scale = Vector2(1.25, 1.25)
	else:
		_anim.sprite_frames = PixelArt.make_frames({"walk": ["mob_" + enemy_id + "_0", "mob_" + enemy_id + "_1"]}, 5.5)
		if is_elite:
			_anim.scale = Vector2(1.28, 1.28)
	_anim.play("walk")

func apply_wrong_fortify() -> void:
	fortified = true
	if is_boss:
		boss_barrier = minf(max_hp * 0.25, boss_barrier + max_hp * 0.08)
	else:
		var bonus: float = max_hp * 0.25
		max_hp += bonus
		hp += bonus
	if _hp_fill:
		_hp_fill.color = Color("#dc2626")

func apply_beacon_shield(dur: float = 3.0) -> void:
	beacon_shield_sec = maxf(beacon_shield_sec, dur)

func apply_status(st: String, dur: float = 2.6) -> void:
	match st:
		"burn": burn_sec = maxf(burn_sec, dur)
		"freeze": freeze_sec = maxf(freeze_sec, dur * (0.45 if is_boss else 1.0))
		"shock": shock_sec = maxf(shock_sec, dur * (0.40 if is_boss else 0.75))
		"poison": poison_sec = maxf(poison_sec, dur + 1.0)
		"dark": dark_sec = maxf(dark_sec, dur)

func break_one_boss_shield() -> bool:
	if not is_boss or boss_shield_charges <= 0:
		return false
	boss_shield_charges -= 1
	if boss_shield_charges <= 0:
		boss_vulnerable_sec = 5.0
		return true # Shield fully shattered!
	return false

func take_damage(amount: float, knock_dir: Vector2 = Vector2.ZERO, killer_idx: int = 0) -> bool:
	if _dead:
		return false
	var rem: float = amount
	if boss_barrier > 0.0:
		var absorbed: float = minf(boss_barrier, rem)
		boss_barrier -= absorbed
		rem -= absorbed
	hp -= rem
	_flash_val = 1.0
	if not is_boss and knock_dir.length() > 0.1:
		_knock_vel = knock_dir.normalized() * 110.0

	if is_boss and not boss_phase2 and hp <= max_hp * 0.50:
		boss_phase2 = true
		boss_shield_charges = boss_shield_max
		move_speed *= 1.16
		boss_phase2_triggered.emit(self)

	_update_hp_bar()
	if hp <= 0.0:
		_dead = true
		died.emit(self, killer_idx)
		queue_free()
		return true
	return false

func _update_hp_bar() -> void:
	if _hp_fill == null or _hp_bg == null:
		return
	var ratio: float = clampf(hp / maxf(1.0, max_hp), 0.0, 1.0)
	_hp_fill.size.x = _hp_bg.size.x * ratio

func step_ai(delta: float, target_pos: Vector2, arena_bounds: Rect2) -> void:
	if _dead:
		return
	_ai_timer += delta
	if _flash_val > 0.0:
		_flash_val = maxf(0.0, _flash_val - delta * 6.5)
	if beacon_shield_sec > 0.0:
		beacon_shield_sec = maxf(0.0, beacon_shield_sec - delta)
	if boss_vulnerable_sec > 0.0:
		boss_vulnerable_sec = maxf(0.0, boss_vulnerable_sec - delta)

	# Elemental DoTs
	if burn_sec > 0.0:
		burn_sec = maxf(0.0, burn_sec - delta)
		take_damage((12.0 if not is_boss else 18.0) * delta, Vector2.ZERO, 0)
		if _dead: return
	if poison_sec > 0.0:
		poison_sec = maxf(0.0, poison_sec - delta)
		take_damage((9.0 if not is_boss else 14.0) * delta, Vector2.ZERO, 0)
		if _dead: return
	if dark_sec > 0.0:
		dark_sec = maxf(0.0, dark_sec - delta)

	var frozen: bool = freeze_sec > 0.0
	var shocked: bool = shock_sec > 0.0
	if freeze_sec > 0.0:
		freeze_sec = maxf(0.0, freeze_sec - delta)
	if shock_sec > 0.0:
		shock_sec = maxf(0.0, shock_sec - delta)

	_update_shader_status()

	if _shield_ring:
		_shield_ring.visible = beacon_shield_sec > 0.0 or (is_boss and boss_shield_charges > 0) or fortified
		if is_boss and boss_shield_charges > 0:
			_shield_ring.color = Color(0.98, 0.80, 0.08, 0.42)
		elif beacon_shield_sec > 0.0:
			_shield_ring.color = Color(0.38, 0.74, 0.98, 0.36)
		else:
			_shield_ring.color = Color(0.94, 0.27, 0.27, 0.28)

	if frozen or shocked:
		return

	var to_t: Vector2 = target_pos - global_position
	var dist: float = to_t.length()
	var dir: Vector2 = to_t.normalized() if dist > 1.0 else Vector2.RIGHT
	var move_vec: Vector2 = dir * move_speed

	if is_boss:
		_step_boss_ai(delta, dir, dist)
		move_vec = dir * move_speed + _dash_vel
	else:
		match behavior:
			"treasure_flee":
				move_vec = -dir * move_speed if dist < 170.0 else Vector2(cos(_ai_timer * 2.2), sin(_ai_timer * 1.9)) * move_speed * 0.65
			"zigzag":
				var perp: Vector2 = Vector2(-dir.y, dir.x)
				move_vec = (dir + perp * sin(_ai_timer * 5.2) * 0.75).normalized() * move_speed
			"flanker":
				var side: Vector2 = Vector2(-dir.y, dir.x) * (0.65 if dist > 75.0 else 0.15)
				move_vec = (dir + side).normalized() * move_speed
			"orbiter":
				if dist < 105.0:
					move_vec = Vector2(-dir.y, dir.x) * move_speed * 1.1
			"charger", "dash_feint":
				if _dash_vel.length() > 10.0:
					move_vec = _dash_vel
				elif fmod(_ai_timer, 2.8) > 2.3 and dist < 210.0:
					_dash_vel = dir * move_speed * 2.6
			"ranged", "artillery", "spread_caster", "sniper":
				if dist < 120.0:
					move_vec = -dir * move_speed * 0.55
				_shoot_cd -= delta
				if _shoot_cd <= 0.0 and dist < 290.0:
					_shoot_cd = 2.6 if behavior == "sniper" else 2.2
					_fire_monster_shots(dir)
			"summoner":
				if dist < 130.0:
					move_vec = -dir * move_speed * 0.4
				_shoot_cd -= delta
				if _shoot_cd <= 0.0:
					_shoot_cd = 5.5
					summon_requested.emit(global_position + Vector2(22, 0), "skeleton_blade")
			"hydra_phase":
				if hp < max_hp * 0.5:
					move_vec = dir * move_speed * 1.38
					_shoot_cd -= delta
					if _shoot_cd <= 0.0:
						_shoot_cd = 2.0
						_fire_monster_shots(dir)

	_dash_vel = _dash_vel.move_toward(Vector2.ZERO, 240.0 * delta)
	_knock_vel = _knock_vel.move_toward(Vector2.ZERO, 360.0 * delta)
	global_position += (move_vec + _knock_vel) * delta
	global_position.x = clampf(global_position.x, arena_bounds.position.x + 18.0, arena_bounds.end.x - 18.0)
	global_position.y = clampf(global_position.y, arena_bounds.position.y + 18.0, arena_bounds.end.y - 18.0)
	if _anim and absf(move_vec.x) > 4.0:
		_anim.flip_h = move_vec.x < 0.0

func _fire_monster_shots(dir: Vector2) -> void:
	var col: Color = CombatSystem.element_color(element if element != "none" else "fire")
	if behavior == "spread_caster":
		for off: float in [-0.28, 0.0, 0.28]:
			fired_projectile.emit(global_position, dir.rotated(off), touch_dmg * 0.85, col, element)
	else:
		fired_projectile.emit(global_position, dir, touch_dmg * 0.9, col, element)

func _step_boss_ai(delta: float, dir: Vector2, _dist: float) -> void:
	_shoot_cd -= delta
	if _shoot_cd > 0.0:
		return
	var col: Color = CombatSystem.element_color(element)
	if enemy_id == "boss_deatharte":
		# Iconic Deatharte 4-hit Halberd Sweep + Wolf Rush!
		_shoot_cd = 1.65 if boss_phase2 else 2.25
		_dash_vel = dir * (225.0 if boss_phase2 else 175.0)
		var count: int = 6 if boss_phase2 else 4
		for i: int in range(count):
			var spread: float = lerpf(-0.65, 0.65, float(i) / float(max(1, count - 1)))
			fired_projectile.emit(global_position, dir.rotated(spread), touch_dmg * 0.95, Color("#f43f5e"), "dark")
	else:
		_shoot_cd = 1.55 if boss_phase2 else 2.20
		var rays: int = 8 if boss_phase2 else 5
		var base_a: float = dir.angle()
		for i: int in range(rays):
			var a: float = base_a + (TAU * float(i) / float(rays)) if boss_phase2 else (base_a + lerpf(-0.6, 0.6, float(i) / float(max(1, rays - 1))))
			fired_projectile.emit(global_position, Vector2(cos(a), sin(a)), touch_dmg * 0.9, col, element)

func _update_shader_status() -> void:
	if _mat == null:
		return
	var fl: float = 0.0 if KampaiJuice.reduce_flash else _flash_val
	_mat.set_shader_parameter("flash_amount", fl)
	if is_boss or is_elite:
		var st_col: Color = Color(1, 1, 1, 0)
		if freeze_sec > 0.0: st_col = Color(0.45, 0.88, 1.0, 0.55)
		elif burn_sec > 0.0: st_col = Color(1.0, 0.42, 0.08, 0.42)
		elif shock_sec > 0.0: st_col = Color(1.0, 0.94, 0.35, 0.48)
		elif poison_sec > 0.0: st_col = Color(0.55, 0.92, 0.22, 0.42)
		_mat.set_shader_parameter("status_tint", st_col)
		var aura_c: Color = Color("#f43f5e") if boss_phase2 else (Color("#facc15") if is_boss else Color("#c084fc"))
		_mat.set_shader_parameter("aura_color", aura_c)
	else:
		var mode_i: int = 0
		if freeze_sec > 0.0: mode_i = 2
		elif shock_sec > 0.0: mode_i = 3
		elif burn_sec > 0.0: mode_i = 1
		elif poison_sec > 0.0: mode_i = 4
		elif dark_sec > 0.0: mode_i = 5
		_mat.set_shader_parameter("status_mode", mode_i)
		_mat.set_shader_parameter("status_intensity", 1.0 if mode_i > 0 else 0.0)
