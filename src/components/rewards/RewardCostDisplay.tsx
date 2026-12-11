import { Recycle, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RewardCostDisplayProps {
  waste: number;
  virtue: number;
  multiplier?: number;
  className?: string;
}

export const RewardCostDisplay = ({ waste, virtue, multiplier = 1, className }: RewardCostDisplayProps) => (
  <span className={cn('inline-flex flex-wrap items-center gap-2 text-sm font-bold tabular-nums', className)}>
    {waste > 0 ? (
      <span className="inline-flex items-center gap-1 text-bank-waste-ink">
        <Recycle className="h-4 w-4 text-bank-waste shrink-0" /> ขยะ {(waste * multiplier).toLocaleString('th-TH')}
      </span>
    ) : null}
    {virtue > 0 ? (
      <span className="inline-flex items-center gap-1 text-bank-virtue-ink">
        <Star className="h-4 w-4 text-bank-virtue shrink-0" /> ความดี {(virtue * multiplier).toLocaleString('th-TH')}
      </span>
    ) : null}
  </span>
);
