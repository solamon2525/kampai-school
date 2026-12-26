extends Node2D
## Eco Tower Defense — Procedural 2D Lane-Based Tower Defense (Godot 4.4.1).
## 3 Acts: Forest Trail -> River Basin -> Solar City (+ Megasmog Boss Wave).
## 4 Eco Towers powered by answering OBEC Science questions:
##   producer (chlorophyll thorn + slow + bonus energy)
##   solar    (high-damage solar beam vs Smog & Boss)
##   wind     (multi-target wind arc + pushback vs Invasive Beetles)
##   decomposer (spore burst + bonus Eco Energy on defeat)
## Includes KampaiJuice trauma^2 shake, hit-stop, squash/pop, pooled particles,
## border-only 0.40-alpha degraded flash & steady 0.72-alpha damaged indicator
## under reduce_flash, plus safe post-answer Thai TTS readout.

const VIEW_W: float = 1280.0
const VIEW_H: float = 720.0
const PAD_RADIUS: float = 34.0

const PATH_POINTS_BY_ACT: Dictionary = {
	1: [
		Vector2(40, 260), Vector2(300, 260), Vector2(300, 480),
		Vector2(640, 480), Vector2(640, 210), Vector2(980, 210),
		Vector2(980, 440), Vector2(1240, 440)
	],
	2: [
		Vector2(40, 460), Vector2(260, 460), Vector2(400, 220),
		Vector2(700, 220), Vector2(820, 480), Vector2(1040, 480),
		Vector2(1140, 260), Vector2(1240, 260)
	],
	3: [
		Vector2(40, 340), Vector2(250, 340), Vector2(380, 180),
		Vector2(640, 180), Vector2(640, 500), Vector2(920, 500),
		Vector2(1020, 280), Vector2(1240, 280)
	],
}

const PAD_POSITIONS_BY_ACT: Dictionary = {
	1: [
		Vector2(190, 180), Vector2(205, 360), Vector2(465, 390), Vector2(540, 290),
		Vector2(760, 300), Vector2(860, 135), Vector2(880, 360), Vector2(1100, 345)
	],
	2: [
		Vector2(180, 365), Vector2(355, 360), Vector2(520, 140), Vector2(575, 325),
		Vector2(760, 345), Vector2(920, 395), Vector2(1050, 360), Vector2(1130, 165)
	],
	3: [
		Vector2(175, 250), Vector2(345, 295), Vector2(510, 105), Vector2(535, 330),
		Vector2(755, 330), Vector2(780, 575), Vector2(960, 405), Vector2(1105, 195)
	],
}

const TOWER_COLORS: Dictionary = {
	"producer": Color(0.22, 0.80, 0.36),
	"solar": Color(0.98, 0.78, 0.16),
	"wind": Color(0.32, 0.82, 0.98),
	"decomposer": Color(0.76, 0.44, 0.94),
}

const TOWER_NAMES: Dictionary = {
	"producer": "🌿 ต้นไม้ผู้ผลิต",
	"solar": "☀️ เสาโซลาร์",
	"wind": "🌀 กังหันลม",
	"decomposer": "🍄 ผู้ย่อยสลาย",
}

@onready var overlay_layer: CanvasLayer = $OverlayLayer

var pads: Array[Dictionary] = [] # {pos, tower_type, level, cooldown, pop_scale}
var enemies: Array[Dictionary] = [] # {id, type, hp, max_hp, speed, wp_idx, pos, slow_t, radius, is_boss}
var projectiles: Array[Dictionary] = [] # {pos, target_id, target_pos, speed, dmg, type, color}
var particles: Array[Dictionary] = []
var _next_enemy_id: int = 0

var selected_pad_idx: int = 0
var cursor_pos := Vector2(190, 180)
var quiz_open: bool = false
var quiz_target_pad: int = 0
var chosen_tower_override: String = ""

var wave_enemies_left: int = 0
var spawn_timer: float = 1.6
var wave_cooldown: float = 0.0
var base_hit_alpha_t: float = 0.0
var ambient_t: float = 0.0

var flash_color := Color.WHITE
var flash_timer: float = 0.0
var flash_duration: float = 0.14
var flash_degraded: bool = false

var _is_paused: bool = false
var _hud_sync_timer: float = 0.0
var _touch_nav_cd: float = 0.0

# Procedural UI nodes
var ui_action_bar: HBoxContainer
var ui_energy_lbl: Label
var ui_wave_lbl: Label
var ui_quiz_btn: Button
var ui_panel: PanelContainer
var ui_q_cat_lbl: Label
var ui_q_prompt_lbl: Label
var ui_q_hint_lbl: Label
var ui_q_fb_lbl: Label
var ui_choice_btns: Array[Button] = []

func _ready() -> void:
	_setup_act_pads(1)
	_build_ui()
	_connect_signals()
	_begin_wave(1)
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

func _setup_act_pads(act_num: int) -> void:
	pads.clear()
	var positions: Array = PAD_POSITIONS_BY_ACT.get(act_num, PAD_POSITIONS_BY_ACT[1])
	for p: Variant in positions:
		pads.append({
			"pos": p as Vector2,
			"tower_type": "",
			"level": 0,
			"cooldown": 0.0,
			"pop_scale": Vector2.ONE,
		})
	selected_pad_idx = 0
	if not pads.is_empty():
		cursor_pos = pads[0]["pos"] as Vector2
	# Start with 1 free Producer sprout on pad 0 so defense feels responsive immediately
	if pads.size() > 0:
		pads[0]["tower_type"] = "producer"
		pads[0]["level"] = 1

func _build_ui() -> void:
	ui_action_bar = HBoxContainer.new()
	ui_action_bar.position = Vector2(20, 650)
	ui_action_bar.size = Vector2(1240, 56)
	ui_action_bar.add_theme_constant_override("separation", 14)
	overlay_layer.add_child(ui_action_bar)

	ui_energy_lbl = Label.new()
	ui_energy_lbl.add_theme_font_size_override("font_size", 22)
	ui_energy_lbl.add_theme_color_override("font_color", Color(0.55, 0.96, 0.62))
	ui_energy_lbl.text = "⚡ Eco Energy: 90"
	ui_action_bar.add_child(ui_energy_lbl)

	ui_wave_lbl = Label.new()
	ui_wave_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ui_wave_lbl.add_theme_font_size_override("font_size", 20)
	ui_wave_lbl.add_theme_color_override("font_color", Color(0.99, 0.90, 0.45))
	ui_wave_lbl.text = "Wave 1/6 · Click a build pad or press SPACE to answer & build!"
	ui_action_bar.add_child(ui_wave_lbl)

	ui_quiz_btn = Button.new()
	ui_quiz_btn.text = "🌱 Answer Quiz -> Power Tower (SPACE)"
	ui_quiz_btn.custom_minimum_size = Vector2(360, 48)
	ui_quiz_btn.add_theme_font_size_override("font_size", 18)
	ui_quiz_btn.pressed.connect(func() -> void: _open_quiz_for_pad(selected_pad_idx))
	ui_action_bar.add_child(ui_quiz_btn)

	ui_panel = PanelContainer.new()
	ui_panel.position = Vector2(200, 150)
	ui_panel.size = Vector2(880, 420)
	ui_panel.visible = false
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.05, 0.11, 0.14, 0.96)
	sb.border_color = Color(0.29, 0.87, 0.50, 0.95)
	sb.set_border_width_all(3)
	sb.set_corner_radius_all(18)
	sb.content_margin_left = 22
	sb.content_margin_right = 22
	sb.content_margin_top = 18
	sb.content_margin_bottom = 18
	ui_panel.add_theme_stylebox_override("panel", sb)
	overlay_layer.add_child(ui_panel)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	ui_panel.add_child(vbox)

	ui_q_cat_lbl = Label.new()
	ui_q_cat_lbl.add_theme_font_size_override("font_size", 18)
	ui_q_cat_lbl.add_theme_color_override("font_color", Color(0.49, 0.93, 0.72))
	vbox.add_child(ui_q_cat_lbl)

	ui_q_prompt_lbl = Label.new()
	ui_q_prompt_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	ui_q_prompt_lbl.add_theme_font_size_override("font_size", 24)
	ui_q_prompt_lbl.add_theme_color_override("font_color", Color.WHITE)
	vbox.add_child(ui_q_prompt_lbl)

	ui_q_hint_lbl = Label.new()
	ui_q_hint_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	ui_q_hint_lbl.add_theme_font_size_override("font_size", 16)
	ui_q_hint_lbl.add_theme_color_override("font_color", Color(0.99, 0.88, 0.45))
	vbox.add_child(ui_q_hint_lbl)

	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 12)
	grid.add_theme_constant_override("v_separation", 10)
	vbox.add_child(grid)

	ui_choice_btns.clear()
	for i: int in range(4):
		var btn := Button.new()
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		btn.custom_minimum_size = Vector2(390, 58)
		btn.add_theme_font_size_override("font_size", 19)
		var b_style := StyleBoxFlat.new()
		b_style.bg_color = Color(0.09, 0.20, 0.24, 1.0)
		b_style.border_color = Color(0.45, 0.82, 0.65, 0.72)
		b_style.set_border_width_all(2)
		b_style.set_corner_radius_all(12)
		btn.add_theme_stylebox_override("normal", b_style)
		var h_style := b_style.duplicate() as StyleBoxFlat
		h_style.bg_color = Color(0.14, 0.34, 0.36, 1.0)
		h_style.border_color = Color(0.98, 0.80, 0.15, 1.0)
		btn.add_theme_stylebox_override("hover", h_style)
		var idx: int = i
		btn.pressed.connect(func() -> void: _on_choice_pressed(idx))
		grid.add_child(btn)
		ui_choice_btns.append(btn)

	ui_q_fb_lbl = Label.new()
	ui_q_fb_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	ui_q_fb_lbl.add_theme_font_size_override("font_size", 16)
	vbox.add_child(ui_q_fb_lbl)

func _on_external_start(seed_val: int, mode_name: String, _payload: Dictionary) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null:
		gs.call("start_new_round", seed_val, mode_name)
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null:
		juice.call("reset")
	position = Vector2.ZERO
	rotation = 0.0
	enemies.clear()
	projectiles.clear()
	particles.clear()
	_next_enemy_id = 0
	quiz_open = false
	quiz_target_pad = -1
	ui_panel.visible = false
	base_hit_alpha_t = 0.0
	_is_paused = false
	get_tree().paused = false
	_setup_act_pads(1)
	_begin_wave(1)
	_sync_hud(true)

func _on_external_pause(paused: bool) -> void:
	_is_paused = paused
	get_tree().paused = paused

func _on_flash_requested(color: Color, duration: float, degraded: bool) -> void:
	flash_color = color
	flash_duration = maxf(0.05, duration)
	flash_timer = flash_duration
	flash_degraded = degraded

func _begin_wave(wave_num: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	var act: int = int(gs.call("get_act_for_wave", wave_num)) if gs != null else 1
	wave_enemies_left = 4 + wave_num * 2
	spawn_timer = 1.2
	wave_cooldown = 0.0
	if audio != null:
		audio.call("play_sfx", "wave_start", 0.03)
		if act == 1:
			audio.call("start_bgm", "forest")
		elif act == 2:
			audio.call("start_bgm", "river")
		else:
			audio.call("start_bgm", "solar")

func _unhandled_input(event: InputEvent) -> void:
	if _is_paused:
		return
	if event is InputEventMouseButton and event.pressed and (event as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT:
		if not quiz_open:
			var click_pos: Vector2 = (event as InputEventMouseButton).position
			for i: int in range(pads.size()):
				var pad_pos: Vector2 = pads[i]["pos"] as Vector2
				if click_pos.distance_to(pad_pos) <= PAD_RADIUS + 18.0:
					selected_pad_idx = i
					cursor_pos = pad_pos
					_open_quiz_for_pad(i)
					return
	elif event is InputEventKey and event.pressed and not event.echo:
		var kev := event as InputEventKey
		if quiz_open:
			if kev.physical_keycode == KEY_1:
				_on_choice_pressed(0)
			elif kev.physical_keycode == KEY_2:
				_on_choice_pressed(1)
			elif kev.physical_keycode == KEY_3:
				_on_choice_pressed(2)
			elif kev.physical_keycode == KEY_4:
				_on_choice_pressed(3)
			elif kev.physical_keycode == KEY_ESCAPE:
				quiz_open = false
				ui_panel.visible = false
		else:
			if kev.is_action_pressed("move_right") or kev.is_action_pressed("move_down"):
				selected_pad_idx = (selected_pad_idx + 1) % maxi(1, pads.size())
			elif kev.is_action_pressed("move_left") or kev.is_action_pressed("move_up"):
				selected_pad_idx = (selected_pad_idx - 1 + pads.size()) % maxi(1, pads.size())
			elif kev.is_action_pressed("interact"):
				_open_quiz_for_pad(selected_pad_idx)

func _open_quiz_for_pad(pad_idx: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	if gs == null or bool(gs.get("game_over")):
		return
	quiz_target_pad = clampi(pad_idx, 0, maxi(0, pads.size() - 1))
	var q: Dictionary = gs.call("get_current_question") as Dictionary
	if q.is_empty():
		return
	quiz_open = true
	ui_panel.visible = true
	ui_q_fb_lbl.text = ""
	var is_rev: bool = bool(gs.call("is_current_review"))
	var ttype: String = str(q.get("towerType", "producer"))
	chosen_tower_override = ttype
	ui_q_cat_lbl.text = "%s · %s · Powers: %s" % [
		"🔁 REVIEW" if is_rev else "⚡ ECO QUIZ",
		str(q.get("category", "Science")),
		str(TOWER_NAMES.get(ttype, ttype)),
	]
	ui_q_prompt_lbl.text = str(q.get("prompt", ""))
	ui_q_hint_lbl.text = "💡 คำใบ้: " + str(q.get("strategyHint", ""))
	var choices: Array = q.get("choices", [])
	for i: int in range(4):
		var btn: Button = ui_choice_btns[i]
		btn.disabled = false
		btn.text = "%d. %s" % [i + 1, str(choices[i]) if i < choices.size() else ""]

func _on_choice_pressed(idx: int) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var audio: Node = get_node_or_null("/root/KampaiAudio")
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if gs == null or not quiz_open:
		return

	var res: Dictionary = gs.call("submit_answer", idx) as Dictionary
	if not bool(res.get("ok", false)):
		return

	var is_correct: bool = bool(res.get("correct", false))
	var expl: String = str(res.get("explanation", ""))
	var hint: String = str(res.get("strategyHint", ""))
	var ttype: String = str(res.get("towerType", "producer"))

	if audio != null:
		audio.call("set_music_duck", true, -8.5, 0.2)
		get_tree().create_timer(2.2, true).timeout.connect(func() -> void:
			var a: Node = get_node_or_null("/root/KampaiAudio")
			if a != null:
				a.call("set_music_duck", false, -8.5, 0.3)
		)

	if is_correct:
		var target_pad_idx: int = quiz_target_pad
		var spend_info: Dictionary = _build_or_upgrade_pad(target_pad_idx, ttype, gs)
		if audio != null:
			audio.call("play_sfx", "correct", 0.04)
			audio.call("play_sfx", "build", 0.05)
		if target_pad_idx >= 0 and target_pad_idx < pads.size():
			var pad_pos: Vector2 = pads[target_pad_idx]["pos"] as Vector2
			if juice != null:
				juice.call("feedback", pad_pos, "medium", null, TOWER_COLORS.get(ttype, Color.GREEN) as Color)
			_spawn_burst(pad_pos, TOWER_COLORS.get(ttype, Color.GREEN) as Color, 18)
		var spent_amt: int = int(spend_info.get("spent", 0))
		var action_note: String = ("ใช้พลังงาน %d" % spent_amt) if spent_amt > 0 else "ป้อมเลเวลสูงสุด +โบนัส"
		if bridge != null:
			bridge.call("push_toast", "✅ +%d คะแนน · +%d พลังงาน (%s) · %s" % [int(res.get("points", 100)), int(res.get("energyGain", 45)), action_note, expl], "good", "", expl)
			bridge.call("push_score_report", {
				"score": int(gs.get("score")),
				"correct": int(gs.get("correct_count")),
				"wrong": int(gs.get("wrong_count")),
			})
		quiz_open = false
		ui_panel.visible = false
		quiz_target_pad = -1
		ui_q_fb_lbl.text = ""
		gs.call("draw_next_question")
	else:
		var fb_pad_pos: Vector2 = pads[quiz_target_pad]["pos"] as Vector2 if (quiz_target_pad >= 0 and quiz_target_pad < pads.size()) else Vector2(VIEW_W * 0.5, VIEW_H * 0.5)
		if audio != null:
			audio.call("play_sfx", "wrong", 0.04)
		if juice != null:
			juice.call("feedback", fb_pad_pos, "small", null, Color(0.96, 0.32, 0.32))
		var rev_note: String = " (จะวนกลับมาทบทวนใหม่!)" if not bool(gs.call("is_competitive")) else ""
		# Close quiz cleanly on wrong answer so old prompt/choices never desync with next question
		quiz_open = false
		ui_panel.visible = false
		quiz_target_pad = -1
		ui_q_fb_lbl.text = ""
		if bridge != null:
			bridge.call("push_toast", "❌ %s · คำใบ้: %s%s" % [expl, hint, rev_note], "bad", "", expl)
		gs.call("draw_next_question")

	_sync_hud(true)

func _build_or_upgrade_pad(pad_idx: int, ttype: String, gs: Node) -> Dictionary:
	if pad_idx < 0 or pad_idx >= pads.size():
		return {"built": false, "spent": 0}
	var pad: Dictionary = pads[pad_idx]
	var cur_lvl: int = int(pad["level"])
	if cur_lvl >= 3:
		# Maxed pad rewards extra score instead of dead-charging eco_energy
		gs.set("score", int(gs.get("score")) + 35)
		pad["pop_scale"] = Vector2(1.22, 0.84)
		return {"built": false, "spent": 0}
	var cost: int = int(gs.call("get_tower_cost", ttype, cur_lvl))
	var affordable_cost: int = mini(cost, int(gs.get("eco_energy")))
	var spent: int = affordable_cost if bool(gs.call("spend_eco_energy", affordable_cost)) else 0
	if str(pad["tower_type"]).is_empty():
		pad["tower_type"] = ttype
		pad["level"] = 1
	else:
		pad["level"] = mini(3, cur_lvl + 1)
	pad["pop_scale"] = Vector2(1.30, 0.76)
	pad["cooldown"] = 0.05
	return {"built": true, "spent": spent}

func _process(delta: float) -> void:
	if _is_paused:
		return
	var dt: float = clampf(delta, 0.0, 0.05)
	ambient_t += dt
	if flash_timer > 0.0:
		flash_timer = maxf(0.0, flash_timer - dt)
	if base_hit_alpha_t > 0.0:
		base_hit_alpha_t = maxf(0.0, base_hit_alpha_t - dt)

	var juice: Node = get_node_or_null("/root/KampaiJuice")
	if juice != null:
		position = juice.call("sample_camera_offset", dt) as Vector2
		rotation = float(juice.call("sample_camera_roll"))

	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if _touch_nav_cd > 0.0:
		_touch_nav_cd = maxf(0.0, _touch_nav_cd - dt)
	if bridge != null and not quiz_open:
		if _touch_nav_cd <= 0.0:
			if bool(bridge.get("t_right")):
				selected_pad_idx = (selected_pad_idx + 1) % maxi(1, pads.size())
				cursor_pos = pads[selected_pad_idx]["pos"] as Vector2
				_touch_nav_cd = 0.24
			elif bool(bridge.get("t_left")):
				selected_pad_idx = (selected_pad_idx - 1 + pads.size()) % maxi(1, pads.size())
				cursor_pos = pads[selected_pad_idx]["pos"] as Vector2
				_touch_nav_cd = 0.24
		if bool(bridge.call("consume_action_just")):
			_open_quiz_for_pad(selected_pad_idx)

	var gs: Node = get_node_or_null("/root/GameState")
	if gs != null and not bool(gs.get("game_over")):
		_update_spawner(dt, gs)
		_update_enemies(dt, gs)
		_update_towers(dt)
		_update_projectiles(dt, gs)

	_update_particles(dt)

	for pad: Dictionary in pads:
		pad["pop_scale"] = (pad["pop_scale"] as Vector2).lerp(Vector2.ONE, minf(1.0, dt * 10.0))

	_hud_sync_timer += dt
	if _hud_sync_timer >= 0.35:
		_hud_sync_timer = 0.0
		_sync_hud(false)

	queue_redraw()

func _update_spawner(dt: float, gs: Node) -> void:
	if quiz_open:
		dt *= 0.22 # Slow down enemy advance slightly while student reads quiz!
	if wave_enemies_left > 0:
		spawn_timer -= dt
		if spawn_timer <= 0.0:
			_spawn_enemy(int(gs.get("current_wave")), wave_enemies_left == 1 and int(gs.get("current_wave")) == GameState.TOTAL_WAVES)
			wave_enemies_left -= 1
			spawn_timer = maxf(1.0, 2.3 - float(int(gs.get("current_wave"))) * 0.16)
	elif enemies.is_empty():
		wave_cooldown += dt
		if wave_cooldown >= 1.8:
			var prev_act: int = int(gs.get("current_act"))
			var finished: bool = bool(gs.call("advance_wave"))
			if finished:
				_trigger_round_end(bool(gs.get("won_all")))
				return
			var next_act: int = int(gs.get("current_act"))
			if next_act != prev_act:
				_setup_act_pads(next_act)
			_begin_wave(int(gs.get("current_wave")))
			_sync_hud(true)

func _spawn_enemy(wave_num: int, is_boss: bool) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var act: int = int(gs.call("get_act_for_wave", wave_num)) if gs != null else 1
	var pts: Array = PATH_POINTS_BY_ACT.get(act, PATH_POINTS_BY_ACT[1])
	var start_pos: Vector2 = pts[0] as Vector2
	var e_type: String = "boss" if is_boss else (["smog", "plastic", "beetle", "oil"][(wave_num + wave_enemies_left) % 4])
	var base_hp: float = (180.0 + float(wave_num) * 35.0) if is_boss else (26.0 + float(wave_num) * 11.0)
	_next_enemy_id += 1
	enemies.append({
		"id": _next_enemy_id,
		"type": e_type,
		"hp": base_hp,
		"max_hp": base_hp,
		"speed": 42.0 if is_boss else (68.0 + float(wave_num) * 5.0),
		"wp_idx": 1,
		"pos": start_pos,
		"slow_t": 0.0,
		"radius": 28.0 if is_boss else 17.0,
		"is_boss": is_boss,
	})

func _update_enemies(dt: float, gs: Node) -> void:
	var move_dt: float = dt * (0.25 if quiz_open else 1.0)
	var act: int = int(gs.get("current_act"))
	var pts: Array = PATH_POINTS_BY_ACT.get(act, PATH_POINTS_BY_ACT[1])
	var kept: Array[Dictionary] = []

	for e: Dictionary in enemies:
		if float(e["hp"]) <= 0.0:
			continue
		if float(e["slow_t"]) > 0.0:
			e["slow_t"] = maxf(0.0, float(e["slow_t"]) - move_dt)
		var spd: float = float(e["speed"]) * (0.55 if float(e["slow_t"]) > 0.0 else 1.0)
		var wp_i: int = int(e["wp_idx"])
		if wp_i < pts.size():
			var target: Vector2 = pts[wp_i] as Vector2
			var cur: Vector2 = e["pos"] as Vector2
			cur = cur.move_toward(target, spd * move_dt)
			e["pos"] = cur
			if cur.distance_to(target) < 6.0:
				e["wp_idx"] = wp_i + 1
			kept.append(e)
		else:
			# Leaked into eco sanctuary!
			var audio: Node = get_node_or_null("/root/KampaiAudio")
			var juice: Node = get_node_or_null("/root/KampaiJuice")
			if audio != null:
				audio.call("play_sfx", "leak", 0.04)
			if juice != null:
				juice.call("feedback", e["pos"] as Vector2, "large" if bool(e["is_boss"]) else "medium", null, Color(0.96, 0.28, 0.28))
			base_hit_alpha_t = 0.85
			var dead: bool = bool(gs.call("damage_eco_base", 3 if bool(e["is_boss"]) else 1))
			_sync_hud(true)
			if dead:
				_trigger_round_end(false)
				return
	enemies = kept

func _update_towers(dt: float) -> void:
	for pad: Dictionary in pads:
		var ttype: String = str(pad["tower_type"])
		if ttype.is_empty():
			continue
		var cd: float = float(pad["cooldown"]) - dt
		if cd > 0.0:
			pad["cooldown"] = cd
			continue
		if enemies.is_empty():
			continue
		var pad_pos: Vector2 = pad["pos"] as Vector2
		var lvl: int = int(pad["level"])
		var range_px: float = 215.0 + float(lvl) * 28.0
		var best_idx: int = -1
		var best_dist: float = range_px
		for i: int in range(enemies.size()):
			var d: float = pad_pos.distance_to(enemies[i]["pos"] as Vector2)
			if d <= best_dist:
				best_dist = d
				best_idx = i
		if best_idx >= 0:
			var dmg: float = (14.0 if ttype == "producer" else (26.0 if ttype == "solar" else (18.0 if ttype == "wind" else 16.0))) * (1.0 + float(lvl - 1) * 0.45)
			projectiles.append({
				"pos": pad_pos,
				"target_id": int(enemies[best_idx]["id"]),
				"target_pos": enemies[best_idx]["pos"] as Vector2,
				"speed": 480.0 if ttype == "solar" else 380.0,
				"dmg": dmg,
				"type": ttype,
				"color": TOWER_COLORS.get(ttype, Color.GREEN) as Color,
			})
			pad["cooldown"] = maxf(0.45, 1.05 - float(lvl) * 0.14)
			pad["pop_scale"] = Vector2(1.16, 0.88)
			var audio: Node = get_node_or_null("/root/KampaiAudio")
			if audio != null:
				var sfx_key: String = "shoot_solar" if ttype == "solar" else ("shoot_wind" if ttype == "wind" else ("compost" if ttype == "decomposer" else "shoot_leaf"))
				audio.call("play_sfx", sfx_key, 0.08)

func _find_enemy_index_by_id(enemy_id: int) -> int:
	if enemy_id <= 0:
		return -1
	for i: int in range(enemies.size()):
		if int(enemies[i].get("id", -1)) == enemy_id and float(enemies[i].get("hp", 0.0)) > 0.0:
			return i
	return -1

func _find_nearest_living_enemy(origin: Vector2, max_dist: float) -> int:
	var best_idx: int = -1
	var best_d: float = max_dist
	for i: int in range(enemies.size()):
		if float(enemies[i].get("hp", 0.0)) <= 0.0:
			continue
		var d: float = origin.distance_to(enemies[i]["pos"] as Vector2)
		if d <= best_d:
			best_d = d
			best_idx = i
	return best_idx

func _update_projectiles(dt: float, gs: Node) -> void:
	var kept: Array[Dictionary] = []
	for p: Dictionary in projectiles:
		var t_idx: int = _find_enemy_index_by_id(int(p.get("target_id", -1)))
		if t_idx < 0:
			# Original target already defeated or leaked — safely retarget nearby or retire
			var fallback_idx: int = _find_nearest_living_enemy(p["pos"] as Vector2, 160.0)
			if fallback_idx < 0:
				_spawn_burst(p["pos"] as Vector2, p["color"] as Color, 3)
				continue
			t_idx = fallback_idx
			p["target_id"] = int(enemies[t_idx]["id"])
		var t_pos: Vector2 = enemies[t_idx]["pos"] as Vector2
		p["target_pos"] = t_pos
		var next_pos: Vector2 = (p["pos"] as Vector2).move_toward(t_pos, float(p["speed"]) * dt)
		p["pos"] = next_pos
		if next_pos.distance_to(t_pos) < 16.0:
			var e: Dictionary = enemies[t_idx]
			if float(e["hp"]) > 0.0:
				e["hp"] = float(e["hp"]) - float(p["dmg"])
				if str(p["type"]) == "producer":
					e["slow_t"] = 1.8
				_spawn_burst(t_pos, p["color"] as Color, 6)
				if float(e["hp"]) <= 0.0:
					var pts_gain: int = 80 if bool(e["is_boss"]) else 25
					var en_gain: int = 18 if str(p["type"]) == "decomposer" else 10
					gs.set("score", int(gs.get("score")) + pts_gain)
					gs.set("eco_energy", int(gs.get("eco_energy")) + en_gain)
					var audio: Node = get_node_or_null("/root/KampaiAudio")
					if audio != null:
						audio.call("play_sfx", "enemy_pop", 0.08)
					var juice: Node = get_node_or_null("/root/KampaiJuice")
					if juice != null:
						juice.call("feedback", t_pos, "large" if bool(e["is_boss"]) else "small", null, p["color"] as Color)
		else:
			kept.append(p)
	projectiles = kept

func _spawn_burst(pos: Vector2, col: Color, count: int) -> void:
	for _i: int in range(count):
		if particles.size() >= 140:
			break
		var ang: float = randf() * TAU
		var spd: float = randf_range(50.0, 190.0)
		particles.append({
			"pos": pos,
			"vel": Vector2(cos(ang), sin(ang)) * spd,
			"life": randf_range(0.28, 0.65),
			"max_life": 0.65,
			"size": randf_range(3.0, 7.0),
			"color": col,
		})

func _update_particles(dt: float) -> void:
	var kept: Array[Dictionary] = []
	for pt: Dictionary in particles:
		var life: float = float(pt["life"]) - dt
		if life <= 0.0:
			continue
		pt["life"] = life
		pt["pos"] = (pt["pos"] as Vector2) + (pt["vel"] as Vector2) * dt
		pt["vel"] = (pt["vel"] as Vector2) * 0.90
		kept.append(pt)
	particles = kept

func _trigger_round_end(won_all: bool) -> void:
	quiz_open = false
	ui_panel.visible = false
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
			"lives": int(gs.get("lives")),
			"wonAll": won_all,
		})

func _sync_hud(force_report: bool) -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var bridge: Node = get_node_or_null("/root/KampaiBridge")
	if gs == null:
		return
	ui_energy_lbl.text = "⚡ Eco Energy: %d" % int(gs.get("eco_energy"))
	ui_wave_lbl.text = "%s · Enemies: %d" % [str(gs.call("get_stage_name")), enemies.size() + wave_enemies_left]
	if bridge != null:
		bridge.call("push_hud", {
			"score": int(gs.get("score")),
			"correct": int(gs.get("correct_count")),
			"wrong": int(gs.get("wrong_count")),
			"lives": int(gs.get("lives")),
			"maxLives": int(gs.get("max_lives")),
			"ecoEnergy": int(gs.get("eco_energy")),
			"stageName": str(gs.call("get_stage_name")),
		})
		if force_report:
			bridge.call("push_score_report", {
				"score": int(gs.get("score")),
				"correct": int(gs.get("correct_count")),
				"wrong": int(gs.get("wrong_count")),
			})

func _draw() -> void:
	var gs: Node = get_node_or_null("/root/GameState")
	var juice: Node = get_node_or_null("/root/KampaiJuice")
	var reduce_flash: bool = juice != null and bool(juice.get("reduce_flash"))
	var act: int = int(gs.get("current_act")) if gs != null else 1

	# Biome background
	var bg_col := Color(0.10, 0.28, 0.16)
	var path_col := Color(0.55, 0.42, 0.25)
	if act == 2:
		bg_col = Color(0.08, 0.24, 0.30)
		path_col = Color(0.68, 0.59, 0.38)
	elif act == 3:
		bg_col = Color(0.12, 0.18, 0.28)
		path_col = Color(0.32, 0.36, 0.45)
	draw_rect(Rect2(Vector2.ZERO, Vector2(VIEW_W, VIEW_H)), bg_col, true)

	# Bottom HUD strip backdrop
	draw_rect(Rect2(0, 642, VIEW_W, 78), Color(0.04, 0.09, 0.12, 0.90), true)

	# Winding biome lane path
	var pts: Array = PATH_POINTS_BY_ACT.get(act, PATH_POINTS_BY_ACT[1])
	for i: int in range(pts.size() - 1):
		draw_line(pts[i] as Vector2, pts[i + 1] as Vector2, Color(0.0, 0.0, 0.0, 0.25), 58.0, true)
		draw_line(pts[i] as Vector2, pts[i + 1] as Vector2, path_col, 48.0, true)
		draw_line(pts[i] as Vector2, pts[i + 1] as Vector2, Color(1.0, 1.0, 1.0, 0.12), 4.0, true)

	# Sanctuary Eco Base at end of path
	var base_pos: Vector2 = pts[pts.size() - 1] as Vector2
	var base_alpha: float = 1.0
	if base_hit_alpha_t > 0.0:
		base_alpha = 0.72 if reduce_flash else (0.52 if int(base_hit_alpha_t * 16.0) % 2 == 0 else 1.0)
	draw_circle(base_pos, 46.0, Color(0.20, 0.85, 0.48, 0.25 * base_alpha))
	draw_circle(base_pos, 32.0, Color(0.18, 0.72, 0.40, base_alpha))
	draw_arc(base_pos, 34.0, 0.0, TAU, 24, Color(0.85, 1.0, 0.65, base_alpha), 4.0)

	# Build pads & Eco towers
	for i: int in range(pads.size()):
		var pad: Dictionary = pads[i]
		var pos: Vector2 = pad["pos"] as Vector2
		var is_sel: bool = (i == selected_pad_idx)
		var ttype: String = str(pad["tower_type"])
		var lvl: int = int(pad["level"])
		var ps: Vector2 = pad["pop_scale"] as Vector2
		if is_sel:
			draw_arc(pos, PAD_RADIUS + 8.0, 0.0, TAU, 28, Color(0.98, 0.88, 0.24), 4.0)
		draw_circle(pos, PAD_RADIUS, Color(0.08, 0.14, 0.18, 0.85))
		draw_arc(pos, PAD_RADIUS, 0.0, TAU, 24, Color(0.50, 0.88, 0.68, 0.7), 2.5)
		if not ttype.is_empty():
			var tc: Color = TOWER_COLORS.get(ttype, Color.GREEN) as Color
			draw_circle(pos, 22.0 * ps.x, tc)
			draw_circle(pos, 10.0 * ps.y, Color(1.0, 1.0, 1.0, 0.85))
			# Level pips
			for pip: int in range(lvl):
				draw_circle(pos + Vector2(-10.0 + float(pip) * 10.0, -28.0), 4.0, Color(0.99, 0.90, 0.25))

	# Enemies marching along path
	for e: Dictionary in enemies:
		var ep: Vector2 = e["pos"] as Vector2
		var er: float = float(e["radius"])
		var is_boss: bool = bool(e["is_boss"])
		var ecol := Color(0.38, 0.30, 0.44) if is_boss else (Color(0.45, 0.42, 0.48) if str(e["type"]) == "smog" else (Color(0.88, 0.42, 0.24) if str(e["type"]) == "plastic" else Color(0.65, 0.18, 0.28)))
		if float(e["slow_t"]) > 0.0:
			ecol = ecol.lerp(Color(0.28, 0.85, 0.96), 0.35)
		draw_circle(ep + Vector2(0, 6), er, Color(0.0, 0.0, 0.0, 0.3))
		draw_circle(ep, er, ecol)
		draw_arc(ep, er, 0.0, TAU, 20, Color(0.98, 0.78, 0.30) if is_boss else Color(0.12, 0.08, 0.10), 3.0)
		var bar_w: float = er * 2.2
		var ratio: float = clampf(float(e["hp"]) / maxf(1.0, float(e["max_hp"])), 0.0, 1.0)
		draw_rect(Rect2(ep.x - bar_w * 0.5, ep.y - er - 12.0, bar_w, 6.0), Color(0.08, 0.08, 0.12), true)
		draw_rect(Rect2(ep.x - bar_w * 0.5, ep.y - er - 12.0, bar_w * ratio, 6.0), Color(0.96, 0.30, 0.36), true)

	# Projectiles
	for p: Dictionary in projectiles:
		var pc: Color = p["color"] as Color
		draw_circle(p["pos"] as Vector2, 7.0, pc)
		draw_circle(p["pos"] as Vector2, 3.5, Color.WHITE)

	# Particles
	for pt: Dictionary in particles:
		var rp: float = clampf(float(pt["life"]) / float(pt["max_life"]), 0.0, 1.0)
		var c: Color = pt["color"] as Color
		draw_circle(pt["pos"] as Vector2, float(pt["size"]) * rp, Color(c.r, c.g, c.b, rp))

	# Flash overlay — strictly border-only 0.40-alpha under reduce_flash / WCAG cap!
	if flash_timer > 0.0:
		var f_ratio: float = clampf(flash_timer / maxf(0.01, flash_duration), 0.0, 1.0)
		if flash_degraded or reduce_flash:
			var border_col := Color(flash_color.r, flash_color.g, flash_color.b, 0.40 * f_ratio)
			draw_rect(Rect2(6.0, 6.0, VIEW_W - 12.0, VIEW_H - 12.0), border_col, false, 14.0)
		else:
			var wash_col := Color(flash_color.r, flash_color.g, flash_color.b, 0.22 * f_ratio)
			draw_rect(Rect2(Vector2.ZERO, Vector2(VIEW_W, VIEW_H)), wash_col, true)
