-- 627_phase6b_thai_english_v2.sql
-- Phase 6 Wave 6B: upgrade metadata and public.game_docs to v2.0.0 for all 46
-- eligible Tier C English (12) and Thai (34) games.
-- Strictly idempotent and additive; conditionally fills missing thumbnail_url only
-- for the 5 games with new 1280x720 SVG covers (existing valid covers stay untouched).
-- Local SQL migration file ONLY: never touches schema, publishing flags, or student sessions.
-- Remote Supabase apply deferred until user sign-off.

DO $$
DECLARE
  v_staff_id UUID;
BEGIN
  SELECT id INTO v_staff_id
  FROM public.staff
  WHERE staff_type = 'teaching'
  ORDER BY created_at LIMIT 1;

  -- 1. english-ar-quiz (english) [AR, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [AR, TTS] — English AR Quiz — ยืนเลือกคำตอบ ป.4 (kampai)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐาน (KampaiAR/KampaiHands) พร้อมคืนกล้องสะอาด และโหมดแตะ/เมาส์สำรอง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/english-ar-quiz): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/english-ar-quiz/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'english-ar-quiz'
     OR i.external_url IN ('/games/english/english-ar-quiz/', '/games/english/english-ar-quiz/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'english-ar-quiz', false) DESC,
           COALESCE(i.external_url = '/games/english/english-ar-quiz/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 2. follow-instructions-lab (english) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [TTS] — Follow Instructions Lab — ห้องทดลองทำตามคำสั่ง',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/follow-instructions-lab): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/follow-instructions-lab.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'follow-instructions-lab'
     OR i.external_url = '/games/english/follow-instructions-lab.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'follow-instructions-lab', false) DESC,
           COALESCE(i.external_url = '/games/english/follow-instructions-lab.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 3. hands-up-quiz (english) [AR, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [AR, TTS] — ยกมือตอบ — AR (kampai)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐาน (KampaiAR/KampaiHands) พร้อมคืนกล้องสะอาด และโหมดแตะ/เมาส์สำรอง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/hands-up-quiz): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/hands-up-quiz/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'hands-up-quiz'
     OR i.external_url IN ('/games/english/hands-up-quiz/', '/games/english/hands-up-quiz/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'hands-up-quiz', false) DESC,
           COALESCE(i.external_url = '/games/english/hands-up-quiz/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 4. listen-spell (english) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [TTS] — ฟังแล้วสะกด — Listen & Spell',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/listen-spell): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/listen-spell/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'listen-spell'
     OR i.external_url IN ('/games/english/listen-spell.html', '/games/english/listen-spell/', '/games/english/listen-spell/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'listen-spell', false) DESC,
           COALESCE(i.external_url = '/games/english/listen-spell/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 5. past-tense-run (english) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [TTS] — Past Tense Run — วิ่งเติมคำอดีต',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/past-tense-run): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/past-tense-run.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'past-tense-run'
     OR i.external_url = '/games/english/past-tense-run.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'past-tense-run', false) DESC,
           COALESCE(i.external_url = '/games/english/past-tense-run.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 6. phonics-pop (english) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [TTS] — 🗣️ Phonics Pop — เสียงพาสนุก',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/phonics-pop): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/phonics-pop/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'phonics-pop'
     OR i.external_url IN ('/games/english/phonics-pop/', '/games/english/phonics-pop/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'phonics-pop', false) DESC,
           COALESCE(i.external_url = '/games/english/phonics-pop/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 7. reading-quest (english) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [TTS] — 📖 Reading Quest — อ่านผจญภัย',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/reading-quest): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/reading-quest/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'reading-quest'
     OR i.external_url IN ('/games/english/reading-quest/', '/games/english/reading-quest/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'reading-quest', false) DESC,
           COALESCE(i.external_url = '/games/english/reading-quest/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 8. room-3d (english) [3D, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [3D, TTS] — ห้องคำศัพท์ 3 มิติ — Room 3D (kampai)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ภาพ 3 มิติ (Three.js + Kampai3D) พร้อมล้าง resource ค้าง, clamped delta-time และ 2D fallback',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/room-3d): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/room-3d.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'room-3d'
     OR i.external_url = '/games/english/room-3d.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'room-3d', false) DESC,
           COALESCE(i.external_url = '/games/english/room-3d.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 9. sentence-builder (english) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [TTS] — 🔤 สร้างประโยค — Sentence Builder',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/sentence-builder): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/sentence-builder/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'sentence-builder'
     OR i.external_url IN ('/games/english/sentence-builder/', '/games/english/sentence-builder/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'sentence-builder', false) DESC,
           COALESCE(i.external_url = '/games/english/sentence-builder/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 10. snake-3d (english) [3D, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [3D, TTS] — งูกินคำศัพท์ 3 มิติ (Spelling Snake 3D)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ภาพ 3 มิติ (Three.js + Kampai3D) พร้อมล้าง resource ค้าง, clamped delta-time และ 2D fallback',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/snake-3d): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/snake-3d/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'snake-3d'
     OR i.external_url IN ('/games/english/snake-3d/', '/games/english/snake-3d/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'snake-3d', false) DESC,
           COALESCE(i.external_url = '/games/english/snake-3d/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 11. vocab-move (english) [AR, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [AR, TTS] — เดินตอบศัพท์ — Vocab Move',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐาน (KampaiAR/KampaiHands) พร้อมคืนกล้องสะอาด และโหมดแตะ/เมาส์สำรอง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/vocab-move): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/vocab-move.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'vocab-move'
     OR i.external_url = '/games/english/vocab-move.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'vocab-move', false) DESC,
           COALESCE(i.external_url = '/games/english/vocab-move.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 12. voxel-quiz-adventure (english) [3D, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาอังกฤษ [3D, TTS] — Voxel Quiz Adventure — ผจญภัยตอบคำถามภาษาอังกฤษ',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ภาพ 3 มิติ (Three.js + Kampai3D) พร้อมล้าง resource ค้าง, clamped delta-time และ 2D fallback',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (english/voxel-quiz-adventure): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/english/voxel-quiz-adventure/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'voxel-quiz-adventure'
     OR i.external_url IN ('/games/english/voxel-quiz-adventure/', '/games/english/voxel-quiz-adventure/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'voxel-quiz-adventure', false) DESC,
           COALESCE(i.external_url = '/games/english/voxel-quiz-adventure/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 13. ai-hand-gesture-game (thai) [AR, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [AR, TTS] — AI Hand Gesture Game: อัจฉริยะสองภาษา',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐาน (KampaiAR/KampaiHands) พร้อมคืนกล้องสะอาด และโหมดแตะ/เมาส์สำรอง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/ai-hand-gesture-game): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/ai-hand-gesture-game.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'ai-hand-gesture-game'
     OR i.external_url = '/games/thai/ai-hand-gesture-game.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'ai-hand-gesture-game', false) DESC,
           COALESCE(i.external_url = '/games/thai/ai-hand-gesture-game.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 14. archery-verb (thai) [AR, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [AR, TTS] — 🏹 AR ยิงธนูสู้คำกริยา',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐาน (KampaiAR/KampaiHands) พร้อมคืนกล้องสะอาด และโหมดแตะ/เมาส์สำรอง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/archery-verb): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/archery-verb/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'archery-verb'
     OR i.external_url IN ('/games/thai/archery-verb/', '/games/thai/archery-verb/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'archery-verb', false) DESC,
           COALESCE(i.external_url = '/games/thai/archery-verb/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 15. attack-on-noun (thai) [3D, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [3D, TTS] — ผู้พิทักษ์ลักษณะนาม: ปะทะ 3 ขุนพลไททัน',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ภาพ 3 มิติ (Three.js + Kampai3D burst/clearGroup/updateJuice) พร้อมล้าง resource ค้าง, clamped delta-time และข้อความแจ้งโหมดสำรองเมื่ออุปกรณ์ไม่รองรับ WebGL',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/attack-on-noun): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/attack-on-noun/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'attack-on-noun'
     OR i.external_url IN ('/games/thai/attack-on-noun.html', '/games/thai/attack-on-noun/', '/games/thai/attack-on-noun/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'attack-on-noun', false) DESC,
           COALESCE(i.external_url = '/games/thai/attack-on-noun/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 16. balloon-burst (thai) [AR, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [AR, TTS] — Balloon Burst: คำประวิสรรชนีย์ Challenge',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐาน (KampaiAR/KampaiHands) พร้อมคืนกล้องสะอาด และโหมดแตะ/เมาส์สำรอง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/balloon-burst): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/balloon-burst/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'balloon-burst'
     OR i.external_url IN ('/games/thai/balloon-burst/', '/games/thai/balloon-burst/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'balloon-burst', false) DESC,
           COALESCE(i.external_url = '/games/thai/balloon-burst/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 17. balloon-fighter (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — Balloon Fighter – Ultimate Edition',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/balloon-fighter): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/balloon-fighter/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'balloon-fighter'
     OR i.external_url IN ('/games/thai/balloon-fighter/', '/games/thai/balloon-fighter/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'balloon-fighter', false) DESC,
           COALESCE(i.external_url = '/games/thai/balloon-fighter/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 18. battle-city (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — รถถังหาศัพท์ Battle City',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/battle-city): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/battle-city/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'battle-city'
     OR i.external_url IN ('/games/thai/battle-city/', '/games/thai/battle-city/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'battle-city', false) DESC,
           COALESCE(i.external_url = '/games/thai/battle-city/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 19. fact-opinion-duel (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — ข้อเท็จจริง vs ความคิดเห็น',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/fact-opinion-duel): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/fact-opinion-duel.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'fact-opinion-duel'
     OR i.external_url = '/games/thai/fact-opinion-duel.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'fact-opinion-duel', false) DESC,
           COALESCE(i.external_url = '/games/thai/fact-opinion-duel.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 20. fishing (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — 🎣 ตกปลามาตราตัวสะกด',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/fishing): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/fishing/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'fishing'
     OR i.external_url IN ('/games/thai/fishing.html', '/games/thai/fishing/', '/games/thai/fishing/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'fishing', false) DESC,
           COALESCE(i.external_url = '/games/thai/fishing/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 21. flappy-bird (thai) [TTS]
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/thai/flappy-bird-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'flappy-bird'
       OR i.external_url = '/games/thai/flappy-bird.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'flappy-bird', false) DESC,
             COALESCE(i.external_url = '/games/thai/flappy-bird.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/thai/flappy-bird-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — Flappy Bird มาตราตัวสะกด — บ้านคำไผ่',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/flappy-bird): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/flappy-bird.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'flappy-bird'
     OR i.external_url = '/games/thai/flappy-bird.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'flappy-bird', false) DESC,
           COALESCE(i.external_url = '/games/thai/flappy-bird.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 22. kingdom (thai) [React, TTS]
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/thai/kingdom-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'kingdom'
       OR i.external_url = '/games/thai/kingdom.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'kingdom', false) DESC,
             COALESCE(i.external_url = '/games/thai/kingdom.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/thai/kingdom-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [React, TTS] — Kingdom Duel: ศึกจอมปราชญ์กับบิ๊กกี้',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'React/Babel UI ปลอดภัยจาก global shadow พร้อม overlay และปุ่มควบคุมแยกนอก #root',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/kingdom): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/kingdom.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'kingdom'
     OR i.external_url = '/games/thai/kingdom.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'kingdom', false) DESC,
           COALESCE(i.external_url = '/games/thai/kingdom.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 23. nitro-arena (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — Nitro Arena – งูล่ามาตราตัวสะกด',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/nitro-arena): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/nitro-arena.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'nitro-arena'
     OR i.external_url = '/games/thai/nitro-arena.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'nitro-arena', false) DESC,
           COALESCE(i.external_url = '/games/thai/nitro-arena.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 24. ppp (thai) [TTS]
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/thai/ppp-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'ppp'
       OR i.external_url = '/games/thai/ppp.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'ppp', false) DESC,
             COALESCE(i.external_url = '/games/thai/ppp.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/thai/ppp-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — นักตกปลาล่ามาตรา V11.6 - Adaptive Difficulty',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/ppp): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/ppp.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'ppp'
     OR i.external_url = '/games/thai/ppp.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'ppp', false) DESC,
           COALESCE(i.external_url = '/games/thai/ppp.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 25. reading-game (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — ผจญภัยอ่านสนุก',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/reading-game): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/reading-game/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'reading-game'
     OR i.external_url IN ('/games/thai/reading-game/', '/games/thai/reading-game/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'reading-game', false) DESC,
           COALESCE(i.external_url = '/games/thai/reading-game/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 26. sentence-craft (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — 📝 แต่งประโยค — Sentence Craft',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/sentence-craft): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/sentence-craft/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'sentence-craft'
     OR i.external_url IN ('/games/thai/sentence-craft/', '/games/thai/sentence-craft/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'sentence-craft', false) DESC,
           COALESCE(i.external_url = '/games/thai/sentence-craft/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 27. sonnum (thai) [TTS]
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/thai/sonnum-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'sonnum'
       OR i.external_url = '/games/thai/sonnum.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'sonnum', false) DESC,
             COALESCE(i.external_url = '/games/thai/sonnum.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/thai/sonnum-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — วงล้อซ่อนหา มหาสนุก "อักษรนำ" (AI Edition)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/sonnum): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/sonnum.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'sonnum'
     OR i.external_url = '/games/thai/sonnum.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'sonnum', false) DESC,
           COALESCE(i.external_url = '/games/thai/sonnum.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 28. spelling-moto (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — มอไซต์จอมลุยมาตรา (Spelling Moto Master)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/spelling-moto): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/spelling-moto.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug IN ('spelling-moto', 'thai-spelling-moto')
     OR i.external_url = '/games/thai/spelling-moto.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-spelling-moto', false) DESC,
           COALESCE(i.external_url = '/games/thai/spelling-moto.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 29. thai-edu-rpg (thai)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย — ภารกิจกอบกู้อาณาจักร v3',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-edu-rpg): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-edu-rpg.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-edu-rpg'
     OR i.external_url = '/games/thai/thai-edu-rpg.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-edu-rpg', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-edu-rpg.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 30. thai-grammar-hub (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — คลังไวยากรณ์ไทย ป.4–ป.5 (Thai Grammar Learning Studio) — โรงเรียนบ้านคำไผ่',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-grammar-hub): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-grammar-hub/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-grammar-hub'
     OR i.external_url IN ('/games/thai/thai-grammar-hub/', '/games/thai/thai-grammar-hub/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-grammar-hub', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-grammar-hub/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 31. thai-literature-hub (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — 📐 คลังวรรณคดีวรรณกรรม ป.4-5 — ชนิดและหน้าที่ของคำ',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-literature-hub): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-literature-hub/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-literature-hub'
     OR i.external_url IN ('/games/thai/thai-literature-hub/', '/games/thai/thai-literature-hub/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-literature-hub', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-literature-hub/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 32. thai-poetry-hub (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — 📜 คลังบทร้อยกรองและร้อยแก้ว ป.4-5 — บทกวี คำขวัญ สัมผัส ฉันทลักษณ์',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-poetry-hub): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-poetry-hub/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-poetry-hub'
     OR i.external_url IN ('/games/thai/thai-poetry-hub/', '/games/thai/thai-poetry-hub/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-poetry-hub', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-poetry-hub/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 33. thai-punctuation-hub (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — คลังเครื่องหมายวรรคตอนไทย ป.3–ป.5 (Thai Punctuation Studio) — โรงเรียนบ้านคำไผ่',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-punctuation-hub): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-punctuation-hub/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-punctuation-hub'
     OR i.external_url IN ('/games/thai/thai-punctuation-hub/', '/games/thai/thai-punctuation-hub/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-punctuation-hub', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-punctuation-hub/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 34. thai-reading-hub (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — คลังอ่านจับใจความ ป.4–ป.5 (Thai Reading Comprehension Studio) — โรงเรียนบ้านคำไผ่',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-reading-hub): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-reading-hub/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-reading-hub'
     OR i.external_url IN ('/games/thai/thai-reading-hub/', '/games/thai/thai-reading-hub/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-reading-hub', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-reading-hub/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 35. thai-sara-run (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — เกมภาษาไทย: ตะลุยด่านสระพาสนุก ป.1-6',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-sara-run): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-sara-run.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-sara-run'
     OR i.external_url = '/games/thai/thai-sara-run.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-sara-run', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-sara-run.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 36. thai-script-hub (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — 🔤 คลังอักษรไทย ป.1-4 — ไตรยางศ์ & อักษร 3 หมู่',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-script-hub): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-script-hub/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-script-hub'
     OR i.external_url IN ('/games/thai/thai-script-hub/', '/games/thai/thai-script-hub/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-script-hub', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-script-hub/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 37. thai-sentence-hub (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — 📐 คลังประโยคไทย ป.4-5 — ชนิดและหน้าที่ของคำ',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-sentence-hub): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-sentence-hub/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-sentence-hub'
     OR i.external_url IN ('/games/thai/thai-sentence-hub/', '/games/thai/thai-sentence-hub/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-sentence-hub', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-sentence-hub/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 38. thai-spelling (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — มาตราตัวสะกด ✨ v4 - เกมภาษาไทย ป.5',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-spelling): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-spelling.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-spelling'
     OR i.external_url = '/games/thai/thai-spelling.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-spelling', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-spelling.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 39. thai-story (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — 📚 นิทานโต้ตอบ — Interactive Thai Story',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-story): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-story/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-story'
     OR i.external_url IN ('/games/thai/thai-story/', '/games/thai/thai-story/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-story', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-story/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 40. thai-vocab-arena (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — ลานประลองคำศัพท์ภาษาไทย',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-vocab-arena): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-vocab-arena/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-vocab-arena'
     OR i.external_url IN ('/games/thai/thai-vocab-arena/', '/games/thai/thai-vocab-arena/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-vocab-arena', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-vocab-arena/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 41. thai-vocab-hub (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — 🇹🇭 คลังคำศัพท์ภาษาไทย ป.4-6 (Thai Vocab Hub)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-vocab-hub): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-vocab-hub/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-vocab-hub'
     OR i.external_url IN ('/games/thai/thai-vocab-hub/', '/games/thai/thai-vocab-hub/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-vocab-hub', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-vocab-hub/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 42. thai-writing-hub (thai) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [TTS] — คลังแต่งข้อความ ป.4-5 — ภาษาไทย',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/thai-writing-hub): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/thai-writing-hub/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'thai-writing-hub'
     OR i.external_url IN ('/games/thai/thai-writing-hub/', '/games/thai/thai-writing-hub/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'thai-writing-hub', false) DESC,
           COALESCE(i.external_url = '/games/thai/thai-writing-hub/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 43. tug-of-war (thai) [AR, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [AR, TTS] — Tug-of-War Spelling: ศึกชักเย่อคำศัพท์',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐาน (KampaiAR/KampaiHands) พร้อมคืนกล้องสะอาด และโหมดแตะ/เมาส์สำรอง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/tug-of-war): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/tug-of-war.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'tug-of-war'
     OR i.external_url = '/games/thai/tug-of-war.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'tug-of-war', false) DESC,
           COALESCE(i.external_url = '/games/thai/tug-of-war.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 44. wipod (thai) [React, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [React, TTS] — คำไวพจน์มหาสนุก - Board Game',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'React/Babel UI ปลอดภัยจาก global shadow พร้อม overlay และปุ่มควบคุมแยกนอก #root',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/wipod): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/wipod.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'wipod'
     OR i.external_url = '/games/thai/wipod.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'wipod', false) DESC,
           COALESCE(i.external_url = '/games/thai/wipod.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 45. wizard-thai (thai) [React, TTS]
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/thai/wizard-thai-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'wizard-thai'
       OR i.external_url = '/games/thai/wizard-thai.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'wizard-thai', false) DESC,
             COALESCE(i.external_url = '/games/thai/wizard-thai.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/thai/wizard-thai-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [React, TTS] — ศึกจอมเวทแห่งภาษา',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'React/Babel UI ปลอดภัยจาก global shadow พร้อม overlay และปุ่มควบคุมแยกนอก #root',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/wizard-thai): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/wizard-thai.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'wizard-thai'
     OR i.external_url = '/games/thai/wizard-thai.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'wizard-thai', false) DESC,
           COALESCE(i.external_url = '/games/thai/wizard-thai.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 46. word-ninja-noun (thai) [AR, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'ภาษาไทย [AR, TTS] — ตัดคำนามนินจา',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์/ประโยค (TTS) พร้อมระบบลดเสียง BGM อัตโนมัติ (auto-ducking)',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐาน (KampaiAR/KampaiHands) พร้อมคืนกล้องสะอาด และโหมดแตะ/เมาส์สำรอง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6B (thai/word-ninja-noun): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/thai/word-ninja-noun/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'word-ninja-noun'
     OR i.external_url IN ('/games/thai/word-ninja-noun/', '/games/thai/word-ninja-noun/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'word-ninja-noun', false) DESC,
           COALESCE(i.external_url = '/games/thai/word-ninja-noun/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

END $$;
