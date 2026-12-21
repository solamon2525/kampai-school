import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanCatalog } from '../scripts/audit-games-catalog.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = resolve(__dirname, '../scripts/audit-games-catalog.mjs');

/** Build a minimal valid PNG header buffer with exact width/height (IHDR). */
function makePng(width, height) {
  const buf = Buffer.alloc(24);
  buf.writeUInt32BE(0x89504e47, 0);
  buf.writeUInt32BE(0x0d0a1a0a, 4);
  buf.writeUInt32BE(13, 8);
  buf.write('IHDR', 12, 'ascii');
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

function makeWebpVP8X(width, height) {
  const buf = Buffer.alloc(30);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(22, 4);
  buf.write('WEBP', 8, 'ascii');
  buf.write('VP8X', 12, 'ascii');
  buf.writeUInt32LE(10, 16);
  buf.writeUIntLE(width - 1, 24, 3);
  buf.writeUIntLE(height - 1, 27, 3);
  return buf;
}

function makeWebpVP8(width, height) {
  const buf = Buffer.alloc(30);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(22, 4);
  buf.write('WEBP', 8, 'ascii');
  buf.write('VP8 ', 12, 'ascii');
  buf.writeUInt32LE(10, 16);
  buf[23] = 0x9d;
  buf[24] = 0x01;
  buf[25] = 0x2a;
  buf.writeUInt16LE(width & 0x3fff, 26);
  buf.writeUInt16LE(height & 0x3fff, 28);
  return buf;
}

function makeWebpVP8L(width, height) {
  const buf = Buffer.alloc(25);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(17, 4);
  buf.write('WEBP', 8, 'ascii');
  buf.write('VP8L', 12, 'ascii');
  buf.writeUInt32LE(5, 16);
  buf[20] = 0x2f;
  const bits = ((width - 1) & 0x3fff) | (((height - 1) & 0x3fff) << 14);
  buf.writeUInt32LE(bits >>> 0, 21);
  return buf;
}

function writeFile(root, rel, content) {
  const full = join(root, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

// 1. Core filtering, dual folder/single slugs, and Thai filename encoding (brief smoke test)
{
  const tmp = mkdtempSync(join(tmpdir(), 'kampai-audit-core-'));
  try {
    // Asset-only dir (must be skipped)
    writeFile(tmp, 'public/games/english/vocab-hub-assets/img.png', 'x');
    // Excluded top-level dirs (must be skipped)
    for (const excluded of ['_template-folder', 'engine', 'media-lab-assets', 'ar-calibration', 'vendor', 'godot-runtime']) {
      writeFile(tmp, `public/games/${excluded}/sample/index.html`, '<html></html>');
      writeFile(tmp, `public/games/${excluded}/sample.html`, '<html></html>');
    }
    // Media & worksheet (must be excluded from playable entries)
    writeFile(tmp, 'public/games/thai/foo-media.html', '<html></html>');
    writeFile(tmp, 'public/games/thai/foo-worksheet.html', '<html></html>');
    // Same slug as both folder and single-file + Thai filename with spaces
    writeFile(
      tmp,
      'public/games/thai/attack-on-noun/index.html',
      '<script src="/games/kampai-sdk.js"></script><script src="/games/kampai-versus.js"></script>'
    );
    writeFile(tmp, 'public/games/thai/attack-on-noun.html', '<canvas></canvas>');
    writeFile(tmp, 'public/games/thai/ตกปลามาตรา ตัวสะกด2.html', '<canvas></canvas>');

    const res = scanCatalog(tmp);
    assert.equal(res.entries.length, 3, 'should find exactly 3 playable entries and ignore asset dir/excluded/media/worksheet');
    const ids = res.entries.map((e) => e.entryId).sort();
    assert.deepEqual(ids, [
      'thai/attack-on-noun#folder',
      'thai/attack-on-noun#single',
      'thai/ตกปลามาตรา ตัวสะกด2#single',
    ]);
    const folderEntry = res.entries.find((e) => e.entryId === 'thai/attack-on-noun#folder');
    assert.equal(folderEntry.usesSdk, true);
    assert.equal(folderEntry.usesVersus, true);
    assert.equal(folderEntry.externalUrl, '/games/thai/attack-on-noun/index.html');
    const thaiEntry = res.entries.find((e) => e.slug === 'ตกปลามาตรา ตัวสะกด2');
    assert.equal(thaiEntry.externalUrl, '/games/thai/' + encodeURIComponent('ตกปลามาตรา ตัวสะกด2.html'));
    assert.equal(thaiEntry.usesSdk, false);
    assert.equal(thaiEntry.hasCanvas, true);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// 2. tier-overrides.json, duplicate priority, non-double-counting, Godot wasm, covers, and feature flags
{
  const tmp = mkdtempSync(join(tmpdir(), 'kampai-audit-full-'));
  try {
    // Godot folder with nested .wasm file + 16:9 PNG cover
    writeFile(
      tmp,
      'public/games/math/math-survivors/index.html',
      '<canvas id="godot-canvas"></canvas><script src="/games/kampai-sdk.js"></script><script src="/games/kampai-versus.js"></script><script src="/games/kampai-juice.js"></script><script src="game.js"></script>'
    );
    writeFile(tmp, 'public/games/math/math-survivors/game.js', 'KAMPAI.sound.correct();');
    const wasmBytes = Buffer.alloc(4096, 0x01);
    writeFile(tmp, 'public/games/math/math-survivors/godot/math_survivors.wasm', wasmBytes);
    writeFile(tmp, 'public/games/math/math-survivors/math-survivors-cover.png', makePng(1280, 720));

    // Custom Godot override by exact entryId (folder + single with same slug)
    writeFile(tmp, 'public/games/thai/custom-godot/index.html', '<script src="/games/kampai-sdk.js"></script>');
    writeFile(tmp, 'public/games/thai/custom-godot.html', '<script src="/games/kampai-sdk.js"></script>');

    // Top-10 default slug with both folder and single — single marked duplicate in overrides (archive-duplicate must win)
    writeFile(tmp, 'public/games/math/math-runner/index.html', '<canvas></canvas><script src="/games/kampai-sdk.js"></script>');
    writeFile(tmp, 'public/games/math/math-runner.html', '<canvas></canvas>');

    // Top-10 default slug with both folder and single — neither marked duplicate (must NOT double-count tier-b-web-flagship)
    writeFile(tmp, 'public/games/english/vocab-race/index.html', '<canvas></canvas>');
    writeFile(tmp, 'public/games/english/vocab-race.html', '<canvas></canvas>');

    // Explicit tierBWebFlagship override by exact entryId + non-16:9 PNG cover
    writeFile(
      tmp,
      'public/games/science/lab-hero/index.html',
      '<script src="/games/kampai-sdk.js"></script><script src="/games/kampai-match.js"></script><script src="/games/kampai-3d.js"></script><script src="/games/kampai-orient.js"></script>'
    );
    writeFile(tmp, 'public/games/science/lab-hero/cover.png', makePng(800, 800));
    writeFile(tmp, 'public/games/science/lab-hero.html', '<canvas></canvas>');

    // engineCandidates override + Phaser + AR + React + 16:9 SVG cover
    writeFile(
      tmp,
      'public/games/tech/arcade-bot/index.html',
      '<script src="/games/kampai-ar.js"></script><script type="text/babel"></script><script src="/games/engine/core.js"></script><script>Phaser.Game</script>'
    );
    writeFile(
      tmp,
      'public/games/tech/arcade-bot/arcade-bot-cover.svg',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"></svg>'
    );

    // Non-16:9 SVG cover + teaching-media meta tag
    writeFile(
      tmp,
      'public/games/math/fraction-hub.html',
      '<meta name="kampai-content-kind" content="teaching-media" />'
    );
    writeFile(
      tmp,
      'public/games/math/fraction-hub-cover.svg',
      '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500"></svg>'
    );

    // reclassifyMedia override (no meta tag)
    writeFile(tmp, 'public/games/thai/story-board.html', '<html><body>read</body></html>');

    // Plain retrofit single file (no cover, plain canvas)
    writeFile(tmp, 'public/games/social/map-quiz.html', '<canvas></canvas>');

    // Override file marking duplicates, media, tier A, tier B, and engine candidates
    writeFile(
      tmp,
      'docs/game-evolution/tier-overrides.json',
      JSON.stringify(
        {
          duplicates: {
            'math/math-runner#single': 'math/math-runner#folder',
          },
          reclassifyMedia: ['thai/story-board#single'],
          tierAGodot: ['thai/custom-godot#folder'],
          tierBWebFlagship: ['science/lab-hero#folder'],
          engineCandidates: ['tech/arcade-bot#folder'],
        },
        null,
        2
      )
    );

    const res = scanCatalog(tmp);
    const byId = new Map(res.entries.map((e) => [e.entryId, e]));

    // Godot wasm & 16:9 PNG cover
    const survivors = byId.get('math/math-survivors#folder');
    assert.equal(survivors.usesGodot, true);
    assert.equal(survivors.godotWasmBytes, 4096);
    assert.ok(survivors.payloadBytes >= 4096, 'payloadBytes must include nested wasm bytes');
    assert.equal(survivors.usesSdk, true);
    assert.equal(survivors.usesVersus, true);
    assert.equal(survivors.usesMatchOnly, false);
    assert.equal(survivors.usesSound, true);
    assert.equal(survivors.usesJuice, true);
    assert.equal(survivors.hasCover, true);
    assert.equal(survivors.coverRatioOk, true);
    assert.equal(survivors.tier, 'tier-a-godot');
    assert.equal(survivors.eligibleForUpgrade, true);
    assert.equal(res.summary.godotWasmBytes, 4096);
    assert.equal(res.summary.godotWasmFileCount, 1);

    // Exact entryId tierAGodot override should promote #folder only, not #single
    assert.equal(byId.get('thai/custom-godot#folder').tier, 'tier-a-godot');
    assert.equal(byId.get('thai/custom-godot#single').tier, 'tier-c-retrofit');

    // Duplicate priority over default Top 10
    assert.equal(byId.get('math/math-runner#folder').tier, 'tier-b-web-flagship');
    assert.equal(byId.get('math/math-runner#folder').eligibleForUpgrade, true);
    assert.equal(byId.get('math/math-runner#single').tier, 'archive-duplicate');
    assert.equal(byId.get('math/math-runner#single').eligibleForUpgrade, false);
    assert.equal(byId.get('math/math-runner#single').duplicateOf, 'math/math-runner#folder');

    // No double-counting when both #folder and #single survive for a default Top 10 slug
    assert.equal(byId.get('english/vocab-race#folder').tier, 'tier-b-web-flagship');
    assert.equal(byId.get('english/vocab-race#single').tier, 'tier-c-retrofit');

    // Exact entryId tierBWebFlagship override + non-16:9 PNG + match-only + 3D + orient
    const labHero = byId.get('science/lab-hero#folder');
    assert.equal(labHero.tier, 'tier-b-web-flagship');
    assert.equal(labHero.usesMatchOnly, true);
    assert.equal(labHero.usesVersus, false);
    assert.equal(labHero.uses3d, true);
    assert.equal(labHero.usesOrient, true);
    assert.equal(labHero.hasCover, true);
    assert.equal(labHero.coverRatioOk, false);
    assert.equal(byId.get('science/lab-hero#single').tier, 'tier-c-retrofit');

    // engineCandidates override + Phaser + AR + React + engine + 16:9 SVG
    const arcade = byId.get('tech/arcade-bot#folder');
    assert.equal(arcade.tier, 'tier-c-engine-candidate');
    assert.equal(arcade.usesPhaser, true);
    assert.equal(arcade.usesAr, true);
    assert.equal(arcade.usesReact, true);
    assert.equal(arcade.usesEngine, true);
    assert.equal(arcade.hasCover, true);
    assert.equal(arcade.coverRatioOk, true);

    // Media reclassification (meta tag & override) + non-16:9 SVG
    const fracHub = byId.get('math/fraction-hub#single');
    assert.equal(fracHub.isTeachingMedia, true);
    assert.equal(fracHub.tier, 'reclassify-media');
    assert.equal(fracHub.eligibleForUpgrade, false);
    assert.equal(fracHub.hasCover, true);
    assert.equal(fracHub.coverRatioOk, false);

    const story = byId.get('thai/story-board#single');
    assert.equal(story.tier, 'reclassify-media');
    assert.equal(story.eligibleForUpgrade, false);

    // Plain retrofit single file (no cover, plain canvas)
    const mapQuiz = byId.get('social/map-quiz#single');
    assert.equal(mapQuiz.tier, 'tier-c-retrofit');
    assert.equal(mapQuiz.eligibleForUpgrade, true);
    assert.equal(mapQuiz.hasCover, false);
    assert.equal(mapQuiz.coverRatioOk, false);
    assert.equal(mapQuiz.hasCanvas, true);
    assert.equal(res.summary.byTier['tier-b-web-flagship'], 3);
    assert.equal(res.summary.byTier['tier-a-godot'], 2);
    assert.equal(res.summary.duplicateCount, 1);
    assert.equal(res.summary.reclassifyMediaCount, 2);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// 3. CLI --strict-catalog exit codes and --dry-run vs manifest write behavior
{
  const tmpFail = mkdtempSync(join(tmpdir(), 'kampai-audit-strict-fail-'));
  const tmpPass = mkdtempSync(join(tmpdir(), 'kampai-audit-strict-pass-'));
  try {
    // Non-compliant eligible entry (missing juice)
    writeFile(
      tmpFail,
      'public/games/math/almost-ready.html',
      '<script src="/games/kampai-sdk.js"></script><script src="/games/kampai-versus.js"></script><script>KAMPAI.sound.correct();</script>'
    );
    const dryFail = spawnSync(process.execPath, [SCRIPT_PATH, '--dry-run', '--strict-catalog', `--root=${tmpFail}`], {
      encoding: 'utf8',
    });
    assert.equal(dryFail.status, 1, `expected exit 1 for non-compliant --strict-catalog, got ${dryFail.status}: ${dryFail.stderr}`);
    assert.equal(existsSync(join(tmpFail, 'docs/game-evolution/catalog-manifest.json')), false, '--dry-run must not write manifest JSON');
    assert.equal(existsSync(join(tmpFail, 'docs/game-evolution/catalog-manifest.md')), false, '--dry-run must not write manifest MD');

    // Compliant eligible entry + non-compliant duplicate/media entries (must still exit 0)
    writeFile(
      tmpPass,
      'public/games/math/ready-game.html',
      '<script src="/games/kampai-sdk.js"></script><script src="/games/kampai-versus.js"></script><script src="/games/kampai-juice.js"></script><script>KAMPAI.sound.correct();</script>'
    );
    writeFile(tmpPass, 'public/games/math/ready-dup.html', '<html></html>');
    writeFile(tmpPass, 'public/games/math/ready-hub.html', '<meta name="kampai-content-kind" content="teaching-media">');
    writeFile(
      tmpPass,
      'docs/game-evolution/tier-overrides.json',
      JSON.stringify({ duplicates: { 'math/ready-dup#single': 'math/ready-game#single' } })
    );

    const strictPass = spawnSync(process.execPath, [SCRIPT_PATH, '--strict-catalog', `--root=${tmpPass}`], {
      encoding: 'utf8',
    });
    assert.equal(strictPass.status, 0, `expected exit 0 for compliant --strict-catalog, got ${strictPass.status}: ${strictPass.stderr}`);
    const jsonPath = join(tmpPass, 'docs/game-evolution/catalog-manifest.json');
    const mdPath = join(tmpPass, 'docs/game-evolution/catalog-manifest.md');
    assert.equal(existsSync(jsonPath), true, 'CLI without --dry-run must write catalog-manifest.json');
    assert.equal(existsSync(mdPath), true, 'CLI without --dry-run must write catalog-manifest.md');
    const parsed = JSON.parse(readFileSync(jsonPath, 'utf8'));
    assert.equal(parsed.entries.length, 3);
    assert.equal(parsed.summary.strictViolationCount, 0);
  } finally {
    rmSync(tmpFail, { recursive: true, force: true });
    rmSync(tmpPass, { recursive: true, force: true });
  }
}

// 4. WebP cover header parsing (VP8X/VP8/VP8L) and stale/retired exact overrides
{
  const tmp = mkdtempSync(join(tmpdir(), 'kampai-audit-fixes-'));
  try {
    // WebP covers: VP8X 16:9 (ok), VP8 lossy 16:9 (ok), VP8L lossless 1:1 (bad)
    writeFile(tmp, 'public/games/arts/vp8x-game.html', '<canvas></canvas>');
    writeFile(tmp, 'public/games/arts/vp8x-game-cover.webp', makeWebpVP8X(1280, 720));
    writeFile(tmp, 'public/games/arts/vp8-game.html', '<canvas></canvas>');
    writeFile(tmp, 'public/games/arts/vp8-game-cover.webp', makeWebpVP8(1280, 720));
    writeFile(tmp, 'public/games/arts/vp8l-game.html', '<canvas></canvas>');
    writeFile(tmp, 'public/games/arts/vp8l-game-cover.webp', makeWebpVP8L(800, 800));

    // Stale exact override pointing to nonexistent #folder must NOT block surviving #single
    writeFile(tmp, 'public/games/math/24.html', '<canvas></canvas>');

    // Retired exact override (marked archive-duplicate in Pass 1) must NOT block surviving #single
    writeFile(tmp, 'public/games/math/multiply-race/index.html', '<canvas></canvas>');
    writeFile(tmp, 'public/games/math/multiply-race.html', '<canvas></canvas>');

    writeFile(
      tmp,
      'docs/game-evolution/tier-overrides.json',
      JSON.stringify({
        duplicates: {
          'math/multiply-race#folder': 'math/multiply-race#single',
        },
        tierBWebFlagship: [
          'math/24#folder',
          'math/multiply-race#folder',
        ],
      })
    );

    const res = scanCatalog(tmp);
    const byId = new Map(res.entries.map((e) => [e.entryId, e]));

    assert.equal(byId.get('arts/vp8x-game#single').hasCover, true);
    assert.equal(byId.get('arts/vp8x-game#single').coverRatioOk, true);
    assert.equal(byId.get('arts/vp8-game#single').hasCover, true);
    assert.equal(byId.get('arts/vp8-game#single').coverRatioOk, true);
    assert.equal(byId.get('arts/vp8l-game#single').hasCover, true);
    assert.equal(byId.get('arts/vp8l-game#single').coverRatioOk, false);

    assert.equal(byId.get('math/24#single').tier, 'tier-b-web-flagship');
    assert.equal(byId.get('math/multiply-race#folder').tier, 'archive-duplicate');
    assert.equal(byId.get('math/multiply-race#single').tier, 'tier-b-web-flagship');
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// 5. Aliased KAMPAI.sound detection (var K = window.KAMPAI; K.sound.correct()) must NOT flag NO-SND
{
  const tmp = mkdtempSync(join(tmpdir(), 'kampai-audit-alias-snd-'));
  try {
    writeFile(
      tmp,
      'public/games/thai/aliased-sound/index.html',
      '<script src="/games/kampai-sdk.js"></script><script src="/games/kampai-versus.js"></script><script src="/games/kampai-juice.js"></script><script src="game.js"></script>'
    );
    writeFile(
      tmp,
      'public/games/thai/aliased-sound/game.js',
      'var K = window.KAMPAI; K.sound.correct();'
    );
    const res = scanCatalog(tmp);
    const entry = res.entries.find((e) => e.entryId === 'thai/aliased-sound#folder');
    assert.ok(entry, 'expected thai/aliased-sound#folder entry');
    assert.equal(entry.usesSound, true, 'aliased var K = window.KAMPAI; K.sound.correct() must set usesSound=true');
    assert.equal(res.summary.missingSoundCount, 0, 'aliased sound must NOT increment missingSoundCount (NO-SND)');

    const strict = spawnSync(process.execPath, [SCRIPT_PATH, '--dry-run', '--strict-catalog', `--root=${tmp}`], {
      encoding: 'utf8',
    });
    assert.equal(strict.status, 0, `expected --strict-catalog exit 0 for aliased sound, got ${strict.status}: ${strict.stderr}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

console.log('✅ audit-games-catalog unit test passed');
