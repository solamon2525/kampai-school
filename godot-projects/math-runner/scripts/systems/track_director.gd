class_name TrackDirector
extends RefCounted
## High-Speed Arcade Runner Pacing (175 / 205 / 235 px/s), Staggered Same-Lane-Allowed
## Answer Gate Queues, Elementary Reading Window (>= 5.5s full wave),
## and Fair Corridor Guarantee (>= 2 obstacle-free approach lanes).

const WORLD_WIDTH: float = 640.0
const DEFAULT_SPAWN_X: float = 680.0
const LANE_COUNT: int = 4
const LANE_Y: Array[float] = [152.0, 200.0, 248.0, 296.0]
const RUNNER_X: float = 136.0
const NARROW_VIEWPORT_BREAKPOINT: float = 520.0
const MIN_READ_WINDOW_SEC: float = 5.5
const FAIR_CORRIDOR_SEC: float = 1.15
const MIN_STAGGER_GAP_PX: float = 135.0
const MIN_SAME_LANE_GAP_PX: float = 175.0
const GATE_OBSTACLE_BUFFER_PX: float = 54.0

const BASE_SPEED_VERY_EASY: float = 175.0
const BASE_SPEED_EASY: float = 205.0
const BASE_SPEED_HARD: float = 235.0

const BEATS: Array[Dictionary] = [
	{"id": "teach", "name_th": "อุ่นเครื่อง", "intensity": 0.25, "hazard_density": 2, "pickup_chance": 0.70, "speed_mult": 0.96},
	{"id": "flow", "name_th": "จังหวะไหลลื่น", "intensity": 0.55, "hazard_density": 3, "pickup_chance": 0.65, "speed_mult": 1.02},
	{"id": "hazard_mix", "name_th": "ผสมอุปสรรค", "intensity": 0.78, "hazard_density": 3, "pickup_chance": 0.60, "speed_mult": 1.07},
	{"id": "fever_sprint", "name_th": "สปรินต์ฟีเวอร์", "intensity": 0.95, "hazard_density": 4, "pickup_chance": 0.90, "speed_mult": 1.14},
	{"id": "breather", "name_th": "พักหายใจเก็บเหรียญ", "intensity": 0.30, "hazard_density": 1, "pickup_chance": 0.95, "speed_mult": 0.94},
	{"id": "boss_gate", "name_th": "ประตูด่านบอส", "intensity": 1.00, "hazard_density": 3, "pickup_chance": 0.65, "speed_mult": 1.06},
]

const POWERUP_IDS: Array[String] = [
	"shield_bubble",
	"turbo_star",
	"coin_magnet",
	"double_score",
	"slow_hourglass",
	"heart_fruit",
	"math_bomb",
]

const FALLBACK_OBSTACLES: Dictionary = {
	"windmill_meadow": [
		{"id": "hay_bale", "biome_id": "windmill_meadow", "z_min": 0.0, "z_max": 28.0, "half_w": 16.0, "counter_action": "jump", "breakable_by_dash": false, "beneficial": false, "telegraph_sec": 0.0, "color": "#eab308"},
		{"id": "windmill_beam", "biome_id": "windmill_meadow", "z_min": 22.0, "z_max": 68.0, "half_w": 18.0, "counter_action": "slide", "breakable_by_dash": false, "beneficial": false, "telegraph_sec": 0.0, "color": "#b45309"},
	],
}

static func get_min_read_window(difficulty: String) -> float:
	if difficulty == "very_easy":
		return 6.5
	if difficulty == "hard":
		return 5.5
	return 6.0

static func get_choice_count(viewport_w: float) -> int:
	return 2 if viewport_w <= NARROW_VIEWPORT_BREAKPOINT else 4

static func get_choice_lanes(viewport_w: float) -> Array[int]:
	if viewport_w <= NARROW_VIEWPORT_BREAKPOINT:
		return [1, 2]
	return [0, 1, 2, 3]

static func compute_spawn_x(viewport_w: float, runner_x: float = RUNNER_X) -> float:
	# Keep initial right-edge spawn anchored to the 640x360 Godot canvas even on wide DOM viewports (e.g. 1280px).
	var world_w: float = minf(maxf(360.0, viewport_w), WORLD_WIDTH)
	return minf(DEFAULT_SPAWN_X, maxf(runner_x + 360.0, world_w + 40.0))

static func compute_safe_scroll_speed(viewport_w: float, difficulty: String, _spawn_x: float = -1.0, _runner_x: float = RUNNER_X) -> float:
	# High-energy arcade runner speed (~2.1x-2.4x faster than v5.3).
	# Reading comfort is preserved by spawning staggered Answer Gates out along the track
	# while displaying the math question immediately on the HUD.
	var base: float = BASE_SPEED_EASY
	if difficulty == "very_easy":
		base = BASE_SPEED_VERY_EASY
	elif difficulty == "hard":
		base = BASE_SPEED_HARD
	# Slightly gentler on very narrow mobile screens (<= 520px) for thumb comfort.
	if viewport_w <= NARROW_VIEWPORT_BREAKPOINT:
		base *= 0.92
	return base

static func compute_read_window_sec(
	viewport_w: float,
	difficulty: String,
	scroll_speed: float,
	spawn_x: float = -1.0,
	runner_x: float = RUNNER_X
) -> float:
	var min_sec: float = maxf(MIN_READ_WINDOW_SEC, get_min_read_window(difficulty))
	var eff_spd: float = maxf(1.0, scroll_speed)
	var min_wave_end_x: float = runner_x + eff_spd * min_sec
	var eff_end_x: float = spawn_x if spawn_x >= min_wave_end_x else maxf(compute_spawn_x(viewport_w, runner_x), min_wave_end_x)
	return (eff_end_x - runner_x) / eff_spd

static func compute_adaptive_speed_mult(streak: int, is_competitive: bool) -> float:
	if is_competitive:
		return 1.0
	return clampf(0.96 + float(clampi(streak, 0, 12)) * 0.016, 0.96, 1.15)

func get_beat(beat_index: int) -> Dictionary:
	var idx: int = posmod(beat_index, BEATS.size())
	return (BEATS[idx] as Dictionary).duplicate(true)

func _get_biome_hazards(biome_id: String) -> Array[Dictionary]:
	var tree: SceneTree = Engine.get_main_loop() as SceneTree
	if tree != null and tree.root != null:
		var cr: Node = tree.root.get_node_or_null("ContentRegistry")
		if cr != null and cr.has_method("get_obstacles_for_biome"):
			var raw: Array = cr.call("get_obstacles_for_biome", biome_id) as Array
			if not raw.is_empty():
				var out: Array[Dictionary] = []
				for item: Variant in raw:
					if typeof(item) == TYPE_DICTIONARY:
						out.append((item as Dictionary).duplicate(true))
				return out
	var fb: Array = FALLBACK_OBSTACLES.get(biome_id, FALLBACK_OBSTACLES["windmill_meadow"]) as Array
	var out_fb: Array[Dictionary] = []
	for item: Variant in fb:
		out_fb.append((item as Dictionary).duplicate(true))
	return out_fb

func _pick_safe_adjacent_lane(correct_lane: int, choice_lanes: Array) -> int:
	var candidates: Array[int] = []
	for adj: int in [correct_lane - 1, correct_lane + 1]:
		if adj >= 0 and adj < LANE_COUNT:
			candidates.append(adj)
	for c: int in candidates:
		if choice_lanes.has(c):
			return c
	return candidates[0] if not candidates.is_empty() else clampi(correct_lane + 1, 0, LANE_COUNT - 1)

func _find_beat_by_id(beat_id: String) -> Dictionary:
	for b: Dictionary in BEATS:
		if str(b.get("id", "")) == beat_id:
			return b
	return BEATS[1]

func _shuffle_ints(rng: RandomNumberGenerator, items: Array[int]) -> Array[int]:
	var arr: Array[int] = items.duplicate()
	for i: int in range(arr.size() - 1, 0, -1):
		var j: int = rng.randi_range(0, i)
		var tmp: int = arr[i]
		arr[i] = arr[j]
		arr[j] = tmp
	return arr

func _build_staggered_gates(
	rng: RandomNumberGenerator,
	choice_lanes: Array,
	correct_choice_idx: int,
	spd: float,
	min_sec: float,
	viewport_w: float
) -> Array[Dictionary]:
	var allowed_lanes: Array[int] = []
	for lv: Variant in choice_lanes:
		allowed_lanes.append(clampi(int(lv), 0, LANE_COUNT - 1))
	if allowed_lanes.is_empty():
		allowed_lanes = [0, 1, 2, 3]

	var n: int = allowed_lanes.size()
	var choice_indices: Array[int] = []
	for ci: int in range(n):
		choice_indices.append(ci)
	# Uniform random arrival order (100% No-Spoiler: correct answer equally likely 1st..Nth)
	var arrival_order: Array[int] = _shuffle_ints(rng, choice_indices)

	# Independently assign lanes with same-lane queueing explicitly allowed!
	# Cap at max (n - 1) in any single lane when n >= 4 so waves remain lively,
	# while ~90% of 4-choice waves naturally form same-lane queues.
	var max_per_lane: int = 3 if n >= 4 else 2
	var lane_counts: Dictionary = {}
	var chosen_lanes: Array[int] = []
	for _k: int in range(n):
		var pool: Array[int] = []
		for li: int in allowed_lanes:
			if int(lane_counts.get(li, 0)) < max_per_lane:
				pool.append(li)
		if pool.is_empty():
			pool = allowed_lanes.duplicate()
		var picked: int = pool[rng.randi_range(0, pool.size() - 1)]
		lane_counts[picked] = int(lane_counts.get(picked, 0)) + 1
		chosen_lanes.append(picked)

	# Compute staggered X positions: first gate enters quickly (~0.3-0.6s off right edge),
	# last gate reaches >= RUNNER_X + spd * min_sec so total reading window >= min_sec.
	var first_spawn: float = compute_spawn_x(viewport_w, RUNNER_X) + rng.randf_range(16.0, 56.0)
	var target_last_x: float = RUNNER_X + spd * min_sec
	var xs: Array[float] = []

	if n <= 1:
		xs.append(maxf(first_spawn, target_last_x))
	elif n == 2:
		# Narrow viewport (2 choices): keep gap crisp (~220-340px) while preserving full read window
		var gap2: float = rng.randf_range(220.0, 320.0)
		var x1: float = maxf(first_spawn + gap2, target_last_x)
		var x0: float = maxf(first_spawn, x1 - gap2)
		xs.append(x0)
		xs.append(x1)
	else:
		# 3-4 choices: build randomized non-parallel gaps, enforce >= MIN_SAME_LANE_GAP_PX
		# between any two gates sharing a lane, and stretch proportionally to hit target_last_x.
		var raw_gaps: Array[float] = []
		var raw_sum: float = 0.0
		for k: int in range(1, n):
			var same_as_prev: bool = (chosen_lanes[k] == chosen_lanes[k - 1])
			var g: float = rng.randf_range(MIN_SAME_LANE_GAP_PX, MIN_SAME_LANE_GAP_PX + 55.0) if same_as_prev else rng.randf_range(MIN_STAGGER_GAP_PX, MIN_STAGGER_GAP_PX + 70.0)
			raw_gaps.append(g)
			raw_sum += g

		var desired_span: float = maxf(raw_sum, target_last_x - first_spawn)
		var scale_f: float = desired_span / maxf(1.0, raw_sum)
		var cur_x: float = first_spawn
		xs.append(cur_x)
		var last_x_in_lane: Dictionary = {chosen_lanes[0]: cur_x}
		for k: int in range(1, n):
			var step_x: float = maxf(MIN_STAGGER_GAP_PX, raw_gaps[k - 1] * scale_f)
			cur_x += step_x
			var ln: int = chosen_lanes[k]
			if last_x_in_lane.has(ln):
				var prev_same_x: float = float(last_x_in_lane[ln])
				if cur_x - prev_same_x < MIN_SAME_LANE_GAP_PX:
					cur_x = prev_same_x + MIN_SAME_LANE_GAP_PX
			xs.append(cur_x)
			last_x_in_lane[ln] = cur_x

	var gates: Array[Dictionary] = []
	for k: int in range(n):
		var c_idx: int = arrival_order[k]
		var ln: int = chosen_lanes[k]
		gates.append({
			"choice_index": c_idx,
			"arrival_order": k,
			"x": xs[k],
			"lane_index": ln,
			"lane_y": LANE_Y[ln],
			"is_correct": c_idx == correct_choice_idx,
		})
	return gates

func generate_wave(
	rng: RandomNumberGenerator,
	biome_id: String,
	beat_type: String,
	correct_lane: int,
	choice_lanes: Array,
	difficulty: String,
	viewport_w: float,
	override_speed: float = -1.0,
	correct_choice_idx: int = -1
) -> Dictionary:
	var beat: Dictionary = _find_beat_by_id(beat_type)
	var min_sec: float = maxf(MIN_READ_WINDOW_SEC, get_min_read_window(difficulty))
	var beat_mult: float = float(beat.get("speed_mult", 1.0))
	var base_spd: float = override_speed if override_speed > 0.0 else compute_safe_scroll_speed(viewport_w, difficulty) * beat_mult
	var spd: float = maxf(60.0, base_spd)

	# Derive correct_choice_idx from correct_lane when caller omits it (backward compatibility)
	var eff_correct_idx: int = correct_choice_idx
	if eff_correct_idx < 0:
		var found_idx: int = choice_lanes.find(correct_lane)
		eff_correct_idx = found_idx if found_idx >= 0 else clampi(correct_lane, 0, maxi(0, choice_lanes.size() - 1))

	var gates: Array[Dictionary] = _build_staggered_gates(rng, choice_lanes, eff_correct_idx, spd, min_sec, viewport_w)
	var first_gate_x: float = float(gates[0]["x"]) if not gates.is_empty() else compute_spawn_x(viewport_w, RUNNER_X)
	var last_gate_x: float = float(gates[gates.size() - 1]["x"]) if not gates.is_empty() else (RUNNER_X + spd * min_sec)
	var correct_gate_x: float = last_gate_x
	var actual_correct_lane: int = clampi(correct_lane, 0, LANE_COUNT - 1)
	for g: Dictionary in gates:
		if bool(g.get("is_correct", false)):
			correct_gate_x = float(g["x"])
			actual_correct_lane = int(g["lane_index"])
			break

	var read_window_sec: float = (last_gate_x - RUNNER_X) / spd
	var corridor_px: float = spd * FAIR_CORRIDOR_SEC
	var corridor_start: float = correct_gate_x - corridor_px

	# If a wrong gate sits ahead of the correct gate in the SAME lane, extend escape protection
	# on safe_adj across that wrong gate so the player can always weave around it cleanly.
	var escape_start: float = corridor_start
	for g: Dictionary in gates:
		if not bool(g.get("is_correct", false)) and int(g["lane_index"]) == actual_correct_lane and float(g["x"]) < correct_gate_x:
			escape_start = minf(escape_start, float(g["x"]) - 90.0)

	var safe_adj: int = _pick_safe_adjacent_lane(actual_correct_lane, choice_lanes)
	var safe_lanes: Dictionary = {actual_correct_lane: true, safe_adj: true}

	var hazard_pool: Array[Dictionary] = _get_biome_hazards(biome_id)
	var obstacles: Array[Dictionary] = []
	var pickups: Array[Dictionary] = []

	var density: int = int(beat.get("hazard_density", 2))
	if difficulty == "very_easy":
		density = mini(density, 1)

	# Build hazard columns distributed along the faster runway up to last_gate_x - 60.
	var usable_start: float = RUNNER_X + 220.0
	var usable_end: float = maxf(usable_start + 60.0, last_gate_x - 64.0)
	var col_count: int = maxi(1, density)
	for col: int in range(col_count):
		var frac: float = float(col + 1) / float(col_count + 1)
		var ox: float = lerpf(usable_start, usable_end, frac) + rng.randf_range(-24.0, 24.0)
		ox = clampf(ox, usable_start, usable_end)
		var tpl: Dictionary = hazard_pool[rng.randi_range(0, hazard_pool.size() - 1)].duplicate(true)
		var hw: float = float(tpl.get("half_w", 16.0))
		var is_beneficial: bool = bool(tpl.get("beneficial", false))
		var inside_corridor: bool = (ox + hw >= corridor_start and ox - hw <= correct_gate_x + 28.0)
		var inside_escape: bool = (ox + hw >= escape_start and ox - hw <= correct_gate_x + 28.0)

		var candidate_lanes: Array[int] = []
		for li: int in range(LANE_COUNT):
			if not is_beneficial:
				if inside_corridor and safe_lanes.has(li):
					continue
				if inside_escape and li == safe_adj:
					continue
				var overlaps_any_gate: bool = false
				for g: Dictionary in gates:
					if int(g["lane_index"]) == li and absf(ox - float(g["x"])) <= (hw + GATE_OBSTACLE_BUFFER_PX):
						overlaps_any_gate = true
						break
				if overlaps_any_gate:
					continue
			candidate_lanes.append(li)
		if candidate_lanes.is_empty():
			continue
		var lane_idx: int = candidate_lanes[rng.randi_range(0, candidate_lanes.size() - 1)]
		tpl["x"] = ox
		tpl["lane_index"] = lane_idx
		tpl["lane_y"] = LANE_Y[lane_idx]
		obstacles.append(tpl)

		# Place sky coin arc above beneficial spore_trampoline.
		if is_beneficial:
			for c_i: int in range(3):
				pickups.append({
					"pickup_id": "coin",
					"x": ox + float(c_i) * 32.0,
					"lane_index": lane_idx,
					"lane_y": LANE_Y[lane_idx],
					"z_min": 62.0,
					"z_max": 92.0,
					"value": 10,
					"color": "#fde047",
				})

	# Hard post-filter guaranteeing fair corridor AND zero gate overlap across all 4 lanes.
	var verified_obs: Array[Dictionary] = []
	for obs: Dictionary in obstacles:
		if not bool(obs.get("beneficial", false)):
			var ox_v: float = float(obs.get("x", 0.0))
			var hw_v: float = float(obs.get("half_w", 16.0))
			var li_v: int = int(obs.get("lane_index", -1))
			if ox_v + hw_v >= corridor_start and ox_v - hw_v <= correct_gate_x + 28.0 and safe_lanes.has(li_v):
				continue
			if ox_v + hw_v >= escape_start and ox_v - hw_v <= correct_gate_x + 28.0 and li_v == safe_adj:
				continue
			var bad_gate_hit: bool = false
			for g: Dictionary in gates:
				if int(g["lane_index"]) == li_v and absf(ox_v - float(g["x"])) <= (hw_v + GATE_OBSTACLE_BUFFER_PX):
					bad_gate_hit = true
					break
			if bad_gate_hit:
				continue
		verified_obs.append(obs)

	# Neutral coins / powerups (no-spoiler: NEVER restricted only to correct_lane).
	if rng.randf() < float(beat.get("pickup_chance", 0.65)):
		var coin_lane: int = rng.randi_range(0, LANE_COUNT - 1)
		var coin_x: float = lerpf(usable_start, maxf(usable_start + 40.0, first_gate_x - 36.0), rng.randf())
		for j: int in range(3):
			pickups.append({
				"pickup_id": "coin",
				"x": coin_x + float(j) * 30.0,
				"lane_index": coin_lane,
				"lane_y": LANE_Y[coin_lane],
				"z_min": 0.0,
				"z_max": 34.0,
				"value": 10,
				"color": "#fde047",
			})

	if beat_type == "breather" or beat_type == "fever_sprint" or rng.randf() < 0.30:
		var pw_id: String = POWERUP_IDS[rng.randi_range(0, POWERUP_IDS.size() - 1)]
		var pw_lane: int = rng.randi_range(0, LANE_COUNT - 1)
		pickups.append({
			"pickup_id": pw_id,
			"x": lerpf(usable_start + 24.0, maxf(usable_start + 60.0, first_gate_x - 42.0), rng.randf()),
			"lane_index": pw_lane,
			"lane_y": LANE_Y[pw_lane],
			"z_min": 0.0,
			"z_max": 34.0,
			"value": 0,
			"color": "#38bdf8",
		})

	return {
		"biome_id": biome_id,
		"beat_type": beat_type,
		"gate_x": last_gate_x,
		"first_gate_x": first_gate_x,
		"correct_gate_x": correct_gate_x,
		"correct_lane": actual_correct_lane,
		"gates": gates,
		"scroll_speed": spd,
		"read_window_sec": read_window_sec,
		"corridor_px": corridor_px,
		"safe_lanes": [actual_correct_lane, safe_adj],
		"obstacles": verified_obs,
		"pickups": pickups,
	}

static func verify_fair_corridor(wave: Dictionary, correct_lane: int = -1) -> bool:
	var eff_lane: int = int(wave.get("correct_lane", correct_lane)) if wave.has("correct_lane") else correct_lane
	var c_gate_x: float = float(wave.get("correct_gate_x", wave.get("gate_x", 0.0)))
	var spd: float = float(wave.get("scroll_speed", BASE_SPEED_EASY))
	var corridor_start: float = c_gate_x - spd * FAIR_CORRIDOR_SEC
	var gates: Array = wave.get("gates", []) as Array
	var blocked: Dictionary = {}
	for obs_v: Variant in (wave.get("obstacles", []) as Array):
		var obs: Dictionary = obs_v as Dictionary
		if bool(obs.get("beneficial", false)):
			continue
		var ox: float = float(obs.get("x", 0.0))
		var hw: float = float(obs.get("half_w", 16.0))
		var li: int = int(obs.get("lane_index", -1))
		# No obstacle may overlap ANY gate in the same lane
		for g_v: Variant in gates:
			var g: Dictionary = g_v as Dictionary
			if int(g.get("lane_index", -1)) == li and absf(ox - float(g.get("x", 0.0))) <= (hw + GATE_OBSTACLE_BUFFER_PX - 1.0):
				return false
		if ox + hw >= corridor_start and ox - hw <= c_gate_x + 28.0:
			blocked[li] = true
	if blocked.has(eff_lane):
		return false
	for adj: int in [eff_lane - 1, eff_lane + 1]:
		if adj >= 0 and adj < LANE_COUNT and not blocked.has(adj):
			return true
	return false
