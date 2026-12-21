import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const skills = [
  '.agents/skills/kampai-game-dev/SKILL.md',
  '.agents/skills/kampai-godot-dev/SKILL.md',
];

const newRefs = [
  '.agents/skills/kampai-game-dev/references/game-feel-audio.md',
  '.agents/skills/kampai-game-dev/references/pedagogy-mechanics.md',
  '.agents/skills/kampai-game-dev/references/phaser-engine.md',
  '.agents/skills/kampai-game-dev/references/godot-flagship.md',
];

const countLines = (text) => text.replace(/\r?\n$/, '').split(/\r?\n/).length;
const hardcodedCountRe = /\b(9\/9|12\/12|13\/13|14\/14|15\/15|16\/16)\b/;
const relLinkRe = /\]\(((?:references\/|\.\.\/)[^)#]+)(?:#[^)]*)?\)/g;

const checkedFiles = [];

for (const sp of skills) {
  const abs = resolve(root, sp);
  assert.ok(existsSync(abs), `missing skill: ${sp}`);
  const src = readFileSync(abs, 'utf8');
  assert.match(
    src,
    /^---\r?\nname:\s+[a-z0-9-]+\r?\ndescription:\s+.+/m,
    `invalid frontmatter in ${sp}`
  );
  const lines = countLines(src);
  assert.ok(lines <= 80, `${sp} exceeds 80 lines (got ${lines})`);
  checkedFiles.push([sp, src, abs]);
}

for (const rp of newRefs) {
  const abs = resolve(root, rp);
  assert.ok(existsSync(abs), `missing reference: ${rp}`);
  const src = readFileSync(abs, 'utf8');
  const lines = countLines(src);
  assert.ok(lines <= 120, `${rp} exceeds 120 lines (got ${lines})`);
}

const refsDir = resolve(root, '.agents/skills/kampai-game-dev/references');
for (const entry of readdirSync(refsDir)) {
  if (!entry.endsWith('.md')) continue;
  const rel = `.agents/skills/kampai-game-dev/references/${entry}`;
  const abs = resolve(refsDir, entry);
  checkedFiles.push([rel, readFileSync(abs, 'utf8'), abs]);
}

// Verify every relative markdown link target exists and zero hardcoded check counts exist
for (const [rel, src, abs] of checkedFiles) {
  for (const m of src.matchAll(relLinkRe)) {
    const target = resolve(dirname(abs), m[1]);
    assert.ok(existsSync(target), `broken reference link in ${rel}: ${m[1]}`);
  }
  assert.ok(
    !hardcodedCountRe.test(src),
    `${rel} must not hardcode total verifier check counts`
  );
}

// Verify .gitignore whitelists kampai-godot-dev
const gitignore = readFileSync(resolve(root, '.gitignore'), 'utf8');
assert.match(gitignore, /^!\.agents\/skills\/kampai-godot-dev\/\r?$/m, '.gitignore missing !.agents/skills/kampai-godot-dev/');
assert.match(gitignore, /^!\.agents\/skills\/kampai-godot-dev\/\*\*\r?$/m, '.gitignore missing !.agents/skills/kampai-godot-dev/**');

// Verify quality-contract.md & test-matrix.md cover v2 named checks
const qc = readFileSync(resolve(refsDir, 'quality-contract.md'), 'utf8');
assert.match(qc, /KampaiJuice|game-feel/i, 'quality-contract.md missing KampaiJuice/game-feel');
assert.match(qc, /audio-v2/i, 'quality-contract.md missing audio-v2');
assert.match(qc, /shared-runtime-hygiene/i, 'quality-contract.md missing shared-runtime-hygiene');
assert.match(qc, /3 flashes|WCAG 2\.3\.1/i, 'quality-contract.md missing WCAG 2.3.1 flash cap');
assert.match(qc, /reduceShake/, 'quality-contract.md missing reduceShake');
assert.match(qc, /reduceFlash/, 'quality-contract.md missing reduceFlash');

const tm = readFileSync(resolve(refsDir, 'test-matrix.md'), 'utf8');
assert.match(tm, /--godot-live/, 'test-matrix.md missing --godot-live');
assert.match(tm, /Browser Perf Gate/, 'test-matrix.md missing Browser Perf Gate');

// Verify game-feel-audio.md covers every actual SFX cue and BGM preset from kampai-sdk.js
const sdkSrc = readFileSync(resolve(root, 'public/games/kampai-sdk.js'), 'utf8');
const gfa = readFileSync(resolve(refsDir, 'game-feel-audio.md'), 'utf8');
const bgmMatch = sdkSrc.match(/var BGM_PRESETS\s*=\s*\{([\s\S]*?)\n\s*\};/);
assert.ok(bgmMatch, 'Could not find BGM_PRESETS in kampai-sdk.js');
for (const m of bgmMatch[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)) {
  assert.ok(gfa.includes(m[1]), `game-feel-audio.md missing BGM preset: ${m[1]}`);
}
const sfxMatch = sdkSrc.match(/var SFX_RECIPES\s*=\s*\{([\s\S]*?)\n\s*\};/);
assert.ok(sfxMatch, 'Could not find SFX_RECIPES in kampai-sdk.js');
for (const m of sfxMatch[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)) {
  assert.ok(gfa.includes(m[1]), `game-feel-audio.md missing SFX cue: ${m[1]}`);
}
assert.ok(gfa.includes('_hitStops'), 'game-feel-audio.md must document _hitStops active window array');

// Verify pedagogy-mechanics.md and kampai-godot-dev keep exact API names
const ped = readFileSync(resolve(refsDir, 'pedagogy-mechanics.md'), 'utf8');
assert.ok(ped.includes('record().masteryPct') || ped.includes('`record(id, ok)`'), 'pedagogy-mechanics.md missing record(id, ok) masteryPct');
assert.ok(ped.includes('masteryPct'), 'pedagogy-mechanics.md missing masteryPct');
assert.ok(ped.includes('missedIds'), 'pedagogy-mechanics.md missing missedIds');
assert.ok(ped.includes('masteredCount'), 'pedagogy-mechanics.md missing masteredCount');

const godotSkill = readFileSync(resolve(root, '.agents/skills/kampai-godot-dev/SKILL.md'), 'utf8');
assert.ok(godotSkill.includes('_hit_stop_id'), 'kampai-godot-dev/SKILL.md missing _hit_stop_id guard');
assert.ok(godotSkill.includes('export-godot-pck.mjs'), 'kampai-godot-dev/SKILL.md missing export-godot-pck.mjs');
assert.ok(godotSkill.includes('KampaiGodot.boot'), 'kampai-godot-dev/SKILL.md missing KampaiGodot.boot');

console.log('✅ game skills metadata & references validation passed');
