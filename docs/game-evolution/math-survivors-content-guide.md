# Math Survivors v7.0 — Live-Ops, UX/UI & Long-Term Content Update Guide

คู่มือสำหรับทีมพัฒนาและครูผู้สอนในการดูแลและต่อยอด **Math Survivors v7.0 (Vampire Survivors Edition · Royal-Gothic Arcade)** ทั้งด้านเนื้อหา Data-Driven (`res://data/*.json`) และระบบ UX/UI ระดับโปรดักชั่น (`vs-ui.js` + Godot 4.4.1 telemetry)

---

## 1. สถาปัตยกรรม Data-Driven (`res://data/*.json`)

ระบบเนื้อหาทั้งหมดถูกแยกออกจากโค้ดลอจิกหลักและโหลดผ่าน `ContentRegistry` autoload (`godot-projects/math-survivors/autoload/content_registry.gd`):

| ไฟล์ JSON | เนื้อหาที่ควบคุม | จำนวนปัจจุบัน (v7.0) |
|---|---|---|
| `data/monsters.json` | สถิติ พฤติกรรม (`behavior`), `behavior_params`, น้ำหนักการเกิดแต่ละองก์, คำใบ้ Codex | **24 แบบ (6 ตระกูล × 4)** |
| `data/bosses.json` | บอสหลายเฟส, เกณฑ์ Phase 2 (`phase2_threshold`), เกราะธรรมชาติ (`armor_reduction`), จำนวนเกราะสมการ (`shield_charges`), รูปแบบการโจมตี P1/P2 | **4 บอส** |
| `data/affixes.json` | Elite Affix (`swift`, `armored`, `vortex`, `splitter`, `thorns`, `scholar`) | **6 Affix** |
| `data/relics.json` | วัตถุโบราณแบบสะสมได้ (`stat_mods`) + ความหายาก | **15 ชิ้น** |
| `data/biomes.json` | แถว TileSet (`row`), เพลง BGM, ตัวคูณคะแนน, เสาหิน, อุปสรรคฉาก | **4 ชีวนิเวศ** |
| `data/weapons.json` | อาวุธรอง 8 สาย + คู่ผสม Evolution 8 สาย + Passive 4 สาย | **8 อาวุธ + 4 Passive** |
| `data/events.json` | กิจกรรมกลางสนาม (`wisdom_obelisk`, `cursed_altar`, `treasure_sprint`, `swarm_eclipse`) | **4 กิจกรรม** |
| `data/seasons.json` | แพตช์ฤดูกาล (เปิดเทอม, วันวิทย์-คณิต, ฤดูหนาว, สัปดาห์สอบ) | **4 ฤดูกาล** |

---

## 2. กติกาเกมเพลย์และสถาปัตยกรรม UX/UI ใน v7.0

- **Production Royal-Gothic Arcade UI (`public/games/math/math-survivors/vs-ui.js`):**
  - **Arcade Screen Stack (`#screen-title` → `#screen-chars` → `#screen-stage`):** แยกงานชัดเจน One Dominant Task ต่อหน้า พร้อมปุ่ม `▶ เริ่มลุยด่วน (1 คลิก)` บนหน้าแรก, Focus Memory + Focus-Trap และกด `Esc` ย้อนกลับได้ทุกหน้าจอ
  - **Minimalist Perimeter Live HUD (เปิดกลางจอ > 85%):** แถบ EXP เต็มขอบบน `100vw` (`#vs-xp-edge`) + ป้าย `LV.X`, ตาราง `6+6` Dual-Row Bevel Slot Matrix (`#vs-slot-matrix`) มุมซ้ายบน (6 อาวุธ + 6 Passive/Relic พร้อม Level Pips & ขอบทอง Evo), ตัวจับเวลากลางจอขนาดใหญ่ และ **Diegetic Micro HP + Barrier Bar (`hero.gd`)** ใต้เท้าตัวละครโดยตรง
  - **100% Zero-Pause Celebration Banner (`#vs-celebration-banner`):** แบนเนอร์ Sunburst แบบไม่หยุดเวลา (`pointer-events: none`, รองรับ `reduceFlash` WCAG 2.3.1) แสดงผลเมื่อเกิดอาวุธวิวัฒนาการ, เปิดหีบบอส, เก็บ Relic Chest หรือโค่นบอส
  - **3-Column Tactical Pause (`#pause-modal`):** คอลัมน์ซ้ายแสดง `9 Live Stats` (`liveStats` จาก `game_state.gd`), คอลัมน์กลางแสดง **Grimoire Evolution Cookbook** (ไฮไลต์อาวุธ/คู่ผสมที่ถืออยู่และสถานะ `★ EVO!` / `⚡ พร้อม!`) + Stage Radar, คอลัมน์ขวาแสดงตัวปรับเสียง BGM/SFX, `Reduce Shake`, `Reduce Flash`, สวิตช์ **`แสดงตัวเลขดาเมจ`** (`showDamageNumbers` ซิงก์ `KampaiBridge` -> `ArenaObjectPool.spawn_damage_popup`) และคีย์ลัดควบคุม พร้อม persistent footer bar ให้กด `▶ เล่นต่อ` ได้จากทุกแท็บบนมือถือ
  - **Refundable PowerUp Grid (`#talents-modal`):** ตาราง Bevel 10 โหนด + แผง Inspector + ปุ่ม **`🔄 คืนแต้มฟรี 100%`** (`__refundAllTalents`) คืน Shards ครบทุกแต้มและซิงก์ Cloud Save อัตโนมัติ (เพดานรวมสูงสุด 2,475 Shards ผ่านเกณฑ์ RPC guard <= 5,000)
  - **2-Column Production Results DPS Ledger (`#gameover-screen`):** สรุปผลและอันดับคู่ตาราง Weapon DPS เต็มรูปแบบ + ความแม่นยำคณิตรายหัวข้อ + ทบทวนข้อที่พลาด

- **Zero-Pause World-Space 3-Skill Drops (`scripts/skill_pickup.gd`):** เมื่อเลเวลอัปหรือเปิดหีบบอส เกมจะดรอปแท่นสกิล 3 แท่นลงพื้นสนามโดยไม่หยุดเวลา เดินชน 1 แท่นเพื่อรับสกิลทันทีและอีก 2 แท่นจะสลายหายไป รองรับคิวดรอปซ้อน การย้ายแท่นตามเมื่ออยู่ห่างเกิน 460px การแยกสิทธิ์เจ้าของ 2P (`P1`/`P2`) และปุ่ม/คีย์ลัด `R` เพื่อสุ่มสกิลบนพื้นใหม่โดยไม่บังหน้าจอ
- **Math Countdown Timer (`ไม่ตอบ = ตอบผิด`):** โจทย์คณิตทุกข้อมีเวลานับถอยหลัง `14s` (องก์ 1 / ป.4), `16s` (องก์ 2 / ป.5), `18s` (องก์ 3 / ป.6) และลดลงต่ำสุด `12s` ในรอบ Endless หากหมดเวลาจะเข้าเส้นทางเดียวกับตอบผิด (`_resolve_math_wrong(..., true)`)
- **Wrong-Answer Fortification & No-Drop Curse:** ตอบผิดหรือหมดเวลาจะทำให้มอนสเตอร์บนฉากแกร่งขึ้นทันที (`+25%` Max/Current HP + ขอบหลอดเลือดแดง บอสได้เกราะชั่วคราว `+8%`), เพิ่มระดับคำสาป `wrong_penalty_tier` (`0..5`, `+20%` HP และ `+7%` ลดดาเมจต่อขั้น ลด 1 ขั้นเมื่อตอบถูกและล้างหมดเมื่อตอบถูก 2 ข้อติด) และล็อกไม่ให้มอนสเตอร์ทั่วไปดรอป XP Gem หรือ Field Item (`loot_locked = true`) จนกว่าจะตอบถูก 1 ข้อ (หีบบอสยังดรอปตามปกติ)
- **Tougher Bosses & Harder XP Curve:** บอสมี HP พื้นฐาน `980 / 1650 / 2500 / 3400`, เกราะธรรมชาติ `16%–22%`, เพดานดาเมจ Super Math `12%–14%` Max HP, เกราะสมการ Phase 2 แบบหลายชั้น (`1` ชั้นในองก์ 1 และ `2` ชั้นในองก์ 2–4 พร้อมช่วงเปราะบาง 5 วินาที `+25%` ดาเมจเมื่อแตกครบ) ส่วน XP เริ่มต้น `110` (1P) / `140` (2P) และโต `round(need * 1.42 + 45)`
- **Visual VFX & Display Polish:** ใช้ `shockwave_ring.gdshader`, `BLEND_MODE_ADD` แสงสกิล, `YSortRoot` จัดลำดับความลึก, `RadarLayer` ชี้ขอบจอลูกแก้วคณิต/แท่นสกิล/หีบบอส, ขอบใส 1px กัน shader ตัดขอบ, และ Flex HUD stack รองรับ 360×800 และ 1280×720

---

## 3. วิธีเพิ่มเนื้อหาใหม่ใน 10 นาที

### 3.1 เพิ่มมอนสเตอร์ใหม่
1. เพิ่มสไปรต์ 2 เฟรม (`<id>_0`, `<id>_1`) พร้อม padding ใส 1px ใน `godot-projects/math-survivors/scripts/art/monster_sprites.gd`
2. เพิ่มรายการใหม่ใน `godot-projects/math-survivors/data/monsters.json` โดยเลือก `behavior` ที่มีอยู่แล้ว (`hopper`, `splitter`, `zigzag`, `flanker`, `charger`, `bruiser`, `ranged`, `artillery`, `sniper`, `shielded`, `healer`, `summoner`, `bomber`, `teleporter`, `trail_hazard`, `prime_armor`, `twin_link`, `treasure_flee`, `orbiter`, `dash_feint`, `spread_caster`, `aura_buffer`, `gravity_well`, `hydra_phase`) หรือเพิ่มเคสใหม่ใน `scripts/enemy.gd`
3. เพิ่มข้อมูล Codex ใน `public/games/math/math-survivors/data.js` (`GAME_DATA.MONSTERS`)

### 3.2 เพิ่มบอสหรือ Relic ใหม่
- **บอสใหม่:** เพิ่มสไปรต์ 3× ใน `monster_sprites.gd` → เพิ่ม entry ใน `data/bosses.json` (ระบุ `armor_reduction` และ `shield_charges`) → เพิ่มใน `GAME_DATA.BOSSES`
- **Relic ใหม่:** เพิ่ม entry ใน `data/relics.json` → ผูกผลลัพธ์ใน `autoload/game_state.gd` / `scripts/systems/combat_system.gd` → เพิ่มใน `GAME_DATA.RELICS`

### 3.3 สลับกิจกรรมฤดูกาล (Seasonal Live-Ops)
แก้ค่า `"active_season"` ใน `godot-projects/math-survivors/data/seasons.json` เป็น `back_to_school`, `math_day_festival`, `winter_glacier_fest`, หรือ `exam_booster`

---

## 4. เช็กลิสต์ก่อนปล่อยแพตช์ทุกครั้ง (Release Pipeline)

```powershell
# ระบุตำแหน่ง Godot 4.4.1 CLI หากไม่ได้อยู่ใน PATH
$env:GODOT_BIN = "C:\Users\Administrator\AppData\Local\Godot\bin\Godot_v4.4.1-stable_win64_console.exe"

# 1. ตรวจสอบความสมบูรณ์ของ JSON, Sprite Keys และ Web Codex Parity
pnpm validate:math-survivors

# 2. ตรวจ Shader Compile และรัน Headless Unit & Balance Tests (327+ assertions)
& $env:GODOT_BIN --headless --path godot-projects\math-survivors --script res://shaders/compile_shaders.gd
& $env:GODOT_BIN --headless --path godot-projects\math-survivors --script res://tests/test_runner.gd

# 3. Export เฉพาะ math_survivors.pck (ต้อง <= 2 MB และห้ามมี .wasm ซ้ำ)
pnpm export:math-survivors

# 4. ตรวจ Budget, Shared WASM, Contract, Browser Live WebGL2 และ Vite Build
node tests/godot-pck-budget.test.mjs
node tests/godot-no-duplicate-wasm.test.mjs
pnpm verify:game:all -- public/games/math/math-survivors
pnpm verify:godot:live -- public/games/math/math-survivors
npx tsc --noEmit
pnpm build
```

---

## 5. แผนอัปเดตระยะยาว (Roadmap v7.1+)

| เวอร์ชัน | หัวข้ออัปเดต | สิ่งที่ต่อยอดได้ทันที |
|---|---|---|
| **v7.1** | **Classroom Teacher Challenge** | ครูเลือกหัวข้อ/ระดับชั้นและแชร์รหัส Seed รายคาบเรียน + ดูรายงานข้อที่เด็กพลาดสูงสุด |
| **v7.2** | **Biome 5 + Hero #8 (Geometry Architect)** | เพิ่มแถวที่ 5 ใน `make_tileset.gd` + อาชีพสร้างกำแพงเรขาคณิต & สะท้อนเลเซอร์ |
| **v7.3** | **Weekly Mutator & Seasonal Leaderboard** | หมุนเวียนกฎพิเศษรายสัปดาห์ผ่าน `data/seasons.json` (เช่น Double Elites, Prime Storm) |
| **v8.0** | **Online 4-Player Co-op Raid Boss** | ขยาย `KampaiVersus` สู่โหมดร่วมมือตีบอสโลก (World Raid) ใช้เอนจิน `CombatSystem` + `Boss Phase 2` เดิม |
