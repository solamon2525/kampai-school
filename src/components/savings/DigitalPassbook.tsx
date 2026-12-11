import { useMemo, useState } from 'react';
import {
  PiggyBank,
  CheckCircle2,
  Calendar,
  Sparkles,
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { SaverTierBadge } from './SaverTierBadge';
import { SavingsCustodianList } from './SavingsCustodianList';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatThaiDateMedium } from '@/lib/thaiDate';
import { PASSBOOK_SCHOOL_TITLE, getPassbookTransactionMeta } from '@/lib/passbookDisplay';
import { formatBaht } from '@/lib/savings-statement';
import type {
  StudentSavingsLookup,
  SavingsHistoryRow,
  StudentSavingsCustody,
} from '@/services/savings.service';

interface Props {
  student: StudentSavingsLookup & { student_code?: string | null };
  history: SavingsHistoryRow[];
  custodyRows?: StudentSavingsCustody[];
  studentDepositCount: number | null;
  studentCode?: string | null;
}

const INITIAL_VISIBLE_ROWS = 8;

export const DigitalPassbook = ({
  student,
  history,
  custodyRows,
  studentDepositCount,
  studentCode,
}: Props) => {
  const [showAll, setShowAll] = useState(false);
  const currentBalance = Number(student.current_balance ?? 0);

  const displayHistory = useMemo(() => {
    return showAll ? history : history.slice(0, INITIAL_VISIBLE_ROWS);
  }, [history, showAll]);

  const hasMore = history.length > INITIAL_VISIBLE_ROWS;

  return (
    <div className="rounded-2xl border-2 border-bank-savings-border bg-card p-4 sm:p-6 shadow-sm relative overflow-hidden space-y-5">
      {/* Passbook Ribbon & Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-bank-savings-soft border border-bank-savings-border text-bank-savings flex items-center justify-center shrink-0">
            <PiggyBank className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-bank-savings-ink bg-bank-savings-soft px-2 py-0.5 rounded-full border border-bank-savings-border">
                สมุดคู่ฝากดิจิทัล
              </span>
              <span className="text-xs font-semibold text-muted-foreground">
                ธนาคารพอเพียง
              </span>
            </div>
            <h3 className="text-base md:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              {PASSBOOK_SCHOOL_TITLE}
            </h3>
          </div>
        </div>

        {/* Account ID / Code */}
        <div className="text-left sm:text-right">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
            เลขที่บัญชีเงินฝาก
          </span>
          <span className="text-base font-black text-foreground tracking-widest font-mono">
            {studentCode || student.student_code || '—'}
          </span>
        </div>
      </div>

      {/* Account Owner Card */}
      <div className="bg-muted/30 border border-border rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 text-left w-full sm:w-auto min-w-0">
          <div className="relative shrink-0">
            <PersonAvatar
              name={student.full_name}
              photoUrl={student.photo_url}
              size="lg"
            />
          </div>
          <div className="min-w-0">
            <h4 className="text-base sm:text-lg font-extrabold text-foreground truncate">
              {student.full_name}
            </h4>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <p className="text-xs sm:text-sm text-muted-foreground font-medium">
                ชั้น {student.class_name ?? '—'} · ฝากสะสม {studentDepositCount ?? 0} ครั้ง
              </p>
              <SaverTierBadge depositCount={studentDepositCount} size="sm" />
            </div>
          </div>
        </div>

        {/* Current Balance Display */}
        <div className="w-full sm:w-auto bg-bank-savings-soft border border-bank-savings-border rounded-xl px-5 py-3 text-center sm:text-right shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-bank-savings-ink block">
            ยอดเงินคงเหลือปัจจุบัน
          </span>
          <span className="text-2xl sm:text-3xl font-black text-bank-savings-ink tabular-nums tracking-tight">
            {formatBaht(currentBalance)}
          </span>
        </div>
      </div>

      {custodyRows && (
        <SavingsCustodianList
          custodyRows={custodyRows}
          compact
          title="เงินฝากอยู่กับครูคนไหนบ้าง"
          subtitle="ถอนเงินได้ไม่เกินยอดคงเหลือที่ฝากไว้กับครูผู้รับฝากท่านนั้น"
        />
      )}

      {/* Passbook Lines */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h5 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-primary" />
            รายการในสมุดคู่ฝาก ({history.length.toLocaleString('th-TH')} รายการ)
          </h5>
          <span className="text-[11px] text-muted-foreground">
            มีตราประทับรับรองการฝาก
          </span>
        </div>

        {displayHistory.length === 0 ? (
          <div className="p-8 text-center bg-muted/20 border border-dashed border-border rounded-2xl">
            <PiggyBank className="w-8 h-8 mx-auto text-muted-foreground mb-2 opacity-50" />
            <p className="text-xs font-semibold text-muted-foreground">
              ยังไม่มีรายการบันทึกในสมุดคู่ฝาก
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card List (360x800 friendly — zero horizontal scroll) */}
            <div className="space-y-2.5 md:hidden">
              {displayHistory.map((h, i) => {
                const meta = getPassbookTransactionMeta(h.transaction_type);
                const isDeposit = !meta.isWithdrawal;
                return (
                  <article
                    key={h.txn_id || i}
                    className="rounded-xl border border-border bg-card p-3.5 space-y-2 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground">
                          {formatThaiDateMedium(h.transaction_date)}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1">
                          {isDeposit ? (
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-bank-savings-soft text-bank-savings-ink border-bank-savings-border"
                            >
                              <ArrowDownToLine className="w-3 h-3 mr-0.5" /> ฝาก
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-destructive/10 text-destructive border-destructive/30"
                            >
                              <ArrowUpFromLine className="w-3 h-3 mr-0.5" /> ถอน
                            </Badge>
                          )}
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold',
                              meta.isWithdrawal
                                ? 'border-destructive/30 bg-destructive/5 text-destructive'
                                : 'border-primary/30 bg-primary/5 text-primary',
                            )}
                          >
                            {meta.isWithdrawal ? (
                              <ArrowUpFromLine className="w-3 h-3" />
                            ) : (
                              <CheckCircle2 className="w-3 h-3" />
                            )}
                            {meta.stampLabel}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <p
                          className={cn(
                            'text-base font-extrabold leading-none',
                            isDeposit ? 'text-bank-savings-ink' : 'text-destructive',
                          )}
                        >
                          {`${meta.amountPrefix}${formatBaht(h.amount)}`}
                        </p>
                        <p className="text-[11px] text-muted-foreground font-medium mt-1">
                          คงเหลือ {formatBaht(h.balance_after)}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-border/60 flex items-center gap-2 text-xs text-muted-foreground">
                      <PersonAvatar
                        name={h.recorded_by || 'จนท.'}
                        photoUrl={h.recorded_by_photo_url}
                        size="xs"
                        className="shrink-0"
                      />
                      <span className="truncate font-medium text-foreground">
                        {h.recorded_by || 'จนท.'}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden md:block overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 border-b border-border text-[11px] font-bold text-muted-foreground">
                  <tr>
                    <th className="px-3.5 py-2.5 text-left">วันที่</th>
                    <th className="px-3.5 py-2.5 text-center">ประเภท</th>
                    <th className="px-3.5 py-2.5 text-right">จำนวนเงิน</th>
                    <th className="px-3.5 py-2.5 text-right">ยอดคงเหลือ</th>
                    <th className="px-3.5 py-2.5 text-left">ผู้รับฝาก/ผู้บันทึก</th>
                    <th className="px-3.5 py-2.5 text-center">ตราประทับ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 text-xs">
                  {displayHistory.map((h, i) => {
                    const meta = getPassbookTransactionMeta(h.transaction_type);
                    const isDeposit = !meta.isWithdrawal;
                    return (
                      <tr key={h.txn_id || i} className="hover:bg-muted/20 transition-colors">
                        <td className="px-3.5 py-2.5 text-foreground font-medium whitespace-nowrap">
                          {formatThaiDateMedium(h.transaction_date)}
                        </td>
                        <td className="px-3.5 py-2.5 text-center">
                          {isDeposit ? (
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-bank-savings-soft text-bank-savings-ink border-bank-savings-border"
                            >
                              <ArrowDownToLine className="w-3 h-3 mr-0.5" /> ฝาก
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-destructive/10 text-destructive border-destructive/30"
                            >
                              <ArrowUpFromLine className="w-3 h-3 mr-0.5" /> ถอน
                            </Badge>
                          )}
                        </td>
                        <td
                          className={cn(
                            'px-3.5 py-2.5 text-right font-bold tabular-nums whitespace-nowrap',
                            isDeposit ? 'text-bank-savings-ink' : 'text-destructive',
                          )}
                        >
                          {`${meta.amountPrefix}${formatBaht(h.amount)}`}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-bold text-foreground tabular-nums whitespace-nowrap">
                          {formatBaht(h.balance_after)}
                        </td>
                        <td className="px-3.5 py-2.5 text-left text-xs text-muted-foreground">
                          <div className="flex items-center gap-2 min-w-0">
                            <PersonAvatar
                              name={h.recorded_by || 'จนท.'}
                              photoUrl={h.recorded_by_photo_url}
                              size="xs"
                              className="shrink-0"
                            />
                            <span className="truncate font-medium text-foreground">
                              {h.recorded_by || 'จนท.'}
                            </span>
                          </div>
                        </td>
                        <td className="px-3.5 py-2 text-center whitespace-nowrap">
                          <div
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold',
                              meta.isWithdrawal
                                ? 'border-destructive/30 bg-destructive/5 text-destructive'
                                : 'border-primary/30 bg-primary/5 text-primary',
                            )}
                          >
                            {meta.isWithdrawal ? (
                              <ArrowUpFromLine className="w-3 h-3 text-destructive" />
                            ) : (
                              <CheckCircle2 className="w-3 h-3 text-primary" />
                            )}
                            <span>{meta.stampLabel}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {hasMore && (
              <div className="text-center pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="text-xs font-semibold gap-1.5"
                >
                  {showAll ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      แสดงน้อยลง
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      ดูทั้งหมด ({history.length.toLocaleString('th-TH')} รายการ)
                    </>
                  )}
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Passbook Footer Seal */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pt-3 border-t border-border/60">
        <div className="flex items-center gap-1.5 font-medium">
          <Sparkles className="w-3.5 h-3.5 text-bank-savings" />
          <span>วินัยการออมเพื่อความพอเพียง เป็นรากฐานสู่ความมั่นคง</span>
        </div>
        <div className="font-semibold text-foreground">
          ธนาคารโรงเรียนบ้านคำไผ่
        </div>
      </div>
    </div>
  );
};
