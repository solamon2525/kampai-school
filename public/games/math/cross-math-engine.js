/**
 * CrossMathEngine — Pure deterministic Cross-Math puzzle generator,
 * 4 interlocking topologies (5x5, 7x7, 9x9, 11x11), elementary grade profiles (P.1–P.6),
 * unique-solution deductive blank carver, and Thai step-by-step explainer.
 */
(function createCrossMathEngine(root) {
  'use strict';

  const TOPOLOGIES = Object.freeze({
    starter_5x5: Object.freeze({
      id: 'starter_5x5',
      label: 'ตารางเริ่มต้น 5×5 (4 สมการ)',
      shortLabel: '5×5 เริ่มต้น',
      rows: 5,
      cols: 5,
      eqCount: 4,
      idealPerPage: 2,
    }),
    twin_7x7: Object.freeze({
      id: 'twin_7x7',
      label: 'ตารางวงคู่ 7×7 (8 สมการ)',
      shortLabel: '7×7 วงคู่',
      rows: 7,
      cols: 7,
      eqCount: 8,
      idealPerPage: 1,
    }),
    triple_9x9: Object.freeze({
      id: 'triple_9x9',
      label: 'ตารางบันได 3 วง 9×9 (12 สมการ)',
      shortLabel: '9×9 สามวง',
      rows: 9,
      cols: 9,
      eqCount: 12,
      idealPerPage: 1,
    }),
    master_11x11: Object.freeze({
      id: 'master_11x11',
      label: 'ตารางใหญ่ 4 วง 11×11 (20 สมการ · แบบต้นแบบ)',
      shortLabel: '11×11 สี่วงใหญ่',
      rows: 11,
      cols: 11,
      eqCount: 20,
      idealPerPage: 1,
    }),
  });

  const GRADE_PROFILES = Object.freeze({
    p12: Object.freeze({
      id: 'p12',
      label: 'ป.1–ป.2 (บวก–ลบ ไม่เกิน 100)',
      shortLabel: 'ป.1–ป.2',
      indicators: 'ค 1.1 ป.1/4 · ป.2/4',
      defaultTopology: 'starter_5x5',
      defaultOps: 'addsub',
      minVal: 2,
      maxVal: 100,
      maxAddOp: 45,
      minFactor: 2,
      maxMulA: 9,
      maxMulB: 9,
      maxDivisor: 9,
      maxQuotient: 10,
      reverseBias: 0.35,
    }),
    p3: Object.freeze({
      id: 'p3',
      label: 'ป.3 (บวก ลบ คูณ หาร แม่สูตรคูณ ไม่เกิน 250)',
      shortLabel: 'ป.3',
      indicators: 'ค 1.1 ป.3/5 · ป.3/6 · ป.3/7',
      defaultTopology: 'twin_7x7',
      defaultOps: 'all4',
      minVal: 2,
      maxVal: 250,
      maxAddOp: 120,
      minFactor: 2,
      maxMulA: 12,
      maxMulB: 9,
      maxDivisor: 9,
      maxQuotient: 20,
      reverseBias: 0.45,
    }),
    p4: Object.freeze({
      id: 'p4',
      label: 'ป.4 (4 เครื่องหมาย คิดย้อนกลับ ไม่เกิน 999)',
      shortLabel: 'ป.4',
      indicators: 'ค 1.1 ป.4/8 · ป.4/9 · ป.4/10',
      defaultTopology: 'triple_9x9',
      defaultOps: 'all4',
      minVal: 2,
      maxVal: 999,
      maxAddOp: 420,
      minFactor: 2,
      maxMulA: 24,
      maxMulB: 15,
      maxDivisor: 15,
      maxQuotient: 30,
      reverseBias: 0.52,
    }),
    p56: Object.freeze({
      id: 'p56',
      label: 'ป.5–ป.6 (ตารางใหญ่ระดับท้าทาย 4 เครื่องหมาย)',
      shortLabel: 'ป.5–ป.6',
      indicators: 'ค 1.1 ป.5/1 · ป.6/1 · ป.6/7',
      defaultTopology: 'master_11x11',
      defaultOps: 'all4',
      minVal: 2,
      maxVal: 999,
      maxAddOp: 520,
      minFactor: 3,
      maxMulA: 36,
      maxMulB: 28,
      maxDivisor: 24,
      maxQuotient: 40,
      reverseBias: 0.56,
    }),
  });

  const BLANK_RATIOS = Object.freeze({
    easy: 0.42,
    medium: 0.62,
    hard: 0.74,
  });

  function createSeededRng(seed) {
    let t = (Number(seed) >>> 0) || 1;
    function random() {
      t = (t + 0x6D2B79F5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    }
    function randomInt(min, max) {
      const lo = Math.ceil(min);
      const hi = Math.floor(max);
      if (hi <= lo) return lo;
      return lo + Math.floor(random() * (hi - lo + 1));
    }
    return { random, randomInt };
  }

  function cellKey(r, c) {
    return `${r},${c}`;
  }

  function shuffle(list, rng) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = rng.randomInt(0, i);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function getCleanDivisors(n, minD, maxD, maxQ) {
    const out = [];
    const lim = Math.min(maxD, Math.floor(n / 2));
    for (let d = Math.max(2, minD); d <= lim; d += 1) {
      if (n % d === 0) {
        const q = n / d;
        if (q >= 2 && q <= maxQ) out.push(d);
      }
    }
    return out;
  }

  function evalOp(a, op, b) {
    if (op === '+') return a + b;
    if (op === '−') return a - b;
    if (op === '×') return a * b;
    if (op === '÷') return b !== 0 && a % b === 0 ? a / b : NaN;
    return NaN;
  }

  function isValidEdge(a, op, b, c, maxVal) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || !Number.isInteger(c)) return false;
    if (a < 1 || b < 1 || c < 1) return false;
    if (a > maxVal || b > maxVal || c > maxVal) return false;
    if ((op === '×' || op === '÷') && (a < 2 || b < 2 || c < 2)) return false;
    if ((op === '+' || op === '−') && (a < 2 && b < 2)) return false;
    return evalOp(a, op, b) === c;
  }

  function connectAddSub(startVal, endVal, maxVal) {
    if (endVal > startVal) {
      const diff = endVal - startVal;
      if (diff >= 2 && diff <= maxVal) return { op: '+', b: diff };
    } else if (startVal > endVal) {
      const diff = startVal - endVal;
      if (diff >= 2 && diff <= maxVal) return { op: '−', b: diff };
    }
    return null;
  }

  function pickMulPair(profile, rng, maxProduct) {
    const cap = Math.min(profile.maxVal, maxProduct || profile.maxVal);
    for (let tries = 0; tries < 40; tries += 1) {
      const a = rng.randomInt(profile.minFactor, profile.maxMulA);
      const maxB = Math.min(profile.maxMulB, Math.floor(cap / a));
      if (maxB < profile.minFactor) continue;
      const b = rng.randomInt(profile.minFactor, maxB);
      const prod = a * b;
      if (prod >= 6 && prod <= cap) return { a, b, prod };
    }
    return null;
  }

  function pickDivPair(profile, rng, minDividend, maxDividend) {
    const lo = Math.max(6, minDividend || 6);
    const hi = Math.min(profile.maxVal, maxDividend || profile.maxVal);
    for (let tries = 0; tries < 50; tries += 1) {
      const b = rng.randomInt(profile.minFactor, profile.maxDivisor);
      const minQ = Math.max(profile.minFactor, Math.ceil(lo / b));
      const maxQ = Math.min(profile.maxQuotient, Math.floor(hi / b));
      if (maxQ < minQ) continue;
      const q = rng.randomInt(minQ, maxQ);
      const a = b * q;
      if (a >= lo && a <= hi && b >= 2 && q >= 2) return { a, b, q };
    }
    return null;
  }

  function pickAddSubTriple(profile, rng, preferredOp, maxLimit) {
    const cap = Math.min(profile.maxVal, maxLimit || profile.maxVal);
    const op = preferredOp || (rng.random() < 0.5 ? '+' : '−');
    for (let tries = 0; tries < 40; tries += 1) {
      if (op === '+') {
        const a = rng.randomInt(Math.max(4, Math.floor(cap * 0.08)), Math.max(8, Math.floor(cap * 0.65)));
        const maxB = Math.min(profile.maxAddOp, cap - a);
        if (maxB < 3) continue;
        const b = rng.randomInt(3, maxB);
        const c = a + b;
        if (c <= cap) return { a, op: '+', b, c };
      } else {
        const a = rng.randomInt(Math.max(10, Math.floor(cap * 0.25)), cap);
        const maxB = Math.min(profile.maxAddOp, a - 3);
        if (maxB < 3) continue;
        const b = rng.randomInt(3, maxB);
        const c = a - b;
        if (c >= 3 && c <= cap) return { a, op: '−', b, c };
      }
    }
    return null;
  }

  /**
   * Build a 5x5 closed loop given an optional top-left start value.
   */
  function buildLoop(r0, c0, profile, opsMode, rng) {
    const allowMulDiv = opsMode === 'all4' && profile.id !== 'p12';
    const maxV = profile.maxVal;

    for (let attempt = 0; attempt < 80; attempt += 1) {
      let top;
      if (allowMulDiv && rng.random() < 0.65) {
        if (rng.random() < 0.55) {
          const d = pickDivPair(profile, rng, Math.max(12, Math.floor(maxV * 0.15)), maxV);
          if (!d) continue;
          top = { a: d.a, op: '÷', b: d.b, c: d.q };
        } else {
          const m = pickMulPair(profile, rng, maxV);
          if (!m) continue;
          top = { a: m.a, op: '×', b: m.b, c: m.prod };
        }
      } else {
        top = pickAddSubTriple(profile, rng, null, maxV);
        if (!top) continue;
      }

      // Right column from top.c -> br
      let right;
      if (allowMulDiv && top.c <= Math.floor(maxV / 2) && rng.random() < 0.65) {
        const maxM = Math.min(profile.maxMulB, Math.floor(maxV / top.c));
        if (maxM >= profile.minFactor) {
          const m = rng.randomInt(profile.minFactor, maxM);
          right = { a: top.c, op: '×', b: m, c: top.c * m };
        }
      }
      if (!right && allowMulDiv && rng.random() < 0.5) {
        const divs = getCleanDivisors(top.c, profile.minFactor, profile.maxDivisor, profile.maxQuotient);
        if (divs.length) {
          const d = divs[rng.randomInt(0, divs.length - 1)];
          right = { a: top.c, op: '÷', b: d, c: top.c / d };
        }
      }
      if (!right) {
        const canAdd = maxV - top.c >= 4;
        const canSub = top.c >= 6;
        if (!canAdd && !canSub) continue;
        const useAdd = canAdd && (!canSub || rng.random() < 0.55);
        if (useAdd) {
          const b = rng.randomInt(2, Math.min(profile.maxAddOp, maxV - top.c));
          right = { a: top.c, op: '+', b, c: top.c + b };
        } else {
          const b = rng.randomInt(2, Math.min(profile.maxAddOp, top.c - 2));
          right = { a: top.c, op: '−', b, c: top.c - b };
        }
      }

      // Pick bottom-left corner bl directly inside the valid intersection window
      const maxClose = Math.max(profile.maxAddOp, Math.floor(maxV * 0.75));
      const loBl = Math.max(2, profile.minVal, top.a - maxClose, right.c - maxClose);
      const hiBl = Math.min(maxV, top.a + maxClose, right.c + maxClose);
      if (loBl > hiBl) continue;

      const candidates = [];
      for (let t = 0; t < 24; t += 1) {
        const bl = rng.randomInt(loBl, hiBl);
        if (Math.abs(bl - top.a) < 2 || Math.abs(bl - right.c) < 2) continue;
        const leftConn = connectAddSub(top.a, bl, maxV);
        const botConn = connectAddSub(bl, right.c, maxV);
        if (!leftConn || !botConn) continue;
        if (leftConn.b > maxClose || botConn.b > maxClose) continue;
        candidates.push({ bl, leftConn, botConn });
      }
      if (!candidates.length) continue;
      const pick = candidates[rng.randomInt(0, candidates.length - 1)];

      const nums = {
        [cellKey(r0, c0)]: top.a,
        [cellKey(r0, c0 + 2)]: top.b,
        [cellKey(r0, c0 + 4)]: top.c,
        [cellKey(r0 + 2, c0)]: pick.leftConn.b,
        [cellKey(r0 + 4, c0)]: pick.bl,
        [cellKey(r0 + 2, c0 + 4)]: right.b,
        [cellKey(r0 + 4, c0 + 4)]: right.c,
        [cellKey(r0 + 4, c0 + 2)]: pick.botConn.b,
      };
      const eqs = [
        { id: `r${r0}_c${c0}`, orientation: 'row', r: r0, c: c0, op: top.op },
        { id: `c${c0}_r${r0}`, orientation: 'col', r: r0, c: c0, op: pick.leftConn.op },
        { id: `c${c0 + 4}_r${r0}`, orientation: 'col', r: r0, c: c0 + 4, op: right.op },
        { id: `r${r0 + 4}_c${c0}`, orientation: 'row', r: r0 + 4, c: c0, op: pick.botConn.op },
      ];
      return { nums, eqs };
    }
    return null;
  }

  /**
   * Extend an existing loop diagonally by (+2, +2), sharing (r0+2, c0+4) and (r0+4, c0+2).
   */
  function attachDiagonalRing(nums, rNew, cNew, profile, opsMode, rng) {
    const allowMulDiv = opsMode === 'all4' && profile.id !== 'p12';
    const maxV = profile.maxVal;
    const maxClose = Math.max(profile.maxAddOp, Math.floor(maxV * 0.78));
    const sharedTopMid = nums[cellKey(rNew, cNew + 2)];
    const sharedLeftMid = nums[cellKey(rNew + 2, cNew)];
    const fixedStart = nums[cellKey(rNew, cNew)];
    if (!sharedTopMid || !sharedLeftMid) return null;

    for (let attempt = 0; attempt < 110; attempt += 1) {
      // Top edge of new ring: (rNew, cNew) op (rNew, cNew+2)=sharedTopMid = (rNew, cNew+4)
      let nStart;
      let topOp;
      let nTopRight;

      if (fixedStart != null) {
        nStart = fixedStart;
        const topOpts = [];
        if (allowMulDiv && sharedTopMid >= 2 && nStart % sharedTopMid === 0 && nStart / sharedTopMid >= 2) {
          topOpts.push({ op: '÷', val: nStart / sharedTopMid });
        }
        if (allowMulDiv && sharedTopMid >= 2 && nStart >= 2 && nStart * sharedTopMid <= maxV) {
          topOpts.push({ op: '×', val: nStart * sharedTopMid });
        }
        if (nStart > sharedTopMid + 2) {
          topOpts.push({ op: '−', val: nStart - sharedTopMid });
        }
        if (nStart + sharedTopMid <= maxV) {
          topOpts.push({ op: '+', val: nStart + sharedTopMid });
        }
        if (!topOpts.length) return null;
        const chosenTop = topOpts[rng.randomInt(0, topOpts.length - 1)];
        topOp = chosenTop.op;
        nTopRight = chosenTop.val;
      } else {
        if (allowMulDiv && attempt < 70 && sharedTopMid >= 2 && sharedTopMid <= profile.maxDivisor && rng.random() < 0.6) {
          const maxQ = Math.min(profile.maxQuotient, Math.floor(maxV / sharedTopMid));
          if (maxQ >= profile.minFactor) {
            nTopRight = rng.randomInt(profile.minFactor, maxQ);
            nStart = sharedTopMid * nTopRight;
            topOp = '÷';
          }
        }
        if (!topOp && allowMulDiv && attempt < 70 && sharedTopMid >= 2 && sharedTopMid <= profile.maxMulB && rng.random() < 0.45) {
          const maxA = Math.min(profile.maxMulA, Math.floor(maxV / sharedTopMid));
          if (maxA >= profile.minFactor) {
            nStart = rng.randomInt(profile.minFactor, maxA);
            nTopRight = nStart * sharedTopMid;
            topOp = '×';
          }
        }
        if (!topOp) {
          const room = maxV - sharedTopMid;
          if (room < 2) return null;
          const maxTerm = Math.min(maxClose, room);
          if (maxTerm < 2) continue;
          const useSub = rng.random() < 0.5;
          if (useSub) {
            nTopRight = rng.randomInt(2, maxTerm);
            nStart = nTopRight + sharedTopMid;
            topOp = '−';
          } else {
            nStart = rng.randomInt(2, maxTerm);
            nTopRight = nStart + sharedTopMid;
            topOp = '+';
          }
        }
      }

      if (nStart > maxV || nTopRight > maxV || nStart < 2 || nTopRight < 2) continue;

      // Left edge of new ring: nStart op sharedLeftMid = nBotLeft
      let leftOp;
      let nBotLeft;
      if (allowMulDiv && sharedLeftMid >= 2 && nStart % sharedLeftMid === 0 && nStart / sharedLeftMid >= 2) {
        leftOp = '÷';
        nBotLeft = nStart / sharedLeftMid;
      } else if (nStart > sharedLeftMid + 2) {
        leftOp = '−';
        nBotLeft = nStart - sharedLeftMid;
      } else if (nStart + sharedLeftMid <= maxV) {
        leftOp = '+';
        nBotLeft = nStart + sharedLeftMid;
      } else {
        continue;
      }
      if (nBotLeft < 2 || nBotLeft > maxV) continue;

      // Right edge: nTopRight op nRightMid = nBotRight, steering nBotRight within close range of nBotLeft
      let rightOp;
      let nRightMid;
      let nBotRight;
      if (allowMulDiv && nTopRight <= Math.floor(maxV / 2) && rng.random() < 0.5) {
        const maxM = Math.min(profile.maxMulB, Math.floor(maxV / nTopRight));
        if (maxM >= profile.minFactor) {
          const m = rng.randomInt(profile.minFactor, maxM);
          const candBR = nTopRight * m;
          const dist = Math.abs(candBR - nBotLeft);
          if (dist >= 2 && dist <= maxClose) {
            nRightMid = m;
            nBotRight = candBR;
            rightOp = '×';
          }
        }
      }
      if (!rightOp && allowMulDiv && rng.random() < 0.45) {
        const divs = getCleanDivisors(nTopRight, profile.minFactor, profile.maxDivisor, profile.maxQuotient)
          .filter((d) => {
            const q = nTopRight / d;
            const dist = Math.abs(q - nBotLeft);
            return dist >= 2 && dist <= maxClose;
          });
        if (divs.length) {
          nRightMid = divs[rng.randomInt(0, divs.length - 1)];
          nBotRight = nTopRight / nRightMid;
          rightOp = '÷';
        }
      }
      if (!rightOp) {
        const loBR = Math.max(2, nBotLeft - maxClose, nTopRight - maxClose);
        const hiBR = Math.min(maxV, nBotLeft + maxClose, nTopRight + maxClose);
        if (loBR > hiBR) continue;
        let foundBR = null;
        for (let t = 0; t < 16; t += 1) {
          const cand = rng.randomInt(loBR, hiBR);
          if (Math.abs(cand - nBotLeft) < 2 || Math.abs(cand - nTopRight) < 2) continue;
          const rConn = connectAddSub(nTopRight, cand, maxV);
          if (rConn && rConn.b <= maxClose) {
            foundBR = { cand, op: rConn.op, mid: rConn.b };
            break;
          }
        }
        if (!foundBR) continue;
        nRightMid = foundBR.mid;
        nBotRight = foundBR.cand;
        rightOp = foundBR.op;
      }

      // Close bottom row: nBotLeft botOp nBotMid = nBotRight
      const botConn = connectAddSub(nBotLeft, nBotRight, maxV);
      if (!botConn || botConn.b > maxClose) continue;

      return {
        nums: {
          [cellKey(rNew, cNew)]: nStart,
          [cellKey(rNew, cNew + 4)]: nTopRight,
          [cellKey(rNew + 4, cNew)]: nBotLeft,
          [cellKey(rNew + 2, cNew + 4)]: nRightMid,
          [cellKey(rNew + 4, cNew + 4)]: nBotRight,
          [cellKey(rNew + 4, cNew + 2)]: botConn.b,
        },
        eqs: [
          { id: `r${rNew}_c${cNew}`, orientation: 'row', r: rNew, c: cNew, op: topOp },
          { id: `c${cNew}_r${rNew}`, orientation: 'col', r: rNew, c: cNew, op: leftOp },
          { id: `c${cNew + 4}_r${rNew}`, orientation: 'col', r: rNew, c: cNew + 4, op: rightOp },
          { id: `r${rNew + 4}_c${cNew}`, orientation: 'row', r: rNew + 4, c: cNew, op: botConn.op },
        ],
      };
    }
    return null;
  }

  /**
   * Constructive generator for exact 11x11 4-quadrant reference topology (20 equations, 2 blocks).
   */
  function buildMaster11x11(profile, opsMode, rng) {
    const allowMulDiv = opsMode === 'all4' && profile.id !== 'p12';
    const maxV = profile.maxVal;
    const maxClose = Math.max(profile.maxAddOp, Math.floor(maxV * 0.78));

    for (let attempt = 0; attempt < 260; attempt += 1) {
      // 1) Top-Left Quadrant (r=0..4, c=0..4)
      const tl = buildLoop(0, 0, profile, opsMode, rng);
      if (!tl) continue;
      const n24 = tl.nums['2,4'];
      const n42 = tl.nums['4,2'];

      // 2) Inner bridges from (2,2): Row 2 (2,2) op (2,4) = (2,6) and Col 2 (2,2) op (4,2) = (6,2)
      let n22;
      let n26;
      let brTopOp;
      if (allowMulDiv && n24 >= 2 && n24 <= profile.maxDivisor) {
        const maxQ = Math.min(profile.maxQuotient, Math.floor(maxV / n24));
        if (maxQ < 3) continue;
        n26 = rng.randomInt(Math.max(3, profile.minFactor), maxQ);
        n22 = n24 * n26;
        brTopOp = '÷';
      } else {
        const maxN26 = Math.min(profile.maxAddOp, maxV - n24);
        if (maxN26 < 3) continue;
        n26 = rng.randomInt(3, maxN26);
        n22 = n24 + n26;
        brTopOp = '−';
      }
      if (n22 < 4 || n22 > maxV) continue;

      let n62;
      let brLeftOp;
      if (n22 > n42 + 3 && n22 - n42 <= maxV) {
        brLeftOp = '−';
        n62 = n22 - n42;
      } else if (n22 + n42 <= maxV) {
        brLeftOp = '+';
        n62 = n22 + n42;
      } else {
        continue;
      }

      // 3) Top-Right Quadrant (r=0..4, c=6..10) anchored on (2,6) = n26
      let trFound = null;
      for (let t = 0; t < 45; t += 1) {
        let n06;
        let n46;
        let trLeftOp;
        if (allowMulDiv && n26 <= Math.floor(maxV / 2)) {
          const maxA = Math.min(profile.maxMulA, Math.floor(maxV / n26));
          if (maxA >= profile.minFactor) {
            n06 = rng.randomInt(profile.minFactor, maxA);
            n46 = n06 * n26;
            trLeftOp = '×';
          }
        }
        if (!trLeftOp) {
          const maxA = Math.min(profile.maxAddOp, maxV - n26);
          if (maxA < 3) continue;
          n06 = rng.randomInt(3, maxA);
          n46 = n06 + n26;
          trLeftOp = '+';
        }

        let n08;
        let n010;
        let trTopOp;
        if (allowMulDiv && n06 <= Math.floor(maxV / 2)) {
          const maxB = Math.min(profile.maxMulB, Math.floor(maxV / n06));
          if (maxB >= profile.minFactor) {
            n08 = rng.randomInt(profile.minFactor, maxB);
            n010 = n06 * n08;
            trTopOp = '×';
          }
        }
        if (!trTopOp) {
          const maxB = Math.min(profile.maxAddOp, maxV - n06);
          if (maxB < 3) continue;
          n08 = rng.randomInt(3, maxB);
          n010 = n06 + n08;
          trTopOp = '+';
        }

        let n210;
        let n410;
        let trRightOp;
        if (allowMulDiv) {
          const divs = getCleanDivisors(n010, profile.minFactor, profile.maxDivisor, profile.maxQuotient)
            .filter((d) => n010 / d !== n46 && Math.abs(n46 - (n010 / d)) >= 4);
          if (divs.length) {
            n210 = divs[rng.randomInt(0, divs.length - 1)];
            n410 = n010 / n210;
            trRightOp = '÷';
          }
        }
        if (!trRightOp) {
          const maxSub = Math.min(profile.maxAddOp, n010 - 3);
          if (maxSub < 3) continue;
          n210 = rng.randomInt(3, maxSub);
          n410 = n010 - n210;
          trRightOp = '−';
        }

        const trBotConn = connectAddSub(n46, n410, maxV);
        if (!trBotConn || trBotConn.b > maxClose) continue;
        const n48 = trBotConn.b;

        // 4) Bridge Col 8: (4,8) op (6,8) = (8,8)
        let n68;
        let n88;
        let brRightOp;
        if (allowMulDiv) {
          const divs = getCleanDivisors(n48, profile.minFactor, profile.maxDivisor, profile.maxQuotient);
          if (divs.length) {
            n68 = divs[rng.randomInt(0, divs.length - 1)];
            n88 = n48 / n68;
            brRightOp = '÷';
          }
        }
        if (!brRightOp) {
          if (allowMulDiv && t < 28) continue;
          if (n48 >= 6) {
            n68 = rng.randomInt(2, Math.min(maxClose, n48 - 2));
            n88 = n48 - n68;
            brRightOp = '−';
          } else if (n48 + 4 <= maxV) {
            n68 = rng.randomInt(2, Math.min(maxClose, maxV - n48));
            n88 = n48 + n68;
            brRightOp = '+';
          } else {
            continue;
          }
        }
        if (n68 < 2 || n88 < 2 || n68 > maxV || n88 > maxV) continue;

        trFound = { n06, n08, n010, n210, n46, n48, n410, n68, n88, trTopOp, trLeftOp, trRightOp, trBotOp: trBotConn.op, brRightOp };
        break;
      }
      if (!trFound) continue;

      // 5) Bottom-Left Quadrant (r=6..10, c=0..4) anchored on (6,2) = n62
      let blFound = null;
      for (let t = 0; t < 45; t += 1) {
        let n60;
        let n80;
        let n100;
        let blLeftOp;
        if (allowMulDiv && t < 32) {
          const d = pickDivPair(profile, rng, Math.min(maxV - 8, n62 + 6), maxV);
          if (d) {
            n60 = d.a;
            n80 = d.b;
            n100 = d.q;
            blLeftOp = '÷';
          }
        }
        if (!blLeftOp) {
          const canAbove = n62 + 4 <= maxV;
          const canAddTop = n62 <= maxV - 6;
          if (canAbove && (!canAddTop || rng.random() < 0.65)) {
            n60 = rng.randomInt(Math.max(8, n62 + 3), maxV);
          } else if (canAddTop) {
            n60 = rng.randomInt(4, Math.min(maxClose, maxV - n62));
          } else {
            continue;
          }
          if (n60 >= 8 && rng.random() < 0.7) {
            n80 = rng.randomInt(2, Math.min(maxClose, n60 - 2));
            n100 = n60 - n80;
            blLeftOp = '−';
          } else if (n60 + 4 <= maxV) {
            n80 = rng.randomInt(2, Math.min(maxClose, maxV - n60));
            n100 = n60 + n80;
            blLeftOp = '+';
          } else {
            continue;
          }
        }

        let blTopOp;
        let n64;
        if (n60 > n62 + 2) {
          blTopOp = '−';
          n64 = n60 - n62;
        } else if (n60 + n62 <= maxV) {
          blTopOp = '+';
          n64 = n60 + n62;
        } else {
          continue;
        }

        let n102;
        let n104;
        let blBotOp;
        if (allowMulDiv && n100 <= Math.floor(maxV / 2)) {
          const maxF = Math.min(profile.maxMulB, Math.floor(maxV / n100));
          if (maxF >= profile.minFactor) {
            n102 = rng.randomInt(profile.minFactor, maxF);
            n104 = n100 * n102;
            blBotOp = '×';
          }
        }
        if (!blBotOp) {
          const maxAdd = Math.min(maxClose, maxV - n100);
          if (maxAdd >= 2) {
            n102 = rng.randomInt(2, maxAdd);
            n104 = n100 + n102;
            blBotOp = '+';
          } else if (n100 >= 6) {
            n102 = rng.randomInt(2, Math.min(maxClose, n100 - 2));
            n104 = n100 - n102;
            blBotOp = '−';
          } else {
            continue;
          }
        }

        const blRightConn = connectAddSub(n64, n104, maxV);
        if (!blRightConn || blRightConn.b > maxClose) continue;
        const n84 = blRightConn.b;

        // 6) Bridge Row 8: (8,4) op (8,6) = (8,8)
        const brBotConn = connectAddSub(n84, trFound.n88, maxV);
        if (!brBotConn || brBotConn.b > maxClose) continue;
        const n86 = brBotConn.b;

        blFound = { n60, n80, n100, n64, n84, n102, n104, n86, blTopOp, blLeftOp, blRightOp: blRightConn.op, blBotOp, brBotOp: brBotConn.op };
        break;
      }
      if (!blFound) continue;

      // 7) Bottom-Right Quadrant (r=6..10, c=6..10) anchored on (6,8) = n68 and (8,6) = n86
      let brFound = null;
      for (let t = 0; t < 40; t += 1) {
        let n66;
        let n610;
        let brqTopOp;
        if (allowMulDiv && trFound.n68 <= Math.floor(maxV / 2)) {
          const maxA = Math.min(profile.maxMulA, Math.floor(maxV / trFound.n68));
          if (maxA >= profile.minFactor) {
            n66 = rng.randomInt(profile.minFactor, maxA);
            n610 = n66 * trFound.n68;
            brqTopOp = '×';
          }
        }
        if (!brqTopOp) {
          const maxA = Math.min(profile.maxAddOp, maxV - trFound.n68);
          if (maxA < 3) continue;
          n66 = rng.randomInt(3, maxA);
          n610 = n66 + trFound.n68;
          brqTopOp = '+';
        }

        let brqLeftOp;
        let n106;
        if (n66 + blFound.n86 <= maxV) {
          brqLeftOp = '+';
          n106 = n66 + blFound.n86;
        } else if (n66 > blFound.n86 + 2) {
          brqLeftOp = '−';
          n106 = n66 - blFound.n86;
        } else {
          continue;
        }

        // Close bottom-right corner (10,10) inside intersection range
        const loC = Math.max(2, n610 - maxClose, n106 - maxClose);
        const hiC = Math.min(maxV, n610 + maxClose, n106 + maxClose);
        if (loC > hiC) continue;
        let n1010 = null;
        let brqRightConn = null;
        let brqBotConn = null;
        for (let k = 0; k < 16; k += 1) {
          const cand = rng.randomInt(loC, hiC);
          if (Math.abs(cand - n610) < 2 || Math.abs(cand - n106) < 2) continue;
          const rc = connectAddSub(n610, cand, maxV);
          const bc = connectAddSub(n106, cand, maxV);
          if (rc && bc && rc.b <= maxClose && bc.b <= maxClose) {
            n1010 = cand;
            brqRightConn = rc;
            brqBotConn = bc;
            break;
          }
        }
        if (n1010 == null) continue;

        brFound = {
          n66,
          n610,
          n106,
          n810: brqRightConn.b,
          n108: brqBotConn.b,
          n1010,
          brqTopOp,
          brqLeftOp,
          brqRightOp: brqRightConn.op,
          brqBotOp: brqBotConn.op,
        };
        break;
      }
      if (!brFound) continue;

      const nums = {
        ...tl.nums,
        '2,2': n22,
        '2,6': n26,
        '6,2': n62,
        '0,6': trFound.n06,
        '0,8': trFound.n08,
        '0,10': trFound.n010,
        '2,10': trFound.n210,
        '4,6': trFound.n46,
        '4,8': trFound.n48,
        '4,10': trFound.n410,
        '6,8': trFound.n68,
        '8,8': trFound.n88,
        '6,0': blFound.n60,
        '8,0': blFound.n80,
        '10,0': blFound.n100,
        '6,4': blFound.n64,
        '8,4': blFound.n84,
        '10,2': blFound.n102,
        '10,4': blFound.n104,
        '8,6': blFound.n86,
        '6,6': brFound.n66,
        '6,10': brFound.n610,
        '10,6': brFound.n106,
        '8,10': brFound.n810,
        '10,8': brFound.n108,
        '10,10': brFound.n1010,
      };

      const eqs = [
        ...tl.eqs,
        { id: 'br_top', orientation: 'row', r: 2, c: 2, op: brTopOp },
        { id: 'br_left', orientation: 'col', r: 2, c: 2, op: brLeftOp },
        { id: 'tr_top', orientation: 'row', r: 0, c: 6, op: trFound.trTopOp },
        { id: 'tr_left', orientation: 'col', r: 0, c: 6, op: trFound.trLeftOp },
        { id: 'tr_right', orientation: 'col', r: 0, c: 10, op: trFound.trRightOp },
        { id: 'tr_bot', orientation: 'row', r: 4, c: 6, op: trFound.trBotOp },
        { id: 'br_right', orientation: 'col', r: 4, c: 8, op: trFound.brRightOp },
        { id: 'bl_top', orientation: 'row', r: 6, c: 0, op: blFound.blTopOp },
        { id: 'bl_left', orientation: 'col', r: 6, c: 0, op: blFound.blLeftOp },
        { id: 'bl_right', orientation: 'col', r: 6, c: 4, op: blFound.blRightOp },
        { id: 'bl_bot', orientation: 'row', r: 10, c: 0, op: blFound.blBotOp },
        { id: 'br_bot', orientation: 'row', r: 8, c: 4, op: blFound.brBotOp },
        { id: 'brq_top', orientation: 'row', r: 6, c: 6, op: brFound.brqTopOp },
        { id: 'brq_left', orientation: 'col', r: 6, c: 6, op: brFound.brqLeftOp },
        { id: 'brq_right', orientation: 'col', r: 6, c: 10, op: brFound.brqRightOp },
        { id: 'brq_bot', orientation: 'row', r: 10, c: 6, op: brFound.brqBotOp },
      ];

      return {
        nums,
        eqs,
        blocks: [{ r: 3, c: 3 }, { r: 7, c: 7 }],
      };
    }
    return null;
  }

  function buildRawTopology(topologyId, profile, opsMode, rng) {
    if (topologyId === 'starter_5x5') {
      const loop = buildLoop(0, 0, profile, opsMode, rng);
      if (!loop) return null;
      return { nums: loop.nums, eqs: loop.eqs, blocks: [] };
    }

    if (topologyId === 'twin_7x7') {
      for (let attempt = 0; attempt < 80; attempt += 1) {
        const l1 = buildLoop(0, 0, profile, opsMode, rng);
        if (!l1) continue;
        const l2 = attachDiagonalRing(l1.nums, 2, 2, profile, opsMode, rng);
        if (!l2) continue;
        return {
          nums: { ...l1.nums, ...l2.nums },
          eqs: [...l1.eqs, ...l2.eqs],
          blocks: [{ r: 3, c: 3 }],
        };
      }
      return null;
    }

    if (topologyId === 'triple_9x9') {
      for (let attempt = 0; attempt < 120; attempt += 1) {
        const l1 = buildLoop(0, 0, profile, opsMode, rng);
        if (!l1) continue;
        const l2 = attachDiagonalRing(l1.nums, 2, 2, profile, opsMode, rng);
        if (!l2) continue;
        const merged12 = { ...l1.nums, ...l2.nums };
        const l3 = attachDiagonalRing(merged12, 4, 4, profile, opsMode, rng);
        if (!l3) continue;
        return {
          nums: { ...merged12, ...l3.nums },
          eqs: [...l1.eqs, ...l2.eqs, ...l3.eqs],
          blocks: [{ r: 3, c: 3 }, { r: 5, c: 5 }],
        };
      }
      return null;
    }

    return buildMaster11x11(profile, opsMode, rng);
  }

  function materializeGrid(topologyId, raw) {
    const topo = TOPOLOGIES[topologyId];
    const cellMap = new Map();
    const equations = [];

    Object.entries(raw.nums).forEach(([key, val]) => {
      const [r, c] = key.split(',').map(Number);
      cellMap.set(key, { id: key, r, c, kind: 'num', value: val, given: true });
    });

    raw.eqs.forEach((eq) => {
      const dr = eq.orientation === 'col' ? 1 : 0;
      const dc = eq.orientation === 'row' ? 1 : 0;
      const aId = cellKey(eq.r, eq.c);
      const opId = cellKey(eq.r + dr, eq.c + dc);
      const bId = cellKey(eq.r + dr * 2, eq.c + dc * 2);
      const eqSignId = cellKey(eq.r + dr * 3, eq.c + dc * 3);
      const cId = cellKey(eq.r + dr * 4, eq.c + dc * 4);

      cellMap.set(opId, { id: opId, r: eq.r + dr, c: eq.c + dc, kind: 'op', value: eq.op });
      cellMap.set(eqSignId, { id: eqSignId, r: eq.r + dr * 3, c: eq.c + dc * 3, kind: 'eq', value: '=' });

      equations.push({
        id: eq.id,
        orientation: eq.orientation,
        aId,
        op: eq.op,
        bId,
        cId,
        cellIds: [aId, opId, bId, eqSignId, cId],
      });
    });

    (raw.blocks || []).forEach((blk) => {
      const key = cellKey(blk.r, blk.c);
      if (!cellMap.has(key)) {
        cellMap.set(key, { id: key, r: blk.r, c: blk.c, kind: 'block', value: '' });
      }
    });

    const cells = Array.from(cellMap.values()).sort((x, y) => (x.r - y.r) || (x.c - y.c));
    return { rows: topo.rows, cols: topo.cols, cells, equations };
  }

  function describeStep(eq, role, a, b, c, answer) {
    const dirLabel = eq.orientation === 'row' ? 'แนวนอน' : 'แนวตั้ง';
    const boxA = role === 'a' ? '□' : String(a);
    const boxB = role === 'b' ? '□' : String(b);
    const boxC = role === 'c' ? '□' : String(c);
    const formulaText = `${boxA} ${eq.op} ${boxB} = ${boxC}`;

    if (role === 'c') {
      return {
        formulaText,
        thinkingText: `${dirLabel}: ${a} ${eq.op} ${b} = ${answer}`,
      };
    }

    if (eq.op === '+') {
      const known = role === 'a' ? b : a;
      return {
        formulaText,
        thinkingText: `${dirLabel}: ${formulaText} → คิดย้อนกลับ ${c} − ${known} = ${answer}`,
      };
    }
    if (eq.op === '−') {
      if (role === 'a') {
        return {
          formulaText,
          thinkingText: `${dirLabel}: ${formulaText} → คิดย้อนกลับ ${c} + ${b} = ${answer}`,
        };
      }
      return {
        formulaText,
        thinkingText: `${dirLabel}: ${formulaText} → คิดย้อนกลับ ${a} − ${c} = ${answer}`,
      };
    }
    if (eq.op === '×') {
      const known = role === 'a' ? b : a;
      return {
        formulaText,
        thinkingText: `${dirLabel}: ${formulaText} → คิดย้อนกลับ ${c} ÷ ${known} = ${answer}`,
      };
    }
    // op === '÷'
    if (role === 'a') {
      return {
        formulaText,
        thinkingText: `${dirLabel}: ${formulaText} → คิดย้อนกลับ ${c} × ${b} = ${answer}`,
      };
    }
    return {
      formulaText,
      thinkingText: `${dirLabel}: ${formulaText} → คิดย้อนกลับ ${a} ÷ ${c} = ${answer}`,
    };
  }

  function solveSingleUnknown(eq, knownMap) {
    const hasA = knownMap.has(eq.aId);
    const hasB = knownMap.has(eq.bId);
    const hasC = knownMap.has(eq.cId);
    const knownCount = (hasA ? 1 : 0) + (hasB ? 1 : 0) + (hasC ? 1 : 0);
    if (knownCount !== 2) return null;

    const a = knownMap.get(eq.aId);
    const b = knownMap.get(eq.bId);
    const c = knownMap.get(eq.cId);

    let role;
    let targetId;
    let ans;

    if (!hasC) {
      role = 'c';
      targetId = eq.cId;
      ans = evalOp(a, eq.op, b);
    } else if (!hasA) {
      role = 'a';
      targetId = eq.aId;
      if (eq.op === '+') ans = c - b;
      else if (eq.op === '−') ans = c + b;
      else if (eq.op === '×') ans = b !== 0 && c % b === 0 ? c / b : NaN;
      else if (eq.op === '÷') ans = c * b;
    } else {
      role = 'b';
      targetId = eq.bId;
      if (eq.op === '+') ans = c - a;
      else if (eq.op === '−') ans = a - c;
      else if (eq.op === '×') ans = a !== 0 && c % a === 0 ? c / a : NaN;
      else if (eq.op === '÷') ans = c !== 0 && a % c === 0 ? a / c : NaN;
    }

    if (!Number.isInteger(ans) || ans < 1) return null;
    const finalA = role === 'a' ? ans : a;
    const finalB = role === 'b' ? ans : b;
    const finalC = role === 'c' ? ans : c;
    if (evalOp(finalA, eq.op, finalB) !== finalC) return null;

    const { formulaText, thinkingText } = describeStep(eq, role, finalA, finalB, finalC, ans);
    return {
      targetId,
      targetRole: role,
      equationId: eq.id,
      orientation: eq.orientation,
      equationCellIds: eq.cellIds.slice(),
      answer: ans,
      formulaText,
      thinkingText,
    };
  }

  /**
   * Forward 1-unknown deductive solver.
   * Returns exact step-by-step solve sequence if uniquely solvable without guessing.
   */
  function solveStepByStep(puzzle) {
    const known = new Map();
    const allNumIds = [];
    const cellById = new Map();

    for (const cell of puzzle.cells) {
      cellById.set(cell.id, cell);
      if (cell.kind === 'num') {
        allNumIds.push(cell.id);
        if (cell.given) known.set(cell.id, cell.value);
      }
    }

    const steps = [];
    let progress = true;
    while (progress && known.size < allNumIds.length) {
      progress = false;
      // Prefer direct (c) steps when available at equal depth, then top-to-bottom natural reading order
      let best = null;
      for (const eq of puzzle.equations) {
        const cand = solveSingleUnknown(eq, known);
        if (!cand) continue;
        if (!best || (best.targetRole !== 'c' && cand.targetRole === 'c')) {
          best = cand;
          if (best.targetRole === 'c') break;
        }
      }
      if (best) {
        const expected = cellById.get(best.targetId)?.value;
        if (expected != null && best.answer !== expected) {
          return {
            solved: false,
            unique: false,
            steps,
            values: Object.fromEntries(known.entries()),
            unsolvedIds: allNumIds.filter((id) => !known.has(id)),
          };
        }
        known.set(best.targetId, best.answer);
        steps.push({ stepNo: steps.length + 1, ...best });
        progress = true;
      }
    }

    const unsolvedIds = allNumIds.filter((id) => !known.has(id));
    return {
      solved: unsolvedIds.length === 0,
      unique: unsolvedIds.length === 0,
      steps,
      values: Object.fromEntries(known.entries()),
      unsolvedIds,
    };
  }

  function carveBlanks(grid, profile, blankLevel, rng) {
    const ratio = BLANK_RATIOS[blankLevel] || BLANK_RATIOS.medium;
    const numCells = grid.cells.filter((c) => c.kind === 'num');
    const targetBlanks = Math.max(2, Math.min(numCells.length - 2, Math.round(numCells.length * ratio)));

    // Classify cells: how often a cell is a result 'c' vs operand 'a'/'b'
    const roleCounts = new Map();
    numCells.forEach((c) => roleCounts.set(c.id, { c: 0, ab: 0 }));
    grid.equations.forEach((eq) => {
      roleCounts.get(eq.cId).c += 1;
      roleCounts.get(eq.aId).ab += 1;
      roleCounts.get(eq.bId).ab += 1;
    });

    // Weighted shuffle matching grade's reverse-thinking bias
    const candidates = shuffle(numCells, rng).sort((x, y) => {
      const rx = roleCounts.get(x.id);
      const ry = roleCounts.get(y.id);
      const xIsRev = rx.c === 0;
      const yIsRev = ry.c === 0;
      const scoreX = (xIsRev ? profile.reverseBias : (1 - profile.reverseBias)) + rng.random() * 0.45;
      const scoreY = (yIsRev ? profile.reverseBias : (1 - profile.reverseBias)) + rng.random() * 0.45;
      return scoreY - scoreX;
    });

    let blankCount = 0;
    for (const cell of candidates) {
      if (blankCount >= targetBlanks) break;
      cell.given = false;
      const res = solveStepByStep(grid);
      if (res.solved && res.unique) {
        blankCount += 1;
      } else {
        cell.given = true;
      }
    }

    const finalSolve = solveStepByStep(grid);
    const stepByCell = new Map(finalSolve.steps.map((s) => [s.targetId, s.stepNo]));
    const blanks = [];
    for (const cell of grid.cells) {
      if (cell.kind === 'num' && !cell.given) {
        cell.stepNo = stepByCell.get(cell.id) || 0;
        blanks.push(cell.id);
      } else if (cell.kind === 'num') {
        delete cell.stepNo;
      }
    }

    return { blanks, solveSteps: finalSolve.steps };
  }

  function verifyPuzzle(puzzle) {
    const errors = [];
    if (!puzzle || !Array.isArray(puzzle.cells) || !Array.isArray(puzzle.equations)) {
      return { ok: false, errors: ['Invalid puzzle structure'] };
    }
    const profile = GRADE_PROFILES[puzzle.grade] || GRADE_PROFILES.p4;
    const numMap = new Map();
    for (const cell of puzzle.cells) {
      if (cell.kind === 'num') {
        if (!Number.isInteger(cell.value) || cell.value < 1 || cell.value > profile.maxVal) {
          errors.push(`Cell ${cell.id} value ${cell.value} out of grade range 1..${profile.maxVal}`);
        }
        numMap.set(cell.id, cell.value);
      }
    }

    for (const eq of puzzle.equations) {
      const a = numMap.get(eq.aId);
      const b = numMap.get(eq.bId);
      const c = numMap.get(eq.cId);
      if (!isValidEdge(a, eq.op, b, c, profile.maxVal)) {
        errors.push(`Equation ${eq.id} invalid or trivial: ${a} ${eq.op} ${b} = ${c}`);
      }
      if (puzzle.opsMode === 'addsub' && eq.op !== '+' && eq.op !== '−') {
        errors.push(`Equation ${eq.id} uses disallowed op ${eq.op} in addsub mode`);
      }
    }

    const blankCells = puzzle.cells.filter((c) => c.kind === 'num' && !c.given);
    if (blankCells.length < 2) {
      errors.push(`Too few blank cells: ${blankCells.length}`);
    }

    const solveRes = solveStepByStep(puzzle);
    if (!solveRes.solved || !solveRes.unique) {
      errors.push(`Puzzle not uniquely solvable step-by-step (unsolved: ${solveRes.unsolvedIds.join(',')})`);
    }
    if (solveRes.steps.length !== blankCells.length) {
      errors.push(`Step count mismatch: ${solveRes.steps.length} vs ${blankCells.length} blanks`);
    }

    return { ok: errors.length === 0, errors };
  }

  function buildCanonicalKey(topologyId, grid) {
    const numSig = grid.cells
      .filter((c) => c.kind === 'num')
      .map((c) => `${c.id}:${c.value}:${c.given ? 'g' : 'b'}`)
      .join('|');
    const opSig = grid.equations.map((e) => e.op).join('');
    return `${topologyId}#${opSig}#${numSig}`;
  }

  function generateCrossMathPuzzle(options, externalRng) {
    const opts = options || {};
    const grade = GRADE_PROFILES[opts.grade] ? opts.grade : 'p4';
    const profile = GRADE_PROFILES[grade];
    const topologyId = opts.topology && opts.topology !== 'auto' && TOPOLOGIES[opts.topology]
      ? opts.topology
      : profile.defaultTopology;
    const opsMode = opts.opsMode && opts.opsMode !== 'auto'
      ? (grade === 'p12' ? 'addsub' : opts.opsMode)
      : profile.defaultOps;
    const blankLevel = BLANK_RATIOS[opts.blankLevel] ? opts.blankLevel : 'medium';
    const rng = externalRng || createSeededRng(opts.seed != null ? opts.seed : Date.now());

    for (let retry = 0; retry < 30; retry += 1) {
      const raw = buildRawTopology(topologyId, profile, opsMode, rng);
      if (!raw) continue;
      const grid = materializeGrid(topologyId, raw);
      const { blanks, solveSteps } = carveBlanks(grid, profile, blankLevel, rng);
      const reverseStepCount = solveSteps.filter((s) => s.targetRole !== 'c').length;
      const puzzle = {
        topologyId,
        grade,
        opsMode,
        blankLevel,
        rows: grid.rows,
        cols: grid.cols,
        cells: grid.cells,
        equations: grid.equations,
        blanks,
        solveSteps,
        canonicalKey: buildCanonicalKey(topologyId, grid),
        stats: {
          equationCount: grid.equations.length,
          numberCount: grid.cells.filter((c) => c.kind === 'num').length,
          blankCount: blanks.length,
          reverseStepCount,
        },
      };
      const check = verifyPuzzle(puzzle);
      if (check.ok) return puzzle;
    }

    throw new Error(`Unable to generate valid Cross-Math puzzle for ${grade}/${topologyId}/${opsMode}`);
  }

  const api = Object.freeze({
    VERSION: '2.0.0',
    TOPOLOGIES,
    GRADE_PROFILES,
    BLANK_RATIOS,
    createSeededRng,
    generateCrossMathPuzzle,
    solveStepByStep,
    verifyPuzzle,
  });

  if (root) {
    root.CrossMathEngine = api;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.CrossMathEngine = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
