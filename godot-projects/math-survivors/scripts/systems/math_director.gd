class_name MathDirector
extends RefCounted
## Curriculum-aware Math Question Engine + Operator Combat Synergies.
## Supports Grade filter (auto / p4 / p5 / p6), Topic filter (all / add_sub /
## mul_div / mix_eq / pct_frac / geometry), deterministic competitive parity,
## per-topic mastery tracking, and missed-question diagnostics.

const OPERATOR_SYNERGIES: Dictionary = {
	"add": {"id": "overcharge", "name": "⚡ เกราะบวกพลัง (+15 Barrier)", "color": "#4ade80", "dur": 6.0},
	"sub": {"id": "shred", "name": "🔻 ลบเกราะศัตรู (+30% ดาเมจ)", "color": "#c084fc", "dur": 6.0},
	"mul": {"id": "surge", "name": "💥 คูณคริติคอล (+35% Crit)", "color": "#facc15", "dur": 6.0},
	"div": {"id": "pierce", "name": "🗡️ หารทะลุโล่ (เจาะเกราะ 100%)", "color": "#38bdf8", "dur": 6.0},
	"mix": {"id": "execute", "name": "☠️ ปิดฉากสมการ (Execute <25%)", "color": "#fb7185", "dur": 6.0},
	"eq": {"id": "execute", "name": "☠️ ปิดฉากสมการ (Execute <25%)", "color": "#fb7185", "dur": 6.0},
	"pct": {"id": "execute", "name": "☠️ ปิดฉากสมการ (Execute <25%)", "color": "#fb7185", "dur": 6.0},
	"frac": {"id": "pierce", "name": "🗡️ หารทะลุโล่ (เจาะเกราะ 100%)", "color": "#2dd4bf", "dur": 6.0},
	"geo": {"id": "overcharge", "name": "📐 เกราะเรขาคณิต (+18 Barrier)", "color": "#67e8f9", "dur": 6.0},
}

static func get_synergy_for_op(op: String) -> Dictionary:
	return OPERATOR_SYNERGIES.get(op, OPERATOR_SYNERGIES["add"]) as Dictionary

static func build_hint(q_data: Dictionary) -> String:
	var op: String = str(q_data.get("op", "add"))
	match op:
		"add":
			return "แยกบวกหลักร้อย หลักสิบ และหลักหน่วยทีละขั้น"
		"sub":
			return "ลองตรวจคำตอบด้วยการนำคำตอบไปบวกกับตัวลบ"
		"mul":
			return "แยกตัวคูณเป็นหลักสิบกับหลักหน่วยแล้วค่อยนำมารวมกัน"
		"div":
			return "คิดว่าตัวหารคูณอะไรได้เท่ากับตัวตั้ง"
		"mix":
			return "ทำในวงเล็บก่อน จากนั้นคูณหรือหารก่อนบวกและลบ"
		"eq":
			return "ย้ายข้างตัวเลขไปทำเครื่องหมายตรงข้าม (คูณเปลี่ยนเป็นหาร)"
		"pct":
			return "หา 10% หรือ 25% ของจำนวนนั้นก่อนแล้วค่อยปรับสัดส่วน"
		"frac":
			return "หารจำนวนทั้งหมดด้วยตัวส่วนก่อน แล้วจึงคูณด้วยตัวเศษ"
		"geo":
			return "จำสูตร: พื้นที่สี่เหลี่ยม = กว้าง × ยาว | มุมภายในสามเหลี่ยมรวมกัน = 180°"
		_:
			return "ตรวจสอบลำดับการคำนวณทีละขั้นอีกครั้ง"

static func generate_question(act: int, rng: RandomNumberGenerator, grade_filter: String = "auto", topic_filter: String = "all") -> Dictionary:
	var eff_act: int = act
	if grade_filter == "p4":
		eff_act = 1
	elif grade_filter == "p5":
		eff_act = 2
	elif grade_filter == "p6":
		eff_act = 3

	var topic: String = topic_filter
	if topic == "all" or topic.is_empty():
		return _generate_by_act(eff_act, rng)

	match topic:
		"add_sub":
			return _gen_add_sub(eff_act, rng)
		"mul_div":
			return _gen_mul_div(eff_act, rng)
		"mix_eq":
			return _gen_mix_eq(eff_act, rng)
		"pct_frac":
			return _gen_pct_frac(eff_act, rng)
		"geometry":
			return _gen_geometry(eff_act, rng)
		_:
			return _generate_by_act(eff_act, rng)

static func _generate_by_act(act: int, r: RandomNumberGenerator) -> Dictionary:
	var pick: float = r.randf()
	if act <= 1:
		if pick < 0.25:
			return _gen_add(1, r)
		elif pick < 0.50:
			return _gen_sub(1, r)
		elif pick < 0.72:
			return _gen_mul(1, r)
		elif pick < 0.88:
			return _gen_div(1, r)
		else:
			return _gen_geometry(1, r)
	elif act == 2:
		if pick < 0.24:
			return _gen_mul(2, r)
		elif pick < 0.46:
			return _gen_div(2, r)
		elif pick < 0.68:
			return _gen_mix(2, r)
		elif pick < 0.84:
			return _gen_frac(2, r)
		else:
			return _gen_geometry(2, r)
	else:
		if pick < 0.24:
			return _gen_eq(3, r)
		elif pick < 0.46:
			return _gen_mix(3, r)
		elif pick < 0.64:
			return _gen_pct(3, r)
		elif pick < 0.82:
			return _gen_frac(3, r)
		else:
			return _gen_geometry(3, r)

static func _gen_add_sub(act: int, r: RandomNumberGenerator) -> Dictionary:
	return _gen_add(act, r) if r.randf() < 0.5 else _gen_sub(act, r)

static func _gen_mul_div(act: int, r: RandomNumberGenerator) -> Dictionary:
	return _gen_mul(act, r) if r.randf() < 0.5 else _gen_div(act, r)

static func _gen_mix_eq(act: int, r: RandomNumberGenerator) -> Dictionary:
	return _gen_eq(act, r) if (act >= 3 or r.randf() < 0.45) else _gen_mix(act, r)

static func _gen_pct_frac(act: int, r: RandomNumberGenerator) -> Dictionary:
	return _gen_pct(act, r) if r.randf() < 0.5 else _gen_frac(act, r)

static func _gen_add(act: int, r: RandomNumberGenerator) -> Dictionary:
	var hi: int = 68 if act <= 1 else (95 if act == 2 else 140)
	var a: int = r.randi_range(12, hi) * 10 + r.randi_range(1, 9)
	var b: int = r.randi_range(11, maxi(25, hi - 15)) * 10 + r.randi_range(1, 9)
	var ans: int = a + b
	return _pack(_grade_lbl(act), "add", "%d + %d = ?" % [a, b], ans, "%d + %d = %d" % [a, b, ans], r)

static func _gen_sub(act: int, r: RandomNumberGenerator) -> Dictionary:
	var b: int = r.randi_range(120, 480 if act <= 1 else 780)
	var ans: int = r.randi_range(130, 520 if act <= 1 else 820)
	var a: int = b + ans
	return _pack(_grade_lbl(act), "sub", "%d − %d = ?" % [a, b], ans, "%d − %d = %d" % [a, b, ans], r)

static func _gen_mul(act: int, r: RandomNumberGenerator) -> Dictionary:
	var a: int = r.randi_range(12, 36) if act <= 1 else r.randi_range(14, 38)
	var b: int = r.randi_range(4, 9) if act <= 1 else r.randi_range(11, 19)
	var ans: int = a * b
	return _pack(_grade_lbl(act), "mul", "%d × %d = ?" % [a, b], ans, "%d × %d = %d" % [a, b, ans], r)

static func _gen_div(act: int, r: RandomNumberGenerator) -> Dictionary:
	var b: int = r.randi_range(4, 12) if act <= 1 else r.randi_range(11, 25)
	var ans: int = r.randi_range(6, 18) if act <= 1 else r.randi_range(8, 24)
	var a: int = b * ans
	return _pack(_grade_lbl(act), "div", "%d ÷ %d = ?" % [a, b], ans, "%d × %d = %d ดังนั้นตอบ %d" % [b, ans, a, ans], r)

static func _gen_mix(act: int, r: RandomNumberGenerator) -> Dictionary:
	if act <= 2:
		if r.randf() < 0.5:
			var a: int = r.randi_range(18, 52)
			var b: int = r.randi_range(12, 38)
			var c: int = r.randi_range(3, 7)
			var ans: int = (a + b) * c
			return _pack(_grade_lbl(act), "mix", "(%d + %d) × %d = ?" % [a, b, c], ans, "ในวงเล็บก่อน: %d × %d = %d" % [a + b, c, ans], r)
		var a2: int = r.randi_range(8, 16)
		var b2: int = r.randi_range(5, 9)
		var c2: int = r.randi_range(25, 95)
		var ans2: int = a2 * b2 + c2
		return _pack(_grade_lbl(act), "mix", "%d × %d + %d = ?" % [a2, b2, c2], ans2, "คูณก่อนบวก: %d + %d = %d" % [a2 * b2, c2, ans2], r)
	var a3: int = r.randi_range(150, 320)
	var b3: int = r.randi_range(6, 15)
	var c3: int = r.randi_range(4, 12)
	var prod: int = b3 * c3
	if a3 > prod:
		var ans3: int = a3 - prod
		return _pack("ป.6", "mix", "%d − %d × %d = ?" % [a3, b3, c3], ans3, "คูณก่อนลบ: %d − %d = %d" % [a3, prod, ans3], r)
	var ans4: int = prod + a3
	return _pack("ป.6", "mix", "%d × %d + %d = ?" % [b3, c3, a3], ans4, "%d + %d = %d" % [prod, a3, ans4], r)

static func _gen_eq(act: int, r: RandomNumberGenerator) -> Dictionary:
	if r.randf() < 0.55:
		var x: int = r.randi_range(9, 26)
		var k: int = r.randi_range(6, 16)
		var rhs: int = x * k
		return _pack(_grade_lbl(maxi(2, act)), "eq", "□ × %d = %d (หา □)" % [k, rhs], x, "%d ÷ %d = %d" % [rhs, k, x], r)
	var x2: int = r.randi_range(18, 95)
	var k2: int = r.randi_range(15, 75)
	var rhs2: int = x2 + k2
	return _pack(_grade_lbl(maxi(2, act)), "eq", "□ + %d = %d (หา □)" % [k2, rhs2], x2, "%d − %d = %d" % [rhs2, k2, x2], r)

static func _gen_pct(act: int, r: RandomNumberGenerator) -> Dictionary:
	var pct_list: Array = [10, 20, 25, 50] if act <= 2 else [10, 15, 20, 25, 30, 50, 75]
	var pct: int = int(pct_list[r.randi() % pct_list.size()])
	var base: int = r.randi_range(2, 16) * 20
	var ans: int = int(round(float(pct * base) / 100.0))
	return _pack(_grade_lbl(maxi(2, act)), "pct", "%d%% ของ %d = ?" % [pct, base], ans, "(%d × %d) ÷ 100 = %d" % [pct, base, ans], r)

static func _gen_frac(act: int, r: RandomNumberGenerator) -> Dictionary:
	if r.randf() < 0.65:
		var denoms: Array = [2, 3, 4, 5] if act <= 2 else [3, 4, 5, 6, 8, 10]
		var den: int = int(denoms[r.randi() % denoms.size()])
		var num: int = r.randi_range(1, den - 1)
		var unit_val: int = r.randi_range(4, 18)
		var whole: int = den * unit_val
		var ans: int = num * unit_val
		return _pack(_grade_lbl(maxi(2, act)), "frac", "%d/%d ของ %d = ?" % [num, den, whole], ans, "(%d ÷ %d) × %d = %d" % [whole, den, num, ans], r)
	# Decimal × 10 / 100 integer result (e.g. 2.5 × 4 = 10 or 0.5 × 24 = 12)
	var halves: int = r.randi_range(3, 19)
	var mult: int = r.randi_range(2, 8) * 2
	var ans2: int = (halves * mult) / 2
	var dec_txt: String = "%.1f" % (float(halves) * 0.5)
	return _pack(_grade_lbl(maxi(2, act)), "frac", "%s × %d = ?" % [dec_txt, mult], ans2, "%s × %d = %d" % [dec_txt, mult, ans2], r)

static func _gen_geometry(act: int, r: RandomNumberGenerator) -> Dictionary:
	var roll: float = r.randf()
	if roll < 0.38:
		var w: int = r.randi_range(4, 16)
		var h: int = r.randi_range(3, 14)
		var area: int = w * h
		return _pack(_grade_lbl(act), "geo", "พื้นที่สี่เหลี่ยม %d × %d = ?" % [w, h], area, "กว้าง × ยาว = %d × %d = %d" % [w, h, area], r)
	elif roll < 0.72:
		var w2: int = r.randi_range(5, 18)
		var h2: int = r.randi_range(4, 15)
		var perim: int = 2 * (w2 + h2)
		return _pack(_grade_lbl(act), "geo", "เส้นรอบรูปสี่เหลี่ยม กว้าง %d ยาว %d = ?" % [w2, h2], perim, "2 × (%d + %d) = %d" % [w2, h2, perim], r)
	else:
		var a1: int = r.randi_range(30, 80)
		var a2: int = r.randi_range(30, 75)
		var a3: int = 180 - a1 - a2
		return _pack(_grade_lbl(maxi(2, act)), "geo", "มุมสามเหลี่ยม: %d°, %d°, มุมที่ 3 = ?°" % [a1, a2], a3, "180 − (%d + %d) = %d°" % [a1, a2, a3], r)

static func _grade_lbl(act: int) -> String:
	return "ป.4" if act <= 1 else ("ป.5" if act == 2 else "ป.6")

static func _pack(grade: String, op: String, prompt: String, ans: int, explain: String, r: RandomNumberGenerator) -> Dictionary:
	var choices: Array[int] = _build_choices(r, ans, op)
	var syn: Dictionary = get_synergy_for_op(op)
	return {
		"grade": grade,
		"op": op,
		"prompt": prompt,
		"answer": ans,
		"choices": choices,
		"explain": explain,
		"synergyId": str(syn["id"]),
		"synergyName": str(syn["name"]),
	}

static func _build_choices(r: RandomNumberGenerator, ans: int, op: String) -> Array[int]:
	var out: Array[int] = [ans]
	var deltas: Array = [1, -1, 2, -2, 10, -10, 5, -5, 4, -4, 12, -12] if (op == "mul" or op == "div" or op == "geo" or op == "frac") else [10, -10, 1, -1, 20, -20, 2, -2, 100, -100, 5, -5]
	var guard: int = 0
	while out.size() < 3 and guard < 40:
		guard += 1
		var cand: int = ans + int(deltas[r.randi() % deltas.size()])
		if cand > 0 and not out.has(cand):
			out.append(cand)
	while out.size() < 3:
		out.append(ans + out.size() * 3)
	for i: int in range(out.size() - 1, 0, -1):
		var j: int = r.randi() % (i + 1)
		var tmp: int = out[i]
		out[i] = out[j]
		out[j] = tmp
	return out
