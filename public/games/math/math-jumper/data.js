/* data.js — Math Jumper Seeded Deterministic Problem Generator & Worksheet Builder (IIFE) */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG || {};

  function randOf(rng) {
    return typeof rng === 'function' ? rng() : Math.random();
  }

  function randInt(min, max, rng) {
    return Math.floor(randOf(rng) * (max - min + 1)) + min;
  }

  function pick(arr, rng) {
    return arr[Math.floor(randOf(rng) * arr.length)];
  }

  function shuffle(list, rng) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(randOf(rng) * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function getDecisionWindowSec(difficulty, viewportWidth) {
    var presets = CFG.DIFFICULTY_PRESETS || {};
    var preset = presets[difficulty] || presets.easy || { decisionSec: 6.2 };
    var base = Number(preset.decisionSec) || 6.2;
    var narrowBonus = (typeof viewportWidth === 'number' && viewportWidth <= 520) ? 0.6 : 0;
    return Math.max(5.0, base + narrowBonus);
  }

  function generateDistractors(target, count, rng) {
    var set = {};
    set[target] = true;
    var out = [];
    var offsets = shuffle([1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 10, -10, 6, 8, -6], rng);
    for (var i = 0; i < offsets.length && out.length < count; i++) {
      var cand = target + offsets[i];
      if (cand >= 0 && !set[cand]) {
        set[cand] = true;
        out.push(cand);
      }
    }
    var s = String(target);
    if (s.length >= 2 && out.length < count) {
      var rev = parseInt(s.split('').reverse().join(''), 10);
      if (Number.isInteger(rev) && rev >= 0 && !set[rev]) {
        set[rev] = true;
        out.push(rev);
      }
    }
    var step = target + 1;
    while (out.length < count) {
      if (step >= 0 && !set[step]) {
        set[step] = true;
        out.push(step);
      }
      step += 1;
    }
    return out;
  }

  function generateProblem(opts) {
    var o = opts || {};
    var grade = o.grade || 'p34'; // p12 | p34 | p56
    var requestedMode = o.mode || 'mul'; // add | sub | mul | div | mix
    var isEquationMode = Boolean(o.isEquationMode);
    var tier = o.tier || 1; // 1 | 2 | 3
    var rng = typeof o.rng === 'function' ? o.rng : Math.random;
    var maxChoices = (typeof o.maxChoices === 'number' && o.maxChoices >= 2)
      ? Math.min(4, Math.floor(o.maxChoices))
      : 3;

    var mode = requestedMode;
    if (mode === 'mix') {
      if (grade === 'p12') mode = randOf(rng) < 0.5 ? 'add' : 'sub';
      else if (grade === 'p34') mode = pick(['mul', 'div', 'add', 'sub'], rng);
      else mode = randOf(rng) < 0.6 ? 'mix_step' : pick(['mul', 'div', 'add', 'sub'], rng);
    }

    var A = 0, B = 0, Ans = 0, Target = 0, Op = '+', displayStr = '', explain = '';

    if (mode === 'mix_step') {
      Op = 'ระคน';
      var stepType = pick(['add_mul', 'sub_mul', 'mul_add', 'div_add'], rng);
      if (stepType === 'add_mul') {
        A = randInt(2, 9, rng);
        B = randInt(2, 9, rng);
        var C1 = randInt(1, 20, rng);
        var prod1 = A * B;
        Ans = prod1 + C1;
        Target = Ans;
        displayStr = '(' + A + ' × ' + B + ') + ' + C1 + ' = ?';
        explain = 'คำนวณในวงเล็บก่อน: ' + A + ' × ' + B + ' = ' + prod1 + ' แล้วบวก ' + C1 + ' ได้ ' + Ans;
        if (isEquationMode) {
          if (randOf(rng) < 0.5) {
            displayStr = '(? × ' + B + ') + ' + C1 + ' = ' + Ans;
            Target = A;
            explain = 'ลบ ' + C1 + ' ออกเหลือ ' + prod1 + ' แล้วหารด้วย ' + B + ' ได้ ' + A;
          } else {
            displayStr = '(' + A + ' × ' + B + ') + ? = ' + Ans;
            Target = C1;
            explain = 'คูณในวงเล็บได้ ' + prod1 + ' แล้วนำ ' + Ans + ' − ' + prod1 + ' = ' + C1;
          }
        }
      } else if (stepType === 'sub_mul') {
        A = randInt(3, 9, rng);
        B = randInt(3, 9, rng);
        var prod2 = A * B;
        var C2 = randInt(1, Math.max(1, prod2 - 5), rng);
        Ans = prod2 - C2;
        Target = Ans;
        displayStr = '(' + A + ' × ' + B + ') − ' + C2 + ' = ?';
        explain = 'คำนวณในวงเล็บก่อน: ' + A + ' × ' + B + ' = ' + prod2 + ' แล้วลบ ' + C2 + ' ได้ ' + Ans;
        if (isEquationMode) {
          displayStr = '(' + A + ' × ?) − ' + C2 + ' = ' + Ans;
          Target = B;
          explain = 'นำ ' + Ans + ' + ' + C2 + ' = ' + prod2 + ' แล้วหารด้วย ' + A + ' ได้ ' + B;
        }
      } else if (stepType === 'mul_add') {
        A = randInt(5, 29, rng);
        B = randInt(2, 9, rng);
        var C3 = randInt(2, 8, rng);
        var prod3 = B * C3;
        Ans = A + prod3;
        Target = Ans;
        displayStr = A + ' + (' + B + ' × ' + C3 + ') = ?';
        explain = 'คำนวณในวงเล็บก่อน: ' + B + ' × ' + C3 + ' = ' + prod3 + ' แล้วบวก ' + A + ' ได้ ' + Ans;
        if (isEquationMode) {
          displayStr = A + ' + (? × ' + C3 + ') = ' + Ans;
          Target = B;
          explain = 'นำ ' + Ans + ' − ' + A + ' = ' + prod3 + ' แล้วหารด้วย ' + C3 + ' ได้ ' + B;
        }
      } else {
        var divisor = randInt(2, 6, rng);
        var quotient = randInt(2, 9, rng);
        var total = divisor * quotient;
        A = randInt(1, total - 1, rng);
        B = total - A;
        Ans = quotient;
        Target = Ans;
        displayStr = '(' + A + ' + ' + B + ') ÷ ' + divisor + ' = ?';
        explain = 'บวกในวงเล็บได้ ' + total + ' แล้วหารด้วย ' + divisor + ' เท่ากับ ' + quotient;
        if (isEquationMode) {
          displayStr = '(' + A + ' + ?) ÷ ' + divisor + ' = ' + Ans;
          Target = B;
          explain = 'นำ ' + quotient + ' × ' + divisor + ' = ' + total + ' แล้วลบ ' + A + ' ได้ ' + B;
        }
      }
    } else if (mode === 'mul') {
      Op = '×';
      if (grade === 'p12') {
        A = pick([2, 5, 10], rng);
        B = randInt(1, tier === 1 ? 5 : 9, rng);
      } else if (grade === 'p34') {
        if (tier === 1) { A = pick([2, 3, 5, 10], rng); B = randInt(1, 9, rng); }
        else if (tier === 2) { A = pick([4, 6, 7, 8, 9], rng); B = randInt(2, 12, rng); }
        else { A = randInt(2, 12, rng); B = randInt(2, 12, rng); }
      } else {
        if (tier <= 2) { A = randInt(6, 15, rng); B = randInt(2, 10, rng); }
        else { A = randInt(10, 24, rng); B = randInt(2, 9, rng); }
      }
      Ans = A * B;
      Target = Ans;
      displayStr = A + ' × ' + B + ' = ?';
      explain = 'สูตรคูณแม่ ' + A + ': ' + A + ' × ' + B + ' = ' + Ans;
      if (isEquationMode) {
        if (randOf(rng) < 0.5) {
          displayStr = '? × ' + B + ' = ' + Ans;
          Target = A;
          explain = 'ใช้การหารย้อนกลับ: ' + Ans + ' ÷ ' + B + ' = ' + A;
        } else {
          displayStr = A + ' × ? = ' + Ans;
          Target = B;
          explain = 'ใช้การหารย้อนกลับ: ' + Ans + ' ÷ ' + A + ' = ' + B;
        }
      }
    } else if (mode === 'div') {
      Op = '÷';
      var divB = 2, quot = 2;
      if (grade === 'p12') { divB = pick([2, 5], rng); quot = randInt(1, 5, rng); }
      else if (grade === 'p34') {
        if (tier === 1) { divB = randInt(2, 6, rng); quot = randInt(1, 6, rng); }
        else if (tier === 2) { divB = randInt(2, 9, rng); quot = randInt(2, 10, rng); }
        else { divB = randInt(2, 12, rng); quot = randInt(2, 12, rng); }
      } else {
        divB = randInt(3, 14, rng);
        quot = randInt(3, 16, rng);
      }
      B = divB;
      A = divB * quot;
      Ans = quot;
      Target = Ans;
      displayStr = A + ' ÷ ' + B + ' = ?';
      explain = 'ตรวจคำตอบด้วยสูตรคูณ: ' + B + ' × ' + quot + ' = ' + A + ' ดังนั้นตอบ ' + quot;
      if (isEquationMode) {
        if (randOf(rng) < 0.5) {
          displayStr = '? ÷ ' + B + ' = ' + Ans;
          Target = A;
          explain = 'นำผลหารคูณตัวหาร: ' + Ans + ' × ' + B + ' = ' + A;
        } else {
          displayStr = A + ' ÷ ? = ' + Ans;
          Target = B;
          explain = 'นำตัวตั้งหารด้วยผลหาร: ' + A + ' ÷ ' + Ans + ' = ' + B;
        }
      }
    } else if (mode === 'add') {
      Op = '+';
      if (grade === 'p12') {
        if (tier === 1) { A = randInt(1, 10, rng); B = randInt(1, 10, rng); }
        else if (tier === 2) { A = randInt(5, 30, rng); B = randInt(1, 15, rng); }
        else { A = randInt(10, 60, rng); B = randInt(5, 35, rng); }
      } else if (grade === 'p34') {
        if (tier === 1) { A = randInt(10, 50, rng); B = randInt(10, 49, rng); }
        else if (tier === 2) { A = randInt(30, 150, rng); B = randInt(20, 99, rng); }
        else { A = randInt(100, 399, rng); B = randInt(50, 249, rng); }
      } else {
        A = randInt(100, 549, rng);
        B = randInt(50, 399, rng);
      }
      Ans = A + B;
      Target = Ans;
      displayStr = A + ' + ' + B + ' = ?';
      explain = 'รวมจำนวนเข้าด้วยกัน: ' + A + ' + ' + B + ' = ' + Ans;
      if (isEquationMode) {
        if (randOf(rng) < 0.5) {
          displayStr = '? + ' + B + ' = ' + Ans;
          Target = A;
          explain = 'นำผลบวกลบตัวบวกอีกตัว: ' + Ans + ' − ' + B + ' = ' + A;
        } else {
          displayStr = A + ' + ? = ' + Ans;
          Target = B;
          explain = 'นำผลบวกลบตัวตั้ง: ' + Ans + ' − ' + A + ' = ' + B;
        }
      }
    } else {
      Op = '−';
      if (grade === 'p12') {
        if (tier === 1) { A = randInt(5, 19, rng); B = randInt(1, A - 1, rng); }
        else if (tier === 2) { A = randInt(15, 49, rng); B = randInt(1, 15, rng); }
        else { A = randInt(20, 99, rng); B = randInt(5, Math.min(45, A - 1), rng); }
      } else if (grade === 'p34') {
        if (tier === 1) { A = randInt(30, 89, rng); B = randInt(5, 29, rng); }
        else if (tier === 2) { A = randInt(80, 279, rng); B = randInt(10, 75, rng); }
        else { A = randInt(150, 649, rng); B = randInt(30, 149, rng); }
      } else {
        A = randInt(200, 899, rng);
        B = randInt(50, 199, rng);
      }
      if (B >= A) B = Math.max(1, A - 1);
      Ans = A - B;
      Target = Ans;
      displayStr = A + ' − ' + B + ' = ?';
      explain = 'นับถอยหลังหรือตั้งลบ: ' + A + ' − ' + B + ' = ' + Ans;
      if (isEquationMode) {
        if (randOf(rng) < 0.5) {
          displayStr = '? − ' + B + ' = ' + Ans;
          Target = A;
          explain = 'นำผลลบไปบวกตัวลบ: ' + Ans + ' + ' + B + ' = ' + A;
        } else {
          displayStr = A + ' − ? = ' + Ans;
          Target = B;
          explain = 'นำตัวตั้งลบด้วยผลลบ: ' + A + ' − ' + Ans + ' = ' + B;
        }
      }
    }

    // Always draw 2 distractors & shuffle 3 choices so RNG consumption is 100% identical across phone/desktop!
    var distractors = generateDistractors(Target, 2, rng);
    var choices = shuffle([Target].concat(distractors), rng);
    if (maxChoices === 2) {
      var firstWrong = null;
      for (var di = 0; di < choices.length; di++) {
        if (choices[di] !== Target) { firstWrong = choices[di]; break; }
      }
      choices = choices.filter(function (c) { return c === Target || c === firstWrong; });
    }

    return {
      id: grade + '-' + mode + '-' + (isEquationMode ? 'eq-' : '') + displayStr,
      A: A,
      B: B,
      Op: Op,
      Ans: Ans,
      Target: Target,
      displayStr: displayStr,
      choices: choices,
      difficulty: Math.max(1, Math.min(3, tier)),
      explain: explain,
    };
  }

  function generateQuestionSet(count, opts) {
    var o = opts || {};
    var rng = typeof o.rng === 'function' ? o.rng : Math.random;
    var out = [];
    var seen = {};
    var total = Math.max(1, count || 30);
    var attempts = 0;
    while (out.length < total && attempts < total * 12) {
      attempts++;
      var tier = out.length < total * 0.25 ? 1 : (out.length < total * 0.75 ? 2 : 3);
      var q = generateProblem({
        grade: o.grade || 'p34',
        mode: o.mode || 'mul',
        isEquationMode: Boolean(o.isEquationMode),
        tier: tier,
        maxChoices: o.maxChoices || 3,
        rng: rng,
      });
      if (!seen[q.id]) {
        seen[q.id] = true;
        out.push(q);
      }
    }
    return out;
  }

  function generateWorksheetProblems(count, grade, mode, rng) {
    var set = generateQuestionSet(count || 20, {
      grade: grade || 'p34',
      mode: mode || 'mul',
      isEquationMode: false,
      maxChoices: 3,
      rng: rng,
    });
    return set.map(function (q) {
      return {
        question: q.displayStr.replace('?', '_______'),
        answer: String(q.Target),
        hint: q.Op === 'ระคน' ? 'คำนวณในวงเล็บก่อน' : 'สังเกตเครื่องหมาย ' + q.Op,
        explanation: q.explain,
      };
    });
  }

  function computeNextCombo(prevCombo, isCorrect, shieldProtected, feverThreshold) {
    var base = Math.max(0, Number(prevCombo) || 0);
    var threshold = Math.max(1, Number(feverThreshold) || 4);
    var next = isCorrect ? (base + 1) : (shieldProtected ? base : 0);
    return { combo: next, fever: next >= threshold };
  }

  window.GAME_DATA = {
    generateProblem: generateProblem,
    generateQuestionSet: generateQuestionSet,
    generateDistractors: generateDistractors,
    generateWorksheetProblems: generateWorksheetProblems,
    getDecisionWindowSec: getDecisionWindowSec,
    computeNextCombo: computeNextCombo,
  };
})();
