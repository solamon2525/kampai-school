-- IRON FANG is independently playable via its direct URL. Keep the catalog entry private.
DO $$
DECLARE
  v_staff_id uuid;
  v_cat_games uuid;
  v_url text := '/games/general/iron-fang/index.html';
BEGIN
  SELECT id INTO v_staff_id FROM public.staff
    WHERE name LIKE '%ณัฐพงศ์%สิงห์ชมภู%' AND staff_type = 'teaching'
    ORDER BY created_at LIMIT 1;
  SELECT id INTO v_cat_games FROM public.educational_hub_categories WHERE category_key = 'games';
  IF v_staff_id IS NULL OR v_cat_games IS NULL THEN
    RAISE NOTICE 'Skipping Iron Fang catalog entry without owner or games category';
    RETURN;
  END IF;

  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order,
     game_slug, tracked_game, is_published, thumbnail_url, bgm_preset)
  SELECT v_staff_id, v_cat_games, 'link', 'IRON FANG • Jungle Assault', v_url, 'ทั่วไป', 999,
         'iron-fang', true, false, '/games/general/iron-fang/cover.jpg', 'arcade'
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items
    WHERE owner_staff_id = v_staff_id AND external_url = v_url
  );

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, i.owner_staff_id, 'วิ่งยิงด้านข้าง 2D แบบ 16 บิต',
         ARRAY['ลุยเดี่ยวหรือเล่นคู่พร้อมกันบนจอเดียว', 'รองรับสองจอย คีย์บอร์ดและสัมผัส', 'อาวุธ 7 แบบ รถถังและบอส 3 ระยะ'],
         'v1.0.0', 'ภารกิจแรก 7 ช่วง ช่วยชีวิตเพื่อนและใช้ท่าประสาน เก็บคะแนนแยกคน รวมคะแนนทีมเมื่อจบรอบ มีโหมดแข่งคะแนน 3 นาทีแยกต่างหาก'
    FROM public.educational_hub_items i
    WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format, features = EXCLUDED.features,
        version = EXCLUDED.version, notes = EXCLUDED.notes, updated_at = now();
END $$;
