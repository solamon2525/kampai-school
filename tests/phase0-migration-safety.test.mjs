import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

function stripSqlComments(raw) {
  return raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/--[^\r\n]*/g, '');
}

function extractInUrls(statement) {
  const urls = new Set();
  const inMatch = statement.match(/\bexternal_url\s+IN\s*\(([\s\S]*?)\)/i);
  if (!inMatch) return urls;
  for (const m of inMatch[1].matchAll(/'((?:''|[^'])*)'/g)) {
    urls.add(m[1].replace(/''/g, "'"));
  }
  return urls;
}

const migrationsDir = 'supabase/migrations';
const entries = readdirSync(migrationsDir, { withFileTypes: true }).filter((d) => d.isFile() && d.name.endsWith('.sql'));
const files = entries
  .map((d) => d.name)
  .filter((f) => f.endsWith('_unpublish_legacy_duplicate_games.sql'));

assert.equal(files.length, 1, 'expected one duplicate unpublish migration file');

const migrationFile = files[0];
const matchNum = migrationFile.match(/^(\d{3})_unpublish_legacy_duplicate_games\.sql$/);
assert.ok(matchNum, `migration filename must use 3-digit <NNN> prefix, got ${migrationFile}`);

const currentNum = Number(matchNum[1]);
const priorNumbers = entries
  .map((d) => d.name)
  .filter((f) => f !== migrationFile)
  .map((f) => {
    const m = f.match(/^(\d{3})[a-z]?_/);
    return m ? Number(m[1]) : null;
  })
  .filter((n) => n !== null);

assert.ok(priorNumbers.length > 0, 'expected existing 3-digit numbered migrations');
const maxPrior = Math.max(...priorNumbers);
assert.ok(
  currentNum > maxPrior,
  `migration number ${currentNum} must be strictly higher than latest prior migration ${maxPrior}`
);

const rawSql = readFileSync(`${migrationsDir}/${migrationFile}`, 'utf8');
const sql = stripSqlComments(rawSql);

// Safety checks (brief + extra destructive-SQL guards)
assert.match(sql, /SET\s+is_published\s*=\s*false/i, 'must set is_published = false');
assert.match(sql, /SET\s+tracked_game\s*=\s*false/i, 'must set tracked_game = false');
assert.doesNotMatch(sql, /\bDELETE\s+FROM\s+public\.game_sessions\b/i, 'must never delete student game_sessions');
assert.doesNotMatch(sql, /\bDELETE\s+FROM\s+game_sessions\b/i, 'must never delete student game_sessions');
assert.doesNotMatch(sql, /\bUPDATE\s+public\.game_sessions\b/i, 'must not mutate historical game_sessions');
assert.doesNotMatch(sql, /\bUPDATE\s+game_sessions\b/i, 'must not mutate historical game_sessions');
assert.doesNotMatch(sql, /\bDELETE\s+FROM\s+public\.educational_hub_items\b/i, 'must unpublish, not delete items');
assert.doesNotMatch(sql, /\bDELETE\s+FROM\s+educational_hub_items\b/i, 'must unpublish, not delete items');
assert.doesNotMatch(sql, /\bTRUNCATE\b/i, 'must never truncate tables');
assert.doesNotMatch(sql, /\bDROP\s+TABLE\b/i, 'must never drop tables');

const manifest = JSON.parse(readFileSync('docs/game-evolution/catalog-manifest.json', 'utf8'));
const byId = new Map(manifest.entries.map((e) => [e.entryId, e]));
const duplicateEntries = manifest.entries.filter((e) => e.tier === 'archive-duplicate');
const mediaEntries = manifest.entries.filter((e) => e.tier === 'reclassify-media');

assert.equal(duplicateEntries.length, 6, 'expected 6 archive-duplicate entries in catalog-manifest.json');
assert.equal(mediaEntries.length, 27, 'expected 27 reclassify-media entries in catalog-manifest.json');

const statements = sql
  .split(';')
  .map((s) => s.trim())
  .filter(Boolean);

const unpublishStmts = statements.filter(
  (s) => /\bUPDATE\s+public\.educational_hub_items\b/i.test(s) && /\bSET\s+is_published\s*=\s*false\b/i.test(s)
);
const untrackStmts = statements.filter(
  (s) => /\bUPDATE\s+public\.educational_hub_items\b/i.test(s) && /\bSET\s+tracked_game\s*=\s*false\b/i.test(s)
);

assert.equal(unpublishStmts.length, 1, 'expected one UPDATE setting is_published = false on public.educational_hub_items');
assert.equal(untrackStmts.length, 1, 'expected one UPDATE setting tracked_game = false on public.educational_hub_items');
assert.equal(statements.length, 2, 'migration should contain only the two targeted UPDATE statements');

assert.match(unpublishStmts[0], /\bupdated_at\s*=\s*now\(\)/i, 'unpublish UPDATE must refresh updated_at');
assert.match(untrackStmts[0], /\bupdated_at\s*=\s*now\(\)/i, 'untrack UPDATE must refresh updated_at');
assert.match(unpublishStmts[0], /\bis_published\s+IS\s+DISTINCT\s+FROM\s+false\b/i, 'unpublish UPDATE must be idempotent');
assert.match(untrackStmts[0], /\btracked_game\s+IS\s+DISTINCT\s+FROM\s+false\b/i, 'untrack UPDATE must be idempotent');

const unpublishedUrls = extractInUrls(unpublishStmts[0]);
const untrackedUrls = extractInUrls(untrackStmts[0]);

// Every archive-duplicate externalUrl (and decoded UTF-8 variant if percent-encoded) must be unpublished only
for (const entry of duplicateEntries) {
  assert.ok(
    unpublishedUrls.has(entry.externalUrl),
    `missing archive-duplicate externalUrl in is_published = false UPDATE: ${entry.externalUrl}`
  );
  const decoded = decodeURI(entry.externalUrl);
  if (decoded !== entry.externalUrl) {
    assert.ok(
      unpublishedUrls.has(decoded),
      `missing decoded UTF-8 variant in is_published = false UPDATE: ${decoded}`
    );
  }
  assert.ok(
    !untrackedUrls.has(entry.externalUrl),
    `archive-duplicate externalUrl should not appear in tracked_game = false UPDATE: ${entry.externalUrl}`
  );
  const canonical = byId.get(entry.duplicateOf);
  assert.ok(canonical, `missing canonical entry for ${entry.entryId}`);
  assert.ok(
    !unpublishedUrls.has(canonical.externalUrl),
    `canonical survivor must NEVER be unpublished: ${canonical.externalUrl}`
  );
  assert.ok(
    !untrackedUrls.has(canonical.externalUrl),
    `canonical survivor must NEVER be untracked: ${canonical.externalUrl}`
  );
}

// Every reclassify-media externalUrl must be untracked only (not unpublished)
for (const entry of mediaEntries) {
  assert.ok(
    untrackedUrls.has(entry.externalUrl),
    `missing reclassify-media externalUrl in tracked_game = false UPDATE: ${entry.externalUrl}`
  );
  assert.ok(
    !unpublishedUrls.has(entry.externalUrl),
    `reclassify-media externalUrl must NOT be unpublished: ${entry.externalUrl}`
  );
}

// Also verify the 13 renamed *-media.html URLs from migrations 427/429/431 are covered in tracked_game = false
for (const renamedUrl of [
  '/games/english/phonics-media.html',
  '/games/english/sight-words-media.html',
  '/games/english/grammar-mini-media.html',
  '/games/english/follow-instructions-media.html',
  '/games/social/thailand-map-media.html',
  '/games/social/sukhothai-timeline-media.html',
  '/games/science/water-cycle-media.html',
  '/games/thai/fact-opinion-media.html',
  '/games/thai/thai-word-types-media.html',
  '/games/science/states-of-matter-media.html',
  '/games/science/vertebrate-sort-media.html',
  '/games/math/fraction-pieces-media.html',
  '/games/thai/sentence-structure-media.html',
]) {
  assert.ok(
    untrackedUrls.has(renamedUrl),
    `missing renamed *-media.html URL in tracked_game = false UPDATE: ${renamedUrl}`
  );
  assert.ok(
    !unpublishedUrls.has(renamedUrl),
    `renamed *-media.html URL must NOT be unpublished: ${renamedUrl}`
  );
}

console.log('✅ Phase 0 migration safety verified:', migrationFile);
