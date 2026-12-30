-- 646_math_survivors_v8_1_level_atmosphere.sql
-- Bump Math Survivors to v8.1.0 (Lived-In Realms Edition: Level-Atmosphere 4-Biome Overhaul)
-- in educational_hub_items and game_docs. Strictly idempotent and non-destructive.

UPDATE public.educational_hub_items
SET description      = 'อารีนาคณิตศาสตร์ Godot 4.4 v8.1 (Lived-In Realms Edition): ประยุกต์สกิล level-atmosphere เต็มระบบทั้ง 4 ชีวนิเวศ — ลานกลางเอกลักษณ์ (วงดาราศาสตร์, วงผลึกเรโซแนนซ์, เบ้าหลอมสัมฤทธิ์, เฟืองนาฬิกาหมุนใต้น้ำแข็ง), พร็อพเล่าเรื่องและเสาตัวแปรตามสภาพ, กระแสลมเดินทาง, หมอกและคลื่นน้ำเฉพาะบ่อ, สิ่งมีชีวิตตามถิ่นที่หลบผู้เล่น, ปฏิกิริยาเชื่อมโยงเหตุการณ์ด่าน และเสียงบรรยากาศแบ่งโซนพร้อมเสียงท้องถิ่นแบบสุ่มเว้นช่วง',
    build_version    = '8.1.0',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'math-survivors';

UPDATE public.game_docs d
SET version  = 'v8.1.0',
    features = ARRAY[
      'Level-Atmosphere 4-Biome Identity & Storytelling (v8.1 — AtmosphereDirector): ลานกลางเอกลักษณ์ทั้ง 4 ชีวนิเวศ (วงดาราศาสตร์ Astrolabe, วงหินผลึกมีรากไม้เกาะ, วงเบ้าหลอมสัมฤทธิ์มีรางลาวา, เฟืองทองเหลืองหมุนใต้แผ่นน้ำแข็ง), พร็อพเล่าเรื่องกลางคัน (แท่นคัมภีร์และกระดานชนวน, ลังผลึกนักสำรวจ, ทั่งตีเหล็กและกองตะกรัน, ตะเกียงนักสำรวจและกองหิมะฝั่งอับลม), เสาตัวแปร 2 สภาพต่อชีวนิเวศ และเงาฐานใต้พร็อพทุกชิ้นโดยไม่แก้เส้นทางหรือการชนเดิม',
      'Shared Wind, Localized Pool FX & Habitat Critters: แทนที่อนุภาคเต็มจอด้วยหมอกต่ำ คลื่นขอบบ่อ และประกายอนุภาคเฉพาะบ่อ 4 มุม, สนามลมและคลื่นลมเดินทางพัดธงแขวน/กอเฟิร์น/เปลวคบเพลิงต่างเฟส และสิ่งมีชีวิตประจำถิ่น 16 ตัว (ผีเสื้อแสงตะเกียง, หิ่งห้อยสปอร์, ประกายภูตหลอม, วิญญาณหิมะ) ที่บินรอบแหล่งพลังงานและหลบเมื่อฮีโร่วิ่งผ่านอย่างไม่ขวางทาง',
      'Linked World-State Processes & Spatial Soundscape: เชื่อมเหตุการณ์ด่าน (องก์ 1–3, Fever, Boss, speed_pad, lava_vent, frost_pulse) เข้ากับการหมุนเฟือง แรงลม แสงคบเพลิง และการตอบสนองของสิ่งมีชีวิต พร้อมระบบเสียงบรรยากาศแบ่งโซน (ลานกลาง vs บ่อรอบนอก) และเสียงท้องถิ่นสุ่มเว้นช่วง 7.5–15.5 วิ บนบัส Ambience เคารพ reduce_flash / reduce_shake',
      'คงครบระบบ Hi-bit v8.0 & Royal-Gothic Arcade v7.0: สไปรต์ Hi-bit จาก Forge generate2dsprite (จอมเวท 6 ท่า, บอสราชาสไลม์และมอนสเตอร์ฝูง 3 ท่า), คลังเสียง OGG มาสเตอร์ 5 BGM + 4 Ambience + 69 SFX, 7 อาชีพสมดุล, 24 มอนสเตอร์, 4 บอส, 8 อาวุธวิวัฒนาการ, Zero-Pause 3 แท่น และ 3 โหมด (เดี่ยว/2P/ออนไลน์ KampaiVersus)'
    ],
    notes    = 'Math Survivors v8.1.0 Level-Atmosphere Overhaul (applied level-atmosphere v1.9 Visual -> Atmosphere -> Validate 3-pass refinement): 31 new compact Hi-bit atmosphere sprites (12.6 KB), AtmosphereDirector (focal mosaics, family pillar variants #54, grounding shadows #16, asymmetric storytelling clusters #01/#06/#50, shared wind & traveling gusts #20-#23, localized pool ripples & mist #18/#19/#25, 16 habitat critters with passerby reactions #32/#39, linked event hooks #28/#38/#51), AudioSynth spatial zone mix & irregular local accents (#43/#44/#46/#47), math_survivors.pck <= 2.0 MB, 414/414 Godot headless tests PASS, 0 unknown audio buses, 4-biome + 3-viewport real-screen Playwright check PASS',
    updated_at = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'math-survivors';
