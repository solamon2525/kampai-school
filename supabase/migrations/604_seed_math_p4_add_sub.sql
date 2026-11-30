-- 604_seed_math_p4_add_sub.sql
-- Wave 1c: Seed Grade 4 Large Addition/Subtraction (> 100,000) & Unknown-Box Bar Model teaching media and paired A4 printable worksheet
-- Curriculum indicator: ค 1.1 ป.4/8

DO $$
DECLARE
  v_media_category_id uuid;
  v_worksheet_category_id uuid;
  v_owner_id uuid;
  v_media_id uuid;
  v_worksheet_id uuid;
BEGIN
  SELECT id INTO v_media_category_id
  FROM public.educational_hub_categories
  WHERE category_key = 'media' AND is_active = true
  LIMIT 1;

  IF v_media_category_id IS NULL THEN
    RAISE EXCEPTION 'category media not found';
  END IF;

  SELECT id INTO v_worksheet_category_id
  FROM public.educational_hub_categories
  WHERE category_key = 'worksheets' AND is_active = true
  LIMIT 1;

  IF v_worksheet_category_id IS NULL THEN
    RAISE EXCEPTION 'category worksheets not found';
  END IF;

  SELECT owner_staff_id INTO v_owner_id
  FROM public.educational_hub_items
  WHERE subject = 'คณิตศาสตร์' AND is_published = true AND owner_staff_id IS NOT NULL
  ORDER BY updated_at DESC
  LIMIT 1;

  IF v_owner_id IS NULL THEN
    SELECT id INTO v_owner_id FROM public.staff ORDER BY order_position ASC LIMIT 1;
  END IF;

  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'owner_staff_id not found';
  END IF;

  -- 1. Upsert teaching media: /games/math/add-sub-p4-media.html
  SELECT id INTO v_media_id
  FROM public.educational_hub_items
  WHERE external_url = '/games/math/add-sub-p4-media.html'
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_media_id IS NULL THEN
    INSERT INTO public.educational_hub_items
      (owner_staff_id, category_id, item_type, title, description, external_url,
       thumbnail_url, subject, grade_levels, tags, sort_order, tracked_game, is_published)
    VALUES
      (v_owner_id,
       v_media_category_id,
       'link',
       '➕➖ สื่อการสอนบวก–ลบ > 100,000 และตัวไม่ทราบค่า ป.4',
       'สื่อโต้ตอบการตั้งบวกมีทด การตั้งลบกระจายข้ามศูนย์ทีละหลัก และบาร์โมเดลส่วนรวม–ส่วนย่อยสำหรับหาตัวไม่ทราบค่า □ ทั้ง 4 รูปแบบ พร้อมเสียงอ่านภาษาไทย',
       '/games/math/add-sub-p4-media.html',
       '/games/math/add-sub-p4-media-cover.png',
       'คณิตศาสตร์',
       ARRAY['ป.4']::text[],
       ARRAY['สื่อการสอน', 'การบวก', 'การลบ', 'จำนวนนับมากกว่าแสน', 'ตัวไม่ทราบค่า', 'บาร์โมเดล', 'คณิตศาสตร์', 'ป.4']::text[],
       782,
       false,
       true)
    RETURNING id INTO v_media_id;
  ELSE
    UPDATE public.educational_hub_items
    SET category_id = v_media_category_id,
        item_type = 'link',
        title = '➕➖ สื่อการสอนบวก–ลบ > 100,000 และตัวไม่ทราบค่า ป.4',
        description = 'สื่อโต้ตอบการตั้งบวกมีทด การตั้งลบกระจายข้ามศูนย์ทีละหลัก และบาร์โมเดลส่วนรวม–ส่วนย่อยสำหรับหาตัวไม่ทราบค่า □ ทั้ง 4 รูปแบบ พร้อมเสียงอ่านภาษาไทย',
        thumbnail_url = '/games/math/add-sub-p4-media-cover.png',
        subject = 'คณิตศาสตร์',
        grade_levels = ARRAY['ป.4']::text[],
        tags = ARRAY['สื่อการสอน', 'การบวก', 'การลบ', 'จำนวนนับมากกว่าแสน', 'ตัวไม่ทราบค่า', 'บาร์โมเดล', 'คณิตศาสตร์', 'ป.4']::text[],
        sort_order = 782,
        tracked_game = false,
        is_published = true,
        updated_at = now()
    WHERE id = v_media_id;
  END IF;

  -- 2. Upsert paired A4 printable worksheet: /games/math/add-sub-p4-worksheet.html
  SELECT id INTO v_worksheet_id
  FROM public.educational_hub_items
  WHERE external_url = '/games/math/add-sub-p4-worksheet.html'
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_worksheet_id IS NULL THEN
    INSERT INTO public.educational_hub_items
      (owner_staff_id, category_id, item_type, title, description, external_url,
       thumbnail_url, subject, grade_levels, tags, sort_order, tracked_game, is_published)
    VALUES
      (v_owner_id,
       v_worksheet_category_id,
       'link',
       '📝 ใบงานบวก–ลบ > 100,000 และตัวไม่ทราบค่า ป.4',
       'ใบงานพิมพ์ A4 คู่สื่อการบวก–ลบจำนวนนับมากกว่าแสน ฝึกตั้งบวกมีทด ตั้งลบกระจายข้ามศูนย์พร้อมช่องทดด้านบน และหาตัวไม่ทราบค่า □ ด้วยบาร์โมเดล SVG พร้อมเฉลยทีละข้อ',
       '/games/math/add-sub-p4-worksheet.html',
       '/games/math/add-sub-p4-media-cover.png',
       'คณิตศาสตร์',
       ARRAY['ป.4']::text[],
       ARRAY['ใบงาน', 'การบวก', 'การลบ', 'จำนวนนับมากกว่าแสน', 'ตัวไม่ทราบค่า', 'บาร์โมเดล', 'คณิตศาสตร์', 'ป.4', 'พิมพ์ได้']::text[],
       783,
       false,
       true)
    RETURNING id INTO v_worksheet_id;
  ELSE
    UPDATE public.educational_hub_items
    SET category_id = v_worksheet_category_id,
        item_type = 'link',
        title = '📝 ใบงานบวก–ลบ > 100,000 และตัวไม่ทราบค่า ป.4',
        description = 'ใบงานพิมพ์ A4 คู่สื่อการบวก–ลบจำนวนนับมากกว่าแสน ฝึกตั้งบวกมีทด ตั้งลบกระจายข้ามศูนย์พร้อมช่องทดด้านบน และหาตัวไม่ทราบค่า □ ด้วยบาร์โมเดล SVG พร้อมเฉลยทีละข้อ',
        thumbnail_url = '/games/math/add-sub-p4-media-cover.png',
        subject = 'คณิตศาสตร์',
        grade_levels = ARRAY['ป.4']::text[],
        tags = ARRAY['ใบงาน', 'การบวก', 'การลบ', 'จำนวนนับมากกว่าแสน', 'ตัวไม่ทราบค่า', 'บาร์โมเดล', 'คณิตศาสตร์', 'ป.4', 'พิมพ์ได้']::text[],
        sort_order = 783,
        tracked_game = false,
        is_published = true,
        updated_at = now()
    WHERE id = v_worksheet_id;
  END IF;

  -- 3. Map both items in indicator_games to ค 1.1 ป.4/8
  INSERT INTO public.indicator_games (edu_hub_item_id, indicator_id)
  SELECT mapping.item_id, indicator.id
  FROM (VALUES
    (v_media_id, 'ค 1.1 ป.4/8'),
    (v_worksheet_id, 'ค 1.1 ป.4/8')
  ) AS mapping(item_id, indicator_code)
  JOIN public.curriculum_indicators indicator
    ON indicator.indicator_code = mapping.indicator_code
   AND indicator.is_active = true
  ON CONFLICT (indicator_id, edu_hub_item_id) DO NOTHING;
END $$;
