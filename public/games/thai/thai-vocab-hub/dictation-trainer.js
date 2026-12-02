/* dictation-trainer.js — สตูดิโอเขียนตามคำบอกและฝึกอ่านออกเสียงอัจฉริยะ (Smart Dictation & Reading-Aloud Studio)
   รองรับโหมดพิมพ์ตอบบนจอ (นักเรียนฝึกเอง) และโหมดเขียนลงสมุด-ฉายจอ (ครูใช้ในห้องเรียน)
   ปฏิบัติตามกฎ MEDIA.md: เสียงเริ่มจากการกดปุ่มเท่านั้น (ไม่ autoplay), ยกเลิกเสียงทันทีเมื่อเปลี่ยนข้อ/โหมด/ปิด/ซ่อนหน้า */

(function () {
  'use strict';

  const MISSED_STORAGE_KEY = 'tvh_dictation_missed';
  const LEITNER_PREFIX = 'tvh_leitner_';
  const VALID_RATES = [0.75, 0.9, 1.0];

  const GRAPHEME_SEG = (typeof Intl !== 'undefined' && Intl.Segmenter)
    ? new Intl.Segmenter('th', { granularity: 'grapheme' })
    : null;

  let speechGen = 0;
  let lifecycleBound = false;
  let eventsBound = false;

  const state = {
    open: false,
    started: false,
    completed: false,
    mode: 'typed', // 'typed' | 'board'
    rate: 0.9,
    speaking: false,
    categorySlug: 'misspelled',
    count: 10,
    customWords: null,
    playlist: [],
    currentIndex: 0,
    revealed: false,
    answered: false,
    lastCheck: null,
    correctCount: 0,
    wrongCount: 0,
    missedWords: [],
    showSyllableHint: true,
    showMeaningClue: true,
    speechStatus: 'กดปุ่ม "🔊 ฟังเสียงคำศัพท์" เพื่อเริ่มฟัง (ไม่เล่นอัตโนมัติ)',
    validationMsg: '',
  };

  function sanitize(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function segmentGraphemes(str) {
    const text = String(str || '').trim();
    if (!text) return [];
    if (GRAPHEME_SEG) {
      const out = [];
      for (const s of GRAPHEME_SEG.segment(text)) out.push(s.segment);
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

  function shuffleArray(items) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function loadStoredMissed() {
    const list = [];
    const seen = new Set();
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(MISSED_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            parsed.forEach((item) => {
              if (item && item.word && !seen.has(item.word)) {
                seen.add(item.word);
                list.push(item);
              }
            });
          }
        }
      }
    } catch (_) {}

    try {
      const sdkMissed = window.KAMPAI && window.KAMPAI.gameData && window.KAMPAI.gameData.missed;
      if (Array.isArray(sdkMissed)) {
        sdkMissed.forEach((item) => {
          if (item && item.word && !seen.has(item.word)) {
            seen.add(item.word);
            list.push(item);
          }
        });
      }
    } catch (_) {}

    return list;
  }

  function persistMissedWord(wordItem) {
    if (!wordItem || !wordItem.word) return;
    try {
      const existing = loadStoredMissed();
      const filtered = existing.filter((w) => w.word !== wordItem.word);
      const entry = {
        word: wordItem.word,
        reading: wordItem.reading || '',
        meaning: wordItem.meaning || '',
        grade: wordItem.grade || '',
        pos: wordItem.pos || '',
        example: wordItem.example || '',
        indicator_code: wordItem.indicator_code || null,
        _categorySlug: wordItem._categorySlug || '',
      };
      const updated = [entry].concat(filtered).slice(0, 100);
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(MISSED_STORAGE_KEY, JSON.stringify(updated));
      }
    } catch (_) {}

    try {
      if (typeof window !== 'undefined' && typeof window.renderMissedBanner === 'function') {
        window.renderMissedBanner();
      }
    } catch (_) {}
  }

  function updateLeitnerProgress(slug, word, isCorrect) {
    if (!slug || slug === 'all' || slug === 'missed' || !word) return;
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const key = LEITNER_PREFIX + slug;
      let map = {};
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') map = parsed;
      }
      const cur = Number(map[word]) || 1;
      map[word] = isCorrect ? Math.min(3, cur + 1) : Math.max(1, cur - 1);
      window.localStorage.setItem(key, JSON.stringify(map));
    } catch (_) {}
  }

  function getCategories() {
    if (typeof window === 'undefined' || !window.GAME_DATA) return [];
    const cats = Array.isArray(window.GAME_DATA.categories) ? window.GAME_DATA.categories : [];
    const wordsMap = window.GAME_DATA.words || {};
    return cats.filter((c) => c && c.slug && Array.isArray(wordsMap[c.slug]) && wordsMap[c.slug].some((w) => w && w.content_status !== 'quarantined'));
  }

  function collectCategoryWords(slug) {
    if (slug === 'missed') {
      return loadStoredMissed().filter((w) => w && w.word && w.content_status !== 'quarantined');
    }
    const wordsMap = (typeof window !== 'undefined' && window.GAME_DATA && window.GAME_DATA.words) || {};
    const seen = new Set();
    const out = [];

    const pushFrom = (catSlug) => {
      const list = Array.isArray(wordsMap[catSlug]) ? wordsMap[catSlug] : [];
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        if (!it || it.content_status === 'quarantined') continue;
        const w = String(it.word || '').trim();
        if (!w || seen.has(w)) continue;
        seen.add(w);
        out.push(Object.assign({}, it, { word: w, _categorySlug: it._categorySlug || catSlug }));
      }
    };

    if (slug === 'all') {
      const cats = getCategories();
      if (cats.length) {
        cats.forEach((c) => pushFrom(c.slug));
      } else {
        Object.keys(wordsMap).forEach((k) => pushFrom(k));
      }
    } else {
      pushFrom(slug);
    }

    return out;
  }

  function getCurrentWord() {
    if (!state.started || !state.playlist.length) return null;
    if (state.currentIndex < 0 || state.currentIndex >= state.playlist.length) return null;
    return state.playlist[state.currentIndex];
  }

  function getSyllableCount(item) {
    if (!item) return 1;
    if (typeof window !== 'undefined' && window.ThaiVocabSheet100 && typeof window.ThaiVocabSheet100.countWordSyllables === 'function') {
      try {
        return window.ThaiVocabSheet100.countWordSyllables(item);
      } catch (_) {}
    }
    const r = String(item.reading || '').replace(/[\[\]]/g, '').trim();
    if (r && r.indexOf('-') !== -1) {
      return r.split('-').filter(Boolean).length || 1;
    }
    return 1;
  }

  function formatRevealedWordHtml(item) {
    if (!item || !item.word) return '';
    if (typeof window !== 'undefined' && window.ThaiVocabSheet100 && typeof window.ThaiVocabSheet100.formatWordHtml === 'function') {
      try {
        return window.ThaiVocabSheet100.formatWordHtml(item, { highlightIrregular: true });
      } catch (_) {}
    }
    return sanitize(item.word);
  }

  function buildCharDiffHtml(attempt, target) {
    const tG = segmentGraphemes(target);
    const aG = segmentGraphemes(attempt);
    const parts = tG.map((ch, idx) => {
      if (idx >= aG.length) {
        return `<span class="diff-char missing" title="ขาดตัวอักษร">${sanitize(ch)}</span>`;
      }
      if (aG[idx] === ch) {
        return `<span class="diff-char ok">${sanitize(ch)}</span>`;
      }
      return `<span class="diff-char wrong" title="พิมพ์เป็น ${sanitize(aG[idx])}">${sanitize(ch)}</span>`;
    });
    for (let i = tG.length; i < aG.length; i++) {
      parts.push(`<span class="diff-char wrong diff-char-extra" title="เกินมา">${sanitize(aG[i])}</span>`);
    }
    return parts.join('');
  }

  function cancelSpeechEngines() {
    try {
      if (typeof window !== 'undefined' && window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.stopSpeak === 'function') {
        window.KAMPAI.sound.stopSpeak();
      }
    } catch (_) {}
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
  }

  function stopSpeak() {
    speechGen += 1;
    state.speaking = false;
    cancelSpeechEngines();
    if (!state.completed && state.started) {
      state.speechStatus = 'กดปุ่ม "🔊 ฟังเสียงคำศัพท์" เพื่อฟังอีกครั้ง';
    }
    renderSpeechControls();
  }

  function speakText(text) {
    const cleanText = String(text || '').trim();
    if (!cleanText) return;

    speechGen += 1;
    const gen = speechGen;
    cancelSpeechEngines();

    if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') {
      try {
        const utterance = new window.SpeechSynthesisUtterance(cleanText);
        utterance.lang = 'th-TH';
        utterance.rate = state.rate;
        utterance.pitch = 1.0;
        state.speaking = true;
        state.speechStatus = `กำลังอ่านออกเสียง (${state.rate}x)...`;
        renderSpeechControls();

        const finish = (msg) => {
          if (gen !== speechGen) return;
          state.speaking = false;
          state.speechStatus = msg;
          renderSpeechControls();
        };
        utterance.onend = () => finish('ฟังจบแล้ว — กดฟังซ้ำได้ตามต้องการ');
        utterance.onerror = () => finish('ไม่สามารถเล่นเสียงได้ในอุปกรณ์นี้ — ใช้คำใบ้พยางค์และความหมายด้านล่างได้');

        window.speechSynthesis.speak(utterance);
        return;
      } catch (_) {}
    }

    if (typeof window !== 'undefined' && window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.speak === 'function') {
      try {
        state.speaking = true;
        state.speechStatus = `กำลังอ่านออกเสียง (${state.rate}x)...`;
        renderSpeechControls();
        window.KAMPAI.sound.speak(cleanText, 'th-TH', true);
        setTimeout(() => {
          if (gen !== speechGen) return;
          state.speaking = false;
          state.speechStatus = 'ฟังจบแล้ว — กดฟังซ้ำได้ตามต้องการ';
          renderSpeechControls();
        }, 1200);
        return;
      } catch (_) {}
    }

    state.speaking = false;
    state.speechStatus = 'เบราว์เซอร์นี้ไม่รองรับเสียงอ่านอัตโนมัติ — ฝึกจากคำใบ้พยางค์และความหมายได้';
    renderSpeechControls();
  }

  function speakCurrent() {
    const item = getCurrentWord();
    if (!item) return;
    const spoken = (item.tts_reading && String(item.tts_reading).trim()) || item.word;
    speakText(spoken);
  }

  function bindLifecycle() {
    if (lifecycleBound || typeof window === 'undefined') return;
    lifecycleBound = true;
    const onHide = () => stopSpeak();
    window.addEventListener('pagehide', onHide);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') onHide();
      });
    }
  }

  function renderSpeechControls() {
    if (typeof document === 'undefined') return;
    const speakBtn = document.getElementById('dt-btn-speak');
    const stopBtn = document.getElementById('dt-btn-stop');
    const statusEl = document.getElementById('dt-speech-status');
    if (speakBtn) {
      speakBtn.classList.toggle('is-speaking', state.speaking);
      speakBtn.textContent = state.speaking ? '🔊 ฟังซ้ำอีกครั้ง' : '🔊 ฟังเสียงคำศัพท์';
    }
    if (stopBtn) {
      stopBtn.disabled = !state.speaking;
    }
    if (statusEl) {
      statusEl.textContent = state.speechStatus;
    }
    document.querySelectorAll('#modal-dictation-trainer .dt-rate-btn, #modal-dictation-trainer .dt-setup-rate-btn').forEach((btn) => {
      const r = parseFloat(btn.getAttribute('data-rate'));
      const active = Math.abs(r - state.rate) < 0.01;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function populateCategorySelect() {
    const select = document.getElementById('dt-category');
    if (!select) return;
    const cats = getCategories();
    const missedCount = loadStoredMissed().length;
    const options = [];
    cats.forEach((c) => {
      const cnt = collectCategoryWords(c.slug).length;
      options.push(`<option value="${sanitize(c.slug)}">${sanitize(c.icon || '📚')} ${sanitize(c.title || c.slug)} (${cnt} คำ)</option>`);
    });
    const totalAll = collectCategoryWords('all').length;
    options.push(`<option value="all">🌟 ทุกหมวดหมู่รวมกัน (${totalAll} คำ)</option>`);
    if (missedCount > 0) {
      options.push(`<option value="missed">📝 คำที่เคยพลาด (${missedCount} คำ)</option>`);
    }
    select.innerHTML = options.join('');
    const hasSelected = Array.from(select.options).some((o) => o.value === state.categorySlug);
    if (hasSelected) {
      select.value = state.categorySlug;
    } else if (select.options.length > 0) {
      state.categorySlug = select.options[0].value;
      select.value = state.categorySlug;
    }
  }

  function ensureModal() {
    if (typeof document === 'undefined') return null;
    let modal = document.getElementById('modal-dictation-trainer');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modal-dictation-trainer';
      modal.className = 'tvh-modal-backdrop dictation-studio-backdrop';
      modal.style.display = 'none';
      modal.innerHTML = `
        <div class="tvh-modal-card dictation-studio-card" role="dialog" aria-modal="true" aria-labelledby="dt-studio-title">
          <div class="dt-header">
            <div class="dt-header-left">
              <span class="dt-pill-badge">สื่อการสอนห้องเรียน</span>
              <h2 id="dt-studio-title" class="dt-title">🎙️ เขียนตามคำบอกอัจฉริยะ</h2>
            </div>
            <button type="button" class="tvh-modal-close dt-close-btn" id="dt-close-btn" aria-label="ปิดหน้าต่างเขียนตามคำบอก">×</button>
          </div>

          <div class="studio-mode-tabs dt-mode-tabs" role="tablist" aria-label="รูปแบบการเขียนตามคำบอก">
            <button type="button" class="studio-mode-tab dt-mode-tab active" id="dt-tab-typed" data-mode="typed" role="tab" aria-selected="true">⌨️ พิมพ์ตอบบนจอ</button>
            <button type="button" class="studio-mode-tab dt-mode-tab" id="dt-tab-board" data-mode="board" role="tab" aria-selected="false">📝 เขียนลงสมุด-ฉายจอ</button>
          </div>

          <div class="dt-body">
            <!-- SETUP VIEW -->
            <div id="dt-setup-view" class="dt-setup-view">
              <div class="dt-setup-banner" id="dt-mode-summary-banner">
                โหมดพิมพ์ตอบบนจอ: ฟังเสียงคำศัพท์จากคำใบ้พยางค์และความหมาย แล้วพิมพ์สะกดคำให้ถูกต้อง
              </div>

              <div class="tvh-form-group">
                <label for="dt-category">เลือกหมวดหมู่คำศัพท์</label>
                <select id="dt-category" class="tvh-select dt-select"></select>
              </div>

              <div class="tvh-form-group">
                <label>จำนวนคำต่อชุด</label>
                <div class="dt-segmented-row" role="group" aria-label="จำนวนคำต่อชุด">
                  <button type="button" class="dt-seg-btn dt-count-btn active" data-count="10" aria-pressed="true">10 คำ</button>
                  <button type="button" class="dt-seg-btn dt-count-btn" data-count="15" aria-pressed="false">15 คำ</button>
                  <button type="button" class="dt-seg-btn dt-count-btn" data-count="20" aria-pressed="false">20 คำ</button>
                </div>
              </div>

              <div class="tvh-form-group">
                <label>ความเร็วเสียงอ่านเริ่มต้น</label>
                <div class="dt-segmented-row" role="group" aria-label="ความเร็วเสียงอ่าน">
                  <button type="button" class="dt-seg-btn dt-setup-rate-btn" data-rate="0.75" aria-pressed="false">🐢 0.75x ช้าชัด</button>
                  <button type="button" class="dt-seg-btn dt-setup-rate-btn active" data-rate="0.9" aria-pressed="true">🗣️ 0.9x พอดี</button>
                  <button type="button" class="dt-seg-btn dt-setup-rate-btn" data-rate="1.0" aria-pressed="false">⚡ 1.0x ปกติ</button>
                </div>
              </div>

              <div class="dt-setup-actions">
                <button type="button" class="btn btn-primary dt-start-btn" id="btn-dictation-start">🚀 เริ่มเขียนตามคำบอก</button>
              </div>
            </div>

            <!-- ACTIVE SESSION VIEW -->
            <div id="dt-session-view" class="dt-session-view" style="display:none">
              <div class="dt-hud-row">
                <div class="dt-hud-pills">
                  <span class="dt-hud-pill dt-progress-pill" id="dt-progress-pill">1/10</span>
                  <span class="dt-hud-pill dt-score-pill" id="dt-score-pill">✓ 0 · ✕ 0</span>
                  <span class="dt-hud-pill dt-custom-pill" id="dt-custom-pill" style="display:none">📌 ชุดคำที่เลือก</span>
                </div>
                <button type="button" class="cbtn dt-btn-setup" id="dt-btn-setup">⚙️ ตั้งค่าใหม่</button>
              </div>

              <div class="dt-audio-card">
                <div class="dt-audio-primary-row">
                  <button type="button" class="btn btn-primary dt-btn-speak" id="dt-btn-speak">🔊 ฟังเสียงคำศัพท์</button>
                  <button type="button" class="cbtn dt-btn-stop" id="dt-btn-stop" disabled>⏹️ หยุดเสียง</button>
                </div>
                <div class="dt-rate-row" role="group" aria-label="ปรับความเร็วเสียง">
                  <span class="dt-rate-label">ความเร็ว:</span>
                  <button type="button" class="dt-seg-btn dt-rate-btn" data-rate="0.75" aria-pressed="false">0.75x</button>
                  <button type="button" class="dt-seg-btn dt-rate-btn active" data-rate="0.9" aria-pressed="true">0.9x</button>
                  <button type="button" class="dt-seg-btn dt-rate-btn" data-rate="1.0" aria-pressed="false">1.0x</button>
                </div>
                <div class="dt-speech-status" id="dt-speech-status" aria-live="polite"></div>
              </div>

              <div class="dt-clues-card">
                <div class="dt-clue-toggles">
                  <button type="button" class="dt-toggle-chip active" id="dt-toggle-syllables" aria-pressed="true">🧩 พยางค์: แสดง</button>
                  <button type="button" class="dt-toggle-chip active" id="dt-toggle-meaning" aria-pressed="true">💡 ความหมาย: แสดง</button>
                </div>
                <div class="dt-clue-pills">
                  <span class="dt-syllable-pill" id="dt-syllable-pill">🧩 จำนวนพยางค์: 2 พยางค์</span>
                  <span class="dt-pos-pill" id="dt-pos-pill" style="display:none"></span>
                </div>
                <div class="dt-meaning-clue" id="dt-meaning-clue"></div>
              </div>

              <!-- Typed Mode Stage -->
              <div id="dt-typed-stage" class="dt-typed-stage">
                <div class="dt-input-row">
                  <input type="text" id="dt-input" class="dt-input" placeholder="พิมพ์สะกดคำที่ได้ยินที่นี่..." autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="พิมพ์คำศัพท์ที่ได้ยิน">
                  <button type="button" class="btn btn-primary dt-submit-btn" id="dt-btn-submit">✅ ตรวจคำตอบ</button>
                  <button type="button" class="cbtn dt-reveal-btn" id="dt-btn-reveal">👁️ เฉลย</button>
                </div>
                <div class="dt-validation-msg" id="dt-validation-msg" aria-live="polite" style="display:none"></div>
              </div>

              <!-- Board / Notebook Mode Stage -->
              <div id="dt-board-stage" class="dt-board-stage" style="display:none">
                <p class="dt-board-prompt">ให้นักเรียนเขียนคำที่ได้ยินลงในสมุด แล้วกดปุ่มเฉลยเมื่อพร้อมตรวจบนกระดาน</p>
                <button type="button" class="btn btn-primary dt-board-reveal-btn" id="dt-btn-board-reveal">👁️ เฉลยคำศัพท์บนจอ</button>
              </div>

              <!-- Answer / Feedback Box -->
              <div id="dt-answer-box" class="dt-answer-box" style="display:none" aria-live="polite">
                <div class="dt-feedback-badge" id="dt-feedback-badge" style="display:none"></div>
                <div class="dt-diff-row" id="dt-diff-row" style="display:none"></div>
                <div class="dt-answer-word" id="dt-answer-word"></div>
                <div class="dt-answer-reading" id="dt-answer-reading"></div>
                <div class="dt-answer-meaning" id="dt-answer-meaning"></div>
                <div class="dt-answer-example" id="dt-answer-example" style="display:none"></div>
                <div class="dt-irreg-legend" id="dt-irreg-legend" style="display:none">
                  สีเน้นตัวสะกดไม่ตรงมาตรา: <span class="irreg-char irreg-kok">กก (ก)</span> · <span class="irreg-char irreg-kod">กด (ด)</span> · <span class="irreg-char irreg-kon">กน (น)</span> · <span class="irreg-char irreg-kob">กบ (บ)</span>
                </div>
              </div>

              <div class="dt-nav-footer">
                <button type="button" class="cbtn dt-nav-btn" id="dt-btn-prev">◀ คำก่อนหน้า</button>
                <button type="button" class="btn btn-primary dt-nav-btn" id="dt-btn-next">คำถัดไป ▶</button>
              </div>
            </div>

            <!-- SUMMARY VIEW -->
            <div id="dt-summary-view" class="dt-summary-view" style="display:none"></div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    if (!eventsBound) {
      eventsBound = true;
      modal.addEventListener('click', (e) => {
        if (e.target === modal) window.ThaiDictationTrainer.close();
      });

      document.getElementById('dt-close-btn').addEventListener('click', () => window.ThaiDictationTrainer.close());
      document.getElementById('dt-tab-typed').addEventListener('click', () => window.ThaiDictationTrainer.setMode('typed'));
      document.getElementById('dt-tab-board').addEventListener('click', () => window.ThaiDictationTrainer.setMode('board'));

      document.getElementById('dt-category').addEventListener('change', (e) => {
        state.categorySlug = e.target.value;
        state.customWords = null;
      });

      modal.querySelectorAll('.dt-count-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cnt = parseInt(btn.getAttribute('data-count'), 10) || 10;
          state.count = cnt;
          renderSetupView();
        });
      });

      modal.querySelectorAll('.dt-rate-btn, .dt-setup-rate-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = parseFloat(btn.getAttribute('data-rate'));
          window.ThaiDictationTrainer.setRate(r);
        });
      });

      document.getElementById('btn-dictation-start').addEventListener('click', () => window.ThaiDictationTrainer.start());
      document.getElementById('dt-btn-setup').addEventListener('click', () => {
        stopSpeak();
        state.started = false;
        state.completed = false;
        state.customWords = null;
        render();
      });

      document.getElementById('dt-btn-speak').addEventListener('click', () => window.ThaiDictationTrainer.speakCurrent());
      document.getElementById('dt-btn-stop').addEventListener('click', () => window.ThaiDictationTrainer.stopSpeak());

      document.getElementById('dt-toggle-syllables').addEventListener('click', () => {
        state.showSyllableHint = !state.showSyllableHint;
        renderSessionView();
      });
      document.getElementById('dt-toggle-meaning').addEventListener('click', () => {
        state.showMeaningClue = !state.showMeaningClue;
        renderSessionView();
      });

      document.getElementById('dt-btn-submit').addEventListener('click', () => window.ThaiDictationTrainer.submitTyped());
      document.getElementById('dt-btn-reveal').addEventListener('click', () => window.ThaiDictationTrainer.revealAnswer());
      document.getElementById('dt-btn-board-reveal').addEventListener('click', () => window.ThaiDictationTrainer.revealAnswer());

      document.getElementById('dt-btn-prev').addEventListener('click', () => window.ThaiDictationTrainer.prev());
      document.getElementById('dt-btn-next').addEventListener('click', () => window.ThaiDictationTrainer.next());

      const inputEl = document.getElementById('dt-input');
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (state.answered || state.revealed) {
            window.ThaiDictationTrainer.next();
          } else {
            window.ThaiDictationTrainer.submitTyped();
          }
        }
      });

      window.addEventListener('keydown', (e) => {
        if (!state.open) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          window.ThaiDictationTrainer.close();
        }
      });
    }

    return modal;
  }

  function renderModeTabs() {
    const tabTyped = document.getElementById('dt-tab-typed');
    const tabBoard = document.getElementById('dt-tab-board');
    const isBoard = state.mode === 'board';
    if (tabTyped) {
      tabTyped.classList.toggle('active', !isBoard);
      tabTyped.setAttribute('aria-selected', !isBoard ? 'true' : 'false');
    }
    if (tabBoard) {
      tabBoard.classList.toggle('active', isBoard);
      tabBoard.setAttribute('aria-selected', isBoard ? 'true' : 'false');
    }
  }

  function renderSetupView() {
    const setupBanner = document.getElementById('dt-mode-summary-banner');
    if (setupBanner) {
      setupBanner.textContent = state.mode === 'board'
        ? 'โหมดเขียนลงสมุด-ฉายจอ: ครูเปิดเสียงให้เด็กเขียนลงสมุด แล้วกดเฉลยตัวโตบนจอ'
        : 'โหมดพิมพ์ตอบบนจอ: ฟังเสียงคำศัพท์จากคำใบ้พยางค์และความหมาย แล้วพิมพ์สะกดคำให้ถูกต้อง';
    }
    document.querySelectorAll('#modal-dictation-trainer .dt-count-btn').forEach((btn) => {
      const cnt = parseInt(btn.getAttribute('data-count'), 10);
      const active = cnt === state.count;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    renderSpeechControls();
  }

  function renderSessionView() {
    const item = getCurrentWord();
    const progressPill = document.getElementById('dt-progress-pill');
    const scorePill = document.getElementById('dt-score-pill');
    const customPill = document.getElementById('dt-custom-pill');
    const sylBtn = document.getElementById('dt-toggle-syllables');
    const meanBtn = document.getElementById('dt-toggle-meaning');
    const sylPill = document.getElementById('dt-syllable-pill');
    const posPill = document.getElementById('dt-pos-pill');
    const meanBox = document.getElementById('dt-meaning-clue');
    const typedStage = document.getElementById('dt-typed-stage');
    const boardStage = document.getElementById('dt-board-stage');
    const answerBox = document.getElementById('dt-answer-box');
    const feedbackBadge = document.getElementById('dt-feedback-badge');
    const diffRow = document.getElementById('dt-diff-row');
    const answerWord = document.getElementById('dt-answer-word');
    const answerReading = document.getElementById('dt-answer-reading');
    const answerMeaning = document.getElementById('dt-answer-meaning');
    const answerExample = document.getElementById('dt-answer-example');
    const irregLegend = document.getElementById('dt-irreg-legend');
    const inputEl = document.getElementById('dt-input');
    const submitBtn = document.getElementById('dt-btn-submit');
    const revealBtn = document.getElementById('dt-btn-reveal');
    const boardRevealBtn = document.getElementById('dt-btn-board-reveal');
    const valMsg = document.getElementById('dt-validation-msg');
    const prevBtn = document.getElementById('dt-btn-prev');
    const nextBtn = document.getElementById('dt-btn-next');

    if (progressPill) {
      progressPill.textContent = `${state.currentIndex + 1}/${state.playlist.length}`;
    }
    if (scorePill) {
      scorePill.textContent = state.mode === 'board'
        ? '📝 โหมดฉายจอสมุด'
        : `✓ ${state.correctCount} · ✕ ${state.wrongCount}`;
    }
    if (customPill) {
      customPill.style.display = Array.isArray(state.customWords) && state.customWords.length ? '' : 'none';
    }

    if (sylBtn) {
      sylBtn.classList.toggle('active', state.showSyllableHint);
      sylBtn.setAttribute('aria-pressed', state.showSyllableHint ? 'true' : 'false');
      sylBtn.textContent = state.showSyllableHint ? '🧩 พยางค์: แสดง' : '🧩 พยางค์: ซ่อน';
    }
    if (meanBtn) {
      meanBtn.classList.toggle('active', state.showMeaningClue);
      meanBtn.setAttribute('aria-pressed', state.showMeaningClue ? 'true' : 'false');
      meanBtn.textContent = state.showMeaningClue ? '💡 ความหมาย: แสดง' : '💡 ความหมาย: ซ่อน';
    }

    if (item) {
      const sylCount = getSyllableCount(item);
      if (sylPill) {
        sylPill.style.display = state.showSyllableHint ? '' : 'none';
        sylPill.textContent = `🧩 จำนวนพยางค์: ${sylCount} พยางค์`;
      }
      if (posPill) {
        if (item.pos) {
          posPill.style.display = '';
          posPill.textContent = item.pos;
        } else {
          posPill.style.display = 'none';
        }
      }
      if (meanBox) {
        meanBox.style.display = state.showMeaningClue && item.meaning ? '' : 'none';
        meanBox.textContent = item.meaning ? `ความหมาย: ${item.meaning}` : '';
      }
    }

    const isBoard = state.mode === 'board';
    if (typedStage) typedStage.style.display = isBoard ? 'none' : 'flex';
    if (boardStage) boardStage.style.display = isBoard ? 'flex' : 'none';

    if (inputEl) {
      inputEl.disabled = state.answered || state.revealed;
    }
    if (submitBtn) {
      submitBtn.disabled = state.answered || state.revealed;
    }
    if (revealBtn) {
      revealBtn.disabled = state.revealed;
    }
    if (boardRevealBtn) {
      boardRevealBtn.disabled = state.revealed;
      boardRevealBtn.textContent = state.revealed ? '👁️ แสดงเฉลยแล้ว' : '👁️ เฉลยคำศัพท์บนจอ';
    }

    if (valMsg) {
      if (state.validationMsg) {
        valMsg.style.display = 'block';
        valMsg.textContent = state.validationMsg;
      } else {
        valMsg.style.display = 'none';
        valMsg.textContent = '';
      }
    }

    if (answerBox && item) {
      if (state.revealed) {
        answerBox.style.display = 'flex';
        answerBox.classList.toggle('is-board', isBoard);

        if (feedbackBadge) {
          if (!isBoard && state.lastCheck) {
            feedbackBadge.style.display = 'inline-flex';
            feedbackBadge.className = `dt-feedback-badge ${state.lastCheck.correct ? 'is-ok' : 'is-wrong'}`;
            feedbackBadge.textContent = state.lastCheck.correct
              ? '🎉 ถูกต้อง! สะกดแม่นยำ'
              : '✍️ ลองดูจุดต่างและตัวสะกดที่ถูกต้อง';
          } else {
            feedbackBadge.style.display = 'none';
          }
        }

        if (diffRow) {
          if (!isBoard && state.lastCheck && !state.lastCheck.correct) {
            diffRow.style.display = 'flex';
            diffRow.innerHTML = buildCharDiffHtml(state.lastCheck.typed, state.lastCheck.target);
          } else {
            diffRow.style.display = 'none';
            diffRow.innerHTML = '';
          }
        }

        const formattedHtml = formatRevealedWordHtml(item);
        if (answerWord) {
          answerWord.innerHTML = formattedHtml;
        }
        if (answerReading) {
          answerReading.textContent = item.reading ? `อ่านว่า [ ${item.reading} ]` : '';
          answerReading.style.display = item.reading ? '' : 'none';
        }
        if (answerMeaning) {
          answerMeaning.textContent = item.meaning ? `ความหมาย: ${item.meaning}` : '';
          answerMeaning.style.display = item.meaning ? '' : 'none';
        }
        if (answerExample) {
          if (item.example) {
            answerExample.style.display = '';
            answerExample.textContent = `ตัวอย่างประโยค: “${item.example}”`;
          } else {
            answerExample.style.display = 'none';
          }
        }
        if (irregLegend) {
          irregLegend.style.display = formattedHtml.indexOf('irreg-char') !== -1 ? '' : 'none';
        }
      } else {
        answerBox.style.display = 'none';
      }
    }

    if (prevBtn) {
      prevBtn.disabled = state.currentIndex <= 0;
    }
    if (nextBtn) {
      const isLast = state.currentIndex >= state.playlist.length - 1;
      nextBtn.textContent = isLast ? '📊 ดูสรุปผล ▶' : 'คำถัดไป ▶';
    }

    renderSpeechControls();
  }

  function renderSummaryView() {
    const sumEl = document.getElementById('dt-summary-view');
    if (!sumEl) return;
    const total = state.playlist.length;
    const answeredTotal = state.correctCount + state.wrongCount;
    const pct = answeredTotal > 0 ? Math.round((state.correctCount / answeredTotal) * 100) : 0;

    const missedListHtml = state.missedWords.length
      ? `
        <div class="dt-summary-missed-box">
          <div class="dt-summary-missed-title">📝 คำที่ควรทบทวน (${state.missedWords.length} คำ)</div>
          <ul class="dt-summary-missed-list">
            ${state.missedWords.map((w, idx) => `
              <li class="dt-summary-missed-item">
                <div class="dt-missed-word-info">
                  <span class="dt-missed-word">${formatRevealedWordHtml(w)}</span>
                  ${w.reading ? `<span class="dt-missed-reading">[${sanitize(w.reading)}]</span>` : ''}
                  ${w.meaning ? `<span class="dt-missed-meaning">${sanitize(w.meaning)}</span>` : ''}
                </div>
                <button type="button" class="cbtn dt-missed-speak-btn" data-missed-idx="${idx}" aria-label="ฟังเสียงคำว่า ${sanitize(w.word)}">🔊 ฟัง</button>
              </li>
            `).join('')}
          </ul>
        </div>
      `
      : '<div class="dt-summary-perfect">🌟 ยอดเยี่ยมมาก! ไม่มีคำที่สะกดผิดในชุดนี้</div>';

    sumEl.innerHTML = `
      <div class="dt-summary-card">
        <div class="dt-summary-icon" aria-hidden="true">${state.mode === 'board' ? '📝' : (pct >= 80 ? '🏆' : '🎯')}</div>
        <h3 class="dt-summary-heading">${state.mode === 'board' ? 'จบรอบฉายจอเขียนตามคำบอกแล้ว' : 'สรุปผลการเขียนตามคำบอก'}</h3>
        <div class="dt-summary-stats">
          ${state.mode === 'board'
            ? `ฝึกครบทั้ง ${total} คำเรียบร้อย`
            : `ทำครบ ${total} คำ · ถูก ${state.correctCount} คำ · ผิด ${state.wrongCount} คำ (${pct}%)`}
        </div>
        ${missedListHtml}
        <div class="dt-summary-actions">
          ${state.missedWords.length ? '<button type="button" class="btn btn-primary dt-summary-btn" id="dt-btn-retry-missed">🔁 ฝึกคำที่พลาดซ้ำ</button>' : ''}
          <button type="button" class="btn btn-primary dt-summary-btn" id="dt-btn-restart">🔄 ฝึกชุดใหม่</button>
          <button type="button" class="cbtn dt-summary-btn" id="dt-btn-back-setup">⚙️ กลับไปตั้งค่า</button>
        </div>
      </div>
    `;

    sumEl.querySelectorAll('.dt-missed-speak-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-missed-idx'), 10);
        const item = state.missedWords[idx];
        if (item) speakText((item.tts_reading && String(item.tts_reading).trim()) || item.word);
      });
    });

    const retryBtn = document.getElementById('dt-btn-retry-missed');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        const words = state.missedWords.slice();
        window.ThaiDictationTrainer.open({ customWords: words, mode: state.mode });
      });
    }
    const restartBtn = document.getElementById('dt-btn-restart');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => window.ThaiDictationTrainer.start());
    }
    const backBtn = document.getElementById('dt-btn-back-setup');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        stopSpeak();
        state.started = false;
        state.completed = false;
        state.customWords = null;
        render();
      });
    }
  }

  function render() {
    const setupView = document.getElementById('dt-setup-view');
    const sessionView = document.getElementById('dt-session-view');
    const summaryView = document.getElementById('dt-summary-view');
    renderModeTabs();

    if (!state.started) {
      if (setupView) setupView.style.display = 'flex';
      if (sessionView) sessionView.style.display = 'none';
      if (summaryView) summaryView.style.display = 'none';
      renderSetupView();
      return;
    }

    if (state.completed) {
      if (setupView) setupView.style.display = 'none';
      if (sessionView) sessionView.style.display = 'none';
      if (summaryView) summaryView.style.display = 'flex';
      renderSummaryView();
      return;
    }

    if (setupView) setupView.style.display = 'none';
    if (sessionView) sessionView.style.display = 'flex';
    if (summaryView) summaryView.style.display = 'none';
    renderSessionView();
  }

  function resetRoundCounters() {
    state.currentIndex = 0;
    state.revealed = false;
    state.answered = false;
    state.lastCheck = null;
    state.correctCount = 0;
    state.wrongCount = 0;
    state.missedWords = [];
    state.completed = false;
    state.validationMsg = '';
    state.speechStatus = 'กดปุ่ม "🔊 ฟังเสียงคำศัพท์" เพื่อเริ่มฟัง (ไม่เล่นอัตโนมัติ)';
    const inputEl = document.getElementById('dt-input');
    if (inputEl) inputEl.value = '';
  }

  window.ThaiDictationTrainer = {
    open(options) {
      bindLifecycle();
      stopSpeak();
      const opts = options || {};
      const modal = ensureModal();
      populateCategorySelect();

      if (opts.mode === 'typed' || opts.mode === 'board') {
        state.mode = opts.mode;
      }
      if (typeof opts.count === 'number' && opts.count > 0) {
        state.count = opts.count;
      }
      if (typeof opts.categorySlug === 'string' && opts.categorySlug.trim()) {
        state.categorySlug = opts.categorySlug.trim();
        const select = document.getElementById('dt-category');
        if (select && Array.from(select.options).some((o) => o.value === state.categorySlug)) {
          select.value = state.categorySlug;
        }
      }

      state.open = true;
      if (modal) modal.style.display = 'flex';

      if (Array.isArray(opts.customWords) && opts.customWords.length > 0) {
        state.customWords = opts.customWords
          .filter((w) => w && w.word && w.content_status !== 'quarantined')
          .map((w) => Object.assign({}, w, { word: String(w.word).trim() }));
        if (state.customWords.length > 0) {
          this.start();
          return;
        }
      }

      state.customWords = null;
      state.started = false;
      state.completed = false;
      resetRoundCounters();
      render();
    },

    close() {
      stopSpeak();
      state.open = false;
      const modal = document.getElementById('modal-dictation-trainer');
      if (modal) modal.style.display = 'none';
    },

    start() {
      bindLifecycle();
      stopSpeak();
      ensureModal();

      let list = [];
      if (Array.isArray(state.customWords) && state.customWords.length > 0) {
        list = state.customWords.slice();
      } else {
        const select = document.getElementById('dt-category');
        if (select && select.value) {
          state.categorySlug = select.value;
        }
        const pool = collectCategoryWords(state.categorySlug);
        const limit = Math.max(1, Math.min(state.count || 10, pool.length));
        list = shuffleArray(pool).slice(0, limit);
      }

      if (!list.length) {
        state.validationMsg = 'ไม่พบคำศัพท์ในหมวดหมู่นี้ กรุณาเลือกหมวดอื่น';
        state.started = false;
        render();
        return;
      }

      state.playlist = list;
      state.started = true;
      resetRoundCounters();
      render();
    },

    speakCurrent() {
      speakCurrent();
    },

    stopSpeak() {
      stopSpeak();
    },

    revealAnswer() {
      const item = getCurrentWord();
      if (!item) return;
      state.revealed = true;
      state.validationMsg = '';
      renderSessionView();
    },

    submitTyped(text) {
      const item = getCurrentWord();
      if (!item) return;
      if (state.answered || state.revealed) return;

      const inputEl = document.getElementById('dt-input');
      const raw = text !== undefined ? String(text) : (inputEl ? inputEl.value : '');
      const cleanInput = raw.trim();
      const cleanTarget = String(item.word || '').trim();

      if (!cleanInput) {
        state.validationMsg = 'กรุณาพิมพ์คำศัพท์ก่อนตรวจคำตอบ';
        renderSessionView();
        if (inputEl) inputEl.focus();
        return;
      }

      if (inputEl && inputEl.value !== cleanInput) {
        inputEl.value = cleanInput;
      }

      state.validationMsg = '';
      state.answered = true;
      state.revealed = true;

      const isCorrect = cleanInput === cleanTarget;
      state.lastCheck = {
        correct: isCorrect,
        typed: cleanInput,
        target: cleanTarget,
      };

      const hasCustom = Array.isArray(state.customWords) && state.customWords.length > 0;
      const slug = hasCustom ? (item._categorySlug || '') : (item._categorySlug || state.categorySlug);
      if (slug) {
        updateLeitnerProgress(slug, cleanTarget, isCorrect);
      }

      if (isCorrect) {
        state.correctCount += 1;
        try {
          if (window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.correct === 'function') {
            window.KAMPAI.sound.correct();
          }
        } catch (_) {}
      } else {
        state.wrongCount += 1;
        if (!state.missedWords.some((w) => w.word === cleanTarget)) {
          state.missedWords.push(item);
        }
        persistMissedWord(item);
        try {
          if (window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.wrong === 'function') {
            window.KAMPAI.sound.wrong();
          }
        } catch (_) {}
      }

      renderSessionView();
    },

    next() {
      stopSpeak();
      if (!state.started || !state.playlist.length) return;
      if (state.currentIndex + 1 < state.playlist.length) {
        state.currentIndex += 1;
        state.revealed = false;
        state.answered = false;
        state.lastCheck = null;
        state.validationMsg = '';
        state.speechStatus = 'กดปุ่ม "🔊 ฟังเสียงคำศัพท์" เพื่อเริ่มฟัง (ไม่เล่นอัตโนมัติ)';
        const inputEl = document.getElementById('dt-input');
        if (inputEl) inputEl.value = '';
        render();
      } else {
        state.completed = true;
        render();
      }
    },

    prev() {
      stopSpeak();
      if (!state.started || !state.playlist.length) return;
      if (state.completed) {
        state.completed = false;
        state.currentIndex = Math.max(0, state.playlist.length - 1);
        render();
        return;
      }
      if (state.currentIndex > 0) {
        state.currentIndex -= 1;
        state.revealed = false;
        state.answered = false;
        state.lastCheck = null;
        state.validationMsg = '';
        state.speechStatus = 'กดปุ่ม "🔊 ฟังเสียงคำศัพท์" เพื่อเริ่มฟัง (ไม่เล่นอัตโนมัติ)';
        const inputEl = document.getElementById('dt-input');
        if (inputEl) inputEl.value = '';
        render();
      }
    },

    setRate(rate) {
      const num = Number(rate);
      if (!Number.isFinite(num)) return;
      const clamped = VALID_RATES.includes(num) ? num : Math.max(0.5, Math.min(1.5, num));
      state.rate = clamped;
      renderSpeechControls();
    },

    setMode(mode) {
      if (mode !== 'typed' && mode !== 'board') return;
      if (state.mode !== mode) {
        stopSpeak();
      }
      state.mode = mode;
      render();
    },

    getState() {
      return {
        open: state.open,
        started: state.started,
        completed: state.completed,
        mode: state.mode,
        rate: state.rate,
        speaking: state.speaking,
        categorySlug: state.categorySlug,
        count: state.count,
        currentIndex: state.currentIndex,
        total: state.playlist.length,
        currentWord: getCurrentWord(),
        revealed: state.revealed,
        answered: state.answered,
        correctCount: state.correctCount,
        wrongCount: state.wrongCount,
        missedWords: state.missedWords.slice(),
      };
    },
  };
})();
