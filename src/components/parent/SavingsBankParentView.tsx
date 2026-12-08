import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import QRCode from 'react-qr-code';
import { Wallet, ArrowDownToLine, ArrowUpFromLine, History, Sparkles, QrCode, PiggyBank } from 'lucide-react';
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
import { formatThaiDateMedium } from '@/lib/thaiDate';
import { SavingsGoalCard } from '@/components/savings/SavingsGoalCard';
import { SavingsGoalDialog } from '@/components/savings/SavingsGoalDialog';

interface Props {
  studentId: string;
  studentName?: string | null;
}

type TabId = 'overview' | 'history';

const fmtBaht = (n: number | null | undefined) => {
  if (n == null) return '0.00 ฿';
  return `${Number(n).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ฿`;
};

export const SavingsBankParentView = ({ studentId, studentName }: Props) => {
  const { toast } = useToast();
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

  if (query.isPending) return <p role="status">กำลังโหลดข้อมูลธนาคารพอเพียง...</p>;
  if (query.isError) return <div role="alert" className="space-y-2"><p>โหลดข้อมูลไม่สำเร็จ กรุณาตรวจสอบสิทธิ์และลองใหม่</p><Button onClick={() => void query.refetch()}>ลองใหม่</Button></div>;

  const balance = Number(summary?.current_balance ?? 0);
  const deposits = Number(summary?.total_deposits ?? 0);
  const withdrawals = Number(summary?.total_withdrawals ?? 0);
  const depositCount = Number(summary?.deposit_count ?? 0);

  return (
    <div className="space-y-6">
      {/* ─── HERO — Premium dark slate + gold ─────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-amber-900 p-6 md:p-8 shadow-xl ring-1 ring-amber-500/20">
        {/* Subtle pattern */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        />

        <div className="relative">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <PersonAvatar
                name={studentName ?? summary?.full_name ?? 'นักเรียน'}
                photoUrl={summary?.photo_url}
                size="lg"
                className="ring-2 ring-amber-400/40"
              />
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.15em] text-amber-400 mb-1">
                  ยอดเงินสะสมของ
                </div>
                <div className="text-sm md:text-base font-bold text-white flex items-center gap-2">
                  <Wallet className="w-4 h-4" />
                  {studentName ?? summary?.full_name ?? 'นักเรียน'}
                </div>
              </div>
            </div>
            <SaverTierBadge depositCount={depositCount} size="lg" />
          </div>

          {/* Balance — massive */}
          <div className="py-4">
            <div className="text-5xl md:text-6xl font-extrabold text-amber-400 tabular-nums tracking-tight leading-none">
              {fmtBaht(balance)}
            </div>
            <div className="text-xs md:text-sm font-semibold text-amber-200/80 uppercase tracking-wider mt-2">
              ยอดคงเหลือปัจจุบัน
            </div>
          </div>

          {/* Sub stats */}
          <div className="grid grid-cols-2 gap-4 pt-4 mt-4 border-t border-amber-500/20">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
                <ArrowDownToLine className="w-3.5 h-3.5" />
                ฝากสะสม
              </div>
              <div className="text-lg md:text-xl font-extrabold text-white tabular-nums">
                {fmtBaht(deposits)}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300 mb-1">
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                ถอนสะสม
              </div>
              <div className="text-lg md:text-xl font-extrabold text-white tabular-nums">
                {fmtBaht(withdrawals)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── QR Card สำหรับให้ครูสแกน ───────────────────────────────── */}
      <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-slate-50 to-amber-50/40 p-4 md:p-5">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="bg-white p-3 rounded-lg ring-1 ring-amber-200 self-center md:self-auto flex-shrink-0">
            <QRCode value={`kampai-student:${studentId}`} size={120} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-sm mb-1">
              <QrCode className="w-4 h-4" />
              QR สำหรับฝาก/ถอนเงิน
            </div>
            <p className="text-xs md:text-sm text-foreground/75 leading-relaxed">
              ให้ครูสแกนเพื่อบันทึกการฝาก/ถอนเงิน
              <br />
              <span className="text-amber-800 font-semibold">QR ใบเดียวใช้ได้กับธนาคารขยะด้วย</span> —
              ไม่ต้องพิมพ์แยก
            </p>
          </div>
        </div>
      </div>

      {/* ─── กระปุกออมเป้าหมายของลูก ─────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PiggyBank className="w-5 h-5 text-amber-500" />
            <h3 className="font-extrabold text-foreground text-base">
              กระปุกออมเป้าหมายของลูก "ฝันที่เป็นจริง"
            </h3>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="text-xs font-bold border-amber-300 text-amber-800 hover:bg-amber-500/10"
            onClick={() => setGoalDialogOpen(true)}
          >
            + ตั้งเป้าหมายให้ลูก
          </Button>
        </div>

        {goals.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-amber-300 bg-amber-500/5 text-center space-y-2">
            <p className="text-xs font-bold text-foreground">ยังไม่มีเป้าหมายการออม</p>
            <p className="text-xs text-muted-foreground">
              ร่วมตั้งเป้าหมายกับลูก เช่น ซื้ออุปกรณ์การเรียน หรือของขวัญวันแม่ เพื่อสร้างแรงบันดาลใจในการออม
            </p>
            <Button
              type="button"
              size="sm"
              className="h-8 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 mt-1"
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
                  const { error } = await savingsGoalsService.updateStatus(
                    goalId,
                    st,
                    summary?.student_code ?? undefined,
                  );
                  if (error) {
                    toast({
                      title: 'อัปเดตเป้าหมายไม่สำเร็จ',
                      description: savingsErrorMessage(error),
                      variant: 'destructive',
                    });
                    return;
                  }
                  toast({ title: 'อัปเดตเป้าหมายสำเร็จ' });
                  void goalsQuery.refetch();
                }}
                onDelete={async (goalId) => {
                  const { error } = await savingsGoalsService.delete(goalId);
                  if (error) {
                    toast({
                      title: 'ลบเป้าหมายไม่สำเร็จ',
                      description: savingsErrorMessage(error),
                      variant: 'destructive',
                    });
                    return;
                  }
                  toast({ title: 'ลบเป้าหมายแล้ว' });
                  void goalsQuery.refetch();
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* ─── Tabs (pill) ────────────────────────────────────────────── */}
      <div className="inline-flex p-1 bg-slate-100 rounded-xl">
        <PillTab
          active={tab === 'overview'}
          onClick={() => setTab('overview')}
          icon={<Sparkles className="w-4 h-4" />}
        >
          ภาพรวม
        </PillTab>
        <PillTab
          active={tab === 'history'}
          onClick={() => setTab('history')}
          icon={<History className="w-4 h-4" />}
        >
          ประวัติธุรกรรม
        </PillTab>
      </div>

      {tab === 'overview' && (
        <div className="space-y-4">
          <SavingsCustodianList
            custodyRows={custodyRows}
            title="เงินฝากของบุตรหลานอยู่กับครูคนไหนบ้าง"
            subtitle="การถอนเงินแต่ละครั้งจะถอนได้ไม่เกินยอดที่ฝากไว้กับครูผู้รับฝากท่านนั้น"
          />

          <div className="bg-card rounded-2xl shadow-sm ring-1 ring-border p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-slate-900">เกี่ยวกับธนาคารพอเพียง</h3>
          <p className="text-slate-700 font-medium leading-relaxed">
            ธนาคารพอเพียงคือระบบฝากเงินสำหรับนักเรียน — สอนวินัยการออมตามหลักปรัชญาเศรษฐกิจพอเพียง
          </p>
          <ul className="space-y-2 text-slate-700 font-medium">
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-500 text-amber-950 text-xs font-extrabold flex items-center justify-center">
                1
              </span>
              ฝากเงินกับครูที่โรงเรียน — จำนวนใดก็ได้
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-500 text-amber-950 text-xs font-extrabold flex items-center justify-center">
                2
              </span>
              ถอนเงินผ่านครู เมื่อจำเป็น
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-500 text-amber-950 text-xs font-extrabold flex items-center justify-center">
                3
              </span>
              ดูยอดและประวัติได้ตลอดเวลา
            </li>
          </ul>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="bg-card rounded-2xl shadow-sm ring-1 ring-border overflow-hidden">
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
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                      วันที่
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                      ประเภท
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                      จำนวน
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                      คงเหลือ
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                      ครูผู้รับฝาก
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t, idx) => (
                    <tr
                      key={t.txn_id}
                      className={cn('border-t border-slate-100', idx % 2 === 1 && 'bg-slate-50/40')}
                    >
                      <td className="px-4 py-3 text-slate-700 font-medium whitespace-nowrap">
                        <div>{formatThaiDateMedium(t.transaction_date)}</div>
                        <div className="text-[10px] text-slate-400 font-semibold mt-0.5">
                          {t.created_at ? new Date(t.created_at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Bangkok' }) + ' น.' : '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {t.transaction_type === 'deposit' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500 text-amber-950 text-xs font-bold shadow-sm">
                            <ArrowDownToLine className="w-3 h-3" /> ฝาก
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500 text-white text-xs font-bold shadow-sm">
                            <ArrowUpFromLine className="w-3 h-3" /> ถอน
                          </span>
                        )}
                      </td>
                      <td
                        className={cn(
                          'px-4 py-3 text-right tabular-nums font-extrabold',
                          t.transaction_type === 'deposit' ? 'text-amber-700' : 'text-rose-700',
                        )}
                      >
                        {t.transaction_type === 'deposit' ? '+' : '−'}
                        {fmtBaht(Number(t.amount))}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700 font-semibold">
                        {fmtBaht(Number(t.balance_after))}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground font-medium whitespace-nowrap">
                        {t.recorded_by || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Dialog for adding new goal */}
      <SavingsGoalDialog
        open={goalDialogOpen}
        onOpenChange={setGoalDialogOpen}
        studentId={studentId}
        studentCode={summary?.student_code ?? undefined}
        onGoalCreated={() => void goalsQuery.refetch()}
      />
    </div>
  );
};

const PillTab = ({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <button
    onClick={onClick}
    className={cn(
      'flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold transition active:translate-y-px',
      active ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:text-slate-900',
    )}
  >
    {icon}
    {children}
  </button>
);
