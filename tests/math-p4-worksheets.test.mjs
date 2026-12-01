import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const MATH_DIR = path.join(PUBLIC_DIR, 'games', 'math');

const RETIRED_FILES = [
  'decimal-worksheet.html',
  'decimal-hub-worksheet.html',
  'fraction-hub-worksheet.html',
  'geometry-hub-worksheet.html',
  'math-geometry-hub-worksheet.html',
  'bar-chart-worksheet.html',
  'math-data-hub-worksheet.html',
  'clock-media-worksheet.html',
];

const ALLOW_MISSING_MATH_WORKSHEETS = new Set([
  '/games/math/times-table-worksheet.html', // Unpublished stub
]);

function parseStringRecord(filePath, constName) {
  const src = fs.readFileSync(filePath, 'utf8');
  const startRe = new RegExp(`(?:export\\s+)?const\\s+${constName}\\s*:\\s*Record<string,\\s*string>\\s*=\\s*\\{([\\s\\S]*?)\\};`);
  const match = src.match(startRe);
  assert.ok(match, `Could not find ${constName} in ${filePath}`);
  const body = match[1];
  const entries = {};
  const pairRe = /'([^']+)'\s*:\s*'([^']+)'/g;
  let m;
  while ((m = pairRe.exec(body)) !== null) {
    entries[m[1]] = m[2];
  }
  assert.ok(Object.keys(entries).length > 0, `Parsed 0 entries for ${constName}`);
  return entries;
}

function publicUrlToDiskPath(urlPath) {
  assert.ok(urlPath.startsWith('/'), `Expected root-relative URL, got ${urlPath}`);
  return path.join(PUBLIC_DIR, urlPath.slice(1));
}

test('none of the 8 retired math worksheet files exist on disk', () => {
  const existing = RETIRED_FILES.filter((name) => fs.existsSync(path.join(MATH_DIR, name)));
  assert.deepEqual(existing, [], `Retired worksheet files still exist: ${existing.join(', ')}`);
});

test('EXTRA_PAIRS math worksheet targets exist on disk and canonical pairs are mapped', () => {
  const pairsFile = path.join(ROOT, 'src', 'lib', 'edu-hub-worksheet-pairs.ts');
  const extraPairs = parseStringRecord(pairsFile, 'EXTRA_PAIRS');

  assert.equal(
    extraPairs['/games/math/math-24-thinking-media.html'],
    '/games/math/math-24-worksheet.html',
  );
  assert.equal(
    extraPairs['/games/math/mixed-number-media.html'],
    '/games/math/improper-to-mixed-worksheet.html',
  );
  assert.equal(
    extraPairs['/games/math/decimal-media.html'],
    '/games/math/math-decimal-hub-worksheet.html',
  );
  assert.equal(
    extraPairs['/games/math/math-decimal-hub/index.html'],
    '/games/math/math-decimal-hub-worksheet.html',
  );
  assert.equal(
    extraPairs['/games/math/math-fraction-hub/index.html'],
    '/games/math/math-fraction-hub-worksheet.html',
  );
  assert.equal(
    extraPairs['/games/math/angle-media.html'],
    '/games/math/angle-worksheet.html',
  );
  assert.equal(
    extraPairs['/games/math/math-geometry-hub/index.html'],
    '/games/math/rect-area-worksheet.html',
  );
  assert.equal(
    extraPairs['/games/math/bar-chart-media.html'],
    '/games/math/data-chart-worksheet.html',
  );
  assert.equal(
    extraPairs['/games/math/math-data-hub/index.html'],
    '/games/math/data-chart-worksheet.html',
  );
  assert.equal(
    extraPairs['/games/math/math-word-problem-hub/index.html'],
    '/games/math/word-problem-hub-worksheet.html',
  );
  assert.equal(
    extraPairs['/games/math/clock-media.html'],
    '/games/math/clock-worksheet.html',
  );
  assert.equal(
    '/games/math/math-word-problem-media.html' in extraPairs,
    false,
    'Stale entry /games/math/math-word-problem-media.html should be removed',
  );

  const missingTargets = [];
  for (const [mediaUrl, targetUrl] of Object.entries(extraPairs)) {
    if (!targetUrl.startsWith('/games/math/') || !targetUrl.endsWith('-worksheet.html')) continue;
    if (ALLOW_MISSING_MATH_WORKSHEETS.has(targetUrl)) continue;
    if (!fs.existsSync(publicUrlToDiskPath(targetUrl))) {
      missingTargets.push(`${mediaUrl} -> ${targetUrl}`);
    }
  }
  assert.deepEqual(
    missingTargets,
    [],
    `EXTRA_PAIRS has missing math worksheet targets: ${missingTargets.join('; ')}`,
  );
});

test('WORKSHEET_KEY_PATHS entries all resolve to existing files on disk', () => {
  const serviceFile = path.join(ROOT, 'src', 'services', 'worksheet-sets.service.ts');
  const keyPaths = parseStringRecord(serviceFile, 'WORKSHEET_KEY_PATHS');

  assert.equal(keyPaths['rect-area'], '/games/math/rect-area-worksheet.html');
  assert.equal(keyPaths['math/decimal'], '/games/math/math-decimal-hub-worksheet.html');
  assert.equal(keyPaths['math/math-decimal-hub'], '/games/math/math-decimal-hub-worksheet.html');
  assert.equal(keyPaths['math/angle'], '/games/math/angle-worksheet.html');
  assert.equal(keyPaths['math/fraction-pieces'], '/games/math/fraction-pieces-worksheet.html');
  assert.equal(keyPaths['large-numbers-p4'], '/games/math/large-numbers-p4-worksheet.html');
  assert.equal(keyPaths['rounding'], '/games/math/rounding-worksheet.html');
  assert.equal(keyPaths['add-sub-p4'], '/games/math/add-sub-p4-worksheet.html');
  assert.equal(keyPaths['math-word-problem-p4'], '/games/math/word-problem-hub-worksheet.html');
  assert.equal(keyPaths['math/math-fraction-hub'], '/games/math/math-fraction-hub-worksheet.html');
  assert.equal(keyPaths['time-p4'], '/games/math/time-p4-worksheet.html');
  assert.equal(keyPaths['math-data-p4'], '/games/math/data-chart-worksheet.html');

  const missing = Object.entries(keyPaths)
    .filter(([, p]) => !fs.existsSync(publicUrlToDiskPath(p)))
    .map(([k, p]) => `${k} -> ${p}`);
  assert.deepEqual(missing, [], `WORKSHEET_KEY_PATHS points to missing files: ${missing.join('; ')}`);
});

test('zero references to the 8 retired filenames remain in math HTML files', () => {
  const htmlFiles = [];
  for (const entry of fs.readdirSync(MATH_DIR, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.html')) {
      htmlFiles.push(path.join(MATH_DIR, entry.name));
    } else if (entry.isDirectory()) {
      const idx = path.join(MATH_DIR, entry.name, 'index.html');
      if (fs.existsSync(idx)) htmlFiles.push(idx);
    }
  }

  const hits = [];
  for (const file of htmlFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const retired of RETIRED_FILES) {
      const re = new RegExp(`(?<![a-zA-Z0-9-])${retired.replaceAll('.', '\\.')}(?![a-zA-Z0-9-])`);
      if (re.test(content)) {
        hits.push(`${path.relative(ROOT, file)} references ${retired}`);
      }
    }
  }
  assert.deepEqual(hits, [], `Found references to retired worksheets: ${hits.join('; ')}`);
});

function loadLargeNumbersWorksheetApi() {
  const htmlPath = path.join(MATH_DIR, 'large-numbers-p4-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const inlineScript = scriptMatches
    .map((m) => m[1])
    .find((code) => code.includes('LargeNumbersP4Worksheet'));
  assert.ok(inlineScript, 'Could not find inline script exporting LargeNumbersP4Worksheet');

  const elements = new Map();
  const makeEl = (id, defaults = {}) => {
    const el = {
      id,
      value: defaults.value ?? '',
      innerHTML: '',
      textContent: '',
      hidden: false,
      disabled: false,
      dataset: { ...(defaults.dataset || {}) },
      classList: {
        add() {},
        remove() {},
        toggle() {},
      },
      onclick: null,
      onchange: null,
      oninput: null,
    };
    elements.set(id, el);
    return el;
  };
  makeEl('selStyle', { value: 'standard' });
  makeEl('selPageCount', { value: '1' });
  makeEl('selRange', { value: '1m_10m' });
  makeEl('selTopic', { value: 'mixed' });
  makeEl('selCount', { value: '6', dataset: { standardCount: '6' } });
  makeEl('inpSchool', { value: 'โรงเรียนบ้านคำไผ่' });
  makeEl('selTeacher', { value: '' });
  makeEl('btnRandom');
  makeEl('answerStepLabel');
  makeEl('btnAnswerPrev');
  makeEl('btnAnswerNext');
  makeEl('btnAnswers');
  makeEl('btnPrint');
  makeEl('pages');

  const sandbox = {
    console: { log() {}, warn() {}, error: console.error },
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Error,
    encodeURIComponent,
    location: { origin: 'http://localhost', href: 'http://localhost/games/math/large-numbers-p4-worksheet.html', search: '' },
    document: {
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { classList: { add() {}, remove() {}, toggle() {} } },
    },
    KampaiWorksheet: {
      loadTeachers: () => Promise.resolve([]),
      loadSetsModule: () => Promise.reject(new Error('offline unit test')),
      printA4: () => {},
    },
    KampaiQR: {
      toDataUrl: () => 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E',
    },
  };
  sandbox.window = sandbox;

  vm.runInNewContext(inlineScript, sandbox, { filename: 'large-numbers-p4-worksheet.html' });
  assert.ok(sandbox.window.LargeNumbersP4Worksheet, 'window.LargeNumbersP4Worksheet must be exported');
  return sandbox.window.LargeNumbersP4Worksheet;
}

test('LargeNumbersP4Worksheet toThaiWords and toThaiDigits follow Thai reading rules', () => {
  const api = loadLargeNumbersWorksheetApi();
  assert.equal(Object.isFrozen(api), true);
  assert.equal(api.toThaiWords(101001), 'หนึ่งแสนหนึ่งพันเอ็ด');
  assert.equal(api.toThaiWords(2120001), 'สองล้านหนึ่งแสนสองหมื่นเอ็ด');
  assert.equal(api.toThaiWords(9876543), 'เก้าล้านแปดแสนเจ็ดหมื่นหกพันห้าร้อยสี่สิบสาม');
  assert.equal(api.toThaiWords(0), 'ศูนย์');
  assert.equal(api.toThaiWords(200021), 'สองแสนยี่สิบเอ็ด');
  assert.equal(api.toThaiWords(11000001), 'สิบเอ็ดล้านเอ็ด');
  assert.equal(api.toThaiWords(21000000), 'ยี่สิบเอ็ดล้าน');

  assert.equal(api.toThaiDigits(250430), '๒๕๐,๔๓๐');
  assert.equal(api.toThaiDigits(9876543), '๙,๘๗๖,๕๔๓');
});

test('LargeNumbersP4Worksheet formatPlaceValue returns accurate place-value breakdown', () => {
  const api = loadLargeNumbersWorksheetApi();

  const pv6 = api.formatPlaceValue(250430);
  assert.deepEqual(
    Array.from(pv6.columns, (c) => c.name),
    ['ล้าน', 'แสน', 'หมื่น', 'พัน', 'ร้อย', 'สิบ', 'หน่วย'],
  );
  assert.deepEqual(
    Array.from(pv6.columns, (c) => c.digit),
    [0, 2, 5, 0, 4, 3, 0],
  );
  assert.equal(pv6.expandedForm, '200,000 + 50,000 + 400 + 30');
  assert.equal(pv6.sumCheck, 250430);

  const pv7 = api.formatPlaceValue(9876543);
  assert.equal(pv7.columns.length, 7);
  assert.equal(pv7.expandedForm, '9,000,000 + 800,000 + 70,000 + 6,000 + 500 + 40 + 3');
  assert.equal(pv7.sumCheck, 9876543);

  const pv8 = api.formatPlaceValue(24508310);
  assert.equal(pv8.columns.length, 8);
  assert.equal(pv8.columns[0].name, 'สิบล้าน');
  assert.equal(pv8.columns[0].value, 20000000);
  assert.equal(pv8.sumCheck, 24508310);
});

test('LargeNumbersP4Worksheet generateProblem produces non-duplicate compare/order and valid place_value/read_write', () => {
  const api = loadLargeNumbersWorksheetApi();
  let seed = 4202569;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + (seed % (max - min + 1));
    },
  };

  for (const range of ['100k_1m', '1m_10m', 'over_10m']) {
    const usedCompare = new Set();
    for (let i = 0; i < 15; i++) {
      const p = api.generateProblem('compare', range, { rng: detRng, usedKeys: usedCompare });
      assert.equal(p.type, 'compare');
      assert.notEqual(p.a, p.b, `compare pair must not be equal (${p.a} vs ${p.b})`);
      assert.equal(p.symbol, p.a > p.b ? '>' : '<');
      assert.ok(p.firstDiffPlace && p.firstDiffIndex >= 0);
      assert.notEqual(p.digitA, p.digitB);
    }
    assert.equal(usedCompare.size, 15, `expected 15 unique compare keys in ${range}`);

    const usedOrder = new Set();
    for (let i = 0; i < 15; i++) {
      const p = api.generateProblem('order', range, { rng: detRng, usedKeys: usedOrder });
      assert.equal(p.type, 'order');
      assert.equal(p.numbers.length, 4);
      assert.equal(new Set(p.numbers).size, 4, `order must contain 4 distinct numbers: ${p.numbers}`);
      const expectedSorted = [...p.numbers].sort((x, y) => (p.direction === 'asc' ? x - y : y - x));
      assert.deepEqual(Array.from(p.sorted), expectedSorted);
      assert.notDeepEqual(Array.from(p.numbers), Array.from(p.sorted), 'order prompt numbers must be shuffled, not pre-sorted');
    }
    assert.equal(usedOrder.size, 15, `expected 15 unique order keys in ${range}`);

    const usedPV = new Set();
    for (let i = 0; i < 10; i++) {
      const p = api.generateProblem('place_value', range, { rng: detRng, usedKeys: usedPV });
      assert.equal(p.type, 'place_value');
      assert.equal(p.breakdown.sumCheck, p.number);
      const col = p.breakdown.columns[p.targetIndex];
      assert.equal(p.targetDigit, col.digit);
      assert.equal(p.targetPlaceName, col.name);
      assert.equal(p.targetValue, col.value);
    }

    const usedRW = new Set();
    for (let i = 0; i < 10; i++) {
      const p = api.generateProblem('read_write', range, { rng: detRng, usedKeys: usedRW });
      assert.equal(p.type, 'read_write');
      assert.equal(p.thaiDigits, api.toThaiDigits(p.number));
      assert.equal(p.thaiWords, api.toThaiWords(p.number));
    }
  }
});

function loadRoundingWorksheetContext() {
  const htmlPath = path.join(MATH_DIR, 'rounding-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const inlineScript = scriptMatches
    .map((m) => m[1])
    .find((code) => code.includes('RoundingWorksheet'));
  assert.ok(inlineScript, 'Could not find inline script exporting RoundingWorksheet');

  const elements = new Map();
  const makeEl = (id, defaults = {}) => {
    const el = {
      id,
      value: defaults.value ?? '',
      innerHTML: '',
      textContent: '',
      hidden: false,
      disabled: false,
      dataset: { ...(defaults.dataset || {}) },
      classList: {
        add() {},
        remove() {},
        toggle() {},
      },
      onclick: null,
      onchange: null,
      oninput: null,
    };
    elements.set(id, el);
    return el;
  };
  makeEl('selStyle', { value: 'standard' });
  makeEl('selPageCount', { value: '1' });
  makeEl('selTopic', { value: 'mixed' });
  makeEl('selCount', { value: '6', dataset: { standardCount: '6' } });
  makeEl('inpSchool', { value: 'โรงเรียนบ้านคำไผ่' });
  makeEl('selTeacher', { value: '' });
  makeEl('btnRandom');
  makeEl('answerStepLabel');
  makeEl('btnAnswerPrev');
  makeEl('btnAnswerNext');
  makeEl('btnAnswers');
  makeEl('btnPrint');
  makeEl('pages');

  const sandbox = {
    console: { log() {}, warn() {}, error: console.error },
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Error,
    encodeURIComponent,
    location: { origin: 'http://localhost', href: 'http://localhost/games/math/rounding-worksheet.html', search: '' },
    document: {
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { classList: { add() {}, remove() {}, toggle() {} } },
    },
    KampaiWorksheet: {
      loadTeachers: () => Promise.resolve([]),
      loadSetsModule: () => Promise.reject(new Error('offline unit test')),
      printA4: () => {},
    },
    KampaiQR: {
      toDataUrl: () => 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E',
    },
  };
  sandbox.window = sandbox;

  vm.runInNewContext(inlineScript, sandbox, { filename: 'rounding-worksheet.html' });
  assert.ok(sandbox.window.RoundingWorksheet, 'window.RoundingWorksheet must be exported');
  return { api: sandbox.window.RoundingWorksheet, elements, render: sandbox.window.render };
}

test('RoundingWorksheet roundToPlace handles half-up, round-down, and carry-cascade boundaries', () => {
  const { api } = loadRoundingWorksheetContext();
  assert.equal(Object.isFrozen(api), true);

  assert.deepEqual(
    { ...api.roundToPlace(450, 100) },
    {
      value: 450,
      place: 100,
      lower: 400,
      mid: 450,
      upper: 500,
      decisionDigit: 5,
      direction: 'up',
      result: 500,
    },
  );

  assert.deepEqual(
    { ...api.roundToPlace(449, 100) },
    {
      value: 449,
      place: 100,
      lower: 400,
      mid: 450,
      upper: 500,
      decisionDigit: 4,
      direction: 'down',
      result: 400,
    },
  );

  assert.deepEqual(
    { ...api.roundToPlace(999600, 1000) },
    {
      value: 999600,
      place: 1000,
      lower: 999000,
      mid: 999500,
      upper: 1000000,
      decisionDigit: 6,
      direction: 'up',
      result: 1000000,
    },
  );

  const edge10 = api.roundToPlace(75, 10);
  assert.equal(edge10.decisionDigit, 5);
  assert.equal(edge10.direction, 'up');
  assert.equal(edge10.result, 80);

  const edge1m = api.roundToPlace(2500000, 1000000);
  assert.equal(edge1m.lower, 2000000);
  assert.equal(edge1m.mid, 2500000);
  assert.equal(edge1m.upper, 3000000);
  assert.equal(edge1m.decisionDigit, 5);
  assert.equal(edge1m.direction, 'up');
  assert.equal(edge1m.result, 3000000);
});

test('RoundingWorksheet generateRoundingProblem produces valid rounding and exact-quotient estimate_op problems', () => {
  const { api } = loadRoundingWorksheetContext();
  let seed = 7102569;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + (seed % (max - min + 1));
    },
  };

  for (const topic of ['tens', 'hundreds', 'thousands', 'large_places']) {
    const used = new Set();
    for (let i = 0; i < 15; i++) {
      const p = api.generateRoundingProblem(topic, { rng: detRng, usedKeys: used, index: i });
      assert.equal(p.kind, 'round');
      const expected = api.roundToPlace(p.value, p.place);
      assert.equal(p.result, expected.result);
      assert.equal(p.lower, expected.lower);
      assert.equal(p.mid, expected.mid);
      assert.equal(p.upper, expected.upper);
      assert.equal(p.decisionDigit, expected.decisionDigit);
      assert.equal(p.direction, expected.direction);
      assert.notEqual(p.value % p.place, 0, `generated value ${p.value} should not already be exact multiple of ${p.place}`);
    }
    assert.equal(used.size, 15, `expected 15 unique keys for topic ${topic}`);
  }

  const usedEst = new Set();
  const seenOps = new Set();
  for (let i = 0; i < 24; i++) {
    const p = api.generateRoundingProblem('estimate_op', { rng: detRng, usedKeys: usedEst, index: i });
    assert.equal(p.kind, 'estimate_op');
    seenOps.add(p.op);
    assert.equal(p.approxA, api.roundToPlace(p.a, p.placeA).result);
    assert.equal(p.approxB, p.placeB > 1 ? api.roundToPlace(p.b, p.placeB).result : p.b);
    if (p.op === 'add') {
      assert.equal(p.approxResult, p.approxA + p.approxB);
    } else if (p.op === 'sub') {
      assert.ok(p.a >= p.b && p.approxA >= p.approxB);
      assert.equal(p.approxResult, p.approxA - p.approxB);
    } else if (p.op === 'mul') {
      assert.equal(p.approxResult, p.approxA * p.approxB);
    } else if (p.op === 'div') {
      assert.ok(p.approxB > 0);
      assert.equal(p.approxA % p.approxB, 0, `division estimate must yield exact integer quotient: ${p.approxA} / ${p.approxB}`);
      assert.equal(p.approxResult, p.approxA / p.approxB);
      assert.equal(Number.isInteger(p.approxResult), true);
    }
  }
  assert.deepEqual([...seenOps].sort(), ['add', 'div', 'mul', 'sub']);
  assert.equal(usedEst.size, 24);
});

test('RoundingWorksheet renders inline SVG number line for rounding questions and 2-step scaffold for estimate_op', () => {
  const { elements, render } = loadRoundingWorksheetContext();

  elements.get('selTopic').value = 'hundreds';
  elements.get('selCount').value = '6';
  render();
  const htmlRound = elements.get('pages').innerHTML;
  const svgMatches = htmlRound.match(/<svg\b[^>]*class="[^"]*nl-svg[^"]*"/g) || [];
  assert.equal(svgMatches.length, 6, 'expected 6 inline SVG number lines for 6 rounding questions');
  assert.match(htmlRound, /เลขโดดทางขวา/);
  assert.match(htmlRound, /ปัดลง \(0–4\)/);
  assert.match(htmlRound, /ปัดขึ้น \(5–9\)/);

  elements.get('selTopic').value = 'estimate_op';
  elements.get('selCount').value = '6';
  render();
  const htmlEst = elements.get('pages').innerHTML;
  assert.match(htmlEst, /ประมาณแต่ละจำนวน/);
  assert.match(htmlEst, /ผลลัพธ์โดยประมาณ/);
});

function loadAddSubP4WorksheetContext() {
  const htmlPath = path.join(MATH_DIR, 'add-sub-p4-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const inlineScript = scriptMatches
    .map((m) => m[1])
    .find((code) => code.includes('AddSubP4Worksheet'));
  assert.ok(inlineScript, 'Could not find inline script exporting AddSubP4Worksheet');

  const elements = new Map();
  const makeEl = (id, defaults = {}) => {
    const el = {
      id,
      value: defaults.value ?? '',
      innerHTML: '',
      textContent: '',
      hidden: false,
      disabled: false,
      dataset: { ...(defaults.dataset || {}) },
      classList: {
        add() {},
        remove() {},
        toggle() {},
      },
      onclick: null,
      onchange: null,
      oninput: null,
    };
    elements.set(id, el);
    return el;
  };
  makeEl('selStyle', { value: 'standard' });
  makeEl('selPageCount', { value: '1' });
  makeEl('selTopic', { value: 'mixed' });
  makeEl('selCount', { value: '6', dataset: { standardCount: '6' } });
  makeEl('inpSchool', { value: 'โรงเรียนบ้านคำไผ่' });
  makeEl('selTeacher', { value: '' });
  makeEl('btnRandom');
  makeEl('answerStepLabel');
  makeEl('btnAnswerPrev');
  makeEl('btnAnswerNext');
  makeEl('btnAnswers');
  makeEl('btnPrint');
  makeEl('pages');

  const sandbox = {
    console: { log() {}, warn() {}, error: console.error },
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Error,
    encodeURIComponent,
    location: { origin: 'http://localhost', href: 'http://localhost/games/math/add-sub-p4-worksheet.html', search: '' },
    document: {
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { classList: { add() {}, remove() {}, toggle() {} } },
    },
    KampaiWorksheet: {
      loadTeachers: () => Promise.resolve([]),
      loadSetsModule: () => Promise.reject(new Error('offline unit test')),
      printA4: () => {},
    },
    KampaiQR: {
      toDataUrl: () => 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E',
    },
  };
  sandbox.window = sandbox;

  vm.runInNewContext(inlineScript, sandbox, { filename: 'add-sub-p4-worksheet.html' });
  assert.ok(sandbox.window.AddSubP4Worksheet, 'window.AddSubP4Worksheet must be exported');
  return { api: sandbox.window.AddSubP4Worksheet, elements, render: sandbox.window.render };
}

test('AddSubP4Worksheet traceVerticalSub traces borrow across all zeros accurately', () => {
  const { api } = loadAddSubP4WorksheetContext();
  assert.equal(Object.isFrozen(api), true);

  const sub = api.traceVerticalSub(500000, 184325);
  assert.equal(sub.result, 315675);
  assert.deepEqual(Array.from(sub.topDigits), [5, 0, 0, 0, 0, 0]);
  assert.deepEqual(Array.from(sub.bottomDigits), [1, 8, 4, 3, 2, 5]);
  assert.deepEqual(Array.from(sub.topAdjusted), [4, 9, 9, 9, 9, 10]);
  assert.deepEqual(Array.from(sub.borrowed), [true, true, true, true, true, false]);
  assert.deepEqual(Array.from(sub.receivedBorrow), [false, true, true, true, true, true]);
  assert.deepEqual(Array.from(sub.resultDigits), [3, 1, 5, 6, 7, 5]);
  assert.equal(sub.borrowAcrossZero, true);
  assert.equal(sub.result + 184325, 500000);

  const subMixed = api.traceVerticalSub(402150, 168425);
  assert.equal(subMixed.result, 233725);
  assert.deepEqual(Array.from(subMixed.topAdjusted), [3, 9, 11, 11, 4, 10]);
  assert.deepEqual(Array.from(subMixed.borrowed), [true, true, true, false, true, false]);
  assert.equal(subMixed.borrowAcrossZero, true);
});

test('AddSubP4Worksheet traceVerticalAdd traces multi-column carry overflow accurately', () => {
  const { api } = loadAddSubP4WorksheetContext();

  const add = api.traceVerticalAdd(999999, 123456);
  assert.equal(add.result, 1123455);
  assert.deepEqual(Array.from(add.resultDigits), [1, 1, 2, 3, 4, 5, 5]);
  assert.deepEqual(Array.from(add.carryOut), [0, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(Array.from(add.carryIn), [1, 1, 1, 1, 1, 1, 0]);
  assert.equal(add.carryCount, 6);

  const add2 = api.traceVerticalAdd(245680, 178540);
  assert.equal(add2.result, 424220);
  assert.deepEqual(Array.from(add2.resultDigits), [4, 2, 4, 2, 2, 0]);
  assert.deepEqual(Array.from(add2.carryOut), [0, 1, 1, 1, 1, 0]);
  assert.deepEqual(Array.from(add2.carryIn), [1, 1, 1, 1, 0, 0]);
});

test('AddSubP4Worksheet generateProblem covers add, sub, and all 4 unknown-box bar model forms', () => {
  const { api } = loadAddSubP4WorksheetContext();
  let seed = 8802569;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + (seed % (max - min + 1));
    },
  };

  const usedAdd = new Set();
  for (let i = 0; i < 12; i++) {
    const p = api.generateProblem('add', { rng: detRng, usedKeys: usedAdd, index: i });
    assert.equal(p.topic, 'add');
    assert.ok(p.a > 100000 || p.b > 100000, 'add operands must include > 100,000');
    assert.equal(p.trace.result, p.a + p.b);
    assert.ok(p.trace.carryCount >= 1, 'add problems must require carrying');
  }
  assert.equal(usedAdd.size, 12);

  const usedSub = new Set();
  let acrossZeroCount = 0;
  for (let i = 0; i < 12; i++) {
    const p = api.generateProblem('sub', { rng: detRng, usedKeys: usedSub, index: i });
    assert.equal(p.topic, 'sub');
    assert.ok(p.a > 100000 && p.a > p.b, 'sub must have a > 100,000 and a > b');
    assert.equal(p.trace.result, p.a - p.b);
    assert.ok(p.trace.borrowCount >= 1, 'sub problems must require borrowing');
    if (p.trace.borrowAcrossZero) acrossZeroCount++;
  }
  assert.equal(usedSub.size, 12);
  assert.ok(acrossZeroCount >= 3, 'sub problems should regularly include borrow-across-zero');

  const usedUnk = new Set();
  const seenForms = new Set();
  for (let i = 0; i < 16; i++) {
    const p = api.generateProblem('unknown', { rng: detRng, usedKeys: usedUnk, index: i });
    assert.equal(p.topic, 'unknown');
    seenForms.add(p.form);
    assert.ok(Number.isInteger(p.unknownValue) && p.unknownValue > 0, `unknownValue must be positive integer: ${p.unknownValue}`);
    if (p.form === 'add_left') {
      assert.equal(p.unknownValue + p.b, p.c);
      assert.equal(p.solveOp, '-');
    } else if (p.form === 'add_right') {
      assert.equal(p.a + p.unknownValue, p.c);
      assert.equal(p.solveOp, '-');
    } else if (p.form === 'sub_left') {
      assert.equal(p.unknownValue - p.b, p.c);
      assert.equal(p.solveOp, '+');
    } else if (p.form === 'sub_right') {
      assert.equal(p.a - p.unknownValue, p.c);
      assert.equal(p.solveOp, '-');
    } else {
      assert.fail(`Unexpected unknown form: ${p.form}`);
    }
  }
  assert.deepEqual([...seenForms].sort(), ['add_left', 'add_right', 'sub_left', 'sub_right']);
  assert.equal(usedUnk.size, 16);
});

test('AddSubP4Worksheet renders vertical column grid for add/sub and inline SVG bar model for unknown', () => {
  const { elements, render } = loadAddSubP4WorksheetContext();

  elements.get('selTopic').value = 'sub';
  elements.get('selCount').value = '6';
  render();
  const htmlSub = elements.get('pages').innerHTML;
  assert.match(htmlSub, /class="[^"]*va-grid[^"]*"/);
  assert.match(htmlSub, /class="[^"]*va-carry-row[^"]*"/);
  assert.match(htmlSub, /ตรวจ:/);

  elements.get('selTopic').value = 'unknown';
  elements.get('selCount').value = '6';
  render();
  const htmlUnk = elements.get('pages').innerHTML;
  const svgMatches = htmlUnk.match(/<svg\b[^>]*class="[^"]*bm-svg[^"]*"/g) || [];
  assert.equal(svgMatches.length, 6, 'expected 6 inline SVG bar models for 6 unknown questions');
  assert.match(htmlUnk, /class="[^"]*bm-eq-line[^"]*"/);
  assert.match(htmlUnk.replace(/<[^>]+>/g, ''), /□\s*=/);
});

function loadWordProblemP4WorksheetContext() {
  const htmlPath = path.join(MATH_DIR, 'word-problem-hub-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const inlineScript = scriptMatches
    .map((m) => m[1])
    .find((code) => code.includes('WordProblemP4Worksheet'));
  assert.ok(inlineScript, 'Could not find inline script exporting WordProblemP4Worksheet');

  const elements = new Map();
  const makeEl = (id, defaults = {}) => {
    const el = {
      id,
      value: defaults.value ?? '',
      innerHTML: '',
      textContent: '',
      hidden: false,
      disabled: false,
      dataset: { ...(defaults.dataset || {}) },
      classList: {
        add() {},
        remove() {},
        toggle() {},
      },
      onclick: null,
      onchange: null,
      oninput: null,
    };
    elements.set(id, el);
    return el;
  };
  makeEl('selStyle', { value: 'standard' });
  makeEl('selPageCount', { value: '1' });
  makeEl('selTopic', { value: 'mixed' });
  makeEl('selCount', { value: '5', dataset: { standardCount: '5' } });
  makeEl('inpSchool', { value: 'โรงเรียนบ้านคำไผ่' });
  makeEl('selTeacher', { value: '' });
  makeEl('btnRandom');
  makeEl('answerStepLabel');
  makeEl('btnAnswerPrev');
  makeEl('btnAnswerNext');
  makeEl('btnAnswers');
  makeEl('btnPrint');
  makeEl('pages');

  const sandbox = {
    console: { log() {}, warn() {}, error: console.error },
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Error,
    RangeError,
    encodeURIComponent,
    location: { origin: 'http://localhost', href: 'http://localhost/games/math/word-problem-hub-worksheet.html', search: '' },
    document: {
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { classList: { add() {}, remove() {}, toggle() {} } },
    },
    KampaiWorksheet: {
      loadTeachers: () => Promise.resolve([]),
      loadSetsModule: () => Promise.reject(new Error('offline unit test')),
      printA4: () => {},
    },
    KampaiQR: {
      toDataUrl: () => 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E',
    },
  };
  sandbox.window = sandbox;

  vm.runInNewContext(inlineScript, sandbox, { filename: 'word-problem-hub-worksheet.html' });
  assert.ok(sandbox.window.WordProblemP4Worksheet, 'window.WordProblemP4Worksheet must be exported');
  return { api: sandbox.window.WordProblemP4Worksheet, elements, render: sandbox.window.render, html };
}

test('word-problem-hub-worksheet.html has zero garbled text or invalid Grade 4 indicator', () => {
  const htmlPath = path.join(MATH_DIR, 'word-problem-hub-worksheet.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.equal(html.includes('แอปple'), false, 'Found mixed-language typo แอปple');
  assert.equal(html.includes('ط'), false, 'Found garbled Arabic character ط');
  assert.equal(html.includes('ค 1.2 ป.4/1'), false, 'Found invalid indicator ค 1.2 ป.4/1');
  assert.match(html, /ค 1\.1 ป\.4\/10/);
  assert.match(html, /ค 1\.1 ป\.4\/11/);
  assert.match(html, /ค 1\.1 ป\.4\/12/);
});

test('WordProblemP4Worksheet evaluateOrderOfOps strictly follows PEMDAS and rejects invalid steps', () => {
  const { api } = loadWordProblemP4WorksheetContext();
  assert.equal(Object.isFrozen(api), true);

  assert.equal(api.evaluateOrderOfOps('20 + 15 × 4'), 80);
  assert.equal(api.evaluateOrderOfOps('(20 + 15) × 4'), 140);
  assert.equal(api.evaluateOrderOfOps('100 − 48 ÷ 6'), 92);
  assert.equal(api.evaluateOrderOfOps('120 ÷ 6 × 4'), 80);
  assert.equal(api.evaluateOrderOfOps('100 − 30 − 20'), 50);
  assert.equal(api.evaluateOrderOfOps('(1,200 + 800) ÷ 4'), 500);
  assert.equal(api.evaluateOrderOfOps('450 × 4 − 1,200'), 600);

  assert.throws(() => api.evaluateOrderOfOps('10 ÷ 3'), /integer|ลงตัว|หาร/i);
  assert.throws(() => api.evaluateOrderOfOps('20 − 35 + 50'), /negative|ติดลบ/i);
  assert.throws(() => api.evaluateOrderOfOps('100 ÷ 0'), /zero|ศูนย์|0/i);
  assert.throws(() => api.evaluateOrderOfOps('(20 + 15 × 4'));
});

test('WordProblemP4Worksheet generates 50 valid order_paren, 50 order_noparen, and 50 word_2step items', () => {
  const { api } = loadWordProblemP4WorksheetContext();
  let seed = 9902569;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + (seed % (max - min + 1));
    },
  };

  const usedParen = new Set();
  for (let i = 0; i < 50; i++) {
    const p = api.generateMixedOps('order_paren', detRng, usedParen);
    assert.equal(p.kind, 'order_paren');
    assert.ok(p.expr.includes('(') && p.expr.includes(')'), `order_paren must contain parentheses: ${p.expr}`);
    assert.ok(Number.isInteger(p.answer) && p.answer > 0, `answer must be positive integer: ${p.answer}`);
    assert.ok(Number.isInteger(p.step1Result) && p.step1Result >= 0, `step1Result invalid: ${p.step1Result}`);
    assert.equal(api.evaluateOrderOfOps(p.expr), p.answer, `evaluateOrderOfOps mismatch for ${p.expr}`);
    assert.equal(api.evaluateOrderOfOps(p.step1Expr), p.step1Result, `step1Expr mismatch for ${p.step1Expr}`);
    assert.equal(api.evaluateOrderOfOps(p.step2Expr), p.answer, `step2Expr mismatch for ${p.step2Expr}`);
  }
  assert.equal(usedParen.size, 50);

  const usedNoParen = new Set();
  let rightPrecedenceCount = 0;
  for (let i = 0; i < 50; i++) {
    const p = api.generateMixedOps('order_noparen', detRng, usedNoParen);
    assert.equal(p.kind, 'order_noparen');
    assert.equal(p.expr.includes('(') || p.expr.includes(')'), false, `order_noparen must not have parentheses: ${p.expr}`);
    assert.match(p.expr, /[×÷]/, `order_noparen must include × or ÷: ${p.expr}`);
    assert.match(p.expr, /[+−]/, `order_noparen must include + or −: ${p.expr}`);
    if (/^[0-9,]+\s*[+−]\s*[0-9,]+\s*[×÷]/.test(p.expr)) rightPrecedenceCount++;
    assert.ok(Number.isInteger(p.answer) && p.answer > 0, `answer must be positive integer: ${p.answer}`);
    assert.ok(Number.isInteger(p.step1Result) && p.step1Result >= 0, `step1Result invalid: ${p.step1Result}`);
    assert.equal(api.evaluateOrderOfOps(p.expr), p.answer, `evaluateOrderOfOps mismatch for ${p.expr}`);
    assert.equal(api.evaluateOrderOfOps(p.step1Expr), p.step1Result, `step1Expr mismatch for ${p.step1Expr}`);
    assert.equal(api.evaluateOrderOfOps(p.step2Expr), p.answer, `step2Expr mismatch for ${p.step2Expr}`);
  }
  assert.equal(usedNoParen.size, 50);
  assert.ok(rightPrecedenceCount >= 20, `expected >=20 right-side ×/÷ precedence items, got ${rightPrecedenceCount}`);

  const usedWord = new Set();
  const seenTemplates = new Set();
  const seenStories = new Set();
  const allowedThaiUnitRe = /^[\u0E00-\u0E7F]+(?:\s+[\u0E00-\u0E7F]+)*$/;
  for (let i = 0; i < 50; i++) {
    const p = api.generateTwoStepWordProblem(detRng, usedWord);
    assert.equal(p.kind, 'word_2step');
    assert.ok(p.story && p.story.length >= 25, `story too short: ${p.story}`);
    assert.equal(p.story.includes('แอปple') || p.story.includes('ط'), false);
    assert.ok(Number.isInteger(p.answer) && p.answer > 0, `word_2step answer must be positive integer: ${p.answer}`);
    assert.ok(p.unit && allowedThaiUnitRe.test(p.unit), `expected realistic Thai unit, got: "${p.unit}"`);
    assert.equal(api.evaluateOrderOfOps(p.expr), p.answer, `word_2step expr mismatch: ${p.expr} !== ${p.answer}`);
    assert.equal(api.evaluateOrderOfOps(p.step1Expr), p.step1Result, `word_2step step1 mismatch: ${p.step1Expr}`);
    assert.equal(api.evaluateOrderOfOps(p.step2Expr), p.answer, `word_2step step2 mismatch: ${p.step2Expr}`);
    seenTemplates.add(p.templateId);
    seenStories.add(p.story);
  }
  assert.equal(seenStories.size, 50, 'expected 50 non-repeating stories');
  assert.ok(seenTemplates.size >= 12, `expected >= 12 distinct story templates, got ${seenTemplates.size}`);

  const usedCreate = new Set();
  for (let i = 0; i < 15; i++) {
    const p = api.generateProblem('create_problem', { rng: detRng, usedKeys: usedCreate, index: i });
    assert.equal(p.kind, 'create_problem');
    assert.ok(p.equation.includes('= □'), `create_problem equation must include = □: ${p.equation}`);
    assert.equal(api.evaluateOrderOfOps(p.expr), p.answer);
    assert.ok(p.sampleStory && p.sampleStory.length >= 25);
    assert.ok(p.unit && allowedThaiUnitRe.test(p.unit));
  }
  assert.equal(usedCreate.size, 15);
});

test('WordProblemP4Worksheet renders calculation funnel, 4-step word scaffold, and create-problem scaffold', () => {
  const { elements, render } = loadWordProblemP4WorksheetContext();

  elements.get('selTopic').value = 'order_noparen';
  elements.get('selCount').value = '6';
  render();
  const htmlOps = elements.get('pages').innerHTML;
  assert.match(htmlOps, /class="[^"]*ops-funnel[^"]*"/);
  assert.match(htmlOps, /ขั้นที่ 1/);
  assert.match(htmlOps, /ขั้นที่ 2/);

  elements.get('selTopic').value = 'word_2step';
  elements.get('selCount').value = '5';
  render();
  const htmlWord = elements.get('pages').innerHTML;
  assert.match(htmlWord, /class="[^"]*wp-steps[^"]*"/);
  assert.match(htmlWord, /① ประโยคสัญลักษณ์/);
  assert.match(htmlWord, /② ขั้นที่ 1/);
  assert.match(htmlWord, /③ ขั้นที่ 2/);
  assert.match(htmlWord, /④ ตอบ/);

  elements.get('selTopic').value = 'create_problem';
  elements.get('selCount').value = '5';
  render();
  const htmlCreate = elements.get('pages').innerHTML;
  assert.match(htmlCreate, /class="[^"]*cp-eq[^"]*"/);
  assert.match(htmlCreate, /class="[^"]*cp-story-lines[^"]*"/);
});

test('WordProblemP4Worksheet pairs Thai item classifiers accurately across 100 word_2step items and keeps create_mul_sub answers positive', () => {
  const { api } = loadWordProblemP4WorksheetContext();
  let seed = 4202569;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + (seed % (max - min + 1));
    },
  };

  const expectedClassifiers = [
    { templateId: 'budget_remaining_buy', item: 'สมุดกราฟ', unit: 'เล่ม' },
    { templateId: 'budget_remaining_buy', item: 'แฟ้มเอกสาร', unit: 'อัน' },
    { templateId: 'budget_remaining_buy', item: 'ปากกาเจล', unit: 'ด้าม' },
    { templateId: 'budget_remaining_buy', item: 'ยางลบ', unit: 'ก้อน' },
    { templateId: 'market_buy_change', item: 'เสื้อนักเรียน', unit: 'ตัว' },
    { templateId: 'market_buy_change', item: 'รองเท้านักเรียน', unit: 'คู่' },
    { templateId: 'market_buy_change', item: 'กระเป๋านักเรียน', unit: 'ใบ' },
    { templateId: 'market_buy_change', item: 'ชุดพละ', unit: 'ชุด' },
    { templateId: 'market_buy_change', item: 'ผ้าห่ม', unit: 'ผืน' },
  ];

  const usedWord = new Set();
  let marketCount = 0;
  let budgetCount = 0;

  for (let i = 0; i < 100; i++) {
    const p = api.generateTwoStepWordProblem(detRng, usedWord);
    assert.equal(p.kind, 'word_2step');

    if (p.templateId === 'market_buy_change') {
      marketCount++;
      const matched = expectedClassifiers.filter((c) => c.templateId === 'market_buy_change' && p.story.includes(c.item));
      assert.equal(matched.length, 1, `Expected exactly one known market item in story: ${p.story}`);
      const { item, unit } = matched[0];
      assert.match(
        p.story,
        new RegExp(`${item} \\d+ ${unit} ราคา${unit}ละ`),
        `Mismatched Thai classifier for ${item} in market_buy_change: ${p.story}`,
      );
    }

    if (p.templateId === 'budget_remaining_buy') {
      budgetCount++;
      const matched = expectedClassifiers.filter((c) => c.templateId === 'budget_remaining_buy' && p.story.includes(c.item));
      assert.equal(matched.length, 1, `Expected exactly one known budget item in story: ${p.story}`);
      const { item, unit } = matched[0];
      assert.equal(p.unit, unit, `Expected unit "${unit}" for "${item}", got "${p.unit}"`);
      assert.match(
        p.story,
        new RegExp(`${item}ราคา${unit}ละ \\d+ บาท ได้กี่${unit}$`),
        `Mismatched Thai classifier for ${item} in budget_remaining_buy: ${p.story}`,
      );
    }
  }

  assert.ok(marketCount >= 1, `Expected market_buy_change to appear in 100 items, got ${marketCount}`);
  assert.ok(budgetCount >= 1, `Expected budget_remaining_buy to appear in 100 items, got ${budgetCount}`);

  // Also explicitly verify every create_mul_sub draw (including min-bound rng) produces a positive integer answer
  const minBoundRng = { randomInt: (min) => min };
  const minCreateMulSub = api.generateProblem('create_problem', { rng: minBoundRng, index: 0 });
  assert.ok(minCreateMulSub.answer > 0, `Expected positive answer at min bounds, got ${minCreateMulSub.answer}`);
  assert.equal(api.evaluateOrderOfOps(minCreateMulSub.expr), minCreateMulSub.answer);

  const usedCreateMulSub = new Set();
  for (let i = 0; i < 30; i++) {
    const p = api.generateProblem('create_problem', { rng: detRng, usedKeys: usedCreateMulSub, index: i * 5 });
    assert.ok(Number.isInteger(p.answer) && p.answer > 0, `Expected positive integer answer, got ${p.answer}`);
    assert.ok(p.step1Result > p.answer, `Expected step1Result (${p.step1Result}) > answer (${p.answer}) for ${p.expr}`);
    assert.equal(api.evaluateOrderOfOps(p.expr), p.answer);
  }
});

function loadFractionHubWorksheetContext() {
  const htmlPath = path.join(MATH_DIR, 'math-fraction-hub-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const inlineScript = scriptMatches
    .map((m) => m[1])
    .find((code) => code.includes('__FRACTION_HUB_TEST__'));
  assert.ok(inlineScript, 'Could not find inline script exporting __FRACTION_HUB_TEST__');

  const elements = new Map();
  const makeEl = (id, defaults = {}) => {
    const el = {
      id,
      value: defaults.value ?? '',
      innerHTML: '',
      textContent: '',
      hidden: false,
      disabled: false,
      dataset: { ...(defaults.dataset || {}) },
      classList: {
        add() {},
        remove() {},
        toggle() {},
      },
      querySelector() { return null; },
      onclick: null,
      onchange: null,
      oninput: null,
    };
    elements.set(id, el);
    return el;
  };
  makeEl('selStyle', { value: 'standard' });
  makeEl('selPageCount', { value: '1' });
  makeEl('selLevel', { value: 'mid' });
  makeEl('selTopic', { value: 'mixed' });
  makeEl('selCount', { value: '6', dataset: { standardCount: '6' } });
  makeEl('inpSchool', { value: 'โรงเรียนบ้านคำไผ่' });
  makeEl('selTeacher', { value: '' });
  makeEl('btnRandom');
  makeEl('answerStepLabel');
  makeEl('btnAnswerPrev');
  makeEl('btnAnswerNext');
  makeEl('btnAnswers');
  makeEl('btnPrint');
  makeEl('pages');

  const sandbox = {
    console: { log() {}, warn() {}, error: console.error },
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Error,
    RangeError,
    URLSearchParams,
    encodeURIComponent,
    location: { origin: 'http://localhost', href: 'http://localhost/games/math/math-fraction-hub-worksheet.html', search: '' },
    document: {
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { classList: { add() {}, remove() {}, toggle() {} } },
    },
    KampaiWorksheet: {
      loadTeachers: () => Promise.resolve([]),
      loadSetsModule: () => Promise.reject(new Error('offline unit test')),
      printA4: () => {},
    },
    KampaiQR: {
      toDataUrl: () => 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E',
    },
  };
  sandbox.window = sandbox;

  vm.runInNewContext(inlineScript, sandbox, { filename: 'math-fraction-hub-worksheet.html' });
  assert.ok(sandbox.window.__FRACTION_HUB_TEST__, 'window.__FRACTION_HUB_TEST__ must be exported');
  return { api: sandbox.window.__FRACTION_HUB_TEST__, elements, render: sandbox.window.render, html };
}

test('math-fraction-hub-worksheet.html has Grade 4 fraction indicators and standalone A4 assets', () => {
  const htmlPath = path.join(MATH_DIR, 'math-fraction-hub-worksheet.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /worksheet-source-media"\s+content="\/games\/math\/math-fraction-hub\/index\.html"/);
  assert.match(html, /ค 1\.1 ป\.4\/3/);
  assert.match(html, /ค 1\.1 ป\.4\/4/);
  assert.match(html, /ค 1\.1 ป\.4\/13/);
  assert.match(html, /ค 1\.1 ป\.4\/14/);
  assert.match(html, /worksheet-modes\.js\?v=2\.0\.0/);
  assert.match(html, /worksheet-runtime\.js\?v=2\.0\.0/);
});

test('FractionHub __FRACTION_HUB_TEST__ exports frozen API with exact simplify, toMixed, and solveFractionAddSub', () => {
  const { api } = loadFractionHubWorksheetContext();
  assert.equal(Object.isFrozen(api), true);
  assert.equal(typeof api.simplifyFraction, 'function');
  assert.equal(typeof api.toMixed, 'function');
  assert.equal(typeof api.makeMultiplePair, 'function');
  assert.equal(typeof api.solveFractionAddSub, 'function');
  assert.equal(typeof api.generateProblem, 'function');

  assert.deepEqual({ ...api.simplifyFraction(6, 8) }, { num: 3, den: 4, gcd: 2 });
  assert.deepEqual({ ...api.simplifyFraction(0, 5) }, { num: 0, den: 1, gcd: 5 });
  assert.deepEqual({ ...api.toMixed(5, 4) }, { whole: 1, num: 1, den: 4 });
  assert.deepEqual({ ...api.toMixed(9, 6) }, { whole: 1, num: 1, den: 2 });
  assert.deepEqual({ ...api.toMixed(8, 4) }, { whole: 2, num: 0, den: 1 });

  // Exact brief assertions
  assert.deepEqual(
    { ...api.solveFractionAddSub({ w1: 0, n1: 1, d1: 2, w2: 0, n2: 3, d2: 4, op: '+' }) },
    { whole: 1, num: 1, den: 4 },
  );
  assert.deepEqual(
    { ...api.solveFractionAddSub({ w1: 2, n1: 1, d1: 3, w2: 0, n2: 5, d2: 6, op: '-' }) },
    { whole: 1, num: 1, den: 2 },
  );
  assert.deepEqual(
    { ...api.solveFractionAddSub({ w1: 1, n1: 3, d1: 4, w2: 1, n2: 1, d2: 4, op: '+' }) },
    { whole: 3, num: 0, den: 1 },
  );
  assert.deepEqual(
    { ...api.solveFractionAddSub({ w1: 3, n1: 1, d1: 4, w2: 1, n2: 5, d2: 8, op: '-' }) },
    { whole: 1, num: 5, den: 8 },
  );
  assert.throws(
    () => api.solveFractionAddSub({ w1: 0, n1: 1, d1: 4, w2: 0, n2: 3, d2: 4, op: '-' }),
    /ติดลบ|negative/i,
  );
});

test('FractionHub makeMultiplePair strictly satisfies max(d1,d2) % min(d1,d2) === 0 && d1 !== d2 across levels', () => {
  const { api } = loadFractionHubWorksheetContext();
  let seed = 1102569;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + ((seed >>> 16) % (max - min + 1));
    },
  };

  for (const level of ['easy', 'mid', 'hard']) {
    let sawSmallFirst = false;
    let sawLargeFirst = false;
    for (let i = 0; i < 30; i++) {
      const pair = api.makeMultiplePair(level, { rng: detRng });
      assert.notEqual(pair.d1, pair.d2, `denominators must differ in ${level}: ${pair.d1}, ${pair.d2}`);
      const hi = Math.max(pair.d1, pair.d2);
      const lo = Math.min(pair.d1, pair.d2);
      assert.equal(hi % lo, 0, `max(${pair.d1},${pair.d2}) must be a multiple of min`);
      assert.equal(pair.smallDen, lo);
      assert.equal(pair.largeDen, hi);
      assert.equal(pair.factor, hi / lo);
      assert.ok(pair.factor >= 2);
      if (pair.d1 < pair.d2) sawSmallFirst = true;
      if (pair.d1 > pair.d2) sawLargeFirst = true;
    }
    assert.ok(sawSmallFirst && sawLargeFirst, `expected both d1 < d2 and d1 > d2 orderings in ${level}`);
  }
});

test('FractionHub generateProblem validates compare_mult, order_mult, add_mult, sub_mult, word_frac, and preserved topics', () => {
  const { api } = loadFractionHubWorksheetContext();
  let seed = 3302569;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + ((seed >>> 16) % (max - min + 1));
    },
  };

  const assertMultPair = (d1, d2, label) => {
    assert.notEqual(d1, d2, `${label}: d1 and d2 must differ (${d1}, ${d2})`);
    assert.equal(Math.max(d1, d2) % Math.min(d1, d2), 0, `${label}: max must be multiple of min (${d1}, ${d2})`);
  };

  // compare_mult
  const usedCmp = new Set();
  const seenSymbols = new Set();
  for (let i = 0; i < 30; i++) {
    const p = api.generateProblem('compare_mult', { level: 'mid', rng: detRng, usedKeys: usedCmp, index: i });
    assert.equal(p.topic, 'compare_mult');
    assertMultPair(p.d1, p.d2, 'compare_mult');
    const lhs = (p.w1 * p.d1 + p.n1) * p.d2;
    const rhs = (p.w2 * p.d2 + p.n2) * p.d1;
    const expectedSym = lhs < rhs ? '<' : lhs > rhs ? '>' : '=';
    assert.equal(p.symbol, expectedSym);
    seenSymbols.add(p.symbol);
  }
  assert.equal(usedCmp.size, 30);
  assert.ok(seenSymbols.has('<') && seenSymbols.has('>') && seenSymbols.has('='), `expected <, >, = in compare_mult, got ${[...seenSymbols]}`);

  // order_mult
  const usedOrd = new Set();
  for (let i = 0; i < 20; i++) {
    const p = api.generateProblem('order_mult', { level: 'mid', rng: detRng, usedKeys: usedOrd, index: i });
    assert.equal(p.topic, 'order_mult');
    assert.ok(p.items.length >= 3 && p.items.length <= 4, `expected 3–4 items in order_mult, got ${p.items.length}`);
    const dens = new Set(p.items.map((it) => it.d));
    assert.ok(dens.size >= 2, 'order_mult must contain at least 2 distinct denominators');
    for (const it of p.items) {
      assert.equal(p.commonDen % it.d, 0, `commonDen ${p.commonDen} must be multiple of ${it.d}`);
    }
    const vals = p.items.map((it) => (it.w * it.d + it.n) * (p.commonDen / it.d));
    assert.equal(new Set(vals).size, p.items.length, 'order_mult values must be distinct');
    const expectedSorted = [...p.items].sort((a, b) => {
      const va = (a.w * a.d + a.n) * (p.commonDen / a.d);
      const vb = (b.w * b.d + b.n) * (p.commonDen / b.d);
      return p.direction === 'asc' ? va - vb : vb - va;
    });
    assert.deepEqual(
      Array.from(p.sorted, (it) => `${it.w}:${it.n}/${it.d}`),
      Array.from(expectedSorted, (it) => `${it.w}:${it.n}/${it.d}`),
    );
    assert.notDeepEqual(
      Array.from(p.items, (it) => `${it.w}:${it.n}/${it.d}`),
      Array.from(p.sorted, (it) => `${it.w}:${it.n}/${it.d}`),
      'order_mult items must not already be sorted',
    );
  }
  assert.equal(usedOrd.size, 20);

  // add_mult
  const usedAdd = new Set();
  for (let i = 0; i < 30; i++) {
    const p = api.generateProblem('add_mult', { level: 'mid', rng: detRng, usedKeys: usedAdd, index: i });
    assert.equal(p.topic, 'add_mult');
    assert.equal(p.op, '+');
    assertMultPair(p.d1, p.d2, 'add_mult');
    const expected = api.solveFractionAddSub({ w1: p.w1, n1: p.n1, d1: p.d1, w2: p.w2, n2: p.n2, d2: p.d2, op: '+' });
    assert.deepEqual({ ...p.answer }, { ...expected });
  }
  assert.equal(usedAdd.size, 30);

  // sub_mult (always positive + includes regrouping/borrowing)
  const usedSub = new Set();
  let borrowCount = 0;
  for (let i = 0; i < 30; i++) {
    const p = api.generateProblem('sub_mult', { level: 'mid', rng: detRng, usedKeys: usedSub, index: i });
    assert.equal(p.topic, 'sub_mult');
    assert.equal(p.op, '-');
    assertMultPair(p.d1, p.d2, 'sub_mult');
    const expected = api.solveFractionAddSub({ w1: p.w1, n1: p.n1, d1: p.d1, w2: p.w2, n2: p.n2, d2: p.d2, op: '-' });
    assert.deepEqual({ ...p.answer }, { ...expected });
    assert.ok(p.answer.whole > 0 || p.answer.num > 0, 'sub_mult result must be strictly positive');
    if (p.borrowed) borrowCount++;
  }
  assert.equal(usedSub.size, 30);
  assert.ok(borrowCount >= 8, `expected >= 8 regrouping subtraction cases, got ${borrowCount}`);

  // word_frac (10+ distinct Thai templates, multiple-denominator, positive answers, valid Thai units)
  const usedWord = new Set();
  const seenTemplates = new Set();
  const seenOps = new Set();
  const thaiUnitRe = /^[\u0E00-\u0E7F]+(?:\s+[\u0E00-\u0E7F]+)*$/;
  for (let i = 0; i < 40; i++) {
    const p = api.generateProblem('word_frac', { level: 'mid', rng: detRng, usedKeys: usedWord, index: i });
    assert.equal(p.topic, 'word_frac');
    assertMultPair(p.d1, p.d2, 'word_frac');
    assert.ok(p.op === '+' || p.op === '-', `word_frac op must be + or -, got ${p.op}`);
    const expected = api.solveFractionAddSub({ w1: p.w1, n1: p.n1, d1: p.d1, w2: p.w2, n2: p.n2, d2: p.d2, op: p.op });
    assert.deepEqual({ ...p.answer }, { ...expected });
    assert.ok(p.answer.whole > 0 || p.answer.num > 0, 'word_frac answer must be positive');
    assert.ok(p.story && p.story.length >= 24, `word_frac story too short: ${p.story}`);
    assert.ok(p.unit && thaiUnitRe.test(p.unit), `expected Thai unit, got "${p.unit}"`);
    assert.ok(p.item && p.story.includes(p.item), `expected item "${p.item}" in story: ${p.story}`);
    assert.ok(p.story.endsWith(`กี่${p.unit}`), `expected story to end with classifier "กี่${p.unit}": ${p.story}`);
    seenTemplates.add(p.templateId);
    seenOps.add(p.op);
  }
  assert.equal(usedWord.size, 40);
  assert.ok(seenTemplates.size >= 10, `expected >= 10 Thai word_frac templates, got ${seenTemplates.size}`);
  assert.ok(seenOps.has('+') && seenOps.has('-'), 'word_frac must generate both addition and subtraction');

  // Default mixed page 1 covers compare_mult, add_mult, sub_mult, word_frac, read, shade
  const mixedTypes = [];
  const usedMixed = new Set();
  for (let i = 0; i < 6; i++) {
    const p = api.generateProblem('mixed', { level: 'mid', rng: detRng, usedKeys: usedMixed, index: i });
    mixedTypes.push(p.topic);
  }
  for (const required of ['compare_mult', 'add_mult', 'sub_mult', 'word_frac', 'read', 'shade']) {
    assert.ok(mixedTypes.includes(required), `default mixed page 1 must include ${required}, got ${mixedTypes.join(', ')}`);
  }

  // Preserved topics
  for (const preserved of ['improper_mixed', 'shade', 'read', 'compare', 'add', 'subtract', 'whole', 'mixed_add', 'mixed_sub']) {
    const used = new Set();
    for (let i = 0; i < 6; i++) {
      const p = api.generateProblem(preserved, { level: 'mid', rng: detRng, usedKeys: used, index: i });
      assert.equal(p.topic, preserved);
    }
    assert.equal(used.size, 6, `preserved topic ${preserved} should produce 6 unique items`);
  }
});

test('FractionHub renders stacked fraction typography and Grade 4 multiple-denominator scaffolds', () => {
  const { elements, render } = loadFractionHubWorksheetContext();

  elements.get('selTopic').value = 'add_mult';
  elements.get('selCount').value = '6';
  render();
  const htmlAdd = elements.get('pages').innerHTML;
  assert.match(htmlAdd, /class="[^"]*frac-stack[^"]*"/);
  assert.match(htmlAdd, /class="[^"]*frac-num[^"]*"/);
  assert.match(htmlAdd, /class="[^"]*frac-den[^"]*"/);
  assert.match(htmlAdd, /class="[^"]*fh-steps[^"]*"/);
  assert.match(htmlAdd, /ทำตัวส่วน/);

  elements.get('selTopic').value = 'word_frac';
  elements.get('selCount').value = '5';
  render();
  const htmlWord = elements.get('pages').innerHTML;
  assert.match(htmlWord, /class="[^"]*fh-word-steps[^"]*"/);
  assert.match(htmlWord, /ประโยคสัญลักษณ์/);
  assert.match(htmlWord, /frac-stack/);
});

function loadDecimalP4WorksheetContext() {
  const htmlPath = path.join(MATH_DIR, 'math-decimal-hub-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const inlineScript = scriptMatches
    .map((m) => m[1])
    .find((code) => code.includes('DecimalP4Worksheet'));
  assert.ok(inlineScript, 'Could not find inline script exporting DecimalP4Worksheet');

  const elements = new Map();
  const makeEl = (id, defaults = {}) => {
    const el = {
      id,
      value: defaults.value ?? '',
      innerHTML: '',
      textContent: '',
      hidden: false,
      disabled: false,
      dataset: { ...(defaults.dataset || {}) },
      classList: {
        add() {},
        remove() {},
        toggle() {},
      },
      addEventListener() {},
      querySelector() { return null; },
      onclick: null,
      onchange: null,
      oninput: null,
    };
    elements.set(id, el);
    return el;
  };
  makeEl('selStyle', { value: 'standard' });
  makeEl('selPageCount', { value: '1' });
  makeEl('selGrade', { value: 'p4_3' });
  makeEl('selTopic', { value: 'mixed' });
  makeEl('selCount', { value: '6', dataset: { standardCount: '6' } });
  makeEl('inpSchool', { value: 'โรงเรียนบ้านคำไผ่' });
  makeEl('selTeacher', { value: '' });
  makeEl('btnRandom');
  makeEl('answerStepLabel');
  makeEl('btnAnswerPrev');
  makeEl('btnAnswerNext');
  makeEl('btnAnswers');
  makeEl('btnPrint');
  makeEl('pages');

  const sandbox = {
    console: { log() {}, warn() {}, error: console.error },
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Error,
    RangeError,
    URLSearchParams,
    encodeURIComponent,
    location: { origin: 'http://localhost', href: 'http://localhost/games/math/math-decimal-hub-worksheet.html', search: '' },
    document: {
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { classList: { add() {}, remove() {}, toggle() {} } },
    },
    KampaiWorksheet: {
      loadTeachers: () => Promise.resolve([]),
      loadSetsModule: () => Promise.reject(new Error('offline unit test')),
      printA4: () => {},
    },
    KampaiQR: {
      toDataUrl: () => 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E',
    },
  };
  sandbox.window = sandbox;

  vm.runInNewContext(inlineScript, sandbox, { filename: 'math-decimal-hub-worksheet.html' });
  assert.ok(sandbox.window.DecimalP4Worksheet, 'window.DecimalP4Worksheet must be exported');
  return { api: sandbox.window.DecimalP4Worksheet, elements, render: sandbox.window.render, html };
}

test('math-decimal-hub-worksheet.html has Grade 4 decimal indicators (4/5, 4/6, 4/15, 4/16), 3-place label, and standalone A4 assets', () => {
  const htmlPath = path.join(MATH_DIR, 'math-decimal-hub-worksheet.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /worksheet-source-media"\s+content="\/games\/math\/math-decimal-hub\/index\.html"/);
  assert.match(html, /ค 1\.1 ป\.4\/5/);
  assert.match(html, /ค 1\.1 ป\.4\/6/);
  assert.match(html, /ค 1\.1 ป\.4\/15/);
  assert.match(html, /ค 1\.1 ป\.4\/16/);
  assert.match(html, /ป\.4 \(ไม่เกิน 3 ตำแหน่ง\)/);
  assert.match(html, /worksheet-modes\.js\?v=2\.0\.0/);
  assert.match(html, /worksheet-runtime\.js\?v=2\.0\.0/);
  assert.equal(html.includes('worksheet-topic.js'), false, 'must be standalone A4 Gold-Standard, not legacy worksheet-topic.js');
});

test('DecimalP4Worksheet exports frozen integer-scaled decimal arithmetic and Thai decimal word reading', () => {
  const { api } = loadDecimalP4WorksheetContext();
  assert.equal(Object.isFrozen(api), true);
  assert.equal(typeof api.toThaiDecimalWords, 'function');
  assert.equal(typeof api.addDecimalsExact, 'function');
  assert.equal(typeof api.subDecimalsExact, 'function');
  assert.equal(typeof api.generateProblem, 'function');

  // Zero floating-point drift checks
  assert.equal(api.addDecimalsExact('0.1', '0.2'), '0.3');
  assert.equal(api.addDecimalsExact(0.1, 0.2), '0.3');
  assert.equal(api.subDecimalsExact('10', '4.655'), '5.345');
  assert.equal(api.addDecimalsExact('6.4', '2.185'), '8.585');
  assert.equal(api.subDecimalsExact('7.520', '3.245'), '4.275');
  assert.equal(api.addDecimalsExact('1.25', '0.75'), '2');
  assert.equal(api.subDecimalsExact('100', '32.75'), '67.25');

  // Thai decimal reading rules (digits after decimal point read one-by-one)
  assert.equal(api.toThaiDecimalWords('12.408'), 'สิบสองจุดสี่ศูนย์แปด');
  assert.equal(api.toThaiDecimalWords('0.375'), 'ศูนย์จุดสามเจ็ดห้า');
  assert.equal(api.toThaiDecimalWords('21.01'), 'ยี่สิบเอ็ดจุดศูนย์หนึ่ง');
  assert.equal(api.toThaiDecimalWords('10.08'), 'สิบจุดศูนย์แปด');
  assert.equal(api.toThaiDecimalWords('5.21'), 'ห้าจุดสองหนึ่ง');
  assert.equal(api.toThaiDecimalWords('100'), 'หนึ่งร้อย');
});

test('DecimalP4Worksheet generateProblem produces non-repeating procedural items across all topics with exact arithmetic', () => {
  const { api } = loadDecimalP4WorksheetContext();
  let seed = 4402569;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + ((seed >>> 16) % (max - min + 1));
    },
  };

  // read (up to 3 places in p4_3)
  const usedRead = new Set();
  let read3PlaceCount = 0;
  for (let i = 0; i < 24; i++) {
    const p = api.generateProblem('read', { grade: 'p4_3', rng: detRng, usedKeys: usedRead, index: i });
    assert.equal(p.topic, 'read');
    assert.equal(p.words, api.toThaiDecimalWords(p.value));
    assert.ok(p.pv && typeof p.pv.ones === 'string' && typeof p.pv.tenths === 'string');
    if (p.places === 3) read3PlaceCount++;
  }
  assert.equal(usedRead.size, 24);
  assert.ok(read3PlaceCount >= 8, `expected >= 8 3-place read items in p4_3, got ${read3PlaceCount}`);

  // compare (pair & ordering)
  const usedCmp = new Set();
  const seenSymbols = new Set();
  let orderCount = 0;
  for (let i = 0; i < 24; i++) {
    const p = api.generateProblem('compare', { grade: 'p4_3', rng: detRng, usedKeys: usedCmp, index: i });
    assert.equal(p.topic, 'compare');
    if (p.subType === 'pair') {
      const diff = Number(api.subDecimalsExact(p.a, p.b));
      const expected = diff > 0 ? '>' : diff < 0 ? '<' : '=';
      assert.equal(p.symbol, expected);
      seenSymbols.add(p.symbol);
    } else if (p.subType === 'order') {
      orderCount++;
      assert.equal(p.items.length, 4);
      assert.equal(new Set(p.items.map((x) => Number(x))).size, 4, 'order items must have 4 distinct values');
      const expectedSorted = [...p.items].sort((x, y) => (p.direction === 'asc' ? Number(x) - Number(y) : Number(y) - Number(x)));
      assert.deepEqual(Array.from(p.sorted), expectedSorted);
      assert.notDeepEqual(Array.from(p.items), Array.from(p.sorted), 'order prompt must not already be sorted');
    } else {
      assert.fail(`Unexpected compare subType: ${p.subType}`);
    }
  }
  assert.equal(usedCmp.size, 24);
  assert.ok(seenSymbols.has('<') && seenSymbols.has('>') && seenSymbols.has('='), `expected <, >, = in compare, got ${[...seenSymbols]}`);
  assert.ok(orderCount >= 6, `expected >= 6 ordering items, got ${orderCount}`);

  // addsub (vertical dot grid + carry/borrow + trailing zero helpers)
  const usedAddSub = new Set();
  let padZeroCount = 0;
  let threePlaceAddSub = 0;
  for (let i = 0; i < 30; i++) {
    const p = api.generateProblem('addsub', { grade: 'p4_3', rng: detRng, usedKeys: usedAddSub, index: i });
    assert.equal(p.topic, 'addsub');
    assert.ok(p.op === '+' || p.op === '-');
    const expected = p.op === '+' ? api.addDecimalsExact(p.a, p.b) : api.subDecimalsExact(p.a, p.b);
    assert.equal(p.answer, expected, `addsub mismatch: ${p.a} ${p.op} ${p.b} !== ${p.answer}`);
    assert.ok(Number(p.answer) > 0, `addsub answer must be positive: ${p.answer}`);
    assert.ok(p.trace && Array.isArray(p.trace.columns) && p.trace.dotIndex >= 0);
    if (p.trace.hasPadZero) padZeroCount++;
    if (p.trace.fracCols === 3) threePlaceAddSub++;
  }
  assert.equal(usedAddSub.size, 30);
  assert.ok(padZeroCount >= 8, `expected >= 8 trailing-zero helper cases, got ${padZeroCount}`);
  assert.ok(threePlaceAddSub >= 10, `expected >= 10 3-place addsub cases in p4_3, got ${threePlaceAddSub}`);

  // word_2step (2-step decimal & baht/satang stories with paired Thai classifiers)
  const usedWord = new Set();
  const seenTemplates = new Set();
  let moneyCount = 0;
  let threePlaceWordCount = 0;
  const thaiUnitRe = /^[\u0E00-\u0E7F]+(?:\s+[\u0E00-\u0E7F]+)*$/;
  for (let i = 0; i < 40; i++) {
    const p = api.generateProblem('word_2step', { grade: 'p4_3', rng: detRng, usedKeys: usedWord, index: i });
    assert.equal(p.topic, 'word_2step');
    assert.ok(p.story && p.story.length >= 30, `story too short: ${p.story}`);
    assert.ok(p.unit && thaiUnitRe.test(p.unit), `expected Thai unit, got "${p.unit}"`);
    assert.ok(p.equation && p.equation.includes('= □'), `word_2step equation must include = □: ${p.equation}`);
    assert.ok(Number(p.step1Result) > 0 && Number(p.answer) > 0, `word_2step results must be positive: ${p.step1Result}, ${p.answer}`);
    if (p.isMoney) moneyCount++;
    if (p.places === 3) threePlaceWordCount++;
    seenTemplates.add(p.templateId);
  }
  assert.equal(usedWord.size, 40);
  assert.ok(seenTemplates.size >= 10, `expected >= 10 word_2step templates, got ${seenTemplates.size}`);
  assert.ok(moneyCount >= 8, `expected >= 8 money baht/satang problems, got ${moneyCount}`);
  assert.ok(threePlaceWordCount >= 10, `expected >= 10 3-place measurement problems, got ${threePlaceWordCount}`);

  // p4_basic caps decimals to <= 2 places
  const usedBasic = new Set();
  for (let i = 0; i < 12; i++) {
    const p = api.generateProblem('addsub', { grade: 'p4_basic', rng: detRng, usedKeys: usedBasic, index: i });
    assert.ok(p.trace.fracCols <= 2, `p4_basic should cap at 2 decimal places, got ${p.trace.fracCols}`);
  }
});

test('DecimalP4Worksheet renders vertical dot-aligned grid DOM, place-value table, and 2-step word scaffold', () => {
  const { elements, render } = loadDecimalP4WorksheetContext();

  elements.get('selTopic').value = 'addsub';
  elements.get('selCount').value = '6';
  render();
  const htmlAddSub = elements.get('pages').innerHTML;
  assert.match(htmlAddSub, /class="[^"]*dc-vgrid[^"]*"/);
  assert.match(htmlAddSub, /class="[^"]*dc-carry-row[^"]*"/);
  assert.match(htmlAddSub, /class="[^"]*dc-dot-col[^"]*"/);
  assert.match(htmlAddSub, /class="[^"]*dc-pad-zero[^"]*"/);

  elements.get('selTopic').value = 'read';
  elements.get('selCount').value = '6';
  render();
  const htmlRead = elements.get('pages').innerHTML;
  assert.match(htmlRead, /class="[^"]*pv-table[^"]*"/);
  assert.match(htmlRead, /ส่วนพัน/);

  elements.get('selTopic').value = 'word_2step';
  elements.get('selCount').value = '5';
  render();
  const htmlWord = elements.get('pages').innerHTML;
  assert.match(htmlWord, /class="[^"]*dc-word-steps[^"]*"/);
  assert.match(htmlWord, /① ประโยคสัญลักษณ์/);
  assert.match(htmlWord, /② ขั้นที่ 1/);
  assert.match(htmlWord, /③ ขั้นที่ 2/);
  assert.match(htmlWord, /④ ตอบ/);
});

function loadAngleWorksheetContext() {
  const htmlPath = path.join(MATH_DIR, 'angle-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const inlineScript = scriptMatches
    .map((m) => m[1])
    .find((code) => code.includes('AngleWorksheet'));
  assert.ok(inlineScript, 'Could not find inline script exporting AngleWorksheet');

  const elements = new Map();
  const makeEl = (id, defaults = {}) => {
    const el = {
      id,
      value: defaults.value ?? '',
      innerHTML: '',
      textContent: '',
      hidden: false,
      disabled: false,
      dataset: { ...(defaults.dataset || {}) },
      classList: {
        add() {},
        remove() {},
        toggle() {},
      },
      addEventListener() {},
      onclick: null,
      onchange: null,
      oninput: null,
    };
    elements.set(id, el);
    return el;
  };
  makeEl('selStyle', { value: 'standard' });
  makeEl('selPageCount', { value: '1' });
  makeEl('selTopic', { value: 'mixed' });
  makeEl('selCount', { value: '6', dataset: { standardCount: '6' } });
  makeEl('inpSchool', { value: 'โรงเรียนบ้านคำไผ่' });
  makeEl('selTeacher', { value: '' });
  makeEl('btnRandom');
  makeEl('answerStepLabel');
  makeEl('btnAnswerPrev');
  makeEl('btnAnswerNext');
  makeEl('btnAnswers');
  makeEl('btnPrint');
  makeEl('pages');

  const sandbox = {
    console: { log() {}, warn() {}, error: console.error },
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Error,
    RangeError,
    URLSearchParams,
    encodeURIComponent,
    location: { origin: 'http://localhost', href: 'http://localhost/games/math/angle-worksheet.html', search: '' },
    document: {
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { classList: { add() {}, remove() {}, toggle() {} } },
    },
    KampaiWorksheet: {
      loadTeachers: () => Promise.resolve([]),
      loadSetsModule: () => Promise.reject(new Error('offline unit test')),
      printA4: () => {},
    },
    KampaiQR: {
      toDataUrl: () => 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E',
    },
  };
  sandbox.window = sandbox;

  vm.runInNewContext(inlineScript, sandbox, { filename: 'angle-worksheet.html' });
  assert.ok(sandbox.window.AngleWorksheet, 'window.AngleWorksheet must be exported');
  return { api: sandbox.window.AngleWorksheet, elements, render: sandbox.window.render, html };
}

function stripHiddenAngleAnswers(html) {
  let out = html;
  let prev;
  do {
    prev = out;
    out = out
      .replace(/<g\b[^>]*class="[^"]*\bang-ans\b[^"]*"[^>]*>[\s\S]*?<\/g>/gi, '')
      .replace(/<(span|text|div)\b[^>]*class="[^"]*\bang-ans\b[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, '');
  } while (out !== prev);
  return out;
}

test('angle-worksheet.html has Grade 4 angle metadata (ค 2.1 ป.4/2, ค 2.2 ป.4/1) and standalone A4 assets', () => {
  const htmlPath = path.join(MATH_DIR, 'angle-worksheet.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /worksheet-source-media"\s+content="\/games\/math\/angle-media\.html"/);
  assert.match(html, /ค 2\.1 ป\.4\/2/);
  assert.match(html, /ค 2\.2 ป\.4\/1/);
  assert.match(html, /worksheet-modes\.js\?v=2\.0\.0/);
  assert.match(html, /worksheet-runtime\.js\?v=2\.0\.0/);
  assert.equal(html.includes('worksheet-topic.js'), false, 'must be standalone A4 Gold-Standard, not legacy worksheet-topic.js');
});

test('AngleWorksheet classifyAngle classifies all 5 angle types and angleRayPoint computes SVG coordinates', () => {
  const { api } = loadAngleWorksheetContext();
  assert.equal(Object.isFrozen(api), true);
  assert.equal(typeof api.classifyAngle, 'function');
  assert.equal(typeof api.angleRayPoint, 'function');
  assert.equal(typeof api.renderAngleSvg, 'function');
  assert.equal(typeof api.renderProtractorSvg, 'function');
  assert.equal(typeof api.generateAngleProblem, 'function');

  assert.equal(api.classifyAngle(35), 'มุมแหลม');
  assert.equal(api.classifyAngle(90), 'มุมฉาก');
  assert.equal(api.classifyAngle(135), 'มุมป้าน');
  assert.equal(api.classifyAngle(180), 'มุมตรง');
  assert.equal(api.classifyAngle(240), 'มุมกลับ');

  const p0 = api.angleRayPoint(100, 100, 50, 0);
  assert.ok(Math.abs(p0.x - 150) < 1e-6 && Math.abs(p0.y - 100) < 1e-6, `0° point mismatch: ${JSON.stringify(p0)}`);

  const p90 = api.angleRayPoint(100, 100, 50, 90);
  assert.ok(Math.abs(p90.x - 100) < 1e-6 && Math.abs(p90.y - 50) < 1e-6, `90° point mismatch: ${JSON.stringify(p90)}`);

  const p180 = api.angleRayPoint(100, 100, 50, 180);
  assert.ok(Math.abs(p180.x - 50) < 1e-6 && Math.abs(p180.y - 100) < 1e-6, `180° point mismatch: ${JSON.stringify(p180)}`);
});

test('AngleWorksheet generateAngleProblem produces valid non-duplicate items and protractor SVG ticks', () => {
  const { api } = loadAngleWorksheetContext();
  let seed = 20260422;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + ((seed >>> 16) % (max - min + 1));
    },
  };

  const usedClassify = new Set();
  const seenTypes = new Set();
  for (let i = 0; i < 15; i++) {
    const p = api.generateAngleProblem('name_classify', { rng: detRng, usedKeys: usedClassify, index: i });
    assert.equal(p.topic, 'name_classify');
    assert.equal(p.angleType, api.classifyAngle(p.deg));
    assert.equal(p.points.length, 3);
    assert.equal(p.vertex, p.points[1]);
    seenTypes.add(p.angleType);
  }
  assert.equal(usedClassify.size, 15);
  assert.deepEqual(
    [...seenTypes].sort(),
    ['มุมกลับ', 'มุมฉาก', 'มุมตรง', 'มุมป้าน', 'มุมแหลม'].sort(),
  );

  const usedProt = new Set();
  for (let i = 0; i < 15; i++) {
    const p = api.generateAngleProblem('read_protractor', { rng: detRng, usedKeys: usedProt, index: i });
    assert.equal(p.topic, 'read_protractor');
    assert.equal(p.deg % 5, 0, `protractor degree must be multiple of 5°: ${p.deg}`);
    assert.ok(p.deg >= 15 && p.deg <= 165, `protractor degree out of range [15, 165]: ${p.deg}`);
    assert.equal(p.angleType, api.classifyAngle(p.deg));
  }
  assert.equal(usedProt.size, 15);

  const usedMD = new Set();
  const subTypes = [];
  for (let i = 0; i < 12; i++) {
    const p = api.generateAngleProblem('measure_draw', { rng: detRng, usedKeys: usedMD, index: i });
    assert.equal(p.topic, 'measure_draw');
    assert.ok(p.subType === 'measure' || p.subType === 'draw');
    assert.ok(p.rayMm >= 35, `physical ray must be >= 35mm, got ${p.rayMm}`);
    assert.equal(p.deg % 5, 0);
    subTypes.push(p.subType);
  }
  assert.equal(usedMD.size, 12);
  assert.ok(subTypes.includes('measure') && subTypes.includes('draw'));

  const protSvg = api.renderProtractorSvg({ deg: 65, points: ['ก', 'ข', 'ค'] });
  assert.match(protSvg, /<svg\b[^>]*class="[^"]*ang-protractor-svg[^"]*"/);
  const ticks10 = protSvg.match(/class="[^"]*pt-tick-10[^"]*"/g) || [];
  const ticks5 = protSvg.match(/class="[^"]*pt-tick-5[^"]*"/g) || [];
  assert.equal(ticks10.length, 19, `expected 19 major 10° ticks (0°–180°), got ${ticks10.length}`);
  assert.equal(ticks5.length, 18, `expected 18 medium 5° ticks (5°–175°), got ${ticks5.length}`);
  for (const degMark of [0, 20, 40, 60, 80, 100, 120, 140, 160, 180]) {
    assert.ok(protSvg.includes(`>${degMark}<`), `protractor missing scale label ${degMark}`);
  }
});

test('AngleWorksheet enforces strict zero-spoiler rule on name_classify, read_protractor, and measure cards', () => {
  const { elements, render } = loadAngleWorksheetContext();

  // 1. name_classify
  elements.get('selTopic').value = 'name_classify';
  elements.get('selCount').value = '6';
  render();
  const htmlClassify = elements.get('pages').innerHTML;
  const classifySvgs = htmlClassify.match(/<svg\b[^>]*class="[^"]*ang-classify-svg[^"]*"/g) || [];
  assert.equal(classifySvgs.length, 6, 'expected 6 angle SVGs for name_classify');
  const visibleClassifyText = stripHiddenAngleAnswers(htmlClassify).replace(/<[^>]+>/g, ' ');
  assert.equal(/\d+\s*°/.test(visibleClassifyText), false, `name_classify leaked numeric degree outside .ang-ans: ${visibleClassifyText.match(/\d+\s*°/)}`);

  // 2. read_protractor
  elements.get('selTopic').value = 'read_protractor';
  elements.get('selCount').value = '6';
  render();
  const htmlProt = elements.get('pages').innerHTML;
  const protSvgs = htmlProt.match(/<svg\b[^>]*class="[^"]*ang-protractor-svg[^"]*"/g) || [];
  assert.equal(protSvgs.length, 6, 'expected 6 protractor SVGs for read_protractor');
  const visibleProtText = stripHiddenAngleAnswers(htmlProt).replace(/<[^>]+>/g, ' ');
  assert.equal(/\d+\s*°/.test(visibleProtText), false, `read_protractor leaked numeric degree outside .ang-ans: ${visibleProtText.match(/\d+\s*°/)}`);

  // 3. measure_draw
  elements.get('selTopic').value = 'measure_draw';
  elements.get('selCount').value = '6';
  render();
  const htmlMD = elements.get('pages').innerHTML;
  const measureSvgs = htmlMD.match(/<svg\b[^>]*class="[^"]*ang-measure-svg[^"]*"/g) || [];
  const drawSvgs = htmlMD.match(/<svg\b[^>]*class="[^"]*ang-draw-svg[^"]*"/g) || [];
  assert.equal(measureSvgs.length, 3, 'expected 3 measure SVGs in 6-item measure_draw');
  assert.equal(drawSvgs.length, 3, 'expected 3 draw SVGs in 6-item measure_draw');

  // Verify every measure card (data-angle-sub="measure") leaks NO numeric degree outside .ang-ans
  const cards = htmlMD.match(/<article\b[^>]*class="[^"]*\bq\b[^"]*"[\s\S]*?<\/article>/g) || [];
  assert.equal(cards.length, 6);
  const measureCards = cards.filter((c) => c.includes('data-angle-sub="measure"'));
  assert.equal(measureCards.length, 3);
  for (const mc of measureCards) {
    const visibleMeasureText = stripHiddenAngleAnswers(mc).replace(/<[^>]+>/g, ' ');
    assert.equal(/\d+\s*°/.test(visibleMeasureText), false, `measure card leaked numeric degree outside .ang-ans: ${visibleMeasureText.match(/\d+\s*°/)}`);
    const rayMatch = mc.match(/data-ray-mm="(\d+(?:\.\d+)?)"/);
    assert.ok(rayMatch && Number(rayMatch[1]) >= 35, 'measure SVG must declare physical ray >= 35mm');
  }
  const drawCards = cards.filter((c) => c.includes('data-angle-sub="draw"'));
  assert.equal(drawCards.length, 3);
  for (const dc of drawCards) {
    assert.match(dc, /class="[^"]*ang-ans[^"]*"[^>]*>[\s\S]*ang-draw-ans-ray/, 'draw card must hide dashed answer ray inside .ang-ans');
  }
});

function loadRectAreaWorksheetContext() {
  const htmlPath = path.join(MATH_DIR, 'rect-area-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const inlineScript = scriptMatches
    .map((m) => m[1])
    .find((code) => code.includes('RectAreaP4Worksheet'));
  assert.ok(inlineScript, 'Could not find inline script exporting RectAreaP4Worksheet');

  const elements = new Map();
  const makeEl = (id, defaults = {}) => {
    const el = {
      id,
      value: defaults.value ?? '',
      innerHTML: '',
      textContent: '',
      hidden: false,
      disabled: false,
      dataset: { ...(defaults.dataset || {}) },
      classList: {
        add() {},
        remove() {},
        toggle() {},
      },
      addEventListener() {},
      onclick: null,
      onchange: null,
      oninput: null,
    };
    elements.set(id, el);
    return el;
  };
  makeEl('selStyle', { value: 'standard' });
  makeEl('selPageCount', { value: '1' });
  makeEl('selTopic', { value: 'p4_both' });
  makeEl('selCount', { value: '5' });
  makeEl('btnBack');
  makeEl('btnRandom');
  makeEl('answerStepLabel');
  makeEl('btnAnswerPrev');
  makeEl('btnAnswerNext');
  makeEl('btnAnswers');
  makeEl('btnPrint');
  makeEl('pages');

  const sandbox = {
    console: { log() {}, warn() {}, error: console.error },
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Error,
    RangeError,
    encodeURIComponent,
    location: { origin: 'http://localhost', href: 'http://localhost/games/math/rect-area-worksheet.html', search: '' },
    document: {
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { classList: { add() {}, remove() {}, toggle() {} } },
    },
    KampaiWorksheet: {
      loadSetsModule: () => Promise.reject(new Error('offline unit test')),
      printA4: () => {},
    },
  };
  sandbox.window = sandbox;

  vm.runInNewContext(inlineScript, sandbox, { filename: 'rect-area-worksheet.html' });
  assert.ok(sandbox.window.RectAreaP4Worksheet, 'window.RectAreaP4Worksheet must be exported');
  return { api: sandbox.window.RectAreaP4Worksheet, elements, render: sandbox.window.render, html };
}

test('rect-area-worksheet.html defaults #selPageCount to 1 while preserving option 11, curriculum metadata, and all 11 legacy shapes', () => {
  const htmlPath = path.join(MATH_DIR, 'rect-area-worksheet.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  assert.match(html, /name="curriculum-indicators"\s+content="[^"]*ค 2\.1 ป\.4\/3[^"]*ค 2\.2 ป\.4\/2[^"]*ค 2\.1 ป\.5\/4[^"]*"/);

  const pageSelectMatch = html.match(/<select[^>]*id="selPageCount"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(pageSelectMatch, 'Missing #selPageCount select');
  assert.match(pageSelectMatch[1], /<option\s+value="1"\s+selected>/, '#selPageCount must default to 1');
  assert.match(pageSelectMatch[1], /<option\s+value="11">สร้างครบ 11 รูปทรง<\/option>/, '#selPageCount must keep option 11 unselected');

  const topicSelectMatch = html.match(/<select[^>]*id="selTopic"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(topicSelectMatch, 'Missing #selTopic select');
  const optionValues = [...topicSelectMatch[1].matchAll(/<option\b[^>]*value="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(optionValues.slice(0, 4), ['p4_perimeter', 'p4_area', 'p4_both', 'p4_construct'], '4 Grade 4 topics must be placed at top of #selTopic');
  for (const legacy of ['all', 'square', 'rectangle', 'triangle', 'parallelogram', 'rhombus', 'trapezoid', 'kite', 'circle', 'semicircle', 'quarter', 'composite']) {
    assert.ok(optionValues.includes(legacy), `Missing legacy topic option: ${legacy}`);
  }
});

test('RectAreaP4Worksheet calcPerimeter and calcArea compute exact Grade 4 perimeter and area', () => {
  const { api } = loadRectAreaWorksheetContext();
  assert.equal(Object.isFrozen(api), true);
  assert.equal(typeof api.calcPerimeter, 'function');
  assert.equal(typeof api.calcArea, 'function');
  assert.equal(typeof api.generateP4TopicItem, 'function');

  assert.equal(api.calcPerimeter(5, 8), 26);
  assert.equal(api.calcPerimeter(6, 6), 24);
  assert.equal(api.calcPerimeter(7), 28);
  assert.equal(api.calcPerimeter({ width: 4, height: 9 }), 26);
  assert.equal(api.calcPerimeter({ side: 5 }), 20);

  assert.equal(api.calcArea(5, 8), 40);
  assert.equal(api.calcArea(6, 6), 36);
  assert.equal(api.calcArea(7), 49);
  assert.equal(api.calcArea({ width: 4, height: 9 }), 36);
  assert.equal(api.calcArea({ side: 5 }), 25);
});

test('RectAreaP4Worksheet generateP4TopicItem covers all 4 Grade 4 topics without duplicates', () => {
  const { api } = loadRectAreaWorksheetContext();
  let seed = 20260430;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + ((seed >>> 16) % (max - min + 1));
    },
  };

  // 1. p4_perimeter
  const usedPerim = new Set();
  const perimShapes = new Set();
  for (let i = 0; i < 10; i++) {
    const item = api.generateP4TopicItem('p4_perimeter', { rng: detRng, usedKeys: usedPerim, index: i });
    assert.equal(item.topic, 'p4_perimeter');
    assert.equal(item.answer, api.calcPerimeter(item.width, item.length));
    assert.ok(item.unit === 'ซม.' || item.unit === 'ม.');
    assert.equal(item.answerUnit, item.unit);
    assert.ok(item.work && item.work.line1 && item.work.line2 && item.work.line3);
    perimShapes.add(item.shape);
  }
  assert.equal(usedPerim.size, 10);
  assert.deepEqual([...perimShapes].sort(), ['rectangle', 'square']);

  // 2. p4_area
  const usedArea = new Set();
  const areaShapes = new Set();
  let gridCount = 0;
  for (let i = 0; i < 10; i++) {
    const item = api.generateP4TopicItem('p4_area', { rng: detRng, usedKeys: usedArea, index: i });
    assert.equal(item.topic, 'p4_area');
    assert.equal(item.answer, api.calcArea(item.width, item.length));
    assert.equal(item.answerUnit, item.unit === 'ม.' ? 'ตร.ม.' : 'ตร.ซม.');
    assert.ok(item.work && item.work.line1 && item.work.line2 && item.work.line3);
    if (item.showGrid) gridCount++;
    areaShapes.add(item.shape);
  }
  assert.equal(usedArea.size, 10);
  assert.deepEqual([...areaShapes].sort(), ['rectangle', 'square']);
  assert.ok(gridCount >= 4, `p4_area should include countable 1x1 grid items, got ${gridCount}`);

  // 3. p4_both
  const usedBoth = new Set();
  const askTypes = new Set();
  for (let i = 0; i < 12; i++) {
    const item = api.generateP4TopicItem('p4_both', { rng: detRng, usedKeys: usedBoth, index: i });
    assert.equal(item.topic, 'p4_both');
    assert.ok(item.askType === 'perimeter' || item.askType === 'area');
    askTypes.add(item.askType);
    if (item.askType === 'perimeter') {
      assert.equal(item.answer, api.calcPerimeter(item.width, item.length));
      assert.equal(item.answerUnit, item.unit);
    } else {
      assert.equal(item.answer, api.calcArea(item.width, item.length));
      assert.equal(item.answerUnit, item.unit === 'ม.' ? 'ตร.ม.' : 'ตร.ซม.');
    }
    assert.ok(typeof item.story === 'string' && item.story.length >= 20);
    assert.ok(item.work && item.work.line1 && item.work.line2 && item.work.line3);
  }
  assert.equal(usedBoth.size, 12);
  assert.deepEqual([...askTypes].sort(), ['area', 'perimeter']);

  // 4. p4_construct
  const usedConstruct = new Set();
  const constructShapes = new Set();
  for (let i = 0; i < 10; i++) {
    const item = api.generateP4TopicItem('p4_construct', { rng: detRng, usedKeys: usedConstruct, index: i });
    assert.equal(item.topic, 'p4_construct');
    assert.ok(item.width >= 2 && item.width <= item.gridRows);
    assert.ok(item.length >= 2 && item.length <= item.gridCols);
    assert.equal(item.perimeter, api.calcPerimeter(item.width, item.length));
    assert.equal(item.area, api.calcArea(item.width, item.length));
    constructShapes.add(item.shape);
  }
  assert.equal(usedConstruct.size, 10);
  assert.deepEqual([...constructShapes].sort(), ['rectangle', 'square']);
});

test('RectAreaP4Worksheet renders all 4 Grade 4 topics and preserves legacy trapezoid and composite', () => {
  const { elements, render } = loadRectAreaWorksheetContext();

  // p4_perimeter
  elements.get('selPageCount').value = '1';
  elements.get('selCount').value = '5';
  elements.get('selTopic').value = 'p4_perimeter';
  render();
  const htmlPerim = elements.get('pages').innerHTML;
  assert.match(htmlPerim, /ความยาวรอบรูป/);
  assert.equal((htmlPerim.match(/class="q(?:\s|")/g) || []).length, 5);
  assert.equal((htmlPerim.match(/class="work-line"/g) || []).length, 15);

  // p4_area
  elements.get('selTopic').value = 'p4_area';
  render();
  const htmlArea = elements.get('pages').innerHTML;
  assert.match(htmlArea, /พื้นที่สี่เหลี่ยมมุมฉาก/);
  assert.match(htmlArea, /class="[^"]*p4-unit-grid[^"]*"/);
  assert.equal((htmlArea.match(/class="q(?:\s|")/g) || []).length, 5);

  // p4_both
  elements.get('selTopic').value = 'p4_both';
  render();
  const htmlBoth = elements.get('pages').innerHTML;
  assert.match(htmlBoth, /p4-kind-row/);
  assert.match(htmlBoth, /ความยาวรอบรูป/);
  assert.match(htmlBoth, /พื้นที่/);
  assert.equal((htmlBoth.match(/class="work-line"/g) || []).length, 15);

  // p4_construct
  elements.get('selTopic').value = 'p4_construct';
  render();
  const htmlConstruct = elements.get('pages').innerHTML;
  const gridSvgs = htmlConstruct.match(/<svg\b[^>]*class="[^"]*p4-grid-svg[^"]*"/g) || [];
  assert.equal(gridSvgs.length, 5, 'expected 5 grid construction SVGs');
  const ansGroups = htmlConstruct.match(/class="[^"]*p4-construct-ans[^"]*"/g) || [];
  assert.equal(ansGroups.length, 5, 'expected 5 hidden dashed answer outlines inside grid SVGs');

  // Legacy trapezoid & composite preserved
  elements.get('selTopic').value = 'trapezoid';
  render();
  const htmlTrap = elements.get('pages').innerHTML;
  assert.match(htmlTrap, /สี่เหลี่ยมคางหมู/);
  assert.equal((htmlTrap.match(/class="work-line"/g) || []).length, 15);

  elements.get('selTopic').value = 'composite';
  render();
  const htmlComp = elements.get('pages').innerHTML;
  assert.match(htmlComp, /รูปประกอบแบบตัดออก/);
  assert.equal((htmlComp.match(/class="work-line"/g) || []).length, 15);
});

test('RectAreaP4Worksheet places rectangle width label beside vertical side and keeps p4_both answer-unit neutral', () => {
  const { elements, render } = loadRectAreaWorksheetContext();

  elements.get('selPageCount').value = '1';
  elements.get('selCount').value = '10';

  for (const topic of ['p4_perimeter', 'p4_area', 'p4_both']) {
    elements.get('selTopic').value = topic;
    render();
    const html = elements.get('pages').innerHTML;
    const svgs = html.match(/<svg\b[^>]*class="[^"]*\bmini\b[^"]*"[\s\S]*?<\/svg>/g) || [];
    const rectSvgs = svgs.filter((s) => s.includes('กว้าง'));
    assert.ok(rectSvgs.length >= 3, `${topic}: expected at least 3 rectangle SVGs with กว้าง label, got ${rectSvgs.length}`);
    for (const s of rectSvgs) {
      const rectMatch = s.match(/<rect\b[^>]*\bx="(\d+(?:\.\d+)?)"[^>]*\by="(\d+(?:\.\d+)?)"[^>]*\bwidth="(\d+(?:\.\d+)?)"[^>]*\bheight="(\d+(?:\.\d+)?)"/);
      assert.ok(rectMatch, `${topic}: missing <rect> bounds in ${s}`);
      const [, rx, ry, rw, rh] = rectMatch.map(Number);

      const widthMatch = s.match(/<text\b[^>]*\bx="(\d+(?:\.\d+)?)"[^>]*\by="(\d+(?:\.\d+)?)"[^>]*>[^<]*กว้าง/);
      assert.ok(widthMatch, `${topic}: missing <text x="..." y="..."> for กว้าง label in ${s}`);
      const widthX = Number(widthMatch[1]);
      const widthY = Number(widthMatch[2]);
      assert.ok(widthX > rx + rw, `${topic}: กว้าง label must sit beside right vertical edge (x > ${rx + rw}), got x=${widthX}`);
      assert.ok(widthY >= ry && widthY <= ry + rh, `${topic}: กว้าง label must be vertically centered along vertical edge (${ry}..${ry + rh}), got y=${widthY}`);

      const lengthMatch = s.match(/<text\b[^>]*\bx="(\d+(?:\.\d+)?)"[^>]*\by="(\d+(?:\.\d+)?)"[^>]*>[^<]*ยาว/);
      assert.ok(lengthMatch, `${topic}: missing <text x="..." y="..."> for ยาว label in ${s}`);
      const lengthX = Number(lengthMatch[1]);
      const lengthY = Number(lengthMatch[2]);
      assert.ok(Math.abs(lengthX - (rx + rw / 2)) <= 1, `${topic}: ยาว label must be horizontally centered on rect (${rx + rw / 2}), got x=${lengthX}`);
      assert.ok(lengthY > ry + rh, `${topic}: ยาว label must sit below bottom horizontal edge (y > ${ry + rh}), got y=${lengthY}`);
    }

    if (topic === 'p4_both') {
      const unitSpans = [...html.matchAll(/<span\s+class="answer-unit">([^<]*)<\/span>/g)].map((m) => m[1]);
      assert.equal(unitSpans.length, 10, 'expected 10 .answer-unit spans in p4_both count-10');
      for (const uText of unitSpans) {
        assert.equal(uText, '(ระบุหน่วย)', `p4_both .answer-unit must stay neutral without spoiling unit, got "${uText}"`);
        assert.equal(/(?:ตร\.)?(?:ซม\.|ม\.)/.test(uText), false, `p4_both .answer-unit leaked unit: "${uText}"`);
      }
    }
  }
});

function loadTimeP4WorksheetContext() {
  const htmlPath = path.join(MATH_DIR, 'time-p4-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const inlineScript = scriptMatches
    .map((m) => m[1])
    .find((code) => code.includes('TimeP4Worksheet'));
  assert.ok(inlineScript, 'Could not find inline script exporting TimeP4Worksheet');

  const elements = new Map();
  const makeEl = (id, defaults = {}) => {
    const el = {
      id,
      value: defaults.value ?? '',
      innerHTML: '',
      textContent: '',
      hidden: false,
      disabled: false,
      dataset: { ...(defaults.dataset || {}) },
      classList: {
        add() {},
        remove() {},
        toggle() {},
      },
      addEventListener() {},
      onclick: null,
      onchange: null,
      oninput: null,
    };
    elements.set(id, el);
    return el;
  };
  makeEl('selStyle', { value: 'standard' });
  makeEl('selPageCount', { value: '1' });
  makeEl('selTopic', { value: 'mixed' });
  makeEl('selCount', { value: '6', dataset: { standardCount: '6' } });
  makeEl('inpSchool', { value: 'โรงเรียนบ้านคำไผ่' });
  makeEl('selTeacher', { value: '' });
  makeEl('btnRandom');
  makeEl('answerStepLabel');
  makeEl('btnAnswerPrev');
  makeEl('btnAnswerNext');
  makeEl('btnAnswers');
  makeEl('btnPrint');
  makeEl('pages');

  const sandbox = {
    console: { log() {}, warn() {}, error: console.error },
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Error,
    RangeError,
    URLSearchParams,
    encodeURIComponent,
    location: { origin: 'http://localhost', href: 'http://localhost/games/math/time-p4-worksheet.html', search: '' },
    document: {
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { classList: { add() {}, remove() {}, toggle() {} } },
    },
    KampaiWorksheet: {
      loadTeachers: () => Promise.resolve([]),
      loadSetsModule: () => Promise.reject(new Error('offline unit test')),
      printA4: () => {},
    },
    KampaiQR: {
      toDataUrl: () => 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E',
    },
  };
  sandbox.window = sandbox;

  vm.runInNewContext(inlineScript, sandbox, { filename: 'time-p4-worksheet.html' });
  assert.ok(sandbox.window.TimeP4Worksheet, 'window.TimeP4Worksheet must be exported');
  return { api: sandbox.window.TimeP4Worksheet, elements, render: sandbox.window.render, html };
}

function stripHiddenTimeAnswers(html) {
  let out = html;
  let prev;
  do {
    prev = out;
    out = out
      .replace(/<g\b[^>]*class="[^"]*\btm-ans\b[^"]*"[^>]*>[\s\S]*?<\/g>/gi, '')
      .replace(/<(span|text|div)\b[^>]*class="[^"]*\btm-ans\b[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, '');
  } while (out !== prev);
  return out;
}

test('time-p4-worksheet.html has Grade 4 time metadata (ค 2.1 ป.4/1), standalone A4 assets, and :root-only colors', () => {
  const htmlPath = path.join(MATH_DIR, 'time-p4-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /worksheet-source-media"\s+content="\/games\/math\/time-p4-media\.html"/);
  assert.match(html, /curriculum-indicators"\s+content="ค 2\.1 ป\.4\/1"/);
  assert.match(html, /worksheet-modes\.css\?v=2\.0\.0/);
  assert.match(html, /worksheet-modes\.js\?v=2\.0\.0/);
  assert.match(html, /worksheet-runtime\.js\?v=2\.0\.0/);
  assert.match(html, /kampai-qr\.js\?v=1\.196\.0/);
  assert.equal(html.includes('worksheet-topic.js'), false, 'must be standalone A4 Gold-Standard, not legacy worksheet-topic.js');

  const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
  assert.ok(styleMatch, 'Missing <style> block');
  const styleWithoutRoot = styleMatch[1].replace(/:root\s*\{[\s\S]*?\}/, '');
  const strayHex = styleWithoutRoot.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  assert.deepEqual(strayHex, [], `Found hardcoded hex colors outside :root: ${strayHex.join(', ')}`);
});

test('TimeP4Worksheet convertTimeUnit and calcElapsedMinutes compute exact Grade 4 time results', () => {
  const { api } = loadTimeP4WorksheetContext();
  assert.equal(Object.isFrozen(api), true);
  assert.equal(typeof api.convertTimeUnit, 'function');
  assert.equal(typeof api.calcElapsedMinutes, 'function');
  assert.equal(typeof api.generateTimeProblem, 'function');

  assert.deepEqual(
    { ...api.convertTimeUnit(150, 'min', 'hr_min') },
    { hours: 2, minutes: 30, text: '2 ชั่วโมง 30 นาที' },
  );
  assert.deepEqual(
    { ...api.convertTimeUnit({ days: 3, hours: 6 }, 'day_hr', 'hr') },
    { hours: 78, text: '78 ชั่วโมง' },
  );
  assert.deepEqual(
    { ...api.convertTimeUnit(145, 'sec', 'min_sec') },
    { minutes: 2, seconds: 25, text: '2 นาที 25 วินาที' },
  );
  assert.deepEqual(
    { ...api.convertTimeUnit({ minutes: 3, seconds: 15 }, 'min_sec', 'sec') },
    { seconds: 195, text: '195 วินาที' },
  );
  assert.deepEqual(
    { ...api.convertTimeUnit({ hours: 2, minutes: 45 }, 'hr_min', 'min') },
    { minutes: 165, text: '165 นาที' },
  );
  assert.deepEqual(
    { ...api.convertTimeUnit(54, 'hr', 'day_hr') },
    { days: 2, hours: 6, text: '2 วัน 6 ชั่วโมง' },
  );
  assert.deepEqual(
    { ...api.convertTimeUnit(25, 'day', 'wk_day') },
    { weeks: 3, days: 4, text: '3 สัปดาห์ 4 วัน' },
  );
  assert.deepEqual(
    { ...api.convertTimeUnit({ weeks: 4, days: 3 }, 'wk_day', 'day') },
    { days: 31, text: '31 วัน' },
  );
  assert.deepEqual(
    { ...api.convertTimeUnit(30, 'month', 'yr_month') },
    { years: 2, months: 6, text: '2 ปี 6 เดือน' },
  );

  assert.deepEqual(
    { ...api.calcElapsedMinutes('08:45', '11:20') },
    { totalMinutes: 155, hours: 2, minutes: 35, text: '2 ชั่วโมง 35 นาที' },
  );
  assert.deepEqual(
    { ...api.calcElapsedMinutes('09:00', '11:00') },
    { totalMinutes: 120, hours: 2, minutes: 0, text: '2 ชั่วโมง' },
  );
  assert.deepEqual(
    { ...api.calcElapsedMinutes('13:15', '13:50') },
    { totalMinutes: 35, hours: 0, minutes: 35, text: '35 นาที' },
  );
});

test('TimeP4Worksheet generateTimeProblem produces valid non-duplicate items across all 4 topics', () => {
  const { api } = loadTimeP4WorksheetContext();
  let seed = 20260501;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + ((seed >>> 16) % (max - min + 1));
    },
  };

  // 1. convert
  const usedConv = new Set();
  const convPairs = new Set();
  for (let i = 0; i < 12; i++) {
    const p = api.generateTimeProblem('convert', { rng: detRng, usedKeys: usedConv, index: i });
    assert.equal(p.topic, 'convert');
    const check = api.convertTimeUnit(p.inputValue, p.fromUnit, p.toUnit);
    assert.equal(p.answerText, check.text);
    assert.ok(p.factorHint && p.stepFormula);
    convPairs.add(p.fromUnit + '->' + p.toUnit);
  }
  assert.equal(usedConv.size, 12);
  assert.ok(convPairs.size >= 4, `expected diverse conversion pairs, got ${[...convPairs].join(', ')}`);

  // 2. elapsed_timeline
  const usedTl = new Set();
  for (let i = 0; i < 12; i++) {
    const p = api.generateTimeProblem('elapsed_timeline', { rng: detRng, usedKeys: usedTl, index: i });
    assert.equal(p.topic, 'elapsed_timeline');
    const check = api.calcElapsedMinutes(p.startTime, p.endTime);
    assert.equal(p.elapsed.totalMinutes, check.totalMinutes);
    assert.equal(p.elapsed.text, check.text);
    assert.ok(Array.isArray(p.hops) && p.hops.length >= 2 && p.hops.length <= 3);
    const hopSum = p.hops.reduce((sum, h) => sum + h.deltaMin, 0);
    assert.equal(hopSum, check.totalMinutes);
  }
  assert.equal(usedTl.size, 12);

  // 3. schedule
  const usedSched = new Set();
  for (let i = 0; i < 12; i++) {
    const p = api.generateTimeProblem('schedule', { rng: detRng, usedKeys: usedSched, index: i });
    assert.equal(p.topic, 'schedule');
    assert.equal(p.rows.length, 3, 'schedule card must have 3 compact rows');
    const targetRow = p.rows[p.targetIndex];
    assert.ok(targetRow, 'schedule target row must exist');
    const check = api.calcElapsedMinutes(targetRow.start, targetRow.end);
    assert.equal(p.elapsed.totalMinutes, check.totalMinutes);
    assert.equal(p.answerText, check.text);
  }
  assert.equal(usedSched.size, 12);

  // 4. word_time
  const usedWord = new Set();
  const wordSubtypes = new Set();
  for (let i = 0; i < 12; i++) {
    const p = api.generateTimeProblem('word_time', { rng: detRng, usedKeys: usedWord, index: i });
    assert.equal(p.topic, 'word_time');
    wordSubtypes.add(p.subType);
    assert.ok(p.story && p.story.length >= 20);
    assert.ok(p.stepGiven && p.stepCalc && p.answerText);
    const check = api.calcElapsedMinutes(p.startTime, p.endTime);
    assert.equal(p.elapsed.totalMinutes, check.totalMinutes);
  }
  assert.equal(usedWord.size, 12);
  assert.deepEqual([...wordSubtypes].sort(), ['find_elapsed', 'find_end', 'find_start']);
});

test('TimeP4Worksheet renders SVG timelines, schedule tables, conversion & word scaffolds with strict zero-spoiler', () => {
  const { elements, render } = loadTimeP4WorksheetContext();

  // 1. elapsed_timeline
  elements.get('selTopic').value = 'elapsed_timeline';
  elements.get('selCount').value = '6';
  render();
  const htmlTl = elements.get('pages').innerHTML;
  const tlSvgs = htmlTl.match(/<svg\b[^>]*class="[^"]*tm-timeline-svg[^"]*"/g) || [];
  assert.equal(tlSvgs.length, 6, 'expected 6 inline SVG timelines for 6 elapsed_timeline questions');
  assert.match(htmlTl, /class="[^"]*tm-tl-arc[^"]*"/);
  const visibleTlText = stripHiddenTimeAnswers(htmlTl).replace(/<[^>]+>/g, ' ');
  assert.equal(/\+\d+\s*(?:นาที|ชม\.)/.test(visibleTlText), false, `elapsed_timeline leaked jump delta outside .tm-ans: ${visibleTlText.match(/\+\d+\s*(?:นาที|ชม\.)/)}`);

  // 2. convert
  elements.get('selTopic').value = 'convert';
  elements.get('selCount').value = '6';
  render();
  const htmlConv = elements.get('pages').innerHTML;
  assert.equal((htmlConv.match(/class="[^"]*tm-conv-hint[^"]*"/g) || []).length, 6);
  assert.equal((htmlConv.match(/class="[^"]*tm-conv-step[^"]*"/g) || []).length, 6);

  // 3. schedule
  elements.get('selTopic').value = 'schedule';
  elements.get('selCount').value = '6';
  render();
  const htmlSched = elements.get('pages').innerHTML;
  assert.equal((htmlSched.match(/<table\b[^>]*class="[^"]*tm-sched-table[^"]*"/g) || []).length, 6);
  assert.equal((htmlSched.match(/<tbody>[\s\S]*?<\/tbody>/g) || []).every((tb) => (tb.match(/<tr\b/g) || []).length === 3), true, 'every schedule table must have 3 rows');

  // 4. word_time
  elements.get('selTopic').value = 'word_time';
  elements.get('selCount').value = '6';
  render();
  const htmlWord = elements.get('pages').innerHTML;
  assert.equal((htmlWord.match(/class="[^"]*tm-word-steps[^"]*"/g) || []).length, 6);
  assert.equal((htmlWord.match(/class="[^"]*tm-step-row[^"]*"/g) || []).length, 18, 'expected 3 step rows per word_time card (6 x 3 = 18)');
});

function loadDataChartP4WorksheetContext() {
  const htmlPath = path.join(MATH_DIR, 'data-chart-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const inlineScript = scriptMatches
    .map((m) => m[1])
    .find((code) => code.includes('DataChartP4Worksheet'));
  assert.ok(inlineScript, 'Could not find inline script exporting DataChartP4Worksheet');

  const elements = new Map();
  const makeEl = (id, defaults = {}) => {
    const el = {
      id,
      value: defaults.value ?? '',
      innerHTML: '',
      textContent: '',
      hidden: false,
      disabled: false,
      dataset: { ...(defaults.dataset || {}) },
      classList: {
        add() {},
        remove() {},
        toggle() {},
      },
      addEventListener() {},
      onclick: null,
      onchange: null,
      oninput: null,
    };
    elements.set(id, el);
    return el;
  };
  makeEl('selStyle', { value: 'standard' });
  makeEl('selPageCount', { value: '1' });
  makeEl('selTopic', { value: 'mixed' });
  makeEl('selCount', { value: '4', dataset: { standardCount: '5' } });
  makeEl('inpSchool', { value: 'โรงเรียนบ้านคำไผ่' });
  makeEl('selTeacher', { value: '' });
  makeEl('btnRandom');
  makeEl('answerStepLabel');
  makeEl('btnAnswerPrev');
  makeEl('btnAnswerNext');
  makeEl('btnAnswers');
  makeEl('btnPrint');
  makeEl('pages');

  const sandbox = {
    console: { log() {}, warn() {}, error: console.error },
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Error,
    RangeError,
    URLSearchParams,
    encodeURIComponent,
    location: { origin: 'http://localhost', href: 'http://localhost/games/math/data-chart-worksheet.html', search: '' },
    document: {
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { classList: { add() {}, remove() {}, toggle() {} } },
    },
    KampaiWorksheet: {
      loadTeachers: () => Promise.resolve([]),
      loadSetsModule: () => Promise.reject(new Error('offline unit test')),
      printA4: () => {},
    },
    KampaiQR: {
      toDataUrl: () => 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E',
    },
  };
  sandbox.window = sandbox;

  vm.runInNewContext(inlineScript, sandbox, { filename: 'data-chart-worksheet.html' });
  assert.ok(sandbox.window.DataChartP4Worksheet, 'window.DataChartP4Worksheet must be exported');
  return { api: sandbox.window.DataChartP4Worksheet, elements, render: sandbox.window.render, html };
}

function stripHiddenDataChartAnswers(html) {
  let out = html;
  let prev;
  do {
    prev = out;
    out = out
      .replace(/<g\b[^>]*class="[^"]*\bdc-ans\b[^"]*"[^>]*>[\s\S]*?<\/g>/gi, '')
      .replace(/<(span|text|div)\b[^>]*class="[^"]*\bdc-ans\b[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, '');
  } while (out !== prev);
  return out;
}

test('data-chart-worksheet.html has Grade 4 metadata (ค 3.1 ป.4/1), standalone A4 v2.0.0 assets, :root-only colors, and required scaffold tokens', () => {
  const htmlPath = path.join(MATH_DIR, 'data-chart-worksheet.html');
  assert.ok(fs.existsSync(htmlPath), `Missing worksheet file: ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /worksheet-source-media"\s+content="\/games\/math\/math-data-hub\/index\.html"/);
  assert.match(html, /curriculum-indicators"\s+content="ค 3\.1 ป\.4\/1"/);
  assert.match(html, /worksheet-modes\.css\?v=2\.0\.0/);
  assert.match(html, /worksheet-modes\.js\?v=2\.0\.0/);
  assert.match(html, /worksheet-runtime\.js\?v=2\.0\.0/);
  assert.match(html, /kampai-qr\.js\?v=1\.196\.0/);
  assert.equal(html.includes('worksheet-topic.js'), false, 'must be standalone A4 Gold-Standard, not legacy worksheet-topic.js');
  assert.ok(html.includes('mini-table'), 'must preserve mini-table verifier token');
  assert.ok(html.includes('chart-grid'), 'must preserve chart-grid verifier token');
  assert.ok(html.includes('scale-box'), 'must preserve scale-box verifier token');

  const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
  assert.ok(styleMatch, 'Missing <style> block');
  const styleWithoutRoot = styleMatch[1].replace(/:root\s*\{[\s\S]*?\}/, '');
  const strayHex = styleWithoutRoot.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  assert.deepEqual(strayHex, [], `Found hardcoded hex colors outside :root: ${strayHex.join(', ')}`);
});

test('DataChartP4Worksheet buildTwoWayTable enforces rowSums === colSums === grandTotal and valid blank cells', () => {
  const { api } = loadDataChartP4WorksheetContext();
  assert.equal(Object.isFrozen(api), true);
  assert.equal(typeof api.buildBarChartSvg, 'function');
  assert.equal(typeof api.buildTwoWayTable, 'function');
  assert.equal(typeof api.generateDataProblem, 'function');

  const tbl = api.buildTwoWayTable({
    title: 'จำนวนนักเรียน ป.4 ที่ยืมหนังสือห้องสมุด',
    rowHeader: 'เพศ',
    rowLabels: ['ชาย', 'หญิง'],
    colLabels: ['นิทาน', 'วิทย์', 'การ์ตูน'],
    cells: [
      [14, 18, 12],
      [20, 15, 11],
    ],
    unit: 'คน',
  });

  assert.deepEqual(Array.from(tbl.rowSums), [44, 46]);
  assert.deepEqual(Array.from(tbl.colSums), [34, 33, 23]);
  assert.equal(tbl.grandTotal, 90);
  assert.equal(tbl.rowSumTotal, 90);
  assert.equal(tbl.colSumTotal, 90);
  assert.ok(tbl.blanks.length >= 2 && tbl.blanks.length <= 3, `expected 2-3 blanks, got ${tbl.blanks.length}`);
  assert.match(tbl.html, /class="[^"]*mini-table[^"]*"/);
  assert.match(tbl.html, /class="[^"]*dc-ans[^"]*"/);
});

test('DataChartP4Worksheet buildBarChartSvg renders accurate normal, broken-axis (ย่นระยะ), and drawable chart-grid SVGs', () => {
  const { api } = loadDataChartP4WorksheetContext();

  // Standard bar chart (startValue = 0)
  const normalSvg = api.buildBarChartSvg({
    title: 'ผลไม้ยอดนิยมในสหกรณ์โรงเรียน',
    unit: 'ผล',
    categories: ['มะม่วง', 'ชมพู่', 'ฝรั่ง', 'แตงโม'],
    values: [15, 25, 10, 20],
    step: 5,
    startValue: 0,
    maxValue: 30,
    mode: 'read',
  });
  assert.match(normalSvg, /^<svg\b/);
  assert.equal(normalSvg.includes('data-axis-break="true"'), false, 'standard bar chart must not render axis break');
  const normalBars = [...normalSvg.matchAll(/<rect\b[^>]*class="[^"]*dc-bar\b[^"]*"[^>]*data-value="(\d+)"[^>]*data-bar-top="([\d.]+)"[^>]*data-bar-height="([\d.]+)"/g)];
  assert.equal(normalBars.length, 4, 'expected 4 data bars in standard bar chart');
  // Higher value => smaller y (higher bar) and larger height
  const nH = normalBars.map((m) => ({ v: Number(m[1]), top: Number(m[2]), h: Number(m[3]) }));
  assert.ok(nH[1].h > nH[3].h && nH[3].h > nH[0].h && nH[0].h > nH[2].h, 'normal bar heights must strictly match values');
  // Check exact proportionality: v=20 should be exactly 2x height of v=10
  assert.ok(Math.abs(nH[3].h / nH[2].h - 2.0) < 0.02, `expected 20/10 height ratio = 2.0, got ${nH[3].h / nH[2].h}`);

  // Broken-axis bar chart (startValue > 0)
  const brokenSvg = api.buildBarChartSvg({
    title: 'เงินออมนักเรียน ป.4 เดือนมิถุนายน',
    unit: 'บาท',
    categories: ['ต้นกล้า', 'น้ำใส', 'ภูผา', 'ใบเตย'],
    values: [220, 260, 240, 280],
    step: 20,
    startValue: 200,
    maxValue: 300,
    mode: 'broken',
  });
  assert.match(brokenSvg, /data-start-value="200"/);
  assert.match(brokenSvg, /data-axis-break="true"/);
  assert.match(brokenSvg, /class="[^"]*dc-axis-break[^"]*"/);
  const brokenBars = [...brokenSvg.matchAll(/<rect\b[^>]*class="[^"]*dc-bar\b[^"]*"[^>]*data-value="(\d+)"[^>]*data-bar-top="([\d.]+)"[^>]*data-bar-height="([\d.]+)"/g)];
  assert.equal(brokenBars.length, 4, 'expected 4 data bars in broken-axis bar chart');
  const bH = brokenBars.map((m) => ({ v: Number(m[1]), top: Number(m[2]), h: Number(m[3]) }));
  // Values 220, 240, 260, 280 are evenly spaced by 20 -> bar top differences must be equal!
  const diff1 = bH[0].top - bH[2].top; // 220 -> 240
  const diff2 = bH[2].top - bH[1].top; // 240 -> 260
  const diff3 = bH[1].top - bH[3].top; // 260 -> 280
  assert.ok(diff1 > 5, `expected positive top-Y step above break, got ${diff1}`);
  assert.ok(Math.abs(diff1 - diff2) <= 0.3 && Math.abs(diff2 - diff3) <= 0.3, `broken-axis scale must be linear above startValue: ${diff1}, ${diff2}, ${diff3}`);

  // Drawable bar chart (mode = 'draw')
  const drawSvg = api.buildBarChartSvg({
    title: 'จำนวนส้มที่เก็บได้จากสวนเกษตร',
    unit: 'ผล',
    categories: ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสฯ'],
    values: [10, 20, 15, 25],
    step: 5,
    startValue: 0,
    maxValue: 30,
    mode: 'draw',
  });
  assert.match(drawSvg, /class="[^"]*chart-grid[^"]*"/);
  assert.match(drawSvg, /class="[^"]*dc-bar-ans[^"]*"/);
  const visibleDrawSvg = stripHiddenDataChartAnswers(drawSvg);
  assert.equal(visibleDrawSvg.includes('dc-bar-ans'), false, 'bar_draw answer bars must stay hidden inside .dc-ans');
});

test('DataChartP4Worksheet generateDataProblem produces authentic Thai school data with zero corporate labels across all topics', () => {
  const { api } = loadDataChartP4WorksheetContext();
  let seed = 20260520;
  const detRng = {
    randomInt(min, max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return min + ((seed >>> 16) % (max - min + 1));
    },
  };

  const bannedRe = /\b(?:Q[1-4]|Group\s*[A-D]|Team\s*[A-D]|Item\s*[A-D])\b/i;
  const checkLabelsAuthentic = (labels, ctx) => {
    for (const lbl of labels) {
      assert.equal(bannedRe.test(lbl), false, `Found banned corporate label "${lbl}" in ${ctx}`);
      assert.equal(/^[A-D]$/i.test(lbl.trim()), false, `Found single-letter label "${lbl}" in ${ctx}`);
      assert.match(lbl, /[\u0E00-\u0E7F]/, `Expected Thai elementary label, got "${lbl}" in ${ctx}`);
    }
  };

  // 1. bar_read
  const usedRead = new Set();
  for (let i = 0; i < 8; i++) {
    const p = api.generateDataProblem('bar_read', { rng: detRng, usedKeys: usedRead, index: i });
    assert.equal(p.topic, 'bar_read');
    assert.equal(p.startValue, 0);
    assert.equal(p.categories.length, 4);
    assert.equal(p.values.length, 4);
    assert.equal(p.subQuestions.length, 2);
    checkLabelsAuthentic(p.categories, 'bar_read');
  }
  assert.equal(usedRead.size, 8);

  // 2. bar_broken
  const usedBroken = new Set();
  for (let i = 0; i < 8; i++) {
    const p = api.generateDataProblem('bar_broken', { rng: detRng, usedKeys: usedBroken, index: i });
    assert.equal(p.topic, 'bar_broken');
    assert.ok(p.startValue > 0, `bar_broken must have startValue > 0, got ${p.startValue}`);
    assert.ok(p.values.every((v) => v >= p.startValue && v <= p.maxValue), 'bar_broken values must lie within [startValue, maxValue]');
    assert.equal(p.subQuestions.length, 2);
    checkLabelsAuthentic(p.categories, 'bar_broken');
  }
  assert.equal(usedBroken.size, 8);

  // 3. two_way
  const usedTwoWay = new Set();
  for (let i = 0; i < 8; i++) {
    const p = api.generateDataProblem('two_way', { rng: detRng, usedKeys: usedTwoWay, index: i });
    assert.equal(p.topic, 'two_way');
    const t = p.table;
    const sumRows = t.rowSums.reduce((a, b) => a + b, 0);
    const sumCols = t.colSums.reduce((a, b) => a + b, 0);
    assert.equal(sumRows, t.grandTotal);
    assert.equal(sumCols, t.grandTotal);
    assert.equal(t.rowSumTotal, t.grandTotal);
    assert.equal(t.colSumTotal, t.grandTotal);
    assert.ok(t.blanks.length >= 2 && t.blanks.length <= 3);
    checkLabelsAuthentic([...t.rowLabels, ...t.colLabels], 'two_way');
  }
  assert.equal(usedTwoWay.size, 8);

  // 4. bar_draw
  const usedDraw = new Set();
  for (let i = 0; i < 8; i++) {
    const p = api.generateDataProblem('bar_draw', { rng: detRng, usedKeys: usedDraw, index: i });
    assert.equal(p.topic, 'bar_draw');
    assert.equal(p.startValue, 0);
    assert.equal(p.categories.length, 4);
    assert.ok(p.values.every((v) => v % p.step === 0 || (v * 2) % p.step === 0), 'bar_draw values must align cleanly to step or half-step');
    checkLabelsAuthentic(p.categories, 'bar_draw');
  }
  assert.equal(usedDraw.size, 8);
});

test('DataChartP4Worksheet renders mini-table, chart-grid, scale-box and keeps teacher answers inside .dc-ans', () => {
  const { elements, render } = loadDataChartP4WorksheetContext();

  elements.get('selTopic').value = 'mixed';
  elements.get('selCount').value = '4';
  render();
  const htmlMixed = elements.get('pages').innerHTML;
  assert.match(htmlMixed, /class="[^"]*mini-table[^"]*"/);
  assert.match(htmlMixed, /class="[^"]*chart-grid[^"]*"/);
  assert.match(htmlMixed, /class="[^"]*scale-box[^"]*"/);
  assert.match(htmlMixed, /data-axis-break="true"/);

  // Zero corporate labels anywhere in rendered mixed sheet
  const plainText = htmlMixed.replace(/<[^>]+>/g, ' ');
  assert.equal(/\bQ[1-4]\b/.test(plainText), false, 'Rendered sheet must not contain Q1-Q4 corporate labels');

  // Verify bar_draw renders mini-table + chart-grid and hides answer bars inside .dc-ans
  elements.get('selTopic').value = 'bar_draw';
  elements.get('selCount').value = '4';
  render();
  const htmlDraw = elements.get('pages').innerHTML;
  assert.equal((htmlDraw.match(/class="[^"]*mini-table[^"]*"/g) || []).length, 4);
  assert.equal((htmlDraw.match(/class="[^"]*chart-grid[^"]*"/g) || []).length, 4);
  assert.equal(stripHiddenDataChartAnswers(htmlDraw).includes('dc-bar-ans'), false);
});
