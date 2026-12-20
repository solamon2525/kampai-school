-- =============================================================================
-- Migration 620: Safely unpublish legacy duplicate games & untrack teaching media
-- =============================================================================
-- Source manifest: docs/game-evolution/catalog-manifest.json
--   - archive-duplicate: 6 non-canonical duplicate entries (7 URL literals incl. raw UTF-8)
--   - reclassify-media:  27 pure teaching-media entries (+13 renamed *-media.html URLs from 427/429/431)
--
-- Non-destructive & idempotent:
--   - NEVER deletes from public.educational_hub_items or public.game_sessions
--   - NEVER updates public.game_sessions (all student history preserved)
--   - Safe to re-run (guards prevent churning updated_at once false)
--
-- DO NOT APPLY TO PRODUCTION (lkpqssbqxxpasidfqhpb) BEFORE USER SIGN-OFF AND
-- PRE-APPLY CHECKS:
--   1. Play-count check: confirm canonical survivors hold highest/expected plays,
--      especially `ppp` (/games/thai/ppp.html) vs `fishing-2`
--      (/games/thai/%E0%B8%95%E0%B8%81%E0%B8%9B%E0%B8%A5%E0%B8%B2%E0%B8%A1%E0%B8%B2%E0%B8%95%E0%B8%A3%E0%B8%B2%20%E0%B8%95%E0%B8%B1%E0%B8%A7%E0%B8%AA%E0%B8%B0%E0%B8%81%E0%B8%942.html),
--      `attack-on-noun` (v1/v2/v3 vs /games/thai/attack-on-noun/index.html),
--      and `wipod` vs `waipot`.
--   2. Canonical existence check: verify /games/thai/attack-on-noun/index.html
--      (seeded via scripts/seed-attack-on-noun-game.mjs, not a migration) exists
--      and is_published = true before unpublishing the three single-file variants.
--      Note: Migration 283 already remapped /games/math/math-hand-raising.html to
--      /games/math/math-hand-raising/index.html, so 0 rows matching the old URL is expected.
--   3. CRITICAL BLOCKER CHECK — /games/english/vocab-hub.html:
--      public/games/english/vocab-hub.html redirects to /play/vocab-hub, and
--      trackedGamesService.getBySlug() in src/services/game-play.service.ts:226
--      currently filters .eq('tracked_game', true).eq('is_published', true).
--      (Migration 513 also cloned vocab-hub.html to Kru Maliwan.)
--      Either update trackedGamesService.getBySlug() to allow vocab-hub when
--      tracked_game = false BEFORE applying this migration, or exempt vocab-hub
--      until the wrapper route is decoupled from tracked_game.
-- =============================================================================

-- 1. Unpublish non-canonical archive-duplicate rows (keep canonical survivors published)
UPDATE public.educational_hub_items
SET is_published = false,
    updated_at   = now()
WHERE is_published IS DISTINCT FROM false
  AND external_url IN (
    -- canonical: /games/math/math-hand-raising/index.html (remapped in migration 283)
    '/games/math/math-hand-raising.html',
    -- canonical: /games/thai/ppp.html (seeded percent-encoded in migrations 062 & 075, match raw UTF-8 too)
    '/games/thai/%E0%B8%95%E0%B8%81%E0%B8%9B%E0%B8%A5%E0%B8%B2%E0%B8%A1%E0%B8%B2%E0%B8%95%E0%B8%A3%E0%B8%B2%20%E0%B8%95%E0%B8%B1%E0%B8%A7%E0%B8%AA%E0%B8%B0%E0%B8%81%E0%B8%942.html',
    '/games/thai/ตกปลามาตรา ตัวสะกด2.html',
    -- canonical: /games/thai/attack-on-noun/index.html
    '/games/thai/attack-noun.html',
    '/games/thai/attack-on-noun.html',
    '/games/thai/attnoun.html',
    -- canonical: /games/thai/wipod.html
    '/games/thai/waipot.html'
  );

-- 2. Mark confirmed pure teaching-media rows as untracked (keep published)
UPDATE public.educational_hub_items
SET tracked_game = false,
    updated_at   = now()
WHERE tracked_game IS DISTINCT FROM false
  AND external_url IN (
    -- English (6 manifest entries + 4 dual-track *-media.html renames from migration 427)
    '/games/english/english-grammar-p45-hub/index.html',
    '/games/english/follow-instructions.html',
    '/games/english/follow-instructions-media.html',
    '/games/english/grammar-mini.html',
    '/games/english/grammar-mini-media.html',
    '/games/english/phonics-chart.html',
    '/games/english/phonics-media.html',
    '/games/english/sight-words-p4.html',
    '/games/english/sight-words-media.html',
    '/games/english/vocab-hub.html',
    -- Math (8 manifest entries + 1 dual-track *-media.html rename from migration 431)
    '/games/math/fraction-pieces.html',
    '/games/math/fraction-pieces-media.html',
    '/games/math/math-data-hub/index.html',
    '/games/math/math-decimal-hub/index.html',
    '/games/math/math-fraction-hub/index.html',
    '/games/math/math-geometry-hub/index.html',
    '/games/math/math-word-problem-hub/index.html',
    '/games/math/rounding.html',
    '/games/math/times-table.html',
    -- Science (4 manifest entries + 3 dual-track *-media.html renames from migrations 429 & 431)
    '/games/science/science-p45-hub/index.html',
    '/games/science/states-of-matter.html',
    '/games/science/states-of-matter-media.html',
    '/games/science/vertebrate-sort.html',
    '/games/science/vertebrate-sort-media.html',
    '/games/science/water-cycle.html',
    '/games/science/water-cycle-media.html',
    -- Social (3 manifest entries + 2 dual-track *-media.html renames from migration 429)
    '/games/social/social-thailand-hub/index.html',
    '/games/social/sukhothai-timeline.html',
    '/games/social/sukhothai-timeline-media.html',
    '/games/social/thailand-map.html',
    '/games/social/thailand-map-media.html',
    -- Thai (6 manifest entries + 3 dual-track *-media.html renames from migration 431)
    '/games/thai/fact-opinion.html',
    '/games/thai/fact-opinion-media.html',
    '/games/thai/sentence-structure.html',
    '/games/thai/sentence-structure-media.html',
    '/games/thai/thai-idiom-hub/index.html',
    '/games/thai/thai-matra-chart.html',
    '/games/thai/thai-sara-chart.html',
    '/games/thai/thai-word-types.html',
    '/games/thai/thai-word-types-media.html'
  );
