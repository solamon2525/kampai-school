-- 623_seed_top_down_arena_racer_runner.sql
-- Seed unpublished Phaser 3 blueprint genre engine shells (top-down-arena, racer-runner)
-- with game_docs v2.0.0. Strictly unpublished (is_published = false) until teachers curate content.

DO $$
DECLARE
  v_staff_id    uuid;
  v_cat_games   uuid;
  v_arena_url   text := '/games/engine/top-down-arena/index.html';
  v_racer_url   text := '/games/engine/racer-runner/index.html';
BEGIN
  SELECT id INTO v_staff_id FROM public.staff
  WHERE name LIKE '%ณัฐพงศ์%สิงห์ชมภู%' AND staff_type = 'teaching'
  ORDER BY created_at LIMIT 1;
  IF v_staff_id IS NULL THEN RETURN; END IF;

  SELECT id INTO v_cat_games FROM public.educational_hub_categories WHERE category_key = 'games';
  IF v_cat_games IS NULL THEN RETURN; END IF;

  INSERT INTO public.educational_hub_profiles (staff_id, is_hub_active)
  VALUES (v_staff_id, true) ON CONFLICT (staff_id) DO NOTHING;

  -- top-down-arena (unpublished Phaser 3 blueprint engine shell)
  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order)
  SELECT v_staff_id, v_cat_games, 'link', 'Top-Down Arena Engine (Phaser 3)', v_arena_url, 'คณิตศาสตร์', 624
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items WHERE owner_staff_id = v_staff_id AND external_url = v_arena_url
  );

  UPDATE public.educational_hub_items
  SET game_slug = 'top-down-arena',
      tracked_game = true,
      is_published = false,
      game_play_style = 'top-down-arena',
      thumbnail_url = '/games/engine/top-down-arena/cover.svg',
      updated_at = now()
  WHERE owner_staff_id = v_staff_id AND external_url = v_arena_url;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, i.owner_staff_id,
         'Top-Down Arena Engine v2 (Phaser 3.88.2) — อารีน่าพิชิตโจทย์',
         ARRAY[
           'Phaser 3.88.2 vendored local (zero CDN) + Arcade Physics',
           'WASD/Arrows + on-screen D-pad/Fire + click-to-shoot',
           'KampaiPhaser.attachJuice (hit-stop, trauma shake, particle bursts) + Fever mode',
           'Mastery Loop spaced re-queue + Thai explanation micro-toast + KampaiVersus 3 modes'
         ],
         'v2.0.0',
         'Unpublished Phaser 3 blueprint genre engine shell — migration 623'
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_arena_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format, features = EXCLUDED.features,
        version = EXCLUDED.version, notes = EXCLUDED.notes, updated_at = now();

  -- racer-runner (unpublished Phaser 3 blueprint engine shell)
  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order)
  SELECT v_staff_id, v_cat_games, 'link', 'Racer Runner Engine (Phaser 3)', v_racer_url, 'วิทยาศาสตร์', 625
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items WHERE owner_staff_id = v_staff_id AND external_url = v_racer_url
  );

  UPDATE public.educational_hub_items
  SET game_slug = 'racer-runner',
      tracked_game = true,
      is_published = false,
      game_play_style = 'racer-runner',
      thumbnail_url = '/games/engine/racer-runner/cover.svg',
      updated_at = now()
  WHERE owner_staff_id = v_staff_id AND external_url = v_racer_url;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, i.owner_staff_id,
         'Racer Runner Engine v2 (Phaser 3.88.2) — เทอร์โบรันเนอร์ 3 เลน',
         ARRAY[
           'Phaser 3.88.2 vendored local (zero CDN) + 3-lane answer gates',
           'Turbo boost surge, speed lines, Act 1-3 pacing & BGM intensity',
           'KampaiNet/KampaiMatch interpolated rival ghost racers (match.opponents())',
           'Mastery Loop spaced re-queue + Thai explanation micro-toast + KampaiVersus 3 modes'
         ],
         'v2.0.0',
         'Unpublished Phaser 3 blueprint genre engine shell — migration 623'
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_racer_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format, features = EXCLUDED.features,
        version = EXCLUDED.version, notes = EXCLUDED.notes, updated_at = now();
END $$;
