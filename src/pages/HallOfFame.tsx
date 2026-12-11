import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { Trophy, Award, Sparkles, GraduationCap, Calendar, ChevronRight } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { conductService, termService, type ConductRecord, calculateHeroLevel } from '@/services';
import { VIRTUE_PILLAR_META } from '@/lib/conductHelpers';
import { cn } from '@/lib/utils';

const CLASS_ORDER = [
  'อ.1', 'อ.2', 'อ.3',
  'ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6',
  'ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6',
];

type LeaderRow = {
  studentId: string;
  name: string;
  class: string;
  photoUrl: string | null;
  total: number;
  count: number;
  available: number;
};

const medalColor = (rank: number) => {
  if (rank === 0) return 'bg-bank-virtue text-bank-virtue-foreground';
  if (rank === 1) return 'bg-foreground/75 text-background';
  if (rank === 2) return 'bg-amber-600 text-primary-foreground';
  return 'bg-muted text-muted-foreground';
};

const HallOfFame = () => {
  const currentYear = String(new Date().getFullYear() + 543);
  const { data: activeTerm, isPending: isTermPending } = useQuery({
    queryKey: ['active-term'],
    queryFn: async () => {
      try {
        return await termService.getActive();
      } catch {
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
  });

  const [semester, setSemester] = useState<string>(() => (!isTermPending ? (activeTerm?.sem || '2') : ''));
  const [year, setYear] = useState<string>(() => (!isTermPending ? (activeTerm?.year || currentYear) : currentYear));
  const hasEditedSemesterRef = useRef(false);
  const hasEditedYearRef = useRef(false);

  useEffect(() => {
    if (isTermPending) return;
    if (!hasEditedSemesterRef.current) {
      setSemester(activeTerm?.sem || '2');
    }
    if (!hasEditedYearRef.current) {
      setYear(activeTerm?.year || currentYear);
    }
  }, [activeTerm, isTermPending, currentYear]);

  const isTermReady = !isTermPending && Boolean(semester);

  // 1. ดึงอันดับฮีโร่ตามคะแนนสะสมเกียรติยศผ่าน RPC (การแลกรางวัลไม่ลดอันดับ)
  const { data: topHeroes = [], isLoading: isHeroesLoading } = useQuery({
    queryKey: ['hall-of-fame-heroes', semester, year],
    enabled: isTermReady,
    queryFn: async () => {
      const { data, error } = await conductService.getTop10Heroes(
        100,
        year,
        semester === 'all' ? undefined : semester
      );
      if (error) throw error;
      return (data || []).map((r) => ({
        studentId: r.student_id,
        name: r.name,
        class: r.class,
        photoUrl: r.photo_url ?? null,
        total: Number(r.total_xp),
        count: Number(r.deeds_count),
        available: Number(r.available_points ?? r.total_xp),
      }));
    },
  });

  // 2. ดึงประวัติทำดีล่าสุดสำหรับแท็บฟีดกิจกรรม
  const { data: records = [], isLoading: isFeedLoading } = useQuery({
    queryKey: ['hall-of-fame-feed', semester, year],
    enabled: isTermReady,
    queryFn: async () => {
      const { data, error } = await conductService.getPublicPositive(
        semester === 'all' ? undefined : semester,
        year,
      );
      if (error) throw error;
      return (data || []) as ConductRecord[];
    },
  });

  const isLoading = !isTermReady || isHeroesLoading || isFeedLoading;
  const overall = topHeroes;

  // จัดกลุ่มแยกรายชั้น
  const byClass = useMemo(() => {
    const map = new Map<string, LeaderRow[]>();
    for (const row of overall) {
      const arr = map.get(row.class) ?? [];
      arr.push(row);
      map.set(row.class, arr);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      const ai = CLASS_ORDER.indexOf(a);
      const bi = CLASS_ORDER.indexOf(b);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
  }, [overall]);

  const recentFeed = useMemo(() => records.slice(0, 20), [records]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead title="ธนาคารความดี - หอเกียรติยศคนดีคำไผ่" description="เชิดชูนักเรียนที่ทำความดี — ธนาคารความดี อันดับ และประวัติ" />
      <SiteHeader />

      {/* Hero band — Light-only compact directory pattern (Rule 14.10 & 14.11) */}
      <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col">
      <section className="bg-bank-virtue-soft border-b border-bank-virtue-border">
        <div className="px-4 py-5 md:py-7 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-bank-virtue text-bank-virtue-foreground mb-3">
            <Trophy className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-bank-virtue-ink mb-1.5">หอเกียรติยศคนดีคำไผ่</h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl mx-auto">
            เชิดชูนักเรียนที่ทำความดีในระบบธนาคารความดี — แตะชื่อนักเรียนเพื่อเปิดดูโปรไฟล์คุณธรรม 5 มิติ
          </p>
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card text-bank-virtue-ink border border-bank-virtue-border text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-bank-virtue shrink-0" />
            <span>อันดับคิดจากคะแนนสะสมเกียรติยศ — การแลกของรางวัล/คูปองจะไม่ลดอันดับ</span>
          </div>
        </div>
      </section>

      <main className="flex-1 w-full px-4 py-4 md:py-6">
        {/* Filter bar */}
        <Card className="mb-4">
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> ภาคเรียน
                </Label>
                <Select
                  value={semester || undefined}
                  onValueChange={(value) => {
                    hasEditedSemesterRef.current = true;
                    setSemester(value);
                  }}
                >
                  <SelectTrigger className="w-44"><SelectValue placeholder="ภาคเรียน" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">ทุกภาคเรียนในปีนี้</SelectItem>
                    <SelectItem value="1">ภาคเรียน 1</SelectItem>
                    <SelectItem value="2">ภาคเรียน 2</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">ปีการศึกษา (พ.ศ.)</Label>
                <Input
                  className="w-28"
                  value={year}
                  onChange={(e) => {
                    hasEditedYearRef.current = true;
                    setYear(e.target.value);
                  }}
                  placeholder={currentYear}
                />
              </div>
              <div className="ml-auto text-sm text-muted-foreground">
                {isLoading ? 'กำลังโหลด...' : `รวม ${overall.length} คน · ${records.length} เหตุการณ์`}
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="overall" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="overall" className="gap-1.5">
              <Trophy className="w-4 h-4" /> อันดับรวม
            </TabsTrigger>
            <TabsTrigger value="by-class" className="gap-1.5">
              <GraduationCap className="w-4 h-4" /> แยกรายชั้น
            </TabsTrigger>
            <TabsTrigger value="recent" className="gap-1.5">
              <Sparkles className="w-4 h-4" /> ความดีล่าสุด
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: อันดับรวม */}
          <TabsContent value="overall" className="mt-4 space-y-3">
            {overall.length === 0 ? (
              <Card><CardContent className="py-12 text-center text-muted-foreground">ยังไม่มีข้อมูล</CardContent></Card>
            ) : (
              <>
                {/* Top 3 podium */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  {overall.slice(0, 3).map((row, idx) => (
                    <Link
                      key={row.studentId}
                      to={`/virtue-bank/${row.studentId}`}
                      className="block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bank-virtue rounded-xl"
                    >
                      <Card
                        className={cn(
                          'border-2 h-full transition-shadow group-hover:shadow-md bg-card',
                          idx === 0 && 'border-bank-virtue bg-bank-virtue-soft/50',
                          idx === 1 && 'border-border bg-muted/40',
                          idx === 2 && 'border-amber-500/70 bg-amber-50/50',
                        )}
                      >
                        <CardContent className="pt-6 text-center">
                          <div className={cn('inline-flex items-center justify-center w-9 h-9 rounded-full mb-3 text-base font-bold tabular-nums', medalColor(idx))}>
                            {idx + 1}
                          </div>
                          <PersonAvatar name={row.name} photoUrl={row.photoUrl} size="lg" className="w-20 h-20 mx-auto mb-3 ring-2 ring-offset-2 ring-offset-background ring-bank-virtue/30 text-lg" />
                          <p className="font-bold text-lg leading-tight text-foreground group-hover:text-bank-virtue transition-colors">{row.name}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{row.class}</p>
                          <p className="text-xs font-bold text-bank-virtue-ink mt-1">
                            {calculateHeroLevel(row.total).title}
                          </p>
                          <div className="mt-3 flex flex-col items-center gap-1.5">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bank-virtue-soft text-bank-virtue-ink border border-bank-virtue-border font-bold text-xs sm:text-sm tabular-nums">
                              <Sparkles className="w-3.5 h-3.5 text-bank-virtue" />
                              <span>เกียรติยศ {row.total}</span>
                              <span className="text-xs text-muted-foreground font-normal">({row.count} ครั้ง)</span>
                            </div>
                            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-semibold tabular-nums">
                              <span>🎁 พร้อมแลก {row.available}</span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>

                {/* Rest of top 10 */}
                {overall.length > 3 && (
                  <Card className="bg-card border-border">
                    <CardContent className="pt-4 space-y-2">
                      {overall.slice(3, 10).map((row, i) => {
                        const rank = i + 3;
                        return (
                          <Link
                            key={row.studentId}
                            to={`/virtue-bank/${row.studentId}`}
                            className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors group"
                          >
                            <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-semibold flex-shrink-0 tabular-nums">
                              {rank + 1}
                            </div>
                            <PersonAvatar name={row.name} photoUrl={row.photoUrl} size="md" className="w-10 h-10 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-foreground truncate group-hover:text-bank-virtue transition-colors">{row.name}</p>
                              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                <span className="text-xs text-muted-foreground">{row.class}</span>
                                <Badge variant="outline" className="text-xs py-0 px-2 text-bank-virtue-ink border-bank-virtue-border bg-bank-virtue-soft">
                                  {calculateHeroLevel(row.total).title}
                                </Badge>
                              </div>
                            </div>
                            <div className="text-right flex-shrink-0 tabular-nums">
                              <p className="font-bold text-bank-virtue-ink flex items-center justify-end gap-1 text-xs sm:text-sm">
                                <Sparkles className="w-3 h-3 text-bank-virtue inline" />
                                เกียรติยศ {row.total}
                              </p>
                              <p className="text-xs text-primary font-semibold">
                                พร้อมแลก {row.available} <span className="text-muted-foreground font-normal">({row.count} ครั้ง)</span>
                              </p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 hidden sm:block group-hover:translate-x-0.5 transition-transform" />
                          </Link>
                        );
                      })}
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </TabsContent>

          {/* Tab 2: แยกรายชั้น */}
          <TabsContent value="by-class" className="mt-4">
            {byClass.length === 0 ? (
              <Card><CardContent className="py-12 text-center text-muted-foreground">ยังไม่มีข้อมูล</CardContent></Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {byClass.map(([cls, rows]) => (
                  <Card key={cls}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-primary" />
                        {cls}
                        <Badge variant="outline" className="ml-auto">{rows.length} คน</Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {rows.slice(0, 3).map((row, idx) => (
                        <Link
                          key={row.studentId}
                          to={`/virtue-bank/${row.studentId}`}
                          className="flex items-center gap-2 p-1.5 -mx-1.5 rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className={cn('w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 tabular-nums', medalColor(idx))}>
                            {idx + 1}
                          </div>
                          <PersonAvatar name={row.name} photoUrl={row.photoUrl} size="sm" className="w-8 h-8 flex-shrink-0" />
                          <p className="flex-1 min-w-0 text-sm font-medium text-foreground truncate">{row.name}</p>
                          <div className="text-right flex-shrink-0 text-xs tabular-nums">
                            <span className="font-bold text-bank-virtue-ink">+{row.total} เกียรติยศ</span>
                            <span className="block text-xs text-primary font-medium">พร้อมแลก {row.available}</span>
                          </div>
                        </Link>
                      ))}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Tab 3: Feed ล่าสุด */}
          <TabsContent value="recent" className="mt-4">
            {recentFeed.length === 0 ? (
              <Card><CardContent className="py-12 text-center text-muted-foreground">ยังไม่มีข้อมูล</CardContent></Card>
            ) : (
              <div className="space-y-2">
                {recentFeed.map((r) => {
                  const pillar = VIRTUE_PILLAR_META[conductService.mapCategoryToVirtue(r.category)];
                  return (
                  <Card key={r.id} className="bg-card border-border">
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-start gap-3">
                        <PersonAvatar name={r.students?.name ?? ''} photoUrl={r.students?.photo_url} size="md" className="w-10 h-10 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link
                              to={`/virtue-bank/${r.student_id}`}
                              className="font-semibold text-foreground hover:text-bank-virtue transition-colors"
                            >
                              {r.students?.name ?? '—'}
                            </Link>
                            <Badge variant="outline" className="text-xs">{r.students?.class ?? '—'}</Badge>
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-xs font-semibold',
                                pillar?.badgeClass || 'bg-secondary text-secondary-foreground',
                              )}
                            >
                              {pillar?.label || r.category}
                            </Badge>
                            <span className="ml-auto text-sm font-bold text-primary tabular-nums">+{r.score}</span>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">{r.reason}</p>
                          <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-2 flex-wrap">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(r.created_at), 'd MMM yyyy', { locale: th })}
                            {r.recorded_by && <span>· บันทึกโดย {r.recorded_by}</span>}
                          </p>
                        </div>
                        <Award className="w-5 h-5 text-bank-virtue flex-shrink-0" />
                      </div>
                    </CardContent>
                  </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
      </div>

      <Footer />
    </div>
  );
};

export default HallOfFame;
