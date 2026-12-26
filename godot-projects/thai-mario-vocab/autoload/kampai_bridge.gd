extends Node
## thai-mario-vocab <-> Kampai School web bridge (synced with _shared/kampai_bridge.gd v2).
## Preserves touch movement/jump & start/pause signals while adding reduceShake,
## reduceFlash, sfxVol/bgmVol, opponents/versusOpponents, seed/mode, null-safe typed
## getters, JSON caching, and push_score_report().

signal external_start_requested(seed_val: int)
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

var touch_left: bool = false
var touch_right: bool = false
var touch_jump_held: bool = false
var _touch_jump_just: bool = false

var _last_start_seq: int = 0
var _last_pause_state: bool = false
var _last_opponents_json: String = ""
var _last_raw_json: String = ""
var _last_reported_score: int = -1
var _last_reported_correct: int = -1
var _is_web: bool = false

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_is_web = OS.has_feature("web") and Engine.has_singleton("JavaScriptBridge")

	GameState.hud_updated.connect(_on_hud_updated)
	GameState.toast_requested.connect(_on_toast_requested)
	GameState.round_finished.connect(_on_round_finished)

	if _is_web:
		JavaScriptBridge.eval("window.KAMPAI_GODOT_READY = true;", true)

func _process(_delta: float) -> void:
	if not _is_web:
		return
	var raw: Variant = JavaScriptBridge.eval("""
		(function(){
			var b = window.KAMPAI_BRIDGE_IN;
			if (!b) return '';
			var rawJson = JSON.stringify(b);
			if (b.tJumpJust) b.tJumpJust = false;
			return rawJson;
		})()
	""", true)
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

	var clean_seed: int = _get_int(d, "seed", 1337) & 0x7FFFFFFF
	seed_val = clean_seed if clean_seed > 0 else 1337
	mode_name = _get_str(d, "mode", "normal")

	touch_left = _get_bool(d, "tLeft", false)
	touch_right = _get_bool(d, "tRight", false)
	touch_jump_held = _get_bool(d, "tJump", false)
	if _get_bool(d, "tJumpJust", false):
		_touch_jump_just = true

	AudioSynth.sync_from_bridge(d)

	var audio_node: Node = get_node_or_null("/root/KampaiAudio")
	if audio_node != null and audio_node.has_method("sync_from_bridge"):
		audio_node.call("sync_from_bridge", d)

	var juice_node: Node = get_node_or_null("/root/KampaiJuice")
	if juice_node != null:
		if "reduce_shake" in juice_node:
			juice_node.set("reduce_shake", reduce_shake)
		if "reduce_flash" in juice_node:
			juice_node.set("reduce_flash", reduce_flash)

	var paused: bool = _get_bool(d, "paused", false)
	if paused != _last_pause_state:
		_last_pause_state = paused
		is_paused = paused
		external_pause_changed.emit(paused)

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

	var seq: int = _get_int(d, "startSeq", 0)
	if seq > _last_start_seq:
		_last_start_seq = seq
		_last_reported_score = -1
		_last_reported_correct = -1
		external_start_requested.emit(seed_val)

	bridge_state_updated.emit(d)

func consume_touch_jump_just_pressed() -> bool:
	var v: bool = _touch_jump_just
	_touch_jump_just = false
	return v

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
		"good": tone == "good",
		"tone": tone,
		"speakWord": speak_word,
	})

func push_round_end(payload: Dictionary) -> void:
	emit_web("onRoundEnd", payload)

func _on_hud_updated() -> void:
	var world: Dictionary = GameState.get_current_world()
	var payload: Dictionary = {
		"score": GameState.score,
		"lives": GameState.lives,
		"maxLives": GameState.MAX_LIVES,
		"correct": GameState.correct_count,
		"wrong": GameState.wrong_count,
		"streak": GameState.streak,
		"seed": GameState.seed_value,
		"mode": GameState.mode_name,
		"stageName": str(world.get("name", "ด่าน 1-1")),
	}
	push_hud(payload)
	if GameState.is_active and not GameState.is_game_over:
		if GameState.score != _last_reported_score or GameState.correct_count != _last_reported_correct:
			_last_reported_score = GameState.score
			_last_reported_correct = GameState.correct_count
			push_score_report({
				"score": GameState.score,
				"correct": GameState.correct_count,
				"wrong": GameState.wrong_count,
				"streak": GameState.streak,
				"seed": GameState.seed_value,
				"mode": GameState.mode_name,
			})

func _on_toast_requested(message: String, is_good: bool, speak_word: String) -> void:
	push_toast(message, "good" if is_good else "bad", speak_word)

func _on_round_finished(won_all: bool) -> void:
	push_score_report({
		"score": GameState.score,
		"correct": GameState.correct_count,
		"wrong": GameState.wrong_count,
		"streak": GameState.streak,
		"seed": GameState.seed_value,
		"mode": GameState.mode_name,
		"final": true,
	})
	push_round_end({
		"wonAll": won_all,
		"won": won_all,
		"score": GameState.score,
		"correct": GameState.correct_count,
		"wrong": GameState.wrong_count,
		"lives": GameState.lives,
		"seed": GameState.seed_value,
		"mode": GameState.mode_name,
	})
