/* data.js — คลังโจทย์ Deterministic + Thai Hint Explanations สำหรับ Math Runner */
window.GAME_DATA = {
  _rand: function (customRng) {
    if (customRng && typeof customRng.next === 'function') {
      var v = Number(customRng.next());
      return (!Number.isFinite(v) || v < 0) ? 0 : (v >= 1 ? 0.999999 : v);
    }
    if (typeof customRng === 'function') {
      var f = Number(customRng());
      return (!Number.isFinite(f) || f < 0) ? 0 : (f >= 1 ? 0.999999 : f);
    }
    return Math.random();
  },

  _shuffle: function (arr, customRng) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(this._rand(customRng) * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  },

  buildExplain: function (A, B, Op, Ans, Target, isEquationMode) {
    if (isEquationMode) {
      if (Op === '×') {
        var otherMul = Target === A ? B : A;
        return 'หาตัวไม่ทราบค่า: ' + Ans + ' ÷ ' + otherMul + ' = ' + Target + ' (เพราะ ' + A + ' × ' + B + ' = ' + Ans + ')';
      }
      if (Op === '+') {
        var otherAdd = Target === A ? B : A;
        return 'หาตัวไม่ทราบค่า: ' + Ans + ' − ' + otherAdd + ' = ' + Target + ' (ตรวจ: ' + A + ' + ' + B + ' = ' + Ans + ')';
      }
      if (Op === '-') {
        return Target === A
          ? 'หาตัวตั้ง: ' + Ans + ' + ' + B + ' = ' + Target + ' (ตรวจ: ' + A + ' − ' + B + ' = ' + Ans + ')'
          : 'หาตัวลบ: ' + A + ' − ' + Ans + ' = ' + Target + ' (ตรวจ: ' + A + ' − ' + B + ' = ' + Ans + ')';
      }
      if (Op === '÷') {
        return Target === A
          ? 'หาตัวตั้ง: ' + Ans + ' × ' + B + ' = ' + Target
          : 'หาตัวหาร: ' + A + ' ÷ ' + Ans + ' = ' + Target;
      }
    }

    if (Op === '×') {
      if (B <= 3) {
        var parts = [];
        for (var i = 0; i < B; i++) parts.push(A);
        return A + ' × ' + B + ' = ' + parts.join(' + ') + ' = ' + Ans;
      }
      if (B >= 6 && B <= 9) {
        var rem = B - 5;
        return A + ' × ' + B + ' = (' + A + ' × 5) + (' + A + ' × ' + rem + ') = ' + (A * 5) + ' + ' + (A * rem) + ' = ' + Ans;
      }
      if (B === 10) return A + ' × 10 = เติม 0 ต่อท้าย ' + A + ' = ' + Ans;
      if (B > 10) return A + ' × ' + B + ' = (' + A + ' × 10) + (' + A + ' × ' + (B - 10) + ') = ' + (A * 10) + ' + ' + (A * (B - 10)) + ' = ' + Ans;
      return A + ' × ' + B + ' = นับกลุ่มละ ' + A + ' จำนวน ' + B + ' กลุ่ม ได้ ' + Ans;
    }
    if (Op === '+') {
      return A + ' + ' + B + ' = นับเพิ่มจาก ' + A + ' ไปอีก ' + B + ' ได้ ' + Ans;
    }
    if (Op === '-') {
      return A + ' − ' + B + ' = หักออก ' + B + ' จาก ' + A + ' เหลือ ' + Ans;
    }
    return A + ' ÷ ' + B + ' = ' + Ans + ' (เพราะ ' + B + ' × ' + Ans + ' = ' + A + ')';
  },

  generateChoices: function (target, customRng, opts) {
    var self = this;
    var o = opts || {};
    var maxChoices = o.maxChoices === 2 ? 2 : 4;
    var used = {};
    used[target] = true;
    var distractors = [];
    var targetStr = String(target);

    var pushCand = function (v) {
      var n = Math.round(Number(v));
      if (Number.isInteger(n) && n >= 0 && n !== target && !used[n]) {
        used[n] = true;
        distractors.push(n);
      }
    };

    var tries = 0;
    while (distractors.length < 5 && tries < 24) {
      tries++;
      var diff = Math.floor(self._rand(customRng) * 5) + 1;
      var sign = self._rand(customRng) < 0.5 ? 1 : -1;
      pushCand(target + diff * sign);
    }

    pushCand(target + (self._rand(customRng) < 0.5 ? 10 : -10));
    if (targetStr.length >= 2) {
      var rev = parseInt(targetStr.split('').reverse().join(''), 10);
      pushCand(rev);
    }

    var fallback = 1;
    while (distractors.length < maxChoices - 1) {
      pushCand(target + fallback);
      fallback++;
    }

    var finalChoices = [target].concat(distractors.slice(0, maxChoices - 1));
    return self._shuffle(finalChoices, customRng);
  },

  generateProblem: function (mathMode, tier, isEquationMode, customRng, opts) {
    var self = this;
    var randomRange = function (min, max) {
      return Math.floor(self._rand(customRng) * (max - min + 1)) + min;
    };

    var mode = mathMode || 'mix';
    if (mode === 'mix') {
      var modes = ['add', 'sub', 'mul', 'div'];
      mode = modes[Math.floor(self._rand(customRng) * modes.length)];
    }

    var A = 2, B = 2, Ans = 4, Op = '+';
    if (mode === 'mul') {
      Op = '×';
      if (tier === 1) {
        var set1 = [2, 5, 10];
        A = set1[Math.floor(self._rand(customRng) * set1.length)];
        B = randomRange(1, 9);
      } else if (tier === 2) {
        var set2 = [3, 4, 6];
        A = set2[Math.floor(self._rand(customRng) * set2.length)];
        B = randomRange(1, 12);
      } else if (tier === 3) {
        var set3 = [7, 8, 9];
        A = set3[Math.floor(self._rand(customRng) * set3.length)];
        B = randomRange(1, 12);
      } else {
        A = randomRange(2, 12);
        B = randomRange(1, 12);
      }
      Ans = A * B;
    } else if (mode === 'add') {
      Op = '+';
      if (tier === 1) { A = randomRange(1, 9); B = randomRange(1, 9); }
      else if (tier === 2) { A = randomRange(10, 29); B = randomRange(1, 9); }
      else if (tier === 3) { A = randomRange(10, 49); B = randomRange(10, 49); }
      else { A = randomRange(50, 99); B = randomRange(10, 99); }
      Ans = A + B;
    } else if (mode === 'sub') {
      Op = '-';
      if (tier === 1) { A = randomRange(5, 15); B = randomRange(1, A - 1); }
      else if (tier === 2) { A = randomRange(20, 59); B = randomRange(1, 19); }
      else if (tier === 3) { A = randomRange(20, 89); B = randomRange(10, 49); }
      else { A = randomRange(100, 199); B = randomRange(10, 99); }
      if (B >= A) B = A - 1;
      Ans = A - B;
    } else if (mode === 'div') {
      Op = '÷';
      var divisor, answer;
      if (tier === 1) { divisor = randomRange(2, 5); answer = randomRange(1, 9); }
      else if (tier === 2) { divisor = randomRange(2, 9); answer = randomRange(2, 9); }
      else { divisor = randomRange(3, 12); answer = randomRange(2, 12); }
      B = divisor;
      A = divisor * answer;
      Ans = answer;
    }

    var Target = Ans;
    var displayStr = A + ' ' + Op + ' ' + B + ' = ?';
    if (isEquationMode) {
      if (self._rand(customRng) < 0.5) {
        displayStr = '? ' + Op + ' ' + B + ' = ' + Ans;
        Target = A;
      } else {
        displayStr = A + ' ' + Op + ' ? = ' + Ans;
        Target = B;
      }
    }

    var choices = self.generateChoices(Target, customRng, opts);
    var explain = self.buildExplain(A, B, Op, Ans, Target, Boolean(isEquationMode));
    var id = 'mrn-' + mode + '-' + A + '-' + B + '-' + (isEquationMode ? 'eq' : 'std') + '-' + Target;

    return {
      id: id,
      A: A,
      B: B,
      Ans: Ans,
      Op: Op,
      Target: Target,
      displayStr: displayStr,
      choices: choices,
      difficulty: Math.max(1, Math.min(3, tier || 1)),
      explain: explain,
    };
  },

  buildQuestionPool: function (mathMode, tier, count, customRng, opts) {
    var total = Math.max(6, Number(count) || 18);
    var items = [];
    for (var i = 0; i < total; i++) {
      var itemTier = tier === 1 ? 1 : (i < total * 0.25 ? 1 : (i < total * 0.75 ? Math.min(2, tier) : Math.min(3, tier)));
      var q = this.generateProblem(mathMode, itemTier, Boolean(opts && opts.equation), customRng, opts);
      q.id = 'mrn-' + i + '-' + q.id;
      items.push(q);
    }
    return items;
  },

  generateMonsterType: function (customRng) {
    var types = ['goomba', 'koopa', 'spiny'];
    return types[Math.floor(this._rand(customRng) * types.length)];
  },

  generateItemType: function (customRng) {
    var r = this._rand(customRng);
    if (r < 0.12) return 'mushroom';
    if (r < 0.21) return 'star';
    if (r < 0.30) return 'shield';
    if (r < 0.40) return 'double';
    if (r < 0.49) return 'magnet';
    if (r < 0.55) return 'bomb';
    if (r < 0.65) return 'poison';
    if (r < 0.75) return 'lightning';
    if (r < 0.84) return 'egg';
    if (r < 0.94) return 'heart';
    return 'oneup';
  },
};
