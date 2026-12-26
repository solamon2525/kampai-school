-- 630_phase5_math_survivors_v4_1.sql
-- Phase 5 Task 1: update public.game_docs metadata for math-survivors to v4.1.0
-- (shared v2 bridge, KampaiJuice WCAG flash/trauma/hit-stop, AudioSynth v2 sync,
-- mastery mistake re-queue loop, live online onScoreReport & rival strip).
-- Local-only migration file: do not apply remotely without explicit approval.

DO $$
DECLARE
  v_staff_id UUID;
BEGIN
  SELECT id INTO v_staff_id
  FROM public.staff
  WHERE staff_type = 'teaching'
  ORDER BY created_at LIMIT 1;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes, updated_at)
  SELECT i.id,
         COALESCE(i.owner_staff_id, v_staff_id),
         'Roguelite Auto-Action RPG คณิตศาสตร์ ป.4–ป.6 (Godot 4.4.1 · _shared v2 · 7 ท่าเฉพาะอาชีพ · Mastery · ไอเทมดรอป · 2P)',
         ARRAY[
           'อัปเกรดสะพานเชื่อม _shared v2 (kampai_bridge v2): รองรับ reduceFlash, opponents/versusOpponents, seed, null-safe JSON cache และ push_score_report (onScoreReport)',
           'ผสาน KampaiJuice (autoload/kampai_juice.gd): trauma^2 camera shake, real-time hit-stop, TRANS_BACK/EASE_OUT squash-and-stretch และ WCAG 2.3.1 flash cap (<= 3 ครั้ง/วินาที + ลดแฟลชในหน้าตั้งค่า)',
           'อัปเกรด AudioSynth ตาม _shared/kampai_audio.gd: squared-gain perceptual curve, Master/SFX/BGM sync_from_bridge, set_music_duck และ pitch-varied throttling',
           'ระบบเรียนรู้จากข้อผิดพลาด: เมื่อชนลูกแก้วคำตอบผิดจะแสดงคำใบ้วิธีคิดภาษาไทยแบบสร้างสรรค์ และวนโจทย์ผิดกลับมาทบทวนอัตโนมัติในโหมดเดี่ยว/ฝึกซ้อม/โคออฟ (คงโหมดแข่งขัน seed เท่าเทียมกัน 100%)',
           'รองรับ KampaiVersus ออนไลน์แบบเรียลไทม์ผ่าน onScoreReport พร้อมแถบคู่แข่ง #rival-strip และคง Shared Godot 4.4.1 WASM Runtime (math_survivors.pck <= 5 MB Budget)'
         ],
         'v4.1.0',
         'Phase 5 Task 1: upgraded math-survivors GDScript project and web shell to _shared v2 (reduceFlash, KampaiJuice, AudioSynth v2, mistake re-queue, onScoreReport + #rival-strip); re-export math_survivors.pck when Godot 4.4.1 CLI is available',
         now()
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'math-survivors'
     OR i.external_url IN ('/games/math/math-survivors/index.html', '/games/math/math-survivors/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'math-survivors', false) DESC,
           COALESCE(i.external_url = '/games/math/math-survivors/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();
END $$;
