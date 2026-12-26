-- 631_phase5_thai_mario_vocab_v2.sql
-- Phase 5 Task 2: update public.game_docs metadata for thai-mario-vocab to v2.0.0
-- (shared v2 bridge, KampaiJuice WCAG flash/trauma/hit-stop, AudioSynth v2 sync,
-- deterministic seeded KampaiVersus, mistake explanation + spaced retry block,
-- Thai TTS readout with ducking, live online onScoreReport & rival strip).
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
         '2D Side-Scrolling Platformer คำศัพท์ภาษาไทย (Godot 4.4.1 · _shared v2 · 3 ด่าน · Seeded KampaiVersus)',
         ARRAY[
           'อัปเกรดสะพานเชื่อม _shared v2 (kampai_bridge v2): รองรับ reduceShake, reduceFlash, sfxVol/bgmVol, opponents/versusOpponents, seed/mode, null-safe JSON cache และ push_score_report (onScoreReport) พร้อมคงการควบคุมสัมผัสครบถ้วน',
           'ผสาน KampaiJuice (autoload/kampai_juice.gd): trauma^2 camera shake, real-time hit-stop, TRANS_BACK/EASE_OUT squash-and-stretch, ฝุ่นตอนลงพื้น และ WCAG 2.3.1 flash cap (<= 3 ครั้ง/วินาที + ปุ่มลดแฟลช/ลดการสั่น)',
           'อัปเกรด AudioSynth ตาม _shared/kampai_audio.gd: squared-gain perceptual curve, Master/SFX/Music sync_from_bridge, set_music_duck และ pitch-varied throttling สำหรับเสียงอ่านคำไทย (TTS th-TH) คมชัดขึ้น',
           'ระบบเรียนรู้จากข้อผิดพลาด: แสดงคำอธิบายการสะกดที่ถูกต้องพร้อมเสียงอ่านภาษาไทย และส่งบล็อกทบทวนคำผิดข้างหน้าในโหมดเดี่ยว (ปิดในโหมดแข่งขันออนไลน์เพื่อให้ seed เท่าเทียมกัน 100%)',
           'รองรับ KampaiVersus แบบ deterministic seed พร้อม #pause-modal ตั้งค่าเสียง/การเข้าถึง และแถบคู่แข่ง #rival-strip ที่กรองตัวเองออกและคง Shared Godot 4.4.1 WASM Runtime (thai_mario.pck <= 5 MB Budget)'
         ],
         'v2.0.0',
         'Phase 5 Task 2: upgraded thai-mario-vocab GDScript project and web shell to _shared v2 (reduceShake/reduceFlash, KampaiJuice, AudioSynth v2, seeded RNG, mistake retry block, TTS ducking, onScoreReport + #rival-strip); re-export thai_mario.pck when Godot 4.4.1 CLI is available',
         now()
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-mario-vocab'
     OR i.external_url IN ('/games/thai/thai-mario-vocab/index.html', '/games/thai/thai-mario-vocab/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-mario-vocab', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-mario-vocab/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();
END $$;
