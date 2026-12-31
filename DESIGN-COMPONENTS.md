# DESIGN-COMPONENTS.md — Component Specs + Migration

## Vocabulary Hub category gallery — v2.8.0

- Menu only: light navy/gold surfaces, Sarabun, generated 3D WebP covers for 29 categories plus starred words. Covers use `object-fit: contain`; Thai/English names remain live text. This user-approved raster exception is limited to these category covers.
- Large / standard / compact grids: 1280px = 3/4/5 columns, 1920px = 4/5/6, phone = 1/2/2. Large is default; view preference is local. Starred is always first. Labels wrap, controls are at least 44px, and keyboard focus remains visible.
- Admin edit mode exposes drag handles and previous/next controls; pointer capture supports touch and edge auto-scroll. Save publishes globally; cancel discards; reset changes the draft until saved. Errors preserve the draft.
- `vocab_hub_category_order` stores a JSON slug array in `school_settings`. Existing RLS allows public reads and admin-only writes. Service + React Query own data access; the HTML menu only exchanges validated same-origin/source messages with its wrapper. No credentials enter game messages.
- `/play/vocab-hub` opens the learning menu without student-code entry. Exercises show immediate feedback but do not persist scores or XP; the former dashboard URL redirects back to the menu. Direct production HTML links redirect there with the category hash. Local standalone previews remain supported.
- Pronunciation buttons in every topic use at least 44 × 44px touch targets. Taps start speech synchronously and repeated taps replay; only the current request can continue the English/Thai sequence. A selected-voice error retries once with the browser's default voice for the same language, then shows a four-second error message. Touch hover never triggers audio. No student score is submitted.
- Audio regression checks: `node scripts/test-vocab-hub-mobile-speech.mjs` (mocked Web Speech callbacks) and `node scripts/test-vocab-hub-mobile-browser.mjs` (all 29 topics at 360/1280/1920). Physical Android Chrome listening still requires a device check.
- Verification: `node scripts/test-vocab-hub-order.mjs`, `node scripts/test-vocab-hub-menu.mjs`, game aggregate verifier, app build, and rollback-only SQL role tests. Harness persistence is simulated; database RLS is verified separately.

> Companion to [`DESIGN.md`](./DESIGN.md). อ่านไฟล์นี้เมื่อ:
> - กำลัง implement component ตาม spec (Hero/Card/Button/AdminSidebar/AdminTable)
> - ต้องตรวจ replacement mapping (purple → green token)
> - ต้องการ AI Hard Rules version ละเอียด
> - กำลัง migrate ไฟล์ legacy ที่มี hardcoded purple

DESIGN.md ครอบคลุม: theme, palette, contrast, typography, UX rules 14.x, spacing, verification commands

---

## 1. Frontend Components (specs)

### โรงละครถอดหน้ากากตัวสะกด (Consonant Mask-Off Studio / ThaiSpellingDecoder) — v2.8.15

คอมโพเนนต์โรงละครโต้ตอบ (Interactive Theater Studio) สำหรับถอดรหัสตัวสะกดไม่ตรงมาตรา (แม่กด, แม่กน, แม่กบ, แม่กก) ในสื่อการสอนภาษาไทย (Thai Vocab Hub):

- **จุดประสงค์และการใช้งาน (Purpose & Usage):**
  - นวัตกรรมสื่อการสอนถอดรหัสคำศัพท์ที่มีตัวสะกดไม่ตรงมาตรา 200 คำ แบ่งตาม 4 มาตราตัวสะกดหลัก
  - เข้าถึงผ่านปุ่ม `🎭 ถอดหน้ากากตัวสะกด` (`#btn-decoder-theater-toggle`) ในแถบเครื่องมือหลักของคลังคำศัพท์ หรือเรียกผ่าน `window.ThaiSpellingDecoder.open(wordOrIndex)`
- **สถาปัตยกรรม 3 ขั้นตอน (3-Step Theater Progression):**
  - **Step 1 (คำรูปจริง ตัวสะกดสวมหน้ากาก):** แสดงคำศัพท์ตามรูปเขียนจริง ไฮไลต์ตัวสะกดด้วยขอบเส้นประและไอคอนหน้ากากปริศนา 🎭 (`.mask-surface-char`)
  - **Step 2 (แว่นสแกนเสียง X-Ray):** เอฟเฟกต์แว่นสแกนเสียงเรดาร์/เลเซอร์สแกนหาเสียงแม่ตรง (`.mask-scan-xray`) พร้อมป้ายเฉลยเสียงเรืองแสง
  - **Step 3 (ถอดหน้ากากเสียงแม่ตรงสีทอง! ✨):** ถอดหน้ากากแปลงร่างเป็นตัวสะกดแม่ตรงสีทองประกาย (`.mask-unmasked-sound`) พร้อมคำอ่านในวงเล็บและเสียงอ่านแจกลูกคำ
- **เวทีและปุ่มควบคุม Classroom-First:**
  - ตัวอักษรบนเวทีขนาด `clamp(100px, 18vw, 220px)` น้ำหนัก 800 ชัดเจนจากระยะ 5–8 เมตร
  - แถบสลับมาตราตัวสะกด 4 แท็บ: แม่กด (ด), แม่กน (น), แม่กบ (บ), แม่กก (ก)
  - แถบชิปคำตัวอย่าง 200 คำ พร้อมเลื่อนไปยังคำปัจจุบันอัตโนมัติ (`.decoder-chip.active`)
  - ปุ่มก้าวต่อไป (`#btn-decoder-next`) รองรับการกดแป้นพิมพ์ Spacebar หรือลูกศรขวา
  - Touch Targets ขนาด $\ge 44\times 44\text{px}$ ทุกปุ่มควบคุม
- **ระบบเสียงสังเคราะห์ (Web Audio & Web Speech API):**
  - สังเคราะห์เสียง Whoosh ระหว่างเปลี่ยนสเต็ป, ลำแสงสแกน X-Ray และระฆังเวทมนตร์ (Magic Sparkle Chime) ในจังหวะถอดหน้ากาก
  - อ่านสะกดแจกลูกคำภาษาไทยผ่าน Web Speech API (`th-TH`, rate 0.85) พร้อมปุ่มเปิด/ปิดเสียง

### กล่องโต้ตอบภาพเรื่องราวสำนวนไทย (IdiomStoryboardModal) — v2.8.9

คอมโพเนนต์หน้าต่างโต้ตอบ (Interactive Dialog Modal) สำหรับจัดแสดงภาพเรื่องราวต่อเนื่อง (Multi-Image Storyboard) ของสำนวน สุภาษิต และคำพังเพยไทย ในสื่อการสอนภาษาไทย (Thai Vocab Hub):

- **จุดประสงค์และการใช้งาน (Purpose & Usage):**
  - จัดแสดงชุดภาพ 16:9 จำนวน 2–3 ตอนเพื่อถ่ายทอดความหมายเชิงเปรียบเทียบของสำนวนไทย
  - เข้าถึงผ่านปุ่ม `🎬 ดูภาพเรื่องราว (N ตอน)` บนการ์ดคำศัพท์ (`.grid-storyboard-btn`) หรือคลิกป้ายกำกับบนหน้าการ์ด (`.badge-storyboard-trigger`)
  - เปิดได้จากหมวด "สำนวนไทยมีคติ" (`idioms`) พร้อมปุ่มตัวกรองด่วน `🎬 มีภาพเรื่องราว` ในแถบตัวกรอง
- **โหมดการแสดงผลคู่ (Dual Viewing Modes):**
  - **1. โหมดสไลด์ (Slide View — `#storyboard-slide-view`):**
    - ฉายภาพเดี่ยวขนาดใหญ่แบบ 16:9 ในกรอบ `.storyboard-stage` พร้อมปุ่มเปลี่ยนสไลด์ `◀` (`#btn-storyboard-prev`) และ `▶` (`#btn-storyboard-next`)
    - แถบชิปลำดับตอน (`#storyboard-step-chips`) ระบุหมายเลขและชื่อช่วง (เช่น `1. จุดเริ่มต้น`, `2. พอกพูน`, `3. คติสอนใจ`)
    - กล่องคำบรรยายประจำตอน (`#storyboard-caption-box`) พร้อมปุ่มสังเคราะห์เสียงอ่านคำบรรยาย (`#btn-storyboard-speak-caption`)
  - **2. โหมดกระดานเรื่องราว/การ์ตูนช่อง (Comic Strip View — `#storyboard-strip-view`):**
    - แสดงภาพทุกตอนพร้อมกันในรูปแบบการ์ตูนช่อง 2–3 คอลัมน์ (Desktop) หรือ 1 คอลัมน์ (Mobile)
    - แต่ละช่องแสดงการ์ดภาพ 16:9 พร้อมป้ายกำกับชื่อช่วง และข้อความบรรยายใต้ภาพ
- **กฎการโต้ตอบและการเข้าถึง (Interaction & Accessibility Rules):**
  - **Touch Targets $\ge$ 48px:** ปุ่มควบคุมทั้งหมด (`#btn-storyboard-close`, `#btn-storyboard-prev`, `#btn-storyboard-next`, `#btn-storyboard-speak-word`, `#btn-storyboard-speak-caption`, `#btn-mode-slide`, `#btn-mode-strip`) มีขนาดพื้นที่สัมผัสขั้นต่ำ $48\times 48\text{px}$ ตามมาตรฐาน WCAG Touch Target สำหรับจอสัมผัสในชั้นเรียน
  - **TTS Synthesis:** สังเคราะห์เสียงอ่านภาษาไทย (th-TH) ผ่าน Web Speech API ทั้งเสียงอ่านชื่อสำนวน ความหมาย และคำบรรยายแต่ละตอน พร้อมยกเลิกเสียงอ่านทันทีเมื่อปิด Modal หรือสลับตอน (`speechSynthesis.cancel()`)
  - **Focus Restoration:** เมื่อเปิด Modal ให้จับโฟกัสไปที่กล่องโต้ตอบ และเมื่อปิด Modal (ด้วยการคลิกปุ่มปิด `#btn-storyboard-close`, กด `Escape`, หรือคลิกฉากหลัง Backdrop) ให้คืนโฟกัสกลับไปยังปุ่มทริกเกอร์เดิมบนการ์ดคำศัพท์อย่างแม่นยำ
  - **Keyboard Shortcuts:** รองรับการกดแป้นพิมพ์ `ArrowLeft` / `ArrowRight` เพื่อเลื่อนสไลด์ และ `Escape` เพื่อปิดหน้าต่าง
- **Replacement Mapping & Styling:**
  - สอดคล้องกับ Light Mode Only: พื้นหลัง Modal ใช้สีครีมสว่าง/ขาวนวล (`#ffffff`), ขอบการ์ดใช้สีทองอ่อน (`border-amber-200/60`), ป้ายลำดับตอนใช้เฉดสีอำพัน/ส้มอิฐ (`bg-amber-100 text-amber-900`), และปุ่มแอ็กชันใช้ธีมหลักสีน้ำเงินคราม/ทอง (`bg-slate-900 text-amber-300`)
  - ไม่ใช้สีม่วง (Purple) ต้องแมปเป็น Primary Gold/Navy หรือ Amber เสมอ

### แถบเครื่องมือชุดใบงานและกล่องโต้ตอบบันทึกชุด (Worksheet Sets Toolbar & Save Dialog Modal) — v1.230.1

- **Interactive Save Dialog Modal (`openSaveModal`):**
  - **เปิดเมื่อคลิก `💾 บันทึกชุด`:** แสดงหน้าต่าง Modal โต้ตอบชัดเจน ไม่บันทึกทันทีโดยไม่ให้ครูตรวจทานชื่อ
  - **2 ทางเลือกการตั้งชื่อ:**
    1. ⚡ **ตั้งชื่อให้อัตโนมัติ:** คำนวณตามประเภทใบงาน ระดับชั้น และจำนวนหน้า
    2. ✏️ **กรอกชื่อเอง:** ช่องพิมพ์ชื่ออิสระ สลับโหมดอัตโนมัติเมื่อพิมพ์แก้ไข
  - **แป้นพิมพ์ลัด:** รองรับ `Enter` เพื่อยืนยันบันทึก และ `Escape` หรือคลิกฉากหลังเพื่อยกเลิก
- **Accessible Select Dropdown Styles:**
  - กำหนดสไตล์ `.kampai-set-bar .t-select option` และ `select.t-select option` ให้มี `color: #0f172a; background-color: #ffffff;` ป้องกันปัญหาเบราว์เซอร์ Chromium บน Windows แสดงผลตัวอักษรสีขาวบนพื้นหลังขาว
- **Toolbar Input Freedom:**
  - ปลดล็อก `readonly` บนช่อง `#kampaiSetTitle` ให้ครูคลิกแก้ไขชื่อชุดได้โดยตรงจากแถบเครื่องมือ

### ระบบประเมินและเอกสารหลักฐานการศึกษา ปพ.5 - ปพ.6 สพฐ. (OBEC Papor 5/6 System) — v1.230.0

- **ระบบเชื่อมโยงและซิงค์ข้อมูลไฟล์ Excel สพฐ. (`PaporExcelSync.tsx`):**
  - **การทำงาน:** Drag-and-drop file uploader รองรับไฟล์ `.xlsx` และ `.xlsm` (รวมถึงไฟล์ชีตมาโครทางการ เช่น `ปพ-5-ปพ-6-ป 5 ปี68---ครูตุ้ม-Final.xlsm`)
  - **การแปลงและจับคู่ข้อมูล:** อ่านข้อมูล 44 ชีตของไฟล์ Excel ถอดรหัสนักเรียน (5 คนชั้น ป.5), รายชื่อวิชาทั้ง 11 วิชา, น้ำหนักหน่วยกิต, สัดส่วนคะแนน 70:30 และ 80:20, คะแนนเก็บ, คะแนนปลายภาค, ผลการประเมิน 4 มิติ และผลการเลื่อนชั้น
  - **การซิงค์ลงฐานข้อมูล (1-Click Sync):** ซิงค์ข้อมูลลงใน 3 ตาราง Supabase: `student_grades`, `student_obec_evaluations` และ `student_term_promotion_records` พร้อมแสดงสถานะ Progress Bar และบันทึกประวัติ
  - **การส่งออก (Export):** แปลงข้อมูลในฐานข้อมูลกลับเป็น Blob Workbook ของ Excel ที่มีโครงสร้างชีตและข้อมูลตรงตามเทมเพลตต้นฉบับ สพฐ.

- **สมุดบันทึกผลการพัฒนาคุณภาพผู้เรียนออนไลน์ ปพ.5 (`PaporGradebookGrid.tsx`):**
  - **เมทริกซ์คะแนนแบบไดนามิก:** แสดงตารางรายวิชา 11 สาระวิชา (8 วิชาพื้นฐาน + 2 วิชาเพิ่มเติม) คำนวณคะแนนรวม, ระดับผลการเรียน 8 ระดับ (0 - 4), และ GPA ถ่วงน้ำหนักตามหน่วยกิตจริง
  - **การแสดงตัวตน:** ใช้ `<PersonAvatar>` แสดงภาพและชื่อนักเรียนคู่กันเสมอตาม Rule 14.13
  - **ระบบแก้ไขคะแนนสด (Live Inline Editing):** แก้ไขคะแนนเก็บและคะแนนปลายภาคได้โดยตรง พร้อมระบบตรวจสอบความถูกต้อง (0 ถึงคะแนนเต็ม) และปุ่มบันทึกพร้อมอัปเดต React Query Cache

- **แผงประเมินสมรรถนะและคุณลักษณะ 4 มิติ (`PaporEvaluationsManager.tsx`):**
  - **4 มิติการประเมินมาตรฐาน สพฐ.:**
    1. คุณลักษณะอันพึงประสงค์ 8 ประการ (0-3 คะแนน พร้อมสรุปผล)
    2. สมรรถนะสำคัญ 5 ด้าน (0-3 คะแนน คำนวณสรุปด้วยค่าฐานนิยม Mode)
    3. การอ่าน คิดวิเคราะห์ และเขียน 5 ตัวชี้วัด (0-3 คะแนน คำนวณสรุปด้วยค่าฐานนิยม Mode)
    4. กิจกรรมพัฒนาผู้เรียน 4 กิจกรรม (บันทึกชั่วโมงจริง $\ge 40$ ชม. สรุป ผ/มผ)
  - **ทางลัดตั้งค่าด่วน (Batch Presets):** ปุ่ม "ผ่านดีเยี่ยม (3/ผ) ทุกคน" และ "ผ่านเกณฑ์ (2/ผ) ทุกคน" ช่วยลดภาระการคลิกกรอกข้อมูลของคุณครูได้กว่า 90%

- **ระบบวินิจฉัยและตัดสินผลการเลื่อนชั้น (`PaporPromotionManager.tsx`):**
  - **การตรวจสอบเกณฑ์ 6 ประการของ สพฐ. (6-Criteria Checklist):** ตรวจสอบอัตโนมัติว่านักเรียนผ่านทุกรายวิชา, มีเวลาเรียน $\ge 80\%$, ผ่านการอ่านฯ, ผ่านคุณลักษณะฯ, และผ่านกิจกรรมพัฒนาผู้เรียน
  - **การสรุปผลและข้อเสนอแนะ:** เลือกสถานะเลื่อนชั้น (เลื่อนชั้น ป.6 / ซ้ำชั้น / รอตัดสิน) พร้อมบันทึกข้อเสนอแนะของครูประจำชั้นและผู้ปกครอง

- **สมุดรายงานประจำตัวนักเรียน ปพ.6 ดิจิทัล (`PaporSixViewer.tsx`):**
  - **โครงสร้าง 10 หน้ามาตรฐาน สพฐ.:**
    - หน้า 1: ปกสมุดรายงานประจำตัวนักเรียน
    - หน้า 2: ข้อมูลส่วนตัวและประวัติสุขภาพ (น้ำหนัก ส่วนสูง)
    - หน้า 3: เวลาเรียนและบันทึกการมาเรียน (วันเปิดเรียน มา ขาด ลา)
    - หน้า 4-5: ผลการประเมินกลุ่มสาระการเรียนรู้ (8 กลุ่มสาระ พื้นฐานและเพิ่มเติม)
    - หน้า 6: ผลการประเมินกิจกรรมพัฒนาผู้เรียน
    - หน้า 7: ผลการประเมินคุณลักษณะอันพึงประสงค์
    - หน้า 8: ผลการประเมินการอ่าน คิดวิเคราะห์ และเขียน
    - หน้า 9: ผลการประเมินสมรรถนะสำคัญของผู้เรียน
    - หน้า 10: สรุปผลการประเมินปลายปี, ผลการเลื่อนชั้น และช่องลงนาม 3 ฝ่าย (ครู, ผู้บริหาร, ผู้ปกครอง)
  - **การสั่งพิมพ์ A4 (Print-Ready):** จัดเลย์เอาต์เฉพาะสำหรับพิมพ์หน้ากระดาษ A4 สวยงาม ประหยัดหมึก ไม่ล้นขอบ

- **ศูนย์รวมระบบ ปพ.5 - ปพ.6 (`PaporGenerator.tsx` & `TeacherScores.tsx`):**
  - เชื่อมโยงโมดูลหลักผ่านระบบแท็บที่สวยงาม เข้าถึงได้ทั้งจากหน้าผู้ดูแลระบบ และหน้าครูประจำชั้น (`/teacher/scores` แท็บ ปพ.5 / ปพ.6)

### ระบบรายงานผลการเรียนมาตรฐาน A4 ครบวงจรและ Gradebook UX ระดับโลก — v1.232.0

- **สมุดบันทึกคะแนน ปพ.5 ยกระดับ UX/UI (`PaporGradebookGrid.tsx`):**
  - **Live Analytics Header:** แสดง Mean Score, Max/Min, Pass Rate (%) และจำนวนที่กรอกคะแนนแล้วแบบเรียลไทม์
  - **Grade Distribution Capsule Pills:** แสดงจำนวนนักเรียนในแต่ละเกรด 8 ระดับ (0 - 4) พร้อมคลิกเพื่อกรองดูเฉพาะกลุ่มนักเรียนนั้นๆ ได้ทันที
  - **Smart Search & Filter Toolbar:** ค้นหาตามชื่อ/เลขที่ + ตัวกรองด่วน: ทั้งหมด / ยังไม่กรอก / กลุ่มเสี่ยง (<50) / ดีเยี่ยม (≥3.5)
  - **Distraction-Free Zen / Focus Mode:** ปุ่ม Toggle ขยายตารางเต็มจอ ซ่อนเมนูข้างเพื่อการกรอกคะแนนที่ลื่นไหล
  - **Batch Actions & Excel Export:** เมนูกรอกคะแนนเก็บเท่ากันทั้งห้องในคลิกเดียว พร้อมปุ่ม Export Excel/CSV รายวิชาทันที
  - **Safe Score Editing:** ฟังก์ชันแก้ไขคะแนนผูกด้วย Student ID ป้องกัน index mismatch เมื่อมีการกรองหรือค้นหาข้อมูล

- **ศูนย์ออกรายงานและสั่งพิมพ์ทางการ 6 โหมด (`PaporReportsCenter.tsx`):**
  - **โหมด 1: ปพ.6 รายบุคคล (`PrintableStudentReportCard.tsx`):** แบบรายงานรายบุคคลมาตรฐาน สพฐ. A4 แนวตั้ง
  - **โหมด 2: รวมพิมพ์ ปพ.6 ทั้งห้อง 1-Click (`PrintableBatchStudentReportCards.tsx`):** สั่งพิมพ์ใบ ปพ.6 ของนักเรียนทุกคนในห้องพร้อมกันในคลิกเดียว พร้อมคั่นหน้ากระดาษด้วย `page-break-after: always;` / `break-after: page;` อัตโนมัติ
  - **โหมด 3: ปพ.5-ป สรุปทั้งชั้น (`PrintableClassSummaryReport.tsx`):** แบบรายงานสรุปผลสัมฤทธิ์ประจำชั้นเรียน A4 แนวนอน
  - **โหมด 4: สลิปแจ้งผลการเรียนสำหรับผู้ปกครอง (`PrintableParentGradeSlip.tsx`):** สลิปผลการเรียนขนาดกะทัดรัด (Half-A4) สำหรับวันประชุมผู้ปกครอง สรุปผลการเรียน เกรดเฉลี่ย ผลประเมิน 4 มิติ ช่องเซ็นรับทราบ และ QR Code ตรวจสอบ
  - **โหมด 5: ใบรับรองผลการศึกษา ปพ.7 (`PrintableAcademicCertificate.tsx`):** หนังสือรับรองผลการเรียนและสภาพการเป็นนักเรียนทางการ พร้อมตราโรงเรียน หัวหนังสือราชการ และลายมือชื่อผู้อำนวยการ
  - **โหมด 6: แดชบอร์ดวิเคราะห์ผลสัมฤทธิ์ (`PaporAcademicAnalyticsDashboard.tsx`):** แดชบอร์ด Recharts วิเคราะห์ Bar Chart คะแนนเฉลี่ยแต่ละวิชา, Grade Distribution Bar Chart, Radar Chart สมรรถนะ 5 ด้าน และตัวชี้วัด KPI สพฐ.
  - **Print Customizer Toolbar:** แถบสวิตช์เปิด/ปิด ตราโรงเรียน, รูปถ่ายนักเรียน, ช่องลายมือชื่อ, และ QR Code ตรวจสอบผลดิจิทัล
  - **Digital QR Verification:** แสตมป์ QR Code ตรวจสอบความถูกต้องของเอกสารขับเคลื่อนด้วย `react-qr-code`


### การยกระดับมาตรฐานภาพปกสื่อการสอน 16:9 และแคตตาล็อกฐานข้อมูล (Media Cover Standardization & Catalog Normalization) — v1.229.143

- **Safe-Top Reframing สำหรับภาพปก 28 รายการ (Zero Risk Cut-off):**
  - ประมวลผลภาพปก 28 รายการที่มีข้อความ/สระภาษาไทยชิดขอบบนผ่าน `scripts/reframe-cover-safe-top.mjs --all-risky` ขยาย Safe-top Padding (`TOP_SAFE_PX = 96px`) และบีบกลับ 1280×720 (16:9) คมชัดสูง
  - ป้องกันสระภาษาไทยด้านบน (สระอิ สระอี ไม้เอก ไม้โท) ถูกครอบตัดเมื่อแสดงผลบนการ์ดระบบและจอมือถือ (ผ่านการตรวจ `scripts/audit-cover-safe-top.mjs` เหลือ 0 รายการ)
- **สร้างภาพปก 16:9 PNG คุณภาพสูงสำหรับ 4 สื่อที่ขาด (Missing Covers Resolved):**
  - สร้างภาพปก 1280×720 PNG ตามมาตรฐาน `kampai-cover-creator`:
    1. `public/games/english/weather-seasons-media-cover.png` (Weather & Seasons ป.4)
    2. `public/games/health/emotional-wellbeing-media-cover.png` (Emotional Wellbeing สุขศึกษา)
    3. `public/games/social/map-directions-media-cover.png` (Map & Directions สังคมศึกษา ป.4)
    4. `public/games/thai/homophone-context-media-cover.png` (Homophones in Context ภาษาไทย ป.5)
  - ทุกภาพใช้ตัวละครสไตล์ Chibi อบอุ่น ไร้ความรุนแรง พร้อมชื่อภาษาไทย-อังกฤษ กึ่งกลาง Safe Zone 60%
- **แคตตาล็อกฐานข้อมูลมาตรฐาน (Database Catalog Normalization — Migration 572):**
  - **แทนที่ `learning-scene.svg` ทั้ง 24 รายการ:** อัปเดต `thumbnail_url` ของใบงานให้ชี้ไปยังภาพปกของสื่อแม่หรือ Studio ประจำวิชาจริง
  - **แทนที่ภาพปก `.svg` ด้วย 16:9 PNGs:** แปลงจำนวนคละ, สถานะของสสาร, และคู่มือ Construct 2 เป็นไฟล์ PNG ทั้งหมด (SVG count = 0 ในแคตตาล็อก)
  - **เติมภาพปก 18 รายการที่เคยเป็น NULL:** ผูกภาพปกที่มีอยู่จริงในระบบสำหรับสื่อผสมสี, ความปลอดภัยออนไลน์, ปฐมพยาบาล, นาฬิกา, ฯลฯ
- **Harmonize SDK Version & Sibling Pairing:**
  - สื่อการสอน 42 ไฟล์ได้รับการอัปเดตแท็กโหลด SDK เป็น `/games/kampai-sdk.js?v=1.181.0` ป้องกันแคชค้าง
  - ปรับปรุง `scripts/audit-media-worksheets.mjs` ให้จับคู่ไฟล์แบบ `*-media-worksheet.html` ได้สมบูรณ์ ผ่านเกณฑ์ 110/110 สื่อ 100% (missingCover=0, sdkNoVersion=0, unpaired=0)

### ศูนย์สำรวจคลังสื่อการสอนออนไลน์ (Interactive Media Explorer) — v1.229.142

- **หน้าศูนย์สำรวจคลังสื่อ (`src/pages/MediaExplorer.tsx` — เส้นทาง `/media` และ `/educational-hub/media`):**
  - **แท็บ 3 สาระวิชาหลัก (Core Subject Tabs):** จัดวางแท็บกลุ่มสาระวิชาหลัก ภาษาอังกฤษ (English), คณิตศาสตร์ (Math), และภาษาไทย (Thai) ไว้อันดับต้นอย่างโดดเด่นพร้อมป้ายระบุ "หลัก" ควบคู่กับวิทยาศาสตร์ สังคมศึกษา และวิทยาการคำนวณ
  - **ฟิลเตอร์ช่วงชั้น & ช่องค้นหา (Grade Pills & Instant Search):** กรองสื่อตามระดับชั้น ป.1 ถึง ป.6 และค้นหาตามชื่อเรื่อง/คำสำคัญได้แบบเรียลไทม์
  - **การ์ดสื่อมาตรฐาน 16:9 (Media Card Specs):** แสดงภาพปกสัดส่วน 16:9 (1280×720), ป้ายสาระวิชา, แท็กช่วงชั้น, ยอดเข้าชม, ปุ่มเปิดสื่อการสอนทันที, และปุ่ม "📄 ใบงาน" พิมพ์ใบงาน A4 คู่ขนาน (ดึงจากระบบ `guessPairedUrls` ใน `src/lib/edu-hub-worksheet-pairs.ts`)
  - **บริการแคตตาล็อกสื่อ (`src/services/educational-hub.service.ts` — `mediaCatalogService.getCuratedCatalog`):** ดึงข้อมูลผ่าน RPC `get_public_media_catalog` พร้อม fallback query อัตโนมัติ
  - **การเชื่อมโยงระบบ:** เพิ่มปุ่มสำรวจคลังสื่อบนหน้าแรก (`GameShowcaseSection`), หน้ารวมครู (`EducationalHub`), และ Command Palette `go-media` ใน `src/lib/commands/registry.ts`

### ระบบแคมเปญโปรโมชั่นธนาคารขยะ, ศึกลีกห้องเรียนรักษ์โลก Per-Capita, วงล้อเสี่ยงโชค Eco Lucky Wheel, และภารกิจบ้านสู่โรงเรียน — v1.229.115

- **ระบบแคมเปญโปรโมชั่นธนาคารขยะ (Waste Bank Promotion Engine — Migration 549):**
  - **ฐานข้อมูลและสิทธิ์ (`supabase/migrations/549_waste_bank_campaign_system.sql`):** สร้างตาราง `waste_promotions` รองรับตัวคูณแต้ม (`multiplier`), โบนัสบวกเพิ่ม (`bonus_points`), เงื่อนไขเวลา (`start_time`, `end_time`), วันในสัปดาห์ (`days_of_week`), ช่วงวันที่เปิดใช้งาน และข้อความ Badge
  - **RPC ตรวจสอบโปรโมชั่นสด (`get_active_waste_promotions`):** ตรวจสอบวันและเวลาปัจจุบันตามเขตเวลาไทย (`Asia/Bangkok`) ดึงโปรโมชั่นที่ตรงกับเงื่อนไขแบบเรียลไทม์เพื่อนำไปแสดงผลและคำนวณแต้มให้อัตโนมัติ
  - **แคมเปญเริ่มต้นมาตรฐาน 4 รูปแบบ (Default Campaigns):**
    1. *วันศุกร์สีเขียว (Green Friday)*: ทุกวันศุกร์ แต้ม x2 ทุกประเภทขยะ
    2. *แฮปปี้อาวร์ พักเที่ยงรักษ์โลก (Lunch Break)*: ช่วง 12:00 - 12:45 น. วันจันทร์-ศุกร์ โบนัสพิเศษ +5 แต้ม
    3. *สัปดาห์กล่องนมกู้โลก (Milk Carton Week)*: กล่องนมล้างสะอาดพับแบน แต้ม x3
    4. *ภารกิจคลีนบ้านส่งโรงเรียน (Home-to-School Quest)*: ทุกเช้าวันจันทร์ รวบรวมขยะจากบ้านรับโบนัส +10 แต้ม

- **ศึกลีกห้องเรียนรักษ์โลก (Eco-Classroom League Component — `src/components/admin/waste-bank/WasteClassroomLeague.tsx`):**
  - **เกณฑ์การตัดสินแบบเฉลี่ยต่อนักเรียน (Per-Capita Average):** ใช้ RPC `get_classroom_waste_rankings` คำนวณ `(จำนวนชิ้นรวม ÷ จำนวนนักเรียนทั้งหมดในห้อง)` ป้องกันความเหลื่อมล้ำระหว่างห้องเรียนขนาดเล็ก (เช่น ป.5 มี 1 คน) และห้องเรียนขนาดใหญ่ (เช่น ป.4 มี 8 คน)
  - **แท่นโพเดียมชิงถ้วยหมุนเวียน (Classroom Podium):** แสดงอันดับ 1 (ถ้วยทองผู้นำลีก ครองถ้วยหมุนเวียนประจำเดือน 🏆), อันดับ 2 (เหรียญเงิน 🥈), อันดับ 3 (เหรียญทองแดง 🥉)
  - **ตัวกรองช่วงเวลา:** รองรับการดูอันดับ "เดือนนี้ (Monthly League)", "ภาคเรียนนี้ (Semester League)", และ "สะสมตลอดกาล (All-Time)"
  - **แถบความคืบหน้าและการมีส่วนร่วม:** แสดงร้อยละของนักเรียนในห้องที่นำขยะมาส่งจริง (`participating_students / student_count`) และแถบ Progress Bar เทียบกับผู้นำลีก

- **วงล้อเสี่ยงโชครักษ์โลก (Eco Lucky Wheel Dialog — `src/components/admin/waste-bank/EcoLuckyWheelDialog.tsx`):**
  - **Digital SVG Wheel:** วงล้อ 8 ช่องรางวัล (โบนัส +10, +15, +20, +50 แต้ม, สติกเกอร์, ดินสอไม้, นมกล่อง, คูปองห้องเรียน)
  - **แอนิเมชันและการมีส่วนร่วม:** หมุนสุ่มอย่างน้อย 5-7 รอบแบบ Cubic-Bezier คมชัด ไม่สะดุด พร้อมเสียงเอฟเฟกต์ Chime จาก `playConductChime('add')` เมื่อลงช่องรางวัล
  - **กลไกปลดล็อค:** เมื่อครูบันทึกขยะให้นักเรียนครบ $\ge 20$ ชิ้นในครั้งเดียว จะมีปุ่ม *"🎡 ได้สิทธิ์หมุนวงล้อเสี่ยงโชค!"* ปรากฏขึ้นทันที บันทึกประวัติลง `waste_lucky_spins` และอัปเดตยอดแต้มสะสมให้นักเรียนแบบเรียลไทม์

- **แผงจัดการแคมเปญและประวัติวงล้อสุ่ม (`src/components/admin/waste-bank/PromotionsManagement.tsx`):**
  - เพิ่มแท็บที่ 6 "ศึกลีกห้องเรียน 🏆" และแท็บที่ 7 "แคมเปญ & โปรโมชั่น 🎪" ใน `WasteBankManagement.tsx`
  - สวิตช์เปิด/ปิดแคมเปญได้ใน 1 คลิก พร้อมโมดอลสร้าง/แก้ไขกติกา และปุ่มฟื้นฟูแคมเปญมาตรฐาน
  - รายการประวัติการหมุนวงล้อเสี่ยงโชคพร้อมชื่อนักเรียน ชั้น รางวัลที่ได้รับ และเวลาที่หมุน

- **แถบประกาศแคมเปญสดและการเชื่อมโยงบ้านสู่โรงเรียน (`src/pages/WasteBank.tsx` & `src/pages/WasteBankStats.tsx`):**
  - แบนเนอร์ประกาศแคมเปญสดบนหน้าสาธารณะ (Active Campaign Marquee Banner)
  - ผสานรวมการ์ดภารกิจสายใยรัก (Home-to-School Quest) เชื่อมโยงครอบครัวและชุมชน
  - ผสานรวมศึกลีกห้องเรียนในหน้าสถิติธนาคารขยะทั้งสองหน้าอย่างสมบูรณ์แบบ

### ปรับปรุงระบบนับข้อสอบ (SQL RPC Group Count), ขยายคลังข้อสอบวิชาต้านทุจริตศึกษา ป.4 ครบ 150 ข้อ และ Interactive Empty State — v1.229.112


- **แก้ปัญหาเพดานการนับข้อมูล PostgREST (The 1,000-Row Ceiling Fix):**
  - **Server-Side Group Count RPC (`supabase/migrations/545_get_exam_question_counts_rpc.sql`):** สร้างฟังก์ชัน `public.get_exam_question_counts(p_grade text)` ประมวลผล `SELECT subject, count(*)::bigint FROM exam_questions GROUP BY subject` ฝั่งฐานข้อมูลโดยตรง ด้วยความเร็ว 1ms และไม่มีทางติดเพดาน 1,000 แถวของ PostgREST
  - **Client-Side Head-Count Fallback (`src/services/exam.service.ts`):** ปรับปรุง `getQuestionCountsBySubject` ให้เรียก RPC เป็นลำดับแรก และหากเกิดเหตุขัดข้อง มีระบบสำรองใช้ `select('*', { count: 'exact', head: true })` แบบขนานรายวิชา (ส่งเฉพาะ HTTP Header ไร้ payload แถวข้อมูล)
  - **Extended Question Range (`examService.listQuestions`):** ขยาย `.range(0, 1999)` รองรับการโหลดข้อสอบมากกว่า 1,000 ข้อสำหรับกรณีดึงข้อสอบทั้งระดับชั้น

- **ขยายคลังข้อสอบวิชา "ต้านทุจริตศึกษา" ป.4 (Anti-Corruption Education — `supabase/migrations/546_seed_grade4_anti_corruption_exams.sql`):**
  - **หลักสูตรทางการ:** อิงหลักสูตรต้านทุจริตศึกษา ชั้น ป.4 ของสำนักงาน ป.ป.ช. ร่วมกับ สพฐ. จำนวน 150 ข้อ ครบทั้ง 4 หน่วยการเรียนรู้:
    1. หน่วยที่ 1: การคิดแยกแยะระหว่างผลประโยชน์ส่วนตนและส่วนรวม (40 ข้อ)
    2. หน่วยที่ 2: ความละอายและความไม่ทนต่อการทุจริต (40 ข้อ)
    3. หน่วยที่ 3: STRONG: จิตพอเพียงต้านทุจริต (35 ข้อ)
    4. หน่วยที่ 4: พลเมืองและความรับผิดชอบต่อสังคม (35 ข้อ)
  - **สัดส่วนระดับความยาก:** ง่าย 45 ข้อ (30%), ปานกลาง 75 ข้อ (50%), ยาก/คิดวิเคราะห์ 30 ข้อ (20%)
  - **คุณภาพทางวิชาการ:** 4 ตัวเลือก ก-ง เฉลยเฉลี่ยสมดุล (ตัวเลือกละ ~37-38 ข้อ), คำอธิบายเชิงคุณธรรมและกฎเกณฑ์ครบทุกข้อ, ไม่มีการซ้ำซ้อนทั้งคำถามและตัวเลือก (Zero Duplication)
  - **ผลรวมทั้งระบบ:** คลังข้อสอบระดับชั้น ป.4 มีครบทั้ง 10 กลุ่มวิชา วิชาละ 150 ข้อเต็ม รวมทั้งสิ้น **1,500 ข้อ (100% Complete)**

- **ปรับปรุงประสบการณ์ผู้ใช้ Interactive Empty State (`src/pages/teacher/TeacherExamManagement.tsx`):**
  - แสดงไอคอนวิชาและชื่อวิชาชัดเจนเมื่อเลือกหมวดหรือระดับชั้นที่ยังไม่มีข้อสอบ
  - เพิ่มปุ่มทางลัด **"⚡ ให้ AI ช่วยสร้างข้อสอบวิชานี้ (10 ข้อ)"** กรอกชื่อวิชาและหัวข้อแนะนำลงใน AI Generator Panel อัตโนมัติ พร้อมเลื่อนหน้าจอไปยังตำแหน่งสร้างข้อสอบทันที
  - เพิ่มปุ่ม **"➕ เพิ่มข้อสอบด้วยตนเอง"** เปิดโมดอลฟอร์มสร้างข้อสอบได้ในคลิกเดียว
  - แสดง **ชิปหัวข้อแนะนำ (Suggested Topic Chips)** ให้ครูคลิกเพื่อตั้งค่าหัวข้อออกข้อสอบด้วย AI ได้ทันที

### ระบบวินิจฉัยสมรรถนะรายบุคคล (Diagnostic Radar), แผนซ่อมเสริมอัจฉริยะ (Smart Remediation) และ Batch OMR Scanner — v1.229.111

- **ระบบวินิจฉัยสมรรถนะการเรียนรู้รายบุคคล (Diagnostic & Competency Engine — `src/lib/exam/diagnostic.ts`):**
  - **Topic & Indicator Breakdown:** จัดกลุ่มคะแนนตามสาระและหัวข้อย่อย (`topic`) คำนวณร้อยละความแม่นยำ (0-100%) และจำแนกระดับความเชี่ยวชาญ (Mastered ≥80%, Proficient 65-79%, Developing 50-64%, Needs Remediation <50%)
  - **Cognitive Bloom Breakdown:** ติดตามคะแนนแยกตามระดับความคิด 6 ระดับของ Bloom's Taxonomy (L1 ความจำ ถึง L6 การสร้างสรรค์)
  - **Recharts Competency Radar Chart:** แสดงผลรูปใยแมงมุมเปรียบเทียบสมรรถนะทุกหัวข้อในชุดข้อสอบ รองรับทั้งรายบุคคลและค่าเฉลี่ยระดับชั้นเรียน
  - **Classroom Diagnostic (`calculateClassDiagnostic`):** สรุปคะแนนเฉลี่ยทั้งห้อง สัดส่วนนักเรียนที่ผ่านเกณฑ์ และคัดกรองหัวข้อวิกฤตที่ต้องสอนซ้ำในห้องเรียน

- **ระบบจับคู่สื่อและเกมซ่อมเสริมอัจฉริยะ (Smart Remediation Engine — `src/lib/exam/remediation.ts`):**
  - **Knowledge Repository Mapping:** เชื่อมโยงคลังสื่อการสอนและเกมของโรงเรียนบ้านคำไผ่ (คณิตศาสตร์, วิทยาศาสตร์, ภาษาไทย, ภาษาอังกฤษ, สังคมศึกษา)
  - **Personalized Remediation Quests:** สร้างภารกิจซ่อมเสริมเฉพาะบุคคลสำหรับหัวข้อที่ได้คะแนนต่ำกว่า 60% พร้อมคำแนะนำการจัดการเรียนรู้สำหรับครู และปุ่มเปิดเข้าสู่สื่อ/เกม/ใบงานทบทวนได้ทันที

- **โมดอลวินิจฉัยสมรรถนะรายบุคคล (`src/components/exam/ExamStudentDiagnosticModal.tsx`):**
  - แสดงข้อมูลนักเรียนพร้อมรูปถ่าย `<PersonAvatar>` ตัวชี้วัดคะแนน แผนภูมิเรดาร์ แถบความเชี่ยวชาญรายหัวข้อ และการ์ดภารกิจซ่อมเสริม
  - **Printable A4 Report:** รองรับการพิมพ์ใบรายงานผลการวินิจฉัยสมรรถนะรายบุคคลพร้อมช่องลงชื่อครูและผู้ปกครอง สำหรับการประเมินเพื่อการเรียนรู้ (Assessment for Learning)

- **มุมมองสมรรถนะระดับชั้นเรียน (`src/components/exam/ExamClassCompetencyView.tsx`):**
  - แดชบอร์ดสรุปภาพรวมทั้งห้อง แผนภูมิเรดาร์เฉลี่ย และข้อเสนอแนะกิจกรรมซ่อมเสริมระดับชั้นเรียน (Classroom Action Plan)

- **ระบบตรวจกระดาษคำตอบ OMR แบบชุดหลายแผ่น (`src/components/exam/BatchOMRScannerModal.tsx`):**
  - **Multi-Image Drag & Drop:** อัปโหลดภาพกระดาษคำตอบทั้งห้อง 20-35 แผ่นพร้อมกัน
  - **Concurrency Controlled AI Vision:** ส่งวิเคราะห์ผ่าน Gemini API แบบจำกัด concurrency เพื่อป้องกัน rate limit พร้อมแถบแสดงความคืบหน้าสด
  - **Smart Student Matching:** จับคู่นักเรียนอัตโนมัติจากเลขที่ที่ตรวจพบ (`detectedStudentNo`) กับบัญชีรายชื่อห้องเรียน
  - **Side-by-Side Inspection:** ระบบตรวจสอบภาพถ่ายคู่กับเฉลยเพื่อตรวจทานหรือแก้ไขเลขที่นักเรียนก่อนบันทึก
  - **Batch Submission:** บันทึกผลสอบทั้งหมดลงฐานข้อมูล Supabase `exam_submissions` ในคลิกเดียว

### ระบบจัดการข้อสอบขั้นสูง: ข้อสอบคู่ขนาน Form A/B, วิเคราะห์คุณภาพข้อสอบ (Item Analysis), ส่งออก Word และ Excel ปพ.5 — v1.229.110

- **ระบบข้อสอบคู่ขนาน Form A / Form B (Multi-Version Deterministic Shuffler):**
  - **Deterministic Pseudo-Random Shuffle (`src/lib/exam/multiVersion.ts`):** ใช้อัลกอริทึมสับเปลี่ยนข้อและสับเปลี่ยนตัวเลือก ก-ง ตาม seed คงที่ ทำให้ข้อสอบ Form A และ Form B มีข้อและคำตอบที่แมปกันอย่างถูกต้อง 100% พร้อมฟังก์ชัน `generateExamVersion()` และ `generateAnswerKeyMatrix()`
  - **Form A vs Form B Matrix (`src/components/exam/ExamAnswerKeyMatrix.tsx`):** แสดงตารางเปรียบเทียบเฉลยคู่ขนานแบบสองคอลัมน์ พร้อมข้อความคำถามย่อและตัวเลือกที่ถูกต้อง เหมาะสำหรับพิมพ์เก็บเป็นเอกสารเฉลยอ้างอิงของครูผู้คุมสอบ
  - **Printable Integration:** อัปเกรด `PrintableExamPaper.tsx` และ `PrintableOMRSheet.tsx` ให้รับ prop `version?: 'A' | 'B'` แสดงตราประทับ `ฉบับ A` หรือ `ฉบับ B` พร้อมแถบรหัสบนหัวกระดาษคำตอบ OMR รองรับการจัดสอบแบบโต๊ะเว้นโต๊ะป้องกันการทุจริต

- **ระบบวิเคราะห์คุณภาพข้อสอบรายข้อ (Item Analysis & Psychometrics Dashboard):**
  - **Educational Psychometrics Engine (`src/lib/exam/itemAnalysis.ts`):** คำนวณค่าความยากง่าย (Difficulty Index, $p$) และค่าอำนาจจำแนก (Discrimination Index, $r$) โดยใช้เกณฑ์กลุ่มสูง-กลุ่มต่ำ 27% (Kelley's 27% Rule) พร้อมประเมินประสิทธิภาพตัวลวง (Distractor Efficiency) ว่ามีคนเลือกครบทุกตัวเลือกหรือไม่
  - **Interactive Dashboard (`src/components/exam/ExamItemAnalysisView.tsx`):** แผงควบคุมสรุปคุณภาพข้อสอบ พร้อมตัวชี้วัด Mean, Median, Min, Max, SD, Kuder-Richardson 20 (KR-20) / Cronbach's Alpha, ชิปแยกประเภทข้อสอบตามเกณฑ์วัดผล (ดีเยี่ยม, พอใช้, ยากเกินไป, ง่ายเกินไป, อำนาจจำแนกติดลบ) และตารางแสดงสถิติตัวเลือก ก-ง แยกตามกลุ่มสูง/กลุ่มต่ำ

- **ระบบส่งออกข้อสอบไฟล์ Microsoft Word (.docx) มาตรฐาน สพฐ. (`src/lib/docx/examDocxGenerator.ts`):**
  - สร้างไฟล์ Word `.docx` แบบ Native OpenXML/Zip (Zero-dependency) มีฟอนต์มาตรฐานราชการ TH Sarabun New
  - จัดรูปแบบหัวกระดาษข้อสอบทางการ: ตราสัญลักษณ์, ชื่อสถานศึกษา, ชั้นปี, รายวิชา, รหัสวิชา, ภาคเรียน, คำชี้แจง, กรอบข้อมูลนักเรียน, และการแบ่งคอลัมน์ตัวเลือก ก-ง สวยงามพร้อมนำไปปริ้นท์หรือปรับแต่งต่อได้ทันที

- **ระบบส่งออกผลสอบ ปพ.5 ไฟล์ Excel (.xlsx) ครบวงจร (`src/lib/excel/examExcelGenerator.ts`):**
  - สร้างไฟล์ Excel หลายชีต (Multi-sheet XLSX):
    1. **ชีต "ปพ.5 - ผลการสอบ":** รหัสนักเรียน, ชื่อ-นามสกุล, ชั้น, เลขที่, คะแนนดิบ, ร้อยละ, สถานะผลการสอบ (ผ่าน/ไม่ผ่าน)
    2. **ชีต "การวิเคราะห์ข้อสอบ":** ข้อที่, ตัวชี้วัด, ค่าความยาก (p), ค่าอำนาจจำแนก (r), ประสิทธิภาพตัวลวง, คำวินิจฉัย/ข้อเสนอแนะ
    3. **ชีต "สรุปสถิติ":** จำนวนผู้เข้าสอบ, คะแนนเฉลี่ย, สูงสุด, ต่ำสุด, ส่วนเบี่ยงเบนมาตรฐาน (SD), อัตราการสอบผ่าน

- **การผสานรวมหน้าจัดการข้อสอบครู (`src/pages/teacher/TeacherExamManagement.tsx`):**
  - **แท็บชุดข้อสอบ:** เพิ่มปุ่ม "วิเคราะห์ข้อสอบ" (เปิดผลวิเคราะห์ทันที) และปุ่ม "Word (.docx)" (ดาวน์โหลดไฟล์เอกสารราชการ) ในการ์ดชุดข้อสอบทุกชุด
  - **แท็บพิมพ์ข้อสอบ:** เพิ่มปุ่มสลับเลือกพิมพ์ "ฉบับ A", "ฉบับ B", หรือ "ตารางเทียบเฉลย (A/B Matrix)" พร้อมปุ่มดาวน์โหลดไฟล์ Word
  - **แท็บผลการสอบ:** เพิ่มตัวกรองเลือกดูชุดข้อสอบ, ปุ่มสลับโหมด "รายบุคคล" vs "วิเคราะห์คุณภาพข้อสอบ (Item Analysis)", และปุ่ม "ส่งออก ปพ.5 (Excel)"

### ขยายคลังข้อสอบ ป.4 และเกณฑ์การออกข้อสอบมาตรฐาน (Exam Question Bank Pack 3 & Item-Writing Rubric) — v1.229.109

- **คลังข้อสอบ ป.4 ขยายเพิ่มวิชาละ 50 ข้อ รวม 1,350 ข้อ (450 New Questions):**
  - เพิ่มข้อสอบใหม่ 50 ข้อต่อวิชา ครบทั้ง 9 กลุ่มสาระการเรียนรู้ชั้นประถมศึกษาปีที่ 4 (ภาษาไทย, คณิตศาสตร์, วิทยาศาสตร์และเทคโนโลยี, สังคมศึกษาฯ, ประวัติศาสตร์, ภาษาอังกฤษ, สุขศึกษาและพลศึกษา, ศิลปะ, การงานอาชีพ)
  - ขยายคลังข้อสอบรวมจาก 900 ข้อ เป็น **1,350 ข้อ** (วิชาละ 150 ข้อเต็ม) รองรับการสุ่มออกชุดข้อสอบปลายภาคและกลางภาคได้อย่างหลากหลายไม่ซ้ำเดิม
- **เกณฑ์มาตรฐานการออกข้อสอบ (7-Point Item-Writing Rubric):**
  - **Curriculum Alignment:** ตรงตามตัวชี้วัดและสาระการเรียนรู้แกนกลาง พ.ศ. 2551 (ฉบับปรับปรุง 2560) ระบุรหัสตัวชี้วัดกำกับในฟิลด์ `topic` ทุกข้อ
  - **Cognitive Level Rigor:** ออกแบบตาม Revised Bloom's Taxonomy ครอบคลุม Remembering, Understanding, Applying, Analyzing, Evaluating
  - **Clarity & Language:** คำถามกระชับ ชัดเจน ใช้ภาษาทางการที่เหมาะสมกับพัฒนาการการอ่านของเด็ก ป.4 ไม่มีคำถามปฏิเสธซ้อนปฏิเสธ
  - **Plausible Distractors:** ตัวเลือก 4 ข้อ ตัวลวงสอดคล้องกับ misconception หรือข้อผิดพลาดทั่วไปของเด็ก ป.4 ไม่ใช่ตัวเลือกหลุดโลก
  - **Balanced Distractor Length:** ความยาวของแต่ละตัวเลือกใกล้เคียงกัน ป้องกันการเดาคำตอบจากความยาว
  - **Unambiguous Single Answer:** มีคำตอบที่ถูกต้องที่สุดเพียงข้อเดียว (`answer` ระบุ index `0`-`3`)
  - **Detailed Educational Explanation:** มีคำอธิบายเฉลยที่สอนวิธีคิดหรือให้เหตุผลทางวิชาการประกอบทุกข้อ เพื่อให้นักเรียนเรียนรู้จากข้อผิดพลาดได้ทันที
- **สัดส่วนระดับความยาก (Difficulty Ratio):**
  - กำหนดระดับความยากของชุด 50 ข้อใหม่ในแต่ละวิชาอย่างแม่นยำ:
    - **ง่าย (Easy) 15 ข้อ (30%):** ความรู้ความจำ นิยาม ศัพท์พื้นฐาน การคำนวณ 1 ขั้น
    - **ปานกลาง (Medium) 25 ข้อ (50%):** ความเข้าใจ การประยุกต์ใช้ กฎเกณฑ์ การคำนวณ 2 ขั้น
    - **ยาก (Hard) 10 ข้อ (20%):** การวิเคราะห์ เปรียบเทียบ แยกแยะโจทย์สถานการณ์ ประเมินค่า และแก้ปัญหาหลายขั้นตอน
- **Zero-Duplication Verification:** ผ่านการตรวจสอบความซ้ำซ้อนของคำถามทั้งระบบ 1,350 ข้อแบบ 100% ไม่พบข้อความคำถามซ้ำกันแม้แต่ข้อเดียว

### Exam Question Bank Subject-Centric Isolation & Builder Discipline (v1.229.108)

- **Subject-Centric Isolation in Question Bank (แยกคลังข้อสอบตามรายวิชาเด็ดขาด):**
  - ยกเลิกการแสดงผลแบบรวมทุกวิชาเป็นค่าเริ่มต้น (`selectedSubject` เปลี่ยนจาก `'all'` เป็น `'คณิตศาสตร์'`) ป้องกันปัญหาข้อสอบ 900 ข้อปะปนกันจนหายาก
  - **Subject Navigation Hub:** แถบเลือกรายวิชาด้านบนพร้อมไอคอนและตัวนับจำนวนข้อสอบสดจากฐานข้อมูล (Live Counter) เช่น `📐 คณิตศาสตร์ 100 ข้อ`, `📖 ภาษาไทย 100 ข้อ`, `🔬 วิทยาศาสตร์ 100 ข้อ` ฯลฯ ครบ 10 วิชา พร้อมตัวเลือกชั้นปี (`selectedGrade`)
  - **Active Subject Hero Banner:** แบนเนอร์แสดงสถานะวิชาที่เลือกพร้อมไอคอน สีประจำวิชา จำนวนข้อสอบในคลัง ปุ่มล้างตัวกรอง และชิปแนะนำตัวชี้วัด/หัวข้อเด่น (Suggested Topics) สำหรับคลิกเดียวเพื่อกรอง
  - **Subject Badge on Question Cards:** แสดงไอคอนและชื่อกลุ่มสาระบนการ์ดข้อสอบทุกข้ออย่างชัดเจน
- **Target Subject Enforcement in Exam Builder (ระบบล็อกวิชาเป้าหมายและป้องกันข้อสอบปนกัน):**
  - **Target Subject Selector:** ช่องเลือกกลุ่มสาระวิชาเป้าหมายในกล่องจัดชุดข้อสอบ (Exam Cart) ล็อกวิชาให้ชัดเจนก่อนออกชุดข้อสอบ
  - **Cross-Subject Validation Alert:** ตรวจจับอัตโนมัติหากครูเลือกข้อสอบข้ามกลุ่มสาระวิชา แสดงกล่องเตือนสีส้ม `⚠️ ตรวจพบข้อสอบหลายวิชาในชุดนี้` พร้อมแสดงรายการวิชาที่ปน และปุ่มด่วน `⚡ เก็บเฉพาะวิชา [X]` สำหรับคัดข้อสอบวิชาอื่นออกทันทีใน 1 คลิก
  - **Subject-Scoped Random Picker & Auto-Fill:** การสุ่มเลือกข้อสอบ (10, 20, 30 ข้อ) และการสุ่มเติมให้ครบตามเป้าหมาย (Auto-Fill Remaining) จะสุ่มจากวิชาและระดับชั้นที่เลือกเท่านั้น ไม่สุ่มข้ามวิชามาปน
  - **Safe Set Building:** การบันทึกชุดข้อสอบจะใช้ `targetSubject || selectedSubject` เป็นค่าประจำชุดข้อสอบโดยอัตโนมัติ
- **Subject Filter in Exam Sets Tab (ระบบกรองชุดข้อสอบตามวิชา):**
  - เพิ่มแถบเลือกวิชาในแท็บ "ชุดข้อสอบที่สร้างไว้" พร้อมตัวเลือก "ทั้งหมด" เพื่อให้ครูสามารถค้นหาและจัดระเบียบชุดข้อสอบตามวิชาที่สอนได้อย่างเป็นระเบียบ
  - ปรับการแสดงผลป้ายบนการ์ดชุดข้อสอบให้มีไอคอนประจำวิชาสอดคล้องกัน

### คลังสำนวนไทยอัจฉริยะ ป.4–6 (Thai Idiom Interactive Lab) — v1.229.107

- **5 Learning Modes (5 โหมดการเรียนรู้บูรณาการ):**
  - **Visual Meaning Decoder:** ถอดรหัสภาพสำนวน เทียบความหมายตรง (Literal) vs ความหมายเชิงอุปมา (Figurative) พร้อมคติสอนใจและการนำไปใช้จริง
  - **Interactive Real-World Scenarios:** แบบฝึกหัดสถานการณ์จำลองในชีวิตจริง (MCQ พร้อม Interactive Immediate Feedback และคำอธิบายเชิงลึก)
  - **Mystery Grid Reveal & Word Chain Builder:** ปริศนาเปิดแผ่นป้าย 4 เบาะแส + เกมต่อชิ้นส่วนคำสำนวนไทยแบบ Interactive Token Reorder
  - **Smart Idiom Catalog:** คลังค้นหาและกรองสำนวน 4 หมวดหมู่ (สัตว์, สุภาษิต/คำพังเพย, การใช้ชีวิต/การทำงาน, คุณธรรม/จริยธรรม)
  - **Worksheet Prep Lab:** ระบบฝึกคิด 3 ขั้นตอน (สังเกต → ถอดรหัส → สรุป) พร้อมปุ่มเปิดใบงานพิมพ์ A4 (`thai-idiom-hub-worksheet.html`) เชื่อมโยง 100%
- **Content Coverage:** 24 สำนวน ป.4–6 ครอบคลุมตัวชี้วัด ท 4.1 ป.4/1, ท 4.1 ป.5/1, ท 1.1 ป.4/2, ท 1.1 ป.5/2 ครบทุกฟิลด์ (ความหมาย, คติ, เรื่องเล่าบริบท, ตัวอย่าง, เบาะแส, โทเค็นคำ, แบบฝึก)
- **Visual Assets:** 6 ภาพประกอบการ์ตูนจิบิ AI WebP (800×600) + 18 SVG การศึกษาในโฟลเดอร์ `images/` ครบทุกสำนวน สื่อทั้งภาพฉากความหมายตรงและความหมายแฝง
- **Classroom Presentation Mode & Accessibility:**
  - โหมดฉายหน้าห้องเรียนขยายขนาดฟอนต์ด้วย `--font-scale`, รองรับ Smart TV / Projector
  - คอนโทรลเผยคำตอบ/เปิดป้ายทีละขั้น (Step-by-step reveal) สำหรับครูนำสอน
  - Keyboard shortcuts ครบครัน: `←` / `→` นำทาง, `Space` อ่านออกเสียง (TTS), `F` โหมดเต็มจอ, `1`–`5` สลับโหมดทันที
- **Media Contract & Verification:**
  - `kampai-content-kind="teaching-media"`, `MEDIA_SLUG="thai-idiom-hub"`, ไม่มี `submitScore`, มี `window.getState()` QA hook
  - ผ่านการตรวจ `verify:media`, `verify:game`, `verify:worksheet` (18/18), `pnpm build`, และ Playwright browser test (360×800, 768×1024, 1280×720) ครบทุกข้อกำหนด

### Interactive Simple Equation Media Revamp (v1.229.106)

- **Interactive Balance Scale Simulator (ตาชั่งสมดุลฟิสิกส์จำลอง):**
  - คานตาชั่งหมุนเอียงแบบ Dynamic Tilt Physics ตามน้ำหนักจริงของจานซ้ายและจานขวา พร้อมจานแขวนที่รักษาระนาบแนวนอนอัตโนมัติ (`transform: rotate(-θ)`)
  - กล่องของขวัญปริศนา $x$ (Mystery Box) และลูกตุ้มน้ำหนักทองเหลืองจำลอง
  - ปุ่มการกระทำทั้งสองข้างพร้อมกัน (Same Action on Both Sides): หักออกทั้งสองข้าง, เพิ่มทั้งสองข้าง, หารทั้งสองข้าง พร้อมแอนิเมชันและการอัปเดตสมการแบบ Real-time
  - ปุ่มแอบดูข้างในกล่อง $x$ (Peek Inside) เพื่อเฉลยและยืนยันน้ำหนักจริง
- **Singapore Math Bar Model Explorer (บาร์โมเดลเปรียบเทียบ):**
  - การเรนเดอร์แถบสี่เหลี่ยมเปรียบเทียบสัดส่วน (CPA Approach: Concrete-Pictorial-Abstract)
  - รองรับทั้งแบบส่วนรวม-ส่วนย่อย (Part-Whole Model สำหรับสมการบวกลบ) และแบบแบ่งเท่ากัน (Equal Parts Model สำหรับสมการคูณหาร) รวมถึงสมการ 2 ขั้นตอน
- **Real-World Equation Stories (นิทานสถานการณ์ในชีวิตประจำวัน):**
  - 4 การ์ดสถานการณ์จริงที่เด็กประถมคุ้นเคย: ร้านเครื่องเขียน (การบวก), กระปุกออมสิน (การลบ), ถุงลูกกวาดวันเด็ก (การคูณ), แบ่งพิซซ่า (การหาร)
  - เชื่อมโยง 3 ลำดับ: เรื่องราว ➔ ภาพจำลอง ➔ ประโยคสัญลักษณ์สมการ พร้อมเสียงบรรยายภาษาไทย (Web Speech / KAMPAI TTS)
- **Step-by-Step Solver & Practice (ระบบแก้สมการทีละก้าวพร้อมตรวจคำตอบ):**
  - ระบบถามตอบ Guided Interactivity เลือกการกระทำที่ถูกต้องทั้งสองข้างทีละชั้น พร้อมข้อเสนอแนะทันที (Immediate Feedback)
  - ขั้นตอนการตรวจคำตอบ (Check Answer Step) โดยการแทนค่าคำตอบกลับเข้าไปในสมการเดิมเพื่อยืนยันว่าซ้ายเท่ากับขวาจริง
- **Sandbox Playground for Teachers & Classrooms (สนามทดลองอิสระ):**
  - ครูสามารถปรับแต่งสมการ $ax + b = c$ ได้อย่างอิสระทั้ง 4 การดำเนินการ
  - ตาชั่ง บาร์โมเดล และวิธีทำทีละขั้นตอนจะปรับเปลี่ยนตามสมการใหม่อัตโนมัติทันที รองรับการฉายขึ้นจอโปรเจกเตอร์หรือทีวีห้องเรียน
- **Classroom-First & Accessibility:**
  - รองรับ Viewport 360×800 (มือถือ), 768×1024 (แท็บเล็ต), และ 1280×720 (โปรเจกเตอร์ห้องเรียน) โดยไม่มี Horizontal Scroll Overflow
  - รองรับ `prefers-reduced-motion` และ Keyboard Focus Visible มาตรฐาน WCAG AA
  - สอดคล้องตามสัญญา `MEDIA.md`: มี `MEDIA_SLUG`, `KAMPAI.setSlug`, โหมด learn/practice, ปุ่ม `KAMPAI.goHome()`, เชื่อมโยงใบงานคู่ `simple-equation-worksheet.html` และไม่เรียก `submitScore`

### Exam System Quality, Scoring Integrity & OMR Student Bubbles (v1.229.105)

- **Scoring Equality Bugfix:** แก้ไขปัญหาการตรวจคะแนนใน `ExamOnline.tsx` จาก strict equality (`ans === correctAns`) เป็น `Number(ans) === Number(correctAns)` เพื่อรองรับ choice index 0 (ข้อ ก.) และตัวเลขใน JSONB ที่อาจเก็บเป็น string หรือ number ทำให้ไม่เสียคะแนนโดยไม่ตั้งใจ
- **Timer Countdown Side-Effect Fix:** แยกการตรวจนับเวลาหมด (`timeRemaining === 0`) ออกจาก `setTimeRemaining` state updater callback มาเป็น dedicated `useEffect` ป้องกัน React state loop และ render error
- **Default Grade Alignment:** ปรับระดับชั้นเริ่มต้นในระบบสอบออนไลน์ `ExamOnline.tsx` จาก `'ป.5'` เป็น `'ป.4'` ให้สอดคล้องกับคลังข้อสอบและชุดข้อสอบมาตรฐาน 9 วิชา
- **OMR Dynamic Grid Compilation Fix:** ปรับแก้ dynamic Tailwind class `grid-cols-${colCount}` ใน `PrintableOMRSheet.tsx` ให้ใช้ static column mapping พร้อม inline styles `gridTemplateColumns` ป้องกัน layout พังหรือหดเหลือ 1 คอลัมน์ตอนพิมพ์กระดาษคำตอบ
- **OMR 2-Digit Student Number Bubbles:** เพิ่มบล็อกฝนรหัสเลขที่นักเรียน 2 หลัก (หลักสิบ 0–4, หลักหน่วย 0–9) ลงบนกระดาษคำตอบ OMR พร้อมรองรับการตรวจผ่าน Google Gemini AI Vision แบบอัตโนมัติ
- **2-Column Compact Printable Exam Paper:** เพิ่ม 2-column compact print layout (`print:grid-cols-2 print:gap-x-6 print:gap-y-3`) ใน `PrintableExamPaper.tsx` เพื่อให้ข้อสอบ 20–25 ข้อจัดลงในกระดาษ A4 พิมพ์หน้า-หลัง (2 หน้า) ได้พอดี ประหยัดกระดาษของโรงเรียน
- **Security & Key Fallback Clean-up:** ลบ hardcoded fallback API key (`AIzaSy...`) ออกจาก `omr-scanner.service.ts` และ `TeacherExamManagement.tsx` พร้อมเพิ่มการแจ้งเตือน toast เมื่อไม่พบ `VITE_GEMINI_API_KEY`

### Target Question Count, Smart Auto-Fill & Exam Set Editing (v1.229.104)

- **Target Question Count Configuration (กำหนดเป้าหมายจำนวนข้อใน 1 ชุด):**
  - ตัวเลือกจำนวนข้อมาตรฐานด่วน `10 ข้อ` | `20 ข้อ (แนะนำ ⭐)` | `30 ข้อ` พร้อมโหมดระบุเอง (Custom Target 1–100 ข้อ)
  - แถบความคืบหน้า (Progress Bar) และตัวนับสถานะแบบ Real-time แสดงจำนวนข้อที่เลือกแล้วเทียบกับเป้าหมาย (เช่น `1 / 20 ข้อ (ยังขาดอีก 19 ข้อ)`)
- **Smart Auto-Fill Remaining (ระบบสุ่มเติมให้ครบตามเป้าหมาย):**
  - ปุ่ม `⚡ สุ่มเติมให้ครบ [X] ข้อ`: สุ่มเฉพาะข้อสอบที่ยังไม่ได้เลือกมาเติมให้เต็มจำนวนเป้าหมาย โดยคงข้อสอบเดิมที่ครูเลือกไว้ครบถ้วน
  - ระบบค้นหาข้อสอบจากคลังปัจจุบัน และขยายไปยังคลังรายวิชาอัตโนมัติหากข้อสอบในตัวกรองมีไม่เพียงพอ
- **Existing Exam Set In-Place Editing (ระบบแก้ไขและเพิ่มข้อสอบเข้าชุดเดิม):**
  - ปุ่ม `✏️ แก้ไข / เพิ่มข้อ (N)` บนการ์ดชุดข้อสอบเดิม: โหลดข้อสอบเดิมทั้งหมดเข้าสู่ตะกร้า (Cart) และสลับกลับมาที่แท็บ "คลังข้อสอบ" อัตโนมัติ เพื่อให้ครูเลือกข้อสอบเพิ่มหรือกดสุ่มเติมต่อได้ทันที
  - แถบแบนเนอร์แจ้งเตือนสถานะการแก้ไข (Editing Mode Banner) พร้อมปุ่มยกเลิก
  - บันทึกการแก้ไขแบบ In-Place ผ่าน `updateExamSet` โดยไม่ออกชุดข้อสอบซ้ำซ้อน
- **Accidental Under-fill & Safety Guards:**
  - **Incomplete Set Guard Dialog:** หากบันทึกชุดข้อสอบที่มีจำนวนข้อน้อยกว่าเป้าหมาย จะมีหน้าต่างยืนยันพร้อมปุ่ม `⚡ สุ่มเติมให้ครบ X ข้อ แล้วบันทึก` ทันที ป้องกันการสร้างชุดข้อสอบ 1 ข้อโดยไม่ตั้งใจ
  - **Low Question Count Warning:** แสดงป้ายเตือนสีส้ม `⚠️ มีเพียง N ข้อ — กดแก้ไขเพื่อเลือกข้อสอบเพิ่ม` บนการ์ดชุดข้อสอบที่มีน้อยกว่า 5 ข้อ
  - **Delete Exam Set Dialog:** ปุ่มลบชุดข้อสอบพร้อมกล่องข้อความยืนยันก่อนลบ เพื่อจัดการชุดข้อสอบที่สร้างผิดพลาด
- **Light-Mode Strict Compliance:** ทุกส่วนใช้ CSS vars มาตรฐาน ปราศจากคลาส `dark:` และโทนสีตาม Design System

### Grade 4 Curriculum Question Bank & Smart Exam Builder (v1.229.103)

- **Curriculum-Aligned Question Bank (900 Questions):** คลังข้อสอบปรนัย 4 ตัวเลือก ป.4 ครบทั้ง 9 กลุ่มสาระการเรียนรู้ วิชาละ 100 ข้อ อ้างอิงตามมาตรฐานตัวชี้วัด สพฐ. โดยระบุรหัสตัวชี้วัดและคำอธิบายในฟิลด์ `topic` ทุกข้อ (เช่น `[ท 1.1 ป.4/1]`, `[ค 1.1 ป.4/1]`, `[ว 2.1 ป.4/1]`, `[ต 1.1 ป.4/1]`) พร้อมคำอธิบายเฉลย (`explanation`) และระดับความยาก (`difficulty`) — ขยายจาก 540 เป็น 900 ข้อโดยเพิ่มตัวชี้วัดรอบ 2-3 เน้นปานกลาง/ยากเพิ่มเพื่อความสมดุล (migration 543)
- **Smart Selection & Random Picker Toolbar:**
  - **Indicator / Topic Filter Dropdown:** ตัวกรองตามตัวชี้วัด สพฐ. เพื่อคัดกรองข้อสอบเฉพาะเรื่องหรือสาระที่ต้องการ
  - **Quick Action Buttons:** ปุ่ม "เลือกทั้งหมดในหน้านี้" (Select All), "ยกเลิกในหน้านี้" (Deselect All)
  - **Preset Random Picker:** ปุ่มสุ่มเลือกข้อสอบด่วน 10 ข้อ, 20 ข้อ (แนะนำสำหรับแบบทดสอบมาตรฐาน), และ 30 ข้อ พร้อมตั้งชื่อชุดข้อสอบให้อัตโนมัติ
- **Exam Cart & Difficulty Breakdown:**
  - แสดงสัดส่วนระดับความยากของข้อสอบที่เลือกในชุด (ง่าย / ปานกลาง / ยาก) แบบ Real-time
  - **Cart Review Dialog:** หน้าต่างพรีวิวและตรวจทานข้อสอบที่เลือกในชุดก่อนบันทึก สามารถตรวจสอบโจทย์ ตัวเลือก เฉลย และคำอธิบาย รวมถึงลบข้อที่ไม่ต้องการออกทีละข้อได้
- **Pre-configured Grade 4 Exam Sets:** ติดตั้งชุดข้อสอบมาตรฐาน ป.4 วิชาละ 20 ข้อ รวม 9 วิชา พร้อมรหัส PIN เฉพาะวิชา (`THAI401`, `MATH401`, `SCI401`, `SOC401`, `HIST401`, `ENG401`, `HEA401`, `ART401`, `CAR401`) สำหรับเปิดสอบออนไลน์และพิมพ์ข้อสอบ A4/OMR ทันที
- **Light-Mode Strict Compliance:** ทุกคอมโพเนนต์ใช้โทนสีและ CSS vars ตามมาตรฐาน (`bg-background`, `bg-card`, `border-border`, `text-primary`) ปราศจากคลาส `dark:`

### Integrated Exam System & Mobile OMR Scanner (v1.229.101)

- **Native Exam Architecture:** บูรณาการระบบจัดการข้อสอบ คลังข้อสอบ และการตรวจ OMR จากภายนอกเข้าสู่ระบบของโรงเรียนบ้านคำไผ่โดยตรง (Native React + TypeScript + Supabase RLS)
- **Real Student Roster Integration:** เชื่อมต่อกับตาราง `students` ผ่าน `studentsService.getByClass(grade)` แสดงภาพประจำตัวนักเรียน `<PersonAvatar>` ควบคู่ชื่อ-นามสกุลเสมอตาม DESIGN.md Rule 14.13
- **Dual-Mode Examination:**
  1. **Online Exam Runner (`/exam`):** รองรับรหัส PIN เข้าสอบ, การจับเวลาถอยหลังแบบ Sticky, ปุ่มตัวเลือกสัมผัสขนาดใหญ่ (ขั้นต่ำ 44×44px) และตรวจความครบถ้วนก่อนส่ง
  2. **Classroom Paper Exam & OMR (`/teacher/exam`):** จัดพิมพ์ข้อสอบ A4 และกระดาษคำตอบ OMR พร้อม 4 Fiducial Corner Markers สำหรับการตรวจจับมุมของกล้อง
- **Mobile AI Vision OMR Scanner:** ครูใช้สมาร์ทโฟนเปิดกล้องหลัง (`facingMode: 'environment'`) ถ่ายหรือสแกนกระดาษคำตอบ ระบบส่ง AI Vision (Gemini 2.0 Flash) วิเคราะห์รอยฝน ตรวจคะแนน และบันทึกลงตาราง `exam_submissions` อัตโนมัติ
- **Educational Hub Integration:** เชื่อมโยงเข้ากับพื้นที่ครูณัฐพงษ์ (`/h/nattapong`), เส้นทางลัด `/nattapong`, และเมนูระบบจัดการข้อสอบใน Teacher Portal
- **Light-Mode Strict Compliance:** ใช้ CSS vars มาตรฐาน (`bg-background`, `bg-card`, `text-foreground`, `border-border`) ปราศจากคลาส `dark:` และไม่มี hex color hardcoded

### Virtue Certificates, Digital Passport & Classroom Privilege Tokens (v1.229.114)

- **Printable Virtue Certificate A4 Landscape (`VirtueCertificateModal.tsx`):**
  - จัดหน้าพิมพ์มาตรฐาน A4 แนวนอน (`297mm × 210mm`) พอดี 1 คน 1 หน้า ด้วย CSS `@page { size: A4 landscape; margin: 0; }` และ `.certificate-sheet { page-break-after: always; }`
  - ลวดลายกรอบกนกสีทอง-น้ำเงิน (Gold & Navy) พร้อมลายน้ำตราโรงเรียนบ้านคำไผ่
  - แสดงชื่อ-สกุล, ชั้นห้องเลขที่, ข้อความยกย่องตามยศฮีโร่และระดับเลเวล, วันที่ออกเป็นเลขไทย, ช่องลงนามคู่ (ครูประจำชั้น + ผู้อำนวยการ)
  - QR Code ตรวจสอบความถูกต้องรายบุคคล ชี้ไปยัง `/virtue-bank/[student_code]`
  - รองรับตัวกรองการพิมพ์แบบกลุ่ม (Batch Print): พิมพ์รายคน, พิมพ์ทั้งห้อง, กรองเลเวล $\ge 2$, กรองเลเวล $\ge 3$, และ Top 5 / Top 10
- **Digital Virtue Passport & Portfolio Sheet A4 Portrait (`VirtuePassportModal.tsx`):**
  - จัดหน้าพิมพ์มาตรฐาน A4 แนวตั้ง (`210mm × 297mm`) สำหรับใส่แฟ้มสะสมงาน (Portfolio)
  - สรุปผลงานเชิงบวกรายเทอม, รูปถ่ายนักเรียน (`PersonAvatar`), ตารางสรุปคุณธรรม 5 มิติ
  - แผนผังเรดาร์คุณธรรม 5 มิติแบบ Pure Inline SVG (`SvgRadarChart`) เรนเดอร์คมชัด 100% ไร้ดีเลย์ในการพิมพ์
  - ไฮไลท์ 5 บันทึกความดีเด่นล่าสุด (Top 5 Good Deeds)
  - สถิติบูรณาการระบบโรงเรียน (School Synergy Integration): แต้มธนาคารขยะ, จำนวนครั้งการออมธนาคารพอเพียง, และสถิติการมาเรียน
  - ช่องลงนามและข้อเสนอแนะ 2 ฝ่าย: ความเห็นครูประจำชั้น และ ความเห็นผู้ปกครอง
- **Classroom Privilege Tokens & Zero-Budget Token Economy (`ClassroomPrivilegeManager.tsx` & Migration 548):**
  - ตาราง `classroom_privileges` และ `privilege_redemptions` พร้อม RLS แยกสิทธิ์ครูและนักเรียน
  - ฟังก์ชัน RPC อะตอมิก `redeem_classroom_privilege` ป้องกัน Race Condition และตรวจสอบคะแนนคงเหลือตามสูตร Dual-Metric ไม่ลดคะแนนเกียรติยศสะสม
  - ปุ่มทางลัด "เพิ่มชุดคูปองแนะนำ (6 รายการ)" สำหรับครูประจำชั้นสร้างคูปองในห้องเรียนได้ทันที
  - หน้าต่างจัดการคูปองใน Conduct Management (แท็บที่ 5) พร้อมปุ่ม "ยืนยันการใช้สิทธิ์ (Mark Used)"
- **Student Hero Portal Redemption Integration (`StudentHeroPublic.tsx`):**
  - เพิ่มการ์ดคูปองสิทธิ์พิเศษประจำห้องเรียน แสดงคะแนนความดีพร้อมแลก, รายการคูปองที่แลกได้พร้อมปุ่มกดแลกสิทธิ์
  - ชิปแสดงคูปองที่นักเรียนถือครองอยู่พร้อมใช้งาน เพื่อนำไปแสดงต่อคุณครู

### Virtue Ledger Audit & Multi-Tab Real-Time Coordination (v1.229.113)

- **Audit & Migration 547 (Fix Reward Deductions Category):**
  - ตรวจสอบรายการใน `conduct_scores` ทั้งหมด 572 รายการ (ปี 2569) พบรายการหักคะแนน 9 รายการที่มีเหตุผลว่า "รับรางวัลแล้ว" / "แลกรางวัล" บันทึกเป็น `category = 'discipline'`
  - Migration 547 ปรับปรุงรายการย้อนหลังทั้งหมดให้เป็น `category = 'reward'` และปรับปรุง SQL RPCs (`get_top_heroes`, `claim_reward`, `lookup_student_balance`) ให้ยกเว้น `category = 'reward'` จากการหักคะแนนเกียรติยศสะสม (Honor Score) ไม่ให้อันดับเด็กตกจากการรับรางวัล
- **Form Category & Preset Reasons Expansion:**
  - เพิ่มหมวดหมู่ `reward` (แลกของรางวัล 🎁) ใน `PRESET_REASONS.deduct` ของ `ConductManagement.tsx` พร้อมเหตุผลสำเร็จรูป ("รับรางวัลแล้ว 🎁", "แลกของรางวัลจากธนาคารความดี 🎁", "แลกสิทธิ์/ของรางวัลกิจกรรม 🎪", "แลกอุปกรณ์การเรียน ✏️") เพื่อป้องกันครูบันทึกหมวดหมู่วินัยซ้ำซ้อน
- **Real-Time Cross-Tab Query Coordination:**
  - ผสาน `useQueryClient` และ `refreshKey` ข้ามทั้ง 4 แท็บ (`RecordTab`, `BulkRecordTab`, `LeaderboardTab`, `HistoryTab`) ให้ซิงค์ข้อมูลเรียลไทม์ทันทีหลังการบวก/หัก/ลบคะแนน โดยไม่ต้องรีเฟรชหน้าจอ
- **Bulk Record Tab Balance Preview:**
  - ในรายการเลือกนักเรียนแบบหลายคน (`BulkRecordTab`) เพิ่มชิปแสดงยอดคะแนนปัจจุบัน (`สะสม X · แลกได้ Y`) ท้ายชื่อนักเรียนแต่ละคน เพิ่มความมั่นใจให้คุณครูก่อนตัดสินใจบันทึก
- **PostgREST 1,000-Row Ceiling Fix:**
  - เพิ่ม `.range(0, 1999)` ใน `conductService.getAll()` และ `conductService.getPublicPositive()` ป้องกันข้อมูลถูกตัดทิ้งเมื่อตารางมีขนาดเกิน 1,000 แถว
- **Positive Reinforcement Display for Net Demerits:**
  - ในแท็บอันดับ หากนักเรียนมีคะแนนสุทธิติดลบ แสดง `0 สะสม` พร้อมป้ายกำกับ `(ปรับปรุงพฤติกรรม -X)` สอดคล้องกับแท็บบันทึกรายคน และเป็นไปตามหลักจิตวิทยาเชิงบวกของเด็ก

### Dual-Metric Virtue Points & Non-Demoting Hero Rankings (v1.229.99)

- **Dual-Metric Virtue Architecture:** แยกประเภทคะแนนความดีอย่างชัดเจนเพื่อไม่ให้การให้รางวัลแก่นักเรียนสร้างผลกระทบเชิงลบต่ออันดับเกียรติยศ:
  1. **คะแนนความดีสะสมเกียรติยศ (Total Honor Score / All-time Deeds):** คำนวณจาก `คะแนนความดีบวกทั้งหมด - คะแนนพฤติกรรมเสื่อมเสีย (วินัย/ความประพฤติ)` ใช้สำหรับตัดสินอันดับในหอเกียรติยศ (Hall of Fame), Top 10 ฮีโร่หน้าแรก และระดับเลเวลฮีโร่ (LV.1–5) **การนำคะแนนไปแลกของรางวัลในธนาคารขยะจะไม่ลดทอนคะแนนนี้โดยเด็ดขาด** (Zero-Penalized Redemption)
  2. **คะแนนความดีพร้อมแลก (Net Spendable Balance):** คำนวณจาก `คะแนนความดีสะสมเกียรติยศ - คะแนนความดีที่ใช้แลกของรางวัลไปแล้ว` ใช้สำหรับตรวจสอบสิทธิ์และหักแต้มในการแลกของรางวัลธนาคารขยะ
- **Database & RPC Migration (Migration 540):**
  - อัปเดต `category = 'reward'` ให้กับรายการหักคะแนนจากการแลกของรางวัล
  - อัปเกรด RPC `get_top_heroes` ให้ไม่หักคะแนนที่ `reward_claim_id IS NOT NULL` ใน `total_xp` และส่งคืน `available_points` ควบคู่กัน
  - ปรับปรุง RPC `lookup_student_balance` คืนค่า `virtue_points_earned`, `virtue_points_spent`, และ `virtue_points_available`
- **Reassuring Dual-Metric UX:**
  - **หอเกียรติยศ (`HallOfFame.tsx`):** แสดงป้ายคะแนนสะสม (🌟) พร้อมจำนวนแต้มพร้อมแลก (🎁) และเพิ่มข้อความชี้แจงสร้างความมั่นใจใน Hero Band
  - **หน้าแรก (`HomeMainContent.tsx`):** โปรไฟล์ฮีโร่เด่นและรายการคนดีคำไผ่แสดงทั้งคะแนนสะสมและคะแนนพร้อมแลก
  - **หน้าร้านค้าของรางวัล (`RewardsCatalog.tsx`):** ตรวจสอบแต้มแสดงการ์ด 2 คอลัมน์ชัดเจน (แต้มธนาคารขยะ vs คะแนนความดี) พร้อมแบนเนอร์ *"การแลกของรางวัลจะไม่ลดคะแนนความดีสะสมหรืออันดับของคุณในหอเกียรติยศ"*
  - **หน้าต่างส่งคำขอและอนุมัติ (`RewardClaimDialog.tsx` & `AdminDirectRedeemDialog.tsx`):** แจ้งเตือนยอดพร้อมแลก ยอดสะสม และข้อความย้ำเตือนว่าหักเฉพาะคะแนนพร้อมแลก
- **Light-Mode Strict Compliance:** ทุกคอมโพเนนต์ใช้ Tailwind CSS vars (`bg-background`, `text-foreground`, `border-border`) ปราศจากคลาส `dark:` ตาม Hard Rules

### Unified Conduct Ledger & Waste Bank Direct Redemption (v1.229.98)

- **Unified Conduct Ledger Integration:** ผูกความสัมพันธ์การแลกของรางวัลธนาคารขยะเข้ากับสมุดบัญชีคะแนนความดี (`conduct_scores`) โดยตรงผ่านคอลัมน์ `reward_claim_id` พร้อม cascade delete เมื่อถูกปฏิเสธ/ลบ
- **Automatic Score Deduction on Approval:** ฟังก์ชัน `approve_reward_claim` ทำการสร้างเรคคอร์ดหักคะแนนความดี (`type = 'deduct'`) ใน `conduct_scores` อัตโนมัติด้วยเหตุผล `"แลกของรางวัล: {ชื่อรางวัล}"` ป้องกันการลืมหักคะแนนหรือการบันทึกหักคะแนนด้วยมือซ้ำซ้อน
- **Admin Direct Redeem Dialog:** เพิ่มคอมโพเนนต์ `AdminDirectRedeemDialog` (`src/components/admin/waste-bank/AdminDirectRedeemDialog.tsx`) และปุ่ม "แลกรางวัลให้นักเรียน" ในแท็บการอนุมัติ (`ClaimsApproval`) ให้ครู/แอดมินสามารถค้นหานักเรียน ตรวจสอบยอดคะแนนความดีคงเหลือจริง เลือกลดสต็อกของรางวัล และตัดแต้มอนุมัติมอบของรางวัลได้ทันทีในคลิกเดียว (Single Transaction ผ่าน RPC `admin_claim_and_approve_reward`)
- **Net Score Ranking Engine:** ปรับปรุง `get_top_heroes` ให้คำนวณคะแนนสุทธิ `(SUM(add) - SUM(deduct))` กรองเฉพาะนักเรียนที่มีคะแนนสุทธิ `> 0` ในปีการศึกษาปัจจุบัน สำหรับแสดงผลบน `HomeMainContent` (Top 10 Hero) และ `HallOfFame` ป้องกันนักเรียนที่มีคะแนนสุทธิติดลบขึ้นสู่หน้าแรก
- **Clean Invalidation & Balance Calculation:** อัปเดต `lookup_student_balance` ให้นับคะแนนความดีที่ถูกใช้ (`virtue_points_used`) เฉพาะคำขอที่สถานะ `pending` เท่านั้น เพื่อไม่ให้หักซ้ำซ้อนกับเรคคอร์ด `deduct` ใน `conduct_scores` เมื่อคำขอได้รับอนุมัติแล้ว พร้อมเชื่อมโยง `queryClient.invalidateQueries` ทั้งสาย `conduct` และ `waste-bank`

### Rewards Management Backend UX (v1.229.97)

- **In-place Dialog Modal:** ฟอร์มสร้าง/แก้ไขของรางวัลถูกย้ายจากการ์ดด้านบนหน้า เข้าสู่ `<Dialog>` กึ่งกลางหน้าจอ ช่วยรักษาตำแหน่ง Scroll ของหน้ารายการของรางวัล 100% ไม่เลื่อนจอขึ้นลงไปมา
- **In-place Quick Stock Stepper:** ปรับปรุง `StockQuickEditor` บนการ์ดโดยตรง ให้ทั้งแอดมินและครูเจ้าของรางวัล (`canEdit`) ปรับสต็อกได้สะดวกรวดเร็วผ่านปุ่ม `-1`, `+1`, `-5`, `+5` พร้อมช่องกรอกตัวเลขและบันทึก ณ จุดนั้นทันที
- **1:1 Full-bleed Aspect Ratio & OptimizedImage:** ปรับช่องแสดงรูปภาพการ์ดเป็น `aspect-square` (1:1) เต็มกรอบ `object-cover` สอดคล้องกับหน้าแสดงผลจริงของนักเรียน พร้อมเชื่อมต่อ `OptimizedImage` (`preset="rewardCard"`) ขนาด 400×400 px WebP (~30 KB) โหลดเร็ว คมชัด


### Optimized Image & Edge CDN Delivery (v1.229.96)

- **Supabase Edge Transformation:** แปลง Supabase Storage URL สู่ `/storage/v1/render/image/public/` พร้อมพารามิเตอร์ `width`, `height`, `quality=75-80`, `format=webp`, `resize=cover`
- ลดขนาดไฟล์รูปถ่ายจากสมาร์ทโฟน 12–13MB เหลือเพียง 25–35KB (ลด 99.7%) และแคชผ่าน Cloudflare Edge CDN (`CF-Cache-Status: HIT`)
- **Off-Thread Decoding:** ใช้ `decoding="async"` เสมอเพื่อถอดรหัสรูปนอก Main UI Thread รักษาความลื่นไหล 60 FPS ไร้อาการสะดุด (No Jank/Stuttering)
- **LCP & Progressive UX:** แถวบนสุด (4 การ์ดแรก) โหลดแบบ `priority` (`loading="eager"`, `fetchpriority="high"`), การ์ดถัดไปใช้ `loading="lazy"` พร้อม Shimmer Skeleton ระหว่างรอ และ Smooth Fade-In 300ms เมื่อรูปพร้อม
- **GPU Compositing:** ใส่ `transform-gpu will-change-transform` ป้องกันการกระตุกเมื่อ Hover Zoom
- **Pre-upload Compression:** บีบอัดรูปฝั่ง Client ใน `rewardsService.uploadImage` ด้วย `compressImage` (800×800 WebP) ก่อนอัปโหลด ป้องกันไฟล์ใหญ่เข้าสู่ระบบ


### Auth readiness and Page Builder access (v1.229.54)

- Provider order: QueryClientProvider → AuthProvider → application consumers. AuthProvider uses the same query client for role/menu reads and realtime invalidation.
- `useAuth().loading` covers initial session and both permission reads, including refresh; do not redirect or grant privileged UI while it is true.
- `authError` is a user-safe Thai message; `retryAuth()` retries the failed session or permission stage. ProtectedRoute and PortalProtectedRoute show AuthLoadError with a keyboard-accessible “ลองใหม่” button, keeping the requested URL on failure.
- Unknown/missing role or either query error never becomes admin. Missing menu row means no additional menus. Query keys include user ID and identity generation; late responses cannot restore a previous user's role after switch/sign-out. SIGNED_IN, TOKEN_REFRESHED and USER_UPDATED revalidate even for the same user, outside the auth callback.
- `/admin/page-builder` uses the existing `PortalProtectedRoute allow={['admin']}` API. This is a client UX gate, not a substitute for server RLS. No database policies or other routes are changed.
- Verification: `node scripts/test-auth-readiness.mjs` uses real provider/service/guards and the App editor route registration over HTTP at 360×800 and 1280×720, with synthetic auth/database responses and no production writes.

### QuickMenu — teacher conduct access (v1.229.53)

- ธนาคารความดี (`conduct` → `/admin/dashboard/conduct`) เป็นเมนูพื้นฐานของ role `teacher`; ไม่ต้องมีใน `allowedMenus` และไม่ต้องเพิ่มสิทธิ์รายบัญชีเมื่อสร้างครูใหม่
- สิทธิ์เมนูลัด = admin หรือ (role เป็น teacher และเป็นเมนูพื้นฐานครู) หรือได้รับ menu ID ใน `allowedMenus` โดยชัดแจ้ง; parent/viewer/unknown ไม่ได้รับสิทธิ์พื้นฐานครูโดยอัตโนมัติ
- คงรายการ/ลำดับ shared quick menu ที่ผู้ดูแลจัดไว้ ไม่เพิ่มสิทธิ์ scan หรือระบบอื่น และไม่เปลี่ยน RLS/สิทธิ์แก้ไขหรือลบคะแนน
- Regression: `node scripts/test-teacher-conduct-access.mjs` ตรวจคอมโพเนนต์จริงผ่าน HTTP/browser ด้วย synthetic roles ทั้งสองขนาดจอ; ไม่ใช่การทดสอบบันทึกคะแนนด้วยบัญชีครูจริง

### Savings Bank Access And Ledger (v1.229.25)

- Public rankings and recent activity use allowlisted RPC payloads. Never include student codes, balances, amounts, notes or recorder identities in those feeds.
- Rankings load all pages before calculating school totals. Public and parent screens distinguish loading/failure from an empty account and offer retry.
- Parent requests are keyed by student ID and authorized against `parent_student_links` in SQL. Changing children must not display the previous child's balance.
- Deposit/withdraw forms reject fractional baht; confirmations and Thai speech use the RPC-confirmed account balance, never a locally predicted balance.
- Mutation RPCs serialize writes per student, rebuild the dated ledger and roll back operations that create a negative historical balance. Direct client table writes are revoked.
- Continuous QR resumes after closing the confirmation, not while the confirmation is visible.
- Verification and rollout limitations: `docs/savings-bank-security-qa.md`. A passing frontend build alone does not verify SQL, RLS, concurrency or production rollout.

### Waste Bank Results (`/waste-bank/results`)

- หน้าสาธารณะเล่าเรื่องตามลำดับ Hero → KPI ภาคเรียนปัจจุบัน → ขั้นตอนดำเนินงาน → กราฟ → Top 10 → เป้าหมาย/ไฮไลต์ → แกลเลอรี่ → QR แชร์หน้า
- ส่วน “รางวัลสำหรับนักเรียน” ดึงรายการรางวัลที่เปิดใช้งานและภาพจาก `rewardsService.getActive()` โดยตรง เพื่อให้ข้อมูลตรงกับหน้าแลกรางวัลและไม่เก็บภาพซ้ำ
- Top 10 ต้องใช้ `PersonAvatar` คู่ชื่อเสมอ และ payload สาธารณะห้ามมี student ID หรือข้อมูลธุรกรรมรายบุคคล
- แกลเลอรี่มีหมวดคงที่ `waste_delivery`, `reward_claim`, `reward_handover`; ผู้ชมเห็นเฉพาะภาพ `is_published` ของภาคเรียนปัจจุบันผ่าน signed URL จาก private bucket
- หลังบ้านใช้ React Hook Form + Zod, รูปใหม่เริ่มเป็นฉบับร่าง, mutation ทุกชนิด invalidate query key `waste-bank-showcase`
- QR Code ชี้ canonical URL `https://kampai-school.vercel.app/waste-bank/results` และดาวน์โหลด PNG 1200×1200 ได้
- Component ห้าม query Supabase โดยตรง ให้ผ่าน `wasteBankShowcaseService` เท่านั้น

### Shared 3-Bank Primitives (`@/components/bank`) — v2.9.0

ชุดคอมโพเนนต์กลางสำหรับทั้ง 3 ธนาคาร (แทนที่ไฟล์เดิมที่ถูกลบ: `src/components/bank/bank.css`, `BankDashboard.tsx`, `BankWidget.tsx`, และ `src/services/bank-dashboard.service.ts`) ใช้เฉพาะ CSS variables (`--bank-virtue-*`, `--bank-waste-*`, `--bank-savings-*`) + `cn()` โดยไม่มี hex hardcode, ไม่มี `dark:`, และไม่มีสีต้องห้าม:

| Export | Path | หน้าที่ |
|---|---|---|
| `BANK_THEME`, `BankDomain` | `src/components/bank/bank-theme.ts` | ตารางแมป token ต่อธนาคาร (`'virtue' \| 'waste' \| 'savings'`) — ชื่อ, หน่วยเริ่มต้น, ไอคอน, คลาส `solid`/`soft`/`border`/`borderTop`/`ink`/`activeTab` |
| `<BankKpiStrip />` | `src/components/bank/BankKpiStrip.tsx` | แถบ KPI แบบ shadcn `<Card>` ขอบบนบาง `border-t-2` (`border-t-bank-*`), `tabular-nums`, รองรับ 2/3/4 คอลัมน์, `<Skeleton>` loading และ `role="alert"` error+retry (ห้ามแสดง `0` เมื่อโหลดพลาด) |
| `<BankFilterBar />` | `src/components/bank/BankFilterBar.tsx` | แถบค้นหา + กรองชั้นเรียน + ช่วงเวลา + ช่วงวันที่ + ปุ่มล้างตัวกรอง ทุกคอนโทรล `min-h-11` (≥44px) ใช้งานสะดวกที่ `360×800` และ `1280×720` |
| `<BankTabBar />` | `src/components/bank/BankTabBar.tsx` | แถบแท็บครอบ shadcn `<Tabs>` รองรับเลื่อนแนวนอนบนมือถือ (`overflow-x-auto`), badge ตัวเลขงานค้าง, และ active highlight ตามสีประจำธนาคาร |
| `<BankWalletPill />` | `src/components/bank/BankWalletPill.tsx` | ชิปแสดงยอดแต่ละกระเป๋า (`soft`/`solid`, `sm`/`md`) แยกไอคอน สี และหน่วยของความดี/ขยะ/ออมทรัพย์ชัดเจน |

### Virtue Bank Widget (`VirtueBankWidget` in `src/components/home/HomeRightSidebar.tsx`)

- วิดเจ็ต sidebar หน้าแรกสำหรับแสดง Top 5 นักเรียนที่มีคะแนนความดีสะสมสูงสุดประจำปีการศึกษา
- สไตล์การ์ด: พื้นหลัง `bg-card border border-bank-virtue-border rounded-2xl`, Header `bg-bank-virtue text-bank-virtue-foreground`, แถบสถิติ `bg-bank-virtue-soft` (เข้าคู่กับ `WasteBankWidget` และ `SavingsBankWidget`)
- สรุปตัวเลข 2 มิติ: คะแนนสะสมรวม (`totalScores` สี `text-bank-virtue-ink`) และบันทึกความดีรวม (`totalDeeds` สี `text-foreground`)
- รายการ Top 5: เหรียญรางวัลไล่เฉด 🥇🥈🥉4️⃣5️⃣, รูปนักเรียนใช้ `<PersonAvatar>` คู่ชื่อและชั้นเรียนเสมอ, ตัวเลขคะแนนแสดง `+total_xp` (คะแนนเกียรติยศ) และ `แลกได้ available_points` (คะแนนพร้อมแลก)
- Footer: ลิงก์ตรงสู่หน้าธนาคารความดี (`/virtue-bank`)
- Data access: ดึงข้อมูลผ่าน `conductService.getTop10Heroes(5)` และ `conductService.getSummaryStats()` (ห้าม query ตรงใน component)

### Integrated Plan Topic Card

- รายการหลักสูตรหนึ่งแถวต้องผูกตัวชี้วัดเพียงข้อเดียว และจัดกลุ่มแบบ accordion ตาม “สาระ → มาตรฐาน → ตัวชี้วัด”
- แสดงข้อความตัวชี้วัดเต็ม รหัสตัวชี้วัดหนึ่ง badge และ badge สถานะ; ข้อความหลักสูตรแก้ไม่ได้ แต่เพิ่มโน้ตส่วนตัวได้
- ปุ่มวงกลมซ้ายเป็น action หลักสำหรับวนสถานะ; ปุ่มแก้ไข/ลบอยู่ขวาและต้องมี accessible label
- แถว “สอนแล้ว” ต้องไฮไลต์พื้น กรอบ ไอคอน และ badge ด้วย primary สีเขียวทั้งแถว พร้อมรวมในสรุปแยกวิชาด้านบน
- หัวข้อที่ครูเพิ่มเองอยู่หมวด “หัวข้อส่วนตัว” ท้ายวิชา แสดง badge “เพิ่มเอง” และลบได้
- Integration suggestion card ต้องแสดงคู่ข้ามวิชา คำที่สัมพันธ์ และปุ่ม “ยืนยันการบูรณาการ”; ห้ามสร้างความสัมพันธ์อัตโนมัติ

### Hero
```tsx
<section className="bg-gradient-to-br from-primary via-primary/90 to-primary/80 py-16 md:py-24">
  <div className="container mx-auto px-4 text-primary-foreground">
    {/* content */}
  </div>
</section>
```

### Card
```tsx
<div className="bg-card text-card-foreground rounded-2xl shadow-md border border-border p-6 md:p-8">
```

### Button (primary)
- `<Button>` (shadcn) ใช้ `--primary` อยู่แล้ว → import จาก `@/components/ui/button`
- ห้าม style เอง

### Section label
```tsx
<span className="inline-block text-accent font-semibold uppercase tracking-widest text-sm">
  หัวข้อ
</span>
```

### NavBar (frontend)
```tsx
<nav className="bg-background/95 backdrop-blur border-b border-border">
  {/* menu items: text-foreground hover:text-primary */}
</nav>
```

---

## 2. Backend Components (specs)

### AdminSidebar
```tsx
<aside className="bg-[--admin-sidebar] text-[--admin-sidebar-fg] w-64 min-h-screen p-4">
  <a className="block px-3 py-2 rounded-md hover:bg-white/5 data-[active=true]:bg-primary">
```

### AdminCard
```tsx
<div className="bg-[--admin-surface] text-[--admin-text] rounded-lg border border-[--admin-border] p-5">
```

### AdminStatCard
```tsx
<div className="bg-[--admin-surface] rounded-lg border border-[--admin-border] p-4">
  <p className="text-[--admin-text-muted] text-sm">{label}</p>
  <p className="text-3xl font-bold text-primary mt-1">{value}</p>
</div>
```

### AdminTable
- Header: `bg-[--admin-bg] text-[--admin-text-muted] uppercase text-xs tracking-wider`
- Row hover: `hover:bg-[--admin-bg]/60`
- Border: `border-[--admin-border]`
- ห้าม row striping ด้วยสีเขียว — ใช้ neutral grey เท่านั้น

### PersonAvatar (shared — frontend + backend)

ใช้ทุกที่ที่แสดงชื่อ ครู / ผู้บริหาร / นักเรียน (บังคับโดย DESIGN.md Rule 14.13)

```tsx
import { PersonAvatar } from '@/components/shared/PersonAvatar';

<PersonAvatar name={person.name} photoUrl={person.photo_url} size="sm" />
```

**Props:**
| prop | type | default |
|---|---|---|
| `name` | `string` (required) | — |
| `photoUrl` | `string \| null \| undefined` | — |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `'sm'` |
| `className` | `string` | — |

**Size map:**
- `xs` = 24px (dropdown items, inline mentions)
- `sm` = 32px (list row, table cell — default)
- `md` = 40px (card body)
- `lg` = 56px (header / profile)

**Behavior:**
- มี `photoUrl` → render `<AvatarImage>` (Radix) ที่ใส่ `object-cover` แล้ว → รูปไม่จัตุรัส crop กึ่งกลางพอดี ไม่ยืดบิด
- ไม่มี / null → fallback ตัวอักษรแรก 2 ตัว (`getInitials` จาก `@/lib/avatars`)
- `aria-label={name}` set ให้อัตโนมัติ

**Pattern ที่ถูกต้อง (list/table):**
```tsx
<div className="flex items-center gap-2">
  <PersonAvatar name={s.name} photoUrl={s.photo_url} size="sm" />
  <span className="text-sm">{s.name}</span>
</div>
```

**Pattern ที่ถูกต้อง (dropdown):**
```tsx
<SelectItem value={o.id}>
  <div className="flex items-center gap-2">
    <PersonAvatar name={o.name} photoUrl={o.photo_url} size="xs" />
    <span>{o.name}</span>
  </div>
</SelectItem>
```

---

### CommandPalette (shared — global)

Global Cmd-K palette mount ครั้งเดียวใน `App.tsx` ภายใน `<CommandPaletteProvider>`. ทุก feature ใหม่ที่ navigable ควรเพิ่ม entry ใน registry (DESIGN.md Rule 14.18)

```tsx
// src/lib/commands/registry.ts
import { Newspaper } from 'lucide-react';
export const STATIC_COMMANDS: CommandEntry[] = [
  {
    id: 'adm-news-new',
    label: 'เพิ่มข่าวใหม่',
    group: 'แอดมิน',
    icon: Newspaper,
    roles: ['admin'],
    keywords: ['add', 'create', 'new'],
    action: { type: 'navigate', path: '/admin/dashboard/news?new=1' },
  },
];
```

**Trigger:** `useCommandPalette().setOpen(true)` หรือ hotkey Ctrl/Cmd+K (handled by provider)

**Search results:** auto-fetched ผ่าน `globalSearchService.fetchIndex()` + Fuse.js — ไม่ต้อง wire เอง

---

### PaporGenerator (admin/teacher)

หน้า `/admin/dashboard/papor` สร้างเอกสาร ปพ.5 / ปพ.6 อัตโนมัติจากข้อมูลในระบบ

```tsx
import { paporService } from '@/services/papor.service';

// Aggregate one student's data for a term
const data = await paporService.forStudentTerm(studentId, '2569', '1');
// → { student, scores: [{subject, total, max, percent, grade}], attendance, conduct, averagePercent, averageGrade }

// Render PDF (React-PDF)
import { PaporFive } from '@/lib/pdf/papor/PaporFive';
import { pdf } from '@react-pdf/renderer';
const blob = await pdf(<PaporFive data={data} schoolName="..." />).toBlob();
```

**Components:**
- `PaporFive` — ปพ.5, 1 หน้า/คน/ภาคเรียน
- `PaporSix` — ปพ.6, 1 หน้า/คน/ปี (ภาค 1+2 side-by-side)

**Grading scale:** สพฐ. 4-point (`percentToGrade()` exported จาก papor.service)

**Font:** ทุก template เรียก `ensurePaporFontsRegistered()` ก่อนใช้ (idempotent)

---

### ChildSwitcher (parent portal — global)

Popover ที่ให้ผู้ปกครองสลับลูก (Migration 083). Mount ใน parent dashboard header

```tsx
import { ChildSwitcher } from '@/components/parent/ChildSwitcher';
import { useActiveChild } from '@/hooks/useActiveChild';

const { activeChild, children: kids } = useActiveChild();
// activeChild = ChildSummary | null (default = is_primary)
{kids.length > 0 && <ChildSwitcher />}
```

**Behavior:**
- 0 children → hidden
- 1 child → static label (ไม่มี popover)
- 2+ children → popover with search + checkmark on active

**Persistence:** เก็บ active id ใน `localStorage['kampai_active_child_id']` — re-hydrate ตอน mount

---

### AiAssistPanel (admin/teacher)

หน้า `/admin/dashboard/ai-assist` 4 modes (Tabs): lesson_plan, exam_questions, report_comment, free

```tsx
import { aiAssistService } from '@/services/ai-assist.service';

const result = await aiAssistService.generate({
  mode: 'lesson_plan',
  input: { subject: 'คณิต', grade: 'ป.4', topic: 'การบวก', duration: '60' },
  notes: 'เน้นกิจกรรมกลุ่ม',
});
// result = { text, model, usage: {input_tokens, output_tokens, cached}, duration_ms }
```

**Modes + required input fields:**
| mode | fields |
|---|---|
| `lesson_plan` | subject, grade, topic, duration |
| `exam_questions` | subject, grade, topic, count, difficulty |
| `report_comment` | studentName, grade, strengths, improvements, conduct |
| `free` | prompt |

**ห้าม:** เรียก ai-assist จาก client ของ parent/student — backend จะ 403 (Rule 14.21)

---

### LineConnectCard (parent portal)

แสดงสถานะการเชื่อมต่อ LINE OA สำหรับ parent (Rule 14.23)

```tsx
import { LineConnectCard } from '@/components/parent/LineConnectCard';
<LineConnectCard />  // self-managing: detects linked status via lineService
```

**3 states:**
- Loading → skeleton + spinner
- Linked → profile picture + display name + ปุ่ม "ยกเลิกการเชื่อมต่อ"
- Not linked → "เพิ่มเพื่อน LINE" button + show/hide QR + 3-step instructions

**Required env:** `VITE_LINE_OA_BASIC_ID` — ถ้าไม่ตั้งจะแสดง warning "ยังไม่ได้ตั้งค่า"

---

### LineFollowersManager (admin)

หน้า `/admin/dashboard/line` — manage ผู้ติดตาม LINE OA

```tsx
import { LineFollowersManager } from '@/components/admin/line/LineFollowersManager';
<LineFollowersManager />
```

**3 tabs:** รอผูก / ผูกแล้ว / เลิกติดตาม
**Actions per row:** "ผูก" (เปิด dialog ใส่ user UUID) + "ทดสอบ" (ส่งข้อความ test ตามใจ)
**Test text:** กำหนดได้ที่ Card ด้านบน — ใช้ร่วมทั้งหน้า

ใช้ `lineService.send({ line_user_ids: [...] })` — ส่งตรงไปยัง LINE userId ไม่ผ่าน user_id

---

### FacebookFeedSection (homepage block)

Homepage block ใต้ส่วน "ข่าวสารล่าสุด" — แสดงโพสต์ล่าสุดจาก Facebook Page

```tsx
import FacebookFeedSection from '@/components/home/sections/FacebookFeedSection';
<FacebookFeedSection />  // self-managing — ใช้ react-query + facebookService
```

**Block id:** `facebook_feed` (registered ใน `BlockPalette.MAIN_BLOCKS` + `HomeMainContent.sectionMap` + `HomepagePreview`)

**Data flow:**
| layer | path |
|---|---|
| Table (admin-only RLS) | `public.facebook_feed_config` (singleton) |
| Table (public read, service-role write) | `public.facebook_posts` |
| RPC (anon-readable, no token) | `public.get_facebook_feed_meta()` |
| Edge function | `supabase/functions/facebook-fetch` (admin auth) |
| Service | `facebookService` ใน `src/services/facebook.service.ts` |
| Hooks | `useFacebookFeedMeta`, `useFacebookPosts`, `useRefreshFacebookFeed` |

**Admin form:** `Sidebar → ฟีดข่าว Facebook → /admin/dashboard/facebook-feed` (`FacebookFeedManager.tsx` wraps `FacebookFeedSettingsCard.tsx`)

**States:** loading skeleton / `enabled=false` → null / `last_status=token_expired` → error banner "Facebook token หมดอายุ..." / empty / posts list

**Visual:** outer card `bg-card border-border` + brand header `bg-primary` + inner card `bg-muted/40` + post rows with thumbnail (`w-16 h-16`) + relative time (date-fns th locale)

**Hard rule:** access_token ห้ามถูกส่งให้ anonymous client — ใช้ RPC `get_facebook_feed_meta()` สำหรับ public meta เท่านั้น

---

### PWAUpdatePrompt (shared — global)

Mount ใน `App.tsx` ระดับ root (กลุ่ม global banner). แสดงแถบล่างเมื่อ service worker ตัวใหม่พร้อม
(`needRefresh`) — แตะ "อัปเดต" → `updateServiceWorker(true)` (post `SKIP_WAITING` ให้ `sw.ts` + reload).
ต้องคู่กับ `registerType: 'prompt'` ใน `vite.config.ts` + sw.ts handle message `SKIP_WAITING`.

```tsx
import { PWAUpdatePrompt } from '@/components/shared/PWAUpdatePrompt';
<PWAUpdatePrompt />  // self-managing (useRegisterSW)
```

ไม่รีโหลดเองเงียบ ๆ — ผู้ใช้กดเองกันงานที่กรอกค้างหาย. Recovery เครื่องที่ค้าง cache เก่า: `?reset_sw=1`.

---

### PushPermissionBanner (shared — global)

Mount ใน `App.tsx` ระดับ root. แสดงเฉพาะเมื่อ login + permission default + ไม่ได้กดไว้ก่อนใน 7 วันที่ผ่านมา

```tsx
import { PushPermissionBanner } from '@/components/shared/PushPermissionBanner';
<PushPermissionBanner />  // self-managing
```

**API ผ่าน `pushService`:**
| method | ใช้เมื่อ |
|---|---|
| `pushService.isSupported()` | ก่อนแสดง UI ใดๆ ที่เกี่ยวกับ push |
| `pushService.subscribe()` | ผู้ใช้กด "เปิดแจ้งเตือน" — return `{ok:true}` หรือ `{ok:false, reason}` |
| `pushService.unsubscribe()` | settings page "ปิดการแจ้งเตือน" |
| `pushService.getPermission()` | sync check ปัจจุบัน |

**Push payload (จาก edge function):**
```ts
{ title: string, body: string, url?: string, icon?: string, tag?: string }
```

### DailyQuestPanel (games — shared)

ภารกิจประจำวันของผู้เล่น: โชว์เควสวิชาแกน (คณิต/ไทย/อังกฤษ) ว่าวันนี้ผ่าน/เหลือวิชาอะไร + progress + streak 🔥 + คะแนนพิเศษสะสม. Self-fetching ผ่าน `student_code` (anon) — drop-in ได้ทุกที่ที่มีรหัสนักเรียน

```tsx
import { DailyQuestPanel } from '@/components/games/DailyQuestPanel';
<DailyQuestPanel studentCode={code} variant="full" />   // hub / หน้าแรกนักเรียน
<DailyQuestPanel studentCode={code} variant="compact" /> // pre-game
```

- ข้อมูลจาก `dailyQuestService.getStatus(code)` → RPC `get_daily_quest_status` · queryKey จาก `dailyQuestQueryKey(code)` (share cache กับ PlayGame เพื่อ celebrate ตอนผ่านเควส)
- สี: ผ่าน = `emerald-500/10` + `text-emerald-700`, ยังไม่ผ่าน = `bg-muted/40` + `text-muted-foreground` · streak = `amber`. ใช้ CSS vars + `cn()` (light-only) ห้าม hardcode
- คืน `null` ถ้าไม่มี `studentCode` หรือ `required_count === 0` (แอดมินปิดวิชาแกนทั้งหมด)

---

### GamificationHub (games — Educational Hub)

รวม **อันดับ + เหรียญ + ภารกิจ + คู่หู** เป็นการ์ดเดียวบนหน้า hub เพื่อให้ "เปิดมาเห็นภาพปกเกมทันที" — แทนการวาง panel ซ้อนแนวตั้ง (เคยกินพื้นที่ ~1,000px ดันปกเกมตกใต้ fold)

```tsx
import { GamificationHub } from '@/components/games/GamificationHub';
<GamificationHub
  studentCode={hubStudentCode}
  panelTargetId="gamification-hub-panels"
/>   // การ์ดสรุปอยู่ใน Hero; พาเนลขยายไปยัง target ใต้แถบหมวด
```

- หน้า `/h/:identifier` วางการ์ดสรุปใน Hero แบบ responsive split: ข้อมูลครูซ้าย + ข้อมูลนักเรียนขวาบน desktop และเรียงแนวตั้งบนจอเล็ก
- `panelTargetId` เป็น optional portal target สำหรับพาเนลขยาย; ถ้าไม่ส่ง prop จะ render ต่อท้ายการ์ดตามเดิม เพื่อให้ component ใช้ซ้ำได้โดยไม่บังคับโครงหน้า
- **แถบสรุป (เห็นเสมอ ~143px เดสก์ท็อป):** `LevelRing size={44}` + ชื่อ/ชั้น (PersonAvatar) + XP bar + chips `🎮 เกม · 🏅 เหรียญ · 🔥 streak · 🎯 ภารกิจ` — match สไตล์ chip เดิม (`rounded-full bg-muted px-2 py-0.5`)
- **ปุ่มแท็บ 4 อัน collapsed by default** — state `openTab: 'rank'|'medals'|'quest'|'pet'|null`; กดซ้ำ = ปิด, กดอื่น = สลับ. ร้านคู่หูจึงไม่ดันกริดเกมลงใต้ fold
- พาเนลขยาย **reuse component เดิม** เป็นการ์ดของตัวเอง (ไม่ซ้อนการ์ด): `rank → <GameRankings>` · `medals → <HonorWall variant="medals">` · `quest → <DailyQuestPanel variant="full">` · `pet → <StudentPetHub>`
- ใช้ `queryKey` เดียวกับ HonorWall/DailyQuestPanel (`['honor-profile', code]` / `dailyQuestQueryKey`) → react-query แชร์ cache **ไม่ยิงซ้ำ**
- ไม่มี `studentCode` = แถบสรุปโชว์หัวข้อ "🏆 อันดับ & เหรียญเกียรติยศ" + โชว์เฉพาะปุ่ม "อันดับ" (leaderboard ดูได้แบบ anon)
- คู่กับ **HonorWall variant="medals"** (ใหม่): render เฉพาะ `MedalsSection` (เหรียญสากล + รายเกม + ใกล้ปลดล็อก) ไม่มี Card/หัวโปรไฟล์ เพราะแถบสรุปแสดงโปรไฟล์ให้แล้ว · `LevelRing` ถูก export เพื่อใช้ร่วม

### LessonPacksSection (Educational Hub)

ชุดเรียนพร้อมสอนมี 2 รูปแบบเพื่อไม่ให้แทรกเป็นกริดขนาดใหญ่ในทุกคลัง:

```tsx
<LessonPacksSection variant="summary" />
<LessonPacksSection variant="grid" ownerStaffId={staffId} initialLimit={24} />
```

- `summary` ใช้เฉพาะหน้ารวมคลัง: แถบ compact แสดงจำนวนชุด + ผู้สร้างด้วย `PersonAvatar` และลิงก์ไป `/h/:identifier?cat=lesson-packs`
- `grid` ใช้ในคลังเจ้าของ: query ตาม `owner_staff_id`, โหลด 24 รายการแรก และ “แสดงเพิ่ม” ทีละ 24
- `CategoryChipStrip` เป็นปุ่ม compact แสดงหมวดปัจจุบัน; กดแล้วเปิด dialog เลือกหมวดแบบกริด 1 คอลัมน์บนมือถือ/2 คอลัมน์บนจอใหญ่ โดยรับ `activeKey`/`onSelect` แบบ controlled
- แอดมินจัดลำดับผ่าน dialog แนวตั้ง (`editable` + `onSaveOrder`) โดยลากขึ้นลงหรือใช้ปุ่มลูกศร แล้วจึงกดบันทึก; ต้องยืนยันจำนวนแถวและลำดับที่อ่านกลับจาก server ก่อนแจ้งสำเร็จ ผู้ใช้ทั่วไปไม่เห็นปุ่มนี้ และ `lesson-packs` เป็นหมวดจริงที่ร่วมจัดลำดับ/บันทึกเหมือนหมวดอื่น แม้เนื้อหาจะมาจาก service เฉพาะ
- `EduHubItemCard` ไม่สำรองพื้นที่และไม่ query mini leaderboard ต่อการ์ด; ใช้ `GamificationHub` เป็นจุดโหลดอันดับรวม
- `EduHubItemCard` ใช้ `library_pinned` เป็นระบบเก็บรายการเด่นเพียงระบบเดียว; ห้ามเพิ่มรายการโปรดเฉพาะเครื่องหรือปุ่มดาวซ้ำกับปักหมุด
- รายการและตัวกรองทั้งหมดต้องมาจาก service แบบ server-filtered/server-ranged ตาม DESIGN.md Rule 14.45

### StudentPetHub + PetVisual (games — Student companion V2 — Migration 570)

- `StudentPetHub.tsx` แสดงคู่หูที่ใช้, ยอดเหรียญดาว และ catalog 6 ตัวใน grid `2/3/6` คอลัมน์ เพื่อคง layout แบบ compact
- ใช้ TanStack Query ผ่าน `studentPetService` เท่านั้น; ซื้อ/สวมใส่/ตั้งชื่อเล่น/ทำกิจกรรมเป็น mutation และ invalidate `studentPetQueryKey(code)` ทุกครั้ง
- **ระบบปรับแต่งชื่อเล่น (Nickname Customization):** รองรับการตั้งชื่อเล่นสัตว์เลี้ยง (สูงสุด 24 ตัวอักษร) ผ่าน `set_student_pet_nickname` RPC และ Dialog บนหน้าบ้านคู่หู
- **กิจกรรมปฏิสัมพันธ์และค่าความผูกพัน (Bond XP & Pet Interactions):**
  - กิจกรรมให้อาหาร 🍎 (`+15 XP`), ลูบหัว ❤️ (`+5 XP`), ส่งกำลังใจ ✨ (`+8 XP`) ผ่าน `interact_student_pet` RPC
  - Synergy ข้ามระบบ: นักเรียนที่บันทึกการอ่านหนังสือใน "ธนาคารการอ่าน" จะได้รับ `+15 Bond XP` ให้กับสัตว์เลี้ยงคู่หูโดยอัตโนมัติผ่าน Database Trigger
  - ระดับมิตรภาพ 5 ขั้น (Friendship Tiers 1–5): เพื่อนใหม่ 🌱 (0 XP) ➔ เพื่อนสนิท 🤝 (100 XP) ➔ คู่หูรู้ใจ ⭐ (300 XP) ➔ ยอดคู่หูผู้พิทักษ์ 🛡️ (600 XP) ➔ สหายตลอดกาล 👑 (1,000 XP) คำนวณผ่านฟังก์ชัน `pet_friendship_level(bond_xp)`
- **การแสดงผลสัตว์เลี้ยงข้ามระบบ (Cross-System Companion Badge):** แสดงสัตว์เลี้ยงคู่หูในหน้าโปรไฟล์ความดีสาธารณะ (`StudentHeroPublic.tsx` — `/virtue-bank/:studentId`) ผ่าน RPC `get_student_companion` เพื่อสร้างความภาคภูมิใจแก่นักเรียน
- `PetVisual.tsx` เป็น inline SVG ใช้ `currentColor` + semantic Tailwind classes ไม่มีรูปคน/PNG และไม่มีสี hex hardcode
- สัตว์เริ่มต้นฟรี 1 ตัว; ตัวอื่นราคาคงที่และเห็นล่วงหน้า ไม่มี loot box; สัตว์ทุกตัว cosmetic-only
- `PlayGame` แสดงคู่หูบน RewardPopup และส่งข้อมูลเดียวกันเข้า `window.KAMPAI.pet`; เกมเดิมไม่กระทบหากไม่อ่าน field นี้

---

### ReadingBank + ReadingBankManagement (ธนาคารการอ่าน — Migration 569)

- **ฐานข้อมูลและโมดูล:**
  - ตาราง `reading_logs`: เก็บข้อมูลหนังสือ (`book_title`, `author`, `category`, `pages_read`, `reading_minutes`, `reflection`, `verified_by`)
  - ทริกเกอร์ `reading_logs_auto_term`: ผูกเทอม/ปีการศึกษาอัตโนมัติ และมอบ `+15 Bond XP` แก่สัตว์เลี้ยงคู่หูที่กำลังใช้งาน
  - View `reading_student_summary` และ RPCs: `get_public_reading_leaderboard`, `lookup_student_reading`, `get_student_reading_history`, `record_reading_entry`
- **หน้าระบบสาธารณะ (`src/pages/ReadingBank.tsx` — `/reading-bank`):**
  - ค้นหาด้วยรหัสนักเรียนหรือเลือกจากชั้นเรียน เพื่อเปิด "พาสปอร์ตนักอ่านดิจิทัล (Digital Reading Passport)"
  - แสดงจำนวนเล่มสะสม, จำนวนหน้ารวม, เวลาอ่านรวม (นาที/ชั่วโมง), และบันทึกข้อคิดที่ได้รับ
  - โพเดียม 10 อันดับยอดนักอ่านประจำโรงเรียน (Reading Leaderboard)
- **หน้าจัดการของครู/แอดมิน (`src/components/admin/reading-bank/ReadingBankManagement.tsx` — `/admin/dashboard/reading-bank`):**
  - ฟอร์มบันทึกการอ่านหนังสือให้นักเรียน: เลือกระดับชั้น, นักเรียน, หมวดหมู่หนังสือ, จำนวนหน้า, เวลาอ่าน, และข้อคิด
  - ตารางประวัติการอ่านหนังสือพร้อมระบบตัวกรองและการยืนยัน
- **การนำทางและคำสั่งด่วน (Command Palette):**
  - ลงทะเบียนใน `src/lib/commands/registry.ts` ด้วยคำสั่ง `go-reading` (ธนาคารการอ่าน) และ `adm-reading` (จัดการธนาคารการอ่าน)

- `StudentPetHub.tsx` แสดงคู่หูที่ใช้, ยอดเหรียญดาว และ catalog 6 ตัวใน grid `2/3/6` คอลัมน์ เพื่อคง layout แบบ compact
- ใช้ TanStack Query ผ่าน `studentPetService` เท่านั้น; ซื้อ/สวมใส่เป็น mutation และ invalidate `studentPetQueryKey(code)` ทุกครั้ง
- `PetVisual.tsx` เป็น inline SVG ใช้ `currentColor` + semantic Tailwind classes ไม่มีรูปคน/PNG และไม่มีสี hex hardcode
- สัตว์เริ่มต้นฟรี 1 ตัว; ตัวอื่นราคาคงที่และเห็นล่วงหน้า ไม่มี loot box; สัตว์ทุกตัว cosmetic-only
- `PlayGame` แสดงคู่หูบน RewardPopup และส่งข้อมูลเดียวกันเข้า `window.KAMPAI.pet`; เกมเดิมไม่กระทบหากไม่อ่าน field นี้

---

### GameDocsDialog (admin — games)

Dialog ดู/แก้ **รายละเอียดเกม** (รูปแบบ / ฟีเจอร์ / เวอร์ชันบิลด์ / notes) — สเปกเดียวต่อเกม (แก้ทับ).
ไฟล์ใช้ร่วมกัน `src/components/admin/educational-hub/GameDocsDialog.tsx` — เปิดจาก **GamesTab** (admin, ปุ่ม "รายละเอียด" ในการ์ดเกม) และ **TeacherEduHubManager** (เจ้าของเกม, ปุ่มไอคอน 🗒️ ในตารางรายการ — เฉพาะแถวที่เป็นเกม ตรวจด้วย `isGameItem()`).

```tsx
// dialog mode 'docs' ใน GamesTab — internal component
<GameDocsDialog item={item} onClose={() => setDialog(null)} />
```

- ข้อมูลจาก `gameDocsService.getByItem(item.id)` (table `game_docs`, migration 168) · queryKey `['game-docs', item.id]`
- บันทึก: `gameDocsService.upsert({ item_id, owner_staff_id: item.owner_staff_id, ... })` → `invalidateQueries(['game-docs', item.id])`
- **Visibility = RLS เท่านั้น:** เห็นเฉพาะเจ้าของเกม + `is_admin()` · ไม่ล็อกอิน/ไม่ใช่เจ้าของ = query คืน `null` → โชว์ค่าว่าง (DESIGN.md Rule 14.43)
- ฟีเจอร์ = `text[]` กรอกแบบ textarea บรรทัดละ 1 ฟีเจอร์ · ปุ่ม "รายละเอียด" สี `violet` แยกจาก "ตั้งค่า" (sky)
- **กฎ:** ทุกครั้งที่สร้าง/แก้เกม ต้องอัปเดต game_docs + เด้งเวอร์ชัน (ดู GAME.md / CLAUDE.md)

---

### GameDemoPreview (games — Educational Hub)

กริดวิดีโอหน้ารวมเกม: การ์ดโชว์รูปปก → เข้าจอครบ ~2 วิ → เล่นคลิปเดโม (มิวต์ วน) fade ทับปก.
ไฟล์ `src/components/educational-hub/GameDemoPreview.tsx` — ใช้ใน `ItemThumbnail` ของ **EduHubItemCard** เมื่อ item มีทั้ง `thumbnail_url` + `preview_video_url`.

```tsx
<GameDemoPreview cover={item.thumbnail_url} video={item.preview_video_url} title={item.title} delayMs={2000} />
```

- เล่นเฉพาะการ์ด **ในจอ** (`IntersectionObserver` threshold 0.5) · `<video muted loop playsInline preload="none">` lazy set `src` ตอนจะเล่น
- **Guard บังคับ:** ข้ามวิดีโอ (โชว์รูปปก) เมื่อ `prefers-reduced-motion: reduce` หรือ `navigator.connection.saveData` · ออกจอ → pause + คาย `src` (memory)
- เล่นสำเร็จ → `setPlaying(true)` → fade (`opacity-0`→`opacity-100`) · `play()` reject (autoplay block / โหลดไม่ได้) → คงรูปปก (graceful)
- เกมไม่มี `preview_video_url` → `ItemThumbnail` render รูปปกปกติ (backward-safe)

### VideoUpload (admin — shared)

อัปคลิปสั้น (เดโมเกม) — มิเรอร์ **ImageUpload** แต่ **ไม่บีบอัด**. ไฟล์ `src/components/admin/shared/VideoUpload.tsx`.

```tsx
<VideoUpload currentVideo={url} folder={`${ownerId}/previews`} onUploadComplete={(url) => ...} />
```

- `accept="video/mp4,video/webm"` · จำกัด ≤15MB (raw) · อัปเข้า bucket `educational-hub` folder `previews/` → คืน public URL
- ใช้ใน **GamesTab**: ฟอร์มสร้างเกม (`preview_video_url`) + dialog "ตั้งค่าเกม" (existing games) · เก็บใน `educational_hub_items.preview_video_url` (migration 241)

---

## 3. Replacement Mapping (Purple → Green tokens)

ใช้ตารางนี้เมื่อ refactor ไฟล์ที่มี hardcoded purple:

| ปัจจุบัน (forbidden) | แทนด้วย (correct) |
|---|---|
| `bg-purple-950` | `bg-foreground` หรือ `bg-primary-deep` |
| `bg-purple-900` | `bg-primary/90` |
| `bg-purple-800` | `bg-primary` |
| `bg-purple-700` | `bg-primary` |
| `bg-purple-600` | `bg-accent` |
| `bg-purple-100` | `bg-secondary` |
| `bg-purple-50` | `bg-muted` |
| `text-purple-900` | `text-primary-deep` หรือ `text-foreground` |
| `text-purple-700` | `text-primary` |
| `text-purple-500` | `text-accent` |
| `from-purple-* to-indigo-*` | `from-primary to-accent` |
| `from-purple-600 to-indigo-700` | `from-primary to-primary-light` |
| `focus:ring-purple-400` | `focus:ring-ring` |
| `border-gray-300` | `border-border` |
| `bg-white` (frontend) | `bg-background` หรือ `bg-card` |
| `text-black` | `text-foreground` |
| `bg-gray-50` (frontend) | `bg-muted` |
| `bg-gray-100` (admin) | `bg-[--admin-bg]` |

---

## 4. Migration Checklist (purple offenders ที่ต้องแก้)

ไฟล์ต่อไปนี้ตรวจพบ hardcoded purple ที่ขัดกับ DESIGN.md (เป็น checklist สำหรับ task ถัดไป — ไม่ใช่ scope ของการ rewrite DESIGN.md):

### Critical (รั่วเข้าหน้าหลัก — แก้ก่อน)
- [ ] `src/components/home/HomeNavBar.tsx` — `bg-purple-950`, `bg-purple-900` (2 จุด)
- [ ] `src/components/home/HomeRightSidebar.tsx` — categories, headers, links (11+ จุด)
- [ ] `src/components/home/HomeMainContent.tsx` — cards, gradients, buttons (30+ จุด)
- [ ] `src/components/home/HomeHeaderZone.tsx` — TBD (ตรวจเพิ่ม)
- [ ] `src/components/home/HomeTopBar.tsx` — TBD
- [ ] `src/components/home/HomeLeftSidebar.tsx` — TBD

### Page-level (รองลงมา)
- [ ] `src/pages/Enrollment.tsx`
- [ ] `src/pages/Events.tsx`
- [ ] `src/pages/Gallery.tsx`
- [ ] `src/pages/AcademicCalendar.tsx`
- [ ] `src/pages/WasteBank.tsx`

### Admin (separate task — ใช้ backend palette แทน)
- [ ] `src/components/admin/shared/AdminLayout.tsx` — sidebar ใช้ `--admin-sidebar`
- [ ] `src/components/admin/system/SystemOverview.tsx`
- [ ] `src/components/admin/analytics/AnalyticsManagement.tsx`
- [ ] `src/components/admin/attendance/AttendanceManagement.tsx`
- [ ] `src/components/admin/academic/*` (5 files)

> **วิธีตรวจรอบใหม่:** `grep -rn "purple\|violet\|indigo\|fuchsia" src/` แล้วเทียบ replacement table

---

## 5. AI Agent Hard Rules

กฎที่ AI coding agent ต้องตามให้เคร่งครัด เมื่อเขียน/แก้โค้ด UI:

### กฎสี (สำคัญที่สุด)
1. **ใช้ CSS vars เสมอ** — `bg-primary`, `text-foreground`, `border-border`, `bg-card`, `bg-background`, `bg-muted`, `text-muted-foreground`, `bg-secondary`, `text-accent`
2. **ห้าม hardcode** — `bg-white`, `bg-black`, `text-black`, `text-white`, `bg-gray-*`, `border-gray-*`, สีใน hex
3. **ห้ามสีต้องห้ามเด็ดขาด** บน frontend: `purple`, `violet`, `indigo`, `fuchsia`, `pink`, `magenta`, neon variants
4. **Admin ใช้ admin palette** — `bg-[--admin-bg]`, `bg-[--admin-surface]`, `text-[--admin-text]` ฯลฯ
5. **ห้าม gradient บน nav/header/announcement banner** — ใช้ **solid color เท่านั้น**
   ```
   ❌ <nav className="bg-gradient-to-r from-primary to-accent">     // ขอบ blend ดูเลอะ
   ❌ <header className="bg-gradient-to-br from-primary via-primary/90 to-accent">
   ❌ <div className="bg-gradient... text-white">📢 ประกาศ...</div>  // banner
   ✅ <nav className="bg-primary text-primary-foreground">
   ✅ <header className="bg-primary text-primary-foreground">
   ✅ <div className="bg-accent text-accent-foreground">📢 ประกาศ...</div>
   ```
   Gradient ใช้ได้เฉพาะ:
   - Image overlay (text legibility): `bg-gradient-to-t from-black/70 to-transparent`
   - Image placeholder: `bg-gradient-to-br from-muted to-secondary`
   - Decorative card thumbnail (ที่ไม่ใช่ navigation/header)

### กฎ contrast เฉพาะสีเหลือง / accent อบอุ่น
6. **`text-yellow-300` / `accent-soft` (#FFD874)** ใช้ได้เฉพาะบน:
   - `bg-primary` (forest green) — contrast 9.5:1 ✅
   - `bg-foreground` / dark surface — contrast > 8:1 ✅

   **ห้ามใช้บน:**
   - Gradient ที่มี white/light area — ตรงจุด white จะกลืนหายทันที ❌
   - `bg-secondary` / `bg-muted` (light bg) — contrast < 1.8:1 fail ❌
   - `bg-background` (white) — fail ❌

### กฎ text-on-light-bg minimum
7. **บน white/light bg ห้ามใช้ text เบาเกินไป**:
   ```
   ❌ text-gray-400 / text-gray-500       (เบา → อ่านยาก)
   ❌ text-foreground/40 (opacity ต่ำเกิน)
   ✅ text-foreground                     (default body)
   ✅ text-muted-foreground               (#568165 — minimum สำหรับ secondary text)
   ```
   - Body text ต้อง weight ≥ 400, contrast ≥ 4.5:1
   - Menu/link items ใช้ `font-medium` ขึ้นไปเพื่อเพิ่ม readability

### กฎ component
8. **ไฟล์ใน `src/components/ui/`** (shadcn) ห้ามแก้ — ถ้าต้อง custom ให้ wrap component ใหม่
9. **Icon** import จาก `lucide-react` เท่านั้น
10. **Card** ใช้ `<Card>` จาก shadcn — ห้าม build div+border เอง
10a. **Person display** ทุกที่ที่ render ชื่อครู/ผู้บริหาร/นักเรียน ต้องใช้ `<PersonAvatar>` คู่ชื่อเสมอ (DESIGN.md Rule 14.13) — ห้ามใช้ shadcn `<Avatar>`/`<AvatarImage>` ตรง **บังคับด้วย ESLint** `no-restricted-imports` (ห้าม import `@/components/ui/avatar` ทุกที่ ยกเว้น `PersonAvatar.tsx`) — กันรูปคนบีบ/ลืม object-cover

### กฎ data
11. **State management** ใช้ TanStack Query v5 (`useQuery`/`useMutation`) — ไม่ใช่ `useState` + `useEffect` + `fetch`
12. **Supabase queries** ผ่าน `src/services/*.service.ts` เท่านั้น — ห้ามเรียก `supabase.from()` ใน component
13. **Types** ใช้จาก `@/integrations/supabase/types` — ห้ามสร้าง interface ซ้ำ
13a. **Person services** ที่ดึงชื่อมาแสดง **ต้อง SELECT `photo_url`** ด้วยเสมอ (staff/teachers/administrators/students) — ขาดข้อนี้ = ผิด Rule 14.13

### กฎ a11y
14. **Contrast** ต้องผ่าน WCAG AA (4.5:1 body, 3:1 large/UI)
15. **Form** ใช้ React Hook Form + `zodResolver(schema)` + `<Form>` primitive จาก shadcn
16. **Focus ring** ใช้ `focus:ring-ring` หรือ `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`

### กฎภาษา
17. **UI ภาษาไทยเป็นหลัก** — ตัวอย่าง placeholder, label, error message
18. **Typography line-height** ≥ 1.6 บน body text (ภาษาไทยต้องการพื้นที่)

### กฎ layout/spacing
19. **Footer ต้อง compact + มี visual hierarchy:**
   - Container padding: `py-10` (ห้าม `py-16` ใหญ่เกิน)
   - Column gap: `gap-8` (ห้าม `gap-12+`)
   - Item gap: `space-y-1.5` หรือ `space-y-2` (ห้าม `space-y-3+`)
   - Section heading: `text-base font-bold mb-3 pb-2 border-b border-primary-foreground/15`
     (ใช้ subtle bottom border แทนการเว้น margin เยอะ)
   - Body text: `text-sm` (ห้าม default 1rem ใน footer ดูใหญ่เกิน)

---

## Rewards Catalog (Public)

### `<RewardCard reward={...} onClaim={...} />`
- Path: `src/components/rewards/RewardCard.tsx`
- Square aspect image (fallback `<Gift>` icon บน gradient ของ tier)
- Top-left badge = **tier** (emoji + label) — ใช้ `getRewardTierAnchor` จาก `src/components/rewards/reward-cost.ts` (ถอด `totalRewardCost` ออกแล้ว ห้ามบวกแต้มขยะรวมกับคะแนนความดี)
- Attribution: แสดงครูผู้ดูแลด้วย `<PersonAvatar size="xs" />` (Rule 14.13 — ห้ามใช้ raw `<img>`)
- Top-right badge = **stock** ถ้า `stock !== null` (สีแดงเมื่อหมด)
- Bottom: ชื่อ + description (line-clamp-2) + ต้นทุนแยก “ขยะ / ความดี” + ปุ่ม "แลกรางวัล"
- Hover: `-translate-y-1 hover:shadow-xl`

### `<RewardClaimDialog reward open onOpenChange />`
- Path: `src/components/rewards/RewardClaimDialog.tsx`
- 2-step flow ใน Dialog เดียว:
  1. กรอก `student_code` → ปุ่ม "ตรวจสอบ" → เรียก RPC `lookup_student_balance`
  2. Preview ชื่อ + ยอดสะสม/คงเหลือ 2 กระเป๋า + การ์ดเตือนถ้ากระเป๋าใดไม่พอ → ปุ่ม "ยืนยันส่งคำขอ" → เรียก RPC `claim_reward`
- Error mapping: `STUDENT_NOT_FOUND` / `REWARD_UNAVAILABLE` / `INSUFFICIENT_WASTE_POINTS` / `INSUFFICIENT_VIRTUE_POINTS` / `OUT_OF_STOCK` → ภาษาไทย
- Reset state ทุกครั้งที่เปิดใหม่

### Dual-wallet reward cost
- รางวัลกำหนดต้นทุนต่อชิ้นเป็นขยะล้วน ความดีล้วน หรือจำนวนตายตัวจากทั้งสองกระเป๋า; ห้ามทดแทนคะแนนข้ามกระเป๋า
- คะแนนความดีสะสม = `conduct_scores add - deduct` ของปีการศึกษาปัจจุบัน ไม่รวมโบนัสธนาคารความดี และไม่แก้ ledger เดิมเมื่อแลก
- `pending` และ `approved` กันคะแนนทันที; `rejected` คืน available ของทั้งสองกระเป๋าโดยไม่เพิ่ม/ลบ `conduct_scores`
- ทุกหน้าที่แสดงราคาและหน้ายืนยันการแลก (รวมถึง `WasteBankParentView`) ใช้ `<RewardCostDisplay>` และ `<RewardRedemptionBreakdown>` เพื่อให้ label และสีของสองกระเป๋าตรงกันทั้งระบบ: **แต้มขยะ = Forest Green (`bank-waste-*`)**, **คะแนนความดี = Deep Navy (`bank-virtue-*`)** ไม่ชนสีทอง (`bank-savings-*`) ของธนาคารพอเพียง; ตัวช่วยเช็กสิทธิ์รวมอยู่ที่ `src/components/rewards/reward-cost.ts` (`canAffordDualWalletReward` / `canAffordReward` / `maxAffordableQuantity` / `getRewardTierAnchor`) และ `RewardClaimDialog` invalidate query cache หลังแลกสำเร็จเสมอ

### `<PointsConfirmationDialog confirmation title latestLabel accumulatedLabel speechComplete onClose />`
- Path: `src/components/admin/shared/PointsConfirmationDialog.tsx`
- ใช้ในฟอร์มบันทึกแต้มรายคนของธนาคารขยะและธนาคารความดีหลังรายการเพิ่ม/หักสำเร็จเท่านั้น; `latestSign` รองรับ `+` และ `-`
- ต้องแสดง `<PersonAvatar>` คู่ชื่อ พร้อมคะแนนล่าสุดและยอดสะสมเป็นตัวเลขขนาดใหญ่กลางจอแบบ responsive
- ปิดอัตโนมัติหลัง `speechComplete` แล้วหน่วง 800ms หรือกดปิดได้; ถ้าไม่มี Web Speech API ใช้ fallback 5 วินาที
- เสียงยืนยันธุรกรรมทุกระบบใช้ `speakThai()` ส่วนกลางหลัง mutation สำเร็จเท่านั้น โดยส่งข้อความเป็นช่วงสั้นและแปลงจำนวนเต็มผ่าน `thaiNumberToWords()`
- `speakThai()` ต้องคง utterance จน `onend/onerror`, เข้าคิว FIFO และห้าม `cancel()` รายการก่อนหน้า; ใช้ `stopThaiSpeech()` เฉพาะ logout/teardown
- ครอบคลุมฝาก/ถอนธนาคารพอเพียง, ฝากขยะ, เพิ่ม/หักความดี, ส่งคำขอแลกรางวัล และอนุมัติมอบรางวัลจากรายการหรือ QR; ห้ามอ่านเมื่อบันทึกล้มเหลวหรือปฏิเสธคำขอ

### `<SectionToolbar />` — การยืนยันคำค้น
- ช่องค้นหาคลังสื่อแยกข้อความที่กำลังพิมพ์ (`searchInput`) ออกจากคำค้นที่ใช้ query (`filter.search`)
- ห้าม refetch ระหว่างพิมพ์; เริ่มค้นหาเมื่อกดปุ่ม “ค้นหา” หรือ Enter หลัง IME composition จบเท่านั้น
- ปุ่มค้นหาปิดเมื่อคำค้นไม่เปลี่ยนหรือกำลัง fetch; ปุ่มล้างต้องล้างทั้งข้อความและผลค้นหาทันที
- ตัวกรอง วิชา ชั้น แท็ก ประเภท และการเรียงลำดับยังตอบสนองทันทีตามเดิม

### `<SystemOverview />` — metadata และ KPI snapshot
- เปิดศูนย์สกิลจึงอ่านผล Verify skills บน main ของ GitHub แสดงวันเวลาและ commit แยกจากสถานะเครื่องผู้ใช้ ระบุสกิลเฉพาะเมื่อมีรหัสข้อผิดพลาดจาก CI เมื่อข้อมูลไม่พอให้ลิงก์ไปยังงานที่ล้มเหลว
- นับสกิลหนึ่งครั้งต่อรายการ Version History จาก skills ที่ระบุ หรือข้อความที่ระบุการใช้ชัดเจนเมื่อไม่มี skills แยกไม่มีหลักฐานออกจากยืนยันว่าไม่ใช้ แสดงแหล่งข้อมูลในประวัติและไฟล์ส่งออก การเรียงมาก/น้อยรวมเฉพาะสกิลที่มีหลักฐาน ลิงก์จากสกิลไปยังรุ่นที่เกี่ยวข้องได้
- `<SkillCenter />` ใต้หัวหน้าอ่าน skills และ overlaps จาก tooling/skills-registry.json ตอน build แสดงหมวด งาน ตัวอย่าง และแหล่งที่มา แยกจากสถานะติดตั้งในเครื่อง เมื่อเปรียบเทียบให้แสดงทั้งกลุ่มที่มีสมาชิกตรงตัวกรองและแนะนำตัวแรกตามลำดับทะเบียน
- เวอร์ชัน, วันตรวจ และตัวเลขฐานข้อมูลต้องอ่านจาก `SYSTEM_OVERVIEW_META` จุดเดียว ทั้ง header, การ์ด, Sprint Plan และไฟล์ export; ห้าม hard-code ซ้ำหลายตำแหน่ง
- ต้องแยก schema snapshot ของ production ออกจาก KPI ที่โหลดสด และแยก migration ที่ apply บน production ออกจากไฟล์ migration ที่ติดตามใน Git
- query KPI ทุกตัวต้องแสดง loading/error/retry อย่างชัดเจน; เมื่อ query ล้มเหลวห้ามใช้ `0` แทนผลจริงหรือปล่อยข้อความ “กำลังโหลด…” ค้าง
- layout ต้องใช้ padding ตาม breakpoint, chip/action ต้อง wrap และข้อความ migration ยาวต้องตัดบรรทัดได้โดยไม่ทำให้มือถือเกิด horizontal overflow

### `<PinGate />` — แผนส่วนตัวครู
- ปุ่ม “ลืม PIN” ต้องกดได้ทันทีเมื่อบัญชีมี PIN อยู่ ห้ามผูก disabled state กับช่องกรอก PIN สำหรับปลดล็อก
- การรีเซ็ตต้องเปิด Dialog แยก ใช้ React Hook Form + Zod ตรวจ PIN ตัวเลข 6 หลักและช่องยืนยันให้ตรงกัน
- ตั้ง PIN ใหม่ผ่านบัญชี authenticated ที่กำลังใช้งานเท่านั้น; หลังสำเร็จ invalidate query สถานะ PIN แล้วจึงปลดล็อกหน้า
- ห้ามแสดงหรือพยายามกู้ PIN เดิม เพราะระบบเก็บเฉพาะค่า hash

### Tier auto-bucket (`src/components/rewards/tier.ts`)
| Key | Emoji | Label | Range | Badge classes |
|---|---|---|---|---|
| `starter` | 🌱 | ระดับเริ่มต้น | 0–50 | `bg-lime-100 text-lime-700` |
| `good` | 🌿 | ระดับดี | 51–150 | `bg-emerald-100 text-emerald-700` |
| `great` | 🌳 | ระดับเยี่ยม | 151–300 | `bg-teal-100 text-teal-700` |
| `elite` | 🏆 | ระดับเลิศ | 301+ | `bg-amber-100 text-amber-700` |

ใช้ `tierFor(getRewardTierAnchor(reward))` เพื่อ map tier ใน `RewardCard` (ไม่รวมแต้มขยะกับความดีเข้าด้วยกัน) และใช้ Light-only semantic tokens (`bank-waste-*`, `bank-virtue-*`, `bank-savings-*`)

### กฎ Public Claim flow (security)
- **ห้ามเปิด INSERT policy บน `reward_claims`** ให้ anon ตรงๆ — ใช้ SECURITY DEFINER RPC `claim_reward(p_code, p_reward_id)` แทน
- Validation ทั้งหมด (student lookup, balance, stock, active) อยู่ใน RPC ฝั่ง DB — ไม่เชื่อ client
- Migration dual-wallet: `457_reward_virtue_points_wallet.sql`; migration `458_lock_reward_approval_rpc.sql` บังคับ approve/reject เป็น authenticated-only

---

## 18. Game Play Wrapper — `/play/:gameSlug` (v1.22.0 Pizza pilot)

**Hierarchy:** เกมจะเปิดผ่าน wrapper แทน `window.open` เมื่อ `educational_hub_items.tracked_game = true`

| Component | Path | หน้าที่ |
|---|---|---|
| `PlayGame` (page) | `src/pages/PlayGame.tsx` | State machine `lookup → confirm → pre-game → playing → result` |
| `GamePlayDashboard` (admin) | `src/components/admin/games/GamePlayDashboard.tsx` | 4 stat cards + BarChart + leaderboard |
| `GamesSummary` (Student 360°) | `src/components/admin/student-docs/GamesSummary.tsx` | Per-student stats + LineChart trend + badges + push-to-score dialog |

**Service primitives** (`src/services/game-play.service.ts`):
- `gamePlayService.lookupStudent(code)` · `recordSession({...})` · `getLeaderboard(slug)` · `pushToScoreRecord({...})`
- `gameStatsService.getForStudent(sid, slug)` (view `game_student_stats`)
- `gameSessionsService.getByStudent` / `getRecent` / `getInDateRange`
- `gameAchievementsService.getCatalog(slug)` · `getUnlocked(sid, slug)`
- `trackedGamesService.getBySlug(slug)` · `listTracked()`
- **Helper** `levelFromXp(xp): { level, xpInLevel, xpToNext, progress, isMaxLevel }` — compute client-side

**AI hard rules:**
- ❌ ห้าม `supabase.from('game_sessions').insert()` ใน component — ใช้ `gamePlayService.recordSession()` (RPC)
- ❌ ห้าม trust `studentCode` ที่ส่งจาก iframe โดยตรง — ทุก RPC resolve student เอง
- ❌ ห้าม push session เข้า `score_records` อัตโนมัติ — ต้อง manual gate ผ่าน Student 360° (admin/teacher only)
- ❌ ห้ามแก้ HTML game โดยไม่ทำตาม embed contract ใน DESIGN.md Rule 14.14

**XP/Level curve** (doubling): L(n) requires `100 * (2^(n-1) - 1)` cumulative XP → L1=0, L2=100, L3=300, L4=700, L5=1500, L6=3100, L7=6300 …

**Badge thresholds** (Pizza pilot, migration 066 seed):
| Code | Title | Type | Threshold | XP Bonus |
|---|---|---|---|---|
| `first_play` | ก้าวแรกเชฟพิซซ่า | first_play | — | 20 |
| `score_1k`/`3k`/`5k`/`10k` | พิซซ่ามือ… | score_gte | 1000/3000/5000/10000 | 30/50/80/150 |
| `plays_10` | ขยันฝึกฝน | plays_gte | 10 | 40 |
| `improve_1_5` | พัฒนาตัวเอง 1.5x | improvement_ratio | 1.5 (last_5_avg/first_5_avg) | 100 |
| `streak_7` | ติดต่อกัน 7 วัน | streak_days | 7 (Asia/Bangkok day) | 60 |

**ขยายระบบไปเกมอื่น:**
1. Patch HTML game ตาม contract Rule 14.14 (5 บรรทัด: EMBED flag + listener + postMessage)
2. INSERT badges ลง `game_achievements_catalog` (game_slug ใหม่)
3. UPDATE `educational_hub_items SET game_slug='...', tracked_game=true WHERE external_url='...'`
4. ตรวจ `subject` ให้ตรงเนื้อหาจริง (ไม่ใช่ folder)

---

## 19. KAMPAI Game Quality Gate

- เกมใหม่เริ่มจาก `pnpm create:game` และมี lifecycle hooks `data-kampai-action` สำหรับ start, finish-test และ restart
- ปุ่มในเกมและปุ่มเสียงจาก `/games/kampai-sdk.js` ต้องมี hit target อย่างน้อย 44×44px ทุก pointer mode
- restart ต้อง cleanup แล้วเริ่มรอบใน iframe เดิม พร้อม `KAMPAI.beginRound()`; ห้าม `location.reload()`
- ก่อนเผยแพร่ต้องผ่าน `pnpm verify:game:all -- <path>` ซึ่งรวม static strict, JSON report และ Playwright 3 viewport/2 รอบ
- AR ใช้ mock camera ใน CI แต่ยังบังคับตรวจกล้องจริง, permission denied และ tap fallback ด้วยคน
# Savings student statement — v1.229.24

- Admin savings summary: explicit “ดูรายละเอียด” action in table, grid and class views; identify students by ID, never by name. Missing IDs cannot open a statement.
- Read-only dialog uses TanStack Query through `savingsStatementService`; fetch the complete ledger in stable date/created-at/ID order, including more than 1,000 rows. Errors discard partial data and disable export. Compare count/deposit/withdrawal/balance with a fresh summary; mismatches retry once then show a retry action.
- Rebuild balances from deposits minus withdrawals (integer satang arithmetic), before applying an inclusive date range. Distinguish opening/period totals/closing balance from the current all-time balance. Stored `balance_after` is not authoritative for this report.
- Default all history, 50 rows per screen; desktop table and mobile cards. Date filters require explicit submission with RHF/Zod validation. Student and recorder names use PersonAvatar and service selects photo_url.
- Print preview and UTF-8 CSV include every filtered row, identity, period, opening balance, totals and issue time. Render untrusted print text via textContent; neutralize CSV formulas. Never export cached data while fetching or after errors. No schema, permission or transaction writes.
- Preflight: existing ledger/summary schema and recorder FKs; existing admin route/permission guard and RLS; reuse summary entrypoints instead of a duplicate route; responsive bounded dialog; no new dependencies required.

---

## 20. OBEC Web-Based Grading & Report Center — v1.231.0

ระบบบริหารจัดการหลักสูตร คะแนน และเอกสารหลักฐานการศึกษา ปพ.5 - ปพ.6 สพฐ. แบบเว็บเบส 100%

| Component | Path | หน้าที่ |
|---|---|---|
| `PaporGenerator` | `src/components/admin/papor/PaporGenerator.tsx` | ศูนย์กลาง 8 แท็บ (Admin) / กรองชั้นตามสิทธิ์ (Teacher): ปพ.5 สมุดคะแนน, จัดการรายวิชา, ประเมิน 4 มิติ, ตัดสินเลื่อนชั้น, พิมพ์รายงาน A4, เล่ม ปพ.6 ดิจิทัล, จัดครูประจำชั้น (Admin), และนำเข้า/ส่งออก Excel |
| `TeacherClassAssignmentManager` | `src/components/admin/papor/TeacherClassAssignmentManager.tsx` | แผงบริหารจัดการมอบหมายครูประจำชั้นและครูสอนควบชั้น (ป.1 - ป.6) แสดงการ์ดประจำชั้น รายชื่อครู สถานะสอนควบ และไดอะล็อกมอบหมายครูประจำชั้น (Admin Only) |
| `PaporSubjectManager` | `src/components/admin/papor/PaporSubjectManager.tsx` | บริหารจัดการรายวิชาหลักสูตรประจำชั้นเรียน (ป.1 - ป.6) เพิ่ม/แก้ไข/ลบ กำหนดหน่วยกิต ชั่วโมง และสัดส่วน 70:30, 80:20 |
| `PaporGradebookGrid` | `src/components/admin/papor/PaporGradebookGrid.tsx` | ตารางกรอกและตัดเกรดไดนามิกตามรายวิชาของแต่ละชั้น พร้อมปุ่ม 1-Click Sync นักเรียนจากฐานข้อมูลจริง |
| `PaporReportsCenter` | `src/components/admin/papor/PaporReportsCenter.tsx` | ศูนย์สั่งพิมพ์รายงานผลการเรียนมาตรฐาน A4 สลับดูรายบุคคลและสรุปทั้งห้อง ดึงชื่อและลายเซ็นครูประจำชั้นจริงอัตโนมัติ |
| `PrintableStudentReportCard` | `src/components/admin/papor/PrintableStudentReportCard.tsx` | แบบพิมพ์ ปพ.6 รายบุคคล A4 แนวตั้ง: ตราโรงเรียน, รายวิชา, เกรด 8 ระดับ, GPA, 4 มิติ, ผลเลื่อนชั้น และ 3 ลายเซ็น |
| `PrintableClassSummaryReport` | `src/components/admin/papor/PrintableClassSummaryReport.tsx` | แบบพิมพ์ ปพ.5-ป สรุปทั้งชั้นเรียน A4 แนวนอน: เมทริกซ์คะแนน/เกรด, GPA, ลำดับที่ (Rank) และตารางสถิติการกระจายเกรด |
| `PaporDiagnosticCenter` | `src/components/admin/papor/PaporDiagnosticCenter.tsx` | ศูนย์ตรวจวินิจฉัยและดีบักระบบออกเกรด: Health Score (0-100%), ตรวจสอบ 5 มิติ, 1-Click Auto-Healing, Raw JSON Inspector, ส่งออกรายงานดีบัก |

**Service layer:**
- `curriculumSubjectsService`: ดึงรายวิชาตามชั้น/ปี, บันทึก/แก้ไข/ลบรายวิชา, และเรียก RPC `enroll_class_students_to_gradebook`
- `paporGradebookService`: จัดการคะแนนดิบ, คะแนนสรุป, การประเมิน 4 มิติ, ผลเลื่อนชั้น, และ `paporDraftManager` สำหรับ LocalStorage Draft
- `paporDiagnosticsService`: เครื่องมือตรวจวินิจฉัยความสอดคล้อง 5 มิติ, ระบบ Auto-Healing (ดึงนักเรียนตกหล่น, เติมผลประเมินมาตรฐาน, คำนวณเลื่อนชั้น), และ Export Diagnostic Report
- `teacherClassAssignmentService`: ดึง/บันทึก/ลบการมอบหมายครูประจำชั้นและครูสอนควบชั้น (`teacher_class_assignments`), กรองชั้นเรียนตามสิทธิ์ครูผู้สอน, และดึงข้อมูลครูประจำชั้นพร้อมรูปภาพ
- `paporSixService`: บันทึกเกรด, ดึงผลประเมิน 4 มิติ, และบันทึกข้อมูลเลื่อนชั้น

**AI hard rules:**
- ❌ ห้าม hardcode รายวิชาหรือสัดส่วนคะแนนใน component — ต้องอ่านจาก `obec_grade_subjects` ผ่าน `curriculumSubjectsService` เสมอ
- ❌ ห้าม query `supabase.from()` ตรงๆ ในคอมโพเนนต์ ปพ. — ต้องผ่าน `paporGradebookService`, `curriculumSubjectsService`, `teacherClassAssignmentService` หรือ `paporDiagnosticsService` ร่วมกับ `useQuery`/`useMutation`
- ❌ ห้ามดึงนักเรียนข้ามชั้นเรียน — ตัวกรอง `selectedClass` ต้องควบคุม query และการแสดงผลทุกแท็บอย่างเคร่งครัด
- ❌ สิทธิ์ครูผู้สอน (Teacher Scoping): เมื่อ Login ด้วย Role ครู ให้แสดงและอนุญาตให้ตัดเกรดเฉพาะห้องที่ตนเองได้รับมอบหมายใน `teacher_class_assignments` เท่านั้น
- ❌ การแสดงผลครูประจำชั้นในทุกส่วน (หัวตาราง, หน้าต่างจัดครู, รายการสรุป) ต้องใช้ `<PersonAvatar name=... photoUrl=... />` พร้อมดึง `photo_url` จากตาราง `staff` เสมอ (Rule 14.13)
- ❌ การสั่งพิมพ์ A4 ต้องมีคลาส `@media print` ควบคุมไม่ให้ element ที่ไม่เกี่ยวข้อง (Sidebar, Navbar, Tabs) ติดไปในหน้าพิมพ์ และต้องไม่ล้น 1 หน้าต่อ 1 แผ่น
- ❌ แป้นพิมพ์สมุดคะแนน ปพ.5 ต้องรองรับ Keyboard Navigation ระดับ Excel (Arrow keys, Enter, Tab) เพื่อประสิทธิภาพการกรอกคะแนนของคุณครู



### ปกเกม สื่อ และใบงานในคลัง
ใช้ภาพนักเรียนจิบิทำกิจกรรมตรงกับบทเรียนและชื่อเรื่องสั้นที่อ่านออกเมื่อย่อเหลือ 180 px หลีกเลี่ยงปกที่มีเพียงข้อความ ไอคอน หรือพื้นไล่สี ตรวจภาพรวมแบบกริดเพื่อหาปกซ้ำ ชื่อผิด และตัวอักษรถูกตัด ตรวจไฟล์ 1280×720 และทดสอบการ์ดจริงบนมือถือและจอห้องเรียนก่อนเผยแพร่

EduHubItemCard ใช้ลิงก์ target="_blank" rel="noopener noreferrer" สำหรับปุ่มเปิดสื่อที่มี URL รวมถึงเส้นทาง /play และหยุดการคลิกซ้ำที่การ์ด
