-- 633_seed_phase5b_godot_flagships.sql
-- ============================================================================
-- LOCAL-ONLY MIGRATION — Phase 5 Wave 5B Cross-Subject Godot 4.4.1 Flagships
--   1. tech/cyber-bot-factory      (is_published = false until .pck exported)
--   2. social/siam-voyage-chronicle (is_published = false until .pck exported)
--
-- IMPORTANT: Export both .pck files with Godot 4.4.1 via scripts/export-godot-pck.mjs
-- FIRST, verify them live with verify:godot:live, and ONLY THEN update
-- is_published = true in a follow-up step.
-- ============================================================================

DO $$
DECLARE
  v_staff_id UUID;
  v_cat_games UUID;
  v_url_cyber TEXT := '/games/tech/cyber-bot-factory/index.html';
  v_url_siam TEXT := '/games/social/siam-voyage-chronicle/index.html';
BEGIN
  SELECT id INTO v_staff_id
  FROM public.staff
  WHERE name LIKE '%ณัฐพงศ์%สิงห์ชมภู%' AND staff_type = 'teaching'
  ORDER BY created_at LIMIT 1;

  IF v_staff_id IS NULL THEN
    SELECT id INTO v_staff_id
    FROM public.staff
    WHERE staff_type = 'teaching'
    ORDER BY created_at LIMIT 1;
  END IF;
  IF v_staff_id IS NULL THEN RETURN; END IF;

  SELECT id INTO v_cat_games
  FROM public.educational_hub_categories
  WHERE category_key = 'games'
  LIMIT 1;
  IF v_cat_games IS NULL THEN RETURN; END IF;

  INSERT INTO public.educational_hub_profiles (staff_id, is_hub_active)
  VALUES (v_staff_id, true)
  ON CONFLICT (staff_id) DO NOTHING;

  -- ── 1) tech/cyber-bot-factory ──────────────────────────────────────────────
  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order)
  SELECT v_staff_id, v_cat_games, 'link', 'โรงงานไซเบอร์บอต', v_url_cyber, 'เทคโนโลยี', 998
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items
    WHERE owner_staff_id = v_staff_id AND external_url = v_url_cyber
  );

  UPDATE public.educational_hub_items
  SET game_slug = 'cyber-bot-factory',
      tracked_game = true,
      is_published = false,
      thumbnail_url = '/games/tech/cyber-bot-factory/cover.svg',
      bgm_preset = 'playful',
      game_play_style = 'logic-action-2d',
      updated_at = now()
  WHERE owner_staff_id = v_staff_id AND external_url = v_url_cyber;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes, updated_at)
  SELECT i.id,
         COALESCE(i.owner_staff_id, v_staff_id),
         '2D Logic-Circuit & Conveyor Action วิทยาการคำนวณ ป.4–ป.6 (Godot 4.4.1 · _shared v2 · 3 กะ)',
         ARRAY[
           'คลังโจทย์วิทยาการคำนวณ 39 ข้อ แบ่ง 3 กะ: ลำดับขั้นตอนและลูป / ประตูตรรกะ if-else & Binary / แก้บั๊ก รหัสผ่าน และป้องกัน Phishing',
           'ระบบสายพานโรงงานเรนเดอร์ด้วย Procedural 2D + KampaiAudio v2 สังเคราะห์เสียงในตัว (เป้าหมายขนาด .pck <= 2 MB (รอ export ด้วย Godot 4.4.1))',
           'ผสาน KampaiJuice v2: trauma shake, hit-stop, squash/pop, spark particles, WCAG 2.3.1 flash cap และ reduce_flash border-only 0.40 alpha',
           'ระบบทบทวนข้อผิด (mistake_queue) พร้อมคำใบ้กลยุทธ์ไม่เฉลยคำตอบในโหมดเดี่ยว และปิดอัตโนมัติในโหมดแข่งขันออนไลน์เพื่อความยุติธรรม',
           'รองรับ KampaiVersus แบบ deterministic seed, #pause-modal ตั้งค่าเสียง/การเข้าถึง และแถบคู่แข่ง #rival-strip ที่ปลอดภัยจาก XSS'
         ],
         'v1.0.0',
         'Phase 5 Wave 5B: export godot/cyber_bot_factory.pck via scripts/export-godot-pck.mjs before setting is_published = true',
         now()
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_url_cyber
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- ── 2) social/siam-voyage-chronicle ────────────────────────────────────────
  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, external_url, subject, sort_order)
  SELECT v_staff_id, v_cat_games, 'link', 'เรือสำเภาท่องสยาม', v_url_siam, 'สังคมศึกษา', 999
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items
    WHERE owner_staff_id = v_staff_id AND external_url = v_url_siam
  );

  UPDATE public.educational_hub_items
  SET game_slug = 'siam-voyage-chronicle',
      tracked_game = true,
      is_published = false,
      thumbnail_url = '/games/social/siam-voyage-chronicle/cover.svg',
      bgm_preset = 'adventure',
      game_play_style = 'top-down-adventure',
      updated_at = now()
  WHERE owner_staff_id = v_staff_id AND external_url = v_url_siam;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes, updated_at)
  SELECT i.id,
         COALESCE(i.owner_staff_id, v_staff_id),
         'Top-Down Map Exploration & Trade สังคมศึกษา ป.4–ป.6 (Godot 4.4.1 · _shared v2 · 3 องก์)',
         ARRAY[
           'คลังโจทย์สังคมศึกษา 39 ข้อ แบ่ง 3 องก์: ภูมิศาสตร์ 6 ภูมิภาค / ประวัติศาสตร์ สุโขทัย–อยุธยา–ธนบุรี–รัตนโกสินทร์ / เศรษฐกิจพอเพียง 3 ห่วง 2 เงื่อนไข',
           'แผนที่แม่น้ำและชายฝั่งสยามเรนเดอร์ด้วย Procedural 2D พร้อมเรือสำเภาบังคับด้วย WASD/ลูกศร/คลิก/สัมผัส และมาตรวัดพอประมาณ-มีเหตุผล-มีภูมิคุ้มกัน',
           'ผสาน KampaiJuice v2: trauma shake, hit-stop, squash/pop, wake ripples & particles, WCAG 2.3.1 flash cap และ reduce_flash border-only 0.40 alpha',
           'ระบบทบทวนข้อผิด (mistake_queue) พร้อมคำใบ้กลยุทธ์ไม่เฉลยคำตอบในโหมดเดี่ยว และปิดอัตโนมัติในโหมดแข่งขันออนไลน์เพื่อความยุติธรรม',
           'รองรับ KampaiVersus แบบ deterministic seed, #pause-modal ตั้งค่าเสียง/การเข้าถึง และแถบคู่แข่ง #rival-strip ที่ปลอดภัยจาก XSS'
         ],
         'v1.0.0',
         'Phase 5 Wave 5B: export godot/siam_voyage_chronicle.pck via scripts/export-godot-pck.mjs before setting is_published = true',
         now()
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_url_siam
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();
END $$;
