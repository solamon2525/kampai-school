-- 645_math_survivors_v8_visual_audio_docs.sql
-- Bump Math Survivors to v8.0.0 (Hi-bit Forge Visuals, 6-State Motion, 4-Biome Upgrade & Mastered Audio Overhaul)
-- in educational_hub_items and game_docs. Strictly idempotent and non-destructive.

UPDATE public.educational_hub_items
SET description      = 'อารีนาคณิตศาสตร์ Godot 4.4 v8.0 (Hi-bit Arena Edition): ยกระดับภาพ-ท่าทาง-ฉาก-เสียงเต็มระบบ — สไปรต์ Hi-bit ชุดแรกจาก Forge generate2dsprite (จอมเวทดาวฤกษ์ 6 ท่า, ราชาสไลม์และมอนสเตอร์ฝูง 3 ท่า), ฉาก 4 ชีวนิเวศ + กระถางไฟ 4 เฟรม + ลูกแก้วคณิตคริสตัล + อนุภาคบรรยากาศ, ระบบเสียง OGG มาสเตอร์ใหม่ครบ 5 เพลง BGM + 4 เสียงบรรยากาศ + 69 เอฟเฟกต์ พร้อมแก้ HUD ซ้อนทับบนจอใหญ่',
    build_version    = '8.0.0',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'math-survivors';

UPDATE public.game_docs d
SET version  = 'v8.0.0',
    features = ARRAY[
      'Hi-bit Pixel Art & Multi-State Animation (Phase 1 Forge generate2dsprite): สไปรต์พิกเซลจริง 1× จาก AI + Forge hibit finish สำหรับจอมเวทดาวฤกษ์ 6 ท่า (idle/run ขับตามระยะเดิน/attack/dash/hurt/down), บอสราชาสไลม์ และ 4 มอนสเตอร์ตระกูลฝูง 3 ท่า (move/attack/stun) ส่งออกเป็น Godot SpriteFrames พร้อมระบบโหลดอัตโนมัติสำหรับชุด Phase 2 และพอร์ตเทรตจริงในหน้าเลือกอาชีพ/Bestiary Codex',
      '4-Biome Hi-bit Tileset & Atmospheric Props: ยกเครื่องกระเบื้องทั้ง 4 ชีวนิเวศ (วิหารรูน, ป่าคริสตัล, ปราสาทลาวา, ป้อมน้ำแข็ง) แยก arena_atlas.png เป็น ExtResource ลดขนาด arena_tileset.tres จาก 438 KB เหลือ 3.4 KB, กระถางไฟรูน 4 เฟรม, เสา 4 ชีวนิเวศ, เหรียญลูกแก้วคำตอบคริสตัลทอง และอนุภาคบรรยากาศประจำชีวนิเวศ',
      'Mastered Audio Engine Overhaul (audio-design + godot-audio): เพิ่มบัส Ambience + Master Limiter (-1 dBTP), เพลง BGM OGG Vorbis หลายเครื่องดนตรีวนลูปไร้รอยต่อ 5 ธีม (4 ชีวนิเวศ + บอส) พร้อม Adaptive Fever/Phase-2 lift และ MusicDuck dip, เสียงบรรยากาศ 4 ชีวนิเวศ, คลังเสียง SFX 44.1kHz 69 คลิปแบบ AudioStreamRandomizer พร้อมเสียงฝีเท้าแยกตามพื้นชีวนิเวศ (วัดผ่าน ffmpeg ebur128 True Peak <= -1.5 dBFS)',
      'HUD Framing & High-Res Overlap Fix: แก้ปัญหา #player-chip ทับซ้อนขอบล่างของตาราง 6+6 ช่องบนจอความละเอียดสูง (>= 1600px) และล็อกขอบ #vs-xp-edge / #hud-bar ให้พอดีกรอบ 100% ทุกความละเอียด (360×800, 1280×720, 1920×1080)',
      'คงครบทุกระบบหลักของ v7.0: 7 อาชีพสมดุล, 24 มอนสเตอร์ 6 ตระกูล, 4 บอสหลายเฟส, 15 Relic, 8 อาวุธวิวัฒนาการ, Zero-Pause สกิลดรอป 3 แท่น, 3-Column Tactical Pause, PowerUp คืนแต้มฟรี 100% และครบ 3 โหมด (เดี่ยว/2P/ออนไลน์ KampaiVersus)'
    ],
    notes    = 'Math Survivors v8.0.0 Phase 1 Visual, Animation, 4-Biome & Mastered Audio Overhaul: Forge generate2dsprite hibit SpriteFrames (hero_mage 6-state, boss_slime_king + 4 swarm monsters 3-state, lineup PASS), externalized 4-biome arena_tileset.tres (-435 KB) + 13 Hi-bit props + ambient particles, mastered OGG audio bank (5 BGM + 4 Ambience + 69 SFX, Max True Peak -1.5 dBFS, Ambience bus + Master Limiter, 0 unknown bus refs), HUD >=1600px overlap fix, math_survivors.pck < 2.0 MB, 359/359 Godot headless tests PASS, validate:math-survivors PASS, verify:game:all + verify:godot:live PASS',
    updated_at = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'math-survivors';
