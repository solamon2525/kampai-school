-- 622_seed_quiz_builder_matching_builder_blueprints.sql
-- Seed unpublished blueprint engine shells (quiz-builder, matching-builder)
-- and bump platformer-blueprint game_docs to v2.0.0 without touching migration 273
-- or altering platformer-blueprint publication status.

DO $$
DECLARE
  v_staff_id      uuid;
  v_cat_games     uuid;
  v_quiz_bp_id    uuid := 'b2c3d4e5-f6a7-4890-b123-456789abcdef'::uuid;
  v_match_bp_id   uuid := 'c3d4e5f6-a7b8-4901-c234-56789abcdef0'::uuid;
  v_quiz_url      text := '/games/engine/quiz/index.html';
  v_match_url     text := '/games/engine/matching/index.html';
  v_plat_url      text := '/games/engine/platformer-2d/index.html';
  v_quiz_bp       jsonb := '{
    "version": 1,
    "engine": "quiz",
    "meta": { "title": "แบบทดสอบ", "subject": "thai" },
    "rules": { "timeLimitSec": 15, "pointsPerCorrect": 10, "passingScore": 50, "shuffleOptions": true },
    "theme": { "bgPreset": "aurora", "accentColor": "#6366f1" },
    "questions": [
      { "id": "d1", "prompt": "2 + 3 = ?", "options": ["4", "5", "6"], "answer": "5", "difficulty": 1, "explain": "2 นับเพิ่มอีก 3 ได้ 5" },
      { "id": "d2", "prompt": "สระในคำว่า ปู คือ?", "options": ["ู", "า", "ิ"], "answer": "ู", "difficulty": 2, "hint": "ป + ู", "explain": "คำว่า ปู ประสมด้วยพยัญชนะ ป และสระ ู" }
    ]
  }'::jsonb;
  v_match_bp      jsonb := '{
    "version": 1,
    "engine": "matching",
    "meta": { "title": "จับคู่คำ", "subject": "thai" },
    "rules": { "timeLimitSec": 0, "pointsPerCorrect": 10, "mistakesAllowed": 3, "shuffleRight": true },
    "theme": { "bgPreset": "ocean", "accentColor": "#0ea5e9" },
    "pairs": [
      { "id": "d1", "left": "ดำ", "right": "ขาว", "difficulty": 1, "explain": "ดำ ตรงข้ามกับ ขาว" },
      { "id": "d2", "left": "สูง", "right": "ต่ำ", "difficulty": 2, "explain": "สูง ตรงข้ามกับ ต่ำ" },
      { "id": "d3", "left": "ร้อน", "right": "เย็น", "difficulty": 3, "explain": "ร้อน ตรงข้ามกับ เย็น" }
    ]
  }'::jsonb;
BEGIN
  INSERT INTO public.game_blueprints (id, title, engine, blueprint)
  SELECT v_quiz_bp_id, 'ด่านตัวอย่าง Quiz Blueprint', 'quiz', v_quiz_bp
  WHERE NOT EXISTS (SELECT 1 FROM public.game_blueprints WHERE id = v_quiz_bp_id);

  INSERT INTO public.game_blueprints (id, title, engine, blueprint)
  SELECT v_match_bp_id, 'ด่านตัวอย่าง Matching Blueprint', 'matching', v_match_bp
  WHERE NOT EXISTS (SELECT 1 FROM public.game_blueprints WHERE id = v_match_bp_id);

  SELECT id INTO v_staff_id FROM public.staff
  WHERE name LIKE '%ณัฐพงศ์%สิงห์ชมภู%' AND staff_type = 'teaching'
  ORDER BY created_at LIMIT 1;
  IF v_staff_id IS NULL THEN RETURN; END IF;

  SELECT id INTO v_cat_games FROM public.educational_hub_categories WHERE category_key = 'games';
  IF v_cat_games IS NULL THEN RETURN; END IF;

  INSERT INTO public.educational_hub_profiles (staff_id, is_hub_active)
  VALUES (v_staff_id, true) ON CONFLICT (staff_id) DO NOTHING;

  -- quiz-builder (unpublished blueprint engine shell)
  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order)
  SELECT v_staff_id, v_cat_games, 'link', 'Quiz Blueprint Engine (v2)', v_quiz_url, 'ภาษาไทย', 622
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items WHERE owner_staff_id = v_staff_id AND external_url = v_quiz_url
  );

  UPDATE public.educational_hub_items
  SET game_slug = 'quiz-builder',
      tracked_game = true,
      is_published = false,
      game_play_style = 'quiz',
      thumbnail_url = '/games/engine/quiz/cover.svg',
      blueprint_id = v_quiz_bp_id,
      blueprint_json = v_quiz_bp,
      updated_at = now()
  WHERE owner_staff_id = v_staff_id AND external_url = v_quiz_url;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, i.owner_staff_id,
         'Quiz Blueprint Engine v2 — แบบทดสอบพร้อม Mastery Loop & Versus',
         ARRAY[
           'Core v2 Juice & Audio v2 (streak, setBgmIntensity)',
           'Mastery Loop re-queue และ explanation banner เมื่อตอบผิด',
           'รองรับโหมดเดี่ยว + 2 คนเครื่องเดียว + ออนไลน์ (KampaiVersus)'
         ],
         'v2.0.0',
         'Unpublished blueprint engine shell — migration 622'
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_quiz_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format, features = EXCLUDED.features,
        version = EXCLUDED.version, notes = EXCLUDED.notes, updated_at = now();

  -- matching-builder (unpublished blueprint engine shell)
  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order)
  SELECT v_staff_id, v_cat_games, 'link', 'Matching Blueprint Engine (v2)', v_match_url, 'ภาษาไทย', 623
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items WHERE owner_staff_id = v_staff_id AND external_url = v_match_url
  );

  UPDATE public.educational_hub_items
  SET game_slug = 'matching-builder',
      tracked_game = true,
      is_published = false,
      game_play_style = 'matching',
      thumbnail_url = '/games/engine/matching/cover.svg',
      blueprint_id = v_match_bp_id,
      blueprint_json = v_match_bp,
      updated_at = now()
  WHERE owner_staff_id = v_staff_id AND external_url = v_match_url;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, i.owner_staff_id,
         'Matching Blueprint Engine v2 — จับคู่คำพร้อม Mastery Loop & Versus',
         ARRAY[
           'Core v2 Juice & Audio v2 (streak, setBgmIntensity)',
           'Seeded RNG และ explanation banner เมื่อจับคู่ผิด',
           'รองรับโหมดเดี่ยว + 2 คนเครื่องเดียว + ออนไลน์ (KampaiVersus)'
         ],
         'v2.0.0',
         'Unpublished blueprint engine shell — migration 622'
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_match_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format, features = EXCLUDED.features,
        version = EXCLUDED.version, notes = EXCLUDED.notes, updated_at = now();

  -- platformer-blueprint game_docs upgrade to v2.0.0 (preserves existing is_published)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, i.owner_staff_id,
         'Platformer 2D Blueprint Engine v2 — Core v2 Juice & Mastery Loop',
         ARRAY[
           'Coyote time (0.1s), jump buffer (0.1s), squash & stretch spring',
           'Pooled dust/star particles, trauma camera shake, Audio v2 SFX',
           'Mastery Loop สำหรับด่านคำถาม + KampaiVersus 3 โหมด'
         ],
         'v2.0.0',
         'Upgraded docs to v2.0.0 — migration 622 (migration 273 untouched)'
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_plat_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format, features = EXCLUDED.features,
        version = EXCLUDED.version, notes = EXCLUDED.notes, updated_at = now();
END $$;
