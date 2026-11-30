-- 606_update_math_p4_wave3_fractions_decimals.sql
-- Wave 3: Update Grade 4 Fractions (multiple denominators) & Decimals (up to 3 places + 2-step)
-- canonical worksheets, paired media metadata, and indicator_games mappings.
-- Curriculum indicators:
--   Fractions: ค 1.1 ป.4/3, ค 1.1 ป.4/4, ค 1.1 ป.4/13, ค 1.1 ป.4/14
--   Decimals:  ค 1.1 ป.4/5, ค 1.1 ป.4/6, ค 1.1 ป.4/15, ค 1.1 ป.4/16

-- 1. Update canonical Grade 4 Fraction worksheet: /games/math/math-fraction-hub-worksheet.html
UPDATE public.educational_hub_items
SET title = '📝 ใบงานคลังเศษส่วนและจำนวนคละ ตัวส่วนพหุคูณ ป.4',
    description = 'ใบงาน A4 คู่สื่อเศษส่วน ป.4 แบบสุ่มไม่ซ้ำ รูปเศษส่วนซ้อนจริง ฝึกเปรียบเทียบ เรียงลำดับ บวก–ลบเศษส่วนและจำนวนคละที่ตัวส่วนเป็นพหุคูณ พร้อมโจทย์ปัญหาและแถบเศษส่วน SVG',
    grade_levels = ARRAY['ป.4']::text[],
    tags = ARRAY['ใบงาน', 'เศษส่วน', 'จำนวนคละ', 'ตัวส่วนพหุคูณ', 'โจทย์ปัญหาเศษส่วน', 'คณิตศาสตร์', 'ป.4', 'พิมพ์ได้']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = 'e4ecf082-f4ed-4b9c-9a66-7e2406688313'
  AND external_url = '/games/math/math-fraction-hub-worksheet.html';

-- 2. Update paired Grade 4 Fraction teaching media: /games/math/math-fraction-hub/index.html
UPDATE public.educational_hub_items
SET title = '🍕 สื่อการสอนเศษส่วนและจำนวนคละ ตัวส่วนพหุคูณ ป.4',
    description = 'สื่อการสอนโต้ตอบ ป.4: แถบเศษส่วน SVG แบ่งช่องพหุคูณแบบมีชีวิต เปรียบเทียบ เรียงลำดับ บวก–ลบเศษส่วนและจำนวนคละที่ตัวส่วนหนึ่งเป็นพหุคูณของอีกตัว พร้อมโจทย์ปัญหาและเสียงอ่านภาษาไทย',
    grade_levels = ARRAY['ป.4', 'ป.5']::text[],
    tags = ARRAY['สื่อการสอน', 'เศษส่วน', 'จำนวนคละ', 'ตัวส่วนพหุคูณ', 'โจทย์ปัญหาเศษส่วน', 'คณิตศาสตร์', 'ป.4']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = '5e1c246c-36f8-4904-ab3f-5c1236ff2e84'
  AND external_url = '/games/math/math-fraction-hub/index.html';

-- 3. Update canonical Grade 4 Decimal worksheet: /games/math/math-decimal-hub-worksheet.html
UPDATE public.educational_hub_items
SET title = '📝 ใบงานคลังทศนิยมไม่เกิน 3 ตำแหน่ง ป.4',
    description = 'ใบงาน A4 แบบสุ่มไม่ซ้ำ ครบตัวชี้วัด ป.4 ทศนิยมไม่เกิน 3 ตำแหน่ง: ตารางค่าประจำหลักถึงส่วนพัน เปรียบเทียบ–เรียงลำดับ กระดานตั้งบวก–ลบจัดจุดทศนิยมตรงคอลัมน์พร้อมช่องเติม 0 ช่วย และโจทย์ปัญหา 2 ขั้นตอนกับเงินบาท/สตางค์',
    grade_levels = ARRAY['ป.4', 'ป.5']::text[],
    tags = ARRAY['ใบงาน', 'ทศนิยม', 'ทศนิยม 3 ตำแหน่ง', 'ตั้งบวกลบทศนิยม', 'โจทย์ปัญหา 2 ขั้นตอน', 'เงินบาทสตางค์', 'คณิตศาสตร์', 'ป.4', 'พิมพ์ได้']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = '2751c6b5-1d59-4deb-9fa8-d49f6177dbb1'
  AND external_url = '/games/math/math-decimal-hub-worksheet.html';

-- 4. Update paired Grade 4 Decimal teaching media: /games/math/math-decimal-hub/index.html
UPDATE public.educational_hub_items
SET description = 'สตูดิโอเรียนรู้ทศนิยม ป.4–ป.5 (ไม่เกิน 3 ตำแหน่ง) ครอบคลุมตารางค่าประจำหลักถึงส่วนพัน โมเดลกริด การเปรียบเทียบและเรียงลำดับ การบวกลบตั้งจุดตรงกัน เงินบาท/สตางค์ และโจทย์ปัญหา 2 ขั้นตอน พร้อมเสียงอ่านภาษาไทย',
    grade_levels = ARRAY['ป.4', 'ป.5']::text[],
    tags = ARRAY['สื่อการสอน', 'ทศนิยม', 'ทศนิยม 3 ตำแหน่ง', 'ตั้งบวกลบทศนิยม', 'เงินบาทสตางค์', 'คณิตศาสตร์', 'ป.4']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = 'db57a331-242b-4dec-b9bb-5d12088b0d10'
  AND external_url = '/games/math/math-decimal-hub/index.html';

-- 5. Ensure indicator_games maps all 4 Wave 3 items to their full Grade 4 curriculum indicators
INSERT INTO public.indicator_games (edu_hub_item_id, indicator_id)
SELECT mapping.item_id::uuid, indicator.id
FROM (VALUES
  -- Fraction Hub Worksheet (ค 1.1 ป.4/3, 4/4, 4/13, 4/14)
  ('e4ecf082-f4ed-4b9c-9a66-7e2406688313', 'ค 1.1 ป.4/3'),
  ('e4ecf082-f4ed-4b9c-9a66-7e2406688313', 'ค 1.1 ป.4/4'),
  ('e4ecf082-f4ed-4b9c-9a66-7e2406688313', 'ค 1.1 ป.4/13'),
  ('e4ecf082-f4ed-4b9c-9a66-7e2406688313', 'ค 1.1 ป.4/14'),
  -- Fraction Hub Media (ค 1.1 ป.4/3, 4/4, 4/13, 4/14)
  ('5e1c246c-36f8-4904-ab3f-5c1236ff2e84', 'ค 1.1 ป.4/3'),
  ('5e1c246c-36f8-4904-ab3f-5c1236ff2e84', 'ค 1.1 ป.4/4'),
  ('5e1c246c-36f8-4904-ab3f-5c1236ff2e84', 'ค 1.1 ป.4/13'),
  ('5e1c246c-36f8-4904-ab3f-5c1236ff2e84', 'ค 1.1 ป.4/14'),
  -- Decimal Hub Worksheet (ค 1.1 ป.4/5, 4/6, 4/15, 4/16)
  ('2751c6b5-1d59-4deb-9fa8-d49f6177dbb1', 'ค 1.1 ป.4/5'),
  ('2751c6b5-1d59-4deb-9fa8-d49f6177dbb1', 'ค 1.1 ป.4/6'),
  ('2751c6b5-1d59-4deb-9fa8-d49f6177dbb1', 'ค 1.1 ป.4/15'),
  ('2751c6b5-1d59-4deb-9fa8-d49f6177dbb1', 'ค 1.1 ป.4/16'),
  -- Decimal Hub Media (ค 1.1 ป.4/5, 4/6, 4/15, 4/16)
  ('db57a331-242b-4dec-b9bb-5d12088b0d10', 'ค 1.1 ป.4/5'),
  ('db57a331-242b-4dec-b9bb-5d12088b0d10', 'ค 1.1 ป.4/6'),
  ('db57a331-242b-4dec-b9bb-5d12088b0d10', 'ค 1.1 ป.4/15'),
  ('db57a331-242b-4dec-b9bb-5d12088b0d10', 'ค 1.1 ป.4/16')
) AS mapping(item_id, indicator_code)
JOIN public.curriculum_indicators indicator
  ON indicator.indicator_code = mapping.indicator_code
 AND indicator.is_active = true
JOIN public.educational_hub_items item
  ON item.id = mapping.item_id::uuid
ON CONFLICT (indicator_id, edu_hub_item_id) DO NOTHING;
