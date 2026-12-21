/* data.js — Deterministic multiplication generator + visual grouping hints */
window.GAME_DATA = (function () {
  'use strict';

  var ALL_TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  var ALL_FACTORS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  var BOSS_TABLES = [7, 8, 9, 11, 12];
  var BANDS = {
    all: ALL_TABLES.slice(),
    easy: [2, 3, 4, 5],
    mid: [6, 7, 8, 9],
    hard: [10, 11, 12],
  };

  function safeRand(rng) {
    var r = typeof rng === 'function' ? Number(rng()) : Math.random();
    if (!Number.isFinite(r) || r < 0) return 0;
    if (r >= 1) return 0.999999;
    return r;
  }

  function shuffleWithRng(arr, rng) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(safeRand(rng) * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  /** Build concise Thai visual array/grouping hint (e.g. 7 × 8 = (7 × 5) + (7 × 3) = 56). */
  function buildExplain(a, b) {
    var ans = a * b;
    if (b === 1) return a + ' × 1 = ' + a + ' (1 กลุ่มของ ' + a + ')';
    if (a === 1) return '1 × ' + b + ' = ' + b + ' (1 กลุ่มของ ' + b + ')';
    if (b === 10) return a + ' × 10 = เติม 0 ต่อท้าย ' + a + ' = ' + ans;
    if (a === 10) return '10 × ' + b + ' = เติม 0 ต่อท้าย ' + b + ' = ' + ans;
    if (b <= 3) {
      var parts = [];
      for (var i = 0; i < b; i++) parts.push(a);
      return a + ' × ' + b + ' = ' + parts.join(' + ') + ' = ' + ans;
    }
    if (b === 4) {
      var dbl = a * 2;
      return a + ' × 4 = (' + a + ' × 2) + (' + a + ' × 2) = ' + dbl + ' + ' + dbl + ' = ' + ans;
    }
    if (b === 5) {
      var ten = a * 10;
      return a + ' × 5 = (' + a + ' × 10) ÷ 2 = ' + ten + ' ÷ 2 = ' + ans;
    }
    if (b >= 6 && b <= 9) {
      var rem = b - 5;
      var p1 = a * 5;
      var p2 = a * rem;
      return a + ' × ' + b + ' = (' + a + ' × 5) + (' + a + ' × ' + rem + ') = ' + p1 + ' + ' + p2 + ' = ' + ans;
    }
    var remTen = b - 10;
    var t1 = a * 10;
    var t2 = a * remTen;
    return a + ' × ' + b + ' = (' + a + ' × 10) + (' + a + ' × ' + remTen + ') = ' + t1 + ' + ' + t2 + ' = ' + ans;
  }

  function makeOptions(a, b, ans, rng) {
    var used = {};
    var opts = [ans];
    used[ans] = true;

    var cands = [
      ans + a,
      ans - a,
      ans + b,
      ans - b,
      ans + 1,
      ans - 1,
      a * (b + 1),
      a * (b - 1),
      ans + 10,
      ans - 10,
    ];
    for (var i = 0; i < cands.length && opts.length < 4; i++) {
      var c = Math.round(cands[i]);
      if (c > 0 && !used[c]) {
        used[c] = true;
        opts.push(c);
      }
    }
    var step = 1;
    while (opts.length < 4) {
      var f = ans + step;
      if (f > 0 && !used[f]) {
        used[f] = true;
        opts.push(f);
      }
      step++;
    }
    return shuffleWithRng(opts, rng);
  }

  function getPoolForBand(band) {
    if (Array.isArray(band) && band.length > 0) return band.slice();
    if (typeof band === 'string' && BANDS[band]) return BANDS[band].slice();
    var num = Number(band);
    if (Number.isInteger(num) && num >= 2 && num <= 12) return [num];
    return ALL_TABLES.slice();
  }

  function difficultyFor(a, b) {
    var maxF = Math.max(a, b);
    if (a <= 5 && b <= 5) return 1;
    if (maxF >= 10 || (a >= 7 && b >= 7)) return 3;
    return 2;
  }

  function pickWeighted(pool, weights, rng) {
    if (!weights) return pool[Math.floor(safeRand(rng) * pool.length)];
    var total = 0;
    var i;
    for (i = 0; i < pool.length; i++) total += Math.max(0.2, Number(weights[pool[i]]) || 1);
    var target = safeRand(rng) * total;
    for (i = 0; i < pool.length; i++) {
      target -= Math.max(0.2, Number(weights[pool[i]]) || 1);
      if (target <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function generateQuestion(bandOrPool, rng, opts) {
    var o = opts || {};
    var pool = o.isBoss ? BOSS_TABLES.slice() : getPoolForBand(bandOrPool);
    var a = o.fixedA != null ? Number(o.fixedA) : pickWeighted(pool, o.weights, rng);
    var b = o.fixedB != null ? Number(o.fixedB) : ALL_FACTORS[Math.floor(safeRand(rng) * ALL_FACTORS.length)];
    var ans = a * b;
    var optionNums = makeOptions(a, b, ans, rng);
    var id = o.id || ('mr-' + a + 'x' + b + '-' + (o.index != null ? o.index : 'q'));
    return {
      id: id,
      a: a,
      b: b,
      prompt: a + ' × ' + b + ' = ?',
      answer: String(ans),
      answerNum: ans,
      options: optionNums.map(String),
      difficulty: difficultyFor(a, b),
      explain: buildExplain(a, b),
      isBoss: Boolean(o.isBoss),
    };
  }

  function generateQuestionSet(bandOrPool, count, rng, opts) {
    var n = Math.max(1, Number(count) || 24);
    var o = opts || {};
    var pool = getPoolForBand(bandOrPool);
    var items = [];
    var seen = {};
    var attempts = 0;
    while (items.length < n && attempts < n * 8) {
      attempts++;
      var q = generateQuestion(pool, rng, {
        index: items.length,
        weights: o.weights,
        isBoss: Boolean(o.includeBoss && items.length > 0 && items.length % 10 === 0),
      });
      var key = q.a + 'x' + q.b;
      if (seen[key] && attempts < n * 4) continue;
      seen[key] = true;
      q.id = 'mr-' + items.length + '-' + key;
      items.push(q);
    }
    return items;
  }

  function generateWorksheetProblems(count, band, rng) {
    var total = Math.max(10, Number(count) || 20);
    var pool = getPoolForBand(band || 'all');
    var items = [];
    var used = {};
    var attempts = 0;
    var maxAttempts = total * 20;
    while (items.length < total && attempts < maxAttempts) {
      attempts++;
      var a = pool[Math.floor(safeRand(rng) * pool.length)];
      var b = ALL_FACTORS[Math.floor(safeRand(rng) * ALL_FACTORS.length)];
      var key = a + 'x' + b;
      if (used[key] && items.length < pool.length * ALL_FACTORS.length) continue;
      used[key] = true;
      var ans = a * b;
      items.push({
        question: a + ' × ' + b + ' = _______',
        q: a + ' × ' + b + ' = _______',
        answer: String(ans),
        a: String(ans),
        hint: 'สูตรคูณแม่ ' + a,
        explanation: buildExplain(a, b),
      });
    }
    return items;
  }

  return {
    TABLES: ALL_TABLES,
    FACTORS: ALL_FACTORS,
    BOSS_TABLES: BOSS_TABLES,
    BANDS: BANDS,
    buildExplain: buildExplain,
    getPoolForBand: getPoolForBand,
    generateQuestion: generateQuestion,
    generateQuestionSet: generateQuestionSet,
    generateWorksheetProblems: generateWorksheetProblems,
  };
})();
