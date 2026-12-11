import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  PiggyBank,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { formatBaht } from '@/lib/savings-statement';
import type {
  SavingsStudentSummary,
  SavingsTransactionType,
  StudentSavingsCustody,
} from '@/services/savings.service';

interface SavingsAccountPreviewCardProps {
  studentName: string;
  studentClass?: string | null;
  studentPhotoUrl?: string | null;
  summary: SavingsStudentSummary | null | undefined;
  custodyRows: StudentSavingsCustody[];
  loading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  selectedStaffId?: string | null;
  selectedAdministratorId?: string | null;
  selectedRecorderName?: string | null;
  transactionType: SavingsTransactionType;
  pendingAmount?: number;
  onFillMaxWithdraw?: (maxAmount: number) => void;
  className?: string;
}

const fmtBaht = (n: number) => formatBaht(n);

export function findCustodianRow(
  custodyRows: StudentSavingsCustody[],
  staffId?: string | null,
  administratorId?: string | null,
): StudentSavingsCustody | null {
  if (!staffId && !administratorId) return null;
  return (
    custodyRows.find(
      (r) =>
        (staffId && r.custodian_staff_id === staffId) ||
        (!staffId && administratorId && r.custodian_administrator_id === administratorId),
    ) ?? null
  );
}

/**
 * Displays a student's real-money Savings Bank overview (deposits, withdrawals, total balance)
 * alongside per-custodian teacher balances and withdrawal limits before submitting.
 */
export const SavingsAccountPreviewCard = ({
  studentName,
  studentClass,
  studentPhotoUrl,
  summary,
  custodyRows,
  loading = false,
  isError = false,
  onRetry,
  selectedStaffId,
  selectedAdministratorId,
  selectedRecorderName,
  transactionType,
  pendingAmount = 0,
  onFillMaxWithdraw,
  className,
}: SavingsAccountPreviewCardProps) => {
  if (loading) {
    return (
      <div className={cn('rounded-2xl border border-border bg-muted/20 p-4 space-y-3', className)}>
        <div className="flex items-center gap-3">
          <Skeleton className="h-11 w-11 rounded-full" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className={cn(
          'rounded-2xl border border-destructive/40 bg-destructive/5 p-4 flex flex-wrap items-center justify-between gap-3',
          className,
        )}
      >
        <div className="flex items-center gap-2 text-xs text-destructive font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>โหลดข้อมูลยอดบัญชีออมทรัพย์ไม่สำเร็จ</span>
        </div>
        {onRetry && (
          <Button type="button" variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            ลองใหม่
          </Button>
        )}
      </div>
    );
  }

  const totalDeposits = Number(summary?.total_deposits ?? 0);
  const totalWithdrawals = Number(summary?.total_withdrawals ?? 0);
  const totalBalance = Number(summary?.current_balance ?? 0);
  const depositCount = Number(summary?.deposit_count ?? 0);
  const withdrawCount = Number(summary?.withdraw_count ?? 0);

  const hasSelectedRecorder = Boolean(selectedStaffId || selectedAdministratorId);
  const matchedCustodian = findCustodianRow(custodyRows, selectedStaffId, selectedAdministratorId);
  const custodianNet = Number(matchedCustodian?.net_balance ?? 0);
  const custodianAvailable = hasSelectedRecorder
    ? Math.max(0, Math.min(totalBalance, Number(matchedCustodian?.available_to_withdraw ?? 0)))
    : 0;

  const validAmt = Number.isFinite(pendingAmount) && pendingAmount > 0 ? pendingAmount : 0;
  const isWithdraw = transactionType === 'withdraw';
  const withdrawBlocked = isWithdraw && hasSelectedRecorder && validAmt > custodianAvailable;
  const noCustodyForWithdraw = isWithdraw && hasSelectedRecorder && custodianAvailable <= 0;

  return (
    <div
      className={cn(
        'rounded-2xl border p-4 space-y-3.5 shadow-xs transition-colors',
        withdrawBlocked || noCustodyForWithdraw
          ? 'border-destructive/40 bg-destructive/5'
          : 'border-bank-savings-border bg-bank-savings-soft/45',
        className,
      )}
    >
      {/* Top: Student identity + total account balance */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <PersonAvatar
            name={studentName || 'นักเรียน'}
            photoUrl={studentPhotoUrl}
            size="md"
            className="ring-2 ring-amber-400/50 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-extrabold text-sm sm:text-base text-foreground truncate">
              <PiggyBank className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="truncate">{studentName}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {studentClass ? `ชั้น ${studentClass}` : 'บัญชีธนาคารพอเพียง'} · ฝาก {depositCount} ครั้ง · ถอน {withdrawCount} ครั้ง
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-primary/20 bg-primary text-primary-foreground px-3.5 py-2 text-right shrink-0">
          <div className="text-[10px] font-bold uppercase tracking-wider opacity-85">
            ยอดคงเหลือรวมทั้งบัญชี
          </div>
          <div className="text-lg sm:text-xl font-black tabular-nums leading-tight">
            {fmtBaht(totalBalance)}
          </div>
        </div>
      </div>

      {/* Middle: 3 KPI tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-bank-waste-border bg-card p-3 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-bank-waste-ink">
            <ArrowDownToLine className="w-3.5 h-3.5 text-bank-waste shrink-0" />
            <span>ฝากสะสมรวม</span>
          </div>
          <div className="text-lg font-extrabold text-bank-waste-ink tabular-nums">
            +{fmtBaht(totalDeposits)}
          </div>
        </div>

        <div className="rounded-xl border border-destructive/30 bg-card p-3 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-destructive">
            <ArrowUpFromLine className="w-3.5 h-3.5 text-destructive shrink-0" />
            <span>ถอนสะสมรวม</span>
          </div>
          <div className="text-lg font-extrabold text-destructive tabular-nums">
            −{fmtBaht(totalWithdrawals)}
          </div>
        </div>

        <div
          className={cn(
            'rounded-xl border p-3 space-y-1',
            !hasSelectedRecorder
              ? 'border-border bg-card'
              : withdrawBlocked || noCustodyForWithdraw
                ? 'border-destructive/40 bg-destructive/10'
                : 'border-bank-savings-border bg-bank-savings-soft',
          )}
        >
          <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
            <span
              className={cn(
                'inline-flex items-center gap-1 truncate',
                withdrawBlocked || noCustodyForWithdraw ? 'text-destructive' : 'text-bank-savings-ink',
              )}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>ถอนได้กับผู้รับฝากนี้</span>
            </span>
            {isWithdraw && hasSelectedRecorder && custodianAvailable > 0 && onFillMaxWithdraw && (
              <button
                type="button"
                onClick={() => onFillMaxWithdraw(custodianAvailable)}
                className="text-[11px] font-bold text-primary underline hover:opacity-80 shrink-0"
              >
                ถอนทั้งหมด
              </button>
            )}
          </div>
          <div
            className={cn(
              'text-lg font-extrabold tabular-nums',
              !hasSelectedRecorder
                ? 'text-muted-foreground'
                : withdrawBlocked || noCustodyForWithdraw
                  ? 'text-destructive'
                  : 'text-bank-savings-ink',
            )}
          >
            {hasSelectedRecorder ? fmtBaht(custodianAvailable) : 'เลือกผู้บันทึกก่อน'}
          </div>
        </div>
      </div>

      {/* Live transaction simulation */}
      {hasSelectedRecorder && validAmt > 0 && (
        <div
          className={cn(
            'rounded-xl border px-3 py-2 text-xs flex items-start gap-2 tabular-nums',
            withdrawBlocked
              ? 'border-rose-300 bg-rose-50 text-rose-800 font-semibold'
              : isWithdraw
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-amber-200 bg-amber-50 text-amber-950',
          )}
        >
          {withdrawBlocked ? (
            <>
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>
                ถอน {fmtBaht(validAmt)} ไม่ได้: <strong>{selectedRecorderName || 'ผู้รับฝากนี้'}</strong> มียอดที่นักเรียนฝากไว้{' '}
                <strong>{fmtBaht(custodianAvailable)}</strong> (กติกา: ถอนได้เฉพาะกับครูผู้รับฝากเงินไว้เท่านั้น)
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {isWithdraw ? 'หลังถอน' : 'หลังฝาก'}{' '}
                <strong>{isWithdraw ? `−${fmtBaht(validAmt)}` : `+${fmtBaht(validAmt)}`}</strong>:{' '}
                ยอดกับ <strong>{selectedRecorderName || 'ครูผู้รับฝากนี้'}</strong>{' '}
                {fmtBaht(custodianAvailable)} →{' '}
                <strong>{fmtBaht(isWithdraw ? custodianAvailable - validAmt : custodianAvailable + validAmt)}</strong>
                {' · '}รวมทั้งบัญชี{' '}
                <strong>{fmtBaht(isWithdraw ? totalBalance - validAmt : totalBalance + validAmt)}</strong>
              </span>
            </>
          )}
        </div>
      )}

      {/* Withdraw block notice when student has 0 with selected custodian */}
      {noCustodyForWithdraw && validAmt === 0 && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 font-semibold flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>
            {custodianNet < 0
              ? `${selectedRecorderName || 'ครูท่านนี้'} มียอดเดิมติดลบข้ามครู (${fmtBaht(custodianNet)}) จึงถอนเพิ่มไม่ได้จนกว่าจะฝากเงินเพิ่มกับครูท่านนี้`
              : `นักเรียนยังไม่มียอดเงินฝากคงเหลือกับ ${selectedRecorderName || 'ครูท่านนี้'} กรุณาถอนจากครูที่รับฝากเงินไว้เท่านั้น`}
          </span>
        </div>
      )}

      {/* Bottom: Per-custodian breakdown */}
      <div className="rounded-xl border border-border bg-card p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
          <span className="font-bold text-foreground flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-amber-600" />
            ยอดเงินแยกตามครูผู้รับฝาก (ถอนได้เฉพาะกับครูที่รับฝาก)
          </span>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {custodyRows.length} ท่าน
          </span>
        </div>

        {custodyRows.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">
            ยังไม่มีประวัติการฝากเงินสำหรับนักเรียนคนนี้
          </p>
        ) : (
          <div className="divide-y divide-border">
            {custodyRows.map((c) => {
              const isCurrent =
                (selectedStaffId && c.custodian_staff_id === selectedStaffId) ||
                (!selectedStaffId && selectedAdministratorId && c.custodian_administrator_id === selectedAdministratorId);
              const avail = Math.max(0, Math.min(totalBalance, Number(c.available_to_withdraw ?? 0)));
              const net = Number(c.net_balance ?? 0);

              return (
                <div
                  key={c.custodian_key}
                  className={cn(
                    'py-2 first:pt-0.5 last:pb-0.5 flex flex-wrap items-center justify-between gap-2 text-xs',
                    isCurrent && 'bg-amber-50/70 -mx-2 px-2 rounded-lg',
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PersonAvatar
                      name={c.custodian_name}
                      photoUrl={c.custodian_photo_url}
                      size="xs"
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-foreground truncate">{c.custodian_name}</span>
                        {isCurrent && (
                          <Badge variant="outline" className="text-[10px] py-0 px-1.5 border-amber-400 bg-amber-100 text-amber-900 gap-0.5">
                            <UserCheck className="w-2.5 h-2.5" />
                            ผู้รับฝากที่เลือก
                          </Badge>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground tabular-nums">
                        ฝาก {fmtBaht(Number(c.total_deposits))} · ถอน {fmtBaht(Number(c.total_withdrawals))}
                        {net < 0 && (
                          <span className="text-rose-600 font-semibold ml-1">
                            (ยอดเดิมข้ามครู {fmtBaht(net)})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right tabular-nums shrink-0">
                    <div
                      className={cn(
                        'font-extrabold text-sm',
                        avail > 0 ? 'text-emerald-700' : 'text-muted-foreground',
                      )}
                    >
                      ถอนได้ {fmtBaht(avail)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
