extends Node
## Shared Kampai School audio helper for Godot 4.4.1.
## Standardizes Master / SFX / BGM (with Music bus fallback for legacy layouts)
## gain and mute sync from KampaiBridge, plus pitch-varied throttled SFX playback.

var master_enabled: bool = true:
	set(val):
		master_enabled = val
		_apply_bus_candidates([&"Master"], master_enabled, master_volume)

var master_volume: float = 1.0:
	set(val):
		master_volume = clampf(val, 0.0, 1.0)
		_apply_bus_candidates([&"Master"], master_enabled, master_volume)

var sfx_enabled: bool = true:
	set(val):
		sfx_enabled = val
		_apply_bus_candidates([&"SFX"], sfx_enabled, sfx_volume)

var bgm_enabled: bool = true:
	set(val):
		bgm_enabled = val
		_apply_bus_candidates([&"BGM", &"Music"], bgm_enabled, bgm_volume)

var sfx_volume: float = 1.0:
	set(val):
		sfx_volume = clampf(val, 0.0, 1.0)
		_apply_bus_candidates([&"SFX"], sfx_enabled, sfx_volume)

var bgm_volume: float = 0.8:
	set(val):
		bgm_volume = clampf(val, 0.0, 1.0)
		_apply_bus_candidates([&"BGM", &"Music"], bgm_enabled, bgm_volume)

var _last_play_ms: Dictionary = {}
var _duck_tw: Tween
var _is_ducked: bool = false
var _batching_bus_sync: bool = false

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	apply_all_buses()

func apply_all_buses() -> void:
	_apply_bus_candidates([&"Master"], master_enabled, master_volume)
	_apply_bus_candidates([&"SFX"], sfx_enabled, sfx_volume)
	_apply_bus_candidates([&"BGM", &"Music"], bgm_enabled, bgm_volume)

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

func sync_from_bridge(state: Dictionary) -> void:
	_batching_bus_sync = true
	master_enabled = _get_bool(state, "masterOn", master_enabled)
	master_volume = _get_float(state, "masterVol", master_volume)
	sfx_enabled = _get_bool(state, "sfxOn", sfx_enabled)
	bgm_enabled = _get_bool(state, "bgmOn", bgm_enabled)
	sfx_volume = _get_float(state, "sfxVol", sfx_volume)
	bgm_volume = _get_float(state, "bgmVol", bgm_volume)
	_batching_bus_sync = false
	apply_all_buses()

func _apply_bus_candidates(candidates: Array[StringName], enabled: bool, slider01: float) -> void:
	if _batching_bus_sync:
		return
	for bus_name: StringName in candidates:
		var idx: int = AudioServer.get_bus_index(bus_name)
		if idx >= 0:
			_apply_bus_index(idx, enabled, slider01)
			return

# Perceptual squared gain curve + explicit mute at 0
func _apply_bus_index(idx: int, enabled: bool, slider01: float) -> void:
	var gain: float = clampf(slider01, 0.0, 1.0)
	var should_mute: bool = (not enabled) or gain <= 0.001
	AudioServer.set_bus_mute(idx, should_mute)
	if not should_mute:
		AudioServer.set_bus_volume_linear(idx, gain * gain)

func play_varied(
	player: AudioStreamPlayer,
	stream: AudioStream = null,
	pitch_var: float = 0.06,
	base_pitch: float = 1.0,
	throttle_key: String = "",
	min_gap_ms: int = 0
) -> bool:
	if not is_instance_valid(player):
		return false
	if not master_enabled or not sfx_enabled or sfx_volume <= 0.001 or master_volume <= 0.001:
		return false
	if not throttle_key.is_empty() and min_gap_ms > 0:
		var now_ms: int = Time.get_ticks_msec()
		if now_ms - int(_last_play_ms.get(throttle_key, -9999)) < min_gap_ms:
			return false
		_last_play_ms[throttle_key] = now_ms
	if stream != null:
		player.stream = stream
	if player.stream == null:
		return false
	if player.stream is AudioStreamRandomizer:
		player.pitch_scale = base_pitch
	else:
		var spread: float = maxf(0.0, pitch_var)
		player.pitch_scale = maxf(0.05, base_pitch * randf_range(1.0 - spread, 1.0 + spread))
	player.play()
	return true

func set_music_duck(active: bool, dip_db: float = -8.5, dur: float = 0.25) -> void:
	if _is_ducked == active:
		return
	var idx: int = AudioServer.get_bus_index(&"MusicDuck")
	if idx < 0:
		return
	_is_ducked = active
	if _duck_tw and _duck_tw.is_valid():
		_duck_tw.kill()
	var from_db: float = AudioServer.get_bus_volume_db(idx)
	var to_db: float = dip_db if active else 0.0
	_duck_tw = create_tween()
	_duck_tw.tween_method(
		func(db: float) -> void: AudioServer.set_bus_volume_db(idx, db),
		from_db,
		to_db,
		maxf(0.01, dur)
	)
