/**
 * conduct.service.ts
 * Supabase queries สำหรับ conduct_scores table
 * และโมเดลการประมวลผลระบบธนาคารความดี
 */
import { supabase } from '@/integrations/supabase/client';
import { computeVirtueSummary, isRewardDeductionRecord, type ConductScoreMetricInput } from '@/lib/conductHelpers';
import { termService } from './waste-bank.service';

export type ConductType = 'add' | 'deduct';

export type ConductRecord = {
  id: string;
  student_id: string;
  type: ConductType;
  score: number;
  category: string;
  reason: string;
  recorded_by: string | null;
  academic_year: string;
  semester: string;
  created_at: string;
  reward_claim_id?: string | null;
  students?: {
    name: string;
    class: string;
    room?: string | null;
    class_number?: number | null;
    student_code?: string | null;
    photo_url?: string | null;
  } | null;
};

export type ConductInsert = {
  student_id: string;
  type: ConductType;
  score: number;
  category: string;
  reason: string;
  recorded_by?: string | null;
  recorded_by_staff_id?: string | null;
  recorded_by_administrator_id?: string | null;
  academic_year: string;
  semester: string;
};

export type HeroBadge = {
  id: string;
  name: string;
  icon: string;
  description: string;
  progress: number;
  target: number;
  unlocked: boolean;
};

export type HeroTimelineItem = {
  id: string;
  date: string;
  title: string;
  category: string;
  xp: number;
  type: 'add' | 'deduct';
  isRewardDeduction: boolean;
  recordedBy?: string | null;
  recordedByPhotoUrl?: string | null;
  message: string;
};

export type HeroProfile = {
  studentId: string;
  academicYear: string;
  /** คะแนนสะสมเกียรติยศ (ไม่รวมโบนัสภายนอก และไม่ลดเมื่อแลกรางวัล/คูปอง) */
  totalXp: number;
  honorXp: number;
  spentPoints: number;
  pendingPoints: number;
  redeemablePoints: number;
  deedsCount: number;
  level: number;
  heroTitle: string;
  xpInLevel: number;
  xpNeededForNextLevel: number;
  progressPercent: number;
  virtues: {
    publicMind: number;
    responsibility: number;
    discipline: number;
    honesty: number;
    kindness: number;
  };
  badges: HeroBadge[];
  timeline: HeroTimelineItem[];
};

export interface TopHeroEnrichedRow {
  student_id: string;
  full_name: string;
  class_name: string;
  photo_url: string | null;
  honor_xp: number;
  deeds_count: number;
  redeemable_points: number;
  pillar_scores: {
    publicMind: number;
    responsibility: number;
    discipline: number;
    honesty: number;
    kindness: number;
  };
}

export interface CancelPrivilegeRedemptionResult {
  redemption_id: string;
  status: string;
  refunded_points: number;
  stock_restored: boolean;
}

export type ClassroomPrivilege = {
  id: string;
  class: string;
  room?: string | null;
  created_by?: string | null;
  title: string;
  description?: string | null;
  icon: string;
  virtue_points_cost: number;
  stock?: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ClassroomPrivilegeInsert = {
  class: string;
  room?: string | null;
  created_by?: string | null;
  title: string;
  description?: string | null;
  icon?: string;
  virtue_points_cost?: number;
  stock?: number | null;
  is_active?: boolean;
};

export type PrivilegeRedemption = {
  id: string;
  privilege_id: string;
  student_id: string;
  points_used: number;
  status: 'active' | 'used' | 'cancelled';
  conduct_score_id?: string | null;
  redeemed_at: string;
  used_at?: string | null;
  used_by?: string | null;
  academic_year: string;
  semester: string;
  classroom_privileges?: ClassroomPrivilege | null;
  students?: { name: string; class: string; room?: string | null; photo_url?: string | null; student_code?: string | null } | null;
};

export const DEFAULT_CLASSROOM_PRIVILEGES: Array<Omit<ClassroomPrivilegeInsert, 'class' | 'room' | 'created_by'>> = [
  {
    title: 'เลือกที่นั่งข้างเพื่อน 1 สัปดาห์ 🪑',
    description: 'สิทธิ์เลือกที่นั่งเรียนหรือนั่งข้างเพื่อนคนโปรดเป็นเวลา 1 สัปดาห์',
    icon: '🪑',
    virtue_points_cost: 15,
    stock: null,
  },
  {
    title: 'ดีเจประจำห้อง: เลือกเปิดเพลงในคาบ/พักเที่ยง 🎵',
    description: 'เสนอเปิดเพลงสร้างสรรค์หรือเพลงโปรดในห้องเรียนช่วงพักกลางวัน 1 เพลง',
    icon: '🎵',
    virtue_points_cost: 10,
    stock: null,
  },
  {
    title: 'ผู้ช่วยพิเศษของคุณครู 1 วัน 🎒',
    description: 'เป็นผู้ช่วยคนเก่งของคุณครู ช่วยแจกสมุด ดูแลความเรียบร้อย และนำแถว',
    icon: '🎒',
    virtue_points_cost: 5,
    stock: null,
  },
  {
    title: 'คูปองยืดเวลาส่งการบ้านพิเศษ 1 วัน ⏳',
    description: 'ยื่นคูปองเพื่อขอส่งงานหรือการบ้านช้ากว่ากำหนดได้ 1 วันโดยไม่หักคะแนน',
    icon: '⏳',
    virtue_points_cost: 20,
    stock: 5,
  },
  {
    title: 'ยืมหนังสือมุมห้องกลับบ้านก่อนใคร 📚',
    description: 'สิทธิ์เลือกยืมหนังสือนิทานหรือการ์ตูนความรู้เล่มโปรดไปอ่านที่บ้านก่อนใคร',
    icon: '📚',
    virtue_points_cost: 10,
    stock: null,
  },
  {
    title: 'หัวหน้าแถวรับประทานอาหารกลางวัน 🏃',
    description: 'สิทธิ์เป็นผู้นำแถวพาเพื่อนๆ ไปรับประทานอาหารกลางวันในวันนี้',
    icon: '🏃',
    virtue_points_cost: 5,
    stock: null,
  },
];

export type ClassroomGoal = {
  id: string;
  class: string;
  room: string;
  target_xp: number;
  reward: string;
  is_active: boolean;
};

export type CoreVirtue = 'publicMind' | 'responsibility' | 'discipline' | 'honesty' | 'kindness';

export type ConductCategoryMeta = {
  key: string;
  label: string;
  virtue: CoreVirtue;
  color: string;
};

export const CONDUCT_CATEGORIES: Record<string, ConductCategoryMeta> = {
  publicMind: {
    key: 'publicMind',
    label: 'จิตสาธารณะ 🌱',
    virtue: 'publicMind',
    color: 'border-emerald-500 text-emerald-800 bg-emerald-50 hover:bg-emerald-100',
  },
  responsibility: {
    key: 'responsibility',
    label: 'ความรับผิดชอบ 📘',
    virtue: 'responsibility',
    color: 'border-bank-virtue-border text-bank-virtue-ink bg-bank-virtue-soft hover:bg-bank-virtue-soft/80',
  },
  discipline: {
    key: 'discipline',
    label: 'วินัย/ตรงต่อเวลา ⏰',
    virtue: 'discipline',
    color: 'border-teal-500 text-teal-800 bg-teal-50 hover:bg-teal-100',
  },
  honesty: {
    key: 'honesty',
    label: 'ซื่อสัตย์สุจริต 🤝',
    virtue: 'honesty',
    color: 'border-amber-500 text-amber-900 bg-amber-50 hover:bg-amber-100',
  },
  kindness: {
    key: 'kindness',
    label: 'น้ำใจ/ช่วยเหลือ ❤️',
    virtue: 'kindness',
    color: 'border-orange-500 text-orange-800 bg-orange-50 hover:bg-orange-100',
  },
  manners: {
    key: 'manners',
    label: 'มารยาทและการพูดจา 🙏',
    virtue: 'kindness',
    color: 'border-sky-500 text-sky-800 bg-sky-50 hover:bg-sky-100',
  },
  leadership: {
    key: 'leadership',
    label: 'ความเป็นผู้นำ/ทีม 👑',
    virtue: 'responsibility',
    color: 'border-cyan-600 text-cyan-900 bg-cyan-50 hover:bg-cyan-100',
  },
  hygiene: {
    key: 'hygiene',
    label: 'สุขอนามัย/ความสะอาด 🧼',
    virtue: 'publicMind',
    color: 'border-teal-600 text-teal-900 bg-teal-50 hover:bg-teal-100',
  },
  property: {
    key: 'property',
    label: 'การดูแลทรัพย์สิน 🧱',
    virtue: 'responsibility',
    color: 'border-amber-600 text-amber-900 bg-amber-50 hover:bg-amber-100',
  },
  device: {
    key: 'device',
    label: 'การใช้อุปกรณ์สื่อสาร 📱',
    virtue: 'discipline',
    color: 'border-border text-foreground bg-muted hover:bg-muted/80',
  },
  reward: {
    key: 'reward',
    label: 'แลกของรางวัล/คูปอง 🎁',
    virtue: 'publicMind',
    color: 'border-bank-virtue-border text-bank-virtue-ink bg-bank-virtue-soft hover:bg-bank-virtue-soft/80',
  },
};

export interface TopHeroRpcRow {
  student_id: string;
  name: string;
  class: string;
  photo_url?: string | null;
  total_xp: number | string;
  deeds_count: number | string;
  available_points?: number | string;
}

const CATEGORY_ALIAS_MAP: Record<string, string> = {
  publicmind: 'publicMind',
  responsibility: 'responsibility',
  discipline: 'discipline',
  honesty: 'honesty',
  kindness: 'kindness',
  manners: 'manners',
  leadership: 'leadership',
  hygiene: 'hygiene',
  property: 'property',
  device: 'device',
  reward: 'reward',
  'แลกของรางวัล': 'reward',
  'แลกรางวัล': 'reward',
  'รับรางวัลแล้ว': 'reward',

  'จิตสาธารณะ': 'publicMind',
  'จิตอาสา': 'publicMind',
  'ความรับผิดชอบ': 'responsibility',
  'วิชาการ': 'responsibility',
  'กีฬา': 'responsibility',
  'วินัย': 'discipline',
  'ระเบียบวินัย': 'discipline',
  'ตรงต่อเวลา': 'discipline',
  'วินัยและตรงต่อเวลา': 'discipline',
  'วินัย/ตรงต่อเวลา': 'discipline',
  'มาสาย': 'discipline',
  'ขาดเรียน': 'discipline',
  'หนีเรียน': 'discipline',
  'แต่งกาย': 'discipline',
  'การบ้าน': 'responsibility',
  'เวร': 'responsibility',
  'เวรประจำวัน': 'responsibility',
  'ซื่อสัตย์': 'honesty',
  'ซื่อสัตย์สุจริต': 'honesty',
  'ทุจริต': 'honesty',
  'โกหก': 'honesty',
  'ขโมย': 'honesty',
  'น้ำใจ': 'kindness',
  'ความดี': 'kindness',
  'ช่วยเหลือ': 'kindness',
  'น้ำใจ/ช่วยเหลือ': 'kindness',
  'ทะเลาะวิวาท': 'kindness',
  'มารยาท': 'manners',
  'มารยาทและการพูดจา': 'manners',
  'กิริยามารยาท': 'manners',
  'ความเป็นผู้นำ': 'leadership',
  'ความเป็นผู้นำและการทำงานเป็นทีม': 'leadership',
  'ความเป็นผู้นำ/ทีม': 'leadership',
  'สุขอนามัย': 'hygiene',
  'สุขอนามัยและความสะอาด': 'hygiene',
  'สุขอนามัย/ความสะอาด': 'hygiene',
  'ความสะอาด': 'hygiene',
  'ทรัพย์สิน': 'property',
  'การดูแลรักษาทรัพย์สิน': 'property',
  'การดูแลทรัพย์สิน': 'property',
  'การใช้อุปกรณ์สื่อสาร': 'device',
  'อุปกรณ์สื่อสาร': 'device',
  'โทรศัพท์': 'device',
};

const cleanCategoryString = (cat: string) =>
  (cat || '')
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D|[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
    .trim();

/** แผนที่แปลงหมวดหมู่ภาษาไทย/ดั้งเดิม/หมวดหมู่ใหม่ เข้ากับ 5 มิติคุณธรรมหลักภาษาอังกฤษ */
export const mapCategoryToVirtue = (cat: string): CoreVirtue => {
  const norm = (cat || '').trim();
  const clean = cleanCategoryString(norm);
  const lower = norm.toLowerCase();
  const cleanLower = clean.toLowerCase();

  const matchedKey =
    CATEGORY_ALIAS_MAP[norm] ||
    CATEGORY_ALIAS_MAP[clean] ||
    CATEGORY_ALIAS_MAP[lower] ||
    CATEGORY_ALIAS_MAP[cleanLower];

  if (matchedKey && CONDUCT_CATEGORIES[matchedKey]) {
    return CONDUCT_CATEGORIES[matchedKey].virtue;
  }

  // Fallbacks for partial matches
  if (
    clean.includes('จิตสาธารณะ') ||
    clean.includes('จิตอาสา') ||
    clean.includes('สุขอนามัย') ||
    clean.includes('ความสะอาด')
  ) {
    return 'publicMind';
  }
  if (
    clean.includes('ความรับผิดชอบ') ||
    clean.includes('วิชาการ') ||
    clean.includes('กีฬา') ||
    clean.includes('ผู้นำ') ||
    clean.includes('ทรัพย์สิน') ||
    clean.includes('การบ้าน') ||
    clean.includes('เวร')
  ) {
    return 'responsibility';
  }
  if (
    clean.includes('วินัย') ||
    clean.includes('ตรงต่อเวลา') ||
    clean.includes('อุปกรณ์สื่อสาร') ||
    clean.includes('โทรศัพท์') ||
    clean.includes('การเรียน') ||
    clean.includes('มาสาย') ||
    clean.includes('ขาดเรียน') ||
    clean.includes('หนีเรียน') ||
    clean.includes('แต่งกาย')
  ) {
    return 'discipline';
  }
  if (
    clean.includes('ซื่อสัตย์') ||
    clean.includes('ทุจริต') ||
    clean.includes('โกหก') ||
    clean.includes('ขโมย')
  ) {
    return 'honesty';
  }
  if (
    clean.includes('น้ำใจ') ||
    clean.includes('ช่วยเหลือ') ||
    clean.includes('มารยาท') ||
    clean.includes('ความดี') ||
    clean.includes('ทะเลาะ')
  ) {
    return 'kindness';
  }

  return 'kindness'; // default fallback
};

/** ดึงข้อมูล metadata หมวดหมู่พร้อม label และ badge styling */
export const getConductCategoryMeta = (cat: string): ConductCategoryMeta => {
  const norm = (cat || '').trim();
  const clean = cleanCategoryString(norm);
  const lower = norm.toLowerCase();
  const cleanLower = clean.toLowerCase();

  const matchedKey =
    CATEGORY_ALIAS_MAP[norm] ||
    CATEGORY_ALIAS_MAP[clean] ||
    CATEGORY_ALIAS_MAP[lower] ||
    CATEGORY_ALIAS_MAP[cleanLower] ||
    norm;

  if (CONDUCT_CATEGORIES[matchedKey]) {
    return CONDUCT_CATEGORIES[matchedKey];
  }
  const virtue = mapCategoryToVirtue(norm);
  const base = CONDUCT_CATEGORIES[virtue] || CONDUCT_CATEGORIES.kindness;
  return {
    ...base,
    label: norm || base.label,
  };
};

/** คำนวณเลเวล และยศฮีโร่ตามค่า XP สะสม */
export const calculateHeroLevel = (rawXp: number) => {
  const xp = Math.max(0, rawXp);
  if (xp < 100) {
    return { level: 1, title: 'เมล็ดพันธุ์แห่งความดี 🌱', xpInLevel: xp, xpNeededForNextLevel: 100, progressPercent: xp };
  } else if (xp < 200) {
    const xpInLevel = xp - 100;
    return { level: 2, title: 'ผู้ช่วยตัวน้อย 🤝', xpInLevel, xpNeededForNextLevel: 100, progressPercent: xpInLevel };
  } else if (xp < 400) {
    const xpInLevel = xp - 200;
    return { level: 3, title: 'ฮีโร่ประจำห้อง ⭐', xpInLevel, xpNeededForNextLevel: 200, progressPercent: Math.round((xpInLevel / 200) * 100) };
  } else if (xp < 700) {
    const xpInLevel = xp - 400;
    return { level: 4, title: 'ผู้พิทักษ์โรงเรียน 🛡️', xpInLevel, xpNeededForNextLevel: 300, progressPercent: Math.round((xpInLevel / 300) * 100) };
  } else {
    const xpInLevel = xp - 700;
    return { level: 5, title: 'ต้นแบบแห่งความดี 👑', xpInLevel, xpNeededForNextLevel: 0, progressPercent: 100 };
  }
};

/** ข้อความสนับสนุนทางจิตวิทยาเชิงบวกตามมิติคุณธรรม */
export const getEmotionalFeedback = (category: string, reason: string): string => {
  const norm = (category || '').trim();
  const clean = cleanCategoryString(norm);
  const lower = norm.toLowerCase();
  const cleanLower = clean.toLowerCase();

  const matchedKey =
    CATEGORY_ALIAS_MAP[norm] ||
    CATEGORY_ALIAS_MAP[clean] ||
    CATEGORY_ALIAS_MAP[lower] ||
    CATEGORY_ALIAS_MAP[cleanLower] ||
    cleanLower;

  if (matchedKey === 'manners') {
    return 'การมีกิริยามารยาทและการพูดจาสุภาพไพเราะ เป็นเสน่ห์ที่น่าชื่นชมอย่างยิ่ง 🙏';
  }
  if (matchedKey === 'leadership') {
    return 'ความเป็นผู้นำและการร่วมมือกับผู้อื่นเป็นพลังสำคัญในการสร้างสรรค์สิ่งดีๆ 👑';
  }
  if (matchedKey === 'hygiene') {
    return 'การดูแลสุขอนามัยและความสะอาดทำให้ตนเองและส่วนรวมมีสุขภาวะที่ดี 🧼';
  }
  if (matchedKey === 'property') {
    return 'การช่วยดูแลรักษาทรัพย์สินส่วนรวมแสดงถึงความรับผิดชอบที่ยอดเยี่ยม 🧱';
  }
  if (matchedKey === 'device') {
    return 'การมีวินัยในการใช้อุปกรณ์สื่อสารช่วยให้การเรียนรู้มีประสิทธิภาพยิ่งขึ้น 📱';
  }
  if (matchedKey === 'reward') {
    return 'ยินดีด้วยกับการนำความดีมาแลกของรางวัลแห่งความภาคภูมิใจ 🎁';
  }

  const virtue = mapCategoryToVirtue(category);
  switch (virtue) {
    case 'publicMind':
      return 'หนูช่วยให้โรงเรียนน่าอยู่และน่าเรียนรู้ยิ่งขึ้น 🌱';
    case 'responsibility':
      return 'ความรับผิดชอบและการทำหน้าที่ของหนูเป็นเรื่องที่น่ายกย่อง 📘';
    case 'discipline':
      if (reason.includes('ตรงเวลา')) {
        return 'การตรงต่อเวลาของหนูแสดงถึงความเป็นผู้ใหญ่อย่างยอดเยี่ยม ⏰';
      }
      return 'ความมีระเบียบวินัยเป็นรากฐานที่สำคัญของผู้นำที่ดี ⏰';
    case 'honesty':
      return 'ความซื่อสัตย์ของหนูเป็นแบบอย่างที่งดงามและน่าชื่นชม 🤝';
    case 'kindness':
      return 'การมีน้ำใจช่วยเหลือผู้อื่นทำให้สิ่งแวดล้อมรอบตัวเต็มไปด้วยรอยยิ้ม ❤️';
    default:
      return 'หนูยอดเยี่ยมมาก และมีพัฒนาการที่ดีขึ้นในทุกๆ วัน ✨';
  }
};

const resolveAcademicYear = async (academicYear?: string): Promise<string> => {
  if (academicYear !== undefined) return academicYear;
  const activeTerm = await termService.getActive();
  return activeTerm?.year || (new Date().getFullYear() + 543).toString();
};

export const conductService = {
  mapCategoryToVirtue,
  getConductCategoryMeta,
  CONDUCT_CATEGORIES,
  /** ดึงประวัติคะแนนความดีทั้งหมด (พร้อม join ชื่อ+รูป+รหัสนักเรียน) — รองรับสูงสุด 2,000 รายการ */
  getAll: (semester?: string, academicYear?: string) => {
    let q = supabase
      .from('conduct_scores')
      .select('*, students(name, class, room, class_number, student_code, photo_url)')
      .order('created_at', { ascending: false })
      .range(0, 1999);
    if (semester) q = q.eq('semester', semester);
    if (academicYear) q = q.eq('academic_year', academicYear);
    return q;
  },

  /** ดึงคะแนนของนักเรียนคนเดียว */
  getByStudentId: (studentId: string) =>
    supabase
      .from('conduct_scores')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false }),

  /** ค้นหานักเรียนที่ active จากรหัสนักเรียนสำหรับหน้าสาธารณะ (/virtue-bank) ผ่าน safe RPC */
  resolvePublicStudentByCode: async (code: string) => {
    const trimmed = code.trim();
    if (!trimmed) {
      return { data: null, error: null };
    }
    const { data, error } = await supabase.rpc('resolve_student_by_code', {
      p_student_code: trimmed,
    });
    const row = Array.isArray(data) ? data[0] : (data ?? null);
    return {
      data: row as { id: string; student_code: string; name: string; class: string; room: string | null; photo_url: string | null } | null,
      error,
    };
  },

  /** คำนวณคะแนนสะสมความดีของนักเรียนคนเดียวตามปีการศึกษา (Optimistic / Pre-fetch) */
  getAccumulatedScore: async (studentId: string, academicYear?: string): Promise<{ total: number; available: number }> => {
    const targetYear = await resolveAcademicYear(academicYear);
    let q = supabase
      .from('conduct_scores')
      .select('score, type, category, reward_claim_id, academic_year')
      .eq('student_id', studentId);
    if (targetYear) {
      q = q.eq('academic_year', targetYear);
    }
    const { data, error } = await q;
    if (error || !data) return { total: 0, available: 0 };
    const summary = computeVirtueSummary(
      data.filter(r => !targetYear || r.academic_year === targetYear),
    );
    return { total: summary.honorXp, available: summary.availablePoints };
  },

  /** คำนวณคะแนนสะสมความดีของกลุ่มนักเรียนตามปีการศึกษาล่วงหน้า (Pre-fetch สำหรับชั้นเรียน) */
  getAccumulatedScoresForStudents: async (studentIds: string[], academicYear?: string): Promise<Record<string, { total: number; available: number }>> => {
    if (studentIds.length === 0) return {};
    const targetYear = await resolveAcademicYear(academicYear);
    let q = supabase
      .from('conduct_scores')
      .select('student_id, score, type, category, reward_claim_id, academic_year')
      .in('student_id', studentIds);
    if (targetYear) {
      q = q.eq('academic_year', targetYear);
    }
    const { data, error } = await q;
    const scoreMap: Record<string, { total: number; available: number }> = {};
    studentIds.forEach(id => { scoreMap[id] = { total: 0, available: 0 }; });
    if (!error && data) {
      const grouped: Record<string, ConductScoreMetricInput[]> = {};
      data.forEach(r => {
        if (!targetYear || r.academic_year === targetYear) {
          if (!grouped[r.student_id]) grouped[r.student_id] = [];
          grouped[r.student_id].push(r);
        }
      });
      studentIds.forEach(id => {
        const summary = computeVirtueSummary(grouped[id] || []);
        scoreMap[id] = {
          total: summary.honorXp,
          available: summary.availablePoints,
        };
      });
    }
    return scoreMap;
  },

  /** ดึงเฉพาะคะแนน "บวก" สำหรับหน้าสาธารณะ (hall of fame) ผ่าน safe RPC — รวม photo_url */
  getPublicPositive: async (semester?: string, academicYear?: string) => {
    const { data, error } = await supabase.rpc('get_public_conduct_feed' as never, {
      p_academic_year: academicYear ?? null,
      p_semester: semester ?? null,
      p_limit: 2000,
    } as never);
    if (error) return { data: null, error };
    const mapped = ((data as Array<{
      id: string;
      student_id: string;
      type: string;
      score: number;
      category: string;
      reason: string;
      recorded_by: string | null;
      academic_year: string;
      semester: string;
      created_at: string;
      student_name: string;
      student_class: string;
      student_photo_url: string | null;
    }> | null) ?? []).map((r) => ({
      ...r,
      students: {
        name: r.student_name,
        class: r.student_class,
        photo_url: r.student_photo_url,
      },
    }));
    return { data: mapped, error: null };
  },

  /** บันทึกคะแนนความดี */
  insert: (record: ConductInsert) =>
    supabase.from('conduct_scores').insert(record as never),

  /** บันทึกคะแนนความดีหลายคนพร้อมกันแบบ atomic (RPC) */
  insertBulk: async (records: ConductInsert[]) => {
    if (records.length === 0) return { data: null, error: null };
    return supabase.rpc('insert_conduct_scores_bulk' as never, {
      p_records: records,
    } as never);
  },

  /** ลบประวัติคะแนน */
  delete: (id: string) =>
    supabase.from('conduct_scores').delete().eq('id', id),

  /** ดึงข้อมูลอันดับสุดยอดคนดีผ่าน RPC (High Performance — คิดคะแนนสะสมเกียรติยศ net score > 0) */
  getTop10Heroes: async (limitVal: number = 10, academicYear?: string, semester?: string) => {
    return supabase.rpc('get_top_heroes', {
      limit_val: limitVal,
      p_academic_year: academicYear ?? null,
      p_semester: semester ?? null,
    } as never) as unknown as Promise<{
      data: TopHeroRpcRow[] | null;
      error: { message: string } | null;
    }>;
  },

  /** ดึงอันดับคนดีพร้อมคะแนนคุณธรรม 5 มิติแบบ Batched ใน 1 query (Migration 615) */
  getTopHeroesEnriched: async (limitVal: number = 10, academicYear?: string) => {
    const { data, error } = await supabase.rpc('get_top_heroes_enriched', {
      p_limit: limitVal,
      p_academic_year: academicYear ?? undefined,
    });
    if (error) {
      return { data: null as TopHeroEnrichedRow[] | null, error };
    }
    const rows = (data ?? []).map((r) => {
      const rawPillars = (r.pillar_scores && typeof r.pillar_scores === 'object'
        ? r.pillar_scores
        : {}) as Record<string, unknown>;
      return {
        student_id: r.student_id,
        full_name: r.full_name,
        class_name: r.class_name,
        photo_url: r.photo_url ?? null,
        honor_xp: Number(r.honor_xp ?? 0),
        deeds_count: Number(r.deeds_count ?? 0),
        redeemable_points: Number(r.redeemable_points ?? 0),
        pillar_scores: {
          publicMind: Number(rawPillars.publicMind ?? 0),
          responsibility: Number(rawPillars.responsibility ?? 0),
          discipline: Number(rawPillars.discipline ?? 0),
          honesty: Number(rawPillars.honesty ?? 0),
          kindness: Number(rawPillars.kindness ?? 0),
        },
      } satisfies TopHeroEnrichedRow;
    });
    return { data: rows, error: null };
  },

  /** ดึงสถิติภาพรวมคะแนนความดีและจำนวนครั้งความดี */
  getSummaryStats: async (filters?: { academicYear?: string; semester?: string }): Promise<{ totalScores: number; totalDeeds: number }> => {
    const targetYear = await resolveAcademicYear(filters?.academicYear);
    const allRows: { score: number; type: string }[] = [];
    for (let from = 0; ; from += 1000) {
      let q = supabase
        .from('conduct_scores')
        .select('score, type')
        .eq('type', 'add')
        .order('id', { ascending: true })
        .range(from, from + 999);
      if (targetYear) {
        q = q.eq('academic_year', targetYear);
      }
      if (filters?.semester) {
        q = q.eq('semester', filters.semester);
      }
      const { data, error } = await q;
      if (error) return { totalScores: 0, totalDeeds: 0 };
      if (!data?.length) break;
      allRows.push(...data);
      if (data.length < 1000) break;
    }
    const sum = allRows.reduce((acc, curr) => acc + Number(curr.score || 0), 0);
    return { totalScores: sum, totalDeeds: allRows.length };
  },

  /** ดึงคะแนนสะสมห้องเรียนด้วย RPC (High Performance) */
  getClassroomXpSumOptimized: async (className: string, roomName: string): Promise<number> => {
    const { data, error } = await supabase.rpc('get_classroom_xp_sum', {
      class_name: className,
      room_name: roomName
    });
    if (error) {
      console.error('Error fetching classroom XP sum via RPC:', error);
      return 0;
    }
    return Number(data || 0);
  },

  // =========================================================
  // ฟีเจอร์เพิ่มเติมสำหรับธนาคารความดี (Single Source of Truth RPC)
  // =========================================================

  /**
   * ดึงโปรไฟล์ธนาคารความดีรายบุคคลจาก RPC `get_student_virtue_profile` (Migration 615)
   * - คะแนนสะสมเกียรติยศ (honorXp) และคะแนนพร้อมแลก (redeemablePoints) ตรงกับ lookup_student_balance 100%
   * - ไม่มีโบนัสภายนอก (+50 attendance ฯลฯ) มาทำให้คะแนนเพี้ยนระหว่างหน้า
   * - แยกรายการแลกของรางวัล/คูปองออกจากรายการหักคะแนนพฤติกรรมอย่างชัดเจน
   */
  getHeroProfile: async (studentId: string, academicYear?: string): Promise<HeroProfile> => {
    const targetYear = await resolveAcademicYear(academicYear);

    const { data, error } = await supabase.rpc('get_student_virtue_profile', {
      p_student_id: studentId,
      p_academic_year: targetYear || undefined,
    });

    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;

    const rawPillars = (row?.pillar_scores && typeof row.pillar_scores === 'object'
      ? row.pillar_scores
      : {}) as Record<string, unknown>;
    const rawCounts = (row?.pillar_counts && typeof row.pillar_counts === 'object'
      ? row.pillar_counts
      : {}) as Record<string, unknown>;
    const rawDeeds = Array.isArray(row?.recent_deeds)
      ? (row.recent_deeds as Array<Record<string, unknown>>)
      : [];

    const virtues = {
      publicMind: Number(rawPillars.publicMind ?? 0),
      responsibility: Number(rawPillars.responsibility ?? 0),
      discipline: Number(rawPillars.discipline ?? 0),
      honesty: Number(rawPillars.honesty ?? 0),
      kindness: Number(rawPillars.kindness ?? 0),
    };

    const counts = {
      publicMind: Number(rawCounts.publicMind ?? 0),
      responsibility: Number(rawCounts.responsibility ?? 0),
      discipline: Number(rawCounts.discipline ?? 0),
      honesty: Number(rawCounts.honesty ?? 0),
      kindness: Number(rawCounts.kindness ?? 0),
      punctuality: Number(rawCounts.punctuality ?? 0),
    };

    const honorXp = Number(row?.honor_xp ?? 0);
    const spentPoints = Number(row?.spent_points ?? 0);
    const pendingPoints = Number(row?.pending_points ?? 0);
    const redeemablePoints = Number(row?.redeemable_points ?? 0);
    const deedsCount = Number(row?.deeds_count ?? 0);

    const levelInfo = calculateHeroLevel(honorXp);

    const badges: HeroBadge[] = [
      {
        id: 'clean_hero',
        name: 'ผู้รักษาความสะอาด 🌱',
        icon: '🌱',
        description: 'มีจิตสาธารณะช่วยงานส่วนรวมและรักษาสิ่งแวดล้อม 5 ครั้ง',
        progress: Math.min(5, counts.publicMind),
        target: 5,
        unlocked: counts.publicMind >= 5,
      },
      {
        id: 'kind_friend',
        name: 'เพื่อนที่แสนดี ❤️',
        icon: '❤️',
        description: 'มีน้ำใจและช่วยเหลือเพื่อนฝูงบ่อยครั้ง 5 ครั้ง',
        progress: Math.min(5, counts.kindness),
        target: 5,
        unlocked: counts.kindness >= 5,
      },
      {
        id: 'responsible_hero',
        name: 'นักรับผิดชอบ 📘',
        icon: '📘',
        description: 'มีความรับผิดชอบส่งงานหรือทำภาระหน้าที่ 3 ครั้ง',
        progress: Math.min(3, counts.responsibility),
        target: 3,
        unlocked: counts.responsibility >= 3,
      },
      {
        id: 'on_time_hero',
        name: 'ตรงต่อเวลา ⏰',
        icon: '⏰',
        description: 'รักษาเวลา เข้าแถว หรือมาเรียนตรงเวลา 3 ครั้ง',
        progress: Math.min(3, counts.punctuality),
        target: 3,
        unlocked: counts.punctuality >= 3,
      },
      {
        id: 'honest_hero',
        name: 'น้ำใจงาม & ซื่อสัตย์ 🤝',
        icon: '🤝',
        description: 'ซื่อสัตย์สุจริต เก็บของได้ส่งคืน หรือพูดความจริง 2 ครั้ง',
        progress: Math.min(2, counts.honesty),
        target: 2,
        unlocked: counts.honesty >= 2,
      },
    ];

    const timeline: HeroTimelineItem[] = rawDeeds.map((d) => {
      const recType: 'add' | 'deduct' = d.type === 'deduct' ? 'deduct' : 'add';
      const recCategory = String(d.category ?? '');
      const recReason = String(d.reason ?? '');
      const isRewardDeduction = isRewardDeductionRecord({
        category: recCategory,
        is_reward_deduction: d.is_reward_deduction === true,
      });

      const message =
        recType === 'add'
          ? getEmotionalFeedback(recCategory, recReason)
          : isRewardDeduction
            ? 'ใช้คะแนนความดีพร้อมแลก (คะแนนสะสมเกียรติยศไม่ลดลง) 🎁'
            : 'ทบทวนตนเองเพื่อพัฒนาพฤติกรรมให้ดียิ่งขึ้น 🛡️';

      return {
        id: String(d.id ?? ''),
        date: String(d.created_at ?? ''),
        title: recReason,
        category: recCategory,
        xp: Number(d.score ?? 0),
        type: recType,
        isRewardDeduction,
        recordedBy: typeof d.recorded_by === 'string' ? d.recorded_by : null,
        recordedByPhotoUrl:
          typeof d.recorded_by_photo_url === 'string' ? d.recorded_by_photo_url : null,
        message,
      };
    });

    return {
      studentId,
      academicYear: row?.academic_year || targetYear,
      totalXp: honorXp,
      honorXp,
      spentPoints,
      pendingPoints,
      redeemablePoints,
      deedsCount,
      level: levelInfo.level,
      heroTitle: levelInfo.title,
      xpInLevel: levelInfo.xpInLevel,
      xpNeededForNextLevel: levelInfo.xpNeededForNextLevel,
      progressPercent: levelInfo.progressPercent,
      virtues,
      badges,
      timeline,
    };
  },

  /** ดึงเป้าหมายกลุ่มของห้องเรียน */
  getClassroomGoal: async (className: string, roomName: string): Promise<ClassroomGoal | null> => {
    const { data, error } = await supabase
      .from('classroom_goals')
      .select('*')
      .eq('class', className)
      .eq('room', roomName)
      .maybeSingle();

    if (error) return null;
    return data as ClassroomGoal;
  },

  /** อัปเดตหรือสร้างเป้าหมายของห้องเรียน */
  upsertClassroomGoal: async (className: string, roomName: string, targetXp: number, reward: string) => {
    return supabase
      .from('classroom_goals')
      .upsert({
        class: className,
        room: roomName,
        target_xp: targetXp,
        reward,
        updated_at: new Date().toISOString()
      }, { onConflict: 'class,room' });
  },

  /** รวมคะแนน XP ทั้งหมดของห้องเรียนในปัจจุบัน (ผ่าน safe RPC ไม่ query students ตรง) */
  getClassroomXpSum: async (className: string, roomName: string, _semester?: string, _academicYear?: string): Promise<number> => {
    return conductService.getClassroomXpSumOptimized(className, roomName);
  },

  // ─── Classroom Privilege Tokens (คูปองสิทธิ์พิเศษในห้องเรียน) ───

  /** ดึงรายการคูปองสิทธิ์พิเศษประจำห้องเรียน */
  getPrivilegesByClass: async (className: string, roomName?: string): Promise<ClassroomPrivilege[]> => {
    let query = supabase
      .from('classroom_privileges')
      .select('*')
      .eq('class', className)
      .order('virtue_points_cost', { ascending: true });

    if (roomName !== undefined && roomName !== null && roomName !== '') {
      query = query.or(`room.eq.${roomName},room.is.null,room.eq.''`);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching classroom privileges:', error);
      return [];
    }
    return (data || []) as unknown as ClassroomPrivilege[];
  },

  /** สร้างคูปองสิทธิ์พิเศษใหม่ */
  createPrivilege: async (privilege: ClassroomPrivilegeInsert) => {
    return supabase.from('classroom_privileges').insert(privilege).select().single();
  },

  /** อัปเดตคูปองสิทธิ์พิเศษ */
  updatePrivilege: async (id: string, updates: Partial<ClassroomPrivilegeInsert>) => {
    return supabase
      .from('classroom_privileges')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);
  },

  /** ลบคูปองสิทธิ์พิเศษ */
  deletePrivilege: async (id: string) => {
    return supabase.from('classroom_privileges').delete().eq('id', id);
  },

  /** เพิ่มชุดคูปองแนะนำเริ่มต้นสำหรับห้องเรียน */
  seedDefaultPrivileges: async (className: string, roomName: string = '', staffId?: string) => {
    const toInsert = DEFAULT_CLASSROOM_PRIVILEGES.map(p => ({
      ...p,
      class: className,
      room: roomName || '',
      created_by: staffId || null,
      is_active: true,
    }));
    return supabase.from('classroom_privileges').insert(toInsert);
  },

  /** แลกคูปองสิทธิ์พิเศษ (เรียก RPC Atomic Transaction) */
  redeemPrivilege: async (
    privilegeId: string,
    studentId: string,
    academicYear?: string,
    semester?: string,
    studentCode?: string
  ): Promise<{ success: boolean; redemptionId?: string; error?: string }> => {
    const { data, error } = await supabase.rpc('redeem_classroom_privilege', {
      p_privilege_id: privilegeId,
      p_student_id: studentId,
      p_academic_year: academicYear,
      p_semester: semester,
      p_student_code: studentCode ?? null,
    });

    if (error) {
      console.error('Error redeeming privilege:', error);
      let errorMsg = error.message;
      if (errorMsg.includes('STUDENT_CODE_VERIFICATION_REQUIRED')) {
        errorMsg = 'กรุณายืนยันรหัสนักเรียนให้ถูกต้อง';
      } else if (errorMsg.includes('INSUFFICIENT_VIRTUE_POINTS')) {
        errorMsg = 'คะแนนความดีสะสมพร้อมแลกไม่เพียงพอ';
      } else if (errorMsg.includes('PRIVILEGE_OUT_OF_STOCK')) {
        errorMsg = 'คูปองนี้หมดสต็อกแล้ว';
      } else if (errorMsg.includes('PRIVILEGE_INACTIVE')) {
        errorMsg = 'คูปองนี้ปิดใช้งานอยู่';
      }
      return { success: false, error: errorMsg };
    }

    return { success: true, redemptionId: data as string };
  },

  /** คุณครูกดยืนยันการใช้สิทธิ์คูปอง (Mark Used) */
  markPrivilegeUsed: async (redemptionId: string, usedByStaffId?: string) => {
    return supabase
      .from('privilege_redemptions')
      .update({
        status: 'used',
        used_at: new Date().toISOString(),
        used_by: usedByStaffId || null,
      })
      .eq('id', redemptionId);
  },

  /** ยกเลิกการใช้สิทธิ์คูปองแบบ Atomic (คืนคะแนนความดี + คืนสต็อก ผ่าน RPC Migration 615) */
  cancelPrivilegeRedemption: async (
    redemptionId: string,
  ): Promise<{ data: CancelPrivilegeRedemptionResult | null; error: { message: string } | null }> => {
    const { data, error } = await supabase.rpc('cancel_classroom_privilege_redemption', {
      p_redemption_id: redemptionId,
    });
    if (error) {
      let msg = error.message;
      if (msg.includes('REDEMPTION_ALREADY_CANCELLED')) {
        msg = 'คูปองนี้ถูกยกเลิกไปแล้ว';
      } else if (msg.includes('REDEMPTION_NOT_FOUND')) {
        msg = 'ไม่พบรายการแลกคูปองนี้';
      } else if (msg.includes('NOT_AUTHORIZED')) {
        msg = 'คุณไม่มีสิทธิ์ยกเลิกคูปองนี้';
      }
      return { data: null, error: { message: msg } };
    }
    const row = Array.isArray(data) ? data[0] : data;
    return {
      data: row
        ? {
            redemption_id: row.redemption_id,
            status: row.status,
            refunded_points: Number(row.refunded_points ?? 0),
            stock_restored: Boolean(row.stock_restored),
          }
        : null,
      error: null,
    };
  },

  /** ดึงประวัติการแลกคูปองของห้องเรียน */
  getRedemptionsByClass: async (
    className: string,
    roomName?: string,
    academicYear?: string
  ): Promise<PrivilegeRedemption[]> => {
    let query = supabase
      .from('privilege_redemptions')
      .select(`
        *,
        classroom_privileges (*),
        students (name, class, room, photo_url, student_code)
      `)
      .order('redeemed_at', { ascending: false });

    if (academicYear) {
      query = query.eq('academic_year', academicYear);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching redemptions:', error);
      return [];
    }

    let list = (data || []) as unknown as PrivilegeRedemption[];
    if (className) {
      list = list.filter(r => r.students?.class === className);
    }
    if (roomName) {
      list = list.filter(r => (r.students?.room || '') === roomName);
    }
    return list;
  },

  /** ดึงรายการคูปองของนักเรียนรายบุคคล */
  getStudentPrivileges: async (
    studentId: string,
    academicYear?: string
  ): Promise<PrivilegeRedemption[]> => {
    let query = supabase
      .from('privilege_redemptions')
      .select(`
        *,
        classroom_privileges (*)
      `)
      .eq('student_id', studentId)
      .order('redeemed_at', { ascending: false });

    if (academicYear) {
      query = query.eq('academic_year', academicYear);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching student privileges:', error);
      return [];
    }
    return (data || []) as unknown as PrivilegeRedemption[];
  }
};
