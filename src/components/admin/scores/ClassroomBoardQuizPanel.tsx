import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Flame,
  History,
  Medal,
  RefreshCw,
  RotateCcw,
  Target,
  TrendingUp,
  Trophy,
  Users,
  CheckCircle2,
} from 'lucide-react';
import {
  classroomBoardQuizService,
  type ClassroomBoardQuizLeaderboardRow,
} from '@/services/classroom-board-quiz.service';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { TableSkeleton } from '@/components/ui/loading-skeletons';
import { downloadCSV } from '@/lib/export';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const CLASS_OPTIONS = [
  { value: 'ป.1', label: 'ชั้น ป.1' },
  { value: 'ป.2', label: 'ชั้น ป.2' },
  { value: 'ป.3', label: 'ชั้น ป.3' },
  { value: 'ป.4', label: 'ชั้น ป.4' },
  { value: 'ป.5', label: 'ชั้น ป.5' },
  { value: 'ป.6', label: 'ชั้น ป.6' },
  { value: 'all', label: 'ทั้งหมด (ทุกชั้น)' },
] as const;

const SCOPE_OPTIONS = [
  { value: 'all', label: 'รวมทุกสื่อ (คะแนนเก็บรวม)' },
  { value: 'time-p4-media', label: 'คณิต ป.4: เวลาและเส้นเวลา' },
  { value: 'add-sub-p4-media', label: 'คณิต ป.4: การบวก ลบ และโจทย์ปัญหา' },
  { value: 'large-numbers-p4-media', label: 'คณิต ป.4: จำนวนนับมากกว่า 100,000' },
  { value: 'angle-media', label: 'คณิต ป.4: มุมและโพรแทรกเตอร์' },
  { value: 'thai-vocab-meaning-p4-media', label: 'ไทย ป.4: คำศัพท์ ไวพจน์ และความหมาย' },
  { value: 'sentence-composition-p4-media', label: 'ไทย ป.4: การแต่งประโยค 4 ส่วน' },
  { value: 'thai-word-types-media', label: 'ไทย ป.4: ชนิดของคำ' },
] as const;

const MEDIA_LABELS: Record<string, string> = {
  'time-p4-media': 'คณิต ป.4: เวลาและเส้นเวลา',
  'add-sub-p4-media': 'คณิต ป.4: การบวก ลบ และโจทย์ปัญหา',
  'large-numbers-p4-media': 'คณิต ป.4: จำนวนนับมากกว่า 100,000',
  'angle-media': 'คณิต ป.4: มุมและโพรแทรกเตอร์',
  'thai-vocab-meaning-p4-media': 'ไทย ป.4: คำศัพท์ ไวพจน์ และความหมาย',
  'sentence-composition-p4-media': 'ไทย ป.4: การแต่งประโยค 4 ส่วน',
  'thai-word-types-media': 'ไทย ป.4: ชนิดของคำ',
};

function formatSignedScore(score: number): string {
  if (score > 0) return `+${score}`;
  return String(score);
}

function getScoreBadgeClasses(score: number): string {
  if (score > 0) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (score < 0) return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-muted text-muted-foreground border-border';
}

function formatThaiTimestamp(iso: string): string {
  try {
    return format(new Date(iso), 'd MMM yy HH:mm น.', { locale: th });
  } catch {
    return iso;
  }
}

interface PodiumTheme {
  rank: number;
  label: string;
  medalEmoji: string;
  cardClass: string;
  badgeClass: string;
  orderClass: string;
  elevateClass: string;
}

const PODIUM_THEMES: PodiumTheme[] = [
  {
    rank: 1,
    label: 'อันดับ 1',
    medalEmoji: '🥇',
    cardClass: 'bg-amber-50/80 border-amber-300 shadow-sm',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    orderClass: 'order-1 md:order-2',
    elevateClass: 'md:-mt-2',
  },
  {
    rank: 2,
    label: 'อันดับ 2',
    medalEmoji: '🥈',
    cardClass: 'bg-slate-50 border-slate-300',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    orderClass: 'order-2 md:order-1',
    elevateClass: 'md:mt-3',
  },
  {
    rank: 3,
    label: 'อันดับ 3',
    medalEmoji: '🥉',
    cardClass: 'bg-orange-50/70 border-orange-300',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-300',
    orderClass: 'order-3 md:order-3',
    elevateClass: 'md:mt-4',
  },
];

export const ClassroomBoardQuizPanel = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [className, setClassName] = useState<string>('ป.4');
  const [mediaSlug, setMediaSlug] = useState<string>('all');
  const [logsOpen, setLogsOpen] = useState<boolean>(true);

  const selectedClassLabel =
    CLASS_OPTIONS.find((opt) => opt.value === className)?.label ?? className;
  const selectedScopeLabel =
    SCOPE_OPTIONS.find((opt) => opt.value === mediaSlug)?.label ?? mediaSlug;

  const leaderboardQuery = useQuery({
    queryKey: ['classroom-board-quiz', 'leaderboard', className, mediaSlug],
    queryFn: () => classroomBoardQuizService.getLeaderboard(className, mediaSlug),
  });

  const logsQuery = useQuery({
    queryKey: ['classroom-board-quiz', 'logs', className, mediaSlug],
    queryFn: () => classroomBoardQuizService.getRecentLogs(className, mediaSlug, 50),
  });

  const resetMutation = useMutation({
    mutationFn: () => classroomBoardQuizService.resetScores(className, mediaSlug),
    onSuccess: (deletedCount) => {
      queryClient.invalidateQueries({ queryKey: ['classroom-board-quiz'] });
      toast({
        title: 'รีเซ็ตคะแนนเก็บสำเร็จ',
        description: `ล้างข้อมูลคะแนนตอบหน้าชั้นแล้ว (${selectedClassLabel} · ${selectedScopeLabel}${deletedCount > 0 ? ` · ${deletedCount} รายการ` : ''})`,
      });
    },
    onError: (err: Error) => {
      toast({
        variant: 'destructive',
        title: 'ไม่สามารถรีเซ็ตคะแนนได้',
        description: err.message || 'กรุณาตรวจสอบสิทธิ์ครูผู้สอนและลองใหม่อีกครั้ง',
      });
    },
  });

  const leaderboard = leaderboardQuery.data ?? [];
  const logs = logsQuery.data ?? [];

  const kpi = useMemo(() => {
    const studentCount = leaderboard.length;
    const activeStudents = leaderboard.filter((r) => r.questions_answered > 0).length;
    const totalAnswered = leaderboard.reduce((sum, r) => sum + r.questions_answered, 0);
    const totalCorrect = leaderboard.reduce((sum, r) => sum + r.correct_count, 0);
    const totalWrong = leaderboard.reduce((sum, r) => sum + r.wrong_count, 0);
    const avgAccuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    const topStudent: ClassroomBoardQuizLeaderboardRow | null =
      leaderboard.length > 0 && activeStudents > 0 ? leaderboard[0] : null;

    return {
      studentCount,
      activeStudents,
      totalAnswered,
      totalCorrect,
      totalWrong,
      avgAccuracy,
      topStudent,
    };
  }, [leaderboard]);

  const podiumRows = useMemo(() => leaderboard.slice(0, 3), [leaderboard]);

  const handleExportCSV = () => {
    if (leaderboard.length === 0) {
      toast({
        title: 'ไม่มีข้อมูลสำหรับส่งออก',
        description: 'ไม่พบรายชื่อนักเรียนในเงื่อนไขที่เลือก',
      });
      return;
    }

    const headers = [
      'อันดับ',
      'รหัสนักเรียน',
      'ชื่อ-สกุล',
      'ชั้นเรียน',
      'เลขที่',
      'คะแนนสุทธิ',
      'ตอบถูก (+1)',
      'ตอบผิด (-1)',
      'ข้อที่ตอบรวม',
      'ความแม่นยำ (%)',
      'สตรีคปัจจุบัน',
      'สตรีคสูงสุด',
    ];

    const rows = leaderboard.map((row, idx) => [
      idx + 1,
      row.student_code ?? '',
      row.name,
      row.class_name,
      row.class_number ?? '',
      formatSignedScore(row.total_points),
      row.correct_count,
      row.wrong_count,
      row.questions_answered,
      `${row.accuracy_pct}%`,
      row.current_streak,
      row.best_streak,
    ]);

    const dateTag = format(new Date(), 'yyyyMMdd-HHmm');
    const filename = `classroom-board-quiz-${className}-${mediaSlug}-${dateTag}.csv`;
    downloadCSV(filename, headers, rows);

    toast({
      title: 'ส่งออกไฟล์ CSV เรียบร้อย',
      description: `ดาวน์โหลด ${leaderboard.length} รายชื่อ (${selectedClassLabel} · ${selectedScopeLabel})`,
    });
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['classroom-board-quiz'] });
  };

  const isLoading = leaderboardQuery.isLoading;

  return (
    <div className="space-y-5">
      {/* 1. Filter & Action Header */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700 border border-amber-200">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold text-foreground">
                    คะแนนเก็บตอบคำถามหน้าชั้นเรียน
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm text-muted-foreground">
                    ตารางอันดับและคะแนนสะสมรายบุคคล (+1 ถูก / -1 ผิด) จากสื่อการสอนแบบลากรูปหน้ากระดาน
                  </CardDescription>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={className} onValueChange={setClassName}>
                <SelectTrigger className="w-[140px] bg-background border-border" aria-label="เลือกชั้นเรียน">
                  <SelectValue placeholder="เลือกชั้นเรียน" />
                </SelectTrigger>
                <SelectContent>
                  {CLASS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={mediaSlug} onValueChange={setMediaSlug}>
                <SelectTrigger className="w-[195px] bg-background border-border" aria-label="เลือกสื่อการสอน">
                  <SelectValue placeholder="เลือกสื่อการสอน" />
                </SelectTrigger>
                <SelectContent>
                  {SCOPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleRefresh}
                disabled={leaderboardQuery.isFetching || logsQuery.isFetching}
                title="รีเฟรชข้อมูล"
                aria-label="รีเฟรชข้อมูล"
              >
                <RefreshCw
                  className={cn(
                    'h-4 w-4',
                    (leaderboardQuery.isFetching || logsQuery.isFetching) && 'animate-spin',
                  )}
                />
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleExportCSV}
                disabled={isLoading || leaderboard.length === 0}
                className="gap-1.5"
              >
                <Download className="h-4 w-4" />
                ส่งออก CSV
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={resetMutation.isPending || kpi.totalAnswered === 0}
                    className="gap-1.5 border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                  >
                    <RotateCcw className="h-4 w-4" />
                    รีเซ็ตคะแนนเก็บ
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-card border-border">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-foreground">
                      ยืนยันการรีเซ็ตคะแนนเก็บตอบหน้าชั้น?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-muted-foreground space-y-1">
                      <span className="block">
                        ระบบจะล้างคะแนนสะสมและประวัติการตอบทั้งหมดของ{' '}
                        <strong className="text-foreground">{selectedClassLabel}</strong> (ขอบเขต:{' '}
                        <strong className="text-foreground">{selectedScopeLabel}</strong>)
                      </span>
                      <span className="block text-rose-700 font-medium">
                        การดำเนินการนี้ไม่สามารถย้อนกลับได้ (ไม่กระทบคะแนน ปพ.5 หรือคะแนนความประพฤติ)
                      </span>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => resetMutation.mutate()}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {resetMutation.isPending ? 'กำลังรีเซ็ต...' : 'ยืนยันรีเซ็ตคะแนน'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* 2. 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">จำนวนนักเรียน</span>
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">{kpi.studentCount}</span>
              <span className="text-xs text-muted-foreground">คน</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              ร่วมตอบแล้ว {kpi.activeStudents} คน
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">ข้อที่ตอบรวม</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">{kpi.totalAnswered}</span>
              <span className="text-xs text-muted-foreground">ครั้ง</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              <span className="font-medium text-emerald-700">ถูก {kpi.totalCorrect}</span>
              {' · '}
              <span className="font-medium text-rose-700">ผิด {kpi.totalWrong}</span>
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">ความแม่นยำเฉลี่ย</span>
              <Target className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-2xl font-bold text-foreground">{kpi.avgAccuracy}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${Math.min(100, Math.max(0, kpi.avgAccuracy))}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">คะแนนสูงสุด</span>
              <TrendingUp className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={cn(
                  'text-2xl font-bold',
                  kpi.topStudent
                    ? kpi.topStudent.total_points > 0
                      ? 'text-emerald-700'
                      : kpi.topStudent.total_points < 0
                        ? 'text-rose-700'
                        : 'text-foreground'
                    : 'text-muted-foreground',
                )}
              >
                {kpi.topStudent ? formatSignedScore(kpi.topStudent.total_points) : '—'}
              </span>
              {kpi.topStudent ? (
                <span className="text-xs text-muted-foreground">คะแนน</span>
              ) : null}
            </div>
            {kpi.topStudent ? (
              <div className="mt-1.5 flex items-center gap-1.5 min-w-0">
                <PersonAvatar
                  name={kpi.topStudent.name}
                  photoUrl={kpi.topStudent.photo_url}
                  size="xs"
                />
                <span className="truncate text-xs text-muted-foreground">
                  {kpi.topStudent.name}
                </span>
              </div>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground">ยังไม่มีคะแนนบันทึก</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 3. Top 3 Podium Showcase */}
      {!isLoading && podiumRows.length > 0 && kpi.totalAnswered > 0 ? (
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Medal className="h-5 w-5 text-amber-600" />
                <CardTitle className="text-base font-bold text-foreground">
                  อันดับยอดเยี่ยม Top 3
                </CardTitle>
              </div>
              <Badge variant="outline" className="text-xs text-muted-foreground border-border">
                {selectedClassLabel} · {selectedScopeLabel}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-end">
              {podiumRows.map((row, idx) => {
                const theme = PODIUM_THEMES[idx] ?? PODIUM_THEMES[2];
                return (
                  <div
                    key={row.student_id}
                    className={cn(
                      'rounded-xl border p-4 transition-shadow hover:shadow-md',
                      theme.cardClass,
                      theme.orderClass,
                      theme.elevateClass,
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <Badge
                        variant="outline"
                        className={cn('font-semibold text-xs', theme.badgeClass)}
                      >
                        <span className="mr-1">{theme.medalEmoji}</span>
                        {theme.label}
                      </Badge>
                      {row.best_streak > 0 ? (
                        <Badge
                          variant="outline"
                          className="bg-amber-100/80 text-amber-800 border-amber-200 text-xs gap-1"
                        >
                          <Flame className="h-3 w-3 text-amber-600" />
                          สูงสุด {row.best_streak}
                        </Badge>
                      ) : null}
                    </div>

                    <div className="flex flex-col items-center text-center">
                      <PersonAvatar
                        name={row.name}
                        photoUrl={row.photo_url}
                        size="lg"
                        className="ring-2 ring-background shadow-sm"
                      />
                      <h3 className="mt-2.5 text-sm font-bold text-foreground line-clamp-1">
                        {row.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {row.class_name}
                        {row.class_number != null ? ` · เลขที่ ${row.class_number}` : ''}
                      </p>

                      <div className="mt-3 flex items-center justify-center gap-2">
                        <Badge
                          variant="outline"
                          className={cn(
                            'px-3 py-1 text-base font-extrabold tabular-nums',
                            getScoreBadgeClasses(row.total_points),
                          )}
                        >
                          {formatSignedScore(row.total_points)} คะแนน
                        </Badge>
                      </div>

                      <div className="mt-3 flex w-full items-center justify-center gap-3 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
                        <span>
                          แม่นยำ <strong className="text-foreground">{row.accuracy_pct}%</strong>
                        </span>
                        <span>·</span>
                        <span className="text-emerald-700 font-medium">+{row.correct_count}</span>
                        <span>/</span>
                        <span className="text-rose-700 font-medium">-{row.wrong_count}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* 4. Full Cumulative Scoreboard Table */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-bold text-foreground">
                ตารางคะแนนสะสมทั้งหมด
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                เรียงตามคะแนนสุทธิ ความแม่นยำ และจำนวนข้อที่ตอบถูก
              </CardDescription>
            </div>
            <Badge variant="secondary" className="w-fit text-xs">
              {leaderboard.length} คน
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {leaderboardQuery.isError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              ไม่สามารถโหลดข้อมูลตารางคะแนนได้ กรุณาลองรีเฟรชใหม่อีกครั้ง
            </div>
          ) : isLoading ? (
            <TableSkeleton rows={6} cols={6} />
          ) : leaderboard.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 p-8 text-center">
              <Users className="mx-auto h-8 w-8 text-muted-foreground/60" />
              <p className="mt-2 text-sm font-medium text-foreground">
                ไม่พบรายชื่อนักเรียนในชั้นที่เลือก
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                ลองเปลี่ยนตัวกรองชั้นเรียนหรือสื่อการสอนด้านบน
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="w-16 text-center font-semibold text-foreground">
                      อันดับ
                    </TableHead>
                    <TableHead className="min-w-[200px] font-semibold text-foreground">
                      นักเรียน
                    </TableHead>
                    <TableHead className="min-w-[160px] font-semibold text-foreground">
                      ความแม่นยำ (ถูก / ผิด)
                    </TableHead>
                    <TableHead className="w-20 text-center font-semibold text-emerald-700">
                      ถูก (+1)
                    </TableHead>
                    <TableHead className="w-20 text-center font-semibold text-rose-700">
                      ผิด (-1)
                    </TableHead>
                    <TableHead className="w-28 text-center font-semibold text-foreground">
                      สตรีค
                    </TableHead>
                    <TableHead className="w-28 text-right font-semibold text-foreground">
                      คะแนนสุทธิ
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaderboard.map((row, idx) => {
                    const rank = idx + 1;
                    const medal =
                      rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null;
                    return (
                      <TableRow
                        key={row.student_id}
                        className={cn(
                          rank <= 3 && row.questions_answered > 0 && 'bg-amber-50/30',
                        )}
                      >
                        <TableCell className="text-center font-semibold tabular-nums">
                          {medal && row.questions_answered > 0 ? (
                            <span className="text-base" aria-label={`อันดับ ${rank}`}>
                              {medal}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">{rank}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <PersonAvatar
                              name={row.name}
                              photoUrl={row.photo_url}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="truncate font-medium text-foreground">
                                {row.name}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {row.class_name}
                                {row.class_number != null ? ` · เลขที่ ${row.class_number}` : ''}
                                {row.student_code ? ` · ${row.student_code}` : ''}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-foreground tabular-nums">
                                {row.accuracy_pct}%
                              </span>
                              <span className="text-muted-foreground tabular-nums">
                                {row.correct_count} / {row.questions_answered} ข้อ
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className={cn(
                                  'h-full rounded-full transition-all',
                                  row.questions_answered === 0
                                    ? 'bg-muted-foreground/30'
                                    : row.accuracy_pct >= 75
                                      ? 'bg-emerald-500'
                                      : row.accuracy_pct >= 50
                                        ? 'bg-amber-500'
                                        : 'bg-rose-500',
                                )}
                                style={{
                                  width: `${Math.min(100, Math.max(0, row.accuracy_pct))}%`,
                                }}
                              />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                          <span className="font-semibold text-emerald-700">
                            {row.correct_count}
                          </span>
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                          <span className="font-semibold text-rose-700">
                            {row.wrong_count}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          {row.best_streak > 0 || row.current_streak > 0 ? (
                            <div className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-medium text-amber-800 tabular-nums">
                              <Flame className="h-3 w-3 text-amber-600" />
                              <span>{row.current_streak}</span>
                              <span className="text-amber-600/80">/ สูงสุด {row.best_streak}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge
                            variant="outline"
                            className={cn(
                              'min-w-[3.25rem] justify-center font-bold tabular-nums',
                              getScoreBadgeClasses(row.total_points),
                            )}
                          >
                            {formatSignedScore(row.total_points)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 5. Recent Answer Logs (Collapsible) */}
      <Collapsible open={logsOpen} onOpenChange={setLogsOpen}>
        <Card className="border-border bg-card">
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer select-none pb-3 hover:bg-muted/30 transition-colors rounded-t-lg">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base font-bold text-foreground">
                    ประวัติการตอบล่าสุด
                  </CardTitle>
                  <Badge variant="secondary" className="text-xs">
                    {logs.length} รายการล่าสุด
                  </Badge>
                </div>
                <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0">
                  {logsOpen ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </CardHeader>
          </CollapsibleTrigger>

          <CollapsibleContent>
            <CardContent className="pt-0">
              {logsQuery.isLoading ? (
                <TableSkeleton rows={4} cols={5} />
              ) : logs.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
                  ยังไม่มีประวัติการตอบคำถามหน้าชั้นในช่วงที่เลือก
                </div>
              ) : (
                <div className="divide-y divide-border rounded-lg border border-border">
                  {logs.map((log) => {
                    const student = log.students;
                    const mediaTitle = MEDIA_LABELS[log.media_slug] ?? log.media_slug;
                    return (
                      <div
                        key={log.id}
                        className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/20 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PersonAvatar
                            name={student.name}
                            photoUrl={student.photo_url}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-medium text-sm text-foreground truncate">
                                {student.name}
                              </span>
                              <Badge
                                variant="outline"
                                className="text-[11px] font-normal text-muted-foreground border-border"
                              >
                                {student.class}
                                {student.class_number != null
                                  ? ` เลขที่ ${student.class_number}`
                                  : ''}
                              </Badge>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                              <span>{mediaTitle}</span>
                              {log.chosen_label ? (
                                <>
                                  <span>·</span>
                                  <span className="text-foreground">
                                    เลือก: {log.chosen_label}
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-10 sm:pl-0">
                          <Badge
                            variant="outline"
                            className={cn(
                              'font-bold tabular-nums',
                              log.points_delta > 0
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200',
                            )}
                          >
                            {formatSignedScore(log.points_delta)}
                          </Badge>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            รวม{' '}
                            <strong
                              className={cn(
                                log.points_after > 0
                                  ? 'text-emerald-700'
                                  : log.points_after < 0
                                    ? 'text-rose-700'
                                    : 'text-foreground',
                              )}
                            >
                              {formatSignedScore(log.points_after)}
                            </strong>
                          </span>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {formatThaiTimestamp(log.created_at)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
};
