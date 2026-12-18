-- Migration 619: Publish P.4 Thai Vocabulary, Synonyms & Meanings teaching media
-- URL: /games/thai/thai-vocab-meaning-p4-media.html

DO $$
DECLARE
  v_owner_id uuid;
  v_category_id uuid;
  v_item_id uuid;
  v_url text := '/games/thai/thai-vocab-meaning-p4-media.html';
BEGIN
  SELECT owner_staff_id, category_id
  INTO v_owner_id, v_category_id
  FROM public.educational_hub_items
  WHERE external_url = '/games/thai/sentence-composition-p4-media.html'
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
    WHERE slug = 'media'
    LIMIT 1;
  END IF;

  SELECT id INTO v_item_id
  FROM public.educational_hub_items
  WHERE external_url = v_url
     OR game_slug = 'thai-vocab-meaning-p4-media'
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
      'สื่อการสอน: คำศัพท์ ไวพจน์ และความหมาย ป.4',
      'สื่อสำรวจคำศัพท์ คำไวพจน์ คำตรงข้าม คำราชาศัพท์ และสำนวนไทย พร้อมคลังฝึกคิดและตอบหน้าชั้น ป.4 (200 ข้อ / 4 หมวด)',
      '/games/thai/thai-vocab-meaning-p4-media-cover.png',
      v_url,
      'thai-vocab-meaning-p4-media',
      'ภาษาไทย',
      ARRAY['ป.4', 'ป.5', 'ป.6']::text[],
      false,
      true,
      true,
      16,
      true,
      16
    )
    RETURNING id INTO v_item_id;
  ELSE
    UPDATE public.educational_hub_items
    SET
      category_id = COALESCE(v_category_id, category_id),
      item_type = 'link',
      title = 'สื่อการสอน: คำศัพท์ ไวพจน์ และความหมาย ป.4',
      description = 'สื่อสำรวจคำศัพท์ คำไวพจน์ คำตรงข้าม คำราชาศัพท์ และสำนวนไทย พร้อมคลังฝึกคิดและตอบหน้าชั้น ป.4 (200 ข้อ / 4 หมวด)',
      thumbnail_url = '/games/thai/thai-vocab-meaning-p4-media-cover.png',
      external_url = v_url,
      game_slug = 'thai-vocab-meaning-p4-media',
      subject = 'ภาษาไทย',
      grade_levels = ARRAY['ป.4', 'ป.5', 'ป.6']::text[],
      tracked_game = false,
      is_published = true,
      library_pinned = true,
      library_pin_order = 16,
      homepage_featured = true,
      sort_order = 16,
      updated_at = now()
    WHERE id = v_item_id;
  END IF;

  INSERT INTO public.indicator_games (indicator_id, edu_hub_item_id)
  SELECT ci.id, v_item_id
  FROM public.curriculum_indicators ci
  WHERE ci.indicator_code IN ('ท 4.1 ป.4/1', 'ท 4.1 ป.4/5', 'ท 1.1 ป.4/2')
  ON CONFLICT DO NOTHING;
END $$;
