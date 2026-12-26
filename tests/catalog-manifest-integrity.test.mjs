import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

function collectEntrySource(row) {
  let source = readFileSync(row.relPath, 'utf8');
  if (row.kind !== 'folder') return source;
  const walk = (dir) => {
    for (const item of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = join(dir, item.name);
      if (item.isDirectory()) walk(full);
      else if (item.isFile() && /\.(?:m?js)$/i.test(item.name)) {
        source += `\n/* ${full} */\n` + readFileSync(full, 'utf8');
      }
    }
  };
  walk(dirname(row.relPath));
  return source;
}

const VALID_ENGINES = new Set([
  'vocab-quiz',
  'connect-match',
  'classify-bucket',
  'platformer-2d',
  'top-down-arena',
  'racer-runner',
  'puzzle-board',
  'ar-motion',
  'quiz',
  'matching',
]);

const overrides = JSON.parse(readFileSync('docs/game-evolution/tier-overrides.json', 'utf8'));
assert.equal(overrides.version, 1, 'tier-overrides version must be 1');

const manifest = JSON.parse(readFileSync('docs/game-evolution/catalog-manifest.json', 'utf8'));
assert.ok(manifest.entries.length >= 165, 'manifest must cover full catalog');
const byId = new Map(manifest.entries.map((e) => [e.entryId, e]));
assert.equal(byId.size, manifest.entries.length, 'entryIds must be unique');

// Confirmed duplicates must point to an existing canonical entryId and be ineligible
for (const dupId of [
  'thai/waipot#single',
  'thai/attack-noun#single',
  'thai/attnoun#single',
  'thai/attack-on-noun#single',
  'thai/ตกปลามาตรา ตัวสะกด2#single',
  'math/math-hand-raising#single',
]) {
  const row = byId.get(dupId);
  assert.ok(row, `missing duplicate entry ${dupId}`);
  assert.equal(row.tier, 'archive-duplicate');
  assert.equal(row.eligibleForUpgrade, false);
  assert.ok(byId.has(row.duplicateOf), `canonical ${row.duplicateOf} must exist`);
  assert.equal(byId.get(row.duplicateOf).eligibleForUpgrade, true, `canonical ${row.duplicateOf} must be eligible`);
}

// Every reclassify-media entry must carry teaching-media meta, zero submitScore/versus/match wiring across HTML + sibling JS, and match overrides
const mediaRows = manifest.entries.filter((e) => e.tier === 'reclassify-media');
for (const row of mediaRows) {
  assert.equal(row.isTeachingMedia, true, `${row.entryId} must have teaching-media meta tag`);
  assert.equal(row.eligibleForUpgrade, false);
  const source = collectEntrySource(row);
  assert.doesNotMatch(source, /\bsubmitScore\s*\(|\bsendGameEnd\s*\(/, `${row.entryId} must not submit scores`);
  assert.doesNotMatch(source, /\bkampai-(?:versus|match)\.js\b|\bKampai(?:Versus|Match)\b/i, `${row.entryId} must not reference Versus/Match`);
}
assert.deepEqual(
  mediaRows.map((r) => r.entryId).sort(),
  [...overrides.reclassifyMedia].sort(),
  'reclassifyMedia overrides must match manifest reclassify-media rows exactly'
);

// Tier A Godot must include all 6 cross-subject Godot 4.4 flagships
const EXPECTED_TIER_A_GODOT = [
  'english/word-dungeon-quest#folder',
  'math/math-survivors#folder',
  'science/eco-tower-defense#folder',
  'social/siam-voyage-chronicle#folder',
  'tech/cyber-bot-factory#folder',
  'thai/thai-mario-vocab#folder',
];
assert.deepEqual(
  [...overrides.tierAGodot].sort(),
  [...EXPECTED_TIER_A_GODOT].sort(),
  'tierAGodot overrides must list all 6 cross-subject Godot flagships'
);
for (const tierAId of EXPECTED_TIER_A_GODOT) {
  const row = byId.get(tierAId);
  assert.ok(row, `missing Tier A entry ${tierAId}`);
  assert.equal(row.tier, 'tier-a-godot', `${tierAId} must be classified as tier-a-godot`);
  assert.equal(row.eligibleForUpgrade, true, `${tierAId} must be eligibleForUpgrade`);
}

// Top 10 Tier B must all be present
assert.equal(manifest.entries.filter((e) => e.tier === 'tier-b-web-flagship').length, 10);

// engineCandidates map must use spec engine names and take effect in manifest
assert.ok(overrides.engineCandidates && !Array.isArray(overrides.engineCandidates), 'engineCandidates must be a Record<entryId, engineName>');
for (const [entryId, engineName] of Object.entries(overrides.engineCandidates)) {
  assert.ok(VALID_ENGINES.has(engineName), `invalid engine name '${engineName}' for ${entryId}`);
  const row = byId.get(entryId);
  assert.ok(row, `missing engineCandidate entry ${entryId}`);
  assert.equal(row.tier, 'tier-c-engine-candidate', `${entryId} must be classified as tier-c-engine-candidate`);
  assert.equal(row.eligibleForUpgrade, true, `${entryId} must be eligible`);
}

// All eligible entries must have SDK (13 NO-SDK entries were confirmed *-media.html redirect stubs)
assert.equal(manifest.summary.missingSdkCount, 0, 'eligible entries must have zero NO-SDK gaps');

console.log('✅ catalog manifest integrity passed');
