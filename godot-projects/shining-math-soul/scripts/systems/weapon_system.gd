class_name WeaponSystem
extends Node2D
## Hybrid Auto-Attack + 8-Class Hold-to-Charge 3-Tier Bursts + 6 Soul Bursts + 8 Ground Skills
## + Projectile & Ninja Decoy Log Manager for Shining Math Soul.

var vfx: ArenaVfx
var _auto_cd: Array[float] = [0.0, 0.0]
var _skill_cds: Dictionary = {}
var _projs: Array[Dictionary] = []
var _enemy_projs: Array[Dictionary] = []
var _mines: Array[Dictionary] = []
var _decoys: Array[Dictionary] = []
var _tri_idx: int = 0
var _orbit_angle: float = 0.0

func clear_all() -> void:
	for p: Dictionary in _projs:
		if is_instance_valid(p.get("node")):
			(p["node"] as Node).queue_free()
	for ep: Dictionary in _enemy_projs:
		if is_instance_valid(ep.get("node")):
			(ep["node"] as Node).queue_free()
	for m: Dictionary in _mines:
		if is_instance_valid(m.get("node")):
			(m["node"] as Node).queue_free()
	for d: Dictionary in _decoys:
		if is_instance_valid(d.get("node")):
			(d["node"] as Node).queue_free()
	_projs.clear()
	_enemy_projs.clear()
	_mines.clear()
	_decoys.clear()
	_skill_cds.clear()
	_auto_cd = [0.0, 0.0]

func spawn_decoy(pos: Vector2) -> void:
	var sp := Sprite2D.new()
	sp.texture = PixelArt.get_tex("decoy_log")
	sp.position = pos
	sp.z_index = 4
	add_child(sp)
	_decoys.append({"node": sp, "pos": pos, "life": 4.2})
	if vfx:
		vfx.spawn_sparks(pos, Color("#4ade80"), 8, 65.0)
		vfx.spawn_popup(pos, "หุ่นล่อนินจา!", Color("#86efac"), 11)

func get_nearest_decoy(pos: Vector2, max_dist: float = 190.0) -> Vector2:
	var best: Vector2 = Vector2.INF
	var best_d: float = max_dist
	for d: Dictionary in _decoys:
		var p: Vector2 = d["pos"] as Vector2
		var dist: float = pos.distance_to(p)
		if dist < best_d:
			best_d = dist
			best = p
	return best

func spawn_enemy_projectile(pos: Vector2, dir: Vector2, dmg: float, col: Color, elem: String) -> void:
	var sp := Sprite2D.new()
	sp.texture = PixelArt.get_tex("glow_dot")
	sp.position = pos
	sp.scale = Vector2(0.75, 0.75)
	sp.modulate = col
	sp.z_index = 14
	add_child(sp)
	_enemy_projs.append({
		"node": sp, "pos": pos, "vel": dir.normalized() * 145.0,
		"dmg": dmg, "elem": elem, "life": 3.0,
	})

func spawn_player_projectile(pos: Vector2, dir: Vector2, speed: float, dmg: float, elem: String, p_idx: int, pierce: int = 1, boomerang: bool = false, radius: float = 10.0) -> void:
	var col: Color = CombatSystem.element_color(elem)
	var sp := Sprite2D.new()
	sp.texture = PixelArt.get_tex("glow_dot")
	sp.position = pos
	sp.scale = Vector2(0.85, 0.85)
	sp.modulate = col
	sp.z_index = 15
	add_child(sp)
	_projs.append({
		"node": sp, "pos": pos, "vel": dir.normalized() * speed,
		"dmg": dmg, "elem": elem, "p_idx": p_idx,
		"pierce": pierce, "hit_ids": {}, "life": 1.85,
		"boomerang": boomerang, "age": 0.0, "radius": radius,
	})

func trigger_charge_attack(hero: ShiningHero, tier: int, aim_dir: Vector2, enemies: Array, props: Array, hit_cb: Callable) -> void:
	var p_idx: int = hero.player_idx
	var base_pwr: float = GameState.get_player_stat(p_idx, "power") * GameState.get_player_stat(p_idx, "charge_dmg_mult")
	var mult: float = 1.6 if tier == 1 else (2.45 if tier == 2 else 3.6)
	var dmg: float = base_pwr * mult
	var elem: String = GameState.get_effective_element(p_idx)
	var col: Color = CombatSystem.element_color(elem)
	var pierce_armor: bool = tier >= 2
	var dir: Vector2 = aim_dir.normalized() if aim_dir.length() > 0.1 else Vector2.RIGHT

	AudioSynth.play("charge_lv%d" % clampi(tier, 1, 3))
	KampaiJuice.feedback(hero.global_position, "large" if tier >= 3 else "medium", hero, col)
	if vfx:
		vfx.spawn_popup(hero.global_position + Vector2(0, -14), "ชาร์จ Lv.%d!" % tier, col, 13)
		vfx.spawn_shockwave(hero.global_position, 42.0 + float(tier) * 26.0, col, 0.34)

	match hero.class_id:
		"warrior":
			var rad: float = 68.0 + float(tier) * 24.0
			if vfx:
				vfx.spawn_slash_arc(hero.global_position, dir.angle(), rad, TAU * 0.92, col)
			_clear_enemy_projs_in_radius(hero.global_position, rad)
			_damage_in_radius(hero.global_position, rad, dmg, elem, p_idx, pierce_armor, enemies, props, hit_cb)
		"archer":
			var arrows: int = 3 + tier * 2
			for i: int in range(arrows):
				var off: float = lerpf(-0.55, 0.55, float(i) / float(max(1, arrows - 1)))
				spawn_player_projectile(hero.global_position, dir.rotated(off), 320.0, dmg * 0.72, "thunder", p_idx, 2 + tier)
		"sorceress":
			var elems: Array[String] = ["fire", "ice", "thunder"]
			for k: int in range(tier + 2):
				var e_i: String = elems[k % 3]
				var a: float = dir.angle() + (TAU * float(k) / float(tier + 2))
				spawn_player_projectile(hero.global_position, Vector2(cos(a), sin(a)), 240.0, dmg * 0.85, e_i, p_idx, 3)
			_damage_in_radius(hero.global_position, 72.0 + float(tier) * 20.0, dmg * 0.65, "fire", p_idx, pierce_armor, enemies, props, hit_cb)
		"priestess":
			var rad_h: float = 84.0 + float(tier) * 22.0
			if vfx:
				vfx.spawn_sky_pillar(hero.global_position, Color("#fef08a"), 36.0 + float(tier) * 10.0)
			_damage_in_radius(hero.global_position, rad_h, dmg, "light", p_idx, pierce_armor, enemies, props, hit_cb)
			for p: Dictionary in GameState.players:
				p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 10.0 * float(tier))
				p["barrier"] = minf(45.0, float(p["barrier"]) + 8.0 * float(tier))
				p["poison_sec"] = 0.0
		"dragonute":
			# Iconic Dragonute Flame Breath cone!
			var breath_len: float = 95.0 + float(tier) * 32.0
			if vfx:
				vfx.spawn_slash_arc(hero.global_position + dir * 24.0, dir.angle(), breath_len * 0.65, 1.15, Color("#f97316"))
			for i: int in range(3 + tier):
				var off2: float = lerpf(-0.36, 0.36, float(i) / float(max(1, 2 + tier)))
				spawn_player_projectile(hero.global_position, dir.rotated(off2), 230.0, dmg * 0.78, "fire", p_idx, 4)
			_damage_in_cone(hero.global_position, dir, breath_len, 0.65, dmg, "fire", p_idx, pierce_armor, enemies, props, hit_cb)
		"ninja":
			var stars: int = 6 + tier * 2
			for i: int in range(stars):
				var a2: float = dir.angle() + TAU * float(i) / float(stars)
				spawn_player_projectile(hero.global_position, Vector2(cos(a2), sin(a2)), 290.0, dmg * 0.68, "poison", p_idx, 2, true)
		"brawler":
			var rad_b: float = 64.0 + float(tier) * 20.0
			if vfx:
				vfx.spawn_slash_arc(hero.global_position, dir.angle(), rad_b, 2.2, Color("#facc15"))
				vfx.spawn_sparks(hero.global_position + dir * 24.0, Color("#facc15"), 14, 130.0)
			_damage_in_radius(hero.global_position + dir * 18.0, rad_b, dmg * 1.15, "thunder", p_idx, pierce_armor, enemies, props, hit_cb)
		"dark_wizard":
			var rad_d: float = 88.0 + float(tier) * 24.0
			var center_d: Vector2 = hero.global_position + dir * 48.0
			if vfx:
				vfx.spawn_shockwave(center_d, rad_d, Color("#c084fc"), 0.42)
			for e: Variant in enemies:
				if is_instance_valid(e) and (e as Node2D).global_position.distance_to(center_d) <= rad_d:
					var en: ShiningEnemy = e as ShiningEnemy
					if not en.is_boss:
						en.global_position = en.global_position.lerp(center_d, 0.45)
			_damage_in_radius(center_d, rad_d, dmg, "dark", p_idx, pierce_armor, enemies, props, hit_cb)
			var ps: Dictionary = GameState.players[p_idx]
			ps["hp"] = minf(float(ps["max_hp"]), float(ps["hp"]) + 6.0 * float(tier))

func trigger_soul_burst(hero: ShiningHero, sdef: Dictionary, enemies: Array, props: Array, hit_cb: Callable) -> void:
	var elem: String = str(sdef.get("element", "fire"))
	var col: Color = Color(str(sdef.get("color", "#f97316")))
	var rad: float = float(sdef.get("radius", 200.0))
	var dmg: float = float(sdef.get("burst_dmg", 160.0)) + GameState.get_player_stat(hero.player_idx, "power") * 2.2
	AudioSynth.play("soul_burst")
	KampaiJuice.feedback(hero.global_position, "large", hero, col)
	if vfx:
		vfx.spawn_shockwave(hero.global_position, rad, col, 0.55)
		vfx.spawn_sky_pillar(hero.global_position, col, 52.0)
		vfx.spawn_popup(hero.global_position + Vector2(0, -24), "SOUL BURST: %s!" % str(sdef.get("name", "")), col, 14)

	if elem == "light":
		for p: Dictionary in GameState.players:
			p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 28.0)
			p["barrier"] = 45.0
			p["poison_sec"] = 0.0
	if elem == "thunder":
		var struck: int = 0
		for e: Variant in enemies:
			if is_instance_valid(e) and struck < 10:
				var en: ShiningEnemy = e as ShiningEnemy
				if vfx:
					vfx.spawn_lightning(hero.global_position, en.global_position, col)
				hit_cb.call(en, dmg, elem, hero.player_idx, true, true)
				struck += 1
	else:
		_damage_in_radius(hero.global_position, rad, dmg, elem, hero.player_idx, true, enemies, props, hit_cb, true)

	_clear_enemy_projs_in_radius(hero.global_position, rad)

func step(delta: float, heroes: Array[ShiningHero], enemies: Array, props: Array, bounds: Rect2, hit_cb: Callable, hero_hit_cb: Callable) -> void:
	_orbit_angle += delta * 3.4

	# Decoy lifetimes
	for i: int in range(_decoys.size() - 1, -1, -1):
		var d: Dictionary = _decoys[i]
		d["life"] = float(d["life"]) - delta
		if float(d["life"]) <= 0.0:
			if is_instance_valid(d["node"]):
				(d["node"] as Node).queue_free()
			_decoys.remove_at(i)

	# Auto-Attack & Secondary Skills per active hero
	for h: ShiningHero in heroes:
		if not is_instance_valid(h) or not h.visible:
			continue
		var idx: int = h.player_idx
		_auto_cd[idx] -= delta
		if _auto_cd[idx] <= 0.0:
			var target: Node2D = _find_nearest_target(h.global_position, enemies, props, 240.0)
			if target != null:
				_fire_auto_attack(h, target, enemies, props, hit_cb)
				_auto_cd[idx] = 0.42 if h.class_id == "brawler" else (0.50 if h.class_id in ["archer", "ninja"] else 0.62)
		_step_secondary_skills(delta, h, enemies, props, hit_cb)

	# Step player projectiles
	for i: int in range(_projs.size() - 1, -1, -1):
		var p: Dictionary = _projs[i]
		var nd: Node2D = p.get("node") as Node2D
		if not is_instance_valid(nd):
			_projs.remove_at(i); continue
		p["age"] = float(p["age"]) + delta
		p["life"] = float(p["life"]) - delta
		if bool(p["boomerang"]) and float(p["age"]) > 0.45:
			p["vel"] = (p["vel"] as Vector2) * -1.0 if float(p["age"]) < 0.48 else (p["vel"] as Vector2)
		p["pos"] = (p["pos"] as Vector2) + (p["vel"] as Vector2) * delta
		nd.position = p["pos"] as Vector2

		var hit_done: bool = false
		var p_pos: Vector2 = p["pos"] as Vector2
		for pr: Variant in props:
			if is_instance_valid(pr) and (pr as Node2D).global_position.distance_to(p_pos) < 16.0:
				(pr as DungeonProp).hit_prop(float(p["dmg"]))
				p["pierce"] = int(p["pierce"]) - 1
				if int(p["pierce"]) <= 0:
					hit_done = true; break
		if not hit_done:
			for e: Variant in enemies:
				if not is_instance_valid(e): continue
				var en: ShiningEnemy = e as ShiningEnemy
				var eid: int = en.get_instance_id()
				if (p["hit_ids"] as Dictionary).has(eid): continue
				var hit_r: float = float(p["radius"]) + (18.0 if en.is_boss else 11.0)
				if en.global_position.distance_to(p_pos) <= hit_r:
					(p["hit_ids"] as Dictionary)[eid] = true
					hit_cb.call(en, float(p["dmg"]), str(p["elem"]), int(p["p_idx"]), false, false)
					p["pierce"] = int(p["pierce"]) - 1
					if int(p["pierce"]) <= 0:
						hit_done = true; break

		if hit_done or float(p["life"]) <= 0.0 or not bounds.grow(24.0).has_point(p_pos):
			nd.queue_free()
			_projs.remove_at(i)

	# Step enemy projectiles
	for i: int in range(_enemy_projs.size() - 1, -1, -1):
		var ep: Dictionary = _enemy_projs[i]
		var nd2: Node2D = ep.get("node") as Node2D
		if not is_instance_valid(nd2):
			_enemy_projs.remove_at(i); continue
		ep["life"] = float(ep["life"]) - delta
		ep["pos"] = (ep["pos"] as Vector2) + (ep["vel"] as Vector2) * delta
		nd2.position = ep["pos"] as Vector2
		var ep_pos: Vector2 = ep["pos"] as Vector2
		var hit_h: bool = false
		for h: ShiningHero in heroes:
			if is_instance_valid(h) and h.visible and h.global_position.distance_to(ep_pos) <= 13.0:
				hero_hit_cb.call(h, float(ep["dmg"]), str(ep["elem"]))
				hit_h = true; break
		if hit_h or float(ep["life"]) <= 0.0 or not bounds.has_point(ep_pos):
			nd2.queue_free()
			_enemy_projs.remove_at(i)

	# Step Rune Mines
	for i: int in range(_mines.size() - 1, -1, -1):
		var m: Dictionary = _mines[i]
		m["life"] = float(m["life"]) - delta
		var triggered: bool = false
		for e: Variant in enemies:
			if is_instance_valid(e) and (e as Node2D).global_position.distance_to(m["pos"] as Vector2) <= 26.0:
				triggered = true; break
		if triggered or float(m["life"]) <= 0.0:
			if triggered:
				if vfx:
					vfx.spawn_shockwave(m["pos"] as Vector2, 58.0, Color("#f97316"), 0.28)
				_damage_in_radius(m["pos"] as Vector2, 58.0, float(m["dmg"]), "fire", int(m["p_idx"]), false, enemies, props, hit_cb)
			if is_instance_valid(m["node"]):
				(m["node"] as Node).queue_free()
			_mines.remove_at(i)

func _fire_auto_attack(h: ShiningHero, target: Node2D, enemies: Array, props: Array, hit_cb: Callable) -> void:
	var p_idx: int = h.player_idx
	var pwr: float = GameState.get_player_stat(p_idx, "power")
	var dir: Vector2 = (target.global_position - h.global_position).normalized()
	var elem: String = GameState.get_effective_element(p_idx)
	var col: Color = CombatSystem.element_color(elem)

	match h.class_id:
		"warrior", "dragonute", "brawler":
			AudioSynth.play_varied("slash", -4.0)
			var rad: float = 52.0 if h.class_id == "brawler" else 62.0
			if vfx:
				vfx.spawn_slash_arc(h.global_position, dir.angle(), rad * 0.82, 1.55, col)
			_damage_in_cone(h.global_position, dir, rad, 0.9, pwr * 1.15, elem, p_idx, false, enemies, props, hit_cb)
		"sorceress":
			var cycle: Array[String] = ["fire", "ice", "thunder"]
			var e_now: String = cycle[_tri_idx % 3]
			_tri_idx += 1
			AudioSynth.play_varied("shoot", -4.0)
			spawn_player_projectile(h.global_position, dir, 250.0, pwr * 1.05, e_now, p_idx, 2)
		"ninja":
			AudioSynth.play_varied("shoot", -5.0)
			for off: float in [-0.18, 0.0, 0.18]:
				spawn_player_projectile(h.global_position, dir.rotated(off), 275.0, pwr * 0.62, "poison", p_idx, 1)
		_:
			AudioSynth.play_varied("shoot", -4.0)
			var pierce_n: int = 2 if h.class_id == "archer" else 1
			spawn_player_projectile(h.global_position, dir, 270.0, pwr, elem, p_idx, pierce_n)

func _step_secondary_skills(delta: float, h: ShiningHero, enemies: Array, props: Array, hit_cb: Callable) -> void:
	var p_idx: int = h.player_idx
	if p_idx >= GameState.players.size():
		return
	var sk_map: Dictionary = GameState.players[p_idx].get("skills", {})
	var pwr: float = GameState.get_player_stat(p_idx, "power")
	for sid: String in sk_map.keys():
		var lv: int = int(sk_map[sid])
		if lv <= 0:
			continue
		var key: String = "%d_%s" % [p_idx, sid]
		var cd: float = float(_skill_cds.get(key, 0.4)) - delta
		if cd > 0.0:
			_skill_cds[key] = cd
			continue
		match sid:
			"flame_ring":
				_skill_cds[key] = 0.85
				var rad: float = 48.0 + float(lv) * 6.0
				if vfx: vfx.spawn_shockwave(h.global_position, rad, Color("#f97316"), 0.25)
				_damage_in_radius(h.global_position, rad, pwr * (0.65 + 0.18 * lv), "fire", p_idx, false, enemies, props, hit_cb)
			"frost_lance":
				_skill_cds[key] = maxf(0.85, 1.8 - 0.18 * lv)
				var t: Node2D = _find_nearest_target(h.global_position, enemies, props, 260.0)
				if t:
					spawn_player_projectile(h.global_position, (t.global_position - h.global_position).normalized(), 280.0, pwr * (0.85 + 0.2 * lv), "ice", p_idx, 2 + lv)
			"chain_bolt":
				_skill_cds[key] = maxf(1.2, 2.5 - 0.22 * lv)
				var struck: int = 0
				var prev: Vector2 = h.global_position
				for e: Variant in enemies:
					if is_instance_valid(e) and struck < (2 + lv):
						var en: ShiningEnemy = e as ShiningEnemy
						if en.global_position.distance_to(prev) < 180.0:
							if vfx: vfx.spawn_lightning(prev, en.global_position, Color("#facc15"))
							hit_cb.call(en, pwr * (0.9 + 0.22 * lv), "thunder", p_idx, false, false)
							prev = en.global_position
							struck += 1
			"venom_nova":
				_skill_cds[key] = maxf(1.8, 3.2 - 0.25 * lv)
				var r_v: float = 72.0 + float(lv) * 14.0
				if vfx: vfx.spawn_shockwave(h.global_position, r_v, Color("#84cc16"), 0.34)
				_damage_in_radius(h.global_position, r_v, pwr * (0.85 + 0.2 * lv), "poison", p_idx, false, enemies, props, hit_cb)
			"holy_ray":
				_skill_cds[key] = maxf(1.2, 2.4 - 0.2 * lv)
				var t2: Node2D = _find_nearest_target(h.global_position, enemies, props, 270.0)
				if t2:
					if vfx: vfx.spawn_lightning(h.global_position, t2.global_position, Color("#fef08a"))
					if t2 is ShiningEnemy:
						hit_cb.call(t2, pwr * (1.1 + 0.25 * lv), "light", p_idx, true, false)
			"shadow_blade":
				_skill_cds[key] = maxf(1.0, 2.0 - 0.16 * lv)
				spawn_player_projectile(h.global_position, h.aim_dir, 260.0, pwr * (0.9 + 0.2 * lv), "dark", p_idx, 3 + lv, true)
			"prism_drone":
				_skill_cds[key] = maxf(0.8, 1.55 - 0.14 * lv)
				var drone_pos: Vector2 = h.global_position + Vector2(cos(_orbit_angle), sin(_orbit_angle)) * 28.0
				var t3: Node2D = _find_nearest_target(drone_pos, enemies, props, 210.0)
				if t3 and t3 is ShiningEnemy:
					if vfx: vfx.spawn_lightning(drone_pos, t3.global_position, Color("#38bdf8"))
					hit_cb.call(t3, pwr * (0.7 + 0.18 * lv), "light", p_idx, false, false)
			"rune_mine":
				_skill_cds[key] = maxf(1.8, 3.0 - 0.22 * lv)
				if _mines.size() < 5:
					var sp := Sprite2D.new()
					sp.texture = PixelArt.get_tex("loot_ore")
					sp.modulate = Color("#f97316")
					sp.position = h.global_position
					sp.z_index = 2
					add_child(sp)
					_mines.append({"node": sp, "pos": h.global_position, "dmg": pwr * (1.2 + 0.25 * lv), "p_idx": p_idx, "life": 8.0})

func _find_nearest_target(pos: Vector2, enemies: Array, props: Array, max_d: float) -> Node2D:
	var best: Node2D = null
	var bd: float = max_d
	for e: Variant in enemies:
		if is_instance_valid(e):
			var d: float = pos.distance_to((e as Node2D).global_position)
			if d < bd:
				bd = d; best = e as Node2D
	if best == null:
		for pr: Variant in props:
			if is_instance_valid(pr):
				var d2: float = pos.distance_to((pr as Node2D).global_position)
				if d2 < bd * 0.65:
					bd = d2; best = pr as Node2D
	return best

func _damage_in_radius(center: Vector2, radius: float, dmg: float, elem: String, p_idx: int, pierce_armor: bool, enemies: Array, props: Array, hit_cb: Callable, is_burst: bool = false) -> void:
	for e: Variant in enemies:
		if is_instance_valid(e) and (e as Node2D).global_position.distance_to(center) <= radius:
			hit_cb.call(e as ShiningEnemy, dmg, elem, p_idx, pierce_armor, is_burst)
	for pr: Variant in props:
		if is_instance_valid(pr) and (pr as Node2D).global_position.distance_to(center) <= radius:
			(pr as DungeonProp).hit_prop(dmg)

func _damage_in_cone(origin: Vector2, dir: Vector2, length: float, half_rad: float, dmg: float, elem: String, p_idx: int, pierce_armor: bool, enemies: Array, props: Array, hit_cb: Callable) -> void:
	var dn: Vector2 = dir.normalized()
	for e: Variant in enemies:
		if not is_instance_valid(e): continue
		var v: Vector2 = (e as Node2D).global_position - origin
		if v.length() <= length and (v.length() < 16.0 or absf(dn.angle_to(v.normalized())) <= half_rad):
			hit_cb.call(e as ShiningEnemy, dmg, elem, p_idx, pierce_armor, false)
	for pr: Variant in props:
		if not is_instance_valid(pr): continue
		var v2: Vector2 = (pr as Node2D).global_position - origin
		if v2.length() <= length and (v2.length() < 16.0 or absf(dn.angle_to(v2.normalized())) <= half_rad):
			(pr as DungeonProp).hit_prop(dmg)

func _clear_enemy_projs_in_radius(center: Vector2, rad: float) -> void:
	for i: int in range(_enemy_projs.size() - 1, -1, -1):
		var ep: Dictionary = _enemy_projs[i]
		if (ep["pos"] as Vector2).distance_to(center) <= rad:
			if is_instance_valid(ep["node"]):
				(ep["node"] as Node).queue_free()
			_enemy_projs.remove_at(i)
