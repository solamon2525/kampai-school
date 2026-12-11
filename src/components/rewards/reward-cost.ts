import type { Reward, StudentBalanceLookup } from '@/services/waste-bank.service';

export interface WalletBalanceInput {
  wasteAvailable: number;
  virtueAvailable: number;
}

export interface DualWalletRewardCost {
  points_cost?: number | null;
  waste_points_cost?: number | null;
  virtue_points_cost?: number | null;
  stock?: number | null;
  is_active?: boolean | null;
}

export type RewardWalletKind = 'waste' | 'virtue' | 'mixed' | 'free';

export function getRewardWalletCosts(reward: DualWalletRewardCost): {
  wasteUnitCost: number;
  virtueUnitCost: number;
} {
  const wasteUnitCost = Math.max(0, Number(reward.waste_points_cost ?? reward.points_cost ?? 0));
  const virtueUnitCost = Math.max(0, Number(reward.virtue_points_cost ?? 0));
  return { wasteUnitCost, virtueUnitCost };
}

export function getRewardWalletKind(reward: DualWalletRewardCost): RewardWalletKind {
  const { wasteUnitCost, virtueUnitCost } = getRewardWalletCosts(reward);
  if (wasteUnitCost > 0 && virtueUnitCost > 0) return 'mixed';
  if (wasteUnitCost > 0) return 'waste';
  if (virtueUnitCost > 0) return 'virtue';
  return 'free';
}

/**
 * Single-wallet anchor value used for visual tier badges without ever summing
 * Waste Bank points and Virtue Bank points together.
 */
export function getRewardTierAnchor(reward: DualWalletRewardCost): number {
  const { wasteUnitCost, virtueUnitCost } = getRewardWalletCosts(reward);
  return Math.max(wasteUnitCost, virtueUnitCost);
}

/**
 * Stable catalog comparator that orders rewards by separated wallet requirements
 * (highest single-wallet cost first, then waste cost, virtue cost, name) without
 * summing independent currencies.
 */
export function compareRewardsByWalletCost(
  a: Pick<Reward, 'name' | 'points_cost' | 'waste_points_cost' | 'virtue_points_cost'>,
  b: Pick<Reward, 'name' | 'points_cost' | 'waste_points_cost' | 'virtue_points_cost'>,
): number {
  const ca = getRewardWalletCosts(a);
  const cb = getRewardWalletCosts(b);
  const anchorDiff = Math.max(ca.wasteUnitCost, ca.virtueUnitCost) - Math.max(cb.wasteUnitCost, cb.virtueUnitCost);
  if (anchorDiff !== 0) return anchorDiff;
  if (ca.wasteUnitCost !== cb.wasteUnitCost) return ca.wasteUnitCost - cb.wasteUnitCost;
  if (ca.virtueUnitCost !== cb.virtueUnitCost) return ca.virtueUnitCost - cb.virtueUnitCost;
  return (a.name ?? '').localeCompare(b.name ?? '', 'th');
}

/**
 * Canonical dual-wallet affordability check. Evaluates Waste Bank points,
 * Virtue Bank spendable points, active status, and stock independently.
 */
export function canAffordDualWalletReward(
  balance: WalletBalanceInput,
  reward: DualWalletRewardCost,
  quantity: number = 1,
) {
  const qty = Math.max(1, Math.floor(quantity));
  const { wasteUnitCost, virtueUnitCost } = getRewardWalletCosts(reward);
  const wasteCost = wasteUnitCost * qty;
  const virtueCost = virtueUnitCost * qty;

  if (reward.is_active === false) {
    return { eligible: false, reason: 'inactive' as const, wasteCost, virtueCost, missingWaste: 0, missingVirtue: 0 };
  }
  if (reward.stock !== null && reward.stock !== undefined && reward.stock < qty) {
    return { eligible: false, reason: 'out_of_stock' as const, wasteCost, virtueCost, missingWaste: 0, missingVirtue: 0 };
  }
  const missingWaste = Math.max(0, wasteCost - Math.max(0, balance.wasteAvailable));
  const missingVirtue = Math.max(0, virtueCost - Math.max(0, balance.virtueAvailable));
  if (missingWaste > 0 && missingVirtue > 0) {
    return { eligible: false, reason: 'insufficient_both' as const, wasteCost, virtueCost, missingWaste, missingVirtue };
  }
  if (missingWaste > 0) {
    return { eligible: false, reason: 'insufficient_waste' as const, wasteCost, virtueCost, missingWaste, missingVirtue };
  }
  if (missingVirtue > 0) {
    return { eligible: false, reason: 'insufficient_virtue' as const, wasteCost, virtueCost, missingWaste, missingVirtue };
  }
  return { eligible: true, reason: 'ok' as const, wasteCost, virtueCost, missingWaste: 0, missingVirtue: 0 };
}

export function canAffordReward(
  reward: DualWalletRewardCost,
  student: Pick<StudentBalanceLookup, 'waste_points_available' | 'virtue_points_available'>,
  quantity = 1,
): boolean {
  return canAffordDualWalletReward(
    {
      wasteAvailable: student.waste_points_available,
      virtueAvailable: student.virtue_points_available,
    },
    reward,
    quantity,
  ).eligible;
}

export function maxAffordableQuantity(
  reward: DualWalletRewardCost,
  student: Pick<StudentBalanceLookup, 'waste_points_available' | 'virtue_points_available'>,
): number {
  const { wasteUnitCost, virtueUnitCost } = getRewardWalletCosts(reward);
  const wasteMax = wasteUnitCost > 0
    ? Math.floor(Math.max(0, student.waste_points_available) / wasteUnitCost)
    : Infinity;
  const virtueMax = virtueUnitCost > 0
    ? Math.floor(Math.max(0, student.virtue_points_available) / virtueUnitCost)
    : Infinity;
  const stockMax = reward.stock !== null && reward.stock !== undefined ? Math.max(0, reward.stock) : Infinity;
  const limit = Math.min(wasteMax, virtueMax, stockMax);
  return Number.isFinite(limit) ? Math.max(0, limit) : 99;
}
