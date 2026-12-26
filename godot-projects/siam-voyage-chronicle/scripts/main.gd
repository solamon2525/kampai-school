extends Node2D
## Siam Voyage Chronicle — Stylized Top-Down Map & Trade Adventure (Godot 4.4.1)
## Features:
## - Stylized Thailand river basins & coastal map with 6 regional ports
## - Merchant junk boat steered with WASD / Arrow / Touch D-pad / Click-to-sail
## - Water ripple wake trail, gentle drifting eddies (storms), historical landmark silhouettes
## - 3 Sufficiency Economy meters (พอประมาณ / มีเหตุผล / มีภูมิคุ้มกัน) with gold balance halo
## - Full KampaiJuice integration (trauma shake, hit-stop, squash/pop, particles,
##   border-only 0.40-alpha degraded flash under reduce_flash / WCAG cap, steady 0.72-alpha invuln)
## - Full KampaiBridge v2 integration (seed, mode, pause, opponents, touch inputs, onScoreReport)

const VIEW_W: float = 1280.0
const VIEW_H: float = 720.0
const BOAT_SPEED: float = 250.0
const DOCK_RADIUS: float = 64.0
const INVULN_DURATION: float = 1.25

const PORTS: Array[Dictionary] = [
	{"id": "north", "name": "เชียงใหม่ (เหนือ)", "pos": Vector2(465, 165), "act": 1, "col": Color(0.32, 0.85, 0.56)},
	{"id": "northeast", "name": "ขอนแก่น (อีสาน)", "pos": Vector2(765, 225), "act": 1, "col": Color(0.95, 0.68, 0.25)},
	{"id": "central", "name": "อยุธยา-กรุงเทพฯ (กลาง)", "pos": Vector2(565, 340), "act": 2, "col": Color(0.98, 0.84, 0.28)},
	{"id": "west", "name": "กาญจนบุรี (ตะวันตก)", "pos": Vector2(365, 330), "act": 1, "col": Color(0.45, 0.78, 0.96)},
	{"id": "east", "name": "จันทบุรี (ตะวันออก)", "pos": Vector2(745, 395), "act": 1, "col": Color(0.94, 0.52, 0.66)},
	{"id": "south", "name": "ภูเก็ต-สงขลา (ใต้)", "pos": Vector2(490, 560), "act": 3, "col": Color(0.28, 0.88, 0.92)},
]

@onready var _flash_rect: ColorRect = $HUDLayer/FlashRect

var _flash_border: Panel
var _flash_border_style: StyleBoxFlat
var _status_lbl: Label
var _dock_btn: Button
var _quest_panel: PanelContainer
var _era_lbl: Label
var _prompt_lbl: Label
var _hint_lbl: Label
var _choice_btns: Array[Button] = []

var _boat_pos: Vector2 = Vector2(565, 420)
var _boat_angle: float = -PI * 0.5
var _boat_scale: Vector2 = Vector2.ONE
var _move_target: Vector2 = Vector2.ZERO
var _has_click_target: bool = false
var _wake: Array[Dictionary] = []
var _wake_timer: float = 0.0
var _eddies: Array[Dictionary] = []
var _particles: Array[Dictionary] = []

var _deck: Array[Dictionary] = []
var _deck_idx: int = 0
var _era_answered: int = 0
var _target_port_idx: int = 0
var _quest_open: bool = false
var _active_item: Dictionary = {}
var _invuln_timer: float = 0.0
var _answer_cooldown: float = 0.0
var _time_elapsed: float = 0.0
var _flash_alpha: float = 0.0
var _flash_color: Color = Color.WHITE
var _flash_degraded: bool = false
var _flash_dur: float = 0.14
var _rivals: Array = []

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_PAUSABLE
	_build_hud_overlay()
	_connect_autoloads()
	_start_round_internal(1337, "normal")

func _connect_autoloads() -> void:
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if bridge != null:
		bridge.connect("external_start_requested", _on_external_start)
		bridge.connect("external_pause_changed", _on_external_pause)
		bridge.connect("external_versus_opponents", _on_external_opponents)
		bridge.connect("external_choice_requested", _on_external_choice)
		bridge.connect("external_action_requested", _on_external_action)

	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null:
		juice.connect("flash_requested", _on_flash_requested)

	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.connect("hud_updated", _on_hud_updated)
		gs.connect("toast_requested", _on_toast_requested)
		gs.connect("era_changed", _on_era_changed)
		gs.connect("round_finished", _on_round_finished)

func _build_hud_overlay() -> void:
	var layer: CanvasLayer = $HUDLayer

	_flash_border = Panel.new()
	_flash_border.visible = false
	_flash_border.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_flash_border.set_anchors_preset(Control.PRESET_FULL_RECT)
	_flash_border_style = StyleBoxFlat.new()
	_flash_border_style.bg_color = Color(0, 0, 0, 0)
	_flash_border_style.set_border_width_all(12)
	_flash_border_style.border_color = Color(1, 1, 1, 0.40)
	_flash_border.add_theme_stylebox_override("panel", _flash_border_style)
	layer.add_child(_flash_border)

	_status_lbl = Label.new()
	_status_lbl.position = Vector2(24, 92)
	_status_lbl.size = Vector2(820, 34)
	_status_lbl.add_theme_font_size_override("font_size", 20)
	_status_lbl.add_theme_color_override("font_color", Color(0.99, 0.90, 0.45))
	layer.add_child(_status_lbl)

	_dock_btn = Button.new()
	_dock_btn.text = "⚓ เทียบท่า / ทำภารกิจ [SPACE]"
	_dock_btn.position = Vector2(930, 58)
	_dock_btn.size = Vector2(320, 48)
	_dock_btn.focus_mode = Control.FOCUS_NONE
	_dock_btn.pressed.connect(_try_dock_or_open_quest)
	layer.add_child(_dock_btn)

	_quest_panel = PanelContainer.new()
	_quest_panel.visible = false
	_quest_panel.position = Vector2(90, 396)
	_quest_panel.size = Vector2(1100, 290)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.05, 0.14, 0.22, 0.95)
	style.border_color = Color(0.98, 0.78, 0.24, 0.92)
	style.set_border_width_all(3)
	style.set_corner_radius_all(20)
	style.content_margin_left = 22
	style.content_margin_right = 22
	style.content_margin_top = 14
	style.content_margin_bottom = 14
	_quest_panel.add_theme_stylebox_override("panel", style)
	layer.add_child(_quest_panel)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 8)
	_quest_panel.add_child(vbox)

	_era_lbl = Label.new()
	_era_lbl.add_theme_font_size_override("font_size", 18)
	_era_lbl.add_theme_color_override("font_color", Color(0.99, 0.84, 0.28))
	vbox.add_child(_era_lbl)

	_prompt_lbl = Label.new()
	_prompt_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_prompt_lbl.add_theme_font_size_override("font_size", 22)
	_prompt_lbl.add_theme_color_override("font_color", Color(0.97, 0.99, 1.0))
	vbox.add_child(_prompt_lbl)

	_hint_lbl = Label.new()
	_hint_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_hint_lbl.add_theme_font_size_override("font_size", 15)
	_hint_lbl.add_theme_color_override("font_color", Color(0.70, 0.92, 0.88))
	vbox.add_child(_hint_lbl)

	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 12)
	grid.add_theme_constant_override("v_separation", 10)
	vbox.add_child(grid)

	for i: int in range(4):
		var btn := Button.new()
		btn.custom_minimum_size = Vector2(510, 52)
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		btn.add_theme_font_size_override("font_size", 18)
		btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		btn.text = "%d) ..." % (i + 1)
		var b_style := StyleBoxFlat.new()
		b_style.bg_color = Color(0.08, 0.22, 0.34, 0.96)
		b_style.border_color = Color(0.32, 0.82, 0.78, 0.85)
		b_style.set_border_width_all(2)
		b_style.set_corner_radius_all(12)
		b_style.content_margin_left = 14
		b_style.content_margin_right = 14
		btn.add_theme_stylebox_override("normal", b_style)
		var hover_s: StyleBoxFlat = b_style.duplicate() as StyleBoxFlat
		hover_s.bg_color = Color(0.14, 0.34, 0.46, 1.0)
		hover_s.border_color = Color(0.99, 0.84, 0.28, 1.0)
		btn.add_theme_stylebox_override("hover", hover_s)
		var idx: int = i
		btn.pressed.connect(func() -> void: _on_choice_pressed(idx))
		grid.add_child(btn)
		_choice_btns.append(btn)

func _start_round_internal(p_seed: int, p_mode: String) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null:
		return
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null and juice.has_method("reset"):
		juice.call("reset")
	gs.call("start_new_round", p_seed, p_mode)
	_boat_pos = Vector2(565, 420)
	_boat_angle = -PI * 0.5
	_has_click_target = false
	_wake.clear()
	_particles.clear()
	_era_answered = 0
	_deck_idx = 0
	_quest_open = false
	_quest_panel.visible = false
	_invuln_timer = 0.0
	_answer_cooldown = 0.0
	_flash_alpha = 0.0
	position = Vector2.ZERO
	rotation = 0.0
	if _flash_border != null:
		_flash_border.visible = false
	if _flash_rect != null:
		_flash_rect.visible = false
	_deck = gs.call("build_deck_for_act", 1)
	_eddies = [
		{"pos": Vector2(650, 290), "vel": Vector2(46, 22), "r": 22.0},
		{"pos": Vector2(430, 440), "vel": Vector2(-38, 34), "r": 24.0},
	]
	_pick_next_port(p_seed)
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if audio != null:
		audio.call("start_bgm", "river")
	_push_hud_snapshot()

func _pick_next_port(seed_hint: int = 0) -> void:
	var next_idx: int = (_target_port_idx + 1 + (absi(seed_hint) % 3)) % PORTS.size()
	if next_idx == _target_port_idx:
		next_idx = (_target_port_idx + 1) % PORTS.size()
	_target_port_idx = next_idx

func _try_dock_or_open_quest() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or not bool(gs.get("is_active")) or bool(gs.get("is_game_over")):
		return
	if _quest_open:
		return
	var target_port: Dictionary = PORTS[_target_port_idx]
	var dist: float = _boat_pos.distance_to(target_port["pos"] as Vector2)
	if dist <= DOCK_RADIUS + 42.0:
		_open_port_quest()
	else:
		# Gentle auto-sail towards quest port when player presses action button far away
		_move_target = target_port["pos"] as Vector2
		_has_click_target = true

func _open_port_quest() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null:
		return
	var review: Dictionary = gs.call("pop_mistake")
	if not review.is_empty():
		_active_item = review
	else:
		if _deck_idx >= _deck.size():
			_deck = gs.call("build_deck_for_act", int(gs.get("current_act")))
			_deck_idx = 0
		if _deck.is_empty():
			return
		_active_item = _deck[_deck_idx]
		_deck_idx += 1

	_quest_open = true
	_quest_panel.visible = true
	_boat_scale = Vector2(1.20, 0.84)
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if audio != null:
		audio.call("play_sfx", "dock", 0.05)

	var is_rev: bool = bool(_active_item.get("is_review", false))
	var tag: String = "🔁 ทบทวนจุดพลาด · " if is_rev else "⚓ "
	var port_name: String = str(PORTS[_target_port_idx]["name"])
	_era_lbl.text = "%s%s — %s" % [tag, port_name, str(_active_item.get("regionOrEra", ""))]
	_prompt_lbl.text = str(_active_item.get("prompt", ""))
	if is_rev:
		_hint_lbl.text = "💡 คำใบ้กลยุทธ์: %s" % str(_active_item.get("strategyHint", ""))
	else:
		_hint_lbl.text = "เลือกคำตอบ 1-4 หรือคลิกการ์ด · รักษาสมดุล 3 ห่วงเศรษฐกิจพอเพียง (>=50%) เพื่อรับโบนัส!"

	var choices: Array = _active_item.get("choices", [])
	for i: int in range(_choice_btns.size()):
		if i < choices.size():
			_choice_btns[i].visible = true
			_choice_btns[i].disabled = false
			_choice_btns[i].text = "[%d]  %s" % [i + 1, str(choices[i])]
		else:
			_choice_btns[i].visible = false

func _process(delta: float) -> void:
	_time_elapsed += delta
	_boat_scale = _boat_scale.lerp(Vector2.ONE, minf(1.0, delta * 9.0))
	if _invuln_timer > 0.0:
		_invuln_timer = maxf(0.0, _invuln_timer - delta)
	if _answer_cooldown > 0.0:
		_answer_cooldown = maxf(0.0, _answer_cooldown - delta)
	if _flash_alpha > 0.0:
		_flash_alpha = maxf(0.0, _flash_alpha - (delta / maxf(0.05, _flash_dur)) * 0.40)

	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null and bool(gs.get("is_active")) and not bool(gs.get("is_game_over")):
		if not _quest_open:
			_update_boat_movement(delta)
			_update_eddies(delta, gs)

	# Fade wake ripples
	var kept_wake: Array[Dictionary] = []
	for w: Dictionary in _wake:
		var life: float = float(w["life"]) - delta
		if life > 0.0:
			w["life"] = life
			kept_wake.append(w)
	_wake = kept_wake

	# Update particles
	var kept_p: Array[Dictionary] = []
	for p: Dictionary in _particles:
		var life: float = float(p["life"]) - delta
		if life > 0.0:
			var pos: Vector2 = p["pos"] as Vector2
			var vel: Vector2 = p["vel"] as Vector2
			p["pos"] = pos + vel * delta
			p["life"] = life
			kept_p.append(p)
	_particles = kept_p

	# Apply KampaiJuice trauma shake directly on Main Node2D (HUDLayer CanvasLayer stays steady!)
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null:
		var active_play: bool = gs != null and bool(gs.get("is_active")) and not bool(gs.get("is_game_over"))
		if active_play:
			position = juice.call("sample_camera_offset", delta) as Vector2
			rotation = float(juice.call("sample_camera_roll"))
		else:
			position = Vector2.ZERO
			rotation = 0.0

	# Flash overlay on HUDLayer (border-only 0.40-alpha degraded frame never shakes!)
	var capped_alpha: float = minf(0.40, _flash_alpha)
	if _flash_rect != null:
		_flash_rect.visible = _flash_alpha > 0.01 and not _flash_degraded
		if _flash_rect.visible:
			_flash_rect.color = Color(_flash_color.r, _flash_color.g, _flash_color.b, capped_alpha * 0.55)
	if _flash_border != null and _flash_border_style != null:
		_flash_border.visible = _flash_alpha > 0.01 and _flash_degraded
		if _flash_border.visible:
			_flash_border_style.border_color = Color(_flash_color.r, _flash_color.g, _flash_color.b, capped_alpha)

	_update_status_line()
	queue_redraw()

func _update_boat_movement(delta: float) -> void:
	var dir := Vector2.ZERO
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if Input.is_action_pressed("move_left") or (bridge != null and bool(bridge.get("t_left"))):
		dir.x -= 1.0
	if Input.is_action_pressed("move_right") or (bridge != null and bool(bridge.get("t_right"))):
		dir.x += 1.0
	if Input.is_action_pressed("move_up") or (bridge != null and bool(bridge.get("t_up"))):
		dir.y -= 1.0
	if Input.is_action_pressed("move_down") or (bridge != null and bool(bridge.get("t_down"))):
		dir.y += 1.0

	if dir.length_squared() > 0.01:
		dir = dir.normalized()
		_has_click_target = false
	elif _has_click_target:
		var to_t: Vector2 = _move_target - _boat_pos
		if to_t.length() > 14.0:
			dir = to_t.normalized()
		else:
			_has_click_target = false

	if dir.length_squared() > 0.01:
		_boat_pos += dir * BOAT_SPEED * delta
		_boat_pos.x = clampf(_boat_pos.x, 120.0, 1140.0)
		_boat_pos.y = clampf(_boat_pos.y, 120.0, 660.0)
		_boat_angle = dir.angle()
		_wake_timer -= delta
		if _wake_timer <= 0.0:
			_wake_timer = 0.08
			_wake.append({"pos": _boat_pos - dir * 20.0, "life": 0.9, "r": 10.0})

	var port_pos: Vector2 = PORTS[_target_port_idx]["pos"] as Vector2
	if _boat_pos.distance_to(port_pos) <= DOCK_RADIUS:
		_open_port_quest()

func _update_eddies(delta: float, gs: Node) -> void:
	for ed: Dictionary in _eddies:
		var pos: Vector2 = ed["pos"] as Vector2
		var vel: Vector2 = ed["vel"] as Vector2
		pos += vel * delta
		if pos.x < 280.0 or pos.x > 880.0:
			vel.x = -vel.x
		if pos.y < 180.0 or pos.y > 590.0:
			vel.y = -vel.y
		ed["pos"] = pos
		ed["vel"] = vel
		if _invuln_timer <= 0.0 and _boat_pos.distance_to(pos) < float(ed["r"]) + 20.0:
			_invuln_timer = INVULN_DURATION
			_boat_scale = Vector2(1.26, 0.78)
			_spawn_particles(_boat_pos, Color(0.55, 0.92, 1.0), 12)
			_trigger_juice("medium", _boat_pos, Color(0.65, 0.92, 1.0))
			var audio: Node = get_node_or_null("/root/KampaiAudio")
			if audio != null:
				audio.call("play_sfx", "storm_hit", 0.05)
			gs.call("apply_storm_hit", "🌊 เรือโดนกระแสน้ำวน!")
			_push_score_report()
			if bool(gs.get("is_game_over")):
				return

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT and not _quest_open:
		_move_target = (event as InputEventMouseButton).position
		_has_click_target = true
	elif _quest_open:
		if event.is_action_pressed("choice_1"):
			_on_choice_pressed(0)
		elif event.is_action_pressed("choice_2"):
			_on_choice_pressed(1)
		elif event.is_action_pressed("choice_3"):
			_on_choice_pressed(2)
		elif event.is_action_pressed("choice_4"):
			_on_choice_pressed(3)
	elif event.is_action_pressed("action_primary"):
		_try_dock_or_open_quest()

func _on_choice_pressed(idx: int) -> void:
	if not _quest_open:
		return
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or not bool(gs.get("is_active")) or bool(gs.get("is_game_over")) or _answer_cooldown > 0.0:
		return
	_answer_cooldown = 0.25
	var res: Dictionary = gs.call("submit_answer", _active_item, idx)
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	_quest_open = false
	_quest_panel.visible = false
	_has_click_target = false

	if bool(res.get("ok", false)):
		_era_answered += 1
		_boat_scale = Vector2(1.28, 0.78)
		_spawn_particles(_boat_pos, Color(0.99, 0.85, 0.28), 16)
		_trigger_juice("small", _boat_pos, Color(0.99, 0.90, 0.35))
		if audio != null:
			audio.call("play_sfx", "correct", 0.05)
		if _era_answered >= GameState.QUESTS_PER_ACT:
			_era_answered = 0
			var adv: Dictionary = gs.call("advance_era")
			_spawn_particles(_boat_pos, Color(0.35, 1.0, 0.70), 26)
			_trigger_juice("large", _boat_pos, Color(0.99, 0.88, 0.32))
			if audio != null:
				audio.call("play_sfx", "era_clear", 0.02)
			if not bool(adv.get("won_all", false)):
				_deck = gs.call("build_deck_for_act", int(adv.get("next_act", 1)))
				_deck_idx = 0
	else:
		_invuln_timer = INVULN_DURATION
		_spawn_particles(_boat_pos, Color(1.0, 0.38, 0.35), 14)
		_trigger_juice("medium", _boat_pos, Color(1.0, 0.30, 0.28))
		if audio != null:
			audio.call("play_sfx", "wrong", 0.05)

	_pick_next_port(int(gs.get("correct_count")) + int(gs.get("wrong_count")))
	_push_score_report()

func _trigger_juice(tier: String, pos: Vector2, flash_col: Color) -> void:
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null and juice.has_method("feedback"):
		juice.call("feedback", pos, tier, null, flash_col)

func _spawn_particles(origin: Vector2, col: Color, count: int) -> void:
	for _i: int in range(count):
		var a: float = randf() * TAU
		var spd: float = randf_range(50.0, 190.0)
		_particles.append({
			"pos": origin,
			"vel": Vector2(cos(a) * spd, sin(a) * spd),
			"life": randf_range(0.35, 0.75),
			"color": col,
			"size": randf_range(4.0, 8.0),
		})

func _update_status_line() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null:
		return
	var meta: Dictionary = gs.call("get_era_meta", int(gs.get("current_act")))
	var port_name: String = str(PORTS[_target_port_idx]["name"])
	_status_lbl.text = "%s (%d/%d) · เป้าหมาย: %s" % [
		str(meta.get("name", "")),
		_era_answered,
		GameState.QUESTS_PER_ACT,
		port_name,
	]
	_dock_btn.disabled = _quest_open

func _push_hud_snapshot() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if gs == null or bridge == null:
		return
	var act: int = int(gs.get("current_act"))
	var meta: Dictionary = gs.call("get_era_meta", act)
	bridge.call("push_hud", {
		"score": int(gs.get("score")),
		"correct": int(gs.get("correct_count")),
		"wrong": int(gs.get("wrong_count")),
		"lives": int(gs.get("sails")),
		"maxLives": GameState.MAX_SAILS,
		"streak": int(gs.get("streak")),
		"act": act,
		"stageName": str(meta.get("name", "")),
		"moderation": int(gs.get("moderation")),
		"reasonableness": int(gs.get("reasonableness")),
		"immunity": int(gs.get("immunity")),
	})

func _push_score_report() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if gs == null or bridge == null:
		return
	bridge.call("push_score_report", {
		"score": int(gs.get("score")),
		"correct": int(gs.get("correct_count")),
		"wrong": int(gs.get("wrong_count")),
		"lives": int(gs.get("sails")),
		"act": int(gs.get("current_act")),
	})

func _on_external_start(seed_val: int, mode_name: String, _payload: Dictionary) -> void:
	get_tree().paused = false
	_start_round_internal(seed_val, mode_name)

func _on_external_pause(paused: bool) -> void:
	if paused:
		position = Vector2.ZERO
		rotation = 0.0
	get_tree().paused = paused

func _on_external_opponents(opp_list: Array) -> void:
	_rivals = opp_list.duplicate(true)

func _on_external_choice(choice_idx: int) -> void:
	_on_choice_pressed(choice_idx)

func _on_external_action() -> void:
	_try_dock_or_open_quest()

func _on_flash_requested(color: Color, duration: float, degraded: bool) -> void:
	_flash_color = color
	_flash_dur = maxf(0.06, duration)
	_flash_degraded = degraded
	_flash_alpha = 0.40

func _on_hud_updated() -> void:
	_push_hud_snapshot()

func _on_toast_requested(message: String, tone: String, speak_word: String) -> void:
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if bridge != null:
		bridge.call("push_toast", message, tone, speak_word)

func _on_era_changed(act_num: int, _era_name: String) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if gs != null and audio != null:
		var meta: Dictionary = gs.call("get_era_meta", act_num)
		audio.call("start_bgm", str(meta.get("bgm", "river")))
	_push_hud_snapshot()

func _on_round_finished(won_all: bool) -> void:
	position = Vector2.ZERO
	rotation = 0.0
	_flash_alpha = 0.0
	if _flash_border != null:
		_flash_border.visible = false
	if _flash_rect != null:
		_flash_rect.visible = false
	var gs: Node = get_node_or_null("/root/GameState")
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if audio != null:
		audio.call("stop_bgm")
		audio.call("play_sfx", "era_clear" if won_all else "game_over", 0.02)
	if gs != null and bridge != null:
		bridge.call("push_round_end", {
			"score": int(gs.get("score")),
			"correct": int(gs.get("correct_count")),
			"wrong": int(gs.get("wrong_count")),
			"lives": int(gs.get("sails")),
			"wonAll": won_all,
			"won": won_all,
		})

func _draw() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var act: int = int(gs.get("current_act")) if gs != null else 1
	var meta: Dictionary = gs.call("get_era_meta", act) if gs != null else {
		"accent": Color(0.22, 0.84, 0.72),
		"water_top": Color(0.06, 0.28, 0.42),
		"water_bot": Color(0.05, 0.20, 0.34),
	}
	var w_top: Color = meta.get("water_top", Color(0.06, 0.28, 0.42)) as Color
	var w_bot: Color = meta.get("water_bot", Color(0.05, 0.20, 0.34)) as Color
	var accent: Color = meta.get("accent", Color(0.22, 0.84, 0.72)) as Color

	# Ocean & river background
	draw_rect(Rect2(0, 0, VIEW_W, VIEW_H), w_bot)
	draw_rect(Rect2(0, 0, VIEW_W, 300), w_top)

	# Stylized wave lines
	for wy: int in range(110, int(VIEW_H), 46):
		var shift: float = sin(_time_elapsed * 1.4 + float(wy) * 0.04) * 18.0
		draw_line(Vector2(40 + shift, wy), Vector2(180 + shift, wy), Color(1, 1, 1, 0.06), 2.0)
		draw_line(Vector2(920 - shift, wy + 14), Vector2(1140 - shift, wy + 14), Color(1, 1, 1, 0.06), 2.0)

	# Stylized golden-parchment silhouette of Siam landmass (North, Northeast, Central, East, West, South)
	var land_pts := PackedVector2Array([
		Vector2(420, 128), Vector2(545, 118), Vector2(615, 175), Vector2(825, 175),
		Vector2(875, 290), Vector2(780, 365), Vector2(790, 420), Vector2(705, 420),
		Vector2(620, 370), Vector2(535, 395), Vector2(490, 505), Vector2(550, 620),
		Vector2(455, 635), Vector2(420, 510), Vector2(445, 415), Vector2(340, 365),
		Vector2(360, 260), Vector2(410, 200),
	])
	draw_colored_polygon(land_pts, Color(0.22, 0.44, 0.28, 0.88))
	var land_outline: PackedVector2Array = land_pts.duplicate()
	land_outline.append(land_pts[0])
	draw_polyline(land_outline, Color(0.95, 0.84, 0.52, 0.55), 3.0)

	# Stylized Chao Phraya & Mekong rivers
	draw_line(Vector2(475, 175), Vector2(565, 345), Color(0.20, 0.68, 0.88, 0.85), 9.0)
	draw_line(Vector2(565, 345), Vector2(595, 425), Color(0.20, 0.68, 0.88, 0.85), 11.0)
	draw_line(Vector2(640, 165), Vector2(855, 215), Color(0.20, 0.68, 0.88, 0.7), 7.0)

	# Route dashed line from boat to active quest port
	var t_port: Dictionary = PORTS[_target_port_idx]
	draw_line(_boat_pos, t_port["pos"] as Vector2, Color(0.99, 0.86, 0.30, 0.45), 3.0)

	# Wake ripples behind boat
	for w: Dictionary in _wake:
		var wl: float = clampf(float(w["life"]), 0.0, 1.0)
		draw_arc(w["pos"] as Vector2, 8.0 + (1.0 - wl) * 20.0, 0.0, TAU, 16, Color(0.85, 0.96, 1.0, wl * 0.45), 2.0)

	# 6 regional ports
	for i: int in range(PORTS.size()):
		var pt: Dictionary = PORTS[i]
		var pp: Vector2 = pt["pos"] as Vector2
		var p_col: Color = pt["col"] as Color
		var is_target: bool = (i == _target_port_idx)
		if is_target:
			var halo: float = 28.0 + sin(_time_elapsed * 5.0) * 6.0
			draw_circle(pp, halo, Color(0.99, 0.84, 0.25, 0.28))
			draw_arc(pp, halo + 4.0, 0.0, TAU, 24, Color(0.99, 0.86, 0.28, 0.95), 3.0)
		draw_circle(pp, 14.0, p_col)
		draw_circle(pp, 7.0, Color(0.99, 0.98, 0.92))

	# Moving river eddies (hazards)
	for ed: Dictionary in _eddies:
		var ep: Vector2 = ed["pos"] as Vector2
		var er: float = float(ed["r"])
		draw_arc(ep, er, _time_elapsed * 3.0, _time_elapsed * 3.0 + PI * 1.4, 18, Color(0.62, 0.92, 1.0, 0.72), 3.0)
		draw_arc(ep, er * 0.55, -_time_elapsed * 4.0, -_time_elapsed * 4.0 + PI * 1.3, 14, Color(0.92, 0.98, 1.0, 0.72), 2.5)

	# Merchant Junk Boat (steady 0.72 alpha invuln — NO strobing blink!)
	var b_alpha: float = 0.72 if _invuln_timer > 0.0 else 1.0
	draw_set_transform(_boat_pos, _boat_angle + PI * 0.5, _boat_scale)
	var hull := PackedVector2Array([
		Vector2(0, -28), Vector2(16, -6), Vector2(13, 20), Vector2(-13, 20), Vector2(-16, -6)
	])
	draw_colored_polygon(hull, Color(0.58, 0.30, 0.14, b_alpha))
	draw_polyline(hull, Color(0.98, 0.82, 0.32, b_alpha), 2.5)
	# Billowing red-gold Siamese sail
	var sail_sway: float = sin(_time_elapsed * 3.2) * 3.0
	var sail := PackedVector2Array([
		Vector2(-18, 2), Vector2(18, 2), Vector2(14 + sail_sway, -12), Vector2(-14 + sail_sway, -12)
	])
	draw_colored_polygon(sail, Color(0.92, 0.24, 0.22, b_alpha))
	draw_line(Vector2(-18, 2), Vector2(18, 2), Color(0.99, 0.84, 0.30, b_alpha), 3.0)
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

	# 3 Sufficiency Economy Meters Card (Right side)
	if gs != null:
		var mx: float = 975.0
		var my: float = 148.0
		draw_rect(Rect2(mx, my, 275, 198), Color(0.05, 0.12, 0.20, 0.88))
		var bal: bool = bool(gs.call("are_meters_balanced"))
		draw_rect(Rect2(mx, my, 275, 198), Color(0.99, 0.84, 0.26) if bal else accent, false, 3.0)
		var meters: Array[Dictionary] = [
			{"val": int(gs.get("moderation")), "col": Color(0.32, 0.90, 0.56), "y": my + 48},
			{"val": int(gs.get("reasonableness")), "col": Color(0.35, 0.78, 0.98), "y": my + 102},
			{"val": int(gs.get("immunity")), "col": Color(0.99, 0.78, 0.28), "y": my + 156},
		]
		for m: Dictionary in meters:
			var mv: float = clampf(float(m["val"]) / 100.0, 0.0, 1.0)
			var bar_y: float = float(m["y"])
			draw_rect(Rect2(mx + 18, bar_y, 238, 18), Color(0.14, 0.22, 0.30))
			draw_rect(Rect2(mx + 18, bar_y, 238 * mv, 18), m["col"] as Color)
			draw_line(Vector2(mx + 18 + 119, bar_y - 4), Vector2(mx + 18 + 119, bar_y + 22), Color(1, 1, 1, 0.45), 2.0)

	# Particles
	for p: Dictionary in _particles:
		var pp_pos: Vector2 = p["pos"] as Vector2
		var p_col: Color = p["color"] as Color
		var p_life: float = clampf(float(p["life"]) * 1.5, 0.0, 1.0)
		draw_circle(pp_pos, float(p["size"]) * p_life, Color(p_col.r, p_col.g, p_col.b, p_life))

	# Rival dots along northern sea border when online
	if not _rivals.is_empty():
		var idx_r: int = 0
		for rv: Variant in _rivals:
			if typeof(rv) != TYPE_DICTIONARY:
				continue
			var rd: Dictionary = rv as Dictionary
			if bool(rd.get("me", false)):
				continue
			var r_score: float = float(rd.get("v", rd.get("score", 0)))
			var rx: float = 120.0 + clampf(r_score / 2400.0, 0.0, 1.0) * 760.0
			draw_circle(Vector2(rx, 108.0 + float(idx_r % 2) * 10.0), 6.0, Color(0.99, 0.72, 0.22, 0.9))
			idx_r += 1
