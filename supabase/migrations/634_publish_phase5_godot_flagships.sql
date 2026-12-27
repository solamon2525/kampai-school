-- 634_publish_phase5_godot_flagships.sql
-- Publish the 4 Phase 5 cross-subject Godot 4.4.1 flagships now that all 6 .pck packs
-- (with bundled Thai font assets/fonts/thai_bold.ttf) are exported, pass 832/832 headless
-- Godot tests, pass godot-pck-budget & godot-no-duplicate-wasm, and boot live in WebGL2
-- (verify:godot:live godotReady: true, errors: []).
-- Strictly idempotent and non-destructive; preserves immutable migrations 632 & 633.

UPDATE public.educational_hub_items
SET is_published = true,
    updated_at   = now()
WHERE is_published IS DISTINCT FROM true
  AND game_slug IN (
    'word-dungeon-quest',
    'eco-tower-defense',
    'cyber-bot-factory',
    'siam-voyage-chronicle'
  );

UPDATE public.game_docs d
SET notes = CASE i.game_slug
      WHEN 'math-survivors' THEN
        'Phase 5 exported with Godot 4.4.1 CLI: math_survivors.pck (477 KB), 121/121 headless tests & verify:godot:live PASS (godotReady: true, shared godot44.wasm)'
      WHEN 'thai-mario-vocab' THEN
        'Phase 5 exported with Godot 4.4.1 CLI: thai_mario.pck (290 KB), 12/12 headless tests & verify:godot:live PASS (godotReady: true, shared godot44.wasm)'
      WHEN 'word-dungeon-quest' THEN
        'Phase 5 Wave 5A published: word_dungeon_quest.pck (271 KB, Thai font bundled), 20/20 headless tests & verify:godot:live PASS (godotReady: true, shared godot44.wasm)'
      WHEN 'eco-tower-defense' THEN
        'Phase 5 Wave 5A published: eco_tower_defense.pck (277 KB, Thai font bundled), 22/22 headless tests & verify:godot:live PASS (godotReady: true, shared godot44.wasm)'
      WHEN 'cyber-bot-factory' THEN
        'Phase 5 Wave 5B published: cyber_bot_factory.pck (276 KB, Thai font bundled), 328/328 headless tests & verify:godot:live PASS (godotReady: true, shared godot44.wasm)'
      WHEN 'siam-voyage-chronicle' THEN
        'Phase 5 Wave 5B published: siam_voyage_chronicle.pck (277 KB, Thai font bundled), 329/329 headless tests & verify:godot:live PASS (godotReady: true, shared godot44.wasm)'
      ELSE d.notes
    END,
    updated_at = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug IN (
    'math-survivors',
    'thai-mario-vocab',
    'word-dungeon-quest',
    'eco-tower-defense',
    'cyber-bot-factory',
    'siam-voyage-chronicle'
  );
