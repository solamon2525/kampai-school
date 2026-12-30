class_name TrackDirector
extends RefCounted
## 6-Beat Sawtooth Pacing Timeline, Elementary Reading Window (>= 5.5s),
## and Fair Corridor Guarantee (>= 2 obstacle-free approach lanes).

const WORLD_WIDTH: float = 640.0
const DEFAULT_SPAWN_X: float = 680.0
const LANE_COUNT: int = 4
const LANE_Y: Array[float] = [152.0, 200.0, 248.0, 296.0]
const RUNNER_X: float = 136.0
const NARROW_VIEWPORT_BREAKPOINT: float = 520.0
const MIN_READ_WINDOW_SEC: float = 5.5
const FAIR_CORRIDOR_SEC: float = 1.6

const BEATS: Array[Dictionary] = [
	{"id": "teach", "name_th": "อุ่นเครื่อง", "intensity": 0.20, "hazard_density": 1, "pickup_chance": 0.65, "speed_mult": 0.94},
	{"id": "flow", "name_th": "จังหวะไหลลื่น", "intensity": 0.50, "hazard_density": 2, "pickup_chance": 0.55, "speed_mult": 1.00},
	{"id": "hazard_mix", "name_th": "ผสมอุปสรรค", "intensity": 0.75, "hazard_density": 3, "pickup_chance": 0.50, "speed_mult": 1.03},
	{"id": "fever_sprint", "name_th": "สปรินต์ฟีเวอร์", "intensity": 0.90, "hazard_density": 3, "pickup_chance": 0.85, "speed_mult": 1.06},
	{"id": "breather", "name_th": "พักหายใจเก็บเหรียญ", "intensity": 0.25, "hazard_density": 1, "pickup_chance": 0.90, "speed_mult": 0.92},
	{"id": "boss_gate", "name_th": "ประตูด่านบอส", "intensity": 1.00, "hazard_density": 2, "pickup_chance": 0.60, "speed_mult": 1.02},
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
	# Keep world-space spawn anchored to the 640x360 Godot canvas even on wide DOM viewports (e.g. 1280px).
	var world_w: float = minf(maxf(360.0, viewport_w), WORLD_WIDTH)
	return minf(DEFAULT_SPAWN_X, maxf(runner_x + 360.0, world_w + 40.0))

static func compute_safe_scroll_speed(viewport_w: float, difficulty: String, spawn_x: float = -1.0, runner_x: float = RUNNER_X) -> float:
	var min_sec: float = maxf(MIN_READ_WINDOW_SEC, get_min_read_window(difficulty))
	var eff_spawn: float = spawn_x if spawn_x > runner_x else compute_spawn_x(viewport_w, runner_x)
	var dist: float = maxf(1.0, eff_spawn - runner_x)
	var max_safe_spd: float = dist / min_sec
	var cap: float = 115.0 if difficulty == "very_easy" else (145.0 if difficulty == "hard" else 130.0)
	return minf(max_safe_spd, cap)

static func compute_read_window_sec(
	viewport_w: float,
	difficulty: String,
	scroll_speed: float,
	spawn_x: float = -1.0,
	runner_x: float = RUNNER_X
) -> float:
	var min_sec: float = maxf(MIN_READ_WINDOW_SEC, get_min_read_window(difficulty))
	var eff_spd: float = maxf(1.0, scroll_speed)
	var eff_spawn: float = spawn_x if spawn_x > runner_x else maxf(compute_spawn_x(viewport_w, runner_x), runner_x + eff_spd * min_sec)
	return (eff_spawn - runner_x) / eff_spd

static func compute_adaptive_speed_mult(streak: int, is_competitive: bool) -> float:
	if is_competitive:
		return 1.0
	return clampf(0.94 + float(clampi(streak, 0, 12)) * 0.015, 0.94, 1.10)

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

func generate_wave(
	rng: RandomNumberGenerator,
	biome_id: String,
	beat_type: String,
	correct_lane: int,
	choice_lanes: Array,
	difficulty: String,
	viewport_w: float,
	override_speed: float = -1.0
) -> Dictionary:
	var beat: Dictionary = _find_beat_by_id(beat_type)
	var min_sec: float = maxf(MIN_READ_WINDOW_SEC, get_min_read_window(difficulty))
	var base_spd: float = override_speed if override_speed > 0.0 else compute_safe_scroll_speed(viewport_w, difficulty)
	var spd: float = maxf(30.0, base_spd)
	var gate_x: float = maxf(compute_spawn_x(viewport_w, RUNNER_X), RUNNER_X + spd * min_sec)
	var read_window_sec: float = (gate_x - RUNNER_X) / spd
	var corridor_px: float = spd * FAIR_CORRIDOR_SEC
	var corridor_start: float = gate_x - corridor_px

	var clamped_correct: int = clampi(correct_lane, 0, LANE_COUNT - 1)
	var safe_adj: int = _pick_safe_adjacent_lane(clamped_correct, choice_lanes)
	var safe_lanes: Dictionary = {clamped_correct: true, safe_adj: true}

	var hazard_pool: Array[Dictionary] = _get_biome_hazards(biome_id)
	var obstacles: Array[Dictionary] = []
	var pickups: Array[Dictionary] = []

	var density: int = int(beat.get("hazard_density", 2))
	if difficulty == "very_easy":
		density = mini(density, 1)

	# Build hazard columns spaced strictly prior to gate_x.
	var usable_start: float = RUNNER_X + 190.0
	var usable_end: float = maxf(usable_start + 30.0, gate_x - 36.0)
	var col_count: int = maxi(1, density)
	for col: int in range(col_count):
		var frac: float = float(col + 1) / float(col_count + 1)
		var ox: float = lerpf(usable_start, usable_end, frac)
		var tpl: Dictionary = hazard_pool[rng.randi_range(0, hazard_pool.size() - 1)].duplicate(true)
		var hw: float = float(tpl.get("half_w", 16.0))
		var inside_corridor: bool = (ox + hw >= corridor_start and ox - hw <= gate_x + 24.0)
		var candidate_lanes: Array[int] = []
		for li: int in range(LANE_COUNT):
			if inside_corridor and not bool(tpl.get("beneficial", false)) and safe_lanes.has(li):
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
		if bool(tpl.get("beneficial", false)):
			for c_i: int in range(3):
				pickups.append({
					"pickup_id": "coin",
					"x": ox + float(c_i) * 28.0,
					"lane_index": lane_idx,
					"lane_y": LANE_Y[lane_idx],
					"z_min": 62.0,
					"z_max": 92.0,
					"value": 10,
					"color": "#fde047",
				})

	# Hard post-filter guaranteeing fair corridor across all 4 lanes.
	var verified_obs: Array[Dictionary] = []
	for obs: Dictionary in obstacles:
		if not bool(obs.get("beneficial", false)):
			var ox_v: float = float(obs.get("x", 0.0))
			var hw_v: float = float(obs.get("half_w", 16.0))
			var li_v: int = int(obs.get("lane_index", -1))
			if ox_v + hw_v >= corridor_start and ox_v - hw_v <= gate_x + 24.0 and safe_lanes.has(li_v):
				continue
		verified_obs.append(obs)

	# Neutral coins / powerups (no-spoiler: NEVER restricted only to correct_lane).
	if rng.randf() < float(beat.get("pickup_chance", 0.6)):
		var coin_lane: int = rng.randi_range(0, LANE_COUNT - 1)
		var coin_x: float = lerpf(usable_start, maxf(usable_start + 20.0, corridor_start - 24.0), rng.randf())
		for j: int in range(3):
			pickups.append({
				"pickup_id": "coin",
				"x": coin_x + float(j) * 26.0,
				"lane_index": coin_lane,
				"lane_y": LANE_Y[coin_lane],
				"z_min": 0.0,
				"z_max": 34.0,
				"value": 10,
				"color": "#fde047",
			})

	if beat_type == "breather" or beat_type == "fever_sprint" or rng.randf() < 0.28:
		var pw_id: String = POWERUP_IDS[rng.randi_range(0, POWERUP_IDS.size() - 1)]
		var pw_lane: int = rng.randi_range(0, LANE_COUNT - 1)
		pickups.append({
			"pickup_id": pw_id,
			"x": lerpf(usable_start + 20.0, maxf(usable_start + 40.0, corridor_start - 30.0), rng.randf()),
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
		"gate_x": gate_x,
		"scroll_speed": spd,
		"read_window_sec": read_window_sec,
		"corridor_px": corridor_px,
		"safe_lanes": [clamped_correct, safe_adj],
		"obstacles": verified_obs,
		"pickups": pickups,
	}

static func verify_fair_corridor(wave: Dictionary, correct_lane: int) -> bool:
	var gate_x: float = float(wave.get("gate_x", 0.0))
	var spd: float = float(wave.get("scroll_speed", 90.0))
	var corridor_start: float = gate_x - spd * FAIR_CORRIDOR_SEC
	var blocked: Dictionary = {}
	for obs_v: Variant in (wave.get("obstacles", []) as Array):
		var obs: Dictionary = obs_v as Dictionary
		if bool(obs.get("beneficial", false)):
			continue
		var ox: float = float(obs.get("x", 0.0))
		var hw: float = float(obs.get("half_w", 16.0))
		if ox + hw >= corridor_start and ox - hw <= gate_x + 24.0:
			blocked[int(obs.get("lane_index", -1))] = true
	if blocked.has(correct_lane):
		return false
	for adj: int in [correct_lane - 1, correct_lane + 1]:
		if adj >= 0 and adj < LANE_COUNT and not blocked.has(adj):
			return true
	return false
