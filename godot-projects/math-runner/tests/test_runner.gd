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
		"test_content_registry_all_7_packs",
		"test_math_director_determinism_requeue_and_synergies",
		"test_track_director_reading_window_and_fair_corridor",
		"test_hazard_and_biome_mechanics",
		"test_boss_director_6_bosses_2_phases_and_telegraphs",
		"test_powerup_system_and_pvp_parity",
		"test_main_scene_m2_full_loop_and_pause",
		"test_fix_round_1_regressions",
		"test_m3_manifest_and_hibit_textures",
		"test_m3_shaders_compile",
		"test_m3_custom_sprite_loader_and_fallback",
		"test_m3_audio_director_buses_biomes_and_ducking",
		"test_m3_parallax_and_reduced_motion",
		"test_m3_fix_round_1_regressions",
		"test_m4_shield_recharge_and_parity",
		"test_m5_biomes_cleared_tracking",
		"test_final_wave_parallax_and_local_rival",
		"test_v51_forge_hero_and_boss_spriteframes",
		"test_v51_forge_obstacles_fx_and_parallaxes",
		"test_v52_hero_14_actions_and_state_machine",
		"test_v53_pixelfx_7_clips_and_wav_sfx_bank",
		"test_v54_fast_pacing_and_staggered_same_lane_gates",
	]:
		var res: Variant = await call(test_name)
		if res != true:
			failed += 1
			push_error("FAIL runtime error in " + test_name)

	# Cleanly kill any active KampaiAudio duck tween and allow one audio mixer tick before quit().
	var ka_exit: Node = root.get_node_or_null("KampaiAudio")
	if ka_exit != null:
		var duck_tw: Variant = ka_exit.get("_duck_tw")
		if duck_tw is Tween and (duck_tw as Tween).is_valid():
			(duck_tw as Tween).kill()
		ka_exit.set("_duck_tw", null)
		ka_exit.set("_is_ducked", false)
	await create_timer(0.08, true, false, true).timeout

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
	await process_frame
	await process_frame # flush cold-boot script/JSON load delta (frame 0 & frame 1) before real-time hit_stop checks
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

func test_content_registry_all_7_packs() -> bool:
	var cr: Node = root.get_node_or_null("ContentRegistry")
	_check(cr != null, "ContentRegistry autoload exists for M2 pack validation")
	if cr == null:
		return true

	if cr.has_method("reload"):
		cr.call("reload")
	var vres: Dictionary = cr.call("validate_all") as Dictionary
	_check(bool(vres.get("ok", false)), "ContentRegistry.validate_all ok for all 7 JSON packs: " + str(vres.get("errors", [])))

	var hero_order: Array = cr.get("hero_order") as Array
	var biome_order: Array = cr.get("biome_order") as Array
	var obs_order: Array = cr.get("obstacle_order") as Array
	var boss_order: Array = cr.get("boss_order") as Array
	var powerup_order: Array = cr.get("powerup_order") as Array
	var synergy_order: Array = cr.get("synergy_order") as Array if "synergy_order" in cr else []
	var pack_order: Array = cr.get("curriculum_pack_order") as Array if "curriculum_pack_order" in cr else []
	var upgrade_order: Array = cr.get("upgrade_order") as Array if "upgrade_order" in cr else []

	_check(hero_order.size() == 6, "exact 6 heroes loaded (got %d)" % hero_order.size())
	_check(biome_order.size() == 6, "exact 6 biomes loaded (got %d)" % biome_order.size())
	_check(obs_order.size() == 12, "exact 12 obstacles loaded (got %d)" % obs_order.size())
	_check(boss_order.size() == 6, "exact 6 bosses loaded (got %d)" % boss_order.size())
	_check(powerup_order.size() == 7, "exact 7 powerups loaded (got %d)" % powerup_order.size())
	_check(synergy_order.size() == 4, "exact 4 operator synergies loaded (got %d)" % synergy_order.size())
	_check(pack_order.size() == 4, "exact 4 curriculum packs loaded (got %d)" % pack_order.size())
	_check(upgrade_order.size() == 6, "exact 6 upgrades loaded (got %d)" % upgrade_order.size())

	for hid: String in ["kla_sprinter", "volt_fox", "hop_frog", "aegis_knight", "magnet_mage", "astro_kid"]:
		var h: Dictionary = cr.call("get_hero", hid) as Dictionary
		_check(not h.is_empty() and str(h.get("name_th", "")).length() > 0, "hero exists with Thai name: " + hid)

	var expected_biomes: Array[String] = [
		"windmill_meadow", "luminous_mushroom", "sun_pyramid",
		"crystal_glacier", "molten_caldera", "starlight_cosmos",
	]
	for i: int in range(expected_biomes.size()):
		var bid: String = expected_biomes[i]
		var b: Dictionary = cr.call("get_biome", bid) as Dictionary
		_check(not b.is_empty() and int(b.get("index", -1)) == i, "biome exists at index %d: %s" % [i, bid])
		if cr.has_method("get_biome_by_index"):
			var by_idx: Dictionary = cr.call("get_biome_by_index", i) as Dictionary
			_check(str(by_idx.get("id", "")) == bid, "get_biome_by_index(%d) == %s" % [i, bid])
		if cr.has_method("get_obstacles_for_biome"):
			var b_obs: Array = cr.call("get_obstacles_for_biome", bid) as Array
			_check(b_obs.size() == 2, "biome %s has 2 signature hazards (got %d)" % [bid, b_obs.size()])
		if cr.has_method("get_boss_for_biome"):
			var b_boss: Dictionary = cr.call("get_boss_for_biome", bid) as Dictionary
			_check(not b_boss.is_empty(), "biome %s has mapped boss" % bid)

	if cr.has_method("get_synergy_for_op"):
		for op: String in ["+", "-", "×", "÷"]:
			var syn: Dictionary = cr.call("get_synergy_for_op", op) as Dictionary
			_check(not syn.is_empty(), "synergy exists for op: " + op)
		var syn_minus: Dictionary = cr.call("get_synergy_for_op", "−") as Dictionary
		_check(str(syn_minus.get("id", "")) == "obstacle_cutter", "Unicode minus resolves to obstacle_cutter")

	if cr.has_method("get_curriculum_pack"):
		for pid: String in ["p1_p2", "p3_p4", "p5_p6", "auto"]:
			_check(not (cr.call("get_curriculum_pack", pid) as Dictionary).is_empty(), "curriculum pack exists: " + pid)

	if cr.has_method("get_upgrade"):
		for uid: String in ["starting_heart", "dash_cooldown", "coin_magnet_range", "shield_recharge", "fever_duration", "star_bonus"]:
			var upg: Dictionary = cr.call("get_upgrade", uid) as Dictionary
			_check(not upg.is_empty() and int(upg.get("max_level", 0)) == 3, "upgrade exists with max_level=3: " + uid)

	# Malformed JSON & non-string/null id safety (must NOT crash or spam stderr)
	_check(cr.has_method("parse_pack_json"), "ContentRegistry.parse_pack_json exists for malformed JSON guard")
	if cr.has_method("parse_pack_json"):
		var bad_json: Dictionary = cr.call("parse_pack_json", "heroes", "{invalid json") as Dictionary
		_check(not bool(bad_json.get("ok", true)) and (bad_json.get("errors", []) as Array).size() > 0, "malformed JSON rejected cleanly")
		var null_id: Dictionary = cr.call("parse_pack_json", "heroes", "{\"heroes\":[{\"id\":null,\"name_th\":\"x\"},{\"id\":123,\"name_th\":\"y\"}]}") as Dictionary
		_check(not bool(null_id.get("ok", true)), "null/numeric ids rejected strictly")
		var dup_id: Dictionary = cr.call("parse_pack_json", "heroes", "{\"heroes\":[{\"id\":\"dup\"},{\"id\":\"dup\"}]}") as Dictionary
		_check(not bool(dup_id.get("ok", true)), "duplicate ids rejected strictly")

	return true

func test_math_director_determinism_requeue_and_synergies() -> bool:
	var md_cls: GDScript = load("res://scripts/systems/math_director.gd") as GDScript
	_check(md_cls != null, "MathDirector script exists")
	if md_cls == null:
		return true

	# 1. 600 seeded runs across grade bands, modes, and equation mode
	var grades: Array[String] = ["p1_p2", "p3_p4", "p5_p6", "auto"]
	var modes: Array[String] = ["add", "sub", "mul", "div", "mixed", "equation"]
	var diffs: Array[String] = ["very_easy", "easy", "hard"]
	var rng := RandomNumberGenerator.new()
	rng.seed = 202601

	var all_ok: bool = true
	var bad_msg: String = ""
	var saw_percent_or_frac: bool = false
	var saw_equation: bool = false
	for i: int in range(600):
		var gf: String = grades[i % grades.size()]
		var mm: String = modes[(i / 4) % modes.size()]
		var df: String = diffs[(i / 24) % diffs.size()]
		var force_eq: bool = (mm == "equation" or (i % 9 == 0))
		var max_c: int = 2 if (i % 5 == 0) else 4
		var p: Dictionary = md_cls.call("generate_problem", rng, gf, mm, df, force_eq, max_c) as Dictionary
		var ans: int = int(p.get("answer", -1))
		var choices: Array = p.get("choices", []) as Array
		var explain: String = str(p.get("explain", ""))
		var prompt: String = str(p.get("prompt", ""))
		if prompt.contains("%") or prompt.contains("/"):
			saw_percent_or_frac = true
		if bool(p.get("is_equation", false)):
			saw_equation = true
		if ans < 0 or choices.size() != max_c or explain.length() < 8 or not str(p.get("id", "")).length() > 0:
			all_ok = false
			bad_msg = "invalid problem #%d: %s" % [i, str(p)]
			break
		var seen: Dictionary = {}
		var has_ans: bool = false
		for cv: Variant in choices:
			var ci: int = int(cv)
			if ci < 0 or seen.has(ci):
				all_ok = false
				bad_msg = "duplicate/negative choice in #%d: %s" % [i, str(choices)]
				break
			seen[ci] = true
			if ci == ans:
				has_ans = true
		if not has_ans:
			all_ok = false
			bad_msg = "choices missing answer in #%d: %s" % [i, str(p)]
			break
	_check(all_ok, "600 seeded MathDirector problems valid: " + bad_msg)
	_check(saw_equation, "equation '?' problems generated")
	_check(saw_percent_or_frac, "p5_p6 friendly percentage/unit-fraction problems generated")

	# 2. Equal seeds yield bit-for-bit identical sequences
	var r1 := RandomNumberGenerator.new()
	r1.seed = 99991
	var r2 := RandomNumberGenerator.new()
	r2.seed = 99991
	var same_seq: bool = true
	for _k: int in range(25):
		var p1: Dictionary = md_cls.call("generate_problem", r1, "p3_p4", "mixed", "easy", false, 4) as Dictionary
		var p2: Dictionary = md_cls.call("generate_problem", r2, "p3_p4", "mixed", "easy", false, 4) as Dictionary
		if str(p1) != str(p2):
			same_seq = false
			break
	_check(same_seq, "MathDirector deterministic for equal seeds")

	# 3. Spaced re-queue at offset +2 in solo (max_retries=2)
	var solo_md: RefCounted = md_cls.new() as RefCounted
	var s_rng := RandomNumberGenerator.new()
	s_rng.seed = 555
	solo_md.call("begin_session", s_rng, {"grade_filter": "p3_p4", "math_mode": "add", "difficulty": "easy", "competitive": false})
	var q0: Dictionary = solo_md.call("next_problem") as Dictionary
	var q0_id: String = str(q0.get("id", ""))
	var miss_res: Dictionary = solo_md.call("record_answer", q0, false) as Dictionary
	_check(bool(miss_res.get("re_queued", false)), "solo wrong answer re-queues missed item")
	_check(str(miss_res.get("explain", "")).length() >= 8, "wrong answer emits Thai explain")
	_check((solo_md.call("get_mistake_log") as Array).size() == 1, "mistake_log records missed item")
	var q1: Dictionary = solo_md.call("next_problem") as Dictionary
	var q2: Dictionary = solo_md.call("next_problem") as Dictionary
	_check(str(q1.get("id", "")) != q0_id, "offset +1 serves a different item before re-queue")
	_check(str(q2.get("id", "")) == q0_id, "offset +2 serves exact missed item (got %s vs %s)" % [str(q2.get("id", "")), q0_id])

	# Max retries cap = 2
	var miss2: Dictionary = solo_md.call("record_answer", q2, false) as Dictionary
	_check(bool(miss2.get("re_queued", false)), "retry 2 still re-queues")
	var _q3: Dictionary = solo_md.call("next_problem") as Dictionary
	var q4: Dictionary = solo_md.call("next_problem") as Dictionary
	_check(str(q4.get("id", "")) == q0_id, "second re-queue also appears at offset +2")
	var miss3: Dictionary = solo_md.call("record_answer", q4, false) as Dictionary
	_check(not bool(miss3.get("re_queued", true)), "third miss hits max_retries=2 and stops re-queueing")

	# 4. Competitive mode disables re-queue (max_retries=0)
	var comp_md: RefCounted = md_cls.new() as RefCounted
	var c_rng := RandomNumberGenerator.new()
	c_rng.seed = 555
	comp_md.call("begin_session", c_rng, {"grade_filter": "p3_p4", "math_mode": "add", "difficulty": "easy", "competitive": true})
	var cq0: Dictionary = comp_md.call("next_problem") as Dictionary
	var cm_res: Dictionary = comp_md.call("record_answer", cq0, false) as Dictionary
	_check(not bool(cm_res.get("re_queued", true)), "competitive mode sets max_retries=0 (no re-queue)")

	# 5. All 4 operator synergies trigger on 2 consecutive same-op correct answers
	var syn_md: RefCounted = md_cls.new() as RefCounted
	var syn_rng := RandomNumberGenerator.new()
	syn_rng.seed = 123
	syn_md.call("begin_session", syn_rng, {"grade_filter": "p1_p2", "math_mode": "mixed", "difficulty": "easy", "competitive": false})
	var expected_syns: Dictionary = {
		"+": "heart_spark",
		"-": "obstacle_cutter",
		"×": "score_surge",
		"÷": "chrono_lens",
	}
	for op: String in expected_syns.keys():
		var fake_p: Dictionary = {"id": "syn_%s" % op, "op": op, "prompt": "1%s1" % op, "answer": 2, "explain": "ตัวอย่างอธิบาย"}
		var res_a: Dictionary = syn_md.call("record_answer", fake_p, true) as Dictionary
		var res_b: Dictionary = syn_md.call("record_answer", fake_p, true) as Dictionary
		_check(str(res_a.get("synergy_triggered", "")) == "", "1st %s answer does not yet trigger synergy" % op)
		_check(str(res_b.get("synergy_triggered", "")) == str(expected_syns[op]), "2nd consecutive %s triggers %s (got %s)" % [op, str(expected_syns[op]), str(res_b.get("synergy_triggered", ""))])

	return true

func test_track_director_reading_window_and_fair_corridor() -> bool:
	var td_cls: GDScript = load("res://scripts/systems/track_director.gd") as GDScript
	_check(td_cls != null, "TrackDirector script exists")
	if td_cls == null:
		return true

	# 1. Reading window guarantees across difficulties and viewports (including 360px & 520px!)
	var min_by_diff: Dictionary = {"very_easy": 6.5, "easy": 6.0, "hard": 5.5}
	for vp: float in [360.0, 520.0, 640.0, 1280.0]:
		var expected_choices: int = 2 if vp <= 520.0 else 4
		_check(int(td_cls.call("get_choice_count", vp)) == expected_choices, "viewport %.0f yields %d choices" % [vp, expected_choices])
		for diff: String in min_by_diff.keys():
			var safe_spd: float = float(td_cls.call("compute_safe_scroll_speed", vp, diff))
			var read_sec: float = float(td_cls.call("compute_read_window_sec", vp, diff, safe_spd, -1.0, 136.0))
			var req_min: float = float(min_by_diff[diff])
			_check(safe_spd > 0.0 and read_sec >= req_min - 0.001, "vp=%.0f diff=%s read_window=%.2fs >= %.2fs (spd=%.1f)" % [vp, diff, read_sec, req_min, safe_spd])

	# 2. 6-beat sawtooth timeline check
	var td: RefCounted = td_cls.new() as RefCounted
	var beat_ids: Array[String] = []
	for bi: int in range(6):
		var beat: Dictionary = td.call("get_beat", bi) as Dictionary
		beat_ids.append(str(beat.get("id", "")))
	_check(beat_ids == ["teach", "flow", "hazard_mix", "fever_sprint", "breather", "boss_gate"], "6-beat sawtooth sequence exact: " + str(beat_ids))

	# 3. 500 consecutive generate_wave() iterations across all 6 biomes — Fair Corridor Guarantee!
	var biomes: Array[String] = [
		"windmill_meadow", "luminous_mushroom", "sun_pyramid",
		"crystal_glacier", "molten_caldera", "starlight_cosmos",
	]
	var w_rng := RandomNumberGenerator.new()
	w_rng.seed = 424242
	var corridor_ok: bool = true
	var read_ok: bool = true
	var fail_detail: String = ""
	for i: int in range(500):
		var bid: String = biomes[i % biomes.size()]
		var beat_d: Dictionary = td.call("get_beat", i) as Dictionary
		var vp_w: float = 360.0 if (i % 4 == 0) else 640.0
		var c_lanes: Array = [1, 2] if vp_w <= 520.0 else [0, 1, 2, 3]
		var correct_lane: int = c_lanes[w_rng.randi_range(0, c_lanes.size() - 1)]
		var diff_s: String = "very_easy" if (i % 3 == 0) else ("easy" if (i % 3 == 1) else "hard")
		var wave: Dictionary = td.call("generate_wave", w_rng, bid, str(beat_d.get("id", "flow")), correct_lane, c_lanes, diff_s, vp_w) as Dictionary
		var req_sec: float = float(min_by_diff[diff_s])
		var r_win: float = float(wave.get("read_window_sec", 0.0))
		if r_win < req_sec - 0.001:
			read_ok = false
			fail_detail = "wave %d read_window %.2f < %.2f" % [i, r_win, req_sec]
			break
		var c_gate_x: float = float(wave.get("correct_gate_x", wave.get("gate_x", 0.0)))
		var actual_c_lane: int = int(wave.get("correct_lane", correct_lane))
		var spd: float = float(wave.get("scroll_speed", 205.0))
		var corridor_start: float = c_gate_x - spd * 1.15
		var blocked: Dictionary = {}
		for obs_v: Variant in (wave.get("obstacles", []) as Array):
			var obs: Dictionary = obs_v as Dictionary
			if bool(obs.get("beneficial", false)):
				continue
			var ox: float = float(obs.get("x", 0.0))
			var hw: float = float(obs.get("half_w", 16.0))
			if ox + hw >= corridor_start and ox - hw <= c_gate_x + 28.0:
				blocked[int(obs.get("lane_index", -1))] = true
		var safe_correct: bool = not blocked.has(actual_c_lane)
		var safe_adj: bool = false
		for adj: int in [actual_c_lane - 1, actual_c_lane + 1]:
			if adj >= 0 and adj < 4 and not blocked.has(adj):
				safe_adj = true
		if not safe_correct or not safe_adj or not bool(td_cls.call("verify_fair_corridor", wave, actual_c_lane)):
			corridor_ok = false
			fail_detail = "wave %d biome=%s correct=%d blocked=%s" % [i, bid, actual_c_lane, str(blocked.keys())]
			break
	_check(read_ok, "all 500 waves satisfy reading window: " + fail_detail)
	_check(corridor_ok, "all 500 waves preserve >= 2 obstacle-free approach lanes (correct + adjacent): " + fail_detail)

	# 4. Competitive mode disables adaptive speed (DDA)
	_check(is_equal_approx(float(td_cls.call("compute_adaptive_speed_mult", 10, true)), 1.0), "competitive mode disables DDA speed scaling")
	_check(float(td_cls.call("compute_adaptive_speed_mult", 10, false)) > 1.0, "non-competitive streak gently scales DDA speed")

	return true

func test_hazard_and_biome_mechanics() -> bool:
	var hs_cls: GDScript = load("res://scripts/systems/hazard_spawner.gd") as GDScript
	var obs_cls: GDScript = load("res://scripts/entities/obstacle.gd") as GDScript
	var cr: Node = root.get_node_or_null("ContentRegistry")
	_check(hs_cls != null and obs_cls != null and cr != null, "HazardSpawner, ObstacleEntity & ContentRegistry available")
	if hs_cls == null or obs_cls == null or cr == null:
		return true

	var container := Node2D.new()
	root.add_child(container)
	var spawner: RefCounted = hs_cls.new() as RefCounted
	spawner.call("configure", container, 24, 32)
	var runner: Node2D = _make_runner(1, 136.0)

	# Jump clears hay_bale & magma_vent
	for oid: String in ["hay_bale", "magma_vent"]:
		var od: Dictionary = cr.call("get_obstacle", oid) as Dictionary
		od["x"] = 136.0
		od["lane_index"] = 1
		od["lane_y"] = 200.0
		od["telegraph_sec"] = 0.0
		runner.call("reset_state")
		runner.call("request_jump")
		_step_runner(runner, 10, FIXED_DT) # high in air
		spawner.call("release_all")
		spawner.call("spawn_obstacle", od)
		var evs_air: Array = spawner.call("check_runner_collisions", runner, null) as Array
		_check(evs_air.is_empty(), "jumping clears " + oid)
		runner.call("reset_state")
		var evs_ground: Array = spawner.call("check_runner_collisions", runner, null) as Array
		_check(evs_ground.size() == 1 and str((evs_ground[0] as Dictionary).get("type", "")) == "hit", "standing runner hit by active " + oid)

	# Magma vent telegraph blocks early damage for 1.2s
	var mv: Dictionary = cr.call("get_obstacle", "magma_vent") as Dictionary
	mv["x"] = 136.0
	mv["lane_index"] = 1
	mv["lane_y"] = 200.0
	spawner.call("release_all")
	var mv_node: Node2D = spawner.call("spawn_obstacle", mv) as Node2D
	runner.call("reset_state")
	_check(not bool(mv_node.call("is_hazard_active")), "magma_vent starts in telegraph state")
	_check((spawner.call("check_runner_collisions", runner, null) as Array).is_empty(), "telegraphed magma_vent does NOT hit early")
	spawner.call("step_all", 1.25, 0.0)
	_check(bool(mv_node.call("is_hazard_active")), "magma_vent activates after 1.2s telegraph")
	_check((spawner.call("check_runner_collisions", runner, null) as Array).size() == 1, "active magma_vent hits standing runner")

	# Slide clears all 4 overhead beams
	for oid: String in ["windmill_beam", "hanging_vine", "icicle_overhang", "laser_gate"]:
		var od: Dictionary = cr.call("get_obstacle", oid) as Dictionary
		od["x"] = 136.0
		od["lane_index"] = 1
		od["lane_y"] = 200.0
		od["telegraph_sec"] = 0.0
		spawner.call("release_all")
		spawner.call("spawn_obstacle", od)
		runner.call("reset_state")
		_check((spawner.call("check_runner_collisions", runner, null) as Array).size() == 1, "standing hits " + oid)
		runner.call("request_slide")
		_check((spawner.call("check_runner_collisions", runner, null) as Array).is_empty(), "sliding clears " + oid)

	# Dash shatters sandstone_pillar & frozen_crate
	for oid: String in ["sandstone_pillar", "frozen_crate"]:
		var od: Dictionary = cr.call("get_obstacle", oid) as Dictionary
		od["x"] = 160.0
		od["lane_index"] = 1
		od["lane_y"] = 200.0
		spawner.call("release_all")
		spawner.call("spawn_obstacle", od)
		runner.call("reset_state")
		runner.call("request_dash")
		var sev: Array = spawner.call("check_runner_collisions", runner, null) as Array
		_check(sev.size() == 1 and str((sev[0] as Dictionary).get("type", "")) == "shatter", "dash shatters " + oid)

	# Spore trampoline bounces runner to z >= 75
	var sp_data: Dictionary = cr.call("get_obstacle", "spore_trampoline") as Dictionary
	sp_data["x"] = 136.0
	sp_data["lane_index"] = 1
	sp_data["lane_y"] = 200.0
	spawner.call("release_all")
	spawner.call("spawn_obstacle", sp_data)
	runner.call("reset_state")
	var bounce_ev: Array = spawner.call("check_runner_collisions", runner, null) as Array
	_check(bounce_ev.size() == 1 and str((bounce_ev[0] as Dictionary).get("type", "")) == "bounce", "spore_trampoline triggers bounce")
	var b_peak: float = 0.0
	for _k: int in range(60):
		runner.call("step_physics", FIXED_DT)
		b_peak = maxf(b_peak, float(runner.get("altitude_z")))
	_check(b_peak >= 75.0, "spore_trampoline bounces runner to z >= 75 (got %.2f)" % b_peak)

	# Quicksand pit slows runner
	var qs_data: Dictionary = cr.call("get_obstacle", "quicksand_pit") as Dictionary
	qs_data["x"] = 136.0
	qs_data["lane_index"] = 1
	qs_data["lane_y"] = 200.0
	spawner.call("release_all")
	spawner.call("spawn_obstacle", qs_data)
	runner.call("reset_state")
	var q_ev: Array = spawner.call("check_runner_collisions", runner, null) as Array
	_check(q_ev.size() == 1 and str((q_ev[0] as Dictionary).get("type", "")) == "slow", "quicksand_pit applies slow debuff")
	_check(float(runner.get("slow_debuff_timer")) > 0.0, "runner slow_debuff_timer active after quicksand")

	# Biome physics: Cosmos low gravity jumps higher than Meadow; Glacier friction slows lane settling
	runner.call("reset_state")
	runner.call("set_biome_modifiers", 1.0, 1.0)
	runner.call("request_jump")
	var meadow_peak: float = 0.0
	for _i: int in range(80):
		runner.call("step_physics", FIXED_DT)
		meadow_peak = maxf(meadow_peak, float(runner.get("altitude_z")))
		if bool(runner.get("is_grounded")):
			break
	runner.call("reset_state")
	runner.call("set_biome_modifiers", 0.80, 1.0)
	runner.call("request_jump")
	var cosmos_peak: float = 0.0
	for _i: int in range(100):
		runner.call("step_physics", FIXED_DT)
		cosmos_peak = maxf(cosmos_peak, float(runner.get("altitude_z")))
		if bool(runner.get("is_grounded")):
			break
	_check(cosmos_peak > meadow_peak + 10.0, "starlight_cosmos 0.80x gravity jumps higher (cosmos=%.1f meadow=%.1f)" % [cosmos_peak, meadow_peak])

	runner.call("reset_state")
	runner.call("set_biome_modifiers", 1.0, 1.0)
	runner.call("request_lane_delta", 1)
	_step_runner(runner, 7, FIXED_DT) # ~0.116s — finished on normal friction
	var normal_done: bool = is_equal_approx(float(runner.get("lane_y")), 248.0)
	runner.call("reset_state")
	runner.call("set_biome_modifiers", 1.0, 0.72)
	runner.call("request_lane_delta", 1)
	_step_runner(runner, 7, FIXED_DT) # ~0.116s — still sliding on ice!
	var ice_done: bool = is_equal_approx(float(runner.get("lane_y")), 248.0)
	_check(normal_done and not ice_done, "crystal_glacier friction=0.72 slows lane settling")

	spawner.call("cleanup")
	runner.free()
	container.free()
	return true

func test_boss_director_6_bosses_2_phases_and_telegraphs() -> bool:
	var bd_cls: GDScript = load("res://scripts/systems/boss_director.gd") as GDScript
	var cr: Node = root.get_node_or_null("ContentRegistry")
	_check(bd_cls != null and cr != null, "BossDirector & ContentRegistry available")
	if bd_cls == null or cr == null:
		return true

	var boss_ids: Array[String] = [
		"gale_mill_guardian", "mycelium_math_king", "sphinx_of_equations",
		"glacier_yeti", "caldera_drake", "chrono_star_emperor",
	]
	for bid: String in boss_ids:
		var bdata: Dictionary = cr.call("get_boss", bid) as Dictionary
		_check(not bdata.is_empty(), "boss loaded: " + bid)
		var bd: RefCounted = bd_cls.new() as RefCounted
		var rng := RandomNumberGenerator.new()
		rng.seed = 31415
		var events: Dictionary = {"phase2": false, "defeated": false, "telegraphed": false, "reward_score": 0}
		bd.connect("boss_phase_changed", func(_id: String, ph: int) -> void:
			if ph == 2:
				events["phase2"] = true
		)
		bd.connect("boss_attack_telegraphed", func(_id: String, _atk: Dictionary) -> void:
			events["telegraphed"] = true
		)
		bd.connect("boss_defeated", func(_id: String, rs: int, _st: int) -> void:
			events["defeated"] = true
			events["reward_score"] = rs
		)

		bd.call("spawn_boss", bdata, rng)
		_check(float(bd.get("telegraph_sec")) >= 1.2, "%s telegraph_sec >= 1.2" % bid)
		var max_hp: int = int(bd.get("max_hp"))
		var expected_hp: int = 4 if bid == "chrono_star_emperor" else 3
		_check(max_hp == expected_hp, "%s shield_layers == %d" % [bid, expected_hp])

		# Wrong answer does ZERO damage
		var wrong_r: Dictionary = bd.call("resolve_answer", false, 1) as Dictionary
		_check(not bool(wrong_r.get("hit", true)) and int(bd.get("hp")) == max_hp, "%s wrong answer deals 0 damage" % bid)

		# Advance time until attack telegraphed & fired
		var fired_any: bool = false
		for _t: int in range(60):
			var fired: Array = bd.call("step", 0.1, 620.0) as Array
			if not fired.is_empty():
				fired_any = true
				break
		_check(bool(events["telegraphed"]) and fired_any, "%s telegraphs and fires attack" % bid)

		# Chip shield layers down with correct answers
		var hits: int = 0
		while bool(bd.get("active")) and hits < 8:
			bd.call("resolve_answer", true, 1)
			hits += 1
		_check(bool(events["phase2"]), "%s transitioned to Phase 2" % bid)
		_check(bool(events["defeated"]) and int(events["reward_score"]) > 0 and hits == max_hp, "%s defeated in %d math cannon hits" % [bid, max_hp])

	return true

func test_powerup_system_and_pvp_parity() -> bool:
	var ps_cls: GDScript = load("res://scripts/systems/powerup_system.gd") as GDScript
	var hs_cls: GDScript = load("res://scripts/systems/hazard_spawner.gd") as GDScript
	var td_cls: GDScript = load("res://scripts/systems/track_director.gd") as GDScript
	var md_cls: GDScript = load("res://scripts/systems/math_director.gd") as GDScript
	var gs: Node = root.get_node_or_null("GameState")
	var cr: Node = root.get_node_or_null("ContentRegistry")
	_check(ps_cls != null and hs_cls != null and gs != null and cr != null, "PowerupSystem deps available")
	if ps_cls == null or hs_cls == null or gs == null or cr == null:
		return true

	var container := Node2D.new()
	root.add_child(container)
	var spawner: RefCounted = hs_cls.new() as RefCounted
	spawner.call("configure", container, 16, 16)
	var runner: Node2D = _make_runner(1, 136.0)
	var ps: RefCounted = ps_cls.new() as RefCounted

	gs.call("start_run", "adventure", 101, 4)
	gs.call("set_lives", 2)
	ps.call("reset")

	ps.call("apply_pickup", "shield_bubble", gs, runner, spawner)
	_check(int(gs.get("shield_layers")) == 1, "shield_bubble adds 1 shield layer")
	ps.call("apply_pickup", "turbo_star", gs, runner, spawner)
	_check(bool(ps.call("is_star_active")) and bool(runner.call("is_invincible")), "turbo_star grants star & invincibility")
	ps.call("apply_pickup", "coin_magnet", gs, runner, spawner)
	_check(bool(ps.call("is_magnet_active")), "coin_magnet activates magnet")
	ps.call("apply_pickup", "double_score", gs, runner, spawner)
	_check(is_equal_approx(float(ps.call("get_score_mult")), 2.0), "double_score sets 2x score mult")
	ps.call("apply_pickup", "slow_hourglass", gs, runner, spawner)
	_check(float(ps.call("get_speed_mult")) < 0.9, "slow_hourglass slows scroll speed")
	ps.call("apply_pickup", "heart_fruit", gs, runner, spawner)
	_check(int(gs.get("lives")) == 3, "heart_fruit restores +1 life")

	# math_bomb clears active hazards
	var hb: Dictionary = cr.call("get_obstacle", "hay_bale") as Dictionary
	hb["x"] = 300.0
	hb["lane_index"] = 1
	hb["lane_y"] = 200.0
	spawner.call("spawn_obstacle", hb)
	var bomb_res: Dictionary = ps.call("apply_pickup", "math_bomb", gs, runner, spawner) as Dictionary
	_check(int(bomb_res.get("cleared", 0)) >= 1, "math_bomb clears active hazards")

	# Timers decay cleanly
	ps.call("step", 10.0, gs)
	_check(not bool(ps.call("is_star_active")) and not bool(ps.call("is_magnet_active")) and is_equal_approx(float(ps.call("get_score_mult")), 1.0), "powerup timers expire cleanly")

	# Competitive parity guard: workshop bonuses zeroed & identical waves/problems for equal seeds
	gs.set("workshop_bonuses", {"starting_heart": 2.0, "dash_cooldown": 0.25, "star_bonus": 0.5})
	for comp_mode: String in ["online", "local_2p_rival"]:
		gs.call("start_run", comp_mode, 77777, 3)
		_check(is_equal_approx(float(gs.call("get_effective_workshop_bonus", "starting_heart", 0.0)), 0.0), "%s disables starting_heart upgrade" % comp_mode)
		_check(is_equal_approx(float(gs.call("get_effective_workshop_bonus", "dash_cooldown", 0.0)), 0.0), "%s disables dash_cooldown upgrade" % comp_mode)

	var td: RefCounted = td_cls.new() as RefCounted
	var rng_a := RandomNumberGenerator.new()
	rng_a.seed = 88888
	var rng_b := RandomNumberGenerator.new()
	rng_b.seed = 88888
	var wave_a: Dictionary = td.call("generate_wave", rng_a, "windmill_meadow", "hazard_mix", 2, [0, 1, 2, 3], "easy", 640.0) as Dictionary
	var wave_b: Dictionary = td.call("generate_wave", rng_b, "windmill_meadow", "hazard_mix", 2, [0, 1, 2, 3], "easy", 640.0) as Dictionary
	var prob_a: Dictionary = md_cls.call("generate_problem", rng_a, "p3_p4", "mixed", "easy", false, 4) as Dictionary
	var prob_b: Dictionary = md_cls.call("generate_problem", rng_b, "p3_p4", "mixed", "easy", false, 4) as Dictionary
	_check(str(wave_a) == str(wave_b) and str(prob_a) == str(prob_b), "equal seeds produce identical waves and problems in competitive mode")

	spawner.call("cleanup")
	runner.free()
	container.free()
	return true

func test_main_scene_m2_full_loop_and_pause() -> bool:
	var kb: Node = root.get_node_or_null("KampaiBridge")
	var gs: Node = root.get_node_or_null("GameState")
	var main_scene: PackedScene = load("res://scenes/main.tscn") as PackedScene
	_check(kb != null and gs != null and main_scene != null, "main.tscn & autoloads ready for M2 full loop test")
	if kb == null or gs == null or main_scene == null:
		return true

	var mi: Node = main_scene.instantiate()
	root.add_child(mi)
	var cam: Camera2D = mi.get_node_or_null("GameCamera") as Camera2D
	_check(cam != null and not cam.ignore_rotation, "GameCamera.ignore_rotation is false so camera roll works")

	# Start adventure run via bridge
	kb.call("apply_bridge_in", {
		"startSeq": 500,
		"mode": "adventure",
		"seed": 2026,
		"heroId": "aegis_knight",
		"gradeFilter": "p3_p4",
		"mathMode": "mixed",
		"difficulty": "easy",
		"viewportW": 640,
		"inputs": {"p1": {"laneUpSeq": 0, "laneDownSeq": 0, "jumpSeq": 0, "slideSeq": 0, "dashSeq": 0, "jumpHeld": false}},
	})
	_check(bool(gs.get("is_running")) and not bool(gs.get("is_paused")), "run started cleanly via KampaiBridge")
	var hud_start: Dictionary = mi.call("get_last_hud_snapshot") as Dictionary
	_check(str(hud_start.get("prompt", "")).length() > 0, "active math prompt populated on HUD snapshot")

	# Step physics and verify elapsed time advances
	for _i: int in range(10):
		mi.call("_physics_process", FIXED_DT)
	var elapsed_before_pause: float = float(gs.get("elapsed_sec"))
	_check(elapsed_before_pause > 0.1, "simulation elapsed_sec advances while running (%.3f)" % elapsed_before_pause)

	# Pause freezes simulation completely
	kb.call("apply_bridge_in", {"startSeq": 500, "paused": true, "mode": "adventure", "seed": 2026})
	_check(bool(gs.get("is_paused")), "pause flag set via bridge")
	var p1: Node2D = mi.get_node_or_null("P1Runner") as Node2D
	var p1_pos_paused: Vector2 = p1.position if p1 != null else Vector2.ZERO
	for _i: int in range(10):
		mi.call("_physics_process", FIXED_DT)
	_check(is_equal_approx(float(gs.get("elapsed_sec")), elapsed_before_pause), "pause freezes elapsed_sec progression")
	_check(p1 != null and p1.position == p1_pos_paused, "pause freezes runner position")

	# Resume & end run -> verify round end payload structure
	kb.call("apply_bridge_in", {"startSeq": 500, "paused": false, "mode": "adventure", "seed": 2026})
	mi.call("force_end_run", false, "test_end")
	var end_payload: Dictionary = mi.call("get_last_round_end_payload") as Dictionary
	_check(end_payload.has("topicStats") and end_payload.has("mistakeLog") and end_payload.has("masteryPct"), "round end payload includes topicStats, mistakeLog, masteryPct")
	_check(end_payload.has("bossesDefeated") and end_payload.has("runnerStars") and end_payload.has("stars"), "round end payload includes progression stats")

	mi.free()
	return true

func test_fix_round_1_regressions() -> bool:
	var kb: Node = root.get_node_or_null("KampaiBridge")
	var gs: Node = root.get_node_or_null("GameState")
	var cr: Node = root.get_node_or_null("ContentRegistry")
	var main_scene: PackedScene = load("res://scenes/main.tscn") as PackedScene
	var ag_cls: GDScript = load("res://scripts/entities/answer_gate.gd") as GDScript
	var td_cls: GDScript = load("res://scripts/systems/track_director.gd") as GDScript
	var bd_cls: GDScript = load("res://scripts/systems/boss_director.gd") as GDScript
	var hs_cls: GDScript = load("res://scripts/systems/hazard_spawner.gd") as GDScript
	_check(kb != null and gs != null and cr != null and main_scene != null and ag_cls != null and td_cls != null and bd_cls != null and hs_cls != null, "Fix Round 1 test deps loaded")
	if kb == null or gs == null or cr == null or main_scene == null or ag_cls == null or td_cls == null or bd_cls == null or hs_cls == null:
		return true

	# 1. Critical #1: Mode transitions adventure -> online -> adventure with starting_heart=3
	var mi: Node = main_scene.instantiate()
	root.add_child(mi)
	kb.call("apply_bridge_in", {
		"startSeq": 901,
		"mode": "adventure",
		"seed": 111,
		"upgrades": {"starting_heart": 3},
		"difficulty": "easy",
		"viewportW": 640,
	})
	_check(int(gs.get("max_lives")) == 8 and int(gs.get("lives")) == 8, "adventure with starting_heart=3 grants 5+3=8 lives (got %d)" % int(gs.get("lives")))

	kb.call("apply_bridge_in", {
		"startSeq": 902,
		"mode": "online",
		"seed": 222,
		"upgrades": {"starting_heart": 3},
		"difficulty": "easy",
		"viewportW": 640,
	})
	_check(int(gs.get("max_lives")) == 3 and int(gs.get("lives")) == 3, "adventure -> online zeroes starting_heart (got %d lives)" % int(gs.get("lives")))

	kb.call("apply_bridge_in", {
		"startSeq": 903,
		"mode": "adventure",
		"seed": 333,
		"upgrades": {"starting_heart": 3},
		"difficulty": "easy",
		"viewportW": 640,
	})
	_check(int(gs.get("max_lives")) == 8 and int(gs.get("lives")) == 8, "online -> adventure restores starting_heart=3 (got %d lives)" % int(gs.get("lives")))

	# 2. Important #1: Active turbo_star MUST NOT drop Answer Gate reading/traversal time below 5.5 / 6.0 / 6.5s
	for pair: Array in [["very_easy", 6.5], ["easy", 6.0], ["hard", 5.5]]:
		var diff_k: String = str(pair[0])
		var req_s: float = float(pair[1])
		kb.call("apply_bridge_in", {
			"startSeq": 910 + int(req_s * 10),
			"mode": "adventure",
			"seed": 444,
			"difficulty": diff_k,
			"viewportW": 640,
		})
		var pw_sys: RefCounted = mi.get("_powerup_system") as RefCounted
		var p1_ref: Node2D = mi.get_node("P1Runner") as Node2D
		pw_sys.call("apply_pickup", "turbo_star", gs, p1_ref, null)
		var gate_x_before: float = float(mi.get("_wave_gate_x"))
		for _f: int in range(60):
			mi.call("_physics_process", FIXED_DT)
		var gate_x_after: float = float(mi.get("_wave_gate_x"))
		var moved_px_per_sec: float = (gate_x_before - gate_x_after) / 1.0
		var effective_read_sec: float = (gate_x_before - 136.0) / maxf(1.0, moved_px_per_sec)
		_check(effective_read_sec >= req_s - 0.05, "turbo_star keeps %s gate read window %.2fs >= %.2fs" % [diff_k, effective_read_sec, req_s])

	# 3. Important #2: hop_frog jumping at full height in starlight_cosmos (0.80x gravity) still overlaps AnswerGate (GATE_Z_MAX=180.0)
	var gate_consts: Dictionary = ag_cls.get_script_constant_map()
	_check(is_equal_approx(float(gate_consts.get("GATE_Z_MAX", 0.0)), 180.0), "AnswerGate.GATE_Z_MAX == 180.0")
	var frog: Node2D = _make_runner(1, 136.0)
	frog.call("apply_hero_traits", cr.call("get_hero", "hop_frog") as Dictionary)
	frog.call("set_biome_modifiers", 0.80, 1.0)
	frog.call("request_jump")
	var apex_z: float = 0.0
	for _k: int in range(60):
		frog.call("step_physics", FIXED_DT)
		var z_now: float = float(frog.get("altitude_z"))
		if z_now >= apex_z:
			apex_z = z_now
		else:
			break
	var gate_node: Node2D = ag_cls.new() as Node2D
	gate_node.call("configure", 136.0, 1, 200.0, 42, true, 0)
	_check(apex_z > 100.0, "hop_frog in starlight_cosmos reaches > 100px (got %.1f)" % apex_z)
	_check(bool(frog.call("overlaps_25d", 136.0, float(gate_node.get("half_w")), 200.0, float(gate_node.get("z_min")), float(gate_node.get("z_max")))), "hop_frog at full cosmos apex (z=%.1f) still overlaps AnswerGate" % apex_z)
	gate_node.free()
	frog.free()

	# 4. Important #3: BossDirector never spawns attacks inside protected corridor lanes & boss defeat clears boss hazards
	var bd: RefCounted = bd_cls.new() as RefCounted
	var b_rng := RandomNumberGenerator.new()
	b_rng.seed = 98765
	bd.call("spawn_boss", cr.call("get_boss", "chrono_star_emperor") as Dictionary, b_rng)
	var protected: Array = [1, 2]
	var violated_corridor: bool = false
	for _s: int in range(300):
		var fired: Array = bd.call("step", 0.1, 540.0, protected, true) as Array
		var bhud: Dictionary = bd.call("get_hud_state") as Dictionary
		var t_lane: int = int(bhud.get("telegraphLane", -1))
		if t_lane >= 0 and protected.has(t_lane):
			violated_corridor = true
			break
		for atk_v: Variant in fired:
			if protected.has(int((atk_v as Dictionary).get("lane_index", -1))):
				violated_corridor = true
				break
		if violated_corridor:
			break
	_check(not violated_corridor, "BossDirector never telegraphs or fires in protected corridor lanes")

	# Verify _on_boss_defeated clears active boss hazards
	var hs_ref: RefCounted = mi.get("_hazard_spawner") as RefCounted
	hs_ref.call("release_all")
	var boss_atk_obs: Dictionary = {"obstacle_id": "laser_sweep", "x": 380.0, "lane_index": 0, "lane_y": 152.0, "z_min": 22.0, "z_max": 68.0, "half_w": 20.0, "counter_action": "slide", "is_boss_attack": true, "beneficial": false}
	hs_ref.call("spawn_obstacle", boss_atk_obs)
	_check(int(hs_ref.call("active_obstacle_count")) >= 1, "active boss hazard present before boss defeat")
	mi.call("_on_boss_defeated", "gale_mill_guardian", 200, 25)
	_check(int(hs_ref.call("active_obstacle_count")) == 0, "boss defeat clears all active boss hazards before advancing biome")

	# 5. Important #4: HUD delta push count during 1.0s boss telegraph (60 physics frames) stays <= 12
	kb.call("apply_bridge_in", {
		"startSeq": 950,
		"mode": "boss_rush",
		"seed": 5555,
		"difficulty": "easy",
		"viewportW": 640,
	})
	var boss_dir_ref: RefCounted = mi.get("_boss_director") as RefCounted
	# Advance until boss telegraph begins
	for _w: int in range(120):
		mi.call("_physics_process", FIXED_DT)
		if int((boss_dir_ref.call("get_hud_state") as Dictionary).get("telegraphLane", -1)) >= 0:
			break
	_check(int((boss_dir_ref.call("get_hud_state") as Dictionary).get("telegraphLane", -1)) >= 0, "boss telegraph active for HUD throttle test")
	mi.call("reset_hud_push_count")
	for _f: int in range(60):
		mi.call("_physics_process", FIXED_DT)
	var push_count: int = int(mi.call("get_hud_push_count"))
	_check(push_count <= 12, "HUD pushes during 1.0s boss telegraph <= 12 (got %d)" % push_count)

	# 6. Important #5: World-space spawn_x clamped <= 720 on DOM viewportW=1280 while preserving read windows, and 360px narrows to 2 choices
	var td_inst: RefCounted = td_cls.new() as RefCounted
	var sp_1280: float = float(td_cls.call("compute_spawn_x", 1280.0))
	_check(sp_1280 <= 720.0, "viewportW=1280 clamps world-space spawn_x <= 720 (got %.1f)" % sp_1280)
	for pair2: Array in [["very_easy", 6.5], ["easy", 6.0], ["hard", 5.5]]:
		var dk: String = str(pair2[0])
		var min_r: float = float(pair2[1])
		var s_1280: float = float(td_cls.call("compute_safe_scroll_speed", 1280.0, dk))
		var rw_1280: float = float(td_cls.call("compute_read_window_sec", 1280.0, dk, s_1280, sp_1280, 136.0))
		_check(rw_1280 >= min_r - 0.001, "vp=1280 diff=%s preserves read window %.2fs >= %.2fs" % [dk, rw_1280, min_r])
	var w_rng := RandomNumberGenerator.new()
	w_rng.seed = 42
	var w_1280: Dictionary = td_inst.call("generate_wave", w_rng, "windmill_meadow", "flow", 1, [0, 1, 2, 3], "easy", 1280.0) as Dictionary
	_check(float(w_1280.get("first_gate_x", 9999.0)) <= 760.0, "generate_wave on vp=1280 spawns first_gate_x <= 760 (got %.1f)" % float(w_1280.get("first_gate_x", 9999.0)))
	var sp_360: float = float(td_cls.call("compute_spawn_x", 360.0))
	var s_360: float = float(td_cls.call("compute_safe_scroll_speed", 360.0, "hard"))
	var rw_360: float = float(td_cls.call("compute_read_window_sec", 360.0, "hard", s_360, sp_360, 136.0))
	_check(int(td_cls.call("get_choice_count", 360.0)) == 2 and rw_360 >= 5.5 - 0.001, "vp=360 narrows to 2 choices and preserves read window %.2fs >= 5.5s" % rw_360)

	# Flush hit_stop SceneTreeTimer started by _on_boss_defeated("large" juice) so headless exit has zero leaked timers.
	var kj: Node = root.get_node_or_null("KampaiJuice")
	if kj != null:
		kj.call("reset")
	await create_timer(0.15, true, false, true).timeout
	mi.free()
	return true

func test_m3_manifest_and_hibit_textures() -> bool:
	var manifest_path: String = "res://assets/asset-manifest.json"
	_check(FileAccess.file_exists(manifest_path), "asset-manifest.json exists")
	_check(FileAccess.file_exists("res://assets/art-direction-brief.md"), "art-direction-brief.md exists")
	if not FileAccess.file_exists(manifest_path):
		return true
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(manifest_path))
	_check(typeof(parsed) == TYPE_DICTIONARY, "asset-manifest.json parses as Dictionary")
	if typeof(parsed) != TYPE_DICTIONARY:
		return true
	var m: Dictionary = parsed as Dictionary

	var check_tex := func(entry: Dictionary, expected_group: String) -> void:
		var path: String = str(entry.get("path", ""))
		var sz_arr: Array = entry.get("size", [0, 0]) as Array
		var ew: int = int(sz_arr[0])
		var eh: int = int(sz_arr[1])
		_check(ResourceLoader.exists(path), "%s exists: %s" % [expected_group, path])
		if ResourceLoader.exists(path):
			var tex: Texture2D = load(path) as Texture2D
			_check(tex != null and tex.get_width() == ew and tex.get_height() == eh, "%s %s exact size %dx%d (got %s)" % [expected_group, path, ew, eh, str(Vector2i(tex.get_width(), tex.get_height())) if tex != null else "null"])

	var check_spriteframes := func(entry: Dictionary, expected_group: String) -> void:
		var path: String = str(entry.get("path", ""))
		var atlas_path: String = str(entry.get("atlas", ""))
		var sz_arr: Array = entry.get("size", [0, 0]) as Array
		var ew: int = int(sz_arr[0])
		var eh: int = int(sz_arr[1])
		_check(ResourceLoader.exists(path), "%s SpriteFrames exists: %s" % [expected_group, path])
		_check(ResourceLoader.exists(atlas_path), "%s atlas exists: %s" % [expected_group, atlas_path])
		if ResourceLoader.exists(atlas_path):
			var tex: Texture2D = load(atlas_path) as Texture2D
			_check(tex != null and tex.get_width() == ew and tex.get_height() == eh, "%s %s exact atlas size %dx%d (got %s)" % [expected_group, atlas_path, ew, eh, str(Vector2i(tex.get_width(), tex.get_height())) if tex != null else "null"])
		if ResourceLoader.exists(path):
			var sf: SpriteFrames = load(path) as SpriteFrames
			_check(sf != null, "%s SpriteFrames loads cleanly: %s" % [expected_group, path])
			if sf != null:
				var req_clips: Array = entry.get("clips", []) as Array
				for cname_v: Variant in req_clips:
					var cname: String = str(cname_v)
					_check(sf.has_animation(cname) and sf.get_frame_count(cname) >= 1, "%s %s has clip %s" % [expected_group, str(entry.get("id", "")), cname])

	var heroes: Array = m.get("heroes", []) as Array
	_check(heroes.size() == 6, "manifest lists 6 heroes")
	for h_v: Variant in heroes:
		check_spriteframes.call(h_v as Dictionary, "hero")

	var biomes: Array = m.get("biomes", []) as Array
	_check(biomes.size() == 6, "manifest lists 6 biomes")
	var biome_tex_count: int = 0
	for b_v: Variant in biomes:
		var layers: Dictionary = (b_v as Dictionary).get("layers", {}) as Dictionary
		for lk: String in ["sky", "far", "mid", "landmark", "track"]:
			_check(layers.has(lk), "biome %s has layer %s" % [str((b_v as Dictionary).get("id", "")), lk])
			if layers.has(lk):
				check_tex.call(layers[lk] as Dictionary, "biome_" + lk)
				biome_tex_count += 1
	_check(biome_tex_count == 30, "all 30 biome parallax textures verified")

	var obstacles: Array = m.get("obstacles", []) as Array
	_check(obstacles.size() == 12, "manifest lists 12 obstacles")
	for o_v: Variant in obstacles:
		check_tex.call(o_v as Dictionary, "obstacle")

	var bosses: Array = m.get("bosses", []) as Array
	_check(bosses.size() == 6, "manifest lists 6 bosses")
	for bs_v: Variant in bosses:
		check_spriteframes.call(bs_v as Dictionary, "boss")

	var props: Array = m.get("props", []) as Array
	_check(props.size() == 6, "manifest lists 6 props")
	for p_v: Variant in props:
		check_tex.call(p_v as Dictionary, "prop")
	return true

func test_m3_shaders_compile() -> bool:
	var specs: Dictionary = {
		"res://shaders/hit_flash.gdshader": {"flash_amount": 0.75, "flash_color": Color.WHITE},
		"res://shaders/speed_lines.gdshader": {"intensity": 0.65, "scroll_time": 1.2, "reduced_motion": 1.0},
		"res://shaders/boss_shield.gdshader": {"shield_ratio": 0.66, "crack_amount": 0.34, "reduced_motion": 1.0},
		"res://shaders/biome_tint.gdshader": {"tint_color": Color(0.2, 0.7, 0.9, 0.14), "time_sec": 2.0, "reduced_motion": 0.0},
	}
	for spath: String in specs.keys():
		_check(ResourceLoader.exists(spath), "shader exists: " + spath)
		var sh: Shader = load(spath) as Shader
		_check(sh != null and sh.code.length() > 30, "shader loads cleanly: " + spath)
		if sh != null:
			var mat := ShaderMaterial.new()
			mat.shader = sh
			var params: Dictionary = specs[spath] as Dictionary
			for pk: String in params.keys():
				mat.set_shader_parameter(pk, params[pk])
			_check(mat.shader == sh, "ShaderMaterial binds cleanly: " + spath)
	return true

func test_m3_custom_sprite_loader_and_fallback() -> bool:
	var loader_cls: GDScript = load("res://scripts/systems/custom_sprite_loader.gd") as GDScript
	_check(loader_cls != null, "CustomSpriteLoader exists")
	if loader_cls == null:
		return true

	# Build a real valid 32x32 RGBA PNG in memory
	var img := Image.create(32, 32, false, Image.FORMAT_RGBA8)
	img.fill(Color("#38bdf8"))
	var png_bytes: PackedByteArray = img.save_png_to_buffer()
	var raw_b64: String = Marshalls.raw_to_base64(png_bytes)
	var data_url: String = "data:image/png;base64," + raw_b64

	var t1: ImageTexture = loader_cls.call("decode_png_base64", raw_b64) as ImageTexture
	_check(t1 != null and t1.get_width() == 32 and t1.get_height() == 32, "raw valid PNG base64 decodes to 32x32 ImageTexture")
	var t2: ImageTexture = loader_cls.call("decode_png_base64", data_url) as ImageTexture
	_check(t2 != null and t2.get_width() == 32 and t2.get_height() == 32, "data-URL PNG base64 decodes to 32x32 ImageTexture")

	# Truncated PNG (missing IEND)
	var trunc_bytes: PackedByteArray = png_bytes.slice(0, maxi(12, png_bytes.size() - 16))
	var trunc_b64: String = Marshalls.raw_to_base64(trunc_bytes)
	# Valid base64 of non-PNG ASCII text
	var fake_b64: String = Marshalls.raw_to_base64("This is definitely not a PNG image payload at all!!".to_utf8_buffer())
	# Wrong mime data URL
	var jpg_url: String = "data:image/jpeg;base64," + raw_b64

	for case_pair: Array in [
		["empty", ""],
		["whitespace", "   \n  "],
		["garbage", "not-valid-base64!!!???###"],
		["non_png", fake_b64],
		["truncated_png", trunc_b64],
		["wrong_mime", jpg_url],
	]:
		var label: String = str(case_pair[0])
		var bad_in: String = str(case_pair[1])
		var res: Variant = loader_cls.call("decode_png_base64", bad_in)
		_check(res == null, "invalid base64 (%s) returns null cleanly" % label)

	# Frame slicing checks for both 8x1 strip and 4x4 grid
	var strip_img := Image.create(512, 64, false, Image.FORMAT_RGBA8)
	var strip_tex := ImageTexture.create_from_image(strip_img)
	var r_dash: Rect2 = loader_cls.call("compute_frame_rect", strip_tex, "dash", 0.0) as Rect2
	_check(is_equal_approx(r_dash.position.x, 384.0) and is_equal_approx(r_dash.size.x, 64.0), "8x1 strip dash rect == (384,0,64,64)")
	var r_grid_jump: Rect2 = loader_cls.call("compute_frame_rect", t1, "jump", 0.25) as Rect2
	_check(is_equal_approx(r_grid_jump.size.x, 8.0) and is_equal_approx(r_grid_jump.position.y, 16.0), "4x4 grid jump rect slices row 2")

	# RunnerController falls back gracefully to built-in Hi-bit hero sprite
	var r: Node2D = _make_runner(1, 136.0)
	r.call("set_hero_sprite", "volt_fox")
	var bad_tex: ImageTexture = loader_cls.call("decode_png_base64", fake_b64) as ImageTexture
	r.call("set_custom_sprite_texture", bad_tex, true)
	_check(not bool(r.call("is_using_custom_sprite")), "RunnerController rejects null custom sprite")
	_check(r.call("get_active_texture") != null and (r.call("get_active_texture") as Texture2D).get_width() == 80, "RunnerController falls back to built-in 80x80 Forge hero frame")
	r.call("set_custom_sprite_texture", t1, true)
	_check(bool(r.call("is_using_custom_sprite")), "RunnerController switches to valid custom ImageTexture")
	var sp_node: Sprite2D = r.call("get_sprite_node") as Sprite2D
	_check(sp_node != null and is_equal_approx(sp_node.region_rect.size.x, 8.0), "RunnerController slices custom 4x4 grid frame")
	var anim_node: AnimatedSprite2D = r.call("get_animated_sprite_node") as AnimatedSprite2D
	_check(anim_node != null and not anim_node.visible and sp_node.visible, "custom override hides AnimatedSprite2D and shows Sprite2D")
	r.call("set_custom_sprite_texture", t1, false)
	_check(not bool(r.call("is_using_custom_sprite")) and anim_node.visible and not sp_node.visible, "toggling custom override false restores Forge AnimatedSprite2D")
	r.free()
	return true

func test_m3_audio_director_buses_biomes_and_ducking() -> bool:
	var ad_cls: GDScript = load("res://scripts/systems/audio_director.gd") as GDScript
	_check(ad_cls != null, "AudioDirector script exists")
	if ad_cls == null:
		return true
	var ad: Node = ad_cls.new() as Node
	root.add_child(ad)

	var bgms: Array = ad.call("get_registered_bgm_ids") as Array
	var sfxs: Array = ad.call("get_registered_sfx_ids") as Array
	_check(bgms.size() == 7, "AudioDirector registers 6 biome BGMs + boss_theme (got %d)" % bgms.size())
	_check(sfxs.size() == 16, "AudioDirector registers 16 SFX (got %d)" % sfxs.size())

	# Every AudioStreamPlayer MUST target an existing bus in default_bus_layout.tres
	var players: Array = ad.call("get_audio_players") as Array
	_check(players.size() >= 8, "AudioDirector creates Music/Ambience/UI/SFX player pool")
	for pv: Variant in players:
		var p: AudioStreamPlayer = pv as AudioStreamPlayer
		var bidx: int = AudioServer.get_bus_index(p.bus)
		_check(bidx >= 0, "AudioStreamPlayer %s targets valid bus %s" % [p.name, String(p.bus)])

	# Synthesize and trigger all 6 biome BGMs + boss_theme
	for bid: String in ["windmill_meadow", "luminous_mushroom", "sun_pyramid", "crystal_glacier", "molten_caldera", "starlight_cosmos"]:
		ad.call("play_biome_bgm", bid)
		_check(str(ad.call("get_current_bgm_id")) == bid, "AudioDirector activates biome BGM: " + bid)
	ad.call("play_boss_bgm")
	_check(str(ad.call("get_current_bgm_id")) == "boss_theme", "AudioDirector activates boss_theme")

	# Fever vertical layer & ducking
	ad.call("set_fever_intensity", true)
	_check(bool(ad.call("is_fever_layer_active")), "Fever shimmer layer activates")
	ad.call("set_fever_intensity", false)
	_check(not bool(ad.call("is_fever_layer_active")), "Fever shimmer layer deactivates")

	ad.call("duck_for_event", 0.5)
	_check(bool(ad.call("is_ducked")), "duck_for_event activates MusicDuck")
	ad.call("clear_duck")
	_check(not bool(ad.call("is_ducked")), "clear_duck restores MusicDuck")

	# Play all 16 SFX keys
	var ka: Node = root.get_node_or_null("KampaiAudio")
	if ka != null:
		ka.set("master_enabled", true)
		ka.set("sfx_enabled", true)
		ka.set("sfx_volume", 1.0)
	var played_ok: int = 0
	for sk: String in sfxs:
		if bool(ad.call("play_sfx", sk, 1.0, 2)):
			played_ok += 1
	_check(played_ok == 16, "all 16 SFX play cleanly (got %d/16)" % played_ok)

	ad.call("stop_all")
	await create_timer(0.20, true, false, true).timeout
	ad.free()
	return true

func test_m3_parallax_and_reduced_motion() -> bool:
	var bp_cls: GDScript = load("res://scripts/systems/biome_parallax.gd") as GDScript
	var ag_cls: GDScript = load("res://scripts/entities/answer_gate.gd") as GDScript
	var kj: Node = root.get_node_or_null("KampaiJuice")
	_check(bp_cls != null, "BiomeParallax script exists")
	if bp_cls == null:
		return true

	var bp: Node2D = bp_cls.new() as Node2D
	root.add_child(bp)
	for bid: String in ["windmill_meadow", "luminous_mushroom", "sun_pyramid", "crystal_glacier", "molten_caldera", "starlight_cosmos"]:
		bp.call("set_biome", bid)
		_check(int(bp.call("get_loaded_layer_count", bid)) == 7, "BiomeParallax loads all 7 layers for " + bid)
		bp.call("step", FIXED_DT, 96.0)

	# Reduced motion caps atmospheric particles
	bp.call("set_reduced_motion_override", false)
	var normal_p: int = int(bp.call("get_active_particle_count"))
	bp.call("set_reduced_motion_override", true)
	var reduced_p: int = int(bp.call("get_active_particle_count"))
	_check(normal_p > reduced_p and reduced_p <= 4, "BiomeParallax caps particles in reduced motion (%d -> %d)" % [normal_p, reduced_p])

	# Runner dash afterimages suppressed under reduced motion
	var r: Node2D = _make_runner(1, 136.0)
	if kj != null:
		kj.set("reduce_flash", false)
		kj.set("reduce_shake", false)
	r.call("request_dash")
	_step_runner(r, 8)
	_check(int(r.call("get_afterimage_count")) >= 1, "dash emits afterimages when reduced motion is off")
	if kj != null:
		kj.set("reduce_flash", true)
	_step_runner(r, 2)
	_check(int(r.call("get_afterimage_count")) == 0, "dash clears afterimages when reduce_flash is on")
	if kj != null:
		kj.set("reduce_flash", false)
		kj.call("reset")

	# Strict No-Spoiler Pedagogy check on AnswerGate textures
	var g_ok: Node2D = ag_cls.new() as Node2D
	var g_bad: Node2D = ag_cls.new() as Node2D
	g_ok.call("configure", 500.0, 0, 152.0, 12, true, 0)
	g_bad.call("configure", 500.0, 1, 200.0, 99, false, 1)
	_check(g_ok.call("get_current_texture") == g_bad.call("get_current_texture"), "AnswerGate uses identical neutral texture BEFORE collision")
	g_ok.call("reveal_result", true)
	g_bad.call("reveal_result", false)
	_check(g_ok.call("get_current_texture") != g_bad.call("get_current_texture"), "AnswerGate swaps to ok/wrong textures ONLY AFTER collision")

	g_ok.free()
	g_bad.free()
	r.free()
	bp.free()
	return true

func test_m3_fix_round_1_regressions() -> bool:
	var obs_cls: GDScript = load("res://scripts/entities/obstacle.gd") as GDScript
	var ad_cls: GDScript = load("res://scripts/systems/audio_director.gd") as GDScript
	var boss_cls: GDScript = load("res://scripts/entities/boss_entity.gd") as GDScript
	var kj: Node = root.get_node_or_null("KampaiJuice")
	var ka: Node = root.get_node_or_null("KampaiAudio")

	# 1. Important #1: Slide obstacle draw rect aligns cleanly with z_min=22.0 (overlapping STAND_HURTBOX_H=36, clearing SLIDE_HURTBOX_H=18)
	for sid: String in ["windmill_beam", "laser_gate"]:
		var obs: Node2D = obs_cls.new() as Node2D
		obs.call("configure", {
			"obstacle_id": sid,
			"counter_action": "slide",
			"x": 300.0,
			"lane_index": 1,
			"z_min": 22.0,
			"z_max": 68.0,
		})
		var drect: Rect2 = obs.call("get_sprite_draw_rect") as Rect2
		_check(is_equal_approx(drect.position.y, -52.0) and is_equal_approx(drect.size.y, 52.0), "%s slide draw rect is Rect2(-26,-52,52,52)" % sid)
		var tex_path: String = "res://assets/sprites/obstacles/%s.png" % sid
		var tex: Texture2D = load(tex_path) as Texture2D
		_check(tex != null, "%s texture loads for bottom-edge alignment check" % sid)
		if tex != null:
			var used: Rect2i = tex.get_image().get_used_rect()
			var visual_bottom_z: float = -(drect.position.y + float(used.end.y) * (drect.size.y / float(tex.get_height())))
			_check(visual_bottom_z > 18.0 and visual_bottom_z < 36.0, "%s visual bottom z=%.1f clears slide (18) and overlaps stand (36)" % [sid, visual_bottom_z])
		obs.free()

	# 2. Important #2: reduce_flash locks hurt-iframe alpha steady (0.65) and telegraph alpha steady,
	#    plus trigger_hit_flash() enforces KampaiJuice.request_flash() rolling 3-flash cap
	var r: Node2D = _make_runner(1, 136.0)
	if kj != null:
		kj.call("reset")
		kj.set("reduce_flash", true)
	r.set("hurt_iframe_timer", 1.0)
	var sp: Sprite2D = r.call("get_sprite_node") as Sprite2D
	var alphas: Array[float] = []
	for _f: int in range(12):
		r.call("step_physics", FIXED_DT)
		alphas.append(sp.modulate.a)
	var steady_hurt: bool = true
	for a_val: float in alphas:
		if not is_equal_approx(a_val, 0.65):
			steady_hurt = false
			break
	_check(steady_hurt, "reduce_flash locks RunnerController hurt-iframe alpha steady at 0.65")

	var tele_obs: Node2D = obs_cls.new() as Node2D
	root.add_child(tele_obs)
	tele_obs.call("configure", {"obstacle_id": "magma_vent", "telegraph_sec": 1.2, "x": 400.0, "lane_index": 1})
	var ta_0: float = float(tele_obs.call("get_telegraph_alpha"))
	tele_obs.call("step", 0.17, 0.0)
	var ta_1: float = float(tele_obs.call("get_telegraph_alpha"))
	tele_obs.call("step", 0.17, 0.0)
	var ta_2: float = float(tele_obs.call("get_telegraph_alpha"))
	_check(is_equal_approx(ta_0, 0.72) and is_equal_approx(ta_1, ta_0) and is_equal_approx(ta_2, ta_0), "reduce_flash locks ObstacleEntity telegraph alpha steady at 0.72")
	tele_obs.free()

	if kj != null:
		kj.call("reset")
		kj.set("reduce_flash", false)
	var r_flashes: Array[float] = []
	for _k: int in range(5):
		r.call("trigger_hit_flash", 0.90)
		r_flashes.append(float(r.call("get_flash_amount")))
	_check(r_flashes[0] > 0.5 and r_flashes[1] > 0.5 and r_flashes[2] > 0.5, "first 3 rapid runner flashes permitted by WCAG cap: " + str(r_flashes))
	_check(r_flashes[3] <= 0.25 and r_flashes[4] <= 0.25, "4th/5th rapid runner flashes degraded by WCAG cap: " + str(r_flashes))

	if kj != null:
		kj.call("reset")
		kj.set("reduce_flash", false)
	var boss: Node2D = boss_cls.new() as Node2D
	root.add_child(boss)
	var b_flashes: Array[float] = []
	for _b: int in range(5):
		boss.call("trigger_hit_flash", 0.95)
		b_flashes.append(float(boss.call("get_flash_amount")))
	_check(b_flashes[0] > 0.5 and b_flashes[2] > 0.5 and b_flashes[3] <= 0.25 and b_flashes[4] <= 0.25, "BossEntity enforces WCAG 3-flash rolling cap: " + str(b_flashes))
	boss.free()
	r.free()

	# 3. Important #3: FeverShimmerPlayer routes to &"Music", so muting KampaiAudio.bgm_enabled silences Fever shimmer immediately
	var ad: Node = ad_cls.new() as Node
	root.add_child(ad)
	ad.call("set_fever_intensity", true)
	var f_player: AudioStreamPlayer = ad.call("get_fever_player") as AudioStreamPlayer
	_check(f_player != null and f_player.bus == &"Music", "FeverShimmerPlayer routes to Music bus")
	_check(AudioServer.get_bus_index(&"Ambience") >= 0, "Ambience bus remains present in default_bus_layout.tres")
	if ka != null:
		var prev_bgm: bool = bool(ka.get("bgm_enabled"))
		ka.set("bgm_enabled", false)
		_check(AudioServer.is_bus_mute(AudioServer.get_bus_index(&"Music")), "muting bgm_enabled mid-Fever mutes Music bus (FeverShimmerPlayer)")
		ka.set("bgm_enabled", prev_bgm)
	ad.call("stop_all")
	await create_timer(0.20, true, false, true).timeout
	ad.free()
	if kj != null:
		kj.call("reset")
	return true

func test_m4_shield_recharge_and_parity() -> bool:
	var main_scene: PackedScene = load("res://scenes/main.tscn") as PackedScene
	var gate_cls: GDScript = load("res://scripts/entities/answer_gate.gd") as GDScript
	var gs: Node = root.get_node_or_null("GameState")
	_check(main_scene != null and gate_cls != null and gs != null, "M4 shield_recharge test dependencies load")
	if main_scene == null or gate_cls == null or gs == null:
		return true

	var m: Node = main_scene.instantiate()
	root.add_child(m)
	var gate: Node2D = gate_cls.new() as Node2D
	gate.call("configure", 136.0, 1, RunnerController.LANE_Y[1], 12, true, 0)
	root.add_child(gate)

	# 1. Adventure mode with shield_recharge Lv.3 (0.45): every 3 correct P1 answers recharges +1 shield (max 2)
	m.call("_on_external_start", 4242, "adventure", {
		"difficulty": "easy",
		"gradeFilter": "auto",
		"mathMode": "mix",
		"heroId": "kla_sprinter",
		"upgrades": {"shield_recharge": 0.45},
	})
	_check(int(gs.get("shield_layers")) == 0, "adventure starts with 0 shield layers for kla_sprinter")
	m.call("_resolve_gate_hit", gate, 0)
	m.call("_resolve_gate_hit", gate, 0)
	_check(int(gs.get("shield_layers")) == 0, "shield_recharge Lv3 does not trigger before 3rd correct answer")
	m.call("_resolve_gate_hit", gate, 0)
	_check(int(gs.get("shield_layers")) == 1, "shield_recharge Lv3 triggers +1 shield on 3rd correct answer in adventure")
	# Cap check: 6 more correct answers must reach 2 and never exceed max 2
	for _i: int in range(6):
		m.call("_resolve_gate_hit", gate, 0)
	_check(int(gs.get("shield_layers")) == 2, "shield_recharge caps strictly at max 2 shield layers")

	# 2. Online competitive mode with shield_recharge Lv.3 payload: parity guard disables recharge completely (0)
	m.call("_on_external_start", 4242, "online", {
		"difficulty": "easy",
		"gradeFilter": "auto",
		"mathMode": "mix",
		"heroId": "kla_sprinter",
		"upgrades": {"shield_recharge": 0.45},
	})
	for _j: int in range(6):
		m.call("_resolve_gate_hit", gate, 0)
	_check(int(gs.get("shield_layers")) == 0, "shield_recharge stays strictly 0 in online competitive mode")

	gate.free()
	var ad: Node = m.call("get_audio_director") as Node
	if ad != null and ad.has_method("stop_all"):
		ad.call("stop_all")
	await create_timer(0.20, true, false, true).timeout
	m.free()
	return true


func test_m5_biomes_cleared_tracking() -> bool:
	var main_scene: PackedScene = load("res://scenes/main.tscn") as PackedScene
	var gs: Node = root.get_node_or_null("GameState")
	_check(main_scene != null and gs != null, "M5 biomesCleared test dependencies load")
	if main_scene == null or gs == null:
		return true

	var m: Node = main_scene.instantiate()
	root.add_child(m)

	# 1. Adventure run clears biome 0 and biome 1 via boss defeats (deduped)
	m.call("_on_external_start", 7777, "adventure", {
		"difficulty": "easy",
		"gradeFilter": "auto",
		"mathMode": "mix",
		"heroId": "kla_sprinter",
		"biomeIndex": 0,
	})
	_check((m.get("_biomes_cleared_this_run") as Array).size() == 0, "new adventure run resets _biomes_cleared_this_run")
	m.call("_on_boss_defeated", "gale_mill_guardian", 200, 25)
	_check(gs.get("biome_index") == 1, "defeating biome 0 boss advances to biome 1")
	m.call("_on_boss_defeated", "mycelium_math_king", 240, 30)
	gs.set("biome_index", 1)
	m.call("_on_boss_defeated", "mycelium_math_king", 240, 30)
	m.call("force_end_run", true, "all_bosses_cleared")
	var payload: Dictionary = m.get("_last_round_end_payload") as Dictionary
	var cleared: Array = payload.get("biomesCleared", []) as Array
	_check(cleared == ["windmill_meadow", "luminous_mushroom"], "onRoundEnd emits deduplicated biomesCleared: " + str(cleared))

	# 2. Starting a new boss_rush run resets _biomes_cleared_this_run cleanly
	m.call("_on_external_start", 8888, "boss_rush", {
		"difficulty": "easy",
		"gradeFilter": "auto",
		"mathMode": "mix",
		"heroId": "kla_sprinter",
		"biomeIndex": 2,
	})
	_check((m.get("_biomes_cleared_this_run") as Array).size() == 0, "boss_rush restart resets _biomes_cleared_this_run")
	m.call("_on_boss_defeated", "sphinx_of_equations", 280, 35)
	m.call("force_end_run", false, "manual")
	var br_payload: Dictionary = m.get("_last_round_end_payload") as Dictionary
	var br_cleared: Array = br_payload.get("biomesCleared", []) as Array
	_check(br_cleared == ["sun_pyramid"], "boss_rush emits cleared biome in onRoundEnd: " + str(br_cleared))

	var ad: Node = m.call("get_audio_director") as Node
	if ad != null and ad.has_method("stop_all"):
		ad.call("stop_all")
	await create_timer(0.20, true, false, true).timeout
	m.free()
	return true


func test_final_wave_parallax_and_local_rival() -> bool:
	var bp_cls: GDScript = load("res://scripts/systems/biome_parallax.gd") as GDScript
	var main_scene: PackedScene = load("res://scenes/main.tscn") as PackedScene
	var gs: Node = root.get_node_or_null("GameState")
	_check(bp_cls != null and main_scene != null and gs != null, "final wave test dependencies load")
	if bp_cls == null or main_scene == null or gs == null:
		return true

	# 1. Expanded viewport parallax coverage (-320..960, -140..500)
	var bp: Node2D = bp_cls.new() as Node2D
	root.add_child(bp)
	_check(bp.has_method("get_layer_bounds") and bp.has_method("get_coverage_rect"), "BiomeParallax exposes coverage helpers")
	var cov: Rect2 = bp.call("get_coverage_rect") as Rect2
	_check(
		is_equal_approx(cov.position.x, -320.0)
		and is_equal_approx(cov.end.x, 960.0)
		and is_equal_approx(cov.size.x, 1280.0)
		and is_equal_approx(cov.position.y, -140.0)
		and is_equal_approx(cov.end.y, 500.0),
		"BiomeParallax total coverage spans x=-320..960, y=-140..500 (got %s)" % str(cov)
	)
	var bounds: Dictionary = bp.call("get_layer_bounds") as Dictionary
	var sky_r: Rect2 = bounds.get("sky", Rect2()) as Rect2
	var gnd_r: Rect2 = bounds.get("ground", Rect2()) as Rect2
	var fg_r: Rect2 = bounds.get("foreground", Rect2()) as Rect2
	_check(is_equal_approx(sky_r.position.y, -140.0) and is_equal_approx(sky_r.end.y, 148.0), "BiomeParallax sky spans y=-140..148")
	_check(is_equal_approx(gnd_r.position.y, 126.0) and is_equal_approx(gnd_r.end.y, 500.0), "BiomeParallax ground spans y=126..500")
	_check(is_equal_approx(fg_r.position.y, 320.0) and is_equal_approx(fg_r.end.y, 500.0), "BiomeParallax foreground spans y=320..500")
	_check(is_equal_approx(sky_r.position.x, -320.0) and is_equal_approx(gnd_r.end.x, 960.0) and is_equal_approx(fg_r.end.x, 960.0), "all parallax layers cover x=-320..960")
	bp.free()

	# 2. local_2p_rival applies custom rivalName, truncates cleanly, falls back when empty, and advances deterministically
	var m: Node = main_scene.instantiate()
	root.add_child(m)
	m.call("_on_external_start", 5151, "local_2p_rival", {
		"difficulty": "easy",
		"gradeFilter": "auto",
		"mathMode": "mix",
		"heroId": "kla_sprinter",
		"rivalName": "น้องมานี",
	})
	var rg: Node2D = m.get("_rival_ghost") as Node2D
	_check(rg != null and bool(rg.get("active")) and str(rg.get("rival_name")) == "น้องมานี", "local_2p_rival applies custom rivalName onto _rival_ghost")
	_check(int(gs.get("p2_score")) == 0 and int(rg.get("rival_score")) == 0, "local_2p_rival starts ghost score at 0")

	for _step: int in range(1500): # 25s at 60Hz
		m.call("_step_local_rival", float(_step + 1) * FIXED_DT, gs)
	var score_run_a: int = int(gs.get("p2_score"))
	var lane_run_a: int = int(rg.get("lane_index"))
	_check(score_run_a >= 30 and score_run_a <= 70, "local_2p_rival advances steady elementary pace over 25s (got %d)" % score_run_a)
	_check(int(rg.get("rival_score")) == score_run_a, "local_2p_rival syncs _rival_ghost.rival_score with GameState.p2_score")

	# Restart with identical seed must reset to 0 and reproduce identical progression
	m.call("_on_external_start", 5151, "local_2p_rival", {
		"difficulty": "easy",
		"gradeFilter": "auto",
		"mathMode": "mix",
		"heroId": "kla_sprinter",
		"rivalName": "   ",
	})
	_check(int(gs.get("p2_score")) == 0 and int(rg.get("rival_score")) == 0, "local_2p_rival restart resets ghost score to 0")
	_check(str(rg.get("rival_name")) == "คู่แข่ง", "blank rivalName falls back to default Thai label")
	for _step2: int in range(1500):
		m.call("_step_local_rival", float(_step2 + 1) * FIXED_DT, gs)
	_check(int(gs.get("p2_score")) == score_run_a and int(rg.get("lane_index")) == lane_run_a, "equal seeds produce identical local_2p_rival score & lane")

	var ad: Node = m.call("get_audio_director") as Node
	if ad != null and ad.has_method("stop_all"):
		ad.call("stop_all")
	await create_timer(0.20, true, false, true).timeout
	m.free()
	return true

func test_v51_forge_hero_and_boss_spriteframes() -> bool:
	var hero_ids: Array[String] = ["kla_sprinter", "volt_fox", "hop_frog", "aegis_knight", "magnet_mage", "astro_kid"]
	var hero_clips: Array[String] = ["idle", "run", "jump", "fall", "slide", "dash", "happy", "hurt"]
	for hid: String in hero_ids:
		var hpath: String = "res://assets/sprites/heroes/%s.tres" % hid
		_check(ResourceLoader.exists(hpath), "hero SpriteFrames exists: " + hid)
		var sf: SpriteFrames = load(hpath) as SpriteFrames
		_check(sf != null, "hero SpriteFrames loads: " + hid)
		if sf == null:
			continue
		for clip: String in hero_clips:
			_check(sf.has_animation(clip), "hero %s has clip %s" % [hid, clip])
		_check(sf.get_frame_count("run") >= 2, "hero %s run has >= 2 frames (got %d)" % [hid, sf.get_frame_count("run")])

	var boss_ids: Array[String] = ["gale_mill_guardian", "mycelium_math_king", "sphinx_of_equations", "glacier_yeti", "caldera_drake", "chrono_star_emperor"]
	var boss_clips: Array[String] = ["idle", "telegraph", "attack", "hurt"]
	for bid: String in boss_ids:
		var bpath: String = "res://assets/sprites/bosses/%s.tres" % bid
		_check(ResourceLoader.exists(bpath), "boss SpriteFrames exists: " + bid)
		var bsf: SpriteFrames = load(bpath) as SpriteFrames
		_check(bsf != null, "boss SpriteFrames loads: " + bid)
		if bsf == null:
			continue
		for clip: String in boss_clips:
			_check(bsf.has_animation(clip), "boss %s has clip %s" % [bid, clip])
		_check(bsf.get_frame_count("idle") >= 4, "boss %s idle has >= 4 frames" % bid)

	# RunnerController state -> Forge AnimatedSprite2D animation mapping + Character Studio toggle
	var r: Node2D = _make_runner(1, 136.0)
	r.call("set_hero_sprite", "magnet_mage")
	var anim: AnimatedSprite2D = r.call("get_animated_sprite_node") as AnimatedSprite2D
	_check(anim != null and anim.texture_filter == CanvasItem.TEXTURE_FILTER_NEAREST, "RunnerController AnimatedSprite2D uses nearest filter")
	r.call("set_idle_pose", true)
	_check(str(anim.animation) == "idle", "RunnerController idle pose plays 'idle'")
	r.call("set_idle_pose", false)
	_check(str(anim.animation) == "run", "RunnerController active running plays 'run'")
	r.call("request_jump")
	r.call("step_physics", FIXED_DT)
	_check(str(anim.animation) == "jump", "RunnerController rising plays 'jump'")
	r.set("vz", -120.0)
	r.call("step_physics", FIXED_DT)
	_check(str(anim.animation) == "fall", "RunnerController descending plays 'fall'")
	r.call("reset_state")
	r.call("request_slide")
	r.call("step_physics", FIXED_DT)
	_check(str(anim.animation) == "slide", "RunnerController sliding plays 'slide'")
	r.call("reset_state")
	r.call("request_dash")
	r.call("step_physics", FIXED_DT)
	_check(str(anim.animation) == "dash", "RunnerController dashing plays 'dash'")
	r.call("reset_state")
	r.call("trigger_happy_pose", 0.5)
	r.call("step_physics", FIXED_DT)
	_check(str(anim.animation) == "happy", "RunnerController happy pose plays 'happy'")
	r.call("reset_state")
	r.call("trigger_hurt_pose", 0.3)
	r.call("step_physics", FIXED_DT)
	_check(str(anim.animation) == "hurt", "RunnerController hurt recoil plays 'hurt'")

	# Fix Round 1: One-shot clips must NOT restart from frame 0 while active; looping clips resume playing.
	var r_frames: SpriteFrames = anim.sprite_frames
	for one_shot_pair: Array in [["jump", 120.0], ["hurt", 0.0], ["defeat", 0.0]]:
		var cname: String = str(one_shot_pair[0])
		var test_vz: float = float(one_shot_pair[1])
		r.call("reset_state")
		if cname == "hurt":
			r.call("trigger_hurt_pose", 0.5)
		elif cname == "defeat":
			r.call("set_defeat_pose", true)
		else:
			r.set("is_grounded", false)
			r.set("altitude_z", 48.0)
			r.set("vz", test_vz)
			r.call("step_physics", FIXED_DT)
		var last_f: int = r_frames.get_frame_count(cname) - 1
		_check(str(anim.animation) == cname and last_f >= 1, "one-shot setup active for RunnerController '%s'" % cname)
		anim.stop()
		anim.frame = last_f
		r.call("step_physics", FIXED_DT)
		_check(str(anim.animation) == cname and anim.frame == last_f and not anim.is_playing(), "RunnerController one-shot '%s' holds final frame without restarting" % cname)
	# Explicit fresh re-trigger restarts 'hurt' from frame 0
	r.call("trigger_hurt_pose", 0.4)
	_check(str(anim.animation) == "hurt" and anim.frame == 0 and anim.is_playing(), "RunnerController trigger_hurt_pose restarts 'hurt' from frame 0")
	# Looping clips ('idle', 'run') resume playback when stopped
	r.call("reset_state")
	anim.stop()
	r.call("step_physics", FIXED_DT)
	_check(str(anim.animation) == "run" and anim.is_playing(), "RunnerController looping 'run' resumes playing")
	r.call("set_idle_pose", true)
	anim.stop()
	r.call("step_physics", FIXED_DT)
	_check(str(anim.animation) == "idle" and anim.is_playing(), "RunnerController looping 'idle' resumes playing")
	r.call("set_idle_pose", false)

	# Fix Round 1: CustomSpriteLoader maps 'fall' (row 2 on 4x4 grid, frame 4 on 8x1 strip) and 'hurt' (frame 7 on 8x1 strip)
	var loader_cls: GDScript = load("res://scripts/systems/custom_sprite_loader.gd") as GDScript
	var cimg := Image.create(32, 32, false, Image.FORMAT_RGBA8)
	cimg.fill(Color("#38bdf8"))
	var ctex := ImageTexture.create_from_image(cimg)
	var strip_img := Image.create(512, 64, false, Image.FORMAT_RGBA8)
	var strip_tex := ImageTexture.create_from_image(strip_img)
	var r_grid_fall: Rect2 = loader_cls.call("compute_frame_rect", ctex, "fall", 0.0) as Rect2
	var r_strip_fall: Rect2 = loader_cls.call("compute_frame_rect", strip_tex, "fall", 0.0) as Rect2
	var r_strip_hurt: Rect2 = loader_cls.call("compute_frame_rect", strip_tex, "hurt", 0.0) as Rect2
	_check(is_equal_approx(r_grid_fall.position.y, 16.0) and is_equal_approx(r_grid_fall.size.y, 8.0), "4x4 grid 'fall' maps to row 2 (not row 0 idle)")
	_check(is_equal_approx(r_strip_fall.position.x, 256.0) and is_equal_approx(r_strip_fall.size.x, 64.0), "8x1 strip 'fall' maps to frame 4 (x=256)")
	_check(is_equal_approx(r_strip_hurt.position.x, 448.0) and is_equal_approx(r_strip_hurt.size.x, 64.0), "8x1 strip 'hurt' maps to frame 7 (x=448)")

	r.call("set_custom_sprite_texture", ctex, true)
	_check(not anim.visible and (r.call("get_sprite_node") as Sprite2D).visible, "Character Studio override toggles cleanly ON")
	r.call("set_custom_sprite_texture", null, false)
	_check(anim.visible and not (r.call("get_sprite_node") as Sprite2D).visible, "Character Studio override toggles cleanly OFF")
	r.free()

	# BossEntity clip transitions: idle -> telegraph -> attack -> hurt + one-shot hold & explicit restart
	var boss_cls: GDScript = load("res://scripts/entities/boss_entity.gd") as GDScript
	var boss: Node2D = boss_cls.new() as Node2D
	root.add_child(boss)
	var banim: AnimatedSprite2D = boss.call("get_animated_sprite_node") as AnimatedSprite2D
	boss.call("apply_state", {"active": true, "id": "chrono_star_emperor", "nameTh": "Test", "hp": 4, "maxHp": 4, "phase": 1, "color": "#fde047", "telegraphLane": -1, "telegraphRatio": 0.0})
	_check(banim != null and str(banim.animation) == "idle", "BossEntity idle state plays 'idle'")
	banim.stop()
	boss.call("step", FIXED_DT)
	_check(str(banim.animation) == "idle" and banim.is_playing(), "BossEntity looping 'idle' resumes playing")
	boss.call("apply_state", {"active": true, "id": "chrono_star_emperor", "nameTh": "Test", "hp": 4, "maxHp": 4, "phase": 1, "color": "#fde047", "telegraphLane": 2, "telegraphRatio": 0.5})
	_check(str(banim.animation) == "telegraph", "BossEntity telegraph state plays 'telegraph'")
	boss.call("apply_state", {"active": true, "id": "chrono_star_emperor", "nameTh": "Test", "hp": 4, "maxHp": 4, "phase": 1, "color": "#fde047", "telegraphLane": -1, "telegraphRatio": 0.0})
	boss.call("trigger_attack", 0.5)
	_check(str(banim.animation) == "attack", "BossEntity trigger_attack plays 'attack'")
	var b_atk_last: int = banim.sprite_frames.get_frame_count(&"attack") - 1
	banim.stop()
	banim.frame = b_atk_last
	boss.call("step", FIXED_DT)
	_check(str(banim.animation) == "attack" and banim.frame == b_atk_last and not banim.is_playing(), "BossEntity one-shot 'attack' holds final frame without restarting")
	boss.call("trigger_attack", 0.5)
	_check(str(banim.animation) == "attack" and banim.frame == 0 and banim.is_playing(), "BossEntity trigger_attack explicitly restarts 'attack' from frame 0")
	boss.call("trigger_hit_flash", 0.95)
	_check(str(banim.animation) == "hurt", "BossEntity hurt flash plays 'hurt'")
	var b_hurt_last: int = banim.sprite_frames.get_frame_count(&"hurt") - 1
	banim.stop()
	banim.frame = b_hurt_last
	boss.call("step", FIXED_DT)
	_check(str(banim.animation) == "hurt" and banim.frame == b_hurt_last and not banim.is_playing(), "BossEntity one-shot 'hurt' holds final frame without restarting")
	boss.call("trigger_hit_flash", 0.95)
	_check(str(banim.animation) == "hurt" and banim.frame == 0 and banim.is_playing(), "BossEntity trigger_hit_flash explicitly restarts 'hurt' from frame 0")
	boss.free()

	# Clear KampaiJuice rolling flash window created by BossEntity trigger_hit_flash
	var kj: Node = root.get_node_or_null("KampaiJuice")
	if kj != null:
		kj.call("reset")
	await create_timer(0.15, true, false, true).timeout
	return true

func test_v51_forge_obstacles_fx_and_parallaxes() -> bool:
	var obs_cls: GDScript = load("res://scripts/entities/obstacle.gd") as GDScript
	var bp_cls: GDScript = load("res://scripts/systems/biome_parallax.gd") as GDScript
	var main_scene: PackedScene = load("res://scenes/main.tscn") as PackedScene
	var kj: Node = root.get_node_or_null("KampaiJuice")

	# 1. All 12 Forge crisp-SVG obstacles: exact 64x64, strictly binary alpha (0 or 255), slide visual_bottom_z alignment
	var obs_ids: Array[String] = [
		"hay_bale", "windmill_beam", "spore_trampoline", "hanging_vine",
		"quicksand_pit", "sandstone_pillar", "icicle_overhang", "frozen_crate",
		"magma_vent", "ember_bar", "laser_gate", "meteor_roller",
	]
	var slide_ids: Array[String] = ["windmill_beam", "hanging_vine", "icicle_overhang", "ember_bar", "laser_gate"]
	for oid: String in obs_ids:
		var opath: String = "res://assets/sprites/obstacles/%s.png" % oid
		_check(ResourceLoader.exists(opath), "obstacle PNG exists: " + oid)
		var tex: Texture2D = load(opath) as Texture2D
		_check(tex != null and tex.get_width() == 64 and tex.get_height() == 64, "obstacle %s is 64x64" % oid)
		if tex != null:
			var img: Image = tex.get_image()
			var partial_count: int = 0
			for y: int in range(img.get_height()):
				for x: int in range(img.get_width()):
					var a8: int = img.get_pixel(x, y).a8
					if a8 > 0 and a8 < 255:
						partial_count += 1
			_check(partial_count == 0, "obstacle %s has 0 partial-alpha pixels (got %d)" % [oid, partial_count])
			if slide_ids.has(oid):
				var obs: Node2D = obs_cls.new() as Node2D
				obs.call("configure", {"obstacle_id": oid, "counter_action": "slide", "x": 300.0, "lane_index": 1, "z_min": 22.0, "z_max": 68.0})
				var drect: Rect2 = obs.call("get_sprite_draw_rect") as Rect2
				var used: Rect2i = img.get_used_rect()
				var visual_bottom_z: float = -(drect.position.y + float(used.end.y) * (drect.size.y / float(tex.get_height())))
				_check(visual_bottom_z > 18.0 and visual_bottom_z < 36.0, "slide obstacle %s visual_bottom_z=%.2f in (18, 36)" % [oid, visual_bottom_z])
				obs.free()

	# 2. Forge FX SpriteFrames (4 clips) + main.gd pooled burst spawner & reduce_flash gate
	var fx_path: String = "res://assets/sprites/fx/runner_fx.tres"
	_check(ResourceLoader.exists(fx_path), "runner_fx.tres exists")
	var fx_sf: SpriteFrames = load(fx_path) as SpriteFrames
	_check(fx_sf != null, "runner_fx.tres loads as SpriteFrames")
	var fx_clips: Array[String] = ["dash_burst", "answer_smash", "shield_crack", "dust_puff"]
	if fx_sf != null:
		for cname: String in fx_clips:
			_check(fx_sf.has_animation(cname) and fx_sf.get_frame_count(cname) >= 4, "runner_fx has clip %s (>= 4 frames)" % cname)
			_check(not fx_sf.get_animation_loop(cname), "runner_fx clip %s is one-shot (loop=false)" % cname)

	if main_scene != null:
		var m: Node = main_scene.instantiate()
		root.add_child(m)
		if kj != null:
			kj.call("reset")
			kj.set("reduce_flash", false)
		for cname: String in fx_clips:
			var sp: AnimatedSprite2D = m.call("spawn_fx_burst", cname, Vector2(180.0, 200.0), 1.0) as AnimatedSprite2D
			_check(sp != null and sp.visible and str(sp.animation) == cname, "main.gd spawns FX clip " + cname)
		_check(int(m.call("get_fx_pool_active_count")) == 4, "FX pool tracks 4 active bursts")
		# Overflow bound check: spawning 20 bursts must cap active nodes <= 12
		for _i: int in range(20):
			m.call("spawn_fx_burst", "dust_puff", Vector2(200.0, 200.0), 1.0)
		_check(int(m.call("get_fx_pool_active_count")) <= 12, "FX pool caps active count <= 12")
		# reduce_flash gate clears active bursts and blocks new bursts
		if kj != null:
			kj.set("reduce_flash", true)
		var blocked_sp: Variant = m.call("spawn_fx_burst", "answer_smash", Vector2(180.0, 200.0), 1.0)
		_check(blocked_sp == null and int(m.call("get_fx_pool_active_count")) == 0, "reduce_flash blocks FX bursts and clears active pool")
		if kj != null:
			kj.set("reduce_flash", false)
			kj.call("reset")
		m.free()

	# 3. All 6 BiomeParallax Forge packs (7 layers each, single sky draw rect, full -320..960 x -140..500 coverage)
	var bp: Node2D = bp_cls.new() as Node2D
	root.add_child(bp)
	var sky_rect: Rect2 = bp.call("get_sky_draw_rect") as Rect2
	_check(sky_rect == Rect2(0.0, 0.0, 640.0, 360.0), "BiomeParallax draws static sky ONCE at 640x360 (no double-sun tiling)")
	var cov: Rect2 = bp.call("get_coverage_rect") as Rect2
	_check(cov == Rect2(-320.0, -140.0, 1280.0, 640.0), "BiomeParallax covers [-320,960] x [-140,500]")
	for bid: String in ["windmill_meadow", "luminous_mushroom", "sun_pyramid", "crystal_glacier", "molten_caldera", "starlight_cosmos"]:
		bp.call("set_biome", bid)
		_check(int(bp.call("get_loaded_layer_count", bid)) == 7, "BiomeParallax loads all 7 Forge+landmark+track layers for " + bid)
		for lk: String in ["sky", "clouds", "far", "mid", "fg", "landmark", "track"]:
			var lpath: String = "res://assets/sprites/biomes/%s_%s.png" % [bid, lk]
			_check(ResourceLoader.exists(lpath) and load(lpath) != null, "biome %s layer %s loads cleanly" % [bid, lk])
		bp.call("step", FIXED_DT, 96.0)
	bp.free()

	# 4. asset-manifest.json art_source == "code" provenance for Task 2 assets
	var manifest: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/asset-manifest.json")) as Dictionary
	var m_obs: Array = manifest.get("obstacles", []) as Array
	for ov: Variant in m_obs:
		_check(str((ov as Dictionary).get("art_source", "")) == "code", "manifest obstacle art_source==code: " + str((ov as Dictionary).get("id", "")))
	var m_fx: Array = manifest.get("fx", []) as Array
	_check(m_fx.size() == 1 and str((m_fx[0] as Dictionary).get("art_source", "")) == "code", "manifest fx runner_fx art_source==code")
	var m_biomes: Array = manifest.get("biomes", []) as Array
	for bv: Variant in m_biomes:
		var bl: Dictionary = (bv as Dictionary).get("layers", {}) as Dictionary
		for lk: String in ["sky", "clouds", "far", "mid", "fg"]:
			_check(bl.has(lk) and str((bl[lk] as Dictionary).get("art_source", "")) == "code", "manifest biome %s.%s art_source==code" % [str((bv as Dictionary).get("id", "")), lk])
	return true

func test_v52_hero_14_actions_and_state_machine() -> bool:
	var all_clips: Array[String] = [
		"idle", "run", "fever_run", "jump", "fall", "land",
		"slide", "dash", "glide", "slam", "happy", "hurt", "victory", "defeat",
	]
	for hid: String in ["kla_sprinter", "volt_fox", "hop_frog", "aegis_knight", "magnet_mage", "astro_kid"]:
		var sf: SpriteFrames = load("res://assets/sprites/heroes/%s.tres" % hid) as SpriteFrames
		_check(sf != null, "v5.2 hero SpriteFrames loads: " + hid)
		if sf != null:
			for cname: String in all_clips:
				_check(sf.has_animation(cname) and sf.get_frame_count(cname) >= 2, "v5.2 hero %s has clip %s (>=2 frames)" % [hid, cname])
			var t0: Texture2D = sf.get_frame_texture("idle", 0)
			_check(t0 != null and t0.get_width() == 80 and t0.get_height() == 80, "v5.2 hero %s frame size is 80x80" % hid)

	var r: Node2D = _make_runner(1, 136.0)
	r.call("set_hero_sprite", "astro_kid")
	r.set("has_air_glide", true)
	var anim_node: AnimatedSprite2D = r.call("get_animated_sprite_node") as AnimatedSprite2D
	_check(anim_node != null and anim_node.offset == Vector2(-40.0, -74.0), "v5.2 80x80 hero auto-sets offset (-40,-74)")

	# fever_run
	r.call("set_fever_pose", true)
	_check(str(r.call("get_current_animation")) == "fever_run", "RunnerController enters fever_run")
	r.call("set_fever_pose", false)

	# glide & slam & land
	r.set("is_grounded", false)
	r.set("altitude_z", 40.0)
	r.set("vz", -60.0)
	r.set("_is_gliding", true)
	r.set("_jump_held", true)
	r.call("step_physics", FIXED_DT)
	_check(str(r.call("get_current_animation")) == "glide", "RunnerController enters glide while air-gliding")

	r.set("is_fast_falling", true)
	r.call("step_physics", FIXED_DT)
	_check(str(r.call("get_current_animation")) == "slam", "RunnerController enters slam during fast-fall")

	# Touch down -> land
	r.set("altitude_z", 2.0)
	r.set("vz", -500.0)
	r.call("step_physics", FIXED_DT)
	_check(str(r.call("get_current_animation")) == "land", "RunnerController plays land clip on touchdown")

	# victory & defeat priority
	r.call("trigger_victory_pose", 1.5)
	_check(str(r.call("get_current_animation")) == "victory", "RunnerController plays victory clip")
	r.call("set_defeat_pose", true)
	_check(str(r.call("get_current_animation")) == "defeat", "RunnerController plays defeat clip")
	r.free()

	# CustomSpriteLoader handles all 14 states cleanly
	var loader_cls: GDScript = load("res://scripts/systems/custom_sprite_loader.gd") as GDScript
	var img := Image.create(128, 128, false, Image.FORMAT_RGBA8)
	var tex := ImageTexture.create_from_image(img)
	for cname: String in all_clips:
		var rc: Rect2 = loader_cls.call("compute_frame_rect", tex, cname, 0.25) as Rect2
		_check(rc.size.x > 0.0 and rc.size.y > 0.0, "CustomSpriteLoader maps state %s cleanly" % cname)
	return true

func test_v53_pixelfx_7_clips_and_wav_sfx_bank() -> bool:
	var fx_sf: SpriteFrames = load("res://assets/sprites/fx/runner_fx.tres") as SpriteFrames
	_check(fx_sf != null, "v5.3 runner_fx.tres (pixelfx) loads cleanly")
	if fx_sf != null:
		for cname: String in ["dash_burst", "answer_smash", "shield_crack", "dust_puff", "slam_shockwave", "boss_hit_burst", "coin_sparkle"]:
			_check(fx_sf.has_animation(cname) and fx_sf.get_frame_count(cname) >= 4, "v5.3 pixelfx clip %s has >=4 frames" % cname)
	_check(FileAccess.file_exists("res://assets/sprites/fx/CREDITS.txt"), "pixelfx MIT CREDITS.txt shipped")

	var ad_cls: GDScript = load("res://scripts/systems/audio_director.gd") as GDScript
	var ad: Node = ad_cls.new() as Node
	root.add_child(ad)
	var loaded_wavs: int = int(ad.call("get_loaded_wav_sfx_count"))
	_check(loaded_wavs == 16, "AudioDirector loads all 16 studio WAV SFX (got %d)" % loaded_wavs)
	ad.free()
	return true

func test_v54_fast_pacing_and_staggered_same_lane_gates() -> bool:
	var td_cls: GDScript = load("res://scripts/systems/track_director.gd") as GDScript
	var td: RefCounted = td_cls.new() as RefCounted

	# 1. Fast arcade speeds (~2.1x-2.4x faster than v5.3)
	var spd_ve: float = float(td_cls.call("compute_safe_scroll_speed", 640.0, "very_easy"))
	var spd_easy: float = float(td_cls.call("compute_safe_scroll_speed", 640.0, "easy"))
	var spd_hard: float = float(td_cls.call("compute_safe_scroll_speed", 640.0, "hard"))
	_check(spd_ve >= 170.0 and spd_easy >= 200.0 and spd_hard >= 230.0, "v5.4 fast scroll speeds: ve=%.1f easy=%.1f hard=%.1f" % [spd_ve, spd_easy, spd_hard])

	# 2. 200 staggered waves: never parallel, same-lane queueing happens naturally with >= 175px gap, No-Spoiler order & lanes
	var rng := RandomNumberGenerator.new()
	rng.seed = 545454
	var same_lane_waves: int = 0
	var stagger_ok: bool = true
	var same_lane_gap_ok: bool = true
	var seen_correct_orders: Dictionary = {}
	var seen_correct_lanes: Dictionary = {}
	for w_i: int in range(200):
		var c_idx: int = w_i % 4
		var wave: Dictionary = td.call("generate_wave", rng, "windmill_meadow", "flow", c_idx, [0, 1, 2, 3], "easy", 640.0, -1.0, c_idx) as Dictionary
		var gates: Array = wave.get("gates", []) as Array
		if gates.size() != 4:
			stagger_ok = false
			break
		var last_x_per_lane: Dictionary = {}
		var has_dup_lane: bool = false
		for k: int in range(gates.size()):
			var g: Dictionary = gates[k] as Dictionary
			var gx: float = float(g["x"])
			var ln: int = int(g["lane_index"])
			if k > 0:
				var prev_x: float = float((gates[k - 1] as Dictionary)["x"])
				if gx - prev_x < 134.0:
					stagger_ok = false
			if last_x_per_lane.has(ln):
				has_dup_lane = true
				if gx - float(last_x_per_lane[ln]) < 174.0:
					same_lane_gap_ok = false
			last_x_per_lane[ln] = gx
			if bool(g.get("is_correct", false)):
				seen_correct_orders[k] = true
				seen_correct_lanes[ln] = true
		if has_dup_lane:
			same_lane_waves += 1
	_check(stagger_ok, "all 200 waves stagger answers non-parallel (gap >= 135px)")
	_check(same_lane_gap_ok, "all same-lane answer pairs maintain >= 175px readable spacing")
	_check(same_lane_waves >= 120, "same-lane answer queueing occurs naturally across waves (%d/200)" % same_lane_waves)
	_check(seen_correct_orders.size() == 4, "No-Spoiler: correct answer arrives in all 4 staggered slots (0..3)")
	_check(seen_correct_lanes.size() == 4, "No-Spoiler: correct answer appears across all 4 lanes (0..3)")

	# 3. Live Main scene: skipping an early WRONG gate does NOT end the wave, and catching the later CORRECT gate scores!
	var main_scene: PackedScene = load("res://scenes/main.tscn") as PackedScene
	var gs: Node = root.get_node("GameState")
	var kb: Node = root.get_node("KampaiBridge")
	var mi: Node = main_scene.instantiate()
	root.add_child(mi)
	kb.call("apply_bridge_in", {
		"startSeq": 5401,
		"mode": "adventure",
		"seed": 5401,
		"difficulty": "easy",
		"viewportW": 640,
	})
	var p1: Node2D = mi.get_node("P1Runner") as Node2D
	var gnodes: Array = mi.get("_gate_nodes") as Array
	_check(gnodes.size() == 4, "main.tscn spawns 4 staggered AnswerGates")
	var wrong_gate: Node2D = null
	var right_gate: Node2D = null
	for gn_v: Variant in gnodes:
		var gn: Node2D = gn_v as Node2D
		if bool(gn.get("is_correct")):
			right_gate = gn
		elif wrong_gate == null:
			wrong_gate = gn
	# Force wrong gate behind runner while keeping right gate ahead -> wave must NOT resolve yet!
	if wrong_gate != null and right_gate != null:
		wrong_gate.set("x", 40.0)
		right_gate.set("x", 420.0)
		mi.call("_step_gates", FIXED_DT, 205.0)
		_check(not bool(mi.get("_wave_resolved")), "skipping an early wrong gate keeps wave active for later gates")
		_check(not wrong_gate.visible, "skipped early wrong gate hides cleanly behind runner")
		# Now align P1 with right_gate and collide -> resolves with +score!
		var score_before: int = int(gs.get("score"))
		var r_lane: int = int(right_gate.get("lane_index"))
		p1.set("target_lane", r_lane)
		p1.set("lane_y", RunnerController.LANE_Y[r_lane])
		right_gate.set("x", 140.0)
		mi.call("_step_gates", FIXED_DT, 205.0)
		_check(bool(mi.get("_wave_resolved")) and int(gs.get("score")) > score_before, "catching later staggered correct gate resolves wave & adds score")

	# 4. Dynamic run speed_scale scales > 1.0 when cruising fast
	mi.call("_physics_process", FIXED_DT)
	var anim_sp: AnimatedSprite2D = p1.call("get_animated_sprite_node") as AnimatedSprite2D
	_check(anim_sp != null and float(p1.get("_run_speed_scale")) >= 1.15, "RunnerController scales run cadence up for fast pacing")

	var kj: Node = root.get_node_or_null("KampaiJuice")
	if kj != null:
		kj.call("reset")
	await create_timer(0.10, true, false, true).timeout
	mi.free()
	return true
