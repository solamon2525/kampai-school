# res://tests/test_runner.gd
# godot --headless --path . --script res://tests/test_runner.gd
extends SceneTree

var passed: int = 0
var failed: int = 0

func _initialize() -> void:
	await _run_all()
	print("Siam Voyage Chronicle Godot Tests: %d passed, %d failed" % [passed, failed])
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
	var audio: Node = root.get_node_or_null("KampaiAudio")
	var juice: Node = root.get_node_or_null("KampaiJuice")
	var bridge: Node = root.get_node_or_null("KampaiBridge")

	_check(gs != null and audio != null and juice != null and bridge != null, "all 4 autoloads present")
	if gs == null or juice == null:
		return

	_check(juice.get_index() < bridge.get_index(), "KampaiJuice autoload loads before KampaiBridge")

	var bank: Array = gs.get("QUESTION_BANK")
	_check(bank.size() >= 36, "curriculum bank >= 36 items (got %d)" % bank.size())

	var act_counts: Dictionary = {1: 0, 2: 0, 3: 0}
	for item_v: Variant in bank:
		var item: Dictionary = item_v as Dictionary
		var act_n: int = int(item.get("act", 0))
		act_counts[act_n] = int(act_counts.get(act_n, 0)) + 1
		var choices: Array = item.get("choices", [])
		var correct_idx: int = int(item.get("correct", -1))
		_check(choices.size() == 4, "item %s has 4 choices" % str(item.get("id", "")))
		_check(correct_idx >= 0 and correct_idx < choices.size(), "item %s valid correct index" % str(item.get("id", "")))
		var seen: Dictionary = {}
		for c_v: Variant in choices:
			var cs: String = str(c_v).strip_edges()
			_check(not cs.is_empty() and not seen.has(cs), "item %s unique non-empty distractor" % str(item.get("id", "")))
			seen[cs] = true
		var hint: String = str(item.get("strategyHint", ""))
		_check(not hint.is_empty(), "item %s has strategyHint" % str(item.get("id", "")))
		if correct_idx >= 0 and correct_idx < choices.size():
			var ans_txt: String = str(choices[correct_idx])
			_check(not hint.contains(ans_txt), "item %s strategyHint does not spoil answer" % str(item.get("id", "")))

	_check(int(act_counts.get(1, 0)) >= 10 and int(act_counts.get(2, 0)) >= 10 and int(act_counts.get(3, 0)) >= 10, "all 3 acts have >= 10 items")

	# Deterministic seeding
	gs.call("start_new_round", 8080, "normal")
	var deck_a: Array = gs.call("build_deck_for_act", 1)
	gs.call("start_new_round", 8080, "normal")
	var deck_b: Array = gs.call("build_deck_for_act", 1)
	_check(deck_a.size() >= 10 and deck_a == deck_b, "deterministic RNG seeding matches")

	# Sufficiency meters start balanced
	_check(bool(gs.call("are_meters_balanced")), "sufficiency meters start balanced at 60")

	# Mastery re-queue enabled in normal mode
	gs.call("start_new_round", 1337, "normal")
	var first_item: Dictionary = deck_a[0]
	var wrong_idx: int = (int(first_item["correct"]) + 1) % 4
	gs.call("submit_answer", first_item, wrong_idx)
	_check((gs.get("mistake_queue") as Array).size() == 1, "normal mode queues missed item")
	var popped: Dictionary = gs.call("pop_mistake")
	_check(not popped.is_empty() and str(popped.get("id", "")) == str(first_item.get("id", "")), "pop_mistake returns missed item")

	# Competitive online mode strictly disables mistake re-queue
	gs.call("start_new_round", 1337, "online")
	gs.call("submit_answer", first_item, wrong_idx)
	_check((gs.get("mistake_queue") as Array).is_empty(), "online mode bypasses mistake_queue")

	# KampaiJuice WCAG flash cap & reduce flags
	juice.call("reset")
	juice.set("reduce_flash", false)
	var f1: bool = bool(juice.call("request_flash", Color.WHITE, 0.1))
	var f2: bool = bool(juice.call("request_flash", Color.WHITE, 0.1))
	var f3: bool = bool(juice.call("request_flash", Color.WHITE, 0.1))
	var f4: bool = bool(juice.call("request_flash", Color.WHITE, 0.1))
	_check(f1 and f2 and f3 and (not f4), "KampaiJuice caps flashes at 3 per rolling 1s window")

	juice.call("reset")
	juice.set("reduce_flash", true)
	var rf: bool = bool(juice.call("request_flash", Color.WHITE, 0.1))
	_check(not rf, "KampaiJuice degrades flash when reduce_flash=true")

	juice.set("reduce_shake", true)
	var t_val: float = float(juice.call("add_trauma", 0.8))
	var off: Vector2 = juice.call("sample_camera_offset", 0.016)
	_check(t_val == 0.0 and off == Vector2.ZERO, "KampaiJuice zeroes shake when reduce_shake=true")
	juice.set("reduce_shake", false)

	# Scene load check
	var packed: PackedScene = load("res://scenes/main.tscn")
	_check(packed != null, "main.tscn loads cleanly")
	if packed != null:
		var inst: Node = packed.instantiate()
		root.add_child(inst)
		await process_frame
		inst.queue_free()
		await process_frame
