/* vocab-sheet-100.js — ระบบรวมคำศัพท์จากหลายหมวดและจัดตาราง 100 คำต่อแผ่น A4 */
(function () {
  'use strict';

  const GRID_PRESETS = {
    '5x20-portrait': {
      id: '5x20-portrait',
      label: 'A4 แนวตั้ง 5×20 ช่อง (ตัวใหญ่สุด)',
      orientation: 'portrait',
      cols: 5,
      rows: 20,
      tableHeightMm: 252,
      fontSizes: { xl: '17pt', lg: '15pt', md: '13pt', sm: '11pt', xs: '9.5pt' },
    },
    '4x25-portrait': {
      id: '4x25-portrait',
      label: 'A4 แนวตั้ง 4×25 ช่อง (เหมาะกับคำ/สำนวนยาว)',
      orientation: 'portrait',
      cols: 4,
      rows: 25,
      tableHeightMm: 252,
      fontSizes: { xl: '15pt', lg: '13.5pt', md: '12pt', sm: '10.5pt', xs: '9pt' },
    },
    '5x20-landscape': {
      id: '5x20-landscape',
      label: 'A4 แนวนอน 5×20 ช่อง (ช่องกว้างพิเศษ)',
      orientation: 'landscape',
      cols: 5,
      rows: 20,
      tableHeightMm: 166,
      fontSizes: { xl: '14pt', lg: '12.5pt', md: '11.5pt', sm: '10pt', xs: '8.5pt' },
    },
    '10x10-landscape': {
      id: '10x10-landscape',
      label: 'A4 แนวนอน 10×10 ช่อง (ตารางจัตุรัส)',
      orientation: 'landscape',
      cols: 10,
      rows: 10,
      tableHeightMm: 166,
      fontSizes: { xl: '13.5pt', lg: '12pt', md: '10.5pt', sm: '9pt', xs: '8pt' },
    },
  };

  function sanitize(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function mulberry32(seed) {
    let a = (Number(seed) || 1) >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleWithRng(items, rng) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  const THAI_COLLATOR = (typeof Intl !== 'undefined' && Intl.Collator)
    ? new Intl.Collator('th')
    : null;

  const WORD_SEGMENTER = (typeof Intl !== 'undefined' && Intl.Segmenter)
    ? new Intl.Segmenter('th', { granularity: 'word' })
    : null;

  const GRAPHEME_SEGMENTER = (typeof Intl !== 'undefined' && Intl.Segmenter)
    ? new Intl.Segmenter('th', { granularity: 'grapheme' })
    : null;

  const IRREGULAR_MATRA_INFO = {
    kok: { sectionName: 'แม่กก', sound: 'ก', label: 'กก (ก)' },
    kod: { sectionName: 'แม่กด', sound: 'ด', label: 'กด (ด)' },
    kon: { sectionName: 'แม่กน', sound: 'น', label: 'กน (น)' },
    kob: { sectionName: 'แม่กบ', sound: 'บ', label: 'กบ (บ)' },
  };

  const IRREGULAR_CONSONANT_MAP = {
    // แม่กก (เสียง ก)
    'ข': 'kok', 'ฃ': 'kok', 'ค': 'kok', 'ฅ': 'kok', 'ฆ': 'kok',
    // แม่กด (เสียง ด)
    'จ': 'kod', 'ช': 'kod', 'ซ': 'kod', 'ฌ': 'kod', 'ฎ': 'kod', 'ฏ': 'kod',
    'ฐ': 'kod', 'ฑ': 'kod', 'ฒ': 'kod', 'ต': 'kod', 'ถ': 'kod', 'ท': 'kod',
    'ธ': 'kod', 'ศ': 'kod', 'ษ': 'kod', 'ส': 'kod',
    // แม่กน (เสียง น)
    'ญ': 'kon', 'ณ': 'kon', 'ร': 'kon', 'ล': 'kon', 'ฬ': 'kon',
    // แม่กบ (เสียง บ)
    'ป': 'kob', 'พ': 'kob', 'ฟ': 'kob', 'ภ': 'kob',
  };

  const THAI_CLUSTER_ONSET = '(?:ห[งญนมยรลว]|อ[ย]|จ[ร](?=ิง)|สร(?=[ัว]|าง|อย|วง|็จ)|ทร(?=[าัิีึืุูเแโ]|ัว|[กงดตนบปพมย])|[กขคตปผพ][รลว]|[บดฟ][รล]|ศร)';
  const THAI_INITIAL_CLUSTER = `(?:${THAI_CLUSTER_ONSET}|[ก-ฮ])`;
  const THAI_VOWEL_CLUSTER = THAI_INITIAL_CLUSTER;
  const THAI_ATTACHED_VOWEL_RE = /^[\u0E30-\u0E39\u0E45\u0E47]/;
  const THAI_LEADING_SYL_RE = new RegExp(`^(?:เ${THAI_VOWEL_CLUSTER}(?:ียะ|ี[่้๊๋]?ย|ือะ|ื[่้๊๋]?อ|าะ|อะ|[ิีึือาัะ็])?|แ${THAI_VOWEL_CLUSTER}(?:็?อ?|[ะ็])?|โ${THAI_VOWEL_CLUSTER}ะ?|[ใไ]${THAI_VOWEL_CLUSTER})`);
  const THAI_VOWEL_SYL_RE = new RegExp(`^${THAI_VOWEL_CLUSTER}(?:ัวะ|ัว|ือ|็อ?|รร[ก-ฮ]?$|รร|[ะาำิีึืุูั]|[่้๊๋]?ว(?=[กงดตนบปพมยจชลณศษสคฆขถทธภ](?![\\u0E30-\\u0E39\\u0E45\\u0E47])|ร(?![\\u0E30-\\u0E39\\u0E45\\u0E47ร]))|อ(?![\\u0E30-\\u0E39\\u0E45\\u0E47]))`);
  const THAI_CVC_SYL_RE = new RegExp(`^${THAI_INITIAL_CLUSTER}[ก-ฮ]`);

  function stripKarantAndSilentStems(tok) {
    let t = String(tok || '');
    // Preserve leading onset after เ/แ/โ/ใ/ไ (e.g. ไมค์ must strip only ค์, not มค์)
    t = t.replace(/(?<![เแโใไ][ก-ฮ])(?:สตร์|ตร์|ทธ์|นทร์|พท์|กษ์|นต์|ลน์|สด์|มส์|นส์)/g, '');
    const stripped = t.replace(/[ก-ฮ][\u0E31\u0E34-\u0E3A]?\u0E4C/g, '');
    t = /[ก-ฮ]/.test(stripped) ? stripped : t.replace(/\u0E4C/g, '');
    // Silent final -ิ/-ุ on common Pali/Sanskrit stems (เหตุ, ชาติ, ญาติ, ธาตุ, เกียรติ, ปฏิบัติ, สมบัติ, ประวัติ)
    t = t.replace(/(เหตุ)(?!การณ์)/g, 'เหต');
    t = t.replace(/(ชาติ|ญาติ|ธาตุ|เกียรติ|ประวัติ|สมบัติ|ปฏิบัติ|วิบัติ|อนุมัติ)/g, (m) => m.slice(0, -1));
    return t.replace(/[ฺ่้๊๋ๆ]/g, '');
  }

  function segmentThaiGraphemes(str) {
    const text = String(str || '');
    if (!text) return [];
    if (GRAPHEME_SEGMENTER) {
      const out = [];
      for (const seg of GRAPHEME_SEGMENTER.segment(text)) out.push(seg.segment);
      return out;
    }
    const parts = [];
    for (let i = 0; i < text.length; i++) {
      let ch = text[i];
      while (i + 1 < text.length && /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(text[i + 1])) {
        ch += text[++i];
      }
      parts.push(ch);
    }
    return parts;
  }

  function segmentThaiWords(str) {
    const text = String(str || '').trim();
    if (!text) return [];
    if (WORD_SEGMENTER) {
      const out = [];
      for (const seg of WORD_SEGMENTER.segment(text)) {
        const piece = seg.segment.trim();
        if (piece) out.push(piece);
      }
      return out;
    }
    return text.split(/\s+/).filter(Boolean);
  }

  function countThaiGraphemes(str) {
    return segmentThaiGraphemes(String(str || '').trim()).length;
  }

  function sortWordsThai(items) {
    const arr = Array.isArray(items) ? items.slice() : [];
    arr.sort((a, b) => {
      const wa = String(a && a.word != null ? a.word : a || '').trim();
      const wb = String(b && b.word != null ? b.word : b || '').trim();
      return THAI_COLLATOR ? THAI_COLLATOR.compare(wa, wb) : wa.localeCompare(wb, 'th');
    });
    return arr;
  }

  function buildReadingLookup() {
    const map = new Map();
    if (typeof window === 'undefined') return map;
    const wordsMap = window.GAME_DATA && window.GAME_DATA.words;
    if (wordsMap) {
      const slugs = Object.keys(wordsMap);
      for (let s = 0; s < slugs.length; s++) {
        const list = Array.isArray(wordsMap[slugs[s]]) ? wordsMap[slugs[s]] : [];
        for (let i = 0; i < list.length; i++) {
          const it = list[i];
          if (!it || it.content_status === 'quarantined') continue;
          const w = String(it.word || '').trim();
          const r = String(it.reading || '').trim();
          if (w && r && r.indexOf('-') !== -1 && !map.has(w)) {
            map.set(w, r);
          }
        }
      }
    }
    if (window.ThaiSpellingDecoder && typeof window.ThaiSpellingDecoder.getWords === 'function') {
      const decWords = window.ThaiSpellingDecoder.getWords();
      if (Array.isArray(decWords)) {
        for (let i = 0; i < decWords.length; i++) {
          const dw = decWords[i];
          const w = String(dw && dw.word ? dw.word : '').trim();
          const r = String(dw && dw.reading ? dw.reading : '').trim();
          if (w && r && (r.indexOf('-') !== -1 || !map.has(w))) {
            map.set(w, r);
          }
        }
      }
    }
    return map;
  }

  function resolveWordReading(item, readingLookup) {
    const word = String(item && item.word != null ? item.word : item || '').trim();
    const rawReading = String(item && item.reading ? item.reading : '').trim();
    if (rawReading && rawReading.indexOf('-') !== -1) return rawReading;
    if (readingLookup && readingLookup.has(word)) {
      return readingLookup.get(word);
    }
    return rawReading || word;
  }

  function countThaiSyllablesFallback(text) {
    // Strip only phinthu (ฺ) before Intl.Segmenter so tone-marked dictionary words (เครื่อง, เขื่อน, เกี๊ยว) stay intact
    const normalizedText = String(text || '').replace(/\u0E3A/g, '');
    const rawTokens = segmentThaiWords(normalizedText);
    const tokens = [];
    for (let i = 0; i < rawTokens.length; i++) {
      const cleaned = stripKarantAndSilentStems(rawTokens[i]);
      if (!cleaned) continue;
      // Re-attach fragments erroneously split by Intl.Segmenter:
      // 1) fragments starting with dependent vowels/tonemarks (e.g. เซ + ียม, หร + ่าม)
      // 2) lone trailing coda consonants (e.g. เสีย + น)
      // 3) leading-vowel onset split before cluster liquid+vowel (e.g. เห + รียน, แก + ร็ก, แค + ล่ว)
      const prev = tokens.length > 0 ? tokens[tokens.length - 1] : '';
      if (
        tokens.length > 0 &&
        (/^[\u0E30-\u0E3A\u0E45\u0E47\u0E48-\u0E4B]/.test(rawTokens[i].replace(/\u0E3A/g, '')) ||
          (/^[ก-ฮ]$/.test(cleaned) && !/[ะาำ]$/.test(prev)) ||
          (/^[เแโใไ][ก-ฮ]$/.test(prev) && /^[รลว][\u0E30-\u0E39\u0E45\u0E47]/.test(cleaned)) ||
          (/^[เแโใไ]?ห$/.test(prev) && /^[งญนมยรลว]/.test(cleaned)))
      ) {
        tokens[tokens.length - 1] += cleaned;
      } else {
        tokens.push(cleaned);
      }
    }
    let total = 0;
    for (let t = 0; t < tokens.length; t++) {
      let tok = tokens[t];
      if (!/[ก-ฮ]/.test(tok)) continue;

      let pos = 0;
      let syls = 0;
      while (pos < tok.length) {
        const sub = tok.slice(pos);
        let m = null;
        if (/^[เแโใไ]/.test(sub)) {
          m = sub.match(THAI_LEADING_SYL_RE);
          if (m) {
            let adv = m[0].length;
            const rest = sub.slice(adv);
            const hasExplicitOpenEnd = /[ะาำ]/.test(m[0]) || /^เ.*[า]$/.test(m[0]);
            if (!hasExplicitOpenEnd && rest.length > 0 && /^[ก-ฮ]/.test(rest)) {
              const startsWithClusterVowel = /^(?:ห[งญนมยรลว]|[กขคตปผพบดฟ][รลว]|ทร)[\u0E30-\u0E39\u0E45\u0E47]/.test(rest);
              if (!startsWithClusterVowel && (rest.length === 1 || !THAI_ATTACHED_VOWEL_RE.test(rest[1]))) {
                adv += 1;
              }
            }
            syls++;
            pos += adv;
            continue;
          }
        }
        m = sub.match(THAI_VOWEL_SYL_RE);
        if (m) {
          let adv = m[0].length;
          const rest = sub.slice(adv);
          const openOnly = /[ะำ]$/.test(m[0]) || /ัวะ?$/.test(m[0]) || /รร[ก-ฮ]?$/.test(m[0]);
          if (!openOnly && rest.length > 0 && /^[ก-ฮ]/.test(rest)) {
            const startsWithClusterVowel = /^(?:ห[งญนมยรลว]|[กขคตปผพบดฟ][รลว]|ทร)[\u0E30-\u0E39\u0E45\u0E47]/.test(rest);
            if (!startsWithClusterVowel && (rest.length === 1 || !THAI_ATTACHED_VOWEL_RE.test(rest[1]))) {
              adv += 1;
            }
          }
          syls++;
          pos += adv;
          continue;
        }
        m = sub.match(THAI_CVC_SYL_RE);
        if (m) {
          const c1Len = m[0].length - 1;
          const afterC1 = sub.slice(c1Len);
          if (afterC1.length >= 2 && THAI_ATTACHED_VOWEL_RE.test(afterC1[1])) {
            syls++;
            pos += c1Len;
            continue;
          }
          const after = sub.slice(m[0].length);
          if (c1Len === 1 && after.length === 1 && /^[ก-ฮ]$/.test(after)) {
            syls++;
            pos += 1;
            continue;
          }
          syls++;
          pos += m[0].length;
          continue;
        }
        syls++;
        pos += 1;
      }
      total += Math.max(1, syls);
    }
    return Math.max(1, total);
  }

  function countWordSyllables(item, readingLookup) {
    if (item && typeof item.syllableCount === 'number' && item.syllableCount > 0) {
      return item.syllableCount;
    }
    if (item && typeof item.syllables === 'number' && item.syllables > 0) {
      return item.syllables;
    }
    const resolved = resolveWordReading(item, readingLookup);
    const cleaned = resolved.replace(/[\[\]]/g, '').trim();
    if (!cleaned) return 1;
    if (/[-\s]/.test(cleaned)) {
      const parts = cleaned.split(/[-\s]+/).filter((p) => /[ก-ฮa-zA-Z0-9]/.test(p));
      if (parts.length > 0) return parts.length;
    }
    return countThaiSyllablesFallback(cleaned);
  }

  function getLastThaiBaseChar(str) {
    const clean = String(str || '').replace(/[\u0E47-\u0E4E]/g, '').trim();
    const grs = segmentThaiGraphemes(clean);
    for (let i = grs.length - 1; i >= 0; i--) {
      if (/[ก-ฮ]/.test(grs[i][0])) return grs[i][0];
    }
    return '';
  }

  function addIrregularRange(spanMap, graphemes, charStart, charEnd, matra) {
    let pos = 0;
    for (let gi = 0; gi < graphemes.length; gi++) {
      const glen = graphemes[gi].length;
      if (pos >= charStart && pos < charEnd) {
        const base = graphemes[gi][0];
        const expectedMatra = IRREGULAR_CONSONANT_MAP[base];
        if (expectedMatra && (!matra || expectedMatra === matra)) {
          spanMap.set(gi, expectedMatra);
        }
      }
      pos += glen;
    }
  }

  function findIrregularConsonantSpans(item, readingLookup) {
    const word = String(item && item.word != null ? item.word : item || '').trim();
    const graphemes = segmentThaiGraphemes(word);
    const spanMap = new Map();
    if (!word || !graphemes.length) return spanMap;

    // 1. Curated lookup from ThaiSpellingDecoder or getWordIrregularSpelling
    let decData = null;
    if (typeof window !== 'undefined') {
      if (window.ThaiSpellingDecoder && typeof window.ThaiSpellingDecoder.getWordData === 'function') {
        decData = window.ThaiSpellingDecoder.getWordData(word);
      }
      if (!decData && typeof window.getWordIrregularSpelling === 'function' && typeof item === 'object') {
        decData = window.getWordIrregularSpelling(item);
      }
    }
    if (decData && decData.surfaceConsonant) {
      const target = String(decData.surfaceConsonant);
      let idx = word.indexOf(target);
      if (idx === 0 && word.length > target.length) {
        const laterIdx = word.indexOf(target, 1);
        if (laterIdx !== -1) idx = laterIdx;
      }
      if (idx !== -1) {
        addIrregularRange(spanMap, graphemes, idx, idx + target.length, decData.targetSection);
      }
    }

    // 2. Phonetic coda inspection across word segments and reading syllables
    const reading = resolveWordReading(item, readingLookup);
    const rClean = reading.replace(/[\[\]]/g, '').trim();
    const rParts = rClean.split(/[-\s]+/).filter(Boolean);
    const readingSounds = new Set();
    for (let i = 0; i < rParts.length; i++) {
      const tail = getLastThaiBaseChar(rParts[i]);
      if (tail === 'ก' || tail === 'ด' || tail === 'น' || tail === 'บ') {
        readingSounds.add(tail);
      } else if (IRREGULAR_CONSONANT_MAP[tail]) {
        const mapped = IRREGULAR_MATRA_INFO[IRREGULAR_CONSONANT_MAP[tail]];
        if (mapped) readingSounds.add(mapped.sound);
      }
    }

    const lastReadingRaw = rParts.length ? rParts[rParts.length - 1] : '';
    const rawLastRBase = lastReadingRaw ? getLastThaiBaseChar(lastReadingRaw) : '';
    const lastRBase = (IRREGULAR_CONSONANT_MAP[rawLastRBase] && IRREGULAR_MATRA_INFO[IRREGULAR_CONSONANT_MAP[rawLastRBase]])
      ? IRREGULAR_MATRA_INFO[IRREGULAR_CONSONANT_MAP[rawLastRBase]].sound
      : rawLastRBase;
    const lastReadingHasShortVowel = /[\u0E34\u0E38]/.test(lastReadingRaw);
    const wordSegments = segmentThaiWords(word);
    let segCharOffset = 0;

    for (let s = 0; s < wordSegments.length; s++) {
      const seg = wordSegments[s];
      const segStart = word.indexOf(seg, segCharOffset);
      if (segStart === -1) continue;
      segCharOffset = segStart + seg.length;

      const sg = segmentThaiGraphemes(seg);
      let effEnd = sg.length - 1;
      // Only skip trailing thanthakhat (์) or non-Thai punctuation/whitespace — NEVER skip Thai vowels like ะ/า/ำ!
      while (effEnd >= 0 && (sg[effEnd].indexOf('\u0E4C') !== -1 || (!/[ก-ฮ]/.test(sg[effEnd][0]) && !/[\u0E30-\u0E39\u0E45]/.test(sg[effEnd][0])))) {
        effEnd--;
      }
      // Handle silent trailing ร after consonant cluster (e.g. บัตร, มิตร, จักร, เกษตร)
      const expectedSound = s === wordSegments.length - 1 ? lastRBase : '';
      if (effEnd >= 1 && sg[effEnd] === 'ร' && /[ก-ฮ]/.test(sg[effEnd - 1][0])) {
        if ((expectedSound && expectedSound !== 'น') || (!expectedSound && /[กตจ]/.test(sg[effEnd - 1][0]))) {
          if (sg[effEnd - 1][0] !== 'ค' && sg[effEnd - 1][0] !== 'พ' && sg[effEnd - 1][0] !== 'ว') {
            effEnd--;
          }
        }
      }

      if (effEnd >= 1) {
        const endGr = sg[effEnd];
        const endBase = endGr[0];
        // A consonant immediately following a leading vowel (เ แ โ ใ ไ) or forming its cluster/ห-นำ onset (ไพร, ใหล) is an ONSET, not a coda
        const isLeadingVowelOnset = /^[เแโใไ]$/.test(sg[effEnd - 1]) ||
          (effEnd >= 2 && /^[เแโใไ]$/.test(sg[effEnd - 2]) && (/[รลว]/.test(endBase) || sg[effEnd - 1][0] === 'ห'));
        if (isLeadingVowelOnset) continue;

        const matra = IRREGULAR_CONSONANT_MAP[endBase];
        const info = matra ? IRREGULAR_MATRA_INFO[matra] : null;
        // Skip open-syllable long/explicit vowels (ะ า ำ ี ึ ื ู ๅ, even with tone marks); allow silent ิ/ุ when reading drops the vowel
        const hasOpenVowel = /[\u0E30\u0E32\u0E33\u0E35\u0E36\u0E37\u0E39\u0E45]/.test(endGr);
        const hasSilentShortVowel = /[\u0E34\u0E38]/.test(endGr);
        if (info && !hasOpenVowel) {
          const matchesLastReading = s === wordSegments.length - 1 && lastRBase === info.sound &&
            !(hasSilentShortVowel && lastReadingHasShortVowel);
          if (hasSilentShortVowel && !matchesLastReading) {
            continue;
          }
          const matchesSameAsWord = (rClean === word || rClean.indexOf('-') === -1) &&
            ((info.sound === 'น' && (endBase === 'ร' || endBase === 'ล')) &&
              !/[กขคตปผพ]$/.test(sg[effEnd - 1][0]));
          const matchesSegmentTail = wordSegments.length > 1 && readingSounds.has(info.sound);
          const matchesMidSegment = wordSegments.length > 1 && s < wordSegments.length - 1 &&
            (info.sound === 'น' && (endBase === 'ร' || endBase === 'ล') || readingSounds.has(info.sound));

          if (matchesLastReading || matchesSameAsWord || matchesSegmentTail || matchesMidSegment) {
            let localCharPos = 0;
            for (let k = 0; k < effEnd; k++) localCharPos += sg[k].length;
            addIrregularRange(spanMap, graphemes, segStart + localCharPos, segStart + localCharPos + endGr.length, matra);
          }
        }
      }
    }

    // 3. Internal multi-syllable irregular coda when word was not split by segmenter (e.g. รสชาติ, ปรารถนา, สัปดาห์)
    if (rParts.length > 1 && readingSounds.size > 0) {
      for (let gi = 1; gi < graphemes.length - 1; gi++) {
        if (spanMap.has(gi)) continue;
        const gr = graphemes[gi];
        if (gr.length !== 1) continue; // Internal codas do not carry vowels or tone marks
        const matra = IRREGULAR_CONSONANT_MAP[gr];
        if (!matra) continue;
        const info = IRREGULAR_MATRA_INFO[matra];
        if (!readingSounds.has(info.sound)) continue;

        const prev = graphemes[gi - 1];
        const next = graphemes[gi + 1];
        // ร หัน (รร) acts as vowel -ัน, not an irregular final ร
        if (gr === 'ร' && (next === 'ร' || prev[0] === 'ร')) continue;
        // Previous grapheme should belong to the preceding syllable (vowel or consonant, not a leading vowel เ แ โ ใ ไ)
        if (/^[เแโใไ]/.test(prev)) continue;
        // Next grapheme starts the following syllable (another consonant or leading vowel, not an attached vowel or ์)
        if (!/^[ก-ฮเแโใไ]/.test(next)) continue;
        // Avoid flagging consonant clusters like ป-ร, ก-ร, ต-ร, ส-ร, ศ-ร, ค-ร, ข-ล, ผ-ล, พ-ล when followed by a vowel
        if (/[รลว]/.test(gr) && /[กขคตปผพสศ]/.test(prev[0]) && /^[\u0E30-\u0E39\u0E45]/.test(next)) continue;
        // Check that at least one earlier reading syllable (before the last) ends with info.sound
        let hasMatchingPrefixSyllable = false;
        for (let rp = 0; rp < rParts.length - 1; rp++) {
          if (getLastThaiBaseChar(rParts[rp]) === info.sound) {
            hasMatchingPrefixSyllable = true;
            break;
          }
        }
        if (hasMatchingPrefixSyllable) {
          // Verify preceding grapheme isn't an unclosed bare consonant without vowel unless CVC (e.g. ร+ส, บ+ุ+พ, ส+ั+ป)
          if (/[\u0E30-\u0E39\u0E40-\u0E44\u0E47]/.test(prev) || (gi >= 2 && /^[เแโใไ]/.test(graphemes[gi - 2])) || /[ร]/.test(prev[0]) || prev[0] === 'ร') {
            spanMap.set(gi, matra);
          }
        }
      }
    }

    return spanMap;
  }

  function formatWordHtml(item, options) {
    const opts = options || {};
    const word = String(item && item.word != null ? item.word : item || '').trim();
    if (!opts.highlightIrregular) {
      return sanitize(word);
    }
    const graphemes = segmentThaiGraphemes(word);
    const spans = findIrregularConsonantSpans(item, opts.readingLookup);
    if (!spans.size) return sanitize(word);

    let out = '';
    for (let i = 0; i < graphemes.length; i++) {
      const chunk = sanitize(graphemes[i]);
      const matra = spans.get(i);
      if (matra) {
        const info = IRREGULAR_MATRA_INFO[matra] || { sectionName: '', sound: '' };
        out += `<span class="irreg-char irreg-${matra}" data-matra="${matra}" title="ไม่ตรงมาตรา ${sanitize(info.sectionName)} (เสียง ${sanitize(info.sound)})">${chunk}</span>`;
      } else {
        out += chunk;
      }
    }
    return out;
  }

  function computeCellTypography(word, options) {
    const opts = options || {};
    const len = countThaiGraphemes(word);
    const penalty = opts.showReading ? 2 : 0;
    const effective = len + penalty;
    let fontClass = 'fs-xl';
    if (effective >= 23) fontClass = 'fs-xs';
    else if (effective >= 15) fontClass = 'fs-sm';
    else if (effective >= 10) fontClass = 'fs-md';
    else if (effective >= 6) fontClass = 'fs-lg';
    return { fontClass, graphemeCount: len };
  }

  function collectPoolWords(allWords, categories, selectedSlugs, grade) {
    const wordsMap = allWords || {};
    const catList = Array.isArray(categories) ? categories : [];
    const catTitleBySlug = {};
    catList.forEach((c) => {
      if (c && c.slug) catTitleBySlug[c.slug] = c.title || c.slug;
    });

    const slugs = Array.isArray(selectedSlugs) && selectedSlugs.length
      ? selectedSlugs
      : Object.keys(wordsMap);

    const targetGrade = grade && grade !== 'all' ? grade : null;
    const seen = new Set();
    const pool = [];

    for (let s = 0; s < slugs.length; s++) {
      const slug = slugs[s];
      const list = Array.isArray(wordsMap[slug]) ? wordsMap[slug] : [];
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!item || item.content_status === 'quarantined') continue;
        if (targetGrade && item.grade !== targetGrade) continue;
        const cleanWord = String(item.word || '').trim();
        if (!cleanWord || seen.has(cleanWord)) continue;
        seen.add(cleanWord);
        pool.push({
          word: cleanWord,
          reading: item.reading || '',
          meaning: item.meaning || '',
          grade: item.grade || '',
          pos: item.pos || '',
          example: item.example || '',
          _categorySlug: slug,
          _categoryTitle: catTitleBySlug[slug] || slug,
        });
      }
    }
    return pool;
  }

  function buildBalancedSetFromBuckets(buckets, bucketKeys, setSize, rng) {
    const picked = [];
    const pickedWords = new Set();
    if (!bucketKeys.length) return picked;

    const perBucket = Math.max(1, Math.floor(setSize / bucketKeys.length));
    for (let k = 0; k < bucketKeys.length && picked.length < setSize; k++) {
      const list = buckets[bucketKeys[k]];
      let taken = 0;
      while (list.length > 0 && taken < perBucket && picked.length < setSize) {
        const item = list.shift();
        if (!pickedWords.has(item.word)) {
          picked.push(item);
          pickedWords.add(item.word);
          taken++;
        }
      }
    }

    if (picked.length < setSize) {
      let leftovers = [];
      for (let k = 0; k < bucketKeys.length; k++) {
        leftovers = leftovers.concat(buckets[bucketKeys[k]]);
      }
      leftovers = shuffleWithRng(leftovers, rng);
      for (let i = 0; i < leftovers.length && picked.length < setSize; i++) {
        const item = leftovers[i];
        if (!pickedWords.has(item.word)) {
          picked.push(item);
          pickedWords.add(item.word);
        }
      }
      // Remove consumed leftovers from buckets so subsequent sets don't repeat them
      const consumed = new Set(picked.map((x) => x.word));
      for (let k = 0; k < bucketKeys.length; k++) {
        buckets[bucketKeys[k]] = buckets[bucketKeys[k]].filter((x) => !consumed.has(x.word));
      }
    }

    return shuffleWithRng(picked, rng);
  }

  function build100WordSets(options) {
    const opts = options || {};
    const pool = Array.isArray(opts.pool) ? opts.pool : [];
    const setSize = Math.max(1, Number(opts.setSize) || 100);
    const setCount = Math.max(1, Number(opts.setCount) || 1);
    const mixMode = opts.mixMode || 'balanced';
    const sortThai = opts.sortThai !== false;
    const seed = opts.seed != null ? Number(opts.seed) : (Date.now() & 0x7fffffff);
    const rng = mulberry32(seed);

    if (!pool.length) {
      return { sets: [], totalAvailable: 0, seed };
    }

    const finalizeSet = (items) => (sortThai ? sortWordsThai(items) : items);
    const sets = [];
    if (mixMode === 'sequential') {
      for (let s = 0; s < setCount; s++) {
        const start = (s * setSize) % pool.length;
        const slice = pool.slice(start, start + setSize);
        if (slice.length) sets.push(finalizeSet(slice));
      }
      return { sets, totalAvailable: pool.length, seed };
    }

    if (mixMode === 'random') {
      let remaining = shuffleWithRng(pool, rng);
      for (let s = 0; s < setCount; s++) {
        if (!remaining.length) remaining = shuffleWithRng(pool, rng);
        const chunk = remaining.slice(0, Math.min(setSize, remaining.length));
        remaining = remaining.slice(chunk.length);
        sets.push(finalizeSet(chunk));
      }
      return { sets, totalAvailable: pool.length, seed };
    }

    // Default: 'balanced' — fair round-robin per selected category without repeats across sets while pool lasts
    const makeBuckets = () => {
      const buckets = {};
      const keys = [];
      for (let i = 0; i < pool.length; i++) {
        const item = pool[i];
        const key = item._categorySlug || 'default';
        if (!buckets[key]) {
          buckets[key] = [];
          keys.push(key);
        }
        buckets[key].push(item);
      }
      keys.forEach((k) => {
        buckets[k] = shuffleWithRng(buckets[k], rng);
      });
      return { buckets, keys };
    };

    let state = makeBuckets();
    for (let s = 0; s < setCount; s++) {
      let totalLeft = 0;
      state.keys.forEach((k) => { totalLeft += state.buckets[k].length; });
      if (totalLeft === 0) state = makeBuckets();
      const setItems = buildBalancedSetFromBuckets(state.buckets, state.keys, setSize, rng);
      if (setItems.length) sets.push(finalizeSet(setItems));
    }

    return { sets, totalAvailable: pool.length, seed };
  }

  function renderStudentSetSheet(words, setIndex, totalSets, preset, opts) {
    const cols = preset.cols;
    const rows = preset.rows;
    const gradeLabel = opts.grade === 'all' || !opts.grade
      ? 'ป.4–ป.6'
      : opts.grade;
    const showSyllables = opts.showSyllables !== false;
    const highlightIrregular = opts.highlightIrregular !== false;
    const overrides = opts.syllableOverrides && typeof opts.syllableOverrides === 'object'
      ? opts.syllableOverrides
      : {};
    const readingLookup = opts.readingLookup || buildReadingLookup();

    let tbodyHtml = '';
    for (let r = 0; r < rows; r++) {
      tbodyHtml += '<tr>';
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const item = words[idx];
        if (!item) {
          tbodyHtml += `<td class="vocab-cell vocab-cell-empty"><span class="cell-num">${opts.showNumbers ? idx + 1 : ''}</span></td>`;
          continue;
        }
        const typo = computeCellTypography(item.word, { showReading: opts.showReading });
        const sylCount = countWordSyllables(item, readingLookup);
        const cellKey = `${setIndex}:${idx}`;
        const isSylVisible = Object.prototype.hasOwnProperty.call(overrides, cellKey)
          ? Boolean(overrides[cellKey])
          : showSyllables;
        const wordHtml = formatWordHtml(item, {
          highlightIrregular: true,
          readingLookup,
        });
        const hiddenCls = isSylVisible ? '' : ' cell-syllable-hidden';

        tbodyHtml += `<td class="vocab-cell ${typo.fontClass}${hiddenCls}" data-cell-key="${cellKey}" data-syllables="${sylCount}" title="คลิกเพื่อปิด/เปิดเลขพยางค์ (${sylCount} พยางค์)">`;
        if (opts.showNumbers) {
          tbodyHtml += `<span class="cell-num">${idx + 1}</span>`;
        }
        if (opts.showCheckbox) {
          tbodyHtml += '<span class="cell-check" aria-hidden="true">☐</span>';
        }
        tbodyHtml += `<div class="cell-inner">`;
        tbodyHtml += `<div class="cell-word">${wordHtml}</div>`;
        if (opts.showReading && item.reading) {
          tbodyHtml += `<div class="cell-reading">[${sanitize(item.reading)}]</div>`;
        }
        tbodyHtml += `</div>`;
        tbodyHtml += `<span class="cell-syllable" aria-label="${sylCount} พยางค์">${sylCount}</span>`;
        tbodyHtml += '</td>';
      }
      tbodyHtml += '</tr>';
    }

    const setBadge = totalSets > 1 ? ` · ชุดที่ ${setIndex + 1}/${totalSets}` : '';
    const countLabel = `${words.length} คำ`;
    const sortHint = opts.sortThai !== false ? ' · เรียง ก–ฮ' : '';
    return `
  <section class="sheet student-sheet">
    <header class="sheet-head">
      <div class="head-top">
        <div class="head-title">${sanitize(opts.title || 'ชุดคำศัพท์ภาษาไทย 100 คำ')}${sanitize(setBadge)}</div>
        <div class="head-meta">${sanitize(gradeLabel)} · ${sanitize(opts.categoriesSummary || 'คลังคำศัพท์')} · ${sanitize(countLabel)}${sanitize(sortHint)}</div>
      </div>
      <div class="student-bar">
        <span>ชื่อ–นามสกุล .................................................................</span>
        <span>ชั้น ...............</span>
        <span>เลขที่ .........</span>
        <span class="score-pill">อ่านได้ ........ / ${words.length}</span>
      </div>
    </header>
    <table class="vocab-100-table" style="height:${preset.tableHeightMm}mm">
      <tbody>${tbodyHtml}</tbody>
    </table>
    <footer class="sheet-foot">
      <span class="foot-left">
        <span class="foot-brand">โรงเรียนบ้านคำไผ่ · ชุด 100 คำ</span>
        <span class="foot-legend-irreg" aria-label="คำอธิบายสีตัวสะกดไม่ตรงมาตรา">· สีไม่ตรงมาตรา: <b class="irreg-kok">กก</b> <b class="irreg-kod">กด</b> <b class="irreg-kon">กน</b> <b class="irreg-kob">กบ</b></span>
        <span class="foot-legend-syl">· มุมล่างขวา = พยางค์</span>
      </span>
      <span>วันที่ ....... / .............. / 25..... · ลงชื่อผู้ตรวจ ........................................</span>
    </footer>
  </section>`;
  }

  function renderTeacherKeySheet(words, setIndex, totalSets, opts, isLandscape) {
    const setBadge = totalSets > 1 ? ` (ชุดที่ ${setIndex + 1}/${totalSets})` : '';
    const colCount = isLandscape ? 3 : 2;
    const perCol = Math.ceil(words.length / colCount);
    const colsHtml = [];
    const readingLookup = opts.readingLookup || buildReadingLookup();

    const renderList = (list, offset) => list.map((item, i) => {
      const sylCount = countWordSyllables(item, readingLookup);
      const wordHtml = formatWordHtml(item, { highlightIrregular: true, readingLookup });
      return `
      <div class="key-row">
        <span class="key-num">${offset + i + 1}.</span>
        <span class="key-word">${wordHtml}</span>
        ${item.reading ? `<span class="key-reading">[${sanitize(item.reading)} · ${sylCount} พยางค์]</span>` : `<span class="key-reading">[${sylCount} พยางค์]</span>`}
        ${item.meaning ? `<span class="key-meaning">— ${sanitize(item.meaning)}</span>` : ''}
      </div>`;
    }).join('');

    for (let c = 0; c < colCount; c++) {
      const start = c * perCol;
      const slice = words.slice(start, start + perCol);
      colsHtml.push(`<div class="key-col">${renderList(slice, start)}</div>`);
    }

    return `
  <section class="sheet teacher-key-sheet">
    <header class="sheet-head">
      <div class="head-top">
        <div class="head-title">เฉลยและคำอ่านสำหรับครู${sanitize(setBadge)} — ${sanitize(opts.title || 'ชุดคำศัพท์ 100 คำ')}</div>
        <div class="head-meta">${sanitize(opts.categoriesSummary || '')}</div>
      </div>
    </header>
    <div class="key-columns ${isLandscape ? 'cols-3' : 'cols-2'}">
      ${colsHtml.join('')}
    </div>
    <footer class="sheet-foot">
      <span>เอกสารสำหรับครูผู้สอน · คลังคำศัพท์ภาษาไทย ป.4–ป.6</span>
      <span>ทั้งหมด ${words.length} คำ</span>
    </footer>
  </section>`;
  }

  function render100SheetDocument(config) {
    const opts = Object.assign({
      sortThai: true,
      showSyllables: true,
      highlightIrregular: true,
    }, config || {});
    const preset = GRID_PRESETS[opts.preset] || GRID_PRESETS['5x20-portrait'];
    const sets = Array.isArray(opts.sets) ? opts.sets : [];
    const docTitle = sanitize(opts.title || 'ชุดคำศัพท์ภาษาไทย-100-คำ');
    const fs = preset.fontSizes;
    const isLandscape = preset.orientation === 'landscape';
    const readingLookup = opts.readingLookup || buildReadingLookup();
    const renderOpts = Object.assign({}, opts, { readingLookup });

    let pagesHtml = '';
    for (let i = 0; i < sets.length; i++) {
      pagesHtml += renderStudentSetSheet(sets[i], i, sets.length, preset, renderOpts);
      if (opts.includeTeacherKey) {
        pagesHtml += renderTeacherKeySheet(sets[i], i, sets.length, renderOpts, isLandscape);
      }
    }

    const wrapClasses = [
      'pages-wrap',
      opts.highlightIrregular === false ? 'is-irregular-off' : '',
      opts.showSyllables === false ? 'is-syllables-all-off' : '',
    ].filter(Boolean).join(' ');

    return `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
<title>${docTitle}</title>
<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  @page {
    size: A4 ${preset.orientation};
    margin: 7mm 8mm;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    font-family: 'Sarabun', sans-serif;
    color: #0f172a;
    background: #e2e8f0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .preview-toolbar {
    position: sticky;
    top: 0;
    z-index: 50;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 18px;
    background: #0f172a;
    color: #f8fafc;
    box-shadow: 0 4px 12px rgba(0,0,0,0.25);
  }
  .preview-toolbar-left {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .preview-toolbar-title {
    font-size: 14px;
    font-weight: 700;
    color: #fbbf24;
  }
  .preview-toolbar-hint {
    font-size: 12px;
    color: #cbd5e1;
  }
  .preview-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .pbtn {
    border: 1px solid rgba(255,255,255,0.2);
    background: #1e293b;
    color: #f8fafc;
    padding: 7px 12px;
    border-radius: 8px;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .pbtn:hover { background: #334155; }
  .pbtn.is-active { background: #0369a1; border-color: #38bdf8; color: #ffffff; }
  .pbtn-primary { background: #0284c7; border-color: #0284c7; }
  .pbtn-primary:hover { background: #0369a1; }
  .pbtn-pdf { background: #059669; border-color: #059669; }
  .pbtn-pdf:hover { background: #047857; }
  .pages-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 16px 8px 32px;
  }
  .sheet {
    width: ${isLandscape ? '281mm' : '194mm'};
    height: ${isLandscape ? '194mm' : '281mm'};
    background: #ffffff;
    padding: 3mm 4mm;
    box-shadow: 0 6px 20px rgba(15, 23, 42, 0.18);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
  }
  .sheet:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .sheet-head {
    border-bottom: 1.5px solid #1e293b;
    padding-bottom: 1.5mm;
    margin-bottom: 1.5mm;
    flex-shrink: 0;
  }
  .head-top {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  .head-title {
    font-size: 13pt;
    font-weight: 800;
    color: #0f172a;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .head-meta {
    font-size: 9.5pt;
    font-weight: 600;
    color: #475569;
    white-space: nowrap;
  }
  .student-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    margin-top: 1mm;
    font-size: 10pt;
    font-weight: 500;
  }
  .score-pill {
    border: 1px solid #334155;
    border-radius: 4px;
    padding: 0.4mm 2mm;
    font-weight: 700;
    font-size: 9.5pt;
  }
  .vocab-100-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    flex: 1 1 auto;
  }
  .vocab-cell {
    position: relative;
    border: 1px solid #475569;
    padding: 0.8mm 1.5mm;
    text-align: center;
    vertical-align: middle;
    overflow: hidden;
    background: #ffffff;
    cursor: pointer;
    transition: background-color 0.12s ease;
  }
  .vocab-cell:hover {
    background: #f8fafc;
  }
  .vocab-cell-empty {
    background: #f8fafc;
    border-style: dashed;
    cursor: default;
  }
  .cell-num {
    position: absolute;
    top: 0.4mm;
    left: 1mm;
    font-size: 7pt;
    font-weight: 600;
    color: #64748b;
    line-height: 1;
  }
  .cell-check {
    position: absolute;
    top: 0.3mm;
    right: 1mm;
    font-size: 8.5pt;
    color: #475569;
    line-height: 1;
  }
  .cell-syllable {
    position: absolute;
    bottom: 0.45mm;
    right: 0.8mm;
    font-size: 6.8pt;
    font-weight: 700;
    line-height: 1;
    padding: 0.25mm 1.1mm;
    border-radius: 2.5px;
    background: #e0f2fe;
    color: #0369a1;
    border: 0.5px solid #bae6fd;
    user-select: none;
  }
  .vocab-cell.cell-syllable-hidden .cell-syllable {
    display: none;
  }
  .cell-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    padding-top: 0.6mm;
  }
  .cell-word {
    font-weight: 700;
    line-height: 1.12;
    color: #0f172a;
    word-break: keep-all;
    overflow-wrap: anywhere;
  }
  .irreg-char { font-weight: 800; }
  .irreg-kok { color: #6d28d9; }
  .irreg-kod { color: #dc2626; }
  .irreg-kon { color: #2563eb; }
  .irreg-kob { color: #059669; }
  .pages-wrap.is-irregular-off .irreg-char {
    color: inherit;
    font-weight: inherit;
  }
  .pages-wrap.is-irregular-off .foot-legend-irreg {
    display: none;
  }
  .pages-wrap.is-syllables-all-off .foot-legend-syl {
    display: none;
  }
  .cell-reading {
    font-size: 7.5pt;
    font-weight: 500;
    color: #475569;
    line-height: 1.05;
    margin-top: 0.3mm;
  }
  .vocab-cell.fs-xl .cell-word { font-size: ${fs.xl}; }
  .vocab-cell.fs-lg .cell-word { font-size: ${fs.lg}; }
  .vocab-cell.fs-md .cell-word { font-size: ${fs.md}; }
  .vocab-cell.fs-sm .cell-word { font-size: ${fs.sm}; }
  .vocab-cell.fs-xs .cell-word { font-size: ${fs.xs}; }
  .sheet-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    border-top: 1px solid #cbd5e1;
    padding-top: 1mm;
    margin-top: 1.2mm;
    font-size: 8pt;
    color: #475569;
    flex-shrink: 0;
  }
  .foot-left {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: nowrap;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .teacher-key-sheet {
    height: auto;
    min-height: ${isLandscape ? '194mm' : '281mm'};
    overflow: visible;
  }
  .teacher-key-sheet .key-columns {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 3mm;
    flex: 1 1 auto;
    align-content: start;
  }
  .teacher-key-sheet .key-columns.cols-3 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 2.5mm;
  }
  .key-col {
    min-width: 0;
  }
  .key-row {
    font-size: ${isLandscape ? '6.7pt' : '7.5pt'};
    line-height: ${isLandscape ? '1.14' : '1.18'};
    border-bottom: 0.5px dotted #cbd5e1;
    padding: ${isLandscape ? '0.18mm 0' : '0.28mm 0'};
    white-space: normal;
    word-break: break-word;
    overflow-wrap: anywhere;
  }
  .key-num { font-weight: 700; color: #0369a1; margin-right: 2px; }
  .key-word { font-weight: 700; color: #0f172a; }
  .key-reading { color: #475569; margin-left: 3px; font-size: ${isLandscape ? '6.3pt' : '7pt'}; }
  .key-meaning { color: #334155; margin-left: 3px; }
  @media print {
    html, body { background: #ffffff !important; }
    .no-print { display: none !important; }
    .pages-wrap { padding: 0; gap: 0; display: block; }
    .vocab-cell { cursor: default !important; background: #ffffff !important; }
    .vocab-cell.cell-syllable-hidden .cell-syllable { display: none !important; }
    .sheet {
      width: 100% !important;
      height: ${isLandscape ? '194mm' : '281mm'} !important;
      padding: 0 !important;
      box-shadow: none !important;
      margin: 0 !important;
    }
    .teacher-key-sheet {
      height: auto !important;
      min-height: ${isLandscape ? '194mm' : '281mm'} !important;
    }
  }
</style>
</head>
<body>
  <div class="preview-toolbar no-print">
    <div class="preview-toolbar-left">
      <div class="preview-toolbar-title">📄 พรีวิวใบงานคำศัพท์ 100 คำ (${sanitize(preset.label)})</div>
      <div class="preview-toolbar-hint">💡 คลิกที่ช่องคำศัพท์เพื่อปิด/เปิดเลขพยางค์รายคำ · กด "บันทึกเป็น PDF" แล้วเลือกปลายทาง <strong>Save as PDF</strong></div>
    </div>
    <div class="preview-actions">
      <button type="button" class="pbtn ${opts.sortThai !== false ? 'is-active' : ''}" id="btn-toggle-sort-100">${opts.sortThai !== false ? '🔤 เรียง ก–ฮ: เปิด' : '🔤 เรียง ก–ฮ: ปิด'}</button>
      <button type="button" class="pbtn ${opts.showSyllables !== false ? 'is-active' : ''}" id="btn-toggle-syllables-100">${opts.showSyllables !== false ? '🔢 พยางค์: เปิดทั้งหมด' : '🔢 พยางค์: ปิดทั้งหมด'}</button>
      <button type="button" class="pbtn" id="btn-partial-syllables-100">🎯 ซ่อนพยางค์บางคำ</button>
      <button type="button" class="pbtn ${opts.highlightIrregular !== false ? 'is-active' : ''}" id="btn-toggle-irregular-100">${opts.highlightIrregular !== false ? '🎨 สีตัวสะกด: เปิด' : '🎨 สีตัวสะกด: ปิด'}</button>
      <button type="button" class="pbtn" id="btn-reroll-100" onclick="window.__reroll100 && window.__reroll100()">🎲 สุ่มชุดใหม่</button>
      <button type="button" class="pbtn pbtn-pdf" onclick="window.print()">📄 บันทึกเป็น PDF</button>
      <button type="button" class="pbtn pbtn-primary" onclick="window.print()">🖨️ สั่งพิมพ์</button>
      <button type="button" class="pbtn" onclick="window.close()">✖️ ปิด</button>
    </div>
  </div>
  <main class="${wrapClasses}" id="sheet-pages-wrap">
    ${pagesHtml}
  </main>
  <script>
  (function () {
    var wrap = document.getElementById('sheet-pages-wrap');
    var btnSylAll = document.getElementById('btn-toggle-syllables-100');
    var btnSylPart = document.getElementById('btn-partial-syllables-100');
    var btnIrreg = document.getElementById('btn-toggle-irregular-100');
    var btnSort = document.getElementById('btn-toggle-sort-100');
    var sylAllOn = ${opts.showSyllables !== false ? 'true' : 'false'};
    var irregOn = ${opts.highlightIrregular !== false ? 'true' : 'false'};

    function syncSylLegend() {
      if (!wrap) return;
      var anyVisible = !!wrap.querySelector('.vocab-cell[data-cell-key]:not(.cell-syllable-hidden)');
      wrap.classList.toggle('is-syllables-all-off', !anyVisible);
      if (btnSylAll) {
        btnSylAll.classList.toggle('is-active', sylAllOn);
        btnSylAll.textContent = sylAllOn ? '🔢 พยางค์: เปิดทั้งหมด' : '🔢 พยางค์: ปิดทั้งหมด';
      }
      if (window.__onStateChange100) {
        window.__onStateChange100({ showSyllables: sylAllOn, highlightIrregular: irregOn });
      }
    }

    if (wrap) {
      wrap.addEventListener('click', function (e) {
        var cell = e.target && e.target.closest ? e.target.closest('.vocab-cell[data-cell-key]') : null;
        if (!cell) return;
        cell.classList.toggle('cell-syllable-hidden');
        var visibleCount = wrap.querySelectorAll('.vocab-cell[data-cell-key]:not(.cell-syllable-hidden)').length;
        var totalCount = wrap.querySelectorAll('.vocab-cell[data-cell-key]').length;
        if (visibleCount === totalCount) sylAllOn = true;
        else if (visibleCount === 0) sylAllOn = false;
        syncSylLegend();
      });
    }

    if (btnSylAll) {
      btnSylAll.addEventListener('click', function () {
        sylAllOn = !sylAllOn;
        var cells = wrap ? wrap.querySelectorAll('.vocab-cell[data-cell-key]') : [];
        for (var i = 0; i < cells.length; i++) {
          cells[i].classList.toggle('cell-syllable-hidden', !sylAllOn);
        }
        syncSylLegend();
      });
    }

    if (btnSylPart) {
      btnSylPart.addEventListener('click', function () {
        var cells = wrap ? wrap.querySelectorAll('.vocab-cell[data-cell-key]') : [];
        for (var i = 0; i < cells.length; i++) {
          var hide = (i % 2 === 1);
          cells[i].classList.toggle('cell-syllable-hidden', hide);
        }
        sylAllOn = false;
        syncSylLegend();
      });
    }

    if (btnIrreg) {
      btnIrreg.addEventListener('click', function () {
        irregOn = !irregOn;
        if (wrap) wrap.classList.toggle('is-irregular-off', !irregOn);
        btnIrreg.classList.toggle('is-active', irregOn);
        btnIrreg.textContent = irregOn ? '🎨 สีตัวสะกด: เปิด' : '🎨 สีตัวสะกด: ปิด';
        syncSylLegend();
      });
    }

    if (btnSort) {
      btnSort.addEventListener('click', function () {
        if (window.__toggleSort100) window.__toggleSort100();
      });
    }
  })();
  </script>
</body>
</html>`;
  }

  function openPreviewWindow(config) {
    const win = window.open('', '_blank');
    if (!win) return null;

    let currentCfg = Object.assign({
      sortThai: true,
      showSyllables: true,
      highlightIrregular: true,
      seed: (Date.now() ^ Math.floor(Math.random() * 1e6)) & 0x7fffffff,
    }, config || {});

    const writeDoc = (cfg) => {
      currentCfg = cfg;
      const built = build100WordSets(cfg);
      const html = render100SheetDocument(Object.assign({}, cfg, { sets: built.sets }));
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.__onStateChange100 = function (patch) {
        currentCfg = Object.assign({}, currentCfg, patch || {});
      };
      win.__toggleSort100 = function () {
        writeDoc(Object.assign({}, currentCfg, { sortThai: currentCfg.sortThai === false }));
      };
      win.__reroll100 = function () {
        writeDoc(Object.assign({}, currentCfg, { seed: (Date.now() ^ Math.floor(Math.random() * 1e6)) & 0x7fffffff }));
      };
    };

    writeDoc(currentCfg);
    return win;
  }

  window.ThaiVocabSheet100 = {
    GRID_PRESETS,
    IRREGULAR_MATRA_INFO,
    IRREGULAR_CONSONANT_MAP,
    sanitize,
    sortWordsThai,
    countWordSyllables,
    findIrregularConsonantSpans,
    formatWordHtml,
    collectPoolWords,
    build100WordSets,
    computeCellTypography,
    render100SheetDocument,
    openPreviewWindow,
  };
})();
