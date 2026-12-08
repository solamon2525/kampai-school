import { AlertTriangle, RefreshCw, ShieldCheck, UserCheck } from 'lucide-react';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { StudentSavingsCustody } from '@/services/savings.service';

const fmtBaht = (n: number) =>
  `${Number(n ?? 0).toLocaleString('th-TH', { maximumFractionDigits: 2 })} ฿`;

interface SavingsCustodianListProps {
  custodyRows: StudentSavingsCustody[];
  loading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  title?: string;
  subtitle?: string;
  emptyText?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Reusable breakdown card showing which teacher(s)/admin(s) currently hold a student's savings deposits
 * and the exact per-custodian withdrawable balance.
 */
export const SavingsCustodianList = ({
  custodyRows,
  loading = false,
  isError = false,
  onRetry,
  title = 'เงินฝากของเด็กอยู่กับครูคนไหนบ้าง',
  subtitle = 'ถอนเงินได้ไม่เกินยอดคงเหลือที่ฝากไว้กับครูผู้รับฝากท่านนั้น',
  emptyText = 'ยังไม่มีประวัติการฝากเงินกับครูผู้รับฝาก',
  compact = false,
  className,
}: SavingsCustodianListProps) => {
  const activeHolders = custodyRows.filter((row) => Number(row.net_balance) > 0);
  const settledHolders = custodyRows.filter((row) => Number(row.net_balance) <= 0);
  const ordered = [...activeHolders, ...settledHolders];

  if (loading) {
    return (
      <div className={cn('rounded-xl border border-border bg-card p-3.5 space-y-2.5', className)}>
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-12 w-full rounded-lg" />
        <Skeleton className="h-12 w-full rounded-lg" />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className={cn(
          'rounded-xl border border-destructive/40 bg-destructive/5 p-3.5 flex flex-wrap items-center justify-between gap-2',
          className,
        )}
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-destructive">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>โหลดข้อมูลครูผู้ถือฝากไม่สำเร็จ</span>
        </div>
        {onRetry && (
          <Button type="button" variant="outline" size="sm" onClick={onRetry} className="h-7 text-xs">
            <RefreshCw className="w-3.5 h-3.5 mr-1" />
            ลองใหม่
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card shadow-xs',
        compact ? 'p-3 space-y-2' : 'p-3.5 sm:p-4 space-y-2.5',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <UserCheck className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>{title}</span>
          </div>
          {subtitle && (
            <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{subtitle}</p>
          )}
        </div>
        <Badge variant="outline" className="text-[10px] font-semibold shrink-0">
          มียอดค้างรับ {activeHolders.length} ท่าน
        </Badge>
      </div>

      {ordered.length === 0 ? (
        <p className="text-xs text-muted-foreground rounded-lg border border-dashed border-border bg-muted/20 px-3 py-2.5">
          {emptyText}
        </p>
      ) : (
        <div className="space-y-1.5">
          {ordered.map((row) => {
            const available = Number(row.available_to_withdraw ?? 0);
            const isPositive = available > 0;
            return (
              <div
                key={row.custodian_key}
                className={cn(
                  'rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2',
                  isPositive
                    ? 'border-primary/25 bg-primary/5'
                    : 'border-border bg-muted/20 opacity-85',
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <PersonAvatar
                    name={row.custodian_name}
                    photoUrl={row.custodian_photo_url}
                    size={compact ? 'xs' : 'sm'}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">
                      {row.custodian_name}
                    </p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      ฝาก {fmtBaht(row.total_deposits)} ({row.deposit_count} ครั้ง) · ถอน{' '}
                      {fmtBaht(row.total_withdrawals)} ({row.withdraw_count} ครั้ง)
                    </p>
                  </div>
                </div>

                <div className="text-right ml-auto">
                  <div className="flex items-center justify-end gap-1">
                    {isPositive && (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    )}
                    <span
                      className={cn(
                        'text-sm font-extrabold tabular-nums',
                        isPositive ? 'text-emerald-700' : 'text-muted-foreground',
                      )}
                    >
                      {fmtBaht(available)}
                    </span>
                  </div>
                  <p className="text-[10px] font-medium text-muted-foreground">
                    {isPositive ? 'คงเหลือกับครูท่านนี้' : 'ถอนครบแล้ว'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface SavingsCustodianChipsProps {
  custodyRows: StudentSavingsCustody[];
  maxVisible?: number;
  className?: string;
}

/**
 * Compact pill list of teachers holding positive savings balance for a student,
 * designed for summary table cells and student overview cards.
 */
export const SavingsCustodianChips = ({
  custodyRows,
  maxVisible = 3,
  className,
}: SavingsCustodianChipsProps) => {
  const holders = custodyRows.filter((r) => Number(r.available_to_withdraw ?? 0) > 0);
  if (holders.length === 0) {
    return <span className="text-[11px] text-muted-foreground">—</span>;
  }

  const visible = holders.slice(0, maxVisible);
  const hiddenCount = holders.length - visible.length;

  return (
    <div className={cn('flex flex-wrap items-center gap-1', className)}>
      {visible.map((holder) => {
        const shortName = holder.custodian_name.trim().split(/\s+/)[0] || holder.custodian_name;
        return (
          <span
            key={holder.custodian_key}
            title={`${holder.custodian_name}: คงเหลือ ${fmtBaht(holder.available_to_withdraw)} (ฝาก ${fmtBaht(holder.total_deposits)} / ถอน ${fmtBaht(holder.total_withdrawals)})`}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 pl-1 pr-2 py-0.5 text-[11px] font-medium text-foreground max-w-full"
          >
            <PersonAvatar
              name={holder.custodian_name}
              photoUrl={holder.custodian_photo_url}
              size="xs"
            />
            <span className="truncate max-w-[90px]">{shortName}</span>
            <span className="font-bold text-emerald-700 tabular-nums shrink-0">
              {Number(holder.available_to_withdraw ?? 0).toLocaleString('th-TH', {
                maximumFractionDigits: 0,
              })}
              ฿
            </span>
          </span>
        );
      })}
      {hiddenCount > 0 && (
        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5">
          +{hiddenCount}
        </Badge>
      )}
    </div>
  );
};
