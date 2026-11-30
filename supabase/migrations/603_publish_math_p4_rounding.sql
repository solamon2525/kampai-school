-- 603_publish_math_p4_rounding.sql
-- Wave 1b: Publish Grade 4 Rounding & Estimation A4 printable worksheet (/games/math/rounding-worksheet.html)
-- Curriculum indicator: ค 1.1 ป.4/7

DO $$
DECLARE
  v_worksheet_category_id uuid;
  v_owner_id uuid;
  v_worksheet_id uuid;
  c_target_id CONSTANT uuid := '4b14bbd8-3a49-4ee4-bed6-3795f9cb5412';
  c_url CONSTANT text := '/games/math/rounding-worksheet.html';
  c_desc CONSTANT text := 'ใบงาน A4 คู่สื่อค่าประมาณ ฝึกประมาณเต็มสิบ ร้อย พัน หมื่น แสน ล้าน พร้อมเส้นจำนวน SVG และการประมาณผลลัพธ์';
BEGIN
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

  -- Locate existing row by known ID first, then by external_url
  SELECT id INTO v_worksheet_id
  FROM public.educational_hub_items
  WHERE id = c_target_id
  LIMIT 1;

  IF v_worksheet_id IS NULL THEN
    SELECT id INTO v_worksheet_id
    FROM public.educational_hub_items
    WHERE external_url = c_url
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_worksheet_id IS NULL THEN
    INSERT INTO public.educational_hub_items
      (id, owner_staff_id, category_id, item_type, title, description, external_url,
       thumbnail_url, subject, grade_levels, tags, sort_order, tracked_game,
       is_published, build_version, build_updated_at)
    VALUES
      (c_target_id,
       v_owner_id,
       v_worksheet_category_id,
       'link',
       '📝 ใบงานค่าประมาณและการประมาณผลลัพธ์ ป.4',
       c_desc,
       c_url,
       '/games/math/rounding-cover.png',
       'คณิตศาสตร์',
       ARRAY['ป.4','ป.5']::text[],
       ARRAY['ใบงาน','ค่าประมาณ','ประมาณผลลัพธ์','เส้นจำนวน','คณิตศาสตร์','ป.4','ป.5','พิมพ์ได้']::text[],
       136,
       false,
       true,
       'v2.0.0',
       now())
    RETURNING id INTO v_worksheet_id;
  ELSE
    UPDATE public.educational_hub_items
    SET category_id = v_worksheet_category_id,
        item_type = 'link',
        title = '📝 ใบงานค่าประมาณและการประมาณผลลัพธ์ ป.4',
        description = c_desc,
        external_url = c_url,
        thumbnail_url = '/games/math/rounding-cover.png',
        subject = 'คณิตศาสตร์',
        grade_levels = ARRAY['ป.4','ป.5']::text[],
        tags = ARRAY['ใบงาน','ค่าประมาณ','ประมาณผลลัพธ์','เส้นจำนวน','คณิตศาสตร์','ป.4','ป.5','พิมพ์ได้']::text[],
        tracked_game = false,
        is_published = true,
        build_version = 'v2.0.0',
        build_updated_at = now(),
        updated_at = now()
    WHERE id = v_worksheet_id;
  END IF;

  -- Ensure indicator_games maps ค 1.1 ป.4/7
  INSERT INTO public.indicator_games (edu_hub_item_id, indicator_id)
  SELECT v_worksheet_id, indicator.id
  FROM public.curriculum_indicators indicator
  WHERE indicator.indicator_code = 'ค 1.1 ป.4/7'
    AND indicator.is_active = true
  ON CONFLICT (indicator_id, edu_hub_item_id) DO NOTHING;
END $$;
