import { Gem, Award, Sparkles, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getSaverTier, type SaverTier } from '@/services/savings.service';

interface Props {
  depositCount: number | null | undefined;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showLabel?: boolean;
}

// Light-mode semantic & 3-bank high-contrast badges (WCAG AA, zero forbidden colors)
const TIER_STYLE: Record<SaverTier, {
  bg: string;
  text: string;
  icon: React.ReactNode;
  label: string;
}> = {
  Diamond: {
    bg: 'bg-bank-virtue border border-bank-virtue',
    text: 'text-bank-virtue-foreground',
    icon: <Gem className="w-3 h-3 shrink-0" />,
    label: 'Diamond',
  },
  Platinum: {
    bg: 'bg-bank-virtue-soft border border-bank-virtue-border',
    text: 'text-bank-virtue-ink',
    icon: <Star className="w-3 h-3 shrink-0" />,
    label: 'Platinum',
  },
  Gold: {
    bg: 'bg-bank-savings border border-bank-savings',
    text: 'text-bank-savings-foreground',
    icon: <Award className="w-3 h-3 shrink-0" />,
    label: 'Gold',
  },
  Silver: {
    bg: 'bg-muted border border-border',
    text: 'text-foreground',
    icon: <Award className="w-3 h-3 shrink-0" />,
    label: 'Silver',
  },
  Bronze: {
    bg: 'bg-bank-savings-soft border border-bank-savings-border',
    text: 'text-bank-savings-ink',
    icon: <Award className="w-3 h-3 shrink-0" />,
    label: 'Bronze',
  },
  Beginner: {
    bg: 'bg-bank-waste-soft border border-bank-waste-border',
    text: 'text-bank-waste-ink',
    icon: <Sparkles className="w-3 h-3 shrink-0" />,
    label: 'Beginner',
  },
};

export const SaverTierBadge = ({
  depositCount,
  size = 'md',
  className,
  showLabel = true,
}: Props) => {
  const tier = getSaverTier(depositCount);
  if (!tier) return null;
  const style = TIER_STYLE[tier];

  const sizeClass =
    size === 'sm'
      ? 'text-[11px] px-2 py-0.5 gap-1'
      : size === 'lg'
        ? 'text-sm px-3 py-1.5 gap-1.5'
        : 'text-xs px-2.5 py-1 gap-1.5';

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-bold tracking-wide shadow-2xs',
        style.bg,
        style.text,
        sizeClass,
        className,
      )}
    >
      {style.icon}
      {showLabel && <span>{style.label}</span>}
    </span>
  );
};
