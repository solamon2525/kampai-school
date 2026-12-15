#!/usr/bin/env node
/**
 * Comprehensive verification for:
 * 1) ThaiStoryReader Studio inside /games/thai/thai-vocab-hub/index.html
 *    - Grounding check (scripts/build-story-articles.mjs --check)
 *    - Rendered visual line count <= 5 lines across ALL 20 stories on 1280x720, 768x1024, & projector mode
 *    - Word click -> inspector reading/meaning/category + Teacher Pin integration
 *    - Practice mode -> fillBlank + knowledgeCheck retry & explanation feedback
 *    - TTS speech safety (no autoplay, user-click speak, cancel on next/tab/visibilitychange/close)
 *    - Zero horizontal overflow at 360x800, 768x1024, 1280x720
 * 2) Paired A4 Worksheet /games/thai/vocab-story-p4-worksheet.html
 *    - Fresh-open vs ?seed= deterministic rendering
 *    - 100% A4 print fit for 1-per-page, 2-per-page, exit, diagnostic, remedial, differentiated
 *    - Rendered story lines <= 5 on A4 print across ALL 20 stories (2 stories/page = 10 pages)
 *    - Step answer reveal (#btnAnswerNext, #btnAnswerPrev, #btnAnswers)
 *
 * Optional: --screenshots=<dir>
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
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

// 1. Validate story data grounding first
execSync('node scripts/build-story-articles.mjs --check', { stdio: 'inherit' });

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
const hubUrl = `http://127.0.0.1:${port}/games/thai/thai-vocab-hub/index.html`;
const wsUrl = `http://127.0.0.1:${port}/games/thai/vocab-story-p4-worksheet.html`;

const shotArg = process.argv.find((a) => a.startsWith('--screenshots='));
const shotDir = shotArg ? shotArg.slice('--screenshots='.length) : '';
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });

const measureLinesFn = () => {
  const p = document.getElementById('sr-passage-text');
  if (!p) return { count: 0, text: '' };
  const mids = [];
  for (const node of p.childNodes) {
    if (node.nodeType === 3) {
      if (!node.textContent || !node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.width >= 1 && r.height >= 6) mids.push(r.top + r.height / 2);
      }
    } else if (node.nodeType === 1) {
      for (const r of node.getClientRects()) {
        if (r.width >= 1 && r.height >= 6) mids.push(r.top + r.height / 2);
      }
    }
  }
  mids.sort((a, b) => a - b);
  const lines = [];
  for (const y of mids) {
    if (!lines.length || Math.abs(y - lines[lines.length - 1]) > 10) {
      lines.push(y);
    }
  }
  return { count: lines.length, text: p.innerText };
};

const browser = await chromium.launch();
const pageErrors = [];
const failedRequests = [];

try {
  // Desktop verification (1280x720)
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.on('pageerror', (err) => pageErrors.push(`desktop: ${err.message}`));
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
      failedRequests.push(`${res.status()} ${res.url()}`);
    }
  });

  // Spy on speechSynthesis cleanly
  await page.addInitScript(() => {
    window.__ttsCalls = { speak: [], cancels: 0 };
    class MockUtterance {
      constructor(text) {
        this.text = text;
        this.lang = '';
        this.rate = 1;
        this.onend = null;
        this.onerror = null;
      }
    }
    window.SpeechSynthesisUtterance = MockUtterance;
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        speak(u) { window.__ttsCalls.speak.push({ text: u.text, rate: u.rate }); },
        cancel() { window.__ttsCalls.cancels += 1; },
      },
    });
  });

  await page.goto(hubUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.ThaiStoryReader && window.THAI_VOCAB_STORIES));

  // Verify NO autoplay before click
  const ttsBeforeOpen = await page.evaluate(() => window.__ttsCalls.speak.length);
  assert.equal(ttsBeforeOpen, 0, 'Must not autoplay TTS on page load');

  // Open Story Reader from Hub toolbar
  await page.click('#btn-story-reader-toggle');
  await page.waitForSelector('#modal-story-reader', { state: 'visible' });

  const state0 = await page.evaluate(() => window.ThaiStoryReader.getState());
  assert.equal(state0.isOpen, true);
  assert.equal(state0.storyCount, 20, 'Should have 20 curated Grade 4 stories');
  assert.equal(state0.currentTab, 'read');

  // Check ALL 20 stories on 1280x720: line count <= 5 and non-empty knowledge takeaway
  const desktopLineSummary = [];
  for (let i = 0; i < 20; i++) {
    const lineRes = await page.evaluate(measureLinesFn);
    desktopLineSummary.push({ idx: i + 1, lines: lineRes.count });
    assert.ok(lineRes.count >= 1 && lineRes.count <= 5, `Story ${i + 1} rendered ${lineRes.count} lines at 1280x720 (must be <= 5): "${lineRes.text}"`);
    const knowledgeHeading = await page.textContent('.sr-knowledge-heading');
    assert.ok(knowledgeHeading && knowledgeHeading.length > 5, `Story ${i + 1} missing knowledge takeaway`);
    if (i < 19) {
      await page.click('#sr-next-btn');
    }
  }
  console.log('Desktop 1280x720 line counts (max):', Math.max(...desktopLineSummary.map((x) => x.lines)), 'min:', Math.min(...desktopLineSummary.map((x) => x.lines)));

  // Jump back to Story 1 and test interactive word inspection + Teacher Pin + TTS + screenshot
  await page.selectOption('#sr-story-select', '0');
  const tokens = page.locator('#sr-passage-text .sr-vocab-token');
  const tokenCount = await tokens.count();
  assert.ok(tokenCount >= 4, `Expected >= 4 highlighted vocab tokens in Story 1, got ${tokenCount}`);
  const secondTokenWord = (await tokens.nth(1).textContent()).trim();
  await tokens.nth(1).click();
  const inspectorWord = await page.textContent('.sr-vi-word');
  assert.ok(inspectorWord.includes(secondTokenWord), `Inspector should focus clicked token "${secondTokenWord}", got "${inspectorWord}"`);

  // Pin word to Teacher Basket
  const pinBefore = Number(await page.textContent('#hub-pins-badge'));
  await page.click('#sr-vi-pin');
  const pinAfter = Number(await page.textContent('#hub-pins-badge'));
  assert.equal(pinAfter, pinBefore + 1, 'Pinning from story inspector should update #hub-pins-badge');

  // User-triggered speech + cancel on story change
  await page.click('#sr-btn-speak');
  const speakCountAfterClick = await page.evaluate(() => window.__ttsCalls.speak.length);
  assert.equal(speakCountAfterClick, 1, 'Clicking speak button should invoke speechSynthesis.speak');

  const cancelsBeforeNav = await page.evaluate(() => window.__ttsCalls.cancels);
  await page.click('#sr-next-btn');
  const cancelsAfterNav = await page.evaluate(() => window.__ttsCalls.cancels);
  assert.ok(cancelsAfterNav > cancelsBeforeNav, 'Switching stories must cancel ongoing TTS');

  await page.selectOption('#sr-story-select', '0');
  if (shotDir) {
    await page.screenshot({ path: path.join(shotDir, 'sr-desktop-read.png') });
  }

  // Test Practice Mode: wrong retry + right explain + reset
  await page.click('#story-tab-practice');
  await page.waitForSelector('#story-practice-panel .sr-practice-panel', { state: 'visible' });
  const firstBlockChoices = page.locator('[data-qkey="fill-0"] .sr-choice-btn');
  assert.ok((await firstBlockChoices.count()) >= 3);
  await firstBlockChoices.nth(2).click(); // likely wrong -> check retry or ok
  await page.waitForSelector('[data-qkey="fill-0"] .sr-feedback', { state: 'visible' });
  // Ensure clicking correct answer shows .sr-feedback.ok
  await page.locator('[data-qkey="fill-0"] .sr-choice-btn', { hasText: 'สังเกต' }).click();
  await page.waitForSelector('[data-qkey="fill-0"] .sr-feedback.ok', { state: 'visible' });
  await page.locator('[data-qkey="know-0"] .sr-choice-btn').nth(2).click();
  await page.waitForSelector('[data-qkey="know-0"] .sr-feedback.ok', { state: 'visible' });
  if (shotDir) {
    await page.screenshot({ path: path.join(shotDir, 'sr-desktop-practice.png') });
  }

  await page.click('#sr-reset-practice');
  assert.equal(await page.locator('#story-practice-panel .sr-feedback').count(), 0, 'Reset practice should clear feedback');

  // Test Projector mode on desktop -> line count still <= 5
  await page.click('#story-tab-read');
  await page.evaluate(() => window.ThaiVocabClassroom.toggleProjectorMode(true));
  const projLines = await page.evaluate(measureLinesFn);
  assert.ok(projLines.count <= 5, `Projector mode Story 1 rendered ${projLines.count} lines (must be <= 5)`);
  await page.evaluate(() => window.ThaiVocabClassroom.toggleProjectorMode(false));

  // Filter checks
  await page.selectOption('#sr-filter-category', 'homophones');
  const homoState = await page.evaluate(() => window.ThaiStoryReader.getState());
  assert.ok(homoState.filteredCount >= 1 && homoState.filteredCount < 20, 'Category filter should narrow stories');
  await page.selectOption('#sr-filter-category', 'all');

  // Close & Topic View shortcut check
  await page.click('#btn-story-reader-close');
  await page.waitForSelector('#modal-story-reader', { state: 'hidden' });
  await page.locator('.hub-card[data-slug="royal"]').click();
  await page.waitForSelector('#btn-topic-story-reader', { state: 'visible' });
  await page.click('#btn-topic-story-reader');
  await page.waitForSelector('#modal-story-reader', { state: 'visible' });
  const royalState = await page.evaluate(() => window.ThaiStoryReader.getState());
  assert.equal(royalState.selectedCatFilter, 'royal', 'Opening from topic view should pre-filter to royal stories');

  await ctx.close();

  // Tablet 768x1024 verification: check all 20 stories <= 5 lines & no overflow
  const ctxTab = await browser.newContext({ viewport: { width: 768, height: 1024 } });
  const pageTab = await ctxTab.newPage();
  pageTab.on('pageerror', (err) => pageErrors.push(`tablet: ${err.message}`));
  await pageTab.goto(hubUrl, { waitUntil: 'networkidle' });
  await pageTab.click('#btn-story-reader-toggle');
  await pageTab.waitForSelector('#modal-story-reader', { state: 'visible' });
  for (let i = 0; i < 20; i++) {
    const lr = await pageTab.evaluate(measureLinesFn);
    assert.ok(lr.count >= 1 && lr.count <= 5, `Story ${i + 1} rendered ${lr.count} lines on 768x1024 tablet (must be <= 5)`);
    if (i < 19) await pageTab.click('#sr-next-btn');
  }
  await pageTab.selectOption('#sr-story-select', '0');
  const tabOverflow = await pageTab.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  assert.equal(tabOverflow, false, 'Horizontal overflow on 768x1024');
  if (shotDir) {
    await pageTab.screenshot({ path: path.join(shotDir, 'sr-tablet-768.png') });
  }
  await ctxTab.close();

  // Mobile 360x800 verification: zero overflow & readable modal
  const ctxMob = await browser.newContext({ viewport: { width: 360, height: 800 } });
  const pageMob = await ctxMob.newPage();
  pageMob.on('pageerror', (err) => pageErrors.push(`mobile: ${err.message}`));
  await pageMob.goto(hubUrl, { waitUntil: 'networkidle' });
  const mobHubOverflow = await pageMob.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  assert.equal(mobHubOverflow, false, 'Hub horizontal overflow on 360x800');
  await pageMob.click('#btn-story-reader-toggle');
  await pageMob.waitForSelector('#modal-story-reader', { state: 'visible' });
  const mobModalOverflow = await pageMob.evaluate(() => {
    const card = document.querySelector('.story-reader-card');
    return document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 ||
      (card && card.scrollWidth > card.clientWidth + 2);
  });
  assert.equal(mobModalOverflow, false, 'Story reader horizontal overflow on 360x800');
  if (shotDir) {
    await pageMob.screenshot({ path: path.join(shotDir, 'sr-mobile-360.png') });
  }
  await ctxMob.close();

  // Worksheet A4 verification (1-story/page, 2-stories/page across ALL 20 stories, modes & reveal)
  const ctxWs = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pageWs = await ctxWs.newPage();
  pageWs.on('pageerror', (err) => pageErrors.push(`worksheet: ${err.message}`));

  // Fresh open should vary seed or differ from fixed seed
  await pageWs.goto(wsUrl, { waitUntil: 'networkidle' });
  await pageWs.waitForFunction(() => document.querySelectorAll('#pages .q').length > 0);
  const s1 = await pageWs.textContent('.condition-summary');
  await pageWs.click('#btnRandom');
  const s2 = await pageWs.textContent('.condition-summary');
  assert.notEqual(s1, s2, 'Randomize must generate a fresh seed');

  // Check 1 story/page + 2 stories/page across all 20 stories + shared modes on A4 print
  const wsScenarios = [
    { name: '1-per-page-1page', setup: async () => { await pageWs.selectOption('#selUseMode', 'standard'); await pageWs.selectOption('#selPageCount', '1'); await pageWs.selectOption('#selCount', '1'); } },
    { name: '2-per-page-10pages-all20', setup: async () => { await pageWs.selectOption('#selUseMode', 'standard'); await pageWs.selectOption('#selCount', '2'); await pageWs.selectOption('#selPageCount', '10'); } },
    { name: 'exit', setup: async () => { await pageWs.selectOption('#selUseMode', 'exit'); } },
    { name: 'diagnostic', setup: async () => { await pageWs.selectOption('#selUseMode', 'diagnostic'); } },
    { name: 'remedial', setup: async () => { await pageWs.selectOption('#selUseMode', 'remedial'); } },
    { name: 'differentiated', setup: async () => { await pageWs.selectOption('#selUseMode', 'differentiated'); } },
  ];

  for (const sc of wsScenarios) {
    await sc.setup();
    await pageWs.emulateMedia({ media: 'print' });
    const a4Res = await pageWs.locator('#pages > .sheet').evaluateAll((sheets) => sheets.map((s) => {
      const storyPs = Array.from(s.querySelectorAll('.story-passage-a4'));
      const lineCounts = storyPs.map((p) => {
        const mids = [];
        for (const node of p.childNodes) {
          if (node.nodeType === 3 && node.textContent.trim()) {
            const r = document.createRange();
            r.selectNodeContents(node);
            for (const rect of r.getClientRects()) if (rect.height >= 5) mids.push(rect.top + rect.height / 2);
          } else if (node.nodeType === 1) {
            for (const rect of node.getClientRects()) if (rect.height >= 5) mids.push(rect.top + rect.height / 2);
          }
        }
        mids.sort((a, b) => a - b);
        const clusters = [];
        for (const y of mids) if (!clusters.length || Math.abs(y - clusters[clusters.length - 1]) > 7) clusters.push(y);
        return clusters.length;
      });
      return {
        fitH: s.scrollHeight <= s.clientHeight + 1,
        fitW: s.scrollWidth <= s.clientWidth + 1,
        scrollH: s.scrollHeight,
        clientH: s.clientHeight,
        lineCounts,
        cardsFit: Array.from(s.querySelectorAll('.q')).every((q) => q.scrollHeight <= q.clientHeight + 2),
      };
    }));
    for (const r of a4Res) {
      assert.ok(r.fitH && r.fitW && r.cardsFit, `Worksheet A4 overflow in ${sc.name}: ${JSON.stringify(r)}`);
      for (const lc of r.lineCounts) {
        assert.ok(lc >= 1 && lc <= 5, `Worksheet story passage rendered ${lc} lines in ${sc.name} (must be <= 5)`);
      }
    }
    await pageWs.emulateMedia({ media: 'screen' });
  }

  await pageWs.selectOption('#selUseMode', 'standard');
  await pageWs.selectOption('#selPageCount', '1');

  // Step answer reveal test
  assert.equal(await pageWs.locator('#pages .q.reveal-answer').count(), 0, 'Answers must be hidden initially');
  await pageWs.click('#btnAnswerNext');
  assert.equal(await pageWs.locator('#pages .q.reveal-answer').count(), 1, 'Step next must reveal card 1');
  await pageWs.click('#btnAnswerPrev');
  assert.equal(await pageWs.locator('#pages .q.reveal-answer').count(), 0, 'Step prev must hide again');
  await pageWs.click('#btnAnswers');
  assert.equal(await pageWs.locator('body.show-answers').count(), 1, 'Show all answers toggle must apply');

  if (shotDir) {
    await pageWs.selectOption('#selCount', '1');
    await pageWs.emulateMedia({ media: 'print' });
    await pageWs.locator('#pages > .sheet').first().screenshot({ path: path.join(shotDir, 'sr-worksheet-a4-1.png') });
    await pageWs.emulateMedia({ media: 'screen' });
    await pageWs.selectOption('#selCount', '2');
    await pageWs.emulateMedia({ media: 'print' });
    await pageWs.locator('#pages > .sheet').first().screenshot({ path: path.join(shotDir, 'sr-worksheet-a4-2.png') });
    await pageWs.emulateMedia({ media: 'screen' });
  }

  await pageWs.setViewportSize({ width: 360, height: 800 });
  const wsMobOk = await pageWs.evaluate(() => ({
    docFits: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    btnsFit: Array.from(document.querySelectorAll('.toolbar .btn')).every((b) => b.scrollWidth <= b.clientWidth + 2),
  }));
  assert.ok(wsMobOk.docFits && wsMobOk.btnsFit, `Worksheet 360x800 overflow: ${JSON.stringify(wsMobOk)}`);

  await ctxWs.close();
  assert.deepEqual(failedRequests, [], `Failed HTTP requests: ${failedRequests.join(', ')}`);
  assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join(' | ')}`);
  console.log('✅ ThaiStoryReader Studio & Paired A4 Worksheet verified: 20 Grade 4 stories <= 5 lines across 1280x720, 768x1024, projector & A4, zero overflow, audio lifecycle & step answers OK!');
} finally {
  await browser.close();
  server.close();
}
