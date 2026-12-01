-- 609_update_math_p4_wave5_data_chart.sql
-- Wave 5 Final: Update canonical Grade 4 Bar Chart (with Broken Axis) & Two-Way Table
-- worksheet, paired teaching media metadata, and indicator_games mappings.
-- Curriculum indicator: ค 3.1 ป.4/1

-- 1. Update canonical Grade 4 Data Chart & Two-Way Table worksheet: /games/math/data-chart-worksheet.html
UPDATE public.educational_hub_items
SET title = '📝 ใบงานแผนภูมิแท่ง (ย่นระยะ) และตารางสองทาง ป.4',
    description = 'ใบงานพิมพ์ A4 คู่สื่อ ป.4 แบบสุ่มไม่ซ้ำ ครบ 4 หัวข้อ: อ่านแผนภูมิแท่งที่มีการย่นระยะแกนตั้ง (⚡), เติมแท่งและอ่านค่าจากแผนภูมิแท่งย่นระยะ, อ่านและเติมช่องว่างตารางสองทางด้วยผลรวมแถว–คอลัมน์, และโจทย์ปัญหาเปรียบเทียบข้อมูลจากแผนภูมิและตาราง พร้อมเฉลยครูทีละข้อ',
    grade_levels = ARRAY['ป.4']::text[],
    tags = ARRAY['ใบงาน', 'แผนภูมิแท่ง', 'ย่นระยะแกนตั้ง', 'ตารางสองทาง', 'ข้อมูล', 'คณิตศาสตร์', 'ป.4', 'พิมพ์ได้']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = '5bd92dfd-242a-4305-b15d-99db0177cd48'
  AND external_url = '/games/math/data-chart-worksheet.html';

-- 2. Update paired Grade 4 Data Chart & Two-Way Table teaching media: /games/math/math-data-hub/index.html
UPDATE public.educational_hub_items
SET title = '📊 สื่อการสอนแผนภูมิแท่ง (ย่นระยะ) และตารางสองทาง ป.4',
    description = 'สื่อการสอนโต้ตอบ ป.4 ครบ 3 โหมด: แผนภูมิแท่ง SVG สลับแกนปกติ (เริ่ม 0) กับย่นระยะแกนตั้ง (⚡) บนข้อมูลชุดเดียวกันพร้อมปรับค่าและสเกล, ตารางสองทางโต้ตอบไฮไลต์ผลรวมแถว–คอลัมน์พร้อมโหมดซ่อนบางช่องเพื่อฝึกเติม, ฝึกคิดสั้นไม่แข่งขัน, เสียงอ่านอธิบายภาษาไทย และลิงก์ใบงานคู่',
    grade_levels = ARRAY['ป.4', 'ป.5']::text[],
    tags = ARRAY['สื่อการสอน', 'แผนภูมิแท่ง', 'ย่นระยะแกนตั้ง', 'ตารางสองทาง', 'ข้อมูล', 'กราฟ', 'คณิตศาสตร์', 'ป.4']::text[],
    build_version = 'v2.0.0',
    build_updated_at = now(),
    is_published = true,
    updated_at = now()
WHERE id = '1612c512-0f49-4854-8034-6e5a26cf8e69'
  AND external_url = '/games/math/math-data-hub/index.html';

-- 3. Ensure indicator_games maps both Wave 5 data items to ค 3.1 ป.4/1
INSERT INTO public.indicator_games (edu_hub_item_id, indicator_id)
SELECT mapping.item_id::uuid, indicator.id
FROM (VALUES
  ('5bd92dfd-242a-4305-b15d-99db0177cd48', 'ค 3.1 ป.4/1'),
  ('1612c512-0f49-4854-8034-6e5a26cf8e69', 'ค 3.1 ป.4/1')
) AS mapping(item_id, indicator_code)
JOIN public.curriculum_indicators indicator
  ON indicator.indicator_code = mapping.indicator_code
 AND indicator.is_active = true
JOIN public.educational_hub_items item
  ON item.id = mapping.item_id::uuid
ON CONFLICT (indicator_id, edu_hub_item_id) DO NOTHING;
