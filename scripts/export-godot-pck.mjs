#!/usr/bin/env node
/**
 * Export a Godot 4.4.1 project to a standalone .pck pack that runs on the
 * shared Kampai runtime (/games/godot-runtime/godot44.{wasm,js}).
 *
 * Usage:
 *   node scripts/export-godot-pck.mjs --project <dir> --out <pck-path> [--preset Web]
 *   node scripts/export-godot-pck.mjs --check-only
 *   node scripts/export-godot-pck.mjs --help
 */
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

function printHelp() {
  console.log(`Usage: node scripts/export-godot-pck.mjs [options]

Export a Godot 4.4.1 project to a .pck file for the shared web runtime.

Options:
  --project <dir>    Path to the Godot project directory containing project.godot
  --out <pck-path>   Destination path for the exported .pck file
  --preset <name>    Export preset name in export_presets.cfg (default: Web)
  --check-only       Verify Godot 4.4.1 binary availability and exit
  --help, -h         Show this help message and exit 0

Environment:
  GODOT_BIN          Explicit path to Godot 4.4.1 executable (overrides PATH/default search)`);
}

function parseArgs(argv) {
  const opts = {
    project: null,
    out: null,
    preset: 'Web',
    checkOnly: false,
    help: false
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--check-only') {
      opts.checkOnly = true;
    } else if (arg === '--project' && argv[i + 1]) {
      opts.project = argv[++i];
    } else if (arg === '--out' && argv[i + 1]) {
      opts.out = argv[++i];
    } else if (arg === '--preset' && argv[i + 1]) {
      opts.preset = argv[++i];
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }
  return opts;
}

function findInPath(cmd) {
  const tool = process.platform === 'win32' ? 'where.exe' : 'which';
  const res = spawnSync(tool, [cmd], { encoding: 'utf8' });
  if (res.status !== 0 || !res.stdout) return null;
  const first = res.stdout.split(/\r?\n/).map((line) => line.trim()).find(Boolean);
  return first && existsSync(first) ? first : null;
}

function findGodotInDir(dir) {
  if (!dir || !existsSync(dir)) return null;
  try {
    const entries = readdirSync(dir);
    const exe = entries.find((name) => /^godot.*4\.4.*console.*\.exe$/i.test(name))
      || entries.find((name) => /^godot.*4\.4.*\.exe$/i.test(name))
      || entries.find((name) => /^godot.*\.exe$/i.test(name));
    return exe ? join(dir, exe) : null;
  } catch {
    return null;
  }
}

function detectGodotBin() {
  if (process.env.GODOT_BIN) {
    const explicit = process.env.GODOT_BIN;
    if (existsSync(explicit)) return explicit;
    return null;
  }

  for (const name of ['godot', 'godot4', 'godot_console', 'godot4_console']) {
    const hit = findInPath(name);
    if (hit) return hit;
  }

  if (process.platform === 'win32') {
    const candidates = [
      'C:\\Program Files\\Godot',
      'C:\\Godot',
      process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'Programs', 'Godot') : null,
      process.env.USERPROFILE ? join(process.env.USERPROFILE, 'Downloads') : null
    ].filter(Boolean);

    for (const dir of candidates) {
      const hit = findGodotInDir(dir);
      if (hit) return hit;
    }
  }

  return null;
}

function printManualFallback(opts) {
  const projectLabel = opts.project ? resolve(opts.project) : '<project-dir>';
  const outLabel = opts.out ? resolve(opts.out) : '<out.pck>';
  const reason = process.env.GODOT_BIN
    ? `GODOT_BIN was set to "${process.env.GODOT_BIN}", but that file does not exist.`
    : 'Godot 4.4.1 CLI binary was not found in GODOT_BIN, PATH, or standard Windows install paths.';

  console.error(`\n[export-godot-pck] ${reason}

Manual Godot 4.4.1 Editor Export Steps:
  1. Open Godot 4.4.1 Editor and import/open:
     ${join(projectLabel, 'project.godot')}
  2. Go to Project -> Export... and select the "${opts.preset}" preset.
  3. Click "Export PCK/ZIP..." (uncheck debug symbols if desired) and save as:
     ${outLabel}
  4. Do NOT commit duplicate .wasm or .js files per game — Kampai games share:
     /games/godot-runtime/godot44.wasm
     /games/godot-runtime/godot44.js

Tip: Install Godot 4.4.1 or set GODOT_BIN=/path/to/Godot_v4.4.1-stable_win64_console.exe and re-run.`);
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[export-godot-pck] ${err.message}`);
    printHelp();
    process.exit(1);
  }

  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  const godotBin = detectGodotBin();
  if (!godotBin) {
    printManualFallback(opts);
    process.exit(1);
  }

  if (opts.checkOnly) {
    console.log(`[export-godot-pck] Found Godot binary: ${godotBin}`);
    process.exit(0);
  }

  if (!opts.project || !opts.out) {
    console.error('[export-godot-pck] Both --project <dir> and --out <pck-path> are required.');
    printHelp();
    process.exit(1);
  }

  const projectDir = resolve(opts.project);
  const outPath = resolve(opts.out);
  if (!existsSync(join(projectDir, 'project.godot'))) {
    console.error(`[export-godot-pck] Missing project.godot in ${projectDir}`);
    process.exit(1);
  }

  mkdirSync(dirname(outPath), { recursive: true });

  const args = ['--headless', '--path', projectDir, '--export-pack', opts.preset, outPath];
  console.log(`[export-godot-pck] Running: ${godotBin} ${args.join(' ')}`);
  const run = spawnSync(godotBin, args, { stdio: 'inherit' });
  if (run.error) {
    console.error(`[export-godot-pck] Failed to execute Godot: ${run.error.message}`);
    process.exit(1);
  }
  process.exit(typeof run.status === 'number' ? run.status : 1);
}

main();
