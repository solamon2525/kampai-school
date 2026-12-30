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
		"test_24_monsters_6_affixes_4_bosses_sprites",
		"test_math_determinism_3000_seeds_and_curriculum",
		"test_multi_biome_12x4_tileset_and_walls",
		"test_shaders_compile",
		"test_audio_buses_biomes_and_v6_sfx",
		"test_7_class_balance_and_defense",
		"test_7_class_actions_masteries_and_loot",
		"test_wrong_answer_fortification_no_drop_and_timer",
		"test_combat_system_shields_boss_multicharge_and_synergies",
		"test_world_skill_drops_harder_xp_and_reroll",
		"test_endless_boss_rush_and_pvp_talent_lock",
		"test_object_pool_and_wave_director",
		"test_coop_team_and_rival",
		"test_evolutions_and_boss_reward_drops",
		"test_v7_hud_slots_live_stats_celebration_and_dmg_toggle",
		"test_v8_hibit_sprites_external_tileset_and_mastered_audio",
		"test_v8_1_level_atmosphere_four_biomes_and_soundscape",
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
	_check((cr.get("monsters") as Dictionary).size() == 24, "exact 24 monsters loaded from data/monsters.json")
	_check((cr.get("bosses") as Dictionary).size() == 4, "exact 4 bosses loaded from data/bosses.json")
	_check((cr.get("affixes") as Dictionary).size() == 6, "exact 6 elite affixes loaded from data/affixes.json")
	_check((cr.get("relics") as Dictionary).size() == 15, "exact 15 relics loaded from data/relics.json")
	_check((cr.get("biomes") as Dictionary).size() == 4, "exact 4 biomes loaded from data/biomes.json")
	_check((cr.get("weapons") as Dictionary).size() == 8, "exact 8 weapons loaded from data/weapons.json")
	_check((cr.get("events") as Dictionary).size() == 4, "exact 4 arena events loaded from data/events.json")
	return true

func test_24_monsters_6_affixes_4_bosses_sprites() -> bool:
	var cr: Node = root.get_node("ContentRegistry")
	var families: Dictionary = {}
	for mid: String in (cr.get("monster_order") as Array):
		var m: Dictionary = cr.call("get_monster", mid)
		families[str(m["family"])] = int(families.get(str(m["family"]), 0)) + 1
		var frames: Array = m["frames"]
		for fkey: Variant in frames:
			var tex: ImageTexture = PixelArt.get_tex(str(fkey))
			_check(tex != null and tex.get_width() >= 18, "monster sprite built with padding: " + str(fkey))
	_check(families.size() == 6, "all 6 monster tactical families represented")
	for fam_k: String in families.keys():
		_check(int(families[fam_k]) == 4, "family %s has 4 monsters" % fam_k)
	var act1_pool: Array = cr.call("get_monsters_for_act", 1) as Array
	_check(act1_pool.size() >= 9, "Act 1 monster pool has >= 9 diverse monsters (got %d)" % act1_pool.size())
	for bid: String in (cr.get("boss_order") as Array):
		var b: Dictionary = cr.call("get_boss", bid)
		_check(float(b["hp"]) >= 980.0, "tough boss %s has HP >= 980 (got %.0f)" % [bid, float(b["hp"])])
		for fkey2: Variant in (b["frames"] as Array):
			var tex2: ImageTexture = PixelArt.get_tex(str(fkey2))
			_check(tex2 != null and tex2.get_width() >= 28, "boss sprite built with padding: " + str(fkey2))
	for extra: String in ["ice_pillar", "matrix_mine", "prism_drone", "relic_chest", "shrine_obelisk", "shrine_altar", "glow_dot", "white_square", "skill_haste", "skill_boots", "skill_vitality", "skill_nova", "skill_beam", "skill_lightning"]:
		var tex3: ImageTexture = PixelArt.get_tex(extra)
		_check(tex3 != null and tex3.get_width() >= 4, "v6 prop/vfx/skill sprite built: " + extra)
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
	for p: String in [
		"res://shaders/hit_flash.gdshader",
		"res://shaders/arcane_aura.gdshader",
		"res://shaders/elite_aura.gdshader",
		"res://shaders/shockwave_ring.gdshader",
	]:
		var sh := load(p) as Shader
		_check(sh != null and sh.get_shader_uniform_list().size() >= 1, "shader compiles: " + p)
	return true

func test_audio_buses_biomes_and_v6_sfx() -> bool:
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
		"shield_break", "relic_pickup", "beam_fire", "mine_set", "shrine_done",
		"clock_tick", "skill_drop", "curse_trigger", "curse_clear"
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
	var opts: Array = gs.call("build_skill_drop_options", 0) as Array
	_check(opts.size() == 3, "skill drop generates 3 choices")
	var first_card: Dictionary = opts[0] as Dictionary
	_check(str(first_card["kind"]) == "mastery" and knight_ids.has(str(first_card["id"])), "knight skill drop slot 0 offers exclusive Knight Mastery card")

	var p0: Dictionary = gs.call("get_player", 0)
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

func test_wrong_answer_fortification_no_drop_and_timer() -> bool:
	var gs: Node = root.get_node("GameState")
	var enemy_cls: GDScript = load("res://scripts/enemy.gd") as GDScript
	var combat_cls: GDScript = load("res://scripts/systems/combat_system.gd") as GDScript
	var wd_cls: GDScript = load("res://scripts/systems/wave_director.gd") as GDScript
	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "normal", "arcane_temple", "mage", "knight")

	# Math countdown duration scales by act (14s / 16s / 18s)
	gs.set("act_index", 0)
	_check(float(gs.call("get_math_question_duration")) == 14.0, "Act 1 math countdown is 14s")
	gs.set("act_index", 1)
	_check(float(gs.call("get_math_question_duration")) == 16.0, "Act 2 math countdown is 16s")
	gs.set("act_index", 2)
	_check(float(gs.call("get_math_question_duration")) == 18.0, "Act 3 math countdown is 18s")

	# Wrong answer increases fortification tier + locks loot drops
	var pen1: Dictionary = gs.call("register_math_wrong_penalty")
	_check(int(pen1["tier"]) == 1 and bool(gs.get("loot_locked")), "1st wrong answer sets tier=1 and loot_locked=true")
	var pen2: Dictionary = gs.call("register_math_wrong_penalty")
	_check(int(pen2["tier"]) == 2 and float(gs.call("get_wrong_penalty_hp_mult")) >= 1.39, "2nd wrong answer escalates HP mult to 1.4x")

	var wd: RefCounted = wd_cls.new() as RefCounted
	var sc0: Dictionary = wd.call("get_scaling_multipliers", 20.0, 0, "normal", 0)
	var sc2: Dictionary = wd.call("get_scaling_multipliers", 20.0, 0, "normal", 2)
	_check(float(sc2["hp_mult"]) > float(sc0["hp_mult"]) * 1.35, "WaveDirector scales spawned enemy HP higher on wrong penalty tier")

	# Live enemy fortify + combat armor reduction
	var sl: Node2D = enemy_cls.new() as Node2D
	sl.call("setup", "slime", 1.0, 1.0, false, "", 0, "")
	root.add_child(sl)
	var hp_before: float = float(sl.get("max_hp"))
	sl.call("apply_wrong_fortify")
	_check(float(sl.get("max_hp")) > hp_before * 1.20 and bool(sl.get("is_fortified")), "live enemy fortify increases Max HP +25%")
	var hit_res: Dictionary = combat_cls.call("resolve_hit", 0, "wand", sl, 20.0, Vector2.ZERO)
	_check(float(hit_res["final_dmg"]) < 20.0, "wrong penalty armor reduces damage dealt to monsters")
	sl.queue_free()

	# Correct answer unlocks loot & reduces penalty; 2-streak clears all penalty
	gs.set("team_streak", 1)
	var rel1: Dictionary = gs.call("register_math_correct_relief")
	_check(bool(rel1["unlockedLoot"]) and not bool(gs.get("loot_locked")) and int(gs.get("wrong_penalty_tier")) == 1, "1 correct answer unlocks loot and lowers penalty tier 2->1")
	gs.set("team_streak", 2)
	gs.call("register_math_correct_relief")
	_check(int(gs.get("wrong_penalty_tier")) == 0, "2 consecutive correct answers clear wrong penalty tier to 0")
	return true

func test_combat_system_shields_boss_multicharge_and_synergies() -> bool:
	var gs: Node = root.get_node("GameState")
	var cr: Node = root.get_node("ContentRegistry")
	var enemy_cls: GDScript = load("res://scripts/enemy.gd") as GDScript
	var combat_cls: GDScript = load("res://scripts/systems/combat_system.gd") as GDScript
	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "normal", "clockwork_glacier", "mage", "knight")

	# Instantiate & validate all 24 monsters and all 6 Elite Affixes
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

	# 3. Tough Boss Phase 2 Multi-Charge Equation Shield (Act 3 Dragon = 2 charges!)
	var boss: Node2D = enemy_cls.new() as Node2D
	boss.call("setup", "boss_equation_dragon", 1.0, 1.0, true, "", 2, "")
	boss.position = Vector2(200, 200)
	root.add_child(boss)
	p0["op_buff_timer"] = 0.0
	_check(float(boss.get("max_hp")) >= 2500.0, "Act 3 Dragon has tough >= 2500 base HP")
	combat_cls.call("resolve_hit", 0, "fraction_beam", boss, float(boss.get("max_hp")) * 0.65, Vector2(150, 200), {"ignores_shield": true})
	_check(int(boss.get("boss_phase")) == 2 and bool(boss.get("boss_shield_active")) and int(boss.get("boss_shield_charges")) == 2, "Dragon enters Phase 2 with 2 Equation Shield charges")
	var shielded_hit: Dictionary = combat_cls.call("resolve_hit", 0, "wand", boss, 100.0, Vector2(150, 200))
	_check(bool(shielded_hit["shield_blocked"]) and float(shielded_hit["final_dmg"]) <= 15.0, "boss Equation Shield reduces non-math damage by 90%")
	var math_break_1: Dictionary = combat_cls.call("resolve_hit", 0, "super_math", boss, 165.0, Vector2(150, 200), {"is_super_math": true})
	_check(bool(math_break_1["shattered"]) and not bool(math_break_1["boss_shield_broken_all"]) and int(boss.get("boss_shield_charges")) == 1, "1st Super Math cracks 1 shield charge (1 remaining)")
	var math_break_2: Dictionary = combat_cls.call("resolve_hit", 0, "super_math", boss, 165.0, Vector2(150, 200), {"is_super_math": true})
	_check(bool(math_break_2["boss_shield_broken_all"]) and not bool(boss.get("boss_shield_active")) and float(boss.get("boss_vulnerable_timer")) > 4.0, "2nd Super Math breaks shield completely + triggers Vulnerable window")
	boss.queue_free()

	# 4. DPS Telemetry recorded
	var hud: Dictionary = gs.call("build_hud_payload")
	_check((hud["dpsByWeapon"] as Array).size() >= 2, "per-weapon DPS telemetry populated in HUD payload")
	return true

func test_world_skill_drops_harder_xp_and_reroll() -> bool:
	var gs: Node = root.get_node("GameState")
	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "normal", "arcane_temple", "mage", "knight")
	var p0: Dictionary = gs.call("get_player", 0)

	# Harder XP curve starts at 110 (not 60)
	_check(int(gs.get("team_xp_need")) == 110, "1P Lv.1->2 XP threshold raised to 110")
	_check(not bool(gs.call("add_xp", 0, 80)), "80 XP no longer triggers early Lv.2")
	var emitted: Array = []
	var cb := func(pidx: int, opts: Array, src: String) -> void: emitted.append({"pidx": pidx, "n": opts.size(), "src": src})
	gs.connect("skill_drop_requested", cb)
	_check(bool(gs.call("add_xp", 0, 40)), "reaching 120 XP triggers Lv.2")
	gs.disconnect("skill_drop_requested", cb)
	_check(emitted.size() == 1 and int((emitted[0] as Dictionary)["n"]) == 3, "Lv.2 emits world-space 3-skill drop without pausing")
	_check(int(gs.get("team_xp_need")) >= 200, "Lv.2->3 XP threshold escalates sharply (>= 200)")

	# Ground skill pickup application + Ground Reroll
	var opts: Array = gs.call("build_skill_drop_options", 0) as Array
	var applied: Dictionary = gs.call("apply_world_skill_pickup", 0, opts[0])
	_check(not str(applied["label"]).is_empty(), "apply_world_skill_pickup applies chosen skill immediately")

	var rr_before: int = int(p0["rerolls_left"])
	var rerolled: Array = gs.call("consume_reroll_for_ground", 0, "levelup") as Array
	_check(rerolled.size() == 3 and int(p0["rerolls_left"]) == rr_before - 1, "consume_reroll_for_ground refreshes 3 ground skills and decrements rerolls")

	# Relic Phoenix Feather & Lucky Dice
	var r1: Dictionary = gs.call("grant_relic", 0, "phoenix_feather")
	_check(bool(r1["ok"]) and bool(gs.call("has_relic", 0, "phoenix_feather")), "grant_relic attaches phoenix_feather")
	var lethal: float = float(gs.call("apply_damage_to_player", 0, 9999.0))
	_check(lethal == -3.0 and float(p0["hp"]) > 0.0, "phoenix_feather triggers Second Wind on lethal hit")

	var rr_now: int = int(p0["rerolls_left"])
	gs.call("grant_relic", 0, "lucky_dice")
	_check(int(p0["rerolls_left"]) == rr_now + 1, "lucky_dice grants +1 Reroll")
	_check(float(gs.call("get_crit_chance", 0)) >= 0.08, "lucky_dice grants +8% crit")

	# 3 v5+ weapons still evolve cleanly
	for nw: String in ["fraction_beam", "matrix_mine", "prism_turret"]:
		var wcfg: Dictionary = (gs.get("WEAPONS") as Dictionary)[nw]
		p0["weapons"][nw] = 5
		p0["passives"][str(wcfg["pair"])] = 1
		_check(bool(gs.call("can_evolve", 0, nw)), "weapon %s unlocks evolution with pair %s" % [nw, str(wcfg["pair"])])
	return true

func test_endless_boss_rush_and_pvp_talent_lock() -> bool:
	var gs: Node = root.get_node("GameState")
	gs.call("configure_run_options", "p6", "geometry", {"max_hp": 5, "atk_power": 5, "reroll_slot": 3, "start_barrier": 2})
	gs.call("start_new_round", 1337, "endless", "clockwork_glacier", "mage", "knight")
	var p_solo: Dictionary = gs.call("get_player", 0)
	_check(bool(gs.call("is_endless_mode")), "endless mode recognized")
	_check(int(gs.call("get_talent_lv", "max_hp")) == 5 and float(p_solo["barrier"]) == 24.0, "solo endless applies Meta-Talents & start barrier")
	_check(str(gs.get("grade_filter")) == "p6" and str(gs.get("topic_filter")) == "geometry", "solo applies curriculum filters")

	gs.call("configure_run_options", "p6", "geometry", {"max_hp": 5, "atk_power": 5, "reroll_slot": 3, "start_barrier": 2})
	gs.call("start_new_round", 1337, "online", "arcane_temple", "mage", "knight")
	var p_pvp: Dictionary = gs.call("get_player", 0)
	_check(int(gs.call("get_talent_lv", "max_hp")) == 0 and float(p_pvp["barrier"]) == 0.0, "online PvP strictly zeroes all Meta-Talents")
	_check(str(gs.get("grade_filter")) == "auto" and str(gs.get("topic_filter")) == "all", "online PvP locks curriculum filters to auto/all")

	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "boss_rush", "lava_citadel", "knight", "mage")
	var p_br: Dictionary = gs.call("get_player", 0)
	_check(bool(gs.call("is_boss_rush_mode")) and float(gs.get("run_duration")) == 240.0 and int(p_br["weapons"].get("orbs", 0)) == 2, "boss_rush runs 240s with starter weapon Lv.2")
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
	pool.call("spawn_trail", Vector2(50, 50), Color.CYAN)
	pool.call("spawn_pillar", Vector2(50, 50), Color.GOLD)
	var c1: Dictionary = pool.call("get_active_counts")
	_check(int(c1["popups"]) == 1 and int(c1["sparks"]) == 12 and int(c1["rings"]) == 1 and int(c1["trails"]) == 1, "ArenaObjectPool activates pooled popups/sparks/rings/trails")
	pool.call("step", 1.0)
	var c2: Dictionary = pool.call("get_active_counts")
	_check(int(c2["popups"]) == 0 and int(c2["sparks"]) == 0 and int(c2["rings"]) == 0 and int(c2["trails"]) == 0, "ArenaObjectPool recycles expired VFX cleanly")
	pool.queue_free()
	world.queue_free()

	var wd: RefCounted = wd_cls.new() as RefCounted
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242
	for f_name: String in ["ring_surround", "pincer_flank", "vanguard_wedge", "corner_ambush", "chase_line"]:
		var pts: Array = wd.call("build_formation_positions", f_name, Vector2(960, 960), 6, 1920.0, rng) as Array
		_check(pts.size() == 6, "WaveDirector formation %s spawns 6 clamped positions" % f_name)
	var sc_endless: Dictionary = wd.call("get_scaling_multipliers", 300.0, 2, "endless", 0)
	_check(float(sc_endless["hp_mult"]) > 3.0, "WaveDirector Endless scaling ramps HP past 3x at 5 min")
	return true

func test_coop_team_and_rival() -> bool:
	var gs: Node = root.get_node("GameState")
	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "coop_team", "crystal_forest", "mage", "alchemist")
	var pls: Array = gs.get("players")
	_check(pls.size() == 2 and int(gs.get("team_xp_need")) == 140, "coop_team initializes 2 players with 140 XP threshold")
	var drops: Array = []
	var cb := func(pidx: int, opts: Array, src: String) -> void: drops.append(pidx)
	gs.connect("skill_drop_requested", cb)
	_check(bool(gs.call("add_xp", 0, 150)), "team XP triggers 2P ground skill drops")
	gs.disconnect("skill_drop_requested", cb)
	_check(drops.size() == 2 and drops.has(0) and drops.has(1), "coop_team drops separate 3-skill sets for both P1 and P2")

	gs.call("start_new_round", 1337, "coop_rival", "lava_citadel", "ranger", "berserker")
	_check(float(gs.get("run_duration")) == 120.0, "coop_rival runs 120s duration")
	gs.call("add_score", 0, 200)
	gs.call("add_score", 1, 100)
	var hud: Dictionary = gs.call("build_hud_payload")
	_check(int(hud["p1Score"]) > int(hud["p2Score"]), "coop_rival tracks separate P1 & P2 scores")
	return true

func test_evolutions_and_boss_reward_drops() -> bool:
	var gs: Node = root.get_node("GameState")
	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "normal", "lava_citadel", "knight", "mage")
	var p0: Dictionary = gs.call("get_player", 0)
	_check(str(p0["sig_action"]) == "sword_slash", "knight hero starts with unique sword_slash signature action")
	p0["weapons"]["orbs"] = 5
	p0["passives"]["vitality"] = 1
	_check(bool(gs.call("can_evolve", 0, "orbs")), "orbs Lv.5 + vitality Lv.1 unlocks evolution")

	var boss_opts: Array = gs.call("build_boss_reward_options", 0) as Array
	_check(boss_opts.size() == 3, "Boss Chest builds 3 ground reward pedestals")
	var has_evo: bool = false
	var has_relic: bool = false
	for opt_v: Variant in boss_opts:
		var opt: Dictionary = opt_v as Dictionary
		if str(opt["kind"]) == "evolution" and str(opt["id"]) == "orbs":
			has_evo = true
		if str(opt["kind"]) == "relic":
			has_relic = true
	_check(has_evo and has_relic, "Boss reward pedestals include ready Evolution + Roguelite Relic")
	gs.call("apply_world_skill_pickup", 0, boss_opts[0])
	_check(int(p0["weapons"]["orbs"]) == 6, "picking Boss Evolution pedestal evolves orbs to Lv.6")
	return true

func test_v7_hud_slots_live_stats_celebration_and_dmg_toggle() -> bool:
	var gs: Node = root.get_node("GameState")
	var bridge: Node = root.get_node("KampaiBridge")
	var pool_cls: GDScript = load("res://scripts/systems/object_pool.gd") as GDScript

	gs.call("configure_run_options", "auto", "all", {})
	gs.call("start_new_round", 1337, "normal", "arcane_temple", "mage", "knight")
	var p0: Dictionary = gs.call("get_player", 0)
	p0["weapons"]["wand"] = 5
	p0["passives"]["haste"] = 2
	gs.call("grant_relic", 0, "lucky_dice")

	var hud1: Dictionary = gs.call("build_hud_payload")
	var wslots: Array = hud1["weaponSlots"] as Array
	var pslots: Array = hud1["passiveSlots"] as Array
	var stats: Dictionary = hud1["liveStats"] as Dictionary
	_check(wslots.size() == 2 and bool((wslots[0] as Dictionary)["isSignature"]), "weaponSlots includes signature slot 0 + secondary wand")
	_check(pslots.size() == 2 and str((pslots[0] as Dictionary)["kind"]) == "passive" and str((pslots[1] as Dictionary)["kind"]) == "relic", "passiveSlots packs passives + relics cleanly")
	_check(int(stats["maxHp"]) > 0 and int(stats["moveSpeed"]) > 100 and int(stats["powerPct"]) >= 80 and int(stats["pickupRadius"]) >= 80 and int(stats["critPct"]) >= 8, "liveStats exposes full 9 combat stats for Tactical Pause")

	# Evolving a weapon triggers non-blocking celebration banner telemetry
	var evo_opts: Array = gs.call("build_boss_reward_options", 0) as Array
	gs.call("apply_world_skill_pickup", 0, evo_opts[0])
	var hud2: Dictionary = gs.call("build_hud_payload")
	var cel: Dictionary = hud2["lastCelebration"] as Dictionary
	_check(int(hud2["celebrationSeq"]) >= 1 and str(cel.get("kind", "")) == "evo", "weapon evolution emits non-blocking celebration payload")
	var wslots2: Array = hud2["weaponSlots"] as Array
	_check(bool((wslots2[1] as Dictionary)["evolved"]), "weaponSlots marks evolved weapon gold slot")

	# Damage number toggle synced from KampaiBridge gates spawn_damage_popup without hiding status popups
	bridge.call("apply_bridge_in", {"showDamageNumbers": false})
	_check(not bool(gs.get("show_damage_numbers")), "KampaiBridge syncs showDamageNumbers=false to GameState")
	var world := Node2D.new()
	root.add_child(world)
	var pool: Node = pool_cls.new() as Node
	root.add_child(pool)
	pool.call("attach_world", world)
	pool.call("spawn_damage_popup", Vector2(20, 20), "45", Color.WHITE)
	var c_off: Dictionary = pool.call("get_active_counts")
	_check(int(c_off["popups"]) == 0, "spawn_damage_popup skips numeric popup when showDamageNumbers=false")
	pool.call("spawn_popup", Vector2(20, 20), "เกราะแตก!", Color.CYAN)
	var c_status: Dictionary = pool.call("get_active_counts")
	_check(int(c_status["popups"]) == 1, "spawn_popup still displays tactical status text when damage numbers are off")
	bridge.call("apply_bridge_in", {"showDamageNumbers": true})
	_check(bool(gs.get("show_damage_numbers")), "KampaiBridge restores showDamageNumbers=true cleanly")
	pool.queue_free()
	world.queue_free()
	return true

func test_v8_hibit_sprites_external_tileset_and_mastered_audio() -> bool:
	# 1. Hero Mage 6-state Hi-bit SpriteFrames exported by Forge generate2dsprite
	var mage_sf: SpriteFrames = PixelArt.get_hero_frames("mage")
	_check(mage_sf != null, "hero_mage Hi-bit SpriteFrames loads")
	for st: StringName in [&"idle", &"run", &"attack", &"dash", &"hurt", &"down"]:
		_check(mage_sf != null and mage_sf.has_animation(st) and mage_sf.get_frame_count(st) >= 2, "hero_mage has multi-frame animation: " + String(st))

	# 2. Boss Slime King + 4 Swarm Monsters 3-state Hi-bit SpriteFrames
	var king_sf: SpriteFrames = PixelArt.get_enemy_frames("boss_slime_king", true, ["boss_slime_0"])
	_check(king_sf != null and king_sf.has_animation(&"move") and king_sf.has_animation(&"attack") and king_sf.has_animation(&"stun"), "boss_slime_king has 3-state Hi-bit SpriteFrames (move/attack/stun)")
	for mob_id: String in ["slime", "mitosis_slime", "swarm_wasp", "orbit_spinner"]:
		var msf: SpriteFrames = PixelArt.get_enemy_frames(mob_id, false, ["slime_0"])
		_check(msf != null and msf.has_animation(&"move") and msf.has_animation(&"attack") and msf.has_animation(&"stun"), "monster %s has 3-state Hi-bit SpriteFrames" % mob_id)

	# 3. Upgraded 4-frame braziers, ornate Math Orb medallion & 4 biome pillars load as ImageTexture
	for pkey: String in ["torch_0", "torch_1", "torch_2", "torch_3", "pillar", "crystal_pillar", "lava_pillar", "ice_pillar", "orb_frame", "chest_0", "chest_1"]:
		var pt: ImageTexture = PixelArt.get_tex(pkey)
		_check(pt != null and pt.get_width() >= 16, "Hi-bit prop texture loads as ImageTexture: " + pkey)

	# 4. Audio buses (Ambience + Master Limiter) & mastered OGG BGM/Ambience/SFX pools
	var synth: Node = root.get_node("AudioSynth")
	_check(AudioServer.get_bus_index(&"Ambience") >= 0, "Ambience bus exists in default_bus_layout.tres")
	_check(AudioServer.get_bus_effect_count(0) >= 1, "Master bus has Limiter safety effect")
	for amb_id: String in ["arena", "forest", "lava", "glacier"]:
		_check((synth.get("_streams") as Dictionary).has("amb_" + amb_id), "mastered Ambience OGG loaded: amb_" + amb_id)
	for step_k: String in ["step_stone", "step_grass", "step_ice"]:
		_check((synth.get("_streams") as Dictionary).has(step_k), "surface footstep pool loaded: " + step_k)
	synth.call("play_footstep", "arcane_temple")
	synth.call("set_bgm_intensity", true)
	synth.call("set_bgm_intensity", false)
	return true

func test_v8_1_level_atmosphere_four_biomes_and_soundscape() -> bool:
	var atmo_keys: Array[String] = [
		"plaza_astrolabe", "plaza_geode_ring", "plaza_foundry_ring", "plaza_clock_dial", "clock_gear_inner",
		"pillar_cracked", "crystal_pillar_bloom", "lava_pillar_molten", "ice_pillar_clockwork",
		"lectern_scrolls", "scholar_slates", "crystal_crate", "crystal_fern",
		"forge_anvil", "slag_pile", "ice_lantern", "snow_drift",
		"banner_arcane", "banner_glacier", "prop_shadow", "corner_debris_arcane",
		"pool_ripple", "mist_puff",
		"critter_moth_0", "critter_moth_1", "critter_firefly_0", "critter_firefly_1",
		"critter_ember_0", "critter_ember_1", "critter_wisp_0", "critter_wisp_1",
	]
	for k: String in atmo_keys:
		var t: ImageTexture = PixelArt.get_tex(k)
		_check(t != null and t.get_width() >= 8 and t.get_height() >= 8, "v8.1 atmosphere sprite loads: " + k)

	var ts := load("res://tiles/arena_tileset.tres") as TileSet
	var host := Node2D.new()
	root.add_child(host)
	var fl := TileMapLayer.new()
	var dl := TileMapLayer.new()
	var wl := TileMapLayer.new()
	var pr := Node2D.new()
	fl.tile_set = ts
	dl.tile_set = ts
	wl.tile_set = ts
	host.add_child(fl)
	host.add_child(dl)
	host.add_child(wl)
	host.add_child(pr)

	var dummy_hero := Node2D.new()
	dummy_hero.position = Vector2(960.0, 960.0)
	host.add_child(dummy_hero)
	var atmo := AtmosphereDirector.new()

	for bid: String in ["arcane_temple", "crystal_forest", "lava_citadel", "clockwork_glacier"]:
		var layout: Dictionary = BiomeBuilder.build_arena(bid, fl, dl, wl, pr)
		var pvars: Array = layout.get("pillar_variants_used", []) as Array
		_check(pvars.size() >= 2, "biome %s uses >=2 pillar family variants (#54)" % bid)
		_check((layout.get("pool_world_centers", []) as Array).size() == 4, "biome %s returns 4 pool anchors" % bid)
		atmo.build(bid, fl, pr, layout)
		var st: Dictionary = atmo.get_stats()
		_check(int(st["story_props"]) >= 5, "biome %s builds >=5 storytelling props (#01/#06/#50)" % bid)
		_check(int(st["pool_fx"]) == 4, "biome %s attaches localized pool ripples & mist (#18/#25)" % bid)
		_check(int(st["critters"]) >= 8, "biome %s populates habitat critters (#32)" % bid)
		atmo.pulse_biome_event("speed_pad" if bid == "crystal_forest" else ("lava_vent" if bid == "lava_citadel" else ("frost_pulse" if bid == "clockwork_glacier" else "boss_spawn")), Vector2(960.0, 960.0))
		atmo.update_world(0.1, 1, true, true, false, [dummy_hero], fl)

	atmo.clear()
	host.queue_free()

	# Environmental soundscape irregular local accents (#43) & zone modulation (#44/#46/#47)
	var synth: Node = root.get_node("AudioSynth")
	var streams: Dictionary = synth.get("_streams") as Dictionary
	for theme_k: String in ["arena", "forest", "lava", "glacier"]:
		_check(streams.has("amb_acc_%s_0" % theme_k) and streams.has("amb_acc_%s_1" % theme_k), "irregular ambience accents built for " + theme_k)
	synth.call("update_atmosphere_audio", 0.2, "arcane_temple", 0.9, 0.2, 0.5)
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
