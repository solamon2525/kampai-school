class_name MathDirector
extends Object
## P.4-P.6 Curriculum Math Question Generator with Constructive Thai Hints & Countdown Timers.

static func countdown_for_grade(grade_tag: String, advance_mode: bool) -> float:
	var base: float = 14.0
	if grade_tag == "ป.5":
		base = 16.0
	elif grade_tag == "ป.6":
		base = 18.0
	if advance_mode:
		base = maxf(12.0, base - 2.0)
	return base

static func next_question(rng: RandomNumberGenerator, difficulty: int, grade_filter: String, topic_filter: String, mistake_queue: Array[Dictionary], is_online: bool) -> Dictionary:
	if not is_online and not mistake_queue.is_empty() and rng.randf() < 0.45:
		var retry: Dictionary = mistake_queue.pop_front()
		retry["is_retry"] = true
		return retry

	var grade: String = "ป.4"
	if grade_filter in ["ป.4", "ป.5", "ป.6"]:
		grade = grade_filter
	else:
		if difficulty >= 4:
			grade = "ป.6"
		elif difficulty >= 2:
			grade = "ป.5"
		else:
			grade = "ป.4"

	var topic: String = topic_filter
	if topic == "all" or topic.is_empty():
		var choices: Array[String] = ["addsub", "muldiv"]
		if grade == "ป.5":
			choices = ["muldiv", "mixed", "fraction"]
		elif grade == "ป.6":
			choices = ["mixed", "fraction", "equation", "geometry"]
		topic = choices[rng.randi_range(0, choices.size() - 1)]

	var prompt: String = ""
	var ans: int = 0
	var hint: String = ""
	var distractors: Array[int] = []

	match topic:
		"addsub":
			var a: int = rng.randi_range(120, 680)
			var b: int = rng.randi_range(45, 290)
			if rng.randf() < 0.55:
				ans = a + b
				prompt = "%d + %d = ?" % [a, b]
				hint = "บวกหลักหน่วยก่อน แล้วค่อยทดไปหลักสิบและหลักร้อย"
			else:
				if a < b:
					var tmp: int = a; a = b; b = tmp
				ans = a - b
				prompt = "%d − %d = ?" % [a, b]
				hint = "ตั้งลบทีละหลัก ถ้าหลักหน่วยไม่พอให้ยืมจากหลักสิบ"
			distractors = [ans + 10, max(1, ans - 10), ans + 1, max(1, ans - 1)]
		"muldiv":
			var x: int = rng.randi_range(3, 12)
			var y: int = rng.randi_range(4, 12)
			if rng.randf() < 0.5:
				ans = x * y
				prompt = "%d × %d = ?" % [x, y]
				hint = "ท่องสูตรคูณแม่ %d หรือแยกเป็นกลุ่มย่อย" % x
				distractors = [ans + x, max(1, ans - x), ans + y, ans + 2]
			else:
				var prod: int = x * y
				ans = y
				prompt = "%d ÷ %d = ?" % [prod, x]
				hint = "คิดว่า %d คูณจำนวนใดแล้วได้เท่ากับ %d" % [x, prod]
				distractors = [ans + 1, max(1, ans - 1), ans + 2, max(1, ans - 2)]
		"mixed":
			var a2: int = rng.randi_range(3, 9)
			var b2: int = rng.randi_range(3, 9)
			var c2: int = rng.randi_range(5, 25)
			if rng.randf() < 0.5:
				ans = a2 * b2 + c2
				prompt = "(%d × %d) + %d = ?" % [a2, b2, c2]
				hint = "คำนวณในวงเล็บ (%d × %d) ก่อน แล้วค่อยบวก %d" % [a2, b2, c2]
			else:
				ans = max(1, a2 * b2 - rng.randi_range(2, min(12, a2 * b2 - 1)))
				var sub_v: int = a2 * b2 - ans
				prompt = "(%d × %d) − %d = ?" % [a2, b2, sub_v]
				hint = "หาผลคูณ %d × %d ก่อน แล้วค่อยลบออก %d" % [a2, b2, sub_v]
			distractors = [ans + a2, max(1, ans - a2), ans + 3, max(1, ans - 3)]
		"fraction":
			var den: int = [2, 3, 4, 5, 6, 8, 10][rng.randi_range(0, 6)]
			var mult: int = rng.randi_range(2, 9)
			var num: int = rng.randi_range(1, den - 1)
			var whole: int = den * mult
			ans = num * mult
			prompt = "%d/%d ของ %d = ?" % [num, den, whole]
			hint = "นำ %d หารด้วย %d ได้ %d แล้วคูณด้วย %d" % [whole, den, mult, num]
			distractors = [ans + mult, max(1, ans - mult), ans + num, max(1, ans - 1)]
		"equation":
			var k: int = rng.randi_range(2, 8)
			var x_sol: int = rng.randi_range(3, 14)
			var add_v: int = rng.randi_range(4, 20)
			var rhs: int = k * x_sol + add_v
			ans = x_sol
			prompt = "%dx + %d = %d  →  x = ?" % [k, add_v, rhs]
			hint = "ลบ %d ออกทั้งสองข้างเหลือ %d แล้วหารด้วย %d" % [add_v, rhs - add_v, k]
			distractors = [ans + 1, max(1, ans - 1), ans + 2, max(1, ans - 2)]
		_:
			# geometry: area / perimeter
			var w: int = rng.randi_range(4, 14)
			var h: int = rng.randi_range(3, 11)
			if rng.randf() < 0.5:
				ans = w * h
				prompt = "พื้นที่สี่เหลี่ยมผืนผ้า %d × %d = ?" % [w, h]
				hint = "พื้นที่สี่เหลี่ยมผืนผ้า = กว้าง × ยาว"
				distractors = [2 * (w + h), ans + w, max(1, ans - h)]
			else:
				ans = 2 * (w + h)
				prompt = "เส้นรอบรูปสี่เหลี่ยม กว้าง %d ยาว %d = ?" % [w, h]
				hint = "เส้นรอบรูป = 2 × (กว้าง + ยาว)"
				distractors = [w + h, w * h, ans + 2]

	var opts: Array[int] = [ans]
	for d: int in distractors:
		if d > 0 and not opts.has(d):
			opts.append(d)
		if opts.size() >= 3:
			break
	var bump: int = 2
	while opts.size() < 3:
		if not opts.has(ans + bump):
			opts.append(ans + bump)
		bump += 1
	# Deterministic shuffle
	for i: int in range(opts.size() - 1, 0, -1):
		var j: int = rng.randi_range(0, i)
		var t: int = opts[i]; opts[i] = opts[j]; opts[j] = t

	return {
		"prompt": prompt,
		"answer": ans,
		"options": opts,
		"grade": grade,
		"topic": topic,
		"hint": hint,
		"is_retry": false,
	}
