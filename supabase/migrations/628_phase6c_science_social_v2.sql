-- 628_phase6c_science_social_v2.sql
-- Phase 6 Wave 6C: upgrade metadata and public.game_docs to v2.0.0 for all 17
-- eligible Tier C Science (13) and Social (4) games.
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

  -- 1. animal-feast (science)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ — Animal Feast (ยอดนักป้อนอาหารสัตว์)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/animal-feast): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/animal-feast/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'animal-feast'
     OR i.external_url IN ('/games/science/animal-feast/', '/games/science/animal-feast/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'animal-feast', false) DESC,
           COALESCE(i.external_url = '/games/science/animal-feast/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 2. animal-habitat-3d (science) [3D]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ [3D] — เกาะหรรษา คัดแยกสัตว์ 3 มิติ (Animal Habitat Classifier 3D)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ภาพ 3 มิติ (Three.js + Kampai3D burst/clearGroup/updateJuice) พร้อมล้าง resource ค้าง, clamped delta-time และ 2D fallback',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/animal-habitat-3d): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/animal-habitat-3d/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'animal-habitat-3d'
     OR i.external_url IN ('/games/science/animal-habitat-3d/', '/games/science/animal-habitat-3d/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'animal-habitat-3d', false) DESC,
           COALESCE(i.external_url = '/games/science/animal-habitat-3d/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 3. blocky-safari (science) [3D, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ [3D, TTS] — Blocky Safari: สุดยอดนักสำรวจ',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงภาษาไทย (TTS) พร้อมหยุดเสียงพูดสะอาดเมื่อรีเซ็ตหรือสลับแท็บ',
           'ภาพ 3 มิติ (Three.js + Kampai3D burst/clearGroup/updateJuice) พร้อมล้าง resource ค้าง, clamped delta-time และ WebGL guard',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/blocky-safari): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/blocky-safari/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'blocky-safari'
     OR i.external_url IN ('/games/science/blocky-safari/', '/games/science/blocky-safari/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'blocky-safari', false) DESC,
           COALESCE(i.external_url = '/games/science/blocky-safari/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 4. circuit-builder (science)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ — ต่อวงจรไฟฟ้า — Circuit Builder',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/circuit-builder): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/circuit-builder.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'circuit-builder'
     OR i.external_url = '/games/science/circuit-builder.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'circuit-builder', false) DESC,
           COALESCE(i.external_url = '/games/science/circuit-builder.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 5. digestive-ar (science) [AR]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ [AR] — Digestive System AR Explorer (ระบบย่อยอาหารมหัศจรรย์)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐาน (KampaiHands) พร้อมคืนกล้องสะอาดและโหมดแตะ/เมาส์สำรอง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/digestive-ar): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/digestive-ar/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'digestive-ar'
     OR i.external_url IN ('/games/science/digestive-ar/', '/games/science/digestive-ar/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'digestive-ar', false) DESC,
           COALESCE(i.external_url = '/games/science/digestive-ar/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 6. food-chain (science)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ — ห่วงโซ่อาหาร — Food Chain',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/food-chain): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/food-chain.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'food-chain'
     OR i.external_url = '/games/science/food-chain.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'food-chain', false) DESC,
           COALESCE(i.external_url = '/games/science/food-chain.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 7. genetic-quest (science) [Phaser]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ [Phaser] — Genetic Treasure Quest (ล่าสมบัติพันธุศาสตร์)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'เอนจิน Phaser 3 แบบ local vendor (/games/vendor/phaser.min.js) ไม่อิง CDN ภายนอก',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/genetic-quest): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/genetic-quest/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'genetic-quest'
     OR i.external_url IN ('/games/science/genetic-quest/', '/games/science/genetic-quest/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'genetic-quest', false) DESC,
           COALESCE(i.external_url = '/games/science/genetic-quest/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 8. light-sort (science)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ — แสงผ่านได้ไหม? — Light Sort',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/light-sort): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/light-sort.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'light-sort'
     OR i.external_url = '/games/science/light-sort.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'light-sort', false) DESC,
           COALESCE(i.external_url = '/games/science/light-sort.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 9. maglev-rush (science)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ — Maglev Rush (รถไฟแม่เหล็กหรรษา)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/maglev-rush): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/maglev-rush/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'maglev-rush'
     OR i.external_url IN ('/games/science/maglev-rush/', '/games/science/maglev-rush/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'maglev-rush', false) DESC,
           COALESCE(i.external_url = '/games/science/maglev-rush/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 10. moon-phases-race (science) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ [TTS] — แข่งเฟสดวงจันทร์ — Moon Phases Race',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงโจทย์ภาษาไทย (TTS) พร้อมหยุดเสียงพูดสะอาดเมื่อรีเซ็ตหรือสลับแท็บ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/moon-phases-race): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/moon-phases-race.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'moon-phases-race'
     OR i.external_url = '/games/science/moon-phases-race.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'moon-phases-race', false) DESC,
           COALESCE(i.external_url = '/games/science/moon-phases-race.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 11. sci-lab-defender (science) [AR, TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ [AR, TTS] — Sci-Lab Defender (AR วันวิทย์)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำอธิบายภาษาไทย (TTS) พร้อมหยุดเสียงพูดสะอาดเมื่อรีเซ็ตหรือสลับแท็บ',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐาน (KampaiHands) พร้อมคืนกล้องสะอาดและโหมดแตะ/เมาส์สำรอง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/sci-lab-defender): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/sci-lab-defender/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'sci-lab-defender'
     OR i.external_url IN ('/games/science/sci-lab-defender/', '/games/science/sci-lab-defender/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'sci-lab-defender', false) DESC,
           COALESCE(i.external_url = '/games/science/sci-lab-defender/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 12. sci-sort (science) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ [TTS] — จำแนกวิทย์ — Science Sort',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำศัพท์ภาษาไทย (TTS) พร้อมหยุดเสียงพูดสะอาดเมื่อรีเซ็ตหรือสลับแท็บ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/sci-sort): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/sci-sort.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'sci-sort'
     OR i.external_url = '/games/science/sci-sort.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'sci-sort', false) DESC,
           COALESCE(i.external_url = '/games/science/sci-sort.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 13. sink-float (science)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'วิทยาศาสตร์ — จม หรือ ลอย? — Sink or Float',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (science/sink-float): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/science/sink-float/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'sink-float'
     OR i.external_url IN ('/games/science/sink-float/', '/games/science/sink-float/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'sink-float', false) DESC,
           COALESCE(i.external_url = '/games/science/sink-float/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 14. globe-3d (social) [3D]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'สังคมศึกษา [3D] — ลูกโลก 3 มิติ — Globe 3D',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ภาพ 3 มิติ (Three.js + Kampai3D burst/clearGroup/updateJuice) พร้อมล้าง resource ค้าง, clamped delta-time และ 2D canvas fallback',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (social/globe-3d): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/social/globe-3d.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'globe-3d'
     OR i.external_url = '/games/social/globe-3d.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'globe-3d', false) DESC,
           COALESCE(i.external_url = '/games/social/globe-3d.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 15. good-citizen (social) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'สังคมศึกษา [TTS] — พลเมืองดี — Good Citizen',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงสถานการณ์ภาษาไทย (TTS) พร้อมหยุดเสียงพูดสะอาดเมื่อรีเซ็ตหรือสลับแท็บ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (social/good-citizen): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/social/good-citizen.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'good-citizen'
     OR i.external_url = '/games/social/good-citizen.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'good-citizen', false) DESC,
           COALESCE(i.external_url = '/games/social/good-citizen.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 16. social-quiz (social) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'สังคมศึกษา [TTS] — สังคมรอบรู้ — Social Quiz',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงคำถามภาษาไทย (TTS) พร้อมหยุดเสียงพูดสะอาดเมื่อรีเซ็ตหรือสลับแท็บ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (social/social-quiz): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/social/social-quiz.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'social-quiz'
     OR i.external_url = '/games/social/social-quiz.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'social-quiz', false) DESC,
           COALESCE(i.external_url = '/games/social/social-quiz.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 17. sufficiency-sim (social) [TTS]
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'สังคมศึกษา [TTS] — เศรษฐกิจพอเพียง — Sufficiency Sim',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับเสียงอ่านออกเสียงโจทย์ภาษาไทย (TTS) พร้อมหยุดเสียงพูดสะอาดเมื่อรีเซ็ตหรือสลับแท็บ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6C (social/sufficiency-sim): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/social/sufficiency-sim.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'sufficiency-sim'
     OR i.external_url = '/games/social/sufficiency-sim.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'sufficiency-sim', false) DESC,
           COALESCE(i.external_url = '/games/social/sufficiency-sim.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

END $$;
