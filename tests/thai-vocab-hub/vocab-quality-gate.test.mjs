import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CORE_GRAMMAR_SLUGS, auditVocabStrict } from '../../scripts/audit-thai-vocab-strict.mjs';

const WORDS_DIR = 'public/games/thai/thai-vocab-hub/data/words';

function loadApproved(slug) {
  const items = JSON.parse(fs.readFileSync(path.join(WORDS_DIR, `${slug}.json`), 'utf8'));
  return items.filter((item) => item && item.content_status !== 'quarantined');
}

test('curated and core categories pass strict vocabulary quality gate with zero core duplicates', () => {
  const result = auditVocabStrict({
    targetSlugs: [...CORE_GRAMMAR_SLUGS, 'difficult', 'p5-focus'],
    checkCoreDuplicates: true,
  });

  assert.equal(
    result.errors.length,
    0,
    `Expected 0 strict quality errors, got ${result.errors.length}:\n${result.errors.slice(0, 20).join('\n')}`
  );
});

test('expanded 9 core categories meet word count floors and ป.4-ป.6 grade balance targets', () => {
  const floors = {
    misspelled: 245,
    homophones: 235,
    classifiers: 245,
    spelling: 235,
    synonyms: 235,
    antonyms: 235,
    livedead: 235,
    reduplication: 240,
    'vowel-morph': 235,
  };

  for (const [slug, minCount] of Object.entries(floors)) {
    const approved = loadApproved(slug);
    assert.ok(
      approved.length >= minCount,
      `${slug} must have >= ${minCount} approved words, got ${approved.length}`
    );
  }

  const classifiers = loadApproved('classifiers');
  const clfP5 = classifiers.filter((w) => w.grade === 'ป.5').length;
  const clfP6 = classifiers.filter((w) => w.grade === 'ป.6').length;
  assert.ok(clfP5 >= 25, `classifiers must have >= 25 ป.5 words, got ${clfP5}`);
  assert.ok(clfP6 >= 20, `classifiers must have >= 20 ป.6 words, got ${clfP6}`);

  const homophones = loadApproved('homophones');
  const homoP4 = homophones.filter((w) => w.grade === 'ป.4').length;
  assert.ok(homoP4 >= 30, `homophones must have >= 30 ป.4 words, got ${homoP4}`);
});
