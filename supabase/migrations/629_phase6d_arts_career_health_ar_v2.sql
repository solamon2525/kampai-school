-- 629_phase6d_arts_career_health_ar_v2.sql
-- Phase 6 Wave 6D: upgrade metadata and public.game_docs to v2.0.0 for all 15
-- eligible Tier C Arts (6), Career (3), Health (4), General (1), and Demo AR (1) games.
-- Strictly idempotent and additive; preserves existing valid covers and thumbnails.
-- Local SQL migration file ONLY: never touches schema, publishing flags, or student records.
-- Remote Supabase apply deferred until user sign-off.

DO $$
DECLARE
  v_staff_id UUID;
BEGIN
  SELECT id INTO v_staff_id
  FROM public.staff
  WHERE staff_type = 'teaching'
  ORDER BY created_at LIMIT 1;

  -- 1. color-mix (arts)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ศิลปะ — ผสมสีให้ตรงเป้า — Color Mix',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset playful)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (arts/color-mix): Core v2, Audio v2 (playful), KampaiVersus 3-mode, Quality Contract v2 at /games/arts/color-mix.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'color-mix'
     OR i.external_url = '/games/arts/color-mix.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'color-mix', false) DESC,
           COALESCE(i.external_url = '/games/arts/color-mix.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 2. color-wheel (arts)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ศิลปะ — Color Wheel Explorer — วงล้อสีทฤษฎี',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback + pooled confetti, KAMPAI.sound Audio v2 และ BGM preset playful)',
           'อัปเกรดจาก KampaiMatch เป็น KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'สำรวจวงล้อสี SVG เลือกชุดสี และแบบทดสอบทฤษฎีสี',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (arts/color-wheel): Core v2, Audio v2 (playful), KampaiVersus 3-mode, Quality Contract v2 at /games/arts/color-wheel/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'color-wheel'
     OR i.external_url IN ('/games/arts/color-wheel/', '/games/arts/color-wheel/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'color-wheel', false) DESC,
           COALESCE(i.external_url = '/games/arts/color-wheel/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 3. line-trace (arts)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ศิลปะ — Line Trace Art — ลากเส้นตามแบบ',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback + pooled confetti, KAMPAI.sound Audio v2 และ BGM preset cheerful)',
           'อัปเกรดจาก KampaiMatch เป็น KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'กิจกรรมลากเส้นตามแบบบน Canvas พร้อม clamped delta-time',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (arts/line-trace): Core v2, Audio v2 (cheerful), KampaiVersus 3-mode, Quality Contract v2 at /games/arts/line-trace/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'line-trace'
     OR i.external_url IN ('/games/arts/line-trace/', '/games/arts/line-trace/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'line-trace', false) DESC,
           COALESCE(i.external_url = '/games/arts/line-trace/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 4. rhythm-master (arts)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ศิลปะ — Rhythm Master — จังหวะดนตรี',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback + pooled confetti และ KAMPAI.sound Audio v2)',
           'ซินธ์กลอง/บล็อกไม้เพื่อการเรียนดนตรีที่เคารพปุ่มปิดเสียงและระดับเสียง SFX (mr_sfx / mr_sfx_vol) พร้อมปิด BGM อัตโนมัติ (none) ไม่ตีกับจังหวะ',
           'อัปเกรดจาก KampaiMatch เป็น KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (arts/rhythm-master): Core v2, Audio v2 (BGM none + mr_sfx-aware synth), KampaiVersus 3-mode, Quality Contract v2 at /games/arts/rhythm-master/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'rhythm-master'
     OR i.external_url IN ('/games/arts/rhythm-master/', '/games/arts/rhythm-master/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'rhythm-master', false) DESC,
           COALESCE(i.external_url = '/games/arts/rhythm-master/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 5. symmetry-art (arts)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ศิลปะ — เติมลายสมมาตร — Symmetry Art',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset playful)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ลวดลายสมมาตร 12 แบบ รองรับคีย์บอร์ดและปุ่มจานสี >= 44px',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (arts/symmetry-art): Core v2, Audio v2 (playful), KampaiVersus 3-mode, Quality Contract v2 at /games/arts/symmetry-art.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'symmetry-art'
     OR i.external_url = '/games/arts/symmetry-art.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'symmetry-art', false) DESC,
           COALESCE(i.external_url = '/games/arts/symmetry-art.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 6. thai-instruments (arts)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ศิลปะ — Thai Instruments — เครื่องดนตรีไทย',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback + pooled confetti และ KAMPAI.sound Audio v2)',
           'ซินธ์โน้ตเครื่องดนตรีไทยที่เคารพปุ่มปิดเสียงและระดับเสียง SFX (mr_sfx / mr_sfx_vol) พร้อมปิด BGM อัตโนมัติ (none) ไม่รบกวนโจทย์ฟังเสียง',
           'อัปเกรดจาก KampaiMatch เป็น KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (arts/thai-instruments): Core v2, Audio v2 (BGM none + mr_sfx-aware synth), KampaiVersus 3-mode, Quality Contract v2 at /games/arts/thai-instruments/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-instruments'
     OR i.external_url IN ('/games/arts/thai-instruments/', '/games/arts/thai-instruments/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-instruments', false) DESC,
           COALESCE(i.external_url = '/games/arts/thai-instruments/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 7. cashier (career)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'การงานอาชีพ — ร้านค้าทอนเงิน — Cashier',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset bright)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ฝึกจ่ายเงินพอดีและทอนเงินไทย พร้อมปรับภาพปกปลอดภัย safe-top 1280x720',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (career/cashier): Core v2, Audio v2 (bright), KampaiVersus 3-mode, Quality Contract v2 at /games/career/cashier.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'cashier'
     OR i.external_url = '/games/career/cashier.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'cashier', false) DESC,
           COALESCE(i.external_url = '/games/career/cashier.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 8. community-jobs-match (career)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'การงานอาชีพ — อาชีพในชุมชน — Community Jobs Match',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset playful)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'จับคู่อาชีพและเครื่องมือ 16 คู่ พร้อมปรับภาพปกปลอดภัย safe-top 1280x720',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (career/community-jobs-match): Core v2, Audio v2 (playful), KampaiVersus 3-mode, Quality Contract v2 at /games/career/community-jobs-match.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'community-jobs-match'
     OR i.external_url = '/games/career/community-jobs-match.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'community-jobs-match', false) DESC,
           COALESCE(i.external_url = '/games/career/community-jobs-match.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 9. veggie-garden (career)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'การงานอาชีพ — สวนผักพอเพียง — Veggie Garden',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset cheerful)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'เรียงลำดับการปลูกผักสวนครัว 8 ชนิด',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (career/veggie-garden): Core v2, Audio v2 (cheerful), KampaiVersus 3-mode, Quality Contract v2 at /games/career/veggie-garden/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'veggie-garden'
     OR i.external_url IN ('/games/career/veggie-garden/', '/games/career/veggie-garden/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'veggie-garden', false) DESC,
           COALESCE(i.external_url = '/games/career/veggie-garden/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 10. bone-muscle-quest (health) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'สุขศึกษา [TTS] — กระดูก–กล้ามเนื้อควิซ — Bone Muscle Quest',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset playful)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงโจทย์ภาษาไทย (TTS) พร้อมหยุดเสียงพูดสะอาดเมื่อรีเซ็ตหรือสลับแท็บ และปรับภาพปก safe-top 1280x720',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (health/bone-muscle-quest): Core v2, Audio v2 (playful), TTS, KampaiVersus 3-mode, Quality Contract v2 at /games/health/bone-muscle-quest.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'bone-muscle-quest'
     OR i.external_url = '/games/health/bone-muscle-quest.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'bone-muscle-quest', false) DESC,
           COALESCE(i.external_url = '/games/health/bone-muscle-quest.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 11. first-aid-rush (health) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'สุขศึกษา [TTS] — ปฐมพยาบาลด่วน — First Aid Rush',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset calm)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงสถานการณ์ภาษาไทย (TTS) พร้อมหยุดเสียงพูดสะอาดเมื่อรีเซ็ตหรือสลับแท็บ และปรับภาพปก safe-top 1280x720',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (health/first-aid-rush): Core v2, Audio v2 (calm), TTS, KampaiVersus 3-mode, Quality Contract v2 at /games/health/first-aid-rush.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'first-aid-rush'
     OR i.external_url = '/games/health/first-aid-rush.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'first-aid-rush', false) DESC,
           COALESCE(i.external_url = '/games/health/first-aid-rush.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 12. handwash-order (health) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'สุขศึกษา [TTS] — ล้างมือ 7 ขั้น — Handwash Order',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset playful)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงภาษาไทย (TTS) พร้อมหยุดเสียงพูดสะอาดเมื่อรีเซ็ตหรือสลับแท็บ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (health/handwash-order): Core v2, Audio v2 (playful), TTS, KampaiVersus 3-mode, Quality Contract v2 at /games/health/handwash-order.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'handwash-order'
     OR i.external_url = '/games/health/handwash-order.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'handwash-order', false) DESC,
           COALESCE(i.external_url = '/games/health/handwash-order.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 13. plate-builder (health) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'สุขศึกษา [TTS] — จัดจานสุขภาพ — Healthy Plate',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset warm)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงภาษาไทย (TTS) พร้อมหยุดเสียงพูดสะอาดเมื่อรีเซ็ตหรือสลับแท็บ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (health/plate-builder): Core v2, Audio v2 (warm), TTS, KampaiVersus 3-mode, Quality Contract v2 at /games/health/plate-builder.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'plate-builder'
     OR i.external_url = '/games/health/plate-builder.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'plate-builder', false) DESC,
           COALESCE(i.external_url = '/games/health/plate-builder.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 14. pixel-forest-explorer (general) [RPG]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ทั่วไป [RPG] — ฮีโร่จิ๋วผจญป่า — Pixel Forest Explorer',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice pooled particle pool 180 + feedback, KAMPAI.sound Audio v2 และ BGM preset calm)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'คงระบบ Action RPG 4 บท อาชีพ สกิล คราฟ ตีบวก รูน ดันเจี้ยน คู่หู และ KAMPAI.rpg.save cloud save schema เดิมครบถ้วน (จาก docs 6.0.1)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (general/pixel-forest-explorer): Core v2, Audio v2 (calm), KampaiVersus 3-mode, Quality Contract v2, preserved prior 6.0.1 RPG campaign/save at /games/general/pixel-forest-explorer/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'pixel-forest-explorer'
     OR i.external_url IN ('/games/general/pixel-forest-explorer/', '/games/general/pixel-forest-explorer/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'pixel-forest-explorer', false) DESC,
           COALESCE(i.external_url = '/games/general/pixel-forest-explorer/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 15. ar-zone-quiz (demo) [AR, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'สาธิต [AR, TTS] — AR Zone Quiz — ยืนเลือกคำตอบ',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset cheerful)',
           'อัปเกรดจากเล่นเดี่ยวเป็น KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐาน (KampaiAR) พร้อมคืนกล้อง/track สะอาด โหมดแตะ/เมาส์สำรอง และเสียงอ่านออกเสียงโจทย์ภาษาไทย (TTS)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6D (demo/ar-zone-quiz): Core v2, Audio v2 (cheerful), TTS, AR (KampaiAR), KampaiVersus 3-mode, Quality Contract v2 at /games/demo/ar-zone-quiz/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'ar-zone-quiz'
     OR i.external_url IN ('/games/demo/ar-zone-quiz/', '/games/demo/ar-zone-quiz/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'ar-zone-quiz', false) DESC,
           COALESCE(i.external_url = '/games/demo/ar-zone-quiz/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

END $$;
