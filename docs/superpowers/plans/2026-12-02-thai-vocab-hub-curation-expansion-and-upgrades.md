# Thai Vocab Hub Curation, Expansion & Classroom Upgrades Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clean and separate all 18 vocabulary categories in `public/games/thai/thai-vocab-hub` (zero misclassified words, zero spelling/reading errors, concise practical ป.4–ป.6 words), expand under-populated categories, and add three high-utility classroom features (Smart Dictation, Syllable/Irregular-Spelling Filter, and Teacher Pinned Word Basket).

**Architecture:** First establish an automated strict vocabulary quality gate (`scripts/audit-thai-vocab-strict.mjs`) to catch category contamination, overly long phrases, unhyphenated/typo readings, placeholder meanings, and accidental cross-category duplicates. Next execute data cleanup and curated expansion in `data/words/*.json` rebuilt via `pnpm build:vocab`. Finally add modular non-ES-module IIFE classroom features (`dictation-trainer.js` + Topic View filters & pinned basket in `game.js`/`worksheet-generator.js`) reusing the existing `window.ThaiVocabSheet100` syllable/irregular-spelling helpers.

**Tech Stack:** Vanilla JS (IIFE / `window.*` globals, no ES modules in `public/games/thai/thai-vocab-hub/`), HTML/CSS, Node.js ESM test/audit scripts, Playwright (Chromium), `pnpm build:vocab`, `pnpm verify:game:all`.

**Spec:** User requirements (`/writing-plans thai-vocab-hub/index.html`) + live audit of `public/games/thai/thai-vocab-hub/data/words/*.json` (2026-12-02: 6,008 unique approved words across 18 categories; 702 cross-category duplicates; 65–377 placeholder/misclassified entries in `royal`, `leading`, `difficult`, `blends`, `loanwords`, `p5-focus`; 9 core categories sitting at the 200-word floor).

## Global Constraints

- **No ES modules in game scripts:** All scripts under `public/games/thai/thai-vocab-hub/*.js` must use IIFE / `window.*` globals and load in sequence in `index.html`.
- **Single source of truth for vocab data:** Edit only `public/games/thai/thai-vocab-hub/data/words/<slug>.json` and regenerate `public/games/thai/thai-vocab-hub/data.js` via `pnpm build:vocab` (never edit `data.js` by hand).
- **Concise, practical ป.4–ป.6 vocabulary:** Standard vocabulary categories (all except `idioms` and explicitly approved royal titles) must keep words concise (≤ 14 Thai graphemes, typically 1–4 syllables), Royal Institute-accurate spelling, hyphenated phonetic `reading` for multi-syllable words, and real child-friendly `meaning` (zero generic placeholders).
- **Strict category separation:** Each word must belong to the category whose linguistic rule it exemplifies (`royal` = คำราชาศัพท์เท่านั้น, `leading` = คำอักษรนำจริง, `blends` = คำควบกล้ำแท้/ไม่แท้จริง, `difficult` = คำศัพท์ยากไม่ใช่สำนวนหรือประโยคยาว, `loanwords` = คำยืมภาษาต่างประเทศแท้ไม่ใช่วลีไทยยาว).
- **Classroom-first & MEDIA.md audio/UI rules:** User-triggered TTS only (no autoplay), cancel speech on modal close/mode switch/page hide, 44×44px touch targets, zero horizontal overflow at `360×800` and `1280×720`, Sarabun typography, WCAG AA contrast.
- **Preserve existing contracts:** Keep `KAMPAI` SDK hooks, `KampaiVersus`, `#missed-banner` integration, `validate-vocab.mjs` metadata (`classifier_for`, `synonym_group`, `pair_id`, 25 `royal` visual pilot items, `idioms` storyboard `images`), and all existing `tests/thai-vocab-hub/*.test.mjs`.

## Review Focus

1. **Multi-category overlap & homophone grouping:** Removing duplicates from `homophones`, `synonyms`, or `antonyms` must never break group/pair cardinality (`>= 2` items per `reading` in `homophones`, `>= 2` per `synonym_group` in `synonyms`, `>= 2` per `pair_id` in `antonyms`) — pinned in Task 1 & Task 3 tests.
2. **Royal visual pilot & idiom storyboard preservation:** Cleaning `royal.json` and `idioms.json` must preserve all 25 approved `image_url` pilot entries in `royal` and all `images` storyboard entries in `idioms` — pinned in Task 2 tests.
3. **Thai TTS silence & cancellation:** Switching words, closing Smart Dictation, or switching tabs mid-utterance must immediately call `speechSynthesis.cancel()` / `KAMPAI.sound.stopSpeak()` and never autoplay on open — pinned in Task 4 browser test.
4. **Teacher Pinned Word Basket edge cases:** Pinning 0 words, pinning > 100 words, or pinning words from mixed categories then opening the 100-word A4 sheet or Smart Dictation must handle empty/small/large selections gracefully without NaN/crash — pinned in Task 5 browser test.
5. **Responsive overflow on mobile (`360×800`) and desktop (`1280×720`):** Adding syllable/irregular filter chips, pin buttons, and Smart Dictation modal must produce zero horizontal overflow and keep all buttons ≥ 44×44px or reachable — pinned in Task 5 & Task 6 browser tests.

---

## File Structure

| File | Action | Responsibility |
|---|---|---|
| `scripts/audit-thai-vocab-strict.mjs` | Create | Strict automated audit for spelling/reading format, length cap, placeholder meanings, category rules, and cross-category overlap |
| `tests/thai-vocab-hub/vocab-quality-gate.test.mjs` | Create | Automated regression test enforcing strict vocabulary quality across curated categories |
| `public/games/thai/thai-vocab-hub/data/words/{royal,leading,blends,difficult,loanwords,p5-focus}.json` | Modify | Remove misclassified/overly long entries, fix reading/spelling typos, replace placeholder meanings |
| `public/games/thai/thai-vocab-hub/data/words/{misspelled,homophones,classifiers,spelling,synonyms,antonyms,livedead,reduplication,vowel-morph}.json` | Modify | Add concise, practical ป.4–ป.6 words (+370 curated words total), balance grade distribution, deduplicate core overlaps |
| `public/games/thai/thai-vocab-hub/data.js` | Regenerate | Generated via `pnpm build:vocab` from `data/words/*.json` |
| `public/games/thai/thai-vocab-hub/dictation-trainer.js` | Create | Smart Dictation & Reading-Aloud studio (`window.ThaiDictationTrainer`) with TTS speed control, syllable/meaning hints, self-check, irregular-consonant highlight, and missed-word sync |
| `public/games/thai/thai-vocab-hub/index.html` | Modify | Add Smart Dictation launcher button, Teacher Pinned Basket chip, Topic View syllable/matra filter bar, and `<script src="dictation-trainer.js">` |
| `public/games/thai/thai-vocab-hub/game.js` | Modify | Wire syllable/irregular-spelling Topic View filters and `localStorage`-backed Teacher Pinned Word Basket (`window.ThaiVocabPins`) |
| `public/games/thai/thai-vocab-hub/worksheet-generator.js` | Modify | Allow generating 100-word / dictation / matching A4 worksheets directly from Teacher Pinned Word Basket |
| `public/games/thai/thai-vocab-hub/style.css` | Modify | Styles for Smart Dictation modal, Topic View filter chips, and Teacher Pinned Basket (mobile + desktop responsive) |
| `scripts/test-thai-vocab-upgrades-browser.mjs` | Create | Playwright E2E test for Smart Dictation, Syllable/Matra filters, and Teacher Pinned Basket at `360×800` & `1280×720` |
| `src/components/admin/system/SystemOverview.tsx` | Modify | Sync `versionHistory` entry at top |

---

### Task 1: Strict Vocabulary Quality Gate & Audit Script

**Files:**
- Create: `scripts/audit-thai-vocab-strict.mjs`
- Create: `tests/thai-vocab-hub/vocab-quality-gate.test.mjs`

**Interfaces:**
- Produces: `export function auditVocabStrict({ dataDir, categories }): { errors: string[], warnings: string[], stats: Record<string, object> }` in `scripts/audit-thai-vocab-strict.mjs`

- [ ] **Step 1: Write the failing test `tests/thai-vocab-hub/vocab-quality-gate.test.mjs`**

```js
import assert from 'node:assert/strict';
import { auditVocabStrict } from '../../scripts/audit-thai-vocab-strict.mjs';

const result = auditVocabStrict({
  targetSlugs: ['royal', 'leading', 'blends', 'difficult', 'loanwords', 'p5-focus'],
});
assert.equal(result.errors.length, 0, `Expected 0 strict quality errors, got:\n${result.errors.slice(0, 15).join('\n')}`);
console.log('✅ vocab-quality-gate passed');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/thai-vocab-hub/vocab-quality-gate.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `scripts/audit-thai-vocab-strict.mjs`.

- [ ] **Step 3: Implement `scripts/audit-thai-vocab-strict.mjs`**

Implement `auditVocabStrict({ dataDir, targetSlugs, checkCoreDuplicates })` checking per approved item:
- No placeholder meaning (`/คำศัพท์ในบทเรียนกลุ่มสาระ|คำศัพท์คัดเลือกเข้าสู่หมวด|หมายถึง\s+\S+$/`).
- Concise length cap: `graphemeCount(word) <= 14` for all categories except `idioms` (and `royal` entries starting with `พระ`/`สมเด็จ`/`เฝ้า` capped at `<= 22`).
- Category membership rules:
  - `royal`: word or meaning must match royal lexicon markers (`พระ|ราช|เสด็จ|ทรง|ตรัส|ประทับ|เสวย|ถวาย|โปรด|กราบ|บรม|กษัตริย์|สวรรคต|ประชวร|บรรทม|สรง|ดำเนิน|พระราช`) and must NOT be generic non-royal phrases (`กิจกรรมลูกเสือ`, `รูปทรงเรขาคณิต`).
  - `leading`: must contain genuine อักษรนำ (`ห[งญนมยรลว]`, `อย`, or อักษรสูง/กลางนำอักษรเดี่ยว) and must not be multi-word social-studies phrases (`หลักฐานทาง`, `หน้าที่พลเมือง`, `หน่วยประมวลผล`).
  - `blends`: must contain a genuine Thai consonant cluster (`[กขคตปผพ][รลว]`, `ทร`, `ศร`, `สร`, `ซร`, `จร`).
- Hyphenated phonetic `reading` required when `graphemeCount(word) >= 6` and word has ≥ 2 syllables (preventing `reading === word` on multi-syllable words).
- Metadata integrity check: `homophones` group size ≥ 2 per `reading`, `synonyms` group size ≥ 2 per `synonym_group`, `antonyms` pair size ≥ 2 per `pair_id`, `royal` visual pilot count === 25.
- Optional `checkCoreDuplicates: true` check reporting cross-category duplicates among core grammar categories (`misspelled`, `homophones`, `classifiers`, `royal`, `idioms`, `blends`, `leading`, `spelling`, `synonyms`, `antonyms`, `livedead`, `reduplication`, `vowel-morph`, `loanwords`).
- CLI runner printing per-category table and exiting `1` on errors when invoked directly with `--strict`.

- [ ] **Step 4: Run audit script to observe current baseline failures**

Run: `node scripts/audit-thai-vocab-strict.mjs --strict`
Expected: Exits non-zero and prints exact lists of misclassified words, overly long phrases, placeholder meanings, and unhyphenated readings in `royal`, `leading`, `difficult`, `loanwords`, `p5-focus`, `blends`.

- [ ] **Step 5: Commit**

```bash
git add scripts/audit-thai-vocab-strict.mjs tests/thai-vocab-hub/vocab-quality-gate.test.mjs
git commit -m "test(thai-vocab-hub): add strict vocabulary quality gate and audit script"
```

---

### Task 2: Clean Misclassified Entries, Fix Typos & Replace Placeholders in Contaminated Categories

**Files:**
- Modify: `public/games/thai/thai-vocab-hub/data/words/royal.json`
- Modify: `public/games/thai/thai-vocab-hub/data/words/leading.json`
- Modify: `public/games/thai/thai-vocab-hub/data/words/blends.json`
- Modify: `public/games/thai/thai-vocab-hub/data/words/difficult.json`
- Modify: `public/games/thai/thai-vocab-hub/data/words/loanwords.json`
- Modify: `public/games/thai/thai-vocab-hub/data/words/p5-focus.json`
- Regenerate: `public/games/thai/thai-vocab-hub/data.js`
- Test: `tests/thai-vocab-hub/vocab-quality-gate.test.mjs`, `tests/thai-vocab-hub/category-accuracy.test.mjs`, `tests/thai-vocab-hub/orthography-facts.test.mjs`

**Interfaces:**
- Consumes: `auditVocabStrict()` from Task 1, `pnpm build:vocab`
- Produces: Clean, strictly classified `royal`, `leading`, `blends`, `difficult`, `loanwords`, `p5-focus` JSON datasets rebuilt into `data.js`.

- [ ] **Step 1: Audit exact failing items per file**

Run: `node scripts/audit-thai-vocab-strict.mjs --slugs=royal,leading,blends,difficult,loanwords,p5-focus --json`
Expected: Prints exact failing indices and reasons for each of the 6 files.

- [ ] **Step 2: Clean `royal.json` and fix phonetic reading typos**

- Remove non-royal entries (e.g., `กิจกรรมลูกเสือเนตรนารี`, `รูปทรงเรขาคณิต`, `ห้องพระบรรทม`/`พระราชห้องสมุด` placeholders) while preserving all 25 `image_url` visual pilot items.
- Fix phonetic reading typos verified against Royal Institute (e.g., `พระบรมราชโองการ` → `พระ-บอ-รม-มะ-ราด-ชะ-โอง-กาน`, `พระราชกรณียกิจ` → `พระ-ราด-ชะ-กะ-ระ-นี-ยะ-กิด`, `พระราชชนม์มาลา` → remove/replace if non-standard).
- Replace all ~65 placeholder meanings and unhyphenated readings with concise real royal vocabulary (e.g., `พระเนตร`, `พระกรรณ`, `พระโอษฐ์`, `พระหัตถ์`, `พระบาท`, `ทรงพระอักษร`, `เสวย`, `บรรทม`, `ประชวร`, `สรงน้ำ`) and balance ป.4/ป.5/ป.6 coverage.

- [ ] **Step 3: Clean `leading.json`, `blends.json`, `loanwords.json`, `difficult.json`, `p5-focus.json`**

- `leading.json`: remove non-leading/long phrases (`หลักฐานทางประวัติศาสตร์`, `หลักฐานเชิงวิทยาศาสตร์`, `หน่วยประมวลผลกลาง`, `หน้าที่พลเมือง`, `หมายเลขฉุกเฉิน`), replace ~55 placeholder meanings/readings with authentic concise อักษรนำ words (2–3 syllables, e.g., `ขนม`, `ขยาด`, `ตลิ่ง`, `ตลาด`, `สยาม`, `สงัด`, `สนิท`, `ฉลาด`, `ถนัด`, `ผวา`, `หมอน`, `หลับ`, `อยาก`, `อยู่`, `อย่าง`, `อย่า`).
- `blends.json`: replace ~128 placeholder meanings and unhyphenated readings with accurate hyphenated `reading` and concise real meanings (keep only genuine คำควบกล้ำแท้/ไม่แท้).
- `loanwords.json`: replace overly long Thai-modifier phrases (`ไฟร์วอลล์ความปลอดภัย`, `เครื่องอ่านบาร์โค้ด`, `แพลตฟอร์มดิจิทัล`) and ~38 placeholders with concise single loanwords (English/Chinese/Pali-Sanskrit/Khmer, e.g., `ก๋วยเตี๋ยว`, `เก้าอี้`, `คอมพิวเตอร์`, `โควตา`, `โบนัส`, `คลินิก`, `ลิฟต์`, `ก๊าซ`, `ซุป`, `พลาสติก`) with accurate `origin_lang`.
- `difficult.json` & `p5-focus.json`: remove proverbs/long policy phrases (`ชาติเสือต้องไว้ลาย ชาติชายต้องไว้ชื่อ`, `การทำบัญชีรายรับรายจ่าย`, `คุณลักษณะอันพึงประสงค์`, `การแข่งขันอย่างยุติธรรม`) and replace placeholder meanings/unhyphenated readings with concise, practical ป.4–ป.6 words (≤ 14 graphemes) with hyphenated phonetic readings.

- [ ] **Step 4: Rebuild `data.js` and run quality gate + existing tests**

Run: `pnpm build:vocab && node tests/thai-vocab-hub/vocab-quality-gate.test.mjs && node tests/thai-vocab-hub/category-accuracy.test.mjs && node tests/thai-vocab-hub/orthography-facts.test.mjs && node tests/thai-vocab-hub/word-length-rationality.test.mjs`
Expected: All PASS with 0 errors.

- [ ] **Step 5: Commit**

```bash
git add public/games/thai/thai-vocab-hub/data/words/royal.json public/games/thai/thai-vocab-hub/data/words/leading.json public/games/thai/thai-vocab-hub/data/words/blends.json public/games/thai/thai-vocab-hub/data/words/difficult.json public/games/thai/thai-vocab-hub/data/words/loanwords.json public/games/thai/thai-vocab-hub/data/words/p5-focus.json public/games/thai/thai-vocab-hub/data.js
git commit -m "fix(thai-vocab-hub): clean misclassified words, fix readings, and remove placeholders across 6 categories"
```

---

### Task 3: Expand Core Categories with Concise Practical ป.4–ป.6 Words & Deduplicate Core Overlaps

**Files:**
- Modify: `public/games/thai/thai-vocab-hub/data/words/misspelled.json` (+50 → ~250)
- Modify: `public/games/thai/thai-vocab-hub/data/words/homophones.json` (+40 → ~240, grouped by identical `reading`)
- Modify: `public/games/thai/thai-vocab-hub/data/words/classifiers.json` (+50 → ~250, adding ป.5–ป.6 with `classifier_for`)
- Modify: `public/games/thai/thai-vocab-hub/data/words/spelling.json` (+40 → ~240, balanced across 8 มาตรา)
- Modify: `public/games/thai/thai-vocab-hub/data/words/synonyms.json` (+40 → ~240, valid `synonym_group`, replace 50 placeholders)
- Modify: `public/games/thai/thai-vocab-hub/data/words/antonyms.json` (+40 → ~240, valid `pair_id`)
- Modify: `public/games/thai/thai-vocab-hub/data/words/livedead.json` (+40 → ~240)
- Modify: `public/games/thai/thai-vocab-hub/data/words/reduplication.json` (+40 → ~247)
- Modify: `public/games/thai/thai-vocab-hub/data/words/vowel-morph.json` (+40 → ~240, valid `ruleId`)
- Regenerate: `public/games/thai/thai-vocab-hub/data.js`
- Modify: `tests/thai-vocab-hub/vocab-quality-gate.test.mjs`

**Interfaces:**
- Consumes: `auditVocabStrict({ checkCoreDuplicates: true })` from Task 1, `pnpm build:vocab`
- Produces: Expanded, deduplicated core categories (+~370 concise practical ป.4–ป.6 words) with balanced grade distribution and zero accidental core-category overlaps.

- [ ] **Step 1: Extend `tests/thai-vocab-hub/vocab-quality-gate.test.mjs` to enforce expanded floors, grade balance, and core deduplication**

Add assertions:
- `misspelled >= 245`, `homophones >= 235`, `classifiers >= 245` (with `ป.5 >= 25`, `ป.6 >= 20`), `spelling >= 235`, `synonyms >= 235`, `antonyms >= 235`, `livedead >= 235`, `reduplication >= 240`, `vowel-morph >= 235`.
- `auditVocabStrict({ targetSlugs: ALL_CORE_SLUGS, checkCoreDuplicates: true }).errors.length === 0`.
- `homophones` has `ป.4 >= 30`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/thai-vocab-hub/vocab-quality-gate.test.mjs`
Expected: FAIL on category floors, grade distribution, and core overlaps (e.g., `livedead + spelling` 42 overlaps, `antonyms + vowel-morph` 24 overlaps).

- [ ] **Step 3: Deduplicate core-category overlaps and add curated concise words**

- Resolve overlaps between `livedead` ↔ `spelling`, `antonyms` ↔ `vowel-morph`, `homophones` ↔ `spelling`, `classifiers` ↔ `spelling`/`livedead` by replacing overlapping entries in the secondary category with distinct, authentic words for that category's rule.
- Add Royal Institute-verified, concise (≤ 12 graphemes, 1–4 syllables), high-utility ป.4–ป.6 words with hyphenated `reading`, concrete `meaning`, `pos`, `example`, `grade`, and required category metadata (`classifier_for`, `synonym_group`, `pair_id`, `ruleId`).
- Replace the remaining 50 placeholder meanings in `synonyms.json` and 2 placeholders in `misspelled.json` / `reduplication.json`.

- [ ] **Step 4: Rebuild `data.js` and run full vocabulary test suite**

Run: `pnpm build:vocab && node tests/thai-vocab-hub/vocab-quality-gate.test.mjs && node tests/thai-vocab-hub/zero-placeholders.test.mjs && node tests/thai-vocab-hub/dedup-and-orthography.test.mjs && node tests/thai-vocab-hub/vowel-morph-category.test.mjs && node scripts/test-thai-vocab-100-sheet.mjs`
Expected: All PASS.

- [ ] **Step 5: Commit**

```bash
git add public/games/thai/thai-vocab-hub/data/words/*.json public/games/thai/thai-vocab-hub/data.js tests/thai-vocab-hub/vocab-quality-gate.test.mjs
git commit -m "feat(thai-vocab-hub): expand 9 core categories with concise ป.4-ป.6 words and deduplicate overlaps"
```

---

### Task 4: Smart Dictation & Reading-Aloud Studio (`dictation-trainer.js`)

**Files:**
- Create: `public/games/thai/thai-vocab-hub/dictation-trainer.js`
- Modify: `public/games/thai/thai-vocab-hub/index.html` (add toolbar button `#btn-dictation-toggle` + `<script src="dictation-trainer.js">` after `vocab-sheet-100.js`)
- Modify: `public/games/thai/thai-vocab-hub/style.css` (Smart Dictation modal styles)
- Create: `scripts/test-thai-vocab-upgrades-browser.mjs`

**Interfaces:**
- Consumes: `window.GAME_DATA`, `window.KAMPAI.sound`, `window.ThaiVocabSheet100.countWordSyllables`, `window.ThaiVocabSheet100.formatWordHtml`, `window.ThaiVocabPins` (optional, Task 5)
- Produces: `window.ThaiDictationTrainer = { open(options), close(), speakCurrent(), revealAnswer(), submitTyped(text), next(), prev(), setRate(rate), getState() }`

- [ ] **Step 1: Write failing Playwright E2E test for Smart Dictation in `scripts/test-thai-vocab-upgrades-browser.mjs`**

Test asserts:
- Clicking `#btn-dictation-toggle` opens `#modal-dictation-trainer` without auto-playing TTS (`getState().speaking === false`).
- Selecting a category (or pinned words), setting count (`10`), and clicking `#btn-dictation-start` renders question `1/10`, syllable-count hint pill, meaning clue, and speed selector (`0.75`, `0.9`, `1.0`).
- Typing the correct word into `#dictation-input` and submitting increments `correctCount` and shows colored irregular-spelling breakdown; typing an incorrect word increments `wrongCount` and records the word to `missedWords`.
- Closing the modal cancels speech synthesis cleanly.
- Zero horizontal overflow at `360×800` and `1280×720`.

- [ ] **Step 2: Run browser test to verify it fails**

Run: `node scripts/test-thai-vocab-upgrades-browser.mjs`
Expected: FAIL because `#btn-dictation-toggle` and `window.ThaiDictationTrainer` do not exist.

- [ ] **Step 3: Implement `public/games/thai/thai-vocab-hub/dictation-trainer.js` and wire into `index.html` & `style.css`**

- Support two classroom sub-modes inside the modal:
  1. **เขียนลงสมุด (Paper/Board Mode):** Teacher plays audio + optional syllable/meaning clue → clicks `เฉลยคำศัพท์` to project the answer huge on screen with irregular final consonant highlighting (`ThaiVocabSheet100.formatWordHtml`).
  2. **พิมพ์ตอบบนจอ (Interactive Typing Mode):** Student listens, types the Thai word, gets immediate character-level feedback, and missed words sync into `#missed-banner` (`localStorage`).
- Strict audio discipline: user-triggered `speakCurrent()` only, `speechSynthesis.cancel()` on `next()`, `prev()`, `close()`, `visibilitychange`, and `pagehide`.
- Expose read-only `getState()` QA hook.

- [ ] **Step 4: Run browser test to verify Smart Dictation passes**

Run: `node scripts/test-thai-vocab-upgrades-browser.mjs`
Expected: PASS at both `360×800` and `1280×720` with 0 page errors.

- [ ] **Step 5: Commit**

```bash
git add public/games/thai/thai-vocab-hub/dictation-trainer.js public/games/thai/thai-vocab-hub/index.html public/games/thai/thai-vocab-hub/style.css scripts/test-thai-vocab-upgrades-browser.mjs
git commit -m "feat(thai-vocab-hub): add Smart Dictation & Reading-Aloud studio modal"
```

---

### Task 5: Topic View Syllable/Irregular-Spelling Filter & Teacher Pinned Word Basket

**Files:**
- Modify: `public/games/thai/thai-vocab-hub/game.js`
- Modify: `public/games/thai/thai-vocab-hub/index.html`
- Modify: `public/games/thai/thai-vocab-hub/worksheet-generator.js`
- Modify: `public/games/thai/thai-vocab-hub/style.css`
- Modify: `scripts/test-thai-vocab-upgrades-browser.mjs`

**Interfaces:**
- Consumes: `window.ThaiVocabSheet100.countWordSyllables`, `window.ThaiVocabSheet100.findIrregularConsonantSpans`, `window.ThaiVocabSheet100.openPreviewWindow`, `window.ThaiDictationTrainer.open`
- Produces: `window.ThaiVocabPins = { toggle(wordObj), has(word), list(), clear(), count() }` persisted under `localStorage` key `tvh_teacher_pins_v1`.

- [ ] **Step 1: Extend `scripts/test-thai-vocab-upgrades-browser.mjs` with filter & pinned basket assertions**

Test asserts:
- Inside any category Topic View, clicking `#btn-filter-syl-2` filters grid cards to 2-syllable words only; clicking `#btn-filter-irreg-only` filters grid cards to words with irregular final consonants (`findIrregularConsonantSpans(w).size > 0`).
- Clicking the star/pin button `.grid-pin-btn` on 3 cards updates `#hub-pins-badge` to `3` and persists across reload (`localStorage`).
- Opening the A4 worksheet modal from `#btn-open-pins-sheet` generates a printable preview containing those exact 3 pinned words (graceful handling for `< 100` words and `0` words).
- Opening Smart Dictation from pinned words loads those exact 3 words.
- Zero horizontal overflow at `360×800` and `1280×720`.

- [ ] **Step 2: Run browser test to verify new assertions fail**

Run: `node scripts/test-thai-vocab-upgrades-browser.mjs`
Expected: FAIL because filter buttons and `window.ThaiVocabPins` do not exist yet.

- [ ] **Step 3: Implement Syllable/Irregular Filter Bar & `window.ThaiVocabPins` in `game.js`, `index.html`, `worksheet-generator.js`, and `style.css`**

- Add compact filter chips in Topic View (`ทั้งหมด`, `1 พยางค์`, `2 พยางค์`, `3+ พยางค์`, `ไม่ตรงมาตรา`) integrated into `renderWordsGrid()` without mutating source `GAME_DATA`.
- Add `☆/⭐` pin toggle button (`.grid-pin-btn`, 44×44 touch target on mobile / clean icon on card corner) and floating/header Teacher Basket pill (`⭐ คำที่เลือก (N)`) with quick actions:
  - `🖨️ สร้างใบงาน A4 จากคำที่เลือก` (passes pinned array into `ThaiVocabSheet100.openPreviewWindow` or `ThaiVocabWorksheet`)
  - `🎙️ เขียนตามคำบอกจากคำที่เลือก` (passes pinned array into `ThaiDictationTrainer.open({ customWords })`)
  - `🗑️ ล้างรายการ`

- [ ] **Step 4: Run browser tests (both upgrades and 100-word sheet)**

Run: `node scripts/test-thai-vocab-upgrades-browser.mjs && node scripts/test-thai-vocab-100-sheet-browser.mjs`
Expected: Both PASS with 0 errors and 0 horizontal overflow.

- [ ] **Step 5: Commit**

```bash
git add public/games/thai/thai-vocab-hub/game.js public/games/thai/thai-vocab-hub/index.html public/games/thai/thai-vocab-hub/worksheet-generator.js public/games/thai/thai-vocab-hub/style.css scripts/test-thai-vocab-upgrades-browser.mjs
git commit -m "feat(thai-vocab-hub): add syllable/irregular filters and teacher pinned word basket"
```

---

### Task 6: Full Verification, Documentation Sync (`SystemOverview.tsx`) & Production Build

**Files:**
- Modify: `src/components/admin/system/SystemOverview.tsx` (add top `versionHistory` entry)

**Interfaces:**
- Consumes: All artifacts and tests from Tasks 1–5.

- [ ] **Step 1: Add top `versionHistory` entry in `src/components/admin/system/SystemOverview.tsx`**

Document the vocabulary curation/expansion (+370 concise words, strict category separation, typo/placeholder cleanup) and new classroom tools (Smart Dictation, Syllable/Irregular filters, Teacher Pinned Word Basket).

- [ ] **Step 2: Run full automated verification suite**

Run:
```bash
node scripts/audit-thai-vocab-strict.mjs --strict
node scripts/test-thai-vocab-100-sheet.mjs
node scripts/test-thai-vocab-100-sheet-browser.mjs
node scripts/test-thai-vocab-upgrades-browser.mjs
pnpm verify:game:all -- public/games/thai/thai-vocab-hub
pnpm build
```
Expected: Every command exits `0` with 0 errors across `360×800`, `768×1024`, and `1280×720`.

- [ ] **Step 3: Commit and push**

```bash
git add src/components/admin/system/SystemOverview.tsx
git commit -m "docs(system): record Thai Vocab Hub curation, expansion, and classroom tools in versionHistory"
git push origin main
```
