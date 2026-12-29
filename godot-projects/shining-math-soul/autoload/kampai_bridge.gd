extends Node
## Web <-> Godot 4.4 Bridge for Shining Math Soul.
## Compliant with KampaiBridge _shared v2 contract:
## - Sets window.KAMPAI_GODOT_READY = true
## - Polls window.KAMPAI_BRIDGE_IN (sfxOn, bgmOn, sfxVol, bgmVol, reduceShake, reduceFlash, paused, seed, mode, opponents)
## - Supports touch/button controls: touchX/Y, dashSeq, chargeHeld, soulSeq, rerollSeq, startSeq
## - Emits onHud, onScoreReport, onToast, onRoundEnd on window.KAMPAI_BRIDGE_OUT

signal external_start_requested(cfg: Dictionary)
signal external_pause_changed(is_paused: bool)
signal external_dash_requested(player_idx: int)
signal external_soul_requested(player_idx: int)
signal external_draft_reroll_requested
signal external_versus_opponents(opponents: Array)

var touch_vec: Vector2 = Vector2.ZERO
var touch_charge_held: bool = false
var bridge_paused: bool = false

var _is_web: bool = false
var _last_raw_json: String = ""
var _last_start_seq: int = 0
var _last_dash_seq: int = 0
var _last_dash_p2_seq: int = 0
var _last_soul_seq: int = 0
var _last_reroll_seq: int = 0
var _last_opponents_json: String = ""

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_is_web = OS.has_feature("web")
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
	var raw_str: String = raw as String
	if raw_str.is_empty() or raw_str == _last_raw_json:
		return
	_last_raw_json = raw_str
	var parsed: Variant = JSON.parse_string(raw_str)
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	_apply_bridge_dict(parsed as Dictionary)

func _get_bool(d: Dictionary, key: String, fallback: bool) -> bool:
	if not d.has(key) or d[key] == null:
		return fallback
	return bool(d[key])

func _get_float(d: Dictionary, key: String, fallback: float) -> float:
	if not d.has(key) or d[key] == null:
		return fallback
	return float(d[key])

func _get_int(d: Dictionary, key: String, fallback: int) -> int:
	if not d.has(key) or d[key] == null:
		return fallback
	return int(d[key])

func _get_str(d: Dictionary, key: String, fallback: String) -> String:
	if not d.has(key) or d[key] == null:
		return fallback
	return str(d[key])

func _apply_bridge_dict(d: Dictionary) -> void:
	var sfx_on: bool = _get_bool(d, "sfxOn", true)
	var bgm_on: bool = _get_bool(d, "bgmOn", true)
	var sfx_vol: float = _get_float(d, "sfxVol", 0.85)
	var bgm_vol: float = _get_float(d, "bgmVol", 0.55)
	if AudioSynth:
		AudioSynth.sync_from_bridge(sfx_on, bgm_on, sfx_vol, bgm_vol)

	var r_shake: bool = _get_bool(d, "reduceShake", false)
	var r_flash: bool = _get_bool(d, "reduceFlash", false)
	if KampaiJuice:
		KampaiJuice.reduce_shake = r_shake
		KampaiJuice.reduce_flash = r_flash

	touch_vec = Vector2(_get_float(d, "touchX", 0.0), _get_float(d, "touchY", 0.0))
	touch_charge_held = _get_bool(d, "chargeHeld", false)

	var p_flag: bool = _get_bool(d, "paused", false)
	if p_flag != bridge_paused:
		bridge_paused = p_flag
		external_pause_changed.emit(bridge_paused)

	var opps: Variant = d.get("opponents", d.get("versusOpponents", []))
	if opps is Array:
		var oj: String = JSON.stringify(opps)
		if oj != _last_opponents_json:
			_last_opponents_json = oj
			external_versus_opponents.emit(opps as Array)

	var s_seq: int = _get_int(d, "startSeq", 0)
	if s_seq > _last_start_seq:
		_last_start_seq = s_seq
		external_start_requested.emit({
			"mode": _get_str(d, "mode", "solo"),
			"seed": _get_int(d, "seed", 1337),
			"dungeon_id": _get_str(d, "dungeonId", "goblin_fort"),
			"colosseum_rank": _get_int(d, "colosseumRank", 0),
			"advance_mode": _get_bool(d, "advanceMode", false),
			"class_p1": _get_str(d, "classP1", "warrior"),
			"class_p2": _get_str(d, "classP2", "archer"),
			"palette_p1": _get_str(d, "paletteP1", "royal_blue"),
			"palette_p2": _get_str(d, "paletteP2", "crimson_flame"),
			"soul_id": _get_str(d, "soulId", "flame_dragon"),
			"grade_filter": _get_str(d, "gradeFilter", "auto"),
			"topic_filter": _get_str(d, "topicFilter", "all"),
			"equipped_gear": d.get("equippedGear", {}),
		})

	var d_seq: int = _get_int(d, "dashSeq", 0)
	if d_seq > _last_dash_seq:
		_last_dash_seq = d_seq
		external_dash_requested.emit(0)

	var d2_seq: int = _get_int(d, "dashP2Seq", 0)
	if d2_seq > _last_dash_p2_seq:
		_last_dash_p2_seq = d2_seq
		external_dash_requested.emit(1)

	var soul_seq: int = _get_int(d, "soulSeq", 0)
	if soul_seq > _last_soul_seq:
		_last_soul_seq = soul_seq
		external_soul_requested.emit(0)

	var r_seq: int = _get_int(d, "rerollSeq", 0)
	if r_seq > _last_reroll_seq:
		_last_reroll_seq = r_seq
		external_draft_reroll_requested.emit()

func _emit_web(fn_name: String, payload: Dictionary) -> void:
	if not _is_web:
		return
	var json_str: String = JSON.stringify(payload)
	var js: String = "(function(p){ if (window.KAMPAI_BRIDGE_OUT && typeof window.KAMPAI_BRIDGE_OUT.%s === 'function') { window.KAMPAI_BRIDGE_OUT.%s(p); } })(%s);" % [fn_name, fn_name, json_str]
	JavaScriptBridge.eval(js, true)

func push_hud(payload: Dictionary) -> void:
	_emit_web("onHud", payload)

func push_score_report(score: int, correct: int) -> void:
	_emit_web("onScoreReport", {"score": score, "correct": correct})

func push_toast(message: String, tone: String = "info", speak_word: String = "") -> void:
	_emit_web("onToast", {"message": message, "tone": tone, "speakWord": speak_word})

func push_round_end(payload: Dictionary) -> void:
	_emit_web("onRoundEnd", payload)
