import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import {
  Recycle,
  TrendingUp,
  Trophy,
  BarChart3,
  Users,
  ArrowLeft,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import {
  wasteSummaryService,
  wasteTransactionsService,
  wasteCategoriesService,
  type WasteCategory,
  type WasteStudentSummary,
} from '@/services';
import { WasteClassroomLeague } from '@/components/admin/waste-bank/WasteClassroomLeague';

// ─── Constants ────────────────────────────────────────────────────────────────

const BADGES = [
  { pts: 500, icon: '👑', label: 'ราชาขยะ', color: 'text-destructive' },
  { pts: 300, icon: '🏆', label: 'แชมป์', color: 'text-bank-savings-ink' },
  { pts: 100, icon: '🌳', label: 'เพชรเขียว', color: 'text-bank-virtue-ink' },
  { pts: 50, icon: '🌿', label: 'นักเก็บ', color: 'text-bank-waste-ink' },
  { pts: 10, icon: '🌱', label: 'มือใหม่', color: 'text-primary' },
] as const;

const MEDALS = ['🥇', '🥈', '🥉'];
const MEDAL_BG = [
  'border-bank-savings-border bg-bank-savings-soft',
  'border-border bg-muted/60',
  'border-bank-waste-border bg-bank-waste-soft',
];
const MEDAL_TEXT = ['text-bank-savings-ink', 'text-foreground', 'text-bank-waste-ink'];

const RANK_ICONS = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
const TH_DOW = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function findBadge(pts: number) {
  return BADGES.find((b) => pts >= b.pts) ?? null;
}

function findNextBadge(pts: number) {
  return [...BADGES].reverse().find((b) => pts < b.pts) ?? null;
}

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function todayISO() {
  return isoDate(new Date());
}

function daysAgoISO(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDate(d);
}

// ─── Types ────────────────────────────────────────────────────────────────────

type DatedTx = {
  id: string;
  category_id: string | null;
  quantity: number;
  transaction_date: string;
};

// ─── Component ────────────────────────────────────────────────────────────────

const WasteBankStats = () => {
  const queryClient = useQueryClient();
  const [isLive, setIsLive] = useState(false);
  const [animTotals, setAnimTotals] = useState({ items: 0, points: 0, students: 0 });

  const statsQuery = useQuery({
    queryKey: ['waste-bank-stats'],
    queryFn: async () => {
      const startISO = daysAgoISO(89);
      const endISO = todayISO();
      const [summaryRes, categoriesRes, txRes] = await Promise.all([
        wasteSummaryService.getAll(),
        wasteCategoriesService.getActive(),
        wasteTransactionsService.getInDateRangeAll(startISO, endISO),
      ]);
      const allSummaries = (summaryRes.data ?? []) as WasteStudentSummary[];
      const active = allSummaries.filter((s) => Number(s.total_transactions ?? 0) > 0);
      const photoMap = new Map<string, string | null>();
      for (const s of allSummaries) {
        if (s.student_id) photoMap.set(s.student_id, s.photo_url ?? null);
      }
      return {
        summaries: active,
        categories: (categoriesRes.data ?? []) as WasteCategory[],
        recentTx: (txRes.data ?? []) as DatedTx[],
        photoMap,
        updatedAt: new Date(),
      };
    },
    staleTime: 30_000,
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    return wasteTransactionsService.subscribeToChanges(
      'waste_bank_stats_realtime',
      () => {
        void queryClient.invalidateQueries({ queryKey: ['waste-bank-stats'] });
      },
      setIsLive,
    );
  }, [queryClient]);

  const summaries = useMemo(() => statsQuery.data?.summaries ?? [], [statsQuery.data?.summaries]);
  const categories = useMemo(() => statsQuery.data?.categories ?? [], [statsQuery.data?.categories]);
  const recentTx = useMemo(() => statsQuery.data?.recentTx ?? [], [statsQuery.data?.recentTx]);
  const photoMap = useMemo(() => statsQuery.data?.photoMap ?? new Map<string, string | null>(), [statsQuery.data?.photoMap]);
  const isLoading = statsQuery.isLoading;
  const updatedAt = statsQuery.data?.updatedAt ?? null;

  // Animated count-ups
  useEffect(() => {
    const totalItems = summaries.reduce((s, x) => s + Number(x.total_items ?? 0), 0);
    const totalPoints = summaries.reduce((s, x) => s + Number(x.total_points_earned ?? 0), 0);
    const totalStudents = summaries.length;

    if (totalItems === 0 && totalPoints === 0 && totalStudents === 0) {
      setAnimTotals({ items: 0, points: 0, students: 0 });
      return;
    }

    const duration = 800;
    const steps = 25;
    const interval = duration / steps;
    let step = 0;
    const t = setInterval(() => {
      step++;
      const p = step / steps;
      setAnimTotals({
        items: Math.round(totalItems * p),
        points: Math.round(totalPoints * p),
        students: Math.round(totalStudents * p),
      });
      if (step >= steps) clearInterval(t);
    }, interval);
    return () => clearInterval(t);
  }, [summaries]);

  // ─── Derived data ─────────────────────────────────────────────────────────

  const ranked = useMemo(
    () =>
      [...summaries].sort(
        (a, b) => Number(b.total_points_earned ?? 0) - Number(a.total_points_earned ?? 0),
      ),
    [summaries],
  );

  const top3 = ranked.slice(0, 3);
  const rest = ranked.slice(3, 10);
  const maxPts = Math.max(1, ...ranked.map((s) => Number(s.total_points_earned ?? 0)));

  const classRanking = useMemo(() => {
    const map = new Map<string, { name: string; total: number; students: number; tx: number }>();
    for (const s of summaries) {
      const cls = s.class_name ?? '—';
      const cur = map.get(cls) ?? { name: cls, total: 0, students: 0, tx: 0 };
      cur.total += Number(s.total_items ?? 0);
      cur.students += 1;
      cur.tx += Number(s.total_transactions ?? 0);
      map.set(cls, cur);
    }
    return Array.from(map.values())
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [summaries]);

  const chart7d = useMemo(() => {
    const days: { day: string; total: number; dow: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const day = daysAgoISO(i);
      const dow = new Date(day + 'T12:00:00').getDay();
      const total = recentTx
        .filter((t) => (t.transaction_date ?? '').slice(0, 10) === day)
        .reduce((s, t) => s + Number(t.quantity ?? 0), 0);
      days.push({ day, total, dow });
    }
    return days;
  }, [recentTx]);

  const chartMax = Math.max(1, ...chart7d.map((d) => d.total));

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of recentTx) {
      if (!t.category_id) continue;
      map.set(t.category_id, (map.get(t.category_id) ?? 0) + Number(t.quantity ?? 0));
    }
    return categories.map((c) => ({
      ...c,
      total: map.get(c.id) ?? 0,
    }));
  }, [recentTx, categories]);

  const todayTotal = useMemo(() => {
    const t = todayISO();
    return recentTx
      .filter((tx) => (tx.transaction_date ?? '').slice(0, 10) === t)
      .reduce((s, tx) => s + Number(tx.quantity ?? 0), 0);
  }, [recentTx]);

  const totalAllTx = summaries.reduce((s, x) => s + Number(x.total_transactions ?? 0), 0);
  const top1 = ranked[0];
  const topClass = classRanking[0];

  const podiumOrder = [top3[1], top3[0], top3[2]];
  const podiumRankIdx = [1, 0, 2];

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="สถิติธนาคารขยะ"
        description="สถิติและอันดับนักเรียนธนาคารขยะโรงเรียนบ้านคำไผ่ — อัปเดตเรียลไทม์"
      />
      <SiteHeader />

      <div className="max-w-7xl mx-auto w-full bg-background flex-grow flex flex-col">
        {/* ─── Hero (Compact Solid Surface) ─────────────────────────────── */}
        <section className="bg-bank-waste text-bank-waste-foreground py-6 md:py-8">
          <div className="px-4 text-center">
            <span className="inline-block text-xs md:text-sm font-semibold uppercase tracking-wider text-bank-waste-foreground/75 mb-1.5">
              ธนาคารขยะ
            </span>
            <h1 className="text-xl md:text-2xl lg:text-3xl font-bold mb-2">
              <BarChart3 className="inline w-5 h-5 md:w-6 md:h-6 mr-1.5 -mt-1" />
              สถิติและอันดับ
            </h1>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <Link
                to="/waste-bank"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bank-waste-foreground/15 hover:bg-bank-waste-foreground/25 text-bank-waste-foreground text-xs font-medium transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                กลับธนาคารขยะ
              </Link>
              {isLive && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card text-bank-waste-ink border border-bank-waste-border text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-bank-waste animate-pulse" />
                  LIVE
                </span>
              )}
            </div>
          </div>
        </section>

        {/* ─── Grand Total + Category Chips ───────────────────────────── */}
        <section className="px-4 pt-6 pb-4">
          <Card className="border-2 border-bank-waste-border shadow-sm overflow-hidden bg-bank-waste-soft/50">
            <div className="p-5 md:p-6 text-center">
              <p className="text-xs md:text-sm font-semibold text-bank-waste-ink uppercase tracking-wider mb-1">
                🌍 ขยะที่เก็บได้รวม
              </p>
              <p className="text-4xl md:text-5xl font-extrabold text-bank-waste-ink leading-tight tabular-nums">
                {isLoading ? '…' : animTotals.items.toLocaleString('th-TH')}
              </p>
              <p className="text-sm text-muted-foreground mt-1 tabular-nums">
                ชิ้น · จาก {totalAllTx.toLocaleString('th-TH')} ครั้งบันทึก ·{' '}
                {animTotals.students.toLocaleString('th-TH')} คน · {animTotals.points.toLocaleString('th-TH')} แต้ม
              </p>

              {/* Category chips (last 90 days, paginated) */}
              {categoryTotals.length > 0 && (
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {categoryTotals.map((c) => (
                    <div
                      key={c.id}
                      className="px-3 py-1.5 rounded-full bg-card border border-bank-waste-border text-xs md:text-sm font-medium text-foreground shadow-sm flex items-center gap-1.5"
                      title={`${c.name} (90 วันล่าสุด)`}
                    >
                      <span className="text-base leading-none">{c.icon ?? '♻️'}</span>
                      <span className="text-muted-foreground">{c.name}</span>
                      <span className="font-bold text-bank-waste-ink tabular-nums">{c.total.toLocaleString('th-TH')}</span>
                    </div>
                  ))}
                </div>
              )}
              {categoryTotals.length > 0 && (
                <p className="text-[11px] text-muted-foreground mt-2">
                  * แยกตามประเภท คิดจากการบันทึก 90 วันล่าสุด
                </p>
              )}
            </div>
          </Card>
        </section>

        {/* ─── 3-Tab View ──────────────────────────────────────────────── */}
        <section className="px-4 pb-10">
          <Tabs defaultValue="students">
            <TabsList className="w-full max-w-md mx-auto grid grid-cols-3 mb-4">
              <TabsTrigger value="students" className="gap-1.5 text-xs sm:text-sm">
                <Trophy className="w-4 h-4" />
                นักเรียน
              </TabsTrigger>
              <TabsTrigger value="classes" className="gap-1.5 text-xs sm:text-sm">
                <Users className="w-4 h-4" />
                ห้องเรียน
              </TabsTrigger>
              <TabsTrigger value="stats" className="gap-1.5 text-xs sm:text-sm">
                <TrendingUp className="w-4 h-4" />
                สถิติ
              </TabsTrigger>
            </TabsList>

            {/* ── Tab 1: Students ───────────────────────────────────── */}
            <TabsContent value="students" className="mt-0">
              {isLoading ? (
                <SkeletonList />
              ) : ranked.length === 0 ? (
                <EmptyState message="ยังไม่มีนักเรียนที่บันทึกขยะ" />
              ) : (
                <>
                  {/* Podium 2-1-3 */}
                  {top3.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 md:gap-3 mb-4 items-end max-w-2xl mx-auto">
                      {podiumOrder.map((s, pos) => {
                        if (!s) return <div key={pos} />;
                        const idx = podiumRankIdx[pos];
                        const isFirst = idx === 0;
                        const badge = findBadge(Number(s.total_points_earned ?? 0));
                        return (
                          <div
                            key={pos}
                            className={cn(
                              'flex flex-col items-center text-center p-2 sm:p-3 md:p-4 rounded-2xl border-2 min-w-0 transition-all',
                              MEDAL_BG[idx],
                              isFirst ? 'shadow-md pt-3.5 pb-4 md:pt-5 md:pb-6' : 'shadow-sm',
                            )}
                          >
                            <span className={cn('mb-1.5', isFirst ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-3xl')}>
                              {MEDALS[idx]}
                            </span>
                            <PersonAvatar
                              name={s.full_name || '?'}
                              photoUrl={s.student_id ? photoMap.get(s.student_id) : s.photo_url}
                              className={cn(
                                'aspect-square rounded-full border-2 border-card shadow-sm shrink-0',
                                isFirst ? 'w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20' : 'w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14',
                              )}
                            />
                            <p className="font-semibold mt-1.5 leading-tight text-foreground truncate max-w-full text-[11px] sm:text-xs md:text-base">
                              {s.full_name || '—'}
                            </p>
                            {s.class_name && (
                              <Badge variant="outline" className="mt-0.5 bg-card text-foreground border-border text-[9px] py-0 px-1.5">
                                {s.class_name}
                              </Badge>
                            )}
                            <p className={cn('mt-1 font-bold tabular-nums text-[11px] sm:text-sm md:text-base', MEDAL_TEXT[idx])}>
                              {Number(s.total_points_earned ?? 0).toLocaleString('th-TH')} แต้ม
                            </p>
                            {badge && (
                              <p className="text-[10px] text-muted-foreground mt-0.5 hidden sm:block">
                                {badge.icon} {badge.label}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Rest 4–10 */}
                  {rest.length > 0 && (
                    <Card className="shadow-sm overflow-hidden max-w-2xl mx-auto">
                      <div className="divide-y divide-border max-h-[360px] overflow-y-auto">
                        {rest.map((s, i) => {
                          const rank = i + 4;
                          const pts = Number(s.total_points_earned ?? 0);
                          const badge = findBadge(pts);
                          const next = findNextBadge(pts);
                          const pct = (pts / maxPts) * 100;
                          return (
                            <div key={s.student_id ?? i} className="px-3 py-2 hover:bg-muted/40 transition-colors">
                              <div className="flex items-center gap-2.5 sm:gap-3">
                                <span className="w-6 text-center text-sm font-bold flex-shrink-0 text-muted-foreground">
                                  {RANK_ICONS[rank - 1] ?? rank}
                                </span>
                                <PersonAvatar
                                  name={s.full_name || '?'}
                                  size="xs"
                                  photoUrl={s.student_id ? photoMap.get(s.student_id) : s.photo_url}
                                  className="w-7 h-7 aspect-square rounded-full shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-baseline gap-1.5 flex-wrap">
                                    <p className="text-xs font-semibold truncate text-foreground">
                                      {s.full_name || '—'}
                                    </p>
                                    {s.class_name && (
                                      <Badge variant="outline" className="bg-bank-waste-soft text-bank-waste-ink border-bank-waste-border text-[9px] py-0 px-1">
                                        {s.class_name}
                                      </Badge>
                                    )}
                                    {badge && (
                                      <span className={cn('text-[9px] font-medium', badge.color)}>
                                        {badge.icon} {badge.label}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 mt-1">
                                    <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden flex-shrink-0">
                                      <div
                                        className="h-full bg-bank-waste rounded-full transition-all"
                                        style={{ width: `${Math.min(100, pct).toFixed(1)}%` }}
                                      />
                                    </div>
                                    <span className="text-[10px] text-muted-foreground truncate tabular-nums">
                                      {next
                                        ? `ถัดไป: ${next.icon} (${pts}/${next.pts})`
                                        : '🏆 สูงสุดแล้ว!'}
                                    </span>
                                  </div>
                                </div>
                                <div className="text-right flex-shrink-0">
                                  <span className="text-xs font-bold text-bank-waste-ink tabular-nums">
                                    {pts.toLocaleString('th-TH')} แต้ม
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </Card>
                  )}
                </>
              )}
            </TabsContent>

            {/* ── Tab 2: Classes ────────────────────────────────────── */}
            <TabsContent value="classes" className="mt-0 max-w-4xl mx-auto">
              <WasteClassroomLeague />
            </TabsContent>

            {/* ── Tab 3: Stats / 7-day Chart ────────────────────────── */}
            <TabsContent value="stats" className="mt-0 max-w-5xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                {/* Bar chart - 7 cols */}
                <Card className="p-4 shadow-sm md:col-span-7 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                      📅 จำนวนขยะ 7 วันย้อนหลัง (ชิ้น)
                    </p>
                  </div>
                  {isLoading ? (
                    <div className="h-32 rounded-lg bg-muted animate-pulse" />
                  ) : (
                    <div className="flex items-end gap-1.5 md:gap-2 h-36 mt-2">
                      {chart7d.map((d) => {
                        const pct = Math.max(6, (d.total / chartMax) * 100);
                        return (
                          <div
                            key={d.day}
                            className="flex-1 flex flex-col items-center justify-end gap-1 h-full min-w-0"
                          >
                            <span className="text-[10px] font-bold text-bank-waste-ink tabular-nums">
                              {d.total > 0 ? d.total : ''}
                            </span>
                            <div className="w-full flex-1 flex items-end">
                              <div
                                className="w-full bg-bank-waste rounded-t-md transition-all"
                                style={{ height: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-foreground text-center leading-tight">
                              {TH_DOW[d.dow]}
                              <br />
                              <span className="text-[9px] text-muted-foreground tabular-nums">{d.day.slice(5)}</span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>

                {/* Summary rows - 5 cols */}
                <Card className="shadow-sm overflow-hidden md:col-span-5 flex flex-col justify-between">
                  <div className="divide-y divide-border text-xs">
                    <SummaryRow
                      icon="🌍"
                      label="ขยะทั้งหมด"
                      value={`${animTotals.items.toLocaleString('th-TH')} ชิ้น`}
                    />
                    <SummaryRow
                      icon="📅"
                      label="วันนี้"
                      value={`${todayTotal.toLocaleString('th-TH')} ชิ้น`}
                    />
                    <SummaryRow
                      icon="📋"
                      label="จำนวนครั้งบันทึก"
                      value={totalAllTx.toLocaleString('th-TH')}
                    />
                    <SummaryRow
                      icon="👤"
                      label="จำนวนนักเรียน"
                      value={`${animTotals.students.toLocaleString('th-TH')} คน`}
                    />
                    <SummaryRow
                      icon="✨"
                      label="แต้มสะสมรวม"
                      value={`${animTotals.points.toLocaleString('th-TH')} แต้ม`}
                    />
                    <SummaryRow
                      icon="🏆"
                      label="นักเรียนอันดับ 1"
                      value={
                        top1
                          ? `${top1.full_name ?? '—'} (${Number(top1.total_points_earned ?? 0).toLocaleString('th-TH')} แต้ม)`
                          : '—'
                      }
                    />
                    <SummaryRow
                      icon="🏫"
                      label="ห้องอันดับ 1"
                      value={topClass ? `${topClass.name} (${topClass.total.toLocaleString('th-TH')} ชิ้น)` : '—'}
                    />
                  </div>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </section>

        <p className="text-center text-xs text-muted-foreground pb-6">
          {updatedAt
            ? `อัปเดตล่าสุด: ${updatedAt.toLocaleTimeString('th-TH')}`
            : 'กำลังโหลดข้อมูล…'}
        </p>
      </div>

      <Footer />
    </div>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function SkeletonList() {
  return (
    <div className="space-y-2 max-w-3xl mx-auto">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
      ))}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-12 text-muted-foreground">
      <Recycle className="w-12 h-12 mx-auto mb-3 opacity-30" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

function SummaryRow({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2.5 px-3 py-2 hover:bg-muted/20 transition-colors">
      <span className="text-base flex-shrink-0">{icon}</span>
      <div className="flex-1 text-xs text-muted-foreground">{label}</div>
      <div className="text-xs font-semibold text-foreground text-right tabular-nums">{value}</div>
    </div>
  );
}

export default WasteBankStats;
