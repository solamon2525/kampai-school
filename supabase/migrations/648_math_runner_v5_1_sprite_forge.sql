-- 648_math_runner_v5_1_sprite_forge.sql
-- Math Runner v5.1.0 (Agent Sprite Forge Edition):
--   Idempotent metadata UPDATEs to public.educational_hub_items and public.game_docs
--   documenting code-drawn Hi-bit assets (art_source: "code", no image model).
-- Note: Strictly idempotent and non-destructive. Does NOT modify <= 647 or schema.

UPDATE public.educational_hub_items
SET description      = 'เกมวิ่งสู้สูตรคูณเรือธง Godot 4.4.1 v5.1 (Agent Sprite Forge Edition · art_source: "code", ไม่ใช้โมเดลเจนภาพ): อัปเกรดงานภาพทั้งเกมด้วยสไปรต์พิกเซลโค้ด-ดรอว์น 6 ฮีโร่ 8 ท่า (rigged IK), 6 บอส 4 ท่า, 12 อุปสรรค SVG คมชัด, 4 คลิป FX เคลื่อนไหว, ฉากพารัลแลกซ์ 6 ดินแดนหลายชั้นไร้รอยต่อ (ท้องฟ้าดวงอาทิตย์เดียวไม่ซ้ำลาย) พร้อมแลนด์มาร์กเด่นเหนือแนวเขา และพอร์เทรตพิกเซลคมชัดบนหน้าเว็บ 100% คงครบ 5 โหมด + Rival Ghost + KampaiVersus + Cloud Save',
    build_version    = '5.1.0',
    thumbnail_url    = '/games/math/math-runner/cover.png',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'math-runner';

UPDATE public.game_docs d
SET game_format = 'เกมวิ่งสู้สูตรคูณ 4 เลน คณิตศาสตร์ ป.1–ป.6 (Godot 4.4.1 Shared WASM · Agent Sprite Forge v5.1 · 6 ดินแดน · 6 บอส · Cloud Save)',
    version     = 'v5.1.0',
    features    = ARRAY[
      'Agent Sprite Forge Edition (art_source: "code"): สร้างงานภาพ Hi-bit 16-bit Bright Adventure ด้วยโค้ดล้วนผ่าน codeart2d + generate2dsprite + generate2dmap (ไม่ใช้โมเดลเจนภาพ) พร้อมระบุ provenance ชัดเจนใน asset-manifest.json',
      '6 ฮีโร่ rigged IK (8 คลิป) & 6 บอสเคลื่อนไหว (4 คลิป): ฮีโร่ครบ idle/run/jump/fall/slide/dash/happy/hurt พร้อมระบบ hold final frame บนคลิป one-shot และบอสครบ idle/telegraph/attack/hurt โดยไม่ซ้ำ .wasm (math_runner.pck ~419.7 KB <= 1.2 MB)',
      '12 อุปสรรค SVG คมชัด & 4 คลิป Code FX เคลื่อนไหว: ออกแบบรูปทรงสื่อความหมาย jump/slide/dash/bounce ชัดเจนทุกไบโอม พร้อม runner_fx (dash_burst/answer_smash/shield_crack/dust_puff) แบบ object pool และเคารพ reduce_flash ตามมาตรฐาน WCAG 2.3.1',
      'ฉากพารัลแลกซ์ 6 ดินแดนไร้รอยต่อ (7 เลเยอร์): ท้องฟ้า ordered-dither ดวงอาทิตย์เดียวไม่ซ้ำแนวนอน (zero double-sun tiling), เมฆ/ภูเขาไกล/ภูเขากลาง/แลนด์มาร์กโดดเด่นหน้าแนวเขากลางและหลังเลนวิ่ง, พื้นถนน 4 เลน และขอบหน้าล่างแบบไม่บังเลน 3',
      'พอร์เทรตพิกเซลบนหน้าเว็บ & คุณภาพการเล่นครบวงจร: แสดง portraits/<hero_id>.png (128×128, image-rendering: pixelated, zero CLS + SVG fallback) บนการ์ดเลือกฮีโร่ 48×48, Inspector 64×64, แถบ loadout หน้าแรก 24×24 และ Pause hero chip 24×24 คงครบ 5 โหมด + Rival Ghost + KampaiVersus + Cloud Save'
    ],
    notes       = 'Math Runner v5.1.0 Agent Sprite Forge Edition (art_source: "code", code-drawn via codeart2d + generate2dsprite + generate2dmap, no image model): 6 rigged IK heroes (8 clips), 6 animated bosses (4 clips), 12 crisp portable-SVG obstacles, 4 animated Code FX clips, 6 seam-proven multi-layer biome parallaxes with single-sun sky & elevated landmark draw order, pixelated Forge hero portraits in Web UI (grid 48x48, inspector 64x64, title loadout & pause chip 24x24), asset-manifest.json v5.1.0 provenance, math_runner.pck 429,776 B (419.7 KB <= 1.2 MB, 0 .wasm, 0 forge_specs/ entries), 1018/1018 Godot headless tests, audit:games-catalog, test:game-tooling, phase4-math-racers, skills tests, verify:game:all, verify:godot:live, tsc & build PASS',
    updated_at  = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'math-runner';
