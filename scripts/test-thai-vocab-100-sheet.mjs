import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const dataCode = fs.readFileSync(path.join(root, 'public/games/thai/thai-vocab-hub/data.js'), 'utf8');
const sheetCode = fs.readFileSync(path.join(root, 'public/games/thai/thai-vocab-hub/vocab-sheet-100.js'), 'utf8');

const ctx = { window: {}, Intl };
vm.runInNewContext(dataCode, ctx);
vm.runInNewContext(sheetCode, ctx);

const api = ctx.window.ThaiVocabSheet100;
assert.ok(api, 'ThaiVocabSheet100 must be defined on window');

// 1. Deduplication & quarantine filtering
const mockWords = {
  catA: [
    { word: 'กะเพรา', reading: 'กะ-เพรา', meaning: 'ผัก', grade: 'ป.4', content_status: 'approved' },
    { word: 'อนุญาต', reading: 'อะ-นุ-ยาด', meaning: 'ยินยอม', grade: 'ป.4', content_status: 'quarantined' },
  ],
  catB: [
    { word: ' กะเพรา ', reading: 'กะ-เพรา', meaning: 'ซ้ำ', grade: 'ป.5', content_status: 'approved' },
    { word: 'สังเกต', reading: 'สัง-เกด', meaning: 'ดู', grade: 'ป.5', content_status: 'approved' },
  ],
};
const mockCats = [{ slug: 'catA', title: 'หมวด A' }, { slug: 'catB', title: 'หมวด B' }];
const deduped = api.collectPoolWords(mockWords, mockCats, ['catA', 'catB'], 'all');
assert.equal(deduped.length, 2, 'must deduplicate trimmed words and exclude quarantined');

// 2. Balanced mixing from real GAME_DATA across 4 categories -> exact 100 unique words per set
const realPool = api.collectPoolWords(
  ctx.window.GAME_DATA.words,
  ctx.window.GAME_DATA.categories,
  ['misspelled', 'homophones', 'royal', 'blends'],
  'all'
);
assert.ok(realPool.length >= 400, 'real pool across 4 categories should have >= 400 words');
const built = api.build100WordSets({ pool: realPool, setSize: 100, setCount: 2, mixMode: 'balanced', seed: 12345 });
assert.equal(built.sets.length, 2);
assert.equal(built.sets[0].length, 100);
assert.equal(built.sets[1].length, 100);
const uniqueAcrossSets = new Set([...built.sets[0], ...built.sets[1]].map(w => w.word.trim()));
assert.equal(uniqueAcrossSets.size, 200, '2 sets of 100 must not repeat words when pool is large enough');

// 3. Small pool (< 100) graceful handling
const smallBuilt = api.build100WordSets({ pool: deduped, setSize: 100, setCount: 1, mixMode: 'random', seed: 99 });
assert.equal(smallBuilt.sets[0].length, 2, 'must return available words without undefined entries');

// 4. Typography sizing for short vs long words
const shortTypo = api.computeCellTypography('กะเพรา', { showReading: false });
const longTypo = api.computeCellTypography('ขี่ช้างจับตั๊กแตน', { showReading: false });
assert.notEqual(shortTypo.fontClass, longTypo.fontClass, 'long idioms must get a smaller font class than short words');

// Task 2: render100SheetDocument tests
const htmlPortrait = api.render100SheetDocument({
  sets: built.sets.slice(0, 1),
  categoriesSummary: '4 หมวด',
  grade: 'all',
  preset: '5x20-portrait',
  showNumbers: true,
  showReading: false,
  showCheckbox: true,
  includeTeacherKey: true,
  title: 'ชุดคำศัพท์ <script>alert(1)</script>',
});
assert.ok(htmlPortrait.includes('size: A4 portrait'), 'must include A4 portrait @page rule');
assert.ok(htmlPortrait.includes('vocab-100-table'), 'must include vocab-100-table');
assert.ok(htmlPortrait.includes('teacher-key-sheet'), 'must include teacher key sheet when enabled');
assert.ok(htmlPortrait.includes('window.print()'), 'must include print trigger');
assert.ok(!htmlPortrait.includes('<script>alert(1)</script>'), 'must sanitize title against XSS');
const cellMatches = htmlPortrait.match(/<td class="vocab-cell /g) || [];
assert.equal(cellMatches.length, 100, 'student sheet must render exactly 100 cells');

const htmlLandscape = api.render100SheetDocument({
  sets: built.sets.slice(0, 1),
  categoriesSummary: '4 หมวด',
  grade: 'ป.4',
  preset: '5x20-landscape',
  showNumbers: false,
  showReading: true,
  showCheckbox: false,
  includeTeacherKey: false,
  title: 'ชุดคำศัพท์ 100 คำ',
});
assert.ok(htmlLandscape.includes('size: A4 landscape'), 'must include A4 landscape @page rule');
assert.ok(!htmlLandscape.includes('<section class="sheet teacher-key-sheet">'), 'must omit teacher key when disabled');

// Task 3: Thai ก-ฮ sorting
const thCollator = new Intl.Collator('th');
for (let i = 1; i < built.sets[0].length; i++) {
  const prev = built.sets[0][i - 1].word;
  const curr = built.sets[0][i].word;
  assert.ok(thCollator.compare(prev, curr) <= 0, `set must be sorted ก-ฮ: "${prev}" <= "${curr}"`);
}
const unsortedBuilt = api.build100WordSets({ pool: realPool, setSize: 100, setCount: 1, mixMode: 'random', sortThai: false, seed: 12345 });
let hasOutOfOrder = false;
for (let i = 1; i < unsortedBuilt.sets[0].length; i++) {
  if (thCollator.compare(unsortedBuilt.sets[0][i - 1].word, unsortedBuilt.sets[0][i].word) > 0) {
    hasOutOfOrder = true;
    break;
  }
}
assert.ok(hasOutOfOrder, 'sortThai: false must preserve random order');

// Task 4: Syllable counting
assert.equal(api.countWordSyllables({ word: 'กะเพรา', reading: 'กะ-เพรา' }), 2);
assert.equal(api.countWordSyllables({ word: 'อนุญาต', reading: 'อะ-นุ-ยาด' }), 3);
assert.equal(api.countWordSyllables({ word: 'ศพ', reading: 'สบ' }), 1);
assert.equal(api.countWordSyllables({ word: 'หมอกหนาทึบ', reading: 'หมอกหนาทึบ' }), 3);
assert.equal(api.countWordSyllables({ word: 'เดรส', reading: 'เดรด' }), 1);
assert.equal(api.countWordSyllables({ word: 'ฟลุต', reading: 'ฟลุด' }), 1);

// Task 4b: Regression tests for reported & tricky syllable counting (both fallback and full GAME_DATA)
for (const [w, expected] of [
  ['บทบรรยายโวหาร', 5],
  ['งานบวงสรวง', 3],
  ['ไมค์ตั้งโต๊ะ', 3],
  ['อธิบายเหตุผล', 5],
  ['ภาพเสมือน', 3],
  ['การสร้างชาติ', 3],
  ['สำนวนชวนคิด', 4],
  ['ฝนชะช่อมะม่วง', 5],
  ['ระบบประมวลผล', 5],
  ['เครื่อง', 1],
  ['เขื่อน', 1],
  ['เหนื่อย', 1],
  ['เกี๊ยว', 1],
  ['เหรียญ', 1],
  ['สินทรัพย์', 2],
]) {
  assert.equal(api.countWordSyllables({ word: w, reading: w }), expected, `fallback syllable count for "${w}" must be ${expected}`);
}

const byWord = new Map();
for (const list of Object.values(ctx.window.GAME_DATA.words)) {
  for (const it of list) {
    if (it && it.word && !byWord.has(it.word)) byWord.set(it.word, it);
  }
}
for (const [w, expected] of [
  ['บทบรรยายโวหาร', 5],
  ['งานบวงสรวง', 3],
  ['ไมค์ตั้งโต๊ะ', 3],
  ['อธิบายเหตุผล', 5],
  ['อารยธรรมโบราณ', 6],
  ['ภาพเสมือน', 3],
  ['การสร้างชาติ', 3],
  ['สำนวนชวนคิด', 4],
  ['ฝนชะช่อมะม่วง', 5],
  ['ระบบประมวลผล', 5],
  ['วรรณคดี', 4],
  ['ห้องกิจกรรม', 4],
  ['บทพรรณนา', 4],
  ['คริปโตกราฟี', 4],
  ['ระบบสมาร์ตโฮม', 5],
  ['ลงมือปฏิบัติ', 5],
  ['เหมันต์', 2],
  ['พยนต์', 2],
  ['สรรพ', 2],
  ['ไถล', 2],
  ['ผลาญ', 2],
  ['ไผท', 2],
]) {
  const item = byWord.get(w);
  assert.ok(item, `word "${w}" must exist in GAME_DATA`);
  assert.equal(api.countWordSyllables(item), expected, `GAME_DATA syllable count for "${w}" (${item.reading}) must be ${expected}`);
}

// Guard: every multi-syllable word in GAME_DATA must have a hyphenated reading
for (const [slug, list] of Object.entries(ctx.window.GAME_DATA.words)) {
  for (const it of list) {
    if (!it || !it.word) continue;
    const r = String(it.reading || '').trim();
    if (!r.includes('-')) {
      const fb = api.countWordSyllables(it);
      assert.equal(fb, 1, `${slug}:"${it.word}" (reading="${r}") counts as ${fb} syllables without hyphenated reading`);
    }
  }
}

// Task 5: Irregular final consonant spans & toggle
const testCasesIrreg = [
  { item: { word: 'ศพ', reading: 'สบ' }, expectedChar: 'พ', expectedMatra: 'kob' },
  { item: { word: 'เสร็จ', reading: 'เส็ด' }, expectedChar: 'จ', expectedMatra: 'kod' },
  { item: { word: 'ควร', reading: 'ควร' }, expectedChar: 'ร', expectedMatra: 'kon' },
  { item: { word: 'สวาท', reading: 'สะ-หวาด' }, expectedChar: 'ท', expectedMatra: 'kod' },
  { item: { word: 'เกตุ', reading: 'เกด' }, expectedChar: 'ตุ', expectedMatra: 'kod' },
  { item: { word: 'ธาตุ', reading: 'ทาด' }, expectedChar: 'ตุ', expectedMatra: 'kod' },
  { item: { word: 'ประสิทธิภาพ', reading: 'ประ-สิท-ธิ-ภาพ' }, expectedChar: 'พ', expectedMatra: 'kob' },
];
for (const tc of testCasesIrreg) {
  const spans = api.findIrregularConsonantSpans(tc.item);
  assert.ok(spans.size >= 1, `${tc.item.word} must detect irregular final consonant`);
  const html = api.formatWordHtml(tc.item, { highlightIrregular: true });
  assert.ok(html.includes(`irreg-${tc.expectedMatra}`), `${tc.item.word} must include class irreg-${tc.expectedMatra}`);
  assert.ok(html.includes(`>${tc.expectedChar}<`), `${tc.item.word} must wrap "${tc.expectedChar}" specifically, got: ${html}`);
  const plain = api.formatWordHtml(tc.item, { highlightIrregular: false });
  assert.equal(plain, tc.item.word, 'highlightIrregular: false must return uncolored text');
}

// Check Prateep (ประทีป) highlights final ป, not initial ป
const prateepHtml = api.formatWordHtml({ word: 'ประทีป', reading: 'ประ-ทีบ' }, { highlightIrregular: true });
assert.ok(prateepHtml.startsWith('ประที<span class="irreg-char irreg-kob"'), `ประทีป must highlight final ป only, got: ${prateepHtml}`);

// Regular words must NOT have irregular spans
for (const reg of [
  { word: 'กด', reading: 'กด' },
  { word: 'สวน', reading: 'สวน' },
  { word: 'สยาม', reading: 'สะ-หยาม' },
  { word: 'รัก', reading: 'รัก' },
  { word: 'ปลาสลิด', reading: 'ปลาสลิด' },
  { word: 'พละกำลัง', reading: 'พละกำลัง' },
  { word: 'กระทู้', reading: 'กระ-ทู้' },
  { word: 'กระแส', reading: 'กระ-แส' },
  { word: 'หลับใหล', reading: 'หลับใหล' },
  { word: 'ไพร', reading: 'ไพร' },
]) {
  const spans = api.findIrregularConsonantSpans(reg);
  assert.equal(spans.size, 0, `${reg.word} is regular and must have 0 irregular spans`);
}

// ทัศนคติ (ทัด-สะ-นะ-คะ-ติ) must highlight ศ only (not sounded ติ)
const thatsaHtml = api.formatWordHtml({ word: 'ทัศนคติ', reading: 'ทัด-สะ-นะ-คะ-ติ' }, { highlightIrregular: true });
assert.ok(thatsaHtml.includes('>ศ<') && !thatsaHtml.includes('>ติ<'), `ทัศนคติ must highlight ศ only, got: ${thatsaHtml}`);

// จรรยาบรรณ must not flag ร inside จรร/บรร as irregular final (only ณ if present)
const chanyaHtml = api.formatWordHtml({ word: 'จรรยาบรรณ', reading: 'จัน-ยา-บัน' }, { highlightIrregular: true });
assert.ok(!chanyaHtml.includes('>ร<'), `จรรยาบรรณ must not highlight ร inside รร, got: ${chanyaHtml}`);

// Per-cell and global syllable visibility + irregular toggle classes in document HTML
const htmlOverrides = api.render100SheetDocument({
  sets: built.sets.slice(0, 1),
  categoriesSummary: '4 หมวด',
  grade: 'all',
  preset: '5x20-portrait',
  showSyllables: true,
  highlightIrregular: false,
  syllableOverrides: { '0:0': false },
});
assert.ok(htmlOverrides.includes('is-irregular-off'), 'must add is-irregular-off when highlightIrregular is false');
assert.ok(htmlOverrides.includes('data-cell-key="0:0"'), 'must render data-cell-key for per-cell toggle');
assert.ok(htmlOverrides.includes('cell-syllable-hidden" data-cell-key="0:0"'), 'override 0:0=false must hide syllable on cell 0');

console.log('✅ All 100-word sheet unit tests passed!');
