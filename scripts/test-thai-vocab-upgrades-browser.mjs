import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(PUBLIC_DIR, decodeURIComponent(urlPath));
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}/games/thai/thai-vocab-hub/index.html`;

const browser = await chromium.launch();
const pageErrors = [];

try {
  for (const vp of [{ width: 1280, height: 720 }, { width: 360, height: 800 }]) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    page.on('pageerror', (err) => pageErrors.push(`${vp.width}x${vp.height}: ${err.message}`));

    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.ThaiVocabSheet100 && !!window.ThaiDictationTrainer);

    // Instrument speechSynthesis.cancel & KAMPAI.sound.stopSpeak to verify cleanup calls
    await page.evaluate(() => {
      window.__speechCancelCalls = 0;
      window.__kampaiStopCalls = 0;
      if (window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') {
        const origCancel = window.speechSynthesis.cancel.bind(window.speechSynthesis);
        window.speechSynthesis.cancel = function () {
          window.__speechCancelCalls += 1;
          return origCancel();
        };
      }
      if (window.KAMPAI && window.KAMPAI.sound && typeof window.KAMPAI.sound.stopSpeak === 'function') {
        const origStop = window.KAMPAI.sound.stopSpeak.bind(window.KAMPAI.sound);
        window.KAMPAI.sound.stopSpeak = function () {
          window.__kampaiStopCalls += 1;
          return origStop();
        };
      }
    });

    // 1. Open Smart Dictation Studio via toolbar button (must NOT autoplay)
    await page.click('#btn-dictation-toggle');
    await page.waitForSelector('#modal-dictation-trainer', { state: 'visible' });

    const initialState = await page.evaluate(() => window.ThaiDictationTrainer.getState());
    assert.equal(initialState.open, true, 'Studio modal must report open === true');
    assert.equal(initialState.speaking, false, 'Must NEVER autoplay speech on modal open');

    // 2. Select category 'misspelled', count '10', and click #btn-dictation-start
    await page.selectOption('#dt-category', 'misspelled');
    await page.click('.dt-count-btn[data-count="10"]');
    await page.click('#btn-dictation-start');
    await page.waitForSelector('#dt-session-view', { state: 'visible' });

    const startedState = await page.evaluate(() => window.ThaiDictationTrainer.getState());
    assert.equal(startedState.started, true);
    assert.equal(startedState.total, 10);
    assert.equal(startedState.speaking, false, 'Must NEVER autoplay speech on start');

    const progressText = (await page.textContent('#dt-progress-pill')).trim();
    assert.ok(progressText.includes('1/10'), `Expected 1/10 in progress pill, got: ${progressText}`);

    assert.equal(await page.isVisible('#dt-syllable-pill'), true, 'Syllable-count hint pill must be visible');
    const sylText = (await page.textContent('#dt-syllable-pill')).trim();
    assert.ok(sylText.includes('พยางค์'), `Expected syllable count text, got: ${sylText}`);

    assert.equal(await page.isVisible('#dt-meaning-clue'), true, 'Meaning clue must be visible');
    const meaningText = (await page.textContent('#dt-meaning-clue')).trim();
    assert.ok(meaningText.length > 0, 'Meaning clue must have content');

    // Verify speed buttons (0.75, 0.9, 1.0)
    for (const rate of ['0.75', '0.9', '1.0']) {
      await page.click(`.dt-rate-btn[data-rate="${rate}"]`);
      const st = await page.evaluate(() => window.ThaiDictationTrainer.getState());
      assert.equal(st.rate, Number(rate), `Expected rate ${rate}, got ${st.rate}`);
    }

    // Check touch targets >= 44x44 inside session view
    const smallButtons = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('#modal-dictation-trainer button'));
      return btns
        .filter((b) => {
          const cs = getComputedStyle(b);
          if (cs.display === 'none' || cs.visibility === 'hidden') return false;
          const r = b.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44);
        })
        .map((b) => ({ id: b.id, text: b.textContent.trim(), w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height }));
    });
    assert.deepEqual(smallButtons, [], `Buttons too small for touch targets: ${JSON.stringify(smallButtons)}`);

    // 3. Read current word from getState(), type exact word into #dt-input, submit -> correctCount === 1
    const firstWordObj = startedState.currentWord;
    assert.ok(firstWordObj && firstWordObj.word, 'currentWord must be present');

    await page.fill('#dt-input', firstWordObj.word);
    await page.click('#dt-btn-submit');
    await page.waitForSelector('#dt-answer-box', { state: 'visible' });

    const afterCorrect = await page.evaluate(() => window.ThaiDictationTrainer.getState());
    assert.equal(afterCorrect.correctCount, 1, 'Expected correctCount === 1 after exact match');
    assert.equal(afterCorrect.revealed, true, 'Expected revealed === true after submit');

    const answerWordText = (await page.textContent('#dt-answer-word')).trim();
    assert.equal(answerWordText, firstWordObj.word, 'Answer box must display revealed word');

    const expectedIrreg = await page.evaluate((w) => {
      return window.ThaiVocabSheet100.findIrregularConsonantSpans(w).size > 0;
    }, firstWordObj);
    if (expectedIrreg) {
      assert.ok((await page.locator('#dt-answer-word .irreg-char').count()) > 0, 'Irregular word must highlight .irreg-char');
    }

    // 4. Advance to next word -> verify speech cancel called, submit wrong answer -> wrongCount === 1, missedWords.length === 1
    const cancelBeforeNext = await page.evaluate(() => window.__speechCancelCalls);
    await page.click('#dt-btn-next');
    const cancelAfterNext = await page.evaluate(() => window.__speechCancelCalls);
    assert.ok(cancelAfterNext > cancelBeforeNext, 'next() must cancel speech synthesis');

    const secondState = await page.evaluate(() => window.ThaiDictationTrainer.getState());
    assert.equal(secondState.currentIndex, 1);
    assert.equal(secondState.revealed, false);
    assert.equal(secondState.speaking, false);

    await page.fill('#dt-input', 'ทดสอบผิด' + 'ก'.repeat(25));
    await page.click('#dt-btn-submit');
    await page.waitForSelector('#dt-answer-box', { state: 'visible' });

    const afterWrong = await page.evaluate(() => window.ThaiDictationTrainer.getState());
    assert.equal(afterWrong.wrongCount, 1, 'Expected wrongCount === 1');
    assert.equal(afterWrong.missedWords.length, 1, 'Expected missedWords.length === 1');
    assert.ok((await page.locator('#dt-diff-row .diff-char-extra').count()) >= 1, 'Extra trailing typed characters must appear in diff row');
    const missedBannerText = await page.locator('#missed-banner').textContent();
    const missedBannerDisplay = await page.locator('#missed-banner').evaluate((el) => getComputedStyle(el).display);
    assert.notEqual(missedBannerDisplay, 'none', '#missed-banner must become visible after Smart Dictation wrong answer');
    assert.ok(missedBannerText && missedBannerText.includes(secondState.currentWord.word), `#missed-banner must include missed word "${secondState.currentWord.word}", got: ${missedBannerText}`);

    // Verify submitTyped after revealAnswer() is ignored
    await page.click('#dt-btn-next');
    await page.click('#dt-btn-reveal');
    await page.evaluate(() => window.ThaiDictationTrainer.submitTyped('ทดสอบหลังเฉลย'));
    const afterRevealedSubmit = await page.evaluate(() => window.ThaiDictationTrainer.getState());
    assert.equal(afterRevealedSubmit.wrongCount, 1, 'submitTyped must be ignored when revealed === true');

    // 5. Switch to Paper/Board mode & verify revealAnswer shows large projected word + reading + meaning and hides typed feedback/diff
    await page.click('#dt-tab-board');
    const boardState = await page.evaluate(() => window.ThaiDictationTrainer.getState());
    assert.equal(boardState.mode, 'board', 'Mode must switch to board');
    assert.equal(await page.isVisible('#dt-feedback-badge'), false, 'Board mode must hide #dt-feedback-badge');
    assert.equal(await page.isVisible('#dt-diff-row'), false, 'Board mode must hide #dt-diff-row');

    await page.click('#dt-btn-next');
    await page.click('#dt-btn-board-reveal');
    await page.waitForSelector('#dt-answer-box', { state: 'visible' });

    assert.equal(await page.isVisible('#dt-answer-word'), true);
    assert.equal(await page.isVisible('#dt-answer-reading'), true);
    assert.equal(await page.isVisible('#dt-answer-meaning'), true);

    // 6. Verify customWords option (used by Task 5 Teacher Pinned Basket) + no Leitner pollution + .irreg-char highlighting on irregular word
    const leitnerBeforeCustom = await page.evaluate(() => window.localStorage.getItem('tvh_leitner_misspelled'));
    await page.evaluate(() => {
      window.ThaiDictationTrainer.open({
        customWords: [
          { word: 'อนุญาต', reading: 'อะ-นุ-ยาด', meaning: 'ยินยอม ยอมให้' },
          { word: 'โอกาส', reading: 'โอ-กาด', meaning: 'ช่วงเวลาที่เอื้ออำนวย' },
        ],
        mode: 'typed',
      });
    });
    await page.waitForSelector('#dt-session-view', { state: 'visible' });
    const customState = await page.evaluate(() => window.ThaiDictationTrainer.getState());
    assert.equal(customState.started, true, 'open({ customWords }) must start session cleanly');
    assert.equal(customState.total, 2);
    assert.equal(customState.currentWord.word, 'อนุญาต');
    assert.equal(customState.speaking, false, 'open({ customWords }) must not autoplay');

    await page.fill('#dt-input', 'อนุญาต');
    await page.click('#dt-btn-submit');
    await page.waitForSelector('#dt-answer-word .irreg-char', { state: 'visible' });
    assert.ok((await page.locator('#dt-answer-word .irreg-char').count()) >= 1, 'อนุญาต must display .irreg-char span');
    const leitnerAfterCustom = await page.evaluate(() => window.localStorage.getItem('tvh_leitner_misspelled'));
    assert.equal(leitnerAfterCustom, leitnerBeforeCustom, 'customWords without _categorySlug must not pollute category Leitner storage');

    // Verify speakCurrent(), stopSpeak(), prev(), and summary screen
    await page.click('#dt-btn-speak');
    const cancelBeforeStop = await page.evaluate(() => window.__speechCancelCalls);
    await page.evaluate(() => window.ThaiDictationTrainer.stopSpeak());
    const cancelAfterStop = await page.evaluate(() => window.__speechCancelCalls);
    assert.ok(cancelAfterStop > cancelBeforeStop, 'stopSpeak() must cancel speech');
    assert.equal((await page.evaluate(() => window.ThaiDictationTrainer.getState())).speaking, false);

    // Advance to 2nd word ('โอกาส'), test prev() goes back to 1st word, then advance to end -> summary
    await page.click('#dt-btn-next');
    assert.equal((await page.evaluate(() => window.ThaiDictationTrainer.getState())).currentIndex, 1);
    await page.click('#dt-btn-prev');
    assert.equal((await page.evaluate(() => window.ThaiDictationTrainer.getState())).currentIndex, 0);
    await page.click('#dt-btn-next');
    await page.fill('#dt-input', 'โอกาส');
    await page.click('#dt-btn-submit');
    await page.click('#dt-btn-next');
    await page.waitForSelector('#dt-summary-view', { state: 'visible' });
    assert.equal((await page.evaluate(() => window.ThaiDictationTrainer.getState())).completed, true);

    // 7. Zero horizontal overflow at current viewport (1280x720 and 360x800) while modal is open
    const docOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    assert.equal(docOverflow, false, `Document horizontal overflow at ${vp.width}x${vp.height}`);

    const cardOverflow = await page.locator('#modal-dictation-trainer .dictation-studio-card').evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    assert.equal(cardOverflow, false, `Dictation card horizontal overflow at ${vp.width}x${vp.height}`);

    // 8. Close modal -> open === false and speech cancel called
    const cancelBeforeClose = await page.evaluate(() => window.__speechCancelCalls);
    const stopBeforeClose = await page.evaluate(() => window.__kampaiStopCalls);
    await page.click('#dt-close-btn');
    await page.waitForSelector('#modal-dictation-trainer', { state: 'hidden' });

    const closedState = await page.evaluate(() => window.ThaiDictationTrainer.getState());
    assert.equal(closedState.open, false, 'Closing modal must reset open === false');
    assert.equal(closedState.speaking, false, 'Closing modal must reset speaking === false');
    const cancelAfterClose = await page.evaluate(() => window.__speechCancelCalls);
    const stopAfterClose = await page.evaluate(() => window.__kampaiStopCalls);
    assert.ok(cancelAfterClose > cancelBeforeClose, 'close() must call speechSynthesis.cancel()');
    assert.ok(stopAfterClose > stopBeforeClose, 'close() must call KAMPAI.sound.stopSpeak()');

    // ─── Task 5: Topic View Syllable/Irregular-Spelling Filter & Teacher Pinned Word Basket ───
    await page.evaluate(() => {
      localStorage.removeItem('tvh_teacher_pins_v1');
      if (window.ThaiVocabPins && typeof window.ThaiVocabPins.clear === 'function') {
        window.ThaiVocabPins.clear();
      }
    });

    // Open 'misspelled' category into Topic View
    await page.click('.hub-card[data-slug="misspelled"]');
    await page.waitForSelector('#topic-view', { state: 'visible' });
    await page.waitForSelector('#btn-filter-syl-2', { state: 'visible' });
    await page.waitForFunction(() => {
      const expected = window.getGridDisplayWords ? window.getGridDisplayWords().length : 0;
      return expected > 0 && document.querySelectorAll('#words-grid .grid-flip-card').length === expected;
    });

    const totalMisspelled = await page.evaluate(() => window.getGridDisplayWords().length);
    assert.ok(totalMisspelled > 10, `Expected > 10 words in misspelled, got ${totalMisspelled}`);

    // Verify Topic View overflow & touch targets >= 44x44 for filter pills and pins bar
    const topicOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    assert.equal(topicOverflow, false, `Topic View document horizontal overflow at ${vp.width}x${vp.height}`);

    const smallTask5Btns = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('#tvh-pins-bar button, .grid-filter-syllable-group button'));
      return btns
        .filter((b) => {
          const cs = getComputedStyle(b);
          if (cs.display === 'none' || cs.visibility === 'hidden') return false;
          const r = b.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44);
        })
        .map((b) => ({ id: b.id, text: b.textContent.trim(), w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height }));
    });
    assert.deepEqual(smallTask5Btns, [], `Task 5 buttons too small for touch targets at ${vp.width}x${vp.height}: ${JSON.stringify(smallTask5Btns)}`);

    // Filter by 2 syllables
    await page.click('#btn-filter-syl-2');
    await page.waitForFunction(() => {
      const expected = window.getGridDisplayWords().length;
      return document.querySelectorAll('#words-grid .grid-flip-card').length === expected;
    });
    const syl2Check = await page.evaluate(() => {
      const words = window.getGridDisplayWords();
      const cards = document.querySelectorAll('#words-grid .grid-flip-card');
      const nonTwo = words.filter((w) => window.ThaiVocabSheet100.countWordSyllables(w) !== 2).map((w) => w.word);
      return { count: words.length, cardCount: cards.length, nonTwo };
    });
    assert.ok(syl2Check.count > 0 && syl2Check.count < totalMisspelled, `2-syllable filter should narrow words (got ${syl2Check.count}/${totalMisspelled})`);
    assert.equal(syl2Check.cardCount, syl2Check.count);
    assert.deepEqual(syl2Check.nonTwo, [], `Non-2-syllable words leaked through #btn-filter-syl-2: ${syl2Check.nonTwo.join(', ')}`);

    // Restore all syllables via #btn-filter-syl-all
    await page.click('#btn-filter-syl-all');
    await page.waitForFunction((expected) => document.querySelectorAll('#words-grid .grid-flip-card').length === expected, totalMisspelled);

    // Filter by irregular spelling only
    await page.click('#btn-filter-irreg-only');
    await page.waitForFunction(() => {
      const expected = window.getGridDisplayWords().length;
      return document.querySelectorAll('#words-grid .grid-flip-card').length === expected;
    });
    const irregCheck = await page.evaluate(() => {
      const words = window.getGridDisplayWords();
      const cards = document.querySelectorAll('#words-grid .grid-flip-card');
      const regular = words.filter((w) => window.ThaiVocabSheet100.findIrregularConsonantSpans(w).size === 0).map((w) => w.word);
      return { count: words.length, cardCount: cards.length, regular };
    });
    assert.ok(irregCheck.count > 0, 'Irregular-only filter must show at least 1 card in misspelled');
    assert.equal(irregCheck.cardCount, irregCheck.count);
    assert.deepEqual(irregCheck.regular, [], `Non-irregular words leaked through #btn-filter-irreg-only: ${irregCheck.regular.join(', ')}`);

    // Toggle irregular-only off to see all words again
    await page.click('#btn-filter-irreg-only');
    await page.waitForFunction(
      (expected) => document.querySelectorAll('#words-grid .grid-flip-card').length === expected && document.getElementById('words-grid')?.dataset?.spansReady === '1',
      totalMisspelled
    );

    // Teacher Pinned Word Basket: clicking #btn-open-pins-sheet when 0 pinned must not crash or open popup
    let unexpectedPopup = false;
    const onUnexpectedPopup = () => { unexpectedPopup = true; };
    ctx.on('page', onUnexpectedPopup);
    await page.click('#btn-open-pins-sheet');
    await page.waitForTimeout(150);
    ctx.off('page', onUnexpectedPopup);
    assert.equal(unexpectedPopup, false, 'Opening pinned sheet with 0 pinned words must not open popup');
    assert.equal(await page.evaluate(() => window.ThaiVocabPins.count()), 0);

    // Pin 3 distinct cards via .grid-pin-btn (must NOT flip cards)
    const pinnedWordsExpected = [];
    const cardsLocator = page.locator('#words-grid .grid-flip-card');
    for (let i = 0; i < 3; i++) {
      const card = cardsLocator.nth(i);
      const wordText = await card.locator('.grid-word-text').textContent();
      pinnedWordsExpected.push(wordText.trim());
      await card.locator('.grid-pin-btn').click();
      const isFlipped = await card.evaluate((el) => el.classList.contains('flipped'));
      assert.equal(isFlipped, false, 'Clicking .grid-pin-btn must stopPropagation and not flip card');
    }

    assert.equal(await page.evaluate(() => window.ThaiVocabPins.count()), 3, 'ThaiVocabPins.count() must be 3');
    const badgeTextBeforeReload = (await page.textContent('#hub-pins-badge')).trim();
    assert.ok(badgeTextBeforeReload.includes('3'), `Expected #hub-pins-badge to show 3, got: ${badgeTextBeforeReload}`);

    // Reload page and verify localStorage persistence (tvh_teacher_pins_v1)
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.ThaiVocabPins && !!window.ThaiVocabSheet100 && !!window.ThaiDictationTrainer);
    assert.equal(await page.evaluate(() => window.ThaiVocabPins.count()), 3, 'Pinned words must persist across reload');
    const storedRaw = await page.evaluate(() => window.localStorage.getItem('tvh_teacher_pins_v1'));
    assert.ok(storedRaw && JSON.parse(storedRaw).length === 3, 'localStorage tvh_teacher_pins_v1 must store 3 pinned words');

    const hubOverflowAfterReload = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    assert.equal(hubOverflowAfterReload, false, `Hub View horizontal overflow with pins bar at ${vp.width}x${vp.height}`);

    // Open pinned A4 sheet via #btn-open-pins-sheet
    const [pinsPopup] = await Promise.all([
      ctx.waitForEvent('page'),
      page.click('#btn-open-pins-sheet'),
    ]);
    pinsPopup.on('pageerror', (err) => pageErrors.push(`pinsPopup(${vp.width}): ${err.message}`));
    await pinsPopup.waitForFunction(
      () => document.querySelectorAll('.student-sheet .vocab-cell[data-cell-key]').length === 3
    );
    const sheetWords = await pinsPopup.locator('.student-sheet .vocab-cell[data-cell-key] .cell-word').allTextContents();
    const sortedExpected = [...pinnedWordsExpected].sort((a, b) => a.localeCompare(b, 'th'));
    assert.deepEqual(
      sheetWords.map((s) => s.trim()),
      sortedExpected,
      'Pinned A4 sheet must render exact 3 pinned words'
    );
    await pinsPopup.close();

    // Open Smart Dictation from pinned words via #btn-open-pins-dictation
    await page.click('#btn-open-pins-dictation');
    await page.waitForSelector('#modal-dictation-trainer', { state: 'visible' });
    await page.waitForSelector('#dt-session-view', { state: 'visible' });
    const pinsDictState = await page.evaluate(() => window.ThaiDictationTrainer.getState());
    assert.equal(pinsDictState.open, true);
    assert.equal(pinsDictState.started, true);
    assert.equal(pinsDictState.total, 3, 'Pinned dictation session must have total === 3');
    assert.equal(pinsDictState.speaking, false, 'Pinned dictation must not autoplay');
    await page.click('#dt-close-btn');
    await page.waitForSelector('#modal-dictation-trainer', { state: 'hidden' });

    // Clear pins via #btn-clear-pins
    await page.click('#btn-clear-pins');
    assert.equal(await page.evaluate(() => window.ThaiVocabPins.count()), 0, 'Clearing pins must reset count to 0');
    const badgeAfterClear = (await page.textContent('#hub-pins-badge')).trim();
    assert.ok(badgeAfterClear.includes('0'), `Expected #hub-pins-badge to show 0 after clear, got: ${badgeAfterClear}`);

    await ctx.close();
  }

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
  console.log('✅ Smart Dictation Studio + Task 5 Filter & Teacher Pinned Basket E2E tests passed on 1280x720 and 360x800!');
} finally {
  await browser.close();
  server.close();
}
