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

console.log('ALL kampai-engines-upgrade assertions passed');
