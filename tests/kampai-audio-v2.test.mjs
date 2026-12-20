import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const sdkCode = readFileSync(resolve(ROOT, 'public/games/kampai-sdk.js'), 'utf8');
const juiceCode = readFileSync(resolve(ROOT, 'public/games/kampai-juice.js'), 'utf8');

// 0. Plain IIFE check & combined size budget (<= 25 KB gzipped, <= 100 KB raw)
assert.ok(!/^\s*(import|export)\b/m.test(sdkCode), 'kampai-sdk.js must not contain ES import/export');
const rawSdk = Buffer.byteLength(sdkCode, 'utf8');
const rawJuice = Buffer.byteLength(juiceCode, 'utf8');
const gzSdk = gzipSync(Buffer.from(sdkCode, 'utf8')).length;
const gzJuice = gzipSync(Buffer.from(juiceCode, 'utf8')).length;
const rawTotal = rawSdk + rawJuice;
const gzTotal = gzSdk + gzJuice;
assert.ok(rawTotal <= 102400, `raw combined ${rawTotal} > 100 KB`);
assert.ok(gzTotal <= 25600, `gzip combined ${gzTotal} > 25 KB`);

function createParam(initial = 0) {
  const ops = [];
  let val = initial;
  let lastStatic = initial;
  const param = {
    get value() { return val; },
    set value(v) { val = v; lastStatic = v; },
    ops,
    setValueAtTime(v, t) { val = v; lastStatic = v; ops.push(['set', v, t]); return this; },
    linearRampToValueAtTime(v, t) { val = v; ops.push(['lin', v, t]); return this; },
    exponentialRampToValueAtTime(v, t) {
      if (v <= 0) throw new RangeError(`exponentialRamp target must be > 0, got ${v}`);
      val = v;
      ops.push(['exp', v, t]);
      return this;
    },
    cancelScheduledValues(t) {
      // Simulate Web Audio spec discarding active automation back to last static value
      val = lastStatic;
      ops.push(['cancel', t]);
      return this;
    },
  };
  return param;
}

function createMockAudioContext() {
  const oscillators = [];
  const gains = [];
  const filters = [];
  const bufferSources = [];
  let now = 10;
  class MockAudioContext {
    constructor() {
      this.state = 'running';
      this.sampleRate = 44100;
      this.destination = { kind: 'destination' };
    }
    get currentTime() { return now; }
    set currentTime(v) { now = v; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    createOscillator() {
      const osc = {
        type: 'sine',
        frequency: createParam(440),
        startedAt: null,
        stoppedAt: null,
        connected: [],
        connect(target) { this.connected.push(target); return target; },
        start(t = now) { this.startedAt = t; },
        stop(t = now) { this.stoppedAt = t; },
      };
      oscillators.push(osc);
      return osc;
    }
    createGain() {
      const g = {
        gain: createParam(1),
        connected: [],
        connect(target) { this.connected.push(target); return target; },
      };
      gains.push(g);
      return g;
    }
    createBiquadFilter() {
      const f = {
        type: 'lowpass',
        frequency: createParam(2000),
        connected: [],
        connect(target) { this.connected.push(target); return target; },
      };
      filters.push(f);
      return f;
    }
    createBuffer(channels, length, sampleRate) {
      const data = new Float32Array(length);
      return { channels, length, sampleRate, getChannelData: () => data };
    }
    createBufferSource() {
      const src = {
        buffer: null,
        startedAt: null,
        stoppedAt: null,
        connected: [],
        connect(target) { this.connected.push(target); return target; },
        start(t = now) { this.startedAt = t; },
        stop(t = now) { this.stoppedAt = t; },
      };
      bufferSources.push(src);
      return src;
    }
  }
  return { MockAudioContext, oscillators, gains, filters, bufferSources, setNow: (v) => { now = v; } };
}

function createDom(opts = {}) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/',
    runScripts: 'dangerously',
  });
  if (opts.storage) {
    for (const [k, v] of Object.entries(opts.storage)) {
      dom.window.localStorage.setItem(k, v);
    }
  }
  if (opts.AudioContext) {
    dom.window.AudioContext = opts.AudioContext;
  }
  if (opts.Audio) {
    dom.window.Audio = opts.Audio;
  }
  dom.window.eval(sdkCode);
  return dom;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// 1. Zero-AudioContext resilience (JSDOM has no AudioContext)
const dom = createDom();
const S = dom.window.KAMPAI.sound;

for (const fn of ['correct', 'wrong', 'timeUp', 'gameOver', 'click', 'hover', 'jump', 'land', 'coin', 'hit', 'dash', 'powerup', 'levelUp', 'bossWarn', 'victory']) {
  assert.equal(typeof S[fn], 'function', `missing KAMPAI.sound.${fn}`);
  assert.doesNotThrow(() => S[fn]());
}
for (const fn of ['play', 'streak', 'countdown', 'setBgmIntensity', 'setSfxVolume', 'getSfxVolume', 'setBgmVolume', 'getBgmVolume', 'isDucked', 'speak', 'speakBilingual', 'stopSpeak', 'fxFlash', 'defaultBgm', 'setBgm', 'bgmStart', 'bgmStop', 'mountToggles']) {
  assert.equal(typeof S[fn], 'function', `missing KAMPAI.sound.${fn}`);
}
assert.equal(dom.window.KAMPAI.version, '2.0.0', 'KAMPAI.version must be 2.0.0');
assert.doesNotThrow(() => S.streak(5));
assert.doesNotThrow(() => S.countdown(3));
assert.equal(S.play('coin', { jitter: 0.06 }), false, 'play() returns false without AudioContext');
assert.equal(S.play('nonexistent-cue'), false, 'play() returns false for unknown cue');
assert.doesNotThrow(() => S.setBgm('arcade').setBgmIntensity(0.8));

// 2. Default volumes, persistence, clamping, and invalid values
assert.equal(S.getSfxVolume(), 1.0, 'default SFX volume is 1.0');
assert.equal(S.getBgmVolume(), 0.8, 'default BGM volume is 0.8');

assert.equal(S.setSfxVolume(0.6), S, 'setSfxVolume returns Sound for chaining');
assert.equal(S.setBgmVolume(0.4), S, 'setBgmVolume returns Sound for chaining');
assert.equal(S.getSfxVolume(), 0.6);
assert.equal(S.getBgmVolume(), 0.4);
assert.equal(dom.window.localStorage.getItem('mr_sfx_vol'), '0.6');
assert.equal(dom.window.localStorage.getItem('mr_bgm_vol'), '0.4');

// Clamping 0..1
S.setSfxVolume(1.8);
S.setBgmVolume(-0.3);
assert.equal(S.getSfxVolume(), 1);
assert.equal(S.getBgmVolume(), 0);
assert.equal(dom.window.localStorage.getItem('mr_sfx_vol'), '1');
assert.equal(dom.window.localStorage.getItem('mr_bgm_vol'), '0');

// Invalid volume inputs must be ignored without corrupting persisted values
S.setSfxVolume(0.55);
S.setBgmVolume(0.35);
for (const bad of [NaN, Infinity, -Infinity, 'abc', '', null, undefined, false, true, {}]) {
  S.setSfxVolume(bad);
  S.setBgmVolume(bad);
  assert.equal(S.getSfxVolume(), 0.55, `invalid SFX volume ${String(bad)} must be ignored`);
  assert.equal(S.getBgmVolume(), 0.35, `invalid BGM volume ${String(bad)} must be ignored`);
}
assert.equal(dom.window.localStorage.getItem('mr_sfx_vol'), '0.55');
assert.equal(dom.window.localStorage.getItem('mr_bgm_vol'), '0.35');

// Fresh reload restores persisted values and falls back on corrupted storage
const domPersisted = createDom({ storage: { mr_sfx_vol: '0.25', mr_bgm_vol: '0.75' } });
assert.equal(domPersisted.window.KAMPAI.sound.getSfxVolume(), 0.25);
assert.equal(domPersisted.window.KAMPAI.sound.getBgmVolume(), 0.75);
domPersisted.window.close();

const domBadStorage = createDom({ storage: { mr_sfx_vol: 'not-a-num', mr_bgm_vol: '2.5' } });
assert.equal(domBadStorage.window.KAMPAI.sound.getSfxVolume(), 1.0, 'corrupt mr_sfx_vol falls back to 1.0');
assert.equal(domBadStorage.window.KAMPAI.sound.getBgmVolume(), 1.0, 'out-of-range mr_bgm_vol clamps to 1.0');
domBadStorage.window.close();

// 3. TTS ducking restores cleanly on onerror, onend, stopSpeak, interrupt, and speakBilingual
const utterances = [];
const spoken = [];
let canceled = 0;
dom.window.SpeechSynthesisUtterance = class {
  constructor(t) { this.text = t; utterances.push(this); }
};
dom.window.speechSynthesis = {
  speaking: false,
  pending: false,
  getVoices: () => [],
  speak(u) { this._last = u; spoken.push(u); },
  cancel() { canceled++; },
};

// onerror
S.speak('apple', 'en-US', false);
assert.equal(S.isDucked(), true);
utterances[utterances.length - 1].onerror?.();
assert.equal(S.isDucked(), false, 'utterance onerror must restore BGM ducking');

// onend
S.speak('cherry', 'en-US', false);
assert.equal(S.isDucked(), true);
utterances[utterances.length - 1].onend?.();
assert.equal(S.isDucked(), false, 'utterance onend must restore BGM ducking');

// stopSpeak
S.speak('banana', 'en-US', false);
assert.equal(S.isDucked(), true);
S.stopSpeak();
assert.equal(S.isDucked(), false, 'stopSpeak must clear ducking state');
assert.ok(canceled >= 1);

// interrupt race: stale utterance onerror/onend must NOT un-duck newer utterance
const beforeIdx = utterances.length;
const spokenBefore = spoken.length;
S.speak('first', 'en-US', false);
assert.equal(S.isDucked(), true);
S.speak('second', 'en-US', true);
assert.equal(S.isDucked(), true);
utterances[beforeIdx].onend?.();
utterances[beforeIdx].onerror?.();
assert.equal(S.isDucked(), true, 'stale utterance must not clear ducking of newer interrupted speak');
await wait(120);
assert.equal(spoken.length, spokenBefore + 2, 'interrupted speak executes after delay');
spoken[spoken.length - 1].onend?.();
assert.equal(S.isDucked(), false, 'new utterance onend clears ducking');

// stopSpeak during interrupt delay cancels pending speak and clears ducking
const preCancelSpoken = spoken.length;
S.speak('will-cancel', 'en-US', true);
assert.equal(S.isDucked(), true);
S.stopSpeak();
assert.equal(S.isDucked(), false);
await wait(120);
assert.equal(spoken.length, preCancelSpoken, 'stopSpeak during interrupt delay must prevent delayed speechSynthesis.speak');

// speakBilingual('both') keeps ducking active across EN -> TH and restores on final onend + onDone
let bilingualDone = 0;
const biStart = spoken.length;
S.speakBilingual('dog', 'สุนัข', { force: 'both', onDone: () => { bilingualDone++; } });
assert.equal(S.isDucked(), true, 'speakBilingual ducks immediately');
await wait(110);
assert.equal(spoken.length, biStart + 1, 'EN utterance spoken first');
spoken[biStart].onend?.();
assert.equal(S.isDucked(), true, 'ducking remains active during gap between EN and TH');
assert.equal(bilingualDone, 0, 'onDone waits until TH finishes');
await wait(310);
assert.equal(spoken.length, biStart + 2, 'TH utterance spoken second');
spoken[biStart + 1].onend?.();
assert.equal(S.isDucked(), false, 'speakBilingual restores ducking on final onend');
assert.equal(bilingualDone, 1, 'onDone called once after TH finishes');

// speakBilingual('th') restores ducking on onerror
let thDone = 0;
const thStart = spoken.length;
S.speakBilingual('cat', 'แมว', { force: 'th', onDone: () => { thDone++; } });
assert.equal(S.isDucked(), true);
await wait(110);
assert.equal(spoken[thStart].text, 'แมว');
spoken[thStart].onerror?.();
assert.equal(S.isDucked(), false, 'speakBilingual restores ducking on onerror');
assert.equal(thDone, 1);

// stopSpeak mid-bilingual prevents TH utterance and restores ducking
let cancelBiDone = 0;
const cancelBiStart = spoken.length;
S.speakBilingual('bird', 'นก', { force: 'both', onDone: () => { cancelBiDone++; } });
await wait(110);
assert.equal(spoken.length, cancelBiStart + 1);
S.stopSpeak();
assert.equal(S.isDucked(), false);
spoken[cancelBiStart].onend?.();
await wait(300);
assert.equal(spoken.length, cancelBiStart + 1, 'TH utterance must not start after stopSpeak');

// Regression: speak(..., false) must not abort speakBilingual during 60ms/180ms setTimeout gaps
let raceBiDone = 0;
const raceBiStart = spoken.length;
S.speakBilingual('sun', 'พระอาทิตย์', { force: 'both', onDone: () => { raceBiDone++; } });
S.speak('intruder-during-60ms', 'en-US', false);
await wait(110);
assert.equal(spoken.length, raceBiStart + 1, 'EN utterance starts without intruder during 60ms gap');
assert.equal(spoken[raceBiStart].text, 'sun');
assert.equal(raceBiDone, 0, 'onDone must not fire early during 60ms gap');
spoken[raceBiStart].onend?.();
// Now inside the 180ms gap between EN and TH (speaking/pending remain false in mock)
S.speak('intruder-during-180ms', 'en-US', false);
assert.equal(raceBiDone, 0, 'onDone must not fire early during 180ms gap');
assert.equal(S.isDucked(), true, 'ducking stays active during 180ms gap');
await wait(310);
assert.equal(spoken.length, raceBiStart + 2, 'TH utterance still runs after 180ms gap');
assert.equal(spoken[raceBiStart + 1].text, 'พระอาทิตย์');
spoken[raceBiStart + 1].onend?.();
assert.equal(raceBiDone, 1, 'onDone fires once after full bilingual sequence completes');
assert.equal(S.isDucked(), false, 'ducking clears after full bilingual sequence completes');

// Regression: speak(..., false) must not cancel speak(..., true) during its 90ms delay,
// and stopSpeak() must clear _speakPending so subsequent speak(..., false) runs.
const delayStart = spoken.length;
S.speak('delayed-interrupt', 'en-US', true);
S.speak('intruder-during-90ms', 'en-US', false);
await wait(120);
assert.equal(spoken.length, delayStart + 1, 'only delayed interrupt utterance speaks');
assert.equal(spoken[delayStart].text, 'delayed-interrupt');
S.stopSpeak();
const afterStopStart = spoken.length;
S.speak('after-stop', 'en-US', false);
assert.equal(spoken.length, afterStopStart + 1, 'stopSpeak clears _speakPending so non-interrupt speak proceeds');
spoken[afterStopStart].onend?.();
assert.equal(S.isDucked(), false);

// mountToggles smoke test (backward compatibility)
S.mountToggles();
for (const id of ['kbtn-sfx', 'kbtn-tts', 'kbtn-bgm', 'kbtn-voice']) {
  assert.ok(dom.window.document.getElementById(id), `mountToggles should create #${id}`);
}
dom.window.close();

// 4. Mock AudioContext verification: sfxVol, bgmVol, streak scale, ducking gain ramp, intensity
const mock = createMockAudioContext();
const audioDom = createDom({ AudioContext: mock.MockAudioContext });
const A = audioDom.window.KAMPAI.sound;
const aUtterances = [];
audioDom.window.SpeechSynthesisUtterance = class {
  constructor(t) { this.text = t; aUtterances.push(this); }
};
audioDom.window.speechSynthesis = {
  speaking: false,
  pending: false,
  getVoices: () => [],
  speak(u) { this._last = u; },
  cancel() {},
};

// play() scales oscillator gain by sfxVol
A.setSfxVolume(1.0);
assert.equal(A.play('click', { jitter: 0 }), true);
const fullPeak = Math.max(...mock.gains[mock.gains.length - 1].gain.ops.filter((o) => o[0] === 'exp').map((o) => o[1]));
const gBefore = mock.gains.length;
A.setSfxVolume(0.5);
assert.equal(A.play('click', { jitter: 0 }), true);
const halfPeak = Math.max(...mock.gains[gBefore].gain.ops.filter((o) => o[0] === 'exp').map((o) => o[1]));
assert.ok(Math.abs(halfPeak - fullPeak * 0.5) < 1e-6, `expected half peak ${fullPeak * 0.5}, got ${halfPeak}`);

// play() with sfxVol === 0 emits no oscillators and returns false
const oscCountMuted = mock.oscillators.length;
A.setSfxVolume(0);
assert.equal(A.play('coin'), false);
assert.equal(mock.oscillators.length, oscCountMuted, 'muted sfxVol must not schedule oscillators');

// pitch option scales oscillator frequency deterministically when jitter is 0
A.setSfxVolume(1.0);
const oscBaseIdx = mock.oscillators.length;
A.play('click', { jitter: 0, pitch: 1 });
const baseFreq = mock.oscillators[oscBaseIdx].frequency.value;
const oscPitchedIdx = mock.oscillators.length;
A.play('click', { jitter: 0, pitch: 1.5 });
assert.ok(Math.abs(mock.oscillators[oscPitchedIdx].frequency.value - baseFreq * 1.5) < 1e-6, 'pitch multiplier scales frequency');

// streak() climbs C-major pentatonic scale and caps at step 10, scaling gain by sfxVol
const streakFreqs = [];
for (let c = 1; c <= 12; c++) {
  const idx = mock.oscillators.length;
  A.streak(c);
  streakFreqs.push(mock.oscillators[idx].frequency.value);
}
for (let i = 1; i < 10; i++) {
  assert.ok(streakFreqs[i] > streakFreqs[i - 1], `streak(${i + 1}) must be higher than streak(${i})`);
}
assert.equal(streakFreqs[9], streakFreqs[10], 'streak(11) caps at step 10');
assert.equal(streakFreqs[9], streakFreqs[11], 'streak(12) caps at step 10');

const streakGainIdx = mock.gains.length;
A.setSfxVolume(0.25);
A.streak(3);
const streakPeakLow = Math.max(...mock.gains[streakGainIdx].gain.ops.filter((o) => o[0] === 'exp').map((o) => o[1]));
const streakGainFullIdx = mock.gains.length;
A.setSfxVolume(1.0);
A.streak(3);
const streakPeakFull = Math.max(...mock.gains[streakGainFullIdx].gain.ops.filter((o) => o[0] === 'exp').map((o) => o[1]));
assert.ok(Math.abs(streakPeakLow - streakPeakFull * 0.25) < 1e-6, 'streak() scales gain by sfxVol');

// countdown(3), countdown(1), countdown(0) produce ascending pitches
const cdFreq = (n) => {
  const i = mock.oscillators.length;
  A.countdown(n);
  return mock.oscillators[i].frequency.value;
};
assert.ok(cdFreq(1) > cdFreq(3), 'countdown(1) higher than countdown(3)');
assert.ok(cdFreq(0) > cdFreq(1), 'countdown(0) GO chime higher than countdown(1)');

// All 17 cues run cleanly with mock AudioContext
for (const cue of ['correct', 'wrong', 'timeUp', 'gameOver', 'click', 'hover', 'jump', 'land', 'coin', 'hit', 'dash', 'powerup', 'levelUp', 'bossWarn', 'victory', 'streak', 'countdown']) {
  assert.equal(A.play(cue), true, `play('${cue}') must succeed with AudioContext`);
}

// BGM presets ('arcade', 'adventure', 'boss'), bgmVol scaling, setBgmIntensity(), and ducking to 0.25x
const bgmGainsBefore = mock.gains.length;
A.setBgmVolume(0.5);
A.setBgm('arcade').setBgmIntensity(0.1).bgmStart();
// Signal chain: tonal _bgmNote -> _bgmFilter(lowpass) -> _bgmGain -> destination
const bgmFilter = mock.filters[0];
const bgmGain = mock.gains.slice(bgmGainsBefore).find((g) => g.connected.some((c) => c.kind === 'destination'));
assert.ok(bgmGain, 'BGM gain node created and routed to destination');
assert.ok(bgmFilter.connected.includes(bgmGain), 'tonal lowpass filter routes into master BGM gain');
const startLinOp = bgmGain.gain.ops.filter((o) => o[0] === 'lin').pop();
const expectedFullBgm = 0.07 * 0.5;
assert.ok(Math.abs(startLinOp[1] - expectedFullBgm) < 1e-6, `BGM start gain expected ${expectedFullBgm}, got ${startLinOp[1]}`);

// Fix #4: _applyBgmVolume reads g.value BEFORE cancelScheduledValues (no snap back to 0.0001 mid-ramp)
bgmGain.gain.setValueAtTime(0.0001, 10);
bgmGain.gain.linearRampToValueAtTime(0.03, 12); // val=0.03, lastStatic=0.0001
mock.setNow(12);
A.speak('hello', 'en-US', false);
assert.equal(A.isDucked(), true);
const duckOps = bgmGain.gain.ops.slice(-3);
assert.equal(duckOps[0][0], 'cancel');
assert.equal(duckOps[1][0], 'set');
assert.ok(Math.abs(duckOps[1][1] - 0.03) < 1e-6, `duck ramp must anchor at pre-cancel value 0.03, got ${duckOps[1][1]}`);
const duckLinOp = duckOps[2];
assert.ok(Math.abs(duckLinOp[1] - expectedFullBgm * 0.25) < 1e-6, `ducked BGM gain expected ${expectedFullBgm * 0.25}, got ${duckLinOp[1]}`);
assert.ok(Math.abs((duckLinOp[2] - 12) - 0.12) < 1e-6, `duck ramp duration expected 0.12s, got ${duckLinOp[2] - 12}`);

mock.setNow(13);
aUtterances[aUtterances.length - 1].onend?.();
assert.equal(A.isDucked(), false);
const restoreLinOp = bgmGain.gain.ops.filter((o) => o[0] === 'lin').pop();
assert.ok(Math.abs(restoreLinOp[1] - expectedFullBgm) < 1e-6, `restored BGM gain expected ${expectedFullBgm}, got ${restoreLinOp[1]}`);
assert.ok(Math.abs((restoreLinOp[2] - 13) - 0.30) < 1e-6, `restore ramp duration expected 0.30s, got ${restoreLinOp[2] - 13}`);

// setBgmVolume updates active BGM gain immediately and respects ducking
mock.setNow(14);
A.setBgmVolume(0.8);
const volUpdateOp = bgmGain.gain.ops.filter((o) => o[0] === 'lin').pop();
assert.ok(Math.abs(volUpdateOp[1] - 0.07 * 0.8) < 1e-6, 'setBgmVolume updates active BGM gain');

// setBgmIntensity scales filter cutoff and adds harmony/percussion voices
const lowCut = bgmFilter.frequency.value;
A.setBgmIntensity(0.95);
assert.ok(bgmFilter.frequency.value > lowCut, 'higher BGM intensity opens lowpass cutoff');
const oscBeforeHigh = mock.oscillators.length;
const bufBeforeHigh = mock.bufferSources.length;
for (const preset of ['arcade', 'adventure', 'boss']) {
  A.bgmStop();
  A.setBgm(preset).setBgmIntensity(1.0).bgmStart();
}
assert.ok(mock.oscillators.length > oscBeforeHigh, 'arcade/adventure/boss schedule multi-voice oscillators');
assert.ok(mock.bufferSources.length > bufBeforeHigh, 'high-intensity presets emit filtered percussion pulse');

// Fix #3: _bgmNoise() highpass chain connects directly to _bgmGain, bypassing tonal lowpass _bgmFilter
const hiHatSrc = mock.bufferSources[mock.bufferSources.length - 1];
const hiHatHp = hiHatSrc.connected[0];
assert.equal(hiHatHp.type, 'highpass', 'hi-hat noise passes through highpass filter');
const hiHatGain = hiHatHp.connected[0];
assert.ok(hiHatGain.connected.includes(bgmGain), 'hi-hat gain routes directly to master _bgmGain');
assert.ok(!hiHatGain.connected.includes(bgmFilter), 'hi-hat gain must bypass tonal lowpass _bgmFilter');

// Fix #4: bgmStop reads g.value BEFORE cancelScheduledValues
bgmGain.gain.setValueAtTime(0.0001, 14);
bgmGain.gain.linearRampToValueAtTime(0.025, 15); // val=0.025, lastStatic=0.0001
mock.setNow(15);
A.bgmStop();
const stopOps = bgmGain.gain.ops.slice(-3);
assert.equal(stopOps[0][0], 'cancel');
assert.equal(stopOps[1][0], 'set');
assert.ok(Math.abs(stopOps[1][1] - 0.025) < 1e-6, `bgmStop ramp must anchor at pre-cancel value 0.025, got ${stopOps[1][1]}`);

// Fix #4 (cancelAndHoldAtTime path): preferred when supported on AudioParam
let holdCalls = 0;
bgmGain.gain.cancelAndHoldAtTime = (t) => { holdCalls++; bgmGain.gain.ops.push(['hold', t]); };
A.setBgm('arcade').bgmStart();
const beforeHold = holdCalls;
A.bgmStop();
assert.equal(holdCalls, beforeHold + 1, 'bgmStop uses cancelAndHoldAtTime when available');
delete bgmGain.gain.cancelAndHoldAtTime;

// Fix #1: Default _bgmIntensity === 0 preserves original calm BPM (88), 2000Hz cutoff, and zero percussion
const calmMock = createMockAudioContext();
const calmDom = createDom({ AudioContext: calmMock.MockAudioContext });
const calmTimers = [];
let calmClears = 0;
const origSetTimeout = calmDom.window.setTimeout;
const origClearTimeout = calmDom.window.clearTimeout;
calmDom.window.setTimeout = (fn, ms) => {
  const id = calmTimers.length + 1;
  calmTimers.push({ id, fn, ms, cleared: false });
  return id;
};
calmDom.window.clearTimeout = (id) => {
  calmClears++;
  const t = calmTimers.find((x) => x.id === id);
  if (t) t.cleared = true;
};
const C = calmDom.window.KAMPAI.sound;
C.setBgm('calm').bgmStart();
const expectedCalmMs = (60 / 88 / 2) * 1000;
assert.ok(Math.abs(calmTimers[0].ms - expectedCalmMs) < 1e-6, `calm default step ms expected ${expectedCalmMs}, got ${calmTimers[0].ms}`);
assert.equal(calmMock.filters[0].frequency.value, 2000, 'default calm lowpass cutoff must remain 2000 Hz');
for (let step = 0; step < 8; step++) {
  calmTimers[calmTimers.length - 1].fn();
}
assert.equal(calmMock.bufferSources.length, 0, 'default calm preset must emit zero noise hi-hats');
assert.equal(calmMock.oscillators.filter((o) => o.frequency.value === 120).length, 0, 'default calm preset must emit zero kick drums');

// Fix #2: Repeated/ramped setBgmIntensity() calls never clear/starve the scheduled BGM timer
const clearsBefore = calmClears;
const oscsBefore = calmMock.oscillators.length;
const pendingBefore = calmTimers[calmTimers.length - 1];
for (let i = 0; i < 20; i++) C.setBgmIntensity(0.5);
for (let i = 1; i <= 90; i++) C.setBgmIntensity(i / 100);
assert.equal(calmClears, clearsBefore, 'setBgmIntensity must not cancel/starve BGM timer');
assert.equal(pendingBefore.cleared, false);
pendingBefore.fn();
assert.ok(calmMock.oscillators.length > oscsBefore, 'BGM keeps ticking through continuous intensity ramps');
const expectedFastMs = (60 / (88 * (1 + 0.9 * 0.25)) / 2) * 1000;
assert.ok(Math.abs(calmTimers[calmTimers.length - 1].ms - expectedFastMs) < 1e-6, `next tick reflects updated intensity tempo ${expectedFastMs}, got ${calmTimers[calmTimers.length - 1].ms}`);
C.bgmStop();
calmDom.window.setTimeout = origSetTimeout;
calmDom.window.clearTimeout = origClearTimeout;
calmDom.window.close();

// mp3 BGM mode scales _bgmAudio.volume by bgmVol and ducks to 0.25x
let fakeAudio = null;
class MockAudio {
  constructor(url) {
    this.url = url;
    this.loop = false;
    this.volume = 1;
    this.paused = true;
    fakeAudio = this;
  }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}
const mp3Dom = createDom({ AudioContext: mock.MockAudioContext, Audio: MockAudio });
const M = mp3Dom.window.KAMPAI.sound;
mp3Dom.window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
mp3Dom.window.speechSynthesis = { speaking: false, pending: false, getVoices: () => [], speak(u) { this._u = u; }, cancel() {} };
M.setBgmVolume(0.5);
M.setBgmUrl('https://example.com/theme.mp3').bgmStart();
assert.ok(fakeAudio, 'mp3 audio element created');
assert.ok(Math.abs(fakeAudio.volume - 0.45 * 0.5) < 1e-6, `mp3 volume expected ${0.45 * 0.5}, got ${fakeAudio.volume}`);
M.speak('hi', 'en-US', false);
await wait(190);
assert.ok(Math.abs(fakeAudio.volume - 0.45 * 0.5 * 0.25) < 0.01, `ducked mp3 volume expected ${0.45 * 0.5 * 0.25}, got ${fakeAudio.volume}`);
M.stopSpeak();
await wait(390);
assert.ok(Math.abs(fakeAudio.volume - 0.45 * 0.5) < 0.01, `restored mp3 volume expected ${0.45 * 0.5}, got ${fakeAudio.volume}`);
M.bgmStop();

audioDom.window.close();
mp3Dom.window.close();

console.log(`✅ kampai-audio-v2 passed (sdk=${rawSdk}B/${gzSdk}B gz, juice=${rawJuice}B/${gzJuice}B gz, combined=${rawTotal}B/${gzTotal}B gz)`);
