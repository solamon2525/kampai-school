import { RolePortalLayout } from '@/components/portal/RolePortalLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { attendanceService, scoresService } from '@/services';
import type { ScoreRecord } from '@/services/scores.service';
import { useLinkedRecord } from '@/hooks/useLinkedRecord';
import { useActiveChild } from '@/hooks/useActiveChild';
import { ChildSwitcher } from '@/components/parent/ChildSwitcher';
import { PARENT_MENU } from './ParentDashboard';
import { ClipboardCheck, PenLine, Star, Recycle, Wallet, Trophy, RefreshCw } from 'lucide-react';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { Button } from '@/components/ui/button';
import { ListSkeleton } from '@/components/ui/loading-skeletons';
import { EmptyState } from '@/components/ui/empty-state';
import { NoDataIllustration } from '@/components/ui/empty-illustrations';
import { WasteBankParentView } from '@/components/parent/WasteBankParentView';
import { SavingsBankParentView } from '@/components/parent/SavingsBankParentView';
import { KampaiHeroDashboard } from '@/components/admin/conduct/KampaiHeroDashboard';

interface Props {
  view: 'attendance' | 'scores' | 'conduct' | 'waste-bank' | 'savings-bank';
}

type AttendanceRow = {
  attendance_date: string;
  status: string;
};

const VIEW_META = {
  attendance: {
    title: 'การมาเรียน',
    icon: ClipboardCheck,
  },
  scores: {
    title: 'ผลการเรียน',
    icon: PenLine,
  },
  conduct: {
    title: 'ธนาคารความดี',
    icon: Star,
  },
  'waste-bank': {
    title: 'ธนาคารขยะ',
    icon: Recycle,
  },
  'savings-bank': {
    title: 'ธนาคารพอเพียง',
    icon: Wallet,
  },
} as const;

export default function ParentChildView({ view }: Props) {
  const { activeChild, children: kids } = useActiveChild();
  const { data: link } = useLinkedRecord();
  const studentId = activeChild?.id ?? link?.student_id;

  const meta = VIEW_META[view];
  const Icon = meta.icon;

  const { data: records, isLoading, isError, error, refetch } = useQuery<
    AttendanceRow[] | ScoreRecord[]
  >({
    queryKey: ['parent-view', view, studentId],
    enabled: Boolean(studentId) && (view === 'attendance' || view === 'scores'),
    queryFn: async () => {
      if (view === 'attendance') {
        const today = new Date();
        const yearAgo = new Date();
        yearAgo.setFullYear(today.getFullYear() - 1);
        const startISO = yearAgo.toISOString().slice(0, 10);
        const endISO = today.toISOString().slice(0, 10);

        const { data, error: attErr } = await attendanceService.getByStudentDateRange(
          studentId!,
          startISO,
          endISO,
        );
        if (attErr) throw attErr;
        return ((data ?? []) as AttendanceRow[]).slice(0, 100);
      }

      const { data, error: scoreErr } = await scoresService.getByStudentId(studentId!);
      if (scoreErr) throw scoreErr;
      return ((data ?? []) as ScoreRecord[]).slice(0, 100);
    },
  });

  const virtuePublicSlug = activeChild?.student_code || studentId;

  return (
    <RolePortalLayout title="Portal ผู้ปกครอง" subtitle="ผู้ปกครอง" menu={PARENT_MENU} accent="parent">
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2 text-foreground">
              <Icon className="w-6 h-6 text-primary shrink-0" />
              <span className="truncate">{meta.title}</span>
            </h1>
            {activeChild && (
              <div className="flex items-center gap-2 mt-2">
                <PersonAvatar name={activeChild.name} photoUrl={activeChild.photo_url} size="xs" />
                <p className="text-sm text-muted-foreground truncate">
                  {activeChild.name}{' '}
                  {activeChild.class
                    ? `(${activeChild.class}${activeChild.room ? `/${activeChild.room}` : ''})`
                    : ''}
                </p>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {kids.length > 0 && <ChildSwitcher />}
            {view === 'conduct' && virtuePublicSlug && (
              <a
                href={`/virtue-bank/${virtuePublicSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-bank-virtue text-bank-virtue-foreground hover:bg-bank-virtue/90 font-semibold rounded-xl text-xs shadow-sm transition-colors w-fit"
              >
                <Trophy className="w-4 h-4" />
                เปิดหน้าธนาคารความดีสาธารณะ & เกียรติบัตร
              </a>
            )}
          </div>
        </div>

        {view === 'conduct' && studentId ? (
          <KampaiHeroDashboard studentId={studentId} isParentView={true} />
        ) : view === 'waste-bank' && studentId ? (
          <WasteBankParentView studentId={studentId} />
        ) : view === 'savings-bank' && studentId ? (
          <SavingsBankParentView studentId={studentId} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">รายการย้อนหลัง 100 รายการ</CardTitle>
            </CardHeader>
            <CardContent>
              {!studentId ? (
                <p className="text-destructive font-medium text-sm">
                  บัญชียังไม่ได้เชื่อมกับนักเรียน กรุณาติดต่อผู้ดูแลระบบ
                </p>
              ) : isLoading ? (
                <ListSkeleton count={4} showAvatar={false} />
              ) : isError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-center space-y-2"
                >
                  <p className="text-sm text-destructive">
                    โหลดข้อมูลไม่สำเร็จ: {(error as Error)?.message}
                  </p>
                  <Button size="sm" variant="outline" onClick={() => void refetch()}>
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> ลองใหม่
                  </Button>
                </div>
              ) : !records || records.length === 0 ? (
                <EmptyState
                  variant="inline"
                  illustration={<NoDataIllustration />}
                  title="ยังไม่มีข้อมูล"
                  description={`ยังไม่มีประวัติ${meta.title}ในช่วงนี้`}
                />
              ) : (
                <div className="space-y-2">
                  {view === 'attendance'
                    ? (records as AttendanceRow[]).map((r, i) => (
                        <div
                          key={`${r.attendance_date}-${i}`}
                          className="flex items-center justify-between p-3 border border-border rounded-lg bg-card"
                        >
                          <div>
                            <p className="font-medium text-foreground">
                              {r.attendance_date
                                ? new Date(r.attendance_date).toLocaleDateString('th-TH', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                  })
                                : '-'}
                            </p>
                          </div>
                          <Badge
                            variant={
                              r.status === 'present'
                                ? 'default'
                                : r.status === 'absent'
                                  ? 'destructive'
                                  : 'secondary'
                            }
                          >
                            {r.status === 'present'
                              ? 'มา'
                              : r.status === 'absent'
                                ? 'ขาด'
                                : r.status === 'late'
                                  ? 'สาย'
                                  : r.status === 'leave'
                                    ? 'ลา'
                                    : r.status}
                          </Badge>
                        </div>
                      ))
                    : (records as ScoreRecord[]).map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between p-3 border border-border rounded-lg bg-card gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-foreground truncate">
                              {r.subject || 'รายวิชา'}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {r.score_type}
                              {r.semester && r.academic_year
                                ? ` · ภาคเรียน ${r.semester}/${r.academic_year}`
                                : ''}
                            </p>
                          </div>
                          <div className="text-right shrink-0 tabular-nums">
                            <p className="font-bold text-primary">
                              {r.score}/{r.max_score ?? '-'}
                            </p>
                          </div>
                        </div>
                      ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </RolePortalLayout>
  );
}
