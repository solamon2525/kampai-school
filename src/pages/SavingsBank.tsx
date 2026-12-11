import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Wallet,
  Search,
  ArrowDownToLine,
  ArrowUpFromLine,
  PiggyBank,
  Users,
  Sparkles,
  Trophy,
  Award,
  Activity,
  ChevronRight,
  Lock,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { formatThaiDateMedium } from '@/lib/thaiDate';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { BankKpiStrip, type BankKpiItem } from '@/components/bank';
import {
  savingsLookupService,
  savingsSummaryService,
  savingsTransactionsService,
  savingsGoalsService,
  savingsErrorMessage,
  getSaverTier,
  type StudentSavingsLookup,
  type SavingsHistoryRow,
  type SavingsGoal,
  type StudentSavingsCustody,
} from '@/services/savings.service';
import { SaverTierBadge } from '@/components/savings/SaverTierBadge';
import { SaverPodium } from '@/components/savings/SaverPodium';
import { SavingsGoalCard } from '@/components/savings/SavingsGoalCard';
import { SavingsGoalDialog } from '@/components/savings/SavingsGoalDialog';
import { DigitalPassbook } from '@/components/savings/DigitalPassbook';

const CLASSES = ['อ.1', 'อ.2', 'อ.3', 'ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'ฝากเงินกับครู',
    desc: 'นำเงินมาฝากที่โรงเรียน จำนวนใดก็ได้ ครูจะบันทึกธุรกรรมในระบบทันที',
    icon: PiggyBank,
  },
  {
    step: '02',
    title: 'ตรวจสอบยอดได้ตลอดเวลา',
    desc: 'ดูยอดเงินสะสมและประวัติฝาก/ถอนของตนเองได้ด้วยรหัสนักเรียน',
    icon: Wallet,
  },
  {
    step: '03',
    title: 'ถอนเงินเมื่อจำเป็น',
    desc: 'ขอถอนผ่านครูผู้รับฝาก เพื่อความปลอดภัยและฝึกวินัยการวางแผนใช้จ่าย',
    icon: ArrowUpFromLine,
  },
];

const fmtCount = (n: number | null | undefined) =>
  Number(n ?? 0).toLocaleString('th-TH');

export default function SavingsBank() {
  const { toast } = useToast();

  // Private lookup state (typed student_code only — Decision 1)
  const [code, setCode] = useState('');
  const [verifiedCode, setVerifiedCode] = useState('');
  const [searching, setSearching] = useState(false);
  const [student, setStudent] = useState<StudentSavingsLookup | null>(null);
  const [studentDepositCount, setStudentDepositCount] = useState<number | null>(null);
  const [history, setHistory] = useState<SavingsHistoryRow[]>([]);
  const [custodyRows, setCustodyRows] = useState<StudentSavingsCustody[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);

  const reloadGoals = async (lookupCode?: string) => {
    const c = lookupCode ?? (verifiedCode || code.trim());
    if (!c) return;
    const { data } = await savingsGoalsService.getByStudentCode(c);
    setGoals(data ?? []);
  };

  const updateGoalStatusMutation = useMutation({
    mutationFn: async ({
      goalId,
      status,
      activeCode,
    }: {
      goalId: string;
      status: 'in_progress' | 'achieved' | 'cancelled';
      activeCode?: string;
    }) => {
      const { error } = await savingsGoalsService.updateStatus(goalId, status, activeCode);
      if (error) throw error;
      return activeCode;
    },
    onSuccess: (activeCode) => {
      toast({ title: 'อัปเดตเป้าหมายสำเร็จ!' });
      void reloadGoals(activeCode);
    },
    onError: (error) => {
      toast({
        title: 'อัปเดตเป้าหมายไม่สำเร็จ',
        description: savingsErrorMessage(error),
        variant: 'destructive',
      });
    },
  });

  const handleGoalStatusChange = (
    goalId: string,
    status: 'in_progress' | 'achieved' | 'cancelled',
  ) => {
    const activeCode = verifiedCode || code.trim() || undefined;
    updateGoalStatusMutation.mutate({ goalId, status, activeCode });
  };

  // Public data (deposit counts & activity types only — never baht amounts)
  const [classFilter, setClassFilter] = useState<string>('all');

  const publicQuery = useQuery({
    queryKey: ['savings-bank', 'public'],
    queryFn: async () => {
      const [s, r] = await Promise.all([
        savingsSummaryService.getLeaderboard(),
        savingsTransactionsService.getRecent(10),
      ]);
      if (s.error) throw s.error;
      if (r.error) throw r.error;
      return { summaries: s.data ?? [], recent: r.data ?? [] };
    },
    staleTime: 30_000,
  });

  const summaries = useMemo(
    () => publicQuery.data?.summaries ?? [],
    [publicQuery.data?.summaries],
  );
  const recent = useMemo(
    () => publicQuery.data?.recent ?? [],
    [publicQuery.data?.recent],
  );
  const isLoading = publicQuery.isPending;

  const executeLookup = async (c: string) => {
    const trimmed = c.trim();
    if (!trimmed) return;
    setSearching(true);
    setStudent(null);
    setVerifiedCode('');
    setHistory([]);
    setCustodyRows([]);
    setGoals([]);
    setStudentDepositCount(null);

    const [lookupRes, histRes, custodyRes] = await Promise.all([
      savingsLookupService.lookupStudent(trimmed),
      savingsLookupService.getStudentHistory(trimmed, 50),
      savingsLookupService.getStudentCustody(trimmed),
    ]);
    if (lookupRes.error) {
      toast({
        title: 'ค้นหาไม่สำเร็จ',
        description: savingsErrorMessage(lookupRes.error),
        variant: 'destructive',
      });
      setSearching(false);
      return;
    }
    const row = (lookupRes.data as StudentSavingsLookup[] | null)?.[0];
    if (!row) {
      toast({
        title: 'ไม่พบนักเรียน',
        description: 'กรุณาตรวจสอบรหัสนักเรียนอีกครั้ง',
        variant: 'destructive',
      });
      setSearching(false);
      return;
    }
    const histRows = (histRes.data as SavingsHistoryRow[] | null) ?? [];
    setHistory(histRows);
    setCustodyRows(custodyRes.error ? [] : (custodyRes.data ?? []));
    setStudentDepositCount(histRows.filter((h) => h.transaction_type === 'deposit').length);
    setStudent(row);
    setVerifiedCode(trimmed);
    void reloadGoals(trimmed);
    setSearching(false);
  };

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    void executeLookup(code);
  };

  // Derived public data
  const publicSummaries = useMemo(
    () => summaries.filter((s) => Number(s.deposit_count ?? 0) > 0),
    [summaries],
  );

  const filteredSummaries = useMemo(() => {
    const sorted = [...publicSummaries].sort(
      (a, b) =>
        Number(b.deposit_count ?? 0) - Number(a.deposit_count ?? 0) ||
        Number(b.total_transactions ?? 0) - Number(a.total_transactions ?? 0),
    );
    if (classFilter === 'all') return sorted;
    return sorted.filter((s) => s.class_name === classFilter);
  }, [publicSummaries, classFilter]);

  const stats = useMemo(() => {
    const savers = publicSummaries.length;
    const totalDeposits = publicSummaries.reduce(
      (acc, s) => acc + Number(s.deposit_count ?? 0),
      0,
    );
    const goldPlus = publicSummaries.filter((s) => {
      const t = getSaverTier(s.deposit_count);
      return t === 'Diamond' || t === 'Platinum' || t === 'Gold';
    }).length;
    return { savers, totalDeposits, goldPlus };
  }, [publicSummaries]);

  const kpiItems: BankKpiItem[] = useMemo(
    () => [
      {
        key: 'savers',
        label: 'นักเรียนที่ร่วมออม',
        value: stats.savers,
        unit: 'คน',
        icon: Users,
        bank: 'savings',
      },
      {
        key: 'deposits',
        label: 'ครั้งฝากรวมทั้งหมด',
        value: stats.totalDeposits,
        unit: 'ครั้ง',
        icon: ArrowDownToLine,
        bank: 'savings',
      },
      {
        key: 'gold-plus',
        label: 'ระดับ Gold ขึ้นไป',
        value: stats.goldPlus,
        unit: 'คน',
        icon: Award,
        bank: 'savings',
      },
      {
        key: 'latest',
        label: 'ใช้งานล่าสุด',
        value: recent[0]?.transaction_date ? formatThaiDateMedium(recent[0].transaction_date) : '—',
        icon: Activity,
        bank: 'savings',
      },
    ],
    [stats, recent],
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead
        title="ธนาคารพอเพียง — โรงเรียนบ้านคำไผ่"
        description="ระบบฝาก/ถอนเงินสำหรับนักเรียน สอนวินัยการออมตามหลักปรัชญาเศรษฐกิจพอเพียง"
      />
      <SiteHeader />

      <main className="flex-1 max-w-7xl mx-auto w-full bg-background flex flex-col">
        {publicQuery.isError && (
          <div
            role="alert"
            className="mx-4 sm:mx-6 lg:mx-8 mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex flex-wrap items-center justify-between gap-3 text-destructive"
          >
            <p className="text-sm font-semibold">โหลดข้อมูลธนาคารพอเพียงไม่สำเร็จ</p>
            <Button variant="outline" size="sm" onClick={() => void publicQuery.refetch()}>
              ลองใหม่
            </Button>
          </div>
        )}

        {/* ─── COMPACT HERO (Light mode only, Airy Forest + Warm Gold) ─────── */}
        <section className="bg-bank-savings-soft/45 border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-bank-savings-soft border border-bank-savings-border text-bank-savings-ink text-[11px] font-bold tracking-wider">
                  <PiggyBank className="w-3.5 h-3.5 text-bank-savings" />
                  ธนาคารพอเพียง โรงเรียนบ้านคำไผ่
                </div>
                <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight text-foreground leading-[1.15]">
                  ออม <span className="text-bank-savings">วันละนิด</span> สร้างวินัย{' '}
                  <span className="text-primary">ทั้งชีวิต</span>
                </h1>
                <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
                  ระบบฝาก/ถอนเงินสำหรับนักเรียน ปลูกฝังวินัยการออมตามหลักปรัชญาเศรษฐกิจพอเพียง —
                  จัดอันดับเฉพาะจำนวนครั้งฝาก ไม่เปิดเผยยอดเงินในที่สาธารณะ
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 shrink-0">
                <a
                  href="#leaderboard"
                  className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2 rounded-lg bg-bank-savings hover:bg-bank-savings/90 active:translate-y-px text-bank-savings-foreground text-xs sm:text-sm font-bold transition shadow-xs"
                >
                  <Trophy className="w-4 h-4" />
                  ดูอันดับนักออม
                  <ChevronRight className="w-4 h-4" />
                </a>
                <a
                  href="#lookup"
                  className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2 rounded-lg bg-card hover:bg-muted active:translate-y-px text-foreground text-xs sm:text-sm font-bold transition border border-border shadow-2xs"
                >
                  <Search className="w-4 h-4 text-primary" />
                  ตรวจสอบยอดของฉัน
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ─── STATS STRIP (Unified BankKpiStrip — zero duplication) ───────── */}
        <section className="bg-card border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-5">
            <BankKpiStrip
              items={kpiItems}
              bank="savings"
              columns={4}
              loading={isLoading}
            />
          </div>
        </section>

        {/* ─── HALL OF SAVERS (Deposit Count Only — Privacy Protected) ─────── */}
        <section id="leaderboard" className="bg-muted/35">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 md:py-7">
            <div className="text-center mb-4">
              <div className="text-xs font-bold uppercase tracking-[0.15em] text-bank-savings mb-1">
                Hall of Savers
              </div>
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
                อันดับนักออม
              </h2>
              <p className="text-xs md:text-sm text-muted-foreground font-medium mt-1 max-w-xl mx-auto">
                จัดอันดับตามจำนวนครั้งที่ฝาก — รางวัลของวินัย ไม่ใช่ความรวย
              </p>
            </div>

            {/* Class filter chips */}
            <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2 mb-5">
              <ClassChip active={classFilter === 'all'} onClick={() => setClassFilter('all')}>
                รวมทุกชั้น
              </ClassChip>
              {CLASSES.map((c) => (
                <ClassChip key={c} active={classFilter === c} onClick={() => setClassFilter(c)}>
                  {c}
                </ClassChip>
              ))}
            </div>

            {isLoading ? (
              <div className="space-y-3 max-w-3xl mx-auto">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : filteredSummaries.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <PiggyBank className="w-12 h-12 mx-auto mb-3 opacity-35" />
                <p className="font-medium text-sm">ยังไม่มีข้อมูล</p>
              </div>
            ) : (
              <>
                {/* Top 3 podium (responsive stacked on 360px, 2nd-1st-3rd on sm+) */}
                <SaverPodium entries={filteredSummaries.slice(0, 3) as never} />

                {/* Rank 4-10 timeline list */}
                {filteredSummaries.length > 3 && (
                  <div className="mt-6 md:mt-8 max-w-3xl mx-auto">
                    <div className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground mb-2 text-center">
                      อันดับ 4 — 10
                    </div>
                    <div className="bg-card rounded-xl border border-border shadow-xs overflow-hidden">
                      {filteredSummaries.slice(3, 10).map((s, idx) => (
                        <div
                          key={s.student_id ?? idx}
                          className="flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-2.5 border-b border-border/70 last:border-0 hover:bg-muted/40 transition"
                        >
                          <div className="w-8 h-8 rounded-full bg-bank-savings-soft border border-bank-savings-border text-bank-savings-ink flex items-center justify-center text-xs sm:text-sm font-extrabold shrink-0 tabular-nums">
                            {idx + 4}
                          </div>
                          <PersonAvatar
                            name={s.full_name ?? '?'}
                            photoUrl={s.photo_url}
                            className="w-10 h-10 ring-2 ring-background shadow-2xs shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-foreground truncate">
                              {s.full_name ?? '—'}
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <span className="text-xs text-muted-foreground font-medium">
                                {s.class_name ?? ''}
                              </span>
                              <SaverTierBadge depositCount={s.deposit_count} size="sm" />
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-base font-extrabold text-foreground tabular-nums leading-none">
                              {fmtCount(s.deposit_count)}
                            </div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mt-0.5">
                              ครั้ง
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* ─── RECENT ACTIVITY (Transaction type only — never baht) ────────── */}
        <section className="bg-background border-t border-border">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-5 md:py-6">
            <div className="mb-4">
              <div className="text-xs font-bold uppercase tracking-[0.15em] text-bank-savings mb-1">
                Live Activity
              </div>
              <h2 className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                ความเคลื่อนไหวล่าสุด
              </h2>
              <p className="text-xs text-muted-foreground font-medium mt-0.5">
                แสดงเฉพาะรายการธุรกรรม ไม่เปิดเผยจำนวนเงิน
              </p>
            </div>

            {isLoading ? (
              <div className="p-6 text-center text-sm text-muted-foreground font-medium">
                กำลังโหลด...
              </div>
            ) : recent.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground font-medium">
                ยังไม่มีรายการ
              </div>
            ) : (
              <div className="max-h-[260px] overflow-y-auto pr-1">
                <ol className="relative border-l-2 border-border ml-3 space-y-3.5">
                  {recent.map((t) => (
                    <li key={t.transaction_id} className="ml-6">
                      <span
                        className={cn(
                          'absolute -left-[9px] flex items-center justify-center w-4 h-4 rounded-full ring-4 ring-background',
                          t.transaction_type === 'deposit' ? 'bg-bank-savings' : 'bg-destructive',
                        )}
                      />
                      <div className="flex items-center gap-3">
                        <PersonAvatar
                          name={t.student_name}
                          photoUrl={t.photo_url}
                          className="w-8 h-8 ring-2 ring-background shadow-2xs shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-foreground truncate">
                            {t.student_name}
                          </p>
                          <p className="text-xs text-muted-foreground font-medium">
                            {t.student_class ?? ''} · {formatThaiDateMedium(t.transaction_date)}
                          </p>
                        </div>
                        {t.transaction_type === 'deposit' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-bank-savings text-bank-savings-foreground text-xs font-bold shadow-2xs shrink-0">
                            <ArrowDownToLine className="w-3 h-3" /> ฝาก
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-destructive text-destructive-foreground text-xs font-bold shadow-2xs shrink-0">
                            <ArrowUpFromLine className="w-3 h-3" /> ถอน
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </section>

        {/* ─── PRIVATE LOOKUP (Typed student_code only — Decision 1) ───────── */}
        <section id="lookup" className="bg-muted/25 py-6 border-t border-border">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
            <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
              <div className="bg-muted/40 border-b border-border px-4 md:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-primary mb-0.5">
                    Account Lookup
                  </div>
                  <h2 className="text-base md:text-lg font-extrabold text-foreground flex items-center gap-1.5">
                    <Search className="w-4 h-4 text-primary shrink-0" />
                    ตรวจสอบยอดเงินของฉัน
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                    กรอกรหัสนักเรียนเพื่อดูยอดเงินสะสม สมุดคู่ฝากดิจิทัล และเป้าหมายการออมแบบส่วนตัว
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-bank-savings-border bg-bank-savings-soft px-2.5 py-1 text-[11px] font-bold text-bank-savings-ink">
                  <Lock className="w-3 h-3" />
                  ใช้รหัสนักเรียนเท่านั้น
                </span>
              </div>

              <div className="p-4 md:p-6 space-y-5">
                <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="กรอกรหัสนักเรียน เช่น 12345"
                    aria-label="รหัสนักเรียน"
                    className="flex-1 min-h-11 text-base font-medium border-border focus-visible:ring-bank-savings"
                  />
                  <Button
                    type="submit"
                    disabled={searching || !code.trim()}
                    className="min-h-11 bg-bank-savings hover:bg-bank-savings/90 active:translate-y-px text-bank-savings-foreground font-bold shadow-xs"
                  >
                    <Search className="w-4 h-4 mr-1.5" />
                    {searching ? 'กำลังค้นหา...' : 'ตรวจสอบยอด'}
                  </Button>
                </form>

                {student && (
                  <div className="pt-4 border-t border-border space-y-6">
                    {/* Digital Passbook View */}
                    <DigitalPassbook
                      student={student}
                      history={history}
                      custodyRows={custodyRows}
                      studentDepositCount={studentDepositCount}
                      studentCode={verifiedCode}
                    />

                    {/* Goals Section */}
                    <div className="space-y-3 pt-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-bank-savings" />
                          <h3 className="text-sm font-extrabold text-foreground">
                            กระปุกออมเป้าหมาย &quot;ฝันที่เป็นจริง&quot;
                          </h3>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs font-bold border-bank-savings-border text-bank-savings-ink hover:bg-bank-savings-soft px-2.5"
                          onClick={() => setGoalDialogOpen(true)}
                        >
                          + ตั้งเป้าหมาย
                        </Button>
                      </div>

                      {goals.length === 0 ? (
                        <div className="p-5 rounded-2xl border border-dashed border-bank-savings-border bg-bank-savings-soft/40 text-center space-y-2">
                          <PiggyBank className="w-8 h-8 text-bank-savings mx-auto opacity-80" />
                          <p className="text-sm text-foreground font-bold">ยังไม่มีเป้าหมายการออม</p>
                          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                            ตั้งเป้าหมาย เช่น ซื้อชุดนักเรียนใหม่ หรือของขวัญวันแม่ เพื่อสร้างแรงใจในการออม!
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            className="h-9 text-xs font-bold bg-bank-savings hover:bg-bank-savings/90 text-bank-savings-foreground mt-1"
                            onClick={() => setGoalDialogOpen(true)}
                          >
                            เริ่มตั้งเป้าหมายแรก
                          </Button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-2.5">
                          {goals.map((g) => (
                            <SavingsGoalCard
                              key={g.id}
                              goal={g}
                              currentBalance={Number(student.current_balance ?? 0)}
                              onStatusChange={handleGoalStatusChange}
                              readOnly={false}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ─── HOW IT WORKS ────────────────────────────────────────────────── */}
        <section className="bg-background border-t border-border">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 md:py-6">
            <div className="text-center mb-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-bank-savings mb-1">
                How It Works
              </div>
              <h2 className="text-base md:text-lg font-bold tracking-tight text-foreground">
                ขั้นตอนการใช้งาน
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {HOW_IT_WORKS.map((s) => {
                const IconComponent = s.icon;
                return (
                  <div
                    key={s.step}
                    className="relative bg-card rounded-xl p-4 border border-border hover:border-bank-savings-border hover:shadow-sm transition flex flex-col items-center text-center md:items-start md:text-left group"
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <div className="text-xl font-black tracking-tight text-bank-savings leading-none">
                        {s.step}
                      </div>
                      <div className="text-bank-savings bg-bank-savings-soft p-1.5 rounded-lg">
                        <IconComponent className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="text-xs font-bold text-foreground">{s.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <SavingsGoalDialog
        open={goalDialogOpen}
        onOpenChange={setGoalDialogOpen}
        studentCode={verifiedCode || code.trim()}
        onGoalCreated={() => void reloadGoals(verifiedCode || code.trim())}
      />

      <Footer />
    </div>
  );
}

const ClassChip = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      'min-h-9 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold transition active:translate-y-px',
      active
        ? 'bg-bank-savings text-bank-savings-foreground shadow-xs'
        : 'bg-card text-muted-foreground border border-border hover:bg-muted/60 hover:text-foreground',
    )}
  >
    {children}
  </button>
);
