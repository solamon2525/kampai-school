extends Node
## Shared Kampai School game-feel helper for Godot 4.4.1 (synced from _shared/kampai_juice.gd).
## Matches kampai-juice.js v2.0.0 tiers, trauma^2 summed-sine shake,
## real-time ignore_time_scale hit-stop with monotonic guard,
## TRANS_BACK/EASE_OUT squash-and-stretch, and WCAG 2.3.1 flash capping.

signal flash_requested(color: Color, duration: float, degraded: bool)
signal feedback_triggered(pos: Vector2, tier: String)

const TIERS: Dictionary = {
	"small": {
		"trauma": 0.15,
		"hit_stop": 0.0,
		"slow": 1.0,
		"flash": false,
		"pop_scale": Vector2(1.08, 0.94),
	},
	"medium": {
		"trauma": 0.40,
		"hit_stop": 0.045,
		"slow": 0.05,
		"flash": true,
		"pop_scale": Vector2(1.20, 0.85),
	},
	"large": {
		"trauma": 0.78,
		"hit_stop": 0.11,
		"slow": 0.05,
		"flash": true,
		"pop_scale": Vector2(1.32, 0.75),
	},
}

const FLASH_WINDOW_MS: int = 1000
const FLASH_MAX_IN_WINDOW: int = 3

var reduce_shake: bool = false:
	set(val):
		reduce_shake = val
		if reduce_shake:
			_trauma = 0.0

var reduce_flash: bool = false
var trauma_decay: float = 1.25
var max_offset: Vector2 = Vector2(12.0, 9.0)
var max_roll: float = 0.08

var _trauma: float = 0.0
var _shake_time: float = 0.0
var _hit_stop_id: int = 0
var _flash_times_ms: Array[int] = []

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

func add_trauma(amount: float) -> float:
	if reduce_shake:
		_trauma = 0.0
		return 0.0
	if not is_finite(amount):
		return _trauma
	_trauma = clampf(_trauma + amount, 0.0, 1.0)
	return _trauma

func sample_camera_offset(dt: float) -> Vector2:
	if reduce_shake:
		_trauma = 0.0
		return Vector2.ZERO
	var real_dt: float = maxf(0.0, dt) / maxf(Engine.time_scale, 0.0001)
	_shake_time += real_dt
	if real_dt > 0.0 and _trauma > 0.0:
		_trauma = maxf(0.0, _trauma - trauma_decay * real_dt)
	if _trauma <= 0.0:
		return Vector2.ZERO
	var mag: float = _trauma * _trauma
	return Vector2(
		max_offset.x * mag * _wave(_shake_time, 1.7),
		max_offset.y * mag * _wave(_shake_time, 4.3)
	)

func sample_camera_roll() -> float:
	if reduce_shake or _trauma <= 0.0:
		return 0.0
	var mag: float = _trauma * _trauma
	return max_roll * mag * _wave(_shake_time, 9.1)

func _wave(t: float, seed_phase: float) -> float:
	return 0.6 * sin(t * 11.0 + seed_phase) + 0.4 * sin(t * 23.0 + seed_phase * 2.0)

func hit_stop(duration: float = 0.06, slow: float = 0.05) -> void:
	if not is_finite(duration) or duration <= 0.0:
		return
	_hit_stop_id += 1
	var my_id: int = _hit_stop_id
	var safe_dur: float = clampf(duration, 0.0, 1.0)
	var safe_slow: float = clampf(slow, 0.01, 1.0) if is_finite(slow) else 0.05
	Engine.time_scale = safe_slow
	var tree: SceneTree = get_tree()
	if tree == null:
		Engine.time_scale = 1.0
		return
	# ignore_time_scale = true guarantees real-time recovery during slow-motion hit-stop
	await tree.create_timer(safe_dur, true, false, true).timeout
	if my_id == _hit_stop_id:
		Engine.time_scale = 1.0

func pop(node: Node, scale_vec: Vector2 = Vector2(1.22, 0.82), duration: float = 0.16) -> void:
	if not is_instance_valid(node) or not (node is Node2D or node is Control) or not node.is_inside_tree():
		return
	if node.has_meta("_kampai_pop_tw"):
		var prev: Variant = node.get_meta("_kampai_pop_tw")
		if prev is Tween and (prev as Tween).is_valid():
			(prev as Tween).kill()
	node.set("scale", scale_vec)
	var tw: Tween = node.create_tween()
	if tw == null:
		return
	tw.tween_property(node, "scale", Vector2.ONE, maxf(0.05, duration)) \
		.set_trans(Tween.TRANS_BACK) \
		.set_ease(Tween.EASE_OUT)
	node.set_meta("_kampai_pop_tw", tw)

func request_flash(color: Color = Color.WHITE, duration: float = 0.14) -> bool:
	var now_ms: int = Time.get_ticks_msec()
	var kept: Array[int] = []
	for ts: int in _flash_times_ms:
		if now_ms - ts < FLASH_WINDOW_MS:
			kept.append(ts)
	_flash_times_ms = kept
	var safe_dur: float = clampf(duration, 0.04, 0.4)
	# WCAG 2.3.1: cap at <= 3 flashes per rolling 1s window; degrade when capped or reduced
	if reduce_flash or _flash_times_ms.size() >= FLASH_MAX_IN_WINDOW:
		flash_requested.emit(color, safe_dur, true)
		return false
	_flash_times_ms.append(now_ms)
	flash_requested.emit(color, safe_dur, false)
	return true

func feedback(pos: Vector2, tier: String = "small", target: Node = null, flash_color: Color = Color.WHITE) -> void:
	var cfg: Dictionary = TIERS.get(tier, TIERS["small"])
	add_trauma(float(cfg["trauma"]))
	var hs_dur: float = float(cfg["hit_stop"])
	if hs_dur > 0.0:
		hit_stop(hs_dur, float(cfg["slow"]))
	if target != null:
		pop(target, cfg["pop_scale"] as Vector2)
	if bool(cfg["flash"]):
		request_flash(flash_color)
	feedback_triggered.emit(pos, tier)

func reset() -> void:
	_trauma = 0.0
	_shake_time = 0.0
	_hit_stop_id += 1
	_flash_times_ms.clear()
	Engine.time_scale = 1.0
