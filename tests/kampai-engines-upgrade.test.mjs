import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function read(relPath) {
  return readFileSync(resolve(ROOT, relPath), 'utf8');
}

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeDom() {
  return new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
    url: 'http://localhost/',
    runScripts: 'dangerously',
  });
}

function makeJuiceAndSoundSpy() {
  const feedbackCalls = [];
  const soundCalls = [];
  let reduceShake = false;

  const KampaiJuice = {
    settings: {
      get: () => ({ reduceShake, reduceFlash: false }),
      set: (p) => {
        if (typeof p?.reduceShake === 'boolean') reduceShake = p.reduceShake;
        return { reduceShake, reduceFlash: false };
      },
    },
    feedback: (tier, opts) => {
      feedbackCalls.push({ tier, opts });
    },
  };

  const KAMPAI = {
    sound: {
      correct: () => soundCalls.push(['correct']),
      wrong: () => soundCalls.push(['wrong']),
      streak: (n) => soundCalls.push(['streak', n]),
      setBgmIntensity: (v) => soundCalls.push(['bgmIntensity', v]),
    },
  };

  return { KampaiJuice, KAMPAI, feedbackCalls, soundCalls, setReduceShake: (v) => { reduceShake = v; } };
}

// 1. Plain <script> IIFE guard: zero ES import/export across all modified JS files
for (const rel of [
  'public/games/engine/classify-bucket-engine.js',
  'public/games/engine/connect-match-engine.js',
  'public/games/engine/vocab-quiz-engine.js',
  'public/games/engine/platformer-2d/game.js',
  'public/games/engine/quiz/game.js',
  'public/games/engine/matching/game.js',
  'public/games/kampai-3d.js',
]) {
  const src = read(rel);
  assert.doesNotMatch(src, /(^|\s)(import|export)\s+/m, `${rel} must not use ES import/export syntax`);
}

// 2. classify-bucket-engine.js: seeded rng, backward compat, onWrongExplain, Core v2 hooks, mastery-loop opt-in
{
  const buckets = [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
    { id: 'c', label: 'C' },
  ];
  const items = Array.from({ length: 12 }, (_, i) => ({
    id: `cb-${i}`,
    label: `Item ${i}`,
    bucketId: ['a', 'b', 'c'][i % 3],
    difficulty: (i % 3) + 1,
    explain: `Because item ${i} belongs to bucket ${['A', 'B', 'C'][i % 3]}`,
  }));

  // Backward compatibility: no rng, no KampaiJuice, no KAMPAI
  {
    const dom = makeDom();
    dom.window.eval(read('public/games/engine/classify-bucket-engine.js'));
    const s = dom.window.KampaiEngines.ClassifyBucket.createSession(items, buckets, { mode: 'game' });
    assert.equal(s.items.length, items.length);
    const res = s.checkAnswer(s.currentItem().bucketId);
    assert.equal(res.isCorrect, true);
    assert.equal(s.getState().score, 10);
  }

  // Seeded determinism
  {
    const dom = makeDom();
    dom.window.eval(read('public/games/engine/classify-bucket-engine.js'));
    const CB = dom.window.KampaiEngines.ClassifyBucket;
    const s1 = CB.createSession(items, buckets, { mode: 'game', rng: mulberry32(1234) });
    const s2 = CB.createSession(items, buckets, { mode: 'game', rng: mulberry32(1234) });
    const s3 = CB.createSession(items, buckets, { mode: 'game', rng: mulberry32(9999) });
    const ids = (s) => Array.from(s.items, (it) => it.id);
    assert.deepEqual(ids(s1), ids(s2), 'classify-bucket same seed must yield identical order');
    assert.notDeepEqual(ids(s1), ids(s3), 'classify-bucket different seeds should yield different order');
  }

  // Hooks: onWrongExplain, KampaiJuice.feedback, KAMPAI.sound.streak, explanation banner
  {
    const dom = makeDom();
    const spy = makeJuiceAndSoundSpy();
    dom.window.KampaiJuice = spy.KampaiJuice;
    dom.window.KAMPAI = spy.KAMPAI;
    dom.window.eval(read('public/games/engine/mastery-loop.js'));
    dom.window.eval(read('public/games/engine/classify-bucket-engine.js'));
    const explained = [];
    const session = dom.window.KampaiEngines.ClassifyBucket.mount('#root', {
      items,
      buckets,
      mode: 'game',
      rng: mulberry32(42),
      useMasteryLoop: true,
      feverThreshold: 2,
      onWrongExplain: (item) => explained.push(item.id),
    });
    const first = session.currentItem();
    assert.equal(first.difficulty, 1, 'mastery-loop mode starts with difficulty 1');

    // Correct #1
    dom.window.document.querySelector(`[data-bucket-id="${first.bucketId}"]`).click();
    assert.ok(spy.feedbackCalls.length >= 1, 'KampaiJuice.feedback must be called on correct answer');
    dom.window.document.querySelector('.ke-classify-next').click();

    // Correct #2 -> streak === 2 -> calls KAMPAI.sound.streak(2)
    const second = session.currentItem();
    dom.window.document.querySelector(`[data-bucket-id="${second.bucketId}"]`).click();
    assert.ok(
      spy.soundCalls.some((c) => c[0] === 'streak' && c[1] === 2),
      'KAMPAI.sound.streak(2) must be called at streak 2',
    );
    dom.window.document.querySelector('.ke-classify-next').click();

    // Wrong #3 -> onWrongExplain + explanation banner
    const third = session.currentItem();
    const wrongBucket = buckets.find((b) => b.id !== third.bucketId).id;
    dom.window.document.querySelector(`[data-bucket-id="${wrongBucket}"]`).click();
    assert.deepEqual(explained, [third.id], 'onWrongExplain must fire with wrong item');
    const banner = dom.window.document.querySelector('.ke-explain-banner');
    assert.ok(banner && banner.textContent.includes(third.explain), 'wrong explanation banner must render item.explain');
  }
}

// 3. connect-match-engine.js: seeded rng (session + DOM), backward compat, onWrongExplain, Core v2 hooks
{
  const pairs = Array.from({ length: 8 }, (_, i) => ({
    id: `p-${i}`,
    left: `L${i}`,
    right: `R${i}`,
    explain: `Pair ${i} matches`,
  }));

  // Backward compat without rng / KampaiJuice
  {
    const dom = makeDom();
    dom.window.eval(read('public/games/engine/connect-match-engine.js'));
    const s = dom.window.KampaiEngines.ConnectMatch.createSession({ items: pairs, mode: 'game', pairCount: 6 });
    assert.equal(s.getPairs().length, 6);
    const p0 = s.getPairs()[0];
    assert.equal(s.checkMatch(p0.id, p0.id).isMatch, true);
  }

  // Deterministic wave + DOM card order
  {
    const domA = makeDom();
    const domB = makeDom();
    const domC = makeDom();
    const src = read('public/games/engine/connect-match-engine.js');
    domA.window.eval(src);
    domB.window.eval(src);
    domC.window.eval(src);

    const sA = domA.window.KampaiEngines.ConnectMatch.mount('#root', { items: pairs, mode: 'game', pairCount: 6, rng: mulberry32(77) });
    const sB = domB.window.KampaiEngines.ConnectMatch.mount('#root', { items: pairs, mode: 'game', pairCount: 6, rng: mulberry32(77) });
    const sC = domC.window.KampaiEngines.ConnectMatch.mount('#root', { items: pairs, mode: 'game', pairCount: 6, rng: mulberry32(88) });

    const domOrder = (d) => Array.from(d.window.document.querySelectorAll('.ke-match-card'), (b) => b.dataset.pairId + ':' + b.textContent);
    assert.deepEqual(Array.from(sA.getPairs(), (p) => p.id), Array.from(sB.getPairs(), (p) => p.id));
    assert.deepEqual(domOrder(domA), domOrder(domB), 'connect-match DOM order must be deterministic for identical seeds');
    assert.notDeepEqual(domOrder(domA), domOrder(domC), 'connect-match DOM order should differ for different seeds');
  }

  // Hooks: onWrongExplain + KampaiJuice.feedback + KAMPAI.sound.streak
  {
    const dom = makeDom();
    const spy = makeJuiceAndSoundSpy();
    dom.window.KampaiJuice = spy.KampaiJuice;
    dom.window.KAMPAI = spy.KAMPAI;
    dom.window.eval(read('public/games/engine/connect-match-engine.js'));
    const explained = [];
    const session = dom.window.KampaiEngines.ConnectMatch.mount('#root', {
      items: pairs,
      mode: 'game',
      pairCount: 4,
      rng: mulberry32(11),
      onWrongExplain: (item) => explained.push(item.id),
    });
    const list = session.getPairs();
    // Match 2 correctly
    for (let i = 0; i < 2; i++) {
      const id = list[i].id;
      dom.window.document.querySelector(`.ke-match-card-left[data-pair-id="${id}"]`).click();
      dom.window.document.querySelector(`.ke-match-card-right[data-pair-id="${id}"]`).click();
    }
    assert.ok(spy.feedbackCalls.length >= 2, 'KampaiJuice.feedback must run on match');
    assert.ok(spy.soundCalls.some((c) => c[0] === 'streak' && c[1] === 2), 'KAMPAI.sound.streak(2) must run on 2nd match');

    // Mismatch pair 2 with pair 3
    dom.window.document.querySelector(`.ke-match-card-left[data-pair-id="${list[2].id}"]`).click();
    dom.window.document.querySelector(`.ke-match-card-right[data-pair-id="${list[3].id}"]`).click();
    assert.equal(explained.length, 1, 'onWrongExplain must fire on mismatch');
    const banner = dom.window.document.querySelector('.ke-explain-banner');
    assert.ok(banner && banner.textContent.includes(list[2].item.explain), 'mismatch must show explanation banner');
  }
}

// 4. vocab-quiz-engine.js: seeded rng, backward compat, onWrongExplain, Core v2 hooks, mastery-loop opt-in
{
  const pool = Array.from({ length: 10 }, (_, i) => ({
    id: `vq-${i}`,
    term: `term${i}`,
    meaning: `meaning${i}`,
    difficulty: (i % 3) + 1,
    explain: `Hint for term${i}`,
  }));

  // Backward compat
  {
    const dom = makeDom();
    dom.window.eval(read('public/games/engine/vocab-quiz-engine.js'));
    const s = dom.window.KampaiEngines.Quiz.createSession({ items: pool, mode: 'game', roundSize: 5 });
    const q = s.currentQuestion();
    assert.ok(q && q.options.length === 4);
    assert.equal(s.submitAnswer(q.answer).isCorrect, true);
  }

  // Seeded determinism
  {
    const dom = makeDom();
    dom.window.eval(read('public/games/engine/vocab-quiz-engine.js'));
    const Q = dom.window.KampaiEngines.Quiz;
    const snap = (seed) => {
      const s = Q.createSession({ items: pool, mode: 'game', roundSize: 6, rng: mulberry32(seed) });
      const out = [];
      for (let i = 0; i < 6; i++) {
        const q = s.currentQuestion();
        if (!q) break;
        out.push({ prompt: q.prompt, options: Array.from(q.options) });
        s.next();
      }
      return out;
    };
    assert.deepEqual(snap(55), snap(55), 'vocab-quiz same seed must produce identical questions & options');
    assert.notDeepEqual(snap(55), snap(56), 'vocab-quiz different seeds should differ');
  }

  // Hooks + mastery loop
  {
    const dom = makeDom();
    const spy = makeJuiceAndSoundSpy();
    dom.window.KampaiJuice = spy.KampaiJuice;
    dom.window.KAMPAI = spy.KAMPAI;
    dom.window.eval(read('public/games/engine/mastery-loop.js'));
    dom.window.eval(read('public/games/engine/vocab-quiz-engine.js'));
    const explained = [];
    const session = dom.window.KampaiEngines.Quiz.mountChoice('#root', {
      items: pool,
      mode: 'game',
      roundSize: 5,
      rng: mulberry32(21),
      useMasteryLoop: true,
      onWrongExplain: (item) => explained.push(item.id),
    });

    const clickOpt = (predicate) => {
      const btns = Array.from(dom.window.document.querySelectorAll('.ke-option'));
      const target = btns.find(predicate);
      assert.ok(target, 'option button should exist');
      target.click();
    };

    const q1 = session.currentQuestion();
    assert.equal(q1.item.difficulty, 1, 'mastery-loop mode starts with difficulty 1');
    clickOpt((b) => b.textContent === q1.answer);
    dom.window.document.querySelector('.ke-next-btn').click();

    const q2 = session.currentQuestion();
    clickOpt((b) => b.textContent === q2.answer);
    assert.ok(spy.feedbackCalls.length >= 2, 'KampaiJuice.feedback must run on correct quiz answers');
    assert.ok(spy.soundCalls.some((c) => c[0] === 'streak' && c[1] === 2), 'KAMPAI.sound.streak(2) must run');
    dom.window.document.querySelector('.ke-next-btn').click();

    const q3 = session.currentQuestion();
    clickOpt((b) => b.textContent !== q3.answer);
    assert.deepEqual(explained, [q3.item.id], 'onWrongExplain must fire on wrong quiz answer');
    const banner = dom.window.document.querySelector('.ke-explain-banner');
    assert.ok(banner && banner.textContent.includes(q3.item.explain), 'wrong quiz answer must show explanation banner');
  }
}

// 5. kampai-3d.js: addCameraTrauma, updateJuice, spawnBurst3D (pooled), clearGroup (no leak / no double dispose)
{
  const dom = makeDom();
  let geoCreated = 0;
  let matCreated = 0;
  let geoDisposed = 0;
  let matDisposed = 0;

  function makeVec(x = 0, y = 0, z = 0) {
    return {
      x,
      y,
      z,
      set(nx, ny, nz) { this.x = nx; this.y = ny; this.z = nz; return this; },
      copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; },
      add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; },
      multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; },
    };
  }

  function makeContainer() {
    const children = [];
    return {
      children,
      add(obj) {
        if (!children.includes(obj)) children.push(obj);
        obj.parent = this;
      },
      remove(obj) {
        const i = children.indexOf(obj);
        if (i !== -1) children.splice(i, 1);
        if (obj.parent === this) obj.parent = null;
      },
      traverse(fn) {
        fn(this);
        for (const c of children.slice()) {
          if (typeof c.traverse === 'function') c.traverse(fn);
          else fn(c);
        }
      },
      position: makeVec(),
      rotation: makeVec(),
      scale: makeVec(1, 1, 1),
      userData: {},
    };
  }

  dom.window.THREE = {
    Scene: function Scene() { return makeContainer(); },
    Group: function Group() { return makeContainer(); },
    PerspectiveCamera: function PerspectiveCamera() {
      return { position: makeVec(0, 5, 10), rotation: makeVec(0, 0, 0), lookAt() {}, updateProjectionMatrix() {} };
    },
    BoxGeometry: function BoxGeometry() {
      geoCreated += 1;
      let d = 0;
      return { dispose() { d += 1; geoDisposed += 1; this.disposeCount = d; } };
    },
    MeshBasicMaterial: function MeshBasicMaterial(opts) {
      matCreated += 1;
      let d = 0;
      return { color: opts?.color, dispose() { d += 1; matDisposed += 1; this.disposeCount = d; } };
    },
    Mesh: function Mesh(geometry, material) {
      return {
        geometry,
        material,
        position: makeVec(),
        rotation: makeVec(),
        scale: makeVec(1, 1, 1),
        visible: true,
        userData: {},
      };
    },
  };

  let reduceShake = false;
  dom.window.KampaiJuice = {
    settings: { get: () => ({ reduceShake, reduceFlash: false }) },
  };
  dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

  dom.window.eval(read('public/games/kampai-3d.js'));
  const K3 = dom.window.Kampai3D;

  assert.equal(typeof K3.addCameraTrauma, 'function', 'Kampai3D.addCameraTrauma must be a function');
  assert.equal(typeof K3.updateJuice, 'function', 'Kampai3D.updateJuice must be a function');
  assert.equal(typeof K3.spawnBurst3D, 'function', 'Kampai3D.spawnBurst3D must be a function');
  assert.equal(typeof K3.clearGroup, 'function', 'Kampai3D.clearGroup must be a function');

  const scene = new dom.window.THREE.Scene();
  const group = new dom.window.THREE.Group();
  scene.add(group);
  const camera = new dom.window.THREE.PerspectiveCamera();

  // Camera shake + zero drift restore
  assert.equal(K3.addCameraTrauma(0.6), 0.6);
  assert.equal(K3.addCameraTrauma(1.5), 1, 'trauma must clamp at 1');
  const frame1 = K3.updateJuice(0.5, camera); // clamped to 0.05
  assert.ok(frame1.trauma > 0.9, 'dtSec must be clamped to <= 0.05s');
  assert.ok(
    camera.position.x !== 0 || camera.position.y !== 5 || camera.rotation.z !== 0,
    'camera should move during trauma',
  );
  for (let i = 0; i < 40; i++) K3.updateJuice(0.05, camera);
  assert.equal(camera.position.x, 0, 'camera x must return to exact base pose');
  assert.equal(camera.position.y, 5, 'camera y must return to exact base pose');
  assert.equal(camera.position.z, 10, 'camera z must stay intact');
  assert.equal(camera.rotation.z, 0, 'camera roll must return to exact base pose');

  // reduceShake suppresses camera trauma
  reduceShake = true;
  assert.equal(K3.addCameraTrauma(0.8), 0, 'reduceShake must suppress trauma');
  K3.updateJuice(0.016, camera);
  assert.equal(camera.position.x, 0);
  assert.equal(camera.position.y, 5);
  assert.equal(camera.rotation.z, 0);

  // Reduced burst count under reduceShake
  const reducedCount = K3.spawnBurst3D(group, { x: 1, y: 2, z: 3 }, 0xff0000, 10);
  assert.ok(reducedCount > 0 && reducedCount < 10, 'reduceShake should scale down burst count');
  reduceShake = false;

  // Pooled geometry & materials across repeated bursts
  const c1 = K3.spawnBurst3D(group, { x: 0, y: 0, z: 0 }, 0xffaa00, 10);
  const c2 = K3.spawnBurst3D(group, { x: 2, y: 1, z: 0 }, 0xffaa00, 10);
  assert.equal(c1, 10);
  assert.equal(c2, 10);
  assert.equal(geoCreated, 1, 'spawnBurst3D must reuse a single pooled geometry');
  assert.equal(matCreated, 2, 'spawnBurst3D must pool materials per color (red + orange)');

  // Expire particles via updateJuice
  for (let i = 0; i < 40; i++) K3.updateJuice(0.05, camera);
  assert.equal(group.children.length, 0, 'expired burst particles must be removed from parent');

  // Attach a custom mesh + active burst to group, then clearGroup
  const customMesh = new dom.window.THREE.Mesh(
    new dom.window.THREE.BoxGeometry(),
    new dom.window.THREE.MeshBasicMaterial({ color: 0x00ff00 }),
  );
  group.add(customMesh);
  K3.spawnBurst3D(group, { x: 0, y: 0, z: 0 }, 0xffaa00, 6);
  assert.equal(geoCreated, 2);
  assert.equal(matCreated, 3);
  K3.clearGroup(group);
  assert.equal(group.children.length, 0, 'clearGroup must remove all children including burst meshes');
  assert.equal(geoDisposed, 2, 'clearGroup must dispose custom geometry + pooled burst geometry once each');
  assert.equal(matDisposed, 3, 'clearGroup must dispose custom material + pooled burst materials once each');
}

// 6. Blueprint engine shells & cover.svg contracts
for (const shell of ['platformer-2d', 'quiz', 'matching']) {
  const html = read(`public/games/engine/${shell}/index.html`);
  const js = read(`public/games/engine/${shell}/game.js`);
  assert.match(html, /\/games\/kampai-juice\.js/, `${shell}/index.html must load /games/kampai-juice.js`);
  assert.match(html, /\/games\/engine\/mastery-loop\.js/, `${shell}/index.html must load /games/engine/mastery-loop.js`);
  assert.match(html, /\/games\/kampai-versus\.js/, `${shell}/index.html must load /games/kampai-versus.js`);
  assert.match(html, /id=["']kampai-result["']/, `${shell}/index.html must include #kampai-result`);
  assert.equal((html.match(/data-kampai-action=["']start["']/g) || []).length, 1, `${shell} must have exactly 1 start hook`);
  assert.equal((html.match(/data-kampai-action=["']restart["']/g) || []).length, 1, `${shell} must have exactly 1 restart hook`);
  assert.match(html, /prefers-reduced-motion\s*:\s*reduce/, `${shell} must support prefers-reduced-motion`);
  assert.match(html, /:focus-visible/, `${shell} must include :focus-visible styles`);
  assert.match(js, /KAMPAI\s*\.\s*beginRound\s*\(/, `${shell}/game.js must call KAMPAI.beginRound()`);
  assert.match(js, /KampaiVersus\s*\.\s*create\s*\(/, `${shell}/game.js must wire KampaiVersus.create`);
  assert.match(js, /visibilitychange/, `${shell}/game.js must handle visibilitychange pause`);
  assert.doesNotMatch(js, /\b(?:alert|confirm|prompt)\s*\(/, `${shell}/game.js must not call alert/confirm/prompt`);

  const coverPath = resolve(ROOT, `public/games/engine/${shell}/cover.svg`);
  assert.ok(existsSync(coverPath), `${shell}/cover.svg must exist`);
  const svg = readFileSync(coverPath, 'utf8');
  assert.match(svg, /viewBox=["']0 0 1280 720["']/, `${shell}/cover.svg must use 1280x720 viewBox`);
}

// platformer-2d game-feel specifics
{
  const platJs = read('public/games/engine/platformer-2d/game.js');
  assert.match(platJs, /0\.1\b/, 'platformer-2d should configure 0.1s coyote/buffer');
  assert.match(platJs, /coyote/i, 'platformer-2d must implement coyote time');
  assert.match(platJs, /jumpBuffer|bufferTimer/i, 'platformer-2d must implement jump buffer');
  assert.match(platJs, /createSpringScale/, 'platformer-2d must use squash & stretch spring');
  assert.match(platJs, /createParticlePool/, 'platformer-2d must use pooled particles');
  assert.match(platJs, /sampleCamera/, 'platformer-2d must use trauma camera shake');
  assert.match(platJs, /sound\.jump\s*\(|soundCall\s*\(\s*['"]jump['"]/, 'platformer-2d must play jump SFX');
  assert.match(platJs, /sound\.land\s*\(|soundCall\s*\(\s*['"]land['"]/, 'platformer-2d must play land SFX');
  assert.match(platJs, /sound\.coin\s*\(|soundCall\s*\(\s*['"]coin['"]/, 'platformer-2d must play coin SFX');
  assert.match(platJs, /createMasteryLoop/, 'platformer-2d must integrate mastery loop for question gates');
}

// quiz & matching mastery-loop + explanation specifics
for (const shell of ['quiz', 'matching']) {
  const js = read(`public/games/engine/${shell}/game.js`);
  assert.match(js, /createMasteryLoop/, `${shell}/game.js must use KampaiEngines.createMasteryLoop`);
  assert.match(js, /KampaiJuice/, `${shell}/game.js must integrate KampaiJuice`);
  assert.match(js, /vs\.finish\s*\(/, `${shell}/game.js must defer submitScore to vs.finish when in versus mode`);
}

// 7. Fix Round 1 runtime tests
const openDoms = [];
function makeShellDom(shell) {
  const html = read(`public/games/engine/${shell}/index.html`);
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  openDoms.push(dom);
  // Stub canvas 2D context for JSDOM
  const noop = () => {};
  const ctxStub = new Proxy({}, {
    get: (_t, prop) => {
      if (prop === 'measureText') return () => ({ width: 20 });
      return noop;
    },
    set: () => true,
  });
  dom.window.HTMLCanvasElement.prototype.getContext = () => ctxStub;
  dom.window.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
  return dom;
}

function installShellStubs(win, opts = {}) {
  const submits = [];
  const bgmIntensities = [];
  const bgmCalls = [];
  const controlsMountCalls = [];
  const vsState = { inRound: false, mode: null, hooks: null, finishCalls: 0 };
  const origSetTimeout = win.setTimeout.bind(win);
  const timeoutDelays = [];
  win.setTimeout = (fn, ms, ...args) => {
    timeoutDelays.push(ms);
    return origSetTimeout(fn, ms, ...args);
  };
  win.KAMPAI = {
    blueprint: opts.blueprint || null,
    input: { left: false, right: false, jump: false, a: false, up: false },
    setSlug() { return this; },
    beginRound() { return this; },
    onReady(cb) { cb(this); },
    goHome() {},
    submitScore(score, meta) { submits.push({ score, meta }); return true; },
    controls: {
      mount(cfg) { controlsMountCalls.push(cfg); return this; },
    },
    sound: {
      mountToggles() {},
      defaultBgm(preset) { bgmCalls.push(['defaultBgm', preset]); },
      bgmStart() { bgmCalls.push(['bgmStart']); },
      bgmStop() { bgmCalls.push(['bgmStop']); },
      click() {},
      correct() {},
      wrong() {},
      streak() {},
      jump() {},
      land() {},
      coin() {},
      hit() {},
      victory() {},
      gameOver() {},
      setBgmIntensity(v) { bgmIntensities.push(v); },
    },
  };
  win.KampaiVersus = {
    create(cfg) {
      vsState.hooks = cfg;
      return {
        get mode() { return vsState.mode; },
        openMenu() {},
        report() {},
        finish() {
          vsState.finishCalls += 1;
          return vsState.inRound && (vsState.mode === 'local' || vsState.mode === 'online');
        },
        simulateStartLocal(rng) {
          vsState.mode = 'local';
          vsState.inRound = true;
          cfg.onPlay({ rng: rng || Math.random, player: 1 });
        },
        simulateTimerExpire() {
          // Matches kampai-versus.js endTurn(): sets inRound=false BEFORE calling onEnd()
          vsState.inRound = false;
          cfg.onEnd();
        },
      };
    },
  };
  return { submits, bgmIntensities, bgmCalls, controlsMountCalls, vsState, timeoutDelays };
}

// 7a. Local KampaiVersus timer expiry MUST NOT call KAMPAI.submitScore() or open solo end modal in all 3 shells
for (const shell of ['platformer-2d', 'quiz', 'matching']) {
  const dom = makeShellDom(shell);
  const { win } = { win: dom.window };
  const stubs = installShellStubs(win);
  win.eval(read('public/games/kampai-juice.js'));
  win.eval(read('public/games/engine/mastery-loop.js'));
  win.eval(read(`public/games/engine/${shell}/game.js`));

  stubs.vsState.hooks.onPlay({ rng: mulberry32(99), player: 1 });
  // Simulate kampai-versus.js endTurn(): inRound flips false BEFORE onEnd fires
  stubs.vsState.inRound = false;
  stubs.vsState.mode = 'local';
  stubs.vsState.hooks.onEnd();

  assert.equal(stubs.submits.length, 0, `${shell}: local versus expiry must NOT call KAMPAI.submitScore`);
  assert.equal(stubs.vsState.finishCalls, 0, `${shell}: local versus onEnd must NOT call vs.finish again`);
  const endEl = win.document.getElementById(shell === 'platformer-2d' ? 'endModal' : 'endScreen');
  const hiddenCls = shell === 'platformer-2d' ? 'off' : 'hidden';
  assert.ok(endEl.classList.contains(hiddenCls), `${shell}: solo end modal must stay hidden on local versus expiry`);
}

// 7b. vocab-quiz-engine.js with useMasteryLoop: true + legacy id-less items ({ term, meaning })
{
  const dom = makeDom();
  dom.window.eval(read('public/games/engine/mastery-loop.js'));
  dom.window.eval(read('public/games/engine/vocab-quiz-engine.js'));
  const idLessPool = Array.from({ length: 6 }, (_, i) => ({
    term: `word${i}`,
    meaning: `def${i}`,
    difficulty: i < 2 ? 1 : i < 4 ? 2 : 3,
    explain: `Exp ${i}`,
  }));
  const session = dom.window.KampaiEngines.Quiz.createSession({
    items: idLessPool,
    mode: 'game',
    roundSize: 6,
    rng: mulberry32(31),
    useMasteryLoop: true,
    feverThreshold: 2,
    maxRetries: 2,
  });

  const q1 = session.currentQuestion();
  assert.ok(q1 && q1.item && typeof q1.item.id === 'string', 'legacy id-less items must be normalized with string id');
  const rWrong = session.submitAnswer('__WRONG__');
  assert.equal(rWrong.reQueued, true, 'legacy id-less item wrong answer must re-queue');
  session.next();
  const q2 = session.currentQuestion();
  const rC1 = session.submitAnswer(q2.answer);
  assert.equal(rC1.streak, 1);
  assert.equal(rC1.fever, false);
  session.next();
  const q3 = session.currentQuestion();
  const rC2 = session.submitAnswer(q3.answer);
  assert.equal(rC2.streak, 2);
  assert.equal(rC2.fever, true, 'streak 2 with feverThreshold=2 must trigger fever for id-less items');
}

// 7c. quiz/game.js runs cleanly even when window.KampaiEngines.createMasteryLoop is absent + 1800ms wrong delay
{
  const dom = makeShellDom('quiz');
  const win = dom.window;
  const stubs = installShellStubs(win, {
    blueprint: {
      version: 1, engine: 'quiz',
      meta: { title: 'Fallback Quiz' },
      rules: { timeLimitSec: 0, pointsPerCorrect: 10, passingScore: 10, shuffleOptions: false },
      theme: { bgPreset: 'aurora' },
      questions: [
        { id: 'q1', prompt: 'Q1?', options: ['A', 'B'], answer: 'A', explain: 'Because A' },
        { id: 'q2', prompt: 'Q2?', options: ['C', 'D'], answer: 'D', explain: 'Because D' },
      ],
    },
  });
  win.eval(read('public/games/kampai-juice.js'));
  // Intentionally do NOT load mastery-loop.js
  win.eval(read('public/games/engine/quiz/game.js'));

  win.document.getElementById('btnStart').click();
  assert.equal(win.document.getElementById('qPrompt').textContent, 'Q1?', 'quiz must render Q1 without mastery-loop.js');
  assert.equal(stubs.submits.length, 0, 'quiz must not immediately finish with score 0');

  // Click wrong option -> 1800ms delay for explanation reading
  const btns = Array.from(win.document.querySelectorAll('.opt-btn'));
  btns.find((b) => b.textContent.includes('B')).click();
  assert.ok(stubs.timeoutDelays.includes(1800), 'wrong quiz answer must delay 1800ms before auto-advance');
  assert.ok(win.document.getElementById('explainBanner').textContent.includes('Because A'));
}

// 7d. matching/game.js disables matched tiles & avoids leaking verbatim answer in default mismatch banner
{
  const dom = makeShellDom('matching');
  const win = dom.window;
  installShellStubs(win, {
    blueprint: {
      version: 1, engine: 'matching',
      meta: { title: 'Match Check' },
      rules: { timeLimitSec: 0, pointsPerCorrect: 10, mistakesAllowed: 5, shuffleRight: false },
      theme: { bgPreset: 'ocean' },
      pairs: [
        { id: 'm1', left: 'SUN', right: 'DAY' },
        { id: 'm2', left: 'MOON', right: 'NIGHT' },
      ],
    },
  });
  win.eval(read('public/games/kampai-juice.js'));
  win.eval(read('public/games/engine/mastery-loop.js'));
  win.eval(read('public/games/engine/matching/game.js'));
  win.document.getElementById('btnStart').click();

  // Mismatch SUN with NIGHT -> must NOT leak "SUN ↔ DAY"
  win.document.querySelector('.tile[data-side="left"][data-pair-id="m1"]').click();
  win.document.querySelector('.tile[data-side="right"][data-pair-id="m2"]').click();
  const bannerText = win.document.getElementById('explainBanner').textContent;
  assert.ok(!bannerText.includes('DAY'), 'default mismatch banner must not leak the correct answer');
  assert.ok(bannerText.includes('ยังไม่ตรงคู่'));

  // Match SUN with DAY -> both tiles must be disabled and re-clicking cannot re-score
  const l1 = win.document.querySelector('.tile[data-side="left"][data-pair-id="m1"]');
  const r1 = win.document.querySelector('.tile[data-side="right"][data-pair-id="m1"]');
  l1.click();
  r1.click();
  assert.equal(l1.disabled, true, 'matched left tile must be disabled');
  assert.equal(r1.disabled, true, 'matched right tile must be disabled');
  l1.click();
  r1.click();
  assert.equal(win.document.getElementById('scoreVal').textContent, '10', 'matched tile must not re-score');
}

// 7e. platformer-2d/game.js: fast-fall landing on 24px platform (dt=0.05) + masteryLoop re-queue on wrong answer
{
  const dom = makeShellDom('platformer-2d');
  const win = dom.window;
  let fakeNow = 0;
  let rafQueue = [];
  win.performance.now = () => fakeNow;
  win.requestAnimationFrame = (fn) => { rafQueue.push(fn); return rafQueue.length; };
  const stepFrame = (dtSec = 0.05) => {
    fakeNow += dtSec * 1000;
    const cbs = rafQueue.splice(0, rafQueue.length);
    cbs.forEach((cb) => cb(fakeNow));
  };

  const stubs = installShellStubs(win, {
    blueprint: {
      version: 1, engine: 'platformer-2d',
      world: { width: 1280, height: 720, groundY: 620 },
      rules: { lives: 5, timeLimitSec: 90, starPoints: 10 },
      spawn: { x: 120, y: 100 }, // High drop onto 24px ground at y=620 to exercise fast-fall landing
      platforms: [{ id: 'ground', x: 0, y: 620, w: 1280, h: 24 }],
      collectibles: [{ id: 's1', x: 900, y: 580, kind: 'star' }],
      questions: [
        { id: 'pq1', platformId: 'ground', prompt: '1+1=?', options: ['1', '2', '3'], answer: '2', difficulty: 1, explain: 'One plus one is two' },
      ],
    },
  });
  win.eval(read('public/games/kampai-juice.js'));
  win.eval(read('public/games/engine/mastery-loop.js'));
  win.eval(read('public/games/engine/platformer-2d/game.js'));

  win.document.getElementById('btnStart').click();
  // Step 40 clamped dt=0.05 frames: fast fall from y=100 must land on 24px ground (never lose a life by tunneling)
  for (let i = 0; i < 40; i++) {
    stepFrame(0.05);
    if (win.document.getElementById('qPrompt').style.display === 'block') break;
  }
  assert.equal(win.document.getElementById('lifeVal').textContent, '5', 'player must land on 24px ground without tunneling');
  assert.equal(win.document.getElementById('qPrompt').style.display, 'block', 'question gate should spawn after landing on ground');

  // Click wrong bubble (index 0: '1' at x = 640 - 72 = 568, y = 620 - 48 = 572)
  const canvas = win.document.getElementById('gameCanvas');
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 720 });
  canvas.dispatchEvent(new win.MouseEvent('click', { clientX: 568, clientY: 572 }));
  assert.equal(win.document.getElementById('lifeVal').textContent, '4', 'wrong bubble answer costs 1 life');
  assert.equal(stubs.submits.length, 0);

  // Advance past gateCooldown (0.8s) -> masteryLoop must have re-queued pq1 so the gate re-spawns!
  for (let i = 0; i < 25; i++) stepFrame(0.05);
  assert.equal(
    win.document.getElementById('qPrompt').style.display,
    'block',
    'platformer-2d masteryLoop must re-queue wrong-answered question instead of locking it out',
  );
}

// 7f. Kampai3D isMock instance clearGroup cleans burst pool entries
{
  const dom = makeDom();
  dom.window.eval(read('public/games/kampai-3d.js'));
  const inst = dom.window.Kampai3D.create({ container: dom.window.document.getElementById('root') });
  assert.equal(inst.isMock, true);
  assert.equal(inst.spawnBurst3D(inst.group, { x: 0, y: 0, z: 0 }, 0xffffff, 4), 4);
  inst.clearGroup();
  const after = inst.updateJuice(0.016, inst.camera);
  assert.equal(after.activeParticles, 0, 'mock Kampai3D instance clearGroup must release pooled bursts');
}

// 8. Phase 2 Final Review fixes: BGM presets/lifecycle, controls.mount contract, and platformer-2d answer/gate safety
{
  const sdkSrc = read('public/games/kampai-sdk.js');
  const presetsMatch = sdkSrc.match(/var\s+BGM_PRESETS\s*=\s*\{([\s\S]*?)\n\s*\};/);
  assert.ok(presetsMatch, 'BGM_PRESETS block must exist in public/games/kampai-sdk.js');
  const validPresets = new Set(
    Array.from(presetsMatch[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm), (m) => m[1]),
  );
  assert.ok(validPresets.size >= 5, 'parsed BGM_PRESETS should include SDK presets');

  // 8a. All 3 shells use valid BGM_PRESETS, call BOTH defaultBgm() and bgmStart() on startGame(), and bgmStop() on solo & versus finishGame()
  const expectedPreset = {
    'platformer-2d': 'adventure',
    quiz: 'calm',
    matching: 'playful',
  };
  for (const shell of ['platformer-2d', 'quiz', 'matching']) {
    const dom = makeShellDom(shell);
    const win = dom.window;
    const stubs = installShellStubs(win);
    win.eval(read('public/games/kampai-juice.js'));
    win.eval(read('public/games/engine/mastery-loop.js'));
    win.eval(read(`public/games/engine/${shell}/game.js`));

    // Solo start -> finish
    win.document.getElementById('btnStart').click();
    const defaultCall = stubs.bgmCalls.find((c) => c[0] === 'defaultBgm');
    assert.ok(defaultCall, `${shell}: startGame must call defaultBgm()`);
    assert.equal(defaultCall[1], expectedPreset[shell], `${shell}: must use expected BGM preset`);
    assert.ok(validPresets.has(defaultCall[1]), `${shell}: BGM preset "${defaultCall[1]}" must exist in SDK BGM_PRESETS`);
    assert.ok(stubs.bgmCalls.some((c) => c[0] === 'bgmStart'), `${shell}: startGame must also call bgmStart()`);
    const defIdx = stubs.bgmCalls.findIndex((c) => c[0] === 'defaultBgm');
    const startIdx = stubs.bgmCalls.findIndex((c) => c[0] === 'bgmStart');
    assert.ok(defIdx < startIdx, `${shell}: defaultBgm() must run before bgmStart()`);

    win.document.getElementById('btnFinishTest').click();
    assert.equal(stubs.bgmCalls.filter((c) => c[0] === 'bgmStop').length, 1, `${shell}: solo finishGame must call bgmStop()`);

    // Versus start -> end
    stubs.bgmCalls.length = 0;
    stubs.vsState.hooks.onPlay({ rng: mulberry32(7), player: 1 });
    assert.ok(stubs.bgmCalls.some((c) => c[0] === 'bgmStart'), `${shell}: versus startGame must call bgmStart()`);
    stubs.vsState.inRound = false;
    stubs.vsState.mode = 'local';
    stubs.vsState.hooks.onEnd();
    assert.equal(stubs.bgmCalls.filter((c) => c[0] === 'bgmStop').length, 1, `${shell}: versus finishGame must call bgmStop()`);
  }

  // 8b. quiz/game.js must NOT call K.controls.mount; platformer-2d/game.js mounts ONCE with { dpad: true, buttons: ['a'] } and jumps on K.input.a
  {
    const quizDom = makeShellDom('quiz');
    const quizStubs = installShellStubs(quizDom.window);
    quizDom.window.eval(read('public/games/kampai-juice.js'));
    quizDom.window.eval(read('public/games/engine/mastery-loop.js'));
    quizDom.window.eval(read('public/games/engine/quiz/game.js'));
    quizDom.window.document.getElementById('btnStart').click();
    quizDom.window.document.getElementById('btnRetry').click();
    assert.equal(quizStubs.controlsMountCalls.length, 0, 'quiz/game.js must not call K.controls.mount');
  }
  {
    const dom = makeShellDom('platformer-2d');
    const win = dom.window;
    let fakeNow = 0;
    let rafQueue = [];
    const translations = [];
    const noop = () => {};
    const ctxStub = new Proxy({}, {
      get: (_t, prop) => {
        if (prop === 'measureText') return () => ({ width: 20 });
        if (prop === 'translate') return (x, y) => { translations.push({ x, y }); };
        return noop;
      },
      set: () => true,
    });
    win.HTMLCanvasElement.prototype.getContext = () => ctxStub;
    win.performance.now = () => fakeNow;
    win.requestAnimationFrame = (fn) => { rafQueue.push(fn); return rafQueue.length; };
    const stepFrame = (dtSec = 0.02) => {
      fakeNow += dtSec * 1000;
      const cbs = rafQueue.splice(0, rafQueue.length);
      cbs.forEach((cb) => cb(fakeNow));
    };
    const stubs = installShellStubs(win, {
      blueprint: {
        version: 1, engine: 'platformer-2d',
        world: { width: 1280, height: 720, groundY: 620 },
        rules: { lives: 5, timeLimitSec: 90, starPoints: 10 },
        spawn: { x: 120, y: 556 },
        platforms: [{ id: 'ground', x: 0, y: 620, w: 1280, h: 24 }],
        collectibles: [{ id: 's1', x: 1100, y: 580, kind: 'star' }],
        questions: [],
      },
    });
    win.eval(read('public/games/kampai-juice.js'));
    win.eval(read('public/games/engine/mastery-loop.js'));
    win.eval(read('public/games/engine/platformer-2d/game.js'));

    win.document.getElementById('btnStart').click();
    win.document.getElementById('btnRetry').click();
    win.document.getElementById('btnStart').click();
    assert.equal(stubs.controlsMountCalls.length, 1, 'platformer-2d must call K.controls.mount at most once across restarts');
    assert.deepEqual(JSON.parse(JSON.stringify(stubs.controlsMountCalls[0])), { dpad: true, buttons: ['a'] }, 'platformer-2d must mount { dpad: true, buttons: ["a"] }');

    // Step once to ground player, then press touch button A (K.input.a) without K.input.jump
    stepFrame(0.02);
    translations.length = 0;
    win.KAMPAI.input.jump = false;
    win.KAMPAI.input.a = true;
    for (let i = 0; i < 6; i++) stepFrame(0.02);
    const minFootY = Math.min(...translations.filter((t) => t.x > 0).map((t) => t.y));
    assert.ok(minFootY < 600, `platformer-2d must jump when K.input.a is true (minFootY=${minFootY})`);
  }

  // 8c. platformer-2d preserves answer at index 3 of 4+ options & deterministically prevents gate lockout stranding
  function makePlatformerHarness(questions, platforms) {
    const dom = makeShellDom('platformer-2d');
    const win = dom.window;
    let fakeNow = 0;
    let rafQueue = [];
    let drawnBubbles = [];
    let playerFootX = 0;
    const noop = () => {};
    const ctxStub = new Proxy({}, {
      get: (_t, prop) => {
        if (prop === 'measureText') return () => ({ width: 20 });
        if (prop === 'translate') {
          return (x, y) => { if (y >= 0 && x > 0) playerFootX = x; };
        }
        if (prop === 'fillText') {
          return (text, x, y) => {
            if (text !== '⭐') drawnBubbles.push({ text: String(text), x, y });
          };
        }
        return noop;
      },
      set: () => true,
    });
    win.HTMLCanvasElement.prototype.getContext = () => ctxStub;
    win.performance.now = () => fakeNow;
    win.requestAnimationFrame = (fn) => { rafQueue.push(fn); return rafQueue.length; };
    const stepFrame = (dtSec = 0.05) => {
      drawnBubbles = [];
      fakeNow += dtSec * 1000;
      const cbs = rafQueue.splice(0, rafQueue.length);
      cbs.forEach((cb) => cb(fakeNow));
    };
    const stubs = installShellStubs(win, {
      blueprint: {
        version: 1, engine: 'platformer-2d',
        world: { width: 1280, height: 720, groundY: 620 },
        rules: { lives: 5, timeLimitSec: 90, starPoints: 10 },
        spawn: { x: 120, y: 556 },
        platforms,
        collectibles: [{ id: 's1', x: 1200, y: 580, kind: 'star' }],
        questions,
      },
    });
    win.eval(read('public/games/kampai-juice.js'));
    win.eval(read('public/games/engine/mastery-loop.js'));
    win.eval(read('public/games/engine/platformer-2d/game.js'));

    const canvas = win.document.getElementById('gameCanvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 720 });
    const clickBubble = (b) => {
      canvas.dispatchEvent(new win.MouseEvent('click', { clientX: b.x, clientY: b.y }));
    };
    const waitForPrompt = (label) => {
      for (let i = 0; i < 40; i++) {
        stepFrame(0.05);
        if (win.document.getElementById('qPrompt').style.display === 'block' && drawnBubbles.length > 0) return;
      }
      assert.fail(`Timed out waiting for prompt (${label})`);
    };
    const walkToX = (targetX) => {
      win.KAMPAI.input.right = true;
      for (let i = 0; i < 80; i++) {
        stepFrame(0.05);
        if (playerFootX >= targetX) break;
      }
      win.KAMPAI.input.right = false;
      assert.ok(playerFootX >= targetX, `player should walk to x>=${targetX} (got ${playerFootX})`);
    };

    return {
      win,
      stubs,
      stepFrame,
      clickBubble,
      waitForPrompt,
      walkToX,
      getBubbles: () => drawnBubbles,
      qPromptEl: () => win.document.getElementById('qPrompt'),
    };
  }

  // 8c-i. 2-platform blueprint (seeded RNG): miss first on p1, answer second on p1 -> p1 locks; walk to p2 -> re-queued first spawns on p2
  {
    const qList = [
      { id: 'q1', platformId: 'p1', prompt: 'Q1?', options: ['W1a', 'W1b', 'W1c', 'ANS1'], answer: 'ANS1', difficulty: 1, explain: 'exp1' },
      { id: 'q2', platformId: 'p2', prompt: 'Q2?', options: ['W2a', 'W2b', 'W2c', 'ANS2'], answer: 'ANS2', difficulty: 1, explain: 'exp2' },
    ];
    const qByPrompt = Object.fromEntries(qList.map((q) => [q.prompt, q]));
    const h = makePlatformerHarness(qList, [
      { id: 'p1', x: 0, y: 620, w: 620, h: 24 },
      { id: 'p2', x: 640, y: 620, w: 640, h: 24 },
    ]);

    h.stubs.vsState.hooks.onPlay({ rng: mulberry32(42), player: 1 });

    // First prompt on p1: index-3 answer preserved; answer wrong -> re-queued
    h.waitForPrompt('8c-i first');
    const firstQ = qByPrompt[h.qPromptEl().textContent];
    assert.ok(firstQ, 'first spawned prompt must match a blueprint question');
    assert.equal(h.getBubbles().length, 3, 'platformer-2d must display 3 bubbles');
    assert.ok(h.getBubbles().some((b) => b.text === firstQ.answer), `index-3 answer "${firstQ.answer}" must be preserved`);
    h.clickBubble(h.getBubbles().find((b) => b.text !== firstQ.answer));
    assert.equal(h.win.document.getElementById('lifeVal').textContent, '4');

    // Second prompt on p1: index-3 answer preserved; answer right -> p1 locks (activePlatId)
    h.waitForPrompt('8c-i second');
    const secondQ = qByPrompt[h.qPromptEl().textContent];
    assert.ok(secondQ && secondQ.id !== firstQ.id, 'second prompt should be the other question');
    const rightSecond = h.getBubbles().find((b) => b.text === secondQ.answer);
    assert.ok(rightSecond, `index-3 answer "${secondQ.answer}" must be preserved on second prompt`);
    h.clickBubble(rightSecond);
    assert.equal(h.win.document.getElementById('scoreVal').textContent, '10');

    // Staying on p1 past gateCooldown keeps p1 locked
    for (let i = 0; i < 20; i++) h.stepFrame(0.05);
    assert.equal(h.qPromptEl().style.display, 'none', 'cleared platform p1 must stay locked while p2 is still open');

    // Walk onto p2 -> re-queued firstQ spawns on p2
    h.walkToX(740);
    h.waitForPrompt('8c-i re-queued on p2');
    assert.equal(h.qPromptEl().textContent, firstQ.prompt, 're-queued question must spawn on open platform p2');
    const rightFirst = h.getBubbles().find((b) => b.text === firstQ.answer);
    assert.ok(rightFirst, 'index-3 answer must still be present on re-queued prompt');
    h.clickBubble(rightFirst);
    assert.equal(h.win.document.getElementById('scoreVal').textContent, '20');
  }

  // 8c-ii. All question platforms locked while re-queued item remains -> ensureAccessibleGate() reopens gates cleanly
  {
    const qList = [
      { id: 'q1', platformId: 'p1', prompt: 'R1?', options: ['A1', 'A2', 'A3', 'OK1'], answer: 'OK1', difficulty: 1, explain: 'r1' },
      { id: 'q2', platformId: 'p2', prompt: 'R2?', options: ['B1', 'B2', 'B3', 'OK2'], answer: 'OK2', difficulty: 1, explain: 'r2' },
      { id: 'q3', platformId: 'p1', prompt: 'R3?', options: ['C1', 'C2', 'C3', 'OK3'], answer: 'OK3', difficulty: 1, explain: 'r3' },
    ];
    const qByPrompt = Object.fromEntries(qList.map((q) => [q.prompt, q]));
    const h = makePlatformerHarness(qList, [
      { id: 'p1', x: 0, y: 620, w: 620, h: 24 },
      { id: 'p2', x: 640, y: 620, w: 640, h: 24 },
    ]);

    h.stubs.vsState.hooks.onPlay({ rng: mulberry32(7), player: 1 });

    // Miss first on p1 (re-queued), answer second on p1 (locks p1)
    h.waitForPrompt('8c-ii first');
    const qFirst = qByPrompt[h.qPromptEl().textContent];
    h.clickBubble(h.getBubbles().find((b) => b.text !== qFirst.answer));
    h.waitForPrompt('8c-ii second');
    const qSecond = qByPrompt[h.qPromptEl().textContent];
    h.clickBubble(h.getBubbles().find((b) => b.text === qSecond.answer));
    assert.equal(h.win.document.getElementById('scoreVal').textContent, '10');

    // Walk to p2 and answer third (locks p2 -> all platforms locked while qFirst is still re-queued!)
    h.walkToX(740);
    h.waitForPrompt('8c-ii third on p2');
    const qThird = qByPrompt[h.qPromptEl().textContent];
    assert.ok(qThird && qThird.id !== qFirst.id && qThird.id !== qSecond.id);
    h.clickBubble(h.getBubbles().find((b) => b.text === qThird.answer));
    assert.equal(h.win.document.getElementById('scoreVal').textContent, '20');

    // ensureAccessibleGate() must have reopened gates so re-queued qFirst spawns immediately without timing out
    h.waitForPrompt('8c-ii reopened gate for re-queued first');
    assert.equal(h.qPromptEl().textContent, qFirst.prompt, 'reopened gate must spawn the re-queued question');
    h.clickBubble(h.getBubbles().find((b) => b.text === qFirst.answer));
    assert.equal(h.win.document.getElementById('scoreVal').textContent, '30');
  }
}

openDoms.forEach((d) => { try { d.window.close(); } catch {} });
console.log('ALL kampai-engines-upgrade assertions passed');
