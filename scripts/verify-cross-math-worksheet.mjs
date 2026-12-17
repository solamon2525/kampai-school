#!/usr/bin/env node
import http from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';

const publicRoot = path.resolve('public');
const targetPath = '/games/math/cross-math-worksheet.html';
const screenshotArg = process.argv.find((a) => a.startsWith('--screenshots='));
const screenshotDir = screenshotArg ? path.resolve(screenshotArg.slice('--screenshots='.length)) : '';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

const failures = [];
let checksPassed = 0;

function check(cond, msg) {
  if (cond) {
    checksPassed += 1;
  } else {
    failures.push(msg);
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const filePath = path.resolve(publicRoot, `.${pathname}`);
    if (!filePath.startsWith(publicRoot)) throw new Error('invalid path');
    const body = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const origin = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ headless: true });

async function setupRoutes(page) {
  await page.route('https://**', async (route) => {
    const url = route.request().url();
    if (url.includes('/rest/v1/staff')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ name: 'นายณัฐพงศ์ สิงห์ชมภู', position: 'ครูผู้ช่วย', staff_type: 'teacher' }]),
      });
    }
    if (url.includes('/rest/v1/worksheet_sets')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    }
    return route.fulfill({ status: 204, body: '' });
  });
}

async function checkSheetMetrics(page, label, media) {
  await page.emulateMedia({ media });
  await page.waitForTimeout(80);
  const metrics = await page.evaluate(() => {
    const sheets = Array.from(document.querySelectorAll('#pages > .sheet'));
    return sheets.map((s, idx) => {
      const rect = s.getBoundingClientRect();
      const foot = s.querySelector('.sheet-foot');
      const footRect = foot ? foot.getBoundingClientRect() : null;
      const badge = s.querySelector('.page-badge');
      const isSpecial = s.classList.contains('cover-sheet') || s.classList.contains('teacher-key-sheet');
      return {
        idx,
        isSpecial,
        scrollH: s.scrollHeight,
        clientH: s.clientHeight,
        scrollW: s.scrollWidth,
        clientW: s.clientWidth,
        sheetBottom: rect.bottom,
        footBottom: footRect ? footRect.bottom : null,
        hasBadge: Boolean(badge && badge.textContent.trim()),
      };
    });
  });

  check(metrics.length > 0, `${label} (${media}): rendered at least 1 sheet`);
  for (const m of metrics) {
    check(m.scrollH <= m.clientH + 1.5, `${label} (${media}) sheet #${m.idx + 1} vertical overflow: ${m.scrollH} > ${m.clientH}`);
    check(m.scrollW <= m.clientW + 1.5, `${label} (${media}) sheet #${m.idx + 1} horizontal overflow: ${m.scrollW} > ${m.clientW}`);
    if (m.footBottom != null) {
      check(m.footBottom <= m.sheetBottom + 1, `${label} (${media}) sheet #${m.idx + 1} footer clipped: ${m.footBottom.toFixed(1)} > ${m.sheetBottom.toFixed(1)}`);
    }
    if (!m.isSpecial) {
      check(m.hasBadge, `${label} (${media}) sheet #${m.idx + 1} missing .page-badge`);
    }
  }
  if (media !== 'screen') {
    await page.emulateMedia({ media: 'screen' });
  }
}

try {
  if (screenshotDir) {
    await mkdir(screenshotDir, { recursive: true });
  }

  const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await setupRoutes(page);

  // 1. Fresh-open seed check (no ?seed= written to URL)
  await page.goto(`${origin}${targetPath}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.cm-grid');
  await page.waitForTimeout(200);
  const freshState = await page.evaluate(() => ({
    search: window.location.search,
    cells: document.querySelectorAll('.cm-cell').length,
    blanks: document.querySelectorAll('.cm-cell-blank').length,
    revealed: document.querySelectorAll('.cm-cell-blank.cm-revealed').length,
    qrLoaded: Array.from(document.querySelectorAll('.qr-box img.qr-img')).every((img) => img.complete && img.naturalWidth > 0) && document.querySelectorAll('.qr-box img.qr-img').length >= 1,
  }));
  check(!freshState.search.includes('seed='), `Fresh open must not pollute URL with ?seed=, got "${freshState.search}"`);
  check(freshState.cells > 40 && freshState.blanks >= 8, `Fresh open must render full 11x11 puzzle (cells=${freshState.cells}, blanks=${freshState.blanks})`);
  check(freshState.revealed === 0, `Answers must be hidden by default (got ${freshState.revealed})`);
  check(freshState.qrLoaded, 'Offline QR code image (.qr-box img.qr-img) must render with naturalWidth > 0');

  // 2. Deterministic ?seed=20261217 & Randomize URL reset
  await page.goto(`${origin}${targetPath}?seed=20261217`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.cm-grid');
  await page.waitForTimeout(200);
  const canon1 = await page.locator('article.q').first().getAttribute('data-canonical');

  if (screenshotDir) {
    await page.screenshot({ path: path.join(screenshotDir, 'cm-desktop-11x11.png'), fullPage: false });
  }

  await page.goto(`${origin}${targetPath}?seed=20261217`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.cm-grid');
  await page.waitForTimeout(150);
  const canon2 = await page.locator('article.q').first().getAttribute('data-canonical');
  check(canon1 && canon1 === canon2, 'Same ?seed= must produce identical canonical grid');

  await page.click('#btnRandom');
  await page.waitForTimeout(150);
  const afterRandom = await page.evaluate(() => ({
    search: window.location.search,
    canon: document.querySelector('article.q')?.getAttribute('data-canonical') || '',
  }));
  check(!afterRandom.search.includes('seed='), `Randomize must clear ?seed= from URL, got "${afterRandom.search}"`);
  check(afterRandom.canon !== canon1, 'Randomize must produce a new puzzle');

  // Re-open deterministic seed for thorough reveal, play & print checks
  await page.goto(`${origin}${targetPath}?seed=20261217`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.cm-grid');
  await page.waitForTimeout(200);

  // 3. All 4 Grades & All 4 Topologies mathematical verification
  const gradeCases = [
    { grade: 'p12', expectedTopo: 'starter_5x5', expectedEq: 4, expectedBlocks: 0 },
    { grade: 'p3', expectedTopo: 'twin_7x7', expectedEq: 8, expectedBlocks: 1 },
    { grade: 'p4', expectedTopo: 'triple_9x9', expectedEq: 12, expectedBlocks: 2 },
    { grade: 'p56', expectedTopo: 'master_11x11', expectedEq: 20, expectedBlocks: 2 },
  ];
  for (const gc of gradeCases) {
    await page.selectOption('#selGrade', gc.grade);
    await page.selectOption('#selTopology', 'auto');
    await page.waitForTimeout(120);
    const res = await page.evaluate(() => {
      const data = window.CrossMathWorksheet.getPagesData();
      const pz = data[0].puzzles[0];
      const verify = window.CrossMathEngine.verifyPuzzle(pz);
      return {
        topo: pz.topologyId,
        eqCount: pz.equations.length,
        blocks: pz.cells.filter((c) => c.kind === 'block').length,
        ok: verify.ok,
        errors: verify.errors,
      };
    });
    check(res.topo === gc.expectedTopo, `Grade ${gc.grade} default topo expected ${gc.expectedTopo}, got ${res.topo}`);
    check(res.eqCount === gc.expectedEq, `Grade ${gc.grade} expected ${gc.expectedEq} eqs, got ${res.eqCount}`);
    check(res.blocks === gc.expectedBlocks, `Grade ${gc.grade} expected ${gc.expectedBlocks} blocks, got ${res.blocks}`);
    check(res.ok, `Grade ${gc.grade} verifyPuzzle failed: ${res.errors.join('; ')}`);
  }

  // 4. Step-by-Step Deductive Reveal + Zero A4 Height Shift
  await page.selectOption('#selGrade', 'p56');
  await page.waitForTimeout(120);
  const sheetHeightBefore = await page.locator('#pages > .sheet').first().evaluate((el) => el.getBoundingClientRect().height);

  for (let step = 1; step <= 3; step += 1) {
    await page.click('#btnAnswerNext');
    await page.waitForTimeout(60);
    const revCnt = await page.locator('.cm-cell-blank.cm-revealed').count();
    check(revCnt === step, `Step ${step}: expected ${step} revealed blanks, got ${revCnt}`);
  }
  const step3Info = await page.evaluate(() => ({
    barHidden: document.getElementById('stepExplainBar').hidden,
    badge: document.getElementById('stepExplainBadge').textContent,
    text: document.getElementById('stepExplainText').textContent,
    activeEqCount: document.querySelectorAll('.cm-eq-active').length,
    sheetHeightAfter: document.querySelector('#pages > .sheet').getBoundingClientRect().height,
  }));
  check(!step3Info.barHidden, 'Step 3: #stepExplainBar must be visible');
  check(step3Info.badge.includes('ขั้นที่ 3'), `Step 3 badge should mention ขั้นที่ 3, got "${step3Info.badge}"`);
  check(step3Info.text.includes('='), `Step 3 explanation should include equation "=", got "${step3Info.text}"`);
  check(step3Info.activeEqCount === 5, `Step 3 should highlight 5 active equation cells, got ${step3Info.activeEqCount}`);
  check(
    Math.abs(step3Info.sheetHeightAfter - sheetHeightBefore) < 0.5,
    `Step reveal shifted A4 height: before=${sheetHeightBefore}, after=${step3Info.sheetHeightAfter}`,
  );

  if (screenshotDir) {
    await page.screenshot({ path: path.join(screenshotDir, 'cm-step3-reveal.png'), fullPage: false });
  }

  // Keyboard ArrowLeft back to step 2
  await page.locator('h1').click();
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(60);
  check((await page.locator('.cm-cell-blank.cm-revealed').count()) === 2, 'ArrowLeft must step back from 3 to 2');

  // Toggle all answers on & capture A4 answer key screenshot
  await page.click('#btnAnswers');
  await page.waitForTimeout(100);
  const allRevCounts = await page.evaluate(() => ({
    totalBlanks: document.querySelectorAll('.cm-cell-blank').length,
    revealed: document.querySelectorAll('.cm-cell-blank.cm-revealed').length,
  }));
  check(allRevCounts.revealed === allRevCounts.totalBlanks, `Toggle all answers mismatch: ${allRevCounts.revealed}/${allRevCounts.totalBlanks}`);

  await checkSheetMetrics(page, '11x11 standard (answers ON)', 'screen');
  await checkSheetMetrics(page, '11x11 standard (answers ON)', 'print');
  if (screenshotDir) {
    await page.emulateMedia({ media: 'print' });
    await page.locator('#pages > .sheet').first().screenshot({ path: path.join(screenshotDir, 'cm-a4-11x11-answers.png') });
    await page.emulateMedia({ media: 'screen' });
  }

  // Toggle all answers OFF & capture blank A4 student screenshot
  await page.click('#btnAnswers');
  await page.waitForTimeout(100);
  check((await page.locator('.cm-cell-blank.cm-revealed').count()) === 0, 'Toggling all answers off must hide all blanks');

  await checkSheetMetrics(page, '11x11 standard (blank)', 'screen');
  await checkSheetMetrics(page, '11x11 standard (blank)', 'print');
  if (screenshotDir) {
    await page.emulateMedia({ media: 'print' });
    await page.locator('#pages > .sheet').first().screenshot({ path: path.join(screenshotDir, 'cm-a4-11x11-blank.png') });
    await page.emulateMedia({ media: 'screen' });
  }

  // 5. Interactive Student Play + Non-Spoiler Hint + Print Isolation
  await page.click('#btnHint');
  await page.waitForTimeout(80);
  const hintInfo = await page.evaluate(() => {
    const step1 = window.CrossMathWorksheet.getPagesData()[0].puzzles[0].solveSteps[0];
    return {
      step1Answer: String(step1.answer),
      step1CellId: step1.targetId,
      step2CellId: window.CrossMathWorksheet.getPagesData()[0].puzzles[0].solveSteps[1].targetId,
      hintEqCount: document.querySelectorAll('.cm-hint-eq').length,
      barText: document.getElementById('stepExplainText').textContent || '',
      barHidden: document.getElementById('stepExplainBar').hidden,
    };
  });
  check(!hintInfo.barHidden && hintInfo.hintEqCount === 5, `Hint must show bar and highlight 5 cells (got ${hintInfo.hintEqCount})`);
  check(hintInfo.barText.includes('□'), `Hint must show □ equation clue, got "${hintInfo.barText}"`);
  check(!hintInfo.barText.includes(`= ${hintInfo.step1Answer}`), `Hint must NOT leak answer "${hintInfo.step1Answer}" in "${hintInfo.barText}"`);

  // Type Step 1 right, Step 2 wrong, check answers
  await page.fill(`.cm-input[data-cell-id="${hintInfo.step1CellId}"]`, hintInfo.step1Answer);
  await page.fill(`.cm-input[data-cell-id="${hintInfo.step2CellId}"]`, '9999');
  await page.click('#btnCheckPlay');
  await page.waitForTimeout(80);
  const playCheck = await page.evaluate(({ id1, id2 }) => ({
    ok1: document.querySelector(`.cm-cell-blank[data-cell-id="${id1}"]`)?.classList.contains('cm-play-ok'),
    wrong2: document.querySelector(`.cm-cell-blank[data-cell-id="${id2}"]`)?.classList.contains('cm-play-wrong'),
  }), { id1: hintInfo.step1CellId, id2: hintInfo.step2CellId });
  check(playCheck.ok1, 'Correct student input must receive .cm-play-ok');
  check(playCheck.wrong2, 'Wrong student input must receive .cm-play-wrong');

  // Verify @media print hides student inputs and colored feedback
  await page.emulateMedia({ media: 'print' });
  const printInputHidden = await page.evaluate(() => {
    const inp = document.querySelector('.cm-input');
    return inp ? getComputedStyle(inp).display === 'none' : false;
  });
  check(printInputHidden, '@media print must hide .cm-input so typed drafts never print');
  await page.emulateMedia({ media: 'screen' });

  await page.click('#btnClearPlay');
  await page.waitForTimeout(60);
  const afterClear = await page.evaluate(() => ({
    nonEmpty: Array.from(document.querySelectorAll('.cm-input')).filter((i) => i.value !== '').length,
    marked: document.querySelectorAll('.cm-play-ok, .cm-play-wrong').length,
  }));
  check(afterClear.nonEmpty === 0 && afterClear.marked === 0, 'Clear play must reset inputs and marks');

  // 6. Multi-Page Continuous Numbering + 2-up (p12 5x5) + Differentiated A-B-C + Config Round-Trip
  await page.selectOption('#selPageCount', '2');
  await page.waitForTimeout(150);
  const multi2 = await page.evaluate(() => ({
    canons: Array.from(document.querySelectorAll('article.q')).map((el) => el.getAttribute('data-canonical')),
    badges: Array.from(document.querySelectorAll('.page-badge')).map((el) => el.textContent.trim()),
    qNums: Array.from(document.querySelectorAll('.q-num')).map((el) => el.textContent.trim()),
    printBtn: document.getElementById('btnPrint').textContent,
  }));
  check(new Set(multi2.canons).size === 2, '2 pages must generate 2 distinct puzzles');
  check(JSON.stringify(multi2.badges) === JSON.stringify(['หน้า 1 / 2', 'หน้า 2 / 2']), `Page badges mismatch: ${JSON.stringify(multi2.badges)}`);
  check(JSON.stringify(multi2.qNums) === JSON.stringify(['1', '2']), `Continuous q-num mismatch: ${JSON.stringify(multi2.qNums)}`);
  check(multi2.printBtn.includes('2 หน้า'), `Print button should show 2 หน้า, got "${multi2.printBtn}"`);

  // 2-up p12 5x5 across 2 pages -> q-num 1..4
  await page.selectOption('#selGrade', 'p12');
  await page.selectOption('#selTopology', 'starter_5x5');
  await page.selectOption('#selCount', '2');
  await page.waitForTimeout(150);
  const p12TwoUpNums = await page.evaluate(() => Array.from(document.querySelectorAll('.q-num')).map((el) => el.textContent.trim()));
  check(JSON.stringify(p12TwoUpNums) === JSON.stringify(['1', '2', '3', '4']), `2-up 2-page numbering mismatch: ${JSON.stringify(p12TwoUpNums)}`);
  await checkSheetMetrics(page, 'p12 5x5 2-up', 'screen');
  await checkSheetMetrics(page, 'p12 5x5 2-up', 'print');
  if (screenshotDir) {
    await page.emulateMedia({ media: 'print' });
    await page.locator('#pages > .sheet').first().screenshot({ path: path.join(screenshotDir, 'cm-a4-p12-2up.png') });
    await page.emulateMedia({ media: 'screen' });
  }

  // 7x7 2-up fit check
  await page.selectOption('#selGrade', 'p3');
  await page.selectOption('#selTopology', 'twin_7x7');
  await page.selectOption('#selPageCount', '1');
  await page.selectOption('#selCount', '2');
  await page.waitForTimeout(150);
  await checkSheetMetrics(page, 'p3 7x7 2-up', 'screen');
  await checkSheetMetrics(page, 'p3 7x7 2-up', 'print');

  // 7. All Teaching Modes & Booklet on dense 11x11
  await page.selectOption('#selGrade', 'p56');
  await page.selectOption('#selTopology', 'master_11x11');
  await page.selectOption('#selCount', '1');
  await page.selectOption('#selPageCount', '1');

  for (const mode of ['exit', 'diagnostic', 'remedial', 'differentiated']) {
    await page.selectOption('#selUseMode', mode);
    await page.waitForTimeout(180);
    await checkSheetMetrics(page, `11x11 mode=${mode}`, 'screen');
    await checkSheetMetrics(page, `11x11 mode=${mode}`, 'print');
    if (mode === 'differentiated') {
      const diffInfo = await page.evaluate(() => {
        const pages = window.CrossMathWorksheet.getPagesData();
        return {
          levels: pages.map((p) => p.blankLevel),
          blanks: pages.map((p) => p.puzzles[0].stats.blankCount),
          qNums: Array.from(document.querySelectorAll('.q-num')).map((el) => el.textContent.trim()),
        };
      });
      check(JSON.stringify(diffInfo.levels) === JSON.stringify(['easy', 'medium', 'hard']), `Differentiated levels mismatch: ${JSON.stringify(diffInfo.levels)}`);
      check(diffInfo.blanks[0] < diffInfo.blanks[1] && diffInfo.blanks[1] <= diffInfo.blanks[2], `Differentiated blanks should progress A<B<=C: ${JSON.stringify(diffInfo.blanks)}`);
      check(JSON.stringify(diffInfo.qNums) === JSON.stringify(['1', '1', '1']), `Differentiated auto numbering should restart per sheet: ${JSON.stringify(diffInfo.qNums)}`);
    }
  }

  // Return to standard & check booklet
  await page.selectOption('#selUseMode', 'standard');
  await page.selectOption('#selStyle', 'booklet');
  await page.selectOption('#selPageCount', '1');
  await page.waitForTimeout(150);
  await checkSheetMetrics(page, '11x11 booklet', 'screen');
  await checkSheetMetrics(page, '11x11 booklet', 'print');

  // Config round-trip test
  const cfgRoundTrip = await page.evaluate(() => {
    const sample = {
      grade: 'p4',
      topology: 'triple_9x9',
      opsMode: 'all4',
      blankLevel: 'hard',
      style: 'standard',
      pageCount: 2,
      count: 1,
      numberingMode: 'per_page',
      schoolName: 'โรงเรียนทดสอบ',
      teacherName: '',
      useMode: 'standard',
    };
    window.CrossMathWorksheet.applyConfig(sample);
    window.render();
    const readBack = window.CrossMathWorksheet.currentConfig();
    return { sample, readBack };
  });
  check(
    cfgRoundTrip.readBack.grade === 'p4'
      && cfgRoundTrip.readBack.topology === 'triple_9x9'
      && cfgRoundTrip.readBack.blankLevel === 'hard'
      && cfgRoundTrip.readBack.pageCount === 2
      && cfgRoundTrip.readBack.numberingMode === 'per_page',
    `Config round-trip mismatch: ${JSON.stringify(cfgRoundTrip.readBack)}`,
  );

  // 8. Responsive Viewports (1280x720 & 360x800)
  await page.selectOption('#selGrade', 'p56');
  await page.selectOption('#selTopology', 'master_11x11');
  await page.selectOption('#selPageCount', '1');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(120);
  const ov1280 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(ov1280 <= 1, `1280x720 horizontal overflow: +${ov1280}px`);

  await page.setViewportSize({ width: 360, height: 800 });
  await page.waitForTimeout(150);
  const ov360 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(ov360 <= 1, `360x800 horizontal overflow: +${ov360}px`);
  if (screenshotDir) {
    await page.screenshot({ path: path.join(screenshotDir, 'cm-mobile-360.png'), fullPage: false });
  }

  check(pageErrors.length === 0, `Uncaught page errors: ${pageErrors.join(' | ')}`);

  await context.close();
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(`❌ Cross-Math worksheet verification FAILED (${failures.length} failure(s), ${checksPassed} passed):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(`✅ Cross-Math worksheet verified (${checksPassed} checks passed, 0 failures)`);
