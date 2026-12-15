#!/usr/bin/env node
/**
 * Validates story-articles.json against approved Grade 4 vocabulary entries
 * in public/games/thai/thai-vocab-hub/data/words/*.json and compiles
 * public/games/thai/thai-vocab-hub/story-articles.js.
 *
 * Usage:
 *   node scripts/build-story-articles.mjs
 *   node scripts/build-story-articles.mjs --check
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const HUB_DIR = join(ROOT, 'public/games/thai/thai-vocab-hub');
const DATA_DIR = join(HUB_DIR, 'data');
const WORDS_DIR = join(DATA_DIR, 'words');
const CATEGORIES_PATH = join(DATA_DIR, 'categories.json');
const STORIES_JSON_PATH = join(DATA_DIR, 'story-articles.json');
const STORIES_JS_PATH = join(HUB_DIR, 'story-articles.js');

function loadJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

export function buildStories({ checkOnly = process.argv.includes('--check') } = {}) {
  const categories = loadJson(CATEGORIES_PATH);
  const categoryTitleBySlug = new Map(categories.map((c) => [c.slug, c.title]));
  const p4IndexByCategory = new Map();

  for (const cat of categories) {
    const wordFile = join(WORDS_DIR, `${cat.slug}.json`);
    if (!existsSync(wordFile)) continue;
    const raw = loadJson(wordFile);
    const list = Array.isArray(raw) ? raw : raw.words || [];
    const approvedP4 = list.filter((item) => item && item.grade === 'ป.4' && item.content_status !== 'quarantined');
    p4IndexByCategory.set(cat.slug, approvedP4);
  }

  const rawDoc = loadJson(STORIES_JSON_PATH);
  const stories = Array.isArray(rawDoc.stories) ? rawDoc.stories : [];
  const errors = [];
  const seenIds = new Set();
  const coveredCategories = new Set();

  const compiledStories = stories.map((story, idx) => {
    const label = story?.id || `story#${idx + 1}`;
    if (!story.id || seenIds.has(story.id)) {
      errors.push(`${label}: duplicate or missing id`);
    }
    seenIds.add(story.id);

    if (!categoryTitleBySlug.has(story.vocabCategorySlug)) {
      errors.push(`${label}: unknown vocabCategorySlug "${story.vocabCategorySlug}"`);
    } else {
      coveredCategories.add(story.vocabCategorySlug);
    }

    if (!Array.isArray(story.segments) || story.segments.length === 0) {
      errors.push(`${label}: missing segments`);
      return story;
    }

    let plainText = '';
    const vocabList = [];
    const seenVocabInStory = new Set();

    const compiledSegments = story.segments.map((seg, sIdx) => {
      if (typeof seg.text === 'string' && !seg.vocabRef) {
        plainText += seg.text;
        return { text: seg.text };
      }

      const ref = seg.vocabRef;
      if (!ref || !ref.category || !ref.word) {
        errors.push(`${label} segment[${sIdx}]: invalid segment shape`);
        return seg;
      }

      const pool = p4IndexByCategory.get(ref.category) || [];
      const matches = pool.filter((item) => item.word === ref.word);
      const found = ref.reading
        ? matches.find((item) => item.reading === ref.reading)
        : matches[0];

      if (!found) {
        errors.push(`${label} segment[${sIdx}]: vocabRef ${ref.category}/${ref.word}${ref.reading ? ` (${ref.reading})` : ''} not found as approved ป.4 word`);
        const fallbackText = seg.surface || ref.word;
        plainText += fallbackText;
        return { text: fallbackText };
      }

      const surfaceText = seg.surface || found.word;
      if (!surfaceText.includes(found.word)) {
        errors.push(`${label} segment[${sIdx}]: surface "${surfaceText}" does not contain "${found.word}"`);
      }
      plainText += surfaceText;

      const vocabKey = `${ref.category}::${found.word}::${found.reading}`;
      if (!seenVocabInStory.has(vocabKey)) {
        seenVocabInStory.add(vocabKey);
        vocabList.push({
          word: found.word,
          reading: found.reading,
          meaning: found.meaning,
          emoji: found.emoji || '📘',
          pos: found.pos || '',
          indicator_code: found.indicator_code || '',
          category: ref.category,
          categoryTitle: categoryTitleBySlug.get(ref.category) || ref.category,
          grade: 'ป.4',
        });
      }

      return {
        text: surfaceText,
        vocab: {
          word: found.word,
          reading: found.reading,
          meaning: found.meaning,
          emoji: found.emoji || '📘',
          pos: found.pos || '',
          category: ref.category,
          categoryTitle: categoryTitleBySlug.get(ref.category) || ref.category,
        },
      };
    });

    if (vocabList.length < 4) {
      errors.push(`${label}: expected at least 4 approved ป.4 vocab words, got ${vocabList.length}`);
    }
    if (plainText.length < 150 || plainText.length > 265) {
      errors.push(`${label}: plainText length ${plainText.length} out of safe <=5 line budget (150–265 chars)`);
    }

    if (!story.knowledgeTakeaway || !story.knowledgeTakeaway.heading || !story.knowledgeTakeaway.summary) {
      errors.push(`${label}: missing knowledgeTakeaway heading/summary`);
    }

    const fillBlank = Array.isArray(story.practice?.fillBlank) ? story.practice.fillBlank : [];
    const knowledgeCheck = Array.isArray(story.practice?.knowledgeCheck) ? story.practice.knowledgeCheck : [];

    if (fillBlank.length < 2) {
      errors.push(`${label}: expected at least 2 fillBlank practice items`);
    }
    for (const [fIdx, item] of fillBlank.entries()) {
      if (!plainText.includes(item.answer)) {
        errors.push(`${label} fillBlank[${fIdx}]: answer "${item.answer}" not in story plainText`);
      }
      if (!Array.isArray(item.choices) || item.choices.length < 3 || !item.choices.includes(item.answer)) {
        errors.push(`${label} fillBlank[${fIdx}]: choices invalid or missing answer`);
      }
      if (!item.prompt || !item.prompt.includes('____')) {
        errors.push(`${label} fillBlank[${fIdx}]: prompt must include ____ blank marker`);
      }
    }

    if (knowledgeCheck.length < 2) {
      errors.push(`${label}: expected at least 2 knowledgeCheck items`);
    }
    for (const [qIdx, q] of knowledgeCheck.entries()) {
      if (!q.question || !Array.isArray(q.choices) || q.choices.length !== 4 || typeof q.correctIndex !== 'number' || q.correctIndex < 0 || q.correctIndex > 3 || !q.explain) {
        errors.push(`${label} knowledgeCheck[${qIdx}]: invalid 4-choice question or missing explanation`);
      }
    }

    return {
      id: story.id,
      number: idx + 1,
      title: story.title,
      grade: 'ป.4',
      vocabCategorySlug: story.vocabCategorySlug,
      vocabCategoryTitle: categoryTitleBySlug.get(story.vocabCategorySlug) || story.vocabCategorySlug,
      knowledgeDomain: story.knowledgeDomain,
      indicators: story.indicators || [],
      image: story.image,
      imageAlt: story.imageAlt,
      plainText,
      charCount: plainText.length,
      segments: compiledSegments,
      vocabList,
      knowledgeTakeaway: story.knowledgeTakeaway,
      practice: {
        fillBlank,
        knowledgeCheck,
      },
    };
  });

  if (errors.length) {
    console.error(`❌ Story validation failed (${errors.length} error(s)):`);
    for (const err of errors) console.error(`  • ${err}`);
    process.exit(1);
  }

  const payload = {
    version: rawDoc.version || '1.0.0',
    gradeFocus: 'ป.4',
    storyCount: compiledStories.length,
    coveredCategoryCount: coveredCategories.size,
    stories: compiledStories,
  };

  if (checkOnly) {
    if (!existsSync(STORIES_JS_PATH)) {
      console.error('❌ Missing compiled story-articles.js');
      process.exit(1);
    }
    console.log(`✅ Story validation OK: ${compiledStories.length} stories (${coveredCategories.size} vocab categories), all Grade 4 vocab refs & length bounds verified.`);
    return;
  }

  const out = `/* story-articles.js — AUTO-GENERATED by scripts/build-story-articles.mjs — DO NOT EDIT BY HAND */
window.THAI_VOCAB_STORIES = ${JSON.stringify(payload, null, 2)};
`;
  writeFileSync(STORIES_JS_PATH, out, 'utf8');
  console.log(`✅ Built ${STORIES_JS_PATH}`);
  console.log(`   ${compiledStories.length} Grade 4 stories · ${coveredCategories.size} vocab categories covered`);
}

const isMain = process.argv[1] && resolve(process.argv[1]).toLowerCase() === resolve(fileURLToPath(import.meta.url)).toLowerCase();
if (isMain) {
  buildStories();
}
