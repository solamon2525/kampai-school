#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataPath = path.join(root, 'public/games/thai/thai-vocab-hub/data.js');
const htmlPath = path.join(root, 'public/games/thai/thai-vocab-meaning-p4-media.html');

const dataSrc = fs.readFileSync(dataPath, 'utf8');
const htmlSrc = fs.readFileSync(htmlPath, 'utf8');

// Extract the ThaiVocabMeaningQuizCore script block from HTML
const scriptMatches = [...htmlSrc.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const coreScriptMatch = scriptMatches.find((m) => m[1].includes('ThaiVocabMeaningQuizCore'));
assert.ok(coreScriptMatch, 'ThaiVocabMeaningQuizCore script block must exist in HTML');

const context = {
  window: {},
  globalThis: null,
  Set,
  Map,
  Array,
  Object,
  String,
  Number,
  Boolean,
  Math,
  RegExp
};
context.globalThis = context.window;

vm.runInNewContext(dataSrc, context);
vm.runInNewContext(coreScriptMatch[1], context);

const gameData = context.window.GAME_DATA;
const core = context.window.ThaiVocabMeaningQuizCore;
assert.ok(gameData && gameData.words, 'GAME_DATA.words must be loaded');
assert.ok(core && typeof core.buildCategoryBank === 'function', 'buildCategoryBank must be exported');

const CATEGORIES = ['synonym', 'meaning', 'word_from_meaning', 'mixed_cats'];
const allIds = new Set();
let totalQuestions = 0;

for (const cat of CATEGORIES) {
  const bank = core.buildCategoryBank(gameData, cat, 50);
  assert.equal(bank.length, 50, `Category ${cat} must produce exactly 50 questions (got ${bank.length})`);

  const catPrompts = new Set();
  for (let i = 0; i < bank.length; i += 1) {
    const q = bank[i];
    totalQuestions += 1;

    assert.ok(q.id && typeof q.id === 'string', `${cat}[${i}] must have string id`);
    assert.ok(!allIds.has(q.id), `Duplicate question id: ${q.id}`);
    allIds.add(q.id);

    assert.ok(q.prompt && q.prompt.trim().length > 0, `${q.id} prompt must be non-empty`);
    assert.ok(!catPrompts.has(q.prompt), `${q.id} duplicate prompt in ${cat}: ${q.prompt}`);
    catPrompts.add(q.prompt);

    assert.equal(q.choices.length, 4, `${q.id} must have exactly 4 choices`);
    const okCount = q.choices.filter((c) => c.ok === true).length;
    assert.equal(okCount, 1, `${q.id} must have exactly 1 ok: true choice (got ${okCount})`);

    const choiceTexts = new Set();
    const choiceNormMeanings = new Set();
    for (const c of q.choices) {
      const t = String(c.text || '').trim();
      assert.ok(t.length > 0, `${q.id} choice text must be non-empty`);
      const nt = core.normalizeText(t);
      assert.ok(!choiceTexts.has(nt), `${q.id} duplicate choice text: ${t}`);
      choiceTexts.add(nt);

      if (c.normMeaning) {
        assert.ok(
          !choiceNormMeanings.has(c.normMeaning),
          `${q.id} distractor shares normalized meaning "${c.normMeaning}" with another choice`
        );
        choiceNormMeanings.add(c.normMeaning);
      }
    }

    if (cat === 'synonym') {
      const okChoice = q.choices.find((c) => c.ok);
      for (const c of q.choices) {
        if (c.ok) continue;
        if (q.targetCluster && c.cluster) {
          assert.notEqual(
            c.cluster,
            q.targetCluster,
            `${q.id} synonym distractor "${c.text}" shares cluster "${q.targetCluster}"`
          );
        }
        if (okChoice && okChoice.normMeaning && c.normMeaning) {
          assert.notEqual(
            c.normMeaning,
            okChoice.normMeaning,
            `${q.id} synonym distractor "${c.text}" shares meaning "${okChoice.normMeaning}"`
          );
        }
      }
    }
  }
}

assert.equal(totalQuestions, 200, 'Total questions across 4 categories must be 200');
const combined = core.buildCategoryBank(gameData, 'all', 50);
assert.equal(combined.length, 200, 'Combined "all" bank must contain all 200 questions');

console.log(`✅ PASS: Verified ${totalQuestions} unique questions (50 per category × 4 categories), 4 unique choices each, 1 ok:true each, zero meaning/synonym collisions.`);
