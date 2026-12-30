extends Node2D
## Minimal bootable scene controller for Math Runner M1.
## Renders the 4-lane track backdrop and wires KampaiBridge + KampaiJuice camera shake.

const RUNNER_SCRIPT: GDScript = preload("res://scripts/runner_controller.gd")

@onready var _camera: Camera2D = $GameCamera
@onready var _p1_runner: Node2D = $P1Runner
@onready var _p2_runner: Node2D = $P2Runner

var _p2_enabled: bool = false

func _ready() -> void:
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if bridge != null:
		bridge.connect("external_start_requested", _on_external_start)
		bridge.connect("external_pause_changed", _on_external_pause)
		bridge.connect("bridge_state_updated", _on_bridge_state_updated)
	_sync_players_visibility()
	queue_redraw()

func _process(delta: float) -> void:
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if is_instance_valid(_camera) and juice != null:
		# Apply screen shake strictly to Camera2D offset/rotation — never player transform.
		_camera.offset = juice.call("sample_camera_offset", delta) as Vector2
		_camera.rotation = float(juice.call("sample_camera_roll"))

func _extract_player_input(state: Dictionary, slot: int) -> Dictionary:
	var inputs_raw: Variant = state.get("inputs", null)
	if typeof(inputs_raw) == TYPE_DICTIONARY:
		var inputs_dict: Dictionary = inputs_raw as Dictionary
		var key: String = "p2" if slot == 1 else "p1"
		var slot_raw: Variant = inputs_dict.get(key, null)
		if typeof(slot_raw) == TYPE_DICTIONARY:
			return slot_raw as Dictionary
	if slot == 1:
		var p2_raw: Variant = state.get("p2Input", null)
		return p2_raw as Dictionary if typeof(p2_raw) == TYPE_DICTIONARY else {}
	var p1_raw: Variant = state.get("p1Input", null)
	return p1_raw as Dictionary if typeof(p1_raw) == TYPE_DICTIONARY else state

func _on_external_start(seed_val: int, mode_name: String, payload: Dictionary) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.call("start_run", mode_name, seed_val)
	_p2_enabled = (mode_name == "local_2p" or mode_name == "local_2p_rival")
	if is_instance_valid(_p1_runner):
		_p1_runner.reset_state()
		_p1_runner.sync_input_bridge(_extract_player_input(payload, 0))
	if is_instance_valid(_p2_runner):
		_p2_runner.reset_state()
		_p2_runner.sync_input_bridge(_extract_player_input(payload, 1))
	_sync_players_visibility()

func _on_external_pause(paused: bool) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.set("is_paused", paused)

func _on_bridge_state_updated(state: Dictionary) -> void:
	if is_instance_valid(_p1_runner):
		_p1_runner.apply_bridge_input(_extract_player_input(state, 0))
	if _p2_enabled and is_instance_valid(_p2_runner):
		_p2_runner.apply_bridge_input(_extract_player_input(state, 1))

func _sync_players_visibility() -> void:
	if is_instance_valid(_p2_runner):
		_p2_runner.visible = _p2_enabled
		_p2_runner.process_mode = Node.PROCESS_MODE_INHERIT if _p2_enabled else Node.PROCESS_MODE_DISABLED

func _draw() -> void:
	# Sky gradient bands (640x360 GL Compatibility safe procedural canvas)
	draw_rect(Rect2(0.0, 0.0, 640.0, 126.0), Color("#0f172a"))
	draw_rect(Rect2(0.0, 68.0, 640.0, 58.0), Color("#1e293b"))
	draw_rect(Rect2(0.0, 126.0, 640.0, 234.0), Color("#172033"))

	# Crisp 4-lane tracks aligned with RunnerController.LANE_Y
	var lane_ys: Array[float] = RUNNER_SCRIPT.LANE_Y
	for i: int in range(lane_ys.size()):
		var ly: float = lane_ys[i]
		var band_color: Color = Color("#1e293b") if i % 2 == 0 else Color("#243247")
		draw_rect(Rect2(0.0, ly - 24.0, 640.0, 48.0), band_color)
		draw_line(Vector2(0.0, ly - 24.0), Vector2(640.0, ly - 24.0), Color("#334155"), 2.0)
		draw_line(Vector2(0.0, ly), Vector2(640.0, ly), Color("#38bdf8", 0.16), 1.0)
	draw_line(Vector2(0.0, 320.0), Vector2(640.0, 320.0), Color("#475569"), 2.0)
