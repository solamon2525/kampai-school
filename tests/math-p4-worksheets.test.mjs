import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
  '/games/math/rounding-worksheet.html', // Wave 1 target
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
