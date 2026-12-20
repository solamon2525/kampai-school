import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const juicePath = resolve(ROOT, 'public/games/kampai-juice.js');

const code = readFileSync(juicePath, 'utf8');

function createHarness(opts = {}) {
  const dom = new JSDOM('<!doctype html><html><body><div id="stage"></div><button id="btn">OK</button></body></html>', {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: false
  });
  let fakeNow = opts.startNow ?? 1000;
  dom.window.performance.now = () => fakeNow;
  dom.window.matchMedia = (query) => ({
    matches: Boolean(opts.reducedMotion && query.includes('prefers-reduced-motion')),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {}
  });
  if (opts.storage) {
    for (const [k, v] of Object.entries(opts.storage)) {
      dom.window.localStorage.setItem(k, v);
    }
  }
  dom.window.eval(code);
  return {
    dom,
    J: dom.window.KampaiJuice,
    setNow: (ms) => { fakeNow = ms; },
    getNow: () => fakeNow,
    stage: dom.window.document.getElementById('stage'),
    btn: dom.window.document.getElementById('btn')
  };
}

function createMockCtx() {
  const calls = [];
  const fills = [];
  const ctx = {
    calls,
    fills,
    save: () => calls.push('save'),
    restore: () => calls.push('restore'),
    translate: () => {},
    rotate: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    fill: () => { calls.push('fill'); fills.push(ctx.fillStyle); },
    stroke: () => calls.push('stroke'),
    fillRect: () => { calls.push('fillRect'); fills.push(ctx.fillStyle); },
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1
  };
  return ctx;
}

// 0. Plain IIFE script & size budget
assert.ok(!/^\s*(import|export)\b/m.test(code), 'kampai-juice.js must not contain ES import/export');
const rawBytes = Buffer.byteLength(code, 'utf8');
const gzBytes = gzipSync(Buffer.from(code, 'utf8')).length;
assert.ok(rawBytes <= 25 * 1024, `raw size ${rawBytes} exceeds 25 KB`);
assert.ok(gzBytes <= 8 * 1024, `gzip size ${gzBytes} exceeds 8 KB`);

const h = createHarness();
const { J, dom, stage, btn, setNow } = h;

assert.equal(J.version, '2.0.0');

// 1. Easing functions
assert.equal(J.ease.outBack(0), 0);
assert.ok(Math.abs(J.ease.outBack(1) - 1) < 1e-9);
assert.ok(J.ease.outBack(0.75) > 1, 'outBack should overshoot > 1');

assert.equal(J.ease.outCubic(0), 0);
assert.equal(J.ease.outCubic(1), 1);
assert.ok(J.ease.outCubic(0.5) > 0.5);

assert.equal(J.ease.inCubic(0), 0);
assert.equal(J.ease.inCubic(1), 1);
assert.ok(J.ease.inCubic(0.5) < 0.5);

assert.equal(J.ease.outBounce(0), 0);
assert.ok(Math.abs(J.ease.outBounce(1) - 1) < 1e-9);
assert.ok(J.ease.outBounce(0.5) > 0 && J.ease.outBounce(0.5) <= 1);

assert.equal(J.ease.inOutSine(0), 0);
assert.ok(Math.abs(J.ease.inOutSine(0.5) - 0.5) < 1e-9);
assert.ok(Math.abs(J.ease.inOutSine(1) - 1) < 1e-9);

// 2. Trauma accumulates, clamps at 1, uses quadratic output, decays to 0
assert.equal(J.addTrauma(0.6), 0.6);
assert.equal(J.addTrauma(0.8), 1.0);
const s1 = J.sampleCamera(0.016);
assert.ok(Math.abs(s1.offsetX) <= 16 && Math.abs(s1.offsetY) <= 12);
assert.ok(Math.abs(s1.roll) <= 0.08);
for (let i = 0; i < 120; i++) J.sampleCamera(0.016);
assert.equal(J.sampleCamera(0.016).trauma, 0);
assert.equal(J.sampleCamera(0.016).offsetX, 0);
assert.equal(J.sampleCamera(0.016).offsetY, 0);
assert.equal(J.sampleCamera(0.016).roll, 0);

// 3. Overlapping hit-stop race guard (wall-clock) + slowScale === 0 deadlock guard
setNow(1000);
const id1 = J.hitStop(0.08, 0.05); // ends 1080
setNow(1030);
const id2 = J.hitStop(0.10, 0.05); // ends 1130
assert.ok(id2 > id1, 'hitStop id must be monotonic');
setNow(1040);
const id3 = J.hitStop(0.02, 0.2); // ends 1060 — must not shorten active 1130 end
assert.ok(id3 > id2, 'hitStop id must be monotonic');
setNow(1090);
assert.equal(J.getTimeScale(1090), 0.05, 'older/shorter hit-stop must not restore early');
setNow(1135);
assert.equal(J.getTimeScale(1135), 1.0, 'newest hit-stop restores timeScale');

// slowScale === 0 must never deadlock against wall clock
J.hitStop(0.05, 0); // 1135 -> 1185
assert.equal(J.getTimeScale(1150), 0);
assert.equal(J.getTimeScale(1190), 1.0);

// Mixed-scale hitStop overlap must restore to remaining window's scale (both orders)
setNow(2000);
J.reset();
J.hitStop(0.05, 0);   // 2000 -> 2050 @ 0
J.hitStop(0.4, 0.5);  // 2000 -> 2400 @ 0.5
assert.equal(J.getTimeScale(2025), 0, 'stronger freeze active while both overlap');
assert.equal(J.getTimeScale(2060), 0.5, 'restores to 0.5 once 50ms freeze ends');
assert.equal(J.getTimeScale(2405), 1.0, 'restores to 1.0 once 400ms slow-mo ends');

setNow(3000);
J.reset();
J.hitStop(0.4, 0.5);  // 3000 -> 3400 @ 0.5
J.hitStop(0.05, 0);   // 3000 -> 3050 @ 0
assert.equal(J.getTimeScale(3025), 0, 'short freeze overrides while active');
assert.equal(J.getTimeScale(3060), 0.5, 'restores to 0.5 once short freeze ends (reverse order)');
assert.equal(J.getTimeScale(3405), 1.0, 'restores to 1.0 once long slow-mo ends (reverse order)');

// 4. Pooled particles never exceed capacity and draw all 5 shapes
const pool = J.createParticlePool(120);
for (let i = 0; i < 200; i++) pool.spawn(10, 10, { count: 1, shape: 'star' });
assert.equal(pool.activeCount(), 120);
pool.update(2.0);
assert.equal(pool.activeCount(), 0);

for (const shape of ['spark', 'star', 'ring', 'confetti', 'dust']) {
  pool.spawn(20, 30, { count: 2, shape, color: '#38bdf8' });
}
assert.equal(pool.activeCount(), 10);
const ctx = createMockCtx();
pool.draw(ctx);
assert.ok(ctx.calls.includes('save') && ctx.calls.includes('restore'));
assert.ok(ctx.calls.includes('fill') && ctx.calls.includes('stroke') && ctx.calls.includes('fillRect'));
pool.clear();
assert.equal(pool.activeCount(), 0);

// Default palette emits all 6 colors in a burst of 6
pool.spawn(10, 10, { count: 6, shape: 'star' });
const colorCtx = createMockCtx();
pool.draw(colorCtx);
assert.equal(new Set(colorCtx.fills).size, 6, 'burst of 6 must emit all 6 default palette colors');
pool.clear();

// 5. WCAG 2.3.1 flash rate limiter (<= 3 per rolling 1000ms)
J.reset();
setNow(5000);
assert.equal(J.flash({}), true);
assert.equal(J.flash({}), true);
assert.equal(J.flash({}), true);
assert.equal(J.flash({ color: '#ff0000' }), false, '4th flash within 1000ms must be throttled');
const flashOverlay = dom.window.document.getElementById('kampai-juice-flash');
assert.ok(flashOverlay, 'throttled flash should render static border tint overlay');
assert.ok(flashOverlay.style.boxShadow.includes('inset'), 'throttled flash degrades to static border tint');
assert.equal(flashOverlay.style.backgroundColor, 'transparent', 'throttled flash must not fill screen');
setNow(6050);
assert.equal(J.flash({}), true, 'flash allowed again after 1000ms window');

// 6. Canvas spring squash & stretch returns to rest (1, 1)
const spr = J.createSpringScale();
spr.trigger(1.3, 0.7);
let sc = spr.update(0.016);
assert.notEqual(sc.sx, 1);
for (let i = 0; i < 120; i++) sc = spr.update(0.016);
assert.ok(Math.abs(sc.sx - 1) < 0.01 && Math.abs(sc.sy - 1) < 0.01, 'spring scale must return to rest');
spr.trigger(1.4, 0.6);
spr.reset();
assert.deepEqual({ ...spr.update(0) }, { sx: 1, sy: 1 });

// 7. DOM helpers: popElement, shakeElement, spawnFloatingText + reset() cleanup
btn.style.transform = 'translateX(2px)';
J.popElement(btn, { sx: 1.25, sy: 0.8, durMs: 200 });
assert.ok(btn.style.transform.includes('scale(1.25'), 'popElement applies initial scale');
J.reset();
assert.equal(btn.style.transform, 'translateX(2px)', 'reset restores base transform after popElement');

stage.style.transform = 'translateY(1px)';
J.shakeElement(stage, 0);
assert.equal(stage.style.transform, 'translateY(1px)', 'shakeElement(el, 0) must no-op');
J.shakeElement(stage, NaN);
assert.equal(stage.style.transform, 'translateY(1px)', 'shakeElement(el, NaN) must no-op');
J.shakeElement(stage, 0.7);
assert.notEqual(stage.style.transform, 'translateY(1px)', 'shakeElement applies offset transform');
J.reset();
assert.equal(stage.style.transform, 'translateY(1px)', 'reset restores base transform after shakeElement');

J.spawnFloatingText(100, 50, '<b>+10</b>', { color: '#22c55e', scale: 1.2, parent: stage });
const floats = stage.querySelectorAll('.kampai-juice-float');
assert.equal(floats.length, 1);
assert.equal(floats[0].textContent, '<b>+10</b>', 'floating text must use textContent safely');
J.reset();
assert.equal(stage.querySelectorAll('.kampai-juice-float').length, 0, 'reset removes floating texts');

// 8. feedback('small' | 'medium' | 'large') tier specs + KAMPAI.sound integration
const fPool = J.createParticlePool(120);
setNow(8000);
J.reset();
J.feedback('small', { x: 10, y: 20, pool: fPool });
assert.ok(Math.abs(J.sampleCamera(0).trauma - 0.15) < 1e-9, 'small trauma must be 0.15');
assert.equal(J.getTimeScale(8000), 1.0, 'small hitStop must be 0');
assert.equal(fPool.activeCount(), 4, 'small spawns 4 particles');

J.reset();
fPool.clear();
setNow(9000);
const playCalls = [];
dom.window.KAMPAI = { sound: { play: (name) => playCalls.push(`play:${name}`), correct: () => playCalls.push('correct') } };
J.feedback('medium', { x: 10, y: 20, text: '+5', sfx: 'correct', pool: fPool, targetEl: btn });
assert.ok(Math.abs(J.sampleCamera(0).trauma - 0.40) < 1e-9, 'medium trauma must be 0.40');
assert.equal(J.getTimeScale(9020), 0.05, 'medium hitStop active at +20ms');
assert.equal(J.getTimeScale(9050), 1.0, 'medium hitStop ends at 45ms');
assert.equal(fPool.activeCount(), 10, 'medium spawns 10 particles');
assert.deepEqual(playCalls, ['play:correct'], 'prefers KAMPAI.sound.play when available');

// Fallback when KAMPAI.sound.play is absent
J.reset();
fPool.clear();
setNow(10000);
const fallbackCalls = [];
dom.window.KAMPAI = { sound: { wrong: () => fallbackCalls.push('wrong') } };
J.feedback('large', { x: 50, y: 60, text: 'SUPER!', sfx: 'wrong', pool: fPool });
assert.ok(Math.abs(J.sampleCamera(0).trauma - 0.78) < 1e-9, 'large trauma must be 0.78');
assert.equal(J.getTimeScale(10090), 0.05, 'large hitStop active at +90ms');
assert.equal(J.getTimeScale(10115), 1.0, 'large hitStop ends at 110ms');
assert.equal(fPool.activeCount(), 28, 'large spawns 28 particles');
assert.deepEqual(fallbackCalls, ['wrong'], 'falls back to KAMPAI.sound[sfxName]()');

// Does not throw when KAMPAI.sound throws
dom.window.KAMPAI = { sound: { play: () => { throw new Error('boom'); } } };
assert.doesNotThrow(() => J.feedback('small', { sfx: 'click' }));

// reset() clears trauma, hit-stop, and flash history
setNow(20000);
J.reset();
J.addTrauma(0.9);
J.hitStop(0.5, 0.05);
J.flash({});
J.flash({});
J.flash({});
assert.equal(J.flash({}), false);
J.reset();
assert.equal(J.sampleCamera(0).trauma, 0);
assert.equal(J.getTimeScale(20000), 1.0);
assert.equal(J.flash({}), true, 'flash history cleared by reset()');

// 9. Reduced-shake & reduced-flash accessibility + localStorage persistence
J.reset();
J.settings.set({ reduceShake: true, reduceFlash: true });
assert.equal(J.addTrauma(0.8), 0);
assert.equal(J.flash({}), false);
assert.equal(dom.window.localStorage.getItem('kampai_reduce_shake'), '1');
assert.equal(dom.window.localStorage.getItem('kampai_reduce_flash'), '1');
assert.deepEqual({ ...J.settings.get() }, { reduceShake: true, reduceFlash: true });

// Reload persisted settings in a fresh instance
const hPersisted = createHarness({
  storage: { kampai_reduce_shake: '1', kampai_reduce_flash: '1' }
});
assert.deepEqual({ ...hPersisted.J.settings.get() }, { reduceShake: true, reduceFlash: true });
assert.equal(hPersisted.J.addTrauma(0.5), 0);
assert.equal(hPersisted.J.flash({}), false);

// shakeElement respects reduceShake
hPersisted.stage.style.transform = '';
hPersisted.J.shakeElement(hPersisted.stage, 0.8);
assert.equal(hPersisted.stage.style.transform, '');

// 10. prefers-reduced-motion: reduce honors OS preference even when localStorage flags are false
const hMotion = createHarness({
  reducedMotion: true,
  storage: { kampai_reduce_shake: '0', kampai_reduce_flash: '0' }
});
assert.equal(hMotion.J.addTrauma(0.9), 0);
assert.deepEqual({ ...hMotion.J.sampleCamera(0.016) }, { offsetX: 0, offsetY: 0, roll: 0, trauma: 0 });
assert.equal(hMotion.J.flash({}), false);
hMotion.btn.style.transform = '';
hMotion.J.popElement(hMotion.btn, { sx: 1.3, sy: 0.7 });
assert.equal(hMotion.btn.style.transform, '');
hMotion.J.shakeElement(hMotion.stage, 0.9);
assert.equal(hMotion.stage.style.transform, '');

// Clean up any timers created during tests
J.reset();
hPersisted.J.reset();
hMotion.J.reset();
dom.window.close();
hPersisted.dom.window.close();
hMotion.dom.window.close();

console.log(`✅ kampai-juice unit tests passed (${rawBytes} B raw / ${gzBytes} B gzip)`);
