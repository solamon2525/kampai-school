import type { LucideIcon } from 'lucide-react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { BANK_THEME, type BankDomain } from './bank-theme';

export interface BankKpiItem {
  key: string;
  label: string;
  value: number | string | null | undefined;
  unit?: string;
  hint?: string;
  icon?: LucideIcon;
  bank?: BankDomain;
  tone?: 'default' | 'positive' | 'negative';
  onClick?: () => void;
}

export interface BankKpiStripProps {
  items: ReadonlyArray<BankKpiItem>;
  bank?: BankDomain;
  loading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  columns?: 2 | 3 | 4;
  className?: string;
}

const GRID_CLASS: Record<NonNullable<BankKpiStripProps['columns']>, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
};

function formatKpiValue(value: BankKpiItem['value']): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'number') {
    return Number.isFinite(value)
      ? value.toLocaleString('th-TH', { maximumFractionDigits: 2 })
      : '—';
  }
  return value;
}

export function BankKpiStrip({
  items,
  bank,
  loading = false,
  isError = false,
  errorMessage = 'โหลดข้อมูลสรุปไม่สำเร็จ',
  onRetry,
  columns = 4,
  className,
}: BankKpiStripProps) {
  if (isError) {
    return (
      <Card role="alert" className={cn('border-destructive/40 bg-card', className)}>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          {onRetry ? (
            <Button type="button" variant="outline" size="sm" onClick={onRetry} className="min-h-10">
              <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
              ลองใหม่
            </Button>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    const skeletonCount = Math.max(items.length, columns);
    return (
      <div
        role="status"
        aria-label="กำลังโหลดข้อมูลสรุป"
        className={cn('grid gap-3', GRID_CLASS[columns], className)}
      >
        {Array.from({ length: skeletonCount }).map((_, idx) => (
          <Card key={idx} className="border-border bg-card">
            <CardContent className="space-y-2 p-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-3 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('grid gap-3', GRID_CLASS[columns], className)}>
      {items.map((item) => {
        const itemBank = item.bank ?? bank;
        const theme = itemBank ? BANK_THEME[itemBank] : null;
        const Icon = item.icon;
        const valueToneClass =
          item.tone === 'positive'
            ? 'text-bank-waste-ink'
            : item.tone === 'negative'
              ? 'text-destructive'
              : theme
                ? theme.ink
                : 'text-foreground';

        const cardBody = (
          <CardContent className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold leading-relaxed text-muted-foreground">
                {item.label}
              </p>
              <p className={cn('text-xl font-bold leading-snug tabular-nums break-words sm:text-2xl', valueToneClass)}>
                {formatKpiValue(item.value)}
                {item.unit ? (
                  <span className="ml-1 text-xs font-semibold text-muted-foreground">
                    {item.unit}
                  </span>
                ) : null}
              </p>
              {item.hint ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.hint}
                </p>
              ) : null}
            </div>
            {Icon ? (
              <span
                className={cn(
                  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                  theme ? theme.iconSurface : 'bg-secondary text-primary',
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
            ) : null}
          </CardContent>
        );

        const cardClass = cn(
          'border-border bg-card shadow-xs',
          theme ? cn('border-t-2', theme.borderTop) : 'border-t-2 border-t-primary',
          item.onClick &&
            'cursor-pointer text-left transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-ring',
        );

        if (item.onClick) {
          return (
            <Card key={item.key} className={cardClass}>
              <button
                type="button"
                onClick={item.onClick}
                className="block w-full rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {cardBody}
              </button>
            </Card>
          );
        }

        return (
          <Card key={item.key} className={cardClass}>
            {cardBody}
          </Card>
        );
      })}
    </div>
  );
}
