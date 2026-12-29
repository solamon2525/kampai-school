-- 642_seed_shining_math_soul_game.sql
-- Seed Shining Math Soul (Godot 4.4.1 Flagship ARPG) into educational_hub_items and game_docs.
-- Strictly idempotent and non-destructive.

DO $$
DECLARE
  v_staff_id   uuid;
  v_cat_games  uuid;
  v_url        text := '/games/math/shining-math-soul/index.html';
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
  WHERE category_key = 'games';
  IF v_cat_games IS NULL THEN RETURN; END IF;

  INSERT INTO public.educational_hub_profiles (staff_id, is_hub_active)
  VALUES (v_staff_id, true)
  ON CONFLICT (staff_id) DO NOTHING;

  INSERT INTO public.educational_hub_items
    (owner_staff_id, category_id, item_type, title, description, external_url, subject, sort_order)
  SELECT
    v_staff_id,
    v_cat_games,
    'link',
    'Shining Math Soul — วิญญาณอัศวินคณิต',
    'เกมแอ็กชัน RPG ตะลุยดันเจี้ยน Godot 4.4 แรงบันดาลใจจาก Shining Soul II: 8 อาชีพ + 8 พาเลตต์สี, โจมตี Hybrid + ชาร์จ 3 ขั้น + Soul Burst Lv.I–V, 6 ธาตุ, 4+2 ดันเจี้ยน 3 ห้อง, ตีถัง/หีบมิมิก, ประเมินไอเทม ? ด้วยโจทย์คณิต, โรงตีเหล็กคณิต 3 แร่, สะสมการ์ดมอน 24 ใบ, ปราสาทคลานทอล, โคลอสเซียม 10 แรงก์ (บอสเดธาร์เต้) และ Advance Mode (NG+)',
    v_url,
    'คณิตศาสตร์',
    642
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educational_hub_items
    WHERE owner_staff_id = v_staff_id AND external_url = v_url
  );

  UPDATE public.educational_hub_items
  SET title            = 'Shining Math Soul — วิญญาณอัศวินคณิต',
      description      = 'เกมแอ็กชัน RPG ตะลุยดันเจี้ยน Godot 4.4 แรงบันดาลใจจาก Shining Soul II: 8 อาชีพ + 8 พาเลตต์สี, โจมตี Hybrid + ชาร์จ 3 ขั้น + Soul Burst Lv.I–V, 6 ธาตุ, 4+2 ดันเจี้ยน 3 ห้อง, ตีถัง/หีบมิมิก, ประเมินไอเทม ? ด้วยโจทย์คณิต, โรงตีเหล็กคณิต 3 แร่, สะสมการ์ดมอน 24 ใบ, ปราสาทคลานทอล, โคลอสเซียม 10 แรงก์ (บอสเดธาร์เต้) และ Advance Mode (NG+)',
      game_slug        = 'shining-math-soul',
      tracked_game     = true,
      is_published     = true,
      game_play_style  = 'action-rpg',
      thumbnail_url    = '/games/math/shining-math-soul/cover.png',
      build_version    = '1.0.0',
      build_updated_at = now(),
      updated_at       = now()
  WHERE owner_staff_id = v_staff_id AND external_url = v_url;

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes, updated_at)
  SELECT
    i.id,
    i.owner_staff_id,
    'Action RPG ตะลุยดันเจี้ยนคณิตศาสตร์ ป.4–ป.6 (Godot 4.4.1 Shared WASM · Shining Soul II-Inspired · 3 โหมด + Cloud Save)',
    ARRAY[
      '8 อาชีพสมดุล 25 แต้ม (Warrior, Archer, Sorceress, Priestess, Dragonute พ่นไฟ, Ninja ท่อนไม้ Decoy, Brawler หมาป่า, Dark Wizard) + 8 พาเลตต์สีปลดล็อกผ่าน palette_swap.gdshader',
      'ระบบต่อสู้ Hybrid: Auto-Attack ลื่นไหล + กดค้างชาร์จ 3 ขั้น (Lv.1–Lv.3) + แก่นวิญญาณ Soul Core 6 ธาตุ (Lv.I–V) ที่ตอบโจทย์คณิตถูกชาร์จเกจ +25% ทันที',
      '6 ธาตุและสถานะผิดปกติ (Fire/Ice/Thunder/Poison/Light/Darkness) พร้อม status_overlay.gdshader + ถังไม้/ลัง/หีบมิมิกตีแตกได้กลางห้อง',
      'Diablo-Lite Loot + Zero-Pause Math Appraisal: เก็บไอเทมปริศนา (?) กลางสนามแล้วตอบลูกแก้วคณิตถูกเพื่อประเมินปลดผนึกทันที + ดรอปสกิล 3 แท่นลงพื้นแบบไม่หยุดเกม',
      'โรงตีเหล็กคณิต 3 แร่ (Bone ÷1, Scale ÷2, Mithril ÷10, Dark Matter ÷20, Orihalcon ÷25) คำนวณ Grade จริงรับโบนัส +1 ถึง +3 และสูตรลับ Chaos Weapon / Soul Set',
      '24 มอนสเตอร์ 6 ตระกูลดรอปการ์ดสะสมแลกของกับ Zavi Card Master + ปราสาทคลานทอล + 4+2 ดันเจี้ยน 3 ห้องเชื่อมประตูวาร์ป + โคลอสเซียม 10 แรงก์ดวลบอสเดธาร์เต้ + Advance Mode (NG+)',
      'ครบ 3 โหมดมาตรฐาน (เดี่ยว 1P / 2P บนเครื่อง / ออนไลน์ KampaiVersus ปิดอุปกรณ์ตีเหล็กเพื่อความยุติธรรม 100%) + Cloud Save Supabase (shining_math_soul_profiles)'
    ],
    'v1.0.0',
    'Shining Math Soul v1.0.0 Flagship Release: 9 JSON registries, 5 shaders, 84/84 Godot headless tests, shining_math_soul.pck (427 KB <= 2 MB), shared godot44.wasm, Supabase Cloud Save RPC (641), verify:game:all + verify:godot:live PASS',
    now()
  FROM public.educational_hub_items i
  WHERE i.owner_staff_id = v_staff_id AND i.external_url = v_url
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features    = EXCLUDED.features,
        version     = EXCLUDED.version,
        notes       = EXCLUDED.notes,
        updated_at  = now();
END $$;
