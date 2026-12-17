import http from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';

const publicRoot = path.resolve('public');
const gamesRoot = path.join(publicRoot, 'games');
const errors = [];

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

function check(cond, msg) {
  if (!cond) errors.push(msg);
}

async function collectWorksheets(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectWorksheets(fullPath));
    } else if (entry.name.endsWith('worksheet.html')) {
      files.push(fullPath);
    }
  }
  return files.sort();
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
    return route.fulfill({ status: 204, body: '' });
  });
}

async function inspectAllWorksheets() {
  const files = await collectWorksheets(gamesRoot);
  console.log(`Auditing ${files.length} worksheets in Chromium...`);

  const concurrency = 4;
  let index = 0;

  async function worker() {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    await setupRoutes(page);

    while (index < files.length) {
      const file = files[index++];
      const rel = path.relative(publicRoot, file).replaceAll('\\', '/');
      const url = `${origin}/${rel}?seed=123456`;
      const pageErrors = [];
      const onError = (err) => pageErrors.push(err.message);
      page.on('pageerror', onError);

      try {
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(
          () => document.querySelectorAll('#pages > .sheet:not(.cover-sheet)').length > 0 && Boolean(document.getElementById('selNumbering')),
          { timeout: 10000 },
        );

        const targetPages = await page.evaluate(() => {
          const sel = document.getElementById('selPageCount');
          if (!sel) return null;
          const hasTwo = Array.from(sel.options).some((o) => o.value === '2');
          return hasTwo ? '2' : null;
        });

        if (targetPages === '2') {
          await page.selectOption('#selPageCount', '2');
          await page.waitForFunction(
            () => document.querySelectorAll('#pages > .sheet:not(.cover-sheet)').length >= 2,
            { timeout: 8000 },
          );
        }

        // Wait one microtask/frame for MutationObserver if triggered asynchronously
        await page.waitForFunction(
          () => {
            const sheets = Array.from(document.querySelectorAll('#pages > .sheet:not(.cover-sheet):not(.teacher-key-sheet)'));
            return sheets.length >= 2 && sheets.every((s) => s.querySelector('.page-badge'));
          },
          { timeout: 5000 },
        );

        for (const media of ['screen', 'print']) {
          await page.emulateMedia({ media });
          const metrics = await page.evaluate(() => {
            const sheets = Array.from(document.querySelectorAll('#pages > .sheet:not(.cover-sheet):not(.teacher-key-sheet)'));
            const qNumbers = [];
            const sheetReports = sheets.map((s, sIdx) => {
              const sr = s.getBoundingClientRect();
              const badge = s.querySelector('.page-badge');
              const badgeText = badge ? badge.textContent.trim() : '';
              const foot = s.querySelector('.sheet-foot, .sheet-footer, .footer');
              const fr = foot ? foot.getBoundingClientRect() : null;
              const qNums = Array.from(s.querySelectorAll('.q .q-num'));

              const qNumIssues = [];
              qNums.forEach((qn) => {
                const nText = qn.textContent.trim();
                const val = Number(nText);
                qNumbers.push(Number.isFinite(val) ? val : nText);
                if (qn.scrollWidth > qn.clientWidth + 2) {
                  qNumIssues.push(`clip:${nText}(${qn.scrollWidth}>${qn.clientWidth})`);
                }
                if (getComputedStyle(qn).position === 'absolute') {
                  const qr = qn.getBoundingClientRect();
                  const card = qn.closest('.q');
                  if (card && !card.classList.contains('word-card')) {
                    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
                    let node;
                    while ((node = walker.nextNode())) {
                      if (!node.nodeValue || !node.nodeValue.trim()) continue;
                      const parentEl = node.parentElement;
                      if (!parentEl || parentEl.closest('.q-num, .q-rating, .ta, .reveal-ans')) continue;
                      const ps = getComputedStyle(parentEl);
                      if (ps.display === 'none' || ps.visibility === 'hidden' || ps.opacity === '0' || ps.color === 'rgba(0, 0, 0, 0)') continue;
                      const range = document.createRange();
                      range.selectNodeContents(node);
                      const tr = range.getBoundingClientRect();
                      if (tr.width > 0 && tr.height > 0 && tr.top < qr.bottom - 1.5 && tr.bottom > qr.top + 1.5 && tr.left < qr.right - 1 && tr.right > qr.left + 1) {
                        qNumIssues.push(`overlap:${nText}(qnR=${qr.right.toFixed(1)},txtL=${tr.left.toFixed(1)})`);
                        break;
                      }
                    }
                  }
                }
              });

              return {
                idx: sIdx + 1,
                expectedBadge: `หน้า ${sIdx + 1} / ${sheets.length}`,
                badgeText,
                fitH: s.scrollHeight <= s.clientHeight + 1.5,
                fitW: s.scrollWidth <= s.clientWidth + 1.5,
                scrollH: s.scrollHeight,
                clientH: s.clientHeight,
                footOk: Boolean(foot && fr && fr.bottom <= sr.bottom + 0.5 && foot.scrollHeight <= foot.clientHeight + 1),
                qNumIssues,
              };
            });

            const expectedSeq = Array.from({ length: qNumbers.length }, (_, i) => i + 1);
            return {
              sheetCount: sheets.length,
              qCount: qNumbers.length,
              seqOk: JSON.stringify(qNumbers) === JSON.stringify(expectedSeq),
              qNumbers,
              sheetReports,
            };
          });

          if (media === 'print') {
            check(metrics.sheetCount >= 2, `${rel}: ต้องสร้างได้อย่างน้อย 2 แผ่น (ได้ ${metrics.sheetCount})`);
            check(metrics.seqOk, `${rel}: เลขข้อต้องรันต่อเนื่อง 1..${metrics.qCount} (ได้ ${JSON.stringify(metrics.qNumbers)})`);
          }
          for (const rep of metrics.sheetReports) {
            check(rep.badgeText === rep.expectedBadge, `${rel} (${media}) แผ่น ${rep.idx}: ป้ายเลขหน้าต้องเป็น "${rep.expectedBadge}" (ได้ "${rep.badgeText}")`);
            check(rep.qNumIssues.length === 0, `${rel} (${media}) แผ่น ${rep.idx}: พบปัญหา .q-num ${rep.qNumIssues.join(', ')}`);
            check(rep.footOk, `${rel} (${media}) แผ่น ${rep.idx}: footer โดนตัดขอบหรือหาย`);
            if (media === 'print') {
              check(rep.fitH && rep.fitW, `${rel} (print) แผ่น ${rep.idx}: ล้นหน้า A4 (H ${rep.scrollH}/${rep.clientH})`);
            }
          }
        }
        await page.emulateMedia({ media: 'screen' });
        check(pageErrors.length === 0, `${rel}: pageerror ${pageErrors.join(' | ')}`);
      } catch (err) {
        errors.push(`${rel}: exception ${err.message}`);
      } finally {
        page.off('pageerror', onError);
      }
    }

    await context.close();
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return files.length;
}

async function runDeepBehavioralMatrix() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  await setupRoutes(page);

  // A. Initial multi-page load without user change event (improper-to-mixed defaults to 3 pages)
  await page.goto(`${origin}/games/math/improper-to-mixed-worksheet.html?seed=424242`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('#pages > .sheet .page-badge').length === 3);
  const improperInit = await page.evaluate(() => ({
    badges: Array.from(document.querySelectorAll('#pages > .sheet .page-badge')).map((b) => b.textContent.trim()),
    qNums: Array.from(document.querySelectorAll('#pages .q .q-num')).map((n) => n.textContent.trim()),
  }));
  check(JSON.stringify(improperInit.badges) === JSON.stringify(['หน้า 1 / 3', 'หน้า 2 / 3', 'หน้า 3 / 3']), `improper-to-mixed เปิดหน้าแรก 3 หน้าต้องมีป้าย หน้า 1/3..3/3 (${JSON.stringify(improperInit.badges)})`);
  check(JSON.stringify(improperInit.qNums) === JSON.stringify(Array.from({ length: 24 }, (_, i) => String(i + 1))), `improper-to-mixed เปิดหน้าแรกต้องรันข้อ 1–24 ทันที`);

  // B. #selNumbering toggling (per_page / always_continuous / auto), differentiated (A-B-C), 10 pages (up to 1..100 3-digit)
  for (const rel of ['games/thai/fact-opinion-worksheet.html', 'games/math/add-sub-p4-worksheet.html', 'games/science/science-explorer-worksheet.html', 'games/tech/coding-social-worksheet.html']) {
    await page.goto(`${origin}/${rel}?seed=515151`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.getElementById('selNumbering')) && document.querySelectorAll('#pages .q').length > 0);
    const countPerPage = await page.evaluate(() => {
      const sc = document.getElementById('selCount');
      if (!sc) return document.querySelectorAll('#pages > .sheet:not(.cover-sheet) .q').length || 10;
      const hasTen = Array.from(sc.options).some((o) => o.value === '10');
      if (hasTen) sc.value = '10';
      return Number(sc.value) || 10;
    });
    await page.selectOption('#selPageCount', '10');
    await page.waitForFunction(() => document.querySelectorAll('#pages > .sheet:not(.cover-sheet)').length === 10);

    const expectedTotal = 10 * countPerPage;
    const expectedLastDigits = expectedTotal >= 100 ? '3' : '2';
    const tenPages = await page.evaluate(() => {
      const sheets = Array.from(document.querySelectorAll('#pages > .sheet:not(.cover-sheet)'));
      const last = sheets[sheets.length - 1];
      const qnLast = Array.from(last.querySelectorAll('.q .q-num')).at(-1);
      const cardLast = qnLast?.closest('.q');
      const qr = qnLast?.getBoundingClientRect();
      const sib = cardLast?.querySelector('.q-stem, .q-head, .sci-question, .code-question');
      const sr = sib?.getBoundingClientRect();
      return {
        qNums: Array.from(document.querySelectorAll('#pages .q .q-num')).map((n) => n.textContent.trim()),
        lastBadge: last.querySelector('.page-badge')?.textContent.trim(),
        digitsAttr: qnLast?.getAttribute('data-ws-digits'),
        clipLast: qnLast ? qnLast.scrollWidth > qnLast.clientWidth + 2 : true,
        clearLast: Boolean(qr && sr && (sr.left >= qr.right - 1.5 || sr.top >= qr.bottom - 1)),
      };
    });
    check(JSON.stringify(tenPages.qNums) === JSON.stringify(Array.from({ length: expectedTotal }, (_, i) => String(i + 1))), `${rel}: 10 หน้า × ${countPerPage} ข้อ ต้องรัน 1–${expectedTotal} ครบ`);
    check(tenPages.lastBadge === 'หน้า 10 / 10', `${rel}: หน้าสุดท้ายต้องแสดง หน้า 10 / 10 (ได้ "${tenPages.lastBadge}")`);
    check(tenPages.digitsAttr === expectedLastDigits && !tenPages.clipLast && tenPages.clearLast, `${rel}: ข้อ ${expectedTotal} ต้องขยาย pill และไม่ทับโจทย์ (${JSON.stringify({ digitsAttr: tenPages.digitsAttr, expectedLastDigits, clipLast: tenPages.clipLast, clearLast: tenPages.clearLast })})`);

    // Test per_page toggle
    await page.selectOption('#selNumbering', 'per_page');
    const page2Start = await page.locator('#pages > .sheet').nth(1).locator('.q .q-num').first().textContent();
    check(page2Start?.trim() === '1', `${rel}: เมื่อสลับ #selNumbering = per_page หน้าที่ 2 ต้องเริ่มข้อ 1`);

    // Test differentiated A-B-C auto vs always_continuous
    await page.selectOption('#selNumbering', 'auto');
    await page.selectOption('#selUseMode', 'differentiated');
    const diffAuto = await page.locator('#pages > .sheet').evaluateAll((sheets) => sheets.map((s) => Array.from(s.querySelectorAll('.q .q-num')).map((n) => n.textContent.trim())));
    check(diffAuto.length === 3 && diffAuto[0][0] === '1' && diffAuto[1][0] === '1' && diffAuto[2][0] === '1', `${rel}: โหมด A-B-C (auto) แต่ละชุดต้องเริ่มข้อ 1`);

    await page.selectOption('#selNumbering', 'always_continuous');
    const diffCont = await page.locator('#pages > .sheet').evaluateAll((sheets) => sheets.flatMap((s) => Array.from(s.querySelectorAll('.q .q-num')).map((n) => n.textContent.trim())));
    const expectedCont = Array.from({ length: diffCont.length }, (_, i) => String(i + 1));
    check(JSON.stringify(diffCont) === JSON.stringify(expectedCont) && diffCont.length >= 15, `${rel}: โหมด A-B-C + always_continuous ต้องรันเลขข้อต่อเนื่อง 1–${diffCont.length}`);
  }

  // C. Booklet cover excluded from page numbering & numbering starts cleanly on page 1
  await page.goto(`${origin}/games/math/division-worksheet.html?seed=778899`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(document.getElementById('selNumbering')) && document.querySelectorAll('#pages .q').length > 0);
  await page.selectOption('#selStyle', 'booklet');
  await page.selectOption('#selPageCount', '2');
  const bookletMeta = await page.evaluate(() => ({
    coverBadges: document.querySelectorAll('#pages > .sheet.cover-sheet .page-badge').length,
    contentBadges: Array.from(document.querySelectorAll('#pages > .sheet:not(.cover-sheet) .page-badge')).map((b) => b.textContent.trim()),
    qNums: Array.from(document.querySelectorAll('#pages > .sheet:not(.cover-sheet) .q .q-num')).map((n) => n.textContent.trim()),
  }));
  check(bookletMeta.coverBadges === 0, 'division booklet cover ต้องไม่ติด .page-badge');
  check(JSON.stringify(bookletMeta.contentBadges) === JSON.stringify(['หน้า 1 / 2', 'หน้า 2 / 2']), `division booklet หน้า 1..2 (${JSON.stringify(bookletMeta.contentBadges)})`);
  check(bookletMeta.qNums[0] === '1' && bookletMeta.qNums.length === 12 && bookletMeta.qNums[11] === '12', `division booklet 2 หน้า × 6 ข้อ ต้องรัน 1–12 (${JSON.stringify(bookletMeta.qNums)})`);

  // D. Custom control re-render & saved config round-trip on worksheet-topic
  await page.goto(`${origin}/games/thai/fact-opinion-worksheet.html?seed=999`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.KampaiTopicWorksheet) && Boolean(document.getElementById('selNumbering')));
  await page.selectOption('#selPageCount', '2');
  await page.selectOption('#selNumbering', 'per_page');
  await page.selectOption('#selTopic', 'fact');
  const afterCustomTopic = await page.locator('#pages > .sheet').nth(1).locator('.q .q-num').first().textContent();
  check(afterCustomTopic?.trim() === '1', 'topic: หลังสลับหัวข้อ ขณะเลือก per_page หน้าที่ 2 ต้องยังเริ่มข้อ 1');
  await page.selectOption('#selNumbering', 'auto');
  await page.click('#btnRandom');
  const afterRandPage2 = await page.locator('#pages > .sheet').nth(1).locator('.q .q-num').first().textContent();
  check(afterRandPage2?.trim() === '11', `topic: หลังกดสุ่มใหม่ในโหมด 2 หน้า × 10 ข้อ หน้าที่ 2 ต้องเริ่มข้อ 11 (ได้ "${afterRandPage2}")`);

  // E. Responsive viewports 360x800 & 1280x720 with #selNumbering in .toolbar-ctrls
  for (const rel of ['games/thai/fact-opinion-worksheet.html', 'games/math/short-division-worksheet.html', 'games/math/add-sub-p4-worksheet.html']) {
    for (const vp of [{ width: 360, height: 800 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(vp);
      await page.goto(`${origin}/${rel}?seed=333`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => Boolean(document.getElementById('selNumbering')) && document.querySelectorAll('#pages .q').length > 0);
      const vpOk = await page.evaluate(() => ({
        docFits: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
        ctrlsFit: Array.from(document.querySelectorAll('.toolbar .btn, .toolbar .t-select')).every((el) => el.getBoundingClientRect().width <= document.documentElement.clientWidth + 1),
      }));
      check(vpOk.docFits && vpOk.ctrlsFit, `${rel} (${vp.width}x${vp.height}): แถบเครื่องมือหรือหน้าจอล้นแนวนอน (${JSON.stringify(vpOk)})`);
    }
  }

  // Optional screenshot capture
  const shotArg = process.argv.find((a) => a.startsWith('--screenshots='));
  if (shotArg) {
    const shotDir = shotArg.slice('--screenshots='.length);
    await page.setViewportSize({ width: 1280, height: 720 });

    await page.goto(`${origin}/games/thai/fact-opinion-worksheet.html?seed=515151`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.getElementById('selNumbering')) && document.querySelectorAll('#pages .q').length > 0);
    await page.selectOption('#selTeacher', 'นายณัฐพงศ์ สิงห์ชมภู');
    await page.selectOption('#selPageCount', '2');
    await page.screenshot({ path: path.join(shotDir, 'allws-topic-2pages-screen.png') });

    await page.selectOption('#selPageCount', '10');
    await page.emulateMedia({ media: 'print' });
    await page.locator('#pages > .sheet').nth(9).screenshot({ path: path.join(shotDir, 'allws-topic-10pages-p10.png') });
    await page.emulateMedia({ media: 'screen' });

    await page.goto(`${origin}/games/math/add-sub-p4-worksheet.html?seed=515151`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.getElementById('selNumbering')) && document.querySelectorAll('#pages .q').length > 0);
    await page.selectOption('#selTeacher', 'นายณัฐพงศ์ สิงห์ชมภู');
    await page.selectOption('#selUseMode', 'differentiated');
    await page.emulateMedia({ media: 'print' });
    await page.locator('#pages > .sheet').nth(1).screenshot({ path: path.join(shotDir, 'allws-differentiated-p2.png') });
    await page.emulateMedia({ media: 'screen' });

    await page.goto(`${origin}/games/math/division-worksheet.html?seed=515151`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.getElementById('selNumbering')) && document.querySelectorAll('#pages .q').length > 0);
    await page.selectOption('#selTeacher', 'นายณัฐพงศ์ สิงห์ชมภู');
    await page.selectOption('#selPageCount', '2');
    await page.emulateMedia({ media: 'print' });
    await page.locator('#pages > .sheet').nth(1).screenshot({ path: path.join(shotDir, 'allws-division-2pages-p2.png') });
    await page.emulateMedia({ media: 'screen' });

    await page.goto(`${origin}/games/science/science-explorer-worksheet.html?seed=515151`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.getElementById('selNumbering')) && document.querySelectorAll('#pages .q').length > 0);
    await page.selectOption('#selTeacher', 'นายณัฐพงศ์ สิงห์ชมภู');
    await page.selectOption('#selPageCount', '10');
    await page.emulateMedia({ media: 'print' });
    await page.locator('#pages > .sheet').nth(9).screenshot({ path: path.join(shotDir, 'allws-science-10pages-p10.png') });
    await page.emulateMedia({ media: 'screen' });

    await page.goto(`${origin}/games/english/weather-seasons-worksheet.html?seed=515151`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.getElementById('selNumbering')) && document.querySelectorAll('#pages > .sheet').length === 3);
    await page.emulateMedia({ media: 'print' });
    await page.locator('#pages > .sheet').nth(2).screenshot({ path: path.join(shotDir, 'allws-color-fill-p3.png') });
    await page.emulateMedia({ media: 'screen' });

    await page.goto(`${origin}/games/thai/thai-story-writing-worksheet.html?seed=515151`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.getElementById('selNumbering')) && document.querySelectorAll('#pages .q').length > 0);
    await page.selectOption('#selPageCount', '2');
    await page.emulateMedia({ media: 'print' });
    await page.locator('#pages > .sheet').nth(1).screenshot({ path: path.join(shotDir, 'allws-story-writing-p2.png') });
    await page.emulateMedia({ media: 'screen' });

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${origin}/games/thai/fact-opinion-worksheet.html?seed=515151`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.getElementById('selNumbering')) && document.querySelectorAll('#pages .q').length > 0);
    await page.screenshot({ path: path.join(shotDir, 'allws-mobile-360.png') });
  }

  await context.close();
}

let auditedCount = 0;
try {
  auditedCount = await inspectAllWorksheets();
  await runDeepBehavioralMatrix();
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

if (errors.length) {
  console.error(`All-worksheets numbering verification FAILED (${errors.length}):`);
  errors.slice(0, 40).forEach((e) => console.error(`- ${e}`));
  if (errors.length > 40) console.error(`... and ${errors.length - 40} more`);
  process.exit(1);
}

console.log(`✅ All ${auditedCount} worksheets verified: continuous numbering, .page-badge headers, unclipped .q-num (up to 3 digits 100), unclipped footers, responsive 360/1280, and A4 print fit!`);
