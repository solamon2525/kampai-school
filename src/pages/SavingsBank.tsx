import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Wallet,
  Search,
  ArrowDownToLine,
  ArrowUpFromLine,
  PiggyBank,
  History,
  Users,
  Sparkles,
  Trophy,
  Award,
  Activity,
  ChevronRight,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { formatThaiDateMedium } from '@/lib/thaiDate';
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
import { KidStudentPicker } from '@/components/savings/KidStudentPicker';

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
    desc: 'ขอถอนผ่านครู เพื่อความปลอดภัยและฝึกวินัยการวางแผนใช้จ่าย',
    icon: ArrowUpFromLine,
  },
];

const fmtBaht = (n: number | null | undefined) => {
  if (n == null) return '0.00 ฿';
  return `${Number(n).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ฿`;
};

const fmtCount = (n: number | null | undefined) =>
  Number(n ?? 0).toLocaleString('th-TH');
import { PersonAvatar } from '@/components/shared/PersonAvatar';


export default function SavingsBank() {
  const { toast } = useToast();

  // Lookup state
  const [code, setCode] = useState('');
  const [verifiedCode, setVerifiedCode] = useState('');
  const [lookupTab, setLookupTab] = useState<'picker' | 'code'>('picker');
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

  const handleGoalStatusChange = async (goalId: string, status: 'in_progress' | 'achieved' | 'cancelled') => {
    const activeCode = verifiedCode || code.trim() || undefined;
    const { error } = await savingsGoalsService.updateStatus(goalId, status, activeCode);
    if (error) {
      toast({
        title: 'อัปเดตเป้าหมายไม่สำเร็จ',
        description: savingsErrorMessage(error),
        variant: 'destructive',
      });
      return;
    }
    toast({ title: 'อัปเดตเป้าหมายสำเร็จ! 🏆' });
    reloadGoals(activeCode);
  };

  // Public data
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
  const recent = publicQuery.data?.recent ?? [];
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
      toast({ title: 'ค้นหาไม่สำเร็จ', description: savingsErrorMessage(lookupRes.error), variant: 'destructive' });
      setSearching(false);
      return;
    }
    const row = (lookupRes.data as StudentSavingsLookup[] | null)?.[0];
    if (!row) {
      toast({ title: 'ไม่พบนักเรียน', description: 'กรุณาตรวจสอบรหัสนักเรียน', variant: 'destructive' });
      setSearching(false);
      return;
    }
    const histRows = (histRes.data as SavingsHistoryRow[] | null) ?? [];
    setHistory(histRows);
    setCustodyRows(custodyRes.error ? [] : (custodyRes.data ?? []));
    setStudentDepositCount(histRows.filter((h) => h.transaction_type === 'deposit').length);
    setStudent(row);
    setVerifiedCode(trimmed);
    reloadGoals(trimmed);
    setSearching(false);
  };

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    void executeLookup(code);
  };

  const handleSelectStudentCode = (selectedStudentCode: string) => {
    setCode(selectedStudentCode);
    void executeLookup(selectedStudentCode);
  };

  // Derived data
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

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead
        title="ธนาคารพอเพียง — โรงเรียนคำไผ่"
        description="ระบบฝาก/ถอนเงินสำหรับนักเรียน สอนวินัยการออมตามหลักปรัชญาเศรษฐกิจพอเพียง"
      />
      <SiteHeader />

      <main className="flex-1 max-w-7xl mx-auto w-full bg-background flex flex-col">
        {publicQuery.isError && <div role="alert" className="p-4 text-destructive"><p>โหลดข้อมูลธนาคารพอเพียงไม่สำเร็จ</p><Button variant="outline" onClick={() => void publicQuery.refetch()}>ลองใหม่</Button></div>}
        {/* ─── HERO (Light mode compliant, Warm Gold & Deep Navy) ──────────── */}
        <section className="relative bg-gradient-to-br from-amber-500/10 via-card to-background border-b border-border overflow-hidden">
          {/* Subtle pattern overlay */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
            <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4 md:gap-6 items-center">
              {/* LEFT: Copy */}
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 ring-1 ring-amber-400/40 text-amber-800 text-[10px] font-bold uppercase tracking-[0.12em]">
                  <PiggyBank className="w-3 h-3 text-amber-600" />
                  ธนาคารพอเพียง โรงเรียนบ้านคำไผ่
                </div>
                <h1 className="text-2xl md:text-4xl font-black tracking-tight text-foreground leading-[1.15]">
                  ออม <span className="text-amber-600">วันละนิด</span>
                  <br />
                  สร้างวินัย <span className="italic font-bold text-primary">ทั้งชีวิต</span>
                </h1>
                <p className="text-xs md:text-sm text-muted-foreground max-w-xl leading-relaxed">
                  ระบบฝาก/ถอนเงินสำหรับนักเรียน
                  สอนวินัยการออมตามหลักปรัชญาเศรษฐกิจพอเพียง
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href="#leaderboard"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 active:translate-y-px text-slate-950 text-xs font-bold transition shadow-md shadow-amber-500/10"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    ดูอันดับนักออม
                    <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href="#lookup"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-card hover:bg-muted active:translate-y-px text-foreground text-xs font-bold transition border border-border shadow-xs"
                  >
                    <Search className="w-3.5 h-3.5 text-primary" />
                    ตรวจสอบยอดของฉัน
                  </a>
                </div>
              </div>

              {/* RIGHT: Floating amber stat panel */}
              <div className="relative transform-gpu">
                <div className="bg-card border-2 border-amber-300/80 rounded-2xl p-5 md:p-6 shadow-xl shadow-amber-500/10">
                  <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700 mb-0.5">
                    Hall of Savers
                  </div>
                  <div className="text-xs font-semibold text-foreground mb-3">
                    นักเรียนที่ร่วมโครงการ
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl md:text-4xl font-black tabular-nums text-foreground leading-none tracking-tight">
                      {isLoading ? '—' : fmtCount(stats.savers)}
                    </span>
                    <span className="text-xs font-bold text-muted-foreground">คน</span>
                  </div>
                  <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-foreground">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        ครั้งฝากรวม
                      </div>
                      <div className="text-xl font-black tabular-nums text-amber-600">
                        {isLoading ? '—' : fmtCount(stats.totalDeposits)}
                      </div>
                    </div>
                    <Sparkles className="w-6 h-6 text-amber-500/40" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── STATS STRIP (asymmetric 4 cards) ───────────────────────────── */}
        <section className="bg-card border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              <StatCard
                label="นักเรียนที่ร่วมออม"
                value={fmtCount(stats.savers)}
                unit="คน"
                icon={<Users className="w-5 h-5" />}
                accent="amber"
                isFeatured
              />
              <StatCard
                label="ครั้งฝากรวม"
                value={fmtCount(stats.totalDeposits)}
                unit="ครั้ง"
                icon={<ArrowDownToLine className="w-5 h-5" />}
                accent="slate"
              />
              <StatCard
                label="ระดับ Gold ขึ้นไป"
                value={fmtCount(stats.goldPlus)}
                unit="คน"
                icon={<Award className="w-5 h-5" />}
                accent="slate"
              />
              <StatCard
                label="ใช้งานล่าสุด"
                value={recent[0]?.transaction_date ? formatThaiDateMedium(recent[0].transaction_date) : '—'}
                unit=""
                icon={<Activity className="w-5 h-5" />}
                accent="slate"
                isDate
              />
            </div>
          </div>
        </section>

        {/* ─── HALL OF SAVERS ─────────────────────────────────────────────── */}
        <section id="leaderboard" className="bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-6">
            <div className="text-center mb-4">
              <div className="text-xs font-bold uppercase tracking-[0.15em] text-amber-600 mb-1.5">
                Hall of Savers
              </div>
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
                อันดับนักออม
              </h2>
              <p className="text-xs md:text-sm text-slate-500 font-medium mt-1.5 max-w-xl mx-auto">
                จัดอันดับตามจำนวนครั้งที่ฝาก — รางวัลของวินัย ไม่ใช่ความรวย
              </p>
            </div>

            {/* Class filter chips */}
            <div className="flex flex-wrap justify-center gap-2 mb-4">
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
                  <div key={i} className="h-16 rounded-xl bg-slate-200 animate-pulse" />
                ))}
              </div>
            ) : filteredSummaries.length === 0 ? (
              <div className="text-center py-16 text-slate-500">
                <PiggyBank className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="font-medium">ยังไม่มีข้อมูล</p>
              </div>
            ) : (
              <>
                {/* Top 3 podium */}
                <SaverPodium entries={filteredSummaries.slice(0, 3) as never} />

                {/* Rank 4-10 timeline list */}
                {filteredSummaries.length > 3 && (
                  <div className="mt-6 md:mt-8 max-w-3xl mx-auto">
                    <div className="text-xs font-bold uppercase tracking-[0.15em] text-slate-500 mb-2 text-center">
                      อันดับ 4 — 10
                    </div>
                    <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
                      {filteredSummaries.slice(3, 10).map((s, idx) => (
                        <div
                          key={s.student_id ?? idx}
                          className="flex items-center gap-3 px-3.5 py-2 border-b border-slate-100 last:border-0 hover:bg-slate-50 transition"
                        >
                          <div className="w-9 h-9 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center text-sm font-extrabold flex-shrink-0 tabular-nums">
                            {idx + 4}
                          </div>
                          <PersonAvatar
                            name={s.full_name ?? '?'}
                            photoUrl={s.photo_url}
                            className="w-10 h-10 ring-2 ring-white shadow-sm flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {s.full_name ?? '—'}
                            </p>
                            <p className="text-xs text-slate-600 font-medium">
                              {s.class_name ?? ''}
                            </p>
                          </div>
                          <SaverTierBadge depositCount={s.deposit_count} size="sm" />
                          <div className="text-right">
                            <div className="text-base font-extrabold text-slate-900 tabular-nums">
                              {fmtCount(s.deposit_count)}
                            </div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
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

        {/* ─── RECENT ACTIVITY (timeline) ─────────────────────────────────── */}
        <section className="bg-background">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-6">
            <div className="mb-5">
              <div className="text-xs font-bold uppercase tracking-[0.15em] text-amber-600 mb-1.5">
                Live Activity
              </div>
              <h2 className="text-lg md:text-xl font-bold tracking-tight text-slate-900">
                ความเคลื่อนไหวล่าสุด
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-1">
                แสดงเฉพาะรายการธุรกรรม ไม่เปิดเผยจำนวนเงิน
              </p>
            </div>

            {isLoading ? (
              <div className="p-6 text-center text-sm text-slate-500 font-medium">
                กำลังโหลด...
              </div>
            ) : recent.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500 font-medium">
                ยังไม่มีรายการ
              </div>
            ) : (
              <div className="max-h-[240px] overflow-y-auto pr-1">
                <ol className="relative border-l-2 border-slate-200 ml-3 space-y-3.5">
                  {recent.map((t) => (
                  <li key={t.transaction_id} className="ml-6">
                      <span
                        className={cn(
                          'absolute -left-[9px] flex items-center justify-center w-4 h-4 rounded-full ring-4 ring-white',
                          t.transaction_type === 'deposit' ? 'bg-amber-500' : 'bg-rose-500',
                        )}
                      />
                      <div className="flex items-center gap-3">
                        <PersonAvatar
                          name={t.student_name}
                          photoUrl={t.photo_url}
                          className="w-8 h-8 ring-2 ring-white shadow-sm flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {t.student_name}
                          </p>
                          <p className="text-xs text-slate-600 font-medium">
                            {t.student_class ?? ''} · {formatThaiDateMedium(t.transaction_date)}
                          </p>
                        </div>
                        {t.transaction_type === 'deposit' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-white text-xs font-bold shadow-sm">
                            <ArrowDownToLine className="w-3 h-3" /> ฝาก
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500 text-white text-xs font-bold shadow-sm">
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

        {/* ─── LOOKUP (private balance check & Digital Passbook) ──────────── */}
        <section id="lookup" className="bg-background py-6 border-t border-border">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
            <div className="bg-card rounded-3xl shadow-lg ring-1 ring-border overflow-hidden">
              <div className="bg-muted/40 border-b border-border px-4 md:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary mb-0.5">
                    Account Lookup
                  </div>
                  <h2 className="text-base md:text-lg font-black text-foreground flex items-center gap-1.5">
                    <Search className="w-4 h-4 text-primary" /> ตรวจสอบยอดเงินของฉัน
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                    ดูยอดเงินสะสมและสมุดคู่ฝากดิจิทัลได้ทันที
                  </p>
                </div>

                {/* Tabs for Lookup mode */}
                <div className="flex items-center gap-1 bg-muted p-1 rounded-xl border border-border">
                  <Button
                    type="button"
                    variant={lookupTab === 'picker' ? 'default' : 'ghost'}
                    size="sm"
                    className="h-7 text-xs font-bold px-2.5"
                    onClick={() => setLookupTab('picker')}
                  >
                    จิ้มรูปตามห้อง 🎒
                  </Button>
                  <Button
                    type="button"
                    variant={lookupTab === 'code' ? 'default' : 'ghost'}
                    size="sm"
                    className="h-7 text-xs font-bold px-2.5"
                    onClick={() => setLookupTab('code')}
                  >
                    กรอกรหัส 🔍
                  </Button>
                </div>
              </div>

              <div className="p-4 md:p-6 space-y-5">
                {lookupTab === 'picker' ? (
                  <KidStudentPicker
                    onSelectCode={handleSelectStudentCode}
                    selectedCode={code}
                  />
                ) : (
                  <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
                    <Input
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="กรอกรหัสนักเรียน เช่น 12345"
                      className="flex-1 text-base font-medium border-border focus-visible:ring-amber-500"
                    />
                    <Button
                      type="submit"
                      disabled={searching || !code.trim()}
                      className="bg-amber-500 hover:bg-amber-400 active:translate-y-px text-slate-950 font-bold shadow-md"
                    >
                      {searching ? 'กำลังค้นหา...' : 'ค้นหา'}
                    </Button>
                  </form>
                )}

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
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-amber-500" />
                          <h3 className="text-sm font-black text-foreground">
                            กระปุกออมเป้าหมาย "ฝันที่เป็นจริง"
                          </h3>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs font-bold border-amber-300 text-amber-800 hover:bg-amber-500/10 px-2.5"
                          onClick={() => setGoalDialogOpen(true)}
                        >
                          + ตั้งเป้าหมาย
                        </Button>
                      </div>

                      {goals.length === 0 ? (
                        <div className="p-5 rounded-2xl border border-dashed border-amber-300 bg-amber-500/5 text-center space-y-2">
                          <PiggyBank className="w-8 h-8 text-amber-500 mx-auto opacity-80" />
                          <p className="text-sm text-foreground font-bold">ยังไม่มีเป้าหมายการออม</p>
                          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                            ตั้งเป้าหมาย เช่น ซื้อชุดนักเรียนใหม่ หรือของขวัญวันแม่ เพื่อสร้างแรงใจในการออม!
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            className="h-8 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 mt-1"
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

        {/* ─── HOW IT WORKS (asymmetric zigzag, not equal cards) ──────────── */}
        <section className="bg-background">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 md:py-6">
            <div className="text-center mb-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-600 mb-1">
                How It Works
              </div>
              <h2 className="text-base md:text-lg font-bold tracking-tight text-slate-900">
                ขั้นตอนการใช้งาน
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {HOW_IT_WORKS.map((s) => {
                const IconComponent = s.icon;
                return (
                  <div
                    key={s.step}
                    className="relative bg-slate-50/70 rounded-xl p-3.5 border border-slate-100 hover:border-amber-400/30 hover:shadow-md hover:shadow-amber-500/5 hover:-translate-y-0.5 transition duration-300 flex flex-col items-center text-center md:items-start md:text-left group"
                  >
                    {/* Top row: Number and icon */}
                    <div className="flex items-center justify-between w-full mb-2">
                      <div className="text-xl font-black tracking-tight text-amber-500/80 leading-none group-hover:text-amber-500 transition duration-300">
                        {s.step}
                      </div>
                      <div className="text-amber-500 bg-amber-500/10 p-1.5 rounded-lg group-hover:bg-amber-500/15 transition duration-300">
                        <IconComponent className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="text-xs font-bold text-slate-900">
                        {s.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 leading-normal font-normal">
                        {s.desc}
                      </p>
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
        onGoalCreated={() => reloadGoals(verifiedCode || code.trim())}
      />

      <Footer />
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

const StatCard = ({
  label,
  value,
  unit,
  icon,
  accent,
  isFeatured,
  isDate,
}: {
  label: string;
  value: string;
  unit: string;
  icon?: React.ReactNode;
  accent: 'amber' | 'slate';
  isFeatured?: boolean;
  isDate?: boolean;
}) => {
  if (isFeatured) {
    return (
      <div className="col-span-1 md:col-span-1 bg-slate-900 rounded-xl p-3.5 md:p-4 shadow-md ring-1 ring-amber-500/20">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-400 mb-1.5">
          <span className="[&>svg]:w-4 [&>svg]:h-4">{icon}</span>
          {label}
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-extrabold text-white tabular-nums tracking-tight">
            {value}
          </span>
          {unit && <span className="text-xs font-bold text-slate-400">{unit}</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl p-3.5 md:p-4 ring-1 ring-border border-l-4 border-slate-900 hover:border-amber-500 hover:shadow-sm transition">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600 mb-1.5">
        <span className="[&>svg]:w-4 [&>svg]:h-4">{icon}</span>
        {label}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span
          className={cn(
            'tabular-nums tracking-tight font-extrabold text-slate-900',
            isDate ? 'text-sm' : 'text-xl',
          )}
        >
          {value}
        </span>
        {unit && <span className="text-xs font-bold text-slate-600">{unit}</span>}
      </div>
    </div>
  );
};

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
    onClick={onClick}
    className={cn(
      'px-4 py-2 rounded-full text-sm font-bold transition active:translate-y-px',
      active
        ? 'bg-slate-900 text-white shadow-md'
        : 'bg-card text-muted-foreground ring-1 ring-border hover:bg-muted/50',
    )}
  >
    {children}
  </button>
);
