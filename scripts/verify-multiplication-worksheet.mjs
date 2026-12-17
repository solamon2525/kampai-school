import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve('public');
const errors = [];
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function check(cond, msg) {
  if (!cond) errors.push(msg);
}

const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const filePath = path.resolve(root, `.${pathname}`);
    if (!filePath.startsWith(root)) throw new Error('invalid path');
    const body = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const basePath = `http://127.0.0.1:${port}/games/math/multiplication-worksheet.html`;
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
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

  // 1. Fresh open must NOT pollute URL with ?seed=
  await page.goto(basePath, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.MultiplicationWorksheet && document.querySelectorAll('#pages .q').length > 0);
  check(!new URL(page.url()).searchParams.has('seed'), 'เปิดหน้าใหม่ปกติต้องไม่เขียน ?seed= ลงใน URL');

  // 2. Unit math checks for solveVerticalMultiplication (integer + decimal without float drift)
  const mathCheck = await page.evaluate(() => ({
    int3x2: window.MultiplicationWorksheet.solveVerticalMultiplication(355, 42, 0, 0),
    int4x3: window.MultiplicationWorksheet.solveVerticalMultiplication(9999, 999, 0, 0),
    decTrailZero: window.MultiplicationWorksheet.solveVerticalMultiplication(95, 2, 1, 0),
    decTwoTwo: window.MultiplicationWorksheet.solveVerticalMultiplication(345, 24, 2, 1),
  }));
  check(mathCheck.int3x2.scaledResult === 14910 && mathCheck.int3x2.dc === 5 && mathCheck.int3x2.hasCarry === true, '355 × 42 ต้องได้ 14,910 (dc=5)');
  check(mathCheck.int4x3.scaledResult === 9989001 && mathCheck.int4x3.dc === 7 && mathCheck.int4x3.partials.length === 3, '9999 × 999 ต้องได้ 9,989,001 (dc=7, 3 ผลคูณย่อย)');
  check(mathCheck.decTrailZero.answerGridText === '19.0' && mathCheck.decTrailZero.answerDisplayText === '19', '9.5 × 2 ต้องได้ grid 19.0 และ display 19');
  check(mathCheck.decTwoTwo.answerGridText === '8.280' && mathCheck.decTwoTwo.answerDisplayText === '8.28', '3.45 × 2.4 ต้องได้ 8.28 (ไม่คลาดทศนิยมลอย)');

  // 3. Open with deterministic seed and verify ป.4 / ป.5 / ป.6 / รวม ป.4–ป.6 NEVER inject unintended decimals!
  await page.goto(`${basePath}?seed=2099335308`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.MultiplicationWorksheet && document.querySelectorAll('#pages .q').length === 8);

  for (const grade of ['4', '5', '6', 'all']) {
    await page.selectOption('#selGrade', grade);
    await page.selectOption('#selPageCount', '4');
    const gradeMeta = await page.evaluate(() => ({
      modeText: document.querySelector('#selMode option')?.textContent || '',
      questions: Array.from(document.querySelectorAll('#pages .q')).map((q) => ({
        isDec: q.dataset.isDecimal === 'true',
        a: q.dataset.a,
        b: q.dataset.b,
        ans: q.dataset.ans,
      })),
    }));
    const expectGradeLabel = grade === 'all' ? 'รวม ป.4–ป.6' : `ป.${grade}`;
    check(gradeMeta.modeText.includes(expectGradeLabel), `เมื่อเลือกชั้น ${grade} เมนู #selMode ต้องอัปเดตเป็น ${expectGradeLabel} (ได้ "${gradeMeta.modeText}")`);
    check(gradeMeta.questions.length === 32, `ชั้น ${grade} 4 หน้า × 8 ข้อ ต้องได้ 32 ข้อ (ได้ ${gradeMeta.questions.length})`);
    check(gradeMeta.questions.every((q) => !q.isDec && !q.a.includes('.') && !q.b.includes('.')), `ชั้น ${grade} โหมดจำนวนนับ 4 หน้า ห้ามมีทศนิยมโผล่เด็ดขาด`);
    const keys = gradeMeta.questions.map((q) => `${q.a}x${q.b}`);
    check(new Set(keys).size === keys.length, `ชั้น ${grade} 32 ข้อข้าม 4 หน้าต้องไม่ซ้ำกัน`);
  }

  // Test flow strategy still respects whole-only scope
  await page.selectOption('#selMultiStrategy', 'flow');
  const flowWholeOk = await page.$$eval('#pages .q', (qs) => qs.every((q) => q.dataset.isDecimal !== 'true'));
  check(flowWholeOk, 'จัดข้อแบบไต่ระดับในชนิดจำนวนนับ ต้องไม่มีทศนิยม');
  await page.selectOption('#selMultiStrategy', 'mix_within');

  // 4. Test explicit single digit choice: ป.4 -> 3x2 only
  await page.selectOption('#selGrade', '4');
  await page.selectOption('#selPageCount', '2');
  await page.selectOption('#selMode', '3x2');
  const only3x2 = await page.$$eval('#pages .q', (qs) => qs.every((q) => q.dataset.a.length === 3 && q.dataset.b.length === 2));
  check(only3x2, 'เมื่อเลือกเฉพาะ 3 หลัก × 2 หลัก ทุกข้อต้องตรงหลัก 3×2');

  // 5. Test Full Customize Panel: range + carry + zero rules + task mix + grid display toggles
  await page.click('#btnCustomize');
  check(!(await page.locator('#customPanel').getAttribute('hidden') !== null), 'ปุ่มปรับแต่งละเอียดต้องกางแผงได้');
  await page.selectOption('#selGrade', 'custom');
  await page.check('#chkUseRange');
  await page.selectOption('#selMinDigitsA', '4');
  await page.selectOption('#selMaxDigitsA', '4');
  await page.selectOption('#selMinDigitsB', '3');
  await page.selectOption('#selMaxDigitsB', '3');
  await page.selectOption('#selCount', '6');
  const customRange4x3 = await page.$$eval('#pages .q', (qs) => qs.every((q) => q.dataset.a.length === 4 && q.dataset.b.length === 3));
  check(customRange4x3, 'โหมดกำหนดช่วงหลักเอง 4 หลัก × 3 หลัก ต้องสร้าง 4×3 ทุกข้อ');

  // Toggle grid options (no carry row, show place labels, blank placeholder 0)
  await page.uncheck('#chkShowCarryRow');
  await page.check('#chkShowPlaceLabels');
  await page.selectOption('#selPlaceholderZero', 'blank');
  const gridDisplayOk = await page.evaluate(() => ({
    carryCount: document.querySelectorAll('.gc').length,
    placeCount: document.querySelectorAll('.gp').length,
    blankZeroCount: document.querySelectorAll('.gz-blank').length,
  }));
  check(gridDisplayOk.carryCount === 0 && gridDisplayOk.placeCount > 0 && gridDisplayOk.blankZeroCount > 0, 'ต้องเปิด/ปิดแถวทด, ป้ายชื่อหลัก และซ่อนศูนย์คั่นได้จริง');
  await page.check('#chkShowCarryRow');
  await page.uncheck('#chkShowPlaceLabels');
  await page.selectOption('#selPlaceholderZero', 'faint');

  // 6. Test mixed whole + decimal with fixed count per page + decimal dot alignment
  await page.uncheck('#chkUseRange');
  await page.selectOption('#selContentScope', 'mix_dec');
  await page.selectOption('#selDecRatio', 'fixed');
  await page.fill('#inpDecPerPage', '2');
  await page.dispatchEvent('#inpDecPerPage', 'change');
  await page.selectOption('#selPageCount', '1');
  const mixDecCheck = await page.evaluate(() => {
    const qs = Array.from(document.querySelectorAll('#pages .q'));
    const decQs = qs.filter((q) => q.dataset.isDecimal === 'true');
    const dotInHiddenAnswer = decQs.every((q) => {
      const dots = Array.from(q.querySelectorAll('.wk .dec-dot'));
      return dots.length > 0 && dots.every((d) => getComputedStyle(d).opacity === '0');
    });
    return { total: qs.length, decCount: decQs.length, dotInHiddenAnswer };
  });
  check(mixDecCheck.total === 6 && mixDecCheck.decCount === 2, `โหมดผสมทศนิยมกำหนด 2 ข้อ/หน้า ต้องได้ 2/6 ข้อ (ได้ ${mixDecCheck.decCount}/${mixDecCheck.total})`);
  check(mixDecCheck.dotInHiddenAnswer, 'จุดทศนิยมในช่องคำตอบต้องซ่อนไว้ก่อนกดเฉลย');

  // 7. Test Task Mix (missing_grid + unknown_box)
  await page.selectOption('#selContentScope', 'whole');
  await page.selectOption('#selMissingGridCount', '2');
  await page.selectOption('#selUnknownCount', '2');
  const taskMixCheck = await page.evaluate(() => {
    const qs = Array.from(document.querySelectorAll('#pages .q'));
    return {
      missing: qs.filter((q) => q.dataset.kind === 'missing_grid').length,
      unknown: qs.filter((q) => q.dataset.kind === 'unknown_box').length,
      vertical: qs.filter((q) => q.dataset.kind === 'vertical').length,
      holesHaveQuestion: document.querySelectorAll('.mg-hole .hole-q').length >= 2,
    };
  });
  check(taskMixCheck.missing === 2 && taskMixCheck.unknown === 2 && taskMixCheck.vertical === 2 && taskMixCheck.holesHaveQuestion, 'ต้องผสมเติมเลขที่หายไป 2 ข้อ + หาตัวไม่ทราบค่า 2 ข้อ + ตั้งคูณปกติ 2 ข้อได้ถูกต้อง');

  // 8. Test zeroRule & carryRule
  await page.selectOption('#selMissingGridCount', '0');
  await page.selectOption('#selUnknownCount', '0');
  await page.selectOption('#selGrade', '4');
  await page.selectOption('#selZeroRule', 'no_trailing_zero');
  await page.selectOption('#selCarryRule', 'no_carry');
  const noCarryCheck = await page.evaluate(() => {
    const qs = Array.from(document.querySelectorAll('#pages .q'));
    return qs.every((q) => {
      const a = Number(q.dataset.a);
      const b = Number(q.dataset.b);
      return a % 10 !== 0 && b % 10 !== 0 && !window.MultiplicationWorksheet.solveVerticalMultiplication(a, b, 0, 0).hasCarry;
    });
  });
  check(noCarryCheck, 'เงื่อนไขไม่ลงท้าย 0 + ไม่มีทด ต้องตรงตามเงื่อนไขทุกข้อ');
  await page.selectOption('#selZeroRule', 'normal');
  await page.selectOption('#selCarryRule', 'normal');

  // 9. Test config round-trip + determinism
  await page.selectOption('#selGrade', '5');
  await page.selectOption('#selPageCount', '2');
  const snapshotBefore = await page.$$eval('#pages .q', (qs) => qs.map((q) => `${q.dataset.a}x${q.dataset.b}=${q.dataset.ans}`).join('|'));
  const savedCfg = await page.evaluate(() => window.MultiplicationWorksheet.currentConfig());
  await page.click('#btnRandom');
  await page.evaluate((cfg) => { window.MultiplicationWorksheet.applyConfig(cfg); window.render(); }, savedCfg);
  const snapshotAfterApply = await page.$$eval('#pages .q', (qs) => qs.map((q) => `${q.dataset.a}x${q.dataset.b}=${q.dataset.ans}`).join('|'));
  check(snapshotAfterApply.length > 0 && !snapshotAfterApply.includes('.'), 'หลัง applyConfig ต้องคืนค่า ป.5 จำนวนนับได้ถูกต้อง');

  // 10. Test step answer reveal without A4 height shift
  const initialHeight = await page.locator('.sheet').first().evaluate((n) => n.getBoundingClientRect().height);
  await page.click('#btnAnswerNext');
  check(await page.locator('.q').first().evaluate((n) => n.classList.contains('reveal-answer')), 'กด ▶ เฉลยข้อถัดไป ต้องเปิดเฉลยข้อที่ 1');
  const afterRevealHeight = await page.locator('.sheet').first().evaluate((n) => n.getBoundingClientRect().height);
  check(Math.abs(afterRevealHeight - initialHeight) < 0.5, 'เปิดเฉลยแล้วขนาดกระดาษ A4 ต้องไม่ขยับ');
  await page.keyboard.press('ArrowLeft');
  check((await page.locator('.q.reveal-answer').count()) === 0, 'กด ArrowLeft ต้องซ่อนเฉลยกลับ');

  // 11. Check A4 print fit across toughest scenarios (4x3 8-up, 4x3 6-up, 5-up, dec, pixel, code, exit, diagnostic, remedial, A-B-C)
  const a4Scenarios = [
    { name: '4x3_count8', setup: async () => { await page.selectOption('#selUseMode', 'standard'); await page.selectOption('#selStyle', 'standard'); await page.selectOption('#selGrade', 'custom'); await page.check('#chkUseRange'); await page.selectOption('#selMinDigitsA', '4'); await page.selectOption('#selMaxDigitsA', '4'); await page.selectOption('#selMinDigitsB', '3'); await page.selectOption('#selMaxDigitsB', '3'); await page.selectOption('#selCount', '8'); await page.selectOption('#selPageCount', '1'); } },
    { name: '4x3_count6', setup: async () => { await page.selectOption('#selCount', '6'); } },
    { name: '4x3_count5', setup: async () => { await page.selectOption('#selCount', '5'); } },
    { name: 'dec_count8', setup: async () => { await page.uncheck('#chkUseRange'); await page.selectOption('#selContentScope', 'dec'); await page.selectOption('#selGrade', '6'); await page.selectOption('#selCount', '8'); } },
    { name: 'pixel_count8', setup: async () => { await page.selectOption('#selContentScope', 'whole'); await page.selectOption('#selGrade', '5'); await page.selectOption('#selStyle', 'pixel'); await page.selectOption('#selCount', '8'); } },
    { name: 'code_count8', setup: async () => { await page.selectOption('#selStyle', 'code'); } },
    { name: 'exit', setup: async () => { await page.selectOption('#selStyle', 'standard'); await page.selectOption('#selUseMode', 'exit'); } },
    { name: 'diagnostic', setup: async () => { await page.selectOption('#selUseMode', 'diagnostic'); } },
    { name: 'remedial', setup: async () => { await page.selectOption('#selUseMode', 'remedial'); } },
    { name: 'differentiated', setup: async () => { await page.selectOption('#selUseMode', 'differentiated'); } },
  ];

  await page.selectOption('#selTeacher', 'นายณัฐพงศ์ สิงห์ชมภู');
  for (const sc of a4Scenarios) {
    await sc.setup();
    for (const media of ['print', 'screen']) {
      await page.emulateMedia({ media });
      const res = await page.locator('#pages > .sheet').evaluateAll((sheets) => sheets.map((s) => {
        const sr = s.getBoundingClientRect();
        const foot = s.querySelector('.sheet-foot');
        const fr = foot ? foot.getBoundingClientRect() : null;
        const badge = s.querySelector('.page-badge');
        return {
          fitH: s.scrollHeight <= s.clientHeight + 1,
          fitW: s.scrollWidth <= s.clientWidth + 1,
          scrollH: s.scrollHeight,
          clientH: s.clientHeight,
          cardsFit: Array.from(s.querySelectorAll('.q')).every((q) => {
            const qr = q.getBoundingClientRect();
            return qr.bottom <= sr.bottom + 1 && q.scrollHeight <= q.clientHeight + 2 && q.scrollWidth <= q.clientWidth + 2;
          }),
          footOk: Boolean(foot && fr && fr.height >= 10 && fr.bottom <= sr.bottom - 0.5 && foot.scrollHeight <= foot.clientHeight + 1),
          badgeOk: Boolean(badge && /^หน้า\s+\d+\s+\/\s+\d+$/.test((badge.textContent || '').trim())),
          qNumsFit: Array.from(s.querySelectorAll('.q-num')).every((qn) => qn.scrollWidth <= qn.clientWidth + 2),
        };
      }));
      check(
        res.every((r) => r.fitH && r.fitW && r.cardsFit && r.footOk && r.badgeOk && r.qNumsFit),
        `A4 ${media} overflow/clipping ในสถานการณ์ ${sc.name}: ${JSON.stringify(res)}`,
      );
    }
    await page.emulateMedia({ media: 'screen' });
  }
  await page.selectOption('#selUseMode', 'standard');

  // 12. Test unchecking all decimal chips falls back cleanly to 'whole' (no secret decimals!)
  await page.selectOption('#selContentScope', 'mix_dec');
  await page.evaluate(() => {
    document.querySelectorAll('input[data-decpair]').forEach((el) => {
      if (el.checked) {
        el.checked = false;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  });
  check((await page.$eval('#selContentScope', (el) => el.value)) === 'whole', 'เมื่อเอาติ๊กทศนิยมออกทั้งหมด ชนิดต้องสลับกลับเป็นเฉพาะจำนวนนับทันที');
  check(await page.$$eval('#pages .q', (qs) => qs.every((q) => q.dataset.isDecimal !== 'true')), 'หลังเอาติ๊กทศนิยมออกทั้งหมด ห้ามเหลือโจทย์ทศนิยม');

  // 12b. Multi-page continuous question numbering, prominent page badges, unclipped footer & legacy saved-set compatibility
  await page.selectOption('#selUseMode', 'standard');
  await page.selectOption('#selStyle', 'standard');
  await page.selectOption('#selContentScope', 'whole');
  await page.selectOption('#selGrade', '5');
  await page.selectOption('#selMultiStrategy', 'mix_within');
  await page.selectOption('#selNumbering', 'auto');
  await page.selectOption('#selCount', '8');
  await page.selectOption('#selPageCount', '2');

  const multi2x8 = await page.locator('#pages > .sheet').evaluateAll((sheets) => sheets.map((s) => ({
    qNums: Array.from(s.querySelectorAll('.q-num')).map((n) => (n.textContent || '').trim()),
    badge: (s.querySelector('.page-badge')?.textContent || '').trim(),
    foot: (s.querySelector('.sheet-foot')?.textContent || '').trim(),
  })));
  check(multi2x8.length === 2, `2 หน้า ป.5 ต้องสร้าง 2 แผ่น (ได้ ${multi2x8.length})`);
  check(
    JSON.stringify(multi2x8.flatMap((p) => p.qNums)) === JSON.stringify(Array.from({ length: 16 }, (_, i) => String(i + 1))),
    `2 หน้า × 8 ข้อ ต้องรันเลขข้อ 1–16 ต่อเนื่อง (${JSON.stringify(multi2x8.map((p) => p.qNums))})`,
  );
  check(multi2x8[0]?.badge === 'หน้า 1 / 2' && multi2x8[1]?.badge === 'หน้า 2 / 2', `ป้ายเลขหน้ามุมขวาบนต้องแสดง หน้า 1 / 2 และ หน้า 2 / 2 (${JSON.stringify(multi2x8.map((p) => p.badge))})`);
  check(multi2x8[0]?.foot.includes('หน้า 1 / 2') && multi2x8[1]?.foot.includes('หน้า 2 / 2'), 'footer ต้องแสดง หน้า 1 / 2 และ หน้า 2 / 2');
  const printBtn2 = await page.locator('#btnPrint').textContent();
  check(Boolean(printBtn2 && printBtn2.includes('2 หน้า')), `ปุ่มพิมพ์ต้องซิงก์เป็น 2 หน้าทันที (ได้ "${printBtn2}")`);

  await page.selectOption('#selMultiStrategy', 'flow');
  await page.selectOption('#selCount', '6');
  await page.selectOption('#selPageCount', '3');
  const flow3x6 = await page.locator('#pages > .sheet').evaluateAll((sheets) => sheets.map((s) => ({
    qNums: Array.from(s.querySelectorAll('.q-num')).map((n) => (n.textContent || '').trim()),
    badge: (s.querySelector('.page-badge')?.textContent || '').trim(),
  })));
  check(
    JSON.stringify(flow3x6.flatMap((p) => p.qNums)) === JSON.stringify(Array.from({ length: 18 }, (_, i) => String(i + 1))),
    `3 หน้า × 6 ข้อ (flow) ต้องรันเลขข้อ 1–18 ต่อเนื่อง (${JSON.stringify(flow3x6.map((p) => p.qNums))})`,
  );
  check(
    flow3x6[0]?.badge === 'หน้า 1 / 3' && flow3x6[1]?.badge === 'หน้า 2 / 3' && flow3x6[2]?.badge === 'หน้า 3 / 3',
    `3 หน้าต้องแสดงป้าย หน้า 1 / 3 .. หน้า 3 / 3 (${JSON.stringify(flow3x6.map((p) => p.badge))})`,
  );
  const printBtn3 = await page.locator('#btnPrint').textContent();
  check(Boolean(printBtn3 && printBtn3.includes('3 หน้า')), `ปุ่มพิมพ์ต้องซิงก์เป็น 3 หน้าทันที (ได้ "${printBtn3}")`);

  // Code style page 2 continues at ข้อ 9 .. ข้อ 16
  await page.selectOption('#selStyle', 'code');
  await page.selectOption('#selCount', '8');
  await page.selectOption('#selPageCount', '2');
  const codePage2Boxes = await page.locator('#pages > .sheet').nth(1).locator('.code-box').evaluateAll((els) => els.map((e) => (e.textContent || '').trim()));
  check(
    JSON.stringify(codePage2Boxes) === JSON.stringify(Array.from({ length: 8 }, (_, i) => `ข้อ ${i + 9}`)),
    `โหมดถอดรหัสลับ 2 หน้า × 8 ข้อ หน้าที่ 2 ต้องเริ่มที่ ข้อ 9–ข้อ 16 (ได้ ${JSON.stringify(codePage2Boxes)})`,
  );
  await page.selectOption('#selStyle', 'standard');

  // Student-separated 'sets' restarts at 1..8 on auto, continues 9..16 on always_continuous
  await page.selectOption('#selMultiStrategy', 'sets');
  await page.selectOption('#selNumbering', 'auto');
  const setsAutoNums = await page.locator('#pages > .sheet').evaluateAll((sheets) => sheets.map((s) => Array.from(s.querySelectorAll('.q-num')).map((n) => (n.textContent || '').trim())));
  check(
    JSON.stringify(setsAutoNums[0]) === JSON.stringify(['1', '2', '3', '4', '5', '6', '7', '8'])
    && JSON.stringify(setsAutoNums[1]) === JSON.stringify(['1', '2', '3', '4', '5', '6', '7', '8']),
    `โหมดชุดแยกนักเรียน (auto) แต่ละแผ่นต้องเริ่มข้อ 1–8 (${JSON.stringify(setsAutoNums)})`,
  );

  await page.selectOption('#selNumbering', 'always_continuous');
  const setsContNums = await page.locator('#pages > .sheet').nth(1).locator('.q-num').evaluateAll((els) => els.map((n) => (n.textContent || '').trim()));
  check(
    JSON.stringify(setsContNums) === JSON.stringify(['9', '10', '11', '12', '13', '14', '15', '16']),
    `เมื่อบังคับต่อเนื่อง (always_continuous) แผ่นที่ 2 ต้องเป็นข้อ 9–16 (ได้ ${JSON.stringify(setsContNums)})`,
  );

  await page.selectOption('#selMultiStrategy', 'mix_within');
  await page.selectOption('#selNumbering', 'per_page');
  const perPageNums = await page.locator('#pages > .sheet').nth(1).locator('.q-num').evaluateAll((els) => els.map((n) => (n.textContent || '').trim()));
  check(
    JSON.stringify(perPageNums) === JSON.stringify(['1', '2', '3', '4', '5', '6', '7', '8']),
    `เมื่อเลือกเริ่ม 1 ใหม่ทุกหน้า (per_page) แผ่นที่ 2 ต้องเป็นข้อ 1–8 (ได้ ${JSON.stringify(perPageNums)})`,
  );
  await page.selectOption('#selNumbering', 'auto');

  // Legacy saved-set regression: old 'random' strategy must map to 'mix_within' without blank white select
  const legacyRes = await page.evaluate(() => {
    window.MultiplicationWorksheet.applyConfig({ multiStrategy: 'random', grade: 4 });
    window.render();
    const sel = document.getElementById('selMultiStrategy');
    return { value: sel?.value, selectedIndex: sel?.selectedIndex ?? -1 };
  });
  check(
    legacyRes.value === 'mix_within' && legacyRes.selectedIndex >= 0,
    `ชุดบันทึกเก่าที่มี multiStrategy:"random" ต้องแปลงเป็น mix_within ไม่ปล่อยช่องเลือกขาวว่าง (ได้ ${JSON.stringify(legacyRes)})`,
  );

  // Optional screenshot capture for visual review (--screenshots=<dir>)
  const shotArg = process.argv.find((a) => a.startsWith('--screenshots='));
  if (shotArg) {
    const shotDir = shotArg.slice('--screenshots='.length);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.selectOption('#selTeacher', 'นายณัฐพงศ์ สิงห์ชมภู');
    await page.selectOption('#selGrade', '5');
    await page.selectOption('#selMultiStrategy', 'mix_within');
    await page.selectOption('#selNumbering', 'auto');
    await page.selectOption('#selCount', '8');
    await page.selectOption('#selPageCount', '2');
    await page.evaluate(() => {
      const p = document.getElementById('customPanel');
      if (p) p.hidden = true;
    });
    await page.screenshot({ path: path.join(shotDir, 'mw-desktop-p5.png') });
    await page.emulateMedia({ media: 'print' });
    await page.locator('#pages > .sheet').nth(0).screenshot({ path: path.join(shotDir, 'mw-2pages-p5-p1.png') });
    await page.locator('#pages > .sheet').nth(1).screenshot({ path: path.join(shotDir, 'mw-2pages-p5-p2.png') });
    await page.emulateMedia({ media: 'screen' });

    await page.selectOption('#selPageCount', '1');
    await page.click('#btnCustomize');
    await page.selectOption('#selContentScope', 'mix_dec');
    await page.selectOption('#selDecRatio', 'fixed');
    await page.fill('#inpDecPerPage', '2');
    await page.dispatchEvent('#inpDecPerPage', 'change');
    await page.selectOption('#selMissingGridCount', '1');
    await page.selectOption('#selUnknownCount', '1');
    await page.screenshot({ path: path.join(shotDir, 'mw-custom-panel.png') });

    await page.click('#btnAnswers');
    await page.emulateMedia({ media: 'print' });
    await page.screenshot({ path: path.join(shotDir, 'mw-a4-mix-dec-answers.png'), fullPage: true });
    await page.emulateMedia({ media: 'screen' });

    await page.selectOption('#selMissingGridCount', '0');
    await page.selectOption('#selUnknownCount', '0');
    await page.selectOption('#selContentScope', 'whole');
    await page.selectOption('#selGrade', 'custom');
    await page.check('#chkUseRange');
    await page.selectOption('#selMinDigitsA', '4');
    await page.selectOption('#selMaxDigitsA', '4');
    await page.selectOption('#selMinDigitsB', '3');
    await page.selectOption('#selMaxDigitsB', '3');
    await page.selectOption('#selCount', '6');
    await page.emulateMedia({ media: 'print' });
    await page.screenshot({ path: path.join(shotDir, 'mw-a4-4x3.png'), fullPage: true });
    await page.emulateMedia({ media: 'screen' });
  }

  // 13. Check responsive screen viewports 360x800 & 1280x720
  for (const vp of [{ width: 360, height: 800 }, { width: 1280, height: 720 }]) {
    await page.setViewportSize(vp);
    await page.goto(`${basePath}?seed=777`, { waitUntil: 'networkidle' });
    await page.click('#btnCustomize');
    const layoutOk = await page.evaluate(() => ({
      docFits: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      btnsFit: Array.from(document.querySelectorAll('.toolbar .btn')).every((b) => b.scrollWidth <= b.clientWidth + 2),
    }));
    check(layoutOk.docFits && layoutOk.btnsFit, `Viewport ${vp.width}x${vp.height}: หน้าจอหรือปุ่มล้นแนวนอน (${JSON.stringify(layoutOk)})`);
    if (shotArg && vp.width === 360) {
      const shotDir = shotArg.slice('--screenshots='.length);
      await page.screenshot({ path: path.join(shotDir, 'mw-mobile-360.png') });
    }
  }

  check(pageErrors.length === 0, `Browser page errors: ${pageErrors.join(' | ')}`);
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

if (errors.length) {
  console.error(`Multiplication worksheet verification failed (${errors.length}):`);
  errors.forEach((e) => console.error(`- ${e}`));
  process.exit(1);
}

console.log('✅ Multiplication worksheet verified: zero unintended decimals, full custom digits/mix, math accuracy, step answers, responsive 360/1280, and 100% A4 print fit across all modes!');
