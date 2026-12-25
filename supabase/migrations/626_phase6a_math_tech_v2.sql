-- 626_phase6a_math_tech_v2.sql
-- Phase 6 Wave 6A: upgrade metadata and public.game_docs to v2.0.0 for all 47
-- eligible Tier C Math (35) and Tech (12) games.
-- Strictly idempotent and additive; conditionally fills missing thumbnail_url only
-- for the 8 games with new 1280x720 SVG covers (existing valid covers stay untouched).
-- Zero DELETE, DROP, TRUNCATE, game_sessions, or is_published mutations.
-- Remote Supabase apply deferred until user sign-off (local SQL migration file ONLY).

DO $$
DECLARE
  v_staff_id UUID;
BEGIN
  SELECT id INTO v_staff_id
  FROM public.staff
  WHERE staff_type = 'teaching'
  ORDER BY created_at LIMIT 1;

  -- 1. block-3d (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [3D] — บล็อก 3 มิติ — Block 3D',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ภาพ 3 มิติ (Three.js pinned version) พร้อมกำจัด resource ค้างและ clamped delta-time',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/block-3d): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/block-3d.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'block-3d'
     OR i.external_url = '/games/math/block-3d.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'block-3d', false) DESC,
           COALESCE(i.external_url = '/games/math/block-3d.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 2. catch-numbers (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [AR, Mastery] — Catch Numbers — รับตัวเลข AR (คณิตศาสตร์)',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐานพร้อมคืนกล้องสะอาด และโหมดแตะหน้าจอสำหรับเครื่องไม่มีกล้อง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/catch-numbers): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/catch-numbers/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'catch-numbers'
     OR i.external_url IN ('/games/math/catch-numbers/index.html', '/games/math/catch-numbers/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'catch-numbers', false) DESC,
           COALESCE(i.external_url = '/games/math/catch-numbers/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 3. clock-quest (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [Mastery] — นาฬิกาแสนสนุก — Clock Quest',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/clock-quest): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/clock-quest.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'clock-quest'
     OR i.external_url = '/games/math/clock-quest.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'clock-quest', false) DESC,
           COALESCE(i.external_url = '/games/math/clock-quest.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 4. coin-exchange (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ — 💰 Coin Exchange — แลกเหรียญทอนเงิน',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/coin-exchange): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/coin-exchange/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'coin-exchange'
     OR i.external_url IN ('/games/math/coin-exchange/index.html', '/games/math/coin-exchange/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'coin-exchange', false) DESC,
           COALESCE(i.external_url = '/games/math/coin-exchange/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 5. coord-3d (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [3D] — พิกัด 3 มิติ — Coord 3D',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ภาพ 3 มิติ (Three.js pinned version) พร้อมกำจัด resource ค้างและ clamped delta-time',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/coord-3d): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/coord-3d.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'coord-3d'
     OR i.external_url = '/games/math/coord-3d.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'coord-3d', false) DESC,
           COALESCE(i.external_url = '/games/math/coord-3d.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 6. detective (math, RET)
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/math/detective-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'detective'
       OR i.external_url = '/games/math/detective.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'detective', false) DESC,
             COALESCE(i.external_url = '/games/math/detective.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/math/detective-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ — นักสืบโจทย์ปัญหา',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/detective): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/detective.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'detective'
     OR i.external_url = '/games/math/detective.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'detective', false) DESC,
           COALESCE(i.external_url = '/games/math/detective.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 7. divide-by-2 (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [Mastery] — หารเร็วในใจ — Divide by 2',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/divide-by-2): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/divide-by-2/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'divide-by-2'
     OR i.external_url IN ('/games/math/divide-by-2/index.html', '/games/math/divide-by-2/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'divide-by-2', false) DESC,
           COALESCE(i.external_url = '/games/math/divide-by-2/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 8. farm-adventure (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ — Farm Adventure ภารกิจวัดความยาวในฟาร์มมหาสนุก',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/farm-adventure): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/farm-adventure/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'farm-adventure'
     OR i.external_url IN ('/games/math/farm-adventure/index.html', '/games/math/farm-adventure/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'farm-adventure', false) DESC,
           COALESCE(i.external_url = '/games/math/farm-adventure/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 9. fraction-adventure (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [AR] — 🍕 ผจญภัยเศษส่วน ป.4 — Fraction Adventure',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐานพร้อมคืนกล้องสะอาด และโหมดแตะหน้าจอสำหรับเครื่องไม่มีกล้อง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/fraction-adventure): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/fraction-adventure.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'fraction-adventure'
     OR i.external_url = '/games/math/fraction-adventure.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'fraction-adventure', false) DESC,
           COALESCE(i.external_url = '/games/math/fraction-adventure.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 10. fraction-garden-ar (math, ENG)
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/math/fraction-garden-ar-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'fraction-garden-ar'
       OR i.external_url = '/games/math/fraction-garden-ar.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'fraction-garden-ar', false) DESC,
             COALESCE(i.external_url = '/games/math/fraction-garden-ar.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/math/fraction-garden-ar-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [AR, Mastery] — Fraction Garden : AR Motion Arena - เปรียบเทียบเศษส่วนด้วยร่างกาย',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐานพร้อมคืนกล้องสะอาด และโหมดแตะหน้าจอสำหรับเครื่องไม่มีกล้อง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/fraction-garden-ar): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/fraction-garden-ar.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'fraction-garden-ar'
     OR i.external_url = '/games/math/fraction-garden-ar.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'fraction-garden-ar', false) DESC,
           COALESCE(i.external_url = '/games/math/fraction-garden-ar.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 11. fraction-tank (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [Mastery] — Fraction Tank: ศึกรถถังพิชิตน่านฟ้าเศษส่วน',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/fraction-tank): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/fraction-tank/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'fraction-tank'
     OR i.external_url IN ('/games/math/fraction-tank/index.html', '/games/math/fraction-tank/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'fraction-tank', false) DESC,
           COALESCE(i.external_url = '/games/math/fraction-tank/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 12. jump-even-odd (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [AR, Mastery] — กระโดดเลขคู่-คี่ — AR',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐานพร้อมคืนกล้องสะอาด และโหมดแตะหน้าจอสำหรับเครื่องไม่มีกล้อง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/jump-even-odd): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/jump-even-odd/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'jump-even-odd'
     OR i.external_url IN ('/games/math/jump-even-odd/index.html', '/games/math/jump-even-odd/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'jump-even-odd', false) DESC,
           COALESCE(i.external_url = '/games/math/jump-even-odd/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 13. laser-reflect (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ — Laser Reflect — พิกัดวิถีสะท้อนเลเซอร์',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/laser-reflect): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/laser-reflect/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'laser-reflect'
     OR i.external_url IN ('/games/math/laser-reflect/index.html', '/games/math/laser-reflect/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'laser-reflect', false) DESC,
           COALESCE(i.external_url = '/games/math/laser-reflect/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 14. mario-math-run (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [Mastery] — Mario Math Run — มาริโอ้ลุยโจทย์คณิต',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/mario-math-run): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/mario-math-run/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'mario-math-run'
     OR i.external_url IN ('/games/math/mario-math-run/index.html', '/games/math/mario-math-run/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'mario-math-run', false) DESC,
           COALESCE(i.external_url = '/games/math/mario-math-run/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 15. math-blaster (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [Mastery] — Super Math-Blaster: Galactic Duel',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/math-blaster): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/math-blaster/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'math-blaster'
     OR i.external_url IN ('/games/math/math-blaster/index.html', '/games/math/math-blaster/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'math-blaster', false) DESC,
           COALESCE(i.external_url = '/games/math/math-blaster/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 16. math-hand-raising (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [AR, Mastery] — เกมคณิตคิดไว ยกมือทายถูกผิด!',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐานพร้อมคืนกล้องสะอาด และโหมดแตะหน้าจอสำหรับเครื่องไม่มีกล้อง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/math-hand-raising): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/math-hand-raising/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'math-hand-raising'
     OR i.external_url IN ('/games/math/math-hand-raising/index.html', '/games/math/math-hand-raising/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'math-hand-raising', false) DESC,
           COALESCE(i.external_url = '/games/math/math-hand-raising/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 17. math-man-coop (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [Mastery] — Math-Man Co-op: ศึกวงกตคณิตศาสตร์คู่หูกู้โลก',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/math-man-coop): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/math-man-coop/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'math-man-coop'
     OR i.external_url IN ('/games/math/math-man-coop/index.html', '/games/math/math-man-coop/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'math-man-coop', false) DESC,
           COALESCE(i.external_url = '/games/math/math-man-coop/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 18. math-move-quiz (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [AR, Mastery] — ขยับตอบเลข — เอียงซ้าย/ขวาเลือกคำตอบ',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐานพร้อมคืนกล้องสะอาด และโหมดแตะหน้าจอสำหรับเครื่องไม่มีกล้อง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/math-move-quiz): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/math-move-quiz/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'math-move-quiz'
     OR i.external_url IN ('/games/math/math-move-quiz/index.html', '/games/math/math-move-quiz/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'math-move-quiz', false) DESC,
           COALESCE(i.external_url = '/games/math/math-move-quiz/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 19. math-quest-3d (math, RET)
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/math/math-quest-3d/cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'math-quest-3d'
       OR i.external_url IN ('/games/math/math-quest-3d/index.html', '/games/math/math-quest-3d/')
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'math-quest-3d', false) DESC,
             COALESCE(i.external_url = '/games/math/math-quest-3d/index.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/math/math-quest-3d/cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [3D] — Math Quest 3D — ผจญภัยล่าดาวคณิต 3 มิติ',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ภาพ 3 มิติ (Three.js pinned version) พร้อมกำจัด resource ค้างและ clamped delta-time',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/math-quest-3d): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/math-quest-3d/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'math-quest-3d'
     OR i.external_url IN ('/games/math/math-quest-3d/index.html', '/games/math/math-quest-3d/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'math-quest-3d', false) DESC,
           COALESCE(i.external_url = '/games/math/math-quest-3d/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 20. math-racer (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [Mastery] — High View Racing - AI Lane Change',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/math-racer): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/math-racer/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'math-racer'
     OR i.external_url IN ('/games/math/math-racer/index.html', '/games/math/math-racer/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'math-racer', false) DESC,
           COALESCE(i.external_url = '/games/math/math-racer/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 21. math-rally (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [Mastery] — 🏎️ รถซิ่งคณิตศาสตร์ — Math Rally',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/math-rally): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/math-rally/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug IN ('math-rally', 'multiply-rally')
     OR i.external_url IN ('/games/math/math-rally/index.html', '/games/math/math-rally/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug IN ('math-rally', 'multiply-rally'), false) DESC,
           COALESCE(i.external_url = '/games/math/math-rally/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 22. math-tank-raid (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [Mastery] — Math Tank Raid — รถถังจอมคณิต ป.3-4',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/math-tank-raid): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/math-tank-raid.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'math-tank-raid'
     OR i.external_url = '/games/math/math-tank-raid.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'math-tank-raid', false) DESC,
           COALESCE(i.external_url = '/games/math/math-tank-raid.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 23. measure-up (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ — 📏 Measure Up! — วัดและเปรียบเทียบ',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/measure-up): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/measure-up/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'measure-up'
     OR i.external_url IN ('/games/math/measure-up/index.html', '/games/math/measure-up/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'measure-up', false) DESC,
           COALESCE(i.external_url = '/games/math/measure-up/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 24. mini-farm-island (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [3D] — Mini Farm Island 🌴',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ภาพ 3 มิติ (Three.js pinned version) พร้อมกำจัด resource ค้างและ clamped delta-time',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/mini-farm-island): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/mini-farm-island/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'mini-farm-island'
     OR i.external_url IN ('/games/math/mini-farm-island/index.html', '/games/math/mini-farm-island/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'mini-farm-island', false) DESC,
           COALESCE(i.external_url = '/games/math/mini-farm-island/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 25. math-han (math, RET)
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/math/mth-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug IN ('math-han', 'mth')
       OR i.external_url = '/games/math/mth.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug IN ('math-han', 'mth'), false) DESC,
             COALESCE(i.external_url = '/games/math/mth.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/math/mth-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ — Math Journey: Long Division Masterpiece',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/math-han): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/mth.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug IN ('math-han', 'mth')
     OR i.external_url = '/games/math/mth.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug IN ('math-han', 'mth'), false) DESC,
           COALESCE(i.external_url = '/games/math/mth.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 26. multiplication-kingdom (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ — อาณาจักรคณิตคิดสนุก: ดินแดนแห่งการคูณมหัศจรรย์',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/multiplication-kingdom): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/multiplication-kingdom/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'multiplication-kingdom'
     OR i.external_url IN ('/games/math/multiplication-kingdom/index.html', '/games/math/multiplication-kingdom/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'multiplication-kingdom', false) DESC,
           COALESCE(i.external_url = '/games/math/multiplication-kingdom/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 27. multiplication-rpg (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ — คูณผู้พิทักษ์: RPG Multiplication Adventure',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/multiplication-rpg): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/multiplication-rpg/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'multiplication-rpg'
     OR i.external_url IN ('/games/math/multiplication-rpg/index.html', '/games/math/multiplication-rpg/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'multiplication-rpg', false) DESC,
           COALESCE(i.external_url = '/games/math/multiplication-rpg/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 28. multiply-burst (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [AR, Mastery] — คำนวณตาไว — Math Burst',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'รองรับกล้อง AR ผ่านเอนจินมาตรฐานพร้อมคืนกล้องสะอาด และโหมดแตะหน้าจอสำหรับเครื่องไม่มีกล้อง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/multiply-burst): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/multiply-burst/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'multiply-burst'
     OR i.external_url IN ('/games/math/multiply-burst/index.html', '/games/math/multiply-burst/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'multiply-burst', false) DESC,
           COALESCE(i.external_url = '/games/math/multiply-burst/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 29. net-3d (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [3D] — รูปคลี่ → ทรง — Net 3D',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ภาพ 3 มิติ (Three.js pinned version) พร้อมกำจัด resource ค้างและ clamped delta-time',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/net-3d): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/net-3d.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'net-3d'
     OR i.external_url = '/games/math/net-3d.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'net-3d', false) DESC,
           COALESCE(i.external_url = '/games/math/net-3d.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 30. number-line (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ — เส้นจำนวนแม่นเป้า — Number Line',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/number-line): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/number-line.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'number-line'
     OR i.external_url = '/games/math/number-line.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'number-line', false) DESC,
           COALESCE(i.external_url = '/games/math/number-line.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 31. order-it (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [Mastery] — เรียงให้ถูกลำดับ — Order It',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/order-it): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/order-it.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'order-it'
     OR i.external_url = '/games/math/order-it.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'order-it', false) DESC,
           COALESCE(i.external_url = '/games/math/order-it.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 32. pizza (math, RET)
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/math/pizza-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug IN ('pizza', 'math-pizza')
       OR i.external_url = '/games/math/pizza.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug IN ('pizza', 'math-pizza'), false) DESC,
             COALESCE(i.external_url = '/games/math/pizza.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/math/pizza-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ — Pizza เศษส่วน — บ้านคำไผ่',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/pizza): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/pizza.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug IN ('pizza', 'math-pizza')
     OR i.external_url = '/games/math/pizza.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug IN ('pizza', 'math-pizza'), false) DESC,
           COALESCE(i.external_url = '/games/math/pizza.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 33. probability-zoo-board (math, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [Mastery] — Probability Zoo Board Game',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/probability-zoo-board): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/probability-zoo-board/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'probability-zoo-board'
     OR i.external_url IN ('/games/math/probability-zoo-board/index.html', '/games/math/probability-zoo-board/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'probability-zoo-board', false) DESC,
           COALESCE(i.external_url = '/games/math/probability-zoo-board/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 34. solid-3d (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ [3D] — สำรวจทรง 3 มิติ — Solid 3D',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ภาพ 3 มิติ (Three.js pinned version) พร้อมกำจัด resource ค้างและ clamped delta-time',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/solid-3d): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/solid-3d.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'solid-3d'
     OR i.external_url = '/games/math/solid-3d.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'solid-3d', false) DESC,
           COALESCE(i.external_url = '/games/math/solid-3d.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 35. weight-adventure (math, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'คณิตศาสตร์ — ผจญภัยชั่งน้ำหนัก — Weight Adventure',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (math/weight-adventure): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/math/weight-adventure.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'weight-adventure'
     OR i.external_url = '/games/math/weight-adventure.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'weight-adventure', false) DESC,
           COALESCE(i.external_url = '/games/math/weight-adventure.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 36. binary-bits (tech, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ — ถอดรหัสเลขฐานสอง — Binary Bits',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/binary-bits): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/binary-bits.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'binary-bits'
     OR i.external_url = '/games/tech/binary-bits.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'binary-bits', false) DESC,
           COALESCE(i.external_url = '/games/tech/binary-bits.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 37. blockly (tech, RET)
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/tech/blockly-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug IN ('blockly', 'tech-blockly')
       OR i.external_url = '/games/tech/blockly.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug IN ('blockly', 'tech-blockly'), false) DESC,
             COALESCE(i.external_url = '/games/tech/blockly.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/tech/blockly-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ — Blockly Games — บ้านคำไผ่',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/blockly): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/blockly.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug IN ('blockly', 'tech-blockly')
     OR i.external_url = '/games/tech/blockly.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug IN ('blockly', 'tech-blockly'), false) DESC,
           COALESCE(i.external_url = '/games/tech/blockly.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 38. code-craft (tech, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ — Code Craft — วิศวกรโค้ดดิ้งหุ่นยนต์',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/code-craft): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/code-craft/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'code-craft'
     OR i.external_url IN ('/games/tech/code-craft/index.html', '/games/tech/code-craft/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'code-craft', false) DESC,
           COALESCE(i.external_url = '/games/tech/code-craft/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 39. cyberdrop (tech, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ [AR, Mastery] — CyberDrop: Tech Vocab Hand Tracking - เกมฝึกพิมพ์และจำศัพท์วิทยาการคำนวณ',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'รองรับกล้อง AR ตรวจจับมือพร้อมคืนกล้องสะอาด (stopCamera) และโหมดเมาส์/แตะหน้าจอสำหรับเครื่องไม่มีกล้อง',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/cyberdrop): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/cyberdrop.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'cyberdrop'
     OR i.external_url = '/games/tech/cyberdrop.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'cyberdrop', false) DESC,
           COALESCE(i.external_url = '/games/tech/cyberdrop.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 40. debug-it (tech, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ — พิชิตบั๊ก — Debug It',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/debug-it): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/debug-it.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'debug-it'
     OR i.external_url = '/games/tech/debug-it.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'debug-it', false) DESC,
           COALESCE(i.external_url = '/games/tech/debug-it.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 41. logic-gates (tech, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ — ตรรกะสวิตช์ไฟ — Logic Gates',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/logic-gates): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/logic-gates.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'logic-gates'
     OR i.external_url = '/games/tech/logic-gates.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'logic-gates', false) DESC,
           COALESCE(i.external_url = '/games/tech/logic-gates.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 42. neural-bot (tech, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ — Neural Bot: สมองกลกู้จักรวาล — AI Space Trainer',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/neural-bot): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/neural-bot/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'neural-bot'
     OR i.external_url IN ('/games/tech/neural-bot/index.html', '/games/tech/neural-bot/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'neural-bot', false) DESC,
           COALESCE(i.external_url = '/games/tech/neural-bot/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 43. online-safety (tech, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ [Mastery] — ปลอดภัยออนไลน์ — Online Safety',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/online-safety): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/online-safety.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'online-safety'
     OR i.external_url = '/games/tech/online-safety.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'online-safety', false) DESC,
           COALESCE(i.external_url = '/games/tech/online-safety.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 44. road-blitz (tech, ENG)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ [Mastery] — Road Blitz — Arcade Highway Racer',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนข้อผิดพร้อมคำอธิบายภาษาไทยและ BGM 3 องก์',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/road-blitz): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/road-blitz/index.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'road-blitz'
     OR i.external_url IN ('/games/tech/road-blitz/index.html', '/games/tech/road-blitz/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'road-blitz', false) DESC,
           COALESCE(i.external_url = '/games/tech/road-blitz/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 45. robot-path (tech, RET)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ — หุ่นยนต์ทำตามคำสั่ง — Robot Path',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/robot-path): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/robot-path.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'robot-path'
     OR i.external_url = '/games/tech/robot-path.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'robot-path', false) DESC,
           COALESCE(i.external_url = '/games/tech/robot-path.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 46. typing (tech, RET)
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/tech/typing-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug IN ('typing', 'tech-typing')
       OR i.external_url = '/games/tech/typing.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug IN ('typing', 'tech-typing'), false) DESC,
             COALESCE(i.external_url = '/games/tech/typing.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/tech/typing-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ — ฝึกพิมพ์ — บ้านคำไผ่',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/typing): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/typing.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug IN ('typing', 'tech-typing')
     OR i.external_url = '/games/tech/typing.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug IN ('typing', 'tech-typing'), false) DESC,
           COALESCE(i.external_url = '/games/tech/typing.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 47. word-shield (tech, RET)
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/tech/word-shield-cover.svg',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'word-shield'
       OR i.external_url = '/games/tech/word-shield.html'
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'word-shield', false) DESC,
             COALESCE(i.external_url = '/games/tech/word-shield.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND COALESCE(NULLIF(TRIM(thumbnail_url), ''), '') = ''
    AND thumbnail_url IS DISTINCT FROM '/games/tech/word-shield-cover.svg';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'เทคโนโลยี/วิทยาการคำนวณ — Word Shield - โล่คำศัพท์พิทักษ์โลก',
         ARRAY[
           'อัปเกรด Core v2 ครบชุด (KampaiJuice feedback, KAMPAI.sound Audio v2 และ BGM preset ตามอารมณ์เกม)',
           'ระบบ KampaiVersus 3 โหมด (เล่นเดี่ยว, Hot-seat แข่ง 2 คนเครื่องเดียว และออนไลน์) พร้อมป้องกันส่งคะแนนซ้ำ',
           'ผ่าน Quality Contract v2 (beginRound, #kampai-result, restart ไม่ reload, focus-visible, reduced-motion, ปุ่ม >= 44px)'
         ],
         'v2.0.0',
         'Phase 6 Wave 6A (tech/word-shield): Core v2, Audio v2, KampaiVersus 3-mode, Quality Contract v2 at /games/tech/word-shield.html'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'word-shield'
     OR i.external_url = '/games/tech/word-shield.html'
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'word-shield', false) DESC,
           COALESCE(i.external_url = '/games/tech/word-shield.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

END $$;
