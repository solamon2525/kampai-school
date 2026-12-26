extends Node
## Kampai School Audio v2 for Eco Tower Defense (Godot 4.4.1).
## Zero binary audio bloat: procedural synthesized eco-strategy BGM loops & SFX.
## Matches _shared/kampai_audio.gd with Master/SFX/BGM/MusicDuck buses,
## pausable _bgm_player, and _maybe_resume_bgm() recovery.

const MIX_RATE: int = 22050

const SFX_THROTTLE_MS: Dictionary = {
	"shoot_leaf": 95,
	"shoot_solar": 130,
	"shoot_wind": 120,
	"compost": 140,
	"enemy_pop": 70,
	"build": 110,
	"correct": 80,
	"wrong": 140,
	"leak": 180,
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
var _current_theme: String = "forest"
var _bgm_playing: bool = false

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_bgm_player = AudioStreamPlayer.new()
	_bgm_player.process_mode = Node.PROCESS_MODE_PAUSABLE
	_bgm_player.bus = &"BGM"
	_bgm_player.volume_db = -9.0
	add_child(_bgm_player)

	for _i: int in range(6):
		var p := AudioStreamPlayer.new()
		p.bus = &"SFX"
		p.volume_db = -4.5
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

func play_sfx(sfx_name: String, pitch_var: float = 0.05) -> void:
	if not _sfx_streams.has(sfx_name) or _sfx_players.is_empty():
		return
	var player: AudioStreamPlayer = _sfx_players[_sfx_idx]
	_sfx_idx = (_sfx_idx + 1) % _sfx_players.size()
	var min_gap: int = int(SFX_THROTTLE_MS.get(sfx_name, 0))
	play_varied(player, _sfx_streams[sfx_name] as AudioStream, pitch_var, 1.0, sfx_name, min_gap)

func start_bgm(theme_name: String = "forest") -> void:
	_current_theme = theme_name if _bgm_streams.has(theme_name) else "forest"
	_bgm_playing = true
	var stream: AudioStreamWAV = _bgm_streams[_current_theme]
	if _bgm_player.stream != stream or not _bgm_player.playing:
		_bgm_player.stream = stream
		if bgm_enabled and bgm_volume > 0.001:
			_bgm_player.play()

func stop_bgm() -> void:
	_bgm_playing = false
	if _bgm_player != null:
		_bgm_player.stop()

func _build_all_streams() -> void:
	_sfx_streams["shoot_leaf"] = _synth_sweep(520.0, 280.0, 0.075, 0.24, "triangle")
	_sfx_streams["shoot_solar"] = _synth_sweep(880.0, 440.0, 0.11, 0.28, "pulse25")
	_sfx_streams["shoot_wind"] = _synth_sweep(340.0, 620.0, 0.095, 0.24, "triangle")
	_sfx_streams["compost"] = _synth_sweep(210.0, 140.0, 0.10, 0.26, "triangle")
	_sfx_streams["enemy_pop"] = _synth_sweep(420.0, 110.0, 0.08, 0.28, "square")
	_sfx_streams["build"] = _synth_notes([[392.0, 0.05], [523.25, 0.06], [659.25, 0.12]], 0.34, "triangle")
	_sfx_streams["correct"] = _synth_notes([[523.25, 0.06], [659.25, 0.06], [783.99, 0.08], [1046.5, 0.20]], 0.34, "triangle")
	_sfx_streams["wrong"] = _synth_notes([[277.18, 0.10], [220.0, 0.18]], 0.32, "square")
	_sfx_streams["leak"] = _synth_sweep(240.0, 75.0, 0.22, 0.36, "square")
	_sfx_streams["wave_start"] = _synth_notes([[392.0, 0.08], [523.25, 0.08], [783.99, 0.20]], 0.32, "pulse25")
	_sfx_streams["victory"] = _synth_notes([
		[523.25, 0.09], [659.25, 0.09], [783.99, 0.09],
		[1046.5, 0.14], [1318.51, 0.32]
	], 0.34, "triangle")
	_sfx_streams["game_over"] = _synth_notes([
		[392.0, 0.14], [329.63, 0.14], [293.66, 0.16], [261.63, 0.34]
	], 0.32, "triangle")

	# Procedural Eco Biome BGM loops (G major / F major / C bright)
	_bgm_streams["forest"] = _synth_bgm_loop(0.185, [
		67, 71, 74, 0, 76, 74, 71, 0, 67, 69, 71, 74, 79, 0, 74, 0,
		72, 71, 69, 0, 67, 69, 71, 0, 69, 67, 66, 0, 67, 0, 0, 0
	], [
		43, 0, 50, 0, 48, 0, 55, 0, 43, 0, 50, 0, 43, 0, 50, 0,
		48, 0, 55, 0, 43, 0, 50, 0, 50, 0, 45, 0, 43, 0, 50, 0
	])
	_bgm_streams["river"] = _synth_bgm_loop(0.17, [
		65, 69, 72, 74, 72, 69, 65, 0, 67, 70, 74, 77, 74, 70, 67, 0,
		69, 72, 76, 0, 74, 72, 70, 0, 69, 67, 65, 0, 67, 0, 65, 0
	], [
		41, 0, 48, 0, 41, 0, 48, 0, 43, 0, 50, 0, 43, 0, 50, 0,
		45, 0, 52, 0, 46, 0, 53, 0, 48, 0, 43, 0, 41, 0, 48, 0
	])
	_bgm_streams["solar"] = _synth_bgm_loop(0.145, [
		72, 0, 76, 79, 81, 0, 79, 76, 74, 0, 77, 81, 79, 0, 76, 74,
		72, 74, 76, 79, 84, 0, 79, 76, 74, 0, 72, 71, 72, 0, 0, 0
	], [
		48, 0, 55, 0, 48, 0, 55, 0, 43, 0, 50, 0, 45, 0, 52, 0,
		48, 0, 55, 0, 41, 0, 48, 0, 43, 0, 50, 0, 48, 0, 55, 0
	])

func _midi_to_hz(note: int) -> float:
	if note <= 0:
		return 0.0
	return 440.0 * pow(2.0, float(note - 69) / 12.0)

func _sample_wave(phase: float, wave: String) -> float:
	var p: float = phase - floorf(phase)
	if wave == "triangle":
		return 1.0 - 4.0 * absf(p - 0.5)
	if wave == "pulse25":
		return 1.0 if p < 0.25 else -1.0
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
		var freq: float = lerpf(f0, f1, t)
		phase += freq / float(MIX_RATE)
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
			var env: float = (1.0 - t * 0.72) * minf(1.0, t * 25.0)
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
	var noise_state: int = 817263541

	for s: int in range(steps):
		var f_lead: float = _midi_to_hz(lead[s])
		var f_bass: float = _midi_to_hz(bass[s])
		var is_hat: bool = (s % 4) == 0
		for j: int in range(step_samples):
			var idx: int = s * step_samples + j
			var t: float = float(j) / float(step_samples)
			var val: float = 0.0
			if f_lead > 0.0:
				p_lead += f_lead / float(MIX_RATE)
				var env_l: float = maxf(0.0, 1.0 - t * 1.15) * minf(1.0, t * 28.0)
				val += _sample_wave(p_lead, "triangle") * 0.18 * env_l
			if f_bass > 0.0:
				p_bass += f_bass / float(MIX_RATE)
				var env_b: float = maxf(0.0, 1.0 - t * 0.9) * minf(1.0, t * 22.0)
				val += _sample_wave(p_bass, "pulse25") * 0.10 * env_b
			if is_hat and t < 0.16:
				noise_state ^= (noise_state << 13) & 0x7FFFFFFF
				noise_state ^= (noise_state >> 17)
				noise_state ^= (noise_state << 5) & 0x7FFFFFFF
				var rnd: float = float(noise_state & 0xFFFF) / 32768.0 - 1.0
				val += rnd * 0.03 * (1.0 - t / 0.16)
			buf[idx] = clampf(val, -0.95, 0.95)
	return _make_wav(buf, true)
