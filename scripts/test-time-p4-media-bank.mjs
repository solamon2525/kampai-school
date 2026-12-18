import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const HTML_PATH = path.join(PUBLIC_DIR, 'games', 'math', 'time-p4-media.html');

const htmlSource = fs.readFileSync(HTML_PATH, 'utf8');
assert.equal(htmlSource.includes('submitScore('), false, 'time-p4-media.html must not contain submitScore(');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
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
const baseUrl = `http://127.0.0.1:${port}/games/math/time-p4-media.html`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.TimeP4Core && typeof window.TimeP4Core.getPracticeBank === 'function'));

  const bank = await page.evaluate(() => window.TimeP4Core.getPracticeBank());

  assert.equal(bank.convert.length, 50, `Expected 50 convert questions, got ${bank.convert.length}`);
  assert.equal(bank.elapsed.length, 50, `Expected 50 elapsed questions, got ${bank.elapsed.length}`);
  assert.equal(bank.schedule.length, 50, `Expected 50 schedule questions, got ${bank.schedule.length}`);

  const allQuestions = [...bank.convert, ...bank.elapsed, ...bank.schedule];
  assert.equal(allQuestions.length, 150, 'Total questions must be 150');

  const idSet = new Set();
  const promptSet = new Set();

  for (const q of allQuestions) {
    assert.ok(q.id && typeof q.id === 'string', 'Question must have string id');
    assert.ok(['convert', 'elapsed', 'schedule'].includes(q.type), `Invalid type: ${q.type}`);
    assert.equal(idSet.has(q.id), false, `Duplicate id: ${q.id}`);
    idSet.add(q.id);

    assert.ok(q.prompt && typeof q.prompt === 'string', `${q.id}: missing prompt`);
    assert.equal(promptSet.has(q.prompt), false, `Duplicate prompt in ${q.id}: ${q.prompt}`);
    promptSet.add(q.prompt);

    assert.ok(q.visual && typeof q.visual === 'string', `${q.id}: missing visual`);
    assert.ok(q.hint && typeof q.hint === 'string', `${q.id}: missing hint`);
    assert.ok(q.explanation && typeof q.explanation === 'string', `${q.id}: missing explanation`);
    assert.ok(q.speakText && typeof q.speakText === 'string', `${q.id}: missing speakText`);

    assert.ok(Array.isArray(q.choices) && q.choices.length === 4, `${q.id}: must have 4 choices`);
    const choiceTexts = new Set();
    let okCount = 0;
    for (const c of q.choices) {
      assert.ok(c.text && typeof c.text === 'string', `${q.id}: choice missing text`);
      assert.equal(choiceTexts.has(c.text), false, `${q.id}: duplicate choice text "${c.text}"`);
      choiceTexts.add(c.text);
      if (c.ok === true) {
        okCount += 1;
      } else {
        assert.equal(c.ok, false, `${q.id}: choice ok must be boolean`);
        assert.ok(c.why && typeof c.why === 'string', `${q.id}: wrong choice missing why`);
      }
    }
    assert.equal(okCount, 1, `${q.id}: must have exactly 1 ok=true choice, got ${okCount}`);
  }

  // Verify solo completion exhaustion & restart banner in convert filter
  await page.click('#tabPractice');
  await page.click('[data-practice-type="convert"]');
  const initialPill = await page.textContent('#practiceDonePill');
  assert.ok(initialPill && initialPill.includes('เหลือ 50 / 50 ข้อ (ตอบแล้ว 0 ข้อ)'), `Unexpected pill: ${initialPill}`);

  for (let i = 0; i < 50; i += 1) {
    await page.click('#practiceChoices [data-choice-orig="0"]');
    if (i < 49) {
      await page.click('#btnNextPractice');
    } else {
      await page.click('#btnNextPractice');
    }
  }

  const bannerVisible = await page.isVisible('#practiceCompleteBanner');
  assert.equal(bannerVisible, true, 'Celebratory banner must be visible after all 50 convert questions are solved');
  const exhaustedPill = await page.textContent('#practiceDonePill');
  assert.ok(exhaustedPill && exhaustedPill.includes('เหลือ 0 / 50 ข้อ (ตอบแล้ว 50 ข้อ)'), `Unexpected exhausted pill: ${exhaustedPill}`);

  await page.click('#btnRestartRound');
  assert.equal(await page.isVisible('#practiceCompleteBanner'), false, 'Celebratory banner must hide after restart');
  const resetPill = await page.textContent('#practiceDonePill');
  assert.ok(resetPill && resetPill.includes('เหลือ 50 / 50 ข้อ (ตอบแล้ว 0 ข้อ)'), `Unexpected reset pill: ${resetPill}`);

  assert.deepEqual(pageErrors, [], `Expected 0 pageerrors, got: ${pageErrors.join('; ')}`);
  console.log('ALL TIME-P4-MEDIA BANK & EXCLUSION TESTS PASSED (150 unique questions + exhaustion/restart)');
} finally {
  await browser.close();
  server.close();
}
