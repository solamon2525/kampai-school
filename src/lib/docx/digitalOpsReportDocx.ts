/**
 * Minimal DOCX export for Digital Ops reduce-workload report.
 * Uses same store-only ZIP approach as classroomResearchDocx.
 */
import { downloadBlob } from '@/lib/download';

export type DigitalOpsReportPayload = {
  schoolName: string;
  fiscalYearBe: number;
  generatedAt: string;
  kpi: {
    digitalSystemsInUse: number;
    leaveRequests: number;
    letters: number;
    teacherUploaders: number;
    homeworkSubmissions: number;
    surveyResponses: number;
    avgTimeSavedPct: number | null;
    adoptionPct: number;
    activeTeachers: number;
    staffTotal: number;
    sinceDays: number;
  };
  baselines: Array<{
    workflow_label: string;
    minutes_before: number;
    minutes_after: number;
  }>;
  models: Array<{ name: string; badges: string[]; score: number }>;
};

import { createDocxBlob, escapeXml as esc } from '@/lib/docx/ooxmlZip';

const WORD_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const PKG_NS = 'http://schemas.openxmlformats.org/package/2006/content-types';

const p = (text: string, opts?: { bold?: boolean; size?: number }) => {
  const size = opts?.size ?? 28;
  const bold = opts?.bold ? '<w:b/>' : '';
  return `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr><w:r><w:rPr>${bold}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/><w:rFonts w:ascii="TH Sarabun New" w:hAnsi="TH Sarabun New"/></w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`;
};

function buildDocumentXml(data: DigitalOpsReportPayload) {
  const { kpi } = data;
  const baselineLines = data.baselines.length
    ? data.baselines
        .map((b) => {
          const pct =
            Number(b.minutes_before) > 0
              ? Math.round((1 - Number(b.minutes_after) / Number(b.minutes_before)) * 100)
              : 0;
          return p(`• ${b.workflow_label}: ${b.minutes_before} → ${b.minutes_after} นาที (−${pct}%)`);
        })
        .join('')
    : p('• ยังไม่มีข้อมูล baseline');

  const modelLines = data.models.length
    ? data.models
        .map((m, i) => p(`${i + 1}. ${m.name} — ${m.badges.join(', ')} (คะแนน ${m.score})`))
        .join('')
    : p('• ยังไม่มีข้อมูล adoption');

  const body = [
    p('รายงานผลการดำเนินงานลดภาระงานครูของสถานศึกษา', { bold: true, size: 36 }),
    p('ด้วยนวัตกรรม และ/หรือ เทคโนโลยีดิจิทัล', { bold: true, size: 32 }),
    p(`ประจำปีงบประมาณ ${data.fiscalYearBe}`),
    p(data.schoolName, { bold: true }),
    p('ชื่อผลงาน Kampai Smart Office — ปรับกระบวนการ พลิกงานเอกสาร สู่ระบบดิจิทัล'),
    p('๑. หลักการและเหตุผล', { bold: true, size: 30 }),
    p('สถานศึกษานำนโยบายลดภาระงานครูของ สพฐ. มาสู่การปฏิบัติ โดยบูรณาการระบบดิจิทัลบนเว็บไซต์โรงเรียน เพื่อลดงานเอกสารซ้ำซ้อน คืนเวลาให้ครูจัดการเรียนรู้และดูแลผู้เรียน'),
    p('๒. วัตถุประสงค์', { bold: true, size: 30 }),
    p('๒.๑ พัฒนาระบบงานเอกสารและธุรการให้เป็น Digital Workflow'),
    p('๒.๒ ลดระยะเวลาและภาระงานเชิงธุรการของครู'),
    p('๒.๓ สร้างเสริมทักษะดิจิทัลและวัฒนธรรมองค์กรที่ยั่งยืน'),
    p('๓. เป้าหมายเชิงปริมาณ (สถานะปัจจุบัน)', { bold: true, size: 30 }),
    p(`• ระบบงานดิจิทัลหลัก: ${kpi.digitalSystemsInUse} ระบบ`),
    p(`• การลาออนไลน์ ${kpi.sinceDays} วัน: ${kpi.leaveRequests} รายการ`),
    p(`• หนังสือสารบรรณ ${kpi.sinceDays} วัน: ${kpi.letters} ฉบับ`),
    p(`• ครูอัปสื่อ: ${kpi.teacherUploaders} คน`),
    p(`• ครูที่มี adoption: ${kpi.activeTeachers}/${kpi.staffTotal} คน (${kpi.adoptionPct}%)`),
    p(`• ส่งงานการบ้าน: ${kpi.homeworkSubmissions} ชิ้น`),
    p(`• ความพึงพอใจ: ${kpi.surveyResponses} ตอบกลับ`),
    p(`• เวลาเฉลี่ยที่ลดได้: ${kpi.avgTimeSavedPct != null ? `${kpi.avgTimeSavedPct}%` : 'ยังไม่บันทึก'}`),
    p('๔. วิธีการดำเนินงาน (PDCA)', { bold: true, size: 30 }),
    p('Plan → Do (5 ระบบงาน) → Check (Digital Ops + แบบสำรวจ) → Act (Role Model / PLC)'),
    p('๕. ตัวชี้วัด Time-Saving', { bold: true, size: 30 }),
    baselineLines,
    p('๖. Digital Role Model', { bold: true, size: 30 }),
    modelLines,
    p('๗. การเผยแพร่', { bold: true, size: 30 }),
    p('เผยแพร่ผ่านเว็บไซต์โรงเรียน เพจเฟซบุ๊ก และ LINE ผู้ปกครอง'),
    p(`สร้างอัตโนมัติจากระบบเมื่อ ${data.generatedAt}`),
  ].join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="${WORD_NS}">
  <w:body>
    ${body}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`;
}

export function downloadDigitalOpsReportDocx(data: DigitalOpsReportPayload) {
  const files = [
    {
      name: '[Content_Types].xml',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="${PKG_NS}">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
    },
    {
      name: '_rels/.rels',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${REL_NS}">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
    },
    { name: 'word/document.xml', content: buildDocumentXml(data) },
  ];
  const blob = createDocxBlob(files);
  downloadBlob(blob, `รายงานลดภาระครู-${new Date().toISOString().slice(0, 10)}.docx`);
}
