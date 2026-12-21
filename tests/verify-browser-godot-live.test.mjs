#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const VERIFIER_PATH = join(REPO_ROOT, 'scripts', 'verify-game-browser.mjs');
const PACKAGE_JSON_PATH = join(REPO_ROOT, 'package.json');

const verifierSrc = readFileSync(VERIFIER_PATH, 'utf8');
const pkg = JSON.parse(readFileSync(PACKAGE_JSON_PATH, 'utf8'));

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

function runVerifier(args) {
  return spawnSync(process.execPath, [VERIFIER_PATH, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    timeout: 10000,
  });
}

test('verify-game-browser.mjs parses --godot-live and bounded --timeout defaulting to 45000', () => {
  assert.match(verifierSrc, /cliArgs\.includes\(['"]--godot-live['"]\)/, 'missing --godot-live flag parsing');
  assert.match(verifierSrc, /--timeout=/, 'missing --timeout= flag parsing');
  assert.match(verifierSrc, /\b45000\b/, 'missing default 45000 ms Godot boot timeout');
});

test('verify-game-browser.mjs defines SwiftShader WebGL2 Chromium launch args', () => {
  for (const flag of [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
  ]) {
    assert.ok(verifierSrc.includes(flag), `missing Chromium SwiftShader arg: ${flag}`);
  }
});

test('verify-game-browser.mjs serves .wasm, .pck, .woff2, .ogg, and .wav MIME types', () => {
  assert.match(verifierSrc, /['"]\.wasm['"]\s*:\s*['"]application\/wasm['"]/, 'missing .wasm MIME mapping');
  assert.match(verifierSrc, /['"]\.pck['"]\s*:\s*['"]application\/octet-stream['"]/, 'missing .pck MIME mapping');
  assert.match(verifierSrc, /['"]\.woff2['"]\s*:\s*['"]font\/woff2['"]/, 'missing .woff2 MIME mapping');
  assert.match(verifierSrc, /['"]\.ogg['"]\s*:\s*['"]audio\/ogg['"]/, 'missing .ogg MIME mapping');
  assert.match(verifierSrc, /['"]\.wav['"]\s*:\s*['"]audio\/wav['"]/, 'missing .wav MIME mapping');
});

test('verify-game-browser.mjs harness switches to godot_live=1 without kampai_test=1 when live=1', () => {
  assert.match(verifierSrc, /url\.searchParams\.get\(['"]live['"]\)\s*===\s*['"]1['"]/, 'missing live=1 harness handling');
  assert.ok(verifierSrc.includes('?embed=1&godot_live=1'), 'missing ?embed=1&godot_live=1 iframe query');
  assert.ok(verifierSrc.includes('?embed=1&kampai_test=1'), 'must preserve ?embed=1&kampai_test=1 for standard mode');
});

test('verify-game-browser.mjs verifies KAMPAI_GODOT_READY, #godot-canvas size, KAMPAI_BRIDGE_IN, and KAMPAI_BRIDGE_OUT', () => {
  assert.ok(verifierSrc.includes('KAMPAI_GODOT_READY'), 'missing KAMPAI_GODOT_READY readiness check');
  assert.ok(verifierSrc.includes('#godot-canvas'), 'missing #godot-canvas element check');
  assert.ok(verifierSrc.includes('KAMPAI_BRIDGE_IN'), 'missing KAMPAI_BRIDGE_IN start sequence handling');
  assert.ok(verifierSrc.includes('KAMPAI_BRIDGE_OUT'), 'missing KAMPAI_BRIDGE_OUT update receipt check');
  assert.ok(verifierSrc.includes('bridgeOutReceived'), 'missing bridgeOutReceived report field');
  assert.ok(verifierSrc.includes('godotReady'), 'missing godotReady report field');
});

test('verify-game-browser.mjs implements Browser Perf Gate with Godot test-mode exemption and DOM <= 2500 ceiling', () => {
  assert.match(verifierSrc, /kampai-godot-loader\.js|KampaiGodot/, 'missing Godot wrapper detection');
  assert.match(verifierSrc, /\b2500\b/, 'missing DOM node ceiling of 2500');
  assert.match(verifierSrc, /querySelectorAll\(['"]\*['"]\)\.length/, 'missing DOM node count measurement');
  assert.match(verifierSrc, /\b350\b/, 'missing 350ms post-round quiet check');
  assert.ok(verifierSrc.includes('perfMetrics'), 'missing perfMetrics in viewport result');
  assert.ok(verifierSrc.includes('domNodeCount'), 'missing domNodeCount in perfMetrics');
  assert.ok(verifierSrc.includes('domAfterQuiet'), 'missing domAfterQuiet in perfMetrics');
  assert.ok(verifierSrc.includes('canvasCount'), 'missing canvasCount in perfMetrics');
  assert.ok(verifierSrc.includes('nonZeroCanvases'), 'missing nonZeroCanvases in perfMetrics');
});

test('package.json defines verify:godot:live script', () => {
  assert.equal(
    pkg.scripts?.['verify:godot:live'],
    'node scripts/verify-game-browser.mjs --godot-live',
    `unexpected verify:godot:live script: ${pkg.scripts?.['verify:godot:live']}`
  );
});

test('CLI exits non-zero cleanly for missing, invalid, and out-of-public targets', () => {
  const missing = runVerifier([]);
  assert.equal(missing.status, 1, `missing target should exit 1, got ${missing.status}`);
  assert.match(`${missing.stdout}${missing.stderr}`, /Usage:/);

  const notFound = runVerifier(['--godot-live', 'public/games/does-not-exist-xyz']);
  assert.equal(notFound.status, 1, `missing game with --godot-live should exit 1, got ${notFound.status}`);

  const outsidePublic = runVerifier(['--godot-live', 'package.json']);
  assert.equal(outsidePublic.status, 1, `non-public target should exit 1, got ${outsidePublic.status}`);

  const badTimeout = runVerifier(['--godot-live', '--timeout=not-a-number', 'public/games/_template-godot']);
  assert.equal(badTimeout.status, 1, `invalid --timeout should exit 1, got ${badTimeout.status}`);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
