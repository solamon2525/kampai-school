#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

run('generator dry-run', 'scripts/create-game.mjs', ['--subject', 'math', '--slug', 'quality-fixture', '--type', 'standard', '--dry-run'], 0, /quality-fixture/);
run('generator phaser dry-run', 'scripts/create-game.mjs', ['--subject', 'math', '--slug', 'phaser-fixture', '--type', 'phaser', '--dry-run'], 0, /_template-phaser[\s\S]*cover\.svg/);
run('generator godot-flagship dry-run', 'scripts/create-game.mjs', ['--subject', 'math', '--slug', 'godot-fixture', '--type', 'godot-flagship', '--dry-run'], 0, /_template-godot[\s\S]*cover\.svg/);
run('generator rejects traversal', 'scripts/create-game.mjs', ['--subject', 'math', '--slug', '../escape', '--type', 'standard', '--dry-run'], 1, /kebab-case/);
run('verifier syntax', '--check', ['scripts/verify-game.mjs'], 0);
run('browser verifier syntax', '--check', ['scripts/verify-game-browser.mjs'], 0);
run('all-gate syntax', '--check', ['scripts/verify-game-all.mjs'], 0);

const templates = [
  'public/games/_template-folder/index.html',
  'public/games/_template-versus.html',
  'public/games/_template-orient/index.html',
  'public/games/_template-ar/index.html',
  'public/games/_template-ar-hands/index.html',
  'public/games/_template-phaser/index.html',
  'public/games/_template-godot/index.html',
];
const forbiddenEngineCdn = /(?:cdn\.jsdelivr\.net\/npm\/(?:phaser|pixi)|unpkg\.com\/(?:phaser|pixi))/i;
for (const template of templates) {
  const path = join(root, template);
  if (!existsSync(path)) {
    failures.push(`${template}: missing template file`);
    continue;
  }
  const html = readFileSync(path, 'utf8');
  const source = html + siblingGame(path);
  requirePattern(template, html, /data-kampai-action=["']start["']/, 'start hook');
  requirePattern(template, html, /data-kampai-action=["']finish-test["']/, 'finish-test hook');
  requirePattern(template, html, /data-kampai-action=["']restart["']/, 'restart hook');
  const restartCount = (html.match(/data-kampai-action=["']restart["']/g) || []).length;
  if (restartCount !== 1) failures.push(`${template}: expected exactly 1 restart hook, found ${restartCount}`);
  requirePattern(template, html, /id=["']kampai-result["']/, '#kampai-result slot');
  requirePattern(template, source, /KAMPAI\s*\.\s*beginRound\s*\(/, 'beginRound lifecycle');
  requirePattern(template, source, /prefers-reduced-motion\s*:\s*reduce/, 'reduced motion');
  requirePattern(template, source, /:focus-visible/, 'focus visibility');
  requirePattern(template, html, /\/games\/kampai-juice\.js/, 'kampai-juice.js script');
  requirePattern(template, html, /window\.KampaiJuice\s*=\s*window\.KampaiJuice\s*\|\|/, 'window.KampaiJuice fallback stub');
  requirePattern(template, source, /KAMPAI\s*\.\s*sound\s*\.\s*mountToggles\s*\(/, 'KAMPAI.sound.mountToggles()');
  requirePattern(template, source, /KAMPAI\s*\.\s*sound\s*\.\s*defaultBgm\s*\(/, 'KAMPAI.sound.defaultBgm()');
  requirePattern(template, source, /KAMPAI\s*\.\s*sound\s*\.\s*bgmStart\s*\(/, 'KAMPAI.sound.bgmStart()');
  requirePattern(template, source, /KAMPAI\s*\.\s*sound\s*\.\s*bgmStop\s*\(/, 'KAMPAI.sound.bgmStop()');
  if (template.includes('_template-godot')) {
    requirePattern(template, html, /\/games\/godot-runtime\/kampai-godot-loader\.js/, 'kampai-godot-loader.js script');
    requirePattern(template, source, /KampaiGodot\s*\.\s*boot\s*\(/, 'KampaiGodot.boot()');
  }
  if (forbiddenEngineCdn.test(source)) failures.push(`${template}: external CDN Phaser/Pixi import forbidden`);
  if (/location\s*\.\s*reload/.test(source)) failures.push(`${template}: reload restart regression`);
}

const verifier = readFileSync(join(root, 'scripts/verify-game.mjs'), 'utf8');
const bugChecks = [
  ['runtime crash', /renderSmokeTest/],
  ['global shadow', /global-shadow/],
  ['round lifecycle', /begin-round/],
  ['AR restart', /hands=null/],
  ['cover ratio', /16\s*\/\s*9/],
  ['duplicate controls', /duplicate-hooks/],
  ['audio v2', /audio-v2/],
  ['game feel', /game-feel/],
  ['shared runtime hygiene', /shared-runtime-hygiene/],
];
for (const [label, pattern] of bugChecks) requirePattern('verify-game.mjs', verifier, pattern, label);

if (failures.length) {
  console.error(failures.map((failure) => `❌ ${failure}`).join('\n'));
  process.exit(1);
}
console.log(`✅ game tooling regression checks passed (${templates.length} templates + ${bugChecks.length} bug classes)`);

function run(label, script, args, expectedStatus, outputPattern) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  if (result.status !== expectedStatus) failures.push(`${label}: exit ${result.status}, expected ${expectedStatus}\n${output}`);
  if (outputPattern && !outputPattern.test(output)) failures.push(`${label}: output did not match ${outputPattern}`);
}

function siblingGame(htmlPath) {
  if (!htmlPath.endsWith('index.html')) return '';
  try { return readFileSync(join(dirname(htmlPath), 'game.js'), 'utf8') + readFileSync(join(dirname(htmlPath), 'style.css'), 'utf8'); }
  catch { return ''; }
}

function requirePattern(file, source, pattern, label) {
  if (!pattern.test(source)) failures.push(`${file}: missing ${label}`);
}
