-- 644_math_survivors_v7_ui_docs.sql
-- Bump Math Survivors to v7.0.0 (Production Vampire Survivors UX/UI — Royal-Gothic Arcade)
-- in educational_hub_items and game_docs. Strictly idempotent and non-destructive.

UPDATE public.educational_hub_items
SET description      = 'อารีนาคณิตศาสตร์ Godot 4.4 v7.0 (Vampire Survivors Edition): โฉมใหม่ Royal-Gothic Arcade เต็มรูปแบบ — แถบ EXP เต็มขอบบน 100vw, ตาราง 6+6 ช่องอาวุธ/ไอเทม, หลอด HP ใต้เท้าฮีโร่, แบนเนอร์ฉลองวิวัฒนาการ/หีบบอสแบบ Zero-Pause 100%, หน้าพักรบ 3 คอลัมน์พร้อมคัมภีร์สูตรผสม & สวิตช์ปิดเลขดาเมจ, ตาราง PowerUp คืนแต้มฟรี 100% และสรุปตาราง Weapon DPS 2 คอลัมน์',
    build_version    = '7.0.0',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'math-survivors';

UPDATE public.game_docs d
SET version  = 'v7.0.0',
    features = ARRAY[
      'Production Vampire Survivors UX/UI (Royal-Gothic Arcade): โทน Obsidian-Navy + กรอบ Bevel ทอง + ตัวเลข tabular-nums คอนทราสต์ >= 4.5:1 พร้อม Arcade Screen Stack (Title Hub 1-Click Start -> Character Select 7 อาชีพ + แผง Stat 5 แกน -> Stage & Mode Select 4 ชีวนิเวศ)',
      'Minimalist Perimeter Live HUD (เปิดพื้นที่กลางจอ > 85%): แถบ EXP เต็มขอบบน 100vw + ป้าย LV.X, ตาราง 6+6 Dual-Row Bevel Slot Matrix (อาวุธ 6 ช่อง + Passive/Relic 6 ช่อง) มุมซ้ายบน, ตัวจับเวลากลางจอขนาดใหญ่, หลอด Diegetic Micro HP + Barrier ใต้เท้าฮีโร่ และคงระยะปลอดภัยปุ่มล่าง >= 76px',
      'Zero-Pause 100%: คงระบบดรอปสกิล 3 แท่นลงพื้นเดินชนเลือก 1 (ปุ่ม R รีสกิล) + แบนเนอร์ฉลอง Sunburst Celebration Banner แบบไม่หยุดเวลาและไม่บังการควบคุมเมื่อวิวัฒนาการอาวุธ/เปิดหีบบอส/โค่นบอส (รองรับ Reduce Flash WCAG 2.3.1)',
      '3-Column Tactical Pause Modal: คอลัมน์ซ้ายแสดง 9 ค่าพลังสด (HP, เกราะ, ความเร็ว, พลังโจมตี, รัศมี, คูลดาวน์, คริติคอล, ระยะดูดเพชร, คำสาปมอนอึด), กลางแสดง Grimoire Evolution Cookbook 8 สูตรผสมแบบไฮไลต์คู่ที่ถือ + แผนที่ย่อ, ขวาปรับเสียง BGM/SFX + ลดสั่น/ลดแฟลช + สวิตช์เปิด-ปิดตัวเลขดาเมจ (และแถบแท็บ+ปุ่มเล่นต่อถาวรบนมือถือ)',
      'PowerUp Bevel Grid + คืนแต้มฟรี 100% (Refund All): อัปเกรดพรสวรรค์ถาวร 10 โหนดพร้อมแผง Inspector และปุ่มคืน Shards เต็มจำนวน 100% ซิงก์ Cloud Save Supabase อัตโนมัติ (ปิดโบนัสในโหมดแข่งขันออนไลน์/2P แข่งกันเพื่อความยุติธรรม)',
      '2-Column Production Results DPS Ledger: สรุปผลและอันดับคู่ตาราง Weapon DPS เต็มรูปแบบ, บทวิเคราะห์ความแม่นยำคณิตศาสตร์รายหัวข้อ และรายการทบทวนข้อที่ตอบผิด',
      'ครบเนื้อหา v6.0+ ทุกส่วน: 24 มอนสเตอร์ 6 ตระกูล, 4 บอสหลายเฟสเกราะสมการหลายชั้น, จับเวลาวิ่งตอบโจทย์คณิต, บทลงโทษตอบผิดมอนแกร่งขึ้น/งดดรอปของ และครบ 3 โหมดมาตรฐาน (เดี่ยว/ไร้สิ้นสุด/บอสรัช/2P/ออนไลน์ KampaiVersus)'
    ],
    notes    = 'Math Survivors v7.0.0 Production Vampire Survivors UX/UI Overhaul (Royal-Gothic Arcade): vs-ui.js ScreenStack + 100vw XP bar + 6+6 Slot Matrix + Diegetic Hero Micro HP/Barrier bar + Non-blocking Sunburst Celebration Banner + 3-Column Tactical Pause (9 live stats, interactive Grimoire Cookbook, Damage Numbers toggle) + Refundable PowerUp Grid (100% free refund synced to Cloud Save) + 2-Column Results DPS Ledger; 327/327 Godot headless tests, validate:math-survivors PASS, verify:game:all + verify:godot:live PASS, 4-viewport Playwright visual sweep (360x800, 768x1024, 1280x720, 1920x1080) 19/19 PASS with 0 errors',
    updated_at = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'math-survivors';
