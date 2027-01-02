import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SkillCenter } from './SkillCenter';
import { indexUsage } from './skillUsage';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import {
    Info,
    Server,
    Database,
    Cloud,
    Layers,
    CheckCircle2,
    Lightbulb,
    Clock,
    Code2,
    Globe,
    HardDrive,
    Zap,
    GitBranch,
    Package,
    Shield,
    Download,
    FileJson,
    FileText,
    Printer,
    Copy,
    Check,
    Rocket,
    Search,
    ArrowRight,
    CircleAlert,
    RefreshCw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { educationalHubService } from '@/services/educational-hub.service';
import { curriculumService } from '@/services/curriculum.service';
import { lessonPacksService } from '@/services/lesson-packs.service';
import { assignmentsService } from '@/services/assignments.service';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { Input } from '@/components/ui/input';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';
import {
    featureCatalog,
    featureCatalogStats,
    featureGroupsFromCatalog,
    longTermPlan,
    type FeatureStatus,
} from '@/components/admin/system/featureCatalog';
import { cn } from '@/lib/utils';

const featureGroups = featureGroupsFromCatalog;

const techStack = {
    frontend: [
        { name: 'React 18', desc: 'UI Framework' },
        { name: 'TypeScript 5.8', desc: 'ภาษาหลัก' },
        { name: 'Vite', desc: 'Build Tool' },
        { name: 'TailwindCSS 3', desc: 'Styling' },
        { name: 'shadcn/ui', desc: 'UI Components (Radix UI)' },
        { name: 'React Router v6', desc: 'Routing + Lazy Loading' },
        { name: 'TanStack Query v5', desc: 'Data Fetching & Cache' },
        { name: 'TanStack Table v8', desc: 'Data Tables' },
        { name: 'React Hook Form + Zod', desc: 'Form & Validation' },
        { name: 'Recharts', desc: 'Charts & Analytics' },
        { name: 'Framer Motion', desc: 'Animations' },
        { name: 'Custom PageBuilder', desc: 'Visual Page Builder (text/image/banner/stats/map blocks)' },
        { name: 'dnd-kit', desc: 'Drag & Drop' },
        { name: 'Uppy', desc: 'File Upload UI' },
        { name: 'React Quill', desc: 'Rich Text Editor' },
        { name: 'react-photo-album', desc: 'Photo Gallery' },
        { name: 'yet-another-react-lightbox', desc: 'Lightbox Viewer' },
        { name: 'Lucide React', desc: 'Icons' },
        { name: 'html5-qrcode', desc: 'QR Code Scanner (Waste Bank — กล้องสแกน)' },
        { name: 'react-qr-code', desc: 'QR Code Generator (Parent Portal — แสดง QR นักเรียน)' },
        { name: 'react-webcam', desc: 'Webcam Access (QR scanning flow)' },
        { name: 'DOMPurify', desc: 'HTML Sanitization (rich text display)' },
        { name: 'date-fns', desc: 'Date Utilities (Thai locale)' },
        { name: 'embla-carousel-react', desc: 'Carousel (Hero Slides)' },
        { name: 'cmdk + fuse.js', desc: 'Command Palette + fuzzy search — live (Ctrl/Cmd+K)' },
        { name: 'vite-plugin-pwa', desc: 'PWA + Service Worker (Workbox) — Add to Home Screen' },
        { name: 'ThaiDatePicker', desc: 'Custom Buddhist Calendar Date Picker (วัน/เดือน/พ.ศ.)' },
        { name: 'ScanFAB / Mobile Camera Scanner', desc: 'กล้องสแกนด่วนบนมือถือครอบคลุมทุกเมนู Portal ครู' },
    ],
    backend: [
        { name: 'Supabase', desc: 'PostgreSQL + Auth + Storage + Edge Functions' },
        { name: 'PostgreSQL', desc: 'Relational Database (via Supabase)' },
        { name: 'Row Level Security', desc: 'Database Access Control' },
        { name: 'Deno (Edge Functions)', desc: 'Serverless Functions Runtime' },
        { name: 'Resend API', desc: 'Email Notification Service' },
    ],
    deployment: [
        { name: 'Vercel', desc: 'Frontend Hosting + Cron Jobs' },
        { name: 'Supabase Free Plan', desc: '500 MB DB / 1 GB Storage' },
        { name: 'GitHub', desc: 'Source Code Repository' },
    ],
};

const dbGroups = [
    { label: 'เนื้อหา CMS', tables: ['news', 'news_categories', 'gallery_albums', 'gallery_photos', 'events', 'documents', 'hero_slides', 'testimonials', 'partners', 'faq', 'ticker_items', 'surveys'] },
    { label: 'บุคลากร / นักเรียน', tables: ['administrators', 'staff', 'students', 'attendance_records', 'grade_data', 'score_records', 'conduct_scores', 'parent_student_links', 'student_health_records', 'student_documents'] },
    { label: 'ธนาคาร / รางวัล', tables: ['waste_categories', 'waste_transactions', 'savings_transactions', 'rewards', 'reward_claims', 'daily_quest_config', 'daily_quest_completions'] },
    { label: 'สารบรรณ / Docs Hub', tables: ['incoming_letters', 'outgoing_letters', 'meetings', 'signatures', 'budget_categories', 'budget_transactions', 'supply_items', 'supply_requests', 'digital_workload_baselines', 'digital_paper_logs', 'sar_standards', 'sar_assessments', 'ics_forms', 'action_plan_projects', 'doc_template_definitions'] },
    { label: 'HR', tables: ['leave_requests', 'leave_balances', 'training_records', 'pa_assessments'] },
    { label: 'วิชาการ / ตัวชี้วัด', tables: ['class_schedules', 'lesson_plans', 'teaching_materials', 'academic_calendar', 'curriculum_indicators', 'indicator_games', 'indicator_lesson_plans', 'integrated_plan_topics', 'integrated_plan_units', 'student_indicator_assessments', 'student_special_needs', 'counseling_records'] },
    { label: 'คลังสื่อ / packs', tables: ['educational_hub_categories', 'educational_hub_profiles', 'educational_hub_items', 'lesson_packs', 'lesson_pack_items', 'game_docs', 'game_bgm_tracks'] },
    { label: 'เกม / quest', tables: ['game_sessions', 'game_achievements_catalog', 'game_student_achievements', 'online_matches', 'english_quest_worlds', 'english_quest_progress', 'pixel_forest_rpg_profiles'] },
    { label: 'Portal / การบ้าน', tables: ['assignments', 'assignment_submissions', 'conference_slots', 'conference_bookings', 'pickup_persons', 'pickup_log', 'class_photos', 'class_photo_tags'] },
    { label: 'สื่อสาร', tables: ['chat_threads', 'chat_messages', 'notifications', 'push_subscriptions', 'line_user_links', 'line_message_logs', 'emergency_alerts'] },
    { label: 'PDPA / บริจาค', tables: ['pdpa_consents', 'pdpa_erasure_requests', 'data_access_logs', 'donation_campaigns', 'donations'] },
    { label: 'ระบบ', tables: ['school_settings', 'page_views', 'user_roles', 'user_menu_permissions', 'shared_quick_menu', 'user_dashboard_layout', 'ai_assist_log', 'cctv_cameras', 'admissions', 'alumni_profiles'] },
];

const SYSTEM_OVERVIEW_META = {
    version: 'v2.9.43',
    verifiedDate: '18 ธ.ค. 2569',
    verifiedIsoDate: '2026-12-18',
    productionUrl: 'https://kampai-school.vercel.app',
    database: {
        tables: 169,
        views: 16,
        rlsTables: 165,
        appliedMigrations: 250,
        trackedMigrationFiles: 506,
        latestProductionMigration: '20260827162859 · upgrade_mixed_number_conversion_worksheet',
        latestRepositoryMigration: '476_upgrade_mixed_number_conversion_worksheet.sql',
    },
} as const;

/** รายการที่ยังไม่ ship / ยังไม่ครบ — ของที่ขึ้น production แล้วอยู่ featureCatalog */
const roadmap = [
    { icon: '📅', title: 'Activity Heatmap', desc: 'ความมีส่วนร่วมรายปีแบบ GitHub contribution graph' },
    { icon: '🗺️', title: 'Interactive Floor Plan', desc: 'แผนที่โรงเรียน SVG — คลิกอาคาร/ห้องดูข้อมูล' },
    { icon: '📧', title: 'Visual Newsletter Builder', desc: 'ลากวางเทมเพลตอีเมล + ส่งผ่าน Resend เมื่อมีข่าวใหม่' },
    { icon: '📨', title: 'SMS Gateway (จริง)', desc: 'ส่ง SMS ผ่าน provider จริง — ตอนนี้มีแค่เทมเพลตคัดลอก (deferred)' },
    { icon: '🌐', title: 'i18n ครบทั้งเว็บ', desc: 'LanguageSwitcher ใน portal มีแล้ว — ขยายแอดมิน + หน้าสาธารณะ' },
    { icon: '📆', title: 'Google Calendar / iCal', desc: 'ซิงค์ปฏิทินภายนอก (เริ่มจาก iCal ก่อน OAuth เต็ม)' },
    { icon: '📑', title: 'Reports Builder (Visual)', desc: 'สร้างรายงานลาก chart + filter ส่งออก PDF/CSV' },
    { icon: '🧾', title: 'e-Donation กรมสรรพากร', desc: 'ใบเสร็จภาษีทางการ — ตอนนี้มีใบเสร็จเบา + PromptPay (deferred ปี 2)' },
    { icon: '🏫', title: 'MoE SIS / EMIS sync', desc: 'ซิงค์ทะเบียนสองทาง — คง DMC export จนกว่ามี API ชัด (deferred)' },
];

const sprintPlan = [
    {
        sprint: `✅ ส่งมอบแล้ว (ถึง ${SYSTEM_OVERVIEW_META.version})`,
        duration: 'เสร็จ',
        goal: 'แกนโรงเรียนครบ: CMS · วิชาการ/ปพ./DMC · ธนาคาร+เกม · คลังสื่อ/เกม/ใบงาน/packs · Chat/LINE/Push · Portal 3 บทบาท · สารบรรณ/HR · PDPA/บริจาค',
        badge: 'bg-emerald-600',
        items: [
            { icon: '💬', title: 'Chat + แนบไฟล์ · Push · LINE OA', effort: 'live', stack: 'mig 446 + push_subscriptions + line_*' },
            { icon: '📦', title: 'Lesson packs + มอบหมายบ้าน + แนบงาน', effort: 'live', stack: 'lesson_packs · assignments · mig 450' },
            { icon: '📊', title: 'Coverage KPI + soft-gap + BatchMapper', effort: 'live', stack: 'RPC indicator_coverage_summary · mig 447–449' },
            { icon: '🧾', title: 'บริจาค PromptPay + ใบเสร็จเบา', effort: 'live', stack: 'donations · printable receipt' },
            { icon: '📚', title: 'บทสรุปฟีเจอร์ทั้งระบบ (SoT)', effort: 'live', stack: 'featureCatalog.ts · v1.204' },
        ],
    },
    {
        sprint: 'ตอนนี้ — Phase 16 ops',
        duration: 'ต่อเนื่อง',
        goal: 'โค้ด Phase 16 พร้อมแล้ว — ปิดด้วยหลักฐานการใช้งานจริงของครู + คุณภาพ map',
        badge: 'bg-amber-600',
        items: [
            { icon: '👩‍🏫', title: 'ครู non-admin อัปสื่อ ≥1 คน', effort: 'ops', stack: 'KPI ใน /teacher/edu-hub + System Overview' },
            { icon: '🔎', title: 'รีวิว soft-gap รายวิชา', effort: 'ops', stack: 'IndicatorCoverageDialog กรอง soft-gap' },
            { icon: '🔁', title: 'ลูป pack → มอบหมาย → ส่ง → ตรวจ', effort: 'habit', stack: 'ทำให้เป็นกิจวัตรรายสัปดาห์' },
        ],
    },
    {
        sprint: 'คิวถัดไป — ปี 1 harden',
        duration: '3–6 เดือน',
        goal: 'ทำให้ของที่มีใช้ครบทุกวัน + สื่อสารพึ่งได้ + PDPA เป็นกิจวัตร',
        badge: 'bg-blue-600',
        items: [
            { icon: '✅', title: 'เช็คชื่อ/คะแนนครบก่อนปิดภาค', effort: 'ops', stack: 'ปพ. completeness drills' },
            { icon: '🔐', title: 'PDPA ความยินยอม + erasure SLA', effort: 'ops', stack: 'pdpa_* + /privacy' },
            { icon: '📣', title: 'ซ้อมแจ้งเตือนฉุกเฉิน + Push/LINE', effort: 'ops', stack: 'emergency_alerts' },
            { icon: '📦', title: 'พัสดุ + Digital Ops ลดภาระครู', effort: 'live', stack: 'mig 452 · v1.208' },
            { icon: '🎯', title: 'Onboarding tour ครู', effort: 'live', stack: 'TeacherOnboardingTour · v1.208' },
            { icon: '📋', title: 'งานค้างครูบนแดชบอร์ด', effort: 'live', stack: 'TeacherPendingTasksCard · v1.207' },
        ],
    },
    {
        sprint: 'ปี 2 — เชื่อมภายนอก (ตัดสินใจก่อนทำ)',
        duration: 'ปีถัดไป',
        goal: 'ขยายเฉพาะเมื่อมีความต้องการจริง — ไม่ทำ SIS/e-Donation ล่วงหน้า',
        badge: 'bg-violet-700',
        items: [
            { icon: '🧾', title: 'e-Donation API', effort: 'deferred', stack: 'กรมสรรพากร' },
            { icon: '🏫', title: 'ตัดสินใจ SIS vs DMC-only', effort: 'deferred', stack: 'รอสเปก MoE' },
            { icon: '🌐', title: 'i18n ครบ + newsletter/calendar', effort: 'optional', stack: 'ถ้ายังต้องการ' },
        ],
    },
];

const mediaRoadmap = {
    baseline:
        'Phase 16 โค้ดพร้อม (KPI ครูอัป · packs ในคลัง · มอบหมายบ้าน+แนบไฟล์ · coverage RPC ≈100% ตัวชี้วัดใช้งาน) — เหลือ ops: ครู non-admin อัปจริง + รีวิว soft-gap',
    target:
        'เป้าปิด Phase 16: หลักฐานครู non-admin ≥1 อัปใน 30 วัน · packs เป็นหน่วยสอนประจำ · soft-gap รีวิวต่อเนื่อง · parent ส่งงานจากชุดเรียนเป็นกิจวัตร',
    phases: [
        {
            phase: 'Phase 11 — เติมวิชาบาง (+10 คู่)',
            duration: 'เดือน 1–2',
            status: 'done',
            badge: 'bg-emerald-600',
            goal: 'ปิดวิชาที่สื่อน้อยที่สุด: ศิลปะ +3 · การงาน +3 · เทคโนโลยี +2 · สังคม +2',
            items: [
                'ศิลปะ: ทัศนธาตุ · จังหวะ-ดนตรี · นาฏศิลป์พื้นฐาน',
                'การงาน: งานบ้าน-งานประดิษฐ์ · การเกษตร · อาหาร-โภชนาการ',
                'เทคโนโลยี: อัลกอริทึม unplugged · ข้อมูล-การนำเสนอ',
                'สังคม: ภูมิศาสตร์ไทย · หน้าที่พลเมือง ป.ต้น',
                'ทุกคู่: สื่อ learn+practice + ใบงาน scaffold + ปก PNG + ตัวชี้วัด + migration 432',
            ],
        },
        {
            phase: 'Phase 12 — ป.ต้น daily-use (+10 คู่)',
            duration: 'เดือน 3–4',
            status: 'done',
            badge: 'bg-emerald-600',
            goal: 'สื่อ ป.1–2 ใช้สอนได้ทุกวัน + grade coverage matrix ใน audit script',
            items: [
                'ไทย: ประสมคำ · อ่านคล่อง-เขียนคล่อง · คำพื้นฐาน',
                'คณิต: จำนวน 1–100 · บวกลบไม่เกิน 100 · รูปทรงพื้นฐาน',
                'อังกฤษ: Sight words daily · ABC-phonics',
                'วิทย์ ป.1–2: สิ่งมีชีวิต-ไม่มีชีวิต · วัสดุรอบตัว',
                'ใบงาน ป.ต้น: ตัวใหญ่ รอยประ ลากเส้น · migration 433',
            ],
        },
        {
            phase: 'Phase 13 — ป.6 + ระบบตัวชี้วัด (+8 คู่)',
            duration: 'เดือน 5–7',
            status: 'done',
            badge: 'bg-emerald-600',
            goal: 'เติม ป.6 + ผูกตัวชี้วัดสื่อ+เกม ≥80% + publish checklist',
            items: [
                'ป.6: ร้อยละ · สมการ · วรรณคดี · ไฟฟ้า · ระบบร่างกาย · tense · เศรษฐศาสตร์',
                'Seed indicator_games ให้สื่อเก่า → ≥80%',
                'Coverage สื่อแยกจากเกมใน IndicatorCoverageDialog',
                'Publish checklist หลังบ้าน',
            ],
        },
        {
            phase: 'Phase 14 — แนะนำสื่อ + ครูอัปโหลดเอง',
            duration: 'เดือน 8–10',
            status: 'done',
            badge: 'bg-emerald-600',
            goal: 'นักเรียนเห็นสื่อแนะนำใน /my + ครู non-admin สร้างสื่อเองได้',
            items: [
                'สื่อแนะนำใน /my จากตัวชี้วัดที่คะแนนเกมต่ำ',
                'ปุ่มดูสื่อก่อนเล่นบนการ์ดเกม',
                'ครู non-admin อัปโหลดสื่อ/ใบงาน (RLS ทดสอบจริง)',
                'W8 คู่มือครูใช้สื่อ',
            ],
        },
        {
            phase: 'Phase 15 — lesson packs + polish',
            duration: 'เดือน 11–12',
            status: 'done',
            badge: 'bg-emerald-600',
            goal: 'lesson_packs 15 → ≥30 + เก็บตกคุณภาพทั้งคลัง',
            items: [
                'ทุกคู่ใหม่จาก Phase 11–13 มี lesson pack',
                'หน้าใบงานบ้าน parent กรองตามชั้นลูก',
                'ปก PNG ครบ + ล้าง extras ใน production catalog',
                'อัปเดต แผนพัฒนาคลังสื่อ.md ล้างรายการ stale',
            ],
        },
        {
            phase: 'Phase 16 — habit + pack surface',
            duration: 'ต่อเนื่อง (ops)',
            status: 'now',
            badge: 'bg-amber-600',
            goal: 'โค้ดพร้อมแล้ว — ปิดด้วยหลักฐานครูใช้จริง + คุณภาพ soft-gap',
            items: [
                '✅ KPI ครู non-admin อัป 30 วัน + แถบสถิติใน /teacher/edu-hub',
                '✅ ชุดเรียนบน /educational-hub และหน้าครู (สื่อ → พิมพ์ → เกม)',
                '✅ มอบหมายใบงาน + parent ส่งงานแนบไฟล์ (mig 450) + ความเห็นครู',
                '✅ coverage RPC ≈100% ตัวชี้วัดใช้งาน + soft-gap filter (mig 447–449)',
                '⏳ ops: ครู non-admin อัปจริง ≥1 · รีวิว soft-gap รายวิชา · ลูป pack เป็นกิจวัตร',
            ],
        },
    ],
};

const versionHistory = [
    {
        skills: ['codeart2d', 'pixelfx', 'sound-effects', 'game-feel', 'kampai-game-dev'],
        version: 'v2.9.43',
        date: '2 ม.ค. 2570',
        badge: 'bg-indigo-600',
        title: 'Math Jumper v4.0.0 — SKYBOUND Sky-Islands Flagship, 3 ดินแดน, Rocket Jetpack & Cloud Save',
        items: [
            'อัปเกรดเกม `math-jumper` (`ตะลุยเกาะลอยฟ้าคว้าคำตอบ`) เป็น **SKYBOUND Sky-Islands Flagship v4.0.0** บน Phaser 3: งานภาพ 2× Retina WebP (`art_source: "code"`) 3 โซนครอสเฟดลื่นไหล (หุบเขาเมฆลอยฟ้า · วิหารเมฆสนธยา · กาแล็กซีดาวคณิต), แท่นเกาะเมฆ/หญ้า/สปริงเด้ง, ฮีโร่ 4 ท่าทางเลือกได้ 3 สกิน พร้อมหน้าปก `cover.png` ใหม่และรองรับ Character Studio',
            'เพิ่มฟีเจอร์ใหม่เสริมความสนุกและจังหวะการเรียนรู้: ไอเทมจรวดเจ็ตแพ็กพุ่งทะยานไร้เทียมทาน, ไมล์สโตนความสูง (`300m–2200m`) แจกโบนัสและเติมโล่, โหมดฝึกซ้อมไม่ตกเหว (ไม่ส่งคะแนนแข่ง) และปุ่มพักเกม + auto-pause เมื่อสลับแท็บ',
            'อัปเกรดเอฟเฟกต์ `patch-gg/pixelfx` v0.3.1 (MIT) 5 ชุดบน Phaser + คลังเสียง WAV สตูดิโอ 14 เสียง (`sound-effects` skill, `-19.7 LUFS`, peaks <= -1.0 dB) + คงฟีเจอร์ห้องเรียนครบถ้วน (ป.1–ป.6 `+ − × ÷ Mix` + โหมดสมการ + โปรเจกเตอร์ + ใบงาน A4 + `KampaiVersus` 3 โหมด)',
            'เพิ่ม Cloud Save บน Supabase (`655_math_jumper_v4_skybound_cloud_save.sql` · `math_jumper_profiles` + `get_math_jumper_profile`/`save_math_jumper_profile` + `PlayGame.tsx`)'
        ],
    },
    {
        skills: ['codeart2d', 'pixelfx', 'sound-effects', 'game-feel', 'kampai-game-dev'],
        version: 'v2.9.42',
        date: '2 ม.ค. 2570',
        badge: 'bg-sky-600',
        title: 'Road Blitz v3.0.0 — ซิ่งทางหลวงดิจิทัล 3 ดินแดน, วิทยาการคำนวณ ป.1–ป.6 & Cloud Save',
        items: [
            'อัปเกรดเกม `road-blitz` (`ซิ่งทางหลวงดิจิทัล`) เป็น **Flagship v3.0.0**: แสดงผลเต็มจอสัดส่วน 1:1 ทุกอุปกรณ์ พร้อมฉาก 3 ดินแดน (เมืองสีเขียว · สะพานสนธยาอ่าวทอง · ทางด่วนไซเบอร์ราตรี) ซูเปอร์คาร์ 2× Retina เลือกได้ 3 รุ่น, รถคู่แข่งมีไฟเลี้ยวเตือนก่อนเปลี่ยนเลน และบอส Cyber-Juggernaut',
            'ผสานหลักสูตร **วิทยาการคำนวณ & พลเมืองดิจิทัล ป.1–ป.6 (45 ข้อ)** ผ่าน **ประตูความรู้ดิจิทัล 3 เลน** (เวลาอ่าน >= 5.5 วิ + TTS + Spaced Re-Queue + สรุปทบทวนจุดผิด) ตอบถูกเติมน้ำมัน +34%, ชาร์จไนโตร และยิง Data-Laser ทลายไฟร์วอลล์บอส',
            'เพิ่มระบบเฉียดฉิว Near-Miss, แถบ NITRO อมตะกันชนรถได้, เกราะ 3 ชั้น, Combo Fever ×1.5, เอฟเฟกต์ `patch-gg/pixelfx` (MIT) 5 ชุด, คลังเสียง WAV สตูดิโอ 14 เสียง + โหมดฝึกซ้อม/แข่ง 2 คน (`KampaiVersus`)',
            'เพิ่ม Cloud Save บน Supabase (`654_road_blitz_v3_flagship_cloud_save.sql` · `road_blitz_profiles` + `get_road_blitz_profile`/`save_road_blitz_profile` + `PlayGame.tsx`)'
        ],
    },
    {
        skills: ['codeart2d', 'pixelfx', 'sound-effects', 'game-feel', 'kampai-game-dev'],
        version: 'v2.9.41',
        date: '2 ม.ค. 2570',
        badge: 'bg-amber-600',
        title: 'มอไซต์จอมลุยมาตรา v2.0.0 — SKYBOUND-Grade Overhaul, 9 มาตรา, 3 ดินแดน & Cloud Save',
        items: [
            'ปรับโฉมเกม `thai-spelling-moto` (`มอไซต์จอมลุยมาตรา`) เต็มรูปแบบเป็น **Flagship v2.0.0** ในโฟลเดอร์ `/games/thai/spelling-moto/` (คง redirect จาก `spelling-moto.html`): หน้าปก Key Art เต็มจอ, ฉาก Parallax 2× Retina 3 ดินแดนไทย (ทุ่งคำไผ่อรุณรุ่ง · สนธยาดอยสูงโคมยี่เป็ง · อ่าวครามราตรีนีออน) และรถสปอร์ต #1 แอคชัน 6 ท่า เลือกได้ 3 สี',
            'ขยายคลังคำศัพท์ครบ **ทั้ง 9 มาตราตัวสะกด 162 คำ** (ป.1–ป.2 / ป.3–ป.4 / ป.5–ป.6) พร้อม Spaced Re-Queue วนคำที่ผิดกลับมาทบทวน, แถบเฉลยทันที, สรุปทบทวนจุดผิดหลังจบด่าน, แถบไนโตรอมตะ, Combo Fever ×1.5 และศึกบอส "รถบรรทุกยักษ์สะกดผิด" ท้ายแต่ละด่าน',
            'อัปเกรดเอฟเฟกต์ `patch-gg/pixelfx` (MIT) 5 ชุด + คลังเสียง WAV สตูดิโอ 14 เสียง (`sound-effects` skill, peaks <= -1.0 dB) + เสียงอ่านคำไทย TTS (Audio v2) + โหมดฝึกซ้อม/แข่ง 2 คน (`KampaiVersus`) + ปุ่มมือถือ WCAG >= 44px',
            'เพิ่ม Cloud Save บน Supabase (`653_thai_spelling_moto_v2_flagship.sql` · `spelling_moto_profiles` + `get_spelling_moto_profile`/`save_spelling_moto_profile` + `PlayGame.tsx`)'
        ],
    },
    {
        skills: ['pixelfx', 'sound-effects', 'game-feel', 'kampai-game-dev'],
        version: 'v2.9.40',
        date: '2 ม.ค. 2570',
        badge: 'bg-emerald-600',
        title: 'SKYBOUND v2.0.0 — Edutainment Flagship, PixelFX, WAV SFX & Cloud Save',
        items: [
            'ยกระดับเกม `skybound` (`อาณาจักรเหนือเมฆ`) เป็นสื่อการสอน **Edutainment Flagship (`v2.0.0`)**: เพิ่มระบบ **ปลดผนึกความรู้ 4 วิชา ป.1–ป.6 (`quiz.js`)** เลือกได้ทั้ง ผสมทุกวิชา, คณิตศาสตร์ (สุ่มโจทย์ไม่ซ้ำ), ภาษาอังกฤษ, ภาษาไทย และวิทยาศาสตร์ พร้อม Spaced Re-Queue และสรุปเฉลยหลังจบด่าน',
            'ผูกความรู้เข้ากับเกมเพลย์ RPG โดยไม่ขัดจังหวะคอมแบต: หีบสมบัติตอบถูกรับรางวัล x2 (`+16 เหรียญ +2 ยา`), ระฆังลมรับบัฟ **ดาบปัญญา +25% นาน 20 วิ**, ตีเกราะบอสตอบถูกทำให้บอสมึนงง 3.5 วิ + ดาเมจโบนัส `350`',
            'อัปเกรดเอฟเฟกต์ `patch-gg/pixelfx` 4 ชุด + เสียงสตูดิโอ WAV 14 เสียง (`sound-effects` skill) + เพิ่มปุ่ม `▼` ลงจากแท่นบนมือถือ + เปิดปุ่มเสียงระหว่างเล่น + แก้ null-guard เกราะบอส + ย่อภาพ 2× Retina ลดขนาดโหลดลง **~58%** (`2.91 MB → 1.23 MB`)',
            'เพิ่มระบบ Cloud Save บน Supabase (`652_skybound_v2_edutainment_cloud_save.sql` · `skybound_profiles` + `get_skybound_profile`/`save_skybound_profile` + `PlayGame.tsx`)',
        ],
    },
    {
        skills: ['game-feel', 'level-design', 'procedural-gen', 'kampai-godot-dev', 'kampai-game-dev'],
        version: 'v2.9.39',
        date: '2 ม.ค. 2570',
        badge: 'bg-emerald-600',
        title: 'Math Runner v5.4.0 — High-Speed Pacing & Staggered Queue Gates',
        items: [
            'เพิ่มความเร็วฉากและจังหวะวิ่งของ `math-runner` ขึ้น **2.1×–2.4×** (`175 / 205 / 235 px/s`) พร้อมปรับสปีดสับขาตัวละคร (`speed_scale`) ตามความเร็วจริง, เร่งสัดส่วนฉาก Parallax ทุกชั้น, สลับเลนไวขึ้น (`0.095 วิ`), เส้นสปีดขณะวิ่งเร็ว และลดช่วงรอระหว่างรอบเหลือ `0.28 วิ`',
            'เปลี่ยนระบบประตูคำตอบจากแถวขนานหน้ากระดานเป็น **Staggered Queue (สุ่มถึงก่อน-ถึงหลัง และต่อแถวเลนเดียวกันได้)**: แต่ละคำตอบสุ่มลำดับการมาถึงแบบไร้สปอยล์ (เว้นระยะ `>= 135 px` และ `>= 175 px` เมื่ออยู่เลนเดียวกัน), หลบประตูผิดได้โดยไม่จบ wave, และรักษา Fair Corridor ไม่ให้อุปสรรคเกิดทับประตูหรือปิดเลนหลบ',
            'เพิ่มชุดทดสอบ `test_v54_fast_pacing_and_staggered_same_lane_gates` + migration `651_math_runner_v5_4_fast_staggered_gates.sql` และผ่าน QA Gates ครบทุกด่าน',
        ],
    },
    {
        skills: ['pixelfx', 'sound-effects', 'generate2dsprite', 'kampai-godot-dev', 'kampai-game-dev'],
        version: 'v2.9.38',
        date: '2 ม.ค. 2570',
        badge: 'bg-emerald-600',
        title: 'Math Runner v5.3.0 — PixelFX VFX & Studio WAV SFX Upgrade',
        items: [
            'อัปเกรดเอฟเฟกต์ในเกม `math-runner` ด้วยไลบรารี **`patch-gg/pixelfx` v0.3.1 (MIT)** ครบ **7 คลิป VFX (42 เฟรม)**: `dash_burst`, `answer_smash`, `shield_crack`, `dust_puff`, `slam_shockwave`, `boss_hit_burst`, `coin_sparkle` พร้อมไฟล์ `CREDITS.txt` และเชื่อมเข้ากับ Fast-Fall Slam, เก็บเหรียญ และการทำลายเกราะบอส',
            'สังเคราะห์คลังเสียงเกมจริง **16 ไฟล์ WAV (`sound-effects` skill)** ปรับจูนคีย์ C-Major / Pentatonic และปรับระดับ LUFS ไม่คลิป (peaks <= -1.1 dB, ขนาดรวม ~180.7 KB) เชื่อมเข้าสู่ `AudioDirector` พร้อมระบบ Fallback อัตโนมัติ',
            'ลงทะเบียนสกิลสร้างเกมใหม่ 9 ตัวเข้า `tooling/skills-registry.json` (`pixelfx`, `sound-effects`, `music-production`, `godot-shaders`, `godot-animation`, `godot-audio`, `godot-tilemap`, `dialogue-systems`, `procedural-gen`) รวม 47 สกิล พร้อม migration `650_math_runner_v5_3_pixelfx_and_sfx.sql`',
        ],
    },
    {
        skills: ['codeart2d', 'generate2dsprite', 'kampai-godot-dev', 'kampai-game-dev'],
        version: 'v2.9.37',
        date: '2 ม.ค. 2570',
        badge: 'bg-emerald-600',
        title: 'Math Runner v5.2.0 — Hi-Bit Chibi Character & 14-Action Overhaul',
        items: [
            'ยกเครื่องออกแบบตัวละครฮีโร่ทั้ง 6 ตัวใหม่ทั้งหมด (`80×80` Hi-Bit Chibi Multi-Pose · `art_source: "code"`, วาดด้วยโค้ดผ่าน Agent Sprite Forge `codeart2d` + `generate2dsprite`) พร้อมเอกลักษณ์เฉพาะตัว สีหน้าเปลี่ยนตามอารมณ์ และ Portrait `256×256` ใหม่ครบทุกตัว',
            'สร้างแอคชั่นครบ **14 ท่าต่อตัวละคร** (84 คลิป · 312 เฟรม, `0` partial-alpha, `6/6 export_qa=pass`): `idle` (หายใจ+กะพริบตา), `run`, `fever_run`, `jump`, `fall`, `land`, `slide` (สไลด์ราบติดพื้นจริง), `dash` (พุ่งแนวราบ), `glide` (ร่อนกลางอากาศพร้อมเจ็ตแพ็ก), `slam` (ดิ่งทุบพื้น), `happy`, `hurt`, `victory` และ `defeat`',
            'อัปเกรด 14-Action State Machine ใน `RunnerController` + `main.gd` (Auto-Pivot `80×80`, `fever_run`, `land`, `glide`, `slam`, `victory`, `defeat`) + รองรับ `CustomSpriteLoader` ครบทั้ง 14 สถานะ พร้อม migration `649_math_runner_v5_2_character_actions.sql`',
        ],
    },
    {
        skills: ['generate2dsprite', 'generate2dmap', 'codeart2d', 'generate2dmedia', 'kampai-godot-dev', 'kampai-game-dev'],
        version: 'v2.9.36',
        date: '1 ม.ค. 2570',
        badge: 'bg-emerald-600',
        title: 'Math Runner v5.1.0 — Agent Sprite Forge Overhaul',
        items: [
            'ยกระดับงานภาพ `math-runner` สู่ **Agent Sprite Forge Edition (`v5.1.0`, `art_source: "code"`)** วาดด้วยโค้ดทั้งหมดผ่าน `codeart2d` + `generate2dsprite` + `generate2dmap` (ไม่ใช้โมเดลเจนภาพ) และบันทึก provenance ไว้ใน `assets/asset-manifest.json`: 6 ฮีโร่ rigged IK (8 คลิป), 6 บอสเคลื่อนไหว (4 คลิป), 12 อุปสรรค SVG คมชัด และ 4 คลิป FX (`runner_fx` แบบ pooled + เคารพ `reduce_flash`)',
            'ปรับปรุงฉากพารัลแลกซ์ 6 ชีวนิเวศไร้รอยต่อ 7 เลเยอร์: ท้องฟ้า ordered-dither ดวงอาทิตย์เดียวไม่ซ้ำแนวนอน (`640×360` ครั้งเดียว), เรียงลำดับวาด landmark หลังแนวเขากลางและก่อนเลนวิ่งเพื่อให้แลนด์มาร์กเด่นชัด และเพิ่ม invariant comment ขอบ `FG_TOP + 24.0`',
            'เชื่อมพอร์เทรตพิกเซล Forge (`portraits/<hero_id>.png`, `128×128`, `image-rendering: pixelated`, zero CLS + SVG fallback) เข้าสู่ Web UI (`config.js` `v5.1.0`, `runner-ui.js`, `style.css`, `game.js`): การ์ดเลือกฮีโร่ `48×48`, Inspector `64×64`, Title Loadout Pill `24×24` และ Pause Hero Chip `24×24` พร้อม migration `648_math_runner_v5_1_sprite_forge.sql`',
            'ผ่านเกตคุณภาพปล่อยเวอร์ชันครบ 7 รายการ: `1,018/1,018` Godot headless tests (`0` warnings, `0` leaks), `math_runner.pck` ขนาด `419.7 KB` (`429,776 B <= 1.2 MB`, `0` `.wasm`, `0` `forge_specs/`), `audit:games-catalog`, `test:game-tooling`, `phase4-math-racers`, `skills` tests, `verify:game:all`, `verify:godot:live` WebGL2, `tsc --noEmit` และ `pnpm build`',
        ],
    },
    {
        skills: ["compact-layout"],
        version: 'v2.9.35',
        date: '1 ม.ค. 2570',
        badge: 'bg-primary',
        title: 'ผลทดสอบซิงก์สกิลจาก GitHub Actions',
        items: [
            'ดูผลล่าสุดของ main แยก Windows และ Ubuntu พร้อมชื่อสกิลที่พบปัญหา แนวทางแก้ และลิงก์ตรวจสอบ',
        ],
    },
    {
        version: 'v2.9.34',
        skills: [],
        date: '31 ธ.ค. 2569',
        badge: 'bg-emerald-600',
        title: 'Math Runner v5.0.0 — Godot 4.4.1 Shared-WASM Flagship Overhaul',
        items: [
            'ยกระดับ `math-runner` สู่เกมเรือธง **Tier A Godot 4.4.1 Shared-WASM** (`math_runner.pck` ขนาด `285.3 KB <= 1.8 MB`, `0` ไฟล์ `.wasm` ซ้ำในโฟลเดอร์เกม, `usesGodot: true` ใน `catalog-manifest.json`, แยก `tests/*` / `tools/*` / `art-direction-brief.md` ออกจาก `.pck`): 6 ดินแดนและ 6 บอสประจำชีวนิเวศ, 6 ฮีโร่พร้อม Character Studio Bridge, 12 อุปสรรค (`jump`/`slide`/`dash`/`bounce`), 4 Operator Synergies (`+−×÷`), Runner Workshop 6 สายคืนแต้มฟรี 100% (ปิดอัตโนมัติในโหมดแข่งขัน) และ 5 โหมด + Rival Ghost + `KampaiVersus`',
            'ปรับโครงสร้างหน้าเว็บ 3 หน้าจอ (`runner-ui.js` / `runner-input.js`) พร้อมปุ่มบังคับเปลี่ยนปุ่มได้, คงระบบ `PlayGame.tsx` mobile-landscape handshake (`parentViewport`/`requestParentViewport`) เดิมครบ 100%, เพิ่ม Hi-bit pipeline / GLSL 4 เชดเดอร์ / `AudioDirector` และปรับขนาดภาพปก `cover.png` 16:9 จาก `2.18 MB` เหลือ `302.5 KB`',
            'เพิ่มระบบ Supabase Cloud Save (`647_math_runner_v5_godot_flagship.sql`, `math_runner_profiles` RLS admin-only + RPC `SECURITY DEFINER` มี optimistic lock & idempotency, `math-runner-profile.service.ts` และ `PlayGame.tsx` `rpgSave` routing) พร้อมอัปเดต `educational_hub_items` / `game_docs` เป็น `v5.0.0`',
            'ผ่านเกตคุณภาพครบทั้ง 7 รายการ: `audit:games-catalog` (`tier-a-godot: 8`, `tier-b-web-flagship: 9`, `0` WASM), `test:game-tooling`, `phase4-math-racers`, `629/629` Godot headless tests, `verify:game:all`, `verify:godot:live`, `tsc --noEmit` และ `pnpm build`',
        ],
    },
    {
        skills: ["compact-layout"],
        version: 'v2.9.33',
        date: '31 ธ.ค. 2569',
        badge: 'bg-primary',
        title: 'ประวัติการใช้สกิลตามฟีเจอร์',
        items: [
            'ดูจำนวนรุ่นที่ใช้แต่ละสกิล เรียงตามความถี่ และเปิดประวัติรุ่นจากศูนย์จัดการสกิล',
            'บันทึกสกิลพร้อมรายการรุ่น อ่านหลักฐานจากคำอธิบายเดิม และส่งออกพร้อมประวัติ',
        ],
    },
    {
        version: 'v2.9.32',
        skills: ['compact-layout'],
        date: '30 ธ.ค. 2569',
        badge: 'bg-primary',
        title: 'ศูนย์จัดการสกิลในภาพรวมระบบ',
        items: [
            'ค้นหาสกิลตามหมวด คำอธิบาย หรือตัวอย่างงาน และเปรียบเทียบกลุ่มงานคล้ายกันจากทะเบียนกลาง',
        ],
    },
    {
        version: 'v2.9.31',
        skills: ['skill-installer'],
        date: '30 ธ.ค. 2569',
        badge: 'bg-teal-600',
        title: 'ซิงก์เครื่องมือพัฒนาและส่งต่องานข้ามเครื่อง',
        items: [
            'จัดหมวดหมู่สกิลและคู่มือ พร้อมคำแนะนำเมื่องานคล้ายกัน ตรวจรุ่นจาก GitHub ก่อนติดตั้ง และเก็บไฟล์ที่แก้ในเครื่องไว้',
            'เพิ่มคำสั่ง workspace:sync และ doctor พร้อมคู่มือส่งต่องานสำหรับ Codex',
        ],
    },
    {
        version: 'v2.9.30',
        date: '30 ธ.ค. 2569',
        badge: 'bg-teal-600',
        title: 'Math Survivors v8.1 — Lived-In Realms (Level-Atmosphere 4-Biome Overhaul)',
        items: [
            'ประยุกต์สกิล `level-atmosphere` (v1.9) ครบทั้ง 4 ชีวนิเวศผ่านระบบใหม่ `AtmosphereDirector` และชุดสไปรต์ Hi-bit บรรยากาศ 31 ชิ้น (`12.6 KB`): ลานกลางเอกลักษณ์ (วงดาราศาสตร์ Astrolabe, วงหินผลึกมีรากไม้เกาะ, วงเบ้าหลอมสัมฤทธิ์มีรางลาวา, เฟืองทองเหลืองหมุนใต้แผ่นน้ำแข็ง), พร็อพเล่าเรื่องตามบริบท, เสาตัวแปร 2 สภาพต่อชีวนิเวศ และเงาฐานใต้พร็อพทุกชิ้นโดยคงเส้นทางและการชนเดิม 100%',
            'แทนที่อนุภาคโปรยเต็มจอด้วยหมอกต่ำ คลื่นขอบบ่อ และอนุภาคเฉพาะบ่อ 4 มุม, สนามลมและคลื่นลมเดินทางพัดธงแขวน/กอเฟิร์น/เปลวคบเพลิงต่างเฟส และสิ่งมีชีวิตประจำถิ่น 16 ตัว (ผีเสื้อแสง, หิ่งห้อยสปอร์, ประกายภูตหลอม, วิญญาณหิมะ) ที่บินรอบแหล่งพลังงานและหลบเมื่อฮีโร่วิ่งผ่านอย่างไม่ขวางทาง พร้อมเชื่อมปฏิกิริยาเข้ากับเหตุการณ์ `speed_pad` / `lava_vent` / `frost_pulse` / `boss_spawn` และเคารพ `reduce_flash` / `reduce_shake`',
            'ยกระดับเสียงบรรยากาศใน `audio_synth.gd` ด้วยระบบแบ่งโซนเสียงตามระยะลานกลางและบ่อรอบนอก + เสียงท้องถิ่นสุ่มเว้นช่วง (7.5–15.5 วิ) บนบัส `Ambience` (0 unknown bus) และผ่านรอบตรวจปรับแต่ง 3 จังหวะ (Visual → Atmosphere → Validate) บนจอจริงครบทั้ง 4 ชีวนิเวศและ 3 ขนาดจอ (`1920×1080`, `1280×720`, `360×800`)',
            'ส่งออก `math_survivors.pck` (`<= 2.0 MB`), ผ่าน `414/414` Godot headless tests, `validate:math-survivors`, `verify:game:all`, `verify:godot:live`, `pnpm build` และบันทึก `646_math_survivors_v8_1_level_atmosphere.sql`',
        ],
    },
    {
        version: 'v2.9.29',
        date: '29 ธ.ค. 2569',
        badge: 'bg-amber-600',
        title: 'Math Survivors v8.0 — Hi-bit Forge Sprites, 6-State Motion, 4-Biome Upgrade & Mastered Audio',
        items: [
            'นำสกิล `generate2dsprite` (`hibit` finish + `build_animation_clips.py` + `export_engine.py --target godot-spriteframes`) ยกระดับสไปรต์ชุดแรกจาก AI เป็นพิกเซลจริง 1× พร้อมท่าทางหลายสถานะ: **จอมเวทดาวฤกษ์ (Mage) 6 ท่า** (`idle`/`run` ขับตามระยะเดิน/`attack`/`dash`/`hurt`/`down`), **บอสราชาสไลม์** และ **4 มอนสเตอร์ตระกูลฝูง** (`slime`, `mitosis_slime`, `swarm_wasp`, `orbit_spinner`) 3 ท่า (`move`/`attack`/`stun`) พร้อมพอร์ตเทรตจริงในหน้าเลือกอาชีพและ Bestiary Codex และวางระบบโหลดอัตโนมัติใน `pixel_art.gd` / `hero.gd` / `enemy.gd` รองรับชุด AI ที่เหลือใน Phase 2',
            'ยกระดับฉากทั้ง 4 ชีวนิเวศ (`วิหารรูน`, `ป่าคริสตัล`, `ปราสาทลาวา`, `ป้อมน้ำแข็ง`) แยก `arena_atlas.png` เป็น `ExtResource` ลดขนาด `arena_tileset.tres` จาก `438 KB` เหลือ `3.4 KB` พร้อมกระถางไฟรูน 4 เฟรม, เสา 4 ชีวนิเวศ, เหรียญลูกแก้วคำตอบคริสตัลทอง และอนุภาคบรรยากาศประจำชีวนิเวศ (`biome_builder.gd`)',
            'ยกเครื่องระบบเสียง (`audio-design` + `godot-audio`): เพิ่มบัส `Ambience` และ `AudioEffectLimiter` (`-1 dBTP`) ใน `default_bus_layout.tres`, ผลิตคลังเสียง OGG Vorbis 44.1kHz มาสเตอร์แล้วครบ 5 เพลง BGM หลายเครื่องดนตรีวนลูปไร้รอยต่อ + 4 เสียงบรรยากาศ + 69 เอฟเฟกต์ (`AudioStreamRandomizer` + เสียงฝีเท้าตามพื้นผิว + `MusicDuck` + Adaptive Fever/Boss Phase 2, Max True Peak `-1.50 dBFS`)',
            'แก้บั๊ก `#player-chip` ทับขอบล่างตาราง `6+6` บนจอความละเอียดสูง (`>= 1600px`) และคุมขอบ `#vs-xp-edge` / `#hud-bar` ไม่ให้ล้นจอ; ส่งออก `math_survivors.pck` (`< 2.0 MB`), ผ่าน `359/359` Godot headless tests, `check_audio_buses.gd` (0 unknown bus), `validate:math-survivors`, `verify:game:all`, `verify:godot:live`, ตรวจจอจริง 3 ขนาด (`360×800`, `1280×720`, `1920×1080`) และบันทึก `645_math_survivors_v8_visual_audio_docs.sql`',
        ],
    },
    {
        version: 'v2.9.28',
        date: '29 ธ.ค. 2569',
        badge: 'bg-amber-600',
        title: 'Math Survivors v7.0 — Production Vampire Survivors UX/UI (Royal-Gothic Arcade)',
        items: [
            'ยกเครื่องหน้าตาและ UX ของ `math-survivors` สู่มาตรฐาน **Vampire Survivors ระดับโปรดักชั่น** โทน Royal-Gothic Arcade (`vs-ui.js` + `style.css` + `index.html`): แบ่งหน้าเมนูเป็น Arcade Screen Stack (`Title Hub` เริ่มลุย 1 คลิก -> `Character Select` 7 อาชีพพร้อมแผง Stat 5 แกน -> `Stage & Mode Select` 4 ชีวนิเวศ) รองรับ `Esc` ย้อนกลับและ Focus-Trap',
            'ปรับ Live Arena HUD แบบ Minimalist Perimeter เปิดพื้นที่กลางจอ `> 85%`: แถบ EXP เต็มขอบบน `100vw`, ตาราง `6+6` Dual-Row Bevel Slot Matrix (6 อาวุธ + 6 Passive/Relic) มุมซ้ายบน, ตัวจับเวลากลางจอขนาดใหญ่, หลอด **Diegetic Micro HP + Barrier** ใต้เท้าตัวละคร (`hero.gd`) และคงระยะปลอดภัยปุ่มล่าง `>= 76px`',
            'นโยบาย **Zero-Pause 100%**: คงสกิลดรอปลงพื้น 3 แท่น + เพิ่ม **Non-Blocking Sunburst Celebration Banner** สำหรับอาวุธวิวัฒนาการ/หีบบอส/โค่นบอส (ไม่หยุดเวลา รองรับ `Reduce Flash` WCAG 2.3.1), **3-Column Tactical Pause** (9 ค่าพลังสด + คัมภีร์ Grimoire 8 สูตรผสมแบบไฮไลต์สด + แผนที่ย่อ + สวิตช์เปิด-ปิดตัวเลขดาเมจ), **PowerUp Grid คืนแต้มฟรี 100%** ซิงก์ Cloud Save และ **2-Column Results DPS Ledger**',
            'อัปเดต `math_survivors.pck` + `327/327` Godot headless tests, `verify:game:all`, `verify:godot:live`, ตรวจจอจริง 4 ขนาด (`360×800`, `768×1024`, `1280×720`, `1920×1080`) `19/19` PASS และอัปเดตฐานข้อมูล `644_math_survivors_v7_ui_docs.sql`',
        ],
    },
    {
        version: 'v2.9.27',
        date: '29 ธ.ค. 2569',
        badge: 'bg-amber-600',
        title: 'เกมแนะนำหน้าแรกและคลังเกม 7 เกม',
        items: [
            'เพิ่ม RAINSHIFT, SKYBOUND, IRON FANG และ Math Quest สองภาค เปิดเกมออนไลน์ที่หน้าหลักเพื่อแยกห้องของแต่ละทีม',
            'ปักหมุด Shining Math Soul และ Math Survivors พร้อมปก WebP 16:9 ใหม่ทั้ง 7 เกม เรียงไว้ช่วงต้นของเกมแนะนำและเก็บคะแนนเดิม',
        ],
    },
    {
        version: 'v2.9.26',
        date: '29 ธ.ค. 2569',
        badge: 'bg-amber-600',
        title: 'Shining Math Soul — เกม Flagship Godot 4.4.1 แรงบันดาลใจจาก Shining Soul II (ครบ 3 เฟส)',
        items: [
            'เปิดตัวเกมแอ็กชัน RPG คณิตศาสตร์ภาคแยกใหม่ `shining-math-soul` (`/play/shining-math-soul`, Godot 4.4.1 Shared `godot44.wasm` + `shining_math_soul.pck` ขนาด `427 KB <= 2 MB`): 8 อาชีพสมดุล 25 แต้ม (Warrior, Archer, Sorceress, Priestess, Dragonute พ่นไฟ, Ninja ท่อนไม้ Decoy, Brawler หมาป่า, Dark Wizard) + 8 พาเลตต์สีผ่าน `palette_swap.gdshader`',
            'ระบบต่อสู้ Hybrid (Auto-Attack + Hold-to-Charge 3 ขั้น + 6 แก่นวิญญาณ Soul Core Lv.I–V ที่ตอบเลขถูกชาร์จ +25% ทันที) + 6 ธาตุและสถานะผิดปกติ (`status_overlay.gdshader`) + ถังไม้/ลัง/หีบมิมิกตีแตกได้กลางห้อง + ดรอปสกิล 3 แท่นลงพื้นแบบไม่หยุดเกม',
            'Diablo-Lite Loot & คณิตศาสตร์ประยุกต์: ไอเทมปริศนา `?` ประเมินปลดผนึกทันทีเมื่อตอบลูกแก้วคณิตถูก + **โรงตีเหล็กคณิต 3 แร่** (Bone/Scale/Mithril/Dark Matter/Orihalcon) คำนวณสูตร Grade จริงรับโบนัส +1 ถึง +3 และสูตรลับ Chaos Weapon / Soul Set + สะสมการ์ดมอน 24 ใบแลกกับ Zavi Card Master',
            'ปราสาทคลานทอล (Klantol Hub 5 สถานี), 4+2 ดันเจี้ยน 3 ห้องเชื่อมประตูวาร์ป, โคลอสเซียม 10 แรงก์ดวลบอสคู่ปรับ *อัศวินเงาเดธาร์เต้*, โหมด Advance (NG+), ครบ 3 โหมดมาตรฐาน (`KampaiVersus` ปิดอุปกรณ์ในโหมดแข่งเพื่อความยุติธรรม 100%) และ Supabase Cloud Save (`shining_math_soul_profiles` + RPCs 641–642)',
        ],
    },
    {
        version: 'v2.9.25',
        date: '29 ธ.ค. 2569',
        badge: 'bg-emerald-600',
        title: 'Math Survivors v6.0 — Zero-Pause Ground Skill Drops, Math Countdown & 24 Monsters',
        items: [
            'ยกเครื่องระบบเลือกสกิลเป็น **Zero-Pause World-Space 3-Skill Drops** (`SkillPickup`): เมื่อเลเวลอัปหรือเปิดหีบบอส เกมดรอปแท่นสกิล 3 แท่นลงพื้นสนามโดยไม่หยุดเกม เดินชนเลือก 1 แท่นแล้วอีก 2 แท่นสลายทันที รองรับคิวดรอป ย้ายตามเมื่ออยู่ไกล แยกสิทธิ์ 2P และปุ่ม/คีย์ `R` รีสกิลบนพื้น (ลบ modal บังจอ `#levelup-modal` / `#chest-modal`)',
            'เพิ่มตัวจับเวลาวิ่งตอบโจทย์คณิต (`14s/16s/18s` ตามองก์ ต่ำสุด `12s` ใน Endless) พร้อมแถบเวลาบน `#math-banner` + วงแหวนรอบลูกแก้ว + เรดาร์ขอบจอ `RadarLayer` — หมดเวลาไม่ตอบถือเป็นตอบผิดทันที',
            'เพิ่มบทลงโทษตอบผิดแบบทบขั้น (`wrong_penalty_tier` 0–5): มอนบนฉากแกร่งขึ้นทันที (`+25%` HP) มอนเกิดใหม่ถึกและลดดาเมจมากขึ้น + ล็อกงดดรอป XP/ไอเทมจากมอนทั่วไปจนกว่าจะตอบถูก 1 ข้อ พร้อมปรับเรท XP อัปเลเวลให้ท้าทายขึ้น (`110/140`, `×1.42+45`)',
            'ขยายคลังเป็น `24` มอนสเตอร์ 6 ตระกูล (`orbit_spinner`, `mirror_phantom`, `laser_prism`, `shield_beacon`, `gravity_cube`, `factor_hydra`), บอสอึดขึ้น ~2.4× (`980–3400` HP + เกราะธรรมชาติ + เกราะสมการ Phase 2 หลายชั้น + Boss Rush `240s`), อัปเกรดเอฟเฟกต์สกิล (`shockwave_ring.gdshader`, `BLEND_MODE_ADD`, สายฟ้า 2 ชั้น, เลเซอร์ 3 ชั้น) และแก้บักแสดงผล HUD/Y-Sort/ขอบใส 1px ครบ 360×800 และ 1280×720 (`318/318` Godot tests + `math_survivors.pck` 692 KB)',
        ],
    },
    {
        version: 'v2.9.24',
        date: '28 ธ.ค. 2569',
        title: 'IRON FANG • Jungle Assault',
        items: [
            'เกมวิ่งยิง 2D แบบ 16 บิต ลุยเดี่ยวหรือเล่นสองคนพร้อมกันบนจอเดียว รองรับจอย คีย์บอร์ด และปุ่มสัมผัส',
            'เพิ่มภารกิจ 7 ช่วง อาวุธ 7 แบบ รถถัง เฮลิคอปเตอร์ บอสแมงป่องเหล็ก ระบบชุบชีวิต และท่าประสาน',
        ],
    },
    {
        version: 'v2.9.23',
        date: '28 ธ.ค. 2569',
        title: 'SKYBOUND • อาณาจักรเหนือเมฆ',
        items: [
            'ผจญภัยแบบ 2D ในหมู่บ้านระฆังเมฆและป่ากระซิบ รวบรวมระฆัง 3 ใบเพื่อเปิดวิหารรากฟ้า',
            'เพิ่มคอมโบดาบ พุ่งกลางอากาศ 4 สกิล อัปเกรดอุปกรณ์ บอส 3 ระยะ และบันทึกการเล่นเดี่ยวในเครื่อง',
        ],
    },
    {
        version: 'v2.9.22',
        date: '28 ธ.ค. 2569',
        title: 'RAINSHIFT • อ่าวคราม',
        items: [
            'เปิดสนามแข่งรถ 3D ระยะ 4.8 กม. พร้อมคู่แข่ง 3 คัน ระบบดริฟต์ ไนตรัส และสถิติเวลาบนอุปกรณ์',
            'รองรับคีย์บอร์ด จอย และปุ่มสัมผัส พร้อมมุมกล้องสองระยะและเสียงเครื่องยนต์ตามรอบ',
        ],
    },
    {
        version: 'v2.9.21',
        date: '28 ธ.ค. 2569',
        title: 'Game Feel Lab และชุดทักษะออกแบบเกม',
        items: [
            'ทดลองปรับการวิ่ง กระโดด พุ่ง และเอฟเฟกต์ใน 3 สนาม เปรียบเทียบสองชุดค่าและเก็บเป็น JSON ได้',
            'เพิ่มคู่มือ Game Studio 8 สาขาสำหรับออกแบบและทดสอบต้นแบบเกม',
        ],
    },
    {
        version: 'v2.9.20',
        date: '27 ธ.ค. 2569',
        badge: 'bg-amber-600',
        title: 'Math Survivors v5.0 — Production Studio Overhaul & Live-Ops Architecture',
        items: [
            'ยกเครื่องสถาปัตยกรรม `math-survivors` เป็น Data-Driven Godot 4.4 (`ContentRegistry` + 8 JSON Registries + `ArenaObjectPool`, `CombatSystem`, `WaveDirector`, `WeaponSystem`, `BiomeBuilder`, `MathDirector`) รองรับการอัปเดตระยะยาวผ่าน `pnpm validate:math-survivors` และ `docs/game-evolution/math-survivors-content-guide.md`',
            'ขยายคลังศัตรูจาก 4 เป็น `18` มอนสเตอร์ 6 ตระกูล + `6` Elite Affixes (`elite_aura.gdshader`) + `4` บอสหลายเฟสมีเกราะสมการ Phase 2 (ทำลายด้วย Super Math)',
            'เพิ่ม Operator Math Synergies (`+ − × ÷ eq/frac/geo`), `15` Roguelite Relics, `3` อาวุธใหม่ (`fraction_beam`, `matrix_mine`, `prism_turret` รวม 8 วิวัฒนาการ), Draft Reroll/Banish, `4` Arena Events, ชีวนิเวศที่ 4 (`clockwork_glacier` 12×4 TileSet + เพลง `bgm_glacier`), โหมด Endless & Boss Rush และตัวกรองบทเรียน ป.4–ป.6',
            'เพิ่ม Bestiary Codex, 10-Node Meta-Talent Tree (ปิดอัตโนมัติในโหมดออนไลน์/แข่ง 2P เพื่อความยุติธรรม 100%), Post-Run Weapon DPS & Math Mastery Analytics และระบบ Supabase Cloud Save (`math_survivors_profiles` + `SECURITY DEFINER` RPCs ผ่าน `PlayGame.tsx`)',
        ],
    },
    {
        version: 'v2.9.19',
        date: '27 ธ.ค. 2569',
        badge: 'bg-purple-600',
        title: 'Phase 5 (Part 2): ขยาย Godot 4.4 Shared-WASM Flagship ครบ 6 วิชา',
        items: [
            'เพิ่ม 4 เกมเรือธง Godot 4.4.1 ข้ามกลุ่มสาระบน shared `godot44.wasm` เดียว (ไม่มี `.wasm` ซ้ำ): `english/word-dungeon-quest`, `science/eco-tower-defense`, `tech/cyber-bot-factory`, และ `social/siam-voyage-chronicle` รวมกับ `math/math-survivors` v4.1 และ `thai/thai-mario-vocab` v2 เป็น `6` Tier A Godot Flagships ครบ 6 วิชา',
            'ทุกโปรเจ็กต์ผ่านสัญญา `_shared` v2 (`KampaiJuice` ก่อน `KampaiBridge`, `PROCESS_MODE_PAUSABLE` + `_maybe_resume_bgm()`, positive 32-bit seed `0x7FFFFFFF`, solo-only `mistake_queue` ปิดในโหมด `online`, `reduce_flash` steady `0.72` + border-only `0.40`, `autoPause: false`, `vs.leave()`, `fromVersusEnd`, และปก `cover.svg` `1280×720`) พร้อมอัปเดต `tier-overrides.json`, `catalog-manifest-integrity.test.mjs` และ `godot-pck-budget.test.mjs`',
            'ผลตรวจ catalog แบบเข้ม (`pnpm audit:games-catalog -- --strict-catalog`) ผ่านครบ **`141/141` (`6 tier-a-godot`, `0` violations)** — เตรียม local migrations `632`–`633` แบบ `is_published = false` รอ export `.pck` ด้วย Godot 4.4.1 และตรวจ `verify:godot:live` ก่อนเปิดเผยแพร่',
        ],
    },
    {
        version: 'v2.9.18',
        date: '27 ธ.ค. 2569',
        badge: 'bg-indigo-600',
        title: 'Phase 5 (Part 1) — Godot 4.4 Flagships v2 & 137/137 100% Catalog Compliance',
        items: [
            'อัปเกรดเกมเรือธง Godot 4.4 ทั้ง `math-survivors` v4.1 และ `thai-mario-vocab` v2 สู่ `_shared/` v2 (`KampaiJuice`, `KampaiBridge`, `AudioSynth` squared-gain + ducking/auto-resume, WCAG 2.3.1 border-only degraded flash & `reduce_flash`, non-spoiling `q_retry` toast, `KampaiVersus` live `onScoreReport` + `#rival-strip`, และ `autoPause: false`)',
            'เพิ่ม `tests/godot-pck-budget.test.mjs` ตรวจงบขนาด `.pck` (`<= 5 MB`) และ regression contracts ครบทั้ง 2 เกม พร้อมเตรียม local migrations `630`–`631` (ยังไม่ apply บน production รอผู้ใช้อนุมัติ)',
            'ผลตรวจ catalog แบบเข้ม (`pnpm audit:games-catalog -- --strict-catalog`) ผ่านครบ **`137/137` (`0` strict violations)** ของเกมที่มีสิทธิ์ทั้งหมดบนเว็บไซต์โรงเรียนคำไผ่',
        ],
    },
    {
        version: 'v2.9.17',
        date: '26 ธ.ค. 2569',
        badge: 'bg-emerald-600',
        title: 'Phase 6 ยกระดับคลังเกมการเรียนรู้ทั้ง 125 เกม (Tier C) สู่ Core v2 ครบทุกกลุ่มสาระ (Waves 6A–6D)',
        items: [
            'ยกระดับเกม Tier C ทั้งหมด `125/125` เกม (`tier-c-engine-candidate` 58 + `tier-c-retrofit` 67) ครบ 4 คลื่น: Wave 6A คณิต·วิทยาการ (`47`), Wave 6B ไทย·อังกฤษ (`46`), Wave 6C วิทย์·สังคม (`17`), และ Wave 6D ศิลปะ·การงาน·สุขศึกษา·ทั่วไป·AR (`15`) ด้วย `KampaiJuice`, Audio v2 + TTS ducking, 3-mode `KampaiVersus` และ quality contract v2',
            'สร้างปก SVG ขนาด 16:9 (`1280×720`) ใหม่ `13` ไฟล์ (Wave 6A `8` + Wave 6B `5`), กวาดแก้ AR/3D (`digestive-ar`/`math-hand-raising` X-mirror, `Kampai3D` burst/loop และ teardown/BGM pause) พร้อมเพิ่ม `scripts/verify-wave.mjs` (`pnpm verify:wave`) สำหรับตรวจรับงานเป็นกลุ่ม',
            'เตรียม local migrations `626`–`629` (ยังไม่ apply บน production รอผู้ใช้อนุมัติ) — ผลตรวจ catalog ผ่าน `136/137` เกม (`NO-SDK=0`, `NO-SND=0`, `SOLO-ONLY=0`, `MATCH-ONLY=0`, `MISSING-COVER=0`, `BAD-RATIO=0`, `.wasm` ซ้ำ `0`) คงเหลือเพียง `thai/thai-mario-vocab` (Tier A Godot `NO-JUICE=1`) สำหรับ Phase 5',
        ],
    },
    {
        version: 'v2.9.16',
        date: '21 ธ.ค. 2569',
        title: 'Phase 4 Top 10 Web Flagships — ยกระดับ 10 เกมเรือธงสู่ Core v2 พร้อม Redirect ถาวร และ Migration 625',
        items: [
            'ย้ายเกม Top 10 ที่เคยเป็นไฟล์เดี่ยว 8 เกมขึ้นโฟลเดอร์มาตรฐาน (`/games/<subject>/<slug>/index.html`) พร้อมปก `cover.png` ครบทั้ง 10 เกม: `multiply-race`, `24`, `math-jumper`, `pizza-master-chef`, `vocab-race`, `spelling`, `tank-commander`, `waste-sort` (รวมกับ `math-runner` และ `energy-rocket`)',
            'เพิ่ม permanent redirect (`301/308`) 8 รายการใน `vercel.json` ชี้จาก URL `.html` เดิมไปโฟลเดอร์ใหม่ ลบไฟล์ `.html` เก่าที่ถูกแทนที่ออกเพื่อไม่ให้เกิด dual entries และคงไฟล์ปก `*-cover.png` ระดับวิชาไว้ชั่วคราวจนกว่าจะ apply migration `625` บน production',
            'เตรียม `supabase/migrations/625_phase4_top10_web_flagships_v2.sql` (local only รอผู้ใช้อนุมัติ) อัปเดต `external_url`/`thumbnail_url` ทั้ง 8 เกมและ upsert `game_docs` เป็น `v3.0.0` ครบทั้ง 10 เกม (รองรับทั้ง slug `24` และ `math-24`)',
        ],
    },
    {
        version: 'v2.9.15',
        date: '20 ธ.ค. 2569',
        title: 'เปิดสื่อในแท็บใหม่',
        items: ['คงหน้าคลังและตำแหน่งเดิมเมื่อเปิดสื่อ รวมถึงสื่อที่เก็บคะแนน'],
    },
    {
        version: 'v2.9.14',
        date: '18 ธ.ค. 2569',
        title: 'ปกภาพประกอบสำหรับคลังการเรียนรู้',
        items: [
            'ปรับปก 68 ภาพให้เห็นกิจกรรมของแต่ละบทเรียน พร้อมชื่อเรื่องขนาดใหญ่สำหรับมุมมองกริด',
        ],
    },
    {
        version: 'v2.9.13',
        date: '18 ธ.ค. 2569',
        title: 'Math Runner ผจญภัย 6 ดินแดน',
        items: [
            'เพิ่มฉากเคลื่อนไหว 6 ธีม ตัวละครคู่แข่ง และเสียงดนตรีตามคอมโบ',
            'เพิ่มตัวอย่างฝึกเลือกคำตอบ สรุปความแม่นยำ คอมโบสูงสุด และโจทย์ที่ควรทบทวนหลังเล่นคนเดียว',
        ],
    },
    {
        version: 'v2.9.12',
        date: '18 ธ.ค. 2569',
        title: 'ปรับระบบเปลี่ยนโจทย์เป็นแบบสุ่มจริงครบ 6 สื่อ ป.4 พร้อมเพิ่ม 4 แนวโจทย์ใหม่เรื่องเวลา ป.4 รวม 350 ข้อ',
        items: [
            'ปรับปรุง `time-p4-media.html` เพิ่มแนวโจทย์ใหม่ 4 หมวด หมวดละ 50 ข้อ (`⚖️ เปรียบเทียบเวลา`, `🕰️ อ่านนาฬิกา 24 ชม.` พร้อมภาพหน้าปัดนาฬิกา SVG, `📅 ปฏิทิน & วันเดือนปี`, และ `🧩 โจทย์ 2 ขั้นตอน`) รวมคลังโจทย์เรื่องเวลาทั้งสิ้น 350 ข้อ (7 หมวด × 50 ข้อ)',
            'เปลี่ยนระบบเลือกโจทย์เมื่อกด `🎲 เปลี่ยนโจทย์` และ `ข้อถัดไป` ใน `time-p4-media.html`, `add-sub-p4-media.html`, `large-numbers-p4-media.html`, `angle-media.html`, `sentence-composition-p4-media.html` และ `thai-word-types-media.html` เป็นการสุ่มจริงจากข้อที่ยังไม่เคยตอบได้คะแนน (ไม่สุ่มซ้ำข้อปัจจุบันติดกัน)',
        ],
    },
    {
        version: 'v2.9.11',
        date: '18 ธ.ค. 2569',
        title: 'ขยายระบบตอบหน้าชั้น 8 คนไปยัง 7 สื่อ ป.4 + สร้างสื่อภาษาไทยคำศัพท์·ไวพจน์·ความหมาย เพิ่มคลัง 50 ข้อ/หมวด และปุ่มวางทุกคน/กรองข้อซ้ำ',
        items: [
            'อัปเกรด `classroom-board-quiz.js`/`.css` เพิ่มแถบ `⚡ วางทุกคนในข้อเดียวกัน: [ก][ข][ค][ง]`, ปุ่มลบออกรายคน (`×`) และลบทั้งหมด (`🗑️ ลบออกทั้งหมด`), ระบบ `completedQuestionIds` ซ่อนข้อที่เด็กตอบได้คะแนนแล้วไม่ให้วนซ้ำ (คืนข้อได้เมื่อกด Undo และมีปุ่มเริ่มรอบ 50 ข้อใหม่), และขยายฟอนต์คำตอบสีเข้มใหญ่หนาโดยคงโครงสร้างการ์ดเดิม',
            'สร้างสื่อใหม่ `public/games/thai/thai-vocab-meaning-p4-media.html` (คำศัพท์ ไวพจน์ และความหมาย ป.4 ดึงจาก `thai-vocab-hub/data.js` 200 ข้อ / 4 หมวด พร้อมปก 16:9 และเผยแพร่ขึ้น Supabase ใน migration `619`)',
            'ขยายคลังโจทย์หมวดละ 50 ข้อและเชื่อมโหมดตอบหน้าชั้น (วาง `#cbqMount` ใต้ ก ข ค ง) ใน `time-p4-media.html`, `add-sub-p4-media.html`, `large-numbers-p4-media.html`, `angle-media.html`, `sentence-composition-p4-media.html`, และ `thai-word-types-media.html` พร้อมตัวกรองครบทั้ง 7 สื่อในแท็บ `คะแนนเก็บตอบหน้าชั้น`',
        ],
    },
    {
        version: 'v2.9.10',
        date: '18 ธ.ค. 2569',
        title: 'เพิ่มโหมดตอบคำถามหน้าชั้นเรียนแบบลากรูปนักเรียน 8 คน (+1/-1) พร้อมเช็คชื่อคนขาดเรียน ลีดเดอร์บอร์ด Podium และแท็บคะแนนเก็บใน Portal ครู',
        items: [
            'สร้างตารางและ RPC แยกเฉพาะระบบใน `supabase/migrations/618_classroom_board_quiz_scores.sql` (`classroom_board_quiz_scores`, `classroom_board_quiz_logs`, `record_classroom_board_quiz_round`, `undo_classroom_board_quiz_round`, `get_classroom_board_quiz_leaderboard`, `reset_classroom_board_quiz_scores`) รองรับคะแนนติดลบ (`+1`/`-1`) แบบ atomic, ป้องกันบันทึกซ้ำด้วย `round_id`, ย้อนกลับรอบล่าสุดได้ และไม่ปะปนกับคะแนน ปพ.5 หรือคะแนนความประพฤติ',
            'สร้างเอนจินกลาง `public/games/classroom-board-quiz.js` + `classroom-board-quiz.css` และเชื่อมในสื่อ `public/games/math/time-p4-media.html` โหมดตอบหน้าชั้น ป.4: ดึงรายชื่อพร้อมรูปนักเรียน 8 คน, ปุ่มเช็คชื่อมาเรียน/ขาดเรียน (นักเรียนที่ขาดจะไม่ถูกนับและไม่โดนหักคะแนน), ลากรูปหรือแตะเพื่อวางในตัวเลือกจนครบทุกคนที่เข้าเรียนแล้วกดเฉลย +1/-1 พร้อมปุ่มย้อนกลับและหน้าต่างลีดเดอร์บอร์ด Top 3 Podium + โหมดฉายเต็มจอ',
            'เพิ่ม `src/services/classroom-board-quiz.service.ts` และหน้าแสดงผล `src/components/admin/scores/ClassroomBoardQuizPanel.tsx` ในแท็บที่ 3 "คะแนนเก็บตอบหน้าชั้น" ของ `src/pages/teacher/TeacherScores.tsx` พร้อม KPI 4 ช่อง, Top 3 Podium, ตารางคะแนนสะสมพร้อมแถบความแม่นยำและสตรีค (`<PersonAvatar>` ครบทุกจุด), ประวัติการตอบล่าสุด, ส่งออก CSV (UTF-8 BOM) และปุ่มรีเซ็ตคะแนนพร้อมกล่องยืนยัน',
        ],
    },
    {
        version: 'v2.9.9',
        date: '17 ธ.ค. 2569',
        title: 'เพิ่มใบงานตารางคณิตศาสตร์ไขว้ ป.1–ป.6 พร้อมเอนจินสุ่มโจทย์ เฉลยทีละขั้น โหมดเล่นบนจอ และบันทึกชุดย้อนหลัง',
        items: [
            'สร้างเอนจินสุ่มตารางคณิตศาสตร์ไขว้ `public/games/math/cross-math-engine.js` รองรับ 4 โครงสร้างเชื่อมโยง (`5×5`, `7×7`, `9×9`, และ `11×11` สี่วง 20 สมการ) แบ่งระดับประถม ป.1–ป.6 หารลงตัวทุกสมการ ไม่มีโจทย์ซ้ำซาก (`×1`, `÷1`, `+0`, `−0`) และรับประกันคำตอบเดียวด้วยตัวเฉลยตรรกะทีละขั้นพร้อมคำอธิบายภาษาไทย (ผ่าน 500-seed unit test ใน `tests/cross-math-engine.test.mjs`)',
            'สร้างหน้าใบงาน A4 `public/games/math/cross-math-worksheet.html` พร้อมระบบเฉลยทีละขั้น (`◀`/`▶`/ทั้งหมด + แถบคำอธิบายคิดตรง/คิดย้อนกลับโดยไม่เลื่อนขนาด A4), โหมดเล่นเติมคำตอบบนหน้าจอ (`💡 ใบ้ขั้นถัดไป` แบบไม่สปอยล์ · `✓ ตรวจคำตอบ` · `↺ ล้างที่พิมพ์` แยกจาก `@media print` 100%), บันทึกชุดใบงานดูย้อนหลัง (`math/cross-math`), รันเลขข้อต่อเนื่อง, ชุด A–B–C และชุดเล่มปก+เฉลยครู',
            'สร้างภาพปก 16:9 (`cross-math-cover.svg`/`cross-math-cover.png`), ลงทะเบียน `WORKSHEET_KEY_PATHS` ใน `src/services/worksheet-sets.service.ts`, เพิ่ม migration `617_publish_cross_math_worksheet.sql` และตรวจ Playwright จริงด้วย `scripts/verify-cross-math-worksheet.mjs` + `scripts/verify-all-worksheets-numbering.mjs` ครบทั้งคลัง 148 ใบงาน',
        ],
    },
    {
        version: 'v2.9.8',
        date: '17 ธ.ค. 2569',
        title: 'แก้ไขระบบนับพยางค์ภาษาไทยและเติมคำอ่านคั่นขีดครบคลังคำศัพท์ ป.4–ป.6 (thai-vocab-hub)',
        items: [
            'ปรับปรุง `countThaiSyllablesFallback` ใน `public/games/thai/thai-vocab-hub/vocab-sheet-100.js` ให้จัดการตัวการันต์หลังสระนำ (`ไมค์ตั้งโต๊ะ`), `รร` กลางคำ/ท้ายคำ (`บทบรรยายโวหาร`), ว แหวนลดรูป (`งานบวงสรวง`), สระเอือหลังอักษรควบ, ควบไม่แท้ `สร`/`ทร` และสระอิ/อุไม่ออกเสียงท้ายคำ (`ภูมิ`, `ธาตุ`, `อุปสงค์อุปทาน`) ได้แม่นยำขึ้น พร้อมแก้ `formatWordHtml` ไม่ให้เกิดกลุ่มอักษรแตกเมื่อมีเครื่องหมายวรรณยุกต์/พินทุ',
            'แก้ไขคำอ่านที่มีข้อผิดพลาดและเติมคำอ่านคั่น `-` สำหรับคำหลายพยางค์ใน `lesson.json`, `idioms.json`, `reduplication.json` และ `antonyms.json` แล้ว build `public/games/thai/thai-vocab-hub/data.js` ใหม่ครบทั้งคลัง (7,060 คำ)',
            'เพิ่มชุดทดสอบ regression สำหรับคำนับพยางค์ผิดและตรวจความถูกต้องทั้งคลังใน `scripts/test-thai-vocab-100-sheet.mjs`',
        ],
    },
    {
        version: 'v2.9.7',
        date: '17 ธ.ค. 2569',
        title: 'ขยายระบบรันเลขข้อต่อเนื่อง ป้ายเลขหน้า .page-badge และกัน footer/แถบมือถือล้นขอบครบทั้ง 147 ใบงาน',
        items: [
            'พัฒนาระบบกลางใน `worksheet-modes.js`, `worksheet-modes.css`, `worksheet-topic.js/css`, `worksheet-runtime.js`, `worksheet-sets.js` และ `color-fill-pack.css` ให้ทุกใบงานทั้ง 147 ไฟล์รันเลขข้อต่อเนื่องข้ามหน้าอัตโนมัติ (`1–100`) พร้อมป้าย `.page-badge` (`หน้า X / Y`), ตัวเลือก `#selNumbering` (บันทึก-คืนค่าตามชุด) และขยาย pill `.q-num` สำหรับเลข 2–3 หลักโดยอัตโนมัติ (ยังคงเริ่ม 1 ใหม่ในโหมด A–B–C / ชุดแยกนักเรียน และเคารพการรันข้อพิเศษของ `multiplication-worksheet.html`)',
            'แก้ไข `baseRender` fallback สำหรับใบงาน Topic 16+ ไฟล์ที่เคยไม่ประกาศ `window.render`, เพิ่ม wrap บนแถบเครื่องมือ `<= 640px` แก้ `#btnPrint` ล้นจอ `360×800`, เติมระยะซ้ายของ `.q-prompt` ใน `fraction-pieces-worksheet.html`, และแก้ syntax error (`choices` ปิด `]` หาย) ใน `thai/script-hub-worksheet.html`',
            'เพิ่มสคริปต์ทดสอบ Playwright ทั้งคลัง `scripts/verify-all-worksheets-numbering.mjs` ตรวจครบ 147 / 147 ใบงานบน `screen`, A4 `print`, เลขข้อ 1–100, โหมด A–B–C และ responsive 360/1280',
        ],
    },
    {
        version: 'v2.9.6',
        date: '17 ธ.ค. 2569',
        title: 'ใบงานการคูณแนวตั้งรันเลขข้อต่อเนื่องข้ามหน้า แสดงป้ายเลขหน้าชัดเจน แก้ footer ล้นขอบ และแก้ชุดบันทึกเก่า',
        items: [
            'เพิ่มระบบรันเลขข้อต่อเนื่องข้ามแผ่นอัตโนมัติใน `multiplication-worksheet.html` (เช่น 2 หน้า × 8 ข้อ เป็นข้อ 1–16, 3 หน้า × 6 ข้อ เป็นข้อ 1–18 รวมถึงกรอบข้อของโหมดถอดรหัสลับและ Pixel Art) โดยยังคงเริ่มข้อ 1 ใหม่เฉพาะชุดแยกนักเรียน/A-B-C และเพิ่มตัวเลือกควบคุม `#selNumbering` (อัตโนมัติ / ต่อเนื่องเสมอ / เริ่มข้อ 1 ทุกหน้า)',
            'เพิ่มป้ายบอกเลขหน้า `หน้า X / Y` มุมขวาบนของหัวใบงานคู่กับแถบด้านล่าง พร้อมปรับขนาดแถวตารางคูณ 8 ข้อ/หน้าและล็อก `flex-shrink: 0` ให้ footer และแถบผู้ปกครองแสดงครบไม่โดนตัดขอบทั้งบนหน้าจอและกระดาษพิมพ์ A4',
            'เพิ่มตัวแปลง backward-compatible (`LEGACY_STRATEGY_MAP`: `random` → `mix_within`) และ `setSelectSafely()` ป้องกัน dropdown รูปแบบจัดหลายหน้าแสดงเป็นช่องขาวว่างเมื่อโหลดชุดที่บันทึกไว้ก่อน v2.9.4 พร้อมอัปเดต `worksheet-sets.js` ให้ปุ่มพิมพ์ซิงก์ชื่อชุดและจำนวนหน้าล่าสุดทันที',
        ],
    },
    {
        version: 'v2.9.5',
        date: '15 ธ.ค. 2569',
        title: 'เพิ่มสื่อเรื่องสั้นความรู้จากคำศัพท์ ป.4 (≤ 5 บรรทัด) ในคลังคำศัพท์ภาษาไทยและใบงานพิมพ์ A4 คู่กัน',
        items: [
            'สร้างสตูดิโออ่านเรื่องสั้น `ThaiStoryReader` (`public/games/thai/thai-vocab-hub/story-reader.js`, `story-reader.css`, `data/story-articles.json`) ร้อยคำศัพท์ ป.4 ที่อนุมัติแล้วจากคลัง 16 หมวดเป็นบทความสั้นความรู้ 20 เรื่อง ความยาวไม่เกิน 5 บรรทัด ครอบคลุมสาระวิทย์ สิ่งแวดล้อม สุขภาพ พลเมืองดิจิทัล ประวัติศาสตร์ และหลักภาษาไทย',
            'รองรับการกดคำศัพท์ไฮไลต์ในเรื่องเพื่อดูคำอ่าน/ความหมาย/ฟังเสียง/ปักหมุดเข้าตะกร้าคำครู โหมดฟังเสียงอ่านทั้งเรื่อง (ปกติ/ช้า/หยุด ปลอดภัยตามกฎ user-gesture) กรอบ “ความรู้ที่ได้จากเรื่องนี้” และโหมดฝึกผสมคำ + ตรวจความรู้ ป.4',
            'เพิ่มใบงานพิมพ์คู่ `public/games/thai/vocab-story-p4-worksheet.html` (1 หรือ 2 เรื่อง/หน้า A4, QR ออฟไลน์, `freshOpenSeed`, เฉลยทีละข้อ, `WORKSHEET_KEY_PATHS` ใน `worksheet-sets.service.ts` และ `scripts/verify-thai-story-reader.mjs` ตรวจ Playwright LINE COUNT ≤ 5 จริงทุกเรื่อง)',
        ],
    },
    {
        version: 'v2.9.4',
        date: '15 ธ.ค. 2569',
        title: 'อัปเกรดใบงานการคูณแนวตั้ง — แยกโหมดจำนวนนับล้วน/ทศนิยม และเพิ่มแผงปรับแต่งโจทย์ละเอียดครบทุกมิติ',
        items: [
            'แก้สาเหตุทศนิยมปนมาเองโดยไม่ได้เลือกใน `public/games/math/multiplication-worksheet.html`: แยก `#selContentScope` (`คูณจำนวนนับเท่านั้น` เป็นค่าเริ่มต้นทุกชั้น ป.4–ป.6, `ทศนิยมเท่านั้น`, และ `ผสมจำนวนนับ+ทศนิยม`) พร้อมแก้ bug `onchange` ถูกทับจนเมนูความยากค้าง ป.4 เมื่อสลับชั้น',
            'เพิ่มแผง “ตั้งค่าโจทย์ละเอียด” (`#customPanel`) ให้เลือกคู่หลัก `1×1` ถึง `5×3`/`4×4` หรือกำหนดช่วงหลักอิสระ, ติ๊กผสมคู่หลัก/ทศนิยมพร้อมสัดส่วน, ผสมโจทย์เติมเลขที่หายไปในตารางและหาตัวไม่ทราบค่า `□`, คุมเงื่อนไขเลข `0`/การทด, ปรับเปิด-ปิดช่องทด `ท`·ชื่อหลัก·`0` คั่นหลัก, เลือก `5/6/8 ข้อ/หน้า` พร้อมแก้ตำแหน่งจุดทศนิยม `.` ในตารางตั้งคูณและปรับขนาด A4 สำหรับตัวคูณ 3–4 หลัก',
            'ยกระดับสู่ QR ออฟไลน์ (`KampaiQR`), `freshOpenSeed`, deterministic RNG, `WORKSHEET_KEY_PATHS` ใน `worksheet-sets.service.ts` และสคริปต์ตรวจ Playwright `scripts/verify-multiplication-worksheet.mjs`',
        ],
    },
    {
        version: 'v2.9.3',
        date: '14 ธ.ค. 2569',
        title: 'อัปเกรดสื่อการสอนการแต่งประโยค ป.4 เป็นภาพประกอบไม่ซ้ำครบ 20 ภาพ (1 ข้อต่อ 1 ภาพ)',
        items: [
            'เพิ่มภาพการ์ตูนเด็กไทย 16:9 สไตล์เดียวกันไม่ซ้ำอีก 15 ภาพ (`scene-06-pencil.webp` ถึง `scene-20-school-building.webp`) รวมกับ 5 ภาพเดิมเป็น 20 ภาพเฉพาะข้อครบทุกตัวอย่าง',
            'ปรับปรุง `data.js` ให้ประโยค คำอธิบาย ตัวเลือกขยายกรรม และพิกัดลูกศรชี้ `(tx, ty, lx, ly)` ตรงกับตัวละครและวัตถุจริงในแต่ละภาพครบ 20 ข้อ',
        ],
    },
    {
        version: 'v2.9.2',
        date: '14 ธ.ค. 2569',
        title: 'ขยายสื่อการสอนการแต่งประโยค ป.4 เป็น 20 ข้อ 4 มิติ พร้อมป้ายลูกศรชี้จุดบนภาพและโหมดฝึก 3 รูปแบบ',
        items: [
            'สร้างคลังข้อมูล 20 ประโยค 4 มิติ (`public/games/thai/sentence-composition-p4-media/data.js`) ครอบคลุมแบบสั้น-พื้นฐาน, ขยายลักษณะ/สี/วัสดุ, บอกจำนวน/ลักษณนาม และแบบยาวพร้อมพิกัดชี้จุดจริงบนภาพ',
            'เพิ่ม Interactive SVG + HTML Callout Pointer Overlay ใน `sentence-composition-p4-media.html` ชี้จุดบนภาพซิงก์ตามขั้นขึ้นจอทีละจุด (ประธาน → กริยา → กรรม → ขยายกรรม) เปิด/ปิดป้ายได้ พร้อมเพิ่มโหมดฝึกที่ 3 "สังเกตภาพเลือกขยายกรรม"',
        ],
    },
    {
        version: 'v2.9.1',
        date: '14 ธ.ค. 2569',
        title: 'เพิ่มสื่อการสอน ป.4 การแต่งประโยค (ประธาน + กริยา + กรรม + ขยายกรรม) แบบขึ้นจอทีละจุด',
        items: [
            'สร้างสื่อการสอน `/games/thai/sentence-composition-p4-media.html` พร้อมภาพประกอบสถานการณ์จริง 5 ชุด, ระบบขึ้นจอทีละจุด (ประธาน → กริยา → กรรม → ขยายกรรม → ประโยคสมบูรณ์), แถบเปรียบเทียบขยายกรรม, เสียงอ่านไทย และโหมดฝึกแยกหน้าที่คำ–ต่อบล็อก 4 ส่วน',
            'สร้างและรัน Migration 612 (`612_publish_sentence_composition_p4_media.sql`) เผยแพร่ขึ้นคลังสื่อหมวด media พร้อมปักหมุดและเชื่อมตัวชี้วัด ท 4.1 ป.4/4, ท 4.1 ป.4/2, ท 2.1 ป.4/2',
        ],
    },
    {
        version: 'v2.9.0',
        date: '11 ธ.ค. 2569',
        title: 'ยกระดับระบบ 3 ธนาคาร Phase 1: Design Tokens กลาง, ความปลอดภัยข้อมูล, ความแม่นยำ RPC และ UX มือถือ 360×800',
        items: [
            'โครงสร้างกลางและฐานข้อมูล (Migration 615): เพิ่ม RPC get_savings_custodian_reconciliation (รวมยอดครู+ผู้บริหารไม่ติดเพดาน 1,000 แถว), ขยาย get_parent_savings_history / get_savings_history ให้คืน recorded_by_photo_url, เพิ่ม cancel_classroom_privilege_redemption (ยกเลิกคูปอง+คืนแต้ม+คืนสต็อกแบบ atomic), และเพิ่ม get_student_virtue_profile / get_top_heroes_enriched เป็นแหล่งความจริงเดียว (ลด N+1 40 คิวรีหน้าแรกเหลือ 1 คิวรี)',
            'ระบบสี 3 ธนาคาร Light-Only & Shared Primitives (@/components/bank): ลงทะเบียน CSS variables --bank-virtue (Deep Navy), --bank-waste (Forest Green), --bank-savings (Warm Gold-Bronze) ใน src/index.css และ tailwind.config.ts, ลบ dead .dark block และไฟล์ค้าง bank.css/BankDashboard/BankWidget/bank-dashboard.service.ts, สร้าง BankKpiStrip, BankFilterBar, BankTabBar, BankWalletPill พร้อมจัดกลุ่มเมนู 3 ธนาคารใน AdminLayout, ปรับลิงก์/วิดเจ็ตหน้าแรก, เพิ่ม /virtue-bank และ /waste-bank/rewards ใน menuDefaults/registry และเพิ่มทางลัดธนาคารความดีใน teacher-menu.ts',
            'ธนาคารพอเพียง & ScanRecorder: ปิดช่องโหว่ความเป็นส่วนตัวหน้าสาธารณะ /savings-bank โดยถอด KidStudentPicker คงเฉพาะการค้นหาด้วยรหัสนักเรียน (Leaderboard แสดงเฉพาะจำนวนครั้งฝาก+ระดับนักออม), อัปเกรด TeacherSummaryTab สู่ React Query + ยอดเงินสดในความดูแลสุทธิ, เพิ่ม lockForNonAdmin ใน ClassroomBatchDepositTab, แก้ ClassroomProjectorView ให้ใช้จำนวนครั้งฝากจริงและปิดเสียงอัตโนมัติ, แปลง SavingsGoalDialog เป็น RHF+Zod, เพิ่มปุ่มบวกยอดด่วน+แก้ไขรายการ (update_savings_transaction)+PersonAvatar ในประวัติ, และปรับ ScanRecorder โหมดขยะเป็นปุ่มเลือกประเภทแบบแตะเร็ว',
            'ธนาคารความดี (Virtue Bank): เชื่อม getHeroProfile กับ get_student_virtue_profile ตัดโบนัสเข้าเรียนเทียม +50 และ RLS drift, แยกแสดงรายการแลกรางวัล/คูปองออกจากพฤติกรรมหักคะแนน, เชื่อมการยกเลิกคูปองกับ RPC อัตโนมัติ, ลบการเรียก supabase.from() ตรงใน ParentChildView, ใส่ PersonAvatar ใน dropdown พิมพ์เกียรติบัตร/พาสปอร์ต, และปรับพาเลตต์ 5 มิติคุณธรรมปลอดสีม่วง/ชมพู',
            'ธนาคารขยะ & ระบบแลกรางวัล: แก้ EcoLuckyWheelDialog ให้ปลดล็อกหลังบันทึกสำเร็จพร้อม transaction_id จริง, แทนที่ window.prompt() ใน ClaimQRScanner ด้วย shadcn Dialog, แยกสี Dual Wallet ชัดเจน (ขยะ=Forest Green, ความดี=Deep Navy) พร้อมถอด totalRewardCost และนำ RewardRedemptionBreakdown มาใช้ใน WasteBankParentView, ย้าย realtime channel ของ WasteBankStats เข้า service + ดึงข้อมูลแบบแบ่งหน้า, แทนที่ <img> ครูด้วย PersonAvatar, และปรับการ์ดรองรับจอ 360×800 ครบทุกหน้า',
        ],
    },
    {
        version: 'v2.8.59',
        date: '9 ธ.ค. 2569',
        title: 'คืนสิทธิ์ครูเข้าถึงหน้าธนาคารความดี สแกนด่วน และเมนูงานครูในระบบหลังบ้าน',
        items: [
            'แก้ไข AdminDashboard.tsx ที่นำ PermissionGuard ไปครอบ 19 route งานครูพื้นฐาน (conduct, scan, attendance, scores, egg-farm, papor ฯลฯ) จนทำให้บัญชีครูที่มีสิทธิ์ระบบหลังบ้านถูกเด้งกลับ /admin/dashboard โดยยังคง PermissionGuard ไว้สำหรับเมนู adminOnly ทั้งหมด (รวมถึง second-brain)',
            'อัปเดตสิทธิ์ cmd-k adm-conduct ใน registry.ts ให้ครอบคลุม role teacher และขยายชุดทดสอบ scripts/test-teacher-conduct-access.mjs ให้ตรวจเส้นทางจริงของ AdminDashboard ทั้งจอ 360×800 และ 1280×720',
        ],
    },
    {
        version: 'v2.8.58',
        date: '8 ธ.ค. 2569',
        title: 'ธนาคารพอเพียง: แสดงยอดเงินฝากรายครูผู้รับฝากทุกจุดและชุดทดสอบลิมิตการถอน 3 กรณี',
        items: [
            'เพิ่มคอมโพเนนต์ SavingsCustodianList และ SavingsCustodianChips + ตัวช่วย buildSavingsCustodySummary และ Migration 614 (get_parent_savings_custody, get_school_savings_custody, get_student_savings_custody_by_code) เพื่อแสดง "เงินฝากของเด็กอยู่กับครูคนไหนบ้าง" ใน StudentSummaryTab, StudentStatementDialog, StudentPassbookDialog (ทั้งพรีวิว/พิมพ์ A4/CSV), SavingsBankParentView และ DigitalPassbook (/savings-bank)',
            'เพิ่มสคริปต์ทดสอบอัตโนมัติ scripts/test-savings-custodian-limit.mjs (pnpm test:savings-custodian) พิสูจน์สถานการณ์จริง: ฝากครู A 100 ฿ → ถอนครู A 60 ฿ (สำเร็จ เหลือ 40 ฿) → ถอนครู B 10 ฿ (ถูกปฏิเสธ INSUFFICIENT_CUSTODIAN_BALANCE) → ถอนครู A 50 ฿ (ถูกปฏิเสธ)',
        ],
    },
    {
        version: 'v2.8.57',
        date: '8 ธ.ค. 2569',
        title: 'ธนาคารพอเพียง: การ์ดสรุปยอดบัญชีก่อนฝาก-ถอน และลิมิตการถอนแยกตามครูผู้รับฝาก',
        items: [
            'สร้างคอมโพเนนต์ SavingsAccountPreviewCard แสดงยอดฝากรวม ยอดถอนรวม ยอดคงเหลือรวม และยอดคงเหลือแยกตามครูผู้รับฝากแต่ละคนทันทีที่เลือกนักเรียนทั้งใน SavingsBankManagement และ ScanRecorder',
            'บังคับกติกาถอนเงินได้เฉพาะยอดที่นักเรียนฝากไว้กับครูผู้ทำรายการคนนั้นทั้งฝั่งหน้าบ้านและ PostgreSQL RPC (Migration 613: get_student_savings_custody, record_savings_transaction, update_savings_transaction, delete_savings_transaction) พร้อมล็อก RecorderSelect สำหรับบัญชีครูทั่วไป และเพิ่มคอลัมน์เงินสดในความดูแลใน TeacherSummaryTab',
        ],
    },
    {
        version: 'v2.8.56',
        date: '8 ธ.ค. 2569',
        title: 'แยกแสดงราคารวมและยอดคงเหลือหลังแลกของรางวัลระหว่างแต้มขยะกับคะแนนความดี',
        items: [
            'สร้างคอมโพเนนต์กลาง RewardRedemptionBreakdown.tsx แยกแสดงยอดหักและยอดคงเหลือ (ก่อนแลก → หลังแลก) ของแต้มธนาคารขยะและคะแนนความดีพร้อมแลกออกจากกัน ไม่นำมาบวกรวมกัน',
            'อัปเดตหน้าต่างยืนยันการแลกรางวัลใน RewardClaimDialog.tsx, AdminDirectRedeemDialog.tsx และ WasteBankParentView.tsx ให้แสดงยอดแยกตามกระเป๋าตรงกันทุกจุด',
        ],
    },
    {
        version: 'v2.8.55',
        date: '8 ธ.ค. 2569',
        title: 'Security Hardening, 3-Bank Consistency, Frontend DESIGN.md & Performance Cleanup',
        items: [
            'Frontend & DESIGN.md: แก้ไข export ที่ซ้ำใน TeacherDashboard, เปิดสิทธิ์ครูเข้า `/teacher/exam`, lazy-load NotFound, เพิ่มเอกสารใน CommandPalette, ปรับ ContactSection เป็น React Hook Form + Zod, ย้าย Staff/UserRolesManagement/TeacherDashboard เข้า service layer, ลบ `dark:` และสี hardcode, ใช้ `<PersonAvatar>` พร้อม `photo_url` และเพิ่ม `aria-label`/responsive บนมือถือ 360×800',
            'Security & 3-Bank Consistency: ปรับปรุง RLS/RPC (Migration 612), ซิงค์ยอดเงินออม/แต้มขยะ/คะแนนความดี, แยกตัวช่วย OOXML และปรับลด bundle หน้าแรก',
        ],
    },
    {
        version: 'v2.8.54',
        date: '4 ธ.ค. 2569',
        title: 'เผยแพร่และปักหมุดใบงานแต่งเรื่องจากคำบังคับและคัดลายมือบนคลังใบงาน',
        items: [
            'สร้างหน้าใบงานแบบเปิดตรง `/games/thai/thai-story-writing-worksheet.html` รองรับธีมคำบังคับ 6 ธีม + คลังคำศัพท์, ปรับ 8/10/12 คำ, เส้นแบ่งครึ่งบรรทัด, นับพยางค์, สีตัวสะกด และบันทึก/โหลดชุดใบงาน',
            'สร้างและรัน Migration 611 (`611_publish_thai_story_writing_worksheet.sql`) เผยแพร่ขึ้นคลังใบงาน พร้อมปักหมุด (`library_pinned = true`, `library_pin_order = 5`, `homepage_featured = true`) และเชื่อมตัวชี้วัด ท 2.1 ป.4/1, ป.4/2, ป.4/7 และ ท 4.1 ป.4/1',
        ],
    },
    {
        version: 'v2.8.53',
        date: '4 ธ.ค. 2569',
        title: 'Thai Vocab Hub: เพิ่มใบงาน A4 คัดลายมือและแต่ง 1 เรื่องจากคำบังคับ (8–12 คำเกี่ยวเนื่องกัน + เส้นประครึ่งบรรทัด)',
        description:
            'เพิ่มรูปแบบใบงานใหม่ในระบบพิมพ์ใบงาน A4 ของคลังคำศัพท์ภาษาไทย (sentence-sheet.js) แบ่งหน้า A4 แนวตั้งเป็น 2 ส่วน: ส่วนที่ 1 คำบังคับ 8–12 คำ (เลือกสุ่มตาม 6 ธีมเนื้อเรื่องเกี่ยวเนื่องกันเพื่อไม่ให้คำต่างบริบทปนกัน หรือเลือกจากหมวดเดียว/คำที่ครูปักหมุด/พิมพ์เอง) และส่วนที่ 2 ช่องชื่อเรื่องพร้อมบรรทัดว่างต่อเนื่องที่มีเส้นประแบ่งครึ่งบรรทัดสำหรับคัดลายมือและแต่งเป็น 1 เรื่อง',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Thai Vocab Hub',
            'Story Writing A4',
            'Handwriting Midline',
            'Coherent Themes',
            'Worksheet',
        ],
        badge: 'bg-primary',
        items: [
            '2-Part Story & Handwriting A4 Layout (sentence-sheet.js): ส่วนบนแสดงคำบังคับพร้อมช่องติ๊ก ☐ และส่วนล่างเป็นช่องชื่อเรื่อง + บรรทัดว่างต่อเนื่อง 15 หรือ 12 บรรทัดพร้อมเส้นประแบ่งครึ่งบรรทัด พอดี 1 หน้า A4 แนวตั้ง พร้อมช่องชื่อนักเรียนและแนวทางตรวจสำหรับครู',
            '6 Coherent Story Themes (STORY_THEMES): คัดคำศัพท์ ป.4–ป.6 ที่สอดคล้องกัน (โรงเรียน, ธรรมชาติ, ครอบครัว, ผจญภัยสัตว์, คุณธรรม, ชุมชนประเพณี) แยกคำราชาศัพท์และคำยืมไม่ให้ปนกัน พร้อมปุ่มสุ่มชุดใหม่ เปลี่ยนธีม ปรับจำนวนคำ 8/10/12 และเปิด/ปิดเลขพยางค์หรือสีตัวสะกดได้สดก่อนพิมพ์',
            'Teacher Pin Basket & Modal Integration: รองรับการสร้างใบงานแต่งเรื่องจากเมนูพิมพ์ใบงาน A4 หรือปุ่ม "✍️ แต่งเรื่อง A4" ในตะกร้าคำครูปักหมุดโดยตรง (ผ่าน Playwright E2E, verify:game:all และ pnpm build)',
        ],
    },
    {
        version: 'v2.8.52',
        date: '2 ธ.ค. 2569',
        title: 'Thai Vocab Hub: คัดกรองและขยายคลังคำศัพท์ 7,060 คำ (แยกหมวดชัด 0 คำซ้ำ) + เขียนตามคำบอกอัจฉริยะ, ตัวกรองพยางค์ & ตะกร้าคำศัพท์ครู',
        description:
            'ยกระดับสื่อการสอนคลังคำศัพท์ภาษาไทย ป.4–ป.6 (/games/thai/thai-vocab-hub) ทั้งด้านคุณภาพข้อมูลคำศัพท์และเครื่องมือห้องเรียน: ล้างคำหลุดหมวดและคำอ่านผิด/placeholder ใน 7 หมวด ขยาย 9 หมวดหลักด้วยคำศัพท์สั้นกระชับใช้งานจริงตามหลักราชบัณฑิตยสภา (รวม 7,060 คำอนุมัติ, 0 คำซ้ำใน 14 หมวดหลัก) พร้อมเพิ่มโหมดเขียนตามคำบอกอัจฉริยะ (Smart Dictation), ตัวกรองจำนวนพยางค์/คำไม่ตรงมาตราในหน้ารายการ และตะกร้าปักหมุดคำศัพท์ครูที่เชื่อมตรงสู่ใบงาน A4 และเขียนตามคำบอก',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Thai Vocab Hub',
            'Vocab Curation',
            'Smart Dictation',
            'Syllable Filter',
            'Teacher Pin Basket',
        ],
        badge: 'bg-primary',
        items: [
            'Strict Vocab Quality Gate & Cleanup: เพิ่ม scripts/audit-thai-vocab-strict.mjs และล้างคำหลุดหมวด/วลียาว/คำอ่านผิดใน royal, leading, blends, difficult, loanwords, p5-focus, idioms พร้อมคงภาพ pilot ราชาศัพท์ 25 คำ และภาพสำนวน 10 เรื่องครบถ้วน',
            'Core Category Expansion & Deduplication: ขยาย 9 หมวดหลัก (misspelled, homophones, classifiers, spelling, synonyms, antonyms, livedead, reduplication, vowel-morph) รวม 7,060 คำ สมดุล ป.4–ป.6 และแยกคำซ้ำข้าม 14 หมวดหลักเหลือ 0 รายการ',
            'Smart Dictation Studio (dictation-trainer.js): โหมดเขียนตามคำบอกอัจฉริยะ รองรับทั้งพิมพ์ตอบบนจอและฉายจอเขียนลงสมุด ปรับความเร็วเสียงพูด 0.75×/0.9×/1.0× มีคำใบ้พยางค์ ตรวจคำพร้อมเน้นสีตัวสะกดไม่ตรงมาตรา และเก็บคำผิดเข้าแถบทบทวนอัตโนมัติ',
            'Topic View Syllable/Irregular Filters & Teacher Pin Basket: กรองคำตามจำนวนพยางค์ (1 / 2 / 3+ พยางค์) หรือเฉพาะคำไม่ตรงมาตรา และปักหมุดคำศัพท์ข้ามหมวด (localStorage) เพื่อสั่งสร้างใบงาน A4 หรือเปิดเขียนตามคำบอกจากชุดคำที่เลือกได้ทันที',
        ],
    },
    {
        version: 'v2.8.51',
        date: '2 ธ.ค. 2569',
        title: 'Thai Vocab Hub (ใบงาน 100 คำ A4): เรียงลำดับ ก–ฮ อัตโนมัติ, นับพยางค์เปิด/ปิดรายคำได้ & เน้นสีเฉพาะตัวสะกดไม่ตรงมาตรา',
        description:
            'อัปเกรดระบบสร้างใบงานคำศัพท์ภาษาไทย 100 คำ (public/games/thai/thai-vocab-hub) ให้รองรับการจัดเรียงคำศัพท์หลังสุ่มตามพจนานุกรมไทย (ก–ฮ), แสดงตัวเลขจำนวนพยางค์ในแต่ละช่องโดยครูคลิกเปิด/ปิดรายคำหรือทั้งแผ่นได้ในหน้าพรีวิว และเน้นสีเฉพาะพยัญชนะตัวสะกดไม่ตรงมาตรา (กก/กด/กน/กบ) เพื่อช่วยนักเรียนสังเกตคำอ่านได้ทันทีพร้อมปุ่มเปิด/ปิด',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Thai Vocab Hub',
            'Worksheet 100',
            'ก–ฮ Sort',
            'Syllable Toggle',
            'Irregular Spelling',
        ],
        badge: 'bg-primary',
        items: [
            'Thai Dictionary ก–ฮ Auto-Sort: หลังสุ่มหรือเฉลี่ยคำศัพท์ 100 คำต่อชุด จัดเรียงคำศัพท์ตามพจนานุกรมไทย (Intl.Collator th) ให้ตรงกันทั้งแผ่นนักเรียนและเฉลยสำหรับครู พร้อมปุ่มสลับเปิด/ปิด',
            'Per-Cell & Global Syllable Count Toggles: คำนวณจำนวนพยางค์ของแต่ละคำและแสดงตัวเลขมุมล่างขวาในช่อง สามารถกดปุ่มเปิด/ปิดทั้งหมด ซ่อนบางคำอัตโนมัติ หรือคลิกเฉพาะช่องคำศัพท์รายคำก่อนพิมพ์/Export PDF',
            'Irregular Final Consonant Character Highlighting: วิเคราะห์และเน้นสีเฉพาะตัวสะกดไม่ตรงมาตรา 4 แม่ (กก/กด/กน/กบ) ด้วย grapheme cluster ที่ไม่ทำให้สระ/วรรณยุกต์แยกหลุด พร้อมปุ่มเปิด/ปิดได้ทั้งในหน้าตั้งค่าและหน้าพรีวิว',
        ],
    },
    {
        version: 'v2.8.50',
        date: '2 ธ.ค. 2569',
        title: 'English Vocab Hub Bingo: เพิ่มระบบเลือกขนาดตาราง (3×3 · 4×4 · 5×5) & ซูมขนาดแสดงภาพ 4 ระดับ (พอดีจอ · กลาง · ใหญ่ · เต็มขอบจอ)',
        description:
            'ต่อยอดโหมดกระดานบิงโกในสื่อคำศัพท์ภาษาอังกฤษ (/play/vocab-hub) ให้ครูเลือกปรับได้ทั้งจำนวนช่องตาราง (3×3 = 9 ช่อง, 4×4 = 16 ช่อง, 5×5 = 25 ช่อง) พร้อมคำนวณแนวเรียงชนะบิงโกและข้อความสถานะอัตโนมัติ และปรับระดับซูมขนาดภาพได้สดระหว่างเล่น 4 ระดับ (📐 พอดีจอเห็นครบทุกแถวไม่ต้องเลื่อน · กลาง · ใหญ่ · 🖥️ เต็มขอบจอ) โดยไม่รีเซ็ตคะแนนหรือช่องที่เปิดแล้ว พร้อมระบบตัดเสียงพูดค้างเมื่อสลับโหมด/สุ่มกระดานใหม่',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Vocab Hub',
            'Grid Size Selector',
            '3x3 / 4x4 / 5x5',
            'Live Zoom',
            'Classroom Bingo',
        ],
        badge: 'bg-primary',
        items: [
            'Dynamic Board Dimensions (3×3 · 4×4 · 5×5): รองรับตาราง 9, 16 และ 25 ช่อง ปรับแนวชนะบิงโก (8/10/12 แนว) ป้ายนับช่อง และข้อความฉลองชัยชนะให้ตรงกันทุกจุดพร้อมจำค่าใน localStorage',
            '4-Level Live Display Zoom: สลับขนาดแสดงภาพ (📐 พอดีจอ · กลาง · ใหญ่ · 🖥️ เต็มขอบจอ) ได้ทันทีระหว่างเล่นโดยไม่เสียแต้มเดิม โหมดพอดีจอคำนวณจากความสูงพื้นที่ว่างจริงให้เห็นครบทุกแถวในหน้าเดียว',
            'Clean Audio Cancellation: ยกเลิกคิวเสียงอ่านโจทย์คณิตศาสตร์ค้างทันทีเมื่อสลับโหมดหรือกดสุ่มกระดานใหม่ตามมาตรฐาน MEDIA.md (ผ่าน Playwright E2E ทุกขนาดจอ, verify:game:all และ pnpm build)',
        ],
    },
    {
        version: 'v2.8.49',
        date: '1 ธ.ค. 2569',
        title: 'English Vocab Hub Bingo 5×5: ขยายกริดจัตุรัสใหญ่เต็มขอบจอคอม 100% & อัปเกรดบิงโกรูปภาพครบทั้ง 28 หมวดคำศัพท์',
        description:
            'ยกระดับกระดานบิงโก 5×5 ในสื่อคำศัพท์ภาษาอังกฤษ (/play/vocab-hub) ให้ขยายเต็มความกว้างขอบจอคอมพิวเตอร์ (≥960px) แบบช่องสี่เหลี่ยมจัตุรัส 1:1 ขนาดใหญ่พิเศษ (~240–368px ต่อช่อง) รูปภาพคำศัพท์ 512×512 เต็มกรอบช่อง 100% โดยไม่ตัดส่วนสำคัญ รองรับการเลื่อนจอแนวตั้งพร้อมแถบ Sticky Control Bar ค้างด้านบนเมื่อเลือกแถวล่าง และอัปเกรดโหมด 🎲 บิงโก 5×5 ในอีก 28 หมวดคำศัพท์ให้แสดงรูปภาพ/แผ่นสี/คำใบ้เต็มช่องพร้อมสับไพ่สุ่มใหม่จริงทุกครั้ง',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Vocab Hub',
            'Classroom Bingo',
            'Full-Width Grid',
            '28 Topics',
            'Teaching Media',
        ],
        badge: 'bg-primary',
        items: [
            'PC Edge-to-Edge Square Grid: ปลดล็อกความกว้างกระดาน 5×5 บนจอคอมให้ชิดขอบซ้าย-ขวา (width 100%) ช่องจัตุรัส 1:1 ใหญ่ ~243px บน 1280×720 และ ~368px บน 1920×1080 พร้อมป้ายหมายเลข #1–#25 แบบ Pill Badge อ่านชัดและรูปเต็มกรอบช่อง 100%',
            'Sticky Action Bar & Scroll Preservation: ตรึงแถบคะแนนทีม ปุ่มเฉลยภาพ/คำศัพท์ และปุ่มยึดช่องไว้ด้านบนของพื้นที่เล่นเสมอแม้เลื่อนลงไปคลิกช่องแถวที่ 4–5 โดยไม่เด้งกลับบนสุดระหว่างกดปุ่ม',
            '28-Topic Visual Bingo & True Shuffle Reset: ขยายบิงโกรูปภาพเต็มช่องไปครบทั้ง 24 หมวดภาพประกอบ (.webp), แผ่นสีเต็มช่องในหมวด Colors และคำใบ้ไทย/ตัวอักษรในหมวด Days·Months·Alphabet พร้อมแก้ปุ่ม 🔄 สุ่มใหม่ ให้สับลำดับการ์ดสุ่มจริงทุกครั้ง',
        ],
    },
    {
        version: 'v2.8.48',
        date: '1 ธ.ค. 2569',
        title: 'Math Survivors v4.0: 7 ท่าโจมตีเฉพาะอาชีพ, สาย Class Mastery แยกขาด, ไอเทมดรอปกลางสนาม, แผนที่ 3 ชั้น & ระบบเสียง 4-Ch',
        description:
            'ยกระดับเกม Math Survivors (/play/math-survivors) บน Godot 4.4.1 สู่ v4.0.0 ให้ทั้ง 7 อาชีพมีท่าโจมตีและแอคชั่นเฉพาะสายไม่ซ้ำกัน (ฟันดาบคลื่นแสง, ยิงธนูพายุ, บอลเวทติดตาม, ปาขวดยาบ่อพิษ/ฮีล, ปืนอาร์ค+เสาเทสลาคู่, กวาดดาบใหญ่ 360°, คลื่นวงแหวนเวลา) พร้อมระบบ Class Mastery 21 โหนดแยกเฉพาะแต่ละอาชีพ, 6 ไอเทมดรอปจากมอนสเตอร์เก็บใช้ทันทีกลางสนาม, แผนที่ TileMapLayer 3 ชั้นพร้อมลานกลาง/ถนน/บ่อน้ำ/แสงคบไฟนุ่มนวล และระบบเสียง 5 บัส (BGM 4 แชนเนลแยกธีม + Crossfade/Ducking + 32 SFX การชนและอาวุธ)',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Godot 4.4',
            'Math Survivors',
            'Class Mastery',
            'Field Loot',
            'TileMap & Audio',
        ],
        badge: 'bg-primary',
        items: [
            '7 ท่าโจมตีเฉพาะอาชีพ & 21 โหนด Class Mastery แยกสาย: อัศวินฟันดาบคลื่นแสง+ปัดกระสุนบอส, พรานยิงธนูพายุ+คริติคอล, จอมเวทบอลเวทติดตามแตกดาว, หมอยาปาขวดยาสร้างบ่อพิษ/ฮีลทีม, นักประดิษฐ์ปืนอาร์ค+เสาเทสลาคู่, นักรบคลั่งกวาดดาบยักษ์ 360°+คลื่นเพลิง และปราชญ์กาลเวลาคลื่นเวลาระเบิดซ้ำ',
            '6 ไอเทมดรอปกลางสนาม (ไม่ต้องรอ Level Up): 🍖 ยาฮีล +25 HP, 🧲 แม่เหล็กดูดเพชรทั้งจอ, 💣 ระเบิดสมการล้างฝูง, ⚡ โอเวอร์ไดรฟ์ (+40% ไว/+30% แรง), 🛡️ เกราะอมตะ Aegis และ 🔮 ผลึกมาสเตอรี่อัปขั้นทันทีกลางสนาม (บอสดรอป 100%)',
            'แผนที่ 3-Layer TileMap & ระบบเสียง 4-Channel: สร้าง TileSet 12×3 ลายใหม่ไร้จุดคล้ายไอเทม + แสงคบไฟ radial glow, เพลง BGM 4 แชนเนล 4 ธีม + Crossfade/Ducking + SFX ครบ 32 เสียง (ผ่าน Godot Tests 121/121, Bus Audit 0 error, Playwright WebGL, verify:game:all, pnpm build และ game_docs v4.0.0)',
        ],
    },
    {
        version: 'v2.8.47',
        date: '1 ธ.ค. 2569',
        title: 'คณิตศาสตร์ ป.4 Wave 5 (ปิดครบ 22/22 ตัวชี้วัด!): คู่สื่อ–ใบงานเวลาและเส้นเวลา + แผนภูมิแท่ง (ย่นระยะ) และตารางสองทาง (ค 2.1 ป.4/1, ค 3.1 ป.4/1)',
        description:
            'ปิดคลังคู่สื่อการสอนโต้ตอบและใบงานพิมพ์ A4 คณิตศาสตร์ ป.4 ระดับ Gold-Standard ครบทั้ง 22/22 ตัวชี้วัด (15 ชุดคู่สื่อ–ใบงาน canonical) ด้วยชุดเวลา–เส้นเวลากระโดดทีละขั้น (ค 2.1 ป.4/1 · Migration 608) และชุดแผนภูมิแท่งย่นระยะแกนตั้ง (⚡) กับตารางสองทางโต้ตอบ (ค 3.1 ป.4/1 · Migration 609) พร้อมเสียงอ่านภาษาไทยควบคุมโดยผู้ใช้และสมดุลใบงานคณิตศาสตร์ 27/27 รายการ',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Math P.4',
            'Worksheets',
            'Teaching Media',
            'Time & Timeline',
            'Bar Chart',
            'Broken Axis',
            'Two-Way Table',
            'A4 Print',
            'Wave 5',
            '22/22 Indicators',
        ],
        badge: 'bg-primary',
        items: [
            'สื่อการสอนและใบงาน A4 เวลาและเส้นเวลา ป.4 (/games/math/time-p4-media.html & time-p4-worksheet.html · ค 2.1 ป.4/1 · Migration 608): เส้นเวลากระโดดทีละขั้น SVG, บันไดแปลงหน่วยเวลา (วินาที–ปี), ตารางเวลาในชีวิตจริง, ใบงาน A4 สุ่มไม่ซ้ำพร้อมโจทย์ปัญหาเวลา 3 ขั้นตอน และเสียงอ่านภาษาไทย',
            'สื่อการสอนและใบงาน A4 แผนภูมิแท่ง (ย่นระยะ) และตารางสองทาง ป.4 (/games/math/math-data-hub/index.html & data-chart-worksheet.html · v2.0.0 · ค 3.1 ป.4/1 · Migration 609): สลับแกนปกติ (เริ่ม 0) ↔ ย่นระยะแกนตั้ง (⚡) บนข้อมูลชุดเดียวกันพร้อมปรับค่าและสเกล, ตารางสองทางโต้ตอบไฮไลต์ผลรวมแถว–คอลัมน์พร้อมโหมดซ่อนบางช่องเพื่อฝึกเติม, ฝึกคิดสั้นไม่แข่งขัน, เสียงอ่านภาษาไทย และใบงาน A4 ครบ 4 หัวข้อ',
            'ปิดโครงการคณิตศาสตร์ ป.4 ครบ 100% (Wave 1–5): คลังใบงานคณิตศาสตร์ canonical 27/27 รายการตรงกันระหว่างฐานข้อมูลกับไฟล์บนดิสก์ และครอบคลุมตัวชี้วัดคณิตศาสตร์ ป.4 ครบ 22/22 ตัวชี้วัด',
        ],
    },
    {
        version: 'v2.8.46',
        date: '1 ธ.ค. 2569',
        title: 'คณิตศาสตร์ ป.4 Wave 4: อัปเกรดคู่สื่อ–ใบงานมุมและโพรแทรกเตอร์ และสี่เหลี่ยมมุมฉาก รอบรูป–พื้นที่–สร้างบนกริด (ค 2.1 ป.4/2–4/3, ค 2.2 ป.4/1–4/2)',
        description:
            'ยกระดับคู่สื่อ–ใบงานเรขาคณิต ป.4 ทั้ง 2 ชุด (มุมและโพรแทรกเตอร์ + รูปสี่เหลี่ยมมุมฉาก ความยาวรอบรูป พื้นที่ และการสร้างบนกริด) สู่มาตรฐาน Gold-Standard v2.0.0 ครบ 4 ตัวชี้วัดหลัก (ค 2.1 ป.4/2, ป.4/3 และ ค 2.2 ป.4/1, ป.4/2) พร้อมโพรแทรกเตอร์โต้ตอบ 2 สเกล กริดสร้างสี่เหลี่ยมมุมฉากเทียบความยาวรอบรูปกับพื้นที่เคียงข้างกัน เสียงอ่านอธิบายภาษาไทยควบคุมโดยผู้ใช้ และอัปเดตฐานข้อมูลคลัง (Migration 607)',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Math P.4',
            'Worksheets',
            'Teaching Media',
            'Angles',
            'Protractor',
            'Rectangles',
            'Area & Perimeter',
            'A4 Print',
            'Wave 4',
        ],
        badge: 'bg-primary',
        items: [
            'สื่อการสอนและใบงาน A4 มุมและโพรแทรกเตอร์ ป.4 (/games/math/angle-media.html & angle-worksheet.html · v2.0.0): สำรวจมุม 0°–360° พร้อมแขนมุม จุดยอด สัญลักษณ์ ∠ และจำแนก 5 ชนิด, โพรแทรกเตอร์ 2 สเกล (สเกลใน–สเกลนอก) พร้อมโหมดสร้างมุมตามเป้าหมาย, ฝึกสั้นไม่แข่งขัน, เสียงอ่านภาษาไทย และใบงาน A4 สุ่มไม่ซ้ำ 4 หัวข้อ',
            'สื่อการสอนและใบงาน A4 สี่เหลี่ยมมุมฉาก รอบรูป และพื้นที่ ป.4–ป.6 (/games/math/rect-area-media.html & rect-area-worksheet.html · v2.0.0): เพิ่มแท็บ “สร้างสี่เหลี่ยม ป.4” (ค 2.2 ป.4/2) บนกริด SVG คลิกจุดมุมหรือปรับกว้าง–ยาว เทียบความยาวรอบรูป (เส้นขอบ) กับพื้นที่ (ช่องตารางข้างใน) เคียงข้างกัน พร้อมเสียงอ่านภาษาไทยและใบงาน ป.4 ครบ 4 โหมด (รอบรูป, พื้นที่, โจทย์ปัญหา, สร้างบนกริด) คงโหมด 11 รูปทรง ป.4–ป.6',
            'Catalog & Indicator Mapping (Migration 607): อัปเดตเมทาดาทา build_version = v2.0.0 ให้ครบ 4 รายการ (สื่อ + ใบงานมุมและสี่เหลี่ยมมุมฉาก) ผูกตัวชี้วัด ค 2.1 ป.4/2, ค 2.2 ป.4/1, ค 2.1 ป.4/3 และ ค 2.2 ป.4/2 ครบถ้วน พร้อมคงสมดุลใบงานคณิตศาสตร์ 26/26 รายการ',
        ],
    },
    {
        version: 'v2.8.45',
        date: '30 พ.ย. 2569',
        title: 'คณิตศาสตร์ ป.4 Wave 3: อัปเกรดคู่สื่อ–ใบงานเศษส่วนตัวส่วนพหุคูณ และทศนิยมไม่เกิน 3 ตำแหน่ง + โจทย์ 2 ขั้น (ค 1.1 ป.4/3–4/6, 4/13–4/16)',
        description:
            'ยกระดับคลังเศษส่วนและคลังทศนิยม ป.4 สู่มาตรฐาน Gold-Standard v2.0.0 ครบ 8 ตัวชี้วัดหลัก (ค 1.1 ป.4/3, 4/4, 4/13, 4/14 และ ป.4/5, 4/6, 4/15, 4/16) พร้อมแถบเศษส่วนพหุคูณแบบมีชีวิต เศษส่วนซ้อนจริง เอนจินทศนิยมฐานพันไร้ float drift กระดานตั้งบวก–ลบจัดจุดทศนิยมตรงคอลัมน์พร้อมช่องเติม 0 ช่วย โจทย์ปัญหา 2 ขั้นตอน และอัปเดตฐานข้อมูลคลัง (Migration 606)',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Math P.4',
            'Worksheets',
            'Teaching Media',
            'Fractions',
            'Decimals',
            'A4 Print',
            'Wave 3',
        ],
        badge: 'bg-primary',
        items: [
            'สื่อการสอนและใบงาน A4 เศษส่วนตัวส่วนพหุคูณ (/games/math/math-fraction-hub/index.html & math-fraction-hub-worksheet.html · v2.0.0): เปรียบเทียบ เรียงลำดับ บวก–ลบเศษส่วนและจำนวนคละที่ตัวส่วนหนึ่งเป็นพหุคูณของอีกตัว พร้อมแถบเศษส่วนแบ่งช่อง SVG และโจทย์ปัญหา 12 เทมเพลตภาษาไทย',
            'ใบงาน A4 ทศนิยมไม่เกิน 3 ตำแหน่ง (/games/math/math-decimal-hub-worksheet.html · v2.0.0): เปลี่ยนจากชุดคงที่ 40 ข้อเป็นเอนจินสุ่มไม่ซ้ำฐานพัน (integer-scaled ×1000) ครอบคลุมตารางค่าประจำหลักถึงส่วนพัน เปรียบเทียบ–เรียงลำดับ กระดานตั้งบวก–ลบจัดจุดทศนิยมตรงคอลัมน์พร้อมช่องทด/กระจายและช่องเติม 0 ช่วย และโจทย์ปัญหา 2 ขั้นตอน/เงินบาทสตางค์ 12 เทมเพลต',
            'Catalog & Indicator Mapping (Migration 606): อัปเดตเมทาดาทา build_version = v2.0.0 ให้ครบ 4 รายการ (สื่อ + ใบงานเศษส่วนและทศนิยม) ผูกตัวชี้วัด ค 1.1 ป.4/3, 4/4, 4/13, 4/14 และ ป.4/5, 4/6, 4/15, 4/16 ครบถ้วน พร้อมคงสมดุลใบงานคณิตศาสตร์ 26/26 รายการ',
        ],
    },
    {
        version: 'v2.8.44',
        date: '30 พ.ย. 2569',
        title: 'คณิตศาสตร์ ป.4 Wave 2: อัปเกรดใบงาน A4 และสื่อการสอนบวก ลบ คูณ หารระคน & โจทย์ปัญหา 2 ขั้นตอน (ค 1.1 ป.4/10–4/12)',
        description:
            'ยกระดับคู่สื่อ–ใบงานบวก ลบ คูณ หารระคนและโจทย์ปัญหา 2 ขั้นตอน ป.4–ป.5 สู่มาตรฐาน Gold-Standard v2.0.0 ครอบคลุมตัวชี้วัด ค 1.1 ป.4/10, ป.4/11 และ ป.4/12 พร้อมกรวยลำดับการคำนวณระคน โจทย์ปัญหา 4 ขั้น+บาร์โมเดล SVG ฝึกคิดสั้นไม่แข่งขัน เสียงอ่านภาษาไทย และอัปเดตเมทาดาทาในคลัง (Migration 605)',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Math P.4',
            'Worksheets',
            'Teaching Media',
            'A4 Print',
            'Wave 2',
        ],
        badge: 'bg-primary',
        items: [
            'ใบงาน A4 ระคนและโจทย์ปัญหา 2 ขั้นตอน (/games/math/word-problem-hub-worksheet.html · v2.0.0): โหมดระคนมี/ไม่มีวงเล็บ โจทย์ปัญหา 2 ขั้นตอน 4 ขั้น (เข้าใจ-วางแผนบาร์โมเดล-คำนวณ-ตรวจ) และสร้างโจทย์ปัญหา พร้อมเฉลยครบทุกหน้า',
            'สื่อการสอนคู่ใบงาน (/games/math/math-word-problem-hub/index.html · v2.0.0): ครบ 3 โหมด — กรวยลำดับการคำนวณ (วงเล็บ → × ÷ → + − เทียบ 20 + 15 × 4 = 80 กับ (20 + 15) × 4 = 140), โจทย์ปัญหา 2 ขั้นตอน 4 ขั้นพร้อมไฮไลต์สิ่งที่กำหนด/ถามและบาร์โมเดล SVG, ฝึกคิดสั้นไม่แข่งขัน และเสียงอ่านภาษาไทยแบบกดเอง',
            'Catalog & Indicator Mapping (Migration 605): อัปเดตชื่อ คำอธิบาย และ build_version = v2.0.0 ให้ทั้งสื่อและใบงาน canonical พร้อมผูกตัวชี้วัด ค 1.1 ป.4/10, ป.4/11, ป.4/12 ครบและคงสมดุลใบงานคณิตศาสตร์ 26/26 รายการ',
        ],
    },
    {
        version: 'v2.8.43',
        date: '30 พ.ย. 2569',
        title: 'คณิตศาสตร์ ป.4 Phase 0 + Wave 1: รวมคลังใบงาน canonical + สื่อและใบงาน A4 ครบ 3 ชุดแรก (จำนวนนับ >100,000, ค่าประมาณ, บวก–ลบ & ตัวไม่ทราบค่า)',
        description:
            'ปรับโครงสร้างคลังใบงานคณิตศาสตร์ ป.4 ให้มีไฟล์ canonical เดียวต่อหัวข้อ (ปลดระวางใบงานซ้ำ 8 ไฟล์และจัดคู่สื่อ–ใบงานครบถ้วน) พร้อมปล่อยสื่อการสอนโต้ตอบและใบงานพิมพ์ A4 ระดับมาตรฐาน Gold-Standard ครบชุด Wave 1 ครอบคลุมตัวชี้วัด ค 1.1 ป.4/1, ป.4/2, ป.4/7 และ ป.4/8',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Math P.4',
            'Worksheets',
            'Teaching Media',
            'A4 Print',
            'Wave 1',
        ],
        badge: 'bg-primary',
        items: [
            'Phase 0 Consolidation (Migration 601): ปลดระวางใบงานคณิตศาสตร์ซ้ำ 8 ไฟล์, ปรับ mapping คู่สื่อ–ใบงาน canonical และยืนยันคลังคณิตศาสตร์ 26/26 ใบงานเผยแพร่ตรงกันระหว่างโค้ดและฐานข้อมูล',
            'Wave 1a จำนวนนับ > 100,000 (ค 1.1 ป.4/1, ป.4/2 · Migration 602): สื่อบ้านค่าประจำหลัก 7 หลักพร้อมเสียงอ่านภาษาไทย + ใบงาน A4 ตารางค่าประจำหลัก รูปกระจาย เปรียบเทียบ และเรียงลำดับ',
            'Wave 1b ค่าประมาณและการประมาณผลลัพธ์ (ค 1.1 ป.4/7 · Migration 603): อัปเกรดและเผยแพร่ใบงาน A4 พร้อมเส้นจำนวน SVG ตัดสินปัดขึ้น/ปัดลง และขั้นประมาณผลลัพธ์ + − × ÷',
            'Wave 1c บวก–ลบ > 100,000 และตัวไม่ทราบค่า □ (ค 1.1 ป.4/8 · Migration 604): สื่อตั้งบวกมีทด ตั้งลบกระจายข้ามศูนย์ทีละหลัก และบาร์โมเดลหา □ ครบ 4 รูปแบบ พร้อมใบงาน A4 ตารางหลักมีช่องทด/กระจายด้านบน และบาร์โมเดล SVG แบบ zero-shift',
        ],
    },
    {
        version: 'v2.8.42',
        date: '27 พ.ย. 2569',
        title: 'Math Survivors v3.0: ระบบ 7 อาชีพสมดุล (3 เริ่มต้น + 4 ปลดล็อก) และโหมด 2P โคออฟช่วยกัน / แข่งกันจอเดียวกัน',
        description:
            'อัปเกรดเกม Math Survivors (/play/math-survivors) บน Godot 4.4.1 สู่ v3.0.0 เพิ่มระบบ 7 อาชีพสมดุลงบค่าพลัง 25 แต้มเท่ากัน (VIT/SPD/ATK/MAG/AGI + Ratio Defense) พร้อมสไปรต์พิกเซลและสกิลเอกลักษณ์เฉพาะตัวทุกอาชีพ และเพิ่มโหมดเล่น 2 คนพร้อมกันบนจอเดียวทั้งแบบโคออฟช่วยกัน (Co-op Team 180 วิ พร้อมวงชุบชีวิต & Dual Level-Up Draft) และแบบแข่งกัน (Rival 120 วิ พร้อมแถบชักเย่อคะแนนและดีบัฟหน่วงคู่แข่ง) รวมถึง Dual Touch Joystick บนมือถือ/แท็บเล็ต',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Godot 4.4',
            'Math Survivors',
            'RPG Classes',
            '2P Co-op',
            '2P Rival',
        ],
        badge: 'bg-primary',
        items: [
            '7 อาชีพสมดุล (25 แต้มเท่ากัน): 3 อาชีพเริ่มต้น (จอมเวทดาวฤกษ์, อัศวินโล่พาย, พรานความเร็ว) + 4 อาชีพปลดล็อก (นักประดิษฐ์สายฟ้า/เสาเทสลา, หมอยาพฤกษา/ฮีล+ชุบไว ×2, นักรบคลั่งสมการ/Blood Math, ปราชญ์กาลเวลา/Time Dilation) ลองฟรีครบทุกอาชีพในโหมดฝึกซ้อม',
            '2P Co-op & Rival จอเดียวกัน: P1 (WASD+Space · 1/2/3) + P2 (ลูกศร+Enter · J/K/L) พร้อมกล้องซูมร่วมอัตโนมัติ (SharedCamera), Dual Level-Up Draft, Dual Touch Joystick, วงชุบชีวิตสีเขียว (ช่วยกัน) และแถบคะแนนชักเย่อ + หน่วงคู่แข่ง 2 วิ (แข่งกัน)',
            'Verification & Docs: ผ่าน Godot headless tests 41/41 (ตรวจสมดุล 7 อาชีพ + 2P Dual Draft + 1,800 โจทย์คณิต), Playwright WebGL 1280×720 / 360×800 (0 error), pnpm verify:game:all, pnpm build และ Migration 600 (game_docs v3.0.0)',
        ],
    },
    {
        version: 'v2.8.41',
        date: '27 พ.ย. 2569',
        title: 'Math Survivors v2.2 (เฟส 1+2): เลือกได้ 3 แผนที่, 3 จอมเวท, Dash, 5 Evolutions, บอส & Pause/Minimap',
        description:
            'ขยายระบบเกม Math Survivors (/play/math-survivors) บน Godot 4.4.1 ครบทั้งเฟส 1 และเฟส 2 เพิ่ม 3 แผนที่เลือกเล่นได้พร้อมลูกเล่นเฉพาะฉาก (วิหารรูนโบราณ, ป่าคริสตัลแท่นเร่งความเร็ว, ปราสาทลาวาวงเตือนปะทุ), 3 ตัวละครจอมเวทปลดล็อกได้, ท่าพุ่งหลบ Dash + Afterimage, โหมด Streak Fever, 5 อาวุธ Evolution Lv.6, ท่าบอสแบบมีสัญญาณเตือน + หีบสมบัติบอส และยกระดับ UX/UI ด้วย Minimap, Boss HP Bar และเมนู Pause/ตั้งค่าเสียง-ลดจอสั่น',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Godot 4.4',
            'Math Survivors',
            'Multi-Map',
            'Weapon Evolution',
            'Game UX/UI',
        ],
        badge: 'bg-primary',
        items: [
            '3 แผนที่ & 3 จอมเวท: Multi-biome TileSet 3 ฉากพร้อมเพลง Chiptune แยกธีม, แท่นเร่งความเร็ว, วงเตือนลาวา และจอมเวท 3 สายพร้อมเงื่อนไขปลดล็อก (ลองฟรีได้ในโหมดฝึกซ้อม)',
            'Combat & Roguelite Depth: ท่า Dash หลบอมตะ + เงาติดตา, Streak Fever ยิงไว/ดูดเพชรทั้งจอ, 5 Weapon Evolutions Lv.6, ท่าบอสมีวงเตือน + หีบสมบัติบอสไขโจทย์',
            'UX/UI & Verification: เพิ่มเมนู Pause (ปรับเสียง BGM/SFX + ลดจอสั่น), Boss HP Bar, Minimap, ปุ่ม Dash มือถือ (Godot Tests 18/18, Playwright 3 แมพ 0 error, Migration 599 game_docs v2.2.0)',
        ],
    },
    {
        version: 'v2.8.40',
        date: '27 พ.ย. 2569',
        title: 'ยกระดับ Math Survivors ด้วย Godot 4.4.1 (Pixel Art, TileMapLayer, Shaders & AudioServer)',
        description:
            'อัปเกรดเกม Math Survivors อารีนาคณิตศาสตร์ ป.4–ป.6 (/play/math-survivors) จาก Canvas 2D สู่เอนจิน Godot 4.4.1 (GDScript 2.0) ส่งออกเป็น single-threaded WebAssembly เพิ่มชุดตัวละครและมอนสเตอร์ Pixel Art แอนิเมชันหลายเฟรม, แผนที่อารีนา TileMapLayer ลายวิหารรูนพร้อมคบไฟและเสาเรืองแสง, เอฟเฟกต์ GLSL .gdshader (Hit-flash & Arcane Aura), อนุภาค CPUParticles2D, Hit-stop, Trauma Shake และระบบเสียง Chiptune บน Godot AudioServer (บัส Master/Music/SFX)',
        type: 'refactor',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Godot 4.4',
            'Pixel Art',
            'TileMapLayer',
            'Shaders',
            'Roguelite',
        ],
        badge: 'bg-primary',
        items: [
            'Pixel Art & Animation: สร้างสไปรต์พิกเซลจอมเวท มอนสเตอร์ 4 ประเภท + บอส 3 องก์, คบไฟกะพริบ, เสารูน และเพชร EXP ด้วย AnimatedSprite2D + NEAREST filter',
            'TileMapLayer & GLSL Shaders: ฉากอารีนา TileSet (.tres) ขนาด 80×80 ช่องพร้อมกำแพงฟิสิกส์ และ hit_flash.gdshader / arcane_aura.gdshader + CPUParticles2D + Hit-stop',
            'AudioServer & Verification: เสียง Chiptune บนบัส Master/Music/SFX (ผ่าน check_scripts_compile, check_audio_buses, compile_shaders, Godot headless 15/15, Playwright 3 จอ และ verify:game:all) + Migration 598 (game_docs v2.0.0)',
        ],
    },
    {
        version: 'v2.8.39',
        date: '27 พ.ย. 2569',
        title: 'วรรณคดีลำนำ ป.4: ขยายเนื้อหาบทกลอนและบทอาขยานฉบับเต็มครบ ๗ บท',
        badge: 'bg-primary',
        items: [
            'ขยายเนื้อหาสื่อแปลกลอนสุภาพ วรรณคดีลำนำ ป.4 ให้ครบถ้วนตามแบบเรียนจริงทุกบท เพิ่มตอนสุดสาครจับม้านิลมังกร, นิทานเทียบสุภาษิตน้ำผึ้งหยดเดียวครบ ๔ บท, บทเห่กล่อมจับระบำ, กลอนบทละครเงาะป่า, นิราศเดือน, กลอนสุภาพ ปากเป็นเอก เลขเป็นโท หนังสือเป็นตรี ชั่วดีเป็นตรา ฉบับเต็ม ๔ บท, และบทอาขยานบทเลือก ไทยรวมกำลังตั้งมั่น พร้อมปรับระบบไฮไลต์คำศัพท์แบบ single-pass tokenization และอัปเดตใบงาน A4 คู่บทเรียน',
        ],
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'ภาษาไทย',
            'วรรณคดีลำนำ',
            'ป.4',
            'กลอนสุภาพ',
            'Media',
        ],
    },
    {
        version: 'v2.8.38',
        date: '27 พ.ย. 2569',
        title: 'เกมคณิตศาสตร์ใหม่: Math Survivors อารีนาคณิตศาสตร์ ป.4–ป.6 (Roguelite Survivors)',
        description:
            'เปิดตัวเกม Roguelite แนว Vampire Survivors วิชาคณิตศาสตร์ ป.4–ป.6 (/play/math-survivors) ผสมผสานการเอาชีวิตรอดจากฝูงมอนสเตอร์ 3 องก์ด้วยอาวุธเวทยิงอัตโนมัติ 5 ชนิด (คทาประกายดาว, วงแหวนพาย, สายฟ้าสมการ, จักรเศษส่วน, คลื่นระเบิดคูณสิบ) การอัปเลเวลเลือกการ์ด 3 ใบ และแมคคานิกชนลูกแก้วคำตอบ บวก-ลบ-คูณ-หาร แบบเรียลไทม์ พร้อมซินธิไซเซอร์ Chiptune 8-bit ปก 16:9 และระบบแข่งขัน KampaiVersus',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Math Game',
            'Roguelite',
            'Vampire Survivors',
            'ป.4-ป.6',
            'KampaiVersus',
        ],
        badge: 'bg-primary',
        items: [
            'Vampire Survivors + Math Orbs: เอาชีวิตรอด 180 วินาทีข้าม 3 องก์ (ป.4 บวกลบคูณหารพื้นฐาน / ป.5 ระคนวงเล็บ / ป.6 สมการและร้อยละ) พร้อมบอสประจำองก์ 3 ตัว',
            'Roguelite Build & Daily Seed: อาวุธอัปเกรดได้ 5 ชนิด + พาสซีฟ 4 ชนิด, ระบบ Seed ประจำวัน/สุ่มใหม่, แยก Run State และ Profile Achievements ชัดเจน (ผ่านทดสอบความเที่ยงตรง 1,800 seeds 0 reject)',
            'Production Integration: ปก 16:9 1280×720 ปลอดภัยใน Safe Zone, Migration 597 + game_docs v1.0.0, รองรับ 360×800 / 768×1024 / 1280×720 และผ่าน pnpm verify:game:all',
        ],
    },
    {
        version: 'v2.8.37',
        date: '27 พ.ย. 2569',
        title: 'สร้างเกมมาริโอตะลุยคำไทยใหม่ด้วย Godot 4.4.1 GDScript (WebAssembly) + แก้ HUD ล้นขอบ',
        description:
            'สร้างเกมมาริโอตะลุยคำไทย (/play/thai-mario-vocab) ใหม่ทั้งหมดด้วยเอนจิน Godot 4.4.1 (GDScript 2.0) ส่งออกเป็น single-threaded WebAssembly (thai_mario.wasm + thai_mario.pck) เพื่อภาพพิกเซล 640×360 ฟิลเตอร์ NEAREST คมชัดระดับเกมคอนโซล พร้อมพารัลแลกซ์เมฆ/ภูเขา, ฟิสิกส์ CharacterBody2D (Coyote Time, Jump Buffer, Squash & Stretch), เสียง 8-bit Chiptune บน Godot AudioServer, การ์ดคำภาษาไทยฟอนต์ไทยคมชัด และตรึง HUD หัวใจ/ปุ่มเสียงให้อยู่ในกรอบ 100vw ไม่ล้นขวาทุกขนาดหน้าจอ',
        type: 'refactor',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Godot 4.4',
            'GDScript',
            'WebAssembly',
            'Thai Language Game',
            'KampaiVersus',
        ],
        badge: 'bg-primary',
        items: [
            'Godot 4.4.1 (GDScript 2.0): ย้ายแกนเกมทั้งหมดไปยัง godot-projects/thai-mario-vocab (AudioSynth, GameState, KampaiBridge, MarioPlayer, PatrolEnemy, QuestionBlock, WordPickup, HeartPickup) พร้อมชุดทดสอบ headless 12/12 ผ่านครบ',
            'WebAssembly Wrapper & Lazy Boot: โหลด godot/thai_mario.js + .wasm + .pck แบบ lazy พร้อมเชื่อม DOM input/touch เข้ากับ JavaScriptBridge และผ่าน pnpm verify:game:all (ทั้ง static + browser)',
            'Responsive HUD & Mobile Controls: ตรึง #hud-bar ในขอบ max-width: 100vw แก้ปัญหาหัวใจ/ป้ายเสียงตกขอบขวาบนหน้าจอ 1440px และแยก #touch-controls เหนือแผงเสียง 16px บนมือถือแนวนอน (Migration 596 + game_docs v2.0.0)',
        ],
    },
    {
        version: 'v2.8.36',
        date: '27 พ.ย. 2569',
        title: 'เกมภาษาไทยใหม่: มาริโอตะลุยคำไทย (Phaser 4.2.1 · 2D Platformer)',
        description:
            'เปิดตัวเกม 2D Platformer แนวมาริโอวิชาภาษาไทย (/play/thai-mario-vocab) พัฒนาด้วย Phaser 4.2.1 แบบ self-hosted พร้อมภาพพิกเซลอาร์ต 8-bit, เสียงซินธิไซเซอร์ Chiptune, ระบบหัวใจ 5 ดวง, เก็บคำศัพท์ที่สะกดถูกต้องและหลีกเลี่ยงคำผิดข้าม 3 ด่าน (วิสรรชนีย์ / สมาส-ตัวสะกด / ตัวการันต์) และรองรับการแข่งขัน 3 โหมดผ่าน KampaiVersus',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Thai Language Game',
            'Phaser 4',
            '2D Platformer',
            'KampaiVersus',
            'Chiptune Audio',
        ],
        badge: 'bg-primary',
        items: [
            'Phaser 4.2.1 Platformer: ฟิสิกส์กระโดดแนวมาริโอ (Coyote Time, Jump Buffer, Variable Jump Height, Asymmetric Gravity) พร้อม Pixel Art Tiles/Sprites และบล็อก ? ลับ',
            '8-bit NES Chiptune + Thai TTS: ซินธิไซเซอร์เสียง 8-bit แยก 3 ธีมด่าน (Overworld / Underground / Castle) และอ่านออกเสียงคำศัพท์ภาษาไทยผ่าน KAMPAI SDK',
            'ระบบหัวใจ 5 ดวง & 3 โหมด: เก็บคำถูก +100 (+คอมโบ) เก็บคำผิดเสีย 1 ดวงพร้อมเฉลยหลักภาษา รองรับ Solo / Hot-seat / Online (Migration 595 + game_docs v1.0.0)',
        ],
    },
    {
        version: 'v2.8.35',
        date: '27 พ.ย. 2569',
        title: 'คลังสื่อ & ใบงาน: แก้ปุ่มปักหมุด (📌) หายในหมวดที่มีรายการเกิน pageSize',
        description:
            'แยกสิทธิ์การกดปักหมุดคลัง (pinEditable) และลากเรียงเฉพาะกลุ่มปักหมุด (pinSortEditable) ออกจากเงื่อนไข <= pageSize ของการลากเรียงทั้งหมวด ทำให้ผู้ดูแลระบบสามารถปักหมุด/ปลดหมุดได้ครบทุกหมวด (สื่อการสอน, ใบงาน, เกม และหมวดอื่นๆ) ทุกขนาดหน้าจอ พร้อมแก้ cache invalidation และลำดับ library_pin_order เมื่อปักหมุดจากหน้าแบ่งหน้าหรือระหว่างกรองข้อมูล',
        type: 'fix',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Educational Hub',
            'Library Pin',
            'Media & Worksheets',
            'Query Cache Fix',
        ],
        badge: 'bg-primary',
        items: [
            'Decoupled Pin Permissions: เพิ่ม pinEditable และ pinSortEditable ใน CategorySection.tsx และ GamesCategorySection.tsx เพื่อให้ EducationalHubTeacher.tsx เปิดปุ่ม 📌 สำหรับ admin ในทุกหมวดโดยไม่ถูกตัดเมื่อรายการเกิน pageSize',
            'Query Cache Sync: เพิ่ม invalidateEduHubItemQueries() ให้ invalidate ทั้ง items, items-all, items-page และ filter-options ทันทีหลังปักหมุดหรือจัดลำดับ',
            'Order Collision Guard: อัปเดต educationalHubService.toggleLibraryPin ให้ดึง max library_pin_order ล่าสุดของหมวดนั้นจาก Supabase ป้องกันลำดับชนกันเมื่อปักหมุดจากหน้า 2+ หรือระหว่างกรองรายวิชา',
        ],
    },
    {
        version: 'v2.8.34',
        date: '26 พ.ย. 2569',
        title: 'ระบบฟาร์มไก่ไข่โรงเรียน: บันทึกเก็บไข่, ขายไข่, ตั้งราคา และรายงาน Excel',
        description:
            'เพิ่มระบบหลังบ้านสำหรับโครงการเลี้ยงไก่ไข่โรงเรียน (/admin/dashboard/egg-farm) ให้ครูและผู้บริหารบันทึกการเก็บไข่ประจำวัน บันทึกรายการขาย พร้อมตั้งค่าราคาต่อฟอง/ต่อแผง ดูรายงานรายวัน รายสัปดาห์ รายเดือน และส่งออกเป็นไฟล์ Excel (.xlsx)',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Egg Farm',
            'Teacher Recording',
            'Sales & Pricing',
            'Excel Export',
        ],
        badge: 'bg-primary',
        items: [
            'Database & RLS (Migration 594): เพิ่มตาราง egg_settings, egg_collections และ egg_sales พร้อมสิทธิ์ admin และ teacher',
            'Teacher-Friendly Recording: บันทึกเก็บไข่ (ดี/ร้าว/เสีย) และขายไข่ (ฟอง/แผง) โดยใช้ RecorderSelect และ ThaiDatePicker เหมือนระบบหลังบ้านเดิม',
            'Reports & Export: รายงานสรุปผลรายวัน รายสัปดาห์ รายเดือน พร้อมกราฟ Recharts และ Export Excel 3 ชีต (สรุปรายงาน, บันทึกเก็บไข่, บันทึกขายไข่)',
        ],
    },
    {
        version: 'v2.8.33',
        date: '26 พ.ย. 2569',
        title: 'English Vocab Hub: เพิ่มระบบเฉลยจากการทายภาพในกระดาน 5×5',
        description:
            'เพิ่มปุ่มเฉลยภาพ (👁️ เฉลยภาพ) ในด่านทายภาพของกระดาน 5×5 (Math Grid) เพื่อแสดงคำศัพท์ภาษาอังกฤษ คำอ่านภาษาไทย ความหมาย และป้ายคำศัพท์ในช่อง พร้อมอ่านเสียงคำศัพท์ให้ฟังซ้ำได้ก่อนเปิดโจทย์ตัวเลข',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'English Vocab Hub',
            'Math Grid 5x5',
            'Picture Reveal',
            'TTS Pronunciation',
        ],
        badge: 'bg-primary',
        items: [
            'Picture Answer Reveal: เพิ่มปุ่ม 👁️ เฉลยภาพ ใน #math-pic-gate-bar แสดงคำศัพท์ (en), คำอ่าน ([th]), ความหมาย (meaning) และป้ายคำบนช่องกระดาน',
            'Vocab Audio Replay: อ่านเสียงคำศัพท์ภาษาอังกฤษทันทีเมื่อกดเฉลย พร้อมปุ่ม 🔊 ฟังคำศัพท์ ก่อนกด ➡️ เปิดโจทย์เลข',
            'Verification: อัปเดต Playwright E2E (tests/vocab-hub-math-grid.test.mjs) ครอบคลุมการเฉลยภาพและตรวจหน้าจอจริงทั้งเดสก์ท็อปและมือถือ',
        ],
    },
    {
        version: 'v2.8.32',
        date: '26 พ.ย. 2569',
        title: 'English Vocab Hub: เพิ่มด่านทายภาพในกระดาน 5×5, ขยายตาราง, และจำกัดฟังซ้ำ 3 ครั้ง',
        description:
            'อัปเกรดโหมดกระดาน 5×5 (Math Grid) ใน vocab-hub.html ให้แสดงภาพคำศัพท์ในช่องแทนเครื่องหมาย ? เพื่อให้นักเรียนทายคำศัพท์ภาษาอังกฤษก่อนเปิดโจทย์ตัวเลข พร้อมขยายขนาดตารางให้เห็นภาพชัดเจน และจำกัดปุ่มฟังซ้ำได้สูงสุด 3 ครั้งต่อข้อพร้อมตัวเลขแสดงสิทธิ์คงเหลือ',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'English Vocab Hub',
            'Math Grid 5x5',
            'Picture Gate',
            'TTS Replay Limit',
        ],
        badge: 'bg-primary',
        items: [
            'Picture Gate 5×5: สุ่มภาพคำศัพท์จากคลังภาพ (vocab-hub-assets) 25 ช่องแทนเครื่องหมาย ? เมื่อกดช่องจะเข้าสู่ด่านทายภาพ (pic_asking) และเมื่อทายถูกจึงจะเข้าสู่โจทย์ตัวเลขและเสียงอ่านตามเดิม',
            'Larger Responsive Grid: ขยายขนาด .math-grid-container และจัดวางป้าย #1–#25 ที่มุมช่องเพื่อเพิ่มพื้นที่แสดงภาพให้ชัดเจนทั้งบนจอโปรเจกเตอร์และมือถือ',
            '3-Replay Limit: ปุ่มฟังซ้ำแสดงจำนวนครั้งที่เหลือ (เหลือ 3 ครั้ง → 2 → 1 → 0) และล็อกปุ่มอัตโนมัติเมื่อกดครบ 3 ครั้ง',
        ],
    },
    {
        version: 'v2.8.31',
        date: '26 พ.ย. 2569',
        title: 'ใบงานทั้งระบบ: เพิ่มตัวเลือกสร้างใบงานเรียง 1 ถึง 10 หน้าพร้อมกัน',
        description:
            'อัปเกรด worksheet-modes.js ให้เติมตัวเลือกจำนวนหน้า (#selPageCount) แบบเรียงลำดับ 1–10 หน้า (1, 2, 3, 4, 5, 6, 7, 8, 9, 10 หน้า) อัตโนมัติสำหรับใบงานทั้งระบบ (146 ไฟล์) โดยคงค่าเริ่มต้นและตัวเลือกพิเศษ > 10 (เช่น 11 รูปทรงใน rect-area-worksheet.html) พร้อมอัปเดตแม่แบบ _template-worksheet.html และ WORKSHEET.md',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Worksheet System',
            'Multi-Page 1-10',
            'worksheet-modes.js',
            'Batch Generator',
        ],
        badge: 'bg-primary',
        items: [
            'Centralized 1–10 Page Selector: เพิ่ม normalizePageCountOptions() ใน worksheet-modes.js เติมตัวเลือก 1 ถึง 10 หน้าเรียงครบทุกเลขให้ใบงานทั้งระบบโดยไม่ต้องแก้ไฟล์รายวิชาซ้ำซ้อน',
            'Preserve Special Options & Fixed Packs: คงตัวเลือกพิเศษ > 10 (เช่น 11 รูปทรงใน rect-area-worksheet.html) และยกเว้นชุดระบายสีคงที่ 3 หน้า (color-fill-pack.js)',
            'Template, Spec & Verification: อัปเดต _template-worksheet.html, WORKSHEET.md และเพิ่มชุดทดสอบ Playwright E2E (tests/worksheet-page-count.test.mjs) ยืนยันการสร้าง 4, 6, 7, 10 หน้าและคืนค่าหลังสลับโหมด A–B–C',
        ],
    },
    {
        version: 'v2.8.30',
        date: '26 พ.ย. 2569',
        title: 'Thai Vocab Hub: แก้ไขความถูกต้องคลังคำ 200 คำและหน้าจอโรงละครสระแปลงร่าง & สระลดรูป',
        description:
            'แก้ไขข้อมูลคำตัวอย่างและสมการแจกลูกในโหมดสระแปลงร่าง & สระลดรูป (vowel-morph.js) ครบทั้ง 8 หมวด 200 คำ ลบคำผิดหมวดสระแอออกจากสระแอะ (เช่น แกร่ง, แน่น, แต้ม, แย้ม, แว่น, แก่น) ลบคำไม่มีความหมาย (เพชฌ) และคำ 2 พยางค์ที่เรนเดอร์ผิดรูป (เะเลย, จรลร, มรณร) ปรับเสียงอ่านควบไม่แท้ (สร=สอ, ทร=ซอ) และตัวสะกดแม่กน (ญ) ให้ถูกต้อง ลบคอมเมนต์ JSX {/* ... */} ที่หลุดบนหน้าจอจริง และเชื่อมต่อปุ่มปิดเสียงเข้ากับ speechSynthesis.cancel() พร้อมชุดทดสอบ vowel-morph-accuracy.test.mjs ตรวจสอบครบ 200/200 คำ',
        type: 'fix',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Thai Vocab Hub',
            'Vowel Morph Theater',
            'Phonics Accuracy',
            'SpeechSynthesis Mute',
            '200-Word Audit',
        ],
        badge: 'bg-primary',
        items: [
            'แก้ไขหมวดสระแอะ (ae_to_taikhu): แทนที่คำสระแอ/คำผิด 11 คำ (เช่น แกร่ง ที่เคยแสดงเป็น แก็ง) ด้วยคำสระแอะเปลี่ยนรูปแท้ 15 คำ (เช่น แข็ง, แก็ง, แกร็น, แม็ก, แท็ก, แพ็ก, แกร็บ, แผล็บ)',
            'แก้ไขหมวดสระเออ (er_to_i / er_to_y), สระเอะ (e_to_taikhu) และสระออ + ร (or_reduce): แยกพยางค์นำหน้า (prefixWord) สำหรับคำ 2 พยางค์ใน or_reduce, ลบคำไม่มีความหมาย เพชฌ, และแก้เสียงพยัญชนะควบไม่แท้/ตัวสะกด ญ ให้ตรงหลักภาษาไทย 100%',
            'แก้ไข UI & Mute Guard: เปลี่ยนคอมเมนต์ {/* ... */} ใน ensureMorphModal เป็น HTML comment ป้องกันการแสดงผลบนหน้าจอ พร้อมให้ปุ่มปิดเสียงหยุด TTS ทันทีและไม่พูดซ้ำใน Step 3',
            'ชุดทดสอบอัตโนมัติ (vowel-morph-accuracy.test.mjs): ยืนยันทั้ง 8 หมวด 200/200 คำประกอบตัวอักษรบนเวทีตรงกับ word เป๊ะ 100% พร้อมผ่านการตรวจบน 360×800 และ 1280×720',
        ],
    },
    {
        version: 'v2.8.29',
        date: '26 พ.ย. 2569',
        title: '3 ธนาคาร: ล้างแถวเบิ้ล ป.1, กันกดส่งซ้ำทุกหน้าบันทึก, Batch ออมทรัพย์ Atomic และโปรโมชั่นหน้า ScanRecorder',
        description:
            'แก้ไขข้อมูลขยะ ป.1 ที่เคยถูกกดบันทึกซ้ำระดับเสี้ยววินาที (Migration 593) พร้อมย้ายยอดออมทรัพย์เช้าวันเปิดเทอม 2 และล้างช่องว่างชื่อผู้บันทึก ป้องกัน race condition ก่อนล็อกปุ่มบันทึกใน WasteBankManagement, SavingsBankManagement, ConductManagement และ ScanRecorder ปรับ record_batch_savings_deposits ให้ทำงานแบบ Atomic เพิ่ม getBangkokTodayIso() แทนวันที่ UTC และเพิ่มการคำนวณโปรโมชั่น + บังคับเลือกผู้บันทึกทุกหน้าบันทึก',
        type: 'fix',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Waste Bank',
            'Conduct Bank',
            'Savings Bank',
            'Migration 593',
            'Double-Submit Lock',
            'ScanRecorder',
            'Atomic Batch',
        ],
        badge: 'bg-primary',
        items: [
            'Migration 593 (Data Hygiene & Atomic Batch): ลบรายการขยะ ป.1 ที่ถูกกดซ้ำระดับมิลลิวินาที (9 แถวเทอม 2 = -337 แต้ม, 3 แถวเทอม 1 = -9 แต้ม) และรอบบันทึกซ้ำวันที่ 18 พ.ย. (-84 แต้ม) รวมถึงรายการความดีซ้ำ 22ms ในเทอม 1, ย้ายออมทรัพย์เช้าวันเปิดเทอม 2 (2 พ.ย.) เป็นภาคเรียนที่ 2, trim ช่องว่าง recorded_by และปรับ record_batch_savings_deposits เป็น Atomic Batch',
            'Double-Submit Race Fix: เพิ่ม synchronous submitLockRef และย้าย setIsSubmitting(true) ก่อน async query ใน WasteBankManagement, SavingsBankManagement, ClassroomWasteBatchTab, ClassroomBatchDepositTab, ConductManagement (Record/Bulk), EcoLuckyWheelDialog และ ScanRecorder',
            'ScanRecorder Parity & Cache Sync: คำนวณโปรโมชั่นขยะ (computeRowPromotionPoints) ใน ScanRecorder ให้ตรงหน้าธนาคารขยะหลัก พร้อม invalidate query cache ครบทั้ง 3 ธนาคาร และใช้ getBangkokTodayIso() (UTC+7) แทนวันที่ UTC ทุกฟอร์ม',
            'Recorder Enforcement & Conduct Delete Guard: บังคับเลือกผู้บันทึก (RecorderSelect required + validation) ใน WasteBankManagement และ ConductManagement ทั้งแท็บเดี่ยวและหลายคน พร้อมซ่อนปุ่มลบในประวัติความดีสำหรับผู้ใช้ที่ไม่ใช่ Admin',
        ],
    },
    {
        version: 'v2.8.28',
        date: '26 พ.ย. 2569',
        title: 'ธนาคารพอเพียง: แก้ข้อมูลเทอม 2, ใบรับรองสมุดคู่ฝาก สพป.อุดรธานี เขต 2, ความปลอดภัยเป้าหมายออม และกระเป๋า 3 ธนาคารบน /my',
        description:
            'แก้ไขข้อมูลธุรกรรมที่ขาดภาคเรียนพร้อมทริกเกอร์เติมภาคเรียนปัจจุบันอัตโนมัติ (Migration 591), คืนค่าฟังก์ชัน my_mastery / child_mastery บนระบบ (Migration 592), ปรับหน้าสมุดคู่ฝากดิจิทัลให้แสดงสังกัด สพป.อุดรธานี เขต 2 พร้อมตราประทับฝาก/ถอนแยกสีและเลขที่บัญชีจริง, รวม query สำรองข้อมูลเข้าสู่ savingsBackupsService และปรับหน้าจัดการธนาคารพอเพียงให้สอดคล้อง Light-mode เต็มรูปแบบ รวมถึงเพิ่มการ์ดกระเป๋า 3 ธนาคาร (StudentThreeBanksCard) บนหน้านักเรียน /my',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'ธนาคารพอเพียง',
            'Migration 591',
            'Migration 592',
            'DigitalPassbook',
            'สพป.อุดรธานี เขต 2',
            'StudentThreeBanksCard',
            'Light-mode',
        ],
        badge: 'bg-primary',
        items: [
            'Migration 591 & Active-Term Trigger: ปรับแก้รายการฝากเดือน พ.ย. 2569 ที่ขาดข้อมูลปีการศึกษา/เทอมให้เป็นภาคเรียนที่ 2/2569 เพิ่ม trigger savings_txn_set_active_term เติมเทอมอัตโนมัติเมื่อบันทึกใหม่ ปรับ ClassroomBatchDepositTab ให้เรียก termService.getActive() และยกระดับความปลอดภัย delete_savings_goal, create_savings_goal, update_savings_goal_status ด้วยการตรวจสิทธิ์และรหัสนักเรียน',
            'Migration 592 (Mastery Portal RPCs): คืนค่าฟังก์ชัน my_mastery, child_mastery, class_indicator_heatmap และ batch_set_game_indicators พร้อม fallback ค่าเริ่มต้นสถิติเมื่อยังไม่เคยเล่นเกมและจำกัดสิทธิ์ anon บนฟังก์ชันครู/ผู้ปกครอง',
            'Digital Passbook & Goal Discovery: ปรับหัวสมุดคู่ฝากดิจิทัลเป็น "โรงเรียนบ้านคำไผ่ สพป.อุดรธานี เขต 2" แยกตราประทับ "รับฝากแล้ว" / "ถอนเงินแล้ว" ผ่าน passbookDisplay.ts ส่ง studentCode จริงเข้า DigitalPassbook ใน SavingsBank.tsx เพิ่มปุ่ม "ตั้งเป้าหมายออมเงินใหม่" และจัดการ error ผ่าน savingsErrorMessage ใน SavingsBankParentView',
            'Admin Backups & Light-Mode Cleanup: แยก query สำรองข้อมูลธนาคารพอเพียงเข้าสู่ savingsBackupsService ใน savings.service.ts พร้อมเลือก photo_url ปรับ BackupsTabContent ใช้ TanStack Query และแทนที่ confirm() / <img> ดิบด้วย ConfirmDialog และ PersonAvatar ใน SavingsBankManagement',
            'Student 3-Bank Unified Wallet (/my): เพิ่ม StudentThreeBanksCard และ savingsSummaryService.getForStudentCode(studentCode) บนหน้าการเรียนรู้ของฉัน (/my) รวมยอดแต้มธนาคารขยะ คะแนนธนาคารความดี และยอดเงินออมพร้อมความคืบหน้าเป้าหมายธนาคารพอเพียงในจุดเดียว',
        ],
    },
    {
        version: 'v2.8.27',
        date: '25 พ.ย. 2569',
        title: 'ธนาคารความดี: แก้ไขข้อมูลเทอม 2, ยกระดับความปลอดภัยคูปอง/RPC และเพิ่มระบบสแกน QR บันทึกความดี',
        description:
            'ปรับปรุงข้อมูลคะแนนความดีภาคเรียนที่ 2/2569 (Migration 590) พร้อมทริกเกอร์อัตโนมัติป้องกันการบันทึกผิดเทอม ปรับความสอดคล้องคะแนนพร้อมแลกกับคำขอแลกรางวัลที่รออนุมัติ ติดตั้งตารางเป้าหมายห้องเรียน (classroom_goals) และเพิ่มความปลอดภัยการแลกคูปองสิทธิ์พิเศษบนพอร์ทัลสาธารณะ รวมถึงเพิ่มปุ่มสแกน QR ในหน้าจัดการธนาคารความดี และโหมดบันทึกความดี/ความประพฤติในหน้าสแกนรับเข้าระบบ (ScanRecorder)',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'ธนาคารความดี',
            'คะแนนความดี',
            'Migration 590',
            'Term 2 Sync',
            'QR Scanner',
            'ScanRecorder',
        ],
        badge: 'bg-primary',
        items: [
            'Migration 590 & Active-Term Trigger: ปรับแก้ข้อมูลคะแนนความดีเดือนพฤศจิกายน 2569 ที่บันทึกเป็นเทอม 1 ให้เป็นเทอม 2 และเพิ่ม trigger conduct_scores_set_active_term เติมปีการศึกษา/ภาคเรียนปัจจุบันอัตโนมัติ รวมถึงปรับ get_top_heroes ให้หักยอดคำขอแลกรางวัลที่รออนุมัติตรงกับระบบธนาคารขยะ',
            'Classroom Goals & Privilege Security: ติดตั้งตาราง classroom_goals พร้อมฟังก์ชัน get_classroom_xp_sum ในฐานข้อมูลจริง ปิดช่องโหว่ RLS ของ privilege_redemptions และเพิ่มการยืนยันรหัสนักเรียนใน redeem_classroom_privilege และหน้าสาธารณะ /virtue-bank',
            'Conduct Helpers & UI Term Resolution: แยกฟังก์ชันคำนวณคะแนนความดีและตรวจรายการแลกรางวัล (isRewardDeductionRecord, computeVirtueSummary) เข้าสู่ conductHelpers.ts พร้อมดึงภาคเรียนปัจจุบันผ่าน termService.getActive() ใน ConductManagement, HallOfFame และ VirtuePassportModal',
            'QR Scanner & ScanRecorder Conduct Mode: เพิ่มปุ่มสแกน QR (<StudentQRScanner>) ใน ConductManagement RecordTab เพื่อเลือกชั้น/นักเรียนทันที และเพิ่มโหมด "ความดี / ความประพฤติ" ใน ScanRecorder พร้อมปุ่มเลือกด่วนและอัปเดต query cache อัตโนมัติ',
        ],
    },
    {
        version: 'v2.8.26',
        date: '25 พ.ย. 2569',
        title: 'ธนาคารขยะ: แก้ไขความถูกต้องโปรโมชั่น/สิทธิแลกรางวัล, ความปลอดภัย และเพิ่มระบบบันทึกทั้งห้อง + ใบสรุป A4',
        description:
            'แก้ไขโปรโมชั่นกล่องนมพับแบน x3 ให้จับคู่เฉพาะประเภทที่กำหนดพร้อมปรับสมดุลแต้มย้อนหลังในภาคเรียนที่ 2 รวมข้อมูลรางวัลซ้ำซ้อนโดยรักษาประวัติการแลก ปิดช่องโหว่สิทธิ์วงล้อเสี่ยงโชค เชื่อมต่อระบบสองกระเป๋า (แต้มขยะ + คะแนนความดี) บนพอร์ทัลผู้ปกครอง รวมถึงเพิ่มแท็บ "บันทึกทั้งห้อง" และใบสรุปรายงานธนาคารขยะรายบุคคลแบบพิมพ์ A4',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Waste Bank',
            'Promotions Scope',
            'Dual-Wallet RPC',
            'Classroom Batch Entry',
            'A4 Statement',
            'Migration 589',
        ],
        badge: 'bg-primary',
        items: [
            'Migration 589 & Promotion Rules: กำหนดขอบเขตโปรโมชั่นรายประเภท/วัน/เวลา (computeRowPromotionPoints) ป้องกันการคูณแต้มผิดประเภท พร้อม Check Constraint และปรับแก้แต้มย้อนหลังเฉพาะเทอม 2 อย่างปลอดภัย',
            'Reward Catalog & Lucky Spin Security: รวมรายการรางวัลซ้ำซ้อน 4 กลุ่มโดยย้าย FK คำขอแลกเดิมครบถ้วน และจำกัดสิทธิ์ record_waste_lucky_spin + RLS เฉพาะครู/ผู้ดูแลระบบ',
            'Parent Dual-Wallet & Light-Mode Compliance: เปลี่ยน WasteBankParentView ไปใช้ lookupStudent + claimByCode (ตรวจสอบทั้งแต้มขยะ คะแนนความดี และสต็อก), ปรับข้อความ TermBanner ยกยอดข้ามเทอม, แทนที่ confirm()/prompt() ด้วย Dialog/ConfirmDialog และย้าย HomeRightSidebar ไปใช้ wasteSummaryService + PersonAvatar',
            'Classroom Batch Entry (บันทึกทั้งห้อง): เพิ่มแท็บ ClassroomWasteBatchTab เลือกชั้น อ.1–ป.6 กรอกจำนวนรายประเภทแบบเรียลไทม์พร้อมคำนวณโปรโมชั่นรายช่อง ส่งข้อมูลทั้งห้องและอ่านสรุปเสียงภาษาไทย',
            'Printable Student Statement (พิมพ์สรุป A4): เพิ่ม WasteStatementDialog แสดงยอดยกมา แต้มเทอมนี้ ใช้แลกแล้ว คงเหลือพร้อมแลก และไทม์ไลน์รายการ+แลกรางวัลรายบุคคลพร้อมปุ่ม "พิมพ์สรุป" ในทุกมุมมองของ WasteStudentSummaryTab',
        ],
    },
    {
        version: 'v2.8.25',
        date: '16 พ.ย. 2569',
        title: 'สื่อแปลกลอนสุภาพ วรรณคดีลำนำ ป.4 (๗ บทเรียน)',
        badge: 'bg-primary',
        items: [
            'เปิดตัวสื่อการเรียนรู้เชิงโต้ตอบสำหรับแปลกลอนสุภาพและถอดความวรรณคดีลำนำ ชั้น ป.4 ครบทั้ง ๗ บทเรียนตามสารบัญแบบเรียน (สุดสาคร, น้ำผึ้งหยดเดียว, ระบำสายฟ้า, เรื่องเล่าจากพัทลุง, ดวงจันทร์ของลำเจียก, คมความคิด, เที่ยวเมืองพระร่วง) พร้อมระบบถอดคำประพันธ์รายวรรค/รายบท คลังคำศัพท์ยากพร้อมป๊อปอัปความหมาย เสียงอ่านคำกลอนและคำแปล TTS โหมดฝึกทักษะ และใบงานพิมพ์ A4 คู่บทเรียน',
        ],
    },
    {
        version: 'v2.8.24',
        date: '12 พ.ย. 2569',
        title: 'Thai Vocab Hub: แก้ไขเสียงอ่าน TTS และตรวจสอบอักขรวิธี 520 คำใน Reading Studio',
        description:
            'แก้ไขปัญหาเสียงอ่าน SpeechSynthesis ในรอบที่ 2 (เช่น ฉะเชิงเทรา อ่านว่า ฉะ-เชิง-เซาะ แก้ไขให้เป็น ฉะเชิงเซา) ด้วยระบบ continuous phonetic binding (buildTtsReading) และ syllable homophone mapping (cleanSyllableForSpeech) ป้องกันการย่นเสียงสระเอาโดดเป็นสระเอาะ พร้อมทั้งตรวจสอบและชำระอักขรวิธีคำศัพท์และคำอ่าน 520 คำ ลบสัญลักษณ์พินทุและการันต์ออกจากคำอ่านให้เป็นคำอ่านภาษาไทยมาตรฐาน สะกดตรงมาตรา และปรับปรุงหมวดคำราชาศัพท์ 100 คำให้ถูกต้องตามหลักสูตรประถมศึกษา ผ่านการทดสอบคุณภาพครบ 100%',
        type: 'fix',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Thai Vocab Hub',
            'Reading Studio',
            'SpeechSynthesis TTS',
            'Phonetics Fix',
            'Spelling Audit',
            'Royal Vocabulary',
        ],
        badge: 'bg-primary',
        items: [
            'แก้ไขปัญหาเสียงอ่าน SpeechSynthesis ในรอบที่ 2 (เช่น ฉะเชิงเทรา อ่านว่า ฉะ-เชิง-เซาะ แก้ไขให้เป็น ฉะเชิงเซา) ด้วยระบบ continuous phonetic binding buildTtsReading และ syllable homophone mapping (cleanSyllableForSpeech) ป้องกันการย่นเสียงสระเอาโดดเป็นสระเอาะ',
            'ตรวจสอบคำศัพท์และคำอ่าน 520 คำ: ลบสัญลักษณ์พินทุ \\u0e3a และตัวการันต์ \\u0e4c ออกจากคำอ่านให้เป็นคำอ่านภาษาไทยมาตรฐาน',
            'แก้ไขตัวสะกดตรงมาตรา (ก, ด, บ, น, ม, ย, ว, ง) ในคำอ่านทั้งหมด',
            'ปรับปรุงหมวดคำราชาศัพท์ 100 คำ แทนที่คำที่ไม่ถูกต้องด้วยคำราชาศัพท์แท้ตามหลักสูตรประถมศึกษา (เช่น ทรงงาน, พระราชดำรัส, กราบทูล, พระอังสา, พระขนง, พระปฤษฎางค์, พระเพลา, พระเขนย)',
            'ผ่านการทดสอบ Unit Tests ทั้งหมด 34/34 ชุด, Phonetics Tests 5/5, E2E Playwright, และ pnpm verify:game:all 12/12',
        ],
    },
    {
        version: 'v2.8.23',
        date: '12 พ.ย. 2569',
        title: 'ธนาคารขยะ: ระบบยกยอดแต้มสะสมข้ามภาคเรียน (Rollover & Cumulative Balance)',
        description:
            'แก้ไขปัญหาการแสดงผลแต้มธนาคารขยะเป็น 0 เมื่อเปิดภาคเรียนใหม่ (เทอม 2/2569) โดยปรับปรุง View waste_student_summary และ RPC ให้ยกยอดแต้มคงเหลือสุทธิจากภาคเรียนก่อนหน้า (เทอม 1) มาสมทบในภาคเรียนปัจจุบันอย่างโปร่งใส พร้อมแสดงที่มาของแต้ม (แต้มยกยอด + แต้มเทอมนี้) ตรวจสอบและคืนสิทธิ์แต้มให้นักเรียนทุกคนในโรงเรียน (31 คน) ให้สามารถแลกของรางวัลได้ตามสิทธิ์ 100%',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Waste Bank',
            'Points Rollover',
            'Cross-term Persistence',
            'Balance Fix',
            'Migration 587',
            'Student Balance Audit',
        ],
        badge: 'bg-primary',
        items: [
            'ระบบยกยอดแต้มข้ามภาคเรียน (Migration 587): ปรับปรุง View waste_student_summary ให้คำนวณแต้มสะสมและแต้มคงเหลือสุทธิ (available_points) แบบรวมทุกภาคเรียน โดยไม่ถูกตัดยอดเมื่อสลับเทอม',
            'แสดงที่มาของแต้มอย่างโปร่งใส: เพิ่มการคำนวณ carried_over_points (แต้มยกยอดจากเทอมก่อน) และ current_term_points_earned (แต้มเทอมปัจจุบัน) ใน View และตารางสรุปรายคน',
            'ตรวจสอบยอดนักเรียนทุกคน (31 คน): ยืนยันยอดคงเหลือถูกต้อง 100% คืนสิทธิ์ให้นักเรียน 26 คนที่มีแต้มสะสมจริง (เช่น ด.ญ.สรารัตน์ มฤกุล 470 แต้ม, ด.ช.รณชัย คำสุแพง 587 แต้ม)',
            'แก้ปัญหาสิทธิ์ Role Anon บนหน้าบอร์ดสาธารณะ: ปรับ View ให้ทำงานด้วยสิทธิ์ Aggregated Owner ป้องกันข้อผิดพลาด permission denied บนหน้า /waste-bank',
            'อัปเดตโมดอลแลกของรางวัล: ตรวจสอบและปลดล็อกการแลกรางวัลให้นักเรียนทุกคนที่มีแต้มพอ ไม่ติดแจ้งเตือนแต้มไม่เพียงพออีกต่อไป',
        ],
    },
    {
        version: 'v2.8.22',
        date: '12 พ.ย. 2569',
        title: 'Thai Vocab Hub: ขยายโรงละครฝึกอ่านคำยาก 520 คำ พร้อม 6 หมวดปราบเซียน',
        description:
            'ยกระดับโรงละครฝึกอ่านคำยากและคำราชาศัพท์สู่คลัง 520 คำ (เดิม 200 คำ) ครอบคลุม 6 หมวดเจาะลึก: คำที่มักอ่านผิด, คำสะกดยาก-การันต์ซับซ้อน, คำควบไม่แท้ (ทร=ซ), คำสะกดไม่ตรงมาตรา, คำยากชวนฝึก, และคำราชาศัพท์ พร้อมระบบป้ายเตือนจุดอ่านผิด (Warning Hint Callout), แท็บนับเลขไทยอัตโนมัติ, ระบบค้นหาคำด่วนในโรงละคร, และจอฉายห้องเรียนคมชัดทั้งมือถือและโปรเจกเตอร์',
        type: 'feature',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: [
            'Thai Vocab Hub',
            'Reading Studio Theater',
            '520 Words Expansion',
            '6 Reading Categories',
            'Warning Hint Callout',
            'Thai Numerals Auto Count',
            'Quick Search In Theater',
            'Classroom Projector',
        ],
        badge: 'bg-primary',
        items: [
            'ขยายคลังคำศัพท์โรงละครสู่ 520 คำ (เดิม 200 คำ): บรรจุครบทั้ง 6 หมวดเจาะลึก ได้แก่ คำที่มักอ่านผิด (100 คำ), คำสะกดยากและการันต์ซับซ้อน (100 คำ), คำควบไม่แท้ ทร=ซ (60 คำ), คำสะกดไม่ตรงมาตรา (60 คำ), คำยากชวนฝึก (100 คำ), และคำราชาศัพท์ (100 คำ)',
            'ระบบป้ายเตือนจุดอ่านผิด (Warning Hint Callout): แสดงป้ายข้อควรระวังสีอำพัน-ส้มบนหน้าจอโรงละคร แจ้งเตือนสระรูป/เสียงและจุดที่นักเรียนมักสับสน เช่น คำควบไม่แท้ อักษรนำ และการันต์ซับซ้อน พร้อมคำอธิบายจุดจำง่าย',
            'แท็บตัวกรองนับเลขไทยอัตโนมัติ (Dynamic Thai Numeral Badges): ป้ายนับจำนวนคำในแต่ละหมวดเป็นเลขไทยตามมาตรฐานระบบภาษาไทย พร้อมคำนวณและอัปเดตตามตัวกรองแบบเรียลไทม์',
            'ระบบค้นหาคำด่วนในโรงละคร (Quick Search & Filter): ช่องค้นหาคำศัพท์ภายในโรงละครเพื่อความรวดเร็วในการจัดกิจกรรมการเรียนรู้ในชั้นเรียนของครู',
            'รองรับหน้าจอทุกขนาด (Responsive & Projector-ready): ปรับขนาดตัวอักษรและระยะเว้นวรรคให้คมชัดทั้งบนสมาร์ตโฟน (360x800) และจอโปรเจกเตอร์ห้องเรียน (1280x720)',
            'ผ่านการทดสอบคุณภาพ 100%: ผ่านชุดทดสอบ unit tests ทั้งหมด 67 รายการ และผ่านการตรวจสอบมาตรฐาน verify:game:all 12 มิติ',
        ],
    },
    {
        version: 'v2.8.21',
        date: '11 พ.ย. 2569',
        title: 'ปฏิรูปความถูกต้องทางภาษาศาสตร์และชำระเนื้อหาวิชาภาษาไทยทั้งระบบ (Comprehensive Thai Language Subject Curation & Remediation)',
        description:
            'ดำเนินการตรวจสอบ ชำระจุดผิดพลาดทางภาษาศาสตร์ และปรับจูนคุณภาพเนื้อหาวิชาภาษาไทยอย่างครอบคลุมทุกคลังสื่อและเกม: (1) แก้ไขความเข้าใจผิดเรื่องจุดมหัพภาคท้ายประโยคในคลังวรรคตอน (thai-punctuation-hub) พร้อมเปลี่ยนเป็นชื่อหลักภาษาไทยทางการ (มหัพภาค, ปรัศนี, นขลิขิต, อัญประกาศ, ยัติภังค์, จุดไข่ปลา) และเพิ่มหมวดไม้ยมกกับไปยาล, (2) เพิ่มคำอ่านสัทอักษรไทยแท้ในคลังไวยากรณ์ (thai-grammar-hub) แทนที่ชื่อชนิดคำ และแก้เป้าหมายการ์ดในคลังประโยค (thai-sentence-hub) ให้แสดงคำจริงพร้อมแก้คำสะกดผิด, (3) ชำระฉันทลักษณ์และคู่สัมผัสสระ/มาตราตัวสะกดแท้ในคลังบทร้อยกรอง (thai-poetry-hub) ปรับคำขวัญให้มีสัมผัสคล้องจอง และแก้คำตกหล่นในคลังแต่งข้อความ (thai-writing-hub), (4) บูรณาการบทอาขยานกระทรวงศึกษาธิการแท้ (พฤษภกาสร, นิราศภูเขาทอง, ตนเป็นที่พึ่งแห่งตน ฯลฯ) และนิทานพื้นบ้านไทยแท้ (ปลาบู่ทอง, สังข์ทอง, ไกรทอง) ลงสู่คลังวรรณคดี (thai-literature-hub) พร้อมแก้นิยามแม่ ก กา ในคลังอักษรไทย (thai-script-hub), (5) ปรับปรุงเกม Battle City เชื่อมต่อ KAMPAI SDK, รองรับ KampaiVersus, ปรับเป็นธีมสว่าง และเปลี่ยนเป้าหมายสะกดคำเป็นคำศัพท์ภาษาไทย ป.4–ป.6',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Subject Curation', 'Orthography Fixes', 'Royal Society Standards', 'Ministry Curriculum', 'Battle City Thai', 'Prosody & Rhymes', 'Punctuation Facts'],
        badge: 'bg-primary',
        items: [
            'คลังเครื่องหมายวรรคตอน (thai-punctuation-hub): ขจัดความเข้าใจผิดเรื่องจุดท้ายประโยคภาษาไทย นำชื่อหลักภาษาไทยทางการมาใช้ 100% พร้อมเพิ่มหมวดไม้ยมก ( ๆ ) และไปยาล ( ฯ / ฯลฯ )',
            'คลังไวยากรณ์และประโยค (thai-grammar-hub & thai-sentence-hub): เติมคำอ่านสัทอักษรไทยแท้สำหรับระบบเสียง TTS และปรับการ์ดคำให้แสดงคำเป้าหมายจริงที่ไม่ซ้ำคำว่า "ประธาน"/"กริยา" พร้อมแก้ "เปิดเว้าแรก" ➔ "เปิดวันแรก"',
            'คลังบทร้อยกรองและการเขียน (thai-poetry-hub & thai-writing-hub): จัดระเบียบฉันทลักษณ์กลอนและคู่สัมผัสสระ/ตัวสะกดที่ถูกต้อง 100% ปรับคำขวัญให้มีสัมผัส และแก้คำตกหล่น "ฉันกางร่มไปกับแม่"',
            'คลังวรรณคดีและอักษรไทย (thai-literature-hub & thai-script-hub): บรรจุบทอาขยานหลักสูตร สพฐ. จริง 10 บท และนิทานพื้นบ้านไทยแท้ 9 เรื่อง พร้อมแก้ข้อผิดพลาดแม่ ก กา (ไม่มีตัวสะกด) และลบคำผิด "ยาวน์"',
            'ปรับปรุงเกม Battle City: เชื่อมต่อ KAMPAI SDK, รองรับ KampaiVersus 2 ผู้เล่น, ปรับเป็น Light theme และเปลี่ยนเป็นคำศัพท์ภาษาไทย ป.4–ป.6 ผ่านการตรวจ verify:game:all 12 มิติ และทดสอบ 3 viewports',
            'ผ่านการทดสอบคุณภาพ 100%: ผ่านชุดทดสอบ unit tests ทั้งหมด 67 รายการ (tests/thai-subject/ 33 ข้อ + tests/thai-vocab-hub/ 34 ข้อ) และผ่านการบิลด์ Vite production',
        ],
    },
    {
        version: 'v2.8.20',
        date: '11 พ.ย. 2569',
        title: 'ปลดล็อกเพดานคำศัพท์ 6,528 คำ พร้อมป้ายนับจำนวนคำในแต่ละหมวดหมู่ (Unclamped Vocab Catalog & Dynamic Word Count Badges)',
        description:
            'ปลดล็อกขีดจำกัดการแสดงผลเดิม 150 คำในหน้าแสดงผลและการเล่นอ่านอัตโนมัติ (Autoplay) ให้รองรับคำศัพท์เต็มจำนวนทุกหมวดหมู่ พร้อมเพิ่มป้ายแสดงจำนวนคำศัพท์เด่นชัดบนการ์ดหมวดหมู่ (.hc-count-badge) ในหน้าฮับหลัก แสดงจำนวนคำแบบเรียลไทม์ตามตัวกรองระดับชั้น และผสานคำศัพท์พื้นฐานจาก 4 แหล่งข้อมูล สพฐ. เข้าสู่ 18 หมวดหมู่อย่างสมบูรณ์ ขยายคลังคำศัพท์ที่อนุมัติเป็น 6,528 คำ',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Unclamped Catalog', 'Word Count Badges', '6,528 Words', 'Dynamic Grade Filter', 'Pedagogical Ingestion', 'Classroom-first'],
        badge: 'bg-primary',
        items: [
            'ปลดล็อกเพดาน 150 คำ (Unclamped Word Limit): ปรับปรุง getApprovedWords() ใน game.js ให้ดึงและแสดงคำศัพท์ที่อนุมัติทั้งหมดโดยไม่มีการตัดทอน slice(0, 150) ทำให้ระบบอ่านอัตโนมัติและกริดการ์ดแสดงผลครบ 100%',
            'ป้ายบอกจำนวนคำในแต่ละหมวด (.hc-count-badge): แสดงตัวเลขนับคำเด่นชัดบนการ์ดหมวดหมู่ในหน้าหลัก เช่น "๒,๒๙๓ คำ", "๕๘๕ คำ", "๓๔๐ คำ" พร้อมระบบคำนวณและอัปเดตตัวเลขอัตโนมัติเมื่อเปลี่ยนตัวกรองระดับชั้น ป.1-ป.6',
            'บูรณาการคำศัพท์ใหม่ครบทั้ง 2,531 รายการ: นำเข้าคำศัพท์จากไฟล์ Word และ PDF บัญชีคำพื้นฐาน สพฐ. ครบทุกคำโดยไม่จำกัดเพดาน จำแนกเข้าสู่หมวดภาษาพาที (2,293 คำ), คำยาก (585 คำ), คำควบกล้ำ (340 คำ), และหมวดอื่น ๆ รวม 18 หมวดหมู่',
            'ขยายคลังคำศัพท์ที่อนุมัติสู่ 6,528 คำ: คอมไพล์ data.js เรียบร้อย พร้อมระบบแบ่งเรนเดอร์ทีละชุด (Progressive 24-card batching) ลื่นไหล ไม่สะดุดบนอุปกรณ์จอสัมผัสและหน้าจอทุกขนาด',
            'ผ่านการทดสอบคุณภาพ 100%: ผ่านชุดทดสอบอัตโนมัติครบ 34 รายการใน tests/thai-vocab-hub/ และผ่านการตรวจสอบมาตรฐาน verify:game:all 12 มิติ',
        ],
    },
    {
        version: 'v2.8.19',
        date: '11 พ.ย. 2569',
        title: 'นวัตกรรมโรงละครฝึกอ่านคำยากและคำราชาศัพท์ (Thai Reading Studio Theater) พร้อมหมวดหมู่ใหม่ 200 คำแจกพยางค์ลูกกวาด สังเคราะห์เสียง Web Audio & Speech',
        description:
            'เพิ่มหมวดหมู่ใหม่ "📖 ฝึกอ่านคำยากและราชาศัพท์" (reading-studio) คัดสรร 200 คำศัพท์ (100 คำยาก ป.4-ป.6 + 100 คำราชาศัพท์) พร้อมเปิดตัวโรงละครฝึกอ่านจอใหญ่ (Reading Studio Theater) สำหรับฉายจอโปรเจกเตอร์และสมาร์ตบอร์ด: แอนิเมชัน 3 จังหวะสะกดอ่าน (คำเต็ม ➔ คลี่พยางค์ลูกกวาดแยกสีสลับอัตโนมัติ ➔ ความหมาย คำแปลสามัญ ตัวอย่างประโยค และภาพประกอบ), ระบบเสียงสังเคราะห์ Pop/Chime ผ่าน Web Audio API และอ่านออกเสียงไทยผ่าน Web Speech API ควบคุมด้วย Spacebar และป้ายกำกับ 📖 ฝึกอ่าน บนการ์ดคำศัพท์',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Reading Studio Theater', 'Syllable Breakdown', 'Royal Vocabulary', 'Difficult Words', 'Web Audio API', 'Classroom Projector'],
        badge: 'bg-primary',
        items: [
            'หมวดหมู่ใหม่ "ฝึกอ่านคำยากและราชาศัพท์" (reading-studio): คัดสรร 200 คำศัพท์คุณภาพที่มีคำอ่านแยกพยางค์ชัดเจน พร้อมแท็บตัวกรอง ทั้งหมด (๒๐๐) / คำยาก (๑๐๐) / คำราชาศัพท์ (๑๐๐)',
            'โรงละครฝึกอ่านจอใหญ่ (Reading Studio Theater Screen): ตัวอักษรคมชัดสูง clamp(72px, 14vw, 140px) บนพื้นขาวสไตล์ไวท์บอร์ด เห็นชัดเจนจากระยะ 3–5 เมตร ขับเคลื่อนด้วยแอนิเมชัน 3 จังหวะควบคุมด้วย Spacebar',
            'บล็อกพยางค์ลูกกวาด (Candy Syllable Chips): คลี่คลายคำอ่านออกเป็นก้อนพยางค์สลับสีพาสเทลสดใส (ฟ้า, ชมพู, ทอง, เขียว, ม่วง) สามารถคลิกฟังเสียงอ่านเฉพาะพยางค์ซ้ำได้',
            'ระบบเสียง 2 มิติ (Dual Audio Engine): สังเคราะห์เสียง Pop ดีดตัวและ Chime สรุปผลความหมายผ่าน Web Audio API พร้อมเสียงอ่านแจกลูกคำและคำแปลผ่าน Web Speech API',
            'การเชื่อมโยงการ์ดคำศัพท์ (Badge Integration): แสดงป้าย 📖 ฝึกอ่าน บนการ์ดคำศัพท์ในหมวด reading-studio, difficult และ royal คลิกเพื่อเปิดโรงละครพร้อมคำนั้นทันที',
        ],
    },
    {
        version: 'v2.8.18',
        date: '11 พ.ย. 2569',
        title: 'บูรณาการคลังคำศัพท์ใหม่ 4 แหล่ง สู่ระบบ Thai Vocab Hub (3,797 คำ 17 หมวดหมู่)',
        description:
            'สกัด คัดกรองคำซ้ำ ตรวจสอบคำผิดจาก OCR และผสานคำศัพท์ภาษาไทยใหม่จาก 4 แหล่งข้อมูลหลัก (บัญชีคำพื้นฐาน สพฐ. ป.๑–ป.๖ รวม 4,048 รายการ) เข้าสู่ระบบ Thai Vocab Hub: (1) กรองคำซ้ำกับฐานข้อมูลเดิม 932 คำ (ข้ามทันทีตามหลัก Deduplication ไม่สร้างภาระซ้ำซ้อน), (2) ตรวจสอบและชำระคำผิด/สระแตกจาก OCR ตามพจนานุกรมฉบับราชบัณฑิตยสภา ๒๕๕๔ (กบในกะลาครอบ, กิ้งก่าได้ทอง, กำจัด, กำนัล, จ้าละหวั่น, ฌาน, สึนามิ, อภิปราย, สปาเกตตี, ปลาบปลื้ม, ตั๊กแตน), (3) สังเคราะห์องค์ความรู้ทางภาษาศาสตร์ครบถ้วน 100% (คำอ่านสัทอักษรไทย, ความหมายกระชับสำหรับเด็กประถม, ชนิดของคำ, ตัวชี้วัดกลุ่มสาระภาษาไทย, อิโมจิสื่อความหมาย, ประโยคตัวอย่างแท้ที่ไม่มี placeholder), (4) จำแนกคำเข้าสู่ 17 หมวดหมู่ตามหลักไวยากรณ์และสาระการเรียนรู้ ขยายคลังคำศัพท์ที่อนุมัติเป็น 3,797 คำ',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Multi-source Ingestion', 'Deduplication', 'Royal Institute Thai Orthography', 'Pedagogical Enrichment', 'Zero Placeholders', 'Classroom-first'],
        badge: 'bg-primary',
        items: [
            'สกัดและประมวลผลคำศัพท์ 4 แหล่งข้อมูล: Word ป.1-6 (fae20491, 86b9b2fe, b5e26ef6) และ PDF บัญชีคำพื้นฐาน สพฐ. ป.4 รวม 4,048 คำ',
            'ระบบตรวจข้ามคำเดิม 100% (Strict Deduplication): กรองคำที่ระบบมีอยู่แล้ว 932 คำออก ไม่สร้างความซ้ำซ้อนในคลังคำ',
            'ชำระคำเพี้ยน/สระแตกจาก OCR 100%: แก้ไข กบในกะลำครอบ ➔ กบในกะลาครอบ, กิ้งกำไดท้อง ➔ กิ้งก่าได้ทอง, ฌำณ ➔ ฌาน, สึ นามิ ➔ สึนามิ, อภิปาย ➔ อภิปราย',
            'ผสานเนื้อหาการเรียนรู้ครบทุกมิติ (Pedagogical Enrichment): เพิ่มคำอ่าน, ความหมายเข้าใจง่ายสำหรับเด็ก, ชนิดของคำ, ตัวชี้วัด, อิโมจิ และประโยคตัวอย่างบริบทจริงโดยไม่มีคำสำเร็จรูป',
            'ขยายคลังคำศัพท์ที่อนุมัติเป็น 3,797 คำ ครบทั้ง 17 หมวดหมู่ ผ่านการทดสอบ Unit Tests 31/31 รายการ และผ่านการตรวจ verify:game:all 12 มิติ',
        ],
    },
    {
        version: 'v2.8.17',
        date: '11 พ.ย. 2569',
        title: 'ปฏิรูปและคัดกรองฐานข้อมูลคำศัพท์วิชาภาษาไทย 17 หมวดหมู่ 3,400 คำ (Thai Language Subject Comprehensive Curation & Category Integrity)',
        description:
            'ตรวจสอบ ชำระ และยกระดับคุณภาพฐานข้อมูลคำศัพท์วิชาภาษาไทยครบทั้ง 17 หมวดหมู่ (รวม 3,400 คำ หมวดละ 200 คำเป๊ะ) อิงมาตรฐานพจนานุกรมฉบับราชบัณฑิตยสภาและหลักสูตรแกนกลางกลุ่มสาระการเรียนรู้ภาษาไทยระดับประถมศึกษา (K-6): (1) แก้ไขข้อเท็จจริงทางอักขรวิธีและภาษาศาสตร์ (ลบอักษรเทวนาครีในคำไวพจน์, สะกด กะพริบ ถูกต้อง, จัดกลุ่มสระ อำ ไอ ใอ เอา เข้าแม่ ก กา ตามหลักไวยากรณ์), (2) ย้ายคำที่ผิดหมวดหมู่สู่หมวดที่ถูกต้อง (ตัดคำควบเทียม โศกา/มลาสา/โศก เติมคำควบแท้ กวัก/ตรอก/ขวาน; ตัด สกปรก/สคราญ/ขโมย/เผชิญ/ผสม ออกจากอักษรนำ เติม ตวาด/ขมุกขมัว/เขย่า/กนก/ตลับ; ตัดกริยา ตอนกิ่ง/ใบงาน ออกจากลักษณนาม เติม หยด/แพ; แก้ไขคำพ้องรูป homograph กรี (กฺรี/กะ-รี) และคำพ้องเสียง เซ็น/เซน, ธาตุ/ทาส), (3) ปรับคำยาวและหัวข้อหลักสูตรในหมวดบทเรียนและ ป.5 ให้กระชับเป็นคำศัพท์เดี่ยวที่เหมาะสมกับการเรียนรู้, (4) ชำระนิยามคำตรงข้าม 50 คำ และแต่งประโยคตัวอย่างการใช้คำใหม่เอี่ยมกว่า 1,900 ประโยค ปลดระวางประโยคแม่แบบเดิม 100% สู่บริบทการเรียนรู้ที่มีชีวิตชีวา',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Curriculum Curation', 'Royal Institute Thai Orthography', 'Zero Placeholders', 'Category Integrity', 'Classroom-first'],
        badge: 'bg-primary',
        items: [
            'แก้ไขข้อผิดพลาดทางอักขรวิธี 100%: ปวัน (synonyms #29), กะพริบ (misspelled), แม่ ก กา สำหรับสระเกิน (spelling.json), และเหตุผลคำเป็นของ สระเอา (livedead.json)',
            'จัดระเบียบหมวดหมู่ถูกต้องตามหลักภาษาไทย (Category Accuracy): ตรวจสอบคำควบกล้ำแท้/ไม่แท้, อักษรนำจริงตามเสียงวรรณยุกต์, ลักษณนามแท้ (หยด, แพ) และคำพ้องรูปพ้องเสียงคู่แท้ (กรี, เซ็น/เซน, ธาตุ/ทาส)',
            'ปรับลดความยาวข้อความสมรรถนะยาวสู่คำศัพท์แท้ (Rationalize Competency Phrases): เปลี่ยนคำยาวกว่า 15 ตัวอักษร เช่น การคิดอย่างมีวิจารณญาณ, การคิดเชิงระบบ, การรู้เท่าทันสื่อ ➔ คำศัพท์แท้ที่กระชับและตรงตามบทเรียน',
            'ชำระประโยคตัวอย่างใหม่ 100% (Zero Placeholders): แทนที่ประโยคแม่แบบเดิมกว่า 1,900 คำ ด้วยประโยคตัวอย่างภาษาไทยที่หลากหลาย สมวัย มีชีวิตชีวา สอดคล้องกับความหมายและหน้าที่ของคำ',
            'ผ่านการตรวจสอบระบบ 100%: อนุมัติ 200 คำครบทั้ง 17 หมวด (รวม 3,400 คำ), คอมไพล์ data.js สมบูรณ์, ผ่าน verify:game:all 12 checks และชุดทดสอบ unit test 10 รายการ',
        ],
    },
    {
        version: 'v2.8.16',
        date: '11 พ.ย. 2569',
        title: 'สตูดิโอถอดรหัสตัวสะกดไม่ตรงมาตรา & วงล้อคำพ้องเสียงแฝด (Irregular Spelling Decoder Hub & Sound Twin Matrix)',
        description:
            'ยกระดับการเรียนรู้การสะกดและการอ่านคำไม่ตรงมาตราสำหรับนักเรียนระดับประถมศึกษา (K-6) ครบวงจร 3 นวัตกรรมสื่อ: (1) โหมดแว่นสแกนเสียงอ่าน Phonetic X-Ray บนการ์ดคำศัพท์หมวดมาตราตัวสะกด แสดงป้ายเสียงแม่ตรง [ด], [น], [บ], [ก] และคำอ่านเทียบเคียงแบบเรียลไทม์ พร้อมปุ่มเปิดโรงละครถอดหน้ากากตัวสะกด, (2) วงล้อคำพ้องเสียงแฝดรูปต่าง (Sound Twin Matrix) รวบรวม 8 ตระกูลเสียงแฝดสำคัญ (กาน, พุด, บาด, สัน, พัน, กด, จัน, บด) แสดงการเปรียบเทียบรูปสะกด ความหมาย และเสียงอ่าน side-by-side, และ (3) ลานประลองปราสาท 4 ตระกูลเสียง (4 Castles Sorting Challenge) เกมฝึกคัดแยกคำศัพท์เข้าสู่ปราสาทแม่กด, แม่กน, แม่กบ, แม่กก พร้อมระบบคอมโบและเสียง Web Audio API',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Spelling Decoder', 'Phonetic X-Ray', 'Sound Twin Matrix', '4 Castles Challenge', 'Royal Institute Thai Orthography', 'Classroom-first'],
        badge: 'bg-primary',
        items: [
            'โหมดแว่นสแกนเสียงอ่าน X-Ray (Phonetic X-Ray Scanner): สวิตช์เปิด/ปิดบนแถบเครื่องมือหมวดมาตราตัวสะกด แสดงป้ายเสียงแม่ตรง [ด], [น], [บ], [ก] เหนือตัวสะกดไม่ตรงมาตรา และคำอ่านกำกับทันที ลดภาระการจำ (Cognitive Load) ของเด็กขณะอ่านการ์ด',
            'ปุ่มลัดถอดหน้ากากบนการ์ด (Direct Unmask Pill): การ์ดคำที่มีตัวสะกดไม่ตรงมาตรามีปุ่ม ✨ ถอดหน้ากาก เปิดโรงละครสแกนคำนั้นได้ทันทีโดยไม่รบกวนการพลิกการ์ด',
            'วงล้อคำพ้องเสียงแฝด (Sound Twin Matrix): รวม 8 ตระกูลเสียงแฝดยอดนิยมในภาษาไทย พร้อมการ์ดเปรียบเทียบรูปเขียน ความหมาย และปุ่มกดฟังเสียงสังเคราะห์ Web Speech API',
            'ลานประลองปราสาท 4 ตระกูลเสียง (4 Castles Sorting Challenge): มินิเกมโต้ตอบทดสอบความรู้การจำแนกคำศัพท์เข้าสู่ 4 ปราสาทมาตรา (แม่กด สีส้ม, แม่กน สีเขียว, แม่กบ สีม่วง, แม่กก สีแดง) พร้อมระบบคะแนนและเสียงตอบรับทันที',
            'ผ่านการตรวจสอบระบบ 100%: ผ่านชุดทดสอบ Playwright ครบทั้ง 4 โมดูล, ผ่าน verify:game:all 12 checks + 3 viewports (360x800, 768x1024, 1280x720) และ pnpm build ผ่านสมบูรณ์',
        ],
    },
    {
        version: 'v2.8.15',
        date: '11 พ.ย. 2569',
        title: 'โรงละครถอดหน้ากากตัวสะกด (Consonant Mask-Off Studio UI & Theater Animation)',
        description:
            'พัฒนานวัตกรรมสื่อการสอนโรงละครถอดหน้ากากตัวสะกด (Thai Consonant Mask-Off Studio) ใน Thai Vocab Hub เพื่อฝึกฝนและถอดรหัสคำศัพท์ที่มีตัวสะกดไม่ตรงมาตรา 4 แม่หลัก (แม่กด, แม่กน, แม่กบ, แม่กก) รวม 200 คำ ผ่านแอนิเมชัน 3 ขั้นตอน: (1) Step 1: คำรูปจริงพร้อมตัวสะกดสวมหน้ากากปริศนา (Masked Surface Consonant), (2) Step 2: แว่นสแกนเสียง X-Ray ตรวจจับคลื่นเสียงแม่ตรง (X-Ray Scanner Beam & Sound Hint), และ (3) Step 3: ถอดหน้ากากแปลงร่างเป็นเสียงแม่ตรงสีทองเปล่งประกาย พร้อมแสดงคำอ่านในวงเล็บและเสียงอ่านแจกลูกคำด้วย Web Speech API',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Spelling Decoder', 'Consonant Mask-Off', 'Interactive Theater', 'Web Audio', 'Web Speech Phonics', 'Classroom-first'],
        badge: 'bg-primary',
        items: [
            'โรงละครถอดหน้ากาก 3 ขั้นตอน (3-Step Mask-Off Studio): Step 1 รูปเขียนจริงพร้อมหน้ากากปริศนา ➔ Step 2 ลำแสงแว่นสแกนเสียง X-Ray ➔ Step 3 ถอดหน้ากากแปลงร่างเป็นเสียงแม่ตรงสีทอง พร้อมคำอ่านในวงเล็บ',
            'สถาปัตยกรรม Classroom-First 220px: ตัวอักษรเวทีขนาด clamp(100px, 18vw, 220px) คมชัดมองเห็นชัดเจนจากระยะ 5–8 เมตร พร้อมควบคุมผ่านปุ่ม Spacebar และคีย์บอร์ด',
            'ระบบเสียง Web Audio API และ Web Speech API: สังเคราะห์เสียง Whoosh ระหว่างเปลี่ยนสเต็ป, ลำแสงสแกน X-Ray และระฆังเวทมนตร์ (Magic Sparkle Chime) พร้อมอ่านสะกดแจกลูกคำภาษาไทยชัดถ้อยชัดคำด้วย Web Speech API',
            'รองรับ 4 มาตราตัวสะกดและคำตัวอย่าง 200 คำ: แถบเลือกมาตรา แม่กด (80 คำ), แม่กน (50 คำ), แม่กบ (40 คำ), แม่กก (30 คำ) พร้อมชิปเลือกคำศัพท์และเลื่อนตำแหน่งอัตโนมัติ',
            'ผ่านการทดสอบ Playwright และ Zero Horizontal Overflow: ยืนยันผ่านการทดสอบเบราว์เซอร์อัตโนมัติ ทั้งบนหน้าจอมือถือ 360x800 และจอโปรเจกเตอร์ 1280x720 พร้อม touch targets ขนาด ≥ 44x44px',
        ],
    },
    {
        version: 'v2.8.14',
        date: '11 พ.ย. 2569',
        title: 'ยกระดับคุณภาพคลังคำภาษาต่างประเทศ 100% ตามเกณฑ์ราชบัณฑิตยสภาและหลักสูตรประถม (Thai Vocab Hub Deep Loanwords Curation)',
        description:
            'ตรวจสอบและยกระดับคุณภาพคลังคำศัพท์หมวด "คำภาษาต่างประเทศ" (loanwords) ทั้ง 200 คำอย่างละเอียด: (1) คัดกรองคำไทยแท้และคำประสมออก 21 คำ (เช่น ข้าวเหนียวมะม่วง, เครื่องซักผ้า, ตู้เย็น, พัดลม) พร้อมขจัดคำแบรนด์/คำสแลงที่ไม่ตรงหลักสูตรประถมออก (ลอนดรี, เซ็นทรัล, ฮู้ด, สนีกเกอร์, ปริ้นต์) แทนที่ด้วยคำยืมตรงหลักสูตร ป.4–ป.6 จากตระกูลภาษาเขมร ชวา-มลายู จีน และอังกฤษ (กุญแจ, ทุเรียน, บำเพ็ญ, อั่งเปา, ซีอิ๊ว, โคล่า), (2) ปรับปรุงการสะกดคำทับศัพท์ตามพจนานุกรมคำยืมราชบัณฑิตยสภา 100% (สปาเกตตี, คาปูชิโน, เอสเปรสโซ, รีโมต), (3) ระบุรหัสภาษาต้นทาง (origin_lang) ถูกต้องครบทั้ง 200 คำ ขจัดค่า "other" เหลือ 0 คำ, และ (4) เขียนประโยคตัวอย่างการใช้คำในบริบทการเรียนรู้ใหม่ครบทั้ง 129 คำ ขจัดเทมเพลตซ้ำซาก',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Loanwords Curation', 'Royal Society Orthography', 'Curriculum Standards', 'Zero Placeholder', 'Zero Collision'],
        badge: 'bg-primary',
        items: [
            'ขจัดคำไทยแท้ คำสแลง และชื่อการค้าออก 27 คำ: คัดกรองคำไทยแท้ คำประสม และคำที่ไม่ตรงหลักสูตรประถมออก เช่น ข้าวเหนียวมะม่วง, เครื่องซักผ้า, ตู้เย็น, ลอนดรี, เซ็นทรัล, ฮู้ด, สนีกเกอร์ ฯลฯ',
            'ทดแทนด้วยคำยืมแท้ตรงตามหลักสูตร ป.4–6 ครบทุกตระกูลภาษา: เติมคำยืมภาษาเขมร ชวา-มลายู จีน และอังกฤษ เช่น กุญแจ, ทุเรียน, บำเพ็ญ, อั่งเปา, ซีอิ๊ว, โคล่า, โซดา, โกโก้, แฮม, เบคอน, สุกี้, ฮะเก๋า, พุดดิง, บูต, สูท, ริบบิ้น, แจ็กเกต, เต็นท์, เดรส, สเวตเตอร์, ปลั๊ก, เซฟ, พรินเตอร์, โปรเจกเตอร์, มอนิเตอร์, เทนนิส, ภัตตาคาร',
            'สะกดคำทับศัพท์ถูกต้องตามเกณฑ์ราชบัณฑิตยสภา 100%: ปรับแก้ สปาเกตตี (ไม่ใช้ไม้ตรี), คาปูชิโน (ไม่ใช้ไม้เอก), เอสเปรสโซ (ไม่ใช้ไม้โท), รีโมต (ต สะกด)',
            'ระบุรหัสภาษาต้นทางครบ 200 คำ (Zero "other"): จำแนกภาษาอังกฤษ (113), จีน (25), บาลี-สันสกฤต (21), เขมร (13), อิตาลี (7), ฝรั่งเศส (6), ญี่ปุ่น (6), เกาหลี (3), ชวา-มลายู (2), ละติน (2), ดัตช์ (1), ตุรกี (1)',
            'เขียนประโยคตัวอย่างใหม่แทนที่เทมเพลตเดิมครบ 129 คำ: แต่งประโยคตัวอย่างการใช้คำในบริบทชีวิตประจำวันและการเรียนรู้สมวัยประถมศึกษา ขจัดข้อความ placeholder "คุณครูสอนให้นักเรียนเข้าใจความหมายของ..." ออกทั้งหมด 100%',
            'ผ่านการตรวจสอบ build:vocab, zero collision, และ verify:game:all: โครงสร้างข้อมูล 3,400 คำครบถ้วนและผ่านการตรวจเกมทุกข้อ',
        ],
    },
    {
        version: 'v2.8.13',
        date: '11 พ.ย. 2569',
        title: 'แก้ไขตำแหน่งสระบนสำหรับคำควบกล้ำและอักษรนำ 100% ตามอักขรวิธีไทย (Thai Vowel Morph Cluster & Leading Consonant Alignment Fix)',
        description:
            'แก้ไขปัญหาสระบน (สระอิ, ไม้หันอากาศ, ไม้ไต่คู้) วางเยื้องไม่ตรงพยัญชนะในคำที่มีพยัญชนะต้น 2 ตัว (คำควบกล้ำและอักษรนำ เช่น เพลิง, เพลิน, ขยัน, เสร็จ, เหม็น): ปรับปรุงโครงสร้าง DOM ภายในโรงละครสระแปลงร่าง (Thai Vowel Morph Studio) ให้แยกพยัญชนะต้นตัวนำ (leading initial) ออกจากพยัญชนะต้นตัวที่ ๒ ซึ่งเป็นตัวรับสระบน (target initial) เพื่อให้สระบนเกาะอยู่เหนือกึ่งกลางพยัญชนะต้นตัวที่ ๒ อย่างถูกต้อง 100% ตามกฎอักขรวิธีไทยของราชบัณฑิตยสภา โดยมีค่าเบี่ยงเบนแนวนอนต่ำกว่า 1.5px และระยะห่างแนวตั้งแนบสนิท 1–4px ครบถ้วนทั้ง 200 คำ',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Vowel Morph', 'Consonant Clusters', 'Thai Orthography', 'Sub-pixel Alignment', 'Classroom-first'],
        badge: 'bg-primary',
        items: [
            'แยกโครงสร้างพยัญชนะต้นควบกล้ำ/อักษรนำ (Cluster DOM Split Architecture): ปรับ renderStage() ให้แยก leadingInitials (เช่น "พ" ใน "เพลิง" หรือ "ข" ใน "ขยัน") ออกมาแสดงผลนอกสล็อต และให้เฉพาะ targetInitial (เช่น "ล" หรือ "ย") อยู่ในสล็อตเพื่อรับสระบน ทำให้ตำแหน่งสระบนไม่ถูกเฉลี่ยไปที่ตัวแรกหรือช่องว่างระหว่างตัวอักษร',
            'ถูกต้องตามหลักอักขรวิธีไทย 100% (Royal Institute Thai Orthography Standard): สอดคล้องกับระเบียบราชบัณฑิตยสภาที่กำหนดให้สระบนและวรรณยุกต์วางอยู่บนพยัญชนะต้นตัวที่ ๒ เสมอในคำควบกล้ำและอักษรนำ',
            'สอดคล้องทุกสเต็ปการสอน (Seamless 3-Step Consistency): อัปเดตโครงสร้างทั้ง Step 1 (พยัญชนะ+สระ), Step 2 (ตัวสะกดเข้า), และ Step 3 (แปลงร่าง/ลดรูป) ให้ตัวอักษรอยู่นิ่ง ไม่กระโดดข้ามสล็อตระหว่างเปลี่ยนสเต็ป',
            'ตรวจวัดพิกัดระดับพิกเซลผ่านการทดสอบจริง (Real-Screen Sub-pixel Precision Verification): ยืนยันผลผ่านการทดสอบ Playwright Headless Chrome ตรวจวัดระยะแนวนอน (hOffset ≤ 1.5px) และแนวตั้ง (1–4px) ครบทุกกลุ่มคำศัพท์ พร้อมผ่านการตรวจสอบ 3 viewports (360x800, 768x1024, 1280x720)',
        ],
    },
    {
        version: 'v2.8.12',
        date: '11 พ.ย. 2569',
        title: 'ปรับตำแหน่งสระบนแนบสนิท 100% และขยายขนาดเวทีสระแปลงร่างเป็น 220px (Thai Vowel Morph 100% Diacritic Alignment & Classroom-First 220px Upsize)',
        description:
            'ยกระดับความแม่นยำด้านอักขรวิธีและทัศนวิสัยในโรงละครสระแปลงร่าง (Thai Vowel Morph Studio): (1) ปรับสระบน (สระอิ, ไม้หันอากาศ, ไม้ไต่คู้) ให้วางแนบสนิทเหนือพยัญชนะต้นด้วยระยะช่องไฟสมบูรณ์แบบ 1–2px แก้ปัญหาสระลอยสูงเกินไปในอากาศ และปรับชดเชยกึ่งกลางแนวนอน (Horizontal Center Offset) ให้อยู่กึ่งกลางหัวพยัญชนะต้นด้วยความแม่นยำระดับซับพิกเซล (≤ 1.5px) พร้อมระบบตรวจจับพยัญชนะหางยาว (ป, ผ, ฝ, ฟ) เพื่อชดเชยหลบหางอัตโนมัติ, (2) ขยายขนาดตัวอักษรบนเวทีโรงละครสำหรับฉายจอโปรเจกเตอร์และหน้าจอใหญ่ขึ้น ~47% จากเดิมสูงสุด 150px เป็น 220px (clamp(100px, 18vw, 220px)) พร้อมขยายขนาดเวทีและกล่องสมการแจกลูกคำให้อ่านง่าย ชัดเจนเต็มตาจากระยะ 5–8 เมตรตามหลัก Classroom-First',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Vowel Morph Typography', 'Diacritic Alignment', 'Classroom Projector', 'Classroom-first', 'Sub-pixel Precision'],
        badge: 'bg-primary',
        items: [
            'จัดตำแหน่งสระบนแนบสนิท (100% Precision Diacritic Baseline): ปรับระดับสระบน (--mark-top: 0.18em–0.21em) ให้สระอิวางแนบชิดติดกับยอดพยัญชนะต้นพอดี (Gap = 1–2px) หมดปัญหาสระลอยคว้างสูงในอากาศ',
            'ปรับสมดุลกึ่งกลางแนวนอน (Sub-pixel Center Alignment): ปรับชดเชยออฟเซ็ตแนวนอนตามรูปทรงสระ (--mark-offset-x: 0.16em–0.28em) แก้ปัญหาสระอิและไม้ไต่คู้เอียงเยื้องไปทางซ้าย ให้อยู่กึ่งกลางหัวพยัญชนะต้นอย่างสมดุล (Offset ≤ 1.5px)',
            'รองรับพยัญชนะหางยาวอัตโนมัติ (Tall Consonant Auto-Compensation): เพิ่มระบบตรวจจับพยัญชนะหางยาว (ป, ผ, ฝ, ฟ) ชดเชยออฟเซ็ตไปทางซ้ายเป็น 0.08em ทำให้สระบนวางตัวเหนือตัวพยัญชนะโดยไม่ชนหรือซ้อนทับหางยาว',
            'ขยายขนาดตัวอักษรเวทีจอใหญ่ 220px (Projector 220px Upsize): ปรับขนาดตัวอักษรบนเวทีโรงละครเป็น clamp(100px, 18vw, 220px) พร้อมขยายความสูงเวทีรองรับเต็มตา ใหญ่ขึ้น 47% ชัดเจนแม้นั่งหลังห้องเรียน',
            'ปรับปรุงกล่องแจกลูกคำ (Phonics Subtitle Polish): ขยายขนาดฟอนต์แจกลูกคำเป็น clamp(18px, 2.8vw, 26px) สว่างชัดเจนและเว้นระยะห่างจากตัวอักษรหลักอย่างลงตัว',
        ],
    },
    {
        version: 'v2.8.11',
        date: '11 พ.ย. 2569',
        title: 'ยกระดับสระแปลงร่างเป็นหมวดหลักที่ 17 พร้อมคลังคำศัพท์เฉพาะ 200 คำและแอนิเมชันแปลงร่าง 3 เฟสนุ่มนวล (Thai Vowel Morph Major Category & Buttery-Smooth Phased Morph Engine)',
        description:
            'ยกระดับ "สระแปลงร่างและสระลดรูป" (Thai Vowel Morph) ขึ้นเป็นหมวดหมู่หลักลำดับที่ 17 บนหน้าแรกคลังสื่อภาษาไทย (Thai Vocab Hub) พร้อมคัดแยกปุ่มเรียกสระแปลงร่างออกจาก 16 หมวดอื่นเพื่อให้หน้าการ์ดคำศัพท์สะอาดและตรงตามบริบท; ขยายคลังคำศัพท์เฉพาะสำหรับสระแปลงร่างและสระลดรูปเป็น 200 คำครอบคลุมครบทั้ง 8 กฎหลักตามหลักสูตรประถมศึกษา (เ-อ เป็น เ-ิ, เ-อ + ย, -ะ เป็น -ั, เ-ะ เป็น เ-็, แ-ะ เป็น แ-็, โ-ะ ลดรูปหมด, -ัว ลดรูป, -อ + ร); และพัฒนาระบบแอนิเมชันแปลงร่างและลดรูปแบบ 3 เฟสที่นุ่มนวลเป็นธรรมชาติ (Glow Pulse ➔ Ascend & Dissolve Trajectory สระเดิมลอยขึ้นไปหลอมรวมเป็นสระบนพร้อมสระลดรูประเหยอย่างนุ่มนวล ➔ Elastic Bounce Settle พร้อมเสียงแจกลูกสะกดคำ)',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Vowel Morph Studio', 'Major Category', 'Phased Morph Animation', 'Phonics Decomposition', 'Classroom Projector'],
        badge: 'bg-primary',
        items: [
            'ยกระดับเป็นหมวดหมู่หลักที่ 17 (17th Major Category): เพิ่มการ์ดหมวด "สระแปลงร่างและสระลดรูป" บนหน้าแรกคลังสื่อภาษาไทย พร้อมป้ายสถิติ 200 คำ และแถบแบนเนอร์ Hero Banner เข้าถึงโรงละครสระแปลงร่างได้ทันทีจากหน้ารายการคำศัพท์',
            'แยกปุ่มทริกเกอร์ออกจากหมวดย่อยอื่น (Clean Sub-category Isolation): ปลดป้ายทริกเกอร์ ✨ แปลงร่าง ออกจากการ์ดคำศัพท์ในอีก 16 หมวดหมู่อื่น ทำให้การ์ดคำศัพท์ของแต่ละหมวดสะอาด อ่านง่าย และแสดงป้ายแปลงร่างเฉพาะในหมวดสระแปลงร่างเท่านั้น',
            'ขยายคลังคำศัพท์สระแปลงร่าง 200 คำ (Comprehensive 200-Word Educational Dataset): เพิ่มชุดข้อมูลคำศัพท์เฉพาะที่แยกรูปพยัญชนะต้น สระ ตัวสะกด และเสียงแจกลูกคำตามหลักสูตรประถมศึกษา รวม 200 คำ ครบทั้ง 8 กฎ (กฎละ 15–35 คำ) ยกระดับคลังสื่อภาษาไทยรวมเป็น 3,400 คำ',
            'แอนิเมชันแปลงร่าง 3 เฟสนุ่มนวล (3-Phase Smooth Morph Engine): พัฒนาการส่งผ่านภาพแบบต่อเนื่อง (Phase 1 แสงเรืองพลังงาน ➔ Phase 2 สระเดิมลอยขึ้นไปตามเส้นทางโค้งพร้อมสลายตัวหลอมรวมเป็นสระบนใหม่ หรือระเหยอย่างนุ่มนวลในกรณีสระลดรูป ➔ Phase 3 ดีดสปริงเข้ารูปนุ่มนวล) ไม่กระตุกหรือหายไปในพริบตา',
            'ปรับปรุงแถบเลือกคำตัวอย่างและเสียงอ่าน (Interactive Example Chips & TTS): ปรับแถบปุ่มเลือกคำตัวอย่างแนวนอนแบบ Flexbox เลื่อนลื่นไหลพร้อมนับจำนวนคำ รองรับการกดเลื่อนหรือใช้แป้นพิมพ์ Spacebar เพื่อเปลี่ยนขั้นตอนและอ่านแจกลูกคำด้วย Web Speech API',
        ],
    },
    {
        version: 'v2.8.10',
        date: '11 พ.ย. 2569',
        title: 'ปรับปรุงระบบแสดงผลคลังคำศัพท์ภาษาไทย (Thai Vocab Hub Layout & Typography Optimization): แก้ไขแถบหมวดหมู่ตัวกรองค้นหาบีบอัดซ้อนทับกันด้วย Multi-row Responsive Wrap และปรับระดับสระบนในโรงละครสระแปลงร่างตามหลักอักขรวิธีไทย',
        description:
            'แก้ไขปัญหาการแสดงผลทางสายตาในคลังสื่อภาษาไทย (Thai Vocab Hub) 2 จุดสำคัญ: (1) ปรับปรุงแถบปุ่มตัวกรองหมวดหมู่ผลการค้นหา (.hub-search-cat-tags) ด้วย flex-wrap: wrap และ flex-shrink: 0 ป้องกันปัญหา Flexbox บีบปุ่มแคบเหลือ 44px จนข้อความซ้อนทับกัน จัดเรียง 2–3 แถวเรียบร้อย พร้อมเพิ่ม touch target ≥ 40px, (2) ปรับระดับตำแหน่งสระและวรรณยุกต์บน (.char-upper-base, .char-morphed-top เช่น ไม้ไต่คู้, ไม้หันอากาศ, สระอิ) ในโรงละครสระแปลงร่าง จากเดิมที่ลอยเกินเพดานเวที 39px ให้ลงมาอยู่ในระดับสายตาและช่องไฟที่ถูกต้องตามหลักอักขรวิธีไทย (top: 0.12em) พร้อมปรับโค้งแอนิเมชันให้พอดีกับกรอบเวที รองรับทั้งพยัญชนะปกติและพยัญชนะหางยาว (ป, ผ)',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'UI Layout Fix', 'Vowel Morph Typography', 'Flexbox Responsive', 'Classroom-first'],
        badge: 'bg-primary',
        items: [
            'ปรับแถบหมวดหมู่ผลค้นหา (Search Category Wrap): เปลี่ยน .hub-search-cat-tags เป็น flex-wrap: wrap พร้อม gap: 8px และ flex-shrink: 0 บน .hub-search-cat-chip แสดงครบ 17 หมวดหมู่ใน 2–3 แถว ข้อความไม่บีบอัดหรือซ้อนทับกันบนทุกขนาดหน้าจอ',
            'จัดตำแหน่งสระบนตามอักขรวิธีไทย (Vowel Morph Typography Baseline): ปรับ .char-upper-base และ .char-morphed-top ให้ใช้ top: 0.12em แก้ปัญหาสระบนลอยหลุดทะลุขอบบนเวทีสีขาวขึ้นไปทับป้ายหัวเรื่อง มีช่องไฟห่างจากพยัญชนะต้น 12–18px สวยงาม',
            'รองรับพยัญชนะหางยาว (Tall Consonant Clearance): ทดสอบวัดพิกเซลจริงบน ป (เป็ด, เปิด) และ ผ (ผัก) ยืนยันสระบนวางตัวเหนือหัวพยัญชนะต้นโดยไม่ซ้อนทับหรือชนหางยาว',
            'ปรับสมดุลแอนิเมชันแปลงร่าง (Morph Flight Arc Tuning): ปรับลดจุดโค้งแอนิเมชันที่ 50% ของ @keyframes morphFlyUpI, morphFlyUpHan, morphFlyUpTaikhu ให้อยู่ในกรอบเวทีตลอดการเคลื่อนไหว',
            'ป้องกันปุ่มชิปอื่นถูกบีบ (Global Chip Guardrails): ใส่ flex-shrink: 0 ให้กับ .morph-preset-tab และ .morph-chip ป้องกันปัญหาการบีบอัดตัวหนังสือในโหมดแถบเลื่อนแนวนอน',
        ],
    },
    {
        version: 'v2.8.9',
        date: '10 พ.ย. 2569',
        title: 'นวัตกรรมสื่อการสอนสำนวนไทยมีคติภาพเรื่องราว (Thai Idiom Multi-Image Storyboard & Comic Panels): ถ่ายทอดที่มา-การกระทำ-คติสอนใจแบบต่อเนื่อง พร้อมโหมด Slide View, Comic Strip View สำหรับจอโปรเจกเตอร์ และใบงาน A4',
        description:
            'ยกระดับคลังสื่อการสอนภาษาไทย (Thai Vocab Hub) ด้วยชุดภาพเรื่องราวต่อเนื่อง (Multi-Image Storyboard & Comic Panels) สำหรับสำนวนไทยมีคติ 10 สำนวนยอดนิยม รวม 27 ภาพสัดส่วน 16:9 WebP ถ่ายทอดตั้งแต่จุดเริ่มต้น ที่มา การกระทำ ไปจนถึงผลลัพธ์และคติสอนใจเชิงเปรียบเทียบในชีวิตจริง พร้อมโหมดการแสดงผล 2 รูปแบบ (Slide View ฉายสไลด์จอใหญ่ทีละตอน และ Comic Strip View กระดานการ์ตูนช่องเปรียบเทียบลำดับเหตุการณ์), ระบบเสียงอ่านจำลอง Web Speech API, ตัวกรองด่วนบนหน้าแคตตาล็อก และระบบสร้างใบงานพิมพ์ A4 สไตล์การ์ตูนช่องพร้อมเฉลยสำหรับครู',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Idiom Storyboard', 'Comic Strip View', 'Slide View', 'Classroom Projector', 'A4 Worksheet', 'Web Speech API'],
        badge: 'bg-primary',
        items: [
            'คลังภาพเรื่องราวสำนวนไทย 10 สำนวน 27 ตอน (Curated Storyboard Dataset): จัดทำภาพ 16:9 WebP ละเอียดสูง ถ่ายทอดลำดับ 3 จังหวะ (ที่มา/จุดเริ่มต้น ➔ พอกพูน/วิกฤต ➔ คติสอนใจเทียบเคียงชีวิตจริง) สำหรับ 10 สำนวนยอดนิยม เช่น ดินพอกหางหมู, กบในกะลาครอบ, ขี่ช้างจับตั๊กแตน, น้ำขึ้นให้รีบตัก ฯลฯ',
            'กล่องโต้ตอบการเรียนรู้ 2 โหมด (Dual-Mode Storyboard Modal): สลับรับชมได้ทั้งแบบ Slide View (ภาพเดี่ยวขนาดใหญ่ เหมาะกับการสอนหน้าชั้นเรียนด้วยโปรเจกเตอร์ พร้อมปุ่มนำทางขนาดใหญ่ ≥ 48px) และ Comic Strip View (กระดานภาพการ์ตูนช่องเรียงต่อเนื่อง 2–3 คอลัมน์) ควบคุมด้วยคีย์บอร์ดและสัมผัส',
            'ระบบเสียงอ่านสังเคราะห์และการเข้าถึง (Web Speech TTS & Accessibility): กดฟังเสียงอ่านชื่อสำนวน ความหมาย และคำบรรยายแต่ละตอน รองรับแป้นพิมพ์ลัด ArrowLeft / ArrowRight / Escape และคืนตำแหน่งโฟกัสกลับสู่ปุ่มเดิมเมื่อปิดหน้าต่าง',
            'ตัวกรองด่วนและการ์ดคำศัพท์ (Catalog Quick Filter & Storyboard Badges): เพิ่มปุ่มตัวกรองด่วน "🎬 มีภาพเรื่องราว" แสดงเฉพาะสำนวนที่มีภาพต่อเนื่อง พร้อมป้ายกำกับ "🎬 N ตอน" บนการ์ดคำศัพท์และปุ่มเปิดดูจากด้านหลังการ์ด',
            'ระบบสร้างใบงานพิมพ์ A4 สไตล์การ์ตูนช่อง (Printable A4 Comic Worksheet): สร้างใบงานพิมพ์ A4 จัดวางภาพ 16:9 ช่องการ์ตูนเรื่องราว 3 ตอน พร้อมบรรทัดเขียนสรุปคติสอนใจ บันทึกชื่อผู้เรียน-ครูผู้สอน และใบเฉลยคำตอบสำหรับครู',
        ],
    },
    {
        version: 'v2.8.8',
        date: '10 พ.ย. 2569',
        title: 'นวัตกรรมสื่อการสอนสระแปลงร่างและสระลดรูป (Thai Vowel Morph & Phonics Studio): สไตล์ PowerPoint 60 FPS แยกสีพยัญชนะ-สระ-ตัวสะกด พร้อมเสียงสังเคราะห์และแจกลูกสะกดคำ',
        description:
            'เพิ่มนวัตกรรมสื่อการสอนสระแปลงร่างและสระลดรูป (Thai Vowel Morph Studio) ในคลังสื่อภาษาไทย (Thai Vocab Hub) จำลองสไตล์ PowerPoint Morph Animation 60 FPS จอใหญ่เห็นชัด 3–5 เมตร สำหรับฉายจอโปรเจกเตอร์และสมาร์ตบอร์ด: ถอดรหัส Phonics แยก 4 สีมาตรฐาน (พยัญชนะต้นสีดำ, สระสีแดง, ตัวสะกดสีฟ้า, วรรณยุกต์สีส้ม), ระบบแอนิเมชันสระเปลี่ยนรูป 8 กฎหลัก (เ-อ เป็น เ-ิ, -ะ เป็น -ั, เ-ะ เป็น เ-็, แ-ะ เป็น แ-็, โ-ะ ลดรูปหมด, -ัว ลดรูป ฯลฯ), สังเคราะห์เสียงประกอบ Whoosh/Sparkle ด้วย Web Audio API และอ่านสะกดแจกลูกคำด้วย Web Speech API ควบคุมด้วยคีย์บอร์ด Spacebar / ลูกศร พร้อมป้ายกำกับ ✨ สระแปลงร่าง บนการ์ดคำศัพท์ 3,200 คำ',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Thai Vocab Hub', 'Vowel Morph Studio', 'Phonics Decomposition', 'PowerPoint Morph', 'Web Audio API', 'Classroom Projector'],
        badge: 'bg-primary',
        items: [
            'โรงละครสระแปลงร่าง (Morph Theater Projector Screen): จอภาพจำลองโปรเจกเตอร์ขนาดใหญ่ ตัวอักษรคมชัดสูง clamp(80px, 15vw, 150px) พร้อมแอนิเมชัน PowerPoint Morph 3 จังหวะ (ตั้งต้นพยัญชนะสระ ➔ ตัวสะกดวิ่งเข้ามาชน ➔ สระแปลงร่างลอยขึ้นไปบนหัวพยัญชนะต้น)',
            'ระบบถอดรหัสสีสะกดคำ (Phonics Color-Coding): แยกสีพยัญชนะต้น (#0f172a), สระ (#ef4444), ตัวสะกด (#0284c7) ตามหลักภาษาศาสตร์ ช่วยให้นักเรียนประถมศึกษาจดจำตำแหน่งและการเปลี่ยนรูปได้แม่นยำ',
            'ระบบเสียงจำลองและแจกลูกคำ (Web Audio & Speech Phonics): สังเคราะห์เสียง Whoosh ตอนตัวสะกดวิ่งชน และเสียงกระดิ่งเวทมนตร์ Magic Sparkle Chime ตอนสระแปลงร่างโดยไม่ต้องโหลดไฟล์เสียงภายนอก พร้อมอ่านแจกลูกสะกดคำ กอ-เออ-ดอ = เกิด ด้วย Web Speech API',
            'เชื่อมโยงคลังคำศัพท์ 3,200 คำ (Word Card Integration): แสดงป้ายกำกับ ✨ แปลงร่าง บนการ์ดคำศัพท์และช่องค้นหา สามารถคลิกเพื่อเปิดสาธิตการแปลงร่างของคำนั้น ๆ ในโรงละครได้ทันที',
        ],
    },
    {
        version: 'v2.8.7',
        date: '9 พ.ย. 2569',
        title: 'ยกระดับระบบธนาคารพอเพียง (Savings Bank Master Plan): ครูบันทึกเร็วด้วย Keyboard & Presets + โหมดฉายจอห้องเรียน 16:9 + สมุดคู่ฝากดิจิทัล',
        description:
            'ยกเครื่องระบบธนาคารพอเพียง (Savings Bank) ตามแผนแม่บท Master Plan สู่มาตรฐาน Classroom-First: ครูประจำชั้นบันทึกยอดเงินตอนเช้าได้รวดเร็วใน 1 นาทีด้วยระบบ Keyboard-First (Enter/ลูกศรเลื่อนคนถัดไป) + ปุ่มเซ็ตยอดทั้งห้อง + แคชอัตโนมัติในเครื่อง, เพิ่มโหมดฉายจอห้องเรียน (Classroom Projector Mode 16:9) พร้อมแอนิเมชันเหรียญหล่นลงกระปุก เสียงระฆังแก้ว Chime และสวิตช์โหมดเน้นวินัย (Streak) ป้องกันความเหลื่อมล้ำ, และปรับปรุงหน้าสาธารณะด้วยระบบค้นหาตามรูปถ่ายนักเรียน (Kid-Friendly Visual Finder) พร้อมสมุดคู่ฝากดิจิทัลสีชมพู-ทอง (Digital Bank Passbook)',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Savings Bank', 'Classroom Projector', 'Digital Passbook', 'Keyboard Navigation', 'Sufficiency Economy', 'Gamification'],
        badge: 'bg-primary',
        items: [
            'ระบบบันทึกเงินประจำชั้นเร็วใน 1 นาที (Teacher Fast Entry Engine): เพิ่มระบบนำทางด้วยคีย์บอร์ด (Enter / ArrowDown / ArrowUp) สลับโฟกัสนักเรียนตามเลขที่อัตโนมัติโดยไม่ต้องคลิกเมาส์, ปุ่มกำหนดค่ายอดนิยมทั้งห้องใน 1 คลิก (+5฿, +10฿, +20฿, +50฿, +100฿), และระบบบันทึกแคชสำรองใน localStorage ป้องกันข้อมูลสูญหายเมื่อเน็ตหลุด',
            'โหมดฉายจอห้องเรียน (Classroom Projector Mode 16:9): หน้าจอความละเอียดสูงสำหรับ Smartboard/โปรเจกเตอร์ ฟอนต์ใหญ่เห็นชัดจากระยะ 3–5 เมตร พร้อมแอนิเมชันเหรียญเด้งลงกระปุกออมสินหมูทอง, สังเคราะห์เสียงระฆังแก้ว Chime และเสียง Fanfare ผ่าน Web Audio API (Zero-dependency), มาตรวัดความก้าวหน้าห้องเรียน Milestone Meter, และสวิตช์ Privacy Toggle เลือกฉายแบบเน้นวินัย (Streak/Tier) ไม่เปิดเผยยอดเงินบาท',
            'สมุดคู่ฝากดิจิทัล & ค้นหาเป็นมิตรกับเด็ก (Digital Passbook & Kid Finder): เพิ่มตัวเลือกค้นหายอดเงินด้วยการเลือกชั้นเรียนและจิ้มรูปใบหน้า/เลขที่ตนเองโดยไม่ต้องจำรหัส 5 หลัก, แสดงผลสมุดคู่ฝากธนาคารจำลองสีชมพู-ทองพร้อมตราประทับ "รับฝากแล้ว" และกระปุกเป้าหมายชีวิต',
        ],
    },
    {
        version: 'v2.8.6',
        date: '9 พ.ย. 2569',
        title: 'ยกระดับ English Vocab Hub 3-in-1: กระดานบิงโกแข่งขัน 2 ทีม + โจทย์ปัญหาชีวิตจริง + กระดานปริศนาครอบคลุม 29 หมวดคำศัพท์',
        description:
            'ยกระดับสื่อการสอน English Vocab Hub สู่ระบบเกมโชว์การเรียนรู้ในชั้นเรียนแบบครบวงจร: เพิ่มโหมดแข่งขันแบ่งทีม (Team Battle) ทีมแดง vs ทีมน้ำเงิน พร้อมระบบตรวจจับบิงโก 12 เส้นทาง, ระบบโจทย์ปัญหาภาษาอังกฤษในชีวิตจริง (Story Word Problems) ทั้ง 4 เครื่องหมาย, และขยายปุ่มโหมด "🎲 บิงโก 5×5" ให้เล่นได้ครบทั้ง 29 หมวดคำศัพท์ในระบบ',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['English Vocab Hub', 'Classroom Bingo', 'Team Battle', 'Word Problems', 'Cross Topic Grid'],
        badge: 'bg-primary',
        items: [
            'ระบบกระดานบิงโกแข่งขัน 2 ทีม (Classroom Team Battle): สลับเล่นเดี่ยวและแข่ง 2 ทีม (ทีมแดง 🔴 vs ทีมน้ำเงิน 🔵) มีระบบตรวจจับบิงโก 12 เส้น (แนวนอน 5, แนวตั้ง 5, แนวทแยง 2) พร้อมเอฟเฟกต์สีทองกะพริบและเสียงแตรฉลองชัยชนะ',
            'ระบบโจทย์ปัญหาภาษาอังกฤษในชีวิตจริง (Story Word Problems): สลับโหมดโจทย์เป็น "📖 โจทย์ปัญหา" หรือ "🔀 ผสม" เพื่อฝึกทักษะการอ่านจับใจความและคำนวณจากสถานการณ์รอบตัว',
            'ขยายกระดาน 5×5 สู่ทุกหมวดคำศัพท์ (Cross-Topic Mystery Grid): เพิ่มปุ่มโหมด "🎲 บิงโก 5×5" ในแถบเมนูหลัก รองรับทั้ง 29 หมวดคำศัพท์ (สัตว์, ผลไม้, สี, อาชีพ, สิ่งของในห้องเรียน ฯลฯ)',
        ],
    },
    {
        version: 'v2.8.5',
        date: '9 พ.ย. 2569',
        title: 'ปรับปรุงกระดาน 5×5 Math Challenge: กระดานพอดีเต็มจอ 100% ไม่ล้น พร้อมโหมดฟังเสียงล้วน (Audio-Only)',
        description:
            'ปรับปรุงระบบกระดานคำถาม 5×5 ในสื่อ English Vocab Hub: ปรับขนาดกระดานและแผงควบคุมแบบกระชับ (Compact Toolbar) ให้พอดีหน้าจอ 100% ครบทั้ง 25 ช่องโดยไม่ต้องเลื่อนจอ (Zero Scroll) ทุกอุปกรณ์, พร้อมปรับพฤติกรรมการกดเป็นการฝึกฟังเสียงภาษาอังกฤษล้วน (Audio-Only) ไม่มีตัวเลขสปอยล์ในการแตะครั้งแรก และแตะครั้งที่สองเฉลยตัวเลขทันที',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['English Vocab Hub', 'Math Challenge', 'Question Grid Board', 'Classroom UX', 'Audio Only'],
        badge: 'bg-primary',
        items: [
            'แก้ปัญหากระดานล้นจอ (Full-Screen Fit 100%): ออกแบบแถบควบคุมแบบกระชับ (Compact Toolbar) และล็อกสัดส่วนตาราง 5×5 ด้วย min(500px, 86vw, calc(100vh - 165px)) ให้แสดงครบ 25 ช่อง (5 แถว) พอดีในหน้าจอเดียวโดยไม่ต้องเลื่อนจอ',
            'ระบบฟังเสียงล้วนในการแตะครั้งแรก (Audio-Only Listening Challenge): แตะครั้งที่ 1 แสดงเฉพาะ #X และไอคอน 🔊 กะพริบ ไม่มีตัวเลขบอกบนหน้าจอเด็ดขาด เพื่อฝึกทักษะการฟังคณิตศาสตร์ภาษาอังกฤษ',
            'แตะครั้งที่สองเฉลยทันที (Instant Reveal): การ์ดเปลี่ยนเป็นสีเขียวและแสดงตัวเลขคำตอบพร้อมสมการเต็มทันที พร้อมเสียงอ่านเฉลยและเสียงเอฟเฟกต์ถูกต้อง',
            'ปุ่มฟังซ้ำ (Replay Audio): เพิ่มปุ่มฟังโจทย์ซ้ำบนแถบสถานะด้านบน เพื่อความสะดวกในการทบทวนเสียงคำถาม',
        ],
    },
    {
        version: 'v2.8.4',
        date: '9 พ.ย. 2569',
        title: 'ยกระดับ Math Challenge: รองรับโจทย์เกินหลักร้อย (1–1,000) พร้อมกระดานคำถามปริศนา 5×5 (Question Grid Board)',
        description:
            'ขยายความสามารถโหมด Math Challenge ในสื่อ English Vocab Hub รองรับการตั้งโจทย์ระดับท้าทาย 1–1,000 ทั้ง 4 เครื่องหมาย (+, -, ×, ÷), แปลงตัวเลขเป็นคำศัพท์ภาษาอังกฤษและการอ่านออกเสียงภาษาไทยแบบถูกต้องตามหลักไวยากรณ์, พร้อมระบบกระดานคำถามปริศนา 5×5 (25 ช่อง) สไตล์เกมโชว์ในห้องเรียน แตะครั้งที่ 1 เปล่งเสียงอ่านโจทย์ แตะครั้งที่ 2 แสดงเฉลยพร้อมสมการและเสียงอ่านเฉลย',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['English Vocab Hub', 'Math Challenge', 'Question Grid Board', 'Interactive Media'],
        badge: 'bg-primary',
        items: [
            'ขยายช่วงตัวเลขเกินหลักร้อย (1–1,000): เพิ่มระดับความยาก "ท้าทาย 1–1,000" รองรับการอ่านออกเสียงภาษาอังกฤษและการสะกดคำอ่านไทยทั้ง 4 เครื่องหมาย (+, -, ×, ÷) สำหรับนักเรียนระดับประถมศึกษาตอนปลาย',
            'ระบบกระดานคำถามปริศนา 5×5 (Interactive Question Grid Board): เพิ่มตัวเลือกรูปแบบคำตอบ "กระดาน 5×5" ตาราง 25 ช่อง ให้ผู้เรียนหรือครูเลือกเปิดข้อคำถามอย่างอิสระ มีเสียงโจทย์คำถามเมื่อเปิดช่อง และเสียงเฉลยพร้อมสมการเต็มเมื่อแตะซ้ำ',
            'แผง Active Question Banner: แสดงโจทย์ตัวโตพร้อมคำอ่านไทยและปุ่มฟังเสียงชัดเจน รองรับทั้งจอสมาร์ตโฟน แท็บเล็ต และจอโปรเจกเตอร์ห้องเรียน',
        ],
    },
    {
        version: 'v2.8.3',
        date: '6 พ.ย. 2569',
        title: 'กู้คืนสื่อการสอน English Vocab Hub & Math Challenge พร้อมปรับปรุงแคตตาล็อกสื่อ (Migration 586)',
        description:
            'กู้คืนสื่อ English Vocab Hub (ป.4–ป.6) ของครูณัฐพงศ์ สิงห์ชมภู กลับสู่คลังสื่อการสอน (ยอด Badge เพิ่มเป็น 133 รายการ), เพิ่มปุ่มทางลัดเข้าสู่โหมดคำนวณเลข Math Challenge (What is one minus one) พร้อมคำอ่านออกเสียงภาษาไทย, ปรับปรุง RPC แคตตาล็อก get_public_media_catalog ให้ตัด URL ซ้ำซ้อนอัตโนมัติ, และลงทะเบียนสื่อการสอนอินเทอร์แอคทีฟ 8 รายการครบถ้วน',
        author: 'ครูณัฐพงศ์ สิงห์ชมภู',
        tags: ['Educational Hub', 'English Vocab Hub', 'Math Challenge', 'Media Catalog', 'Database'],
        badge: 'bg-primary',
        items: [
            'กู้คืนสื่อ English Vocab Hub (ป.4–ป.6) ของครูณัฐพงศ์ สิงห์ชมภู กลับสู่คลังสื่อการสอน (ยอด Badge เพิ่มเป็น 133 รายการ), เพิ่มปุ่มทางลัดเข้าสู่โหมดคำนวณเลข Math Challenge (What is one minus one) พร้อมคำอ่านออกเสียงภาษาไทย, ปรับปรุง RPC แคตตาล็อก get_public_media_catalog ให้ตัด URL ซ้ำซ้อนอัตโนมัติ, และลงทะเบียนสื่อการสอนอินเทอร์แอคทีฟ 8 รายการครบถ้วน',
        ],
    },
    {
        version: 'v1.233.39 (ความปลอดภัยฐานข้อมูลและสถาปัตยกรรม Parent Portal: RLS Hardening + Multi-Child Sync + แก้ไข Mobile UX Overlays)',
        date: '5 พ.ย. 2569',
        badge: 'bg-primary',
        items: [
            'ความปลอดภัยและสมรรถนะฐานข้อมูล (Supabase Security & Performance Hardening): สร้าง Migration 584 & 585 ยกระดับความปลอดภัยฐานข้อมูลตาม Supabase Advisor 100% — เพิ่ม RLS policy สำหรับ integrated_plan_pin_settings, แปลง View ทั้งหมด 12 รายการเป็น SECURITY INVOKER เพื่อความปลอดภัยของสิทธิ์การเข้าถึง, กำหนด search_path = public ให้ฟังก์ชันระบบ 21 รายการ, เพิกถอนสิทธิ์ anon execute บน RPCs แอดมิน, เพิ่ม Covering Indexes 24 ชุดเพื่อเร่งความเร็ว foreign key lookups, และอัปเกรด RLS auth.uid() subqueries เป็น (SELECT auth.uid()) แก้ไข auth_rls_initplan performance bottleneck',
            'สถาปัตยกรรมผู้ปกครองหลายคน (Parent Multi-Child Architecture Synchronization): ปรับปรุง ParentChildView ให้ทำงานร่วมกับ useActiveChild และ parent_student_links อย่างสมบูรณ์ รองรับการสลับบุตรหลานผ่าน ChildSwitcher ทันทีโดยไม่ต้องล็อกเอาต์หรือติดแคช single-child student_id เดิม, ปรับปรุงการส่งต่อ active studentId ไปยัง KampaiHeroDashboard, WasteBankParentView, และ SavingsBankParentView พร้อมอัปเดตแคชคีย์ React Query ให้แยกข้อมูลตามนักเรียนแต่ละคนอย่างถูกต้อง',
            'ปรับปรุงระบบเมนูและมาตรฐาน UX/UI (Portal Menus & Semantic Design Tokens): รวมเมนูของระบบผู้ปกครอง (conferences, chat, mastery) เข้าสู่ PARENT_MENU กลาง, ลบสี Hardcoded rose-100/600 และปรับใช้ Semantic Design Tokens ตาม DESIGN.md (bg-primary/10, text-primary, border-border), แก้ไขปัญหา HTML Semantics ซ้อน main tag ในหน้าแรก, และยกระดับ PWA InstallBanner สู่ bottom-20 ป้องกันการบดบังปุ่ม ScanFAB บนอุปกรณ์พกพา',
        ],
    },
    {
        version: 'v1.233.38 (ปรับปรุงระบบเข้าสู่ระบบแอดมิน: ปุ่มเปิดดูรหัสผ่าน + ตรวจจับ Caps Lock + ตัดช่องว่างอีเมล + กู้คืนรหัสผ่าน)',
        date: '5 พ.ย. 2569',
        badge: 'bg-primary',
        items: [
            'ปรับปรุงหน้าเข้าสู่ระบบแอดมิน (AdminLogin UX Overhaul): เพิ่มปุ่มเปิด/ปิดดูรหัสผ่าน (Show/Hide Password with Eye Icon) ช่วยให้ผู้ใช้ตรวจสอบรหัสผ่านที่พิมพ์หรือที่ Password Manager เติมให้อัตโนมัติ ป้องกันการพิมพ์ผิดภาษา',
            'ระบบตรวจจับ Caps Lock & ตัดช่องว่างอีเมล: แจ้งเตือนสถานะ Caps Lock อัตโนมัติ และทำการตัดช่องว่างหน้า-หลังพร้อมแปลงตัวพิมพ์เล็ก (.trim().toLowerCase()) ป้องกันความผิดพลาดจากการคัดลอกอีเมล',
            'ระบบขอลิงก์รีเซ็ตรหัสผ่านและตั้งรหัสผ่านใหม่ (Password Recovery Flow): เพิ่มกล่องขอลิงก์รีเซ็ตรหัสผ่าน (Forgot Password Dialog) ส่งตรงไปยังอีเมล และหน้าจอกำหนดรหัสผ่านใหม่ (New Password Form) เมื่อเข้าผ่านลิงก์กู้คืนในอีเมล',
        ],
    },
    {
        version: 'v1.233.37 (Thai Vocab Hub v2.2: ยกเครื่องสมรรถนะ 60 FPS ไร้ Layout Thrashing + ขยายคลังคำศัพท์หลักสูตรแกนกลางครบ 3,200 คำอนุมัติ 100%)',
        date: '3 พ.ย. 2569',
        badge: 'bg-primary',
        items: [
            'Thai Vocab Hub v2.2 (60 FPS Engine Overhaul): ยกระดับประสิทธิภาพการเรนเดอร์ระดับ 60 FPS เต็มพิกัด ขจัดปัญหา Layout Thrashing ด้วยระบบอ่านและเขียน DOM แบบแยกสองเฟส (Batch Reads & Batch Writes ใน fitGridWordSpans), แคชขนาดจอและยกเลิกการคำนวณซ้ำเมื่อหน้าจอไม่เปลี่ยนขนาด (Early Abort on Unchanged Width), ปรับลดความถี่ resize ด้วย Trailing-edge Debounce 150ms, และแคชค่าวัดความยาวข้อความด้วย LRU Span-Measurement Cache',
            'Storage I/O Hoisting & In-Memory Memoization: ย้ายการอ่าน localStorage ออกจากลูปการสร้างการ์ดคำศัพท์ (O(N) -> O(1)) และแคชสถานะดาว/ติดดาว/กล่อง Leitner ไว้ในหน่วยความจำ (In-memory Set & Map Memoization) ทำให้การสลับหมวดหมู่และกรองคำศัพท์ทำได้ทันทีโดยไม่เกิด I/O Blocking',
            'Progressive Chunked Rendering & Indexed Instant Search: เพิ่มระบบเรนเดอร์แบบแบ่งชุดตามรอบรีเฟรชหน้าจอ (Progressive Chunking: แสดงผลทันที 24 การ์ดแรก และเรนเดอร์ส่วนที่เหลือผ่าน requestAnimationFrame ครั้งละ 24 การ์ด) พร้อมระบบดัชนีคำค้นหาล่วงหน้า (In-Memory Inverted Search Index) ที่มีความหน่วงเฉลี่ยต่ำกว่า 1ms (Budget < 5ms) และระบบ Render Generation Token ยกเลิกคิวเรนเดอร์ที่ค้างอยู่เมื่อผู้ใช้พิมพ์คำค้นหาใหม่อย่างรวดเร็ว',
            'Full Curriculum Vocabulary Bank Expansion (3,200 Words 100% Approved): ขยายคลังคำศัพท์ภาษาไทยมาตรฐานหลักสูตรแกนกลางสู่ 3,200 คำ (อนุมัติครบ 100% หมวดละ 200 คำ ทั้ง 16 หมวด) ครอบคลุมคำยาก, คำยืมต่างประเทศ, มาตราตัวสะกด, คำพ้องความหมาย, คำตรงข้าม, คำเป็นคำตาย, คำซ้ำคำซ้อน พร้อมเสียงอ่าน คำแปล ชนิดคำ ตัวอย่างประโยค และตัวชี้วัด สพฐ.',
        ],
    },
    {
        version: 'v1.233.36 (ยกระดับสองสื่อการสอนภาษาหลัก Phase 1: Everyday Conversation v2.0 ขยาย 45 บท + Thai Vocab Hub v2.1 ระบบค้นหาด่วน & ปริศนาอักษรไขว้ A4)',
        date: '2 พ.ย. 2569',
        badge: 'bg-primary',
        items: [
            'Everyday Conversation ป.4 v2.0 (English Speaking Suite): เพิ่มสวิตช์ปรับความเร็วเสียงพูด 3 ระดับ (0.75x/1.0x/1.25x), ระบบ SpeechWatchdog ป้องกันเสียงค้าง, คาราโอเกะไฮไลต์คำต่อคำผ่าน utterance.onboundary, ระบบแข่งขันบทบาทสมมติ KampaiVersus 3 โหมด, และขยายคลังบทสนทนาจาก 30 เป็น 45 บท ครอบคลุม 9 หมวด (เพิ่ม Digital Life 📱, Health & Hygiene 🏥, ASEAN Culture 🌏)',
            'Everyday Conversation Comic Worksheet: เพิ่มรูปแบบใบงานการ์ตูนช่อง (Comic Strip Dialogue Completion) ลงใน everyday-conversation-p4-worksheet.html พร้อมสวิตช์เฉลยสำหรับครู',
            'Thai Vocab Hub v2.1 (Instant Search & Word Search A4): เพิ่มระบบค้นหาคำศัพท์เรียลไทม์ (Live Search Debounce 200ms) จากคลัง 2,400 คำ, แถบดัชนีพยัญชนะไทย ก-ฮ Quick-Jump, ป้ายสีระบุชนิดของคำ (POS Badges: คำนาม/กริยา/วิเศษณ์/สรรพนาม/บุพบท), กล่องประโยคตัวอย่างพร้อมเสียงอ่าน (Sentence Example Drawer), และเครื่องมือสร้างใบงานปริศนาอักษรไขว้/Word Search ภาษาไทย A4 พร้อมเฉลยแบบแยกพยางค์/สระลอยด้วย Intl.Segmenter',
        ],
    },
    {
        version: 'v1.233.35 (ยกระดับ 10 สื่อการเรียนรู้ยอดนิยมพร้อมกัน: โหมดการสอนโปรเจกเตอร์ + ภาพ/เสียง 16:9 + KampaiVersus 3 โหมด + ใบงาน A4 พร้อมเฉลย)',
        date: '2 พ.ย. 2569',
        badge: 'bg-primary',
        items: [
            'มิติการเรียนการสอน (Teaching & Learning Dimension): เพิ่มโหมดโปรเจกเตอร์สำหรับฉายจอใหญ่ในห้องเรียน (Classroom Projector Mode) พร้อมปุ่มลัดแป้นพิมพ์, ปรับจังหวะการรับรู้ (Cognitive Pacing ตาม Rule G เวลาเคลื่อนที่ >= 6.2s ความหนาแน่น 1 จุด), และระบบพิมพ์ใบงาน A4 ในคลิกเดียวพร้อมเฉลยสำหรับครูทั้ง 10 สื่อ',
            'มิติภาพและเสียง (Visuals & Audio Dimension): ติดตั้งภาพปกอัตราส่วน 16:9 (1280x720) มาตรฐาน Safe Zone 60%, ระบบเสียงเอฟเฟกต์สังเคราะห์ Web Audio API (มีดตัดพิซซ่า, เตาอบ, เกาะกระโดด), และระบบออกเสียงคำศัพท์ Native Web Speech API English TTS',
            'มิติความสมบูรณ์และจุดผิดพลาด (Quality Contract & Bug Fixing): ยกระดับสู่ระบบแข่งขัน 2 ผู้เล่น KampaiVersus ครบ 3 โหมด (เล่นเดี่ยว, 2 คนในเครื่องเดียว Hot-seat, และแข่งออนไลน์) ทุกเกม, ระบบรีสตาร์ตในหน่วยความจำไร้ iframe reload, ป้าย #kampai-result, beginRound(), และปุ่มสัมผัสขนาดใหญ่ >= 44px',
            'มิติความเร็วและประสิทธิภาพ (Speed & Performance): เครื่องยนต์ Delta-time 60fps loop ป้องกันการกระตุกบนจอรีเฟรชเรทสูง, จัดการ memory/timer ไม่ให้รั่วไหล, และผ่านการทดสอบ Playwright Multi-viewport (Phone 360x800, Tablet 768x1024, Desktop 1280x720) ครบทั้ง 10 สื่อ 100%',
            'มิติความถูกต้องของหลักสูตรและข้อมูล (Curriculum Accuracy): โจทย์คณิต 24 แต้มที่การันตีคำตอบจริง 582 ชุดพร้อมระบบคำใบ้ 2 ขั้น, คัดแยกขยะมาตรฐาน 4 ถัง 80 ชนิดกรมควบคุมมลพิษ, คลังคำ 342 คู่ที่มักเขียนผิดตามเกณฑ์ สพฐ. พร้อมเฉลยเทียบเคียง, และบันทึก metadata game_docs v2.0.0 ลง Supabase Migration 583',
        ],
    },
    {
        version: 'v1.233.34 (ยกระดับคลังคำศัพท์ภาษาไทย 3 มิติ: คลัง 2,400 คำ + การเรียนรู้ Leitner + เครื่องมือครูและการพิมพ์ใบงาน A4)',
        date: '2 พ.ย. 2569',
        badge: 'bg-primary',
        items: [
            'มิติคลังคำศัพท์ (Enriched Thai Vocab Repository): ทำความสะอาดข้อมูล 16 หมวดหมู่ รวม 2,400 คำอนุมัติ (3,200 คำดิบ) กำจัดคำซ้ำซ้อนด้วย duplicate_rationale เพิ่มการจัดระดับชั้น (ป.4/ป.5/ป.6) หมวดหมู่ไวยากรณ์ (pos) และประโยคตัวอย่างการใช้จริง (example) ผ่านการตรวจสอบ validate:vocab --strict สมบูรณ์ 100%',
            'มิติรูปแบบการเรียนรู้ (Leitner 3-Box Spaced Repetition): ระบบฝึกฝนและทบทวนคำศัพท์แบบเว้นระยะ 3 กล่องความจำ (กำลังเรียนรู้/เริ่มจำได้/แม่นยำแล้ว) พร้อมบันทึกความก้าวหน้าลง localStorage, การกรองตามระดับชั้นบนหน้า Hub และแสดงแถบสถานะความแม่นยำ',
            'มิติรูปแบบการสอนและเครื่องมือครู (Classroom Suite & Printable Worksheets): เพิ่มโหมดโปรเจกเตอร์ฉายจอใหญ่ในห้องเรียน, วงล้อสุ่มคำศัพท์ HTML5 Canvas, โหมดแข่งขัน 2 ทีม (Red vs Blue Hotseat), และระบบสร้างใบงาน A4 พร้อมสั่งพิมพ์ทันที 3 รูปแบบ (เขียนตามคำบอก 10/20 ข้อ, โยงเส้นจับคู่ 10 ข้อ) พร้อมใบเฉลยสำหรับครู',
        ],
    },
    {
        version: 'v1.233.33 (ปรับปรุงระบบกู้คืนแคชอัตโนมัติบน ErrorBoundary เพื่อแก้ปัญหาแคชค้างในเบราว์เซอร์)',
        date: '2 พ.ย. 2569',
        badge: 'bg-primary',
        items: [
            'ระบบล้างแคชและ Service Worker อัตโนมัติ (ErrorBoundary PWA Auto-Purge): ปรับปรุงหน้าจอแจ้งเตือนข้อผิดพลาดให้มีปุ่ม "ล้างแคชและโหลดใหม่" ที่จะ unregister Service Worker และลบ Cache Storage ทั้งหมดก่อนรีโหลด เพื่อป้องกันไม่ให้ผู้ใช้ติดอยู่ในลูปแคชไฟล์ bundle เก่าในเบราว์เซอร์ (Chrome / PWA Cache)',
        ],
    },
    {
        version: 'v1.233.32 (แก้ไขข้อผิดพลาด ReferenceError: cn is not defined บนหน้าโปรไฟล์ครู /h/nattapong)',
        date: '2 พ.ย. 2569',
        badge: 'bg-primary',
        items: [
            'แก้ไข ReferenceError ตัวแปร cn (Fix Missing cn Import in EducationalHubTeacher): เพิ่มการนำเข้าฟังก์ชัน cn จาก @/lib/utils สำหรับปุ่มบันทึกส่งงานส่วนตัวของครูเจ้าของโปรไฟล์ ป้องกันข้อผิดพลาด cn is not defined 100%',
            'ปรับปรุง Type Import ใน StudentAssignmentHistorySheet: นำเข้า type TaskStatus จาก student-tasks.service อย่างถูกต้องครบถ้วนตามระเบียบ TypeScript',
        ],
    },
    {
        version: 'v1.233.31 (แก้ไขข้อผิดพลาด TDZ ReferenceError บนหน้า /h/nattapong จากการประกาศตัวแปร isAdmin หลังการเรียกใช้)',
        date: '2 พ.ย. 2569',
        badge: 'bg-primary',
        items: [
            'แก้ไข ReferenceError ตัวแปร isAdmin (Fix TDZ in EducationalHubTeacher): ย้ายการดึงค่า isAdmin จาก useAuth() ขึ้นมาไว้ส่วนหัวคอมโพเนนต์ร่วมกับ session และ staffId ป้องกันข้อผิดพลาด Cannot access "le" before initialization บนหน้าโปรไฟล์ครู (/h/nattapong) 100%',
            'ปรับปรุง React Hook ในระบบภารกิจรายบุคคล (Optimize Task Hooks): เปลี่ยน useMemo ที่มี side-effect ปรับสถานะนักเรียนเริ่มต้นใน StudentIndividualTasksManager เป็น useEffect ตามระเบียบ React Best Practices',
        ],
    },
    {
        version: 'v1.233.30 (ระบบบันทึกงานและภารกิจรายบุคคล — เลือกนักเรียนจากระบบ, ติดตามสถานะ ทำอยู่/งานค้าง/เสร็จแล้ว, พร้อมตัวนับจำนวนครั้งที่ขาดงาน)',
        date: '2 พ.ย. 2569',
        badge: 'bg-primary',
        items: [
            'ฐานข้อมูลภารกิจรายบุคคล (Migration 580: student_individual_tasks): สร้างตารางและระบบ RLS จัดเก็บงานและภารกิจรายบุคคล รองรับ 4 สถานะ (ทำอยู่, งานค้าง, สำเร็จแล้ว, ขาดส่ง) พร้อมตัวนับจำนวนครั้งที่ขาดงาน (missed_count), วันครบกำหนด, และหมวดหมู่งาน 5 ประเภท',
            'บริการจัดการงานเฉพาะบุคคล (student-tasks.service.ts): เพิ่มฟังก์ชัน CRUD มอบหมายงานเดี่ยวและกลุ่ม (batchCreate), อัปเดตสถานะแบบ 1-Click (updateStatus), ปรับเพิ่ม/ลดจำนวนครั้งที่ขาด (incrementMissedCount), และสรุปสถิติภารกิจรายห้องเรียน',
            'ระบบเลือกนักเรียนและแผงควบคุมภารกิจ (StudentIndividualTasksManager): ตัวเลือกนักเรียนจากระบบพร้อม Avatar และการ์ด 4 สถิติเด่น (เสร็จแล้ว, ทำอยู่, งานค้าง, ขาดกี่ครั้ง) พร้อมระบบแม่แบบภารกิจด่วน 6 รูปแบบ (ซ่อมเสริมคณิต, คำศัพท์อังกฤษ, อาขยานไทย, เวรประจำวัน, โครงงาน)',
            'ผนวกเข้ากับวิดเจ็ตติดตามงานและสไลด์พาเนลตรวจงาน (Mini Widget & History Sheet Integration): เพิ่มแท็บ «🎯 ภารกิจรายบุคคล» ใน AssignmentMiniWidget สำหรับใช้งานในหน้าโปรไฟล์ครู (/h/nattapong) และแดชบอร์ด (/teacher) พร้อมแท็บสลับดูภารกิจใน StudentAssignmentHistorySheet',
        ],
    },
    {
        version: 'v1.233.29 (ระบบบันทึกออนไลน์ประวัติการส่งงานนักเรียน พร้อมการติดตามส่งงาน/ค้างงานแบบย่อส่วนในโปรไฟล์ส่วนตัว)',
        date: '2 พ.ย. 2569',
        badge: 'bg-primary',
        items: [
            'ระบบบันทึกออนไลน์ประวัติการส่งงานนักเรียน (Online Student Assignment Recording & History): พัฒนาระบบบันทึกการส่งงานของนักเรียนในชั้นเรียนโดยตรงผ่านเว็บสำหรับครู (Direct Teacher Recording Flow) พร้อมระบบ 1-Click Quick Toggle บันทึกส่งงาน/ยังไม่ส่ง และกรอกคะแนนสะสมย้อนหลัง',
            'วิดเจ็ตสรุปแบบย่อส่วน (Compact Assignment & Overdue Mini Widget): พัฒนาคอมโพเนนต์ AssignmentMiniWidget แสดงตัวเลขภาพรวม สัดส่วนการส่งงาน (%) งานค้างสะสม พร้อม 3 มุมมองย่อส่วน (งานค้างเร่งด่วน, ตรวจงานรายชิ้น, และรายชื่อทั้งห้อง)',
            'ประวัติการส่งงานรายบุคคล (Student Assignment History Sheet): สไลด์พาเนลแสดงประวัติการส่งงานทั้งหมดของนักเรียนรายคน แสดงชิ้นงานที่ส่งแล้ว งานค้าง และคะแนนสะสม พร้อมฟอร์มแก้ไขคะแนนและข้อคิดเห็นของครู',
            'การเชื่อมโยงเข้ากับโปรไฟล์ส่วนตัว (Personal Profile & Dashboard Integration): ติดตั้งในหน้าโปรไฟล์ครู (/h/nattapong) เป็นระบบส่วนตัวเฉพาะเจ้าของโปรไฟล์ (Private Owner View) พร้อมปุ่มเปิด/ปิด และติดตั้งในแดชบอร์ดพอร์ทัลครู (/teacher) และหน้าจัดการการบ้าน (/teacher/assignments)',
        ],
    },
    {
        version: 'v1.233.28 (ระบบบันทึกชุดใบงานทั้งคลัง — กล่องโต้ตอบตั้งชื่ออัตโนมัติ/กรอกเอง + แก้ไขสีลิสต์รายการอ่านไม่ได้เป็นสีขาว)',
        date: '9 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'กล่องโต้ตอบบันทึกชุดใบงาน (Interactive Save Set Modal): เพิ่มหน้าต่าง Modal เมื่อกดปุ่ม «💾 บันทึกชุด» ใน public/games/worksheet-sets.js ให้ครูเลือกได้ระหว่าง «⚡ ตั้งชื่อให้อัตโนมัติ» (ตามประเภท ระดับ และจำนวนหน้า) หรือ «✏️ กรอกชื่อเอง» พร้อมแป้นพิมพ์ลัด Enter เพื่อบันทึก และ Escape เพื่อยกเลิก',
            'แก้ไขสีตัวอักษรของลิสต์รายการชุดที่บันทึก (Fix Dropdown Option Contrast): กำหนดสไตล์ option ในเมนูเลือกชุด «ชุดของฉัน» ให้เป็นตัวอักษรสีเข้ม (#0f172a) บนพื้นหลังขาว (#ffffff) แก้ไขปัญหาตัวอักษรสีขาวกลืนกับพื้นหลังขาวบนเบราว์เซอร์ Chromium/Windows 100%',
            'ปลดล็อกช่องกรอกชื่อในแถบเครื่องมือ (Editable Toolbar Title Input): นำ readonly ออกจากช่อง #kampaiSetTitle ให้ครูสามารถคลิกพิมพ์แก้ไขชื่อชุดได้อิสระจากแถบเครื่องมือโดยตรง',
            'อัปเกรดมาตรฐานครอบคลุมทั้ง 146 ใบงาน (All-Worksheets Engine Sync): ปรับปรุงที่ Engine กลาง worksheet-sets.js (v1.176.0) และ worksheet-runtime.js ส่งผลให้ทุกใบงานในระบบได้รับการอัปเกรดทันที',
        ],
    },
    {
        version: 'v1.233.27 (แก้ไขช่องโหว่ความปลอดภัย RLS, ปรับปรุงตรรกะคำนวณคะแนน ปพ.5 ไม่ให้เกิดเกรด 0, ยกเลิกการสร้างข้อมูลเท็จ 3.5 GPA/94% เวลาเรียน, และปรับปรุงการเรียกผ่าน Service Layer 100%)',
        date: '8 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ปิดช่องโหว่ความปลอดภัยระดับฐานข้อมูล (Database RLS Policy Security Fix): สร้าง Migration 579 ยกเลิกนโยบาย RLS ที่มี "OR true" และการเปิดให้อ่านแบบสาธารณะ (anon read) บนตาราง student_obec_evaluations และ student_term_promotion_records พร้อมจำกัดสิทธิ์แก้ไขเฉพาะผู้ดูแลระบบและครู (is_admin() OR is_teacher()) อย่างรัดกุม',
            'แก้ไขสูตรคะแนนและเกรดเฉลี่ยใน ปพ.5 (Fix PaporGradebookGrid Term 1 Score Halving): แก้ไขตรรกะใน PaporGradebookGrid ให้รวมคะแนนเก็บและกลางภาคเป็นคะแนนระหว่างเรียน และไม่นำคะแนนภาคเรียนที่ ๑ ไปหาร ๒ จนคะแนนตกเกณฑ์ได้เกรด 0 เมื่อยังไม่มีคะแนนภาคเรียนที่ ๒ สอดคล้องกับ PaporReportsCenter',
            'ยกเลิกการสร้างข้อมูลวิชาการเท็จ (Eliminate Fabricated 3.5 GPA and 94% Attendance): ลบการบังคับค่าเริ่มต้นด้วย || 3.5 และ || 94 ใน papor-gradebook.service, papor-diagnostics.service, PaporPromotionManager, และ PaporEvaluationsManager หากยังไม่มีข้อมูลให้แสดงตามจริง (0 หรือค่าว่าง) ป้องกันการออกเอกสารราชการผิดพลาด',
            'ป้องกันการเขียนทับผลประเมินในระบบซ่อมแซม (Safe Diagnostic Evaluations Repair): ปรับปรุง repairDefaultEvaluations ให้ดึงข้อมูลประเมินเดิมและคัดกรองเฉพาะนักเรียนที่ยังไม่มีข้อมูลเท่านั้น ป้องกันการเขียนทับผลงานจริงที่ครูเคยบันทึกไว้',
            'ย้ายการคิวรีเข้า Service Layer 100% (Enforce Layered Architecture in ScoresManagement): เพิ่ม getScoresWithStudents และ getAllScoresWithStudentProfiles ใน scores.service.ts และลบการเรียก supabase.from() ตรงใน ScoresManagement.tsx ปฏิบัติตามระเบียบ Hard Rules',
            'ปรับปรุงการจับคู่ชื่อและการบันทึกน้ำหนักส่วนสูง (Prefix-aware Name Matching & Safe Health Growth): ตัดคำนำหน้าชื่อไทยก่อนจับคู่ชื่อในการนำเข้า Excel และสำรองค่าน้ำหนักส่วนสูงเดิมจากฐานข้อมูลจริงใน ปพ.6 ไม่ให้ทับด้วยค่ามาตรฐาน',
            'เพิ่มชุดทดสอบอัตโนมัติ (Automated Comprehensive Verification): เพิ่ม scripts/verify-papor-audit-fixes.mjs ตรวจสอบการแก้ไขทั้ง ๖ ด้าน ผ่านครบถ้วน ๑๗ รายการ',
        ],
    },
    {
        version: 'v1.233.26 (เพิ่มระบบปรับขนาดตัวอักษรและตารางตามสัดส่วนในหน้าผลการเรียน ปพ.6 หน้า ๖ พร้อมค่ากลางมาตรฐาน ๑๑๕% ล็อกไว้เป็นค่าเริ่มต้น: อ่านง่าย สมส่วน ไม่ล้นหน้ากระดาษ A4)',
        date: '8 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ระบบปรับขนาดฟอนต์และตารางตามสัดส่วน (Proportional Font & Layout Scaling): พัฒนาระบบปรับขนาดตัวอักษร ความสูงของแถวตาราง และระยะห่างทั้งหมดในหน้า ๖ (รายงานผลการเรียนรายบุคคล) ให้ขยายและย่ออย่างสมดุลตามตัวคูณสัดส่วน (scaleRatio) โดยไม่ทำให้ข้อความเบียดหรือล้นหน้ากระดาษ A4',
            'กำหนดค่ากลางมาตรฐาน ๑๑๕% (Locked Default at 115%): ตั้งค่าเริ่มต้นที่ ๑๑๕% ซึ่งขยายตัวหนังสือจากเดิม ~11px เป็น ~12.6px และความสูงแถวเป็น 26.5px ช่วยให้อ่านง่าย ชัดเจน สวยงาม เหมาะสมสำหรับการพิมพ์เอกสารราชการจริง โดยใช้พื้นที่แนวตั้ง ~798px จากงบประมาณความสูง A4 1,032px (มีระยะปลอดภัย 234px ป้องกันการล้นหน้า 100%)',
            'แถบเครื่องมือปรับขนาดบนหน้าจอ (Screen-Only Scaling Toolbar): เพิ่มแถบเครื่องมือที่ซ่อนอัตโนมัติเมื่อสั่งพิมพ์ (print:hidden) ประกอบด้วย ๔ พรีเซ็ตมาตรฐาน (กะทัดรัด 100%, ⭐ มาตรฐาน 115% ค่ากลาง, ขยายใหญ่ 125%, ใหญ่พิเศษ 135%), ปุ่ม Stepper ย่อ/ขยายทีละ ๕% (A- / A+) และปุ่มคืนค่ากลาง (115%) พร้อมบันทึกค่าลง localStorage (papor_grade_font_scale)',
            'เพิ่มชุดทดสอบอัตโนมัติ (Automated Proportional Scaling Verification): เพิ่ม scripts/verify-papor-grade-font-scale.mjs ตรวจสอบการจัดการ state, toolbar presets, steppers, และสูตรคูณสัดส่วนในทุกตารางและส่วนลงชื่อ ๓ ตำแหน่ง ผ่านครบถ้วน ๑๑ รายการ',
        ],
    },
    {
        version: 'v1.233.25 (แก้ไขปัญหาข้อมูลเครื่องหมายถูก ✓ ในตารางคุณลักษณะ ๑๒ ข้อ หน้า ๘ และ ๙ ข้อ หน้า ๙ ปพ.6 เด้งหายเมื่อกดบันทึก: เชื่อมต่อการจัดเก็บลงฐานข้อมูล student_obec_evaluations พร้อมระบบ Rehydrate อัตโนมัติ)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'จัดเก็บผลประเมินคุณลักษณะลงฐานข้อมูลจริง (Persist Teacher & Parent Traits to Database): เชื่อมต่อการจัดเก็บข้อมูลการติ๊กคุณลักษณะของนักเรียนขณะอยู่ในโรงเรียน ๑๒ ข้อ (หน้า ๘) และขณะอยู่บ้าน ๙ ข้อ (หน้า ๙) ลงตาราง student_obec_evaluations แยกตามภาคเรียนที่ ๑ และภาคเรียนที่ ๒ ผ่าน paporGradebookService.saveEvaluationsBatch ครอบคลุมทั้งปุ่มบันทึกเฉพาะหน้าและปุ่มบันทึกรวมหลัก',
            'เพิ่มตรรกะ Rehydration ป้องกันข้อมูลเด้งหาย (Automatic State Rehydration): ปรับปรุง useEffect เมื่อ studentYearData ได้รับการอัปเดต ให้ดึงและแปลงข้อมูลผลการประเมินคุณลักษณะจากฐานข้อมูลกลับเข้าสู่ state แทนการล้างเป็นค่าว่าง ({}) แก้ไขอาการเครื่องหมาย ✓ เด้งหายหลังจากกดบันทึกหรือสลับหน้านักเรียนได้อย่างสมบูรณ์',
            'ปรับปรุงข้อความแบนเนอร์และปุ่มบันทึก (Clarify Page 8 & Page 9 Save Actions): อัปเดตข้อความบนแถบโหมดแก้ไขและปุ่มบันทึกเป็น "บันทึกคุณลักษณะและความเห็น" ให้ครอบคลุมทั้งตารางคุณลักษณะและกล่องข้อเสนอแนะ พร้อมคงข้อมูลเดิมใน student_term_promotion_records ไม่ให้สูญหาย',
            'เพิ่มชุดทดสอบอัตโนมัติ (Automated Persistence Test): เพิ่ม scripts/verify-papor-traits-persistence.mjs ตรวจสอบการสร้างแถวข้อมูลคุณลักษณะ การบันทึก และการ rehydrate ข้อมูลใน ปพ.6 ครบถ้วน ๕ รายการ',
        ],
    },
    {
        version: 'v1.233.24 (แก้ไขบั๊ก ReferenceError: Loader2 is not defined เมื่อกดบันทึกความคิดเห็นใน ปพ.6 และย้ายคำสั่งคิวรีคะแนนเข้า Service Layer ตามมาตรฐาน)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'แก้ไขข้อผิดพลาด Loader2 is not defined (Fix Missing Loader2 Import in PaporSixViewer): นำเข้าไอคอน Loader2 จาก lucide-react ใน PaporSixViewer.tsx แก้ไขอาการหน้าเว็บเด้งเกิดข้อผิดพลาดสีแดงเมื่อผู้ใช้กดปุ่ม "บันทึกความคิดเห็น" ของครูประจำชั้น (หน้า ๘) หรือผู้ปกครอง (หน้า ๙) ในสถานะกำลังบันทึก (isPending)',
            'ปรับปรุงการดึงคะแนนผ่าน Service Layer (Standardize Score Fetching in PaporReportsCenter): เพิ่มฟังก์ชัน getScoresForClass ใน paporGradebookService เพื่อดึงคะแนนของนักเรียนทั้งห้อง และปรับปรุง PaporReportsCenter ให้เรียกผ่าน service แทนการยิง Supabase ตรง ปฏิบัติตามกฎ Hard Rules ของระบบอย่างเคร่งครัด',
            'เพิ่มชุดทดสอบการนำเข้าไอคอนครบถ้วน (Papor Icon Import Automated Verification): เพิ่ม scripts/verify-papor-icon-imports.mjs สแกนตรวจสอบการ import ไอคอนทั้งหมดในคอมโพเนนต์ ปพ. ทั้ง ๑๖ ไฟล์ ป้องกันข้อผิดพลาด ReferenceError จากการตกหล่น import ไอคอนซ้ำในอนาคต',
        ],
    },
    {
        version: 'v1.233.23 (เพิ่มช่องแถวเส้นบรรทัด ๗ แถวสำหรับการเขียนด้วยลายมือในตารางความคิดเห็นครูประจำชั้น ปพ.6 หน้า ๘: อำนวยความสะดวกให้ครูจรดปากกาเขียนข้อเสนอแนะได้อย่างประณีตตามมาตรฐาน สพฐ. พร้อมคงความยืดหยุ่นในการพิมพ์ข้อความ)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'สร้างช่องแถวเส้นบรรทัดเขียนลายมือ ๗ แถว (Page 8 Teacher Comments 7-Row Handwriting Lines): ใน PaporSixViewer (หน้า ๘) เพิ่มเส้นบรรทัดเขียนข้อความ ๗ แถว (ความสูงแถวละ 28px พร้อมเส้นประ border-b border-dotted border-black/70) ในกล่องความคิดเห็นทั้งภาคเรียนที่ ๑ และภาคเรียนที่ ๒ เมื่อเว้นว่างไว้ ช่วยให้เมื่อสั่งพิมพ์สมุด ปพ.6 ออกมา ครูประจำชั้นสามารถใช้ปากกาเขียนประเมินด้วยลายมือได้อย่างสบายตา ตัวหนังสือไม่เบียดชิด และเป็นระเบียบเรียบร้อย',
            'สถาปัตยกรรมแสดงผลแบบคู่ขนาน (Dual-Mode Rendering Architecture): หากมีการพิมพ์ข้อความผ่านระบบคอมพิวเตอร์ ระบบจะแสดงผลข้อความพิมพ์อย่างประณีต (text-sm leading-relaxed italic) และสามารถเลือกพิมพ์เฉพาะเทอม ๑ และคงเส้นบรรทัดในเทอม ๒ ไว้สำหรับเขียนลายมือช่วงปลายปีการศึกษาได้อย่างอิสระ',
            'รักษาความสมดุลหน้ากระดาษ A4 หน้าเดียว 100% (Single-Page Fit & Boundary Safety): จัดสรรความสูงของทั้ง ๗ แถวให้พอดีกับ min-h-[255px] เดิม โดยไม่ขยายความสูงรวมของเอกสาร ป้องกันไม่ให้แถวลงชื่อครูประจำชั้นหลุดขอบล่างของหน้ากระดาษ A4',
        ],
    },
    {
        version: 'v1.233.22 (ปรับปรุงตารางสรุปการประเมิน ๓ ด้านใน ปพ.6 ให้สามารถปลดติ๊กออกเป็นค่าว่างได้: รองรับการคลิกซ้ำเพื่อยกเลิกเครื่องหมาย ✓ สลับเกรดอิสระ และบันทึกผลลงฐานข้อมูลจริง student_term_promotion_records และ student_obec_evaluations)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ระบบปลดเครื่องหมายติ๊กเป็นค่าว่างและสลับเกรดอิสระ (Evaluation Summaries Untick to Blank & Grade Switching): ใน PaporSixViewer (หน้า ๖) ตารางสรุปการประเมินผลการอ่าน คิดวิเคราะห์ และเขียน, คุณลักษณะอันพึงประสงค์, และสมรรถนะ ปรับปรุงระบบ handleToggleEval ให้รองรับการคลิกซ้ำที่ช่องเดิมเพื่อปลดเครื่องหมาย ✓ ออกเป็นค่าว่าง (\'\') หรือคลิกเลือกเกรดอื่นเพื่อย้ายตำแหน่งอย่างแม่นยำ พร้อมป้องกัน fallback ค่าปริยายเป็น \'ดีเยี่ยม\' เมื่อเป็นค่าว่าง',
            'บันทึกผลการประเมิน ๓ ด้านลงฐานข้อมูลจริง (3-Dimension Evaluations Database Persistence): ขยาย saveStudentMutation ให้แปลงเกรดเป็นรหัสฐานข้อมูล (\'ดย\', \'ด\', \'ผ\', หรือ \'\') พร้อมซิงค์ reading_grade, character_grade, และ competency_grade ไปยังตาราง student_term_promotion_records ผ่าน paporGradebookService.syncDimensionToPromotions และบันทึกแถวสรุปผล (category_key: \'summary\') ลงตาราง student_obec_evaluations',
            'เชื่อมโยงการแสดงผลไปยังหน้า ๗ และ ๑๐ และปุ่มล้างข้อมูล (Cross-Page Display Synchronization & Clear Handler): หน้า ๗ (ผลการประเมิน ๔ มิติ) และหน้า ๑๐ (สรุปผลการเรียน) เชื่อมต่อ customEvaluations ให้แสดงผลสถานะตรงกันแบบเรียลไทม์ พร้อมปรับปรุงปุ่มล้างข้อมูลตัวอย่าง (handleClearAllToBlank) ให้ล้างผลการประเมินทั้ง ๓ ด้านเป็นค่าว่างได้อย่างสมบูรณ์',
        ],
    },
    {
        version: 'v1.233.21 (ปรับปรุงสัดส่วนตัวอักษรต่อตารางและการจัดหน้า ปพ.6 หน้า ๘ ให้สมดุล อ่านง่าย คมชัดเมื่อพิมพ์: ขยายฟอนต์สารบรรณ text-sm/13.5px, เพิ่มขนาดหัวข้อและสัญลักษณ์ ✓, และปรับความสูงกล่องความคิดเห็นป้องกันการล้นหน้ากระดาษ A4)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ขยายขนาดตัวอักษรให้อ่านง่าย คมชัดเมื่อพิมพ์ (Page 8 Enhanced Typography): อัปเกรดขนาดฟอนต์ในหน้า ๘ (ความเห็นของครูประจำชั้น) จากเดิม text-xs (12px) ขึ้นเป็น text-sm (14px) / text-[13.5px] สำหรับข้อความคุณลักษณะ ๑๒ ข้อ พร้อมขยายหัวเรื่องเป็น text-lg font-bold, คำชี้แจงเป็น text-sm, และชื่อนักเรียนมุมขวาบนเป็น text-sm font-semibold แบบเต็มคำ',
            'ปรับสัดส่วนตัวอักษรต่อตารางให้สมดุล ไม่ชิดไม่ติด ไม่แน่น ไม่เล็ก (Balanced Cell-to-Font Proportions): ปรับระยะ Padding ขอบตาราง (px-3 py-0.5) ในแถวตารางสูง 30px ช่วยให้ตัวอักษรเต็มช่องอย่างสง่างาม ไม่ลอยเป็นจุดเล็กๆ ในช่องว่าง และอัปเกรดหัวตารางตัวเลือกระดับคุณภาพ (ดีเยี่ยม, ดี, พอใช้, ปรับปรุง) เป็น text-xs font-semibold พร้อมขยายเครื่องหมาย ✓ เป็น text-sm font-bold เด่นชัด',
            'ปรับความสูงกล่องความคิดเห็นป้องกันการหลุดหน้า A4 (A4 Single-Page Fit & Safety Margin): ปรับความสูงกล่องความคิดเห็นเพิ่มเติมเป็น min-h-[255px] เพื่อดึงแถวลงชื่อครูประจำชั้นท้ายหน้า (ลงชื่อ ... ครูประจำชั้น) ให้กลับเข้ามาปรากฏบนหน้ากระดาษอย่างสมบูรณ์แบบบน A4 แผ่นเดียว 100% โดยความสูงรวมของหน้าอยู่ที่ ~850px ปลอดภัยจากขีดจำกัดความสูงกระดาษ',
        ],
    },
    {
        version: 'v1.233.20 (ปรับปรุงตารางกิจกรรมพัฒนาผู้เรียนใน ปพ.6 ให้แก้ไขและติ๊กได้อิสระ 3 สถานะ: ผ่าน, ไม่ผ่าน, และยังไม่ติ๊ก พร้อมบันทึกผลลงฐานข้อมูลจริง student_obec_evaluations และ student_term_promotion_records)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ระบบสลับสถานะ 3 ทางสำหรับกิจกรรมพัฒนาผู้เรียน (3-Way Toggle for Development Activities): ใน PaporSixViewer (หน้า ๖) เพิ่ม interactive toggle สำหรับกิจกรรมทั้ง ๔ ด้าน (ลูกเสือ/เนตรนารี, แนะแนว, ชุมนุม, เพื่อสังคมและสาธารณประโยชน์) ให้สามารถคลิกสลับระหว่าง \'ผ่าน\' (เครื่องหมาย ✓ ในช่องผ่าน), \'ไม่ผ่าน\' (เครื่องหมาย ✓ ในช่องไม่ผ่าน), และคลิกซ้ำเพื่อล้างเป็นช่องว่าง (\'ยังไม่ติ๊ก\') ในโหมดแอดมินกรอกเอง',
            'บันทึกสถานะกิจกรรมรายกิจกรรมลงฐานข้อมูลจริง (Development Activities Database Persistence): ขยาย saveStudentMutation ให้บันทึกผลการประเมินทั้ง ๔ กิจกรรม (scout, guidance, club, social) พร้อมแถวสรุปผล (summary) ลงตาราง student_obec_evaluations และซิงค์ activities_status ไปยังตาราง student_term_promotion_records ผ่าน paporGradebookService.syncDimensionToPromotions เมื่อกดปุ่ม "💾 บันทึกคะแนน/กิจกรรม (คนปัจจุบัน)"',
            'เชื่อมโยงการแสดงผลไปยังหน้า ๗ และระบบแยกสถานะรายบุคคล (Page 7 & Multi-Student Isolation): ปรับปรุงหน้า ๗ ให้แสดงผลตามกิจกรรมจริงแต่ละรายการ (ผ่าน (ผ), ไม่ผ่าน (มผ), หรือ -) พร้อมสรุปผลแบบเรียลไทม์ และรีเซ็ต customActivities ทุกครั้งที่มีการสลับนักเรียนหรือกดล้างเป็นช่องว่าง ป้องกันค่าค้างข้ามคน',
        ],
    },
    {
        version: 'v1.233.19 (ตรวจพบและแก้ไขบั๊กเชิงระบบ ปพ.5 และ ปพ.6 รอบด้าน: แก้ไขการดึงคะแนนและลำดับที่ในศูนย์รายงาน, ปรับสูตรคำนวณ GPA สพฐ. ถ่วงน้ำหนัก, ป้องกัน State Leak ระหว่างสลับนักเรียน, และขยายการบันทึกความคิดเห็นครู/ผู้ปกครองลงฐานข้อมูล)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'แก้ไขการจับคู่ประเภทคะแนนและคำนวณลำดับที่ในศูนย์รายงาน (PaporReportsCenter Score Mapping & Tied Rank Fix): ปรับปรุงการจับคู่ score_type ในตาราง score_records ให้ตรงกับฐานข้อมูลจริง (\'เก็บ\', \'กลางภาค\', \'ปลายภาค\') แทนคำค้นเดิม (\'ระหว่างเรียน_T1\') ทำให้นำคะแนนจริงมาคำนวณเกรดได้ถูกต้อง 100% พร้อมแก้ไขสูตรการจัดลำดับที่ (Rank) ให้รองรับการครองอันดับร่วม (Tied Rank) เมื่อมีนักเรียนได้เกรดเฉลี่ยเท่ากัน',
            'แก้ไขสูตรคำนวณเกรดเฉลี่ย GPA สพฐ. ถ่วงน้ำหนัก (PrintableStudentReportCard GPA Calculation): แก้ไขบั๊กสูตรคำนวณเกรดเฉลี่ยสะสมจากเดิมที่นำคะแนนรวมหารหน่วยกิต มาเป็นสูตรมาตรฐาน สพฐ. ผลรวมของ (เกรด × น้ำหนักหน่วยกิต) หารด้วยผลรวมน้ำหนักหน่วยกิต ให้ผลลัพธ์อยู่ในช่วง 0.00–4.00 ถูกต้องตามหลักวิชาการ พร้อมจัดฟอร์แมตเลขที่นักเรียนและปีการศึกษาเป็นตัวเลขไทย',
            'ป้องกัน State Leakage ระหว่างสลับดูนักเรียนใน ปพ.6 (Student State Isolation & Rehydration): เพิ่ม useEffect ตรวจจับการเปลี่ยน selectedStudentId เพื่อล้างค่า draft และรีเซ็ต customSubjectScores, traits, growth, และ remarks ป้องกันคะแนนหรือหมายเหตุของนักเรียนคนก่อนหน้าติดไปแสดงผลหรือบันทึกทับนักเรียนคนใหม่',
            'ระบบบันทึกและแสดงความคิดเห็นครูและผู้ปกครองลงฐานข้อมูลจริง (Teacher & Parent Comments Persistence): เพิ่ม saveCommentsMutation ใน PaporSixViewer บันทึกข้อความลงตาราง student_term_promotion_records ผ่าน paporGradebookService.savePromotionsBatch พร้อมเพิ่มปุ่มบันทึกความคิดเห็นในหน้า ๘ และหน้า ๙ และแสดงข้อความที่บันทึกแล้วในโหมดดูปกติ',
            'ขยายการกระจายแคช TanStack Query ครอบคลุมทั้งระบบ: อัปเดต PaporGradebookGrid ให้ Invalidate แคช papor-class-scores, papor-student-year, student-papor-year-data, และ score_records เมื่อมีการบันทึกคะแนน เพื่อให้หน้า ปพ.6 และศูนย์รายงานอัปเดตข้อมูลแบบไร้รอยต่อ',
        ],
    },
    {
        version: 'v1.233.18 (ซิงค์ผลการประเมิน ๔ มิติข้ามแท็บแบบ Real-Time และยกระดับเอกสารทางการสำหรับพิมพ์: คำนวณผลสรุปและซิงค์ student_term_promotion_records, เครื่องหมาย ✓ อัตโนมัติใน ปพ.6 แผ่นเดียว, และปรับชื่อหัวหน้าวิชาการ/ปีการศึกษา ๒๕๖๙ ใน ปพ.5-ป และ ปพ.7)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ซิงค์ผลการประเมิน ๔ มิติเข้าสู่ระบบตัดสินเลื่อนชั้น (4-Dimension Evaluations & Promotion Sync): ใน PaporEvaluationsManager คำนวณผลสรุปมิติ (สมรรถนะ, คุณลักษณะ, อ่านคิดวิเคราะห์ -> ดย/ด/ผ, กิจกรรม -> ผ/มผ) บันทึกแถว summary ใน student_obec_evaluations และซิงค์เข้าสู่ student_term_promotion_records อัตโนมัติโดยไม่กระทบข้อมูลเดิม',
            'การกระจายแคชข้ามแท็บ TanStack Query (Real-time Cross-tab Invalidation): เพิ่ม Invalidation สำหรับ student-papor-year-data, papor-promotions, papor-student-year, และ papor-reports-promotions ทำให้สลับระหว่างแท็บสมุดเกรด, การประเมิน, เลื่อนชั้น, ศูนย์รายงาน, และสมุดพก ปพ.6 แสดงข้อมูลล่าสุดทันทีโดยไม่ต้องรีเฟรชหน้าเว็บ',
            'ยกระดับเอกสารทางการ ปพ.5-ป, ปพ.6, และ ปพ.7 (Official Printable Reports Enhancement): ปรับปรุง PrintableClassSummaryReport แสดงชื่อหัวหน้าฝ่ายวิชาการ "นางสาวมะลิวัลย์ จรุงพันธ์", ปรับปรุง PrintableAcademicCertificate ให้แปลงปีการศึกษา ๒๕๖๙ เป็นเลขไทยอัตโนมัติ (๓๑ มีนาคม ๒๕๖๙), และเพิ่มเครื่องหมายถูก (✓) ในตารางกิจกรรมและตารางสรุป ๓ ด้านของ PrintableStudentReportCard ตามผลประเมินจริง',
            'ผูกข้อมูลจริงในศูนย์ออกรายงาน (PaporReportsCenter Live Binding): ดึงข้อมูลการตัดสินเลื่อนชั้นและการประเมินจริงมาแสดงผลในสลิปผลการเรียนผู้ปกครองและใบรับรอง ปพ.7 แทนการใช้ค่าจำลองเดิม',
        ],
    },
    {
        version: 'v1.233.17 (เชื่อมโยงฐานข้อมูลจริงเข้าสู่สมุด ปพ.6 ครบทุกหน้า: ประวัติผู้เรียนและครอบครัว ๑๓ หลักหน้า ๓, สุขภาพและน้ำหนัก-ส่วนสูงบันทึกออนไลน์หน้า ๔, ตาราง ๔ มิติมาตรฐาน สพฐ. หน้า ๖–๗, และเวลาเรียน-การเลื่อนชั้นหน้า ๑๐)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'หน้า ๓ ข้อมูลประวัติผู้เรียนและครอบครัวฉบับเต็ม สพฐ. (Real Demographics & 13-Digit Thai ID): ดึงข้อมูลจริงจากตาราง students แปลงเลขประชาชน ๑๓ หลักและวันเกิดเป็นภาษาไทย (เช่น ๖ ตุลาคม ๒๕๕๙), คำนวณอายุ ณ ๑๖ พ.ค. ๒๕๖๙ อัตโนมัติ (ปี/เดือน), แสดงข้อมูลบิดา มารดา ผู้ปกครอง และที่อยู่ครบถ้วนในแผ่น A4 หน้าเดียว',
            'หน้า ๔ สุขภาพและน้ำหนัก-ส่วนสูงเชื่อมต่อตาราง student_growth_measurements: แสดงค่าน้ำหนัก ส่วนสูง แปลผลตามเกณฑ์ และภาวะโภชนาการ พร้อมปุ่มบันทึกค่าน้ำหนัก-ส่วนสูงลงฐานข้อมูลจริงในโหมดแก้ไข ไม่ต้องเข้าหน้าอื่น',
            'หน้า ๖ และหน้า ๗ กิจกรรมพัฒนาผู้เรียน & ผลการประเมิน ๔ มิติตรงตามฐานข้อมูล (4-Dimension Evaluations Binding): ใส่เครื่องหมาย ✓ ในตารางสรุป ๓ มิติท้ายหน้า ๖ อัตโนมัติ และยกระดับหน้า ๗ สู่ตารางมาตรฐาน สพฐ. ครบ ๔ ด้าน (กิจกรรมพัฒนาผู้เรียน ๔ กิจกรรม, คุณลักษณะฯ ๘ ข้อ, สมรรถนะ ๕ ด้าน, อ่านคิดวิเคราะห์ ๕ ข้อ) ดึงผลจริงจาก student_obec_evaluations',
            'หน้า ๑๐ เวลาเรียน สรุปผลการเรียน และลายเซ็นทางการ (Promotion Summary & Registrar Blank Line): ดึงเวลาเรียนร้อยละจริงจาก student_term_promotion_records (ตัวเลขไทย), กำหนด GPA เป็นขีด (-) ในโหมดเทอม ๑ ตามระเบียบ สพฐ., แสดงผลเลื่อนชั้นสู่ ป.๕, และปรับช่องลายเซ็นนายทะเบียนเป็นเส้นประ ( .................................................... ) ตามความต้องการของโรงเรียน',
        ],
    },
    {
        version: 'v1.233.16 (เพิ่มระบบบันทึกคะแนน ปพ.6 ลงฐานข้อมูล และแก้ Bug Check Constraint ในสมุดเกรด ปพ.5: ปุ่มเซฟรายบุคคล, ฟังก์ชัน Safe Batch Fill กระจายเฉพาะวิชาที่ว่างให้ทั้งห้อง, และปรับ score_type ให้ถูกต้อง)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'เพิ่มปุ่มบันทึกคะแนนรายบุคคลในหน้า ปพ.6 (Single Student Score Persistence): เพิ่มปุ่ม "💾 บันทึกคะแนน (คนปัจจุบัน)" ในแถบเครื่องมือโหมดแก้ไขหน้า ๖ เพื่อนำคะแนนที่พิมพ์ลงตาราง (เช่น คณิต, ศิลปะ, อังกฤษสื่อสาร) บันทึกเข้า score_records (score_type = กลางภาค, max_score = 50) ใน Supabase ได้ทันที ไม่ต้องพิมพ์ซ้ำ',
            'ฟังก์ชันเติมวิชาที่ว่างให้เพื่อนทั้งห้องแบบปลอดภัย (Safe Batch Fill for Class): เพิ่มปุ่ม "👥 ใช้คะแนนช่องที่ว่างกับเพื่อนทั้งห้อง" ช่วยให้แอดมินนำคะแนนวิชาที่เพิ่งกรอกไปบันทึกให้กับเพื่อนร่วมชั้น ป.4 ทุกคนที่ยังไม่มีคะแนน โดยระบบจะไม่แตะต้องหรือเขียนทับคะแนนสอบจริง 8 วิชาเดิมของนักเรียนคนอื่นอย่างเด็ดขาด',
            'แก้ไข Database Check Constraint ในสมุดเกรด ปพ.5 (Gradebook Grid Constraint Compliance): แก้ไข PaporGradebookGrid ให้ใช้ score_type เป็น \'เก็บ\' และ \'ปลายภาค\' แทน \'ระหว่างเรียน_T1\' ซึ่งขัดกับ Database Check Constraint ของตาราง score_records ทำให้ครูและแอดมินบันทึกคะแนน ปพ.5 ออนไลน์ได้สำเร็จ 100%',
        ],
    },
    {
        version: 'v1.233.15 (เชื่อมโยงและแปลงคะแนนสอบชั้น ป.4 จาก Exam System เข้าสู่สมุด ปพ.6 หน้า ๖: ปรับสเกลช่วงคะแนน ๓๕–๔๕ คะแนน และเว้นว่างวิชาที่ไม่มีการสอบเพื่อให้แอดมินกรอกเพิ่มเติม)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'แปลงคะแนนสอบรายวิชาชั้น ป.4 สู่ช่วง ๓๕–๔๕ (Exam System Score Scaling to 35–45 Range): ดึงคะแนนผลการสอบของนักเรียนชั้น ป.4 ทั้ง 8 คนจาก exam_submissions ในระบบ Exam System และปรับสเกลคะแนนเต็ม 50 เข้าสู่ช่วงคะแนน ๓๕–๔๕ ตามสูตร round(35 + 10 * (raw / max)) ผ่าน Migration 578 ลงในตาราง score_records ภาคเรียนที่ 1 ปีการศึกษา 2569',
            'แมปตรงตาม ๘ รายวิชาที่มีการสอบ (Accurate 8-Subject Mapping): จับคู่วิชาภาษาไทย, วิทยาศาสตร์และเทคโนโลยี, สังคมศึกษา ศาสนาฯ, ประวัติศาสตร์, สุขศึกษาและพลศึกษา, การงานอาชีพ, ภาษาอังกฤษ, และการป้องกันการทุจริต ลงในช่องคะแนนที่ได้ โดยกรณีนักเรียนสอบมากกว่าหนึ่งครั้งจะเลือกผลคะแนนที่ดีที่สุด',
            'เว้นว่างวิชาที่ยังไม่มีการจัดสอบ (Blank Untested Subjects for Manual Admin Input): รายวิชาที่ไม่มีการจัดสอบในระบบ (คณิตศาสตร์ 4, ศิลปะ 4, ภาษาอังกฤษเพื่อการสื่อสาร 4) จะเว้นว่างเป็นช่องเปล่า ไม่แสดงเลข 0 เพื่อให้คุณครูและแอดมินสามารถกรอกเพิ่มเติมได้ในโหมดแก้ไข พร้อมคำนวณคะแนนรวมเฉพาะวิชาที่มีคะแนนอย่างแม่นยำ',
        ],
    },
    {
        version: 'v1.233.14 (ป้องกันหน้าจอกระพริบและรีเฟรชเองเมื่อสลับแท็บเบราว์เซอร์: ปรับปรุง AuthProvider และ Session Lifecycle ไม่ให้ Unmount และเสริม State Persistence ให้หน้า ปพ.6)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ป้องกันการรีเฟรชเองเมื่อสลับแท็บ (Tab Switch & Background Token Refresh Stability): แก้ไข AuthProvider ไม่ให้เพิ่มค่า identity.generation เมื่อเกิดเหตุการณ์ TOKEN_REFRESHED ของผู้ใช้คนเดิม ทำให้ TanStack Query ไม่ล้าง cache และไม่ทำให้ loading กลายเป็น true ซึ่งเดิมเป็นสาเหตุให้ ProtectedRoute สั่ง Unmount หน้าเว็บทั้งหมดออกจาก DOM ทันทีที่สลับแท็บกลับมา',
            'คงสภาพสิทธิ์และการแสดงผลหน้าจออย่างราบรื่น (Seamless Session & Role Continuity): คงค่า readyPermissions และบทบาท (isAdmin, isTeacher) ไว้อย่างต่อเนื่องในขณะที่มีการต่ออายุ session เบื้องหลัง ตัดวงจรการกระพริบและแสดง spinner คั่นหน้าจอโดยไม่จำเป็น',
            'เสริมความคงทนของข้อมูลหน้า ปพ.6 ด้วย sessionStorage (Papor Suite State Persistence): เพิ่มการบันทึกและอ่านค่าหน้าปัจจุบัน (currentPage 1–10), โหมดการดู (viewMode), นักเรียนที่เลือก (selectedStudentId), และแท็บการทำงาน (papor_active_tab) ลงใน sessionStorage เพื่อให้ตำแหน่งงานของผู้ใช้ไม่สูญหายแม้จะมีการกดรีเฟรชเบราว์เซอร์',
        ],
    },
    {
        version: 'v1.233.13 (ขยายช่องความคิดเห็นเพิ่มเติมของครูประจำชั้น และยืดตารางคุณลักษณะ ๑๒ ข้อเต็มหน้า A4: สมุด ปพ.6 หน้า ๘ กระจายสัดส่วนสมดุล ลดช่องว่างท้ายแผ่นเหลือ ๘๘px ปลอดภัยไม่ล้นหน้า ๒)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ขยายช่องความคิดเห็นเพิ่มเติมของครูประจำชั้น (Expanded Teacher Comments Box): ปรับขนาดกล่องประเมินความคิดเห็น ๒ ภาคเรียนจาก min-h-[110px] เป็น min-h-[320px] เพิ่มพื้นที่เขียนเกือบ ๓ เท่า พร้อมขยายช่องพิมพ์ textarea เป็น rows={8} min-h-[240px]',
            'ยืดตารางคุณลักษณะ ๑๒ ข้อลงด้านล่าง (Stretched Traits Table): เพิ่มความสูงของแถวคุณลักษณะจาก h-5 (๒๐px) เป็น h-[30px] (๓๐px) และแถวลงชื่อเป็น h-8 พร้อมขยายฟอนต์เป็น text-xs ช่วยให้อ่านง่ายและทำเครื่องหมาย ✓ ได้อย่างชัดเจน',
            'จัดเต็มหน้ากระดาษ A4 ไร้พื้นที่ว่างท้ายแผ่น (Balanced A4 Vertical Fill): จากเดิมมีพื้นที่สีขาวท้ายแผ่นเหลือถึง ๔๘๗px ปรับเกลี่ยระยะห่าง space-y-4 และ pt-8 pb-2 ทำให้ความสูงรวมอยู่ที่ ๙๔๓.๕px กระจายเต็มแผ่น A4 สวยงาม และเหลือขอบปลอดภัย ๘๘.๓px ไม่ล้นไปหน้าที่ ๒',
        ],
    },
    {
        version: 'v1.233.12 (จัดตำแหน่งชื่อผู้ลงนามท้ายแบบฟอร์ม ปพ.6 ให้ตรงกึ่งกลางเส้นประลายเซ็นพอดี: โครงสร้าง 3-Part Flex Column บรรจบ 0.0px Offset และคงคุณสมบัติพิมพ์ A4 พอดี 1 หน้า)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'จัดตำแหน่งชื่อผู้ลงนามตรงกึ่งกลางเส้นประ (Dedicated Center Column Flexbox): แก้ปัญหาความกว้างที่ไม่เท่ากันของคำนำหน้า "ลงชื่อ" (5 ตัวอักษร) และคำต่อท้ายตำแหน่ง ("ครูประจำชั้น", "หัวหน้าวิชาการ", "ผู้อำนวยการโรงเรียน" 12-18 ตัวอักษร) โดยปรับเป็นโครงสร้าง 3-part Flexbox ที่รวมเส้นประและชื่อผู้ลงนามไว้ในคอลัมน์แนวตั้งเดียวกัน',
            'วัดพิกัดเรขาคณิตตรงเป๊ะ 0.0px (Verified Geometric Alignment): ขยับชื่อผู้ลงนามมาทางซ้ายเล็กน้อยให้อยู่กึ่งกลางใต้เส้นประลายเซ็นพอดี วัดความคลาดเคลื่อนด้วย Playwright ได้ 0.00px ทุกตำแหน่ง (ครูประจำชั้น, หัวหน้าวิชาการ, ผู้อำนวยการโรงเรียน)',
            'รองรับทั้งการแสดงผลบนจอและการพิมพ์ A4: อัปเดตทั้งใน PaporSixViewer (หน้า 6) และ PrintableStudentReportCard ควบคุมขนาดและการจัดวางให้พอดีหน้ากระดาษ A4 หน้าเดียว ไม่ล้นไปหน้าที่ 2 พร้อมผ่าน Verifier ทั้งหมด 100%',
        ],
    },
    {
        version: 'v1.233.11 (แก้ไขข้อผิดพลาด ReferenceError: ee is not defined ในหน้าสมุด ปพ.6: ย้ายฟังก์ชันแปลงตัวเลขไทย toThaiNumerals สู่ระดับ Top-level Module Scope ป้องกันการตัดทิ้งของ Minifier)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'แก้ไข ReferenceError: ee is not defined: ปรับฟังก์ชัน toThaiNumerals ให้เป็น Top-level pure utility function นอกคอมโพเนนต์ PaporSixViewer เพื่อป้องกันปัญหา Temporal Dead Zone (TDZ) และ Dead Code Elimination ของ Vite/Rollup/Terser minifier',
            'ลบคำประกาศฟังก์ชันหลัง return: ทำความสะอาดโค้ดภายใน PaporSixViewer ไม่ให้มีคำสั่ง const declaration นอกฟังก์ชันหลังคำสั่ง return ซึ่งทำให้เกิดการอ้างอิงตัวแปรที่ไม่ได้ประกาศที่ Runtime',
            'ตรวจสอบความสมบูรณ์ของ Bundle: ผ่านการคอมไพล์ TypeScript 100%, รัน Print Isolation & Form verifiers 100%, และตรวจสอบ assets ที่ build ออกมาให้ทำงานได้อย่างถูกต้องไร้ข้อผิดพลาด',
        ],
    },
    {
        version: 'v1.233.10 (ย้ายและปรับปีการศึกษาเป็นปี 2569 ทั่วทั้งระบบ: ถ่ายโอน 63 รายวิชามาตรฐานและโครงสร้างครูประจำชั้นในฐานข้อมูล, อัปเดต Service layer, โมดูล ปพ.5-ปพ.6, ระบบงานวิชาการ และหน้าหลัก)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ย้ายข้อมูลและโครงสร้างปีการศึกษา 2569 ในฐานข้อมูล Supabase (Migration 577): คัดลอก 63 รายวิชามาตรฐาน ป.1 - ป.6 ครบถ้วน, ถ่ายโอนการมอบหมายครูประจำชั้น 3 คู่ 6 ห้องเรียน, ผลการประเมิน 4 มิติ และสถิติการเลื่อนชั้น พร้อมตั้งค่า academic_year = 2569 ใน school_settings',
            'อัปเดต Service Layer & Data Access สู่ปี 2569: ปรับค่าปริยาย (Default parameter) ใน teacher-class-assignment.service.ts ทุกเมธอด (listAssignments, getTeacherAssignedClasses, getClassHomeroomTeacher, syncMultiGradeFlags, ฯลฯ) และตัวแยกไฟล์ปพ.ใน papor-evaluation.service.ts เป็น 2569',
            'ปรับค่าปริยายในคอมโพเนนต์ระบบ ปพ. และการวัดผล (Papor Suite Alignment): ปรับ PaporGenerator, PaporSixViewer, PaporReportsCenter, PaporGradebookGrid, PaporEvaluationsManager, PaporPromotionManager, PaporSubjectManager, และ TeacherClassAssignmentManager ให้ใช้ 2569 เป็นปีเริ่มต้น',
            'ปรับปรุงระบบงานวิชาการ, บุคลากร, รับสมัครนักเรียน และหน้าหลัก: อัปเดต AcademicCalendarManagement, ClassScheduleManagement, LessonPlanManagement, PAManagement, AdmissionsManagement, OrdersManagement, StudentCard, StudentQRSheet, HomeMainContent, HomeRightSidebar, leaderboard.html, scores.html สู่ปีการศึกษา 2569',
        ],
    },
    {
        version: 'v1.233.9 (ยกระดับหน้าปกสมุด ปพ.6 แบบรายงานประจำตัวนักเรียน: ใช้ตรา รร.บ้านคำไผ่เดี่ยว, ตัวเลขไทย 100% เฉพาะหน้าปก, รวมแถวครูประจำชั้นตัดแถว ๒ ออก, กระจายช่องไฟเต็มหน้า A4 ไม่กระจุกตัว, และขยายฟอนต์ใหญ่คมชัดสมศักดิ์ศรี)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ตราโรงเรียนบ้านคำไผ่เดี่ยวสง่างาม (Single Official School Crest): ปลดตรา สพฐ. ออกทั้งหมด เหลือเฉพาะตราประจำโรงเรียนบ้านคำไผ่ (/logos/school-logo.webp) ขนาดใหญ่ w-32 h-32 จัดกึ่งกลางเด่นชัด',
            'ตัวเลขไทย 100% เฉพาะหน้าปก (Strict Thai Numerals on Cover): แปลงตัวเลขทุกตำแหน่งบนหน้าปกเป็นเลขไทย (เลขประจำตัว ๑๓๑๙, เลขที่ ๑, ปีการศึกษา ๒๕๖๘/๒๕๖๙, ชั้นประถมศึกษาปีที่ ๔, เขต ๒)',
            'รวมแถวครูประจำชั้นและตัดแถว ๒ ออก (Streamlined Homeroom Teacher Row): ปรับป้ายกำกับเป็น "ครูประจำชั้น" บรรทัดเดียว ดึงชื่อครูประจำชั้นจริงจากระบบ และตัดแถวที่ ๒ ออกทั้งหมด',
            'กระจายช่องไฟเต็มแผ่น A4 และขยายฟอนต์ใหญ่คมชัด (Cover A4 Canvas Distribution & Typography): กำหนด min-h-[265mm] flex flex-col justify-between py-6 เกลี่ยระยะห่างระหว่างส่วน space-y-6, my-8 sm:my-10, pt-12 sm:pt-16 ครอบคลุม ~88% ของหน้ากระดาษ ไม่กระจุกตัว พร้อมขยายฟอนต์หัวเรื่อง text-2xl/text-3xl, ข้อมูล text-base/text-lg, ลายเซ็น ผอ. text-lg/text-xl',
        ],
    },
    {
        version: 'v1.233.8 (ปรับระยะช่องไฟและตาราง ปพ.6 เกลี่ยกระจายเต็มหน้า A4 พอดี 1 แผ่น ไม่ล้นกรอบ: ขยายความสูงแถว 11 วิชา, กิจกรรมพัฒนาผู้เรียน, การประเมิน 3 ด้าน, และเว้นระยะบล็อกลายมือชื่อทางการ 3 ตำแหน่ง)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'เกลี่ยระยะช่องไฟและตารางเต็มหน้า A4 (A4 Vertical Distribution): แก้ไขปัญหาเนื้อหา ปพ.6 กระจุกตัวอยู่ด้านบน (~59%) โดยขยายความสูงแถวตาราง 11 วิชา (h-7, py-1, text-[12px]), กิจกรรมพัฒนาผู้เรียน (h-7), และสรุปการประเมิน 3 ด้าน (h-7) ให้ครอบคลุม ~81-86% ของพื้นที่พิมพ์ได้จริง',
            'เพิ่มความชัดเจนของตัวอักษรและช่องเซ็นชื่อ (Readability & Signature Breathing Room): ขยายตราประจำโรงเรียน (w-14 h-14), หัวข้อและชื่อนักเรียน (text-sm), พร้อมเพิ่มช่องไฟในบล็อกลายมือชื่อ 3 ตำแหน่ง (pt-3, pt-5, space-y-1.5) ให้มีพื้นที่เซ็นชื่อและประทับตราโรงเรียนที่กว้างขวาง สวยงาม',
            'รับประกัน 1 แผ่นถ้วนและตารางไม่ล้นกรอบ (Zero Overflow & Single-Page Fit): ควบคุมระยะขอบกระดาษพิมพ์ @page { size: A4 portrait; margin: 6mm 10mm 6mm 10mm; } คงคำสั่ง page-break-inside: avoid และ break-inside: avoid พร้อมเว้น Safe Buffer (~205px) การันตี 100% ว่าเอกสารพิมพ์ออก 1 แผ่นพอดีเสมอ ไม่แตกเป็นหน้า 2',
        ],
    },
    {
        version: 'v1.233.7 (ระบบสั่งพิมพ์ ปพ.6 ไร้สิ่งรบกวน 100% Print Isolation: ซ่อน Navbar, Sidebar, หัวเรื่องเว็บ, แถบตัวกรอง, และแท็บเมนูทั้งหมด พร้อมจัดแบบฟอร์ม ปพ.6 ชั้น ป.4 เต็มหน้า A4 พอดีหน้าเดียว ไม่แตกไปหน้า 2)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ตัดส่วนควบคุมเว็บไซต์ทั้งหมดตอนสั่งพิมพ์ (100% Print Isolation): ซ่อน Navbar, Sidebar, แถบหัวเรื่องระบบ, การ์ดข้อมูลครูประจำชั้น, และแถบแท็บ 9 เมนู ด้วย CSS @media print อย่างสมบูรณ์ ไม่ให้มีส่วนประกอบที่ไม่ใช่ข้อมูล ปพ. ติดไปในการพิมพ์',
            'จัดแบบฟอร์ม ปพ.6 ชั้น ป.4 เต็มพอดีหน้า A4 หน้าเดียว (A4 Single-Page Full Fit): ล็อกขนาดกระดาษ @page { size: A4 portrait } ปรับความสูงแถวและระยะขอบของตาราง 11 รายวิชา, กิจกรรมพัฒนาผู้เรียน, การประเมิน 3 ด้าน, และบล็อกลายมือชื่อ 3 ตำแหน่ง ให้รวมอยู่บนหน้ากระดาษ A4 หน้าแรกหน้าเดียวพอดี 100% ไม่ล้นไปหน้า 2',
            'ป้องกันการแตกหน้าและรองรับการพิมพ์ทุกเบราว์เซอร์ (Break-Inside Prevention): กำหนด page-break-inside: avoid และ break-inside: avoid ให้กับคอนเทนเนอร์เอกสารและตารางทั้งหมด พร้อมล้างระยะขอบตัวครอบเมื่อพิมพ์',
        ],
    },
    {
        version: 'v1.233.6 (แก้ไขข้อมูลโรงเรียนบ้านคำไผ่ สพป.อุดรธานี เขต 2 ถูกต้อง 100%, แสดงตราโรงเรียนทางการทุกจุด, ปรับแบบฟอร์ม ปพ.6 ชั้น ป.4 ตามต้นฉบับจริง, อัปเดตชื่อผู้บริหาร ผอ. สมพิศ แรงน้อย และ หน.วิชาการ มะลิวัลย์ จรุงพันธ์)',
        date: '7 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'แก้ไขข้อมูลเขตพื้นที่การศึกษาทั่วทั้งระบบ (สพป.อุดรธานี เขต 2): แก้ไขข้อผิดพลาดที่ระบุเป็น สพป.ยโสธร เขต 1 ให้เป็น "สำนักงานเขตพื้นที่การศึกษาประถมศึกษาอุดรธานี เขต 2" (หรือ เขต ๒) ครบถ้วนทุกเอกสารทางการ (ปพ.6, ปพ.5-ป, ปพ.7, สลิปแจ้งผล)',
            'แสดงตราสัญลักษณ์โรงเรียนบ้านคำไผ่ทางการ (Official School Crest): บันทึกและดึงไฟล์ภาพตราประจำโรงเรียน (/logos/school-logo.webp) มาแสดงผลทันทีทุกจุด แทนที่กล่องข้อความหลอกเดิม',
            'ปรับแบบฟอร์ม ปพ.6 รายบุคคลของชั้น ป.4 ตรงตามภาพต้นฉบับ 100%: แสดงตาราง 11 รายวิชามาตรฐาน ป.4 (คะแนนเต็ม 100 ทุกวิชา, คะแนนเต็มรวม 1100), จัดวางคอลัมน์หมายเหตุ "คะแนนที่ได้" และ "เกรดเฉลี่ย", ตารางกิจกรรมพัฒนาผู้เรียน (ผ่าน/ไม่ผ่าน), ตารางสรุปการประเมิน 3 ด้าน (ดีเยี่ยม/ดี/ผ่าน)',
            'อัปเดตชื่อผู้บริหารและลายมือชื่อตรงตามเอกสารจริง: ระบุชื่อผู้อำนวยการโรงเรียน "นายสมพิศ แรงน้อย" และหัวหน้าวิชาการ "นางสาวมะลิวัลย์ จรุงพันธ์" พร้อมช่องลงนามครูประจำชั้นตรงตามแบบฟอร์มโรงเรียน',
        ],
    },
    {
        version: 'v1.233.5 (ยกระดับสมุด ปพ.6 ฉบับทางการ: ระบบเลือกพิมพ์เฉพาะหน้าตามต้องการ, ซ่อนเกรด 0/GPA ในเทอม 1, โหมด Admin แก้ไขกรอกข้อมูลสด, ล้างค่าตัวอย่างเป็นค่าว่าง 100%, และแก้ไขข้อความล้นช่องตาราง)',
        date: '6 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ระบบเลือกพิมพ์เฉพาะหน้าแบบยืดหยุ่น (Custom Page Selection): รองรับการเลือกพิมพ์เฉพาะหน้าที่ต้องการสำหรับสมุด ปพ.6 เล่มจริง (เช่น หน้า 1 ปก, หน้า 6 ผลการเรียน, หน้า 8 ความเห็นครู, หน้า 9 ความเห็นผู้ปกครอง) พร้อมปุ่มเลือกทั้งหมด/เลือก 4 หน้าหลัก และพรีวิวทั้งแบบทีละหน้าและโหมดรวมสำหรับพิมพ์',
            'ซ่อนเกรด 0 และผลการเรียนเฉลี่ยในภาคเรียนที่ 1 (Term 1 Grade Suppression): ตามระเบียบ สพฐ. ระดับประถมศึกษาคิดเกรดปลายปี เมื่ออยู่ในเทอม 1 จะแสดงช่องเกรดและ GPA เป็นช่องว่างหรือขีด (-) อัตโนมัติ แทนการแสดงเลข 0 เพื่อป้องกันความเข้าใจผิดของผู้ปกครอง',
            'โหมด Admin กรอกและแก้ไขข้อมูลสด (Live Manual Edit Mode): ให้ครูและผู้ดูแลระบบสามารถคลิกแก้ไขคะแนน, พิมพ์หมายเหตุ, ติ๊กผลการประเมินคุณลักษณะครู 12 ข้อและผู้ปกครอง 9 ข้อ รวมถึงพิมพ์ความคิดเห็นเพิ่มเติมได้ทันทีบนหน้าพรีวิวสมุด ปพ.6',
            'ล้างค่าตัวอย่างเป็นค่าว่าง 100% (Clean Default Blank State): ล้างเครื่องหมายถูก ✓ และข้อความความคิดเห็นจำลองทั้งหมดให้เริ่มต้นเป็นค่าว่าง พร้อมสำหรับการประเมินจริงของนักเรียนแต่ละคน',
            'แก้ไขข้อความล้นช่องและตัดคำ (Fix Text Overflow & Clipping): ปรับความกว้างคอลัมน์คุณลักษณะเป็น 48% พร้อมเปิด text wrap และปรับระยะขอบลายเซ็นผู้ปกครอง ป้องกันปัญหาตัวหนังสือถูกตัดขาดเช่น "การปฏิบัติตามกฎระเบียบของโรงเรียน" และ "ผู้ปกครอง"',
        ],
    },
    {
        version: 'v1.233.4 (ยกระดับระบบจัดครูประจำชั้นและครูสอนควบ: แก้ไขบั๊กบันทึกซ้ำซ้อน, ล้างครูผีในแบนเนอร์, ป้ายสอนควบคำนวณอัตโนมัติ 100%, Modal มอบหมายหลายห้องพร้อมกัน, และ Migration 576 ป้องกัน duplicate homeroom)',
        date: '6 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'แก้ไขบั๊กบันทึกแล้วเกิดแถวซ้ำซ้อน (Ghost Duplicate Rows): ปรับปรุง teacherClassAssignmentService ให้ทำการปลดครูเดิมของห้องเรียนออกอัตโนมัติก่อนบันทึกครูคนใหม่ ป้องกันการสะสมของแถวขยะในตาราง teacher_class_assignments',
            'ขจัดครูผีในแบนเนอร์และปรับปรุงป้ายสอนควบอัตโนมัติ (Zero Contradictory State): คำนวณสถานะครูสอนควบ (Multi-Grade) จากจำนวนห้องที่รับผิดชอบจริง หากครูสอนมากกว่า 1 ห้องจะแสดงป้ายสีม่วง "สอนควบชั้น" ทันทีโดยไม่ต้องติ๊กกล่องเลือกด้วยมือ',
            'Migration 576 (Fix Homeroom Assignments): ล้างข้อมูลแถวซ้ำซ้อนในฐานข้อมูล, ลบอักขระ \\t หน้าชื่อครูในตาราง staff, และสร้าง Unique Index (uq_primary_homeroom_per_class) รับประกันว่า 1 ห้องเรียนจะมีครูประจำชั้นหลักได้เพียง 1 ท่านต่อปีการศึกษา',
            'ยกระดับ Assignment Modal: รองรับการเลือกครูและติ๊กเลือกหลายห้องเรียนพร้อมกัน (Multi-Class Selection) พร้อมชุดปุ่มลัดสอนควบแนะนำ (ป.1-2, ป.3-4, ป.5-6) และระบบแจ้งเตือนเมื่อจะทำการแทนที่ครูเดิม',
            'เพิ่มเครื่องมือ 1-Click จัดมาตรฐาน 3 คู่ และจัดระเบียบข้อมูล: ให้ผู้ดูแลระบบกดรีเซ็ตโครงสร้างโรงเรียนขนาดเล็ก หรือซิงค์สถานะและหมายเหตุสอนควบทั้งปีการศึกษาได้ในคลิกเดียว',
        ],
    },
    {
        version: 'v1.233.3 (ตรวจสอบและปรับปรุงระบบเกรดและหลังบ้านรอบด้าน: แก้ไข schema mismatch ในระบบวินิจฉัย, ขจัด direct query ในสมุดพก, เชื่อมโยงครูประจำชั้นจริงลงเอกสาร, และปรับ CSS tokens เอกสารพิมพ์)',
        date: '6 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'แก้ไข Schema Mismatch ใน papor-diagnostics.service.ts: ปรับฟิลด์บันทึกผลการประเมิน 4 มิติจาก grade_level เป็น status ให้ตรงกับตาราง student_obec_evaluations เพื่อให้ปุ่มซ่อมแซมอัตโนมัติทำงานได้ 100%',
            'ขจัด Direct Query ใน PaporSixViewer.tsx: ย้ายการอ่านข้อมูลนักเรียนจาก supabase.from() ตรงไปใช้ paporGradebookService.getStudentsInClass ตามระเบียบ Hard Rules',
            'ปรับปรุงสมุดพก 10 หน้าให้เป็นไดนามิกสมบูรณ์: แสดงระดับชั้นจริงและดึงชื่อครูประจำชั้นจริงจาก teacherClassAssignmentService พร้อมแสดง <PersonAvatar> คู่ชื่อนักเรียนตาม DESIGN.md Rule 14.13',
            'ปรับแต่งธีม CSS Variables ใน Printable Reports: ปรับเปลี่ยนคลาส bg-white และ text-black เป็น bg-card และ text-foreground ใน PrintableStudentReportCard, PrintableClassSummaryReport, PrintableParentGradeSlip, PrintableAcademicCertificate และ PaporReportsCenter ตาม Rule 14.15 & 14.16',
            'เพิ่ม Empty State สำหรับครูที่ยังไม่ได้รับมอบหมายห้อง: ใน PaporGenerator ซ่อนแท็บ ป.1 หลอก และแสดงกล่องแจ้งเตือนแนะนำติดต่อ Admin สวยงามชัดเจน',
        ],
    },
    {
        version: 'v1.233.2 (แก้ไขจุดขัดข้อง Runtime: ReferenceError cn is not defined ในระบบตัดเกรด & ปพ.5-6, เสริม alias เมธอด service และเพิ่มระบบตรวจจับ automated import verifier)',
        date: '6 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'แก้ไข ReferenceError cn is not defined ใน TeacherClassAssignmentManager.tsx: เพิ่ม import { cn } from "@/lib/utils" แก้ไขปัญหาหน้าเว็บขาว/Error Boundary ขัดข้องเมื่อเปิดเข้าระบบตัดเกรด ปพ.5 - ปพ.6 หรือคลิกแท็บจัดครูประจำชั้น',
            'แก้ไข missing cn import ใน ReadingBankManagement.tsx: เพิ่ม import { cn } from "@/lib/utils" ป้องกันข้อผิดพลาดตอนเลือกนักเรียนในระบบบันทึกการอ่าน',
            'เสริม alias เมธอดใน curriculumSubjectsService: เพิ่ม enrollStudentsFromClass เพื่อให้สอดคล้องกับการเรียกใช้ของ PaporGradebookGrid และ papor-diagnostics.service',
            'เพิ่มระบบตรวจสอบ Automated Regression Verification (scripts/verify-cn-imports.mjs): สแกนตรวจสอบไฟล์ทั้งหมด 660+ ไฟล์ในโฟลเดอร์ src รับประกันว่าไม่มีฟังก์ชัน cn ใดที่ตกหล่นการ import อีกต่อไป',
        ],
    },
    {
        version: 'v1.233.1 (ยกระดับลิงก์ทางเข้าระบบเกรดในระบบหลังบ้าน: ย้ายขึ้นหมวดฝ่ายวิชาการ Admin Sidebar, ปรับปรุงป้ายเมนู Teacher Portal, บรรจุเข้า Quick Menu Catalog และขยายคีย์เวิร์ด Command Palette)',
        date: '6 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ย้ายและปรับปรุงลิงก์ใน Admin Sidebar (AdminLayout.tsx): ย้ายรายการจากหมวด "ระบบ" ขึ้นมาอยู่เด่นชัดในหมวด "ฝ่ายวิชาการ" ใต้เมนูฝ่ายวิชาการ เปลี่ยนชื่อป้ายเมนูเป็น "ระบบตัดเกรด & ปพ.5-6" และเปลี่ยนไอคอนเป็น FileSpreadsheet เพื่อความชัดเจนในการเข้าถึง',
            'ยกระดับป้ายเมนูใน Teacher Portal (teacher-menu.ts): ปรับปรุงชื่อเมนูจากเดิม "คะแนน" เป็น "ตัดเกรด & ปพ.5/ปพ.6" พร้อมเปลี่ยนไอคอนเป็น FileSpreadsheet ช่วยให้คุณครูประจำชั้นเห็นชัดเจนว่าเป็นทางเข้าสู่ระบบตัดเกรดและออกเอกสาร ปพ.',
            'บรรจุเข้าสู่ Quick Menu Catalog (quickMenuCatalog.ts): เพิ่มรายการ "ระบบตัดเกรด & ปพ.5-6" ใน ADMIN_QUICK_MENU_CATALOG หมวดฝ่ายวิชาการ และอัปเดตใน TEACHER_QUICK_MENU_CATALOG เพื่อให้ทั้งแอดมินและครูสามารถกดปักหมุดไว้บนแดชบอร์ดหน้าแรกได้',
            'ขยายคีย์เวิร์ดค้นหาด่วนใน Command Palette (registry.ts): เพิ่มคำค้นหาภาษาไทย [เกรด, ตัดเกรด, ออกเกรด, ปพ, ปพ5, ปพ6, สมุดพก, ผลการเรียน] สำหรับคำสั่ง adm-papor และ t-scores เพื่อให้กด Ctrl+K หรือ Cmd+K แล้วค้นหาระบบเกรดได้ทันที',
            'เพิ่มตัวเลือกสิทธิ์ในระบบจัดการสิทธิ์ผู้ใช้งาน (UserRolesManagement.tsx): เพิ่มตัวเลือกสิทธิ์ papor (ระบบตัดเกรด & ปพ.5-6) ในหมวดงานวิชาการ เพื่อให้แอดมินสามารถมอบหมายสิทธิ์เฉพาะให้ครูหรือบุคลากรได้ตามต้องการ',
        ],
    },
    {
        version: 'v1.233.0 (ระบบจัดครูประจำชั้นและตัดเกรดจำกัดสิทธิ์รายห้องเรียน: รองรับครู 1 คน สอนควบชั้น, แผงควบคุมจัดครูสำหรับ Admin, ระบบ Scoped Class กรองห้องตามสิทธิ์ครูอัตโนมัติ, และดึงลายเซ็นครูประจำชั้นจริงลงเอกสารทางการ)',
        date: '6 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'สถาปัตยกรรมข้อมูลการจัดครูประจำชั้นและครูสอนควบชั้น (teacher_class_assignments & Migration 575): ออกแบบตารางความสัมพันธ์เชื่อมโยง academic_year, class_name, และ teacher_id (FK to staff.id) พร้อมแฟล็ก is_primary_homeroom และ is_multi_grade รองรับบริบทโรงเรียนขนาดเล็กที่ครู 1 ท่านสอนควบหลายชั้นเรียน (เช่น ป.1 + ป.2) อย่างสมบูรณ์',
            'แผงควบคุมมอบหมายครูประจำชั้นระดับประถมศึกษา (TeacherClassAssignmentManager): พัฒนาแผงควบคุมสำหรับ Admin ในแท็บ "จัดครูประจำชั้น" แสดงการ์ด ป.1 - ป.6 พร้อม Badge แสดงครูสอนควบ สลับ/มอบหมายครูผู้สอนผ่านไดอะล็อก และมี <PersonAvatar> คู่ชื่อครูตามมาตรฐาน DESIGN.md Rule 14.13',
            'ระบบจำกัดสิทธิ์การออกเกรดของครูผู้สอน (Teacher Scoping in Teacher Portal): เมื่อครูประจำชั้น Login เข้าใช้งานผ่าน /teacher/scores ระบบจะตรวจสอบ staff_id และกรองตัวเลือกชั้นเรียนให้เลือกและตัดเกรดได้เฉพาะห้องที่ตนเองรับผิดชอบเท่านั้น ป้องกันการเข้าถึงหรือแก้ไขข้อมูลข้ามห้องเรียนโดยสิ้นเชิง',
            'การรองรับครูสอนควบชั้นเรียนอย่างไร้รอยต่อ (Seamless Multi-Grade Switcher): สำหรับครูที่สอนควบ (เช่น ป.1 และ ป.2) สามารถสลับชั้นเรียนได้อย่างรวดเร็วผ่าน Dropdown พร้อม Badge เตือนสถานะ [สอนควบ] บนแถบหัวข้อ',
            'การดึงข้อมูลครูประจำชั้นลงเอกสารทางการอัตโนมัติ (Dynamic Homeroom Teacher Signatures): เอกสารรายงานผลการเรียนทุกฉบับ (ปพ.5-ป, ปพ.6 รายบุคคล, ปพ.6 ทั้งห้อง, ปพ.7, และสลิปผู้ปกครอง) ดึงชื่อและตำแหน่งของครูประจำชั้นที่แท้จริงจากระบบไปใส่ในบล็อกลายมือชื่ออัตโนมัติ',
        ],
    },
    {
        version: 'v1.232.0 (ระบบรายงานผลการเรียนมาตรฐาน A4 ครบวงจร 6 รูปแบบ และ Gradebook UX ระดับโลก: Live Analytics, แคปซูลเกรด 8 ระดับ, พิมพ์ทั้งห้อง 1-Click, สลิปผู้ปกครอง, ใบรับรอง ปพ.7, แดชบอร์ด Recharts และ QR Verification)',
        date: '6 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ศูนย์ออกรายงานและสั่งพิมพ์ทางการครบวงจร 6 รูปแบบ (PaporReportsCenter Suite): พัฒนาส่วนควบคุมเอกสารทางการ สพฐ. มาตรฐาน A4 รองรับ 1) ปพ.6 รายบุคคล (A4 แนวตั้ง), 2) รวมพิมพ์ ปพ.6 ทั้งห้องในคลิกเดียว (1-Click Batch Printing) คั่นหน้าระหว่างนักเรียนด้วย CSS page-break-after: always; และ break-after: page; อัตโนมัติ, 3) ปพ.5-ป สรุปทั้งชั้น (A4 แนวนอน), 4) สลิปแจ้งผลการเรียนสำหรับผู้ปกครอง (Parent Grade Slip) ครึ่งหน้า A4 สำหรับวันประชุมผู้ปกครอง, 5) ใบรับรองผลการศึกษาและสภาพการเป็นนักเรียน ปพ.7 (Academic Certificate) พร้อมตราโรงเรียนและหัวหนังสือราชการ, 6) แดชบอร์ดวิเคราะห์ผลสัมฤทธิ์ทางการเรียน',
            'แดชบอร์ดวิเคราะห์ผลสัมฤทธิ์และสถิติคุณภาพผู้เรียน (PaporAcademicAnalyticsDashboard): พัฒนาแดชบอร์ดอินเทอร์แอคทีฟด้วย Recharts ประกอบด้วย BarChart เกรดเฉลี่ยเปรียบเทียบทุกรายวิชา, Distribution Chart การกระจายตัวของเกรด 8 ระดับ, RadarChart สมรรถนะสำคัญ 5 ด้าน และ 4 KPI Cards สรุป Class GPA, Pass Rate, กลุ่มดีเยี่ยม และกลุ่มเฝ้าระวัง',
            'แถบปรับแต่งเอกสารก่อนพิมพ์แบบ WYSIWYG (Print Customizer Toolbar): สวิตช์ควบคุมตัวเลือกการพิมพ์แบบเรียลไทม์ เปิด/ปิด ตราประจำโรงเรียน, รูปถ่ายนักเรียน 1.5 นิ้ว, ช่องลงลายมือชื่อ 3 ฝ่าย, และ QR Code ยืนยันผล',
            'ระบบแสตมป์ Digital QR Code Verification: ฝัง QR Code ดิจิทัล (ขับเคลื่อนด้วย react-qr-code) บนเอกสาร ปพ.6, ปพ.7 และสลิปผู้ปกครองทุกใบ เพื่อให้ผู้ปกครองและหน่วยงานภายนอกสแกนตรวจสอบความถูกต้องผ่านสมาร์ตโฟนได้ทันที',
            'ยกระดับ UX/UI สมุดบันทึกคะแนน ปพ.5 (World-Class Gradebook UX): เพิ่ม Live Analytics Header สรุป Mean, Max, Min, Pass Rate สดเหนือตาราง, แถบแคปซูล Grade Distribution Pills สถิติจำนวนนักเรียนในเกรด 8 ระดับพร้อมคลิกกรองดูเฉพาะกลุ่มได้ทันที, ช่องค้นหาด่วนตามชื่อ/เลขที่, ชิปตัวกรองกลุ่มเสี่ยง/ยังไม่กรอก/ดีเยี่ยม, โหมดเต็มจอไร้สิ่งรบกวน (Distraction-Free Zen Focus Mode), เมนูกรอกคะแนนเก็บเท่ากันทั้งห้อง (Batch Quick Fill) และปุ่มส่งออกไฟล์ Excel (.xlsx) ประจำวิชาทันที',
        ],
    },
    {
        version: 'v1.231.1 (ศูนย์ตรวจวินิจฉัยและดีบักระบบออกเกรดเว็บเบส: Health Score 5 มิติ, เครื่องมือซ่อมแซมอัตโนมัติ 1-Click, แป้นพิมพ์ Excel Navigation และ Local Draft ป้องกันข้อมูลสูญหาย 100%)',
        date: '6 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ศูนย์ตรวจวินิจฉัยและดีบักระบบ ปพ. (PaporDiagnosticCenter & paporDiagnosticsService): พัฒนาแท็บ "ดีบัก & ตรวจสอบ" พร้อม Health Score Gauge (0-100%) ตรวจสอบความถูกต้อง 5 มิติ (ความครบถ้วนของข้อมูลนักเรียน, โครงสร้างหน่วยกิตและชั่วโมงรายวิชา, การตรวจจับคะแนนผิดปกติ/หลุดช่วง, ความสมบูรณ์ของการประเมิน 4 มิติ, และความสอดคล้องของการตัดสินเลื่อนชั้นตามเกณฑ์ สพฐ.)',
            'เครื่องมือซ่อมแซมอัตโนมัติในคลิกเดียว (1-Click Auto-Healing Actions): ปุ่มดึงนักเรียนที่ตกหล่นเข้าสู่ระบบ, ปุ่มเติมผลประเมิน 4 มิติมาตรฐาน, ปุ่มคำนวณผลเลื่อนชั้นตามเกณฑ์จริงอัตโนมัติ และปุ่มส่งออกรายงานดีบัก JSON',
            'หน้าต่างตรวจสอบข้อมูลดิบเรียลไทม์ (Raw Data Inspector): ส่องข้อมูล JSON payload ของนักเรียนรายบุคคลจากทุกตาราง (students, score_records, evaluations, promotion records) เพื่อการดีบักเจาะลึก',
            'สถาปัตยกรรมระดับ Production (Clean Architecture): ย้ายการเรียก Supabase ในทุกคอมโพเนนต์ ปพ. สู่ paporGradebookService ร่วมกับ TanStack Query (useQuery/useMutation) และระบบจัดการแคชสมบูรณ์แบบ',
            'ระบบกรอกคะแนนสะดวกรวดเร็วระดับ Excel (Excel-like Keyboard Navigation): รองรับปุ่มลูกศร (↑, ↓, ←, →), ปุ่ม Enter (เลื่อนลงคนถัดไปทันที) และ Tab พร้อมระบบ Range Enforcer เตือนคะแนนเกินค่าน้ำหนักจริงด้วยกรอบสีแดง',
            'ระบบป้องกันข้อมูลสูญหาย 100% (Crash-Proof Local Draft Manager): บันทึกข้อมูลร่างลง LocalStorage อัตโนมัติทุกครั้งที่พิมพ์ พร้อมแถบสถานะการบันทึก (บันทึกแล้ว / มีร่างในเครื่อง / กำลังบันทึก) ป้องกันข้อมูลหายกรณีเน็ตหลุดหรือปิดเบราว์เซอร์',
        ],
    },
    {
        version: 'v1.231.0 (พัฒนาระบบออกเกรดเว็บเบส 100%: จัดการรายวิชาตามชั้น ป.1 - ป.6, ดึงนักเรียนอัตโนมัติ 1-Click, และศูนย์สั่งพิมพ์รายงานผลการเรียนมาตรฐาน A4 รายบุคคล/ประจำชั้น)',
        date: '6 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ระบบบริหารโครงสร้างรายวิชาและหลักสูตรไดนามิก (PaporSubjectManager & Migration 574): เพิ่มตาราง obec_grade_subjects พร้อม RLS จัดการรายวิชาพื้นฐานและเพิ่มเติมของแต่ละชั้นปี (ป.1 - ป.6) แยกปีการศึกษา กำหนดหน่วยกิต ชั่วโมง และสัดส่วนคะแนนเก็บ:ปลายภาค (70:30, 80:20) พรีซีดวิชามาตรฐาน สพฐ. 63 รายวิชา (23-24 หน่วยกิต, 920-960 ชม./ปี)',
            'ระบบเชื่อมโยงและดึงนักเรียนปัจจุบันอัตโนมัติ (1-Click Student Auto-Enrollment RPC): สร้างฟังก์ชัน enroll_class_students_to_gradebook ดึงนักเรียนสถานะกำลังศึกษาในตาราง students ประจำชั้นเรียนเข้าสู่ระบบตัดเกรดและการประเมินเลื่อนชั้นโดยอัตโนมัติในคลิกเดียว พร้อมล็อกตัวกรอง selectedClass ป้องกันข้อมูลนักเรียนปะปนระหว่างชั้น',
            'ศูนย์สั่งพิมพ์เอกสารหลักฐานทางการศึกษามาตรฐาน A4 (Printable A4 Reports Center): พัฒนา PaporReportsCenter สำหรับพรีวิวและสั่งพิมพ์ window.print() ไร้ขอบส่วนเกิน สะอาด ประหยัดหมึก รองรับทั้ง 2 รูปแบบมาตรฐาน:',
            '  1. ใบรายงานผลการเรียนรายบุคคล ปพ.6 (PrintableStudentReportCard - A4 แนวตั้ง): ครบถ้วนด้วยตราโรงเรียน, ตารางรายวิชาและผลการเรียน 8 ระดับพร้อม GPA ถ่วงน้ำหนัก, ผลประเมิน 4 มิติ, ผลตัดสินเลื่อนชั้น, และช่องลงนาม 3 ฝ่าย (ครูประจำชั้น, นายทะเบียน/วิชาการ, ผู้อำนวยการ)',
            '  2. ใบสรุปผลการเรียนประจำชั้นเรียน ปพ.5-ป (PrintableClassSummaryReport - A4 แนวนอน): เมทริกซ์สรุปผลการเรียนทั้งห้อง คะแนนรวม, GPA, ลำดับที่ในห้อง (Rank) และตารางสถิติการกระจายเกรดตามกลุ่มสาระการเรียนรู้',
            'ยกระดับหน้าจอศูนย์ควบคุม ปพ. (PaporGenerator Unified Hub): ขยายแผงควบคุมเป็น 7 แท็บการทำงาน (ปพ.5 สมุดคะแนน, จัดการรายวิชา, ประเมิน 4 มิติ, ตัดสินเลื่อนชั้น, พิมพ์รายงาน A4, เล่ม ปพ.6 ดิจิทัล 10 หน้า, นำเข้า/ส่งออก Excel) พร้อมตัวเลือกชั้นเรียนและปีการศึกษาครอบคลุม ป.1 ถึง ป.6',
        ],
    },
    {
        version: 'v1.230.0 (ระบบ ปพ.5 - ปพ.6 เว็บมาตรฐาน สพฐ. เชื่อมโยงฐานข้อมูลโรงเรียนและไฟล์ Excel ป.5 ปี 2568 ครบวงจร)',
        date: '6 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'วิเคราะห์และถอดรหัสไฟล์ Excel ปพ.5 - ปพ.6 ป.5 ปี 2568 (ครูตุ้ม) ครบ 44 ชีต: ถอดสูตรคำนวณคะแนน 70:30 และ 80:20, ตัดเกรด 8 ระดับ (0 - 4), คำนวณ GPA ถ่วงน้ำหนัก 24 หน่วยกิตตรงเป๊ะทุกทศนิยม (GPA 3.8333...), และจับคู่ 5 นักเรียนกับรหัสนักเรียนในฐานข้อมูลโรงเรียน',
            'สถาปัตยกรรมฐานข้อมูลและสิทธิ์ Supabase (Migration 573): สร้างตาราง student_obec_evaluations (จัดเก็บผลการประเมินคุณลักษณะ 8 ประการ, สมรรถนะ 5 ด้าน, การอ่านคิดวิเคราะห์เขียน 5 ตัวชี้วัด, และกิจกรรมพัฒนาผู้เรียน 4 ด้าน) และตาราง student_term_promotion_records (จัดเก็บบันทึกการเลื่อนชั้นและเกณฑ์ 6 ประการ สพฐ.) พร้อม RLS เข้มงวด',
            'เครื่องยนต์แปลงและเชื่อมโยง Excel สองทาง (Two-Way Excel Sync & Parser): พัฒนา PaporExcelSync รองรับ Drag-and-drop ไฟล์ .xlsx/.xlsm พรีวิวข้อมูลนักเรียน 11 วิชา และกดบันทึกลงฐานข้อมูล Supabase ได้ใน 1 คลิก พร้อมฟังก์ชัน Export กลับเป็นไฟล์ Excel มาตรฐาน',
            'สมุดบันทึกผลการพัฒนาคุณภาพผู้เรียนออนไลน์ ปพ.5 (PaporGradebookGrid): ตารางบันทึกคะแนนสด 11 กลุ่มสาระการเรียนรู้ คำนวณเกรดและเกรดเฉลี่ยแบบเรียลไทม์ พร้อม PersonAvatar คู่ชื่อนักเรียนตามมาตรฐาน Rule 14.13',
            'แผงประเมิน 4 มิติ และระบบตัดสินการเลื่อนชั้น สพฐ. (Evaluations & Promotion Managers): ประเมินสมรรถนะสำคัญและการอ่านฯ ด้วยค่าฐานนิยม (Mode), กิจกรรมพัฒนาผู้เรียน (ผ/มผ), ตรวจสอบเกณฑ์เลื่อนชั้น 6 ประการอัตโนมัติ พร้อมปุ่ม Presets ด่วนช่วยลดเวลาครูกรอกข้อมูลกว่า 90%',
            'สมุด ปพ.6 ดิจิทัล 10 หน้ามาตรฐาน สพฐ. และรองรับการสั่งพิมพ์ A4 (PaporSixViewer): จำลองสมุดรายงานประจำตัวนักเรียนดิจิทัลครบ 10 หน้า พร้อมโหมดพิมพ์ A4 คมชัด สวยงาม ประหยัดหมึก ไม่ล้นขอบ',
            'ผสานรวมทั้งระบบผู้ดูแลและครูผู้สอน (Unified Hub Integration): เชื่อมโยง 6 แท็บการทำงานใน PaporGenerator (/admin/papor) และเพิ่มแท็บ ปพ.5 / ปพ.6 บนหน้าบันทึกคะแนนครู (/teacher/scores) อำนวยความสะดวกให้ครูประจำชั้นเข้าใช้งานได้ทันที',
        ],
    },
    {
        version: 'v1.229.143 (ยกระดับมาตรฐานสื่อการสอนและภาพปกทั้งระบบ: Reframe ปก 28 รายการ Safe-Top 100%, สร้างปก 16:9 สำหรับ 4 สื่อ, แปลงและแทนที่ SVG ในฐานข้อมูล Migration 572, และ Harmonize SDK Version ครบ 110 สื่อ)',
        date: '6 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'Reframe ปกสื่อและเกม 28 รายการ (Safe-Top Padding 100%): ขยาย Padding ปลอดภัยด้านบน (TOP_SAFE_PX = 96px) และบีบกลับ 1280×720 (16:9) คมชัดสูง ป้องกันตัวอักษรและสระบนภาษาไทย (สระอิ สระอี ไม้เอก ไม้โท) ตกขอบหรือถูกครอบตัดบนมือถือและการ์ดระบบ ตรวจสอบผ่าน audit-cover-safe-top เหลือ 0 รายการที่มีความเสี่ยง',
            'สร้างภาพปก 16:9 PNG คุณภาพสูงสำหรับ 4 สื่อการสอนที่ยังขาด: จัดทำภาพปกสไตล์ Chibi อบอุ่น ไร้ความรุนแรง พร้อมชื่อ 2 ภาษา (ไทย-อังกฤษ) สำหรับ Weather & Seasons (อังกฤษ ป.4), Emotional Wellbeing (สุขศึกษา), Map & Directions (สังคมศึกษา ป.4), และ Homophones in Context (ภาษาไทย ป.5)',
            'ฐานข้อมูลแคตตาล็อกมาตรฐาน (Database Catalog Normalization - Migration 572): แทนที่ภาพ placeholder ซ้ำซ้อน (/games/media-lab-assets/learning-scene.svg) รวม 24 รายการใบงาน ให้ชี้ไปยังภาพปกของสื่อแม่หรือ Studio ประจำวิชาจริง, แปลงไฟล์ภาพปกที่เป็น .svg (เช่น จำนวนคละ, สถานะของสสาร, และคู่มือ Construct 2) ให้เป็น 16:9 PNG ทั้งหมด (SVG count = 0), เติมภาพปกที่หายไป 18 รายการ, และจัดการ de-duplicate บันทึกสั้น',
            'Harmonize Kampai SDK Script Version ครบ 110 สื่อการสอน: ปรับปรุงสคริปต์โหลด SDK บนสื่อ 42 ไฟล์ให้มี query version (?v=1.181.0) ป้องกันปัญหาเบราว์เซอร์หรือแคช PWA ค้างสคริปต์เก่าบนอุปกรณ์นักเรียน',
            'ปรับปรุงระบบตรวจสอบการจับคู่ใบงาน (audit-media-worksheets.mjs): รองรับรูปแบบชื่อไฟล์ *-media-worksheet.html และ alias จำนวนคละ ส่งผลให้สื่อการสอนทั้ง 110 ไฟล์ผ่านเกณฑ์ 100% (missingCover=0, sdkNoVersion=0, unpaired=0)',
        ],
    },
    {
        version: 'v1.229.142 (คลังสื่อการสอนออนไลน์: ซ่อมแซมสัญญา MEDIA.md ครบ 110 ไฟล์ 100%, จัดระเบียบแคตตาล็อกฐานข้อมูล, และเปิดตัวหน้าศูนย์สำรวจสื่อ /media พร้อมพิมพ์ใบงาน A4 คู่ขนาน)',
        date: '5 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ผ่านการตรวจสัญญามาตรฐาน MEDIA.md 110/110 สื่อทั่วทั้งระบบ (100% Full Compliance): ซ่อมแซมสื่อการสอนภาษาอังกฤษ 6 ไฟล์ (classroom-action, english-tenses-p6, grammar-vocab, past-tense-mini, sight-words, sight-words-p123), คณิตศาสตร์ 1 ไฟล์ (long-division-thinking), และวิทยาศาสตร์ 1 ไฟล์ (force-motion) ให้มี GAME_SLUG/MEDIA_SLUG, โหมดเรียนรู้ (Learn Mode), โหมดฝึกสั้น (Practice Mode), และถอดการเรียก submitScore ตามกฎห้ามสื่อการสอนส่งคะแนนแข่งขัน',
            'จัดระเบียบฐานข้อมูลแคตตาล็อกสื่อการสอน (Database Catalog Enhancement - Migration 571): ลบ/ซ่อนรายการซ้ำซ้อนใน educational_hub_items (เรขาคณิต 2D/3D และ English Vocab Hub) ให้คงเฉพาะแถวสมบูรณ์ที่มีข้อสอบเชื่อมโยง, เติมช่วงชั้น grade_levels สำหรับคลังคำศัพท์ ป.4–ป.6, และสร้าง RPC get_public_media_catalog สำหรับดึงแคตตาล็อกสื่อแบบรวดเร็วและปลอดภัย',
            'เปิดตัวหน้าศูนย์สำรวจคลังสื่อการสอนใหม่ (/media & /educational-hub/media - Media Explorer): พัฒนาหน้ารวมสื่ออินเตอร์แอ็กทีฟทั้งระบบ ชู 3 สาระวิชาหลัก (ภาษาอังกฤษ · คณิตศาสตร์ · ภาษาไทย) เป็นแถบตัวเลือกหลัก พร้อมฟิลเตอร์ช่วงชั้น (ป.1–ป.6) และช่องค้นหาอัจฉริยะ',
            'การ์ดสื่อมาตรฐาน 16:9 และระบบพิมพ์ใบงาน A4 คู่ขนาน: ทุกการ์ดสื่อแสดงภาพปก 16:9, ป้ายสาระวิชา, แท็กช่วงชั้น, ยอดเข้าชม, ปุ่มเปิดสื่อการสอนทันที และปุ่มพิมพ์ใบงาน A4 คู่ขนาน (ดึงจากระบบ guessPairedUrls อัตโนมัติ)',
            'เชื่อมโยงระบบนำทางทั่วทั้งเว็บไซต์: เพิ่มปุ่ม "สำรวจคลังสื่อการสอน" บนหน้าแรก (GameShowcaseSection), ลิงก์บนหน้ารวมครู (EducationalHub), และคำสั่งลัด go-media บน Command Palette (⌃K / ⌘K)',
        ],
    },
    {
        version: 'v1.229.141 (4 ระบบธนาคาร & สัตว์เลี้ยงคู่หู V2: พัฒนาธนาคารการอ่านครบวงจร, อัปเกรดสัตว์เลี้ยงพร้อม Bond XP/Nickname/Interactions, ซ่อมแซมแต้มวงล้อธนาคารขยะ และกระชับความปลอดภัยธนาคารพอเพียง)',
        date: '5 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'พัฒนาธนาคารการอ่านครบวงจร (Reading Bank Full Module - Migration 569): สร้างตาราง reading_logs, view reading_student_summary, และ 4 RPCs พร้อมหน้าระบบสาธารณะ (/reading-bank) พาสปอร์ตนักอ่านดิจิทัล (Digital Reading Passport) สะสมจำนวนเล่ม หน้า และเวลาอ่าน พร้อมอันดับ Top 10 นักอ่านประจำโรงเรียน และหน้าครูผู้ดูแล (/admin/dashboard/reading-bank) สำหรับบันทึกการอ่านอย่างมีประสิทธิภาพ',
            'อัปเกรดระบบสัตว์เลี้ยงคู่หูเสมือนจริง V2 (Student Companion Pet V2 - Migration 570): รองรับการตั้งชื่อเล่น (Nickname Customization) สูงสุด 24 ตัวอักษร, กิจกรรมเสริมความผูกพัน (ให้อาหาร 🍎 +15 XP, ลูบหัว ❤️ +5 XP, เชียร์ ✨ +8 XP), ระดับมิตรภาพ 5 ขั้น (Friendship Tiers 1–5: เพื่อนใหม่, เพื่อนสนิท, คู่หูรู้ใจ, ยอดคู่หูผู้พิทักษ์, สหายตลอดกาล), และการแสดงผลสัตว์เลี้ยงคู่หูบนหน้าประวัติความดีสาธารณะ (/virtue-bank/:studentId)',
            'ความเชื่อมโยงพลังข้ามระบบ (Cross-System Synergy): ทริกเกอร์อัตโนมัติ reading_logs_auto_term มอบโบนัส +15 Bond XP แก่สัตว์เลี้ยงคู่หูของนักเรียนทันทีที่มีการบันทึกการอ่านหนังสือ เสริมสร้างแรงจูงใจในการรักการอ่าน',
            'ซ่อมแซมและเสริมแกร่งธนาคารขยะ (Waste Bank Hardening - Migration 568): เพิ่ม RPC record_waste_lucky_spin เพื่อบันทึกแต้มโบนัสจากวงล้อเสี่ยงโชค Eco Lucky Wheel เข้าสู่ตาราง waste_transactions จริงโดยอัตโนมัติ, แก้ไขการคำนวณตัวคูณโปรโมชั่นให้กรองตาม category_ids รายหมวดแทนการคูณเหมาทั้งบิล, และรีแฟกเตอร์ WasteBankParentView ให้ใช้ TanStack Query ตามมาตรฐานระบบ',
            'เสริมแกร่งธนาคารพอเพียง (Savings Bank Hardening): อัปเกรด lookup_savings_balance และ get_savings_history ให้ตัดช่องว่าง whitespace (btrim) ป้องกันความผิดพลาดจากการพิมพ์, รองรับการสแกน QR ด้วย student_code สั้น (4-5 หลัก), และปรับปรุง PersonAvatar ตาม DESIGN.md Rule 14.13',
        ],
    },
    {
        version: 'v1.229.140 (เอกสารระบบ: อัปเดตและขยายรายละเอียดภาพรวมฟีเจอร์ทั้ง 9 ระบบงานหลักใน README.md ฉบับสมบูรณ์)',
        date: '2 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'อัปเดตเอกสารโครงการฉบับสมบูรณ์ (Comprehensive README.md Documentation): รวบรวมและแจกแจงรายละเอียดสถาปัตยกรรมและฟีเจอร์ปัจจุบันของเว็บไซต์โรงเรียนบ้านคำไผ่ ครอบคลุม 9 ระบบงานหลัก ได้แก่ คลังเกมการศึกษา 100+ เกม, ระบบสอบออนไลน์พร้อมเสียงสังเคราะห์ภาษาไทย (AI Thai TTS), ระบบธนาคารความดี (Virtue Bank) และสัตว์เลี้ยงเสมือนจริง, ระบบธนาคารขยะและสมุดเงินฝาก, ระบบการแข่งขันห้องเรียนสด (Realtime Competitions), พอร์ทัลครูผู้สอน, พอร์ทัลผู้ปกครอง, ระบบบริหารสถานศึกษาหลังบ้าน (E-Saraban/Digital Signature/HR), และเว็บไซต์ประชาสัมพันธ์สาธารณะ',
            'ตารางสิทธิ์การใช้งานและสถาปัตยกรรมทางเทคนิค (Access Matrix & Modern Tech Stack): สรุปผังสิทธิ์ 4 ระดับ (Public, Parent, Teacher, Admin), 567 Database Migrations, RLS 100%, PWA Offline Resilience, และโครงสร้างไดเรกทอรีโครงการ เพื่อการสื่อสารและการเผยแพร่อย่างมืออาชีพ',
        ],
    },
    {
        version: 'v1.229.139 (ระบบสอบออนไลน์: ปลดล็อก RLS Policy สำหรับนักเรียนปัจจุบัน พร้อมบังคับรีเฟรชข้อมูลเมื่อใส่รหัส PIN ถูกต้อง)',
        date: '2 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'เปิดสิทธิ์อ่านข้อมูลนักเรียนที่กำลังศึกษา (Public Read Active Students Policy - Migration 567): เพิ่ม RLS Policy public_read_active_students บนตาราง students โดยตรงสำหรับสถานะ is_active = true เพื่อให้ทุกเครื่องลูกข่าย (ทั้งเครื่องที่เปิดใหม่ เครื่องนักเรียน และเครื่องที่ยังติด Cache เบราว์เซอร์เดิม) สามารถอ่านรายชื่อนักเรียนและ Avatar ได้อย่างราบรื่น 100% เสมือนการเข้าสู่ระบบของแอดมิน',
            'ดึงข้อมูลนักเรียนสดใหม่ทันทีเมื่อใส่ PIN สำเร็จ (Instant Refetch on Valid PIN): ปรับปรุง ExamOnline.tsx ให้สั่ง refetchStudents() และกำหนด refetchOnMount: \'always\' ทันทีที่ยืนยันรหัสข้อสอบผ่าน ป้องกันปัญหาการค้างของข้อมูลว่างเปล่า (Empty Cache) ในหน่วยความจำ',
        ],
    },
    {
        version: 'v1.229.138 (ระบบสอบออนไลน์: ปลดล็อกสิทธิ์การเข้าถึงรายชื่อนักเรียนสำหรับเครื่องนักเรียน/สาธารณะ พร้อม UI ค้นหาและสถานะการโหลด)',
        date: '2 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'เพิ่มฟังก์ชันดึงรายชื่อนักเรียนสาธารณะที่ปลอดภัย (Safe Public Student Roster RPC - Migration 566): สร้างและเปิดสิทธิ์ RPC get_public_student_roster ให้บทบาท anon (เครื่องนักเรียน/แท็บเล็ตที่ไม่ได้ล็อกอิน) สามารถดึงรายชื่อและรูปถ่าย Avatar ของนักเรียนตามชั้นเรียนได้ โดยไม่เปิดเผยข้อมูลส่วนบุคคลอ่อนไหว (เช่น เลขบัตรประชาชน, เบอร์โทรผู้ปกครอง, ที่อยู่) ตามเกณฑ์ความปลอดภัย PDPA',
            'เชื่อมโยง Service รองรับทั้งผู้ใช้ทั่วไปและครู/แอดมิน: อัปเดต studentsService.getByClass ให้ดึงข้อมูลผ่าน Safe Public RPC เป็นช่องทางหลัก พร้อมระบบ Fallback ดึงตรงจากฐานข้อมูลเมื่อมีสิทธิ์ ช่วยให้ทั้งระบบสอบออนไลน์ (ExamOnline) และหน้าระบบการเรียนรู้อื่นๆ แสดงรายชื่อเพื่อนร่วมชั้นได้อย่างถูกต้อง 100% บนทุกอุปกรณ์',
            'ยกระดับ UI/UX หน้าเลือกผู้เข้าสอบ (Classroom-First Experience): เพิ่มช่องค้นหาชื่อ/เลขที่นักเรียนแบบ Instant Filter ช่วยให้นักเรียนค้นหาชื่อตนเองได้ทันที พร้อมเพิ่ม Loading Spinner ขณะโหลดข้อมูล, Error State พร้อมปุ่มกดลองใหม่, และ Empty State แนะนำให้เปลี่ยนระดับชั้นเมื่อไม่พบนักเรียน',
        ],
    },
    {
        version: 'v1.229.137 (คลังข้อสอบวิชาประวัติศาสตร์ ป.4: เพิ่มข้อสอบปรนัยพื้นฐาน 50 ข้อ ระดับเข้าใจง่าย เหมาะสมกับวัยเด็กไทย)',
        date: '2 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'เพิ่มคลังข้อสอบประวัติศาสตร์ ป.4 เพิ่มเติม 50 ข้อ (50 New Easy History Questions): เพิ่มข้อสอบปรนัย 4 ตัวเลือก ระดับความยากง่าย (Easy - Bloom\'s L1) คัดสรรเนื้อหาที่เด็กไทยระดับชั้น ป.4 ทั่วไปคุ้นเคยในชีวิตประจำวันและตอบได้จริง ไม่เน้นการจำ พ.ศ. ละเอียดยิบหรือประวัติศาสตร์โบราณที่ลึกเกินวัย เพื่อให้นักเรียนมีความมั่นใจและสนุกกับการเรียนรู้ประวัติศาสตร์ชาติไทย',
            'ครอบคลุม 4 สาระการเรียนรู้และตัวชี้วัด สพฐ. (ส 4.1, ส 4.2, ส 4.3): ยุคสมัยทางประวัติศาสตร์ไทย (13 ข้อ), แหล่งอารยธรรมท้องถิ่น (12 ข้อ), อาณาจักรสุโขทัยและอยุธยา (13 ข้อ), และบุคคลสำคัญของชาติ (12 ข้อ) พร้อมคำอธิบายเฉลยที่เข้าใจง่าย เสริมสร้างความภาคภูมิใจในความเป็นไทย',
            'พร้อมให้คุณครูคัดเลือกจัดชุดข้อสอบได้เอง (Modular Bank Ready): บันทึกเข้าสู่คลังข้อสอบกลาง exam_questions โดยจัดหมวดหมู่ตรงกับตัวกรองของระบบจัดการข้อสอบ (TeacherExamManagement) อย่างสมบูรณ์ ทำให้ยอดรวมข้อสอบวิชาประวัติศาสตร์ ป.4 เพิ่มจาก 335 ข้อ เป็น 385 ข้อ พร้อมให้ครูเลือกสร้างชุดข้อสอบตามตัวชี้วัดที่ต้องการได้อย่างอิสระ',
        ],
    },
    {
        version: 'v1.229.136 (ระบบธนาคารความดี: อัปเดตและขยายคลังเหตุผลสำเร็จรูปฉบับสมบูรณ์ จากประวัติการบันทึกจริงของครูและพฤติกรรมในโรงเรียน)',
        date: '2 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'สกัดและบรรจุเหตุผลจริงของครูเป็นตัวเลือกสำเร็จรูป (Teacher Logs to Standard Presets): นำพฤติกรรมที่ครูเคยพิมพ์เองในระบบมาปรับปรุงเป็นตัวเลือกสำเร็จรูป 1-tap เช่น "หยอกล้อ เล่นกัน หรือไม่สำรวมขณะเข้าแถวเคารพธงชาติ 🚶" (แก้ปัญหาหยอกกันที่แถว), "ส่งงานไม่ตรงเวลา / ส่งงานช้ากว่ากำหนด ⏳" (ที่พบบ่อยกว่า 53 ครั้ง), "เข้าห้องเรียนสาย / ไม่ทันเริ่มชั่วโมงเรียน 🚪", "ไม่ปิดพัดลม ไฟ หน้าต่าง หรือแอร์ก่อนออกจากห้องเรียน 💡", "ไม่เก็บอุปกรณ์การเรียน หรืออุปกรณ์กีฬาเข้าที่หลังเลิกใช้งาน ⚽", "มัวแต่นั่งเล่น คุย หรือไม่ทำงานให้เสร็จในชั่วโมงเรียน 💤", "กลั่นแกล้ง รังแก หรือแกล้งน้อง/เพื่อน (Bullying) 😢", "ทำความสะอาดเขตพื้นที่รับผิดชอบ (ทำเขตสะอาด) อย่างดีเยี่ยม 🍂", "มีเมตตาต่อสัตว์ ช่วยดูแลหรือไม่รังแกสัตว์ในโรงเรียน 🐾", "ชายเสื้อหลุดออกนอกกางเกง/กระโปรง แต่งกายไม่เรียบร้อย 👔", "ก่อความวุ่นวาย แกะ หรือทำลายบอร์ดคะแนน/ป้ายนิเทศส่วนรวม 🧱", และ "นำของเล่น การ์ด หรือสิ่งของต้องห้ามมาเล่นหรือซื้อขายแลกเปลี่ยนในโรงเรียน 🚫"',
            'เพิ่มคลังเหตุผลครอบคลุม 11 หมวดหมู่: ขยายรายการเหตุผลบวกคะแนนความดี (10 หมวดหมู่) และหักคะแนนพฤติกรรม (11 หมวดหมู่) ให้ครอบคลุมสถานการณ์ชีวิตประจำวันของนักเรียนระดับประถมและมัธยมศึกษาอย่างครบถ้วน',
            'รองรับทั้งแท็บ "ทีละคน" และ "หลายคน": ปรับปรุงการแสดงผล Badge เหตุผลสำเร็จรูปใน SingleConductForm และ BulkConductForm ให้เลือกได้สะดวกรวดเร็วภายใน 1 วินาที ไม่ต้องเสียเวลาพิมพ์เอง',
        ],
    },
    {
        version: 'v1.229.135 (คลังคำศัพท์ภาษาอังกฤษ Vocab Hub: เสริมภาพประกอบเรื่องราวนิทานครบ 100% กลุ่มที่ 1 รวม 74 คำ สำหรับหมวดผัก อุปกรณ์การเรียน เสื้อผ้า และร่างกาย)',
        date: '2 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'เติมเต็มภาพประกอบคำศัพท์ภาษาอังกฤษครบ 100% ในกลุ่มที่ 1 (Complete Group 1 Storybook Illustrations): สร้างและบันทึกภาพวาดภาพประกอบสไตล์นิทานเด็ก (Storybook Clean Line-Art) พื้นหลังสีงาช้างอบอุ่น (#FFF8EE) ขนาด 512×512 WebP เพิ่มเติมจำนวน 74 ภาพ ครบทุกคำศัพท์',
            'หมวดผัก (Vegetables) ครบ 30/30 คำ (+14 ภาพ): turnip, pea, bean, chili, pepper, garlic, ginger, mushroom, cauliflower, asparagus, zucchini, sweet-potato, okra, bamboo-shoot',
            'หมวดอุปกรณ์การเรียน (Classroom) ครบ 30/30 คำ (+20 ภาพ): eraser, textbook, dictionary, marker, glue, paper, board, desk, stapler, map, globe, sharpener, highlighter, folder, worksheet, whiteboard, projector, computer, bookshelf, schoolbag',
            'หมวดเสื้อผ้าเครื่องแต่งกาย (Clothes) ครบ 30/30 คำ (+20 ภาพ): coat, sweater, skirt, shorts, sandals, cap, belt, uniform, pajamas, raincoat, swimsuit, pocket, tie, blouse, vest, sneakers, slippers, helmet, button, sleeve',
            'หมวดร่างกาย (Body) ครบ 30/30 คำ (+20 ภาพ): shoulder, knee, elbow, finger, toe, neck, chest, stomach, waist, hip, wrist, ankle, skin, hair, tooth, tongue, brain, heart, lung, blood',
            'ลงทะเบียนข้อมูลและผ่านการตรวจสอบอัตโนมัติ (Asset Registration & Strict Verification): ลงทะเบียนใน EXTENDED_IMAGE_WORDS ของ vocab-hub-data.js และผ่านการทดสอบ node scripts/verify-vocab-hub-data.mjs ทุกเกณฑ์ (ขนาด, ฟอร์แมต WebP, ความสว่าง และความคมชัด)',
        ],
    },
    {
        version: 'v1.229.134 (ระบบจัดการข้อสอบ: เพิ่มคลังข้อสอบภาษาอังกฤษ ป.4 เน้นการถาม-ตอบจากรูปภาพสื่อการสอนจริง 78 ข้อ พร้อมชุดข้อสอบภาพมาตรฐาน PIN 6001)',
        date: '2 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'เพิ่มข้อสอบภาษาอังกฤษเน้นการถามจากรูปภาพ (Visual English Questions): เพิ่มข้อสอบใหม่ 78 ข้อ ครอบคลุม 10 หมวดหมู่คำศัพท์และไวยากรณ์ (Jobs, Places, Actions/Verbs, Prepositions, Emotions, Sea Animals, Sports, House Rooms, Weather, Toys) อิงสื่อภาพ WebP คุณภาพสูงจากคลังสื่อการสอนจริง (/games/english/vocab-hub-assets/)',
            'ตรงตามมาตรฐานตัวชี้วัดหลักสูตรแกนกลาง: กำหนดรหัสตัวชี้วัด ต 1.1 ป.4/3 (เลือก/ระบุภาพ สัญลักษณ์ เครื่องหมาย ตรงตามความหมายของประโยค) และ ต 1.2 ป.4/5 (พูด/เขียนแสดงความรู้สึก) พร้อมคำอธิบายเฉลยภาษาไทยละเอียดทุกข้อ',
            'สร้างชุดข้อสอบภาพมาตรฐานชุดใหม่ (PIN: 6001): สร้างชุดข้อสอบ "แบบทดสอบภาษาอังกฤษภาพคำศัพท์และชีวิตประจำวัน ป.4 (20 ข้อ)" สำหรับให้นักเรียนเข้าสอบออนไลน์ได้ทันที พร้อมระบบสุ่มข้อสอบ สลับตัวเลือก และระบบเสียงอ่านคะแนนอัตโนมัติ',
            'ปรับปรุงตัวเลือกหมวดหมู่ที่แนะนำ (Suggested Topics): เพิ่มหมวดหมู่ Visual Vocabulary ในหน้าจัดการข้อสอบ เพื่อความสะดวกในการค้นหา กรอง และจัดชุดข้อสอบภาพ',
        ],
    },
    {
        version: 'v1.229.133 (ระบบจัดการข้อสอบ: ยกระดับความปลอดภัย จำกัดสิทธิ์การจัดการข้อสอบเฉพาะแอดมินที่เข้าสู่ระบบแล้วเท่านั้น — ซ่อนปุ่มจากบุคคลทั่วไปและเปิดให้นักเรียนเข้าสอบออนไลน์ได้อย่างเดียว)',
        date: '2 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'การจำกัดสิทธิ์เฉพาะแอดมิน (Exclusively Admin Exam Management Route): ปรับปรุงเส้นทาง /teacher/exam และ /nattapong/exam ให้เข้าถึงได้เฉพาะผู้ใช้ที่มีบทบาท admin เท่านั้น โดยมี PortalProtectedRoute บล็อกและนำผู้ใช้ทั่วไปหรือครูที่ไม่มีสิทธิ์ไปยังหน้าล็อกอินโดยอัตโนมัติ',
            'การซ่อนปุ่มระบบจัดการข้อสอบบนหน้าโปรไฟล์สาธารณะ (Protected Action Buttons): หน้าคลังสื่อครู (/h/nattapong) ซ่อนปุ่ม "ระบบจัดการข้อสอบ" จากบุคคลทั่วไป นักเรียน และผู้ปกครอง โดยจะแสดงปุ่มนี้เฉพาะเมื่อแอดมินเข้าสู่ระบบแล้วเท่านั้น ส่วนบุคคลทั่วไปจะเห็นเฉพาะปุ่ม "สอบออนไลน์" (/exam) และ "ดูข้อมูลครู" เท่านั้น',
            'การกรองเมนู Sidebar ใน RolePortalLayout: กรองเมนู "ระบบจัดการข้อสอบ" ออกจากแถบเมนูด้านข้างของ Portal ครูสำหรับผู้ใช้ที่ไม่ใช่ admin เพื่อป้องกันการเข้าถึงที่ผิดพลาด',
            'เพิ่มทางลัดใน Admin Quick Menu: เพิ่มเมนู "ระบบจัดการข้อสอบ" ในหมวดฝ่ายวิชาการของ Admin Quick Menu Catalog ให้ผู้ดูแลระบบเข้าถึงได้สะดวกรวดเร็ว',
        ],
    },
    {
        version: 'v1.229.132 (ระบบจัดการข้อสอบ: แก้ไขข้อผิดพลาด TDZ ReferenceError ของตัวกรองข้อสอบ เพื่อความเสถียร 100% บน Production)',
        date: '2 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'แก้ไขข้อผิดพลาดการเริ่มต้นตัวแปร (Fix TDZ ReferenceError): จัดระเบียบลำดับการประกาศตัวแปร State (selectedQTypeFilter, selectedIndicatorFilter) ให้อยู่ก่อนหน้า Hooks การทำงานของ Pagination เพื่อขจัดข้อผิดพลาด JavaScript Temporal Dead Zone (Cannot access z before initialization) ส่งผลให้หน้าจอโหลดได้อย่างสมบูรณ์และเสถียร 100% ทุกสภาพแวดล้อม',
        ],
    },
    {
        version: 'v1.229.131 (ระบบจัดการข้อสอบ: ยกระดับประสิทธิภาพการแสดงผลความลื่นไหล 60fps, ระบบป้องกันข้อสอบปะปนหลายวิชา, การฟื้นฟูข้อผิดพลาดของฐานข้อมูล และชุดข้อสอบมาตรฐาน ป.4 ครบ 10 วิชา)',
        date: '2 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ประสิทธิภาพความลื่นไหลระดับ 60fps (Client Pagination & DOM Windowing): ยกระดับการแสดงผลคลังข้อสอบด้วยการแบ่งหน้า (Pagination) 25 / 50 / 100 ข้อต่อหน้า ลดภาระการเรนเดอร์ใน DOM จากกว่า 2,000 การ์ดพร้อมกัน เหลือเพียง 25 การ์ด ทำให้เลื่อนดูข้อสอบและกดเลือกได้ลื่นไหล ไม่กระตุกหรือค้าง พร้อมแถบควบคุมการเปลี่ยนหน้าและกระโดดไปหน้าที่ต้องการอย่างรวดเร็ว',
            'ระบบหน่วงเวลาคำค้นหาอัจฉริยะ (Debounced Search Query): แยกสถานะพิมพ์ค้นหาและหน่วงเวลาส่ง query สู่ Supabase 300ms ช่วยให้แป้นพิมพ์ตอบสนองทันที 0ms ไม่หน่วง และลดภาระ request สู่ฐานข้อมูลกว่า 80% พร้อมปุ่มล้างคำค้นหา (✕) ทันใจ',
            'ระบบเลือกข้อสอบแยกหน้าและทั้งระบบ (Dual Scope Selection): รองรับปุ่ม "เลือกในหน้านี้ (25 ข้อ)" และ "เลือกทั้งหมดทุกหน้า (${total} ข้อ)" รวมถึง "ยกเลิกในหน้านี้" และ "ยกเลิกทั้งหมด" อำนวยความสะดวกในการจัดชุดข้อสอบขนาดใหญ่',
            'ระบบป้องกันและแจ้งเตือนข้อสอบปะปน (Cross-Subject Contamination Guard & Dialog): เพิ่มระบบตรวจจับการเลือกข้อสอบข้ามวิชาอัตโนมัติเมื่อกดสร้างชุดข้อสอบ โดยมี Modal แจ้งเตือนสัดส่วนข้อสอบแต่ละวิชาอย่างชัดเจน พร้อมปุ่ม "กรองเก็บเฉพาะวิชาหลัก" ในคลิกเดียว หรือ "ยืนยันสร้างชุดบูรณาการ" อย่างถูกต้องตามเจตนาของคุณครู',
            'ระบบตรวจจับข้อผิดพลาดและปุ่มลองใหม่ (Error Boundary & Network Retry): จัดการสถานะ Error ของ Supabase Queries สำหรับคลังข้อสอบ, ชุดข้อสอบ, และผลการสอบ พร้อม Skeleton แสดงผลขณะโหลด และแบนเนอร์แจ้งเตือนพร้อมปุ่ม "ลองใหม่อีกครั้ง (Retry)" แทนการเข้าใจผิดว่าข้อมูลสูญหาย',
            'การปรับปรุงชุดข้อสอบมาตรฐาน ป.4 ครบ 10 กลุ่มสาระ (Database Integrity & Migration 563): แก้ไข Typo ชื่อชุดสังคมศึกษา ป.4 (20 ข้อ), เติมข้อสอบศิลปะ PIN 4444 ให้ครบ 20 ข้อสมบูรณ์, และสร้างชุดข้อสอบมาตรฐาน 20 ข้อสำหรับ คณิตศาสตร์ (PIN 8888), ภาษาไทย (PIN 9999), และ สุขศึกษา (PIN 1001) ทำให้โรงเรียนมีชุดข้อสอบมาตรฐาน ป.4 ครบทั้ง 10 กลุ่มสาระการเรียนรู้พร้อมสอบทันที',
        ],
    },
    {
        version: 'v1.229.130 (ระบบจัดการข้อสอบ: ค่าเริ่มต้นมาตรฐานทุกวิชา ป.4 และสถาปัตยกรรมป้องกันข้อมูลสูญหาย Zero Data Loss — บันทึกร่างและสถานะถาวร ป้องกันงานหายเมื่อสลับแท็บ ย่อหน้าต่าง หรือสลับเบราว์เซอร์)',
        date: '2 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'การตั้งค่าเริ่มต้นมาตรฐาน (Standard Default Filters): กำหนดค่าเริ่มต้นของระบบจัดการข้อสอบ (TeacherExamManagement) เป็น "ทุกวิชา (all)" และระดับชั้น "ป.4" พร้อมเปิดแท็บ "ชุดข้อสอบ (Exam Sets)" หรือแท็บล่าสุดโดยอัตโนมัติ ช่วยให้คุณครูเห็นภาพรวมชุดข้อสอบและคลังข้อสอบทั้งหมดทันทีที่เข้าสู่ระบบ',
            'ปุ่มรวมทุกวิชาใน Navigation Hub (All Subjects Hub Pill): เพิ่มปุ่ม "🌐 ทุกวิชา" ในแถบเลือกกลุ่มสาระการเรียนรู้ แสดงยอดรวมข้อสอบทุกวิชาในระดับชั้นที่เลือก พร้อมปรับปรุง Active Subject Banner ให้รองรับการแสดงผลและการสุ่มข้อสอบจากทุกกลุ่มสาระอย่างสวยงาม',
            'สถาปัตยกรรมคงสถานะ DOM ป้องกันงานหาย (Radix forceMount & Zero DOM Unmounting): ปรับแต่ง TabsContent ทั้ง 5 แท็บ (คลังข้อสอบ, ชุดข้อสอบ, พิมพ์ A4/OMR, สแกน OMR, ผลการสอบ) ให้ใช้ forceMount ร่วมกับ CSS hidden ทำให้เมื่อสลับแท็บไปมาในหน้าเว็บ หรือสลับแท็บบนเบราว์เซอร์/ย่อหน้าต่าง DOM และข้อมูลฟอร์มจะไม่ถูกล้างหรือ Unmount ออกจากหน่วยความจำ',
            'ระบบบันทึกร่างและตะกร้าข้อสอบถาวร (Persistent Draft & Cart Cache): จัดเก็บข้อสอบที่เลือกในตะกร้า (selectedQIds), รายละเอียดคำถามข้ามวิชา, ชื่อชุดข้อสอบ, เวลาทำข้อสอบ, รหัส PIN, และตัวกรองลงใน LocalStorage อัตโนมัติ ป้องกันข้อมูลสูญหาย 100% แม้มีการโหลดแท็บใหม่ ย่อหน้าต่าง หรือเบราว์เซอร์พักการทำงาน (Background Tab Memory Saver)',
            'การป้องกัน Refetch แทรกแซงขณะสลับหน้าต่าง (Query Background Stability): ปรับแต่ง refetchOnWindowFocus: false และเพิ่ม Stale Time 5 นาทีในคำสั่งดึงข้อมูลข้อสอบ ป้องกันการโหลดซ้ำหรือหน้าจอวูบวาบเมื่อสลับหน้าต่างไปมา',
        ],
    },
    {
        version: 'v1.229.129 (ระบบอ่านผลคะแนนสอบเป็นเสียงภาษาไทยอัตโนมัติ — Thai TTS Voice Read-Out อ่านชื่อ-นามสกุล คะแนน และผลการสอบ ผ่าน/ไม่ผ่าน พร้อมปุ่มควบคุมเสียงฟังซ้ำ)',
        date: '1 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'การอ่านผลคะแนนสอบเป็นเสียงภาษาไทยอัตโนมัติ (Automated Thai Voice Read-Out): เมื่อนักเรียนส่งข้อสอบเสร็จสิ้น (ExamOnline) ระบบจะอ่านออกเสียงภาษาไทยทันทีผ่าน Web Speech API (th-TH voice) โดยจัดรูปแบบประโยคชัดเจน: ชื่อ-นามสกุลนักเรียน (ขยายคำนำหน้า เช่น เด็กชาย, เด็กหญิง เพื่อการออกเสียงที่ถูกต้อง), ชื่อชุดข้อสอบ, คะแนนที่ได้และคะแนนเต็มเป็นคำอ่านภาษาไทย (เช่น ยี่สิบ คะแนน จากคะแนนเต็ม ยี่สิบ คะแนน), และผลการประเมิน (ผ่านการทดสอบ ยินดีด้วยค่ะ / ไม่ผ่านการทดสอบ พยายามฝึกฝนเพิ่มเติมนะคะ หรือแจ้งรอครูตรวจข้อสอบอัตนัย)',
            'ปุ่มควบคุมเสียงแบบอินเทอร์แอคทีฟ (Interactive Audio Controls): เพิ่มปุ่ม "ฟังผลคะแนนเป็นเสียง (อ่านอีกครั้ง)" บนการ์ดสรุปผลคะแนน พร้อมสถานะ "กำลังอ่านผลคะแนน... (แตะเพื่อหยุด)" ที่มีไอคอนกะพริบแจ้งเตือน ให้นักเรียนหรือครูสามารถกดฟังซ้ำหรือสั่งหยุดเสียงได้ทุกเมื่อ',
            'การจัดการวงจรชีวิตของเสียง (Audio Lifecycle & Cleanup): รองรับการเล่นเสียงอัตโนมัติอย่างราบรื่นจาก User Gesture เมื่อกดส่งข้อสอบ และตัดเสียงทันที (stopThaiSpeech) เมื่อกดกลับสู่หน้าแรกหรือออกจากหน้าจอ ป้องกันเสียงค้างในระบบ',
        ],
    },
    {
        version: 'v1.229.128 (ระบบสุ่มลำดับข้อสอบและสลับตัวเลือกคำตอบอัตโนมัติ — ป้องกันนักเรียนนั่งติดกันลอกข้อสอบในระบบสอบออนไลน์ทุกวิชา พร้อมคงความถูกต้องของการตรวจคะแนนและสถิติ 100%)',
        date: '1 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ระบบสุ่มสลับลำดับข้อสอบอัตโนมัติ (Question Order Randomization): เมื่อนักเรียนเข้าสู่การสอบออนไลน์ (ExamOnline) ระบบจะสุ่มสลับลำดับข้อสอบทั้งหมดในชุดด้วยอัลกอริทึม Fisher-Yates Shuffle ทำให้นักเรียนแต่ละคนที่นั่งข้างกันได้ข้อสอบคนละข้อในลำดับข้อเดียวกัน ป้องกันการมองตามลำดับข้อได้อย่างเด็ดขาด ครอบคลุมทุกกลุ่มสาระการเรียนรู้',
            'ระบบสุ่มสลับตำแหน่งตัวเลือก ก, ข, ค, ง (Option/Choice Shuffling): สำหรับข้อสอบปรนัย (MCQ) ตัวเลือกคำตอบจะถูกสลับตำแหน่งแบบสุ่มอิสระในแต่ละข้อ พร้อมคำนวณตำแหน่งเฉลยที่ถูกต้องใหม่ทันที ทำให้นักเรียนที่ได้โจทย์เดียวกันมีตำแหน่งตัวเลือกคำตอบคนละตำแหน่งกัน ป้องกันการชำเลืองมองช้อยส์ได้ 100%',
            'การรักษาความสมบูรณ์ของการตรวจและการแมปปิ้งคำตอบ (Answer Normalization & Scoring Integrity): คิดคะแนนสด (Instant Grading) ได้อย่างแม่นยำตามตัวเลือกที่สลับบนหน้าจอนักเรียน และเมื่อส่งข้อสอบ ระบบจะแปลงคำตอบกลับสู่ดัชนีข้อเดิมและตัวเลือกเดิม (Normalized Mapping) บันทึกลงตาราง exam_submissions ทำให้คุณครูที่ตรวจข้อสอบอัตนัย, การวิเคราะห์คุณภาพข้อสอบ (Item Analysis / KR-20), การส่งออกไฟล์ Excel และรายงานสมรรถนะผู้เรียน (Diagnostic Reports) ยังคงทำงานสอดคล้องกับชุดข้อสอบแม่แบบได้อย่างถูกต้องสมบูรณ์ 100%',
            'การแสดงผลสร้างความตระหนัก (Anti-Cheating UI Indicators): เพิ่มข้อความแจ้งเตือนก่อนเริ่มทำข้อสอบ และติด Badge "สุ่มข้อ & สลับตัวเลือก" ในแถบข้อมูลนักเรียนขณะทำข้อสอบ',
        ],
    },
    {
        version: 'v1.229.127 (จัดหมวดหมู่คลังข้อสอบให้ถูกต้องตามมาตรฐาน สพฐ. — ย้ายข้อสอบผังงานและคอมพิวเตอร์ 30 ข้อออกจากวิชาการงานอาชีพ ปรับรหัสตัวชี้วัด ว 4.2 วิทยาการคำนวณครบถ้วน และรวมคลังข้อสอบเทคโนโลยีเข้าสู่กลุ่มสาระวิทยาศาสตร์)',
        date: '1 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'การทำความสะอาดคลังข้อสอบวิชาการงานอาชีพ (Migration 562 Part 1): ย้ายข้อสอบผังงาน (Flowchart), อัลกอริทึม, Scratch, Hardware/CPU/Printer, และความปลอดภัยไซเบอร์ จำนวน 30 ข้อ ออกจากวิชาการงานอาชีพไปยังกลุ่มสาระวิทยาศาสตร์และเทคโนโลยี ทำให้วิชาการงานอาชีพมีเฉพาะเนื้อหางานบ้าน เกษตร ช่าง ประดิษฐ์ และอาชีพ (รหัส ง 1.1 และ ง 2.1) สะอาดบริสุทธิ์ 100%',
            'การกระจายรหัสตัวชี้วัดวิทยาการคำนวณตามมาตรฐาน สพฐ. (Migration 562 Part 1): จัดหมวดหมู่ข้อสอบวิทยาการคำนวณที่ย้ายมาให้มีรหัสตัวชี้วัดตรงตามจริง: ว 4.2 ป.4/1 (ผังงานและอัลกอริทึม 6 ข้อ), ว 4.2 ป.4/2 (Scratch และดีบั๊ก 5 ข้อ), ว 4.2 ป.4/3 (สืบค้นเน็ตและประเมินข้อมูล 4 ข้อ), ว 4.2 ป.4/4 (ระบบคอมพิวเตอร์และฮาร์ดแวร์ 6 ข้อ), ว 4.2 ป.4/5 (จริยธรรมไซเบอร์และรหัสผ่าน 9 ข้อ)',
            'การแก้ไขรหัสตัวชี้วัดคลาดเคลื่อนในวิชาวิทยาศาสตร์ (Migration 562 Part 2): ตรวจพบและแก้ไขข้อสอบเดิม 26 ข้อในวิชาวิทยาศาสตร์ที่มีหัวข้อเป็น [ว 4.2 ป.4/x] แต่คอลัมน์ indicator_code บันทึกผิดเป็น ว 2.1 ป.4/1 (สมบัติวัสดุ) ให้กลับมาเป็น ว 4.2 ป.4/1 ถึง ว 4.2 ป.4/5 ที่ถูกต้อง ทำให้การกรองตัวชี้วัดในวิทยาศาสตร์แม่นยำ 100%',
            'การรวมคลังข้อสอบเทคโนโลยี (Migration 562 Part 3): ย้ายข้อสอบ 31 ข้อจากวิชาเทคโนโลยีเดิมมารวมอยู่ในกลุ่มสาระวิทยาศาสตร์และเทคโนโลยี ทำให้มีคลังข้อสอบวิทยาการคำนวณรวม 87 ข้อ ที่ครูสามารถเข้าถึงและนำไปจัดชุดสอบหรือให้ AI ช่วยสร้างข้อสอบได้อย่างครบถ้วน',
            'การปรับปรุง UI หน้าครู (TeacherExamManagement): เพิ่มหัวข้อแนะนำ (suggestedTopics) ได้แก่ "การคิดเชิงคำนวณและผังงาน" และ "การเขียนโปรแกรม Scratch" ในกลุ่มสาระวิทยาศาสตร์',
        ],
    },
    {
        version: 'v1.229.126 (แสดงผลการสอบทันทีพร้อมแบนเนอร์ข้อมูลชุดข้อสอบ สถิติ KPI ภาพรวม ระบบเลือกชุดสอบอัตโนมัติ และ Supabase Realtime Sync 0ms)',
        date: '1 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'แบนเนอร์ข้อมูลการสอบและ KPI สถิติแบบทันที (Instant Exam Overview & Live KPI Banner): เพิ่มแบนเนอร์สรุปรายละเอียดชุดข้อสอบทันทีเหนือตารางผลสอบ (ชื่อชุดข้อสอบ, สาระวิชา, ระดับชั้น, รหัส PIN, จำนวนข้อ, เวลาสอบ, เกณฑ์ผ่าน) พร้อมการ์ด KPI 4 ด้าน: จำนวนผู้เข้าสอบ, คะแนนเฉลี่ย (และร้อยละ), คะแนนสูงสุด/ต่ำสุด, และอัตราการสอบผ่าน',
            'ระบบเลือกชุดข้อสอบที่มีผลการสอบให้อัตโนมัติ (Smart Auto-Select & Dropdown Annotations): ปรับปรุงระบบให้เลือกชุดข้อสอบที่มีประวัตินักเรียนเข้าสอบให้ทันทีเมื่อครูเปิดเข้าแท็บผลการสอบ พร้อมแสดงจำนวนนักเรียนที่เข้าสอบแล้วในตัวเลือกของ Dropdown [สอบแล้ว X คน] ให้ครูแยกแยะชุดข้อสอบได้สะดวก',
            'การซิงก์ข้อมูลแบบเรียลไทม์ 0ms (Supabase Realtime Sync — Migration 561): กำหนด REPLICA IDENTITY FULL และเพิ่มตาราง exam_submissions เข้าใน publication supabase_realtime พร้อมเชื่อมต่อ Realtime Channel และ Toast แจ้งเตือนเมื่อนักเรียนส่งข้อสอบ ทำให้ผลสอบและสถิติปรากฏบนหน้าจอครูทันทีโดยไม่ต้องกดรีเฟรช',
            'การปรับปรุงตารางคะแนนนักเรียนแสดงวัน-เวลาละเอียด: ปรับปรุงคอลัมน์วัน-เวลาสอบให้แสดงผลแบบภาษาไทยพร้อมเวลาที่ส่งข้อสอบระดับนาที (เช่น 1 ต.ค. 69 · 14:35 น.) และแสดง Badge ชุดข้อสอบในโหมดแสดงทุกชุด',
        ],
    },
    {
        version: 'v1.229.125 (แก้ไขระบบบันทึกคะแนนสอบออนไลน์และสแกน OMR — ปลดล็อก Check Constraint และ RLS PostgREST รองรับการบันทึกผลสอบสมบูรณ์ 100%)',
        date: '1 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'การแก้ไข Check Constraint ในฐานข้อมูล (Migration 560): ปรับปรุงตาราง exam_submissions ให้คอลัมน์ review_status ยอมรับค่า completed, pending_review และ reviewed พร้อมตั้งค่าเริ่มต้นเป็น completed ปลดล็อกปัญหา Database Constraint Error 23514 เมื่อส่งข้อสอบปรนัย',
            'การแก้ปัญหา RLS PostgREST สำหรับการสอบออนไลน์ (Anonymous Submission Fix): ปรับปรุง examService.submitExam ให้สร้าง UUID id ฝั่ง client-side และส่งคำสั่ง INSERT โดยไม่เรียก .select().single() ป้องกันคำสั่ง RETURNING * ซึ่งขัดกับนโยบาย RLS SELECT policy ที่สงวนสิทธิ์คุ้มครองข้อมูลส่วนบุคคล (PDPA) ของนักเรียนเฉพาะครู/แอดมิน ทำให้นักเรียนส่งข้อสอบได้ฉับไวไร้ข้อผิดพลาด 42501',
            'การซิงก์สถานะผลสอบข้ามระบบ (Full Exam Status Alignment): ปรับปรุง ExamOnline.tsx และ TeacherExamManagement.tsx ให้กำหนดและตรวจสอบสถานะ completed / reviewed อย่างสม่ำเสมอ ทั้งการทำข้อสอบออนไลน์ การสแกน OMR จากกล้อง และการตรวจชุดตรวจหลายคน (Batch OMR)',
        ],
    },
    {
        version: 'v1.229.124 (ระบบสอบออนไลน์แบบ PIN-Only ล้วน พร้อมระบบจัดการซ่อนชุดข้อสอบที่ถูกลบและยกเลิกออกจากประวัติผลสอบอย่างสมบูรณ์)',
        date: '1 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'ระบบสอบออนไลน์ PIN-Only ล้วน (ExamOnline PIN Access Enforced): นำรายการเลือกชุดข้อสอบสาธารณะและเส้นคั่นออกจากหน้า ExamOnline ทั้งหมด บังคับให้นักเรียนต้องกรอกรหัส PIN ที่ครูแจ้งเท่านั้นจึงจะเข้าสู่ระบบสอบได้ ป้องกันการกดสอบมั่ว และปรับ UI ให้กระชับ สวยงาม และรองรับทุกขนาดหน้าจอ',
            'การซ่อนและคัดกรองชุดข้อสอบที่ถูกลบ/ยกเลิกออกจากประวัติ (History & Results Filtering): ปรับปรุงแท็บประวัติผลการสอบและการวิเคราะห์คุณภาพใน TeacherExamManagement ให้คัดกรองแสดงเฉพาะชุดข้อสอบที่เปิดใช้งาน (is_active === true) เท่านั้น พร้อมกรองตารางคะแนนนักเรียน ผลการวิเคราะห์ข้อสอบ และการส่งออก ปพ.5/CSV ไม่ให้มีข้อมูลของชุดสอบที่ถูกลบหรือยกเลิกค้างอยู่',
            'ระบบสลับสถานะเปิดสอบ/ยกเลิกสอบด่วน (Exam Set Active/Inactive Toggle): เพิ่มปุ่มเปิดสอบ/ยกเลิกสอบและ Badge แสดงสถานะในการ์ดชุดข้อสอบ ให้ครูสามารถปิดรับการสอบชุดใดก็ได้ทันทีโดยไม่ต้องลบชุดข้อสอบทิ้ง และจะมีผลซ่อนจากระบบ PIN ของนักเรียนและหน้าประวัติผลสอบแบบเรียลไทม์',
            'ระบบทำความสะอาดแคชและการลบแบบ Cascaded Clean: ปรับปรุง deleteSetMutation ให้ Invalidate queries ครอบคลุมทั้ง exam_sets, active_exam_sets, และ exam_submissions พร้อมรีเซ็ต selection ทันที และปรับปรุง deleteExamSet ใน examService ให้ล้างข้อมูลผลสอบอย่างสะอาดหมดจดก่อนลบชุดข้อสอบ',
        ],
    },
    {
        version: 'v1.229.123 (แก้ไขปัญหาภาพประกอบข้อสอบไม่ตรงเนื้อหาโจทย์ สถาปัตยกรรมภาพจริงตรงวัตถุ 25 ภาพการงานอาชีพ เคลียร์ภาพปกซ้ำในข้อสอบทฤษฎีทุกวิชา ซิงค์ชุดข้อสอบ PIN 1111 และระบบเลือกภาพในเมนูครู)',
        date: '1 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'คลังภาพประกอบจริงวิชาการงานอาชีพ 25 ภาพ (Real Career & Housework Illustrations): สร้างภาพ WebP 512×512 คุณภาพสูง ลายเส้นสะอาด สไตล์การ์ตูนสดใสสำหรับเด็กประถม ใน public/games/career/illustrations/ ครอบคลุมเครื่องมืองานบ้านและเกษตรครบถ้วน (ไม้กวาดทางมะพร้าว, ไม้กวาดดอกหญ้า, ไม้ถูพื้น, ล้างจาน, ตะแกรงคว่ำจาน, ตากผ้า, ตู้เสื้อผ้า, แปรงขัดห้องน้ำ, สายยาง, จอบ, ช้อนปลูก, ส้อมพรวน, บัวรดน้ำ, ถังขยะ 4 สี ฯลฯ)',
            'การแก้ไขภาพตรงโจทย์ 100% ในชุดข้อสอบ PIN 1111 (Migration 559): อัปเดตข้อสอบการงานอาชีพ 20 ข้อในชุดข้อสอบ 1111 ให้แสดงภาพเครื่องมือตรงกับคำถามแต่ละข้อทันที จบปัญหาภาพกระสวยด้ายปกเกมซ้ำซาก',
            'การเคลียร์ภาพปกเกมซ้ำซ้อนออกจากข้อสอบทฤษฎีทุกวิชา (Generic Cover Sanitization): ทำความสะอาดฐานข้อมูลข้อสอบกว่า 1,500 ข้อ โดยปรับ media_image_url = NULL ในข้อสอบเชิงทฤษฎีที่ไม่ใช่ข้อสอบภาพ เพื่อให้ระบบสอบออนไลน์และกระดาษพิมพ์ A4 แสดงผลเฉพาะเนื้อหาคำถามอย่างสะอาดตา ไม่ดึงภาพปกเกมที่ไม่เกี่ยวข้องมาแปะหลอกตาเด็ก',
            'ระบบเลือกและแนบภาพประกอบในหน้าครู (Teacher Question Image Attachment UI): เพิ่มฟิลด์ควบคุมภาพประกอบ (URL, คำอธิบายภาพ, พรีวิวภาพทันที, ปุ่มเลือกภาพด่วนจากคลังการงานอาชีพ และปุ่มลบภาพประกอบ) ใน TeacherExamManagement ให้ครูปรับแต่งภาพข้อสอบได้อย่างอิสระ',
        ],
    },
    {
        version: 'v1.229.122 (คลังข้อสอบวิชาภาษาอังกฤษแนวตอบคำถามจากภาพ 60 ข้อ อิงคลังสื่อจริง vocab-hub-assets พร้อมชุดข้อสอบมาตรฐาน ENGPIC60 และพรีวิวภาพในระบบครู)',
        date: '1 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'คลังข้อสอบภาพภาษาอังกฤษ 60 ข้อ (Visual English Vocabulary Bank - Migration 558): บรรจุข้อสอบปรนัยแนวตอบคำถามจากภาพ (Look at the picture...) จำนวน 60 ข้อ ครอบคลุม 6 หมวดคำศัพท์สำคัญ ป.4 (Colors & Shapes, Classroom, Animals, Food & Fruits, Body & Clothes, Actions, Vehicles & Weather) ผูกตัวชี้วัด สพฐ. ต 1.1 ป.4/3 ครบ 100%',
            'การสร้างสินทรัพย์ภาพสีสันใหม่ (Kid-Friendly Color Assets): สร้างชุดภาพ WebP 512×512 สำหรับ 11 สีพื้นฐาน (Red, Blue, Green, Yellow, Pink ฯลฯ) ใน public/games/english/vocab-hub-assets/colors/ ด้วยสไตล์เวกเตอร์สดใส ปลอดภัยและเหมาะกับเด็กประถม',
            'ชุดข้อสอบมาตรฐาน ENGPIC60: สร้างชุดข้อสอบ 60 ข้อ พร้อมรหัส PIN "ENGPIC60" ใน exam_sets เปิดให้นักเรียนเข้าสอบออนไลน์ผ่าน ExamOnline ได้ทันที หรือสั่งพิมพ์กระดาษข้อสอบฉบับสมบูรณ์ผ่าน PrintableExamPaper',
            'การแสดงภาพพรีวิวในแดชบอร์ดครู (Teacher Visual Preview): อัปเกรดตารางคลังข้อสอบใน TeacherExamManagement ให้แสดงรูปภาพตัวอย่าง (Thumbnail) ประกอบข้อสอบทันที เพื่อให้ครูกวาดสายตาคัดเลือกข้อสอบภาพได้อย่างสะดวกรวดเร็ว',
        ],
    },
    {
        version: 'v1.229.121 (ขยายคลังข้อสอบเพิ่มขึ้น 1 เท่าตัว ครบทุกรูปแบบ 3,624 ข้อ — อัตนัย 234 ข้อ, เติมคำ 390 ข้อ, ปรนัย 3,000 ข้อ ไร้ข้อซ้ำ กำกวม พร้อมรูบริกและ accepted_answers ครบ 100%)',
        date: '1 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'การขยายคลังข้อสอบเพิ่มขึ้น 1 เท่าตัวครบทุกประเภท (Full 2x Exam Bank Expansion - Migrations 555, 556, 557): เพิ่มจำนวนข้อสอบในระบบขึ้นอีกเท่าตัว รวมเป็น 3,624 ข้อ (จากเดิม 1,812 ข้อ) ประกอบด้วย ข้อสอบอัตนัย 234 ข้อ (เพิ่ม +117), ข้อสอบเติมคำ 390 ข้อ (เพิ่ม +195), และข้อสอบปรนัย 3,000 ข้อ (เพิ่ม +1,500)',
            'ข้อสอบอัตนัยระดับง่าย 234 ข้อ (Double Essay Bank): กระจายครบทุกกลุ่มสาระการเรียนรู้ ป.4 พร้อมเกณฑ์รูบริก 5 คะแนนเต็ม แบ่งประเด็นประเมิน 3 ด้าน คีย์เวิร์ดคำสำคัญ และแนวคำตอบชัดเจน ไม่กำกวม ตรวจง่ายและยุติธรรม',
            'ข้อสอบเติมคำ 390 ข้อ (Double Fill-in Bank): ขยายครอบคลุมคำศัพท์ ประโยค การคำนวณคณิตศาสตร์ กฎความปลอดภัย วิทยาศาสตร์ ภาษาอังกฤษ และสุขอนามัย พร้อมระบบ accepted_answers รองรับทั้งเลขไทย/อารบิก คำพ้อง และหน่วย คัดลอกพิมพ์ง่ายไม่เสียเปรียบ',
            'ข้อสอบปรนัย 3,000 ข้อ (Double MCQ Bank): วิชาหลัก 10 กลุ่มสาระมีข้อสอบปรนัยวิชาละ 300 ข้อพอดีเป๊ะ ครอบคลุม 4 ตัวเลือก คำตอบเดียวถูกต้องชัดเจน มีคำอธิบายเฉลยสมบูรณ์ ผูกรูปภาพสื่อการสอนจริงและตัวชี้วัด สพฐ. 2551 ทุกข้อ',
        ],
    },
    {
        version: 'v1.229.120 (ขยายคลังข้อสอบอัตนัยระดับง่าย 110 ข้อ ครบ 11 กลุ่มสาระ อิงคลังสื่อจริง ตัวชี้วัด สพฐ. 2551 รูบริก 5 คะแนน และ 2 ชุดข้อสอบอัตนัยมาตรฐาน)',
        date: '1 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'การขยายคลังข้อสอบอัตนัยระดับง่าย (Bulk Easy Essay Exam Bank - Migration 554): บรรจุข้อสอบอัตนัย (Essay) ระดับง่ายสำหรับนักเรียนประถมศึกษา (ป.4) เพิ่มเติม 110 ข้อ รวมเป็น 117 ข้อในระบบ ครอบคลุมครบทั้ง 11 กลุ่มสาระการเรียนรู้ (วิชาละ 10 ข้อ: ภาษาไทย, คณิตศาสตร์, วิทยาศาสตร์, ภาษาอังกฤษ, สังคมศึกษา, ประวัติศาสตร์, สุขศึกษา, ศิลปะ, การงานอาชีพ, เทคโนโลยี, ต้านทุจริต)',
            'การออกแบบข้อสอบระดับง่ายสมวัยเด็กประถม (Kid-Friendly Essay Design): คำถามมุ่งเน้นความเข้าใจและการประยุกต์ใช้จริง (Bloom L2/L3) ตอบกระชับ 2–4 บรรทัด หรือแสดงวิธีคิด 2–3 ขั้นตอน มีบริบทสื่อภาพจริงประกอบโจทย์ (media_image_url) ผูกรหัสตัวชี้วัด สพฐ. 2551 ครบ 100%',
            'ระบบเกณฑ์รูบริก 5 คะแนนละเอียด (Transparent 5-Point Rubric): ทุกข้อมีเกณฑ์การประเมินรูบริก 5 คะแนนเต็ม แบ่งคะแนนย่อย 2–3 ประเด็นชัดเจน พร้อมชุดคำสำคัญ (Keywords) และแนวคำตอบตัวอย่าง (Model Answer) เพื่อให้ครูกวาดสายตาตรวจและให้คะแนนได้อย่างรวดเร็วและเป็นธรรมใน Teacher Essay Grading Modal',
            'ชุดข้อสอบอัตนัยมาตรฐาน 2 ชุด (Standard Easy Essay Sets): สร้างชุดข้อสอบบูรณาการ 11 วิชา ESSAY11 (11 ข้อ, 55 คะแนน, เวลา 45 นาที) สำหรับวัดผลปลายภาค และชุดข้อสอบ 5 วิชาแกน ESSAYCORE (ไทย, คณิต, วิทย์, อังกฤษ, สังคม รวม 10 ข้อ, 50 คะแนน, เวลา 40 นาที) พร้อมรหัส PIN เปิดสอบและสั่งพิมพ์กระดาษคำตอบ/ข้อสอบได้ทันที',
        ],
    },
    {
        version: 'v1.229.119 (ขยายคลังข้อสอบเติมคำ 180+ ข้อ 3 วิชาแกน อิงคลังสื่อจริง, 6 มิติการเรียนรู้, และ 3 ชุดข้อสอบเฉพาะทาง)',
        date: '1 ต.ค. 2569',
        badge: 'bg-primary',
        items: [
            'การขยายคลังข้อสอบแบบเติมคำ (Bulk Fill-in Exam Bank - Migration 553): บรรจุข้อสอบเติมคำ (Fill-in) ใหม่ 180 ข้อ รวมเป็น 195 ข้อในระบบ (คณิตศาสตร์ 65 ข้อ, ภาษาไทย 63 ข้อ, ภาษาอังกฤษ 62 ข้อ, วิทยาศาสตร์ 3 ข้อ, สังคม 1 ข้อ, เทคโนโลยี 1 ข้อ) ผูกตัวชี้วัดหลักสูตรแกนกลาง 2551 และภาพปกสื่อการสอนจริง 100%',
            'วิชาภาษาไทย 6 มิติ (60 ข้อ): คำศัพท์และคำที่มักเขียนผิด (อิงคลังคำศัพท์ไทย ป.4–6), การเติมคำในประโยคให้สมบูรณ์ตามบริบท, ลักษณนามน่ารู้ (สิ่งของ สัตว์ เครื่องใช้), สำนวน สุภาษิต คำพังเพย (เติมคำคติสอนใจ), คำพ้อง/คำไวพจน์/คำตรงข้าม, และหลักภาษา/วรรคตอน/คำราชาศัพท์',
            'วิชาคณิตศาสตร์ 6 มิติ (60 ข้อ): การหารสั้นและหารยาว (ผลหารลงตัว/มีเศษ/เติมตัวตั้ง-ตัวหาร), การคูณแนวตั้งและพหุคูณสิบ-ร้อย, ค่าประมาณใกล้เคียง (เต็มสิบ/ร้อย/พัน/หมื่น), เศษเกินและจำนวนคละ (การแปลงไป-กลับและเศษส่วนที่เท่ากัน), ทศนิยมและแบบรูปตัวเลข, และเรขาคณิต/พื้นที่/ความยาวรอบรูป/โจทย์ปัญหาประยุกต์',
            'วิชาภาษาอังกฤษ 6 มิติ (60 ข้อ): หมวดหมู่คำศัพท์ (อิง English Vocab Hub: Classroom, Body, Animals, Food, Clothes), Sentence Completion (เติมประโยคให้สมบูรณ์), Classroom Actions & TPR Commands (คำสั่งและกริยาการกระทำในห้องเรียน), Phonics & Missing Letters (Magic E, Vowel Digraphs, Short Vowels), Grammar/Past Tenses/Prepositions (in/on/under, is/am/are, have/has), และ Everyday Conversations (บทสนทนาโต้ตอบประจำวัน)',
            'ระบบตรวจคำตอบอัจฉริยะ (Smart Acceptance Engine): ออกแบบ accepted_answers ครอบคลุมตัวเลขอารบิก/เลขไทย, มีหรือไม่มีหน่วย, การเว้นวรรค, และตัวพิมพ์เล็ก/ใหญ่ภาษาอังกฤษ ป้องกันการตัดคะแนนจากความแตกต่างในการพิมพ์ของเด็กประถม',
            'ชุดข้อสอบเติมคำล้วนมาตรฐาน 3 ชุด (Dedicated Fill-in Sets): สร้างชุดข้อสอบ 60 ข้อต่อวิชา พร้อมรหัส PIN สอบออนไลน์ — THAIFILL60 (ภาษาไทย), MATHFILL60 (คณิตศาสตร์), และ ENGFILL60 (ภาษาอังกฤษ) พร้อมเปิดสอบและสั่งพิมพ์ได้ทันที',
        ],
    },
    {
        version: 'v1.229.118 (คลังข้อสอบพหุรูปแบบมาตรฐาน, การผูกตัวชี้วัด 1,500 ข้อ, และแก้ไข 6 จุดบอดระบบประเมินผล-OMR-สถิติ)',
        date: '30 ก.ย. 2569',
        badge: 'bg-primary',
        items: [
            'การเติมคลังข้อสอบพหุรูปแบบมาตรฐานและชุดข้อสอบผสม (Migration 552): บรรจุข้อสอบเติมคำ (Fill-in) 15 ข้อ และอัตนัยพร้อมเกณฑ์รูบริก (Essay) 7 ข้อ อ้างอิงสื่อการสอนจริงในคลัง พร้อมอัปเดตรหัสตัวชี้วัดหลักสูตรแกนกลาง 2551 ให้กับข้อสอบเดิมครบ 1,500 ข้อ และสร้างชุดข้อสอบมาตรฐานแบบผสม 4 รายวิชา (คณิตศาสตร์ ป.4 MATH4MIX, วิทยาศาสตร์ ป.4 SCI4MIX, ภาษาไทย ป.4 THAI4MIX, ภาษาอังกฤษ ป.4 ENG4MIX)',
            'แก้จุดบอดที่ 1 - การวินิจฉัยสมรรถนะ Bloom (diagnostic.ts): ปรับปรุง checkQuestionCorrect ให้รองรับการตรวจข้อสอบเติมคำด้วย smart text normalization และดึงคะแนน rubric_scores สำหรับข้อสอบอัตนัย ทำให้การวิเคราะห์จุดอ่อน-จุดแข็งและระดับ Bloom ทำงานถูกต้อง ไม่ตกเป็น 0',
            'แก้จุดบอดที่ 2 - เมทริกซ์เฉลยหลายเวอร์ชัน (multiVersion.ts): เพิ่มฟังก์ชัน formatAnswerLabel เพื่อแสดงเฉลยข้อสอบเติมคำ (accepted answers) และข้อสอบอัตนัย (แนวคำตอบสั้น + เกณฑ์รูบริก) อย่างถูกต้องในตารางเฉลย multi-version แทนค่า "NaN"',
            'แก้จุดบอดที่ 3 - การวิเคราะห์คุณภาพข้อสอบรายข้อ (itemAnalysis.ts): คำนวณค่าความยากง่าย (p) และค่าอำนาจจำแนก (r) สำหรับข้อสอบเติมคำและอัตนัยจากสัดส่วนคะแนนที่ได้จริง และจำกัดการวิเคราะห์ตัวลวง (Distractor Analysis) เฉพาะข้อสอบ MCQ',
            'แก้จุดบอดที่ 4 - กระดาษคำตอบ OMR ไฮบริด (PrintableOMRSheet.tsx): แยกการเรนเดอร์เป็น 3 ตอนอย่างสมบูรณ์ — ตอนที่ 1 วงกลม OMR สำหรับปรนัย, ตอนที่ 2 เส้นประเขียนคำตอบสำหรับเติมคำ, และ ตอนที่ 3 กล่องกรอกคะแนนรูบริกสำหรับครูผู้ตรวจข้อสอบอัตนัย พร้อมคำนวณคะแนนเต็มจริงจากผลรวมน้ำหนักคะแนน',
            'แก้จุดบอดที่ 5 - ใบพิมพ์ข้อสอบ A4 (PrintableExamPaper.tsx): คำนวณคะแนนรวมจริงจากผลรวมคะแนนรายข้อ (sum of points) แทนจำนวนข้อ, แสดงป้ายตัวชี้วัดกำกับโจทย์, แสดงคะแนนรายข้อ, และแสดงรูปสื่อการสอน media_image_url พร้อมกำกับ object-cover',
            'แก้จุดบอดที่ 6 - เอกสาร Word (.docx) พหุรูปแบบ (examDocxGenerator.ts): คำนวณคะแนนรวมจริง, ระบุน้ำหนักคะแนนรายข้อ, แท็กตัวชี้วัด [ตัวชี้วัด: ...], อ้างอิงสื่อประกอบบทเรียน, และแสดงรหัสตัวชี้วัดในหน้าเฉลยท้ายเล่มสำหรับครู',
        ],
    },
    {
        version: 'v1.229.117 (ระบบออกข้อสอบพหุรูปแบบ ปรนัย-เติมคำ-อัตนัย พร้อมเกณฑ์รูบริก, ตัวชี้วัดหลักสูตรแกนกลาง 2551, บริบทสื่อการสอนประจำ, และระบบตรวจข้อสอบอัตนัยสำหรับครู)',
        date: '30 ก.ย. 2569',
        badge: 'bg-primary',
        items: [
            'การขยายสถาปัตยกรรมคลังข้อสอบพหุรูปแบบ (Multi-Type Exam Architecture - Migration 551): ขยายตาราง exam_questions รองรับ question_type 5 ชนิด (\'mcq\', \'truefalse\', \'fillin\', \'matching\', \'essay\') เพิ่มคอลัมน์ indicator_id, indicator_code, indicator_desc ผูกกับตัวชี้วัดหลักสูตรแกนกลาง 2551, rubric เกณฑ์การให้คะแนนแบบละเอียด, accepted_answers รายการคำตอบที่ยอมรับได้สำหรับเติมคำ, และ media_item_id, media_title, media_image_url อ้างอิงสื่อการสอนจริง',
            'AI ออกข้อสอบอิงตัวชี้วัดและสื่อการสอน (Indicator & Media-Aware AI Exam Generator): แผงออกข้อสอบอัจฉริยะรองรับตัวเลือกสัดส่วนข้อสอบแบบผสม (Mixed 60% ปรนัย : 20% เติมคำ : 20% อัตนัย หรือเฉพาะรูปแบบ), ดึงตัวชี้วัดหลักสูตรแกนกลางตามกลุ่มสาระ/ชั้นเรียน และดึงสื่อการสอนประจำในคลัง (Educational Hub) มาใส่ในโจทย์เพื่อให้ข้อสอบวัดผลจากสื่อที่เด็กเรียนจริงในห้องเรียน',
            'ระบบสอบออนไลน์สำหรับนักเรียน (Student Online Examination Engine - ExamOnline.tsx): รองรับการสอบทั้ง 3 รูปแบบ ปรนัย 4 ตัวเลือก, เติมคำตอบสั้น (Smart Text Normalization ตัดวรรคและอักขระพิเศษตรวจอัตโนมัติ), และอัตนัยแสดงวิธีทำ/อธิบายเหตุผลผ่าน Textarea พร้อมแสดงภาพสื่อประกอบบทเรียนและป้ายตัวชี้วัดกำกับ หากมีข้อสอบอัตนัยระบบจะตั้งสถานะ pending_review แจ้งนักเรียนว่าคะแนนเบื้องต้นรอคุณครูตรวจประเมิน',
            'ระบบตรวจข้อสอบอัตนัยสำหรับครู (Teacher Essay Grading Modal): แดชบอร์ดผลการสอบใน TeacherExamManagement.tsx เพิ่มคอลัมน์สถานะการตรวจ \'รอตรวจอัตนัย\' (Pending Review) / \'ตรวจครบแล้ว\' (Reviewed) พร้อมหน้าต่างตรวจให้คะแนนรายข้อ เปรียบเทียบคำตอบที่นักเรียนเขียนจริงกับแนวคำตอบและเกณฑ์ Rubric ละเอียด มีปุ่มด่วนเลือกคะแนน (0 ถึงเต็ม) และช่องบันทึกข้อเสนอแนะครู คำนวณคะแนนรวมและเปอร์เซ็นต์ใหม่อัตโนมัติ',
            'การพิมพ์ A4 และการส่งออก Word (.docx) พหุรูปแบบ: PrintableExamPaper.tsx และ examDocxGenerator.ts รองรับการพิมพ์ข้อสอบเติมคำ (เส้นประเรียบร้อย) และอัตนัย (กรอบพื้นที่แสดงวิธีทำ/อธิบายเหตุผล + คะแนนเต็ม) รวมถึงใบเฉลยแนวคำตอบและเกณฑ์รูบริกครบถ้วน',
        ],
    },
    {
        version: 'v1.229.116 (ระบบธนาคารพอเพียง ยุคใหม่: บันทึกฝากเงินไวประจำชั้นทั้งห้อง Batch Deposit, สมุดบัญชีเงินฝากพับคู่ A4 Foldable Passbook, และกระปุกออมเป้าหมาย "ฝันที่เป็นจริง" Goal-Based Savings)',
        date: '30 ก.ย. 2569',
        badge: 'bg-amber-600',
        items: [
            'ระบบบันทึกฝากเงินไวประจำชั้นทั้งห้อง (Classroom Batch Deposit Tab - Migration 550): หน้าสำหรับครูประจำชั้นบันทึกเงินออมโฮมรูมของนักเรียนทั้งห้องในหน้าเดียว เลือกระดับชั้น แสดงรูปถ่ายนักเรียนตามเลขที่ ช่องกรอกยอดเงินพร้อมปุ่มลัด +5฿, +10฿, +20฿, +50฿ และปุ่มกำหนดเงินเท่ากันทุกคนทั้งห้อง บันทึกผ่าน RPC record_batch_savings_deposits แบบอะตอมิก ธุรกรรมเดียวปลอดภัย พร้อมแบนเนอร์สรุปยอดและแถบ Floating Action Bar',
            'สมุดบัญชีเงินฝากพับคู่ A4 (Printable Foldable Bank Passbook): ออกแบบเลย์เอาต์ A4 แนวนอน (297mm × 210mm) พับครึ่งเป็นสมุดพกคู่ฝากจริง หน้าซ้ายประกอบด้วยตราและชื่อโรงเรียนบ้านคำไผ่ ข้อมูลเจ้าของบัญชีพร้อมรูปถ่าย สรุปยอดเงิน หลักปรัชญาเศรษฐกิจพอเพียง 3 ห่วง 2 เงื่อนไข และช่องลงนามครู-นักเรียน หน้าขวาเป็นตารางรายการเดินบัญชี 18 บรรทัดมาตรฐาน ลายเส้นคมชัด หมึกประหยัด พร้อมเส้นประพับครึ่งแผ่น',
            'กระปุกออมเป้าหมาย "ฝันที่เป็นจริง" (Goal-Based Savings System - Migration 550): ตาราง savings_goals รองรับการตั้งเป้าหมายการออม (เช่น ชุดนักเรียนใหม่, อุปกรณ์ศิลปะ, ของขวัญวันแม่, ทุนการศึกษา ม.1) แสดงแถบความคืบหน้ากระปุกออมเปอร์เซ็นต์สะสมเทียบยอดคงเหลือจริง พร้อมเหรียญเกียรติยศเมื่อบรรลุเป้าหมาย 100%',
            'การเชื่อมโยงระบบนิเวศ 3 ด้าน (Ecosystem Integration): บูรณาการกระปุกออมเป้าหมายทั้งในหน้าค้นหาสาธารณะของนักเรียน (SavingsBank.tsx), มุมมองของผู้ปกครอง (SavingsBankParentView.tsx), และหน้าสรุปยอดของครู (StudentSummaryTab.tsx) เพิ่มปุ่มเปิดสมุดคู่ฝาก A4 ได้โดยตรงจากทุกมุมมอง',
        ],
    },
    {
        version: 'v1.229.115 (ระบบแคมเปญโปรโมชั่นธนาคารขยะ, ศึกลีกห้องเรียนรักษ์โลก Per-Capita, วงล้อเสี่ยงโชค Eco Lucky Wheel, และภารกิจบ้านสู่โรงเรียน)',
        date: '30 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ระบบแคมเปญโปรโมชั่นธนาคารขยะ (Waste Bank Promotion Engine - Migration 549): สร้างตาราง waste_promotions พร้อมตัวคูณแต้ม (Multiplier x2.0, x3.0), แต้มโบนัสบวกเพิ่ม (+5, +10), รองรับการจำกัดตามช่วงเวลา (Time-Window), วันในสัปดาห์ (Days of Week) และวันที่กำหนด พร้อม RPC get_active_waste_promotions ดึงโปรโมชั่นที่ตรงกับเวลาปัจจุบัน (Asia/Bangkok) อัตโนมัติ',
            'แคมเปญเริ่มต้นมาตรฐาน 4 รูปแบบ (Default Seed Campaigns): วันศุกร์สีเขียวแต้ม x2 (Green Friday), แฮปปี้อาวร์พักเที่ยงโบนัส +5 แต้ม (Lunch Break), สัปดาห์กล่องนมกู้โลกแต้ม x3 (Milk Carton Week), และภารกิจคลีนบ้านส่งโรงเรียน (Home-to-School Quest)',
            'ศึกลีกห้องเรียนรักษ์โลก (Eco-Classroom League): RPC get_classroom_waste_rankings คำนวณอันดับห้องเรียนแบบยุติธรรมด้วยเกณฑ์เฉลี่ยต่อนักเรียน (Per-Capita Average = ชิ้นรวม ÷ จำนวนนักเรียนทั้งหมดในห้อง) เพื่อความเท่าเทียมระหว่างห้องเด็กมากและเด็กน้อย พร้อมแสดงแท่นโพเดียม 3 อันดับแรกชิงถ้วยรางวัลหมุนเวียนประจำเดือน 🏆',
            'วงล้อเสี่ยงโชครักษ์โลก (Eco Lucky Wheel): โมดอลวงล้อดิจิทัล SVG 8 ช่องรางวัล พร้อมเสียงเอฟเฟกต์ Chime และแอนิเมชันหมุนสมูท เด้งให้กดหมุนทันทีเมื่อส่งขยะครบ 20 ชิ้น บันทึกลงตาราง waste_lucky_spins พร้อมบวกแต้มโบนัสสะสมทันที',
            'การแสดงผลแบนเนอร์โปรโมชั่นสด (Active Campaign Marquee Banner): แสดงแถบประกาศแคมเปญพิเศษทั้งในหน้าสาธารณะ WasteBank.tsx และหน้าผู้ดูแลระบบ WasteBankManagement.tsx คำนวณตัวคูณแต้มและหมายเหตุโปรโมชั่นลงสลิปอัตโนมัติ',
            'แท็บจัดการแคมเปญและประวัติวงล้อสุ่ม (Promotions Management Tab): เพิ่มแท็บที่ 6 "ศึกลีกห้องเรียน 🏆" และแท็บที่ 7 "แคมเปญ & โปรโมชั่น 🎪" ในหน้าผู้ดูแลระบบ สลับเปิด/ปิดสถานะ แก้ไขกติกา และดูประวัติการหมุนวงล้อของนักเรียน',
        ],
    },
    {
        version: 'v1.229.114 (ระบบพิมพ์เกียรติบัตรความดี A4 แนวนอน, พาสปอร์ตความดีดิจิทัล A4 แนวตั้ง, และตลาดคูปองสิทธิ์พิเศษในห้องเรียน Zero-Budget Token Economy)',
        date: '30 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ระบบพิมพ์เกียรติบัตรคนดีศรีคำไผ่อัตโนมัติ (Virtue Certificate Generator): พิมพ์ A4 แนวนอน (297mm × 210mm) พอดี 1 คน 1 แผ่น กรอบกนกสีทอง-น้ำเงิน ตราโรงเรียน ข้อความยกย่องตามยศฮีโร่และเลเวล ลายเซ็นครูประจำชั้นและผู้อำนวยการ พร้อม QR Code ตรวจสอบความถูกต้องรายบุคคล',
            'ตัวกรองการพิมพ์เกียรติบัตรแบบกลุ่ม (Batch Print Filters): รองรับทั้งการพิมพ์รายบุคคล, พิมพ์ทุกคนในห้อง, กรองเฉพาะเลเวล ≥ 2, เลเวล ≥ 3, และ Top 5 / Top 10 ประจำห้องเรียน',
            'สมุดพาสปอร์ตความดีดิจิทัล A4 แนวตั้ง (Digital Virtue Passport & Portfolio Sheet): จัดหน้าพิมพ์ A4 แนวตั้ง (210mm × 297mm) สรุปผลงานพฤติกรรมเชิงบวกรายเทอม แผนผังเรดาร์คุณธรรม 5 มิติ (SVG Vector) ตารางสรุปคะแนน 5 มิติ ไฮไลท์ความดีเด่น 5 ลำดับแรก สถิติบรูณาการธนาคารขยะและธนาคารพอเพียง พร้อมช่องลงนามและประเมินร่วมกันของครูและผู้ปกครอง',
            'ตลาดคูปองสิทธิ์พิเศษในห้องเรียน (Classroom Privilege Tokens - Migration 548): ระบบเศรษฐกิจโทเคนไร้งบประมาณ (Zero-Budget Token Economy) ครูสร้าง/แก้ไข/เปิดปิดคูปองสิทธิ์พิเศษได้อิสระ พร้อมปุ่มทางลัด "เพิ่มชุดคูปองแนะนำ (6 รายการ)" ติดตั้งทันทีใน 1 คลิก',
            'ระบบแลกคูปองแบบธุรกรรมอะตอมิก (Atomic RPC Transaction): ฟังก์ชัน redeem_classroom_privilege ตรวจสอบสิทธิ์ สต็อก และคะแนนพร้อมแลกตามสูตร Dual-Metric Formula โดยการหักคะแนนบันทึกเป็นหมวดหมู่ reward ไม่ลดคะแนนเกียรติยศสะสมหรือยศฮีโร่ของเด็ก',
            'แท็บคูปองห้องเรียนใน Conduct Management: เพิ่มแท็บที่ 5 "คูปองห้องเรียน 🎟️" สำหรับครูประจำชั้นจัดการคูปองและกดยืนยันการใช้สิทธิ์ (Mark Used) เมื่อนักเรียนมาใช้สิทธิ์จริง',
            'พอร์ทัลนักเรียนโฉมใหม่ (Student Hero Public): เพิ่มการ์ดคูปองสิทธิ์พิเศษในห้องเรียน แสดงคะแนนพร้อมแลก คูปองของฉันที่พร้อมใช้งาน และปุ่มกดแลกสิทธิ์แบบอินเทอร์แอคทีฟพร้อมกล่องยืนยัน',
        ],
    },
    {
        version: 'v1.229.113 (ตรวจสอบและปรับปรุงคะแนนความดี สอดคล้องประวัติ 100%, แก้หมวดหมู่รับรางวัลแล้ว, และ Real-time Multi-Tab Coordination)',
        date: '30 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ตรวจสอบข้อมูลความดี 572 รายการ (Virtue Ledger Audit): ตรวจสอบความถูกต้องของการคำนวณคะแนนสะสมและคะแนนพร้อมแลกเทียบกับประวัติการทำรายการในฐานข้อมูลจริงตรงกัน 100%',
            'แก้ไขการจัดหมวดหมู่รายการ "รับรางวัลแล้ว" (Migration 547): อัปเดตรายการหักคะแนนที่ระบุเหตุผลว่า รับรางวัล / แลกรางวัล ทั้งหมด 9 รายการให้เป็นหมวดหมู่ reward โดยตรง ไม่หักคะแนนเกียรติยศสะสม (Honor Score) หรืออันดับใน Hall of Fame ของเด็ก',
            'ปรับปรุง SQL RPCs (claim_reward, lookup_student_balance, get_top_heroes): ตรวจสอบ category != reward เพิ่มเติมจาก reward_claim_id เพื่อคุ้มครองคะแนนเกียรติยศสะสมของนักเรียนอย่างรอบด้าน',
            'เพิ่มหมวดหมู่ "แลกของรางวัล 🎁" ในฟอร์มหักคะแนน: รองรับการเลือกหมวด reward พร้อมเหตุผลสำเร็จรูป (รับรางวัลแล้ว, แลกของรางวัล, แลกอุปกรณ์การเรียน) ทั้งในแท็บบันทึกรายคนและหลายคน',
            'ระบบประสานงานแคชข้ามแท็บแบบเรียลไทม์ (Real-time Cross-Tab Coordination): เชื่อมโยง React Query Cache และ Trigger Refresh ระหว่างทั้ง 4 แท็บ (ทีละคน, หลายคน, อันดับ, ประวัติ) ทำให้อัปเดตข้อมูลสดใหม่ทันทีโดยไม่ต้องรีเฟรชหน้าจอ',
            'ปลดล็อกเพดานคิวรี 1,000 แถวด้วย .range(0, 1999): ป้องกันปัญหา PostgREST ตัดรายการทิ้งเงียบๆ ในอนาคต',
            'เพิ่มการแสดงชิปคะแนนปัจจุบันในแท็บบันทึกหลายคน (Bulk Tab): แสดงยอดสะสมและคะแนนพร้อมแลกของนักเรียนแต่ละคนทันทีในรายการเลือก เพื่อให้คุณครูตัดสินใจได้อย่างแม่นยำ',
            'ปรับมาตรฐานการแสดงคะแนนติดลบตามหลักจิตวิทยาเชิงบวก: แสดง 0 สะสม พร้อมระบุ "(ปรับปรุงพฤติกรรม -X)" แทนการแสดงตัวเลขติดลบสีแดง เพื่อรักษาขวัญกำลังใจของนักเรียน',
        ],
    },
    {
        version: 'v1.229.112 (แก้ปัญหานับข้อสอบเกิน 1,000 แถวด้วย RPC, เพิ่มข้อสอบต้านทุจริตศึกษา ป.4 ครบ 150 ข้อ รวม 1,500 ข้อ และ Interactive Empty State)',
        date: '30 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'แก้ปัญหาเพดานการนับข้อสอบ 1,000 แถว (PostgREST Limit Fix): สร้าง SQL RPC get_exam_question_counts รวมกลุ่มนับฝั่งฐานข้อมูลความเร็ว 1ms พร้อมระบบสำรอง Client-side Head Count (count exact ไร้ payload) ทำให้ตัวเลขสดขึ้นครบทุกวิชาอย่างถูกต้อง 100%',
            'ขยายคลังข้อสอบวิชาต้านทุจริตศึกษา ป.4 ครบ 150 ข้อ: อิงหลักสูตรต้านทุจริตศึกษาของ ป.ป.ช. ร่วมกับ สพฐ. ครบทั้ง 4 หน่วยการเรียนรู้ (คิดแยกแยะผลประโยชน์ส่วนตน/ส่วนรวม, ละอายต่อทุจริต, STRONG จิตพอเพียง, พลเมืองและความรับผิดชอบ) สัดส่วน ง่าย 45 / กลาง 75 / ยาก 30 ข้อ พร้อมคำอธิบายละเอียดทุกข้อ',
            'คลังข้อสอบ ป.4 สมบูรณ์ 100% ครบ 10 กลุ่มวิชา: ทุกกลุ่มวิชามีข้อสอบมาตรฐานวิชาละ 150 ข้อ รวมทั้งสิ้น 1,500 ข้อ (จากเดิม 1,350 ข้อ) และขยาย listQuestions เป็น 2,000 รายการ',
            'ยกระดับประสบการณ์ผู้ใช้ Interactive Empty State: ปรับปรุงหน้าจอเมื่อเลือกวิชาหรือระดับชั้นที่ยังไม่มีข้อสอบให้แสดงไอคอนประจำวิชา ปุ่มทางลัด "⚡ ให้ AI ช่วยสร้างข้อสอบวิชานี้ (10 ข้อ)" ที่กรอกหัวข้อแนะนำอัตโนมัติ และชิปหัวข้อแนะนำเพื่อเริ่มสร้างข้อสอบทันที',
        ],
    },
    {
        version: 'v1.229.111 (ระบบวินิจฉัยสมรรถนะการเรียนรู้รายบุคคล Diagnostic Radar, แผนซ่อมเสริมอัจฉริยะ Smart Remediation, และ Batch OMR Scanner)',
        date: '30 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ระบบวินิจฉัยสมรรถนะรายบุคคล (Diagnostic Radar & Competency Engine): คำนวณร้อยละความแม่นยำแยกตามสาระ/ตัวชี้วัด (topic) และระดับความคิด (Bloom\'s Taxonomy) พร้อมแสดงผลผ่าน Recharts Radar Chart เจาะลึกจุดเด่นและจุดที่ควรพัฒนา',
            'ระบบแนะนำภารกิจซ่อมเสริมเฉพาะบุคคล (Smart Remediation Quests): จับคู่หัวข้อที่นักเรียนได้คะแนนต่ำ (< 60%) เข้ากับคลังเกม สื่อการสอนปฏิสัมพันธ์ และใบงานในโรงเรียนคำไผ่โดยอัตโนมัติ พร้อมคำแนะนำครูและปุ่มเปิดใช้งานทันที',
            'ใบรายงานผลการวินิจฉัยและแผนพัฒนาตนเอง (Printable Diagnostic Report): จัดหน้าพิมพ์มาตรฐานขนาด A4 พร้อมช่องลงนามครูผู้ประเมินและผู้ปกครอง สำหรับสื่อสารพัฒนาการนักเรียน',
            'มุมมองสมรรถนะภาพรวมระดับชั้นเรียน (Class Competency View): แสดงแผนภูมิเรดาร์สมรรถนะเฉลี่ยทั้งห้อง สถิตินักเรียนกลุ่มเชี่ยวชาญ vs กลุ่มต้องการซ่อมเสริม และข้อเสนอแนะในการจัดกิจกรรมทบทวนในคาบเรียน',
            'ระบบตรวจกระดาษคำตอบ OMR แบบชุด (Batch Multi-Sheet Scanner): รองรับการอัปโหลดภาพกระดาษคำตอบ 20-35 แผ่นพร้อมกัน ประมวลผลผ่าน AI Vision แบบคู่ขนาน (Concurrency Queue) พร้อมระบบตรวจทานข้อยกเว้น และปุ่มบันทึกคะแนนทั้งห้องใน 1 คลิก',
        ],
    },
    {
        version: 'v1.229.110 (ระบบออกข้อสอบคู่ขนาน Form A/B, วิเคราะห์คุณภาพข้อสอบรายข้อ Item Analysis, ส่งออก Word .docx และ Excel ปพ.5)',
        date: '30 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ระบบข้อสอบคู่ขนาน Form A / Form B (Multi-Version Deterministic Shuffler): สลับข้อและสลับตัวเลือก ก-ง อย่างเป็นระบบโดยคำตอบคงความถูกต้อง 100% พร้อมตารางเทียบเฉลยคู่ขนาน (Answer Key Matrix) และตราประทับบนกระดาษข้อสอบและ OMR Sheet',
            'ระบบวิเคราะห์คุณภาพข้อสอบรายข้อ (Item Analysis Dashboard): คำนวณค่าความยากง่าย (p) และค่าอำนาจจำแนก (r) ตามกฎ 27% ของ Kelley วิเคราะห์ประสิทธิภาพตัวลวง (Distractor Efficiency) พร้อมสถิติคะแนน Mean, SD, Min, Max และคำวินิจฉัยปรับปรุงข้อสอบ',
            'ระบบส่งออกกระดาษข้อสอบ Microsoft Word (.docx): สร้างเอกสาร Word อัตโนมัติด้วย Zero-dependency OpenXML รูปแบบหัวกระดาษราชการ สพฐ. ฟอนต์ TH Sarabun New พร้อมตารางหัวข้อและตัวเลือก ก-ง สวยงาม',
            'ระบบส่งออกผลสอบ ปพ.5 ไฟล์ Excel (.xlsx): สร้างรายงาน 3 ชีตอัตโนมัติ (ชีตคะแนนนักเรียน ปพ.5, ชีตวิเคราะห์คุณภาพข้อสอบรายข้อ, และชีตสถิติสรุปภาพรวม)',
            'อัปเกรดหน้าจัดการข้อสอบครู (TeacherExamManagement): เพิ่มสวิตช์เลือกพิมพ์ ฉบับ A / B / ตารางเทียบเฉลย, ปุ่มส่งออก Word ในการ์ดชุดข้อสอบ, ตัวกรองชุดข้อสอบในแท็บผลสอบ และโหมดสลับดูสถิติรายบุคคล vs วิเคราะห์คุณภาพข้อสอบ',
        ],
    },
    {
        version: 'v1.229.109 (ขยายคลังข้อสอบ ป.4 เพิ่มวิชาละ 50 ข้อ รวมเป็น 1,350 ข้อ ครบ 9 วิชา พร้อมเกณฑ์จำแนกระดับความยากตามหลักสูตรแกนกลาง สพฐ.)',
        date: '29 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ขยายคลังข้อสอบ ป.4 ขนานใหญ่: เพิ่มข้อสอบใหม่วิชาละ 50 ข้อ รวม 450 ข้อ ใน 9 กลุ่มสาระการเรียนรู้ ส่งผลให้คลังข้อสอบมีจำนวนรวม 1,350 ข้อ (เฉลี่ยวิชาละ 150 ข้อเต็ม)',
            'เกณฑ์การออกข้อสอบ 7 มิติ (Curriculum & Bloom\'s Rubric): อิงมาตรฐานตัวชี้วัดหลักสูตรแกนกลางฯ 2551 (ฉบับปรับปรุง 2560) โครงสร้างคำถามตรงประเด็น ตัวเลือก 4 ข้อลวงสมเหตุสมผล ความยาวใกล้เคียงกัน และมีคำอธิบายเฉลยละเอียดทุกข้อ',
            'กระจายระดับความยากชัดเจน (Difficulty Distribution): ควบคุมสัดส่วนความยากข้อสอบใหม่ทุกวิชาอย่างสมดุล ได้แก่ ง่าย (Easy) 15 ข้อ (30%), ปานกลาง (Medium) 25 ข้อ (50%), และยาก/คิดวิเคราะห์ (Hard) 10 ข้อ (20%)',
            'ตรวจสอบความซ้ำซ้อน 100% (Zero Duplication): ผ่านการตรวจเทียบข้อสอบทั้ง 1,350 ข้อ ไม่พบข้อสอบซ้ำทั้งในระดับคำถามและชุดข้อมูล',
            'บันทึกลงฐานข้อมูล Supabase สำเร็จ: นำเข้าผ่าน Supabase CLI linked database ครบทั้ง 450 ข้อ และผ่านการทดสอบ pnpm build ไร้ข้อผิดพลาด',
        ],
    },
    {
        version: 'v1.229.108 (ระบบจัดการข้อสอบ: แยกคลังข้อสอบตามรายวิชาเด็ดขาด พร้อมแถบเลือกวิชา Live Count และระบบล็อกวิชาออกข้อสอบ)',
        date: '29 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'แยกคลังข้อสอบตามรายวิชาเด็ดขาด (Subject-Centric Isolation): เปลี่ยนค่าเริ่มต้นจากแสดงรวมทุกวิชา เป็นการเจาะจงรายวิชา (เริ่มต้นที่คณิตศาสตร์) ป้องกันข้อสอบ 900 ข้อปะปนกัน',
            'Subject Navigation Hub & Active Hero: แถบเลือกกลุ่มสาระ 10 วิชา พร้อมไอคอนและตัวนับจำนวนข้อสอบสด (Live Counter) เชื่อมโยงระดับชั้น และแบนเนอร์สรุปสาระวิชาพร้อมชิปหัวข้อแนะนำ (Suggested Topics)',
            'ระบบล็อกวิชาเป้าหมายในการออกชุดข้อสอบ (Target Subject Lock): เพิ่มตัวเลือกกลุ่มสาระวิชาเป้าหมายในตะกร้าข้อสอบ พร้อมระบบตรวจจับข้อสอบปนวิชา (Cross-Subject Validation Alert) และปุ่ม "เก็บเฉพาะวิชาหลัก" ใน 1 คลิก',
            'จำกัดขอบเขตการสุ่ม (Subject-Scoped Random Picker & Auto-Fill): ปุ่มสุ่มเลือกข้อสอบ 10/20/30 ข้อ และปุ่มสุ่มเติมให้ครบตามเป้าหมาย จะดึงเฉพาะข้อสอบในวิชาและชั้นปีที่ระบุเท่านั้น',
            'ตัวกรองรายวิชาในแท็บชุดข้อสอบ (Subject Filter in Exam Sets): ครูสามารถเลือกดูชุดข้อสอบแยกตามรายวิชาได้อย่างสะดวกรวดเร็ว',
        ],
    },
    {
        version: 'v1.229.107 (ปรับโฉม thai-idiom-hub เป็น "คลังสำนวนไทยอัจฉริยะ ป.4–6" — 5 โหมดการเรียนรู้ + ภาพประกอบจริง + โหมดฉายห้องเรียน)',
        date: '28 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            '5 โหมดการเรียนรู้: Visual Decoder (ถอดรหัสความหมายตรง↔เชิงอุปมา), Scenario Quiz (สถานการณ์จริง MCQ + คำอธิบาย), Mystery Grid Reveal + Word Chain Builder, Smart Catalog (ค้นหา+กรอง 4 หมวด), Worksheet Prep Lab (3 ขั้นตอนฝึกคิด → เผยคำตอบ เชื่อมใบงาน A4)',
            '24 สำนวน ป.4–6 ครบทุก field: ความหมายตรง, ความหมายเชิงอุปมา, คติสอนใจ, เรื่องเล่าบริบท, ประโยคตัวอย่าง, เบาะแส 4 ข้อ, ชิ้นส่วน Word Chain, โจทย์ Scenario Quiz',
            'ภาพประกอบ: 6 ภาพจิบิ AI-generated WebP (800×600) + 18 SVG การศึกษาสำหรับ 24 สำนวน ในโฟลเดอร์ images/',
            'โหมดฉายห้องเรียน (Classroom Presentation Mode): ขนาดฟอนต์ขยาย CSS var --font-scale, เผยทีละขั้น, keyboard shortcuts ←→ นำทาง, Space TTS, F fullscreen, 1–5 เปลี่ยนโหมด',
            'ผ่าน verify:media ✅ · verify:game ทุก check · verify:worksheet 18/18 · pnpm build · Playwright 360/768/1280 ทุก viewport',
        ],
    },
    {
        version: 'v1.229.106 (ยกระดับสื่อการสอนคณิตศาสตร์ "สมการอย่างง่าย" simple-equation-media.html จัดเต็ม 5 โหมดรูปธรรมสู่นามธรรม)',
        date: '28 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ตาชั่งสมดุลฟิสิกส์จำลอง (Interactive Balance Scale): พัฒนาคานตาชั่งจำลองเอียงจริงตามน้ำหนัก พร้อมจานชั่งรักษาระนาบแนวนอน กล่องปริศนา x และลูกตุ้มน้ำหนัก สอนกฎเหล็ก "ทำอะไรต้องทำทั้งสองข้างพร้อมกัน"',
            'บาร์โมเดลเปรียบเทียบ (Singapore Math Bar Model): แสดงแถบสัดส่วนส่วนรวม-ส่วนย่อย และแถบแบ่งเท่ากัน เพื่อให้เด็กเห็นมิติความสัมพันธ์ก่อนแก้สมการ',
            'นิทานสถานการณ์ในชีวิตจริง (Real-World Stories): ถ่ายทอด 4 สถานการณ์ซื้อของ ออมเงิน แจกลูกกวาด แบ่งพิซซ่า พร้อมประโยคสัญลักษณ์และระบบอ่านออกเสียงบรรยาย (TTS)',
            'แก้สมการทีละก้าวพร้อมตรวจคำตอบ (Step-by-Step Solver): ระบบถามตอบ Guided Interactivity แนะนำวิธีกำจัดทีละชั้น พร้อมการแทนค่ากลับเพื่อตรวจคำตอบเสมอ',
            'สนามทดลองอิสระ (Sandbox Playground): เครื่องมือสำหรับครูใช้ฉายจอโปรเจกเตอร์หน้าห้องเรียน สามารถปรับค่าสมการ ax + b = c และแสดงผลโมเดลสดทันที',
        ],
    },
    {
        version: 'v1.229.105 (ปรับปรุงความถูกต้องของระบบตรวจคะแนนสอบออนไลน์, กระดาษคำตอบ OMR พร้อมรหัสเลขที่, และเลย์เอาต์พิมพ์ข้อสอบ 2 คอลัมน์)',
        date: '28 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'แก้บักการตรวจคะแนนสอบออนไลน์ (Scoring Bugfix): ปรับการเปรียบเทียบคำตอบจาก ans === correctAns เป็น Number(ans) === Number(correctAns) รองรับข้อ ก. (index 0) และชนิดข้อมูลตัวเลข/ข้อความในฐานข้อมูลได้อย่างถูกต้อง 100%',
            'แก้บัก Side-effect นับเวลาถอยหลัง (Timer Countdown): ปรับแยก useEffect ตรวจจับเวลาหมดแทนการเรียกส่งข้อสอบอัตโนมัติใน setState updater callback',
            'กระดาษคำตอบ OMR พร้อมช่องฝนเลขที่ 2 หลัก (OMR Student Number Bubbles): เพิ่มตารางฝนเลขที่ (หลักสิบ 0-4 และหลักหน่วย 0-9) บนกระดาษคำตอบ OMR และปรับ AI Vision prompt ในการตรวจจับเลขที่อัตโนมัติ',
            'แก้ปัญหากริดกระดาษคำตอบตอนพิมพ์ (Printable OMR Grid): ปรับใช้ Static Column Mapping และ Inline Styles แทน Dynamic Tailwind Class ป้องกันกริดยุบตอนสั่งพิมพ์กระดาษ',
            'เลย์เอาต์พิมพ์ข้อสอบ A4 แบบ 2 คอลัมน์ (2-Column Compact Exam Paper): ออกแบบเลย์เอาต์การพิมพ์ 2 คอลัมน์สำหรับพิมพ์ข้อสอบ 20-25 ข้อ ให้พอดีกับกระดาษ A4 หน้า-หลัง 2 หน้า ช่วยประหยัดกระดาษ',
            'ยกระดับความปลอดภัย (Security Clean-up): ลบ Hardcoded Fallback API Key ทั้งหมดออกจากระบบตรวจ OMR และระบบสร้างข้อสอบด้วย AI พร้อมแจ้งเตือนหากไม่มี API Key',
        ],
    },
    {
        version: 'v1.229.104 (ระบบกำหนดเป้าหมายจำนวนข้อในชุดข้อสอบ สุ่มเติมข้อสอบอัตโนมัติ และระบบแก้ไข/เพิ่มข้อสอบเข้าชุดเดิม — ป้องกันข้อสอบไม่ครบจำนวน)',
        date: '28 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ระบบกำหนดเป้าหมายจำนวนข้อใน 1 ชุด (Target Question Count): ครูสามารถเลือกจำนวนข้อเป้าหมาย 10, 20 (แนะนำ), 30 ข้อ หรือระบุตัวเลขเอง (Custom 1-100 ข้อ) พร้อมแถบความคืบหน้า (Progress Bar) และตัวนับสถานะแบบ Real-time',
            'ระบบสุ่มเติมข้อสอบให้ครบตามเป้าหมาย (Smart Auto-Fill Remaining): เพิ่มปุ่ม "สุ่มเติมให้ครบ [X] ข้อ" ช่วยคงข้อสอบเดิมที่ครูเลือกไว้ และสุ่มเฉพาะข้อสอบที่ยังขาดมาเติมจนเต็มจำนวนเป้าหมายอย่างแม่นยำ',
            'ระบบแก้ไขและเพิ่มข้อสอบเข้าชุดเดิม (In-Place Exam Set Editing): เพิ่มปุ่ม "แก้ไข / เพิ่มข้อ" บนการ์ดชุดข้อสอบเดิมในแท็บ 2 ดึงข้อสอบเดิมเข้าสู่ตะกร้าเพื่อเลือกข้อสอบเพิ่มหรือสุ่มเติมต่อได้ทันที และอัปเดตชุดเดิมโดยไม่สร้างชุดใหม่ซ้ำ',
            'ระบบความปลอดภัยและการแจ้งเตือน (Safety Guards & Warning Badges): แสดงป้ายเตือนชุดข้อสอบที่มีจำนวนข้อน้อยผิดปกติ (< 5 ข้อ), หน้าต่างยืนยันก่อนบันทึกหากยังไม่ครบตามเป้าหมาย พร้อมปุ่มสุ่มเติมอัตโนมัติ, และปุ่มลบชุดข้อสอบพร้อมกล่องข้อความยืนยัน',
        ],
    },
    {
        version: 'v1.229.103 (ขยายคลังข้อสอบ ป.4 จาก 540 เป็น 900 ข้อ — วิชาละ 100 ข้อ ครอบคลุมตัวชี้วัด สพฐ. รอบ 2-3 ปรับสมดุลระดับความยาก)',
        date: '28 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ขยายคลังข้อสอบ ป.4 จาก 60 เป็น 100 ข้อต่อวิชา (Expanded Grade 4 Question Bank — 900 Total): เพิ่มข้อสอบปรนัย 4 ตัวเลือกอีก 360 ข้อ (40 ข้อ × 9 วิชา) ครอบคลุมตัวชี้วัด สพฐ. รอบ 2-3 พร้อมคำอธิบายเฉลยทุกข้อ ตรวจสอบไม่ซ้ำกับคลังเดิมทั้ง question_text และเนื้อหา (Migration 543)',
            'ปรับสมดุลระดับความยาก (Rebalanced Difficulty Distribution): ข้อสอบใหม่เน้นระดับปานกลางและยากเพิ่มขึ้น โดยเฉพาะวิชาที่มีข้อง่ายสูง (สุขศึกษา ศิลปะ การงานอาชีพ) ให้ได้สัดส่วนที่เหมาะสมกับการวัดผลจริง',
            'ข้อสอบคุณภาพไม่กำกวม (Quality-Assured Non-Ambiguous Questions): ทุกข้อผ่านเกณฑ์ — คำถามชัดเจน คำตอบถูกเพียง 1 ข้อ ตัวเลือกผิดมีเหตุผล ไม่ใช้คำปฏิเสธซ้อน ภาษาเหมาะสมเด็ก ป.4',
        ],
    },
    {
        version: 'v1.229.102 (คลังข้อสอบ ป.4 มาตรฐานตัวชี้วัด สพฐ. 9 กลุ่มสาระ 540 ข้อ พร้อมระบบจัดชุดข้อสอบอัจฉริยะ — กรองตัวชี้วัด สุ่มเลือกข้อ และตรวจทานข้อสอบก่อนบันทึก)',
        date: '28 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'คลังข้อสอบ ป.4 มาตรฐาน สพฐ. ครบ 9 วิชา 540 ข้อ (Grade 4 Curriculum Question Bank): นำเข้าข้อสอบปรนัย 4 ตัวเลือกพร้อมเฉลยและคำอธิบายละเอียด ครอบคลุม 9 วิชา (ภาษาไทย, คณิตศาสตร์, วิทยาศาสตร์, สังคมศึกษา, ประวัติศาสตร์, ภาษาอังกฤษ, สุขศึกษา, ศิลปะ, การงานอาชีพ) วิชาละ 60 ข้อ รวม 540 ข้อ ระบุรหัสและชื่อตัวชี้วัด สพฐ. ใน topic ทุกข้อ (Migration 542)',
            'ชุดข้อสอบมาตรฐาน ป.4 พร้อมรหัส PIN 9 วิชา (Pre-configured Exam Sets): จัดสร้างชุดข้อสอบมาตรฐานวิชาละ 20 ข้อ รวม 9 ชุดข้อสอบ พร้อมรหัส PIN เฉพาะวิชา (THAI401, MATH401, SCI401, SOC401, HIST401, ENG401, HEA401, ART401, CAR401) ใช้งานสอบออนไลน์และจัดพิมพ์ A4/OMR ได้ทันที',
            'ระบบกรองตามตัวชี้วัดและสาระการเรียนรู้ (Curriculum Indicator & Topic Filter): เพิ่ม Dropdown กรองข้อสอบเฉพาะตัวชี้วัด สพฐ. ในหน้าจัดการข้อสอบครู ช่วยให้ครูสามารถค้นหาข้อสอบในบทเรียนที่ต้องการได้อย่างรวดเร็วและแม่นยำ',
            'แถบเครื่องมือจัดชุดข้อสอบอัจฉริยะ (Smart Selection & Random Picker Toolbar): เพิ่มปุ่มเลือกข้อสอบทั้งหมดในหน้านี้ (Select All), ยกเลิกการเลือก (Deselect All), และปุ่มสุ่มเลือกข้อสอบ 10 ข้อ, 20 ข้อ (แนะนำ), 30 ข้อ พร้อมตั้งชื่อชุดข้อสอบให้อัตโนมัติ',
            'การแสดงสถิติระดับความยากและหน้าต่างตรวจทานข้อสอบ (Difficulty Breakdown & Cart Review Dialog): แสดงสัดส่วนข้อสอบ ง่าย / ปานกลาง / ยาก ในตะกร้าจัดชุดข้อสอบ พร้อมหน้าต่าง Dialog ให้ครูตรวจทานโจทย์ ตัวเลือก เฉลย และคำอธิบายข้อสอบทุกข้อก่อนบันทึกเป็นชุดข้อสอบจริง',
        ],
    },
    {
        version: 'v1.229.101 (ระบบจัดการข้อสอบบูรณาการโรงเรียนบ้านคำไผ่ — เชื่อมต่อคลังข้อสอบ ฐานข้อมูลนักเรียนจริง ระบบสอบออนไลน์ พิมพ์ A4/OMR และตรวจกระดาษคำตอบด้วยกล้องมือถือครู)',
        date: '28 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'การบูรณาการระบบจัดการข้อสอบ (Native Exam System): บูรณาการระบบข้อสอบและคลังข้อสอบเข้าสู่เว็บบ้านคำไผ่ พื้นที่ครูณัฐพงษ์ (/h/nattapong), ทางลัด /nattapong, และ Teacher Portal (/teacher/exam) อย่างสมบูรณ์แบบ',
            'การเชื่อมโยงฐานข้อมูลนักเรียนจริง (Real Student Roster & PersonAvatar): ดึงรายชื่อนักเรียนจริงทุกระดับชั้น (ป.1 - ป.6) จากตาราง students พร้อมภาพประจำตัว PersonAvatar สำหรับการยืนยันตัวตนในห้องสอบออนไลน์และการจับคู่เลขที่อัตโนมัติในการตรวจกระดาษคำตอบ',
            'ระบบสอบออนไลน์สำหรับนักเรียน (Online Exam Runner): พัฒนาหน้าสอบออนไลน์ /exam และ /exam/:examSetId รองรับรหัสสอบ PIN, นาฬิกาจับเวลาถอยหลังแบบ Sticky, ตรวจสอบความครบถ้วนก่อนส่ง, และแสดงผลคะแนนทันที',
            'การจัดพิมพ์ข้อสอบ A4 และกระดาษคำตอบ OMR (Printable Classroom Assessments): รองรับการพิมพ์ข้อสอบกระดาษ A4 หัวกระดาษทางการของโรงเรียนบ้านคำไผ่ และกระดาษคำตอบ OMR มาตรฐานพร้อม Fiducial Corner Markers 4 มุมสำหรับการตรวจจับของกล้อง',
            'การตรวจข้อสอบกระดาษด้วยกล้องมือถือครู (Mobile Camera OMR Scanner): พัฒนาระบบสแกนกระดาษคำตอบผ่านกล้องหลังของมือถือครู ร่วมกับ AI Vision (Google Gemini) วิเคราะห์รอยฝน แปลงคะแนน และบันทึกลงฐานข้อมูล exam_submissions แบบ Real-time',
            'โครงสร้างฐานข้อมูลและ RLS (Migration 541 & Service Layer): สร้างตาราง exam_questions, exam_sets, และ exam_submissions พร้อม RLS Policies และ examService ตามมาตรฐานความปลอดภัยสูงสุด',
        ],
    },
    {
        version: 'v1.229.100 (วิดเจ็ตธนาคารความดี Top 5 บนหน้าแรก — เชื่อมโยงทำเนียบฮีโร่ สถิติความดีสะสมรวม และการนำทางระบบธนาคารทั้ง 3 แห่งสมบูรณ์แบบ)',
        date: '25 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'วิดเจ็ตหน้าแรกธนาคารความดี (Virtue Bank Top 5 Widget): พัฒนาคอมโพเนนต์ VirtueBankWidget ใน HomeRightSidebar สำหรับแสดง 5 อันดับแรกของนักเรียนที่มีคะแนนความดีสะสมสูงสุดประจำปีการศึกษา พร้อมสรุปยอดคะแนนสะสมรวมและครั้งบันทึกความดีรวมในสไตล์เดียวกับธนาคารขยะและธนาคารพอเพียง',
            'การแสดงผลเกียรติยศคู่ (Dual-Metric Display): แสดงเหรียญเกียรติยศ 🥇🥈🥉4️⃣5️⃣ พร้อมภาพประจำตัวนักเรียน PersonAvatar, ชั้นเรียน, จำนวนครั้งที่ทำความดี, คะแนนสะสมเกียรติยศ (+total_xp) และคะแนนพร้อมแลก (available_points) ชัดเจนโปร่งใส',
            'การผสานระบบเลย์เอาต์หน้าแรก (Homepage Layout & Palette Integration): ลงทะเบียนบล็อก virtue_bank ใน BlockPalette (RIGHT_BLOCKS), จัดทำระบบพรีวิวเสมือนจริงใน HomepagePreview, ปรับปรุง school_settings ทั้งเดสก์ท็อปและมือถือให้จัดวางเรียงต่อจากธนาคารพอเพียงอย่างสวยงาม',
            'การเชื่อมโยงระบบนำทางครบวงจร (Unified Navigation Ecosystem): เพิ่มเมนู "ธนาคารความดี" สู่หอเกียรติยศ (/hall-of-fame) ใน Navbar, HomeLeftSidebar, ปุ่มทางลัดบนการ์ดค้นหาของหน้านักเรียน (/virtue-bank) และปุ่มดูหอเกียรติยศทั้งหมดท้ายการ์ดวิดเจ็ต',
        ],
    },
    {
        version: 'v1.229.99 (สถาปัตยกรรมคะแนนความดีคู่ — คะแนนสะสมเกียรติยศสำหรับอันดับฮีโร่ และคะแนนพร้อมแลกสำหรับธนาคารขยะ โดยการแลกของรางวัลจะไม่ลดคะแนนสะสมหรืออันดับในหอเกียรติยศ)',
        date: '25 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'สถาปัตยกรรมคะแนนความดีแบบ 2 มิติ (Dual-Metric Virtue Architecture): แยกชัดเจนระหว่าง "คะแนนความดีสะสมเกียรติยศ" (Total Honor Score = คะแนนความดีบวกทั้งหมด หักคะแนนพฤติกรรมเสื่อมเสีย) สำหรับใช้ตัดสินอันดับและเลเวลฮีโร่ กับ "คะแนนความดีพร้อมแลก" (Net Spendable Balance = คะแนนสะสม หักรายการแลกของรางวัล) สำหรับใช้แลกของรางวัลในธนาคารขยะ',
            'การรักษาเกียรติยศและอันดับฮีโร่ (Zero-Penalized Reward Redemption): การนำคะแนนความดีไปแลกของรางวัลจะหักเฉพาะคะแนนพร้อมแลกเท่านั้น โดยไม่ลดคะแนนสะสมเกียรติยศ และไม่ส่งผลให้นักเรียนตกอันดับในทำเนียบฮีโร่ (Hall of Fame) และหน้าแรกของโรงเรียนอย่างเด็ดขาด',
            'การแสดงผลคู่แบบสร้างความมั่นใจ (Reassuring Dual-Metric UX): ปรับปรุงหน้าแรก (HomeMainContent), หอเกียรติยศ (HallOfFame), หน้าร้านค้าแลกรางวัล (RewardsCatalog), หน้าต่างส่งคำขอแลก (RewardClaimDialog) และหน้าต่างแลกรางวัลแอดมิน (AdminDirectRedeemDialog) ให้แสดงคู่คะแนนสะสม (🌟 สีทอง) และคะแนนพร้อมแลก (🎁 สีเขียว) พร้อมแถบข้อความสร้างความมั่นใจแก่นักเรียนและผู้ปกครอง',
            'การอัปเกรดฐานข้อมูลและ RPC ประสิทธิภาพสูง (Migration 540 & Database Layer): อัปเกรด RPC get_top_heroes ให้คืนค่า available_points ควบคู่กับ total_xp โดยไม่หักคะแนนจากการแลกรางวัล, ปรับปรุง lookup_student_balance ให้ส่งคืน virtue_points_earned, virtue_points_spent และ virtue_points_available อย่างแม่นยำ พร้อมอัปเดต conduct_scores หมวดหมู่ reward ให้อยู่ภายใต้ Foreign Key reward_claim_id',
        ],
    },
    {
        version: 'v1.229.98 (ระบบคะแนนความดีและธนาคารขยะสัมพันธ์กัน — ปรับปรุงสมุดบัญชีคะแนนความดีแบบรวมศูนย์ หักคะแนนความดีจากการแลกรางวัลอัตโนมัติ และแก้ไขอันดับหน้าแรกตามคะแนนสุทธิจริง)',
        date: '25 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'การเชื่อมโยงระบบตัดคะแนนความดีอัตโนมัติ (Unified Conduct Ledger): เพิ่ม foreign key reward_claim_id ใน conduct_scores และปรับปรุงฟังก์ชัน approve_reward_claim / reject_reward_claim ให้บันทึกและยกเลิกรายการหักคะแนนความดีโดยอัตโนมัติเมื่ออนุมัติหรือปฏิเสธคำขอแลกรางวัล',
            'ระบบแลกรางวัลและอนุมัติทันทีสำหรับครูและแอดมิน (Admin Direct Redeem Dialog): เพิ่ม RPC admin_claim_and_approve_reward และหน้าต่าง AdminDirectRedeemDialog ในหน้าจัดการธนาคารขยะ ให้ครูสามารถเลือกรหัสนักเรียน ตรวจสอบยอดคะแนนความดีคงเหลือจริง เลือกลดสต็อกของรางวัล และตัดแต้มอนุมัติมอบของรางวัลได้ทันทีในขั้นตอนเดียว',
            'การจัดอันดับหน้าแรกและทำเนียบความดีตามคะแนนสุทธิ (Net Score Leaderboard): ปรับปรุง get_top_heroes RPC และ HomeMainContent / HallOfFame ให้คำนวณจากคะแนนสุทธิ (บวก ลบ หัก) ประจำปีการศึกษาปัจจุบัน และคัดกรองเฉพาะผู้ที่มีคะแนนสุทธิมากกว่า 0 เท่านั้น ป้องกันนักเรียนที่มีคะแนนติดลบขึ้นติดอันดับ Top 10 ฮีโร่ความดี',
            'การตรวจสอบและสะสางข้อมูลย้อนหลัง (Data Audit & Reconciliation): สะสางรายการหักคะแนนความดีซ้ำซ้อนใน conduct_scores ของนักเรียนที่เคยอนุมัติการแลกรางวัล และปรับปรุง lookup_student_balance ให้นับคะแนนความดีที่ใช้เฉพาะคำขอที่ pending เพื่อป้องกันการหักคะแนนซ้ำ',
        ],
    },
    {
        version: 'v1.229.97 (ระบบจัดการของรางวัลหลังบ้าน — ปรับปรุงรูปภาพเต็มช่องสี่เหลี่ยมจัตุรัส 1:1 คมชัด โหลดเร็ว ฟอร์มแก้ไขแบบ Modal Dialog และระบบปรับสต็อกรวดเร็วในตำแหน่งเดิม)',
        date: '25 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'การแสดงผลรูปภาพเต็มช่องสี่เหลี่ยมจัตุรัส (1:1 Full-Bleed & Edge CDN WebP): ปรับสัดส่วนรูปภาพการ์ดใน RewardsManagement จาก 16:9 เป็น 1:1 aspect-square เต็มช่องพอดี สอดคล้องกับหน้าแลกของรางวัลของนักเรียน พร้อมเชื่อมต่อ OptimizedImage ดึงภาพ 400x400 WebP คุณภาพสูง (~30KB) โหลดฉับไว คมชัด ไม่แตก ไม่ยืดบิด',
            'การแก้ไขข้อมูลแบบไม่เลื่อนจอ (In-Place Modal Dialog): ปรับปรุงฟอร์มสร้างและแก้ไขรางวัลจากการแทรกด้านบนหน้า เข้าสู่ Dialog Modal กึ่งกลางหน้าจอ ผู้ใช้สามารถแก้ไขข้อมูลและบันทึกได้ทันที โดยที่ตำแหน่งการเลื่อนหน้าจอ (Scroll Position) คงอยู่ที่การ์ดเดิม 100%',
            'ระบบปรับจำนวนสต็อกรวดเร็วบนการ์ด (In-Place Quick Stock Stepper): พัฒนาคอมโพเนนต์ StockQuickEditor ให้ทั้งแอดมินและครูเจ้าของรางวัลสามารถปรับจำนวนสต็อกได้โดยตรงที่การ์ด พร้อมปุ่ม Stepper เพิ่ม/ลด (-5, -1, +1, +5) และบันทึกตรงจุดนั้นทันทีโดยไม่ต้องเปิดฟอร์มใหญ่',
        ],
    },
    {
        version: 'v1.229.96 (ระบบแลกของรางวัลธนาคารขยะ — ปรับปรุงประสิทธิภาพการโหลดรูปภาพความเร็วสูง Edge CDN WebP 60 FPS ป้องกันอาการกระตุกและลดขนาดไฟล์ 99.7%)',
        date: '25 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'การแปลงรูปภาพผ่าน Edge CDN (Supabase Image Transformation): พัฒนายูทิลิตี้ getOptimizedImageUrl แปลงรูปภาพของรางวัลจากกล้องสมาร์ทโฟนขนาด 12-13MB เหลือเพียง ~30KB WebP แบบออนเดอะฟลาย ลดทราฟฟิกหน้าแลกของรางวัล (/waste-bank/rewards) จาก 80MB+ เหลือต่ำกว่า 1MB พร้อมแคช Cloudflare Edge ส่งข้อมูลระดับ 10-20ms',
            'คอมโพเนนต์แสดงผลรูปภาพความเร็วสูง (OptimizedImage Component): ออกแบบคอมโพเนนต์รูปภาพเฉพาะทาง รองรับ Shimmer Skeleton ระหว่างดาวน์โหลด, การแสดงผลแบบ Smooth Fade-in 300ms, การถอดรหัสแบบ Off-Thread (decoding="async") ป้องกัน UI Thread Freeze และจัดลำดับ LCP (eager/high priority สำหรับ 4 รูปแรก และ lazy สำหรับรูปถัดไป)',
            'ความลื่นไหลระดับ 60 FPS ไร้อาการกระตุก (GPU Compositing & Frame-Rate Protection): เพิ่ม transform-gpu และ will-change-transform บนการ์ด RewardCard และรูปภาพ ป้องกันอาการ Frame Drops ขณะเลื่อนดูรายการของรางวัลและการซูมรูปภาพเมื่อวางเมาส์เหนือการ์ด (Hover Zoom)',
            'การย่อขนาดภาพประกอบย่อย (Avatar & Thumbnail Sizing): ปรับรูปประจำตัวครูผู้ดูแล โลโก้โรงเรียน ภาพเป้าหมายสะสม ภาพประวัติการแลก และภาพในตารางอนุมัติของรางวัล (ClaimsApproval) ให้ดึง Thumbnail ขนาดจิ๋ว 48-160px (< 4KB) ช่วยให้เปิด Modal และตารางได้ในพริบตา',
            'ระบบบีบอัดภาพฝั่งผู้ใช้ก่อนส่ง (Client-Side Pre-upload Compression): ปรับปรุง rewardsService.uploadImage ให้บีบอัดภาพถ่ายจากกล้องเป็น WebP ขนาดไม่เกิน 800x800px ในเบราว์เซอร์ก่อนส่งขึ้น Supabase Storage ป้องกันภาพดิบขนาดใหญ่เข้าสู่ระบบอย่างถาวร',
        ],
    },
    {
        version: 'v1.229.95 (ระบบธนาคารขยะ — ปรับปรุงประสิทธิภาพความลื่นไหลระดับ 60 FPS แก้ไขอาการสะดุด Jank/Stuttering แคช Signed URL ทนทาน ระบบ Optimistic Reordering และแยก Memoize)',
        date: '24 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ระบบแคช Signed URL ทนทาน (Durable Storage Cache): เพิ่ม in-memory cache ใน wasteBankShowcaseService.listPhotos พร้อมคำนวณ expiration buffer 5 นาที ช่วยลดการเรียก Supabase Storage ซ้ำซ้อนและป้องกันภาพกระพริบ/โหลดใหม่เมื่อ re-render พร้อมระบบเคลียร์แคชเฉพาะรูปเมื่อลบ',
            'การจัดเรียงรูปภาพแบบฉับไว (Optimistic Reordering): แสดงผลการสลับตำแหน่งรูปภาพทันที 0ms ใน WasteBankShowcaseManagement พร้อม Rollback คืนสถานะอัตโนมัติหากบันทึกล้มเหลว, เพิ่มตัวประสาน Flush Reorder ก่อนอัปโหลดและก่อนลบรูปภาพ ป้องกันคำสั่งจัดเรียงสูญหายหรือสถานะขัดแย้ง',
            'การแยกการเรนเดอร์และแอนิเมชัน (Render Isolation & Count-up Memoization): แยกแอนิเมชันนับตัวเลขสรุปในหน้า WasteBank เข้าสู่คอมโพเนนต์ย่อย AnimatedStatsSection ป้องกันการ re-render ซ้ำทั้งหน้า 40 ครั้ง/วินาที พร้อมเปลี่ยนรูปนักเรียนเป็น PersonAvatar ตามมาตรฐาน DESIGN.md Rule 14.13',
            'คอมโพเนนต์จำเพาะและการค้นหาไม่สะดุด (Component Memoization & Deferred Search): Memoize การ์ดและตัวเลือกนักเรียนใน QuickStudentPicker, ทำงานร่วมกับ useDeferredValue ในแท็บสรุปรายบุคคล WasteStudentSummaryTab ป้องกันอินพุตหน่วง และเพิ่ม decoding="async" / transform-gpu ในทุกจุดแสดงผล',
            'ความแม่นยำในการระบุตัวตนและการซิงก์ข้อมูล (QR Scanned Preservation & Query Invalidation Sync): ปรับปรุง WasteBankManagement ให้คงข้อมูลนักเรียนจากการสแกน QR Code แม้มีการสลับคลาสอัตโนมัติ พร้อมซิงก์ Invalidation ไปยัง public-results, rewards และ rewards-stock-drift จากการบันทึกรายการฝากขยะ, การปรับสต็อกผ่าน Popover และการอนุมัติ/ปฏิเสธคำขอรางวัล',
        ],
    },
    {
        version: 'v1.229.94 (ระบบธนาคารความดี — ระบบเสียงเอฟเฟกต์ตอบสนองทันที Zero Latency Chime และเสียงพูดสังเคราะห์ภาษาไทยสรุปคะแนนฉับไวโหมดรายคนและหลายคน)',
        date: '24 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ระบบเสียงสังเคราะห์ตอบสนองทันที (Zero Latency Chime): ใช้ Web Audio API เล่นเสียงเอฟเฟกต์ทันทีที่กดบันทึกโดยไม่ต้องรอเครือข่าย — โทนสดใสกระชับ (C5->E5->G5) สำหรับบวกคะแนน และโทนเตือนนุ่มนวล (A4->F4 sine wave) สำหรับหักคะแนน พร้อม fade down นุ่มนวลใน stopConductChime ป้องกันเสียงคลิก/ป๊อป, เคลียร์ onended ป้องกัน race condition, รองรับสถานะ interrupted บน iOS Safari และใช้ osc.onended คู่กับ safety timer มาร์จิน 1.5s ป้องกันการตัดเสียงก่อนจบ',
            'เสียงพูดสรุปภาษาไทยแบบฉับไว (Immediate Thai Speech Summary): คำนวณคะแนนสะสมล่วงหน้า (Optimistic Pre-fetch) ผ่าน conductService.getAccumulatedScoresForStudents พร้อมตัดคำนำหน้าชื่อไทย (ด.ช., ด.ญ., เด็กชาย, เด็กหญิง, นาย, นางสาว, น.ส., นาง), เลขลำดับรายชื่อ (1., 01., เลขที่), แท็กวงเล็บ, อีโมจิ และวงเล็บชั้นเรียนที่ติดมากับชื่อ (ป.1/1) ใน getFirstName รองรับค่า null/undefined ปลอดภัย 100%, ปรับแต่งประโยคไม่ให้มีช่องว่างกรณีไร้ชื่อ, และป้องกันค่า NaN ในการแปลงตัวเลขรวมถึงตัวเลขหลักล้าน',
            'เสียงพูดสรุปในโหมดหลายคน (BulkRecordTab): สรุปผลทันทีเมื่อกดบันทึกกลุ่ม ("บันทึกคะแนนความดีสำเร็จ [X] คน บวก/หักคนละ [Y] คะแนน") ด้วยประโยคภาษาไทยต่อเนื่องเป็นธรรมชาติ พร้อมตัดเสียงเก่าทันทีเมื่อบันทึกกลุ่มถัดไป และล็อกสถานะการบันทึก (Atomic Lockout) ก่อนเริ่มการทำงานใดๆ',
            'ระบบควบคุมเสียงและความปลอดภัย (Audio Guards & Safety): ยกเลิกเสียงพูดและเสียงเอฟเฟกต์ทันทีเมื่อผู้ใช้ปิดหน้าต่างยืนยันคะแนนหรือสลับแท็บ (stopConductChime + stopThaiSpeech) พร้อม Dynamic Watchdog Timer ตามความยาวข้อความ, ครอบคลุมการดักจับข้อผิดพลาดเครือข่าย (Network Error & Exception Handling) คืนค่าคะแนนสะสมและปิดหน้าต่างพร้อมแจ้งเตือนอย่างปลอดภัย, เคลียร์แคชคะแนนสะสมทันทีเมื่อเปลี่ยนปีการศึกษา, Reconcile คะแนนจริงกับฐานข้อมูลหลังบันทึก, และแสดงสไตล์สีแดงเตือน (text-destructive) บนกล่องยืนยันเมื่อเป็นรายการหักคะแนน',
        ],
    },
    {
        version: 'v1.229.93 (ระบบธนาคารความดี — ขยายหมวดหมู่พฤติกรรมครอบคลุมบริบทโรงเรียน, คลังเหตุผลสำเร็จรูปหลากหลาย และปุ่มเลือกคะแนนด่วน 1/2/5/10 โหมดรายคนและหลายคน)',
        date: '24 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ขยายหมวดหมู่พฤติกรรมความดีทั้งด้านบวก (+) และหักคะแนน (-) ครอบคลุมบริบทโรงเรียน: เพิ่มหมวด มารยาทและการพูดจา, ความเป็นผู้นำ/การทำงานเป็นทีม, สุขอนามัยและความสะอาด, วินัย/ตรงต่อเวลา, การดูแลรักษาทรัพย์สิน และการใช้อุปกรณ์สื่อสาร พร้อม Badge สีและ Emoji ชัดเจน',
            'เชื่อมโยง (Mapping) เข้ากับ 5 มิติคุณธรรมหลัก (จิตสาธารณะ, ความรับผิดชอบ, วินัย, ซื่อสัตย์, น้ำใจ) 100% ทั้งในระดับ conduct.service, Radar Chart, Hall of Fame และโปรไฟล์ฮีโร่ พร้อมระบบตัดสัญลักษณ์อีโมจิครอบคลุมทุกช่วง Unicode (Extended_Pictographic) และดึงข้อมูล alias ภาษาไทยอัตโนมัติ',
            'คลังเหตุผลสำเร็จรูป (Preset Reasons) ครบทั้ง 10 หมวดหมู่ทั้งบวกและลบ รวม 100 สถานการณ์ที่พบบ่อยในโรงเรียน เช่น การช่วยเหลือเพื่อน, ส่งงานตรงเวลา, มาสาย, ไม่ทำการบ้าน, พูดไม่สุภาพ, ทำเวรทำความสะอาด ฯลฯ คลิกแล้วลงในช่องเหตุผลทันทีและพิมพ์แก้ไขเพิ่มเติมได้',
            'ปุ่มเลือกคะแนนด่วน (Quick Score Buttons): เพิ่มปุ่มด่วน [1, 2, 5, 10 คะแนน] พร้อมไฮไลต์สถานะคะแนนที่เลือก ควบคู่กับปุ่ม +/- และช่องพิมพ์ตัวเลขอิสระ (1-100) ทั้งในแท็บทีละคน (RecordTab) และแท็บหลายคน (BulkRecordTab)',
            'ความเข้ากันได้ย้อนหลัง 100% (Backward Compatibility) และความเสถียรระดับสูง: ประวัติเดิมทั้งหมดใน conduct_scores แสดงผลถูกต้อง Badge สีไม่สูญหาย, รองรับการบันทึกกลุ่มแบบแบ่งชิ้น (Batch Chunking 50 รายการ) พร้อมระบบ Retry อัตโนมัติเมื่อเน็ตกระตุก, ระบบป้องกันบันทึกซ้ำ (Double-submit Guard & Promise.all Concurrency) พร้อม try-finally Lockout ในทั้งสองแท็บ, หยุดเสียงสังเคราะห์ทันที (stopThaiSpeech) เมื่อปิดกล่องยืนยัน, การจัดอันดับแบบ Stable Tie-breaking และเพิ่มคลัง alias บริบทโรงเรียน (มาสาย, ขาดเรียน, การบ้าน, ทุจริต, ทะเลาะวิวาท) ครบถ้วน',
        ],
    },
    {
        version: 'v1.229.92 (ภาษาอังกฤษ — ยกระดับ Phonics Reading Studio v2.1: โหมดซ่อนคำสำหรับฝึกทายคำในห้องเรียน, ถอดเสียงเทียบพยัญชนะ-สระไทย 4 สี, ขยายคลังคำศัพท์ 170 คำพร้อมภาพ WebP แท้ และลบ IPA 100%)',
        date: '23 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'Word Reveal & Classroom Quiz Mode: เพิ่มปุ่มสลับซ่อนคำ (👁️ ซ่อนคำ / 👁️🗨️ แสดงคำ) บนแถบเครื่องมือ พร้อมคีย์ลัด Smartboard กด H, กล่อง placeholder ❓ แตะเพื่อเฉลย และระบบซ่อนคำในโหมดคลังคำศัพท์ Gallery',
            'Complete IPA Removal: ลบสัญลักษณ์สัทอักษร IPA (/.../) ออกจากระบบและชุดข้อมูลคำศัพท์ 100% อย่างหมดจด (0 occurrences)',
            'Thai Phonetic Mapping & Legend: เพิ่มระบบถอดเสียงตัวอักษรภาษาอังกฤษเทียบเคียงพยัญชนะ/สระไทย 4 รหัสสี (🔵 consonant, 🟡 vowel, 🟢 syllable/cluster, ⚪ silent letter) พร้อม 4-dot legend คำอธิบายสัญลักษณ์',
            'Expanded Vocabulary to 170 Words: ขยายคลังคำศัพท์โฟนิกส์ครอบคลุมทั้ง 10 หมวดรวม 170 คำ พร้อมภาพประกอบแท้ .webp จาก vocab-hub-assets/ ครบทุกคำ',
            'Classroom-First & Accessibility: ปรับปรุงเป้าหมายสัมผัสขนาด ≥ 44×44 px ตามมาตรฐาน WCAG AAA, ไร้ปัญหาข้อความล้น (Zero Horizontal Overflow) บนวิวพอร์ต 360×800 และ 1280×720',
        ],
    },
    {
        version: 'v1.229.91 (อัปเกรดภาพปกเกมการศึกษา 10 รายการ สู่ระดับสตูดิโอ 16:9)',
        date: '21 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับภาพปก 10 เกมการศึกษาบน Educational Hub สู่มาตรฐาน 16:9 ขนาด 1280×720 px แบบ Full-bleed',
            'ใช้สไตล์ Cute Cartoon Clean Line Art ลายเส้นสะอาดตา สีสันสดใส อบอุ่น สมวัย K-6',
            'จัดวางองค์ประกอบและชื่อเกมสองภาษา (ไทย-อังกฤษ) กึ่งกลาง Safe Zone 60% อย่างเคร่งครัด',
            'กำจัดตัวอักษรขยะและฟอนต์เพี้ยน (Mojibake) ออก 100%',
            'แก้ไขข้อบกพร่องภาพขาดหาย (404 Broken Image) ของเกม animal-feast พร้อมสร้างไดเรกทอรีและภาพปกใหม่',
            'ซิงค์ข้อมูล thumbnail_url ใน educational_hub_items ผ่าน Migration 538',
        ],
    },
    {
        version: 'v1.229.90 (ภาษาอังกฤษ — ยกเครื่องภาพประกอบ Classroom Action & TPR Commands Studio: ตัวละครเด็กนักเรียนจิบิเอกภาพ 100% ครบ 26 ท่าทาง)',
        date: '21 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกเครื่องชุดภาพประกอบคำสั่ง TPR ทั้ง 26 ท่าทางใน Classroom Action Studio (public/games/english/tpr-actions/*.webp) ให้เป็นตัวละครเด็กนักเรียนประถมสไตล์จิบิ (Cute Chibi Anime Thai Student) ในชุดนักเรียนเดียวกัน 100%',
            'ตัดปัญหาภาพไม่ตรงบริบท: ยกเลิกการใช้รูปลูกศรทิศทางเดี่ยวๆ (Sit down, Turn left/right, Put up/down) และรูปอวัยวะเดี่ยวๆ (Squat, Kneel, Close eye, Touch head/ears)',
            'ทุกภาพสื่อความหมายการเคลื่อนไหวจริงชัดเจน: ลุกยืนจากเก้าอี้, นั่งเก้าอี้, เดิน, กระโดด, ย่อตัว, คุกเข่า, วิ่ง, หมุนตัว, ปิดตาซ้าย/ขวา, แตะศีรษะ/หู, ปรบมือ, หัวเราะ, ร้องไห้, ร้องไชโย, กระซิบ, ตกใจ, หาวนอน',
            'อัปเดต COMMANDS data ใน public/games/english/classroom-action-media.html เชื่อมโยงชุดภาพใหม่ครบทั้ง 4 โหมดกิจกรรมบน Smartboard',
            'ผ่านการตรวจสอบ 100% ด้วย Playwright verify-classroom-action-studio.mjs บนวิวพอร์ต 360x800 และ 1280x720 และผ่าน Challenger Stress Test 6 Suites (80 transitions, 120 Simon says rounds, zero overflow)',
        ],
    },
    {
        version: 'v1.229.89 (ภาษาอังกฤษ — พัฒนา Classroom Action & TPR Commands Studio, ใบงานคู่สื่อ A4 48 ข้อ, ปกใหม่ 16:9 1280x720 และลงทะเบียน Supabase Hub)',
        date: '18 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'พัฒนาสื่อการสอนอินเทอร์แอ็กทีฟภาษาอังกฤษ TPR Commands Studio (public/games/english/classroom-action-media.html) 4 โหมดกิจกรรมบน Smartboard (Blind Reveal, Simon Says Challenge, Speed Randomizer, Command Builder) ครอบคลุม 24+ ท่าทาง 4 หมวดหมู่',
            'พัฒนาใบงานคู่สื่อการสอนพิมพ์ A4 (public/games/english/classroom-action-worksheet.html) สถาปัตยกรรม worksheet-topic.js คลังโจทย์ 48 ข้อ 4 หมวดหมู่ พร้อมเฉลยครู Zero-shift ผ่านเกณฑ์ verify-worksheet 18/18 checks',
            'สร้างภาพปกมาตรฐาน 16:9 สไตล์จิบิเพื่อการศึกษา (public/games/english/classroom-action-media-cover.png 1280x720) ตัวละครเด็กเคลื่อนไหวท่าทาง Stand up, Turn around, Jump ปลอดความรุนแรง จัดวางใน Safe Zone 60%',
            'รัน Migration 537 บน Supabase ลงทะเบียน educational_hub_items ทั้งสื่อการสอนและใบงานคู่สื่อ พร้อมบันทึก game_docs ครบ 10 ฟีเจอร์เวอร์ชัน v1.229.89',
            'รองรับระบบเสียงพูดสังเคราะห์สองสำเนียง (Web Speech API US/UK และไทย) พร้อมคีย์ลัด Smartboard ครบครัน (1-4, Space, Enter/R, Arrows, F)',
        ],
    },
    {
        version: 'v1.229.88 (ภาษาอังกฤษ — ยกระดับ Grammar & Vocab Studio: ภาพประกอบประโยคละเอียด, นิทานภาพต่อเนื่อง 4 ฉาก Sequential Storyboard, เครื่องเล่น Auto-Play และ Syntax Inspector)',
        date: '18 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับสื่อการสอนไวยากรณ์ภาษาอังกฤษ (public/games/english/grammar-vocab-media.html) สู่ระบบ Interactive Learning Studio 5 โหมดเต็มรูปแบบสำหรับนักเรียนชั้น ป.4–ป.5',
            'บูรณาการภาพประกอบเพื่อการศึกษาคุณภาพสูง (WebP Educational Illustrations): จับคู่ภาพสถานการณ์จริงกับทุกประโยคตัวอย่างของ 6 กฎไวยากรณ์หลัก (Verb to Be, Articles, Pronouns, Demonstratives, Prepositions, Helping Verbs)',
            'พัฒนาระบบนิทานภาพต่อเนื่อง (Sequential Storyboard): 3 เรื่องราวต่อเนื่อง 4 ฉาก (วันเรียนแสนสุขของเคน, การผจญภัยของลูกสุนัขแสนซน, ทัศนศึกษาซาฟารีที่สวนสัตว์) พร้อมฟิล์มสตริปลำดับเหตุการณ์',
            'ติดตั้งเครื่องเล่นนิทานอัตโนมัติ (Auto-Play Story Theater): บรรยายเสียงต่อเนื่องฉากต่อฉากสองสำเนียง (US/UK) พร้อมระบบนับถอยหลังฝึกพูดตาม (Classroom Echo 3s pulse)',
            'โหมดตรวจโครงสร้างประโยค (Syntax Inspector): แยกรหัสสีส่วนประกอบประโยค (S + V + O + Prep) พร้อมคลิกฟังเสียงและดูหน้าที่คำศัพท์',
            'โหมดซ่อมประโยค (Fixer Lab) และแบบทดสอบความแม่นยำ (Practice Quiz) 15 ข้อ พร้อมภาพประกอบคู่คำถามทุกข้อ',
            'รัน Migration 536 อัปเดต educational_hub_items และลงทะเบียน game_docs 10 ฟีเจอร์เวอร์ชัน v1.229.88 บน Supabase สำเร็จ',
            'ผ่านการตรวจสอบ 100% ผ่าน Playwright scripts/verify-english-pack-media.mjs ทั้งบนวิวพอร์ต 360x800 และ 1280x720 และผ่าน verify-worksheet 18/18 checks สำหรับใบงานคู่สื่อ',
        ],
    },
    {
        version: 'v1.229.87 (ภาษาอังกฤษ — ยกระดับ 4 Interactive Learning Studios หลัก: Sight Words ป.4, Sight Words ป.1–3, Grammar & Vocab, Past Tense Mini พร้อมปก 16:9, เสียงสองสำเนียง US/UK และใบงาน A4)',
        date: '18 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับ 4 สื่อการสอนภาษาอังกฤษหลักสู่ Interactive Audio-Narrated Learning Studios เต็มรูปแบบ: 1. Sight Words ป.4 (sight-words-media.html) 2. Sight Words ป.1–3 (sight-words-p123-media.html) 3. Grammar & Vocab (grammar-vocab-media.html) 4. Past Tense Mini (past-tense-mini-media.html)',
            'บูรณาการระบบเสียงพูดสองสำเนียง (Web Speech API Multi-Accent TTS): สลับฟังสำเนียงอเมริกัน 🇺🇸 US และบริติช 🇬🇧 UK ได้ทันที พร้อมระบบแปลความหมายภาษาไทยและสลับเปิด/ปิดเสียง',
            'รองรับ 4 โหมดการเรียนรู้และคีย์ลัดสมาร์ตบอร์ดในทุกสตูดิโอ: โหมดสำรวจ/กระดานคำศัพท์, แฟลชการ์ดอัจฉริยะ/ตารางเปรียบเทียบ, ห้องปฏิบัติการวิเคราะห์บริบท/นักสืบเวลา/ตัวต่อคำศัพท์ และแบบทดสอบความแม่นยำ 15 ข้อ พร้อมระบบ Streak และเฉลยภาษาไทยทันที',
            'สร้างภาพปก 16:9 สไตล์จิบิเพื่อการศึกษาความละเอียดสูง (1280x720) ครบทั้ง 4 แพ็กเกจ จัดวางกึ่งกลางใน Safe Zone 60% ปราศจากความรุนแรงและสีสันสดใสสมวัยประถมศึกษา',
            'อัปเกรดใบงานพิมพ์ A4 คู่สื่อการสอนทั้ง 4 ฉบับ: ขยายสู่สถาปัตยกรรม worksheet-topic.js คลังโจทย์ 50 ข้อครอบคลุมทักษะหลัก พร้อมระบบเฉลยครู Zero-shift และผ่านการตรวจ verify-worksheet 18/18 checks ทุกฉบับ (รวม 145 ใบงาน 2,588 เช็คในระบบ)',
            'รัน Migration 535 อัปเดต educational_hub_items และลงทะเบียน game_docs ครบ 10 ฟีเจอร์ต่อสตูดิโอบน Supabase สำเร็จ',
            'ผ่านการทดสอบ E2E อัตโนมัติ 100% ผ่าน Playwright scripts/verify-english-pack-media.mjs ทั้งบนวิวพอร์ตมือถือ 360x800 และเดสก์ท็อป 1280x720 (ไร้ horizontal overflow, ปุ่มสัมผัส >= 44px, และ window.__getState hook ทำงานถูกต้อง)',
        ],
    },
    {
        version: 'v1.229.86 (วิทยาศาสตร์ — ยกระดับ Force & Motion Learning Studio ป.5, ปกใหม่ 16:9 1280x720, แบบจำลองแรงลัพธ์ ∑F, แล็บแรงเสียดทาน 4 พื้นผิว และใบงาน A4 50 ข้อ)',
        date: '17 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับสื่อการสอนวิทยาศาสตร์กายภาพ Force & Motion Studio (public/games/science/force-motion-media.html) จากโครงร่าง 2 บรรทัด สู่สตูดิโอการเรียนรู้ 4 โหมดเต็มรูปแบบสำหรับ ป.5 ตามหลักสูตรแกนกลาง (ว 2.2 ป.5/1–5)',
            'รองรับ 4 โหมดอินเทอร์แอ็กทีฟ: 1. Force Explorer (สำรวจแรงผลัก-แรงดึง, 4 ผลของแรง, และเครื่องชั่งสปริงนิวตันจำลองยืดหดตามขนาดแรงจริง 1-10 N) 2. Net Force Simulator (แบบจำลองรวมแรง 1 มิติ เพิ่มแรงซ้าย F1, F2 และขวา F3, F4 แบบ Real-time คำนวณ ∑F และจำลองการเคลื่อนที่วัตถุ) 3. Friction Lab (ห้องแล็บทดสอบแรงเสียดทาน 4 พื้นผิว: น้ำแข็ง, ไม้, คอนกรีต, กระดาษทราย คำนวณ f = μ × N และระยะไถล) 4. Practice Quiz Challenge (ควิซท้าทาย 15 ข้อ พร้อมระบบ Streak, เสียงสังเคราะห์ไทย TTS และเหรียญรางวัล)',
            'สร้างภาพปก 16:9 สไตล์จิบิเพื่อการศึกษา (public/games/science/force-motion-media-cover.png 1280x720) ตัวละครเด็กหญิงออกแรงดึงรถทดลองด้วยเครื่องชั่งสปริงนิวตัน และเด็กชายออกแรงผลักกล่องฟิสิกส์พร้อมลูกศรแรงเสียดทาน จัดวางกึ่งกลางใน Safe Zone 60%',
            'อัปเกรดใบงานคู่สื่อพิมพ์ A4 (public/games/science/force-motion-worksheet.html) ขยายสู่ระบบ worksheet-topic.js คลังโจทย์ 50 ข้อ ครอบคลุม 5 ทักษะวิทยาศาสตร์ (แรงผลัก-ดึง, แรงลัพธ์, เครื่องชั่งสปริง, แรงเสียดทาน, การประยุกต์ใช้) พร้อมเฉลยครู Zero-shift ผ่าน verify-worksheet 18/18 checks',
            'รัน Migration 534 ลงทะเบียนสื่อการสอนและอัปเดตใบงานคู่สื่อใน educational_hub_items เชื่อมโยงภาพปก 16:9 แทนที่ placeholder SVG พร้อมผูกบันทึก game_docs ครบ 10 ฟีเจอร์ และตัวชี้วัด ว 2.2 ป.5/1–5 บน Supabase สำเร็จ',
            'ผ่านการตรวจสอบ 100% ผ่าน Playwright scripts/verify-force-motion.mjs (วิวพอร์ต 360x800 และ 1280x720, ไร้ overflow, ปุ่มสัมผัส >= 44x44px, คำนวณแรงลัพธ์และแรงเสียดทานถูกต้อง)',
        ],
    },
    {
        version: 'v1.229.85 (วิทยาศาสตร์ — ยกระดับ Solar System 3D Interactive Lab ป.4–ป.6, ภาพปกใหม่ 16:9 1280x720, ใบงาน A4 50 ข้อ 5 หมวด และ Dual-track Supabase Pairing)',
        date: '17 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับสื่อการสอนดาราศาสตร์ 3 มิติ Solar System 3D (public/games/science/solar-system-3d-media.html) ปรับปรุงการแสดงผลแบบ Responsive เต็มรูปแบบ รองรับวิวพอร์ตมือถือ 360x800 ไร้การเลื่อนล้น และปุ่มสัมผัสมาตรฐาน WCAG AAA (>= 44x44px)',
            'สร้างภาพปก 16:9 ใหม่ระดับสตูดิโอ (public/games/science/solar-system-3d-media-cover.png 1280x720) องค์ประกอบดวงอาทิตย์เปล่งแสง, 8 ดาวเคราะห์พร้อมวงแหวนดาวเสาร์และจุดแดงใหญ่พฤหัสบดี, ตัวละครเด็กนักบินอวกาศจิบิ และตัวอักษรสองภาษาใน Safe Zone 60%',
            'อัปเกรดใบงานคู่สื่อพิมพ์ A4 (public/games/science/solar-system-3d-worksheet.html) ขยายคลังโจทย์จาก 17 ข้อเป็น 50 ข้อ ครอบคลุม 5 ทักษะวิทยาศาสตร์ดาราศาสตร์ (ดาวเคราะห์, ข้างขึ้น-ข้างแรม, ความเร็วแสง, โครงสร้างดาว, เทคโนโลยีอวกาศ) พร้อมตัวกรองระดับชั้น ป.4, ป.5, ป.6 และเฉลยครู Zero-shift ผ่าน verify-worksheet 18/18 checks',
            'รัน Migration 533 ลงทะเบียนสื่อการสอน 3D และอัปเดตใบงานคู่สื่อใน educational_hub_items เชื่อมโยงภาพปก 16:9 แทนที่ placeholder SVG พร้อมผูกบันทึก game_docs ครบ 10 ฟีเจอร์ และตัวชี้วัด ว 3.1 ป.4/1, ป.4/2, ป.5/1, ป.5/2 บน Supabase สำเร็จ',
            'เพิ่มคีย์ลัด Smartboard สำหรับครู (1: โหมดเรียนรู้, 2: เรียงแถวขนาด, 3: โลกและดวงจันทร์, 4: ความเร็วแสง, 5: ควิซ 3D, Space: เสียงสังเคราะห์ไทย, F: เต็มจอ) และ window.__getState hook สำหรับการตรวจสอบระบบอัตโนมัติ',
            'ผ่านการตรวจสอบ 100% ผ่าน Playwright scripts/verify-solar-system-3d.mjs (วิวพอร์ต 360x800 และ 1280x720, ไร้ overflow, ปุ่มสัมผัส >= 44x44px, คีย์ลัด 1-5 ทำงานสมบูรณ์)',
        ],
    },
    {
        version: 'v1.229.84 (ภาษาไทย — ยกระดับ Thai Punctuation Learning Studio ป.3–ป.5 10 เครื่องหมายวรรคตอนไทย, สแกนเนอร์ในประโยค, แล็บซ่อมประโยค, ปกใหม่ 16:9 และใบงาน A4)',
        date: '17 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรด Thai Punctuation Hub (public/games/thai/thai-punctuation-hub/index.html) สู่สตูดิโอการเรียนรู้เครื่องหมายวรรคตอนไทยเต็มรูปแบบสำหรับระดับ ป.3–ป.5 ตามหลักสูตรแกนกลาง (ท 4.1 ป.3/6, ท 4.1 ป.4/2, ท 2.1 ป.3/1, ท 2.1 ป.4/1, ท 2.1 ป.5/1)',
            'สร้างภาพปก 16:9 ใหม่คมชัดสูง (1280x720) ตรงตามเนื้อหา 10 เครื่องหมายวรรคตอนไทย (ไม้ยมก, ไปยาลน้อย, ไปยาลใหญ่, อัศเจรีย์, ปรัศนี, อัญประกาศ, นขลิขิต, ยัติภังค์, มหัพภาค, ทับ) ทดแทนภาพปกเดิมที่ซ้ำกับคลังประโยคไทย',
            'รองรับ 4 โหมดการเรียนรู้: 1. Punctuation Studio & Explorer (คลัง 10 เครื่องหมายวรรคตอนพร้อมวิธีอ่านออกเสียง กฎช่วยจำ และเสียงสังเคราะห์ไทย) 2. Sentence Inspector (สแกนเนอร์ตรวจจับเครื่องหมายในประโยคพร้อมวิธีอ่านคำเต็ม) 3. Punctuation Fixer Lab (ห้องปฏิบัติการซ่อมประโยคและเติมเครื่องหมาย) 4. Practice Quiz Challenge (แบบทดสอบท้าทาย 4 ตัวเลือกและคำอธิบายเฉลยละเอียด)',
            'อัปเกรดใบงานคู่สื่อ (public/games/thai/thai-punctuation-hub-worksheet.html) ขยายคลังโจทย์ 50 ข้อ ครอบคลุม 5 ทักษะวรรคตอนหลัก พร้อมเลย์เอาต์ A4 Zero-shift, ตัวกรองระดับชั้น/ทักษะ และเฉลยครู',
            'รัน Migration 532 อัปเดต educational_hub_items ปรับ thumbnail_url ของใบงานและสื่อให้เชื่อมโยงภาพปก 16:9 (/games/thai/thai-punctuation-hub/cover.png) แทนที่ placeholder SVG พร้อมบันทึก game_docs และผูกตัวชี้วัด ท 4.1 ป.3/6, ป.4/2 และ ท 2.1 ป.3/1, ป.4/1, ป.5/1 บน Supabase สำเร็จ',
            'ผ่านการตรวจสอบ 100% ผ่าน Playwright scripts/verify-thai-punctuation-hub.mjs (วิวพอร์ต 360x800 และ 1280x720, ไร้ overflow, ปุ่มสัมผัส >= 44x44px) และ scripts/verify-worksheet.mjs 18/18 checks',
        ],
    },
    {
        version: 'v1.229.83 (ภาษาไทย — ยกระดับ Thai Grammar Learning Studio ป.4–ป.5 4 โหมดชนิดและหน้าที่ของคำ, สแกนเนอร์วิเคราะห์หน้าที่ในประโยค, แล็บตัวต่อประโยค และใบงาน A4)',
        date: '17 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรด Thai Grammar Hub (public/games/thai/thai-grammar-hub/index.html) สู่สตูดิโอการเรียนรู้ไวยากรณ์ไทยเต็มรูปแบบสำหรับระดับ ป.4–ป.5 ตามหลักสูตรแกนกลาง (ท 4.1 ป.4/2, ท 4.1 ป.5/1)',
            'รองรับ 4 โหมดการเรียนรู้: 1. Grammar Studio & POS Explorer (คลัง 7 ชนิดคำ: นาม, สรรพนาม, กริยา, วิเศษณ์, บุพบท, สันธาน, อุทาน พร้อมรหัสสีและเสียงสังเคราะห์ไทย) 2. Sentence Syntax Scanner (สแกนเนอร์วิเคราะห์หน้าที่ของคำในประโยคแบบ Interactive: ประธาน, กริยา, กรรม, ส่วนขยาย) 3. Grammar Sentence Builder Lab (ห้องปฏิบัติการต่อประโยคด้วยบล็อกคำศัพท์ตามรหัสสีชนิดคำและระบบตรวจผลทันที) 4. Practice Quiz Challenge (แบบทดสอบท้าทาย 4 ตัวเลือกและคำอธิบายเฉลยละเอียด)',
            'อัปเกรดใบงานคู่สื่อ (public/games/thai/thai-grammar-hub-worksheet.html) ขยายคลังโจทย์ 50 ข้อ ครอบคลุม 5 ทักษะไวยากรณ์หลัก พร้อมเลย์เอาต์ A4 Zero-shift, ตัวกรองระดับชั้น/ทักษะ และเฉลยครู',
            'รัน Migration 531 อัปเดต educational_hub_items ปรับ thumbnail_url ของใบงานและสื่อให้เชื่อมโยงภาพปก 16:9 (/games/thai/thai-grammar-hub/cover.png) แทนที่ placeholder SVG พร้อมบันทึก game_docs และผูกตัวชี้วัด ท 4.1 ป.4/2, ท 4.1 ป.5/1 บน Supabase สำเร็จ',
            'ผ่านการตรวจสอบ 100% ผ่าน Playwright scripts/verify-thai-grammar-hub.mjs (วิวพอร์ต 360x800 และ 1280x720, ไร้ overflow, ปุ่มสัมผัส >= 44x44px) และ scripts/verify-worksheet.mjs 18/18 checks',
        ],
    },
    {
        version: 'v1.229.82 (ภาษาไทย — ยกระดับ Thai Reading Comprehension Studio ป.4–ป.5 4 โหมดจับใจความ, ผัง 5W1H, แล็บข้อเท็จจริง/ข้อคิดเห็น, เรียงเหตุการณ์ และใบงาน A4)',
        date: '17 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรด Thai Reading Hub (public/games/thai/thai-reading-hub/index.html) สู่สตูดิโอการเรียนรู้การอ่านจับใจความเต็มรูปแบบสำหรับระดับ ป.4–ป.5 ตามหลักสูตรแกนกลาง (ท 1.1 ป.4/3, ท 1.1 ป.4/4, ท 1.1 ป.4/6, ท 1.1 ป.5/3, ท 1.1 ป.5/4, ท 1.1 ป.5/5, ท 1.1 ป.5/7)',
            'รองรับ 4 โหมดการเรียนรู้: 1. Reading Studio & 5W1H Navigator (บทอ่าน 11 เรื่อง 5 หมวด, ผัง 5W1H ใคร ทำอะไร ที่ไหน เมื่อไหร่ ทำไม อย่างไร, ไฮไลต์ใจความสำคัญ และเสียงสังเคราะห์ไทย) 2. Fact vs Opinion Detective Lab (ห้องแล็บแยกแยะข้อเท็จจริง vs ข้อคิดเห็น พร้อมคำกุญแจสังเกต) 3. Story Sequencer Lab (กิจกรรมจัดเรียงลำดับเหตุการณ์) 4. Practice Quiz Challenge (แบบทดสอบ 4 ตัวเลือกพร้อมคำอธิบายละเอียด)',
            'อัปเกรดใบงานคู่สื่อ (public/games/thai/thai-reading-hub-worksheet.html) ขยายคลังโจทย์ 50 ข้อ ครอบคลุม 5 ทักษะการอ่านจับใจความ พร้อมเลย์เอาต์ A4 Zero-shift และเฉลยครู',
            'รัน Migration 529 อัปเดต educational_hub_items ปรับ thumbnail_url ของใบงานให้เชื่อมโยงภาพปก 16:9 (/games/thai/thai-reading-hub/cover.png) แทนที่ placeholder SVG สำเร็จ',
            'ผ่านการตรวจสอบ 100% ผ่าน Playwright scripts/verify-thai-reading-hub.mjs (วิวพอร์ต 360x800 และ 1280x720, ไร้ overflow, ปุ่มสัมผัส >= 44x44px) และ scripts/verify-worksheet.mjs 18/18 checks',
        ],
    },
    {
        version: 'v1.229.81 (Vocabulary Hub — เสียงอ่านคำศัพท์บนมือถือ)',
        date: '17 ก.ย. 2569',
        badge: 'bg-primary',
        items: [
            'แตะลำโพงแล้วเริ่มอ่านทันที กดคำเดิมซ้ำได้ และป้องกันเสียงเก่าแทรกเมื่อเปลี่ยนคำหรือสลับภาษา',
            'ขยายปุ่มเสียงทุกหมวดเป็นอย่างน้อย 44 × 44px; หากเสียงที่เลือกใช้ไม่ได้จะลองเสียงเริ่มต้นหนึ่งครั้งและแจ้งข้อผิดพลาด',
            'ยังเป็นสื่อการสอน ไม่ระบุตัวนักเรียนหรือบันทึกคะแนน',
        ],
    },
    {
        version: 'v1.229.80 (Vocabulary Hub — เปิดเรียนทันทีโดยไม่เก็บคะแนนนักเรียน)',
        date: '17 ก.ย. 2569',
        badge: 'bg-primary',
        items: [
            'เปิดสื่อคำศัพท์ได้ทันทีแม้เบราว์เซอร์เคยจำรหัสนักเรียนไว้ โดยไม่แสดงหน้ายืนยันตัวตน',
            'คงคำศัพท์ เสียง แบบฝึก และผลตอบกลับระหว่างเรียน แต่ไม่ส่งคะแนน เซสชัน XP หรือข้อมูลอันดับนักเรียน',
            'ถอดทางเข้าการแข่งขันและแดชบอร์ดคะแนนของสื่อนี้ พร้อมอัปเดต game_docs เป็นสื่อการสอน',
        ],
    },
    {
        version: 'v1.229.79 (คณิตศาสตร์ — ยกระดับ Math Decimal Learning Studio ป.4–ป.5 4 โหมดการเรียนรู้, ตารางค่าประจำหลัก, โมเดลกริด 10/100, เงินบาท/สตางค์, สกิล Cover Creator และใบงาน A4)',
        date: '17 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรด Math Decimal Hub (public/games/math/math-decimal-hub/index.html) สู่สตูดิโอการเรียนรู้คณิตศาสตร์เต็มรูปแบบสำหรับระดับ ป.4–ป.5 ตามหลักสูตรแกนกลาง (ค 1.1 ป.4/5, ค 1.1 ป.4/6, ค 1.1 ป.5/1, ค 1.1 ป.5/8)',
            'รองรับ 4 โหมดการเรียนรู้เชิงลึก: 1. Place Value & Reading Studio (ค่าประจำหลักและการอ่านทศนิยม พร้อมโมเดลกริด 10/100 และเสียงอ่านไทย) 2. Decimal Comparison & Number Line (เปรียบเทียบค่าและเส้นจำนวนซูมได้) 3. Operations & Thai Money Lab (การบวกลบตั้งจุดตรงกัน และระบบจำลองเงินบาท/สตางค์) 4. Practice Quiz & Fraction-Decimal Match (แบบทดสอบและเกมจับคู่เศษส่วน-ทศนิยม)',
            'สร้างภาพปกการศึกษา 16:9 (1280x720) มาตรฐานใหม่ธีม Chibi วิทย์-คณิต ปลอดภัยไร้ความรุนแรง พร้อม Safe-Zone 27%-73% ผ่าน scripts/make-cover.mjs',
            'สร้างสกิลมาตรฐานใหม่ .agents/skills/kampai-cover-creator/SKILL.md กำหนดแนวทางการสร้าง Prompt, การคำนวณ Safe-Zone อัตราส่วน 16:9 และการจัดการภาพปกคู่ระหว่างสื่อและใบงาน',
            'อัปเกรดใบงานคู่สื่อ (public/games/math/math-decimal-hub-worksheet.html) ขยายคลังโจทย์ 40+ ข้อ ครอบคลุม 4 ทักษะ พร้อมพิมพ์ A4 สแกน QR และเฉลยครูแบบ Zero-shift',
            'รัน Migration 528 อัปเดต educational_hub_items ปรับ thumbnail_url ของสื่อและใบงานให้ตรงกันที่ /games/math/math-decimal-hub/cover.png (แทนที่ placeholder SVG) พร้อมบันทึก game_docs และผูกตัวชี้วัด ค 1.1 ป.4/5, ป.4/6, ป.5/1, ป.5/8 บน Supabase สำเร็จ',
            'ผ่านการตรวจสอบ 100% ผ่าน Playwright scripts/verify-math-decimal-hub.mjs (วิวพอร์ต 360x800 และ 1280x720, ไร้ overflow, ปุ่มสัมผัส >= 44x44px) และ scripts/verify-worksheet.mjs',
        ],
    },
    {
        version: 'v1.229.78 (ภาษาอังกฤษ — ยกระดับ English Grammar & Sight Words Studio ป.4–ป.5 6 กฎไวยากรณ์, บัตรคำจำ 32 คำ, ห้องแล็บคำสั่ง 10 ภารกิจ, ต่อประโยค, เสียง 3 สำเนียง, Classroom Echo และใบงาน A4)',
        date: '17 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรด English Grammar Hub (public/games/english/english-grammar-p45-hub/index.html) สู่สตูดิโอการเรียนรู้เต็มรูปแบบสำหรับระดับประถมศึกษาตอนปลาย (ป.4–ป.5) ตามหลักสูตรแกนกลาง (ต 1.1 ป.4/1-2, ต 1.2 ป.4/1, ต 2.1 ป.4/1)',
            'ครอบคลุม 6 กฎไวยากรณ์หลัก: Verb to Be (is/am/are/was/were), Articles (a/an/the), Demonstratives (this/that/these/those), Pronouns & Possessives (I/my, he/his...), Prepositions of Place (in/on/under/behind...), Wh-Questions & Helping Verbs',
            'คลังบัตรคำจำ Graded Sight Words 32 คำ 4 หมวดหมู่ (School & Study, People & Feelings, Time & Nature, Daily Actions) พร้อมสัทอักษร IPA, คำแปลภาษาไทย, ตัวอย่างประโยค และภาพ WebP ประกอบการศึกษา',
            'ห้องปฏิบัติการทำตามคำสั่ง Follow Instructions Lab 10 ภารกิจ (Circle, Underline, Tick, Cross out, Put in, Point to, Choose, Color, Find, Match) พร้อมตัวเลือกภาพ WebP คมชัด ไร้ Emoji',
            'รองรับ 4 โหมดการเรียนรู้: 1. Grammar Studio เจาะลึกกฎพร้อมตัวอย่างประโยค 2. Sight Words Flashcards บัตรคำจำ 3. Follow Instructions Lab แล็บปฏิบัติตามคำสั่ง 4. Practice Quiz & Sentence Builder แบบทดสอบและต่อบล็อกประโยค',
            'ระบบสังเคราะห์เสียง Web Speech API 3 สำเนียง (US Female, US Male, UK British) ปรับความเร็ว 0.75x/1.0x พร้อมฟีเจอร์ Classroom Echo (🎤 ฝึกพูดตาม) นับถอยหลัง 3 วินาทีแอนิเมชัน Pulse',
            'คีย์ลัดสำหรับครูผู้สอนบน Smartboard (Spacebar = ฟังเสียง, ลูกศรซ้าย-ขวา = เปลี่ยนการ์ด/คำถาม, 1-4 = สลับโหมด, M = ฝึกพูดตาม, F = เต็มจอ)',
            'อัปเกรดใบงานคู่สื่อ (public/games/english/english-grammar-p45-hub-worksheet.html) เป็น 42 ข้อ ครอบคลุม 3 ทักษะ พร้อมพิมพ์ A4, สแกน QR และเฉลยครูแบบ Zero-shift',
            'รัน Migration 527 อัปเดต educational_hub_items และ game_docs เวอร์ชัน v1.229.78 บน Supabase สำเร็จ',
            'ผ่านการตรวจสอบ 100% ผ่าน Playwright scripts/verify-english-grammar-p45-hub.mjs (วิวพอร์ต 360x800 และ 1280x720, ไร้ overflow, ปุ่มสัมผัส >= 44x44px) และ scripts/verify-worksheet.mjs',
        ],
    },
    {
        version: 'v1.229.77 (ภาษาอังกฤษ — ยกระดับ English Tenses Learning Studio ป.4–ป.6 4 กาลหลัก, ไทม์ไลน์ภาพประกอบ, โหมดต่อประโยค, ฟีเจอร์ Classroom Echo, คีย์บอร์ดครู และใบงาน A4)',
        date: '17 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรด English Tenses Learning Studio (public/games/english/english-tenses-p6-media.html) จากโครงเดิมสู่สตูดิโอเต็มรูปแบบ ครอบคลุม 3 ระดับชั้น (ป.4, ป.5, ป.6) และ 4 กาลหลัก (Present Simple, Present Continuous, Past Simple, Future Simple)',
            'หลักสูตร 3 ระดับขั้น (3-tier curriculum progression): ป.4 (กาลปัจจุบัน 2 กาล), ป.5 (อดีตและอนาคต), ป.6 (เปรียบเทียบ 4 กาลขนานและการแปลงประโยคบอกเล่า/ปฏิเสธ/คำถาม)',
            'ติดตั้ง Visual Time Machine & Interactive Timeline แสดงตำแหน่งของกาลและการกระทำต่อเนื่อง พร้อมภาพประกอบการศึกษา WebP แท้คมชัด 12 กริยาแอ็กชันและบริบทสถานการณ์ ไร้ Emoji',
            'รองรับ 4 โหมดการเรียนรู้: 1. Tense Studio เจาะลึกโครงสร้าง 2. Comparison Matrix เปรียบเทียบ 4 กาลขนาน 3. Practice Quiz ทายกาลและเติมคำ 4. Tense Sentence Builder ต่อบล็อกประโยค',
            'ระบบสังเคราะห์เสียง Web Speech API เลือกได้ 3 สำเนียง (US Female, US Male, UK British) ปรับความเร็ว 0.75x/1.0x พร้อมฟีเจอร์ Classroom Echo (🎤 ฝึกพูดตาม) นับถอยหลัง 3 วินาทีแบบแอนิเมชัน Pulse',
            'เพิ่มคีย์ลัดสำหรับครูผู้สอนบน Smartboard (Spacebar = เล่นเสียง, ลูกศรซ้าย-ขวา = เปลี่ยนการ์ด, 1-4 = สลับโหมด, M = ฝึกพูดตาม, F = เต็มจอ)',
            'อัปเกรดใบงานคู่สื่อ (public/games/english/english-tenses-p6-worksheet.html) เพิ่มตัวเลือกชั้น ป.4, ป.5, ป.6 และ รวม ป.4–ป.6 ขยายคลังโจทย์ 48 ข้อ พร้อมพิมพ์ A4 สแกน QR และเฉลยคุณครูแบบ Zero-shift',
            'รัน Migration 526 อัปเดตข้อมูล educational_hub_items และ game_docs ขยายระดับชั้นเป็น ป.4–ป.6 พร้อมเชื่อมโยงตัวชี้วัด ต 1.1, ต 1.2, ต 2.2 บน Supabase',
            'ผ่านการตรวจสอบ 100% ผ่าน Playwright scripts/verify-english-tenses-p6.mjs (วิวพอร์ต 360x800 และ 1280x720, ไร้ overflow, ปุ่มสัมผัส >= 44x44px) และ scripts/verify-worksheet.mjs',
        ],
    },
    {
        version: 'v1.229.76 (Vocabulary Hub — ภาพ 3D ใหญ่ กริด 3 ขนาด และผู้ดูแลจัดลำดับกลาง)',
        date: '17 ก.ย. 2569',
        badge: 'bg-primary',
        items: [
            'หน้าเลือกคำศัพท์พื้นสว่างทอง–กรมท่า พร้อมภาพปก 3D จำนวน 30 ภาพสำหรับ 29 หมวดและรายการโปรด',
            'เลือกกริดภาพใหญ่ มาตรฐาน หรือกะทัดรัด จำวิวเฉพาะเบราว์เซอร์และปรับตามขนาดหน้าจอ',
            'ผู้ดูแลลากเรียงหมวดหมู่ด้วยเมาส์ สัมผัส หรือปุ่มคีย์บอร์ด พร้อมบันทึก ยกเลิก และคืนลำดับเดิม',
            'บันทึกลำดับกลางผ่าน service/wrapper ลง school_settings และตรวจสิทธิ์ด้วย RLS; คงระบบฝึกและแข่งขันเดิม',
        ],
    },
    {
        version: 'v1.229.75 (ภาษาอังกฤษ — ยกระดับ Phonics Reading Studio 10 หมวดเสียง 116 คำ, โหมดต่อบล็อกเสียง Phonics Builder, ฟีเจอร์ Classroom Echo, คีย์บอร์ดครู และใบงาน A4)',
        date: '16 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรด Phonics Reading Studio (public/games/english/phonics-media.html) จาก 6 เป็น 10 หมวดเสียง (+4 หมวดใหม่: Long Vowels & Magic E, Vowel Teams, Bossy R, Special Vowels & Diphthongs) รวมคำศัพท์ 116 คำ (>= 11 คำ/หมวด)',
            'คำศัพท์ใหม่ทุกคำใช้ภาพประกอบ WebP แท้จากคลัง vocab-hub-assets สอดคล้องตามหลักการเรียนรู้ (ไร้ Emoji, ลายเส้นสะอาด สไตล์การศึกษา)',
            'เพิ่มโหมดที่ 4 Phonics Sound Builder (🧩 ต่อบล็อกเสียง): แตะบล็อกเสียงโฟนิกส์และตัวกวนเพื่อผสมคำศัพท์ (Synthetic Phonics Blending) พร้อมตัวนับสถิติความถูกต้อง',
            'เพิ่มฟีเจอร์ Classroom Echo (🎤 ฝึกพูดตาม): นับถอยหลัง 3 วินาทีพร้อมแอนิเมชัน Pulse ให้เด็กฝึกเปล่งเสียงตามต้นแบบสำเนียงเจ้าของภาษา',
            'เพิ่มคีย์บอร์ดชอร์ตคัตสำหรับครูผู้สอนบน Smartboard (Spacebar = เล่นเสียง, ลูกศรซ้าย-ขวา = เปลี่ยนคำ, ปุ่ม 1-4 = สลับโหมด, M = ฝึกพูดตาม, F = เต็มจอ)',
            'อัปเกรดใบงานคู่สื่อ (public/games/english/phonics-worksheet.html) ให้รองรับครบทั้ง 10 หมวดเสียง เพิ่ม 40 โจทย์ใหม่ รวมทั้งหมด 101 คำศัพท์ พร้อมพิมพ์ A4 สแกน QR และเฉลยคุณครู',
            'ผ่านการตรวจสอบ 9 ข้อ 100% ผ่าน scripts/verify-phonics-media.mjs ทั้งบน Mobile (360x800) และ Desktop (1280x720) ปุ่มสัมผัส >= 44x44px และไร้การล้นจอ',
            'ผ่านการตรวจสอบใบงาน 19 ข้อ 100% ผ่าน scripts/verify-worksheet.mjs',
        ],
    },
    {
        version: 'v1.229.74 (ภาษาอังกฤษ & ระบบสิทธิ์ — ใบงาน Everyday Conversation ป.4 คู่สื่อการสอน และเสริมความแข็งแกร่ง Auth Readiness 100%)',
        date: '16 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'สร้างใบงานคู่สื่อ Everyday Conversation ป.4 (public/games/english/everyday-conversation-p4-worksheet.html) ครอบคลุม 6 สถานการณ์บทสนทนา รวม 38 ข้อ พร้อมเฉลยสำหรับครู และพิมพ์ A4',
            'เชื่อมโยงปุ่มเปิดใบงาน 📄 ใบงาน บนแถบเครื่องมือของสื่อการสอน everyday-conversation-p4-media.html',
            'รัน Migration 524 บน Supabase ลงทะเบียนใบงานลง educational_hub_items และอัปเกรดเวอร์ชันสื่อเป็น v1.6.0 พร้อม game_docs และตัวชี้วัด ต 1.1, ต 1.2, ต 4.1',
            'ผ่านการตรวจสอบใบงาน 18 เช็ค 100% ผ่าน scripts/verify-worksheet.mjs และ verify-everyday-conversation-p4.mjs',
            'เสริมความแข็งแกร่งระบบความปลอดภัย Auth Readiness & Permissions (AuthProvider, PortalProtectedRoute, AuthLoadError, auth-permissions.service.ts)',
            'รองรับ Deep links, Fail-closed บนข้อผิดพลาดสิทธิ์, ตัดการเข้าถึงทันทีเมื่อมี Realtime Role Revocation, และจัดการ Invalidation หลัง Sign-out',
            'ผ่านการทดสอบ Auth Readiness Integration Suite ทั้งหมด 24/24 รายการ 100% ผ่าน scripts/test-auth-readiness.mjs',
        ],
    },
    {
        version: 'v1.229.73 (วิทยาศาสตร์ & เทคโนโลยี — ยกระดับ Media Lab, จูนสมดุล AR จรวดพลังงาน และสร้างมาตรฐาน AR Calibration Tool)',
        date: '16 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ผ่านการตรวจสอบชุด Media Lab วิทยาศาสตร์และเทคโนโลยี 10 หัวข้อ (สื่อ 10 ชุด + ใบงานคู่ขนาน 10 ชุด) 100% ผ่าน scripts/verify-media-lab.mjs',
            'ปรับปรุงโครงสร้าง ai-data-literacy-media.html, electric-circuit-media, states-of-matter-media และ algorithm-unplugged-media ให้สอดคล้องกับมาตรฐาน SDK และรองรับ WebP/SVG',
            'รัน Migration 522 ลงทะเบียนสื่อจำลองสถานการณ์และใบงานคู่ขนานพร้อมผูกตัวชี้วัด ว 4.2, ว 2.1, ว 2.3 บน Supabase',
            'ปรับปรุงและจูนสมดุลเกม AR "จรวดพลังงาน" (public/games/science/energy-rocket/): ปรับ CHARGE_K/TAP_K/DRAIN ให้ขยับ 6-10 วินาทีจึงจะเต็ม, แตะ fallback 40 ครั้ง, พร้อมเอฟเฟกต์การสั่น (Shake) และไอพ่นเรืองแสง (Thruster flicker)',
            'ยกระดับ AR Calibration Tool (public/games/ar-calibration/): ระบบสอบเทียบความนิ่งของมือ OneEuroFilter/EMA พร้อม UI Glassmorphism ปรับแต่งจูนเนอร์แบบเรียลไทม์',
            'ติดตั้งข้อกำหนด Quality Contract (Check 12) ครบทั้ง 2 เกม: KAMPAI.beginRound(), #kampai-result, start/restart/finish-test hooks, prefers-reduced-motion, และ focus-visible',
            'ผ่านการทดสอบ verify:game:all 100% ทั้ง energy-rocket และ ar-calibration บนวิวพอร์ตมือถือ แท็บเล็ต และเดสก์ท็อป (360x800, 768x1024, 1280x720)',
            'รัน Migration 523 อัปเดตข้อมูล game_docs ของ energy-rocket และ ar-calibration บน Supabase',
        ],
    },
    {
        version: 'v1.229.72 (สื่อการสอนภาษาอังกฤษ — ยกระดับ ABC Phonics Studio A-Z, อัปเกรดใบงานโฟนิกส์คู่สื่อ และแก้ไขบั๊กเสียงอ่านซ้อน)',
        date: '16 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรดใบงานโฟนิกส์ (public/games/english/phonics-worksheet.html) ให้ซิงค์ 66 คำศัพท์แท้ครบ 6 หมวดเสียงตรงกับ Phonics Reading Studio พร้อมพิมพ์ A4 สแกน QR และเฉลยคุณครู',
            'แก้ไขปุ่ม "ใบงาน Phonics" ในสื่อ phonics-media.html ให้เชื่อมโยงตรงสู่ phonics-worksheet.html',
            'ยกระดับสื่อ ABC & Phonics (public/games/english/alphabet-phonics-media.html) ครบ 26 ตัวอักษร A ถึง Z ด้วยภาพวาดประกอบ WebP แท้ 26 ภาพ ไร้ Emoji',
            'ติดตั้งระบบเสียงเลือกเสียงได้ (US Female, US Male, UK) ปรับสปีด 0.75x/1.0x และ 3 โหมดการเรียนรู้ (บัตรคำ A-Z, ตารางรวม 26 ตัวอักษร, และแบบทดสอบทายเสียงโฟนิกส์)',
            'อัปเกรดใบงานคู่กัน alphabet-phonics-worksheet.html ครอบคลุมแบบฝึกหัดตัวอักษร A-Z 26 ตัว พร้อมพิมพ์ A4',
            'แก้ไขบั๊กการอ่านออกเสียงซ้อน (Double-speech) ใน vocab-hub.html: ป้องกันการสะสม Event Listener ในโหมดฟังทาย (#q-play) และปลด Mouseenter Auto-speech บนอุปกรณ์จอสัมผัส/Smartboard พร้อม Safety Cancel Delay',
            'แก้ไขฟังก์ชัน speak ใน classroom-english-media.html ให้มี Debounce และยกเลิกเสียงเดิมก่อนพูดเสียงใหม่',
            'ผ่านการทดสอบ Browser จริงบน 360x800 และ 1280x720, ผ่าน verify:media, verify:worksheet, และ verify:game:all 100%',
        ],
    },
    {
        version: 'v1.229.71 (สื่อการสอนภาษาอังกฤษ — ยกระดับ Phonics Reading Studio ภาพจริงและเสียงอ่านครบวงจร สู่ระดับ Production)',
        date: '16 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับสื่อการสอน Phonics (public/games/english/phonics-media.html) เป็น Phonics Reading Studio คุณภาพสูงระดับ Classroom-first',
            'ยกเลิกการใช้ Emoji ทั้งหมด แทนที่ด้วยภาพวาดประกอบ WebP จริงความละเอียดสูง 66 ภาพ สื่อความหมายตรงตามคำศัพท์ 100% ตามเกณฑ์ MEDIA.md',
            'บรรจุคำศัพท์พร้อมภาพประกอบอย่างน้อย 11-12 คำต่อหมวด ครอบคลุม 6 หมวดหลัก (Short A, E, I, O, U และ Blends & Digraphs) เกินเกณฑ์มาตรฐาน >= 10 คำ',
            'ติดตั้งการถอดรหัสเสียงครบถ้วนทุกคำ: ตัวสะกดไฮไลต์เสียงเป้าหมาย, สัทอักษรสากล IPA, คำอ่านภาษาไทย, คำแปลไทย และการแยกเสียงโฟนิกส์ทีละตัว (Sound Blending)',
            'ติดตั้งระบบเสียงเลือกเสียงได้ (Selectable Voices): เลือกระหว่าง US Female, US Male และ UK Accent พร้อมสลับความเร็ว 0.75x (ช้าสำหรับฝึกสะกด) หรือ 1.0x (ปกติ) และเลือกโหมดอ่าน (สะกดทีละเสียง / อ่านทั้งคำ / อ่านคำพร้อมคำแปลไทย)',
            'รองรับ 3 โหมดการเรียนรู้: 📖 สตูดิโอฝึกอ่านทีละคำ (Card Studio), 📋 ตารางภาพรวมคำศัพท์ทั้งหมด (Gallery Grid), และ ✏️ แบบทดสอบทายเสียงคำศัพท์ (Listening Practice Challenge)',
            'ผ่านการตรวจสอบ verify:media และการทดสอบ Browser จริงบนขนาด 360x800 และ 1280x720 ไม่มี horizontal overflow, touch target >= 44px 100%',
        ],
    },
    {
        version: 'v1.229.70 (สื่อการสอนสุขศึกษา — ยกระดับสื่อความปลอดภัยรอบตัวและการขอความช่วยเหลือ สู่ระดับ Production)',
        date: '16 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับสื่อการสอน "ความปลอดภัยรอบตัวและการขอความช่วยเหลือ (Safety & Emergency Help)" สู่ระดับ Production คุณภาพสูงระดับ Classroom-first',
            'ติดตั้ง 4 เสาหลักการเอาตัวรอด: หยุดและถอย (Stop Danger), เข้าสู่พื้นที่ปลอดภัย (Safe Zone), ตะโกนขอความช่วยเหลือสูตร 3W (Who, Where, What), และจำสายด่วนช่วยชีวิต (Emergency Hotlines)',
            'ติดตั้งห้องจำลองรับมือ 4 สถานการณ์ฉุกเฉินจริง (ไฟไหม้ควันหนา, สัตว์มีพิษ, คนแปลกหน้า, เพื่อนลื่นล้มบาดเจ็บ) พร้อมขั้นตอน 3 จังหวะ',
            'ติดตั้งแป้นโทรศัพท์ฉุกเฉินจำลอง (Interactive Emergency Keypad) พร้อมเสียงโทน DTMF จำลองสายด่วน 1669, 191, 199, 1300 และเสียงแนะนำ',
            'เพิ่มแบบฝึกหัดคิดวิเคราะห์ 6 สถานการณ์ฉุกเฉิน และภาพปก 16:9 โล่แห่งความปลอดภัย (Migration 519)',
            'ผ่านการตรวจสอบคุณภาพและข้อกำหนดของสื่อการสอน (verify:media) 100%',
        ],
    },
    {
        version: 'v1.229.69 (สื่อการสอนศิลปะ — ยกระดับสื่อการวิจารณ์งานศิลป์เบื้องต้น สู่ระดับ Production)',
        date: '16 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับสื่อการสอน "การวิจารณ์งานศิลป์เบื้องต้น (Art Critique & Visual Literacy)" สู่ระดับ Production คุณภาพสูงระดับ Classroom-first',
            'ติดตั้ง 4 ขั้นตอนการวิจารณ์ศิลปะตามมาตรฐานสากล (Feldman Model): สังเกตและระบุ (Describe), วิเคราะห์องค์ประกอบ (Analyze), ตีความหมายและอารมณ์ (Interpret), และประเมินคุณค่า (Evaluate)',
            'ติดตั้งแกลเลอรีสำรวจผลงาน 3 สไตล์ พร้อมระบบ Visual Inspector วิเคราะห์เส้น จังหวะ จุดเด่น (Focal Point) และวรรณะสี (Warm/Cool Palette)',
            'ติดตั้งเครื่องมือประกอบประโยควิจารณ์เชิงบวก (Sandwich Method: ชมจุดเด่น + อธิบายองค์ประกอบ + เสนอแนะพัฒนา) พร้อมเสียงพากย์ TTS',
            'เพิ่มแบบฝึกหัดคิดวิเคราะห์ทัศนศิลป์ 6 ข้อ และภาพปก 16:9 สไตล์สตูดิโอศิลปะ (Migration 518)',
            'ผ่านการตรวจสอบคุณภาพและข้อกำหนดของสื่อการสอน (verify:media) 100%',
        ],
    },
    {
        version: 'v1.229.68 (สื่อการสอนการงานอาชีพ — ยกระดับสื่อความปลอดภัยในการทำงานและเครื่องมือ สู่ระดับ Production)',
        date: '16 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับสื่อการสอน "ความปลอดภัยในการทำงานและเครื่องมือ (Workplace & Tool Safety)" สู่ระดับ Production คุณภาพสูงระดับ Classroom-first',
            'ติดตั้งห้องจำลองตรวจจับจุดเสี่ยง 4 โซนปฏิบัติงาน (Hazard Hunter Interactive Lab) พร้อมสวิตช์วิเคราะห์ความเสี่ยง ⚠️ เทียบกับการปฏิบัติที่ถูกต้อง ✅ ครบทั้งโต๊ะตัดโมเดล งานช่างไม้ จุดไฟฟ้า และจุดจัดเก็บ 5 ส.',
            'ติดตั้งระบบจำลองเลือกและสวมใส่อุปกรณ์ PPE ตามภารกิจงานช่าง (PPE Dress-Up & Mission Simulator) พร้อมระบบประเมินความปลอดภัยทันที',
            'เพิ่มแบบฝึกหัดคิดวิเคราะห์ความปลอดภัย 6 สถานการณ์ พร้อมเสียงอ่าน TTS และภาพปก 16:9 สไตล์อนิเมะจิบิสดใส (Migration 517)',
            'ผ่านการตรวจสอบคุณภาพและข้อกำหนดของสื่อการสอน (verify:media) 100%',
        ],
    },
    {
        version: 'v1.229.67 (สื่อการสอนการงานอาชีพ — ยกระดับสื่อวางแผนรายรับรายจ่าย สู่ระดับ Production)',
        date: '16 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับสื่อการสอน "วางแผนรายรับรายจ่าย (Budget Planning)" สู่ระดับ Production คุณภาพสูงระดับ Classroom-first',
            'ติดตั้งระบบจำลองบริหารเงิน Zero-Based Budgeting Simulator สไลเดอร์คำนวณเงินคงเหลือแบบ Real-time พร้อมแถบจัดสรรสัดส่วน Needs / Wants / Savings และคำแนะนำทางการเงินอัตโนมัติ',
            'บรรจุ 4 เสาหลักการเงินเยาวชน: 1. รายรับสุทธิ 2. รายจ่ายจำเป็น 3. รายจ่ายต้องการ 4. เงินออมฉุกเฉินและเป้าหมาย',
            'เพิ่มแบบฝึกหัดการเงินในชีวิตประจำวัน 6 ข้อ พร้อมเสียงอ่าน TTS และภาพปก 16:9 สไตล์อนิเมะจิบิสดใส (Migration 516)',
            'ผ่านการตรวจสอบคุณภาพและข้อกำหนดของสื่อการสอน (verify:media) 100%',
        ],
    },
    {
        version: 'v1.229.66 (สื่อการสอนเทคโนโลยี — ยกระดับสื่อรู้เท่าทัน AI และข้อมูล สู่ระดับ Production)',
        date: '15 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับสื่อการสอน "รู้เท่าทัน AI และข้อมูล (AI & Data Literacy)" สู่ระดับ Production คุณภาพสูงระดับ Classroom-first',
            'เพิ่มระบบจำลองห้องทดลองตรวจจับคำตอบ AI (AI Verification Simulator) พร้อม Fact Meter ตรวจสอบคะแนนความน่าเชื่อถือของแหล่งที่มา, หลักฐานเชิงประจักษ์, และประเมินความเสี่ยงภาพหลอน (AI Hallucination / Deepfake)',
            'บรรจุ 4 ขั้นตอนรู้เท่าทัน: 1. ตั้งคำถาม (Question First) 2. ตรวจที่มาและวันที่ (Verify Source) 3. เทียบหลายแหล่ง (Cross-Check) 4. ใช้อย่างรับผิดชอบและซื่อสัตย์ (Responsible AI)',
            'เพิ่มแบบฝึกหัดคิดวิเคราะห์ 6 สถานการณ์จริง พร้อมระบบเสียงบรรยาย (TTS) และภาพปก 16:9 สไตล์อนิเมะจิบิสดใส (Migration 515)',
            'ผ่านการตรวจสอบคุณภาพและข้อกำหนดของสื่อการสอน (verify:media) 100%',
        ],
    },
    {
        version: 'v1.229.65 (สื่อการสอนศิลปะ — ยกระดับสื่อเครื่องดนตรีไทยและเสียง สู่ระดับ Production)',
        date: '15 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับสื่อการสอน "เครื่องดนตรีไทยและเสียง (Thai Instruments)" สู่ระดับ Production เทียบเท่าสื่อภาษาอังกฤษ',
            'ติดตั้งเครื่องยนต์สังเคราะห์เสียง Web Audio Synthesizer จำลองเสียงเครื่องดนตรีไทย 8 ชนิดตามหลัก Acoustic Physics (ระนาดเอก, ขิม, กลองยาว, ซอด้วง, ซออู้, ขลุ่ยเพียงอ้อ, จะเข้, พิณ)',
            'เพิ่ม 4 โหมดการเรียนรู้เต็มรูปแบบ: 📖 ทำความรู้จัก (4 ประเภทเครื่องดนตรีไทย), 🖼️ ฉากภาพประกอบพร้อมฟังบรรยาย, 🎹 ห้องทดลองเสียงพร้อมคีย์บอร์ด 8 โน้ตและ Wave Visualizer, ✏️ ทายเสียงปริศนาและจำแนกหมวดหมู่ (6 ข้อ)',
            'อัปเกรดภาพปกสื่อเป็นภาพวาด 16:9 ระดับพรีเมียม (1280×720) ในคลังสื่อการเรียนรู้ (Migration 514)',
            'ผ่านการตรวจสอบคุณภาพและข้อกำหนดของสื่อการสอน (verify:media) 100%',
        ],
    },
    {
        version: 'v1.229.64 (Vocab Hub — แก้ไขบั๊กอ่านออกเสียงซ้ำ 2 ครั้งซ้อน & ป้องกัน Timer รั่วไหล)',
        date: '15 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'แก้ไขบั๊กการอ่านออกเสียงซ้ำ 2 ครั้งซ้อน (TTS Double-Speaking) ด้วย Audio Debounce Guard (280ms) ป้องกัน Event collision จากการแตะซ้ำหรือ Double-tap บนหน้าจอสัมผัส/Smartboard',
            'ตัด Event Listener คลิกซ้อนที่ visual element ของการ์ด ให้การคลิกอ่านออกเสียงมีจุดศูนย์กลางที่แน่นอนจุดเดียว ป้องกัน Race condition',
            'ปรับปรุงฟังก์ชัน showHub() เพิ่มการเคลียร์ Timer และ Interval ของทุกโหมด (Flash, Timed, True/False, Word Search, Lightbox) อย่างหมดจด ป้องกัน Memory Leak เบื้องหลัง',
            'ผ่านการตรวจสอบคุณภาพและ Browser Regression Gate ครบทุกขนาดหน้าจอ 100%',
        ],
    },
    {
        version: 'v1.229.63 (Vocab Hub — ปรับปรุงดีไซน์หน้าแรกสู่ระดับ Production ครบทั้ง Desktop & Mobile)',
        date: '15 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรดหน้าแรกของ Vocabulary Hub สู่ระดับ Production: พื้นหลัง Rich Gradient พร้อมประกายแสง Radial Glow นุ่มนวล มีมิติ',
            'การ์ดหมวดหมู่สไตล์ Glassmorphism ขอบเงากึ่งโปร่งแสง พร้อมแท่นวงกลมรองไอคอน (Icon Backdrop Circle) และลูกเล่น Hover Glow ลอยตัว',
            'ปรับปรุงระบบ Typography และความคมชัดของข้อความทั้งภาษาไทยและอังกฤษ พร้อมแถบความคืบหน้าเรียนรู้สวยงาม',
            'ปุ่มนำทางด้านบน (กลับหน้ารวมเกม / แดชบอด) ปรับใช้สไตล์ Glass Pill ปุ่มสัมผัสเข้าถึงง่ายตามมาตรฐานความเข้าถึง',
            'ทดสอบและตรวจสอบผ่านจริงบนหน้าจอทั้ง 1280×720 (Desktop/Smartboard) และ 360×800 (Mobile) ไม่มีการล้นหรือบังคอนเทนต์',
        ],
    },
    {
        version: 'v1.229.62 (คลังสื่อการเรียนรู้ — โคลนสื่อคำศัพท์ภาษาอังกฤษไปยัง ครูมะลิวัลย์ จรุงพันธ์)',
        date: '15 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'โคลนสื่อการเรียนรู้ "คำศัพท์ภาษาอังกฤษ (Vocabulary Hub)" ไปยังครูผู้สอน นางสาวมะลิวัลย์ จรุงพันธ์ (หัวหน้ากลุ่มสาระ)',
            'สร้าง Migration 513 บันทึกสำเนาสื่อใน educational_hub_items พร้อมเชื่อมโยง game_docs ข้อมูลรายละเอียดสื่อครบถ้วน',
            'เปิดใช้งานสื่อเรียบร้อย (is_published = true) สามารถเข้าถึงและจัดการผ่านพอร์ตัลครูได้ทันที',
        ],
    },
    {
        version: 'v1.229.61 (Vocab Hub — ภาพประกอบผักชุดใหม่ Lettuce, Spinach, Kale, Celery, Radish, Beetroot)',
        date: '15 ก.ย. 2569',
        badge: 'bg-amber-600',
        items: [
            'เพิ่มภาพประกอบ 512×512 WebP สไตล์สตอรี่บุ๊กเด็ก ไร้มือชี้ ในหมวดผัก (Vegetables): Lettuce (ผักกาดหอม), Spinach (ผักโขม), Kale (คะน้าเคล), Celery (ขึ้นฉ่ายฝรั่ง), Radish (หัวไชเท้า), Beetroot (บีตรูต)',
            'รวมภาพประกอบในหมวดผักมีภาพแล้ว 16/30 คำ พร้อมลงทะเบียน EXTENDED_IMAGE_WORDS และผ่าน verify:game',
        ],
    },
    {
        version: 'v1.229.60 (Vocab Hub — อัปเกรดโหมดไลท์บ็อกซ์ 3x ขยายใหญ่รายคำ + รองรับดับเบิลคลิก)',
        date: '15 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มฟังก์ชันให้โหมดขยายใหญ่ 3 เท่า (Lightbox / สไลด์โชว์) รองรับการเปิดเจาะจงรายคำเป้าหมายได้ทันที',
            'เพิ่ม Event ดับเบิลคลิกที่การ์ดคำศัพท์ในหน้ากริดหลัก ให้เปิดซูมไลท์บ็อกซ์ 3 เท่าที่คำนั้นได้สะดวกรวดเร็วบนจอสัมผัส/Smartboard',
            'ปรับปรุง Layout ของปุ่มควบคุมสไลด์ (ก่อนหน้า / เล่นต่อเนื่อง / ถัดไป / ความเร็ว) บนหน้าจอมือถือ (360×800) ให้เรียงสวยงาม ไม่ล้นจอ',
        ],
    },
    {
        version: 'v1.229.59 (Vocab Hub — ภาพประกอบหมวดอาหารครบสมบูรณ์ 30/30 คำ)',
        date: '15 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เจเนอเรตและแปลงภาพประกอบ 512×512 WebP สไตล์สตอรี่บุ๊กเด็ก ไร้มือชี้ ครบทั้ง 14 คำสุดท้าย: Salad, Beef, Pork, Fish, Vegetable, Fruit, Butter, Yogurt, Cereal, Cookie, Chocolate, Juice, Tea, Coffee',
            'ทำให้หมวดอาหาร (Food) มีภาพประกอบครบถ้วน 100% (30/30 คำ ทั้ง 5 สไลด์) พร้อมลงทะเบียนใน EXTENDED_IMAGE_WORDS',
            'ผ่านการทดสอบ Browser Regression ด้วย Playwright และการตรวจ Verify Game ครบทุกฟังก์ชัน',
        ],
    },
    {
        version: 'v1.229.58 (Vocab Hub — ภาพประกอบอาหารชุดใหม่ Hamburger, Sandwich, Sausage, Cheese)',
        date: '14 ก.ย. 2569',
        badge: 'bg-amber-600',
        items: [
            'เพิ่มภาพประกอบ 512×512 WebP สไตล์สตอรี่บุ๊กเด็ก ไร้มือชี้ ในหมวดอาหาร (Food): Hamburger (แฮมเบอร์เกอร์), Sandwich (แซนด์วิช), Sausage (ไส้กรอก), Cheese (ชีส)',
            'รวมภาพประกอบในหมวดอาหารมีภาพแล้ว 16/30 คำ พร้อมลงทะเบียน EXTENDED_IMAGE_WORDS และผ่าน verify:game',
        ],
    },
    {
        version: 'v1.229.57 (Vocab Hub — ภาพประกอบหมวดสัตว์ครบสมบูรณ์ 30/30 คำ)',
        date: '14 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เจเนอเรตภาพประกอบ 512×512 WebP สไตล์สตอรี่บุ๊กเด็ก ไร้มือชี้ ครบทั้ง 9 คำสุดท้าย: Kangaroo, Panda, Koala, Camel, Goat, Sheep, Pig, Owl, Crocodile',
            'ทำให้หมวดสัตว์ (Animals) มีภาพประกอบครบถ้วน 100% (30/30 คำ) ทั้งในชุดคำพื้นฐาน (12 คำ) และชุดคำทั้งหมด (30 คำ)',
            'ผ่านการทดสอบ Browser Regression ด้วย Playwright และการตรวจ Verify Game ครบทุกฟังก์ชัน',
        ],
    },
    {
        version: 'v1.229.56 (Vocab Hub — ภาพประกอบสัตว์ชุดใหม่ Fox, Wolf, Zebra, Giraffe)',
        date: '14 ก.ย. 2569',
        badge: 'bg-teal-600',
        items: [
            'เพิ่มภาพประกอบ 512×512 WebP สไตล์สตอรี่บุ๊กเด็ก ไร้มือชี้ อีก 4 คำในหมวดสัตว์: Fox (สุนัขจิ้งจอก), Wolf (หมาป่า), Zebra (ม้าลาย), Giraffe (ยีราฟ)',
            'รวมภาพประกอบในหมวดสัตว์มีภาพแล้ว 21/30 คำ พร้อมลงทะเบียน EXTENDED_IMAGE_WORDS และผ่าน verify:game',
        ],
    },
    {
        version: 'v1.229.55 (แก้ไขกริดคำศัพท์ Vocab Hub แสดงผลปกติทุกหมวด และเพิ่มภาพกวาง Deer)',
        date: '14 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'แก้ไขข้อผิดพลาดโครงสร้าง slideEls ใน rebuildTopicSlides ทำให้กริดคำศัพท์และการ์ดภาพกลับมาแสดงผลครบถ้วนทุกหมวดหมู่',
            'เพิ่มภาพประกอบกวาง (Deer) 512×512 WebP สไตล์สตอรี่บุ๊กในหมวดสัตว์ พร้อมลงทะเบียนใน EXTENDED_IMAGE_WORDS',
        ],
    },
    {
        version: 'v1.229.54 (รอโหลดสิทธิ์ครบและจำกัด Page Builder)',
        date: '14 ก.ย. 2569',
        badge: 'bg-primary',
        items: [
            'รอ session บทบาทและสิทธิ์เมนูก่อนเข้าหลังบ้าน ไม่ให้สิทธิ์ admin เมื่ออ่านข้อมูลผิดพลาด พร้อมปุ่มลองใหม่',
            'กันผลโหลดของบัญชีเก่าย้อนกลับมาให้สิทธิ์หลังสลับบัญชีหรือออกจากระบบ และคงการอัปเดตสิทธิ์ผ่าน realtime',
            'จำกัด Page Builder เฉพาะ admin โดยใช้ guard กลาง ไม่แก้ฐานข้อมูล RLS หรือเส้นทางเกม',
        ],
    },
    {
        version: 'v1.229.53 (คืนเมนูธนาคารความดีให้ครูทุกคน)',
        date: '11 ก.ย. 2569',
        badge: 'bg-primary',
        items: [
            'ธนาคารความดีเป็นเมนูพื้นฐานครู เข้าได้โดยไม่ต้องเพิ่ม conduct ในสิทธิ์หลังบ้านรายบัญชี',
            'ตรวจ role teacher ก่อนให้สิทธิ์เมนูพื้นฐาน ป้องกัน parent/viewer ได้สิทธิ์ตามไปด้วย และรักษาลำดับเมนูเดิม',
            'ไม่เปลี่ยนฐานข้อมูล บทบาทบัญชี หรือสิทธิ์แก้ไข/ลบคะแนน พร้อม browser regression สำหรับบทบาทและขนาดจอ',
        ],
    },
    {
        version: 'v1.229.52 (Vocab Hub — โหมดไลท์บ็อกซ์ขยายใหญ่ 3 เท่า พร้อมระบบเล่นต่อเนื่องสำหรับห้องเรียน)',
        date: '11 ก.ย. 2569',
        badge: 'bg-amber-600',
        items: [
            'เพิ่มโหมด "ขยายใหญ่ 3x" (Lightbox / Classroom Theater Mode) ขยายภาพและข้อความคำศัพท์ให้อ่านง่ายคมชัดจากระยะไกล เหมาะกับโปรเจกเตอร์และ Smartboard หน้าชั้นเรียน',
            'รองรับการเล่นต่อเนื่องอัตโนมัติ (Continuous Play) โดยมีปุ่มเริ่ม/หยุดชั่วคราว พร้อมปุ่มควบคุมความเร็ว 2s / 1.5s / 1s / 0.5s',
            'มีระบบควบคุมครบครัน: ปุ่มก่อนหน้า/ถัดไป, ฟังเสียงอ่านซ้ำ (🔊), บันทึกคำโปรด (⭐), ประโยคตัวอย่าง, Phonics แตะฟังเสียงย่อย และคีย์บอร์ดชอร์ตคัต (ArrowLeft/Right, Space, Escape)',
        ],
    },
    {
        version: 'v1.229.51 (Vocab Hub — ค่าเริ่มต้นไม่เล่นเอง ครู/แอดมินเป็นคนกดเริ่มเล่นต่อเนื่อง)',
        date: '11 ก.ย. 2569',
        badge: 'bg-indigo-600',
        items: [
            'ปรับปรุงโหมดอัตโนมัติให้หยุดชั่วคราว (Paused) เป็นค่าเริ่มต้นเมื่อเปิดเข้าหัวข้อ เพื่อไม่ให้สไลด์เลื่อนคำเองโดยไม่ตั้งใจ',
            'เพิ่มปุ่ม "▶ เล่นต่อเนื่อง" ให้ครูหรือผู้ใช้เป็นผู้กดสั่งให้เริ่มเล่นสไลด์อัตโนมัติต่อเนื่องเมื่อพร้อมนำเสนอ',
            'กดที่ปุ่มอัตโนมัติหรือปุ่มเล่นต่อเนื่องเพื่อสลับระหว่างการหยุดพักและการเล่นต่อเนื่องได้อย่างสะดวก',
        ],
    },
    {
        version: 'v1.229.50 (Vocab Hub — ภาพประกอบคำต่อยอดสัตว์ และระบบโหลดภาพชุดเสริม)',
        date: '11 ก.ย. 2569',
        badge: 'bg-teal-600',
        items: [
            'เพิ่มโครงสร้าง VOCAB_HUB_EXTENDED_IMAGES รองรับการแสดงผลภาพประกอบชุดคำศัพท์เพิ่มเติมในทุกหมวดหมู่',
            'เพิ่มภาพประกอบ 512×512 WebP สไตล์สตอรี่บุ๊กไร้มือชี้ในหมวดสัตว์ (Lion, Bear, Duck, Peacock) รวมเป็น 16/30 คำ',
            'อัปเดตระบบตรวจสอบข้อมูล verify-vocab-hub-data.mjs ให้ตรวจขนาด ความสว่าง และ contrast ของภาพคำต่อยอดอย่างเข้มงวด',
        ],
    },
    {
        version: 'v1.229.49 (Vocab Hub — แตะภาพและปุ่มลำโพงประจำการ์ดเพื่อฟังเสียงอ่านทันที)',
        date: '11 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มปุ่มสัญลักษณ์เสียง (🔊) ประจำทุกการ์ดคำศัพท์ในทุกหมวดหมู่ กดเพื่อฟังเสียงอ่านได้ทันที',
            'รองรับการแตะ/คลิก หรือเลื่อนเมาส์ชี้ที่รูปภาพคำศัพท์เพื่อเล่นเสียงอ่านภาษาอังกฤษทันที (พร้อม debounce นุ่มนวล)',
            'รองรับการกดบนการ์ดในโหมดอัตโนมัติเพื่อเลือกคำและฟังเสียงอ่านทันที ปรับคำแนะนำบนหัวเรื่องให้ชัดเจน',
        ],
    },
    {
        version: 'v1.229.48 (Vocab Hub — เพิ่มหมวดหมู่นก 10 คำ พร้อมภาพประกอบและเสียงอ่าน)',
        date: '11 ก.ย. 2569',
        badge: 'bg-blue-600',
        items: [
            'เพิ่มหมวดหมู่ใหม่ "นก (Birds)" ใน English Vocab Hub รวม 10 คำ (Eagle, Pigeon, Crow, Sparrow, Parrot, Peacock, Hen, Duck, Kingfisher, Woodpecker)',
            'สร้างภาพประกอบ 512×512 WebP คุณภาพสูงครบทั้ง 10 คำ โดยตัดมือชี้และไม้ชี้ออก ให้เป็นภาพนกตัวเดี่ยวคมชัดบนพื้นหลังสะอาด',
            'รองรับเสียงอ่านภาษาอังกฤษ, คำอ่านและคำแปลภาษาไทย, ประโยคตัวอย่าง, และเล่นได้ครบทั้ง 13 โหมดการเรียนรู้',
        ],
    },
    {
        version: 'v1.229.47 (ธนาคารความดี — เปลี่ยนชื่อและ URL ให้เป็นระบบเดียวกัน)',
        date: '11 ก.ย. 2569',
        badge: 'bg-amber-600',
        items: [
            'เปลี่ยนชื่อระบบที่ผู้ใช้เห็นเป็น “ธนาคารความดี” และเปลี่ยนหน่วยคะแนนเป็น “คะแนนความดี” ในหน้าบ้าน หลังบ้าน parent และระบบรางวัล',
            'เพิ่ม URL หลัก `/virtue-bank` และ `/virtue-bank/:studentId` พร้อม redirect จาก `/hero` เดิมเพื่อรักษาลิงก์และ QR เก่า',
            'คง schema `conduct_scores`, RPC และ service ภายในเดิม เพื่อรักษาข้อมูลคะแนนและการแลกรางวัลโดยไม่ต้อง migration',
        ],
    },
    {
        version: 'v1.229.46 (Educational Hub — all media on one page)',
        date: '11 ก.ย. 2569',
        badge: 'bg-emerald-700',
        items: [
            'หน้าคลังครูหมวด `media` แสดงสื่อที่ตรงตัวกรองทั้งหมดต่อเนื่องในหน้าเดียว โดยยกเลิกปุ่มแบ่งหน้าและคงหมวดอื่นไว้แบบเดิม',
            'โหลดข้อมูลอัตโนมัติเป็นชุดละไม่เกิน 120 รายการ รักษาลำดับปักหมุด และปฏิเสธผลลัพธ์ที่โหลดไม่ครบหรือมี ID ซ้ำพร้อมปุ่มลองใหม่',
            'query หมวดสื่อไม่ผูกกับขนาดจอหรือจำนวนคอลัมน์ พร้อม browser QA ที่ 360×800, 768×1024 และ 1280×720',
        ],
    },
    {
        version: 'v1.229.45 (Everyday Conversation: independent speaking)',
        date: '10 ก.ย. 2569',
        badge: 'bg-cyan-700',
        items: [
            'เพิ่มตัวช่วยประโยคเต็ม / คำใบ้ / พูดเองใน 5 บทนำร่อง ใช้ร่วมกันในจับคู่ A/B และฉากพูดได้',
            'ตัวละครอ่านเฉพาะคู่สนทนาและรอเด็กตอบจนกดไปต่อ ฟังตัวอย่างแล้วกลับมารอที่ประโยคเดิม',
            'ซ่อนคำอ่าน คำแปล และคำตอบบนปุ่มพร้อมกัน แก้บทอายุให้สอดคล้องกับข้อมูลเด็ก และตรวจตัวชี้วัดรายบทจาก Integrated Plan',
        ],
    },
    {
        version: 'v1.229.44 (Everyday Conversation — speaker identity)',
        date: '10 ก.ย. 2569',
        badge: 'bg-cyan-700',
        items: [
            'แก้บท Nan และ Joe/Pim ให้ชื่อ ตัวละคร A/B ภาพ และเสียงชาย–หญิงตรงกันทั้งไดอะล็อกและฉากพูดได้',
            'รวม metadata ภาพกับเพศผู้พูด ลดความเสี่ยงจากรายการคู่ขนานเรียงผิด และไม่ใช้ลำดับ voice ของ browser เป็นเพศสำรอง',
            'เพิ่มตัวเลือกเสียงหญิง/ชายสำหรับข้อมูลเด็กแบบ session-only โดยไม่มีเสียงอัตโนมัติและไม่บันทึกข้อมูลส่วนตัว',
        ],
    },
    {
        version: 'v1.229.43 (Fresh-open worksheet seeds — หารยาว/หารสั้น/แปลงจำนวนคละ)',
        date: '10 ก.ย. 2569',
        badge: 'bg-blue-600',
        items: [
            'ปรับใบงานหารยาว หารสั้น และแปลงเศษเกิน–จำนวนคละให้เปิด URL ปกติแล้วสร้างชุดใหม่ทุกครั้ง โดยไม่เขียน seed กลับ URL ระหว่าง render',
            'คงการทำซ้ำได้เมื่อใช้ ?seed= หรือ ?set= และให้ปุ่มสุ่มใหม่ล้างพารามิเตอร์ชุดเดิมก่อนสร้าง seed ใหม่',
            'เพิ่มกฎ fresh-open seed ใน WORKSHEET.md เพื่อให้การสุ่มสดและการแชร์ชุดเดิมไม่ขัดกัน',
        ],
    },
    {
        version: 'v1.229.42 (Roadmap wave — อัลกอริทึมและห้องทดลองวิทยาศาสตร์)',
        date: '10 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับอัลกอริทึมแบบไม่ใช้คอมพิวเตอร์ให้ใช้ media-lab runtime กลาง พร้อมฉากเป้าหมาย ลำดับขั้น เงื่อนไข/ทำซ้ำ และดีบัก',
            'เพิ่มห้องทดลองสถานะของสสารและวงจรไฟฟ้าแบบ local state ปรับตัวแปรแล้วเห็นเหตุ–ผลทันที พร้อมคำถามทำนายและ feedback แก้ misconception',
            'อัปเดตคู่สื่อ/ใบงานและ indicator mapping ผ่าน migration แบบ idempotent โดยคง URL เดิม, TTS, reduced-motion และไม่บันทึกคะแนนหรือนักเรียน',
        ],
    },
    {
        version: 'v1.229.41 (Gap-first media lab — เทคโนโลยี ศิลปะ การงาน และสุขศึกษา)',
        date: '9 ก.ย. 2569',
        badge: 'bg-violet-600',
        items: [
            'เพิ่ม runtime สื่อ standalone รุ่นใหม่ที่มีโหมดอ่าน ภาพประกอบ ฝึกปฏิบัติ และห้องทดลองเฉพาะหัวข้อ พร้อม TTS แบบ user-triggered, image fallback และ reduced-motion',
            'เพิ่มสื่อ+ใบงาน 7 คู่: รู้เท่าทัน AI, เครื่องดนตรีไทย, วิจารณ์งานศิลป์, รายรับรายจ่าย, ความปลอดภัยในการทำงาน, อารมณ์ และการขอความช่วยเหลือ',
            'เพิ่ม custom verifier และ catalog migration 509 สำหรับ URL สื่อ ใบงาน และ indicator mapping โดยไม่เพิ่มระบบคะแนนหรือข้อมูลนักเรียน',
        ],
    },
    {
        version: 'v1.229.40 (สื่อวิทยาศาสตร์ — ห้องทดลองวัฏจักรน้ำ)',
        date: '9 ก.ย. 2569',
        badge: 'bg-cyan-600',
        items: [
            'เพิ่มโหมดทดลองจำลองให้เด็กปรับความร้อน ความเย็นของอากาศ และปริมาณไอน้ำ/เมฆ แล้วเห็นการเปลี่ยนสถานะของน้ำแบบเคลื่อนไหว',
            'เพิ่มคำอธิบายเหตุ–ผลแบบอัปเดตทันที พร้อมคำถามทำนาย 4 จุดและเฉลยที่อธิบาย misconception',
            'รองรับ reduced-motion, หยุดเสียงเมื่อเปลี่ยนโหมดหรือออกจากหน้า และคงโหมดภาพประกอบ แบบฝึกเรียงลำดับ และ TTS เดิมโดยไม่บันทึกข้อมูลเพิ่ม',
        ],
    },
    {
        version: 'v1.229.39 (สื่อวิทยาศาสตร์ — วัฏจักรน้ำฉากภาพและเสียงบรรยาย)',
        date: '9 ก.ย. 2569',
        badge: 'bg-sky-600',
        items: [
            'ยกระดับ water-cycle-media เป็นบทเรียน 5 ฉาก พร้อม sidebar, โหมดภาพประกอบ 16:9 และการ์ดคำอธิบายสำหรับ ป.3–5',
            'เพิ่มภาพวาดการศึกษา local 5 ภาพ พร้อม fallback เมื่อภาพโหลดไม่ได้ และคงแบบฝึกเรียงลำดับเดิม',
            'เพิ่มเสียงบรรยายภาษาไทยแบบ user-triggered ผ่าน Kampai TTS/fallback speechSynthesis และหยุดเสียงเมื่อเปลี่ยนบริบท',
        ],
    },
    {
        version: 'v1.229.38 (Everyday Conversation — คาราโอเกะอ่านชัด)',
        date: '9 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ไล่สีคำอังกฤษตามเสียงพร้อมกันทั้งไดอะล็อกและฉากพูดได้ โดยมี timer สำรองเมื่อ browser ไม่มี speech boundary',
            'ขยายคำอ่านไทยและคำแปล พร้อมเน้นทั้งบรรทัดของประโยคที่กำลังพูดสำหรับจอห้องเรียน',
            'ล้างสี เสียง และ timer เมื่อหยุดหรือเปลี่ยนบริบท; คงการเริ่มเสียงจากการกดเท่านั้น; game_docs v1.5.0 ใน migration 508',
        ],
    },
    {
        version: 'v1.229.37 (Everyday Conversation — จับคู่ตัวละครกับเสียง)',
        date: '9 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'แก้การจับคู่เสียงตามตัวละครหญิง/ชายของแต่ละฉาก และมี fallback เมื่อ browser ไม่มี voice แยกชนิด',
            'สลับ A/B แล้วย้ายการ์ดไปฝั่งจริง พร้อมแก้การหยุดเสียงและ timer เมื่อออกจาก fullscreen',
            'แก้ direct-open file:// ให้โหลด SDK และภาพฉากได้; game_docs v1.4.0 ใน migration 507',
        ],
    },
    {
        version: 'v1.229.36 (ส่วนของพืชดอก ป.4: การ์ดภาพอ่านชัด)',
        date: '9 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ขยายภาพกิจกรรมเป็นกรอบสี่เหลี่ยม 1:1 ใช้ object-fit contain เพื่อไม่ครอปภาพ',
            'แยกชื่อไทยและ English label คนละบรรทัด พร้อมขยายตัวอักษรให้เหมาะกับจอห้องเรียน',
            'ปรับกริดเป็น 2 คอลัมน์บนมือถือและ 3 คอลัมน์บนจอใหญ่; game_docs v1.5.0 ใน migration 506',
        ],
    },
    {
        version: 'v1.229.35 (ส่วนของพืชดอก ป.4: บูรณาการภาษาอังกฤษ)',
        date: '9 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มคำศัพท์ root, stem, leaf, flower, fruit และ seed พร้อมคำอ่านไทยในจุดสำรวจและกิจกรรม',
            'แยกปุ่มฟังศัพท์อังกฤษออกจากปุ่มฟังคำอธิบายภาษาไทย โดยทั้งสองแบบเริ่มจากการกดของครูเท่านั้น',
            'คงโครงสร้างข้อมูลและกิจกรรมเดิม ไม่เพิ่มโหมดซ้ำ และอัปเดต game_docs เป็น v1.4.0 ใน migration 505',
        ],
    },
    {
        version: 'v1.229.34 (ส่วนของพืชดอก ป.4: ภาพประกอบกิจกรรม)',
        date: '9 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มภาพจากชุดเดียวกันในจับคู่หน้าที่ กินส่วนไหน เรียงเติบโต และฝึกสั้น พร้อม fallback emoji เมื่อภาพโหลดไม่ได้',
            'คงกติกากิจกรรมเดิมและการเลือกคำตอบเดิม โดยไม่เพิ่มโหมดหรือเสียงอัตโนมัติ',
            'แก้ JavaScript error ในการสร้างภาพคำถามฝึกสั้น และตรวจ 4 viewport ครบ',
            'game_docs v1.3.0 ใน migration 504',
        ],
    },
    {
        version: 'v1.229.33 (ส่วนของพืชดอก ป.4: สำรวจภาพ)',
        date: '8 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับโหมดสอนด้วยภาพมะเขือเปราะกึ่งสมจริง 7 ภาพ จุดกดสัมพันธ์กับภาพ และภาพขยายทีละส่วน',
            'เน้นราก ลำต้น ใบ ดอก ตาม ว 1.2 ป.4/1; ผลและเมล็ดเป็นส่วนเพิ่มเติม พร้อมคำถามชวนคิด',
            'ตัวอักษรหลักอย่างน้อย 24px ฟังเฉพาะเมื่อกด เน้นประโยคและหยุดเสียงเมื่อเปลี่ยนส่วนหรือโหมด',
            'คงกิจกรรมเดิมและใบงาน; game_docs v1.2.0 ใน migration 503 พร้อมตัวตรวจข้อมูล ภาพ และ browser 4 viewport',
        ],
    },
    {
        version: 'v1.229.32 (Everyday Conversation — อ่านตามคำและฝึก A/B)',
        date: '8 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ขยายคำอ่านอย่างน้อย 24px และประโยคที่เลือก พร้อมไฮไลต์คำอังกฤษตามเสียงบน browser ที่รองรับ',
            'แก้ข้อมูลตัวอย่าง/ข้อมูลฉันให้สัมพันธ์ทั้งบท เพิ่มช่องออกเสียงชื่อโรงเรียนและจำเฉพาะค่าครู',
            'ฝึกเป็น A หรือ B โดยระบบอ่านคู่สนทนาและหยุดรอเด็กตอบ; ยกเลิกเสียงและ callback เก่าเมื่อเปลี่ยนบท',
            'game_docs v1.3.0 ใน migration 502; ทดสอบ speech mock และ responsive 360/768/1280px',
        ],
    },
    {
        version: 'v1.229.31 (คลังสื่อ — รวมหน่วยสอนและเก็บ usage 60 วัน)',
        date: '8 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยุบหมวดชุดเรียนพร้อมสอนออกจากหน้าคลัง และแสดงสื่อ ใบงาน และเกมที่เชื่อมกันบนการ์ดสื่อหลักเพียงใบเดียว',
            'เพิ่มหน้าจัดหน่วยสอนสำหรับครูด้วย React Hook Form + Zod เลือกปก ชั้น ใบงาน เกม ตัวชี้วัดหลักหนึ่งรายการ และตัวสนับสนุนไม่เกินสองรายการ',
            'ซ่อมชุดเศษส่วน วัฏจักรน้ำ และระบบย่อยอาหาร พร้อมรวม URL ซ้ำและเส้นทาง Math Word Problem ที่เสียโดยโอน reference ก่อนลบ',
            'เริ่มเก็บยอดเปิดรายวันแบบ aggregate แยกเจ้าของ/ผู้ใช้อื่นโดยไม่เก็บข้อมูลเด็ก และเข้าคิวตรวจรวมเมื่อครบ 60 วันเท่านั้น',
        ],
    },
    {
        version: 'v1.229.30 (คลังสื่อ — ใช้ปักหมุดแทนรายการโปรด)',
        date: '7 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ลบระบบรายการโปรดบนเครื่องออกจากหน้าคลังสื่อครู เพื่อลดปุ่มและสถานะที่ซ้ำกับการปักหมุดคลัง',
            'คงระบบปักหมุดส่วนกลางที่มีผลทุกเครื่อง พร้อมลากเรียงรายการปักหมุดได้ในโหมดผู้ดูแล',
            'ผูกปก 16:9 ของ Everyday Conversation ป.4 และปักสื่อไว้ลำดับแรกของหมวดสื่อการสอน',
            'อัปเดต game_docs เป็น v1.2.1 และข้อมูลปักหมุดใน migration 500',
        ],
    },
    {
        version: 'v1.229.29 (Everyday Conversation — ฉากพูดได้)',
        date: '4 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มโหมดฉากพูดได้ด้วยภาพการ์ตูนเด็กไทย 30 บท และภาพเรื่องของฉันอีก 2 ฉาก รวม 32 ภาพ',
            'ครูกดเริ่มฉากก่อน ระบบจึงผลัดบท A/B พร้อมบอลลูน เสียงอังกฤษ และช่วงพูดตาม 3 วินาที',
            'รองรับการฟังซ้ำ หยุดทันทีเมื่อเปลี่ยนบทหรือซ่อนแท็บ และทำงานต่อได้เมื่อ TTS ไม่พร้อม',
            'ภาพไม่ครอปบนมือถือและจอห้องเรียน พร้อมอัปเดต game_docs v1.2.0 ใน migration 498',
        ],
    },
    {
        version: 'v1.229.28 (Everyday Conversation — เรื่องของฉัน)',
        date: '4 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มโหมดเรื่องของฉัน ให้เด็กกรอกข้อมูลแล้วฝึกแนะนำตัว 6 ประโยคและถามตอบ A/B 6 คู่',
            'นำข้อมูลเด็กไปแทนตัวอย่างในบทเดิมเฉพาะบริบทที่ตรงกัน และปิดเพื่อคืนข้อความเดิมได้ทันที',
            'ข้อมูลส่วนตัวอยู่เฉพาะในแท็บ ปุ่มนักเรียนคนใหม่คงค่าโรงเรียนและจังหวัดของครูไว้',
            'คงหลักไม่มีเสียงอัตโนมัติและไม่ใช้ไมโครโฟน พร้อมอัปเดต game_docs v1.1.0 ใน migration 497',
        ],
    },
    {
        version: 'v1.229.27 (เกมสื่อการสอน AI — Neural Bot: สมองกลกู้จักรวาล)',
        date: '4 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มเกมสื่อการสอนวิชาวิทยาการคำนวณและเทคโนโลยี "Neural Bot: สมองกลกู้จักรวาล" จำลองการฝึกสอน AI & Machine Learning จริง',
            'ระบบ Interactive Neural Decision Boundary ปรับ Features, Weights และดูผลลัพธ์กราฟ 2D แบบเรียลไทม์',
            'โหมด Space Inference Run จำแนกวัตถุอวกาศด้วย Confidence Score พร้อมระบบ Manual Override และโหมดแข่งขัน KampaiVersus 3 รูปแบบ',
            'ผ่านการทดสอบคุณภาพ 100% (Static strict + Playwright browser 3 viewports) พร้อม migration 495 และ game_docs v1.0.0',
        ],
    },
    {
        version: 'v1.229.26 (สื่ออังกฤษ ป.4 — Everyday Conversation)',
        date: '4 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มสื่อฝึกพูดถาม-ตอบภาษาอังกฤษ ป.4 จำนวน 30 บท 120 ช่วงพูดใน 6 สถานการณ์ใกล้ตัว',
            'มีโหมดครูนำและจับคู่ A/B พร้อมสลับบท ฟังทีละประโยคหรือทั้งบท และไม่มีเสียงเริ่มเอง',
            'คำอ่านไทยและคำแปลเปิดหรือปิดได้แยกกัน รองรับมือถือ จอห้องเรียน และเต็มจอ',
            'เชื่อมตัวชี้วัด integrated-plan 7 ตัว พร้อมลงทะเบียนคลังสื่อและ game_docs v1.0.0 ใน migration 496',
        ],
    },
    {
        version: 'v1.229.25 (ธนาคารพอเพียง — ป้องกันข้อมูลและคุม ledger)',
        date: '3 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'รอตรวจและนำ migration 493 ขึ้นฐานข้อมูลจริงก่อนเผยแพร่ frontend; ไม่ใช่การยืนยัน production',
            'ย้าย public leaderboard, กิจกรรมล่าสุด, parent view และ hero profile ไปใช้ RPC ที่คืนข้อมูลเท่าที่จำเป็น',
            'ปิดการอ่านตารางธุรกรรมและ view สรุปโดย anonymous พร้อมคงสิทธิ์อ่านสำหรับครู/ผู้ดูแลระบบ',
            'ฝากและลบรายการผ่าน RPC ที่ล็อกบัญชี คำนวณ balance_after ใหม่ และป้องกันยอดติดลบจากรายการย้อนหลัง',
        ],
    },
    {
        version: 'v1.229.24 (ธนาคารพอเพียง — รายละเอียดฝากถอนรายคน)',
        date: '3 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เปิดประวัติรายคนจากสรุปยอดแบบตาราง การ์ด และรายห้อง พร้อมเลือกช่วงวันที่และแบ่งหน้า 50 รายการ',
            'คำนวณยอดยกมาและยอดสะสมจากประวัติครบทุกหน้า ตรวจเทียบยอดสรุปก่อนแสดงหรือส่งออก',
            'พิมพ์ / บันทึก PDF และ CSV ครบทุกแถวในช่วงวันที่ รองรับมือถือและไม่เปลี่ยนข้อมูลธุรกรรม',
        ],
    },
    {
        version: 'v1.229.23 (แผนส่วนตัวครู — รีเซ็ต PIN ได้ทันที)',
        date: '2 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'แก้ปุ่มลืม PIN ที่เดิมถูกปิดจนกว่าจะกรอก PIN ในช่องปลดล็อก ให้กดเปิดขั้นตอนรีเซ็ตได้ทันที',
            'เพิ่มหน้าต่างตั้ง PIN ใหม่และยืนยัน PIN พร้อมตรวจเลข 6 หลักและข้อความแจ้งเมื่อสองช่องไม่ตรงกัน',
            'รีเซ็ตผ่านบัญชีครูที่ล็อกอินอยู่และ invalidate สถานะ PIN หลังบันทึกสำเร็จ',
        ],
    },
    {
        version: 'v1.229.22 (vocab-hub — ภาพคำพื้นฐาน 205 คำ)',
        date: '2 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มภาพการ์ตูน WebP 512×512 ให้คำพื้นฐาน 205 คำใน 22 หมวด โดยคง Fruits 30 ภาพเดิมและ 5 หมวดข้อความไว้ตามเดิม',
            'ใช้ภาพก่อน emoji พร้อม fallback เมื่อภาพโหลดไม่ได้ และไม่เพิ่มภาพให้คำต่อยอดเพื่อให้ชุดพื้นฐานเห็นความแตกต่างชัดเจน',
            'ตรวจภาพครบ 3 รอบด้วย contact sheet รายหมวด พร้อมตัวตรวจจำนวน mapping ขนาดภาพ ไฟล์เสีย และ path ซ้ำ',
            'อัปเดต game_docs เป็น v2.6.0 โดยไม่เปลี่ยน schema คำศัพท์หรือพฤติกรรมเสียงแบบกดอ่านเอง',
        ],
    },
    {
        version: 'v1.229.21 (vocab-hub — ปุ่มอ่านเดียวและไม่อ่านอัตโนมัติ)',
        date: '2 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'รวมการอ่านคำศัพท์ไว้ที่ปุ่มลำโพงข้างคำใหญ่เพียงจุดเดียว และลบปุ่ม mute รายคำ รายหมวด และทั้งหน้า',
            'เปิดหมวด เลื่อนคำ คลิกการ์ด และเปลี่ยนภาษาเสียงโดยไม่อ่านเอง ส่วน Listen, Spell, phonics และ Math ยังเริ่มจากการกดของผู้ใช้',
            'เปลี่ยนโหมดแข่งขันเป็น KampaiVersus เพื่อรองรับทั้ง 2 คนบนเครื่องเดียวและออนไลน์ โดยใช้เกมคำศัพท์ชุดเดิม',
            'เพิ่ม browser lifecycle hooks, reduced-motion fallback และตัวตรวจป้องกัน state เสียงซ้ำซ้อน พร้อมอัปเดต game_docs เป็น v2.5.3',
        ],
    },
    {
        version: 'v1.229.18 (ใบงานทั้งคลัง — มาตรฐานพิมพ์และระยะพื้นที่ทำงาน)',
        date: '2 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เปลี่ยนใบงาน 16 รายการให้เรียก KampaiWorksheet.printA4() เพื่อคงขนาด A4 และรอฟอนต์ก่อนพิมพ์',
            'ปรับพื้นที่ทำงานที่ใช้ space-evenly ให้เป็น gap คงที่ ลดการขยับของเส้นเขียนระหว่างจอกับงานพิมพ์',
            'เพิ่มตัวตรวจกลางสำหรับปุ่มพิมพ์และการกระจายแถวพื้นที่เขียน',
        ],
    },
    {
        version: 'v1.229.20 (สื่อหารสั้น — ขยายฟอนต์ฝึกสำหรับจอห้องเรียน)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ขยายคำถามและตัวเลือกโหมดฝึกแบบ responsive สูงสุดประมาณ 5–7 เท่า พร้อมใช้พื้นที่ด้านขวาเต็ม viewport',
            'ปรับคำตอบที่มีเศษให้เล็กลงเฉพาะเท่าที่จำเป็น และมี mobile override เพื่อคงความอ่านง่ายโดยไม่ล้นแนวนอน',
        ],
    },
    {
        version: 'v1.229.19 (สื่อหารสั้น — ฝึกคำตอบเต็มแบบเดียว)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ลดโหมดฝึกสั้นให้เหลือคำถาม “หาคำตอบ” แบบเดียว เพื่อลดความสับสนและให้รูปแบบการฝึกสม่ำเสมอ',
            'คงการสุ่มโจทย์ลงตัว/มีเศษอย่างละครึ่ง preset 2×1 ถึง 6×2 และการเปิดดูวิธีทำของข้อเดิมในโหมดสอน',
        ],
    },
    {
        version: 'v1.229.18 (สื่อหารสั้น — ฝึกจริง 4 รูปแบบ)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เปลี่ยนโหมดฝึกสั้นจากโจทย์ตรวจด้วยการคูณเป็นโจทย์หารจริง: หาคำตอบเต็ม หาเศษ หาหลักผลหาร และหาตัวทด',
            'ใช้ถุงสุ่มครบ 4 แบบก่อนวนรอบใหม่ กระจายโจทย์ลงตัว/มีเศษเท่ากัน และสร้างเลขตาม preset 2×1 ถึง 6×2',
            'ซิงก์โจทย์ฝึกกับแผงตั้งโจทย์ เพื่อสลับกลับโหมดสอนแล้วดูวิธีทำของข้อเดิมได้ทันที',
        ],
    },
    {
        version: 'v1.229.17 (ใบงานหารสั้น — ย่อป้ายช่องเศษ)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ย่อข้อความช่องวิธีทำจาก “เศษสุดท้าย” เหลือ “เศษ” เพื่อเพิ่มความกว้างเส้นเขียนและป้องกันการล้น',
        ],
    },
    {
        version: 'v1.229.16 (ใบงานหารสั้น — เพิ่มระยะก่อนช่องเศษ)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เลื่อนบรรทัด “เศษสุดท้าย” ลงอีกระดับใต้กระดานวิธีทำ เพื่อใช้พื้นที่เขียนว่างให้คุ้มค่า',
            'ตรวจคงความพอดีของการ์ดและตำแหน่งส่วนตรวจ/ตอบในทุกโหมด',
        ],
    },
    {
        version: 'v1.229.15 (ใบงานหารสั้น — วางเศษใต้กระดานวิธีทำ)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ย้ายบรรทัด “เศษสุดท้าย” ไปอยู่ใต้การแสดงวิธีทำโดยตรง ก่อนส่วนตรวจและตอบ',
            'เพิ่มระยะห่างจากกระดานเพื่อให้เขียนและอ่านขั้นตอนต่อเนื่องได้ชัดเจน',
        ],
    },
    {
        version: 'v1.229.14 (ใบงานหารสั้น — สุ่มและกำหนดหลักแบบชัดเจน)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มตัวเลือกกำหนดจำนวนหลักตัวตั้ง/ตัวหารเอง พร้อมสรุปเงื่อนไขและ seed บนใบงาน',
            'แยกรูปแบบเศษลงตัว มีเศษ และผสม พร้อมคง deterministic seed, saved set และการสุ่มไม่ซ้ำ',
        ],
    },
    {
        version: 'v1.229.13 (ใบงานหารสั้น — รองรับตัวหารหลายหลักไม่ล้นกรอบ)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'จำกัดความกว้างบรรทัดเศษสุดท้ายให้พอดีกับการ์ด แม้ใช้ตัวหาร 2 หลักและตัวตั้งหลายหลัก',
            'คงพื้นที่ช่องเขียนและการจัดวางเฉลยในทุกจำนวนข้อ',
        ],
    },
    {
        version: 'v1.229.12 (ใบงานหารสั้น — ย้ายบรรทัดเศษลงด้านล่าง)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ย้ายช่อง “เศษสุดท้าย” ลงใต้ส่วนตอบ เพื่อใช้พื้นที่ว่างและอ่านขั้นตอนได้เป็นลำดับ',
            'คงการซ่อนเฉลย ตำแหน่งคำตอบ และขนาดการ์ด A4 เดิม',
        ],
    },
    {
        version: 'v1.229.11 (ใบงานหารสั้น — จำกัดเส้นเศษในกรอบการ์ด)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ปรับการจัดวางบรรทัดเศษสุดท้ายให้คำนวณจากพื้นที่ภายในกระดาน ไม่ล้นไปชนการ์ดข้างเคียง',
            'คงช่องเขียนและการแสดงเฉลยเดิมในทุกจำนวนหลักและทุกโหมด',
        ],
    },
    {
        version: 'v1.229.10 (ใบงานหารสั้น — ขยายพื้นที่สรุปคำตอบ)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มระยะห่างระหว่างแถวตรวจและตอบ พร้อมขยายฟอนต์ให้อ่านง่ายขึ้น',
            'ขยายเส้นใต้คำตอบและช่องเศษให้รองรับผลหารหลายหลักโดยไม่เบียดขอบการ์ด',
        ],
    },
    {
        version: 'v1.229.9 (ใบงานหารสั้น — จัดแนวเลขข้อและขยายโจทย์)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'จัดเลขข้อให้อยู่แนวเดียวกับบรรทัดโจทย์เพื่ออ่านลำดับได้ชัดเจน',
            'ขยายฟอนต์โจทย์และปรับ line-height ตามจำนวนข้อ โดยคงพื้นที่วิธีทำและขนาด A4',
        ],
    },
    {
        version: 'v1.229.8 (ใบงานหารสั้น — แยกพื้นที่ตรวจและตอบ)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'จัดส่วนตรวจและตอบของแต่ละข้อให้อยู่คนละบรรทัด ลดการเบียดกันของช่องเขียน',
            'ขยายฟอนต์และความสูงช่องคำตอบให้เหมาะกับการเขียนมือ โดยคงขนาด A4 และตำแหน่งเฉลย',
        ],
    },
    {
        version: 'v1.229.7 (ใบงานหารสั้น — ช่องเศษในวิธีทำ)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มบรรทัด “เศษสุดท้าย” ใต้กระดานหารสั้นทุกข้อ พร้อมช่องเขียนที่เติมเฉลยได้โดยไม่ขยับเลย์เอาต์',
            'รองรับทั้งโจทย์หารลงตัวและมีเศษ โดยเฉลยเศษยังซ่อนจนกว่าจะเปิดเฉลย',
        ],
    },
    {
        version: 'v1.229.6 (สื่อหารสั้น — โหมดจอใหญ่ 300%)',
        date: '1 ก.ย. 2569',
        badge: 'bg-teal-600',
        items: [
            'เพิ่มโหมดนำเสนอเต็มจอสำหรับสื่อหารสั้น ซ่อนแผงตั้งค่าและใช้พื้นที่ทั้งหมดกับกระดานและคำอธิบาย',
            'ขยายตัวเลข ตัวทด ข้อความ และปุ่มอัตโนมัติได้สูงสุด 3 เท่า พร้อมลดลงให้พอดีจอแบบไม่ตัดเนื้อหา',
            'รองรับ Full HD, 2K, 4K, resize, Fullscreen API และออกจากโหมดด้วย Esc โดยไม่กระทบใบงาน A4',
        ],
    },
    {
        version: 'v1.229.5 (ใบงานหารสั้น — กระดานทำจริงทีละหลัก)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เปลี่ยนใบงานหารสั้นจากตารางข้อความเป็นกระดานเฉพาะทาง มีช่องผลหาร ตัวทด 1–2 หลัก เศษ และสมการตรวจตรงตำแหน่ง',
            'เพิ่มระดับ ป.4–ป.6 โหมดลงตัว/มีเศษ/ผสม จำนวน 8/6/5 ข้อตามความยาก พร้อม deterministic seed และเฉลยทีละข้อ',
            'ขยายสื่อสอนหารสั้นให้รองรับตัวตั้งถึง 6 หลัก และอัปเดต game_docs ใบงาน v2.0.0 / สื่อ v1.1.0',
        ],
    },
    {
        version: 'v1.229.4 (vocab-hub — ซิงก์คำอ่านส่วนหัวกับสวิตช์)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เมื่อปิดคำอ่านใน Fruits จะซ่อนคำอ่านทั้งบนการ์ดและส่วนหัวทันที โดยส่วนหัวกลับไปแสดงความหมายแทน',
            'เพิ่ม data verifier ป้องกันสถานะคำอ่านส่วนหัวกับการ์ดไม่ตรงกัน และอัปเดต game_docs เป็น v2.5.2',
        ],
    },
    {
        version: 'v1.229.3 (vocab-hub — เพิ่ม contrast คำอ่านบนการ์ดที่เลือก)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เปลี่ยนคำอ่านภาษาไทยบนการ์ดที่ถูกเลือกเป็นสีกรมท่า เพื่อให้อ่านชัดบนพื้นหลังสีเหลือง',
            'เพิ่ม data verifier ป้องกันสีคำอ่านของสถานะไฮไลต์กลับไปกลืนกับพื้นหลัง และอัปเดต game_docs เป็น v2.5.1',
        ],
    },
    {
        version: 'v1.229.2 (vocab-hub — การ์ดภาพใหญ่และภาพ fruits 30 คำ)',
        date: '1 ก.ย. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เปลี่ยนหมวดที่มีภาพเป็นการ์ดจัตุรัส 3×2 บนเดสก์ท็อปและ 2×2 บนมือถือ พร้อมรักษาคำเดิมเมื่อหน้าจอเปลี่ยนขนาด',
            'เพิ่มภาพวาดการ์ตูน WebP สำหรับ fruits ครบ 30 คำ โดยแสดงเต็มภาพ ไม่ครอป และ fallback เป็น visual เดิมเมื่อโหลดไม่ได้',
            'แสดงคำอ่านไทยในทุกหมวดที่มีภาพ พร้อมปุ่มเปิด/ปิดที่จำค่ารวมทั้งสื่อ โดยไม่เปลี่ยนโหมดเสียงหรือ phonics',
            'อัปเดต visual renderer สำหรับ Flash, Choice, Match และ Spell พร้อม data verifier ตรวจไฟล์ WebP 512×512 และ game_docs v2.5.0',
        ],
    },
    {
        version: 'v1.229.1 (vocab-hub — fruits แสดงคำอ่านภาษาไทย)',
        date: '31 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'แสดงป้าย “คำอ่าน: …” ใต้คำอังกฤษบนการ์ดหลักของหมวด fruits โดยไม่ขึ้นกับโหมดเสียง',
            'เพิ่มคำอ่านภาษาไทยในการ์ดคำทุกใบในกริด เพื่อให้เด็กเห็นคำอังกฤษ คำอ่าน และภาพพร้อมกัน',
            'เพิ่ม data verifier ป้องกัน UI คำอ่าน fruits หายในการแก้ไขครั้งถัดไป และอัปเดต game_docs เป็น v2.4.1',
        ],
    },
    {
        version: 'v1.229.0 (vocab-hub — คลังศัพท์ 839 คำ)',
        date: '31 ส.ค. 2569',
        badge: 'bg-blue-600',
        items: [
            'ขยาย 23 หมวดเป็นหมวดละ 30 คำ เพิ่มคำศัพท์ ป.4–6 จำนวน 467 คำ รวมทั้งระบบ 839 คำ',
            'เพิ่มตัวกรอง พื้นฐาน / ทั้งหมด จำค่าต่อเครื่อง พร้อมคำนวณจำนวนและ progress จากข้อมูลจริง',
            'แยกคำต่อยอดไว้ใน vocab-hub-data.js และเพิ่มตัวตรวจ 28 หมวด ฟิลด์บังคับ คำซ้ำ และ phonics ของ fruits',
            'ปรับโหมดรูปภาพให้ใช้เฉพาะคำที่มี visual โดยไม่ตัดโหมดอื่นเมื่อคลังคำมีรายการที่ไม่มี emoji',
        ],
    },
    {
        version: 'v1.228.3 (vocab-hub — fruits ฝึกผสมเสียง)',
        date: '31 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มตัวช่วยฝึก phonics ใน fruits เมื่อเลือกโหมดเสียง ไทย หรือ EN+ไทย โดยแบ่งคำเป็นช่วงเสียง เช่น `ap + ple → apple`',
            'กดฟังแต่ละช่วงเสียงได้เอง เพื่อให้เด็กค่อย ๆ ผสมเสียงไปหาคำเต็ม โดยไม่เปิดเสียงอัตโนมัติ',
        ],
    },
    {
        version: 'v1.228.2 (vocab-hub — ป้ายโหมดเสียง fruits)',
        date: '31 ส.ค. 2569',
        badge: 'bg-cyan-600',
        items: [
            'เพิ่มป้ายสถานะโหมดเสียงข้างปุ่มอ่านใน fruits เพื่อให้เห็น EN / ไทย / EN+ไทย ชัดขึ้นทันที',
            'คงค่าเริ่มต้นแบบไม่อ่านอัตโนมัติ และยังจำโหมดเสียงรายหมวดใน localStorage ต่อ topic ตามเดิม',
        ],
    },
    {
        version: 'v1.228.1 (vocab-hub — ปิดอ่านอัตโนมัติ + fruits อ่านไทย)',
        date: '31 ส.ค. 2569',
        badge: 'bg-sky-600',
        items: [
            'vocab-hub: ตัดเสียงอ่านอัตโนมัติจากการเปิดการ์ด/เปลี่ยนคำ ให้เหลือเฉพาะการกดอ่านโดยผู้ใช้หรือโหมดที่ตั้งใจ',
            'เพิ่มโหมดเสียงแยกตามหมวด โดย `fruits` สลับได้ EN / ไทย / EN+ไทย และจำค่าต่อหมวดใน localStorage',
            'Thai Vocab Hub: ลดค่าเริ่มต้น autoplay read mode เป็นคำศัพท์ และตั้งค่าเริ่มต้นให้เลือกเองก่อนอ่านยาว',
        ],
    },
    {
        version: 'v1.228.0 (แข่งขันใบงานสด ป.4 คณิตศาสตร์)',
        date: '28 ส.ค. 2569',
        badge: 'bg-amber-600',
        items: [
            'เพิ่มห้องแข่งขัน 3 เครื่อง: ครูเป็น Host และเครื่องทีม 2 เครื่อง พร้อมสุ่ม/สลับสมาชิก อนุมัติเครื่อง เวลา และคะแนนสด',
            'เพิ่ม seeded provider คณิตศาสตร์ 4 ชุดและโหมดผสม พร้อม operation-tree validator ของเกม 24 และสิทธิ์ตอบ 2 ครั้งต่อข้อ',
            'เพิ่มผล 3/1 ประวัติทีม สถิติรายบุคคล RLS, capability token แบบ SHA-256, Edge Functions และ transactional attempt RPC',
        ],
    },
    {
        version: 'v1.227.6 (System Overview — production snapshot และสถานะระบบ)',
        date: '28 ส.ค. 2569',
        badge: 'bg-indigo-700',
        items: [
            'รวม metadata เวอร์ชันและฐานข้อมูลไว้จุดเดียว พร้อม snapshot production 165 ตาราง 16 views และ RLS ครบ 165 ตาราง',
            'แยกจำนวน migration ที่ใช้จริงบน production ออกจากไฟล์ migration ที่ติดตามใน Git และระบุวันที่ตรวจล่าสุด',
            'เพิ่ม error/retry state ให้ Phase 16 KPI และปรับหน้า System Overview ไม่ให้ล้นจอบนมือถือ',
        ],
    },
    {
        version: 'v1.227.5 (คลังสื่อ — ค้นหาเมื่อยืนยัน)',
        date: '27 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'แยกข้อความที่กำลังพิมพ์ออกจากคำค้นที่ใช้ดึงข้อมูล ป้องกันรายการและ network request เปลี่ยนก่อนพิมพ์เสร็จ',
            'เพิ่มปุ่มค้นหาและรองรับ Enter พร้อมป้องกันการส่งระหว่างพิมพ์ภาษาไทยด้วย IME composition',
            'ปุ่มล้างคืนรายการทั้งหมดทันที และปิดการค้นหาซ้ำเมื่อคำค้นเดิมหรือกำลังโหลด',
        ],
    },
    {
        version: 'v1.227.4 (ใบงานจำนวนคละสองทิศทาง — 8 ข้อฟอนต์ใหญ่)',
        date: '27 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ปรับใบงานแปลงเศษเกินจาก 10 เป็น 8 ข้อต่อหน้าแบบ 2×4 เพื่อเพิ่มขนาดฟอนต์และพื้นที่เขียน พร้อมคงโหมด 5 ข้อที่มีภาพประกอบ',
            'เพิ่มโหมดจำนวนคละ→เศษเกินและชุดผสมสองทิศทาง โดยซ่อนผลคูณ ผลบวก และตัวส่วนไว้ในช่องเฉลยจนกว่าครูจะเปิด',
            'บันทึก direction ใน saved set ป้องกันโจทย์ค่าหรือคู่กลับซ้ำข้ามหน้า และรองรับชุดเก่า count=10 ด้วยการปรับเป็น 8 อัตโนมัติ',
        ],
    },
    {
        version: 'v1.227.3 (ใบงานแปลงเศษเกิน — ซ่อนค่าคำนวณและขยายพื้นที่เขียน)',
        date: '27 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ซ่อนผลหาร ผลคูณ เศษ ตัวหารที่ใช้ย่อ และเศษส่วนอย่างต่ำในช่องเติม แก้กรณี 70/18 ที่ข้อความตรวจสอบเคยเปิดคำตอบ 18×3=54 ล่วงหน้า',
            'จัดขั้น ①–③ เป็นแถวความสูงคงที่และเพิ่มระยะห่าง เพื่อให้นักเรียนเขียนมือได้สะดวกโดยตำแหน่งไม่ขยับระหว่างหน้าจอกับ A4',
            'ย้ายคำตอบจำนวนคละมาอยู่ถัดจากคำว่า “ตอบ” ด้วยระยะคงที่ ไม่ดัน 3 16/18 = 3 8/9 ไปชิดขอบขวา',
        ],
    },
    {
        version: 'v1.227.2 (ใบงานแปลงเศษเกินเป็นจำนวนคละ ป.4–ป.5 A4 3 หน้า 10 ข้อ)',
        date: '27 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'สร้างใบงานพิมพ์ A4 แปลงเศษเกินเป็นจำนวนคละ (improper-to-mixed-worksheet.html) จัดหน้าพอดี A4 210×297mm ไม่ล้นขอบ',
            'ค่าเริ่มต้น 3 หน้า หน้าละ 10 ข้อ (2 คอลัมน์ x 5 แถว) รวม 30 ข้อไม่ซ้ำกัน พร้อมโหมด 5 ข้อที่มีภาพแท่งเศษส่วน inline SVG',
            'ระบบแสดงวิธีทำ 3 ขั้น: ตั้งหารตัวเศษด้วยตัวส่วน, ตรวจสอบเหตุผล, ตอบจำนวนคละรูปอย่างต่ำ พร้อมระบบเฉลยทีละข้อ (◀/▶) และบันทึกชุด ?set=',
        ],
    },
    {
        version: 'v1.227.1 (ใบงานเศษส่วน — แปลงเศษเกินเป็นจำนวนคละ)',
        date: '27 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มหัวข้อฝึกแปลงเศษเกินเป็นจำนวนคละ 6 ข้อต่อหน้า พร้อมภาพแท่งเศษส่วนและ scaffold หารตัวเศษด้วยตัวส่วนทีละขั้น',
            'แยกระดับง่าย มาตรฐาน และท้าทาย โดยทุกโจทย์มีเศษเหลือจริง เฉลยทุกช่อง และย่อส่วนเศษก่อนสรุปจำนวนคละรูปแบบ 1 2/3',
            'เชื่อม CTA จากสื่อจำนวนคละเข้าหัวข้อใหม่โดยตรง พร้อม validator สมการย้อนกลับ ความเป็นเศษส่วนอย่างต่ำ และความไม่ซ้ำข้ามหน้า',
        ],
    },
    {
        version: 'v1.227.0 (สื่อจำนวนคละ ป.4–ป.5 — ภาพและวิธีคิดทีละขั้น)',
        date: '27 ส.ค. 2569',
        badge: 'bg-blue-600',
        items: [
            'เพิ่มสื่อ standalone จำนวนคละ 6 บท: ความหมาย ภาพจำนวนเต็มกับส่วนที่เหลือ การแปลงเศษเกิน การเปรียบเทียบ บวก–ลบ และตรวจด้วยเส้นจำนวน',
            'รองรับ ป.4–ป.5 โหมดสอนเปิดทีละขั้น ฝึกสั้น 5 ข้อ deterministic seed, keyboard, fullscreen และ CTA ไปใบงานคลังเศษส่วน',
            'ลงทะเบียน catalog พร้อมปก 16:9, ตัวชี้วัด ค 1.1 ป.4/3,/4,/13,/14 และ ป.5/3 รวมถึง game_docs และ validator คณิตศาสตร์เฉพาะสื่อ',
        ],
    },
    {
        version: 'v1.226.5 (ใบงานเศษส่วน — วิธีทำบวก–ลบแบบทีละขั้น)',
        date: '27 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่ม scaffold บวก–ลบเศษส่วนแบบลำดับ ①–④ ตั้งแต่รวมตัวเศษ คงตัวส่วน เขียนผลลัพธ์ ย่อด้วยตัวหารร่วม และแปลงเศษเกินเป็นจำนวนคละ',
            'ทุกค่าระหว่างทำมีช่องเฉลยของตนเอง เช่น 8/6 ÷ ด้วย 2 = 4/3 และ 4 ÷ 3 = 1 เศษ 1 ก่อนสรุปคำตอบ 1 1/3',
            'เพิ่มตัวตรวจจำนวนช่อง ขั้นย่อ และขั้นแปลงจำนวนคละให้ตรงกับผลลัพธ์จริงของทุกโจทย์ในคลัง',
        ],
    },
    {
        version: 'v1.226.4 (ใบงานเศษส่วน — จำนวนคละเป็นกลุ่มเดียวและขั้นตอนตรงความหมาย)',
        date: '27 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'จัดคำตอบจำนวนคละเป็นกลุ่มเดียวแบบ 1 2/3 โดยเว้นระยะคงที่ระหว่างจำนวนเต็มกับเศษส่วนซ้อนเส้น ป้องกันการอ่านสับสนเป็นเศษเกิน',
            'เปลี่ยนคำอธิบายผลลัพธ์ระหว่างทำตามค่าจริงเป็น “ก่อนแปลงเป็นจำนวนคละ”, “ก่อนแปลงเป็นจำนวนเต็ม”, “ก่อนย่อ” หรือ “รวมได้”',
            'เพิ่มตัวตรวจโครงสร้างจำนวนคละและข้อความขั้นกลาง เพื่อป้องกันการถอยกลับของรูปแบบเฉลย',
        ],
    },
    {
        version: 'v1.226.3 (ใบงานเศษส่วน — เฉลยครบและอ่านจำนวนคละชัดเจน)',
        date: '27 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เปลี่ยนการแสดงเศษส่วนเป็นตัวเศษซ้อนเส้นตัวส่วน และแยกจำนวนเต็มออกจากเศษส่วนในจำนวนคละให้อ่านไม่สับสนกับเศษเกิน',
            'เติมเฉลยให้ทุกช่องระหว่างทำ ได้แก่ ตัวเศษ ตัวส่วน ค่าก่อนย่อ ส่วนจำนวนเต็ม ส่วนเศษ และการทดหรือยืม โดยไม่เปลี่ยนขนาดใบงาน',
            'ตัดตัวตั้งบวกแบบ d/d ออกจากคลัง เพื่อให้โจทย์เศษส่วนตัวส่วนเท่ากันเป็นธรรมชาติสำหรับนักเรียน ป.4',
        ],
    },
    {
        version: 'v1.226.2 (ใบงานคลังเศษส่วน ป.4 — ระบายภาพและเติมคำตอบ)',
        date: '27 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรดใบงานคู่ math-fraction-hub ให้ครบ 8 กิจกรรม: ระบาย อ่านภาพ เปรียบเทียบ บวกลบ จำนวนเต็มกับเศษส่วน และจำนวนคละ',
            'เพิ่มแท่งเศษส่วน SVG ที่แบ่งช่องเท่ากันจริง พร้อมเฉลยลาย hatch สำหรับงานพิมพ์ขาวดำ และปรับอัตโนมัติเป็น 6 ข้อภาพใหญ่หรือ 8 ข้อคำนวณ',
            'เพิ่มระดับตัวส่วน 2–5, 2–8 และ 2–12 พร้อม validator ตรวจคำตอบ ภาพ และความไม่ซ้ำข้ามหน้า 300 seed',
        ],
    },
    {
        version: 'v1.226.1 (ระบบเสียงยืนยันธุรกรรมส่วนกลาง)',
        date: '27 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'รวมเสียงธนาคารพอเพียง ธนาคารขยะ คะแนนความดี และแลกรางวัลไว้ในคิว FIFO ส่วนกลาง พร้อมเก็บ utterance จนอ่านจบ',
            'เพิ่มคำอ่านจำนวนเต็มภาษาไทยระดับหลักล้าน และแบ่งข้อความยืนยันเป็นช่วงสั้นเพื่อป้องกัน Chromium ตัดเสียงกลางประโยค',
            'หน้าต่างยืนยันรอเสียงจบก่อนปิด รองรับรายการเพิ่ม/หัก และแก้ยอดคะแนนความดีคงเหลือจากประวัติจริง',
        ],
    },
    {
        version: 'v1.226.0 (ชุดใบงานเติมคำและระบายสี 4 วิชา)',
        date: '24 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มสื่อสรุปความรู้และฝึกสั้น 4 หน่วย: แรงและการเคลื่อนที่, ทิศและแผนที่, Weather and Seasons และคำพ้องเสียง',
            'เพิ่มใบงาน A4 หน่วยละ 3 หน้า ประกอบด้วยใบสรุปสี ใบเติมคำ/ระบายสี และใบประยุกต์ พร้อมเฉลยทีละข้อและระบบบันทึกชุด',
            'เพิ่มเอนจิน color-fill กลางสำหรับภาพ SVG ต้นฉบับ การพิมพ์ และพื้นที่เขียนที่ใช้ร่วมกันทุกวิชา',
        ],
    },
    {
        version: 'v1.225.1 (ธนาคารขยะ — รางวัลสำหรับนักเรียน)',
        date: '20 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มหัวข้อรางวัลสำหรับนักเรียนในหน้าผลการดำเนินงานธนาคารขยะ พร้อมภาพ จำนวนคงเหลือ และแต้มที่ใช้แลก',
            'เชื่อมรายการกับคลังรางวัลเดิมผ่าน rewardsService ทำให้แก้ภาพหรือเปิด/ปิดรางวัลจากหลังบ้านแล้วหน้าผลการดำเนินงานอัปเดตตามอัตโนมัติ',
        ],
    },
    {
        version: 'v1.225.0 (ธนาคารขยะ — หน้าผลการดำเนินงานสาธารณะ)',
        date: '20 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มหน้า /waste-bank/results สำหรับนำเสนอ KPI กระบวนการ กราฟ นักเรียน Top 10 ภาพกิจกรรมจริง และ QR Code โดยไม่ต้องเข้าสู่ระบบ',
            'เพิ่มแท็บหลังบ้านให้แอดมินแก้ข้อความ อัปโหลดหลายภาพ แยกหมวด จัดลำดับ และควบคุมสถานะร่าง/เผยแพร่',
            'เพิ่ม aggregate RPC แบบจำกัดข้อมูล ตารางรายงาน/แกลเลอรี่ private storage และ RLS ที่เปิดเฉพาะข้อมูลภาคเรียนปัจจุบันต่อสาธารณะ',
        ],
    },
    {
        version: 'v1.224.0 (สื่อและใบงาน — Evidence-backed Preference Learning)',
        date: '20 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'แยกโปรไฟล์ความชอบสื่อการสอนและใบงาน โดยให้กฎความถูกต้อง หลักสูตร และ repository contract มีอำนาจสูงกว่า preference เสมอ',
            'เพิ่มหลักฐานแบบ append-only: ครั้งแรกเป็น candidate ครั้งที่สองจากงานอิสระเป็น proposal และต้องได้รับอนุมัติก่อนเลื่อนเป็นกฎถาวร',
            'เพิ่มคำสั่ง compare:learning-artifact สำหรับภาพก่อน–หลัง visual diff, metrics และ checksum ที่ viewport สื่อ 3 ขนาดหรือ A4 screen/print',
        ],
    },
    {
        version: 'v1.223.0 (Game Dev Quality Gate — Generator, Playwright และ CI)',
        date: '19 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ยกระดับทักษะ kampai-game-dev เป็น workflow Discover → Design → Scaffold → Implement → Verify → Document → Ship พร้อม quality contract แยกตามเกมมาตรฐาน, versus, orientation และ AR',
            'เพิ่ม create:game generator, static verifier แบบ strict/JSON, Playwright browser gate 3 viewport/2 รอบ, regression tooling และ GitHub Actions artifacts สำหรับเกมที่เปลี่ยน',
            'อัปเดต templates ให้ restart โดยไม่ reload, เรียก beginRound ทุกครั้ง, มี browser hooks, reduced-motion/focus-visible และปรับปุ่มเสียง KAMPAI SDK เป็นขั้นต่ำ 44×44px',
        ],
    },
    {
        version: 'v1.222.0 (สื่อการสอน — 🪐 ระบบสุริยะ 3 มิติ Solar System 3D Lab & Dual-Track Worksheet)',
        date: '19 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มสื่อการสอนวิทยาศาสตร์และดาราศาสตร์ 3 มิติ (ว 3.1 ป.4–ป.6) ภายใต้ public/games/science/solar-system-3d-media.html พร้อมปก 16:9 1280×720 และผ่าน verify:media ครบถ้วน',
            'โหมดสำรวจ 3D: Three.js OrbitControls, ปรับความเร็วกาลเวลา, ผ่าดูโครงสร้างภายในดาวเคราะห์ (Cross-Section Slicer), เรียงแถวเปรียบเทียบขนาด (Scale Alignment), ข้างขึ้น-ข้างแรม 8 เฟส, คำนวณการเดินทางความเร็วแสง (Speed of Light Trip) และสารานุกรมอวกาศ 3 มิติพร้อมเสียงอ่านภาษาไทย (TTS)',
            'โหมดภารกิจควิซ 3D (Practice Mode): คำถาม 9 ข้อตามตัวชี้วัดหลักสูตรแกนกลาง รองรับการคลิกเลือกดาว 3 มิติในอวกาศและปุ่มตัวเลือก พร้อมเฉลยละเอียดและเสียงเอฟเฟกต์ตอบรับ',
            'สร้างใบงานพิมพ์คู่สื่อ Dual-track: solar-system-3d-worksheet.html รองรับโหมดฝึก 5/8/10 ข้อ, สุ่มโจทย์ 4 ทักษะ, scaffold แสดงวิธีคิด, เฉลยครู และผ่าน verify:worksheet 16/16 Checks',
        ],
    },
    {
        version: 'v1.221.0 (วิทยาศาสตร์ — Maglev Rush รถไฟแม่เหล็กความเร็วสูง)',
        date: '18 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'สร้างเกมโฟลเดอร์ 5 ไฟล์ Maglev Rush (วิทยาศาสตร์ ป.1-6 เรื่องแรงและแม่เหล็ก ว 2.2) พร้อมระบบเรนเดอร์ 2.5D Pseudo-3D Canvas 60fps',
            'ระบบสลับขั้วแม่เหล็ก N/S: ขั้วเหมือนกันผลักกันสร้างแรงผลักเทอร์โบ (180-480 km/h) และระบบฟิสิกส์ดูดเก็บสารแม่เหล็ก (เหล็ก, นิกเกิล, โคบอลต์)',
            'ระบบเบรกแม่เหล็กไฟฟ้า (Eddy Current Brake) พร้อมควิซชานชาลาสถานี, เชื่อมต่อ KampaiVersus ครบ 3 โหมด (เดี่ยว, 2 คนบนเครื่องเดียวกัน, ออนไลน์), ภาพปก 16:9 1280×720 และผ่าน verify:game 11/11 Checks',
        ],
    },
    {
        version: 'v1.220.9 (Educational Hub — ชุดเรียนพร้อมสอนเป็นหมวดปกติ)',
        date: '18 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ย้ายชุดเรียนพร้อมสอนจากหมวดสังเคราะห์ที่ล็อกไว้บนสุดเป็นแถวจริงใน educational_hub_categories ผ่าน migration 464',
            'แอดมินลากหรือกดลูกศรย้ายชุดเรียนพร้อมสอนไปตำแหน่งใดก็ได้ และบันทึก sort_order ร่วมกับหมวดอื่นแบบเดียวกัน',
            'คงการโหลดเนื้อหาชุดเรียนจาก lessonPacksService และผูกจำนวนรายการเข้ากับ id ของหมวดจริง โดยไม่ query รายการ Educational Hub ซ้ำ',
        ],
    },
    {
        version: 'v1.220.9 (ใบงานเกม 24 — สุ่มหลากหลายและหารลงตัว)',
        date: '18 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ขยายคลังเกม 24 เป็น 120 ชุด canonical ไม่ซ้ำ แบ่ง 4 หัวข้อหัวข้อละ 30 ข้อ และลดโจทย์ที่มีเลข 1 เหลือไม่เกิน 20% ต่อหน้า',
            'เพิ่มตัวเลือกโจทย์แบบมีโควตา: การหารลงตัว 1–2 ข้อในหน้า 5 ข้อ หรือ 2–3 ข้อในหน้า 10 ข้อ พร้อมไม่ซ้ำข้ามหน้า',
            'เพิ่ม solver และ validator ที่บังคับให้ทุกผลลัพธ์ระหว่างทางเป็นจำนวนเต็มบวก ใช้เลขครบ และปฏิเสธ operation เติมเงื่อนไข',
        ],
    },
    {
        version: 'v1.220.8 (Educational Hub — เมนูหมวดแบบ compact)',
        date: '18 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เปลี่ยนแถบชิปแนวนอนเป็นปุ่มเลือกหมวดแบบ compact และ dialog รายการแบบ responsive จึงไม่ต้องเลื่อนหรือลากเมาส์ยาวไปทางขวา',
            'แอดมินจัดลำดับใน dialog แนวตั้งด้วยการลากหรือปุ่มขึ้นลง โดยแก้ลำดับร่างก่อนกดบันทึก และล็อกชุดเรียนพร้อมสอนไว้บนสุด',
            'ตรวจจำนวนแถวที่อัปเดตและอ่านลำดับกลับจากเซิร์ฟเวอร์ก่อนแจ้งสำเร็จ เพื่อป้องกันลำดับดีดกลับเมื่อ RLS หรือการบันทึกไม่สำเร็จ',
        ],
    },
    {
        version: 'v1.220.7 (ใบงานหารยาว — กระจายแถวเต็มพื้นที่เขียน)',
        date: '18 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'เปลี่ยนพื้นที่ทำหารยาวเป็น grid ยืดเต็มการ์ด และแบ่งความสูงเท่า ๆ กันตามจำนวนแถวคำนวณจริงของแต่ละโจทย์',
            'เพิ่มระยะเขียนระหว่างผลคูณ เส้นลบ เศษ และเลขดึงลง โดยยังรักษาระยะขั้นต่ำสำหรับโจทย์ยาว 6 หลักไม่ให้ล้น A4',
            'คงจำนวน 8 ข้อสำหรับตัวตั้ง 2–3 หลัก และ 6 ข้อสำหรับตัวตั้ง 4–6 หลัก พร้อมตำแหน่งเฉลยเดิม',
        ],
    },
    {
        version: 'v1.220.6 (ใบงานหารยาว — พื้นที่เขียนตามจำนวนหลัก)',
        date: '18 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'ขยายระยะบรรทัดผลคูณ ผลลบ เศษ และเลขที่ดึงลง ให้เหมาะกับลายมือนักเรียนโดยคำนวณจากจำนวนขั้นหารจริง',
            'ปรับจำนวนข้ออัตโนมัติ: ตัวตั้ง 2–3 หลักใช้ 8 ข้อ ส่วนตัวตั้ง 4–6 หลักและโหมดผสมใช้ 6 ข้อต่อหน้าแบบ 2 × 3',
            'คง deterministic seed, saved set, teaching modes และเฉลยทีละข้อ โดยจำนวนข้อใน config และชื่อชุดตรงกับใบงานจริง',
        ],
    },
    {
        version: 'v1.220.5 (Sci-Lab Defender — AR วันวิทย์)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'สร้างและแก้ไขเกม AR วิทยาศาสตร์ "🧪 Sci-Lab Defender (AR วันวิทย์)" ผสาน 3 ฐานกิจกรรมวันวิทยาศาสตร์ (สสารและเคมี, แสงและพลังงาน, อวกาศและดาราศาสตร์ Fever Time)',
            'รองรับระบบตรวจจับมือ MediaPipe Hands (KampaiHands Engine) + One Euro Filter ปลายนิ้วแม่นยำ พร้อมระบบ Tap/Touch Fallback 100%',
            'เชื่อมต่อระบบคะแนน KAMPAI SDK, Leaderboard โรงเรียน, โหมด Versus ดวล 2 คน และภาพปก 16:9 1280×720 (migration 463)',
        ],
    },
    {
        version: 'v1.220.4 (ใบงานเศษส่วนแบบภาพ ป.4–5)',
        date: '17 ส.ค. 2569',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรด fraction-pieces-worksheet เป็นเครื่องมือสร้างใบงาน SVG แบบสุ่ม 10 ทักษะ: อ่าน/เขียน โยงคำ ระบายสี วาดรูป เปรียบเทียบ เศษส่วนเท่ากัน เส้นจำนวน จำนวนคละ คำนวณ และนักสืบเหตุผล',
            'แยกโจทย์ตามตัวชี้วัด ป.4–ป.5 รองรับ 1–10 หน้าและ 6/8 ข้อต่อหน้า พร้อม saved set, deterministic seed, เฉลยทีละข้อ และโหมดการสอนกลาง',
            'เพิ่ม migration 462 อัปเดต catalog/ตัวชี้วัด และตัวตรวจภาพว่าจำนวนส่วนเท่ากัน จำนวนที่ระบายตรงตัวเศษ และคลังมีอย่างน้อย 80 ข้อต่อหัวข้อ',
        ],
    },
    {
        version: 'v1.220.3 (แผนบูรณาการ — รายการตัวชี้วัดละเอียด)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'แตกหัวข้อหลักสูตร ป.4 เป็นหนึ่งรายการต่อตัวชี้วัด พร้อมย้ายสถานะ โน้ต และลิงก์หน่วยบูรณาการเดิมไปยังรายการลูก',
            'จัดรายการแบบ accordion สาระ → มาตรฐาน → ตัวชี้วัด และแยกหัวข้อส่วนตัวไว้ท้ายวิชา',
            'ไฮไลต์รายการที่สอนแล้วด้วยสีเขียวทั้งแถว และเพิ่มสรุปสอนแล้วแบบขยายดูรายวิชาด้านบน',
        ],
    },
    {
        version: 'v1.220.2 (แผนบูรณาการ — แก้ตั้งและตรวจ PIN บน Supabase)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'แก้ RPC ตั้ง/ตรวจ PIN ให้เรียก extensions.gen_salt และ extensions.crypt ตาม schema จริงของ hosted Supabase',
            'คง SECURITY DEFINER search_path แบบจำกัดไว้ที่ public และ qualify ฟังก์ชันเข้ารหัสโดยตรงเพื่อความปลอดภัย',
        ],
    },
    {
        version: 'v1.220.1 (แผนการสอนบูรณาการ ป.4 ส่วนตัว)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มหน้า /teacher/integrated-plan เป็น Do List ส่วนตัวครบ 8 กลุ่มสาระ สร้างหัวข้อจากมาตรฐานและตัวชี้วัดหลักสูตรแกนกลาง ป.4 ที่มีอยู่จริง',
            'ติดตามสถานะ ยังไม่สอน/กำลังสอน/สอนแล้ว พร้อมค้นหา กรอง สรุปความคืบหน้า เพิ่มหัวข้อส่วนตัว และสร้างหน่วยบูรณาการข้ามวิชา',
            'ทางเข้าลับจากการกดรูปเจ้าของคลังครู 5 ครั้ง ใช้บัญชีครู + PIN 6 หลักแบบ hash/lockout และ RLS แยกข้อมูลตาม owner_staff_id',
        ],
    },
    {
        version: 'v1.220.0 (ใบงานเกม 24 — สมการพื้นฐานและโจทย์ไม่ซ้ำ)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับคลังใบงานเกม 24 เป็น 40 ชุดไม่ซ้ำ แบ่ง 4 ทักษะทักษะละ 10 ข้อ และใช้เลขทั้ง 4 ตัวครบในสมการพื้นฐาน',
            'ตัดโจทย์ที่เติมเลขด้วย ×1, หารเลขตัวเอง หรือ ±0 พร้อมจำกัดขั้นตอนระหว่างทางเป็นจำนวนเต็มบวก',
            'เพิ่มตัวตรวจอัตโนมัติสำหรับผลลัพธ์ 24 การใช้เลขครบ canonical key ไม่ซ้ำ และจำนวนโจทย์ต่อหัวข้อ พร้อมบันทึกกฎทั่วไปใน kampai-worksheet-builder skill',
        ],
    },
    {
        version: 'v1.219.9 (ธนาคารขยะและธนาคารความดี — เสียงแจ้งคะแนน)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'หน้า /admin/dashboard/waste-bank อ่านชื่อจริง คะแนนจากการฝากล่าสุด และคะแนนขยะสะสมหลังบันทึก พร้อมการ์ดยืนยันตัวเลขขนาดใหญ่กลางจอ',
            'หน้า /admin/dashboard/conduct อ่านชื่อจริง คะแนนความดีล่าสุด และคะแนนความดีสุทธิสะสมของปีการศึกษาที่เลือกหลังบวกคะแนนสำเร็จ',
            'ใช้เสียงไทยจากเบราว์เซอร์แบบ optional ยกเลิกเสียงเก่าก่อนอ่านรายการใหม่ และการ์ดปิดอัตโนมัติใน 5 วินาที; รายการหัก/ลบและบันทึกหลายคนคงพฤติกรรมเดิม',
        ],
    },
    {
        version: 'v1.219.8 (Rewards — แลกรางวัลด้วยแต้มขยะและคะแนนความดี)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'รางวัลกำหนดราคาได้ 3 แบบ: แต้มธนาคารขยะล้วน คะแนนความดีล้วน หรือจำนวนตายตัวจากทั้งสองกระเป๋า โดยรางวัลเดิมย้ายเป็นแต้มขยะล้วนแบบ backward compatible',
            'คะแนนความดีคงเหลือคำนวณจาก add ลบ deduct ของปีการศึกษาปัจจุบัน หักเฉพาะคำขอ pending/approved และคืนสิทธิ์อัตโนมัติเมื่อปฏิเสธโดยไม่ลบประวัติความดี',
            'หน้าตรวจยอด แลก เป้าหมาย ประวัติ QR และอนุมัติ แสดงยอดสะสม/คงเหลือและต้นทุนสองกระเป๋า พร้อม RPC lock นักเรียนและรางวัลเพื่อกันใช้คะแนนเกินยอดพร้อมกัน',
            'Security hardening: migration 458 revoke anon จาก can_approve/approve/reject RPC โดยคงเฉพาะ lookup/history/claim ที่เปิดสำหรับรหัสนักเรียน',
        ],
    },
    {
        version: 'v1.219.7 (Thai Vocab Hub — pilot ภาพคำราชาศัพท์)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มภาพประกอบสมจริง 25 คำในหมวดคำราชาศัพท์: ผู้เรียนเห็นคำและคำอ่านก่อน แล้วจึงกดเปิดภาพเพื่อเชื่อมความหมายอย่างเป็นรูปธรรม',
            'มีทั้งแท็บภาพประกอบและปุ่มดูภาพในบัตรคำ/กริด พร้อมปิดด้วย Esc และ fallback เมื่อภาพโหลดไม่สำเร็จ โดยไม่กระทบระบบคะแนน',
            'เพิ่ม image_url/image_alt ใน source, seed, export, lazy RPC และ validator รวมถึงรายงาน CSV สำหรับครูตรวจภาพ; migration 20260813052859 อัปเดต game_docs เป็น v2.2.0',
        ],
    },
    {
        version: 'v1.217.1 (Thai Vocab Hub — กรองคำศัพท์ให้ตรงหมวด)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'กักกันคำจากชุดขยาย ป.4 ที่ยืมข้ามหมวด 800 รายการ ทำให้ผู้เรียนเห็นเฉพาะ 2,400 คำที่ผ่านการตรวจหมวด',
            'เพิ่มสถานะ approved/quarantined, เหตุผลตรวจทาน, หลักฐานหมวด และเหตุผลคำซ้ำใน JSON, DB และ lazy RPC',
            'เพิ่ม validator เชิงโครงสร้างและรายงาน CSV สำหรับครูสุ่มตรวจ ก่อนเติมคำทดแทนให้กลับครบ 3,200 คำ',
            'migration 20260813031018 อัปเดต game_docs เป็น v2.1.0',
        ],
    },
    {
        version: 'v1.219.6 (ธนาคารพอเพียง — เสียงแจ้งยอดและการ์ดยืนยันฝากเงิน)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'หน้า /admin/dashboard/savings-bank อ่านเสียงภาษาไทยหลังฝากสำเร็จ โดยแจ้งเฉพาะชื่อจริง ยอดฝากล่าสุด และยอดเงินสะสม และไม่กระทบการบันทึกหากอุปกรณ์ไม่มีระบบเสียง',
            'เพิ่มการ์ดยืนยันกลางจอพร้อมรูปและชื่อนักเรียน แสดงยอดฝากล่าสุดกับยอดสะสมเป็นตัวเลขขนาดใหญ่ ปิดอัตโนมัติใน 5 วินาที และรองรับโหมดสแกนต่อเนื่องโดยไม่เปิดหน้าต่างซ้อนกัน',
        ],
    },
    {
        version: 'v1.219.5 (Educational Hub — แอดมินจัดลำดับชิปหมวดหมู่)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'หน้า /h/:identifier เพิ่ม grip บนชิปหมวดหมู่สำหรับแอดมิน ลากซ้าย–ขวาเพื่อกำหนดหมวดที่แสดงก่อน–หลังได้โดยตรงจากแถบหมวด',
            'บันทึกลำดับใหม่ลง educational_hub_categories.sort_order ผ่าน educationalHubService และ invalidate cache ให้ลำดับใหม่มีผลทุกเครื่อง',
            'ผู้ใช้ทั่วไปไม่เห็นเครื่องมือจัดลำดับ และหมวดระบบชุดเรียนพร้อมสอนยังปักซ้ายสุดเพราะเป็นหมวดสังเคราะห์นอกตารางหมวดหมู่',
        ],
    },
    {
        version: 'v1.219.4 (Educational Hub — ย้ายข้อมูลนักเรียนขึ้น Hero)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'หน้า /h/:identifier ปรับ Hero เป็น responsive split layout: ข้อมูลครูอยู่ซ้าย และการ์ดสรุปนักเรียน GamificationHub ใช้พื้นที่ว่างด้านขวาบน desktop',
            'มือถือและแท็บเล็ตเรียงข้อมูลครูกับการ์ดนักเรียนแนวตั้งอัตโนมัติ โดยยังคง compact spacing และกรอบ max-w-7xl',
            'พาเนลอันดับ เหรียญ ภารกิจ และคู่หู render ผ่าน optional panelTargetId ไปใต้แถบหมวดหมู่ จึงเปิดรายละเอียดได้โดยไม่ทำให้ Hero สูงกระโดด',
        ],
    },
    {
        version: 'v1.219.3 (ปรับบรรทัด "ตอบ" ไปจัดวางทางฝั่งซ้าย ใต้ตำแหน่งตัวหาร พอดีเป๊ะ)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุง public/games/math/division-worksheet.html ปรับสไตล์บรรทัด .ans ("ตอบ _____") ให้จัดวางทางฝั่งซ้ายของช่องการ์ด (justify-content: flex-start)',
            'เข้ากับพื้นที่ว่างใต้ตัวหารฝั่งซ้ายของโครงสร้างตั้งหารยาวพอดี ไม่ทับซ้อนกับขั้นตอนตั้งหารที่เฉียงลงทางฝั่งขวา 100%',
        ],
    },
    {
        version: 'v1.219.2 (ปรับย้ายบรรทัด "ตอบ" ชิดขวา และปรับระยะบรรทัดหารยาว ป้องกันข้อความซ้อนทับกัน 100%)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุง public/games/math/division-worksheet.html ปรับสไตล์บรรทัด .ans ("ตอบ _____") ให้ขยับไปจัดวางชิดขวาของช่องการ์ดใบงาน (justify-content: flex-end)',
            'ปรับคำนวณความสูงบรรทัดคำนวณตั้งหารยาว (rowHeight) ให้กระชับพอดีกับการ์ด ช่วยไม่ให้ตัวเลขลบลดหลั่นมาทับช่องเขียนตอบ 100%',
        ],
    },
    {
        version: 'v1.219.1 (เพิ่มเส้นขีดใต้ตัวเลขทุกบรรทัดในการตั้งหารยาว และเส้นคู่ใต้เศษสุดท้าย)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุง public/games/math/division-worksheet.html เพิ่มเส้นขีดใต้ตัวเลขให้ครบถ้วนทุกบรรทัดวิธีคำนวณ (บรรทัดลบ .ld-product มีเส้นเดี่ยว, บรรทัดดึง/เศษย่อย .ld-partial มีเส้นขีดใต้, และบรรทัดเศษสุดท้าย .ld-final-remainder มีเส้นขีดใต้คู่ขนาน 2 เส้น)',
            'ตรงตามมาตรฐานรูปแบบการเขียนตั้งหารยาว สสวท. ช่วยให้นักเรียนเห็นตำแหน่งคำนวณชัดเจนและเป็นระเบียบสวยงาม',
        ],
    },
    {
        version: 'v1.219.0 (ยกระดับใบงานการหารยาว ป.6 ให้ตรงตามตัวชี้วัด ค 1.1 ป.6/1 และ ป.6/7 สมบูรณ์แบบ)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุง public/games/math/division-worksheet.html เพิ่มหัวข้อฝึกทักษะ ป.6 ตรงตามตัวชี้วัด สพฐ. 6 รูปแบบ (หารทศนิยมด้วยทศนิยม, หารทศนิยมด้วยจำนวนนับ, หารเศษส่วน/จำนวนคละ, หารยาวไม่เกิน 6 หลัก, โจทย์ปัญหาการหารระคน, และผสมทุกทักษะ ป.6)',
            'อัปเดตแท็กและป้ายตัวชี้วัดส่วนหัวใบงานเป็น ค 1.1 ป.6/1 และ ค 1.1 ป.6/7 ตรงตามหลักสูตรแกนกลางคณิตศาสตร์',
            'ปรับระบบสุ่มโจทย์แบบ Deterministic RNG รับประกันความถูกต้องตามโครงสร้างการตั้งหารจริง และไม่ซ้ำข้อในทุกชุดใบงาน',
        ],
    },
    {
        version: 'v1.218.9 (ปรับปรุงใบงานหาร 2 ในใจ เพิ่มระดับความยาก 1-6 หลัก และแก้บรรทัดตกหล่น)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุง public/games/math/divide-by-2-worksheet.html เพิ่มตัวเลือกระดับความยาก 5 ระดับ (1 หลัก, 2 หลัก เช่น 48/60, 3 หลัก เช่น 150/160, 4–6 หลัก เช่น 1,200/48,000, และผสมทุกระดับ)',
            'แก้ปัญหาตัวหนังสือลอยและตกบรรทัด โดยปรับโครงสร้างแสดงผลเป็น 2 บรรทัดวิธีทำ (คิดแบ่งครึ่ง และ ตรวจคำตอบ) + 1 บรรทัดสรุปผล จัดวางตรงเส้นจุดประเป๊ะ 100%',
            'ขยายคลังโจทย์รวมเป็น 120+ ข้อ และใช้ระบบ selectAllPageItems รับประกันว่าจะไม่มีโจทย์ซ้ำกันเลยในใบงานแต่ละชุด (หน้า 1, 2, 3)',
        ],
    },
    {
        version: 'v1.218.8 (ปรับเฉลยบรรทัดสรุปเป็นสีแดง และขยายขนาดใหญ่เป็นพิเศษ)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุง public/games/worksheet-topic.css เปลี่ยนสีฟอนต์บรรทัดสรุปผลตอบ .answer-fill เป็นสีแดงเข้ม (#b42318) โทนเดียวกับขั้นวิธีทำ',
            'ขยายขนาดฟอนต์เฉลยบรรทัดสรุปเป็น 11.5pt (โหมด 10 ข้อ) และ 13.5pt (โหมด 5 ข้อ) ให้ใหญ่และโดดเด่นกว่าบรรทัดวิธีคิดอย่างชัดเจน',
        ],
    },
    {
        version: 'v1.218.7 (เพิ่มขนาดตัวอักษรเฉลยให้ใหญ่ คมชัด อ่านง่ายยิ่งขึ้น)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุง public/games/worksheet-topic.css เพิ่มขนาดตัวอักษรเฉลย .work-fill เป็น 10.2pt และ .answer-fill เป็น 10.8pt (โหมด 5 ข้อขยายใหญ่เป็น 12.5pt)',
            'ปรับ font-weight เป็น 800 (Bold) พร้อมปรับความสูงบรรทัดเป็น 6.2mm ให้ตัวเลขเฉลยโดดเด่น อ่านง่ายชัดเจนจากระยะไกล',
            'เพิ่มสีพื้นหลังไฮไลต์เขียวอ่อนสดใส (#f0fdf4) ให้กับข้อที่กำลังเปิดเฉลย .q.reveal-current',
        ],
    },
    {
        version: 'v1.218.6 (แก้ไขปัญหาเฉลยซ้อนทับกันและการจัดวางช่องในใบงานเกม 24)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุง public/games/worksheet-topic.css ปรับความสูงบรรทัดคำนวณ .calc-line เป็น 5.8mm และคุม overflow ให้กับ .q-work-block ป้องกันการเกยทับช่องสรุปคำตอบ',
            'อัปเดต renderQuestion ใน public/games/math/math-24-worksheet.html แสดง 2 บรรทัดวิธีทำขั้นที่ 1-2 และ 1 บรรทัดสรุปผลสมการสุดท้าย',
            'จัดระยะขอบ padding และความสูงบรรทัดใหม่ทั้งหมด ป้องกันตัวหนังสือเบียดหรือทับกันในโหมด 10 ข้อบน A4 คมชัดสวยงาม 100%',
        ],
    },
    {
        version: 'v1.218.5 (แก้ไขปัญหาการแสดงผลตัวเลขเฉลยเมื่อกดเปิดเฉลย)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุง public/games/worksheet-topic.js ให้สลับคลาส show-answers บน document.body และ reveal-answer บนการ์ดคำถามแบบซิงก์กัน 100%',
            'อัปเดต public/games/worksheet-topic.css เพิ่มความสำคัญ CSS Specificity และ !important ให้กับ .work-fill, .answer-fill, .teacher-answer',
            'แก้ไขปัญหาตัวเลขเฉลยไม่เปลี่ยนสีเมื่อกดเฉลย ให้แสดงสีแดงเข้ม (#b42318) และสีเขียวเข้ม (#086c5c) คมชัดอ่านง่ายทุกเครื่อง',
        ],
    },
    {
        version: 'v1.218.4 (ปรับปรุงระบบสุ่มคำถาม ห้ามซ้ำคำถามกันในชุดใบงานเดียวกัน)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุงระบบสุ่มเลือกโจทย์ selectAllPageItems ใน public/games/worksheet-topic.js ให้สุ่มจัดคิวคำถามจากคลังรวมแบบไม่ซ้ำ (Unique Sampling Across Pages)',
            'รับประกันว่าคำถามทุกข้อในใบงาน (หน้า 1, หน้า 2, หน้า 3) จะไม่มีข้อซ้ำกันเลยแม้แต่ข้อเดียว',
            'ขยายคลังโจทย์ใบงานเกม 24 (MATH24_ITEMS) เป็น 40 ชุดโจทย์จำนวนเต็ม ถัวเฉลี่ย 10 ข้อต่อทักษะ รองรับการพิมพ์ใบงาน 3 หน้าได้อย่างเต็มอิ่มไม่ซ้ำข้อ',
        ],
    },
    {
        version: 'v1.218.3 (ปรับโจทย์ใบงานเกม 24 เป็นรูปแบบมาตรฐาน หา 24 จาก A, B, C, D พร้อมเฉลยจำนวนเต็ม 100%)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุง MATH24_ITEMS ใน public/games/math/math-24-worksheet.html เป็นรูปแบบมาตรฐาน หา 24 จาก [ตัวเลข 4 ตัว] ทุกข้อ',
            'ตรวจสอบเฉลยคำนวณทีละขั้น (step1, step2, step3) ทั้งหมด 25 ชุดโจทย์ เป็นการคำนวณจำนวนเต็มถ้วน (Integer Arithmetic) 100% ไม่มีทศนิยมหรือเศษส่วน',
            'รับประกันผลลัพธ์คำนวณได้ 24 และใช้เลขครบทั้ง 4 ตัวทุกข้อ สมบูรณ์สำหรับนักเรียน ป.4–6',
        ],
    },
    {
        version: 'v1.218.2 (เพิ่มฟีเจอร์เฉลยทีละข้อในใบงานหัวข้อทุกวิชา)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'อัปเดต public/games/worksheet-topic.js เพิ่มระบบควบคุมเฉลยทีละข้อ (Step-by-Step Answer Reveal Navigation)',
            'เพิ่มปุ่ม ◀ ข้อก่อน, ▶ เฉลยข้อถัดไป, ตัวนับสถานะ เฉลยข้อ X / N และปุ่ม 👁 ทั้งหมด บน Toolbar ใบงานหัวข้อทุกวิชา',
            'รองรับคีย์บอร์ดลัด ปุ่มลูกศรขวา (▶) / N สำหรับเปิดข้อถัดไป และปุ่มลูกศรซ้าย (◀) / B สำหรับซ่อนข้อล่าสุด พร้อมกรอบเน้นสีประจำข้อ .q.reveal-current',
        ],
    },
    {
        version: 'v1.218.1 (แก้ไขปัญหาใบงานหัวข้อ/เกม 24 แสดงผลล้นขอบขวา)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุง public/games/worksheet-topic.css แก้ไขระบบ Grid จาก 1fr 1fr เป็น repeat(2, minmax(0, 1fr)) ป้องกันเนื้อหาการ์ดดึงคอลัมน์เกิน 50%',
            'เพิ่ม min-width: 0, table-layout: fixed และ overflow-wrap ให้กับ .questions, .q, .mini-table, .answer-line ป้องกันการ์ดล้นขอบขวาบน A4',
            'แก้ปัญหาใบงานเกม 24 (math-24-worksheet.html) และใบงานหัวข้อทุกวิชาแสดงผลเต็มแผ่น A4 สมบูรณ์',
        ],
    },
    {
        version: 'v1.218.0 (เพิ่มฟีเจอร์สมุดบันทึกขั้นตอนสร้างเกมส่วนตัว ซิงก์ตรงลง Supabase Production DB)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'สร้าง Migration 249 เพิ่มตาราง c2_custom_game_plans บน Supabase Production DB (lkpqssbqxxpasidfqhpb)',
            'เพิ่มไฟล์ public/training/construct2-ban-khamphai/my-game-steps.html สมุดบันทึกขั้นตอนสร้างเกมส่วนตัว (Custom Step Planner UI)',
            'รองรับการพิมพ์ข้อความเอง เพิ่มแถว ลบแถว ติ๊กความสำเร็จ ลากสลับลำดับแถว (Drag & Drop) และพิมพ์ออก A4',
            'ระบบ Auto-Sync สองทาง Realtime กับ Supabase Production DB สลับเครื่องเล่นเปิดมาข้อมูลก็ยังอยู่ครบ',
            'เพิ่มปุ่มเมนู 📝 บันทึกขั้นตอนสร้างเกม ใน Toolbar หน้าแรก และ Guide Bar ของบทเรียนทุกหน้า',
        ],
    },
    {
        version: 'v1.217.0 (สร้างฟีเจอร์คลังคำศัพท์ Construct 2 พร้อมเสียงอ่านภาษาไทย & ตัวอย่างเหตุการณ์ใช้งาน)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มไฟล์ public/training/construct2-ban-khamphai/glossary.html คลังคำศัพท์ C2 สมบูรณ์แบบ 50+ คำศัพท์',
            'พัฒนาคลังข้อมูล c2-glossary-data.js แบ่ง 5 หมวดหมู่ (IDE, Conditions, Actions, Behaviors, Variables) พร้อมระบุเหตุการณ์ที่ใช้ชัดเจน',
            'สร้างระบบเสียงอ่าน c2-speech.js (Speech Synthesis) รองรับปุ่ม 🔊 ฟังเสียงอธิบายภาษาไทย และ 🗣️ เสียงออกเสียงภาษาอังกฤษ',
            'เพิ่มปุ่มทางเข้า 📖 คลังคำศัพท์ C2 ใน Toolbar หน้าหลัก และ Guide Bar ในบทเรียนทุกหน้า',
        ],
    },
    {
        version: 'v1.217.0 (ใบงานการหารยาว — เลือกหลักตัวหารและตัวตั้งได้อิสระ)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'อัปเดต public/games/math/division-worksheet.html เพิ่มตัวเลือกกำหนดหลักตัวหาร (1–2 หลัก) และตัวตั้ง (2–6 หลัก รวมถึงผสม 3–6 หลัก) เช่น 20 ÷ 269, 21 ÷ 2456 และ 35 ÷ 654321',
            'เพิ่มโหมดพรีเซ็ต ป.5–ป.6 (ตัวหารไม่เกิน 2 หลัก ÷ ตัวตั้งไม่เกิน 6 หลัก ผสม) และปรับขนาดกริดอัจฉริยะ (cellWidth & rowHeight) รองรับการตั้งหาร 6 หลักได้เต็มแผ่น A4 ไม่ล้นขอบ',
            'รองรับการเซฟ/โหลด config และ URL parameters ครบถ้วน พร้อมผ่านการออดิท pnpm verify:worksheet 14/14 checks',
        ],
    },
    {
        version: 'v1.216.0 (ภาพประกอบขั้นตอนแม่นยำ 100% — 619 ภาพไม่ซ้ำใน 59 บทเรียน)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'สร้างภาพประกอบประจำขั้นตอน (Step-specific C2 Screenshots) ใหม่ทั้งหมด 301 ภาพ — แต่ละภาพแสดงหน้าต่าง C2 ที่แม่นยำตรงกับขั้นตอนนั้น (Layout View, Behaviors Dialog, Properties Panel, Event Sheet Group, Add Event Dialog, Sprite Editor, Preview Browser)',
            'ลบภาพ generic ซ้ำ (c2-behaviors.jpg, c2-event-sheet.jpg, c2-properties.jpg) ออกจากการ์ดทุกใบ — ป้องกันภาพกระจุกในบทเดียวกัน',
            'ตรวจสอบ 619 แท็ก <img> ใน 60 ไฟล์ HTML — Missing: 0 (100% pass)',
        ],
    },
    {
        version: 'v1.215.0 (เพิ่มภาพประกอบประจำขั้นตอนครบทุกการ์ด 451 ภาพใน 29 บทเรียน)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มภาพประกอบประจำขั้นตอน (Step-by-step C2 UI Screenshots) ในทุกการ์ดของ 29 บทเรียน (451 แท็กภาพ 0 missing link)',
            'แสดงผลหน้าต่าง C2 IDE UI (Event Sheet Group, Properties Inspector, Dialog Boxes, Layout Viewport) แบบตรงตามโปรเจกต์ master_v32.capx',
            'ผ่านการออดิทความสมบูรณ์และทดสอบการสร้าง Vite bundle 100%',
        ],
    },
    {
        version: 'v1.214.2 (แก้ไขภาพไอคอน C2 และตรวจสอบลิงก์ภาพประกอบทุกบทเรียน 100%)',
        date: 'ล่าสุด',
        badge: 'bg-blue-600',
        items: [
            'สร้างภาพไอคอน Construct 2 Objects (Keyboard, System, Sprite, Text, Mouse, Audio) 32px HD PNG และ c2-properties.jpg',
            'ตรวจสอบลิงก์ <img> ทุกบทเรียนผ่านสคริปต์ออดิท (154 แท็กใน 60 ไฟล์ HTML) ไม่พบรูปเสียหรือขาดหายอีกต่อไป (Missing: 0)',
            'ปรับปรุง common.css เพิ่มสไตล์และระบบ fallback สำหรับไอคอน Event Sheet',
        ],
    },
    {
        version: 'v1.214.1 (ภาพประกอบและ Visual UI ของ Construct 2 จริงทุกบทเรียน)',
        date: 'ล่าสุด',
        badge: 'bg-blue-600',
        items: [
            'เพิ่มภาพประกอบหน้าจอซอฟต์แวร์จริงของ Construct 2 (Workspace UI, Event Sheet, Properties Panel, Behaviors Dialog) ทุกบทเรียน 29 บท',
            'ปรับปรุงระบบแสดงผลการ์ดใน common.css ด้วย UI Component (c2-eventsheet, c2-properties, c2-dialog, c2-window-mockup)',
            'เพิ่มคำอธิบายขั้นตอนเมาส์คลิก (คลิกซ้าย, ดับเบิลคลิก, คลิกขวา) และการตั้งค่าอย่างละเอียด',
        ],
    },
    {
        version: 'v1.214.0 (คู่มือ Construct 2 master_v32 — 29 บทเรียน 3 ระดับ)',
        date: 'ล่าสุด',
        badge: 'bg-blue-600',
        items: [
            'ผสานคู่มือ 2 เข้ากับคู่มือบ้านคำไผ่ ขยายเป็น 29 บทเรียน 3 ระดับ (พื้นฐาน B1-B6, ระบบหลัก 01-16, ขั้นสูง A1-A7)',
            'ปรับปรุง index.html เป็นระบบ 3 แท็บระดับ ค้นหา กรองแท็ก จัดลำดับบทเรียน และ visual learning path',
            'เพิ่มคำแนะนำ 📍 ที่ไหนใน C2 และ ⚠️ ข้อผิดพลาดที่พบบ่อย ในทุกบทเรียนอ้างอิง master_v32.capx',
        ],
    },
    {
        version: 'v1.213.0 (คู่มือ Construct 2 บ้านคำไผ่)',
        date: 'ล่าสุด',
        badge: 'bg-blue-600',
        items: [
            'เพิ่มคู่มือ Construct 2 แบบจับมือทำ 8 บท พร้อมภาพ Event Sheet ภาษาไทย',
            'เพิ่มเช็กลิสต์สร้างเกมแบบโต้ตอบและหน้า Training ใหม่ของครูณัฐพงศ์ โดยไม่ทับรายการเดิม',
        ],
    },
    {
        version: 'v1.212.5 (ใบงานทั้งคลัง — บันทึกชุด + เฉลยทีละข้อ)',
        date: 'ล่าสุด',
        badge: 'bg-indigo-600',
        items: [
            'ยกระดับใบงานอังกฤษ วิทยาศาสตร์ เทคโนโลยี ภาษาไทย และการคูณ ให้บันทึก โหลด และแชร์ชุดเดิมด้วย seed ได้',
            'เพิ่มเฉลยทีละข้อ ย้อนกลับ เปิดทั้งหมด และคีย์ลัด โดยคำตอบซ่อนเริ่มต้นและไม่เปลี่ยนเลย์เอาต์ A4',
            'บังคับ contract ฟีเจอร์ใหม่ในตัวตรวจใบงานทุกไฟล์ และแก้กฎหารยาวเป็น 8 ข้อแบบ 2×4',
            'ขยายตัวเลขเฉลยและระยะบรรทัดวิธีทำของกระดานหารยาว โดยยังคงพอดี A4',
        ],
    },
    {
        version: 'v1.212.4 (ใบงานหารยาว — ตัวหารชิดเส้น + ช่องวิธีทำอัตโนมัติ)',
        date: 'ล่าสุด',
        badge: 'bg-teal-600',
        items: [
            'ลดช่องตัวหารให้เลขอยู่ชิดเส้นตั้งหารตามรูปแบบการเขียนจริง',
            'ขยายแถวแสดงวิธีทำอัตโนมัติตามจำนวนขั้น โดยคง 8 ข้อและไม่ล้น A4',
        ],
    },
    {
        version: 'v1.212.3 (ใบงานหารยาว — พื้นที่เขียนด้วยมือ)',
        date: 'ล่าสุด',
        badge: 'bg-cyan-600',
        items: [
            'ขยายช่องค่าประจำหลักเป็น 16 มม. และช่องตอบเป็น 40 มม. สำหรับลายมือนักเรียน',
            'เพิ่มความสูงแถวคำนวณแบบปรับตามจำนวนหลัก พร้อมตรวจ A4 โจทย์ 4 หลักหลายชุด',
        ],
    },
    {
        version: 'v1.212.2 (ใบงานหารยาว — บันทึกชุด + เฉลยทีละข้อ)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'ใบงานหารยาว 8 ข้อแบบ 2×4 บันทึกและโหลดชุดเดิมด้วย seed ได้อีกครั้ง',
            'เพิ่มเฉลยทีละข้อ ◀/▶, เปิดทั้งหมด และคีย์ลัด โดยคงคำตอบซ่อนเป็นค่าเริ่มต้น',
        ],
    },
    {
        version: 'v1.212.1 (HEART infographic บนหน้าเกี่ยวกับเรา)',
        date: 'ล่าสุด',
        badge: 'bg-rose-600',
        items: [
            'แทรกอินโฟกราฟิก HEART Model (`/images/heart-model-infographic.png`) ในหน้า About ใต้หัวข้อนวัตกรรมการบริหาร',
            'รายงานลดภาระงานครูใช้ภาพ curated เดียวกัน (ไม่ทับด้วยภาพ PIL อัตโนมัติ)',
        ],
    },
    {
        version: 'v1.212.0 (HEART Model — แทน GPS บนหน้าเกี่ยวกับเรา)',
        date: '',
        badge: 'bg-rose-700',
        items: [
            'หน้า About: แทน GPS-Model ด้วย HEART Model (Hub · Ease · Activate · Relate · Track) จากสถาปัตยกรรมเว็บโรงเรียน',
            'อัปเดตคำอธิบาย PDCA ให้ขับเคลื่อน HEART เพื่อคืนเวลาครู — ลบเนื้อหา Good Governance / Participation / System Approach เดิม',
        ],
    },
    {
        version: 'v1.211.0 (Universal LPC Character Importer)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'คลังตัวละครหลังบ้าน: เปิด Universal LPC Generator และนำเข้า PNG + JSON + Credits แบบครบชุด',
            'ตรวจ Complete sheet 13×21+ · map เดิน 4 ทิศ/ฟัน/แทง/ร่ายเวท/บาดเจ็บอัตโนมัติ · รองรับเฟรม 64/128/192px',
            'Migration 455 เก็บ source JSON, license และเครดิต พร้อมส่งเครดิตไปยังเกมและแสดงก่อนเริ่มเล่น',
        ],
    },
    {
        version: 'v1.210.0 (Educational Hub progressive loading)',
        date: 'ล่าสุด',
        badge: 'bg-amber-600',
        items: [
            'ย้ายชุดเรียนพร้อมสอนไปอยู่ในคลังของผู้สร้าง และย่อหน้ารวมเหลือแถบสรุปที่ deep-link เข้าหมวดโดยตรง',
            'คลังครูแสดงทีละหมวดและโหลด 24 รายการต่อครั้ง พร้อมค้นหา/กรอง/เรียง/range ฝั่ง Supabase',
            'เลิก query leaderboard แยกทุกการ์ดเกมตอนเปิดหน้าแรก ลด request fan-out ในคลังขนาดใหญ่',
        ],
    },
    {
        version: 'v1.209.0 (BAYAO harden — คืนพัสดุ · กราฟ · DOCX/PDF · tour แอดมิน)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-700',
        items: [
            'พัสดุ: โฟลว์คืนของ (จ่ายแล้ว→ขอคืน→คืนแล้ว + เติมสต็อก) · แถบแจ้งเตือนสต็อกต่ำ (mig 453)',
            'Digital Ops: KPI % ครูใช้งานดิจิทัล · กราฟ Time/Paper (recharts) · ส่งออก MD/DOCX/PDF',
            'AdminOnboardingTour 6 สเต็ป (สารบรรณ→ลา→พัสดุ→Digital Ops→คลังสื่อ)',
        ],
    },
    {
        version: 'v1.209.0 (Road Blitz Arcade Racer Game)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มเกมใหม่: 🏎️ Road Blitz (Arcade Racing 8-Bit Famicom 2D Pixel Art) — ถนนซิ่งฉากกลางวัน/กลางคืน',
            'ระบบฟิสิกส์หลบรถคู่แข่ง + ถังน้ำมันเชื้อเพลิง (Fuel Anxiety Loop) + น้ำมันลื่นไถล',
            'บูรณาการ KAMPAI SDK, Versus Mode แข่ง 2 คน (Hot-seat / Online), migration 454 & seed script',
        ],
    },
    {
        version: 'v1.208.0 (BAYAO Smart Office — พัสดุ + Digital Ops)',
        date: 'ก่อนหน้า',
        badge: 'bg-emerald-700',
        items: [
            'ระบบพัสดุ/วัสดุพื้นฐาน: ทะเบียน · ครูขอเบิก · อนุมัติตัดสต็อก (mig 452) + /teacher/supplies',
            'Digital Ops ลดภาระครู: KPI PDCA · Time/Paper metrics · Role Model · Digital Clinic · ส่งออกรายงาน Markdown',
            'Onboarding tour ครู 5 สเต็ป + แบบสำรวจความพึงพอใจระบบดิจิทัล (auto-ensure)',
            'featureCatalog / Cmd+K / สิทธิ์เมนู supplies + digital-ops',
        ],
    },
    {
        version: 'v1.207.0 (Teacher ops UX + coverage deep link)',
        date: 'ก่อนหน้า',
        badge: 'bg-blue-600',
        items: [
            'Teacher Dashboard: การ์ดงานค้าง — ตรวจการบ้าน · อนุมัติรางวัล · เตือนอัปสื่อครั้งแรก',
            'Portal ครู/ผู้ปกครอง: ปุ่มค้นหา Ctrl/Cmd+K บน top bar (เทียบเท่า AdminLayout)',
            'Deep link Coverage: /admin/dashboard/educational-hub?tab=games&coverage=1 + Cmd+K "Coverage"',
            'อัปเดต roadmap: Cmd+K/fuzzy search ขึ้น production แล้ว',
        ],
    },
    {
        version: 'v1.206.0 (Phase 16 Ops dashboard)',
        date: 'ก่อนหน้า',
        badge: 'bg-amber-600',
        items: [
            'System Overview: แดชบอร์ด Phase 16 Ops — soft-gap RPC (mig 451) · ชุดเรียน · การบ้าน · รายชื่อครู non-admin อัป',
            'เช็กลิสต์ปิด Phase 16 แบบ live + ลิงก์ไปคลังสื่อ/ครูอัปสื่อ',
            'getNonAdminUploadHabit แนบชื่อ+รูปครูจาก staff',
        ],
    },
    {
        version: 'v1.205.0 (System Overview ข้อมูลปัจจุบัน)',
        date: 'ก่อนหน้า',
        badge: 'bg-indigo-700',
        items: [
            'รีเฟรช inventory: ตาราง 143 + views 16 · migration ล่าสุด 450 (จากตัวเลขเก่า 84 / 70+)',
            'dbGroups / roadmap / sprintPlan ให้ตรงของที่ ship แล้ว vs คิวถัดไป · Phase 16 ระบุโค้ดพร้อมเหลือ ops',
            'export MD/JSON + featureCatalog notes (coverage ≈100% โฟกัส soft-gap)',
        ],
    },
    {
        version: 'v1.204.0 (บทสรุปฟีเจอร์ทั้งระบบ + แผน 1–2 ปี)',
        date: 'ก่อนหน้า',
        badge: 'bg-indigo-700',
        items: [
            'System Overview: บทสรุปฟีเจอร์ 8 โดเมน (purpose · พัฒนาต่อได้ไหม · ไอเดีย 1–2 ปี) + ค้นหา',
            'แผนพัฒนาระยะยาว 1–2 ปี ในหลังบ้าน · export MD/JSON รวม catalog · SoT ที่ featureCatalog.ts',
        ],
    },
    {
        version: 'v1.203.0 (coverage quality UX + homework attach + portal i18n)',
        date: 'ก่อนหน้า',
        badge: 'bg-indigo-700',
        items: [
            'IndicatorCoverageDialog: กรอง soft-gap (ยังไม่มีเกม/สื่อ/ใบงาน) · BatchMapper รวมสื่อ+ใบงาน + เฉพาะยังไม่ map',
            'Parent ส่งงานแนบรูป/PDF (bucket assignment-attachments · mig 450) + push แจ้งครู · YouTube auto-thumb',
            'LanguageSwitcher ใน RolePortalLayout (ครู/ผู้ปกครอง) ตาม Rule 14.34',
        ],
    },
    {
        version: 'v1.202.1 (fix coverage KPI truncation + reverse map)',
        date: 'ล่าสุด',
        badge: 'bg-teal-700',
        items: [
            'แก้ KPI coverage ที่ PostgREST ตัดที่ 1000 แถว → RPC indicator_coverage_summary (mig 449)',
            'mig 448 reverse heuristic + สคริปต์เช็ก coverage แบบ paged — จริง ~100% ของตัวชี้วัด active',
        ],
    },
    {
        version: 'v1.202.0 (360 cont: coverage heuristic, receipt, fork, stock)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-700',
        items: [
            'mig 447: heuristic map สื่อ/ใบงานที่ยังไม่มีตัวชี้วัด → เร่ง coverage',
            'ใบเสร็จบริจาค Phase 2 เบา: ออกเลข KP-พ.ศ. + /donate/receipt/:id พิมพ์ได้',
            'Parent ชุดเรียนโชว์คะแนน/ความเห็นครู · ปุ่มทำสำเนาสื่อ · แถบสต็อกรางวัล drift',
        ],
    },
    {
        version: 'v1.201.0 (roadmap 360: chat attach, conference push, trust, packs↔plans)',
        date: 'ล่าสุด',
        badge: 'bg-violet-700',
        items: [
            'Chat แนบรูป/PDF (bucket chat-attachments · mig 446) + push นัดประชุมเมื่อจอง/ยกเลิก',
            'การบ้าน: การ์ดงานรอตรวจ · เข้าเรียน/คะแนน: เตือนข้อมูลไม่ครบก่อนปพ. · footer + /privacy PDPA',
            'แผนสอนผูก lesson pack · สตูดิโอเบาจากเทมเพลตสื่อ · HubUsageInsights ยอดเปิดดู · coverage กรองช่องว่าง',
        ],
    },
    {
        version: 'v1.200.0 (Phase 16 habit + lesson packs in hub)',
        date: 'ล่าสุด',
        badge: 'bg-amber-600',
        items: [
            'โชว์ชุดเรียน (lesson packs) ใน /educational-hub และหน้าครู — CTA สื่อ→พิมพ์→เกม',
            'KPI ครู non-admin อัป 30 วัน + แถบสถิติใน /teacher/edu-hub · coverage ตัวชี้วัดใน SystemOverview',
            'มอบหมายใบงานจาก pack → /teacher/assignments · parent บันทึกฝึกแล้ว + ส่งงาน/ดูความเห็นครู',
            'ขยายคู่เกม↔สื่อดูก่อนเล่น · รีเฟรช showcase · เปิด mediaRoadmap Phase 16',
        ],
    },
    {
        version: 'v1.199.2 (long-division cover chibi refresh)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'เปลี่ยนปก `long-division-thinking-media` เป็นภาพจิบิ 16:9 แบบไม่มีคน เน้นแค่คณิตศาสตร์และหัวข้อหารยาวให้ดูเป็นสื่อการสอนชัดเจน',
            'อัปเดต asset ปกหลักเป็น `public/games/math/long-division-thinking-media-cover.png` เพื่อใช้กับสื่อ long division ตัวนี้โดยตรง',
        ],
    },
    {
        version: 'v1.199.1 (worksheet print/screen line parity)',
        date: 'ล่าสุด',
        badge: 'bg-sky-700',
        items: [
            'แก้บรรทัดเขียนขยับตอนพิมพ์: ล็อก A4 297mm เท่าจอ+พิมพ์ · เลิก space-evenly/space-between ในช่องทำโจทย์',
            'KampaiWorksheet.printA4() รอ Sarabun โหลดก่อน print · บัมพ์ cache worksheet-topic/runtime v1.199.1',
            'แก้ clock-media markup ที่ใส่ work-line ครอบทั้งข้อ · อัปเดต WORKSHEET.md §7.1',
        ],
    },
    {
        version: 'v1.199.0 (salvage orphan media/worksheets + student pet)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'ดึงไฟล์ orphan เข้า git: Batch 9–13 ใบงาน hub · Media Y/Z/AA · QR ออฟไลน์ · starter-media notes',
            'Student pet companion (437) + idle GIF · แท็บคู่หูใน GamificationHub · PlayGame ส่ง pet เข้า SDK',
            'renumber mig ชนเลขบน main → 436–445 · แก้ตัวชี้วัดโจทย์ปัญหา (436)',
        ],
    },
    {
        version: 'v1.198.0 (Phase 15 lesson packs + parent worksheets)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'ตาราง lesson_packs / lesson_pack_items (migration 435) · seed ≥30 ชุดจาก Phase 11–13 + legacy',
            'หน้า /parent/worksheets กรองใบงานและชุดเรียนตามชั้นลูก',
            'อัปเดต แผนพัฒนาคลังสื่อ.md · ปิด mediaRoadmap Phase 15 = done',
        ],
    },
    {
        version: 'v1.197.0 (Phase 14 แนะนำสื่อ + ครูอัปโหลดเอง)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'แนะนำสื่อบน /my (RPC recommend_media · migration 429) + RecommendedMedia',
            'ปุ่ม「ดูสื่อก่อน」บน PreGamePanel และการ์ดคลังเกม (edu-hub-game-media-pairs)',
            'ครูอัปสื่อ/ใบงานใน /teacher/edu-hub + W8 คู่มือ 5 นาที · ปิด Phase 14 = done',
        ],
    },
    {
        version: 'v1.196.0 (Phase 13 ป.6 + ตัวชี้วัด — 8 media+worksheet pairs)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'Phase 13: คณิต×2 · ไทย×1 · วิทย์×2 · อังกฤษ×2 · สังคม×1 สำหรับ ป.6 (migration 434)',
            'IndicatorCoverageDialog แยกเกม/สื่อ/ใบงาน + publish checklist ใน EduHubItemForm',
            'Backfill indicator_games สื่อเก่า + ปิดสถานะ mediaRoadmap Phase 13 = done',
        ],
    },
    {
        version: 'v1.195.0 (Phase 12 ป.ต้น daily-use — 10 media+worksheet pairs)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'Phase 12: ไทย×3 · คณิต×3 · อังกฤษ×2 · วิทย์×2 สำหรับ ป.1–2 (ตัวใหญ่/รอยประ · migration 433)',
            'ปิดสถานะ mediaRoadmap Phase 12 = done',
            'scripts/generate-media-phase12.mjs + apply-migration-433-phase12.mjs',
        ],
    },
    {
        version: 'v1.194.0 (Phase 11 thin subjects — 10 media+worksheet pairs)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'Phase 11: ศิลปะ×3 · การงาน×3 · เทคโนโลยี×2 · สังคม×2 (สื่อ+ใบงาน+ปก+ตัวชี้วัด · migration 432)',
            'ฝัง mediaRoadmap Phase 11–15 ใน SystemOverview · ปิดสถานะ Phase 11 = done',
            'scripts/generate-media-phase11.mjs + apply-migration-432-phase11.mjs',
        ],
    },
    {
        version: 'v1.176.0 (Mario Math Run — ฉากไหล + หลุม + มอนสเตอร์ + โหม่งบล็อก)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรด Mario Math Run (มาริโอ้ลุยโจทย์คณิต): ระบบฉากไหลอัตโนมัติ (Auto-scroller) กระโดดข้ามหลุม (Pits) หลบ/เหยียบมอนสเตอร์ (Goombas) และกระโดดโหม่งบล็อก 4 เหลี่ยมลอยฟ้าเพื่อเลือกตอบ (+ − × ÷ หรือผสม) รองรับ 1 คน และ 2 คนในหน้าจอเดียว + KampaiVersus online',
        ],
    },
    {
        version: 'v1.175.9 (vocab-hub — TTS ฟังง่ายขึ้น)',
        date: '23 ก.ค. 2569',
        badge: 'bg-sky-600',
        items: [
            'Math Question: อ่านเลขเป็นคำอังกฤษ (nine ไม่ใช่ 9) · ช้าลง · เว้นจังหวะทีละช่วง What is / เลข / plus / เลข',
        ],
    },
    {
        version: 'v1.175.8 (vocab-hub — เสียงชาย/หญิง)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'vocab-hub Math Question: ปุ่มเลือกเสียงอ่านอังกฤษ 👩 หญิง / 👨 ชาย · จำค่าในเครื่อง · กดแล้วลองฟังโจทย์ทันที',
        ],
    },
    {
        version: 'v1.175.7 (vocab-hub — ปุ่ม +−×÷ แยก)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'vocab-hub Math Question (Numbers): แยกเครื่องหมายเป็นปุ่ม + − × ÷ เลือกได้ทีละชนิดหรือผสม · ช่วงตัวเลขยังเป็น ง่าย 1–20 / กลาง 1–100',
        ],
    },
    {
        version: 'v1.175.6 (พื้นที่ — วิธีทำ 3 แถว)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'rect-area: ช่องแสดงวิธีทำ 3 แถว — 1 ขั้นต่อแถว (เช่น คางหมู: แทนค่า → รวมคู่ขนาน → ได้คำตอบ) ไม่ยัดหลาย = ในบรรทัดเดียว',
        ],
    },
    {
        version: 'v1.175.5 (ใบงานพื้นที่ — เลย์เอาต์ 5/10 ข้อ)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'rect-area: เลือก 5 ข้อ/หน้า (1 คอลัมน์ แถวสูง เขียนวิธีทำ) หรือ 10 ข้อ/หน้า (2 คอลัมน์ ฝึกเร็ว) — ค่าเริ่มต้น 5 ข้อ',
            'บันทึกชุดเก็บ config.count + ชื่อชุดอัตโนมัติมี · N ข้อ; โหมด A–B–C ใช้ window.render + worksheet-mode-five ร่วมกับเลย์เอาต์ 5 ข้อ',
        ],
    },
    {
        version: 'v1.175.4 (ชื่อชุดใบงานอัตโนมัติทุกใบงาน)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'worksheet-sets.js: buildDefaultSetTitle เป็นค่าเริ่มต้นของ mountToolbar — {ชื่อ} - {หัวข้อ} · N หน้า · ชุด k ไม่ต้องพิมพ์',
            'worksheet-topic.js ส่ง titlePrefix จาก WORKSHEET_CONFIG.title + รีเฟรชชื่อตอนสุ่ม/เปลี่ยนหัวข้อ; rect-area ใช้ titlePrefix + topicLabels',
        ],
    },
    {
        version: 'v1.175.2 (แก้ปุ่มสุ่มโจทย์ใบงาน)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'worksheet-modes.js ไม่ทับ btnRandom ด้วย render ซ้ำ seed — เรียก randomize() / KampaiTopicWorksheet.randomize() ก่อนตกแต่งโหมด',
            'กระทบทุกใบงานที่โหลด worksheet-modes (rect-area, topic hub, คูณ/หาร ฯลฯ) — bump cache worksheet-modes.js?v=1.175.2',
        ],
    },
    {
        version: 'v1.175.1 (แถวชื่อนักเรียนใบงาน — layout กลาง)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'ย้าย layout ช่องชื่อ/ชั้น/เลขที่ไป worksheet-modes.css + worksheet-topic — แถวเดียว เส้นชื่อยาว เลขที่ไม่ตกบรรทัด ใช้ร่วมทุกใบงานที่โหลด modes/topic',
            'อัปเดตแม่แบบและใบงาน standalone (คูณ/หาร ฯลฯ) ให้ใช้ markup lbl+blank เดียวกัน',
        ],
    },
    {
        version: 'v1.175.0 (บันทึกชุดใบงานบนคลาวด์)',
        date: 'ล่าสุด',
        badge: 'bg-sky-700',
        items: [
            'ตาราง worksheet_sets (migration 419) + RLS: เจ้าของ/แอดมินเขียนได้ · access=link อ่านด้วย anon เพื่อเปิด ?set= บนจอ',
            'Engine กลาง public/games/worksheet-sets.js — seed RNG (mulberry32), บันทึก/โหลด/รายการชุด, คัดลอกลิงก์; worksheet-runtime โหลดโมดูลให้ใบงาน',
            'ต่อ rect-area + worksheet-topic: toolbar บันทึกชุด / เลือกชุดของฉัน / ?set= โหลดโจทย์เดิมสำหรับเฉลยวันหลัง',
            'พอร์ทัลครู/แอดมิน: แท็บ «ชุดใบงาน» ทางลัดเปิดใบงานพร้อม ?set= (WorksheetSetsPanel + worksheet-sets.service)',
        ],
    },
    {
        version: 'v1.174.3 (คลังความรู้ทั่วไป — เทคนิค 3D Print)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มหมวด “คลังความรู้ทั่วไป” ในคลังสื่อและเกมการศึกษา พร้อมรายการบทความที่ผู้ดูแลแก้ไขสถานะและข้อมูลได้จากหลังบ้าน',
            'เพิ่มคู่มือแก้ชิ้นงาน 3D ขนาดเล็กไม่ติดฐานสำหรับ Bambu Lab A1 Mini และเครื่องพิมพ์ FDM แบบวิเคราะห์อาการและแก้ทีละขั้น',
            'ปรับคำแนะนำให้เริ่มจากโปรไฟล์เพลท/เส้น การทำความสะอาด และ Bed Leveling ก่อน พร้อม Brim 3–5 มม. การปรับอุณหภูมิทีละ 5°C และข้อควรระวังเรื่องกาว/Z-hop',
        ],
    },
    {
        version: 'v1.174.2 (attack-on-noun Three.js CDN fix)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'แก้บักเกม attack-on-noun เข้าเล่นไม่ได้: three@0.170.0/build/three.min.js คืน 404 ทำให้ THREE ไม่โหลดและสคริปต์พังตอน init',
            'เปลี่ยน CDN เป็น three@0.160.0 (UMD ที่ยังมี three.min.js) + แสดงข้อความเมื่อโหลด 3D ล้มเหลว + ใส่ <base href> กัน asset path หลุด',
            'เรียก KAMPAI.beginRound() ตอนเริ่มรอบ, เพิ่ม #kampai-result จอจบ, ผูก STAGES/SKINS จาก config.js',
        ],
    },
    {
        version: 'v1.174.1 (attack-on-noun playability & controls fix)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'แก้ไขปัญหากดเริ่มเกมไม่ได้บน Vercel/Iframe due to PointerLock permission rejection loop',
            'เพิ่มระบบควบคุมการมองและยิงด้วย Mouse Drag Fallback เมื่อไม่ได้ล็อคเมาส์',
            'เปิดใช้งานปุ่มควบคุมบนมือถือ/แท็บเล็ต (#mobile-controls, #look-pad, #joystick-base, #btn-fire, #btn-jump, #btn-zoom)',
            'แสดงตัวเลือกหมวดหมู่คำศัพท์ (#category-select) บนหน้าแรกของเกมให้ผู้เรียนเลือกเล่นได้ตามต้องการ',
        ],
    },
    {
        version: 'v1.172.6 (worksheet thumbnail simplification)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'ลดปกใบงานให้เหลือเฉพาะชื่อวิชาและชื่อเรื่องบนภาพ 16:9 สำหรับใช้เป็นปกสื่อ ไม่ใส่คำชี้แจง ช่องกรอก หรือข้อมูลสำหรับการพิมพ์',
            'คงสไตล์จิบิอุปกรณ์การเรียนโดยไม่มีตัวละครมนุษย์ เพื่อให้หัวข้ออ่านชัดในภาพตัวอย่าง',
        ],
    },
    {
        version: 'v1.172.5 (kawaii worksheet cover refresh)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'ปรับปกใบงานตัวอย่างเป็นสไตล์จิบิสีพาสเทล ใช้ดินสอ ยางลบ ไม้บรรทัด เครื่องคิดเลข และคลิปหนีบกระดาษแทนภาพคนทั้งหมด',
            'คงโครงสร้างปกใบงาน A4 พร้อมช่องข้อมูล คำชี้แจง เป้าหมายการเรียนรู้ และตารางคะแนนสำหรับงานพิมพ์',
        ],
    },
    {
        version: 'v1.174.0 (attack-on-noun story & adaptive learning)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'เพิ่ม Phase 7 โหมดเนื้อเรื่อง (Story Campaign): แผนที่ 10 ด่าน, บทสนทนา Chibi, Boss พิเศษ และศึกราชาไททัน King Titan (+1000)',
            'เพิ่ม Phase 8 ระบบ Progression: Level 1-50, XP bar, ดาว ⭐⭐⭐ ประจำด่าน, สกินตัวละคร 5 ชุด (นักรบกำแพง, เกราะ, วีรบุรุษ, ตำนาน)',
            'เพิ่ม Phase 10 Adaptive Learning (Leitner 5-Box): อัลกอริทึมสุ่มคำสอดคล้องกับความเชี่ยวชาญ, เน้นย้ำคำที่ผิดบ่อย',
            'เพิ่ม หน้าสรุปผลหลังเกม (Word Report): รายงานคำศัพท์ประจำรอบพร้อมปุ่ม 🔊 อ่านออกเสียงลักษณะนาม',
            'เพิ่ม หน้าสถิติความเชี่ยวชาญ (Analytics): กราฟแสดงผลแยกตาม 11 หมวดหมู่คำลักษณะนาม',
        ],
    },
    {
        version: 'v1.173.0 (attack-on-noun major upgrade)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'อัพเกรดเกม ผู้พิทักษ์ลักษณะนาม ครบ 6 เฟส: แก้บัก Timer + เปลี่ยนเสียงเป็น KAMPAI SDK + fix memory leak + อัพ Three.js r170',
            'เพิ่มระบบ Performance: CanvasTexture cache, Bullet pool, Shadow optimization, Distance-based update skip',
            'เพิ่ม Visual: Gradient sky, Particle effects, Combo counter, Kill feed, Camera shake, Mini-map, Game over stats',
            'เพิ่ม Educational: 3 ระดับความยาก, โหมดฝึกซ้อม, Wave/Stage system, เลือกหมวดหมู่คำ, สมุดสะสมลักษณะนาม 132 คำ',
            'เพิ่ม Gameplay: Power-ups (โล่/แช่แข็ง/กระสุนเพลิง), Fever Mode ×2, Boss Armored Titan (+500), คำอธิบายเมื่อตอบผิด',
            'เพิ่ม Mobile: Landscape warning, Touch aim assist, ปรับ UI scaling',
        ],
    },
    {
        version: 'v1.172.4 (printable worksheet cover prototype)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'เพิ่มตัวอย่างปกใบงาน A4 แนวตั้งที่มองออกเป็นใบงานทันที: ชื่อเรื่อง ช่องชื่อ–ชั้น–เลขที่ คำชี้แจง เป้าหมายการเรียนรู้ และช่องคะแนน',
            'ลดการพึ่งพาภาพครู/นักเรียน ใช้กรอบกระดาษและไอคอนเครื่องเขียนเพื่อคุมลำดับสายตาให้เหมาะกับงานพิมพ์',
        ],
    },
    {
        version: 'v1.172.3 (worksheet catalog recovery)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'ลงทะเบียนใบงานตกค้าง 6 รายการให้แสดงในคลัง พร้อมเชื่อมเจ้าของ สื่อคู่ และตัวชี้วัดผ่าน migration 412',
            'แก้ QR และตัวชี้วัดของใบงานหารยาว การคูณ พื้นที่ แผนภูมิ ภาษาไทย อังกฤษ วิทยาศาสตร์ และวิทยาการคำนวณให้ตรงกับสื่อจริง',
            'เพิ่ม verify:worksheet ตรวจ URL ใบงานกับ migration และบังคับ metadata สื่อคู่/ตัวชี้วัด เพื่อป้องกันไฟล์ตกค้างซ้ำ',
            'เพิ่ม verify:worksheet:production เทียบ URL ใบงานใน repo กับรายการ published จริง และล้มเหลวเมื่อ migration ยังไม่ถูก apply',
            'ขยายช่องค่าประจำหลักของกระดานหารยาวและจัดคำตอบให้อยู่ใกล้กระดาน ลดพื้นที่กันชนที่บีบตัวเลข',
        ],
    },
    {
        version: 'v1.172.2 (positional long division)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'ปรับใบงานหารยาวเป็น 5 ข้อต่อหน้าทุกโหมด เพื่อขยายพื้นที่ตั้งหารและรองรับลายมือนักเรียนจริง',
            'ออกแบบพื้นที่ทำใหม่ให้ผลหาร ผลคูณ เส้นลบ เศษ และเลขที่ดึงลงตรงคอลัมน์ค่าประจำหลัก โดยยกเลิกป้ายขั้นและสมการข้อความ',
            'เพิ่ม fixed-count contract และกฎ verify:worksheet ป้องกันใบงานหารย้อนกลับไปเป็น 10 ข้อหรือเฉลยผิดตำแหน่ง',
        ],
    },
    {
        version: 'v1.172.1 (worked long-division answers)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'ออกแบบเฉลยใบงานการหารใหม่ให้เติมผลหารลงช่องด้านบนและเติมตัวเลขจริงครบทุกขั้น: หาร คูณ ลบ ดึงลง และเศษ',
            'ย้ายคำตอบสุดท้ายเข้าเส้นตอบและยกเลิกป้ายเฉลยแยกด้านข้าง พร้อมคงความพอดี A4 ทั้งโหมด 5 และ 10 ข้อ',
            'เพิ่มกฎ verify:worksheet ป้องกันใบหารย้อนกลับไปใช้เฉลยแบบแสดงคำตอบอย่างเดียว',
        ],
    },
    {
        version: 'v1.172.0 (paired worksheet batch 1)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'เพิ่มใบงานคู่สื่อ 5 วิชา: ข้อมูลและแผนภูมิ, ข้อเท็จจริง–ความคิดเห็น, Phonics, วัฏจักรน้ำ และอ่านฉลากโภชนาการ',
            'เพิ่ม worksheet-topic.css / worksheet-topic.js เป็น A4 engine กลาง พร้อม QR กลับสื่อหลักและ process scaffold เฉพาะทักษะ',
            'เพิ่ม metadata contract สำหรับ source media / curriculum indicators และขยาย verify:worksheet ให้ตรวจไฟล์คู่สื่อกับ scaffold อัตโนมัติ',
            'ลงทะเบียนใบงานทั้ง 5 ในคลังใบงานและเชื่อมตัวชี้วัดผ่าน migration 411',
        ],
    },
    {
        version: 'v1.171.2 (attack-on-noun cover & seed)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'สร้างภาพปกใหม่ 16:9 (1280×720) สำหรับเกม "ผู้พิทักษ์ลักษณะนาม: ปะทะ 3 ขุนพลไททัน" (Attack on Noun)',
            'ผ่านการทดสอบ pnpm verify:game 11/11 หัวข้อ และรันสคริปต์ seed-attack-on-noun-game.mjs อัปเดตข้อมูลเข้าคลังเกมเรียบร้อยแล้ว',
        ],
    },
    {
        version: 'v1.171.3 (worksheet quality contract)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'เพิ่มโหมดใช้สอนร่วมสำหรับใบงานอัจฉริยะ: แยกระดับ A–B–C, ตรวจเร็วท้ายคาบ, วินิจฉัยก่อนเรียน และซ่อมเสริมเฉพาะจุด',
            'รวมตรรกะและรูปแบบของโหมดไว้ที่ worksheet-modes.js / worksheet-modes.css เพื่อให้ใบงานทุกวิชาและแม่แบบใหม่ใช้มาตรฐานเดียวกัน',
            'อัปเกรดใบงานพื้นที่รูปเรขาคณิตให้เลือกหัวข้อ/จำนวนหน้าและใช้โหมดกลาง พร้อมข้อความวินิจฉัยและขั้นตอนซ่อมเสริมเฉพาะทั้ง 7 วิชา',
            'ปรับใบงานการหารจากโจทย์เครื่องหมายหารเป็นกระดานตั้งหารยาวจริง พร้อมช่องผลหาร ตัวตั้ง ตัวหาร และบรรทัดเติมวิธีทำทีละขั้น',
            'รวมการโหลดรายชื่อครูไว้ที่ worksheet-runtime.js จุดเดียวแบบ read-only เพื่อลดโค้ดซ้ำและคงเงื่อนไข RLS / publishable key',
            'เพิ่มกฎ Worksheet Contract, Process Scaffold และคำสั่ง verify:worksheet เพื่อตรวจโครงสร้าง โหมดกลาง A4 และการไม่ฝัง data access ซ้ำโดยอัตโนมัติ',
            'ระบุข้อยกเว้น print-only แบบแคบสำหรับชื่อครูและ CSS โดยไม่ลดความเข้มของกฎ PersonAvatar และ service ในหน้า React',
        ],
    },
    {
        version: 'v1.170.0 (teacher-led teaching-media covers)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'สร้าง/รีเฟรชปกสื่อการสอน 10 รายการเป็นภาพโปสเตอร์ห้องเรียน 16:9 (1280×720) โดยให้ครูผู้ชายภาพจริงเป็นตัวละครหลัก',
            'เพิ่มข้อยกเว้นใน GAME.md และ COVER-PROMPT.md: ปก *-media ใช้ครูภาพจริงได้ ไม่บังคับ chibi หรือนักเรียนเป็นตัวเอก; ปกเกมทั่วไปยังใช้กฎเดิม',
        ],
    },
    {
        version: 'v1.169.1 (pixel forest production cover)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'เปลี่ยนปกฮีโร่จิ๋วผจญป่าเป็น PNG พิกเซลอาร์ต 1280×720 แบบเต็ม 16:9 พร้อม title safe zone ภาษาไทย',
            'ภาพปกสรุปฟีเจอร์ Phase 4–5 ทั้งฮีโร่ มอนสเตอร์ บอส ดันเจี้ยน ไอเทมหายาก ตกปลา และคู่หู พร้อม migration 410 และ game_docs v6.0.1',
        ],
    },
    {
        version: 'v1.169.0 (pixel forest progression & companion)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'Phase 4 เพิ่มร้านค้า ยาฟื้นพลัง ชุดวัตถุดิบ คราฟอาวุธตาม rarity ตีบวกแบบต้นทุนไล่ระดับ และรูน 2 ช่อง',
            'เพิ่ม drop table เฉพาะมอนสเตอร์และอาวุธ Rare / Epic / Legendary เฉพาะโซน พร้อมปรับรายรับทองและพลังตีบวกใหม่',
            'Phase 5 เพิ่มเขาวงกตหมอกคราม 3 ห้อง บอสราชินีหมอกครามสองเฟส รางวัลและสถิติถาวร',
            'เพิ่มคู่หูช่วยต่อสู้ 3 แบบ—ฮีล ยิงเป้าหมาย และเวทวงกว้าง—พร้อม migration 401 และ game_docs v6.0.0',
        ],
    },
    {
        version: 'v1.168.0 (pixel forest phase 3 content)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'เพิ่มมอนสเตอร์เฉพาะโซน 3 ชนิด: ภูตรากหนาม คางคกหมอกพิษ และอัศวินศิลารูน พร้อมพฤติกรรมโจมตีและภาพพิกเซลเฉพาะตัว',
            'อัปเกรดบอสแคมเปญทั้ง 4 ตัวเป็นการต่อสู้สองเฟส โดยเข้าสู่ช่วงคลั่งเมื่อ HP ต่ำกว่า 50% และเปลี่ยนแพตเทิร์นสกิล',
            'เพิ่มดันเจี้ยนแรก “ถ้ำรากโบราณ” 3 ห้องภายใน 100 วินาที พร้อมบอสผู้กลืนกินราก รางวัลถาวร จำนวนครั้งที่ผ่าน และสถิติเวลาเร็วที่สุด',
            'Migration 400 อัปเดต game_docs และ build version ของฮีโร่จิ๋วผจญป่าเป็น 4.0.0',
        ],
    },
    {
        version: 'v1.167.0 (pixel forest persistent RPG)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'เชื่อม KAMPAI RPG bridge เข้ากับ PlayGame เพื่อโหลดและเซฟอาชีพ เลเวล แคมเปญ อุปกรณ์ ทอง วัตถุดิบ และรูนข้ามเครื่อง',
            'เพิ่ม optimistic version + idempotency ป้องกันเซฟเก่าทับเซฟใหม่ พร้อมคืน state ล่าสุดให้เกมลองบันทึกซ้ำเมื่อชนกัน',
            'Migration 398–399 ตรวจรูปทรงและขนาด JSON อย่างเข้มงวด จำกัด economy delta/telemetry payload และเพิ่ม index สำหรับ audit รายผู้เล่น',
            'เพิ่ม pixel_forest_balance_summary สำหรับแอดมินวิเคราะห์จำนวนผู้เล่น เหตุการณ์ และค่าเฉลี่ยรายวัน แยกตามอาชีพ บท และโซน',
        ],
    },
    {
        version: 'v1.166.0 (pixel forest RPG vertical slice)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'ขยาย “ฮีโร่จิ๋วผจญป่า” เป็น RPG Vertical Slice: เลือก 3 อาชีพ นักดาบ/เรนเจอร์/เมจ พร้อมอาวุธและสกิลประจำอาชีพ',
            'เพิ่มแคมเปญ 4 บท 4 โซน และบอสประจำบทที่มีกลไกเฉพาะตัว ตั้งแต่โกเลมฝึกหัดจนถึงผู้พิทักษ์รูน',
            'เพิ่มเศรษฐกิจในเกมแบบย่อ: ทอง วัตถุดิบ หีบสมบัติ คราฟอาวุธ ตีบวก และติดตั้งรูน พร้อมเมนูค่ายพัก',
            'Migration 397 เพิ่มเซฟเกมถาวรแบบ optimistic version + idempotency, ledger ตรวจสอบทอง และ telemetry สำหรับบาลานซ์เกม โดยจำกัดข้อมูลผ่าน RLS/RPC',
        ],
    },
    {
        version: 'v1.165.0 (pixel forest action RPG)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'อัปเกรด “ฮีโร่จิ๋วผจญป่า” เป็น Action RPG พิกเซลอาร์ต: ผู้เล่นมี HP/XP/Level/Damage/Critical และฟันดาบระยะใกล้ 4 ทิศ',
            'เพิ่มมอนสเตอร์มีเลเวลและ HP ตามความยากของโซน 3 สาย ได้แก่ สไลม์ไล่ชน หมูป่าพุ่งชาร์จ และชาแมนรักษาระยะยิงเวท',
            'เพิ่ม Skill Tree 4 สาย แต้มสกิลจากการเลเวลอัป/เปิดหีบ ของดรอปฟื้นเลือด เอฟเฟกต์โจมตี คริติคอล กล้องสั่น และปุ่มต่อสู้บนมือถือ',
            'อัปเดต game_docs เป็น v2.0.0 ใน Migration 396 พร้อมคงโหมดเดี่ยว จับเวลา KampaiVersus และ leaderboard',
        ],
    },
    {
        version: 'v1.164.0 (pixel forest explorer)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มเกม “ฮีโร่จิ๋วผจญป่า” แบบ Canvas 2D พิกเซลอาร์ตมุมมองบนลงล่าง พร้อมแมพป่าขนาดใหญ่ ต้นไม้ แม่น้ำ สะพาน ทางเดิน และดอกไม้',
            'ตัวละครฮีโร่เดิน 4 ทิศด้วย WASD/ลูกศร/ปุ่มสัมผัส มี walk cycle และกล้องเลื่อนตามแบบนุ่มนวล',
            'รองรับโหมดเดินเล่น โหมดเก็บแสง 60 วินาที และ KampaiVersus สำหรับ local hot-seat + online พร้อมบันทึก game_docs v1.0.0 ใน Migration 395',
        ],
    },
    {
        version: 'v1.163.0 (student pet companion MVP)',
        date: 'ล่าสุด',
        badge: 'bg-primary',
        items: [
            'เพิ่มระบบคู่หูนักเรียน: ร้านสัตว์ 6 ตัว · กระเป๋าเหรียญดาว · คลังสัตว์ · เลือกตัวใช้งาน ผ่าน GamificationHub แบบพับได้',
            'Migration 422: pet_catalog / student_pet_wallets / pet_coin_transactions / student_pets พร้อม RLS และ RPC ซื้อ/สวมใส่แบบ atomic',
            'รับเหรียญจาก 3 รอบแรกต่อวัน + โบนัส Daily Quest; XP ไม่ถูกหักและสัตว์ไม่เพิ่มพลังหรือคะแนน',
            'PlayGame ส่ง pet/wallet เข้า KAMPAI SDK กลาง และแสดงคู่หูบน RewardPopup โดยเกมเดิมยังทำงานได้เหมือนเดิม',

        ],
    },
    {
        version: 'v1.163.15 (Savings Bank — ประวัติครบและยอดปัจจุบัน)',
        date: 'ล่าสุด',
        badge: 'bg-amber-600',
        items: [
            'แก้หน้า /admin/dashboard/savings-bank ที่เคยโหลดเฉพาะ 100 ธุรกรรมล่าสุดทั้งโรงเรียน ทำให้รายการถอนของบางคนหายจากหน้าตรวจสอบ แม้ข้อมูลยังอยู่ในฐานข้อมูล',
            'savingsTransactionsService.getAll โหลดบัญชีธุรกรรมครบแบบแบ่งหน้า 1,000 รายการ ป้องกันเพดานต่อคำขอของ Data API',
            'แท็บประวัติเพิ่มจำนวนรายการที่แสดง/ทั้งหมด ปุ่มอัปเดตข้อมูล กรองชั้น และค้นหาชื่อนักเรียน เพื่อเทียบยอดฝากถอนปัจจุบันได้ทันที',
            'ตรวจฐานข้อมูล ป.4 จำนวน 148 ธุรกรรม: ยอดคงเหลือที่คำนวณจาก ledger ตรงกับ savings_student_summary ครบทั้ง 8 คน และไม่มีรายการ student_id หลุด',
        ],
    },
    {
        version: 'v1.163.14 (Area Lab — ใบงานพื้นที่ 110 ข้อ)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'เพิ่มหน้าใบงาน A4 สำหรับพื้นที่รูปเรขาคณิตครบ 11 แบบ รูปละ 1 หน้า หน้าละ 10 ข้อ รวม 110 ข้อ',
            'ทุกข้อมีภาพ SVG กำกับมิติ ช่องเขียนวิธีทำ ช่องตอบ และรองรับพิมพ์หรือบันทึก PDF',
            'ลงทะเบียนใบงานใน “คลังใบงาน” ของ Educational Hub และเชื่อมสองทาง: จาก Area Lab เปิดใบงาน และจากใบงานกลับสื่อ',
            'เพิ่มปุ่มสุ่มชุดใบงานใหม่และโหมดแสดง/ซ่อนเฉลยสำหรับครู',
        ],
    },
    {
        version: 'v1.163.13 (Area Lab — กระดานแทนค่าสูตรเต็มจอ)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'เฉลย Area Lab เปิดเป็นกระดานเต็มจอ แสดงภาพรูปทรงและวิธีคำนวณตัวใหญ่ เหมาะกับสอนหน้าห้อง',
            'แทนค่าลงสูตรทีละตัว แล้วแยกวงเล็บ การคูณ การหาร และการลบเป็นคนละขั้น คล้ายรูปแบบสอนคูณ/หารยาว',
            'จำนวนขั้นปรับตามรูปอัตโนมัติ 5–9 ขั้น และยังซ่อนคำตอบจนถึงขั้นสุดท้าย',
        ],
    },
    {
        version: 'v1.163.12 (Area Lab — สูตรเศษส่วนแบบเวกเตอร์)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'ปรับการ์ดสูตรเป็นสมการเวกเตอร์ responsive คมชัดทุกระดับซูม แทนการใช้ภาพ raster ที่ข้อความไทยอาจเพี้ยน',
            'สูตร 1/2 และ 1/4 แสดงเป็นเศษส่วนแนวตั้งพร้อมเส้นคั่นจริง อ่านชัดบนโปรเจกเตอร์',
            'เลขยกกำลัง 2 ของสูตรวงกลมแสดงเป็น superscript ชัดเจน และสูตรยังเปลี่ยนอัตโนมัติตามรูปทรง',
        ],
    },
    {
        version: 'v1.163.12 (คู่มือฝึก Construct 2 — รวมสื่อทั้งชุด)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มคู่มือฝึกสร้างเกมด้วย Construct 2 ใน Educational Hub หมวด “คู่มือฝึก” พร้อมลิงก์สาธารณะภายในเว็บโรงเรียน',
            'นำเข้าสื่อครบ 252 ไฟล์: 10 บท 67 ขั้นตอน ภาพคู่มือ 134 ภาพ คลัง Event 524 คำสั่ง และคำแปลไทยครบทุกคำสั่ง',
            'เพิ่ม Action Simulator สำหรับคำสั่ง Action 189 รายการ พร้อมตารางค่าก่อน–หลัง และการจำลองคำสั่ง Browser แบบปลอดภัย',
        ],
    },
    {
        version: 'v1.163.11 (Area Lab — สุ่มค่าในสูตรเดิม)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'เพิ่มปุ่ม “สุ่มขนาดใหม่ — รูปร่างเดิม” เพื่อให้นักเรียนฝึกโจทย์รูปชนิดเดิมซ้ำโดยเปลี่ยนเฉพาะตัวเลข',
            'แยกจากปุ่ม “สุ่มรูปและสูตรใหม่” อย่างชัดเจน และหลีกเลี่ยงการสุ่มได้ค่าชุดเดิม',
            'ขยายสูตรหลักเป็นตัวอักษร responsive ขนาดใหญ่สูงสุด 2.5rem เหมาะกับจอหน้าห้องและโปรเจกเตอร์',
        ],
    },
    {
        version: 'v1.163.10 (Area Lab — เฉลยภาพทีละขั้น)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'เพิ่มปุ่ม “เฉลยทีละขั้น” สำหรับรูปเรขาคณิตทั้ง 11 ประเภท แบ่งเป็นอ่านข้อมูล เลือกสูตร/แทนค่า และคำนวณพร้อมหน่วย',
            'ภาพ SVG เปลี่ยนคำกำกับตามแต่ละขั้น พร้อมปุ่มขั้นก่อนหน้าและขั้นถัดไป',
            'คำตอบตัวเลขยังถูกซ่อนในขั้น 1–2 และเปิดเฉพาะขั้นคำนวณสุดท้าย',
        ],
    },
    {
        version: 'v1.163.09 (Area Lab — ซ่อนเฉลยก่อนตอบ)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'Area Lab ซ่อนตัวเลขพื้นที่จากภาพและแผงผลลัพธ์เมื่อเริ่มโจทย์หรือเปลี่ยนค่ามิติ',
            'แยกปุ่ม “ตรวจคำตอบ” และ “ดูเฉลย” ชัดเจน เพื่อให้นักเรียนคิดและตอบก่อนเปิดขั้นตอน',
            'การสุ่มรูป เปลี่ยนรูป หรือปรับขนาดจะปิดเฉลยเดิมอัตโนมัติ',
        ],
    },
    {
        version: 'v1.163.08 (Area Lab — พื้นที่รูปเรขาคณิต ป.4–6)',
        date: 'ล่าสุด',
        badge: 'bg-sky-600',
        items: [
            'rect-area-media ยกระดับเป็นห้องทดลองพื้นที่ รองรับ 11 รูป: จัตุรัส ผืนผ้า สามเหลี่ยม ด้านขนาน ขนมเปียกปูน คางหมู รูปว่าว วงกลม ครึ่งวงกลม หนึ่งในสี่วงกลม และรูปประกอบ',
            'เพิ่มตัวเลือกระดับ ป.4–6 สูตรตามรูป ปรับมิติ ตรวจคำตอบ และสุ่มรูปพร้อมขนาดใหม่',
            'ภาพ SVG ขยายได้ 75–200% มีปุ่มพอดีหน้าจอ โหมดโปรเจกเตอร์ และจำระดับการขยายล่าสุด',
        ],
    },
    {
        version: 'v1.163.07 (เกม 24 — สุ่มโจทย์และหารลงตัว)',
        date: 'ล่าสุด',
        badge: 'bg-amber-600',
        items: [
            'math-24-thinking-media ขยายการ์ดตัวเลขและตัวเลขในช่องกรอกให้มองเห็นชัดขึ้น โดยยังจัดครบ 4 ใบบนมือถือ',
            'สุ่มชุดตัวเลขที่แก้ได้อัตโนมัติทุกครั้งที่เปิด พร้อมปุ่มลูกเต๋า “สุ่มโจทย์ใหม่” และหลีกเลี่ยงชุดล่าสุดด้วย localStorage',
            'ตัวแก้โจทย์ยอมรับการหารเฉพาะกรณีหารลงตัวทุกขั้น จึงไม่แสดงวิธีคิดที่มีผลลัพธ์ทศนิยม',
        ],
    },
    {
        version: 'v1.163.06 (Thai Vocab Hub — ป.4 รวม 3,200 คำ)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'Thai Vocab Hub เพิ่มชุดทบทวนระดับ ป.4 อีก 800 รายการ ครบ 16 หมวด จากหมวดละ 150 เป็น 200 รายการ รวม 3,200 รายการ',
            'เปลี่ยนชื่อหน้าจอ “คำศัพท์ ป.5 เน้นหน่วย” เป็น “คำศัพท์ตามหน่วยการเรียน” โดยคง slug เดิมเพื่อไม่กระทบลิงก์และข้อมูลเดิม',
            'เพิ่มคำสั่ง expand:vocab-p4, ปรับ strict validator เป็น 200 รายการต่อหมวด และ migration 402 bump game_docs เป็น v2.0.0 พร้อม Build timestamp',
        ],
    },
    {
        version: 'v1.163.05 (Thai Vocab Hub grid 10×10)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'Thai Vocab Hub ขยายตัวเลือกกริดทบทวนจากสูงสุด 7×7 เป็น 8×8, 9×9 และ 10×10',
            'ปรับ gap, padding, ปุ่มเสียง และขนาดอักษรตามความหนาแน่น พร้อมให้คำยาวขยายได้ถึง 4 ช่องเพื่อไม่ตัดตัวอักษร',
            'migration 401 bump game_docs เป็น v1.9.0 และใช้ระบบ Build timestamp บนปกหน้ารวมเกม',
        ],
    },
    {
        version: 'v1.163.04 (game build metadata)',
        date: 'ล่าสุด',
        badge: 'bg-blue-600',
        items: [
            'หน้ารวมเกมแสดง Build version และวันเวลาแก้ไขล่าสุดที่มุมล่างซ้ายของภาพปก โดยไม่เพิ่มความสูงหรือเปลี่ยนโครงสร้างการ์ดเดิม',
            'migration 398 เพิ่ม build_version/build_updated_at และ trigger sync อัตโนมัติจาก game_docs ทุกครั้งที่สร้างหรืออัปเดตเวอร์ชันเกม',
            'GAME.md บังคับทุกการแก้เกมให้ bump game_docs.version และ updated_at = now() เพื่อให้ข้อมูลบนปกเป็นปัจจุบัน',
        ],
    },
    {
        version: 'v1.163.03 (Vocab Hub Math Question)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มโหมด Math Question ในหมวด Numbers ของสื่อ Vocab Hub: โจทย์ภาษาอังกฤษ What is ...? พร้อมเฉลยประโยค The answer is ... และเสียงอ่าน en-US',
            'รองรับระดับง่าย 1–20, กลาง 1–100, ยากบวก-ลบ-คูณ-หาร และรูปแบบคิดแล้วเฉลยหรือเลือกตอบ 4 ตัวเลือก',
            'เพิ่มคะแนน streak, metadata รายรอบ และเรียก KAMPAI.beginRound() เพื่อให้เล่นซ้ำแล้วส่งคะแนนได้ถูกต้อง',
        ],
    },
    {
        version: 'v1.163.02 (energy rocket tuning)',
        date: 'ล่าสุด',
        badge: 'bg-emerald-600',
        items: [
            'ปรับปรุงและจูนระดับความท้าทายในวิถีพลังงานของเกม AR "จรวดพลังงาน" (Energy Rocket) วิชาการวิทยาศาสตร์ ป.4-6',
            'ปรับแก้พารามิเตอร์อัตราการเติมพลังงานเคลื่อนไหว (CHARGE_K) และแตะปุ่มกดชาร์จ (TAP_K) ให้ช้าลง และเร่งอัตราการลด DRAIN เพื่อสมดุลเชิงสรีรวิทยา',
            'ติดตั้งแอนิเมชันสั่นสะเทือนของขีปนาวุธ (2D Rocket Shake) และสเกลพลังเปลวไฟขับไล่ตามเปอร์เซ็นต์พลังงานชาร์จจริงบนหน้าจอ',
            'สปอนระบบทดสอบด้วย JSDOM Simulation และจูน thumbnail_url ของภาพปกให้ตรงตามเกณฑ์ 16:9',
        ],
    },
    {
        version: 'v1.163.01 (code craft game)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มเกมวิทยาการคำนวณตัวใหม่: Code Craft (วิศวกรโค้ดดิ้งหุ่นยนต์) สำหรับฝึกฝนลำดับขั้นตอน (Sequence), เงื่อนไข (If-Else), และการวนลูป (Loop) ป.4-6',
            'พัฒนา Visual block coding Workspace ปรับพารามิเตอร์คำสั่งแบบ Inline อำนวยความสะดวกบนอุปกรณ์หน้าจอสัมผัสของโรงเรียน',
            'ติดตั้งโปรแกรมแปลคำสั่งและทดสอบการทำงานทีละขั้น (Step-by-step Visual Interpreter) พร้อมไฮไลต์โค้ดจำลองความตื่นเต้นในการทำงาน',
            'ลงทะเบียนข้อมูลเกมและระบบจำลองโรงงานในตาราง educational_hub_items และ game_docs ผ่าน migration และ seed script สำเร็จ',
        ],
    },
    {
        version: 'v1.163.00 (laser reflect game)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มเกมการศึกษาคณิตศาสตร์ตัวใหม่: Laser Reflect (ลำแสงสะท้อนเรขาคณิต) สำหรับฝึกทักษะพิกัด X/Y และมุมสะท้อน ป.4-6',
            'พัฒนาด้วยรูปแบบ 5-File Architecture รองรับ Canvas Grid สแน็ปกระจก พลอยเส้นทางแสงเลเซอร์ (Raycasting) ชนสิ่งกีดขวาง/เป้าหมาย',
            'เชื่อมโยงเข้ากับระบบ KAMPAI SDK และ KampaiVersus สำหรับประลองความรู้ 2 ผู้เล่น (แข่งเครื่องเดียวกันสลับตา หรือ แข่งสดออนไลน์ต่างเครื่อง)',
            'ลงทะเบียนข้อมูลเกมและโครงสร้างระบบในตาราง educational_hub_items และ game_docs ผ่าน migration และ seed script สำเร็จ',
        ],
    },
    {
        version: 'v1.162.23 (research lesson plan download)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'เพิ่มไฟล์ดาวน์โหลดแผนการจัดการเรียนรู้ ป.4 เกมแข่งสูตรคูณ แยกจากเล่มวิจัยที่ `/docs/classroom-research/p4-multiply-race-lesson-plan.docx`',
            'จัดทำแผนเต็มรูปแบบพร้อมข้อมูลรายวิชา จุดประสงค์ สื่อ กิจกรรม 10 คาบ รูปแบบรายคาบ 50 นาที และการวัดผลที่อิงคะแนนเกม',
            'ใส่ตารางรหัส/ชื่อนักเรียน 8 คน และแบบสังเกตพฤติกรรมการมีส่วนร่วม 4 รายการ พร้อมตรวจเปิดไฟล์ด้วย Microsoft Word แล้ว',
        ],
    },
    {
        version: 'v1.162.22 (research plan A observation appendix)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'เพิ่มภาคผนวกแผน จ แบบสังเกตพฤติกรรมการมีส่วนร่วมรายบุคคลใน DOCX ชุด A',
            'ใส่ตารางเกณฑ์คะแนน 3/2/1 และตารางรายชื่อนักเรียน 8 คนพร้อมเลขที่ รหัส ชื่อ ช่องสังเกต 4 รายการ รวมคะแนน และหมายเหตุ',
            'อัปเดตสารบัญเป็นภาคผนวกแผน ก-จ พร้อมเลขหน้าใหม่ และตรวจ R1 ให้กลับเป็นหัวเรื่องระดับ 1 หลังแทรกภาคผนวก',
        ],
    },
    {
        version: 'v1.162.21 (research plan A TOC page numbers)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'เติมเลขหน้าจริงในสารบัญ DOCX ชุด A ด้วย Microsoft Word หลังคำนวณ pagination ของเอกสาร',
            'เพิ่มรายการบทที่ 5 สรุปผล อภิปรายผล และข้อเสนอแนะ ลงในสารบัญ หน้า 15 ก่อนภาคผนวก',
            'ตรวจสารบัญกลับครบ 24 แถว และยืนยันว่าโครง `word/document.xml` ไม่มี paragraph ผิด parent',
        ],
    },
    {
        version: 'v1.162.20 (research plan A DOCX openability fix)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'แก้ DOCX ชุด A ที่เปิดไม่ได้หลังเพิ่มบทที่ 5 โดยย้ายเนื้อหาใหม่ออกจากโครง `w:pPr` ให้เป็นย่อหน้าระดับ body ที่ถูกต้อง',
            'ตรวจซ้ำว่าไม่มี paragraph ผิด parent ใน `word/document.xml` และหัวข้อบทที่ 5 อยู่ใต้ `body` โดยตรง',
            'เปิดและบันทึกไฟล์จริงด้วย Microsoft Word สำเร็จ เพื่อยืนยันว่าไฟล์ดาวน์โหลดล่าสุดเปิดได้',
        ],
    },
    {
        version: 'v1.162.19 (research plan A chapter 5 dummy summary)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'เพิ่มบทที่ 5 สรุปผล อภิปรายผล และข้อเสนอแนะ ลงใน DOCX ชุด A โดยใช้ข้อมูลดัมมี่ประกอบเล่ม',
            'สรุปผลจากคะแนนก่อนเรียน 278.7 หลังเรียน 396.0 ผลต่างเฉลี่ย +117.3 และนักเรียน 8/8 คนมีคะแนนเพิ่มขึ้น',
            'ระบุชัดในบทที่ 5 ว่าข้อมูลชุดนี้เป็นข้อมูลดัมมี่สำหรับตรวจรูปแบบ ก่อนแทนที่ด้วยข้อมูลจริงจาก `/teacher/game-research`',
        ],
    },
    {
        version: 'v1.162.18 (research plan A page numbers)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'ปรับ footer ของ DOCX ชุด A ให้แสดงเลขหน้าแบบชัดเจนเป็น "โรงเรียนบ้านคำไผ่ | หน้า X"',
            'ผูก footer เลขหน้าให้ครอบคลุมหน้าปก หน้าคู่ และหน้าปกติ เพื่อให้เปิดใน Microsoft Word แล้วเลขหน้าไม่หายบางหน้า',
            'ตรวจซ้ำว่าไฟล์ยังใช้ลิงก์ดาวน์โหลดเดิม `/docs/classroom-research/p4-multiply-race-research-plan-a.docx` สำหรับเผยแพร่ฉบับล่าสุด',
        ],
    },
    {
        version: 'v1.162.17 (research plan A school-day schedule)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'ปรับตารางกำหนดการ DOCX ชุด A ให้เก็บข้อมูลเฉพาะวันเรียนจันทร์-ศุกร์ ไม่กินวันเสาร์-อาทิตย์',
            'เปลี่ยนช่วงก่อนเรียนเป็น 22-26 และ 29-30 มิ.ย. 2569 และช่วงหลังเรียนเป็น 1-3 และ 6-9 ก.ค. 2569 รวม 7 วันเรียนต่อช่วง',
            'เพิ่มหมายเหตุในเล่มว่านับเฉพาะวันเรียน เพื่อให้แผนวิจัยสอดคล้องกับการจัดกิจกรรมในโรงเรียน',
        ],
    },
    {
        version: 'v1.162.16 (research plan A dummy dataset)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'เพิ่มส่วน "ข้อมูลดัมมี่ประกอบเล่ม" ใน DOCX ชุด A สำหรับจำลองผลวิจัยเกมแข่งสูตรคูณ ป.4 ก่อนใช้ข้อมูลจริง',
            'ใส่ตารางนักเรียน 8 คนพร้อมคะแนนก่อนเรียน หลังเรียน ผลต่าง และรอบการเล่น ให้สอดคล้องกับสมมติฐาน One-Group Pretest–Posttest',
            'สรุปค่าเฉลี่ยจำลองก่อนเรียน 278.7 หลังเรียน 396.0 ผลต่าง +117.3 และระบุชัดว่าเป็นข้อมูลดัมมี่เพื่อจัดรูปเล่ม/ตรวจรูปแบบ',
        ],
    },
    {
        version: 'v1.162.15 (research plan A school identity correction)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'แก้ข้อมูลสถานศึกษาใน DOCX ชุด A ทุกหน้าจากข้อมูลโรงเรียนเดิมที่ไม่ตรง เป็นโรงเรียนบ้านคำไผ่ กลุ่มเครือข่ายโรงเรียนกุมภวาปี 1',
            'ปรับที่อยู่เป็นเลขที่ 159 หมู่ 9 ตำบลเวียงคำ อำเภอกุมภวาปี จังหวัดอุดรธานี 41110 และสังกัด สพป.อุดรธานี เขต 2',
            'แก้ผู้ลงนามผู้อำนวยการเป็นนายสมพิศ แรงน้อย พร้อมตรวจ XML, Word render และ accessibility ก่อนเผยแพร่ทับไฟล์ดาวน์โหลดเดิม',
        ],
    },
    {
        version: 'v1.162.14 (research plan A DOCX download)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'หน้าหลังบ้านงานวิจัย `/teacher/game-research` เพิ่มปุ่ม "ชุด A แผน + รับรอง (DOCX)" สำหรับโครงการเกมแข่งสูตรคูณ ชั้น ป.4',
            'ไฟล์ DOCX ผ่านการเปิด\u2013บันทึก\u2013เปิดซ้ำด้วย Microsoft Word, ตรวจ OOXML/a11y และเรนเดอร์ครบ 23 หน้า ก่อนนำขึ้นระบบ',
            'ดาวน์โหลดจากไฟล์สาธารณะ `/docs/classroom-research/p4-multiply-race-research-plan-a.docx` โดยไม่ต้องสร้างเอกสารซ้ำในเบราว์เซอร์',
        ],
    },
    {
        version: 'v1.162.13 (archery-verb game integration)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มเกม AR ยิงธนูสู้คำกริยา (/games/thai/archery-verb) ที่ใช้กล้องและ Hand Tracking (KampaiHands)',
            'สปอนเป้าผลไม้คำศัพท์ 15 ข้อแบบสุ่มคำกริยาและคำนามหลอก ยิงกริยา +10 ยิงนาม -5 กริยาตกพื้น -5',
            'ระบบดึงคันธนูด้วยมือซ้ายและลากสายธนูด้วยมือขวาพร้อมแถบพาวเวอร์เกจและแรงโน้มถ่วงลูกธนู 2D',
        ],
    },
    {
        version: 'v1.162.12 (research real PDF download)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'หน้าวิจัยในชั้นเรียน `/teacher/game-research` แยกปุ่ม “ดาวน์โหลด PDF จริง” ออกจาก “พิมพ์รายงาน” เพื่อให้ผู้ใช้เลือก workflow ได้ชัดเจน',
            'PDF export ใหม่ใช้ React-PDF สร้างไฟล์จริงสำหรับดาวน์โหลด โดยยังคงรายงาน 5 บท + หน้า cover + ตารางสรุปให้สำนวนทางวิชาการมากขึ้น',
            'DOCX export เดิมยังคงใช้งานได้ และใช้ข้อมูลชุดเดียวกันเพื่อให้เนื้อหาในไฟล์ทั้งสามแบบสอดคล้องกัน',
        ],
    },
    {
        version: 'v1.162.11 (research 5-chapter export pack)',
        date: 'ล่าสุด',
        badge: 'bg-blue-600',
        items: [
            'หน้าวิจัยในชั้นเรียน `/teacher/game-research` เพิ่มปุ่มดาวน์โหลด DOCX ควบคู่ PDF/พิมพ์รายงาน สำหรับชุดรายงานฉบับสมบูรณ์แบบ 5 บท',
            'เพิ่มตัวสร้างไฟล์ DOCX แบบออฟไลน์จากข้อมูลวิจัยเดียวกันกับหน้าพิมพ์ เพื่อให้ export ออก Word ได้ทันทีโดยไม่ต้องคัดลอกมือ',
            'คงสรุปผล 7 วัน + ตารางรายบุคคล + บทที่ 1-5 + อ้างอิง/ภาคผนวก ให้พร้อมใช้งานเป็นรายงานวิจัยในชั้นเรียน',
        ],
    },
    {
        version: 'v1.162.10 (research complete report pack)',
        date: 'ล่าสุด',
        badge: 'bg-blue-600',
        items: [
            'รายงานวิจัยในชั้นเรียนเพิ่มบทคัดย่อ, สรุปเชิงวิเคราะห์, ข้อเสนอแนะ และเอกสารอ้างอิง ทำให้ชุดรายงานพร้อมใช้งานมากขึ้น',
            'บทที่ 3 แสดงวิธีวิเคราะห์ข้อมูลและหลักฐานรายวัน 7 วันก่อน + 7 วันหลัง พร้อม coverage box ครบชุด',
            'หน้ารายงาน `/teacher/game-research` และตัวพิมพ์เอกสารใช้ข้อมูลสรุปเดียวกัน ทำให้ผลแสดงในแดชบอร์ดและไฟล์พิมพ์สอดคล้องกัน',
        ],
    },
    {
        version: 'v1.162.9 (research 7-day completeness)',
        date: 'ล่าสุด',
        badge: 'bg-blue-600',
        items: [
            'หน้า `/teacher/game-research` เพิ่มหลักฐานรายวันก่อน/หลังเรียนแบบ 7 วัน พร้อมสรุปความครบถ้วนของข้อมูลทั้งชุด',
            'รายงานพิมพ์วิจัยเพิ่มตารางรายวัน + coverage box เพื่อยืนยันจำนวนรอบ/จำนวนนักเรียน/ค่าเฉลี่ยของแต่ละวัน',
            'สรุปแดชบอร์ดเพิ่มตัวชี้วัดวันมีข้อมูล เพื่อให้ตรวจความครบของชุดวิจัยได้ในหน้าเดียว',
        ],
    },
    {
        version: 'v1.162.8 (research per-student score reset)',
        date: 'ล่าสุด',
        badge: 'bg-blue-600',
        items: [
            'หน้า `/teacher/game-research` เพิ่มปุ่ม **รีเซ็ต** รายบุคคลในตารางรอบวันนี้ สำหรับลบคะแนนสอบวิจัย 4 รอบของนักเรียนคนนั้น',
            'เพิ่ม RPC `reset_research_student_scores` จำกัดสิทธิ์เฉพาะครูเจ้าของโครงการวิจัยหรือแอดมิน',
            'หลังรีเซ็ต ระบบ refresh ตารางรอบวันนี้และผลก่อน/หลังเรียนทันที พร้อม confirm ก่อนลบคะแนน',
        ],
    },
    {
        version: 'v1.162.7 (research document phase alignment)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'เอกสารวิจัยในชั้นเรียน 5 บทระบุรูปแบบการทดสอบ **ก่อนเรียน/หลังเรียนภายในวันเดียว** เมื่อช่วงวันที่เป็นวันเดียวกัน',
            'บทที่ 3 เพิ่มคำอธิบายวิธีเก็บข้อมูลด้วยปุ่มก่อนเรียน/หลังเรียน และ `metadata.research_phase`',
            'ตารางผลวิจัยในบทที่ 4 เพิ่มจำนวนรอบก่อนเรียน/หลังเรียนรายบุคคล เพื่อให้หลักฐานการทดสอบตรวจสอบได้',
        ],
    },
    {
        version: 'v1.162.6 (one-day research phases)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            '**multiply-race** เพิ่มปุ่มวิจัยแยก **ก่อนเรียน** และ **หลังเรียน** ทั้งในเมนูเกมและ wrapper เพื่อทำแผนวิจัยได้ในวันเดียว',
            'บันทึกคะแนนวิจัยพร้อม `metadata.research_phase` และหน้าครู `/teacher/game-research` รวมผลก่อน/หลังจาก phase โดยตรง พร้อม fallback ข้อมูลเก่าตามวันที่',
            'migration **391** ผ่อน constraint วันที่วิจัยให้ posttest อยู่วันเดียวกับ pretest ได้ และ bump `game_docs` เป็น v1.1.3',
        ],
    },
    {
        version: 'v1.162.5 (multiply-race research menu)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            '**multiply-race** เพิ่มปุ่ม **วิจัย** ในเมนูเริ่มของเกม เมื่อมีโครงการวิจัย active ที่ตรงกับเกมและชั้นเรียน',
            'wrapper ส่ง `gameData.research.studies` เข้า iframe และปุ่มวิจัยนำทางด้วย `study` + `autostart` เพื่อแยกคะแนนเข้า `/teacher/game-research`',
            'migration **390** bump `game_docs` เป็น v1.1.2 สำหรับ research menu integration',
        ],
    },
    {
        version: 'v1.162.3 (Math Jumper — score lifecycle fix)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**math-jumper** แก้บักโจทย์รอบแรก/แพลตฟอร์มคำตอบไม่ตรงกัน โดยสุ่มโจทย์ก่อนสร้าง row เกม',
            'แก้การเก็บและส่งคะแนน: `KAMPAI.setSlug` + `beginRound()` ทุกครั้ง, เพิ่ม `#kampai-result`, metadata คะแนนละเอียด และ guard ไม่ส่งเดี่ยวซ้ำในโหมดแข่ง',
            'เพิ่มปก 16:9 + KampaiVersus พื้นฐาน · migration **388** bump `game_docs` เป็น v1.0.1',
        ],
    },
    {
        version: 'v1.162.2 (Thai Vocab Hub — 2,400 คำ)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            '**thai-vocab-hub** ขยายคลังคำศัพท์ทุกหมวดเป็น **150 คำ/หมวด** รวม 16 หมวด 2,400 คำ · build จาก source JSON ไม่แก้ `data.js` ตรง',
            'ปรับ tooling vocab target 150 + validator ให้ warning คำซ้ำข้ามหมวดไม่ทำให้ `--strict` fail เพราะคำเดียวกันอยู่ได้หลายบริบท',
            'เพิ่ม `scripts/expand-thai-vocab-to-150.mjs` แบบ idempotent + เติม metadata `difficulty` สำหรับคำชุดใหม่เพื่อรองรับ adaptive review ระยะยาว',
            'migration **387** bump `game_docs` เป็น v1.8.0',
        ],
    },
    {
        version: 'v1.162.4 (game research entry link)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'หน้า `/play/:gameSlug` แสดงการ์ด **งานวิจัยในชั้นเรียน** หลังนักเรียนยืนยันตัวตน เมื่อมีโครงการ active ที่ตรงกับเกมและชั้นเรียน',
            'กดเข้าโหมดวิจัยแล้วเปิดเกมด้วย `study` + `autostart` ทันที ทำให้คะแนนรอบนั้นแยกเข้ารายงาน `/teacher/game-research`',
            'migration **389** เพิ่ม RPC `list_research_studies_for_game` สำหรับลิงก์งานวิจัยจากหน้าเกมโดยไม่เปิดอ่านตารางตรง',
        ],
    },
    {
        version: 'v1.162.1 (multiply-race stability sync)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            '**multiply-race** แก้ Daily Challenge ผ่าน URL ให้รอ wrapper data/กันเล่นซ้ำ, เพิ่ม `KAMPAI.beginRound()` + `#kampai-result` ตาม SDK ใหม่',
            'Local versus sync mastery รายแม่ให้ทั้ง P1/P2 · dashboard คืน `photo_url` และใช้ `PersonAvatar` คู่ชื่อนักเรียน',
            'migration **386** อัปเดต RPC `get_multiply_race_class_overview` + bump `game_docs` เป็น v1.1.1',
        ],
    },
    {
        version: 'v1.162.0 (Batch X — สื่อเต็มมิติ 10 ชิ้น)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            '**Batch X1–X3** สื่อ interactive 10 ชิ้น (`category_key=media` · ไม่เก็บคะแนน): อาหาร 5 หมู่ · วงล้อสีวรรณะ · ไวพจน์ · ส่วนพืช · ดวงจันทร์ 8 ข้าง · พื้นที่สี่เหลี่ยม · กระดูก/กล้ามเนื้อ/ข้อ · อาชีพชุมชน · เศรษฐกิจพอเพียง · พจนานุกรมดิจิทัล',
            'migration **380–381** seed + indicator map + game_docs · ปก 📚 1280×720 ทั้งชุด',
            'คู่เกม: plate-builder · color-wheel · waipot · veggie-garden · mini-farm-island',
        ],
    },
    {
        version: 'v1.161.9 (พรีวิววิดีโอการ์ดเกม — สลับปกวนซ้ำ)',
        date: '',
        badge: 'bg-sky-600',
        items: [
            '**GameDemoPreview** สลับปก ↔ วิดีโอเดโมแบบวนซ้ำ (ปก → วิดีโอ → ปก)',
            'หลังบ้าน GamesTab → ตั้งค่า **โชว์ปกกี่วิ / โชว์วิดีโอกี่วิ** (`game_preview_cover_seconds` · `game_preview_video_seconds`) และ **ปกหลังวิดีโอรอบแรกแบบสุ่ม** (`game_preview_cover_round2_min_seconds`–`game_preview_cover_round2_max_seconds`) — ค่าเริ่มต้น 2 วิ / วิดีโอ 5 วิ / ปกสุ่ม 3–5 วิ',
            'ใช้กับหน้ารวมเกม (`EduHubItemCard`) + โซนเกมแนะนำหน้าแรก + FeaturedGameDialog',
        ],
    },
    {
        version: 'v1.161.8 (วิจัยเกม — เมนูหลังบ้าน)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            'Admin sidebar + Quick Menu catalog + Cmd-K **วิจัยเกมในชั้นเรียน** → `/teacher/game-research` (ข้าง คลังสื่อ/เกม · การเล่นเกม)',
        ],
    },
    {
        version: 'v1.161.7 (วิจัยเกมในชั้นเรียน — หน้าแยก)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**game_research_studies** (migration 372) — โครงการวิจัย pre/post: เกม+โหมด+ชั้น+ช่วงวันที่+จำกัดรอบ/วัน · RLS เจ้าของเกม',
            '**record_game_session** +7th arg `p_research_study_id` — บันทึก research_study_id · จำกัด 3 รอบ/วัน · RPC count_research_rounds_today',
            'หน้าใหม่ `/teacher/game-research` — แดชบอร์ดรอบวันนี้ · รายงาน 5 บท · Export CSV',
            '**หน้าบ้าน `/research/:studyId`** (migration 373) — นักเรียนกรอกรหัสยืนยัน · ลิงก์สั้น · โหมดฝังใน URL · autostart เข้าเกมทันที',
            'migration 374 — `show_on_homepage` + RPC list_research_studies_public · โซนหน้าแรก `research_play` · QR พิมพ์ในแท็บลิงก์ครู · `/research` รายการโครงการ',
        ],
    },
    {
        version: 'v1.161.6 (สื่อเกม 24 วิธีคิด)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**math-24-thinking-media** — กรอกตัวเลข 4 ตัว แสดงวิธีคิดทีละขั้นจนได้ 24',
            'migration 371 — seed คลังสื่อ + ตัวชี้วัด ค 1.1 ป.4/10–12 · คู่เกม math-24',
        ],
    },
    {
        version: 'v1.161.5 (ตัวชี้วัด สื่อ+เศษส่วน+สะกด)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'migration 370 — ผูก ป.4: สื่อ hub 4 รายการ (โจทย์ปัญหา/คำศัพท์ไทย-อังกฤษ/AR cal)',
            'เกมเศษส่วน 4 เกม + ไทยสะกด 5 เกม (ท 4.1 ป.4/1,4 · ค 1.1 ป.4/13–14)',
        ],
    },
    {
        version: 'v1.161.4 (การ์ดเกม — ชิดแถบอันดับ)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'ลบแถวว่างใต้ตัวชี้วัด · ชิดแถบอันดับมากขึ้น',
            'สไลด์อันดับเว้นช่องปลายลูป (อันดับสุดท้าย ↔ 1)',
        ],
    },
    {
        version: 'v1.161.3 (การ์ดเกม — แนวตัวชี้วัด)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'footer ตัวชี้วัด/อันดับย้ายลงล่างการ์ดคงที่ — ชื่อยาว Math Runner ไม่ดันแถบขึ้น',
            'เผื่อช่องอันดับทุกการ์ดในคลังเกม · grid items-stretch',
        ],
    },
    {
        version: 'v1.161.2 (การ์ดเกม — ช่องคงที่ 2 แถว)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'ช่องตัวชี้วัดเผื่อ 2 แถวคงที่ — แท็กน้อยไม่ดึงอันดับขึ้น',
            'อันดับรูปใหญ่ขึ้น (xs) + ช่อง h-8 คงที่ทุกการ์ดเก็บคะแนน',
        ],
    },
    {
        version: 'v1.161.1 (การ์ดเกม — แถบแคบสไลด์)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'แถบตัวชี้วัด/อันดับ คงที่ ~20px/แถว — ไม่ wrap หลายระดับ',
            'อันดับ 1–10 สไลด์แนวนอน (รูป+เลข+คะแนน) · ตัวชี้วัด muted เข้ม สูงสุด 6',
        ],
    },
    {
        version: 'v1.161.0 (การ์ดเกม — แถบตัวชี้วัด)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            '**EduHubItemCard** — แถบสไลด์ตัวชี้วัดบน + leaderboard Top 5 ล่าง (ทุกคนเห็น)',
            'ยังไม่ผูกตัวชี้วัด → แสดง **ทดสอบ** · วนซ้ายอัตโนมัติ หยุดเมื่อชี้',
            'migration 369 — ผูกตัวชี้วัด ป.4 กับเกมยอดนิยม top 20',
        ],
    },
    {
        version: 'v1.160.0 (Pizza ภารกิจเชฟ v2)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            '**pizza-master-chef v2.0.0** — โหมดภารกิจเชฟ สลับ 4 แบบ (หั่น / เติมเต็ม / เทียบ / สมมูล) ไม่ซ้ำจำเสีย',
            'ฝึกซ้ำเศษที่พลาดอัตโนมัติ + ออเดอร์คำไทย (ครึ่งถาด ฯลฯ) · migration 368 game_docs',
            'ครูมอบหมาย `?mode=mission` ได้จากหน้าวิเคราะห์เกม',
        ],
    },
    {
        version: 'v1.159.0 (กฎเก็บคะแนนเกม · pizza fix)',
        date: 'ก่อนหน้า',
        badge: 'bg-orange-600',
        items: [
            '**fix เก็บคะแนนรอบ 2+ (ทุกเกม):** SDK รีเซ็ต `_submitted` ตอนรับ `gameResult` · PlayGame รีเซ็ต `sessionSubmittedRef` + ส่ง `init` ซ้ำหลังบันทึก (stats/leaderboard อัปเดตทันที)',
            '**KAMPAI.beginRound()** + `pnpm audit:game-scores` + GAME.md §กฎเก็บคะแนน (incident pizza)',
        ],
    },
    {
        version: 'v1.158.0 (คำขวัญ · โดยนัย · อาขยาน)',
        date: 'ก่อนหน้า',
        badge: 'bg-orange-600',
        items: [
            '**คำขวัญ** ขยายใน poetry-hub 12 บท · build:poetry',
            '**ความหมายโดยนัย** — `thai-implied-meaning-media.html` · migration 364–365',
            '**บทอาขยาน** หมวดใหม่ใน literature-hub 5 บท · build:literature',
        ],
    },
    {
        version: 'v1.157.0 (ปก Hub · vocab 100 · บรรยาย/พรรณนา)',
        date: 'ก่อนหน้า',
        badge: 'bg-orange-600',
        items: [
            '**ปก Hub มาตรฐาน** 15 ชิ้น — `pnpm build:hub-covers` (1280×720 SVG)',
            '**p5-focus** ขยายเป็น 100 คำ · `pnpm build:vocab-p5`',
            '**บทร้อยกรอง** ขยายใน poetry-hub 9 บท · build:poetry',
            '**บรรยาย vs พรรณนา** — `thai-narration-style-media.html` · migration 362–363',
        ],
    },
    {
        version: 'v1.156.0 (สังคม · อังกฤษ Hub + vocab ป.5)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**คลังสังคมศึกษาไทย** (`social-thailand-hub`) — แผนที่/สุโขทัย/พลเมือง · migration 359',
            '**คลังอังกฤษ ป.4-5** (`english-grammar-p45-hub`) — grammar/sight/instructions · migration 360',
            '**ขยาย vocab ป.5** — หมวด `p5-focus` 15 คำ · `pnpm build:vocab-p5`',
            'ผูกตัวชี้วัด migration 361 · backlog 17/17 เสร็จครบ',
        ],
    },
    {
        version: 'v1.155.0 (ข้อมูล · วิทย์ · สำนวน Hub)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            '**คลังข้อมูลและกราฟ** (`math-data-hub`) — แท่ง/รูปภาพ/ตาราง/ฝึกอ่าน · migration 355',
            '**คลังวิทยาศาสตร์ ป.4-5** (`science-p45-hub`) — สสาร/น้ำ/สัตว์/ย่อย · migration 356',
            '**คลังสำนวนไทย** (`thai-idiom-hub`) — 5 หมวด 48 รายการ · migration 357',
            'ผูกตัวชี้วัด migration 358 · backlog 14/17 เสร็จเต็ม',
        ],
    },
    {
        version: 'v1.154.0 (วรรณกรรม · ทศนิยม · เรขา Hub)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            '**คลังวรรณคดีวรรณกรรม** (`thai-literature-hub`) — 6 หมวด 26 รายการ · migration 351',
            '**คลังทศนิยม** (`math-decimal-hub`) — อ่าน/เทียบ/บวกลบ/เงิน · migration 352',
            '**คลังเรขาคณิต** (`math-geometry-hub`) — มุม/เส้นรอบ/พื้นที่/รูป2D · migration 353',
            'ผูกตัวชี้วัด migration 354 · backlog 17/17 เสร็จครบ',
        ],
    },
    {
        version: 'v1.153.0 (บทร้อยกรรม · โจทย์ปัญหา · แต่งข้อความ)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**คลังบทร้อยกรรม** (`thai-poetry-hub`) — 7 หมวด 36 รายการ · ท่องบท TTS · migration 347',
            '**โจทย์ปัญหา** (`math-word-problem-hub`) — บวกลบ/คูณหาร/2 ขั้น · คำสำคัญ+เฉลย · migration 348',
            '**คลังแต่งข้อความ** (`thai-writing-hub`) — สรุป/บันทึก/จดหมาย/คำขวัญ + checklist · migration 349',
            'ผูกตัวชี้วัด migration 350 · `pnpm build:poetry`',
        ],
    },
    {
        version: 'v1.152.0 (Hub ไทย 3 ชิ้น — วรรคตอน · ประโยค · อ่าน)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**คลังวรรคตอน** (`thai-punctuation-hub`) — 9 หมวด 66 รายการ · โหมดเติมเครื่องหมาย · migration 343',
            '**คลังประโยคไทย** (`thai-sentence-hub`) — 9 หมวด 61 รายการ · ทายส่วนประโยค · migration 344',
            '**คลังอ่านจับใจความ** (`thai-reading-hub`) — 5 หมวด 18 บทอ่าน · โหมดอ่านแล้วตอบ · migration 345',
            'ผูกตัวชี้วัด migration 346 · อัปเดต `docs/TEACHING-MEDIA-IDEAS.md`',
        ],
    },
    {
        version: 'v1.151.0 (ปก safe zone — หัวข้อไทยไม่ล้น)',
        date: '',
        badge: 'bg-sky-600',
        items: [
            'Reframe ปกที่หัวข้อฝังชิดขอบบน **50 ไฟล์** · `GameCoverThumb` + padding · สคริปต์ `audit:covers` / `fix:covers-safe-top`',
            '`verify:game` **Check 9b** เตือน safe zone · อัปเดต `COVER-PROMPT.md` + `GAME.md`',
        ],
    },
    {
        version: 'v1.150.0 (mini-farm-island ปกเต็มขอบ)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            '**Mini Farm Island** — ปกจิบิเต็มขอบ 1280×720 มีชื่อ **มินิฟาร์มไอส์แลนด์** + **Mini Farm Island** ไม่ถูกตัด',
            'อัปเดต `cover.png` + cache bust `?v=2` · Migration 329',
        ],
    },
    {
        version: 'v1.149.0 (แทนปก SVG ทั้งหมดเป็น PNG เต็มขอบ)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'แทนปก SVG/แบบเวกเตอร์เก่าด้วย PNG เต็มขอบ 1280×720 + ชื่อไทย/อังกฤษ: **Multiply Burst** · **Math Rally** · **Voxel Quiz** · **Platformer Blueprint**',
            'ลบ `cover.svg` ที่เหลือในเกมจริง · Migration 328',
        ],
    },
    {
        version: 'v1.148.0 (balloon-burst ปกจิบิใหม่)',
        date: '',
        badge: 'bg-pink-500',
        items: [
            '**Balloon Burst** — ปกจิบิเต็มขอบ 1280×720 มีชื่อ **Balloon Burst** + **คำประวิสรรชนีย์**',
            '`cover-chibi-full.png` · Migration 326–327',
        ],


    },
    {
        version: 'v1.147.0 (ปกคลังสื่อ — ไม่ซ้ำ + ตรงเนื้อหา)',
        date: '',
        badge: 'bg-violet-600',

        items: [
            'แก้ปกซ้ำ 3 ชิ้นที่ใช้ไฟล์เดียวกัน (math-fraction-hub / thai-grammar-hub / thai-script-hub)',
            'สร้างปกใหม่ตรงเนื้อหา: **แท่งเศษส่วนบวกลบ** · **คลังไวยากรณ์ไทย** · **Phonics A-apple B-ball C-cat**',
            'ใช้ชื่อไฟล์ใหม่ `cover-bars.png` / `cover-pos.png` ตัด cache ปกเก่า · Migration 324–325',
        ],

    },
    {
        version: 'v1.146.0 (สื่อมาตราตัวสะกด — T2)',
        date: '',
        badge: 'bg-rose-600',
        items: [
            '**สื่อการสอน** `thai-matra-chart` — มาตราตัวสะกด ป.1–3: 8 แม่ (กก กง กด กน กบ กม เกย เกอว) + ตัวสะกด + คำตัวอย่าง',
            'โหมด **✏️ ฝึก** — เห็นคำแล้วเลือกแม่มาตรา · คู่เกมตกปลา (`fishing`)',
            'หมวดคลังสื่อการสอน · Migration 323',
        ],
    },

    {
        version: 'v1.145.0 (สื่อตารางสูตรคูณ — M2)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            '**สื่อการสอน** `times-table` — ตารางสูตรคูณ 1–12 ป.2–4: แตะช่องไฮไลต์แถว/คอลัมน์ + อ่านสูตร / ทั้งแถว',
            'โหมด **✏️ ฝึก** — เลือกช่วงแม่ 1–5 / 1–9 / 1–12 · เลือกคำตอบ 4 ตัวเลือก · streak',
            'หมวดคลังสื่อการสอน · Migration 322',
        ],
    },

    {
        version: 'v1.144.0 (สื่อวัฏจักรน้ำ — S1)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            '**สื่อการสอน** `water-cycle` — วัฏจักรน้ำ ป.3–5: แผนภาพ 4 ขั้น (ระเหย · ควบแน่น · หยาดน้ำฟ้า · รวมตัว)',
            'โหมดเรียนรู้: แตะขั้น / เล่นวนอัตโนมัติ / TTS · โหมด **เรียงลำดับ** ลากตรวจคำตอบ',
            'หมวดคลังสื่อการสอน · Migration 321 · ปิดช่องว่างวิชาวิทยาศาสตร์',
        ],
    },

    {
        version: 'v1.143.0 (Phonics โหมดฝึก + แผนภาพสระไทย T1)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            '**Phonics Chart** — เสียงแบบห้องเรียน “a as in apple” + โหมด **✏️ ฝึก** (ฟังแล้วเลือกคำ · streak)',
            '**สื่อ T1** `thai-sara-chart` — แผนภาพสระไทย ป.1–2: สระสั้น / ยาว / ประสม แตะฟัง + คำตัวอย่าง · คู่เกม `thai-sara-run`',
            'Migration 320 seed · ปก PNG · หมวดคลังสื่อการสอน',
        ],
    },

    {
        version: 'v1.142.0 (สื่อ Phonics Chart — E1)',
        date: '',
        badge: 'bg-cyan-600',
        items: [
            '**สื่อการสอน** `phonics-chart` — แผนภูมิ phonics ป.1–3: A–Z · blends · digraphs แตะฟังเสียง + คำตัวอย่าง (TTS)',
            'หมวด **คลังสื่อการสอน** · `tracked_game=false` · ปก PNG 1280×720 · Migration 319 · ลิงก์ไปคลังคำศัพท์อังกฤษ',
        ],
    },

    {
        version: 'v1.141.0 (เครื่องมือสร้างสื่อ — เทมเพลต + Prompt + ปก)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**W1** `public/games/_template-media.html` — เทมเพลตสื่อการสอน (sidebar + แสดงเฉลย · ไม่มีคะแนน/อันดับ)',
            '**W2** `public/MEDIA-PROMPT.md` — contract ให้ AI สร้างสื่อ interactive · การ์ด **📚 สร้างสื่อการสอนด้วย AI** ใน GamesTab',
            '**W5** ชุดสำเร็จรูปปก **📚 สื่อการสอน** + สไตล์ `edu_poster` + ฉากสาธิตบนกระดาน — โทนห้องเรียน ไม่ใช่เกมอาร์เคด',
        ],
    },

    {
        version: 'v1.140.0 (สื่อเศษส่วนวงกลม / แท่ง — M3)',
        date: '',
        badge: 'bg-orange-500',
        items: [
            '**สื่อการสอน** `fraction-pieces` — โมเดลเศษส่วนแบบวงกลมและแท่ง ป.3–5: แตะ/ลากชิ้นส่วนเทียบสมมูล (เช่น ½ = ²⁄₄) · preset ตัวอย่าง + สุ่มฝึก · ลิงก์ไปเกม Pizza (`math-pizza`)',
            'หมวด **คลังสื่อการสอน** (media) · `tracked_game=false` · ปก PNG 1280×720 · Migration 318 seed',
            'เอกสาร backlog: `ไอเดียทำสื่อ.md` ติ๊ก M3 เสร็จ · คู่กับ `math-fraction-hub` (บวก/ลบ/เทียบ)',
        ],
    },

    {
        version: 'v1.139.0 (Math Fraction Hub — เศษส่วน ป.4)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**สื่อเศษส่วน** (`math-fraction-hub`) — 5 เรื่อง: แท่ง เทียบ บวก ลบ จำนวนเต็ม+เศษส่วน',
            '**แนว rounding** — sidebar สุ่มโจทย์ + แสดงเฉลยพร้อมแท่งภาพและคำอธิบาย',
            'migration 317 · path `/games/math/math-fraction-hub/` · game_docs v1.0.0',
        ],
    },

    {
        version: 'v1.138.0 (Thai Grammar Hub — ไวยากรณ์ ป.4-5)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**คลังไวยากรณ์ไทย** (`thai-grammar-hub`) — 9 หมวด 112 รายการ: นาม กริยา คุณศัพท์ บุพบท สันธาน',
            '**โหมดทายชนิดคำ** — ถามจากประโยคตัวอย่าง · จับคู่คำ–ชนิด · badge สีตาม POS',
            'scripts `seed-thai-grammar-data` + `build:grammar` · migration 316 · game_docs v1.0.0',
        ],
    },
    {
        version: 'v1.137.0 (Thai Script Hub — ไตรยางศ์ ป.1-4)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**คลังอักษรไทย** (`thai-script-hub`) — 12 หมวด 188 รายการ: พยัญชนะ 3 หมู่ สระ วรรณยุกต์ ไตรยางศ์',
            '**ป.4** — อักษรนำ หลักออกเสียง มาตราสะกด ไตรยางศ์ขั้นสูง · โหมดทายหมู่/กฎ',
            'scripts `seed-thai-script-data` + `build:script` · migration 290 · game_docs v1.0.0',
        ],
    },
    {
        version: 'v1.136.0 (Thai Vocab Hub — grid span loop)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**กริด span refit** — ResizeObserver ตอบสนองแค่ความกว้างกริดเปลี่ยน ไม่ refit เมื่อความสูงเปลี่ยนจากพลิกหลัง',
            '**gridSpanFitting** — ล็อกวัด layout กันซ้อน · retry cqh ครั้งเดียว · เอา scale autoplay ออก',
            'migration 289 · game_docs v1.7.3',
        ],
    },
    {
        version: 'v1.135.0 (Thai Vocab Hub — TTS lifecycle)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**disposeGameSession** — หยุด TTS + autoplay เมื่อ goHome / กลับ hub / ซ่อนแท็บ / parent navigate',
            '**speechGen** — ยกเลิกลำดับอ่าน (`setTimeout`) ค้างหลัง cancelSpeech · debounce ResizeObserver กริด',
            'autoplay scrollIntoView เฉพาะการ์ดนอกจอ · migration 288 · game_docs v1.7.2',
        ],
    },
    {
        version: 'v1.134.0 (KampaiHands restart + AR tuning log)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**KampaiHands v1.3.1** — `stop()` ปล่อย camera tracks + `srcObject=null` · `start()` teardown ก่อนเปิดใหม่ · `set mode()`',
            'แก้บัค restart กล้องไม่ทำงาน (`catch-numbers`, `multiply-burst`) · แพทเทิร์น `hands=null` หลัง stop',
            '**catch-numbers** ย้าย framediff → KampaiHands (เลื่อนตะกร้าด้วยมือ) · **AR-GAME.md v1.4.4** + Presets จูน + Pitfall §4.12',
        ],
    },
    {
        version: 'v1.133.0 (KampaiHands precision boost)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**KampaiHands v1.1.0** — map มือให้ตรง `object-fit:cover` + `lostHoldMs` กันหลุดชั่วคราว',
            'เพิ่ม `sweepSteps` ใน hit probe (กันนิ้วพุ่งเร็วแล้วทะลุวัตถุ) · จูน `balloon-burst` ให้ชนแม่นขึ้น',
        ],
    },
    {
        version: 'v1.132.0 (KampaiHands finger poke)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**KampaiHands v1.0.0** — engine มาตรฐานจิ้ม/ทับ/ชนวัตถุด้วยปลายนิ้วชี้ (MediaPipe Hands + camera_utils)',
            '**balloon-burst** + **`_template-ar-hands`** ย้ายมาใช้ KampaiHands · อัปเดต `AR-GAME.md` v1.4.0',
        ],
    },
    {
        version: 'v1.131.0 (Balloon Burst poke fix)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**KampaiAR v1.3.2** — แปลงพิกัดมือให้ตรง object-fit:cover · `displaySize` callback',
            '**balloon-burst** ชนลูกโป่งด้วยหลายปลายนิ้ว + `FINGER_HIT_PADDING` · แตะ scale พิกัดถูก',
        ],
    },
    {
        version: 'v1.130.0 (Hand skeleton + lock)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**KampaiAR v1.3.1** — โครงมือ `leftHandLandmarks`/`rightHandLandmarks` + ล็อกตำแหน่ง `handLockMs` หลังจับได้',
            '**balloon-burst** วาดโครงมือเส้นแทน cursor วงกลม · แสดง 🔒 ตอนล็อก',
            'อัปเดต `AR-GAME.md` v1.3.1',
        ],
    },
    {
        version: 'v1.131.0 (Thai Vocab Hub เฟส H)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**โหมดสุ่มการ์ด (Flash)** — รู้แล้ว/ทบทวน spaced repetition · ทิศ คำ→ความ / ความ→คำ / 🔊→คำ · ความคืบหน้า % บนการ์ดหมวด',
            '**ฟังทายคำ** — ฟัง TTS เลือกคำ (homophones ใช้ decoy กลุ่ม reading)',
            '**ฝึกคำที่พลาด** — แบนเนอร์คลิกได้ + ตัวกรองกริด "คำที่พลาด" · ลิงก์แดชบอร์ด',
            '**Quiz ตาม metadata** — antonyms จับคู่ pair_id · classifiers โจทย์เติมคำ · synonyms decoy กลุ่มเดียว',
            '**กริดพลิกหลัง** — ความหมายยาวขยายความสูงชั่วคราว แทน scrollbar (อ่านจากระยะได้ครบ)',
            'migration 285 · game_docs v1.7.1',
        ],
    },
    {
        version: 'v1.130.0 (Thai Vocab Hub — กริดคำยาว + อ่านอัตโนมัติ)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**กริดทบทวน** — คำยาวขยายแนวนอน (span 2–3) แทนตัดบรรทัดกลางพยางค์ · ตัวอักษรใหญ่ใน 3×3/4×4 (cqh)',
            '**อ่านอัตโนมัติ** — รอ TTS จบ → หน่วง → คำถัดไป · โหมด คำ/คำอ่าน/ความหมาย/ครบ · พลิกการ์ด · ไฮไลต์การ์ด',
            'migration 284 · game_docs v1.6.1',
        ],
    },
    {
        version: 'v1.129.0 (KampaiAR Hands detector)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**KampaiAR v1.3.0** — `DETECTOR:\'hands\'` (MediaPipe Hands) ติดตามปลายนิ้วชี้ซ้าย/ขวา · fallback framediff',
            '**balloon-burst** สลับใช้ `hands` detector · AR Calibration เพิ่มตัวเลือก Hands',
            'อัปเดต `AR-GAME.md` v1.3.0 + `_template-ar-hands` default `DETECTOR:\'hands\'`',
        ],
    },
    {
        version: 'v1.128.0 (Thai Vocab Hub เฟส E/F/G)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**เฟส E** — รายงานคำพลาด (ครู/ผู้ปกครอง) · Teacher Edu Hub จัดการคำศัพท์ + แท็บชั้นเรียน · quiz กรองตามชั้น',
            '**เฟส F** — metadata (`classifier_for`, `pair_id`, `synonym_group`, `origin_lang`) · `indicator_code` ทุกหมวด · scripts dedupe/enrich',
            '**เฟส G** — lazy load คำต่อหมวดจาก DB · ผูก mastery ผ่าน `record_vocab_missed_indicators` · sync DB→JSON · migration 280–281 · game_docs v1.6.0',
        ],
    },
    {
        version: 'v1.127.0 (Thai Vocab Hub เฟส D)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '**Thai Vocab Hub เฟส D** — คลังคำศัพท์ใน Supabase (`thai_vocab_*`) + RPC catalog/missed',
            'GamesTab ปุ่ม **จัดการคำศัพท์** — นำเข้า/ส่งออก CSV · PlayGame ส่ง `gameData.vocab` + sync คำพลาด',
            'หมวด lesson/spelling ผูก `indicator_code` · migration 278–279 · game_docs v1.5.0',
        ],
    },

    {
        version: 'v1.126.0 (แนวเกม game_play_style)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**แนวเกม 7 ประเภท** — แพลตฟอร์ม 2D · มองด้านบน · กระโดด · แข่งรถ · ยิง · พัสเซิล · 3D มายคราฟ',
            'GamesTab กรองรายการตามแนวก่อนแสดง · ตั้งค่าเกม + อัปโหลดใหม่เลือกแนวได้',
            'Character Studio แสดงเกมที่ผูกตัวละคร แยกตามแนว',
        ],
    },
    {
        version: 'v1.125.0 (scene preview จำลองเกม)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**CharacterSheetScenePreview** — ตัวละครเดิน/วิ่ง/กระโดด/หยุดขอบใน canvas · ใช้ `pickCharacterFrameIndex` เหมือน runtime',
            'Character Studio + อัปโหลดตัวละคร — แสดง scene P1/P2 · โชว์ท่า attack/happy ถ้า map แล้ว',
        ],
    },
    {
        version: 'v1.124.0 (pose catalog ครบ + studio sync)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**Pose map 5 กลุ่ม** — attack/crouch/slide/special/death ฯลฯ ใน `animation_config.extras` · admin UI พับกลุ่ม',
            '`KAMPAI.pickCharacterFrame` รองรับ state ครบ · preview ทุกท่าใน Character Studio',
            'Fix PoseMapper โหลด config ที่บันทึกแล้ว · game_docs v1.5.0',
        ],
    },
    {
        version: 'v1.123.0 (ตัดพื้นหลัง sprite ตัวละคร)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**ตัดพื้นหลังอัตโนมัติ** ในคลังตัวละคร — flood fill จากขอบ · preview checkerboard · ปรับความไว',
            '`src/lib/sprite-background.ts` + `pnpm process:sprite-bg` สำหรับ bundled assets',
            'thai-sara-run bunny sheets → PNG โปร่งใส',
        ],
    },
    {
        version: 'v1.122.0 (คลังตัวละคร — animation config)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**animation_config** (migration 265) — preset platformer-12: idle/walk/run/jump/hurt/happy · denormalize ลงเกม',
            'Admin: preview animation (idle/walk/run/jump) · auto-detect ขนาดเฟรมจาก PNG · `KAMPAI.pickCharacterFrame`',
            'thai-sara-run v1.2.0 · `CharacterSheetPreview` component',
        ],
    },
    {
        version: 'v1.121.0 (คลัง Sprite Sheet ตัวละคร)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            '**คลังตัวละคร** (`game_character_sheets`) — admin อัปโหลด PNG sprite sheet (P1 + P2 co-op) · เลือกใช้รายเกมใน GameSettings',
            'PlayGame ส่ง `init.character` → `KAMPAI.character` + `loadCharacterSheets()` · pilot: `thai-sara-run` fallback bundled git',
            'Migration 263/264 · `characterSheetsService` · ปุ่ม 🐰 คลังตัวละคร ใน GamesTab',
        ],
    },
    {
        version: 'v1.120.0 (Math Tank Raid + คืน Tank Commander)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'เกม **Math Tank Raid** (`math-tank-raid`) — รถถังคณิต ป.3-4 คู่·หาร·เศษส่วน (เกมใหม่ แยกต่างหาก)',
            'คืน **Tank Commander** (`tank-commander`) — วิทยาการคำนวณ ม.1-3 เวอร์ชันเดิม · ทั้งสองเกมเผยแพร่พร้อมกัน (migration 254)',
        ],
    },
    {
        version: 'v1.119.0 (เกมใหม่ — ตะลุยด่านสระพาสนุก ป.1-6)',
        date: '',
        badge: 'bg-pink-600',
        items: [
            'เกม **ตะลุยด่านสระพาสนุก** (`thai-sara-run`) — HTML5 Canvas platformer สอนสระไทย ป.1-6: กระต่ายกระโดด 2 ชั้น · ลูกโป่งคำตอบเจลลี่ · คอมโบ · KampaiVersus 90s',
            'ไฟล์: `public/games/thai/thai-sara-run.html` + ปก `thai-sara-run-cover.png` · Migration 251 seed + `game_docs`',
        ],
    },
    {
        version: 'v1.118.0 (คลังเกม — ปักหมุดเรียงลำดับจากหน้าฟронต์)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'หมวด **คลังเกมการศึกษา** (`/h/:identifier`): แอดมินปักหมุดเกม 📌 บนการ์ดโดยตรง — มีผล**ทุกเครื่อง** (คนละส่วนกับ ⭐ เกมโปรด localStorage และ 🎮 หน้าแรก)',
            'เกมที่ปักหมุดเรียงตาม `library_pin_order` (ลากจัดลำดับได้) · เกมที่ไม่ปักหมุดเรียง **ใหม่ล่าสุดก่อน** (`created_at desc`) · หมวดเกมไม่สน toolbar sort',
            'Migration 249: `library_pinned` + `library_pin_order` บน `educational_hub_items` · UI: `GamesCategorySection` + ปุ่ม 📌 ใน `EduHubItemCard` · service: `sortGamesLibraryItems` / `toggleLibraryPin`',
        ],
    },
    {
        version: 'v1.117.0 (หน้าแรก — โซน "เกมแนะนำ" ปรับการแสดงผลได้จากหลังบ้าน)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'โซน "🎮 เกมแนะนำ" หน้าแรก: แอดมินคุมการแสดงผลได้จาก **GamesTab** (educational-hub) — ขยาย **1 หรือ 2 แถว** + เลือก **3 โหมด**: เลื่อนเอง (snap, เดิม) / **เลื่อนอัตโนมัติ ขวา→ซ้าย (โชว์เคส marquee)** / กริดนิ่ง',
            'ปกเกม **เฟดเข้าทีละใบ (stagger)** — ตั้งเวลาเฟด (duration) + ความหน่วงระหว่างใบได้ · โหมด marquee ตั้งความเร็วเลื่อน (วินาที/รอบ) + หยุดเมื่อชี้/แตะ',
            'ใช้ตาราง `school_settings` (key-value) — ไม่มี migration/แก้ schema · reuse keyframe `news-ticker-rtl` เดิม · ค่าเริ่มต้น = พฤติกรรมเดิม (scroll/1 แถว) ของเก่าไม่กระทบ',
        ],
    },
    {
        version: 'v1.116.0 (หน้ารวมเกม — กริดวิดีโอ: การ์ดโชว์ปก 2 วิ แล้วเล่นเดโมเกม)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            '🎬 **กริดวิดีโอหน้ารวมเกม**: การ์ดเกมโชว์รูปปกก่อน → เข้าจอครบ ~2 วิ แล้ว **เล่นคลิปเดโมอัตโนมัติ** (มิวต์ วน) fade ทับปก — คอมโพเนนต์ `GameDemoPreview` ใช้ใน `EduHubItemCard` (ทุก grid หน้ารวมเกม) + **โซน "เกมแนะนำ" หน้าแรก** (carousel + ป๊อปอัป FeaturedGameDialog)',
            'ประสิทธิภาพ: เล่นเฉพาะการ์ด **ในจอ** (IntersectionObserver) · lazy `src` (`preload=none`) · เคารพ prefers-reduced-motion + โหมดประหยัดเน็ต (saveData) → โชว์รูปปกเฉย ๆ · ออกจอ = หยุด+คาย memory · เกมไม่มีคลิป = รูปปกปกติ (backward-safe)',
            'หลังบ้าน: คอลัมน์ `preview_video_url` (migration 241) + คอมโพเนนต์ `VideoUpload` (mp4/webm ≤15MB → bucket educational-hub) อัปคลิปต่อเกมได้ทั้งฟอร์มสร้างเกม + ดialog "ตั้งค่าเกม"',
            'ทดสอบ: `pnpm build` ผ่าน · เบราว์เซอร์ยืนยันโครงสร้าง (ปก + วิดีโอ overlay lazy/มิวต์) + เฉพาะเกมที่มีคลิปจึงมี `<video>` + graceful fallback ตอนคลิปโหลดไม่ได้ (คงรูปปก ไม่มี error)',
        ],
    },
    {
        version: 'v1.115.0 (จัดการหน้าแรก — บล็อก "เกมแนะนำ" จัดการได้จริง)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            '🎮 แก้บล็อก **"เกมแนะนำ" (featured_games)** ในตัวแก้หน้าแรกให้จัดการได้จริง — เดิมโผล่บนหน้าเว็บ (auto-inject) แต่ในตัวแก้เดสก์ท็อป **ไม่มี preview** (ล่องหน) + ถูก inject ต่อท้ายสุด (หาไม่เจอ · เซฟแล้วเกมเด้งไปอยู่ล่างสุด)',
            'เพิ่ม preview การ์ดเกมใน `HomepagePreview` + ดึงโลจิกตำแหน่ง auto-inject (`featured_hero`/`featured_games`) เป็น util ร่วม `src/components/home/featuredBlocks.ts` ใช้ทั้งหน้าเว็บจริง (`Index`) + ตัวแก้ (`HomepageManager`) → ตำแหน่งตรงกัน · เปิด/ปิด/ลากเรียงได้ · เซฟไม่ทำเกมเด้งท้าย',
            'ทดสอบ: util logic 8/8 (ข้อมูลจริง + กรณีซ่อน/ย้ายโซน/idempotent) · `pnpm build` ผ่าน · หน้าแรกจริง render โซนเกมแนะนำปกติ ไม่ regress',
        ],
    },
    {
        version: 'v1.114.0 (ระบบออนไลน์เฟส 4 — rollout: KampaiMatch smooth + math-rally + docs)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'เฟส 4 — **rollout netcode เข้าเฟรมเวิร์กกลาง**: `KampaiMatch` interpolate ตำแหน่งคู่แข่งผ่าน kampai-net แล้วเปิด `match.opponents()` (มี `v` = ตำแหน่ง interpolated) → **ทุกเกม race/score อ่านต่อเฟรมได้ลื่นทันที** (KampaiVersus ส่งต่อให้ด้วย) · ลด throttle ส่งคะแนน 120→80ms',
            'เกมตัวอย่าง **math-rally**: เปลี่ยนจากเซ็ต `rival.dist` ดิบตอนรับ event (กระโดดทุก ~150ms = กระตุก) → อ่าน `match.opponents()` แบบ interpolated ใน loop (ลื่น) · โหลด `kampai-net.js` · backward-safe (ไม่มี net = ค่าดิบ)',
            'เอกสาร: เพิ่มหัวข้อ **Netcode** ใน GAME.md (ทางลัด match.opponents() + host-authority + prediction) · ทดสอบ: math-rally verify 10/10 ผ่าน + browser loop เดินจริง (rival ขยับ, ไม่มี error, ไม่ regress vs คอม)',
            'เกมแอ็กชันที่เหลือ (tank-commander host-authority, blocky-safari) = rollout ต่อไปที่ต้องทดสอบ 2 เครื่องจริง',
        ],
    },
    {
        version: 'v1.113.0 (ระบบออนไลน์เฟส 3 — client-side prediction + reconciliation)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'เฟส 3 — **client-side prediction**: peer ทำนายตัวเองให้ตอบสนอง input ทันที (ไม่รอ host ~100ms) แล้ว **reconcile** เข้าหา world ของ host แบบนุ่ม → คุมตัวเองรู้สึก "ทันมือ" แม้ latency สูง',
            'เพิ่ม API `predictor({step,fields,blend,maxLead,init,localId})` + `predictStep(dt,input)` + `localView()` · `maxLead` กันทำนายนำ host เกินขีด (กันทะลุกำแพง — host ยังเป็น authoritative)',
            'ทดสอบ Node 7/7: instant response (ไม่รอ host) · reconcile blend เข้าหา authoritative · พิสูจน์ wall-case (ไม่มี clamp ทะลุ x=90 · maxLead:15 จำกัด x=65) · browser โหลด v1.2.0 + API ครบ',
        ],
    },
    {
        version: 'v1.112.0 (ระบบออนไลน์เฟส 2 — host-authority รองรับหลายคน + แก้ jitter)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'เฟส 2 — **host-authority star topology** ใน `kampai-net.js`: host จำลองโลกทั้งหมด + broadcast world snapshot, peer ส่งแค่ input → ตัด "authority-fighting" (ต้นเหตุ tank สั่น) + traffic O(N) แทน mesh O(N²) → **รองรับ 4-8 คน**',
            'เพิ่ม API: `setHost()` · `localWorld(ents)` (host) · `localInput(obj)` + `viewEntity(id)` (peer อ่านโลกแบบ interpolate) · `input(peerId)`/`inputs()` (host อ่าน input) · entity โผล่/หายระหว่าง snapshot ไม่พัง',
            'ทดสอบ: Node 19/19 (peer-broadcast + world interp + input + emit routing) + **end-to-end sim 1 host + 2 peers 8/8** — peer ทั้งคู่เห็นตำแหน่งตรงกัน (authoritative เดียว = ไม่ diverge) + ตามหลัง ~100ms (ลื่น)',
        ],
    },
    {
        version: 'v1.111.0 (ระบบออนไลน์เฟส 0-1 — ปลดคอขวด + kampai-net.js interpolation)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            '🌐 **เริ่มยกเครื่องระบบเล่นออนไลน์ (แนวทาง A)** ให้ลื่นขึ้น + รองรับเกิน 2 คน — ทำที่ shared layer มีผลกับทุกเกมที่ใช้ `KAMPAI.online`/`KampaiMatch`',
            'เฟส 0 — ปลดคอขวด: ตั้ง `realtime.params.eventsPerSecond: 30` ใน supabase client (เดิมใช้ default 10/s ที่ throttle เกมแอ็กชันให้กระตุก)',
            'เฟส 1 — `public/games/kampai-net.js` (keystone): network tick แยกจาก render + **snapshot interpolation** (เรนเดอร์ย้อนหลัง ~100ms แล้ว lerp ระหว่าง 2 snapshot) → คู่แข่งขยับลื่นแทนการ set ตำแหน่งดิบที่กระโดดเป็นก้อน · lerp มุมแบบทางสั้น · timebase = เวลาตอนรับ (ไม่ต้อง sync นาฬิกาข้ามเครื่อง)',
            'ทดสอบ: Node controlled-clock 11/11 ผ่าน (interpolate/angle-wrap/starvation/prune) + เบราว์เซอร์ยืนยัน x,y กึ่งกลาง + มุมทางสั้นถูกต้อง · แอปบูตปกติหลังเปลี่ยน client config',
        ],
    },
    {
        version: 'v1.110.0 (math-runner — มือถือเล่นแนวนอน + ปุ่ม ▲▼ วิชวลกดง่าย)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            '🐛 **แก้บั๊กกดเริ่มเกมไม่ได้บนมือถือ (root cause)** — `checkOrientation()` ถูกเรียกตอนโหลด แต่ไปอ้าง `started` ที่ประกาศทีหลัง → **TDZ ReferenceError** ทำให้สคริปต์ค้างทั้งไฟล์ (`startSinglePlayer` ไม่ถูกผูก) เฉพาะบนจอสัมผัส+แนวตั้ง (`is-touch`=true → `show`=true → แตะ `started`) · เดสก์ท็อปไม่เจอเพราะ short-circuit. แก้: ย้ายประกาศ `started/isGameOver` ขึ้นก่อนบล็อกมือถือ',
            'math-runner บนมือถือ: **บังคับเล่นแนวนอน** — overlay "หมุนเครื่อง" แสดง **เฉพาะตอนเล่นจริง** (จอเมนูไม่ถูกบัง กดเริ่มได้เสมอ) + หยุดเวลา/เกมชั่วคราว (กลับแนวนอน = เล่นต่อ) · ตรวจ orientation ด้วย `matchMedia` + เช็คซ้ำหน่วงเวลา · **ปุ่ม "▶ เริ่มเล่นเลย" กันค้าง** (เครื่องล็อกหมุน/อยู่ในกรอบไม่หมุน) — เดสก์ท็อปไม่กระทบ',
            'เพิ่ม **ปุ่ม ▲▼ วิชวล กดง่าย** สำหรับสลับเลน (แสดงเฉพาะจอสัมผัส) — โหมด 1 คน = ขวาล่าง (นิ้วโป้งขวา) · โหมด 2 คน = ซ้าย P1 / ขวา P2 · ปุ่ม ≥66px + เอฟเฟกต์กด · คงระบบแตะครึ่งจอเดิมไว้ด้วย',
            'ทดสอบในเบราว์เซอร์: overlay หมุนเครื่อง (portrait+touch) · gamePaused หยุดเวลา · ปุ่มสลับเลนถูกต้อง (confused-aware + clamp) · เดสก์ท็อปไม่มีปุ่ม/overlay · game_docs migration 239 (v2.1.0)',
        ],
    },
    {
        version: 'v1.109.0 (math-runner v2 — Mix default + ความยากใช้งานจริง + ขยายหัวใจ/ไอเทม)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'math-runner: ค่าเริ่มต้นเครื่องหมาย **Mix** (สุ่ม +−×÷) + ความยาก **ง่าย**',
            'ปุ่มความยาก (ง่ายมาก/ง่าย/ยาก) **มีผลจริง**: ง่ายมาก = เลขน้อย/บล็อกช้า/ไม่มีมอนสเตอร์/ตอบผิดไม่เสียหัวใจ · ยาก = เลขใหญ่ + โจทย์หาตัวแปร (? × B = Ans) + เร็วขึ้น + มอนสเตอร์เยอะ + ตอบผิดเสียหัวใจ (กันความยากรั่วเข้าโหมดออนไลน์/2 คน)',
            'ขยายระบบหัวใจ: เพดาน **5 ดวง** · คอมโบครบ 8 → ได้หัวใจ · ตอบผิด/ชนมอนสเตอร์ = เสียหัวใจ · มีหัวใจทั้งโหมดผจญภัย + แข่งเวลา · ไอเทม 1-UP 🍀',
            'ไอเทมใหม่: ✖️2 คะแนนคูณสอง · 🧲 แม่เหล็กดูดไอเทม/เหรียญเข้าเลน · 💣 ระเบิดเคลียร์มอนสเตอร์ทั้งจอ · ทดสอบในเบราว์เซอร์ครบ · game_docs migration 238 (v2.0.0)',
        ],
    },
    {
        version: 'v1.108.0 (จอจบเกมรวม XP ในจอเดียว + แก้ math-runner ก้อนคำตอบแยกอิสระ)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'มาตรฐานใหม่ "จอจบเกมเดียว": wrapper ส่งผล XP/เลเวล/เหรียญกลับเข้าเกม → KAMPAI SDK ฝังแถบ XP ลงในการ์ด GAME OVER ของเกมเอง (`<div id="kampai-result">`) → **ไม่มีการ์ด XP ลอยซ้อนทับ/ปุ่มซ้ำ** อีก (เกมเก่าที่ยังไม่มี slot ยังเด้งการ์ดลอยเหมือนเดิม — backward-safe)',
            'เพิ่ม `KAMPAI.showResult()` / `KAMPAI.onResult()` + slot `#kampai-result` ในเทมเพลตจอจบทุกตัว (`_template-full`/`_template-versus`/`_template-folder`) + กฎ GAME.md',
            'แก้เกม math-runner: ก้อนคำตอบ 4 ก้อนเป็นอิสระต่อกัน — ชนก้อนในเลนเดียวกับเรา = ตอบ (ถูก/ผิด) · ก้อนเลนอื่นลอยผ่านปกติ ไม่จางหาย · ตอบได้หลายก้อนต่อคำถาม (เดิมชน 1 ก้อน อีก 3 จางหายทันที)',
        ],
    },
    {
        version: 'v1.107.0 (Rollout "แข่ง 2 คน" — ทยอยติดตั้ง KampaiVersus ให้เกมเดิม 23 เกมแรก)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'retrofit เกมเดี่ยวให้มีโหมด "2 คนเครื่องนี้ (local hot-seat) + ออนไลน์": ปลอดภัยออนไลน์, พลเมืองดี (judgment MCQ), ห่วงโซ่อาหาร (เรียงลำดับ), กลุ่มเกม 3 มิติ block/coord/net/solid-3d + globe-3d (Three.js MCQ)',
            'อัปเกรดเกมที่มีออนไลน์อยู่แล้ว (KampaiMatch → KampaiVersus) ให้เพิ่มโหมด local hot-seat ฟรี — 14 เกม: social-quiz, color-mix, symmetry-art, cashier, vocab-race, handwash-order, plate-builder, number-line, order-it, sci-sort, veggie-garden, listen-spell, math-rally, sink-float, balloon-fighter',
            'ทุกเกมผ่าน verify:game 10/10 (รวม Check 11 บังคับ 2 ผู้เล่น) · seed เดียวกัน → P1/P2 โจทย์ตรงกัน ยุติธรรม · เก็บสถิติแชมป์ห้องเมื่อเลือกคู่แข่งจากรายชื่อ (migration 208)',
            'รวม 23/98 เกม · game_docs migration ต่อกลุ่ม (230-236) · rollout ต่อเนื่อง: เกม 1P ที่เหลือ + React + AR',
        ],
    },
    {
        version: 'v1.106.0 (ระบบ "แข่ง 2 คน" ทุกเกม — เฟรมเวิร์ก KampaiVersus: เดี่ยว + local hot-seat + online)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'เฟรมเวิร์กกลางใหม่ `/games/kampai-versus.js` (`KampaiVersus`) — drop-in เดียวให้ทุกเกมแข่ง 2 คนได้ครบ 3 โหมดจาก wiring ชุดเดียว: **เดี่ยว · 2 คนเครื่องนี้ (local hot-seat จอเดียว ไม่แบ่งจอ) · ออนไลน์** (delegate `kampai-match.js`)',
            'Local hot-seat: P1 เล่นจบ → "ส่งเครื่องให้ P2" → P2 เล่น (**seed เดียวกัน = โจทย์/โลกตรงกัน ยุติธรรม**) → จอเทียบผู้ชนะ · เลือกคู่แข่ง P2 จากรายชื่อห้อง (เก็บสถิติแชมป์/head-to-head) หรือ "เล่นเร็ว" ไม่ระบุชื่อ',
            'เก็บสถิติแมตช์ reuse โครงเดิม (migration 208 — `online_matches` source=local + wrapper `versusEnd`) · sabotage "ตอบถูก = ป่วนคู่แข่ง" เป็นออปชั่นรายเกม (`sabotage:true`)',
            'เทมเพลตใหม่ `_template-versus.html` + กฎ GAME.md "ทุกเกมต้องแข่ง 2 คนได้" + `verify:game` **Check 11** (บังคับมีทาง 2 ผู้เล่น) — เริ่ม rollout retrofit เกมเดิมทั้งหมด',
        ],
    },
    {
        version: 'v1.105.0 (อัพเกรด "Blocky Safari" — โหมดออนไลน์แข่ง + ตอบถูกป่วนคู่แข่ง)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'เกมวิทยาศาสตร์ ป.4 จำแนกสัตว์ 3D (`science/blocky-safari`) v3.0.0: เพิ่ม **โหมดออนไลน์แข่งต่างเครื่อง** ด้วย `kampai-match.js` (สร้าง/เข้าห้องรหัส 4 หลัก · นับถอยหลังซิงค์ · แถบคะแนนสด · จัดอันดับผู้ชนะ) — โหมดเดี่ยวเดิมคงทุกอย่าง',
            'แมคคานิกแข่งขันใหม่ "ตอบถูก = ป่วนคู่แข่ง": ทุกครั้งที่เก็บสัตว์ถูก → โลกของคู่แข่งจะเพิ่มความเร็วการไล่ล่า + เกิดสัตว์ดุพิเศษรอบตัว (ตัวคูณค่อย ๆ ลดกลับสู่ปกติ) กระตุ้นให้รีบตอบให้ถูก',
            'โลกแข่งใช้ seed เดียวกัน (รหัสห้อง + เลขด่าน) → ทุกเครื่องได้เป้าหมาย/สัตว์/ตำแหน่งเหมือนกัน ยุติธรรม · sabotage ใช้กลไก report/onOpponent ของ KampaiMatch (ไม่ต้อง sync ตำแหน่ง — network เบา)',
            'จูนความแรง sabotage + เวลาแมตช์ได้ที่ config.js (SAB_*/ONLINE_DURATION) · ผ่าน verify:game 10/10 + ทดสอบ logic ในเบราว์เซอร์ (sabotage/seed/regression เดี่ยว) · game_docs migration 229',
        ],
    },
    {
        version: 'v1.104.0 (เพิ่ม "เสียงไทย" 3 โหมดให้เกมอังกฤษ 4 เกม + อัพเกรด KAMPAI SDK)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'อัพเกรด `kampai-sdk.js` (single source ของทุกเกม) — เพิ่ม `Sound.speakBilingual(en, th, opts)` + state `_voiceMode` (en/th/both) + ปุ่ม 🌐 ลอยมุมซ้ายบน เปลี่ยน 3 โหมดเสียงอ่าน จำค่า localStorage',
            'เกมที่เพิ่มแล้ว: `vocab-hub` (3 โหมดในตัวเกม) · `reading-quest` (popup ศัพท์อ่าน EN+ไทย) · `phonics-pop` · `listen-spell` · `vocab-move` — รวม 5 เกม',
            'Spoiler protection: เกมควิซที่เสียง = "คำถาม" (phonics-pop / listen-spell / vocab-move) บังคับ EN ตอนเล่นโจทย์ ปล่อยเสียงไทยเฉพาะตอน reveal/correct → กันเฉลย',
            'Backward compatible: `Sound.speak(text, lang)` API เดิมไม่แตะ เกมอื่นที่ยังไม่ migrate ใช้งานต่อได้ปกติ — fallback stub ของทุกเกมที่ปรับ มี `speakBilingual` stub กันพังถ้า SDK โหลดไม่ได้',
        ],
    },
    {
        version: 'v1.103.0 (ฟีเจอร์ใหม่ "English Quest" — แอปเรียนศัพท์อังกฤษรายวันแบบเกม ป.4-6)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'ฟีเจอร์เรียนคำศัพท์อังกฤษแบบ gamified สำหรับนักเรียน (route `/english-quest`): เลือกโลกผจญภัยตามธีม (สัตว์/อาหาร/โรงเรียน) → เรียนการ์ดคำ (ฟังเสียง TTS) → ทำแบบทดสอบ → เก็บดาว + XP',
            'มีมาสคอตจิ้งจอกตั้งชื่อเองได้ + เลเวล/แถบ XP/สถิติเรียนต่อเนื่อง (streak) — บันทึกความคืบหน้าผูกกับนักเรียนฝั่ง server (เข้าผ่านรหัสนักเรียนเหมือนหน้าเล่นเกม)',
            'ขี่ระบบ gamification กลางเดิม: เรียนจบ 1 บท → record_game_session → ได้ XP วิชาภาษาอังกฤษ + นับ streak + ขึ้นอันดับ อัตโนมัติ (reuse ไม่สร้าง engine ใหม่)',
            'หลังบ้านใหม่: ตาราง english_quest_worlds/lessons/words/progress + RPC get_state/complete_lesson/set_mascot (RLS ครบ) · หลักสูตรชุดแรก 3 โลก × 60 คำ ป.4-6 (migration 222–223) แก้/เพิ่มคำได้',
            'ทำตามแนวแอปเรียนภาษาเด็กยอดนิยม แต่ตัดส่วนขายของ/โฆษณา/ลิงก์ผู้ขายออกทั้งหมด',
        ],
    },
    {
        version: 'v1.102.0 (เกมคณิต AR "ขยับตอบเลข" — เอียงตัวซ้าย/ขวาเลือกคำตอบ ป.4-6)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'เกมคณิตศาสตร์ ป.4-6 แนวตอบคำถาม 2 ตัวเลือก (`math/math-move-quiz`): ใช้กล้องจับการเคลื่อนไหว เอียงตัวไปทางซ้าย (A) หรือขวา (B) แล้วค้างไว้จนแถบเต็มเพื่อเลือกคำตอบ — สร้างบน KampaiAR engine',
            'Layout ใหม่ครั้งแรกของหมวด AR: จอเกมแสดงเต็มจอ + กล่องกล้องแทร็คขนาดเล็กที่มุมล่างขวา (ต่างจากเกม AR เดิมที่ใช้ภาพกล้องเต็มจอ) เหมาะกับการเล่นเป็นกลุ่มบนจอใหญ่',
            'มีโหมดแตะสำรองอัตโนมัติเมื่อเครื่องไม่มีกล้อง/ปฏิเสธสิทธิ์ (แตะแผงคำตอบได้), โบนัสคะแนนเมื่อตอบไว, สุ่มลำดับโจทย์ และเชื่อม KAMPAI SDK (Leaderboard/สถิติ/เสียง) ครบ',
            'ผ่านการตรวจสอบ verify:game 10/10 ข้อ (รวม Check 10 — AR engine) ติดตั้งด้วย SQL migration 221 พร้อม game_docs เรียบร้อย',
        ],
    },
    {
        version: 'v1.101.0 (เกมวิทยาศาสตร์ "Blocky Safari" — สุดยอดนักสำรวจพิทักษ์สัตว์โลก ป.4)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'เกมวิทยาศาสตร์ ป.4 เรื่องการจำแนกประเภทกลุ่มสัตว์ (`science/blocky-safari`): พัฒนาเกมสำรวจ 3D ด้วย Three.js ช่วยเหลือและจำแนกกลุ่มสัตว์ (สัตว์เลี้ยงลูกด้วยนม สัตว์ปีก สัตว์เลื้อยคลาน สัตว์สะเทินน้ำสะเทินบก และปลา)',
            'ฟีเจอร์เด่น: ระบบกล้องวิ่งตามตัวละครทรงลูกบาศก์สุดน่ารัก, ป้ายชื่อสัตว์ลอยได้แบบบิลบอร์ด 2D หมุนเข้าหากล้องอัตโนมัติ, ระบบสุ่มเกิดและการเคลื่อนที่ลอยตัวของกลุ่มสัตว์ป่า',
            'ระบบตอบคำถามแยกประเภทสัตว์พร้อมระบบใบ้คำถามและเอฟเฟกต์การสั่นป้ายเมื่อตอบผิด, การเชื่อมโยงสถิติโปรไฟล์ (Best Score, Plays) และบอร์ดสถิติในเกม (Leaderboard) ร่วมกับ KAMPAI SDK อย่างสมบูรณ์',
            'ผ่านการตรวจสอบ verify:game 9/9 ข้อ พร้อมการติดตั้งด้วย SQL migration 220 รองรับการเข้าชมและใช้งานผ่านเส้นทางระบบจริงเรียบร้อย',
        ],
    },
    {
        version: 'v1.100.0 (เกมวิทยาศาสตร์ "Genetic Treasure Quest" — ล่าสมบัติพันธุศาสตร์ ป.6/ม.ต้น)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'เกมวิทยาศาสตร์ ป.6/ม.ต้น เรื่องพันธุศาสตร์และการถ่ายทอดลักษณะ (`science/genetic-quest`): พัฒนาเกมแนว RPG 2D ด้วย Phaser 3 ผจญภัยบนเกาะจีโนมขนาดใหญ่ 4000x4000 พิกเซล แยกเป็น 7 กลุ่มระบบนิเวศ',
            'ฟีเจอร์เด่น: หีบสมบัติพันธุศาสตร์ 50 แห่ง, มอนสเตอร์ยีนกลายพันธุ์ไล่ล่าผู้เล่นบนแผนที่, ระบบตอบคำถามสะสมชิ้นส่วน DNA (A, T, C, G, Sugars, Phosphates) เพื่อนำมาเก็บสะสมในกระเป๋า',
            'ระบบความก้าวหน้าและการปลดล็อกความสำเร็จ (Achievements), การสะสมสถิติ EXP, การเลเวลอัปเพิ่มขีดจำกัดเลือด และเชื่อมโยง KAMPAI SDK บันทึกสถิติ Leaderboard ครบครัน',
            'ผ่านการตรวจสอบ verify:game 9/9 ข้อ พร้อมสำหรับอัปโหลดด้วย SQL migration 219 เพื่อรองรับข้อมูลเกมและรายละเอียดลงในฐานข้อมูลหลัก',
        ],
    },
    {
        version: 'v1.99.0 (เกมวิทยาศาสตร์ "Digestive System AR Explorer" — ระบบย่อยอาหารมหัศจรรย์ ป.4-6)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'เกมวิทยาศาตร์ ป.4-6 เรื่องโครงสร้างและหน้าที่อวัยวะในระบบย่อยอาหาร (`science/digestive-ar`): เรียนรู้กายวิภาคผ่านระบบตรวจจับท่าทางมือแบบไฮเทค (Index/Thumb pinching) หรือเล่นโหมดสัมผัส/เมาส์ลากแบบมีโฮโลแกรมบอกใบ้',
            'พัฒนาลอจิกและฟิสิกส์ลากวางอัญรูป (Drag & Drop) เชื่อมต่อด้วยเส้นประโฮโลแกรมอัจฉริยะ (Beziers) พร้อมฝุ่นอนุภาคเวทมนตร์ (Particles) และพลุกระดาษเฉลองชัย',
            'ผูกติดกับ KAMPAI SDK สมบูรณ์แบบ: บันทึกคะแนนและสถิติเวลา Leaderboard, ปุ่มปิด/เปิดเสียง BGM/SFX ที่ไม่ทับซ้อนกับ UI หลัก',
            'ผ่านการตรวจสอบ verify:game 9/9 ข้อ พร้อมสำหรับอัปโหลดด้วย SQL migration 218 เพื่อรองรับข้อมูลเกมและรายละเอียดลงในฐานข้อมูลหลัก',
        ],
    },
    {
        version: 'v1.98.0 (เกมคณิตศาสตร์ "Farm Adventure" — ภารกิจวัดความยาวในฟาร์มมหาสนุก ป.4)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'เกมคณิตศาสตร์ ป.4 เรื่องการวัดความยาวและหน่วยวัดความยาว (`math/farm-adventure`): ผจญภัยฟื้นฟูฟาร์ม Chibi ผ่าน 5 ด่าน (วัดความยาวแปลงผัก, เปรียบเทียบหน่วย, แปลงหน่วย mm/cm/m/km, บวก-ลบความยาว, โจทย์ปัญหาประยุกต์)',
            'ฟีเจอร์ครบถ้วนตามมาตรฐาน: ระบบหัวใจ 5 ดวง, ระบบ streak combo โบนัส, การสะสมเหรียญทองเพื่อปลดล็อกสัตว์เลี้ยง Chibi (หมู วัว กระต่าย ไก่ ม้า) และการเลือกเพศชาวนาน้อย',
            'เชื่อมโยง KAMPAI SDK สมบูรณ์แบบ: บันทึกประวัติและคะแนนสูงสุดลงระบบ, leaderboard ในเกม, และมีปุ่มเปิด/ปิดเสียง SFX/BGM ครบถ้วน',
            'รัน verify:game ผ่าน 9/9 checks เรียบร้อย พร้อมไฟล์ SQL migration 217 สำหรับ seed ข้อมูลเกมและ game_docs เข้าสู่ educational-hub',
        ],
    },
    {
        version: 'v1.97.0 (เกม AR "จรวดพลังงาน" — โชว์ energy meter ครบ Tier 2 ทั้ง 3 แนว)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'เกม AR ตัวที่ 3 ของ engine Tier 2 → "🚀 จรวดพลังงาน" (`science/energy-rocket`): ขยับตัว/วิ่งอยู่กับที่เติมพลังจนเต็ม → ปล่อยจรวด (ใช้ `onEnergy`) — หยุดนิ่งพลังไหลลง บังคับเคลื่อนไหวต่อเนื่อง (ออกกำลัง)',
            'วัดพลังด้วย framediff (ไม่พึ่ง CDN — ทนเครื่องโรงเรียน) + ความรู้เรื่องพลังงาน/การเคลื่อนไหว · fallback แตะปุ่ม "ออกแรง" · verify:game 9/9 + Check 10 AR',
            'ครบ 3 แนว Tier 2 แล้ว: ยกมือ (hands) · กระโดด-ย่อ (gesture) · พลัง (energy) — ไม่แตะ engine เพิ่ม (ใช้ v1.1.0) · seed migration 216 + game_docs (apply remote)',
        ],
    },
    {
        version: 'v1.96.0 (เกม AR "กระโดดเลขคู่-คี่" — โชว์ gesture jump/squat)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'เกม AR ตัวอย่างตัวที่ 2 ของ engine Tier 2 → "🦘 กระโดดเลขคู่-คี่" (`math/jump-even-odd`): กระโดด=เลขคู่ · ย่อตัว=เลขคี่ ใช้ `onGesture` (คอมมิตทันที ไม่ต้องค้าง) — แนวเคลื่อนไหวเต็มตัว เหมาะเล่นกลุ่ม/พละ',
            'fallback แตะ 2 ป้าย (เครื่องไม่มีกล้องเล่นได้) · ตรวจ jump/squat ด้วย MediaPipe Pose (ความเร็วแกน Y สะโพก) · verify:game 9/9 + Check 10 AR',
            'seed migration 215 + game_docs (apply remote แล้ว) — ต่อยอดจาก engine v1.1.0 (v1.95.0) โดยไม่แตะ engine เพิ่ม',
        ],
    },
    {
        version: 'v1.95.0 (AR Engine Tier 2 — ยกมือ/กระโดด/พลัง + เกม "ยกมือตอบ")',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'ขยาย engine `kampai-ar.js` v1.0.0 → v1.1.0: โหมด `hands` (ยกมือ ซ้าย/ขวา/สองมือ → เลือกคำตอบ, reuse hold→commit เดิม) + gesture `jump`/`squat` (onGesture) + พลังเคลื่อนไหว (onEnergy/ar.energy) + getters ar.y/ar.hands — backward compatible (เกม AR เดิมไม่กระทบ)',
            'เกม AR ตัวอย่าง "🙌 ยกมือตอบ" (`english/hands-up-quiz`) — ยกมือข้างที่ตรงคำตอบค้างไว้ + fallback แตะ · ตรวจด้วย MediaPipe Pose (ข้อมือเทียบไหล่) · verify:game 9/9 + Check 10 AR',
            'seed migration 214 (+ game_docs) · เอกสาร AR-GAME.md อัปเป็น v1.1.0 (โหมด/knob/API ใหม่ + Performance Tuning Log)',
        ],
    },
    {
        version: 'v1.94.0 (หน้าแรก — โซน "เกมแนะนำ" เลื่อนแนวนอน + ป๊อปอัปรายละเอียด)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'โซน "🎮 เกมแนะนำ" บนหน้าแรก — การ์ดปกเกมเลื่อนแนวนอน คลิกการ์ด → ป๊อปอัปรายละเอียด (ปก/คำอธิบาย/วิชา/ระดับชั้น/แท็ก/อันดับผู้เล่น top-5) + ปุ่ม "เล่นเลย" ไป /play/:slug — ดูเกมได้โดยไม่ต้องเข้าเมนูหลายชั้น',
            'เลือกเกมเองจากหลังบ้าน: ปุ่ม "🎮 หน้าแรก" (ปักหมุด) ในการ์ดเกม GamesTab → คอลัมน์ใหม่ educational_hub_items.homepage_featured (migration 213) · โซนซ่อนอัตโนมัติเมื่อไม่มีเกมปักหมุด',
            'เป็น section block จัดการได้ในตัวแก้เลย์เอาท์หน้าแรก (BlockPalette "เกมแนะนำ") + auto-inject ต่อจาก featured_hero ทั้ง desktop/mobile',
        ],
    },
    {
        version: 'v1.93.0 (ปก AI — เพิ่มตัวละครสาย "ผู้สร้าง" + แกนคุมขนาดตัวละคร)',
        date: '',
        badge: 'bg-pink-600',
        items: [
            'เพิ่มตัวเอก 6 แบบ: เด็กนักประดิษฐ์/เมกเกอร์ · โปรแกรมเมอร์น้อย · ศิลปิน/นักออกแบบน้อย · ตัวการ์ตูนมาสคอตกลม · สิ่งของมีชีวิต (ดินสอ/หนังสือ) · ฮีโร่จิ๋วใส่ผ้าคลุม (รวมเป็น 18 แบบ)',
            'เพิ่มแกนใหม่ "ขนาดตัวละคร": เล็ก (เน้นฉาก) / กลาง (สมดุล) / ใหญ่ (โดดเด่น) — คุมความเด่นของตัวละครในภาพได้ ("ไม่ใหญ่มาก" ก็เลือก เล็ก/กลาง)',
            'ชุดสำเร็จรูป 12 ชุดเซ็ตค่าขนาดให้เหมาะธีม (แอ็กชัน/เวทมนตร์ = ใหญ่ · นิทาน/ใต้ทะเล = เล็ก) — ขยายใน `coverPresets.ts` ที่เดียว Dialog/สุ่ม เด้งครบเอง',
        ],
    },
    {
        version: 'v1.92.0 (ปก AI — ขยายคลังคำสั่งเช็กลิสต์ให้ละเอียด/หลากหลายขึ้น)',
        date: '',
        badge: 'bg-pink-600',
        items: [
            'เพิ่มตัวเลือกในทุกแกนเดิม: สไตล์ภาพ 12 แบบ (เพิ่ม คอมมิค/ดินปั้น/กระดาษตัด/วอกเซล/สีเทียน/เวกเตอร์) · โทนสี 12 · ตัวเอก 12 (ครู/ชุดไทย/นักวิทย์/พ่อมด/มังกร) · ฉาก 21 · ฉากหลัง 14 · เอฟเฟกต์ 12',
            'เพิ่ม 3 แกนใหม่: อารมณ์ภาพ (สดใส/เร้าใจ/อบอุ่น/ลึกลับ/ฮา/ฝันละมุน) · มุมมองกล้อง (หน้าตรง/เงยฮีโร่/พาโนรามา/โคลสอัพ/ไดนามิก) · ความละเอียด (รายละเอียดสูง/เรียบ/มิติลึก/สีจัด)',
            'เพิ่มชุดสำเร็จรูปเป็น 12 ชุด (ใต้ทะเล/อวกาศ/ไทยมงคล/แล็บวิทย์/กีฬา/ขนมหวาน/เวทมนตร์) — ขยายในไฟล์ `coverPresets.ts` ที่เดียว Dialog เด้งครบเอง (buildParts/สุ่มรองรับอัตโนมัติ)',
        ],
    },
    {
        version: 'v1.91.0 (ปก AI เช็กลิสต์สำเร็จรูป — หลายสไตล์ + สไตล์โลโก้ชื่อเกม)',
        date: '',
        badge: 'bg-pink-600',
        items: [
            'เปลี่ยน "ปก AI" จากพิมพ์เอง → เลือกจากชิป (checklist ล้วน ไม่ต้องพิมพ์): สไตล์ภาพ/โทนสี/ตัวเอก/ฉาก/ฉากหลัง/เอฟเฟกต์ + "ชุดสำเร็จรูป" คลิกเดียวเซ็ตทุกแกน + ปุ่ม 🎲 สุ่ม — preset ทั้งหมดอยู่ที่ `coverPresets.ts` ที่เดียว',
            'หลายสไตล์ภาพ (chibi น่ารัก / อนิเมะแอ็กชัน / เกม 3D มันวาว / โปสเตอร์อิงเกม / นิทานสีน้ำ / พิกเซล) — client ประกอบ parts[] แล้ว `api/generate-cover.ts` ครอบ invariant (16:9 + ห้ามมีตัวอักษร + เว้นที่ด้านบน) เสมอ',
            'สไตล์โลโก้ชื่อเกม 5 แบบ (คลาสสิก/ทองนูน/แบนเนอร์/ป๊อป/นีออน) overlay ฝั่ง client — เปลี่ยนสไตล์โลโก้แล้ววาดทับใหม่ทันทีโดยไม่ต้อง gen ภาพใหม่ (ประหยัดเวลา/โควตา)',
        ],
    },
    {
        version: 'v1.90.0 (ปก AI — ปุ่มสร้างปกเกมด้วย AI ในหลังบ้าน GamesTab)',
        date: '',
        badge: 'bg-pink-600',
        items: [
            'ปุ่ม "🎨 ปก AI" ในการ์ดเกม (GamesTab) → กรอกฉาก/โทนสี → AI วาดภาพประกอบตามมาตรฐาน `public/COVER-PROMPT.md` (chibi เด็กไทย 16:9) → preview → "ใช้ปกนี้" เปลี่ยน thumbnail ทันที',
            'ตัวอักษรไทย (ชื่อเกม/วิชา) overlay ฝั่ง client ด้วย canvas (ฟอนต์ Sarabun) → คมชัดถูกต้อง ไม่ถูก AI สะกดเพี้ยน + canvas ส่งออก 1280×720 การันตี 16:9',
            'server `api/generate-cover.ts` (Vercel function) เรียก Pollinations (Flux ฟรี ไม่ต้องมี API key/billing) วาดเฉพาะภาพล้วน + ตรวจสิทธิ admin/teacher ผ่าน auth_role()',
        ],
    },
    {
        version: 'v1.89.0 (AR Game Scaffold — engine กลาง + เทมเพลต + read-first doc สำหรับเกมกล้อง/เคลื่อนไหว)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'AR engine กลาง `public/games/kampai-ar.js` (KampaiAR, single source แบบ kampai-sdk) — รวม camera/ตรวจจับ/zone-hold/fallback/cleanup; รองรับ 2 detector เลือกผ่าน config (frame-differencing / MediaPipe pose); แก้ engine ที่เดียว ทุกเกม AR ดีขึ้นพร้อมกัน',
            'เทมเพลต `public/games/_template-ar/` + เกมตัวอย่างเล่นได้จริง `demo/ar-zone-quiz/` (ยืน/แตะ 3 โซน เลือกคำตอบ, browser-verified) + คู่มือ `AR-GAME.md` (อ่านก่อนทำ: สถาปัตยกรรม + pitfalls + ตารางจูน + Performance Tuning Log)',
            'baked layout ที่ถูกต้อง (container กล้อง position:absolute กันบัค #gameScreen ยุบ 0px) + บังคับ tap fallback (เครื่องไม่มีกล้องเล่นได้) + verify:game Check 10 (AR) นำทางให้ใช้ engine',
        ],
    },
    {
        version: 'v1.88.0 (Multiply Race — โหมด 2 คนจอเดียว split-screen บน PC + สถิติแมตช์ในห้อง)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'เกม "แข่งสูตรคูณ" (multiply-race) เพิ่มโหมด 2 คนเล่นจอเดียวกัน แบ่งครึ่งจอซ้าย/ขวา แข่งเวลา 60 วิ คะแนนสูงกว่าชนะ — P1 ใช้ปุ่มลูกศร, P2 ใช้ WASD (เลย์เอาต์คำตอบแบบเพชรตรงทิศปุ่ม)',
            'รองรับจอยแพด: เสียบเล่นได้ทันที (จอย 1 = P1, จอย 2 = P2) + หน้าตั้งค่า remap ปุ่ม เก็บใน localStorage',
            'เลือกคู่แข่ง (P2) จากรายชื่อนักเรียนห้องเดียวกัน (รูป+รหัสจากฐานข้อมูล) + รูปแบบ Best-of-3/5 (ระบบยก) + สรุปผลรายแม่สูตรคูณหลังจบ',
            'เก็บสถิติแมตช์ในห้องแบบ reuse ระบบ online-stats (migration 208 · online_matches source=local) → head-to-head บนจอจบเกม + แชมป์ห้อง + แท็บ "ในห้อง (2 คน)" ในแดชบอร์ดสถิติแข่งของแอดมิน',
        ],
    },
    {
        version: 'v1.87.0 (Tank Commander — เกมยิงรถถัง 2D ผสมควิซตอบคำถามวิชาวิทยาการคำนวณและเทคโนโลยี ม.1-3)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'เกมใหม่ "Tank Commander : Learning Edition" (tank-commander) ที่ /games/tech/tank-commander.html — ขับรถถังยิงต่อสู้ 2D Top-down ผสมผสานควิซคำถามวิทยาการคำนวณและทักษะการคิดเชิงคำนวณ ม.1-3',
            'ระบบควิซคัทซีนตอบคำถาม 4 หัวข้อหลัก (Hardware, Data, Algorithms, Cyber Safety) ท้าทายผู้เล่นทุกๆ 10 ศัตรูที่เอาชนะได้ ปรับความยากควิซอัตโนมัติ (Adaptive Learning) ตามสถิติถูก/ผิด',
            'ระบบอัพเกรดพารามิเตอร์พื้นฐาน (Damage, Speed, HP, Fire Rate, Crit) และสายพัฒนาความเชี่ยวชาญ (Assault, Engineer, Cyber Commander) เพื่อสู้กับบอสประจำ 4 ด่าน (CPU Destroyer, Data Corruptor, Logic Commander, Cyber Hacker King)',
            'รายงานวิเคราะห์ผลสะท้อนการเรียนรู้และคำแนะนำรายบุคคล (Personalized Analytics Report) หลังจบเกม พร้อมอัพเดทตาราง `game_docs` (migration 207) และปกภาพประกอบไซไฟ'
        ],
    },
    {
        version: 'v1.86.0 (TeacherGameAnalytics — แท็บ "วิจัยในชั้นเรียน" เปรียบเทียบก่อน-หลังเรียน + สร้างเอกสารวิจัย 5 บท)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            'แท็บใหม่ในหน้าวิเคราะห์เกมของครู: เลือกช่วงวันที่ "ก่อนเรียน" + "หลังเรียน" → คำนวณคะแนนเฉลี่ยรายบุคคล/กลุ่ม (mean, SD, % ดีขึ้น) จาก game_sessions ที่มีอยู่แล้ว ไม่ต้อง migration ใหม่',
            'ปุ่ม "สร้างเอกสารวิจัย" เปิดฟอร์มให้ครูกรอกชื่อเรื่อง/ความสำคัญของปัญหา/วัตถุประสงค์/ข้อเสนอแนะ แล้ว generate เอกสารวิจัยในชั้นเรียน 5 บทแบบพิมพ์ได้ (window.print) — บทที่ 3-4 (วิธีดำเนินการ/ผลการวิจัย) auto-fill จากข้อมูลจริง',
            'Component ใหม่ ClassroomResearchTab.tsx + printClassroomResearchDoc.ts (mirror pattern จาก TrainingTranscriptPDF.tsx) — ใช้ sessionsQuery/studentsQuery เดิมของ TeacherGameAnalytics ไม่ query เพิ่ม',
        ],
    },
    {
        version: 'v1.85.0 (Educational Hub — ย่อบล็อก "อันดับ & เหรียญ" เป็นแถบสรุป+แท็บกดขยาย)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'รวม 3 การ์ด (DailyQuestPanel + GameRankings + HonorWall) ที่เคยซ้อนแนวตั้งกินพื้นที่ ~1,000px → GamificationHub การ์ดเดียว: แถบสรุปย่อ 1 แถว (LV ring + ชื่อ + XP bar + chips 🎮/🏅/🔥/🎯) สูงเหลือ ~143px (เดสก์ท็อป) / ~188px (มือถือ)',
            'ปุ่มแท็บ 3 อัน (🏆 อันดับ / 🎖️ เหรียญ / 🎯 ภารกิจ) collapsed by default — กดขยายดูเนื้อหาเต็ม, กดซ้ำ/สลับแท็บได้ → เปิดหน้า hub เห็นภาพปกเกมทันทีโดยไม่ต้องเลื่อนผ่าน gamification',
            'HonorWall เพิ่ม variant "medals" (ตู้เหรียญล้วน ไม่มีหัวโปรไฟล์ซ้ำ) + export LevelRing ใช้ร่วมกับแถบสรุป — reuse logic เดิมทั้งหมด ไม่เขียนตรรกะอันดับ/เหรียญ/quest ใหม่',
            'GamificationHub ใช้ queryKey เดียวกับ HonorWall/DailyQuestPanel (honor-profile / daily-quest-status) → react-query แชร์ cache ไม่ยิงซ้ำ; ไม่มี student code = โชว์เฉพาะแท็บ "อันดับ"',
        ],
    },
    {
        version: 'v1.84.0 (ตัวชี้วัดหลักสูตร — นำเข้าครบ 8 กลุ่มสาระ + สร้างเกมอิงตัวชี้วัด + Coverage)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'นำเข้าตัวชี้วัดทางการครบ 8 กลุ่มสาระ ป.1-6 จาก PDF สพฐ. (1,061 ตัวชี้วัด: ไทย180/คณิต116/วิทย์139/สังคม217/สุข120/ศิลปะ154/การงาน25/อังกฤษ110) — ตรงตารางสรุปหน้า 2 ทุกวิชา (mig 176-183)',
            'เพิ่มมิติ "ระหว่างทาง/ปลายทาง" (indicator_kind, mig 175) ตรวจจากตำแหน่งคอลัมน์ใน PDF + checksum — แสดงเป็น badge ทุก dialog ตัวชี้วัด',
            'ขยาย dropdown วิชาจาก 4 → 8 ครบทุกที่ (GameIndicatorsDialog/IndicatorMasteryTab/LessonPlanIndicatorsDialog) ผ่าน const กลาง src/lib/curriculumSubjects.ts',
            'GamesTab: ปุ่ม "🎯 ใช้ตัวชี้วัดช่วยสร้าง" (IndicatorPromptDialog) เลือกตัวชี้วัด → แนบเข้า GAME-PROMPT.md ให้ AI + จำไว้ auto-map เข้าเกมหลังอัปโหลดอัตโนมัติ',
            'GamesTab: badge "🎯 N ตัวชี้วัด" ต่อเกม + ปุ่ม "📊 ความครอบคลุมตัวชี้วัด" (IndicatorCoverageDialog) เห็นตัวชี้วัดไหนมีเกม/ยังขาด',
            'ฟอร์มอัปโหลดเกมรองรับครบ 8 หมวด (เดิม 3: คณิต/วิทย์/ไทย) → ไทย/คณิต/วิทย์/สังคม/สุข/ศิลปะ/การงาน/อังกฤษ ตรงกับ 8 กลุ่มสาระตัวชี้วัด',
        ],
    },
    {
        version: 'v1.83.0 (ตัวชี้วัดหลักสูตร — ผูกแผนการสอน↔ตัวชี้วัด)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'LessonPlanManagement: ปุ่ม "ตัวชี้วัด" (🎯) ต่อแถวแผนการสอน → LessonPlanIndicatorsDialog เลือกตัวชี้วัดหลักสูตร 2551 ที่แผนนั้นครอบคลุม (ระบุ "ตัวชี้วัดที่เกี่ยวข้อง" ตามแบบแผนการสอนไทย) → เขียน indicator_lesson_plans (mig 170)',
            'subject ของแผน (ข้อความไทย) map เป็น subject_key อัตโนมัติ (คณิต/วิทย์/อังกฤษ/ไทย); เลือกข้ามชั้น/วิชาได้ (สะสมรวมกัน) เผื่อ subject ไม่ตรง',
            'consumer ที่ 3 ของ curriculum.service (setLessonPlanIndicators + listLessonPlanIndicatorIds) — ครบทั้ง mapping เกม + แผนการสอน',
            'ไม่แตะ pattern เดิมของ LessonPlanManagement (useState/useEffect) — เพิ่มเฉพาะปุ่ม+dialog แยก',
        ],
    },
    {
        version: 'v1.82.0 (ตัวชี้วัดหลักสูตร — แท็บความก้าวหน้ารายนักเรียน + ประเมินครู)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'Student 360° แท็บใหม่ "ตัวชี้วัด" (IndicatorMasteryTab): แสดงตัวชี้วัดทั้งหมดของวิชา+ชั้นนักเรียน (จัดกลุ่มตามสาระ) พร้อมสถานะรวม ยังไม่เริ่ม/กำลังฝึก/ผ่าน/เชี่ยวชาญ จาก v_student_indicator_mastery',
            'หลักฐานผสม 2 ทาง: อัตโนมัติจากเกม (attempts/ผ่านแล้ว แสดงต่อตัวชี้วัด) + ประเมินครู inline ระดับ 1-4 (กำลังพัฒนา/พอใช้/ดี/ดีเยี่ยม) → upsert student_indicator_assessments (ปีการศึกษาปัจจุบัน BE)',
            'ระดับชั้น derive จาก classroom (ป.5/2 → ป.5); รองรับเฉพาะประถม ป.1-6 ตาม seed ปัจจุบัน',
            'consumer ที่ 2 ของ curriculum.service (masteryByStudent + upsertAssessment) — ต่อจาก v1.81.0 ที่ผูกเกม↔ตัวชี้วัด',
        ],
    },
    {
        version: 'v1.81.0 (ตัวชี้วัดหลักสูตร — ผูกเกม↔ตัวชี้วัด + หลักฐานอัตโนมัติ)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'ปุ่ม "ตัวชี้วัด" ในการ์ดเกม GamesTab → GameIndicatorsDialog: เลือกตัวชี้วัดหลักสูตรแกนกลาง 2551 (แยกวิชา+ชั้น, เลือกข้ามชั้น/วิชาสะสมรวมกัน) ที่เกมนั้นฝึก → เขียนตาราง indicator_games',
            'Phase 3 (migration 173): trigger trg_game_session_indicator_events บน game_sessions (AFTER INSERT, SECURITY DEFINER) → ทุกครั้งที่นักเรียนเล่น สร้างหลักฐาน student_indicator_events ให้ทุกตัวชี้วัดที่ผูกกับเกม (หา edu_hub_item จาก column ตรงหรือ fallback game_slug)',
            'passed: derive จาก metadata (passed/won/cleared) ถ้าเกมส่งมา — ไม่ส่ง = นับเป็น attempt (practicing) ตามดีไซน์หลักฐานผสม เกม+ครู',
            'ต่อยอดจาก Phase 1 (migration 170-172): ตัวชี้วัดภาษาไทย ป.1-6 (180 ตัวชี้วัด) + view v_student_indicator_mastery + curriculum.service.ts — service มี consumer แล้ว (listIndicators/listGameIndicatorIds/setGameIndicators)',
        ],
    },
    {
        version: 'v1.80.0 (รายละเอียดเกม — Game Docs registry ต่อเกม)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            'ตาราง game_docs (migration 168, 1:1 กับ educational_hub_items) เก็บ รูปแบบเกม / ฟีเจอร์ / เวอร์ชันบิลด์ / notes — สเปกเดียวต่อเกม (แก้ทับ)',
            'RLS เห็นเฉพาะเจ้าของเกม (owner_staff_id) + ผู้ดูแลระบบ (is_admin) — ไม่มี public read · ไม่ล็อกอิน = ไม่เห็น (แยกตารางเพราะ educational_hub_items เปิดอ่านสาธารณะทั้งแถว)',
            'ปุ่ม "รายละเอียด" ในการ์ดเกม GamesTab → GameDocsDialog ดู/แก้ได้ในหลังบ้าน',
            'กฎใหม่ (DESIGN.md Rule 14.43): ทุกครั้งที่สร้าง/แก้เกม ต้อง upsert game_docs ใน migration เดียวกัน + เด้งเวอร์ชัน (เทมเพลตใน GAME.md)',
        ],
    },
    {
        version: 'v1.79.0 (สถิติแข่งออนไลน์ Win/Loss + สังเวียนแชมป์)',
        date: '',
        badge: 'bg-rose-600',
        items: [
            'ตารางเก็บแมตช์แข่งออนไลน์ (online_matches + online_match_participants) — reconstruct จาก game_sessions (mode=online) จับกลุ่ม (game_slug, room, ≤30 นาที) จัดอันดับด้วย score (migration 162)',
            'AFTER INSERT trigger process_online_match บน game_sessions (ไม่ต้องแก้เกม/SDK/kampai-match) + backfill ข้อมูลเก่า — รองรับ head-to-head ใครชนะใคร',
            'แดชบอร์ดแอดมิน /admin/dashboard/online-stats: วิเคราะห์เกม (ความนิยม/การมีส่วนร่วม/อัตราเล่นคนเดียว/ความสูสี + flag เกมควรปรับปรุง) · นักเรียน W/L + ตัวต่อตัวรายคู่ · ประวัติแมตช์',
            'หน้าสาธารณะ "สังเวียนแชมป์" /games/arena: KPI + leaderboard wins/win-rate (podium) + แมตช์ล่าสุด + เกมยอดนิยม (recharts)',
            'RPC public: get_online_overview/game_stats/student_leaderboard/head_to_head/match_log — ใช้วิเคราะห์ว่าเกมใดนิยม/ควรพัฒนาต่อ',
        ],
    },
    {
        version: 'v1.78.0 (ระบบ Daily Quest — ภารกิจประจำวันแยกตามวิชาแกน)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'เดลี่เควสแยกวิชาแกน คณิต/ไทย/อังกฤษ: เล่นเกมในวิชานั้นให้ได้คะแนนถึงเกณฑ์ขั้นต่ำ = ผ่านเควสวันนั้น — เพิ่มวิชาอื่นได้จากหลังบ้าน (migration 161)',
            'Credit อัตโนมัติผ่าน trigger บน game_sessions (ไม่แตะ record_game_session) → รองรับ mode online: 2 คนเล่นด้วยกันได้เครดิตเควสทั้งคู่',
            'ทำครบทุกวิชา/วัน = คะแนนพิเศษเก็บแยก (quest points) + นับ streak 🔥 + โบนัส XP เข้าระบบ gamification เดิม (ตั้งค่าจำนวนได้จากหลังบ้าน)',
            'แจ้งผู้เล่น: DailyQuestPanel โชว์เควสที่เหลือ — หน้า pre-game (PlayGame) + หน้าฮับเกม + celebrate ตอนผ่านเควส/ครบทุกวิชา',
            'แดชบอร์ดสถิติ: หน้าแอดมิน /admin/dashboard/daily-quest (participation รายวัน + กรองชั้น + แนวโน้ม + streak + ตั้งค่าวิชา/โบนัส/เกณฑ์ต่อเกม) + หน้าสาธารณะจอใหญ่ /games/daily-quest (recharts)',
            'เกณฑ์คะแนนต่อเกม: educational_hub_items.quest_min_score (NULL = auto 50% ของ median) · RPC get_daily_quest_status/overview/trend/participation/streak_leaderboard',
        ],
    },
    {
        version: 'v1.77.0 (เกมใหม่ "รถซิ่งสูตรคูณ" — racing duel 2 เลน)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'เกมใหม่ math-rally (คณิตศาสตร์): แข่งรถ 2 เลน ตอบคำถามคณิตศาสตร์ถูกรถพุ่ง ผิดรถช้า+ควัน ถึงเส้นชัยก่อนชนะ 🏁 — โฟลเดอร์ 5 ไฟล์ตาม GAME.md, verify:game 8/8',
            'ไอเทมบนถนน: 🚀 นิโทร / 🛡️ โล่กันตอบผิด / ⭐ คะแนน×2 / 🐢 เต่าชะลอคู่แข่ง (vs คอมเท่านั้น) + สายฟ้า ⚡ ตอบเร็ว <2 วิ + คอมโบตัวคูณ',
            'โหมด: 🤖 แข่งกับคอม 3 ระดับ (ง่าย 70% / กลาง 85% / โหด 95%) + 🌐 ออนไลน์ผ่าน kampai-match (lobby/ลีก/ผู้ชม) + เลือกแม่สูตรคูณ 2-12 หรือผสม',
            'ตอบได้ทั้งแตะ/เมาส์ และคีย์ลูกศร ↑←→↓ ตาม layout ปุ่มเพชร (+ เลข 1-4) — มือถือ 375px ไม่ล้นจอ',
            'kampai-match เพิ่ม opts.onOpponent (ระยะคู่แข่งสด → ขยับรถเลนบน) + opts.rankBy "score" (อันดับตามระยะแทนจำนวนข้อถูก) — backward-compatible เกมเดิม 16 เกมไม่กระทบ',
        ],
    },
    {
        version: 'v1.76.1 (Gamification ครบ 8 กลุ่มสาระแกนกลาง)',
        date: '',
        badge: 'bg-emerald-700',
        items: [
            'subject_keys() ขยายจาก 3 วิชา (คณิต/ไทย/อังกฤษ) → ครบ 8 กลุ่มสาระ: + วิทย์-เทคโนโลยี (วิทยาการคำนวณรวมในวิทย์ฯ ตามหลักสูตร 2560) / สังคมศึกษา / สุขศึกษา-พละ / ศิลปะ / การงานอาชีพ — ทุกวิชาใน DB map ครบ ไม่เหลือ "other" (migration 158)',
            'เหรียญวิชารอง 10 ใบ: เซียนวิทย์ฯ/สังคม/สุข-พละ/ศิลปะ/การงาน อย่างละ 2 ชั้น (ต้น 150 / สูง 500 XP) — วิชาหลักคง ladder 3 ชั้นเดิม',
            'ladder "รอบรู้" 3 ขั้น: รอบรู้ 4 วิชา (เงิน) → รอบด้าน 6 วิชา (ทอง) → ปราชญ์ 8 วิชา (เพชร 🦉)',
            'อันดับรายวิชา: แท็บ "รายวิชา" + chip strip 8 กลุ่มสาระ (เลื่อนแนวนอนบนมือถือ) แทนแท็บแยก 3 วิชา · HonorWall โชว์ chip วิชา top 4 ตาม XP',
        ],
    },
    {
        version: 'v1.76.0 (Gamification กลาง — XP ยุติธรรม + เหรียญเกียรติยศ + อันดับ)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'XP ใหม่ทุกเกม: เลิก score/10 (pizza เคยได้ XP ~100 เท่าของเกมคะแนนน้อย) → base 10 + perf 0-20 เทียบ median ของเกมตัวเอง + โบนัส online/daily/ชนะ — ทุกเกมยุติธรรมเท่ากัน + คำนวณย้อนหลังทุก session (migration 155)',
            'Diminishing: เกมเดิมเกิน 10 รอบ/วันได้แค่ฐาน → ผลักให้เด็กเล่นหลายเกมหลายแบบ',
            'เหรียญเกียรติยศ 2 ชั้น: สากล 30 ใบ (นักสำรวจ/นักสะสม XP/เซียนคณิต-ไทย-อังกฤษ/ขยัน/นักแข่ง-แชมป์ออนไลน์/เจ้าลีก/สายชาเลนจ์/ครบเครื่อง) + ประจำเกม 5 ใบ auto ทุกเกมรวมเกมอนาคต ไม่ต้อง seed มือ (migration 156)',
            'อันดับ 3 แบบ: รายสัปดาห์ (รีเซ็ตทุกจันทร์ — เด็กใหม่มีลุ้น) / รวม / รายวิชา คณิต-ไทย-อังกฤษ + HonorWall (level ring + streak 🔥 + ตู้เหรียญ + แถบใกล้ปลดล็อก) ใน hub เกม /h/* และจอ pre-game (migration 157)',
            'kampai-match ส่ง rank/players/tournament ใน metadata ตอนรับ XP → เหรียญแชมป์/เจ้าลีกนับชนะจริงทั้ง 16 เกมออนไลน์',
        ],
    },
    {
        version: 'v1.75.1 (แก้ HUD ทับปุ่มระบบ + จัดเลย์เอาท์มือถือ — "แข่งคำศัพท์")',
        date: '',
        badge: 'bg-slate-700',
        items: [
            'เกม "แข่งคำศัพท์" (vocab-race): แถบคะแนน/ชีวิต (#hud) เคยอยู่ขอบบนสุดทับกับปุ่มเสียง SDK (ซ้ายบน) และปุ่มเต็มจอ/เมนูของ wrapper (ขวาบน) → มองไม่เห็นคะแนน',
            'แก้: เว้น "แถบบนของระบบ" ~56px แล้วดัน HUD + ทุกจอ (start/จบเกม/บัตรเรียน) ลงมาใต้แถบ → ไม่ทับปุ่มระบบอีก',
            'จัดเลย์เอาท์มือถือ: ย่อ font HUD + media query (≤480px และจอเตี้ยแนวนอน) ลดระยะ/ย่อโจทย์ให้พอดีจอ กดง่าย มองชัด — แก้ CSS ไฟล์เดียว ไม่แตะ SDK/wrapper · verify:game 8/8 + เทสเดิมครบ',
        ],
    },
    {
        version: 'v1.75.0 (แข่งเร็ว "แข่งคำศัพท์" — เลือกหมวดได้ รวม/แยก/ผสม)',
        date: '',
        badge: 'bg-orange-700',
        items: [
            'โหมด ⚡ แข่งเร็ว (vocab-race): แตะแล้วเลือกหมวดที่จะแข่งได้ — 🌈 รวมทั้งหมด หรือเลือกแยกหมวด + ผสมหลายหมวดได้ แล้วกด "เริ่มแข่ง!"',
            'กติกา: เลือก "รวมทั้งหมด" = เอาทุกหมวด (ล้างการเลือกแยก) · แตะหมวด = ปิดรวมอัตโนมัติ · ปิดจนไม่เหลือ = กลับเป็นรวมทั้งหมด · ค่าเริ่มต้น = รวม (เหมือนเดิม)',
            'หมวดที่เลือกทำงานร่วมกับตัวกรองระดับชั้น (ป.1-3/ป.4-6) · online ไม่กระทบ (ทุกหมวด seeded ตรงกัน) · ฝึกหมวดยังเลือกทีละหมวด',
            'ไฟล์เดียว ไม่แตะ DB/SDK · verify:game 8/8 + jsdom features 32/32 (เพิ่มเทสเลือกหมวด) · study 23/23 · speak 6/6',
        ],
    },
    {
        version: 'v1.74.1 (โหมดเรียนศัพท์ "แข่งคำศัพท์" — เพิ่มเสียงไทย + คำแปลประโยค)',
        date: '',
        badge: 'bg-emerald-700',
        items: [
            'โหมดฝึกอ่าน/เรียนศัพท์ (vocab-race): เปลี่ยนการ์ด → อ่านออกเสียงอังกฤษแล้วตามด้วยไทยอัตโนมัติ + ปุ่ม 🔊 อังกฤษ / 🗣️ ไทย แยกกัน (แตะคำไทยก็ฟังเสียงไทยได้)',
            'เพิ่มคำแปลไทยของประโยคตัวอย่างทุกคำ (exTh ~110 ประโยค) แสดงใต้ประโยคอังกฤษ — แตะประโยคอังกฤษ/ไทยเพื่อฟังเสียงภาษานั้น ๆ',
            'verify:game 8/8 + jsdom: study 23/23 (เพิ่มเช็กคำแปล/เสียงไทย) · features 24/24 · speak 6/6',
        ],
    },
    {
        version: 'v1.74.0 (ยกเครื่องเกม "แข่งคำศัพท์" — 9 ฟีเจอร์ใหม่)',
        date: '',
        badge: 'bg-sky-700',
        items: [
            'เกม "แข่งคำศัพท์" (vocab-race) ขยายคลังคำ 8→12 หมวด ~110 คำ (เพิ่ม คำกริยา/อากาศ/อาชีพ/ยานพาหนะ) · ทุกคำมีระดับชั้น (ป.1-3 / ป.4-6) + ประโยคตัวอย่าง',
            'ชนิดคำถาม 3 แบบสุ่มสลับ: ไทย→อังกฤษ · อังกฤษ→ไทย · 🔊 ฟังเสียง→เลือกภาพ (ฝึกครบ อ่าน/แปล/ฟัง) · เลือกระดับชั้น ป.1-3/ป.4-6/ทั้งหมด · แตะรูปฟังซ้ำได้',
            '📕 ทบทวนคำที่พลาด: จำคำที่ตอบผิดลงเครื่อง → เปิดบัตรคำเฉพาะคำที่อ่อน + เล่นทบทวน (ตอบถูกแล้วถอดออกจากคลัง) · บัตรฝึกอ่านโชว์ประโยคตัวอย่าง+ฟังได้',
            'จบเกม: ดาว 1-3 ตามความแม่น + สรุปรายการคำที่พลาด(พร้อมคำแปล)ให้ทบทวน · เหรียญสะสม (นักผจญภัย/ถูกติด10/200คะแนน/แม่นเต็มร้อย/สะสม50คำ) · 🌟 คำประจำวัน · juice particle+คะแนนลอยตอนตอบถูก',
            'ไฟล์เดียว ไม่แตะ DB/SDK · verify:game 8/8 + 3 ชุดเทส jsdom (study 19/19 · speak 6/6 · features 24/24: ระดับชั้น/ชนิดคำถาม/คำพลาด/เหรียญ/คำประจำวัน)',
        ],
    },
    {
        version: 'v1.73.0 (โหมด "ฝึกอ่าน" บัตรคำ — เกม "แข่งคำศัพท์")',
        date: '',
        badge: 'bg-emerald-700',
        items: [
            'เกม "แข่งคำศัพท์" (vocab-race) เพิ่มโหมด 📖 ฝึกอ่าน — เรียนคำก่อนเล่น: เลือกหมวด → บัตรคำทีละใบ (รูป emoji ใหญ่ + คำอังกฤษ + คำแปลไทย) อ่านออกเสียงอัตโนมัติ ปัดนิ้ว/กดลูกศร/ปุ่ม 🔊 เปลี่ยน-ฟังเสียงได้ มีแถบความคืบหน้า (เช่น 3/12)',
            'เรียนจบกดปุ่ม "▶ เล่นเกมหมวดนี้เลย!" เด้งเข้าโหมดฝึกหมวดเดิมทันที (เรียนง่าย → เล่นต่อสนุก) · กันคีย์ 1-4 ไม่ให้ไปตอบควิซตอนอยู่จอเรียน',
            'reuse คลังคำ WORDS/CATS + ระบบเสียง TTS เดิม (ใช้ speak interrupt → ปัดเร็วเสียงไม่หาย) · ไฟล์เดียว ไม่แตะ DB/SDK · verify:game 8/8 + scripts/test-vocab-race-study.mjs 19/19 (jsdom: เปิด/ปัด/clamp ขอบ/เด้งเข้าเล่น)',
        ],
    },
    {
        version: 'v1.72.1 (แก้บั๊กเสียงอ่านคำหายตอนตอบถูก — เกม "แข่งคำศัพท์")',
        date: '',
        badge: 'bg-sky-700',
        items: [
            'เกม "แข่งคำศัพท์" (vocab-race): ตอบถูกแล้วเสียงอ่านคำอังกฤษหาย (โดยเฉพาะตอนเล่นเร็ว) — เพราะ KAMPAI.sound.speak() มี guard ทิ้งเสียงใหม่ถ้ามีเสียงเก่าค้างอยู่ (เสียงไทยของโจทย์ยังพูดไม่จบ → เสียงอังกฤษโดนทิ้ง)',
            'แก้ที่ SDK: เพิ่ม param ตัวที่ 3 speak(text, lang, interrupt) — interrupt=true จะ cancel เสียงค้างก่อนแล้วพูดคำใหม่ (เสียงล่าสุดชนะ). ค่า default เดิม = guard กันทับ → เกมอื่นทุกตัว (เรียกแบบ 2 args) ไม่กระทบ',
            'vocab-race: speakQuestion()/speakAnswerEn() ส่ง interrupt=true → ตอบถูกได้ยินคำอังกฤษทุกครั้ง + ขึ้นโจทย์ใหม่ได้ยินคำไทยเสมอ · scripts/test-vocab-race-speak.mjs (6 เคส โหลด SDK จริง: guard/interrupt/regression)',
        ],
    },
    {
        version: 'v1.72.0 (เกม "ตรรกะสวิตช์ไฟ" — เทคโนโลยี/วิทยาการคำนวณ ป.6 · ครบชุด 4 เกม)',
        date: '',
        badge: 'bg-emerald-700',
        items: [
            'เกมใหม่ "ตรรกะสวิตช์ไฟ" (logic-gates) ที่ /games/tech/logic-gates.html — วงจรเกตตรรกะ (AND/OR/NOT/XOR/NAND/NOR): สวิตช์ป้อนเข้า → เกต → หลอดไฟ 💡 วาดเป็นไดอะแกรม SVG. โจทย์กันมั่ว: กำหนดค่าสวิตช์มาให้ → ทำนายว่าหลอดไฟ "ติด" หรือ "ดับ" — สอนตรรกะ boolean (ป.6)',
            '11 รูปแบบวงจรไล่ความยาก (เกตเดี่ยว → 2 เกตซ้อน เช่น (A AND B) OR C, (A XOR B) AND C) สุ่มค่าสวิตช์ทุกรอบ · ไดอะแกรมเรนเดอร์อัตโนมัติแบบ layered (สวิตช์ซ้าย→เกต→หลอดไฟขวา) · 2 โหมด (แข่งเวลา 60 วิ / ฝึก 3 ชีวิต) + คีย์ลัด 1/2',
            'KAMPAI SDK เต็ม · migration 146 (apply remote, sort 75, bgm playful) · ปก SVG ธีม emerald · verify:game 8/8 + scripts/test-logic-gates.mjs (115 เคส: truth table 6 เกต + ทุกวงจรประเมินครบทุกชุดสวิตช์ + ไม่คงที่ + integrity topo/out/switches)',
            '🎉 ครบชุด 4 เกมวิทยาการคำนวณ (online-safety · debug-it · binary-bits · logic-gates) — วิชาเทคโนโลยีจาก 2 → 6 เกม ครอบคลุม พลเมืองดิจิทัล · debug · การแทนข้อมูล · ตรรกะ',
        ],
    },
    {
        version: 'v1.71.0 (เกม "ถอดรหัสเลขฐานสอง" — เทคโนโลยี/วิทยาการคำนวณ ป.5-6)',
        date: '',
        badge: 'bg-violet-700',
        items: [
            'เกมใหม่ "ถอดรหัสเลขฐานสอง" (binary-bits) ที่ /games/tech/binary-bits.html — หลอดไฟบิตเรียงตามค่าประจำหลัก (16 8 4 2 1) สอน "การแทนข้อมูล" ฐานสอง↔ฐานสิบ. 2 ชนิดโจทย์สลับกัน: แทนเลข (แตะหลอดบิตให้ผลรวม = เป้า แล้วกดตรวจ) · อ่านบิต (เลือกค่าฐานสิบจาก 4 ตัวเลือก MCQ)',
            'ไล่ระดับ: 5 ข้อแรก 4 บิต (0–15) แล้วเลื่อนเป็น 5 บิต (0–31) · ตัวลวง MCQ บางตัว "ต่างกัน 1 บิต" เพิ่มความท้าทาย · 2 โหมด (แข่งเวลา 60 วิ คอมโบ / ฝึก 3 ชีวิต)',
            'KAMPAI SDK เต็ม (score/leaderboard/sound) · migration 145 (apply remote, sort 74, bgm playful) · ปก SVG ธีม violet (หลอดบิต 1101=13) · verify:game 8/8 + scripts/test-binary-bits.mjs (round-trip ทุกค่า 0–31 + makeQuestion 8000 รอบ: target ในช่วง + bits↔target ตรง + MCQ 4 ไม่ซ้ำมีคำตอบ)',
        ],
    },
    {
        version: 'v1.70.0 (เกม "พิชิตบั๊ก" — เทคโนโลยี/วิทยาการคำนวณ ป.4-6)',
        date: '',
        badge: 'bg-amber-700',
        items: [
            'เกมใหม่ "พิชิตบั๊ก" (debug-it) ที่ /games/tech/debug-it.html — ต่อยอด robot-path: แต่ละด่านมี "โปรแกรมหุ่นยนต์ที่มีบั๊ก" มาให้แล้ว (หุ่นชนกำแพง/ไปไม่ถึงธง) → แตะคำสั่งที่ผิดเพื่อหมุนเปลี่ยนทิศ ⬆️→➡️→⬇️→⬅️ แก้ให้หุ่นถึงธง — สอน "การตรวจหาข้อผิดพลาด (debug)" ตรงหลักสูตร',
            '8 ด่านบั๊กไล่ความยาก (ออกนอกแถว/ชนขอบ/ชนกำแพง/พลาดดาว/บั๊กในลูป) แต่ละด่านแก้ได้ด้วยการหมุน 1–2 คำสั่ง · ใช้ engine ร่วม runProgram() กับ robot-path · 2 โหมด (แข่งด่าน 3 ชีวิต+คอมโบ / ฝึกหัด)',
            'KAMPAI SDK เต็ม (score/leaderboard/sound) · migration 144 (apply remote, sort 73, bgm playful) · ปก SVG ธีม amber (หุ่นชน 💥+คำสั่งบั๊ก) · verify:game 8/8 + scripts/test-debug-it.mjs (68 เคส: ทุกด่าน buggy ล้มเหลวจริง + fix ถึงธง + แก้ได้ด้วยการหมุน 1–2 ตำแหน่ง + integrity)',
        ],
    },
    {
        version: 'v1.69.0 (เกม "ปลอดภัยออนไลน์" — เทคโนโลยี/พลเมืองดิจิทัล ป.4-6)',
        date: '',
        badge: 'bg-cyan-700',
        items: [
            'เกมใหม่ "ปลอดภัยออนไลน์" (online-safety) ที่ /games/tech/online-safety.html — การ์ดสถานการณ์บนโลกออนไลน์ → ตัดสิน 👍 ปลอดภัย/ควรทำ หรือ 👎 เสี่ยง/ไม่ควรทำ + เหตุผล. 36 การ์ด 6 หมวด: รหัสผ่าน · ข้อมูลส่วนตัว · กลโกง/สแปม · กลั่นแกล้งไซเบอร์ · เวลาหน้าจอ · ลิขสิทธิ์/มารยาท — สอนพลเมืองดิจิทัล (digital citizenship)',
            '2 โหมด: แข่งเวลา 60 วิ (คอมโบทวีคูณ) · ฝึก 3 ชีวิต + คีย์ลัด 1/2 · เสียง+TTS อ่านสถานการณ์. เข้าวัฒนธรรม kampai เต็ม (SDK + submitScore + leaderboard) · migration 143 (apply remote, sort 72, bgm playful) · ปก SVG ธีม cyan (โล่+กุญแจ) · verify:game 8/8 + scripts/test-online-safety.mjs (258 เคส: data-integrity ทุกการ์ด + สมดุล good/bad + กลไกคะแนน)',
        ],
    },
    {
        version: 'v1.68.0 (เกม "หุ่นยนต์ทำตามคำสั่ง" — เทคโนโลยี/วิทยาการคำนวณ ป.4-6)',
        date: '',
        badge: 'bg-indigo-700',
        items: [
            'เกมใหม่ "หุ่นยนต์ทำตามคำสั่ง" (robot-path) ที่ /games/tech/robot-path.html — เติมวิชาเทคโนโลยีที่ยังมีเกมน้อยสุด (1→2 เกม). วางลำดับคำสั่ง ⬆️⬇️⬅️➡️ ให้หุ่นเดินบนตาราง หลบกำแพง 🧱 เก็บดาว ⭐ ไปถึงธง 🏁 → กด ▶️ รัน → หุ่นเดินทีละช่อง · ชนแล้วแก้คำสั่งใหม่ได้ (debug). แกนวิชา: การคิดเชิงคำนวณ · ขั้นตอนวิธี (algorithm) · ลูป · การแก้จุดบกพร่อง',
            '8 ด่านไล่ความยาก (เส้นตรง → หักมุม → อ้อมกำแพง → เก็บดาว → บันไดที่ต้องใช้ 🔁 ทำซ้ำทั้งชุด ×N → เขาวงกต → 2 ดาว). โบนัสประหยัดคำสั่ง (ใช้ ≤ par) จูงใจให้ใช้ลูป · 2 โหมด: แข่งด่าน (3 ชีวิต + คอมโบ นับอันดับ) · ฝึกหัด (ไม่กดดัน เล่นครบทุกด่าน). คุมด้วยปุ่ม D-pad บนจอ + ลูกศรคีย์บอร์ด',
            'เข้าวัฒนธรรม kampai เต็ม: KAMPAI SDK + submitScore + ป้ายผู้เล่น + leaderboard ในเกม + ระบบเสียง · migration 142 (apply remote แล้ว, sort 71, bgm playful) · ปก SVG ธีม indigo · verify:game 8/8 + scripts/test-robot-path.mjs (58 เคส: ทุกด่านมีเฉลยผ่านจริง ≤ par + crash/incomplete/star-gate + integrity ตาราง)',
        ],
    },
    {
        version: 'v1.67.0 (เกม "พิกัด 3 มิติ" — คณิตศาสตร์ ป.4-6, 3D Three.js)',
        date: '',
        badge: 'bg-cyan-700',
        items: [
            'เกมใหม่ "พิกัด 3 มิติ" (coord-3d) ที่ /games/math/coord-3d.html — ระบบพิกัด 3 มิติ (Three.js): จุดเป้าหมายบนแกน X(แนวนอน)/Y(แนวตั้ง)/Z(ลึก) ลากเพื่อหมุนกล้องดูรอบด้าน แล้วเลือกพิกัด (x, y, z) ที่ถูกต้องแบบ MCQ — ต่อยอดตระกูลเกม 3D คณิต (solid-3d/net-3d/block-3d)',
            'เข้าวัฒนธรรม kampai เต็ม: KAMPAI SDK + submitScore + ป้ายผู้เล่น + leaderboard ในเกม + ระบบเสียง · migration 141 (apply remote แล้ว, sort 26, bgm playful) · ปก SVG ธีม cyan + แกน isometric · verify:game 8/8 + scripts/test-coord-3d.mjs (logic test makeQuestion 6000 รอบ: 4 ตัวเลือกไม่ซ้ำ + มีคำตอบ + พิกัดในช่วง)',
        ],
    },
    {
        version: 'v1.66.0 (เกม "ล้างมือ 7 ขั้น" — สุขศึกษา ป.4-6 + โหมดออนไลน์)',
        date: '',
        badge: 'bg-teal-700',
        items: [
            'เกมใหม่ "ล้างมือ 7 ขั้น" (handwash-order) ที่ /games/health/handwash-order.html — เรียงลำดับขั้นตอนล้างมือ 7 ขั้นให้ถูก: การ์ด 7 ใบสลับมั่ว (ฝ่ามือถูฝ่ามือ → ซอกนิ้ว → ประสานนิ้ว → หลังนิ้ว → หัวแม่มือ → ปลายนิ้ว → ข้อมือ) แตะตามลำดับ 1→7 ลงราง เติมวิชาสุขศึกษาที่ยังมีเกมน้อย (1→2 เกม)',
            '3 โหมด: แข่งเร็ว (3 ชีวิต + โบนัสเร็ว + คอมโบทุก 2 รอบไร้พลาด นับอันดับ) · ฝึกหัด (ไม่กดดัน เรียนรู้ลำดับ) · ออนไลน์แข่งสดต่างเครื่อง (kampai-match, seeded shuffle การ์ดสลับเหมือนกันทุกเครื่อง)',
            'เข้าวัฒนธรรม kampai เต็ม: KAMPAI SDK + submitScore + ป้ายผู้เล่น + leaderboard ในเกม + ระบบเสียง · migration 140 (apply remote แล้ว, bgm playful) · ปก SVG · verify:game 8/8 + scripts/test-handwash-order.mjs (jsdom 104 เคส: ตรวจ 7 ขั้น/แตะถูก→คะแนนขึ้น/แตะผิด→เสียชีวิต)',
        ],
    },
    {
        version: 'v1.65.2 (อัปเกรดเกม AR "อัจฉริยะสองภาษา" — เวอร์ชันปรับปรุง)',
        date: '',
        badge: 'bg-cyan-700',
        items: [
            'นำเข้าเวอร์ชันปรับปรุงของเกม AI Hand Gesture (ai-hand-gesture-game) ที่ /games/thai/ai-hand-gesture-game.html — เกมโบกมือ MediaPipe Hands สองภาษา: ไทย (มาตรา/ไวยากรณ์/ประโยค/คำพ้อง/คำควบกล้ำ) + อังกฤษ (classic/translation/spelling) · ทูทอเรียลแบบโต้ตอบ · พจนานุกรมในเกม · โหมดเมาส์/สัมผัส fallback',
            'เข้าวัฒนธรรม kampai (port ไฟล์เดียว, slug เดิม): ถอด bg เป็นไฟล์ PNG แยก (828KB→113KB), KAMPAI SDK + submitScore ตอนหมดเวลา + ป้ายผู้เล่น + ปุ่มออกเกมบนจอ title/game-over',
            'guard MediaPipe: ถ้า CDN โหลดไม่ได้ (เครื่องโรงเรียน/offline) → shim no-op เกมเล่นโหมดเมาส์ได้ ไม่ crash · ใช้ slug เดิมเก็บ leaderboard history (migration 139 apply remote แล้ว) · verify:game 8/8',
        ],
    },
    {
        version: 'v1.65.1 (จัดแถวรูปนักเรียนในการ์ดเกมให้อยู่แนวเดียวกัน)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'EduHubItemCard (grid/spotlight): แก้ mini-leaderboard (รูปนักเรียน Top 5) ที่อยู่คนละระดับเพราะแท็ก 1 vs 2 บรรทัดดันตำแหน่ง → การ์ดเป็น flex-col h-full + pin แถวรูปไปล่างสุด (mt-auto) → ทุกการ์ดในแถวรูปอยู่แนวเดียวกัน ช่องว่างไปอยู่โซนแท็กด้านบนแทน',
            'reserve แถว leaderboard ไว้เสมอสำหรับเกม tracked (min-h + placeholder "ยังไม่มีผู้เล่น") → เกมที่ยังไม่มีคะแนนก็ไม่ทำให้แถวเหลื่อม',
        ],
    },
    {
        version: 'v1.65.0 (เกม RPG "ภารกิจกอบกู้อาณาจักร" — บูรณาการ ไทย+คณิต ป.4-5)',
        date: '',
        badge: 'bg-purple-700',
        items: [
            'นำเข้า + ปรับเกม RPG ผลัดตา "ภารกิจกอบกู้อาณาจักร" (thai-edu-rpg) ที่ /games/thai/thai-edu-rpg.html — ตอบคำถามคณิต+ไทยเพื่อโจมตีบอส 15 ตัว 5 โซน · เลือกอาชีพ (นักรบ/เวทย์/บวช) · เลเวล/สแตตัส/การ์ดสกิล/fever/ร้านค้า/achievements/lore/daily quest · เสียง+particle ในตัว',
            'เข้าวัฒนธรรม kampai (port ไฟล์เดียว): KAMPAI SDK + ส่งคะแนน power score ทุกครั้งที่ชนะบอส + ป้ายผู้เล่น + leaderboard + ปุ่มกลับ hub บนจอ title',
            'ตัดระบบที่ชน/ซ้ำ + anti-pattern ออก: Online PvP (Firebase SDK) · Live Class (BroadcastChannel) · Teacher Mode dashboard ในเกม — เหลือ RPG เล่นเดี่ยวสะอาด ใช้ leaderboard/นักเรียนของ kampai',
            'ขยายคลังคำถาม 12+12 → 40+40 (คณิต: ตัวประกอบ/จำนวนเฉพาะ/ห.ร.ม./ค.ร.น./เศษส่วน/ทศนิยม/เลขยกกำลัง · ไทย: ไวพจน์/ชนิดคำ/คำเป็นคำตาย/ราชาศัพท์) · migration 138 (apply remote แล้ว) · ปก SVG ชั่วคราว · verify:game 8/8 + jsdom playthrough (navigate+battle+answer) ไม่มี error',
        ],
    },
    {
        version: 'v1.64.1 (ยกระดับเกมตัวอย่างในเทมเพลต — baseline เกมใหม่ทุกตัว)',
        date: '',
        badge: 'bg-cyan-700',
        items: [
            'ปรับเกมตัวอย่างใน _template-folder (รับดาว) ให้เป็น reference คุณภาพสูง — เกมใหม่ทุกตัว cp -r ไป = ได้ baseline สูงขึ้น แล้วแค่สลับเนื้อหา (คงโครงวัฒนธรรม SDK/leaderboard/เสียง/ออนไลน์ + คอมเมนต์ // [JUICE]/[MODE] ให้ลอกง่าย)',
            'ความสนุก (juice): particle burst + คะแนนเด้งลอยขึ้น + คอมโบตัวคูณ 🔥 + สั่นจอตอนเสียชีวิต + ตะกร้า squash-pop + ดาวหมุน',
            'เนื้อหา/โหมด: ของดี ⭐ / ของร้าย 💣 (เสียชีวิต) / โบนัส 💎 + ไต่เลเวลความยาก (toast) + 2 โหมด (🗺️ ผจญภัย / ⏱️ แข่งเวลา) นอกจากออนไลน์',
            'ท้าทาย/UX: ดาว 1–3 ตอนจบ (ตาม STAR_THRESHOLDS) + จอเลือกโหมด + HUD combo/level/timer + ลากตะกร้าตามนิ้ว (lerp) · ทดสอบ jsdom playthrough ครบ 3 โหมด+ทุก branch ไม่มี runtime error',
        ],
    },
    {
        version: 'v1.64.0 (วัฒนธรรมเกม v2 — โครงสร้างโฟลเดอร์ 5 ไฟล์ + โหมดออนไลน์)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'โครงสร้างเกมแบบโฟลเดอร์ (แทนไฟล์ HTML เดียวหลายร้อยบรรทัด): แยก index.html + style.css + config.js (พารามิเตอร์) + data.js (เนื้อหา) + game.js (ลอจิก) → แอดมิน/ครูปรับ ระบบ/ภาพ/เสียง/พารามิเตอร์ ทีละส่วนได้ง่าย · เทมเพลต cp -r _template-folder · เกมเก่า ~30 เกมคงไฟล์เดียว ค่อยทยอยย้าย',
            'โหมดออนไลน์ "ถามก่อนสร้าง": ทุกเกมที่เหมาะ (เก็บแต้ม/แข่งเวลา) ควรมีโหมดแข่งสดต่างเครื่อง (kampai-match) — GAME.md/GAME-PROMPT.md เพิ่มกฎถามก่อน + ตารางเกมที่เหมาะ/ไม่เหมาะ',
            'นำร่อง: ย้าย "ฟังแล้วสะกด" (listen-spell) เป็นโฟลเดอร์ 5 ไฟล์ + เพิ่มปุ่ม 🌐 ออนไลน์ (race seeded rng) · migration 137 (apply remote แล้ว) · ปกย้ายเข้าโฟลเดอร์',
            'verify:game อัปเกรดรองรับเกมโฟลเดอร์ (resolve โฟลเดอร์→index.html, inline sibling scripts เข้า static checks, eval relative siblings ใน render, slug จาก config) — เกมไฟล์เดียวเดิมยังผ่าน 8/8 (regression)',
        ],
    },
    {
        version: 'v1.63.1 (sync วัฒนธรรมเกม — GAME.md + GAME-PROMPT.md + เทมเพลต)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'sync เอกสาร "วัฒนธรรมเกม" ให้ตรงของจริงที่ ship อยู่: GAME.md เพิ่ม "เช็กลิสต์วัฒนธรรมมาตรฐานจุดเดียว" (จอเริ่ม/HUD/จอจบ/เสียง/มือถือ) + ตาราง KAMPAI.sound.* ใน SDK API + หมวด "🎥 เกม AR/กล้อง" (getUserMedia, allow=camera, jsdelivr pose, แตะสำรอง) อิง vocab-move',
            'แก้ความไม่สอดคล้อง: verify 6/6 → 8/8 ทุกจุด · migration pattern เก่า (UPDATE WHERE id) → idempotent DO $$ block จริง (อิง 136) + ย้ำขั้นตอน "apply เข้า remote" · อัป footer version',
            'กระจายระบบเสียงเข้าเทมเพลต/prompt ที่ตกหล่น: GAME-PROMPT.md (fallback stub + section เสียง + TTS) · _template-full.html (defaultBgm + mountToggles + correct/wrong/gameOver/bgm) — เกมใหม่จากเทมเพลต/AI จะมีเสียงครบโดยไม่ตกวัฒนธรรม · gotcha #kampai-snd ทับ HUD',
        ],
    },
    {
        version: 'v1.63.0 (เกม AR กล้อง "เดินตอบศัพท์" — อังกฤษ ป.4-6)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'นำเข้า + ปรับเกม AR กล้อง "เดินตอบศัพท์" (vocab-move) ที่ /games/english/vocab-move.html — MediaPipe Pose ตรวจจับร่างกาย: เห็นคำศัพท์อังกฤษ → เดินซ้าย/ขวาหน้ากล้องไปยืนฝั่งคำแปลที่ถูก (ยืนค้าง 1 วิ = ตอบ) · กลไก "ขยับร่างกายจริง" เกมแรกของระบบ',
            'ปรับเข้าวัฒนธรรมเกมมาตรฐาน (KAMPAI SDK): ส่งคะแนน + leaderboard/ป้ายผู้เล่น/สถิติในจอ + ระบบเสียงรวม (🔊/🗣️/🎵) + ออกเสียงคำศัพท์อังกฤษ (TTS) ทุกข้อ + ปุ่มฟังซ้ำ',
            '"แตะสำรอง": แตะ zone ซ้าย/ขวาตอบได้เมื่อกล้อง/pose ใช้ไม่ได้ (กล้องไม่ผ่าน → เล่นแบบแตะแทนอัตโนมัติ) · แก้การโหลด MediaPipe ให้เสถียร (jsdelivr ตัวเดียว) · migration 136 (apply remote แล้ว) · verify:game 8/8 · ปก SVG',
        ],
    },
    {
        version: 'v1.62.0 (เกม 3D ที่ 5 "ห้องคำศัพท์ 3 มิติ" — อังกฤษ ป.4-6)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'เกม 3 มิติเกมที่ 5 "ห้องคำศัพท์ 3 มิติ" (Room 3D) ที่ /games/english/room-3d.html — Three.js สร้างห้องจำลองมีสิ่งของ 10 อย่างจาก primitive · ลาก/หมุนดูรอบห้อง · กลไกใหม่ "แตะสิ่งของ" (raycasting) เกมแรกที่ใช้',
            'โจทย์โชว์คำศัพท์อังกฤษ (chair/ball/book/cup/bag/plant/lamp/bed/clock/door) + emoji + คำแปลไทย → แตะสิ่งของในห้องให้ถูก · ตอบถูกเรืองเขียว ผิดเรืองแดง+เฉลย',
            'โหมด ⚡ แข่งเวลา / 📚 ฝึก · คอมโบ + โบนัสเร็ว · migration 135 (apply remote แล้ว) · verify:game 8/8 · เติมวิชาอังกฤษเป็นเกมที่ 3 · ปก SVG ชั่วคราว',
        ],
    },
    {
        version: 'v1.61.0 (เกม 3D ที่ 4 "บล็อก 3 มิติ" — คณิต ป.4-6)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'เกม 3 มิติเกมที่ 4 "บล็อก 3 มิติ" (Block 3D) ที่ /games/math/block-3d.html — Three.js สร้างจากลูกบาศก์หน่วย หมุน/ลากดูรอบด้าน · 2 โหมดในเกมเดียว',
            'โหมดปริมาตร: กล่องลูกบาศก์ a×b×c → นับจำนวนลูกบาศก์ทั้งหมด (หมุนดูก้อนที่ซ่อนด้านหลัง) · โหมดเศษส่วน: แถวบล็อก N ก้อน สีทอง M ก้อน → อ่านเป็นเศษส่วน M/N',
            'โหมด ⚡ แข่งเวลา / 📚 ฝึก (ปริมาตร/เศษส่วน/ผสม) · คอมโบ + โบนัสเร็ว · migration 134 (apply remote แล้ว) · verify:game 8/8 + node logic test (ปริมาตร=a×b×c + เศษส่วนถูก) · ปก SVG ชั่วคราว',
        ],
    },
    {
        version: 'v1.60.0 (เกม 3D ที่ 3 "รูปคลี่ → ทรง" — คณิต ป.4-6)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            'เกม 3 มิติเกมที่ 3 "รูปคลี่ → ทรง" (Net 3D) ที่ /games/math/net-3d.html — Three.js โชว์ทรงเรขาคณิต 3 มิติหมุน/ลากดูรอบด้าน → เลือก "รูปคลี่ (แบบกาง)" ที่พับขึ้นเป็นทรงนั้น จาก 4 ตัวเลือก (วาดด้วย canvas)',
            '5 ทรง + รูปคลี่: ลูกบาศก์ (กากบาท) · พีระมิด (สี่เหลี่ยม+4 สามเหลี่ยม) · ปริซึมสามเหลี่ยม · ทรงกระบอก (สี่เหลี่ยม+2 วงกลม) · กรวย (พัด+วงกลม) — สอนเรื่องรูปคลี่ที่ 2 มิติทำไม่ได้',
            'โหมด ⚡ แข่งเวลา / 📚 ฝึก · คอมโบ + โบนัสเร็ว · migration 133 (apply remote แล้ว) · verify:game 8/8 + node logic test · de-risk รูปคลี่ด้วย SVG preview ก่อนสร้าง · ปก SVG ชั่วคราว',
        ],
    },
    {
        version: 'v1.59.0 (เกม 3D ที่ 2 "ลูกโลก 3 มิติ" — สังคม ป.4-6)',
        date: '',
        badge: 'bg-cyan-600',
        items: [
            'เกม 3 มิติเกมที่ 2 "ลูกโลก 3 มิติ" (Globe 3D) ที่ /games/social/globe-3d.html — Three.js เรนเดอร์ลูกโลกหมุนได้ (วาดแผนที่ทวีปเองด้วย CanvasTexture ไม่พึ่งรูปภายนอก) + ลากนิ้ว/เมาส์หมุนดูรอบโลก',
            'ทวีปเป้าหมายเรืองแสงสีทอง + หันโลกมาด้านหน้าอัตโนมัติ → ทายชื่อทวีป (MCQ 4 ตัวเลือก) · 7 ทวีป (เอเชีย/ยุโรป/แอฟริกา/อเมริกาเหนือ-ใต้/ออสเตรเลีย/แอนตาร์กติกา)',
            'โหมด ⚡ แข่งเวลา (timer + 3 ชีวิต) / 📚 ฝึก · คอมโบ + โบนัสเร็ว · migration 132 (apply remote แล้ว) · verify:game 8/8 + node logic test · เติมวิชาสังคมเป็นเกมที่ 3 · ปก SVG ชั่วคราว',
        ],
    },
    {
        version: 'v1.58.0 (เกม 3D เกมแรก "สำรวจทรง 3 มิติ" — คณิต ป.4-6)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'เกม 3 มิติเกมแรกของระบบ "สำรวจทรง 3 มิติ" (Solid 3D) ที่ /games/math/solid-3d.html — ใช้ Three.js เรนเดอร์ทรงเรขาคณิต 3 มิติจริง หมุนอัตโนมัติ + ลากนิ้ว/เมาส์หมุนดูรอบด้าน (เล่นได้ทั้ง desktop + มือถือ)',
            '7 ทรง (ลูกบาศก์ · ทรงสี่เหลี่ยมมุมฉาก · พีระมิด · ปริซึมสามเหลี่ยม · ทรงกลม · ทรงกระบอก · กรวย) · 2 แบบคำถาม: ทายชื่อทรง / นับหน้า–ขอบ–มุม (นับเฉพาะทรงหลายหน้าให้คำตอบชัด) · เส้นขอบดำช่วยนับ',
            'โหมด ⚡ แข่งเวลา (timer + 3 ชีวิต) / 📚 ฝึก (ทายชื่อ/นับ/ผสม) · คอมโบ + โบนัสเร็ว · migration 131 (apply remote แล้ว) · verify:game 8/8 + node logic test 11 เคส (ตรวจสูตรออยเลอร์ V−E+F=2 ครบทุกทรง + สร้างโจทย์ถูก) · ปก SVG ชั่วคราว (อัป Canva ภายหลัง)',
        ],
    },
    {
        version: 'v1.57.1 (มาตรฐานปกเกม + ปกใหม่ 2 เกมด้วย Canva AI)',
        date: '',
        badge: 'bg-sky-600',
        items: [
            'วางมาตรฐานการสร้างปกเกม (Game Cover Standard): สดใสระดับประถม · มีเด็กนักเรียน (ชุดนักเรียน) เป็นตัวเอก · ภาพประกอบ + ฉากเด่นที่สื่อ gameplay · ปกตรงกับเกม + ชื่อไทยตัวใหญ่อ่านชัด · 16:9 (1280×720)',
            'เพิ่มไฟล์ Prompt คัดลอกได้ public/COVER-PROMPT.md (เติมชื่อเกม/วิชา/ฉาก/โทนสี แล้ววางใน Canva หรือ AI สร้างภาพ) + การ์ด "🎨 มาตรฐานปกเกม" ในแท็บเกม (ปุ่มคัดลอก Prompt ปก + รูปตัวอย่าง 2 ใบ) + section ใน GAME.md (พร้อม Canva workflow)',
            'ทำปกใหม่ด้วย Canva AI ให้ 2 เกม (PNG แทน SVG): "ต่อวงจรไฟฟ้า" (เด็กนักเรียนต่อสายไฟเข้าหลอดไฟ) + "เติมลายสมมาตร" (เด็กศิลปินระบายผีเสื้อ) — migration 126/127 เปลี่ยน thumbnail_url เป็น .png (apply remote แล้ว)',
        ],
    },
    {
        version: 'v1.57.0 (เกมใหม่ "เติมลายสมมาตร" — ศิลปะ ป.4-6)',
        date: '',
        badge: 'bg-green-700',
        items: [
            'เกมใหม่ "เติมลายสมมาตร" (Symmetry Art) ที่ /games/arts/symmetry-art.html — โชว์ลายที่ระบายไว้ครึ่งหนึ่ง (ล็อกสี) → เลือกสีจากจานแล้วแตะเติมอีกครึ่งให้สะท้อนกระจกสมมาตร แล้วกด "ตรวจ" (กลไก spatial/visual ใหม่ ไม่ซ้ำเกมเดิม)',
            '12 ลาย 3 ระดับ: ง่าย 💖🌳🏠💎 · กลาง 🦋🌸🪁🍄 · ยาก 🐟🦋🍃👑 · รองรับกระจกแนวตั้ง ↔ และแนวนอน ↕ · สุ่มซ่อนฝั่งซ้าย/ขวา-บน/ล่าง · จานสีเฉพาะสีที่อยู่ในลาย + ปุ่มลบ',
            '3 โหมด: ⚡ แข่งเวลา (timer bar ปรับตามจำนวนช่อง + 3 ชีวิต) / 📚 ฝึกตามระดับ (แก้ช่องที่ผิดได้) / 🌐 ออนไลน์ (KampaiMatch) · คอมโบตัวคูณ + โบนัสความเร็ว',
            'เกมที่ 2 ของกลุ่มสาระศิลปะ (ต่อจาก color-mix) · migration 125 (bgm playful, apply remote แล้ว) · verify:game 8/8 + node/jsdom test 82 เคส (ตรวจสมมาตรครบ 12 ลาย + เล่นจริงทุกระดับ) · ปก 16:9',
        ],
    },
    {
        version: 'v1.56.0 (เกมใหม่ "แยกขยะ 4 ถัง" — การงานอาชีพ ป.4-6)',
        date: '',
        badge: 'bg-green-700',
        items: [
            'เกมใหม่ "แยกขยะ 4 ถัง" (Waste Sort) ที่ /games/career/waste-sort.html — ดูขยะที่ปรากฏ → แตะถังให้ถูกสีตามถังขยะมาตรฐานไทย (🟢 เปียก/ย่อยสลายได้ · 🟡 รีไซเคิล · 🔵 ทั่วไป · 🔴 อันตราย) พร้อมเฉลยเหตุผลทุกข้อ (กลไก fixed-bins ต่างจาก cashier ที่ทอนเงิน)',
            '38 ชิ้น 4 ประเภท (เปียก 11 · รีไซเคิล 9 · ทั่วไป 9 · อันตราย 9) · 2 โหมด: ⚡ แข่งเวลา (timer bar + 3 ชีวิต) / 📚 ฝึก (3 ชีวิต) · คอมโบตัวคูณ + โบนัสความเร็ว · กดเลข 1–4 ได้',
            'เกมที่ 2 ของกลุ่มสาระการงานอาชีพ (ต่อจาก cashier) เชื่อมธีมธนาคารขยะของโรงเรียน · migration 124 (bgm bright, apply remote แล้ว) · verify:game 8/8 + jsdom playthrough เล่นจริง 2 โหมด · ปก 16:9',
        ],
    },
    {
        version: 'v1.55.1 (อัปเกรด "ฟังแล้วสะกด" — คลังคำ + เลือกหมวด)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'เกม "ฟังแล้วสะกด" (listen-spell) — ขยายคลังคำ 60 → 124 คำ และจัดเป็น 6 หมวดธีม: 🐾 สัตว์ · 🍎 อาหาร · 🏫 โรงเรียน · 🌳 ธรรมชาติ · 🚗 สิ่งของ · 🧍 ร่างกาย',
            'เพิ่มแถบเลือกหมวดในหน้าเริ่ม (ปุ่ม 🌈 ทั้งหมด + 6 หมวด แสดงจำนวนคำ) — เล่นเจาะหมวดที่อยากฝึกได้ · recent-word cap ปรับ adaptive ตามขนาดหมวด (กันคำซ้ำในหมวดเล็ก)',
            'fix: TDZ bug — เดิม renderCats() ถูกเรียกใน onReady ก่อน const CATEGORIES init (จอขาวเฉพาะโหมด standalone) · verify:game 8/8 + jsdom DOM playthrough 30 คำจริง',
        ],
    },
    {
        version: 'v1.55.0 (เกมใหม่ "พลเมืองดี" — สังคมศึกษา ป.4-6)',
        date: '',
        badge: 'bg-indigo-700',
        items: [
            'เกมใหม่ "พลเมืองดี" (Good Citizen) ที่ /games/social/good-citizen.html — judgment game: เห็นสถานการณ์ + การกระทำ → ตัดสิน 👍 ควรทำ / 👎 ไม่ควรทำ พร้อมเหตุผลสอนทุกข้อ (กลไกต่างจาก social-quiz MCQ และ order-it timeline)',
            '36 สถานการณ์ 6 หมวด: มารยาทไทย · กฎกติกา/หน้าที่พลเมือง · น้ำใจ · ประชาธิปไตย/สิทธิ · ส่วนรวม/สิ่งแวดล้อม · ซื่อสัตย์ (สมดุล ควรทำ 21 / ไม่ควร 15) · 2 โหมด: ⚡ แข่งเวลา 60 วิ / 📚 ฝึก 3 ชีวิต · คอมโบ + TTS อ่านสถานการณ์',
            'เกมที่ 2 ของกลุ่มสาระสังคมศึกษา (ต่อจาก social-quiz) · migration 123 (bgm warm) · verify:game 8/8 + DOM playthrough จริง 2 โหมด · ปก 16:9',
        ],
    },
    {
        version: 'v1.54.0 (เกมใหม่ "ต่อวงจรไฟฟ้า" — วิทยาศาสตร์ ป.4-6)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'เกมใหม่ "ต่อวงจรไฟฟ้า" (Circuit Builder) ที่ /games/science/circuit-builder.html — แตะวางชิ้นส่วน (สายไฟ/สวิตช์/วัสดุ) ลงช่องว่างในวงจร SVG → ตรวจ closed-loop จริงด้วย graph BFS หลอดติด/ดับทันที',
            '6 ด่านไล่ความรู้: วงปิด → สวิตช์ → ตัวนำ/ฉนวน (ทองแดง/เหล็ก vs พลาสติก/ไม้) → อนุกรม 2 หลอด → ขนาน 2 หลอด → ขนาน+สวิตช์ (กิ่งอิสระ) · 2 โหมด: ⚡ ผจญภัย (เก็บคะแนน+โบนัสเร็ว/ไร้พลาด) · 📚 ฝึก',
            'เกมที่ 2 ของกลุ่มสาระวิทยาศาสตร์ (ต่อจาก sci-sort) · migration 122 (bgm calm) · verify:game ผ่าน 8/8 + DOM playthrough จริง 6 ด่าน · ปก 16:9',
        ],
    },
    {
        version: 'v1.53.0 (เกมใหม่ "ฟังแล้วสะกด" — ภาษาอังกฤษ ป.4-6)',
        date: '',
        badge: 'bg-blue-700',
        items: [
            'เกมใหม่ "ฟังแล้วสะกด" (Listen & Spell) ที่ /games/english/listen-spell.html — SDK อ่านออกเสียงคำอังกฤษ (TTS) + รูป emoji คำใบ้ → เด็กแตะตัวอักษรเรียงให้สะกดถูก ฝึกการฟัง+สะกดคำ (ต่างจาก vocab-race)',
            'คลังคำ ป.4-6 ~50 คำ (สัตว์/อาหาร/โรงเรียน/ธรรมชาติ) 3 ระดับความยากตามจำนวนตัวอักษร + ตัวอักษรหลอกในคำยาว · 2 โหมด: แข่งเวลา 60 วิ / ฝึก 3 ชีวิต · คะแนน = ฐาน+โบนัสเร็ว+คอมโบ',
            'เกมที่ 2 ของกลุ่มสาระภาษาต่างประเทศ · migration 121 (bgm playful) · verify:game ผ่าน · ปก 16:9',
        ],
    },
    {
        version: 'v1.52.1 (ใบเกียรติบัตรธนาคารความดี + กันรูปคนบีบไม่สมส่วนถาวร)',
        date: '',
        badge: 'bg-emerald-700',
        items: [
            'ใบเกียรติบัตรธนาคารความดี (/virtue-bank): รูปนักเรียนเป็นกรอบเต็มตัวไม่ครอป, แก้สังกัดเป็น "สพป.อุดรธานี เขต 2", URL สั้นด้วยรหัสนักเรียน (/virtue-bank/<รหัส>) + QR สแกนได้จริงเปิดหน้าประวัติ',
            'แก้รูป ครู/นักเรียน ถูกบีบยืดไม่สมส่วน: base AvatarImage (shadcn) ใส่ object-cover → รูปไม่จัตุรัส crop กึ่งกลางพอดี ไม่บิด มีผลทุก avatar ทั้งระบบ',
            'Guardrail กันเกิดซ้ำ: ESLint no-restricted-imports ห้าม import @/components/ui/avatar ตรง (ยกเว้น PersonAvatar) → บังคับ avatar คนทุกตัวผ่าน <PersonAvatar> จับตอน build + migrate HallOfFame เข้า PersonAvatar',
        ],
    },
    {
        version: 'v1.52.0 (ระบบกล้องวงจรปิด CCTV — มินิแมพสำหรับครู)',
        date: '',
        badge: 'bg-sky-700',
        items: [
            'หน้าใหม่ /teacher/cctv (เมนู "กล้องวงจรปิด" ใน Portal ครู): มินิแมพ Leaflet + หมุดกล้อง + รายชื่อกล้อง คลิกดูภาพสด (HLS) ในโมดอล — ดูได้เฉพาะครู/แอดมิน ไม่ public เพื่อความเป็นส่วนตัวนักเรียน (PDPA)',
            'กล้อง Tapo/Vigi → media relay (MediaMTX/go2rtc) แปลง RTSP เป็น HLS แล้วเปิดผ่าน Cloudflare Tunnel → เก็บ HLS URL ต่อกล้องในตาราง cctv_cameras',
            'migration 120: ตาราง cctv_cameras (name/location/lat/lng/hls_url) + RLS อ่านเฉพาะ is_teacher(), จัดการเฉพาะ is_admin() · deps ใหม่ leaflet + react-leaflet@4 (React 18) + hls.js (แยก leaflet-vendor chunk)',
        ],
    },
    {
        version: 'v1.51.0 (วิวแสดงเกียรติบัตรใหม่ 4 แบบ + แอดมินล็อกวิวให้ทุกคน)',
        date: '',
        badge: 'bg-violet-700',
        items: [
            'วิวใหม่ 4 แบบในหน้าเกียรติบัตร (training showcase + หน้าครู): รายการ (List/แถวแน่น), เมสันรี (Masonry/Pinterest), เส้นเวลาแนวตั้ง (Vertical Timeline), โคฟเวอร์โฟลว์ 3D — รวมเป็น 9 วิว',
            'แอดมินล็อกวิว (soft-lock): หน้า "ภาพรวม" กดปุ่ม 🔒 "ตั้งเป็นค่าเริ่มต้นของทุกคน" → ผู้เข้าชมทุกคนเห็นวิวนั้นตอนเข้า (เก็บใน school_settings.cert_default_view) แต่ปุ่มสลับยังอยู่ กดเปลี่ยนชั่วคราวได้ · ปุ่ม "ปลด" คืนค่า auto',
            'migration 095 (seed cert_default_view) · ViewModeSwitcher isDark เป็น optional (แก้ TS error แฝงใน StaffDetail)',
        ],
    },
    {
        version: 'v1.50.0 (ลงเกียรติบัตรครูจาก CLI ด้วย AI vision + หมวด "รางวัล/เกียรติยศ")',
        date: '',
        badge: 'bg-rose-700',
        items: [
            'scripts/import-cert.mjs: drop รูปเกียรติบัตรใน Claude Code → อ่านด้วย vision → จับคู่ staff_id อัตโนมัติ + อัปรูปเข้า school-images/training-certificates/ + insert training_records (status=ผ่านการอบรม) — ลดเวลากรอกฟอร์มมือ ~10 field/ใบ',
            'หมวดประเภทใหม่ "รางวัล/เกียรติยศ" (training_type) — รองรับเกียรติบัตรรางวัลที่ไม่ใช่การอบรม (เช่น ผู้กำกับลูกเสือดีเด่น) แสดงใน showcase สีกุหลาบ + filter chip',
            'migration 094: ตั้ง CHECK constraint training_type ครบ 5 ค่า (แก้ schema drift — prod ไม่เคยมี constraint) · CertCard ซ่อน "0 ชม." เมื่อไม่ระบุชั่วโมง',
        ],
    },
    {
        version: 'v1.49.4 (เกมใหม่ "ร้านค้าทอนเงิน" — ครบเกมทั้ง 8 กลุ่มสาระ! 🎉)',
        date: '',
        badge: 'bg-amber-700',
        items: [
            'เกมใหม่ cashier (การงานอาชีพ ป.4-6): หยอดเหรียญ/แบงก์ไทยให้ตรงเป้า — กลไก "ประกอบจำนวนเงิน" (หยิบเงินพอดี/คิดเงินทอน) ฝึกทักษะค้าขาย',
            '💰 เกมแรกของกลุ่มสาระ "การงานอาชีพ" → ตอนนี้มีเกมครบทั้ง 8 กลุ่มสาระการเรียนรู้ (ไทย/คณิต/วิทย์/สังคม/อังกฤษ/ศิลปะ/สุขศึกษา/การงานอาชีพ)',
            'verify:game 8/8 · โบนัสใช้เงินน้อยใบ (วิธีคิดดี) · 3 โหมด + KAMPAI.sound',
        ],
    },
    {
        version: 'v1.49.3 (เกมใหม่ "จัดจานสุขภาพ" — เกมแรกของกลุ่มสาระสุขศึกษาฯ)',
        date: '',
        badge: 'bg-green-700',
        items: [
            'เกมใหม่ plate-builder (สุขศึกษา ป.4-6): แตะเลือกอาหารจากถาดให้ครบเป้า — กลไก "เลือกหลายชิ้น/วางแผนจาน"',
            '2 เป้า: จัดจานครบ 5 หมู่ (โปรตีน/แป้ง/ผัก/ผลไม้/ไขมัน) · เลือกเฉพาะหมู่ที่กำหนด — สอนโภชนาการอาหาร 5 หมู่',
            '🍽️ เกมแรกของกลุ่มสาระ "สุขศึกษาและพลศึกษา" · verify:game 8/8 (เหลือ การงานอาชีพ อีก 1 กลุ่มสาระ)',
        ],
    },
    {
        version: 'v1.49.2 (เกมใหม่ "เรียงให้ถูกลำดับ" — บูรณาการ ป.4-6)',
        date: '',
        badge: 'bg-cyan-700',
        items: [
            'เกมใหม่ order-it: แตะการ์ด 2 ใบเพื่อสลับ → เรียงให้ถูกลำดับ แล้วกด "ตรวจ" — กลไก "จัดลำดับ" (คนละสกิลกับเลือกข้อ)',
            'บูรณาการ 3 หัวข้อ: เรียงจำนวน น้อย→มาก (ทศนิยม/เศษส่วน-คณิต) · ไทม์ไลน์ประวัติศาสตร์ไทย (สังคม) · ขั้นตอนวิทยาศาสตร์ (วัฏจักรน้ำ/วงจรชีวิต)',
            'คะแนน = ตำแหน่งถูก + คู่ลำดับถูก + เร็ว · เป็นเทมเพลตเพิ่มหัวข้อได้ · ครบชุดเกมรูปแบบใหม่ 3 เกม (เส้นจำนวน/ผสมสี/เรียงลำดับ) · verify:game 8/8',
        ],
    },
    {
        version: 'v1.49.1 (เกมใหม่ "ผสมสีให้ตรงเป้า" — เกมแรกของกลุ่มสาระศิลปะ)',
        date: '',
        badge: 'bg-fuchsia-600',
        items: [
            'เกมใหม่ color-mix (ศิลปะ ป.4-6): ปรับสไลเดอร์แม่สี แดง/เหลือง/น้ำเงิน ผสมให้ได้สีตรงเป้า — คะแนน = ความใกล้ของสี × ความเร็ว',
            'กลไกใหม่ "ปรับค่าต่อเนื่อง" + โมเดลผสมเม็ดสี subtractive (เหลือง+น้ำเงิน=เขียว จริง) สอนทฤษฎีสี · 3 ระดับ (แม่สี/สีรอง/ผสม 3 สี)',
            '🎨 เกมแรกของกลุ่มสาระ "ศิลปะ" → ครอบคลุม 6 วิชาแล้ว (ไทย/คณิต/อังกฤษ/วิทย์/สังคม/ศิลปะ) · verify:game 8/8',
        ],
    },
    {
        version: 'v1.49.0 (เกมใหม่ "เส้นจำนวนแม่นเป้า" — กลไกใหม่ ไม่ใช่ MCQ)',
        date: '',
        badge: 'bg-blue-700',
        items: [
            'เกมใหม่ number-line (คณิต ป.4-6): ลากหมุดบนเส้นจำนวนให้ตรงค่าเป้า (ทศนิยม/เศษส่วน/จำนวนหลักพัน/จำนวนลบ) — คะแนน = ความแม่น × ความเร็ว',
            'กลไกใหม่ "กะระยะแม่นยำ" (อินพุตต่อเนื่อง) ฝึก number sense ที่ MCQ ทำไม่ได้ · 3 โหมด (แข่งเร็ว/ฝึกระดับ/ออนไลน์) + เสียง/เพลงจาก KAMPAI.sound',
            'verify:game 8/8 · เริ่มชุดเกม "รูปแบบใหม่" ป.4-6 (ถัดไป: ผสมสี-ศิลปะ, เรียงลำดับ-บูรณาการ)',
        ],
    },
    {
        version: 'v1.48.2 (อัปโหลดเพลง mp3 เอง → คลังเพลงกลาง → เลือกใช้รายเกม)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            'เพิ่ม "คลังเพลงประกอบ" ในหน้า admin (คลังเกม) — อัปโหลด mp3 (เก็บใน bucket educational-hub) ฟังตัวอย่าง/ลบได้ · ตาราง game_bgm_tracks (migration 114)',
            'dropdown เพลงประกอบรายเกมรวมเป็นที่เดียว: ค่าเริ่มต้น / เพลงที่อัปโหลด (mp3) / เพลงสังเคราะห์ 7 แบบ — mp3 เล่นผ่าน KAMPAI.sound (HTMLAudio loop) มาก่อน synth',
            'wrapper ส่ง init.audio.bgmUrl → SDK เล่นไฟล์จริง · ผู้เล่นยังกดปิด 🎵 เองได้ · เลือก "ปิดเพลง" ต่อเกมได้',
        ],
    },
    {
        version: 'v1.48.1 (หลังบ้านเลือกเพลงประกอบรายเกมได้)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            'เพิ่มคอลัมน์ educational_hub_items.bgm_preset (migration 113) + dropdown "🎵 เพลงประกอบ" ในหน้า ตั้งค่าเกม (admin)',
            'เลือกได้ 7 แบบ: สดใส/นุ่มสงบ/อบอุ่น/เล่น ๆ/สว่าง/ผ่อนคลาย/ปิดเพลง หรือ "ค่าเริ่มต้นของเกม" — wrapper ส่งเข้า KAMPAI.sound ผ่าน init.audio.bgm',
            'seed ค่าปัจจุบันของ 4 เกมไว้แล้ว · ผู้เล่นยังกดปิด 🎵 เองได้ทุกเมื่อ',
        ],
    },
    {
        version: 'v1.48.0 (รวมระบบเสียงเข้า SDK ที่เดียว — เกมทุกตัวใช้ร่วม)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            'ย้าย SFX + เสียงพูด (TTS) + เพลงแบ็กกราวด์ + ปุ่ม 🔊/🗣️/🎵 เข้า kampai-sdk.js เป็น KAMPAI.sound (single source) — เดิม copy ซ้ำใน 4 เกม ต่อไปแก้ที่เดียวมีผลทุกเกม + เกมใหม่ได้เสียงฟรี',
            '4 เกมควิซ (สูตรคูณ/วิทย์/สังคม/อังกฤษ) เปลี่ยนเป็นเรียก KAMPAI.sound.* (โค้ดต่อเกมสั้นลง ~80 บรรทัด) — additive ไม่กระทบเกม legacy',
            'รองรับตั้งเพลงรายเกมจากหลังบ้าน (wrapper ส่ง init.audio.bgm → override เพลงเริ่มต้นของเกม)',
        ],
    },
    {
        version: 'v1.47.8 (เพลงแบ็กกราวด์ตามเกม — 4 เกมควิซ + ปุ่ม 🎵 ปิดได้)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'เพิ่มเพลงประกอบสังเคราะห์ (อาร์เพจจิโอ chord progression วนลูป เบา ๆ) — ต่างคีย์/จังหวะ/โทนต่อวิชา: คณิต C สดใส · วิทย์ D นุ่ม · สังคม A อุ่น · อังกฤษ E playful',
            'เปิดอัตโนมัติตอนเริ่มเกม (fade-in) หยุดตอนจบเกม · ปุ่ม 🎵 เปิด/ปิดได้ จำค่าใน localStorage (mr_bgm)',
            'ยังเป็น Web Audio สังเคราะห์สด ไม่มีไฟล์เพลง · เสียงเบากว่า SFX/เสียงพูด (ไม่กลบ) · ไม่หน่วง (timer เคลียร์ตอนจบ)',
        ],
    },
    {
        version: 'v1.47.7 (แก้เสียงอ่านโจทย์ทับกัน — ปล่อยอ่านจบก่อน ไม่ตัด/ไม่โอเวอร์แลป)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'อาการ: ข้อต่อไปอ่านมาทับ/ตัดเสียงเก่ายังไม่จบ — เพราะ speak() เดิม cancel() แล้ว speak ทันที (บาง TTS มือถือหยุดที่ขอบคำ → ทับสั้น ๆ)',
            'แก้: ถ้ายังอ่านอยู่ (speaking/pending) ให้ข้ามอันใหม่ — ปล่อยอันเดิมอ่านจบก่อน ไม่ตัด ไม่ทับ (stopSpeak ตอนจบเกม/ออนไลน์/ปิดเสียง ยังหยุดทันทีเหมือนเดิม)',
            'มีผลทั้ง 4 เกมควิซ',
        ],
    },
    {
        version: 'v1.47.6 (ยกระดับเสียงเกม — SFX ไพเราะขึ้น + เสียงพูดเลือก voice ดีสุด)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'SFX สังเคราะห์ใหม่: envelope นุ่ม (ไม่มีเสียงคลิก) + โน้ตเลเยอร์ → ตอบถูก = อาร์เพจจิโอเบลล์สดใส, ผิด/หมดเวลา = ลงเสียงนุ่ม (ไม่ buzz), จบเกม = ไล่เมโลดี้ — ยังเป็น Web Audio ไม่มีไฟล์ ไม่หน่วง',
            'เสียงพูด: เลือก voice คุณภาพสูงสุดที่เครื่องมี (Google/Natural/Enhanced/Neural) + ปรับความเร็ว/โทนให้ฟังชัด เป็นมิตร — ทั้ง 4 เกมควิซ',
            'หมายเหตุ: คุณภาพเสียงพูดยังขึ้นกับ voice ในเครื่องผู้เล่น (ถ้าต้องการเสียงสตูดิโอคงที่ทุกเครื่อง = ต้อง pre-render เป็นไฟล์เสียง ภายหลัง)',
        ],
    },
    {
        version: 'v1.47.5 (ใส่เสียง+เอฟเฟกต์+อ่านโจทย์ ครบอีก 3 เกม: วิทย์/สังคม/อังกฤษ)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'จำแนกวิทย์ · สังคมรอบรู้ · แข่งคำศัพท์ — เพิ่มชุดเดียวกับแข่งสูตรคูณ: เสียงตอบถูก/ผิด + จอสั่น/แฟลช/เด้ง + อ่านโจทย์ภาษาไทย (Web Audio + Web Speech) ปุ่ม 🔊/🗣️ จำค่าไว้',
            'แข่งคำศัพท์ (อังกฤษ) พิเศษ: อ่านคำไทยตอนเป็นโจทย์ (ไม่สปอยล์) แล้วอ่านคำอังกฤษให้ฟังตอนตอบถูก = ฝึกออกเสียง',
            'ครบทั้ง 5 เกมควิซมีระบบเสียงแล้ว · เบา ไม่หน่วง (ไม่มีไฟล์เสียง) · verify:game 8/8 ทุกเกม',
        ],
    },
    {
        version: 'v1.47.4 (แข่งสูตรคูณ — เสียงตอบถูก/ผิด + เสียงอ่านโจทย์ + เอฟเฟกต์จอ)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'เพิ่มเสียงตอบถูก (สดใส) / ผิด (ต่ำ) + จอสั่นตอนผิด + โจทย์เด้ง + แฟลชเขียว/แดง — Web Audio synth สังเคราะห์สด ไม่มีไฟล์ ไม่หน่วง',
            'เสียงอ่านโจทย์ "ห้า คูณ แปด" (Web Speech API ภาษาไทย) — ทุกโหมดยกเว้นออนไลน์ ถ้าเครื่องไม่มีเสียงไทยก็เงียบ ไม่พัง',
            'ปุ่มเปิด/ปิดแยก 🔊 เอฟเฟกต์ · 🗣️ อ่านโจทย์ (มุมซ้ายบน) จำค่าไว้ใน localStorage',
        ],
    },
    {
        version: 'v1.47.3 (แถบ "มีเวอร์ชันใหม่" — กดปิดแล้วเงียบ 6 ชม. ไม่เด้งซ้ำ)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'เดิมกดปิดแถบอัปเดตแล้ว พอเปิดหน้าใหม่มันเด้งซ้ำทุกครั้ง (เพราะ SW ตัวใหม่ยัง waiting) — รำคาญเวลา deploy ถี่',
            'เพิ่ม snooze: กด X → จำใน localStorage เงียบ 6 ชม. ค่อยเตือนใหม่ — ยังกด "อัปเดต" เองได้ตลอด, ไม่รีโหลดเองกันงานที่กรอกค้างหาย',
        ],
    },
    {
        version: 'v1.47.2 (หน้าจบเกม — การ์ด XP ลอยไม่ตัดหน้า ค้างไว้จนกดปิด)',
        date: '',
        badge: 'bg-sky-600',
        items: [
            'เดิมจบเกมแล้วเด้งหน้า +XP เต็มจอทับทันที (unmount เกม) → อ่านจอจบเกม/อันดับไม่ทัน รู้สึก "ตัดหน้า"',
            'ตอนนี้เกมโชว์จอจบของตัวเองต่อ การ์ด XP เล็ก ๆ ลอยขึ้นมุมล่าง (ไม่มี backdrop ไม่บังจอ) ทับแทน',
            'การ์ดค้างไว้จนผู้เล่นกด ปิด/เล่นซ้ำ/ออก เอง (ไม่หาย ไม่หน่วง) — แก้ทีเดียวที่ PlayGame wrapper มีผลทุกเกม',
        ],
    },
    {
        version: 'v1.47.1 (เกม "จำแนกวิทย์" — ตัวเลือก 4 ปุ่มทุกข้อ + เพิ่มกลุ่มจริง)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'เดิมแสดงแค่ 3 ตัวเลือก (ทุกหัวข้อมี 3 กลุ่ม) → เพิ่มเป็น 4 ปุ่มทุกข้อ (2×2)',
            'เพิ่มกลุ่มจริงตามหลักสูตร: สิ่งมีชีวิต +"มนุษย์" (พืช/สัตว์/มนุษย์/ไม่มีชีวิต) · ที่อยู่อาศัย +"ใต้ดิน" (ไส้เดือน/มด/หนู)',
            'สถานะสสารคง 3 สถานะจริง (ของแข็ง/เหลว/แก๊ส) — เติมตัวเลือกที่ 4 เป็นตัวลวงจากหัวข้ออื่น ไม่สร้าง "สถานะปลอม" ผิดวิทย์',
            'ทดสอบ headless 180 ข้อ: 4 ปุ่มครบ · คำตอบถูกอยู่ในตัวเลือกเสมอ · ไม่ซ้ำ · 0 error',
        ],
    },
    {
        version: 'v1.47.0 (เกม "จำแนกวิทย์" + "สังคมรอบรู้" — เติมวิชาวิทยาศาสตร์ + สังคมศึกษา)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'เกมใหม่ sci-sort "จำแนกวิทย์" (วิทยาศาสตร์ ป.1–6): ดูสิ่งของ → จัดกลุ่มให้ถูก (สิ่งมีชีวิต/สถานะสสาร/ที่อยู่อาศัย)',
            'เกมใหม่ social-quiz "สังคมรอบรู้" (สังคมศึกษา ป.4–6): จังหวัด→ภาค · เหตุการณ์/บุคคล→ยุคอาณาจักร',
            'ทั้งคู่เป็น Classify Quiz 3 โหมด (แข่งเร็ว · ฝึกหัวข้อ · 🌐 ออนไลน์) reuse เฟรมเวิร์ก kampai-match — ครอบคลุมหลักสูตรเพิ่มเป็น 5 วิชา (ไทย/คณิต/อังกฤษ/วิทย์/สังคม) ถัดไป: ศิลปะ/สุขศึกษา',
        ],
    },
    {
        version: 'v1.46.0 (เกม "แข่งคำศัพท์" — วิชาภาษาอังกฤษ เกมแรกของกลุ่มสาระฯ นี้)',
        date: '',
        badge: 'bg-cyan-600',
        items: [
            'เกมใหม่ vocab-race (Vocabulary Race ป.1–6): ดู emoji + คำไทย → เลือกคำอังกฤษ 8 หมวดตามหลักสูตร (สัตว์/สี/ครอบครัว/อาหาร/ร่างกาย/ตัวเลข/โรงเรียน/ผลไม้)',
            '3 โหมด: แข่งเร็ว (แถบเวลา+ชีวิต+combo) · ฝึกหมวดเจาะจง · 🌐 ออนไลน์แข่งสด 60 วิ — reuse เฟรมเวิร์ก kampai-match ตรง ๆ (พิสูจน์ว่าโครงสร้างกลางใช้ซ้ำข้ามวิชาได้)',
            'อุดช่องว่างหลักสูตร: เดิมมีเกมแค่ ภาษาไทย/คณิต/เทคโนโลยี — ภาษาอังกฤษเป็นวิชาแกนที่ยังไม่มีเกมเลย (ถัดไป: วิทยาศาสตร์/สังคม/ศิลปะ/สุขศึกษา)',
        ],
    },
    {
        version: 'v1.45.1 (จบแมตออนไลน์ — โชว์อันดับผู้ชนะก่อน แล้วค่อยปุ่ม "รับ XP")',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'แก้ลำดับจอจบแมตออนไลน์: เดิม submitScore ยิงทันที → จอ "+XP" ของ wrapper บังจอจัดอันดับ. ตอนนี้โชว์อันดับ/ผู้ชนะก่อน แล้วผู้เล่นกด "รับ XP →" ค่อยขึ้นจอ +XP',
            'กันลืมรับ: ถ้าไม่กดภายใน 20 วิ บันทึก XP อัตโนมัติ — XP ไม่หาย (แก้ที่ kampai-match.js ที่เดียว ทุกเกมที่ใช้เฟรมเวิร์กได้ผลพร้อมกัน)',
            'ยืนยัน: โหมด online ได้ XP = floor(score/10) ขั้นต่ำ 1 (+โบนัสเหรียญ) ต่อคนตามคะแนนตัวเอง รวมเข้ากองเดียวกับโหมดเดี่ยวของเกมนั้น',
        ],
    },
    {
        version: 'v1.45.0 (เฟรมเวิร์กเกมออนไลน์หลายคน kampai-match — โครงสร้างกลางสำหรับเกมอนาคต)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'ยกระบบ lobby/นับถอยหลัง/แถบคะแนนสด/จัดอันดับ ขึ้นเป็นเฟรมเวิร์กกลาง drop-in `public/games/kampai-match.js` — เกมในอนาคตทำ "นักเรียนเล่นด้วยกัน" ได้ด้วยโค้ดไม่กี่บรรทัด',
            'เกมเขียนแค่: KampaiMatch.create({duration,onPlay,onEnd}) + ปุ่ม openMenu() + report(score) ตอนได้คะแนน — ที่เหลือเฟรมเวิร์กจัดการ (สร้าง/เข้าห้อง รหัส 4 หลัก, presence สด, ซิงค์เริ่ม, seeded RNG ให้โจทย์ตรงกัน, submit คะแนน)',
            'Refactor multiply-race มาใช้เฟรมเวิร์ก (โค้ดสั้นลง ~40%) + เพิ่ม starter `_template-online.html` + อัปเดต GAME.md / GAME-PROMPT.md',
        ],
    },
    {
        version: 'v1.44.0 (เกม "แข่งสูตรคูณ" + โหมดออนไลน์เรียลไทม์ คนละเครื่อง)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'เกมใหม่ multiply-race (Quiz Race สูตรคูณ 2–12): โหมดแข่งเร็ว (แถบเวลา+3ชีวิต+combo) + ฝึกแม่เจาะจง + ปก 16:9 — เก็บคะแนน/XP/อันดับผ่าน KAMPAI SDK',
            'โหมดออนไลน์: นักเรียนสร้างห้อง (รหัส 4 หลัก) เล่นคนละเครื่อง แข่งสด 60 วิ — โจทย์เดียวกันทุกเครื่อง (seed จากรหัสห้อง) + เห็นคะแนนคู่แข่งวิ่งสด + จัดอันดับผู้ชนะ',
            'สถาปัตย์ใหม่: KAMPAI.online ใน SDK + PlayGame wrapper รีเลย์ Supabase Realtime (broadcast+presence) ผ่าน postMessage — เกมไม่ต้องมี anon key, ไม่ต้อง migration, เกมอื่นนำไปใช้ซ้ำได้',
        ],
    },
    {
        version: 'v1.43.1 (Pizza เฟส 4/C2 — กระดานอันดับสดหน้าครู · ครบเฟส 4)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'เพิ่มแท็บ "อันดับสด" ใน TeacherGameAnalytics: เรียงตามคะแนนสูงสุดของห้อง อัปเดตอัตโนมัติทุก 8 วิ (React Query refetchInterval) — ฉายหน้าห้องตอนแข่งได้',
            'ไฮไลต์ Top 3 (เหรียญ) + ปุ่มรีเฟรชเอง + empty state — ไม่ต้อง migration/realtime publication (เบา+verify ได้)',
            'ครบเฟส 4 (ครู): C3 รายงานเศษส่วน + C1 ลิงก์มอบหมาย + C2 อันดับสด — และครบทั้ง roadmap Pizza (เฟส 1-4)',
        ],
    },
    {
        version: 'v1.43.0 (Pizza เฟส 4/C1 — ครูตั้งโจทย์ผ่านลิงก์มอบหมาย)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'ครูสร้างลิงก์มอบหมายในหน้าวิเคราะห์เกม: เลือกระดับชั้น + โหมด → คัดลอกลิงก์ /play/pizza-master-chef?grade=&mode= ส่งให้นักเรียน',
            'PlayGame wrapper ส่งต่อ param (grade/mode/practice) จาก URL เข้า iframe เกมอัตโนมัติ',
            'เกม pizza อ่าน param: ตั้งระดับชั้น/โหมดฝึกแบบ session-only (ไม่ทับ pref เด็ก) + ถ้าระบุ mode → เริ่มเกมโหมดนั้นทันที',
            'ทดสอบ headless: grade=lower&mode=compare → auto-start compare+lower, grade=upper&practice=1 → preset ค้างจอเริ่ม, 0 error',
        ],
    },
    {
        version: 'v1.42.9 (Pizza เฟส 4/C3 — รายงานครู "เศษส่วนที่พลาดบ่อย")',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'เพิ่มแท็บ "วิเคราะห์เศษส่วน" ใน TeacherGameAnalytics: รวม miss_log จาก game_sessions.metadata ทั้งห้อง → กราฟแท่ง + ตาราง เศษส่วนที่นักเรียนตอบผิดบ่อย (ลดรูป) + จำนวนนักเรียนที่พลาด',
            'ใช้ data ที่เกมเก็บไว้ตั้งแต่เฟส 1 (miss_log + grade_band) — ครูเห็นจุดที่ควรเน้นสอนต่อชั้นเรียน',
            'ต่อยอดหน้าเดิม (ไม่สร้างใหม่) — build ผ่าน; ข้อมูลปรากฏเมื่อนักเรียนเล่นเวอร์ชันใหม่',
        ],
    },
    {
        version: 'v1.42.8 (Pizza เฟส 3 — เหรียญตราสะสม + Boss order ท้ายเวฟ)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'B1 เหรียญตรา 8 แบบ (BadgeManager + localStorage): เปิดร้านครั้งแรก/คอมโบ5,10/แม่นยำ100%/เสิร์ฟ50,200/ครบ7โหมด/เล่น7วันติด — แถวเหรียญบนจอเริ่ม + แจ้งปลดล็อกตอนจบเกม',
            'B3 Boss order: ขึ้นเวฟใหม่ → ลูกค้าบอส 👹 สั่งตัวส่วนใหญ่สุดของเวฟ (ยากสุด) คะแนน ×5 + เวลา/confetti',
            'ทดสอบ headless: 8 เหรียญ render, recordGame ปลดล็อก [first,combo5,combo10,perfect,served50] ถูก, boss type/slices/emoji ถูก, 0 error',
        ],
    },
    {
        version: 'v1.42.7 (Pizza เฟส 2B — โหมดเทียบเศษส่วน >,<,= ครบเฟส 2)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'A1 โหมดเทียบเศษส่วน (compare): โชว์ 2 ถาดซ้าย-ขวา (ระบายตามเศษส่วน + ป้าย) → กดปุ่ม > / = / < เทียบ — interaction ใหม่ ไม่ใช่เลือก slice',
            'ออกโจทย์ตามระดับชั้น (lower ตัวส่วน≤4) + ~30% เป็นคู่สมมูล (เช่น 2/3=4/6) ฝึกเครื่องหมาย =; เฉลยเมื่อตอบผิด',
            'layout บังคับซ้าย-ขวาเสมอ (ตรงกับปุ่ม), ปิด power-up/wave ในโหมดนี้, รองรับโหมดฝึก',
            'ทดสอบ headless: เทียบถูก/ผิดทำงาน, 2/3=4/6 ตรวจถูก, 0 error + screenshot จอชัด',
        ],
    },
    {
        version: 'v1.42.6 (Pizza เฟส 2A — โหมดสมมูล + รูปเศษส่วน + สรุปการเรียนรู้)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'A3 โหมดเศษส่วนสมมูล: โชว์ตัวลด (เช่น 1/2) แต่หั่นพิซซ่าเป็นตัวเต็ม (4/8) → เด็กต้องเลือกให้สมมูล (base-scaling การันตีลดรูปได้ทุกออเดอร์)',
            'A5 toggle รูปเศษส่วน: วงกลม conic-gradient ระบายตามเศษส่วนเป้าหมายข้างตั๋ว (เชื่อมสัญลักษณ์↔ภาพ) default เปิด',
            'A7 สรุปการเรียนรู้จอจบเกม: "✅ เก่งแล้ว: 1/2 1/4 · 📚 ฝึกเพิ่ม: 5/8 3/8" จาก hitLog/missLog (ลดรูปแสดง)',
            'ทดสอบ headless: equivalent ลดรูปทุกออเดอร์, visual toggle, diagnostic ถูกต้อง, 0 error',
        ],
    },
    {
        version: 'v1.42.5 (Pizza Master Chef เฟส 1 — ระดับชั้น + โหมดฝึก + เก็บ data พลาด)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'A4 เลือกระดับชั้น: ป.1-3 (ตัวส่วน ≤4 ไม่ลดรูป) ↔ ป.4-6 (เต็ม) — ปุ่มบนจอเริ่ม จำใน localStorage (ทดสอบ: lower ออเดอร์ตัวส่วน≤4 ทุกครั้ง)',
            'A6 โหมดฝึก (ไม่จับเวลา): เวลาแช่แข็ง timer โชว์ "∞" ตอบผิดไม่หักเวลา ไม่บันทึกคะแนน/leaderboard — เลื่อนเวฟตามจำนวนที่ทำถูก',
            'E1 เก็บ data พลาด: missLog (พลาดเศษส่วนไหนบ้าง) + grade_band ส่งใน metadata ของ gameEnd → ป้อนรายงานครู/diagnostic (เฟสถัดไป)',
            'D1 มือถือ: คอนโทรลใหม่พอดีจอ 390px ปุ่ม ≥44px (ทดสอบ headless จริง)',
        ],
    },
    {
        version: 'v1.42.4 (Pizza Master Chef — เอาเลขนับกลางถาดออก + เฉลยช่องถูกตอนผิด)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'เอาตัวเลข "เลือกไปแล้ว x/y" กลางถาดพิซซ่าออก (มันนับให้เด็กเสร็จ → เกมง่ายเกินไป) — เด็กต้องนับช่องเองจากการมอง = ฝึกเศษส่วนจริง',
            'ระบบใหม่: ตอบผิด → ไฮไลต์ช่องที่ถูก "สีเขียว" ชั่วคราว (2.2 วิ) + ข้อความอธิบาย → เรียนรู้จากที่พลาด เหมาะเด็กประถม (เลือกตามที่ผู้ใช้กำหนด)',
            'GAME-PROMPT.md: เพิ่มหลักออกแบบ — อย่าโชว์คำตอบ/นับอัตโนมัติจนง่ายไป ให้เด็กคิดเองแล้วเฉลยตอนผิด (กันออกแบบเกมง่ายไปในอนาคต)',
        ],
    },
    {
        version: 'v1.42.3 (ตรวจสุขภาพเกมทั้งระบบ + verify:game Check 8 กันบั๊กซ้ำ)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'ตรวจ 12 เกม active (headless render/style smoke): ไม่มีจอเปล่า, Tailwind ขึ้นครบ, 0 console error — ระบบสุขภาพดี (detective คือตัวเดียวที่เคยพังและแก้แล้ว)',
            'verify:game Check 8 (ใหม่): จับไอคอน/ตัวแปรชื่อชน JS global (Map/Image/Set/Promise/Text/History...) ที่ทำ Tailwind Play CDN ล่ม → fail ก่อน commit (negative test จับ Map+Image ได้)',
            'GAME-PROMPT.md: เพิ่มข้อห้ามตั้งชื่อทับ global + ย้ำ responsive มือถือ (~360px ไม่ล้น, ปุ่ม ≥44px, ไม่ต้องเลื่อนหาปุ่ม) + ทดสอบ browser จริง',
            '_template-react.html: คอมเมนต์เตือน global-shadow ที่ SECTION B + GAME.md อัปเดตเป็น 8 checks',
        ],
    },
    {
        version: 'v1.42.2 (เล่นเกมเต็มจอ — ปุ่ม Fullscreen + ขยายเต็มพื้นที่ ทุกเกม)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'PlayGame wrapper: ตอนเล่น หน้าเป็น flex เต็ม viewport (h-100dvh) → iframe เต็มความกว้าง + สูงเท่าที่เหลือจาก header (เดิม max-w-5xl + h-80vh ทำให้ต้องสกอลหน้า/หาปุ่ม)',
            'เพิ่มปุ่ม "เต็มจอ" (Fullscreen API — iframe มี allow=fullscreen อยู่แล้ว) ข้างปุ่มเมนู → ขยายเต็มหน้าจอจริง ซ่อน header+แถบเบราว์เซอร์, กด ESC/ปุ่มย่อกลับ',
            'มีผลกับทุกเกม (อยู่ที่ wrapper) — build ผ่าน',
        ],
    },
    {
        version: 'v1.42.1 (เกม "นักสืบโจทย์ปัญหา" — port React ดิบ → เล่นได้ + เก็บคะแนน)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'mathdetective.html เดิมเป็น React/TSX ดิบ (import lucide-react) รันใน iframe ไม่ได้ → จอเปล่า เล่นไม่ได้',
            'Port เป็น single-file Babel (React 18 UMD + _mkIcon shim) → public/games/math/detective.html, render Check 7 ผ่าน (DOM 7367 ตัวอักษร)',
            'ฝัง KAMPAI SDK: submitScore 4 จุดจบเกม (ด่านสำเร็จ/ล้มเหลว, บอสชนะ/หมดเวลา) + การ์ดสถิติฉัน + ตารางอันดับนักเรียนในจอแผนที่ + ปุ่มกลับหน้าหลัก',
            'Migration 108: ย้าย Storage → git (repoint external_url → /games/math/detective.html), verify:game 7/7',
            'Fix จอเบี้ยว: ไอคอน lucide ชื่อ Map (const Map=...) ทับ global Map → Tailwind Play CDN พัง (i.set is not a function) ไม่มี CSS เลย — rename เป็น MapIcon (ยืนยันด้วย headless Chrome screenshot)',
        ],
    },
    {
        version: 'v1.42.0 (ข่าวอัตโนมัติจาก Facebook — sync โพสต์เพจ → หน้าข่าว)',
        date: '',
        badge: 'bg-[#1877F2]',
        items: [
            'Edge function facebook-fetch: เมื่อเปิด toggle "แปลงโพสต์เป็นข่าวอัตโนมัติ" → แปลงโพสต์ใหม่จากเพจเป็น row ในตาราง news (published ทันที, หมวด "ข่าวจาก Facebook") โผล่หน้า /news เอง',
            'รูปปกถูกดาวน์โหลดจาก Facebook CDN แล้ว re-host ใน bucket school-images/facebook/ (กัน URL หมดอายุ) + แนบลิงก์ "ดูบน Facebook" ใน external_links',
            'Idempotency ผ่าน facebook_posts.news_synced — ลบข่าวที่ไม่ต้องการได้ ระบบจะไม่สร้างซ้ำ; กันโพสต์ซ้ำด้วย unique index news.source_fb_post_id',
            'อัตโนมัติจริง: Vercel Cron /api/sync-facebook (รายวัน) เรียก edge function ผ่าน x-cron-secret โดยไม่ต้องรอแอดมินเปิดเว็บ (เดิม stale-while-revalidate เท่านั้น)',
            'Migration 107 + toggle ใน หน้าแอดมิน → ฟีดข่าว Facebook; ต้องตั้ง Long-Lived Page Access Token + secret CRON_SECRET (Supabase + Vercel) ก่อนใช้งาน',
        ],
    },
    {
        version: 'v1.41.4 (เทมเพลตเกม + AI Prompt — blueprint โครงสร้างหน้าจอ + การ์ดสถิติฉัน)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'GAME-PROMPT.md (ปุ่ม "คัดลอก Prompt" + "ดู Prompt"): เพิ่ม section "โครงสร้างหน้าจอมาตรฐาน (ต้องมีครบ)" — จอเริ่ม (การ์ดสถิติฉัน + ตารางอันดับ, ห้ามช่องกรอกชื่อ) / HUD / จอจบ (อันดับ + เล่นใหม่ + goHome) / มือถือ + เพิ่ม playsCount ใน k.stats',
            'เทมเพลต vanilla (_template-full.html) + React (_template-react.html): เพิ่มการ์ด "สถิติฉัน" (คะแนนสูงสุด + จำนวนครั้งที่เล่น จาก KAMPAI.stats) ในจอ title — ซ่อนเองถ้าไม่มีข้อมูล (เปิดทดสอบเดี่ยว)',
            'ทั้ง 2 เทมเพลต render Check 7 ผ่าน (การ์ดสถิติ + อันดับ render กับ mock init); เกมใหม่/สั่ง AI สร้างจะได้โครงสร้างมาตรฐานตั้งแต่แรก',
        ],
    },
    {
        version: 'v1.41.3 (เกม — ตารางอันดับในจอแรกให้เหมือนกันทุกเกม)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'public/games/kampai-leaderboard.js (ใหม่) — drop-in widget: ใส่ <script src> + <div data-kampai-lb> ก็โชว์ตารางอันดับในจอ title ได้ทันที (อ่านจาก init ที่ wrapper ส่ง, ไม่ฝัง anon key, ไม่มีข้อมูล→ซ่อนเอง)',
            'เพิ่ม/แก้ตารางอันดับในจอแรกของเกมที่ยังขาด: wizard-thai + kingdom (React panel), 24 + attack-on-noun (drop-in), Pizza (เดิมซ่อนตอน embed → โชว์ของจริงจาก init)',
            'มือปราบคำผิด (spelling): ย้าย Storage → git (/games/thai/spelling.html, migration 106) + เพิ่ม KAMPAI integration ที่ขาดทั้งหมด (init/sendGameEnd/navigateBack — เดิมไม่เก็บคะแนนเลย) + ตารางอันดับ',
            'ทุกเกม verify:game ผ่าน (เกม SDK/React ผ่าน render Check 7, เกม vanilla ผ่าน Check 1-6 + widget ตรวจ jsdom แยก)',
        ],
    },
    {
        version: 'v1.41.2 (เกม math-han — เลิกพิมพ์ชื่อเอง, ใช้ชื่อจริง + โชว์อันดับ/สถิติ)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'เอาช่องกรอกชื่อหน้าเมนูออก — เกียรติบัตร + หน้า Game Over ใช้ชื่อจริงจากระบบ (student.displayName) แทนชื่อที่พิมพ์เอง (fallback "นักเรียน" ตอนเล่นนอกระบบ)',
            'หน้าเมนูโชว์ "สถิติฉัน" (คะแนนสูงสุด + จำนวนครั้งที่เล่น) + ตารางอันดับ Top 10 (เหรียญ/avatar/ชื่อ/ชั้น/คะแนน, ไฮไลต์แถวตัวเอง) — ดึงจาก init payload ที่ PlayGame ส่งให้อยู่แล้ว (stats/leaderboard)',
            'อ่าน init เต็ม (student/stats/leaderboard) + listener กัน race ตอน init มาหลัง mount · คะแนนยังบันทึกผ่าน sendGameEnd เหมือนเดิม · verify:game 7/7',
        ],
    },
    {
        version: 'v1.41.1 (Educational Hub — รวมแท็บ + ครูอัปเกมเอง + UX อัปโหลด)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'รวมแท็บ "ครูทั้งหมด" + "รายการทั้งหมด" → แท็บ "รายการทั้งหมด" เดียว: ลิสต์ทุก item + filter (ครู/หมวด/ประเภท/สถานะ) + CRUD inline (แก้/ลบ/toggle เผยแพร่) — RLS คุมสิทธิ์ (admin เห็นทั้งหมด, ครูแก้เฉพาะของตัว) · แท็บ "ครู" เหลือ toggle เปิด/ปิดแสดงในคลัง + แก้โปรไฟล์',
            'Migration 105: storage bucket edu-hub-games จาก admin-only → teacher-or-admin (public.is_teacher()) — "ใครอัปเกมก็มีสิทธิ์แก้" (table RLS owner-or-admin อยู่แล้ว ไม่แตะ)',
            'อัปโหลดเกม UX: auto-slug จากชื่อ (ascii kebab, ไทยล้วน→fallback ts, แก้เองได้) · เช็ก KAMPAI SDK ก่อนบันทึก (เจอ submitScore→เขียว+auto game_slug/tracked, ไม่เจอ→เตือน "ไม่เก็บคะแนน") · owner เริ่มต้น=ตัวเอง (ครูล็อก, admin เลือกได้) · ปุ่ม "เล่นทดสอบ" Blob preview ในจอ (ทั้ง create + replace v.2)',
        ],
    },
    {
        version: 'v1.41.0 (KAMPAI Game SDK — เชื่อมเกมเข้าระบบง่ายสุด)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'public/games/kampai-sdk.js (window.KAMPAI) — single source ของ integration: setSlug/onReady/submitScore/goHome + student/stats/leaderboard; เกมโหลด <script src> ไฟล์เดียว แก้ SDK ทีเดียวทุกเกมได้ตาม',
            'PlayGame init ส่ง student + stats + leaderboard เข้าเกม (additive — เกมเก่าไม่กระทบ) → เกมโชว์ชื่อผู้เล่น + 5 อันดับในจอได้โดยไม่ยิง Supabase เอง (เลิกฝัง anon key)',
            'มือถือ: KAMPAI.controls.mount({dpad,buttons}) วาด D-pad+ปุ่ม action บน touch + sync คีย์บอร์ด → อ่าน KAMPAI.input ที่เดียว',
            'public/GAME-PROMPT.md + ปุ่ม "ดาวน์โหลดเทมเพลต" + "คัดลอก Prompt สำหรับ AI" ใน admin (GamesTab) — สั่ง ChatGPT/Gemini/Claude สร้างเกมแล้วเชื่อมระบบได้ทันที',
            'อัปเกรด _template-full.html (vanilla) + _template-react.html ใช้ SDK + leaderboard ในเกม + D-pad · verify:game รองรับ SDK (Check 2-5) + Check 7 post mock init + เกม vanilla',
        ],
    },
    {
        version: 'v1.40.6 (verify:game render smoke-test — กันเกมจอดำ)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'บทเรียน wizard-thai: verify:game เดิมเป็น static regex ล้วน — ผ่าน 6/6 ทั้งที่เกมจอดำ (ไม่เคย render จริง)',
            'เพิ่ม Check 7 ใน scripts/verify-game.mjs: render เกมจริงใน jsdom + React UMD → จับ runtime crash / root ว่าง (undefined component, compile error)',
            'devDeps: jsdom + @babel/standalone · cache CDN ที่ node_modules/.cache/game-verify · offline → WARN skip (ไม่ fail)',
            'public/games/_template-react.html ใหม่ — base เกม React+Babel ที่ lucide shim ถูกต้อง (อ่าน node[2]) สำหรับ port เกม React component',
            'GAME.md + CLAUDE.md: section เกม React + lucide IconNode = [tag,attrs,children] + ⚠️ verify ต้อง 7/7 + browser test',
        ],
    },
    {
        version: 'v1.40.5 (เกม wizard-thai — port เข้า /play)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'เกม "ศึกจอมเวทแห่งภาษา" (/play/wizard-thai) เล่นไม่ได้ — ไฟล์ที่อัปโหลดเป็น React/TSX ดิบ (import + lucide-react) รันใน iframe ไม่ได้',
            'Port เป็น single-file HTML แบบ mth.html (React18+Babel CDN) + lucide UMD shim (33 ไอคอน) + ฝัง kampai EMBED block (GAME_SLUG, sendGameEnd ตอนแพ้/ชนะ, navigateBack)',
            'Fix bug ที่ทำให้เกมพัง: handleNextStage ถูกเรียกแต่ไม่เคย define (crash ตอนผ่านด่าน) + proceedToArena ด่านสุดท้าย index เกิน → เพิ่มเงื่อนไขจบเกมชนะ',
            'Migration 104: ย้าย external_url จาก Supabase Storage → /games/thai/wizard-thai.html (version-controlled, verify:game 6/6)',
            'เพิ่มปุ่ม "กลับหน้าหลัก" (navigateBack) ในจอแพ้/ชนะ — ไม่ค้างใน iframe',
        ],
    },
    {
        version: 'v1.40.4 (สแกน QR + ระบบอัปเดต PWA)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'แก้ "ไม่สามารถเปิดกล้องได้" จริง ๆ คือ PWA บนมือถือจำ cache โค้ดเก่าค้าง (โค้ดสแกนเวอร์ชันใหม่ขึ้น production แล้ว แต่เครื่องไม่โหลด)',
            'เพิ่ม PWAUpdatePrompt: registerType=prompt + sw.ts message-driven skipWaiting → มีเวอร์ชันใหม่ขึ้นแถบ "อัปเดต" แตะแล้วรีโหลด (deploy ใหม่ถึงมือถืออัตโนมัติ ไม่ต้อง reset_sw)',
            'อัปเกรดกล้อง: helper กลาง src/lib/qrCamera.ts — startRearScanner ลองกล้องหลังก่อน ถ้า facingMode ล้มเหลว fallback ไป getCameras() เลือก deviceId',
            'รวมโค้ดซ้ำ: describeCameraError + start logic เข้า qrCamera.ts (StudentQRScanner + ClaimQRScanner ใช้ร่วม) + ลบ orphan QRScannerDialog.tsx',
            'Recovery ทันที (เครื่องที่ค้างอยู่ก่อน): เปิด ?reset_sw=1 1 ครั้งเพื่อรับโค้ดที่มีแถบอัปเดต',
        ],
    },
    {
        version: 'v1.40.3 (ธนาคารพอเพียง — ปุ่มเลือกจำนวนเงินด่วน)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'เพิ่มปุ่มเลือกด่วน 5/10/20/50/100 บาท ใต้ช่องจำนวนเงิน — กดแทนค่า (set) ลดเวลากรอกช่วงนักเรียนต่อแถว',
            'ใส่ทั้ง 2 ฟอร์ม: บันทึกธุรกรรมหลัก (SavingsBankManagement) + หน้าสแกน QR (ScanRecorder)',
            'ปุ่มที่ตรงกับค่าปัจจุบัน highlight สีทอง · พิมพ์เองได้ตามปกติ · ค่าเป็นจำนวนเต็มเข้ากับ whole-baht constraint (v1.40.2)',
        ],
    },
    {
        version: 'v1.40.2 (Fix — ธนาคารพอเพียง ฝากเป็นจำนวนเต็มบาท)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'แก้บั๊ก mouse-wheel footgun: <input type="number" step="0.01"> ถูก scroll ลดค่าทีละ 0.01 เงียบ ๆ (เคสจริง ฝาก 20 → ลงเป็น 19.98)',
            'ฟอร์มฝาก/ถอน (SavingsBankManagement + ScanRecorder): step="1" + inputMode="numeric" + parseInt + Number.isInteger + onWheel blur — รับจำนวนเต็มเท่านั้น',
            'Migration 103: CHECK (amount = trunc(amount)) เป็น defense-in-depth ที่ DB (คง column DECIMAL(10,2) เดิม)',
            'แก้ข้อมูล production: ด.ญ.กมลชนก อุ้ยอั้ง — รวม row 19.98 + row patch 0.02 เป็น deposit 20.00 รายการเดียว',
        ],
    },
    {
        version: 'v1.40.1 (Admin — เมนูสายตรง Facebook Feed)',
        date: '',
        badge: 'bg-[#1877F2]',
        items: [
            'เพิ่มเมนู Sidebar "ฟีดข่าว Facebook" ใต้หมวด "เว็บไซต์" (next to Hero Slides) → /admin/dashboard/facebook-feed',
            'หน้าใหม่ FacebookFeedManager.tsx — header + collapsible help (วิธีหา Page ID + วิธีสร้าง Long-Lived Token + การแก้ Token หมดอายุ) + FacebookFeedSettingsCard (reuse)',
            'ย้ายฟอร์มออกจาก Settings → Homepage Content (single source of truth) — Quicklinks ตามมาด้วย OBEC links โดยตรง',
            'เพิ่ม Cmd+K entry "ฟีดข่าว Facebook — ตั้งค่า" (keywords: facebook, feed, page, token, social, fb)',
            'อัปเดต BlockPalette hint: ตั้งค่าที่เมนู "ฟีดข่าว Facebook" (เดิมชี้ไปที่เนื้อหาหน้าแรก)',
            'PermissionGuard menuId="facebook-feed" — admin only (defense-in-depth + RLS layer)',
        ],
    },
    {
        version: 'v1.40.0 (Homepage — ฟีดข่าว Facebook)',
        date: '',
        badge: 'bg-[#1877F2]',
        items: [
            'Widget ใหม่ "ฟีดข่าว Facebook" ใต้ส่วนข่าวสารบนหน้าแรก — ดึงโพสต์ล่าสุดจาก Facebook Page ผ่าน Graph API',
            'Edge function `facebook-fetch` — โทร Graph API + cache โพสต์ + จัดการ token_expired/error status',
            'Migration 102: `facebook_feed_config` (admin-only RLS, token เก็บลึก) + `facebook_posts` (public read, service-role write)',
            'RPC `get_facebook_feed_meta` — เปิด non-secret config ให้หน้าแรกอ่านโดยไม่หลุด token',
            'Admin form ใน Settings → Homepage Content: ตั้ง Page ID, Token (masked), จำนวนโพสต์, refresh interval, ปุ่ม "รีเฟรชเดี๋ยวนี้"',
            'PageBuilder รองรับ block `facebook_feed` (BlockPalette + HomepagePreview)',
            'Stale-while-revalidate — หน้าโหลด cache ทันที + ยิง refresh background ถ้าเกิน refresh_interval',
        ],
    },
    {
        version: 'v1.39.6 (EducationalHubTeacher — ลบ Hero Bar Chart)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'ลบ bar chart ใน hero ออก — ครูส่วนใหญ่มี content ไม่ครบทุกหมวด ทำให้ chart โล่ง ดูแปลก',
            'คืน info เต็มความกว้าง (ลบ max-w-sm) — hero เรียบ ไม่มีพื้นที่ว่างกลาง',
            'ลบ Recharts imports + chartData useMemo ออก — bundle เล็กลงเล็กน้อย',
            'รักษา Rule 14.11 wrapper (max-w-7xl mx-auto) จาก v1.39.5 ไว้',
        ],
    },
    {
        version: 'v1.39.5 (EducationalHubTeacher — Rule 14.11 fix)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'หน้า /h/:identifier: ทำตาม DESIGN.md Rule 14.11 — wrap content ใน max-w-7xl mx-auto',
            'ลบ container mx-auto max-w-6xl ออกจาก hero + category sections (ละเมิด rule)',
            'CategoryChipStrip: ลบ -mx-4 hack + ลบ container mx-auto max-w-6xl inner',
            'Bar chart กลับมาใช้ ResponsiveContainer ได้ตามปกติ — root cause fix',
            'ขอบเนื้อหาตรงแนวเดียวกับ SiteHeader ที่ทุก viewport — ไม่ล้นซ้าย/ขวา',
        ],
    },
    {
        version: 'v1.39.4 (EducationalHubTeacher — Hero Bar Chart)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'หน้า /h/:identifier: เพิ่ม horizontal bar chart แสดง content breakdown แต่ละหมวดในพื้นที่ด้านขวาของ hero',
            'ใช้ข้อมูล counts_by_category + categories ที่มีอยู่แล้ว — ไม่มี API call ใหม่',
            'Chart ซ่อนบน mobile (hidden sm:flex) — แสดงเฉพาะ desktop/tablet',
            'รองรับ banner variant (ครูที่มีรูป background) — ปรับสี label/tick อัตโนมัติ',
        ],
    },
    {
        version: 'v1.39.3 (EducationalHubTeacher — Compact Hero)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'หน้า /h/:identifier: hero section ลดพื้นที่แนวตั้ง ~60% — py-3 sm:py-5 (จาก py-10 sm:py-14)',
            'Avatar: 48px (จาก 80px), layout เป็น flex-row ตลอด (ไม่ stack บนมือถือ)',
            'ชื่อครู: text-base sm:text-lg (จาก text-2xl sm:text-3xl), bio ซ่อนบนมือถือ',
            'ใช้กับทุกครู /h/:identifier อัตโนมัติ — content โหลดทันทีโดยไม่ต้องเลื่อน',
        ],
    },
    {
        version: 'v1.39.2 (RewardCard — Mobile teacher photo fix)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'RewardCard: teacher photo capsule เล็กลงบนมือถือ (w-9 h-9 + container w-[50px]) — ไม่บังภาพสินค้า',
            'Background โปร่งใส 35% บน mobile (bg-white/35) เทียบกับ 95% บน desktop — เห็นสินค้าชัดขึ้น',
            'ซ่อนชื่อครู/รางวัลกลางบน mobile (hidden sm:block) — ลด visual noise',
            'Desktop (sm+): ทุกอย่างเหมือนเดิม — ไม่กระทบ UX desktop',
        ],
    },
    {
        version: 'v1.39.1 (GamesTab — Developer Cheatsheet card)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'เพิ่มกล่อง "💡 คู่มือคำสั่งสำหรับ AI / นักพัฒนา" ด้านบนสุดของ GamesTab',
            'แสดง 3 คำสั่งหลัก: pnpm verify:game / /integrate-game / cp _template-full.html — กด copy ได้',
            'Integration Checklist 5 ข้อ + ลิงก์ไปยัง GAME.md',
            'Collapsible card — เปิดปิดได้ ไม่เกะกะตอนใช้งานปกติ',
        ],
    },
    {
        version: 'v1.39.0 (GAME.md rewrite + Automation System)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'GAME.md เขียนใหม่ AI-friendly (~250 บรรทัด จาก 460+242) — รวม GAME-TEMPLATE.md เข้าไฟล์เดียว',
            'สร้าง public/games/_template-full.html — template ใหม่ที่มี kampai + Supabase leaderboard ครบ',
            'สร้าง scripts/verify-game.mjs + `pnpm verify:game <file>` — ตรวจ 6 จุด integration อัตโนมัติ',
            'สร้าง /integrate-game slash command (Claude Code) — AI auto-integrate ตาม checklist',
            'เพิ่ม anti-pattern warnings: Firebase SDK, input ชื่อผู้เล่น, window.location.href ตรงๆ',
            'ลด integrate time จาก ~30 นาที → ~5 นาที',
        ],
    },
    {
        version: 'v1.38.8 (PlayGame — Fix session persistence ด้วย localStorage)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'เปลี่ยน sessionStorage → localStorage — session คงอยู่แม้ปิด tab / ปิด browser',
            '"กลับหน้าหลัก" ไม่ล้าง session อีกต่อไป — เปิดเกมถัดไปก็ยังไม่ต้องกรอกรหัส',
            'ล้าง session ได้ทางเดียว: กดปุ่ม "เปลี่ยนผู้เล่น" เท่านั้น',
        ],
    },
    {
        version: 'v1.38.7 (PlayGame — Exit Menu 4 ตัวเลือก + Auto-login)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'Exit Menu อัปเกรดเป็น 4 ตัวเลือก: เล่นซ้ำ / เลือกเกมอื่น / เปลี่ยนผู้เล่น / กลับหน้าหลัก',
            'Auto-login: บันทึกรหัสนักเรียนใน sessionStorage — เปลี่ยนเกมแล้วไม่ต้องกรอกรหัสใหม่',
            '"เลือกเกมอื่น" คง session ไว้ → เปิดเกมถัดไป auto-login ทันที',
            '"เปลี่ยนผู้เล่น" / "กลับหน้าหลัก" ลบ session → ต้องกรอกรหัสใหม่',
            'handleLookup รับ overrideCode ได้ เพื่อรองรับ auto-login จาก sessionStorage',
        ],
    },
    {
        version: 'v1.38.6 (PlayGame — Floating Exit Menu ระหว่างเล่นเกม)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'เพิ่มปุ่ม "☰ เมนู" floating มุมบนขวาของ game container ปรากฏตลอดระหว่าง phase=playing',
            'กดปุ่ม → AlertDialog "ออกจากเกม?" ถามยืนยัน',
            'กด "เล่นต่อ" → ปิด dialog เล่นต่อได้ปกติ / กด "ออกจากเกม" → navigate /h/nattapong',
            'ทำงานกับทุกเกมโดยไม่ต้องแก้ไฟล์ HTML เกมใดเลย',
        ],
    },
    {
        version: 'v1.38.5 (Word-Shield — Supabase leaderboard พร้อมรูปนักเรียน)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'ลบ input ชื่อผู้เล่น (Player Name) ออกจาก start screen',
            'เพิ่ม Supabase leaderboard top-5 พร้อมรูป avatar นักเรียน บน start screen',
            'เพิ่ม leaderboard ใน gameover screen — re-fetch หลังเล่นจบ',
            'startGame() ใช้ DISPLAY_NAME_INIT จาก kampai init message แทน input',
            'CSS: .leaderboard-box, .lb-avatar, .lb-entry-* สไตล์ neobrutalist ตามธีมเกม',
        ],
    },
    {
        version: 'v1.38.4 (Word-Shield — kampai postMessage + score tracking)',
        date: '',
        badge: 'bg-green-600',
        items: [
            'เพิ่ม kampai postMessage integration ใน word-shield.html (เกมพิมพ์คำสกัดศัตรู)',
            'IS_EMBED detection + รับ STUDENT_CODE / DISPLAY_NAME_INIT จาก init message',
            'sendGameEnd() ส่งคะแนนพร้อม metadata: wordsTyped, wave, wpm',
            'navigateBack() ใน restart-btn เมื่อ IS_EMBED → ส่ง navigate ไป /h/nattapong',
            'comment out saveScore() (Firebase) — ใช้ kampai แทน',
            'สร้าง migration 099_seed_word_shield_game.sql — game_slug=word-shield, tracked_game=true',
        ],
    },
    {
        version: 'v1.38.3 (EduHubItemCard — leaderboard strip)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'เพิ่ม leaderboard strip ในการ์ดเกม (tracked_game=true) — แสดง top-5 อันดับนักเรียน',
            'แต่ละช่อง: rank badge + PersonAvatar (xs) + คะแนน personal_best',
            'useQuery staleTime 5 นาที ป้องกัน RPC ซ้ำเมื่อการ์ดเยอะ',
            'ถ้าเกมยังไม่มีคนเล่น → ไม่แสดง strip (ความสูงการ์ดไม่เปลี่ยน)',
            'compact view: ไม่ fetch และไม่แสดง strip',
        ],
    },
    {
        version: 'v1.38.2 (Math Han — postMessage + score tracking)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'เพิ่ม kampai postMessage integration ใน mth.html (เกมหารยาว Math Journey)',
            'IS_EMBED detection + รับ STUDENT_CODE / DISPLAY_NAME จาก init message',
            'ส่ง gameEnd เมื่อผ่านสอบ (test pass): score = (ด่าน+1)×10 + HP×2',
            'ส่ง gameEnd เมื่อ HP หมด (gameover): score = ด่านที่ผ่าน × 10',
            'ส่ง gameEnd เมื่อจบโหมดสอน (tutorial): score = 50 (participation)',
            'ปุ่ม Home ใน gameplay/gameover/certificate → navigateBack() เมื่อ embed',
            'เปลี่ยน external_url ใน DB จาก Storage URL → /games/math/mth.html (git path)',
        ],
    },
    {
        version: 'v1.38.1 (GamesTab — จัดการเกมทั้งหมด Storage + Git)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'GamesTab query: ขยายจาก Storage-only → Storage + Git legacy games (17 ตัว ใน /games/...)',
            'เพิ่ม badge "ประเภท" ในตาราง — Storage (เขียว) vs Git (เทา)',
            'ปุ่ม "อัพเดท v.2" แสดงเฉพาะ Storage games เท่านั้น',
            'ปุ่ม "ตั้งค่า" (Settings) สำหรับทุกเกม → GameSettingsDialog แก้ game_slug / tracked_game / is_published',
            'ลบ Git game: ลบแค่ DB record พร้อมแจ้ง dialog ว่าไฟล์ยังอยู่ใน git',
            'ลบ Storage game: ลบ DB record + ไฟล์จาก Storage (เดิม)',
            'แสดง game_slug ใต้ชื่อเกมในตาราง (ถ้ามี)',
        ],
    },
    {
        version: 'v1.38.0 (Game Management — ลบเกม + รีเซทคะแนนนักเรียน)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            'GamesTab: ปุ่ม "ลบเกม" — ลบ DB record + ไฟล์ HTML จาก Storage พร้อม ConfirmDialog',
            'GamesTab: ปุ่ม "รีเซทคะแนน" (เฉพาะเกมที่มี game_slug) — ลบ sessions + achievements ของทุกนักเรียนสำหรับเกมนั้น',
            'GamePlayDashboard: game selector dropdown — เลือกดู leaderboard ของเกมใดก็ได้ (ไม่ล็อค pizza)',
            'GamePlayDashboard: ปุ่มรีเซทคะแนนต่อนักเรียน (icon RotateCcw) ใน leaderboard row',
            'Migration 097: RPC admin_reset_game_sessions(p_game_slug, p_student_id?) — ลบ sessions + achievements แบบ atomic ผ่าน SECURITY DEFINER',
            'Math Jumper bugfixes: star flicker, splice-in-forEach, bgObjects accumulation',
            'Math Jumper gravity -30%: very_easy 0.14 / easy 0.28 / hard 0.525',
        ],
    },
    {
        version: 'v1.37.4 (Stock-in-RPC — แก้บัค stock ไม่ตัด + เลิกพึ่ง trigger + admin reset UI)',
        date: '',
        badge: 'bg-rose-600',
        items: [
            '🐛 Critical bug: v1.37.3 พึ่ง trigger trg_reward_claim_status_change เพื่อหัก stock. ใน prod ตรวจพบ trigger หายเงียบๆ (function อยู่ครบ migration 081 รันแล้ว แต่ pg_trigger ว่าง) → claim หลายร้อย rows insert โดย stock ไม่ถูกหัก → drift "ลูกบอล" stock=6 vs claimed=7',
            'Architecture fix (migration 100): ย้าย stock mutation ทั้งหมดเข้า RPC ไม่พึ่ง trigger',
            'claim_reward RPC: เพิ่ม UPDATE rewards SET stock = stock - p_quantity inline หลัง INSERT — atomic ใน TX เดียว',
            'approve_reward_claim RPC ใหม่: ไม่กระทบ stock (pending→approved ไม่ต้องเปลี่ยน). idempotent. RPC อ่าน reviewer + approver จาก auth.uid() + user_roles เอง — ไม่ต้องส่ง params จาก client',
            'reject_reward_claim RPC ใหม่: คืน stock +qty เฉพาะถ้า OLD status เป็น active. Idempotent กัน double-restore (ถ้า reject ซ้ำจะ no-op)',
            'admin_set_reward_stock RPC ใหม่: SECURITY DEFINER + is_admin() guard — admin เซ็ต stock ตรงๆ สำหรับ reconcile drift',
            'DROP TRIGGER trg_reward_claim_status_change — ไม่ใช้แล้ว. Function handle_reward_claim_status_change() คงไว้ + COMMENT DEPRECATED (ใช้ escape hatch รอ rollback)',
            '🛠️ Admin UI: หน้า Rewards Management — คลิก stock badge ของรางวัล → popover พิมพ์ค่าใหม่ → setStock RPC. ปุ่ม "ตั้งเป็นไม่จำกัด" เซ็ต stock=NULL (admin RLS อนุญาต)',
            'Service refactor: approve(claimId) / reject(claimId, reason) — ลบ args reviewedBy/staffId/administratorId. setStock(rewardId, n) เพิ่มใน rewardsService',
            'Call sites: ClaimsApproval.tsx + ClaimQRScanner.tsx ตัด args เก่าออก — ไม่กระทบฟังก์ชันเดิม',
            'DESIGN.md Rule 14.42: architecture matrix + ห้าม update reward_claims.status ตรงๆ + Admin reconcile workflow',
        ],
    },
    {
        version: 'v1.37.3 (Reward Claim Quantity — แลกหลายชิ้นต่อครั้ง + รายการที่แลกได้เลยจากหน้าเช็คแต้ม)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '🎁 Feature: หน้า /waste-bank/rewards (หน้าบ้านนักเรียน) — เลือกจำนวนชิ้นที่จะแลกได้ผ่าน +/− stepper + ช่อง number input. แสดง total breakdown ใหญ่ + แต้มคงเหลือหลังหัก realtime',
            'Schema (migration 099): reward_claims เพิ่ม column quantity INT NOT NULL DEFAULT 1 CHECK > 0. claim_reward RPC signature ใหม่ (p_code, p_reward_id, p_quantity DEFAULT 1) — บันทึก row เดียวต่อการแลกพร้อม points_used = points_cost × quantity',
            'Stock trigger handle_reward_claim_status_change อัปเดต: ใช้ NEW/OLD.quantity แทน ±1. status active→rejected คืน stock +qty, rejected→active หัก −qty, DELETE คืน +qty',
            'maxQuantity clamp: min(floor(available_points/points_cost), stock). user ใส่เกิน max → auto-clamp. ปุ่ม + disabled เมื่อถึง max — กัน RPC error ก่อนถึง server',
            '🔍 UX: BalanceCheckDialog — หลังกรอกรหัสตรวจแต้มสำเร็จ แสดง mini-grid "🎁 รางวัลที่คุณแลกได้เลย" (filter เฉพาะที่ points_cost ≤ available_points + stock พอ + sort ราคาน้อยก่อน). คลิก "แลกเลย" → balance dialog ปิด + claim dialog เปิดทันที พร้อมข้อมูลนักเรียน prefilled (ไม่ต้อง lookup ซ้ำ)',
            'RewardClaimDialog props ใหม่ initialCode + initialStudent — skip lookup ทันทีที่มี → ลด round-trip RPC',
            'get_student_history RPC: คืน quantity เพิ่ม ใช้ตอนแสดงประวัติ "ครั้งนั้นแลกกี่ชิ้น" ในอนาคต',
            'Backward compat: ทุก claim เก่ามี quantity=1 (DEFAULT) ไม่ต้อง backfill. RPC signature ใหม่ใช้ DEFAULT 1 → caller เดิม claim_reward(code, reward_id) ยังเรียกได้ผ่าน positional/named args',
            'DESIGN.md Rule 14.41: source-of-truth = RPC, ห้าม insert ตรง, stock trigger logic, max quantity formula',
        ],
    },
    {
        version: 'v1.37.2 (Shared Quick Menu — แอดมินปักหมุดเมนูเดียว ครูทุกคนเห็นเหมือนกัน)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            '🐛 Bug fix: ครูเห็นเมนูลัดไม่ครบกับที่แอดมินปัก — ส่วนใหญ่เห็นแค่ 4 เมนู default. Root cause: migration 025 ตั้ง RLS เป็น auth.uid() = user_id → quickMenuService.getAdminQuickMenu() คืน null สำหรับครู → fallback ไป DEFAULT_TEACHER_IDS',
            'Architecture fix: migration 098 สร้างตาราง shared_quick_menu (singleton, id=1) เป็น single source of truth — RLS: ทุก authenticated user อ่านได้, เฉพาะ is_admin() เขียนได้. Seed จาก user_quick_menu_preferences ของแอดมินคนแรก (ไม่หาย)',
            'Auto-append เมนูใหม่: เพิ่ม known_catalog_ids ใน shared_quick_menu — เมื่อ catalog เพิ่มเมนูใหม่ (เช่น budget, sar) → รอบที่แอดมินเปิด dashboard ครั้งถัดไป QuickMenu จะ append อัตโนมัติ → ครูทุกคนเห็นทันที (ไม่ต้องให้แอดมินกดจัดการเอง)',
            'Permission-aware rendering: เมนูที่ครูไม่มีสิทธิ์ (ไม่อยู่ใน allowedMenus + ไม่ใช่เมนูครูพื้นฐาน) แสดงเป็นปุ่มสีเทา + ไอคอน lock + tooltip "คุณยังไม่มีสิทธิ์ใช้เมนูนี้" — ไม่ซ่อน, เพื่อให้ครูรู้ว่ามีเมนูนี้และขอสิทธิ์ได้',
            'Service rewrite: quickMenu.service.ts เหลือแค่ getShared / saveShared (ลบ get / save / getAdminQuickMenu เดิม). QuickMenu.tsx ใช้ useRef กัน auto-append re-fire ระหว่าง mount',
            'Backwards-compat: คงตาราง user_quick_menu_preferences (migration 025) ไว้ ไม่ drop — เผื่อ rollback. ไม่มี code path ไหนใช้แล้ว',
            'DESIGN.md Rule 14.40: source of truth + data flow + ห้ามเปลี่ยน id ของเมนูเดิม (จะกลายเป็นเมนูใหม่และเมนูเดิมหายจาก list ของทุกคน)',
        ],
    },
    {
        version: 'v1.37.1 (Critical Hotfix — Cmd-K registry icon import + safety net)',
        date: '',
        badge: 'bg-red-600',
        items: [
            '🚨 Critical: หน้าเว็บขาวทั้งระบบ เนื่องจาก src/lib/commands/registry.ts อ้าง icon ClipboardList ที่ไม่ได้ import จาก lucide-react → ReferenceError ตอน module load → React ไม่ mount (incident 2ba6903)',
            'Root cause: เพิ่ม Cmd-K entries ใน v1.35-1.37 หลายรอบ แต่ลืม sync top imports. TypeScript ปล่อยผ่านเพราะ object literal value reference + lenient tsconfig (noImplicitAny: false + strictNullChecks: false)',
            'Fix หลัก: เพิ่ม ClipboardList ใน import block ของ src/lib/commands/registry.ts + เปลี่ยน bare Image (browser global) → ImageIcon (alias ที่มีอยู่)',
            'Hardening กันซ้ำ (1): src/i18n/config.ts เพิ่ม react.useSuspense=false + .catch() บน init — ป้องกัน i18n race condition ที่อาจทำให้ขาวซ้ำในอนาคต',
            'Hardening กันซ้ำ (2): src/main.tsx wrap <App /> ด้วย <ErrorBoundary> ที่ root — error ก่อน App body render จะเห็น error fallback แทนหน้าขาว',
            'Recovery tool: src/main.tsx เพิ่ม URL kill-switch ?reset_sw=1 → unregister ทุก ServiceWorker + clear ทุก Cache Storage + reload — สำหรับ user ที่ติด PWA cache เก่า (เปิด https://kampai-school.vercel.app/?reset_sw=1)',
            'DESIGN.md sync: Rule 14.38 (Cmd-K Registry Icon Import Discipline — mandatory pre-commit grep check) + Rule 14.39 (PWA Service Worker Recovery — ?reset_sw=1 protocol)',
            'CLAUDE.md Gotchas: 2 bullets ใหม่ — registry.ts blank-screen trap + PWA cache recovery workflow',
            'Lesson learned: เพิ่ม entry ใน registry.ts ต้อง grep ตรวจ icons ก่อน commit ทุกครั้ง — คำสั่ง: grep -oE "icon: [A-Z][a-zA-Z]+" src/lib/commands/registry.ts | sort -u',
        ],
    },
    {
        version: 'v1.37.0 (Productivity & Polish — i18n + Heatmap + Custom Dashboard + Offline Attendance)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'i18n TH/EN (#17): react-i18next + i18next-browser-languagedetector — config + 2 locale files (th/en) + LanguageSwitcher dropdown ใน SiteHeader (public) + AdminLayout top bar. localStorage key kampai_lang ผู้ใช้เปลี่ยนแล้วจำ',
            'ActivityHeatmap (#20): GitHub-style 52-week grid component — percent-based threshold intensity, Thai month/day labels, total contributions footer, tooltip per cell. Reusable ทุกที่ที่อยากแสดง daily activity (admin home, student profile, teacher dashboard)',
            'Migration 097 user_dashboard_layout: per-user JSONB widgets config — RLS scoped to own user only. service dashboard-layout.service ใช้ upsert จัด layout',
            'CustomizableDashboard (#18): wrapper component รับ widgets[] + จำ layout per user — dnd-kit (มีอยู่แล้ว) reorder + hide/show ผ่าน dialog "จัด layout" + auto-merge widget catalog ใหม่ที่เพิ่มมาภายหลัง',
            'Offline-First Attendance (#22): IndexedDB queue (lib idb) ใน src/lib/offline-queue.ts + service เพิ่ม upsertBulkResilient + flushOfflineQueue (auto-retry, drop after 5 failures)',
            'OfflineQueueIndicator: floating badge bottom-left แสดงคิว pending + auto-flush เมื่อ window online event — hide เมื่อคิวว่าง + online',
            'Dependencies: + i18next@26, react-i18next@17, i18next-browser-languagedetector@8, idb@8',
            'Skipped จาก Tier 3: #19 Visual Report Builder (ใหญ่มาก ต้อง full drag-drop builder + scheduler), #21 Capacitor wrapper (ส่วนใหญ่เป็น infra config — verify ไม่ได้ใน session)',
        ],
    },
    {
        version: 'v1.36.0 (Community & Engagement — Surveys + Alumni + Class Photos with Face Tagging)',
        date: 'ล่าสุด',
        badge: 'bg-green-700',
        items: [
            'Migration 094 Surveys: surveys + survey_questions + survey_responses (answers stored as JSONB keyed by question_id) + trigger increment_response_count. 6 question types (text/radio/checkbox/rating_5/rating_10/nps)',
            'SurveyManagement /admin/dashboard/surveys: question builder + audience selection (all/parents/staff/students/class) + anonymous toggle + publish toggle + responses viewer',
            'SurveyResponse /surveys/:id (public): fill UI with required validation, NPS/rating button grids, anonymous-by-default',
            'Migration 095 Alumni Network: alumni_profiles (public submit, admin verifies) + alumni_events + alumni_event_attendees (RSVP) + trigger increment_attendee_count',
            'Alumni /alumni (public): grid of verified profiles, RSVP to events, submit own profile (สถานะรอตรวจสอบ)',
            'AlumniManagement /admin/dashboard/alumni: 3 tabs (รอตรวจ/ยืนยันแล้ว/กิจกรรม) — verify with "เด่น" flag + create events',
            'Migration 096 Class Photos + Face Tagging: class_photos + class_photo_tags (x/y/radius as percent — responsive) + RLS PDPA-strict (parents see only own child tags)',
            'ClassPhotosManagement /admin/dashboard/class-photos: upload via existing school_images storage bucket + click-to-tag UI (cursor crosshair → click face → pick student) + tooltip with delete on hover',
            'Routes ใหม่: /alumni + /surveys/:id (public) · /admin/dashboard/{surveys,alumni,class-photos} (admin/teacher) · Cmd-K 5 entries + 1 public',
            'Sidebar section "ชุมชน/Engagement" — แยกจาก operations เพื่อความชัดเจน',
        ],
    },
    {
        version: 'v1.35.0 (School Daily Operations — Homework + Conference + Dismissal)',
        date: 'ล่าสุด',
        badge: 'bg-green-700',
        items: [
            'Migration 091 Homework Portal: assignments (per class+room+due_date+max_score) + assignment_submissions (UNIQUE per student) + RLS แยกตามบทบาท (staff manage, parent submit own children only)',
            'AssignmentManagement /teacher/assignments: ครูสร้างการบ้าน + ดูรายชื่อนักเรียนที่ส่ง/ยังไม่ส่ง + grade inline พร้อม comment',
            'ParentAssignments /parent/assignments: ผู้ปกครองเห็นการบ้านของบุตรในห้องเรียน + ส่งงาน (text body) + เห็นคะแนน + ความเห็นครู',
            'Migration 092 Conference Scheduling: conference_slots (teacher publishes, Calendly-style) + conference_bookings (UNIQUE per slot — ป้องกัน double-booking) + status (confirmed/cancelled/no_show/completed)',
            'ConferenceSlotsManager /teacher/conferences: ครูเปิด slot พร้อม duration + location + notes, ดูว่า slot ไหนถูกจอง, ยกเลิกได้',
            'ConferenceBooking /parent/conferences: parent ดู slot ว่างทั้งหมด group by day, จองพร้อมระบุหัวข้อที่อยากคุย, ยกเลิกได้',
            'Migration 093 Dismissal Tracking: pickup_persons (authorized adults per student พร้อม photo + nat_id 4 หลักท้าย) + pickup_log (snapshot ชื่อ+ความสัมพันธ์เผื่อ pickup_persons ลบทีหลัง)',
            'DismissalManagement /admin/dashboard/dismissal: 3 tabs — บันทึกการรับ (quick mode + ค้นหานักเรียน), จัดการผู้รับ (CRUD pickup persons), ประวัติ (50 รายการล่าสุด real-time)',
            'Auto-notify parents: ทุกครั้งที่บันทึก pickup → fan out Push + LINE พร้อมกัน — parent ได้รับข้อความ "ลูกถูกรับโดย X เรียบร้อย"',
            'Routes ใหม่: /teacher/{assignments,conferences} + /parent/{assignments,conferences} + /admin/dashboard/dismissal',
            'Cmd-K: t-assignments, t-conferences, p-assignments, p-conferences, adm-dismissal — รองรับ keywords ไทย/อังกฤษ',
        ],
    },
    {
        version: 'v1.34.0 (Communication & Engagement — Emergency + Chat + Donations)',
        date: 'ล่าสุด',
        badge: 'bg-green-700',
        items: [
            'Migration 088 emergency_alerts: severity (info/warning/critical) + target_audience (all_parents/all_staff/all_users/class_specific) + audit trail (push_sent_count, line_sent_count, total_targets)',
            'EmergencyAlertPanel /admin/dashboard/emergency: one-click broadcast UI → fan out Push + LINE พร้อมกัน, severity preview, confirmation dialog ก่อนส่ง, history list',
            'Migration 089 realtime chat: chat_threads (UNIQUE per parent×teacher×student) + chat_messages พร้อม read_at + trigger auto-update last_message_preview + ALTER PUBLICATION supabase_realtime — enable live updates',
            'chat.service.ts: openThread (idempotent), sendMessage, markRead, subscribeToThread (Supabase Realtime postgres_changes), unreadCount',
            'ChatWindow + ChatPage components: message list with read receipts + auto-scroll + Enter-to-send + composer, parent picks teacher จาก staff list ที่มี user_role=teacher, ใช้กับทั้ง /parent/chat และ /teacher/chat',
            'Migration 090 donations: donation_campaigns + donations + trigger recalc_campaign_raised (auto-sum verified donations), RLS public read campaigns + verified donations',
            'Donate.tsx public page /donate: PromptPay QR generation (lib promptpay-qr) ตามจำนวนที่กรอก, multi-campaign picker, anonymous donation toggle, progress bar',
            'DonationsManagement /admin/dashboard/donations: create campaign + verify slips + toggle active/featured + ทั้ง 3 tabs (campaigns/pending/all)',
            'Sidebar entries: แจ้งเตือนฉุกเฉิน + รับบริจาค (admin only) + Cmd-K entries: emergency, donations, p-chat, t-chat, go-donate',
            'Routes ใหม่: /donate (public), /parent/chat + /teacher/chat (gated), /admin/dashboard/{emergency,donations} (admin)',
            'Dependencies: + promptpay-qr@0.5.0',
        ],
    },
    {
        version: 'v1.33.0 (Tier 1 Compliance — Health + DMC + PDPA)',
        date: 'ล่าสุด',
        badge: 'bg-green-700',
        items: [
            'Migration 086 health: student_health_records (กรุ๊ปเลือด, แพ้, ยาประจำตัว, ผู้ติดต่อฉุกเฉิน, สายตา, ฟัน) + student_vaccinations (วัคซีน 10+ ชนิด, dose, next_dose_date) + student_growth_measurements (น้ำหนัก/ส่วนสูง/BMI generated column) + view student_latest_growth → ใช้ใน DMC export',
            'HealthManagement /admin/dashboard/health: per-student detail panel 3 tabs (โปรไฟล์, วัคซีน, น้ำหนัก/ส่วนสูง) — admin/teacher บันทึก, parent อ่าน (RLS ผ่าน parent_student_links)',
            'Migration 087 PDPA: pdpa_consents (6 scopes — photo_public, photo_news, line_msg, push_notify, data_sharing_moe, data_sharing_thirdparty), data_access_logs (append-only audit trail), pdpa_erasure_requests (parent submit → admin review) + RPC log_data_access() SECURITY DEFINER',
            'DMC Export Excel (M002): xlsx lib + dmc-export.service ดึง students + latest growth + health → 34 columns ตาม DMC schema (ลำดับ, รหัส, ปชช., คำนำหน้า, ชื่อ-สกุล, เพศ, วันเกิด, ชั้น, น้ำหนัก, ส่วนสูง, กรุ๊ปเลือด, ที่อยู่, ผู้ปกครอง, อาการแพ้)',
            'DmcExportPanel /admin/dashboard/dmc-export: filter ตามชั้น + completeness audit (5 fields ที่บังคับ) + ตัวอย่าง 5 ระเบียน + ดาวน์โหลด .xlsx ผ่าน XLSX.writeFile (100% client-side)',
            'PdpaDashboard /admin/dashboard/pdpa: 3 tabs (คำขอลบ pending → review with notes, audit log 100 รายการล่าสุด, แนวปฏิบัติพ.ร.บ.มาตรา 83 ปรับ 5 ล้านบาท)',
            'PdpaSelfView /parent/privacy: parent toggle consent ต่อ scope (6 ตัว) + submit erasure request (photos/attendance/scores/all) + ดู status คำขอเก่า',
            'Sidebar section "สุขภาพ/Compliance": Health (ทุกบทบาท admin), DMC (admin), PDPA (admin) + Cmd-K entries ครบ 4 keywords (health, dmc, pdpa, privacy)',
            'Dependencies: + xlsx@0.18.5 (DMC Excel formatter)',
        ],
    },
    {
        version: 'v1.32.0 (LINE Official Account Integration — replaces LINE Notify)',
        date: 'ล่าสุด',
        badge: 'bg-green-700',
        items: [
            'Migration 085 line_user_links + line_message_logs: schema สำหรับเก็บผู้ติดตาม LINE OA + log ทุก in/out message + RPC helper line_ids_for_users(uuid[]) (SECURITY DEFINER) ใช้ fanout ตอนส่ง',
            'Edge function line-webhook (verify_jwt=false): รับ events จาก LINE — ตรวจ x-line-signature ด้วย HMAC-SHA256, follow → upsert profile, unfollow → mark is_followed=false, message → log + auto-reply text "ติดต่อครูประจำชั้น"',
            'Edge function line-send (verify_jwt=true, admin/teacher): resolve user_ids → line_user_ids ผ่าน RPC → push text message ผ่าน LINE Messaging API + log ทุก attempt (status ok/error)',
            'LineConnectCard ใน parent dashboard: แสดงสถานะ "เชื่อมต่อแล้ว" (พร้อมรูป profile + ปุ่มยกเลิก) หรือ "ยังไม่เชื่อมต่อ" (พร้อม "เพิ่มเพื่อน LINE" + QR + คำแนะนำ 3 ขั้น)',
            'LineFollowersManager /admin/dashboard/line: admin manage ผู้ติดตาม 3 tabs (รอผูก / ผูกแล้ว / เลิกติดตาม) + ปุ่ม "ผูก" (ใส่ user UUID) + ปุ่ม "ทดสอบ" ส่งข้อความเฉพาะคน',
            'Absence trigger v2: attendanceService.notifyAbsenceParents() ตอนนี้ fan-out ทั้ง send-push (Web Push) และ line-send (LINE) แบบขนาน — parent ที่มีอย่างใดอย่างหนึ่งหรือทั้งสองจะได้รับเสมอ',
            'Sidebar + Cmd-K entries: "LINE OA" admin-only — รองรับ Cmd-K keywords "line", "oa", "notify", "broadcast"',
            'Required Supabase secrets ก่อนใช้งาน: LINE_CHANNEL_SECRET (webhook signature), LINE_CHANNEL_ACCESS_TOKEN (Messaging API)',
            'Required Vercel env: VITE_LINE_OA_BASIC_ID (basic ID ของ OA — ใช้สร้าง add-friend URL)',
        ],
    },
    {
        version: 'v1.31.0 (Save Teachers — ปพ.5 / ปพ.6 Auto PDF Generation)',
        date: 'ล่าสุด',
        badge: 'bg-green-700',
        items: [
            'ปพ.5 (รายภาคเรียน) + ปพ.6 (รายปี) สร้าง PDF อัตโนมัติ: ดึงคะแนน scores_records + การมาเรียน attendance_records + ความประพฤติ conduct_scores ของนักเรียนแต่ละคน → ออก PDF พร้อมส่ง สพฐ. ลดเวลาครูจาก 3-5 วัน/เทอม เหลือไม่กี่นาที',
            'หน้า /admin/dashboard/papor (admin + teacher): tab ปพ.5 / ปพ.6, เลือกปีการศึกษา + ภาคเรียน + ชั้น + นักเรียน → preview inline ผ่าน PDFViewer + ปุ่ม "ดาวน์โหลด" และ "ดาวน์โหลดทั้งห้อง" (bulk per class)',
            'paporService: ฟังก์ชัน forStudentTerm() aggregate ข้อมูล + คำนวณเกรดตามเกณฑ์ สพฐ. 4-point (80=4, 75=3.5, ..., <50=0) + ช่วงวันที่ภาคเรียนตามรูปแบบไทย (เทอม 1 พ.ค.-ก.ย., เทอม 2 พ.ย.-มี.ค.)',
            'React-PDF templates: PaporFive (1 หน้า/คน/ภาคเรียน) + PaporSix (1 หน้า/คน/ปี รวม 2 ภาคเรียน) — มี school header, นักเรียน info block, ตารางคะแนน, สรุปการมาเรียน, conduct summary, ลายเซ็น 3 ตำแหน่ง (ครูประจำชั้น/หัวหน้าวิชาการ/ผอ.)',
            'Sarabun font embedded: bundle จาก @fontsource/sarabun (weights Thai 400+700) ไป public/fonts/ + Font.register() + Font.registerHyphenationCallback() ป้องกันตัดคำไทย',
            'PDF generation 100% client-side (browser): ไม่ผ่าน server, ข้อมูลไม่หลุดออกจาก client — แต่ละ download trigger 1 ครั้ง ต่อนักเรียน, มี 150ms delay กันบราวเซอร์บล็อก bulk download',
            'Command Palette + Sidebar entry: เพิ่ม "ปพ.5 / ปพ.6 (PDF)" — Cmd-K → "ปพ" หรือ "papor" หรือ "สมุดพก" ค้นเจอ',
            'Dependencies: + @react-pdf/renderer@4.5.1, + @fontsource/sarabun@5.2.8',
        ],
    },
    {
        version: 'v1.30.0 (AI Assistant + Multi-child Parent + Absence Push Trigger)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'AI ผู้ช่วยครู (Anthropic Claude API): edge function ai-assist + service ai-assist.service.ts + admin/teacher UI หน้า /admin/dashboard/ai-assist พร้อม 4 modes — แผนการสอน (lesson_plan), ข้อสอบ (exam_questions, รูปแบบ ก./ข./ค./ง. + เฉลย), ความเห็นในสมุดพก (report_comment) ใช้ claude-haiku-4-5, แบบอิสระ (free)',
            'Prompt caching: ใช้ cache_control: ephemeral บน system prompt → ลด input tokens ครั้งถัดไป (auto-tracked ใน ai_assist_log.cached_input_tokens)',
            'Migration 084 ai_assist_log: บันทึก mode/model/token usage/duration/error → admin audit cost ได้ผ่าน RLS (user เห็นของตัวเอง, admin เห็นทุกคน)',
            'Multi-child parent linking (Migration 083): parent_student_links many-to-many + RPC helpers my_children() และ parents_of_student() (SECURITY DEFINER) + backfill ผู้ปกครองเดิมจาก user_roles อัตโนมัติ',
            'ChildSwitcher UI: ผู้ปกครองที่มีบุตรหลายคนสลับได้จาก parent dashboard header — เก็บ active child ใน localStorage, default เป็น is_primary',
            'useActiveChild hook + ActiveChildProvider: context ใช้ทั่ว parent portal — แทน useLinkedRecord เดิมที่จำกัด 1 ลูก',
            'Absence Push Trigger: เมื่อบันทึก attendance status="absent" → attendanceService.notifyAbsenceParents() resolve parent user_ids ผ่าน parents_of_student RPC → invoke send-push พร้อมชื่อบุตร + วันที่ (รวมหลายลูกใน 1 push ต่อผู้ปกครอง)',
            'Command Palette entry: เพิ่ม "AI ผู้ช่วยครู (Claude)" ใน registry (admin + teacher) — Cmd-K → "AI" ค้นเจอ',
            'Sidebar entry: "AI ผู้ช่วยครู" ใน AdminLayout menu (ทุก role ที่เข้า admin dashboard)',
            'Env: ต้องตั้ง ANTHROPIC_API_KEY บน Supabase Edge Function secrets (ทางเลือก: ANTHROPIC_MODEL_FAST / ANTHROPIC_MODEL_SMART)',
        ],
    },
    {
        version: 'v1.29.0 (Quick Wins — Command Palette + Fuzzy Search + Web Push)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'Command Palette (Ctrl/Cmd+K): global dialog เรียกได้ทุกหน้า — รวม static commands ตามสิทธิ์ (admin/teacher/parent/public), shortcut overlay บน Admin top bar, mount ครั้งเดียวใน App.tsx ผ่าน CommandPaletteProvider',
            'Global Fuzzy Search (Fuse.js): ค้นข้ามนักเรียน/บุคลากร/ข่าวจากช่องเดียวใน Cmd-K — debounce + แคชด้วย TanStack Query (staleTime 5 นาที), respect RLS via existing tables, แสดงเป็น group แยกตามประเภท พร้อม icon',
            'Web Push Notifications (PWA): Migration 082 push_subscriptions + RLS (user เห็นของตัวเอง, admin อ่าน/ลบได้), สลับ vite-plugin-pwa จาก GenerateSW → InjectManifest พร้อม src/sw.ts ที่จัดการ push event + notificationclick + ย้าย workbox runtime caching เดิมมาให้ครบ',
            'PushPermissionBanner: nudge ผู้ปกครอง/ครูเปิด permission — แสดงเมื่อ login + browser รองรับ + permission default, กดไว้ก่อนแล้วเงียบ 7 วัน, แสดงผ่าน sonner toast',
            'send-push Edge Function: รับ {user_ids, topic, title, body, url} → ตรวจสิทธิ์ admin → ดึง subscription ผ่าน service role → ส่งผ่าน web-push (VAPID) → auto-prune subscription ที่ 404/410',
            'Theme cleanup: ลบ bg-white / border-gray-200 / border-slate-200 / text-slate-700 hardcoded ออกจากหน้าหลัก (SavingsBank, StudentHeroPublic, WasteBank, RewardsCatalog) และบล็อก homepage (HomeMainContent, HomeLeftSidebar, HomeRightSidebar, KampaiHeroDashboard, SavingsBankParentView) → ใช้ bg-card / border-border / text-muted-foreground ตาม Rule 14',
            'Dependencies: + cmdk (มีอยู่), + fuse.js@7, + web-push@3.6.7, + workbox-precaching/routing/strategies/expiration/core',
            'Env: ต้องตั้ง VITE_VAPID_PUBLIC_KEY บน Vercel + VAPID_PRIVATE_KEY / VAPID_PUBLIC_KEY / VAPID_SUBJECT บน Supabase Edge Function secrets',
        ],
    },
    {
        version: 'v1.28.0 (Thai Dates & Teacher Portal Scanner FAB Upgrades)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'ระบบวันที่ภาษาไทย (Thai Localized Dates): ฟอร์แมตวันที่ภาษาไทยย่อ/เต็มแบบพรีเมียม (พ.ศ.) ในระบบบันทึกเวลาเรียน (Attendance), ธนาคารขยะ (Waste Bank), ธนาคารพอเพียง (Savings Bank), และระบบใบลา (Leave Management) ด้วย formatThaiDateCustom และ formatThaiDateRange',
            'ระบบจัดการสิทธิ์ Portal ครู (Teacher Portal Access & Navigation): ปรับปรุงการแสดงผลเมนูหลังบ้านบนแถบเมนูข้าง (Dynamic Sidebar) และการ์ดสวิตช์ระบบ (Back-office Welcomer Card) บนแดชบอร์ดของครูอัตโนมัติตามสิทธิ์ allowedMenus',
            'ปุ่มสแกนด่วน (Quick Scan & ScanFAB): เพิ่มปุ่มทางลัดสแกนด่วนบน Portal ครู และนำเข้าปุ่มลอยกล้องสแกนด่วนบนมือถือ (ScanFAB) ครอบคลุมการทำงานครูทุกหน้าจอ',
        ],
    },
    {
        version: 'v1.27.0 (Featured Hero Visibility & DB RLS Policies)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'แก้ไขระบบการจัดการโครงร่างหน้าแรก (Homepage Layout Manager) ให้ทำงานครอบคลุมโค้ดการสร้างหน้าจากคีย์ดั้งเดิม (Legacy Keys) เพื่อให้ปุ่มและบล็อกสุดยอดนักเรียนธนาคารความดีประจำสัปดาห์ (featured_hero) ถูกโหลดและแสดงผลได้โดยอัตโนมัติ',
            'สร้าง Migration 070_public_read_active_students_basic.sql เพื่อตั้งค่าสิทธิ์ Row Level Security (RLS) ของตารางนักเรียน (students) ให้ผู้ใช้ทั่วไป (anon) และผู้ใช้ที่ล็อกอินสามารถ SELECT นักเรียนที่มีสถานะ is_active = true และให้ผู้ปกครองสามารถ SELECT ประวัตินักเรียนของตนเองได้',
            'ปรับปรุงระบบการแสดงผลชื่อนักเรียนและรูปภาพโปรไฟล์ (PersonAvatar) บนหน้าแรก (Featured Hero Block) ให้สอดคล้องตามกฎ PDPA และกฎ DESIGN.md Rule 14.13 ในระบบโรงเรียน',
        ],
    },
    {
        version: 'v1.26.0 (PWA — Add to Home Screen / Installable App Icon)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'vite-plugin-pwa (Workbox autoUpdate) + injectRegister: ผู้ใช้ไม่ต้องพิมพ์ URL — ติดตั้ง icon บนหน้าจอมือถือได้เลย (Android + iOS)',
            'public/manifest.webmanifest: name โรงเรียนบ้านคำไผ่ / short_name คำไผ่ / display standalone / theme #157F3C / scope / + 4 icons (192, 512, maskable 192/512)',
            'public/icons/ (6 ไฟล์ via @vite-pwa/assets-generator): pwa-64/192/512.png + maskable-icon-512.png + apple-touch-icon-180x180.png + favicon.ico — gen จาก og-image placeholder (admin upload ของจริง → rerun generator)',
            'src/hooks/usePwaInstall.ts: state machine — canInstall (beforeinstallprompt) + isIos + isStandalone + isMobile + isDismissed (14-day TTL via localStorage)',
            'src/components/pwa/InstallBanner.tsx (mounted global ใน App.tsx ใต้ Toaster): floating bottom banner — Android โชว์ปุ่ม "ติดตั้ง" / iOS โชว์คำแนะนำ 3 ขั้น (Share → เพิ่มที่หน้าจอโฮม → เพิ่ม) + Framer Motion slide-up + dismiss button',
            'index.html: เพิ่ม link rel="manifest" + apple-touch-icon + apple-mobile-web-app-* meta tags + เปลี่ยน theme-color #1e3a5f → #157F3C (sync กับ DESIGN.md)',
            'Workbox: globPatterns รวม js/css/html/png/svg/woff + navigateFallback /index.html + denylist (/api/, /games/) — sync กับ vercel.json rewrites + Supabase = NetworkOnly (กัน stale data)',
            'devOptions.enabled: false — SW run แค่ production (กัน dev cache headache) + registerType autoUpdate (Workbox check version + reload auto)',
        ],
    },
    {
        version: 'v1.25.0 (Layout Density — Premium Compact Refactor)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'WasteBank + WasteBankStats: compress spacing + padding + typography (742 บรรทัด refactor) — เห็น content ต่อ viewport มากขึ้น',
            'SavingsBank: compress layout + ลด podium height + box main container กัน full-width banner overflow + "วิธีฝาก-ถอน" compact (272 บรรทัด รวม 4 commits)',
            'Contact: compress spacing + card padding + typography ให้ match site density (93 บรรทัด)',
            'Calendar: compress spacing + paddings + timeline dot + card height (82 บรรทัด)',
            'แนวคิด "high-density premium" — premium visual presentation แต่ content density สูงขึ้น โดยไม่เสีย hierarchy',
            'Pure visual density polish — ไม่มี logic เปลี่ยน ไม่กระทบ data/queries',
        ],
    },
    {
        version: 'v1.24.0 (Educational Hub — View Modes + Admin Layout Lock + Staff Short URL)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'HubToolbar.tsx (new): 4 view modes (Grid 3×3 / Featured / List / Compact) + column selector (3/4/5/6) + sort (Default / Popular / Alpha / Newest) + integrated search',
            'useHubViewMode hook (new, 93 บรรทัด): localStorage persistence (key: kampai_edu_hub_layout) + cross-tab sync via storage event',
            'Admin lock layout: HubLayoutDefaultsTab.tsx (new, 224 บรรทัด) — admin lock view+cols+sort ทั้งหมด → users เห็น readonly + amber 🔒 badge',
            'useHubLayoutWithDefault hook (new, 97 บรรทัด): compose DB default (school_settings) + localStorage + isLocked gate; uses useQuery + invalidation chain',
            'TeacherHubCard refactored: 4 variants (grid / featured / list / compact) — share base, differ in layout/typography',
            'Staff short URL /staff/<username>: Migration 067 ย้าย username จาก educational_hub_profiles → staff table (UNIQUE + CHECK regex) + staffService.getByIdentifier() resolve UUID หรือ username',
            'Migration 066 (edu_hub_view_last_item_at.sql): เพิ่ม last_item_at column ใน view v_educational_hub_teachers สำหรับ Newest sort',
        ],
    },
    {
        version: 'v1.23.0 (Games Framework — Single-file Template + Teacher Guide + Admin Paste Upload)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'public/games/_template.html (new, 395 บรรทัด): single-file boilerplate — EMBED detection, STUDENT_CODE cache, postMessage init/gameEnd, IS_TOUCH detection, score/lives HUD, sample Tap-the-Dot game; แบ่ง 3 sections (A boilerplate / B TODO logic / C entry)',
            'GAME-TEMPLATE.md (new, 242 บรรทัด) ที่ repo root: 11-section guide — single-file rationale, quick start, structure, naming conventions, upload workflow, testing checklist, AI prompt template, game ideas, FAQ, versioning',
            'GamesTab.tsx (admin): toggle inputMode file ↔ paste — textarea + size counter (เปลี่ยนเป็นแดงเมื่อ >5MB) + resolveHtmlFile() helper สร้าง File blob จาก text — support ทั้ง create + replace flow (ไม่ต้องแก้ backend)',
            'Workflow ใหม่: ครู copy _template.html → rename → แก้แค่ SECTION B (game logic) แล้ว upload ผ่าน admin UI ได้เลย — ไม่ต้อง code knowledge เชิงลึก',
            'Standalone playable ที่ /games/_template.html (test ก่อน upload) หรือ /play/_template (เมื่อ tracked_game = true → เก็บ score/XP/badges)',
        ],
    },
    {
        version: 'v1.22.3 (Attack-on-Noun — Score Tracking + Mobile Touch Controls)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'Attack-on-Noun (3D FPS shooter) hook เข้า game tracking pattern เดียวกับ pizza: postMessage init/gameEnd, score HUD, +100 ถูก / −20 ผิด (min 0), 3 hearts; final score → record_game_session RPC ผ่าน wrapper',
            'Mobile/tablet touch controls: IS_TOUCH detection → virtual joystick (left-bottom, 130px+ responsive) + look pad (full-screen drag) + fire/jump/zoom buttons (right-bottom) — ทุกตัวมี touch-action: none กัน scroll',
            'Mobile fix: skip pointer-lock เมื่อ IS_TOUCH (iOS/Android ไม่ support) → manually show/hide blocker overlay แทน',
            'Navigation polish: เพิ่ม "← Back to games" button ใน PlayGame header + game redirect ปรับเป็น /h/nattapong (specific teacher hub แทน /educational-hub generic)',
        ],
    },
    {
        version: 'v1.22.2 (Pizza Master Chef — Complete Overhaul + Pause System)',
        date: '',
        badge: 'bg-amber-500',
        items: [
            'Visual overhaul: glassmorphism start screen, circular timer, star rating system, gradient pizza fills, confetti, fever mode visual, VIP (⭐) / angry (😠) / group customers',
            'Difficulty system: 3 waves (14/20/26 orders) + daily challenge mode + equivalent fractions mini-challenge + wrong-answer explanation modal (feedback loop ดีขึ้น)',
            'Pause system: ESC modal + exit / select-new-game navigation buttons ภายใน iframe',
            'External nav links ทั้งหมดเพิ่ม target="_top" + return-to-selection link ปรับไปยัง /educational-hub',
            'File ขยาย 2174 → 2362 บรรทัด (+188 บรรทัด — UI/feedback/power-ups/pause)',
        ],
    },
    {
        version: 'v1.22.1 (Iframe Security & Navigation — Vercel SAMEORIGIN + Sandbox + postMessage)',
        date: '',
        badge: 'bg-red-500',
        items: [
            'vercel.json SPA rewrite pattern: /((?!api/).*) → /((?!api/|games/).*) — กัน static game HTML ตก fallback เป็น index.html (เคยทำให้เกมโหลด React app แทน HTML)',
            'vercel.json header rule: /games/(.*) → X-Frame-Options: SAMEORIGIN เฉพาะ (route อื่นยังคง DENY กัน clickjacking) — แก้ /play wrapper ที่ embed iframe ไม่ได้',
            'PlayGame iframe sandbox: เพิ่ม allow-pointer-lock + allow-modals tokens + Permissions-Policy header (pointer-lock, fullscreen, autoplay, cross-origin-isolated) — แก้ Attack-on-Noun start ไม่ได้เพราะ pointer-lock ถูก block',
            'postMessage navigation pattern: game ส่ง {type:"navigate", to} → parent ทำ React Router navigate (กัน <a target="_top"> break ออกจาก iframe ทำลาย wrapper state)',
            'PlayGame URL cache-bust: append ?t=Date.now() ป้องกัน iframe cache เก่าค้างหลัง deploy',
        ],
    },
    {
        version: 'v1.22.0 (Game Play Tracking — XP/Level/Badges + Pizza pilot)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'หน้าใหม่ /play/:gameSlug (สาธารณะ): wrapper state-machine 5 ขั้น — กรอกรหัสนักเรียน → ยืนยันด้วยรูป (PersonAvatar) → pre-game (XP bar + Level + Badge grid) → playing (iframe) → result modal (level-up, badges)',
            'แก้ public/games/thai/pizza-master-chef.html (~25 บรรทัด): EMBED detection + postMessage gameEnd ออกไปยัง parent wrapper (ส่ง score+mode+duration+combo+fever), CSS .embed-mode ซ่อน name input + standalone leaderboard',
            'Migration 066: game_sessions + game_achievements_catalog + game_student_achievements + view game_student_stats (first_5_avg vs last_5_avg) + 4 RPCs (lookup_student_for_game, record_game_session, get_game_leaderboard, push_game_session_to_score_records) + RLS pattern (writes ผ่าน SECURITY DEFINER เท่านั้น) + seed 8 badges + fix Pizza subject เป็น "คณิตศาสตร์" (migration 062 seed ผิด เพราะ folder /games/thai/)',
            'Anti-cheat: 20s rate-limit per (student, game) ใน RPC + sanity (score 0–1M, duration ≥ 5s ถ้า score > 100) + clamp params',
            'XP/Level: xp_earned = max(1, score/10) + badge xp_bonus, level curve doubling (L1=0, L2=100, L3=300, L4=700, L5=1500...) compute client-side',
            'Badges 8 ประเภท: first_play, score_gte (1k/3k/5k/10k), plays_gte (10), improvement_ratio (1.5x last_5_avg/first_5_avg), streak_days (7 — ใช้ Asia/Bangkok timezone)',
            'EduHubItemCard: เพิ่ม branch ถ้า item.tracked_game && game_slug → navigate /play/:slug (แทน window.open) + Badge "เก็บคะแนน" บน card',
            'Admin Dashboard /admin/dashboard/games: 4 stat cards (30 วัน) + BarChart plays/day (14 วัน) + เกมยอดนิยม + leaderboard pizza (RPC get_game_leaderboard)',
            'Student 360° tab "เกมการศึกษา": per-game stats + improvement % + LineChart trend + Badge grid + sessions table พร้อมปุ่ม "ส่งเข้าคะแนน" (admin/teacher only) → push เข้า score_records (manual gate — ไม่ปนคะแนนจริงโดยอัตโนมัติ)',
            'Service: src/services/game-play.service.ts + helper levelFromXp() — ทุก query ผ่าน service layer (กฎ CLAUDE.md)',
        ],
    },
    {
        version: 'v1.21.0 (Educational Hub — คลังสื่อและเกมการศึกษา)',
        date: '',
        badge: 'bg-purple-600',
        items: [
            'หน้าใหม่ /educational-hub (สาธารณะ): list การ์ดครูทุกคน — รูป + คำอธิบาย + chip นับรายการต่อหมวด + ปุ่มเข้าหน้าครูแต่ละท่าน',
            'หน้าใหม่ /educational-hub/:staffId (สาธารณะ): banner + bio + ปุ่ม "ดูข้อมูลครู" (→ /staff/:id) + "เว็บส่วนตัวครู" (→ external_url) + sticky chip nav สำหรับ scroll to category + sections แสดง items ของแต่ละหมวด',
            'หน้าใหม่ /teacher/edu-hub (Teacher Portal): tab "รายการของฉัน" จัดการ items ของตัวเอง + tab "โปรไฟล์คลัง" แก้ banner / bio / external_url / is_hub_active',
            'หน้าใหม่ /admin/dashboard/educational-hub: 3 tab — หมวดหมู่ (CRUD global catalog) / ครูทั้งหมด (toggle is_hub_active + drill-in จัดการ items แทนครู) / รายการทั้งหมด (moderation filter)',
            'Item types 4 แบบใน 1 ตาราง (polymorphic + CHECK constraint): file (อัพโหลด, 50MB), link (URL ภายนอก), youtube (auto-extract ID + iframe preview), text (rich text snippet)',
            'Migration 061: 3 tables (categories/profiles/items) + view v_educational_hub_teachers (JSON counts_by_category) + 2 RPC counters (incrementView/incrementDownload, anon-safe SECURITY DEFINER) + storage bucket educational-hub (public, 50MB, mime allowlist)',
            'RLS owner pattern (จาก migration 042 rewards): public อ่าน is_published=true เท่านั้น, ครูแก้เฉพาะของตัวเอง via user_roles.staff_id, admin จัดการได้ทั้งหมด',
            'Reuse: ImageUpload (banners + thumbnails), PersonAvatar (DESIGN Rule 14.13), Form+RHF+zod, TanStack Query + invalidation chain (items → teachers view), PortalProtectedRoute',
            'Seed 4 หมวดเริ่มต้น: คลังสื่อการสอน / คลังเกมการศึกษา / คลังใบงาน / วิดีโอการสอน',
        ],
    },
    {
        version: 'v1.20.4 (docs-hub date INPUTS เป็น พ.ศ. ผ่าน ThaiDatePicker)',
        date: '',
        badge: 'bg-teal-600',
        items: [
            'รายงานจาก screenshot ผู้ใช้: dialog "รับหนังสือใหม่" ช่อง "วันที่รับ" แสดง 17/05/2026 (HTML5 native = ค.ศ.) — v1.20.3 แก้แค่ "display" (table cells) ไม่ได้แตะ "input" (form fields)',
            'แก้ 19 จุดใน 13 ไฟล์ใต้ /admin/dashboard/docs-hub: `<Input type="date">` → `<ThaiDatePicker>` (component พร้อมตั้งแต่ v1.18.x)',
            'Saraban (4 ไฟล์): IncomingLetters (received_date+due_date), OutgoingLetters (sent_date), Meetings (meeting_date), Orders (doc_date)',
            'HR (1 ไฟล์): LeaveManagement (start_date+end_date)',
            'Budget (1 ไฟล์): BudgetManagement (txn_date)',
            'ActionPlan (1 ไฟล์): start_date+end_date',
            'StudentDocs (2 ไฟล์): HomeVisitForm (visit_date), GeneralDocsTab (doc_date)',
            'Academic (4 ไฟล์ที่เข้าจาก docs-hub ผ่าน /academic): AcademicCalendar (start_date+end_date), Supervision (visit_date+followup_date), Counseling (session_date+followup_date), SpecialNeeds (start_date+end_date)',
            'Required fields (received_date/sent_date/meeting_date/visit_date) ใส่ clearable={false} กันลบโดยไม่ตั้งใจ',
            'ภายในเก็บ value เป็น ISO ค.ศ. เหมือนเดิม — DB ไม่เปลี่ยน, ผู้ใช้เห็น "17 พฤษภาคม 2569" + month/year dropdown ภาษาไทย + weekday header ภาษาไทย',
        ],
    },
    {
        version: 'v1.20.3 (docs-hub — Thai dates + file-first upload UX)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            'ผู้ใช้ตรวจ /admin/dashboard/docs-hub พบ 2 จุดต้องปรับ: รูปแบบวันที่ไม่ consistent + saraban forms รับเฉพาะ URL ไม่มีปุ่ม upload',
            'Date format: 5 จุดเปลี่ยนเป็น formatThaiDateFull/Medium จาก @/lib/thaiDate',
            '  • IncomingLetters: คอลัมน์ "วันที่รับ" + "ครบกำหนด" (.toLocaleDateString → formatThaiDateFull)',
            '  • OutgoingLetters: คอลัมน์ "วันที่" (.toLocaleDateString → formatThaiDateFull)',
            '  • MeetingsManagement: คอลัมน์ "วันประชุม" (raw ISO → formatThaiDateFull)',
            '  • OrdersManagement: คอลัมน์ "วันที่" (raw ISO → formatThaiDateFull)',
            '  • RecentActivityFeed fallback (.toLocaleDateString → formatThaiDateMedium)',
            'Upload UX: IncomingLetters/OutgoingLetters dialogs เปลี่ยน "URL ไฟล์แนบ" เดิม → file input PRIMARY (บน, label "แนะนำให้อัปโหลด") + URL input SECONDARY (ล่าง, label "หรือใส่ URL — ทางเลือก")',
            'letterTrackingService.uploadAttachment(type, id, file) — เก็บใน student-docs bucket path letters/{type}/{id}/{ts}.{ext}, signed URL 1 ปี, ไม่ต้อง migration ใหม่',
            'Out of scope (defer): Budget/ICS/ActionPlan ฟอร์ม ไม่มีช่องไฟล์แนบเลย → เป็น feature ใหม่ ไม่ใช่ UX fix',
        ],
    },
    {
        version: 'v1.20.2 (academic cluster — service layer refactor)',
        date: '',
        badge: 'bg-indigo-600',
        items: [
            'ต่อจาก v1.20.1 lesson: 7 components ใน admin/academic/ ฝ่าฝืน Hard Rule "no raw supabase.from() in component" — 28 occurrences เสี่ยง schema drift เหมือน BanksSummary ที่เพิ่งแก้',
            'Wire-up only: academic.service.ts มี 7 services พร้อมแล้ว (classSchedule/lessonPlan/teachingMaterial/academicCalendar/specialNeeds/counseling/supervision) — แค่ component ไม่ได้ใช้',
            'Refactor 7 components: TeachingMaterials, Supervision, SpecialNeeds, Counseling, LessonPlan, ClassSchedule, AcademicCalendar — แต่ละไฟล์ 4 ที่ (fetch/insert/update/delete) → service method',
            'Lookup helpers ใหม่: staffService.getNameOptions() + studentsService.getAcademicOptions() — ปิด dropdown queries ใน 5 ไฟล์ (LessonPlan/Supervision/ClassSchedule/SpecialNeeds/Counseling)',
            'ปิด loop จาก v1.20.1: Student360Detail.SupportSummary เลิก raw query → ใช้ specialNeedsService.countByStudent + counseling Service.countByStudent → **Student 360° = 0 raw queries**',
            'Bonus: ลบ `import { supabase }` ใน 8 ไฟล์ (เหลือ 0 หลัง refactor)',
            'ผลรวม: 111 raw occurrences → 83 (-28 จาก academic cluster + ไม่นับ supportSummary ที่ aliased ผ่าน v1.20.1 ก่อนหน้า). cluster ที่เหลือ defer ตามแผน supabase_refactor_pending: saraban/hr/students/homepage/gallery',
        ],
    },
    {
        version: 'v1.20.1 (hotfix — Student 360° banks/attendance schema mismatch)',
        date: '',
        badge: 'bg-rose-600',
        items: [
            'รายงานจากผู้ใช้: นักเรียนที่มี waste deposit จริง — Student360 tab "ธนาคาร" แสดง 0 — สำรวจพบ 2 schema mismatch + ฝ่าฝืน Hard Rule "no raw supabase.from() in component"',
            'BanksSummary: query `waste_transactions.select(\'amount\')` ผิด schema — waste_transactions ใช้ Items+Points model (`quantity` + `points_earned`) ไม่มี column `amount` → r.amount เป็น undefined → sum = 0 เสมอ',
            'แก้: ใช้ wasteSummaryService.getForStudent + savingsSummaryService.getForStudent (view waste_student_summary / savings_student_summary ที่มีอยู่แล้ว) → แสดง total_transactions + total_points_earned + available_points สำหรับ waste, deposit_count + withdraw_count + current_balance สำหรับ savings',
            'AttendanceSummary: เปรียบ status === "มา"/"ขาด"/"สาย" แต่ DB เก็บเป็น English literal "present"/"absent"/"late"/"leave" (ดู AttendanceStatus type) → ทุก condition false → % การมาเรียน = 0% เสมอ',
            'แก้: ใช้ attendanceService.getByStudentDateRange (12 เดือนล่าสุด) + เปรียบเทียบ English literal + เพิ่ม bucket "ลา" เป็นช่องที่ 5 ใน grid',
            'SupportSummary: เปลี่ยน .select("*") (โหลด rows เต็ม) → .select("id", { count: "exact", head: true }) — ลด network payload, type-safe (state: number ไม่ใช่ unknown[])',
            'Lesson learned: component ที่เขียน raw supabase.from() เสี่ยงสูง — schema เปลี่ยน (เช่น migration 018 เปลี่ยน waste จาก kg/baht → items/points) แต่ component ไม่รู้ — service layer จะ catch ด้วย type system ตั้งแต่ compile',
        ],
    },
    {
        version: 'v1.20.0 (Student 360° integration — Phase 4G)',
        date: '',
        badge: 'bg-sky-600',
        items: [
            'จาก data overlap audit พบ student-docs (Phase 4F) duplicate กับ students/score_records/student_special_needs/counseling_records 80-100% — refactor เป็น Student 360° Profile Hub เพื่อใช้ source-of-truth tables ตัวเดียว',
            'Migration 060: student_meal_budget (UNIQUE student+year+period) + RLS is_teacher() + DELETE rows category IN (registry,transcript,support) + UPDATE doc_category_meta.students label เป็น "ภาพรวมนักเรียน 360°"',
            'ยุบ 3 หมวดซ้ำ: STUDENT_DOC_CATEGORIES จาก 6 → 4 (home_visit/health/meal/general) — เลิก registry/transcript/support ที่ duplicate students table',
            'lib/sdqScoring.ts: 25 ข้อ Thai SDQ (5 domain × 5) + reverse-coded items + computeSdqScores + interpretSdqTotal (0-15 ปกติ, 16-19 เสี่ยง, 20-40 มีปัญหา) + interpretDomain cutoffs',
            'Services ใหม่: meal-budget (upsert onConflict student+year+period) + home-visits (photo upload signed 365d) + sdq (upsert onConflict student+year) + student-360 (getProfile aggregate address + listStudents search/classroom filter + listClassrooms)',
            'StudentDocsHub refactor: 6-card category grid → student-first landing (search + classroom Select + grid PersonAvatar) — คลิกนักเรียน → ?id=... → Student360Detail',
            'Student360Detail (10 tabs): โปรไฟล์ (read-only จาก students + link StudentsManagement) / คะแนน+ความดี (External link ไป /admin/dashboard/scores+conduct) / เช็คชื่อ (% present/late/absent คำนวณจาก attendance_records) / ดูแลพิเศษ (special_needs+counseling counts) / เยี่ยมบ้าน (HomeVisit form+timeline+photo) / SDQ (25 ข้อ Likert + real-time domain scoring + history) / อาหาร/นม (per ปี-ภาคเรียน + totals card) / ธนาคาร (waste+savings sum) / ไฟล์แนบ (general category)',
            'No duplicate data: ทุก field profile ดึงจาก students table ตรง ๆ (current_address compose จาก house_no+moo+tambon+amphoe+province) — ไม่มี local copy + แก้ที่ StudentsManagement = sync ทั่วระบบ',
            'Bundle: chunk student-docs ≤ 30 KB gz — reuse PersonAvatar / formatThaiDateFull / shadcn Card/Select/Badge/Table/Dialog',
        ],
    },
    {
        version: 'v1.19.0–1.19.9 (Documents Hub + 6 New Modules)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'ผสานเนื้อหา school-docs.html mockup (15 หมวด) เข้าระบบหลัก — 6 phases, 11 migrations (049-059), build verified ทุก phase',
            'Phase 1: Docs Hub Landing — /admin/dashboard/docs-hub — 15 cat grid + KPI ribbon (urgent/pending/active/meetings/training/outgoing) + Urgent list (incoming ด่วน + outgoing รอลงนาม + leave รออนุมัติ) — chunk 12 KB',
            'Phase 2: Document Tracking Timeline — letter_tracking_logs + DB trigger บน incoming/outgoing/leave + RPC add_tracking_note + TrackingTimeline.tsx (PersonAvatar + Mustache-light note input) ใส่ใน IncomingLetters/OutgoingLetters edit dialog',
            'Phase 3: e-Signature — react-signature-canvas + signatures table + storage bucket signatures + SignaturePad/Dialog/List components — wire LeaveManagement (อนุมัติบังคับลงนาม) + OutgoingLetters (รอลงนาม → ส่งแล้ว)',
            'Phase 4A: Budget — budget_categories + budget_transactions + v_budget_summary VIEW + KpiRibbon (งบ/เบิก/ผูกพัน/คงเหลือ) + progress bar ต่อหมวด',
            'Phase 4B: SAR — sar_standards (seed 3) + sar_indicators + sar_assessments (level 1-5) + sar_evidence_files + bucket sar-evidence (signed 7d)',
            'Phase 4C: ICS — ics_forms ปย.1/ปย.2/ปย.3 + content jsonb (schema-flexible) + 3-column overview + JSON editor',
            'Phase 4D: Action Plan — action_plan_projects + milestones + responsible_staff_id FK (PersonAvatar) + formatThaiDateRange',
            'Phase 4E: Doc Templates — seed 12 ฟอร์ม (หนังสือราชการ/ใบลา/บันทึก/เชิญประชุม/รายงานประชุม/คำสั่ง/ประกาศ/เกียรติบัตร/จดหมายผู้ปกครอง/ทัศนศึกษา/จัดซื้อ/ID Plan) + Mustache-style renderer + window.open print',
            'Phase 4F: Student Documents sub-hub — 6 หมวด (ทะเบียน/ปพ./SDQ/อาหาร/เยี่ยมบ้าน/ดูแลช่วยเหลือ) + student_documents + home_visits + sdq_responses + bucket student-docs (signed 30d)',
            'Phase 5: Hub aggregation — v_recent_documents_unified (10 sources ใน 30 วัน) + v_aggregated_calendar (meetings+training+leave+projects) + RecentActivityFeed component ใส่ใน Hub',
            'Phase 6: SystemOverview versionHistory + final build',
            'Bundle: ทุก module chunk แยก 5-12 KB gzip — total bundle เพิ่มน้อย เพราะ shared docs-hub components reuse ข้าม module',
        ],
    },
    {
        version: 'v1.18.0 (Staff Detail Page — per-teacher training showcase)',
        date: '',
        badge: 'bg-amber-600',
        items: [
            '/staff/:id: เปลี่ยน modal เป็น page เต็ม สำหรับครู+บุคลากรสนับสนุน — Hero (PersonAvatar 32-40 + ribbon ตำแหน่ง + badges วิชา/แผนก/วิทยฐานะ + contact ปุ่มทอง)',
            'ProfileCard: วุฒิ · วิชาเอก · การศึกษา · ประสบการณ์ · extra_info (grid 2 คอลัมน์) — แสดงเฉพาะที่มีข้อมูล',
            'Stats KPI: เกียรติบัตร (amber) + ชั่วโมงรวม (violet) + ประเภท (emerald) — gradient tile palette แต่ละสี',
            'Certificate showcase รายครู: default = Spotlight + Strip + ViewModeSwitcher สลับ 5 modes (Grid/Bento/Spotlight/Polaroid/Timeline) ครบ',
            'CTA gradient gold "ดูประวัติ + เกียรติบัตร →" หลัง flip card ของครู+support → /staff/:id (admin/ผู้บริหาร ยังใช้ modal เดิม เพราะแยก table)',
            'Empty state: ครูที่ไม่มี cert → "ยังไม่มีเกียรติบัตรที่เผยแพร่" + icon Award',
            'DB: VIEW training_per_staff_view (Migration 048) — เปิดเผย staff_id เพื่อ filter รายคน, ยัง anonymize อย่างอื่น (security_invoker)',
            'Service: staffService.getById + trainingPublicService.getByStaff — เรียกขนาน Promise.all',
            'Routing: lazy /staff/:id + PageLoader fallback + SEOHead ด้วยชื่อครู',
        ],
    },
    {
        version: 'v1.17.0 (Training Showcase — multi-view + motion polish)',
        date: '',
        badge: 'bg-fuchsia-600',
        items: [
            'ViewModeSwitcher: 5 modes (Grid + Bento + Spotlight + Polaroid + Timeline) — toggle bar ใน toolbar ของแท็บภาพรวม + public /training-showcase',
            'Bento Grid: 6-col + slot pattern + stat tiles (ชม./รายการ/ครู) แทรกระหว่าง cert — สไตล์ Apple/Notion 2024-25',
            'Spotlight + Strip: cert ใหญ่ + AnimatePresence + auto-rotate 6s + progress bar + thumbnail snap strip ด้านล่าง + pause/play',
            'Polaroid Wall: deterministic rotation hash(id) -4° ถึง +4° + cork-board gradient bg + rose pin + hover straighten + scale + zIndex raise',
            'Timeline Horizontal: snap-x ตามปีพ.ศ. + sticky year markers + ChevronLeft/Right + dot indicators',
            'Framer Motion: whileInView stagger fade-in (delay clamp 0.45s กัน lag list ยาว) + AnimatePresence ใน Spotlight + Polaroid wiggle',
            'CursorFollower (admin only, lg+): PersonAvatar floating ตาม cursor ด้วย useSpring stiffness 350 damping 30 — hidden บน touch/mobile + respect prefers-reduced-motion',
            'Confetti on hover (admin only): canvas-confetti lazy-loaded → trigger เมื่อ hover cert hours ≥ 16 (debounced 5s/id) + origin = cursor position (track global mousemove)',
            'Dark mode toggle: scoped to showcase เท่านั้น (.dark class wrapper) + localStorage persist → ไม่กระทบหน้าอื่น',
            'Dependencies: + canvas-confetti 1.9.4 + @types/canvas-confetti (lazy import — ไม่กระทบ main bundle)',
        ],
    },
    {
        version: 'v1.16.0 (Training — OCR + Charts + Embed widget)',
        date: '',
        badge: 'bg-violet-700',
        items: [
            'OCR auto-fill: ปุ่ม "อ่านอัตโนมัติจากรูป" ใน TrainingManagement form — Tesseract.js lazy-loaded (tha+eng worker) → parse course/date/hours จาก cert image → prefill ฟอร์ม (ครูตรวจก่อน save) + progress indicator',
            'Recharts trend: BarChart รายการต่อปี + Donut สัดส่วนประเภท ใน TrainingShowcase (admin tab + public /training-showcase) — violet palette + Thai tooltip + responsive',
            'TrainingEmbedWidget บน /staff หลัง stats strip — การ์ดสรุปพัฒนาบุคลากร (3 KPI + sparkline 5 ปี + CTA "ดูทั้งหมด") → /training-showcase',
            'Tesseract.js: dynamic import เท่านั้น → ไม่กระทบ main bundle, Thai trained data cache ใน browser หลังโหลดครั้งแรก',
            'CertOCR parser รองรับ: วันที่ไทย (15 มี.ค. 2568), ISO (2025-03-15), DD/MM/YYYY + เดาชื่อหลักสูตรจาก keyword "เรื่อง/หลักสูตร" หรือบรรทัดยาวสุด + ชั่วโมง "N ชั่วโมง/ชม."',
        ],
    },
    {
        version: 'v1.15.0 (Training Showcase — upload + editorial dashboard)',
        date: '',
        badge: 'bg-violet-600',
        items: [
            'แก้ form บันทึกอบรม: certificate_url Input → ImageUpload (school-images/training-certificates/) compressionPreset gallery — admin upload ตรง backward compat ระเบียนเก่ายังแสดงปกติ',
            'หน้า /admin/dashboard/training แท็บใหม่ "ภาพรวม" — Editorial layout (taste-design framework): Hero band slate→violet gradient + 4 KPI (ชม./รายการ/ครู/งบ) + Top 10 ครูพร้อม HoursGauge (ก.ค.ศ. 20 ชม./ปี) + Asymmetric cert grid (lg col-span-2 ทุก 7 ใบ)',
            'Public /training-showcase ใหม่ — aggregated stats ไม่ระบุตัวบุคคล (ผ่าน VIEW training_public_view security_invoker + RPC get_training_public_aggregate ใน migration 047)',
            'Add-ons: Lightbox (yet-another-react-lightbox + Zoom + Captions), Filter ปี/ประเภท/ครู, HoursGauge SVG circular ring (สีตามเปอร์เซ็นต์ rose<amber<emerald), PDF transcript รายบุคคล (print-popup A4 + Sarabun + summary + signoff slots)',
            'src/services/training.service.ts ใหม่ — ปิด gap ที่ component เคยเรียก supabase.from() ตรง (CLAUDE.md rule)',
        ],
    },
    {
        version: 'v1.14.0 (Fast Scanner — FAB + /scan + permission pre-request)',
        date: '',
        badge: 'bg-orange-600',
        items: [
            'หน้า /admin/dashboard/scan ใหม่ — สแกน QR แล้วเลือกระบบในหน้าเดียว: ฝากขยะ / ฝากเงิน / ถอนเงิน → compact form prefilled + แสดงยอดคงเหลือ/แต้มของนักเรียนใน sticky header',
            'FAB (Floating Action Button) สีอ่ำพันมุมขวาล่างบนมือถือ — 1 tap จากทุกหน้า admin/teacher เข้าสแกนทันที (lg:hidden — ซ่อนบน desktop)',
            'Camera permission pre-request: Dialog ขออนุญาตกล้องตั้งแต่ login ครั้งแรก → ตอนกดสแกนกล้องเปิดทันที ไม่ต้องผ่าน native prompt (เก็บ flag ใน localStorage ไม่ถามซ้ำ)',
            'Keyboard shortcut Ctrl+Shift+S เปิด /scan จากทุกหน้า admin — สำหรับ user laptop ที่ใช้ keyboard เป็นหลัก',
            'Quick repeat mode (default ติ๊ก) — บันทึก transaction เสร็จ → reset + เปิด scanner ต่อให้นักเรียนคนถัดไปทันที',
            'Sidebar: เพิ่มเมนู "สแกน QR ด่วน" บนสุดของ section ระบบบริการ (ไม่ adminOnly → teacher login เห็นด้วย)',
            'RLS verified: waste_transactions + savings_transactions มี policy (is_admin() OR is_teacher()) สำหรับ INSERT แล้ว — teacher สแกน+บันทึกได้โดยไม่ต้อง migration',
        ],
    },
    {
        version: 'v1.13.1 (QR Scanner UX: beep + preview + โหมดต่อเนื่อง)',
        date: '',
        badge: 'bg-emerald-700',
        items: [
            'StudentQRScanner: เพิ่ม audio feedback (Web Audio API sine 880Hz 200ms) + haptic vibrate(50ms) ตอน decode สำเร็จ — ครูยืนยันได้โดยไม่ต้องดูจอ',
            'StudentQRScanner: เพิ่มขั้น preview ก่อน prefill — หลัง scan แสดงการ์ดรูปนักเรียน+ชื่อ+ชั้น+เลขที่+รหัส (สีเขียวเด่น) → ครูกด "ยืนยัน" หรือ "สแกนใหม่" กัน scan ผิดคน',
            'Waste/Savings BankManagement: เพิ่ม checkbox "โหมดต่อเนื่อง" — หลังบันทึกรายการสำเร็จเปิด scanner ทันที (เหมาะกับช่วงเช้านักเรียนต่อแถวฝาก)',
            'Scanner lifecycle: stop camera ก่อน fetch student data + รองรับ error case (QR ไม่ตรงนักเรียน) → ปุ่ม "ลองสแกนใหม่"',
        ],
    },
    {
        version: 'v1.13.0 (QR Scan ใช้ร่วม 2 ระบบ + พิมพ์ QR แจกห้อง)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'ขยาย QR Scan flow จากธนาคารขยะ → ใช้ได้ทั้งธนาคารพอเพียง: QR ใบเดียวต่อเด็ก (format kampai-student:{uuid}) สแกนรับขยะหรือฝาก/ถอนเงินได้ทั้งคู่ — ครูไม่ต้องเลือกชั้น+ชื่อด้วยมือ',
            'Refactor: QRScannerDialog → src/components/shared/StudentQRScanner.tsx (shared component) + อัปเดต import ใน WasteBankManagement',
            'SavingsBankManagement: เพิ่มปุ่ม "สแกน QR นักเรียน" สีอ่ำพันในแท็บบันทึก — สแกนแล้วชื่อ/ชั้น prefill อัตโนมัติ + แก้ useEffect ที่เคย reset student_id ทุกครั้งที่ class เปลี่ยน (เก็บ id ไว้ถ้ายังอยู่ในชั้นใหม่)',
            'SavingsBankParentView: เพิ่ม QR card หลัง hero — caption ระบุ "QR ใบเดียวใช้ได้กับธนาคารขยะด้วย" ใช้ format เดียวกับ WasteBankParentView',
            'StudentQRSheet ใหม่: หน้า "พิมพ์ QR ทั้งห้อง" (4×8 grid = 32 QR/A4) เข้าผ่านปุ่มใน /admin/dashboard/students เลือกชั้น → preview → print (เส้นประให้ตัด)',
            'Fix: StudentCard QR format → kampai-student:{uuid} (เดิมเป็น plain UUID — scanner accept ทั้ง 2 แต่ระบุ prefix ป้องกัน QR ระบบอื่นชนกัน)',
            'Lesson: ก่อนสร้าง feature ใหม่ ค้นใน codebase ก่อน — QRScannerDialog + react-qr-code + html5-qrcode มีอยู่ครบแล้ว ใช้ซ้ำ ไม่ต้อง add deps ใหม่',
        ],
    },
    {
        version: 'v1.12.0 (Name + Photo Co-display — Rule 14.13)',
        date: '',
        badge: 'bg-blue-600',
        items: [
            'User audit พบว่าหลายหน้าแสดงชื่อครู/นักเรียนโดยไม่มีรูปคู่กัน (Scores, Attendance report, Conduct dropdown, RecorderSelect, Parent SavingsBank/WasteBank header) — ทำให้แยกคนยาก ชื่อไทยซ้ำกันบ่อย และไม่สอดคล้องกับหน้าที่ถูกแล้ว (HallOfFame, HomeRightSidebar, Staff directory)',
            'เพิ่ม DESIGN.md Rule 14.13 — Name+Photo Co-display: ทุกที่ที่ render ชื่อครู/ผู้บริหาร/นักเรียน ต้องมี avatar คู่กันเสมอ — บังคับใช้ list/table/dropdown/header/leaderboard ห้าม name-only',
            'สร้าง shared primitive: `src/components/shared/PersonAvatar.tsx` (wrapper รอบ shadcn Avatar — 4 sizes xs/sm/md/lg + aria-label + fallback initials อัตโนมัติ) + `src/lib/avatars.ts` (getInitials util ที่ Staff.tsx ก็ import กลับมาใช้แทน duplicate)',
            'แก้ services ที่ขาด photo_url: `staff.service.ts.getRecorderOptions()` SELECT photo_url เพิ่ม + ชนิด RecorderOption ใน `useRecorderOptions` + WasteStudentSummary type เพิ่ม photo_url + student_code ที่ DB view มีอยู่แล้ว — ConductManagement Student interface เพิ่ม photo_url ให้ตรง service',
            'แก้ component HIGH: ScoresManagement (roster + summary table), AttendanceManagement (report row + student management table + absent students dialog), ConductManagement (student dropdown), RecorderSelect (teacher/admin dropdown) — ทั้งหมดใช้ <PersonAvatar size="sm/xs">',
            'แก้ component MEDIUM: SavingsBankParentView header (avatar lg ring amber), WasteBankParentView summary header (avatar md ring emerald), TeacherListManagement (replace raw <img>+custom fallback ด้วย <PersonAvatar>)',
            'อัปเดต CLAUDE.md Hard Rules + DESIGN-COMPONENTS.md (เพิ่ม PersonAvatar spec + กฎ 10a + 13a ใน AI Hard Rules) เพื่อให้ session/AI ใหม่อ่านแล้วได้ context ครบ',
            'Lesson: Person identity = name + photo เป็น single unit — ถ้า DB มี photo_url แต่ component ไม่ render = bug ของ DESIGN discipline ไม่ใช่ feature work ที่ optional',
        ],
    },
    {
        version: 'v1.11.0 (ธนาคารพอเพียง — Premium UX/UI Redesign)',
        date: '',
        badge: 'bg-slate-900',
        items: [
            'User รายงานหลังแก้ contrast 4 รอบ (v1.10.3-6) ว่า "สีฟ้าอ่อนยังจาง ไม่เอา รีดีไซน์ใหม่ทั้งหมด" — root cause ที่เพิ่งเจอ: `src/index.css` line 62-67 ระบุ `--gold` และ `--navy` ทั้งคู่ถูก repurpose เป็นเฉดเขียวล้วน (HSL 142°) ตามคอมเมนต์ "Custom school variables — repurposed as green tones" → ทุกสีอ่อนที่ tint อยู่ในระบบ (amber-50, sky-100, emerald-50) fight กับ theme green ที่ tint อยู่ทุกที่ → ดูจางตลอด',
            'Redesign ทั้ง UX/UI ของธนาคารพอเพียง 5 ส่วน — ใช้ taste-design skill framework (premium banking aesthetic) + แตกจาก green theme: หลัก dark slate (#0F172A) + saturated amber/gold (#F59E0B) + rose-500 สำหรับถอน — สี solid saturated ไม่ใช้ tinted bg/text คู่กันอีกเลย',
            'SaverTierBadge: 6 tiers ใช้ **saturated gradient panels** (Diamond sky→blue, Platinum slate metallic, Gold amber gradient, Silver zinc, Bronze orange gradient, Beginner emerald) + shadow-md + font-bold + tier icon — contrast WCAG AAA ทุกระดับ',
            'SaverPodium: ลำดับ 2-1-3 พร้อม solid panels (1st amber + crown floating ด้านบน, 2nd silver metallic, 3rd bronze) + รูปนักเรียน floating ด้านบน podium + medal emoji + height ลดหลั่น (44/56/40)',
            'Public /savings-bank: complete rewrite — asymmetric hero split (dark slate gradient ซ้าย + amber rotated floating panel ขวา), animated stats row (4 cards พร้อม featured slate-900 card), Hall of Savers podium + timeline rank 4-10, Recent Activity timeline-style (vertical line + dots), Lookup section (slate-900 header card + amber balance hero), How-it-works zigzag asymmetric (ไม่ใช่ 3 equal cards)',
            'Admin SavingsBankManagement: pill tabs (bg-slate-100 container, active bg-slate-900 text-white), Type toggle solid bg ทั้งบล็อก (active deposit = bg-amber-500 text-amber-950 ring-2, active withdraw = bg-rose-500 text-white ring-2, inactive bg-slate-100) — **แก้ปัญหา toggle มองไม่เห็นที่ user ชี้ใน screenshot**, KpiCard (3 ใบ + 1 KpiHero featured slate-900 ขวาสุด), Summary table zebra + accent column colors, History table solid pills + filter chips',
            'SavingsBankParentView: premium dark hero (slate-900 → amber-900 gradient) + Tier badge ใหญ่, balance text-amber-400 5xl-6xl extrabold (high contrast บน dark), pill tabs, history table consistent กับ admin',
            'Homepage Widget: header bg-slate-900 + eyebrow amber-400 + รูป + tier mini, footer link with ArrowRight icon',
            'Lesson 3: ถ้า theme primary เป็นสีหนึ่ง (เขียว) ห้ามใช้สี semantic ที่เป็น family เดียวกัน (emerald) ใน UI ของ context นั้น แม้จะ convention ของ industry ที่ "green = positive money" — ทำให้ blend ทั้งหมด',
            'Lesson 4: tinted bg + tinted text ของสีเดียวกัน (เช่น bg-amber-100 text-amber-700) จะดู "จาง" แม้ contrast ratio ผ่าน WCAG AA — solution คือ **solid saturated bg + white/dark text** (สูตรของธนาคารจริง) แทน tinted-on-tinted',
            'Scoped exception ใน scope ธนาคารพอเพียง: ใช้ Tailwind colors ตรง (slate/amber/rose) แทน theme tokens (bg-card/text-foreground) เพื่อแก้ green-theme-hell — documented ใน commit',
        ],
    },
    {
        version: 'v1.10.4–5 (ธนาคารพอเพียง — รอบ 2 แก้ muted-foreground ที่ยังจาง)',
        date: '',
        badge: 'bg-amber-100',
        items: [
            'User ยังเห็นสีจางที่หน้า /savings-bank หลัง v1.10.3 — รอบแรกแก้แค่ text-color-700 → 900 แต่ยังเหลือ text-muted-foreground อีกมากที่จาง (opacity ~50% เป็นพื้นฐานของ var) โดยเฉพาะบน amber-tinted bg',
            '/savings-bank (Public): Hero subtitle ใหญ่+leaderboard subtitle muted→foreground/75-80 + font-medium, Rank 4-10 circle bg-muted text-muted → bg-amber-200 text-amber-900 bold, class+date row muted→foreground/70, Activity feed note + row class+date muted→foreground/65-70, Activity/History Badges (ฝาก/ถอน) bg /15→/20 + text-700→900 + font-semibold, Lookup section description + result class name muted→foreground/70-75 medium, Lookup balance card bg /10→/15 + label muted→amber-900 semibold + value 700→900, History table header muted→foreground/80 semibold + bg-muted/40→/60, Date/balance_after columns muted→foreground/75 medium, History amount row 700→900 + font-bold, How-it-works step descriptions muted→foreground/75 medium',
            '/parent/savings-bank (SavingsBankParentView): Tab labels font-medium→semibold + inactive muted→foreground/65, Overview body muted→foreground/80 medium, History table ทุกคอลัมน์ + badges + amounts รูปแบบเดียวกัน, Stat label muted→foreground/70 medium',
            'Lesson 2: text-muted-foreground ใน design system นี้คือ ~50% opacity gray — เหมาะกับ "secondary text" บน bg-card สีขาวที่มี space เยอะ แต่ blend ทันทีบน tinted bg (amber/emerald gradient) หรือ small text/labels — ใช้ text-foreground/70-80 + font-medium ดีกว่าสำหรับ text สำคัญ',
        ],
    },
    {
        version: 'v1.10.3 (ธนาคารพอเพียง — แก้ contrast สีฟอนต์จาง — รอบ 1)',
        date: '',
        badge: 'bg-amber-200',
        items: [
            'User รายงาน "สีฟอนต์ของธนาคารพอเพียง มีบางส่วน สีจาง ไม่ตัดกับหลัง" — text 700-level บน bg 50/100-level แม้ผ่าน WCAG AA numerically แต่ผ่านการรับรู้สายตา (similar warm tones blend) ไม่ตัดเด่นเท่าที่ควร',
            'Bump text 700 → 800/900 + บางจุดเพิ่ม font-medium → font-semibold/bold (pattern เดียวกับ commit ef12092 ที่แก้ medal contrast 700→900 ของธนาคารขยะ)',
            'SaverTierBadge.tsx: 6 tier ทั้งหมด — text 700 → 900 (light) + 300 → 200 (dark) + border 300/60 → 400/60 + font-medium → font-semibold',
            'SavingsBank.tsx public: hero eyebrow badge "เศรษฐกิจพอเพียง" 700→900 + font-semibold, CTA "ตรวจสอบของฉัน" amber-700/10 → amber-700/15 + text-amber-800→900 + font-semibold, stat cards (3 ใบ savers/deposits/gold+) ทั้ง icon และ value 700→900 + bg-100→200 + label text-muted-foreground → text-foreground/80 font-medium, leaderboard rank 4-10 700→900, StudentAvatar fallback 700→900, "ขั้นที่" step labels 700→900 + font-bold',
            'HomeRightSidebar SavingsBankWidget: stats row (savers/deposits) 700→900 (amber + emerald), avatar fallback initial 700→900 + border 200→300, rank deposit count 700→900, footer link "ดูธนาคารพอเพียงทั้งหมด" 700→900 + font-medium→semibold',
            'SavingsBankParentView hero card: gradient bg /10 → /15 (เด่นขึ้น) + border /20 → /30, "ยอดเงินสะสมของ" label text-muted-foreground → text-amber-900 font-semibold, balance 700→900, "ยอดคงเหลือปัจจุบัน" sub-label muted → text-amber-800 font-medium, Stat ฝาก/ถอน emerald-700→900, orange-700→900',
            'Lesson learned: text-amber-700 on bg-amber-100 contrast ~6:1 ผ่าน WCAG AA แต่ visual blend ของ warm tones ทำให้ดูจาง — สำหรับ tinted bg ใช้ 800/900 ดีกว่าเสมอ',
        ],
    },
    {
        version: 'v1.10.2 (ธนาคารพอเพียง — เพิ่มเมนูที่ขาดใน 4 จุด)',
        date: '',
        badge: 'bg-amber-300',
        items: [
            'User รายงาน screenshot ของ `/admin/dashboard` หน้า home "ระบบบริการ (3/7)" ไม่มีการ์ด "ธนาคารพอเพียง" — Quick Menu catalog ที่ขับ card grid ใน admin home ยังไม่มี savings-bank registry แม้ sidebar menu จะมีแล้ว',
            'แก้ 4 จุดที่พลาดใน v1.10.0/v1.10.1: (1) `src/lib/quickMenuCatalog.ts` — เพิ่ม savings-bank ในกลุ่ม "ระบบบริการ" + import Wallet icon (2) `src/lib/menuDefaults.ts` — เพิ่ม savings-bank ใน DEFAULT_MENU_ITEMS services dropdown + shift order ของ documents/enrollment + เพิ่ม "Wallet" ใน MENU_ICON_OPTIONS allowlist (3) `src/components/home/HomeLeftSidebar.tsx` — เพิ่ม link ในเมนู sidebar (4) `src/components/Navbar.tsx` — เพิ่มใน serviceLinks (top bar dropdown)',
            'Note: ถ้า admin เคย save menu config ใน DB (school_settings.menu_config) แล้ว → DB ทับ defaults → ต้องเข้า `/admin/dashboard/menu` เพิ่มเอง (by-design) เปลี่ยน defaults ไม่กระทบ data ที่ customize แล้ว',
            'Bundle impact: +1-2 KB (Wallet icon ใน 4 modules ที่ส่วนใหญ่อยู่ใน main bundle)',
        ],
    },
    {
        version: 'v1.10.1 (ธนาคารพอเพียง — Public stats + Leaderboard + Homepage widget)',
        date: '',
        badge: 'bg-amber-400',
        items: [
            'ขยายระบบ "ธนาคารพอเพียง" จาก core (v1.10.0) → ครบเหมือนธนาคารขยะ — public stats / leaderboard / homepage widget',
            'Migration 046: เพิ่ม `deposit_count` + `withdraw_count` ใน VIEW `savings_student_summary` ผ่าน `COUNT(...) FILTER (WHERE transaction_type=...)` — ใช้สำหรับ leaderboard ranking โดยจำนวนครั้งฝาก (ไม่ใช่จำนวนเงิน — privacy)',
            'Ranking metric: **จำนวนครั้งฝาก** (รางวัลวินัย ไม่ใช่ความรวย) + **Tier system 6 ระดับ** (Diamond 100+/Platinum 50+/Gold 25+/Silver 10+/Bronze 3+/Beginner 1+) — เด็กฝาก 1 ครั้ง 5000 บาท ไม่ควรชนะเด็กฝาก 50 ครั้ง 10 บาท',
            'Public `/savings-bank` overhaul: เพิ่ม 4 sections — animated stats (savers/deposits/gold+) + Hall of Savers leaderboard (Top 3 podium + Rank 4-10 + class filter tabs) + Recent activity feed (ไม่แสดงจำนวนเงิน) + Tier badge ใน lookup result — section "ตรวจสอบยอดของฉัน" ยังแสดงยอดได้ (private, คนกรอก code ของตัวเองรู้จัก kid)',
            'Reusable components ใน `src/components/savings/`: `SaverTierBadge` (6 ระดับ + icon + size sm/md/lg) + `SaverPodium` (top 3 visual 2-1-3 พร้อม StudentAvatar fallback)',
            'Homepage widget: `SavingsBankWidget` ใน `HomeRightSidebar.tsx` mirror `WasteBankWidget` — Top 5 รูป+ชื่อ+ชั้น+tier+ครั้งฝาก, สีทอง (border-amber-100) ต่าง green ของขยะ + register ใน Homepage Manager (`BlockPalette.tsx` + `HomepagePreview.tsx`) ให้ admin เปิด/ปิด/เรียงได้',
            'Admin photo catch-up: เพิ่มรูปนักเรียนใน student selector dropdown + transactions list ของ `SavingsBankManagement` (ใช้ pattern เดียวกับ `WasteBankManagement`)',
            'Service helpers: `getSaverTier(depositCount)` + `savingsSummaryService.getLeaderboard(limit)` (sort by deposit_count DESC, tie-break by total_transactions DESC)',
        ],
    },
    {
        version: 'v1.10.0 (ระบบ "ธนาคารพอเพียง" — ฝาก/ถอนเงินจริงสำหรับนักเรียน)',
        date: '',
        badge: 'bg-amber-500',
        items: [
            'ระบบใหม่: ธนาคารพอเพียง (savings bank) — สอนวินัยการออมตามหลักปรัชญาเศรษฐกิจพอเพียง ใช้เงินจริง (บาท) ฝาก/ถอน — ต่างจากธนาคารขยะที่ใช้แต้ม',
            'Migration `045_savings_bank.sql`: ตาราง `savings_transactions` (deposit/withdraw + balance_after snapshot + recorder FK + term tags) + VIEW `savings_student_summary` (cumulative — ไม่ scope ต่อเทอม เพราะออมเงินไม่ reset) + RLS (public SELECT, teacher/admin write) + 2 RPC public: `lookup_savings_balance(code)` + `get_savings_history(code, limit)` (anon executable, pattern เดียวกับ waste-bank)',
            'Service `src/services/savings.service.ts` mirror waste-bank.service.ts (transactions / summary / lookup) — re-export ผ่าน `services/index.ts`',
            'Admin: `src/components/admin/savings-bank/SavingsBankManagement.tsx` single-file 3-tab (บันทึก / สรุปยอด / ประวัติ) + StatCard ยอดรวมโรงเรียน + Export CSV + reuse `TermBanner` จาก waste-bank (ใช้ termService ร่วมกัน)',
            'Parent/Public: `SavingsBankParentView.tsx` (2-tab overview + history) wire เข้า `ParentChildView` ผ่าน `view="savings-bank"` + public page `src/pages/SavingsBank.tsx` (student lookup ด้วย student_code → ยอด + ประวัติ)',
            'Routes: `/savings-bank` (public) + `/parent/savings-bank` (parent) + `/admin/dashboard/savings-bank` (admin) — Admin sidebar menu entry "ธนาคารพอเพียง" (Wallet icon) ใต้ "ธนาคารขยะ"',
            'ข้อกำหนดความปลอดภัย: ไม่มี self-withdraw RPC สำหรับนักเรียนเอง — ถอนต้องผ่านครู/admin บันทึก (เพราะเงินจริงต้องมีคน verify) Validation: ห้ามถอนเกินยอดคงเหลือ (query summary ก่อน mutate)',
        ],
    },
    {
        version: 'v1.9.6 (Hotfix — TDZ ใน charts-vendor ทำให้ทุกหน้าขาว)',
        date: '',
        badge: 'bg-red-500',
        items: [
            '🚨 หลัง deploy v1.9.3 (Bundle Split) + v1.9.5 (WebP) user รายงาน "ทุกหน้าเข้าไม่ได้ หน้าขาวล้วน" — console พ่น `Uncaught ReferenceError: Cannot access \'S\' before initialization at charts-vendor-*.js`',
            'Root cause: `vite.config.ts` line 34 บังคับ recharts + d3-* ให้อยู่ใน chunk `charts-vendor` เดียวกัน แต่ recharts มี circular deps กับ d3-* ภายใน — เมื่อ esbuild minify chunk ลำดับ declarations พังเป็น Temporal Dead Zone (TDZ)',
            'ทำไมหน้า public ก็พัง: `src/components/ui/chart.tsx` (shadcn) import recharts ทาง dep graph → charts-vendor ถูก eager evaluate ตอน main bundle load → TDZ crash → React ไม่ mount → หน้าขาวทั้งระบบ',
            'Fix: ลบบรรทัด `charts-vendor` เดียวออกจาก manualChunks ใน `vite.config.ts` → Vite auto-split recharts กลับเป็น `generateCategoricalChart-*.js` (334 KB) ที่ co-located กับ component ที่ใช้ (WasteBank/Analytics/Saraban) เหมือนก่อน v1.9.3 — ไม่ TDZ',
            'Vendor chunks อื่นในรอบ v1.9.3 (radix/editor/scanner/motion/uppy/form/query/media/dnd/icons/supabase/utils) ปล่อยไว้ — packages เหล่านี้ไม่มี circular deps แบบ recharts',
            'Lesson learned: ก่อนแตก vendor chunk ต้องตรวจว่า package นั้นมี internal circular dep ไหม (recharts โด่งดังเรื่องนี้) — verify ด้วยการ deploy + browser test ไม่ใช่แค่ Vercel state=READY',
        ],
    },
    {
        version: 'v1.9.5 (Logos PNG → WebP — −63% size, ลบ broken SVG stubs)',
        date: '',
        badge: 'bg-teal-500',
        items: [
            'แปลง `public/logos/{garuda,moe,obec}.png` เป็น `.webp` ผ่าน `scripts/optimize-logos.mjs` (sharp, quality 88, alphaQuality 90): garuda 79.1→30.4 KB (−62%), moe 120.9→55.5 KB (−54%), obec 171.1→52.5 KB (−69%) — รวม 371 KB → 138 KB (−63%)',
            'ลบ PNG files เก่า + 3 broken `.svg` stubs ใน `public/logos/` (เป็น HTML error page จาก Wikimedia ตอนที่ download fail ในอดีต ไม่ใช่ SVG จริง) — clean public/ folder, Vercel ไม่ deploy dead asset',
            'Update 10 references จาก `.png` → `.webp` ใน `HomeMainContent.tsx` (7 จุด) + `PartnersManagement.tsx` (3 จุด)',
            '`pnpm optimize:logos` — regenerate WebP ถ้าเปลี่ยน PNG source (PNG ลบไปแล้ว ถ้าจะ regenerate ต้องเอาจาก git history)',
            'WebP browser support: 98%+ (Chrome/Firefox/Safari 14+/Edge) — ใช้ `<img>` ตรงๆ ไม่ต้อง `<picture>` fallback',
        ],
    },
    {
        version: 'v1.9.4 (Production Polish — QueryClient + ErrorBoundary + console.log cleanup)',
        date: '',
        badge: 'bg-rose-500',
        items: [
            'QueryClient defaults (`src/App.tsx`): staleTime 60s + gcTime 5min + retry 1 + refetchOnWindowFocus false — ทุก useQuery ที่ไม่ override จะใช้ค่านี้, ลด refetch ซ้ำเวลา navigate ไป-กลับใน 1 นาที + ไม่ดึงใหม่ทุก tab focus (ครู/แอดมินสลับ tab LINE/Gmail บ่อย ไม่ควรเปลือง bandwidth)',
            'ErrorBoundary (`src/components/ErrorBoundary.tsx`): class component ใหม่ wrap รอบ BrowserRouter — เมื่อ component crash (render error/undefined access/type mismatch) แสดง fallback UI ภาษาไทย + ปุ่ม "โหลดหน้านี้ใหม่" / "กลับหน้าแรก" แทนหน้าขาวทั้งจอ + dev mode แสดง stack trace ช่วย debug',
            'ลบ `console.log` 3 ตัวใน `src/utils/storageUtils.ts` — debug logs ที่ลืมลบ (success/skip storage deletion) — `console.error` ที่เหลือเก็บไว้ เพราะใช้ diagnose error production จริงๆ',
            'ผลกระทบรวม: cache hit rate สูงขึ้น (ลด Supabase egress + UI responsive ขึ้น), white screen of death หายไป (กัน user เห็นหน้าขาวเมื่อ component error), dev console สะอาดขึ้น',
        ],
    },
    {
        version: 'v1.9.3 (Bundle Split — Main Chunk 787KB → 182KB, -77%)',
        date: '',
        badge: 'bg-violet-500',
        items: [
            'ตั้ง `manualChunks` ใน `vite.config.ts` (function form) — แยก vendor chunks 14 ก้อน: react/radix/charts/editor/dnd/motion/uppy/form/query/media/scanner/icons/supabase/utils → main chunk เหลือ 182 KB (gzip 52 KB) จาก 787 KB เดิม',
            'ผลข้างเคียงดี: WasteBankManagement 370KB → 34KB (deps ย้ายไป charts-vendor ที่ shared), RichTextEditor → editor-vendor 249KB ที่ใช้ร่วมกันใน NewsForm+DocumentsManagement (ไม่ดูเหมือนกันอีก)',
            'Browser caching ดีขึ้น: vendor chunks (immutable) cache ยาว, แก้ app code เปลี่ยนแค่ index.js (52KB gzip) แทน 234KB เดิม — repeat visits เร็วขึ้นมาก',
            'Trade-off: First page load มี HTTP requests มากขึ้น (~5-8 chunks parallel) แต่ HTTP/2 multiplexing + Vercel edge caching ทำให้เร็วกว่า monolithic 787KB chunk',
            'เพิ่ม `chunkSizeWarningLimit: 600` ใน build config — สูงสุดตอนนี้คือ charts-vendor (422 KB / gzip 112 KB) — recharts หนัก แต่ lazy-load เฉพาะหน้าที่ใช้',
        ],
    },
    {
        version: 'v1.9.2 (SEO Polish — OG Image + Schema.org JSON-LD)',
        date: '',
        badge: 'bg-sky-500',
        items: [
            'สร้าง `public/og-image.png` ขนาด 1200×630 (navy gradient + gold accent + Sarabun) — Facebook/Twitter/LINE share เห็นรูป preview แล้ว ไม่ใช่กล่องเทาว่างอีก',
            '`scripts/og-image-template.svg` + `scripts/generate-og-image.mjs` — pipeline แปลง SVG → PNG ผ่าน `sharp` (devDep), `pnpm generate:og` regenerate ได้ทุกเมื่อถ้าเปลี่ยน design',
            'Schema.org `EducationalOrganization` JSON-LD ใน 2 จุด: `index.html` (initial crawl static) + `SEOHead.tsx` (runtime dynamic ที่อ่านจาก school_settings — name/description/logo/address/phone/email/social_links) → Google Rich Results / Knowledge Graph มี structured data',
            '`SEOHead.tsx` ปรับ: og:image/twitter:image fallback chain (image prop → school_logo_url → /og-image.png) + บังคับ absolute URL ผ่าน `absoluteUrl()` helper (crawler ที่ไม่ resolve relative URL ก็เจอรูป) + เพิ่ม `noOrgSchema` prop กันชนกับ schema เฉพาะหน้า (เช่น NewsArticle ในอนาคต)',
            '`index.html`: เพิ่ม og:image:width/height (1200×630), `canonical` + og:url ให้เป็น absolute URL — กฎ Open Graph standard',
        ],
    },
    {
        version: 'v1.9.1 (ลบ Theme Toggle — Light Mode Only)',
        date: '',
        badge: 'bg-amber-500',
        items: [
            'ถอด `next-themes` ออกทั้งระบบ — ลบ `ThemeProvider`, `ThemeToggle`, `.dark` CSS vars block, `darkMode: ["class"]` ใน tailwind — เว็บใช้ light mode อย่างเดียวทั้ง public/admin/portal บน desktop + มือถือ',
            'AdminLayout + RolePortalLayout: ลบปุ่ม ☀ สว่าง/มืด/ตามระบบ ทั้ง mobile header + desktop top bar (RolePortal desktop top bar ว่างเลยลบทั้ง div)',
            'sonner.tsx: ตัด `useTheme()` hardcode `theme="light"` — toast ไม่ตามระบบ OS อีก',
            'index.html: เพิ่ม inline script ลบ `localStorage["kampai-theme"]` + `documentElement.classList.remove("dark")` ก่อน React mount — กัน user ที่เคยเลือกโหมดมืดไว้ค้าง class `dark` บน <html>',
            'หมายเหตุ: ระบบ Theme Manager (`useThemeColors` / `RuntimeThemeStyles` / `school_settings.theme_colors`) ไม่ถูกแตะ — admin ยังปรับสี brand (gold/navy) ได้ตามเดิม คนละระบบกับ light/dark toggle',
        ],
    },
    {
        version: 'v1.9.0 (Quick Menu Personalization — เมนูลัดเลือกเองได้)',
        date: '',
        badge: 'bg-indigo-500',
        items: [
            'Dashboard ทั้ง admin (`/admin/dashboard`) และ teacher (`/teacher`) มี Quick Menu ที่ user เลือกเองได้ — กดปุ่ม "จัดการ" เปิด dialog ลากเรียงลำดับ (drag-drop ด้วย @dnd-kit) + เพิ่ม/ลบเมนูจาก catalog ที่จัดกลุ่มตาม section',
            'Migration 025: ตาราง `user_quick_menu_preferences` (compound PK `user_id` + `context`) — รองรับ user คนเดียวที่มีทั้ง admin + teacher context (เก็บแยก row), RLS `auth.uid() = user_id` กัน user เห็น/แก้ของคนอื่น',
            'Component `<QuickMenu context="admin"|"teacher" />` แทน hardcoded section เดิม — responsive grid auto (2/3/4/5 cols), fallback default ids ถ้าไม่มี preference, ใช้ useQuery + useMutation invalidate ตามมาตรฐาน',
            'Catalog: `src/lib/quickMenuCatalog.ts` — รวมเมนู admin 30+ ตัวจัดกลุ่ม (เว็บไซต์/สารบรรณ/บุคลากร/วิชาการ/ข้อมูลโรงเรียน/ระบบบริการ/อื่นๆ/ระบบ) + teacher 4 ตัว — แยกไฟล์เพื่อ reuse + ลดขนาด AdminLayout',
            'Service `quickMenu.service.ts` — get + save (upsert onConflict `user_id,context`) เป็น contract ระหว่าง component กับ DB',
        ],
    },
    {
        version: 'v1.8.9 (Hall of Fame — หอเกียรติยศคนดีคำไผ่)',
        date: '',
        badge: 'bg-yellow-500',
        items: [
            'หน้าสาธารณะ `/hall-of-fame` เปิดให้ผู้มาเยือนดูได้โดยไม่ต้อง login — แสดง leaderboard top 10 (มี podium top 3 พร้อมเหรียญ), แยกรายชั้น (top 3 ต่อชั้น), feed ความดีล่าสุด 20 รายการ — filter ภาคเรียน/ปีการศึกษา + แสดงรูป `students.photo_url` พร้อม Avatar fallback initials',
            'Migration 024: เพิ่ม RLS policy `Public read positive conduct` (FOR SELECT USING type = \'add\') — เปิดเฉพาะคะแนนบวกตามหลัก PDPA ป้องกัน expose การหักคะแนน, policy เดิม `Auth manage conduct_scores` ยังคงเดิม Postgres รวมแบบ OR ผู้ใช้ login ยังจัดการได้ปกติ',
            'Home block `conduct_leaderboard` ใน `HomeMainContent.tsx` — top 5 เทอมปัจจุบัน คลิกไป `/hall-of-fame` (admin จัดผ่าน MobileLayoutManager / Layout Settings เพื่อเพิ่ม block นี้เข้าหน้าแรก)',
            'Service: `conductService.getPublicPositive()` ใหม่ใน `conduct.service.ts` — join `students(name, class, photo_url)`, filter `type=add` + optional semester/year — ใช้ทั้งหน้า hall of fame และ home block',
        ],
    },
    {
        version: 'v1.8.8 (Hero Slides — Image Fit + 16:9 Frame Standardization)',
        date: '',
        badge: 'bg-sky-500',
        items: [
            'Root cause ของปัญหารูป hero ถูก crop: hero frame เป็น `aspect-[16/7]` แต่ admin hint แนะนำ 1920×1080 (16:9) → ทุกรูปที่ user อัปตามมาตรฐานโดน crop ขอบบน-ล่าง ~16% ทุกใบ — แก้ frame เป็น `aspect-[16/9]` ใน `HomeMainContent.tsx:300` ทีเดียวจบ standard upload 1920×1080 แสดงเต็มเป๊ะ',
            'Migration 041: เพิ่ม `image_fit` column บน `hero_slides` (TEXT, default `cover`, CHECK `cover|contain`) สำหรับ edge case ที่ admin อัปรูป portrait/4:3/panorama แล้วต้องการเห็นเต็มใบ',
            'Admin form: dropdown "การแสดงรูป" ระหว่าง ImageUpload กับ "หัวข้อ" ใน `HeroSlidesManagement.tsx` — เลือก "เต็มจอ" (cover) หรือ "พอดีกรอบ" (contain + blurred dimmed backdrop)',
            'Render: ถ้า `image_fit=contain` ใน `HomeMainContent.tsx` heroSection render `<img>` 2 ชั้น — backdrop `object-cover blur-3xl scale-125 brightness-50` + foreground `object-contain` (backdrop ดิ่มแรงให้แยกชัดจาก foreground ไม่กลืน)',
            'Lesson learned: `src/components/HeroSection.tsx` เป็น dead code ไม่ถูก import ที่ public — รอบแรกแก้ผิดไฟล์เสีย commit ฟรี (`37ba80e`) ต้องตามแก้ที่ `HomeMainContent.tsx` (`09070202`). ต่อไปก่อนแก้ component ที่ดูตรงเป้าตามชื่อ — `grep "import.*ComponentName.*from"` ใน `src/pages/` เช็คก่อนเสมอ',
            'Backwards compat: slide ทุกใบ default = `cover` (migration default) → ไม่มี visual change กับ slide เดิม; admin เลือกปรับเฉพาะ slide ที่ต้องการ',
        ],
    },
    {
        version: 'v1.8.7 (Compact Rewards Catalog + Rules 14.10–14.12)',
        date: '',
        badge: 'bg-emerald-500',
        items: [
            'Rewards Catalog refactor — compact hero (`py-5 md:py-7`, headline `text-xl md:text-2xl`), wrap ใน `max-w-7xl mx-auto` ตรงกับ SiteHeader, ลบ tier overview strip + per-tier sections, เปลี่ยนเป็น single grid + sticky category chip filter (เลื่อน horizontal บน mobile)',
            'Mobile fit: grid `grid-cols-2 sm:grid-cols-3 md:grid-cols-4`, chip strip `overflow-x-auto whitespace-nowrap`, ปุ่ม CTA hero ใช้ `size="sm" h-8`',
            'Migration 032 + admin form: เพิ่ม `category` column ใน rewards table (TEXT) + datalist 5 ตัวเลือก (เครื่องเขียน/ขนม/กีฬา/ของเล่น/อื่นๆ) — admin พิมพ์เองได้, public derive distinct values เป็น chip',
            'DESIGN.md เพิ่ม Rule 14.10 (compact spacing) / 14.11 (container constraint, ห้าม container mx-auto) / 14.12 (AI ต้องถามก่อนตัดสินใจสิ่งนอกเหนือคำสั่ง) — battle-tested จาก feedback v1 ที่หน้านี้ล้นกรอบ + กินพื้นที่เกิน',
        ],
    },
    {
        version: 'v1.8.5 (Public Rewards Catalog + Teacher Approval)',
        date: '',
        badge: 'bg-amber-400',
        items: [
            'หน้าแลกรางวัลสาธารณะ /waste-bank/rewards — แสดงรางวัลทั้งหมด auto-bucket ตามคะแนน 4 ระดับ (🌱 0–50 / 🌿 51–150 / 🌳 151–300 / 🏆 301+) นักเรียนกรอกรหัสนักเรียนเพื่อแลกได้เอง ครูอนุมัติทีหลัง',
            'Teacher Portal เพิ่มเมนู "อนุมัติรางวัล" /teacher/rewards-approval — reuse <ClaimsApproval /> component ครูทุกคน (role=teacher) อนุมัติ/ปฏิเสธคำขอแลกรางวัลได้ ไม่ต้องเป็น admin',
            'Migration 031_reward_claim_public_rpc.sql เพิ่ม 2 RPC: lookup_student_balance(code) คืนข้อมูลนักเรียน+แต้มคงเหลือ, claim_reward(code, reward_id) สร้างคำขอ pending — ทั้งคู่ SECURITY DEFINER + grant ให้ anon เพื่อไม่ต้องเปิด INSERT policy บน reward_claims',
            'Components ใหม่: <RewardCard />, <RewardClaimDialog /> (modal 2-step ตรวจรหัส→ยืนยัน), tier auto-bucket helper — design เน้น "เห็นเป้าหมายชัด แลกเองได้"',
            'WasteBank.tsx Hero CTA เพิ่มปุ่ม "ดูรางวัลที่แลกได้" สีทอง คู่กับ "ดูสถิติแบบละเอียด"',
        ],
    },
    {
        version: 'v1.8.4 (Compact Spacing + Staff Card Polish)',
        date: '',
        badge: 'bg-emerald-400',
        items: [
            'Compact Spacing ทุกหน้า public (7 หน้า): Hero py-16/py-6 md:py-8 → py-2 md:py-6, Main sections py-8 md:py-12 → py-4 md:py-8, Contact cards py-12 → py-4 md:py-6 — ลบ section-padding utility ออกแทนด้วย explicit py — ใช้กับ About, AcademicCalendar, Contact, Curriculum, Documents, Events, News',
            'Staff Card Hover Effect ใหม่: เปลี่ยนจาก translateY(-44%) overlay เป็น opacity fade เพื่อให้หน้าเห็นตลอดเวลา + Reveal panel glassmorphism (backdrop-filter blur) + เพิ่มชื่อ/ตำแหน่ง/CTA ใน reveal panel ทั้ง StaffCard และ FeaturedCard',
        ],
    },
    {
        version: 'v1.8.3 (Lean Context — Remove Second-Brain Integration)',
        date: '',
        badge: 'bg-emerald-500',
        items: [
            'CLAUDE.md ลบ section "🧠 ก่อนเริ่มงาน — อ่าน Second Brain" (23 บรรทัด — ตาราง 7 row + กฎ 3 ข้อ) — AI ไม่อ่าน second-brain notes อีก ประหยัด ~700 tokens/session',
            'CLAUDE.md ลบ "เมื่อเสร็จงานใหญ่" section (10 บรรทัด — แนะนำ user อัปเดต Decisions/Lessons/Features/Roadmap) — ไม่ต้องคอมมิตซ้อน 2 repo อีก',
            'CLAUDE.md "Documentation Discipline" table: 7 rows → 3 rows (เก็บเฉพาะ DESIGN.md + DESIGN-COMPONENTS.md + SystemOverview.tsx)',
            'CLAUDE.md "Known Pitfalls" trim: 7 entries เต็มประโยค → 5 bullets สั้น (Dark mode/Vercel/worktree/LINE/CRLF) ลด ~250 tokens',
            'DESIGN.md Rule 14.9 simplified: ตาราง 6 rows → 3 rows + workflow 5 ขั้น → 1 บรรทัด — ลบส่วน second-brain ทั้งหมด',
            '.gitignore เพิ่ม: .claude/skills/, .claude/worktrees/, .agents/, skills/, skills-lock.json — git status ไม่แสดง 9 untracked dirs ทุกครั้ง ประหยัดต่อ command',
            'package.json: เพิ่ม script "build:check" = "vite build 2>&1 | tail -5" — quiet build ไม่กิน token จาก asset list 50+ บรรทัด',
            'CLAUDE.md ขนาดสุดท้าย: 11.2 KB → 9.0 KB (-20%) — รวม v1.8.2 + v1.8.3 ประหยัดจาก 14.3 KB → 9.0 KB (-37% / ~1,500 tokens/session)',
        ],
    },
    {
        version: 'v1.8.2 (Token Diet — Trim CLAUDE.md + Split DESIGN.md)',
        date: '',
        badge: 'bg-emerald-500',
        items: [
            'CLAUDE.md trim: ลบ RTK section (74 lines / ~7KB) ที่ duplicate กับ global ~/.claude/CLAUDE.md → แทนด้วย stub 12 บรรทัด ลิงก์ไป global — ประหยัด ~2,500 tokens/session ทุก session AI ทำงาน',
            'DESIGN.md split (621 → ~440 lines): ย้าย Section 8 (Frontend Components specs) + 9 (Backend Components specs) + 10 (Replacement Mapping table) + 11 (Migration Checklist) + 12 (AI Hard Rules) → ไฟล์ใหม่ DESIGN-COMPONENTS.md',
            'DESIGN.md เก็บเฉพาะ "rules ที่ใช้บ่อย" — palette/contrast/typography (1-7) + Theme Manager SoT (13) + UX Rules 14.1-14.9 + Spacing (15) + Verification Commands (16)',
            'DESIGN-COMPONENTS.md (companion file) = "deep specs" load on-demand เมื่อ implement component / refactor legacy purple — ประหยัด ~3,000 tokens ตอนงาน routine ที่ไม่ต้องแตะ component spec',
            'CLAUDE.md Documentation Discipline table: เพิ่ม row DESIGN-COMPONENTS.md เพื่อระบุชัดเจนว่าเปลี่ยน component spec ต้อง update ที่ไหน (Rule 14.9 compliance)',
        ],
    },
    {
        version: 'v1.8.1 (UX Polish — Mobile Compact + Readable Text + Tappable Cards)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'Home Principal Photo (HomeLeftSidebar): วงกลม → สีเหลี่ยม (rounded-full → rounded-xl), ขยาย w-20 h-20 → w-28 h-28 (+40%), เพิ่ม object-position: top เพื่อโฟกัสหน้า ไม่ crop ออก',
            'Staff Admin Photo (FeaturedCard): mobile portrait aspect-ratio 4/5 (จาก fixed height 240px landscape) + object-position: top — สัดส่วนเดียวกับการ์ดครู',
            'Staff Admin Card Tappable: เพิ่ม onClick={onOpenModal} + cursor pointer บน sd-photo + sd-overlay (ชื่อ/ตำแหน่ง) + sd-reveal "แตะเพื่อดูประวัติ" — เหมือนการ์ดครูทุกใบ',
            'Staff Flip Button: opacity 0→1 (เห็นเสมอ ไม่ต้อง hover), background ขาว → var(--sd-acc) ทอง, ขนาด 28→32px, hover scale 1.12 + shadow stronger — flipped state เปลี่ยนเป็น var(--sd-dk) เขียวเข้ม (clear state feedback)',
            'Staff Mobile Layout: stats grid 2×2 → 1×4 (CSS override 2-col removed) + py-5→py-1.5 + text-2xl→text-lg + label text-[10px] — hero py-6→py-2 + ซ่อน kicker/subtitle (hidden sm:block) + toolbar py-3→py-2 — ลด ~90px ทำให้เห็นรูปการ์ดแรกทันทีที่เปิด',
            'Staff Hover Overlay Readability: hover opacity .35→1 (ไม่จาง) + translateY -28%→-44% (ยกสูงไม่ทับ reveal) + gradient เข้มขึ้น (transparent 30%/.68/.96) + text-shadow alpha .5→.95 + ov-pos opacity .82→.95 + font-weight 600 — อ่านชัดบนรูปสว่าง zoom + full color',
            'About Page Compact (6 sections): section-padding (py-16-24) → py-8 md:py-12 ทุก section + Vision/Mission cards p-8→p-5/6 icon w-14→w-12 mb-6→mb-3 + Philosophy strip py-10→py-6/8 + Stats py-16→py-8 grid-cols-2 md:grid-cols-4 → grid-cols-4 (single row mobile) + GPS/PDCA cards p-8 mb-10→p-5/6 mb-6 + Timeline mb-8→mb-4 + Facilities sm:grid-cols-2 — ลดความสูงรวม ~50-60%',
            'About Color Contrast: text-muted-foreground (HSL 142 20% 42% — เขียวคล้ำดูเป็นน้ำเงินบนพื้นขาว → กลืน) → text-foreground/75-80 + kicker text-accent → text-primary (เขียวเข้ม) + uppercase tracking-widest — ปรับ hierarchy ให้อ่านชัดทุกบรรทัด',
        ],
    },
    {
        version: 'v1.8.0 (Two-Surface Design System + Documentation Discipline)',
        date: '',
        badge: 'bg-emerald-700',
        items: [
            'Two-Surface Design System: แยก palette ของ frontend (airy green+white) กับ backend admin (solid dark slate sidebar + green accent) ใน DESIGN.md ครบ + ลง CSS vars (--admin-bg, --admin-sidebar, --admin-accent ฯลฯ) + Tailwind tokens',
            'Theme Manager (/admin/dashboard/theme): Single Source of Truth สำหรับสีทั้งเว็บ — hex input + native color picker + live preview + RuntimeThemeStyles inject CSS vars ลง :root → public site เปลี่ยนสีโดยไม่ต้อง rebuild',
            'Menu Manager (/admin/dashboard/menu): DnD reorder menu items + group เป็น dropdown (parent/child) + จัดสี navbar (bg/text/active/hover) + font weight + font size — SiteHeader อ่านจาก useMenuConfig() hook (school_settings.menu_config JSON)',
            'Admin Backend Palette Refactor (~28 ไฟล์): AdminLayout sidebar เป็น dark slate `bg-admin-sidebar` ตลอด + ลบ purple/violet/indigo/fuchsia/pink ทั้งหมดจาก admin (sed batch replace 16 ไฟล์ + แก้ 8 หน้า frontend manually) — `grep purple|violet|indigo|fuchsia|pink-[0-9] src/` = 0 matches',
            'Compact Hero Sections (9 หน้า public): staff/about/waste-bank/curriculum/students/news/contact + calendar (AcademicCalendar) + events ลด hero จาก ~280-400px เหลือ ~96-128px (60-70% ลด) + standard pattern เดียวกัน (`bg-primary py-6 md:py-8`) + ไม่มี gradient (Rule 14.1) — Staff เลิกใช้ navy palette + AcademicCalendar เลิก `pt-32` + gradient',
            'DESIGN.md v2: เพิ่ม 9 UX Rules (14.1-14.9) สรุปจาก bug ที่เคยเจอ ห้ามทำซ้ำ — gradients/contrast/footer spacing/Theme Manager SoT/Menu Manager SoT/theme toggle scope/documentation discipline + renumber duplicate section 13 → 15 (Spacing) + 16 (Verification)',
            'Documentation Discipline (Rule 14.9): ทุก commit + deploy ต้อง sync DESIGN.md + SystemOverview versionHistory + second-brain (Features/Roadmap/Lessons Learned) ในคอมมิตเดียวกัน — ป้องกันเอกสารหลุด',
            'Quick Fixes: typo "ลังรูปภาพ" → "คลังรูปภาพ" + ลบ ThemeToggle จาก SiteHeader (public ใช้ light mode เท่านั้น) + Gallery widget query gallery_albums → news.cover_image → placeholder UI (ลบ Unsplash CDN ที่ block ได้)',
            'SiteHeader: ลบปุ่ม "สมัครเรียน" ออกจาก navbar (desktop CTA + mobile drawer footer) — user จะวางใน left/right home sidebar block เอง — ทำให้ menu items มีพื้นที่ขยายเต็ม navbar (ลบ `ml-auto` wrapper)',
        ],
    },
    {
        version: 'v1.7.0 (Admin Audit Remediation)',
        date: '',
        badge: 'bg-teal-700',
        items: [
            'Phase 1 — Dead Code Removal: ลบ Puck PageBuilder (PageBuilder.tsx + puck-config.tsx + @measured/puck dependency) + ลบ contact_fax ออกจาก hook (ไม่มี UI ใช้เลย)',
            'Phase 2 — Hero Slides Consolidation: ย้าย slide_interval setting ไปอยู่ใน HeroSlidesManagement (canonical home) + ลบ duplicate CRD section ออกจาก SettingsManagement (~134 lines) + เพิ่ม shortcut link แทน',
            'Phase 3 — SettingsManagement Decomposition: แยก 1,068-line God component เป็น 6 sub-sections (GeneralSection, HeroSection, VisionMissionSection, AboutCurriculumSection, ContactSection, FooterSection) — SettingsManagement เหลือ ~115 lines เป็น coordinator เท่านั้น',
            'Phase 4 — Custom PageBuilder: สร้าง PageBuilderManager ใหม่ทั้งหมด (zone-based DnD, 5 block types: text/image/banner/stats/map) + PageBlockRenderer สำหรับ public pages + เชื่อม About/Contact pages ให้ render custom blocks',
            'Lesson Learned: grep ก่อนลบ field เสมอ — google_maps_embed ที่ดูเหมือน dead แต่ Contact.tsx ใช้อยู่จริง',
        ],
    },
    {
        version: 'v1.6.1 (Dev Workflow — CLAUDE.md + Second Brain Integration)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'เพิ่ม CLAUDE.md ที่ root project: รวมกฎ coding 8 หมวด (data access, styling, forms, auth, RLS, pages, naming, shadcn) — ให้ Claude session ใหม่ทำงานตาม convention ได้ทันที',
            'Second Brain Routing: CLAUDE.md ชี้ให้ Claude อ่าน Obsidian second-brain ก่อนเริ่มงาน — แยกตามประเภท (Decisions, Lessons Learned, Features, Roadmap, RLS Patterns) ไม่ต้อง re-discover ทุก session',
            'RTK (Rust Token Killer) Integration: ระบุ command ทั้งหมดที่ต้อง prefix ด้วย rtk (pnpm, tsc, lint, gh, git, ls/grep/find) — ประหยัด token 60-90% ต่อ command',
            'Known Pitfalls Section: 7 กับดักที่เคยเจอ (Dark Mode hardcode, Vercel webhook หลุด, Windows CRLF, worktree cwd, Edit/Read order, React Quill warning, LINE Notify deprecated) — ไม่ต้องเสียเวลา debug ซ้ำ',
            'Closing Loop: CLAUDE.md สั่งให้ Claude เตือน user อัปเดต second-brain หลังงานใหญ่ → knowledge base เติบโตต่อเนื่องอัตโนมัติ',
        ],
    },
    {
        version: 'v1.6.0 (Waste Bank Refactor — Items + Points + Rewards)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'เลิกชั่งน้ำหนัก/แลกเงิน: เปลี่ยนเป็นนับเป็น "จำนวนชิ้น" + สะสม "แต้ม" (ขวดพลาสติกเล็ก 1 แต้ม, ขวดพลาสติกใหญ่ 2 แต้ม, ขวดแก้ว 3 แต้ม, กระป๋อง 2 แต้ม) — เด็กวัดน้ำหนักยาก + ไม่ควรให้จ่ายเงินนักเรียน',
            'ระบบแลกรางวัล: ครูอัพรางวัล (รูป + จำนวนแต้ม + stock) → เด็ก claim ผ่าน Parent Portal → ครูอนุมัติ/ปฏิเสธ — มี audit log ครบ',
            'QR Code Flow: นักเรียนโชว์ QR ใน Parent Portal → ครูสแกนด้วยกล้อง (html5-qrcode) → เปิดฟอร์มพร้อมชื่อ prefilled → บันทึกจำนวนชิ้น → แต้มเพิ่มอัตโนมัติ',
            'DB ใหม่: waste_transactions (quantity + points_earned), waste_categories (points_per_item), rewards + reward_claims — migration 025 ล้างข้อมูลเก่าแล้วสร้างใหม่ (schema สะอาด)',
            'Storage bucket "rewards" (public read, admin+teacher write) สำหรับรูปรางวัล',
            'หน้า Admin เพิ่ม 2 tabs: "รางวัล" (CRUD + upload) และ "คำขอแลกรางวัล" (อนุมัติ/ปฏิเสธพร้อมเหตุผล)',
            'หน้า Parent: QR display + แต้มคงเหลือ + catalog รางวัล + ประวัติฝากขยะ + ประวัติแลกรางวัล',
            'หน้าสาธารณะ /waste-bank: Hall of Fame เปลี่ยนเป็น แต้มสะสม/จำนวนชิ้น/จำนวนครั้ง (ไม่มี ฿ อีกต่อไป)',
        ],
    },
    {
        version: 'v1.5.0 (UX/UI Beautification — Sprint 1)',
        date: '',
        badge: 'bg-slate-600',
        items: [
            'Dark Mode + Theme Switcher: next-themes provider + Sun/Moon/System dropdown ใน Admin/Portal/Public header ทั้งหมด — บันทึก preference ตาม user + follow OS preference',
            'Framer Motion เปิดตัวครั้งแรก: Homepage Hero stagger entrance, News grid scroll reveal, Countdown pulse, Stats counter animation, Gallery hover zoom — พร้อม MotionConfig reducedMotion="user" (a11y)',
            'Skeleton Loaders Library: 8 preset (CardSkeleton/TableSkeleton/ListSkeleton/StatSkeleton/HeroSkeleton/FormSkeleton/ChartSkeleton/PageSectionSkeleton) — migrate 7 admin pages จาก "กำลังโหลด..." เป็น shimmer',
            'EmptyState Component + 6 Inline SVG Illustrations: ใช้ currentColor + text-primary ให้ปรับตาม dark/light อัตโนมัติ — migrate 6 จุดใน FacilitiesManagement/ParentChildView/TeacherSchedule/AttendanceManagement',
            'PageLoader upgrade: pulse + spin + logo placeholder แทน spinner เปล่า — ดูนุ่มกว่าเดิม',
        ],
    },
    {
        version: 'v1.4.0 (Security + Notifications + Teacher/Parent Portals)',
        date: '',
        badge: 'bg-rose-600',
        items: [
            'Security Hardening: RLS policies ครอบคลุม 45 tables + helper functions (auth_role, is_admin, is_teacher) — ปิดช่องโหว่ "Allow public full access" บน staff/students/administrators และ sensitive tables ทั้งหมด',
            'Notification Center: ระบบแจ้งเตือน Realtime ในหน้า Admin (Bell icon + Unread badge) — trigger อัตโนมัติเมื่อมีใบสมัคร/ข้อความ/คำขอลา + มีหน้ารวมแจ้งเตือนทั้งหมด',
            'Real Analytics (แทน Mock): Device Breakdown, Peak Hours, Traffic Sources ใช้ข้อมูลจริงจาก page_views.user_agent + referrer',
            'Portal ครู: Dashboard, ตารางสอน, เช็คชื่อ, บันทึกคะแนน — กรองข้อมูลเฉพาะห้องที่สอน (/teacher/*)',
            'Portal ผู้ปกครอง: ดูการมาเรียน, ผลการเรียน, ความประพฤติ, ธนาคารขยะ ของลูก (read-only, /parent/*)',
            'Smart Login Redirect: admin → /admin/dashboard, teacher → /teacher, parent → /parent ตาม role ใน user_roles',
            'UserRolesManagement ขยาย: เพิ่ม role "parent" + link กับ students/staff',
            'Migrations 022/023/024: user_roles + staff_id/student_id linking, notifications + triggers + Realtime publication, page_views.user_agent',
        ],
    },
    {
        version: 'v1.3.1 (Export + แจ้งผู้ปกครอง + Analytics ขยาย)',
        date: '',
        badge: 'bg-sky-600',
        items: [
            'Export CSV + พิมพ์รายงาน: เช็คชื่อนักเรียน, คะแนนผลการเรียน, ธนาคารขยะ — รองรับ UTF-8 BOM สำหรับ Excel ภาษาไทย',
            'แจ้งผู้ปกครองเมื่อนักเรียนขาดเรียน: Dialog แสดงรายชื่อ + เบอร์โทรผู้ปกครอง + SMS template พร้อม Copy to clipboard',
            'Analytics Dashboard ขยาย: Device Breakdown (Donut PieChart), Peak Hours BarChart, Traffic Sources progress bars',
            'Countdown เปิดเทอม Real-time: นับถอยหลังเปิดเทอม 1 (16 พ.ค.) / เปิดเทอม 2 (1 พ.ย.) live ทุก 1 วินาที บนหน้าแรก',
            'เพิ่ม Utility Library: src/lib/export.ts — downloadCSV() + printTable() ใช้ร่วมกันได้ทุก module',
        ],
    },
    {
        version: 'v1.3.0 (ฝ่ายวิชาการ + DB ครบชุด)',
        date: '',
        badge: 'bg-emerald-600',
        items: [
            'ระบบฝ่ายวิชาการครบชุด 7 โมดูล: ตารางสอน (Grid 5×8 คาบ), แผนการสอน, สื่อการสอน, ปฏิทินวิชาการ, นักเรียนพิเศษ, แนะแนว, นิเทศชั้นเรียน',
            'Migration 021: 7 ตารางใหม่ — class_schedules, lesson_plans, teaching_materials, academic_calendar, student_special_needs, counseling_records, supervision_records',
            'Migration 019 (สารบรรณ) + 020 (HR): เชื่อมต่อ UI ที่มีอยู่แล้วเข้ากับฐานข้อมูลจริง — incoming_letters, outgoing_letters, meetings, orders_announcements, leave_requests, pa_assessments, training_records',
            'เพิ่ม WasteBankWidget: อันดับ Top 5 นักเรียนธนาคารขยะ (พร้อมเหรียญ 🥇🥈🥉) บนหน้าแรก Right Sidebar',
            'เพิ่ม Menu ฝ่ายวิชาการ ใน Admin Sidebar และ Route /admin/dashboard/academic',
        ],
    },
    {
        version: 'v1.2.5 (Mobile Layout Manager)',
        date: '',
        badge: 'bg-slate-500',
        items: [
            'เพิ่ม Mobile Layout Manager แยกการจัดการหน้าแรกสำหรับมือถือออกจาก Desktop โดยเฉพาะ',
            'รองรับการลากเพื่อเรียงลำดับใหม่ (Drag & Drop) และระบบเปิด/ปิดการแสดงผล (Toggle) แบบเจาะจงเฉพาะมุมมองมือถือ',
            'เพิ่มหน้าจอจำลอง (Phone Mockup Preview) เพื่อให้ Admin เห็นภาพรวมเนื้อหาแบบ Real-time',
        ],
    },
    {
        version: 'v1.2.4 (Responsive & Mock Data)',
        date: '',
        badge: 'bg-amber-500',
        items: [
            'แก้ไขบั๊กหน้าเว็บล้นกรอบ (Horizontal Overflow) ทั้งบน Desktop และ Mobile โดยใช้ overflow-x-hidden และ flex-wrap',
            'ฝังข้อมูลจำลอง (Mock Data & Dummy Images) บนระบบ HomeBlocks เพื่อให้ Layout แสดงผลสมบูรณ์แม้ฐานข้อมูลจะว่างเปล่า',
            'เพิ่มความเสถียรของการ Wrap ตัวอักษรและบรรทัด ป้องกันข้อความยาวดันหน้าเว็บเสียทรง',
        ],
    },
    {
        version: 'v1.2.3 (OBEC E-Services)',
        date: '',
        badge: 'bg-emerald-500',
        items: [
            'เพิ่ม Block "ระบบสารสนเทศบุคลากร" (E-Services & OBEC Systems) สำหรับเชื่อมโยงระบบของ สพฐ.',
            'รองรับระบบที่จำเป็นระดับประถม: DMC, Thai School Lunch, CCT, School MIS, EMIS, OBEC Asset, AMSS++, DPA',
            'ออกแบบ UI Grid แบบ Interactive พร้อม Icon แยกเฉดสีตามประเภทการใช้งาน',
        ],
    },
    {
        version: 'v1.2.2 (Hover Sync & Two-way Binding)',
        date: '',
        badge: 'bg-slate-500',
        items: [
            'Two-way Hover Sync: เลื่อนเมาส์ที่พรีวิวด้านขวา เมนูด้านซ้ายจะสลับโซนตามอัตโนมัติ',
            'Auto Scroll: ชี้เมาส์เมนูด้านซ้าย พรีวิวด้านขวาจะเลื่อน (scroll) ไปหาบล็อคทันที',
        ],
    },
    {
        version: 'v1.2.1 (Layout Sync & Hotfix)',
        date: '',
        badge: 'bg-green-500',
        items: [
            'Cross-Zone Render Sync: ปรับลอจิกหน้าเว็บหลักให้รองรับการสลับบล็อคข้ามคอลัมน์ 100% ไม่ล็อคตำแหน่งเดิมอีกต่อไป',
            'Layout Initialization Fix: แก้บั๊กระบบหลังบ้านหวังดีเกินไป (ดันลบตัวที่ย้ายโซนแล้วดึงกลับคืนที่เดิม) เซฟแล้วพรีวิวไม่เด้งพังแล้ว',
        ],
    },
    {
        version: 'v1.2.0 (Interactive Layout)',
        date: '',
        badge: 'bg-teal-500',
        items: [
            'Cross-Zone Movement: ทะลุข้อจำกัดด้วยเมนู "ย้ายโซน" ย้ายบล็อคระหว่างคอลัมน์ได้อย่างอิสระ',
            'Interactive Live Preview: ระบบใช้เมาส์ลากบล็อคจากเครืองมือ ไปวางในจอพรีวิว (Drag to Drop) ได้เลย',
        ],
    },
    {
        version: 'v1.1.0 (Visual Homepage & Performance)',
        date: '',
        badge: 'bg-teal-500',
        items: [
            'Visual Homepage Layout Manager: ระบบลากวางหน้าแรก 3 คอลัมน์ + Live Preview',
            'Architecture Refactor: เปลี่ยนเป็น Route-based Lazy Loading โหลดเร็วขึ้น 75%',
            'Stability Fix: ระบบ Graceful Fallback ดักจับ 500 Error ของฐานข้อมูล',
            'เพิ่มปุ่ม Export ไฟล์รูปแบบต่างๆ บนหน้าภาพรวมระบบ'
        ],
    },
    {
        version: 'Page Builder v2',
        date: '',
        badge: 'bg-blue-500',
        items: [
            'เพิ่ม 8 blocks ใหม่: HeadingBlock, SpacerBlock, AnnouncementBlock',
            'StatisticsBlock, VideoBlock, QuickLinksBlock, EventsBlock, DocumentsBlock',
        ],
    },
    {
        version: 'Attendance Sprint 3',
        date: '',
        badge: 'bg-teal-500',
        items: [
            'เพิ่มรูปภาพนักเรียนในระบบเช็คชื่อ',
            'Tab รายงานรายบุคคล (Individual Report)',
        ],
    },
    {
        version: 'Waste Bank Sprint 2',
        date: '',
        badge: 'bg-green-500',
        items: [
            'เชื่อมต่อ Waste Bank กับฐานข้อมูลนักเรียน',
            'Student selector + Photo avatar + student_id FK',
        ],
    },
    {
        version: 'HR System',
        date: '',
        badge: 'bg-orange-500',
        items: [
            'ระบบงานบุคคล: การลา, การอบรม',
            'PA Assessment (ประเมินผลงาน)',
        ],
    },
    {
        version: 'Saraban System',
        date: '',
        badge: 'bg-emerald-500',
        items: [
            'ระบบสารบรรณ Phase 1+2',
            'หนังสือรับ-ส่ง, คำสั่ง/ประกาศ, บันทึกการประชุม',
        ],
    },
    {
        version: 'Student Management',
        date: '',
        badge: 'bg-amber-500',
        items: [
            'ฐานข้อมูลนักเรียนรายบุคคล',
            'ระบบเช็คชื่อนักเรียน',
        ],
    },
    {
        version: 'Page Builder v1',
        date: '',
        badge: 'bg-slate-500',
        items: [
            'Visual Page Editor ด้วย Puck',
            'HeroBlock, NewsGridBlock, GalleryBlock, ContactBlock',
        ],
    },
    {
        version: 'Gallery & Media',
        date: '',
        badge: 'bg-yellow-500',
        items: [
            'เปลี่ยนเป็น react-photo-album + lightbox',
            'อัพโหลดโลโก้โรงเรียน + ภาพ Hero',
        ],
    },
    {
        version: 'Initial Launch',
        date: 'เริ่มต้น',
        badge: 'bg-gray-500',
        items: [
            'โครงสร้างหลัก: ข่าว, กิจกรรม, แกลเลอรี่, บุคลากร, หลักสูตร, ติดต่อ',
            'Admin Dashboard + Supabase + Vercel deployment',
        ],
    },
];

const usage = indexUsage(versionHistory);
const exportData = {
    project: {
        name: 'kampai-school',
        version: SYSTEM_OVERVIEW_META.version,
        live: SYSTEM_OVERVIEW_META.productionUrl,
        repository: 'github.com/solamon2525/kampai-school',
        hosting: 'Vercel (SPA)',
        database: `Supabase (PostgreSQL) — ${SYSTEM_OVERVIEW_META.database.tables} tables · ${SYSTEM_OVERVIEW_META.database.views} views`,
        primaryLanguage: 'TypeScript + PLpgSQL',
        frontend: 'React 18.3 + Vite 5',
        auth: 'Supabase Auth + RLS',
        edgeFunctions: 'Deno (Supabase)',
        currentFocus: 'Phase 16 ops (teacher adoption + soft-gap review)',
    },
    techStack,
    featureGroups: featureGroups.map(g => ({ category: g.label, features: g.features })),
    featureCatalog: featureCatalog.map((d) => ({
        id: d.id,
        label: d.label,
        summary: d.summary,
        features: d.features,
    })),
    longTermPlan,
    featureCatalogStats,
    database: {
        totalTables: SYSTEM_OVERVIEW_META.database.tables,
        totalViews: SYSTEM_OVERVIEW_META.database.views,
        rlsTables: SYSTEM_OVERVIEW_META.database.rlsTables,
        appliedMigrations: SYSTEM_OVERVIEW_META.database.appliedMigrations,
        migrationFiles: SYSTEM_OVERVIEW_META.database.trackedMigrationFiles,
        latestProductionMigration: SYSTEM_OVERVIEW_META.database.latestProductionMigration,
        latestRepositoryMigration: SYSTEM_OVERVIEW_META.database.latestRepositoryMigration,
        verifiedDate: SYSTEM_OVERVIEW_META.verifiedDate,
        verifiedIsoDate: SYSTEM_OVERVIEW_META.verifiedIsoDate,
        engine: 'PostgreSQL via Supabase',
        security: `RLS enabled ${SYSTEM_OVERVIEW_META.database.rlsTables}/${SYSTEM_OVERVIEW_META.database.tables} tables`,
        groups: dbGroups,
        note: 'ตัวเลข schema เป็น snapshot จาก production ตามวันที่ตรวจ; KPI Phase 16 โหลดสดเมื่อเปิดหน้า กลุ่มด้านล่างเป็น inventory หลัก ไม่ dump ทุกตาราง',
    },
    roadmap: roadmap.map(r => ({ title: r.title, description: r.desc })),
    sprintPlan: sprintPlan.map(s => ({ sprint: s.sprint, duration: s.duration, goal: s.goal, items: s.items })),
    mediaRoadmap,
    versionHistory: versionHistory.map((v, i) => ({
        version: v.version, title: v.title, date: v.date, changes: v.items,
        skills: usage.releases[i].ids, skillSource: usage.releases[i].source,
    })),
    exportedAt: new Date().toISOString(),
};

const generateMarkdown = () => {
    const lines: string[] = [];
    lines.push('# ภาพรวมระบบ — kampai-school');
    lines.push(`\n> Generated: ${new Date().toLocaleString('th-TH')}\n`);

    lines.push('## ข้อมูลโปรเจค');
    Object.entries(exportData.project).forEach(([k, v]) => lines.push(`- **${k}**: ${v}`));

    lines.push('\n## เทคโนโลยีที่ใช้');
    lines.push('\n### Frontend');
    techStack.frontend.forEach(t => lines.push(`- **${t.name}** — ${t.desc}`));
    lines.push('\n### Backend & Database');
    techStack.backend.forEach(t => lines.push(`- **${t.name}** — ${t.desc}`));
    lines.push('\n### Deployment');
    techStack.deployment.forEach(t => lines.push(`- **${t.name}** — ${t.desc}`));

    lines.push('\n## บทสรุปฟีเจอร์ทั้งระบบ');
    lines.push(
        `> ${featureCatalogStats.domains} โดเมน · ${featureCatalogStats.features} ฟีเจอร์ (live ${featureCatalogStats.live} / partial ${featureCatalogStats.partial} / deferred ${featureCatalogStats.deferred})`,
    );
    featureCatalog.forEach((d) => {
        lines.push(`\n### ${d.label}`);
        lines.push(d.summary);
        d.features.forEach((f) => {
            const st = f.status ?? 'live';
            const extend = f.canExtend ? 'พัฒนาต่อได้' : 'ยังไม่ขยาย / รอภายนอก';
            lines.push(`\n#### ${f.name} [${st}]`);
            lines.push(`- **มีไว้ทำอะไร:** ${f.purpose}`);
            lines.push(`- **${extend}**${f.extendNote ? ` — ${f.extendNote}` : ''}`);
            if (f.ideas12m.length) {
                lines.push('- **ไอเดีย ~1 ปี:**');
                f.ideas12m.forEach((i) => lines.push(`  - ${i}`));
            }
            if (f.ideas24m?.length) {
                lines.push('- **ไอเดีย ~2 ปี:**');
                f.ideas24m.forEach((i) => lines.push(`  - ${i}`));
            }
        });
    });

    lines.push('\n## แผนพัฒนาระยะยาว 1–2 ปี');
    longTermPlan.forEach((y) => {
        lines.push(`\n### ${y.label}`);
        y.themes.forEach((t) => {
            lines.push(`\n#### ${t.title}`);
            t.items.forEach((i) => lines.push(`- ${i}`));
        });
    });

    lines.push('\n## ฐานข้อมูล');
    lines.push(`- **Tables**: ${exportData.database.totalTables}`);
    lines.push(`- **Views**: ${exportData.database.totalViews}`);
    lines.push(`- **RLS tables**: ${exportData.database.rlsTables}/${exportData.database.totalTables}`);
    lines.push(`- **Applied migrations (production)**: ${exportData.database.appliedMigrations}`);
    lines.push(`- **Tracked migration files (Git)**: ${exportData.database.migrationFiles}`);
    lines.push(`- **Latest production migration**: ${exportData.database.latestProductionMigration}`);
    lines.push(`- **Latest repository migration**: ${exportData.database.latestRepositoryMigration}`);
    lines.push(`- **Verified**: ${exportData.database.verifiedDate}`);
    lines.push(`- **Engine**: PostgreSQL via Supabase`);
    lines.push(`- **Security**: RLS enabled`);
    lines.push(`- **Note**: ${exportData.database.note}`);
    dbGroups.forEach(g => {
        lines.push(`\n### ${g.label}`);
        g.tables.forEach(t => lines.push(`- \`${t}\``));
    });

    lines.push('\n## Roadmap — สิ่งที่ยังทำต่อได้');
    roadmap.forEach(r => lines.push(`- **${r.title}**: ${r.desc}`));

    lines.push('\n## แผนพัฒนาต่อ (Sprint Plan)');
    sprintPlan.forEach(s => {
        lines.push(`\n### ${s.sprint} — ${s.duration}`);
        lines.push(`> 🎯 ${s.goal}`);
        s.items.forEach(i => lines.push(`- ${i.icon} **${i.title}** (${i.effort}) — ${i.stack}`));
    });

    const statusLabel: Record<string, string> = { done: 'เสร็จ', pending: 'รอ', 'in-progress': 'กำลังทำ' };
    lines.push('\n## Roadmap คลังสื่อ+ใบงาน (Phase 11–16)');
    lines.push(`> ${mediaRoadmap.baseline}`);
    lines.push(`> ${mediaRoadmap.target}`);
    mediaRoadmap.phases.forEach(p => {
        lines.push(`\n### ${p.phase} — ${p.duration} [${statusLabel[p.status] ?? p.status}]`);
        lines.push(`> 🎯 ${p.goal}`);
        p.items.forEach(i => lines.push(`- ${i}`));
    });

    lines.push('\n## ประวัติการอัพเดท');
    versionHistory.forEach((v, index) => {
        const record = usage.releases[index];
        lines.push(`\n### ${v.version}${v.date ? ` (${v.date})` : ''}`);
        if (v.title) lines.push(v.title);
        lines.push(`สกิล · ${record.ids.join(', ') || (v.skills ? 'ไม่ได้ใช้' : 'ไม่มีบันทึก')} (${record.source})`);
        v.items.forEach(i => lines.push(`- ${i}`));
    });

    return lines.join('\n');
};

const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
};

const OpsQueryState = ({
    isLoading,
    isError,
    error,
    onRetry,
    children,
}: {
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    onRetry: () => void;
    children: ReactNode;
}) => {
    if (isLoading) {
        return <p className="text-sm text-muted-foreground">กำลังโหลด…</p>;
    }
    if (isError) {
        return (
            <div className="space-y-1.5" role="alert">
                <p className="text-sm font-medium text-destructive">โหลดข้อมูลไม่สำเร็จ</p>
                {error instanceof Error && (
                    <p className="text-xs text-muted-foreground break-words">{error.message}</p>
                )}
                <Button variant="outline" size="sm" className="h-7 gap-1.5" onClick={onRetry}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    ลองใหม่
                </Button>
            </div>
        );
    }
    return <>{children}</>;
};

export const SystemOverview = () => {
    const [copied, setCopied] = useState(false);
    const [featureQuery, setFeatureQuery] = useState('');

    const statusLabel: Record<FeatureStatus, string> = {
        live: 'ใช้งานจริง',
        partial: 'บางส่วน',
        deferred: 'เลื่อนไว้',
    };

    const filteredCatalog = useMemo(() => {
        const q = featureQuery.trim().toLowerCase();
        if (!q) return featureCatalog;
        return featureCatalog
            .map((d) => ({
                ...d,
                features: d.features.filter(
                    (f) =>
                        f.name.toLowerCase().includes(q) ||
                        f.purpose.toLowerCase().includes(q) ||
                        (f.extendNote ?? '').toLowerCase().includes(q) ||
                        f.ideas12m.some((i) => i.toLowerCase().includes(q)) ||
                        (f.ideas24m ?? []).some((i) => i.toLowerCase().includes(q)),
                ),
            }))
            .filter((d) => d.features.length > 0 || d.label.toLowerCase().includes(q) || d.summary.toLowerCase().includes(q));
    }, [featureQuery]);

    const habitQuery = useQuery({
        queryKey: ['edu-hub', 'non-admin-habit', 30],
        queryFn: () => educationalHubService.getNonAdminUploadHabit(30),
        staleTime: 60_000,
    });

    const coverageQuery = useQuery({
        queryKey: ['curriculum', 'indicator-coverage-summary'],
        queryFn: () => curriculumService.indicatorCoverageSummary(),
        staleTime: 60_000,
    });

    const softGapQuery = useQuery({
        queryKey: ['curriculum', 'indicator-soft-gap-summary'],
        queryFn: () => curriculumService.indicatorSoftGapSummary(),
        staleTime: 60_000,
    });

    const packCountQuery = useQuery({
        queryKey: ['lesson-packs', 'published-count'],
        queryFn: () => lessonPacksService.countPublished(),
        staleTime: 60_000,
    });

    const homeworkQuery = useQuery({
        queryKey: ['assignments', 'ops-summary', 30],
        queryFn: () => assignmentsService.opsSummary(30),
        staleTime: 60_000,
    });

    const habit = habitQuery.data;
    const coverage = coverageQuery.data;
    const softGap = softGapQuery.data;
    const packCount = packCountQuery.data;
    const homework = homeworkQuery.data;

    const phase16Checklist = useMemo(() => {
        const teacherOk = (habit?.uploaderCount ?? 0) > 0;
        const coverageOk = (coverage?.pctCovered ?? 0) >= 80;
        const packsOk = (packCount ?? 0) >= 30;
        const homeworkOk = (homework?.submissions ?? 0) > 0;
        return [
            {
                id: 'teacher-upload',
                label: 'ครู non-admin อัปสื่อจริง (30 วัน)',
                done: teacherOk,
                detail: habitQuery.isError
                    ? 'โหลดข้อมูลไม่สำเร็จ'
                    : habit
                    ? `${habit.uploaderCount} คน · ${habit.itemCount} รายการ`
                    : 'กำลังโหลด…',
                failed: habitQuery.isError,
            },
            {
                id: 'coverage',
                label: 'ตัวชี้วัดมีสื่อ/เกมผูก ≥80%',
                done: coverageOk,
                detail: coverageQuery.isError
                    ? 'โหลดข้อมูลไม่สำเร็จ'
                    : coverage ? `${coverage.pctCovered}% (${coverage.covered}/${coverage.totalIndicators})` : 'กำลังโหลด…',
                failed: coverageQuery.isError,
            },
            {
                id: 'packs',
                label: 'ชุดเรียนเผยแพร่ ≥30',
                done: packsOk,
                detail: packCountQuery.isError ? 'โหลดข้อมูลไม่สำเร็จ' : packCount != null ? `${packCount} ชุด` : 'กำลังโหลด…',
                failed: packCountQuery.isError,
            },
            {
                id: 'homework',
                label: 'ผู้ปกครองส่งงาน (30 วัน)',
                done: homeworkOk,
                detail: homeworkQuery.isError
                    ? 'โหลดข้อมูลไม่สำเร็จ'
                    : homework
                    ? `${homework.submissions} ส่ง · ${homework.withAttachment} แนบไฟล์`
                    : 'กำลังโหลด…',
                failed: homeworkQuery.isError,
            },
            {
                id: 'soft-gap',
                label: 'รีวิว soft-gap (ยังไม่มีเกม/สื่อ/ใบงาน)',
                done: false,
                detail: softGapQuery.isError
                    ? 'โหลดข้อมูลไม่สำเร็จ'
                    : softGap
                    ? `ขาดเกม ${softGap.noGame} · สื่อ ${softGap.noMedia} · ใบงาน ${softGap.noWorksheet} · ยังไม่ map ${softGap.unmapped}`
                    : 'กำลังโหลด…',
                ongoing: true,
                failed: softGapQuery.isError,
            },
        ];
    }, [habit, coverage, packCount, homework, softGap, habitQuery.isError, coverageQuery.isError, packCountQuery.isError, homeworkQuery.isError, softGapQuery.isError]);

    const phase16DoneCount = phase16Checklist.filter((c) => c.done).length;
    const phase16Queries = [habitQuery, coverageQuery, softGapQuery, packCountQuery, homeworkQuery];
    const hasPhase16QueryError = phase16Queries.some((query) => query.isError);
    const retryPhase16Queries = () => {
        void Promise.all(phase16Queries.map((query) => query.refetch()));
    };

    const handleExportJSON = () => {
        downloadFile(JSON.stringify(exportData, null, 2), 'system-overview.json', 'application/json');
    };

    const handleExportMD = () => {
        downloadFile(generateMarkdown(), 'system-overview.md', 'text/markdown');
    };

    const handleExportTXT = () => {
        const txt = generateMarkdown().replace(/[#*`]/g, '').replace(/\n{3,}/g, '\n\n');
        downloadFile(txt, 'system-overview.txt', 'text/plain');
    };

    const handlePrint = () => window.print();

    const handleCopy = async () => {
        await navigator.clipboard.writeText(generateMarkdown());
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8 min-w-0">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h1 className="text-3xl font-bold text-foreground mb-2">ภาพรวมระบบ</h1>
                    <p className="text-muted-foreground">
                        ข้อมูลเทคโนโลยี โครงสร้าง และฟีเจอร์ทั้งหมด · เวอร์ชันปัจจุบัน{' '}
                        <span className="font-medium text-foreground">{SYSTEM_OVERVIEW_META.version}</span>
                        {' · '}live{' '}
                        <a
                            href={SYSTEM_OVERVIEW_META.productionUrl}
                            className="text-primary underline-offset-2 hover:underline"
                            target="_blank"
                            rel="noreferrer"
                        >
                            kampai-school.vercel.app
                        </a>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                        ตรวจ snapshot ระบบล่าสุด {SYSTEM_OVERVIEW_META.verifiedDate} · ตัวเลข schema เป็น snapshot และ KPI Phase 16 โหลดสดเมื่อเปิดหน้า
                    </p>
                </div>
                <div className="flex w-full sm:w-auto items-center gap-2 flex-wrap">
                    <Button variant="outline" size="sm" onClick={handleExportJSON} className="gap-1.5">
                        <FileJson className="w-4 h-4 text-yellow-500" />
                        JSON
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExportMD} className="gap-1.5">
                        <FileText className="w-4 h-4 text-blue-500" />
                        Markdown
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExportTXT} className="gap-1.5">
                        <Download className="w-4 h-4 text-green-500" />
                        TXT
                    </Button>
                    <Button variant="outline" size="sm" onClick={handlePrint} className="gap-1.5">
                        <Printer className="w-4 h-4 text-emerald-500" />
                        PDF
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5">
                        {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                        {copied ? 'Copied!' : 'Copy MD'}
                    </Button>
                </div>
            </div>

            <SkillCenter usage={usage} />

            {/* Section A: Project Info */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Info className="w-5 h-5 text-primary" />
                        ข้อมูลโปรเจค
                    </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        { icon: Package, label: 'ชื่อโปรเจค', value: 'kampai-school' },
                        { icon: Rocket, label: 'เวอร์ชัน (Overview)', value: SYSTEM_OVERVIEW_META.version },
                        { icon: GitBranch, label: 'Repository', value: 'github.com/solamon2525/kampai-school' },
                        { icon: Globe, label: 'Hosting / Live', value: 'Vercel · kampai-school.vercel.app' },
                        { icon: Database, label: 'Database', value: `Supabase · ${SYSTEM_OVERVIEW_META.database.tables} tables · ${SYSTEM_OVERVIEW_META.database.views} views` },
                        { icon: HardDrive, label: 'Migrations', value: `production ${SYSTEM_OVERVIEW_META.database.appliedMigrations} · Git ${SYSTEM_OVERVIEW_META.database.trackedMigrationFiles} ไฟล์` },
                        { icon: Code2, label: 'ภาษาหลัก', value: 'TypeScript + PLpgSQL' },
                        { icon: Layers, label: 'Frontend Framework', value: 'React 18.3 + Vite 5' },
                        { icon: Shield, label: 'Auth & Security', value: 'Supabase Auth + RLS' },
                        { icon: Zap, label: 'Edge Functions', value: 'Deno (Supabase)' },
                        { icon: CheckCircle2, label: 'Feature catalog', value: `${featureCatalogStats.domains} โดเมน · ${featureCatalogStats.features} ฟีเจอร์ (SoT)` },
                        { icon: Lightbulb, label: 'โฟกัสปัจจุบัน', value: 'Phase 16 ops + harden ปี 1' },
                        { icon: Clock, label: 'ตรวจข้อมูลล่าสุด', value: SYSTEM_OVERVIEW_META.verifiedDate },
                    ].map((item) => (
                        <div key={item.label} className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                            <item.icon className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                            <div className="min-w-0">
                                <p className="text-xs text-muted-foreground">{item.label}</p>
                                <p className="text-sm font-medium text-foreground break-words">{item.value}</p>
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>

            {/* Section B: Tech Stack */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Code2 className="w-5 h-5 text-primary" />
                        เทคโนโลยีที่ใช้
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid md:grid-cols-3 gap-6">
                        {/* Frontend */}
                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <Globe className="w-4 h-4 text-blue-500" />
                                <h4 className="font-semibold text-sm text-blue-600">Frontend</h4>
                            </div>
                            <div className="space-y-2">
                                {techStack.frontend.map((t) => (
                                    <div key={t.name} className="flex items-start gap-2">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 mt-0.5 flex-shrink-0" />
                                        <div>
                                            <span className="text-sm font-medium text-foreground">{t.name}</span>
                                            <span className="text-xs text-muted-foreground ml-1.5">— {t.desc}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Backend */}
                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <Server className="w-4 h-4 text-green-500" />
                                <h4 className="font-semibold text-sm text-green-600">Backend & Database</h4>
                            </div>
                            <div className="space-y-2">
                                {techStack.backend.map((t) => (
                                    <div key={t.name} className="flex items-start gap-2">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-green-400 mt-0.5 flex-shrink-0" />
                                        <div>
                                            <span className="text-sm font-medium text-foreground">{t.name}</span>
                                            <span className="text-xs text-muted-foreground ml-1.5">— {t.desc}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Deployment */}
                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <Cloud className="w-4 h-4 text-emerald-500" />
                                <h4 className="font-semibold text-sm text-emerald-600">Deployment & Hosting</h4>
                            </div>
                            <div className="space-y-2 mb-6">
                                {techStack.deployment.map((t) => (
                                    <div key={t.name} className="flex items-start gap-2">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                                        <div>
                                            <span className="text-sm font-medium text-foreground">{t.name}</span>
                                            <span className="text-xs text-muted-foreground ml-1.5">— {t.desc}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Separator className="my-4" />

                            {/* Infra Details */}
                            <div className="flex items-center gap-2 mb-3">
                                <HardDrive className="w-4 h-4 text-orange-500" />
                                <h4 className="font-semibold text-sm text-orange-600">Infrastructure</h4>
                            </div>
                            <div className="space-y-1.5 text-xs text-muted-foreground">
                                <p>• Vercel: SPA rewrite <code className="bg-secondary px-1 rounded">{'/((?!api/|games/).*)'}</code> (exclude static games), cron <code className="bg-secondary px-1 rounded">/api/ping</code> ทุก 3 วัน</p>
                                <p>• Security headers: X-Frame-Options DENY (default), XSRF, Referrer-Policy</p>
                                <p>• Iframe security: <code className="bg-secondary px-1 rounded">/games/*</code> = SAMEORIGIN เฉพาะ (อื่น = DENY), sandbox tokens <code className="bg-secondary px-1 rounded">allow-pointer-lock allow-modals</code>, Permissions-Policy รวม fullscreen + autoplay + cross-origin-isolated</p>
                                <p>• Game iframe nav: parent ↔ child via <code className="bg-secondary px-1 rounded">postMessage</code> ({'{type:"gameEnd"}'} score + {'{type:"navigate"}'} route) — กัน <code className="bg-secondary px-1 rounded">{'<a target="_top">'}</code> break out</p>
                                <p>• Asset cache: 1 ปี (immutable) + iframe URL cache-bust <code className="bg-secondary px-1 rounded">?t=Date.now()</code></p>
                                <p>• Storage bucket <code className="bg-secondary px-1 rounded">school-images</code>: รูปภาพ (1 GB)</p>
                                <p>• Storage bucket <code className="bg-secondary px-1 rounded">school-documents</code>: เอกสาร (50 MB/file)</p>
                                <p>• Storage bucket <code className="bg-secondary px-1 rounded">educational-hub</code>: คลังสื่อ (50 MB/file)</p>
                                <p>• Storage bucket <code className="bg-secondary px-1 rounded">edu-hub-games</code>: เกมการศึกษา HTML (single-file template)</p>
                                <p>• Env vars: <code className="bg-secondary px-1 rounded">VITE_SUPABASE_URL</code>, <code className="bg-secondary px-1 rounded">VITE_SUPABASE_PUBLISHABLE_KEY</code>, <code className="bg-secondary px-1 rounded">RESEND_API_KEY</code></p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Section D: Feature catalog summary */}
            <Card>
                <CardHeader className="pb-3 space-y-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <CheckCircle2 className="w-5 h-5 text-primary" />
                        บทสรุปฟีเจอร์ทั้งระบบ
                    </CardTitle>
                    <p className="text-sm text-muted-foreground font-normal">
                        Inventory เชิงบริหาร — {featureCatalogStats.domains} โดเมน · {featureCatalogStats.features} ฟีเจอร์
                        (ใช้งานจริง {featureCatalogStats.live} · บางส่วน {featureCatalogStats.partial} · เลื่อนไว้ {featureCatalogStats.deferred})
                        · ไม่ใช่คู่มือผู้ใช้ทีละปุ่ม
                    </p>
                    <div className="relative max-w-md">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            value={featureQuery}
                            onChange={(e) => setFeatureQuery(e.target.value)}
                            placeholder="ค้นหาชื่อฟีเจอร์ / คำอธิบาย / ไอเดีย…"
                            className="pl-8"
                        />
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Accordion type="multiple" className="w-full" defaultValue={filteredCatalog.slice(0, 2).map((d) => d.id)}>
                        {filteredCatalog.map((domain) => (
                            <AccordionItem key={domain.id} value={domain.id}>
                                <AccordionTrigger className="hover:no-underline text-left">
                                    <div className="flex flex-col gap-1 pr-2">
                                        <span className="font-semibold text-foreground">{domain.label}</span>
                                        <span className="text-xs text-muted-foreground font-normal line-clamp-2">
                                            {domain.summary} · {domain.features.length} รายการ
                                        </span>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent>
                                    <ul className="space-y-4 pt-1">
                                        {domain.features.map((f) => {
                                            const st = (f.status ?? 'live') as FeatureStatus;
                                            return (
                                                <li
                                                    key={f.name}
                                                    className="rounded-lg border border-border bg-card p-3 space-y-2"
                                                >
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <p className="font-medium text-sm">{f.name}</p>
                                                        <Badge
                                                            variant="outline"
                                                            className={cn(
                                                                'text-[10px]',
                                                                st === 'live' && 'border-emerald-300 text-emerald-800 bg-emerald-500/10',
                                                                st === 'partial' && 'border-amber-300 text-amber-900 bg-amber-500/10',
                                                                st === 'deferred' && 'border-border text-muted-foreground',
                                                            )}
                                                        >
                                                            {statusLabel[st]}
                                                        </Badge>
                                                        <Badge variant="secondary" className="text-[10px]">
                                                            {f.canExtend ? 'พัฒนาต่อได้' : 'ยังไม่ขยาย / รอภายนอก'}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-sm text-muted-foreground">{f.purpose}</p>
                                                    {f.extendNote && (
                                                        <p className="text-xs text-muted-foreground">
                                                            ขอบเขต: {f.extendNote}
                                                        </p>
                                                    )}
                                                    {f.ideas12m.length > 0 && (
                                                        <div>
                                                            <p className="text-[11px] font-semibold text-foreground mb-1">
                                                                ไอเดีย ~1 ปี
                                                            </p>
                                                            <ul className="list-disc pl-4 text-xs text-muted-foreground space-y-0.5">
                                                                {f.ideas12m.map((idea) => (
                                                                    <li key={idea}>{idea}</li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}
                                                    {f.ideas24m && f.ideas24m.length > 0 && (
                                                        <div>
                                                            <p className="text-[11px] font-semibold text-foreground mb-1">
                                                                ไอเดีย ~2 ปี
                                                            </p>
                                                            <ul className="list-disc pl-4 text-xs text-muted-foreground space-y-0.5">
                                                                {f.ideas24m.map((idea) => (
                                                                    <li key={idea}>{idea}</li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                    {filteredCatalog.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-8">ไม่พบฟีเจอร์ตามคำค้น</p>
                    )}
                </CardContent>
            </Card>

            {/* Section D2: Long-term plan */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Lightbulb className="w-5 h-5 text-primary" />
                        แผนพัฒนาระยะยาว 1–2 ปี
                    </CardTitle>
                    <p className="text-sm text-muted-foreground font-normal">
                        ธีมภาพรวม — รายละเอียดรายฟีเจอร์อยู่ในบทสรุปด้านบน · Phase 16 โค้ดพร้อมแล้ว เหลือ adoption/ops
                    </p>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                    {longTermPlan.map((year) => (
                        <div key={year.id} className="rounded-lg border border-border p-4 space-y-3">
                            <h3 className="font-semibold text-sm">{year.label}</h3>
                            {year.themes.map((theme) => (
                                <div key={theme.title}>
                                    <p className="text-xs font-semibold text-primary mb-1">{theme.title}</p>
                                    <ul className="list-disc pl-4 text-xs text-muted-foreground space-y-0.5">
                                        {theme.items.map((item) => (
                                            <li key={item}>{item}</li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    ))}
                </CardContent>
            </Card>

            {/* Section E: Database */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Database className="w-5 h-5 text-primary" />
                        ฐานข้อมูล (Database Schema)
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2 sm:gap-3 mb-4">
                        <div className="px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium">{exportData.database.totalTables} Tables</div>
                        <div className="px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium">{exportData.database.totalViews} Views</div>
                        <div className="px-3 py-1.5 rounded-full bg-secondary text-muted-foreground text-sm">RLS {exportData.database.rlsTables}/{exportData.database.totalTables}</div>
                        <div className="px-3 py-1.5 rounded-full bg-secondary text-muted-foreground text-sm">Production {exportData.database.appliedMigrations} migrations</div>
                        <div className="px-3 py-1.5 rounded-full bg-secondary text-muted-foreground text-sm">Git {exportData.database.migrationFiles} ไฟล์</div>
                        <div className="px-3 py-1.5 rounded-full bg-secondary text-muted-foreground text-sm">PostgreSQL via Supabase</div>
                        <div className="px-3 py-1.5 rounded-full bg-secondary text-muted-foreground text-sm">ตรวจ {exportData.database.verifiedDate}</div>
                    </div>
                    <p className="text-xs text-muted-foreground mb-4">{exportData.database.note}</p>
                    <div className="grid gap-2 sm:grid-cols-2 mb-4 text-xs">
                        <p className="rounded-lg border border-border bg-secondary/30 px-3 py-2 break-all">
                            <span className="font-semibold text-foreground">Production ล่าสุด:</span>{' '}
                            <span className="text-muted-foreground">{exportData.database.latestProductionMigration}</span>
                        </p>
                        <p className="rounded-lg border border-border bg-secondary/30 px-3 py-2 break-all">
                            <span className="font-semibold text-foreground">Git ล่าสุด:</span>{' '}
                            <span className="text-muted-foreground">{exportData.database.latestRepositoryMigration}</span>
                        </p>
                    </div>
                    <div className="grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                        {dbGroups.map((group) => (
                            <div key={group.label}>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{group.label}</p>
                                <div className="space-y-1">
                                    {group.tables.map((t) => (
                                        <p key={t} className="text-xs font-mono text-foreground bg-secondary/50 px-2 py-0.5 rounded">{t}</p>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Section F: Roadmap */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Lightbulb className="w-5 h-5 text-primary" />
                        สิ่งที่ยังสามารถทำต่อได้ (Roadmap)
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                        รายการที่ยังไม่ ship หรือยังไม่ครบ — ของที่ขึ้น production แล้วดูที่บทสรุปฟีเจอร์ / ประวัติเวอร์ชัน
                    </p>
                </CardHeader>
                <CardContent>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
                        {roadmap.map((item) => (
                            <div key={item.title} className="flex items-start gap-3 p-3 rounded-lg border border-dashed border-border bg-secondary/30 hover:bg-secondary/60 transition-colors">
                                <span className="text-xl flex-shrink-0">{item.icon}</span>
                                <div>
                                    <p className="text-sm font-medium text-foreground">{item.title}</p>
                                    <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Section F2: Sprint Plan */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Rocket className="w-5 h-5 text-primary" />
                        แผนพัฒนาต่อ (Sprint Plan)
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                        สถานะปัจจุบันถึง {SYSTEM_OVERVIEW_META.version} · ตรวจล่าสุด {SYSTEM_OVERVIEW_META.verifiedDate}
                    </p>
                </CardHeader>
                <CardContent>
                    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {sprintPlan.map((s, i) => (
                            <div key={i} className="rounded-xl border border-border bg-secondary/20 hover:bg-secondary/40 transition-colors overflow-hidden">
                                <div className={`${s.badge} text-white px-4 py-2.5 flex items-center justify-between`}>
                                    <p className="text-sm font-bold">{s.sprint}</p>
                                    <Badge variant="outline" className="bg-white/20 text-white border-white/30 text-xs">
                                        {s.duration}
                                    </Badge>
                                </div>
                                <div className="p-4 space-y-3">
                                    <p className="text-xs text-muted-foreground italic leading-relaxed">
                                        🎯 {s.goal}
                                    </p>
                                    <Separator />
                                    <div className="space-y-2">
                                        {s.items.map((item, j) => (
                                            <div key={j} className="flex items-start gap-2.5 group">
                                                <span className="text-base flex-shrink-0 mt-0.5">{item.icon}</span>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <p className="text-sm font-medium text-foreground">{item.title}</p>
                                                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 border-dashed">
                                                            {item.effort}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-[11px] text-muted-foreground font-mono mt-0.5 truncate group-hover:text-clip group-hover:whitespace-normal">
                                                        {item.stack}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Section F2b: Phase 16 Ops live dashboard */}
            <Card className="border-amber-200/80 bg-amber-500/5">
                <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-lg">
                                <CircleAlert className="w-5 h-5 text-amber-700" />
                                Phase 16 Ops — สถานะปิดงาน
                            </CardTitle>
                            <p className="text-xs text-muted-foreground mt-1">
                                โค้ดพร้อมแล้ว — ติดตาม adoption จริง · เช็กลิสต์ {phase16DoneCount}/{phase16Checklist.length} ผ่าน
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link to="/admin/dashboard/educational-hub?tab=games&coverage=1">
                                    Soft-gap
                                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link to="/admin/dashboard/educational-hub">
                                    คลังสื่อ
                                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link to="/teacher/edu-hub" target="_blank" rel="noreferrer">
                                    ครูอัปสื่อ
                                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-5">
                    {hasPhase16QueryError && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2" role="alert">
                            <p className="text-sm font-medium text-destructive">ข้อมูล KPI บางส่วนโหลดไม่สำเร็จ จึงไม่แสดงค่าศูนย์แทนผลจริง</p>
                            <Button variant="outline" size="sm" className="gap-1.5" onClick={retryPhase16Queries}>
                                <RefreshCw className="h-4 w-4" />
                                ลองใหม่ทั้งหมด
                            </Button>
                        </div>
                    )}
                    <ul className="grid sm:grid-cols-2 gap-2">
                        {phase16Checklist.map((item) => (
                            <li
                                key={item.id}
                                className={cn(
                                    'flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-sm',
                                    item.done && 'bg-emerald-500/10',
                                    item.failed && 'border-destructive/40 bg-destructive/5',
                                    item.ongoing && !item.done && 'bg-secondary/40',
                                )}
                            >
                                {item.failed ? (
                                    <CircleAlert className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                                ) : item.done ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                                ) : item.ongoing ? (
                                    <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                                ) : (
                                    <CircleAlert className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                                )}
                                <div className="min-w-0">
                                    <p className="font-medium text-foreground">{item.label}</p>
                                    <p className="text-xs text-muted-foreground">{item.detail}</p>
                                </div>
                            </li>
                        ))}
                    </ul>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                            <p className="text-xs font-semibold text-muted-foreground">ครู non-admin อัป (30 วัน)</p>
                            <OpsQueryState isLoading={habitQuery.isLoading} isError={habitQuery.isError} error={habitQuery.error} onRetry={() => { void habitQuery.refetch(); }}>
                                <p className="text-2xl font-bold text-foreground">
                                    {habit?.uploaderCount ?? 0}
                                    <span className="text-sm font-normal text-muted-foreground ml-2">
                                        คน · {habit?.itemCount ?? 0} รายการ
                                    </span>
                                </p>
                            </OpsQueryState>
                        </div>
                        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                            <p className="text-xs font-semibold text-muted-foreground">Coverage ตัวชี้วัด</p>
                            <OpsQueryState isLoading={coverageQuery.isLoading} isError={coverageQuery.isError} error={coverageQuery.error} onRetry={() => { void coverageQuery.refetch(); }}>
                                <p className="text-2xl font-bold text-foreground">
                                    {coverage?.pctCovered ?? 0}%
                                    <span className="text-sm font-normal text-muted-foreground ml-2">
                                        {coverage?.covered ?? 0}/{coverage?.totalIndicators ?? 0}
                                    </span>
                                </p>
                            </OpsQueryState>
                        </div>
                        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                            <p className="text-xs font-semibold text-muted-foreground">Soft-gap (ทั้งหลักสูตร)</p>
                            <OpsQueryState isLoading={softGapQuery.isLoading} isError={softGapQuery.isError} error={softGapQuery.error} onRetry={() => { void softGapQuery.refetch(); }}>
                                <p className="text-sm font-medium text-foreground leading-snug">
                                    เกม {softGap?.noGame ?? 0} · สื่อ {softGap?.noMedia ?? 0} · ใบงาน {softGap?.noWorksheet ?? 0}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    ยังไม่ map {softGap?.unmapped ?? 0} ตัวชี้วัด
                                </p>
                            </OpsQueryState>
                        </div>
                        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                            <p className="text-xs font-semibold text-muted-foreground">การบ้าน 30 วัน</p>
                            <OpsQueryState isLoading={homeworkQuery.isLoading} isError={homeworkQuery.isError} error={homeworkQuery.error} onRetry={() => { void homeworkQuery.refetch(); }}>
                                <p className="text-2xl font-bold text-foreground">
                                    {homework?.submissions ?? 0}
                                    <span className="text-sm font-normal text-muted-foreground ml-2">ส่งงาน</span>
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    มอบหมาย {homework?.assignments ?? 0} · แนบไฟล์ {homework?.withAttachment ?? 0}
                                </p>
                            </OpsQueryState>
                        </div>
                    </div>

                    {habit && habit.uploaders.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-xs font-semibold text-muted-foreground">ครูที่อัปล่าสุด (non-admin)</p>
                            <ul className="flex flex-wrap gap-3">
                                {habit.uploaders.slice(0, 8).map((u) => (
                                    <li key={u.staffId} className="flex items-center gap-2 text-sm">
                                        <PersonAvatar name={u.name} photoUrl={u.photoUrl} size="sm" />
                                        <span>
                                            <span className="font-medium">{u.name}</span>
                                            <span className="text-muted-foreground text-xs ml-1">({u.count})</span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Section F3: Media Roadmap Phase 11–16 */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Rocket className="w-5 h-5 text-primary" />
                        Roadmap คลังสื่อ+ใบงาน (Phase 11–16)
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">{mediaRoadmap.baseline}</p>
                    <p className="text-xs text-muted-foreground">{mediaRoadmap.target}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-border bg-secondary/20 p-4 space-y-1">
                            <p className="text-xs font-semibold text-muted-foreground">ครู non-admin อัป (30 วัน)</p>
                            <OpsQueryState isLoading={habitQuery.isLoading} isError={habitQuery.isError} error={habitQuery.error} onRetry={() => { void habitQuery.refetch(); }}>
                                <p className="text-2xl font-bold text-foreground">
                                    {habit?.uploaderCount ?? 0}
                                    <span className="text-sm font-normal text-muted-foreground ml-2">
                                        คน · {habit?.itemCount ?? 0} รายการ
                                    </span>
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    {(habit?.uploaderCount ?? 0) > 0
                                        ? 'มีหลักฐานใช้งานแล้ว — คงกระตุ้นเป็นรายสัปดาห์'
                                        : 'ยังไม่มีหลักฐาน — ส่งคู่มือ W8 + /teacher/edu-hub ให้ครูทดลองอัป'}
                                </p>
                            </OpsQueryState>
                        </div>
                        <div className="rounded-xl border border-border bg-secondary/20 p-4 space-y-1">
                            <p className="text-xs font-semibold text-muted-foreground">ตัวชี้วัดที่มีสื่อ/เกมผูก</p>
                            <OpsQueryState isLoading={coverageQuery.isLoading} isError={coverageQuery.isError} error={coverageQuery.error} onRetry={() => { void coverageQuery.refetch(); }}>
                                <p className="text-2xl font-bold text-foreground">
                                    {coverage?.pctCovered ?? 0}%
                                    <span className="text-sm font-normal text-muted-foreground ml-2">
                                        {coverage?.covered ?? 0}/{coverage?.totalIndicators ?? 0}
                                    </span>
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    เป้า ≥80% · รายการที่ถูก map {coverage?.linkedItems ?? 0} ชิ้น · เติมต่อใน IndicatorCoverageDialog
                                </p>
                            </OpsQueryState>
                        </div>
                    </div>
                    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {mediaRoadmap.phases.map((p) => (
                            <div key={p.phase} className="rounded-xl border border-border bg-secondary/20 overflow-hidden">
                                <div className={`${p.badge} text-white px-4 py-2.5 flex items-center justify-between gap-2`}>
                                    <p className="text-sm font-bold">{p.phase}</p>
                                    <Badge variant="outline" className="bg-white/20 text-white border-white/30 text-xs shrink-0">
                                        {p.status === 'done' ? 'เสร็จ' : p.status === 'now' ? 'กำลังทำ' : p.duration}
                                    </Badge>
                                </div>
                                <div className="p-4 space-y-2">
                                    <p className="text-xs text-muted-foreground italic">🎯 {p.goal}</p>
                                    <Separator />
                                    <ul className="space-y-1.5">
                                        {p.items.map((item) => (
                                            <li key={item} className="text-sm text-foreground flex gap-2">
                                                <span className="text-muted-foreground">•</span>
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Section G: Version History */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Clock className="w-5 h-5 text-primary" />
                        ประวัติการอัพเดท (Version History)
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="relative">
                        {/* Timeline line */}
                        <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-border" />

                        <div className="space-y-5">
                            {versionHistory.map((v, i) => (
                                <div key={i} id={`release-${i}`} className="relative scroll-mt-24 pl-10">
                                    {/* Dot */}
                                    <div className={`absolute left-0 w-6 h-6 rounded-full ${v.badge} flex items-center justify-center`}>
                                        <div className="w-2 h-2 rounded-full bg-white" />
                                    </div>

                                    <div className="flex items-center gap-2 mb-1">
                                        <h4 className="text-sm font-semibold text-foreground">
                                            {v.version}
                                            {'title' in v && v.title ? ` — ${v.title}` : ''}
                                        </h4>
                                        {v.date && (
                                            <Badge variant="outline" className="text-xs px-1.5 py-0">{v.date}</Badge>
                                        )}
                                    </div>
                                    <p className="mb-1 text-xs text-muted-foreground [overflow-wrap:anywhere]">
                                        สกิล · {usage.releases[i].ids.join(' · ') || (v.skills ? 'ไม่ได้ใช้' : 'ไม่มีบันทึก')}
                                        {usage.releases[i].ids.length > 0 && ` (${usage.releases[i].source})`}
                                    </p>
                                    <ul className="space-y-0.5">
                                        {v.items.map((item, j) => (
                                            <li key={j} className="text-xs text-muted-foreground flex items-start gap-1.5">
                                                <span className="text-muted-foreground/50 mt-0.5">•</span>
                                                {item}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
