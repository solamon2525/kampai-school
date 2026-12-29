#!/usr/bin/env node
/**
 * Live-Ops Content Validator for Math Survivors v5.0+.
 * Validates all 8 JSON data registries, verifies sprite blueprint coverage,
 * checks Web Shell data.js parity, and asserts export_presets.cfg JSON inclusion.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'godot-projects/math-survivors';
const DATA_DIR = join(ROOT, 'data');

function readJson(file) {
  const full = join(DATA_DIR, file);
  const raw = readFileSync(full, 'utf8');
  const parsed = JSON.parse(raw);
  assert.equal(typeof parsed, 'object', `${file} must be a JSON object`);
  assert.ok(parsed.schema_version >= 1, `${file} must define schema_version >= 1`);
  return parsed;
}

function collectSpriteKeys() {
  const pixelArt = readFileSync(join(ROOT, 'scripts/pixel_art.gd'), 'utf8');
  const monsterSprites = readFileSync(join(ROOT, 'scripts/art/monster_sprites.gd'), 'utf8');
  const combined = pixelArt + '\n' + monsterSprites;
  const keys = new Set();
  for (const m of combined.matchAll(/"([a-z0-9_]+)":/g)) {
    keys.add(m[1]);
  }
  return keys;
}

const spriteKeys = collectSpriteKeys();
const monstersJson = readJson('monsters.json');
const bossesJson = readJson('bosses.json');
const affixesJson = readJson('affixes.json');
const relicsJson = readJson('relics.json');
const biomesJson = readJson('biomes.json');
const weaponsJson = readJson('weapons.json');
const eventsJson = readJson('events.json');
const seasonsJson = readJson('seasons.json');

// 1. Monsters (24 across 6 tactical families)
assert.ok(Array.isArray(monstersJson.monsters) && monstersJson.monsters.length >= 24, `expected >= 24 monsters, got ${monstersJson.monsters?.length}`);
const monsterIds = new Set();
const families = new Set();
for (const m of monstersJson.monsters) {
  assert.ok(m.id && !monsterIds.has(m.id), `duplicate or empty monster id: ${m.id}`);
  monsterIds.add(m.id);
  families.add(m.family);
  assert.ok(m.hp > 0 && m.speed > 0 && m.radius > 0, `invalid stats on monster ${m.id}`);
  assert.ok(Array.isArray(m.frames) && m.frames.length === 2, `monster ${m.id} must have 2 animation frames`);
  for (const fk of m.frames) {
    assert.ok(spriteKeys.has(fk), `monster ${m.id} references missing sprite key "${fk}"`);
  }
  assert.ok(typeof m.codex_tip === 'string' && m.codex_tip.length >= 10, `monster ${m.id} missing codex_tip`);
}
assert.equal(families.size, 6, `expected 6 monster families, got ${families.size}`);

// 2. Bosses (4 unique multi-phase bosses)
assert.ok(Array.isArray(bossesJson.bosses) && bossesJson.bosses.length >= 4, `expected >= 4 bosses`);
const bossIds = new Set();
for (const b of bossesJson.bosses) {
  assert.ok(b.id && !bossIds.has(b.id), `duplicate boss id: ${b.id}`);
  bossIds.add(b.id);
  assert.ok(b.hp >= 900, `boss ${b.id} hp too low for v6.0 toughness`);
  assert.ok(b.phase2_threshold > 0 && b.phase2_threshold < 1, `boss ${b.id} invalid phase2_threshold`);
  assert.ok(Array.isArray(b.frames) && b.frames.length === 2, `boss ${b.id} needs 2 frames`);
  for (const fk of b.frames) {
    assert.ok(spriteKeys.has(fk), `boss ${b.id} references missing sprite key "${fk}"`);
  }
  assert.ok(Array.isArray(b.p1_patterns) && b.p1_patterns.length >= 1, `boss ${b.id} needs p1_patterns`);
  assert.ok(Array.isArray(b.p2_patterns) && b.p2_patterns.length >= 1, `boss ${b.id} needs p2_patterns`);
}

// 3. Elite Affixes (6)
assert.ok(Array.isArray(affixesJson.affixes) && affixesJson.affixes.length >= 6, 'expected >= 6 elite affixes');
const affixIds = new Set();
for (const a of affixesJson.affixes) {
  assert.ok(a.id && !affixIds.has(a.id), `duplicate affix id: ${a.id}`);
  affixIds.add(a.id);
  assert.ok(a.hp_mult >= 1.2, `affix ${a.id} hp_mult must be >= 1.2`);
}

// 4. Relics (15)
assert.ok(Array.isArray(relicsJson.relics) && relicsJson.relics.length >= 15, 'expected >= 15 relics');
const relicIds = new Set();
for (const r of relicsJson.relics) {
  assert.ok(r.id && !relicIds.has(r.id), `duplicate relic id: ${r.id}`);
  relicIds.add(r.id);
  assert.ok(r.stat_mods && typeof r.stat_mods === 'object', `relic ${r.id} missing stat_mods`);
}

// 5. Biomes (4 incl. clockwork_glacier)
assert.ok(Array.isArray(biomesJson.biomes) && biomesJson.biomes.length >= 4, 'expected >= 4 biomes');
for (const bm of biomesJson.biomes) {
  assert.ok(spriteKeys.has(bm.pillar), `biome ${bm.id} references missing pillar sprite "${bm.pillar}"`);
}

// 6. Weapons (8 + 4 passives)
assert.ok(Array.isArray(weaponsJson.weapons) && weaponsJson.weapons.length >= 8, 'expected >= 8 weapons');
assert.ok(Array.isArray(weaponsJson.passives) && weaponsJson.passives.length >= 4, 'expected >= 4 passives');
const passiveIds = new Set(weaponsJson.passives.map((p) => p.id));
for (const w of weaponsJson.weapons) {
  assert.ok(passiveIds.has(w.pair), `weapon ${w.id} evolution pair "${w.pair}" missing in passives`);
  assert.ok(Array.isArray(w.desc) && w.desc.length === 5, `weapon ${w.id} must have 5 level descriptions`);
}

// 7. Events (4) & Seasons (4)
assert.ok(Array.isArray(eventsJson.events) && eventsJson.events.length >= 4, 'expected >= 4 events');
assert.ok(Array.isArray(seasonsJson.seasons) && seasonsJson.seasons.length >= 4, 'expected >= 4 seasons');

// 8. Export preset JSON inclusion check
const presetCfg = readFileSync(join(ROOT, 'export_presets.cfg'), 'utf8');
assert.ok(presetCfg.includes('*.json'), 'export_presets.cfg must include *.json so data/*.json packs into .pck');

// 9. Web Shell data.js parity check
const webData = readFileSync('public/games/math/math-survivors/data.js', 'utf8');
for (const id of monsterIds) {
  assert.ok(webData.includes(`'${id}'`), `public/games/math/math-survivors/data.js missing monster codex entry '${id}'`);
}
for (const id of bossIds) {
  assert.ok(webData.includes(`'${id}'`), `public/games/math/math-survivors/data.js missing boss codex entry '${id}'`);
}
for (const id of relicIds) {
  assert.ok(webData.includes(`'${id}'`), `public/games/math/math-survivors/data.js missing relic codex entry '${id}'`);
}

console.log(
  `✅ Math Survivors v6.0 content validated: ${monsterIds.size} monsters (6 families), ${bossIds.size} bosses, ` +
  `${affixIds.size} affixes, ${relicIds.size} relics, ${biomesJson.biomes.length} biomes, ` +
  `${weaponsJson.weapons.length} weapons, ${eventsJson.events.length} events, ${seasonsJson.seasons.length} seasons`
);
