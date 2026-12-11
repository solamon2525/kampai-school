import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BANK_THEME, type BankDomain } from './bank-theme';

export interface BankWalletPillProps {
  bank: BankDomain;
  value: number | string;
  label?: string;
  unit?: string;
  icon?: LucideIcon;
  size?: 'sm' | 'md';
  emphasis?: 'soft' | 'solid';
  className?: string;
}

export function BankWalletPill({
  bank,
  value,
  label,
  unit,
  icon,
  size = 'sm',
  emphasis = 'soft',
  className,
}: BankWalletPillProps) {
  const theme = BANK_THEME[bank];
  const Icon = icon ?? theme.icon;
  const displayValue =
    typeof value === 'number'
      ? value.toLocaleString('th-TH', { maximumFractionDigits: 2 })
      : value;
  const resolvedUnit = unit ?? theme.defaultUnit;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-semibold tabular-nums leading-snug',
        emphasis === 'solid'
          ? cn(theme.solid, 'border-transparent')
          : theme.soft,
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm',
        className,
      )}
    >
      <Icon className={cn('shrink-0', size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4')} aria-hidden="true" />
      {label ? <span>{label}</span> : null}
      <span className="font-bold">{displayValue}</span>
      {resolvedUnit ? <span className="font-medium opacity-90">{resolvedUnit}</span> : null}
    </span>
  );
}
