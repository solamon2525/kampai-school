-- 649_math_runner_v5_2_character_actions.sql
-- Math Runner v5.2.0 (Hi-Bit Chibi Multi-Pose Character & 14-Action Overhaul):
--   Idempotent metadata UPDATEs to public.educational_hub_items and public.game_docs.
-- Note: Strictly idempotent and non-destructive. Does NOT modify <= 648 or schema.

UPDATE public.educational_hub_items
SET description      = 'เกมวิ่งสู้สูตรคูณเรือธง Godot 4.4.1 v5.2 (Hi-Bit Chibi Character & 14-Action Overhaul · art_source: "code"): ออกแบบตัวละครฮีโร่ทั้ง 6 ตัวใหม่ทั้งหมดในสัดส่วน Chibi 80×80 px คมชัด พร้อมแอคชั่นครบ 14 ท่า (idle หายใจ+กะพริบตา, run, fever_run, jump, fall, land, slide ราบติดพื้นจริง, dash พุ่งแนวราบ, glide ร่อนกลางอากาศ, slam ทุบพื้น, happy, hurt, victory ฉลองชัย, defeat) และ Portrait 256×256 ใหม่ทุกตัว คงครบ 6 ดินแดน + 6 บอส + 5 โหมด + Rival Ghost + KampaiVersus + Cloud Save',
    build_version    = '5.2.0',
    thumbnail_url    = '/games/math/math-runner/cover.png',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'math-runner';

UPDATE public.game_docs d
SET game_format = 'เกมวิ่งสู้สูตรคูณ 4 เลน คณิตศาสตร์ ป.1–ป.6 (Godot 4.4.1 Shared WASM · v5.2 6 ฮีโร่ 14 แอคชั่น · 6 ดินแดน · 6 บอส · Cloud Save)',
    version     = 'v5.2.0',
    features    = ARRAY[
      'ยกเครื่องดีไซน์ 6 ฮีโร่ใหม่ (80×80 Hi-Bit Chibi Multi-Pose · art_source: "code"): ออกแบบเอกลักษณ์เฉพาะตัวครบทั้ง ต้นกล้า, จิ้งจอกสายฟ้า, กบสปริง, อัศวินโล่แก้ว, จอมเวทแม่เหล็ก และนักบินอวกาศจิ๋ว พร้อมสีหน้าเปลี่ยนตามอารมณ์ทุกท่าทางและ Portrait 256×256 ใหม่',
      'แอคชั่นครบ 14 ท่าต่อตัวละคร (84 คลิป · 312 เฟรม): ครบทั้ง idle (หายใจ+กะพริบตา), run, fever_run, jump, fall, land (ย่อซับแรง), slide (สไลด์ราบติดพื้นจริง), dash (พุ่งแนวราบ), glide (ร่อนกลางอากาศพร้อมเจ็ตแพ็ก), slam (ดิ่งทุบพื้น), happy, hurt, victory และ defeat',
      'ระบบ 14-Action State Machine ใน Godot 4.4.1: เชื่อมต่อท่า fever_run, land, glide, slam, victory และ defeat เข้ากับ RunnerController + main.gd พร้อมระบบ Auto-Pivot 80×80 และ CustomSpriteLoader fallback 100% สำหรับผู้เล่น Character Studio',
      '6 บอสเคลื่อนไหว, 12 อุปสรรค SVG คมชัด, 4 คลิป FX & ฉากพารัลแลกซ์ 6 ดินแดน 7 เลเยอร์ไร้รอยต่อ พร้อมเคารพ reduce_flash ตามมาตรฐาน WCAG 2.3.1',
      'ครบ 5 โหมดการเล่น (ผจญภัย, ฝึกซ้อม, ล่าบอส, แข่ง 2P/Rival, KampaiVersus) + โจทย์ ป.1–ป.6 + Synergy (+ − × ÷) + Cloud Save บน Supabase'
    ],
    notes       = 'Math Runner v5.2.0 Hi-Bit Chibi Character & 14-Action Overhaul (art_source: "code", code-drawn via Agent Sprite Forge codeart2d + generate2dsprite, no image model): 6 redesigned 80x80 chibi heroes x 14 actions (84 clips, 312 crisp binary-alpha frames, 6/6 export_qa=pass) + 6 new 256x256 Web UI portraits, 14-state RunnerController + main.gd + CustomSpriteLoader wiring, asset-manifest.json v5.2.0, math_runner.pck <= 1.2 MB (0 .wasm, 0 forge_v52/ entries), full Godot headless + catalog + live WebGL2 + tsc/build QA PASS',
    updated_at  = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'math-runner';
