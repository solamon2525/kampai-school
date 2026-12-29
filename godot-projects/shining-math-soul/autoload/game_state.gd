extends Node
## Core State for Shining Math Soul v1.0.
## Manages 8 Classes + 8 Palettes, 3-Room Dungeons, Colosseum 10 Ranks, Advance NG+,
## Hybrid Charge + Soul Burst, 6 Elements, ? Mystery Gear Appraisal, Ores, 24 Monster Cards,
## Wrong-Answer Fortification/No-Drop Curse, and 100% Fair PvP Normalization.

signal hud_updated
signal toast_requested(message: String, tone: String, speak_word: String)
signal question_updated(q_data: Dictionary)
signal skill_drop_requested(player_idx: int, options: Array, source_kind: String)
signal round_ended(won: bool, cause: String)

const RUN_DURATION_DUNGEON: float = 180.0
const RUN_DURATION_COLOSSEUM: float = 90.0
const RUN_DURATION_ONLINE: float = 120.0
const WRONG_PENALTY_MAX_TIER: int = 5
const XP_START_1P: int = 105
const XP_START_2P: int = 135
const XP_GROWTH_MULT: float = 1.40
const XP_GROWTH_FLAT: float = 42.0
const MYSTERY_BAG_MAX: int = 3

var rng: RandomNumberGenerator = RandomNumberGenerator.new()
var run_active: bool = false
var _round_ended_emitted: bool = false

var mode_name: String = "solo" # solo | colosseum | coop | rival | online
var run_seed: int = 1337
var dungeon_id: String = "goblin_fort"
var colosseum_rank: int = 0
var advance_mode: bool = false
var grade_filter: String = "auto"
var topic_filter: String = "all"

var elapsed_sec: float = 0.0
var duration_sec: float = RUN_DURATION_DUNGEON
var score: int = 0
var kills: int = 0
var boss_kills: int = 0
var solved_count: int = 0
var wrong_count: int = 0
var streak: int = 0
var best_streak: int = 0
var correct_since_curse: int = 0

# Multi-room dungeon & Colosseum state
var room_index: int = 1 # 1..3
var room_total: int = 3
var room_kills: int = 0
var room_goal: int = 10
var warp_gate_open: bool = false
var colosseum_wave: int = 1
var colosseum_waves_total: int = 3

# Wrong-answer penalty + No-drop curse
var wrong_penalty_tier: int = 0
var loot_locked: bool = false
var mistake_queue: Array[Dictionary] = []

# Math timer state
var current_question: Dictionary = {}
var math_time_left: float = 14.0
var math_time_max: float = 14.0

# Team XP & Ground Skill Drops
var team_level: int = 1
var team_xp: int = 0
var team_xp_need: int = XP_START_1P
var ground_rerolls_left: int = 2
var active_skill_drops: int = 0

# Shining Soul II Soul Core + Loot + Cards + Ores
var soul_id: String = "flame_dragon"
var soul_gauge: float = 0.0
var soul_gauge_max: float = 100.0
var equipped_gear: Dictionary = {} # {weapon, armor, accessory} — ignored in online/rival!
var mystery_bag: Array[Dictionary] = [] # Unidentified ? gear collected this run
var run_appraised: Array[Dictionary] = [] # Appraised gear earned this run
var run_ores: Dictionary = {} # {ore_id: count}
var run_cards: Dictionary = {} # {monster_id: count}
var shards_earned: int = 0

# Players (1 or 2)
var players: Array[Dictionary] = []

func _ready() -> void:
	ContentRegistry.reload_all()

func is_competitive_fair_mode() -> bool:
	return mode_name == "online" or mode_name == "rival"

func is_two_player() -> bool:
	return mode_name == "coop" or mode_name == "rival"

func is_colosseum() -> bool:
	return mode_name == "colosseum" or colosseum_rank > 0

func start_run(cfg: Dictionary) -> void:
	mode_name = str(cfg.get("mode", "solo"))
	run_seed = int(cfg.get("seed", 1337)) & 0x7FFFFFFF
	if run_seed <= 0:
		run_seed = 1337
	rng.seed = run_seed

	dungeon_id = str(cfg.get("dungeon_id", "goblin_fort"))
	colosseum_rank = int(cfg.get("colosseum_rank", 0))
	if mode_name == "colosseum" and colosseum_rank <= 0:
		colosseum_rank = 1
	advance_mode = bool(cfg.get("advance_mode", false)) and not is_competitive_fair_mode()
	grade_filter = str(cfg.get("grade_filter", "auto"))
	topic_filter = str(cfg.get("topic_filter", "all"))

	elapsed_sec = 0.0
	if is_colosseum():
		duration_sec = ContentRegistry.colosseum_duration_sec
	elif mode_name == "online" or mode_name == "rival":
		duration_sec = RUN_DURATION_ONLINE
	else:
		duration_sec = RUN_DURATION_DUNGEON

	score = 0
	kills = 0
	boss_kills = 0
	solved_count = 0
	wrong_count = 0
	streak = 0
	best_streak = 0
	correct_since_curse = 0
	wrong_penalty_tier = 0
	loot_locked = false
	mistake_queue.clear()
	current_question = {}

	team_level = 1
	team_xp = 0
	team_xp_need = XP_START_2P if is_two_player() else XP_START_1P
	ground_rerolls_left = 2
	active_skill_drops = 0

	# PvP fairness: force starter Flame Dragon Soul & strip meta forged gear in Online/Rival
	if is_competitive_fair_mode():
		soul_id = "flame_dragon"
		equipped_gear = {}
	else:
		soul_id = str(cfg.get("soul_id", "flame_dragon"))
		var raw_gear: Variant = cfg.get("equipped_gear", {})
		equipped_gear = raw_gear.duplicate(true) if raw_gear is Dictionary else {}

	var sdef: Dictionary = ContentRegistry.get_soul_def(soul_id)
	soul_gauge = 0.0
	soul_gauge_max = float(sdef.get("gauge_cost", 100.0))

	mystery_bag.clear()
	run_appraised.clear()
	run_ores.clear()
	run_cards.clear()
	shards_earned = 0

	# Setup rooms / colosseum waves
	room_index = 1
	room_kills = 0
	warp_gate_open = false
	if is_colosseum():
		var rdef: Dictionary = ContentRegistry.get_colosseum_rank(colosseum_rank)
		colosseum_wave = 1
		colosseum_waves_total = int(rdef.get("waves", 3))
		room_total = 1
		room_goal = 8 + colosseum_rank * 2
	else:
		var ddef: Dictionary = ContentRegistry.get_dungeon_def(dungeon_id)
		var rooms: Array = ddef.get("rooms", [])
		room_total = max(1, rooms.size())
		room_goal = int(rooms[0].get("goal_kills", 10)) if not rooms.is_empty() else 10

	# Build player state(s)
	players.clear()
	var c1: String = str(cfg.get("class_p1", "warrior"))
	var pal1: String = str(cfg.get("palette_p1", "royal_blue"))
	players.append(_make_player_state(0, c1, pal1))
	if is_two_player():
		var c2: String = str(cfg.get("class_p2", "archer"))
		var pal2: String = str(cfg.get("palette_p2", "crimson_flame"))
		players.append(_make_player_state(1, c2, pal2))

	run_active = true
	_round_ended_emitted = false
	hud_updated.emit()

func _make_player_state(idx: int, cid: String, pal_id: String) -> Dictionary:
	var cdef: Dictionary = ContentRegistry.get_class_def(cid)
	var gear_bonuses: Dictionary = compute_gear_bonuses()
	var base_hp: float = 92.0 + float(cdef.get("vit", 5)) * 12.0 + float(gear_bonuses.get("hp", 0.0))
	return {
		"idx": idx,
		"class_id": str(cdef.get("id", "warrior")),
		"palette_id": pal_id,
		"element": str(cdef.get("element", "light")),
		"hp": base_hp,
		"max_hp": base_hp,
		"barrier": 0.0,
		"poison_sec": 0.0,
		"alive": true,
		"score": 0,
		"skills": {},
		"passives": {},
		"charge_ratio": 0.0,
		"charge_tier": 0,
		"kills_for_leech": 0,
	}

func compute_gear_bonuses() -> Dictionary:
	var totals: Dictionary = {
		"hp": 0.0, "dmg_pct": 0.0, "atk_pct": 0.0, "mag_pct": 0.0,
		"spd_pct": 0.0, "crit": 0.0, "armor": 0.0, "cd_pct": 0.0,
		"leech": 0.0, "soul_gain": 0.0, "weapon_element": "", "chaos_bonus": false,
		"all_resist": 0.0,
	}
	if is_competitive_fair_mode():
		return totals
	for slot: String in ["weapon", "armor", "accessory"]:
		var item: Variant = equipped_gear.get(slot, null)
		if not (item is Dictionary):
			continue
		var d: Dictionary = item as Dictionary
		var plus_mult: float = 1.0 + float(d.get("plus", 0)) * 0.12
		var stats: Dictionary = d.get("stats", {})
		for k: String in stats.keys():
			if totals.has(k) and typeof(totals[k]) == TYPE_FLOAT:
				totals[k] = float(totals[k]) + float(stats[k]) * plus_mult
		if slot == "weapon" and str(d.get("element", "")) != "":
			totals["weapon_element"] = str(d.get("element", ""))
		if bool(d.get("chaos_bonus", false)):
			totals["chaos_bonus"] = true
		if str(d.get("rarity", "")) == "soul_set":
			totals["all_resist"] = minf(0.45, float(totals["all_resist"]) + 0.15)
	return totals

func get_player_stat(p_idx: int, stat: String) -> float:
	if p_idx < 0 or p_idx >= players.size():
		return 1.0
	var p: Dictionary = players[p_idx]
	var cdef: Dictionary = ContentRegistry.get_class_def(str(p["class_id"]))
	var gb: Dictionary = compute_gear_bonuses()
	var passives: Dictionary = p.get("passives", {})
	match stat:
		"move_speed":
			var spd: float = 96.0 + float(cdef.get("spd", 5)) * 7.5
			spd *= (1.0 + float(passives.get("swift_boots", 0)) * 0.12 + float(gb["spd_pct"]))
			return spd
		"power":
			var base: float = 16.0 + float(cdef.get("atk", 5) + cdef.get("mag", 5)) * 2.4
			var mult: float = 1.0 + float(gb["dmg_pct"]) + float(gb["atk_pct"]) * 0.6 + float(gb["mag_pct"]) * 0.6
			if soul_id == "chaos_equation" and not is_competitive_fair_mode():
				mult += 0.15
			return base * mult
		"charge_speed":
			return 1.0 + float(passives.get("charge_mastery", 0)) * 0.18 + float(gb["cd_pct"])
		"charge_dmg_mult":
			return 1.0 + float(passives.get("charge_mastery", 0)) * 0.15
		"soul_gain_mult":
			return 1.0 + float(passives.get("soul_vessel", 0)) * 0.25 + float(gb["soul_gain"])
		"crit_chance":
			var base_c: float = 0.08 + float(cdef.get("agi", 5)) * 0.015 + float(gb["crit"])
			if soul_id == "thunder_raijin" and not is_competitive_fair_mode():
				base_c += 0.08
			return clampf(base_c, 0.05, 0.65)
		"armor":
			var a: float = float(cdef.get("vit", 5)) * 1.4 + float(gb["armor"])
			if soul_id == "frost_golem" and not is_competitive_fair_mode():
				a += 8.0
			return a
		"leech":
			var l: float = float(gb["leech"])
			if str(p["class_id"]) == "dark_wizard":
				l += 2.0
			return l
		"pickup_radius":
			return 58.0 + float(passives.get("soul_vessel", 0)) * 18.0
	return 1.0

func get_effective_element(p_idx: int) -> String:
	var gb: Dictionary = compute_gear_bonuses()
	var w_elem: String = str(gb.get("weapon_element", ""))
	if not w_elem.is_empty():
		return w_elem
	if p_idx >= 0 and p_idx < players.size():
		return str(players[p_idx].get("element", "light"))
	return "light"

func add_soul_gauge(amount: float, p_idx: int = 0) -> void:
	var gain: float = amount * get_player_stat(p_idx, "soul_gain_mult")
	soul_gauge = minf(soul_gauge_max, soul_gauge + gain)

func can_trigger_soul() -> bool:
	return run_active and soul_gauge >= soul_gauge_max - 0.01

func consume_soul_gauge() -> Dictionary:
	if not can_trigger_soul():
		return {}
	soul_gauge = 0.0
	return ContentRegistry.get_soul_def(soul_id)

func add_xp(amount: int, p_idx: int = 0) -> bool:
	if loot_locked:
		return false
	team_xp += amount
	if team_xp >= team_xp_need:
		team_xp -= team_xp_need
		team_level += 1
		team_xp_need = int(round(float(team_xp_need) * XP_GROWTH_MULT + XP_GROWTH_FLAT))
		var opts: Array = roll_skill_options(p_idx, 3)
		skill_drop_requested.emit(p_idx, opts, "levelup")
		return true
	return false

func roll_skill_options(p_idx: int, count: int = 3) -> Array:
	var pool: Array[Dictionary] = []
	var p: Dictionary = players[clampi(p_idx, 0, max(0, players.size() - 1))]
	var sk_map: Dictionary = p.get("skills", {})
	var pa_map: Dictionary = p.get("passives", {})
	for sid: String in ContentRegistry.skill_order:
		var def: Dictionary = ContentRegistry.skills[sid]
		var cur: int = int(sk_map.get(sid, 0))
		if cur < int(def.get("max", 5)):
			pool.append({
				"kind": "skill",
				"id": sid,
				"name": str(def.get("name", sid)),
				"desc": str(def.get("desc", "")),
				"element": str(def.get("element", "light")),
				"next_lv": cur + 1,
			})
	for pid: String in ContentRegistry.passive_order:
		var def2: Dictionary = ContentRegistry.passives[pid]
		var cur2: int = int(pa_map.get(pid, 0))
		if cur2 < int(def2.get("max", 4)):
			pool.append({
				"kind": "passive",
				"id": pid,
				"name": str(def2.get("name", pid)),
				"desc": str(def2.get("desc", "")),
				"element": "light",
				"next_lv": cur2 + 1,
			})
	var picked: Array = []
	for _i: int in range(count):
		if pool.is_empty():
			break
		var idx: int = rng.randi_range(0, pool.size() - 1)
		picked.append(pool[idx])
		pool.remove_at(idx)
	if picked.is_empty():
		picked.append({"kind": "heal", "id": "royal_elixir", "name": "น้ำอมฤตคลานทอล", "desc": "ฟื้น HP +40 และเติมวิญญาณ +35%", "element": "light", "next_lv": 1})
	return picked

func apply_skill_option(p_idx: int, opt: Dictionary) -> void:
	if p_idx < 0 or p_idx >= players.size():
		return
	var p: Dictionary = players[p_idx]
	var kind: String = str(opt.get("kind", "skill"))
	var oid: String = str(opt.get("id", ""))
	if kind == "skill":
		var sk: Dictionary = p["skills"]
		sk[oid] = int(sk.get(oid, 0)) + 1
	elif kind == "passive":
		var pa: Dictionary = p["passives"]
		pa[oid] = int(pa.get(oid, 0)) + 1
		if oid == "vital_heart":
			p["max_hp"] = float(p["max_hp"]) + 28.0
			p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 32.0)
	else:
		p["hp"] = minf(float(p["max_hp"]), float(p["hp"]) + 40.0)
		add_soul_gauge(soul_gauge_max * 0.35, p_idx)
	hud_updated.emit()

func queue_mistake(q_data: Dictionary) -> void:
	if mode_name == "online" or q_data.is_empty():
		return
	if mistake_queue.size() >= 6:
		mistake_queue.pop_front()
	mistake_queue.append(q_data.duplicate(true))

func add_mystery_item(item: Dictionary) -> bool:
	if mystery_bag.size() >= MYSTERY_BAG_MAX:
		return false
	mystery_bag.append(item)
	return true

func appraise_next_mystery() -> Dictionary:
	if mystery_bag.is_empty():
		return {}
	var raw: Dictionary = mystery_bag.pop_front()
	raw["appraised"] = true
	run_appraised.append(raw)
	# Auto-equip mid-run in solo if slot is empty or strictly stronger
	if not is_competitive_fair_mode():
		var slot: String = str(raw.get("slot", "weapon"))
		var cur: Variant = equipped_gear.get(slot, null)
		if cur == null or int(raw.get("power_rating", 0)) > int((cur as Dictionary).get("power_rating", 0)):
			equipped_gear[slot] = raw
	return raw

func add_ore(ore_id: String, qty: int = 1) -> void:
	run_ores[ore_id] = int(run_ores.get(ore_id, 0)) + qty

func add_monster_card(monster_id: String) -> void:
	run_cards[monster_id] = int(run_cards.get(monster_id, 0)) + 1

func register_math_correct(p_idx: int) -> Dictionary:
	solved_count += 1
	streak += 1
	best_streak = max(best_streak, streak)
	var pts: int = int(round((110.0 + float(streak) * 18.0) * get_score_multiplier()))
	add_score(pts, p_idx)
	add_soul_gauge(soul_gauge_max * 0.25, p_idx)

	# Cure poison on correct answer
	if p_idx >= 0 and p_idx < players.size():
		players[p_idx]["poison_sec"] = 0.0
		players[p_idx]["barrier"] = minf(45.0, float(players[p_idx]["barrier"]) + 10.0)

	# Lift no-drop curse & decrease penalty tier
	var curse_lifted: bool = loot_locked
	loot_locked = false
	if wrong_penalty_tier > 0:
		correct_since_curse += 1
		if correct_since_curse >= 2:
			wrong_penalty_tier = 0
			correct_since_curse = 0
		else:
			wrong_penalty_tier = max(0, wrong_penalty_tier - 1)

	# Zero-pause Math Appraisal of ? Mystery Gear!
	var appraised: Dictionary = appraise_next_mystery()
	return {
		"points": pts,
		"curse_lifted": curse_lifted,
		"appraised": appraised,
	}

func register_math_wrong(q_data: Dictionary) -> void:
	wrong_count += 1
	streak = 0
	correct_since_curse = 0
	wrong_penalty_tier = mini(WRONG_PENALTY_MAX_TIER, wrong_penalty_tier + 1)
	loot_locked = true
	queue_mistake(q_data)

func get_score_multiplier() -> float:
	var m: float = 1.0
	if is_colosseum():
		m = 1.0 + float(colosseum_rank) * 0.08
	else:
		var ddef: Dictionary = ContentRegistry.get_dungeon_def(dungeon_id)
		m = float(ddef.get("score_mult", 1.0))
	if advance_mode:
		m *= 1.5
	return m

func add_score(pts: int, p_idx: int = 0) -> void:
	score += pts
	if p_idx >= 0 and p_idx < players.size():
		players[p_idx]["score"] = int(players[p_idx]["score"]) + pts

func advance_to_next_room() -> bool:
	if room_index >= room_total:
		return false
	room_index += 1
	room_kills = 0
	warp_gate_open = false
	var ddef: Dictionary = ContentRegistry.get_dungeon_def(dungeon_id)
	var rooms: Array = ddef.get("rooms", [])
	if room_index - 1 < rooms.size():
		room_goal = int(rooms[room_index - 1].get("goal_kills", 12))
	return true

func is_current_room_boss() -> bool:
	if is_colosseum():
		var rdef: Dictionary = ContentRegistry.get_colosseum_rank(colosseum_rank)
		return not str(rdef.get("boss_id", "")).is_empty() and colosseum_wave >= colosseum_waves_total
	var ddef: Dictionary = ContentRegistry.get_dungeon_def(dungeon_id)
	var rooms: Array = ddef.get("rooms", [])
	if room_index - 1 < rooms.size():
		return bool(rooms[room_index - 1].get("is_boss", false))
	return room_index >= room_total

func finish_round(won: bool, cause: String) -> void:
	if _round_ended_emitted:
		return
	_round_ended_emitted = true
	run_active = false
	var base_shards: int = int(solved_count * 4 + boss_kills * 25 + (35 if won else 10))
	if is_colosseum() and won:
		var rdef: Dictionary = ContentRegistry.get_colosseum_rank(colosseum_rank)
		base_shards += int(rdef.get("reward_shards", 30))
	shards_earned = base_shards
	round_ended.emit(won, cause)

func get_hud_payload(boss_info: Dictionary = {}) -> Dictionary:
	var p1: Dictionary = players[0] if players.size() > 0 else {}
	var p2: Dictionary = players[1] if players.size() > 1 else {}
	var ddef: Dictionary = ContentRegistry.get_dungeon_def(dungeon_id)
	var stage_label: String = ""
	if is_colosseum():
		var rdef: Dictionary = ContentRegistry.get_colosseum_rank(colosseum_rank)
		stage_label = str(rdef.get("name", "โคลอสเซียม"))
	else:
		var rooms: Array = ddef.get("rooms", [])
		var rname: String = str(rooms[room_index - 1].get("name", "ห้อง %d" % room_index)) if room_index - 1 < rooms.size() else ""
		stage_label = "%s · ห้อง %d/%d (%s)" % [str(ddef.get("name", "")), room_index, room_total, rname]
		if advance_mode:
			stage_label += " [NG+]"
	return {
		"mode": mode_name,
		"score": score,
		"timeLeft": maxf(0.0, duration_sec - elapsed_sec),
		"elapsed": elapsed_sec,
		"stageLabel": stage_label,
		"roomIndex": room_index,
		"roomTotal": room_total,
		"roomKills": room_kills,
		"roomGoal": room_goal,
		"warpOpen": warp_gate_open,
		"level": team_level,
		"xp": team_xp,
		"xpNeed": team_xp_need,
		"hp": int(round(float(p1.get("hp", 0.0)))),
		"maxHp": int(round(float(p1.get("max_hp", 100.0)))),
		"barrier": int(round(float(p1.get("barrier", 0.0)))),
		"poisoned": float(p1.get("poison_sec", 0.0)) > 0.0,
		"p2Hp": int(round(float(p2.get("hp", 0.0)))) if not p2.is_empty() else 0,
		"p2MaxHp": int(round(float(p2.get("max_hp", 100.0)))) if not p2.is_empty() else 0,
		"chargeRatio": float(p1.get("charge_ratio", 0.0)),
		"chargeTier": int(p1.get("charge_tier", 0)),
		"soulId": soul_id,
		"soulGauge": soul_gauge,
		"soulMax": soul_gauge_max,
		"soulReady": can_trigger_soul(),
		"wrongPenaltyTier": wrong_penalty_tier,
		"lootLocked": loot_locked,
		"mathQuestion": current_question.get("prompt", ""),
		"mathGrade": current_question.get("grade", "ป.4"),
		"mathTimeLeft": math_time_left,
		"mathTimeMax": math_time_max,
		"mysteryCount": mystery_bag.size(),
		"appraisedCount": run_appraised.size(),
		"oresCount": _sum_dict(run_ores),
		"cardsCount": _sum_dict(run_cards),
		"activeSkillDrops": active_skill_drops,
		"rerollsLeft": ground_rerolls_left,
		"streak": streak,
		"solved": solved_count,
		"kills": kills,
		"boss": boss_info,
		"skills": p1.get("skills", {}),
	}

func _sum_dict(d: Dictionary) -> int:
	var s: int = 0
	for v: Variant in d.values():
		s += int(v)
	return s
