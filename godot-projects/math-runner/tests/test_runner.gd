extends SceneTree

const FIXED_DT: float = 1.0 / 60.0

var passed: int = 0
var failed: int = 0

func _check(cond: bool, label: String) -> void:
	if cond:
		passed += 1
	else:
		failed += 1
		push_error("FAIL: " + label)

func _initialize() -> void:
	call_deferred("_run_all_tests")

func _run_all_tests() -> void:
	for test_name: String in [
		"test_autoload_order_and_audio_buses",
		"test_jump_kinematics_variable_cut_and_asymmetric_fall",
		"test_coyote_time_and_jump_buffer",
		"test_slide_fast_fall_and_slide_jump_cancel",
		"test_math_dash_iframes_cooldown_and_hero_traits",
		"test_25d_collision_isolation",
		"test_zero_drop_input_bridge",
		"test_restart_bridge_sync_and_hold_isolation",
		"test_overlapping_hit_stop_guard",
		"test_pvp_parity_and_seeded_rng",
		"test_object_pool_and_main_scene",
	]:
		var res: Variant = await call(test_name)
		if res != true:
			failed += 1
			push_error("FAIL runtime error in " + test_name)

	print("Godot Tests: %d passed, %d failed" % [passed, failed])
	quit(1 if failed > 0 else 0)

func _make_runner(start_lane: int = 1, base_x: float = 136.0) -> Node2D:
	var cls: GDScript = load("res://scripts/runner_controller.gd") as GDScript
	if cls == null:
		return null
	var r: Node2D = cls.new() as Node2D
	if r == null:
		return null
	if "use_input_map" in r:
		r.set("use_input_map", false)
	if "start_lane" in r:
		r.set("start_lane", start_lane)
	if "base_x" in r:
		r.set("base_x", base_x)
	root.add_child(r)
	if r.has_method("reset_state"):
		r.call("reset_state")
	return r

func _step_runner(r: Node2D, steps: int, dt: float = FIXED_DT) -> void:
	if not r.has_method("step_physics"):
		return
	for _i: int in range(steps):
		r.call("step_physics", dt)

func test_autoload_order_and_audio_buses() -> bool:
	var cr: Node = root.get_node_or_null("ContentRegistry")
	var gs: Node = root.get_node_or_null("GameState")
	var ka: Node = root.get_node_or_null("KampaiAudio")
	var kj: Node = root.get_node_or_null("KampaiJuice")
	var kb: Node = root.get_node_or_null("KampaiBridge")
	_check(cr != null and gs != null and ka != null and kj != null and kb != null, "all 5 autoloads exist")
	if cr != null and gs != null and ka != null and kj != null and kb != null:
		_check(
			cr.get_index() < gs.get_index()
			and gs.get_index() < ka.get_index()
			and ka.get_index() < kj.get_index()
			and kj.get_index() < kb.get_index(),
			"autoload order is ContentRegistry -> GameState -> KampaiAudio -> KampaiJuice -> KampaiBridge"
		)

	_check(cr != null and cr.has_method("validate_all"), "ContentRegistry.validate_all exists")
	if cr != null and cr.has_method("validate_all"):
		var vres: Dictionary = cr.call("validate_all") as Dictionary
		_check(bool(vres.get("ok", false)), "ContentRegistry.validate_all ok: " + str(vres.get("errors", [])))
		for getter: String in ["get_hero", "get_biome", "get_boss", "get_obstacle", "get_powerup"]:
			_check(cr.has_method(getter), "ContentRegistry.%s exists" % getter)
			if cr.has_method(getter):
				var item: Variant = cr.call(getter, "__missing__")
				_check(typeof(item) == TYPE_DICTIONARY and (item as Dictionary).is_empty(), "%s returns empty dict for unknown id" % getter)

	var expected_buses: Array[StringName] = [&"Master", &"MusicDuck", &"Music", &"SFX", &"UI", &"Ambience"]
	_check(AudioServer.bus_count == 6, "exact 6 audio buses configured (got %d)" % AudioServer.bus_count)
	for bname: StringName in expected_buses:
		_check(AudioServer.get_bus_index(bname) >= 0, "bus exists: " + String(bname))
	if AudioServer.get_bus_index(&"MusicDuck") >= 0:
		_check(AudioServer.get_bus_send(AudioServer.get_bus_index(&"MusicDuck")) == &"Master", "MusicDuck -> Master")
	if AudioServer.get_bus_index(&"Music") >= 0:
		_check(AudioServer.get_bus_send(AudioServer.get_bus_index(&"Music")) == &"MusicDuck", "Music -> MusicDuck")
	if AudioServer.get_bus_index(&"Ambience") >= 0:
		_check(AudioServer.get_bus_send(AudioServer.get_bus_index(&"Ambience")) == &"MusicDuck", "Ambience -> MusicDuck")
	if AudioServer.get_bus_index(&"SFX") >= 0:
		_check(AudioServer.get_bus_send(AudioServer.get_bus_index(&"SFX")) == &"Master", "SFX -> Master")
	if AudioServer.get_bus_index(&"UI") >= 0:
		_check(AudioServer.get_bus_send(AudioServer.get_bus_index(&"UI")) == &"SFX", "UI -> SFX")

	_check(AudioServer.get_bus_effect_count(0) >= 1, "Master bus has limiter effect")
	if AudioServer.get_bus_effect_count(0) >= 1:
		var eff: AudioEffect = AudioServer.get_bus_effect(0, 0)
		_check(eff is AudioEffectLimiter and AudioServer.is_bus_effect_enabled(0, 0), "Master effect 0 is enabled AudioEffectLimiter")
		if eff is AudioEffectLimiter:
			var lim: AudioEffectLimiter = eff as AudioEffectLimiter
			_check(is_equal_approx(lim.ceiling_db, -1.0), "Limiter ceiling_db == -1.0")
			_check(is_equal_approx(lim.threshold_db, -2.0), "Limiter threshold_db == -2.0")
			_check(is_equal_approx(lim.soft_clip_db, 2.0), "Limiter soft_clip_db == 2.0")

	for act: StringName in [&"p1_up", &"p1_down", &"p1_jump", &"p1_slide", &"p1_dash", &"p2_up", &"p2_down", &"p2_jump", &"p2_slide", &"p2_dash"]:
		_check(InputMap.has_action(act), "InputMap action exists: " + String(act))
	return true

func test_jump_kinematics_variable_cut_and_asymmetric_fall() -> bool:
	var r: Node2D = _make_runner(1, 136.0)
	_check(r != null and r.has_method("request_jump") and r.has_method("step_physics"), "RunnerController implements jump API")
	if r == null or not r.has_method("request_jump") or not r.has_method("step_physics"):
		if r != null:
			r.free()
		return true

	# Check exact constants on script
	var scr: GDScript = r.get_script() as GDScript
	var consts: Dictionary = scr.get_script_constant_map()
	_check(consts.get("LANE_Y", []) == [152.0, 200.0, 248.0, 296.0], "LANE_Y exact [152, 200, 248, 296]")
	_check(is_equal_approx(float(consts.get("JUMP_HEIGHT", 0.0)), 82.0), "JUMP_HEIGHT == 82.0")
	_check(is_equal_approx(float(consts.get("TIME_TO_APEX", 0.0)), 0.27), "TIME_TO_APEX == 0.27")
	_check(is_equal_approx(float(consts.get("FALL_GRAVITY_MULT", 0.0)), 1.85), "FALL_GRAVITY_MULT == 1.85")
	_check(is_equal_approx(float(consts.get("STAND_HURTBOX_H", 0.0)), 36.0), "STAND_HURTBOX_H == 36.0")
	_check(is_equal_approx(float(consts.get("SLIDE_HURTBOX_H", 0.0)), 18.0), "SLIDE_HURTBOX_H == 18.0")

	var events: Array = []
	r.connect("jumped", func(slot: int) -> void: events.append(["jumped", slot]))
	r.connect("landed", func(slot: int, ff: bool) -> void: events.append(["landed", slot, ff]))

	# Full-hold jump
	r.call("request_jump")
	var peak_z: float = 0.0
	var apex_t: float = 0.0
	var total_t: float = 0.0
	var landed_flag: bool = false
	for i: int in range(120):
		r.call("step_physics", FIXED_DT)
		total_t += FIXED_DT
		var z: float = float(r.get("altitude_z"))
		if z > peak_z:
			peak_z = z
			apex_t = total_t
		if bool(r.get("is_grounded")) and total_t > 0.05:
			landed_flag = true
			break
	var fall_t: float = total_t - apex_t
	_check(peak_z >= 79.0 and peak_z <= 85.0, "full jump peak in [79, 85] (got %.2f)" % peak_z)
	_check(apex_t >= 0.24 and apex_t <= 0.32, "time to apex near 0.27s (got %.3f)" % apex_t)
	_check(landed_flag and is_equal_approx(float(r.get("altitude_z")), 0.0), "runner lands cleanly at altitude_z=0")
	_check(fall_t < apex_t, "asymmetric fall faster than rise (rise=%.3f fall=%.3f)" % [apex_t, fall_t])
	_check(events.has(["jumped", 0]) and events.has(["landed", 0, false]), "jumped & normal landed signals emitted")

	# Variable jump cut (release after 0.05s)
	r.call("reset_state")
	r.call("request_jump")
	_step_runner(r, 3) # 0.05s
	r.call("release_jump")
	var cut_peak: float = float(r.get("altitude_z"))
	for _j: int in range(90):
		r.call("step_physics", FIXED_DT)
		cut_peak = maxf(cut_peak, float(r.get("altitude_z")))
		if bool(r.get("is_grounded")):
			break
	_check(cut_peak < peak_z * 0.60, "variable jump cut peak < 60%% full (cut=%.2f full=%.2f)" % [cut_peak, peak_z])

	r.free()
	return true

func test_coyote_time_and_jump_buffer() -> bool:
	var r: Node2D = _make_runner(1, 136.0)
	_check(r != null and r.has_method("set_ground_below"), "RunnerController implements platform ground toggle for coyote test")
	if r == null or not r.has_method("set_ground_below"):
		if r != null:
			r.free()
		return true

	# 1. Coyote success at 0.08s after leaving platform
	r.call("set_ground_below", false)
	_step_runner(r, 5, 0.016) # 0.08s
	var ok_coyote: bool = bool(r.call("request_jump"))
	_check(ok_coyote and float(r.get("vz")) > 0.0, "coyote jump succeeds at 0.08s after leaving platform")

	# 2. Coyote expiry at 0.14s after leaving platform
	r.call("reset_state")
	r.call("set_ground_below", false)
	_step_runner(r, 7, 0.02) # 0.14s
	var late_coyote: bool = bool(r.call("request_jump"))
	_check(not late_coyote and float(r.get("vz")) <= 0.0, "coyote jump fails at 0.14s after leaving platform")

	# 3. Jump buffer pressed ~0.09s before touchdown triggers immediate jump on landing
	r.call("reset_state")
	r.call("request_jump")
	var buffered: bool = false
	var saw_rejump: bool = false
	var rejump_count: Array[int] = [0]
	r.connect("jumped", func(_slot: int) -> void: rejump_count[0] += 1)
	for _k: int in range(100):
		r.call("step_physics", FIXED_DT)
		var z: float = float(r.get("altitude_z"))
		var vz_now: float = float(r.get("vz"))
		if not buffered and vz_now < 0.0 and z > 0.0 and z <= 28.0:
			r.call("request_jump")
			buffered = true
		elif buffered and vz_now > 0.0 and rejump_count[0] >= 1:
			saw_rejump = true
			break
	_check(buffered and saw_rejump and rejump_count[0] == 1, "jump buffer triggers immediate jump on touchdown (rejump_count=%d)" % rejump_count[0])

	r.free()
	return true

func test_slide_fast_fall_and_slide_jump_cancel() -> bool:
	var r: Node2D = _make_runner(2, 136.0)
	_check(r != null and r.has_method("request_slide") and r.has_method("overlaps_25d"), "RunnerController implements slide & overlaps_25d")
	if r == null or not r.has_method("request_slide") or not r.has_method("overlaps_25d"):
		if r != null:
			r.free()
		return true

	var slid_events: Array = []
	var land_events: Array = []
	r.connect("slid", func(slot: int) -> void: slid_events.append(slot))
	r.connect("landed", func(slot: int, ff: bool) -> void: land_events.append([slot, ff]))

	# Standing hits overhead z=[22, 68]
	_check(bool(r.call("overlaps_25d", 136.0, 10.0, 248.0, 22.0, 68.0)), "standing runner hits overhead z=[22, 68]")

	# Ground slide shrinks hurtbox to 18.0 for 0.42s and clears overhead
	r.call("request_slide")
	_check(bool(r.get("is_sliding")) and is_equal_approx(float(r.call("get_current_hurtbox_h")), 18.0), "slide shrinks hurtbox_h to 18.0")
	_check(slid_events.size() == 1 and int(slid_events[0]) == 0, "slid signal emitted")
	_check(not bool(r.call("overlaps_25d", 136.0, 10.0, 248.0, 22.0, 68.0)), "sliding runner clears overhead z=[22, 68]")

	_step_runner(r, 20, 0.02) # 0.40s
	_check(bool(r.get("is_sliding")), "still sliding at 0.40s")
	_step_runner(r, 2, 0.02) # 0.44s
	_check(not bool(r.get("is_sliding")) and is_equal_approx(float(r.call("get_current_hurtbox_h")), 36.0), "slide ends cleanly after 0.42s")

	# Slide-jump cancel
	r.call("request_slide")
	_step_runner(r, 5, 0.016)
	var canceled: bool = bool(r.call("request_jump"))
	_check(canceled and not bool(r.get("is_sliding")) and is_equal_approx(float(r.call("get_current_hurtbox_h")), 36.0) and float(r.get("vz")) > 0.0, "slide-jump cancels cleanly into jump")

	# Airborne fast-fall slam
	r.call("reset_state")
	r.call("request_jump")
	_step_runner(r, 12, FIXED_DT) # ~0.20s in air
	r.call("request_slide")
	_check(float(r.get("vz")) <= -700.0, "airborne slide triggers fast-fall vz <= -700 (got %.1f)" % float(r.get("vz")))
	for _i: int in range(30):
		r.call("step_physics", FIXED_DT)
		if bool(r.get("is_grounded")):
			break
	_check(land_events.has([0, true]), "fast-fall touchdown emits landed(0, true)")

	r.free()
	return true

func test_math_dash_iframes_cooldown_and_hero_traits() -> bool:
	var r: Node2D = _make_runner(1, 136.0)
	_check(r != null and r.has_method("request_dash") and r.has_method("reduce_dash_cooldown"), "RunnerController implements dash API")
	if r == null or not r.has_method("request_dash") or not r.has_method("reduce_dash_cooldown"):
		if r != null:
			r.free()
		return true

	var dashed_events: Array = []
	r.connect("dashed", func(slot: int) -> void: dashed_events.append(slot))

	_check(bool(r.call("request_dash")), "initial dash succeeds")
	_check(dashed_events.size() == 1, "dashed signal emitted")
	_check(bool(r.call("is_invincible")), "dash grants immediate i-frames")
	_check(not bool(r.call("request_dash")), "re-dash blocked during cooldown")

	_step_runner(r, 10, 0.02) # 0.20s
	_check(bool(r.call("is_invincible")), "i-frames still active at 0.20s (< 0.24s)")
	_step_runner(r, 4, 0.02) # 0.28s
	_check(not bool(r.call("is_invincible")), "i-frames expire after 0.24s")

	var cd_before: float = float(r.get("dash_cooldown_timer"))
	_check(cd_before > 1.5, "dash cooldown ticking down from 2.2s (got %.2f)" % cd_before)
	r.call("reduce_dash_cooldown", 0.5)
	var cd_after: float = float(r.get("dash_cooldown_timer"))
	_check(is_equal_approx(cd_after, cd_before * 0.5), "reduce_dash_cooldown(0.5) halves remaining cooldown (%.3f -> %.3f)" % [cd_before, cd_after])

	_step_runner(r, 60, 0.02) # +1.2s, clears cooldown
	_check(bool(r.call("request_dash")), "dash succeeds again after cooldown clears")

	# Hero traits
	r.call("reset_state")
	r.call("apply_hero_traits", {
		"lane_speed_mult": 1.5,
		"dash_cd_mult": 0.75,
		"dash_dist_mult": 1.25,
		"jump_height_mult": 1.15,
		"has_air_glide": true,
		"starting_barrier": 2,
	})
	_check(int(r.get("barrier_charges")) == 2, "starting_barrier trait initializes barrier_charges=2")
	r.call("request_dash")
	_check(is_equal_approx(float(r.get("dash_cooldown_timer")), 2.20 * 0.75), "dash_cd_mult scales cooldown")

	# Jump height mult + air glide
	r.call("request_jump")
	var boosted_peak: float = 0.0
	for _i: int in range(60):
		r.call("step_physics", FIXED_DT)
		boosted_peak = maxf(boosted_peak, float(r.get("altitude_z")))
		if float(r.get("vz")) < 0.0:
			break
	_check(boosted_peak > 90.0, "jump_height_mult=1.15 boosts jump peak > 90 (got %.2f)" % boosted_peak)
	# Activate air glide while falling
	r.set("_jump_held", true)
	r.call("request_jump")
	_step_runner(r, 20, FIXED_DT)
	_check(float(r.get("vz")) >= -110.0, "air glide caps fall velocity gently (got %.1f)" % float(r.get("vz")))

	r.free()
	return true

func test_25d_collision_isolation() -> bool:
	var r: Node2D = _make_runner(2, 136.0)
	_check(r != null and r.has_method("overlaps_25d") and r.has_method("get_hurtbox_z_range"), "RunnerController implements 2.5D collision API")
	if r == null or not r.has_method("overlaps_25d") or not r.has_method("get_hurtbox_z_range"):
		if r != null:
			r.free()
		return true

	# Force Lane 2 (lane_y=248), jumped to altitude_z=65 (screen_y=183, visually near Lane 1 y=200!)
	r.set("lane_y", 248.0)
	r.set("target_lane", 2)
	r.set("altitude_z", 65.0)
	r.set("is_grounded", false)
	r.call("step_physics", 0.0) # sync position without gravity advance
	_check(is_equal_approx(r.position.y, 183.0), "screen_y == lane_y - altitude_z (248 - 65 = 183)")

	var zr: Vector2 = r.call("get_hurtbox_z_range") as Vector2
	_check(is_equal_approx(zr.x, 65.0) and is_equal_approx(zr.y, 101.0), "hurtbox z range is [65, 101]")

	_check(not bool(r.call("overlaps_25d", 136.0, 12.0, 200.0, 0.0, 32.0)), "Lane 2 jumper MUST NOT hit Lane 1 ground obstacle")
	_check(not bool(r.call("overlaps_25d", 136.0, 12.0, 200.0, 0.0, 88.0)), "Lane 2 jumper MUST NOT hit Lane 1 Answer Gate")
	_check(not bool(r.call("overlaps_25d", 136.0, 12.0, 248.0, 0.0, 32.0)), "Lane 2 jumper (z=65) clears Lane 2 ground obstacle (z=[0, 32])")
	_check(bool(r.call("overlaps_25d", 136.0, 12.0, 248.0, 0.0, 88.0)), "Lane 2 jumper (z=65) STILL hits Lane 2 Answer Gate (z=[0, 88])")

	# Lane switch elastic interpolation + rapid double-tap lane buffer
	r.call("reset_state")
	var lane_events: Array = []
	r.connect("lane_changed", func(_slot: int, nl: int) -> void: lane_events.append(nl))
	r.call("request_lane_delta", -1) # 2 -> 1
	r.call("request_lane_delta", -1) # buffered -> chains 1 -> 0
	_step_runner(r, 4, 0.02) # mid first switch
	var mid_y: float = float(r.get("lane_y"))
	_check(mid_y < 248.0 and mid_y > 152.0, "lane_y interpolates smoothly mid-switch (got %.1f)" % mid_y)
	_step_runner(r, 20, 0.02) # finish both buffered switches
	_check(is_equal_approx(float(r.get("lane_y")), 152.0) and int(r.get("target_lane")) == 0, "buffered double lane-up lands cleanly on lane 0 (y=152)")
	_check(lane_events.size() == 2, "lane_changed emitted for both lane switches")

	r.free()
	return true

func test_zero_drop_input_bridge() -> bool:
	var r: Node2D = _make_runner(2, 136.0)
	_check(r != null and r.has_method("apply_bridge_input"), "RunnerController implements apply_bridge_input")
	if r == null or not r.has_method("apply_bridge_input"):
		if r != null:
			r.free()
		return true

	var counts := {"jump": 0, "lane": 0, "dash": 0, "slide": 0}
	r.connect("jumped", func(_s: int) -> void: counts["jump"] += 1)
	r.connect("lane_changed", func(_s: int, _l: int) -> void: counts["lane"] += 1)
	r.connect("dashed", func(_s: int) -> void: counts["dash"] += 1)
	r.connect("slid", func(_s: int) -> void: counts["slide"] += 1)

	var pkt1 := {"laneUpSeq": 1, "jumpSeq": 1, "dashSeq": 1, "jumpHeld": true}
	r.call("apply_bridge_input", pkt1)
	r.call("apply_bridge_input", pkt1)
	r.call("apply_bridge_input", pkt1)
	_check(counts["jump"] == 1 and counts["lane"] == 1 and counts["dash"] == 1, "repeated seq triggers each action exactly once: " + str(counts))

	# Releasing jumpHeld cuts upward velocity
	_step_runner(r, 3, FIXED_DT)
	var vz_before_cut: float = float(r.get("vz"))
	r.call("apply_bridge_input", {"laneUpSeq": 1, "jumpSeq": 1, "dashSeq": 1, "jumpHeld": false})
	_check(float(r.get("vz")) < vz_before_cut * 0.6, "jumpHeld=false triggers variable jump cut")

	# Incrementing laneUpSeq fires again; incrementing dashSeq during cooldown stays blocked
	_step_runner(r, 15, 0.02)
	r.call("apply_bridge_input", {"laneUpSeq": 2, "jumpSeq": 1, "dashSeq": 2, "jumpHeld": false})
	_check(counts["lane"] == 2 and counts["dash"] == 1, "incremented laneUpSeq fires again; dashSeq respects cooldown")

	# Land and verify slideSeq fires once
	_step_runner(r, 60, FIXED_DT)
	r.call("apply_bridge_input", {"slideSeq": 1, "slideHeld": true})
	r.call("apply_bridge_input", {"slideSeq": 1, "slideHeld": true})
	_check(counts["slide"] == 1, "slideSeq triggers slide exactly once")

	r.free()
	return true

func test_restart_bridge_sync_and_hold_isolation() -> bool:
	# 1. Restart with non-zero monotonic seqs via KampaiBridge must fire zero phantom actions on frame 0
	var kb: Node = root.get_node_or_null("KampaiBridge")
	var main_scene: PackedScene = load("res://scenes/main.tscn") as PackedScene
	_check(kb != null and main_scene != null, "KampaiBridge and main.tscn available for restart sync test")
	if kb != null and main_scene != null:
		var mi: Node = main_scene.instantiate()
		root.add_child(mi)
		var p1: Node2D = mi.get_node_or_null("P1Runner") as Node2D
		_check(p1 != null and p1.has_method("sync_input_bridge"), "P1Runner implements sync_input_bridge")
		if p1 != null and p1.has_method("sync_input_bridge"):
			var counts := {"lane": 0, "jump": 0, "slide": 0, "dash": 0}
			p1.connect("lane_changed", func(_s: int, _l: int) -> void: counts["lane"] += 1)
			p1.connect("jumped", func(_s: int) -> void: counts["jump"] += 1)
			p1.connect("slid", func(_s: int) -> void: counts["slide"] += 1)
			p1.connect("dashed", func(_s: int) -> void: counts["dash"] += 1)

			kb.call("apply_bridge_in", {
				"startSeq": 100,
				"mode": "adventure",
				"seed": 777,
				"inputs": {
					"p1": {
						"laneUpSeq": 5,
						"laneDownSeq": 3,
						"jumpSeq": 4,
						"slideSeq": 2,
						"dashSeq": 1,
						"jumpHeld": false,
					}
				},
			})
			_check(
				counts["lane"] == 0 and counts["jump"] == 0 and counts["slide"] == 0 and counts["dash"] == 0
				and bool(p1.get("is_grounded")) and int(p1.get("target_lane")) == 1,
				"restart with non-zero inputs.p1 seqs fires ZERO phantom actions on frame 0: " + str(counts)
			)

			# Subsequent +1 increments trigger cleanly
			kb.call("apply_bridge_in", {
				"startSeq": 100,
				"mode": "adventure",
				"seed": 777,
				"inputs": {
					"p1": {
						"laneUpSeq": 6,
						"laneDownSeq": 3,
						"jumpSeq": 5,
						"slideSeq": 2,
						"dashSeq": 2,
						"jumpHeld": true,
					}
				},
			})
			_check(
				counts["lane"] == 1 and counts["jump"] == 1 and counts["slide"] == 0 and counts["dash"] == 1,
				"incremented seqs (+1) after restart fire cleanly: " + str(counts)
			)

			# p1Input fallback also syncs cleanly on restart without phantom inputs
			kb.call("apply_bridge_in", {
				"startSeq": 101,
				"mode": "adventure",
				"seed": 778,
				"p1Input": {
					"laneUpSeq": 9,
					"laneDownSeq": 4,
					"jumpSeq": 8,
					"slideSeq": 7,
					"dashSeq": 6,
					"jumpHeld": false,
				},
			})
			_check(
				counts["lane"] == 1 and counts["jump"] == 1 and counts["slide"] == 0 and counts["dash"] == 1,
				"restart with p1Input fallback fires ZERO phantom actions on frame 0: " + str(counts)
			)
		mi.free()

	# 2. Unrelated bridge packet jumpHeld=false must NOT cut an InputMap or direct jump
	var r: Node2D = _make_runner(1, 136.0)
	_check(r != null, "RunnerController instantiated for jumpHeld isolation test")
	if r != null:
		r.set("_input_map_jump_held", true)
		r.set("_jump_held", true)
		r.call("request_jump")
		_step_runner(r, 3, FIXED_DT)
		var vz_input_map: float = float(r.get("vz"))
		r.call("apply_bridge_input", {"jumpHeld": false})
		_check(
			is_equal_approx(float(r.get("vz")), vz_input_map),
			"bridge jumpHeld=false does NOT cut active InputMap jump (before=%.2f after=%.2f)" % [vz_input_map, float(r.get("vz"))]
		)

		# Direct jump without InputMap flag also stays uncut by unrelated bridge jumpHeld=false
		r.call("reset_state")
		r.call("request_jump")
		_step_runner(r, 3, FIXED_DT)
		var vz_direct: float = float(r.get("vz"))
		r.call("apply_bridge_input", {"jumpHeld": false})
		_check(
			is_equal_approx(float(r.get("vz")), vz_direct),
			"bridge jumpHeld=false does NOT cut direct jump (before=%.2f after=%.2f)" % [vz_direct, float(r.get("vz"))]
		)

		# Bridge true -> false edge DOES cut a bridge-held jump
		r.call("reset_state")
		r.call("apply_bridge_input", {"jumpSeq": 1, "jumpHeld": true})
		_step_runner(r, 3, FIXED_DT)
		var vz_bridge_before: float = float(r.get("vz"))
		r.call("apply_bridge_input", {"jumpSeq": 1, "jumpHeld": false})
		_check(
			float(r.get("vz")) < vz_bridge_before * 0.6,
			"bridge jumpHeld true->false edge performs variable jump cut (before=%.2f after=%.2f)" % [vz_bridge_before, float(r.get("vz"))]
		)
		r.free()
	return true

func test_overlapping_hit_stop_guard() -> bool:
	var kj: Node = root.get_node_or_null("KampaiJuice")
	_check(kj != null, "KampaiJuice autoload present")
	if kj == null:
		return true

	kj.call("reset")
	_check(is_equal_approx(Engine.time_scale, 1.0), "Engine.time_scale starts at 1.0")

	kj.call("hit_stop", 0.03, 0.1)
	_check(is_equal_approx(Engine.time_scale, 0.1), "first hit_stop sets time_scale=0.1")
	await create_timer(0.01, true, false, true).timeout

	kj.call("hit_stop", 0.09, 0.25)
	_check(is_equal_approx(Engine.time_scale, 0.25), "overlapping hit_stop overrides time_scale=0.25")

	# Wait past first timer's expiry (0.01 + 0.035 = 0.045 > 0.03) but before second expires (0.035 < 0.09)
	await create_timer(0.035, true, false, true).timeout
	_check(is_equal_approx(Engine.time_scale, 0.25), "expired first hit_stop MUST NOT clobber newer hit_stop (got %.3f)" % Engine.time_scale)

	# Wait past second timer's expiry (0.035 + 0.085 = 0.12 > 0.09)
	await create_timer(0.085, true, false, true).timeout
	_check(is_equal_approx(Engine.time_scale, 1.0), "second hit_stop restores Engine.time_scale == 1.0 (got %.3f)" % Engine.time_scale)

	kj.call("hit_stop", 0.04, 0.1)
	kj.call("reset")
	_check(is_equal_approx(Engine.time_scale, 1.0), "KampaiJuice.reset() immediately restores Engine.time_scale == 1.0")
	# Let the invalidated timer expire so headless exit has zero leaked SceneTreeTimer warnings.
	await create_timer(0.06, true, false, true).timeout
	return true

func test_pvp_parity_and_seeded_rng() -> bool:
	var gs: Node = root.get_node_or_null("GameState")
	_check(gs != null and gs.has_method("get_effective_workshop_bonus") and gs.has_method("hash_seed"), "GameState implements parity guard & hash_seed")
	if gs == null or not gs.has_method("get_effective_workshop_bonus") or not gs.has_method("hash_seed"):
		return true

	gs.set("workshop_bonuses", {"coin_mult": 0.25, "start_shield": 1.0})
	gs.set("mode", "adventure")
	_check(not bool(gs.call("is_competitive_mode")), "adventure is non-competitive")
	_check(is_equal_approx(float(gs.call("get_effective_workshop_bonus", "coin_mult", 0.0)), 0.25), "adventure returns workshop bonus")

	for comp_mode: String in ["online", "versus", "daily", "local_2p_rival"]:
		gs.set("mode", comp_mode)
		_check(bool(gs.call("is_competitive_mode")), "%s is competitive" % comp_mode)
		_check(is_equal_approx(float(gs.call("get_effective_workshop_bonus", "coin_mult", 0.0)), 0.0), "%s zeroes workshop bonus" % comp_mode)
		_check(is_equal_approx(float(gs.call("get_effective_workshop_bonus", "start_shield", 1.5)), 1.5), "%s returns default_val cleanly" % comp_mode)

	# Deterministic seeded RNG
	var s_a: int = int(gs.call("hash_seed", 4242, "obstacles"))
	var s_b: int = int(gs.call("hash_seed", 4242, "obstacles"))
	var s_c: int = int(gs.call("hash_seed", 4242, "gates"))
	_check(s_a == s_b and s_a != s_c, "hash_seed deterministic & salt-sensitive")

	gs.set("run_seed", 9001)
	var rng1: RandomNumberGenerator = gs.call("make_rng", "biome_0") as RandomNumberGenerator
	var rng2: RandomNumberGenerator = gs.call("make_rng", "biome_0") as RandomNumberGenerator
	var seq_match: bool = true
	for _i: int in range(8):
		if rng1.randi() != rng2.randi():
			seq_match = false
	_check(seq_match, "make_rng yields identical deterministic sequences for equal seeds")

	# Core signals emit properly
	var sig_hits := {"score": 0, "lives": 0, "streak": 0, "fever": 0, "biome": 0, "start": 0, "end": 0}
	for pair: Array in [
		["score_changed", func(_a: int, _b: int) -> void: sig_hits["score"] += 1],
		["lives_changed", func(_a: int, _b: int) -> void: sig_hits["lives"] += 1],
		["streak_changed", func(_a: int, _b: int) -> void: sig_hits["streak"] += 1],
		["fever_changed", func(_a: bool) -> void: sig_hits["fever"] += 1],
		["biome_changed", func(_a: int) -> void: sig_hits["biome"] += 1],
		["run_started", func(_m: String, _s: int) -> void: sig_hits["start"] += 1],
		["run_ended", func(_w: bool, _r: String) -> void: sig_hits["end"] += 1],
	]:
		_check(gs.has_signal(str(pair[0])), "GameState has signal: " + str(pair[0]))
		if gs.has_signal(str(pair[0])):
			gs.connect(str(pair[0]), pair[1])
	if gs.has_method("start_run"):
		gs.call("start_run", "adventure", 1234)
		gs.call("add_score", 50, 0)
		gs.call("set_lives", 2)
		gs.call("set_streak", 5)
		gs.call("set_fever", true)
		gs.call("set_biome_index", 3)
		gs.call("end_run", true, "clear")
	_check(
		sig_hits["start"] >= 1 and sig_hits["score"] >= 1 and sig_hits["lives"] >= 1
		and sig_hits["streak"] >= 1 and sig_hits["fever"] >= 1 and sig_hits["biome"] >= 1 and sig_hits["end"] >= 1,
		"all 7 GameState lifecycle signals emitted: " + str(sig_hits)
	)
	return true

func test_object_pool_and_main_scene() -> bool:
	var pool_cls: GDScript = load("res://scripts/object_pool.gd") as GDScript
	var holder := Node2D.new()
	root.add_child(holder)
	var pool: Node = pool_cls.new() as Node
	_check(pool != null and pool.has_method("acquire") and pool.has_method("release") and pool.has_method("release_all"), "RunnerObjectPool API exists")
	if pool != null and pool.has_method("configure"):
		root.add_child(pool)
		var made_count: Array = [0]
		var factory := func() -> Node2D:
			made_count[0] = int(made_count[0]) + 1
			var n := Node2D.new()
			n.name = "Item_%d" % int(made_count[0])
			return n
		pool.call("configure", factory, 3, holder)
		var a: Node2D = pool.call("acquire") as Node2D
		var b: Node2D = pool.call("acquire") as Node2D
		var c: Node2D = pool.call("acquire") as Node2D
		var d: Node2D = pool.call("acquire") as Node2D
		_check(a != null and b != null and c != null and d == null, "RunnerObjectPool enforces max_size=3 bound")
		_check(int(pool.call("active_count")) == 3 and int(pool.call("pooled_count")) == 0, "pool counts 3 active / 0 pooled")
		pool.call("release", b)
		pool.call("release", b) # double release must be safe no-op
		_check(int(pool.call("active_count")) == 2 and int(pool.call("pooled_count")) == 1, "double release keeps counts 2 active / 1 pooled")
		var reused: Node2D = pool.call("acquire") as Node2D
		_check(reused == b and int(made_count[0]) == 3, "re-acquire reuses released instance without allocating")
		pool.call("release_all")
		_check(int(pool.call("active_count")) == 0 and int(pool.call("pooled_count")) == 3, "release_all returns all items to pool")
		if pool.has_method("clear"):
			pool.call("clear")
		pool.free()
	elif pool != null:
		pool.free()
	holder.free()

	var runner_scene: PackedScene = load("res://scenes/runner.tscn") as PackedScene
	_check(runner_scene != null, "scenes/runner.tscn loads")
	if runner_scene != null:
		var ri: Node = runner_scene.instantiate()
		_check(ri != null and ri.has_method("step_physics"), "runner.tscn instantiates RunnerController")
		if ri != null:
			ri.free()

	var main_scene: PackedScene = load("res://scenes/main.tscn") as PackedScene
	_check(main_scene != null, "scenes/main.tscn loads")
	if main_scene != null:
		var mi: Node = main_scene.instantiate()
		root.add_child(mi)
		var cam: Camera2D = mi.get_node_or_null("GameCamera") as Camera2D
		var p1: Node2D = mi.get_node_or_null("P1Runner") as Node2D
		var p2: Node2D = mi.get_node_or_null("P2Runner") as Node2D
		_check(cam != null and p1 != null and p2 != null, "main.tscn contains GameCamera, P1Runner, P2Runner")
		if cam != null and p1 != null:
			var p1_pos_before: Vector2 = p1.position
			var kj: Node = root.get_node("KampaiJuice")
			kj.call("reset")
			kj.call("add_trauma", 0.8)
			mi.call("_process", 0.016)
			_check(cam.offset != Vector2.ZERO, "camera shake applies to GameCamera.offset")
			_check(p1.position == p1_pos_before, "camera shake NEVER modifies P1Runner.position")
			kj.call("reset")
		mi.free()
	return true
