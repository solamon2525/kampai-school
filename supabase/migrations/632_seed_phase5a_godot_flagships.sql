-- 632_seed_phase5a_godot_flagships.sql
-- Phase 5 Wave 5A: Idempotent local-only seed for 2 new cross-subject Godot 4.4.1 flagships:
--   1. english/word-dungeon-quest
--   2. science/eco-tower-defense
--
-- IMPORTANT RELEASE GATE:
-- Export each .pck pack via scripts/export-godot-pck.mjs FIRST, verify in live Godot WebGL2,
-- then update is_published = true in a follow-up approval step.
-- Strictly non-destructive (insert/update only; leaves all historical student records untouched).

DO $$
DECLARE
  v_staff_id      uuid;
  v_cat_games     uuid;
  v_wdq_url       text := '/games/english/word-dungeon-quest/index.html';
  v_eco_url       text := '/games/science/eco-tower-defense/index.html';
BEGIN
  SELECT id INTO v_staff_id
  FROM public.staff
  WHERE name LIKE '%ณัฐพงศ์%สิงห์ชมภู%' AND staff_type = 'teaching'
  ORDER BY created_at LIMIT 1;

  IF v_staff_id IS NULL THEN
    SELECT id INTO v_staff_id
    FROM public.staff
    WHERE staff_type = 'teaching'
    ORDER BY created_at LIMIT 1;
  END IF;
  IF v_staff_id IS NULL THEN RETURN; END IF;

  SELECT id INTO v_cat_games
  FROM public.educational_hub_categories
  WHERE category_key = 'games';
  IF v_cat_games IS NULL THEN RETURN; END IF;

  INSERT INTO public.educational_hub_profiles (staff_id, is_hub_active)
  VALUES (v_staff_id, true)
  ON CONFLICT (staff_id) DO NOTHING;

  -- 1. english/word-dungeon-quest (unpublished until word_dungeon_quest.pck is exported)
  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order)
  SELECT v_staff_id, v_cat_games, 'link', 'Word Dungeon Quest — ดันเจียนคำศัพท์', v_wdq_url, 'ภาษาอังกฤษ', 632
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items
    WHERE owner_staff_id = v_staff_id AND external_url = v_wdq_url
  );

  UPDATE public.educational_hub_items
  SET game_slug = 'word-dungeon-quest',
      tracked_game = true,
      is_published = false,
      game_play_style = 'action-rpg',
      thumbnail_url = '/games/english/word-dungeon-quest/cover.svg',
      updated_at = now()
  WHERE owner_staff_id = v_staff_id AND external_url = v_wdq_url;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes, updated_at)
  SELECT i.id,
         i.owner_staff_id,
         'Top-Down Action RPG คำศัพท์ภาษาอังกฤษ ป.3–ป.6 (Godot 4.4.1 · _shared v2 · 3 องก์ · Bilingual TTS)',
         ARRAY[
           'คลังข้อสอบภาษาอังกฤษ OBEC 42 ข้อ ครบ 3 องก์: Phonics blends/digraphs, Sight Words และ Grammar Boss Citadel',
           'การเคลื่อนไหว 2D top-down (WASD / ลูกศร / Touch D-pad) เปิดประตูรูนและยิงคลื่นดาบปราบ Grammar Boss',
           'ระบบเสียงอ่านสองภาษาอังกฤษ–ไทยอัตโนมัติหลังตอบพร้อม MusicDuck และโหมดทบทวนคำผิดเฉพาะโหมดเดี่ยว (ปิดในโหมดแข่งขันออนไลน์)',
           'ผสาน KampaiJuice (trauma^2 shake, hit-stop, WCAG 2.3.1 flash cap, border-only 0.40-alpha under reduce_flash) และ Seeded KampaiVersus + #rival-strip',
           'ใช้ Shared Godot 4.4.1 WASM Runtime (word_dungeon_quest.pck) ไม่มีไฟล์ .wasm ซ้ำในโฟลเดอร์เกม'
         ],
         'v1.0.0',
         'Phase 5 Wave 5A: unpublished pending Godot 4.4.1 PCK export via scripts/export-godot-pck.mjs',
         now()
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_wdq_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 2. science/eco-tower-defense (unpublished until eco_tower_defense.pck is exported)
  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order)
  SELECT v_staff_id, v_cat_games, 'link', 'Eco Tower Defense — พิทักษ์ระบบนิเวศ', v_eco_url, 'วิทยาศาสตร์', 633
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items
    WHERE owner_staff_id = v_staff_id AND external_url = v_eco_url
  );

  UPDATE public.educational_hub_items
  SET game_slug = 'eco-tower-defense',
      tracked_game = true,
      is_published = false,
      game_play_style = 'tower-defense',
      thumbnail_url = '/games/science/eco-tower-defense/cover.svg',
      updated_at = now()
  WHERE owner_staff_id = v_staff_id AND external_url = v_eco_url;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes, updated_at)
  SELECT i.id,
         i.owner_staff_id,
         'Lane-Based Eco Tower Defense วิทยาศาสตร์ ป.3–ป.6 (Godot 4.4.1 · _shared v2 · 3 องก์ · 4 ป้อมรักษ์โลก)',
         ARRAY[
           'คลังคำถามวิทยาศาสตร์ OBEC 42 ข้อ ครบ 3 องก์: โซ่อาหาร (Forest Trail), การปรับตัวสิ่งมีชีวิต (River Basin) และพลังงานสะอาด vs มลพิษ (Solar City)',
           'ป้อมพลังงานสะอาด 4 ประเภท (Producer, Solar, Wind, Decomposer) เสริมพลังด้วยการตอบคำถามวิทย์ฯ ต้านคลื่นมลพิษและ Megasmog Boss',
           'ระบบทบทวนข้อที่ตอบพลาดพร้อมคำใบ้กลยุทธ์ในโหมดเดี่ยว (ปิดในโหมดแข่งขันออนไลน์เพื่อความยุติธรรมด้วย deterministic seed)',
           'ผสาน KampaiJuice (trauma^2 shake, hit-stop, WCAG 2.3.1 flash cap, border-only 0.40-alpha under reduce_flash), Pause/A11y modal และ #rival-strip',
           'ใช้ Shared Godot 4.4.1 WASM Runtime (eco_tower_defense.pck) ไม่มีไฟล์ .wasm ซ้ำในโฟลเดอร์เกม'
         ],
         'v1.0.0',
         'Phase 5 Wave 5A: unpublished pending Godot 4.4.1 PCK export via scripts/export-godot-pck.mjs',
         now()
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_eco_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();
END $$;
