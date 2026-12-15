/* story-reader.js — สตูดิโออ่านเรื่องสั้นความรู้ ป.4 (ไม่เกิน 5 บรรทัด) เชื่อมคลังคำศัพท์ภาษาไทย
   ใช้คำศัพท์ ป.4 จาก data/words/*.json ผสมเป็นบทความอ่านสั้นพร้อมความรู้ ป.4 และแบบฝึกทบทวน */

(function () {
  'use strict';

  const AUDIO_PREF_KEY = 'tvh_story_audio';
  let mounted = false;
  let audioEnabled = true;
  let speaking = false;
  let selectedCatFilter = 'all';
  let selectedDomainFilter = 'all';
  let currentIndex = 0;
  let currentTab = 'read';
  let activeWordKey = '';
  let practiceAnswers = {};
  let returnFocusEl = null;

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (window.localStorage.getItem(AUDIO_PREF_KEY) === '0') {
        audioEnabled = false;
      }
    }
  } catch (_) {}

  const EMOJI_SAFE_MAP = {
    '🪸': '🐠',
    '🩻': '🩺',
    '🪨': '🧱',
    '🫶': '🤗',
    '🪶': '🕊️',
  };

  function safeEmoji(raw) {
    const e = raw || '📘';
    return EMOJI_SAFE_MAP[e] || e;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getAllStories() {
    const data = typeof window !== 'undefined' && window.THAI_VOCAB_STORIES;
    return data && Array.isArray(data.stories) ? data.stories : [];
  }

  function getFilteredStories() {
    return getAllStories().filter((story) => {
      if (selectedCatFilter !== 'all') {
        const matchesPrimary = story.vocabCategorySlug === selectedCatFilter;
        const matchesVocab = Array.isArray(story.vocabList) && story.vocabList.some((v) => v.category === selectedCatFilter);
        if (!matchesPrimary && !matchesVocab) return false;
      }
      if (selectedDomainFilter !== 'all' && story.knowledgeDomain !== selectedDomainFilter) {
        return false;
      }
      return true;
    });
  }

  function getCurrentStory() {
    const list = getFilteredStories();
    if (!list.length) return null;
    if (currentIndex >= list.length) currentIndex = 0;
    if (currentIndex < 0) currentIndex = list.length - 1;
    return list[currentIndex];
  }

  function isSpeechSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  }

  function stopSpeech() {
    speaking = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
    if (window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.stopSpeak === 'function') {
      try {
        window.KAMPAI.sound.stopSpeak();
      } catch (_) {}
    }
    syncSpeakButtons();
  }

  function setAudioStatus(msg) {
    const el = document.getElementById('sr-audio-status');
    if (el) el.textContent = msg || '';
  }

  function syncSpeakButtons() {
    const btnMain = document.getElementById('sr-btn-speak');
    const btnSlow = document.getElementById('sr-btn-speak-slow');
    const btnStop = document.getElementById('sr-btn-stop-speak');
    const btnAudioToggle = document.getElementById('btn-story-audio-toggle');
    if (btnMain) btnMain.classList.toggle('is-speaking', speaking);
    if (btnSlow) btnSlow.disabled = !audioEnabled;
    if (btnStop) btnStop.disabled = !speaking;
    if (btnAudioToggle) {
      btnAudioToggle.textContent = audioEnabled ? '🔊 เสียง: เปิด' : '🔇 เสียง: ปิด';
      btnAudioToggle.setAttribute('aria-pressed', audioEnabled ? 'true' : 'false');
    }
  }

  function speakText(text, rate) {
    const clean = String(text || '').trim();
    if (!clean) return;
    if (!audioEnabled) {
      setAudioStatus('ปิดเสียงอยู่ — กดปุ่มเปิดเสียงด้านบนเพื่อฟังเสียงอ่าน');
      return;
    }
    stopSpeech();

    if (!isSpeechSupported()) {
      setAudioStatus('อุปกรณ์นี้ไม่รองรับเสียงสังเคราะห์อัตโนมัติ — สามารถอ่านข้อความและคำอ่านบนหน้าจอได้ครบถ้วน');
      return;
    }

    try {
      const utter = new window.SpeechSynthesisUtterance(clean);
      utter.lang = 'th-TH';
      utter.rate = rate || 0.88;
      speaking = true;
      setAudioStatus(rate && rate < 0.8 ? 'กำลังอ่านช้าๆ ทีละประโยค...' : 'กำลังอ่านออกเสียง...');
      syncSpeakButtons();
      utter.onend = () => {
        speaking = false;
        setAudioStatus('');
        syncSpeakButtons();
      };
      utter.onerror = () => {
        speaking = false;
        setAudioStatus('ไม่สามารถเล่นเสียงสังเคราะห์ได้ในขณะนี้ — อ่านจากข้อความและคำอ่านบนจอแทนได้');
        syncSpeakButtons();
      };
      window.speechSynthesis.speak(utter);
    } catch (_) {
      speaking = false;
      setAudioStatus('ไม่สามารถเริ่มเสียงอ่านได้ในเบราว์เซอร์นี้');
      syncSpeakButtons();
    }
  }

  function buildFilterOptions() {
    const stories = getAllStories();
    const catSelect = document.getElementById('sr-filter-category');
    const domSelect = document.getElementById('sr-filter-domain');
    if (catSelect) {
      const catMap = new Map();
      stories.forEach((s) => {
        if (s.vocabCategorySlug && !catMap.has(s.vocabCategorySlug)) {
          catMap.set(s.vocabCategorySlug, s.vocabCategoryTitle);
        }
        (s.vocabList || []).forEach((v) => {
          if (v.category && !catMap.has(v.category)) {
            catMap.set(v.category, v.categoryTitle);
          }
        });
      });
      const currentVal = selectedCatFilter;
      catSelect.innerHTML = `<option value="all">ทุกหมวดคำศัพท์ (${stories.length} เรื่อง)</option>` +
        Array.from(catMap.entries())
          .map(([slug, title]) => `<option value="${escapeHtml(slug)}">${escapeHtml(title)}</option>`)
          .join('');
      catSelect.value = catMap.has(currentVal) ? currentVal : 'all';
    }
    if (domSelect) {
      const domains = Array.from(new Set(stories.map((s) => s.knowledgeDomain).filter(Boolean)));
      const currentDom = selectedDomainFilter;
      domSelect.innerHTML = '<option value="all">ทุกสาระความรู้ ป.4</option>' +
        domains.map((dom) => `<option value="${escapeHtml(dom)}">${escapeHtml(dom)}</option>`).join('');
      domSelect.value = domains.includes(currentDom) ? currentDom : 'all';
    }
  }

  function vocabKeyOf(v) {
    return `${v.category}::${v.word}::${v.reading}`;
  }

  function renderInspector(story) {
    const box = document.getElementById('sr-vocab-inspector');
    if (!box || !story) return;
    const list = story.vocabList || [];
    const target = list.find((v) => vocabKeyOf(v) === activeWordKey) || list[0];
    if (!target) {
      box.style.display = 'none';
      return;
    }
    activeWordKey = vocabKeyOf(target);
    box.style.display = 'flex';

    const canPin = Boolean(window.ThaiVocabPins && typeof window.ThaiVocabPins.toggle === 'function');
    const isPinned = canPin ? window.ThaiVocabPins.has(target.word) : false;

    box.innerHTML = `
      <div class="sr-vi-top">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">
          <span class="sr-vi-word">${escapeHtml(safeEmoji(target.emoji))} ${escapeHtml(target.word)}</span>
          <span class="sr-vi-reading">คำอ่าน: [ ${escapeHtml(target.reading)} ]</span>
          ${target.pos ? `<span class="sr-badge cat">${escapeHtml(target.pos)}</span>` : ''}
          <span class="sr-badge domain">${escapeHtml(target.categoryTitle)}</span>
        </div>
        <div class="sr-vi-actions">
          <button type="button" class="sr-btn-speak" id="sr-vi-speak">🔊 ฟังคำศัพท์</button>
          ${canPin ? `<button type="button" class="sr-btn-action" id="sr-vi-pin" aria-pressed="${isPinned ? 'true' : 'false'}">${isPinned ? '⭐ ปักหมุดแล้ว (คลิกนำออก)' : '☆ ปักหมุดเข้าตะกร้าคำครู'}</button>` : ''}
        </div>
      </div>
      <p class="sr-vi-meaning"><strong>ความหมาย:</strong> ${escapeHtml(target.meaning)}</p>
    `;

    const speakBtn = document.getElementById('sr-vi-speak');
    if (speakBtn) {
      speakBtn.addEventListener('click', () => speakText(target.word, 0.84));
    }

    const pinBtn = document.getElementById('sr-vi-pin');
    if (pinBtn && canPin) {
      pinBtn.addEventListener('click', () => {
        window.ThaiVocabPins.toggle(Object.assign({}, target, { _categorySlug: target.category }));
        renderInspector(story);
      });
    }
  }

  function renderReadTab(story) {
    const panel = document.getElementById('story-read-panel');
    if (!panel || !story) return;

    const list = story.vocabList || [];
    if (!list.some((v) => vocabKeyOf(v) === activeWordKey)) {
      activeWordKey = list[0] ? vocabKeyOf(list[0]) : '';
    }

    const passageHtml = (story.segments || []).map((seg) => {
      if (!seg.vocab) {
        return escapeHtml(seg.text);
      }
      const key = vocabKeyOf(seg.vocab);
      const isActive = key === activeWordKey;
      return `<button type="button" class="sr-vocab-token${isActive ? ' active' : ''}" data-vocab-key="${escapeHtml(key)}" aria-pressed="${isActive ? 'true' : 'false'}" title="ดูคำอ่านและความหมายของ ${escapeHtml(seg.vocab.word)}">${escapeHtml(seg.text)}</button>`;
    }).join('');

    const chipsHtml = list.map((v) => {
      const key = vocabKeyOf(v);
      const isActive = key === activeWordKey;
      return `<button type="button" class="sr-vocab-chip${isActive ? ' active' : ''}" data-vocab-key="${escapeHtml(key)}" aria-pressed="${isActive ? 'true' : 'false'}">${escapeHtml(safeEmoji(v.emoji))} ${escapeHtml(v.word)}</button>`;
    }).join('');

    const indHtml = (story.indicators || []).map((ind) => `<span class="sr-badge ind">${escapeHtml(ind)}</span>`).join('');

    panel.innerHTML = `
      <article class="sr-stage-card">
        <div class="sr-meta-row">
          <span class="sr-badge cat">หมวด: ${escapeHtml(story.vocabCategoryTitle)}</span>
          <span class="sr-badge domain">💡 ${escapeHtml(story.knowledgeDomain)}</span>
          <span class="sr-badge cat">ระดับ ${escapeHtml(story.grade || 'ป.4')}</span>
          ${indHtml}
        </div>
        <h3 class="sr-story-title">เรื่องที่ ${story.number}: ${escapeHtml(story.title)}</h3>

        <section class="sr-passage-wrap" aria-label="บทความฝึกอ่านไม่เกิน 5 บรรทัด">
          <div class="sr-passage-head">
            <span class="sr-passage-kicker">📖 เรื่องราวไม่เกิน 5 บรรทัด · คลิกคำไฮไลต์เพื่อฝึกคำศัพท์</span>
            <div class="sr-audio-controls">
              <button type="button" class="sr-btn-speak" id="sr-btn-speak">🔊 ฟังเสียงอ่านเรื่อง</button>
              <button type="button" class="sr-btn-speak secondary" id="sr-btn-speak-slow">🐢 อ่านช้าๆ</button>
              <button type="button" class="sr-btn-speak secondary" id="sr-btn-stop-speak" disabled>⏹ หยุด</button>
            </div>
          </div>
          <p id="sr-passage-text" class="sr-passage-text">${passageHtml}</p>
          <div id="sr-audio-status" class="sr-audio-status" aria-live="polite"></div>
        </section>

        <div class="sr-vocab-chips" role="group" aria-label="คำศัพท์ ป.4 ในเรื่องนี้">
          ${chipsHtml}
        </div>

        <div id="sr-vocab-inspector" class="sr-vocab-inspector" aria-live="polite"></div>

        <section class="sr-knowledge-box" aria-label="ความรู้ที่ได้จากเรื่องนี้">
          <div class="sr-knowledge-heading">💡 ความรู้ที่ได้จากเรื่องนี้: ${escapeHtml(story.knowledgeTakeaway.heading)}</div>
          <p class="sr-knowledge-summary">${escapeHtml(story.knowledgeTakeaway.summary)}</p>
          ${story.knowledgeTakeaway.detailFact ? `<div class="sr-knowledge-fact">📌 หลักภาษาและตัวสะกด: ${escapeHtml(story.knowledgeTakeaway.detailFact)}</div>` : ''}
        </section>
      </article>
    `;

    const bindWordClick = (btn) => {
      btn.addEventListener('click', () => {
        activeWordKey = btn.dataset.vocabKey || '';
        panel.querySelectorAll('[data-vocab-key]').forEach((el) => {
          const same = el.dataset.vocabKey === activeWordKey;
          el.classList.toggle('active', same);
          el.setAttribute('aria-pressed', same ? 'true' : 'false');
        });
        renderInspector(story);
      });
    };

    panel.querySelectorAll('.sr-vocab-token, .sr-vocab-chip').forEach(bindWordClick);

    const btnMain = document.getElementById('sr-btn-speak');
    const btnSlow = document.getElementById('sr-btn-speak-slow');
    const btnStop = document.getElementById('sr-btn-stop-speak');
    if (btnMain) btnMain.addEventListener('click', () => speakText(story.plainText, 0.9));
    if (btnSlow) btnSlow.addEventListener('click', () => speakText(story.plainText, 0.68));
    if (btnStop) btnStop.addEventListener('click', stopSpeech);

    renderInspector(story);
    syncSpeakButtons();
  }

  function renderPracticeTab(story) {
    const panel = document.getElementById('story-practice-panel');
    if (!panel || !story) return;

    const fillItems = (story.practice && story.practice.fillBlank) || [];
    const knowItems = (story.practice && story.practice.knowledgeCheck) || [];
    const storyAns = practiceAnswers[story.id] || {};

    const renderFeedback = (itemKey, isCorrect, explainText) => {
      if (isCorrect === undefined) return '';
      if (isCorrect) {
        return `<div class="sr-feedback ok">✅ ถูกต้อง! ${escapeHtml(explainText)}</div>`;
      }
      return `<div class="sr-feedback retry">💡 ลองดูความหมายและบริบทในเรื่องอีกครั้งนะครับ (กดเลือกคำตอบที่ถูกต้องได้ใหม่ทันที)</div>`;
    };

    const fillHtml = fillItems.map((item, idx) => {
      const k = `fill-${idx}`;
      const chosen = storyAns[k];
      const isOk = chosen !== undefined ? chosen === item.answer : undefined;
      return `
        <div class="sr-practice-block" data-qkey="${k}">
          <p class="sr-q-prompt">ข้อ ${idx + 1}. ${escapeHtml(item.prompt)}</p>
          <div class="sr-choices-grid">
            ${item.choices.map((ch) => {
              const cls = chosen === ch ? (ch === item.answer ? ' is-correct' : ' is-wrong') : '';
              return `<button type="button" class="sr-choice-btn${cls}" data-qkey="${k}" data-val="${escapeHtml(ch)}">${escapeHtml(ch)}</button>`;
            }).join('')}
          </div>
          ${renderFeedback(k, isOk, item.explain)}
        </div>
      `;
    }).join('');

    const knowHtml = knowItems.map((item, idx) => {
      const k = `know-${idx}`;
      const chosenIdx = storyAns[k];
      const isOk = chosenIdx !== undefined ? Number(chosenIdx) === item.correctIndex : undefined;
      return `
        <div class="sr-practice-block" data-qkey="${k}">
          <p class="sr-q-prompt">ข้อ ${idx + 1}. ${escapeHtml(item.question)}</p>
          <div class="sr-choices-grid">
            ${item.choices.map((ch, cIdx) => {
              const cls = Number(chosenIdx) === cIdx ? (cIdx === item.correctIndex ? ' is-correct' : ' is-wrong') : '';
              return `<button type="button" class="sr-choice-btn${cls}" data-qkey="${k}" data-cidx="${cIdx}">${escapeHtml(ch)}</button>`;
            }).join('')}
          </div>
          ${renderFeedback(k, isOk, item.explain)}
        </div>
      `;
    }).join('');

    panel.innerHTML = `
      <div class="sr-practice-panel">
        <section class="sr-practice-block">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px">
            <h3 class="sr-practice-title">🧩 ส่วนที่ 1: ฝึกผสมคำศัพท์จากเรื่อง “${escapeHtml(story.title)}”</h3>
            <button type="button" class="sr-btn-action" id="sr-reset-practice">↺ ล้างคำตอบฝึกใหม่</button>
          </div>
          ${fillHtml}
        </section>
        <section class="sr-practice-block">
          <h3 class="sr-practice-title">💡 ส่วนที่ 2: ตรวจความรู้ ป.4 จากเรื่องที่ได้อ่าน</h3>
          ${knowHtml}
        </section>
      </div>
    `;

    panel.querySelectorAll('.sr-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qk = btn.dataset.qkey;
        if (!practiceAnswers[story.id]) practiceAnswers[story.id] = {};
        if (btn.dataset.val !== undefined) {
          practiceAnswers[story.id][qk] = btn.dataset.val;
        } else if (btn.dataset.cidx !== undefined) {
          practiceAnswers[story.id][qk] = Number(btn.dataset.cidx);
        }
        renderPracticeTab(story);
      });
    });

    const resetBtn = document.getElementById('sr-reset-practice');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        delete practiceAnswers[story.id];
        renderPracticeTab(story);
      });
    }
  }

  function renderModalContent() {
    const list = getFilteredStories();
    const story = getCurrentStory();

    const counterEl = document.getElementById('sr-counter-text');
    const selectEl = document.getElementById('sr-story-select');
    const prevBtn = document.getElementById('sr-prev-btn');
    const nextBtn = document.getElementById('sr-next-btn');
    const printBtn = document.getElementById('sr-btn-print-sheet');
    const readPanel = document.getElementById('story-read-panel');
    const practicePanel = document.getElementById('story-practice-panel');
    const tabRead = document.getElementById('story-tab-read');
    const tabPractice = document.getElementById('story-tab-practice');

    if (tabRead) {
      tabRead.classList.toggle('active', currentTab === 'read');
      tabRead.setAttribute('aria-selected', currentTab === 'read' ? 'true' : 'false');
    }
    if (tabPractice) {
      tabPractice.classList.toggle('active', currentTab === 'practice');
      tabPractice.setAttribute('aria-selected', currentTab === 'practice' ? 'true' : 'false');
    }

    if (!story) {
      if (counterEl) counterEl.textContent = 'ไม่พบเรื่องที่ตรงตัวกรอง';
      if (selectEl) selectEl.innerHTML = '';
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      if (readPanel) {
        readPanel.style.display = 'block';
        readPanel.innerHTML = '<div class="sr-stage-card"><p>ไม่พบเรื่องสั้นที่ตรงเงื่อนไขตัวกรอง ลองเลือก “ทุกหมวดคำศัพท์” ดูนะครับ</p></div>';
      }
      if (practicePanel) practicePanel.style.display = 'none';
      return;
    }

    if (counterEl) {
      counterEl.textContent = `เรื่องที่ ${currentIndex + 1} / ${list.length}`;
    }
    if (selectEl) {
      selectEl.innerHTML = list.map((s, idx) => `<option value="${idx}">${s.number}. ${escapeHtml(s.title)} (${escapeHtml(s.vocabCategoryTitle)})</option>`).join('');
      selectEl.value = String(currentIndex);
    }
    if (prevBtn) prevBtn.disabled = list.length <= 1;
    if (nextBtn) nextBtn.disabled = list.length <= 1;
    if (printBtn) {
      printBtn.href = `/games/thai/vocab-story-p4-worksheet.html?story=${encodeURIComponent(story.id)}`;
    }

    if (currentTab === 'read') {
      if (readPanel) readPanel.style.display = 'block';
      if (practicePanel) practicePanel.style.display = 'none';
      renderReadTab(story);
    } else {
      if (readPanel) readPanel.style.display = 'none';
      if (practicePanel) practicePanel.style.display = 'block';
      renderPracticeTab(story);
    }
    syncSpeakButtons();
  }

  function ensureCssLoaded() {
    if (document.getElementById('story-reader-css-link')) return;
    const link = document.createElement('link');
    link.id = 'story-reader-css-link';
    link.rel = 'stylesheet';
    link.href = '/games/thai/thai-vocab-hub/story-reader.css?v=1.0.0';
    document.head.appendChild(link);
  }

  function ensureModal() {
    ensureCssLoaded();
    let modal = document.getElementById('modal-story-reader');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'modal-story-reader';
    modal.className = 'tvh-modal-backdrop story-reader-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'story-reader-title');
    modal.style.display = 'none';

    modal.innerHTML = `
      <div class="story-reader-card" role="document">
        <header class="story-reader-header">
          <div class="story-reader-header-left">
            <span class="story-pill-badge">สื่อการอ่านคำศัพท์ ป.4</span>
            <h2 id="story-reader-title" class="story-header-title">📰 เรื่องสั้นความรู้จากคำศัพท์ (≤ 5 บรรทัด)</h2>
          </div>
          <div class="story-header-actions">
            <button type="button" class="sr-btn-tool" id="btn-story-audio-toggle">🔊 เสียง: เปิด</button>
            <a class="sr-btn-tool" id="sr-btn-print-sheet" href="/games/thai/vocab-story-p4-worksheet.html" target="_blank" rel="noopener" style="text-decoration:none">🖨️ พิมพ์ A4</a>
            <button type="button" class="sr-btn-close" id="btn-story-reader-close" aria-label="ปิดหน้าต่างเรื่องสั้น">×</button>
          </div>
        </header>

        <div class="sr-body">
          <div class="sr-mode-bar">
            <div class="sr-tabs" role="tablist" aria-label="โหมดการเรียนรู้">
              <button type="button" class="sr-tab active" id="story-tab-read" role="tab" aria-selected="true">📖 อ่านเรื่อง & สำรวจศัพท์</button>
              <button type="button" class="sr-tab" id="story-tab-practice" role="tab" aria-selected="false">✏️ ฝึกผสมคำ & ตรวจความรู้</button>
            </div>
            <div class="sr-filters">
              <select id="sr-filter-category" class="sr-select" aria-label="กรองตามหมวดคำศัพท์"></select>
              <select id="sr-filter-domain" class="sr-select" aria-label="กรองตามสาระความรู้ ป.4"></select>
            </div>
          </div>

          <div class="sr-story-nav">
            <button type="button" class="sr-nav-btn" id="sr-prev-btn">◀ เรื่องก่อนหน้า</button>
            <div class="sr-story-counter">
              <span id="sr-counter-text">เรื่องที่ 1 / 20</span>
              <select id="sr-story-select" class="sr-select" aria-label="เลือกเรื่องสั้น"></select>
            </div>
            <button type="button" class="sr-nav-btn" id="sr-next-btn">เรื่องถัดไป ▶</button>
          </div>

          <div id="story-read-panel"></div>
          <div id="story-practice-panel" style="display:none"></div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    document.getElementById('btn-story-reader-close').addEventListener('click', close);
    document.getElementById('btn-story-audio-toggle').addEventListener('click', () => {
      audioEnabled = !audioEnabled;
      try {
        if (window.localStorage) window.localStorage.setItem(AUDIO_PREF_KEY, audioEnabled ? '1' : '0');
      } catch (_) {}
      if (!audioEnabled) stopSpeech();
      else setAudioStatus('');
      syncSpeakButtons();
    });
    document.getElementById('story-tab-read').addEventListener('click', () => switchTab('read'));
    document.getElementById('story-tab-practice').addEventListener('click', () => switchTab('practice'));
    document.getElementById('sr-filter-category').addEventListener('change', (e) => {
      stopSpeech();
      selectedCatFilter = e.target.value || 'all';
      currentIndex = 0;
      activeWordKey = '';
      renderModalContent();
    });
    document.getElementById('sr-filter-domain').addEventListener('change', (e) => {
      stopSpeech();
      selectedDomainFilter = e.target.value || 'all';
      currentIndex = 0;
      activeWordKey = '';
      renderModalContent();
    });
    document.getElementById('sr-prev-btn').addEventListener('click', prevStory);
    document.getElementById('sr-next-btn').addEventListener('click', nextStory);
    document.getElementById('sr-story-select').addEventListener('change', (e) => {
      stopSpeech();
      currentIndex = Number(e.target.value) || 0;
      activeWordKey = '';
      renderModalContent();
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });

    if (!mounted) {
      mounted = true;
      document.addEventListener('keydown', (e) => {
        const m = document.getElementById('modal-story-reader');
        if (!m || m.style.display === 'none') return;
        if (e.key === 'Escape') {
          e.preventDefault();
          close();
        }
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopSpeech();
      });
      window.addEventListener('pagehide', stopSpeech);
    }

    return modal;
  }

  function switchTab(tab) {
    stopSpeech();
    currentTab = tab === 'practice' ? 'practice' : 'read';
    renderModalContent();
  }

  function prevStory() {
    const list = getFilteredStories();
    if (!list.length) return;
    stopSpeech();
    currentIndex = (currentIndex - 1 + list.length) % list.length;
    activeWordKey = '';
    renderModalContent();
  }

  function nextStory() {
    const list = getFilteredStories();
    if (!list.length) return;
    stopSpeech();
    currentIndex = (currentIndex + 1) % list.length;
    activeWordKey = '';
    renderModalContent();
  }

  function open(categoryOrStoryId) {
    returnFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const stories = getAllStories();
    const byStory = stories.find((s) => s.id === categoryOrStoryId);
    if (byStory) {
      selectedCatFilter = 'all';
      selectedDomainFilter = 'all';
      currentIndex = stories.indexOf(byStory);
    } else if (categoryOrStoryId && categoryOrStoryId !== 'all') {
      const hasForCat = stories.some((s) => s.vocabCategorySlug === categoryOrStoryId || (s.vocabList || []).some((v) => v.category === categoryOrStoryId));
      selectedCatFilter = hasForCat ? categoryOrStoryId : 'all';
      selectedDomainFilter = 'all';
      currentIndex = 0;
    } else {
      selectedCatFilter = 'all';
      selectedDomainFilter = 'all';
      currentIndex = 0;
    }

    currentTab = 'read';
    activeWordKey = '';
    const modal = ensureModal();
    buildFilterOptions();
    renderModalContent();
    modal.style.display = 'flex';

    const closeBtn = document.getElementById('btn-story-reader-close');
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    stopSpeech();
    const modal = document.getElementById('modal-story-reader');
    if (modal) modal.style.display = 'none';
    if (returnFocusEl && typeof returnFocusEl.focus === 'function') {
      try {
        returnFocusEl.focus();
      } catch (_) {}
    }
    returnFocusEl = null;
  }

  function getState() {
    const list = getFilteredStories();
    const story = getCurrentStory();
    return Object.freeze({
      isOpen: Boolean(document.getElementById('modal-story-reader') && document.getElementById('modal-story-reader').style.display !== 'none'),
      storyCount: getAllStories().length,
      filteredCount: list.length,
      currentIndex,
      currentStoryId: story ? story.id : null,
      currentTab,
      selectedCatFilter,
      selectedDomainFilter,
      activeWordKey,
      audioEnabled,
      speaking,
    });
  }

  window.ThaiStoryReader = Object.freeze({
    open,
    close,
    switchTab,
    prevStory,
    nextStory,
    stopSpeech,
    getState,
  });

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const bootFromUrl = () => {
      try {
        const params = new URLSearchParams(window.location.search || '');
        const studio = params.get('studio');
        const storyId = params.get('story');
        const cat = params.get('category');
        if (studio === 'story-reader' || storyId) {
          open(storyId || cat || 'all');
        }
      } catch (_) {}
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootFromUrl, { once: true });
    } else {
      setTimeout(bootFromUrl, 0);
    }
  }
})();
