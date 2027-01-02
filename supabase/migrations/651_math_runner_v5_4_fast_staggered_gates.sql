-- 651_math_runner_v5_4_fast_staggered_gates.sql
-- Math Runner v5.4.0 (High-Speed Arcade Pacing & Staggered Same-Lane Answer Gates):
--   Idempotent metadata UPDATEs to public.educational_hub_items and public.game_docs.

UPDATE public.educational_hub_items
SET description      = 'เกมวิ่งสู้สูตรคูณเรือธง Godot 4.4.1 v5.4 (High-Speed Arcade & Staggered Queue Gates): เพิ่มความเร็วฉากและการวิ่งขึ้น ~2.2× (175–235 px/s + สปีดสับขาและพารัลแลกซ์เร้าใจ) พร้อมประตูคำตอบแบบสุ่มถึงก่อน-ถึงหลังและต่อแถวในเลนเดียวกันได้ หลบประตูผิดรอเก็บคำตอบถูกได้ทันที คงครบ 6 ฮีโร่ 14 แอคชั่น + 7 PixelFX + 16 WAV SFX + 6 ดินแดน + 6 บอส + Cloud Save',
    build_version    = '5.4.0',
    thumbnail_url    = '/games/math/math-runner/cover.png',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'math-runner';

UPDATE public.game_docs d
SET game_format = 'เกมวิ่งสู้สูตรคูณ 4 เลน คณิตศาสตร์ ป.1–ป.6 (Godot 4.4.1 Shared WASM · v5.4 High-Speed & Staggered Gates · 6 ฮีโร่ 14 แอคชั่น)',
    version     = 'v5.4.0',
    features    = ARRAY[
      'จังหวะวิ่งเร็วระดับเกมอาร์เคด (~2.1×–2.4×): ความเร็วฉาก 175 / 205 / 235 px/s พร้อมสปีดสับขาตัวละครแปรผันตามความเร็วจริง, สัดส่วนฉาก Parallax ทุกชั้นเร้าใจ, สลับเลนไว 0.095 วิ และช่วงต่อรอบไว 0.28 วิ',
      'ระบบประตูคำตอบแบบ Staggered Queue (ไม่วิ่งขนานกัน): สุ่มลำดับมาถึงก่อน-หลังแบบไร้สปอยล์ และสุ่มเลนอิสระให้คำตอบต่อแถวเลนเดียวกันได้ (เว้นระยะ >= 175 px) ปล่อยผ่านประตูผิดเพื่อรอเก็บคำตอบถูกด้านหลังได้ทันที พร้อม Fair Corridor ป้องกันอุปสรรคขวางเลนหลบ',
      '6 ฮีโร่ Chibi 80×80 ครบ 14 แอคชั่นต่อตัว (84 คลิป · 312 เฟรม) + Portrait 256×256 ใหม่ทุกตัว และรองรับ Character Studio 100%',
      'เอฟเฟกต์พิกเซล 7 ชุดจาก patch-gg/pixelfx (MIT) + คลังเสียงจริง 16 ไฟล์ WAV จูนคีย์ C-Major/Pentatonic',
      '6 ดินแดน + 6 บอส 2 เฟส + ครบ 5 โหมดการเล่น (ผจญภัย, ฝึกซ้อม, ล่าบอส, แข่ง 2P/Rival, KampaiVersus) + Cloud Save บน Supabase'
    ],
    notes       = 'Math Runner v5.4.0 High-Speed Pacing & Staggered Same-Lane Answer Gates: 175/205/235 px/s base speeds, dynamic run speed_scale, enhanced parallax ratios, 0.095s lane switch, 0.28s wave respawn, staggered non-parallel random-arrival same-lane-allowed AnswerGate queues with >=175px same-lane gap, skip-wrong-gate wave flow, Fair Corridor & no-gate-overlap invariant across 500 waves, full Godot headless + live WebGL2 + tsc/build QA PASS',
    updated_at  = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'math-runner';
