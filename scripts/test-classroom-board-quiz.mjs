import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const runtimePath = path.resolve(__dirname, '../public/games/classroom-board-quiz.js');

function loadCore() {
  if (!fs.existsSync(runtimePath)) {
    throw new Error(`Runtime file not found: ${runtimePath}`);
  }
  const source = fs.readFileSync(runtimePath, 'utf8');
  assert.equal(
    source.includes('submitScore('),
    false,
    'classroom-board-quiz.js must NEVER call or contain submitScore(',
  );

  const sandbox = {
    window: {},
    console,
    Date,
    Math,
    JSON,
    Set,
    Map,
    Array,
    Object,
    Number,
    String,
    Boolean,
    RegExp,
    Intl,
    crypto: globalThis.crypto,
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;

  vm.runInNewContext(source, sandbox, { filename: runtimePath });
  const api = sandbox.window.KampaiClassroomBoardQuiz;
  assert.ok(api && api._core, 'window.KampaiClassroomBoardQuiz._core must be exposed');
  return api._core;
}

const core = loadCore();

const STUDENTS_P4 = [
  { id: 's1', student_code: '401', name: 'ด.ช.ชนาธิป แสงดี', class_name: 'ป.4', class_number: 1, photo_url: 'https://example.com/1.jpg' },
  { id: 's2', student_code: '402', name: 'ด.ญ.สุพิชฌาย์ ศรีนาดี', class_name: 'ป.4', class_number: 2, photo_url: 'https://example.com/2.jpg' },
  { id: 's3', student_code: '403', name: 'เด็กชายกิตติภพ ใจดี', class_name: 'ป.4', class_number: 3, photo_url: null },
  { id: 's4', student_code: '404', name: 'เด็กหญิงปวีณา รักเรียน', class_name: 'ป.4', class_number: 4, photo_url: 'https://example.com/4.jpg' },
  { id: 's5', student_code: '405', name: 'ด.ช.ธนกร มั่นคง', class_name: 'ป.4', class_number: 5, photo_url: 'https://example.com/5.jpg' },
  { id: 's6', student_code: '406', name: 'ด.ญ.ณัฐณิชา สดใส', class_name: 'ป.4', class_number: 6, photo_url: 'https://example.com/6.jpg' },
  { id: 's7', student_code: '407', name: 'ด.ช.ภานุวัฒน์ กล้าหาญ', class_name: 'ป.4', class_number: 7, photo_url: 'https://example.com/7.jpg' },
  { id: 's8', student_code: '408', name: 'ด.ญ.อริสรา ภูมิใจ', class_name: 'ป.4', class_number: 8, photo_url: 'https://example.com/8.jpg' },
];

// ── Suite 1: Name formatting & initials ──────────────────────────────────────
{
  assert.equal(core.formatShortStudentName('ด.ช.ชนาธิป แสงดี'), 'ชนาธิป');
  assert.equal(core.formatShortStudentName('ด.ญ.สุพิชฌาย์ ศรีนาดี'), 'สุพิชฌาย์');
  assert.equal(core.formatShortStudentName('เด็กชายกิตติภพ ใจดี'), 'กิตติภพ');
  assert.equal(core.formatShortStudentName('เด็กหญิงปวีณา รักเรียน'), 'ปวีณา');
  assert.equal(core.formatShortStudentName('นายสมชาย ใจดี'), 'สมชาย');
  assert.equal(core.formatShortStudentName('นางสาววิภาดา เก่งมาก'), 'วิภาดา');
  assert.equal(core.formatShortStudentName('นางมณี ดีใจ'), 'มณี');
  assert.equal(core.formatShortStudentName('  Alice Wonderland '), 'Alice');

  const init1 = core.getStudentInitials('ด.ช.ชนาธิป แสงดี');
  assert.ok(init1.length >= 1 && init1.length <= 2, `Expected 1-2 initials, got "${init1}"`);
  assert.equal(core.getStudentInitials('Alice Wonderland'), 'AL');
  assert.equal(core.getStudentInitials(''), '?');
}

// ── Suite 2: Partial reveal, absent drop helper & skipping unplaced/absent ───
{
  let state = core.createBoardState(STUDENTS_P4, {}, []);
  assert.equal(core.getAttendingStudents(state).length, 8);
  assert.equal(core.canRevealAnswers(state), false, '0 placed must NOT allow reveal');

  // Place 1 of 8 -> partial reveal is allowed immediately (unplaced = skipped)
  state = core.assignStudentToChoice(state, STUDENTS_P4[0].id, 'ก');
  assert.equal(core.canRevealAnswers(state), true, '1+ placed must allow reveal');

  // Place 6 more (total 7 of 8) -> can reveal
  for (let i = 1; i < 7; i += 1) {
    state = core.assignStudentToChoice(state, STUDENTS_P4[i].id, i % 2 === 0 ? 'ก' : 'ข');
  }
  assert.equal(core.canRevealAnswers(state), true);

  // Place 8th -> can reveal
  state = core.assignStudentToChoice(state, STUDENTS_P4[7].id, 'ก');
  assert.equal(core.canRevealAnswers(state), true);

  // Move student s8 from 'ก' to 'ค' -> still 8 placed
  state = core.assignStudentToChoice(state, 's8', 'ค');
  assert.equal(state.placements.s8, 'ค');
  assert.equal(core.canRevealAnswers(state), true);

  // Unassign s8 -> back to 7 placed -> still can reveal (s8 will be skipped)
  state = core.unassignStudent(state, 's8');
  assert.equal(state.placements.s8, undefined);
  assert.equal(core.canRevealAnswers(state), true);

  // Test partial reveal with s7 unplaced & s8 absent via setStudentAbsent
  state = core.unassignStudent(state, 's7');
  state = core.setStudentAbsent(state, 's8', true);
  assert.equal(core.getAttendingStudents(state).length, 7);
  assert.equal(core.canRevealAnswers(state), true);

  // Grade round: 'ก' is correct, 'ข' is wrong; s7 unplaced (skipped), s8 absent (skipped)
  const graded = core.gradeRound(state, { ก: true, ข: false, ค: false, ง: false }, { id: 'q1' });
  assert.equal(graded.changed, true);
  assert.ok(graded.roundId, 'roundId should be generated');
  assert.equal(graded.entries.length, 6, 'both absent (s8) and unplaced (s7) must be skipped');
  assert.equal(graded.summary.absentCount, 1);
  assert.equal(graded.summary.unplacedCount, 1);
  assert.equal(graded.summary.answeredCount, 6);
  assert.equal(graded.summary.totalAttending, 7);
  assert.equal(graded.summary.correctCount, 3); // s1, s3, s5
  assert.equal(graded.summary.wrongCount, 3); // s2, s4, s6
  assert.equal(graded.nextState.scoreMap.s7, undefined, 'unplaced student score must remain untouched');
  assert.equal(graded.nextState.scoreMap.s8, undefined, 'absent student score must remain untouched');
  assert.equal(graded.nextState.scoreMap.s1.total_points, 1);
  assert.equal(graded.nextState.scoreMap.s2.total_points, -1);

  // Restore s8 via setStudentAbsent(false)
  const restoredAbs = core.setStudentAbsent(graded.nextState, 's8', false);
  assert.equal(core.getAttendingStudents(restoredAbs).length, 8);
}

// ── Suite 3: Mid-question absent toggle & 0-attending guard ──────────────────
{
  let state = core.createBoardState(STUDENTS_P4, {}, []);
  state = core.assignStudentToChoice(state, 's1', 'ก');
  assert.equal(state.placements.s1, 'ก');

  // Marking s1 absent while placed on 'ก' removes placement immediately
  state = core.toggleStudentAttendance(state, 's1');
  assert.equal(state.placements.s1, undefined);
  // Trying to place an absent student is ignored
  state = core.assignStudentToChoice(state, 's1', 'ข');
  assert.equal(state.placements.s1, undefined);

  // Mark all remaining 7 students absent -> 0 attending -> cannot reveal
  for (let i = 1; i < STUDENTS_P4.length; i += 1) {
    state = core.toggleStudentAttendance(state, STUDENTS_P4[i].id);
  }
  assert.equal(core.getAttendingStudents(state).length, 0);
  assert.equal(core.canRevealAnswers(state), false);

  const attempt = core.gradeRound(state, { ก: true }, { id: 'q-empty' });
  assert.equal(attempt.changed, false);
}

// ── Suite 4: Signed negative scoring, streaks, double-grade guard & reset ────
{
  const two = STUDENTS_P4.slice(0, 2);
  let state = core.createBoardState(two, {}, []);

  // Round 1: s1 correct (+1), s2 wrong (-1)
  state = core.assignStudentToChoice(state, 's1', 'ก');
  state = core.assignStudentToChoice(state, 's2', 'ข');
  const r1 = core.gradeRound(state, { ก: true, ข: false }, { id: 'q1' });
  assert.equal(r1.changed, true);
  state = r1.nextState;

  assert.equal(state.scoreMap.s1.total_points, 1);
  assert.equal(state.scoreMap.s1.current_streak, 1);
  assert.equal(state.scoreMap.s1.best_streak, 1);
  assert.equal(state.scoreMap.s1.accuracy_pct, 100);
  assert.equal(state.scoreMap.s1.last_delta, 1);

  assert.equal(state.scoreMap.s2.total_points, -1);
  assert.equal(state.scoreMap.s2.current_streak, 0);
  assert.equal(state.scoreMap.s2.best_streak, 0);
  assert.equal(state.scoreMap.s2.accuracy_pct, 0);
  assert.equal(state.scoreMap.s2.last_delta, -1);

  // Double-grading same graded state MUST be a no-op
  assert.equal(core.canRevealAnswers(state), false);
  const dup = core.gradeRound(state, { ก: true, ข: false }, { id: 'q1' });
  assert.equal(dup.changed, false);
  assert.equal(dup.nextState.scoreMap.s1.total_points, 1);
  assert.equal(dup.nextState.scoreMap.s2.total_points, -1);

  // Reset placements for Round 2 -> preserves scores & absentIds
  state = core.resetQuestionPlacements(state);
  assert.equal(Object.keys(state.placements).length, 0);
  assert.equal(state.graded, false);
  assert.equal(state.scoreMap.s1.total_points, 1);
  assert.equal(state.scoreMap.s2.total_points, -1);

  // Round 2: s1 correct (+2, streak 2), s2 wrong again (-2, never clamped to 0!)
  state = core.assignStudentToChoice(state, 's1', 'ก');
  state = core.assignStudentToChoice(state, 's2', 'ข');
  const r2 = core.gradeRound(state, { ก: true, ข: false }, { id: 'q2' });
  assert.equal(r2.changed, true);
  state = r2.nextState;

  assert.equal(state.scoreMap.s1.total_points, 2);
  assert.equal(state.scoreMap.s1.current_streak, 2);
  assert.equal(state.scoreMap.s1.best_streak, 2);
  assert.equal(state.scoreMap.s2.total_points, -2);
  assert.equal(state.scoreMap.s2.wrong_count, 2);
  assert.equal(state.scoreMap.s2.questions_answered, 2);

  // Round 3: s1 wrong (2 -> 1, current_streak resets to 0, best_streak stays 2)
  state = core.resetQuestionPlacements(state);
  state = core.assignStudentToChoice(state, 's1', 'ข');
  state = core.assignStudentToChoice(state, 's2', 'ก');
  const r3 = core.gradeRound(state, { ก: true, ข: false }, { id: 'q3' });
  state = r3.nextState;

  assert.equal(state.scoreMap.s1.total_points, 1);
  assert.equal(state.scoreMap.s1.current_streak, 0);
  assert.equal(state.scoreMap.s1.best_streak, 2);
  assert.equal(state.scoreMap.s1.accuracy_pct, 67);
  assert.equal(state.scoreMap.s2.total_points, -1);
  assert.equal(state.scoreMap.s2.current_streak, 1);
  assert.equal(state.scoreMap.s2.best_streak, 1);
  assert.equal(state.scoreMap.s2.accuracy_pct, 33);
}

// ── Suite 5: Undo last round accuracy ────────────────────────────────────────
{
  const two = STUDENTS_P4.slice(0, 2);
  let state = core.createBoardState(two, {}, []);

  // Undo before any round -> no-op
  const noopUndo = core.undoLastRound(state);
  assert.equal(noopUndo.changed, false);

  // Round 1
  state = core.assignStudentToChoice(state, 's1', 'ก');
  state = core.assignStudentToChoice(state, 's2', 'ข');
  const r1 = core.gradeRound(state, { ก: true, ข: false }, { id: 'q1' });
  state = r1.nextState;
  assert.equal(state.scoreMap.s1.total_points, 1);
  assert.equal(state.scoreMap.s2.total_points, -1);
  assert.equal(state.sessionScoreMap.s1.total_points, 1);
  assert.equal(state.sessionScoreMap.s2.total_points, -1);

  // Undo Round 1 -> restores exact previous scoreMap & sessionScoreMap, unlocks grading
  const undone = core.undoLastRound(state);
  assert.equal(undone.changed, true);
  assert.equal(undone.roundId, r1.roundId);
  const restored = undone.nextState;
  assert.equal(restored.graded, false);
  assert.equal(restored.lastRound, null);
  assert.equal(restored.scoreMap.s1, undefined);
  assert.equal(restored.scoreMap.s2, undefined);
  assert.equal(restored.sessionScoreMap.s1, undefined);
  assert.equal(restored.sessionScoreMap.s2, undefined);
  assert.equal(core.canRevealAnswers(restored), true, 'placements kept so teacher can adjust or re-reveal');
}

// ── Suite 6: Leaderboard sorting & CSV export ────────────────────────────────
{
  const rows = [
    { student_id: 'a', name: 'ด.ช.ข', class_name: 'ป.4', class_number: 5, total_points: -2, correct_count: 0, wrong_count: 2, questions_answered: 2, accuracy_pct: 0, best_streak: 0, is_absent: false },
    { student_id: 'b', name: 'ด.ช.ก', class_name: 'ป.4', class_number: 2, total_points: 0, correct_count: 1, wrong_count: 1, questions_answered: 2, accuracy_pct: 50, best_streak: 1, is_absent: false },
    { student_id: 'c', name: 'ด.ญ.ค', class_name: 'ป.4', class_number: 1, total_points: 0, correct_count: 0, wrong_count: 0, questions_answered: 0, accuracy_pct: 0, best_streak: 0, is_absent: true },
    { student_id: 'd', name: 'ด.ช.ง', class_name: 'ป.4', class_number: 3, total_points: 2, correct_count: 2, wrong_count: 0, questions_answered: 2, accuracy_pct: 100, best_streak: 2, is_absent: false },
    { student_id: 'e', name: 'ด.ช.จ', class_name: 'ป.4', class_number: 4, total_points: -1, correct_count: 0, wrong_count: 1, questions_answered: 1, accuracy_pct: 0, best_streak: 0, is_absent: false },
    { student_id: 'f', name: 'ด.ช.ฉ', class_name: 'ป.4', class_number: null, total_points: 2, correct_count: 2, wrong_count: 0, questions_answered: 2, accuracy_pct: 100, best_streak: 2, is_absent: false },
  ];

  const sorted = core.sortLeaderboard(rows);
  assert.deepEqual(
    sorted.map((r) => r.student_id),
    ['d', 'f', 'b', 'c', 'e', 'a'],
    'Expected +2 (num 3) > +2 (num null) > 0 (50% acc) > 0 (0% acc) > -1 > -2',
  );

  const csv = core.buildLeaderboardCsv(sorted, { className: 'ป.4', scopeLabel: 'เฉพาะสื่อนี้' });
  assert.equal(csv.charCodeAt(0), 0xFEFF, 'CSV must begin with UTF-8 BOM');
  assert.ok(csv.includes('อันดับ,ชื่อ-สกุล,ชั้น,คะแนนสุทธิ,ตอบถูก,ตอบผิด,ข้อที่ตอบ,ความแม่นยำ(%),สตรีคสูงสุด,สถานะวันนี้'));
  assert.ok(csv.includes('+2') || csv.includes(',2,'), 'CSV must include positive score');
  assert.ok(csv.includes('-2'), 'CSV must include negative score -2');
  assert.ok(csv.includes('100%'), 'CSV must include percentage accuracy');
  assert.ok(csv.includes('ขาดเรียน'), 'CSV must indicate absent status');
  assert.ok(csv.includes('มาเรียน'), 'CSV must indicate attending status');
}

// ── Suite 7: Bulk assign, individual removal, bulk clear & completed filter ──
{
  let state = core.createBoardState(STUDENTS_P4, {}, ['s3', 's7']);
  assert.equal(core.getAttendingStudents(state).length, 6);

  // Bulk assign all attending students to 'ค'
  state = core.assignAllAttendingToChoice(state, 'ค');
  assert.equal(Object.keys(state.placements).length, 6);
  assert.equal(state.placements.s1, 'ค');
  assert.equal(state.placements.s2, 'ค');
  assert.equal(state.placements.s3, undefined, 'absent student s3 must not be assigned');
  assert.equal(state.placements.s7, undefined, 'absent student s7 must not be assigned');
  assert.equal(core.canRevealAnswers(state), true);

  // Individual removal after bulk assign -> 5/6 placed, still canReveal (partial reveal enabled)
  state = core.unassignStudent(state, 's2');
  assert.equal(state.placements.s2, undefined);
  assert.equal(state.placements.s1, 'ค');
  assert.equal(core.canRevealAnswers(state), true);

  // Bulk clear -> 0/6 placed -> cannot reveal
  state = core.resetQuestionPlacements(state);
  assert.equal(Object.keys(state.placements).length, 0);
  assert.equal(core.canRevealAnswers(state), false);

  // Re-bulk-assign, grade, then verify assignAllAttendingToChoice is no-op when graded
  state = core.assignAllAttendingToChoice(state, 'ก');
  const graded = core.gradeRound(state, { ก: true, ข: false }, { id: 'q-bulk' });
  assert.equal(graded.changed, true);
  state = graded.nextState;
  const afterGradedBulk = core.assignAllAttendingToChoice(state, 'ข');
  assert.equal(afterGradedBulk.placements.s1, 'ก', 'bulk assign must be a no-op when graded');

  // 0 attending guard
  const allAbsent = core.createBoardState(STUDENTS_P4.slice(0, 2), {}, ['s1', 's2']);
  const emptyBulk = core.assignAllAttendingToChoice(allAbsent, 'ก');
  assert.equal(Object.keys(emptyBulk.placements).length, 0);

  // filterAvailableQuestions with Array, Set, and index fallback
  const questions = [
    { id: 'q1', prompt: 'One' },
    { id: 'q2', prompt: 'Two' },
    { prompt: 'Three (index 2)' },
    { id: 'q4', prompt: 'Four' },
  ];
  assert.deepEqual(
    core.filterAvailableQuestions(questions, ['q1', '2']).map((q) => q.prompt),
    ['Two', 'Four'],
  );
  assert.deepEqual(
    core.filterAvailableQuestions(questions, new Set(['q2', 'q4'])).map((q) => q.prompt),
    ['One', 'Three (index 2)'],
  );
  assert.equal(core.filterAvailableQuestions(questions, []).length, 4);
  assert.equal(core.filterAvailableQuestions(questions, null).length, 4);
}

console.log('✅ All Classroom Board Quiz unit tests passed!');
