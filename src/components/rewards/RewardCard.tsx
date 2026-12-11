import { Gift, Package, Globe2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useSchoolSettings } from '@/hooks/useSchoolSettings';
import { tierFor } from './tier';
import type { Reward, StudentBalanceLookup } from '@/services/waste-bank.service';
import { RewardCostDisplay } from './RewardCostDisplay';
import { canAffordDualWalletReward, getRewardTierAnchor } from './reward-cost';
import { OptimizedImage } from '@/components/ui/OptimizedImage';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { getOptimizedImageUrl } from '@/utils/imageOptimization';

interface RewardCardProps {
  reward: Reward;
  onClaim: (reward: Reward) => void;
  priority?: boolean;
  /** Optional looked-up student to display live affordability badges per wallet */
  student?: StudentBalanceLookup | null;
}

function cleanThaiTitle(name: string | null): string | null {
  if (!name) return null;
  return name.trim().replace(/^(นาย|นางสาว|นาง|ดร\.|ครู|อาจารย์)\s*/, '');
}

export function RewardCard({ reward, onClaim, priority = false, student = null }: RewardCardProps) {
  const { settings } = useSchoolSettings();
  const tier = tierFor(getRewardTierAnchor(reward));
  const outOfStock = reward.stock !== null && reward.stock !== undefined && reward.stock <= 0;

  const ownerName = reward.staff?.name || reward.administrators?.name || null;
  const ownerPhoto = reward.staff?.photo_url || reward.administrators?.photo_url || null;
  const isCentral = !reward.staff && !reward.administrators;

  const affordability = student
    ? canAffordDualWalletReward(
        {
          wasteAvailable: student.waste_points_available,
          virtueAvailable: student.virtue_points_available,
        },
        reward,
        1,
      )
    : null;

  return (
    <div
      className={cn(
        'group relative bg-card border border-border rounded-2xl overflow-hidden flex flex-col h-full transform-gpu',
        'transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-bank-waste-border',
        affordability?.eligible && 'ring-1 ring-bank-waste-border',
      )}
    >
      {/* ── Image area (unobstructed product photo) ── */}
      <div className={cn('relative aspect-square overflow-hidden shrink-0', tier.surface)}>
        {reward.image_url ? (
          <OptimizedImage
            src={reward.image_url}
            alt={reward.name}
            preset="rewardCard"
            priority={priority}
            className="group-hover:scale-105 transition-transform duration-500"
            fallback={
              <Gift className="w-14 h-14 opacity-40 text-muted-foreground" />
            }
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <Gift className="w-14 h-14 opacity-40" />
          </div>
        )}

        {/* Tier badge — top-left */}
        <div className="absolute top-2.5 left-2.5 z-10">
          <Badge className={cn('border gap-1 shadow-sm text-[11px]', tier.badge)}>
            <span>{tier.emoji}</span>
            <span className="font-semibold">{tier.label}</span>
          </Badge>
        </div>

        {/* Stock badge — top-right */}
        {reward.stock !== null && reward.stock !== undefined && (
          <div className="absolute top-2.5 right-2.5 z-10">
            <Badge
              variant="outline"
              className={cn(
                'gap-1 bg-card/95 shadow-sm border text-[11px]',
                outOfStock
                  ? 'text-destructive border-destructive/40 bg-destructive/10'
                  : 'text-muted-foreground border-border',
              )}
            >
              <Package className="w-3 h-3" />
              {outOfStock ? 'หมด' : `เหลือ ${reward.stock}`}
            </Badge>
          </div>
        )}
      </div>

      {/* ── Content area ── */}
      <div className="p-3 flex-1 flex flex-col justify-between gap-2">
        <div className="space-y-1.5">
          <h3
            className="font-semibold text-foreground text-sm md:text-base line-clamp-1 group-hover:text-bank-waste-ink transition-colors duration-200"
            title={reward.name}
          >
            {reward.name}
          </h3>

          {/* Compact owner attribution (Rule 14.13 PersonAvatar, never blocks photo) */}
          <div className="flex items-center gap-1.5 min-w-0">
            {isCentral ? (
              <>
                {settings.school_logo_url ? (
                  <img
                    src={getOptimizedImageUrl(settings.school_logo_url, { width: 40, height: 40 })}
                    alt={settings.school_name || 'โลโก้โรงเรียน'}
                    decoding="async"
                    loading="lazy"
                    className="w-5 h-5 rounded-full object-cover shrink-0 border border-border"
                  />
                ) : (
                  <span className="w-5 h-5 rounded-full bg-bank-virtue-soft text-bank-virtue flex items-center justify-center shrink-0">
                    <Globe2 className="w-3 h-3" />
                  </span>
                )}
                <span className="text-[11px] font-medium text-muted-foreground truncate">
                  รางวัลกลางโรงเรียน
                </span>
              </>
            ) : (
              <>
                <PersonAvatar
                  name={ownerName ?? 'ครู'}
                  photoUrl={ownerPhoto}
                  size="xs"
                  className="w-5 h-5 shrink-0"
                />
                <span
                  className="text-[11px] font-medium text-muted-foreground truncate"
                  title={`ครู${cleanThaiTitle(ownerName)}`}
                >
                  ครู{cleanThaiTitle(ownerName)}
                </span>
              </>
            )}
          </div>

          {reward.description && (
            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {reward.description}
            </p>
          )}

          {/* Live affordability pill when student balance is checked */}
          {affordability && !outOfStock && (
            <div className="pt-0.5">
              {affordability.eligible ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-bank-waste-soft border border-bank-waste-border px-2 py-0.5 text-[11px] font-semibold text-bank-waste-ink">
                  <CheckCircle2 className="w-3 h-3 text-bank-waste shrink-0" />
                  แลกได้เลย
                </span>
              ) : (
                <span className="inline-flex flex-wrap items-center gap-1 rounded-full bg-muted border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                  {affordability.missingWaste > 0 && `ขาดขยะ ${affordability.missingWaste}`}
                  {affordability.missingWaste > 0 && affordability.missingVirtue > 0 && ' · '}
                  {affordability.missingVirtue > 0 && `ขาดความดี ${affordability.missingVirtue}`}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Points and action button */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 mt-auto border-t border-border/60">
          <RewardCostDisplay waste={reward.waste_points_cost} virtue={reward.virtue_points_cost} className="shrink-0 text-xs" />
          <Button
            size="sm"
            disabled={outOfStock}
            onClick={() => onClaim(reward)}
            className={cn(
              'h-8 text-xs px-3 font-semibold transition-all active:scale-95 shrink-0 shadow-sm',
              outOfStock
                ? 'bg-muted text-muted-foreground'
                : 'bg-bank-waste hover:bg-bank-waste/90 text-bank-waste-foreground',
            )}
          >
            {outOfStock ? 'หมด' : 'แลกรางวัล'}
          </Button>
        </div>
      </div>
    </div>
  );
}
