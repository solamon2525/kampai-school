import { useState, useEffect, useMemo, memo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import SiteHeader from '@/components/SiteHeader';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import {
  Search,
  Package,
  Users,
  Sparkles,
  Recycle,
  ClipboardList,
  Clock,
  Gift,
  BarChart3,
  Presentation,
  Flame,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  wasteSummaryService,
  wasteTransactionsService,
  wastePromotionsService,
  type WasteStudentSummary,
  type WasteTransaction,
  type WastePromotion,
} from '@/services';
import { formatThaiDateFull } from '@/lib/thaiDate';
import { WasteClassroomLeague } from '@/components/admin/waste-bank/WasteClassroomLeague';

// ─── Constants ────────────────────────────────────────────────────────────────

const CLASSES = ['อ.1', 'อ.2', 'อ.3', 'ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'];

const HOW_IT_WORKS = [
  {
    icon: <Recycle className="w-7 h-7 text-bank-waste" />,
    step: '1',
    title: 'คัดแยกขยะ',
    desc: 'นักเรียนเก็บขวดพลาสติก ขวดแก้ว กระป๋อง จากที่บ้านหรือในโรงเรียน',
  },
  {
    icon: <Package className="w-7 h-7 text-bank-waste" />,
    step: '2',
    title: 'นำมาส่งครู',
    desc: 'โชว์ QR นักเรียน → ครูสแกน → นับจำนวนชิ้น → ได้รับแต้มสะสมอัตโนมัติ',
  },
  {
    icon: <Gift className="w-7 h-7 text-bank-waste" />,
    step: '3',
    title: 'แลกรางวัล',
    desc: 'ใช้แต้มสะสมแลกรางวัลจากทางโรงเรียน — ของใช้ ขนม หรือของรางวัลพิเศษ',
  },
];

const MEDALS = ['🥇', '🥈', '🥉'];
const MEDAL_SURFACES = [
  'border-bank-savings-border bg-bank-savings-soft',
  'border-border bg-muted/60',
  'border-bank-waste-border bg-bank-waste-soft',
];
const MEDAL_TEXT = ['text-bank-savings-ink', 'text-foreground', 'text-bank-waste-ink'];

const CATEGORY_BG_CLASSES: Record<string, string> = {
  blue: 'bg-bank-virtue-soft text-bank-virtue-ink',
  emerald: 'bg-bank-waste-soft text-bank-waste-ink',
  teal: 'bg-bank-waste-soft text-bank-waste-ink',
  amber: 'bg-bank-savings-soft text-bank-savings-ink',
  rose: 'bg-destructive/10 text-destructive',
  cyan: 'bg-muted text-foreground',
};
const CATEGORY_DOT_CLASSES: Record<string, string> = {
  blue: 'bg-bank-virtue',
  emerald: 'bg-bank-waste',
  teal: 'bg-bank-waste',
  amber: 'bg-bank-savings',
  rose: 'bg-destructive',
  cyan: 'bg-primary',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(dateStr: string) {
  return formatThaiDateFull(dateStr);
}

// ─── Isolated Animated Stats Section (prevents re-rendering page on each tick) ─

const AnimatedStatsSection = memo(function AnimatedStatsSection({
  summaries,
  isLoading,
}: {
  summaries: WasteStudentSummary[];
  isLoading: boolean;
}) {
  const [displayStats, setDisplayStats] = useState({ students: 0, items: 0, points: 0 });

  useEffect(() => {
    if (summaries.length === 0) return;
    const totalStudents = summaries.length;
    const totalItems = summaries.reduce((a, s) => a + Number(s.total_items ?? 0), 0);
    const totalPoints = summaries.reduce((a, s) => a + Number(s.total_points_earned ?? 0), 0);

    const duration = 900;
    const steps = 30;
    const interval = duration / steps;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      setDisplayStats({
        students: Math.round(totalStudents * progress),
        items: Math.round(totalItems * progress),
        points: Math.round(totalPoints * progress),
      });
      if (step >= steps) clearInterval(timer);
    }, interval);
    return () => clearInterval(timer);
  }, [summaries]);

  return (
    <section className="bg-card border-b border-border shadow-sm">
      <div className="max-w-5xl mx-auto px-4 py-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-bank-waste-soft border border-bank-waste-border">
            <div className="w-11 h-11 rounded-full bg-card border border-bank-waste-border flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5 text-bank-waste" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">นักเรียนที่ร่วมโครงการ</p>
              <p className="text-2xl font-bold text-bank-waste-ink tabular-nums">
                {isLoading ? '...' : displayStats.students.toLocaleString('th-TH')}
                <span className="text-sm font-normal ml-1">คน</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-bank-virtue-soft border border-bank-virtue-border">
            <div className="w-11 h-11 rounded-full bg-card border border-bank-virtue-border flex items-center justify-center flex-shrink-0">
              <Package className="w-5 h-5 text-bank-virtue" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">ขยะรวม</p>
              <p className="text-2xl font-bold text-bank-virtue-ink tabular-nums">
                {isLoading ? '...' : displayStats.items.toLocaleString('th-TH')}
                <span className="text-sm font-normal ml-1">ชิ้น</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-bank-savings-soft border border-bank-savings-border">
            <div className="w-11 h-11 rounded-full bg-card border border-bank-savings-border flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-bank-savings" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">แต้มสะสมรวม</p>
              <p className="text-2xl font-bold text-bank-savings-ink tabular-nums">
                {isLoading ? '...' : displayStats.points.toLocaleString('th-TH')}
                <span className="text-sm font-normal ml-1">แต้ม</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});

// ─── Component ────────────────────────────────────────────────────────────────

const WasteBank = () => {
  const [rankTab, setRankTab] = useState<'points' | 'items' | 'count'>('points');
  const [classTab, setClassTab] = useState('');
  const [searchName, setSearchName] = useState('');
  const [searchClass, setSearchClass] = useState('all');
  const [searchResults, setSearchResults] = useState<WasteStudentSummary[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const overviewQuery = useQuery({
    queryKey: ['waste-bank', 'public-overview'],
    queryFn: async () => {
      const [summaryRes, txRes, promoRes] = await Promise.all([
        wasteSummaryService.getAll(),
        wasteTransactionsService.getRecent(10),
        wastePromotionsService.getActive(),
      ]);
      const allSummaries = (summaryRes.data ?? []) as WasteStudentSummary[];
      const active = allSummaries.filter((s) => Number(s.total_transactions ?? 0) > 0);
      const photoMap = new Map<string, string | null>();
      for (const s of allSummaries) {
        if (s.student_id) photoMap.set(s.student_id, s.photo_url ?? null);
      }
      return {
        summaries: active,
        recentTx: (txRes.data ?? []) as WasteTransaction[],
        activePromos: (promoRes.data ?? []) as WastePromotion[],
        photoMap,
      };
    },
    staleTime: 30_000,
  });

  const summaries = useMemo(() => overviewQuery.data?.summaries ?? [], [overviewQuery.data?.summaries]);
  const recentTx = overviewQuery.data?.recentTx ?? [];
  const activePromos = overviewQuery.data?.activePromos ?? [];
  const photoMap = useMemo(() => overviewQuery.data?.photoMap ?? new Map<string, string | null>(), [overviewQuery.data?.photoMap]);
  const isLoading = overviewQuery.isLoading;

  // Sorted rankings
  const byPoints = useMemo(
    () => [...summaries].sort((a, b) => Number(b.total_points_earned ?? 0) - Number(a.total_points_earned ?? 0)),
    [summaries],
  );
  const byItems = useMemo(
    () => [...summaries].sort((a, b) => Number(b.total_items ?? 0) - Number(a.total_items ?? 0)),
    [summaries],
  );
  const byCount = useMemo(
    () => [...summaries].sort((a, b) => Number(b.total_transactions ?? 0) - Number(a.total_transactions ?? 0)),
    [summaries],
  );

  const ranked = rankTab === 'points' ? byPoints : rankTab === 'items' ? byItems : byCount;
  const top3 = ranked.slice(0, 3);
  const rest = ranked.slice(3, 10);

  // Class filter
  const classes = useMemo(
    () =>
      Array.from(new Set(summaries.map((s) => s.class_name).filter(Boolean))).sort() as string[],
    [summaries],
  );
  useEffect(() => {
    if (classes.length > 0 && !classTab) setClassTab(classes[0]!);
  }, [classes, classTab]);
  const classRanked = useMemo(
    () => byPoints.filter((s) => s.class_name === classTab).slice(0, 5),
    [byPoints, classTab],
  );

  // Search
  const handleSearch = () => {
    setHasSearched(true);
    const filtered = summaries.filter((s) => {
      const matchName =
        !searchName.trim() || (s.full_name || '').includes(searchName.trim());
      const matchClass = searchClass === 'all' || s.class_name === searchClass;
      return matchName && matchClass;
    });
    setSearchResults(
      filtered.sort((a, b) => Number(b.total_points_earned ?? 0) - Number(a.total_points_earned ?? 0)),
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const rankValue = (s: WasteStudentSummary) => {
    if (rankTab === 'points') return `${Number(s.total_points_earned ?? 0).toLocaleString('th-TH')} แต้ม`;
    if (rankTab === 'items') return `${Number(s.total_items ?? 0).toLocaleString('th-TH')} ชิ้น`;
    return `${Number(s.total_transactions ?? 0).toLocaleString('th-TH')} ครั้ง`;
  };

  // Podium order: rank 2 | rank 1 | rank 3
  const podiumOrder = [top3[1], top3[0], top3[2]];
  const podiumRankIdx = [1, 0, 2];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead title="ธนาคารขยะ" description="ระบบธนาคารขยะโรงเรียนบ้านคำไผ่ — สะสมแต้มจากการเก็บขยะ แลกรางวัล" />
      <SiteHeader />
      <div className="max-w-7xl mx-auto w-full bg-background flex-grow flex flex-col">
        {/* Hero — Compact Solid Surface (Rule 14.1 & 14.10) */}
        <section className="bg-bank-waste text-bank-waste-foreground py-6 md:py-8">
          <div className="px-4 text-center">
            <span className="inline-block text-xs md:text-sm font-semibold uppercase tracking-wider text-bank-waste-foreground/75 mb-1.5">
              ธนาคารขยะ
            </span>
            <h1 className="text-xl md:text-2xl lg:text-3xl font-bold mb-1.5">
              <Recycle className="inline w-5 h-5 md:w-6 md:h-6 mr-1.5 -mt-1" />
              ธนาคารขยะโรงเรียนบ้านคำไผ่
            </h1>
            <p className="text-xs md:text-sm text-bank-waste-foreground/85 max-w-2xl mx-auto">
              ส่งเสริมการคัดแยกขยะ สะสมแต้มแลกรางวัล ร่วมสร้างโรงเรียนสีเขียวไปด้วยกัน
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-3">
              <Link
                to="/waste-bank/rewards"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent text-accent-foreground hover:bg-accent/90 text-xs md:text-sm font-semibold transition shadow-sm"
              >
                <Gift className="w-4 h-4" />
                ดูรางวัลที่แลกได้
              </Link>
              <Link
                to="/waste-bank/stats"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-bank-waste-foreground/15 hover:bg-bank-waste-foreground/25 text-bank-waste-foreground text-xs md:text-sm font-medium transition"
              >
                <BarChart3 className="w-4 h-4" />
                ดูสถิติแบบละเอียด
              </Link>
              <Link
                to="/waste-bank/results"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card text-bank-waste-ink hover:bg-card/90 text-xs md:text-sm font-semibold transition"
              >
                <Presentation className="h-4 w-4" />
                ผลการดำเนินงาน
              </Link>
            </div>
          </div>
        </section>

        {/* ─── Active Campaign Banner (Solid soft surface, Rule 14.1) ────── */}
        {activePromos.length > 0 && (
          <section className="bg-bank-savings-soft border-b border-bank-savings-border py-2.5 px-4">
            <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Flame className="w-4 h-4 text-bank-savings flex-shrink-0" />
                <span className="font-bold text-foreground">แคมเปญพิเศษวันนี้:</span>
                {activePromos.map((p) => (
                  <Badge key={p.id} className="bg-bank-savings text-bank-savings-foreground font-bold text-[11px] px-2 py-0.5 border-none">
                    {p.badge_text || p.title}
                  </Badge>
                ))}
                <span className="text-muted-foreground hidden md:inline">
                  — {activePromos[0]?.description}
                </span>
              </div>
              <div className="text-[11px] text-bank-savings-ink font-semibold bg-card border border-bank-savings-border px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-bank-savings" />
                <span>ส่งครบ 20 ชิ้นได้หมุนวงล้อเสี่ยงโชค 🎡</span>
              </div>
            </div>
          </section>
        )}

        {/* ─── Animated Stats ───────────────────────────────────────────── */}
        <AnimatedStatsSection summaries={summaries} isLoading={isLoading} />

        {/* ─── Leaderboards Grid ────────────────────────────────────────── */}
        <section className="max-w-5xl mx-auto w-full px-4 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Hall of Fame (Student Leaderboard) - 7 cols */}
            <div className="lg:col-span-7 space-y-4">
              <div className="text-center lg:text-left mb-2">
                <h2 className="text-xl font-bold text-foreground">🏆 อันดับนักเรียน</h2>
                <p className="text-muted-foreground text-xs mt-0.5">
                  ขยันเก็บขยะ ได้รับการยกย่อง
                </p>
              </div>

              {isLoading ? (
                <div className="space-y-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
                  ))}
                </div>
              ) : summaries.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground bg-card rounded-xl border border-border">
                  <Recycle className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>ยังไม่มีข้อมูล</p>
                </div>
              ) : (
                <Tabs
                  value={rankTab}
                  onValueChange={(v) => setRankTab(v as 'points' | 'items' | 'count')}
                >
                  <TabsList className="w-full max-w-[280px] mx-auto lg:mx-0 mb-4 grid grid-cols-3">
                    <TabsTrigger value="points" className="text-xs">แต้มสะสม</TabsTrigger>
                    <TabsTrigger value="items" className="text-xs">ชิ้น</TabsTrigger>
                    <TabsTrigger value="count" className="text-xs">ครั้ง</TabsTrigger>
                  </TabsList>

                  {(['points', 'items', 'count'] as const).map((tab) => (
                    <TabsContent key={tab} value={tab} className="mt-0">
                      {/* Podium (fits cleanly at 360px without horizontal overflow) */}
                      {top3.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 mb-4 items-end max-w-2xl mx-auto">
                          {podiumOrder.map((student, pos) => {
                            if (!student) return <div key={pos} />;
                            const rankIdx = podiumRankIdx[pos];
                            const isFirst = rankIdx === 0;
                            return (
                              <div
                                key={pos}
                                className={cn(
                                  'flex flex-col items-center text-center p-2 sm:p-3 md:p-4 rounded-2xl border-2 min-w-0 transition-all',
                                  MEDAL_SURFACES[rankIdx],
                                  isFirst ? 'ring-2 ring-bank-savings-border shadow-md pt-3 pb-3.5 md:pt-5 md:pb-5' : 'shadow-sm',
                                )}
                              >
                                <span className={cn('mb-1', isFirst ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-2xl')}>
                                  {MEDALS[rankIdx]}
                                </span>
                                <PersonAvatar
                                  name={student.full_name || '?'}
                                  photoUrl={student.student_id ? photoMap.get(student.student_id) : null}
                                  className={cn(
                                    'aspect-square rounded-full border-2 border-card shadow-sm shrink-0 transform-gpu',
                                    isFirst ? 'w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20' : 'w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14',
                                  )}
                                />
                                <p className="font-semibold mt-1.5 leading-tight text-foreground truncate max-w-full text-[11px] sm:text-xs md:text-base">
                                  {student.full_name || '—'}
                                </p>
                                {student.class_name && (
                                  <Badge variant="outline" className="mt-0.5 bg-card text-foreground border-border text-[9px] py-0 px-1.5">
                                    {student.class_name}
                                  </Badge>
                                )}
                                <p className={cn('mt-1 font-bold tabular-nums text-[11px] sm:text-xs md:text-base', MEDAL_TEXT[rankIdx])}>
                                  {rankValue(student)}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Rank 4–10 */}
                      {rest.length > 0 && (
                        <Card className="shadow-sm overflow-hidden">
                          <div className="divide-y divide-border max-h-[240px] overflow-y-auto">
                            {rest.map((s, i) => (
                              <div
                                key={s.student_id ?? i}
                                className="flex items-center gap-3 px-3 py-2 hover:bg-muted/40 transition-colors"
                              >
                                <span className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground flex-shrink-0 tabular-nums">
                                  {i + 4}
                                </span>
                                <PersonAvatar
                                  name={s.full_name || '?'}
                                  size="xs"
                                  photoUrl={s.student_id ? photoMap.get(s.student_id) : null}
                                  className="w-7 h-7 aspect-square rounded-full shrink-0 transform-gpu"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-medium text-foreground truncate">{s.full_name || '—'}</p>
                                  {s.class_name && (
                                    <p className="text-[10px] text-muted-foreground">{s.class_name}</p>
                                  )}
                                </div>
                                <span className="text-xs font-bold text-bank-waste-ink whitespace-nowrap tabular-nums">
                                  {rankValue(s)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </Card>
                      )}
                    </TabsContent>
                  ))}
                </Tabs>
              )}
            </div>

            {/* Class Rankings - 5 cols */}
            {classes.length > 0 && (
              <div className="lg:col-span-5 space-y-4 bg-bank-waste-soft/60 border border-bank-waste-border rounded-2xl p-4 md:p-5">
                <div className="text-center lg:text-left mb-2">
                  <h2 className="text-lg md:text-xl font-bold text-foreground">🏫 อันดับรายชั้นเรียน</h2>
                  <p className="text-muted-foreground text-xs mt-0.5">
                    ดูผลงานแต่ละระดับชั้นเรียน
                  </p>
                </div>

                <Tabs value={classTab} onValueChange={setClassTab}>
                  <TabsList className="flex flex-wrap justify-center lg:justify-start gap-1 h-auto mb-4 bg-transparent p-0">
                    {classes.map((cls) => (
                      <TabsTrigger
                        key={cls}
                        value={cls}
                        className="data-[state=active]:bg-bank-waste data-[state=active]:text-bank-waste-foreground rounded-full px-2.5 py-1 text-xs border border-bank-waste-border bg-card text-foreground"
                      >
                        {cls}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  {classes.map((cls) => (
                    <TabsContent key={cls} value={cls} className="mt-0">
                      <Card className="shadow-sm overflow-hidden w-full mx-auto">
                        {classRanked.length === 0 ? (
                          <div className="text-center py-8 text-muted-foreground text-xs">
                            ไม่มีข้อมูลสำหรับชั้นนี้
                          </div>
                        ) : (
                          <div className="divide-y divide-border max-h-[300px] overflow-y-auto">
                            {classRanked.map((s, i) => (
                              <div
                                key={s.student_id ?? i}
                                className="flex items-center gap-3 px-3 py-2 hover:bg-muted/40 transition-colors"
                              >
                                <span className="text-sm w-5 text-center flex-shrink-0">
                                  {i < 3 ? MEDALS[i] : `${i + 1}`}
                                </span>
                                <PersonAvatar
                                  name={s.full_name || '?'}
                                  size="xs"
                                  photoUrl={s.student_id ? photoMap.get(s.student_id) : null}
                                  className="w-7 h-7 aspect-square rounded-full shrink-0 transform-gpu"
                                />
                                <p className="flex-1 text-xs font-medium text-foreground truncate">
                                  {s.full_name || '—'}
                                </p>
                                <span className="text-xs font-bold text-bank-waste-ink whitespace-nowrap tabular-nums">
                                  {Number(s.total_points_earned ?? 0).toLocaleString('th-TH')} แต้ม
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </Card>
                    </TabsContent>
                  ))}
                </Tabs>
              </div>
            )}
          </div>
        </section>

        {/* ─── Eco-Classroom League ─────────────────────────────────────── */}
        <section className="max-w-5xl mx-auto w-full px-4 py-6 border-t border-border">
          <WasteClassroomLeague />
        </section>

        {/* ─── Activity & Search Grid ───────────────────────────────────── */}
        <section className="max-w-5xl mx-auto w-full px-4 py-6 border-t border-border">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Recent Activity - 6 cols */}
            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-lg md:text-xl font-bold text-foreground flex items-center gap-2">
                <Clock className="w-4 h-4 text-bank-waste" />
                กิจกรรมล่าสุด
              </h2>

              {isLoading ? (
                <div className="space-y-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
                  ))}
                </div>
              ) : recentTx.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground bg-card rounded-xl border border-border">
                  <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-xs">ยังไม่มีรายการ</p>
                </div>
              ) : (
                <Card className="shadow-sm overflow-hidden">
                  <div className="divide-y divide-border max-h-[320px] overflow-y-auto">
                    {recentTx.map((tx) => {
                      const cat = tx.waste_categories;
                      return (
                        <div
                          key={tx.id}
                          className="flex items-center gap-2.5 px-3 py-2 hover:bg-muted/30 transition-colors"
                        >
                          <div
                            className={cn(
                              'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-base',
                              cat?.color && CATEGORY_BG_CLASSES[cat.color]
                                ? CATEGORY_BG_CLASSES[cat.color]
                                : 'bg-bank-waste-soft text-bank-waste-ink',
                            )}
                          >
                            {cat?.icon ? (
                              <span>{cat.icon}</span>
                            ) : (
                              <span
                                className={cn(
                                  'w-2.5 h-2.5 rounded-full',
                                  cat?.color && CATEGORY_DOT_CLASSES[cat.color]
                                    ? CATEGORY_DOT_CLASSES[cat.color]
                                    : 'bg-bank-waste',
                                )}
                              />
                            )}
                          </div>

                          <PersonAvatar
                            name={tx.student_name}
                            size="xs"
                            photoUrl={
                              tx.students?.photo_url ??
                              (tx.student_id ? photoMap.get(tx.student_id) : null)
                            }
                            className="w-7 h-7 aspect-square rounded-full shrink-0 transform-gpu"
                          />

                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-foreground truncate">{tx.student_name}</p>
                            <div className="flex items-center gap-1 mt-0.5 min-w-0">
                              {tx.student_class && (
                                <Badge variant="outline" className="bg-bank-waste-soft text-bank-waste-ink border-bank-waste-border text-[9px] py-0 px-1 shrink-0">
                                  {tx.student_class}
                                </Badge>
                              )}
                              {cat?.name && (
                                <span className="text-[10px] text-muted-foreground truncate">{cat.name}</span>
                              )}
                            </div>
                          </div>

                          <div className="text-right flex-shrink-0 tabular-nums">
                            <p className="text-xs font-bold text-bank-waste-ink">
                              +{tx.points_earned} แต้ม
                            </p>
                            <p className="text-[9px] text-muted-foreground">
                              {tx.quantity} ชิ้น · {formatDate(tx.transaction_date)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}
            </div>

            {/* Search/Check Points - 6 cols */}
            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-lg md:text-xl font-bold text-foreground flex items-center gap-2">
                <Search className="w-4 h-4 text-bank-waste" />
                ตรวจสอบแต้มสะสม
              </h2>

              <Card className="shadow-sm">
                <CardContent className="p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="flex-1">
                      <Input
                        placeholder="ค้นหาชื่อนักเรียน..."
                        value={searchName}
                        onChange={(e) => setSearchName(e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="text-xs h-9"
                      />
                    </div>
                    <div className="w-full sm:w-32">
                      <Select value={searchClass} onValueChange={setSearchClass}>
                        <SelectTrigger className="text-xs h-9">
                          <SelectValue placeholder="ทุกชั้น" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all" className="text-xs">ทุกชั้น</SelectItem>
                          {CLASSES.map((cls) => (
                            <SelectItem key={cls} value={cls} className="text-xs">
                              {cls}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      onClick={handleSearch}
                      className="bg-bank-waste hover:bg-bank-waste/90 text-bank-waste-foreground gap-1.5 h-9 text-xs"
                    >
                      <Search className="w-3.5 h-3.5" />
                      ค้นหา
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Search Results */}
              {hasSearched && (
                <div className="mt-3">
                  {searchResults.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground bg-card rounded-xl border border-border">
                      <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-30" />
                      <p className="text-xs">ไม่พบข้อมูลนักเรียน</p>
                      <p className="text-[10px] mt-0.5">ลองค้นหาด้วยชื่อหรือชั้นอื่น</p>
                    </div>
                  ) : (
                    <Card className="shadow-sm overflow-hidden">
                      <div className="overflow-x-auto max-h-[240px] overflow-y-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-bank-waste-soft border-b border-bank-waste-border sticky top-0 z-10">
                              <th className="text-left px-3 py-2 font-semibold text-bank-waste-ink">
                                ชื่อนักเรียน
                              </th>
                              <th className="text-left px-3 py-2 font-semibold text-bank-waste-ink">ชั้น</th>
                              <th className="text-right px-3 py-2 font-semibold text-bank-waste-ink">
                                แต้มคงเหลือ
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {searchResults.map((s, idx) => (
                              <tr
                                key={s.student_id ?? idx}
                                className="border-b border-border hover:bg-muted/40 transition-colors"
                              >
                                <td className="px-3 py-2 font-medium text-foreground">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <PersonAvatar
                                      name={s.full_name || '?'}
                                      size="xs"
                                      photoUrl={s.student_id ? photoMap.get(s.student_id) : s.photo_url ?? null}
                                      className="w-6 h-6 aspect-square rounded-full shrink-0 transform-gpu"
                                    />
                                    <span className="truncate">{s.full_name || '—'}</span>
                                  </div>
                                </td>
                                <td className="px-3 py-2">
                                  <Badge variant="outline" className="bg-bank-waste-soft text-bank-waste-ink border-bank-waste-border text-[10px] py-0 px-1.5">
                                    {s.class_name}
                                  </Badge>
                                </td>
                                <td className="px-3 py-2 text-right font-semibold text-bank-waste-ink tabular-nums">
                                  {Number(s.available_points ?? 0).toLocaleString('th-TH')}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          {searchResults.length > 1 && (
                            <tfoot className="sticky bottom-0 bg-bank-waste-soft border-t border-bank-waste-border">
                              <tr className="font-semibold">
                                <td className="px-3 py-2 text-foreground" colSpan={2}>
                                  รวม ({searchResults.length} คน)
                                </td>
                                <td className="px-3 py-2 text-right text-bank-waste-ink tabular-nums">
                                  {searchResults.reduce((a, s) => a + Number(s.available_points ?? 0), 0).toLocaleString('th-TH')}
                                </td>
                              </tr>
                            </tfoot>
                          )}
                        </table>
                      </div>
                    </Card>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ─── Family & Community Eco Missions ──────────────────────────── */}
        <section className="max-w-5xl mx-auto w-full px-4 py-6 border-t border-border">
          <div className="bg-bank-waste-soft rounded-2xl p-5 border border-bank-waste-border shadow-sm">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">🏡</span>
                  <h3 className="font-bold text-base md:text-lg text-foreground">
                    ภารกิจสายใยรัก: ขยะรีไซเคิลจากบ้านสู่โรงเรียน (Home-to-School Quest)
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
                  ชวนคุณพ่อคุณแม่และผู้ปกครองร่วมคัดแยกขวดพลาสติก กล่องนม และลังกระดาษที่บ้าน บรรจุถุงมาส่งที่ธนาคารขยะโรงเรียนทุกเช้าวันจันทร์ สะสมแต้มร่วมกับลูกหลานเพื่อแลกของใช้จำเป็นในครัวเรือน และช่วยดันคะแนนห้องเรียนชิงถ้วยหมุนเวียนประจำเดือน 🏆
                </p>
              </div>
              <Link
                to="/waste-bank/rewards"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-bank-waste text-bank-waste-foreground hover:bg-bank-waste/90 text-xs font-semibold whitespace-nowrap transition shadow-sm"
              >
                <Gift className="w-4 h-4" />
                <span>ดูแคตตาล็อกของรางวัล</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ─── How It Works ─────────────────────────────────────────────── */}
        <section className="bg-muted/40 border-t border-border py-6 px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-xl font-bold text-center text-foreground mb-1">
              วิธีการเข้าร่วมโครงการ
            </h2>
            <p className="text-center text-muted-foreground text-xs mb-4">ง่ายแค่ 3 ขั้นตอน</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {HOW_IT_WORKS.map((item) => (
                <div
                  key={item.step}
                  className="bg-card rounded-xl p-4 shadow-sm border border-border text-center flex flex-col items-center"
                >
                  <div className="w-11 h-11 rounded-full bg-bank-waste-soft border border-bank-waste-border flex items-center justify-center mb-2">
                    {item.icon}
                  </div>
                  <div className="w-5 h-5 rounded-full bg-bank-waste text-bank-waste-foreground text-xs font-bold flex items-center justify-center mb-2">
                    {item.step}
                  </div>
                  <h3 className="text-sm font-semibold text-foreground mb-1">{item.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <Footer />
      </div>
    </div>
  );
};

export default WasteBank;
