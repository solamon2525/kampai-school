/* mastery-loop.js — Shared 4-pillar mastery re-queue and 3-act pacing helper (IIFE) */
(function (global) {
  'use strict';

  var root = global || (typeof window !== 'undefined' ? window : globalThis);
  root.KampaiEngines = root.KampaiEngines || {};

  var RETRY_OFFSET = 2;
  var DEFAULT_MAX_RETRIES = 2;
  var DEFAULT_FEVER_THRESHOLD = 4;

  function normalizeDifficulty(value) {
    var num = Number(value);
    if (num === 1) return 1;
    if (num === 3) return 3;
    return 2;
  }

  function safeRandom(rng) {
    var raw = Number(rng());
    if (!Number.isFinite(raw) || raw < 0) return 0;
    if (raw >= 1) return 1 - Number.EPSILON;
    return raw;
  }

  function shuffle(list, rng) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(safeRandom(rng) * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function cloneItem(item, act, isRetry) {
    return Object.assign({}, item, {
      act: act,
      _isRetry: Boolean(isRetry),
    });
  }

  function normalizePool(rawItems) {
    if (!Array.isArray(rawItems) || rawItems.length === 0) return [];
    var seenIds = new Set();
    var pool = [];
    for (var i = 0; i < rawItems.length; i++) {
      var item = rawItems[i];
      if (!item || typeof item !== 'object') continue;
      var key = item.id != null ? String(item.id) : 'item-' + i;
      if (seenIds.has(key)) continue;
      seenIds.add(key);
      pool.push({
        key: key,
        item: Object.assign({}, item),
        difficulty: normalizeDifficulty(item.difficulty),
        explain: item.explain != null ? String(item.explain) : '',
      });
    }
    return pool;
  }

  function pullFromBuckets(target, buckets, order) {
    var picked = [];
    for (var i = 0; i < order.length && picked.length < target; i++) {
      var bucket = buckets[order[i]];
      while (bucket.length > 0 && picked.length < target) {
        picked.push(bucket.shift());
      }
    }
    return picked;
  }

  function buildScheduledRound(pool, roundSize, rng) {
    if (pool.length === 0 || roundSize === 0) return [];
    var targetSize = Math.min(roundSize, pool.length);

    var easy = [];
    var medium = [];
    var hard = [];
    for (var i = 0; i < pool.length; i++) {
      var entry = pool[i];
      if (entry.difficulty === 1) easy.push(entry);
      else if (entry.difficulty === 3) hard.push(entry);
      else medium.push(entry);
    }

    var buckets = {
      1: shuffle(easy, rng),
      2: shuffle(medium, rng),
      3: shuffle(hard, rng),
    };

    var act1Count = Math.max(1, Math.round(targetSize * 0.2));
    var act3Count = targetSize >= 3 ? Math.max(1, Math.round(targetSize * 0.2)) : 0;
    var act2Count = Math.max(0, targetSize - act1Count - act3Count);

    var act1Items = pullFromBuckets(act1Count, buckets, [1, 2, 3]);
    var act3Items = pullFromBuckets(act3Count, buckets, [3, 2, 1]);
    var act2Items = pullFromBuckets(act2Count, buckets, [2]);

    if (act2Items.length < act2Count) {
      var overflow = shuffle(buckets[1].concat(buckets[3]), rng);
      var need = act2Count - act2Items.length;
      for (var k = 0; k < overflow.length && k < need; k++) {
        act2Items.push(overflow[k]);
      }
    }

    act2Items = act2Items
      .map(function (entry, idx) {
        return { entry: entry, idx: idx };
      })
      .sort(function (a, b) {
        if (a.entry.difficulty !== b.entry.difficulty) {
          return a.entry.difficulty - b.entry.difficulty;
        }
        return a.idx - b.idx;
      })
      .map(function (wrapped) {
        return wrapped.entry;
      });

    var scheduled = [];
    for (var a1 = 0; a1 < act1Items.length; a1++) {
      scheduled.push({ meta: act1Items[a1], act: 1, isRetry: false });
    }
    for (var a2 = 0; a2 < act2Items.length; a2++) {
      scheduled.push({ meta: act2Items[a2], act: 2, isRetry: false });
    }
    for (var a3 = 0; a3 < act3Items.length; a3++) {
      scheduled.push({ meta: act3Items[a3], act: 3, isRetry: false });
    }
    return scheduled;
  }

  function createMasteryLoop(options) {
    var opts = options && typeof options === 'object' ? options : {};
    var rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    var maxRetries =
      typeof opts.maxRetries === 'number' && Number.isFinite(opts.maxRetries) && opts.maxRetries >= 0
        ? Math.floor(opts.maxRetries)
        : DEFAULT_MAX_RETRIES;
    var feverThreshold =
      typeof opts.feverThreshold === 'number' &&
      Number.isFinite(opts.feverThreshold) &&
      opts.feverThreshold >= 1
        ? Math.floor(opts.feverThreshold)
        : DEFAULT_FEVER_THRESHOLD;

    var pool = normalizePool(opts.items);
    var requestedRoundSize =
      typeof opts.roundSize === 'number' && Number.isFinite(opts.roundSize) && opts.roundSize >= 0
        ? Math.floor(opts.roundSize)
        : pool.length;

    var queue = buildScheduledRound(pool, requestedRoundSize, rng);
    var totalItems = queue.length;

    var itemById = new Map();
    var retryCounts = new Map();
    for (var i = 0; i < queue.length; i++) {
      var meta = queue[i].meta;
      itemById.set(meta.key, meta);
      retryCounts.set(meta.key, 0);
    }

    var currentAct = 1;
    var answered = 0;
    var correct = 0;
    var wrong = 0;
    var streak = 0;
    var maxStreak = 0;
    var masteredIds = new Set();
    var unresolvedMissedIds = new Set();

    function computeMasteryPct() {
      if (totalItems === 0) return 0;
      return Math.round((masteredIds.size / totalItems) * 100);
    }

    function next() {
      if (queue.length === 0) return null;
      var entry = queue.shift();
      if (entry.act > currentAct) {
        currentAct = entry.act;
      }
      return cloneItem(entry.meta.item, currentAct, entry.isRetry);
    }

    function isQueued(key) {
      for (var i = 0; i < queue.length; i++) {
        if (queue[i].meta.key === key) return true;
      }
      return false;
    }

    function record(itemId, isCorrectInput) {
      var key = itemId != null ? String(itemId) : '';
      var meta = itemById.get(key);
      if (!meta) {
        return {
          streak: streak,
          fever: streak >= feverThreshold,
          act: currentAct,
          reQueued: false,
          explanation: '',
          masteryPct: computeMasteryPct(),
        };
      }

      var isCorrect = Boolean(isCorrectInput);
      var reQueued = false;
      answered += 1;

      if (isCorrect) {
        correct += 1;
        streak += 1;
        if (streak > maxStreak) maxStreak = streak;
        masteredIds.add(key);
        unresolvedMissedIds.delete(key);
      } else {
        wrong += 1;
        streak = 0;
        if (!masteredIds.has(key)) {
          unresolvedMissedIds.add(key);
        }
        var usedRetries = retryCounts.get(key) || 0;
        if (usedRetries < maxRetries && !isQueued(key)) {
          retryCounts.set(key, usedRetries + 1);
          var insertAt = Math.min(RETRY_OFFSET, queue.length);
          queue.splice(insertAt, 0, {
            meta: meta,
            act: currentAct,
            isRetry: true,
          });
          reQueued = true;
        }
      }

      return {
        streak: streak,
        fever: streak >= feverThreshold,
        act: currentAct,
        reQueued: reQueued,
        explanation: meta.explain,
        masteryPct: computeMasteryPct(),
      };
    }

    function stats() {
      return {
        answered: answered,
        correct: correct,
        wrong: wrong,
        maxStreak: maxStreak,
        masteredCount: masteredIds.size,
        missedIds: Array.from(unresolvedMissedIds),
      };
    }

    return {
      next: next,
      record: record,
      stats: stats,
    };
  }

  root.KampaiEngines.createMasteryLoop = createMasteryLoop;
})(typeof window !== 'undefined' ? window : globalThis);
