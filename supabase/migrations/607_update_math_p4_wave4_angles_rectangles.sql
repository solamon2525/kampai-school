-- 607_update_math_p4_wave4_angles_rectangles.sql
-- Wave 4: Update Grade 4 Angles & Protractor + Rectangles (Perimeter, Area & Grid Construction)
-- canonical worksheets, paired media metadata, and indicator_games mappings.
-- Curriculum indicators:
--   Angles:     ค 2.1 ป.4/2, ค 2.2 ป.4/1
--   Rectangles: ค 2.1 ป.4/3, ค 2.2 ป.4/2

-- 1. Update canonical Grade 4 Angle worksheet: /games/math/angle-worksheet.html
UPDATE public.educational_hub_items
SET title = '📝 ใบงานมุมและโพรแทรกเตอร์ ป.4',
    description = 'ใบงาน A4 คู่สื่อมุม ป.4 แบบสุ่มไม่ซ้ำ ครบ 4 หัวข้อ: ส่วนประกอบและสัญลักษณ์มุม (∠กขค), จำแนกชนิดของมุม 5 ชนิด (แหลม ฉาก ป้าน ตรง กลับ), อ่านค่ามุมด้วยโพรแทรกเตอร์ 2 สเกล (สเกลใน–สเกลนอก), และวาดมุมตามองศาที่กำหนดพร้อมเฉลยครู',
    grade_levels = ARRAY['ป.4']::text[],
    tags = ARRAY['ใบงาน', 'มุม', 'โพรแทรกเตอร์', 'สัญลักษณ์มุม', 'ชนิดของมุม', 'เรขาคณิต', 'คณิตศาสตร์', 'ป.4', 'พิมพ์ได้']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = '2bfab39b-8bee-4099-a5a2-107a3eb02271'
  AND external_url = '/games/math/angle-worksheet.html';

-- 2. Update paired Grade 4 Angle teaching media: /games/math/angle-media.html
UPDATE public.educational_hub_items
SET title = '📐 สื่อการสอนมุมและโพรแทรกเตอร์ ป.4',
    description = 'สื่อการสอนโต้ตอบ ป.4 ครบ 3 โหมด: สำรวจมุม 0°–360° พร้อมแขนมุม จุดยอด สัญลักษณ์ ∠ และจำแนก 5 ชนิด, โพรแทรกเตอร์โต้ตอบ 0°–180° ไฮไลต์สเกลใน–สเกลนอกพร้อมโหมดสร้างมุมตามเป้าหมาย, ฝึกสั้นไม่แข่งขัน และเสียงอ่านภาษาไทย',
    grade_levels = ARRAY['ป.4', 'ป.5']::text[],
    tags = ARRAY['สื่อการสอน', 'มุม', 'โพรแทรกเตอร์', 'สัญลักษณ์มุม', 'ชนิดของมุม', 'เรขาคณิต', 'คณิตศาสตร์', 'ป.4']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = '4349af79-3ee2-4e28-b72a-055bb14d4f9e'
  AND external_url = '/games/math/angle-media.html';

-- 3. Update canonical Grade 4–6 Rectangles & Area worksheet: /games/math/rect-area-worksheet.html
UPDATE public.educational_hub_items
SET title = '📝 ใบงานรอบรูปและพื้นที่รูปเรขาคณิต ป.4–ป.6',
    description = 'ใบงาน A4 แบบสุ่มไม่ซ้ำ ครบ 4 โหมด ป.4 (ความยาวรอบรูปสี่เหลี่ยมมุมฉาก, พื้นที่นับตารางและสูตร ก×ย, โจทย์ปัญหาเปรียบเทียบรอบรูปกับพื้นที่, สร้างรูปสี่เหลี่ยมมุมฉากบนกริดตามด้านที่กำหนด) พร้อมโหมดพื้นที่ 11 รูปทรง ป.4–ป.6 และเฉลยครู',
    grade_levels = ARRAY['ป.4', 'ป.5', 'ป.6']::text[],
    tags = ARRAY['ใบงาน', 'ความยาวรอบรูป', 'พื้นที่', 'สี่เหลี่ยมมุมฉาก', 'สร้างรูปบนกริด', 'เรขาคณิต', 'คณิตศาสตร์', 'ป.4', 'พิมพ์ได้', 'PDF']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = '48ca9502-c78b-4703-b49b-f6e7131d5337'
  AND external_url = '/games/math/rect-area-worksheet.html';

-- 4. Update paired Grade 4–6 Rectangles & Area teaching media: /games/math/rect-area-media.html
UPDATE public.educational_hub_items
SET title = '📐 สื่อการสอนสี่เหลี่ยมมุมฉาก รอบรูป และพื้นที่ ป.4–ป.6',
    description = 'สื่อการสอนโต้ตอบ ป.4–ป.6: สร้างรูปสี่เหลี่ยมมุมฉากบนกริด SVG (คลิกจุดมุมหรือปรับกว้าง–ยาว) เปรียบเทียบความยาวรอบรูป (เส้นขอบ) กับพื้นที่ (ช่องตารางข้างใน) เคียงข้างกัน พร้อมแล็บรูปทรง 11 สูตร ฝึกสั้นไม่แข่งขัน เสียงอ่านภาษาไทย และลิงก์ใบงานคู่',
    grade_levels = ARRAY['ป.4', 'ป.5', 'ป.6']::text[],
    tags = ARRAY['สื่อการสอน', 'ความยาวรอบรูป', 'พื้นที่', 'สี่เหลี่ยมมุมฉาก', 'สร้างรูปบนกริด', 'กริด', 'คณิตศาสตร์', 'ป.4']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = 'ea84c27b-dd37-4a79-bb86-8590dc2e7bb2'
  AND external_url = '/games/math/rect-area-media.html';

-- 5. Ensure indicator_games maps all 4 Wave 4 items to their Grade 4 curriculum indicators
INSERT INTO public.indicator_games (edu_hub_item_id, indicator_id)
SELECT mapping.item_id::uuid, indicator.id
FROM (VALUES
  -- Angle Worksheet (ค 2.1 ป.4/2, ค 2.2 ป.4/1)
  ('2bfab39b-8bee-4099-a5a2-107a3eb02271', 'ค 2.1 ป.4/2'),
  ('2bfab39b-8bee-4099-a5a2-107a3eb02271', 'ค 2.2 ป.4/1'),
  -- Angle Media (ค 2.1 ป.4/2, ค 2.2 ป.4/1)
  ('4349af79-3ee2-4e28-b72a-055bb14d4f9e', 'ค 2.1 ป.4/2'),
  ('4349af79-3ee2-4e28-b72a-055bb14d4f9e', 'ค 2.2 ป.4/1'),
  -- Rect-Area Worksheet (ค 2.1 ป.4/3, ค 2.2 ป.4/2)
  ('48ca9502-c78b-4703-b49b-f6e7131d5337', 'ค 2.1 ป.4/3'),
  ('48ca9502-c78b-4703-b49b-f6e7131d5337', 'ค 2.2 ป.4/2'),
  -- Rect-Area Media (ค 2.1 ป.4/3, ค 2.2 ป.4/2)
  ('ea84c27b-dd37-4a79-bb86-8590dc2e7bb2', 'ค 2.1 ป.4/3'),
  ('ea84c27b-dd37-4a79-bb86-8590dc2e7bb2', 'ค 2.2 ป.4/2')
) AS mapping(item_id, indicator_code)
JOIN public.curriculum_indicators indicator
  ON indicator.indicator_code = mapping.indicator_code
 AND indicator.is_active = true
JOIN public.educational_hub_items item
  ON item.id = mapping.item_id::uuid
ON CONFLICT (indicator_id, edu_hub_item_id) DO NOTHING;
