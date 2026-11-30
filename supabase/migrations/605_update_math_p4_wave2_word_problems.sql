-- 605_update_math_p4_wave2_word_problems.sql
-- Wave 2: Update canonical Grade 4 Mixed Operations & 2-Step Word Problems worksheet & paired media metadata
-- Curriculum indicators: ค 1.1 ป.4/10, ค 1.1 ป.4/11, ค 1.1 ป.4/12

-- 1. Update canonical worksheet row: /games/math/word-problem-hub-worksheet.html
UPDATE public.educational_hub_items
SET title = '📝 ใบงานระคนและโจทย์ปัญหา 2 ขั้นตอน ป.4',
    description = 'ใบงาน A4 คู่สื่อโจทย์ปัญหา ฝึกลำดับการคำนวณระคน (มี/ไม่มีวงเล็บ) โจทย์ปัญหา 2 ขั้นตอน 4 ขั้น และสร้างโจทย์ปัญหา',
    grade_levels = ARRAY['ป.4', 'ป.5']::text[],
    tags = ARRAY['ใบงาน', 'บวกลบคูณหารระคน', 'ลำดับการคำนวณ', 'โจทย์ปัญหา 2 ขั้นตอน', 'บาร์โมเดล', 'คณิตศาสตร์', 'ป.4', 'พิมพ์ได้']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = '6259fa34-d424-46fc-98a4-825884a21b63'
  AND external_url = '/games/math/word-problem-hub-worksheet.html';

-- 2. Update paired teaching media row: /games/math/math-word-problem-hub/index.html
UPDATE public.educational_hub_items
SET description = 'สื่อการสอนโต้ตอบ ป.4–ป.5 ครบ 3 โหมด: กรวยลำดับการคำนวณระคน (วงเล็บ → × ÷ → + −), โจทย์ปัญหา 2 ขั้นตอน 4 ขั้นพร้อมไฮไลต์สิ่งที่กำหนด/ถามและบาร์โมเดล SVG, ฝึกคิดสั้นไม่แข่งขัน และเสียงอ่านภาษาไทย',
    grade_levels = ARRAY['ป.4', 'ป.5']::text[],
    tags = ARRAY['สื่อการสอน', 'บวกลบคูณหารระคน', 'ลำดับการคำนวณ', 'โจทย์ปัญหา 2 ขั้นตอน', 'บาร์โมเดล', 'คณิตศาสตร์', 'ป.4']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = '17edb38c-15ea-47f1-9e93-a7707e888895'
  AND external_url = '/games/math/math-word-problem-hub/index.html';

-- 3. Ensure indicator_games maps both items to ค 1.1 ป.4/10, ค 1.1 ป.4/11, ค 1.1 ป.4/12
INSERT INTO public.indicator_games (edu_hub_item_id, indicator_id)
SELECT mapping.item_id::uuid, indicator.id
FROM (VALUES
  ('6259fa34-d424-46fc-98a4-825884a21b63', 'ค 1.1 ป.4/10'),
  ('6259fa34-d424-46fc-98a4-825884a21b63', 'ค 1.1 ป.4/11'),
  ('6259fa34-d424-46fc-98a4-825884a21b63', 'ค 1.1 ป.4/12'),
  ('17edb38c-15ea-47f1-9e93-a7707e888895', 'ค 1.1 ป.4/10'),
  ('17edb38c-15ea-47f1-9e93-a7707e888895', 'ค 1.1 ป.4/11'),
  ('17edb38c-15ea-47f1-9e93-a7707e888895', 'ค 1.1 ป.4/12')
) AS mapping(item_id, indicator_code)
JOIN public.curriculum_indicators indicator
  ON indicator.indicator_code = mapping.indicator_code
 AND indicator.is_active = true
JOIN public.educational_hub_items item
  ON item.id = mapping.item_id::uuid
ON CONFLICT (indicator_id, edu_hub_item_id) DO NOTHING;
