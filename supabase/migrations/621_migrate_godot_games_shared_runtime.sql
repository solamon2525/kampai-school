-- 621_migrate_godot_games_shared_runtime.sql
-- Migrate math-survivors and thai-mario-vocab metadata to shared Godot 4.4.1 WASM runtime
-- (/games/godot-runtime/godot44.{wasm,js,audio*.worklet.js} + kampai-godot-loader.js).
-- NOTE: Do NOT apply remotely without user sign-off (Pre-flight Ruling 5).

INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes, updated_at)
SELECT i.id,
       i.owner_staff_id,
       COALESCE(
         d.game_format,
         'Roguelite Auto-Action RPG คณิตศาสตร์ ป.4–ป.6 (Godot 4.4.1 · 7 ท่าเฉพาะอาชีพ · Mastery แยกสาย · ไอเทมดรอป · 2P)'
       ),
       COALESCE(
         d.features,
         ARRAY[
           '7 ท่าโจมตีเฉพาะอาชีพ (Auto-Action ตามจังหวะไม่ซ้ำกัน): จอมเวท (บอลเวทติดตาม), อัศวิน (ฟันดาบคลื่นแสง 135°–180°), พราน (ยิงธนูพายุเจาะทะลุ), นักประดิษฐ์ (ปืนอาร์ค + เสาเทสลา), หมอยา (ปาขวดยาสร้างบ่อพิษ/ฮีลเพื่อน), นักรบคลั่ง (กวาดดาบยักษ์ 210°–360°) และปราชญ์กาลเวลา (คลื่นวงแหวนหน่วงเวลา)',
           'ระบบ Class Mastery แยกเฉพาะทั้ง 7 อาชีพ (3 โหนดมาสเตอรี่เฉพาะสายไม่ปนกัน รวม 21 โหนด): การ์ดมาสเตอรี่สีทองขึ้นเฉพาะอาชีพนั้นในหน้า Level-Up และอัปเกรดทันทีกลางสนามได้จากการเก็บผลึกมาสเตอรี่',
           '6 ไอเทมดรอปกลางสนามจากศัตรู (เก็บใช้ทันทีไม่ต้องรอ Level Up): ขวดยาฮีล (+25 HP), แม่เหล็กดูดเพชรทั้งจอ, ระเบิดสมการล้างฝูง, ลูกแก้วโอเวอร์ไดรฟ์ (+40% ไว/+30% แรง 7 วิ), เกราะอมตะ Aegis (4 วิ) และผลึกมาสเตอรี่ (+1 ขั้นทันที)',
           'แผนที่ Multi-Layer TileMapLayer 3 ชั้น (Floor/Deco/Wall) 3 ไบโอม (วิหารรูน, ป่าคริสตัลแท่นเร่งความเร็ว, ปราสาทลาวา) พร้อมลานกลาง ถนน 4 ทิศ บ่อน้ำ/บ่อลาวา และแสงคบไฟนุ่มนวล',
           'ระบบเสียง 5 บัส (Master/MusicDuck/Music/SFX/UI) เพลง Chiptune 4 แชนเนลแยก 4 ธีมพร้อม Crossfade & Ducking และเสียง SFX การชน/ฟันดาบ/ยิงธนู/ขวดยา/ไอเทมครบ 32 เสียง พร้อมโหมด 1P, 2P ช่วยกัน, 2P แข่งกัน และ KampaiVersus ออนไลน์'
         ]
       ),
       'v4.0.1',
       'ย้ายไปใช้ Shared Godot 4.4.1 WASM Runtime (/games/godot-runtime/godot44 + kampai-godot-loader.js); เก็บเฉพาะ godot/math_survivors.pck และลดไฟล์ซ้ำในโฟลเดอร์เกม 44.03 MB (wasm/js/audio worklets)',
       now()
FROM public.educational_hub_items i
LEFT JOIN public.game_docs d ON d.item_id = i.id
WHERE i.game_slug = 'math-survivors'
ON CONFLICT (item_id) DO UPDATE
  SET game_format = COALESCE(public.game_docs.game_format, EXCLUDED.game_format),
      features = CASE
        WHEN array_length(public.game_docs.features, 1) IS NULL THEN EXCLUDED.features
        ELSE public.game_docs.features
      END,
      version = EXCLUDED.version,
      notes = EXCLUDED.notes,
      updated_at = now();

INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes, updated_at)
SELECT i.id,
       i.owner_staff_id,
       COALESCE(
         d.game_format,
         '2D Platformer ผจญภัยคำศัพท์ภาษาไทย (Godot 4.4.1 GDScript · WebAssembly)'
       ),
       COALESCE(
         d.features,
         ARRAY[
           'Godot 4.4.1 (GDScript 2.0) 640×360 canvas_items + pixel art แนวมาริโอแท้ (3 ด่าน: วิสรรชนีย์ / สมาส-ตัวสะกด / การันต์-พ้องรูป)',
           'ฟิสิกส์ CharacterBody2D พร้อม coyote time, jump buffer, variable jump, squash-and-stretch, เหยียบศัตรู และบล็อก ? สุ่มเหรียญ/หัวใจ 1-UP',
           'ระบบหัวใจ 5 ดวง เก็บคำถูก +100 (คอมโบ) เก็บคำผิด/ชนศัตรู/ตกเหวเสีย 1 ดวงพร้อมเฉลยหลักภาษา + อ่านออกเสียงไทย (TTS)',
           'เสียง 8-bit NES Chiptune BGM และ SFX สังเคราะห์ผ่าน Godot AudioServer (บัส Master / Music / SFX)',
           'รองรับ 3 โหมดผ่าน KampaiVersus (เดี่ยว · 2 คนเครื่องเดียว · ออนไลน์) + KampaiOrient + HUD ตรึงขอบจอ 100vw ไม่ล้นขวา'
         ]
       ),
       'v2.0.1',
       'ย้ายไปใช้ Shared Godot 4.4.1 WASM Runtime (/games/godot-runtime/godot44 + kampai-godot-loader.js); เก็บเฉพาะ godot/thai_mario.pck และลดไฟล์ซ้ำในโฟลเดอร์เกม 44.03 MB (wasm/js/audio worklets)',
       now()
FROM public.educational_hub_items i
LEFT JOIN public.game_docs d ON d.item_id = i.id
WHERE i.game_slug = 'thai-mario-vocab'
ON CONFLICT (item_id) DO UPDATE
  SET game_format = COALESCE(public.game_docs.game_format, EXCLUDED.game_format),
      features = CASE
        WHEN array_length(public.game_docs.features, 1) IS NULL THEN EXCLUDED.features
        ELSE public.game_docs.features
      END,
      version = EXCLUDED.version,
      notes = EXCLUDED.notes,
      updated_at = now();
