extends Node
## Core Run State, Deterministic Seeded RNG, Competitive Parity Guard,
## and Event-Driven HUD Signals for Math Runner (Kampai Godot 4.4.1).

signal score_changed(p1_score: int, p2_score: int)
signal lives_changed(lives: int, max_lives: int)
signal streak_changed(streak: int, max_streak: int)
signal fever_changed(active: bool)
signal biome_changed(biome_index: int)
signal run_started(mode_name: String, seed_val: int)
signal run_ended(won: bool, reason: String)

const COMPETITIVE_MODES: Array[String] = [
	"online",
	"versus",
	"daily",
	"local_2p_rival",
]
const MAX_BIOME_INDEX: int = 5

var run_seed: int = 1337
var mode: String = "adventure"
var difficulty: String = "easy"
var grade_filter: String = "auto"
var math_mode: String = "mixed"
var equation_mode: String = "standard"
var biome_index: int = 0
var score: int = 0
var p2_score: int = 0
var lives: int = 3
var max_lives: int = 3
var streak: int = 0
var max_streak: int = 0
var fever_active: bool = false
var boss_defeated_count: int = 0
var workshop_bonuses: Dictionary = {}
var is_running: bool = false
var is_paused: bool = false
var elapsed_sec: float = 0.0

# Biome physics state
var current_biome_id: String = "windmill_meadow"
var current_gravity_mult: float = 1.0
var current_lane_friction: float = 1.0

# Active powerup buffs
var shield_layers: int = 0
var star_timer: float = 0.0
var magnet_timer: float = 0.0
var double_timer: float = 0.0
var slow_timer: float = 0.0

# Active operator synergy tracking
var last_op: String = ""
var op_streak: int = 0
var active_synergy: String = ""

# Mastery & post-run review analytics
var mistake_log: Array[Dictionary] = []
var topic_stats: Dictionary = {}
var runner_stars_earned: int = 0

# Active boss HUD state
var boss_active: bool = false
var boss_hp: int = 0
var boss_max_hp: int = 0
var boss_phase: int = 1
var boss_name_th: String = ""

static func hash_seed(base_seed: int, salt: String) -> int:
	# Deterministic FNV-1a-style 32-bit positive mix for repeatable RNG streams.
	var h: int = (2166136261 ^ (base_seed & 0x7fffffff)) & 0x7fffffff
	var bytes: PackedByteArray = salt.to_utf8_buffer()
	for b: int in bytes:
		h = ((h ^ b) * 16777619) & 0x7fffffff
	# Final avalanche mix so adjacent salts/seeds diverge cleanly.
	h = (h ^ (h >> 15)) & 0x7fffffff
	h = (h * 2246822519) & 0x7fffffff
	h = (h ^ (h >> 13)) & 0x7fffffff
	return maxi(1, h)

func make_rng(salt: String) -> RandomNumberGenerator:
	var rng := RandomNumberGenerator.new()
	rng.seed = hash_seed(run_seed, salt)
	return rng

func is_competitive_mode() -> bool:
	return COMPETITIVE_MODES.has(mode)

func get_effective_workshop_bonus(key: String, default_val: float = 0.0) -> float:
	if is_competitive_mode():
		return default_val
	if not workshop_bonuses.has(key) or workshop_bonuses[key] == null:
		return default_val
	var v: float = float(workshop_bonuses[key])
	return v if is_finite(v) else default_val

func start_run(new_mode: String = "adventure", new_seed: int = 1337, starting_lives: int = 3) -> void:
	mode = new_mode
	run_seed = new_seed
	score = 0
	p2_score = 0
	max_lives = maxi(1, starting_lives)
	lives = max_lives
	streak = 0
	max_streak = 0
	fever_active = false
	boss_defeated_count = 0
	biome_index = 0
	current_biome_id = "windmill_meadow"
	current_gravity_mult = 1.0
	current_lane_friction = 1.0
	shield_layers = 0
	star_timer = 0.0
	magnet_timer = 0.0
	double_timer = 0.0
	slow_timer = 0.0
	last_op = ""
	op_streak = 0
	active_synergy = ""
	mistake_log.clear()
	topic_stats.clear()
	runner_stars_earned = 0
	boss_active = false
	boss_hp = 0
	boss_max_hp = 0
	boss_phase = 1
	boss_name_th = ""
	elapsed_sec = 0.0
	is_paused = false
	is_running = true
	run_started.emit(mode, run_seed)
	score_changed.emit(score, p2_score)
	lives_changed.emit(lives, max_lives)
	streak_changed.emit(streak, max_streak)
	fever_changed.emit(fever_active)
	biome_changed.emit(biome_index)

func end_run(won: bool, reason: String = "") -> void:
	if not is_running:
		return
	is_running = false
	is_paused = false
	run_ended.emit(won, reason)

func add_score(delta: int, slot: int = 0) -> void:
	if slot == 1:
		p2_score = maxi(0, p2_score + delta)
	else:
		score = maxi(0, score + delta)
	score_changed.emit(score, p2_score)

func set_lives(value: int) -> void:
	lives = clampi(value, 0, max_lives)
	lives_changed.emit(lives, max_lives)

func set_streak(value: int) -> void:
	streak = maxi(0, value)
	if streak > max_streak:
		max_streak = streak
	streak_changed.emit(streak, max_streak)

func set_fever(active: bool) -> void:
	if fever_active == active:
		return
	fever_active = active
	fever_changed.emit(fever_active)

func set_biome_index(idx: int) -> void:
	var clamped: int = clampi(idx, 0, MAX_BIOME_INDEX)
	var cr: Node = get_node_or_null("/root/ContentRegistry")
	if cr != null and cr.has_method("get_biome_by_index"):
		var b: Dictionary = cr.call("get_biome_by_index", clamped) as Dictionary
		if not b.is_empty():
			current_biome_id = str(b.get("id", current_biome_id))
			current_gravity_mult = float(b.get("gravity_mult", 1.0))
			current_lane_friction = float(b.get("lane_friction", 1.0))
	if biome_index == clamped:
		return
	biome_index = clamped
	biome_changed.emit(biome_index)
