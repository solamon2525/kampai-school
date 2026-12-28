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
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function makeAvatarSvgDataUri(label, bg) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">` +
    `<rect width="96" height="96" fill="${bg}"/>` +
    `<circle cx="48" cy="36" r="18" fill="#ffffff" opacity="0.9"/>` +
    `<rect x="20" y="60" width="56" height="28" rx="14" fill="#ffffff" opacity="0.9"/>` +
    `<text x="48" y="42" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="${bg}">${label}</text>` +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const STUDENTS_P4_FIXTURE = [
  { id: 's1', student_code: '401', name: 'ด.ช.ชนาธิป แสงดี', class_name: 'ป.4', class_number: 1, photo_url: makeAvatarSvgDataUri('01', '#17345f') },
  { id: 's2', student_code: '402', name: 'ด.ญ.สุพิชฌาย์ ศรีนาดี', class_name: 'ป.4', class_number: 2, photo_url: makeAvatarSvgDataUri('02', '#0f766e') },
  { id: 's3', student_code: '403', name: 'เด็กชายกิตติภพ ใจดี', class_name: 'ป.4', class_number: 3, photo_url: null },
  { id: 's4', student_code: '404', name: 'เด็กหญิงปวีณา รักเรียน', class_name: 'ป.4', class_number: 4, photo_url: makeAvatarSvgDataUri('04', '#b45309') },
  { id: 's5', student_code: '405', name: 'ด.ช.ธนกร มั่นคง', class_name: 'ป.4', class_number: 5, photo_url: makeAvatarSvgDataUri('05', '#1d4ed8') },
  { id: 's6', student_code: '406', name: 'ด.ญ.ณัฐณิชา สดใส', class_name: 'ป.4', class_number: 6, photo_url: makeAvatarSvgDataUri('06', '#be123c') },
  { id: 's7', student_code: '407', name: 'ด.ช.ภานุวัฒน์ กล้าหาญ', class_name: 'ป.4', class_number: 7, photo_url: makeAvatarSvgDataUri('07', '#15803d') },
  { id: 's8', student_code: '408', name: 'ด.ญ.อริสรา ภูมิใจ', class_name: 'ป.4', class_number: 8, photo_url: makeAvatarSvgDataUri('08', '#6d28d9') },
];

const INITIAL_LEADERBOARD_FIXTURE = STUDENTS_P4_FIXTURE.map((s) => ({
  student_id: s.id,
  student_code: s.student_code,
  name: s.name,
  class_name: s.class_name,
  class_number: s.class_number,
  photo_url: s.photo_url,
  total_points: 0,
  correct_count: 0,
  wrong_count: 0,
  questions_answered: 0,
  current_streak: 0,
  best_streak: 0,
  accuracy_pct: 0,
  last_delta: 0,
  updated_at: null,
}));

const MEDIA_PAGES = [
  '/games/math/time-p4-media.html',
  '/games/thai/thai-vocab-meaning-p4-media.html',
  '/games/thai/sentence-composition-p4-media.html',
  '/games/thai/thai-word-types-media.html',
  '/games/math/add-sub-p4-media.html',
  '/games/math/large-numbers-p4-media.html',
  '/games/math/angle-media.html',
];

const VIEWPORTS = [
  { name: 'desktop-1280x720', width: 1280, height: 720 },
  { name: 'mobile-360x800', width: 360, height: 800 },
];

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

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    metrics.scrollWidth <= metrics.innerWidth + 1,
    `[${label}] Horizontal overflow detected: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
  );
}

async function getClassroomBoardState(page) {
  return page.evaluate(() => {
    const s = typeof window.getState === 'function' ? window.getState() : null;
    if (!s) return null;
    return s.classroomBoard || (s.practice && s.practice.classroomBoard) || null;
  });
}

async function getCompletedIdsFromStorage(page, mediaSlug) {
  return page.evaluate((slug) => {
    const raw = window.localStorage.getItem(`cbq_done_questions_v1:${slug}`);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_e) {
      return [];
    }
  }, mediaSlug);
}

async function verifyMediaAtViewport(browser, mediaPath, vp) {
  const label = `${path.basename(mediaPath)}@${vp.name}`;
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await context.newPage();
  const pageErrors = [];

  page.on('pageerror', (err) => pageErrors.push(`${label}: ${err.message}`));

  await page.route('**/rest/v1/rpc/get_public_student_roster', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify(STUDENTS_P4_FIXTURE),
    });
  });

  await page.route('**/rest/v1/rpc/get_classroom_board_quiz_leaderboard', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify(INITIAL_LEADERBOARD_FIXTURE),
    });
  });

  const url = `http://127.0.0.1:${port}${mediaPath}`;
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.getState === 'function' && !!window.KampaiClassroomBoardQuiz);

  // 11. On thai-vocab-meaning-p4-media.html, verify Learn mode flashcards before switching to Practice
  if (mediaPath.endsWith('/thai-vocab-meaning-p4-media.html')) {
    const initialWord = (await page.textContent('#learnWord'))?.trim();
    assert.ok(initialWord && initialWord.length > 0, `[${label}] Learn mode initial word must be rendered`);
    await page.click('#btnNextWord');
    const nextWord = (await page.textContent('#learnWord'))?.trim();
    assert.ok(nextWord && nextWord.length > 0, `[${label}] Learn mode next word must be rendered`);
    assert.notEqual(nextWord, initialWord, `[${label}] #btnNextWord should advance flashcard`);

    const learnCatBtns = page.locator('#learnCatChips [data-learn-cat], #learnCatChips button');
    const learnCatCount = await learnCatBtns.count();
    assert.ok(learnCatCount >= 2, `[${label}] Learn mode must have category chips`);
    await learnCatBtns.nth(1).click();
    const catCounter = (await page.textContent('#learnCounter'))?.trim() || '';
    assert.ok(catCounter.includes('คำที่ 1 /'), `[${label}] Switching learn category should reset counter to คำที่ 1 /, got: ${catCounter}`);
  }

  // 1. Open Practice mode tab, then switch to Classroom Board mode
  await page.locator('button[data-mode="practice"], #tabPractice').first().click();
  await page.locator('[data-practice-style="classroom"]').first().click();

  // Wait for #cbqMount visible and all 8 students rendered in #cbqDock
  await page.waitForSelector('#cbqMount', { state: 'visible' });
  await page.waitForFunction(() => {
    const dock = document.getElementById('cbqDock');
    return Boolean(dock && dock.querySelectorAll('[data-cbq-student-id]').length === 8);
  });

  // Ensure MCQ choices are visible
  await page.waitForFunction(() => {
    const choices = Array.from(document.querySelectorAll('[data-cbq-drop-choice]'));
    return choices.length >= 2 && choices.every((el) => el.getBoundingClientRect().height > 0);
  });

  // 2. Assert #cbqMount is visible and strictly below the MCQ choices container
  const layoutBoxes = await page.evaluate(() => {
    const mount = document.getElementById('cbqMount');
    const mountBox = mount ? mount.getBoundingClientRect() : null;
    const choiceEls = Array.from(document.querySelectorAll('[data-cbq-drop-choice]')).filter(
      (el) => el.getBoundingClientRect().height > 0,
    );
    const choicesTop = Math.min(...choiceEls.map((el) => el.getBoundingClientRect().top));
    const choicesBottom = Math.max(...choiceEls.map((el) => el.getBoundingClientRect().bottom));
    return {
      mountVisible: Boolean(mount && !mount.classList.contains('hidden') && mountBox && mountBox.height > 0),
      mountTop: mountBox ? mountBox.top : -1,
      choicesTop,
      choicesBottom,
    };
  });

  assert.equal(layoutBoxes.mountVisible, true, `[${label}] #cbqMount must be visible`);
  assert.ok(
    layoutBoxes.mountTop >= layoutBoxes.choicesBottom - 2,
    `[${label}] #cbqMount (top=${layoutBoxes.mountTop}) must be strictly below MCQ choices (bottom=${layoutBoxes.choicesBottom})`,
  );

  // 3. Assert choice answer typography is bold and large
  const typo = await page.evaluate(() => {
    const targets = Array.from(
      document.querySelectorAll('[data-cbq-drop-choice] .choice-main > span:last-child, [data-cbq-drop-choice] .choice-text'),
    ).filter((el) => el.getBoundingClientRect().height > 0);
    const el = targets[0] || document.querySelector('[data-cbq-drop-choice]');
    const cs = el ? getComputedStyle(el) : null;
    return {
      found: Boolean(el),
      fontSize: cs ? parseFloat(cs.fontSize) : 0,
      fontWeight: cs ? Number(cs.fontWeight) : 0,
    };
  });
  assert.equal(typo.found, true, `[${label}] Must find choice text element`);
  assert.ok(typo.fontWeight >= 700, `[${label}] Choice fontWeight must be >= 700, got ${typo.fontWeight}`);
  if (vp.width >= 1280) {
    assert.ok(typo.fontSize >= 18, `[${label}] Desktop choice fontSize must be >= 18px, got ${typo.fontSize}`);
  }

  // 10 (initial). Zero horizontal overflow on classroom board view
  await assertNoHorizontalOverflow(page, `${label}:initial`);

  // 4. Click bulk-assign button -> 8 / 8 and #cbqBtnReveal enabled
  const bulkBtn = page.locator('[data-cbq-bulk-choice]').first();
  await bulkBtn.scrollIntoViewIfNeeded();
  await bulkBtn.click();

  const progress8 = (await page.textContent('.cbq-progress-pill')) || '';
  assert.ok(progress8.includes('8 / 8'), `[${label}] Progress after bulk-assign must show 8 / 8, got: ${progress8}`);
  assert.equal(await page.isDisabled('#cbqBtnReveal'), false, `[${label}] #cbqBtnReveal must be enabled at 8 / 8`);

  // 5. Click [data-cbq-remove-id] on 1 placed student -> 7 / 8 and #cbqBtnReveal stays enabled (partial reveal)
  const removeBtn = page.locator('[data-cbq-remove-id]').first();
  await removeBtn.scrollIntoViewIfNeeded();
  await removeBtn.click();

  const progress7 = (await page.textContent('.cbq-progress-pill')) || '';
  assert.ok(progress7.includes('7 / 8'), `[${label}] Progress after removing 1 student must show 7 / 8, got: ${progress7}`);
  assert.equal(await page.isDisabled('#cbqBtnReveal'), false, `[${label}] #cbqBtnReveal must stay enabled at 7 / 8 (partial reveal)`);
  const reveal7Text = (await page.textContent('#cbqBtnReveal')) || '';
  assert.ok(reveal7Text.includes('ข้าม 1 คน'), `[${label}] #cbqBtnReveal at 7 / 8 must mention ข้าม 1 คน, got: ${reveal7Text}`);
  assert.equal(await page.locator('#cbqAbsentZone').isVisible(), true, `[${label}] #cbqAbsentZone must be visible`);

  // 6. Click #cbqBtnClear -> 0 / 8
  await page.locator('#cbqBtnClear').scrollIntoViewIfNeeded();
  await page.click('#cbqBtnClear');

  const progress0 = (await page.textContent('.cbq-progress-pill')) || '';
  assert.ok(progress0.includes('0 / 8'), `[${label}] Progress after #cbqBtnClear must show 0 / 8, got: ${progress0}`);
  assert.equal(await page.isDisabled('#cbqBtnReveal'), true, `[${label}] #cbqBtnReveal must stay disabled at 0 / 8`);

  // 7. Click bulk-assign again (8 / 8) -> click #cbqBtnReveal
  await bulkBtn.scrollIntoViewIfNeeded();
  await bulkBtn.click();
  await page.locator('#cbqBtnReveal').scrollIntoViewIfNeeded();
  await page.click('#cbqBtnReveal');

  const cbAfterReveal = await getClassroomBoardState(page);
  assert.ok(cbAfterReveal, `[${label}] classroomBoard state must exist`);
  assert.equal(cbAfterReveal.graded, true, `[${label}] classroomBoard.graded must be true after reveal`);
  assert.ok(cbAfterReveal.completedCount >= 1, `[${label}] completedCount must be >= 1 after reveal, got ${cbAfterReveal.completedCount}`);

  const mediaSlug = cbAfterReveal.mediaSlug;
  const recordedIds = await getCompletedIdsFromStorage(page, mediaSlug);
  assert.ok(recordedIds.length >= 1, `[${label}] localStorage must record completed questionId`);
  const gradedQuestionId = recordedIds[recordedIds.length - 1];

  // Assert +1/-1 deltas applied to all 8 attending students
  for (const s of STUDENTS_P4_FIXTURE) {
    const entry = cbAfterReveal.scoreMap[s.id];
    assert.ok(entry, `[${label}] scoreMap must contain ${s.id}`);
    assert.ok(
      entry.total_points === 1 || entry.total_points === -1,
      `[${label}] ${s.id} must have +1 or -1 delta after reveal, got ${entry.total_points}`,
    );
    assert.equal(entry.questions_answered, 1, `[${label}] ${s.id} questions_answered must be 1`);
  }

  // 8. Click #cbqBtnUndo -> graded === false and questionId removed from completed IDs
  await page.locator('#cbqBtnUndo').scrollIntoViewIfNeeded();
  await page.click('#cbqBtnUndo');

  const cbAfterUndo = await getClassroomBoardState(page);
  assert.equal(cbAfterUndo.graded, false, `[${label}] classroomBoard.graded must be false after undo`);
  const idsAfterUndo = await getCompletedIdsFromStorage(page, mediaSlug);
  assert.equal(
    idsAfterUndo.includes(gradedQuestionId),
    false,
    `[${label}] Undo must remove ${gradedQuestionId} from completed IDs, got: ${JSON.stringify(idsAfterUndo)}`,
  );

  // 9. Re-click #cbqBtnReveal, then open #cbqBtnLeaderboard -> assert modal renders cleanly, and close it
  await page.locator('#cbqBtnReveal').scrollIntoViewIfNeeded();
  await page.click('#cbqBtnReveal');

  await page.locator('#cbqBtnLeaderboard').scrollIntoViewIfNeeded();
  await page.click('#cbqBtnLeaderboard');
  await page.waitForSelector('#cbqLeaderboardModal', { state: 'visible' });
  await assertNoHorizontalOverflow(page, `${label}:leaderboard-modal`);

  const lbCheck = await page.evaluate(() => {
    const modal = document.getElementById('cbqLeaderboardModal');
    return {
      podiumCount: modal ? modal.querySelectorAll('.cbq-podium .cbq-podium-card').length : 0,
      rowCount: modal ? modal.querySelectorAll('.cbq-table tbody tr').length : 0,
    };
  });
  assert.equal(lbCheck.podiumCount, 3, `[${label}] Leaderboard podium must have 3 cards`);
  assert.equal(lbCheck.rowCount, 8, `[${label}] Leaderboard table must have 8 rows`);

  await page.click('#cbqModalClose');
  await page.waitForSelector('#cbqLeaderboardModal', { state: 'hidden' });

  // 11 (continued). On thai-vocab-meaning-p4-media.html, verify switching across its 4 quiz categories
  if (mediaPath.endsWith('/thai-vocab-meaning-p4-media.html')) {
    const cats = ['synonym', 'meaning', 'word_from_meaning', 'mixed_cats'];
    for (const cat of cats) {
      const catBtn = page.locator(`#practiceCatChips [data-practice-cat="${cat}"]`);
      await catBtn.click();
      await page.waitForFunction((expectedCat) => {
        const s = window.getState();
        return s && s.practiceCat === expectedCat && Boolean(s.practiceQuestionId);
      }, cat);
      const qid = await page.evaluate(() => window.getState().practiceQuestionId);
      assert.ok(
        qid && qid.startsWith(`${cat}-`),
        `[${label}] Switching to category ${cat} should load a ${cat}-* question, got: ${qid}`,
      );
      const remText = (await page.textContent('#practiceRemaining'))?.trim() || '';
      assert.ok(remText.includes('/ 50'), `[${label}] Category ${cat} remaining pill must show / 50, got: ${remText}`);
    }
  }

  // 10 (final). Zero horizontal overflow & zero pageerrors
  await assertNoHorizontalOverflow(page, `${label}:final`);
  assert.deepEqual(pageErrors, [], `[${label}] Unexpected pageerror(s): ${pageErrors.join(' | ')}`);

  await context.close();
}

const browser = await chromium.launch({ headless: true });

try {
  for (const mediaPath of MEDIA_PAGES) {
    for (const vp of VIEWPORTS) {
      await verifyMediaAtViewport(browser, mediaPath, vp);
      console.log(`PASS ${mediaPath} (${vp.name})`);
    }
  }
  console.log(`ALL ${MEDIA_PAGES.length} MEDIA PAGES x ${VIEWPORTS.length} VIEWPORTS (${MEDIA_PAGES.length * VIEWPORTS.length} runs) PASSED`);
} finally {
  await browser.close();
  server.close();
}
