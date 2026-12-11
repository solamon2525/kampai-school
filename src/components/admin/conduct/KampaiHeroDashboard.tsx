import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy,
  Sparkles,
  Award,
  Lock,
  Shield,
  Heart,
  Target,
  RefreshCw,
  Smile,
  AlertCircle,
  Edit3,
  X,
  Gift,
  Compass,
} from 'lucide-react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';
import { conductService, studentsService } from '@/services';
import {
  VIRTUE_PILLAR_META,
  getConductTimelineKind,
  type VirtuePillarKey,
} from '@/lib/conductHelpers';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { BankWalletPill } from '@/components/bank';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface KampaiHeroDashboardProps {
  studentId: string;
  isParentView?: boolean;
}

export const KampaiHeroDashboard: React.FC<KampaiHeroDashboardProps> = ({
  studentId,
  isParentView = false,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalTarget, setGoalTarget] = useState('500');
  const [goalReward, setGoalReward] = useState('ปาร์ตี้พิซซ่าฉลองชัย 🍕');

  const studentQuery = useQuery({
    queryKey: ['virtue-student-detail', studentId],
    enabled: Boolean(studentId),
    queryFn: async () => {
      const { data, error } = await studentsService.getById(studentId);
      if (error) throw error;
      return data;
    },
  });

  const profileQuery = useQuery({
    queryKey: ['public-hero-profile', studentId],
    enabled: Boolean(studentId),
    queryFn: () => conductService.getHeroProfile(studentId),
  });

  const student = studentQuery.data ?? null;
  const profile = profileQuery.data ?? null;
  const roomName = student?.room || '';

  const classGoalQuery = useQuery({
    queryKey: ['public-class-goal', student?.class, roomName],
    enabled: Boolean(student?.class),
    queryFn: () => conductService.getClassroomGoal(student!.class, roomName),
  });

  const classXpQuery = useQuery({
    queryKey: ['public-class-xp-sum', student?.class, roomName],
    enabled: Boolean(student?.class),
    queryFn: () => conductService.getClassroomXpSum(student!.class, roomName),
  });

  const classGoal = classGoalQuery.data ?? null;
  const classXp = classXpQuery.data ?? 0;

  useEffect(() => {
    if (classGoal) {
      setGoalTarget(String(classGoal.target_xp));
      setGoalReward(classGoal.reward);
    }
  }, [classGoal]);

  const saveGoalMutation = useMutation({
    mutationFn: async () => {
      if (!student?.class) return;
      const targetVal = Math.max(1, parseInt(goalTarget, 10) || 500);
      const { error } = await conductService.upsertClassroomGoal(
        student.class,
        roomName,
        targetVal,
        goalReward.trim(),
      );
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: 'อัปเดตเป้าหมายสำเร็จ 🎉',
        description: `เป้าหมายของห้อง ${student?.class}${student?.room ? '/' + student.room : ''} ถูกปรับเปลี่ยนเรียบร้อย`,
      });
      setIsEditingGoal(false);
      queryClient.invalidateQueries({ queryKey: ['public-class-goal', student?.class, roomName] });
    },
    onError: (err: unknown) => {
      toast({
        variant: 'destructive',
        title: 'เกิดข้อผิดพลาดในการบันทึกเป้าหมาย',
        description: err instanceof Error ? err.message : 'กรุณาลองใหม่อีกครั้ง',
      });
    },
  });

  const handleSaveClassroomGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalReward.trim()) return;
    saveGoalMutation.mutate();
  };

  if (studentQuery.isLoading || profileQuery.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[360px] gap-3">
        <RefreshCw className="w-8 h-8 text-bank-virtue animate-spin" />
        <p className="text-muted-foreground text-sm font-medium">กำลังประมวลผลคะแนนธนาคารความดี...</p>
      </div>
    );
  }

  if (studentQuery.isError || profileQuery.isError) {
    return (
      <Card className="border border-destructive/30 bg-card p-6 text-center space-y-3" role="alert">
        <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
        <h3 className="font-semibold text-base text-foreground">โหลดข้อมูลธนาคารความดีไม่สำเร็จ</h3>
        <p className="text-muted-foreground text-sm">
          กรุณาลองใหม่อีกครั้งในภายหลัง
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            void studentQuery.refetch();
            void profileQuery.refetch();
          }}
        >
          <RefreshCw className="w-4 h-4 mr-1.5" /> ลองใหม่
        </Button>
      </Card>
    );
  }

  if (!student || !profile) {
    return (
      <Card className="border-dashed flex flex-col items-center justify-center p-8 text-center min-h-[280px] bg-card">
        <AlertCircle className="w-12 h-12 text-muted-foreground mb-3" />
        <h3 className="font-semibold text-lg text-foreground">ไม่พบข้อมูลธนาคารความดี</h3>
        <p className="text-muted-foreground text-sm max-w-xs mt-1">
          นักเรียนคนนี้อาจยังไม่มีคะแนนหรือประวัติความประพฤติบันทึกไว้ในระบบ
        </p>
      </Card>
    );
  }

  const values = Object.values(profile.virtues);
  const maxVirtue = Math.max(...values, 10);

  const radarData = (Object.keys(VIRTUE_PILLAR_META) as VirtuePillarKey[]).map((key) => ({
    name: VIRTUE_PILLAR_META[key].shortLabel,
    score: profile.virtues[key],
    fullMark: maxVirtue,
  }));

  const goalTargetNum = classGoal?.target_xp || 500;
  const classroomReward = classGoal?.reward || 'ปาร์ตี้พิซซ่าฉลองชัย 🍕';
  const goalProgressPercent =
    goalTargetNum > 0 ? Math.min(100, Math.round((classXp / goalTargetNum) * 100)) : 0;

  return (
    <div className="space-y-6 pt-2 pb-10">
      {/* ════════════════════════════════════════════════════════════
          1. LIGHT-MODE HEADER CARD (Airy Forest + Deep Navy Virtue Bank)
         ════════════════════════════════════════════════════════════ */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="overflow-hidden border border-bank-virtue-border border-t-4 border-t-bank-virtue bg-card shadow-sm rounded-2xl">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-center gap-5">
              {/* Avatar + Level */}
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <PersonAvatar
                    name={student.name}
                    photoUrl={student.photo_url}
                    size="lg"
                    className="h-20 w-20 sm:h-24 sm:w-24 border-2 border-bank-virtue-border shadow-sm"
                  />
                  <span className="absolute -bottom-1 -right-1 bg-bank-virtue text-bank-virtue-foreground font-extrabold px-2.5 py-0.5 rounded-full text-xs shadow border-2 border-card tabular-nums">
                    LV.{profile.level}
                  </span>
                </div>

                {/* Core Student Identity */}
                <div className="min-w-0 space-y-1">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-bank-virtue-soft text-bank-virtue-ink border border-bank-virtue-border">
                    <Sparkles className="w-3.5 h-3.5 text-bank-virtue" />
                    โปรไฟล์ธนาคารความดี · ปีการศึกษา {profile.academicYear}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground truncate">
                    {student.name}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    ชั้นเรียน {student.class}
                    {student.room ? `/${student.room}` : ''}
                    {student.class_number ? ` · เลขที่ ${student.class_number}` : ''}
                  </p>
                  <div className="pt-1">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-muted text-foreground border border-border">
                      <Shield className="w-3.5 h-3.5 text-bank-virtue" />
                      {profile.heroTitle}
                    </span>
                  </div>
                </div>
              </div>

              {/* Dual-Wallet Summary (Honor XP vs Redeemable Points) */}
              <div className="flex-1 lg:max-w-md lg:ml-auto space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-bank-virtue-border bg-bank-virtue-soft/70 p-3 space-y-1">
                    <div className="flex items-center justify-between gap-1 text-xs font-bold text-bank-virtue-ink">
                      <span className="inline-flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5 text-bank-virtue" />
                        คะแนนสะสมเกียรติยศ
                      </span>
                    </div>
                    <div className="text-2xl font-extrabold text-bank-virtue-ink tabular-nums leading-tight">
                      {profile.honorXp.toLocaleString('th-TH')}
                      <span className="text-xs font-semibold text-muted-foreground ml-1">คะแนน</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      ความดี {profile.deedsCount} ครั้ง · ไม่ลดเมื่อแลกรางวัล
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-1.5">
                    <div className="text-xs font-bold text-foreground">คะแนนความดีพร้อมแลก</div>
                    <BankWalletPill
                      domain="virtue"
                      label="พร้อมแลก"
                      value={profile.redeemablePoints}
                      emphasis="solid"
                      size="md"
                      className="w-full justify-center"
                    />
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {profile.spentPoints > 0
                        ? `ใช้แล้ว ${profile.spentPoints.toLocaleString('th-TH')}${profile.pendingPoints > 0 ? ` (รออนุมัติ ${profile.pendingPoints})` : ''}`
                        : 'ใช้แลกของรางวัลและคูปองห้องเรียน'}
                    </p>
                  </div>
                </div>

                {/* Level Progress Bar */}
                <div className="rounded-xl bg-muted/50 border border-border p-3 space-y-1.5">
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className="text-foreground">ความก้าวหน้าระดับความดี</span>
                    <span className="text-bank-virtue-ink tabular-nums">
                      {profile.xpNeededForNextLevel > 0
                        ? `${profile.xpInLevel}/${profile.xpNeededForNextLevel} คะแนน`
                        : 'ระดับสูงสุดแล้ว 🏆'}
                    </span>
                  </div>
                  <div className="w-full bg-background rounded-full h-2.5 overflow-hidden border border-border">
                    <motion.div
                      className="h-full bg-bank-virtue rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${profile.progressPercent}%` }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                    />
                  </div>
                  {profile.xpNeededForNextLevel > 0 ? (
                    <p className="text-xs text-muted-foreground">
                      อีก{' '}
                      <span className="text-bank-virtue-ink font-bold tabular-nums">
                        {profile.xpNeededForNextLevel - profile.xpInLevel} คะแนน
                      </span>{' '}
                      เพื่อเลื่อนเป็นระดับถัดไป
                    </p>
                  ) : (
                    <p className="text-xs text-primary font-semibold flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> เป็นแบบอย่างความดีระดับสูงสุดของโรงเรียน
                    </p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ════════════════════════════════════════════════════════════
          2. 5-PILLAR VIRTUES & BADGES
         ════════════════════════════════════════════════════════════ */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Left: 5-Pillar Radar + Breakdown */}
        <Card className="lg:col-span-3 border border-border bg-card shadow-sm overflow-hidden flex flex-col justify-between">
          <CardHeader className="pb-2 border-b border-border bg-muted/30">
            <CardTitle className="text-base sm:text-lg font-extrabold flex items-center gap-2 text-foreground">
              <Compass className="w-5 h-5 text-bank-virtue" />
              คุณธรรม 5 มิติ
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              คะแนนสะสมเชิงบวกจำแนกตามกลุ่มพฤติกรรมคุณลักษณะ (ปีการศึกษา {profile.academicYear})
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col md:flex-row items-center gap-5 py-5">
            {/* Responsive Radar Chart (CSS-var strokes, short labels safe for 360px) */}
            <div className="w-full md:w-1/2 h-60 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="65%" data={radarData}>
                  <PolarGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
                  <PolarAngleAxis
                    dataKey="name"
                    tick={{ fill: 'hsl(var(--foreground))', fontSize: 11, fontWeight: 700 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, maxVirtue]}
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
                  />
                  <Radar
                    name="คะแนนความดี"
                    dataKey="score"
                    stroke="hsl(var(--bank-virtue))"
                    fill="hsl(var(--bank-virtue))"
                    fillOpacity={0.28}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* 5-Pillar Bars */}
            <div className="flex-1 w-full space-y-2.5">
              {(Object.keys(VIRTUE_PILLAR_META) as VirtuePillarKey[]).map((key) => {
                const metric = VIRTUE_PILLAR_META[key];
                const val = profile.virtues[key];
                const ratio = maxVirtue > 0 ? Math.min(100, (val / maxVirtue) * 100) : 0;

                return (
                  <div
                    key={key}
                    className={cn(
                      'p-2.5 rounded-xl border border-border bg-card border-l-4 space-y-1.5',
                      metric.accentBorder,
                    )}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-xs font-bold text-foreground">{metric.label}</span>
                      <span
                        className={cn(
                          'text-xs font-bold px-2 py-0.5 rounded-md tabular-nums',
                          metric.badgeClass,
                        )}
                      >
                        {val} คะแนน
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <motion.div
                        className={cn('h-full rounded-full', metric.barClass)}
                        initial={{ width: 0 }}
                        animate={{ width: `${ratio}%` }}
                        transition={{ duration: 0.8, delay: 0.15 }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Right: Badges */}
        <Card className="lg:col-span-2 border border-border bg-card shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="pb-2 border-b border-border bg-muted/30">
            <CardTitle className="text-base sm:text-lg font-extrabold flex items-center gap-2 text-foreground">
              <Award className="w-5 h-5 text-amber-600" />
              เข็มกลัดเกียรติยศ
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              เหรียญความดีที่ปลดล็อกจากพฤติกรรมเชิงบวกสะสม
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto max-h-[360px] space-y-3 pt-4">
            {profile.badges.map((badge) => (
              <div
                key={badge.id}
                className={cn(
                  'flex items-center gap-3 p-3 rounded-xl border transition-colors',
                  badge.unlocked
                    ? 'bg-amber-50/70 border-amber-300'
                    : 'bg-muted/30 border-border',
                )}
              >
                <div className="relative shrink-0">
                  <div
                    className={cn(
                      'w-11 h-11 rounded-full flex items-center justify-center text-xl border',
                      badge.unlocked
                        ? 'bg-amber-100 border-amber-300'
                        : 'bg-muted border-border text-muted-foreground',
                    )}
                  >
                    {badge.unlocked ? badge.icon : <Lock className="w-4 h-4" />}
                  </div>
                  {badge.unlocked && (
                    <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-card">
                      ผ่าน
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex justify-between items-start gap-2">
                    <h4
                      className={cn(
                        'text-xs font-bold truncate',
                        badge.unlocked ? 'text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      {badge.name}
                    </h4>
                    <span className="text-xs font-bold text-muted-foreground tabular-nums shrink-0">
                      {badge.progress}/{badge.target} ครั้ง
                    </span>
                  </div>
                  <p className="text-xs leading-snug text-muted-foreground">{badge.description}</p>

                  {!badge.unlocked && (
                    <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden mt-1">
                      <div
                        className="h-full bg-bank-virtue rounded-full"
                        style={{ width: `${(badge.progress / badge.target) * 100}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* ════════════════════════════════════════════════════════════
          3. CLASSROOM GOAL & GOOD DEEDS TIMELINE
         ════════════════════════════════════════════════════════════ */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Classroom Goal */}
        <Card className="lg:col-span-2 border border-border bg-card shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="pb-2 border-b border-border bg-muted/30">
            <div className="flex justify-between items-start gap-2">
              <div>
                <CardTitle className="text-base font-extrabold text-foreground flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-primary" />
                  เป้าหมายความดีทั้งห้อง 🎉
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  ห้อง {student.class}
                  {student.room ? `/${student.room}` : ''}
                </CardDescription>
              </div>
              {!isParentView && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  aria-label={isEditingGoal ? 'ปิดแบบฟอร์มเป้าหมาย' : 'แก้ไขเป้าหมายห้องเรียน'}
                  onClick={() => setIsEditingGoal(!isEditingGoal)}
                >
                  {isEditingGoal ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col justify-between p-4 sm:p-5 space-y-4">
            <AnimatePresence mode="wait">
              {isEditingGoal ? (
                <motion.form
                  key="edit-form"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleSaveClassroomGoal}
                  className="space-y-3 bg-muted/40 p-3.5 rounded-xl border border-border"
                >
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-foreground">
                      เป้าหมายคะแนนรวมทั้งห้อง
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(e.target.value)}
                      placeholder="เช่น 500"
                      className="h-9 bg-background"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-foreground">
                      รางวัลฉลองเมื่อทำสำเร็จ 🏆
                    </Label>
                    <Input
                      value={goalReward}
                      onChange={(e) => setGoalReward(e.target.value)}
                      placeholder="เช่น เลี้ยงขนม, เล่นบอร์ดเกม 1 คาบ"
                      className="h-9 bg-background"
                      required
                    />
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Button
                      type="submit"
                      size="sm"
                      className="flex-1"
                      disabled={saveGoalMutation.isPending}
                    >
                      {saveGoalMutation.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setIsEditingGoal(false)}
                    >
                      ยกเลิก
                    </Button>
                  </div>
                </motion.form>
              ) : (
                <motion.div
                  key="goal-display"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-4"
                >
                  <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-xl text-center space-y-1">
                    <span className="text-xs text-amber-900 font-bold">
                      ของรางวัลที่จะได้รับร่วมกัน
                    </span>
                    <h3 className="text-base font-extrabold text-foreground">{classroomReward}</h3>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-bold tabular-nums">
                      <span className="text-muted-foreground">สะสมปัจจุบัน</span>
                      <span className="text-primary">
                        {classXp.toLocaleString('th-TH')} / {goalTargetNum.toLocaleString('th-TH')} คะแนน
                      </span>
                    </div>

                    <div className="w-full bg-muted rounded-full h-4 overflow-hidden relative border border-border">
                      <motion.div
                        className="h-full bg-primary rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${goalProgressPercent}%` }}
                        transition={{ duration: 1, ease: 'easeOut' }}
                      />
                      {goalProgressPercent >= 100 && (
                        <div className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-primary-foreground">
                          สำเร็จเป้าหมายแล้ว! 🏆
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground text-center leading-relaxed">
                      {goalProgressPercent >= 100
                        ? 'ยอดเยี่ยมมาก! เป้าหมายความร่วมมือของห้องสำเร็จแล้ว'
                        : `ช่วยกันสะสมอีก ${(goalTargetNum - classXp).toLocaleString('th-TH')} คะแนน เพื่อปลดล็อกรางวัลของห้อง`}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* Good Deeds & Redemption Timeline */}
        <Card className="lg:col-span-3 border border-border bg-card shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="pb-2 border-b border-border bg-muted/30">
            <CardTitle className="text-base font-extrabold flex items-center gap-1.5 text-foreground">
              <Smile className="w-4 h-4 text-primary" />
              ประวัติบันทึกธนาคารความดี
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              แยกชัดเจนระหว่างบันทึกความดี การใช้คะแนนแลกรางวัล/คูปอง และการปรับปรุงพฤติกรรม
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto max-h-[380px] pt-4">
            {profile.timeline.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground h-full min-h-[160px]">
                <Heart className="w-8 h-8 opacity-40 mb-2" />
                <p className="text-sm font-medium text-foreground">ยังไม่มีบันทึกพฤติกรรมสะสม</p>
                <p className="text-xs text-muted-foreground mt-1">
                  ความดีก้าวแรกจะช่วยเติมพลังสะสมและปลดล็อกเข็มกลัดเกียรติยศ
                </p>
              </div>
            ) : (
              <div className="relative pl-4 border-l-2 border-border space-y-3.5 py-1">
                {profile.timeline.map((item) => {
                  const kind = getConductTimelineKind({
                    type: item.type,
                    category: item.category,
                    is_reward_deduction: item.isRewardDeduction,
                  });
                  const pillarKey = conductService.mapCategoryToVirtue(item.category);
                  const metric = VIRTUE_PILLAR_META[pillarKey];

                  return (
                    <div key={item.id} className="relative">
                      <span
                        className={cn(
                          'absolute -left-[22px] top-2 w-3 h-3 rounded-full border-2 border-card shadow-sm',
                          kind === 'add'
                            ? 'bg-emerald-600'
                            : kind === 'reward'
                              ? 'bg-bank-virtue'
                              : 'bg-destructive',
                        )}
                      />

                      <div
                        className={cn(
                          'space-y-1.5 border p-3 rounded-xl',
                          kind === 'reward'
                            ? 'bg-bank-virtue-soft/50 border-bank-virtue-border'
                            : 'bg-card border-border',
                        )}
                      >
                        <div className="flex justify-between items-start gap-2 flex-wrap">
                          <span className="text-xs font-medium text-muted-foreground">
                            {new Date(item.date).toLocaleDateString('th-TH', {
                              year: '2-digit',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          <span
                            className={cn(
                              'text-xs font-extrabold tabular-nums',
                              kind === 'add'
                                ? 'text-emerald-700'
                                : kind === 'reward'
                                  ? 'text-bank-virtue-ink'
                                  : 'text-destructive',
                            )}
                          >
                            {kind === 'add'
                              ? `+${item.xp} คะแนน`
                              : kind === 'reward'
                                ? `ใช้คะแนนแลก ${item.xp}`
                                : `-${item.xp} คะแนน`}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-foreground leading-snug">
                          {item.title}
                        </h4>

                        <div className="flex gap-2 items-center flex-wrap pt-0.5">
                          {kind === 'reward' ? (
                            <Badge className="text-xs py-0.5 px-2 bg-bank-virtue-soft text-bank-virtue-ink border border-bank-virtue-border font-bold gap-1">
                              <Gift className="w-3 h-3" />
                              ใช้คะแนนแลกรางวัล/คูปอง
                            </Badge>
                          ) : (
                            metric && (
                              <Badge className={cn('text-xs py-0.5 px-2 font-bold', metric.badgeClass)}>
                                {metric.label}
                              </Badge>
                            )
                          )}
                          {item.recordedBy && (
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                              <PersonAvatar
                                name={item.recordedBy}
                                photoUrl={item.recordedByPhotoUrl}
                                size="xs"
                              />
                              <span>{item.recordedBy}</span>
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {item.message}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
