-- 636_math_survivors_v5_docs.sql
-- Bump Math Survivors to Production Studio v5.0.0 in educational_hub_items and game_docs.
-- Strictly idempotent and non-destructive.

UPDATE public.educational_hub_items
SET description      = 'อารีนาคณิตศาสตร์ Godot 4.4 v5.0: 18 มอนสเตอร์ 6 ตระกูล, 6 Elite Affix, 4 บอสหลายเฟสมีเกราะสมการ, 15 Relic, 8 อาวุธวิวัฒนาการ, 4 แมพ (รวมป้อมน้ำแข็ง), โหมดไร้สิ้นสุด/บอสรัช, สมุดมอนสเตอร์ Codex, ระบบ Talent ถาวร Cloud Save และตัวกรองบทเรียน ป.4–ป.6',
    build_version    = '5.0.0',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'math-survivors';

UPDATE public.game_docs d
SET version  = 'v5.0.0',
    features = ARRAY[
      '18 มอนสเตอร์ 6 ตระกูล (ฝูงจู่โจม/พุ่งชน/ยิงไกล/สนับสนุน/กับดัก/พิเศษคณิต) + 6 Elite Affix พร้อม shader ออร่า',
      '4 บอสหลายเฟส (Phase 2 @ 50% HP + เกราะสมการทำลายด้วยลูกแก้วคณิต)',
      'Operator Math Synergies (+ เกราะ Barrier / − ลดเกราะ / × คริติคอล / ÷ เจาะโล่ / สมการ Execute)',
      '15 Relic สะสมได้ + 8 อาวุธและวิวัฒนาการ + 7 อาชีพสมดุลพร้อม Class Mastery + Reroll/Banish การ์ด',
      '4 ชีวนิเวศ (วิหารรูน/ป่าคริสตัล/ปราสาทลาวา/ป้อมนาฬิกาน้ำแข็ง) + 4 กิจกรรมกลางสนาม',
      'โหมดเดี่ยว 1P, ไร้สิ้นสุด (Endless), บอสรัช (Boss Rush), 2P ช่วยกัน/แข่งกัน, ออนไลน์ KampaiVersus + ตัวกรองระดับชั้นและหัวข้อ',
      'Bestiary Codex, สายพรสวรรค์ 10 โหนด (ปิดอัตโนมัติใน PvP), Cloud Save Supabase และวิเคราะห์ DPS + ความแม่นยำรายหัวข้อหลังจบเกม'
    ],
    notes    = 'Math Survivors v5.0.0 Production Studio Overhaul: data-driven ContentRegistry (8 JSON files), ArenaObjectPool, 263/263 Godot headless tests, validate:math-survivors PASS, Supabase Cloud Save RPC (635), shared godot44.wasm',
    updated_at = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'math-survivors';
