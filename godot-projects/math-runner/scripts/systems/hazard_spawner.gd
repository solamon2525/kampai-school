class_name HazardSpawner
extends RefCounted
## Pooled spawner & 2.5D collision evaluator for obstacles and pickups.

const OBSTACLE_SCRIPT: GDScript = preload("res://scripts/entities/obstacle.gd")
const PICKUP_SCRIPT: GDScript = preload("res://scripts/entities/pickup_item.gd")
const POOL_SCRIPT: GDScript = preload("res://scripts/object_pool.gd")

var _parent: Node2D = null
var _obs_pool: Node = null
var _pickup_pool: Node = null
var _active_obstacles: Array[Node2D] = []
var _active_pickups: Array[Node2D] = []

func configure(parent: Node2D, max_obstacles: int = 24, max_pickups: int = 32) -> void:
	cleanup()
	_parent = parent
	var obs_factory := func() -> Node2D:
		return OBSTACLE_SCRIPT.new() as Node2D
	var pk_factory := func() -> Node2D:
		return PICKUP_SCRIPT.new() as Node2D
	_obs_pool = POOL_SCRIPT.new() as Node
	_obs_pool.call("configure", obs_factory, max_obstacles, _parent)
	_pickup_pool = POOL_SCRIPT.new() as Node
	_pickup_pool.call("configure", pk_factory, max_pickups, _parent)
	if is_instance_valid(_parent):
		_parent.add_child(_obs_pool)
		_parent.add_child(_pickup_pool)

func spawn_wave(wave: Dictionary) -> void:
	for obs_v: Variant in (wave.get("obstacles", []) as Array):
		if typeof(obs_v) == TYPE_DICTIONARY:
			spawn_obstacle(obs_v as Dictionary)
	for pk_v: Variant in (wave.get("pickups", []) as Array):
		if typeof(pk_v) == TYPE_DICTIONARY:
			spawn_pickup(pk_v as Dictionary)

func spawn_obstacle(desc: Dictionary) -> Node2D:
	if _obs_pool == null:
		return null
	var node: Node2D = _obs_pool.call("acquire") as Node2D
	if node == null:
		return null
	node.call("configure", desc)
	_active_obstacles.append(node)
	return node

func spawn_pickup(desc: Dictionary) -> Node2D:
	if _pickup_pool == null:
		return null
	var node: Node2D = _pickup_pool.call("acquire") as Node2D
	if node == null:
		return null
	var d: Dictionary = desc.duplicate(true)
	if not d.has("color") and str(d.get("pickup_id", "coin")) != "coin":
		var tree: SceneTree = Engine.get_main_loop() as SceneTree
		if tree != null and tree.root != null:
			var cr: Node = tree.root.get_node_or_null("ContentRegistry")
			if cr != null and cr.has_method("get_powerup"):
				var pd: Dictionary = cr.call("get_powerup", str(d.get("pickup_id", ""))) as Dictionary
				if pd.has("color"):
					d["color"] = pd["color"]
	node.call("configure", d)
	_active_pickups.append(node)
	return node

func step_all(dt: float, scroll_speed: float) -> void:
	var kept_obs: Array[Node2D] = []
	for obs: Node2D in _active_obstacles:
		if not is_instance_valid(obs):
			continue
		obs.call("step", dt, scroll_speed)
		if float(obs.get("x")) < -80.0:
			_obs_pool.call("release", obs)
		else:
			kept_obs.append(obs)
	_active_obstacles = kept_obs

	var kept_pk: Array[Node2D] = []
	for pk: Node2D in _active_pickups:
		if not is_instance_valid(pk):
			continue
		pk.call("step", dt, scroll_speed)
		if float(pk.get("x")) < -80.0:
			_pickup_pool.call("release", pk)
		else:
			kept_pk.append(pk)
	_active_pickups = kept_pk

func check_runner_collisions(runner: Node2D, powerups: RefCounted = null, dt: float = 0.016) -> Array[Dictionary]:
	var events: Array[Dictionary] = []
	if not is_instance_valid(runner):
		return events

	# 1. Check obstacles
	var obs_to_release: Array[Node2D] = []
	for obs: Node2D in _active_obstacles:
		if not is_instance_valid(obs) or bool(obs.get("consumed")):
			continue
		if not bool(obs.call("is_hazard_active")):
			continue
		var hit: bool = bool(runner.call(
			"overlaps_25d",
			float(obs.get("x")),
			float(obs.get("half_w")),
			float(obs.get("lane_y")),
			float(obs.get("z_min")),
			float(obs.get("z_max"))
		))
		if not hit:
			continue

		if bool(obs.get("beneficial")):
			obs.set("consumed", true)
			runner.call("bounce_to_z", float(obs.get("bounce_z")))
			events.append({"type": "bounce", "obstacle_id": str(obs.get("obstacle_id"))})
			obs_to_release.append(obs)
			continue

		if bool(obs.get("breakable_by_dash")) and bool(runner.get("is_dashing")):
			obs.set("consumed", true)
			events.append({
				"type": "shatter",
				"obstacle_id": str(obs.get("obstacle_id")),
				"score": int(obs.get("shatter_score")),
			})
			obs_to_release.append(obs)
			continue

		if bool(runner.call("is_invincible")):
			if bool(runner.get("star_buff_timer") > 0.0):
				obs.set("consumed", true)
				events.append({"type": "shatter", "obstacle_id": str(obs.get("obstacle_id")), "score": 15})
				obs_to_release.append(obs)
			continue

		if str(obs.get("obstacle_id")) == "quicksand_pit":
			obs.set("consumed", true)
			runner.call("apply_slow_debuff", float(obs.get("slow_sec")), float(obs.get("slow_mult")))
			events.append({"type": "slow", "obstacle_id": "quicksand_pit"})
			obs_to_release.append(obs)
			continue

		obs.set("consumed", true)
		events.append({
			"type": "hit",
			"obstacle_id": str(obs.get("obstacle_id")),
			"is_boss_attack": bool(obs.get("is_boss_attack")),
		})
		obs_to_release.append(obs)

	for r_obs: Node2D in obs_to_release:
		_active_obstacles.erase(r_obs)
		_obs_pool.call("release", r_obs)

	# 2. Check pickups (with magnet pull)
	var radius_mult: float = float(runner.get("pickup_radius_mult")) if "pickup_radius_mult" in runner else 1.0
	var magnet_on: bool = (powerups != null and bool(powerups.call("is_magnet_active")))
	var magnet_radius: float = 140.0 * radius_mult
	var rx: float = float(runner.call("current_x"))
	var ry: float = float(runner.get("lane_y"))

	var pk_to_release: Array[Node2D] = []
	for pk: Node2D in _active_pickups:
		if not is_instance_valid(pk) or bool(pk.get("collected")):
			continue
		var px: float = float(pk.get("x"))
		var py: float = float(pk.get("lane_y"))
		if magnet_on and str(pk.get("pickup_id")) == "coin":
			var dist: float = Vector2(rx - px, ry - py).length()
			if dist <= magnet_radius and dist > 1.0:
				px = move_toward(px, rx, 320.0 * dt)
				py = move_toward(py, ry, 240.0 * dt)
				pk.set("x", px)
				pk.set("lane_y", py)
				pk.call("sync_visual")

		var hit_pk: bool = bool(runner.call(
			"overlaps_25d",
			px,
			float(pk.get("half_w")) * radius_mult,
			py,
			float(pk.get("z_min")),
			float(pk.get("z_max"))
		))
		if hit_pk:
			pk.set("collected", true)
			events.append({
				"type": "pickup",
				"pickup_id": str(pk.get("pickup_id")),
				"value": int(pk.get("value")),
			})
			pk_to_release.append(pk)

	for r_pk: Node2D in pk_to_release:
		_active_pickups.erase(r_pk)
		_pickup_pool.call("release", r_pk)

	return events

func clear_all_hazards() -> int:
	var cleared: int = 0
	var kept: Array[Node2D] = []
	for obs: Node2D in _active_obstacles:
		if not is_instance_valid(obs):
			continue
		if not bool(obs.get("beneficial")):
			_obs_pool.call("release", obs)
			cleared += 1
		else:
			kept.append(obs)
	_active_obstacles = kept
	return cleared

func clear_boss_hazards() -> int:
	var cleared: int = 0
	var kept: Array[Node2D] = []
	for obs: Node2D in _active_obstacles:
		if not is_instance_valid(obs):
			continue
		if bool(obs.get("is_boss_attack")):
			_obs_pool.call("release", obs)
			cleared += 1
		else:
			kept.append(obs)
	_active_obstacles = kept
	return cleared

func active_obstacle_count() -> int:
	return _active_obstacles.size()

func active_pickup_count() -> int:
	return _active_pickups.size()

func release_all() -> void:
	_active_obstacles.clear()
	_active_pickups.clear()
	if is_instance_valid(_obs_pool):
		_obs_pool.call("release_all")
	if is_instance_valid(_pickup_pool):
		_pickup_pool.call("release_all")

func cleanup() -> void:
	_active_obstacles.clear()
	_active_pickups.clear()
	if is_instance_valid(_obs_pool):
		_obs_pool.call("clear")
		_obs_pool.free()
		_obs_pool = null
	if is_instance_valid(_pickup_pool):
		_pickup_pool.call("clear")
		_pickup_pool.free()
		_pickup_pool = null
