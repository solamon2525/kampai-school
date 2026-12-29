class_name WeaponSystem
extends RefCounted
## Unified Weapon & Signature Action Coordinator for Math Survivors v5.0.
## Manages all 7 Hero Signature Actions, all 8 Secondary Weapons (including
## fraction_beam, matrix_mine, and prism_turret) + 8 Evolutions, turrets,
## potion flasks, acid pools, mines, prism drones, and projectiles.

var world_root: Node2D = null
var pool: ArenaObjectPool = null
var _find_walkable_cb: Callable
var _add_mat: CanvasItemMaterial = null

var pi_orbs_by_p: Array = []
var prism_drones_by_p: Array = []
var orb_angles: Array[float] = []
var orb_hits: Array[int] = []
var lightning_casts: Array[int] = []
var cds: Array = []

var projectiles: Array[Dictionary] = []
var turrets: Array[Dictionary] = []
var flasks: Array[Dictionary] = []
var acid_pools: Array[Dictionary] = []
var mines: Array[Dictionary] = []

func _gs() -> Node:
	var ml: MainLoop = Engine.get_main_loop()
	if ml is SceneTree:
		return (ml as SceneTree).root.get_node_or_null("GameState")
	return null

func _sfx(key: String, pitch_var: float = 0.06) -> void:
	var ml: MainLoop = Engine.get_main_loop()
	if ml is SceneTree:
		var synth: Node = (ml as SceneTree).root.get_node_or_null("AudioSynth")
		if synth != null:
			synth.call("play_sfx", key, pitch_var)

func setup(p_world: Node2D, p_pool: ArenaObjectPool, p_walkable_cb: Callable) -> void:
	world_root = p_world
	pool = p_pool
	_find_walkable_cb = p_walkable_cb
	if _add_mat == null:
		_add_mat = CanvasItemMaterial.new()
		_add_mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD

func clear_all() -> void:
	pi_orbs_by_p.clear()
	prism_drones_by_p.clear()
	orb_angles.clear()
	orb_hits.clear()
	lightning_casts.clear()
	cds.clear()
	projectiles.clear()
	turrets.clear()
	flasks.clear()
	acid_pools.clear()
	mines.clear()

func init_player_slots(count: int) -> void:
	pi_orbs_by_p.clear()
	prism_drones_by_p.clear()
	orb_angles.clear()
	orb_hits.clear()
	lightning_casts.clear()
	cds.clear()
	for idx: int in range(count):
		pi_orbs_by_p.append([])
		prism_drones_by_p.append([])
		orb_angles.append(float(idx) * PI)
		orb_hits.append(0)
		lightning_casts.append(0)
		cds.append({
			"sig": 0.22,
			"wand": 0.25,
			"lightning": 0.70,
			"boomerang": 0.90,
			"nova": 1.40,
			"fraction_beam": 0.95,
			"matrix_mine": 1.15,
			"prism_turret": 0.80,
		})

func sync_orbitals() -> void:
	if world_root == null:
		return
	for idx: int in range(GameState.players.size()):
		# Pi Orbs
		if idx < pi_orbs_by_p.size():
			var arr: Array = pi_orbs_by_p[idx]
			for o: Variant in arr:
				if is_instance_valid(o):
					(o as Node).queue_free()
			arr.clear()
			var p: Dictionary = GameState.players[idx]
			var lv: int = int(p["weapons"].get("orbs", 0))
			if lv > 0:
				var cnt: int = 6 if lv >= 6 else (5 if lv >= 5 else (4 if lv >= 4 else (3 if lv >= 2 else 2)))
				var tex_key: String = "evo_orb" if lv >= 6 else "pi_orb"
				for _i: int in range(cnt):
					var sp := Sprite2D.new()
					sp.texture = PixelArt.get_tex(tex_key)
					sp.z_index = 9
					world_root.add_child(sp)
					arr.append(sp)
		# Prism Turret Drones
		if idx < prism_drones_by_p.size():
			var d_arr: Array = prism_drones_by_p[idx]
			for d: Variant in d_arr:
				if is_instance_valid(d):
					(d as Node).queue_free()
			d_arr.clear()
			var p2: Dictionary = GameState.players[idx]
			var plv: int = int(p2["weapons"].get("prism_turret", 0))
			if plv > 0:
				var dcnt: int = 2 if plv >= 4 else 1
				for _j: int in range(dcnt):
					var dsp := Sprite2D.new()
					dsp.texture = PixelArt.get_tex("prism_drone")
					if plv >= 6:
						dsp.modulate = Color("#fde047")
						dsp.scale = Vector2(1.2, 1.2)
					dsp.z_index = 10
					world_root.add_child(dsp)
					d_arr.append(dsp)

func deal_hit(
	idx: int,
	weapon_id: String,
	enemy: ArenaEnemy,
	base_dmg: float,
	hit_origin: Vector2,
	col: Color,
	opts: Dictionary = {}
) -> Dictionary:
	var res: Dictionary = CombatSystem.resolve_hit(idx, weapon_id, enemy, base_dmg, hit_origin, opts)
	var final_d: float = float(res["final_dmg"])
	if final_d <= 0.0:
		return res
	var txt: String = str(int(final_d))
	var pop_col: Color = col
	if bool(res["shattered"]):
		txt = "BREAK " + txt
		pop_col = Color("#38bdf8")
	elif bool(res["executed"]):
		txt = "EXEC " + txt
		pop_col = Color("#fb7185")
	elif bool(res["is_crit"]):
		txt = txt + "!"
		pop_col = Color("#fde047")
	elif bool(res["shield_blocked"]):
		txt = "(" + txt + ")"
		pop_col = Color("#94a3b8")
	if pool != null and is_instance_valid(enemy):
		if bool(res["shattered"]):
			pool.spawn_popup(enemy.global_position, txt, pop_col)
		else:
			pool.spawn_damage_popup(enemy.global_position, txt, pop_col)
	return res

func _find_nearest_from(origin: Vector2, max_dist: float, enemies: Array[ArenaEnemy]) -> ArenaEnemy:
	var best: ArenaEnemy = null
	var bd: float = max_dist
	for e: ArenaEnemy in enemies:
		if not is_instance_valid(e) or not e.alive:
			continue
		var d: float = e.global_position.distance_to(origin)
		if d < bd:
			bd = d
			best = e
	return best

func spawn_arrow(idx: int, origin: Vector2, ang: float, dmg: float, pierce: int, is_crit: bool, weapon_id: String = "signature") -> void:
	var sp := Sprite2D.new()
	sp.texture = PixelArt.get_tex("arrow_bolt")
	sp.position = origin
	sp.rotation = ang
	sp.z_index = 9
	if is_crit:
		sp.modulate = Color("#fde047")
		sp.scale = Vector2(1.25, 1.25)
	world_root.add_child(sp)
	projectiles.append({
		"kind": "bolt", "owner": idx, "weapon_id": weapon_id, "node": sp,
		"vel": Vector2.RIGHT.rotated(ang) * 470.0,
		"dmg": dmg, "pierce": pierce + GameState.get_extra_pierce(idx),
		"hit": [], "life": 1.1, "evo": false, "crit": is_crit, "rotate_vel": true
	})

func spawn_mage_echo_bolts(idx: int, origin: Vector2, enemies: Array[ArenaEnemy]) -> void:
	var an_lv: int = GameState.get_mastery_node_lv(idx, "arcane_nova")
	var bolt_n: int = 2 + an_lv * 2
	var near_e: ArenaEnemy = _find_nearest_from(origin, 440.0, enemies)
	var b_ang: float = (near_e.global_position - origin).angle() if near_e else 0.0
	for s_i: int in range(bolt_n):
		var sp := Sprite2D.new()
		sp.texture = PixelArt.get_tex("evo_bolt")
		sp.position = origin
		sp.z_index = 8
		world_root.add_child(sp)
		var spread: float = (float(s_i) - float(bolt_n - 1) * 0.5) * 0.16
		projectiles.append({
			"kind": "bolt", "owner": idx, "weapon_id": "signature", "node": sp,
			"vel": Vector2.RIGHT.rotated(b_ang + spread) * 395.0,
			"dmg": 55.0 * GameState.get_damage_mult(idx, "signature"),
			"pierce": 3 + GameState.get_extra_pierce(idx),
			"hit": [], "life": 1.3, "evo": true, "homing": true
		})

func step_all(heroes: Array[MathHero], enemies: Array[ArenaEnemy], enemy_shots: Array[Dictionary], gems: Array[XpGem], delta: float) -> void:
	for i: int in range(heroes.size()):
		if is_instance_valid(heroes[i]) and heroes[i].is_alive_active():
			_update_signature_action(i, heroes[i], enemies, enemy_shots, delta)
			_update_weapons_for(i, heroes[i], enemies, gems, delta)
	_update_turrets(enemies, delta)
	_update_flasks(delta)
	_update_acid_pools(heroes, enemies, delta)
	_update_mines(enemies, delta)
	_update_projectiles(enemies, delta)

func _spawn_slash_arc(origin: Vector2, aim_ang: float, arc_rad: float, radius: float, col: Color) -> void:
	var poly := Polygon2D.new()
	var pts := PackedVector2Array()
	var segs: int = 18
	var half: float = arc_rad * 0.5
	var inner_r: float = radius * 0.42
	for i: int in range(segs + 1):
		var a: float = aim_ang - half + (arc_rad * float(i) / float(segs))
		pts.append(Vector2(cos(a), sin(a)) * radius)
	for i: int in range(segs, -1, -1):
		var a: float = aim_ang - half + (arc_rad * float(i) / float(segs))
		pts.append(Vector2(cos(a), sin(a)) * inner_r)
	poly.polygon = pts
	poly.color = col
	poly.material = _add_mat
	poly.position = origin
	poly.z_index = 11
	world_root.add_child(poly)

	# Razor-bright outer energy edge
	var rim := Line2D.new()
	rim.width = 3.2
	rim.default_color = Color(1.0, 1.0, 1.0, 0.92)
	rim.material = _add_mat
	rim.position = origin
	rim.z_index = 12
	for r_i: int in range(segs + 1):
		var ra: float = aim_ang - half + (arc_rad * float(r_i) / float(segs))
		rim.add_point(Vector2(cos(ra), sin(ra)) * radius)
	world_root.add_child(rim)

	# Sparks along the slash arc
	if pool != null:
		for s_i: int in range(4):
			var sa: float = aim_ang - half + arc_rad * (0.15 + float(s_i) * 0.23)
			pool.spawn_trail(origin + Vector2(cos(sa), sin(sa)) * (radius * 0.88), col, 0.75, 0.20)

	var tw: Tween = poly.create_tween().set_parallel(true)
	poly.scale = Vector2(0.76, 0.76)
	rim.scale = Vector2(0.76, 0.76)
	tw.tween_property(poly, "scale", Vector2(1.10, 1.10), 0.16).set_ease(Tween.EASE_OUT)
	tw.tween_property(rim, "scale", Vector2(1.12, 1.12), 0.16).set_ease(Tween.EASE_OUT)
	tw.tween_property(poly, "modulate:a", 0.0, 0.20)
	tw.tween_property(rim, "modulate:a", 0.0, 0.16)
	tw.chain().tween_callback(func() -> void:
		if is_instance_valid(poly): poly.queue_free()
		if is_instance_valid(rim): rim.queue_free()
	)

func _spawn_fade_line(points: Array[Vector2], width: float, col: Color, dur: float = 0.22) -> void:
	var line := Line2D.new()
	line.width = width
	line.default_color = col
	line.material = _add_mat
	line.z_index = 11
	for pt: Vector2 in points:
		line.add_point(pt)
	world_root.add_child(line)
	var tw: Tween = line.create_tween()
	tw.tween_property(line, "modulate:a", 0.0, dur)
	tw.chain().tween_callback(line.queue_free)

func _spawn_lightning_bolt(nodes: Array[Vector2], col: Color, width: float = 3.5, dur: float = 0.24) -> void:
	if nodes.size() < 2:
		return
	var jagged: Array[Vector2] = [nodes[0]]
	for i: int in range(nodes.size() - 1):
		var a: Vector2 = nodes[i]
		var b: Vector2 = nodes[i + 1]
		var diff: Vector2 = b - a
		var dist: float = diff.length()
		var segs: int = clampi(int(dist / 26.0), 3, 7)
		var perp: Vector2 = Vector2(-diff.y, diff.x).normalized() if dist > 1.0 else Vector2.UP
		for s: int in range(1, segs):
			var t: float = float(s) / float(segs)
			var jitter: float = randf_range(-9.5, 9.5)
			jagged.append(a.lerp(b, t) + perp * jitter)
		jagged.append(b)
		if pool != null:
			pool.spawn_burst(b, col, 4)
	_spawn_fade_line(jagged, width * 2.1, Color(col.r, col.g, col.b, 0.55), dur)
	_spawn_fade_line(jagged, maxf(1.6, width * 0.65), Color(1.0, 1.0, 1.0, 0.96), dur * 0.85)

func _spawn_laser_beam(start_p: Vector2, end_p: Vector2, col: Color, beam_w: float, dur: float = 0.26) -> void:
	_spawn_fade_line([start_p, end_p], beam_w * 1.15, Color(col.r, col.g, col.b, 0.35), dur)
	_spawn_fade_line([start_p, end_p], beam_w * 0.62, Color(col.r, col.g, col.b, 0.88), dur * 0.90)
	_spawn_fade_line([start_p, end_p], maxf(2.6, beam_w * 0.22), Color(1.0, 1.0, 1.0, 0.98), dur * 0.75)
	if pool != null:
		pool.spawn_trail(start_p, col, 1.35, 0.20)
		pool.spawn_burst(end_p, col, 5)

func _update_signature_action(idx: int, hero: MathHero, enemies: Array[ArenaEnemy], enemy_shots: Array[Dictionary], delta: float) -> void:
	var p: Dictionary = GameState.players[idx]
	var cd_map: Dictionary = cds[idx]
	var cd_mult: float = GameState.get_cooldown_mult(idx)
	var area_mult: float = GameState.get_area_mult(idx)
	var dmg_mult: float = GameState.get_damage_mult(idx, "signature")
	var action: String = str(p["sig_action"])

	cd_map["sig"] = float(cd_map["sig"]) - delta
	if float(cd_map["sig"]) > 0.0:
		return

	match action:
		"arcane_bolt":
			var target: ArenaEnemy = _find_nearest_from(hero.global_position, 420.0, enemies)
			if target == null:
				cd_map["sig"] = 0.14
				return
			var hs_lv: int = GameState.get_mastery_node_lv(idx, "homing_surge")
			var split_lv: int = GameState.get_mastery_node_lv(idx, "split_star")
			var shots: int = 1 + hs_lv
			var base_a: float = (target.global_position - hero.global_position).angle()
			var dmg: float = 28.0 * dmg_mult
			hero.play_attack_lunge(Vector2.RIGHT.rotated(base_a))
			for s: int in range(shots):
				var spread: float = 0.0 if shots == 1 else (float(s) - float(shots - 1) * 0.5) * 0.22
				var sp := Sprite2D.new()
				sp.texture = PixelArt.get_tex("evo_bolt" if split_lv > 0 else "wand_bolt")
				sp.position = hero.global_position
				sp.z_index = 8
				world_root.add_child(sp)
				projectiles.append({
					"kind": "bolt", "owner": idx, "weapon_id": "signature", "node": sp,
					"vel": Vector2.RIGHT.rotated(base_a + spread) * 355.0,
					"dmg": dmg, "pierce": 1 + (1 if hs_lv >= 2 else 0) + GameState.get_extra_pierce(idx),
					"hit": [], "life": 1.35, "evo": split_lv > 0,
					"homing": true, "homing_str": 4.2 + float(hs_lv) * 2.2, "split_lv": split_lv
				})
			AudioSynth.play_sfx("wand")
			cd_map["sig"] = 0.56 * cd_mult

		"sword_slash":
			var target2: ArenaEnemy = _find_nearest_from(hero.global_position, 130.0, enemies)
			var wide_lv: int = GameState.get_mastery_node_lv(idx, "wide_arc")
			var parry_lv: int = GameState.get_mastery_node_lv(idx, "parry_slash")
			var aim_dir: Vector2 = (target2.global_position - hero.global_position).normalized() if target2 else hero.get_facing_dir()
			var aim_ang: float = aim_dir.angle()
			var arc_rad: float = deg_to_rad(135.0 + float(wide_lv) * 24.0)
			var reach: float = (70.0 + float(wide_lv) * 14.0) * clampf(area_mult, 0.95, 1.35)
			var dmg2: float = (34.0 + float(wide_lv) * 10.0) * dmg_mult
			hero.play_attack_lunge(aim_dir)
			_spawn_slash_arc(hero.global_position, aim_ang, arc_rad, reach, Color(0.98, 0.85, 0.22, 0.65))
			_spawn_slash_arc(hero.global_position, aim_ang, arc_rad * 0.82, reach * 0.82, Color(0.38, 0.85, 1.0, 0.55))
			AudioSynth.play_sfx("sword_slash")
			var hit_any: bool = false
			for e: ArenaEnemy in enemies.duplicate():
				if not is_instance_valid(e) or not e.alive:
					continue
				var dv: Vector2 = e.global_position - hero.global_position
				if dv.length() <= reach + e.hit_radius:
					var diff: float = absf(wrapf(dv.angle() - aim_ang, -PI, PI))
					if diff <= arc_rad * 0.55:
						hit_any = true
						var kb: float = 32.0 + float(parry_lv) * 14.0
						e.apply_knockback(dv, kb)
						deal_hit(idx, "signature", e, dmg2, hero.global_position, Color("#fde047"))
			if hit_any:
				AudioSynth.play_sfx("enemy_hit")
			if parry_lv > 0:
				for j: int in range(enemy_shots.size() - 1, -1, -1):
					var sh: Dictionary = enemy_shots[j]
					var shp: Sprite2D = sh["node"]
					if is_instance_valid(shp) and shp.global_position.distance_to(hero.global_position) <= reach + 16.0:
						pool.spawn_burst(shp.global_position, Color("#38bdf8"), 5)
						pool.spawn_popup(shp.global_position, "PARRY!", Color("#38bdf8"))
						shp.queue_free()
						enemy_shots.remove_at(j)
			cd_map["sig"] = 0.68 * cd_mult

		"bow_volley":
			var target3: ArenaEnemy = _find_nearest_from(hero.global_position, 440.0, enemies)
			if target3 == null:
				cd_map["sig"] = 0.14
				return
			var ma_lv: int = GameState.get_mastery_node_lv(idx, "multi_arrow")
			var crit_lv: int = GameState.get_mastery_node_lv(idx, "crit_eye")
			var arrows: int = 2 + ma_lv + (1 if ma_lv >= 2 else 0)
			var base_a3: float = (target3.global_position - hero.global_position).angle()
			hero.play_attack_lunge(Vector2.RIGHT.rotated(base_a3))
			for i: int in range(arrows):
				var spread3: float = (float(i) - float(arrows - 1) * 0.5) * 0.11
				var is_crit: bool = crit_lv > 0 and GameState.wave_rng.randf() < (0.25 * float(crit_lv))
				var dmg3: float = 22.0 * dmg_mult * (1.8 if is_crit else 1.0)
				spawn_arrow(idx, hero.global_position, base_a3 + spread3, dmg3, 2 + (1 if ma_lv >= 1 else 0), is_crit)
			AudioSynth.play_sfx("bow_shot")
			cd_map["sig"] = 0.54 * cd_mult

		"arc_cannon":
			var first: ArenaEnemy = _find_nearest_from(hero.global_position, 360.0, enemies)
			if first == null:
				cd_map["sig"] = 0.18
				return
			var chain_lv: int = GameState.get_mastery_node_lv(idx, "arc_chain")
			var dual_lv: int = GameState.get_mastery_node_lv(idx, "dual_coil")
			var chains: int = 3 + chain_lv * 2
			var dmg4: float = (28.0 + float(chain_lv) * 7.0) * dmg_mult
			hero.play_attack_lunge((first.global_position - hero.global_position).normalized())
			var pts: Array[Vector2] = [hero.global_position]
			var hit_list: Array[ArenaEnemy] = []
			var cur: ArenaEnemy = first
			for _c: int in range(chains):
				if cur == null or not is_instance_valid(cur):
					break
				hit_list.append(cur)
				pts.append(cur.global_position)
				var next_e: ArenaEnemy = null
				var nd: float = 185.0
				for cand: ArenaEnemy in enemies:
					if is_instance_valid(cand) and cand.alive and not hit_list.has(cand):
						var d: float = cand.global_position.distance_to(cur.global_position)
						if d < nd:
							nd = d
							next_e = cand
				deal_hit(idx, "signature", cur, dmg4, hero.global_position, Color("#38bdf8"), {"ignores_shield": true})
				cur = next_e
			_spawn_lightning_bolt(pts, Color("#38bdf8"), 3.6, 0.24)
			AudioSynth.play_sfx("lightning")
			lightning_casts[idx] += 1
			if lightning_casts[idx] >= 3:
				lightning_casts[idx] = 0
				_spawn_tesla_turret(idx, hero.global_position, 26.0 * dmg_mult, 5.0 + float(dual_lv) * 1.5, 1 + dual_lv)
			cd_map["sig"] = 1.05 * cd_mult

		"potion_flask":
			var target5: ArenaEnemy = _find_nearest_from(hero.global_position, 320.0, enemies)
			var mf_lv: int = GameState.get_mastery_node_lv(idx, "multi_flask")
			var wp_lv: int = GameState.get_mastery_node_lv(idx, "wide_pool")
			var hp_lv: int = GameState.get_mastery_node_lv(idx, "heal_pool")
			var count5: int = 1 + mf_lv
			var base_pos: Vector2 = target5.global_position if target5 else (hero.global_position + hero.get_facing_dir() * 90.0)
			hero.play_attack_lunge((base_pos - hero.global_position).normalized())
			for i5: int in range(count5):
				var off := Vector2.ZERO if i5 == 0 else Vector2(GameState.wave_rng.randf_range(-65.0, 65.0), GameState.wave_rng.randf_range(-65.0, 65.0))
				var dest: Vector2 = _find_walkable_cb.call(base_pos + off, hero.global_position) as Vector2
				var sp5 := Sprite2D.new()
				sp5.texture = PixelArt.get_tex("potion_flask")
				sp5.position = hero.global_position
				sp5.z_index = 10
				world_root.add_child(sp5)
				flasks.append({
					"owner": idx, "node": sp5, "start": hero.global_position, "dest": dest,
					"t": 0.0, "dur": 0.42,
					"rad": (48.0 + float(wp_lv) * 14.0) * clampf(area_mult, 0.9, 1.45),
					"pool_dur": 3.2 + float(wp_lv) * 0.8,
					"dmg": 18.0 * dmg_mult, "heal_lv": hp_lv
				})
			AudioSynth.play_sfx("boomerang", 0.08)
			cd_map["sig"] = 1.15 * cd_mult

		"greatsword_cleave":
			var target6: ArenaEnemy = _find_nearest_from(hero.global_position, 145.0, enemies)
			var ww_lv: int = GameState.get_mastery_node_lv(idx, "whirlwind")
			var fw_lv: int = GameState.get_mastery_node_lv(idx, "flame_wave")
			var aim_dir6: Vector2 = (target6.global_position - hero.global_position).normalized() if target6 else hero.get_facing_dir()
			var aim_ang6: float = aim_dir6.angle()
			var arc_rad6: float = TAU if ww_lv >= 1 else deg_to_rad(210.0)
			var reach6: float = (78.0 + float(ww_lv) * 14.0) * clampf(area_mult, 0.95, 1.35)
			var dmg6: float = 42.0 * dmg_mult
			hero.play_attack_lunge(aim_dir6)
			_spawn_slash_arc(hero.global_position, aim_ang6, arc_rad6, reach6, Color(0.96, 0.25, 0.25, 0.68))
			_spawn_slash_arc(hero.global_position, aim_ang6, arc_rad6 * 0.85, reach6 * 0.78, Color(0.98, 0.60, 0.15, 0.58))
			AudioSynth.play_sfx("greatsword")
			var hit_any6: bool = false
			for e6: ArenaEnemy in enemies.duplicate():
				if not is_instance_valid(e6) or not e6.alive:
					continue
				var dv6: Vector2 = e6.global_position - hero.global_position
				if dv6.length() <= reach6 + e6.hit_radius:
					var diff6: float = absf(wrapf(dv6.angle() - aim_ang6, -PI, PI))
					if ww_lv >= 1 or diff6 <= arc_rad6 * 0.55:
						hit_any6 = true
						e6.apply_knockback(dv6, 20.0)
						deal_hit(idx, "signature", e6, dmg6, hero.global_position, Color("#fb7185"))
			if hit_any6:
				AudioSynth.play_sfx("enemy_hit")
			if fw_lv > 0:
				for f_i: int in range(fw_lv):
					var sp6 := Sprite2D.new()
					sp6.texture = PixelArt.get_tex("boss_shot")
					sp6.modulate = Color("#fb923c")
					sp6.position = hero.global_position
					sp6.z_index = 9
					world_root.add_child(sp6)
					var spr6: float = (float(f_i) - float(fw_lv - 1) * 0.5) * 0.22
					projectiles.append({
						"kind": "bolt", "owner": idx, "weapon_id": "signature", "node": sp6,
						"vel": Vector2.RIGHT.rotated(aim_ang6 + spr6) * 330.0,
						"dmg": 28.0 * dmg_mult, "pierce": 3 + GameState.get_extra_pierce(idx),
						"hit": [], "life": 0.9, "evo": true
					})
			cd_map["sig"] = 0.78 * cd_mult

		"chrono_pulse":
			var df_lv: int = GameState.get_mastery_node_lv(idx, "deep_freeze")
			var de_lv: int = GameState.get_mastery_node_lv(idx, "double_echo")
			var rad7: float = 115.0 * area_mult
			var dmg7: float = 30.0 * dmg_mult
			var slow_mult7: float = 0.35 if df_lv >= 1 else 0.55
			var slow_dur7: float = 3.5 if df_lv >= 1 else 2.5
			var center_p: Vector2 = hero.global_position
			hero.play_attack_lunge(hero.get_facing_dir())
			AudioSynth.play_sfx("chrono_tick")
			_detonate_chrono_ring(idx, center_p, rad7, dmg7, slow_dur7, slow_mult7, Color("#a855f7"), enemies)
			if de_lv > 0:
				var echo_tw: Tween = hero.create_tween()
				echo_tw.tween_interval(0.42)
				echo_tw.tween_callback(func() -> void:
					if GameState.is_active and not GameState.is_ended:
						AudioSynth.play_sfx("chrono_tick", 0.12)
						_detonate_chrono_ring(idx, center_p, rad7 * 1.15, dmg7 * (0.65 + float(de_lv) * 0.2), slow_dur7, slow_mult7, Color("#38bdf8"), enemies)
				)
			cd_map["sig"] = 1.12 * cd_mult

func _detonate_chrono_ring(idx: int, at: Vector2, rad: float, dmg: float, slow_dur: float, slow_mult: float, col: Color, enemies: Array[ArenaEnemy]) -> void:
	pool.spawn_ring(at, rad, col)
	for e: ArenaEnemy in enemies.duplicate():
		if is_instance_valid(e) and e.alive and e.global_position.distance_to(at) <= rad + e.hit_radius:
			e.apply_slow(slow_dur, slow_mult)
			deal_hit(idx, "signature", e, dmg, at, col, {"ignores_shield": true})

func _update_weapons_for(idx: int, hero: MathHero, enemies: Array[ArenaEnemy], gems: Array[XpGem], delta: float) -> void:
	var p: Dictionary = GameState.players[idx]
	var cd_map: Dictionary = cds[idx]
	var cd_mult: float = GameState.get_cooldown_mult(idx)
	var area_mult: float = GameState.get_area_mult(idx)

	# 1. Star Wand / Cosmic Barrage
	var w_lv: int = int(p["weapons"].get("wand", 0))
	if w_lv > 0:
		cd_map["wand"] = float(cd_map["wand"]) - delta
		if float(cd_map["wand"]) <= 0.0:
			var target: ArenaEnemy = _find_nearest_from(hero.global_position, 390.0, enemies)
			if target:
				var evo: bool = w_lv >= 6
				var base_ang: float = (target.global_position - hero.global_position).angle()
				var shots: int = 5 if evo else (4 if w_lv >= 5 else (3 if w_lv >= 4 else (2 if w_lv >= 2 else 1)))
				var dmg: float = (64.0 if evo else (16.0 + float(w_lv) * 7.0)) * GameState.get_damage_mult(idx, "wand")
				for s: int in range(shots):
					var spread: float = 0.0 if shots == 1 else (float(s) - float(shots - 1) * 0.5) * 0.14
					var ang: float = base_ang + spread
					var sp := Sprite2D.new()
					sp.texture = PixelArt.get_tex("evo_bolt" if evo else "wand_bolt")
					sp.position = hero.global_position
					sp.z_index = 8
					world_root.add_child(sp)
					projectiles.append({
						"kind": "bolt", "owner": idx, "weapon_id": "wand", "node": sp,
						"vel": Vector2.RIGHT.rotated(ang) * (410.0 if evo else 340.0),
						"dmg": dmg, "pierce": (4 if evo else (2 if w_lv >= 4 else 1)) + GameState.get_extra_pierce(idx),
						"hit": [], "life": 1.3, "evo": evo
					})
				AudioSynth.play_sfx("wand")
				cd_map["wand"] = (0.34 if evo else (0.50 if w_lv >= 3 else 0.64)) * cd_mult
			else:
				cd_map["wand"] = 0.14

	# 2. Orbiting Pi Orbs / Solar Halo
	var orb_lv: int = int(p["weapons"].get("orbs", 0))
	var pi_orbs: Array = pi_orbs_by_p[idx]
	if orb_lv > 0 and not pi_orbs.is_empty():
		var evo2: bool = orb_lv >= 6
		var radius: float = (64.0 if evo2 else (46.0 if orb_lv < 3 else 56.0)) * clampf(area_mult, 0.9, 1.35)
		orb_angles[idx] = fmod(orb_angles[idx] + (5.2 if evo2 else (3.1 + float(orb_lv) * 0.35)) * delta, TAU)
		var dmg2: float = (48.0 if evo2 else (13.0 + float(orb_lv) * 5.0)) * GameState.get_damage_mult(idx, "orbs")
		for i: int in range(pi_orbs.size()):
			var sp2: Sprite2D = pi_orbs[i]
			if not is_instance_valid(sp2):
				continue
			var ang2: float = orb_angles[idx] + float(i) * (TAU / float(pi_orbs.size()))
			sp2.position = hero.global_position + Vector2(cos(ang2), sin(ang2)) * radius
			for e: ArenaEnemy in enemies.duplicate():
				if is_instance_valid(e) and e.alive and e.orb_cd <= 0.0:
					if e.global_position.distance_to(sp2.position) < e.hit_radius + (13.0 if evo2 else 10.0):
						e.orb_cd = 0.28 if evo2 else 0.36
						AudioSynth.play_sfx("orb_clang")
						deal_hit(idx, "orbs", e, dmg2, sp2.position, Color("#fb923c") if evo2 else Color("#fde047"))
						if evo2:
							orb_hits[idx] += 1
							if orb_hits[idx] >= 10:
								orb_hits[idx] = 0
								p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 1.0)

	# 3. Chain Lightning / Tesla Storm
	var l_lv: int = int(p["weapons"].get("lightning", 0))
	if l_lv > 0:
		cd_map["lightning"] = float(cd_map["lightning"]) - delta
		if float(cd_map["lightning"]) <= 0.0:
			var first: ArenaEnemy = _find_nearest_from(hero.global_position, 340.0, enemies)
			if first:
				var evo3: bool = l_lv >= 6
				var chains: int = 8 if evo3 else (6 if l_lv >= 5 else (4 if l_lv >= 4 else (3 if l_lv >= 2 else 2)))
				var dmg3: float = (82.0 if evo3 else (22.0 + float(l_lv) * 9.0)) * GameState.get_damage_mult(idx, "lightning")
				var pts3: Array[Vector2] = [hero.global_position]
				var hit_list: Array[ArenaEnemy] = []
				var cur: ArenaEnemy = first
				for _c: int in range(chains):
					if cur == null or not is_instance_valid(cur):
						break
					hit_list.append(cur)
					pts3.append(cur.global_position)
					if evo3:
						for g: XpGem in gems:
							if is_instance_valid(g) and g.global_position.distance_to(cur.global_position) < 90.0:
								g.global_position = g.global_position.lerp(hero.global_position, 0.55)
					var next_e: ArenaEnemy = null
					var nd: float = 175.0
					for cand: ArenaEnemy in enemies:
						if is_instance_valid(cand) and cand.alive and not hit_list.has(cand):
							var d: float = cand.global_position.distance_to(cur.global_position)
							if d < nd:
								nd = d
								next_e = cand
					deal_hit(idx, "lightning", cur, dmg3, hero.global_position, Color("#38bdf8") if evo3 else Color("#fde047"), {"ignores_shield": true})
					cur = next_e
				_spawn_lightning_bolt(pts3, Color("#38bdf8") if evo3 else Color("#fde047"), 4.0 if evo3 else 3.2, 0.26)
				AudioSynth.play_sfx("lightning")
				if str(p["hero_id"]) == "inventor":
					lightning_casts[idx] += 1
					if lightning_casts[idx] >= 4:
						lightning_casts[idx] = 0
						_spawn_tesla_turret(idx, hero.global_position, 24.0 * GameState.get_damage_mult(idx, "lightning"))
				cd_map["lightning"] = (1.15 if evo3 else (1.5 if l_lv >= 2 else 1.9)) * cd_mult
			else:
				cd_map["lightning"] = 0.24

	# 4. Boomerang Disc / Chrono Discs
	var b_lv: int = int(p["weapons"].get("boomerang", 0))
	if b_lv > 0:
		cd_map["boomerang"] = float(cd_map["boomerang"]) - delta
		if float(cd_map["boomerang"]) <= 0.0:
			var evo4: bool = b_lv >= 6
			var blades: int = 6 if evo4 else (4 if b_lv >= 5 else (3 if b_lv >= 4 else (2 if b_lv >= 2 else 1)))
			var near: ArenaEnemy = _find_nearest_from(hero.global_position, 360.0, enemies)
			var base_a: float = (near.global_position - hero.global_position).angle() if near else 0.0
			var dmg4: float = (72.0 if evo4 else (20.0 + float(b_lv) * 8.0)) * GameState.get_damage_mult(idx, "boomerang")
			for b: int in range(blades):
				var ang4: float = base_a + float(b) * (TAU / float(blades))
				var sp4 := Sprite2D.new()
				sp4.texture = PixelArt.get_tex("evo_disc" if evo4 else "boomerang")
				sp4.position = hero.global_position
				sp4.z_index = 9
				world_root.add_child(sp4)
				projectiles.append({
					"kind": "boomerang", "owner": idx, "weapon_id": "boomerang", "node": sp4,
					"dir": Vector2.RIGHT.rotated(ang4),
					"speed": 310.0 if evo4 else (250.0 + float(b_lv) * 20.0),
					"age": 0.0, "max_age": 1.6, "dmg": dmg4, "cd_map": {}, "evo": evo4
				})
			AudioSynth.play_sfx("boomerang")
			cd_map["boomerang"] = (1.55 if evo4 else 2.0) * cd_mult

	# 5. Nova Burst / Omega Nova
	var n_lv: int = int(p["weapons"].get("nova", 0))
	if n_lv > 0:
		cd_map["nova"] = float(cd_map["nova"]) - delta
		if float(cd_map["nova"]) <= 0.0:
			var evo5: bool = n_lv >= 6
			var rad5: float = (230.0 if evo5 else (95.0 + float(n_lv) * 20.0)) * area_mult
			var dmg5: float = (95.0 if evo5 else (24.0 + float(n_lv) * 12.0)) * GameState.get_damage_mult(idx, "nova")
			AudioSynth.play_sfx("nova")
			pool.spawn_ring(hero.global_position, rad5, Color("#f43f5e") if evo5 else Color("#fb923c"))
			if evo5:
				pool.spawn_ring(hero.global_position, rad5 * 0.65, Color("#fde047"))
			for e5: ArenaEnemy in enemies.duplicate():
				if is_instance_valid(e5) and e5.alive and e5.global_position.distance_to(hero.global_position) <= rad5 + e5.hit_radius:
					e5.apply_knockback(e5.global_position - hero.global_position, 28.0 if evo5 else 18.0)
					deal_hit(idx, "nova", e5, dmg5, hero.global_position, Color("#f43f5e") if evo5 else Color("#fb923c"), {"ignores_shield": true})
			cd_map["nova"] = (1.85 if evo5 else (2.3 if n_lv >= 3 else 2.9)) * cd_mult

	# 6. NEW: Fraction Beam / Infinity Beam (piercing line laser)
	var fb_lv: int = int(p["weapons"].get("fraction_beam", 0))
	if fb_lv > 0:
		cd_map["fraction_beam"] = float(cd_map["fraction_beam"]) - delta
		if float(cd_map["fraction_beam"]) <= 0.0:
			var target_fb: ArenaEnemy = _find_nearest_from(hero.global_position, 390.0, enemies)
			if target_fb:
				var evo6: bool = fb_lv >= 6
				var dir6: Vector2 = (target_fb.global_position - hero.global_position).normalized()
				var beam_len: float = (360.0 if evo6 else (260.0 + float(fb_lv) * 18.0)) * clampf(area_mult, 0.95, 1.3)
				var half_w: float = 24.0 if evo6 else (15.0 + float(fb_lv) * 2.0)
				var dmg6: float = (86.0 if evo6 else (26.0 + float(fb_lv) * 10.0)) * GameState.get_damage_mult(idx, "fraction_beam")
				var dirs6: Array[Vector2] = [dir6, -dir6] if (fb_lv >= 4 or evo6) else [dir6]
				var col6: Color = Color("#f472b6") if evo6 else Color("#22d3ee")
				for bd: Vector2 in dirs6:
					var end_p: Vector2 = hero.global_position + bd * beam_len
					_spawn_laser_beam(hero.global_position, end_p, col6, half_w * 0.80, 0.27)
					for e6: ArenaEnemy in enemies.duplicate():
						if not is_instance_valid(e6) or not e6.alive:
							continue
						var rel: Vector2 = e6.global_position - hero.global_position
						var proj: float = rel.dot(bd)
						if proj >= 0.0 and proj <= beam_len:
							var perp_d: float = absf(rel.cross(bd))
							if perp_d <= half_w + e6.hit_radius:
								if pool != null:
									pool.spawn_burst(e6.global_position, col6, 4)
								deal_hit(idx, "fraction_beam", e6, dmg6, hero.global_position, col6, {"ignores_shield": fb_lv >= 3 or evo6})
				AudioSynth.play_sfx("beam_fire")
				cd_map["fraction_beam"] = (1.10 if evo6 else (1.45 if fb_lv >= 3 else 1.80)) * cd_mult
			else:
				cd_map["fraction_beam"] = 0.20

	# 7. NEW: Matrix Mine / Equation Minefield
	var mm_lv: int = int(p["weapons"].get("matrix_mine", 0))
	if mm_lv > 0:
		cd_map["matrix_mine"] = float(cd_map["matrix_mine"]) - delta
		if float(cd_map["matrix_mine"]) <= 0.0:
			var evo7: bool = mm_lv >= 6
			var max_m: int = 8 if evo7 else (5 if mm_lv >= 4 else 3)
			var drop_n: int = 3 if evo7 else (2 if mm_lv >= 2 else 1)
			var rad7: float = (78.0 if evo7 else (54.0 + float(mm_lv) * 5.0)) * clampf(area_mult, 0.95, 1.35)
			var dmg7: float = (98.0 if evo7 else (32.0 + float(mm_lv) * 12.0)) * GameState.get_damage_mult(idx, "matrix_mine")
			for m_i: int in range(drop_n):
				if mines.size() >= max_m * GameState.players.size():
					break
				var off7 := Vector2.ZERO if m_i == 0 else Vector2(GameState.wave_rng.randf_range(-42.0, 42.0), GameState.wave_rng.randf_range(-42.0, 42.0))
				var m_pos: Vector2 = _find_walkable_cb.call(hero.global_position + off7, hero.global_position) as Vector2
				var msp := Sprite2D.new()
				msp.texture = PixelArt.get_tex("matrix_mine")
				msp.position = m_pos
				msp.z_index = 4
				if evo7:
					msp.modulate = Color("#fde047")
				world_root.add_child(msp)
				mines.append({
					"owner": idx, "node": msp, "pos": m_pos, "arm": 0.35, "life": 9.5,
					"rad": rad7, "dmg": dmg7, "stun": 0.55 if (mm_lv >= 3 or evo7) else 0.0, "evo": evo7
				})
			AudioSynth.play_sfx("mine_set")
			cd_map["matrix_mine"] = (1.65 if evo7 else 2.25) * cd_mult

	# 8. NEW: Prism Turret / Geometric Satellite (orbiting drones firing chaining lasers)
	var pt_lv: int = int(p["weapons"].get("prism_turret", 0))
	var drones: Array = prism_drones_by_p[idx] if idx < prism_drones_by_p.size() else []
	if pt_lv > 0 and not drones.is_empty():
		var evo8: bool = pt_lv >= 6
		var t_ang: float = GameState.elapsed * 2.1 + float(idx) * PI
		for d_i: int in range(drones.size()):
			var dsp: Sprite2D = drones[d_i] as Sprite2D
			if is_instance_valid(dsp):
				var a8: float = t_ang + float(d_i) * PI
				dsp.position = hero.global_position + Vector2(cos(a8), sin(a8)) * 42.0
		cd_map["prism_turret"] = float(cd_map["prism_turret"]) - delta
		if float(cd_map["prism_turret"]) <= 0.0:
			var fired_any: bool = false
			var range8: float = 240.0 if evo8 else (180.0 + float(pt_lv) * 14.0)
			var bounces: int = 3 if evo8 else (2 if pt_lv >= 2 else 1)
			var dmg8: float = (56.0 if evo8 else (18.0 + float(pt_lv) * 7.0)) * GameState.get_damage_mult(idx, "prism_turret")
			for dsp_v: Variant in drones:
				var dsp2: Sprite2D = dsp_v as Sprite2D
				if not is_instance_valid(dsp2):
					continue
				var t8: ArenaEnemy = _find_nearest_from(dsp2.global_position, range8, enemies)
				if t8 == null:
					continue
				fired_any = true
				var pts8: Array[Vector2] = [dsp2.global_position]
				var hit8: Array[ArenaEnemy] = []
				var cur8: ArenaEnemy = t8
				for _b: int in range(bounces):
					if cur8 == null or not is_instance_valid(cur8):
						break
					hit8.append(cur8)
					pts8.append(cur8.global_position)
					var nxt8: ArenaEnemy = null
					var nd8: float = 155.0
					for c8: ArenaEnemy in enemies:
						if is_instance_valid(c8) and c8.alive and not hit8.has(c8):
							var dd: float = c8.global_position.distance_to(cur8.global_position)
							if dd < nd8:
								nd8 = dd
								nxt8 = c8
					deal_hit(idx, "prism_turret", cur8, dmg8, dsp2.global_position, Color("#fde047") if evo8 else Color("#22d3ee"), {"ignores_shield": evo8})
					cur8 = nxt8
				var lcol8: Color = Color("#fde047") if evo8 else Color("#22d3ee")
				for seg8: int in range(pts8.size() - 1):
					_spawn_laser_beam(pts8[seg8], pts8[seg8 + 1], lcol8, 6.0 if evo8 else 4.5, 0.20)
			if fired_any:
				AudioSynth.play_sfx("beam_fire", 0.12)
				cd_map["prism_turret"] = (0.58 if evo8 else (0.82 if pt_lv >= 2 else 1.05)) * cd_mult
			else:
				cd_map["prism_turret"] = 0.20

func _spawn_tesla_turret(owner_idx: int, pos: Vector2, dmg: float, life_sec: float = 5.0, max_count: int = 1) -> void:
	var owned: Array = []
	for t: Dictionary in turrets:
		if int(t["owner"]) == owner_idx and is_instance_valid(t["node"]):
			owned.append(t)
	while owned.size() >= max_count:
		var old_t: Dictionary = owned.pop_front()
		if is_instance_valid(old_t["node"]):
			(old_t["node"] as Node).queue_free()
		turrets.erase(old_t)
	var sp := Sprite2D.new()
	sp.texture = PixelArt.get_tex("tesla_coil")
	sp.position = pos
	sp.z_index = 5
	world_root.add_child(sp)
	turrets.append({"owner": owner_idx, "node": sp, "life": life_sec, "cd": 0.25, "dmg": dmg})
	pool.spawn_popup(pos + Vector2(0, -18), "เสาเทสลา!", Color("#38bdf8"))

func _update_turrets(enemies: Array[ArenaEnemy], delta: float) -> void:
	for i: int in range(turrets.size() - 1, -1, -1):
		var t: Dictionary = turrets[i]
		var sp: Sprite2D = t["node"]
		if not is_instance_valid(sp):
			turrets.remove_at(i)
			continue
		t["life"] = float(t["life"]) - delta
		t["cd"] = float(t["cd"]) - delta
		if float(t["cd"]) <= 0.0:
			var target: ArenaEnemy = _find_nearest_from(sp.global_position, 175.0, enemies)
			if target:
				t["cd"] = 0.62
				var owner_i: int = int(t["owner"])
				_spawn_lightning_bolt([sp.global_position + Vector2(0, -6), target.global_position], Color("#38bdf8"), 2.8, 0.20)
				AudioSynth.play_sfx("tesla")
				deal_hit(owner_i, "signature", target, float(t["dmg"]), sp.global_position, Color("#38bdf8"), {"ignores_shield": true})
				if GameState.get_mastery_node_lv(owner_i, "coil_nova") >= 1:
					pool.spawn_ring(sp.global_position, 68.0, Color("#38bdf8"))
					for ne: ArenaEnemy in enemies.duplicate():
						if is_instance_valid(ne) and ne.alive and ne != target and ne.global_position.distance_to(sp.global_position) <= 68.0:
							deal_hit(owner_i, "signature", ne, float(t["dmg"]) * 0.6, sp.global_position, Color("#38bdf8"), {"ignores_shield": true})
			else:
				t["cd"] = 0.2
		if float(t["life"]) <= 0.0:
			sp.queue_free()
			turrets.remove_at(i)

func _update_flasks(delta: float) -> void:
	for i: int in range(flasks.size() - 1, -1, -1):
		var f: Dictionary = flasks[i]
		var sp: Sprite2D = f["node"]
		if not is_instance_valid(sp):
			flasks.remove_at(i)
			continue
		f["t"] = float(f["t"]) + delta
		var prog: float = clampf(float(f["t"]) / maxf(0.05, float(f["dur"])), 0.0, 1.0)
		var base_p: Vector2 = (f["start"] as Vector2).lerp(f["dest"] as Vector2, prog)
		sp.position = base_p + Vector2(0.0, -sin(prog * PI) * 34.0)
		sp.rotation += 11.0 * delta
		if prog >= 1.0:
			AudioSynth.play_sfx("flask_break")
			pool.spawn_burst(f["dest"], Color("#4ade80"), 9)
			_create_acid_pool(int(f["owner"]), f["dest"], float(f["rad"]), float(f["pool_dur"]), float(f["dmg"]), int(f["heal_lv"]))
			sp.queue_free()
			flasks.remove_at(i)

func _create_acid_pool(owner_idx: int, pos: Vector2, rad: float, dur: float, dmg: float, heal_lv: int) -> void:
	var poly := Polygon2D.new()
	var pts := PackedVector2Array()
	var rim := Line2D.new()
	rim.width = 2.2
	rim.default_color = Color(0.52, 0.98, 0.68, 0.82)
	rim.closed = true
	for k: int in range(22):
		var a: float = float(k) * (TAU / 22.0)
		var pt := Vector2(cos(a), sin(a)) * rad
		pts.append(pt)
		rim.add_point(pt)
	poly.polygon = pts
	poly.color = Color(0.16, 0.83, 0.45, 0.30)
	poly.position = pos
	poly.z_index = -1
	poly.add_child(rim)
	world_root.add_child(poly)
	acid_pools.append({"owner": owner_idx, "node": poly, "pos": pos, "rad": rad, "life": dur, "tick": 0.1, "bubble_cd": 0.2, "dmg": dmg, "heal_lv": heal_lv})

func _update_acid_pools(heroes: Array[MathHero], enemies: Array[ArenaEnemy], delta: float) -> void:
	for i: int in range(acid_pools.size() - 1, -1, -1):
		var ap: Dictionary = acid_pools[i]
		var poly: Polygon2D = ap["node"]
		if not is_instance_valid(poly):
			acid_pools.remove_at(i)
			continue
		ap["life"] = float(ap["life"]) - delta
		ap["tick"] = float(ap["tick"]) - delta
		ap["bubble_cd"] = float(ap.get("bubble_cd", 0.25)) - delta
		if float(ap["bubble_cd"]) <= 0.0 and pool != null:
			ap["bubble_cd"] = 0.28
			var b_ang: float = randf() * TAU
			var b_dist: float = randf() * float(ap["rad"]) * 0.78
			pool.spawn_trail((ap["pos"] as Vector2) + Vector2(cos(b_ang), sin(b_ang)) * b_dist, Color("#4ade80"), 0.55, 0.32)
		if float(ap["tick"]) <= 0.0:
			ap["tick"] = 0.45
			var pos: Vector2 = ap["pos"]
			var rad: float = float(ap["rad"])
			for e: ArenaEnemy in enemies.duplicate():
				if is_instance_valid(e) and e.alive and e.global_position.distance_to(pos) <= rad + e.hit_radius:
					deal_hit(int(ap["owner"]), "signature", e, float(ap["dmg"]), pos, Color("#4ade80"), {"ignores_shield": true})
			var h_lv: int = int(ap["heal_lv"])
			if h_lv > 0 or GameState.mode == "coop_team":
				for h_idx: int in range(heroes.size()):
					var hh: MathHero = heroes[h_idx]
					if is_instance_valid(hh) and hh.is_alive_active() and hh.global_position.distance_to(pos) <= rad:
						var pl: Dictionary = GameState.players[h_idx]
						if float(pl["hp"]) < float(pl["max_hp"]):
							var h_amt: float = 2.0 + float(h_lv) * 2.0
							pl["hp"] = minf(float(pl["max_hp"]), float(pl["hp"]) + h_amt)
		if float(ap["life"]) <= 0.5:
			poly.modulate.a = clampf(float(ap["life"]) / 0.5, 0.0, 1.0)
		if float(ap["life"]) <= 0.0:
			poly.queue_free()
			acid_pools.remove_at(i)

func _update_mines(enemies: Array[ArenaEnemy], delta: float) -> void:
	for i: int in range(mines.size() - 1, -1, -1):
		var m: Dictionary = mines[i]
		var sp: Sprite2D = m["node"]
		if not is_instance_valid(sp):
			mines.remove_at(i)
			continue
		m["arm"] = maxf(0.0, float(m["arm"]) - delta)
		m["life"] = float(m["life"]) - delta
		var pulse_m: float = 1.0 + sin(float(m["life"]) * 9.0) * 0.12
		sp.scale = Vector2(pulse_m, pulse_m)
		var triggered: bool = float(m["life"]) <= 0.0
		var pos: Vector2 = m["pos"] as Vector2
		if not triggered and float(m["arm"]) <= 0.0:
			for e: ArenaEnemy in enemies:
				if is_instance_valid(e) and e.alive and e.global_position.distance_to(pos) <= e.hit_radius + 22.0:
					triggered = true
					break
		if triggered:
			var rad: float = float(m["rad"])
			var dmg: float = float(m["dmg"])
			var stun_s: float = float(m["stun"])
			var owner_i: int = int(m["owner"])
			AudioSynth.play_sfx("nova")
			pool.spawn_ring(pos, rad, Color("#f43f5e") if bool(m["evo"]) else Color("#fb923c"))
			pool.spawn_burst(pos, Color("#facc15"), 10)
			for e2: ArenaEnemy in enemies.duplicate():
				if is_instance_valid(e2) and e2.alive and e2.global_position.distance_to(pos) <= rad + e2.hit_radius:
					if stun_s > 0.0:
						e2.apply_stun(stun_s)
					deal_hit(owner_i, "matrix_mine", e2, dmg, pos, Color("#fb923c"), {"ignores_shield": true})
			sp.queue_free()
			mines.remove_at(i)

func _update_projectiles(enemies: Array[ArenaEnemy], delta: float) -> void:
	for i: int in range(projectiles.size() - 1, -1, -1):
		var p: Dictionary = projectiles[i]
		var sp: Sprite2D = p["node"]
		var owner_idx: int = int(p.get("owner", 0))
		var wid: String = str(p.get("weapon_id", "wand"))
		if not is_instance_valid(sp):
			projectiles.remove_at(i)
			continue
		if p["kind"] == "bolt":
			var vel: Vector2 = p["vel"]
			if bool(p.get("homing", false)):
				var near_t: ArenaEnemy = _find_nearest_from(sp.position, 220.0, enemies)
				if near_t:
					var spd: float = vel.length()
					var desired: Vector2 = (near_t.global_position - sp.position).normalized() * spd
					vel = vel.lerp(desired, clampf(float(p.get("homing_str", 4.5)) * delta, 0.0, 0.35))
					p["vel"] = vel
			sp.position += vel * delta
			if bool(p.get("rotate_vel", false)):
				sp.rotation = vel.angle()
			p["trail_acc"] = float(p.get("trail_acc", 0.0)) + delta
			if float(p["trail_acc"]) >= 0.042 and pool != null:
				p["trail_acc"] = 0.0
				var tr_col: Color = Color("#fde047") if bool(p.get("crit", false)) else (Color("#f472b6") if bool(p.get("evo", false)) else Color("#38bdf8"))
				pool.spawn_trail(sp.position, tr_col, 0.62 if bool(p.get("evo", false)) else 0.46, 0.18)
			p["life"] = float(p["life"]) - delta
			var hit_arr: Array = p["hit"]
			for e: ArenaEnemy in enemies.duplicate():
				if is_instance_valid(e) and e.alive and not hit_arr.has(e):
					if e.global_position.distance_to(sp.position) < e.hit_radius + 8.0:
						hit_arr.append(e)
						AudioSynth.play_sfx("enemy_hit")
						var is_crit: bool = bool(p.get("crit", false))
						var pop_col: Color = Color("#fde047") if is_crit else (Color("#f472b6") if bool(p.get("evo", false)) else Color("#38bdf8"))
						deal_hit(owner_idx, wid, e, float(p["dmg"]), sp.position, pop_col, {"is_crit": is_crit})
						if bool(p.get("evo", false)) or is_crit:
							pool.spawn_burst(sp.position, pop_col, 5)
						var sp_lv: int = int(p.get("split_lv", 0))
						if sp_lv > 0:
							p["split_lv"] = 0
							var shard_n: int = 1 + sp_lv
							var base_a: float = vel.angle()
							for k: int in range(shard_n):
								var sh_sp := Sprite2D.new()
								sh_sp.texture = PixelArt.get_tex("wand_bolt")
								sh_sp.scale = Vector2(0.75, 0.75)
								sh_sp.position = sp.position
								sh_sp.z_index = 8
								world_root.add_child(sh_sp)
								var ang_off: float = (float(k) - float(shard_n - 1) * 0.5) * 0.65 + 0.35
								projectiles.append({
									"kind": "bolt", "owner": owner_idx, "weapon_id": wid, "node": sh_sp,
									"vel": Vector2.RIGHT.rotated(base_a + ang_off) * 320.0,
									"dmg": float(p["dmg"]) * 0.55, "pierce": 1, "hit": [e], "life": 0.45, "evo": false
								})
						p["pierce"] = int(p["pierce"]) - 1
						if int(p["pierce"]) <= 0:
							p["life"] = 0.0
							break
			if float(p["life"]) <= 0.0:
				sp.queue_free()
				projectiles.remove_at(i)
		else:
			p["age"] = float(p["age"]) + delta
			sp.rotation += 15.0 * delta
			var factor: float = 1.0 if float(p["age"]) < float(p["max_age"]) * 0.48 else -1.15
			sp.position += (p["dir"] as Vector2) * float(p["speed"]) * factor * delta
			p["trail_acc"] = float(p.get("trail_acc", 0.0)) + delta
			if float(p["trail_acc"]) >= 0.045 and pool != null:
				p["trail_acc"] = 0.0
				pool.spawn_trail(sp.position, Color("#22d3ee") if bool(p.get("evo", false)) else Color("#c084fc"), 0.72 if bool(p.get("evo", false)) else 0.52, 0.20)
			var cd_map: Dictionary = p["cd_map"]
			for e2: ArenaEnemy in enemies.duplicate():
				if is_instance_valid(e2) and e2.alive:
					var eid: int = e2.get_instance_id()
					var prev_t: float = float(cd_map.get(eid, -1.0))
					if float(p["age"]) - prev_t > 0.35 and e2.global_position.distance_to(sp.position) < e2.hit_radius + 14.0:
						cd_map[eid] = float(p["age"])
						AudioSynth.play_sfx("enemy_hit")
						if bool(p.get("evo", false)):
							e2.apply_slow(2.0)
						deal_hit(owner_idx, wid, e2, float(p["dmg"]), sp.position, Color("#22d3ee") if bool(p.get("evo", false)) else Color("#c084fc"))
			if float(p["age"]) >= float(p["max_age"]):
				sp.queue_free()
				projectiles.remove_at(i)
