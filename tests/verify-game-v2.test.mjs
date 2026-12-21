#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, openSync, writeSync, closeSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const VERIFY_SCRIPT = join(REPO_ROOT, 'scripts', 'verify-game.mjs');

const tmpRoot = mkdtempSync(join(tmpdir(), 'kampai-verify-v2-'));
let reportCounter = 0;

function runVerify(targetPath, extraArgs = []) {
  const reportFile = join(tmpRoot, `report-${++reportCounter}.json`);
  const result = spawnSync(
    process.execPath,
    [VERIFY_SCRIPT, targetPath, '--json', `--report=${reportFile}`, ...extraArgs],
    { cwd: REPO_ROOT, encoding: 'utf8' }
  );
  const report = JSON.parse(readFileSync(reportFile, 'utf8'));
  return { status: result.status, stdout: result.stdout || '', stderr: result.stderr || '', report };
}

function writeFixtureFile(relPath, content) {
  const full = join(tmpRoot, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
  return full;
}

function writeSparseFile(relPath, bytes) {
  const full = join(tmpRoot, relPath);
  mkdirSync(dirname(full), { recursive: true });
  const fd = openSync(full, 'w');
  try {
    writeSync(fd, Buffer.from([0]), 0, 1, bytes - 1);
  } finally {
    closeSync(fd);
  }
  return full;
}

function baseGameHtml({
  slug = 'math-survivors',
  meta = '',
  extraHead = '',
  extraBody = '',
  extraScripts = '',
  inlineJs = '',
  includeVersus = true,
  includeSubmit = true,
  includeQualityHooks = true,
  includeJuice = false,
  includeAudioV2 = false,
  includeGodot = false,
} = {}) {
  const qualityStyle = includeQualityHooks
    ? `<style>button:focus-visible{outline:2px solid #fff}@media (prefers-reduced-motion: reduce){*{animation:none}}</style>`
    : '';
  const hooks = includeQualityHooks
    ? `<button data-kampai-action="start">Start</button><div id="kampai-result"></div><button data-kampai-action="restart">Restart</button>`
    : '';
  const versusTag = includeVersus ? `<script src="/games/kampai-versus.js"></script>` : '';
  const juiceTag = includeJuice ? `<script src="/games/kampai-juice.js"></script>` : '';
  const godotTag = includeGodot ? `<script src="/games/godot-runtime/kampai-godot-loader.js"></script>` : '';
  const audioLine = includeAudioV2 ? `KAMPAI.sound.mountToggles();` : '';
  const juiceLine = includeJuice ? `window.KampaiJuice && window.KampaiJuice.reset && window.KampaiJuice.reset();` : '';
  const beginRoundLine = includeQualityHooks ? `KAMPAI.beginRound();` : '';
  const submitLine = includeSubmit ? `KAMPAI.submitScore(10);` : '';
  const versusLine = includeVersus ? `KampaiVersus.create({ onPlay: () => {}, onEnd: () => {} });` : '';
  return `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
${meta}
<title>Fixture</title>
${qualityStyle}
${extraHead}
</head>
<body>
${hooks}
${extraBody}
<script src="/games/kampai-sdk.js"></script>
${juiceTag}
${versusTag}
${godotTag}
${extraScripts}
<script>
const GAME_SLUG = '${slug}';
${beginRoundLine}
${audioLine}
${juiceLine}
${versusLine}
${submitLine}
${inlineJs}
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

try {
  // 1a. External CDN Phaser (jsdelivr) -> ALWAYS FAIL Check 15
  test('fails shared-runtime-hygiene on jsdelivr Phaser CDN even in non-strict mode', () => {
    const file = writeFixtureFile(
      'cdn-phaser-jsdelivr/index.html',
      baseGameHtml({
        extraHead: `<script src="https://cdn.jsdelivr.net/npm/phaser@3/dist/phaser.min.js"></script>`,
        includeJuice: true,
        includeAudioV2: true,
      })
    );
    const { status, report } = runVerify(file);
    assert.equal(status, 1, `expected exit 1, got ${status}`);
    const hygieneIssues = report.issues.filter((i) => i.check === 'shared-runtime-hygiene');
    assert.ok(hygieneIssues.length >= 1, `expected shared-runtime-hygiene issue, got issues=${JSON.stringify(report.issues)}`);
    assert.match(hygieneIssues[0].msg, /\/games\/vendor\/phaser\.min\.js/);
  });

  // 1b. External CDN Phaser (unpkg & cdnjs) -> ALWAYS FAIL Check 15
  test('fails shared-runtime-hygiene on unpkg and cdnjs Phaser CDNs', () => {
    for (const [dir, url] of [
      ['cdn-phaser-unpkg', 'https://unpkg.com/phaser@3.80.1/dist/phaser.min.js'],
      ['cdn-phaser-cdnjs', 'https://cdnjs.cloudflare.com/ajax/libs/phaser/3.70.0/phaser.min.js'],
    ]) {
      const file = writeFixtureFile(
        `${dir}/index.html`,
        baseGameHtml({
          extraHead: `<script src="${url}"></script>`,
          includeJuice: true,
          includeAudioV2: true,
        })
      );
      const { status, report } = runVerify(file);
      assert.equal(status, 1, `${dir}: expected exit 1, got ${status}`);
      const hygieneIssues = report.issues.filter((i) => i.check === 'shared-runtime-hygiene');
      assert.ok(hygieneIssues.length >= 1, `${dir}: expected shared-runtime-hygiene issue`);
      assert.match(hygieneIssues[0].msg, /\/games\/vendor\/phaser\.min\.js/);
    }
  });

  // 2a. Folder game with 6 MB local.wasm -> ALWAYS FAIL Check 15
  test('fails shared-runtime-hygiene on folder game with 6 MB local.wasm', () => {
    const dir = join(tmpRoot, 'wasm-root');
    writeFixtureFile(
      'wasm-root/index.html',
      baseGameHtml({ includeJuice: true, includeAudioV2: true })
    );
    writeSparseFile('wasm-root/local.wasm', 6 * 1024 * 1024);
    const { status, report } = runVerify(dir);
    assert.equal(status, 1, `expected exit 1, got ${status}`);
    const hygieneIssues = report.issues.filter((i) => i.check === 'shared-runtime-hygiene');
    assert.ok(hygieneIssues.length >= 1, `expected shared-runtime-hygiene issue, got ${JSON.stringify(report.issues)}`);
    assert.match(hygieneIssues[0].msg, /\/games\/godot-runtime\/godot44\.wasm/);
  });

  // 2b. Folder game with nested 6 MB godot/local.wasm -> ALWAYS FAIL Check 15
  test('fails shared-runtime-hygiene on nested 6 MB godot/local.wasm', () => {
    const dir = join(tmpRoot, 'wasm-nested');
    writeFixtureFile(
      'wasm-nested/index.html',
      baseGameHtml({ includeJuice: true, includeAudioV2: true })
    );
    writeSparseFile('wasm-nested/godot/local.wasm', 6 * 1024 * 1024);
    const { status, report } = runVerify(dir);
    assert.equal(status, 1, `expected exit 1, got ${status}`);
    const hygieneIssues = report.issues.filter((i) => i.check === 'shared-runtime-hygiene');
    assert.ok(hygieneIssues.length >= 1, `expected shared-runtime-hygiene issue`);
    assert.match(hygieneIssues[0].msg, /\/games\/godot-runtime\/godot44\.wasm/);
  });

  // 2c. Single-file HTML in shared folder containing a sibling folder with 6 MB .wasm -> NO false failure
  test('does not blame single-file game for sibling folder wasm', () => {
    writeSparseFile('shared-subject/other-game/local.wasm', 6 * 1024 * 1024);
    const singleFile = writeFixtureFile(
      'shared-subject/single-game.html',
      baseGameHtml({ includeJuice: true, includeAudioV2: true })
    );
    const { report } = runVerify(singleFile);
    const hygieneIssues = report.issues.filter((i) => i.check === 'shared-runtime-hygiene');
    assert.equal(hygieneIssues.length, 0, `unexpected shared-runtime-hygiene issues: ${JSON.stringify(hygieneIssues)}`);
  });

  // 3. teaching-media skips Checks 13 & 14 with ZERO warnings
  test('teaching-media skips audio-v2 and game-feel with zero warnings', () => {
    const file = writeFixtureFile(
      'teaching-media-skip/index.html',
      baseGameHtml({
        meta: `<meta name="kampai-content-kind" content="teaching-media">`,
        includeVersus: false,
        includeSubmit: false,
        includeJuice: false,
        includeAudioV2: false,
      })
    );
    const { report } = runVerify(file);
    const audioFindings = [...report.issues, ...report.warnings].filter((i) => i.check === 'audio-v2');
    const feelFindings = [...report.issues, ...report.warnings].filter((i) => i.check === 'game-feel');
    assert.equal(audioFindings.length, 0, `expected zero audio-v2 findings, got ${JSON.stringify(audioFindings)}`);
    assert.equal(feelFindings.length, 0, `expected zero game-feel findings, got ${JSON.stringify(feelFindings)}`);
  });

  // 4. Normal game missing kampai-juice.js / mountToggles WARNS (exit 0) in default, FAILS (exit 1) in --strict
  test('normal game missing audio-v2 and game-feel warns exit 0 in default and fails exit 1 in --strict', () => {
    const file = writeFixtureFile(
      'missing-v2/index.html',
      baseGameHtml({
        includeJuice: false,
        includeAudioV2: false,
      })
    );
    copyFileSync(
      join(REPO_ROOT, 'public', 'games', 'math', 'math-survivors', 'cover.png'),
      join(tmpRoot, 'missing-v2', 'cover.png')
    );
    const defaultRun = runVerify(file);
    const defaultWarnChecks = defaultRun.report.warnings.map((w) => w.check);
    assert.ok(defaultWarnChecks.includes('audio-v2'), `expected audio-v2 warning, got warnings=${JSON.stringify(defaultRun.report.warnings)}`);
    assert.ok(defaultWarnChecks.includes('game-feel'), `expected game-feel warning, got warnings=${JSON.stringify(defaultRun.report.warnings)}`);
    assert.equal(defaultRun.status, 0, `expected exit 0 in default mode, got ${defaultRun.status}; issues=${JSON.stringify(defaultRun.report.issues)}`);

    const strictRun = runVerify(file, ['--strict']);
    assert.equal(strictRun.status, 1, `expected exit 1 in --strict mode, got ${strictRun.status}`);
    const strictWarnChecks = strictRun.report.warnings.map((w) => w.check);
    assert.ok(strictWarnChecks.includes('audio-v2'), 'expected audio-v2 warning in strict report');
    assert.ok(strictWarnChecks.includes('game-feel'), 'expected game-feel warning in strict report');
  });

  // 5. Godot flagship fixture with kampai-godot-loader.js + vol-bgm + vol-sfx + reduceShake -> PASSES Checks 13, 14, 15 with zero warnings/issues
  test('godot flagship fixture passes audio-v2, game-feel, and shared-runtime-hygiene with zero findings', () => {
    const file = writeFixtureFile(
      'godot-flagship/index.html',
      baseGameHtml({
        includeGodot: true,
        includeJuice: false,
        includeAudioV2: false,
        extraBody: `<input id="vol-bgm" type="range"><input id="vol-sfx" type="range"><input id="chk-reduce-shake" type="checkbox">`,
        inlineJs: `window.KampaiGodot = { boot: () => {} }; const cfg = { reduceShake: false };`,
      })
    );
    const { report } = runVerify(file, ['--strict']);
    const targetChecks = ['audio-v2', 'game-feel', 'shared-runtime-hygiene'];
    const foundIssues = report.issues.filter((i) => targetChecks.includes(i.check));
    const foundWarnings = report.warnings.filter((w) => targetChecks.includes(w.check));
    assert.equal(foundIssues.length, 0, `unexpected issues: ${JSON.stringify(foundIssues)}`);
    assert.equal(foundWarnings.length, 0, `unexpected warnings: ${JSON.stringify(foundWarnings)}`);

    const mixerFile = writeFixtureFile(
      'godot-flagship-mixer-vars/index.html',
      baseGameHtml({
        includeGodot: true,
        includeJuice: false,
        includeAudioV2: false,
        inlineJs: `window.KampaiGodot = { boot: () => {} }; const cfg = { bgmVol: 0.8, sfxVol: 1, reduceShake: false };`,
      })
    );
    const mixerRun = runVerify(mixerFile, ['--strict']);
    assert.equal(mixerRun.report.issues.filter((i) => targetChecks.includes(i.check)).length, 0);
    assert.equal(mixerRun.report.warnings.filter((w) => targetChecks.includes(w.check)).length, 0);
  });

  // 5b. Aliased KAMPAI.sound.mountToggles() (used by Phase 2 engines) passes Check 13
  test('aliased KAMPAI.sound.mountToggles passes audio-v2 check', () => {
    const file = writeFixtureFile(
      'aliased-audio-v2/index.html',
      baseGameHtml({
        includeJuice: true,
        includeAudioV2: false,
        inlineJs: `var K = window.KAMPAI; if (K && K.sound && typeof K.sound.mountToggles === 'function') K.sound.mountToggles();`,
      })
    );
    const { report } = runVerify(file, ['--strict']);
    const audioFindings = [...report.issues, ...report.warnings].filter((i) => i.check === 'audio-v2');
    assert.equal(audioFindings.length, 0, `unexpected audio-v2 findings: ${JSON.stringify(audioFindings)}`);
  });

  // 6. Pinned legacy Three.js passes Check 15; unpinned Three.js and Pixi.js fail Check 15
  test('pinned legacy Three.js passes while unpinned Three.js and Pixi.js fail shared-runtime-hygiene', () => {
    const pinnedFile = writeFixtureFile(
      'three-pinned/index.html',
      baseGameHtml({
        extraHead: [
          `<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>`,
          `<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>`,
          `<script src="https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/js/controls/OrbitControls.js"></script>`,
        ].join('\n'),
        includeJuice: true,
        includeAudioV2: true,
      })
    );
    const pinnedRun = runVerify(pinnedFile);
    const pinnedHygiene = pinnedRun.report.issues.filter((i) => i.check === 'shared-runtime-hygiene');
    assert.equal(pinnedHygiene.length, 0, `pinned Three.js should not fail Check 15: ${JSON.stringify(pinnedHygiene)}`);

    const unpinnedThreeFile = writeFixtureFile(
      'three-unpinned/index.html',
      baseGameHtml({
        extraHead: `<script src="https://unpkg.com/three/build/three.min.js"></script>`,
        includeJuice: true,
        includeAudioV2: true,
      })
    );
    const unpinnedThreeRun = runVerify(unpinnedThreeFile);
    assert.equal(unpinnedThreeRun.status, 1, `expected exit 1 for unpinned Three.js`);
    assert.ok(
      unpinnedThreeRun.report.issues.some((i) => i.check === 'shared-runtime-hygiene'),
      `expected shared-runtime-hygiene issue for unpinned Three.js`
    );

    const unpinnedPixiFile = writeFixtureFile(
      'pixi-unpinned/index.html',
      baseGameHtml({
        extraHead: `<script src="https://cdn.jsdelivr.net/npm/pixi.js@latest/dist/pixi.min.js"></script>`,
        includeJuice: true,
        includeAudioV2: true,
      })
    );
    const unpinnedPixiRun = runVerify(unpinnedPixiFile);
    assert.equal(unpinnedPixiRun.status, 1, `expected exit 1 for unpinned Pixi.js`);
    assert.ok(
      unpinnedPixiRun.report.issues.some((i) => i.check === 'shared-runtime-hygiene'),
      `expected shared-runtime-hygiene issue for unpinned Pixi.js`
    );
  });
} finally {
  rmSync(tmpRoot, { recursive: true, force: true });
}

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
