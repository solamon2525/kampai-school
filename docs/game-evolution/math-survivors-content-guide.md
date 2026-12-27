# Math Survivors v5.0 — Live-Ops & Long-Term Content Update Guide

คู่มือสำหรับทีมพัฒนาและครูผู้สอนในการเพิ่มมอนสเตอร์ บอส วัตถุโบราณ (Relic) อาวุธ ชีวนิเวศ (Biome) และกิจกรรมตามฤดูกาลให้กับ **Math Survivors** ในระยะยาว โดยไม่กระทบโครงสร้างเอนจินหลัก

---

## 1. สถาปัตยกรรม Data-Driven (`res://data/*.json`)

ระบบเนื้อหาทั้งหมดถูกแยกออกจากโค้ดลอจิกหลักและโหลดผ่าน `ContentRegistry` autoload (`godot-projects/math-survivors/autoload/content_registry.gd`):

| ไฟล์ JSON | เนื้อหาที่ควบคุม | จำนวนปัจจุบัน (v5.0) |
|---|---|---|
| `data/monsters.json` | สถิติ พฤติกรรม (`behavior`), `behavior_params`, น้ำหนักการเกิดแต่ละองก์, คำใบ้ Codex | **18 แบบ (6 ตระกูล)** |
| `data/bosses.json` | บอสหลายเฟส, เกณฑ์ Phase 2 (`phase2_threshold`), รูปแบบการโจมตี P1/P2 | **4 บอส** |
| `data/affixes.json` | Elite Affix (`swift`, `armored`, `vortex`, `splitter`, `thorns`, `scholar`) | **6 Affix** |
| `data/relics.json` | วัตถุโบราณแบบสะสมได้ (`stat_mods`) + ความหายาก | **15 ชิ้น** |
| `data/biomes.json` | แถว TileSet (`row`), เพลง BGM, ตัวคูณคะแนน, เสาหิน, อุปสรรคฉาก | **4 ชีวนิเวศ** |
| `data/weapons.json` | อาวุธรอง 8 สาย + คู่ผสม Evolution 8 สาย + Passive 4 สาย | **8 อาวุธ + 4 Passive** |
| `data/events.json` | กิจกรรมกลางสนาม (`wisdom_obelisk`, `cursed_altar`, `treasure_sprint`, `swarm_eclipse`) | **4 กิจกรรม** |
| `data/seasons.json` | แพตช์ฤดูกาล (เปิดเทอม, วันวิทย์-คณิต, ฤดูหนาว, สัปดาห์สอบ) | **4 ฤดูกาล** |

---

## 2. วิธีเพิ่มเนื้อหาใหม่ใน 10 นาที

### 2.1 เพิ่มมอนสเตอร์ใหม่
1. เพิ่มสไปรต์ 2 เฟรม (`<id>_0`, `<id>_1`) ใน `godot-projects/math-survivors/scripts/art/monster_sprites.gd`
2. เพิ่มรายการใหม่ใน `godot-projects/math-survivors/data/monsters.json` โดยเลือก `behavior` ที่มีอยู่แล้ว (`hopper`, `splitter`, `zigzag`, `flanker`, `charger`, `bruiser`, `ranged`, `artillery`, `sniper`, `shielded`, `healer`, `summoner`, `bomber`, `teleporter`, `trail_hazard`, `prime_armor`, `twin_link`, `treasure_flee`) หรือเพิ่มเคสใหม่ใน `scripts/enemy.gd`
3. เพิ่มข้อมูล Codex ใน `public/games/math/math-survivors/data.js` (`GAME_DATA.MONSTERS`)

### 2.2 เพิ่มบอสหรือ Relic ใหม่
- **บอสใหม่:** เพิ่มสไปรต์ 3× ใน `monster_sprites.gd` → เพิ่ม entry ใน `data/bosses.json` → เพิ่มใน `GAME_DATA.BOSSES`
- **Relic ใหม่:** เพิ่ม entry ใน `data/relics.json` → ผูกผลลัพธ์ใน `autoload/game_state.gd` / `scripts/systems/combat_system.gd` → เพิ่มใน `GAME_DATA.RELICS`

### 2.3 สลับกิจกรรมฤดูกาล (Seasonal Live-Ops)
แก้ค่า `"active_season"` ใน `godot-projects/math-survivors/data/seasons.json` เป็น `back_to_school`, `math_day_festival`, `winter_glacier_fest`, หรือ `exam_booster`

---

## 3. เช็กลิสต์ก่อนปล่อยแพตช์ทุกครั้ง (Release Pipeline)

```powershell
# 1. ตรวจสอบความสมบูรณ์ของ JSON, Sprite Keys และ Web Codex Parity
pnpm validate:math-survivors

# 2. รัน Headless Unit & Balance Tests (260+ assertions)
& "C:\Godot\Godot_v4.4.1-stable_win64_console.exe" --headless --path godot-projects\math-survivors --script res://tests/test_runner.gd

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

## 4. แผนอัปเดตระยะยาว (Roadmap v5.1 → v6.0)

| เวอร์ชัน | หัวข้ออัปเดต | สิ่งที่ต่อยอดได้ทันที |
|---|---|---|
| **v5.1** | **Classroom Teacher Challenge** | ครูเลือกหัวข้อ/ระดับชั้นและแชร์รหัส Seed รายคาบเรียน + ดูรายงานข้อที่เด็กพลาดสูงสุด |
| **v5.2** | **Biome 5 + Hero #8 (Geometry Architect)** | เพิ่มแถวที่ 5 ใน `make_tileset.gd` + อาชีพสร้างกำแพงเรขาคณิต & สะท้อนเลเซอร์ |
| **v5.3** | **Weekly Mutator & Seasonal Leaderboard** | หมุนเวียนกฎพิเศษรายสัปดาห์ผ่าน `data/seasons.json` (เช่น Double Elites, Prime Storm) |
| **v6.0** | **Online 4-Player Co-op Raid Boss** | ขยาย `KampaiVersus` สู่โหมดร่วมมือตีบอสโลก (World Raid) ใช้เอนจิน `CombatSystem` + `Boss Phase 2` เดิม |
