extends Node
## KampaiAudio v2 for Siam Voyage Chronicle (Godot 4.4.1).
## Procedural Thai-inspired pentatonic voyage BGM & maritime SFX — zero heavy binary assets.
## Syncs Master / SFX / BGM / MusicDuck buses from KampaiBridge v2.

const MIX_RATE: int = 22050

const SFX_THROTTLE_MS: Dictionary = {
	"dock": 120,
	"correct": 90,
	"wrong": 140,
	"coin": 60,
	"storm_hit": 200,
	"era_clear": 250,
}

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
		_maybe_resume_bgm()

var sfx_volume: float = 1.0:
	set(val):
		sfx_volume = clampf(val, 0.0, 1.0)
		_apply_bus_candidates([&"SFX"], sfx_enabled, sfx_volume)

var bgm_volume: float = 0.8:
	set(val):
		bgm_volume = clampf(val, 0.0, 1.0)
		_apply_bus_candidates([&"BGM", &"Music"], bgm_enabled, bgm_volume)
		_maybe_resume_bgm()

var _bgm_player: AudioStreamPlayer
var _sfx_players: Array[AudioStreamPlayer] = []
var _bgm_streams: Dictionary = {}
var _sfx_streams: Dictionary = {}
var _last_play_ms: Dictionary = {}
var _duck_tw: Tween
var _is_ducked: bool = false
var _batching_bus_sync: bool = false
var _sfx_idx: int = 0
var _current_theme: String = "river"
var _bgm_playing: bool = false

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_bgm_player = AudioStreamPlayer.new()
	_bgm_player.process_mode = Node.PROCESS_MODE_PAUSABLE
	_bgm_player.bus = &"MusicDuck" if AudioServer.get_bus_index(&"MusicDuck") >= 0 else &"BGM"
	_bgm_player.volume_db = -8.5
	add_child(_bgm_player)

	for _i: int in range(6):
		var p := AudioStreamPlayer.new()
		p.bus = &"SFX"
		p.volume_db = -4.0
		p.max_polyphony = 4
		add_child(p)
		_sfx_players.append(p)

	apply_all_buses()
	_build_all_streams()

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
	_maybe_resume_bgm()

func _maybe_resume_bgm() -> void:
	if _batching_bus_sync:
		return
	if bgm_enabled and bgm_volume > 0.001 and _bgm_playing and _bgm_player != null and _bgm_player.stream != null and not _bgm_player.playing:
		_bgm_player.play()

func _apply_bus_candidates(candidates: Array[StringName], enabled: bool, slider01: float) -> void:
	if _batching_bus_sync:
		return
	for bus_name: StringName in candidates:
		var idx: int = AudioServer.get_bus_index(bus_name)
		if idx >= 0:
			_apply_bus_index(idx, enabled, slider01)
			return

func _apply_bus_index(idx: int, enabled: bool, slider01: float) -> void:
	var gain: float = clampf(slider01, 0.0, 1.0)
	var should_mute: bool = (not enabled) or gain <= 0.001
	AudioServer.set_bus_mute(idx, should_mute)
	if not should_mute:
		AudioServer.set_bus_volume_linear(idx, gain * gain)

func play_varied(
	player: AudioStreamPlayer,
	stream: AudioStream = null,
	pitch_var: float = 0.05,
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

func _build_all_streams() -> void:
	_sfx_streams["dock"] = _synth_notes([[440.0, 0.06], [587.33, 0.14]], 0.30, "triangle")
	_sfx_streams["correct"] = _synth_notes([[587.33, 0.07], [659.25, 0.07], [880.0, 0.18]], 0.34, "triangle")
	_sfx_streams["wrong"] = _synth_notes([[293.66, 0.11], [220.0, 0.20]], 0.32, "sine")
	_sfx_streams["coin"] = _synth_notes([[880.0, 0.06], [1174.66, 0.14]], 0.28, "triangle")
	_sfx_streams["storm_hit"] = _synth_sweep(210.0, 82.0, 0.18, 0.36, "saw")
	_sfx_streams["era_clear"] = _synth_notes([
		[523.25, 0.10], [587.33, 0.10], [659.25, 0.10], [783.99, 0.14],
		[880.0, 0.12], [1046.5, 0.36]
	], 0.34, "triangle")
	_sfx_streams["game_over"] = _synth_notes([[440.0, 0.15], [392.0, 0.15], [329.63, 0.18], [261.63, 0.34]], 0.32, "triangle")

	# Pentatonic Thai-inspired gentle river/coastal loops (C-D-E-G-A)
	_bgm_streams["river"] = _synth_bgm_loop(0.19, [
		72, 74, 76, 79, 76, 74, 72, 0, 69, 72, 74, 76, 74, 72, 69, 0,
		72, 76, 79, 81, 79, 76, 74, 0, 76, 74, 72, 69, 72, 0, 0, 0
	], [
		48, 0, 0, 55, 48, 0, 0, 55, 45, 0, 0, 52, 45, 0, 0, 52,
		48, 0, 0, 55, 50, 0, 0, 57, 48, 0, 55, 0, 48, 0, 0, 0
	])
	_bgm_streams["history"] = _synth_bgm_loop(0.175, [
		74, 76, 79, 81, 79, 76, 74, 71, 69, 71, 74, 76, 74, 0, 69, 0,
		74, 79, 81, 83, 81, 79, 76, 74, 76, 74, 71, 69, 74, 0, 0, 0
	], [
		50, 0, 57, 0, 50, 0, 55, 0, 45, 0, 52, 0, 45, 0, 52, 0,
		50, 0, 57, 0, 52, 0, 59, 0, 50, 0, 57, 0, 50, 0, 0, 0
	])
	_bgm_streams["sufficiency"] = _synth_bgm_loop(0.18, [
		76, 79, 81, 84, 81, 79, 76, 0, 72, 74, 76, 79, 76, 74, 72, 0,
		76, 81, 84, 86, 84, 81, 79, 0, 79, 76, 74, 72, 76, 0, 0, 0
	], [
		48, 0, 55, 0, 52, 0, 55, 0, 45, 0, 52, 0, 48, 0, 52, 0,
		48, 0, 55, 0, 50, 0, 57, 0, 55, 0, 52, 0, 48, 0, 0, 0
	])

func _midi_to_hz(note: int) -> float:
	if note <= 0:
		return 0.0
	return 440.0 * pow(2.0, float(note - 69) / 12.0)

func _sample_wave(phase: float, wave: String) -> float:
	var p: float = phase - floorf(phase)
	if wave == "triangle":
		return 1.0 - 4.0 * absf(p - 0.5)
	if wave == "saw":
		return 2.0 * p - 1.0
	if wave == "sine":
		return sin(p * TAU)
	return 1.0 if p < 0.5 else -1.0

func _make_wav(samples: PackedFloat32Array, loop: bool) -> AudioStreamWAV:
	var n: int = samples.size()
	var bytes := PackedByteArray()
	bytes.resize(n * 2)
	for i: int in range(n):
		var v: int = clampi(int(samples[i] * 32767.0), -32768, 32767)
		bytes.encode_s16(i * 2, v)
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = MIX_RATE
	wav.stereo = false
	wav.data = bytes
	if loop:
		wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
		wav.loop_begin = 0
		wav.loop_end = n
	return wav

func _synth_sweep(f0: float, f1: float, dur: float, vol: float, wave: String) -> AudioStreamWAV:
	var n: int = maxi(1, int(dur * float(MIX_RATE)))
	var buf := PackedFloat32Array()
	buf.resize(n)
	var phase: float = 0.0
	for i: int in range(n):
		var t: float = float(i) / float(n)
		phase += lerpf(f0, f1, t) / float(MIX_RATE)
		var env: float = (1.0 - t) * minf(1.0, t * 20.0)
		buf[i] = _sample_wave(phase, wave) * vol * env
	return _make_wav(buf, false)

func _synth_notes(notes: Array, vol: float, wave: String) -> AudioStreamWAV:
	var total_dur: float = 0.0
	for item: Variant in notes:
		total_dur += float(item[1])
	var total_n: int = maxi(1, int(total_dur * float(MIX_RATE)))
	var buf := PackedFloat32Array()
	buf.resize(total_n)
	var cursor: int = 0
	var phase: float = 0.0
	for item: Variant in notes:
		var freq: float = float(item[0])
		var dur: float = float(item[1])
		var seg_n: int = int(dur * float(MIX_RATE))
		for j: int in range(seg_n):
			if cursor >= total_n:
				break
			var t: float = float(j) / float(maxi(1, seg_n))
			phase += freq / float(MIX_RATE)
			var env: float = (1.0 - t * 0.65) * minf(1.0, t * 24.0)
			buf[cursor] = _sample_wave(phase, wave) * vol * env
			cursor += 1
	return _make_wav(buf, false)

func _synth_bgm_loop(step_sec: float, lead: Array[int], bass: Array[int]) -> AudioStreamWAV:
	var steps: int = lead.size()
	var step_samples: int = int(step_sec * float(MIX_RATE))
	var total_n: int = steps * step_samples
	var buf := PackedFloat32Array()
	buf.resize(total_n)
	var p_lead: float = 0.0
	var p_bass: float = 0.0
	for s: int in range(steps):
		var f_lead: float = _midi_to_hz(lead[s])
		var f_bass: float = _midi_to_hz(bass[s])
		for j: int in range(step_samples):
			var idx: int = s * step_samples + j
			var t: float = float(j) / float(step_samples)
			var val: float = 0.0
			if f_lead > 0.0:
				p_lead += f_lead / float(MIX_RATE)
				var env_l: float = maxf(0.0, 1.0 - t * 0.85) * minf(1.0, t * 18.0)
				val += _sample_wave(p_lead, "triangle") * 0.22 * env_l
			if f_bass > 0.0:
				p_bass += f_bass / float(MIX_RATE)
				var env_b: float = maxf(0.0, 1.0 - t * 0.72) * minf(1.0, t * 16.0)
				val += _sample_wave(p_bass, "sine") * 0.24 * env_b
			buf[idx] = clampf(val, -0.92, 0.92)
	return _make_wav(buf, true)

func play_sfx(sfx_name: String, pitch_var: float = 0.05) -> void:
	if not _sfx_streams.has(sfx_name) or _sfx_players.is_empty():
		return
	var player: AudioStreamPlayer = _sfx_players[_sfx_idx]
	_sfx_idx = (_sfx_idx + 1) % _sfx_players.size()
	var min_gap: int = int(SFX_THROTTLE_MS.get(sfx_name, 0))
	play_varied(player, _sfx_streams[sfx_name] as AudioStream, pitch_var, 1.0, sfx_name, min_gap)

func start_bgm(theme_name: String) -> void:
	_current_theme = theme_name if _bgm_streams.has(theme_name) else "river"
	_bgm_playing = true
	var stream: AudioStreamWAV = _bgm_streams[_current_theme]
	if _bgm_player.stream != stream or not _bgm_player.playing:
		_bgm_player.stream = stream
		if bgm_enabled and bgm_volume > 0.001:
			_bgm_player.play()

func stop_bgm() -> void:
	_bgm_playing = false
	_bgm_player.stop()
