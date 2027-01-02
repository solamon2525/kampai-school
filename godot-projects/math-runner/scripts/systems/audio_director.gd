class_name AudioDirector
extends Node
## Procedural Hi-bit Musical AudioDirector for Math Runner.
## Synthesizes & caches 6 Biome BGM loops + Boss Theme + Fever shimmer layer,
## plus 16 pitch-varied throttled SFX routed strictly through default_bus_layout.tres:
##   Music & Ambience -> MusicDuck -> Master
##   SFX & UI -> Master

const SAMPLE_RATE: int = 11025
const BGM_IDS: Array[String] = [
	"windmill_meadow",
	"luminous_mushroom",
	"sun_pyramid",
	"crystal_glacier",
	"molten_caldera",
	"starlight_cosmos",
	"boss_theme",
]
const SFX_IDS: Array[String] = [
	"lane_whoosh",
	"jump",
	"land",
	"fast_fall",
	"slide",
	"dash",
	"coin",
	"answer_ok",
	"answer_wrong",
	"boss_warn",
	"boss_hit",
	"boss_defeat",
	"shield_break",
	"powerup",
	"fever",
	"ui_click",
]

# Pentatonic upward pitch multipliers for combo-scaling answer_ok SFX
const PENTATONIC_STEPS: Array[float] = [1.0, 1.1225, 1.2599, 1.4983, 1.6818, 2.0]

# Musical note tables (Hz) per biome — distinct bright/mystic/heroic moods!
const BGM_SPECS: Dictionary = {
	"windmill_meadow": {"bpm": 124.0, "wave": "tri", "melody": [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 783.99, 880.0], "bass": [130.81, 130.81, 196.0, 146.83]},
	"luminous_mushroom": {"bpm": 112.0, "wave": "sine", "melody": [440.0, 523.25, 659.25, 587.33, 523.25, 659.25, 783.99, 659.25], "bass": [110.0, 130.81, 146.83, 130.81]},
	"sun_pyramid": {"bpm": 120.0, "wave": "pulse", "melody": [440.0, 466.16, 554.37, 587.33, 659.25, 587.33, 554.37, 466.16], "bass": [146.83, 146.83, 110.0, 146.83]},
	"crystal_glacier": {"bpm": 116.0, "wave": "bell", "melody": [659.25, 783.99, 987.77, 783.99, 659.25, 880.0, 1046.5, 880.0], "bass": [164.81, 196.0, 130.81, 164.81]},
	"molten_caldera": {"bpm": 134.0, "wave": "saw", "melody": [329.63, 392.0, 493.88, 392.0, 349.23, 440.0, 523.25, 440.0], "bass": [82.41, 82.41, 98.0, 87.31]},
	"starlight_cosmos": {"bpm": 128.0, "wave": "bell", "melody": [587.33, 739.99, 880.0, 1174.66, 987.77, 880.0, 739.99, 659.25], "bass": [146.83, 110.0, 123.47, 98.0]},
	"boss_theme": {"bpm": 144.0, "wave": "saw", "melody": [293.66, 349.23, 440.0, 415.30, 349.23, 466.16, 440.0, 349.23], "bass": [73.42, 73.42, 87.31, 110.0]},
}

var _bgm_player: AudioStreamPlayer = null
var _fever_player: AudioStreamPlayer = null
var _sfx_players: Array[AudioStreamPlayer] = []
var _ui_player: AudioStreamPlayer = null
var _sfx_cursor: int = 0

var _bgm_cache: Dictionary = {}
var _sfx_cache: Dictionary = {}
var _loaded_wav_sfx_count: int = 0
var _fever_stream: AudioStreamWAV = null
var _current_bgm_id: String = ""
var _fever_active: bool = false
var _duck_timer: float = 0.0
var _duck_active: bool = false

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_setup_players()
	_synthesize_sfx_bank()
	_fever_stream = _synthesize_fever_shimmer()

func _setup_players() -> void:
	if _bgm_player != null:
		return
	_bgm_player = AudioStreamPlayer.new()
	_bgm_player.name = "BGMPlayer"
	_bgm_player.bus = &"Music"
	_bgm_player.volume_db = -8.0
	add_child(_bgm_player)

	_fever_player = AudioStreamPlayer.new()
	_fever_player.name = "FeverShimmerPlayer"
	_fever_player.bus = &"Music"
	_fever_player.volume_db = -6.0
	add_child(_fever_player)

	_ui_player = AudioStreamPlayer.new()
	_ui_player.name = "UIPlayer"
	_ui_player.bus = &"UI"
	_ui_player.volume_db = -4.0
	add_child(_ui_player)

	for i: int in range(6):
		var p := AudioStreamPlayer.new()
		p.name = "SFXPlayer_%d" % i
		p.bus = &"SFX"
		p.volume_db = -3.0
		add_child(p)
		_sfx_players.append(p)

func _process(delta: float) -> void:
	if _duck_timer > 0.0:
		_duck_timer = maxf(0.0, _duck_timer - delta)
		if _duck_timer <= 0.0 and _duck_active:
			_duck_active = false
			var ka: Node = get_node_or_null("/root/KampaiAudio")
			if ka != null:
				ka.call("set_music_duck", false, -8.5, 0.30)

func get_registered_bgm_ids() -> Array:
	return BGM_IDS.duplicate()

func get_registered_sfx_ids() -> Array:
	return SFX_IDS.duplicate()

func get_loaded_wav_sfx_count() -> int:
	return _loaded_wav_sfx_count

func get_current_bgm_id() -> String:
	return _current_bgm_id

func get_fever_player() -> AudioStreamPlayer:
	return _fever_player

func get_audio_players() -> Array[AudioStreamPlayer]:
	var out: Array[AudioStreamPlayer] = []
	if _bgm_player != null:
		out.append(_bgm_player)
	if _fever_player != null:
		out.append(_fever_player)
	if _ui_player != null:
		out.append(_ui_player)
	for p: AudioStreamPlayer in _sfx_players:
		if p != null:
			out.append(p)
	return out

func is_fever_layer_active() -> bool:
	return _fever_active

func is_ducked() -> bool:
	return _duck_active

func play_biome_bgm(biome_id: String) -> void:
	var target: String = biome_id if BGM_SPECS.has(biome_id) else "windmill_meadow"
	_play_bgm_id(target)

func play_boss_bgm() -> void:
	_play_bgm_id("boss_theme")

func _play_bgm_id(bgm_id: String) -> void:
	_setup_players()
	if _current_bgm_id == bgm_id and _bgm_player.playing:
		return
	_current_bgm_id = bgm_id
	var wav: AudioStreamWAV = _get_or_synth_bgm(bgm_id)
	_bgm_player.stream = wav
	var ka: Node = get_node_or_null("/root/KampaiAudio")
	if ka == null or (bool(ka.get("master_enabled")) and bool(ka.get("bgm_enabled"))):
		_bgm_player.play()

func _exit_tree() -> void:
	stop_all()
	_bgm_cache.clear()
	_sfx_cache.clear()
	_fever_stream = null

func stop_all() -> void:
	stop_bgm()
	if _ui_player != null:
		_ui_player.stop()
		_ui_player.stream = null
	for p: AudioStreamPlayer in _sfx_players:
		if p != null:
			p.stop()
			p.stream = null
	if _bgm_player != null:
		_bgm_player.stream = null
	if _fever_player != null:
		_fever_player.stream = null

func stop_bgm() -> void:
	_current_bgm_id = ""
	if _bgm_player != null:
		_bgm_player.stop()
	if _fever_player != null:
		_fever_player.stop()
	_fever_active = false

func set_fever_intensity(active: bool) -> void:
	_setup_players()
	if _fever_active == active:
		return
	_fever_active = active
	if _fever_stream == null:
		_fever_stream = _synthesize_fever_shimmer()
	if active:
		_fever_player.stream = _fever_stream
		var ka: Node = get_node_or_null("/root/KampaiAudio")
		if ka == null or (bool(ka.get("master_enabled")) and bool(ka.get("bgm_enabled"))):
			_fever_player.play()
	else:
		_fever_player.stop()

func duck_for_event(duration_sec: float = 1.6, dip_db: float = -8.5) -> void:
	_duck_active = true
	_duck_timer = maxf(_duck_timer, maxf(0.1, duration_sec))
	var ka: Node = get_node_or_null("/root/KampaiAudio")
	if ka != null:
		ka.call("set_music_duck", true, dip_db, 0.18)

func clear_duck() -> void:
	_duck_timer = 0.0
	if _duck_active:
		_duck_active = false
		var ka: Node = get_node_or_null("/root/KampaiAudio")
		if ka != null:
			ka.call("set_music_duck", false, -8.5, 0.25)

func play_sfx(key: String, pitch_override: float = 1.0, combo_streak: int = 0) -> bool:
	_setup_players()
	if not _sfx_cache.has(key):
		return false
	var stream: AudioStreamWAV = _sfx_cache[key] as AudioStreamWAV
	if stream == null:
		return false
	var ka: Node = get_node_or_null("/root/KampaiAudio")
	var player: AudioStreamPlayer = _ui_player if key == "ui_click" else _next_sfx_player()
	var base_pitch: float = pitch_override
	if key == "answer_ok" and combo_streak > 0:
		base_pitch *= PENTATONIC_STEPS[mini(combo_streak, PENTATONIC_STEPS.size() - 1)]
	var min_gap: int = 45 if key == "coin" else 30
	if ka != null and ka.has_method("play_varied"):
		return bool(ka.call("play_varied", player, stream, 0.05, base_pitch, key, min_gap))
	player.stream = stream
	player.pitch_scale = maxf(0.25, base_pitch)
	player.play()
	return true

func _next_sfx_player() -> AudioStreamPlayer:
	var p: AudioStreamPlayer = _sfx_players[_sfx_cursor % _sfx_players.size()]
	_sfx_cursor += 1
	return p

func _get_or_synth_bgm(bgm_id: String) -> AudioStreamWAV:
	if _bgm_cache.has(bgm_id):
		return _bgm_cache[bgm_id] as AudioStreamWAV
	var spec: Dictionary = BGM_SPECS.get(bgm_id, BGM_SPECS["windmill_meadow"]) as Dictionary
	var wav: AudioStreamWAV = _synthesize_bgm_loop(spec)
	_bgm_cache[bgm_id] = wav
	return wav

func _osc(wave: String, phase: float) -> float:
	var p: float = fposmod(phase, TAU)
	match wave:
		"sine":
			return sin(p)
		"tri":
			var t: float = p / TAU
			return 4.0 * absf(t - 0.5) - 1.0
		"pulse":
			return 0.65 if p < (TAU * 0.30) else -0.65
		"saw":
			return ((p / TAU) * 2.0 - 1.0) * 0.62
		"bell":
			return sin(p) * 0.7 + sin(p * 2.0) * 0.3
		_:
			return sin(p)

func _make_wav_16bit(samples: PackedByteArray, looping: bool) -> AudioStreamWAV:
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = SAMPLE_RATE
	wav.stereo = false
	wav.data = samples
	if looping:
		wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
		wav.loop_begin = 0
		wav.loop_end = int(samples.size() / 2)
	return wav

func _write_i16(buf: PackedByteArray, idx: int, val: float) -> void:
	var v: int = clampi(int(round(clampf(val, -0.95, 0.95) * 32767.0)), -32767, 32767)
	buf[idx * 2] = v & 0xFF
	buf[idx * 2 + 1] = (v >> 8) & 0xFF

func _synthesize_bgm_loop(spec: Dictionary) -> AudioStreamWAV:
	var bpm: float = float(spec.get("bpm", 120.0))
	var wave: String = str(spec.get("wave", "tri"))
	var melody: Array = spec.get("melody", [523.25, 659.25]) as Array
	var bass: Array = spec.get("bass", [130.81, 196.0]) as Array
	var step_sec: float = 60.0 / bpm * 0.5  # eighth-note steps
	var total_sec: float = step_sec * float(melody.size())
	var total_samples: int = maxi(256, int(round(total_sec * float(SAMPLE_RATE))))
	var buf := PackedByteArray()
	buf.resize(total_samples * 2)
	var mel_phase: float = 0.0
	var bass_phase: float = 0.0
	var step_len: float = float(total_samples) / float(melody.size())

	for i: int in range(total_samples):
		var m_idx: int = mini(melody.size() - 1, int(float(i) / step_len))
		var b_idx: int = mini(bass.size() - 1, int(m_idx / 2))
		var local_t: float = fposmod(float(i), step_len) / maxf(1.0, step_len)
		var mel_env: float = clampf(local_t * 14.0, 0.0, 1.0) * pow(1.0 - local_t, 0.65)
		var bass_env: float = 0.65 + 0.35 * (1.0 - local_t)
		mel_phase += TAU * float(melody[m_idx]) / float(SAMPLE_RATE)
		bass_phase += TAU * float(bass[b_idx]) / float(SAMPLE_RATE)
		# Crisp loop edge taper prevents clicks
		var edge: float = 1.0
		if i < 48:
			edge = float(i) / 48.0
		elif i > total_samples - 48:
			edge = float(total_samples - i) / 48.0
		var sample: float = (_osc(wave, mel_phase) * 0.36 * mel_env + _osc("tri", bass_phase) * 0.28 * bass_env) * edge
		_write_i16(buf, i, sample)
	return _make_wav_16bit(buf, true)

func _synthesize_fever_shimmer() -> AudioStreamWAV:
	var arp: Array[float] = [523.25, 659.25, 783.99, 1046.5]
	var total_samples: int = int(SAMPLE_RATE * 0.64)
	var buf := PackedByteArray()
	buf.resize(total_samples * 2)
	var phase: float = 0.0
	var seg: float = float(total_samples) / float(arp.size())
	for i: int in range(total_samples):
		var idx: int = mini(arp.size() - 1, int(float(i) / seg))
		var lt: float = fposmod(float(i), seg) / seg
		var env: float = clampf(lt * 16.0, 0.0, 1.0) * (1.0 - lt * 0.65)
		phase += TAU * arp[idx] / float(SAMPLE_RATE)
		var edge: float = minf(1.0, float(mini(i, total_samples - i)) / 32.0)
		_write_i16(buf, i, _osc("bell", phase) * 0.22 * env * edge)
	return _make_wav_16bit(buf, true)

func _synth_tone(f0: float, f1: float, dur: float, wave: String = "tri", gain: float = 0.5) -> AudioStreamWAV:
	var n: int = maxi(128, int(round(dur * float(SAMPLE_RATE))))
	var buf := PackedByteArray()
	buf.resize(n * 2)
	var phase: float = 0.0
	for i: int in range(n):
		var t: float = float(i) / float(n)
		var freq: float = lerpf(f0, f1, t)
		var env: float = clampf(t * 25.0, 0.0, 1.0) * pow(1.0 - t, 1.35)
		phase += TAU * freq / float(SAMPLE_RATE)
		_write_i16(buf, i, _osc(wave, phase) * gain * env)
	return _make_wav_16bit(buf, false)

func _synth_arpeggio(freqs: Array[float], dur: float, wave: String = "bell", gain: float = 0.45) -> AudioStreamWAV:
	var n: int = maxi(256, int(round(dur * float(SAMPLE_RATE))))
	var buf := PackedByteArray()
	buf.resize(n * 2)
	var phase: float = 0.0
	var seg: float = float(n) / float(maxi(1, freqs.size()))
	for i: int in range(n):
		var idx: int = mini(freqs.size() - 1, int(float(i) / seg))
		var lt: float = fposmod(float(i), seg) / seg
		var env: float = clampf(lt * 20.0, 0.0, 1.0) * (1.0 - lt * 0.45) * (1.0 - float(i) / float(n) * 0.5)
		phase += TAU * freqs[idx] / float(SAMPLE_RATE)
		_write_i16(buf, i, _osc(wave, phase) * gain * env)
	return _make_wav_16bit(buf, false)

func _synthesize_sfx_bank() -> void:
	_sfx_cache = {
		"lane_whoosh": _synth_tone(420.0, 680.0, 0.08, "sine", 0.35),
		"jump": _synth_tone(290.0, 620.0, 0.14, "tri", 0.48),
		"land": _synth_tone(180.0, 75.0, 0.09, "tri", 0.44),
		"fast_fall": _synth_tone(540.0, 110.0, 0.16, "saw", 0.38),
		"slide": _synth_tone(240.0, 130.0, 0.18, "pulse", 0.30),
		"dash": _synth_tone(360.0, 980.0, 0.16, "saw", 0.42),
		"coin": _synth_arpeggio([987.77, 1318.51], 0.14, "bell", 0.42),
		"answer_ok": _synth_arpeggio([523.25, 659.25, 783.99], 0.22, "bell", 0.48),
		"answer_wrong": _synth_arpeggio([246.94, 196.0], 0.24, "saw", 0.40),
		"boss_warn": _synth_arpeggio([196.0, 261.63, 196.0], 0.34, "saw", 0.42),
		"boss_hit": _synth_tone(420.0, 120.0, 0.20, "saw", 0.50),
		"boss_defeat": _synth_arpeggio([523.25, 659.25, 783.99, 1046.5, 1318.51], 0.48, "bell", 0.52),
		"shield_break": _synth_tone(880.0, 210.0, 0.24, "pulse", 0.42),
		"powerup": _synth_arpeggio([440.0, 587.33, 880.0, 1174.66], 0.28, "bell", 0.46),
		"fever": _synth_arpeggio([523.25, 659.25, 783.99, 1046.5], 0.36, "tri", 0.50),
		"ui_click": _synth_tone(720.0, 960.0, 0.05, "sine", 0.32),
	}
	# Prefer studio-levelled WAV SFX generated via sound-effects skill (v5.3.0)
	_loaded_wav_sfx_count = 0
	for sfx_id: String in SFX_IDS:
		var path: String = "res://assets/audio/sfx/%s.wav" % sfx_id
		if ResourceLoader.exists(path):
			var stream: AudioStream = load(path) as AudioStream
			if stream != null:
				_sfx_cache[sfx_id] = stream
				_loaded_wav_sfx_count += 1
