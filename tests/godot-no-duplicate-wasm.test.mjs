import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function findWasm(dir, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) findWasm(p, out);
    else if (ent.name.endsWith('.wasm')) out.push(p.replaceAll('\\', '/'));
  }
  return out;
}

const found = findWasm('public/games');
assert.deepEqual(
  found,
  ['public/games/godot-runtime/godot44.wasm'],
  `unexpected extra wasm files: ${found.join(', ')}`
);

const expectedPacks = [
  'public/games/math/math-survivors/godot/math_survivors.pck',
  'public/games/math/shining-math-soul/godot/shining_math_soul.pck',
  'public/games/thai/thai-mario-vocab/godot/thai_mario.pck',
];
for (const pack of expectedPacks) {
  assert.ok(existsSync(pack), `missing required game pack: ${pack}`);
}

const migratedGames = [
  {
    name: 'math-survivors',
    dir: 'public/games/math/math-survivors',
    godotDir: 'public/games/math/math-survivors/godot',
    pack: 'godot/math_survivors.pck',
  },
  {
    name: 'shining-math-soul',
    dir: 'public/games/math/shining-math-soul',
    godotDir: 'public/games/math/shining-math-soul/godot',
    pack: 'godot/shining_math_soul.pck',
  },
  {
    name: 'thai-mario-vocab',
    dir: 'public/games/thai/thai-mario-vocab',
    godotDir: 'public/games/thai/thai-mario-vocab/godot',
    pack: 'godot/thai_mario.pck',
  },
];

for (const g of migratedGames) {
  const html = readFileSync(join(g.dir, 'index.html'), 'utf8');
  assert.ok(
    html.includes('<script src="/games/godot-runtime/kampai-godot-loader.js"></script>'),
    `${g.name} index.html must load /games/godot-runtime/kampai-godot-loader.js`
  );

  const gameJs = readFileSync(join(g.dir, 'game.js'), 'utf8');
  assert.ok(
    gameJs.includes('KampaiGodot.boot('),
    `${g.name} game.js must boot via KampaiGodot.boot(`
  );
  assert.ok(
    gameJs.includes(`mainPack: '${g.pack}'`) || gameJs.includes(`mainPack: CFG.PCK_URL`),
    `${g.name} game.js must reference mainPack: '${g.pack}'`
  );
  assert.ok(
    !/ensureGodotScript/.test(gameJs),
    `${g.name} game.js must not define or call legacy ensureGodotScript`
  );

  const godotEntries = readdirSync(g.godotDir);
  const leftoverRuntime = godotEntries.filter(
    (name) => name.endsWith('.wasm') || name.endsWith('.js')
  );
  assert.deepEqual(
    leftoverRuntime,
    [],
    `${g.godotDir} must not retain duplicate runtime JS/WASM files: ${leftoverRuntime.join(', ')}`
  );
}

console.log('✅ only single shared godot44.wasm exists in public/games; both games use kampai-godot-loader.js with .pck intact');
