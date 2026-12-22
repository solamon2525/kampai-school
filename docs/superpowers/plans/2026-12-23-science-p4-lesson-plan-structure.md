# Science P4 Lesson Plan Structure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** จัดแผนวิทยาศาสตร์ ป.4 ให้ไม่มีส่วนเทียบ DLTV ที่ผู้ใช้ไม่ต้องการ ย้ายหน้าบันทึกไปท้ายหน่วย และแยกไฟล์ล่าสุดกับไฟล์เก่าอย่างชัดเจน

**Architecture:** ใช้ output/sci39/modern.py เป็น generator เดียวสำหรับ Word แล้วให้ Microsoft Word ส่งออก PDF จาก Word ฉบับเดียวกัน หน่วยที่ 4 จะจบด้วยหน้าบันทึก 1 หน้า จากนั้นจึงเริ่มหน่วยที่ 5 และจบด้วยหน้าบันทึกอีก 1 หน้า

**Tech Stack:** Python bundled runtime, python-docx, Microsoft Word COM export, pypdfium2, PowerShell และ Git

**Spec:** docs/superpowers/specs/2026-12-23-science-p4-lesson-plan-structure.md

## Global Constraints

- ใช้ฟอนต์ TH Sarabun New ขนาด 16 พอยต์ทุกส่วนของเอกสาร
- คงเนื้อหาและกิจกรรมครบ 39 คาบ
- เอาหัวข้อ “แหล่งอ้างอิงและการเทียบกับต้นฉบับ” และเนื้อหาภายใต้หัวข้อนี้ออก
- ใช้หน้าบันทึกเต็มหน้า 1 หน้า/หน่วย และวางต่อท้ายหน่วยที่เกี่ยวข้อง
- ใช้ข้อความลงชื่อ “ผู้อำนวยการ”
- ไฟล์ล่าสุดอยู่ใน D:\kampai-school-main\แผนการสอน วิท ป.4 และไฟล์เก่าอยู่ในโฟลเดอร์ แผนเก่า
- ห้าม stage ไฟล์ค้างอื่นใน worktree

---

### Task 1: ตรวจ baseline และล็อกไฟล์ต้นทาง

**Files:**
- Read: output/sci39/modern.py
- Read: แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).docx
- Read: แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).pdf
- Read: แผนการสอน วิท ป.4/ตัวอย่าง/คู่มือครูและแผนการสอน_วิทยาศาสตร์_ป.4_ภาคเรียนที่_2-2569-12212131.pdf

**Interfaces:**
- Consumes: โฟลเดอร์แผนล่าสุดและ generator ปัจจุบัน
- Produces: รายการไฟล์ที่ต้องคงไว้ ไฟล์ที่ต้องแก้ และไฟล์ที่ต้องย้ายเข้า แผนเก่า

- [ ] **Step 1: ตรวจไฟล์ที่มีอยู่จริง**

~~~powershell
$planDir = 'D:\kampai-school-main\แผนการสอน วิท ป.4'
Get-ChildItem -LiteralPath $planDir -Recurse -File | Select-Object FullName, Length, LastWriteTime
~~~

Expected: พบไฟล์ล่าสุด 2 ไฟล์ในโฟลเดอร์หลัก และพบไฟล์แผนรุ่นก่อนใน แผนเก่า หรือรายการที่ต้องย้าย

- [ ] **Step 2: ตรวจจุดสร้างเอกสารใน generator**

~~~powershell
rg -n "แหล่งอ้างอิงและการเทียบกับต้นฉบับ|def unit_record_page|for i in range\(1,27\)|ผู้อำนวยการ|w.save" output/sci39/modern.py
~~~

Expected: ระบุจุดลบส่วนอ้างอิง จุดสร้างหน้าบันทึก และจุดบันทึก DOCX ได้ชัดเจน

- [ ] **Step 3: เก็บ baseline จำนวนหน้า**

~~~powershell
$py = 'C:\Users\Administrator\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
& $py -c "import pypdfium2 as pdf; a=pdf.PdfDocument(r'แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).pdf'); print(len(a))"
~~~

Expected: ได้จำนวนหน้าปัจจุบันสำหรับเปรียบเทียบหลังแก้

### Task 2: แก้ generator ให้จัดบันทึกตามหน่วย

**Files:**
- Modify: output/sci39/modern.py
- Read: docs/superpowers/specs/2026-12-23-science-p4-lesson-plan-structure.md

**Interfaces:**
- Consumes: data 39 คาบและฟังก์ชัน lesson_plan(i)
- Produces: Word ที่เรียง หน่วย 4 → บันทึกหน่วย 4 → หน่วย 5 → บันทึกหน่วย 5

- [ ] **Step 1: ลบส่วนเทียบต้นฉบับ**

ลบคำสั่งตั้งแต่ page('แหล่งอ้างอิงและการเทียบกับต้นฉบับ') จนถึงก่อน w.core_properties.title รวมตารางการเทียบแผนและข้อความอ้างอิงใต้หัวข้อนั้น

- [ ] **Step 2: ปรับสารบัญและท้ายแผนรายคาบ**

ให้สารบัญมีรายการหน่วยที่ 4 บันทึกหน่วยที่ 4 หน่วยที่ 5 บันทึกหน่วยที่ 5 และเกณฑ์ประเมินท้ายเล่ม แล้วเปลี่ยนข้อความท้ายแผนเป็น บันทึกท้ายหน่วยที่ 4 หรือ บันทึกท้ายหน่วยที่ 5 โดยไม่อ้างหน้าบันทึกแบบเดิม

- [ ] **Step 3: สร้างฟังก์ชันหน้าบันทึกหน่วย**

~~~python
def unit_record_page(unit_no, start, end):
    page(f'บันทึกผลท้ายหน่วยที่ {unit_no}   •   วิทยาศาสตร์ ป.4')
    rows = [['คาบ', 'เรื่อง', 'ผลการเรียนรู้', 'ปัญหา / แนวทางช่วยเหลือ']]
    for i in range(start, end + 1):
        rows.append([str(i), data[i - 1][0][:24], '________________', '________________'])
    table(rows, [1.1, 6.1, 4.8, 5.0], center=[0], pad=1, h=17)
    para('ลงชื่อ ................................................ ผู้สอน          ลงชื่อ ................................................ ผู้อำนวยการ')

for i in range(1, 27): lesson_plan(i)
unit_record_page(4, 1, 26)
for i in range(27, 40): lesson_plan(i)
unit_record_page(5, 27, 39)
~~~

หน้าบันทึกต้องมีช่องสรุปภาพรวมหน่วยและสิ่งที่จะปรับในหน่วยถัดไป

- [ ] **Step 4: ตรวจข้อความที่ต้องหายไปและข้อความใหม่**

~~~powershell
rg -n "แหล่งอ้างอิงและการเทียบกับต้นฉบับ|ผู้บริหาร|ผู้อำนวยการ|บันทึกท้ายหน่วย" output/sci39/modern.py
~~~

Expected: พบ ผู้อำนวยการ และ บันทึกท้ายหน่วย ไม่พบส่วนอ้างอิงหรือ ผู้บริหาร

### Task 3: สร้างไฟล์ล่าสุดและจัดเก็บไฟล์เก่า

**Files:**
- Create: แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).docx
- Create: แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).pdf
- Move: แผนรุ่นก่อนทั้งหมดเข้า แผนการสอน วิท ป.4/แผนเก่า/

**Interfaces:**
- Consumes: output/sci39/modern.py
- Produces: Word และ PDF ชื่อเดียวกันในโฟลเดอร์หลักของแผน

- [ ] **Step 1: สร้าง DOCX ด้วย bundled Python**

~~~powershell
$py = 'C:\Users\Administrator\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
& $py -c "import pathlib,docx,pypdf,re; d=pathlib.Path(r'แผนการสอน วิท ป.4'); o=pathlib.Path(r'output/sci39'); exec(pathlib.Path(r'output/sci39/modern.py').read_text(encoding='utf8'))"
~~~

Expected: ได้ DOCX ต้นทางสำหรับฉบับล่าสุด

- [ ] **Step 2: ส่งออก PDF จาก Word ฉบับเดียวกัน**

~~~powershell
$latest = 'D:\kampai-school-main\แผนการสอน วิท ป.4\วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).docx'
$pdf = 'D:\kampai-school-main\แผนการสอน วิท ป.4\วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).pdf'
$word = New-Object -ComObject Word.Application
try {
    $word.Visible = $false
    $doc = $word.Documents.Open($latest, $false, $true, $false)
    $doc.Repaginate()
    $doc.ExportAsFixedFormat($pdf, 17)
    $doc.Close(0)
} finally {
    $word.Quit(0)
}
~~~

Expected: Word และ PDF อยู่ใน แผนการสอน วิท ป.4

- [ ] **Step 3: ย้ายแผนรุ่นก่อนเข้าโฟลเดอร์แผนเก่า**

สร้าง D:\kampai-school-main\แผนการสอน วิท ป.4\แผนเก่า และใช้ Move-Item -LiteralPath กับไฟล์แผนรุ่นก่อนทีละไฟล์ ตรวจให้ path เป้าหมายอยู่ใต้โฟลเดอร์แผนก่อนย้าย

- [ ] **Step 4: ตรวจรายการไฟล์สุดท้าย**

~~~powershell
$dir = 'D:\kampai-school-main\แผนการสอน วิท ป.4'
Get-ChildItem -LiteralPath $dir -File | Select-Object Name, Length
Get-ChildItem -LiteralPath (Join-Path $dir 'แผนเก่า') -File | Select-Object Name, Length
~~~

Expected: โฟลเดอร์หลักมีไฟล์ล่าสุด 2 ไฟล์และ PDF ต้นทาง ส่วนแผนรุ่นก่อนอยู่ใน แผนเก่า

### Task 4: ตรวจ Word, PDF และภาพจริง

**Files:**
- Test: แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).docx
- Test: แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).pdf

**Interfaces:**
- Consumes: ไฟล์ Word และ PDF ฉบับล่าสุด
- Produces: ผลตรวจโครงสร้างและภาพจริงที่ส่งมอบได้

- [ ] **Step 1: ตรวจข้อความและจำนวนหน้า PDF**

~~~powershell
$py = 'C:\Users\Administrator\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
& $py -c "import zipfile,pypdfium2 as pdf; p=zipfile.ZipFile(r'แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).docx'); xml=p.read('word/document.xml').decode('utf8'); print('reference-present', 'แหล่งอ้างอิงและการเทียบกับต้นฉบับ' in xml); print('principal-count', xml.count('ผู้อำนวยการ')); a=pdf.PdfDocument(r'แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).pdf'); print('pages', len(a))"
~~~

Expected: reference-present False, principal-count อย่างน้อย 2 และมีหน้าบันทึกท้ายหน่วย 2 หน้า

- [ ] **Step 2: ตรวจแผนรายคาบและลำดับหน้าบันทึก**

~~~python
assert count_lesson_headings(pdf) == 39
assert count_unit_record_headings(pdf, 4) == 1
assert count_unit_record_headings(pdf, 5) == 1
assert 'ผู้อำนวยการ' in unit_record_page_4_text
assert 'ผู้อำนวยการ' in unit_record_page_5_text
~~~

- [ ] **Step 3: Render PDF ทุกหน้าและตรวจภาพจริง**

Render ทุกหน้าเป็น PNG แล้วตรวจหน้าปก สารบัญ หน้าแผนตัวอย่าง หน้าบันทึกท้ายหน่วยที่ 4 หน้าบันทึกท้ายหน่วยที่ 5 และหน้าท้ายเล่มที่ 100% โดยตรวจข้อความล้น ตารางตัดขอบ สระหรือวรรณยุกต์หาย และ footer

- [ ] **Step 4: ตรวจฟอนต์และขนาดตัวอักษรใน DOCX**

~~~powershell
$py = 'C:\Users\Administrator\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
& $py -c "import zipfile; from lxml import etree; z=zipfile.ZipFile(r'แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).docx'); xml=etree.fromstring(z.read('word/document.xml')); ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}; print(sorted({x.get('{%s}eastAsia'%ns['w']) for x in xml.xpath('//w:rFonts',namespaces=ns) if x.get('{%s}eastAsia'%ns['w'])})); print(sorted({x.get('{%s}val'%ns['w']) for x in xml.xpath('//w:sz',namespaces=ns)}))"
~~~

Expected: ฟอนต์เป็น TH Sarabun New และขนาดหลักเป็น 32 ใน OOXML ซึ่งเท่ากับ 16 พอยต์

### Task 5: Commit และส่งมอบ

**Files:**
- Stage: เฉพาะ output/sci39/modern.py ไฟล์ล่าสุด และโฟลเดอร์ แผนเก่า

**Interfaces:**
- Consumes: ผลตรวจจาก Task 4
- Produces: commit ที่ตรวจย้อนกลับได้บน main

- [ ] **Step 1: ตรวจสถานะและ diff**

~~~powershell
git status -sb
git -c core.quotePath=false diff --stat
git diff --check
~~~

- [ ] **Step 2: Stage เฉพาะไฟล์งาน**

~~~powershell
git add -- output/sci39/modern.py 'แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).docx' 'แผนการสอน วิท ป.4/วิทยาศาสตร์ ป.4 เทอม 2-2569 (ฉบับล่าสุด).pdf' 'แผนการสอน วิท ป.4/แผนเก่า'
git diff --cached --check
~~~

- [ ] **Step 3: Commit และ push**

~~~powershell
git commit -m "docs(science): restructure P4 lesson plan records by unit" -m "Co-authored-by: Codex <noreply@openai.com>"
git push origin main
git status -sb
~~~

Expected: push สำเร็จ อยู่ branch main และไม่มีไฟล์งานค้างใน staged set

## Self-review

- ครอบคลุมการลบส่วนเทียบ DLTV การย้ายบันทึกท้ายหน่วย การเปลี่ยนตำแหน่งผู้อำนวยการ และการแยกไฟล์เก่าแล้ว
- ไม่มี placeholder และทุกขั้นมีคำสั่งหรือผลที่คาดหวัง
- ใช้ชื่อฟังก์ชัน lesson_plan(i) และ unit_record_page(unit_no, start, end) ให้ตรงกันทุก task

