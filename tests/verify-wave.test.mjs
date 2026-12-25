#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanCatalog } from '../scripts/audit-games-catalog.mjs';
import { selectWaveEntries } from '../scripts/verify-wave.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const VERIFY_WAVE_SCRIPT = join(REPO_ROOT, 'scripts', 'verify-wave.mjs');
const VERIFY_GAME_SCRIPT = join(REPO_ROOT, 'scripts', 'verify-game.mjs');
const MANIFEST_PATH = join(REPO_ROOT, 'docs', 'game-evolution', 'catalog-manifest.json');

function writeFile(root, relPath, content) {
  const full = join(root, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
  return full;
}

function makeFixtureHtml(slug) {
  return `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
<title>${slug}</title>
<style>button:focus-visible{outline:2px solid #fff}@media (prefers-reduced-motion: reduce){*{animation:none}}</style>
</head>
<body>
<button data-kampai-action="start">Start</button>
<div id="kampai-result"></div>
<button data-kampai-action="restart">Restart</button>
<script src="/games/kampai-sdk.js"></script>
<script src="/games/kampai-juice.js"></script>
<script src="/games/kampai-versus.js"></script>
<script>
const GAME_SLUG = '${slug}';
KAMPAI.beginRound();
KAMPAI.sound.mountToggles();
window.KampaiJuice && window.KampaiJuice.reset && window.KampaiJuice.reset();
KampaiVersus.create({ onPlay: () => {}, onEnd: () => {} });
KAMPAI.submitScore(10);
</script>
</body>
</html>`;
}

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(`  ${err.message}`);
    failed++;
  }
}

const realManifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));

test('package.json defines verify:wave script', () => {
  const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts?.['verify:wave'], 'node scripts/verify-wave.mjs');
});

test('selectWaveEntries selects exactly 47 eligible Tier C math & tech entries sorted deterministically', () => {
  const selected = selectWaveEntries(realManifest, { subjects: ['math', 'tech'] });
  assert.equal(selected.length, 47, `expected 47 math+tech Tier C eligible entries, got ${selected.length}`);

  const excludedTiers = new Set([
    'archive-duplicate',
    'reclassify-media',
    'tier-a-godot',
    'tier-b-web-flagship',
  ]);
  for (const entry of selected) {
    assert.equal(entry.eligibleForUpgrade, true, `${entry.entryId} must be eligibleForUpgrade`);
    assert.ok(['math', 'tech'].includes(entry.subject), `${entry.entryId} subject must be math or tech`);
    assert.ok(!excludedTiers.has(entry.tier), `${entry.entryId} tier ${entry.tier} must be excluded`);
    assert.ok(
      ['tier-c-engine-candidate', 'tier-c-retrofit'].includes(entry.tier),
      `${entry.entryId} unexpected tier ${entry.tier}`
    );
  }

  const ids = selected.map((e) => e.entryId);
  const sorted = [...ids].sort((a, b) => a.localeCompare(b));
  assert.deepEqual(ids, sorted, 'entries must be sorted deterministically by entryId');
});

test('selectWaveEntries enforces eligibleForUpgrade, case-insensitive subjects, slugs, offset, limit, and explicit tier', () => {
  const synthetic = {
    entries: [
      { entryId: 'tech/zeta#single', subject: 'tech', slug: 'zeta', relPath: 'public/games/tech/zeta.html', tier: 'tier-c-retrofit', eligibleForUpgrade: true },
      { entryId: 'math/beta#folder', subject: 'math', slug: 'beta', relPath: 'public/games/math/beta/index.html', tier: 'tier-c-engine-candidate', eligibleForUpgrade: true },
      { entryId: 'math/alpha#single', subject: 'math', slug: 'alpha', relPath: 'public/games/math/alpha.html', tier: 'tier-c-retrofit', eligibleForUpgrade: true },
      { entryId: 'math/dup#single', subject: 'math', slug: 'dup', relPath: 'public/games/math/dup.html', tier: 'archive-duplicate', eligibleForUpgrade: false },
      { entryId: 'math/media#single', subject: 'math', slug: 'media', relPath: 'public/games/math/media.html', tier: 'reclassify-media', eligibleForUpgrade: false },
      { entryId: 'math/fake-eligible#single', subject: 'math', slug: 'fake-eligible', relPath: 'public/games/math/fake.html', tier: 'tier-c-retrofit', eligibleForUpgrade: false },
      { entryId: 'math/flagship#folder', subject: 'math', slug: 'flagship', relPath: 'public/games/math/flagship/index.html', tier: 'tier-b-web-flagship', eligibleForUpgrade: true },
      { entryId: 'thai/gamma#single', subject: 'thai', slug: 'gamma', relPath: 'public/games/thai/gamma.html', tier: 'tier-c-retrofit', eligibleForUpgrade: true },
    ],
  };

  assert.deepEqual(
    selectWaveEntries(synthetic, { subjects: ['MATH', 'Tech'] }).map((e) => e.entryId),
    ['math/alpha#single', 'math/beta#folder', 'tech/zeta#single']
  );

  assert.deepEqual(
    selectWaveEntries(synthetic, {}).map((e) => e.entryId),
    ['math/alpha#single', 'math/beta#folder', 'tech/zeta#single', 'thai/gamma#single']
  );

  assert.deepEqual(
    selectWaveEntries(synthetic, { subjects: ['math', 'tech'], slugs: ['zeta', 'alpha'] }).map((e) => e.entryId),
    ['math/alpha#single', 'tech/zeta#single']
  );

  assert.deepEqual(
    selectWaveEntries(synthetic, { subjects: ['math', 'tech'], offset: 1, limit: 1 }).map((e) => e.entryId),
    ['math/beta#folder']
  );

  assert.deepEqual(
    selectWaveEntries(synthetic, { subjects: ['math', 'tech'], limit: 0 }),
    []
  );

  assert.deepEqual(
    selectWaveEntries(synthetic, { tiers: ['tier-b-web-flagship'] }).map((e) => e.entryId),
    ['math/flagship#folder']
  );

  assert.deepEqual(
    selectWaveEntries(synthetic, { tiers: ['archive-duplicate', 'reclassify-media'] }),
    []
  );
});

test('CLI --subjects math,tech --dry-run exits 0 and prints deterministic 47-entry worklist', () => {
  const result = spawnSync(
    process.execPath,
    [VERIFY_WAVE_SCRIPT, '--subjects', 'math,tech', '--dry-run'],
    { cwd: REPO_ROOT, encoding: 'utf8' }
  );
  assert.equal(result.status, 0, `expected exit 0, got ${result.status}: ${result.stderr}`);
  const expected = selectWaveEntries(realManifest, { subjects: ['math', 'tech'] });
  const stdout = result.stdout || '';
  assert.match(stdout, /\b47\b/);

  let lastIdx = -1;
  for (const entry of expected) {
    const idx = stdout.indexOf(entry.entryId);
    assert.ok(idx > lastIdx, `expected ${entry.entryId} in sorted order after index ${lastIdx}`);
    lastIdx = idx;
  }

  const jsonStart = stdout.indexOf('\n{');
  assert.ok(jsonStart >= 0, 'expected JSON summary in --dry-run output');
  const summary = JSON.parse(stdout.slice(jsonStart + 1));
  assert.equal(summary.total, 47);
  assert.equal(summary.dryRun, true);
});

test('CLI supports --only, --offset, --limit, --static-only, --manifest, and --report', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'kampai-verify-wave-cli-'));
  try {
    const dryRes = spawnSync(
      process.execPath,
      [VERIFY_WAVE_SCRIPT, '--subjects', 'math,tech', '--only', 'math-detective,24,add-sub', '--offset', '0', '--limit', '1', '--dry-run'],
      { cwd: REPO_ROOT, encoding: 'utf8' }
    );
    assert.equal(dryRes.status, 0, `dry-run with --only failed: ${dryRes.stderr}`);

    // Fixture with one invalid game file -> --static-only should exit 1 and emit structured JSON report
    const badFile = writeFile(tmp, 'public/games/math/bad-fixture.html', '<html><body>broken</body></html>');
    const manifestFile = writeFile(
      tmp,
      'manifest.json',
      JSON.stringify({
        entries: [
          {
            entryId: 'math/bad-fixture#single',
            subject: 'math',
            slug: 'bad-fixture',
            relPath: badFile,
            tier: 'tier-c-retrofit',
            eligibleForUpgrade: true,
          },
          {
            entryId: 'math/dup-skip#single',
            subject: 'math',
            slug: 'dup-skip',
            relPath: badFile,
            tier: 'archive-duplicate',
            eligibleForUpgrade: false,
          },
        ],
      })
    );
    const reportFile = join(tmp, 'wave-report.json');
    const runRes = spawnSync(
      process.execPath,
      [VERIFY_WAVE_SCRIPT, '--subjects', 'math', '--static-only', `--manifest=${manifestFile}`, `--report=${reportFile}`],
      { cwd: REPO_ROOT, encoding: 'utf8' }
    );
    assert.equal(runRes.status, 1, `expected exit 1 on failed game, got ${runRes.status}`);
    assert.equal(existsSync(reportFile), true, 'expected report JSON file to be written');
    const report = JSON.parse(readFileSync(reportFile, 'utf8'));
    assert.ok(report.generatedAt);
    assert.equal(report.total, 1);
    assert.equal(report.passed, 0);
    assert.equal(report.failed, 1);
    assert.equal(report.skipped, 0);
    assert.equal(report.entries.length, 1);
    assert.equal(report.failures.length, 1);
    assert.equal(report.failures[0].entryId, 'math/bad-fixture#single');
    assert.equal(report.failures[0].relPath, badFile);
    assert.equal(report.failures[0].exitCode, 1);
    assert.ok(report.failures[0].error, 'expected non-empty concise failure error');

    // Empty slice exits 0
    const emptyRes = spawnSync(
      process.execPath,
      [VERIFY_WAVE_SCRIPT, '--only', 'does-not-exist', '--dry-run', `--manifest=${manifestFile}`],
      { cwd: REPO_ROOT, encoding: 'utf8' }
    );
    assert.equal(emptyRes.status, 0);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('verify-game Check 6/6b resolves batch migrations (*_phase6a_*.sql) with game_docs + version', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'kampai-verify-batch-mig-'));
  try {
    const migDir = join(tmp, 'migrations');
    mkdirSync(migDir, { recursive: true });

    // Batch migration referencing 'wave6a-batch-slug' via quoted slug
    // and 'batch-url-only' via external_url only (must NOT match prefix 'batch-url')
    writeFile(
      tmp,
      'migrations/626_phase6a_math_tech_v2.sql',
      `
      INSERT INTO public.game_docs (item_id, game_format, version)
      SELECT id, 'batch v2', 'v2.0.0'
      FROM public.educational_hub_items
      WHERE game_slug = 'wave6a-batch-slug'
         OR external_url = '/games/math/batch-url-only/index.html';
      `
    );
    // Older slug-named migration WITHOUT game_docs for 'older-slug-with-batch-docs'
    writeFile(
      tmp,
      'migrations/100_seed_older_slug_with_batch_docs.sql',
      `INSERT INTO public.educational_hub_items (game_slug) VALUES ('older-slug-with-batch-docs');`
    );
    // Newer batch migration WITH game_docs for 'older-slug-with-batch-docs'
    writeFile(
      tmp,
      'migrations/627_phase6a_upgrade_docs.sql',
      `
      INSERT INTO public.game_docs (item_id, game_format, version)
      SELECT id, 'batch upgraded', 'v2.1.0'
      FROM public.educational_hub_items
      WHERE game_slug = 'older-slug-with-batch-docs';
      `
    );
    // Legacy fallback
    writeFile(
      tmp,
      'migrations/075_track_all_legacy_games.sql',
      `UPDATE public.educational_hub_items SET tracked_game = true WHERE game_slug = 'legacy-only-slug';`
    );

    const runCheck = (slug) => {
      const gameFile = writeFile(tmp, `games/${slug}/index.html`, makeFixtureHtml(slug));
      const reportFile = join(tmp, `report-${slug}.json`);
      spawnSync(
        process.execPath,
        [VERIFY_GAME_SCRIPT, gameFile, '--json', `--report=${reportFile}`, `--migrations-dir=${migDir}`],
        { cwd: REPO_ROOT, encoding: 'utf8' }
      );
      return JSON.parse(readFileSync(reportFile, 'utf8'));
    };

    const batchQuote = runCheck('wave6a-batch-slug');
    assert.equal(
      batchQuote.issues.filter((i) => i.check === 'migration' || i.check === 'game_docs').length,
      0,
      `expected batch migration pass for wave6a-batch-slug, got ${JSON.stringify(batchQuote.issues)}`
    );

    const upgradedDocs = runCheck('older-slug-with-batch-docs');
    assert.equal(
      upgradedDocs.issues.filter((i) => i.check === 'migration' || i.check === 'game_docs').length,
      0,
      `expected newer batch migration to satisfy game_docs, got ${JSON.stringify(upgradedDocs.issues)}`
    );

    const urlMatch = runCheck('batch-url-only');
    assert.equal(
      urlMatch.issues.filter((i) => i.check === 'migration' || i.check === 'game_docs').length,
      0,
      `expected external_url match for batch-url-only, got ${JSON.stringify(urlMatch.issues)}`
    );

    const prefixMiss = runCheck('batch-url');
    assert.ok(
      prefixMiss.issues.some((i) => i.check === 'migration'),
      `prefix 'batch-url' must NOT match '/games/math/batch-url-only/index.html'`
    );

    const legacyHit = runCheck('legacy-only-slug');
    assert.equal(legacyHit.issues.filter((i) => i.check === 'migration').length, 0);
    assert.ok(
      legacyHit.issues.some((i) => i.check === 'game_docs'),
      '075_track_all_legacy_games.sql without game_docs should still fail Check 6b'
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('audit-games-catalog aligns Godot wrapper audio and juice detection with verify-game', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'kampai-audit-godot-parity-'));
  try {
    writeFile(
      tmp,
      'public/games/math/godot-dom-controls/index.html',
      `<script src="/games/kampai-sdk.js"></script>
       <script src="/games/kampai-versus.js"></script>
       <script src="/games/godot-runtime/kampai-godot-loader.js"></script>
       <input id="vol-bgm" type="range"><input id="vol-sfx" type="range">
       <script>const cfg = { reduceShake: false };</script>`
    );
    writeFile(
      tmp,
      'public/games/math/godot-boot-vars/index.html',
      `<script src="/games/kampai-sdk.js"></script>
       <script src="/games/kampai-versus.js"></script>
       <script>window.KampaiGodot.boot({}); const cfg = { bgmVol: 0.8, sfxVol: 1, reduceShake: true };</script>`
    );
    writeFile(
      tmp,
      'public/games/math/godot-bare/index.html',
      `<script src="/games/kampai-sdk.js"></script>
       <script src="/games/kampai-versus.js"></script>
       <script src="/games/godot-runtime/kampai-godot-loader.js"></script>`
    );
    writeFile(
      tmp,
      'public/games/math/non-godot-decoy/index.html',
      `<script src="/games/kampai-sdk.js"></script>
       <script src="/games/kampai-versus.js"></script>
       <input id="vol-bgm"><input id="vol-sfx"><script>const reduceShake = false;</script>`
    );

    const res = scanCatalog(tmp);
    const byId = new Map(res.entries.map((e) => [e.entryId, e]));

    assert.equal(byId.get('math/godot-dom-controls#folder').usesSound, true);
    assert.equal(byId.get('math/godot-dom-controls#folder').usesJuice, true);
    assert.equal(byId.get('math/godot-boot-vars#folder').usesSound, true);
    assert.equal(byId.get('math/godot-boot-vars#folder').usesJuice, true);
    assert.equal(byId.get('math/godot-bare#folder').usesSound, false);
    assert.equal(byId.get('math/godot-bare#folder').usesJuice, false);
    assert.equal(byId.get('math/non-godot-decoy#folder').usesSound, false);
    assert.equal(byId.get('math/non-godot-decoy#folder').usesJuice, false);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
