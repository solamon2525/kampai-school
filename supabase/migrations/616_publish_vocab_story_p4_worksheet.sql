-- Migration 616: Publish P.4 Thai Vocabulary Story Reading & Knowledge Worksheet (<=5 lines per story)
-- URL: /games/thai/vocab-story-p4-worksheet.html

DO $$
DECLARE
  v_owner_id uuid;
  v_category_id uuid;
  v_item_id uuid;
  v_url text := '/games/thai/vocab-story-p4-worksheet.html';
BEGIN
  SELECT owner_staff_id, category_id
  INTO v_owner_id, v_category_id
  FROM public.educational_hub_items
  WHERE external_url = '/games/thai/thai-vocab-hub-worksheet.html'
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
     OR game_slug = 'vocab-story-p4-worksheet'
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
      'ใบงานเรื่องสั้นความรู้จากคำศัพท์ ป.4 (≤5 บรรทัด)',
      'ใบงาน A4 ร้อยคำศัพท์ ป.4 จากคลังคำศัพท์ภาษาไทยเป็นเรื่องสั้นความรู้ไม่เกิน 5 บรรทัด พร้อมคลังคำอ่าน–ความหมาย กรอบความรู้ ป.4 และแบบฝึกผสมคำตอบคำถาม',
      '/games/thai/thai-vocab-hub/cover.png',
      v_url,
      'vocab-story-p4-worksheet',
      'ภาษาไทย',
      ARRAY['ป.4']::text[],
      false,
      true,
      true,
      6,
      true,
      6
    )
    RETURNING id INTO v_item_id;
  ELSE
    UPDATE public.educational_hub_items
    SET
      category_id = COALESCE(v_category_id, category_id),
      item_type = 'link',
      title = 'ใบงานเรื่องสั้นความรู้จากคำศัพท์ ป.4 (≤5 บรรทัด)',
      description = 'ใบงาน A4 ร้อยคำศัพท์ ป.4 จากคลังคำศัพท์ภาษาไทยเป็นเรื่องสั้นความรู้ไม่เกิน 5 บรรทัด พร้อมคลังคำอ่าน–ความหมาย กรอบความรู้ ป.4 และแบบฝึกผสมคำตอบคำถาม',
      thumbnail_url = '/games/thai/thai-vocab-hub/cover.png',
      external_url = v_url,
      game_slug = 'vocab-story-p4-worksheet',
      subject = 'ภาษาไทย',
      grade_levels = ARRAY['ป.4']::text[],
      tracked_game = false,
      is_published = true,
      library_pinned = true,
      library_pin_order = 6,
      homepage_featured = true,
      sort_order = 6,
      updated_at = now()
    WHERE id = v_item_id;
  END IF;

  INSERT INTO public.indicator_games (indicator_id, edu_hub_item_id)
  SELECT ci.id, v_item_id
  FROM public.curriculum_indicators ci
  WHERE ci.indicator_code IN ('ท 1.1 ป.4/3', 'ท 4.1 ป.4/1', 'ท 2.1 ป.4/2')
  ON CONFLICT DO NOTHING;
END $$;
