extends Node
## Shared Kampai School <-> Godot 4.4.1 web bridge (v2).
## Syncs audio/accessibility with KampaiAudio & KampaiJuice,
## deterministic seed/mode, rival opponents, and virtual touch inputs.

signal external_start_requested(seed_val: int, mode_name: String, payload: Dictionary)
signal external_pause_changed(paused: bool)
signal external_versus_opponents(opponents: Array)
signal external_choice_requested(choice_idx: int)
signal external_action_requested()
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

var t_left: bool = false
var t_right: bool = false
var t_up: bool = false
var t_down: bool = false
var t_action: bool = false

var _last_start_seq: int = 0
var _last_action_seq: int = 0
var _last_choice_seq: int = 0
var _last_paused: bool = false
var _last_opponents_json: String = ""
var _last_raw_json: String = ""
var _is_web: bool = false

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_is_web = OS.has_feature("web") and Engine.has_singleton("JavaScriptBridge")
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

	t_left = _get_bool(d, "tLeft", false)
	t_right = _get_bool(d, "tRight", false)
	t_up = _get_bool(d, "tUp", false)
	t_down = _get_bool(d, "tDown", false)
	t_action = _get_bool(d, "tAction", false)

	var audio_node: Node = get_node_or_null("/root/KampaiAudio")
	if audio_node != null and audio_node.has_method("sync_from_bridge"):
		audio_node.call("sync_from_bridge", d)

	var juice_node: Node = get_node_or_null("/root/KampaiJuice")
	if juice_node != null:
		if "reduce_shake" in juice_node:
			juice_node.set("reduce_shake", reduce_shake)
		if "reduce_flash" in juice_node:
			juice_node.set("reduce_flash", reduce_flash)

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

	var a_seq: int = _get_int(d, "actionSeq", 0)
	if a_seq != _last_action_seq:
		_last_action_seq = a_seq
		external_action_requested.emit()

	var c_seq: int = _get_int(d, "choiceSeq", 0)
	if c_seq != _last_choice_seq:
		_last_choice_seq = c_seq
		var c_idx: int = _get_int(d, "choiceIdx", -1)
		if c_idx >= 0 and c_idx < 4:
			external_choice_requested.emit(c_idx)

	var s_seq: int = _get_int(d, "startSeq", 0)
	if s_seq != _last_start_seq:
		_last_start_seq = s_seq
		external_start_requested.emit(seed_val, mode_name, d.duplicate(true))

	bridge_state_updated.emit(d)

func emit_web(fn_name: String, payload: Dictionary) -> void:
	if not _is_web:
		return
	var js: String = (
		"if(window.KAMPAI_BRIDGE_OUT && typeof window.KAMPAI_BRIDGE_OUT.%s==='function')"
		+ "{window.KAMPAI_BRIDGE_OUT.%s(%s);}"
	) % [fn_name, fn_name, JSON.stringify(payload)]
	JavaScriptBridge.eval(js, true)

func push_hud(payload: Dictionary) -> void:
	emit_web("onHud", payload)

func push_score_report(payload: Dictionary) -> void:
	emit_web("onScoreReport", payload)

func push_toast(message: String, tone: String = "info", speak_word: String = "") -> void:
	emit_web("onToast", {
		"message": message,
		"tone": tone,
		"speakWord": speak_word,
	})

func push_round_end(payload: Dictionary) -> void:
	emit_web("onRoundEnd", payload)
