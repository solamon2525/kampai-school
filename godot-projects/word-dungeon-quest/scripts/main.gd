extends Node2D
## Word Dungeon Quest — Top-down procedural 2D Action-RPG Dungeon (Godot 4.4.1).
## Features: 3-Act rune rooms (Phonics -> Sight Words -> Grammar Boss),
## WASD/Arrow/Touch movement, rune doors, sword slash projectiles,
## KampaiJuice trauma^2 shake + hit-stop + squash/pop + border-only 0.40-alpha
## degraded flash + steady 0.72-alpha invulnerability under reduce_flash,
## and safe post-answer Bilingual TTS via KampaiBridge.

const VIEW_W: float = 1280.0
const VIEW_H: float = 720.0
const ROOM_RECT := Rect2(140.0, 96.0, 1000.0, 540.0)
const ALTAR_POS := Vector2(640.0, 290.0)
const DOOR_POS := Vector2(640.0, 118.0)
const BOSS_POS := Vector2(640.0, 210.0)
const PLAYER_RADIUS: float = 22.0
const PLAYER_SPEED: float = 290.0

@onready var overlay_layer: CanvasLayer = $OverlayLayer

var player_pos := Vector2(640.0, 520.0)
var player_facing := Vector2.UP
var player_scale := Vector2.ONE
var player_invuln: float = 0.0
var walk_phase: float = 0.0

var boss_pos := BOSS_POS
var boss_bob: float = 0.0
var boss_scale := Vector2.ONE
var boss_flash_t: float = 0.0

var door_open: bool = false
var door_anim: float = 0.0
var altar_pulse: float = 0.0
var torch_time: float = 0.0

var quiz_open: bool = false
var await_room_exit: bool = false
var feedback_lock_t: float = 0.0

var slash_bolts: Array[Dictionary] = []
var particles: Array[Dictionary] = []

var flash_color := Color.WHITE
var flash_timer: float = 0.0
var flash_duration: float = 0.14
var flash_degraded: bool = false

# UI nodes built procedurally so .pck stays ultra-light (< 0.5 MB)
var ui_panel: PanelContainer
var ui_act_lbl: Label
var ui_prompt_lbl: Label
var ui_hint_lbl: Label
var ui_feedback_lbl: Label
var ui_clue_btn: Button
var ui_choice_btns: Array[Button] = []
var ui_interact_hint: Label

var _step_timer: float = 0.0
var _hud_sync_timer: float = 0.0
var _is_paused: bool = false

func _ready() -> void:
	_build_quiz_overlay()
	_connect_signals()
	_apply_act_music()
	_sync_hud(true)
	queue_redraw()

func _connect_signals() -> void:
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null:
		juice.connect("flash_requested", Callable(self, "_on_flash_requested"))
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if bridge != null:
		bridge.connect("external_start_requested", Callable(self, "_on_external_start"))
		bridge.connect("external_pause_changed", Callable(self, "_on_external_pause"))

func _build_quiz_overlay() -> void:
	ui_interact_hint = Label.new()
	ui_interact_hint.position = Vector2(360, 650)
	ui_interact_hint.size = Vector2(560, 40)
	ui_interact_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	ui_interact_hint.add_theme_font_size_override("font_size", 22)
	ui_interact_hint.add_theme_color_override("font_color", Color(0.99, 0.90, 0.45))
	ui_interact_hint.text = "Walk to the glowing Rune Altar or press SPACE / E to decode!"
	overlay_layer.add_child(ui_interact_hint)

	ui_panel = PanelContainer.new()
	ui_panel.position = Vector2(210, 316)
	ui_panel.size = Vector2(860, 344)
	ui_panel.visible = false
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.06, 0.09, 0.17, 0.95)
	sb.border_color = Color(0.98, 0.80, 0.15, 0.95)
	sb.set_border_width_all(3)
	sb.set_corner_radius_all(18)
	sb.content_margin_left = 22
	sb.content_margin_right = 22
	sb.content_margin_top = 16
	sb.content_margin_bottom = 16
	ui_panel.add_theme_stylebox_override("panel", sb)
	overlay_layer.add_child(ui_panel)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 8)
	ui_panel.add_child(vbox)

	var header := HBoxContainer.new()
	vbox.add_child(header)

	ui_act_lbl = Label.new()
	ui_act_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ui_act_lbl.add_theme_font_size_override("font_size", 18)
	ui_act_lbl.add_theme_color_override("font_color", Color(0.49, 0.83, 0.99))
	header.add_child(ui_act_lbl)

	ui_clue_btn = Button.new()
	ui_clue_btn.text = "🔊 Listen Clue"
	ui_clue_btn.custom_minimum_size = Vector2(140, 36)
	ui_clue_btn.pressed.connect(Callable(self, "_on_clue_pressed"))
	header.add_child(ui_clue_btn)

	ui_prompt_lbl = Label.new()
	ui_prompt_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	ui_prompt_lbl.add_theme_font_size_override("font_size", 24)
	ui_prompt_lbl.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0))
	vbox.add_child(ui_prompt_lbl)

	ui_hint_lbl = Label.new()
	ui_hint_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	ui_hint_lbl.add_theme_font_size_override("font_size", 16)
	ui_hint_lbl.add_theme_color_override("font_color", Color(0.99, 0.88, 0.48))
	vbox.add_child(ui_hint_lbl)

	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 12)
	grid.add_theme_constant_override("v_separation", 10)
	vbox.add_child(grid)

	ui_choice_btns.clear()
	for i: int in range(4):
		var btn := Button.new()
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		btn.custom_minimum_size = Vector2(380, 56)
		btn.add_theme_font_size_override("font_size", 20)
		var b_style := StyleBoxFlat.new()
		b_style.bg_color = Color(0.12, 0.18, 0.31, 1.0)
		b_style.border_color = Color(0.58, 0.64, 0.72, 0.7)
		b_style.set_border_width_all(2)
		b_style.set_corner_radius_all(12)
		btn.add_theme_stylebox_override("normal", b_style)
		var h_style := b_style.duplicate() as StyleBoxFlat
		h_style.bg_color = Color(0.18, 0.28, 0.48, 1.0)
		h_style.border_color = Color(0.98, 0.80, 0.15, 1.0)
		btn.add_theme_stylebox_override("hover", h_style)
		var idx: int = i
		btn.pressed.connect(func() -> void: _on_choice_pressed(idx))
		grid.add_child(btn)
		ui_choice_btns.append(btn)

	ui_feedback_lbl = Label.new()
	ui_feedback_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	ui_feedback_lbl.add_theme_font_size_override("font_size", 16)
	ui_feedback_lbl.text = ""
	vbox.add_child(ui_feedback_lbl)

func _on_external_start(seed_val: int, mode_name: String, _payload: Dictionary) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.call("start_new_round", seed_val, mode_name)
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null:
		juice.call("reset")
	player_pos = Vector2(640.0, 520.0)
	position = Vector2.ZERO
	rotation = 0.0
	player_facing = Vector2.UP
	player_invuln = 0.0
	door_open = false
	door_anim = 0.0
	quiz_open = false
	await_room_exit = false
	feedback_lock_t = 0.0
	slash_bolts.clear()
	particles.clear()
	ui_panel.visible = false
	ui_feedback_lbl.text = ""
	ui_interact_hint.visible = true
	_is_paused = false
	get_tree().paused = false
	_apply_act_music()
	_sync_hud(true)

func _on_external_pause(paused: bool) -> void:
	_is_paused = paused
	get_tree().paused = paused

func _on_flash_requested(color: Color, duration: float, degraded: bool) -> void:
	flash_color = color
	flash_duration = maxf(0.05, duration)
	flash_timer = flash_duration
	flash_degraded = degraded

func _apply_act_music() -> void:
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	var gs: Node = get_node_or_null("/root/GameState")
	if audio == null or gs == null:
		return
	var act: int = int(gs.get("current_act"))
	if act == 1:
		audio.call("start_bgm", "crypt")
	elif act == 2:
		audio.call("start_bgm", "library")
	else:
		audio.call("start_bgm", "boss")

func _process(delta: float) -> void:
	if _is_paused:
		return
	var dt: float = clampf(delta, 0.0, 0.05)
	torch_time += dt
	altar_pulse += dt * 3.2
	boss_bob += dt * 2.6

	if player_invuln > 0.0:
		player_invuln = maxf(0.0, player_invuln - dt)
	if boss_flash_t > 0.0:
		boss_flash_t = maxf(0.0, boss_flash_t - dt)
	if flash_timer > 0.0:
		flash_timer = maxf(0.0, flash_timer - dt)
	if door_open:
		door_anim = minf(1.0, door_anim + dt * 2.4)
	if feedback_lock_t > 0.0:
		feedback_lock_t = maxf(0.0, feedback_lock_t - dt)
		if feedback_lock_t <= 0.0 and quiz_open and await_room_exit:
			_close_quiz_after_correct()

	# Smooth spring return for squash/stretch
	player_scale = player_scale.lerp(Vector2.ONE, minf(1.0, dt * 12.0))
	boss_scale = boss_scale.lerp(Vector2.ONE, minf(1.0, dt * 10.0))

	# Trauma^2 camera shake applied to Main Node2D (CanvasLayer HUD stays steady!)
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null:
		var offset: Vector2 = juice.call("sample_camera_offset", dt) as Vector2
		var roll: float = float(juice.call("sample_camera_roll"))
		position = offset
		rotation = roll

	_handle_movement(dt)
	_update_bolts(dt)
	_update_particles(dt)

	_hud_sync_timer += dt
	if _hud_sync_timer >= 0.4:
		_hud_sync_timer = 0.0
		_sync_hud(false)

	queue_redraw()

func _unhandled_input(event: InputEvent) -> void:
	if _is_paused:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var key_ev := event as InputEventKey
		if quiz_open and feedback_lock_t <= 0.0:
			if key_ev.physical_keycode == KEY_1:
				_on_choice_pressed(0)
			elif key_ev.physical_keycode == KEY_2:
				_on_choice_pressed(1)
			elif key_ev.physical_keycode == KEY_3:
				_on_choice_pressed(2)
			elif key_ev.physical_keycode == KEY_4:
				_on_choice_pressed(3)
		elif not quiz_open and not await_room_exit and key_ev.is_action_pressed("interact"):
			_open_quiz()

func _handle_movement(dt: float) -> void:
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or bool(gs.get("game_over")):
		return

	if not quiz_open:
		var dir := Vector2.ZERO
		if Input.is_action_pressed("move_left") or (bridge != null and bool(bridge.get("t_left"))):
			dir.x -= 1.0
		if Input.is_action_pressed("move_right") or (bridge != null and bool(bridge.get("t_right"))):
			dir.x += 1.0
		if Input.is_action_pressed("move_up") or (bridge != null and bool(bridge.get("t_up"))):
			dir.y -= 1.0
		if Input.is_action_pressed("move_down") or (bridge != null and bool(bridge.get("t_down"))):
			dir.y += 1.0

		if dir.length_squared() > 0.0:
			dir = dir.normalized()
			player_facing = dir
			player_pos += dir * PLAYER_SPEED * dt
			walk_phase += dt * 11.0
			_step_timer += dt
			if _step_timer >= 0.24:
				_step_timer = 0.0
				var audio: Node = get_node_or_null("/root/KampaiAudio")
				if audio != null:
					audio.call("play_sfx", "step", 0.08)

		# Clamp to walkable stone room
		player_pos.x = clampf(player_pos.x, ROOM_RECT.position.x + PLAYER_RADIUS + 18.0, ROOM_RECT.end.x - PLAYER_RADIUS - 18.0)
		player_pos.y = clampf(player_pos.y, ROOM_RECT.position.y + PLAYER_RADIUS + 16.0, ROOM_RECT.end.y - PLAYER_RADIUS - 18.0)

		var interact_just: bool = bridge != null and bool(bridge.call("consume_action_just"))
		if not await_room_exit:
			if player_pos.distance_to(ALTAR_POS) < 76.0 or interact_just:
				_open_quiz()
			ui_interact_hint.text = "Walk to the glowing Rune Altar (or press SPACE / E) to decode the room seal!"
		else:
			ui_interact_hint.text = "✨ Seal broken! Walk north through the glowing Rune Door!"
			if player_pos.distance_to(DOOR_POS) < 88.0:
				_enter_next_room()
	ui_interact_hint.visible = not quiz_open and not bool(gs.get("game_over"))

func _open_quiz() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or bool(gs.get("game_over")):
		return
	var q: Dictionary = gs.call("get_current_question") as Dictionary
	if q.is_empty():
		return
	quiz_open = true
	ui_panel.visible = true
	ui_interact_hint.visible = false
	ui_feedback_lbl.text = ""
	var is_rev: bool = bool(gs.call("is_current_review"))
	var act: int = int(gs.get("current_act"))
	ui_act_lbl.text = ("%s · %s" % [
		"🔁 REVIEW RUNE" if is_rev else ("⚔️ BOSS RUNE" if act == 3 else "📜 RUNE SEAL"),
		str(gs.call("get_stage_name"))
	])
	ui_prompt_lbl.text = str(q.get("prompt", ""))
	if is_rev:
		ui_hint_lbl.text = "💡 Hint: " + str(q.get("strategyHint", ""))
	else:
		ui_hint_lbl.text = "💡 Strategy: " + str(q.get("strategyHint", ""))

	# Safe audio clue button ONLY when item allows audio cue without spoiling answer!
	ui_clue_btn.visible = bool(q.get("audioCue", false))

	var choices: Array = q.get("choices", [])
	for i: int in range(4):
		var btn: Button = ui_choice_btns[i]
		btn.disabled = false
		btn.text = "%d. %s" % [i + 1, str(choices[i]) if i < choices.size() else ""]

func _on_clue_pressed() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if gs == null:
		return
	var q: Dictionary = gs.call("get_current_question") as Dictionary
	# Only speak when audioCue == true (never spoils missing blank answer!)
	if not bool(q.get("audioCue", false)):
		return
	var clue_word: String = str(q.get("word", ""))
	if audio != null:
		audio.call("play_sfx", "clue", 0.04)
		audio.call("set_music_duck", true, -8.5, 0.2)
		get_tree().create_timer(1.6, true).timeout.connect(func() -> void:
			var a: Node = get_node_or_null("/root/KampaiAudio")
			if a != null:
				a.call("set_music_duck", false, -8.5, 0.3)
		)
	if bridge != null and not clue_word.is_empty():
		bridge.call("push_toast", "🔊 Listen carefully: " + clue_word, "info", clue_word, "")

func _on_choice_pressed(idx: int) -> void:
	if not quiz_open or feedback_lock_t > 0.0:
		return
	var gs: Node = get_node_or_null("/root/GameState")
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if gs == null:
		return

	var res: Dictionary = gs.call("submit_answer", idx) as Dictionary
	if not bool(res.get("ok", false)):
		return

	var is_correct: bool = bool(res.get("correct", false))
	var word_en: String = str(res.get("word", ""))
	var meaning_th: String = str(res.get("thaiMeaning", ""))
	var expl: String = str(res.get("explanation", ""))
	var hint: String = str(res.get("strategyHint", ""))

	# Duck music briefly for post-answer bilingual TTS readout
	if audio != null:
		audio.call("set_music_duck", true, -8.5, 0.2)
		get_tree().create_timer(2.4, true).timeout.connect(func() -> void:
			var a: Node = get_node_or_null("/root/KampaiAudio")
			if a != null:
				a.call("set_music_duck", false, -8.5, 0.3)
		)

	if is_correct:
		for b: Button in ui_choice_btns:
			b.disabled = true
		player_scale = Vector2(1.24, 0.80)
		_spawn_burst(player_pos, Color(0.98, 0.84, 0.22), 18)
		if bool(res.get("bossDamaged", false)):
			slash_bolts.append({"pos": player_pos, "target": boss_pos, "speed": 760.0})
			boss_scale = Vector2(1.32, 0.72)
			boss_flash_t = 0.22
			_spawn_burst(boss_pos, Color(0.42, 0.90, 1.0), 22)
			if audio != null:
				audio.call("play_sfx", "boss_hit", 0.05)
			if juice != null:
				juice.call("feedback", boss_pos, "large", null, Color(0.98, 0.86, 0.25))
		else:
			if audio != null:
				audio.call("play_sfx", "correct", 0.04)
			if audio != null:
				audio.call("play_sfx", "door_open", 0.04)
			if juice != null:
				juice.call("feedback", ALTAR_POS, "medium", null, Color(0.32, 0.94, 0.56))

		door_open = true
		await_room_exit = true
		feedback_lock_t = 1.05
		ui_feedback_lbl.add_theme_color_override("font_color", Color(0.52, 0.96, 0.68))
		ui_feedback_lbl.text = "✅ +%d pts! %s — %s" % [int(res.get("points", 100)), word_en, expl]
		if bridge != null:
			bridge.call("push_toast", "✅ %s (%s) — +%d" % [word_en, meaning_th, int(res.get("points", 100))], "good", word_en, meaning_th)
			bridge.call("push_score_report", {
				"score": int(gs.get("score")),
				"correct": int(gs.get("correct_count")),
				"wrong": int(gs.get("wrong_count")),
			})
	else:
		player_invuln = 1.1
		player_scale = Vector2(0.82, 1.20)
		_spawn_burst(player_pos, Color(0.96, 0.34, 0.34), 16)
		if audio != null:
			audio.call("play_sfx", "hit", 0.05)
		if juice != null:
			juice.call("feedback", player_pos, "medium", null, Color(0.96, 0.26, 0.26))
		var review_note: String = " (Queued for retry!)" if not bool(gs.call("is_competitive")) else ""
		# Close quiz immediately so players cannot click a revealed answer to farm points/boss damage
		quiz_open = false
		ui_panel.visible = false
		ui_feedback_lbl.text = ""
		ui_interact_hint.visible = not bool(res.get("gameOver", false))
		if bridge != null:
			bridge.call("push_toast", "❌ %s — %s · Hint: %s%s" % [word_en, expl, hint, review_note], "bad", word_en, meaning_th)
		if not bool(res.get("gameOver", false)):
			gs.call("draw_next_question")

	_sync_hud(true)

	if bool(res.get("gameOver", false)):
		_trigger_round_end(bool(res.get("wonAll", false)))

func _close_quiz_after_correct() -> void:
	quiz_open = false
	ui_panel.visible = false
	ui_interact_hint.visible = true
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null and int(gs.get("current_act")) == 3 and not bool(gs.get("game_over")):
		# Stay in Boss Citadel and prepare next rune strike immediately
		await_room_exit = false
		door_open = false
		gs.call("draw_next_question")
		_open_quiz()

func _enter_next_room() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or bool(gs.get("game_over")):
		return
	await_room_exit = false
	door_open = false
	door_anim = 0.0
	player_pos = Vector2(640.0, 560.0)
	var prev_act: int = int(gs.get("current_act"))
	gs.call("draw_next_question")
	var next_act: int = int(gs.get("current_act"))
	if next_act != prev_act:
		_apply_act_music()
	_spawn_burst(player_pos, Color(0.55, 0.85, 1.0), 14)
	_sync_hud(true)

func _trigger_round_end(won_all: bool) -> void:
	quiz_open = false
	ui_panel.visible = false
	ui_interact_hint.visible = false
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	if audio != null:
		audio.call("stop_bgm")
		audio.call("play_sfx", "victory" if won_all else "game_over", 0.02)
	var gs: Node = get_node_or_null("/root/GameState")
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if bridge != null and gs != null:
		bridge.call("push_round_end", {
			"score": int(gs.get("score")),
			"correct": int(gs.get("correct_count")),
			"wrong": int(gs.get("wrong_count")),
			"lives": int(gs.get("hp")),
			"wonAll": won_all,
		})

func _sync_hud(force_report: bool) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if gs == null or bridge == null:
		return
	bridge.call("push_hud", {
		"score": int(gs.get("score")),
		"correct": int(gs.get("correct_count")),
		"wrong": int(gs.get("wrong_count")),
		"lives": int(gs.get("hp")),
		"maxLives": int(gs.get("max_hp")),
		"streak": int(gs.get("streak")),
		"stageName": str(gs.call("get_stage_name")),
	})
	if force_report:
		bridge.call("push_score_report", {
			"score": int(gs.get("score")),
			"correct": int(gs.get("correct_count")),
			"wrong": int(gs.get("wrong_count")),
		})

func _spawn_burst(pos: Vector2, col: Color, count: int) -> void:
	for _i: int in range(count):
		if particles.size() >= 140:
			break
		var ang: float = randf() * TAU
		var spd: float = randf_range(70.0, 240.0)
		particles.append({
			"pos": pos,
			"vel": Vector2(cos(ang), sin(ang)) * spd,
			"life": randf_range(0.32, 0.72),
			"max_life": 0.72,
			"size": randf_range(3.0, 8.0),
			"color": col,
		})

func _update_bolts(dt: float) -> void:
	var kept: Array[Dictionary] = []
	for b: Dictionary in slash_bolts:
		var p: Vector2 = b["pos"] as Vector2
		var t: Vector2 = b["target"] as Vector2
		var next_p: Vector2 = p.move_toward(t, float(b["speed"]) * dt)
		b["pos"] = next_p
		if next_p.distance_to(t) > 12.0:
			kept.append(b)
	slash_bolts = kept

func _update_particles(dt: float) -> void:
	var kept: Array[Dictionary] = []
	for pt: Dictionary in particles:
		var life: float = float(pt["life"]) - dt
		if life <= 0.0:
			continue
		pt["life"] = life
		pt["pos"] = (pt["pos"] as Vector2) + (pt["vel"] as Vector2) * dt
		pt["vel"] = (pt["vel"] as Vector2) * 0.92
		kept.append(pt)
	particles = kept

func _draw() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	var reduce_flash: bool = juice != null and bool(juice.get("reduce_flash"))
	var act: int = int(gs.get("current_act")) if gs != null else 1
	var boss_hp_now: int = int(gs.get("boss_hp")) if gs != null else 5

	# Outer crypt background
	var bg_col := Color(0.06, 0.07, 0.13)
	if act == 2:
		bg_col = Color(0.09, 0.07, 0.15)
	elif act == 3:
		bg_col = Color(0.14, 0.05, 0.09)
	draw_rect(Rect2(Vector2.ZERO, Vector2(VIEW_W, VIEW_H)), bg_col, true)

	# Stone walls frame
	draw_rect(ROOM_RECT.grow(24.0), Color(0.22, 0.25, 0.34), true)
	draw_rect(ROOM_RECT.grow(10.0), Color(0.14, 0.16, 0.24), true)

	# Floor tiles checkered
	var floor_a := Color(0.17, 0.21, 0.30) if act == 1 else (Color(0.22, 0.19, 0.28) if act == 2 else Color(0.26, 0.14, 0.18))
	var floor_b := Color(0.14, 0.18, 0.26) if act == 1 else (Color(0.18, 0.15, 0.23) if act == 2 else Color(0.21, 0.11, 0.15))
	var tile: float = 50.0
	var cols: int = int(ROOM_RECT.size.x / tile)
	var rows: int = int(ROOM_RECT.size.y / tile)
	for r: int in range(rows):
		for c: int in range(cols):
			var tx: float = ROOM_RECT.position.x + float(c) * tile
			var ty: float = ROOM_RECT.position.y + float(r) * tile
			draw_rect(Rect2(tx, ty, tile - 1.0, tile - 1.0), floor_a if (r + c) % 2 == 0 else floor_b, true)

	# Royal carpet runner to Rune Door
	draw_rect(Rect2(594, 118, 92, 480), Color(0.45, 0.14, 0.20, 0.72), true)
	draw_rect(Rect2(604, 118, 72, 480), Color(0.85, 0.65, 0.20, 0.25), false, 3.0)

	# Pillars & warm torches
	for px: float in [240.0, 1040.0]:
		for py: float in [210.0, 480.0]:
			draw_circle(Vector2(px, py), 24.0, Color(0.30, 0.34, 0.44))
			draw_circle(Vector2(px, py), 16.0, Color(0.18, 0.21, 0.30))
			var flicker: float = 0.0 if reduce_flash else sin(torch_time * 9.0 + px * 0.01 + py) * 3.0
			draw_circle(Vector2(px, py - 2.0), 26.0 + flicker, Color(1.0, 0.65, 0.18, 0.16))
			draw_circle(Vector2(px, py - 2.0), 8.0 + flicker * 0.4, Color(1.0, 0.78, 0.26, 0.92))

	# North Rune Door
	var door_rect := Rect2(DOOR_POS.x - 58.0, DOOR_POS.y - 34.0, 116.0, 68.0)
	draw_rect(door_rect.grow(8.0), Color(0.38, 0.42, 0.54), true)
	if door_open:
		draw_rect(door_rect, Color(0.20, 0.90, 0.62, 0.85), true)
		draw_rect(door_rect, Color(0.95, 1.0, 0.70, 0.95), false, 4.0)
	else:
		draw_rect(door_rect, Color(0.12, 0.10, 0.20), true)
		draw_rect(door_rect, Color(0.56, 0.38, 0.96, 0.9), false, 4.0)

	# Glowing Rune Altar
	var pulse_r: float = 52.0 + (0.0 if reduce_flash else sin(altar_pulse) * 6.0)
	var altar_col := Color(0.28, 0.85, 0.98) if not await_room_exit else Color(0.30, 0.95, 0.56)
	draw_circle(ALTAR_POS, pulse_r, Color(altar_col.r, altar_col.g, altar_col.b, 0.18))
	draw_arc(ALTAR_POS, 44.0, 0.0, TAU, 32, altar_col, 4.0)
	draw_circle(ALTAR_POS, 26.0, Color(0.10, 0.14, 0.26))
	draw_circle(ALTAR_POS, 12.0, altar_col)

	# Act 3 Grammar Boss Golem
	if act == 3 and boss_hp_now > 0:
		var bp := Vector2(boss_pos.x, boss_pos.y + sin(boss_bob) * 8.0)
		var bc := Color(0.95, 0.32, 0.42) if boss_flash_t > 0.0 else Color(0.45, 0.22, 0.72)
		draw_circle(bp, 58.0 * boss_scale.x, Color(0.58, 0.25, 0.95, 0.22))
		draw_rect(Rect2(bp.x - 42.0 * boss_scale.x, bp.y - 42.0 * boss_scale.y, 84.0 * boss_scale.x, 84.0 * boss_scale.y), bc, true)
		draw_rect(Rect2(bp.x - 42.0 * boss_scale.x, bp.y - 42.0 * boss_scale.y, 84.0 * boss_scale.x, 84.0 * boss_scale.y), Color(0.98, 0.80, 0.20), false, 4.0)
		# Eyes
		draw_circle(bp + Vector2(-16, -8), 7.0, Color(1.0, 0.92, 0.32))
		draw_circle(bp + Vector2(16, -8), 7.0, Color(1.0, 0.92, 0.32))
		# Boss HP bar
		var bar_w: float = 160.0
		var ratio: float = float(boss_hp_now) / float(GameState.BOSS_MAX_HP)
		draw_rect(Rect2(bp.x - bar_w * 0.5, bp.y - 68.0, bar_w, 12.0), Color(0.08, 0.08, 0.14), true)
		draw_rect(Rect2(bp.x - bar_w * 0.5 + 2.0, bp.y - 66.0, (bar_w - 4.0) * ratio, 8.0), Color(0.96, 0.28, 0.38), true)

	# Player Knight — steady 0.72 alpha invulnerability under reduce_flash!
	var p_alpha: float = 1.0
	if player_invuln > 0.0:
		if reduce_flash:
			p_alpha = 0.72
		else:
			p_alpha = 0.45 if int(player_invuln * 18.0) % 2 == 0 else 1.0
	var bob: float = sin(walk_phase) * 3.0 if walk_phase > 0.0 else 0.0
	var p_draw := player_pos + Vector2(0.0, bob)
	draw_circle(player_pos + Vector2(0.0, 18.0), 18.0, Color(0.0, 0.0, 0.0, 0.35))
	# Cape
	draw_circle(p_draw + Vector2(0.0, 6.0), 21.0 * player_scale.x, Color(0.84, 0.18, 0.25, p_alpha))
	# Armor torso
	draw_circle(p_draw, 19.0 * player_scale.x, Color(0.24, 0.56, 0.96, p_alpha))
	# Helmet & gold crest
	draw_circle(p_draw + Vector2(0.0, -4.0), 13.0, Color(0.88, 0.92, 0.98, p_alpha))
	draw_rect(Rect2(p_draw.x - 4.0, p_draw.y - 20.0, 8.0, 10.0), Color(0.98, 0.82, 0.20, p_alpha), true)
	# Rune sword glow
	var sw_dir: Vector2 = player_facing.normalized()
	draw_line(p_draw + sw_dir * 12.0, p_draw + sw_dir * 34.0, Color(0.55, 0.96, 1.0, p_alpha), 5.0)

	# Sword-slash bolts
	for b: Dictionary in slash_bolts:
		draw_circle(b["pos"] as Vector2, 12.0, Color(0.98, 0.90, 0.30, 0.92))
		draw_circle(b["pos"] as Vector2, 6.0, Color(1.0, 1.0, 1.0, 0.98))

	# Particles
	for pt: Dictionary in particles:
		var ratio_p: float = clampf(float(pt["life"]) / float(pt["max_life"]), 0.0, 1.0)
		var c: Color = pt["color"] as Color
		draw_circle(pt["pos"] as Vector2, float(pt["size"]) * ratio_p, Color(c.r, c.g, c.b, ratio_p))

	# Flash overlay — strictly border-only 0.40-alpha under reduce_flash / WCAG cap!
	if flash_timer > 0.0:
		var f_ratio: float = clampf(flash_timer / maxf(0.01, flash_duration), 0.0, 1.0)
		if flash_degraded or reduce_flash:
			var border_col := Color(flash_color.r, flash_color.g, flash_color.b, 0.40 * f_ratio)
			draw_rect(Rect2(6.0, 6.0, VIEW_W - 12.0, VIEW_H - 12.0), border_col, false, 14.0)
		else:
			var wash_col := Color(flash_color.r, flash_color.g, flash_color.b, 0.24 * f_ratio)
			draw_rect(Rect2(Vector2.ZERO, Vector2(VIEW_W, VIEW_H)), wash_col, true)
