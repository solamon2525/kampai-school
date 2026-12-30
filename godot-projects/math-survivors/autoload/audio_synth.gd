extends Node

const SAMPLE_RATE: int = 22050

# Per-key minimum retrigger interval (ms) to prevent clipping/machine-gun stacking
const SFX_THROTTLE_MS: Dictionary = {
	"wand": 65,
	"sword_slash": 95,
	"greatsword": 115,
	"bow_shot": 70,
	"flask_break": 95,
	"chrono_tick": 110,
	"boomerang": 95,
	"orb_clang": 75,
	"enemy_hit": 55,
	"enemy_die": 65,
	"lightning": 90,
	"tesla": 95,
	"gem": 45,
	"wall_bump": 260,
	"nova": 140,
	"beam_fire": 110,
	"mine_set": 140,
	"charge_warn": 180,
	"sniper_warn": 180,
	"priest_heal": 260,
	"imp_boom": 120,
	"clock_tick": 420,
	"footstep": 220,
}

const MULTI_TAKE_SFX: Dictionary = {
	"wand": ["wand_1", "wand_2"],
	"sword_slash": ["sword_slash_1", "sword_slash_2"],
	"bow_shot": ["bow_shot_1", "bow_shot_2"],
	"enemy_hit": ["enemy_hit_1", "enemy_hit_2", "enemy_hit_3"],
	"enemy_die": ["enemy_die_1", "enemy_die_2", "enemy_die_3"],
	"orb_clang": ["orb_clang_1", "orb_clang_2"],
	"step_stone": ["step_stone_1", "step_stone_2", "step_stone_3"],
	"step_grass": ["step_grass_1", "step_grass_2", "step_grass_3"],
	"step_ice": ["step_ice_1", "step_ice_2", "step_ice_3"],
}

const DUCK_STINGERS: Array[String] = [
	"math_ok", "levelup", "chest", "fever", "shield_break", "boss_die", "victory", "mastery_up", "shrine_done"
]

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

var _sfx_combat: AudioStreamPlayer
var _sfx_weapon: AudioStreamPlayer
var _sfx_pickup: AudioStreamPlayer
var _sfx_ui: AudioStreamPlayer
var _sfx_step: AudioStreamPlayer
var _bgm_a: AudioStreamPlayer
var _bgm_b: AudioStreamPlayer
var _amb_a: AudioStreamPlayer
var _amb_accent: AudioStreamPlayer
var _bgm_tw: Tween
var _duck_tw: Tween

var _streams: Dictionary = {}
var _last_play_ms: Dictionary = {}
var _current_bgm: String = ""
var _current_amb: String = ""
var _is_ducked: bool = false
var _is_intense: bool = false
var _initialized: bool = false
var _batching_bus_sync: bool = false
var _amb_accent_cd: float = 5.5
var _amb_zone_db: float = -6.5
var _amb_rng := RandomNumberGenerator.new()

func _ready() -> void:
	_ensure_initialized()

func _ensure_initialized() -> void:
	if _initialized:
		return
	_initialized = true
	process_mode = Node.PROCESS_MODE_ALWAYS

	_sfx_combat = _make_player(&"SFX", 8, -2.0)
	_sfx_weapon = _make_player(&"SFX", 6, -4.5)
	_sfx_pickup = _make_player(&"SFX", 6, -3.5)
	_sfx_ui = _make_player(&"UI", 4, -1.5)
	_sfx_step = _make_player(&"SFX", 2, -10.5)

	_bgm_a = _make_player(&"Music", 1, -6.5)
	_bgm_b = _make_player(&"Music", 1, -40.0)
	_amb_a = _make_player(&"Ambience", 1, -6.5)
	_amb_accent = _make_player(&"Ambience", 2, -14.5)
	_amb_rng.seed = 20261230

	apply_all_buses()
	_build_all_sfx()
	_load_mastered_ogg_sfx()
	_build_bgm("arena")

func apply_all_buses() -> void:
	_apply_bus_candidates([&"Master"], master_enabled, master_volume)
	_apply_bus_candidates([&"SFX"], sfx_enabled, sfx_volume)
	_apply_bus_candidates([&"BGM", &"Music"], bgm_enabled, bgm_volume)
	_apply_bus_candidates([&"Ambience"], bgm_enabled, bgm_volume * 0.85)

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
	if _batching_bus_sync or not bgm_enabled or bgm_volume <= 0.001 or _current_bgm.is_empty():
		return
	if not is_instance_valid(_bgm_a) or not _bgm_a.is_inside_tree():
		return
	if _bgm_a.stream == null:
		var stream: AudioStream = _streams.get("bgm_" + _current_bgm, _streams.get("bgm_arena"))
		if stream == null:
			return
		_bgm_a.stream = stream
	if not _bgm_a.playing:
		_bgm_a.volume_db = -7.5
		_bgm_a.play()

func _apply_bus_candidates(candidates: Array[StringName], enabled: bool, slider01: float) -> void:
	if _batching_bus_sync:
		return
	for bus_name: StringName in candidates:
		var idx: int = AudioServer.get_bus_index(bus_name)
		if idx >= 0:
			_apply_bus_index(idx, enabled, slider01)
			return

func _make_player(bus_name: StringName, poly: int, vol_db: float) -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new()
	p.bus = bus_name
	p.max_polyphony = poly
	p.volume_db = vol_db
	add_child(p)
	return p

# Perceptual squared gain curve + explicit mute at 0 (audio-design Pattern 1 / _shared/kampai_audio.gd)
func _apply_bus_index(idx: int, enabled: bool, slider01: float) -> void:
	var gain: float = clampf(slider01, 0.0, 1.0)
	var should_mute: bool = (not enabled) or gain <= 0.001
	AudioServer.set_bus_mute(idx, should_mute)
	if not should_mute:
		AudioServer.set_bus_volume_linear(idx, gain * gain)

func _apply_bus(bus_name: StringName, enabled: bool, slider01: float) -> void:
	var idx: int = AudioServer.get_bus_index(bus_name)
	if idx >= 0:
		_apply_bus_index(idx, enabled, slider01)

# Smoothly dip music via dedicated MusicDuck bus (never overwrites user slider!)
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
	_duck_tw.tween_method(func(db: float) -> void: AudioServer.set_bus_volume_db(idx, db), from_db, to_db, maxf(0.01, dur))

func duck_pulse(dip_db: float = -7.0, hold_sec: float = 0.55) -> void:
	var idx: int = AudioServer.get_bus_index(&"MusicDuck")
	if idx < 0 or _is_ducked:
		return
	if _duck_tw and _duck_tw.is_valid():
		_duck_tw.kill()
	_duck_tw = create_tween()
	_duck_tw.tween_method(func(db: float) -> void: AudioServer.set_bus_volume_db(idx, db), AudioServer.get_bus_volume_db(idx), dip_db, 0.08)
	_duck_tw.tween_interval(hold_sec)
	_duck_tw.tween_method(func(db: float) -> void: AudioServer.set_bus_volume_db(idx, db), dip_db, 0.0, 0.35)

func play_varied(
	player: AudioStreamPlayer,
	stream: AudioStream = null,
	pitch_var: float = 0.06,
	base_pitch: float = 1.0,
	throttle_key: String = "",
	min_gap_ms: int = 0
) -> bool:
	if not is_instance_valid(player) or not player.is_inside_tree():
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

func play_sfx(key: String, pitch_var: float = 0.06) -> void:
	_ensure_initialized()
	if not _streams.has(key):
		return
	var target: AudioStreamPlayer = _pick_channel(key)
	var min_gap: int = int(SFX_THROTTLE_MS.get(key, 0))
	var played: bool = play_varied(target, _streams[key] as AudioStream, pitch_var, 1.0, key, min_gap)
	if played and DUCK_STINGERS.has(key):
		duck_pulse(-5.5, 0.42)

func play_footstep(map_id: String) -> void:
	_ensure_initialized()
	var step_key: String = "step_stone"
	if map_id == "crystal_forest":
		step_key = "step_grass"
	elif map_id == "clockwork_glacier":
		step_key = "step_ice"
	if not _streams.has(step_key):
		return
	play_varied(_sfx_step, _streams[step_key] as AudioStream, 0.08, 1.0, "footstep", int(SFX_THROTTLE_MS["footstep"]))

func set_bgm_intensity(intense: bool) -> void:
	if _is_intense == intense:
		return
	_is_intense = intense
	if is_instance_valid(_bgm_a):
		var tw := create_tween()
		tw.tween_property(_bgm_a, "pitch_scale", 1.03 if intense else 1.0, 0.45)

# Spatial zone blend (#44/#46), world-state ambience shift (#47), & irregular local accents (#43)
func update_atmosphere_audio(
	delta: float,
	map_id: String,
	plaza_prox: float,
	pool_prox: float,
	world_intensity: float
) -> void:
	_ensure_initialized()
	if not is_instance_valid(_amb_a):
		return
	# Smooth acoustic zone mix: quieter in central sanctuary plaza, richer near outer pools / heightened world state
	var target_db: float = clampf(-7.8 - plaza_prox * 0.8 + pool_prox * 2.2 + world_intensity * 1.4, -9.2, -4.6)
	_amb_zone_db = lerpf(_amb_zone_db, target_db, clampf(delta * 2.4, 0.0, 1.0))
	_amb_a.volume_db = _amb_zone_db

	if not master_enabled or not bgm_enabled or bgm_volume <= 0.001 or _is_ducked:
		return
	if not is_instance_valid(_amb_accent) or not _amb_accent.is_inside_tree():
		return

	_amb_accent_cd -= delta * (1.0 + world_intensity * 0.35)
	if _amb_accent_cd <= 0.0:
		_amb_accent_cd = _amb_rng.randf_range(7.5, 15.5)
		var theme_k: String = "arena"
		if map_id == "crystal_forest": theme_k = "forest"
		elif map_id == "lava_citadel": theme_k = "lava"
		elif map_id == "clockwork_glacier": theme_k = "glacier"
		var pick: int = 0 if _amb_rng.randf() < 0.55 else 1
		var acc_key: String = "amb_acc_%s_%d" % [theme_k, pick]
		if _streams.has(acc_key):
			var spatial_boost: float = (pool_prox * 3.2) if (theme_k == "forest" or theme_k == "lava") else (plaza_prox * 2.8)
			_amb_accent.volume_db = clampf(-16.5 + spatial_boost + world_intensity * 1.4, -18.0, -11.0)
			_amb_accent.pitch_scale = _amb_rng.randf_range(0.94, 1.06)
			_amb_accent.stream = _streams[acc_key] as AudioStream
			_amb_accent.play()

func _load_ogg_stream(path: String, want_loop: bool = false) -> AudioStream:
	if not ResourceLoader.exists(path):
		return null
	var res: Resource = ResourceLoader.load(path)
	if res is AudioStreamOggVorbis:
		var ogg := res as AudioStreamOggVorbis
		ogg.loop = want_loop
		return ogg
	if res is AudioStream:
		return res as AudioStream
	return null

func _load_mastered_ogg_sfx() -> void:
	# 1. Multi-take AudioStreamRandomizer pools (eliminates machine-gun repetition)
	for pool_key: String in MULTI_TAKE_SFX.keys():
		var takes: Array[AudioStream] = []
		for fname: Variant in (MULTI_TAKE_SFX[pool_key] as Array):
			var st: AudioStream = _load_ogg_stream("res://assets/audio/sfx/%s.ogg" % str(fname), false)
			if st != null:
				takes.append(st)
		if not takes.is_empty():
			_streams[pool_key] = _make_randomizer(takes, 1.05, 1.35)
	if _streams.has("wand"):
		_streams["shoot"] = _streams["wand"]
	if _streams.has("enemy_hit"):
		_streams["hit"] = _streams["enemy_hit"]

	# 2. Single-clip mastered 44.1kHz OGG SFX (overrides procedural fallback when present)
	for sfx_key: String in _streams.keys():
		if MULTI_TAKE_SFX.has(sfx_key) or sfx_key == "shoot" or sfx_key == "hit":
			continue
		var st_one: AudioStream = _load_ogg_stream("res://assets/audio/sfx/%s.ogg" % sfx_key, false)
		if st_one != null:
			_streams[sfx_key] = st_one

	# 3. Biome ambience beds
	for amb_id: String in ["arena", "forest", "lava", "glacier"]:
		var ast: AudioStream = _load_ogg_stream("res://assets/audio/ambience/amb_%s.ogg" % amb_id, true)
		if ast != null:
			_streams["amb_" + amb_id] = ast

func _pick_channel(key: String) -> AudioStreamPlayer:
	match key:
		"wand", "shoot", "sword_slash", "greatsword", "bow_shot", "flask_break", "chrono_tick", "boomerang", "lightning", "tesla", "nova", "orb_clang", "beam_fire", "mine_set":
			return _sfx_weapon
		"gem", "speed_pad", "revive", "item_pickup", "relic_pickup", "shrine_done":
			return _sfx_pickup
		"math_ok", "math_bad", "levelup", "chest", "fever", "victory", "gameover", "ui_click", "draft_pick", "mastery_up", "phase_shift", "shield_break", "clock_tick", "skill_drop", "curse_trigger", "curse_clear":
			return _sfx_ui
		_:
			return _sfx_combat

func play_gem(streak_cnt: int) -> void:
	if not sfx_enabled or sfx_volume <= 0.001 or not _streams.has("gem"):
		return
	var now_ms: int = Time.get_ticks_msec()
	if now_ms - int(_last_play_ms.get("gem", -9999)) < int(SFX_THROTTLE_MS["gem"]):
		return
	_last_play_ms["gem"] = now_ms
	_sfx_pickup.stream = _streams["gem"]
	_sfx_pickup.pitch_scale = minf(1.58, 0.98 + float(streak_cnt) * 0.055)
	_sfx_pickup.play()

# Dual-player smooth crossfade between map BGM & Boss BGM + Biome Ambience bed (godot-audio Pattern 3)
func start_bgm(theme: String = "arena", fade_sec: float = 0.85) -> void:
	_ensure_initialized()
	# Start/switch biome ambience bed for non-boss themes
	if theme != "boss" and _streams.has("amb_" + theme) and _current_amb != theme:
		_current_amb = theme
		if is_instance_valid(_amb_a) and _amb_a.is_inside_tree():
			_amb_a.stream = _streams["amb_" + theme] as AudioStream
			if bgm_enabled and bgm_volume > 0.001:
				_amb_a.play()
	if _current_bgm == theme and _bgm_a.playing:
		return
	_current_bgm = theme
	if not _streams.has("bgm_" + theme):
		_build_bgm(theme)
	var next_stream: AudioStream = _streams.get("bgm_" + theme, _streams.get("bgm_arena"))
	if next_stream == null:
		return

	if _bgm_tw and _bgm_tw.is_valid():
		_bgm_tw.kill()

	if not _bgm_a.playing or fade_sec <= 0.05:
		_bgm_b.stop()
		_bgm_a.stream = next_stream
		_bgm_a.volume_db = -6.5
		_bgm_a.pitch_scale = 1.03 if _is_intense else 1.0
		if bgm_enabled and bgm_volume > 0.001 and _bgm_a.is_inside_tree():
			_bgm_a.play()
		return

	_bgm_b.stream = next_stream
	_bgm_b.volume_db = -38.0
	_bgm_b.pitch_scale = 1.03 if _is_intense else 1.0
	_bgm_b.play()
	var old_player: AudioStreamPlayer = _bgm_a
	var new_player: AudioStreamPlayer = _bgm_b
	_bgm_a = new_player
	_bgm_b = old_player

	_bgm_tw = create_tween().set_parallel(true)
	_bgm_tw.tween_property(old_player, "volume_db", -38.0, fade_sec)
	_bgm_tw.tween_property(new_player, "volume_db", -6.5, fade_sec)
	_bgm_tw.chain().tween_callback(old_player.stop)

func stop_bgm(fade_sec: float = 0.35) -> void:
	_ensure_initialized()
	_current_bgm = ""
	_current_amb = ""
	_is_intense = false
	if is_instance_valid(_amb_a):
		_amb_a.stop()
	if is_instance_valid(_amb_accent):
		_amb_accent.stop()
	if _bgm_tw and _bgm_tw.is_valid():
		_bgm_tw.kill()
	if fade_sec <= 0.05 or not _bgm_a.playing:
		_bgm_a.stop()
		_bgm_b.stop()
		return
	var p_stop: AudioStreamPlayer = _bgm_a
	_bgm_tw = create_tween()
	_bgm_tw.tween_property(p_stop, "volume_db", -38.0, fade_sec)
	_bgm_tw.tween_callback(p_stop.stop)
	_bgm_b.stop()

# ── Handcrafted Layered SFX Suite + AudioStreamRandomizer Pools ──
func _make_randomizer(streams: Array[AudioStream], pitch_st: float = 0.9, vol_db: float = 1.5) -> AudioStreamRandomizer:
	var rnd := AudioStreamRandomizer.new()
	for s: AudioStream in streams:
		rnd.add_stream(-1, s)
	rnd.random_pitch = pow(2.0, pitch_st / 12.0)
	rnd.random_volume_offset_db = vol_db
	return rnd

func _build_all_sfx() -> void:
	# Irregular local environmental soundscape accents (#43 — soft, non-intrusive, Ambience bus)
	_streams["amb_acc_arena_0"] = _synth_bell(392.0, 587.3, 0.52, 0.14)
	_streams["amb_acc_arena_1"] = _synth_whoosh(240.0, 420.0, 0.44, 0.11, 0.18)
	_streams["amb_acc_forest_0"] = _synth_bell(784.0, 1174.6, 0.42, 0.13)
	_streams["amb_acc_forest_1"] = _synth_layered_tone(640.0, 960.0, 0.16, "sine", 0.12, 0.02)
	_streams["amb_acc_lava_0"] = _synth_boom(95.0, 52.0, 0.36, 0.15, 0.25)
	_streams["amb_acc_lava_1"] = _synth_whoosh(180.0, 90.0, 0.32, 0.12, 0.28)
	_streams["amb_acc_glacier_0"] = _synth_notes([1046.5, 880.0], 0.085, "triangle", 0.12)
	_streams["amb_acc_glacier_1"] = _synth_whoosh(520.0, 310.0, 0.38, 0.11, 0.22)

	# Weapons (7 distinct class actions + secondary weapons)
	var wand_a := _synth_layered_tone(920.0, 560.0, 0.065, "triangle", 0.28, 0.04)
	var wand_b := _synth_layered_tone(1040.0, 620.0, 0.06, "sine", 0.26, 0.05)
	_streams["wand"] = _make_randomizer([wand_a, wand_b], 1.1, 1.2)
	_streams["shoot"] = _streams["wand"]
	var sw_a := _synth_whoosh(760.0, 220.0, 0.11, 0.36, 0.38)
	var sw_b := _synth_whoosh(860.0, 260.0, 0.10, 0.35, 0.34)
	_streams["sword_slash"] = _make_randomizer([sw_a, sw_b], 1.0, 1.2)
	_streams["greatsword"] = _synth_whoosh(420.0, 115.0, 0.17, 0.44, 0.42)
	var bow_a := _synth_layered_tone(1180.0, 480.0, 0.055, "triangle", 0.30, 0.16)
	var bow_b := _synth_layered_tone(1320.0, 540.0, 0.05, "triangle", 0.28, 0.14)
	_streams["bow_shot"] = _make_randomizer([bow_a, bow_b], 1.1, 1.2)
	_streams["flask_break"] = _synth_impact(880.0, 320.0, 0.11, 0.34, 0.55)
	_streams["chrono_tick"] = _synth_bell(587.33, 1174.66, 0.14, 0.32)
	_streams["boomerang"] = _synth_whoosh(460.0, 290.0, 0.13, 0.30, 0.22)
	_streams["lightning"] = _synth_zap(1380.0, 240.0, 0.13, 0.34)
	_streams["tesla"] = _synth_zap(1650.0, 520.0, 0.085, 0.24)
	_streams["nova"] = _synth_boom(190.0, 42.0, 0.28, 0.44, 0.22)
	_streams["item_pickup"] = _synth_notes([659.25, 880.0, 1174.66], 0.055, "sine", 0.42)
	_streams["mastery_up"] = _synth_notes([523.25, 659.25, 783.99, 1046.50, 1567.98], 0.07, "triangle", 0.50)
	_streams["bomb_blast"] = _synth_boom(170.0, 34.0, 0.38, 0.50, 0.45)

	# Collisions & Combat Impacts (multi-take AudioStreamRandomizer kills machine-gun fatigue)
	var hit_1 := _synth_impact(230.0, 88.0, 0.06, 0.30, 0.22)
	var hit_2 := _synth_impact(195.0, 74.0, 0.065, 0.30, 0.26)
	var hit_3 := _synth_impact(260.0, 96.0, 0.055, 0.28, 0.18)
	_streams["enemy_hit"] = _make_randomizer([hit_1, hit_2, hit_3], 1.2, 1.5)
	_streams["hit"] = _streams["enemy_hit"]

	var die_1 := _synth_impact(360.0, 90.0, 0.11, 0.34, 0.34)
	var die_2 := _synth_impact(420.0, 110.0, 0.10, 0.34, 0.30)
	_streams["enemy_die"] = _make_randomizer([die_1, die_2], 1.3, 1.4)

	var clang_1 := _synth_bell(740.0, 1110.0, 0.07, 0.24)
	var clang_2 := _synth_bell(820.0, 1230.0, 0.07, 0.24)
	_streams["orb_clang"] = _make_randomizer([clang_1, clang_2], 1.0, 1.2)

	_streams["wall_bump"] = _synth_impact(115.0, 52.0, 0.065, 0.26, 0.14)
	_streams["shield_block"] = _synth_shield_clang()
	_streams["hurt"] = _synth_impact(165.0, 56.0, 0.19, 0.48, 0.35)
	_streams["dash"] = _synth_whoosh(340.0, 980.0, 0.12, 0.36, 0.28)
	_streams["time_slow"] = _synth_layered_tone(640.0, 125.0, 0.28, "sine", 0.42, 0.08)

	# Environment & Bosses
	_streams["speed_pad"] = _synth_notes([523.25, 659.25, 987.77], 0.055, "sine", 0.38)
	_streams["lava_warn"] = _synth_notes([330.0, 392.0], 0.075, "triangle", 0.28)
	_streams["lava_boom"] = _synth_boom(145.0, 38.0, 0.32, 0.46, 0.38)
	_streams["boss"] = _synth_notes([220.0, 207.65, 196.0, 146.83], 0.14, "sawtooth", 0.46)
	_streams["boss_die"] = _synth_notes([220.0, 329.63, 440.0, 554.37, 659.25, 880.0], 0.085, "triangle", 0.50)

	# Pickups, Math, Co-op & UI
	_streams["gem"] = _synth_bell(659.25, 987.77, 0.075, 0.32)
	_streams["math_ok"] = _synth_notes([523.25, 659.25, 783.99, 1046.50, 1318.51], 0.075, "triangle", 0.48)
	_streams["math_bad"] = _synth_notes([246.94, 185.00], 0.13, "triangle", 0.42)
	_streams["fever"] = _synth_notes([523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98], 0.06, "triangle", 0.48)
	_streams["levelup"] = _synth_notes([587.33, 739.99, 880.0, 1174.66, 1479.98], 0.08, "triangle", 0.48)
	_streams["chest"] = _synth_notes([523.25, 659.25, 783.99, 987.77, 1318.51], 0.085, "triangle", 0.50)
	_streams["player_down"] = _synth_notes([392.0, 311.13, 246.94], 0.12, "triangle", 0.44)
	_streams["revive"] = _synth_notes([392.0, 493.88, 587.33, 783.99], 0.08, "sine", 0.46)
	_streams["victory"] = _synth_notes([523.25, 659.25, 783.99, 1046.50, 987.77, 1046.50, 1318.51], 0.095, "triangle", 0.50)
	_streams["gameover"] = _synth_notes([392.0, 349.23, 329.63, 261.63], 0.15, "triangle", 0.44)
	_streams["ui_click"] = _synth_bell(780.0, 1040.0, 0.04, 0.24)
	_streams["draft_pick"] = _synth_notes([659.25, 987.77], 0.06, "triangle", 0.36)

	# v5.0 New Monsters, Boss Phase, Weapons, Relics & Arena Shrines
	_streams["charge_warn"] = _synth_notes([293.66, 369.99, 440.0], 0.06, "sawtooth", 0.30)
	_streams["sniper_warn"] = _synth_bell(1174.66, 1760.0, 0.14, 0.28)
	_streams["priest_heal"] = _synth_notes([523.25, 659.25, 783.99], 0.055, "sine", 0.30)
	_streams["imp_boom"] = _synth_boom(160.0, 40.0, 0.28, 0.44, 0.42)
	_streams["phase_shift"] = _synth_notes([220.0, 261.63, 329.63, 440.0, 523.25], 0.09, "sawtooth", 0.48)
	_streams["shield_break"] = _synth_notes([1046.50, 1318.51, 1567.98, 2093.0], 0.065, "triangle", 0.50)
	_streams["relic_pickup"] = _synth_notes([587.33, 880.0, 1174.66, 1479.98], 0.07, "sine", 0.48)
	_streams["beam_fire"] = _synth_zap(1880.0, 620.0, 0.11, 0.30)
	_streams["mine_set"] = _synth_bell(440.0, 660.0, 0.06, 0.26)
	_streams["shrine_done"] = _synth_notes([523.25, 659.25, 783.99, 1046.50, 1567.98], 0.075, "sine", 0.48)
	_streams["clock_tick"] = _synth_bell(1120.0, 1680.0, 0.045, 0.26)
	_streams["skill_drop"] = _synth_notes([659.25, 880.0, 1318.51], 0.065, "triangle", 0.44)
	_streams["curse_trigger"] = _synth_notes([220.0, 196.0, 164.81], 0.11, "sawtooth", 0.40)
	_streams["curse_clear"] = _synth_notes([523.25, 783.99, 1046.50], 0.07, "sine", 0.42)

# ── 4-Channel 64-Step Musical Biome BGM Synthesizer ──
func _midi(note: int) -> float:
	if note <= 0:
		return 0.0
	return 440.0 * pow(2.0, float(note - 69) / 12.0)

func _build_bgm(theme: String) -> void:
	var mastered: AudioStream = _load_ogg_stream("res://assets/audio/bgm/bgm_%s.ogg" % theme, true)
	if mastered != null:
		_streams["bgm_" + theme] = mastered
		return
	# Fallback procedural 4-channel synth if OGG stream is absent
	# 64 steps (4 bars of 16th/8th groove) — 0 = rest, MIDI notes for melody/arp/bass
	var bpm: float = 136.0
	var lead_m: Array = []
	var arp_m: Array = []
	var bass_m: Array = []
	var duty: float = 0.25
	var drum_intensity: float = 0.75

	match theme:
		"forest":
			# Crystal Forest — Shimmering G-Major / E-Minor Adventure (132 BPM)
			bpm = 132.0
			duty = 0.50
			drum_intensity = 0.55
			lead_m = [
				74,0,71,0, 67,0,71,74, 79,0,78,0, 74,0,0,0,
				76,0,74,0, 71,0,67,71, 74,0,0,71, 69,0,0,0,
				74,0,71,0, 67,0,71,74, 79,0,81,0, 78,0,74,0,
				76,0,79,0, 78,0,74,71, 67,0,0,0, 0,0,0,0
			]
			arp_m = [
				55,59,62,67, 55,59,62,67, 59,62,67,71, 59,62,67,71,
				52,55,59,64, 52,55,59,64, 57,60,64,69, 57,62,66,69,
				55,59,62,67, 55,59,62,67, 54,57,62,66, 54,57,62,66,
				52,55,59,64, 57,62,66,69, 55,59,62,67, 62,59,55,59
			]
			bass_m = [43,43,43,43, 47,47,47,47, 40,40,40,40, 45,45,50,50, 43,43,43,43, 42,42,42,42, 40,40,45,50, 43,43,43,43]
		"lava":
			# Lava Citadel — Driving E-Phrygian Fortress Anthem (150 BPM)
			bpm = 150.0
			duty = 0.18
			drum_intensity = 1.0
			lead_m = [
				64,0,65,64, 67,0,64,0, 71,0,72,71, 67,0,65,0,
				64,0,67,0, 71,0,76,0, 74,0,72,71, 67,0,0,0,
				69,0,71,72, 76,0,72,0, 71,0,67,69, 64,0,62,0,
				65,0,64,62, 60,0,62,64, 64,0,0,0, 59,0,62,0
			]
			arp_m = [
				52,55,59,64, 52,55,59,64, 53,57,60,65, 53,57,60,65,
				52,55,59,64, 55,59,62,67, 50,53,57,62, 50,53,57,62,
				57,60,64,69, 57,60,64,69, 55,59,62,67, 52,55,59,64,
				53,57,60,65, 50,53,57,62, 52,55,59,64, 59,55,52,55
			]
			bass_m = [40,40,40,40, 41,41,41,41, 40,40,43,43, 38,38,38,38, 45,45,45,45, 43,43,40,40, 41,41,38,38, 40,40,35,38]
		"glacier":
			# Clockwork Glacier — Crystalline F#-Minor / D-Lydian Chimes (142 BPM)
			bpm = 142.0
			duty = 0.38
			drum_intensity = 0.72
			lead_m = [
				78,0,81,0, 85,0,81,78, 76,0,78,0, 81,0,0,0,
				74,0,78,0, 81,0,85,88, 85,0,81,78, 76,0,0,0,
				78,0,81,83, 85,0,88,0, 86,0,85,81, 78,0,76,0,
				74,0,76,78, 81,0,78,76, 73,0,78,0, 0,0,0,0
			]
			arp_m = [
				54,57,61,66, 54,57,61,66, 52,56,59,64, 52,56,59,64,
				50,54,57,62, 50,54,57,62, 49,52,57,61, 49,53,56,61,
				54,57,61,66, 50,54,57,62, 52,56,59,64, 54,57,61,66,
				50,54,57,62, 52,56,59,64, 49,54,57,61, 61,57,54,57
			]
			bass_m = [42,42,42,42, 40,40,40,40, 38,38,38,38, 37,37,37,37, 42,42,38,38, 40,40,42,42, 38,38,40,40, 37,37,42,42]
		"boss":
			# Boss Battle — Urgent A-Minor Symphonic Chiptune (164 BPM)
			bpm = 164.0
			duty = 0.20
			drum_intensity = 1.05
			lead_m = [
				69,72,76,72, 69,72,76,79, 77,76,74,72, 71,0,76,0,
				69,72,76,79, 81,0,79,77, 76,74,72,71, 76,0,0,0,
				77,0,76,74, 72,0,74,76, 74,0,72,71, 69,0,72,0,
				74,76,77,79, 81,0,79,76, 71,74,76,79, 81,0,0,0
			]
			arp_m = [
				57,60,64,69, 57,60,64,69, 53,57,60,65, 52,56,59,64,
				57,60,64,69, 55,59,62,67, 53,57,60,65, 52,56,59,64,
				53,57,60,65, 55,59,62,67, 52,55,59,64, 57,60,64,69,
				50,53,57,62, 53,57,60,65, 52,56,59,64, 52,56,59,64
			]
			bass_m = [45,45,45,45, 41,41,40,40, 45,45,43,43, 41,41,40,40, 41,41,43,43, 40,40,45,45, 38,38,41,41, 40,40,40,40]
		_:
			# Arcane Temple ("arena") — Heroic D-Minor Dungeon Theme (138 BPM)
			bpm = 138.0
			duty = 0.25
			drum_intensity = 0.78
			lead_m = [
				62,0,65,0, 69,0,74,0, 72,0,69,67, 65,0,69,0,
				70,0,69,0, 67,0,65,64, 62,0,64,65, 69,0,0,0,
				74,0,72,0, 70,0,69,0, 67,0,69,70, 69,0,65,0,
				67,0,65,64, 62,0,64,67, 69,0,64,0, 62,0,0,0
			]
			arp_m = [
				50,53,57,62, 50,53,57,62, 48,52,55,60, 48,52,55,60,
				46,50,53,58, 46,50,53,58, 45,49,52,57, 45,49,52,57,
				50,53,57,62, 46,50,53,58, 48,52,55,60, 53,57,60,65,
				43,46,50,55, 45,49,52,57, 50,53,57,62, 57,53,50,53
			]
			bass_m = [38,38,38,38, 36,36,36,36, 34,34,34,34, 33,33,33,33, 38,38,34,34, 36,36,41,41, 43,43,45,45, 38,38,38,38]

	var step_sec: float = 60.0 / (bpm * 2.0) # 8th-note steps (64 steps = ~9-11s full loop)
	var step_samples: int = maxi(1, int(round(float(SAMPLE_RATE) * step_sec)))
	var total_samples: int = step_samples * lead_m.size()
	var buf := PackedByteArray()
	buf.resize(total_samples * 2)

	var ph_l: float = 0.0
	var ph_a: float = 0.0
	var ph_b: float = 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242 + theme.hash()

	for step: int in range(lead_m.size()):
		var fl: float = _midi(int(lead_m[step]))
		var fa: float = _midi(int(arp_m[step % arp_m.size()]))
		var fb: float = _midi(int(bass_m[(step / 2) % bass_m.size()]))
		var is_kick: bool = (step % 4 == 0) or (theme == "boss" and step % 8 == 6)
		var is_snare: bool = (step % 4 == 2)
		var is_hat: bool = (step % 2 == 1)

		for j: int in range(step_samples):
			var idx: int = step * step_samples + j
			var lt: float = float(j) / float(step_samples)
			var sample: float = 0.0

			# Ch 1: Pulse/Bell Lead with soft attack & release
			if fl > 0.0:
				ph_l = fmod(ph_l + fl / float(SAMPLE_RATE), 1.0)
				var env_l: float = minf(1.0, lt * 18.0) * maxf(0.12, 1.0 - lt * 0.72)
				if theme == "forest":
					sample += (sin(ph_l * TAU) * 0.72 + sin(ph_l * TAU * 2.0) * 0.28) * 0.24 * env_l
				else:
					sample += (1.0 if ph_l < duty else -1.0) * 0.19 * env_l

			# Ch 2: Soft Triangle Harmony Arpeggio
			if fa > 0.0:
				ph_a = fmod(ph_a + fa / float(SAMPLE_RATE), 1.0)
				var tri_a: float = 1.0 - 4.0 * absf(ph_a - 0.5)
				sample += tri_a * 0.13 * maxf(0.15, 1.0 - lt * 0.85)

			# Ch 3: Warm Punchy Bass (Triangle + subtle sub-square)
			if fb > 0.0:
				ph_b = fmod(ph_b + fb / float(SAMPLE_RATE), 1.0)
				var tri_b: float = 1.0 - 4.0 * absf(ph_b - 0.5)
				var sq_b: float = 0.25 if ph_b < 0.45 else -0.25
				sample += (tri_b * 0.75 + sq_b) * 0.22 * maxf(0.2, 1.0 - lt * 0.55)

			# Ch 4: Synthesized Percussion (Kick / Snare / Hi-hat)
			if is_kick and lt < 0.35:
				var kt: float = lt / 0.35
				var k_freq: float = lerpf(135.0, 42.0, kt)
				sample += sin(kt * k_freq * 0.45) * (1.0 - kt) * 0.22 * drum_intensity
			elif is_snare and lt < 0.28:
				var st: float = lt / 0.28
				sample += (rng.randf() * 2.0 - 1.0) * (1.0 - st) * 0.13 * drum_intensity
			elif is_hat and lt < 0.12:
				var ht: float = lt / 0.12
				sample += (rng.randf() * 2.0 - 1.0) * (1.0 - ht) * 0.055 * drum_intensity

			# Gentle soft-clip headroom protection (< -1 dBTP)
			var out_f: float = clampf(sample * 0.86, -0.92, 0.92)
			var s_int: int = clampi(int(out_f * 32767.0), -32768, 32767)
			buf[idx * 2] = s_int & 0xff
			buf[idx * 2 + 1] = (s_int >> 8) & 0xff

	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = SAMPLE_RATE
	wav.stereo = false
	wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
	wav.loop_begin = 0
	wav.loop_end = total_samples
	wav.data = buf
	_streams["bgm_" + theme] = wav

# ── Procedural Layered SFX Builders ──
func _pack_wav(samples: PackedFloat32Array) -> AudioStreamWAV:
	var n: int = samples.size()
	var buf := PackedByteArray()
	buf.resize(n * 2)
	for i: int in range(n):
		var v: int = clampi(int(clampf(samples[i], -0.94, 0.94) * 32767.0), -32768, 32767)
		buf[i * 2] = v & 0xff
		buf[i * 2 + 1] = (v >> 8) & 0xff
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = SAMPLE_RATE
	wav.data = buf
	return wav

func _synth_layered_tone(f0: float, f1: float, dur: float, wave: String, vol: float, noise_amt: float) -> AudioStreamWAV:
	var n: int = maxi(1, int(float(SAMPLE_RATE) * dur))
	var out := PackedFloat32Array()
	out.resize(n)
	var ph: float = 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = int(f0 * 13.0)
	for i: int in range(n):
		var p: float = float(i) / float(n)
		ph = fmod(ph + lerpf(f0, f1, p) / float(SAMPLE_RATE), 1.0)
		var s: float = (1.0 - 4.0 * absf(ph - 0.5)) if wave == "triangle" else sin(ph * TAU)
		if noise_amt > 0.0:
			s += (rng.randf() * 2.0 - 1.0) * noise_amt * (1.0 - p)
		var env: float = minf(1.0, p * 25.0) * pow(1.0 - p, 1.3) * vol
		out[i] = s * env
	return _pack_wav(out)

func _synth_impact(f0: float, f1: float, dur: float, vol: float, noise_mix: float) -> AudioStreamWAV:
	var n: int = maxi(1, int(float(SAMPLE_RATE) * dur))
	var out := PackedFloat32Array()
	out.resize(n)
	var ph: float = 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = int(f0 * 31.0 + dur * 1000.0)
	for i: int in range(n):
		var p: float = float(i) / float(n)
		ph = fmod(ph + lerpf(f0, f1, sqrt(p)) / float(SAMPLE_RATE), 1.0)
		var body: float = sin(ph * TAU) * 0.72 + (1.0 if ph < 0.5 else -1.0) * 0.28
		var transient: float = (rng.randf() * 2.0 - 1.0) * maxf(0.0, 1.0 - p * 3.2) * noise_mix
		var env: float = pow(1.0 - p, 1.6) * vol
		out[i] = (body * env) + transient * vol
	return _pack_wav(out)

func _synth_whoosh(f0: float, f1: float, dur: float, vol: float, noise_mix: float) -> AudioStreamWAV:
	var n: int = maxi(1, int(float(SAMPLE_RATE) * dur))
	var out := PackedFloat32Array()
	out.resize(n)
	var ph: float = 0.0
	var prev_n: float = 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = int(f0 + f1)
	for i: int in range(n):
		var p: float = float(i) / float(n)
		ph = fmod(ph + lerpf(f0, f1, p) / float(SAMPLE_RATE), 1.0)
		var raw_n: float = rng.randf() * 2.0 - 1.0
		prev_n = lerpf(prev_n, raw_n, 0.28)
		var env: float = sin(p * PI) * vol
		out[i] = (sin(ph * TAU) * 0.55 + prev_n * noise_mix) * env
	return _pack_wav(out)

func _synth_zap(f0: float, f1: float, dur: float, vol: float) -> AudioStreamWAV:
	var n: int = maxi(1, int(float(SAMPLE_RATE) * dur))
	var out := PackedFloat32Array()
	out.resize(n)
	var ph: float = 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = int(f0 * 7.0)
	for i: int in range(n):
		var p: float = float(i) / float(n)
		var jitter: float = 1.0 + (rng.randf() - 0.5) * 0.35
		ph = fmod(ph + lerpf(f0, f1, p) * jitter / float(SAMPLE_RATE), 1.0)
		var saw: float = 2.0 * ph - 1.0
		var crackle: float = (rng.randf() * 2.0 - 1.0) * 0.42
		out[i] = (saw * 0.58 + crackle) * pow(1.0 - p, 1.35) * vol
	return _pack_wav(out)

func _synth_boom(f0: float, f1: float, dur: float, vol: float, rumble: float) -> AudioStreamWAV:
	var n: int = maxi(1, int(float(SAMPLE_RATE) * dur))
	var out := PackedFloat32Array()
	out.resize(n)
	var ph: float = 0.0
	var lp_n: float = 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = int(f0 * 19.0)
	for i: int in range(n):
		var p: float = float(i) / float(n)
		ph = fmod(ph + lerpf(f0, f1, pow(p, 0.6)) / float(SAMPLE_RATE), 1.0)
		lp_n = lerpf(lp_n, rng.randf() * 2.0 - 1.0, 0.18)
		var env: float = minf(1.0, p * 35.0) * pow(1.0 - p, 1.55) * vol
		out[i] = (sin(ph * TAU) * 0.8 + lp_n * rumble) * env
	return _pack_wav(out)

func _synth_bell(f1: float, f2: float, dur: float, vol: float) -> AudioStreamWAV:
	var n: int = maxi(1, int(float(SAMPLE_RATE) * dur))
	var out := PackedFloat32Array()
	out.resize(n)
	var p1: float = 0.0
	var p2: float = 0.0
	for i: int in range(n):
		var p: float = float(i) / float(n)
		p1 = fmod(p1 + f1 / float(SAMPLE_RATE), 1.0)
		p2 = fmod(p2 + f2 / float(SAMPLE_RATE), 1.0)
		var env: float = minf(1.0, p * 40.0) * pow(1.0 - p, 1.8) * vol
		out[i] = (sin(p1 * TAU) * 0.65 + sin(p2 * TAU) * 0.35) * env
	return _pack_wav(out)

func _synth_shield_clang() -> AudioStreamWAV:
	var dur: float = 0.20
	var n: int = int(float(SAMPLE_RATE) * dur)
	var out := PackedFloat32Array()
	out.resize(n)
	var p1: float = 0.0
	var p2: float = 0.0
	var p3: float = 0.0
	for i: int in range(n):
		var p: float = float(i) / float(n)
		p1 = fmod(p1 + 520.0 / float(SAMPLE_RATE), 1.0)
		p2 = fmod(p2 + 785.0 / float(SAMPLE_RATE), 1.0)
		p3 = fmod(p3 + 1240.0 / float(SAMPLE_RATE), 1.0)
		var metal: float = sin(p1 * TAU) * 0.45 + sin(p2 * TAU) * 0.35 + sin(p3 * TAU) * 0.20
		var env: float = minf(1.0, p * 50.0) * pow(1.0 - p, 1.7) * 0.44
		out[i] = metal * env
	return _pack_wav(out)

func _synth_notes(freqs: Array[float], note_dur: float, wave: String, vol: float) -> AudioStreamWAV:
	var note_samples: int = maxi(1, int(float(SAMPLE_RATE) * note_dur))
	var total: int = note_samples * freqs.size()
	var out := PackedFloat32Array()
	out.resize(total)
	var ph: float = 0.0
	for idx: int in range(freqs.size()):
		var f: float = freqs[idx]
		for i: int in range(note_samples):
			var p: float = float(i) / float(note_samples)
			ph = fmod(ph + f / float(SAMPLE_RATE), 1.0)
			var sample: float = (1.0 - 4.0 * absf(ph - 0.5)) if wave == "triangle" else (2.0 * ph - 1.0 if wave == "sawtooth" else sin(ph * TAU))
			var env: float = minf(1.0, p * 22.0) * pow(1.0 - p * 0.78, 1.2) * vol
			out[idx * note_samples + i] = sample * env
	return _pack_wav(out)
