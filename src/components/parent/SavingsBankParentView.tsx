import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import QRCode from 'react-qr-code';
import {
  Wallet,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  Sparkles,
  QrCode,
  PiggyBank,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { NoDataIllustration } from '@/components/ui/empty-illustrations';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import {
  savingsParentService,
  savingsSummaryService,
  savingsGoalsService,
  savingsErrorMessage,
  type SavingsGoal,
} from '@/services';
import { SaverTierBadge } from '@/components/savings/SaverTierBadge';
import { SavingsCustodianList } from '@/components/savings/SavingsCustodianList';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { BankTabBar, type BankTabItem } from '@/components/bank';
import { formatThaiDateMedium } from '@/lib/thaiDate';
import { formatBaht } from '@/lib/savings-statement';
import { SavingsGoalCard } from '@/components/savings/SavingsGoalCard';
import { SavingsGoalDialog } from '@/components/savings/SavingsGoalDialog';

interface Props {
  studentId: string;
  studentName?: string | null;
}

type TabId = 'overview' | 'history';

const PARENT_TABS: ReadonlyArray<BankTabItem<TabId>> = [
  { value: 'overview', label: 'ภาพรวม', icon: Sparkles },
  { value: 'history', label: 'ประวัติธุรกรรม', icon: History },
];

export const SavingsBankParentView = ({ studentId, studentName }: Props) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabId>('overview');

  const query = useQuery({
    queryKey: ['savings-bank', 'parent', studentId],
    queryFn: async () => {
      const [s, t, c] = await Promise.all([
        savingsSummaryService.getForParent(studentId),
        savingsParentService.getHistory(studentId),
        savingsParentService.getCustody(studentId),
      ]);
      if (s.error) throw s.error;
      if (t.error) throw t.error;
      if (!s.data) throw new Error('ไม่พบข้อมูลหรือไม่มีสิทธิ์ดูข้อมูลนักเรียนคนนี้');
      return {
        summary: s.data,
        transactions: t.data ?? [],
        custody: c.error ? [] : (c.data ?? []),
      };
    },
    enabled: Boolean(studentId),
  });
  const summary = query.data?.summary;
  const transactions = query.data?.transactions ?? [];
  const custodyRows = query.data?.custody ?? [];

  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const goalsQuery = useQuery({
    queryKey: ['savings-goals', studentId],
    queryFn: async () => {
      const { data, error } = await savingsGoalsService.getByStudentId(studentId);
      if (error) throw error;
      return (data ?? []) as SavingsGoal[];
    },
    enabled: Boolean(studentId),
  });
  const goals = goalsQuery.data ?? [];

  const updateGoalStatusMutation = useMutation({
    mutationFn: ({
      goalId,
      status,
    }: {
      goalId: string;
      status: 'achieved' | 'cancelled' | 'in_progress';
    }) =>
      savingsGoalsService.updateStatus(
        goalId,
        status,
        summary?.student_code ?? undefined,
      ),
    onSuccess: async (res) => {
      if (!res.error) {
        await queryClient.invalidateQueries({ queryKey: ['savings-goals', studentId] });
      }
    },
  });

  const deleteGoalMutation = useMutation({
    mutationFn: (goalId: string) => savingsGoalsService.delete(goalId),
    onSuccess: async (res) => {
      if (!res.error) {
        await queryClient.invalidateQueries({ queryKey: ['savings-goals', studentId] });
      }
    },
  });

  if (query.isPending) {
    return (
      <div role="status" aria-label="กำลังโหลดข้อมูลธนาคารพอเพียง" className="space-y-4">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-36 w-full rounded-2xl" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 space-y-3"
      >
        <p className="text-sm font-semibold text-destructive">
          โหลดข้อมูลไม่สำเร็จ กรุณาตรวจสอบสิทธิ์และลองใหม่
        </p>
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
          ลองใหม่
        </Button>
      </div>
    );
  }

  const balance = Number(summary?.current_balance ?? 0);
  const deposits = Number(summary?.total_deposits ?? 0);
  const withdrawals = Number(summary?.total_withdrawals ?? 0);
  const depositCount = Number(summary?.deposit_count ?? 0);

  return (
    <div className="space-y-6">
      {/* ─── HERO — Light mode compliant (Warm Gold-Bronze + Airy Card) ─── */}
      <div className="rounded-2xl border-2 border-bank-savings-border bg-bank-savings-soft/60 p-5 md:p-7 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <PersonAvatar
              name={studentName ?? summary?.full_name ?? 'นักเรียน'}
              photoUrl={summary?.photo_url}
              size="lg"
              className="ring-2 ring-bank-savings-border shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-[0.12em] text-bank-savings-ink mb-0.5">
                ยอดเงินสะสมธนาคารพอเพียง
              </div>
              <div className="text-base md:text-lg font-extrabold text-foreground flex items-center gap-2 truncate">
                <Wallet className="w-4 h-4 text-bank-savings shrink-0" />
                <span className="truncate">{studentName ?? summary?.full_name ?? 'นักเรียน'}</span>
              </div>
            </div>
          </div>
          <SaverTierBadge depositCount={depositCount} size="lg" />
        </div>

        {/* Main Balance */}
        <div className="rounded-xl border border-bank-savings-border bg-card p-4 sm:p-5">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            ยอดคงเหลือปัจจุบัน
          </div>
          <div className="text-4xl sm:text-5xl font-black text-bank-savings-ink tabular-nums tracking-tight leading-tight mt-1">
            {formatBaht(balance)}
          </div>
        </div>

        {/* Sub stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-border bg-card p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-primary mb-1">
              <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
              ฝากสะสม ({depositCount.toLocaleString('th-TH')} ครั้ง)
            </div>
            <div className="text-lg md:text-xl font-extrabold text-foreground tabular-nums">
              {formatBaht(deposits)}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-destructive mb-1">
              <ArrowUpFromLine className="w-3.5 h-3.5 shrink-0" />
              ถอนสะสม
            </div>
            <div className="text-lg md:text-xl font-extrabold text-foreground tabular-nums">
              {formatBaht(withdrawals)}
            </div>
          </div>
        </div>
      </div>

      {/* ─── QR Card สำหรับให้ครูสแกน ───────────────────────────────── */}
      <div className="rounded-2xl border border-bank-savings-border bg-bank-savings-soft/35 p-4 md:p-5">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="bg-background p-3 rounded-xl border border-bank-savings-border self-center md:self-auto shrink-0">
            <QRCode value={`kampai-student:${studentId}`} size={120} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-bank-savings-ink font-bold text-sm mb-1">
              <QrCode className="w-4 h-4 shrink-0" />
              QR สำหรับฝาก/ถอนเงิน
            </div>
            <p className="text-xs md:text-sm text-foreground/80 leading-relaxed">
              ให้ครูสแกนเพื่อบันทึกการฝาก/ถอนเงิน
              <br />
              <span className="text-bank-savings-ink font-semibold">
                QR ใบเดียวใช้ได้กับธนาคารขยะและธนาคารความดีด้วย
              </span>{' '}
              — ไม่ต้องพิมพ์แยก
            </p>
          </div>
        </div>
      </div>

      {/* ─── กระปุกออมเป้าหมายของลูก ─────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PiggyBank className="w-5 h-5 text-bank-savings shrink-0" />
            <h3 className="font-extrabold text-foreground text-base">
              กระปุกออมเป้าหมายของลูก &quot;ฝันที่เป็นจริง&quot;
            </h3>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="text-xs font-bold border-bank-savings-border text-bank-savings-ink hover:bg-bank-savings-soft"
            onClick={() => setGoalDialogOpen(true)}
          >
            + ตั้งเป้าหมายให้ลูก
          </Button>
        </div>

        {goals.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-bank-savings-border bg-bank-savings-soft/35 text-center space-y-2">
            <p className="text-xs font-bold text-foreground">ยังไม่มีเป้าหมายการออม</p>
            <p className="text-xs text-muted-foreground">
              ร่วมตั้งเป้าหมายกับลูก เช่น ซื้ออุปกรณ์การเรียน หรือของขวัญวันแม่ เพื่อสร้างแรงบันดาลใจในการออม
            </p>
            <Button
              type="button"
              size="sm"
              className="h-9 text-xs font-bold bg-bank-savings hover:bg-bank-savings/90 text-bank-savings-foreground mt-1"
              onClick={() => setGoalDialogOpen(true)}
            >
              ตั้งเป้าหมายออมเงินใหม่
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {goals.map((g) => (
              <SavingsGoalCard
                key={g.id}
                goal={g}
                currentBalance={balance}
                readOnly={false}
                onStatusChange={async (goalId, st) => {
                  const { error } = await updateGoalStatusMutation.mutateAsync({
                    goalId,
                    status: st,
                  });
                  if (error) {
                    toast({
                      title: 'อัปเดตเป้าหมายไม่สำเร็จ',
                      description: savingsErrorMessage(error),
                      variant: 'destructive',
                    });
                    return;
                  }
                  toast({ title: 'อัปเดตเป้าหมายสำเร็จ' });
                }}
                onDelete={async (goalId) => {
                  const { error } = await deleteGoalMutation.mutateAsync(goalId);
                  if (error) {
                    toast({
                      title: 'ลบเป้าหมายไม่สำเร็จ',
                      description: savingsErrorMessage(error),
                      variant: 'destructive',
                    });
                    return;
                  }
                  toast({ title: 'ลบเป้าหมายแล้ว' });
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* ─── Tabs (Unified BankTabBar) ───────────────────────────────── */}
      <BankTabBar
        value={tab}
        onValueChange={setTab}
        tabs={PARENT_TABS}
        bank="savings"
        ariaLabel="แท็บธนาคารพอเพียงผู้ปกครอง"
      />

      {tab === 'overview' && (
        <div className="space-y-4">
          <SavingsCustodianList
            custodyRows={custodyRows}
            title="เงินฝากของบุตรหลานอยู่กับครูคนไหนบ้าง"
            subtitle="การถอนเงินแต่ละครั้งจะถอนได้ไม่เกินยอดที่ฝากไว้กับครูผู้รับฝากท่านนั้น"
          />

          <div className="bg-card rounded-2xl shadow-xs border border-border p-5 sm:p-6 space-y-4">
            <h3 className="text-base sm:text-lg font-extrabold text-foreground">
              เกี่ยวกับธนาคารพอเพียง
            </h3>
            <p className="text-sm text-muted-foreground font-medium leading-relaxed">
              ธนาคารพอเพียงคือระบบฝากเงินสำหรับนักเรียน — สอนวินัยการออมตามหลักปรัชญาเศรษฐกิจพอเพียง
            </p>
            <ul className="space-y-2.5 text-sm text-foreground font-medium">
              <li className="flex items-start gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-bank-savings text-bank-savings-foreground text-xs font-extrabold flex items-center justify-center">
                  1
                </span>
                <span>ฝากเงินกับครูที่โรงเรียน — จำนวนใดก็ได้</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-bank-savings text-bank-savings-foreground text-xs font-extrabold flex items-center justify-center">
                  2
                </span>
                <span>ถอนเงินผ่านครูผู้รับฝาก เมื่อจำเป็น</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-bank-savings text-bank-savings-foreground text-xs font-extrabold flex items-center justify-center">
                  3
                </span>
                <span>ดูยอดและประวัติได้ตลอดเวลา</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="bg-card rounded-2xl shadow-xs border border-border overflow-hidden">
          {transactions.length === 0 ? (
            <div className="py-12">
              <EmptyState
                variant="inline"
                illustration={<NoDataIllustration />}
                title="ยังไม่มีประวัติ"
                description="ยังไม่มีรายการฝาก/ถอน"
              />
            </div>
          ) : (
            <>
              {/* Mobile Cards (360x800 friendly — zero horizontal overflow) */}
              <div className="divide-y divide-border md:hidden">
                {transactions.map((t) => {
                  const isDeposit = t.transaction_type === 'deposit';
                  return (
                    <article key={t.txn_id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-foreground">
                            {formatThaiDateMedium(t.transaction_date)}
                          </p>
                          <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                            {t.created_at
                              ? new Date(t.created_at).toLocaleTimeString('th-TH', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: false,
                                  timeZone: 'Asia/Bangkok',
                                }) + ' น.'
                              : '—'}
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <p
                            className={cn(
                              'text-base font-extrabold leading-none',
                              isDeposit ? 'text-bank-savings-ink' : 'text-destructive',
                            )}
                          >
                            {isDeposit ? '+' : '−'}
                            {formatBaht(Number(t.amount))}
                          </p>
                          <p className="text-xs text-muted-foreground font-medium mt-1">
                            คงเหลือ {formatBaht(Number(t.balance_after))}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                        {isDeposit ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-bank-savings text-bank-savings-foreground text-xs font-bold">
                            <ArrowDownToLine className="w-3 h-3" /> ฝาก
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-destructive text-destructive-foreground text-xs font-bold">
                            <ArrowUpFromLine className="w-3 h-3" /> ถอน
                          </span>
                        )}

                        <div className="flex items-center gap-1.5 min-w-0 text-xs text-muted-foreground">
                          <PersonAvatar
                            name={t.recorded_by || 'ไม่ระบุ'}
                            photoUrl={t.recorded_by_photo_url}
                            size="xs"
                            className="shrink-0"
                          />
                          <span className="truncate font-medium text-foreground">
                            {t.recorded_by || '—'}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/60">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        วันที่
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        ประเภท
                      </th>
                      <th className="text-right px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        จำนวน
                      </th>
                      <th className="text-right px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        คงเหลือ
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        ครูผู้รับฝาก
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((t, idx) => (
                      <tr
                        key={t.txn_id}
                        className={cn('border-t border-border/70', idx % 2 === 1 && 'bg-muted/25')}
                      >
                        <td className="px-4 py-3 text-foreground font-medium whitespace-nowrap">
                          <div>{formatThaiDateMedium(t.transaction_date)}</div>
                          <div className="text-[11px] text-muted-foreground font-medium mt-0.5">
                            {t.created_at
                              ? new Date(t.created_at).toLocaleTimeString('th-TH', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: false,
                                  timeZone: 'Asia/Bangkok',
                                }) + ' น.'
                              : '—'}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {t.transaction_type === 'deposit' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-bank-savings text-bank-savings-foreground text-xs font-bold">
                              <ArrowDownToLine className="w-3 h-3" /> ฝาก
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-destructive text-destructive-foreground text-xs font-bold">
                              <ArrowUpFromLine className="w-3 h-3" /> ถอน
                            </span>
                          )}
                        </td>
                        <td
                          className={cn(
                            'px-4 py-3 text-right tabular-nums font-extrabold whitespace-nowrap',
                            t.transaction_type === 'deposit'
                              ? 'text-bank-savings-ink'
                              : 'text-destructive',
                          )}
                        >
                          {t.transaction_type === 'deposit' ? '+' : '−'}
                          {formatBaht(Number(t.amount))}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-foreground font-semibold whitespace-nowrap">
                          {formatBaht(Number(t.balance_after))}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground font-medium whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <PersonAvatar
                              name={t.recorded_by || 'ไม่ระบุ'}
                              photoUrl={t.recorded_by_photo_url}
                              size="xs"
                              className="shrink-0"
                            />
                            <span className="text-foreground font-medium">
                              {t.recorded_by || '—'}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Dialog for adding new goal */}
      <SavingsGoalDialog
        open={goalDialogOpen}
        onOpenChange={setGoalDialogOpen}
        studentId={studentId}
        studentCode={summary?.student_code ?? undefined}
        onGoalCreated={() => void queryClient.invalidateQueries({ queryKey: ['savings-goals', studentId] })}
      />
    </div>
  );
};
