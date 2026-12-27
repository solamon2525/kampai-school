from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT=Path(__file__).parent
OUT=Path(r'แผนการสอน วิท ป.4')
ASSET=ROOT/'conductivity-assets'
DOCX=OUT/'แผนรายชั่วโมง ป.4 หน่วยที่ 4 เรื่อง การนำไฟฟ้า (ฉบับครูคำไผ่).docx'

doc=Document()
sec=doc.sections[0]
sec.page_width=Cm(21);sec.page_height=Cm(29.7)
sec.left_margin=Cm(2.2);sec.right_margin=Cm(1.8);sec.top_margin=Cm(1.7);sec.bottom_margin=Cm(1.7)
navy='17365D';blue='CDEBFF';pale='EDF8FF';ink='202D3A'
style=doc.styles['Normal'];style.font.name='TH Sarabun New';style.font.size=Pt(16);style._element.rPr.rFonts.set(qn('w:eastAsia'),'TH Sarabun New')

def shade(cell,color):
 tcPr=cell._tc.get_or_add_tcPr();shd=OxmlElement('w:shd');shd.set(qn('w:fill'),color);tcPr.append(shd)
def text(run,bold=False,color=ink,size=16):
 run.font.name='TH Sarabun New';run.font.size=Pt(size);run.font.color.rgb=RGBColor.from_string(color);run.bold=bold
 run._r.get_or_add_rPr().rFonts.set(qn('w:eastAsia'),'TH Sarabun New')
def para(value='',bold=False,align=None,after=4,before=0,size=16,color=ink,cell=None):
 p=cell.paragraphs[0] if cell is not None else doc.add_paragraph();p.paragraph_format.space_after=Pt(after);p.paragraph_format.space_before=Pt(before);p.paragraph_format.line_spacing=1.0
 if align is not None:p.alignment=align
 text(p.add_run(value),bold,color,size);return p
def band(value):
 t=doc.add_table(rows=1,cols=1);t.autofit=False;t.columns[0].width=Cm(17);c=t.cell(0,0);shade(c,blue);c.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
 p=para(value,True,WD_ALIGN_PARAGRAPH.CENTER,0,0,16,navy,c);p.paragraph_format.line_spacing=1.0
def heading(value):
 p=doc.add_paragraph();p.paragraph_format.space_before=Pt(5);p.paragraph_format.space_after=Pt(2);text(p.add_run(value),True,navy);return p
def table(rows,widths,header=True):
 t=doc.add_table(rows=0,cols=len(widths));t.autofit=False
 for col,w in zip(t.columns,widths):col.width=Cm(w)
 for i,rowdata in enumerate(rows):
  row=t.add_row();row.height_rule=None
  for j,(v,c) in enumerate(zip(rowdata,row.cells)):
   c.width=Cm(widths[j]);c.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
   ishead=header and i==0
   shade(c,blue if ishead else ('F4FAFE' if i%2 else 'FFFFFF'))
   p=para(str(v),ishead,WD_ALIGN_PARAGRAPH.CENTER if ishead or j==0 else WD_ALIGN_PARAGRAPH.LEFT,2,0,16,navy if ishead else ink,c)
   p.paragraph_format.line_spacing=1.0
 return t
def pagebreak():doc.add_page_break()

band('แผนการจัดการเรียนรู้รายชั่วโมง')
para('กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี',True,WD_ALIGN_PARAGRAPH.CENTER,2,8,16,navy)
para('รายวิชาวิทยาศาสตร์และเทคโนโลยี  รหัสวิชา ว14101',align=WD_ALIGN_PARAGRAPH.CENTER,after=2)
para('ชั้นประถมศึกษาปีที่ 4  ภาคเรียนที่ 2  ปีการศึกษา 2569',align=WD_ALIGN_PARAGRAPH.CENTER,after=2)
para('หน่วยการเรียนรู้ที่ 4  สมบัติทางกายภาพของวัสดุ',True,WD_ALIGN_PARAGRAPH.CENTER,2,4,16,navy)
para('เรื่อง การนำไฟฟ้า  เวลา 1 ชั่วโมง',True,WD_ALIGN_PARAGRAPH.CENTER,8,0,16,'006E78')
para('ผู้สอน นายณัฐพงศ์ สิงห์ชมภู  โรงเรียนคำไผ่',align=WD_ALIGN_PARAGRAPH.CENTER,after=10)

heading('1. มาตรฐานการเรียนรู้และตัวชี้วัด')
para('ว 2.1 ป.4/1 เปรียบเทียบสมบัติทางกายภาพด้านการนำไฟฟ้าของวัสดุโดยใช้หลักฐานจากการทดลอง และเลือกใช้สมบัติของวัสดุให้เหมาะกับงานในชีวิตประจำวัน')
heading('2. สาระสำคัญ')
para('วัสดุที่ยอมให้กระแสไฟฟ้าไหลผ่านเรียกว่า ตัวนำไฟฟ้า ส่วนวัสดุที่ไม่ยอมให้กระแสไฟฟ้าไหลผ่านเรียกว่า ฉนวนไฟฟ้า การทดลองวงจรอย่างง่ายช่วยให้ผู้เรียนจำแนกวัสดุจากหลักฐานที่สังเกตได้')
heading('3. จุดประสงค์การเรียนรู้')
table([['ด้าน','ผู้เรียนสามารถ'],['ความรู้ (K)','เปรียบเทียบและจำแนกตัวนำไฟฟ้ากับฉนวนไฟฟ้าได้'],['ทักษะ (P)','ต่อวงจรไฟฟ้าอย่างง่ายและบันทึกผลการทดสอบวัสดุได้'],['คุณลักษณะ (A)','ทำงานร่วมกัน รอบคอบ และปฏิบัติตามข้อตกลงความปลอดภัย']],[3.6,13.4])

heading('4. สิ่งที่โรงเรียนต้องเตรียม')
para('ชุดวงจรไฟฟ้าอย่างง่าย ได้แก่ ถ่านไฟฉาย 2 ก้อน กระบะถ่าน สายไฟ หลอดไฟและฐานหลอด; วัสดุทดสอบ เช่น ลวดเหล็ก คลิปหนีบกระดาษ กระดาษลูกฟูก โฟม เชือก หลอดนม กระป๋องอะลูมิเนียม ไม้ หิน สังกะสี ทองแดง ขวดพลาสติก หนังยาง ถุงขนม และขวดแก้ว; ใบกิจกรรมการทดลอง ใบงาน และกระดาษบันทึกผล')
para('การจัดห้อง: กลุ่มละ 4–5 คน แบ่งผู้ต่อวงจร ผู้เปลี่ยนวัสดุ ผู้บันทึก และผู้นำเสนอ เตรียมถาดวางอุปกรณ์และตรวจสายไฟก่อนเริ่มทุกกลุ่ม',after=6)

heading('5. รูปภาพประกอบและวิธีใช้')
imgs=doc.add_table(rows=1,cols=2);imgs.autofit=False
for c in imgs.columns:c.width=Cm(8.1)
for c,fn,cap in zip(imgs.rows[0].cells,['page2-image1.jpg','page3-image3.jpg'],['รูปที่ 1 วัสดุนำไฟฟ้า หลอดไฟสว่าง','รูปที่ 2 วัสดุไม่นำไฟฟ้า หลอดไฟไม่สว่าง']):
 c.width=Cm(8.1);p=c.paragraphs[0];p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.paragraph_format.space_after=Pt(0);p.add_run().add_picture(str(ASSET/fn),width=Cm(6.7));q=c.add_paragraph();q.alignment=WD_ALIGN_PARAGRAPH.CENTER;q.paragraph_format.space_after=Pt(0);text(q.add_run(cap),True,navy,16)
para('วิธีใช้รูป: เปิดให้ผู้เรียนสังเกตความต่างของหลอดไฟ แล้วถามว่า “วัสดุที่คั่นกลางทำให้วงจรแตกต่างกันอย่างไร” ให้เขียนคำตอบก่อนทดลอง ไม่เฉลยทันที',after=6)

pagebreak();band('แผนการจัดการเรียนรู้ เรื่อง การนำไฟฟ้า')
heading('6. การจัดกิจกรรมการเรียนรู้แบบสืบเสาะหาความรู้ 5E')
table([['ขั้น / เวลา','กิจกรรมของครูและนักเรียน'],['สร้างความสนใจ 5 นาที','ดูรูปที่ 1–2 เปรียบเทียบหลอดไฟสว่าง/ไม่สว่าง ตั้งคำถามและเขียนคำตอบคาดคะเนรายบุคคล'],['สำรวจและค้นหา 15 นาที','ทบทวนส่วนประกอบวงจร แบ่งกลุ่ม ต่อวงจรให้หลอดไฟสว่างก่อน แล้วเปลี่ยนวัสดุทีละชนิด โดยคงสายไฟและถ่านเดิม'],['อธิบายและลงข้อสรุป 15 นาที','บันทึกผลว่า “หลอดไฟสว่าง/ไม่สว่าง” นำเสนอวัสดุที่ผ่านกระแสไฟฟ้า และอภิปรายคำว่า ตัวนำไฟฟ้า/ฉนวนไฟฟ้า'],['ขยายความรู้ 10 นาที','ทำใบงาน จำแนกวัสดุรอบตัว และเลือกวัสดุสำหรับส่วนที่ต้องนำไฟฟ้าหรือป้องกันไฟฟ้า'],['ประเมินผล 5 นาที','ตอบคำถาม exit ticket 2 ข้อ พร้อมชี้หลักฐานจากตารางผลทดลอง']],[3.8,13.2])
heading('7. แนวคำถามกระตุ้นการคิด')
for q in ['ถ้าหลอดไฟไม่สว่าง เราจะรู้ได้อย่างไรว่าสาเหตุเกิดจากวัสดุหรือสายไฟหลุด','วัสดุใดในห้องเรียนควรเป็นตัวนำไฟฟ้า และวัสดุใดควรเป็นฉนวนไฟฟ้า']:
 para('• '+q,after=2)
heading('8. การวัดและประเมินผล')
table([['ด้าน','วิธีวัด','เครื่องมือ','เกณฑ์ผ่าน'],['K','ตรวจคำตอบและใบงาน','ใบงานเรื่องการนำไฟฟ้า','ระดับ 2 ขึ้นไป'],['P','สังเกตการต่อวงจรและตรวจตารางผล','แบบประเมินการทดลอง','ระดับ 2 ขึ้นไป'],['A','สังเกตการทำงานร่วมกันและความปลอดภัย','แบบสังเกตพฤติกรรม','ระดับ 2 ขึ้นไป']],[2.4,5.1,6.1,3.4])
heading('9. ความปลอดภัยและแนวช่วยเหลือ')
para('ใช้ถ่านไฟฉายเท่านั้น ห้ามต่อปลั๊กไฟหรือทำให้ขั้วถ่านลัดวงจร ครูตรวจวงจรก่อนเริ่ม หากต่อไม่ได้ให้ใช้ภาพเป็นบัตรขั้นตอน 1–4 และให้เพื่อนช่วยตรวจทีละจุด')
heading('10. บันทึกหลังการจัดการเรียนรู้')
table([['ผลการเรียนรู้ที่พบ','ปัญหา/อุปสรรค','แนวทางปรับปรุงครั้งถัดไป'],['________________________________','________________________________','________________________________'],['________________________________','________________________________','________________________________']],[5.7,5.7,5.6])
para('ลงชื่อ ........................................................ ผู้สอน        ลงชื่อ ........................................................ ผู้อำนวยการ',before=0)

doc.core_properties.title='แผนรายชั่วโมง วิทยาศาสตร์ ป.4 เรื่อง การนำไฟฟ้า'
doc.core_properties.author='นายณัฐพงศ์ สิงห์ชมภู'
DOCX.parent.mkdir(parents=True,exist_ok=True);doc.save(DOCX)
print(DOCX)
