extends Node2D
## Main Game Coordinator for Shining Math Soul v1.0.
## Orchestrates Multi-Room Dungeons (3 Rooms + WarpGate), Royal Colosseum 10 Ranks (incl. Deatharte),
## Hybrid Charge 3-Tier + Soul Burst, 6 Elements, Destructible Props & Mimics,
## Timed Math Orbs + Zero-Pause ? Appraisal + Ground 1-of-3 Skill Drops, Radar & WCAG Flash.

const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

@onready var room_layer: DungeonBuilder = $RoomLayer
@onready var y_sort: Node2D = $YSortRoot
@onready var vfx: ArenaVfx = $VfxLayer
@onready var weapons: WeaponSystem = $WeaponLayer
@onready var cam: Camera2D = $Camera2D
@onready var radar_layer: Control = $HUDLayer/RadarLayer
@onready var flash_rect: ColorRect = $HUDLayer/FlashRect

var _flash_border: Panel
var _heroes: Array[ShiningHero] = []
var _enemies: Array[ShiningEnemy] = []
var _props: Array[DungeonProp] = []
var _loots: Array[LootDrop] = []
var _orbs: Array[MathOrb] = []
var _pickups: Array[SkillPickup] = []
var _warp_gate: WarpGate

var _spawn_timer: float = 0.0
var _hud_acc: float = 0.0
var _score_report_acc: float = 0.0
var _tick_warn_acc: float = 0.0
var _pickup_group_seq: int = 0
var _active_drop_group: int = 0
var _drop_queue: Array[Dictionary] = []
var _active_boss: ShiningEnemy = null
var _boss_spawned_in_room: bool = false
var _hazard_timer: float = 5.5

func _ready() -> void:
	weapons.vfx = vfx
	_setup_flash_border()

	_warp_gate = WarpGate.new()
	_warp_gate.position = Vector2(DungeonBuilder.ROOM_W * 0.5, 76.0)
	_warp_gate.gate_entered.connect(_on_warp_gate_entered)
	y_sort.add_child(_warp_gate)

	KampaiBridge.external_start_requested.connect(_on_external_start)
	KampaiBridge.external_pause_changed.connect(_on_pause_changed)
	KampaiBridge.external_dash_requested.connect(_on_external_dash)
	KampaiBridge.external_soul_requested.connect(_on_external_soul)
	KampaiBridge.external_draft_reroll_requested.connect(_on_reroll_ground)
	GameState.skill_drop_requested.connect(_on_skill_drop_requested)
	GameState.round_ended.connect(_on_round_ended)
	KampaiJuice.flash_requested.connect(_on_flash_requested)

	# Build idle preview room so canvas is immediately rich on boot
	room_layer.build_room("goblin_fort", false, 1)
	cam.position = Vector2(DungeonBuilder.ROOM_W * 0.5, DungeonBuilder.ROOM_H * 0.5)

func _setup_flash_border() -> void:
	_flash_border = Panel.new()
	_flash_border.set_anchors_preset(Control.PRESET_FULL_RECT)
	_flash_border.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0, 0, 0, 0)
	sb.border_color = Color(1.0, 1.0, 1.0, 0.40)
	sb.set_border_width_all(6)
	_flash_border.add_theme_stylebox_override("panel", sb)
	_flash_border.visible = false
	$HUDLayer.add_child(_flash_border)

func _on_flash_requested(color: Color, duration: float, degraded: bool) -> void:
	if degraded:
		var sb: StyleBoxFlat = _flash_border.get_theme_stylebox("panel") as StyleBoxFlat
		if sb:
			sb.border_color = Color(color.r, color.g, color.b, 0.40)
		_flash_border.visible = true
		_flash_border.modulate.a = 1.0
		var tw: Tween = create_tween()
		tw.tween_property(_flash_border, "modulate:a", 0.0, duration)
		tw.tween_callback(func() -> void: _flash_border.visible = false)
	else:
		flash_rect.color = Color(color.r, color.g, color.b, 0.36)
		flash_rect.visible = true
		var tw2: Tween = create_tween()
		tw2.tween_property(flash_rect, "color:a", 0.0, duration)
		tw2.tween_callback(func() -> void: flash_rect.visible = false)

func _on_pause_changed(is_paused: bool) -> void:
	get_tree().paused = is_paused

func _on_external_start(cfg: Dictionary) -> void:
	get_tree().paused = false
	KampaiJuice.reset()
	_clear_room_entities()
	GameState.start_run(cfg)
	_spawn_heroes()
	_setup_current_room()
	AudioSynth.play_bgm("colosseum" if GameState.is_colosseum() else "dungeon")
	_spawn_next_math_question()
	_push_hud_now()

func _clear_room_entities() -> void:
	weapons.clear_all()
	for h: ShiningHero in _heroes:
		if is_instance_valid(h): h.queue_free()
	_heroes.clear()
	_clear_non_hero_entities()

func _clear_non_hero_entities() -> void:
	for e: ShiningEnemy in _enemies:
		if is_instance_valid(e): e.queue_free()
	for p: DungeonProp in _props:
		if is_instance_valid(p): p.queue_free()
	for l: LootDrop in _loots:
		if is_instance_valid(l): l.queue_free()
	for o: MathOrb in _orbs:
		if is_instance_valid(o): o.queue_free()
	for sk: SkillPickup in _pickups:
		if is_instance_valid(sk): sk.queue_free()
	_enemies.clear()
	_props.clear()
	_loots.clear()
	_orbs.clear()
	_pickups.clear()
	_drop_queue.clear()
	_active_boss = null
	_boss_spawned_in_room = false
	GameState.active_skill_drops = 0
	if _warp_gate:
		_warp_gate.close_gate()

func _spawn_heroes() -> void:
	var center := Vector2(DungeonBuilder.ROOM_W * 0.5, DungeonBuilder.ROOM_H * 0.58)
	for i: int in range(GameState.players.size()):
		var pstate: Dictionary = GameState.players[i]
		var h := ShiningHero.new()
		h.player_idx = i
		h.class_id = str(pstate["class_id"])
		h.palette_id = str(pstate["palette_id"])
		h.position = center + Vector2(-28.0 if i == 0 and GameState.is_two_player() else (28.0 if i == 1 else 0.0), 0.0)
		h.charge_released.connect(_on_hero_charge_released)
		h.dashed.connect(_on_hero_dashed)
		h.soul_triggered.connect(_on_external_soul)
		y_sort.add_child(h)
		_heroes.append(h)

func _setup_current_room() -> void:
	_clear_non_hero_entities()
	room_layer.build_room(GameState.dungeon_id, GameState.is_colosseum(), GameState.room_index)
	var center := Vector2(DungeonBuilder.ROOM_W * 0.5, DungeonBuilder.ROOM_H * 0.62)
	for i: int in range(_heroes.size()):
		if is_instance_valid(_heroes[i]):
			_heroes[i].position = center + Vector2(-24.0 if i == 0 and GameState.is_two_player() else (24.0 if i == 1 else 0.0), 0.0)

	# Spawn destructible barrels, crates & chests (with 12% Mimic chance!)
	var prop_count: int = 4 if GameState.is_colosseum() else 6
	var spots: Array[Vector2] = [
		Vector2(96, 110), Vector2(DungeonBuilder.ROOM_W - 96, 110),
		Vector2(96, DungeonBuilder.ROOM_H - 96), Vector2(DungeonBuilder.ROOM_W - 96, DungeonBuilder.ROOM_H - 96),
		Vector2(210, 128), Vector2(DungeonBuilder.ROOM_W - 210, 128),
		Vector2(210, DungeonBuilder.ROOM_H - 115), Vector2(DungeonBuilder.ROOM_W - 210, DungeonBuilder.ROOM_H - 115),
	]
	for i: int in range(min(prop_count, spots.size())):
		var pr := DungeonProp.new()
		var kind: String = "chest" if (i == 0 or i == 5) else ("crate" if i % 2 == 0 else "barrel")
		var is_mim: bool = (kind == "chest") and GameState.rng.randf() < 0.18
		pr.configure(kind, is_mim)
		pr.position = spots[i]
		pr.broken.connect(_on_prop_broken)
		y_sort.add_child(pr)
		_props.append(pr)

	# If boss room right away, spawn boss!
	if GameState.is_current_room_boss():
		_spawn_room_boss()
	else:
		# Spawn initial wave immediately so arena feels alive!
		for _k: int in range(4):
			_spawn_monster(false)

func _spawn_room_boss() -> void:
	if _boss_spawned_in_room:
		return
	_boss_spawned_in_room = true
	var bid: String = "boss_gobovich"
	var hp_mult: float = 1.45 if GameState.advance_mode else 1.0
	if GameState.is_colosseum():
		var rdef: Dictionary = ContentRegistry.get_colosseum_rank(GameState.colosseum_rank)
		bid = str(rdef.get("boss_id", "boss_deatharte"))
		hp_mult *= float(rdef.get("hp_mult", 1.0))
	else:
		var ddef: Dictionary = ContentRegistry.get_dungeon_def(GameState.dungeon_id)
		bid = str(ddef.get("boss_id", "boss_gobovich"))

	var bdef: Dictionary = ContentRegistry.get_boss_def(bid)
	var boss := ShiningEnemy.new()
	boss.setup_boss(bdef, hp_mult)
	boss.position = Vector2(DungeonBuilder.ROOM_W * 0.5, 130.0)
	boss.died.connect(_on_enemy_died)
	boss.fired_projectile.connect(_on_enemy_projectile)
	boss.boss_phase2_triggered.connect(_on_boss_phase2)
	y_sort.add_child(boss)
	_enemies.append(boss)
	_active_boss = boss
	AudioSynth.play("boss_roar")
	AudioSynth.play_bgm("boss")
	KampaiJuice.add_trauma(0.45)
	KampaiBridge.push_toast("บอสปรากฏตัว! %s" % boss.display_name, "warn")

func _spawn_monster(force_elite: bool = false) -> void:
	if _enemies.size() >= 18:
		return
	var pool: Array[String] = ContentRegistry.get_monsters_for_dungeon("colosseum" if GameState.is_colosseum() else GameState.dungeon_id)
	var mid: String = pool[GameState.rng.randi_range(0, pool.size() - 1)]
	var mdef: Dictionary = ContentRegistry.get_monster_def(mid)
	var ddef: Dictionary = ContentRegistry.get_dungeon_def(GameState.dungeon_id)
	var diff: int = int(ddef.get("difficulty", 1))
	var hp_mult: float = (1.0 + float(diff - 1) * 0.22 + float(GameState.room_index - 1) * 0.16) * (1.45 if GameState.advance_mode else 1.0)
	var spd_mult: float = (1.0 + float(diff - 1) * 0.05) * (1.15 if GameState.advance_mode else 1.0)
	var elite: bool = force_elite or (GameState.room_index >= 2 and GameState.rng.randf() < 0.16)

	var en := ShiningEnemy.new()
	en.setup_monster(mdef, hp_mult, spd_mult, elite)
	en.position = _pick_edge_spawn_pos()
	en.died.connect(_on_enemy_died)
	en.fired_projectile.connect(_on_enemy_projectile)
	en.summon_requested.connect(_on_enemy_summon)
	y_sort.add_child(en)
	_enemies.append(en)

func _pick_edge_spawn_pos() -> Vector2:
	var b: Rect2 = room_layer.room_rect
	var side: int = GameState.rng.randi_range(0, 3)
	match side:
		0: return Vector2(GameState.rng.randf_range(b.position.x + 24, b.end.x - 24), b.position.y + 24)
		1: return Vector2(GameState.rng.randf_range(b.position.x + 24, b.end.x - 24), b.end.y - 24)
		2: return Vector2(b.position.x + 24, GameState.rng.randf_range(b.position.y + 24, b.end.y - 24))
		_: return Vector2(b.end.x - 24, GameState.rng.randf_range(b.position.y + 24, b.end.y - 24))

func _process(delta: float) -> void:
	if not GameState.run_active:
		return

	GameState.elapsed_sec += delta
	if GameState.elapsed_sec >= GameState.duration_sec:
		var survived_win: bool = GameState.mode_name in ["online", "rival"]
		GameState.finish_round(survived_win, "timeout")
		return

	# Keyboard R to reroll active ground skill pedestals
	if Input.is_key_pressed(KEY_R) and not _pickups.is_empty():
		_on_reroll_ground()

	# Math countdown timer (timeout = wrong answer!)
	if not GameState.current_question.is_empty():
		GameState.math_time_left -= delta
		var ratio: float = clampf(GameState.math_time_left / maxf(1.0, GameState.math_time_max), 0.0, 1.0)
		for o: MathOrb in _orbs:
			if is_instance_valid(o):
				o.set_timer_ratio(ratio)
		if GameState.math_time_left <= 3.5 and GameState.math_time_left > 0.0:
			_tick_warn_acc += delta
			if _tick_warn_acc >= 0.65:
				_tick_warn_acc = 0.0
				AudioSynth.play("clock_tick", -3.0)
		if GameState.math_time_left <= 0.0:
			_resolve_math_wrong(0, true)

	# Monster spawner
	if not GameState.warp_gate_open and not GameState.is_current_room_boss():
		_spawn_timer -= delta
		if _spawn_timer <= 0.0:
			_spawn_timer = maxf(0.85, 1.65 - float(GameState.room_index) * 0.22)
			_spawn_monster(false)

	# Step weapons & projectiles
	weapons.step(delta, _heroes, _enemies, _props, room_layer.room_rect, _apply_damage_to_enemy, _on_hero_hit)

	# Step enemies & hero contact
	var primary_pos: Vector2 = _get_primary_hero_pos()
	for i: int in range(_enemies.size() - 1, -1, -1):
		var en: ShiningEnemy = _enemies[i]
		if not is_instance_valid(en):
			_enemies.remove_at(i); continue
		var decoy_p: Vector2 = weapons.get_nearest_decoy(en.global_position)
		var tgt: Vector2 = decoy_p if decoy_p != Vector2.INF else _closest_hero_pos(en.global_position)
		en.step_ai(delta, tgt, room_layer.room_rect)
		# Aura buffer shield pulse
		if en.behavior == "aura_buffer" and fmod(GameState.elapsed_sec, 2.5) < delta * 1.5:
			for ally: ShiningEnemy in _enemies:
				if is_instance_valid(ally) and ally != en and ally.global_position.distance_to(en.global_position) < 120.0:
					ally.apply_beacon_shield(3.0)
		# Contact check against heroes
		for h: ShiningHero in _heroes:
			if is_instance_valid(h) and h.visible and en.global_position.distance_to(h.global_position) <= (24.0 if en.is_boss else 16.0):
				_on_hero_hit(h, en.touch_dmg, en.element)

	# Step XP magnet & SkillPickup proximity + anti-lost relocation
	for i: int in range(_loots.size() - 1, -1, -1):
		var lt: LootDrop = _loots[i]
		if not is_instance_valid(lt):
			_loots.remove_at(i); continue
		lt.pull_toward(primary_pos, delta)

	for i: int in range(_pickups.size() - 1, -1, -1):
		var sk: SkillPickup = _pickups[i]
		if not is_instance_valid(sk):
			_pickups.remove_at(i); continue
		sk.update_proximity(primary_pos)
		if sk.global_position.distance_to(primary_pos) > 380.0:
			sk.global_position = _clamp_room(primary_pos + Vector2(96.0 * (i - 1), 64.0))

	# Camera tracking + KampaiJuice shake
	var cam_target: Vector2 = _get_camera_focus()
	var shake_off: Vector2 = KampaiJuice.sample_camera_offset(delta)
	cam.position = cam.position.lerp(cam_target, minf(1.0, delta * 8.0)) + shake_off

	# Update Radar edge pointers
	_update_radar()

	# Throttled HUD & Online score report
	_hud_acc += delta
	if _hud_acc >= 0.10:
		_hud_acc = 0.0
		_push_hud_now()
	_score_report_acc += delta
	if _score_report_acc >= 0.85:
		_score_report_acc = 0.0
		KampaiBridge.push_score_report(GameState.score, GameState.solved_count)

func _apply_damage_to_enemy(en: ShiningEnemy, raw_dmg: float, elem: String, p_idx: int, pierce_armor: bool, is_burst: bool) -> void:
	if not is_instance_valid(en):
		return
	var gb: Dictionary = GameState.compute_gear_bonuses()
	var res: Dictionary = CombatSystem.resolve_damage({
		"raw_dmg": raw_dmg,
		"element": elem,
		"weak_to": en.weak_to,
		"resist": en.resist,
		"family": en.family,
		"is_boss": en.is_boss,
		"boss_max_hp": en.max_hp,
		"boss_armor": en.armor_reduction,
		"boss_shield_active": en.boss_shield_charges > 0,
		"boss_vulnerable": en.boss_vulnerable_sec > 0.0,
		"beacon_shield": en.beacon_shield_sec > 0.0,
		"wrong_penalty_tier": GameState.wrong_penalty_tier,
		"pierce_armor": pierce_armor,
		"is_burst": is_burst,
		"crit_chance": GameState.get_player_stat(p_idx, "crit_chance"),
		"chaos_bonus": bool(gb.get("chaos_bonus", false)),
		"poisoned": en.poison_sec > 0.0,
		"rng": GameState.rng,
	})
	var dmg: float = float(res["damage"])
	var is_crit: bool = bool(res["is_crit"])
	var tag: String = str(res["elem_tag"])

	var st: String = CombatSystem.status_for_element(elem)
	if not st.is_empty() and (is_burst or GameState.rng.randf() < 0.38):
		en.apply_status(st, 2.8)

	var col: Color = Color("#fde047") if is_crit else (Color("#38bdf8") if tag == "WEAK" or tag == "SMITE" else Color.WHITE)
	var txt: String = "%d%s" % [int(round(dmg)), "!" if is_crit else ""]
	if tag == "WEAK" or tag == "SMITE":
		txt += " แพ้ทาง"
	vfx.spawn_popup(en.global_position, txt, col, 13 if is_crit else 10)
	vfx.spawn_sparks(en.global_position, CombatSystem.element_color(elem), 4, 65.0)
	AudioSynth.play_varied("hit", -5.0)
	var knock_from: Vector2 = _heroes[p_idx].global_position if p_idx < _heroes.size() and is_instance_valid(_heroes[p_idx]) else en.global_position
	en.take_damage(dmg, en.global_position - knock_from, p_idx)

func _on_hero_hit(hero: ShiningHero, dmg: float, elem: String) -> void:
	if hero.invuln_timer > 0.0 or not GameState.run_active:
		return
	var p_idx: int = hero.player_idx
	if p_idx >= GameState.players.size():
		return
	var p: Dictionary = GameState.players[p_idx]
	var armor: float = GameState.get_player_stat(p_idx, "armor")
	var gb: Dictionary = GameState.compute_gear_bonuses()
	var elem_res: float = float(gb.get("all_resist", 0.0)) + (0.25 if hero.class_id == "dragonute" else 0.0)
	var taken: float = maxf(4.0, dmg * (1.0 - minf(0.55, armor / 110.0)) * (1.0 - minf(0.5, elem_res)))

	if float(p["barrier"]) > 0.0:
		var ab: float = minf(float(p["barrier"]), taken)
		p["barrier"] = float(p["barrier"]) - ab
		taken -= ab
	p["hp"] = maxf(0.0, float(p["hp"]) - taken)
	if elem == "poison" and GameState.rng.randf() < 0.45:
		p["poison_sec"] = 5.0
		vfx.spawn_popup(hero.global_position, "ติดพิษ!", Color("#84cc16"), 11)

	hero.take_hit_visual()
	KampaiJuice.feedback(hero.global_position, "small", hero, Color("#ef4444"))
	vfx.spawn_popup(hero.global_position, "-%d HP" % int(round(taken)), Color("#f87171"), 11)

	if float(p["hp"]) <= 0.0:
		p["alive"] = false
		var any_alive: bool = false
		for pl: Dictionary in GameState.players:
			if bool(pl.get("alive", false)):
				any_alive = true
		if not any_alive:
			AudioSynth.play("gameover")
			GameState.finish_round(false, "defeated")

func _on_hero_charge_released(p_idx: int, tier: int, aim_dir: Vector2) -> void:
	if p_idx < _heroes.size() and is_instance_valid(_heroes[p_idx]):
		weapons.trigger_charge_attack(_heroes[p_idx], tier, aim_dir, _enemies, _props, _apply_damage_to_enemy)

func _on_hero_dashed(_p_idx: int, from_pos: Vector2, is_ninja: bool) -> void:
	if is_ninja:
		weapons.spawn_decoy(from_pos)

func _on_external_dash(p_idx: int) -> void:
	if p_idx < _heroes.size() and is_instance_valid(_heroes[p_idx]):
		_heroes[p_idx].trigger_dash()

func _on_external_soul(p_idx: int) -> void:
	if not GameState.can_trigger_soul():
		return
	var sdef: Dictionary = GameState.consume_soul_gauge()
	if sdef.is_empty():
		return
	var h: ShiningHero = _heroes[clampi(p_idx, 0, max(0, _heroes.size() - 1))]
	if is_instance_valid(h):
		weapons.trigger_soul_burst(h, sdef, _enemies, _props, _apply_damage_to_enemy)

func _on_enemy_projectile(pos: Vector2, dir: Vector2, dmg: float, col: Color, elem: String) -> void:
	weapons.spawn_enemy_projectile(pos, dir, dmg, col, elem)

func _on_enemy_summon(pos: Vector2, mob_id: String) -> void:
	if _enemies.size() >= 18:
		return
	var en := ShiningEnemy.new()
	en.setup_monster(ContentRegistry.get_monster_def(mob_id), 0.85, 1.0, false)
	en.position = _clamp_room(pos)
	en.died.connect(_on_enemy_died)
	y_sort.add_child(en)
	_enemies.append(en)

func _on_boss_phase2(boss: ShiningEnemy) -> void:
	AudioSynth.play("boss_roar")
	KampaiJuice.feedback(boss.global_position, "large", boss, Color("#f43f5e"))
	vfx.spawn_shockwave(boss.global_position, 120.0, Color("#f43f5e"), 0.45)
	KampaiBridge.push_toast("%s เข้าเฟส 2! ตอบโจทย์คณิตเพื่อทำลายเกราะสมการ (%d ชั้น)" % [boss.display_name, boss.boss_shield_charges], "warn")

func _on_enemy_died(en: ShiningEnemy, killer_idx: int) -> void:
	GameState.kills += 1
	GameState.room_kills += 1
	GameState.add_score(int(round(float(en.score_reward) * GameState.get_score_multiplier())), killer_idx)
	GameState.add_soul_gauge(18.0 if en.is_boss else (10.0 if en.is_elite else 5.5), killer_idx)

	# Life leech passive/gear
	if killer_idx < GameState.players.size():
		var leech: float = GameState.get_player_stat(killer_idx, "leech")
		if leech > 0.0:
			var p: Dictionary = GameState.players[killer_idx]
			p["kills_for_leech"] = int(p.get("kills_for_leech", 0)) + 1
			if int(p["kills_for_leech"]) >= 8:
				p["kills_for_leech"] = 0
				p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + leech)

	vfx.spawn_sparks(en.global_position, Color("#fef08a") if en.is_boss else Color("#38bdf8"), 14 if en.is_boss else 6, 110.0)

	# Loot Drops (Non-boss loot strictly blocked when loot_locked == true!)
	if en.is_boss:
		GameState.boss_kills += 1
		_active_boss = null
		_spawn_loot(en.global_position + Vector2(-18, 0), "ore", {"ore_id": en.boss_reward_ore}, Color("#facc15"), "แร่บอส!")
		var boss_gear: Dictionary = ForgeCalculator.roll_mystery_gear(GameState.rng, 4, GameState.advance_mode, true)
		_spawn_loot(en.global_position + Vector2(18, 0), "mystery_gear", boss_gear, Color("#c084fc"), "? ไอเทมบอส")
		AudioSynth.play("victory")
		GameState.finish_round(true, "boss_defeated")
		return

	if GameState.loot_locked:
		vfx.spawn_popup(en.global_position, "งดดรอป!", Color("#f472b6"), 10)
	else:
		_spawn_loot(en.global_position, "xp_gem", {"xp": en.xp_reward}, Color("#38bdf8"), "")
		# Monster Card drop (24 cards!)
		if GameState.rng.randf() < (0.38 if en.is_elite else 0.14):
			_spawn_loot(en.global_position + Vector2(12, -8), "monster_card", {"monster_id": en.enemy_id, "name": en.display_name}, Color("#fef08a"), "การ์ดมอน!")
		# Ore drop
		if en.is_elite or en.enemy_id == "treasure_goblin" or GameState.rng.randf() < 0.22:
			var oid: String = _roll_dungeon_ore()
			var odef: Dictionary = ContentRegistry.ores.get(oid, {})
			_spawn_loot(en.global_position + Vector2(-12, 8), "ore", {"ore_id": oid}, Color(str(odef.get("color", "#38bdf8"))), str(odef.get("en_name", "Ore")))
		# ? Mystery Gear drop from Elites, Mimics & Treasure Goblins
		if en.is_elite or en.is_mimic or en.enemy_id == "treasure_goblin":
			var ddef: Dictionary = ContentRegistry.get_dungeon_def(GameState.dungeon_id)
			var g_item: Dictionary = ForgeCalculator.roll_mystery_gear(GameState.rng, int(ddef.get("difficulty", 1)), GameState.advance_mode, en.is_mimic)
			_spawn_loot(en.global_position + Vector2(0, -14), "mystery_gear", g_item, Color("#facc15"), "? ปริศนา")

	# Check room / Colosseum wave completion!
	if GameState.is_colosseum():
		if GameState.room_kills >= GameState.room_goal:
			if GameState.colosseum_wave < GameState.colosseum_waves_total:
				GameState.colosseum_wave += 1
				GameState.room_kills = 0
				KampaiBridge.push_toast("โคลอสเซียม คลื่น %d/%d!" % [GameState.colosseum_wave, GameState.colosseum_waves_total], "good")
				if GameState.is_current_room_boss():
					_spawn_room_boss()
				else:
					for _k: int in range(5): _spawn_monster(GameState.colosseum_wave >= 3)
			elif _active_boss == null:
				AudioSynth.play("victory")
				GameState.finish_round(true, "colosseum_cleared")
	elif not GameState.warp_gate_open and not GameState.is_current_room_boss() and GameState.room_kills >= GameState.room_goal:
		GameState.warp_gate_open = true
		var next_lbl: String = "เข้าห้องบอส!" if GameState.room_index == 2 else "ประตูห้อง %d" % (GameState.room_index + 1)
		_warp_gate.open_gate(next_lbl)
		KampaiBridge.push_toast("เคลียร์ห้อง %d แล้ว! เดินเข้าประตูวาร์ปด้านบนเพื่อไปต่อ" % GameState.room_index, "good")

func _on_prop_broken(_prop: DungeonProp, pos: Vector2, is_mimic_trap: bool) -> void:
	vfx.spawn_sparks(pos, Color("#d97706"), 10, 90.0)
	if is_mimic_trap:
		var mim := ShiningEnemy.new()
		mim.is_mimic = true
		mim.setup_monster(ContentRegistry.get_monster_def("orc_captain"), 1.15, 1.15, true)
		mim.display_name = "หีบมิมิกจอมซน"
		mim.position = pos
		mim.died.connect(_on_enemy_died)
		y_sort.add_child(mim)
		_enemies.append(mim)
		vfx.spawn_popup(pos, "หีบมิมิก!", Color("#f43f5e"), 13)
		KampaiBridge.push_toast("ระวัง! หีบสมบัติกลายเป็นมิมิก — ปราบเพื่อรับไอเทม ? หายาก!", "warn")
		return
	var r: float = GameState.rng.randf()
	if r < 0.35:
		_spawn_loot(pos, "herb", {"heal": 24.0}, Color("#4ade80"), "สมุนไพร +HP")
	elif r < 0.55:
		_spawn_loot(pos, "antidote", {"heal": 12.0}, Color("#2dd4bf"), "ยาแก้พิษ")
	else:
		var oid: String = _roll_dungeon_ore()
		var odef: Dictionary = ContentRegistry.ores.get(oid, {})
		_spawn_loot(pos, "ore", {"ore_id": oid}, Color(str(odef.get("color", "#38bdf8"))), str(odef.get("en_name", "Ore")))

func _roll_dungeon_ore() -> String:
	var pool: Array = ["bone", "scale", "mithril"]
	if GameState.is_colosseum():
		var rdef: Dictionary = ContentRegistry.get_colosseum_rank(GameState.colosseum_rank)
		var r_ore: String = str(rdef.get("reward_ore", "mithril"))
		pool = [r_ore, "scale", "mithril"]
	else:
		var ddef: Dictionary = ContentRegistry.get_dungeon_def(GameState.dungeon_id)
		pool = ddef.get("ore_pool", pool)
	if GameState.advance_mode and GameState.rng.randf() < 0.45:
		return "orihalcon" if GameState.rng.randf() < 0.45 else "dark_matter"
	return str(pool[GameState.rng.randi_range(0, pool.size() - 1)])

func _spawn_loot(pos: Vector2, kind: String, payload: Dictionary, tint: Color, lbl: String) -> void:
	var lt := LootDrop.new()
	lt.loot_kind = kind
	lt.payload = payload
	lt.tint = tint
	lt.label_text = lbl
	lt.position = _clamp_room(pos)
	lt.collected.connect(_on_loot_collected)
	y_sort.add_child(lt)
	_loots.append(lt)

func _on_loot_collected(lt: LootDrop, p_idx: int) -> void:
	AudioSynth.play_varied("card_drop" if lt.loot_kind == "monster_card" else "pickup", -4.0)
	match lt.loot_kind:
		"xp_gem":
			GameState.add_xp(int(lt.payload.get("xp", 14)), p_idx)
		"ore":
			var oid: String = str(lt.payload.get("ore_id", "bone"))
			GameState.add_ore(oid, 1)
			vfx.spawn_popup(lt.global_position, "+1 %s" % oid.to_upper(), lt.tint, 11)
		"monster_card":
			var mid: String = str(lt.payload.get("monster_id", "goblin_scout"))
			GameState.add_monster_card(mid)
			vfx.spawn_popup(lt.global_position, "ได้การ์ด!", Color("#fef08a"), 12)
			KampaiBridge.push_toast("เก็บการ์ดมอนสเตอร์: %s!" % str(lt.payload.get("name", mid)), "good")
		"mystery_gear":
			if GameState.add_mystery_item(lt.payload):
				vfx.spawn_popup(lt.global_position, "เก็บ ? สำเร็จ", Color("#facc15"), 11)
				KampaiBridge.push_toast("เก็บไอเทมปริศนา (?) — ตอบโจทย์คณิตถูกเพื่อประเมินทันที!", "info")
		"herb":
			if p_idx < GameState.players.size():
				var p: Dictionary = GameState.players[p_idx]
				p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + float(lt.payload.get("heal", 24.0)))
				vfx.spawn_popup(lt.global_position, "+24 HP", Color("#4ade80"), 11)
		"antidote":
			if p_idx < GameState.players.size():
				var p2: Dictionary = GameState.players[p_idx]
				p2["poison_sec"] = 0.0
				p2["hp"] = minf(float(p2["max_hp"]), float(p2["hp"]) + 12.0)
				vfx.spawn_popup(lt.global_position, "ล้างพิษ!", Color("#2dd4bf"), 11)

func _on_warp_gate_entered(_p_idx: int) -> void:
	if GameState.advance_to_next_room():
		KampaiJuice.request_flash(Color("#38bdf8"), 0.22)
		_setup_current_room()
		_spawn_next_math_question()
		KampaiBridge.push_toast("เข้าสู่ห้อง %d/%d!" % [GameState.room_index, GameState.room_total], "info")

# ── Math Orbs & Zero-Pause Appraisal ──────────────────────────────────────────
func _spawn_next_math_question() -> void:
	for o: MathOrb in _orbs:
		if is_instance_valid(o): o.queue_free()
	_orbs.clear()

	var ddef: Dictionary = ContentRegistry.get_dungeon_def(GameState.dungeon_id)
	var diff: int = GameState.colosseum_rank if GameState.is_colosseum() else int(ddef.get("difficulty", 1))
	var q: Dictionary = MathDirector.next_question(
		GameState.rng, diff, GameState.grade_filter, GameState.topic_filter,
		GameState.mistake_queue, GameState.mode_name == "online"
	)
	GameState.current_question = q
	GameState.math_time_max = MathDirector.countdown_for_grade(str(q.get("grade", "ป.4")), GameState.advance_mode)
	GameState.math_time_left = GameState.math_time_max

	# HUD-safe ellipse angles so top MathOrb NEVER hides behind #math-banner!
	var hero_pos: Vector2 = _get_primary_hero_pos()
	var angles: Array[float] = [-PI * 0.82, -PI * 0.18, PI * 0.50]
	var opts: Array = q.get("options", [1, 2, 3])
	var ans: int = int(q.get("answer", 0))
	for i: int in range(min(3, opts.size())):
		var orb := MathOrb.new()
		orb.value = int(opts[i])
		orb.is_correct = (orb.value == ans)
		var off := Vector2(cos(angles[i]) * 126.0, sin(angles[i]) * 86.0)
		orb.position = _clamp_room(hero_pos + off)
		orb.orb_picked.connect(_on_math_orb_picked)
		y_sort.add_child(orb)
		_orbs.append(orb)
	GameState.question_updated.emit(q)

func _on_math_orb_picked(orb: MathOrb, _val: int, p_idx: int) -> void:
	if not GameState.run_active:
		return
	if orb.is_correct:
		_resolve_math_correct(p_idx, orb.global_position)
	else:
		_resolve_math_wrong(p_idx, false)

func _resolve_math_correct(p_idx: int, pos: Vector2) -> void:
	var res: Dictionary = GameState.register_math_correct(p_idx)
	AudioSynth.play("appraise" if not (res["appraised"] as Dictionary).is_empty() else ("curse_clear" if bool(res["curse_lifted"]) else "correct"))
	KampaiJuice.feedback(pos, "medium", null, Color("#4ade80"))
	vfx.spawn_shockwave(pos, 115.0, Color("#4ade80"), 0.36)
	vfx.spawn_popup(pos, "ถูกต้อง! +%d" % int(res["points"]), Color("#4ade80"), 14)

	# Damage enemies & shatter Boss Phase 2 Equation Shield!
	var burst_dmg: float = 55.0 + GameState.get_player_stat(p_idx, "power") * 1.8
	for e: ShiningEnemy in _enemies:
		if is_instance_valid(e):
			if e.is_boss and e.boss_shield_charges > 0:
				var shattered: bool = e.break_one_boss_shield()
				if shattered:
					vfx.spawn_popup(e.global_position, "เกราะสมการแตก! +25% ดาเมจ", Color("#facc15"), 13)
					KampaiBridge.push_toast("ทำลายเกราะสมการบอสสำเร็จ! โจมตีแรงขึ้น +25% นาน 5 วิ!", "good")
				else:
					vfx.spawn_popup(e.global_position, "เกราะบอสเหลือ %d" % e.boss_shield_charges, Color("#facc15"), 12)
			elif e.global_position.distance_to(pos) <= 185.0:
				_apply_damage_to_enemy(e, burst_dmg, GameState.get_effective_element(p_idx), p_idx, true, true)

	var app: Dictionary = res["appraised"] as Dictionary
	if not app.is_empty():
		vfx.spawn_popup(pos + Vector2(0, -20), "ประเมินสำเร็จ!", Color("#fef08a"), 13)
		KampaiBridge.push_toast("ประเมินไอเทม (?) สำเร็จ: %s!" % str(app.get("name", "")), "good")
	elif bool(res["curse_lifted"]):
		KampaiBridge.push_toast("ปลดคำสาปงดดรอปแล้ว! มอนสเตอร์กลับมาดรอปของตามปกติ", "good")

	_spawn_next_math_question()

func _resolve_math_wrong(_p_idx: int, timed_out: bool) -> void:
	var q: Dictionary = GameState.current_question
	GameState.register_math_wrong(q)
	AudioSynth.play("curse_trigger")
	KampaiJuice.add_trauma(0.35)
	for e: ShiningEnemy in _enemies:
		if is_instance_valid(e):
			e.apply_wrong_fortify()
	var prefix: String = "หมดเวลา!" if timed_out else "ตอบผิด!"
	var hint_txt: String = str(q.get("hint", ""))
	KampaiBridge.push_toast("%s มอนอึดขึ้น+งดดรอปชั่วคราว · คำใบ้: %s" % [prefix, hint_txt], "warn")
	_spawn_next_math_question()

# ── Zero-Pause Ground 1-of-3 Skill Drops ──────────────────────────────────────
func _on_skill_drop_requested(p_idx: int, options: Array, source_kind: String) -> void:
	if not _pickups.is_empty():
		_drop_queue.append({"p_idx": p_idx, "options": options, "source_kind": source_kind})
		return
	_spawn_skill_pedestals(p_idx, options)

func _spawn_skill_pedestals(p_idx: int, options: Array) -> void:
	_pickup_group_seq += 1
	_active_drop_group = _pickup_group_seq
	var base: Vector2 = _get_primary_hero_pos()
	var offsets: Array[Vector2] = [Vector2(-95, -42), Vector2(95, -42), Vector2(0, 74)]
	for i: int in range(min(3, options.size())):
		var sk := SkillPickup.new()
		sk.group_id = _active_drop_group
		sk.owner_player_idx = p_idx
		sk.option_data = options[i]
		sk.position = _clamp_room(base + offsets[i])
		sk.picked.connect(_on_skill_pickup_chosen)
		y_sort.add_child(sk)
		_pickups.append(sk)
	GameState.active_skill_drops = _pickups.size()
	AudioSynth.play("skill_drop")
	KampaiBridge.push_toast("เลเวลอัป! เดินชนเลือก 1 ใน 3 แท่นสกิลบนพื้น (กด R รีสกิล)", "good")

func _on_skill_pickup_chosen(chosen: SkillPickup, p_idx: int) -> void:
	GameState.apply_skill_option(p_idx, chosen.option_data)
	AudioSynth.play("correct")
	vfx.spawn_shockwave(chosen.global_position, 64.0, Color("#4ade80"), 0.28)
	vfx.spawn_popup(chosen.global_position, "รับ %s!" % str(chosen.option_data.get("name", "")), Color("#4ade80"), 12)
	for sk: SkillPickup in _pickups:
		if is_instance_valid(sk):
			sk.queue_free()
	_pickups.clear()
	GameState.active_skill_drops = 0
	if not _drop_queue.is_empty():
		var nxt: Dictionary = _drop_queue.pop_front()
		_spawn_skill_pedestals(int(nxt["p_idx"]), nxt["options"] as Array)

func _on_reroll_ground() -> void:
	if _pickups.is_empty() or GameState.ground_rerolls_left <= 0:
		return
	GameState.ground_rerolls_left -= 1
	var p_idx: int = _pickups[0].owner_player_idx
	for sk: SkillPickup in _pickups:
		if is_instance_valid(sk): sk.queue_free()
	_pickups.clear()
	_spawn_skill_pedestals(p_idx, GameState.roll_skill_options(p_idx, 3))

func _on_round_ended(won: bool, cause: String) -> void:
	AudioSynth.stop_bgm()
	KampaiBridge.push_round_end({
		"won": won,
		"cause": cause,
		"score": GameState.score,
		"solved": GameState.solved_count,
		"wrong": GameState.wrong_count,
		"kills": GameState.kills,
		"bossKills": GameState.boss_kills,
		"bestStreak": GameState.best_streak,
		"mode": GameState.mode_name,
		"dungeonId": GameState.dungeon_id,
		"colosseumRank": GameState.colosseum_rank,
		"advanceMode": GameState.advance_mode,
		"shardsEarned": GameState.shards_earned,
		"oresEarned": GameState.run_ores,
		"cardsEarned": GameState.run_cards,
		"appraisedEarned": GameState.run_appraised,
	})

func _update_radar() -> void:
	for c: Node in radar_layer.get_children():
		c.queue_free()
	var vp: Vector2 = get_viewport_rect().size
	var cam_pos: Vector2 = cam.position
	var half: Vector2 = vp * 0.5
	var targets: Array[Dictionary] = []
	for o: MathOrb in _orbs:
		if is_instance_valid(o):
			targets.append({"pos": o.global_position, "col": Color("#facc15"), "txt": str(o.value)})
	if _warp_gate and _warp_gate.active:
		targets.append({"pos": _warp_gate.global_position, "col": Color("#38bdf8"), "txt": "GATE"})
	if is_instance_valid(_active_boss):
		targets.append({"pos": _active_boss.global_position, "col": Color("#f43f5e"), "txt": "BOSS"})
	for t: Dictionary in targets:
		var rel: Vector2 = (t["pos"] as Vector2) - cam_pos
		if absf(rel.x) < half.x - 16.0 and absf(rel.y) < half.y - 16.0:
			continue
		var clamped := Vector2(clampf(rel.x, -half.x + 26.0, half.x - 26.0), clampf(rel.y, -half.y + 42.0, half.y - 42.0))
		var lbl := Label.new()
		lbl.text = str(t["txt"])
		lbl.position = half + clamped - Vector2(20, 8)
		lbl.add_theme_font_override("font", THAI_FONT)
		lbl.add_theme_font_size_override("font_size", 10)
		lbl.add_theme_color_override("font_color", t["col"] as Color)
		lbl.add_theme_color_override("font_outline_color", Color("#0b0f1e"))
		lbl.add_theme_constant_override("outline_size", 3)
		radar_layer.add_child(lbl)

func _push_hud_now() -> void:
	var boss_info: Dictionary = {}
	if is_instance_valid(_active_boss):
		boss_info = {
			"name": _active_boss.display_name,
			"hp": int(round(_active_boss.hp)),
			"maxHp": int(round(_active_boss.max_hp)),
			"barrier": int(round(_active_boss.boss_barrier)),
			"phase2": _active_boss.boss_phase2,
			"shieldCharges": _active_boss.boss_shield_charges,
			"shieldMax": _active_boss.boss_shield_max,
			"vulnerable": _active_boss.boss_vulnerable_sec > 0.0,
		}
	KampaiBridge.push_hud(GameState.get_hud_payload(boss_info))

func _get_primary_hero_pos() -> Vector2:
	for h: ShiningHero in _heroes:
		if is_instance_valid(h) and h.visible:
			return h.global_position
	return Vector2(DungeonBuilder.ROOM_W * 0.5, DungeonBuilder.ROOM_H * 0.5)

func _closest_hero_pos(from_pos: Vector2) -> Vector2:
	var best: Vector2 = _get_primary_hero_pos()
	var bd: float = 99999.0
	for h: ShiningHero in _heroes:
		if is_instance_valid(h) and h.visible:
			var d: float = from_pos.distance_to(h.global_position)
			if d < bd:
				bd = d; best = h.global_position
	return best

func _get_camera_focus() -> Vector2:
	var sum: Vector2 = Vector2.ZERO
	var cnt: int = 0
	for h: ShiningHero in _heroes:
		if is_instance_valid(h) and h.visible:
			sum += h.global_position
			cnt += 1
	var p: Vector2 = (sum / float(cnt)) if cnt > 0 else Vector2(DungeonBuilder.ROOM_W * 0.5, DungeonBuilder.ROOM_H * 0.5)
	return Vector2(clampf(p.x, 180.0, DungeonBuilder.ROOM_W - 180.0), clampf(p.y, 120.0, DungeonBuilder.ROOM_H - 120.0))

func _clamp_room(pos: Vector2) -> Vector2:
	var b: Rect2 = room_layer.room_rect
	return Vector2(clampf(pos.x, b.position.x + 28.0, b.end.x - 28.0), clampf(pos.y, b.position.y + 34.0, b.end.y - 28.0))
