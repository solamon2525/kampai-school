extends SceneTree
## Comprehensive Headless Unit & Contract Tests for Shining Math Soul v1.0.

var _passed: int = 0
var _failed: int = 0

func _check(cond: bool, msg: String) -> void:
	if cond:
		_passed += 1
	else:
		_failed += 1
		printerr("FAIL: " + msg)

func _initialize() -> void:
	# 1. Verify autoload order: KampaiJuice MUST load before KampaiBridge!
	var juice: Node = root.get_node_or_null("KampaiJuice")
	var bridge: Node = root.get_node_or_null("KampaiBridge")
	var gs: Node = root.get_node_or_null("GameState")
	var reg: Node = root.get_node_or_null("ContentRegistry")
	_check(juice != null and bridge != null and gs != null and reg != null, "All core autoloads exist")
	if juice and bridge:
		_check(juice.get_index() < bridge.get_index(), "KampaiJuice loads before KampaiBridge")
	if reg:
		reg.reload_all()

	# 2. Verify all 9 JSON registries loaded cleanly
	_check(reg.loaded_ok, "ContentRegistry.loaded_ok == true")
	_check(reg.classes.size() == 8, "8 playable classes loaded")
	_check(reg.palettes.size() == 8, "8 Shining Soul II color palettes loaded")
	_check(reg.souls.size() == 6, "6 Soul Cores (Lv.I-V) loaded")
	_check(reg.monsters.size() == 24, "24 monsters across 6 families loaded")
	_check(reg.bosses.size() == 7, "7 bosses (incl. Deatharte) loaded")
	_check(reg.bosses.has("boss_deatharte"), "Deatharte rival boss registered")
	_check(reg.dungeons.size() == 6, "6 dungeons (4 core + 2 secret) loaded")
	_check(reg.ores.size() == 5, "5 Shining Soul II ores loaded")
	_check(reg.colosseum_ranks.size() == 10, "10 Royal Colosseum ranks loaded")
	_check(reg.skills.size() == 8 and reg.passives.size() == 4, "8 skills + 4 passives loaded")

	# 3. Verify 25-point stat balance across all 8 classes
	for cid: String in reg.class_order:
		var c: Dictionary = reg.classes[cid]
		var total: int = int(c["vit"]) + int(c["spd"]) + int(c["atk"]) + int(c["mag"]) + int(c["agi"])
		_check(total == 25, "Class %s stat sum == 25 (got %d)" % [cid, total])

	# 4. Verify Shining Soul II 3-Ore Blacksmith Forge Formula & Secret Recipes
	var g_basic: Dictionary = ForgeCalculator.compute_grade([
		{"id": "bone", "value": 30}, {"id": "bone", "value": 30}, {"id": "scale", "value": 60}
	])
	_check(int(g_basic["grade"]) == 90 and int(g_basic["tier"]) == 0, "Grade 30/1 + 30/1 + 60/2 = 90 -> Lv.0")

	var g_chaos: Dictionary = ForgeCalculator.compute_grade([
		{"id": "mithril", "value": 1200}, {"id": "dark_matter", "value": 3200}, {"id": "orihalcon", "value": 5000}
	])
	_check(int(g_chaos["grade"]) == 480 and str(g_chaos["secret_recipe"]) == "chaos_weapon", "Mithril+DarkMatter+Orihalcon -> Chaos Weapon (Grade 480)")

	var g_soul: Dictionary = ForgeCalculator.compute_grade([
		{"id": "orihalcon", "value": 5000}, {"id": "orihalcon", "value": 5000}, {"id": "orihalcon", "value": 5000}
	])
	_check(int(g_soul["grade"]) == 600 and str(g_soul["secret_recipe"]) == "soul_set_armor" and int(g_soul["tier"]) == 3, "Orihalcon x3 >= 500 -> Soul Set Lv.3")

	var rng_f := RandomNumberGenerator.new()
	rng_f.seed = 42
	var forged_bonus: Dictionary = ForgeCalculator.forge_from_ores([
		{"id": "mithril", "value": 1200}, {"id": "dark_matter", "value": 3200}, {"id": "orihalcon", "value": 5000}
	], "weapon", true, rng_f)
	_check(int(forged_bonus["plus"]) >= 1 and bool(forged_bonus["chaos_bonus"]), "Correct math forge grants +1..+3 bonus & Chaos bonus")

	# 5. Verify 6-Element Combat Matrix, Boss Armor, Shield & Burst Cap
	var weak_res: Dictionary = CombatSystem.resolve_damage({
		"raw_dmg": 100.0, "element": "light", "weak_to": "light", "resist": "dark",
		"family": "undead_crypt", "is_boss": false, "wrong_penalty_tier": 0, "crit_chance": 0.0
	})
	_check(float(weak_res["damage"]) > 180.0, "Light vs Undead weak_to deals super-effective damage")

	var boss_cap: Dictionary = CombatSystem.resolve_damage({
		"raw_dmg": 9999.0, "element": "fire", "weak_to": "ice", "resist": "fire",
		"family": "chaos_legion", "is_boss": true, "boss_max_hp": 1000.0, "boss_armor": 0.2,
		"is_burst": true, "crit_chance": 0.0
	})
	_check(float(boss_cap["damage"]) <= 160.1, "Boss burst damage capped at <= 16% max HP")

	# 6. Verify Solo Run: Timed Math, ? Mystery Appraisal, Wrong Penalty, No-Drop Curse & 3-Room Warp
	gs.start_run({
		"mode": "solo", "seed": 2026, "dungeon_id": "goblin_fort",
		"class_p1": "dragonute", "palette_p1": "crimson_flame", "soul_id": "flame_dragon",
		"equipped_gear": {"weapon": forged_bonus},
	})
	_check(gs.players.size() == 1 and gs.room_index == 1 and gs.room_total == 3, "Solo dungeon starts at Room 1/3")
	_check(not gs.equipped_gear.is_empty(), "Solo mode keeps equipped forged gear")

	# Test ? Mystery Gear Appraisal via correct Math Orb
	var myst: Dictionary = ForgeCalculator.roll_mystery_gear(gs.rng, 2, false, true)
	_check(gs.add_mystery_item(myst) and gs.mystery_bag.size() == 1, "Added ? mystery item to bag")
	var ok_res: Dictionary = gs.register_math_correct(0)
	_check(gs.mystery_bag.is_empty() and gs.run_appraised.size() == 1 and not (ok_res["appraised"] as Dictionary).is_empty(), "Correct math orb immediately appraises ? mystery gear")
	_check(gs.soul_gauge >= 24.9, "Correct math orb charges Soul Gauge +25%")

	# Test Wrong Answer Penalty & Loot Lockout
	var q_sample: Dictionary = MathDirector.next_question(gs.rng, 1, "ป.4", "all", gs.mistake_queue, false)
	gs.register_math_wrong(q_sample)
	_check(gs.wrong_penalty_tier == 1 and gs.loot_locked == true, "Wrong answer enables penalty tier 1 & loot_locked")
	_check(gs.mistake_queue.size() == 1, "Solo wrong answer queued for spaced retry")
	_check(gs.add_xp(50, 0) == false, "XP blocked while loot_locked")
	gs.register_math_correct(0)
	_check(gs.loot_locked == false and gs.wrong_penalty_tier == 0, "Correct answer lifts loot_locked & lowers penalty tier")

	# Test 3-Room Warp Progression
	_check(gs.advance_to_next_room() and gs.room_index == 2, "Warp Gate advances Room 1 -> Room 2")
	_check(gs.advance_to_next_room() and gs.room_index == 3 and gs.is_current_room_boss(), "Warp Gate advances Room 2 -> Boss Room 3")

	# 7. Verify Online PvP Fairness Normalization & Seed Masking
	gs.start_run({
		"mode": "online", "seed": -99999, "dungeon_id": "chaos_citadel", "advance_mode": true,
		"class_p1": "ninja", "soul_id": "chaos_equation", "equipped_gear": {"weapon": forged_bonus},
	})
	_check(gs.run_seed > 0, "Online seed masked to positive 32-bit")
	_check(gs.equipped_gear.is_empty() and gs.soul_id == "flame_dragon" and not gs.advance_mode, "Online mode normalizes gear/Soul/NG+ for 100% fairness")
	gs.register_math_wrong(q_sample)
	_check(gs.mistake_queue.is_empty(), "Online mode disables mistake_queue re-queue")

	# 8. Verify Colosseum 10 Ranks & Single Loss-Path round_ended(false) Emission
	gs.start_run({"mode": "colosseum", "colosseum_rank": 5, "seed": 777, "class_p1": "brawler"})
	_check(gs.is_colosseum() and gs.colosseum_rank == 5 and gs.is_current_room_boss(), "Colosseum Rank 5 starts Deatharte duel")
	var ended_count: Array[int] = [0]
	var ended_won: Array[bool] = [true]
	var cb := func(won: bool, _cause: String) -> void:
		ended_count[0] += 1
		ended_won[0] = won
	gs.round_ended.connect(cb)
	gs.finish_round(false, "defeated")
	gs.finish_round(false, "duplicate_guard")
	_check(ended_count[0] == 1 and ended_won[0] == false, "Loss-path round_ended(false) emits strictly once")

	# 9. Verify Procedural PixelArt generates valid textures for all 8 heroes, 24 mobs & 7 bosses
	for cid: String in reg.class_order:
		var t: Texture2D = PixelArt.get_tex("hero_%s_idle_0" % cid)
		_check(t != null and t.get_width() == 22, "Hero sprite valid: " + cid)
	for mid: String in reg.monster_order:
		var tm: Texture2D = PixelArt.get_tex("mob_%s_0" % mid)
		_check(tm != null and tm.get_width() == 20, "Monster sprite valid: " + mid)
	for bid: String in reg.bosses.keys():
		var tb: Texture2D = PixelArt.get_tex("%s_0" % bid)
		_check(tb != null and tb.get_width() == 34, "Boss sprite valid: " + bid)

	# 10. Verify main.tscn loads & instantiates cleanly (compiles main.gd, hero.gd, enemy.gd, weapon_system.gd)
	var main_packed: PackedScene = load("res://scenes/main.tscn")
	_check(main_packed != null, "main.tscn loads cleanly")
	if main_packed:
		var inst: Node = main_packed.instantiate()
		_check(inst != null and inst.get_node_or_null("YSortRoot") != null, "main.tscn instantiates with YSortRoot")
		if inst:
			inst.free()

	print("Shining Math Soul Tests: %d passed, %d failed" % [_passed, _failed])
	quit(0 if _failed == 0 else 1)
