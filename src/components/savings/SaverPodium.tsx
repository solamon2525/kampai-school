import { Crown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { SaverTierBadge } from './SaverTierBadge';

interface PodiumEntry {
  student_id: string | null;
  full_name: string | null;
  class_name: string | null;
  photo_url: string | null;
  deposit_count: number | null;
}

interface Props {
  entries: PodiumEntry[]; // top 3
}

const PODIUM_CONFIG = [
  // Rank 1 — Warm Gold-Bronze (Savings Bank primary)
  {
    rankLabel: 'อันดับ 1',
    medal: '🥇',
    cardClass: 'border-bank-savings bg-bank-savings-soft/80 shadow-md sm:min-h-[220px]',
    rankPillClass: 'bg-bank-savings text-bank-savings-foreground',
    countClass: 'text-bank-savings-ink',
    ringClass: 'ring-bank-savings/50',
    orderClass: 'order-1 sm:order-2',
    showCrown: true,
  },
  // Rank 2 — Deep Navy subtle (Virtue-inspired neutral silver)
  {
    rankLabel: 'อันดับ 2',
    medal: '🥈',
    cardClass: 'border-bank-virtue-border bg-card shadow-sm sm:min-h-[192px]',
    rankPillClass: 'bg-bank-virtue-soft text-bank-virtue-ink border border-bank-virtue-border',
    countClass: 'text-foreground',
    ringClass: 'ring-bank-virtue-border',
    orderClass: 'order-2 sm:order-1',
    showCrown: false,
  },
  // Rank 3 — Soft Forest/Warm neutral bronze
  {
    rankLabel: 'อันดับ 3',
    medal: '🥉',
    cardClass: 'border-bank-savings-border bg-card shadow-sm sm:min-h-[176px]',
    rankPillClass: 'bg-muted text-foreground border border-border',
    countClass: 'text-foreground',
    ringClass: 'ring-border',
    orderClass: 'order-3 sm:order-3',
    showCrown: false,
  },
] as const;

export const SaverPodium = ({ entries }: Props) => {
  if (entries.length === 0) return null;

  const topThree = entries.slice(0, 3);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4 max-w-3xl mx-auto sm:items-end pt-2">
      {topThree.map((entry, rank) => {
        const cfg = PODIUM_CONFIG[rank] ?? PODIUM_CONFIG[2];
        const isFirst = rank === 0;

        return (
          <div
            key={entry.student_id ?? rank}
            className={cn(
              'rounded-2xl border-2 p-4 text-center flex flex-row sm:flex-col items-center sm:justify-end gap-3.5 sm:gap-2 transition-shadow',
              cfg.cardClass,
              cfg.orderClass,
            )}
          >
            {/* Avatar + rank indicator (no negative overflow on 360px) */}
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div className="inline-flex items-center gap-1">
                {cfg.showCrown && (
                  <Crown className="w-4 h-4 text-bank-savings shrink-0" aria-hidden="true" />
                )}
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold',
                    cfg.rankPillClass,
                  )}
                >
                  <span aria-hidden="true">{cfg.medal}</span>
                  <span>{cfg.rankLabel}</span>
                </span>
              </div>
              <PersonAvatar
                name={entry.full_name ?? '?'}
                photoUrl={entry.photo_url}
                size={isFirst ? 'lg' : 'md'}
                className={cn('ring-2 shadow-xs', cfg.ringClass)}
              />
            </div>

            {/* Name + Class + Count + Tier */}
            <div className="min-w-0 flex-1 sm:w-full text-left sm:text-center space-y-1">
              <p className="text-sm md:text-base font-extrabold text-foreground truncate">
                {entry.full_name ?? '—'}
              </p>
              <p className="text-xs font-medium text-muted-foreground">
                {entry.class_name ? `ชั้น ${entry.class_name}` : '—'}
              </p>
              <div className="flex flex-wrap items-center sm:justify-center gap-2 pt-0.5">
                <div className={cn('text-lg md:text-2xl font-black tabular-nums leading-none', cfg.countClass)}>
                  {Number(entry.deposit_count ?? 0).toLocaleString('th-TH')}
                  <span className="text-xs font-semibold text-muted-foreground ml-1">ครั้ง</span>
                </div>
                <SaverTierBadge depositCount={entry.deposit_count} size="sm" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
