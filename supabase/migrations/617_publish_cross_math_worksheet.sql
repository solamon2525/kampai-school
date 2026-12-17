-- Migration 617: Publish Cross-Math Grid Worksheet (P.1–P.6)
-- URL: /games/math/cross-math-worksheet.html

DO $$
DECLARE
  v_owner_id uuid;
  v_category_id uuid;
  v_item_id uuid;
  v_url text := '/games/math/cross-math-worksheet.html';
BEGIN
  SELECT owner_staff_id, category_id
  INTO v_owner_id, v_category_id
  FROM public.educational_hub_items
  WHERE external_url = '/games/math/multiplication-worksheet.html'
  LIMIT 1;

  IF v_owner_id IS NULL THEN
    SELECT owner_staff_id INTO v_owner_id
    FROM public.educational_hub_items
    WHERE owner_staff_id IS NOT NULL
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_category_id IS NULL THEN
    SELECT id INTO v_category_id
    FROM public.educational_hub_categories
    WHERE slug = 'worksheets'
    LIMIT 1;
  END IF;

  SELECT id INTO v_item_id
  FROM public.educational_hub_items
  WHERE external_url = v_url
     OR game_slug = 'cross-math-worksheet'
  LIMIT 1;

  IF v_item_id IS NULL THEN
    INSERT INTO public.educational_hub_items (
      owner_staff_id,
      category_id,
      item_type,
      title,
      description,
      thumbnail_url,
      external_url,
      game_slug,
      subject,
      grade_levels,
      tracked_game,
      is_published,
      library_pinned,
      library_pin_order,
      homepage_featured,
      sort_order
    ) VALUES (
      v_owner_id,
      v_category_id,
      'link',
      'ใบงานตารางคณิตศาสตร์ไขว้ (บวก ลบ คูณ หาร) ป.1–ป.6',
      'ใบงาน A4 ตารางคณิตศาสตร์ไขว้แบบสุ่มโจทย์ไม่ซ้ำ 4 ขนาด (5×5 ถึง 11×11 สี่วงเชื่อมโยง) คำตอบเดียวแน่นอน พร้อมเฉลยทีละขั้นพร้อมคำอธิบายวิธีคิด เล่นเติมตัวเลขบนหน้าจอ ตรวจคำตอบ ใบ้ขั้นถัดไป และบันทึกชุดใบงานดูย้อนหลังได้',
      '/games/math/cross-math-cover.png',
      v_url,
      'cross-math-worksheet',
      'คณิตศาสตร์',
      ARRAY['ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6']::text[],
      false,
      true,
      true,
      5,
      true,
      5
    )
    RETURNING id INTO v_item_id;
  ELSE
    UPDATE public.educational_hub_items
    SET
      category_id = COALESCE(v_category_id, category_id),
      item_type = 'link',
      title = 'ใบงานตารางคณิตศาสตร์ไขว้ (บวก ลบ คูณ หาร) ป.1–ป.6',
      description = 'ใบงาน A4 ตารางคณิตศาสตร์ไขว้แบบสุ่มโจทย์ไม่ซ้ำ 4 ขนาด (5×5 ถึง 11×11 สี่วงเชื่อมโยง) คำตอบเดียวแน่นอน พร้อมเฉลยทีละขั้นพร้อมคำอธิบายวิธีคิด เล่นเติมตัวเลขบนหน้าจอ ตรวจคำตอบ ใบ้ขั้นถัดไป และบันทึกชุดใบงานดูย้อนหลังได้',
      thumbnail_url = '/games/math/cross-math-cover.png',
      external_url = v_url,
      game_slug = 'cross-math-worksheet',
      subject = 'คณิตศาสตร์',
      grade_levels = ARRAY['ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6']::text[],
      tracked_game = false,
      is_published = true,
      library_pinned = true,
      library_pin_order = 5,
      homepage_featured = true,
      sort_order = 5,
      updated_at = now()
    WHERE id = v_item_id;
  END IF;

  INSERT INTO public.indicator_games (indicator_id, edu_hub_item_id)
  SELECT ci.id, v_item_id
  FROM public.curriculum_indicators ci
  WHERE ci.indicator_code IN (
    'ค 1.1 ป.1/4',
    'ค 1.1 ป.2/4',
    'ค 1.1 ป.3/5',
    'ค 1.1 ป.4/10',
    'ค 1.1 ป.5/1',
    'ค 1.1 ป.6/1'
  )
  ON CONFLICT DO NOTHING;
END $$;
