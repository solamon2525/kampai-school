#!/usr/bin/env node
/**
 * Strict quality gate & audit script for Thai Vocab Hub datasets.
 * Usage:
 *   node scripts/audit-thai-vocab-strict.mjs [--strict] [--slugs=a,b] [--core-dupes] [--json]
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DEFAULT_DATA_DIR = 'public/games/thai/thai-vocab-hub/data';

const GRAPHEME_SEGMENTER = new Intl.Segmenter('th', { granularity: 'grapheme' });

const PLACEHOLDER_MEANING_RE = /คำศัพท์ในบทเรียนกลุ่มสาระ|คำศัพท์คัดเลือกเข้าสู่หมวด/;
const ROYAL_PREFIX_CAP_RE = /^(พระ|สมเด็จ|เฝ้า)/;
const ROYAL_LEXICON_RE = /พระ|ราช|เสด็จ|ทรง|ตรัส|ประทับ|เสวย|ถวาย|โปรด|กราบ|บรม|กษัตริย์|สวรรคต|ประชวร|บรรทม|สรง|ดำเนิน|พระราช/;
const ROYAL_BANNED_RE = /กิจกรรมลูกเสือ|รูปทรงเรขาคณิต/;
const LEADING_RE = /(?:ห[งญนมยรลว]|อย|[ขฉถผฝศษสหกจฎฏดตบปอ][งญนมยรลว])/;
const LEADING_BANNED_RE = /หลักฐานทาง|หน้าที่พลเมือง|หน่วยประมวลผล|หมายเลขฉุกเฉิน/;
const BLEND_RE = /(?:[กขคตปผพ][รลว]|ทร|ศร|สร|ซร|จร)/;
const SIMPLE_VOWEL_RE = /[ะาิีึืุูเแโใไำฤฦ]/g;
const KNOWN_ONE_SYLLABLE = new Set([
  'สแควร์',
  'เคลียร์',
  'สเปรย์',
  'แกรนด์',
  'สคริปต์',
  'พรอมต์',
  'แฟรงก์',
]);

export const CORE_GRAMMAR_SLUGS = [
  'misspelled',
  'homophones',
  'classifiers',
  'royal',
  'idioms',
  'blends',
  'leading',
  'spelling',
  'synonyms',
  'antonyms',
  'livedead',
  'reduplication',
  'vowel-morph',
  'loanwords',
];

export function graphemeCount(word) {
  return [...GRAPHEME_SEGMENTER.segment(String(word ?? ''))].length;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isPlaceholderMeaning(meaning, word) {
  const trimmed = meaning.trim();
  if (!trimmed || trimmed === word.trim()) return true;
  if (PLACEHOLDER_MEANING_RE.test(trimmed)) return true;
  if (/^หมายถึง\s+\S+$/.test(trimmed)) return true;
  if (word.trim() && new RegExp(`หมายถึง\\s+${escapeRegExp(word.trim())}$`).test(trimmed)) {
    return true;
  }
  return false;
}

function loadJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

export function auditVocabStrict({
  dataDir = DEFAULT_DATA_DIR,
  targetSlugs = null,
  checkCoreDuplicates = false,
} = {}) {
  const resolvedDataDir = resolve(ROOT, dataDir);
  const categoriesPath = join(resolvedDataDir, 'categories.json');

  let slugs;
  if (Array.isArray(targetSlugs) && targetSlugs.length > 0) {
    slugs = [...targetSlugs];
  } else if (existsSync(categoriesPath)) {
    const categories = loadJson(categoriesPath);
    slugs = categories.map((c) => c.slug);
  } else {
    throw new Error(`categories.json not found at ${categoriesPath}`);
  }

  const errors = [];
  const warnings = [];
  const stats = {};
  const loadedBySlug = new Map();

  for (const slug of slugs) {
    const wordPath = join(resolvedDataDir, 'words', `${slug}.json`);
    const catStats = {
      total: 0,
      approved: 0,
      quarantined: 0,
      errors: 0,
      warnings: 0,
      placeholderMeanings: 0,
      lengthViolations: 0,
      categoryViolations: 0,
      readingViolations: 0,
      metadataViolations: 0,
    };

    const addError = (msg, categoryField = null) => {
      errors.push(msg);
      catStats.errors += 1;
      if (categoryField && categoryField in catStats) {
        catStats[categoryField] += 1;
      }
    };

    if (!existsSync(wordPath)) {
      addError(`[${slug}] ไม่พบไฟล์ words/${slug}.json`);
      stats[slug] = catStats;
      continue;
    }

    const items = loadJson(wordPath);
    if (!Array.isArray(items)) {
      addError(`[${slug}] ข้อมูลใน words/${slug}.json ต้องเป็น array`);
      stats[slug] = catStats;
      continue;
    }

    loadedBySlug.set(slug, items);
    catStats.total = items.length;
    const approvedItems = [];

    for (const [idx, item] of items.entries()) {
      const loc = `${slug}[${idx}]`;
      if (!item || typeof item !== 'object') {
        addError(`${loc}: รายการไม่ใช่ object`);
        continue;
      }

      const status = item.content_status ?? 'approved';
      if (status === 'quarantined') {
        catStats.quarantined += 1;
        continue;
      }

      catStats.approved += 1;
      approvedItems.push({ item, loc });

      const word = typeof item.word === 'string' ? item.word.trim() : '';
      const reading = typeof item.reading === 'string' ? item.reading.trim() : '';
      const meaning = typeof item.meaning === 'string' ? item.meaning.trim() : '';

      if (!word) {
        addError(`${loc}: word ว่าง`);
        continue;
      }
      if (!reading) {
        addError(`${loc} ("${word}"): reading ว่าง`, 'readingViolations');
      }
      if (!meaning) {
        addError(`${loc} ("${word}"): meaning ว่าง`, 'placeholderMeanings');
      } else if (isPlaceholderMeaning(meaning, word)) {
        addError(
          `${loc} ("${word}"): พบ meaning แบบ placeholder ("${meaning}")`,
          'placeholderMeanings'
        );
      }

      const gCount = graphemeCount(word);
      if (slug !== 'idioms') {
        const maxLen = slug === 'royal' && ROYAL_PREFIX_CAP_RE.test(word) ? 22 : 14;
        if (gCount > maxLen) {
          addError(
            `${loc} ("${word}"): ความยาว ${gCount} graphemes เกินกำหนด <= ${maxLen}`,
            'lengthViolations'
          );
        }
      }

      if (slug === 'royal') {
        const combined = `${word} ${meaning}`;
        if (ROYAL_BANNED_RE.test(combined) || !ROYAL_LEXICON_RE.test(combined)) {
          addError(
            `${loc} ("${word}"): ไม่เข้าเกณฑ์คำราชาศัพท์ที่ถูกต้อง`,
            'categoryViolations'
          );
        }
      } else if (slug === 'leading') {
        if (LEADING_BANNED_RE.test(word) || !LEADING_RE.test(word)) {
          addError(
            `${loc} ("${word}"): ไม่เข้าเกณฑ์คำอักษรนำที่ถูกต้อง`,
            'categoryViolations'
          );
        }
      } else if (slug === 'blends') {
        if (!BLEND_RE.test(word)) {
          addError(
            `${loc} ("${word}"): ไม่พบอักษรควบกล้ำที่ถูกต้อง`,
            'categoryViolations'
          );
        }
      }

      if (reading && gCount >= 6 && !reading.includes('-') && !KNOWN_ONE_SYLLABLE.has(word)) {
        const simpleVowels = word.match(SIMPLE_VOWEL_RE) || [];
        if (simpleVowels.length > 1 || (reading === word && word.length >= 7) || word.includes(' ')) {
          addError(
            `${loc} ("${word}"): คำอ่านหลายพยางค์ต้องคั่นด้วยขีดกลาง (reading="${reading}")`,
            'readingViolations'
          );
        }
      }
    }

    if (slug === 'homophones') {
      const groups = new Map();
      for (const { item } of approvedItems) {
        const r = typeof item.reading === 'string' ? item.reading.trim() : '';
        if (!groups.has(r)) groups.set(r, []);
        groups.get(r).push(item);
      }
      for (const [r, group] of groups) {
        if (group.length < 2 && !group[0]?.category_evidence) {
          addError(
            `[${slug}] คำอ่าน "${r}" ต้องมีอย่างน้อย 2 คำ หรือมี category_evidence`,
            'metadataViolations'
          );
        }
      }
    }

    if (slug === 'synonyms') {
      const groups = new Map();
      for (const { item } of approvedItems) {
        const key = typeof item.synonym_group === 'string' ? item.synonym_group.trim() : '';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(item);
      }
      for (const [groupKey, members] of groups) {
        if (!groupKey || members.length < 2) {
          addError(
            `[${slug}] synonym_group "${groupKey || '(ว่าง)'}" มีสมาชิกไม่ครบ >= 2 (พบ ${members.length})`,
            'metadataViolations'
          );
        }
      }
    }

    if (slug === 'antonyms') {
      const groups = new Map();
      for (const { item } of approvedItems) {
        const key = typeof item.pair_id === 'string' ? item.pair_id.trim() : '';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(item);
      }
      for (const [pairId, members] of groups) {
        if (!pairId || members.length < 2) {
          addError(
            `[${slug}] pair_id "${pairId || '(ว่าง)'}" มีสมาชิกไม่ครบ >= 2 (พบ ${members.length})`,
            'metadataViolations'
          );
        }
      }
    }

    if (slug === 'royal') {
      const visualPilotCount = approvedItems.filter(({ item }) => Boolean(item.image_url)).length;
      if (visualPilotCount !== 25) {
        addError(
          `[royal] pilot ภาพประกอบต้องมี 25 คำ (พบ ${visualPilotCount})`,
          'metadataViolations'
        );
      }
    }

    stats[slug] = catStats;
  }

  if (checkCoreDuplicates) {
    const auditedSet = new Set(slugs);
    const byWord = new Map();

    for (const coreSlug of CORE_GRAMMAR_SLUGS) {
      let items = loadedBySlug.get(coreSlug);
      if (!items) {
        const corePath = join(resolvedDataDir, 'words', `${coreSlug}.json`);
        if (!existsSync(corePath)) continue;
        items = loadJson(corePath);
      }
      if (!Array.isArray(items)) continue;

      for (const item of items) {
        if (!item || item.content_status === 'quarantined') continue;
        const w = typeof item.word === 'string' ? item.word.trim() : '';
        if (!w) continue;
        if (!byWord.has(w)) byWord.set(w, new Set());
        byWord.get(w).add(coreSlug);
      }
    }

    for (const [word, slugSet] of byWord) {
      if (slugSet.size <= 1) continue;
      const slugList = [...slugSet];
      if (!Array.isArray(targetSlugs) || slugList.some((s) => auditedSet.has(s))) {
        errors.push(`[core-duplicate] คำ "${word}" ซ้ำข้ามหมวดหลัก: ${slugList.join(', ')}`);
      }
    }
  }

  return { errors, warnings, stats };
}

function parseCliArgs(argv) {
  const strict = argv.includes('--strict');
  const checkCoreDuplicates = argv.includes('--core-dupes');
  const json = argv.includes('--json');
  const slugsArg = argv.find((a) => a.startsWith('--slugs='));
  const targetSlugs = slugsArg
    ? slugsArg
        .slice('--slugs='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : null;
  return { strict, checkCoreDuplicates, json, targetSlugs };
}

const isMain =
  process.argv[1] &&
  resolve(process.argv[1]).toLowerCase() === resolve(fileURLToPath(import.meta.url)).toLowerCase();

if (isMain) {
  const { strict, checkCoreDuplicates, json, targetSlugs } = parseCliArgs(process.argv.slice(2));
  const result = auditVocabStrict({ targetSlugs, checkCoreDuplicates });

  if (json) {
    console.log(
      JSON.stringify(
        {
          stats: result.stats,
          errorCount: result.errors.length,
          warningCount: result.warnings.length,
          errors: result.errors,
          warnings: result.warnings,
        },
        null,
        2
      )
    );
  } else {
    console.log('\n🔎 Thai Vocab Hub Strict Quality Audit\n');
    console.log(
      '  slug             | approved / total | errors | placeholder | length | category | reading | meta'
    );
    console.log(
      '  -----------------+------------------+--------+-------------+--------+----------+---------+-----'
    );
    for (const [slug, s] of Object.entries(result.stats)) {
      console.log(
        `  ${slug.padEnd(16)} | ${String(s.approved).padStart(4)} / ${String(s.total).padEnd(9)} | ${String(s.errors).padStart(6)} | ${String(s.placeholderMeanings).padStart(11)} | ${String(s.lengthViolations).padStart(6)} | ${String(s.categoryViolations).padStart(8)} | ${String(s.readingViolations).padStart(7)} | ${String(s.metadataViolations).padStart(4)}`
      );
    }

    if (result.warnings.length > 0) {
      console.log(`\n⚠️  ${result.warnings.length} warning(s):`);
      result.warnings.slice(0, 30).forEach((w) => console.log('  ', w));
      if (result.warnings.length > 30) {
        console.log(`   ... and ${result.warnings.length - 30} more`);
      }
    }

    if (result.errors.length > 0) {
      console.log(`\n❌ ${result.errors.length} error(s):`);
      result.errors.slice(0, 50).forEach((e) => console.log('  ', e));
      if (result.errors.length > 50) {
        console.log(`   ... and ${result.errors.length - 50} more`);
      }
    } else {
      console.log('\n✅ 0 strict quality errors found.');
    }
  }

  if (strict && result.errors.length > 0) {
    process.exit(1);
  }
}
