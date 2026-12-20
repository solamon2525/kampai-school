import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { JSDOM } from 'jsdom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const phaserPath = resolve(ROOT, 'public/games/vendor/phaser.min.js');
const versionPath = resolve(ROOT, 'public/games/vendor/VERSION.json');
const bridgePath = resolve(ROOT, 'public/games/kampai-phaser.js');
const juicePath = resolve(ROOT, 'public/games/kampai-juice.js');
const vercelPath = resolve(ROOT, 'vercel.json');

// 1. Vendored Phaser 3.88.2 binary & VERSION.json integrity
assert.ok(existsSync(phaserPath), 'missing vendored phaser.min.js');
assert.ok(existsSync(versionPath), 'missing vendor VERSION.json');

const phaserBuf = readFileSync(phaserPath);
const phaserSrc = phaserBuf.toString('utf8');
const vendorMeta = JSON.parse(readFileSync(versionPath, 'utf8'));
const actualSha256 = createHash('sha256').update(phaserBuf).digest('hex').toUpperCase();
const gzipBytes = gzipSync(phaserBuf).length;

assert.equal(vendorMeta.phaser, '3.88.2', 'VERSION.json must pin phaser 3.88.2');
assert.equal(vendorMeta.file, 'phaser.min.js', 'VERSION.json file must be phaser.min.js');
assert.equal(vendorMeta.sha256, actualSha256, 'VERSION.json sha256 must match phaser.min.js');
assert.equal(vendorMeta.bytes, phaserBuf.length, 'VERSION.json bytes must match raw byte length');
assert.ok(typeof vendorMeta.source === 'string' && vendorMeta.source.includes('3.88.2'), 'VERSION.json source must record 3.88.2 origin');
assert.ok(phaserSrc.includes('3.88.2'), 'phaser.min.js must contain version string 3.88.2');
const licensePath = resolve(ROOT, 'public/games/vendor/PHASER-LICENSE.md');
assert.ok(existsSync(licensePath), 'missing vendor PHASER-LICENSE.md');
const licenseText = readFileSync(licensePath, 'utf8');
assert.ok(licenseText.includes('The MIT License (MIT)'), 'PHASER-LICENSE.md must contain MIT license');
assert.ok(licenseText.includes('Richard Davey, Phaser Studio Inc.'), 'PHASER-LICENSE.md must preserve copyright notice');
assert.equal(vendorMeta.licenseFile, 'PHASER-LICENSE.md', 'VERSION.json must reference PHASER-LICENSE.md');
assert.ok(phaserBuf.length > 900_000 && phaserBuf.length < 1_800_000, `unexpected raw phaser.min.js size: ${phaserBuf.length}`);
assert.ok(gzipBytes > 200_000 && gzipBytes < 600_000, `unexpected gzip phaser.min.js size: ${gzipBytes}`);

// 2. vercel.json immutable cache header for /games/vendor/(.*)
const vercelCfg = JSON.parse(readFileSync(vercelPath, 'utf8'));
assert.ok(Array.isArray(vercelCfg.headers), 'vercel.json must define headers array');
const vendorHeader = vercelCfg.headers.find((h) => h.source === '/games/vendor/(.*)');
assert.ok(vendorHeader, 'vercel.json must define /games/vendor/(.*) header rule');
const vendorCache = vendorHeader.headers?.find((h) => h.key.toLowerCase() === 'cache-control');
assert.equal(vendorCache?.value, 'public, max-age=31536000, immutable');
assert.ok(vercelCfg.headers.some((h) => h.source === '/assets/(.*)'), 'existing /assets/(.*) header must remain');
assert.ok(vercelCfg.headers.some((h) => h.source === '/games/godot-runtime/godot44.wasm'), 'existing godot wasm header must remain');
assert.ok(vercelCfg.headers.some((h) => h.source === '/games/godot-runtime/godot44.js'), 'existing godot js header must remain');
assert.ok(vercelCfg.headers.some((h) => h.source === '/games/(.*)'), 'existing /games/(.*) header must remain');

// 3. Plain IIFE script contract (zero ES import/export)
const bridgeSrc = readFileSync(bridgePath, 'utf8');
assert.ok(!/^\s*(import|export)\b/m.test(bridgeSrc), 'kampai-phaser.js must not contain ES import/export');

// 4. JSDOM headless stub & config creation (without window.Phaser)
function createDom({ withPhaser = false, webgl = false, userAgent = undefined, with2dCanvas = false } = {}) {
  const dom = new JSDOM('<!doctype html><html><body><div id="game"></div></body></html>', {
    url: 'http://localhost/',
    runScripts: 'dangerously',
  });
  if (userAgent) {
    Object.defineProperty(dom.window.navigator, 'userAgent', {
      configurable: true,
      get: () => userAgent,
    });
  }
  let fakeNow = 1000;
  dom.window.performance.now = () => fakeNow;
  dom.window.matchMedia = (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });

  if (withPhaser) {
    dom.window.Phaser = {
      AUTO: 0,
      CANVAS: 1,
      WEBGL: 2,
      Scale: {
        FIT: 3,
        CENTER_BOTH: 1,
      },
    };
  }

  const origCreateElement = dom.window.document.createElement.bind(dom.window.document);
  dom.window.document.createElement = (tag, opts) => {
    const el = origCreateElement(tag, opts);
    if (String(tag).toLowerCase() === 'canvas') {
      el.getContext = (type) => {
        if ((type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') && webgl) return {};
        if (type === '2d' && with2dCanvas) return {};
        return null;
      };
    }
    return el;
  };

  dom.window.eval(readFileSync(juicePath, 'utf8'));
  dom.window.eval(bridgeSrc);
  return { dom, KP: dom.window.KampaiPhaser, J: dom.window.KampaiJuice, setNow: (ms) => { fakeNow = ms; } };
}

{
  const { KP } = createDom();
  assert.equal(KP.version, '2.0.0');
  assert.equal(KP.isHeadlessStub(), true);

  const cfg = KP.createConfig({ parent: 'game', width: 1280, height: 720, scene: [] });
  assert.equal(cfg.parent, 'game');
  assert.equal(cfg.width, 1280);
  assert.equal(cfg.height, 720);
  assert.equal(cfg.scene.length, 0);
  assert.equal(cfg.scale.width, 1280);
  assert.equal(cfg.scale.height, 720);
  assert.ok(cfg.scale.mode !== undefined, 'scale.mode must be defined');
  assert.ok(cfg.scale.autoCenter !== undefined, 'scale.autoCenter must be defined');
  assert.equal(cfg.physics.default, 'arcade');
  assert.equal(cfg.physics.arcade.fps, 60);
  assert.equal(cfg.physics.arcade.fixedStep, true);
  assert.deepEqual({ ...cfg.physics.arcade.gravity }, { y: 0 });
  assert.deepEqual({ ...cfg.fps }, { limit: 60, smoothStep: true });

  // Non-arcade physics config must not inject arcade defaults; fps merges caller overrides
  const matterCfg = KP.createConfig({
    parent: 'game',
    width: 800,
    height: 600,
    physics: { default: 'matter', matter: { debug: true } },
    fps: { target: 30 },
    scene: [],
  });
  assert.equal(matterCfg.physics.default, 'matter');
  assert.equal(matterCfg.physics.arcade, undefined, 'must not inject arcade when default physics is matter');
  assert.equal(matterCfg.physics.matter.debug, true);
  assert.deepEqual({ ...matterCfg.fps }, { limit: 60, smoothStep: true, target: 30 });
}

// 5. Real-browser-like environment detection & createConfig Phaser constants/merge
{
  const { KP: jsdomWithPhaser } = createDom({ withPhaser: true, webgl: true, with2dCanvas: true });
  assert.equal(jsdomWithPhaser.isHeadlessStub(), true, 'JSDOM userAgent must still report headless stub even when Phaser mock exists');

  const { KP: browserNoWebgl } = createDom({
    withPhaser: true,
    webgl: false,
    with2dCanvas: true,
    userAgent: 'Mozilla/5.0 Chromium/131.0',
  });
  assert.equal(browserNoWebgl.isHeadlessStub(), false);
  const cfgCanvas = browserNoWebgl.createConfig({
    parent: 'game',
    width: 960,
    height: 540,
    backgroundColor: '#1e293b',
    physics: { arcade: { gravity: { x: 0, y: 800 }, debug: true } },
    scene: ['Boot'],
  });
  assert.equal(cfgCanvas.type, 1, 'should fall back to Phaser.CANVAS when WebGL unavailable');
  assert.equal(cfgCanvas.scale.mode, 3, 'should use Phaser.Scale.FIT');
  assert.equal(cfgCanvas.scale.autoCenter, 1, 'should use Phaser.Scale.CENTER_BOTH');
  assert.equal(cfgCanvas.backgroundColor, '#1e293b');
  assert.equal(cfgCanvas.physics.default, 'arcade');
  assert.equal(cfgCanvas.physics.arcade.fps, 60);
  assert.equal(cfgCanvas.physics.arcade.fixedStep, true);
  assert.deepEqual({ ...cfgCanvas.physics.arcade.gravity }, { x: 0, y: 800 });
  assert.equal(cfgCanvas.physics.arcade.debug, true);

  const { KP: browserWebgl } = createDom({
    withPhaser: true,
    webgl: true,
    with2dCanvas: true,
    userAgent: 'Mozilla/5.0 Chromium/131.0',
  });
  assert.equal(browserWebgl.isHeadlessStub(), false);
  const cfgAuto = browserWebgl.createConfig({ parent: 'game', width: 1280, height: 720, scene: [] });
  assert.equal(cfgAuto.type, 0, 'should select Phaser.AUTO when WebGL is available');

  const { KP: noCanvas2d } = createDom({
    withPhaser: true,
    webgl: false,
    with2dCanvas: false,
    userAgent: 'Mozilla/5.0 Chromium/131.0',
  });
  assert.equal(noCanvas2d.isHeadlessStub(), true, 'missing 2D and WebGL canvas contexts must report headless stub');
}

// 6. attachJuice: camera offset without drift, timeScale + inverted physics.world.timeScale, visibilitychange, shutdown cleanup
{
  const { dom, KP, J, setNow } = createDom();

  let timeScaleSet = 1;
  let worldPaused = false;
  let scenePaused = false;
  let physicsPauseCalls = 0;
  let physicsResumeCalls = 0;
  let scenePauseCalls = 0;
  let sceneResumeCalls = 0;
  const onceListeners = {};
  const offCalls = [];
  const scrollHistory = [];
  const rotHistory = [];

  const mockCamera = {
    scrollX: 100,
    scrollY: 50,
    rotation: 0.25,
    setScroll(x, y) {
      this.scrollX = x;
      this.scrollY = y;
      scrollHistory.push({ x, y });
    },
    setRotation(r) {
      this.rotation = r;
      rotHistory.push(r);
    },
  };

  const mockWorld = {
    timeScale: 1,
    _frameTimeMS: 1000 / 60,
    _elapsed: 0,
    isPaused: false,
    pause() { this.isPaused = true; worldPaused = true; physicsPauseCalls++; },
    resume() { this.isPaused = false; worldPaused = false; physicsResumeCalls++; },
  };

  const mockScene = {
    cameras: { main: mockCamera },
    time: {
      set timeScale(v) { timeScaleSet = v; },
      get timeScale() { return timeScaleSet; },
    },
    physics: { world: mockWorld },
    scene: {
      isPaused() { return scenePaused; },
      pause() { scenePaused = true; scenePauseCalls++; },
      resume() { scenePaused = false; sceneResumeCalls++; },
    },
    events: {
      once(ev, cb) { onceListeners[ev] = cb; },
      off(ev, cb) { offCalls.push({ ev, cb }); },
    },
  };

  const handle = KP.attachJuice(mockScene);
  assert.equal(typeof onceListeners.shutdown, 'function', 'must bind shutdown cleanup');
  assert.equal(typeof onceListeners.destroy, 'function', 'must bind destroy cleanup');

  // Hit-stop slows scene.time.timeScale and inverts physics.world.timeScale (divisor in Phaser Arcade)
  setNow(1000);
  J.hitStop(0.1, 0.05);
  handle.update(16);
  assert.equal(timeScaleSet, 0.05);
  assert.equal(mockWorld.timeScale, 20, 'Phaser Arcade world.timeScale is inverted divisor (1 / 0.05 = 20)');
  assert.equal(worldPaused, false);

  // Extreme freeze (slowScale 0) pauses physics safely instead of dividing by zero
  setNow(1020);
  J.hitStop(0.05, 0);
  handle.update(16);
  assert.equal(timeScaleSet, 0);
  assert.equal(worldPaused, true, 'slowScale <= 0.01 should pause physics.world');
  assert.equal(mockWorld.timeScale, 1);

  // After hit-stops expire, both scales restore cleanly and physics resumes
  setNow(1200);
  handle.update(16);
  assert.equal(timeScaleSet, 1);
  assert.equal(mockWorld.timeScale, 1);
  assert.equal(worldPaused, false);

  // Trauma shakes around base scroll (100, 50) without drifting permanently
  J.addTrauma(0.8);
  handle.update(16);
  const shookX = mockCamera.scrollX;
  const shookY = mockCamera.scrollY;
  assert.ok(shookX !== 100 || shookY !== 50, 'trauma should offset camera scroll');
  assert.ok(Math.abs(shookX - 100) <= 13 && Math.abs(shookY - 50) <= 10, 'camera offset must stay bounded around base');

  // Huge dtMs is clamped to 50ms so trauma does not instantly disappear in one spike frame
  handle.update(5000);
  assert.ok(mockCamera.scrollX !== 100 || mockCamera.scrollY !== 50 || mockCamera.rotation !== 0.25, 'single huge dtMs must be clamped to <= 50ms');

  // Advance enough clamped frames to decay trauma to 0 and verify exact return to base (no drift)
  for (let i = 0; i < 60; i++) handle.update(32);
  assert.equal(mockCamera.scrollX, 100, 'camera scrollX must return to exact base without drift');
  assert.equal(mockCamera.scrollY, 50, 'camera scrollY must return to exact base without drift');
  assert.equal(mockCamera.rotation, 0.25, 'camera rotation must return to baseRotation');

  // bindCamera updates base scroll cleanly
  handle.bindCamera(240, 120);
  J.addTrauma(0.7);
  handle.update(16);
  assert.ok(Math.abs(mockCamera.scrollX - 240) <= 13 && Math.abs(mockCamera.scrollY - 120) <= 10);
  for (let i = 0; i < 60; i++) handle.update(32);
  assert.equal(mockCamera.scrollX, 240);
  assert.equal(mockCamera.scrollY, 120);

  // bindCamera() with no args captures current scroll minus last applied offset
  J.addTrauma(0.9);
  handle.update(16);
  mockCamera.scrollX += 10; // simulate game scrolling camera by +10 during shake
  mockCamera.scrollY -= 5;
  handle.bindCamera();
  for (let i = 0; i < 60; i++) handle.update(32);
  assert.ok(Math.abs(mockCamera.scrollX - 250) < 1e-6, `expected ~250, got ${mockCamera.scrollX}`);
  assert.ok(Math.abs(mockCamera.scrollY - 115) < 1e-6, `expected ~115, got ${mockCamera.scrollY}`);

  // feedback delegates to KampaiJuice.feedback
  handle.feedback('medium');
  handle.update(16);
  assert.equal(timeScaleSet, 0.05, 'medium feedback should trigger hitStop 0.05');

  // visibilitychange pauses on hidden and resumes on visible
  let hidden = true;
  Object.defineProperty(dom.window.document, 'hidden', { configurable: true, get: () => hidden });
  dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
  assert.equal(scenePaused, true);
  assert.equal(scenePauseCalls, 1);

  hidden = false;
  dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
  assert.equal(scenePaused, false);
  assert.equal(sceneResumeCalls, 1);

  // Active hit-stop + shake right before shutdown must be fully reset on shutdown
  setNow(2000);
  J.hitStop(0.2, 0.05);
  J.addTrauma(0.9);
  handle.update(16);
  assert.equal(timeScaleSet, 0.05);
  assert.equal(mockWorld.timeScale, 20);
  const pauseBefore = scenePauseCalls;
  const physPauseBefore = physicsPauseCalls;

  onceListeners.shutdown();
  assert.equal(timeScaleSet, 1, 'shutdown cleanup must restore time.timeScale to 1');
  assert.equal(mockWorld.timeScale, 1, 'shutdown cleanup must restore physics.world.timeScale to 1');
  assert.equal(mockCamera.scrollX, 250, 'shutdown cleanup must restore base scrollX');
  assert.equal(mockCamera.scrollY, 115, 'shutdown cleanup must restore base scrollY');
  assert.equal(mockCamera.rotation, 0.25, 'shutdown cleanup must restore baseRotation');
  assert.ok(offCalls.some((c) => c.ev === 'shutdown' && c.cb === onceListeners.shutdown), 'cleanup must detach shutdown listener');
  assert.ok(offCalls.some((c) => c.ev === 'destroy' && c.cb === onceListeners.destroy), 'cleanup must detach destroy listener');

  // visibilitychange listener must be detached after shutdown
  hidden = true;
  dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
  assert.equal(scenePauseCalls, pauseBefore, 'visibilitychange listener must be removed on cleanup');
  assert.equal(physicsPauseCalls, physPauseBefore);

  // cleanup is strictly idempotent (zero extra calls on second invocation)
  const snap = {
    scrollLen: scrollHistory.length,
    rotLen: rotHistory.length,
    scenePauseCalls,
    sceneResumeCalls,
    physicsPauseCalls,
    physicsResumeCalls,
    offLen: offCalls.length,
  };
  handle.cleanup();
  assert.equal(scrollHistory.length, snap.scrollLen);
  assert.equal(rotHistory.length, snap.rotLen);
  assert.equal(scenePauseCalls, snap.scenePauseCalls);
  assert.equal(sceneResumeCalls, snap.sceneResumeCalls);
  assert.equal(physicsPauseCalls, snap.physicsPauseCalls);
  assert.equal(physicsResumeCalls, snap.physicsResumeCalls);
  assert.equal(offCalls.length, snap.offLen);
}

// 6b. Arcade.World accumulator catch-up burst guard during medium/large hit-stop and slowScale 0
{
  for (const [tier, totalFrames] of [['medium', 12], ['large', 16]]) {
    const { KP, J, setNow } = createDom();
    const frameMs = 1000 / 60;
    const world = {
      timeScale: 1,
      _frameTimeMS: frameMs,
      _elapsed: 0,
      isPaused: false,
      pause() { this.isPaused = true; },
      resume() { this.isPaused = false; },
      simulateFrame(dtMs) {
        if (this.isPaused) return 0;
        const r = this._frameTimeMS * this.timeScale;
        this._elapsed += dtMs;
        let steps = 0;
        while (this._elapsed >= r) {
          this._elapsed -= r;
          steps++;
        }
        return steps;
      },
    };
    const scene = {
      cameras: { main: { scrollX: 0, scrollY: 0, rotation: 0, setScroll() {}, setRotation() {} } },
      time: { timeScale: 1 },
      physics: { world },
      events: { once() {}, off() {} },
    };
    const handle = KP.attachJuice(scene);
    setNow(1000);
    J.feedback(tier);
    let maxSteps = 0;
    for (let i = 0; i < totalFrames; i++) {
      setNow(1000 + Math.round(i * frameMs));
      handle.update(frameMs);
      const steps = world.simulateFrame(frameMs);
      if (steps > maxSteps) maxSteps = steps;
    }
    assert.ok(maxSteps <= 1, `${tier} hit-stop must not trigger catch-up burst (maxSteps=${maxSteps})`);
    assert.equal(world.timeScale, 1, `${tier} hit-stop must return world.timeScale to 1`);
    handle.cleanup();
  }

  // slowScale === 0 freeze exit must also yield <= 1 step
  const { KP, J, setNow } = createDom();
  const frameMs = 1000 / 60;
  const world = {
    timeScale: 1,
    _frameTimeMS: frameMs,
    _elapsed: frameMs * 0.9,
    isPaused: false,
    pause() { this.isPaused = true; },
    resume() { this.isPaused = false; },
  };
  const scene = {
    cameras: { main: { scrollX: 0, scrollY: 0, rotation: 0, setScroll() {}, setRotation() {} } },
    time: { timeScale: 1 },
    physics: { world },
    events: { once() {}, off() {} },
  };
  const handle = KP.attachJuice(scene);
  setNow(1000);
  J.hitStop(0.1, 0);
  handle.update(frameMs);
  assert.equal(world.isPaused, true);
  setNow(1200);
  handle.update(frameMs);
  assert.equal(world.isPaused, false);
  assert.equal(world._elapsed, 0, 'unpausing from slowScale=0 must reset world._elapsed to prevent catch-up');
  handle.cleanup();
}

// 6c. visibilitychange respects already-paused scene/world, hitStop pause, and cleanup target symmetry
{
  // (a) Already-paused scene must not be resumed on tab show
  const { dom, KP } = createDom();
  let scenePaused = true;
  let scenePauseCalls = 0;
  let sceneResumeCalls = 0;
  let worldResumeCalls = 0;
  const scene = {
    cameras: { main: { scrollX: 0, scrollY: 0, rotation: 0, setScroll() {}, setRotation() {} } },
    time: { timeScale: 1 },
    physics: { world: { timeScale: 1, isPaused: false, pause() {}, resume() { worldResumeCalls++; } } },
    scene: {
      isPaused() { return scenePaused; },
      pause() { scenePaused = true; scenePauseCalls++; },
      resume() { scenePaused = false; sceneResumeCalls++; },
    },
    events: { once() {}, off() {} },
  };
  const handle = KP.attachJuice(scene);
  let hidden = true;
  Object.defineProperty(dom.window.document, 'hidden', { configurable: true, get: () => hidden });
  dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
  assert.equal(scenePauseCalls, 0, 'must not pause an already-paused scene');
  hidden = false;
  dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
  assert.equal(sceneResumeCalls, 0, 'must not resume a user-paused scene on visibility restore');
  handle.cleanup();
  assert.equal(sceneResumeCalls, 0);
  assert.equal(worldResumeCalls, 0);
}
{
  // (b) world-fallback visibilitychange while hitStop(dur, 0) is active must not prematurely resume physics
  const { dom, KP, J, setNow } = createDom();
  let worldPaused = false;
  let worldPauseCalls = 0;
  let worldResumeCalls = 0;
  const world = {
    timeScale: 1,
    get isPaused() { return worldPaused; },
    pause() { worldPaused = true; worldPauseCalls++; },
    resume() { worldPaused = false; worldResumeCalls++; },
  };
  const scene = {
    cameras: { main: { scrollX: 0, scrollY: 0, rotation: 0, setScroll() {}, setRotation() {} } },
    time: { timeScale: 1 },
    physics: { world },
    events: { once() {}, off() {} },
  };
  const handle = KP.attachJuice(scene);
  setNow(1000);
  J.hitStop(0.2, 0);
  handle.update(16);
  assert.equal(worldPaused, true);
  let hidden = true;
  Object.defineProperty(dom.window.document, 'hidden', { configurable: true, get: () => hidden });
  dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
  hidden = false;
  dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
  assert.equal(worldPaused, true, 'must keep physics paused while hitStop(dur, 0) is still active');
  assert.equal(worldResumeCalls, 0);
  handle.cleanup();
  assert.equal(worldPaused, false, 'cleanup must resume hitStop-paused physics');
  assert.equal(worldResumeCalls, 1);
}
{
  // (c) cleanup() while scene is paused by visibility must resume scene, NOT world
  const { dom, KP } = createDom();
  let scenePaused = false;
  let sceneResumeCalls = 0;
  let worldResumeCalls = 0;
  const scene = {
    cameras: { main: { scrollX: 0, scrollY: 0, rotation: 0, setScroll() {}, setRotation() {} } },
    time: { timeScale: 1 },
    physics: { world: { timeScale: 1, isPaused: false, pause() {}, resume() { worldResumeCalls++; } } },
    scene: {
      isPaused() { return scenePaused; },
      pause() { scenePaused = true; },
      resume() { scenePaused = false; sceneResumeCalls++; },
    },
    events: { once() {}, off() {} },
  };
  const handle = KP.attachJuice(scene);
  let hidden = true;
  Object.defineProperty(dom.window.document, 'hidden', { configurable: true, get: () => hidden });
  dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
  assert.equal(scenePaused, true);
  handle.cleanup();
  assert.equal(scenePaused, false, 'cleanup must resume scene paused by visibility');
  assert.equal(sceneResumeCalls, 1);
  assert.equal(worldResumeCalls, 0, 'cleanup must NOT call world.resume() when scene.scene.pause() was used');
}

// 7. readInput merges KAMPAI.input with Phaser cursors safely
{
  const { dom, KP } = createDom();

  // Null/missing KAMPAI and cursors
  assert.deepEqual({ ...KP.readInput(null, null) }, {
    left: false, right: false, up: false, down: false, a: false, b: false,
  });

  // Only KAMPAI.input
  dom.window.KAMPAI = {
    input: { left: true, right: false, up: false, down: true, a: true, b: false },
  };
  assert.deepEqual({ ...KP.readInput({}, undefined) }, {
    left: true, right: false, up: false, down: true, a: true, b: false,
  });

  // Merged with Phaser cursors (right/up/shift come from cursors; left/down/a from KAMPAI)
  const cursors = {
    left: { isDown: false },
    right: { isDown: true },
    up: { isDown: true },
    down: { isDown: false },
    space: { isDown: false },
    shift: { isDown: true },
  };
  assert.deepEqual({ ...KP.readInput({}, cursors) }, {
    left: true, right: true, up: true, down: true, a: true, b: true,
  });

  // Only cursors (space -> a, shift -> b)
  dom.window.KAMPAI = null;
  assert.deepEqual({ ...KP.readInput({}, { space: { isDown: true }, shift: { isDown: false } }) }, {
    left: false, right: false, up: false, down: false, a: true, b: false,
  });

  // Explicit a/b cursor key properties
  assert.deepEqual({ ...KP.readInput({}, { space: { isDown: false }, a: { isDown: true }, shift: { isDown: false }, b: { isDown: true } }) }, {
    left: false, right: false, up: false, down: false, a: true, b: true,
  });
}

console.log('✅ kampai-phaser tests passed');
