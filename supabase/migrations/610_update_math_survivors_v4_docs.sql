-- 610_update_math_survivors_v4_docs.sql
-- อัปเดต game_docs เป็น v4.0.0 (7 ท่าโจมตีเฉพาะอาชีพ, 7 สาย Class Mastery แยกขาด, 6 ไอเทมดรอปกลางสนาม, Multi-layer RPG TileMap & 4-Ch Audio)

INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
SELECT i.id,
       i.owner_staff_id,
       'Roguelite Auto-Action RPG คณิตศาสตร์ ป.4–ป.6 (Godot 4.4.1 · 7 ท่าเฉพาะอาชีพ · Mastery แยกสาย · ไอเทมดรอป · 2P)',
       ARRAY[
         '7 ท่าโจมตีเฉพาะอาชีพ (Auto-Action ตามจังหวะไม่ซ้ำกัน): จอมเวท (บอลเวทติดตาม), อัศวิน (ฟันดาบคลื่นแสง 135°–180°), พราน (ยิงธนูพายุเจาะทะลุ), นักประดิษฐ์ (ปืนอาร์ค + เสาเทสลา), หมอยา (ปาขวดยาสร้างบ่อพิษ/ฮีลเพื่อน), นักรบคลั่ง (กวาดดาบยักษ์ 210°–360°) และปราชญ์กาลเวลา (คลื่นวงแหวนหน่วงเวลา)',
         'ระบบ Class Mastery แยกเฉพาะทั้ง 7 อาชีพ (3 โหนดมาสเตอรี่เฉพาะสายไม่ปนกัน รวม 21 โหนด): การ์ดมาสเตอรี่สีทองขึ้นเฉพาะอาชีพนั้นในหน้า Level-Up และอัปเกรดทันทีกลางสนามได้จากการเก็บผลึกมาสเตอรี่',
         '6 ไอเทมดรอปกลางสนามจากศัตรู (เก็บใช้ทันทีไม่ต้องรอ Level Up): ขวดยาฮีล (+25 HP), แม่เหล็กดูดเพชรทั้งจอ, ระเบิดสมการล้างฝูง, ลูกแก้วโอเวอร์ไดรฟ์ (+40% ไว/+30% แรง 7 วิ), เกราะอมตะ Aegis (4 วิ) และผลึกมาสเตอรี่ (+1 ขั้นทันที)',
         'แผนที่ Multi-Layer TileMapLayer 3 ชั้น (Floor/Deco/Wall) 3 ไบโอม (วิหารรูน, ป่าคริสตัลแท่นเร่งความเร็ว, ปราสาทลาวา) พร้อมลานกลาง ถนน 4 ทิศ บ่อน้ำ/บ่อลาวา และแสงคบไฟนุ่มนวล',
         'ระบบเสียง 5 บัส (Master/MusicDuck/Music/SFX/UI) เพลง Chiptune 4 แชนเนลแยก 4 ธีมพร้อม Crossfade & Ducking และเสียง SFX การชน/ฟันดาบ/ยิงธนู/ขวดยา/ไอเทมครบ 32 เสียง พร้อมโหมด 1P, 2P ช่วยกัน, 2P แข่งกัน และ KampaiVersus ออนไลน์'
       ],
       'v4.0.0',
       'อัปเกรด Math Survivors สู่ v4.0.0 บน Godot 4.4.1 WebAssembly: แยกท่าโจมตีเฉพาะตัวทั้ง 7 อาชีพ, เพิ่มระบบ Class Mastery 21 โหนดแยกสาย, ระบบ 6 ไอเทมดรอปจากศัตรูกลางสนาม, แผนที่ 3-Layer RPG TileMap และระบบเสียง 4-Channel BGM + Layered SFX'
FROM public.educational_hub_items i
WHERE i.game_slug = 'math-survivors'
ON CONFLICT (item_id) DO UPDATE
  SET game_format = EXCLUDED.game_format,
      features = EXCLUDED.features,
      version = EXCLUDED.version,
      notes = EXCLUDED.notes,
      updated_at = now();
