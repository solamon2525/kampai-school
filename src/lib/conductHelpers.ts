export interface ConductScoreMetricInput {
  type: 'add' | 'deduct' | string;
  score: number;
  category?: string | null;
  reward_claim_id?: string | null;
  is_reward_deduction?: boolean | null;
}

export interface VirtueSummary {
  rawNetXp: number;
  honorXp: number;
  spentVirtue: number;
  availablePoints: number;
  hasNegativeBalance: boolean;
}

export type ConductTimelineKind = 'add' | 'reward' | 'deduct';

export type VirtuePillarKey =
  | 'publicMind'
  | 'responsibility'
  | 'discipline'
  | 'honesty'
  | 'kindness';

export interface VirtuePillarMeta {
  key: VirtuePillarKey;
  label: string;
  shortLabel: string;
  accentBorder: string;
  badgeClass: string;
  barClass: string;
  feedback: string;
}

/**
 * Light-mode only, DESIGN.md-compliant 5-pillar palette (ZERO purple/violet/indigo/pink).
 */
export const VIRTUE_PILLAR_META: Record<VirtuePillarKey, VirtuePillarMeta> = {
  publicMind: {
    key: 'publicMind',
    label: 'จิตสาธารณะ 🌱',
    shortLabel: 'จิตสาธารณะ',
    accentBorder: 'border-l-emerald-600',
    badgeClass: 'bg-emerald-50 text-emerald-900 border border-emerald-300',
    barClass: 'bg-emerald-600',
    feedback: 'ความดีด้านจิตสาธารณะของหนู ช่วยให้โรงเรียนและเพื่อนๆ มีสิ่งแวดล้อมที่น่าอยู่และน่าเรียนรู้ยิ่งขึ้น 🌱',
  },
  responsibility: {
    key: 'responsibility',
    label: 'ความรับผิดชอบ 📘',
    shortLabel: 'รับผิดชอบ',
    accentBorder: 'border-l-bank-virtue',
    badgeClass: 'bg-bank-virtue-soft text-bank-virtue-ink border border-bank-virtue-border',
    barClass: 'bg-bank-virtue',
    feedback: 'ความรับผิดชอบและการทำหน้าที่ของหนูอย่างเต็มความสามารถ เป็นเรื่องที่น่ายกย่องและเป็นแบบอย่างที่ดีเยี่ยม 📘',
  },
  discipline: {
    key: 'discipline',
    label: 'วินัย ⏰',
    shortLabel: 'วินัย',
    accentBorder: 'border-l-teal-600',
    badgeClass: 'bg-teal-50 text-teal-900 border border-teal-300',
    barClass: 'bg-teal-600',
    feedback: 'ความมีระเบียบวินัยและการตรงต่อเวลาของหนู เป็นรากฐานสำคัญของผู้นำที่ดีในอนาคต ⏰',
  },
  honesty: {
    key: 'honesty',
    label: 'ซื่อสัตย์ 🤝',
    shortLabel: 'ซื่อสัตย์',
    accentBorder: 'border-l-amber-600',
    badgeClass: 'bg-amber-50 text-amber-900 border border-amber-300',
    barClass: 'bg-amber-600',
    feedback: 'ความซื่อสัตย์สุจริตของหนูเป็นเรื่องที่ประเสริฐสุด นำพาความเชื่อมั่นและเกียรติยศที่น่าภูมิใจมาสู่ตนเอง 🤝',
  },
  kindness: {
    key: 'kindness',
    label: 'น้ำใจ ❤️',
    shortLabel: 'น้ำใจ',
    accentBorder: 'border-l-orange-600',
    badgeClass: 'bg-orange-50 text-orange-900 border border-orange-300',
    barClass: 'bg-orange-600',
    feedback: 'ความมีน้ำใจและการช่วยเหลือแบ่งปันของหนู เติมเต็มรอยยิ้มและความอบอุ่นให้สังคมรอบตัวมีความสุข ❤️',
  },
};

export function isRewardDeductionRecord(
  record: Pick<ConductScoreMetricInput, 'category' | 'reward_claim_id' | 'is_reward_deduction'>,
): boolean {
  return (
    record.is_reward_deduction === true ||
    record.reward_claim_id != null ||
    record.category === 'reward'
  );
}

export function getConductTimelineKind(
  record: Pick<ConductScoreMetricInput, 'type' | 'category' | 'reward_claim_id' | 'is_reward_deduction'>,
): ConductTimelineKind {
  if (record.type === 'add') return 'add';
  if (isRewardDeductionRecord(record)) return 'reward';
  return 'deduct';
}

export function computeVirtueSummary(
  records: ConductScoreMetricInput[],
  pendingVirtuePoints: number = 0,
): VirtueSummary {
  let rawNetXp = 0;
  let spentConfirmed = 0;

  for (const r of records) {
    const pts = Number(r.score) || 0;
    if (r.type === 'add') {
      rawNetXp += pts;
    } else if (isRewardDeductionRecord(r)) {
      spentConfirmed += pts;
    } else {
      rawNetXp -= pts;
    }
  }

  const honorXp = Math.max(0, rawNetXp);
  const spentVirtue = spentConfirmed + Math.max(0, pendingVirtuePoints);
  const availablePoints = Math.max(0, honorXp - spentVirtue);

  return {
    rawNetXp,
    honorXp,
    spentVirtue,
    availablePoints,
    hasNegativeBalance: rawNetXp < 0,
  };
}
