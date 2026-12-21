import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function stripSqlComments(raw) {
  return raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/--[^\r\n]*/g, '');
}

const PROMOTED_GAMES = [
  {
    slug: 'multiply-race',
    slugs: ['multiply-race'],
    source: '/games/math/multiply-race.html',
    destination: '/games/math/multiply-race/index.html',
    folderCover: 'public/games/math/multiply-race/cover.png',
    thumbnailUrl: '/games/math/multiply-race/cover.png',
    rootCover: 'public/games/math/multiply-race-cover.png',
  },
  {
    slug: '24',
    slugs: ['24', 'math-24'],
    source: '/games/math/24.html',
    destination: '/games/math/24/index.html',
    folderCover: 'public/games/math/24/cover.png',
    thumbnailUrl: '/games/math/24/cover.png',
    rootCover: 'public/games/math/math-24-cover.png',
  },
  {
    slug: 'math-jumper',
    slugs: ['math-jumper'],
    source: '/games/math/math-jumper.html',
    destination: '/games/math/math-jumper/index.html',
    folderCover: 'public/games/math/math-jumper/cover.png',
    thumbnailUrl: '/games/math/math-jumper/cover.png',
    rootCover: 'public/games/math/math-jumper-cover.png',
  },
  {
    slug: 'pizza-master-chef',
    slugs: ['pizza-master-chef'],
    source: '/games/thai/pizza-master-chef.html',
    destination: '/games/thai/pizza-master-chef/index.html',
    folderCover: 'public/games/thai/pizza-master-chef/cover.png',
    thumbnailUrl: '/games/thai/pizza-master-chef/cover.png',
    rootCover: 'public/games/thai/pizza-master-chef-cover.png',
  },
  {
    slug: 'vocab-race',
    slugs: ['vocab-race'],
    source: '/games/english/vocab-race.html',
    destination: '/games/english/vocab-race/index.html',
    folderCover: 'public/games/english/vocab-race/cover.png',
    thumbnailUrl: '/games/english/vocab-race/cover.png',
    rootCover: 'public/games/english/vocab-race-cover.png',
  },
  {
    slug: 'spelling',
    slugs: ['spelling'],
    source: '/games/thai/spelling.html',
    destination: '/games/thai/spelling/index.html',
    folderCover: 'public/games/thai/spelling/cover.png',
    thumbnailUrl: '/games/thai/spelling/cover.png',
    rootCover: 'public/games/thai/spelling-cover.png',
  },
  {
    slug: 'tank-commander',
    slugs: ['tank-commander'],
    source: '/games/tech/tank-commander.html',
    destination: '/games/tech/tank-commander/index.html',
    folderCover: 'public/games/tech/tank-commander/cover.png',
    thumbnailUrl: '/games/tech/tank-commander/cover.png',
    rootCover: 'public/games/tech/tank-commander-cover.png',
  },
  {
    slug: 'waste-sort',
    slugs: ['waste-sort'],
    source: '/games/career/waste-sort.html',
    destination: '/games/career/waste-sort/index.html',
    folderCover: 'public/games/career/waste-sort/cover.png',
    thumbnailUrl: '/games/career/waste-sort/cover.png',
    rootCover: 'public/games/career/waste-sort-cover.png',
  },
];

const EXISTING_FOLDER_TOP10 = [
  {
    slug: 'math-runner',
    slugs: ['math-runner'],
    destination: '/games/math/math-runner/index.html',
    folderCover: 'public/games/math/math-runner/cover.png',
  },
  {
    slug: 'energy-rocket',
    slugs: ['energy-rocket'],
    destination: '/games/science/energy-rocket/index.html',
    folderCover: 'public/games/science/energy-rocket/cover.png',
  },
];

const ALL_TOP10 = [...PROMOTED_GAMES, ...EXISTING_FOLDER_TOP10];

// 1. vercel.json redirects & preserved headers/rewrites/crons
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
assert.ok(Array.isArray(vercel.redirects), 'vercel.json must define redirects[]');

// Preserve existing redirect
assert.ok(
  vercel.redirects.some(
    (r) =>
      r.source === '/games/math/multiply-rally/:path*' &&
      r.destination === '/games/math/math-rally/:path*' &&
      r.permanent === false
  ),
  'existing multiply-rally redirect must remain intact'
);

// Preserve existing headers, rewrites, crons
const headerSources = new Set((vercel.headers || []).map((h) => h.source));
for (const requiredHeader of [
  '/assets/(.*)',
  '/(.*)',
  '/games/godot-runtime/godot44.wasm',
  '/games/godot-runtime/godot44.js',
  '/games/vendor/(.*)',
  '/games/(.*)',
]) {
  assert.ok(headerSources.has(requiredHeader), `vercel.json must preserve header source ${requiredHeader}`);
}

const rewriteSources = new Set((vercel.rewrites || []).map((r) => r.source));
for (const requiredRewrite of ['/games/daily-quest', '/games/arena', '/((?!api/|games/).*)']) {
  assert.ok(rewriteSources.has(requiredRewrite), `vercel.json must preserve rewrite source ${requiredRewrite}`);
}

const cronPaths = new Set((vercel.crons || []).map((c) => c.path));
for (const requiredCron of ['/api/ping', '/api/sync-facebook']) {
  assert.ok(cronPaths.has(requiredCron), `vercel.json must preserve cron ${requiredCron}`);
}

// 2. All 8 promoted redirects + deleted single-file entrypoints + preserved root covers + folder covers
for (const game of PROMOTED_GAMES) {
  const match = vercel.redirects.find(
    (r) => r.source === game.source && r.destination === game.destination && r.permanent === true
  );
  assert.ok(
    match,
    `vercel.json missing permanent redirect ${game.source} -> ${game.destination}`
  );

  const destOnDisk = join('public', game.destination.slice(1));
  assert.equal(existsSync(destOnDisk), true, `redirect destination must exist on disk: ${destOnDisk}`);

  const legacyOnDisk = join('public', game.source.slice(1));
  assert.equal(existsSync(legacyOnDisk), false, `superseded legacy single-file HTML must be removed: ${legacyOnDisk}`);

  assert.equal(
    existsSync(game.rootCover),
    true,
    `subject-root cover must remain preserved until remote migration 625 applies (Ruling 1): ${game.rootCover}`
  );
}

for (const game of ALL_TOP10) {
  assert.equal(existsSync(game.folderCover), true, `folder cover.png must exist on disk: ${game.folderCover}`);
}

// 3. Migration 625_phase4_top10_web_flagships_v2.sql exists, is safe, idempotent, and updates all 10 games to v3.0.0
const migrationsDir = 'supabase/migrations';
const matchingMigs = readdirSync(migrationsDir).filter((f) =>
  f.endsWith('_phase4_top10_web_flagships_v2.sql')
);
assert.deepEqual(
  matchingMigs,
  ['625_phase4_top10_web_flagships_v2.sql'],
  `expected strictly 625_phase4_top10_web_flagships_v2.sql, found: ${matchingMigs.join(', ')}`
);

const migFilesSamePrefix = readdirSync(migrationsDir).filter((f) => /^625[a-z]?_/.test(f));
assert.equal(migFilesSamePrefix.length, 1, `migration prefix 625 must be unique: ${migFilesSamePrefix.join(', ')}`);

const rawSql = readFileSync(join(migrationsDir, matchingMigs[0]), 'utf8');
const sql = stripSqlComments(rawSql);

assert.match(sql, /\bDO\s+\$\$/i, 'migration must use idempotent DO $$ block');
assert.match(sql, /\bEND\s+\$\$;/i, 'migration must close DO $$ block');
assert.doesNotMatch(sql, /\bDELETE\b/i, 'migration must never contain DELETE');
assert.doesNotMatch(sql, /\bDROP\b/i, 'migration must never contain DROP');
assert.doesNotMatch(sql, /\bTRUNCATE\b/i, 'migration must never contain TRUNCATE');
assert.doesNotMatch(sql, /\bgame_sessions\b/i, 'migration must never touch game_sessions');
assert.doesNotMatch(sql, /\bis_published\b/i, 'migration must never modify is_published');

// Every promoted game must update external_url and thumbnail_url idempotently
for (const game of PROMOTED_GAMES) {
  assert.ok(
    sql.includes(`'${game.destination}'`),
    `migration must set external_url to ${game.destination}`
  );
  assert.ok(
    sql.includes(`'${game.thumbnailUrl}'`),
    `migration must set thumbnail_url to ${game.thumbnailUrl}`
  );
}

// math-runner existing folder idempotent thumbnail_url repair (avoid stale cover.svg)
assert.match(
  sql,
  /UPDATE\s+public\.educational_hub_items\s+SET\s+thumbnail_url\s*=\s*'\/games\/math\/math-runner\/cover\.png'[\s\S]*?thumbnail_url\s+IS\s+DISTINCT\s+FROM\s+'\/games\/math\/math-runner\/cover\.png'\s*;/i,
  "migration must idempotently repair math-runner thumbnail_url to '/games/math/math-runner/cover.png'"
);

// math/24 Ruling 4 slug + URL match
assert.match(
  sql,
  /game_slug\s+IN\s*\(\s*'24'\s*,\s*'math-24'\s*\)/i,
  "math/24 must match game_slug IN ('24', 'math-24')"
);
assert.match(
  sql,
  /external_url\s+IN\s*\(\s*'\/games\/math\/24\.html'\s*,\s*'\/games\/math\/24\/index\.html'\s*\)/i,
  "math/24 must match external_url IN ('/games/math/24.html', '/games/math/24/index.html')"
);

// Count ON CONFLICT (item_id) DO UPDATE upserts for all 10 games with 'v3.0.0' and updated_at = now()
const upsertBlocks = sql.match(/INSERT\s+INTO\s+public\.game_docs\b[\s\S]*?ON\s+CONFLICT\s*\(\s*item_id\s*\)\s+DO\s+UPDATE[\s\S]*?updated_at\s*=\s*now\(\)\s*;/gi) || [];
assert.equal(upsertBlocks.length, 10, `expected exactly 10 game_docs upsert blocks, found ${upsertBlocks.length}`);

for (const block of upsertBlocks) {
  assert.match(block, /'v3\.0\.0'/, 'every Top 10 game_docs upsert must bump version to v3.0.0');
  assert.match(block, /updated_at\s*=\s*now\(\)/i, 'every Top 10 game_docs upsert must set updated_at = now()');
}

for (const game of ALL_TOP10) {
  const foundBlock = upsertBlocks.some((block) =>
    game.slugs.some((s) => block.includes(`'${s}'`)) && block.includes(game.destination)
  );
  assert.ok(foundBlock, `missing v3.0.0 game_docs upsert block for ${game.slug}`);
}

// 4. SystemOverview.tsx versionHistory includes Phase 4 Top 10 Web Flagships milestone
const systemOverview = readFileSync('src/components/admin/system/SystemOverview.tsx', 'utf8');
const vhMatch = systemOverview.match(/const\s+versionHistory\s*=\s*\[([\s\S]*?)\n\];/);
assert.ok(vhMatch, 'SystemOverview.tsx must define versionHistory');
const topHistory = vhMatch[1].slice(0, 2500);
assert.match(topHistory, /Phase 4|Top 10 Web Flagships/i, 'versionHistory top must record Phase 4 Top 10 Web Flagships milestone');
assert.match(topHistory, /v2\.9\.16/, 'versionHistory top must bump version to v2.9.16');

console.log('✅ Phase 4 redirects, cleanup, migration 625, and SystemOverview verified');
