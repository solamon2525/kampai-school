-- RAINSHIFT is independently playable via its direct URL. Keep the catalog entry private.
DO $$
DECLARE
  v_staff_id uuid;
  v_cat_games uuid;
  v_url text := '/games/general/rainshift/index.html';
BEGIN
  SELECT id INTO v_staff_id FROM public.staff
    WHERE name LIKE '%ณัฐพงศ์%สิงห์ชมภู%' AND staff_type = 'teaching'
    ORDER BY created_at LIMIT 1;
  SELECT id INTO v_cat_games FROM public.educational_hub_categories WHERE category_key = 'games';
  IF v_staff_id IS NULL OR v_cat_games IS NULL THEN
    RAISE NOTICE 'Skipping Rainshift catalog entry without owner or games category';
    RETURN;
  END IF;

  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order,
     game_slug, tracked_game, is_published, thumbnail_url, bgm_preset)
  SELECT v_staff_id, v_cat_games, 'link', 'RAINSHIFT • อ่าวคราม', v_url, 'ทั่วไป', 999,
         'rainshift', true, false, '/games/general/rainshift/cover.jpg', 'boss'
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items
    WHERE owner_staff_id = v_staff_id AND external_url = v_url
  );

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, i.owner_staff_id, 'แข่งรถ 3D แบบสปรินต์',
         ARRAY['อ่าวคราม 4.8 กม.', 'ดริฟต์ ไนตรัส และการดูดลม', 'คีย์บอร์ด จอย และจอสัมผัส'],
         'v1.0.0', 'สะสม 1 คะแนนต่อเมตร เมื่อเข้าเส้นชัยเพิ่ม 100 คะแนนต่อวินาทีที่เหลือ และ 1,500 คะแนนต่อคู่แข่งที่ชนะ'
    FROM public.educational_hub_items i
    WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format, features = EXCLUDED.features,
        version = EXCLUDED.version, notes = EXCLUDED.notes, updated_at = now();
END $$;
