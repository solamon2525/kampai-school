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
assert.ok(
  pcks.includes('public/games/math/shining-math-soul/godot/shining_math_soul.pck'),
  'missing shining_math_soul.pck'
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

// Regression: visibilitychange must delegate to togglePause(true) safely (zero-pause ground skill drops in v6.0)
const visBlock = gameJs.slice(gameJs.indexOf("addEventListener('visibilitychange'"), gameJs.indexOf("addEventListener('beforeunload'"));
assert.ok(
  !visBlock.includes('KAMPAI_BRIDGE_IN.paused = true'),
  'visibilitychange must only delegate to togglePause(true)'
);
assert.match(
  visBlock,
  /gameActive\s*&&\s*document\.hidden\s*&&\s*!pauseOpen/,
  'visibilitychange must guard gameActive && document.hidden && !pauseOpen'
);
assert.ok(
  !html.includes('id="levelup-modal"') && !html.includes('id="chest-modal"'),
  'math-survivors v6.0 must not include blocking #levelup-modal or #chest-modal overlays'
);
assert.match(gameJs, /window\.__rerollGround\s*=\s*function/, 'game.js must expose non-blocking __rerollGround for ground skill drops');

// 3. Godot math-survivors project autoloads & v2 _shared patterns
const projectGodot = readFileSync('godot-projects/math-survivors/project.godot', 'utf8');
assert.match(
  projectGodot,
  /KampaiJuice="\*res:\/\/autoload\/kampai_juice\.gd"/,
  'project.godot must register KampaiJuice autoload'
);
assert.ok(
  projectGodot.indexOf('KampaiJuice=') < projectGodot.indexOf('KampaiBridge='),
  'project.godot must register KampaiJuice before KampaiBridge'
);
assert.ok(
  existsSync('godot-projects/math-survivors/autoload/kampai_juice.gd'),
  'missing godot-projects/math-survivors/autoload/kampai_juice.gd'
);

const bridgeGd = readFileSync('godot-projects/math-survivors/autoload/kampai_bridge.gd', 'utf8');
for (const token of [
  'signal external_start_requested',
  'signal external_draft_reroll_requested',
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
const msBgmEnStart = audioGd.indexOf('var bgm_enabled');
const msBgmEnBlock = audioGd.slice(msBgmEnStart, audioGd.indexOf('var sfx_volume', msBgmEnStart));
assert.ok(
  msBgmEnStart > -1 && msBgmEnBlock.includes('_maybe_resume_bgm()'),
  'math-survivors/autoload/audio_synth.gd bgm_enabled setter must call _maybe_resume_bgm()'
);
const msBgmVolStart = audioGd.indexOf('var bgm_volume');
const msBgmVolBlock = audioGd.slice(msBgmVolStart, audioGd.indexOf('var _sfx_combat', msBgmVolStart));
assert.ok(
  msBgmVolStart > -1 && msBgmVolBlock.includes('_maybe_resume_bgm()'),
  'math-survivors/autoload/audio_synth.gd bgm_volume setter must call _maybe_resume_bgm()'
);
assert.ok(
  audioGd.includes('func _maybe_resume_bgm()') &&
    audioGd.slice(audioGd.indexOf('func sync_from_bridge'), audioGd.indexOf('func _maybe_resume_bgm')).includes('_maybe_resume_bgm()'),
  'math-survivors/autoload/audio_synth.gd sync_from_bridge must call _maybe_resume_bgm() after applying buses'
);
const msBootStart = gameJs.indexOf('KampaiGodot.boot({');
const msBootBlock = gameJs.slice(msBootStart, gameJs.indexOf('});', msBootStart));
assert.ok(
  msBootStart > -1 && /autoPause\s*:\s*false/.test(msBootBlock),
  'math-survivors/game.js must pass autoPause: false to KampaiGodot.boot'
);
const msRestartStart = gameJs.indexOf('window.restartGame = function');
const msRestartBlock = gameJs.slice(msRestartStart, gameJs.indexOf('})();', msRestartStart));
assert.ok(
  msRestartStart > -1 &&
    msRestartBlock.includes('stopRivalSync()') &&
    msRestartBlock.includes('vs.leave()') &&
    msRestartBlock.includes('selectedPlayMode'),
  'math-survivors/game.js restartGame() must stop rival sync, call vs.leave(), and fall back to selectedPlayMode for versus rounds'
);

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

// 5. thai-mario-vocab HTML shell & game.js v2 contract
const tmHtml = readFileSync('public/games/thai/thai-mario-vocab/index.html', 'utf8');
for (const id of ['pause-btn', 'pause-modal', 'vol-bgm', 'vol-sfx', 'chk-reduce-shake', 'chk-reduce-flash', 'rival-strip']) {
  assert.ok(
    tmHtml.includes(`id="${id}"`),
    `public/games/thai/thai-mario-vocab/index.html must expose #${id}`
  );
}
assert.ok(
  tmHtml.includes('/games/godot-runtime/kampai-godot-loader.js'),
  'public/games/thai/thai-mario-vocab/index.html must load /games/godot-runtime/kampai-godot-loader.js'
);
assert.ok(
  tmHtml.includes('/games/kampai-juice.js'),
  'public/games/thai/thai-mario-vocab/index.html must load /games/kampai-juice.js'
);

const tmGameJs = readFileSync('public/games/thai/thai-mario-vocab/game.js', 'utf8');
assert.match(tmGameJs, /KampaiGodot\.createBridgeState/, 'thai-mario-vocab/game.js must use KampaiGodot.createBridgeState');
for (const token of [
  'reduceShake',
  'reduceFlash',
  'sfxVol',
  'bgmVol',
  'opponents',
  'localStorage',
  'prefers-reduced-motion',
  'rival-strip',
  'fromVersusEnd',
]) {
  assert.ok(
    tmGameJs.includes(token),
    `public/games/thai/thai-mario-vocab/game.js missing ${token}`
  );
}
assert.match(tmGameJs, /onScoreReport\s*:/, 'thai-mario-vocab/game.js must expose KAMPAI_BRIDGE_OUT.onScoreReport');
assert.match(tmGameJs, /vs\.report\s*\(/, 'thai-mario-vocab/game.js must forward scores to vs.report(...)');
assert.match(tmGameJs, /vs\.opponents\s*\(/, 'thai-mario-vocab/game.js must read vs.opponents()');
assert.match(tmGameJs, /vs\.leave\s*\(/, 'thai-mario-vocab/game.js must clean up online rooms with vs.leave()');
assert.match(tmGameJs, /KAMPAI\.sound\.speak\([^\n;]*'th-TH'/, 'thai-mario-vocab/game.js must call KAMPAI.sound.speak(..., \'th-TH\')');
assert.match(tmGameJs, /stopSpeak\s*\(/, 'thai-mario-vocab/game.js must call stopSpeak() on end/hide/reset');
assert.match(tmGameJs, /!o\.me|!\s*opp\.me/, 'thai-mario-vocab/game.js must filter !o.me in #rival-strip');
assert.match(tmGameJs, /togglePause\s*\(\s*true\s*\)/, 'thai-mario-vocab/game.js must pause via togglePause(true) on visibilitychange');
const tmBootStart = tmGameJs.indexOf('KampaiGodot.boot({');
const tmBootBlock = tmGameJs.slice(tmBootStart, tmGameJs.indexOf('});', tmBootStart));
assert.ok(
  tmBootStart > -1 && /autoPause\s*:\s*false/.test(tmBootBlock),
  'thai-mario-vocab/game.js must pass autoPause: false to KampaiGodot.boot'
);

// 6. Godot thai-mario-vocab project autoloads & _shared v2 patterns
const tmProjectGodot = readFileSync('godot-projects/thai-mario-vocab/project.godot', 'utf8');
assert.match(
  tmProjectGodot,
  /KampaiJuice="\*res:\/\/autoload\/kampai_juice\.gd"/,
  'thai-mario-vocab/project.godot must register KampaiJuice autoload'
);
assert.ok(
  tmProjectGodot.indexOf('KampaiJuice=') < tmProjectGodot.indexOf('KampaiBridge='),
  'thai-mario-vocab/project.godot must register KampaiJuice before KampaiBridge'
);
assert.ok(
  existsSync('godot-projects/thai-mario-vocab/autoload/kampai_juice.gd'),
  'missing godot-projects/thai-mario-vocab/autoload/kampai_juice.gd'
);

const tmBridgeGd = readFileSync('godot-projects/thai-mario-vocab/autoload/kampai_bridge.gd', 'utf8');
for (const token of [
  'PROCESS_MODE_ALWAYS',
  'signal external_start_requested',
  'signal external_pause_changed',
  'signal external_versus_opponents',
  'signal bridge_state_updated',
  'touch_left',
  'touch_right',
  'touch_jump_held',
  'func consume_touch_jump_just_pressed',
  'reduceShake',
  'reduceFlash',
  'reduce_shake',
  'reduce_flash',
  'sfxVol',
  'bgmVol',
  'opponents',
  'versusOpponents',
  'seed',
  'mode',
  'func push_score_report',
  'onScoreReport',
  '_last_raw_json',
  'func _get_bool(',
  'func _get_float(',
  'func _get_int(',
  'func _get_str(',
]) {
  assert.ok(
    tmBridgeGd.includes(token),
    `godot-projects/thai-mario-vocab/autoload/kampai_bridge.gd missing ${token}`
  );
}

const tmJuiceGd = readFileSync('godot-projects/thai-mario-vocab/autoload/kampai_juice.gd', 'utf8');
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
    tmJuiceGd.includes(token),
    `godot-projects/thai-mario-vocab/autoload/kampai_juice.gd missing ${token}`
  );
}

const tmAudioGd = readFileSync('godot-projects/thai-mario-vocab/autoload/audio_synth.gd', 'utf8');
for (const token of ['sync_from_bridge', 'set_music_duck', 'play_varied', 'gain * gain', 'SFX_THROTTLE_MS']) {
  assert.ok(
    tmAudioGd.includes(token),
    `godot-projects/thai-mario-vocab/autoload/audio_synth.gd missing ${token}`
  );
}
assert.ok(
  tmAudioGd.includes('_bgm_player.process_mode = Node.PROCESS_MODE_PAUSABLE'),
  'thai-mario-vocab/autoload/audio_synth.gd must pause _bgm_player when SceneTree is paused'
);
const tmBgmVolStart = tmAudioGd.indexOf('var bgm_volume');
const tmBgmVolBlock = tmAudioGd.slice(tmBgmVolStart, tmAudioGd.indexOf('var _bgm_player', tmBgmVolStart));
assert.ok(
  tmBgmVolStart > -1 && tmBgmVolBlock.includes('_maybe_resume_bgm()'),
  'thai-mario-vocab/autoload/audio_synth.gd bgm_volume setter must resume BGM when raised from 0%'
);
assert.ok(
  tmAudioGd.includes('func _maybe_resume_bgm()') &&
    tmAudioGd.slice(tmAudioGd.indexOf('func sync_from_bridge'), tmAudioGd.indexOf('func _maybe_resume_bgm')).includes('_maybe_resume_bgm()'),
  'thai-mario-vocab/autoload/audio_synth.gd sync_from_bridge must call _maybe_resume_bgm() after applying buses'
);

// 7. Deterministic RNG seed, mistake vocabulary explanation & spaced re-queue, and KampaiJuice gameplay wiring
const tmGsGd = readFileSync('godot-projects/thai-mario-vocab/autoload/game_state.gd', 'utf8');
assert.match(tmGsGd, /rng\.seed\s*=/, 'thai-mario-vocab/autoload/game_state.gd must set rng.seed from bridge seed');
assert.match(tmGsGd, /stage_rng\.seed\s*=/, 'thai-mario-vocab/autoload/game_state.gd must set deterministic stage_rng.seed');
assert.ok(
  tmGsGd.includes('func queue_mistake'),
  'thai-mario-vocab/autoload/game_state.gd must implement queue_mistake for spaced retry'
);
assert.ok(
  tmGsGd.includes('mistake_queue'),
  'thai-mario-vocab/autoload/game_state.gd must maintain mistake_queue'
);
assert.ok(
  tmGsGd.includes('mode_name == "online"') || tmGsGd.includes("mode_name != \"online\""),
  'thai-mario-vocab/autoload/game_state.gd must gate mistake re-queue off in competitive online mode'
);

const tmMainGd = readFileSync('godot-projects/thai-mario-vocab/scripts/main.gd', 'utf8');
for (const token of [
  'KampaiJuice.add_trauma',
  'KampaiJuice.hit_stop',
  'KampaiJuice.request_flash',
  'flash_requested',
  'queue_mistake',
  '_is_retry_tile_occupied(',
  '_retry_block_tiles',
  'world.get("blocks"',
  'world.get("pipes"',
  'px - 1',
  'px + 2',
]) {
  assert.ok(
    tmMainGd.includes(token),
    `godot-projects/thai-mario-vocab/scripts/main.gd missing ${token}`
  );
}
const tmRetrySpawnStart = tmMainGd.indexOf('func _spawn_retry_question_block');
const tmRetrySpawnBlock = tmMainGd.slice(tmRetrySpawnStart, tmMainGd.indexOf('func _spawn_retry_word_pair', tmRetrySpawnStart));
assert.ok(
  tmRetrySpawnStart > -1 && tmRetrySpawnBlock.includes('_is_retry_tile_occupied('),
  'thai-mario-vocab/scripts/main.gd _spawn_retry_question_block must check _is_retry_tile_occupied()'
);

const tmRetryBlockStart = tmMainGd.indexOf('elif b_type == "q_retry":');
const tmRetryBlockEnd = tmMainGd.indexOf('else:', tmRetryBlockStart);
const tmRetryBlock = tmMainGd.slice(tmRetryBlockStart, tmRetryBlockEnd);
assert.ok(
  tmRetryBlockStart > -1 &&
    !tmRetryBlock.includes('retry_pair.get("correct"') &&
    tmRetryBlock.includes('KampaiBridge.push_toast(') &&
    tmRetryBlock.includes('"info", ""'),
  'thai-mario-vocab/scripts/main.gd q_retry toast must be non-spoiling (info tone, no answer text, empty speak_word)'
);
const tmFlashStart = tmMainGd.indexOf('func _on_flash_requested(');
const tmFlashBlock = tmMainGd.slice(tmFlashStart, tmMainGd.indexOf('func _on_toast_duck_audio(', tmFlashStart));
assert.ok(
  tmMainGd.includes('_flash_border: Panel') &&
    tmMainGd.includes('StyleBoxFlat.new()') &&
    tmFlashStart > -1 &&
    tmFlashBlock.includes('_flash_border.visible = true') &&
    tmFlashBlock.includes('0.40'),
  'thai-mario-vocab/scripts/main.gd degraded flash must use border-only Panel/StyleBoxFlat at 0.40 alpha'
);

const tmPlayerGd = readFileSync('godot-projects/thai-mario-vocab/scripts/player.gd', 'utf8');
for (const token of ['COYOTE_TICKS', 'BUFFER_TICKS', 'KampaiJuice.pop', 'KampaiJuice.reduce_flash', '0.72']) {
  assert.ok(
    tmPlayerGd.includes(token),
    `godot-projects/thai-mario-vocab/scripts/player.gd missing ${token}`
  );
}
assert.match(tmPlayerGd, /dust|Dust/, 'thai-mario-vocab/scripts/player.gd must trigger landing dust feedback');

// 8. Phase 5 cross-subject Godot 4.4.1 flagship contracts (awaiting local Godot 4.4.1 .pck export)
const PHASE5_FLAGSHIPS = [
  { slug: 'word-dungeon-quest', subject: 'english' },
  { slug: 'eco-tower-defense', subject: 'science' },
  { slug: 'cyber-bot-factory', subject: 'tech' },
  { slug: 'siam-voyage-chronicle', subject: 'social' },
];

for (const { slug, subject } of PHASE5_FLAGSHIPS) {
  const godotDir = `godot-projects/${slug}`;
  const webDir = `public/games/${subject}/${slug}`;

  for (const rel of [
    `${godotDir}/project.godot`,
    `${godotDir}/export_presets.cfg`,
    `${godotDir}/default_bus_layout.tres`,
    `${godotDir}/scenes/main.tscn`,
    `${godotDir}/tests/test_runner.gd`,
    `${godotDir}/autoload/kampai_audio.gd`,
    `${godotDir}/autoload/kampai_juice.gd`,
    `${godotDir}/autoload/kampai_bridge.gd`,
    `${godotDir}/autoload/game_state.gd`,
    `${webDir}/index.html`,
    `${webDir}/game.js`,
    `${webDir}/cover.svg`,
  ]) {
    assert.ok(existsSync(rel), `missing required Phase 5 file: ${rel}`);
  }

  const p5Project = readFileSync(`${godotDir}/project.godot`, 'utf8');
  assert.match(
    p5Project,
    /KampaiJuice="\*res:\/\/autoload\/kampai_juice\.gd"/,
    `${godotDir}/project.godot must register KampaiJuice autoload`
  );
  assert.match(
    p5Project,
    /KampaiBridge="\*res:\/\/autoload\/kampai_bridge\.gd"/,
    `${godotDir}/project.godot must register KampaiBridge autoload`
  );
  assert.ok(
    p5Project.indexOf('KampaiJuice=') < p5Project.indexOf('KampaiBridge='),
    `${godotDir}/project.godot must register KampaiJuice before KampaiBridge`
  );

  const p5Audio = readFileSync(`${godotDir}/autoload/kampai_audio.gd`, 'utf8');
  assert.ok(
    p5Audio.includes('_bgm_player.process_mode = Node.PROCESS_MODE_PAUSABLE'),
    `${godotDir}/autoload/kampai_audio.gd must set _bgm_player.process_mode = Node.PROCESS_MODE_PAUSABLE`
  );
  assert.ok(
    p5Audio.includes('func _maybe_resume_bgm()') &&
      p5Audio.includes('_maybe_resume_bgm()'),
    `${godotDir}/autoload/kampai_audio.gd must implement and call _maybe_resume_bgm()`
  );

  const p5Gs = readFileSync(`${godotDir}/autoload/game_state.gd`, 'utf8');
  assert.ok(
    p5Gs.includes('0x7FFFFFFF'),
    `${godotDir}/autoload/game_state.gd must mask RNG seed to positive 32-bit (0x7FFFFFFF)`
  );
  assert.ok(
    p5Gs.includes('mistake_queue') &&
      (p5Gs.includes('"online"') || p5Gs.includes("'online'")),
    `${godotDir}/autoload/game_state.gd must maintain mistake_queue and disable re-queue in online mode`
  );

  const p5Html = readFileSync(`${webDir}/index.html`, 'utf8');
  assert.ok(
    p5Html.includes('/games/godot-runtime/kampai-godot-loader.js'),
    `${webDir}/index.html must load /games/godot-runtime/kampai-godot-loader.js`
  );
  for (const id of ['vol-bgm', 'vol-sfx', 'chk-reduce-shake', 'chk-reduce-flash']) {
    assert.ok(
      p5Html.includes(`id="${id}"`),
      `${webDir}/index.html must expose #${id}`
    );
  }

  const p5Js = readFileSync(`${webDir}/game.js`, 'utf8');
  assert.match(p5Js, /KampaiGodot\.boot\s*\(/, `${webDir}/game.js must call KampaiGodot.boot(...)`);
  const bootStart = p5Js.indexOf('KampaiGodot.boot(');
  const bootBlock = p5Js.slice(bootStart, p5Js.indexOf('});', bootStart));
  assert.ok(
    bootStart > -1 && /autoPause\s*:\s*false/.test(bootBlock),
    `${webDir}/game.js must pass autoPause: false to KampaiGodot.boot`
  );
  assert.match(p5Js, /vs\.leave\s*\(/, `${webDir}/game.js must call vs.leave() for online room cleanup`);

  const p5Cover = readFileSync(`${webDir}/cover.svg`, 'utf8');
  assert.match(
    p5Cover,
    /viewBox=["']0 0 1280 720["']/,
    `${webDir}/cover.svg must use 1280x720 viewBox`
  );

  const walkNoWasm = (dir) => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, ent.name);
      if (ent.isDirectory()) walkNoWasm(full);
      else assert.ok(!ent.name.endsWith('.wasm'), `duplicate .wasm binary disallowed: ${full}`);
    }
  };
  walkNoWasm(webDir);

  // Zero gs.get("UPPER_CASE_CONST") calls across all .gd files in each Phase 5 project
  const walkGdNoConstGet = (dir) => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, ent.name);
      if (ent.isDirectory()) walkGdNoConstGet(full);
      else if (ent.name.endsWith('.gd')) {
        const src = readFileSync(full, 'utf8');
        const badConstGet = src.match(/\.get\(\s*"[A-Z][A-Z0-9_]*"\s*\)/);
        assert.equal(
          badConstGet,
          null,
          `${full} must use direct autoload constants instead of ${badConstGet ? badConstGet[0] : ''}`
        );
      }
    }
  };
  walkGdNoConstGet(godotDir);

  // Offline-safe CSS/HTML (no external Google Fonts stalls on school Wi-Fi)
  const p5CssPath = `${webDir}/style.css`;
  if (existsSync(p5CssPath)) {
    const p5Css = readFileSync(p5CssPath, 'utf8');
    assert.doesNotMatch(p5Css, /fonts\.googleapis\.com/i, `${p5CssPath} must not @import external Google Fonts`);
  }
  assert.doesNotMatch(p5Html, /fonts\.googleapis\.com/i, `${webDir}/index.html must not load external Google Fonts`);

  // All 4 test_runner.gd files must assert juice load order & loss-path round_finished(false)
  const p5Runner = readFileSync(`${godotDir}/tests/test_runner.gd`, 'utf8');
  assert.ok(
    p5Runner.includes('juice.get_index() < bridge.get_index()'),
    `${godotDir}/tests/test_runner.gd must verify KampaiJuice loads before KampaiBridge`
  );
  assert.ok(
    p5Runner.includes('round_finished'),
    `${godotDir}/tests/test_runner.gd must assert loss-path round_finished(false) emission`
  );
}

// 9. Phase 5B final review regression assertions
for (const { slug, subject, hitFn } of [
  { slug: 'cyber-bot-factory', subject: 'tech', hitFn: 'apply_hazard_hit' },
  { slug: 'siam-voyage-chronicle', subject: 'social', hitFn: 'apply_storm_hit' },
]) {
  const gs = readFileSync(`godot-projects/${slug}/autoload/game_state.gd`, 'utf8');
  assert.ok(gs.includes('_round_finished_emitted'), `${slug}/game_state.gd must guard single round_finished emission`);
  assert.ok(gs.includes('func _emit_round_finished('), `${slug}/game_state.gd must share _emit_round_finished helper`);
  const submitStart = gs.indexOf('func submit_answer(');
  const hitStart = gs.indexOf(`func ${hitFn}(`);
  const awardOrAdvStart = gs.indexOf('func ', hitStart + 10);
  const submitBlock = gs.slice(submitStart, hitStart);
  const hitBlock = gs.slice(hitStart, awardOrAdvStart);
  assert.ok(submitBlock.includes('_emit_round_finished(false)'), `${slug}/game_state.gd submit_answer must emit round_finished(false) on depletion`);
  assert.ok(hitBlock.includes('_emit_round_finished(false)'), `${slug}/game_state.gd ${hitFn} must emit round_finished(false) on depletion`);

  const main = readFileSync(`godot-projects/${slug}/scripts/main.gd`, 'utf8');
  assert.ok(!main.includes('_world.position'), `${slug}/scripts/main.gd must shake self.position, not empty _world`);
  assert.match(main, /position\s*=\s*juice\.call\("sample_camera_offset"/, `${slug}/scripts/main.gd must apply camera offset to self.position`);
  assert.ok(main.includes('_flash_border = Panel.new()') && main.includes('layer.add_child(_flash_border)'), `${slug}/scripts/main.gd must mount degraded _flash_border Panel on HUDLayer`);
  assert.ok(main.includes('_status_lbl.position = Vector2(24, 92)'), `${slug}/scripts/main.gd must offset _status_lbl to clear #player-chip`);

  const webJs = readFileSync(`public/games/${subject}/${slug}/game.js`, 'utf8');
  assert.match(webJs, /tone\s*!==\s*'info'[\s\S]{0,90}fxFlash/, `${subject}/${slug}/game.js must guard fxFlash with tone !== 'info'`);
}

const etdMain = readFileSync('godot-projects/eco-tower-defense/scripts/main.gd', 'utf8');
assert.ok(!etdMain.includes('target_idx'), 'eco-tower-defense/scripts/main.gd must use monotonic target_id instead of target_idx');
assert.ok(etdMain.includes('"target_id"') && etdMain.includes('_find_enemy_index_by_id'), 'eco-tower-defense/scripts/main.gd must track projectiles by enemy id');
assert.ok(etdMain.includes('spend_eco_energy') && etdMain.includes('get_tower_cost'), 'eco-tower-defense/scripts/main.gd must spend eco_energy via get_tower_cost');
const etdWrongStart = etdMain.indexOf('func _on_choice_pressed(');
const etdWrongElse = etdMain.indexOf('\telse:', etdWrongStart);
const etdWrongBlock = etdMain.slice(etdWrongElse, etdMain.indexOf('\t_sync_hud(true)', etdWrongElse));
assert.ok(
  etdWrongElse > -1 &&
    etdWrongBlock.includes('quiz_open = false') &&
    etdWrongBlock.includes('ui_panel.visible = false') &&
    etdWrongBlock.includes('quiz_target_pad = -1'),
  'eco-tower-defense/scripts/main.gd wrong-answer branch must close ui_panel and reset quiz_target_pad'
);

const wdqMain = readFileSync('godot-projects/word-dungeon-quest/scripts/main.gd', 'utf8');
const wdqChoiceStart = wdqMain.indexOf('func _on_choice_pressed(');
const wdqWrongElse = wdqMain.indexOf('\telse:', wdqChoiceStart);
const wdqWrongBlock = wdqMain.slice(wdqWrongElse, wdqMain.indexOf('\t_sync_hud(true)', wdqWrongElse));
assert.ok(
  wdqWrongElse > -1 &&
    wdqWrongBlock.includes('quiz_open = false') &&
    wdqWrongBlock.includes('ui_panel.visible = false') &&
    wdqWrongBlock.includes('draw_next_question'),
  'word-dungeon-quest/scripts/main.gd wrong-answer branch must close quiz panel and advance question'
);
assert.ok(
  wdqMain.includes('ui_interact_hint.visible = false') && wdqMain.includes('ui_interact_hint.visible = not quiz_open'),
  'word-dungeon-quest/scripts/main.gd must hide ui_interact_hint while quiz_open == true'
);

const stripSqlComments = (raw) =>
  raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--[^\r\n]*/g, '');
const mig632 = readFileSync('supabase/migrations/632_seed_phase5a_godot_flagships.sql', 'utf8');
const mig633 = readFileSync('supabase/migrations/633_seed_phase5b_godot_flagships.sql', 'utf8');
for (const [name, rawSql, expectedSubjects] of [
  ['632', mig632, ["'ภาษาอังกฤษ'", "'วิทยาศาสตร์'"]],
  ['633', mig633, ["'เทคโนโลยี'", "'สังคมศึกษา'"]],
]) {
  const sql = stripSqlComments(rawSql);
  const sqlNoStrings = sql.replace(/'(?:''|[^'])*'/g, "''");
  assert.ok(sql.includes('IF v_staff_id IS NULL THEN RETURN; END IF;'), `migration ${name} must return safely when staff table is empty`);
  assert.ok(sql.includes('IF v_cat_games IS NULL THEN RETURN; END IF;'), `migration ${name} must return safely when games category is missing`);
  assert.doesNotMatch(sqlNoStrings, /RAISE EXCEPTION/i, `migration ${name} must not RAISE EXCEPTION on empty DB`);
  assert.equal((sqlNoStrings.match(/is_published\s*=\s*false/gi) || []).length, 2, `migration ${name} must set is_published = false for both seeded flagships`);
  assert.doesNotMatch(sqlNoStrings, /is_published\s*=\s*true/i, `migration ${name} must not publish before .pck export`);
  for (const subj of expectedSubjects) {
    assert.ok(sql.includes(subj), `migration ${name} must use canonical Thai subject ${subj}`);
  }
}
assert.doesNotMatch(mig633, /<\s*0\.5\s*MB/, 'migration 633 must not claim < 0.5 MB');
assert.ok(mig633.includes('เป้าหมายขนาด .pck <= 2 MB (รอ export ด้วย Godot 4.4.1)'), 'migration 633 must state <= 2 MB PCK target');

// 10. Shining Math Soul v1.0 standalone Godot 4.4.1 flagship contract
const smsProject = readFileSync('godot-projects/shining-math-soul/project.godot', 'utf8');
assert.ok(
  smsProject.indexOf('KampaiJuice=') < smsProject.indexOf('KampaiBridge='),
  'shining-math-soul/project.godot must register KampaiJuice before KampaiBridge'
);
const smsHtml = readFileSync('public/games/math/shining-math-soul/index.html', 'utf8');
for (const id of ['vol-bgm', 'vol-sfx', 'chk-reduce-shake', 'chk-reduce-flash', 'rival-strip', 'charge-btn', 'soul-btn']) {
  assert.ok(smsHtml.includes(`id="${id}"`), `shining-math-soul/index.html missing #${id}`);
}
assert.doesNotMatch(smsHtml, /fonts\.googleapis\.com/i, 'shining-math-soul/index.html must not load external Google Fonts');
const smsJs = readFileSync('public/games/math/shining-math-soul/game.js', 'utf8');
assert.match(smsJs, /autoPause\s*:\s*false/, 'shining-math-soul/game.js must pass autoPause: false');
assert.match(smsJs, /vs\.leave\s*\(/, 'shining-math-soul/game.js must call vs.leave()');

console.log(`✅ godot .pck budget, math-survivors v2, shining-math-soul v1, thai-mario-vocab v2 & 4 Phase 5 cross-subject contracts passed (${pcks.length} packs checked)`);
