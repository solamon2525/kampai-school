-- 624_seed_puzzle_board_ar_motion.sql
-- Seed unpublished shared genre engine shells (puzzle-board, ar-motion)
-- with game_docs v2.0.0. Strictly unpublished (is_published = false) until teachers curate content.

DO $$
DECLARE
  v_staff_id    uuid;
  v_cat_games   uuid;
  v_puzzle_url  text := '/games/engine/puzzle-board/index.html';
  v_ar_url      text := '/games/engine/ar-motion/index.html';
BEGIN
  SELECT id INTO v_staff_id FROM public.staff
  WHERE name LIKE '%ณัฐพงศ์%สิงห์ชมภู%' AND staff_type = 'teaching'
  ORDER BY created_at LIMIT 1;
  IF v_staff_id IS NULL THEN RETURN; END IF;

  SELECT id INTO v_cat_games FROM public.educational_hub_categories WHERE category_key = 'games';
  IF v_cat_games IS NULL THEN RETURN; END IF;

  INSERT INTO public.educational_hub_profiles (staff_id, is_hub_active)
  VALUES (v_staff_id, true) ON CONFLICT (staff_id) DO NOTHING;

  -- puzzle-board (unpublished shared genre engine shell)
  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order)
  SELECT v_staff_id, v_cat_games, 'link', 'Puzzle Board Engine (Shared)', v_puzzle_url, 'คณิตศาสตร์', 626
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items WHERE owner_staff_id = v_staff_id AND external_url = v_puzzle_url
  );

  UPDATE public.educational_hub_items
  SET game_slug = 'puzzle-board',
      tracked_game = true,
      is_published = false,
      game_play_style = 'puzzle-board',
      thumbnail_url = '/games/engine/puzzle-board/cover.svg',
      updated_at = now()
  WHERE owner_staff_id = v_staff_id AND external_url = v_puzzle_url;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, i.owner_staff_id,
         'Puzzle Board Engine v2 — กระดานพัซเซิลพิชิตโจทย์',
         ARRAY[
           '3 puzzle modes: sequence-order, equation-tile (safe parser), match-combine',
           'Single-step undo button & Ctrl+Z/Backspace with exact state & score rollback',
           'KampaiJuice eased tile pops, particle bursts, Fever mode & KAMPAI.sound v2',
           'Mastery Loop spaced re-queue + Thai explanation banner + KampaiVersus seeded boards'
         ],
         'v2.0.0',
         'Unpublished shared genre engine shell — migration 624'
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_puzzle_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format, features = EXCLUDED.features,
        version = EXCLUDED.version, notes = EXCLUDED.notes, updated_at = now();

  -- ar-motion (unpublished unified AR genre engine shell)
  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order)
  SELECT v_staff_id, v_cat_games, 'link', 'AR Motion Engine (Shared)', v_ar_url, 'วิทยาศาสตร์', 627
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items WHERE owner_staff_id = v_staff_id AND external_url = v_ar_url
  );

  UPDATE public.educational_hub_items
  SET game_slug = 'ar-motion',
      tracked_game = true,
      is_published = false,
      game_play_style = 'ar-motion',
      thumbnail_url = '/games/engine/ar-motion/cover.svg',
      updated_at = now()
  WHERE owner_staff_id = v_staff_id AND external_url = v_ar_url;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, i.owner_staff_id,
         'AR Motion Engine v2 — ขยับกายพิชิตคำตอบ',
         ARRAY[
           'Unified hands (KampaiHands) & zone (KampaiAR framediff) modes with zero CDN',
           'Mandatory zero-camera tap fallback with friendly Thai status badge',
           'Clean camera teardown (hands.stop(); hands = null;) on finish/restart/destroy',
           'Mastery Loop spaced re-queue + KampaiJuice bursts + KampaiVersus 3 modes'
         ],
         'v2.0.0',
         'Unpublished shared genre engine shell — migration 624'
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_ar_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format, features = EXCLUDED.features,
        version = EXCLUDED.version, notes = EXCLUDED.notes, updated_at = now();
END $$;
