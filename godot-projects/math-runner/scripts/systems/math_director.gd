class_name MathDirector
extends RefCounted
## Deterministic Elementary Math Director (สพฐ. ป.1–ป.6 + Equation '?').
## Supports Spaced Re-Queue (offset +2, max_retries=2 in solo, 0 in competitive),
## 4 Operator Synergies (+, -, ×, ÷), Mistake Log, and Topic Stats.

const SYNERGY_BY_OP: Dictionary = {
	"+": "heart_spark",
	"-": "obstacle_cutter",
	"×": "score_surge",
	"÷": "chrono_lens",
}
const ALL_OPS: Array[String] = ["+", "-", "×", "÷"]
const DEFAULT_MAX_RETRIES: int = 2
const REQUEUE_OFFSET: int = 2

var _rng: RandomNumberGenerator = RandomNumberGenerator.new()
var _grade_filter: String = "auto"
var _math_mode: String = "mixed"
var _difficulty: String = "easy"
var _equation_mode: bool = false
var _competitive: bool = false
var _max_choices: int = 4
var _max_retries: int = DEFAULT_MAX_RETRIES
var _fever_threshold: int = 4

var _served_index: int = 0
var _requeue: Array[Dictionary] = []
var _retry_counts: Dictionary = {}
var _mistake_log: Array[Dictionary] = []
var _topic_stats: Dictionary = {}
var _total_answered: int = 0
var _total_correct: int = 0
var _streak: int = 0
var _max_streak: int = 0
var _fever_active: bool = false
var _last_op: String = ""
var _op_streak: int = 0
var _active_synergy: String = ""

static func normalize_op(op: String) -> String:
	var s: String = op.strip_edges()
	if s == "−" or s == "–":
		return "-"
	if s == "*" or s == "x" or s == "X":
		return "×"
	if s == "/":
		return "÷"
	return s

static func _resolve_grade_band(grade_filter: String, difficulty: String) -> String:
	if grade_filter == "p1_p2" or grade_filter == "p3_p4" or grade_filter == "p5_p6":
		return grade_filter
	if difficulty == "very_easy":
		return "p1_p2"
	if difficulty == "hard":
		return "p5_p6"
	return "p3_p4"

static func _shuffle_ints(arr: Array[int], rng: RandomNumberGenerator) -> Array[int]:
	var copy: Array[int] = arr.duplicate()
	for i: int in range(copy.size() - 1, 0, -1):
		var j: int = rng.randi_range(0, i)
		var tmp: int = copy[i]
		copy[i] = copy[j]
		copy[j] = tmp
	return copy

static func _build_choices(target: int, max_choices: int, rng: RandomNumberGenerator) -> Array[int]:
	var count: int = clampi(max_choices, 2, 4)
	var used: Dictionary = {target: true}
	var distractors: Array[int] = []
	var tries: int = 0
	while distractors.size() < count + 2 and tries < 32:
		tries += 1
		var step: int = rng.randi_range(1, 6)
		var sign_v: int = 1 if rng.randi_range(0, 1) == 0 else -1
		var cand: int = target + step * sign_v
		if cand >= 0 and not used.has(cand):
			used[cand] = true
			distractors.append(cand)
	for offset: int in [10, -10, 2, -2, 3, -3, 1, 4, 5, 7, 8, 9]:
		if distractors.size() >= count - 1:
			break
		var cand: int = target + offset
		if cand >= 0 and not used.has(cand):
			used[cand] = true
			distractors.append(cand)
	var fallback: int = 1
	while distractors.size() < count - 1:
		if not used.has(target + fallback):
			used[target + fallback] = true
			distractors.append(target + fallback)
		fallback += 1
	var final_arr: Array[int] = [target]
	for k: int in range(count - 1):
		final_arr.append(distractors[k])
	return _shuffle_ints(final_arr, rng)

static func _build_explain(a: int, b: int, op: String, ans: int, target: int, is_eq: bool) -> String:
	if is_eq:
		if op == "+":
			var other: int = b if target == a else a
			return "หาตัวไม่ทราบค่า: %d − %d = %d (ตรวจ: %d + %d = %d)" % [ans, other, target, a, b, ans]
		if op == "-":
			if target == a:
				return "หาตัวตั้ง: %d + %d = %d (ตรวจ: %d − %d = %d)" % [ans, b, target, a, b, ans]
			return "หาตัวลบ: %d − %d = %d (ตรวจ: %d − %d = %d)" % [a, ans, target, a, b, ans]
		if op == "×":
			var other_m: int = b if target == a else a
			return "หาตัวไม่ทราบค่า: %d ÷ %d = %d (เพราะ %d × %d = %d)" % [ans, maxi(1, other_m), target, a, b, ans]
		if target == a:
			return "หาตัวตั้ง: %d × %d = %d (ตรวจ: %d ÷ %d = %d)" % [ans, b, target, a, b, ans]
		return "หาตัวหาร: %d ÷ %d = %d (ตรวจ: %d ÷ %d = %d)" % [a, maxi(1, ans), target, a, b, ans]

	if op == "+":
		return "%d + %d = นับเพิ่มจาก %d อีก %d ได้ %d" % [a, b, a, b, ans]
	if op == "-":
		return "%d − %d = หักออก %d จาก %d เหลือ %d" % [a, b, b, a, ans]
	if op == "×":
		if b <= 5:
			return "%d × %d = บวก %d ซ้ำ %d ครั้ง ได้ %d" % [a, b, a, b, ans]
		return "%d × %d = (%d × 5) + (%d × %d) = %d" % [a, b, a, a, b - 5, ans]
	return "%d ÷ %d = %d (เพราะ %d × %d = %d)" % [a, b, ans, b, ans, a]

static func generate_problem(
	rng: RandomNumberGenerator,
	grade_filter: String = "auto",
	math_mode: String = "mixed",
	difficulty: String = "easy",
	force_equation: bool = false,
	max_choices: int = 4
) -> Dictionary:
	var band: String = _resolve_grade_band(grade_filter, difficulty)
	var mode_norm: String = math_mode.to_lower().strip_edges()
	var is_eq: bool = force_equation or mode_norm == "equation"
	if not is_eq and difficulty == "hard" and rng.randf() < 0.35:
		is_eq = true

	var choice_op: String = "+"
	if mode_norm == "add":
		choice_op = "+"
	elif mode_norm == "sub":
		choice_op = "-"
	elif mode_norm == "mul":
		choice_op = "×"
	elif mode_norm == "div":
		choice_op = "÷"
	else:
		choice_op = ALL_OPS[rng.randi_range(0, ALL_OPS.size() - 1)]

	# Friendly integer percentages & unit fractions for ป.5–ป.6
	if band == "p5_p6" and not is_eq and (mode_norm == "mixed" or mode_norm == "mix" or mode_norm == "mul" or mode_norm == "div"):
		var special_roll: float = rng.randf()
		if special_roll < 0.16:
			var pct_list: Array[int] = [10, 20, 25, 50]
			var pct: int = pct_list[rng.randi_range(0, pct_list.size() - 1)]
			var base_step: int = 20 if pct == 25 else (10 if pct == 10 else (5 if pct == 20 else 2))
			var base_val: int = base_step * rng.randi_range(1, 6)
			var pct_ans: int = int(round(float(base_val * pct) / 100.0))
			# Ensure clean integer division by construction
			if pct == 25:
				base_val = 4 * rng.randi_range(2, 20)
				pct_ans = int(base_val / 4)
			elif pct == 50:
				base_val = 2 * rng.randi_range(3, 40)
				pct_ans = int(base_val / 2)
			elif pct == 20:
				base_val = 5 * rng.randi_range(2, 16)
				pct_ans = int(base_val / 5)
			else:
				base_val = 10 * rng.randi_range(1, 12)
				pct_ans = int(base_val / 10)
			var pct_prompt: String = "%d%% ของ %d = ?" % [pct, base_val]
			var pct_explain: String = "%d%% ของ %d = (%d × %d) ÷ 100 = %d" % [pct, base_val, base_val, pct, pct_ans]
			return {
				"id": "mr-pct-%d-%d" % [pct, base_val],
				"prompt": pct_prompt,
				"op": "×",
				"answer": pct_ans,
				"choices": _build_choices(pct_ans, max_choices, rng),
				"explain": pct_explain,
				"difficulty": difficulty,
				"is_equation": false,
				"grade_band": band,
			}
		elif special_roll < 0.30:
			var dens: Array[int] = [2, 4, 5, 10]
			var den: int = dens[rng.randi_range(0, dens.size() - 1)]
			var q_val: int = rng.randi_range(2, 15)
			var whole: int = den * q_val
			var frac_prompt: String = "1/%d ของ %d = ?" % [den, whole]
			var frac_explain: String = "1/%d ของ %d = %d ÷ %d = %d" % [den, whole, whole, den, q_val]
			return {
				"id": "mr-frac-%d-%d" % [den, whole],
				"prompt": frac_prompt,
				"op": "÷",
				"answer": q_val,
				"choices": _build_choices(q_val, max_choices, rng),
				"explain": frac_explain,
				"difficulty": difficulty,
				"is_equation": false,
				"grade_band": band,
			}

	var a: int = 2
	var b: int = 2
	var ans: int = 4
	if choice_op == "+":
		if band == "p1_p2":
			a = rng.randi_range(1, 12)
			b = rng.randi_range(1, 9)
		elif band == "p3_p4":
			a = rng.randi_range(10, 45)
			b = rng.randi_range(4, 29)
		else:
			a = rng.randi_range(25, 95)
			b = rng.randi_range(12, 75)
		ans = a + b
	elif choice_op == "-":
		if band == "p1_p2":
			a = rng.randi_range(5, 20)
			b = rng.randi_range(1, a - 1)
		elif band == "p3_p4":
			a = rng.randi_range(20, 65)
			b = rng.randi_range(5, a - 2)
		else:
			a = rng.randi_range(45, 140)
			b = rng.randi_range(12, a - 5)
		ans = a - b
	elif choice_op == "×":
		if band == "p1_p2":
			var small_set: Array[int] = [2, 5, 10]
			a = small_set[rng.randi_range(0, small_set.size() - 1)]
			b = rng.randi_range(1, 9)
		elif band == "p3_p4":
			a = rng.randi_range(2, 9)
			b = rng.randi_range(2, 10)
		else:
			a = rng.randi_range(4, 12)
			b = rng.randi_range(3, 12)
		ans = a * b
	else:
		# Exact integer division
		if band == "p1_p2":
			b = rng.randi_range(2, 5)
			ans = rng.randi_range(1, 8)
		elif band == "p3_p4":
			b = rng.randi_range(2, 9)
			ans = rng.randi_range(2, 10)
		else:
			b = rng.randi_range(3, 12)
			ans = rng.randi_range(2, 12)
		a = b * ans

	var target: int = ans
	var display_op: String = "−" if choice_op == "-" else choice_op
	var prompt: String = "%d %s %d = ?" % [a, display_op, b]
	if is_eq:
		if rng.randi_range(0, 1) == 0:
			prompt = "? %s %d = %d" % [display_op, b, ans]
			target = a
		else:
			prompt = "%d %s ? = %d" % [a, display_op, ans]
			target = b

	var choices: Array[int] = _build_choices(target, max_choices, rng)
	var explain: String = _build_explain(a, b, choice_op, ans, target, is_eq)
	var pid: String = "mr-%s-%d-%d-%s-%d" % [band, a, b, "eq" if is_eq else "std", target]
	if choice_op == "+":
		pid += "-add"
	elif choice_op == "-":
		pid += "-sub"
	elif choice_op == "×":
		pid += "-mul"
	else:
		pid += "-div"

	return {
		"id": pid,
		"prompt": prompt,
		"op": choice_op,
		"answer": target,
		"choices": choices,
		"explain": explain,
		"difficulty": difficulty,
		"is_equation": is_eq,
		"grade_band": band,
	}

func begin_session(rng: RandomNumberGenerator, cfg: Dictionary = {}) -> void:
	_rng = rng if rng != null else RandomNumberGenerator.new()
	_grade_filter = str(cfg.get("grade_filter", "auto"))
	_math_mode = str(cfg.get("math_mode", "mixed"))
	_difficulty = str(cfg.get("difficulty", "easy"))
	_equation_mode = bool(cfg.get("equation_mode", false))
	_competitive = bool(cfg.get("competitive", false))
	_max_choices = clampi(int(cfg.get("max_choices", 4)), 2, 4)
	_max_retries = 0 if _competitive else DEFAULT_MAX_RETRIES
	_fever_threshold = maxi(2, int(cfg.get("fever_threshold", 4)))

	_served_index = 0
	_requeue.clear()
	_retry_counts.clear()
	_mistake_log.clear()
	_topic_stats.clear()
	for op: String in ALL_OPS:
		_topic_stats[op] = {"correct": 0, "wrong": 0, "total": 0}
	_total_answered = 0
	_total_correct = 0
	_streak = 0
	_max_streak = 0
	_fever_active = false
	_last_op = ""
	_op_streak = 0
	_active_synergy = ""

func next_problem(force_equation_override: bool = false, max_choices_override: int = -1) -> Dictionary:
	var due_idx: int = -1
	for i: int in range(_requeue.size()):
		if int((_requeue[i] as Dictionary).get("due_index", 999999)) <= _served_index:
			due_idx = i
			break

	var prob: Dictionary
	if due_idx >= 0:
		var req_entry: Dictionary = _requeue[due_idx]
		_requeue.remove_at(due_idx)
		prob = (req_entry["problem"] as Dictionary).duplicate(true)
	else:
		var mc: int = max_choices_override if max_choices_override >= 2 else _max_choices
		var eq: bool = force_equation_override or _equation_mode
		prob = generate_problem(_rng, _grade_filter, _math_mode, _difficulty, eq, mc)
		# Attach unique session sequence tag so distinct generated problems never share retry IDs.
		prob["id"] = "%s-s%d" % [str(prob.get("id", "mr")), _served_index]

	prob["_served_index"] = _served_index
	_served_index += 1
	return prob.duplicate(true)

func record_answer(problem: Dictionary, is_correct: bool) -> Dictionary:
	var op: String = normalize_op(str(problem.get("op", "+")))
	if not _topic_stats.has(op):
		_topic_stats[op] = {"correct": 0, "wrong": 0, "total": 0}
	var stat: Dictionary = _topic_stats[op] as Dictionary
	stat["total"] = int(stat.get("total", 0)) + 1
	_total_answered += 1

	var re_queued: bool = false
	var synergy_triggered: String = ""
	var explain: String = str(problem.get("explain", ""))
	if explain.length() < 8:
		explain = "ลองทบทวนคำตอบที่ถูกต้องคือ %d" % int(problem.get("answer", 0))

	if is_correct:
		stat["correct"] = int(stat.get("correct", 0)) + 1
		_total_correct += 1
		_streak += 1
		if _streak > _max_streak:
			_max_streak = _streak
		_fever_active = (_streak >= _fever_threshold)
		if op == _last_op:
			_op_streak += 1
		else:
			_last_op = op
			_op_streak = 1
		if _op_streak >= 2:
			synergy_triggered = str(SYNERGY_BY_OP.get(op, ""))
			_active_synergy = synergy_triggered
			_op_streak = 0
	else:
		stat["wrong"] = int(stat.get("wrong", 0)) + 1
		_streak = 0
		_fever_active = false
		_last_op = ""
		_op_streak = 0
		_active_synergy = ""

		_mistake_log.append({
			"id": str(problem.get("id", "")),
			"prompt": str(problem.get("prompt", "")),
			"op": op,
			"answer": int(problem.get("answer", 0)),
			"explain": explain,
			"grade_band": str(problem.get("grade_band", _grade_filter)),
		})

		if not _competitive:
			var pid: String = str(problem.get("id", ""))
			var prev_retries: int = int(_retry_counts.get(pid, 0))
			if prev_retries < _max_retries:
				_retry_counts[pid] = prev_retries + 1
				var served_at: int = int(problem.get("_served_index", _served_index - 1))
				_requeue.append({
					"due_index": served_at + REQUEUE_OFFSET,
					"problem": problem.duplicate(true),
				})
				re_queued = true

	var mastery_pct: int = get_mastery_pct()
	return {
		"streak": _streak,
		"fever": _fever_active,
		"re_queued": re_queued,
		"explain": explain,
		"synergy_triggered": synergy_triggered,
		"mastery_pct": mastery_pct,
	}

func get_mistake_log() -> Array[Dictionary]:
	return _mistake_log.duplicate(true)

func get_topic_stats() -> Dictionary:
	return _topic_stats.duplicate(true)

func get_mastery_pct() -> int:
	if _total_answered <= 0:
		return 0
	return int(round(100.0 * float(_total_correct) / float(_total_answered)))

func get_streak() -> int:
	return _streak

func is_fever_active() -> bool:
	return _fever_active

func get_active_synergy() -> String:
	return _active_synergy
