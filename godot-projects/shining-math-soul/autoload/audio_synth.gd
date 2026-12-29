extends Node
## Procedural 16-bit GBA Fantasy Audio Synthesizer for Shining Math Soul.
## Compliant with KampaiAudio _shared v2 contract:
## - PROCESS_MODE_PAUSABLE BGM player + _maybe_resume_bgm()
## - Squared perceptual gain (gain * gain)
## - play_varied() pitch jitter + SFX_THROTTLE_MS
## - set_music_duck() on MusicDuck bus

const SAMPLE_RATE: int = 22050
const SFX_THROTTLE_MS: int = 45

var sfx_enabled: bool = true:
	set(v):
		sfx_enabled = v
		_apply_bus_volumes()

var bgm_enabled: bool = true:
	set(v):
		bgm_enabled = v
		_apply_bus_volumes()
		_maybe_resume_bgm()

var sfx_volume: float = 0.85:
	set(v):
		sfx_volume = clampf(v, 0.0, 1.0)
		_apply_bus_volumes()

var bgm_volume: float = 0.55:
	set(v):
		bgm_volume = clampf(v, 0.0, 1.0)
		_apply_bus_volumes()
		_maybe_resume_bgm()

var _sfx_cache: Dictionary = {}
var _bgm_cache: Dictionary = {}
var _sfx_pool: Array[AudioStreamPlayer] = []
var _sfx_idx: int = 0
var _bgm_player: AudioStreamPlayer
var _current_bgm: String = ""
var _last_play_ms: Dictionary = {}
var _duck_tween: Tween
var _rng: RandomNumberGenerator = RandomNumberGenerator.new()

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_rng.randomize()
	for i: int in range(10):
		var p := AudioStreamPlayer.new()
		p.bus = "SFX"
		p.process_mode = Node.PROCESS_MODE_ALWAYS
		add_child(p)
		_sfx_pool.append(p)
	_bgm_player = AudioStreamPlayer.new()
	_bgm_player.bus = "Music"
	_bgm_player.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(_bgm_player)
	_build_all_sounds()
	_apply_bus_volumes()

func sync_from_bridge(p_sfx_on: bool, p_bgm_on: bool, p_sfx_vol: float, p_bgm_vol: float) -> void:
	sfx_enabled = p_sfx_on
	bgm_enabled = p_bgm_on
	sfx_volume = clampf(p_sfx_vol, 0.0, 1.0)
	bgm_volume = clampf(p_bgm_vol, 0.0, 1.0)
	_apply_bus_volumes()
	_maybe_resume_bgm()

func _maybe_resume_bgm() -> void:
	if _bgm_player == null:
		return
	if not bgm_enabled or bgm_volume <= 0.001:
		if _bgm_player.playing:
			_bgm_player.stop()
		return
	if not _current_bgm.is_empty() and _bgm_cache.has(_current_bgm) and not _bgm_player.playing:
		_bgm_player.stream = _bgm_cache[_current_bgm]
		_bgm_player.play()

func _apply_bus_volumes() -> void:
	var sfx_bus: int = AudioServer.get_bus_index("SFX")
	if sfx_bus >= 0:
		var g: float = sfx_volume if sfx_enabled else 0.0
		AudioServer.set_bus_mute(sfx_bus, g <= 0.001)
		AudioServer.set_bus_volume_db(sfx_bus, linear_to_db(maxf(0.0001, g * g)))
	var mus_bus: int = AudioServer.get_bus_index("Music")
	if mus_bus >= 0:
		var g2: float = bgm_volume if bgm_enabled else 0.0
		AudioServer.set_bus_mute(mus_bus, g2 <= 0.001)
		AudioServer.set_bus_volume_db(mus_bus, linear_to_db(maxf(0.0001, g2 * g2)))

func set_music_duck(active: bool, duck_db: float = -10.0) -> void:
	var duck_bus: int = AudioServer.get_bus_index("MusicDuck")
	if duck_bus < 0:
		return
	if _duck_tween and _duck_tween.is_valid():
		_duck_tween.kill()
	var target: float = duck_db if active else 0.0
	AudioServer.set_bus_volume_db(duck_bus, target)

func play(sfx_name: String, vol_db: float = 0.0, pitch: float = 1.0) -> void:
	if not sfx_enabled or sfx_volume <= 0.001 or not _sfx_cache.has(sfx_name):
		return
	var now: int = Time.get_ticks_msec()
	if int(_last_play_ms.get(sfx_name, 0)) + SFX_THROTTLE_MS > now:
		return
	_last_play_ms[sfx_name] = now
	var p: AudioStreamPlayer = _sfx_pool[_sfx_idx % _sfx_pool.size()]
	_sfx_idx += 1
	p.stream = _sfx_cache[sfx_name]
	p.volume_db = vol_db
	p.pitch_scale = clampf(pitch, 0.55, 1.85)
	p.play()

func play_varied(sfx_name: String, vol_db: float = 0.0, jitter: float = 0.08) -> void:
	play(sfx_name, vol_db, 1.0 + _rng.randf_range(-jitter, jitter))

func play_bgm(track: String) -> void:
	_current_bgm = track
	if not bgm_enabled or bgm_volume <= 0.001:
		return
	if not _bgm_cache.has(track):
		track = "dungeon"
	if _bgm_player.stream != _bgm_cache[track] or not _bgm_player.playing:
		_bgm_player.stream = _bgm_cache[track]
		_bgm_player.play()

func stop_bgm() -> void:
	_current_bgm = ""
	if _bgm_player and _bgm_player.playing:
		_bgm_player.stop()

func _make_pcm(samples: PackedFloat32Array, loop: bool = false) -> AudioStreamWAV:
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = SAMPLE_RATE
	wav.stereo = false
	var bytes := PackedByteArray()
	bytes.resize(samples.size() * 2)
	for i: int in range(samples.size()):
		var v: int = clampi(int(round(samples[i] * 32767.0)), -32767, 32767)
		bytes[i * 2] = v & 0xFF
		bytes[i * 2 + 1] = (v >> 8) & 0xFF
	wav.data = bytes
	if loop:
		wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
		wav.loop_end = samples.size()
	return wav

func _synth_tone(dur: float, f0: float, f1: float, wave: String = "square", vol: float = 0.32) -> AudioStreamWAV:
	var n: int = int(dur * SAMPLE_RATE)
	var buf := PackedFloat32Array()
	buf.resize(n)
	var ph: float = 0.0
	for i: int in range(n):
		var t: float = float(i) / float(max(1, n))
		var freq: float = lerpf(f0, f1, t)
		ph += TAU * freq / float(SAMPLE_RATE)
		var env: float = minf(1.0, t * 22.0) * pow(1.0 - t, 1.35)
		var s: float = 0.0
		match wave:
			"square": s = 1.0 if sin(ph) >= 0.0 else -1.0
			"tri": s = asin(sin(ph)) * (2.0 / PI)
			"noise": s = _rng.randf_range(-1.0, 1.0)
			_: s = sin(ph)
		buf[i] = s * env * vol
	return _make_pcm(buf, false)

func _synth_arpeggio(notes: Array, step_dur: float, wave: String = "square", vol: float = 0.28) -> AudioStreamWAV:
	var step_n: int = int(step_dur * SAMPLE_RATE)
	var total: int = step_n * notes.size()
	var buf := PackedFloat32Array()
	buf.resize(total)
	var ph: float = 0.0
	for idx: int in range(notes.size()):
		var freq: float = float(notes[idx])
		for j: int in range(step_n):
			var t: float = float(j) / float(max(1, step_n))
			ph += TAU * freq / float(SAMPLE_RATE)
			var env: float = minf(1.0, t * 18.0) * (1.0 - t * 0.65)
			var s: float = (1.0 if sin(ph) >= 0.0 else -1.0) if wave == "square" else sin(ph)
			buf[idx * step_n + j] = s * env * vol
	return _make_pcm(buf, false)

func _synth_bgm_loop(melody: Array, bass: Array, bpm: float) -> AudioStreamWAV:
	var step_sec: float = 60.0 / bpm / 2.0
	var step_n: int = int(step_sec * SAMPLE_RATE)
	var steps: int = melody.size()
	var buf := PackedFloat32Array()
	buf.resize(step_n * steps)
	var ph_m: float = 0.0
	var ph_b: float = 0.0
	for st: int in range(steps):
		var fm: float = float(melody[st])
		var fb: float = float(bass[st % bass.size()])
		for j: int in range(step_n):
			var t: float = float(j) / float(max(1, step_n))
			var env: float = minf(1.0, t * 14.0) * (1.0 - t * 0.45)
			var sm: float = 0.0
			if fm > 10.0:
				ph_m += TAU * fm / float(SAMPLE_RATE)
				sm = (1.0 if sin(ph_m) >= 0.0 else -1.0) * 0.10 * env
			var sb: float = 0.0
			if fb > 10.0:
				ph_b += TAU * fb / float(SAMPLE_RATE)
				sb = asin(sin(ph_b)) * (2.0 / PI) * 0.12 * (1.0 - t * 0.25)
			buf[st * step_n + j] = sm + sb
	return _make_pcm(buf, true)

func _build_all_sounds() -> void:
	_sfx_cache["hit"] = _synth_tone(0.08, 220.0, 95.0, "noise", 0.28)
	_sfx_cache["slash"] = _synth_tone(0.11, 560.0, 180.0, "square", 0.24)
	_sfx_cache["shoot"] = _synth_tone(0.09, 760.0, 340.0, "tri", 0.24)
	_sfx_cache["dash"] = _synth_tone(0.13, 320.0, 880.0, "sine", 0.25)
	_sfx_cache["charge_tick"] = _synth_tone(0.07, 420.0, 620.0, "sine", 0.22)
	_sfx_cache["charge_lv1"] = _synth_arpeggio([440.0, 587.0], 0.06, "tri", 0.26)
	_sfx_cache["charge_lv2"] = _synth_arpeggio([523.0, 659.0, 784.0], 0.06, "square", 0.26)
	_sfx_cache["charge_lv3"] = _synth_arpeggio([587.0, 740.0, 880.0, 1175.0], 0.055, "square", 0.30)
	_sfx_cache["soul_burst"] = _synth_arpeggio([330.0, 440.0, 659.0, 880.0, 1318.0], 0.065, "square", 0.34)
	_sfx_cache["barrel_smash"] = _synth_tone(0.14, 190.0, 60.0, "noise", 0.32)
	_sfx_cache["card_drop"] = _synth_arpeggio([784.0, 988.0, 1175.0, 1568.0], 0.06, "sine", 0.28)
	_sfx_cache["appraise"] = _synth_arpeggio([523.0, 659.0, 784.0, 1046.0], 0.065, "sine", 0.30)
	_sfx_cache["forge_clang"] = _synth_arpeggio([880.0, 1320.0, 990.0], 0.07, "tri", 0.32)
	_sfx_cache["warp_gate"] = _synth_tone(0.28, 280.0, 1120.0, "sine", 0.28)
	_sfx_cache["correct"] = _synth_arpeggio([523.0, 659.0, 784.0], 0.065, "sine", 0.28)
	_sfx_cache["wrong"] = _synth_arpeggio([240.0, 185.0], 0.11, "square", 0.26)
	_sfx_cache["curse_trigger"] = _synth_arpeggio([210.0, 175.0, 130.0], 0.09, "square", 0.28)
	_sfx_cache["curse_clear"] = _synth_arpeggio([440.0, 554.0, 659.0, 880.0], 0.06, "sine", 0.28)
	_sfx_cache["clock_tick"] = _synth_tone(0.05, 980.0, 860.0, "square", 0.22)
	_sfx_cache["skill_drop"] = _synth_arpeggio([494.0, 659.0, 988.0], 0.06, "sine", 0.26)
	_sfx_cache["pickup"] = _synth_tone(0.08, 660.0, 990.0, "sine", 0.22)
	_sfx_cache["boss_roar"] = _synth_tone(0.35, 160.0, 55.0, "square", 0.34)
	_sfx_cache["victory"] = _synth_arpeggio([523.0, 659.0, 784.0, 1046.0, 1318.0], 0.09, "square", 0.28)
	_sfx_cache["gameover"] = _synth_arpeggio([392.0, 349.0, 330.0, 262.0], 0.13, "tri", 0.28)

	_bgm_cache["dungeon"] = _synth_bgm_loop(
		[330.0, 392.0, 440.0, 494.0, 523.0, 494.0, 440.0, 392.0, 330.0, 0.0, 392.0, 440.0, 587.0, 523.0, 494.0, 440.0],
		[110.0, 110.0, 130.8, 130.8, 146.8, 146.8, 164.8, 164.8], 138.0
	)
	_bgm_cache["colosseum"] = _synth_bgm_loop(
		[440.0, 440.0, 523.0, 587.0, 659.0, 587.0, 523.0, 440.0, 392.0, 440.0, 494.0, 587.0, 659.0, 784.0, 659.0, 587.0],
		[146.8, 146.8, 164.8, 164.8, 174.6, 174.6, 196.0, 164.8], 152.0
	)
	_bgm_cache["boss"] = _synth_bgm_loop(
		[220.0, 262.0, 330.0, 311.0, 294.0, 330.0, 440.0, 392.0, 330.0, 294.0, 262.0, 294.0, 330.0, 392.0, 440.0, 330.0],
		[98.0, 98.0, 110.0, 110.0, 123.5, 110.0, 98.0, 82.4], 162.0
	)
