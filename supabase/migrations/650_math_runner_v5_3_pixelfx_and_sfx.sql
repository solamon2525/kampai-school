-- 650_math_runner_v5_3_pixelfx_and_sfx.sql
-- Math Runner v5.3.0 (PixelFX VFX & Studio WAV SFX Upgrade):
--   Idempotent metadata UPDATEs to public.educational_hub_items and public.game_docs.

UPDATE public.educational_hub_items
SET description      = 'เกมวิ่งสู้สูตรคูณเรือธง Godot 4.4.1 v5.3 (PixelFX VFX & Studio WAV SFX): 6 ฮีโร่ Chibi 80×80 ครบ 14 แอคชั่น + เอฟเฟกต์พิกเซล 7 ชุดจาก patch-gg/pixelfx (dash_burst, answer_smash, shield_crack, dust_puff, slam_shockwave, boss_hit_burst, coin_sparkle) + คลังเสียง WAV 16 เสียงจูนคีย์ C-Major/Pentatonic คงครบ 6 ดินแดน + 6 บอส + 5 โหมด + Cloud Save',
    build_version    = '5.3.0',
    thumbnail_url    = '/games/math/math-runner/cover.png',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'math-runner';

UPDATE public.game_docs d
SET game_format = 'เกมวิ่งสู้สูตรคูณ 4 เลน คณิตศาสตร์ ป.1–ป.6 (Godot 4.4.1 Shared WASM · v5.3 PixelFX + Studio WAV SFX · 6 ฮีโร่ 14 แอคชั่น)',
    version     = 'v5.3.0',
    features    = ARRAY[
      'เอฟเฟกต์พิกเซล 7 ชุดจาก patch-gg/pixelfx (MIT): อัปเกรด runner_fx.tres ครบ dash_burst, answer_smash, shield_crack, dust_puff, slam_shockwave (ทุบพื้น), boss_hit_burst (ตีเกราะบอส) และ coin_sparkle (เก็บเหรียญ) เคารพ reduce_flash ตาม WCAG 2.3.1',
      'คลังเสียงเอฟเฟกต์จริง 16 ไฟล์ WAV (sound-effects skill): ปรับจูนคีย์ C-Major / Pentatonic และปรับระดับ LUFS ไม่คลิป (peaks <= -1.1 dB) เชื่อมเข้า AudioDirector พร้อม Pentatonic combo pitch scaling',
      '6 ฮีโร่ Chibi 80×80 ครบ 14 แอคชั่นต่อตัว (84 คลิป · 312 เฟรม) + Portrait 256×256 ใหม่ทุกตัว และรองรับ Character Studio 100%',
      '6 ดินแดนพารัลแลกซ์ 7 เลเยอร์ + 6 บอส 2 เฟส + 12 อุปสรรค SVG คมชัด + โจทย์ ป.1–ป.6 + Synergy (+ − × ÷)',
      'ครบ 5 โหมดการเล่น (ผจญภัย, ฝึกซ้อม, ล่าบอส, แข่ง 2P/Rival, KampaiVersus) + Cloud Save บน Supabase'
    ],
    notes       = 'Math Runner v5.3.0 PixelFX & Studio WAV SFX: 7 pixelfx v0.3.1 (MIT) VFX clips (42 frames, CREDITS.txt shipped) + 16 studio WAV SFX (sound-effects skill, ~180.7 KB total, peaks <= -1.1 dB) wired into AudioDirector & main.gd, full Godot headless + catalog + live WebGL2 + tsc/build QA PASS',
    updated_at  = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'math-runner';
