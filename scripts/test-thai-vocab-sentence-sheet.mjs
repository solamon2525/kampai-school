import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const PUBLIC_DIR = path.resolve(ROOT, 'public');

// ─── Part 1: Unit Tests ──────────────────────────────────────────────────────
const ctx = { window: {}, Intl };
vm.runInNewContext(fs.readFileSync(path.join(PUBLIC_DIR, 'games/thai/thai-vocab-hub/data.js'), 'utf8'), ctx);
vm.runInNewContext(fs.readFileSync(path.join(PUBLIC_DIR, 'games/thai/thai-vocab-hub/vocab-sheet-100.js'), 'utf8'), ctx);
ctx.window.ThaiVocabSheet100 = ctx.window.ThaiVocabSheet100;
vm.runInNewContext(fs.readFileSync(path.join(PUBLIC_DIR, 'games/thai/thai-vocab-hub/sentence-sheet.js'), 'utf8'), ctx);

const api = ctx.window.ThaiSentenceSheet;
assert.ok(api, 'ThaiSentenceSheet must be defined on window');
assert.ok(Array.isArray(api.STORY_THEMES) && api.STORY_THEMES.length >= 6, 'Must provide >= 6 coherent story themes');

for (const theme of api.STORY_THEMES) {
  assert.ok(theme.words.length >= 20, `Theme "${theme.id}" must have >= 20 words`);
  const seen = new Set();
  for (const w of theme.words) {
    assert.ok(!seen.has(w.word), `Duplicate word "${w.word}" in theme "${theme.id}"`);
    seen.add(w.word);
    assert.ok(w.reading && w.meaning && w.pos, `Theme "${theme.id}" word "${w.word}" must have reading, meaning, pos`);
  }
}

for (const count of [8, 10, 12]) {
  const picked = api.pickSentenceWords({ source: 'theme', themeId: 'school', count, seed: 42 });
  assert.equal(picked.words.length, count, `pickSentenceWords must return ${count} words`);
  const th = new Intl.Collator('th');
  for (let i = 1; i < picked.words.length; i++) {
    assert.ok(th.compare(picked.words[i - 1].word, picked.words[i].word) <= 0, 'Picked words must be sorted ก-ฮ');
  }
}

const customPicked = api.pickSentenceWords({
  source: 'custom',
  customWordsText: 'นักเรียน, ห้องสมุด\nอ่าน, เขียน, เพื่อน',
  count: 10,
});
assert.equal(customPicked.words.length, 5, 'Custom words parser must handle commas and newlines');

const catPicked = api.pickSentenceWords({ source: 'category', categorySlug: 'misspelled', count: 10, seed: 77 });
assert.equal(catPicked.words.length, 10, 'Category source must return 10 concise words');

const docHtml = api.renderSentenceSheetDocument({
  words: customPicked.words,
  sourceLabel: 'ทดสอบ <script>alert(1)</script>',
  count: 5,
  showMidline: true,
  lineCount: 15,
  showSyllables: true,
  highlightIrregular: true,
  includeTeacherKey: true,
});
assert.ok(!docHtml.includes('<script>alert(1)</script>'), 'Must sanitize sourceLabel against XSS');
assert.ok(docHtml.includes('ส่วนที่ 1 : คำบังคับ'), 'Must include Part 1 header');
assert.ok(docHtml.includes('ส่วนที่ 2 : คัดลายมือและแต่งเรื่องจากคำบังคับข้างต้น'), 'Must include Part 2 header');
assert.ok(docHtml.includes('ชื่อ–นามสกุล'), 'Must include student name field');
assert.ok(docHtml.includes('ชื่อเรื่อง'), 'Must include story title field');
assert.equal((docHtml.match(/class="writing-line-row"/g) || []).length, 15, 'Must render 15 continuous writing lines');
assert.ok(docHtml.includes('story-teacher-sheet'), 'Must include teacher guide page when enabled');

console.log('✅ Sentence sheet unit tests passed!');

// ─── Part 2: Browser E2E & A4 Layout Tests ───────────────────────────────────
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
  // Desktop 1280x720 + A4 Preview
  const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await desktopCtx.newPage();
  page.on('pageerror', (err) => pageErrors.push(`desktop: ${err.message}`));

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.ThaiVocabWorksheet && !!window.ThaiSentenceSheet);

  await page.click('button:has-text("พิมพ์ใบงาน A4")');
  await page.waitForSelector('#tvh-worksheet-modal', { state: 'visible' });
  await page.selectOption('#ws-type', 'sentence-writing');
  await page.waitForSelector('#ws-sentence-panel', { state: 'visible' });

  const modalOverflowDesktop = await page.locator('#tvh-worksheet-modal .tvh-modal-card').evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  assert.equal(modalOverflowDesktop, false, 'Modal must have no horizontal overflow on desktop');

  const [popup] = await Promise.all([
    desktopCtx.waitForEvent('page'),
    page.click('button:has-text("เปิดหน้าพิมพ์ / Export PDF")'),
  ]);
  popup.on('pageerror', (err) => pageErrors.push(`popup: ${err.message}`));
  await popup.waitForFunction(
    () => document.querySelectorAll('.story-student-sheet .sw-word-cell').length === 10 && typeof window.__rerollSentence === 'function'
  );

  // Verify Part 2 has 15 lines with visible midline guides
  assert.equal(await popup.locator('.story-student-sheet .writing-line-row').count(), 15, 'Default sheet must have 15 continuous lines');
  const midDisplay = await popup.locator('.story-student-sheet .midline-guide').first().evaluate((el) => getComputedStyle(el).display);
  assert.notEqual(midDisplay, 'none', 'Midline guide must be visible by default');

  // Toggle midline OFF -> verify hidden
  await popup.click('#btn-toggle-midline');
  const midDisplayOff = await popup.locator('.story-student-sheet .midline-guide').first().evaluate((el) => getComputedStyle(el).display);
  assert.equal(midDisplayOff, 'none', 'Midline guide must hide when toggled off');
  await popup.click('#btn-toggle-midline');

  // Toggle line density 15 -> 12
  await popup.click('#btn-toggle-line-density');
  await popup.waitForFunction(() => document.querySelectorAll('.story-student-sheet .writing-line-row').length === 12);
  await popup.click('#btn-toggle-line-density');
  await popup.waitForFunction(() => document.querySelectorAll('.story-student-sheet .writing-line-row').length === 15);

  // Change word count 10 -> 12
  await popup.selectOption('#sel-count-sentence', '12');
  await popup.waitForFunction(() => document.querySelectorAll('.story-student-sheet .sw-word-cell').length === 12);

  // Check A4 1-page fit
  const metrics = await popup.locator('.story-student-sheet').first().evaluate((el) => ({
    sh: el.scrollHeight,
    ch: el.clientHeight,
    sw: el.scrollWidth,
    cw: el.clientWidth,
  }));
  assert.ok(metrics.sh <= metrics.ch + 2, `Sentence A4 sheet must fit 1 page (scrollH=${metrics.sh}, clientH=${metrics.ch})`);
  assert.ok(metrics.sw <= metrics.cw + 1, `Sentence A4 sheet must not overflow horizontally (scrollW=${metrics.sw}, clientW=${metrics.cw})`);

  // Optional screenshot capture when --screenshot is passed
  if (process.argv.includes('--screenshot')) {
    const outPath = 'C:/Users/Administrator/.gemini/antigravity/brain/b0d1a15a-6903-4807-8001-174cd75c77ee/scratch/sentence-sheet-a4.png';
    await popup.locator('.story-student-sheet').first().screenshot({ path: outPath });
    console.log('Saved screenshot:', outPath);
  }

  await desktopCtx.close();

  // Mobile 360x800 modal check
  const mobileCtx = await browser.newContext({ viewport: { width: 360, height: 800 } });
  const mPage = await mobileCtx.newPage();
  mPage.on('pageerror', (err) => pageErrors.push(`mobile: ${err.message}`));
  await mPage.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await mPage.waitForFunction(() => !!window.ThaiVocabWorksheet && !!window.ThaiSentenceSheet);
  await mPage.click('button:has-text("พิมพ์ใบงาน A4")');
  await mPage.waitForSelector('#tvh-worksheet-modal', { state: 'visible' });
  await mPage.selectOption('#ws-type', 'sentence-writing');
  await mPage.waitForSelector('#ws-sentence-panel', { state: 'visible' });
  const mobileOverflow = await mPage.locator('#tvh-worksheet-modal .tvh-modal-card').evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  assert.equal(mobileOverflow, false, 'Mobile modal must have zero horizontal overflow');
  await mobileCtx.close();

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
  console.log(`✅ Sentence sheet E2E & A4 layout tests passed! (A4 sheet: ${metrics.cw}x${metrics.ch}px)`);
} finally {
  await browser.close();
  server.close();
}
