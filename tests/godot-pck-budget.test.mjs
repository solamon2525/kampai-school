import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MAX_PCK_BYTES = 5 * 1024 * 1024;
const WARN_PCK_BYTES = 2 * 1024 * 1024;

function findPcks(dir, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) findPcks(p, out);
    else if (ent.name.endsWith('.pck')) out.push(p.replaceAll('\\', '/'));
  }
  return out;
}

// 1. Recursive .pck budget check across public/games/
const pcks = findPcks('public/games').sort();
assert.ok(pcks.length >= 2, `expected at least 2 .pck files under public/games/, found ${pcks.length}`);
assert.ok(
  pcks.includes('public/games/math/math-survivors/godot/math_survivors.pck'),
  'missing math_survivors.pck'
);
assert.ok(
  pcks.includes('public/games/thai/thai-mario-vocab/godot/thai_mario.pck'),
  'missing thai_mario.pck'
);

for (const pck of pcks) {
  const bytes = statSync(pck).size;
  const mb = (bytes / (1024 * 1024)).toFixed(3);
  assert.ok(bytes > 0, `${pck} must be > 0 bytes`);
  assert.ok(
    bytes <= MAX_PCK_BYTES,
    `${pck} exceeds 5 MB budget (${mb} MB > 5.000 MB)`
  );
  if (bytes > WARN_PCK_BYTES) {
    console.warn(`⚠️ [pck-budget] ${pck} is ${mb} MB (> 2 MB warning threshold)`);
  }
}

// 2. math-survivors HTML shell & game.js v2 contract
const html = readFileSync('public/games/math/math-survivors/index.html', 'utf8');
for (const id of ['chk-reduce-flash', 'chk-reduce-shake', 'vol-bgm', 'vol-sfx', 'rival-strip']) {
  assert.ok(
    html.includes(`id="${id}"`),
    `public/games/math/math-survivors/index.html must expose #${id}`
  );
}
assert.ok(
  html.includes('/games/kampai-juice.js'),
  'public/games/math/math-survivors/index.html must load /games/kampai-juice.js'
);

const gameJs = readFileSync('public/games/math/math-survivors/game.js', 'utf8');
assert.match(gameJs, /reduceFlash/, 'game.js must sync reduceFlash into KAMPAI_BRIDGE_IN');
assert.match(gameJs, /KAMPAI_BRIDGE_IN\.reduceFlash/, 'game.js must write KAMPAI_BRIDGE_IN.reduceFlash');
assert.match(gameJs, /localStorage/, 'game.js must persist reduceFlash via localStorage');
assert.match(gameJs, /prefers-reduced-motion/, 'game.js must respect prefers-reduced-motion default');
assert.match(gameJs, /onScoreReport\s*:/, 'game.js must expose KAMPAI_BRIDGE_OUT.onScoreReport');
assert.match(gameJs, /vs\.report\s*\(/, 'game.js must forward scores to vs.report(...)');
assert.match(gameJs, /KAMPAI_BRIDGE_IN\.opponents/, 'game.js must sync vs.opponents() into KAMPAI_BRIDGE_IN.opponents');
assert.match(gameJs, /vs\.opponents\s*\(/, 'game.js must read vs.opponents()');
assert.match(gameJs, /rival-strip/, 'game.js must update #rival-strip');
assert.match(gameJs, /vs\.leave\s*\(/, 'game.js must clean up online rooms with vs.leave()');

// Regression: visibilitychange must not desync KAMPAI_BRIDGE_IN.paused during levelUpOpen/chestOpen
const visBlock = gameJs.slice(gameJs.indexOf("addEventListener('visibilitychange'"), gameJs.indexOf("addEventListener('beforeunload'"));
assert.ok(
  !visBlock.includes('KAMPAI_BRIDGE_IN.paused = true'),
  'visibilitychange must only delegate to togglePause(true) outside levelUpOpen/chestOpen'
);
assert.match(
  visBlock,
  /gameActive\s*&&\s*document\.hidden\s*&&\s*!pauseOpen\s*&&\s*!levelUpOpen\s*&&\s*!chestOpen/,
  'visibilitychange must guard !pauseOpen && !levelUpOpen && !chestOpen'
);
const pickDraftStart = gameJs.indexOf('window.__pickDraft = function');
const answerChestStart = gameJs.indexOf('window.__answerChest = function');
const pickDraftBlock = gameJs.slice(pickDraftStart, answerChestStart);
assert.ok(pickDraftStart > -1 && answerChestStart > pickDraftStart, 'must locate __pickDraft and __answerChest definitions');
assert.match(
  pickDraftBlock,
  /KAMPAI_BRIDGE_IN\.paused\s*=\s*!!pauseOpen/,
  '__pickDraft must re-sync KAMPAI_BRIDGE_IN.paused = !!pauseOpen when draft finishes'
);
const answerChestBlock = gameJs.slice(answerChestStart, gameJs.indexOf("addEventListener('keydown'", answerChestStart));
assert.match(
  answerChestBlock,
  /KAMPAI_BRIDGE_IN\.paused\s*=\s*!!pauseOpen/,
  '__answerChest must re-sync KAMPAI_BRIDGE_IN.paused = !!pauseOpen when chest closes'
);

// 3. Godot math-survivors project autoloads & v2 _shared patterns
const projectGodot = readFileSync('godot-projects/math-survivors/project.godot', 'utf8');
assert.match(
  projectGodot,
  /KampaiJuice="\*res:\/\/autoload\/kampai_juice\.gd"/,
  'project.godot must register KampaiJuice autoload'
);
assert.ok(
  existsSync('godot-projects/math-survivors/autoload/kampai_juice.gd'),
  'missing godot-projects/math-survivors/autoload/kampai_juice.gd'
);

const bridgeGd = readFileSync('godot-projects/math-survivors/autoload/kampai_bridge.gd', 'utf8');
for (const token of [
  'signal external_start_requested',
  'signal external_draft_picked',
  'signal external_chest_answered',
  'signal external_dash_requested',
  'signal external_pause_changed',
  'signal external_versus_opponents',
  'reduceFlash',
  'reduce_flash',
  'opponents',
  'versusOpponents',
  'seed',
  'func push_score_report',
  'onScoreReport',
  '_last_raw_json',
  'func _get_bool(',
  'func _get_float(',
  'func _get_int(',
  'func _get_str(',
]) {
  assert.ok(
    bridgeGd.includes(token),
    `godot-projects/math-survivors/autoload/kampai_bridge.gd missing ${token}`
  );
}

const juiceGd = readFileSync('godot-projects/math-survivors/autoload/kampai_juice.gd', 'utf8');
for (const token of [
  'func add_trauma',
  'func hit_stop',
  'func pop',
  'func request_flash',
  'FLASH_MAX_IN_WINDOW',
  'reduce_flash',
  'reduce_shake',
  'TRANS_BACK',
  'EASE_OUT',
]) {
  assert.ok(
    juiceGd.includes(token),
    `godot-projects/math-survivors/autoload/kampai_juice.gd missing ${token}`
  );
}

const audioGd = readFileSync('godot-projects/math-survivors/autoload/audio_synth.gd', 'utf8');
for (const token of ['sync_from_bridge', 'set_music_duck', 'play_varied', 'gain * gain', 'SFX_THROTTLE_MS']) {
  assert.ok(
    audioGd.includes(token),
    `godot-projects/math-survivors/autoload/audio_synth.gd missing ${token}`
  );
}

// 4. main.gd, hero.gd, game_state.gd wire KampaiJuice + WCAG flash + constructive hint & mastery re-queue
const mainGd = readFileSync('godot-projects/math-survivors/scripts/main.gd', 'utf8');
for (const token of [
  'KampaiJuice.add_trauma',
  'KampaiJuice.hit_stop',
  'KampaiJuice.request_flash',
  'flash_requested',
  'queue_mistake',
]) {
  assert.ok(
    mainGd.includes(token),
    `godot-projects/math-survivors/scripts/main.gd missing ${token}`
  );
}
assert.match(mainGd, /คำใบ้|hint/i, 'main.gd must show a constructive math hint on wrong orb');

const heroGd = readFileSync('godot-projects/math-survivors/scripts/hero.gd', 'utf8');
assert.ok(
  heroGd.includes('KampaiJuice.pop'),
  'godot-projects/math-survivors/scripts/hero.gd must use KampaiJuice.pop'
);
assert.ok(
  heroGd.includes('KampaiJuice.reduce_flash'),
  'godot-projects/math-survivors/scripts/hero.gd must honor KampaiJuice.reduce_flash'
);

const gsGd = readFileSync('godot-projects/math-survivors/autoload/game_state.gd', 'utf8');
assert.ok(
  gsGd.includes('func queue_mistake'),
  'godot-projects/math-survivors/autoload/game_state.gd must implement queue_mistake for mastery re-queue'
);
assert.ok(
  gsGd.includes('mistake_queue'),
  'godot-projects/math-survivors/autoload/game_state.gd must maintain mistake_queue'
);

console.log(`✅ godot .pck budget & math-survivors v2 contract passed (${pcks.length} packs checked)`);
