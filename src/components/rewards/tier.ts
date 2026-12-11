// Auto-bucket reward into a visual tier based on its primary single-wallet cost anchor.
// Uses Light-only semantic tokens from DESIGN.md.

export type RewardTierKey = 'starter' | 'good' | 'great' | 'elite';

export interface RewardTier {
  key: RewardTierKey;
  emoji: string;
  label: string;
  range: string;
  badge: string;
  ring: string;
  surface: string;
}

export const TIERS: RewardTier[] = [
  {
    key: 'starter',
    emoji: '🌱',
    label: 'ระดับเริ่มต้น',
    range: '0–50',
    badge: 'bg-bank-waste-soft text-bank-waste-ink border-bank-waste-border',
    ring: 'ring-bank-waste-border',
    surface: 'bg-bank-waste-soft/60',
  },
  {
    key: 'good',
    emoji: '🌿',
    label: 'ระดับดี',
    range: '51–150',
    badge: 'bg-muted text-primary border-border',
    ring: 'ring-border',
    surface: 'bg-muted/70',
  },
  {
    key: 'great',
    emoji: '🌳',
    label: 'ระดับเยี่ยม',
    range: '151–300',
    badge: 'bg-bank-virtue-soft text-bank-virtue-ink border-bank-virtue-border',
    ring: 'ring-bank-virtue-border',
    surface: 'bg-bank-virtue-soft/60',
  },
  {
    key: 'elite',
    emoji: '🏆',
    label: 'ระดับเลิศ',
    range: '301+',
    badge: 'bg-bank-savings-soft text-bank-savings-ink border-bank-savings-border',
    ring: 'ring-bank-savings-border',
    surface: 'bg-bank-savings-soft/60',
  },
];

export function tierFor(anchorPoints: number): RewardTier {
  if (anchorPoints <= 50) return TIERS[0];
  if (anchorPoints <= 150) return TIERS[1];
  if (anchorPoints <= 300) return TIERS[2];
  return TIERS[3];
}
