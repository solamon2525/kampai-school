import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const p = (rel) => resolve(ROOT, rel);

const EXPECTED_WASM_SHA256 = 'E4A43DBAE28662B2A68F6136857A94DB6695430901515800B9883F6327CB7116';
const EXPECTED_JS_SHA256 = 'EDFDC2ADBA0D8E8E1D2338E00D1DCE59CDA0FFD800C03A0B1987DD22D483DAD4';
const EXPECTED_WORKLET_SHA256 = 'AEAC7D92D70EAD1CD09B4573EE43CD6660F85915852650DFC2A80C9DE94145AC';
const EXPECTED_POS_WORKLET_SHA256 = '0DB54BCA0B427F39F09B01B5F479DA672D5D765FB034D5AD84D7C12706F77A22';

const sha256 = (rel) =>
  createHash('sha256').update(readFileSync(p(rel))).digest('hex').toUpperCase();

// 1. Required files exist
assert.ok(existsSync(p('public/games/godot-runtime/godot44.wasm')), 'missing shared godot44.wasm');
assert.ok(existsSync(p('public/games/godot-runtime/godot44.js')), 'missing shared godot44.js');
assert.ok(existsSync(p('public/games/godot-runtime/godot44.audio.worklet.js')), 'missing shared godot44.audio.worklet.js');
assert.ok(existsSync(p('public/games/godot-runtime/godot44.audio.position.worklet.js')), 'missing shared godot44.audio.position.worklet.js');
assert.ok(existsSync(p('public/games/godot-runtime/kampai-godot-loader.js')), 'missing loader');
assert.ok(existsSync(p('godot-projects/_shared/kampai_bridge.gd')), 'missing shared bridge gd');
assert.ok(existsSync(p('godot-projects/_shared/kampai_juice.gd')), 'missing shared juice gd');
assert.ok(existsSync(p('godot-projects/_shared/kampai_audio.gd')), 'missing shared audio gd');
assert.ok(existsSync(p('scripts/export-godot-pck.mjs')), 'missing export-godot-pck.mjs');

// 2. Runtime binary parity
assert.equal(sha256('public/games/godot-runtime/godot44.wasm'), EXPECTED_WASM_SHA256);
assert.equal(sha256('public/games/godot-runtime/godot44.js'), EXPECTED_JS_SHA256);
assert.equal(sha256('public/games/godot-runtime/godot44.audio.worklet.js'), EXPECTED_WORKLET_SHA256);
assert.equal(sha256('public/games/godot-runtime/godot44.audio.position.worklet.js'), EXPECTED_POS_WORKLET_SHA256);

const loaderCode = readFileSync(p('public/games/godot-runtime/kampai-godot-loader.js'), 'utf8');
assert.ok(!/^\s*(import|export)\b/m.test(loaderCode), 'kampai-godot-loader.js must be a plain IIFE script');

function makeDom(url, html = '<!doctype html><html><body><div id="wrap"><canvas id="c"></canvas><div id="loading" class="hidden"><progress id="prog" max="100" value="0"></progress></div></div></body></html>') {
  const dom = new JSDOM(html, { url, runScripts: 'dangerously' });
  dom.window.eval(loaderCode);
  return dom;
}

// 3. Fast-skip in ?kampai_test=1 without ?godot_live=1
{
  const dom = makeDom('http://localhost/games/math/x/index.html?kampai_test=1');
  assert.equal(dom.window.KampaiGodot.RUNTIME_BASE, '/games/godot-runtime/godot44');
  const res = await dom.window.KampaiGodot.boot({
    canvas: dom.window.document.getElementById('c'),
    mainPack: 'godot/x.pck',
    onReady: () => { throw new Error('onReady must not fire when skippedForTest is true'); }
  });
  assert.equal(res.skippedForTest, true);
  assert.equal(dom.window.document.querySelectorAll('script[src*="godot44.js"]').length, 0);
}

// 4. ?kampai_test=1&godot_live=1 does NOT skip for test and checks WebGL2
{
  const dom = makeDom('http://localhost/games/math/x/index.html?kampai_test=1&godot_live=1');
  const canvas = dom.window.document.getElementById('c');
  let webglChecked = false;
  canvas.getContext = (type) => {
    if (type === 'webgl2') {
      webglChecked = true;
      return null;
    }
    return null;
  };
  let seenError = null;
  await assert.rejects(
    () =>
      dom.window.KampaiGodot.boot({
        canvas,
        mainPack: 'godot/x.pck',
        loadingEl: dom.window.document.getElementById('loading'),
        onError: (err) => {
          seenError = err;
        }
      }),
    /WebGL2/i
  );
  assert.equal(webglChecked, true, 'godot_live=1 must trigger WebGL2 capability check instead of skipping');
  assert.ok(seenError instanceof dom.window.Error, 'onError must receive Error when WebGL2 is unavailable');
  assert.equal(seenError.code, 'WEBGL2_UNAVAILABLE');
  const recovery = dom.window.document.querySelector('[role="alert"]');
  assert.ok(recovery, 'visible recovery UI with role="alert" must be rendered on WebGL2 failure');
  assert.ok(!recovery.classList.contains('hidden'), 'recovery UI must be visible');
  assert.match(recovery.textContent, /WebGL2/i);
}

// 5. ?kampai_test=1&godot_live=1 with WebGL2 + mocked Engine boots cleanly, caches script, reports progress, auto-pauses on visibilitychange
{
  const dom = makeDom('http://localhost/games/math/x/index.html?kampai_test=1&godot_live=1');
  const doc = dom.window.document;
  const canvas = doc.getElementById('c');
  const loadingEl = doc.getElementById('loading');
  const progressEl = doc.getElementById('prog');
  let engineConfigs = [];
  let startGameCalls = 0;

  canvas.getContext = (type) => (type === 'webgl2' ? {} : null);
  canvas.focus = () => {};

  const origAppend = doc.body.appendChild.bind(doc.body);
  doc.body.appendChild = (node) => {
    const out = origAppend(node);
    if (node.tagName === 'SCRIPT' && String(node.src).includes('/games/godot-runtime/godot44.js')) {
      dom.window.Engine = class MockEngine {
        constructor(cfg) {
          engineConfigs.push(cfg);
        }
        startGame(opts) {
          startGameCalls += 1;
          opts.onProgress?.(50, 100);
          opts.onProgress?.(100, 100);
          return Promise.resolve();
        }
      };
      queueMicrotask(() => node.onload?.());
    }
    return out;
  };

  const progressEvents = [];
  const bridge = dom.window.KampaiGodot.createBridgeState({ seed: 777, mode: 'coop_team', mapId: 'crystal_forest' });
  assert.equal(bridge.seed, 777);
  assert.equal(bridge.mode, 'coop_team');
  assert.equal(bridge.mapId, 'crystal_forest');
  assert.equal(bridge.paused, false);

  const [e1, e2] = await Promise.all([
    dom.window.KampaiGodot.boot({
      canvas,
      mainPack: 'godot/x.pck',
      loadingEl,
      progressEl,
      onProgress: (cur, tot) => progressEvents.push([cur, tot])
    }),
    dom.window.KampaiGodot.boot({
      canvas,
      mainPack: 'godot/x.pck',
      loadingEl,
      progressEl
    })
  ]);
  assert.equal(e1, e2, 'concurrent boot for same canvas/mainPack must reuse in-flight promise');
  assert.equal(doc.querySelectorAll('script[src*="/games/godot-runtime/godot44.js"]').length, 1, 'runtime script must load once');
  assert.equal(startGameCalls, 1);
  assert.equal(engineConfigs[0].executable, '/games/godot-runtime/godot44');
  assert.equal(engineConfigs[0].mainPack, 'godot/x.pck');
  assert.deepEqual(progressEvents, [[50, 100], [100, 100]]);
  assert.equal(Number(progressEl.value), 100);
  assert.ok(loadingEl.classList.contains('hidden'), 'loadingEl must hide after boot completes');

  // 5b. Cached boot still fires onReady for subsequent rounds
  let round2ReadyEngine = null;
  const e3 = await dom.window.KampaiGodot.boot({
    canvas,
    mainPack: 'godot/x.pck',
    loadingEl,
    progressEl,
    onReady: (eng) => { round2ReadyEngine = eng; }
  });
  assert.equal(e3, e1);
  assert.equal(round2ReadyEngine, e1, 'cached boot must invoke onReady with engine for subsequent rounds');

  // visibilitychange auto-pause hook
  Object.defineProperty(doc, 'hidden', { configurable: true, get: () => true });
  doc.dispatchEvent(new dom.window.Event('visibilitychange'));
  assert.equal(dom.window.KAMPAI_BRIDGE_IN.paused, true, 'visibilitychange hidden must auto-pause bridge state');
}

// 5c. Recovery UI "ลองใหม่" retry re-invokes onReady after both WebGL2 and load failures
{
  // WebGL2 failure -> user enables WebGL2 -> clicks "ลองใหม่" -> onReady fires with engine
  const dom = makeDom('http://localhost/games/math/x/index.html?kampai_test=1&godot_live=1');
  const doc = dom.window.document;
  const canvas = doc.getElementById('c');
  let webglAvailable = false;
  canvas.getContext = (type) => (type === 'webgl2' && webglAvailable ? {} : null);
  canvas.focus = () => {};
  const mockEngine = { started: true };
  dom.window.Engine = class MockRetryEngine {
    startGame() { return Promise.resolve(); }
  };
  let readyCalls = 0;
  let readyEngine = null;
  await assert.rejects(
    () =>
      dom.window.KampaiGodot.boot({
        canvas,
        mainPack: 'godot/retry-gl.pck',
        loadingEl: doc.getElementById('loading'),
        onReady: (eng) => {
          readyCalls += 1;
          readyEngine = eng;
        }
      }),
    /WebGL2/i
  );
  assert.equal(readyCalls, 0, 'onReady must not fire when WebGL2 check fails');
  const retryBtn = [...doc.querySelectorAll('[role="alert"] button')].find((b) => b.textContent === 'ลองใหม่');
  assert.ok(retryBtn, 'recovery UI must render "ลองใหม่" retry button');
  webglAvailable = true;
  retryBtn.click();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(readyCalls, 1, 'onReady must fire once after WebGL2 recovery retry succeeds');
  assert.ok(readyEngine instanceof dom.window.Engine);
  assert.equal(doc.querySelector('[role="alert"]'), null, 'recovery UI must clear on retry');
  assert.ok(mockEngine.started);
}

{
  // Load/startGame failure -> clicks "ลองใหม่" -> second attempt succeeds -> onReady fires
  const dom = makeDom('http://localhost/games/math/x/index.html?kampai_test=1&godot_live=1');
  const doc = dom.window.document;
  const canvas = doc.getElementById('c');
  canvas.getContext = (type) => (type === 'webgl2' ? {} : null);
  canvas.focus = () => {};
  let attempt = 0;
  dom.window.Engine = class MockFlakyEngine {
    startGame() {
      attempt += 1;
      if (attempt === 1) return Promise.reject(new Error('network blip'));
      return Promise.resolve();
    }
  };
  let readyCalls = 0;
  let readyEngine = null;
  await assert.rejects(
    () =>
      dom.window.KampaiGodot.boot({
        canvas,
        mainPack: 'godot/retry-load.pck',
        loadingEl: doc.getElementById('loading'),
        onReady: (eng) => {
          readyCalls += 1;
          readyEngine = eng;
        }
      }),
    /network blip/i
  );
  assert.equal(readyCalls, 0, 'onReady must not fire on failed boot');
  const retryBtn = [...doc.querySelectorAll('[role="alert"] button')].find((b) => b.textContent === 'ลองใหม่');
  assert.ok(retryBtn, 'recovery UI must render "ลองใหม่" retry button on load error');
  retryBtn.click();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(attempt, 2, 'retry must re-attempt engine.startGame()');
  assert.equal(readyCalls, 1, 'onReady must fire after load-failure recovery retry succeeds');
  assert.ok(readyEngine instanceof dom.window.Engine);
}

{
  // Both Godot games wire onReady through bootGodotEngine
  const mathGame = readFileSync(p('public/games/math/math-survivors/game.js'), 'utf8');
  assert.match(mathGame, /function bootGodotEngine\(onReady\)/, 'math-survivors must accept onReady in bootGodotEngine');
  assert.match(mathGame, /onReady:\s*onReady/, 'math-survivors must pass onReady to KampaiGodot.boot');
  const thaiGame = readFileSync(p('public/games/thai/thai-mario-vocab/game.js'), 'utf8');
  assert.match(thaiGame, /function bootGodotEngine\(onReady\)/, 'thai-mario-vocab must accept onReady in bootGodotEngine');
  assert.match(thaiGame, /onReady:\s*onReady/, 'thai-mario-vocab must pass onReady to KampaiGodot.boot');
}

// 6. createBridgeState syncs with KAMPAI.sound + KampaiJuice.settings and falls back safely standalone
{
  const dom = makeDom('http://localhost/games/math/x/index.html');
  dom.window.localStorage.setItem('mr_sfx', '0');
  dom.window.localStorage.setItem('mr_bgm', '1');
  dom.window.localStorage.setItem('mr_sfx_vol', '0.25');
  dom.window.localStorage.setItem('mr_bgm_vol', '0.4');
  dom.window.localStorage.setItem('kampai_reduce_shake', '0');
  dom.window.localStorage.setItem('kampai_reduce_flash', '0');
  dom.window.KAMPAI = {
    sound: {
      getSfxVolume: () => 0.35,
      getBgmVolume: () => 0.65
    }
  };
  dom.window.KampaiJuice = {
    settings: {
      get: () => ({ reduceShake: true, reduceFlash: true })
    }
  };

  const state = dom.window.KampaiGodot.createBridgeState({ seed: 42, mode: 'practice', extraFlag: 'ok' });
  assert.equal(state, dom.window.KAMPAI_BRIDGE_IN);
  assert.equal(state.sfxOn, false);
  assert.equal(state.bgmOn, true);
  assert.equal(state.sfxVol, 0.35, 'KAMPAI.sound.getSfxVolume should take precedence');
  assert.equal(state.bgmVol, 0.65, 'KAMPAI.sound.getBgmVolume should take precedence');
  assert.equal(state.reduceShake, true, 'KampaiJuice.settings.get().reduceShake should sync');
  assert.equal(state.reduceFlash, true, 'KampaiJuice.settings.get().reduceFlash should sync');
  assert.equal(state.seed, 42);
  assert.equal(state.mode, 'practice');
  assert.equal(state.extraFlag, 'ok');
  assert.equal(state.startSeq, 0);
  assert.equal(state.paused, false);
  assert.equal(dom.window.KAMPAI_GODOT_READY, false);
}

{
  // Standalone fallback with localStorage only (no KAMPAI / KampaiJuice)
  const dom = makeDom('http://localhost/games/math/x/index.html');
  dom.window.localStorage.setItem('mr_sfx', '1');
  dom.window.localStorage.setItem('mr_bgm', '0');
  dom.window.localStorage.setItem('mr_sfx_vol', '0.55');
  dom.window.localStorage.setItem('mr_bgm_vol', '0.2');
  dom.window.localStorage.setItem('kampai_reduce_shake', '1');
  dom.window.localStorage.setItem('kampai_reduce_flash', '1');
  const state = dom.window.KampaiGodot.createBridgeState({ seed: 99 });
  assert.equal(state.sfxOn, true);
  assert.equal(state.bgmOn, false);
  assert.equal(state.sfxVol, 0.55);
  assert.equal(state.bgmVol, 0.2);
  assert.equal(state.reduceShake, true);
  assert.equal(state.reduceFlash, true);
  assert.equal(state.seed, 99);
}

{
  // Standalone fallback when localStorage throws
  const dom = makeDom('http://localhost/games/math/x/index.html');
  Object.defineProperty(dom.window, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('storage blocked');
    }
  });
  const state = dom.window.KampaiGodot.createBridgeState({ mode: 'normal' });
  assert.equal(state.sfxOn, true);
  assert.equal(state.bgmOn, true);
  assert.equal(state.sfxVol, 1.0);
  assert.equal(state.bgmVol, 0.8);
  assert.equal(state.reduceShake, false);
  assert.equal(state.reduceFlash, false);
}

// 7. Vercel immutable cache headers for godot44.wasm and godot44.js ONLY (NOT kampai-godot-loader.js)
{
  const vercel = JSON.parse(readFileSync(p('vercel.json'), 'utf8'));
  const getCacheControl = (source) => {
    const rule = vercel.headers.find((h) => h.source === source);
    if (!rule) return null;
    const hdr = rule.headers.find((x) => x.key.toLowerCase() === 'cache-control');
    return hdr ? hdr.value : null;
  };
  assert.equal(
    getCacheControl('/games/godot-runtime/godot44.wasm'),
    'public, max-age=31536000, immutable',
    'missing exact immutable cache header for godot44.wasm'
  );
  assert.equal(
    getCacheControl('/games/godot-runtime/godot44.js'),
    'public, max-age=31536000, immutable',
    'missing exact immutable cache header for godot44.js'
  );
  const loaderImmutable = vercel.headers.some((h) => {
    const cc = h.headers.find((x) => x.key.toLowerCase() === 'cache-control')?.value || '';
    if (!cc.includes('immutable')) return false;
    return h.source.includes('kampai-godot-loader') || h.source.includes('godot-runtime/(') || h.source === '/games/godot-runtime/(.*)';
  });
  assert.equal(loaderImmutable, false, 'kampai-godot-loader.js must NOT be marked immutable');
}

// 8. Shared GDScript contract checks
{
  const bridgeGd = readFileSync(p('godot-projects/_shared/kampai_bridge.gd'), 'utf8');
  for (const token of [
    'signal external_start_requested',
    'signal external_pause_changed',
    'signal external_versus_opponents',
    'onHud',
    'onScoreReport',
    'onToast',
    'onRoundEnd',
    'sfxOn',
    'bgmOn',
    'sfxVol',
    'bgmVol',
    'reduceShake',
    'reduceFlash',
    'paused',
    'startSeq',
    'seed',
    'mode'
  ]) {
    assert.ok(bridgeGd.includes(token), `kampai_bridge.gd missing ${token}`);
  }

  const juiceGd = readFileSync(p('godot-projects/_shared/kampai_juice.gd'), 'utf8');
  for (const token of [
    'func add_trauma',
    'func hit_stop',
    'func pop',
    'func feedback',
    'func sample_camera_offset',
    'create_timer',
    '_hit_stop_id',
    'TRANS_BACK',
    'EASE_OUT',
    'reduce_shake',
    'reduce_flash'
  ]) {
    assert.ok(juiceGd.includes(token), `kampai_juice.gd missing ${token}`);
  }

  const audioGd = readFileSync(p('godot-projects/_shared/kampai_audio.gd'), 'utf8');
  for (const token of ['Master', 'SFX', 'BGM', 'sync_from_bridge', 'play_varied', 'set_bus_mute']) {
    assert.ok(audioGd.includes(token), `kampai_audio.gd missing ${token}`);
  }

  // Fix Round 1 regression assertions
  // 1) kampai_juice.gd: duration guard must precede _hit_stop_id += 1, and slow must check is_finite before clampf
  const hitStopBody = juiceGd.slice(juiceGd.indexOf('func hit_stop('));
  const durGuardIdx = hitStopBody.indexOf('if not is_finite(duration) or duration <= 0.0:');
  const hitStopIncIdx = hitStopBody.indexOf('_hit_stop_id += 1');
  assert.ok(durGuardIdx > -1 && hitStopIncIdx > -1, 'hit_stop must include duration guard and _hit_stop_id increment');
  assert.ok(durGuardIdx < hitStopIncIdx, 'duration validity guard must appear BEFORE _hit_stop_id += 1');
  assert.match(hitStopBody, /clampf\(slow,\s*0\.01,\s*1\.0\)\s+if\s+is_finite\(slow\)|if\s+is_finite\(slow\)[\s\S]{0,80}clampf\(slow/, 'is_finite(slow) must be guarded alongside clampf');

  // 2) kampai_bridge.gd: _last_raw_json short-circuits unchanged JSON before JSON.parse_string / apply_bridge_in
  const bridgeProcessBody = bridgeGd.slice(bridgeGd.indexOf('func _process('), bridgeGd.indexOf('func apply_bridge_in('));
  const rawCheckIdx = bridgeProcessBody.indexOf('raw_str == _last_raw_json');
  const parseIdx = bridgeProcessBody.indexOf('JSON.parse_string(');
  const applyIdx = bridgeProcessBody.indexOf('apply_bridge_in(');
  assert.ok(bridgeGd.includes('var _last_raw_json: String = ""'), 'kampai_bridge.gd must declare _last_raw_json cache');
  assert.ok(rawCheckIdx > -1 && parseIdx > -1 && applyIdx > -1, '_process must compare raw_str == _last_raw_json before parsing/applying');
  assert.ok(rawCheckIdx < parseIdx && rawCheckIdx < applyIdx, '_last_raw_json check must short-circuit BEFORE JSON.parse_string and apply_bridge_in');

  // 3) kampai_audio.gd: sync_from_bridge skips per-setter bus updates and calls apply_all_buses() once
  const syncBody = audioGd.slice(audioGd.indexOf('func sync_from_bridge('), audioGd.indexOf('func _apply_bus_candidates('));
  assert.ok(audioGd.includes('var _batching_bus_sync: bool = false'), 'kampai_audio.gd must declare _batching_bus_sync');
  assert.match(audioGd, /func _apply_bus_candidates\([^)]*\)\s*->\s*void:\s*if _batching_bus_sync:\s*return/, '_apply_bus_candidates must short-circuit while batching');
  const batchOnIdx = syncBody.indexOf('_batching_bus_sync = true');
  const batchOffIdx = syncBody.indexOf('_batching_bus_sync = false');
  const applyAllMatches = syncBody.match(/apply_all_buses\(\)/g) || [];
  const applyAllIdx = syncBody.indexOf('apply_all_buses()');
  assert.ok(batchOnIdx > -1 && batchOffIdx > batchOnIdx, 'sync_from_bridge must wrap property updates with _batching_bus_sync');
  assert.equal(applyAllMatches.length, 1, 'sync_from_bridge must call apply_all_buses() exactly once');
  assert.ok(batchOffIdx < applyAllIdx, '_batching_bus_sync must reset before apply_all_buses()');

  // Final Review Fix Wave regression assertions
  // 4) kampai_bridge.gd: null-safe typed getters + is_finite + explicit null fallback for opponents/versusOpponents
  for (const helper of ['func _get_bool(', 'func _get_float(', 'func _get_int(', 'func _get_str(']) {
    assert.ok(bridgeGd.includes(helper), `kampai_bridge.gd missing ${helper}`);
  }
  const bridgeFloatHelper = bridgeGd.slice(bridgeGd.indexOf('func _get_float('), bridgeGd.indexOf('func _get_int('));
  assert.match(bridgeFloatHelper, /d\.has\(key\)\s+and\s+d\[key\]\s*!=\s*null/, 'kampai_bridge._get_float must guard has + != null');
  assert.match(bridgeFloatHelper, /is_finite\(/, 'kampai_bridge._get_float must guard is_finite');
  const bridgeApplyBody = bridgeGd.slice(bridgeGd.indexOf('func apply_bridge_in('), bridgeGd.indexOf('func emit_web('));
  assert.ok(!bridgeApplyBody.includes('d.get('), 'apply_bridge_in must not call raw d.get() (explicit JSON null bypasses default)');
  assert.match(bridgeApplyBody, /d\.has\("opponents"\)\s+and\s+d\["opponents"\]\s*!=\s*null/, 'opponents must guard explicit null');
  assert.match(bridgeApplyBody, /elif\s+d\.has\("versusOpponents"\)\s+and\s+d\["versusOpponents"\]\s*!=\s*null/, 'versusOpponents fallback must run when opponents is null');

  // 5) kampai_audio.gd: null-safe typed getters + is_finite in sync_from_bridge
  for (const helper of ['func _get_bool(', 'func _get_float(']) {
    assert.ok(audioGd.includes(helper), `kampai_audio.gd missing ${helper}`);
  }
  const audioFloatHelper = audioGd.slice(audioGd.indexOf('func _get_float('), audioGd.indexOf('func sync_from_bridge('));
  assert.match(audioFloatHelper, /d\.has\(key\)\s+and\s+d\[key\]\s*!=\s*null/, 'kampai_audio._get_float must guard has + != null');
  assert.match(audioFloatHelper, /is_finite\(/, 'kampai_audio._get_float must guard is_finite');
  assert.ok(!syncBody.includes('state.get('), 'sync_from_bridge must not call raw state.get() (explicit JSON null bypasses default)');

  // 6) kampai_juice.gd: pop() guards node.is_inside_tree() before kill/create_tween and null-checks tw
  const popBody = juiceGd.slice(juiceGd.indexOf('func pop('), juiceGd.indexOf('func request_flash('));
  const insideTreeIdx = popBody.indexOf('node.is_inside_tree()');
  const createTweenIdx = popBody.indexOf('node.create_tween()');
  const killIdx = popBody.indexOf('.kill()');
  assert.ok(insideTreeIdx > -1, 'pop() must check node.is_inside_tree()');
  assert.ok(insideTreeIdx < killIdx && insideTreeIdx < createTweenIdx, 'is_inside_tree() check must precede tween kill and create_tween()');
  assert.match(popBody, /if\s+tw\s*==\s*null:\s*return/, 'pop() must null-check create_tween() result');
}

// 9. export-godot-pck.mjs CLI checks
{
  const helpRun = spawnSync(process.execPath, [p('scripts/export-godot-pck.mjs'), '--help'], {
    encoding: 'utf8'
  });
  assert.equal(helpRun.status, 0, `--help must exit 0, got ${helpRun.status}: ${helpRun.stderr}`);
  assert.match(helpRun.stdout, /--project/);
  assert.match(helpRun.stdout, /--out/);
  assert.match(helpRun.stdout, /--preset/);
  assert.match(helpRun.stdout, /--check-only/);

  const missingRun = spawnSync(
    process.execPath,
    [p('scripts/export-godot-pck.mjs'), '--check-only'],
    {
      encoding: 'utf8',
      env: { ...process.env, GODOT_BIN: p('__nonexistent__/godot-4.4.1-missing.exe') }
    }
  );
  assert.notEqual(missingRun.status, 0, '--check-only with nonexistent GODOT_BIN must exit non-zero');
  const combined = `${missingRun.stdout}\n${missingRun.stderr}`;
  assert.match(combined, /Godot 4\.4\.1/i, 'missing Godot fallback must print manual Godot 4.4.1 instructions');
  assert.match(combined, /Export/i, 'missing Godot fallback must explain manual Editor export steps');
}

console.log('✅ godot shared runtime tests passed');
