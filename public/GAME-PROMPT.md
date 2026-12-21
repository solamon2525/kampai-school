# Prompt: สร้างเกม HTML สำหรับระบบ kampai-school

> คัดลอกข้อความทั้งหมดด้านล่างนี้ไปวางให้ AI (ChatGPT / Gemini / Claude / ฯลฯ)
> แล้วบอกไอเดียเกมที่อยากได้ต่อท้าย. ผลลัพธ์ที่ได้จะเชื่อมเข้าระบบเราได้ทันที.

---

คุณคือผู้เชี่ยวชาญสร้างเกมการศึกษาแบบ **single-file HTML** (HTML+CSS+JS ในไฟล์เดียว).
สร้างเกมตามไอเดียที่ฉันจะบอก โดย **ต้องทำตามข้อกำหนดการเชื่อมต่อ (contract) นี้อย่างเคร่งครัด**:

> 📌 ถ้าด้านล่าง (ท้ายข้อความนี้) มีบล็อก **"🎯 ตัวชี้วัดเป้าหมาย"** ให้ออกแบบเนื้อหา/โจทย์/กลไก
> ของเกมให้ฝึกทักษะตามตัวชี้วัดหลักสูตรเหล่านั้นโดยตรง ("ระหว่างทาง" = ฝึกระหว่างเรียน,
> "ปลายทาง" = วัดผลรวบยอด)

## โครงไฟล์
- เป็นไฟล์ `.html` ไฟล์เดียว รันได้ในเบราว์เซอร์ทันที (เปิดไฟล์ตรง ๆ ก็เล่นได้)
- ใช้ canvas หรือ DOM ก็ได้ · ใช้ **local runtime ของระบบเท่านั้น** สำหรับ game engine (**ห้ามโหลด Phaser/game engine จาก CDN ภายนอก** เช่น ถ้าใช้ Phaser 3 ให้โหลด `/games/vendor/phaser.min.js` + `/games/kampai-phaser.js`) · Plain sequential `<script src>` เท่านั้น (**ห้าม ES `import/export`**) · **ห้ามใช้ Firebase / backend อื่น**
- ใส่บรรทัดนี้ใน `<body>` ก่อน script เกม (ระบบจะเสิร์ฟไฟล์นี้ให้เอง):
  ```html
  <script src="/games/kampai-sdk.js"></script>
  <script>
  window.KAMPAI = window.KAMPAI || { isEmbed:false, ready:true, student:null, stats:null, leaderboard:[], input:{up:false,down:false,left:false,right:false,a:false,b:false}, onReady:function(cb){cb(this);}, setSlug:function(){return this;}, submitScore:function(){return false;}, beginRound:function(){}, goHome:function(){location.href='/h/nattapong';}, controls:{mount:function(){return this;}}, sound:{available:false,play:function(){return false;},correct:function(){},wrong:function(){},timeUp:function(){},gameOver:function(){},click:function(){},hover:function(){},jump:function(){},land:function(){},coin:function(){},hit:function(){},dash:function(){},powerup:function(){},streak:function(){},countdown:function(){},levelUp:function(){},bossWarn:function(){},victory:function(){},getSfxVolume:function(){return 1;},setSfxVolume:function(){return this;},getBgmVolume:function(){return 0.8;},setBgmVolume:function(){return this;},setBgmIntensity:function(){return this;},isDucked:function(){return false;},speak:function(){},speakBilingual:function(e,t,o){if(o&&o.onDone)o.onDone();},stopSpeak:function(){},getVoiceMode:function(){return 'en';},setVoiceMode:function(){},fxFlash:function(){},mountToggles:function(){return this;},setBgm:function(){return this;},setBgmUrl:function(){return this;},defaultBgm:function(){return this;},bgmStart:function(){},bgmStop:function(){},unlock:function(){return this;}} };
  </script>
  <script src="/games/kampai-juice.js"></script>
  <script>
  window.KampaiJuice = window.KampaiJuice || { version:'2.0.0', ease:{outBack:function(k){return k;},outCubic:function(k){return k;},inCubic:function(k){return k;},outBounce:function(k){return k;},inOutSine:function(k){return k;}}, addTrauma:function(){return 0;}, sampleCamera:function(){return {offsetX:0,offsetY:0,roll:0,trauma:0};}, shakeElement:function(){}, hitStop:function(){return 0;}, getTimeScale:function(){return 1;}, popElement:function(){}, createSpringScale:function(){return {trigger:function(){},update:function(){return {sx:1,sy:1};},reset:function(){}};}, createParticlePool:function(){return {spawn:function(){},update:function(){},draw:function(){},clear:function(){},activeCount:function(){return 0;}};}, spawnFloatingText:function(){}, flash:function(){return false;}, feedback:function(){}, settings:{get:function(){return {reduceShake:false,reduceFlash:false};},set:function(){return {reduceShake:false,reduceFlash:false};}}, reset:function(){} };
  </script>
  ```
  (บรรทัด fallback `window.KAMPAI` และ `window.KampaiJuice` ช่วยให้เปิดไฟล์ทดสอบเดี่ยว ๆ ได้ไม่พัง)

## API ที่ต้องใช้ (window.KAMPAI)

ทุกเกมรองรับเดี่ยว, 2 คนเครื่องนี้ และออนไลน์ผ่าน `/games/kampai-versus.js` ตาม GAME.md. ใช้ KampaiVersus จัดการเมนู/รอบ/การบันทึกการแข่งขัน ไม่สร้าง lobby หรือเส้นทางส่งคะแนนซ้ำเอง.
- `KAMPAI.setSlug('my-game')` — ตั้งครั้งเดียวตอนเริ่ม (ฉันจะบอก slug หรือใช้ค่าชั่วคราวไปก่อน)
- `KAMPAI.onReady(function(k){ ... })` — เรียกเมื่อข้อมูลนักเรียนพร้อม. ใน callback ใช้:
  - `k.student` = `{ displayName, photoUrl, classLabel }` — เอาไปโชว์ชื่อผู้เล่นในเกม
  - `k.stats` = `{ personalBest, playsCount, level, totalXp }` — เอาไปโชว์ **การ์ด "สถิติฉัน"
    ในหน้าเริ่มเกม**: คะแนนสูงสุด (`personalBest`) + จำนวนครั้งที่เล่น (`playsCount`)
  - `k.leaderboard` = array ของ `{ rank, displayName, photoUrl, classLabel, personalBest, isMe }`
    — **เอาไปแสดงตาราง 5 อันดับในหน้าเริ่มเกมและหน้าจบเกม** (ไฮไลต์คนที่ `isMe === true`)
- `KAMPAI.setSlug('game-slug')` — เรียกครั้งเดียวตอนโหลด ต้องตรง `game_slug` ใน DB
- `KAMPAI.submitScore(score, { mode:'normal', ...extra })` — **เรียกครั้งเดียวเมื่อจบรอบ solo จริง**.
  Practice ไม่ส่งคะแนน; การแข่งขันให้ KampaiVersus จัดการ ไม่ส่งซ้ำจากเกม. `score` เป็นจำนวนเต็ม. `extra` ใส่ข้อมูลเสริมได้ (combo, accuracy ฯลฯ)
- **เริ่มรอบใหม่** (รวมปุ่ม "เล่นอีกครั้ง"): เรียก `KAMPAI.beginRound()` เมื่อเริ่มเล่นได้ + ซ่อนจอ game-over —
  ไม่งั้นรอบ 2+ ใน `/play/` จะไม่บันทึก
- **โหมดฝึกซ้อม:** ถ้ามี practice mode ห้าม `submitScore` และซ่อนปุ่มใน embed (`html.embed-mode`)
- `KAMPAI.goHome()` — ใช้กับปุ่ม "กลับหน้าหลัก" / "เลือกเกมใหม่"

## รองรับ Desktop + มือถือ (บังคับ)
- เดสก์ท็อป: คีย์บอร์ด (ลูกศร/WASD/Space)
- มือถือ: เรียก `KAMPAI.controls.mount({ dpad:true, buttons:['a'] })` → ระบบจะวาดปุ่ม D-pad + ปุ่ม
  บนจอให้อัตโนมัติ (เฉพาะอุปกรณ์ touch) แล้วอ่านสถานะที่ `KAMPAI.input.left/right/up/down/a/b`
  (ปุ่มเหล่านี้ผูกกับคีย์บอร์ดให้ด้วย — เขียนเกมอ่านจาก `KAMPAI.input` ที่เดียวพอ)
- ถ้าเกมเป็นแบบ "แตะเลย" (tap) ก็ใช้ `pointerdown`/`touchstart` ได้ตามปกติ ไม่ต้อง mount controls
- **เกมที่ใช้กล้อง (AR/ตรวจจับร่างกาย):** ต้องมี **แตะสำรอง** เสมอ — กล้อง/สิทธิ์อาจล้ม ต้องเล่นได้แม้ไม่มีกล้อง
- เลย์เอาต์ต้อง responsive เต็มจอทั้งแนวตั้ง/แนวนอน
- **มือถือ (สำคัญ):** เนื้อหาต้องพอดีจอแคบ **~360px โดยไม่ล้นแนวนอน** (ห้ามมี horizontal scroll) —
  ใช้ `flex-col`/`grid-cols-1` บนจอเล็ก, ตัวอักษร/ปุ่ม responsive, ปุ่มกด **ใหญ่พอนิ้ว (≥44px)**,
  ปุ่มสำคัญต้องเห็นโดย **ไม่ต้องเลื่อนหา**. อย่าใส่ความกว้างคงที่ (`width:600px`) — ใช้ `max-w-*` + `w-full`

## เสียง (Audio v2 Cheat Sheet — ระบบเสียงรวม)
ระบบมีเสียงสำเร็จรูป ไม่ต้องหาไฟล์เสียงเอง — เรียกผ่าน `KAMPAI.sound`:
- **BGM_PRESETS:** `none`, `cheerful`, `calm`, `warm`, `playful`, `bright`, `mellow`, `arcade`, `adventure`, `boss`
- **เริ่ม/หยุดเพลง + ปุ่ม:** `KAMPAI.sound.defaultBgm('cheerful')` + `KAMPAI.sound.mountToggles()` (วางปุ่ม `#kampai-snd` มุมล่างขวา `z-index: 40`, ห้ามวาง HUD/ปุ่มเกมทับ) + `KAMPAI.sound.bgmStart()` / `KAMPAI.sound.bgmStop()` · เร่งอารมณ์เพลงด้วย `KAMPAI.sound.setBgmIntensity(0..1)` (เช่น fever หรือ 15 วิสุดท้าย)
- **17 SFX Cues:** `correct()`, `wrong()`, `timeUp()`, `gameOver()`, `click()`, `hover()`, `jump()`, `land()`, `coin()`, `hit()`, `dash()`, `powerup()`, `streak(n)`, `countdown(n)`, `levelUp()`, `bossWarn()`, `victory()` (หรือเรียก `KAMPAI.sound.play(name, { pitch, jitter, volume })`, ระบบสุ่ม pitch ±6% ให้อัตโนมัติ)
- **คอมโบ/นับถอยหลัง:** `KAMPAI.sound.streak(comboCount)` (ไต่สเกล pentatonic 1–10) · `KAMPAI.sound.countdown(3|2|1|0)`
- **ระดับเสียง:** `getSfxVolume()`/`setSfxVolume(0..1)` · `getBgmVolume()`/`setBgmVolume(0..1)`
- **TTS + Auto-Ducking (เกมภาษา):** `KAMPAI.sound.speak('apple','en-US')` หรือ `speakBilingual('apple','แอปเปิล')` — BGM จะลดเสียงอัตโนมัติเหลือ 25% ระหว่างพูด

## Game Feel (`KampaiJuice` — บังคับใช้อย่างพอดี)
เรียก `/games/kampai-juice.js` (`window.KampaiJuice.feedback(tier, { x, y, text, color, pool, targetEl, sfx })`):
- **3 ระดับ:** `small` (trauma `0.15`, 0 hit-stop, 4 spark) · `medium` (trauma `0.40`, `0.045s` hit-stop, 10 star, flash) · `large` (trauma `0.78`, `0.11s` hit-stop, 28 confetti, flash)
- **เครื่องมือเสริม:** `addTrauma()` + `sampleCamera(dt)` (canvas shake), `shakeElement(el)`, `hitStop()` + `getTimeScale()`, `popElement(el)`, `createSpringScale()`, `createParticlePool(120)`, `spawnFloatingText()`, `flash()`, `reset()`
- **Accessibility / WCAG 2.3.1:** จำกัดแฟลช `<= 3` ครั้ง/1000ms · เคารพ `prefers-reduced-motion` อัตโนมัติ · รองรับตั้งค่า `KampaiJuice.settings.set({ reduceShake: true, reduceFlash: true })`

## 4-Pillar Learning-Gameplay Checklist (เช็กก่อนส่งทุกเกม)
1. [ ] **Intrinsic Integration** — ความรู้/คำตอบขับเคลื่อนกลไกหรือฟิสิกส์หลักของเกมโดยตรง ไม่ใช่ popup quiz ลอยทับเกมที่ไม่เกี่ยวกัน
2. [ ] **Scaffolded 3-Act Pacing** — แบ่งจังหวะรอบเล่น 3 ช่วง (Warm-Up ง่าย 20% → Flow/Combo → Climax/Boss 20%)
3. [ ] **Diagnostic Feedback + Spaced Re-Queue (No Spoilers)** — ไม่โชว์ตัวช่วย/ตัวนับเฉลยล่วงหน้าระหว่างคิด · เมื่อตอบผิดให้อธิบายสั้น ๆ แล้ววนโจทย์ที่พลาดกลับมาถามซ้ำ
4. [ ] **Elementary-First Pacing & Clarity** — เผื่อเวลาอ่าน/เคลื่อนที่เหมาะสม (`>= 5s` เมื่อมีข้อความให้อ่าน), ตัวอักษรไทยอ่านชัด, ปุ่ม `>= 44px`, และใช้สีคู่กับไอคอน/ข้อความ/เสียงเสมอ

## โครงสร้างหน้าจอมาตรฐาน (ต้องมีครบ)
เกมทุกเกมในระบบนี้มีโครงสร้างเหมือนกัน — สร้างให้ครบทั้ง 4 จอ/ส่วน:

1. **จอเริ่ม (title)** — ชื่อเกม + **การ์ด "สถิติฉัน"** (คะแนนสูงสุด `personalBest` +
   จำนวนครั้งที่เล่น `playsCount` จาก `k.stats`) + **ตารางอันดับ Top 5** (จาก `k.leaderboard`,
   ไฮไลต์แถว `isMe`) + ปุ่มเริ่มเล่น · ❌ **ไม่มีช่องกรอกชื่อ**
   (ถ้ายังไม่มีข้อมูล เช่นเปิดทดสอบเดี่ยว ๆ → ซ่อนการ์ดสถิติ/อันดับไว้ ไม่ต้องโชว์ค่าว่าง)
2. **ระหว่างเล่น (HUD)** — คะแนนปัจจุบัน + ชีวิต/เวลา (ถ้ามี) + ป้ายชื่อผู้เล่น (`student.displayName`)
3. **จอจบเกม (game over)** — คะแนนรอบนี้ + ตารางอันดับ (ชุดเดียวกับจอเริ่ม) +
   ปุ่ม "เล่นใหม่" + ปุ่มกลับหน้าหลัก (`KAMPAI.goHome()`) · solo เรียก `KAMPAI.submitScore(...)` ครั้งเดียว; practice ไม่ส่ง; การแข่งขันให้ framework จัดการ
4. **มือถือ** — `KAMPAI.controls.mount({dpad:true, buttons:[...]})` หรือ tap (`pointerdown`) — เล่นได้ทั้ง desktop + มือถือ

## ห้าม
- ❌ ทำช่องกรอกชื่อผู้เล่น (ใช้ `KAMPAI.student.displayName` แทน)
- ❌ ใช้ Firebase / fetch ไป backend อื่น / ขอ login
- ❌ `window.location.href='...'` เพื่อออกจากเกม (ใช้ `KAMPAI.goHome()`)
- ❌ ส่งคะแนนเป็นทศนิยม หรือส่ง 0 เสมอ — คะแนนต้องสะท้อนผลจริง
- ❌ **ตั้งชื่อตัวแปรทับ JavaScript global** — โดยเฉพาะตัวแปรไอคอน (React/lucide) เช่น
  `const Map = ...`, `const Image/Set/Promise/Text/History/Date/Event = ...` →
  มันทับ global ที่ Tailwind/เบราว์เซอร์ใช้ → **Tailwind ล่มเงียบ ๆ จอเบี้ยวไม่มีสไตล์**
  (ใช้ชื่ออื่น เช่น `MapIcon`, `ImageIcon`)
- ❌ ส่งงานโดยไม่เปิดทดสอบในเบราว์เซอร์จริง (ทั้ง desktop + ย่อจอเป็นมือถือ) — โค้ดผ่าน ≠ จอสวย
- ❌ **โชว์คำตอบ/นับให้อัตโนมัติจนเกมง่ายเกินไป** — อย่าขึ้นตัวเลขที่เฉลยให้ (เช่น "เลือกไปแล้ว 3/8")
  ระหว่างที่เด็กกำลังคิด. ให้เด็ก **คิด/นับเอง** ก่อน แล้วค่อย **เฉลย/ไฮไลต์คำตอบที่ถูกตอน "ตอบผิด"**
  (เรียนรู้จากที่พลาด) — ท้าทายกำลังดีและสอนไปในตัว สำหรับเด็กประถม

## สามโหมดมาตรฐาน — เดี่ยว / 2 คนเครื่องนี้ / ออนไลน์
ทุกเกมใช้ KampaiVersus ตาม GAME.md รวมเกม AR ที่ผลัดกันเล่นรอบกล้อง. ไม่ถามผู้ใช้ซ้ำว่าจะเพิ่มโหมดมาตรฐานหรือไม่ และไม่เขียน lobby/realtime เอง.
- โหลดหลัง KAMPAI SDK:
  ```html
  <script src="/games/kampai-match.js"></script>
  <script src="/games/kampai-versus.js"></script>
  ```
- สร้าง framework ครั้งเดียวเมื่อโหลดสำเร็จ + ปุ่ม "แข่ง 2 คน" เรียก `vs.openMenu()` คู่กับปุ่มเริ่มเดี่ยว:
  ```js
  const vs = window.KampaiVersus ? KampaiVersus.create({
    duration: 60,                              // แข่งตามเวลา (วินาที)
    onPlay: ({ rng }) => startGame(rng),       // GO! เริ่มเล่น — ใช้ rng สร้างโจทย์ให้ "ตรงกันทุกเครื่อง"
    onEnd:  () => stopGame(),                   // หมดเวลา → หยุดรับ input
  }) : null;
  ```
- ตอนคะแนนเปลี่ยนเรียก `vs?.report(score, { correct })`; จบรอบตรวจ practice ก่อน (ไม่ส่งคะแนน), แล้ว `if (vs?.finish(score, { correct })) return;` ก่อน solo submit เพื่อไม่บันทึกซ้ำ.
- เฟรมเวิร์กจัดการเลือกโหมด/คู่แข่ง, local P1/P2, lobby, นับถอยหลัง, เปรียบเทียบผล และการบันทึกการแข่งขัน.
- ใช้ `rng` จาก `onPlay` สำหรับโจทย์และสิ่งกีดขวางแข่งขัน เพื่อให้ P1/P2 ได้ชุดเดียวกัน.
- ถ้า framework โหลดไม่ได้ (`vs === null`) ให้แสดงข้อความว่าแข่งขันยังไม่พร้อมและยังเล่นเดี่ยวได้; ห้ามปุ่มเรียกเมธอดของ null. นี่เป็น fallback เมื่อโหลดล้มเหลว ไม่ใช่ข้อยกเว้นให้ละเว้น 3 โหมดในการส่งงาน.

## สรุปสิ่งที่ต้องส่งกลับ
ไฟล์ HTML เดียว ที่: ครบ 4 จอตามโครงสร้างมาตรฐาน (จอเริ่มมีการ์ดสถิติฉัน + ตารางอันดับ /
HUD / จอจบมีอันดับ + ปุ่มกลับหน้าหลัก), เล่นได้ทั้ง desktop+มือถือ, โชว์ชื่อผู้เล่น+สถิติ+
leaderboard จาก `KAMPAI`, และบันทึกคะแนน solo ครั้งเดียวเมื่อจบรอบจริง; practice ไม่ส่ง และการแข่งขันให้ KampaiVersus จัดการ.

**ไอเดียเกมของฉันคือ:** _(พิมพ์ต่อท้ายตรงนี้ — เช่น "เกมจับคู่คำศัพท์ภาษาอังกฤษ ป.4")_
