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

async function tapPlaceStudent(page, studentId, choiceKey) {
  const chip = page.locator(`#cbqDock [data-cbq-student-id="${studentId}"]`);
  await chip.scrollIntoViewIfNeeded();
  await chip.click();
  const choice = page.locator(`#practiceChoices [data-cbq-drop-choice="${choiceKey}"] .choice-main`);
  await choice.scrollIntoViewIfNeeded();
  await choice.click();
}

async function dragPlaceStudent(page, studentId, choiceKey) {
  const chip = page.locator(`#cbqDock [data-cbq-student-id="${studentId}"]`);
  const choice = page.locator(`#practiceChoices [data-cbq-drop-choice="${choiceKey}"]`);
  await chip.scrollIntoViewIfNeeded();
  await choice.scrollIntoViewIfNeeded();
  await chip.dragTo(choice);
}

async function runViewportSuite(browser, viewportName, viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const pageErrors = [];
  const consoleErrors = [];

  page.on('pageerror', (err) => pageErrors.push(`${viewportName}: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(`${viewportName}: ${msg.text()}`);
    }
  });

  // Intercept Supabase RPC calls deterministically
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

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.getState === 'function' && !!window.KampaiClassroomBoardQuiz);

  // Open Practice tab -> switch to Classroom Board mode
  await page.click('#tabPractice');
  await page.click('[data-practice-style="classroom"]');

  // Wait for all 8 students and their avatar images to decode in #cbqDock
  await page.waitForFunction(() => {
    const dock = document.getElementById('cbqDock');
    if (!dock) return false;
    const chips = dock.querySelectorAll('[data-cbq-student-id]');
    if (chips.length !== 8) return false;
    const imgs = Array.from(dock.querySelectorAll('img'));
    return imgs.length === 7 && imgs.every((img) => img.complete && img.naturalWidth > 0);
  });

  // Verify 7 <img> avatars (object-fit: cover, complete && naturalWidth > 0) + 1 initials fallback (s3)
  const avatarCheck = await page.evaluate(() => {
    const dock = document.getElementById('cbqDock');
    const imgs = Array.from(dock.querySelectorAll('img'));
    const imgResults = imgs.map((img) => ({
      objectFit: getComputedStyle(img).objectFit,
      complete: img.complete,
      naturalWidth: img.naturalWidth,
    }));
    const s3Chip = dock.querySelector('[data-cbq-student-id="s3"]');
    const s3Fallback = s3Chip ? s3Chip.querySelector('.cbq-avatar-initials') : null;
    const s3Img = s3Chip ? s3Chip.querySelector('img') : null;
    return {
      totalChips: dock.querySelectorAll('[data-cbq-student-id]').length,
      imgCount: imgs.length,
      imgResults,
      s3HasFallback: Boolean(s3Fallback && s3Fallback.textContent.trim().length >= 1),
      s3Initials: s3Fallback ? s3Fallback.textContent.trim() : '',
      s3HasImg: Boolean(s3Img),
    };
  });

  assert.equal(avatarCheck.totalChips, 8, `[${viewportName}] Dock must show 8 students`);
  assert.equal(avatarCheck.imgCount, 7, `[${viewportName}] Dock must render 7 avatar images`);
  for (const img of avatarCheck.imgResults) {
    assert.equal(img.objectFit, 'cover', `[${viewportName}] Avatar img must have object-fit: cover`);
    assert.equal(img.complete, true, `[${viewportName}] Avatar img must be complete`);
    assert.ok(img.naturalWidth > 0, `[${viewportName}] Avatar img naturalWidth must be > 0`);
  }
  assert.equal(avatarCheck.s3HasImg, false, `[${viewportName}] photo_url:null student must not render <img>`);
  assert.equal(avatarCheck.s3HasFallback, true, `[${viewportName}] photo_url:null student must render initials fallback`);

  await assertNoHorizontalOverflow(page, `${viewportName}:initial-board`);

  // ── Attendance toggle flow ────────────────────────────────────────────────
  await page.click('#cbqBtnAttendance');
  await page.waitForSelector('#cbqAttendancePopover', { state: 'visible' });

  // Mark s8 absent -> 7/8 attending
  await page.click('[data-cbq-att-id="s8"]');
  assert.equal(
    await page.locator('#cbqDock [data-cbq-student-id]').count(),
    7,
    `[${viewportName}] Dock must show 7 students after marking s8 absent`,
  );
  const progressAfterAbsent = await page.textContent('.cbq-progress-pill');
  assert.ok(
    progressAfterAbsent && progressAfterAbsent.includes('0 / 7'),
    `[${viewportName}] Progress must show 0 / 7, got: ${progressAfterAbsent}`,
  );
  const attBtnText = await page.textContent('#cbqBtnAttendance');
  assert.ok(
    attBtnText && attBtnText.includes('7/8'),
    `[${viewportName}] Attendance button must show 7/8, got: ${attBtnText}`,
  );

  // Mark all absent (0 attending) -> #cbqBtnReveal must stay disabled
  await page.click('#cbqBtnAttNone');
  assert.equal(
    await page.locator('#cbqDock [data-cbq-student-id]').count(),
    0,
    `[${viewportName}] Dock must show 0 chips when all absent`,
  );
  assert.equal(
    await page.isDisabled('#cbqBtnReveal'),
    true,
    `[${viewportName}] Reveal button must stay disabled when 0 attending`,
  );

  // Restore all 8 attending and close popover
  await page.click('#cbqBtnAttAll');
  await page.click('#cbqBtnAttClose');
  await page.waitForSelector('#cbqAttendancePopover', { state: 'hidden' });
  assert.equal(await page.locator('#cbqDock [data-cbq-student-id]').count(), 8);

  // ── Absent Drop Zone (#cbqAbsentZone) drag/tap & restore flow ─────────────
  const useDrag = viewport.width >= 768;
  if (useDrag) {
    const s8Chip = page.locator('#cbqDock [data-cbq-student-id="s8"]');
    const absentZone = page.locator('#cbqAbsentZone');
    await s8Chip.scrollIntoViewIfNeeded();
    await absentZone.scrollIntoViewIfNeeded();
    await s8Chip.dragTo(absentZone);
  } else {
    await page.locator('#cbqDock [data-cbq-student-id="s8"]').click();
    await page.locator('#cbqAbsentZone').click();
  }
  assert.equal(
    await page.locator('#cbqAbsentZone [data-cbq-student-id="s8"]').count(),
    1,
    `[${viewportName}] s8 must appear inside #cbqAbsentZone`,
  );
  assert.equal(
    await page.locator('#cbqDock [data-cbq-student-id]').count(),
    7,
    `[${viewportName}] Dock must have 7 students after moving s8 to #cbqAbsentZone`,
  );

  // Restore s8 via 1-click button -> back to 8/8, then move s8 back to absent zone (7/8)
  await page.click('[data-cbq-restore-absent-id="s8"]');
  assert.equal(await page.locator('#cbqDock [data-cbq-student-id]').count(), 8);
  await page.locator('#cbqDock [data-cbq-student-id="s8"]').click();
  await page.locator('#cbqAbsentZone').click();
  assert.equal(await page.locator('#cbqDock [data-cbq-student-id]').count(), 7);
  await assertNoHorizontalOverflow(page, `${viewportName}:absent-zone`);

  // ── Placement gate & Drag/Tap interaction ─────────────────────────────────
  // In time-p4-media.html, data-cbq-drop-choice="0" is always the correct choice, "1"/"2"/"3" are wrong.
  // Desktop tests a mix of HTML5 dragTo + tap-to-place; mobile (360x800) uses tap-to-place.
  if (useDrag) {
    await dragPlaceStudent(page, 's1', '0'); // correct
    await dragPlaceStudent(page, 's2', '1'); // wrong
  } else {
    await tapPlaceStudent(page, 's1', '0');  // correct
    await tapPlaceStudent(page, 's2', '1');  // wrong
  }
  await tapPlaceStudent(page, 's3', '0');  // correct (null photo)
  await tapPlaceStudent(page, 's4', '1');  // wrong
  await tapPlaceStudent(page, 's5', '0');  // correct
  await tapPlaceStudent(page, 's6', '2');  // wrong

  const progress6 = await page.textContent('.cbq-progress-pill');
  assert.ok(
    progress6 && progress6.includes('6 / 7'),
    `[${viewportName}] Progress must reflect 6 / 7, got: ${progress6}`,
  );
  assert.equal(
    await page.isDisabled('#cbqBtnReveal'),
    false,
    `[${viewportName}] Reveal button must be enabled at 6 / 7 (partial reveal skips unplaced)`,
  );
  const partialLabel = (await page.textContent('#cbqBtnReveal')) || '';
  assert.ok(
    partialLabel.includes('ตรวจ 6 คน') && partialLabel.includes('ข้าม 1 คน'),
    `[${viewportName}] Partial reveal label must show ตรวจ 6 คน · ข้าม 1 คน, got: ${partialLabel}`,
  );

  // Place 7th attending student -> Reveal stays enabled with ครบ 7/7
  await tapPlaceStudent(page, 's7', '0'); // correct
  const progress7 = await page.textContent('.cbq-progress-pill');
  assert.ok(
    progress7 && progress7.includes('7 / 7'),
    `[${viewportName}] Progress must reflect 7 / 7, got: ${progress7}`,
  );
  assert.equal(
    await page.isDisabled('#cbqBtnReveal'),
    false,
    `[${viewportName}] Reveal button must become enabled at 7 / 7`,
  );

  // ── Reveal, Double-Reveal Guard, & Undo ───────────────────────────────────
  await page.click('#cbqBtnReveal');

  const stateAfterReveal = await page.evaluate(() => window.getState());
  const cb1 = stateAfterReveal.practice.classroomBoard;
  assert.equal(cb1.graded, true, `[${viewportName}] classroomBoard.graded must be true after reveal`);
  for (const id of ['s1', 's3', 's5', 's7']) {
    assert.equal(cb1.scoreMap[id]?.total_points, 1, `[${viewportName}] ${id} should have +1`);
  }
  for (const id of ['s2', 's4', 's6']) {
    assert.equal(cb1.scoreMap[id]?.total_points, -1, `[${viewportName}] ${id} should have -1`);
  }
  assert.equal(cb1.scoreMap.s8?.total_points ?? 0, 0, `[${viewportName}] absent s8 must remain at 0`);

  const feedbackText = (await page.textContent('#practiceFeedback')) || '';
  assert.ok(feedbackText.includes('ตอบถูก 4 คน (+1)'), `[${viewportName}] Feedback must summarize round: ${feedbackText}`);
  assert.ok(feedbackText.includes('—'), `[${viewportName}] Feedback must include explanation: ${feedbackText}`);
  assert.equal(await page.isDisabled('#btnNextPractice'), false, `[${viewportName}] #btnNextPractice must be enabled after reveal`);
  assert.equal(await page.isDisabled('#cbqBtnReveal'), true, `[${viewportName}] #cbqBtnReveal must be disabled after reveal (double-reveal guard)`);

  // Click Undo (#cbqBtnUndo)
  await page.click('#cbqBtnUndo');
  const stateAfterUndo = await page.evaluate(() => window.getState());
  const cbUndo = stateAfterUndo.practice.classroomBoard;
  assert.equal(cbUndo.graded, false, `[${viewportName}] classroomBoard.graded must be false after undo`);
  for (const s of STUDENTS_P4_FIXTURE) {
    assert.equal(
      cbUndo.scoreMap[s.id]?.total_points ?? 0,
      0,
      `[${viewportName}] ${s.id} points must revert to 0 after undo`,
    );
  }
  assert.equal(
    await page.isDisabled('#btnNextPractice'),
    true,
    `[${viewportName}] #btnNextPractice must be disabled again after undo`,
  );
  assert.equal(
    await page.isDisabled('#cbqBtnReveal'),
    false,
    `[${viewportName}] #cbqBtnReveal must be re-enabled after undo`,
  );

  // Re-click #cbqBtnReveal to record Round 1
  await page.click('#cbqBtnReveal');
  const stateAfterReReveal = await page.evaluate(() => window.getState());
  assert.equal(stateAfterReReveal.practice.classroomBoard.graded, true);
  assert.equal(stateAfterReReveal.practice.classroomBoard.scoreMap.s1.total_points, 1);
  assert.equal(stateAfterReReveal.practice.classroomBoard.scoreMap.s2.total_points, -1);

  // ── Modern Leaderboard & Projector Fullscreen ─────────────────────────────
  await page.click('#cbqBtnLeaderboard');
  await page.waitForSelector('#cbqLeaderboardModal', { state: 'visible' });
  await assertNoHorizontalOverflow(page, `${viewportName}:leaderboard-modal`);

  const lbInfo = await page.evaluate(() => {
    const modal = document.getElementById('cbqLeaderboardModal');
    const podiumCards = modal.querySelectorAll('.cbq-podium .cbq-podium-card');
    const rows = Array.from(modal.querySelectorAll('.cbq-table tbody tr')).map((tr) => ({
      name: tr.querySelector('.cbq-student-fullname')?.textContent?.trim() || '',
      hasAbsentTag: Boolean(tr.querySelector('.cbq-absent-tag')),
      absentTagText: tr.querySelector('.cbq-absent-tag')?.textContent?.trim() || '',
      scoreText: tr.querySelector('.cbq-net-pill')?.textContent?.trim() || '',
    }));
    return {
      podiumCount: podiumCards.length,
      rows,
    };
  });

  assert.equal(lbInfo.podiumCount, 3, `[${viewportName}] Top 3 Podium must render 3 cards`);
  assert.equal(lbInfo.rows.length, 8, `[${viewportName}] Leaderboard table must render all 8 students`);
  const parsedScores = lbInfo.rows.map((r) => Number(r.scoreText));
  assert.deepEqual(
    parsedScores,
    [1, 1, 1, 1, 0, -1, -1, -1],
    `[${viewportName}] Leaderboard must rank +1 above 0 (absent) above -1, got: ${JSON.stringify(parsedScores)}`,
  );
  assert.equal(lbInfo.rows[4].hasAbsentTag, true, `[${viewportName}] Absent student row must show absent tag`);
  assert.equal(lbInfo.rows[4].absentTagText, 'ขาดวันนี้', `[${viewportName}] Absent tag must read ขาดวันนี้`);

  // Toggle Projector Fullscreen
  await page.click('#cbqModalProjector');
  const isProjector = await page.locator('#cbqLeaderboardModal').evaluate((el) => el.classList.contains('is-projector'));
  assert.equal(isProjector, true, `[${viewportName}] Modal must get .is-projector class`);
  await assertNoHorizontalOverflow(page, `${viewportName}:leaderboard-projector`);

  // Close modal
  await page.click('#cbqModalClose');
  await page.waitForSelector('#cbqLeaderboardModal', { state: 'hidden' });

  // ── Round 2 Negative Score (-2) & Reload Persistence ──────────────────────
  await page.click('#btnNextPractice');
  await page.waitForFunction(() => document.querySelectorAll('#cbqDock [data-cbq-student-id]').length === 7);

  // Place 6 of 7 attending students on a WRONG choice ("1"), leaving s7 unplaced (skipped!)
  for (const id of ['s1', 's2', 's3', 's4', 's5', 's6']) {
    await tapPlaceStudent(page, id, '1');
  }
  await page.click('#cbqBtnReveal');

  const stateRound2 = await page.evaluate(() => window.getState());
  const cb2 = stateRound2.practice.classroomBoard;
  assert.equal(cb2.graded, true);
  for (const id of ['s2', 's4', 's6']) {
    assert.equal(cb2.scoreMap[id]?.total_points, -2, `[${viewportName}] ${id} must have -2 after two wrong rounds`);
  }
  for (const id of ['s1', 's3', 's5']) {
    assert.equal(cb2.scoreMap[id]?.total_points, 0, `[${viewportName}] ${id} must have 0 (+1 then -1)`);
  }
  assert.equal(
    cb2.scoreMap.s7?.total_points,
    1,
    `[${viewportName}] Unplaced s7 must be skipped in Round 2 and remain at +1`,
  );
  assert.equal(
    cb2.scoreMap.s7?.questions_answered,
    1,
    `[${viewportName}] Unplaced s7 questions_answered must remain 1`,
  );

  // Reload page and verify localStorage persistence
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.getState === 'function' && !!window.KampaiClassroomBoardQuiz);
  await page.click('#tabPractice');
  await page.click('[data-practice-style="classroom"]');
  await page.waitForFunction(() => document.querySelectorAll('#cbqDock [data-cbq-student-id]').length === 8);

  const stateReloaded = await page.evaluate(() => window.getState());
  const cbReload = stateReloaded.practice.classroomBoard;
  for (const id of ['s2', 's4', 's6']) {
    assert.equal(
      cbReload.scoreMap[id]?.total_points,
      -2,
      `[${viewportName}] ${id} must preserve -2 after reload`,
    );
  }
  for (const id of ['s1', 's3', 's5']) {
    assert.equal(
      cbReload.scoreMap[id]?.total_points,
      0,
      `[${viewportName}] ${id} must preserve 0 after reload`,
    );
    assert.equal(
      cbReload.scoreMap[id]?.questions_answered,
      2,
      `[${viewportName}] ${id} must preserve questions_answered=2 after reload`,
    );
  }
  assert.equal(
    cbReload.scoreMap.s7?.total_points,
    1,
    `[${viewportName}] s7 must preserve +1 after reload`,
  );
  const s2DockText = await page.locator('#cbqDock [data-cbq-student-id="s2"]').textContent();
  assert.ok(
    s2DockText && s2DockText.includes('-2 คะแนน'),
    `[${viewportName}] Dock chip for s2 must display -2 คะแนน after reload, got: ${s2DockText}`,
  );

  await assertNoHorizontalOverflow(page, `${viewportName}:after-reload`);

  assert.deepEqual(pageErrors, [], `[${viewportName}] Expected 0 pageerrors, got: ${pageErrors.join('; ')}`);
  assert.deepEqual(consoleErrors, [], `[${viewportName}] Expected 0 console errors, got: ${consoleErrors.join('; ')}`);

  await context.close();
}

const browser = await chromium.launch();
try {
  await runViewportSuite(browser, 'desktop-1280x720', { width: 1280, height: 720 });
  await runViewportSuite(browser, 'mobile-360x800', { width: 360, height: 800 });
  console.log('ALL CLASSROOM BOARD QUIZ BROWSER E2E TESTS PASSED (1280x720 + 360x800)');
} finally {
  await browser.close();
  server.close();
}
