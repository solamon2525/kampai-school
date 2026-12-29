#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const dataDir = 'godot-projects/shining-math-soul/data';
const loadJson = (name) => JSON.parse(readFileSync(join(dataDir, name), 'utf8'));

const classes = loadJson('classes.json');
const souls = loadJson('souls.json');
const monsters = loadJson('monsters.json');
const bosses = loadJson('bosses.json');
const dungeons = loadJson('dungeons.json');
const equipment = loadJson('equipment.json');
const ores = loadJson('ores.json');
const colosseum = loadJson('colosseum.json');
const skills = loadJson('weapons_skills.json');

assert.equal(classes.classes.length, 8, 'expected 8 playable Shining Soul classes');
assert.equal(classes.palettes.length, 8, 'expected 8 color palettes');
for (const c of classes.classes) {
  const sum = c.vit + c.spd + c.atk + c.mag + c.agi;
  assert.equal(sum, 25, `class ${c.id} stat sum must be 25, got ${sum}`);
}
assert.equal(souls.souls.length, 6, 'expected 6 Soul Cores');
assert.equal(monsters.monsters.length, 24, 'expected 24 monsters across 6 families');
assert.equal(monsters.families.length, 6, 'expected 6 monster families');
assert.equal(bosses.bosses.length, 7, 'expected 7 bosses (6 dungeon + Deatharte)');
assert.ok(bosses.bosses.some((b) => b.id === 'boss_deatharte'), 'missing Deatharte boss');
assert.equal(dungeons.dungeons.length, 6, 'expected 6 dungeons (4 core + 2 secret)');
assert.equal(ores.ores.length, 5, 'expected 5 Shining Soul ores');
assert.equal(colosseum.ranks.length, 10, 'expected 10 Colosseum ranks');
assert.equal(skills.skills.length, 8, 'expected 8 ground skills');
assert.equal(skills.passives.length, 4, 'expected 4 passives');
assert.equal(equipment.slots.length, 3, 'expected 3 equipment slots');

// Web Codex parity check
const webData = readFileSync('public/games/math/shining-math-soul/data.js', 'utf8');
for (const m of monsters.monsters) {
  assert.ok(webData.includes(`id: '${m.id}'`), `public data.js missing monster ${m.id}`);
}
for (const c of classes.classes) {
  assert.ok(webData.includes(`id: '${c.id}'`), `public data.js missing class ${c.id}`);
}

console.log(
  `✅ Shining Math Soul v1.0 content validated: ${classes.classes.length} classes (${classes.palettes.length} palettes), ${souls.souls.length} souls, ${monsters.monsters.length} monsters (${monsters.families.length} families), ${bosses.bosses.length} bosses, ${dungeons.dungeons.length} dungeons, ${ores.ores.length} ores, ${colosseum.ranks.length} colosseum ranks`
);
