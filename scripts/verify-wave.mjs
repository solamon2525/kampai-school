#!/usr/bin/env node
/**
 * verify-wave.mjs
 *
 * Manifest-driven batch verification runner for Phase 6 Tier C rollout.
 * Reads `docs/game-evolution/catalog-manifest.json`, strictly filters
 * `eligibleForUpgrade === true`, sorts deterministically by `entryId`,
 * and runs `scripts/verify-game-all.mjs` (or `verify-game.mjs --strict`
 * with `--static-only`) sequentially across the selected wave slice.
 *
 * USAGE:
 *   pnpm verify:wave -- --subjects math,tech --dry-run
 *   pnpm verify:wave -- --subjects math,tech --slugs math-detective,mth
 *   pnpm verify:wave -- --subjects thai,english --offset 0 --limit 10 --static-only
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_ROOT = resolve(__dirname, '..');

export const DEFAULT_TIERS = ['tier-c-engine-candidate', 'tier-c-retrofit'];
const DEFAULT_MANIFEST = 'docs/game-evolution/catalog-manifest.json';
const DEFAULT_REPORT = '.artifacts/game-verify/wave-report.json';

function toList(value) {
  if (!value) return [];
  const items = Array.isArray(value) ? value : String(value).split(',');
  return items.map((s) => String(s).trim().toLowerCase()).filter(Boolean);
}

/**
 * Filter and deterministically sort eligible manifest entries for a wave run.
 * Always enforces `entry.eligibleForUpgrade === true` regardless of tier filter.
 */
export function selectWaveEntries(manifest, options = {}) {
  const entries = Array.isArray(manifest?.entries) ? manifest.entries : [];
  const subjects = toList(options.subjects);
  const rawTiers = options.tiers ?? options.tier;
  const tiers = rawTiers !== undefined && rawTiers !== null && toList(rawTiers).length > 0
    ? toList(rawTiers)
    : DEFAULT_TIERS;
  const slugs = toList(options.slugs);

  const subjectSet = subjects.length > 0 ? new Set(subjects) : null;
  const tierSet = new Set(tiers);
  const slugSet = slugs.length > 0 ? new Set(slugs) : null;

  let selected = entries
    .filter((entry) => {
      if (!entry || entry.eligibleForUpgrade !== true) return false;
      if (subjectSet && !subjectSet.has(String(entry.subject || '').toLowerCase())) return false;
      if (!tierSet.has(String(entry.tier || '').toLowerCase())) return false;
      if (slugSet) {
        const slugLower = String(entry.slug || '').toLowerCase();
        const idLower = String(entry.entryId || '').toLowerCase();
        if (!slugSet.has(slugLower) && !slugSet.has(idLower)) return false;
      }
      return true;
    })
    .sort((a, b) => String(a.entryId).localeCompare(String(b.entryId)));

  const offset = options.offset ?? 0;
  if (offset > 0) selected = selected.slice(offset);
  if (options.limit !== undefined && options.limit !== null) {
    selected = selected.slice(0, options.limit);
  }

  return selected;
}

function parseNonNegativeInt(raw, flagName) {
  if (raw === undefined || raw === null || raw === '') {
    throw new Error(`Missing integer value for ${flagName}`);
  }
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0) {
    throw new Error(`Invalid ${flagName} value '${raw}' — expected a non-negative integer`);
  }
  return n;
}

function parseCliArgs(argv) {
  const opts = {
    subjects: [],
    tiers: [...DEFAULT_TIERS],
    slugs: [],
    offset: 0,
    limit: null,
    dryRun: false,
    staticOnly: false,
    reportPath: DEFAULT_REPORT,
    manifestPath: DEFAULT_MANIFEST,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') continue;
    if (arg === '--dry-run') {
      opts.dryRun = true;
      continue;
    }
    if (arg === '--static-only') {
      opts.staticOnly = true;
      continue;
    }

    const eqIdx = arg.indexOf('=');
    const hasEq = eqIdx !== -1;
    const key = hasEq ? arg.slice(0, eqIdx) : arg;
    const readValue = () => {
      if (hasEq) return arg.slice(eqIdx + 1);
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${key}`);
      return argv[++i];
    };

    switch (key) {
      case '--subjects':
        opts.subjects = toList(readValue());
        break;
      case '--tier':
      case '--tiers': {
        const parsed = toList(readValue());
        if (parsed.length === 0) throw new Error(`Empty value for ${key}`);
        opts.tiers = parsed;
        break;
      }
      case '--slugs':
      case '--only':
        opts.slugs = toList(readValue());
        break;
      case '--offset':
        opts.offset = parseNonNegativeInt(readValue(), key);
        break;
      case '--limit':
        opts.limit = parseNonNegativeInt(readValue(), key);
        break;
      case '--report':
        opts.reportPath = readValue();
        break;
      case '--manifest':
        opts.manifestPath = readValue();
        break;
      default:
        throw new Error(`Unknown flag: ${arg}`);
    }
  }

  return opts;
}

function stripAnsi(text) {
  return String(text || '').replace(/\x1b\[[0-9;]*m/g, '');
}

function extractFailureReason(stdout, stderr, exitCode) {
  const combined = stripAnsi(`${stderr || ''}\n${stdout || ''}`)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const priority = combined.find(
    (line) =>
      /^(?:❌|\d+\.)\s*/.test(line) ||
      /\b(?:FAIL|Error|ไม่พบ|ขาด)\b/i.test(line)
  );
  if (priority) return priority.slice(0, 240);
  if (combined.length > 0) return combined[combined.length - 1].slice(0, 240);
  return `Exited with code ${exitCode}`;
}

function printWorklist(entries, modeLabel) {
  console.log(`\n=== Kampai Wave Verifier (${modeLabel}) — ${entries.length} entry(s) ===`);
  if (entries.length === 0) {
    console.log('  (no matching eligible entries)');
    return;
  }
  const padWidth = String(entries.length).length;
  entries.forEach((entry, idx) => {
    const num = String(idx + 1).padStart(padWidth, ' ');
    console.log(`  ${num}. ${entry.entryId} [${entry.tier}] -> ${entry.relPath}`);
  });
}

function runCli(argv) {
  let opts;
  try {
    opts = parseCliArgs(argv);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  const resolvedManifest = resolve(REPO_ROOT, opts.manifestPath);
  if (!existsSync(resolvedManifest)) {
    console.error(`Error: manifest not found at ${resolvedManifest}`);
    process.exit(1);
  }

  const manifest = JSON.parse(readFileSync(resolvedManifest, 'utf8'));
  const selected = selectWaveEntries(manifest, opts);
  const reportOptions = {
    subjects: opts.subjects,
    tiers: opts.tiers,
    slugs: opts.slugs,
    offset: opts.offset,
    limit: opts.limit,
    staticOnly: opts.staticOnly,
    dryRun: opts.dryRun,
    manifestPath: opts.manifestPath,
    reportPath: opts.reportPath,
  };

  if (opts.dryRun) {
    printWorklist(selected, 'DRY RUN');
    const summary = {
      generatedAt: new Date().toISOString(),
      dryRun: true,
      options: reportOptions,
      total: selected.length,
      passed: 0,
      failed: 0,
      skipped: selected.length,
      entries: selected.map((e) => ({
        entryId: e.entryId,
        subject: e.subject,
        slug: e.slug,
        tier: e.tier,
        relPath: e.relPath,
      })),
      failures: [],
    };
    console.log('\n' + JSON.stringify(summary, null, 2));
    process.exit(0);
  }

  const modeLabel = opts.staticOnly ? 'STATIC ONLY' : 'FULL (static + browser)';
  printWorklist(selected, modeLabel);
  console.log('');

  const results = [];
  const failures = [];
  let passed = 0;

  for (let i = 0; i < selected.length; i++) {
    const entry = selected[i];
    const script = opts.staticOnly ? 'scripts/verify-game.mjs' : 'scripts/verify-game-all.mjs';
    const scriptArgs = opts.staticOnly
      ? [script, entry.relPath, '--strict']
      : [script, entry.relPath];
    const proc = spawnSync(process.execPath, scriptArgs, {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    const exitCode = typeof proc.status === 'number' ? proc.status : 1;
    const ok = exitCode === 0;
    const label = `[${i + 1}/${selected.length}]`;

    if (ok) {
      passed++;
      console.log(`${label} PASS ${entry.entryId}`);
      results.push({
        entryId: entry.entryId,
        relPath: entry.relPath,
        tier: entry.tier,
        status: 'passed',
        exitCode: 0,
        error: null,
      });
    } else {
      const error = proc.error
        ? String(proc.error.message || proc.error)
        : extractFailureReason(proc.stdout, proc.stderr, exitCode);
      console.log(`${label} FAIL ${entry.entryId} (exit ${exitCode}) — ${error}`);
      results.push({
        entryId: entry.entryId,
        relPath: entry.relPath,
        tier: entry.tier,
        status: 'failed',
        exitCode,
        error,
      });
      failures.push({
        entryId: entry.entryId,
        relPath: entry.relPath,
        exitCode,
        error,
      });
    }
  }

  const report = {
    generatedAt: new Date().toISOString(),
    options: reportOptions,
    total: selected.length,
    passed,
    failed: failures.length,
    skipped: 0,
    entries: results,
    failures,
  };

  const resolvedReport = resolve(REPO_ROOT, opts.reportPath);
  mkdirSync(dirname(resolvedReport), { recursive: true });
  writeFileSync(resolvedReport, JSON.stringify(report, null, 2) + '\n', 'utf8');

  console.log('\n=== Wave Summary ===');
  console.log(`Total: ${report.total} | Passed: ${report.passed} | Failed: ${report.failed} | Skipped: ${report.skipped}`);
  console.log(`Report: ${opts.reportPath}`);
  if (failures.length > 0) {
    console.log('\nFailures:');
    for (const f of failures) {
      console.log(`  - ${f.entryId} (exit ${f.exitCode}): ${f.error}`);
    }
    process.exit(1);
  }
  process.exit(0);
}

const isMainModule =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMainModule) {
  runCli(process.argv.slice(2));
}
