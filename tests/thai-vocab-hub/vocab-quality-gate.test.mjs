import test from 'node:test';
import assert from 'node:assert/strict';
import { auditVocabStrict } from '../../scripts/audit-thai-vocab-strict.mjs';

test('curated categories pass strict vocabulary quality gate', () => {
  const result = auditVocabStrict({
    targetSlugs: ['royal', 'leading', 'blends', 'difficult', 'loanwords', 'p5-focus'],
  });

  assert.equal(
    result.errors.length,
    0,
    `Expected 0 strict quality errors, got ${result.errors.length}:\n${result.errors.slice(0, 15).join('\n')}`
  );
});
