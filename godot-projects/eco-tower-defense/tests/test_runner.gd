# res://tests/test_runner.gd
# godot --headless --path . --script res://tests/test_runner.gd
extends SceneTree

const GameStateScript := preload("res://autoload/game_state.gd")

var passed: int = 0
var failed: int = 0

func _initialize() -> void:
	await _run_all()
	print("EcoTowerDefense Godot Tests: %d passed, %d failed" % [passed, failed])
	quit(1 if failed > 0 else 0)

func _check(cond: bool, label: String) -> void:
	if cond:
		passed += 1
	else:
		failed += 1
		push_error("FAIL: %s" % label)

func _run_all() -> void:
	await process_frame
	var gs: Node = root.get_node_or_null("GameState")
	var juice: Node = root.get_node_or_null("KampaiJuice")
	var audio: Node = root.get_node_or_null("KampaiAudio")
	var bridge: Node = root.get_node_or_null("KampaiBridge")

	_check(gs != null, "GameState autoload loaded")
	_check(audio != null, "KampaiAudio autoload loaded")
	_check(juice != null, "KampaiJuice autoload loaded")
	_check(bridge != null, "KampaiBridge autoload loaded")
	if gs == null or juice == null:
		return

	_check(juice.get_index() < bridge.get_index(), "KampaiJuice autoload loads before KampaiBridge")

	# 1. Curriculum bank integrity (>= 36 items, 0 duplicate distractors, all 3 acts)
	var report: Dictionary = gs.call("validate_curriculum_bank") as Dictionary
	_check(bool(report.get("valid", false)), "curriculum bank valid: %s" % str(report.get("errors", [])))
	_check(int(report.get("count", 0)) >= 36, "curriculum bank has >= 36 items")

	# 2. Deterministic positive 32-bit RNG seeding
	gs.call("start_new_round", -123456, "online")
	var seed_neg: int = int(gs.get("current_seed"))
	_check(seed_neg > 0 and seed_neg == (-123456 & 0x7FFFFFFF), "negative seed masked to positive 32-bit")

	gs.call("start_new_round", 0, "online")
	_check(int(gs.get("current_seed")) == 1337, "zero seed falls back to 1337")

	gs.call("start_new_round", 5150, "online")
	var q_a: Dictionary = (gs.call("get_current_question") as Dictionary).duplicate(true)
	gs.call("start_new_round", 5150, "online")
	var q_b: Dictionary = (gs.call("get_current_question") as Dictionary).duplicate(true)
	_check(str(q_a.get("id", "")) == str(q_b.get("id", "")), "same seed picks identical first item")
	_check(q_a.get("choices", []) == q_b.get("choices", []), "same seed produces identical choice order")

	# 3. Mastery re-queue enabled in Solo/Practice
	gs.call("start_new_round", 808, "normal")
	var first_q: Dictionary = gs.call("get_current_question") as Dictionary
	var wrong_idx: int = (int(first_q.get("correct", 0)) + 1) % 4
	gs.call("submit_answer", wrong_idx)
	_check((gs.get("mistake_queue") as Array).size() == 1, "solo wrong answer queues mistake")

	# 4. Competitive 'online' mode strictly disables mistake re-queue
	gs.call("start_new_round", 808, "online")
	var online_q: Dictionary = gs.call("get_current_question") as Dictionary
	var online_wrong: int = (int(online_q.get("correct", 0)) + 1) % 4
	gs.call("submit_answer", online_wrong)
	_check((gs.get("mistake_queue") as Array).is_empty(), "online mode strictly disables mistake_queue")

	# 4b. Active eco_energy / TOWER_COSTS economy
	gs.call("start_new_round", 808, "normal")
	var start_en: int = int(gs.get("eco_energy"))
	var solar_cost: int = int(gs.call("get_tower_cost", "solar", 0))
	_check(solar_cost == int(GameStateScript.TOWER_COSTS["solar"]), "get_tower_cost reads TOWER_COSTS")
	_check(bool(gs.call("spend_eco_energy", solar_cost)) and int(gs.get("eco_energy")) == start_en - solar_cost, "spend_eco_energy deducts tower cost")

	# 4c. Loss-path round_finished(false) emission (single-emit guard)
	var loss_events: Array = []
	var on_loss := func(won: bool) -> void: loss_events.append(won)
	gs.connect("round_finished", on_loss)
	gs.call("start_new_round", 808, "normal")
	for _i: int in range(GameStateScript.MAX_LIVES + 2):
		gs.call("damage_eco_base", 1)
	_check(bool(gs.get("game_over")) and int(gs.get("lives")) == 0, "lives depletion sets game_over")
	_check(loss_events.size() == 1 and loss_events[0] == false, "loss path emits round_finished(false) exactly once")
	gs.disconnect("round_finished", on_loss)

	# 5. KampaiJuice WCAG 2.3.1 flash cap & reduce_shake / reduce_flash
	juice.call("reset")
	juice.set("reduce_flash", false)
	var f1: bool = bool(juice.call("request_flash", Color.WHITE, 0.1))
	var f2: bool = bool(juice.call("request_flash", Color.WHITE, 0.1))
	var f3: bool = bool(juice.call("request_flash", Color.WHITE, 0.1))
	var f4: bool = bool(juice.call("request_flash", Color.WHITE, 0.1))
	_check(f1 and f2 and f3 and not f4, "WCAG flash cap allows 3 and degrades 4th")

	juice.call("reset")
	juice.set("reduce_flash", true)
	var fr: bool = bool(juice.call("request_flash", Color.WHITE, 0.1))
	_check(not fr, "reduce_flash degrades immediately")

	juice.set("reduce_shake", true)
	juice.call("add_trauma", 0.9)
	_check((juice.call("sample_camera_offset", 0.016) as Vector2) == Vector2.ZERO, "reduce_shake returns zero offset")

	# 6. main.tscn loads & instantiates cleanly
	var packed: PackedScene = load("res://scenes/main.tscn")
	_check(packed != null, "main.tscn loads cleanly")
	if packed != null:
		var inst: Node = packed.instantiate()
		root.add_child(inst)
		await process_frame
		_check(inst.is_inside_tree(), "main.tscn enters scene tree")
		inst.queue_free()
		await process_frame
