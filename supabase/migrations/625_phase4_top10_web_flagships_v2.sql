-- 625_phase4_top10_web_flagships_v2.sql
-- Phase 4 Top 10 Web Flagships: promote 8 single-file games to folder URLs + covers
-- and atomically upsert public.game_docs to v3.0.0 for all 10 flagship games.
-- Strictly idempotent and additive; remote apply deferred until user sign-off.

DO $$
DECLARE
  v_staff_id UUID;
BEGIN
  SELECT id INTO v_staff_id
  FROM public.staff
  WHERE staff_type = 'teaching'
  ORDER BY created_at LIMIT 1;

  -- 1. multiply-race (promoted single-file -> folder)
  UPDATE public.educational_hub_items
  SET external_url = '/games/math/multiply-race/index.html',
      thumbnail_url = '/games/math/multiply-race/cover.png',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'multiply-race'
       OR i.external_url IN ('/games/math/multiply-race.html', '/games/math/multiply-race/index.html')
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'multiply-race', false) DESC,
             COALESCE(i.external_url = '/games/math/multiply-race/index.html', false) DESC,
             COALESCE(i.external_url = '/games/math/multiply-race.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND (
      external_url IS DISTINCT FROM '/games/math/multiply-race/index.html'
      OR thumbnail_url IS DISTINCT FROM '/games/math/multiply-race/cover.png'
    );

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'Phaser 3 highway multiplication racer — แข่งสูตรคูณ ป.2-6 แม่ 2-12',
         ARRAY[
           'อัปเกรดเป็นโฟลเดอร์ Phaser 3 highway racing + Core v2 (KampaiJuice, KAMPAI.sound, BGM)',
           'ระบบ KampaiNet ghost rivals และ KampaiVersus 3 โหมด (เดี่ยว, Hot-seat, ออนไลน์)',
           '4-Pillar Mastery Loop (createMasteryLoop) วนทบทวนโจทย์ผิดอัตโนมัติพร้อมสรุปผล',
           'คงโหมดโปรเจกเตอร์สำหรับชั้นเรียนและเครื่องมือพิมพ์ใบงานสูตรคูณ A4 พร้อมเฉลยครู'
         ],
         'v3.0.0',
         'Phase 4 Top 10 Web Flagships: promoted to folder /games/math/multiply-race/index.html with Core v2 and Phaser 3'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'multiply-race'
     OR i.external_url IN ('/games/math/multiply-race.html', '/games/math/multiply-race/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'multiply-race', false) DESC,
           COALESCE(i.external_url = '/games/math/multiply-race/index.html', false) DESC,
           COALESCE(i.external_url = '/games/math/multiply-race.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 2. math-runner (existing folder upgraded)
  UPDATE public.educational_hub_items
  SET thumbnail_url = '/games/math/math-runner/cover.png',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'math-runner'
       OR i.external_url IN ('/games/math/math-runner/index.html', '/games/math/math-runner/')
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'math-runner', false) DESC,
             COALESCE(i.external_url = '/games/math/math-runner/index.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND thumbnail_url IS DISTINCT FROM '/games/math/math-runner/cover.png';

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'Endless runner math — วิ่งสู้สูตรคูณ 4 เลน',
         ARRAY[
           'Character Studio พร้อม coyote time, jump buffering และจังหวะหลบสิ่งกีดขวาง',
           'Cognitive Pacing (เวลาตัดสินใจ >= 6.2 วินาที และประตูด่าน 2 ตัวเลือกในโหมดแคบ)',
           'ระบบ KampaiNet ghosts และ KampaiVersus 3 โหมด',
           'Core v2 ครบชุด (KampaiJuice, KAMPAI.sound, createMasteryLoop)'
         ],
         'v3.0.0',
         'Phase 4 Top 10 Web Flagships: upgraded /games/math/math-runner/index.html with Core v2, Character Studio, and Mastery Loop'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'math-runner'
     OR i.external_url IN ('/games/math/math-runner/index.html', '/games/math/math-runner/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'math-runner', false) DESC,
           COALESCE(i.external_url = '/games/math/math-runner/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 3. math/24 (promoted single-file -> folder; match both '24' and 'math-24')
  UPDATE public.educational_hub_items
  SET external_url = '/games/math/24/index.html',
      thumbnail_url = '/games/math/24/cover.png',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug IN ('24', 'math-24')
       OR i.external_url IN ('/games/math/24.html', '/games/math/24/index.html')
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug IN ('24', 'math-24'), false) DESC,
             COALESCE(i.external_url = '/games/math/24/index.html', false) DESC,
             COALESCE(i.external_url = '/games/math/24.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND (
      external_url IS DISTINCT FROM '/games/math/24/index.html'
      OR thumbnail_url IS DISTINCT FROM '/games/math/24/cover.png'
    );

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'Mental math 24 puzzle — คณิตคิดเร็ว 24 อัจฉริยะ',
         ARRAY[
           'อัปเกรดเป็นโฟลเดอร์พร้อมตัวแก้สมการเศษส่วนแม่นยำ solve24() พิสูจน์โจทย์ครบ 582/582 ชุด',
           'รองรับย้อนขั้นตอน (undo), คำใบ้ 2 ระดับกันสปอยล์ และ createMasteryLoop',
           'Core v2 (KampaiJuice, playful BGM), KampaiNet และ KampaiVersus 3 โหมด',
           'คงโหมดโปรเจกเตอร์และระบบพิมพ์ใบงานเกม 24 A4 พร้อมเฉลยครู'
         ],
         'v3.0.0',
         'Phase 4 Top 10 Web Flagships: promoted to folder /games/math/24/index.html with exact rational solver and Core v2'
  FROM public.educational_hub_items i
  WHERE i.game_slug IN ('24', 'math-24')
     OR i.external_url IN ('/games/math/24.html', '/games/math/24/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug IN ('24', 'math-24'), false) DESC,
           COALESCE(i.external_url = '/games/math/24/index.html', false) DESC,
           COALESCE(i.external_url = '/games/math/24.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 4. math-jumper (promoted single-file -> folder)
  UPDATE public.educational_hub_items
  SET external_url = '/games/math/math-jumper/index.html',
      thumbnail_url = '/games/math/math-jumper/cover.png',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'math-jumper'
       OR i.external_url IN ('/games/math/math-jumper.html', '/games/math/math-jumper/index.html')
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'math-jumper', false) DESC,
             COALESCE(i.external_url = '/games/math/math-jumper/index.html', false) DESC,
             COALESCE(i.external_url = '/games/math/math-jumper.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND (
      external_url IS DISTINCT FROM '/games/math/math-jumper/index.html'
      OR thumbnail_url IS DISTINCT FROM '/games/math/math-jumper/cover.png'
    );

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'Phaser 3 platform jumping math — Math Jumper: ตะลุยฟ้าคว้าคำตอบ',
         ARRAY[
           'อัปเกรดเป็นโฟลเดอร์ Phaser 3 + Character Studio พร้อม coyote time, jump buffering, สปริงเด้ง และเกาะพังเมื่อตอบผิด',
           'เลือกระดับชั้น ป.1-ป.6 พร้อม createMasteryLoop และ Core v2 (KampaiJuice, KAMPAI.sound, adventure BGM)',
           'ระบบ KampaiVersus 3 โหมด และ KampaiNet seed parity เท่าเทียมกันทุกขนาดหน้าจอ',
           'คงโหมดโปรเจกเตอร์ ใบงานกระโดดเกาะ A4 และนำ hardcoded Supabase key ออกแล้ว'
         ],
         'v3.0.0',
         'Phase 4 Top 10 Web Flagships: promoted to folder /games/math/math-jumper/index.html with Phaser 3 and Core v2'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'math-jumper'
     OR i.external_url IN ('/games/math/math-jumper.html', '/games/math/math-jumper/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'math-jumper', false) DESC,
           COALESCE(i.external_url = '/games/math/math-jumper/index.html', false) DESC,
           COALESCE(i.external_url = '/games/math/math-jumper.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 5. pizza-master-chef (promoted single-file -> folder)
  UPDATE public.educational_hub_items
  SET external_url = '/games/thai/pizza-master-chef/index.html',
      thumbnail_url = '/games/thai/pizza-master-chef/cover.png',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'pizza-master-chef'
       OR i.external_url IN ('/games/thai/pizza-master-chef.html', '/games/thai/pizza-master-chef/index.html')
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'pizza-master-chef', false) DESC,
             COALESCE(i.external_url = '/games/thai/pizza-master-chef/index.html', false) DESC,
             COALESCE(i.external_url = '/games/thai/pizza-master-chef.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND (
      external_url IS DISTINCT FROM '/games/thai/pizza-master-chef/index.html'
      OR thumbnail_url IS DISTINCT FROM '/games/thai/pizza-master-chef/cover.png'
    );

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'Visual fraction culinary — เชฟพิซซ่าเศษส่วน',
         ARRAY[
           'อัปเกรดเป็นโฟลเดอร์แสดงผลเศษส่วนสมมูลและจำนวนคละแบบหลายถาด (48 ออเดอร์)',
           'เพิ่มเสียงอ่านโจทย์ภาษาไทย (TTS) พร้อม Core v2 (KampaiJuice, playful BGM)',
           '4-Pillar Mastery Loop (createMasteryLoop) ทบทวนออเดอร์ที่ทำผิดอัตโนมัติ',
           'ระบบ KampaiVersus 3 โหมด และใบงานระบายสีถาดพิซซ่าเศษส่วน A4 (20 ข้อ)'
         ],
         'v3.0.0',
         'Phase 4 Top 10 Web Flagships: promoted to folder /games/thai/pizza-master-chef/index.html with equivalent/mixed fractions and Core v2'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'pizza-master-chef'
     OR i.external_url IN ('/games/thai/pizza-master-chef.html', '/games/thai/pizza-master-chef/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'pizza-master-chef', false) DESC,
           COALESCE(i.external_url = '/games/thai/pizza-master-chef/index.html', false) DESC,
           COALESCE(i.external_url = '/games/thai/pizza-master-chef.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 6. vocab-race (promoted single-file -> folder)
  UPDATE public.educational_hub_items
  SET external_url = '/games/english/vocab-race/index.html',
      thumbnail_url = '/games/english/vocab-race/cover.png',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'vocab-race'
       OR i.external_url IN ('/games/english/vocab-race.html', '/games/english/vocab-race/index.html')
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'vocab-race', false) DESC,
             COALESCE(i.external_url = '/games/english/vocab-race/index.html', false) DESC,
             COALESCE(i.external_url = '/games/english/vocab-race.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND (
      external_url IS DISTINCT FROM '/games/english/vocab-race/index.html'
      OR thumbnail_url IS DISTINCT FROM '/games/english/vocab-race/cover.png'
    );

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'Phaser 3 speed vocabulary race — แข่งคำศัพท์ภาษาอังกฤษ',
         ARRAY[
           'อัปเกรดเป็นโฟลเดอร์ Phaser 3 พร้อมคลังคำศัพท์ 165 คำ ใน 12 หมวดหมู่ตามหลักสูตร',
           'ระบบออกเสียงสองภาษาพร้อม TTS audio ducking และ Core v2 (KampaiJuice, arcade BGM)',
           'ระบบ KampaiNet live rivals, KampaiVersus 3 โหมด และ createMasteryLoop',
           'คงระบบใบงานจับคู่คำศัพท์และ Word Search A4 พร้อมเฉลยครู'
         ],
         'v3.0.0',
         'Phase 4 Top 10 Web Flagships: promoted to folder /games/english/vocab-race/index.html with Phaser 3, TTS ducking, and Core v2'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'vocab-race'
     OR i.external_url IN ('/games/english/vocab-race.html', '/games/english/vocab-race/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'vocab-race', false) DESC,
           COALESCE(i.external_url = '/games/english/vocab-race/index.html', false) DESC,
           COALESCE(i.external_url = '/games/english/vocab-race.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 7. spelling (promoted single-file -> folder)
  UPDATE public.educational_hub_items
  SET external_url = '/games/thai/spelling/index.html',
      thumbnail_url = '/games/thai/spelling/cover.png',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'spelling'
       OR i.external_url IN ('/games/thai/spelling.html', '/games/thai/spelling/index.html')
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'spelling', false) DESC,
             COALESCE(i.external_url = '/games/thai/spelling/index.html', false) DESC,
             COALESCE(i.external_url = '/games/thai/spelling.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND (
      external_url IS DISTINCT FROM '/games/thai/spelling/index.html'
      OR thumbnail_url IS DISTINCT FROM '/games/thai/spelling/cover.png'
    );

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'Thai spelling forge — มือปราบคำผิด โรงหลอมอักษร',
         ARRAY[
           'อัปเกรดเป็นโฟลเดอร์โรงหลอมอักษรพร้อมคลัง 342 คู่คำ สพฐ. 10 หมวดหมู่ และไฮไลต์จุดต่างระดับอักขระผสมไทย',
           'ระบบเสียงอ่านภาษาไทย (TTS) พร้อม particle pool และ Core v2 (KampaiJuice, adventure BGM)',
           '4-Pillar Mastery Loop (createMasteryLoop) และป้องกันตัวลวงชนคำถูกครบ 0/342',
           'ระบบ KampaiVersus 3 โหมด และใบงานเขียนตามคำบอก A4 พร้อมเฉลยครู'
         ],
         'v3.0.0',
         'Phase 4 Top 10 Web Flagships: promoted to folder /games/thai/spelling/index.html with Thai diff forge and Core v2'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'spelling'
     OR i.external_url IN ('/games/thai/spelling.html', '/games/thai/spelling/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'spelling', false) DESC,
           COALESCE(i.external_url = '/games/thai/spelling/index.html', false) DESC,
           COALESCE(i.external_url = '/games/thai/spelling.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 8. tank-commander (promoted single-file -> folder)
  UPDATE public.educational_hub_items
  SET external_url = '/games/tech/tank-commander/index.html',
      thumbnail_url = '/games/tech/tank-commander/cover.png',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'tank-commander'
       OR i.external_url IN ('/games/tech/tank-commander.html', '/games/tech/tank-commander/index.html')
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'tank-commander', false) DESC,
             COALESCE(i.external_url = '/games/tech/tank-commander/index.html', false) DESC,
             COALESCE(i.external_url = '/games/tech/tank-commander.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND (
      external_url IS DISTINCT FROM '/games/tech/tank-commander/index.html'
      OR thumbnail_url IS DISTINCT FROM '/games/tech/tank-commander/cover.png'
    );

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'Phaser 3 CT command-queue arena — ผู้บังคับการรถถัง โค้ดดิ้ง',
         ARRAY[
           'อัปเกรดเป็นโฟลเดอร์ Phaser 3 พร้อม 12 ด่านที่ผ่านการจำลองคำตอบจริง และคำถาม IT/CT 19 ข้อ',
           'คงระบบ Visual Command Queue Step Tracing และดาวประสิทธิภาพอัลกอริทึม 1-3 ดาว',
           'Core v2 (KampaiJuice, arcade BGM, createMasteryLoop)',
           'ระบบ KampaiVersus Coding Duel 3 โหมด และใบงานการเขียนโค้ด A4'
         ],
         'v3.0.0',
         'Phase 4 Top 10 Web Flagships: promoted to folder /games/tech/tank-commander/index.html with Phaser 3 CT arena and Core v2'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'tank-commander'
     OR i.external_url IN ('/games/tech/tank-commander.html', '/games/tech/tank-commander/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'tank-commander', false) DESC,
           COALESCE(i.external_url = '/games/tech/tank-commander/index.html', false) DESC,
           COALESCE(i.external_url = '/games/tech/tank-commander.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 9. energy-rocket (existing folder upgraded)
  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'AR hand tracking physics — จรวดพลังงานทดแทน',
         ARRAY[
           'ฉาก orbital parallax 10 ด่านการเปลี่ยนรูปพลังงาน พร้อมการ์ดสรุปกฎอนุรักษ์พลังงาน',
           'อัปเกรดระบบตรวจจับมือ AR แบบ pull-based KampaiHands + drawSkeleton + คืนกล้องสะอาด และโหมดแตะไม่ต้องใช้กล้อง',
           'ระบบ KampaiNet แถบคะแนนคู่แข่ง และ KampaiVersus 3 โหมด',
           'Core v2 (KampaiJuice, adventure BGM, createMasteryLoop)'
         ],
         'v3.0.0',
         'Phase 4 Top 10 Web Flagships: upgraded /games/science/energy-rocket/index.html with pull-based KampaiHands and Core v2'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'energy-rocket'
     OR i.external_url IN ('/games/science/energy-rocket/index.html', '/games/science/energy-rocket/')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'energy-rocket', false) DESC,
           COALESCE(i.external_url = '/games/science/energy-rocket/index.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

  -- 10. waste-sort (promoted single-file -> folder)
  UPDATE public.educational_hub_items
  SET external_url = '/games/career/waste-sort/index.html',
      thumbnail_url = '/games/career/waste-sort/cover.png',
      updated_at = now()
  WHERE id = (
    SELECT i.id
    FROM public.educational_hub_items i
    WHERE i.game_slug = 'waste-sort'
       OR i.external_url IN ('/games/career/waste-sort.html', '/games/career/waste-sort/index.html')
    ORDER BY COALESCE(i.tracked_game, false) DESC,
             COALESCE(i.game_slug = 'waste-sort', false) DESC,
             COALESCE(i.external_url = '/games/career/waste-sort/index.html', false) DESC,
             COALESCE(i.external_url = '/games/career/waste-sort.html', false) DESC,
             i.updated_at DESC NULLS LAST
    LIMIT 1
  )
    AND (
      external_url IS DISTINCT FROM '/games/career/waste-sort/index.html'
      OR thumbnail_url IS DISTINCT FROM '/games/career/waste-sort/cover.png'
    );

  INSERT INTO public.game_docs (item_id, owner_staff_id, game_format, features, version, notes)
  SELECT i.id, COALESCE(i.owner_staff_id, v_staff_id),
         'Conveyor factory sorting — แยกขยะ 4 ถังมาตรฐาน กรมควบคุมมลพิษ 80 ชนิด',
         ARRAY[
           'อัปเกรดเป็นโฟลเดอร์โรงงานสายพาน (>= 5.4 วินาที) พร้อมฝาถังเด้งสปริง และขยะมาตรฐาน 4 สีครบ 80 ชนิด',
           'เหตุผลทางสิ่งแวดล้อมและ createMasteryLoop ทบทวนรายการที่แยกผิดอัตโนมัติ',
           'Core v2 (KampaiJuice, playful BGM) และระบบ KampaiVersus 3 โหมด',
           'โหมดโปรเจกเตอร์และภาพปก 16:9 ปรับกรอบ safe-top ผ่านการตรวจแล้ว'
         ],
         'v3.0.0',
         'Phase 4 Top 10 Web Flagships: promoted to folder /games/career/waste-sort/index.html with conveyor factory and Core v2'
  FROM public.educational_hub_items i
  WHERE i.game_slug = 'waste-sort'
     OR i.external_url IN ('/games/career/waste-sort.html', '/games/career/waste-sort/index.html')
  ORDER BY COALESCE(i.tracked_game, false) DESC,
           COALESCE(i.game_slug = 'waste-sort', false) DESC,
           COALESCE(i.external_url = '/games/career/waste-sort/index.html', false) DESC,
           COALESCE(i.external_url = '/games/career/waste-sort.html', false) DESC,
           i.updated_at DESC NULLS LAST
  LIMIT 1
  ON CONFLICT (item_id) DO UPDATE
    SET game_format = EXCLUDED.game_format,
        features = EXCLUDED.features,
        version = EXCLUDED.version,
        notes = EXCLUDED.notes,
        updated_at = now();

END $$;
