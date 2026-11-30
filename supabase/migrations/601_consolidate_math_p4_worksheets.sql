-- 601_consolidate_math_p4_worksheets.sql
-- Idempotent consolidation of P.4 math worksheets & media catalog:
--   1. Unpublish 8 retired duplicate/broken worksheet URLs
--   2. Unpublish 3 duplicate published worksheet rows (keeping canonical rows)
--   3. Unpublish missing-file media item (/games/math/math-word-problem-media.html)
--   4. Fix mis-tagged grade_levels and stale description

-- 1. Unpublish retired worksheet URLs
UPDATE public.educational_hub_items
SET is_published = false,
    updated_at = now()
WHERE is_published = true
  AND external_url IN (
    '/games/math/decimal-worksheet.html',
    '/games/math/decimal-hub-worksheet.html',
    '/games/math/fraction-hub-worksheet.html',
    '/games/math/geometry-hub-worksheet.html',
    '/games/math/math-geometry-hub-worksheet.html',
    '/games/math/bar-chart-worksheet.html',
    '/games/math/math-data-hub-worksheet.html',
    '/games/math/clock-media-worksheet.html'
  );

-- 2. Unpublish duplicate published worksheet rows (keep canonical rows)
--    Keep 66e45ee4-bf88-4ed4-8bfe-eb5ac8315208 (/games/math/math-24-worksheet.html)
--    Keep 6259fa34-d424-46fc-98a4-825884a21b63 (/games/math/word-problem-hub-worksheet.html)
--    Keep 5bd92dfd-242a-4305-b15d-99db0177cd48 (/games/math/data-chart-worksheet.html)
UPDATE public.educational_hub_items
SET is_published = false,
    updated_at = now()
WHERE is_published = true
  AND id IN (
    '2f2e4520-9ac9-4b5a-a812-246c44cdcfad',
    'dde5b590-b43e-4299-9d41-607f07e2e8b4',
    'c264156f-a53e-41db-a7e9-94319adadf41'
  );

-- 3. Unpublish missing-file media item (/games/math/math-word-problem-media.html)
UPDATE public.educational_hub_items
SET is_published = false,
    updated_at = now()
WHERE is_published = true
  AND id = '74f4c2c2-4eea-431f-95e5-65efbad34774';

-- 4. Fix mis-tagged grade_levels and stale description
UPDATE public.educational_hub_items
SET grade_levels = ARRAY['ป.5', 'ป.6'],
    updated_at = now()
WHERE external_url = '/games/math/geometry-3d-media-worksheet.html'
  AND grade_levels IS DISTINCT FROM ARRAY['ป.5', 'ป.6'];

UPDATE public.educational_hub_items
SET grade_levels = ARRAY['ป.1', 'ป.2', 'ป.3'],
    updated_at = now()
WHERE external_url = '/games/math/clock-worksheet.html'
  AND grade_levels IS DISTINCT FROM ARRAY['ป.1', 'ป.2', 'ป.3'];

UPDATE public.educational_hub_items
SET description = 'ฝึกหารยาว 6–8 ข้อต่อหน้า วางผลหาร ผลคูณ ผลลบ และเลขดึงลงตามค่าประจำหลักจริง',
    updated_at = now()
WHERE external_url = '/games/math/division-worksheet.html'
  AND description IS DISTINCT FROM 'ฝึกหารยาว 6–8 ข้อต่อหน้า วางผลหาร ผลคูณ ผลลบ และเลขดึงลงตามค่าประจำหลักจริง';
