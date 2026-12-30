extends Node2D
## Math Survivors v6.0 Arena Coordinator.
## Coordinates BiomeBuilder, ArenaObjectPool (Additive Glow / Shockwave Shader / Trails / Pillars),
## WaveDirector, CombatSystem, WeaponSystem, 24 Monsters, 6 Elite Affixes, 4 Tough Multi-Phase Bosses,
## Math Countdown Timer (timeout = wrong), Wrong-Answer Fortification & Loot Lockout,
## Zero-Pause World-Space 3-Skill Pedestals, Y-Sorting, and Off-Screen Radar Edge Pointers.

const ARENA_TILESET: TileSet = preload("res://tiles/arena_tileset.tres")
const HERO_SCENE: PackedScene = preload("res://scenes/player.tscn")
const THAI_FONT: Font = preload("res://assets/fonts/thai_bold.ttf")

@onready var floor_layer: TileMapLayer = $FloorLayer
@onready var deco_layer: TileMapLayer = $DecoLayer
@onready var wall_layer: TileMapLayer = $WallLayer
@onready var props_root: Node2D = $YSortRoot/PropsContainer
@onready var world_root: Node2D = $YSortRoot/WorldContainer
@onready var heroes_root: Node2D = $YSortRoot/HeroesContainer
@onready var cam: Camera2D = $SharedCamera
@onready var radar_layer: CanvasLayer = $RadarLayer

var _pool: ArenaObjectPool = null
var _wave_dir := WaveDirector.new()
var _weapons := WeaponSystem.new()
var _atmosphere := AtmosphereDirector.new()

var _heroes: Array[MathHero] = []
var _math_cd: float = 1.1
var _math_last_tick_sec: int = 99
var _hazard_cd: float = 5.5
var _active_q: Dictionary = {}
var _orbs: Array[MathOrb] = []
var _enemies: Array[ArenaEnemy] = []
var _gems: Array[XpGem] = []
var _enemy_shots: Array[Dictionary] = []
var _ground_patches: Array[Dictionary] = []
var _field_items: Array[FieldItem] = []
var _active_chest: BossChest = null
var _active_shrine: Dictionary = {}
var _bosses_spawned: Dictionary = {}
var _twin_seq: int = 1
var _boss_rush_cd: float = 3.0
var _nodrop_popup_cd: float = 0.0

# World-Space 3-Skill Pedestals (per player index)
var _skill_drop_seq: int = 0
var _active_skill_groups: Dictionary = {} # player_idx -> {group_id, source, nodes: Array[SkillPickup]}
var _pending_skill_queues: Array = [[], []]

# Off-screen Radar Edge Indicators
var _radar_nodes: Array[Dictionary] = []
const MAX_RADAR_INDICATORS: int = 12

var _flash_rect: ColorRect = null
var _flash_border: Panel = null
var _flash_tw: Tween = null
var _hud_acc: float = 0.0

func _ready() -> void:
	floor_layer.tile_set = ARENA_TILESET
	deco_layer.tile_set = ARENA_TILESET
	wall_layer.tile_set = ARENA_TILESET
	cam.limit_left = 0
	cam.limit_top = 0
	cam.limit_right = int(GameState.ARENA_PX)
	cam.limit_bottom = int(GameState.ARENA_PX)

	_pool = ArenaObjectPool.new()
	_pool.name = "ArenaObjectPool"
	add_child(_pool)
	_weapons.setup(world_root, _pool, Callable(self, "_find_walkable_pos"))

	KampaiBridge.external_start_requested.connect(_on_external_start)
	KampaiBridge.external_draft_reroll_requested.connect(_on_external_reroll)
	KampaiBridge.external_dash_requested.connect(_on_external_dash)
	KampaiBridge.external_pause_changed.connect(_on_external_pause)
	GameState.skill_drop_requested.connect(_on_skill_drop_requested)
	KampaiJuice.flash_requested.connect(_on_juice_flash)
	_setup_juice_flash_overlay()
	_setup_radar_pool()

	var init_layout: Dictionary = BiomeBuilder.build_arena("arcane_temple", floor_layer, deco_layer, wall_layer, props_root)
	_atmosphere.build("arcane_temple", floor_layer, props_root, init_layout)
	_pool.attach_world(world_root)

	if not OS.has_feature("web") and not GameState.is_active:
		_start_round(1337, "normal", "arcane_temple", "mage", "knight")
	else:
		GameState.start_new_round(1337, "normal", "arcane_temple", "mage", "knight")
		GameState.is_active = false
		_spawn_heroes("mage", "knight")
		for h: MathHero in _heroes:
			h.controls_locked = true

func _setup_radar_pool() -> void:
	for c: Node in radar_layer.get_children():
		c.queue_free()
	_radar_nodes.clear()
	for _i: int in range(MAX_RADAR_INDICATORS):
		var root_c := Control.new()
		root_c.mouse_filter = Control.MOUSE_FILTER_IGNORE
		root_c.visible = false
		radar_layer.add_child(root_c)

		var arrow := Polygon2D.new()
		arrow.polygon = PackedVector2Array([Vector2(9, 0), Vector2(-6, -6), Vector2(-3, 0), Vector2(-6, 6)])
		arrow.color = Color("#facc15")
		root_c.add_child(arrow)

		var lbl := Label.new()
		lbl.position = Vector2(-24, -18)
		lbl.custom_minimum_size = Vector2(48, 16)
		lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		lbl.add_theme_font_override("font", THAI_FONT)
		lbl.add_theme_font_size_override("font_size", 10)
		lbl.add_theme_color_override("font_color", Color("#ffffff"))
		lbl.add_theme_color_override("font_outline_color", Color("#0f172a"))
		lbl.add_theme_constant_override("outline_size", 3)
		root_c.add_child(lbl)

		_radar_nodes.append({"root": root_c, "arrow": arrow, "lbl": lbl})

func _hide_all_radar() -> void:
	for r: Dictionary in _radar_nodes:
		var rc: Control = r["root"] as Control
		if is_instance_valid(rc):
			rc.visible = false

func _spawn_heroes(p1_hero: String, p2_hero: String) -> void:
	for c: Node in heroes_root.get_children():
		c.queue_free()
	_heroes.clear()

	var center := Vector2(GameState.ARENA_PX * 0.5, GameState.ARENA_PX * 0.5)
	var count: int = GameState.players.size()
	_weapons.init_player_slots(count)
	for idx: int in range(count):
		var h: MathHero = HERO_SCENE.instantiate() as MathHero
		var hid: String = p1_hero if idx == 0 else p2_hero
		heroes_root.add_child(h)
		h.configure(idx, hid)
		var spawn_pos: Vector2 = center if count == 1 else (center + Vector2(-38.0 if idx == 0 else 38.0, 0.0))
		h.reset_at(spawn_pos)
		h.hit_by_enemy.connect(_on_hero_hurt)
		h.dashed.connect(_on_hero_dashed)
		_heroes.append(h)

	cam.position = center
	cam.zoom = Vector2.ONE

func _on_external_start(seed_val: int, mode_name: String, map_id: String, p1_hero: String, p2_hero: String) -> void:
	_start_round(seed_val, mode_name, map_id, p1_hero, p2_hero)

func _on_external_reroll(player_idx: int) -> void:
	_reroll_ground_skills(player_idx)

func _on_external_dash(player_idx: int) -> void:
	if GameState.is_active and not GameState.is_ended:
		if player_idx >= 0 and player_idx < _heroes.size() and is_instance_valid(_heroes[player_idx]):
			_heroes[player_idx].request_dash()

func _on_external_pause(paused: bool) -> void:
	AudioSynth.set_music_duck(paused)
	AudioSynth.play_sfx("ui_click")
	get_tree().paused = paused

func _start_round(seed_val: int, mode_name: String, map_id: String, p1_hero: String, p2_hero: String) -> void:
	get_tree().paused = false
	AudioSynth.set_music_duck(false)
	KampaiJuice.reset()
	KampaiJuice.reduce_shake = GameState.reduce_shake
	KampaiJuice.reduce_flash = GameState.reduce_flash
	if _flash_tw and _flash_tw.is_valid():
		_flash_tw.kill()
	if is_instance_valid(_flash_rect):
		_flash_rect.visible = false
	if is_instance_valid(_flash_border):
		_flash_border.visible = false
	_clear_dynamic_world()
	GameState.start_new_round(seed_val, mode_name, map_id, p1_hero, p2_hero)
	var run_layout: Dictionary = BiomeBuilder.build_arena(GameState.map_id, floor_layer, deco_layer, wall_layer, props_root)
	_atmosphere.build(GameState.map_id, floor_layer, props_root, run_layout)
	_pool.attach_world(world_root)
	_spawn_heroes(p1_hero, p2_hero)

	_wave_dir.reset()
	_math_cd = 1.0
	_math_last_tick_sec = 99
	_hazard_cd = 4.8
	_boss_rush_cd = 2.5
	_nodrop_popup_cd = 0.0
	_active_q = {}
	_active_chest = null
	_active_shrine = {}
	_bosses_spawned.clear()
	_twin_seq = 1
	_skill_drop_seq = 0
	_active_skill_groups.clear()
	_pending_skill_queues = [[], []]
	floor_layer.modulate = Color("#ffffff")

	_weapons.sync_orbitals()
	AudioSynth.start_bgm(str(GameState.get_map_cfg()["bgm"]))

func _clear_dynamic_world() -> void:
	if _pool != null:
		_pool.clear_pool_nodes()
	for c: Node in world_root.get_children():
		c.queue_free()
	_hide_all_radar()
	_weapons.clear_all()
	_orbs.clear()
	_enemies.clear()
	_gems.clear()
	_enemy_shots.clear()
	_ground_patches.clear()
	_field_items.clear()
	_active_chest = null
	_active_shrine = {}
	_active_skill_groups.clear()
	_pending_skill_queues = [[], []]

func _get_focus_center() -> Vector2:
	var sum := Vector2.ZERO
	var cnt: int = 0
	for h: MathHero in _heroes:
		if is_instance_valid(h) and h.is_alive_active():
			sum += h.global_position
			cnt += 1
	if cnt > 0:
		return sum / float(cnt)
	if not _heroes.is_empty() and is_instance_valid(_heroes[0]):
		return _heroes[0].global_position
	return Vector2(GameState.ARENA_PX * 0.5, GameState.ARENA_PX * 0.5)

func _update_shared_camera(delta: float) -> void:
	if _heroes.is_empty():
		return
	var target_pos: Vector2 = _get_focus_center()
	var target_zoom: float = 1.0
	if GameState.is_two_player() and _heroes.size() >= 2 and is_instance_valid(_heroes[0]) and is_instance_valid(_heroes[1]):
		var h0: MathHero = _heroes[0]
		var h1: MathHero = _heroes[1]
		var both_active: bool = h0.is_alive_active() and h1.is_alive_active()
		var sep_vec: Vector2 = h1.global_position - h0.global_position
		var sep: float = sep_vec.length()
		if both_active and sep > 540.0:
			var excess: float = (sep - 540.0) * 0.5
			var nrm: Vector2 = sep_vec / maxf(1.0, sep)
			h0.global_position += nrm * excess
			h1.global_position -= nrm * excess
			sep = 540.0
		target_pos = (h0.global_position + h1.global_position) * 0.5
		target_zoom = clampf(1.0 - maxf(0.0, sep - 190.0) / 980.0, 0.72, 1.0)
	var follow_a: float = 1.0 - exp(-8.5 * delta)
	var zoom_a: float = 1.0 - exp(-6.0 * delta)
	cam.position = cam.position.lerp(target_pos, follow_a)
	var z: float = lerpf(cam.zoom.x, target_zoom, zoom_a)
	cam.zoom = Vector2(z, z)

func _process(delta: float) -> void:
	var real_dt: float = delta / maxf(Engine.time_scale, 0.0001)
	cam.offset = KampaiJuice.sample_camera_offset(delta)
	_update_shared_camera(real_dt)
	if _pool != null:
		_pool.step(delta)

	if not GameState.is_active or GameState.is_ended:
		_hide_all_radar()
		return

	GameState.elapsed += delta
	if _wave_dir.curse_timer > 0.0:
		_wave_dir.curse_timer = maxf(0.0, _wave_dir.curse_timer - delta)
	if _nodrop_popup_cd > 0.0:
		_nodrop_popup_cd = maxf(0.0, _nodrop_popup_cd - delta)

	var any_fever: bool = false
	for i: int in range(GameState.players.size()):
		var p: Dictionary = GameState.players[i]
		if float(p["fever_timer"]) > 0.0:
			any_fever = true
		for tk: String in ["fever_timer", "fury_timer", "aegis_timer", "speed_boost_timer", "slow_debuff_timer", "rapid_buff_timer", "op_buff_timer"]:
			if float(p[tk]) > 0.0:
				p[tk] = maxf(0.0, float(p[tk]) - delta)
		if float(p["respawn_timer"]) > 0.0:
			p["respawn_timer"] = maxf(0.0, float(p["respawn_timer"]) - delta)
			if float(p["respawn_timer"]) <= 0.0 and i < _heroes.size() and is_instance_valid(_heroes[i]):
				p["hp"] = float(p["max_hp"])
				_heroes[i].invuln_timer = 1.8
				_pool.spawn_burst(_heroes[i].global_position, Color("#38bdf8") if i == 0 else Color("#fb923c"), 14)
				_pool.spawn_popup(_heroes[i].global_position + Vector2(0, -24), "P%d เกิดใหม่!" % [i + 1], Color("#4ade80"))

	var boss_active: bool = false
	var boss_p2: bool = false
	for en_b: ArenaEnemy in _enemies:
		if is_instance_valid(en_b) and en_b.alive and en_b.is_boss:
			boss_active = true
			if en_b.boss_phase >= 2:
				boss_p2 = true
	AudioSynth.set_bgm_intensity(any_fever or boss_p2)
	_atmosphere.update_world(delta, GameState.act_index, any_fever, boss_active, boss_p2, _heroes, floor_layer)

	if GameState.mode == "coop_team" and _heroes.size() >= 2:
		_update_coop_revive(delta)

	# Victory check (non-Endless runs)
	if not GameState.is_endless_mode() and GameState.elapsed >= GameState.run_duration:
		AudioSynth.stop_bgm(0.4)
		AudioSynth.play_sfx("victory", 0.0)
		if GameState.mode == "coop_rival" and GameState.players.size() >= 2:
			var s1: int = int(GameState.players[0]["score"])
			var s2: int = int(GameState.players[1]["score"])
			var msg: String = "🏆 P1 ชนะขาด (%d vs %d)!" % [s1, s2] if s1 > s2 else ("🏆 P2 ชนะขาด (%d vs %d)!" % [s2, s1] if s2 > s1 else "🤝 เสมอกันสุดมันส์ (%d vs %d)!" % [s1, s2])
			GameState.finish_round(true, msg)
		elif GameState.is_boss_rush_mode():
			GameState.finish_round(false, "หมดเวลาบอสรัช (%d/4 บอส)" % GameState.boss_rush_stage)
		else:
			GameState.finish_round(true, "เอาชีวิตรอดครบ 3 องก์!")
		return

	_update_biome_mechanics(delta)
	_update_wave_and_boss_pacing(delta)
	_update_arena_shrine(delta)
	_update_ground_patches(delta)
	_update_math_timer(delta)
	_relocate_far_skill_drops()

	if _active_q.is_empty():
		_math_cd -= delta
		if _math_cd <= 0.0:
			_spawn_math_challenge()

	_weapons.step_all(_heroes, _enemies, _enemy_shots, _gems, delta)
	_update_enemy_shots(delta)
	_update_radar_pointers()

	_hud_acc += delta
	if _hud_acc >= 0.16:
		_hud_acc = 0.0
		_sync_boss_and_minimap()
		_sync_skill_drops_hud()
		GameState.hud_updated.emit()

func _unhandled_input(event: InputEvent) -> void:
	if not GameState.is_active or GameState.is_ended:
		return
	if event is InputEventKey:
		var ke: InputEventKey = event as InputEventKey
		if ke.pressed and not ke.echo and ke.keycode == KEY_R:
			_reroll_ground_skills(0)

# ── World-Space 3-Skill Pedestal System (Zero Pause!) ──
func _on_skill_drop_requested(player_idx: int, options: Array, source_kind: String) -> void:
	if player_idx < 0 or player_idx >= _heroes.size():
		return
	if _active_skill_groups.has(player_idx):
		var q_arr: Array = _pending_skill_queues[player_idx]
		q_arr.append({"options": options.duplicate(true), "source": source_kind})
		return
	_spawn_skill_pedestal_group(player_idx, options, source_kind)

func _spawn_skill_pedestal_group(player_idx: int, options: Array, source_kind: String) -> void:
	if player_idx < 0 or player_idx >= _heroes.size() or not is_instance_valid(_heroes[player_idx]):
		return
	if options.is_empty():
		return
	_skill_drop_seq += 1
	var gid: int = _skill_drop_seq
	var hero_pos: Vector2 = _heroes[player_idx].global_position
	var hud_safe_angles: Array[float] = [-PI * 0.82, -PI * 0.18, PI * 0.50]
	var jitter: float = GameState.draft_rng.randf_range(-0.14, 0.14)
	var spawned: Array[SkillPickup] = []

	for i: int in range(mini(3, options.size())):
		var opt: Dictionary = options[i] as Dictionary
		var ang: float = hud_safe_angles[i] + jitter
		var desired := hero_pos + Vector2(cos(ang) * 118.0, sin(ang) * 86.0)
		var pos: Vector2 = _find_clear_drop_pos(desired, hero_pos)
		var sp := SkillPickup.new()
		sp.setup(player_idx, gid, opt, _heroes, source_kind)
		sp.position = pos
		sp.picked.connect(_on_skill_pickup_picked)
		world_root.add_child(sp)
		spawned.append(sp)
		var acol: Color = SkillPickup.get_accent_color(opt)
		_pool.spawn_pillar(pos, acol, 1.35, 0.40)
		_pool.spawn_ring(pos, 46.0, acol, 0.36, false)

	_active_skill_groups[player_idx] = {
		"group_id": gid,
		"source": source_kind,
		"nodes": spawned,
	}
	AudioSynth.play_sfx("skill_drop" if source_kind == "boss_chest" else "levelup", 0.02)
	var p_tag: String = ("P%d " % [player_idx + 1]) if GameState.is_two_player() else ""
	if source_kind == "boss_chest":
		GameState.toast_requested.emit("🎁 %sสมบัติบอสดรอปลงพื้น 3 ชิ้น! เดินชนเลือก 1 ชิ้น (อีก 2 ชิ้นจะหายไป)" % p_tag, "good", "")
	else:
		GameState.toast_requested.emit("✨ %sLEVEL %d! สกิลดรอปลงพื้น 3 ชิ้น — เดินชนเลือก 1 ชิ้นได้เลย!" % [p_tag, GameState.team_level], "good", "")
	_sync_skill_drops_hud()
	GameState.hud_updated.emit()

func _find_clear_drop_pos(desired: Vector2, fallback: Vector2) -> Vector2:
	var pos: Vector2 = _find_walkable_pos(desired, fallback)
	# Nudge away from any active MathOrb so players don't accidentally hit an orb while picking a skill
	for o: MathOrb in _orbs:
		if is_instance_valid(o) and not o.consumed and pos.distance_to(o.global_position) < 72.0:
			var push: Vector2 = (pos - o.global_position).normalized()
			if push.length_squared() < 0.01:
				push = Vector2.RIGHT
			pos = _find_walkable_pos(o.global_position + push * 76.0, fallback)
	return pos

func _on_skill_pickup_picked(pickup: SkillPickup, picker_idx: int) -> void:
	var owner_i: int = pickup.owner_idx
	if not _active_skill_groups.has(owner_i):
		return
	var grp: Dictionary = _active_skill_groups[owner_i] as Dictionary
	if int(grp["group_id"]) != pickup.drop_group_id:
		return

	# Immediately dismiss the remaining 2 sibling choices!
	var nodes: Array = grp["nodes"] as Array
	for nd_v: Variant in nodes:
		var sibling: SkillPickup = nd_v as SkillPickup
		if is_instance_valid(sibling) and sibling != pickup:
			_pool.spawn_burst(sibling.global_position, Color("#cbd5e1"), 6)
			sibling.dismiss_unpicked()
	_active_skill_groups.erase(owner_i)

	var applied: Dictionary = GameState.apply_world_skill_pickup(picker_idx, pickup.option)
	_weapons.sync_orbitals()
	AudioSynth.play_sfx("draft_pick", 0.02)
	var acol: Color = SkillPickup.get_accent_color(pickup.option)
	_pool.spawn_pillar(pickup.global_position, acol, 1.8, 0.44)
	_pool.spawn_ring(pickup.global_position, 74.0, acol, 0.38, true)
	_pool.spawn_burst(pickup.global_position, acol, 14)
	_pool.spawn_popup(pickup.global_position + Vector2(0, -18), str(applied["name"]) + "!", Color("#fde047"), 0.85)

	var p_tag: String = ("P%d " % [picker_idx + 1]) if GameState.is_two_player() else ""
	GameState.toast_requested.emit("✨ %sเลือก %s!" % [p_tag, str(applied["label"])], "good", "")

	# Spawn next queued level-up drop if player leveled up while previous drop was still on ground
	var q_arr: Array = _pending_skill_queues[owner_i]
	if not q_arr.is_empty():
		var next_drop: Dictionary = q_arr.pop_front() as Dictionary
		var tw: Tween = create_tween()
		tw.tween_interval(0.35)
		tw.tween_callback(func() -> void:
			if GameState.is_active and not GameState.is_ended:
				_spawn_skill_pedestal_group(owner_i, next_drop["options"] as Array, str(next_drop["source"]))
		)
	_sync_skill_drops_hud()
	GameState.hud_updated.emit()

func _reroll_ground_skills(player_idx: int) -> void:
	if not GameState.is_active or GameState.is_ended:
		return
	if not _active_skill_groups.has(player_idx):
		return
	var grp: Dictionary = _active_skill_groups[player_idx] as Dictionary
	var src: String = str(grp.get("source", "levelup"))
	var new_opts: Array = GameState.consume_reroll_for_ground(player_idx, src)
	if new_opts.is_empty():
		return
	for nd_v: Variant in (grp["nodes"] as Array):
		var old_sp: SkillPickup = nd_v as SkillPickup
		if is_instance_valid(old_sp):
			_pool.spawn_burst(old_sp.global_position, Color("#facc15"), 6)
			old_sp.dismiss_unpicked()
	_active_skill_groups.erase(player_idx)
	AudioSynth.play_sfx("ui_click")
	_spawn_skill_pedestal_group(player_idx, new_opts, src)

func _relocate_far_skill_drops() -> void:
	for p_idx_v: Variant in _active_skill_groups.keys():
		var p_idx: int = int(p_idx_v)
		if p_idx >= _heroes.size() or not is_instance_valid(_heroes[p_idx]) or not _heroes[p_idx].is_alive_active():
			continue
		var grp: Dictionary = _active_skill_groups[p_idx] as Dictionary
		var nodes: Array = grp["nodes"] as Array
		var sum_p := Vector2.ZERO
		var valid_n: int = 0
		for nd_v: Variant in nodes:
			var sp: SkillPickup = nd_v as SkillPickup
			if is_instance_valid(sp):
				sum_p += sp.global_position
				valid_n += 1
		if valid_n == 0:
			_active_skill_groups.erase(p_idx)
			continue
		var avg_p: Vector2 = sum_p / float(valid_n)
		var h_pos: Vector2 = _heroes[p_idx].global_position
		if avg_p.distance_to(h_pos) > 460.0:
			var hud_safe_a: Array[float] = [-PI * 0.82, -PI * 0.18, PI * 0.50]
			var idx_n: int = 0
			for nd_v2: Variant in nodes:
				var sp2: SkillPickup = nd_v2 as SkillPickup
				if is_instance_valid(sp2):
					var ang: float = hud_safe_a[idx_n % 3]
					var new_p: Vector2 = _find_clear_drop_pos(h_pos + Vector2(cos(ang) * 108.0, sin(ang) * 82.0), h_pos)
					sp2.global_position = new_p
					_pool.spawn_ring(new_p, 38.0, SkillPickup.get_accent_color(sp2.option), 0.30, false)
					idx_n += 1

func _sync_skill_drops_hud() -> void:
	var out: Array = []
	for p_idx_v: Variant in _active_skill_groups.keys():
		var p_idx: int = int(p_idx_v)
		var grp: Dictionary = _active_skill_groups[p_idx] as Dictionary
		var items: Array = []
		for nd_v: Variant in (grp["nodes"] as Array):
			var sp: SkillPickup = nd_v as SkillPickup
			if is_instance_valid(sp):
				items.append({
					"icon": str(sp.option.get("icon", "✨")),
					"name": str(sp.option.get("name", "สกิล")),
					"lv": "EVO" if bool(sp.option.get("isEvo", false)) else ("RELIC" if str(sp.option.get("kind", "")) == "relic" else ("Lv." + str(int(sp.option.get("nextLv", 1))))),
				})
		if not items.is_empty():
			var pl: Dictionary = GameState.get_player(p_idx)
			out.append({
				"playerIdx": p_idx,
				"source": str(grp.get("source", "levelup")),
				"rerollsLeft": int(pl.get("rerolls_left", 0)),
				"items": items,
			})
	GameState.active_skill_drops_hud = out

# ── Off-Screen Radar Edge Pointers (RadarLayer) ──
func _update_radar_pointers() -> void:
	var vp: Viewport = get_viewport()
	if vp == null:
		return
	var vp_size: Vector2 = vp.get_visible_rect().size
	if vp_size.x < 10.0 or vp_size.y < 10.0:
		return
	var half_vp: Vector2 = vp_size * 0.5
	var cam_pos: Vector2 = cam.get_screen_center_position()
	var z: float = maxf(0.25, cam.zoom.x)
	var margin_x: float = 28.0
	var margin_y: float = 42.0

	var targets: Array[Dictionary] = []
	for o: MathOrb in _orbs:
		if is_instance_valid(o) and not o.consumed:
			targets.append({"pos": o.global_position, "col": Color("#facc15"), "txt": str(o.value)})
	for grp_v: Variant in _active_skill_groups.values():
		var grp: Dictionary = grp_v as Dictionary
		for nd_v: Variant in (grp["nodes"] as Array):
			var sp: SkillPickup = nd_v as SkillPickup
			if is_instance_valid(sp):
				targets.append({"pos": sp.global_position, "col": Color("#4ade80"), "txt": "สกิล"})
				break
	for e: ArenaEnemy in _enemies:
		if is_instance_valid(e) and e.alive and e.is_boss:
			targets.append({"pos": e.global_position, "col": Color("#ef4444"), "txt": "BOSS"})
			break
	if is_instance_valid(_active_chest):
		targets.append({"pos": _active_chest.global_position, "col": Color("#fde047"), "txt": "หีบ"})
	if not _active_shrine.is_empty():
		targets.append({"pos": _active_shrine["pos"] as Vector2, "col": Color("#c084fc"), "txt": "เสา"})

	var cursor: int = 0
	for t: Dictionary in targets:
		if cursor >= _radar_nodes.size():
			break
		var world_p: Vector2 = t["pos"] as Vector2
		var scr: Vector2 = (world_p - cam_pos) * z + half_vp
		var inside: bool = scr.x >= 18.0 and scr.x <= vp_size.x - 18.0 and scr.y >= 32.0 and scr.y <= vp_size.y - 24.0
		if inside:
			continue
		var dir: Vector2 = (scr - half_vp)
		if dir.length_squared() < 1.0:
			continue
		var dn: Vector2 = dir.normalized()
		var max_dx: float = maxf(20.0, half_vp.x - margin_x)
		var max_dy: float = maxf(20.0, half_vp.y - margin_y)
		var tx: float = max_dx / maxf(0.001, absf(dn.x))
		var ty: float = max_dy / maxf(0.001, absf(dn.y))
		var edge_p: Vector2 = half_vp + dn * minf(tx, ty)

		var slot: Dictionary = _radar_nodes[cursor]
		cursor += 1
		var rc: Control = slot["root"] as Control
		var arrow: Polygon2D = slot["arrow"] as Polygon2D
		var lbl: Label = slot["lbl"] as Label
		rc.position = edge_p
		rc.visible = true
		arrow.rotation = dn.angle()
		arrow.color = t["col"] as Color
		lbl.text = str(t["txt"])
		lbl.add_theme_color_override("font_color", t["col"] as Color)

	for rest: int in range(cursor, _radar_nodes.size()):
		var rc2: Control = _radar_nodes[rest]["root"] as Control
		if is_instance_valid(rc2):
			rc2.visible = false

# ── Math Question Countdown Timer (No Answer = Wrong!) ──
func _update_math_timer(delta: float) -> void:
	if _active_q.is_empty():
		GameState.math_time_left = 0.0
		GameState.math_time_max = 0.0
		return
	GameState.math_time_left = maxf(0.0, GameState.math_time_left - delta)
	var ratio: float = GameState.math_time_left / maxf(0.1, GameState.math_time_max)
	for o: MathOrb in _orbs:
		if is_instance_valid(o) and not o.consumed:
			o.set_time_ratio(ratio)
	if GameState.math_time_left <= 3.6 and GameState.math_time_left > 0.0:
		var ceil_sec: int = int(ceil(GameState.math_time_left))
		if ceil_sec != _math_last_tick_sec:
			_math_last_tick_sec = ceil_sec
			AudioSynth.play_sfx("clock_tick", 0.0)
	if GameState.math_time_left <= 0.0:
		var q_copy: Dictionary = _active_q.duplicate(true)
		_clear_active_math_orbs(true)
		_resolve_math_wrong(0, q_copy, -1, true)

func _clear_active_math_orbs(burst_red: bool = false) -> void:
	_active_q = {}
	GameState.math_time_left = 0.0
	GameState.math_time_max = 0.0
	for o: MathOrb in _orbs:
		if is_instance_valid(o):
			if burst_red:
				_pool.spawn_burst(o.global_position, Color("#ef4444"), 10)
			o.queue_free()
	_orbs.clear()
	GameState.question_updated.emit({})

func _update_biome_mechanics(delta: float) -> void:
	if GameState.map_id == "crystal_forest":
		for i: int in range(_heroes.size()):
			var h: MathHero = _heroes[i]
			if not is_instance_valid(h) or not h.is_alive_active():
				continue
			if float(GameState.players[i]["speed_boost_timer"]) <= 0.2:
				var cell: Vector2i = floor_layer.local_to_map(floor_layer.to_local(h.global_position))
				var td: TileData = floor_layer.get_cell_tile_data(cell)
				if td != null and bool(td.get_custom_data("speed_boost")):
					GameState.players[i]["speed_boost_timer"] = 2.2
					AudioSynth.play_sfx("speed_pad")
					_pool.spawn_burst(h.global_position, Color("#22d3ee"), 8)
					_pool.spawn_popup(h.global_position + Vector2(0, -18), "SPEED +45%!", Color("#22d3ee"))
					_atmosphere.pulse_biome_event("speed_pad", h.global_position)
	elif GameState.map_id == "clockwork_glacier":
		for i2: int in range(_heroes.size()):
			var h2: MathHero = _heroes[i2]
			if not is_instance_valid(h2) or not h2.is_alive_active():
				continue
			if float(GameState.players[i2]["speed_boost_timer"]) <= 0.2:
				var cell2: Vector2i = floor_layer.local_to_map(floor_layer.to_local(h2.global_position))
				var td2: TileData = floor_layer.get_cell_tile_data(cell2)
				if td2 != null and bool(td2.get_custom_data("ice_slide")):
					GameState.players[i2]["speed_boost_timer"] = 1.6
					AudioSynth.play_sfx("speed_pad", 0.14)
					_pool.spawn_popup(h2.global_position + Vector2(0, -18), "ICE GLIDE!", Color("#7dd3fc"))
		_hazard_cd -= delta
		if _hazard_cd <= 0.0:
			_hazard_cd = 6.2
			var base_g: Vector2 = _get_focus_center()
			var p_g := base_g + Vector2(GameState.wave_rng.randf_range(-110.0, 110.0), GameState.wave_rng.randf_range(-110.0, 110.0))
			p_g = _find_walkable_pos(p_g, base_g)
			_trigger_telegraphed_hazard(p_g, 46.0, 1.05, 10.0, "คลื่นน้ำแข็งนาฬิกา", true)
			_atmosphere.pulse_biome_event("frost_pulse", p_g)
	elif GameState.map_id == "lava_citadel":
		_hazard_cd -= delta
		if _hazard_cd <= 0.0:
			_hazard_cd = 5.2
			var base_p: Vector2 = _get_focus_center()
			var vent_pos := base_p + Vector2(GameState.wave_rng.randf_range(-100.0, 100.0), GameState.wave_rng.randf_range(-100.0, 100.0))
			vent_pos = _find_walkable_pos(vent_pos, base_p)
			_trigger_telegraphed_hazard(vent_pos, 42.0, 1.0, 12.0, "ลาวาปะทุ", false)
			_atmosphere.pulse_biome_event("lava_vent", vent_pos)

func _update_wave_and_boss_pacing(delta: float) -> void:
	# Boss Rush Mode: sequential 4-boss gauntlet with light escort waves!
	if GameState.is_boss_rush_mode():
		var has_boss: bool = false
		for e: ArenaEnemy in _enemies:
			if is_instance_valid(e) and e.alive and e.is_boss:
				has_boss = true
				break
		if not has_boss:
			_boss_rush_cd -= delta
			if _boss_rush_cd <= 0.0:
				var boss_ids: Array[String] = ["boss_slime_king", "boss_divisor_warlord", "boss_equation_dragon", "boss_infinity_warden"]
				if GameState.boss_rush_stage < boss_ids.size():
					var bid: String = boss_ids[GameState.boss_rush_stage]
					var bcfg: Dictionary = ContentRegistry.get_boss(bid)
					GameState.act_index = mini(2, GameState.boss_rush_stage)
					AudioSynth.play_sfx("boss")
					AudioSynth.start_bgm("boss")
					GameState.toast_requested.emit("⚔️ บอสรัช %d/4: %s ปรากฏตัว!" % [GameState.boss_rush_stage + 1, str(bcfg.get("name", bid))], "bad", "")
					_spawn_boss(bid, GameState.boss_rush_stage, 0.80)
					_boss_rush_cd = 3.5
		_wave_dir.spawn_acc += delta
		if _wave_dir.spawn_acc >= 2.2 and _enemies.size() < 18:
			_wave_dir.spawn_acc = 0.0
			var mid_br: String = _wave_dir.pick_monster_id(GameState.act_index + 1, GameState.wave_rng)
			_spawn_enemy_at(mid_br, _find_ring_pos(270.0), 0.9 * GameState.get_wrong_penalty_hp_mult(), 1.0, "")
		return

	# Normal / Coop / Online / Endless act advancement
	for a: int in range(GameState.ACTS.size() - 1, -1, -1):
		var act_d: Dictionary = GameState.ACTS[a]
		if GameState.elapsed >= float(act_d["start"]):
			if GameState.act_index != a:
				GameState.act_index = a
				GameState.toast_requested.emit("🔥 เข้าสู่ " + str(act_d["name"]), "info", "")
			break

	var cur_act: Dictionary = GameState.ACTS[GameState.act_index]
	if not _bosses_spawned.has(cur_act["id"]) and GameState.elapsed >= float(cur_act["boss_at"]):
		_bosses_spawned[cur_act["id"]] = true
		AudioSynth.play_sfx("boss")
		AudioSynth.start_bgm("boss")
		GameState.toast_requested.emit("⚠️ " + str(cur_act["boss_name"]) + " ปรากฏตัว!", "bad", "")
		_spawn_boss(str(cur_act["boss_id"]), GameState.act_index, 1.0)

	# Endless Mode recurring Infinity Warden every 60s after 180s
	if GameState.is_endless_mode() and GameState.elapsed >= _wave_dir.next_endless_boss_at:
		_wave_dir.endless_loop += 1
		GameState.endless_loop = _wave_dir.endless_loop
		_wave_dir.next_endless_boss_at += 60.0
		AudioSynth.play_sfx("boss")
		AudioSynth.start_bgm("boss")
		var b_name: String = "∞ มหาเทพอนันต์ (รอบ %d)" % _wave_dir.endless_loop
		GameState.toast_requested.emit("🌌 " + b_name + " ปรากฏตัว!", "bad", "")
		_spawn_boss("boss_infinity_warden", 3, pow(1.28, float(_wave_dir.endless_loop - 1)), b_name)

	# Dynamic Arena Events (Shrines / Golden Abacus / Swarm Eclipse)
	_wave_dir.event_acc -= delta
	if _wave_dir.event_acc <= 0.0 and _active_shrine.is_empty():
		_wave_dir.event_acc = 32.0
		var ev: Dictionary = _wave_dir.pick_next_event(GameState.elapsed, GameState.wave_rng)
		if not ev.is_empty():
			_trigger_arena_event(ev)

	# Formation-based 24-monster Wave Spawner
	var sc: Dictionary = _wave_dir.get_scaling_multipliers(GameState.elapsed, GameState.act_index, GameState.mode, GameState.wrong_penalty_tier)
	_wave_dir.spawn_acc += delta
	if _wave_dir.spawn_acc >= float(sc["spawn_rate"]):
		_wave_dir.spawn_acc = 0.0
		_wave_dir.wave_count += 1
		var max_mobs: int = 96 if GameState.mode == "coop_team" else 72
		var burst: int = (2 if GameState.act_index == 0 else 3) + (1 if GameState.mode == "coop_team" else 0)
		var formation: String = WaveDirector.FORMATIONS[_wave_dir.wave_count % WaveDirector.FORMATIONS.size()]
		var positions: Array[Vector2] = _wave_dir.build_formation_positions(formation, _get_focus_center(), burst, GameState.ARENA_PX, GameState.wave_rng)
		var hp_m: float = float(sc["hp_mult"])
		var spd_m: float = float(sc["spd_mult"])
		for pos: Vector2 in positions:
			if _enemies.size() >= max_mobs:
				break
			var mid: String = _wave_dir.pick_monster_id(GameState.act_index + 1, GameState.wave_rng)
			var aff: String = _wave_dir.pick_affix_id(GameState.elapsed, GameState.wave_rng)
			if mid == "polarity_twin":
				_twin_seq += 1
				var e_a: ArenaEnemy = _spawn_enemy_at(mid, pos, hp_m, spd_m, aff)
				var e_b: ArenaEnemy = _spawn_enemy_at(mid, _find_walkable_pos(pos + Vector2(24, 0), _get_focus_center()), hp_m, spd_m, "")
				e_a.twin_group_id = _twin_seq
				e_b.twin_group_id = _twin_seq
			else:
				_spawn_enemy_at(mid, pos, hp_m, spd_m, aff)

func _trigger_arena_event(ev: Dictionary) -> void:
	var eid: String = str(ev.get("id", ""))
	var center: Vector2 = _get_focus_center()
	match eid:
		"treasure_sprint":
			var pos: Vector2 = _find_ring_pos(220.0)
			_spawn_enemy_at("golden_abacus", pos, 1.0 + float(GameState.act_index) * 0.4, 1.0, "")
			AudioSynth.play_sfx("relic_pickup")
			GameState.toast_requested.emit("🧮 ลูกคิดทองคำปรากฏตัว! ไล่ตีให้ทันภายใน 15 วิเพื่อรับ Relic!", "info", "")
		"swarm_eclipse":
			var pts: Array[Vector2] = _wave_dir.build_formation_positions("ring_surround", center, 10, GameState.ARENA_PX, GameState.wave_rng)
			var sc: Dictionary = _wave_dir.get_scaling_multipliers(GameState.elapsed, GameState.act_index, GameState.mode, GameState.wrong_penalty_tier)
			for p_pt: Vector2 in pts:
				if _enemies.size() < 86:
					_spawn_enemy_at("orbit_spinner" if GameState.act_index == 0 else "bat", p_pt, float(sc["hp_mult"]), float(sc["spd_mult"]), "")
			AudioSynth.play_sfx("lava_warn")
			GameState.toast_requested.emit("🦇 คลื่นฝูงมืดล้อมวง! เตรียมชนลูกแก้วคณิตล้างกระดาน!", "bad", "")
		"wisdom_obelisk", "cursed_altar":
			var ang: float = GameState.wave_rng.randf() * TAU
			var s_pos: Vector2 = _find_walkable_pos(center + Vector2(cos(ang), sin(ang)) * 165.0, center)
			var rad: float = float(ev.get("radius", 60.0))
			var sp := Sprite2D.new()
			sp.texture = PixelArt.get_tex("shrine_obelisk" if eid == "wisdom_obelisk" else "shrine_altar")
			sp.position = s_pos
			world_root.add_child(sp)
			var ring := Polygon2D.new()
			var rpts := PackedVector2Array()
			for k: int in range(24):
				var a: float = float(k) * (TAU / 24.0)
				rpts.append(Vector2(cos(a), sin(a)) * rad)
			ring.polygon = rpts
			ring.color = Color(0.22, 0.74, 0.97, 0.24) if eid == "wisdom_obelisk" else Color(0.96, 0.25, 0.25, 0.26)
			ring.position = s_pos
			ring.z_index = -1
			world_root.add_child(ring)
			_active_shrine = {
				"id": eid, "name": str(ev.get("name", "เสาศิลา")), "icon": str(ev.get("icon", "🏛️")),
				"node": sp, "ring": ring, "pos": s_pos, "rad": rad,
				"prog": 0.0, "need": float(ev.get("duration_sec", 6.0)), "life": 28.0,
				"score": int(ev.get("reward_score", 220))
			}
			GameState.toast_requested.emit("%s %s ปรากฏในสนาม! %s" % [str(ev.get("icon", "")), str(ev.get("name", "")), str(ev.get("desc", ""))], "info", "")

func _update_arena_shrine(delta: float) -> void:
	if _active_shrine.is_empty():
		GameState.shrine_info = {}
		return
	var sp: Sprite2D = _active_shrine["node"] as Sprite2D
	var ring: Polygon2D = _active_shrine["ring"] as Polygon2D
	_active_shrine["life"] = float(_active_shrine["life"]) - delta
	var s_pos: Vector2 = _active_shrine["pos"] as Vector2
	var rad: float = float(_active_shrine["rad"])
	var eid: String = str(_active_shrine["id"])

	var inside_idx: int = -1
	for i: int in range(_heroes.size()):
		var h: MathHero = _heroes[i]
		if is_instance_valid(h) and h.is_alive_active() and h.global_position.distance_to(s_pos) <= rad:
			inside_idx = i
			break

	if inside_idx >= 0:
		if eid == "cursed_altar":
			_wave_dir.curse_timer = 20.0
			var rel: Dictionary = GameState.grant_relic(inside_idx)
			var ms: Dictionary = GameState.grant_mastery_shard(inside_idx)
			GameState.add_score(inside_idx, int(_active_shrine["score"]))
			AudioSynth.play_sfx("shrine_done")
			_pool.spawn_pillar(s_pos, Color("#f43f5e"), 1.8, 0.44)
			_pool.spawn_ring(s_pos, 110.0, Color("#f43f5e"))
			GameState.toast_requested.emit("🔥 รับคำสาปสำเร็จ! ได้ %s %s + %s (+400)" % [str(rel.get("icon", "💎")), str(rel.get("name", "")), str(ms.get("label", ""))], "good", "")
			_clear_active_shrine()
			return
		else:
			_active_shrine["prog"] = float(_active_shrine["prog"]) + delta
			if float(_active_shrine["prog"]) >= float(_active_shrine["need"]):
				var rel2: Dictionary = GameState.grant_relic(inside_idx)
				GameState.add_score(inside_idx, int(_active_shrine["score"]))
				AudioSynth.play_sfx("shrine_done")
				_pool.spawn_pillar(s_pos, Color("#38bdf8"), 1.8, 0.44)
				_pool.spawn_ring(s_pos, 110.0, Color("#38bdf8"))
				GameState.toast_requested.emit("🏛️ ปลดผนึกเสาปัญญา! ได้ %s %s (+220)" % [str(rel2.get("icon", "💎")), str(rel2.get("name", ""))], "good", "")
				_clear_active_shrine()
				return

	if float(_active_shrine["life"]) <= 0.0:
		_clear_active_shrine()
		return

	if is_instance_valid(sp):
		sp.position.y = s_pos.y + sin(GameState.elapsed * 4.0) * 2.5
	if is_instance_valid(ring):
		ring.modulate.a = 0.75 + sin(GameState.elapsed * 6.0) * 0.25
	GameState.shrine_info = {
		"id": eid,
		"name": str(_active_shrine["name"]),
		"icon": str(_active_shrine["icon"]),
		"progress": clampf(float(_active_shrine["prog"]) / maxf(0.1, float(_active_shrine["need"])), 0.0, 1.0),
		"x": s_pos.x,
		"y": s_pos.y,
	}

func _clear_active_shrine() -> void:
	if _active_shrine.has("node") and is_instance_valid(_active_shrine["node"]):
		(_active_shrine["node"] as Node).queue_free()
	if _active_shrine.has("ring") and is_instance_valid(_active_shrine["ring"]):
		(_active_shrine["ring"] as Node).queue_free()
	_active_shrine = {}
	GameState.shrine_info = {}

func _update_ground_patches(delta: float) -> void:
	for i: int in range(_ground_patches.size() - 1, -1, -1):
		var fp: Dictionary = _ground_patches[i]
		var poly: Polygon2D = fp["node"] as Polygon2D
		if not is_instance_valid(poly):
			_ground_patches.remove_at(i)
			continue
		fp["life"] = float(fp["life"]) - delta
		var pos: Vector2 = fp["pos"] as Vector2
		var rad: float = float(fp["rad"])
		var is_grav: bool = str(fp.get("kind", "frost")) == "gravity_well"
		if is_grav:
			poly.rotation += delta * 2.2
		for h_idx: int in range(_heroes.size()):
			var h: MathHero = _heroes[h_idx]
			if is_instance_valid(h) and h.is_alive_active():
				var d_vec: Vector2 = pos - h.global_position
				var dist: float = d_vec.length()
				if dist <= rad:
					GameState.players[h_idx]["slow_debuff_timer"] = maxf(float(GameState.players[h_idx]["slow_debuff_timer"]), 0.35)
					if is_grav and dist > 8.0:
						h.global_position += (d_vec / dist) * 52.0 * delta
		if float(fp["life"]) <= 0.6:
			poly.modulate.a = clampf(float(fp["life"]) / 0.6, 0.0, 1.0)
		if float(fp["life"]) <= 0.0:
			poly.queue_free()
			_ground_patches.remove_at(i)

func _update_coop_revive(delta: float) -> void:
	for downed_idx: int in range(2):
		var dp: Dictionary = GameState.players[downed_idx]
		if not bool(dp["downed"]):
			continue
		var helper_idx: int = 1 - downed_idx
		var dh: MathHero = _heroes[downed_idx]
		var hh: MathHero = _heroes[helper_idx]
		if not is_instance_valid(dh) or not is_instance_valid(hh) or not hh.is_alive_active():
			continue
		if hh.global_position.distance_to(dh.global_position) <= MathHero.REVIVE_RADIUS + 10.0:
			var speed_sec: float = 1.25 if hh.hero_id == "alchemist" else 2.5
			dp["revive_progress"] = float(dp["revive_progress"]) + delta / speed_sec
			if float(dp["revive_progress"]) >= 1.0:
				_revive_player(downed_idx)
		else:
			dp["revive_progress"] = maxf(0.0, float(dp["revive_progress"]) - delta * 0.25)

func _revive_player(idx: int) -> void:
	var p: Dictionary = GameState.players[idx]
	p["downed"] = false
	p["revive_progress"] = 0.0
	p["hp"] = float(p["max_hp"]) * 0.5
	if idx < _heroes.size() and is_instance_valid(_heroes[idx]):
		_heroes[idx].invuln_timer = 2.0
		_pool.spawn_pillar(_heroes[idx].global_position, Color("#4ade80"), 1.6, 0.40)
		_pool.spawn_ring(_heroes[idx].global_position, 72.0, Color("#4ade80"))
		_pool.spawn_popup(_heroes[idx].global_position + Vector2(0, -24), "ชุบชีวิต P%d!" % [idx + 1], Color("#4ade80"))
	AudioSynth.play_sfx("revive", 0.02)
	GameState.toast_requested.emit("💚 ชุบชีวิต P%d กลับมาลุยต่อ (50%% HP)!" % [idx + 1], "good", "")

func _on_hero_dashed(player_idx: int, from_pos: Vector2) -> void:
	var p: Dictionary = GameState.get_player(player_idx)
	var hid: String = str(p["hero_id"])
	if hid == "chronomancer" or GameState.has_relic(player_idx, "frost_hourglass"):
		var df_lv: int = GameState.get_mastery_node_lv(player_idx, "deep_freeze")
		var slow_mult: float = 0.35 if df_lv >= 1 else 0.50
		var slow_dur: float = 3.5 if df_lv >= 1 else 2.5
		AudioSynth.play_sfx("time_slow")
		_pool.spawn_ring(from_pos, 145.0, Color("#818cf8"))
		for e: ArenaEnemy in _enemies:
			if is_instance_valid(e) and e.alive and e.global_position.distance_to(from_pos) <= 145.0:
				e.apply_slow(slow_dur, slow_mult)
		_pool.spawn_popup(from_pos + Vector2(0, -20), "TIME SLOW!", Color("#a5b4fc"))
	if hid == "ranger":
		var dv_lv: int = GameState.get_mastery_node_lv(player_idx, "dash_volley")
		if dv_lv >= 1:
			var count: int = 4 + dv_lv * 2
			var dmg: float = 28.0 * GameState.get_damage_mult(player_idx, "signature")
			for i: int in range(count):
				_weapons.spawn_arrow(player_idx, from_pos, float(i) * (TAU / float(count)), dmg, 2, false)
			AudioSynth.play_sfx("bow_shot")

func _sync_boss_and_minimap() -> void:
	var active_boss: ArenaEnemy = null
	for e: ArenaEnemy in _enemies:
		if is_instance_valid(e) and e.alive and e.is_boss:
			active_boss = e
			break
	if active_boss:
		GameState.boss_info = {
			"id": active_boss.enemy_type,
			"name": active_boss.display_name,
			"hp": int(ceil(active_boss.hp)),
			"maxHp": int(ceil(active_boss.max_hp)),
			"barrier": int(ceil(active_boss.boss_barrier)),
			"phase": active_boss.boss_phase,
			"shield": active_boss.boss_shield_active,
			"shieldCharges": active_boss.boss_shield_charges,
			"vulnerableSec": active_boss.boss_vulnerable_timer,
		}
	else:
		GameState.boss_info = {}

	var orb_pts: Array = []
	for o: MathOrb in _orbs:
		if is_instance_valid(o) and not o.consumed:
			orb_pts.append({"x": o.global_position.x, "y": o.global_position.y})
	var skill_pts: Array = []
	for grp_v: Variant in _active_skill_groups.values():
		var grp: Dictionary = grp_v as Dictionary
		for nd_v: Variant in (grp["nodes"] as Array):
			var sp: SkillPickup = nd_v as SkillPickup
			if is_instance_valid(sp):
				skill_pts.append({"x": sp.global_position.x, "y": sp.global_position.y})
	var h0: Vector2 = _heroes[0].global_position if not _heroes.is_empty() and is_instance_valid(_heroes[0]) else Vector2(960, 960)
	var h2: Variant = {"x": _heroes[1].global_position.x, "y": _heroes[1].global_position.y} if _heroes.size() > 1 and is_instance_valid(_heroes[1]) else null
	GameState.minimap_info = {
		"arena": GameState.ARENA_PX,
		"hx": h0.x,
		"hy": h0.y,
		"p2": h2,
		"orbs": orb_pts,
		"skills": skill_pts,
		"boss": {"x": active_boss.global_position.x, "y": active_boss.global_position.y} if active_boss else null,
		"chest": {"x": _active_chest.global_position.x, "y": _active_chest.global_position.y} if is_instance_valid(_active_chest) else null,
		"shrine": {"x": float(GameState.shrine_info["x"]), "y": float(GameState.shrine_info["y"])} if not GameState.shrine_info.is_empty() else null,
	}

func _trigger_telegraphed_hazard(at: Vector2, rad: float, warn_sec: float, dmg: float, label: String, is_frost: bool = false) -> void:
	AudioSynth.play_sfx("lava_warn")
	var warn := Polygon2D.new()
	var pts := PackedVector2Array()
	for k: int in range(20):
		var a: float = float(k) * (TAU / 20.0)
		pts.append(Vector2(cos(a), sin(a)) * rad)
	warn.polygon = pts
	warn.color = Color(0.22, 0.74, 0.97, 0.30) if is_frost else Color(0.94, 0.27, 0.27, 0.30)
	warn.position = at
	warn.z_index = -1
	world_root.add_child(warn)
	var tw: Tween = warn.create_tween()
	tw.tween_property(warn, "color:a", 0.65, warn_sec)
	tw.chain().tween_callback(func() -> void:
		if is_instance_valid(warn):
			warn.queue_free()
		if not GameState.is_active or GameState.is_ended:
			return
		AudioSynth.play_sfx("lava_boom")
		_pool.spawn_ring(at, rad, Color("#38bdf8") if is_frost else Color("#f97316"))
		_pool.spawn_burst(at, Color("#7dd3fc") if is_frost else Color("#fb923c"), 12)
		for i: int in range(_heroes.size()):
			var h: MathHero = _heroes[i]
			if is_instance_valid(h) and h.is_alive_active() and h.global_position.distance_to(at) <= rad + 8.0:
				h.trigger_hurt(dmg, label)
				if is_frost:
					GameState.players[i]["slow_debuff_timer"] = maxf(float(GameState.players[i]["slow_debuff_timer"]), 1.8)
	)

func _spawn_enemy_shot(origin: Vector2, dir: Vector2, speed: float, dmg: float, col: Color, src_name: String) -> void:
	var sp := Sprite2D.new()
	sp.texture = PixelArt.get_tex("boss_shot")
	sp.modulate = col
	sp.position = origin
	sp.z_index = 10
	world_root.add_child(sp)
	_enemy_shots.append({"node": sp, "vel": dir.normalized() * speed, "life": 2.6, "dmg": dmg, "src": src_name})

func _on_boss_phase_shifted(boss: ArenaEnemy) -> void:
	AudioSynth.play_sfx("phase_shift")
	KampaiJuice.add_trauma(0.45)
	KampaiJuice.request_flash(Color("#38bdf8"), 0.14)
	_pool.spawn_pillar(boss.global_position, Color("#38bdf8"), 2.2, 0.45)
	_pool.spawn_ring(boss.global_position, 145.0, Color("#38bdf8"))
	var ch_txt: String = " (%d ชั้น)" % boss.boss_shield_charges if boss.boss_shield_charges > 1 else ""
	_pool.spawn_popup(boss.global_position + Vector2(0, -32), "PHASE 2 · เกราะสมการ%s!" % ch_txt, Color("#38bdf8"), 0.9)
	GameState.toast_requested.emit("🛡️ %s เข้าสู่เฟส 2 กางเกราะสมการ%s! ชนลูกแก้วคำตอบถูกเพื่อทำลายโล่!" % [boss.display_name, ch_txt], "bad", "")
	if _active_q.is_empty():
		_math_cd = minf(_math_cd, 0.35)

func _on_boss_attack(boss: ArenaEnemy, target_pos: Vector2, pattern: String) -> void:
	if not is_instance_valid(boss) or not boss.alive:
		return
	var base_a: float = (target_pos - boss.global_position).angle()
	match pattern:
		"slam_ring":
			_trigger_telegraphed_hazard(target_pos, 54.0, 0.85, 14.0, boss.display_name)
		"triple_slam":
			for k: int in range(3):
				var off := Vector2.ZERO if k == 0 else Vector2(GameState.wave_rng.randf_range(-65.0, 65.0), GameState.wave_rng.randf_range(-65.0, 65.0))
				_trigger_telegraphed_hazard(_find_walkable_pos(target_pos + off, boss.global_position), 46.0, 0.90 + float(k) * 0.15, 14.0, boss.display_name)
		"summon_mitosis":
			_on_enemy_summon(boss, "mitosis_slime", 2, boss.global_position, 0.75)
		"summon_knights":
			_on_enemy_summon(boss, "knight", 2, boss.global_position, 0.65)
		"lance_charge":
			for i: int in range(3):
				var sp_a: float = base_a + (float(i) - 1.0) * 0.16
				_spawn_enemy_shot(boss.global_position, Vector2.RIGHT.rotated(sp_a), 215.0, 14.0, Color("#fb7185"), boss.display_name)
		"flame_cone":
			for i2: int in range(5):
				var sp_a2: float = base_a + (float(i2) - 2.0) * 0.22
				_spawn_enemy_shot(boss.global_position, Vector2.RIGHT.rotated(sp_a2), 175.0, 14.0, Color("#fb923c"), boss.display_name)
		"cross_laser":
			for i3: int in range(4):
				var a3: float = float(i3) * (PI * 0.5)
				for step_s: int in range(2):
					_spawn_enemy_shot(boss.global_position, Vector2.RIGHT.rotated(a3), 165.0 + float(step_s) * 55.0, 14.0, Color("#22d3ee"), boss.display_name)
		"mortar_rain":
			for _m: int in range(3):
				var m_off := Vector2(GameState.wave_rng.randf_range(-90.0, 90.0), GameState.wave_rng.randf_range(-90.0, 90.0))
				_trigger_telegraphed_hazard(_find_walkable_pos(target_pos + m_off, boss.global_position), 42.0, 0.95, 13.0, boss.display_name)
		_:
			var count: int = 8 if (pattern == "spiral_8") else (6 if pattern == "radial_6" else 4)
			_pool.spawn_ring(boss.global_position, 44.0, Color("#ef4444"))
			for i4: int in range(count):
				var ang: float = base_a + float(i4) * (TAU / float(count))
				_spawn_enemy_shot(boss.global_position, Vector2.RIGHT.rotated(ang), 150.0, 13.0, Color("#ef4444"), boss.display_name)

func _on_enemy_shot(en: ArenaEnemy, origin: Vector2, dir: Vector2, speed: float, dmg: float, col: Color) -> void:
	_spawn_enemy_shot(origin, dir, speed, dmg, col, en.display_name if is_instance_valid(en) else "มอนสเตอร์")

func _on_enemy_hazard(en: ArenaEnemy, pos: Vector2, rad: float, warn_sec: float, dmg: float, kind: String) -> void:
	if kind == "blink_fx":
		_pool.spawn_ring(pos, 32.0, Color("#e879f9"), 0.28, false)
		return
	if kind == "frost_patch" or kind == "gravity_well":
		if _ground_patches.size() >= 16:
			return
		var poly := Polygon2D.new()
		var pts := PackedVector2Array()
		var sides: int = 6 if kind == "gravity_well" else 14
		for k: int in range(sides):
			var a: float = float(k) * (TAU / float(sides))
			pts.append(Vector2(cos(a), sin(a)) * rad)
		poly.polygon = pts
		poly.color = Color(0.55, 0.36, 0.96, 0.32) if kind == "gravity_well" else Color(0.40, 0.90, 0.98, 0.28)
		poly.position = pos
		poly.z_index = -1
		world_root.add_child(poly)
		_ground_patches.append({"node": poly, "pos": pos, "rad": rad, "life": warn_sec, "kind": kind})
		return
	_trigger_telegraphed_hazard(pos, rad, warn_sec, dmg, en.display_name if is_instance_valid(en) else "มอนสเตอร์", false)

func _on_enemy_summon(_en: ArenaEnemy, monster_id: String, count: int, origin: Vector2, hp_scale: float) -> void:
	var sc: Dictionary = _wave_dir.get_scaling_multipliers(GameState.elapsed, GameState.act_index, GameState.mode, GameState.wrong_penalty_tier)
	for i: int in range(count):
		if _enemies.size() >= 92:
			break
		var ang: float = float(i) * (TAU / float(maxi(1, count)))
		var p_pos: Vector2 = _find_walkable_pos(origin + Vector2(cos(ang), sin(ang)) * 22.0, origin)
		_spawn_enemy_at(monster_id, p_pos, float(sc["hp_mult"]) * hp_scale, float(sc["spd_mult"]), "")

func _on_enemy_heal_pulse(_en: ArenaEnemy, origin: Vector2, rad: float, pct: float) -> void:
	AudioSynth.play_sfx("priest_heal")
	_pool.spawn_ring(origin, rad, Color("#4ade80"))
	for other: ArenaEnemy in _enemies:
		if is_instance_valid(other) and other.alive and not other.is_boss and other.global_position.distance_to(origin) <= rad:
			var amt: float = other.heal_percent(pct)
			if amt > 0.0:
				_pool.spawn_popup(other.global_position + Vector2(0, -14), "+%d" % int(amt), Color("#4ade80"))

func _on_beacon_buff(en: ArenaEnemy, origin: Vector2, rad: float, dur: float, dmg_red: float) -> void:
	_pool.spawn_ring(origin, rad, Color("#60a5fa"), 0.36, false)
	for other: ArenaEnemy in _enemies:
		if is_instance_valid(other) and other.alive and other != en and not other.is_boss and other.global_position.distance_to(origin) <= rad:
			other.apply_beacon_shield(dur, dmg_red)

func _on_bomber_exploded(en: ArenaEnemy, origin: Vector2, rad: float, hero_dmg: float, friendly_dmg: float) -> void:
	_enemies.erase(en)
	AudioSynth.play_sfx("imp_boom")
	KampaiJuice.add_trauma(0.28)
	_pool.spawn_ring(origin, rad, Color("#fb923c"))
	_pool.spawn_burst(origin, Color("#facc15"), 14)
	for h: MathHero in _heroes:
		if is_instance_valid(h) and h.is_alive_active() and h.global_position.distance_to(origin) <= rad + 8.0:
			h.trigger_hurt(hero_dmg, "อิมพ์ระเบิดศูนย์")
	for other: ArenaEnemy in _enemies.duplicate():
		if is_instance_valid(other) and other.alive and other.global_position.distance_to(origin) <= rad + other.hit_radius:
			_weapons.deal_hit(0, "math_bomb", other, friendly_dmg, origin, Color("#fb923c"), {"ignores_shield": true})

func _on_vortex_pulse(_en: ArenaEnemy, origin: Vector2, rad: float) -> void:
	_pool.spawn_ring(origin, rad, Color("#a855f7"))
	for h: MathHero in _heroes:
		if is_instance_valid(h) and h.is_alive_active():
			var d: Vector2 = origin - h.global_position
			var dist: float = d.length()
			if dist > 18.0 and dist <= rad:
				h.global_position += (d / dist) * 26.0

func _on_enemy_fled(en: ArenaEnemy) -> void:
	_enemies.erase(en)
	_pool.spawn_burst(en.global_position, Color("#facc15"), 10)
	GameState.toast_requested.emit("💨 ลูกคิดทองคำหนีไปแล้ว! รอบหน้าไล่ให้ทันนะ", "info", "")

func _update_enemy_shots(delta: float) -> void:
	for i: int in range(_enemy_shots.size() - 1, -1, -1):
		var s: Dictionary = _enemy_shots[i]
		var sp: Sprite2D = s["node"]
		if not is_instance_valid(sp):
			_enemy_shots.remove_at(i)
			continue
		sp.position += (s["vel"] as Vector2) * delta
		s["life"] = float(s["life"]) - delta
		for h: MathHero in _heroes:
			if is_instance_valid(h) and h.is_alive_active() and sp.global_position.distance_to(h.global_position) < 15.0:
				h.trigger_hurt(float(s["dmg"]), str(s["src"]))
				s["life"] = 0.0
				break
		if float(s["life"]) <= 0.0:
			sp.queue_free()
			_enemy_shots.remove_at(i)

func _find_ring_pos(dist: float) -> Vector2:
	var center: Vector2 = _get_focus_center()
	var ang: float = GameState.wave_rng.randf() * TAU
	var raw := Vector2(center.x + cos(ang) * dist, center.y + sin(ang) * dist)
	return _find_walkable_pos(raw, center)

func _wire_enemy_signals(en: ArenaEnemy) -> void:
	en.defeated.connect(_on_enemy_defeated)
	en.enemy_shot_requested.connect(_on_enemy_shot)
	en.hazard_requested.connect(_on_enemy_hazard)
	en.summon_requested.connect(_on_enemy_summon)
	en.heal_pulse_requested.connect(_on_enemy_heal_pulse)
	en.beacon_buff_requested.connect(_on_beacon_buff)
	en.bomber_exploded.connect(_on_bomber_exploded)
	en.vortex_pulse_requested.connect(_on_vortex_pulse)
	en.fled_away.connect(_on_enemy_fled)
	if en.is_boss:
		en.boss_attack_requested.connect(_on_boss_attack)
		en.boss_phase_shifted.connect(_on_boss_phase_shifted)

func _spawn_enemy_at(monster_id: String, pos: Vector2, hp_mult: float, spd_mult: float, affix_id: String) -> ArenaEnemy:
	var en := ArenaEnemy.new()
	en.setup(monster_id, hp_mult, spd_mult, false, "", GameState.act_index, affix_id)
	en.target_heroes = _heroes
	en.position = pos
	_wire_enemy_signals(en)
	world_root.add_child(en)
	_enemies.append(en)
	_atmosphere.pulse_biome_event("boss_spawn", en.position)
	return en

func _spawn_boss(boss_id: String, act_idx: int, hp_scale: float = 1.0, custom_name: String = "") -> ArenaEnemy:
	var sc: Dictionary = _wave_dir.get_scaling_multipliers(GameState.elapsed, mini(2, act_idx), GameState.mode, GameState.wrong_penalty_tier)
	var en := ArenaEnemy.new()
	en.setup(boss_id, float(sc["hp_mult"]), float(sc["spd_mult"]), true, custom_name, act_idx, "", hp_scale)
	en.target_heroes = _heroes
	en.position = _find_ring_pos(270.0)
	_wire_enemy_signals(en)
	world_root.add_child(en)
	_enemies.append(en)
	_atmosphere.pulse_biome_event("boss_spawn", en.position)
	return en

func _on_enemy_defeated(en: ArenaEnemy, killer_idx: int) -> void:
	_enemies.erase(en)
	var k_idx: int = clampi(killer_idx, 0, GameState.players.size() - 1)
	var kp: Dictionary = GameState.players[k_idx]
	kp["kills"] = int(kp["kills"]) + 1
	GameState.record_enemy_kill(en.enemy_type)
	GameState.add_score(k_idx, en.score_reward)

	# Polarity Twin enrage on partner death
	if en.twin_group_id > 0:
		for other: ArenaEnemy in _enemies:
			if is_instance_valid(other) and other.alive and other.twin_group_id == en.twin_group_id:
				other.trigger_twin_enrage()
				_pool.spawn_popup(other.global_position + Vector2(0, -18), "TWIN ENRAGE!", Color("#fb7185"))

	# Berserker Blood Thirst + Vampire Fang relic lifesteal
	if str(kp["hero_id"]) == "berserker" and not bool(kp["downed"]):
		var bt_lv: int = GameState.get_mastery_node_lv(k_idx, "blood_thirst")
		var step_kills: int = 8 if bt_lv >= 1 else 15
		if int(kp["kills"]) % step_kills == 0:
			var heal_v: float = 3.0 if bt_lv >= 1 else 2.0
			kp["hp"] = minf(float(kp["max_hp"]), float(kp["hp"]) + heal_v)
			if k_idx < _heroes.size() and is_instance_valid(_heroes[k_idx]):
				_pool.spawn_popup(_heroes[k_idx].global_position + Vector2(0, -18), "+%d HP" % int(heal_v), Color("#fb7185"))
	if GameState.has_relic(k_idx, "vampire_fang") and int(kp["kills"]) % 12 == 0:
		var vf_heal: float = 2.0 * float(GameState.get_relic_count(k_idx, "vampire_fang"))
		kp["hp"] = minf(float(kp["max_hp"]), float(kp["hp"]) + vf_heal)

	AudioSynth.play_sfx("boss_die" if en.is_boss else "enemy_die")
	if en.is_boss:
		AudioSynth.duck_pulse(-6.5, 0.5)
	_pool.spawn_burst(en.global_position, en.burst_color, 20 if en.is_boss else 8)

	# Wrong-Answer Loot Lockout: non-boss monsters drop NOTHING until next correct answer!
	if GameState.loot_locked and not en.is_boss:
		if _nodrop_popup_cd <= 0.0:
			_nodrop_popup_cd = 0.85
			_pool.spawn_popup(en.global_position + Vector2(0, -10), "งดดรอป!", Color("#fca5a5"), 0.55)
	else:
		_maybe_drop_field_item(en)
		var gems_n: int = 7 if en.is_boss else (5 if en.behavior == "treasure_flee" else 1)
		for _i: int in range(gems_n):
			var g := XpGem.new()
			var offset := Vector2((GameState.wave_rng.randf() - 0.5) * 32.0, (GameState.wave_rng.randf() - 0.5) * 32.0) if gems_n > 1 else Vector2.ZERO
			g.setup(int(ceil(float(en.xp_reward) / float(gems_n))), en.is_boss or en.xp_reward >= 25, _heroes)
			g.position = en.global_position + offset
			g.collected.connect(_on_gem_collected)
			g.removed.connect(_on_gem_removed)
			world_root.add_child(g)
			_gems.append(g)

	if en.is_boss:
		GameState.boss_kills += 1
		KampaiJuice.add_trauma(0.55)
		KampaiJuice.hit_stop(0.08, 0.08)
		KampaiJuice.request_flash(Color("#facc15"), 0.14)
		_pool.spawn_pillar(en.global_position, Color("#facc15"), 2.4, 0.50)
		AudioSynth.start_bgm(str(GameState.get_map_cfg()["bgm"]))
		if GameState.is_boss_rush_mode():
			GameState.boss_rush_stage += 1
			if GameState.boss_rush_stage >= 4:
				AudioSynth.stop_bgm(0.4)
				AudioSynth.play_sfx("victory", 0.0)
				GameState.finish_round(true, "🏆 พิชิตบอสรัชครบทั้ง 4 บอส!")
				return
		var chest := BossChest.new()
		chest.position = en.global_position
		chest.opened.connect(_on_boss_chest_opened)
		world_root.add_child(chest)
		_active_chest = chest
		GameState.push_celebration("boss", "👑", "โค่น " + en.display_name + "!", "หีบสมบัติ Relic & Evo ดรอปกลางสนามแล้ว!")
		GameState.toast_requested.emit("👑 โค่น %s สำเร็จ! เดินชนหีบสมบัติเพื่อรับตัวเลือก Relic/Evo กลางสนาม!" % en.display_name, "good", "")

func _on_boss_chest_opened(_chest: BossChest, opener_idx: int) -> void:
	_active_chest = null
	AudioSynth.duck_pulse(-5.5, 0.4)
	AudioSynth.play_sfx("chest")
	GameState.push_celebration("chest", "🎁", "เปิดหีบสมบัติบอส!", "เดินชนเลือก Relic / อาวุธ Evo ลงพื้น (+30 HP)")
	var targets: Array = [0, 1] if GameState.mode == "coop_team" else [clampi(opener_idx, 0, GameState.players.size() - 1)]
	for idx_v: Variant in targets:
		var idx: int = int(idx_v)
		var p: Dictionary = GameState.get_player(idx)
		p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 30.0)
		var score_b: int = int(round(250.0 * (1.0 + float(GameState.get_relic_count(idx, "scholar_lantern")) * 0.25)))
		GameState.add_score(idx, score_b)
		var opts: Array = GameState.build_boss_reward_options(idx)
		_on_skill_drop_requested(idx, opts, "boss_chest")

func _on_gem_collected(amt: int, collector_idx: int) -> void:
	AudioSynth.play_gem(GameState.team_streak)
	GameState.add_xp(collector_idx, amt)

func _on_gem_removed(gem: XpGem) -> void:
	_gems.erase(gem)

func _on_hero_hurt(player_idx: int, source_name: String, raw_dmg: float) -> void:
	var actual: float = GameState.apply_damage_to_player(player_idx, raw_dmg)
	var h: MathHero = _heroes[player_idx] if player_idx < _heroes.size() else null
	if actual == -3.0:
		if is_instance_valid(h):
			_pool.spawn_pillar(h.global_position, Color("#facc15"), 2.0, 0.45)
			_pool.spawn_ring(h.global_position, 140.0, Color("#facc15"))
			_pool.spawn_burst(h.global_position, Color("#fb923c"), 18)
			_pool.spawn_popup(h.global_position + Vector2(0, -28), "PHOENIX REVIVE!", Color("#fde047"))
			for e: ArenaEnemy in _enemies.duplicate():
				if is_instance_valid(e) and e.alive and e.global_position.distance_to(h.global_position) < 140.0:
					e.apply_knockback(e.global_position - h.global_position, 64.0)
		AudioSynth.play_sfx("revive")
		KampaiJuice.request_flash(Color("#facc15"), 0.16)
		GameState.toast_requested.emit("🪶 ขนนกฟีนิกซ์ช่วยชีวิต! ฟื้นฟู 50% HP + ผลักศัตรู!", "good", "")
		return
	if actual == -4.0:
		if is_instance_valid(h):
			_pool.spawn_ring(h.global_position, 50.0, Color("#4ade80"))
			_pool.spawn_popup(h.global_position + Vector2(0, -24), "BARRIER!", Color("#4ade80"))
		AudioSynth.play_sfx("shield_block")
		return
	if actual < 0.0:
		if is_instance_valid(h):
			_pool.spawn_ring(h.global_position, 56.0, Color("#22d3ee") if actual < -1.5 else Color("#38bdf8"))
			_pool.spawn_popup(h.global_position + Vector2(0, -24), "AEGIS!" if actual < -1.5 else "BLOCKED!", Color("#38bdf8"))
			for e2: ArenaEnemy in _enemies:
				if is_instance_valid(e2) and e2.alive and e2.global_position.distance_to(h.global_position) < 72.0:
					e2.apply_knockback(e2.global_position - h.global_position, 38.0)
		AudioSynth.play_sfx("shield_block")
		return
	if actual <= 0.0:
		return

	if is_instance_valid(h) and GameState.has_relic(player_idx, "mirror_shield"):
		var t_dmg: float = 36.0 * float(GameState.get_relic_count(player_idx, "mirror_shield"))
		_pool.spawn_ring(h.global_position, 96.0, Color("#c084fc"))
		for e3: ArenaEnemy in _enemies.duplicate():
			if is_instance_valid(e3) and e3.alive and e3.global_position.distance_to(h.global_position) <= 96.0:
				e3.apply_knockback(e3.global_position - h.global_position, 36.0)
				_weapons.deal_hit(player_idx, "signature", e3, t_dmg, h.global_position, Color("#c084fc"), {"ignores_shield": true})

	KampaiJuice.add_trauma(0.36)
	KampaiJuice.request_flash(Color("#ef4444"), 0.12)
	AudioSynth.play_sfx("hurt")
	if is_instance_valid(h):
		_pool.spawn_popup(h.global_position + Vector2(0, -22), "-%d HP" % int(actual), Color("#f87171"))
	_handle_player_hp_check(player_idx, "ถูก " + source_name + " โจมตี")

func _handle_player_hp_check(player_idx: int, cause: String) -> void:
	var p: Dictionary = GameState.get_player(player_idx)
	if float(p["hp"]) > 0.0:
		return
	if GameState.mode == "coop_rival":
		p["score"] = maxi(0, int(p["score"]) - 80)
		p["respawn_timer"] = 2.5
		if player_idx < _heroes.size() and is_instance_valid(_heroes[player_idx]):
			_pool.spawn_popup(_heroes[player_idx].global_position + Vector2(0, -24), "-80 · เกิดใหม่ 2.5วิ", Color("#f87171"))
		GameState.toast_requested.emit("💥 P%d พลาดท่า! หัก -80 คะแนน (เกิดใหม่ใน 2.5 วิ)" % [player_idx + 1], "bad", "")
		GameState.hud_updated.emit()
		return
	if GameState.mode == "coop_team":
		p["downed"] = true
		p["revive_progress"] = 0.0
		var any_alive: bool = false
		for pl: Dictionary in GameState.players:
			if not bool(pl["downed"]):
				any_alive = true
		if any_alive:
			AudioSynth.play_sfx("player_down")
			GameState.toast_requested.emit("🆘 P%d ล้มลง! เดินเข้าวงเขียวเพื่อชุบ หรือเก็บลูกแก้วคำตอบถูก!" % [player_idx + 1], "bad", "")
			GameState.hud_updated.emit()
			return
		AudioSynth.stop_bgm(0.35)
		AudioSynth.play_sfx("gameover", 0.0)
		GameState.finish_round(false, "ทีมล้มลงทั้งคู่ (" + cause + ")")
		return
	AudioSynth.stop_bgm(0.35)
	AudioSynth.play_sfx("gameover", 0.0)
	GameState.finish_round(false, cause)

func _is_blocked_cell(world_pos: Vector2) -> bool:
	var c: Vector2i = wall_layer.local_to_map(wall_layer.to_local(world_pos))
	return wall_layer.get_cell_source_id(c) != -1

func _find_walkable_pos(desired: Vector2, fallback: Vector2) -> Vector2:
	var p := Vector2(clampf(desired.x, 76.0, GameState.ARENA_PX - 76.0), clampf(desired.y, 76.0, GameState.ARENA_PX - 76.0))
	if not _is_blocked_cell(p):
		return p
	for step_i: int in range(1, 6):
		var cand: Vector2 = p.lerp(fallback, float(step_i) * 0.18)
		if not _is_blocked_cell(cand):
			return cand
	return fallback

func _spawn_math_challenge() -> void:
	_active_q = GameState.pop_next_question(GameState.act_index + 1)
	var q_dur: float = GameState.get_math_question_duration()
	GameState.math_time_max = q_dur
	GameState.math_time_left = q_dur
	_math_last_tick_sec = 99
	_active_q["timeMax"] = q_dur
	_active_q["timeLeft"] = q_dur
	if bool(_active_q.get("isRequeue", false)):
		var rq_hint: String = str(_active_q.get("hint", GameState.build_math_hint(_active_q)))
		GameState.toast_requested.emit("🔁 ทบทวนโจทย์เดิม! คำใบ้: " + rq_hint, "info", "")
	_orbs.clear()
	var center: Vector2 = _get_focus_center()
	var choices: Array = _active_q["choices"]
	var ans: int = int(_active_q["answer"])
	# HUD-safe triangular ellipse: upper-left, upper-right, bottom-center (never hidden behind #math-banner!)
	var orb_angles: Array[float] = [-PI * 0.84, -PI * 0.16, PI * 0.50]
	var jitter_a: float = GameState.math_rng.randf_range(-0.14, 0.14)
	var rx: float = 140.0 if GameState.is_two_player() else 150.0
	var ry: float = 96.0 if GameState.is_two_player() else 104.0
	for i: int in range(choices.size()):
		var ang: float = orb_angles[i % 3] + jitter_a
		var raw_pos := Vector2(center.x + cos(ang) * rx, center.y + sin(ang) * ry)
		var orb := MathOrb.new()
		orb.setup(int(choices[i]), int(choices[i]) == ans, float(i) * 1.4)
		orb.position = _find_walkable_pos(raw_pos, center)
		orb.picked.connect(_on_math_orb_picked)
		world_root.add_child(orb)
		_orbs.append(orb)
	GameState.question_updated.emit(_active_q)

func _on_math_orb_picked(orb: MathOrb, picker_idx: int) -> void:
	if _active_q.is_empty():
		return
	var q := _active_q.duplicate(true)
	var picked_val: int = orb.value
	var is_ok: bool = orb.is_correct
	_clear_active_math_orbs(false)

	if is_ok:
		_resolve_math_correct(picker_idx, q, picked_val)
	else:
		_resolve_math_wrong(picker_idx, q, picked_val, false)

func _resolve_math_correct(picker_idx: int, q: Dictionary, picked_val: int) -> void:
	var p_idx: int = clampi(picker_idx, 0, GameState.players.size() - 1)
	var p: Dictionary = GameState.players[p_idx]
	var h: MathHero = _heroes[p_idx]
	var tag: String = ("P%d " % [p_idx + 1]) if GameState.is_two_player() else ""
	var op_key: String = str(q.get("op", "add"))

	GameState.record_math_outcome(op_key, true, q, picked_val)
	p["correct"] = int(p["correct"]) + 1
	GameState.team_streak += 1
	GameState.best_streak = maxi(GameState.best_streak, GameState.team_streak)
	var relief: Dictionary = GameState.register_math_correct_relief()
	if bool(relief["unlockedLoot"]) or int(relief["prevTier"]) > int(relief["tier"]):
		AudioSynth.play_sfx("curse_clear", 0.02)

	if GameState.team_streak >= 3:
		var f_dur: float = 12.0 if str(p["hero_id"]) == "chronomancer" else 8.0
		if GameState.mode == "coop_team":
			for pl: Dictionary in GameState.players:
				pl["fever_timer"] = maxf(float(pl["fever_timer"]), f_dur)
		else:
			p["fever_timer"] = maxf(float(p["fever_timer"]), f_dur)

	var syn: Dictionary = GameState.activate_operator_synergy(p_idx, op_key)
	var base_pts: int = 200 if GameState.mode == "coop_rival" else 150
	var bonus_raw: float = float(base_pts + mini(4, GameState.team_streak - 1) * 25)
	var bonus: int = int(round(bonus_raw * (1.0 + float(GameState.get_relic_count(p_idx, "scholar_lantern")) * 0.25)))
	GameState.add_score(p_idx, bonus)

	var heal_amt: float = 25.0 if (str(p["hero_id"]) == "alchemist" and GameState.mode == "coop_team") else 15.0
	if GameState.mode == "coop_team":
		for idx2: int in range(GameState.players.size()):
			var pl2: Dictionary = GameState.players[idx2]
			if bool(pl2["downed"]):
				_revive_player(idx2)
			else:
				pl2["hp"] = minf(float(pl2["max_hp"]), float(pl2["hp"]) + heal_amt)
	else:
		p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + heal_amt)

	if GameState.mode == "coop_rival" and GameState.players.size() >= 2:
		var rival_idx: int = 1 - p_idx
		GameState.players[rival_idx]["slow_debuff_timer"] = 2.0
		if rival_idx < _heroes.size() and is_instance_valid(_heroes[rival_idx]):
			_pool.spawn_popup(_heroes[rival_idx].global_position + Vector2(0, -24), "โดนหน่วง 2 วิ!", Color("#38bdf8"))

	KampaiJuice.add_trauma(0.45)
	KampaiJuice.hit_stop(0.06, 0.08)
	KampaiJuice.request_flash(Color("#38bdf8"), 0.14)
	AudioSynth.duck_pulse(-6.5, 0.45)
	AudioSynth.play_sfx("fever" if GameState.team_streak == 3 else "math_ok", 0.02)

	var blast_rad: float = 240.0 * (1.3 if str(p["hero_id"]) == "mage" else 1.0) * GameState.get_area_mult(p_idx)
	var blast_centers: Array[Vector2] = []
	if GameState.mode == "coop_team":
		for hh: MathHero in _heroes:
			if is_instance_valid(hh) and hh.is_alive_active():
				blast_centers.append(hh.global_position)
	else:
		blast_centers.append(h.global_position)

	for c_pos: Vector2 in blast_centers:
		_pool.spawn_pillar(c_pos, Color("#38bdf8"), 2.2, 0.44)
		_pool.spawn_ring(c_pos, blast_rad, Color("#38bdf8"), 0.48, true)
	_pool.spawn_popup(h.global_position + Vector2(0, -28), "%sSUPER MATH +%d!" % [tag, bonus], Color("#4ade80"))

	var shield_note: String = ""
	for e: ArenaEnemy in _enemies.duplicate():
		if not is_instance_valid(e) or not e.alive:
			continue
		var in_range: bool = e.is_boss and e.boss_shield_active
		if not in_range:
			for c_pos2: Vector2 in blast_centers:
				if e.global_position.distance_to(c_pos2) < blast_rad + 12.0:
					in_range = true
					break
		if in_range:
			var dmg: float = 165.0 if e.is_boss else 9999.0
			var hit_res: Dictionary = _weapons.deal_hit(p_idx, "super_math", e, dmg, h.global_position, Color("#38bdf8"), {"is_super_math": true})
			if bool(hit_res["shattered"]) and is_instance_valid(e) and e.is_boss:
				AudioSynth.play_sfx("shield_break")
				if bool(hit_res.get("boss_shield_broken_all", false)):
					shield_note = " 💥 เกราะบอสแตก! รับดาเมจ +25% 5วิ!"
				else:
					shield_note = " 💥 กระเทาะเกราะบอส (-1 ชั้น)!"

	var fever_tag: String = " 🔥 FEVER!" if float(p["fever_timer"]) > 0.0 else ""
	var unlock_tag: String = " ✨ ปลดคำสาปดรอปของแล้ว!" if bool(relief["unlockedLoot"]) else ""
	GameState.toast_requested.emit("✅ %sตอบถูก! %s (+%d · %s)%s%s%s" % [tag, str(q["explain"]), bonus, str(syn.get("name", "")), fever_tag, shield_note, unlock_tag], "good", str(q["answer"]))

	if str(p["hero_id"]) == "mage":
		_weapons.spawn_mage_echo_bolts(p_idx, h.global_position, _enemies)
	_math_cd = 1.8
	GameState.hud_updated.emit()

func _resolve_math_wrong(picker_idx: int, q: Dictionary, picked_val: int, is_timeout: bool) -> void:
	var p_idx: int = clampi(picker_idx, 0, GameState.players.size() - 1)
	var p: Dictionary = GameState.players[p_idx]
	var h: MathHero = _heroes[p_idx]
	var tag: String = ("P%d " % [p_idx + 1]) if GameState.is_two_player() else ""
	var op_key: String = str(q.get("op", "add"))

	GameState.record_math_outcome(op_key, false, q, picked_val)
	p["wrong"] = int(p["wrong"]) + 1
	GameState.team_streak = 0
	p["fever_timer"] = 0.0
	AudioSynth.play_sfx("math_bad")
	AudioSynth.play_sfx("curse_trigger", 0.0)

	# Apply Wrong-Answer Fortification + Loot Lockout!
	var pen: Dictionary = GameState.register_math_wrong_penalty()
	for e: ArenaEnemy in _enemies:
		if is_instance_valid(e) and e.alive:
			e.apply_wrong_fortify()
			if e.is_boss:
				_pool.spawn_ring(e.global_position, 64.0, Color("#ef4444"), 0.36, false)
				_pool.spawn_popup(e.global_position + Vector2(0, -26), "บอสได้เกราะ!", Color("#fb7185"), 0.75)

	if is_instance_valid(h):
		_pool.spawn_ring(h.global_position, 110.0, Color("#ef4444"), 0.42, true)
		_pool.spawn_popup(h.global_position + Vector2(0, -24), "หมดเวลา! -12 HP" if is_timeout else "-12 HP · มอนอึดขึ้น!", Color("#f87171"), 0.85)

	p["hp"] = maxf(0.0, float(p["hp"]) - 12.0)
	if GameState.mode == "coop_rival":
		p["score"] = maxi(0, int(p["score"]) - 40)
	GameState.queue_mistake(q)
	var hint_txt: String = str(q.get("hint", GameState.build_math_hint(q)))
	KampaiJuice.add_trauma(0.38)
	KampaiJuice.request_flash(Color("#fb7185"), 0.12)
	var prefix: String = "⏰ %sหมดเวลาตอบ!" % tag if is_timeout else "❌ %sชน %d ผิด!" % [tag, picked_val]
	GameState.toast_requested.emit(
		"%s (เฉลย: %s) 💢 มอนอึด Lv.%d (+%d%% HP) · 🚫 งดดรอปของ! 💡 คำใบ้: %s" % [
			prefix, str(q["answer"]), int(pen["tier"]), int(pen["hpPct"]), hint_txt
		],
		"bad",
		""
	)
	_handle_player_hp_check(p_idx, "หมดเวลาตอบโจทย์คณิต" if is_timeout else ("ชนลูกแก้วคำตอบผิด (%d)" % picked_val))
	_math_cd = 2.2
	GameState.hud_updated.emit()

func _maybe_drop_field_item(en: ArenaEnemy) -> void:
	if GameState.loot_locked and not en.is_boss:
		return
	if en.is_boss:
		_spawn_field_item("mastery_shard", en.global_position + Vector2(-18, 0))
		_spawn_field_item("potion_hp", en.global_position + Vector2(18, 0))
		return
	if en.behavior == "treasure_flee" or en.affix_id == "scholar":
		_spawn_field_item("relic_chest", en.global_position)
		return
	if en.behavior == "prime_armor":
		_spawn_field_item("mastery_shard", en.global_position)
		return
	var active_count: int = 0
	for it: FieldItem in _field_items:
		if is_instance_valid(it):
			active_count += 1
	if active_count >= 12:
		return
	var is_elite: bool = not en.affix_id.is_empty() or en.enemy_type == "golem" or en.enemy_type == "knight" or en.enemy_type == "factor_hydra"
	var luck_bonus: float = float(GameState.get_talent_lv("relic_luck")) * 0.03
	var drop_chance: float = (0.30 if is_elite else 0.14) + luck_bonus
	if GameState.wave_rng.randf() > drop_chance:
		return
	var r: float = GameState.wave_rng.randf()
	var kind: String = "potion_hp"
	if is_elite:
		if r < 0.16: kind = "relic_chest"
		elif r < 0.42: kind = "mastery_shard"
		elif r < 0.62: kind = "potion_hp"
		elif r < 0.76: kind = "fury_orb"
		elif r < 0.86: kind = "magnet_all"
		elif r < 0.94: kind = "aegis_orb"
		else: kind = "math_bomb"
	else:
		if r < 0.32: kind = "potion_hp"
		elif r < 0.50: kind = "mastery_shard"
		elif r < 0.66: kind = "fury_orb"
		elif r < 0.80: kind = "magnet_all"
		elif r < 0.91: kind = "aegis_orb"
		else: kind = "math_bomb"
	_spawn_field_item(kind, en.global_position)

func _spawn_field_item(kind: String, pos: Vector2) -> void:
	var item := FieldItem.new()
	item.setup(kind, _heroes)
	item.position = _find_walkable_pos(pos, _get_focus_center())
	item.picked_up.connect(_on_field_item_picked)
	item.expired.connect(_on_field_item_expired)
	world_root.add_child(item)
	_field_items.append(item)

func _on_field_item_expired(item: FieldItem) -> void:
	_field_items.erase(item)

func _on_field_item_picked(item: FieldItem, picker_idx: int) -> void:
	_field_items.erase(item)
	GameState.items_collected += 1
	var p_idx: int = clampi(picker_idx, 0, GameState.players.size() - 1)
	var p: Dictionary = GameState.players[p_idx]
	var h: MathHero = _heroes[p_idx]
	var tag: String = ("P%d " % [p_idx + 1]) if GameState.is_two_player() else ""

	match item.item_kind:
		"potion_hp":
			p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 25.0)
			if GameState.mode == "coop_team":
				for idx2: int in range(GameState.players.size()):
					if idx2 != p_idx and not bool(GameState.players[idx2]["downed"]):
						GameState.players[idx2]["hp"] = minf(float(GameState.players[idx2]["max_hp"]), float(GameState.players[idx2]["hp"]) + 10.0)
			AudioSynth.play_sfx("item_pickup")
			_pool.spawn_burst(h.global_position, Color("#fb7185"), 10)
			_pool.spawn_popup(h.global_position + Vector2(0, -24), "+25 HP!", Color("#fb7185"))
		"magnet_all":
			AudioSynth.play_sfx("item_pickup")
			_pool.spawn_ring(h.global_position, 140.0, Color("#38bdf8"))
			for g: XpGem in _gems:
				if is_instance_valid(g):
					g.global_position = g.global_position.lerp(h.global_position, 0.85)
			_pool.spawn_popup(h.global_position + Vector2(0, -24), "ดูดเพชรทั้งจอ!", Color("#38bdf8"))
			GameState.toast_requested.emit("🧲 %sเก็บแม่เหล็ก! ดูดเพชร EXP ทั้งสนาม!" % tag, "info", "")
		"math_bomb":
			AudioSynth.duck_pulse(-6.0, 0.4)
			AudioSynth.play_sfx("bomb_blast")
			KampaiJuice.add_trauma(0.50)
			KampaiJuice.hit_stop(0.06, 0.08)
			KampaiJuice.request_flash(Color("#facc15"), 0.14)
			_pool.spawn_pillar(h.global_position, Color("#facc15"), 2.2, 0.42)
			_pool.spawn_ring(h.global_position, 290.0, Color("#facc15"))
			for e: ArenaEnemy in _enemies.duplicate():
				if is_instance_valid(e) and e.alive and e.global_position.distance_to(h.global_position) <= 300.0:
					var dmg: float = 160.0 if e.is_boss else 9999.0
					_weapons.deal_hit(p_idx, "math_bomb", e, dmg, h.global_position, Color("#facc15"), {"ignores_shield": true})
			_pool.spawn_popup(h.global_position + Vector2(0, -24), "BOOM!", Color("#facc15"))
			GameState.toast_requested.emit("💣 %sเก็บระเบิดสมการ ล้างฝูงศัตรู!" % tag, "good", "")
		"fury_orb":
			p["fury_timer"] = maxf(float(p["fury_timer"]), 7.0)
			AudioSynth.play_sfx("item_pickup")
			_pool.spawn_burst(h.global_position, Color("#fb923c"), 12)
			_pool.spawn_popup(h.global_position + Vector2(0, -24), "FURY +40% 7วิ!", Color("#fb923c"))
		"aegis_orb":
			p["aegis_timer"] = maxf(float(p["aegis_timer"]), 4.0)
			AudioSynth.play_sfx("shield_block")
			_pool.spawn_ring(h.global_position, 64.0, Color("#22d3ee"))
			_pool.spawn_popup(h.global_position + Vector2(0, -24), "AEGIS อมตะ 4วิ!", Color("#67e8f9"))
		"mastery_shard":
			var res: Dictionary = GameState.grant_mastery_shard(p_idx)
			AudioSynth.duck_pulse(-5.0, 0.4)
			AudioSynth.play_sfx("mastery_up", 0.02)
			_pool.spawn_pillar(h.global_position, Color("#c084fc"), 1.6, 0.40)
			_pool.spawn_ring(h.global_position, 96.0, Color("#c084fc"))
			_pool.spawn_popup(h.global_position + Vector2(0, -26), "มาสเตอรี่ UP!", Color("#e879f9"))
			GameState.toast_requested.emit("🔮 %sอัปมาสเตอรี่กลางสนาม: %s!" % [tag, str(res["label"])], "good", "")
		"relic_chest":
			var rel: Dictionary = GameState.grant_relic(p_idx)
			AudioSynth.duck_pulse(-5.0, 0.4)
			AudioSynth.play_sfx("relic_pickup", 0.02)
			_pool.spawn_pillar(h.global_position, Color("#facc15"), 1.8, 0.42)
			_pool.spawn_ring(h.global_position, 104.0, Color("#facc15"))
			_pool.spawn_popup(h.global_position + Vector2(0, -26), str(rel["name"]), Color("#fde047"))
			GameState.push_celebration("chest", str(rel["icon"]), str(rel["name"]), str(rel["desc"]))
			GameState.toast_requested.emit("💎 %sได้รับ Relic: %s %s — %s" % [tag, str(rel["icon"]), str(rel["name"]), str(rel["desc"])], "good", "")
	GameState.hud_updated.emit()

func _setup_juice_flash_overlay() -> void:
	var layer := CanvasLayer.new()
	layer.name = "FlashLayer"
	layer.layer = 90
	add_child(layer)

	_flash_rect = ColorRect.new()
	_flash_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_flash_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_flash_rect.color = Color(1.0, 1.0, 1.0, 0.0)
	_flash_rect.visible = false
	layer.add_child(_flash_rect)

	_flash_border = Panel.new()
	_flash_border.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_flash_border.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_flash_border.visible = false
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.0, 0.0, 0.0, 0.0)
	sb.border_width_left = 6
	sb.border_width_top = 6
	sb.border_width_right = 6
	sb.border_width_bottom = 6
	sb.border_color = Color.WHITE
	_flash_border.add_theme_stylebox_override("panel", sb)
	layer.add_child(_flash_border)

func _on_juice_flash(color: Color, duration: float, degraded: bool) -> void:
	if not is_instance_valid(_flash_rect) or not is_instance_valid(_flash_border):
		return
	if _flash_tw and _flash_tw.is_valid():
		_flash_tw.kill()
	var safe_dur: float = clampf(duration, 0.04, 0.4)
	if degraded:
		_flash_rect.visible = false
		var sb: StyleBoxFlat = _flash_border.get_theme_stylebox("panel") as StyleBoxFlat
		if sb != null:
			sb.border_color = Color(color.r, color.g, color.b, 0.40)
		_flash_border.modulate.a = 1.0
		_flash_border.visible = true
		_flash_tw = create_tween()
		_flash_tw.tween_property(_flash_border, "modulate:a", 0.0, safe_dur)
		_flash_tw.tween_callback(func() -> void:
			if is_instance_valid(_flash_border):
				_flash_border.visible = false
		)
	else:
		_flash_border.visible = false
		_flash_rect.color = Color(color.r, color.g, color.b, 0.26)
		_flash_rect.visible = true
		_flash_tw = create_tween()
		_flash_tw.tween_property(_flash_rect, "color:a", 0.0, safe_dur)
		_flash_tw.tween_callback(func() -> void:
			if is_instance_valid(_flash_rect):
				_flash_rect.visible = false
		)
