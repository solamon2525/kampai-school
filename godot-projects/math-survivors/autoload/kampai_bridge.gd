extends Node
## Math Survivors <-> Kampai School web bridge (v5.0, synced with _shared/kampai_bridge.gd v2).
## Preserves all Math Survivors v2 signals & contracts while adding curriculum filters,
## PvP-safe meta-talents, and Draft Reroll / Banish signals.

signal external_start_requested(seed_val: int, mode_name: String, map_id: String, p1_hero: String, p2_hero: String)
signal external_draft_picked(player_idx: int, card_idx: int)
signal external_draft_reroll_requested(player_idx: int)
signal external_draft_banish_requested(player_idx: int, card_idx: int)
signal external_chest_answered(answer_val: int)
signal external_dash_requested(player_idx: int)
signal external_pause_changed(paused: bool)
signal external_versus_opponents(opponents: Array)
signal bridge_state_updated(state: Dictionary)

var sfx_enabled: bool = true
var bgm_enabled: bool = true
var sfx_volume: float = 1.0
var bgm_volume: float = 0.8
var reduce_shake: bool = false
var reduce_flash: bool = false
var is_paused: bool = false
var seed_val: int = 1337
var mode_name: String = "normal"
var opponents: Array = []

var joy_dirs: Array[Vector2] = [Vector2.ZERO, Vector2.ZERO]
var _last_start_seq: int = 0
var _last_draft_seq: int = 0
var _last_p1_draft_seq: int = 0
var _last_p2_draft_seq: int = 0
var _last_reroll_seq: int = 0
var _last_banish_seq: int = 0
var _last_chest_seq: int = 0
var _last_dash_seq: int = 0
var _last_dash2_seq: int = 0
var _last_paused: bool = false
var _last_opponents_json: String = ""
var _last_raw_json: String = ""
var _last_reported_score: int = -1
var _last_reported_correct: int = -1
var _is_web: bool = false

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_is_web = OS.has_feature("web") and Engine.has_singleton("JavaScriptBridge")

	GameState.hud_updated.connect(_push_hud)
	GameState.toast_requested.connect(_push_toast)
	GameState.question_updated.connect(_push_question)
	GameState.levelup_opened.connect(_push_levelup)
	GameState.chest_opened.connect(_push_chest)
	GameState.round_ended.connect(_push_round_end)

	if _is_web:
		JavaScriptBridge.eval("window.KAMPAI_GODOT_READY = true;", true)

func _process(_delta: float) -> void:
	if not _is_web:
		return
	var raw: Variant = JavaScriptBridge.eval(
		"window.KAMPAI_BRIDGE_IN ? JSON.stringify(window.KAMPAI_BRIDGE_IN) : ''",
		true
	)
	if typeof(raw) != TYPE_STRING:
		return
	var raw_str: String = str(raw)
	if raw_str.is_empty() or raw_str == _last_raw_json:
		return
	var parsed: Variant = JSON.parse_string(raw_str)
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	_last_raw_json = raw_str
	apply_bridge_in(parsed as Dictionary)

func _get_bool(d: Dictionary, key: String, fallback: bool) -> bool:
	if d.has(key) and d[key] != null:
		return bool(d[key])
	return fallback

func _get_float(d: Dictionary, key: String, fallback: float) -> float:
	if d.has(key) and d[key] != null:
		var v: float = float(d[key])
		if is_finite(v):
			return v
	return fallback

func _get_int(d: Dictionary, key: String, fallback: int) -> int:
	if d.has(key) and d[key] != null:
		return int(d[key])
	return fallback

func _get_str(d: Dictionary, key: String, fallback: String) -> String:
	if d.has(key) and d[key] != null:
		return str(d[key])
	return fallback

func apply_bridge_in(d: Dictionary) -> void:
	sfx_enabled = _get_bool(d, "sfxOn", true)
	bgm_enabled = _get_bool(d, "bgmOn", true)
	sfx_volume = clampf(_get_float(d, "sfxVol", 1.0), 0.0, 1.0)
	bgm_volume = clampf(_get_float(d, "bgmVol", 0.8), 0.0, 1.0)
	reduce_shake = _get_bool(d, "reduceShake", false)
	reduce_flash = _get_bool(d, "reduceFlash", false)
	seed_val = _get_int(d, "seed", 1337)
	mode_name = _get_str(d, "mode", "normal")

	AudioSynth.sync_from_bridge(d)

	var audio_node: Node = get_node_or_null("/root/KampaiAudio")
	if audio_node != null and audio_node.has_method("sync_from_bridge"):
		audio_node.call("sync_from_bridge", d)

	GameState.reduce_shake = reduce_shake
	GameState.reduce_flash = reduce_flash

	var juice_node: Node = get_node_or_null("/root/KampaiJuice")
	if juice_node != null:
		if "reduce_shake" in juice_node:
			juice_node.set("reduce_shake", reduce_shake)
		if "reduce_flash" in juice_node:
			juice_node.set("reduce_flash", reduce_flash)

	joy_dirs[0] = Vector2(_get_float(d, "joyDx", 0.0), _get_float(d, "joyDy", 0.0))
	joy_dirs[1] = Vector2(_get_float(d, "joy2Dx", 0.0), _get_float(d, "joy2Dy", 0.0))

	var p_flag: bool = _get_bool(d, "paused", false)
	if p_flag != _last_paused:
		_last_paused = p_flag
		is_paused = p_flag
		external_pause_changed.emit(p_flag)

	var opp_raw: Variant = null
	if d.has("opponents") and d["opponents"] != null:
		opp_raw = d["opponents"]
	elif d.has("versusOpponents") and d["versusOpponents"] != null:
		opp_raw = d["versusOpponents"]
	if typeof(opp_raw) == TYPE_ARRAY:
		var opp_arr: Array = opp_raw as Array
		var opp_json: String = JSON.stringify(opp_arr)
		if opp_json != _last_opponents_json:
			_last_opponents_json = opp_json
			opponents = opp_arr.duplicate(true)
			external_versus_opponents.emit(opponents)

	var s_seq: int = _get_int(d, "startSeq", 0)
	if s_seq != _last_start_seq:
		_last_start_seq = s_seq
		_last_reported_score = -1
		_last_reported_correct = -1
		var p1_h: String = _get_str(d, "p1Hero", _get_str(d, "heroId", "mage"))
		var p2_h: String = _get_str(d, "p2Hero", "knight")
		var gf: String = _get_str(d, "gradeFilter", "auto")
		var tf: String = _get_str(d, "topicFilter", "all")
		var talents_d: Dictionary = {}
		if d.has("talents") and typeof(d["talents"]) == TYPE_DICTIONARY:
			talents_d = d["talents"] as Dictionary
		GameState.configure_run_options(gf, tf, talents_d)
		external_start_requested.emit(
			seed_val,
			mode_name,
			_get_str(d, "mapId", "arcane_temple"),
			p1_h,
			p2_h
		)

	var dr_seq: int = _get_int(d, "draftSeq", 0)
	if dr_seq != _last_draft_seq:
		_last_draft_seq = dr_seq
		external_draft_picked.emit(_get_int(d, "draftPlayerIdx", 0), _get_int(d, "draftIdx", 0))

	var p1_dr: int = _get_int(d, "p1DraftSeq", 0)
	if p1_dr != _last_p1_draft_seq:
		_last_p1_draft_seq = p1_dr
		external_draft_picked.emit(0, _get_int(d, "p1DraftIdx", 0))

	var p2_dr: int = _get_int(d, "p2DraftSeq", 0)
	if p2_dr != _last_p2_draft_seq:
		_last_p2_draft_seq = p2_dr
		external_draft_picked.emit(1, _get_int(d, "p2DraftIdx", 0))

	var rr_seq: int = _get_int(d, "rerollSeq", 0)
	if rr_seq != _last_reroll_seq:
		_last_reroll_seq = rr_seq
		external_draft_reroll_requested.emit(_get_int(d, "rerollPlayerIdx", 0))

	var bn_seq: int = _get_int(d, "banishSeq", 0)
	if bn_seq != _last_banish_seq:
		_last_banish_seq = bn_seq
		external_draft_banish_requested.emit(_get_int(d, "banishPlayerIdx", 0), _get_int(d, "banishCardIdx", 0))

	var ch_seq: int = _get_int(d, "chestSeq", 0)
	if ch_seq != _last_chest_seq:
		_last_chest_seq = ch_seq
		external_chest_answered.emit(_get_int(d, "chestAnswer", 0))

	var da_seq: int = _get_int(d, "dashSeq", 0)
	if da_seq != _last_dash_seq:
		_last_dash_seq = da_seq
		external_dash_requested.emit(0)

	var da2_seq: int = _get_int(d, "dash2Seq", 0)
	if da2_seq != _last_dash2_seq:
		_last_dash2_seq = da2_seq
		external_dash_requested.emit(1)

	bridge_state_updated.emit(d)

func emit_web(fn_name: String, payload: Dictionary) -> void:
	if not _is_web:
		return
	var js: String = (
		"if(window.KAMPAI_BRIDGE_OUT && typeof window.KAMPAI_BRIDGE_OUT.%s==='function')"
		+ "{window.KAMPAI_BRIDGE_OUT.%s(%s);}"
	) % [fn_name, fn_name, JSON.stringify(payload)]
	JavaScriptBridge.eval(js, true)

func _emit_web(fn_name: String, payload: Dictionary) -> void:
	emit_web(fn_name, payload)

func push_hud(payload: Dictionary) -> void:
	emit_web("onHud", payload)

func push_score_report(payload: Dictionary) -> void:
	emit_web("onScoreReport", payload)

func push_toast(message: String, tone: String = "info", speak_word: String = "") -> void:
	emit_web("onToast", {"message": message, "tone": tone, "speakWord": speak_word})

func push_round_end(payload: Dictionary) -> void:
	emit_web("onRoundEnd", payload)

func _push_hud() -> void:
	var payload: Dictionary = GameState.build_hud_payload()
	push_hud(payload)
	if GameState.is_active and not GameState.is_ended:
		var score_val: int = int(payload.get("score", 0))
		var correct_val: int = int(payload.get("correct", 0))
		if score_val != _last_reported_score or correct_val != _last_reported_correct:
			_last_reported_score = score_val
			_last_reported_correct = correct_val
			push_score_report({
				"score": score_val,
				"correct": correct_val,
				"wrong": int(payload.get("wrong", 0)),
				"streak": int(payload.get("streak", 0)),
				"seed": int(payload.get("seed", seed_val)),
				"mode": str(payload.get("mode", mode_name)),
			})

func _push_toast(message: String, tone: String, speak_word: String) -> void:
	push_toast(message, tone, speak_word)

func _push_question(q_data: Dictionary) -> void:
	emit_web("onQuestion", q_data)

func _push_levelup(payload: Dictionary) -> void:
	var out: Dictionary = payload.duplicate(true)
	var p_opts: Array = out.get("playerOptions", [])
	out["options"] = p_opts[0] if not p_opts.is_empty() else []
	emit_web("onLevelUp", out)

func _push_chest(q_data: Dictionary) -> void:
	emit_web("onChest", q_data)

func _push_round_end(won: bool, cause: String) -> void:
	var payload: Dictionary = GameState.build_hud_payload()
	payload["won"] = won
	payload["cause"] = cause
	push_score_report({
		"score": int(payload.get("score", 0)),
		"correct": int(payload.get("correct", 0)),
		"wrong": int(payload.get("wrong", 0)),
		"streak": int(payload.get("streak", 0)),
		"seed": int(payload.get("seed", seed_val)),
		"mode": str(payload.get("mode", mode_name)),
		"final": true,
	})
	push_round_end(payload)
