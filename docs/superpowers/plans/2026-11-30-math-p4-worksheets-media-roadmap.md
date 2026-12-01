# Grade 4 Mathematics Worksheets & Paired Media Evolution Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Scope Note:** This master plan covers Phase 0 (Catalog Consolidation & Bug Retirement) and 5 pedagogical Waves (10 Grade 4 Math worksheet + media pairs) ordered by Thailand's IPST (สสวท.) Grade 4 Semester 1 → Semester 2 teaching sequence. Each Wave is independently shippable and verifiable. Before implementing any individual Wave beyond Wave 1, if a Wave grows complex (e.g., interactive protractor or bar-model media), break that Wave's media storyboard into its own focused sub-plan following `MEDIA.md`.

**Goal:** Transform the Grade 4 (ป.4) Mathematics worksheet library from 22+ fragmented/redundant files (many broken or missing visuals) into a clean, non-redundant set of **15 Gold-Standard A4 printable worksheets paired with interactive teaching media**, covering **22/22 official Grade 4 curriculum indicators (หลักสูตรแกนกลางฯ 2560)**.

**Architecture:** Establish a single canonical file per Grade 4 curriculum unit by retiring 8 low-quality/duplicate legacy worksheets and 5 duplicate DB catalog rows, while keeping the 5 teacher-approved Gold-Standard worksheets untouched in gameplay/layout. Every upgraded or new worksheet uses deterministic seeded procedural generation (`KampaiWorksheetSets` + mulberry32), domain-authentic SVG/grid process scaffolds (place-value tables, vertical alignment grids, bar models, real SVG angles/protractors, SVG timelines, SVG bar charts + two-way tables), zero-shift step-by-step teacher reveal (`◀`/`▶`), and pairs 1-to-1 with a classroom teaching media (`*-media.html`) registered in `educational_hub_items`, `indicator_games`, `src/lib/edu-hub-worksheet-pairs.ts`, and `src/services/worksheet-sets.service.ts`.

**Tech Stack:** Standalone HTML/CSS/JS worksheets (`public/games/math/*-worksheet.html`), shared runtimes (`worksheet-runtime.js`, `worksheet-topic.js`, `worksheet-sets.js`, `worksheet-modes.js`, `kampai-qr.js`), Inline SVG for print-crisp black-and-white visuals, standalone interactive HTML teaching media (`public/games/math/*-media.html` or hub `index.html`) with `KAMPAI.sound.speak()`, Supabase SQL migrations (`601_*`+), Playwright/HTTP A4 verification (`pnpm verify:worksheet`, `pnpm verify:media`, `pnpm verify:worksheet:production`).

**Spec:** User audit request (2026-11-30) benchmarked against the 5 teacher-approved worksheets (`division-worksheet.html`, `short-division-worksheet.html`, `multiplication-worksheet.html`, `math-24-worksheet.html`, `improper-to-mixed-worksheet.html`), `WORKSHEET.md`, `MEDIA.md`, and Thailand IPST Grade 4 Mathematics Curriculum (`ค 1.1 ป.4/1–16`, `ค 2.1 ป.4/1–3`, `ค 2.2 ป.4/1–2`, `ค 3.1 ป.4/1`).

---

## Global Constraints

- **A4 Fixed Geometry:** Every `.sheet` locks `width: 210mm; height: 297mm; min-height: 297mm; max-height: 297mm; overflow: hidden;` identically on screen and `@media print`; content must fit naturally with zero clipping and zero layout shift when answers are revealed (`WORKSHEET.md` §7.1).
- **Zero-Shift Answer Reveal & Cloud Sets:** Every upgraded/new worksheet must declare a stable `worksheetKey`, deterministic seeded RNG (`KampaiWorksheetSets`), fresh-open random seed (never writing seed back to URL on initial open), `?set=` save/load/share, and step-by-step teacher reveal (`◀ ข้อก่อน`, `▶ เฉลยข้อถัดไป`, `👁 ทั้งหมด`, ArrowLeft/ArrowRight) (`WORKSHEET.md` §3.1).
- **Authentic Process Scaffolds (No Spoiler Prompts, No Text-Only Substitutes):** Never ask students to measure/read an angle, bar chart, clock, or fraction without an accurate inline SVG diagram; never print the numeric answer inside the prompt box; every multi-step calculation uses 5, 6, or 8 questions/page with writable space sized for Grade 4 handwriting (`WORKSHEET.md` §4, §6).
- **Print-Safe Monochrome Readability:** All SVG diagrams, shading, protractor ticks, bar charts, and tables must remain distinguishable when printed in black-and-white (`WORKSHEET.md` §6).
- **Thai Typography & Zero Garbled Text:** `lang="th"`, Sarabun font, 100% accurate Thai mathematical terminology (e.g., `หลักส่วนสิบ`, `หลักส่วนร้อย`, `หลักส่วนพัน` — never `หลักสิบ`/`หลับสิบ`, never stray Chinese/Arabic/English fragments).
- **Shared Runtime Discipline:** Load `worksheet-runtime.js`, `worksheet-modes.css`, `worksheet-modes.js` (and `worksheet-topic.css`/`js` where used) with matching `?v=` query version; load teachers only via `KampaiWorksheet.loadTeachers()`; print only via `KampaiWorksheet.printA4()`; offline QR via `kampai-qr.js` (`WORKSHEET.md` §3).
- **Teaching Media Production Rules:** Paired media must have zero `submitScore`/leaderboard/lives/competitive timer, user-triggered Thai TTS via `KAMPAI.sound.speak()` with `speechSynthesis` fallback, responsive layout at `360×800`, `768×1024`, `1280×720`, and explicit link CTA to its paired worksheet (`MEDIA.md`).
- **Real-Screen Verification Gate:** Every modified/new worksheet must pass `pnpm verify:worksheet <path>` plus real HTTP/browser verification at `360×800`, `1280×720`, and A4 100% print across all supported modes/counts (`standard`, `A–B–C`, `ตรวจเร็ว`, `วินิจฉัย`, `ซ่อมเสริม`). Catalog migrations must pass `pnpm verify:worksheet:production` after apply.
- **No Unrelated Edits / No Edits to Applied Migrations:** New DB changes always use a new migration starting at `supabase/migrations/601_*.sql`.

---

## Review Focus

1. **Duplicate / Ghost URLs Breaking Saved Sets or Hub Links:** When retiring 8 duplicate worksheets, existing links in `src/lib/edu-hub-worksheet-pairs.ts`, `src/services/worksheet-sets.service.ts`, `educational_hub_items`, and `verify-worksheet-production.mjs` must not leave dangling 404s or missing-repo failures; verify `verify:worksheet:production` and TypeScript/build checks pass cleanly.
2. **Mathematical Correctness of Procedural Generators (Thai Grade 4 Rules):** Borrow-across-zero subtraction (`100,000 − 45,678`), rounding half-up edge cases (`x50 → round up`, carrying `999,999 → 1,000,000`), multiple-denominator fractions (`d2 = k × d1`, reduced answer / mixed number conversion), and decimal carry/borrow across 1–3 places (`10 − 4.655`) must be verified by automated unit assertions before rendering.
3. **SVG Precision & Monochrome Print Legibility:** Protractor tick marks (every 5°/10° with inner/outer scale clarity), angle rays matching exact degree value (no inverted Y-axis bug in SVG coordinates), bar chart y-axis scale & broken-axis zigzag (`ย่นระยะ`), and fraction bar equal-area subdivisions must match the computed answer exactly and stay legible in grayscale print.
4. **Zero-Shift Reveal on Multi-Page & Long-Text Prompts:** Word problems (2-step) and large-number Thai spellings (e.g., `เก้าล้านแปดแสนเจ็ดหมื่นหกพันห้าร้อยสี่สิบสาม`) are long strings that commonly overflow `.q` boxes or expand height when revealed; every task must test its worst-case longest generated string on A4 100% print.
5. **Fresh-Open Seed vs Replayable `?set=` / `?seed=`:** Opening any worksheet without query params must yield a fresh problem set on reload, whereas opening `?seed=` or `?set=` must reproduce identical problems across pages, and clicking "สุ่มใหม่" must clear both params and generate a new non-repeating set.

---

## Audit Summary & Benchmark Comparison

### 1. Why the 5 Teacher-Approved Worksheets Succeed ("Gold Standard DNA")

| # | File | Views | Key Strengths to Replicate Across All P.4 Worksheets |
|---|---|---:|---|
| 1 | `public/games/math/division-worksheet.html` | 31 | True place-value long-division board, adaptive 6/8 questions by digit length, seeded RNG + cloud sets, step-by-step reveal `◀/▶`, custom digit controls, paired with `long-division-thinking-media.html` |
| 2 | `public/games/math/short-division-worksheet.html` | 20 | Dedicated carry slots above dividend digits, exact/remainder/mixed selector, custom 2–6 ÷ 1–2 digits, seeded RNG + cloud sets + `◀/▶` reveal, paired with `short-division-thinking-media.html` |
| 3 | `public/games/math/multiplication-worksheet.html` | 7 | True vertical multiplication grid (`.mg`) with carry cells & partial product rows, grade presets, paired with `multiplication-thinking-media.html` |
| 4 | `public/games/math/math-24-worksheet.html` | 16 | Programmatic expression-tree solver guaranteeing valid non-trivial solutions, strict per-page variety (`1` cap + division spread), non-repeating across pages, paired with `math-24-thinking-media.html` |
| 5 | `public/games/math/improper-to-mixed-worksheet.html` | 7 | Stacked mathematical fraction typography (`.frac-box`, `.mixed-box`), large readable 8-item or 5-item-with-SVG-visual layout, 4-step process board, paired with `mixed-number-media.html` |

*(Minor fix needed in Phase 0 for #4 and #5: fix broken `EXTRA_PAIRS` in `src/lib/edu-hub-worksheet-pairs.ts` so the "เปิดสื่อคู่" button appears on their cards, and remove the duplicate published DB row for `math-24-worksheet.html`.)*

### 2. Why the Remaining P.4 Worksheets Feel Unusable (Evidence from Code Inspection)

| Cluster | Existing Files | Exact Defects Found in Code | Consolidation Decision |
|---|---|---|---|
| **Word Problems** | `word-problem-hub-worksheet.html` (2 DB rows!) | Only 12 hardcoded Grade 1–2 items (`12−5`, `5×2`); literal typos & garbled Arabic (`'มีแอปple'`, `'ย طย 40 km'`); invalid indicator `ค 1.2 ป.4/1`; paired `math-word-problem-media.html` file is missing | **Keep 1 URL** (`word-problem-hub-worksheet.html`), delete duplicate DB row, **rebuild from scratch** for 2-step & mixed-ops P.4 + upgrade `math-word-problem-hub/index.html` |
| **Decimals** | `decimal-worksheet.html`, `decimal-hub-worksheet.html` (2 DB rows), `math-decimal-hub-worksheet.html` | `decimal-hub-worksheet.html` has typos (`หลับสิบ`) & **wrong math** (says `4` in `4.56` is `หลักสิบ`, `8` in `0.08` is `หลักร้อย`!); `decimal-worksheet.html` also mislabels tenths as `หลักสิบ`; `math-decimal-hub-worksheet.html` is much better (40 curated items) but fixed-bank & lacks vertical decimal-alignment grid + 3-place P.4 coverage | **Retire** `decimal-worksheet.html` & `decimal-hub-worksheet.html`; **upgrade** `math-decimal-hub-worksheet.html` to procedural generator + vertical alignment grid + P.4 3-place & 2-step word problems |
| **Fractions** | `fraction-hub-worksheet.html`, `fraction-pieces-worksheet.html`, `math-fraction-hub-worksheet.html`, `improper-to-mixed-worksheet.html` | `fraction-hub-worksheet.html` has **Chinese text** (`分母`, `分子`) in Thai steps; `math-fraction-hub-worksheet.html` only adds/subtracts **same denominators** (misses P.4's core `พหุคูณ` multiple-denominator requirement `ค 1.1 ป.4/13–14`!) | **Retire** `fraction-hub-worksheet.html`; keep `improper-to-mixed` (approved); scope `fraction-pieces` to visual concepts/equivalence (P.3–4); **upgrade** `math-fraction-hub-worksheet.html` to full P.4 compare/order + multiple-denominator add/sub + word problems |
| **Angles & Geometry** | `angle-worksheet.html`, `geometry-hub-worksheet.html` (2 DB rows), `math-geometry-hub-worksheet.html`, `geometry-3d-media-worksheet.html`, `rect-area-worksheet.html` | `angle-worksheet.html` asks "อ่านขนาดมุมจากโพรแทรกเตอร์" **with zero SVG angle/protractor** and prints `มุม 45°` as a text spoiler!; `geometry-hub-worksheet.html` has garbled `'สquare ด้าน 5 cm'`; `math-geometry-hub-worksheet.html` has 18 text-only items; `geometry-3d` is P.5–P.6 (`ค 2.2 ป.5/4, ป.6/3–4`); `rect-area-worksheet.html` (32 KB) is strong structurally but defaults to 11 P.4–P.6 shapes and lacks P.4 perimeter + rectangle construction | **Retire** `geometry-hub-worksheet.html` & `math-geometry-hub-worksheet.html`; re-tag `geometry-3d` to P.5–P.6 only; **rebuild** `angle-worksheet.html` with real SVG angles & protractors; **upgrade** `rect-area-worksheet.html` with Grade 4 Perimeter + Area + Grid Construction preset |
| **Data & Charts** | `bar-chart-worksheet.html`, `data-chart-worksheet.html` (2 DB rows), `math-data-hub-worksheet.html` | 3 files with almost identical 12–18 hardcoded items (`มะม่วง/กล้วย/ส้ม`, `Q1–Q4`, `A/B/C`), **no real SVG bar chart with axes/scale**, and **zero two-way tables (ตารางสองทาง)** required by `ค 3.1 ป.4/1` | **Retire** `bar-chart-worksheet.html` & `math-data-hub-worksheet.html`; **rebuild** `data-chart-worksheet.html` with real SVG bar charts (standard + broken-axis `ย่นระยะ`) and two-way tables + upgrade `math-data-hub/index.html` |
| **Time** | `clock-worksheet.html`, `clock-media-worksheet.html` | Both are P.1–P.3 basic clock-hand reading (`เข็มสั้นบอกอะไร`, `3:30`) with zero SVG clock faces and zero P.4 unit conversion / elapsed-time word problems (`ค 2.1 ป.4/1`) | **Consolidate** basic clock into `clock-worksheet.html` (re-tag P.1–P.3, retire `clock-media-worksheet.html`); **create** dedicated `time-p4-worksheet.html` + `time-p4-media.html` |
| **Missing P.4 Core Units (0 Files!)** | `rounding-worksheet.html` (unpublished ghost), **Large Numbers >100,000** (none), **Add/Sub >100,000 & Unknown □** (none) | 4 of the earliest Semester 1 P.4 indicators (`ค 1.1 ป.4/1, 4/2, 4/7, 4/8`) have **zero published worksheets**! | **Create in Wave 1 (Top Priority!)**: `large-numbers-p4-worksheet.html`, `rounding-worksheet.html`, `add-sub-p4-worksheet.html` (+ paired media) |

### 3. Complete 22/22 Grade 4 Curriculum Coverage Map (Target End State)

| Priority Wave | Teaching Sequence (สสวท. ป.4) | Indicators Covered | Canonical Worksheet (15 Total) | Paired Teaching Media | Status |
|---|---|---|---|---|---|
| **Phase 0** | Cleanup & Catalog Hygiene | All | Retire 8 dupes, dedupe 5 DB rows, fix pairs | Fix missing `math-word-problem-media.html` row & pair mappings | Plan Task 1–2 |
| **Wave 1** (Highest) | บทที่ 1: จำนวนนับ > 100,000 | `ค 1.1 ป.4/1`, `ป.4/2` | `large-numbers-p4-worksheet.html` (New) | `large-numbers-p4-media.html` (New) | Plan Task 3–4 |
| **Wave 1** (Highest) | บทที่ 1–2: ค่าประมาณและการประมาณผลลัพธ์ | `ค 1.1 ป.4/7` | `rounding-worksheet.html` (New/Restore) | `rounding.html` (Upgrade) | Plan Task 5–6 |
| **Wave 1** (Highest) | บทที่ 2: การบวก-ลบ > 100,000 & ตัวไม่ทราบค่า □ | `ค 1.1 ป.4/8` | `add-sub-p4-worksheet.html` (New) | `add-sub-p4-media.html` (New) | Plan Task 7–8 |
| **Ready ✅** | บทที่ 3: การคูณและการหาร | `ค 1.1 ป.4/9` | `multiplication-worksheet.html` · `division-worksheet.html` · `short-division-worksheet.html` | `multiplication-thinking-media.html` · `long-division-thinking-media.html` · `short-division-thinking-media.html` | Approved ✅ |
| **Wave 2** (High) | บทที่ 4: การบวก ลบ คูณ หารระคน & โจทย์ปัญหา 2 ขั้น | `ค 1.1 ป.4/10`, `4/11`, `4/12` | `word-problem-hub-worksheet.html` (Rebuild) + `math-24-worksheet.html` ✅ | `math-word-problem-hub/index.html` (Upgrade) + `math-24-thinking-media.html` ✅ | Plan Task 9–10 |
| **Wave 3** (High) | บทที่ 6: เศษส่วนและจำนวนคละ | `ค 1.1 ป.4/3`, `4/4`, `4/13`, `4/14` | `math-fraction-hub-worksheet.html` (Upgrade) + `improper-to-mixed-worksheet.html` ✅ (+ `fraction-pieces-worksheet.html` visual) | `math-fraction-hub/index.html` (Upgrade) + `mixed-number-media.html` ✅ | Plan Task 11–12 |
| **Wave 3** (High) | บทที่ 7: ทศนิยมไม่เกิน 3 ตำแหน่ง | `ค 1.1 ป.4/5`, `4/6`, `4/15`, `4/16` | `math-decimal-hub-worksheet.html` (Upgrade) | `math-decimal-hub/index.html` (Verify/Link) | Plan Task 13 |
| **Wave 4** (Medium-High) | บทที่ 8: มุมและโพรแทรกเตอร์ | `ค 2.1 ป.4/2`, `ค 2.2 ป.4/1` | `angle-worksheet.html` (Rebuild) | `angle-media.html` (Upgrade) | Plan Task 14–15 |
| **Wave 4** (Medium-High) | บทที่ 9: รูปสี่เหลี่ยมมุมฉาก (สร้าง/รอบรูป/พื้นที่) | `ค 2.1 ป.4/3`, `ค 2.2 ป.4/2` | `rect-area-worksheet.html` (Upgrade P.4 Mode) | `rect-area-media.html` (Upgrade P.4 Mode) | Plan Task 16–17 |
| **Wave 5** (Complete) | บทที่ 5: เวลาและโจทย์ปัญหาเวลา | `ค 2.1 ป.4/1` | `time-p4-worksheet.html` (New) | `time-p4-media.html` (New) | Plan Task 18–19 |
| **Wave 5** (Complete) | บทที่ 10: แผนภูมิแท่งและตารางสองทาง | `ค 3.1 ป.4/1` | `data-chart-worksheet.html` (Rebuild) | `math-data-hub/index.html` (Upgrade) | Plan Task 20–21 |

---

## File Structure Overview

- **Retire (remove files + unpublish in DB):**
  - `public/games/math/decimal-worksheet.html`
  - `public/games/math/decimal-hub-worksheet.html`
  - `public/games/math/fraction-hub-worksheet.html`
  - `public/games/math/geometry-hub-worksheet.html`
  - `public/games/math/math-geometry-hub-worksheet.html`
  - `public/games/math/bar-chart-worksheet.html`
  - `public/games/math/math-data-hub-worksheet.html`
  - `public/games/math/clock-media-worksheet.html`
- **Create New Files:**
  - `public/games/math/large-numbers-p4-worksheet.html` + `public/games/math/large-numbers-p4-media.html` + `cover.png`
  - `public/games/math/rounding-worksheet.html`
  - `public/games/math/add-sub-p4-worksheet.html` + `public/games/math/add-sub-p4-media.html` + `cover.png`
  - `public/games/math/time-p4-worksheet.html` + `public/games/math/time-p4-media.html` + `cover.png`
  - `supabase/migrations/601_consolidate_math_p4_worksheets.sql` (Phase 0) through `606_seed_math_p4_wave5.sql` (one migration per wave)
  - `tests/math-p4-worksheets.test.mjs` (unit tests pinning math generator accuracy & Review Focus invariants across all waves)
- **Rebuild / Upgrade In-Place:**
  - `public/games/math/rounding.html`
  - `public/games/math/word-problem-hub-worksheet.html` + `public/games/math/math-word-problem-hub/index.html`
  - `public/games/math/math-fraction-hub-worksheet.html` + `public/games/math/math-fraction-hub/index.html`
  - `public/games/math/math-decimal-hub-worksheet.html`
  - `public/games/math/angle-worksheet.html` + `public/games/math/angle-media.html`
  - `public/games/math/rect-area-worksheet.html` + `public/games/math/rect-area-media.html`
  - `public/games/math/data-chart-worksheet.html` + `public/games/math/math-data-hub/index.html`
- **App Integration / Registry:**
  - `src/lib/edu-hub-worksheet-pairs.ts` (update canonical pairs & fix missing `math-24` and `mixed-number` pairs)
  - `src/services/worksheet-sets.service.ts` (remap `WORKSHEET_KEY_PATHS` for retired keys so any saved sets still open)
  - `scripts/verify-worksheet.mjs` (add scaffold checks for upgraded/new P.4 worksheets)
  - `src/components/admin/system/SystemOverview.tsx` (sync `versionHistory` per wave release)

---

## Phase 0 — Catalog Consolidation, Deduplication & Pair Repair (Do First!)

### Task 1: Retire 8 Duplicate/Broken Worksheets and Repair Pair Mappings in App Code

**Files:**
- Delete: `public/games/math/decimal-worksheet.html`
- Delete: `public/games/math/decimal-hub-worksheet.html`
- Delete: `public/games/math/fraction-hub-worksheet.html`
- Delete: `public/games/math/geometry-hub-worksheet.html`
- Delete: `public/games/math/math-geometry-hub-worksheet.html`
- Delete: `public/games/math/bar-chart-worksheet.html`
- Delete: `public/games/math/math-data-hub-worksheet.html`
- Delete: `public/games/math/clock-media-worksheet.html`
- Modify: `src/lib/edu-hub-worksheet-pairs.ts`
- Modify: `src/services/worksheet-sets.service.ts`
- Modify: `public/games/math/clock-media.html` (update CTA link from `clock-media-worksheet.html` → `clock-worksheet.html`)
- Test: `tests/math-p4-worksheets.test.mjs` (create)

**Interfaces:**
- Produces: canonical pair map in `EXTRA_PAIRS` (`src/lib/edu-hub-worksheet-pairs.ts`):
  - `'/games/math/math-24-thinking-media.html': '/games/math/math-24-worksheet.html'`
  - `'/games/math/mixed-number-media.html': '/games/math/improper-to-mixed-worksheet.html'`
  - `'/games/math/decimal-media.html': '/games/math/math-decimal-hub-worksheet.html'`
  - `'/games/math/math-decimal-hub/index.html': '/games/math/math-decimal-hub-worksheet.html'`
  - `'/games/math/math-fraction-hub/index.html': '/games/math/math-fraction-hub-worksheet.html'`
  - `'/games/math/angle-media.html': '/games/math/angle-worksheet.html'`
  - `'/games/math/math-geometry-hub/index.html': '/games/math/rect-area-worksheet.html'`
  - `'/games/math/bar-chart-media.html': '/games/math/data-chart-worksheet.html'`
  - `'/games/math/math-data-hub/index.html': '/games/math/data-chart-worksheet.html'`
  - `'/games/math/math-word-problem-hub/index.html': '/games/math/word-problem-hub-worksheet.html'`
  - `'/games/math/clock-media.html': '/games/math/clock-worksheet.html'`
- Produces: backwards-compatible `WORKSHEET_KEY_PATHS` in `src/services/worksheet-sets.service.ts` mapping `'math/decimal'` → `'/games/math/math-decimal-hub-worksheet.html'`, `'math/math-decimal-hub'` → `'/games/math/math-decimal-hub-worksheet.html'`, `'math/angle'` → `'/games/math/angle-worksheet.html'`.

- [ ] **Step 1: Write failing test in `tests/math-p4-worksheets.test.mjs`**
  Assert that (a) none of the 8 retired files exist under `public/games/math/`, (b) every math target in `src/lib/edu-hub-worksheet-pairs.ts` resolves to an existing file on disk (except upcoming Wave 1 `rounding-worksheet.html` which is tracked in Wave 1), and (c) `math-24-thinking-media.html` and `mixed-number-media.html` resolve to their approved worksheets.
- [ ] **Step 2: Run test to verify it fails**
  Run: `node --test tests/math-p4-worksheets.test.mjs`
  Expected: FAIL listing the 8 existing retired files and broken pair entries.
- [ ] **Step 3: Delete the 8 duplicate/broken files and update `src/lib/edu-hub-worksheet-pairs.ts`, `src/services/worksheet-sets.service.ts`, and `public/games/math/clock-media.html`**
  Also remove the broken `'/games/math/math-word-problem-media.html'` entry in `EXTRA_PAIRS` (source file does not exist).
- [ ] **Step 4: Run tests, worksheet verifier, and build**
  Run: `node --test tests/math-p4-worksheets.test.mjs`
  Run: `pnpm verify:worksheet public/games/math`
  Run: `pnpm build`
  Expected: All PASS with 0 failures.
- [ ] **Step 5: Commit**
  `git add -A public/games/math src/lib/edu-hub-worksheet-pairs.ts src/services/worksheet-sets.service.ts tests/math-p4-worksheets.test.mjs` (stage exact paths only) and commit `chore(worksheets): retire 8 duplicate/broken P.4 math worksheets and fix pair links`.

### Task 2: Database Migration — Unpublish Retired/Duplicate Catalog Rows & Fix Grade Tags

**Files:**
- Create: `supabase/migrations/601_consolidate_math_p4_worksheets.sql`

**Interfaces:**
- Consumes: canonical URLs from Task 1.
- Produces: clean `educational_hub_items` state where every remaining P.4 math worksheet URL has exactly 1 published row, retired URLs have `is_published = false`, `geometry-3d-media-worksheet.html` is tagged `ARRAY['ป.5','ป.6']`, `clock-worksheet.html` is tagged `ARRAY['ป.1','ป.2','ป.3']`, and the ghost media item `/games/math/math-word-problem-media.html` (missing file) is unpublished.

- [ ] **Step 1: Write `supabase/migrations/601_consolidate_math_p4_worksheets.sql`**
  Idempotent `UPDATE educational_hub_items SET is_published = false` for:
  - The 8 retired worksheet URLs (`decimal-worksheet.html`, `decimal-hub-worksheet.html`, `fraction-hub-worksheet.html`, `geometry-hub-worksheet.html`, `math-geometry-hub-worksheet.html`, `bar-chart-worksheet.html`, `math-data-hub-worksheet.html`, `clock-media-worksheet.html`).
  - Duplicate rows keeping the higher-view/pinned canonical row:
    - Unpublish `2f2e4520-9ac9-4b5a-a812-246c44cdcfad` (keep `66e45ee4-bf88-4ed4-8bfe-eb5ac8315208` for `math-24-worksheet.html`).
    - Unpublish `dde5b590-b43e-4299-9d41-607f07e2e8b4` (keep `6259fa34-d424-46fc-98a4-825884a21b63` for `word-problem-hub-worksheet.html`).
    - Unpublish `c264156f-a53e-41db-a7e9-94319adadf41` (keep `5bd92dfd-242a-4305-b15d-99db0177cd48` for `data-chart-worksheet.html`).
  - Unpublish missing-file media item `74f4c2c2-4eea-431f-95e5-65efbad34774` (`/games/math/math-word-problem-media.html`).
  - Retag `grade_levels` on `geometry-3d-media-worksheet.html` → `ARRAY['ป.5','ป.6']`, `clock-worksheet.html` → `ARRAY['ป.1','ป.2','ป.3']`, and fix `division-worksheet.html` description ("ฝึกหารยาว 6–8 ข้อต่อหน้า..." instead of stale "5 ข้อต่อหน้า").
- [ ] **Step 2: Apply migration to target Supabase project (`lkpqssbqxxpasidfqhpb`) via `apply_migration`**
- [ ] **Step 3: Verify production parity**
  Run: `pnpm verify:worksheet:production`
  Expected: `PASSED worksheet production parity` with zero missing URLs and zero P.4 duplicate rows.
- [ ] **Step 4: Commit**
  Commit `feat(db): consolidate P.4 math worksheet catalog and remove duplicate rows (601)`.

---

## Wave 1 — Highest Priority: Semester 1 Missing Core Units (บทที่ 1–2)

*Why first:* These 3 units are taught in the very first weeks of Grade 4 Semester 1 (`ค 1.1 ป.4/1, 4/2, 4/7, 4/8`) and currently have **ZERO published worksheets**.

### Task 3: Create `large-numbers-p4-worksheet.html` (จำนวนนับที่มากกว่า 100,000)

**Files:**
- Create: `public/games/math/large-numbers-p4-worksheet.html`
- Modify: `scripts/verify-worksheet.mjs` (add scaffold rule for `large-numbers-p4-worksheet.html`)
- Test: `tests/math-p4-worksheets.test.mjs`

**Interfaces:**
- Produces: `window.LargeNumbersP4Worksheet = Object.freeze({ toThaiWords, toThaiDigits, formatPlaceValue, generateProblem })`, `worksheetKey = 'large-numbers-p4'`, `sourceMediaUrl = '/games/math/large-numbers-p4-media.html'`, `indicators = ['ค 1.1 ป.4/1', 'ค 1.1 ป.4/2']`.
- Topics (`#selTopic`): `mixed` (ผสมทุกทักษะ), `read_write` (อ่าน-เขียนเลขไทย/ตัวหนังสือ), `place_value` (ค่าประจำหลักและรูปกระจาย), `compare` (เปรียบเทียบ `>` `<` `=`), `order` (เรียงลำดับ 4 จำนวน).
- Ranges (`#selRange`): `100k_1m` (แสน–ล้าน), `1m_10m` (ล้าน–สิบล้าน), `over_10m` (เกินสิบล้าน).
- Count (`#selCount`): `6` (default, 1–2 col with place-value table & Thai spelling lines) or `5` (wide writing space).

- [ ] **Step 1: Write failing unit tests in `tests/math-p4-worksheets.test.mjs`**
  Test Thai number-to-words edge cases:
  - `toThaiWords(101001)` → `'หนึ่งแสนหนึ่งพันเอ็ด'` (เอ็ด rule)
  - `toThaiWords(2120001)` → `'สองล้านหนึ่งแสนสองหมื่นเอ็ด'` (ยี่สิบ/เอ็ด/skip zeros)
  - `toThaiWords(9876543)` → `'เก้าล้านแปดแสนเจ็ดหมื่นหกพันห้าร้อยสี่สิบสาม'` (longest string test)
  - `toThaiDigits(250430)` → `'๒๕๐,๔๓๐'`
  - Verify `compare` and `order` generators never duplicate identical numbers and sort accurately.
- [ ] **Step 2: Run test to verify it fails**
  Run: `node --test tests/math-p4-worksheets.test.mjs`
  Expected: FAIL (`large-numbers-p4-worksheet.html` not found).
- [ ] **Step 3: Implement `public/games/math/large-numbers-p4-worksheet.html`**
  - Follow `short-division-worksheet.html` architecture (full `KampaiWorksheetSets` + `◀`/`▶`/`👁` zero-shift reveal + offline QR + `worksheet-modes.js`).
  - Include a 7-column Place-Value Grid (`ล้าน | แสน | หมื่น | พัน | ร้อย | สิบ | หน่วย`) for `place_value` and `compare` items so students align digits visually instead of guessing.
  - Ensure longest Thai spelling string (`9,876,543`) fits cleanly inside `.work-line` without clipping or shifting A4 height.
- [ ] **Step 4: Run unit test, verifier, and real HTTP/browser A4 check**
  Run: `node --test tests/math-p4-worksheets.test.mjs`
  Run: `pnpm verify:worksheet public/games/math/large-numbers-p4-worksheet.html`
  Verify via Playwright/HTTP at `360×800`, `1280×720`, and A4 100% print across `6` & `5` counts, `A–B–C`, `ตรวจเร็ว`, `วินิจฉัย`, `ซ่อมเสริม`, and longest-text seed.
- [ ] **Step 5: Commit**
  Commit `feat(worksheets): add Grade 4 large numbers (>100,000) worksheet`.

### Task 4: Create Paired Media `large-numbers-p4-media.html` + Cover & Wave 1a Seed

**Files:**
- Create: `public/games/math/large-numbers-p4-media.html`
- Create: `public/games/math/large-numbers-p4-media-cover.png` (1280×720 via `node scripts/make-cover.mjs`)
- Modify: `src/lib/edu-hub-worksheet-pairs.ts`
- Create: `supabase/migrations/602_seed_math_p4_wave1_large_numbers_rounding_addsub.sql` *(can be created at end of Wave 1 in Task 8 to ship Wave 1 atomically)*

**Interfaces:**
- Produces: interactive Place-Value House (บ้านค่าประจำหลัก 7–8 หลัก), interactive digit dial showing Hindu-Arabic / Thai digits / Thai words / expanded form simultaneously, step-by-step comparison comparator (compare from leftmost digit), user-triggered Thai TTS via `KAMPAI.sound.speak()`, `window.getState()` QA hook, and CTA link to `/games/math/large-numbers-p4-worksheet.html`.

- [ ] **Step 1: Implement `public/games/math/large-numbers-p4-media.html` and generate 16:9 cover**
  3 focused classroom modes (one dominant task per mode): (1) สำรวจค่าประจำหลัก (กดเพิ่ม/ลดหลักดูคำอ่านและรูปกระจาย), (2) เปรียบเทียบทีละหลักจากซ้ายไปขวา, (3) ฝึกอ่าน-เทียบสั้น (ไม่มีคะแนน/leaderboard).
- [ ] **Step 2: Run `pnpm verify:media public/games/math/large-numbers-p4-media.html` and inspect real browser**
  Verify at `360×800`, `768×1024`, `1280×720`, TTS start/stop/scene-switch cancel, reduced-motion, and worksheet CTA.
- [ ] **Step 3: Commit**
  Commit `feat(media): add Grade 4 large numbers interactive teaching media`.

### Task 5: Build `rounding-worksheet.html` (ค่าประมาณและการประมาณผลลัพธ์ — `ค 1.1 ป.4/7`)

**Files:**
- Create: `public/games/math/rounding-worksheet.html`
- Modify: `scripts/verify-worksheet.mjs`
- Test: `tests/math-p4-worksheets.test.mjs`

**Interfaces:**
- Produces: `window.RoundingWorksheet = Object.freeze({ roundToPlace, generateRoundingProblem })`, `worksheetKey = 'rounding'`, `sourceMediaUrl = '/games/math/rounding.html'`, `indicators = ['ค 1.1 ป.4/7']`.
- Topics (`#selTopic`): `mixed`, `tens` (เต็มสิบ), `hundreds` (เต็มร้อย), `thousands` (เต็มพัน), `ten_thousands` (เต็มหมื่น/แสน/ล้าน), `estimate_op` (ประมาณผลบวก/ลบ/คูณ/หารอย่างสมเหตุสมผล).
- Visual Scaffold: **Inline SVG Number Line** showing lower bound, midpoint (`5` marker), upper bound, and tick mark for the number; plus explicit highlight boxes for **"หลักที่ต้องการประมาณ"** and **"เลขโดดทางขวา (0–4 ปัดลง / 5–9 ปัดขึ้น)"**.

- [ ] **Step 1: Write failing unit tests in `tests/math-p4-worksheets.test.mjs`**
  Test exact rounding edge cases:
  - `roundToPlace(450, 100)` → `{ result: 500, decisionDigit: 5, direction: 'up' }` (half-up)
  - `roundToPlace(449, 100)` → `{ result: 400, decisionDigit: 4, direction: 'down' }`
  - `roundToPlace(999600, 1000)` → `{ result: 1000000, decisionDigit: 6, direction: 'up' }` (carry across 9s)
  - `estimate_op` checks both rounded operands and estimated result.
- [ ] **Step 2: Run test to verify it fails**
  Run: `node --test tests/math-p4-worksheets.test.mjs`
- [ ] **Step 3: Implement `public/games/math/rounding-worksheet.html`**
  - 6 questions/page (2×3) default with SVG number line + 2-step decision box + answer line; 5 questions/page (1×5) with enlarged number line.
  - Zero-shift `◀/▶/👁` reveal + `KampaiWorksheetSets` + `worksheet-modes.js`.
- [ ] **Step 4: Run unit tests, `pnpm verify:worksheet`, and real HTTP/browser A4 check**
- [ ] **Step 5: Commit**
  Commit `feat(worksheets): build Grade 4 rounding & estimation worksheet with SVG number line`.

### Task 6: Upgrade Paired Media `public/games/math/rounding.html`

**Files:**
- Modify: `public/games/math/rounding.html`

**Interfaces:**
- Produces: updated `rounding.html` adding (a) full P.4 places up to เต็มหมื่น/เต็มแสน/เต็มล้าน + การประมาณผลลัพธ์, (b) interactive SVG Number Line with visual midpoint drop, (c) user-triggered Thai TTS via `KAMPAI.sound.speak()`, (d) CTA button "เปิดใบงานค่าประมาณ" pointing to `/games/math/rounding-worksheet.html`, and (e) `window.getState()`.

- [ ] **Step 1: Inspect `public/games/math/rounding.html` and upgrade to match `rounding-worksheet.html` vocabulary and places**
- [ ] **Step 2: Run `pnpm verify:media public/games/math/rounding.html` and verify at `360×800`, `768×1024`, `1280×720`**
- [ ] **Step 3: Commit**
  Commit `feat(media): upgrade rounding teaching media with SVG number line, TTS, and worksheet link`.

### Task 7: Create `add-sub-p4-worksheet.html` (การบวก-ลบ > 100,000 และหาตัวไม่ทราบค่า □ — `ค 1.1 ป.4/8`)

**Files:**
- Create: `public/games/math/add-sub-p4-worksheet.html`
- Modify: `scripts/verify-worksheet.mjs`
- Test: `tests/math-p4-worksheets.test.mjs`

**Interfaces:**
- Produces: `window.AddSubP4Worksheet = Object.freeze({ traceVerticalAdd, traceVerticalSub, generateProblem })`, `worksheetKey = 'add-sub-p4'`, `sourceMediaUrl = '/games/math/add-sub-p4-media.html'`, `indicators = ['ค 1.1 ป.4/8']`.
- Topics (`#selTopic`): `mixed`, `add` (ตั้งบวกมีทด >100,000), `sub` (ตั้งลบมีกระจาย/ข้ามศูนย์ >100,000), `unknown` (หาตัวไม่ทราบค่า □ ด้วยความสัมพันธ์การบวก-ลบ + บาร์โมเดล).
- Process Scaffold:
  - For `add` / `sub`: True vertical digit-column board (like `multiplication-worksheet.html`'s `.mg`) with **top carry/borrow slots** above each column, comma separators, and reverse-check line (`ตรวจคำตอบ`).
  - For `unknown` (e.g., `□ + 245,800 = 612,500` or `500,000 − □ = 184,325`): **Inline SVG Part-Part-Whole Bar Model** + equation conversion line (`□ = ...`) + vertical workspace.

- [ ] **Step 1: Write failing unit tests in `tests/math-p4-worksheets.test.mjs`**
  Test borrow-across-zero trace (`500000 - 184325 = 315675` with exact per-column borrow digits), carry-chain addition (`999999 + 123456 = 1123455`), and all 4 unknown-box forms (`□+b=c`, `a+□=c`, `□-b=c`, `a-□=c`) verifying `unknownValue >= 0` and exact identity check.
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement `public/games/math/add-sub-p4-worksheet.html`**
  Default 6 questions/page (2×3) for comfortable 6–7 digit vertical columns + 5 questions/page mode.
- [ ] **Step 4: Run unit tests, `pnpm verify:worksheet`, and real HTTP/browser A4 check**
- [ ] **Step 5: Commit**
  Commit `feat(worksheets): add Grade 4 large addition, subtraction & unknown-box worksheet`.

### Task 8: Create `add-sub-p4-media.html`, Cover, Pair Mappings & Wave 1 DB Migration

**Files:**
- Create: `public/games/math/add-sub-p4-media.html`
- Create: `public/games/math/add-sub-p4-media-cover.png`
- Modify: `src/lib/edu-hub-worksheet-pairs.ts`
- Modify: `src/services/worksheet-sets.service.ts`
- Create: `supabase/migrations/602_seed_math_p4_wave1_semester1_core.sql`
- Modify: `src/components/admin/system/SystemOverview.tsx`

- [ ] **Step 1: Build `public/games/math/add-sub-p4-media.html`**
  Interactive step-by-step vertical addition (carry animation) / subtraction (borrow-across-zero step-by-step) + Interactive Bar Model for finding `□`, with user-triggered Thai TTS and CTA to `add-sub-p4-worksheet.html`.
- [ ] **Step 2: Generate 16:9 covers via `node scripts/make-cover.mjs` for `large-numbers-p4` and `add-sub-p4`**
- [ ] **Step 3: Write and apply `supabase/migrations/602_seed_math_p4_wave1_semester1_core.sql`**
  - Publish `large-numbers-p4-worksheet.html` + `large-numbers-p4-media.html` (map `ค 1.1 ป.4/1`, `ป.4/2`).
  - Publish `rounding-worksheet.html` (set `is_published = true` on existing `4b14bbd8-3a49-4ee4-bed6-3795f9cb5412` and update description/build_version, map `ค 1.1 ป.4/7`).
  - Publish `add-sub-p4-worksheet.html` + `add-sub-p4-media.html` (map `ค 1.1 ป.4/8`).
- [ ] **Step 4: Run full Wave 1 verification (`verify:worksheet`, `verify:media`, `verify:worksheet:production`, `pnpm build`)**
- [ ] **Step 5: Sync `SystemOverview.tsx` versionHistory and commit Wave 1 release**

---

## Wave 2 — High Priority: Mixed Operations & 2-Step Word Problems (บทที่ 4)

*Why second:* Follows immediately after Multiplication/Division (which are already approved!) to complete the entire Semester 1 arithmetic arc (`ค 1.1 ป.4/10, 4/11, 4/12`), and replaces the broken `word-problem-hub-worksheet.html` (which currently has garbled Arabic text and Grade 1 problems).

### Task 9: Rebuild `word-problem-hub-worksheet.html` (ระคน & โจทย์ปัญหา 2 ขั้นตอน ป.4)

**Files:**
- Modify (Full Rebuild): `public/games/math/word-problem-hub-worksheet.html`
- Modify: `scripts/verify-worksheet.mjs`
- Test: `tests/math-p4-worksheets.test.mjs`

**Interfaces:**
- Produces: `window.WordProblemP4Worksheet = Object.freeze({ evaluateOrderOfOps, generateMixedOps, generateTwoStepWordProblem })`, `worksheetKey = 'math-word-problem-p4'`, `sourceMediaUrl = '/games/math/math-word-problem-hub/index.html'`, `indicators = ['ค 1.1 ป.4/10', 'ค 1.1 ป.4/11', 'ค 1.1 ป.4/12']`.
- Topics (`#selTopic`):
  - `mixed` (ผสมทุกทักษะ)
  - `order_paren` (บวก ลบ คูณ หารระคน — มีวงเล็บ)
  - `order_noparen` (บวก ลบ คูณ หารระคน — ไม่มีวงเล็บ: ทำ ×÷ ก่อน +−)
  - `word_2step` (โจทย์ปัญหา 2 ขั้นตอน — ประโยคสัญลักษณ์ + วิธีทำ 2 ขั้น + ตรวจความสมเหตุสมผล)
  - `create_problem` (สร้างโจทย์ปัญหา 2 ขั้นตอนจากประโยคสัญลักษณ์ `ค 1.1 ป.4/12`)
- Layout: **Default 5 questions/page (1 column × 5 rows)** for 2-step word problems (ample room for Thai story text + 4-step box: ① ประโยคสัญลักษณ์ ② ขั้นที่ 1 ③ ขั้นที่ 2 ④ ตอบพร้อมหน่วย), and **6 questions/page (2×3)** for pure order-of-operations (`order_paren`, `order_noparen`) with a **2-tier calculation funnel** showing which operation runs first.

- [ ] **Step 1: Write failing unit tests in `tests/math-p4-worksheets.test.mjs`**
  Assert:
  - Zero occurrences of garbled text (`แอปple`, `ط`, `ค 1.2 ป.4/1`).
  - `evaluateOrderOfOps` strictly enforces parentheses first → `×`/`÷` left-to-right → `+`/`−` left-to-right, and every generated division step divides cleanly with integer intermediate results.
  - Every generated 2-step word problem yields a positive integer result matching realistic Thai school/market prices and quantities.
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Rebuild `public/games/math/word-problem-hub-worksheet.html`**
  Procedural parameterized Thai word-problem templates (12+ distinct 2-step structures: ซื้อหลายชิ้นแล้วจ่ายเงินทอน, แบ่งของหลังรวม, หาส่วนต่างหลังคูณ, เงินออมหลายวันแล้วซื้อของ, ผลิตแล้วบรรจุกล่อง, etc.) generating 200+ non-repeating realistic Grade 4 scenarios.
- [ ] **Step 4: Run unit tests, `pnpm verify:worksheet`, and real HTTP/browser A4 check (including longest 2-step story text)**
- [ ] **Step 5: Commit**
  Commit `feat(worksheets): rebuild Grade 4 mixed-ops and 2-step word problem worksheet`.

### Task 10: Upgrade Paired Media `public/games/math/math-word-problem-hub/index.html` & Wave 2 DB Migration

**Files:**
- Modify: `public/games/math/math-word-problem-hub/index.html`
- Create: `supabase/migrations/603_update_math_p4_wave2_word_problems.sql`
- Modify: `src/components/admin/system/SystemOverview.tsx`

- [ ] **Step 1: Upgrade `math-word-problem-hub/index.html`**
  Add 2 clear Grade 4 modes matching the worksheet: (1) ลำดับการคำนวณระคน (ไฮไลต์ขั้นที่ทำก่อนด้วยกรอบสีทีละขั้น), (2) โจทย์ปัญหา 2 ขั้นตอนแบบ 4 ขั้น + บาร์โมเดล (ไฮไลต์สิ่งที่โจทย์กำหนด/สิ่งที่โจทย์ถาม → แปลงเป็นประโยคสัญลักษณ์ → คิดขั้น 1 & ขั้น 2 → ตรวจ), plus user-triggered Thai TTS and CTA to `/games/math/word-problem-hub-worksheet.html`.
- [ ] **Step 2: Write and apply `603_update_math_p4_wave2_word_problems.sql`**
  Update title/description/indicators (`ค 1.1 ป.4/10, 4/11, 4/12`) on canonical `word-problem-hub-worksheet.html` row (`6259fa34-d424-46fc-98a4-825884a21b63`).
- [ ] **Step 3: Verify `verify:media`, `verify:worksheet`, `verify:worksheet:production`, real browser, and commit Wave 2**

---

## Wave 3 — High Priority: Semester 2 Fractions & Decimals Mastery (บทที่ 6–7)

*Why third:* Fractions and Decimals account for **8 of the 22 Grade 4 indicators** (`ค 1.1 ป.4/3–6`, `4/13–16`). `improper-to-mixed-worksheet.html` is already approved, and `math-decimal-hub/index.html` (91 KB) is already a strong media studio — upgrading the two paired worksheets brings the whole unit to Gold Standard quickly.

### Task 11: Upgrade `math-fraction-hub-worksheet.html` for Full P.4 Multiple-Denominator Fractions

**Files:**
- Modify: `public/games/math/math-fraction-hub-worksheet.html`
- Test: `tests/math-p4-worksheets.test.mjs`

**Interfaces:**
- Produces: `window.__FRACTION_HUB_TEST__` expanded with `compare_mult` (เปรียบเทียบตัวส่วนเป็นพหุคูณ), `order_mult` (เรียงลำดับเศษส่วน/จำนวนคละตัวส่วนพหุคูณ), `add_mult` (บวกเศษส่วน/จำนวนคละตัวส่วนพหุคูณ), `sub_mult` (ลบเศษส่วน/จำนวนคละตัวส่วนพหุคูณ), `word_frac` (โจทย์ปัญหาบวก-ลบเศษส่วน/จำนวนคละ `ค 1.1 ป.4/14`), alongside existing `shade`/`read`/`compare` visual tasks.
- Process Scaffold: Explicit **step ① ทำตัวส่วนให้เท่ากัน** (`× k` ทั้งเศษและส่วน) → **step ② บวก/ลบตัวเศษ** → **step ③ ทำเป็นเศษส่วนอย่างต่ำ / จำนวนคละ** using stacked `.frac-stack` & `.mixed-number` typography (matching `improper-to-mixed-worksheet.html`).
- Indicators: `ค 1.1 ป.4/3, ค 1.1 ป.4/4, ค 1.1 ป.4/13, ค 1.1 ป.4/14`.

- [ ] **Step 1: Write failing unit tests in `tests/math-p4-worksheets.test.mjs`**
  Verify multiple-denominator pair generation (`max(d1,d2) % min(d1,d2) === 0`, `d1 !== d2`), exact simplified & mixed-number answers (e.g., `1/2 + 3/4 = 5/4 = 1 1/4`, `2 1/3 − 5/6 = 1 1/2`), and non-negative subtraction results.
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Upgrade `public/games/math/math-fraction-hub-worksheet.html`**
  - Add full multiple-denominator topics + Grade 4 fraction word problems (`ค 1.1 ป.4/14`).
  - Upgrade toolbar to match Gold Standard `◀ ข้อก่อน` / `▶ เฉลยข้อถัดไป` / `👁 ทั้งหมด` zero-shift reveal (currently only has `btnAnswers`!).
  - Remove `improper_mixed` overlap notice/link gently to `improper-to-mixed-worksheet.html` or keep optional while defaulting `mixed` to P.4 compare/order/add/sub/word.
- [ ] **Step 4: Run unit tests, `pnpm verify:worksheet`, and real HTTP/browser A4 check**
- [ ] **Step 5: Commit**
  Commit `feat(worksheets): upgrade Grade 4 fraction worksheet with multiple-denominator steps and word problems`.

### Task 12: Upgrade Paired Media `public/games/math/math-fraction-hub/index.html`

**Files:**
- Modify: `public/games/math/math-fraction-hub/index.html`

- [ ] **Step 1: Add interactive "ทำตัวส่วนให้เท่ากัน" (Bar Subdivision Visualizer)**
  Show visually how splitting each part of `1/2` into 2 sub-parts turns it into `2/4` before comparing or adding/subtracting with `1/4`, plus user-triggered Thai TTS and CTA to `/games/math/math-fraction-hub-worksheet.html`.
- [ ] **Step 2: Run `pnpm verify:media` and verify at `360×800`, `768×1024`, `1280×720`**
- [ ] **Step 3: Commit**
  Commit `feat(media): add visual multiple-denominator subdivision and TTS to math-fraction-hub`.

### Task 13: Upgrade `math-decimal-hub-worksheet.html` (Procedural Generator + Vertical Dot Alignment + P.4 3-Place & 2-Step) & Wave 3 DB Migration

**Files:**
- Modify: `public/games/math/math-decimal-hub-worksheet.html`
- Create: `supabase/migrations/604_update_math_p4_wave3_fractions_decimals.sql`
- Modify: `src/components/admin/system/SystemOverview.tsx`
- Test: `tests/math-p4-worksheets.test.mjs`

**Interfaces:**
- Produces: procedural seeded generator replacing the fixed 40-item array (supporting 1–3 decimal places for Grade 4 per `ค 1.1 ป.4/5, 4/6, 4/15, 4/16`), **Vertical Decimal-Point Alignment Grid** (columns: `สิบ | หน่วย | . | ส่วนสิบ | ส่วนร้อย | ส่วนพัน` with fixed decimal dot column and carry/borrow slots) for `addsub`, and a `word_2step` topic for 2-step decimal word problems (`ค 1.1 ป.4/16`).

- [ ] **Step 1: Write failing unit tests in `tests/math-p4-worksheets.test.mjs`**
  Test exact integer-scaled decimal arithmetic (avoiding JS floating-point `0.1 + 0.2 = 0.30000000000000004`), 3-place borrow across zeros (`10 − 4.655 = 5.345`), Thai decimal reading (`12.408` → `'สิบสองจุดสี่ศูนย์แปด'`), and 2-step decimal word problems.
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Upgrade `public/games/math/math-decimal-hub-worksheet.html`**
  - Fix Grade 4 option label from `ป.4 (1–2 ตำแหน่ง)` → `ป.4 (ไม่เกิน 3 ตำแหน่ง)` per official `ค 1.1 ป.4/5, 4/15`.
  - Add procedural generator + vertical dot-aligned calculation grid + 2-step word problems + `◀/▶/👁` zero-shift reveal.
  - Ensure `math-decimal-hub/index.html` links cleanly to it.
- [ ] **Step 4: Write and apply `604_update_math_p4_wave3_fractions_decimals.sql`**
  Link `ค 1.1 ป.4/15, ป.4/16` to `math-decimal-hub-worksheet.html` and `ค 1.1 ป.4/3, 4/4, 4/13, 4/14` to `math-fraction-hub-worksheet.html`.
- [ ] **Step 5: Run full Wave 3 checks (`test`, `verify:worksheet`, `verify:media`, `verify:worksheet:production`, real browser A4) and commit**

---

## Wave 4 — Medium-High Priority: Geometry — Angles, Protractor & Rectangles (บทที่ 8–9)

*Why fourth:* Replaces the worst visual gap in the current library (`angle-worksheet.html` has no angle drawings at all!) and adapts the already-strong `rect-area-worksheet.html` so Grade 4 teachers get a dedicated Perimeter + Area + Rectangle Construction workflow instead of sorting through 11 P.4–P.6 shapes.

### Task 14: Rebuild `angle-worksheet.html` with Real Inline SVG Angles & Protractors (`ค 2.1 ป.4/2`, `ค 2.2 ป.4/1`)

**Files:**
- Modify (Full Rebuild): `public/games/math/angle-worksheet.html`
- Modify: `scripts/verify-worksheet.mjs`
- Test: `tests/math-p4-worksheets.test.mjs`

**Interfaces:**
- Produces: `window.AngleWorksheet = Object.freeze({ classifyAngle, renderAngleSvg, renderProtractorSvg, generateAngleProblem })`, `worksheetKey = 'math/angle'`, `sourceMediaUrl = '/games/math/angle-media.html'`, `indicators = ['ค 2.1 ป.4/2', 'ค 2.2 ป.4/1']`.
- Topics (`#selTopic`):
  - `mixed` (ผสมทุกทักษะ)
  - `name_classify` (บอกจุดยอด แขนของมุม เขียนสัญลักษณ์ `∠ABC` และจำแนกชนิด: แหลม/ฉาก/ป้าน/ตรง/กลับ — **SVG รูปมุมจริงไม่สปอยล์องศา!**)
  - `read_protractor` (อ่านขนาดมุมจาก **SVG โพรแทรกเตอร์ครึ่งวงกลมจริง** 0°–180° สเกล 5°/10° ชัดเจนทั้งด้านซ้ายและขวา)
  - `measure_draw` (วัดมุมด้วยไม้โพรแทรกเตอร์จริงบนกระดาษ — แขนมุมยาวอย่างน้อย 40 มม. ให้วางไม้โปรจริงได้! + ข้อสร้างมุมจากรังสีตั้งต้นที่กำหนด)
- Layout: **Default 6 questions/page (2×3)** or **5 questions/page (1×5)** — never 10/page because real protractor measurement needs physical ray length ≥ 35–40 mm!

- [ ] **Step 1: Write failing unit tests in `tests/math-p4-worksheets.test.mjs`**
  Assert:
  - `classifyAngle(35) === 'มุมแหลม'`, `classifyAngle(90) === 'มุมฉาก'`, `classifyAngle(135) === 'มุมป้าน'`, `classifyAngle(180) === 'มุมตรง'`, `classifyAngle(240) === 'มุมกลับ'`.
  - SVG ray endpoint coordinates match standard math angles (`x = cx + r*cos(-deg*π/180)`, `y = cy + r*sin(-deg*π/180)`) with no inverted Y-axis error.
  - Prompt HTML for `name_classify` and `read_protractor` NEVER contains the numeric degree string (no spoiler rule!).
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Rebuild `public/games/math/angle-worksheet.html`**
  - High-contrast monochrome-safe inline SVG rays, right-angle square symbol `∟` (only on reveal or explicit symbol questions), Thai/Latin vertex labels (`ก ข ค` / `A B C`), and crisp SVG semicircular protractor overlay for `read_protractor`.
  - Full `KampaiWorksheetSets` + `◀/▶/👁` zero-shift reveal + `worksheet-modes.js`.
- [ ] **Step 4: Run unit tests, `pnpm verify:worksheet`, and real HTTP/browser A4 check (verify grayscale clarity & physical ray length)**
- [ ] **Step 5: Commit**
  Commit `feat(worksheets): rebuild Grade 4 angle & protractor worksheet with accurate SVG diagrams`.

### Task 15: Upgrade Paired Media `public/games/math/angle-media.html`

**Files:**
- Modify: `public/games/math/angle-media.html`

- [ ] **Step 1: Upgrade `angle-media.html`**
  Add interactive draggable protractor + angle ray builder (0°–360° showing แหลม/ฉาก/ป้าน/ตรง/กลับ + ชื่อมุม/จุดยอด/แขนของมุม + สัญลักษณ์), user-triggered Thai TTS, `window.getState()`, and CTA to `/games/math/angle-worksheet.html`.
- [ ] **Step 2: Run `pnpm verify:media public/games/math/angle-media.html` and verify at `360×800`, `768×1024`, `1280×720`**
- [ ] **Step 3: Commit**

### Task 16: Upgrade `rect-area-worksheet.html` with Dedicated Grade 4 Mode (Perimeter + Area + Rectangle Construction)

**Files:**
- Modify: `public/games/math/rect-area-worksheet.html`
- Test: `tests/math-p4-worksheets.test.mjs`

**Interfaces:**
- Produces: new Grade 4 presets in `#selTopic` while preserving all 11 existing shapes (backward compatible with saved `rect-area` sets!):
  - `p4_perimeter` (ป.4: ความยาวรอบรูปสี่เหลี่ยมมุมฉาก — จัตุรัส & ผืนผ้า)
  - `p4_area` (ป.4: พื้นที่สี่เหลี่ยมมุมฉาก — นับตาราง 1 ตร.ซม. & สูตร ก×ย)
  - `p4_both` (ป.4: แยกความต่าง รอบรูป vs พื้นที่ + โจทย์ปัญหา `ค 2.1 ป.4/3`)
  - `p4_construct` (ป.4: สร้างรูปสี่เหลี่ยมมุมฉากบนตารางจุด/กริดตามด้านที่กำหนด `ค 2.2 ป.4/2`)
- Default for Grade 4: `#selPageCount` defaults to `1` (instead of printing 11 pages of P.5–P.6 shapes by surprise!) while retaining `11` ("สร้างครบ 11 รูปทรง") as an explicit option.

- [ ] **Step 1: Write failing unit tests in `tests/math-p4-worksheets.test.mjs`**
  Test perimeter (`2*(w+h)`, `4*s`), area (`w*h`, `s*s`), composite P.4 L-shape word problems, and grid construction SVG dimensions, plus verify existing `verify:worksheet` rules for `rect-area` still pass.
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Upgrade `public/games/math/rect-area-worksheet.html`**
- [ ] **Step 4: Run unit tests, `pnpm verify:worksheet`, and real HTTP/browser A4 check across 5 & 10 counts + all 4 new P.4 topics + legacy shapes**
- [ ] **Step 5: Commit**
  Commit `feat(worksheets): add Grade 4 perimeter, area, word-problem, and grid-construction modes to rect-area`.

### Task 17: Upgrade Paired Media `public/games/math/rect-area-media.html` & Wave 4 DB Migration

**Files:**
- Modify: `public/games/math/rect-area-media.html`
- Create: `supabase/migrations/605_update_math_p4_wave4_angles_rectangles.sql`
- Modify: `src/components/admin/system/SystemOverview.tsx`

- [ ] **Step 1: Add "สร้างสี่เหลี่ยมมุมฉากบนกริด" tab + user-triggered Thai TTS to `rect-area-media.html` and verify `verify:media`**
- [ ] **Step 2: Write and apply `605_update_math_p4_wave4_angles_rectangles.sql`**
  Update metadata & indicator links (`ค 2.1 ป.4/2, ค 2.2 ป.4/1` for `angle-worksheet.html`; `ค 2.1 ป.4/3, ค 2.2 ป.4/2` for `rect-area-worksheet.html`).
- [ ] **Step 3: Verify `verify:worksheet:production`, real browser, and commit Wave 4**

---

## Wave 5 — Complete 100% Curriculum: Time & Data/Two-Way Tables (บทที่ 5 & บทที่ 10)

*Why fifth:* Completes the final 2 official Grade 4 indicators (`ค 2.1 ป.4/1` Time Word Problems, `ค 3.1 ป.4/1` Bar Charts & Two-Way Tables) to reach **22/22 indicators at Gold Standard**.

### Task 18: Create `time-p4-worksheet.html` (เวลาและโจทย์ปัญหาเกี่ยวกับเวลา ป.4 — `ค 2.1 ป.4/1`)

**Files:**
- Create: `public/games/math/time-p4-worksheet.html`
- Modify: `scripts/verify-worksheet.mjs`
- Test: `tests/math-p4-worksheets.test.mjs`

**Interfaces:**
- Produces: `window.TimeP4Worksheet = Object.freeze({ convertTimeUnit, calcElapsedMinutes, generateTimeProblem })`, `worksheetKey = 'time-p4'`, `sourceMediaUrl = '/games/math/time-p4-media.html'`, `indicators = ['ค 2.1 ป.4/1']`.
- Topics (`#selTopic`):
  - `mixed` (ผสมทุกทักษะ)
  - `convert` (แปลงหน่วยเวลา: วินาที↔นาที, นาที↔ชั่วโมง, ชั่วโมง↔วัน, วัน↔สัปดาห์/เดือน/ปี)
  - `elapsed_timeline` (หาระยะเวลาด้วย **Inline SVG เส้นเวลา (Timeline)** — เช่น เริ่ม 08:45 น. ถึง 11:20 น. ใช้เวลากี่ชั่วโมง กี่นาที)
  - `schedule` (อ่านตารางเวลาเดินทาง/ตารางกิจกรรมแล้วตอบคำถาม)
  - `word_time` (โจทย์ปัญหาเกี่ยวกับเวลา 1–2 ขั้นตอน พร้อมวิธีทำ)
- Layout: 6 questions/page (2×3) or 5 questions/page (1×5) with SVG jump-arc timeline for `elapsed_timeline`.

- [ ] **Step 1: Write failing unit tests in `tests/math-p4-worksheets.test.mjs`**
  Test unit conversions (`150 นาที = 2 ชม. 30 นาที`, `3 วัน 6 ชม. = 78 ชม.`), cross-hour elapsed calculations (`08:45 → 11:20 = 2 ชม. 35 นาที`), and schedule duration checks.
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement `public/games/math/time-p4-worksheet.html`**
- [ ] **Step 4: Run unit tests, `pnpm verify:worksheet`, and real HTTP/browser A4 check**
- [ ] **Step 5: Commit**
  Commit `feat(worksheets): add Grade 4 time conversion, timeline & word problems worksheet`.

### Task 19: Create Paired Media `time-p4-media.html` + Cover

**Files:**
- Create: `public/games/math/time-p4-media.html`
- Create: `public/games/math/time-p4-media-cover.png`
- Modify: `src/lib/edu-hub-worksheet-pairs.ts`

- [ ] **Step 1: Implement `time-p4-media.html`**
  Interactive Timeline Hopper (กระโดดทีละชั่วโมงและนาทีบนเส้นเวลา SVG) + Unit Conversion Lab + Schedule Explorer, with user-triggered Thai TTS, `window.getState()`, and CTA to `/games/math/time-p4-worksheet.html`.
- [ ] **Step 2: Generate 16:9 cover via `node scripts/make-cover.mjs`, run `pnpm verify:media`, verify at `360×800`, `768×1024`, `1280×720`, and commit**

### Task 20: Rebuild `data-chart-worksheet.html` (แผนภูมิแท่ง + ย่นระยะ + ตารางสองทาง — `ค 3.1 ป.4/1`)

**Files:**
- Modify (Full Rebuild): `public/games/math/data-chart-worksheet.html`
- Modify: `scripts/verify-worksheet.mjs`
- Test: `tests/math-p4-worksheets.test.mjs`

**Interfaces:**
- Produces: `window.DataChartP4Worksheet = Object.freeze({ buildBarChartSvg, buildTwoWayTable, generateDataProblem })`, `worksheetKey = 'math-data-p4'`, `sourceMediaUrl = '/games/math/math-data-hub/index.html'`, `indicators = ['ค 3.1 ป.4/1']`.
- Topics (`#selTopic`):
  - `mixed` (ผสมทุกทักษะ)
  - `bar_read` (อ่านและวิเคราะห์ **Inline SVG แผนภูมิแท่งจริง** มีแกนตั้ง-แกนนอน-เส้นกริด-ชื่อแผนภูมิ-หน่วย)
  - `bar_broken` (**Inline SVG แผนภูมิแท่งแบบย่นระยะ `⚡` บนแกนตั้ง** — จุดเด่นหลักสูตร ป.4!)
  - `two_way` (**ตารางสองทาง Two-Way Table** พร้อมช่องเว้นว่างให้เติมยอดรวมแถว/คอลัมน์ + โจทย์วิเคราะห์ 2–3 ข้อย่อย)
  - `bar_draw` (สร้างแผนภูมิแท่งลงบนกริดสเกลที่กำหนดจากตารางข้อมูล)
- Layout: **Default 4 or 5 questions/page (1 column)** or **2 large chart cases per A4 sheet with 3–4 sub-questions each** (mirroring real Thai Grade 4 classroom exams so charts and two-way tables are big, crisp, and genuinely readable!).

- [ ] **Step 1: Write failing unit tests in `tests/math-p4-worksheets.test.mjs`**
  Assert:
  - Every `two_way` table's row totals and column totals sum identically to the grand total.
  - Every `bar_broken` chart has `startValue > 0` with a visible zigzag break marker and accurate bar heights relative to the axis scale.
  - Zero non-Thai corporate labels (`Q1`, `Q2`, `A/B/C`).
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Rebuild `public/games/math/data-chart-worksheet.html`**
  Keep required `verify:worksheet` tokens (`mini-table`, `chart-grid`, `scale-box`) while upgrading visuals to true monochrome-safe SVG bar charts and real two-way tables with `KampaiWorksheetSets` + `◀/▶/👁` reveal.
- [ ] **Step 4: Run unit tests, `pnpm verify:worksheet`, and real HTTP/browser A4 check**
- [ ] **Step 5: Commit**
  Commit `feat(worksheets): rebuild Grade 4 bar chart (with broken axis) and two-way table worksheet`.

### Task 21: Upgrade Paired Media `public/games/math/math-data-hub/index.html` & Wave 5 DB Migration

**Files:**
- Modify: `public/games/math/math-data-hub/index.html`
- Create: `supabase/migrations/606_seed_math_p4_wave5_time_and_data.sql`
- Modify: `src/components/admin/system/SystemOverview.tsx`

- [ ] **Step 1: Upgrade `math-data-hub/index.html`**
  Add interactive **ตารางสองทาง (Two-Way Table)** builder & **แผนภูมิแท่งแบบย่นระยะ** toggle (compare normal axis vs broken axis visually!), user-triggered Thai TTS, `window.getState()`, and CTA to `/games/math/data-chart-worksheet.html`.
- [ ] **Step 2: Write and apply `606_seed_math_p4_wave5_time_and_data.sql`**
  Seed `time-p4-worksheet.html` + `time-p4-media.html` (`ค 2.1 ป.4/1`) and update `data-chart-worksheet.html` (`ค 3.1 ป.4/1`).
- [ ] **Step 3: Run full final verification (`node --test tests/math-p4-worksheets.test.mjs`, `pnpm verify:worksheet public/games/math`, `pnpm verify:media`, `pnpm verify:worksheet:production`, `pnpm build`)**
- [ ] **Step 4: Sync `SystemOverview.tsx` versionHistory and commit Wave 5 release**

---

## Self-Review Checklist Verification

- **Spec coverage:** All 5 approved worksheets preserved; all 8 redundant/broken P.4 worksheets retired/consolidated; all 5 duplicate DB rows cleaned; all 22/22 official P.4 indicators covered with 15 canonical worksheets + paired media; ordered by P.4 Semester 1 → Semester 2 teaching priority.
- **Type & path consistency:** `EXTRA_PAIRS`, `WORKSHEET_KEY_PATHS`, `sourceMediaUrl`, and migration SQL URLs all match exact filenames across Tasks 1–21.
- **Review Focus pinned to tests:** Duplicate/ghost URL checks (Task 1), math generator edge-case tests (Tasks 3, 5, 7, 9, 11, 13, 14, 16, 18, 20), SVG precision & monochrome checks (Tasks 5, 14, 18, 20), longest-string A4 zero-shift checks (every worksheet task), and fresh-open seed vs `?set=` replay checks (every worksheet task).
