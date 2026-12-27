extends SceneTree

var passed: int = 0
var failed: int = 0

func _check(cond: bool, label: String) -> void:
	if cond:
		passed += 1
	else:
		failed += 1
		push_error("FAIL: " + label)

func _initialize() -> void:
	for test_name: String in [
		"test_autoload_order_and_content_registry",
		"test_18_monsters_6_affixes_4_bosses_sprites",
		"test_math_determinism_3000_seeds_and_curriculum",
		"test_multi_biome_12x4_tileset_and_walls",
		"test_shaders_compile",
		"test_audio_buses_biomes_and_v5_sfx",
		"test_7_class_balance_and_defense",
		"test_7_class_actions_masteries_and_loot",
		"test_combat_system_shields_boss_phase_and_synergies",
		"test_relics_reroll_banish_and_new_weapons",
		"test_endless_boss_rush_and_pvp_talent_lock",
		"test_object_pool_and_wave_director",
		"test_coop_team_dual_draft_and_rival",
		"test_evolutions_and_boss_chest",
		"test_main_scene_loads_cleanly",
	]:
		if call(test_name) != true:
			failed += 1
			push_error("FAIL runtime error in " + test_name)

	print("Godot Tests: %d passed, %d failed" % [passed, failed])
	quit(1 if failed > 0 else 0)

func test_autoload_order_and_content_registry() -> bool:
	var cr: Node = root.get_node("ContentRegistry")
	var gs: Node = root.get_node("GameState")
	var juice: Node = root.get_node("KampaiJuice")
	var bridge: Node = root.get_node("KampaiBridge")
	_check(cr != null and gs != null and juice != null and bridge != null, "all 4 core autoloads exist")
	_check(cr.get_index() < gs.get_index(), "ContentRegistry loads before GameState")
	_check(juice.get_index() < bridge.get_index(), "KampaiJuice loads before KampaiBridge")

	var vres: Dictionary = cr.call("validate_all")
	_check(bool(vres["ok"]), "ContentRegistry.validate_all() passes with 0 errors: " + str(vres["errors"]))
	_check((cr.get("monsters") as Dictionary).size() == 18, "exact 18 monsters loaded from data/monsters.json")
	_check((cr.get("bosses") as Dictionary).size() == 4, "exact 4 bosses loaded from data/bosses.json")
	_check((cr.get("affixes") as Dictionary).size() == 6, "exact 6 elite affixes loaded from data/affixes.json")
	_check((cr.get("relics") as Dictionary).size() == 15, "exact 15 relics loaded from data/relics.json")
	_check((cr.get("biomes") as Dictionary).size() == 4, "exact 4 biomes loaded from data/biomes.json")
	_check((cr.get("weapons") as Dictionary).size() == 8, "exact 8 weapons loaded from data/weapons.json")
	_check((cr.get("events") as Dictionary).size() == 4, "exact 4 arena events loaded from data/events.json")
	return true

func test_18_monsters_6_affixes_4_bosses_sprites() -> bool:
	var cr: Node = root.get_node("ContentRegistry")
	var families: Dictionary = {}
	for mid: String in (cr.get("monster_order") as Array):
		var m: Dictionary = cr.call("get_monster", mid)
		families[str(m["family"])] = int(families.get(str(m["family"]), 0)) + 1
		var frames: Array = m["frames"]
		for fkey: Variant in frames:
			var tex: ImageTexture = PixelArt.get_tex(str(fkey))
			_check(tex != null and tex.get_width() >= 16, "monster sprite built: " + str(fkey))
	_check(families.size() == 6, "all 6 monster tactical families represented")
	for bid: String in (cr.get("boss_order") as Array):
		var b: Dictionary = cr.call("get_boss", bid)
		for fkey2: Variant in (b["frames"] as Array):
			var tex2: ImageTexture = PixelArt.get_tex(str(fkey2))
			_check(tex2 != null and tex2.get_width() >= 24, "boss sprite built: " + str(fkey2))
	for extra: String in ["ice_pillar", "matrix_mine", "prism_drone", "relic_chest", "shrine_obelisk", "shrine_altar"]:
		var tex3: ImageTexture = PixelArt.get_tex(extra)
		_check(tex3 != null and tex3.get_width() >= 12, "v5 prop/weapon sprite built: " + extra)
	return true

func test_math_determinism_3000_seeds_and_curriculum() -> bool:
	var gs: Node = root.get_node("GameState")
	var md_cls: GDScript = load("res://scripts/systems/math_director.gd") as GDScript
	var rejects: int = 0
	for act: int in range(1, 4):
		for s: int in range(1, 601):
			var rng := RandomNumberGenerator.new()
			rng.seed = gs.call("hash_seed", s * 97 + act, "math")
			var q: Dictionary = md_cls.call("generate_question", act, rng, "auto", "all")
			var ans: int = int(q["answer"])
			var ch: Array = q["choices"]
			var uniq: Array = []
			for c: Variant in ch:
				if int(c) > 0 and not uniq.has(int(c)):
					uniq.append(int(c))
			if ans <= 0 or ch.size() != 3 or uniq.size() != 3 or not uniq.has(ans):
				rejects += 1
	_check(rejects == 0, "1800 default math questions zero rejects")

	# Curriculum topic filters: add_sub, mul_div, mix_eq, pct_frac, geometry (240 seeds each = 1200 more!)
	var topic_rejects: int = 0
	for topic: String in ["add_sub", "mul_div", "mix_eq", "pct_frac", "geometry"]:
		var seen_ops: Array = []
		for s2: int in range(1, 241):
			var rng2 := RandomNumberGenerator.new()
			rng2.seed = gs.call("hash_seed", s2 * 131, topic)
			var q2: Dictionary = md_cls.call("generate_question", 2, rng2, "p5", topic)
			var ans2: int = int(q2["answer"])
			var ch2: Array = q2["choices"]
			if ans2 <= 0 or ch2.size() != 3 or not ch2.has(ans2):
				topic_rejects += 1
			var op2: String = str(q2["op"])
			if not seen_ops.has(op2):
				seen_ops.append(op2)
		_check(seen_ops.size() >= 1, "curriculum topic %s generates valid ops: %s" % [topic, str(seen_ops)])
	_check(topic_rejects == 0, "1200 curriculum-filtered math questions zero rejects")
	return true

func test_multi_biome_12x4_tileset_and_walls() -> bool:
	var layer := TileMapLayer.new()
	var ts := load("res://tiles/arena_tileset.tres") as TileSet
	_check(ts != null, "multi-biome 12x4 arena_tileset.tres loads")
	layer.tile_set = ts
	root.add_child(layer)
	for row_y: int in range(4):
		layer.set_cell(Vector2i(row_y, 0), 0, Vector2i(4, row_y))
		var td: TileData = layer.get_cell_tile_data(Vector2i(row_y, 0))
		_check(td != null and td.get_collision_polygons_count(0) > 0, "biome row %d wall has physics polygon" % row_y)
		layer.set_cell(Vector2i(row_y, 1), 0, Vector2i(8, row_y))
		var pd: TileData = layer.get_cell_tile_data(Vector2i(row_y, 1))
		_check(pd != null and pd.get_collision_polygons_count(0) > 0, "biome row %d pool has physics polygon" % row_y)
	layer.set_cell(Vector2i(5, 5), 0, Vector2i(6, 1))
	var spd_data: TileData = layer.get_cell_tile_data(Vector2i(5, 5))
	_check(spd_data != null and bool(spd_data.get_custom_data("speed_boost")), "crystal forest speed pad custom data speed_boost=true")
	layer.set_cell(Vector2i(6, 6), 0, Vector2i(6, 3))
	var ice_data: TileData = layer.get_cell_tile_data(Vector2i(6, 6))
	_check(ice_data != null and bool(ice_data.get_custom_data("ice_slide")), "clockwork glacier frost pad custom data ice_slide=true")
	layer.queue_free()
	return true

func test_shaders_compile() -> bool:
	for p: String in ["res://shaders/hit_flash.gdshader", "res://shaders/arcane_aura.gdshader", "res://shaders/elite_aura.gdshader"]:
		var sh := load(p) as Shader
		_check(sh != null and sh.get_shader_uniform_list().size() >= 1, "shader compiles: " + p)
	return true

func test_audio_buses_biomes_and_v5_sfx() -> bool:
	var synth: Node = root.get_node("AudioSynth")
	for bname: String in ["Master", "MusicDuck", "Music", "SFX", "UI"]:
		_check(AudioServer.get_bus_index(bname) >= 0, "%s bus exists" % bname)
	synth.set("bgm_volume", 0.5)
	synth.set("sfx_volume", 0.0)
	_check(AudioServer.is_bus_mute(AudioServer.get_bus_index("SFX")), "SFX muted cleanly at 0.0 linear")
	synth.set("sfx_volume", 1.0)
	_check(not AudioServer.is_bus_mute(AudioServer.get_bus_index("SFX")), "SFX unmuted at 1.0 linear")
	for theme: String in ["arena", "forest", "lava", "glacier", "boss"]:
		synth.call("start_bgm", theme, 0.0)
		_check(synth.get("_streams").has("bgm_" + theme), "4-channel BGM built for theme: " + theme)
	synth.call("stop_bgm", 0.0)
	for sfx_key: String in [
		"wall_bump", "shield_block", "orb_clang", "enemy_hit", "enemy_die", "speed_pad",
		"lava_warn", "lava_boom", "nova", "boomerang", "tesla", "time_slow", "revive",
		"victory", "gameover", "sword_slash", "greatsword", "bow_shot", "flask_break",
		"chrono_tick", "item_pickup", "mastery_up", "bomb_blast",
		"charge_warn", "sniper_warn", "priest_heal", "imp_boom", "phase_shift",
		"shield_break", "relic_pickup", "beam_fire", "mine_set", "shrine_done"
	]:
		_check(synth.get("_streams").has(sfx_key), "SFX stream built: " + sfx_key)
	return true

func test_7_class_actions_masteries_and_loot() -> bool:
	var gs: Node = root.get_node("GameState")
	var heroes: Dictionary = gs.get("HEROES")
	var masteries: Dictionary = gs.get("CLASS_MASTERIES")
	var seen_actions: Array = []
	var seen_nodes: Array = []
	for hid: String in heroes.keys():
		var act_id: String = str(heroes[hid]["sig_action"])
		_check(not seen_actions.has(act_id), "unique signature action for %s (%s)" % [hid, act_id])
		seen_actions.append(act_id)
		_check(masteries.has(hid), "mastery tree exists for " + hid)
		var nodes: Array = masteries[hid]["nodes"]
		_check(nodes.size() == 3, "3 exclusive mastery nodes for " + hid)
		for nd: Dictionary in nodes:
			var nid: String = str(nd["id"])
			_check(not seen_nodes.has(nid), "mastery node %s exclusive to %s" % [nid, hid])
			seen_nodes.append(nid)

	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "normal", "arcane_temple", "knight", "mage")
	var knight_ids: Array = ["wide_arc", "parry_slash", "fortress_cd"]
	_check(bool(gs.call("add_xp", 0, 100)), "level up opens draft")
	var p0: Dictionary = gs.call("get_player", 0)
	var first_card: Dictionary = (p0["draft_options"] as Array)[0]
	_check(str(first_card["kind"]) == "mastery" and knight_ids.has(str(first_card["id"])), "knight draft slot 0 offers exclusive Knight Mastery card")

	var shard_res: Dictionary = gs.call("grant_mastery_shard", 0)
	_check(bool(shard_res["upgraded"]) and int(p0["mastery_lv"]) == 2, "mastery shard upgrades Class Mastery Lv.1 -> Lv.2 immediately")

	var base_dmg: float = float(gs.call("get_damage_mult", 0, "signature"))
	p0["fury_timer"] = 7.0
	_check(float(gs.call("get_damage_mult", 0, "signature")) > base_dmg * 1.25, "fury_orb boosts signature damage +30%")
	p0["aegis_timer"] = 4.0
	_check(float(gs.call("apply_damage_to_player", 0, 50.0)) == -2.0, "aegis_orb blocks 100% damage")
	return true

func test_7_class_balance_and_defense() -> bool:
	var gs: Node = root.get_node("GameState")
	var heroes_dict: Dictionary = gs.get("HEROES")
	_check(heroes_dict.size() == 7, "exactly 7 hero classes defined")

	var indices: Array[float] = []
	var sum_idx: float = 0.0
	for hid: String in heroes_dict.keys():
		var m: Dictionary = gs.call("compute_class_metrics", hid)
		_check(int(m["total_pts"]) == 25, "class %s has exact 25 stat budget" % hid)
		var pidx: float = float(m["power_index"])
		indices.append(pidx)
		sum_idx += pidx
	var mean_idx: float = sum_idx / maxf(1.0, float(indices.size()))
	for i: int in range(indices.size()):
		var dev: float = absf(indices[i] - mean_idx) / maxf(0.001, mean_idx)
		_check(dev <= 0.16, "class power index within 16%% of mean (dev=%.3f)" % dev)

	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "normal", "arcane_temple", "knight", "mage")
	var first_hit: float = float(gs.call("apply_damage_to_player", 0, 20.0))
	_check(first_hit == -1.0, "knight Fortress Guard blocks 1st hit")
	var second_hit: float = float(gs.call("apply_damage_to_player", 0, 20.0))
	_check(second_hit > 0.0 and second_hit < 20.0, "knight Ratio DEF mitigates 2nd hit without immunity (dmg=%.1f)" % second_hit)
	return true

func test_combat_system_shields_boss_phase_and_synergies() -> bool:
	var gs: Node = root.get_node("GameState")
	var cr: Node = root.get_node("ContentRegistry")
	var enemy_cls: GDScript = load("res://scripts/enemy.gd") as GDScript
	var combat_cls: GDScript = load("res://scripts/systems/combat_system.gd") as GDScript
	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "normal", "clockwork_glacier", "mage", "knight")

	# Instantiate & validate all 18 monsters and all 6 Elite Affixes
	for mid_v: Variant in (cr.get("monster_order") as Array):
		var mid: String = str(mid_v)
		var m_inst: Node = enemy_cls.new()
		m_inst.call("setup", mid, 1.0, 1.0, false, "", 1, "")
		_check(str(m_inst.get("enemy_type")) == mid and float(m_inst.get("max_hp")) > 0.0, "ArenaEnemy setup valid for monster: " + mid)
		m_inst.free()
	for aff_v: Variant in (cr.get("affix_order") as Array):
		var aid: String = str(aff_v)
		var a_inst: Node = enemy_cls.new()
		a_inst.call("setup", "slime", 1.0, 1.0, false, "", 1, aid)
		_check(str(a_inst.get("affix_id")) == aid and float(a_inst.get("max_hp")) > 35.0, "ArenaEnemy Elite Affix applied: " + aid)
		a_inst.free()

	# 1. Operator Synergy Overcharge (+) adds Barrier
	var syn_add: Dictionary = gs.call("activate_operator_synergy", 0, "add")
	var p0: Dictionary = gs.call("get_player", 0)
	_check(str(syn_add["id"]) == "overcharge" and float(p0["barrier"]) >= 15.0, "add operator grants Barrier (+15)")
	var bar_res: float = float(gs.call("apply_damage_to_player", 0, 10.0))
	_check(bar_res == -4.0, "Barrier absorbs incoming damage before HP")

	# 2. Shielded Knight front mitigation vs Pierce (÷) synergy bypass
	var kn: Node2D = enemy_cls.new() as Node2D
	kn.call("setup", "knight", 1.0, 1.0, false, "", 1, "")
	kn.set("facing_dir", Vector2.RIGHT)
	kn.position = Vector2(100, 100)
	root.add_child(kn)
	p0["op_buff_timer"] = 0.0
	var front_hit: Dictionary = combat_cls.call("resolve_hit", 0, "wand", kn, 20.0, Vector2(150, 100))
	_check(bool(front_hit["shield_blocked"]) and float(front_hit["final_dmg"]) < 15.0, "shielded knight mitigates frontal hit by 60%")
	gs.call("activate_operator_synergy", 0, "div")
	var pierce_hit: Dictionary = combat_cls.call("resolve_hit", 0, "wand", kn, 20.0, Vector2(150, 100))
	_check(not bool(pierce_hit["shield_blocked"]) and float(pierce_hit["final_dmg"]) >= 20.0, "div operator pierce synergy ignores knight front shield")
	kn.queue_free()

	# 3. Boss Phase 2 Equation Shield activates <= 50% HP and shatters on Super Math
	var boss: Node2D = enemy_cls.new() as Node2D
	boss.call("setup", "boss_equation_dragon", 1.0, 1.0, true, "", 2, "")
	boss.position = Vector2(200, 200)
	root.add_child(boss)
	p0["op_buff_timer"] = 0.0
	combat_cls.call("resolve_hit", 0, "fraction_beam", boss, float(boss.get("max_hp")) * 0.55, Vector2(150, 200))
	_check(int(boss.get("boss_phase")) == 2 and bool(boss.get("boss_shield_active")), "boss transitions to Phase 2 & activates Equation Shield at <= 50% HP")
	var shielded_hit: Dictionary = combat_cls.call("resolve_hit", 0, "wand", boss, 100.0, Vector2(150, 200))
	_check(bool(shielded_hit["shield_blocked"]) and float(shielded_hit["final_dmg"]) <= 15.0, "boss Equation Shield reduces non-math damage by 90%")
	var math_break: Dictionary = combat_cls.call("resolve_hit", 0, "super_math", boss, 165.0, Vector2(150, 200), {"is_super_math": true})
	_check(bool(math_break["shattered"]) and not bool(boss.get("boss_shield_active")), "Super Math shatters Boss Equation Shield cleanly")
	boss.queue_free()

	# 4. DPS Telemetry recorded
	var hud: Dictionary = gs.call("build_hud_payload")
	_check((hud["dpsByWeapon"] as Array).size() >= 2, "per-weapon DPS telemetry populated in HUD payload")
	return true

func test_relics_reroll_banish_and_new_weapons() -> bool:
	var gs: Node = root.get_node("GameState")
	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "normal", "arcane_temple", "mage", "knight")
	var p0: Dictionary = gs.call("get_player", 0)

	# Grant Phoenix Feather -> triggers Second Wind (-3.0) once!
	var r1: Dictionary = gs.call("grant_relic", 0, "phoenix_feather")
	_check(bool(r1["ok"]) and bool(gs.call("has_relic", 0, "phoenix_feather")), "grant_relic attaches phoenix_feather")
	var lethal: float = float(gs.call("apply_damage_to_player", 0, 9999.0))
	_check(lethal == -3.0 and float(p0["hp"]) > 0.0, "phoenix_feather triggers Second Wind on lethal hit")

	# Lucky Dice adds Reroll + Crit
	var rr_before: int = int(p0["rerolls_left"])
	gs.call("grant_relic", 0, "lucky_dice")
	_check(int(p0["rerolls_left"]) == rr_before + 1, "lucky_dice grants +1 Reroll")
	_check(float(gs.call("get_crit_chance", 0)) >= 0.08, "lucky_dice grants +8% crit")

	# Draft Reroll & Banish
	_check(bool(gs.call("add_xp", 0, 100)), "level up opens draft for reroll/banish test")
	var rr_ok: bool = bool(gs.call("reroll_draft", 0))
	_check(rr_ok and int(p0["rerolls_left"]) == rr_before, "reroll_draft consumes 1 reroll and refreshes cards")
	var bn_ok: bool = bool(gs.call("banish_draft", 0, 1))
	_check(bn_ok and int(p0["banishes_left"]) == 0 and (p0["banished_ids"] as Array).size() == 1, "banish_draft permanently banishes chosen card")

	# 3 new weapons can evolve cleanly
	for nw: String in ["fraction_beam", "matrix_mine", "prism_turret"]:
		var wcfg: Dictionary = (gs.get("WEAPONS") as Dictionary)[nw]
		p0["weapons"][nw] = 5
		p0["passives"][str(wcfg["pair"])] = 1
		_check(bool(gs.call("can_evolve", 0, nw)), "new weapon %s unlocks evolution with pair %s" % [nw, str(wcfg["pair"])])
	return true

func test_endless_boss_rush_and_pvp_talent_lock() -> bool:
	var gs: Node = root.get_node("GameState")
	# Solo mode applies Meta-Talents & Curriculum Filters
	gs.call("configure_run_options", "p6", "geometry", {"max_hp": 5, "atk_power": 5, "reroll_slot": 3, "start_barrier": 2})
	gs.call("start_new_round", 1337, "endless", "clockwork_glacier", "mage", "knight")
	var p_solo: Dictionary = gs.call("get_player", 0)
	_check(bool(gs.call("is_endless_mode")), "endless mode recognized")
	_check(int(gs.call("get_talent_lv", "max_hp")) == 5 and float(p_solo["barrier"]) == 24.0, "solo endless applies Meta-Talents & start barrier")
	_check(str(gs.get("grade_filter")) == "p6" and str(gs.get("topic_filter")) == "geometry", "solo applies curriculum filters")

	# Online Competitive mode STRICTLY disables Meta-Talents & locks Curriculum Filters!
	gs.call("configure_run_options", "p6", "geometry", {"max_hp": 5, "atk_power": 5, "reroll_slot": 3, "start_barrier": 2})
	gs.call("start_new_round", 1337, "online", "arcane_temple", "mage", "knight")
	var p_pvp: Dictionary = gs.call("get_player", 0)
	_check(int(gs.call("get_talent_lv", "max_hp")) == 0 and float(p_pvp["barrier"]) == 0.0, "online PvP strictly zeroes all Meta-Talents")
	_check(str(gs.get("grade_filter")) == "auto" and str(gs.get("topic_filter")) == "all", "online PvP locks curriculum filters to auto/all")

	# Boss Rush mode initializes starter weapon Lv.2
	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "boss_rush", "lava_citadel", "knight", "mage")
	var p_br: Dictionary = gs.call("get_player", 0)
	_check(bool(gs.call("is_boss_rush_mode")) and int(p_br["weapons"].get("orbs", 0)) == 2, "boss_rush starts with starter weapon Lv.2")
	return true

func test_object_pool_and_wave_director() -> bool:
	var pool_cls: GDScript = load("res://scripts/systems/object_pool.gd") as GDScript
	var wd_cls: GDScript = load("res://scripts/systems/wave_director.gd") as GDScript
	var world := Node2D.new()
	root.add_child(world)
	var pool: Node = pool_cls.new() as Node
	root.add_child(pool)
	pool.call("attach_world", world)
	pool.call("spawn_popup", Vector2(50, 50), "42", Color.WHITE)
	pool.call("spawn_burst", Vector2(50, 50), Color.YELLOW, 12)
	pool.call("spawn_ring", Vector2(50, 50), 80.0, Color.CYAN)
	var c1: Dictionary = pool.call("get_active_counts")
	_check(int(c1["popups"]) == 1 and int(c1["sparks"]) == 12 and int(c1["rings"]) == 1, "ArenaObjectPool activates pooled popups/sparks/rings")
	pool.call("step", 1.0)
	var c2: Dictionary = pool.call("get_active_counts")
	_check(int(c2["popups"]) == 0 and int(c2["sparks"]) == 0 and int(c2["rings"]) == 0, "ArenaObjectPool recycles expired VFX cleanly")
	pool.queue_free()
	world.queue_free()

	var wd: RefCounted = wd_cls.new() as RefCounted
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242
	for f_name: String in ["ring_surround", "pincer_flank", "vanguard_wedge", "corner_ambush", "chase_line"]:
		var pts: Array = wd.call("build_formation_positions", f_name, Vector2(960, 960), 6, 1920.0, rng) as Array
		_check(pts.size() == 6, "WaveDirector formation %s spawns 6 clamped positions" % f_name)
	var sc_endless: Dictionary = wd.call("get_scaling_multipliers", 300.0, 2, "endless")
	_check(float(sc_endless["hp_mult"]) > 3.0, "WaveDirector Endless scaling ramps HP past 3x at 5 min")
	return true

func test_coop_team_dual_draft_and_rival() -> bool:
	var gs: Node = root.get_node("GameState")
	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "coop_team", "crystal_forest", "mage", "alchemist")
	var pls: Array = gs.get("players")
	_check(pls.size() == 2, "coop_team initializes 2 players")
	_check(bool(gs.call("add_xp", 0, 100)), "team XP triggers dual level-up draft")
	_check(bool(gs.get("is_levelup")), "level-up active")
	var done_after_p1: bool = bool(gs.call("pick_draft", 0, 0))
	_check(not done_after_p1 and bool(gs.get("is_levelup")), "dual draft stays open until P2 picks")
	var done_after_p2: bool = bool(gs.call("pick_draft", 1, 0))
	_check(done_after_p2 and not bool(gs.get("is_levelup")), "dual draft closes once both pick")

	gs.call("start_new_round", 1337, "coop_rival", "lava_citadel", "ranger", "berserker")
	_check(float(gs.get("run_duration")) == 120.0, "coop_rival runs 120s duration")
	gs.call("add_score", 0, 200)
	gs.call("add_score", 1, 100)
	var hud: Dictionary = gs.call("build_hud_payload")
	_check(int(hud["p1Score"]) > int(hud["p2Score"]), "coop_rival tracks separate P1 & P2 scores")
	return true

func test_evolutions_and_boss_chest() -> bool:
	var gs: Node = root.get_node("GameState")
	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "normal", "lava_citadel", "knight", "mage")
	var p0: Dictionary = gs.call("get_player", 0)
	_check(str(p0["sig_action"]) == "sword_slash", "knight hero starts with unique sword_slash signature action")
	p0["weapons"]["orbs"] = 5
	p0["passives"]["vitality"] = 1
	_check(bool(gs.call("can_evolve", 0, "orbs")), "orbs Lv.5 + vitality Lv.1 unlocks evolution")

	gs.call("open_boss_chest", 0)
	_check(bool(gs.get("is_chest_open")), "boss chest opens")
	var chest_q: Dictionary = gs.get("active_chest_q")
	var res: Dictionary = gs.call("resolve_boss_chest", int(chest_q["answer"]))
	_check(bool(res["correct"]), "correct boss chest answer resolves true")
	_check(int(p0["weapons"]["orbs"]) == 6, "boss chest evolves ready Lv.5 weapon to Lv.6")
	_check((p0["relics"] as Array).size() >= 1, "correct boss chest also grants a Roguelite Relic")
	return true

func test_main_scene_loads_cleanly() -> bool:
	var packed := load("res://scenes/main.tscn") as PackedScene
	_check(packed != null, "res://scenes/main.tscn loads cleanly with zero GDScript compile errors")
	if packed != null:
		var inst: Node = packed.instantiate()
		_check(inst != null, "main.tscn instantiates cleanly")
		if inst != null:
			inst.free()
	return true
