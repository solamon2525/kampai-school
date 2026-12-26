extends Node2D
## Cyber Bot Factory — Procedural 2D Logic-Circuit & Algorithm Conveyor Game (Godot 4.4.1)
## Features:
## - Animated dual-lane conveyor belt with rolling cyber bots & phishing threat drones
## - 3 factory shifts (Sequences & Loops / Conditionals & Logic / Debugging & Digital Safety)
## - Full KampaiJuice integration (trauma shake, hit-stop, squash/pop, spark particles,
##   border-only 0.40-alpha degraded flash under reduce_flash / WCAG cap, steady 0.72-alpha invuln)
## - Full KampaiBridge v2 integration (seed, mode, pause, opponents, touch inputs, onScoreReport)

const VIEW_W: float = 1280.0
const VIEW_H: float = 720.0
const BELT_Y: float = 286.0
const SCANNER_X: float = 960.0
const START_BOT_X: float = 150.0
const BOT_BASE_SPEED: float = 64.0
const INVULN_DURATION: float = 1.1

@onready var _flash_rect: ColorRect = $HUDLayer/FlashRect

var _flash_border: Panel
var _flash_border_style: StyleBoxFlat
var _ui_panel: PanelContainer
var _concept_lbl: Label
var _prompt_lbl: Label
var _code_lbl: Label
var _hint_lbl: Label
var _choice_btns: Array[Button] = []
var _firewall_btn: Button
var _status_lbl: Label

var _deck: Array[Dictionary] = []
var _deck_idx: int = 0
var _shift_answered: int = 0
var _active_item: Dictionary = {}
var _bot_x: float = START_BOT_X
var _bot_y: float = BELT_Y
var _bot_lane: int = 0
var _bot_bob: float = 0.0
var _belt_scroll: float = 0.0
var _scanner_pulse: float = 0.0
var _drone_x: float = 520.0
var _drone_target_lane: int = 0
var _drone_scale: Vector2 = Vector2.ONE
var _bot_scale: Vector2 = Vector2.ONE
var _invuln_timer: float = 0.0
var _answer_cooldown: float = 0.0
var _time_elapsed: float = 0.0
var _flash_alpha: float = 0.0
var _flash_color: Color = Color.WHITE
var _flash_degraded: bool = false
var _flash_dur: float = 0.14
var _phish_active: bool = false
var _phish_x: float = 110.0
var _phish_y: float = 178.0
var _phish_timer: float = 7.5
var _particles: Array[Dictionary] = []
var _rivals: Array = []

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_PAUSABLE
	_build_hud_overlay()
	_connect_autoloads()
	# Start a safe preview deck immediately; web bridge overrides with seeded round on start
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
		gs.connect("shift_changed", _on_shift_changed)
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
	_status_lbl.size = Vector2(780, 34)
	_status_lbl.add_theme_font_size_override("font_size", 20)
	_status_lbl.add_theme_color_override("font_color", Color(0.75, 0.94, 1.0))
	layer.add_child(_status_lbl)

	_firewall_btn = Button.new()
	_firewall_btn.text = "🛡️ สกัด PHISH [SPACE]"
	_firewall_btn.position = Vector2(980, 58)
	_firewall_btn.size = Vector2(270, 48)
	_firewall_btn.focus_mode = Control.FOCUS_NONE
	_firewall_btn.pressed.connect(_trigger_firewall_pulse)
	layer.add_child(_firewall_btn)

	_ui_panel = PanelContainer.new()
	_ui_panel.position = Vector2(36, 420)
	_ui_panel.size = Vector2(1208, 272)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.05, 0.09, 0.19, 0.92)
	style.border_color = Color(0.18, 0.78, 0.96, 0.85)
	style.set_border_width_all(3)
	style.set_corner_radius_all(18)
	style.content_margin_left = 20
	style.content_margin_right = 20
	style.content_margin_top = 14
	style.content_margin_bottom = 14
	_ui_panel.add_theme_stylebox_override("panel", style)
	layer.add_child(_ui_panel)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 8)
	_ui_panel.add_child(vbox)

	var top_row := HBoxContainer.new()
	top_row.add_theme_constant_override("separation", 14)
	vbox.add_child(top_row)

	_concept_lbl = Label.new()
	_concept_lbl.add_theme_font_size_override("font_size", 18)
	_concept_lbl.add_theme_color_override("font_color", Color(0.99, 0.84, 0.25))
	_concept_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top_row.add_child(_concept_lbl)

	_code_lbl = Label.new()
	_code_lbl.add_theme_font_size_override("font_size", 18)
	_code_lbl.add_theme_color_override("font_color", Color(0.55, 0.98, 0.75))
	top_row.add_child(_code_lbl)

	_prompt_lbl = Label.new()
	_prompt_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_prompt_lbl.add_theme_font_size_override("font_size", 22)
	_prompt_lbl.add_theme_color_override("font_color", Color(0.96, 0.98, 1.0))
	vbox.add_child(_prompt_lbl)

	_hint_lbl = Label.new()
	_hint_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_hint_lbl.add_theme_font_size_override("font_size", 15)
	_hint_lbl.add_theme_color_override("font_color", Color(0.68, 0.84, 0.98))
	vbox.add_child(_hint_lbl)

	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 12)
	grid.add_theme_constant_override("v_separation", 10)
	vbox.add_child(grid)

	for i: int in range(4):
		var btn := Button.new()
		btn.custom_minimum_size = Vector2(560, 52)
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		btn.add_theme_font_size_override("font_size", 18)
		btn.text = "%d) ..." % (i + 1)
		btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		btn.clip_text = false
		var b_style := StyleBoxFlat.new()
		b_style.bg_color = Color(0.11, 0.19, 0.36, 0.96)
		b_style.border_color = Color(0.36, 0.65, 0.95, 0.85)
		b_style.set_border_width_all(2)
		b_style.set_corner_radius_all(12)
		b_style.content_margin_left = 14
		b_style.content_margin_right = 14
		btn.add_theme_stylebox_override("normal", b_style)
		var hover_s: StyleBoxFlat = b_style.duplicate() as StyleBoxFlat
		hover_s.bg_color = Color(0.17, 0.30, 0.56, 1.0)
		hover_s.border_color = Color(0.99, 0.84, 0.25, 1.0)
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
	_shift_answered = 0
	_deck_idx = 0
	_invuln_timer = 0.0
	_answer_cooldown = 0.0
	_particles.clear()
	_phish_active = false
	_phish_timer = 7.0
	_flash_alpha = 0.0
	position = Vector2.ZERO
	rotation = 0.0
	if _flash_border != null:
		_flash_border.visible = false
	if _flash_rect != null:
		_flash_rect.visible = false
	_deck = gs.call("build_deck_for_act", 1)
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if audio != null:
		audio.call("start_bgm", "shift_1")
	_spawn_next_bot()
	_push_hud_snapshot()

func _spawn_next_bot() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or bool(gs.get("is_game_over")):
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

	_bot_x = START_BOT_X
	_bot_lane = int(_deck_idx % 2)
	_bot_y = BELT_Y - 58.0 if _bot_lane == 0 else BELT_Y + 42.0
	_bot_scale = Vector2(1.18, 0.84)
	_refresh_card_ui()
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if audio != null:
		audio.call("play_sfx", "spawn_bot", 0.06)

func _refresh_card_ui() -> void:
	if _active_item.is_empty():
		return
	var is_rev: bool = bool(_active_item.get("is_review", false))
	var tag: String = "🔁 ทบทวนจุดพลาด · " if is_rev else ""
	_concept_lbl.text = "%s%s" % [tag, str(_active_item.get("concept", "ภารกิจโค้ด"))]
	_code_lbl.text = str(_active_item.get("codeSnippet", ""))
	_prompt_lbl.text = str(_active_item.get("prompt", ""))
	if is_rev:
		_hint_lbl.text = "💡 คำใบ้กลยุทธ์: %s" % str(_active_item.get("strategyHint", ""))
	else:
		_hint_lbl.text = "กดปุ่ม 1-4 หรือคลิกการ์ดคำตอบก่อนหุ่นถึงประตูสแกน · ใช้ Space สกัด Phishing Bot"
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
	_belt_scroll = fmod(_belt_scroll + delta * (90.0 + _current_act() * 20.0), 64.0)
	_scanner_pulse += delta * 4.5
	_bot_bob = sin(_time_elapsed * 6.0) * 3.0
	_bot_scale = _bot_scale.lerp(Vector2.ONE, minf(1.0, delta * 9.0))
	_drone_scale = _drone_scale.lerp(Vector2.ONE, minf(1.0, delta * 10.0))

	if _invuln_timer > 0.0:
		_invuln_timer = maxf(0.0, _invuln_timer - delta)
	if _answer_cooldown > 0.0:
		_answer_cooldown = maxf(0.0, _answer_cooldown - delta)
	if _flash_alpha > 0.0:
		_flash_alpha = maxf(0.0, _flash_alpha - (delta / maxf(0.05, _flash_dur)) * 0.40)

	# Move inspector drone via keyboard or virtual touch input
	var move_x: float = 0.0
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if Input.is_action_pressed("move_left") or (bridge != null and bool(bridge.get("t_left"))):
		move_x -= 1.0
	if Input.is_action_pressed("move_right") or (bridge != null and bool(bridge.get("t_right"))):
		move_x += 1.0
	if Input.is_action_just_pressed("move_up") or (bridge != null and bool(bridge.get("t_up"))):
		_drone_target_lane = 0
	if Input.is_action_just_pressed("move_down") or (bridge != null and bool(bridge.get("t_down"))):
		_drone_target_lane = 1
	_drone_x = clampf(_drone_x + move_x * 340.0 * delta, 140.0, 910.0)

	# Game logic when active
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null and bool(gs.get("is_active")) and not bool(gs.get("is_game_over")):
		var speed: float = BOT_BASE_SPEED + float(_current_act() - 1) * 16.0
		_bot_x += speed * delta
		if _bot_x >= SCANNER_X:
			_handle_timeout_hit()

		# Phishing bot bonus mini-threat (intensifies in Act 3)
		_phish_timer -= delta
		if not _phish_active and _phish_timer <= 0.0:
			_phish_active = true
			_phish_x = 120.0
			_phish_y = 148.0 if _current_act() >= 2 else 172.0
			_phish_timer = 12.0 if _current_act() < 3 else 7.5
		if _phish_active:
			var p_speed: float = 110.0 + float(_current_act()) * 22.0
			_phish_x += p_speed * delta
			if _phish_x >= SCANNER_X:
				_phish_active = false
				if _invuln_timer <= 0.0:
					_invuln_timer = INVULN_DURATION
					_trigger_juice("medium", Vector2(SCANNER_X, _phish_y), Color(1.0, 0.25, 0.25))
					var audio: Node = get_node_or_null("/root/KampaiAudio")
					if audio != null:
						audio.call("play_sfx", "wrong", 0.04)
					gs.call("apply_hazard_hit", "⚠️ Phishing Bot หลุดเข้าเครื่องสแกน!")
					_push_score_report()

	# Update particles
	var kept: Array[Dictionary] = []
	for p: Dictionary in _particles:
		var life: float = float(p["life"]) - delta
		if life > 0.0:
			var pos: Vector2 = p["pos"] as Vector2
			var vel: Vector2 = p["vel"] as Vector2
			vel.y += 280.0 * delta
			p["pos"] = pos + vel * delta
			p["vel"] = vel
			p["life"] = life
			kept.append(p)
	_particles = kept

	# Update camera shake transform directly on Main Node2D (HUDLayer CanvasLayer stays steady!)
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

	_firewall_btn.text = "🛡️ สกัด PHISH [SPACE]!" if _phish_active else "🛡️ เกราะพร้อมทำงาน [SPACE]"
	_firewall_btn.modulate = Color(1.0, 0.52, 0.45) if _phish_active else Color(0.82, 0.95, 1.0)
	_update_status_line()
	queue_redraw()

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("choice_1"):
		_on_choice_pressed(0)
	elif event.is_action_pressed("choice_2"):
		_on_choice_pressed(1)
	elif event.is_action_pressed("choice_3"):
		_on_choice_pressed(2)
	elif event.is_action_pressed("choice_4"):
		_on_choice_pressed(3)
	elif event.is_action_pressed("action_primary"):
		_trigger_firewall_pulse()

func _on_choice_pressed(idx: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or not bool(gs.get("is_active")) or bool(gs.get("is_game_over")) or _answer_cooldown > 0.0:
		return
	_answer_cooldown = 0.25
	var res: Dictionary = gs.call("submit_answer", _active_item, idx)
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if bool(res.get("ok", false)):
		_shift_answered += 1
		_bot_scale = Vector2(1.30, 0.76)
		_drone_scale = Vector2(1.22, 0.84)
		_spawn_sparks(Vector2(_bot_x, _bot_y), Color(0.25, 0.98, 0.65), 14)
		_trigger_juice("small", Vector2(_bot_x, _bot_y), Color(0.35, 1.0, 0.75))
		if audio != null:
			audio.call("play_sfx", "correct", 0.05)
		if _shift_answered >= GameState.ITEMS_PER_SHIFT:
			_shift_answered = 0
			var adv: Dictionary = gs.call("advance_shift")
			_spawn_sparks(Vector2(SCANNER_X, BELT_Y), Color(0.99, 0.84, 0.25), 24)
			_trigger_juice("large", Vector2(SCANNER_X, BELT_Y), Color(0.99, 0.88, 0.32))
			if audio != null:
				audio.call("play_sfx", "shift_clear", 0.02)
			if not bool(adv.get("won_all", false)):
				_deck = gs.call("build_deck_for_act", int(adv.get("next_act", 1)))
				_deck_idx = 0
	else:
		_invuln_timer = INVULN_DURATION
		_spawn_sparks(Vector2(_bot_x, _bot_y), Color(1.0, 0.35, 0.35), 12)
		_trigger_juice("medium", Vector2(_bot_x, _bot_y), Color(1.0, 0.28, 0.28))
		if audio != null:
			audio.call("play_sfx", "wrong", 0.05)

	_push_score_report()
	if not bool(gs.get("is_game_over")):
		_spawn_next_bot()

func _handle_timeout_hit() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null:
		return
	_invuln_timer = INVULN_DURATION
	gs.call("queue_mistake", _active_item)
	_spawn_sparks(Vector2(SCANNER_X, _bot_y), Color(1.0, 0.32, 0.32), 14)
	_trigger_juice("medium", Vector2(SCANNER_X, _bot_y), Color(1.0, 0.3, 0.25))
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if audio != null:
		audio.call("play_sfx", "wrong", 0.04)
	gs.call("apply_hazard_hit", "⏰ หุ่นถึงประตูสแกนก่อนซ่อมโค้ด!")
	_push_score_report()
	if not bool(gs.get("is_game_over")):
		_spawn_next_bot()

func _trigger_firewall_pulse() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or not bool(gs.get("is_active")) or bool(gs.get("is_game_over")):
		return
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if _phish_active:
		_phish_active = false
		_drone_scale = Vector2(1.26, 0.80)
		_spawn_sparks(Vector2(_phish_x, _phish_y), Color(0.25, 0.88, 1.0), 16)
		_trigger_juice("small", Vector2(_phish_x, _phish_y), Color(0.35, 0.9, 1.0))
		gs.call("award_firewall_block")
		if audio != null:
			audio.call("play_sfx", "firewall_block", 0.05)
		_push_score_report()
	else:
		if audio != null:
			audio.call("play_sfx", "switch_gate", 0.06)
		_drone_target_lane = 1 - _drone_target_lane

func _trigger_juice(tier: String, pos: Vector2, flash_col: Color) -> void:
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null and juice.has_method("feedback"):
		juice.call("feedback", pos, tier, null, flash_col)

func _spawn_sparks(origin: Vector2, col: Color, count: int) -> void:
	for _i: int in range(count):
		var angle: float = randf() * TAU
		var spd: float = randf_range(80.0, 260.0)
		_particles.append({
			"pos": origin,
			"vel": Vector2(cos(angle) * spd, sin(angle) * spd - 60.0),
			"life": randf_range(0.32, 0.65),
			"color": col,
			"size": randf_range(3.5, 7.0),
		})

func _current_act() -> int:
	var gs: Node = get_node_or_null("/root/GameState")
	return int(gs.get("current_act")) if gs != null else 1

func _update_status_line() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null:
		return
	var meta: Dictionary = gs.call("get_shift_meta", int(gs.get("current_act")))
	var q_size: int = (gs.get("mistake_queue") as Array).size()
	var rev_txt: String = " · รอทบทวน %d" % q_size if q_size > 0 else ""
	_status_lbl.text = "%s (%d/%d)%s" % [
		str(meta.get("name", "")),
		_shift_answered,
		GameState.ITEMS_PER_SHIFT,
		rev_txt,
	]

func _push_hud_snapshot() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if gs == null or bridge == null:
		return
	var act: int = int(gs.get("current_act"))
	var meta: Dictionary = gs.call("get_shift_meta", act)
	bridge.call("push_hud", {
		"score": int(gs.get("score")),
		"correct": int(gs.get("correct_count")),
		"wrong": int(gs.get("wrong_count")),
		"lives": int(gs.get("shields")),
		"maxLives": GameState.MAX_SHIELDS,
		"streak": int(gs.get("streak")),
		"act": act,
		"stageName": str(meta.get("name", "")),
		"blockedPhish": int(gs.get("blocked_phish")),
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
		"lives": int(gs.get("shields")),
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
	_trigger_firewall_pulse()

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

func _on_shift_changed(act_num: int, _shift_name: String) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if gs != null and audio != null:
		var meta: Dictionary = gs.call("get_shift_meta", act_num)
		audio.call("start_bgm", str(meta.get("bgm", "shift_1")))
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
		audio.call("play_sfx", "shift_clear" if won_all else "game_over", 0.02)
	if gs != null and bridge != null:
		bridge.call("push_round_end", {
			"score": int(gs.get("score")),
			"correct": int(gs.get("correct_count")),
			"wrong": int(gs.get("wrong_count")),
			"lives": int(gs.get("shields")),
			"wonAll": won_all,
			"won": won_all,
		})

func _draw() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var act: int = int(gs.get("current_act")) if gs != null else 1
	var meta: Dictionary = gs.call("get_shift_meta", act) if gs != null else {
		"accent": Color(0.13, 0.83, 0.93),
		"bg_top": Color(0.05, 0.11, 0.22),
		"bg_bottom": Color(0.08, 0.18, 0.34),
	}
	var accent: Color = meta.get("accent", Color.CYAN) as Color
	var bg_top: Color = meta.get("bg_top", Color(0.05, 0.11, 0.22)) as Color
	var bg_bottom: Color = meta.get("bg_bottom", Color(0.08, 0.18, 0.34)) as Color

	# Background gradient bands & subtle circuit grid
	draw_rect(Rect2(0, 0, VIEW_W, VIEW_H), bg_bottom)
	draw_rect(Rect2(0, 0, VIEW_W, 240), bg_top)
	for gx: int in range(0, int(VIEW_W), 64):
		draw_line(Vector2(gx, 0), Vector2(gx, 420), Color(accent.r, accent.g, accent.b, 0.09), 1.0)
	for gy: int in range(96, 420, 64):
		draw_line(Vector2(0, gy), Vector2(VIEW_W, gy), Color(accent.r, accent.g, accent.b, 0.09), 1.0)

	# Upper phishing lane track
	draw_rect(Rect2(80, 140, 900, 56), Color(0.18, 0.07, 0.14, 0.72))
	draw_rect(Rect2(80, 140, 900, 56), Color(0.95, 0.32, 0.42, 0.45), false, 2.0)

	# Dual assembly conveyor belt
	draw_rect(Rect2(70, BELT_Y - 78, 920, 162), Color(0.09, 0.14, 0.24, 0.95))
	draw_rect(Rect2(70, BELT_Y - 78, 920, 162), accent, false, 3.0)
	draw_line(Vector2(70, BELT_Y + 3), Vector2(990, BELT_Y + 3), Color(accent.r, accent.g, accent.b, 0.5), 2.0)

	# Moving chevron rollers
	var start_x: float = 80.0 - _belt_scroll
	while start_x < 970.0:
		var sx: float = maxf(80.0, start_x)
		draw_line(Vector2(sx, BELT_Y - 70), Vector2(sx + 20, BELT_Y - 40), Color(accent.r, accent.g, accent.b, 0.35), 4.0)
		draw_line(Vector2(sx + 20, BELT_Y - 40), Vector2(sx, BELT_Y - 10), Color(accent.r, accent.g, accent.b, 0.35), 4.0)
		draw_line(Vector2(sx, BELT_Y + 16), Vector2(sx + 20, BELT_Y + 46), Color(accent.r, accent.g, accent.b, 0.35), 4.0)
		draw_line(Vector2(sx + 20, BELT_Y + 46), Vector2(sx, BELT_Y + 76), Color(accent.r, accent.g, accent.b, 0.35), 4.0)
		start_x += 64.0

	# Scanner Logic Gate Tower on right
	var pulse: float = 0.65 + 0.35 * sin(_scanner_pulse)
	draw_rect(Rect2(SCANNER_X, 118, 250, 276), Color(0.07, 0.13, 0.24, 0.96))
	draw_rect(Rect2(SCANNER_X, 118, 250, 276), Color(accent.r, accent.g, accent.b, pulse), false, 4.0)
	draw_circle(Vector2(SCANNER_X + 125, 215), 54.0, Color(accent.r, accent.g, accent.b, 0.22 * pulse))
	draw_circle(Vector2(SCANNER_X + 125, 215), 34.0, Color(accent.r, accent.g, accent.b, 0.85))
	draw_rect(Rect2(SCANNER_X + 26, 286, 198, 80), Color(0.04, 0.08, 0.16, 0.95))
	var progress_ratio: float = clampf((_bot_x - START_BOT_X) / (SCANNER_X - START_BOT_X), 0.0, 1.0)
	var bar_col: Color = Color(0.22, 0.94, 0.56) if progress_ratio < 0.65 else Color(0.99, 0.45, 0.28)
	draw_rect(Rect2(SCANNER_X + 38, 326, 174 * progress_ratio, 22), bar_col)
	draw_rect(Rect2(SCANNER_X + 38, 326, 174, 22), Color(0.85, 0.92, 1.0, 0.6), false, 2.0)

	# Inspector Drone (player avatar)
	var dy: float = 118.0 if _drone_target_lane == 0 else 390.0
	var drone_pos := Vector2(_drone_x, dy)
	draw_set_transform(drone_pos, 0.0, _drone_scale)
	draw_circle(Vector2.ZERO, 20.0, Color(0.99, 0.84, 0.25, 0.25))
	draw_rect(Rect2(-22, -12, 44, 24), Color(0.22, 0.72, 0.98))
	draw_circle(Vector2(0, 0), 7.0, Color(0.99, 0.94, 0.45))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

	# Active Cyber Bot carrying logic task (steady 0.72 alpha invuln — NO strobing blink!)
	var bot_alpha: float = 0.72 if _invuln_timer > 0.0 else 1.0
	var bot_pos := Vector2(_bot_x, _bot_y + _bot_bob)
	draw_set_transform(bot_pos, 0.0, _bot_scale)
	draw_rect(Rect2(-34, -36, 68, 56), Color(0.18, 0.58, 0.94, bot_alpha))
	draw_rect(Rect2(-34, -36, 68, 56), Color(0.88, 0.96, 1.0, bot_alpha), false, 3.0)
	# Antenna + eyes
	draw_line(Vector2(0, -36), Vector2(0, -52), Color(0.99, 0.84, 0.25, bot_alpha), 4.0)
	draw_circle(Vector2(0, -54), 6.0, Color(0.99, 0.84, 0.25, bot_alpha))
	draw_rect(Rect2(-20, -22, 14, 10), Color(0.12, 0.98, 0.72, bot_alpha))
	draw_rect(Rect2(6, -22, 14, 10), Color(0.12, 0.98, 0.72, bot_alpha))
	# Wheels
	draw_circle(Vector2(-18, 24), 9.0, Color(0.12, 0.16, 0.24, bot_alpha))
	draw_circle(Vector2(18, 24), 9.0, Color(0.12, 0.16, 0.24, bot_alpha))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

	# Incoming Phishing Bot threat
	if _phish_active:
		var pp := Vector2(_phish_x, _phish_y + sin(_time_elapsed * 12.0) * 4.0)
		var pts := PackedVector2Array([
			pp + Vector2(30, 0),
			pp + Vector2(-22, -20),
			pp + Vector2(-14, 0),
			pp + Vector2(-22, 20),
		])
		draw_colored_polygon(pts, Color(0.98, 0.22, 0.34, 0.96))
		draw_circle(pp + Vector2(-2, 0), 7.0, Color(1.0, 0.92, 0.32))

	# Particles
	for p: Dictionary in _particles:
		var p_pos: Vector2 = p["pos"] as Vector2
		var p_col: Color = p["color"] as Color
		var p_life: float = clampf(float(p["life"]) * 2.0, 0.0, 1.0)
		draw_circle(p_pos, float(p["size"]) * p_life, Color(p_col.r, p_col.g, p_col.b, p_life))

	# Subtle rival progress dots along top belt rail when online
	if not _rivals.is_empty():
		var idx_r: int = 0
		for rv: Variant in _rivals:
			if typeof(rv) != TYPE_DICTIONARY:
				continue
			var rd: Dictionary = rv as Dictionary
			if bool(rd.get("me", false)):
				continue
			var r_score: float = float(rd.get("v", rd.get("score", 0)))
			var rx: float = 80.0 + clampf(r_score / 2400.0, 0.0, 1.0) * 860.0
			draw_circle(Vector2(rx, 108.0 + float(idx_r % 2) * 10.0), 6.0, Color(0.99, 0.72, 0.22, 0.9))
			idx_r += 1
