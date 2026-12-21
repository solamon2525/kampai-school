import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const gameMd = readFileSync(resolve(root, 'GAME.md'), 'utf8');
const promptMd = readFileSync(resolve(root, 'public/GAME-PROMPT.md'), 'utf8');
const sdkSrc = readFileSync(resolve(root, 'public/games/kampai-sdk.js'), 'utf8');
const juiceSrc = readFileSync(resolve(root, 'public/games/kampai-juice.js'), 'utf8');

// 1. Required v2 contract terms in GAME.md
for (const term of [
  'kampai-juice.js',
  'KampaiJuice',
  'phaser.min.js',
  'godot-runtime/godot44',
  'KampaiGodot',
  '4-Pillar',
  'audio-v2',
  'game-feel',
  'shared-runtime-hygiene',
  '--type phaser',
  '--type godot-flagship',
  'Engine Decision Tree v2',
  'KampaiPhaser',
  'KampaiEngines',
  'createMasteryLoop',
  'reduceShake',
  'reduceFlash',
  'setBgmIntensity',
  'export-godot-pck.mjs',
  'verify:godot:live',
  '--godot-live',
  'Browser Perf Gate',
  'kampai-3d.js',
]) {
  assert.ok(gameMd.includes(term), `GAME.md missing required v2 contract term: ${term}`);
}

// 2. GAME.md version footer is v2.0.0
const lastNonEmptyLine = gameMd
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter(Boolean)
  .at(-1);
assert.ok(
  lastNonEmptyLine && lastNonEmptyLine.startsWith('*v2.0.0'),
  `GAME.md version footer must start with *v2.0.0, got: ${lastNonEmptyLine}`
);

// 3. Required v2 terms in public/GAME-PROMPT.md
for (const term of [
  'kampai-juice.js',
  'KampaiJuice',
  'KAMPAI.sound.streak',
  'reduceShake',
  'reduceFlash',
  '4-Pillar',
  'setBgmIntensity',
  'defaultBgm',
  'bgmStart',
  'bgmStop',
  'countdown',
  'phaser.min.js',
]) {
  assert.ok(promptMd.includes(term), `public/GAME-PROMPT.md missing required v2 term: ${term}`);
}

// 4. Zero hardcoded total check counts (e.g., 9/9, 12/12, 15/15) in GAME.md or public/GAME-PROMPT.md
const hardcodedCountRe = /\b(9\/9|12\/12|13\/13|14\/14|15\/15|16\/16)\b/;
assert.ok(!hardcodedCountRe.test(gameMd), 'GAME.md must not hardcode total verifier check counts');
assert.ok(!hardcodedCountRe.test(promptMd), 'public/GAME-PROMPT.md must not hardcode total verifier check counts');

// 5. Extract actual BGM_PRESETS keys from public/games/kampai-sdk.js and verify docs match exactly
const bgmMatch = sdkSrc.match(/var BGM_PRESETS\s*=\s*\{([\s\S]*?)\n\s*\};/);
assert.ok(bgmMatch, 'Could not find BGM_PRESETS in public/games/kampai-sdk.js');
const actualBgmKeys = [...bgmMatch[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)].map((m) => m[1]);
assert.ok(actualBgmKeys.length >= 10, `Expected >= 10 BGM_PRESETS keys, found ${actualBgmKeys.length}`);

function extractBacktickedListAfter(text, marker, label) {
  const idx = text.indexOf(marker);
  assert.ok(idx !== -1, `${label} missing BGM presets marker: ${marker}`);
  const lineEnd = text.indexOf('\n', idx);
  const line = text.slice(idx, lineEnd === -1 ? text.length : lineEnd);
  const keys = [...line.matchAll(/`([a-zA-Z0-9_]+)`/g)].map((m) => m[1]);
  assert.ok(keys.length > 0, `${label} has no backticked BGM preset keys on line: ${line}`);
  return keys;
}

for (const [docName, docText] of [
  ['GAME.md', gameMd],
  ['public/GAME-PROMPT.md', promptMd],
]) {
  const docBgmKeys = extractBacktickedListAfter(docText, 'BGM_PRESETS:', docName);
  for (const key of docBgmKeys) {
    assert.ok(
      actualBgmKeys.includes(key),
      `${docName} documents unknown BGM preset "${key}" not present in kampai-sdk.js (${actualBgmKeys.join(', ')})`
    );
  }
  for (const key of actualBgmKeys) {
    assert.ok(
      docBgmKeys.includes(key),
      `${docName} missing actual BGM preset "${key}" from kampai-sdk.js`
    );
  }
}

// 6. Verify every documented Audio v2 SFX cue exists in kampai-sdk.js
const sfxMatch = sdkSrc.match(/var SFX_RECIPES\s*=\s*\{([\s\S]*?)\n\s*\};/);
assert.ok(sfxMatch, 'Could not find SFX_RECIPES in public/games/kampai-sdk.js');
const actualSfxKeys = [...sfxMatch[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)].map((m) => m[1]);
assert.equal(actualSfxKeys.length, 17, `Expected 17 SFX_RECIPES cues, found ${actualSfxKeys.length}`);
for (const cue of actualSfxKeys) {
  assert.ok(gameMd.includes(cue), `GAME.md missing Audio v2 SFX cue: ${cue}`);
  assert.ok(promptMd.includes(cue), `public/GAME-PROMPT.md missing Audio v2 SFX cue: ${cue}`);
}

// 7. Verify public/GAME-PROMPT.md ships a runnable standalone window.KampaiJuice fallback stub
//    whose methods match the real window.KampaiJuice public API.
const juiceApiMatch = juiceSrc.match(/window\.KampaiJuice\s*=\s*\{([\s\S]*?)\};/);
assert.ok(juiceApiMatch, 'Could not find window.KampaiJuice export in kampai-juice.js');
const juiceStubMatch = promptMd.match(/<script>\s*(window\.KampaiJuice\s*=\s*window\.KampaiJuice\s*\|\|[\s\S]*?)<\/script>/);
assert.ok(juiceStubMatch, 'public/GAME-PROMPT.md missing runnable standalone window.KampaiJuice fallback stub');

const sandbox = { window: {} };
sandbox.window = sandbox;
vm.runInNewContext(juiceStubMatch[1], sandbox);
const stub = sandbox.window.KampaiJuice;
assert.ok(stub && typeof stub === 'object', 'KampaiJuice fallback stub must create an object');
for (const fnName of [
  'addTrauma',
  'sampleCamera',
  'shakeElement',
  'hitStop',
  'getTimeScale',
  'popElement',
  'createSpringScale',
  'createParticlePool',
  'spawnFloatingText',
  'flash',
  'feedback',
  'reset',
]) {
  assert.equal(typeof stub[fnName], 'function', `KampaiJuice stub missing function: ${fnName}`);
}
assert.equal(typeof stub.ease.outBack, 'function', 'KampaiJuice stub missing ease.outBack');
assert.equal(typeof stub.settings.get, 'function', 'KampaiJuice stub missing settings.get');
assert.equal(typeof stub.settings.set, 'function', 'KampaiJuice stub missing settings.set');
assert.equal(gameMd.split('### Engine Decision Tree v2').length - 1, 1, 'Engine Decision Tree v2 must appear once in GAME.md');
assert.ok(gameMd.includes('stats().missedIds'), 'GAME.md must document stats().missedIds');
assert.ok(gameMd.includes('stats().masteredCount'), 'GAME.md must document stats().masteredCount');
assert.ok(gameMd.includes('record().masteryPct'), 'GAME.md must document record().masteryPct');
assert.ok(!gameMd.includes('stats().masteryPct'), 'GAME.md must not imply masteryPct is on stats()');
assert.ok(!gameMd.includes('stats().missedIds` / `masteryPct`'), 'GAME.md must not conflate stats().missedIds with masteryPct');
assert.ok(gameMd.includes('_hitStops'), 'GAME.md must document kampai-juice.js active _hitStops window array semantics');
assert.ok(gameMd.includes('_hit_stop_id'), 'GAME.md must document kampai_juice.gd _hit_stop_id guard');
assert.deepEqual({ ...stub.sampleCamera(0.016) }, { offsetX: 0, offsetY: 0, roll: 0, trauma: 0 });
assert.equal(stub.getTimeScale(), 1);
assert.equal(stub.createSpringScale().update(0.016).sx, 1);
assert.equal(stub.createParticlePool(10).activeCount(), 0);
assert.deepEqual({ ...stub.settings.get() }, { reduceShake: false, reduceFlash: false });
assert.doesNotThrow(() => stub.feedback('medium', { x: 10, y: 20, text: '+10' }));

// 8. Verify public/GAME-PROMPT.md ships a runnable standalone window.KAMPAI fallback stub
//    with Audio v2 methods matching kampai-sdk.js.
const kampaiStubMatch = promptMd.match(/<script>\s*(window\.KAMPAI\s*=\s*window\.KAMPAI\s*\|\|[\s\S]*?)<\/script>/);
assert.ok(kampaiStubMatch, 'public/GAME-PROMPT.md missing runnable standalone window.KAMPAI fallback stub');
const kSandbox = { window: {}, location: { href: '' } };
kSandbox.window = kSandbox;
vm.runInNewContext(kampaiStubMatch[1], kSandbox);
const kStub = kSandbox.window.KAMPAI;
assert.ok(kStub && typeof kStub === 'object', 'KAMPAI fallback stub must create an object');
for (const fnName of ['onReady', 'setSlug', 'submitScore', 'beginRound', 'goHome']) {
  assert.equal(typeof kStub[fnName], 'function', `KAMPAI stub missing function: ${fnName}`);
}
assert.ok(kStub.sound && typeof kStub.sound === 'object', 'KAMPAI stub missing sound object');
for (const cue of actualSfxKeys) {
  assert.equal(typeof kStub.sound[cue], 'function', `KAMPAI stub.sound missing SFX cue: ${cue}`);
}
for (const fnName of [
  'play',
  'countdown',
  'getSfxVolume',
  'setSfxVolume',
  'getBgmVolume',
  'setBgmVolume',
  'setBgmIntensity',
  'isDucked',
  'speak',
  'speakBilingual',
  'stopSpeak',
  'getVoiceMode',
  'setVoiceMode',
  'fxFlash',
  'mountToggles',
  'setBgm',
  'setBgmUrl',
  'defaultBgm',
  'bgmStart',
  'bgmStop',
  'unlock',
]) {
  assert.equal(typeof kStub.sound[fnName], 'function', `KAMPAI stub.sound missing method: ${fnName}`);
}
assert.equal(kStub.sound.getSfxVolume(), 1);
assert.equal(kStub.sound.getBgmVolume(), 0.8);
assert.equal(kStub.sound.isDucked(), false);
assert.doesNotThrow(() => {
  let doneCalled = false;
  kStub.sound.speakBilingual('cat', 'แมว', { onDone: () => { doneCalled = true; } });
  assert.equal(doneCalled, true);
  kStub.sound.streak(5);
  kStub.sound.countdown(3);
  kStub.sound.setBgmIntensity(0.8);
});

console.log('✅ GAME.md and GAME-PROMPT.md contract sync passed');
