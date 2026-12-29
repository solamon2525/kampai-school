-- 640_math_survivors_v6_docs.sql
-- Bump Math Survivors to v6.0.0 in educational_hub_items and game_docs.
-- Strictly idempotent and non-destructive.

UPDATE public.educational_hub_items
SET description      = 'อารีนาคณิตศาสตร์ Godot 4.4 v6.0: ดรอปสกิล 3 แท่นลงพื้นเดินชนเลือก 1 โดยไม่หยุดเกม, จับเวลาวิ่งตอบโจทย์คณิต (ไม่ตอบ=ผิด), ตอบผิดมอนแกร่งขึ้นและงดดรอปของ, 24 มอนสเตอร์ 6 ตระกูล, บอสอึดขึ้นพร้อมเกราะสมการหลายชั้น, อัปเลเวลท้าทายขึ้น และเอฟเฟกต์สกิล shader เต็มระบบ',
    build_version    = '6.0.0',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'math-survivors';

UPDATE public.game_docs d
SET version  = 'v6.0.0',
    features = ARRAY[
      'ดรอปสกิล 3 แท่นลงพื้นแบบ Zero-Pause (เลเวลอัป/หีบบอส) เดินชนเลือก 1 แท่นแล้วอีก 2 แท่นหายทันที รองรับคิวดรอป ย้ายตามเมื่ออยู่ไกล แยกเจ้าของ 2P และ Reroll บนพื้น (ปุ่ม R)',
      'ตัวจับเวลาวิ่งตอบโจทย์คณิต (14s/16s/18s ตามองก์ ลดต่ำสุด 12s ใน Endless) พร้อมแถบนับถอยหลัง + วงแหวนรอบลูกแก้ว + เรดาร์ขอบจอ (ไม่ตอบภายในเวลา = ตอบผิด)',
      'บทลงโทษตอบผิดแบบทบขั้น (wrong_penalty_tier 0–5): มอนบนฉากแกร่งขึ้นทันที (+25% HP) มอนเกิดใหม่ถึกและลดดาเมจมากขึ้น + ล็อกงดดรอป XP/ไอเทมจากมอนทั่วไปจนกว่าจะตอบถูก 1 ข้อ',
      '24 มอนสเตอร์ 6 ตระกูล (เพิ่มวงโคจร, หลอกพุ่ง, ปริซึม 3 แฉก, เสากันเกราะ, ลูกบาศก์แรงดึงดูด, ไฮดราตัวประกอบ) + 6 Elite Affix + เรทอัปเลเวลท้าทายขึ้น (110/140 XP, ×1.42+45)',
      '4 บอสอึดขึ้น ~2.4× (980–3400 HP) มีเกราะธรรมชาติ 16%–22%, เพดานดาเมจ Super Math, เกราะสมการ Phase 2 หลายชั้น (แตกครบเข้าช่วงเปราะบาง +25% 5 วิ) และ Boss Rush 240s',
      'อัปเกรดเอฟเฟกต์สกิล: shockwave_ring.gdshader 2 ชั้น, แสง BLEND_MODE_ADD, สายฟ้าฟันปลา 2 ชั้น, เลเซอร์ 3 ชั้น, Y-Sort, ขอบใส 1px, เรดาร์ขอบจอ และจัดระเบียบ HUD ไร้การทับซ้อน (360×800 / 1280×720)',
      'ครบ 3 โหมดมาตรฐาน (เดี่ยว 1P / ไร้สิ้นสุด / บอสรัช / 2P บนเครื่อง / ออนไลน์ KampaiVersus), Bestiary Codex 24 ตัว, 10-Node Talent Tree และ Cloud Save Supabase'
    ],
    notes    = 'Math Survivors v6.0.0 Gameplay, Visual & Polish Upgrade: Zero-pause 1-of-3 ground SkillPickup drops, math countdown timer (= wrong on timeout), wrong-answer fortification + loot lockout, 24 monsters, tougher multi-charge bosses, harder XP curve, upgraded shader/additive VFX, HUD & rendering bug fixes; 318/318 Godot headless tests, validate:math-survivors PASS, verify:game:all + verify:godot:live PASS, shared godot44.wasm',
    updated_at = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'math-survivors';
