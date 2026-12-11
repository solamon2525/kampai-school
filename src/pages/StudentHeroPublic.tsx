import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy,
  Sparkles,
  Award,
  Lock,
  Shield,
  ArrowRight,
  Flame,
  Star,
  Target,
  RefreshCw,
  AlertCircle,
  Search,
  ArrowLeft,
  Share2,
  QrCode,
  HeartHandshake,
  ChevronLeft,
  ChevronRight,
  Crown,
  Ticket,
  PackageCheck,
  Gift,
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
  calculateHeroLevel,
  type TopHeroRpcRow,
  type ClassroomPrivilege,
} from '@/services/conduct.service';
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
import QRCode from 'react-qr-code';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { BankWalletPill } from '@/components/bank';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { studentCompanionQueryKey, studentPetService } from '@/services/student-pet.service';
import { PetVisual } from '@/components/games/PetVisual';
import { useToast } from '@/hooks/use-toast';
import SiteHeader from '@/components/SiteHeader';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { cn } from '@/lib/utils';

const LEVELS_INFO = [
  { level: 1, title: 'เมล็ดพันธุ์แห่งความดี 🌱', desc: 'เริ่มต้นก้าวแรกของการสะสมความดีในโรงเรียน' },
  { level: 2, title: 'ผู้ช่วยตัวน้อย 🤝', desc: 'เริ่มช่วยเหลือคุณครูและเพื่อนร่วมห้องด้วยความสมัครใจ' },
  { level: 3, title: 'ต้นแบบประจำห้อง ⭐', desc: 'เป็นแบบอย่างที่ดีและได้รับความไว้วางใจจากคุณครูประจำชั้น' },
  { level: 4, title: 'ผู้พิทักษ์โรงเรียน 🛡️', desc: 'สร้างคุณงามความดีให้กับโรงเรียนในภาพรวมอย่างโดดเด่น' },
  { level: 5, title: 'ต้นแบบแห่งความดี 👑', desc: 'ระดับสูงสุดของการอุทิศตนเพื่อคุณธรรมความดีและแบบอย่างผู้นำ' },
];

const rankMedalStyle = (rank: number): { badge: string; ring: string } => {
  if (rank === 1) return { badge: 'bg-amber-500 text-primary-foreground', ring: 'ring-amber-400' };
  if (rank === 2) return { badge: 'bg-foreground/80 text-background', ring: 'ring-border' };
  if (rank === 3) return { badge: 'bg-amber-700 text-primary-foreground', ring: 'ring-amber-600/50' };
  return { badge: 'bg-bank-virtue text-bank-virtue-foreground', ring: 'ring-bank-virtue-border' };
};

type TopHeroRow = {
  studentId: string;
  name: string;
  class: string;
  photoUrl: string | null;
  total: number;
  available: number;
  count: number;
};

// ════════════════════════════════════════════════════════════
//  TOP 10 SHOWCASE CAROUSEL (Light-mode Airy Forest + Deep Navy)
// ════════════════════════════════════════════════════════════
function TopHeroCarousel({
  heroes,
  onSelect,
}: {
  heroes: TopHeroRow[];
  onSelect: (id: string) => void;
}) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const INTERVAL_MS = 4500;

  const startTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (heroes.length < 2) return;
    if (window.innerWidth < 768) return;
    timerRef.current = setInterval(() => {
      setCurrent((p) => (p + 1) % heroes.length);
    }, INTERVAL_MS);
  }, [heroes.length]);

  useEffect(() => {
    if (!paused) startTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [paused, startTimer]);

  const go = (dir: 1 | -1) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setCurrent((p) => (p + dir + heroes.length) % heroes.length);
    if (!paused) startTimer();
  };

  if (heroes.length === 0) return null;

  const hero = heroes[current];
  const rank = current + 1;
  const levelInfo = calculateHeroLevel(hero.total);
  const medal = rankMedalStyle(rank);

  return (
    <Card
      className="w-full rounded-2xl overflow-hidden relative border border-bank-virtue-border border-t-4 border-t-bank-virtue bg-card shadow-sm"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Header strip */}
      <div className="flex items-center justify-between px-4 py-3 bg-bank-virtue-soft border-b border-bank-virtue-border">
        <div className="flex items-center gap-2">
          <Crown className="w-4 h-4 text-bank-virtue" />
          <span className="text-xs font-extrabold text-bank-virtue-ink">
            10 อันดับความดีแห่งปี
          </span>
        </div>
        <span className="text-xs font-bold text-bank-virtue-ink tabular-nums">
          อันดับ {rank} / {heroes.length}
        </span>
      </div>

      {/* Slide content */}
      <div className="relative px-10 sm:px-12 py-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col items-center gap-3.5 text-center"
          >
            {/* Avatar + rank badge */}
            <div className="relative">
              <div className={cn('rounded-full p-1 ring-2', medal.ring)}>
                <PersonAvatar
                  name={hero.name}
                  photoUrl={hero.photoUrl}
                  size="lg"
                  className="h-24 w-24 border-2 border-card"
                />
              </div>
              <div
                className={cn(
                  'absolute -bottom-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm border-2 border-card shadow-sm tabular-nums',
                  medal.badge,
                )}
              >
                {rank}
              </div>
            </div>

            <div className="space-y-0.5 min-w-0 max-w-full">
              <p className="text-foreground font-extrabold text-lg sm:text-xl leading-tight truncate">
                {hero.name}
              </p>
              <p className="text-muted-foreground text-xs font-semibold">
                ชั้นเรียน {hero.class} · บันทึกความดี {hero.count} ครั้ง
              </p>
            </div>

            {/* Dual-metric badges */}
            <div className="flex flex-wrap justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-bank-virtue-soft border border-bank-virtue-border text-bank-virtue-ink px-3 py-1 rounded-full text-xs font-bold tabular-nums">
                <Trophy className="w-3.5 h-3.5 text-bank-virtue" />
                เกียรติยศ {hero.total.toLocaleString('th-TH')} คะแนน
              </span>
              <span className="inline-flex items-center gap-1.5 bg-muted border border-border text-foreground px-3 py-1 rounded-full text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                {levelInfo.title}
              </span>
            </div>

            <Button
              type="button"
              onClick={() => onSelect(hero.studentId)}
              className="w-full max-w-[260px] h-10 rounded-xl font-bold text-sm bg-bank-virtue text-bank-virtue-foreground hover:bg-bank-virtue/90 gap-2"
            >
              <Star className="w-4 h-4" />
              ดูประวัติธนาคารความดี
            </Button>
          </motion.div>
        </AnimatePresence>

        {/* Prev / Next buttons */}
        {heroes.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="ก่อนหน้า"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-muted hover:bg-muted/80 border border-border text-foreground flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="ถัดไป"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-muted hover:bg-muted/80 border border-border text-foreground flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Dot indicators */}
      {heroes.length > 1 && (
        <div className="flex justify-center gap-1.5 pb-4">
          {heroes.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (timerRef.current) clearInterval(timerRef.current);
                setCurrent(i);
                if (!paused) startTimer();
              }}
              aria-label={`ไปยังอันดับที่ ${i + 1}`}
              className={cn(
                'rounded-full transition-all duration-200',
                i === current ? 'bg-bank-virtue w-5 h-2' : 'bg-border hover:bg-muted-foreground/50 w-2 h-2',
              )}
            />
          ))}
        </div>
      )}
    </Card>
  );
}

export default function StudentHeroPublic() {
  const { studentId } = useParams<{ studentId?: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchCode, setSearchCode] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(studentId || null);
  const [showCertDialog, setShowCertDialog] = useState(false);

  useEffect(() => {
    setSelectedStudentId(studentId || null);
  }, [studentId]);

  // 1. Fetch Student Info (รองรับทั้งรหัสนักเรียนและ UUID ผ่าน safe RPC resolve_student_by_code)
  const { data: student, isLoading: isStudentLoading } = useQuery({
    queryKey: ['public-student', selectedStudentId],
    enabled: !!selectedStudentId,
    queryFn: async () => {
      const { data, error } = await studentsService.getByCodeOrId(selectedStudentId!);
      if (error) throw error;
      return data;
    },
  });

  const realStudentId = student?.id ?? null;

  // 2. Single-Source-of-Truth Virtue Profile via Migration 615 RPC `get_student_virtue_profile`
  const { data: profile, isLoading: isProfileLoading } = useQuery({
    queryKey: ['public-hero-profile', realStudentId],
    enabled: !!realStudentId,
    queryFn: () => conductService.getHeroProfile(realStudentId!),
  });

  // 3. Classroom Goal
  const { data: classGoal } = useQuery({
    queryKey: ['public-class-goal', student?.class, student?.room],
    enabled: !!student?.class,
    queryFn: () => conductService.getClassroomGoal(student!.class, student?.room || ''),
  });

  // 4. Classroom XP Sum
  const { data: classXp = 0 } = useQuery({
    queryKey: ['public-class-xp-sum', student?.class, student?.room],
    enabled: !!student?.class,
    queryFn: () => conductService.getClassroomXpSumOptimized(student!.class, student?.room || ''),
  });

  // 5. Top-10 Heroes for Carousel
  const { data: topHeroes = [] } = useQuery<TopHeroRow[]>({
    queryKey: ['public-top-heroes'],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await conductService.getTop10Heroes(10);
      if (error) throw error;
      if (!data) return [];

      return (data as TopHeroRpcRow[]).map((r) => ({
        studentId: r.student_id,
        name: r.name,
        class: r.class,
        photoUrl: r.photo_url ?? null,
        total: Number(r.total_xp),
        available: Number(r.available_points ?? r.total_xp),
        count: Number(r.deeds_count),
      }));
    },
  });

  // Exact single-source-of-truth redeemable balance from Migration 615 RPC
  const availablePoints = profile?.redeemablePoints ?? 0;

  // 6. Classroom Privileges for student's class
  const { data: classroomPrivileges = [], refetch: refetchClassPrivileges } = useQuery({
    queryKey: ['public-classroom-privileges', student?.class, student?.room],
    enabled: !!student?.class,
    queryFn: () => conductService.getPrivilegesByClass(student!.class, student?.room || ''),
  });

  // 7. Student's own redeemed privileges
  const { data: studentPrivileges = [], refetch: refetchStudentPrivileges } = useQuery({
    queryKey: ['public-student-privileges', realStudentId],
    enabled: !!realStudentId,
    queryFn: () => conductService.getStudentPrivileges(realStudentId!),
  });

  // 8. Companion pet
  const { data: companion } = useQuery({
    queryKey: studentCompanionQueryKey(student?.student_code || student?.id || ''),
    enabled: !!(student?.student_code || student?.id),
    staleTime: 60 * 1000,
    queryFn: () => studentPetService.getCompanion(student?.student_code || student?.id || ''),
  });

  const [redeemingPrivilege, setRedeemingPrivilege] = useState<ClassroomPrivilege | null>(null);
  const [confirmStudentCode, setConfirmStudentCode] = useState('');
  const [isRedeeming, setIsRedeeming] = useState<boolean>(false);

  const handleRedeem = async () => {
    if (!redeemingPrivilege || !realStudentId || isRedeeming || !confirmStudentCode.trim()) return;
    setIsRedeeming(true);
    try {
      const res = await conductService.redeemPrivilege(
        redeemingPrivilege.id,
        realStudentId,
        undefined,
        undefined,
        confirmStudentCode.trim(),
      );
      if (!res.success) {
        toast({
          variant: 'destructive',
          title: 'แลกคูปองไม่สำเร็จ',
          description: res.error || 'กรุณาลองใหม่อีกครั้ง',
        });
      } else {
        toast({
          title: 'แลกคูปองสำเร็จ 🎉',
          description: `คุณได้รับคูปอง "${redeemingPrivilege.title}" เรียบร้อยแล้ว แสดงคูปองต่อคุณครูเพื่อใช้สิทธิ์`,
        });
        setConfirmStudentCode('');
        setRedeemingPrivilege(null);
        void refetchClassPrivileges();
        void refetchStudentPrivileges();
        queryClient.invalidateQueries({ queryKey: ['public-hero-profile', realStudentId] });
        queryClient.invalidateQueries({ queryKey: ['public-student-accumulated-score'] });
        queryClient.invalidateQueries({ queryKey: ['public-top-heroes'] });
        queryClient.invalidateQueries({ queryKey: ['student-three-banks'] });
      }
    } catch (err: unknown) {
      toast({
        variant: 'destructive',
        title: 'เกิดข้อผิดพลาด',
        description: err instanceof Error ? err.message : 'ไม่สามารถแลกคูปองได้',
      });
    } finally {
      setIsRedeeming(false);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchCode.trim()) return;

    try {
      setIsSearching(true);
      const { data, error } = await conductService.resolvePublicStudentByCode(searchCode.trim());
      if (error) throw error;

      if (data?.id) {
        toast({
          title: 'ค้นหาสำเร็จ 🎉',
          description: 'พบประวัติธนาคารความดีของนักเรียนแล้ว',
        });
        navigate(`/virtue-bank/${data.student_code || data.id}`);
      } else {
        toast({
          variant: 'destructive',
          title: 'ไม่พบรหัสนักเรียน',
          description: 'กรุณาตรวจสอบรหัสประจำตัวนักเรียนและลองใหม่อีกครั้ง',
        });
      }
    } catch (err: unknown) {
      toast({
        variant: 'destructive',
        title: 'เกิดข้อผิดพลาดในการค้นหา',
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSearching(false);
    }
  };

  const highestVirtueInfo = useMemo(() => {
    if (!profile?.virtues) return null;
    const virtues = profile.virtues;
    let highestKey: VirtuePillarKey = 'publicMind';
    let highestVal = -1;

    (Object.keys(VIRTUE_PILLAR_META) as VirtuePillarKey[]).forEach((key) => {
      if (virtues[key] > highestVal) {
        highestVal = virtues[key];
        highestKey = key;
      }
    });

    return {
      key: highestKey,
      val: highestVal,
      meta: VIRTUE_PILLAR_META[highestKey],
    };
  }, [profile]);

  const radarData = useMemo(() => {
    if (!profile?.virtues) return [];
    const values = Object.values(profile.virtues);
    const maxVal = Math.max(...values, 10);
    return (Object.keys(VIRTUE_PILLAR_META) as VirtuePillarKey[]).map((key) => ({
      name: VIRTUE_PILLAR_META[key].shortLabel,
      score: profile.virtues[key],
      fullMark: maxVal,
    }));
  }, [profile]);

  const maxVirtueScore = useMemo(() => {
    if (!profile?.virtues) return 10;
    return Math.max(...Object.values(profile.virtues), 10);
  }, [profile]);

  const synergyContributionPercent = useMemo(() => {
    if (!profile || classXp <= 0) return 0;
    return Math.min(100, Math.round((profile.honorXp / classXp) * 100));
  }, [profile, classXp]);

  const isLoading = isStudentLoading || isProfileLoading;

  return (
    <div className="min-h-screen bg-background flex flex-col font-sarabun antialiased">
      <SEOHead
        title={student ? `ธนาคารความดี: ${student.name}` : 'ธนาคารความดี - ตรวจสอบคะแนนความดี'}
        description="ตรวจสอบคะแนนสะสมเกียรติยศ คะแนนพร้อมแลก และคุณธรรม 5 มิติของนักเรียนโรงเรียนบ้านคำไผ่"
      />
      <SiteHeader />

      <main className="flex-grow w-full max-w-7xl mx-auto px-4 py-5 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          {/* ════════════════════════════════════════════════════════════
              1. SEARCH INTERFACE
             ════════════════════════════════════════════════════════════ */}
          {!selectedStudentId ? (
            <motion.div
              key="search-box"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="max-w-md mx-auto my-4 space-y-5"
            >
              {topHeroes.length > 0 && (
                <TopHeroCarousel
                  heroes={topHeroes}
                  onSelect={(id) => navigate(`/virtue-bank/${id}`)}
                />
              )}

              <Card className="border border-bank-virtue-border shadow-sm overflow-hidden bg-card rounded-2xl">
                <div className="bg-bank-virtue text-bank-virtue-foreground px-6 py-5 text-center space-y-1.5">
                  <div className="inline-flex items-center justify-center p-2.5 bg-background/15 rounded-full border border-bank-virtue-foreground/20">
                    <Trophy className="w-6 h-6 text-amber-300" />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">ธนาคารความดี</h1>
                  <p className="text-xs sm:text-sm text-bank-virtue-foreground/85 leading-relaxed">
                    ตรวจสอบคะแนนสะสมเกียรติยศ คะแนนพร้อมแลก และคุณธรรม 5 มิติ
                  </p>
                </div>

                <CardContent className="p-5 sm:p-6 space-y-4">
                  <form onSubmit={handleSearchSubmit} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label htmlFor="student-code" className="text-sm font-bold text-foreground">
                        รหัสประจำตัวนักเรียน
                      </Label>
                      <div className="relative">
                        <Input
                          id="student-code"
                          type="text"
                          inputMode="numeric"
                          placeholder="กรอกรหัสนักเรียน (เช่น 1323)"
                          value={searchCode}
                          onChange={(e) => setSearchCode(e.target.value)}
                          className="pl-10 h-11 rounded-xl border-input text-foreground font-bold"
                        />
                        <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3.5" />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={isSearching}
                      className="w-full h-11 rounded-xl font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
                    >
                      {isSearching ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          กำลังตรวจสอบประวัติ...
                        </>
                      ) : (
                        <>
                          <Star className="w-4 h-4" />
                          เปิดดูประวัติธนาคารความดี
                        </>
                      )}
                    </Button>
                  </form>

                  <div className="pt-3 border-t border-border grid grid-cols-1 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate('/hall-of-fame')}
                      className="w-full h-10 rounded-xl border-bank-virtue-border bg-bank-virtue-soft hover:bg-bank-virtue-soft/80 text-bank-virtue-ink font-bold gap-2 text-xs sm:text-sm"
                    >
                      <Sparkles className="w-4 h-4 text-bank-virtue" />
                      ดูหอเกียรติยศคนดีคำไผ่ทั้งหมด
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ) : isLoading ? (
            <motion.div
              key="loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center min-h-[400px] gap-3"
            >
              <RefreshCw className="w-9 h-9 text-bank-virtue animate-spin" />
              <p className="text-muted-foreground text-sm font-semibold">
                กำลังดึงประวัติธนาคารความดีและคุณธรรม 5 มิติ...
              </p>
            </motion.div>
          ) : !student || !profile ? (
            <motion.div
              key="error-box"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-md mx-auto my-10"
            >
              <Card className="border-dashed border-2 border-border p-6 text-center rounded-2xl bg-card space-y-4">
                <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-foreground">
                  ไม่พบประวัติความดีของนักเรียน
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed max-w-xs mx-auto">
                  กรุณาตรวจสอบรหัสนักเรียนอีกครั้ง หรือสอบถามคุณครูประจำชั้น
                </p>
                <Button
                  onClick={() => navigate('/virtue-bank')}
                  variant="outline"
                  className="rounded-xl font-bold gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> ย้อนกลับไปค้นหา
                </Button>
              </Card>
            </motion.div>
          ) : (
            /* ════════════════════════════════════════════════════════════
               2. INDIVIDUAL VIRTUE PROFILE (3-Col Desktop / Stacked 360px)
               ════════════════════════════════════════════════════════════ */
            <motion.div
              key="hero-showcase"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-5"
            >
              {/* Action bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <Button
                  onClick={() => navigate('/virtue-bank')}
                  variant="ghost"
                  size="sm"
                  className="rounded-xl font-bold gap-1.5 text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="w-4 h-4" /> ย้อนกลับไปหน้าค้นหา
                </Button>
                <div className="flex items-center gap-2">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="rounded-xl text-xs font-bold gap-1.5 border-bank-virtue-border text-bank-virtue-ink"
                  >
                    <Link to="/waste-bank/rewards">
                      <Gift className="w-3.5 h-3.5" /> แคตตาล็อกของรางวัล
                    </Link>
                  </Button>
                </div>
              </div>

              {/* 3-Column Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* LEFT BLOCK: Level Progression & 5-Pillar Bars */}
                <div className="lg:col-span-3 space-y-5 order-2 lg:order-1">
                  {/* Level Progression */}
                  <Card className="border border-border shadow-sm rounded-2xl overflow-hidden bg-card">
                    <CardHeader className="pb-3 bg-muted/30 border-b border-border">
                      <CardTitle className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                        <Flame className="w-4 h-4 text-amber-600" />
                        พัฒนาการความเติบโต
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground">
                        ระดับเกียรติยศตามคะแนนสะสม
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-4">
                      <div className="relative pl-5 space-y-3.5 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-border">
                        {LEVELS_INFO.map((step) => {
                          const isReached = profile.level >= step.level;
                          const isCurrent = profile.level === step.level;

                          return (
                            <div key={step.level} className="relative">
                              <div
                                className={cn(
                                  'absolute -left-[22px] top-1.5 w-3 h-3 rounded-full border-2 transition-all',
                                  isCurrent
                                    ? 'bg-bank-virtue border-bank-virtue scale-110 ring-2 ring-bank-virtue-border'
                                    : isReached
                                      ? 'bg-primary border-primary'
                                      : 'bg-card border-border',
                                )}
                              />
                              <div className="space-y-0.5">
                                <h4
                                  className={cn(
                                    'text-xs font-extrabold',
                                    isCurrent
                                      ? 'text-bank-virtue-ink'
                                      : isReached
                                        ? 'text-foreground'
                                        : 'text-muted-foreground',
                                  )}
                                >
                                  LV.{step.level} {step.title}
                                </h4>
                                <p className="text-xs text-muted-foreground leading-snug">
                                  {step.desc}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-3 border-t border-border space-y-2">
                        <div className="flex justify-between text-xs font-bold text-foreground tabular-nums">
                          <span>ความก้าวหน้าเลเวล</span>
                          <span className="text-bank-virtue-ink">
                            {profile.xpNeededForNextLevel > 0
                              ? `${profile.xpInLevel}/${profile.xpNeededForNextLevel}`
                              : 'ระดับสูงสุด 🏆'}
                          </span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2 overflow-hidden border border-border">
                          <div
                            className="h-full bg-bank-virtue rounded-full transition-all duration-700"
                            style={{ width: `${profile.progressPercent}%` }}
                          />
                        </div>
                        {profile.xpNeededForNextLevel > 0 && (
                          <p className="text-xs text-muted-foreground text-center tabular-nums">
                            ต้องการอีก{' '}
                            <span className="font-bold text-foreground">
                              {profile.xpNeededForNextLevel - profile.xpInLevel} คะแนน
                            </span>{' '}
                            เพื่อเลื่อนระดับ
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* 5-Pillar Virtue Breakdown */}
                  <Card className="border border-border shadow-sm rounded-2xl overflow-hidden bg-card">
                    <CardHeader className="pb-3 bg-muted/30 border-b border-border">
                      <CardTitle className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                        <Star className="w-4 h-4 text-bank-virtue" />
                        คะแนนคุณธรรมรายด้าน
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground">
                        ปีการศึกษา {profile.academicYear}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-4">
                      {(Object.keys(VIRTUE_PILLAR_META) as VirtuePillarKey[]).map((key) => {
                        const metric = VIRTUE_PILLAR_META[key];
                        const val = profile.virtues[key];
                        const ratio = maxVirtueScore > 0 ? Math.min(100, (val / maxVirtueScore) * 100) : 0;

                        return (
                          <div key={key} className="space-y-1.5">
                            <div className="flex justify-between items-center text-xs font-bold gap-2">
                              <span className="text-foreground">{metric.label}</span>
                              <span
                                className={cn(
                                  'text-xs px-2 py-0.5 rounded-md tabular-nums',
                                  metric.badgeClass,
                                )}
                              >
                                {val}
                              </span>
                            </div>
                            <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                              <motion.div
                                className={cn('h-full rounded-full', metric.barClass)}
                                initial={{ width: 0 }}
                                animate={{ width: `${ratio}%` }}
                                transition={{ duration: 0.7 }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                </div>

                {/* CENTER BLOCK: Student Showcase + Dual Wallet + Radar */}
                <div className="lg:col-span-6 space-y-5 order-1 lg:order-2">
                  <Card className="border border-bank-virtue-border border-t-4 border-t-bank-virtue shadow-sm rounded-2xl overflow-hidden bg-card">
                    <div className="p-5 sm:p-6 space-y-5 flex flex-col items-center">
                      {/* Avatar + Level */}
                      <div className="relative pt-1">
                        <PersonAvatar
                          name={student.name}
                          photoUrl={student.photo_url}
                          size="lg"
                          className="h-24 w-24 sm:h-28 sm:w-28 border-4 border-bank-virtue-border shadow-sm rounded-full"
                        />
                        <span className="absolute -bottom-1 -right-1 bg-bank-virtue text-bank-virtue-foreground font-extrabold px-3 py-1 rounded-full text-xs shadow border-2 border-card tabular-nums">
                          LV.{profile.level}
                        </span>
                      </div>

                      {/* Identity */}
                      <div className="text-center space-y-1.5 w-full">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-bank-virtue-soft text-bank-virtue-ink border border-bank-virtue-border">
                          <Sparkles className="w-3.5 h-3.5 text-bank-virtue" />
                          ธนาคารความดี · ปีการศึกษา {profile.academicYear}
                        </span>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
                          {student.name}
                        </h2>
                        <p className="text-sm font-semibold text-muted-foreground">
                          ชั้นเรียน {student.class}
                          {student.room ? `/${student.room}` : ''}
                          {student.class_number ? ` · เลขที่ ${student.class_number}` : ''}
                        </p>

                        <div className="flex justify-center pt-1">
                          <span className="inline-flex items-center gap-1.5 bg-muted text-foreground px-3.5 py-1 rounded-full text-xs font-bold border border-border">
                            <Shield className="w-3.5 h-3.5 text-bank-virtue" />
                            {profile.heroTitle}
                          </span>
                        </div>

                        {/* Dual Wallet Summary Boxes */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 text-left">
                          <div className="rounded-xl border border-bank-virtue-border bg-bank-virtue-soft/70 p-3.5 space-y-1">
                            <span className="text-xs font-bold text-bank-virtue-ink flex items-center gap-1.5">
                              <Trophy className="w-4 h-4 text-bank-virtue" />
                              คะแนนสะสมเกียรติยศ
                            </span>
                            <p className="text-2xl font-extrabold text-bank-virtue-ink tabular-nums leading-tight">
                              {profile.honorXp.toLocaleString('th-TH')}
                              <span className="text-xs font-semibold text-muted-foreground ml-1">
                                คะแนน
                              </span>
                            </p>
                            <p className="text-xs text-muted-foreground">
                              บันทึกความดี {profile.deedsCount} ครั้ง · ไม่ลดเมื่อแลกรางวัล
                            </p>
                          </div>

                          <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-1.5">
                            <span className="text-xs font-bold text-foreground block">
                              คะแนนความดีพร้อมแลก
                            </span>
                            <BankWalletPill
                              domain="virtue"
                              label="พร้อมแลก"
                              value={availablePoints}
                              emphasis="solid"
                              size="md"
                              className="w-full justify-center"
                            />
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {profile.spentPoints > 0
                                ? `ใช้แลกแล้ว ${profile.spentPoints.toLocaleString('th-TH')}${profile.pendingPoints > 0 ? ` (รออนุมัติ ${profile.pendingPoints})` : ''}`
                                : 'ใช้แลกคูปองห้องเรียนหรือของรางวัล'}
                            </p>
                          </div>
                        </div>

                        {/* Companion Pet */}
                        {companion && (
                          <div className="inline-flex items-center gap-3 rounded-xl border border-border bg-muted/30 px-3.5 py-2 mt-2">
                            <div className="relative shrink-0">
                              <PetVisual
                                visualKey={companion.visual_key}
                                label={companion.display_name}
                                className="h-9 w-9 ring-1 ring-primary/30"
                              />
                              <span className="absolute -bottom-1 -right-1 rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
                                LV.{companion.friendship?.level ?? 1}
                              </span>
                            </div>
                            <div className="text-left leading-tight">
                              <p className="text-xs font-bold text-foreground">
                                {companion.nickname ? `"${companion.nickname}"` : companion.name_th}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {companion.friendship?.title ?? 'เพื่อนใหม่ 🌱'} ·{' '}
                                {companion.bond_xp.toLocaleString('th-TH')} Bond XP
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 5-Virtues Radar Chart */}
                      <div className="w-full bg-muted/30 rounded-2xl border border-border p-4">
                        <h3 className="text-xs font-extrabold text-foreground text-center mb-2">
                          แผนผังคุณธรรม 5 มิติ
                        </h3>
                        <div className="h-60 w-full flex items-center justify-center">
                          <ResponsiveContainer width="100%" height={240}>
                            <RadarChart cx="50%" cy="50%" outerRadius="65%" data={radarData}>
                              <PolarGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
                              <PolarAngleAxis
                                dataKey="name"
                                tick={{ fill: 'hsl(var(--foreground))', fontSize: 11, fontWeight: 700 }}
                              />
                              <PolarRadiusAxis
                                angle={30}
                                domain={[0, maxVirtueScore]}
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
                      </div>

                      {/* Positive feedback bubble */}
                      {highestVirtueInfo && (
                        <div className="w-full bg-emerald-50/70 border border-emerald-200 p-4 rounded-xl flex items-start gap-3">
                          <div className="p-2 bg-card rounded-lg border border-emerald-200 text-base shrink-0">
                            💬
                          </div>
                          <div className="space-y-1">
                            <h4 className="text-xs font-extrabold text-emerald-900">
                              พลังเด่นวันนี้: {highestVirtueInfo.meta.label}
                            </h4>
                            <p className="text-xs sm:text-sm font-medium text-emerald-950 leading-relaxed">
                              "{highestVirtueInfo.meta.feedback}"
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Share Certificate Dialog */}
                      <div className="w-full pt-1">
                        <Dialog open={showCertDialog} onOpenChange={setShowCertDialog}>
                          <DialogTrigger asChild>
                            <Button className="w-full h-11 rounded-xl font-bold bg-bank-virtue text-bank-virtue-foreground hover:bg-bank-virtue/90 gap-2">
                              <QrCode className="w-4 h-4" />
                              สร้างใบเกียรติบัตร & คิวอาร์โค้ดแชร์ความภูมิใจ
                            </Button>
                          </DialogTrigger>

                          <DialogContent className="sm:max-w-[480px] rounded-2xl bg-card p-5 overflow-hidden max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle className="text-lg font-extrabold text-foreground text-center">
                                ใบเกียรติบัตรความดีดิจิทัล
                              </DialogTitle>
                              <DialogDescription className="text-xs text-center text-muted-foreground">
                                แคปหน้าจอหรือแชร์ลิงก์เพื่อบันทึกความภาคภูมิใจของนักเรียน
                              </DialogDescription>
                            </DialogHeader>

                            <div className="border-4 border-amber-500 bg-emerald-50/60 rounded-2xl p-5 flex flex-col items-center text-center space-y-3.5">
                              <div className="space-y-0.5">
                                <span className="text-xs font-bold text-bank-virtue-ink tracking-wider uppercase">
                                  VIRTUE BANK CERTIFICATE
                                </span>
                                <h3 className="text-xl font-extrabold text-foreground">
                                  เกียรติบัตรทำความดี
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                  โรงเรียนบ้านคำไผ่ สพป.อุดรธานี เขต 2
                                </p>
                              </div>

                              <div className="w-28 h-36 rounded-xl border-2 border-amber-400 p-1 bg-card shadow-sm flex items-center justify-center overflow-hidden">
                                <PersonAvatar
                                  name={student.name}
                                  photoUrl={student.photo_url}
                                  size="lg"
                                  className="h-full w-full rounded-lg"
                                />
                              </div>

                              <div className="space-y-0.5">
                                <p className="text-xs text-muted-foreground">
                                  ขอมอบเกียรติบัตรเกียรติยศฉบับนี้ให้แก่
                                </p>
                                <h4 className="text-base font-extrabold text-foreground">
                                  {student.name}
                                </h4>
                                <p className="text-xs font-semibold text-muted-foreground">
                                  ชั้น {student.class}
                                  {student.room ? `/${student.room}` : ''}
                                </p>
                              </div>

                              <div className="py-2.5 px-4 bg-card rounded-xl border border-amber-300 space-y-1">
                                <p className="text-xs text-muted-foreground">
                                  คะแนนสะสมเกียรติยศ {profile.honorXp.toLocaleString('th-TH')} คะแนน
                                </p>
                                <span className="inline-block text-xs font-extrabold text-amber-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-full">
                                  👑 {profile.heroTitle}
                                </span>
                              </div>

                              <div className="flex flex-col items-center space-y-1 pt-1">
                                <div className="p-2 bg-card rounded-lg border border-border">
                                  <QRCode
                                    value={`${window.location.origin}/virtue-bank/${student.student_code || student.id}`}
                                    size={68}
                                    className="h-16 w-16"
                                  />
                                </div>
                                <span className="text-xs text-muted-foreground font-medium">
                                  สแกนตรวจสอบประวัติธนาคารความดี
                                </span>
                              </div>
                            </div>

                            <div className="flex gap-2.5 justify-center pt-1">
                              <Button
                                onClick={() => {
                                  const slug = student.student_code || student.id;
                                  void navigator.clipboard.writeText(
                                    `${window.location.origin}/virtue-bank/${slug}`,
                                  );
                                  toast({
                                    title: 'คัดลอกลิงก์สำเร็จ 🌟',
                                    description: 'คัดลอกลิงก์ประวัติธนาคารความดีไปยังคลิปบอร์ดแล้ว',
                                  });
                                }}
                                className="flex-1 rounded-xl font-bold bg-primary hover:bg-primary/90 text-primary-foreground"
                              >
                                <Share2 className="w-4 h-4 mr-1.5" /> คัดลอกลิงก์แชร์
                              </Button>
                              <Button
                                onClick={() => setShowCertDialog(false)}
                                variant="outline"
                                className="rounded-xl font-bold"
                              >
                                ปิด
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                  </Card>
                </div>

                {/* RIGHT BLOCK: Badges, Classroom Goal, Privileges, Recent Deeds */}
                <div className="lg:col-span-3 space-y-5 order-3">
                  {/* Badges */}
                  <Card className="border border-border shadow-sm rounded-2xl overflow-hidden bg-card">
                    <CardHeader className="pb-3 bg-muted/30 border-b border-border">
                      <CardTitle className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-600" />
                        เข็มกลัดรางวัลความดี
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground">
                        เหรียญที่ปลดล็อกตามภารกิจสำเร็จ
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2.5 max-h-[320px] overflow-y-auto pt-4">
                      {profile.badges.map((badge) => (
                        <div
                          key={badge.id}
                          className={cn(
                            'flex items-center gap-3 p-2.5 rounded-xl border',
                            badge.unlocked
                              ? 'bg-amber-50/70 border-amber-300'
                              : 'bg-muted/30 border-border',
                          )}
                        >
                          <div
                            className={cn(
                              'w-10 h-10 rounded-full flex items-center justify-center text-lg border shrink-0',
                              badge.unlocked
                                ? 'bg-amber-100 border-amber-300'
                                : 'bg-muted border-border text-muted-foreground',
                            )}
                          >
                            {badge.unlocked ? badge.icon : <Lock className="w-4 h-4" />}
                          </div>

                          <div className="flex-1 min-w-0 space-y-0.5">
                            <div className="flex justify-between items-center gap-1">
                              <h4
                                className={cn(
                                  'text-xs font-bold truncate',
                                  badge.unlocked ? 'text-foreground' : 'text-muted-foreground',
                                )}
                              >
                                {badge.name}
                              </h4>
                              <span className="text-xs font-bold text-muted-foreground tabular-nums shrink-0">
                                {badge.progress}/{badge.target}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground leading-snug line-clamp-2">
                              {badge.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Classroom Goal */}
                  <Card className="border border-border shadow-sm rounded-2xl overflow-hidden bg-card">
                    <CardHeader className="pb-3 bg-muted/30 border-b border-border">
                      <CardTitle className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                        <Target className="w-4 h-4 text-primary" />
                        เป้าหมายความสามัคคีห้องเรียน
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground">
                        พลังร่วมมือของห้อง {student.class}
                        {student.room ? `/${student.room}` : ''}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-4">
                      {classGoal ? (
                        <>
                          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-0.5">
                            <span className="text-xs font-bold text-emerald-900 block">
                              รางวัลเป้าหมายร่วมกัน
                            </span>
                            <span className="text-sm font-extrabold text-foreground">
                              {classGoal.reward || 'รางวัลฉลองชัยความประพฤติ 🏆'}
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex justify-between text-xs font-bold text-muted-foreground tabular-nums">
                              <span>ความคืบหน้าห้อง</span>
                              <span className="text-primary">
                                {classXp.toLocaleString('th-TH')}/{classGoal.target_xp.toLocaleString('th-TH')}
                              </span>
                            </div>
                            <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full"
                                style={{
                                  width: `${Math.min(100, Math.round((classXp / classGoal.target_xp) * 100))}%`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
                            <span className="font-semibold text-muted-foreground">
                              ส่วนร่วมของฉัน
                            </span>
                            <span className="font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-md tabular-nums">
                              {synergyContributionPercent}%
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="text-center py-4 space-y-1.5">
                          <span className="text-xl">🤝</span>
                          <p className="text-xs text-muted-foreground">
                            คุณครูประจำชั้นยังไม่ได้ตั้งเป้าหมายคะแนนความดีร่วมกัน
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Classroom Privileges */}
                  <Card className="border border-bank-virtue-border shadow-sm rounded-2xl overflow-hidden bg-card">
                    <CardHeader className="pb-3 bg-bank-virtue-soft/60 border-b border-bank-virtue-border">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <CardTitle className="text-sm font-extrabold text-bank-virtue-ink flex items-center gap-1.5">
                          <Ticket className="w-4 h-4 text-bank-virtue" />
                          คูปองสิทธิ์พิเศษในห้องเรียน
                        </CardTitle>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-bank-virtue text-bank-virtue-foreground tabular-nums">
                          พร้อมแลก {availablePoints}
                        </span>
                      </div>
                      <CardDescription className="text-xs text-bank-virtue-ink/80">
                        แลกสิทธิ์พิเศษด้วยคะแนนพร้อมแลก (ไม่ลดเกียรติยศ)
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-4">
                      {/* Active vouchers */}
                      {studentPrivileges.filter((p) => p.status === 'active').length > 0 && (
                        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                          <span className="text-xs font-bold text-emerald-900 flex items-center gap-1">
                            <PackageCheck className="w-4 h-4 text-emerald-700" />
                            คูปองพร้อมใช้ ({studentPrivileges.filter((p) => p.status === 'active').length} ใบ)
                          </span>
                          <div className="space-y-1.5">
                            {studentPrivileges
                              .filter((p) => p.status === 'active')
                              .map((v) => (
                                <div
                                  key={v.id}
                                  className="flex items-center justify-between gap-2 bg-card p-2 rounded-lg border border-emerald-200 text-xs"
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span>{v.classroom_privileges?.icon || '🎟️'}</span>
                                    <span className="font-bold text-foreground truncate">
                                      {v.classroom_privileges?.title || 'คูปองห้องเรียน'}
                                    </span>
                                  </div>
                                  <Badge className="bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold shrink-0">
                                    แสดงต่อครู
                                  </Badge>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}

                      {/* Available Privileges */}
                      {classroomPrivileges.filter((p) => p.is_active).length > 0 ? (
                        <div className="space-y-2 max-h-[280px] overflow-y-auto pr-0.5">
                          {classroomPrivileges
                            .filter((p) => p.is_active)
                            .map((p) => {
                              const canAfford = availablePoints >= p.virtue_points_cost;
                              const isOutOfStock = p.stock !== null && p.stock <= 0;

                              return (
                                <div
                                  key={p.id}
                                  className={cn(
                                    'p-2.5 rounded-xl border flex items-center justify-between gap-2',
                                    canAfford && !isOutOfStock
                                      ? 'bg-muted/30 border-bank-virtue-border hover:bg-bank-virtue-soft/50'
                                      : 'bg-muted/20 border-border opacity-70',
                                  )}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-xl p-1.5 rounded-lg bg-card border border-border shrink-0">
                                      {p.icon || '🎟️'}
                                    </span>
                                    <div className="min-w-0">
                                      <h4 className="text-xs font-bold text-foreground truncate">
                                        {p.title}
                                      </h4>
                                      <span className="text-xs font-bold text-bank-virtue-ink tabular-nums">
                                        ใช้ {p.virtue_points_cost} คะแนน
                                        {p.stock !== null && ` · เหลือ ${p.stock}`}
                                      </span>
                                    </div>
                                  </div>

                                  <Button
                                    size="sm"
                                    disabled={!canAfford || isOutOfStock}
                                    onClick={() => {
                                      setConfirmStudentCode('');
                                      setRedeemingPrivilege(p);
                                    }}
                                    className={cn(
                                      'h-8 text-xs font-bold rounded-lg px-3 shrink-0',
                                      canAfford && !isOutOfStock
                                        ? 'bg-bank-virtue text-bank-virtue-foreground hover:bg-bank-virtue/90'
                                        : 'bg-muted text-muted-foreground',
                                    )}
                                  >
                                    {isOutOfStock ? 'หมด' : !canAfford ? 'ไม่พอ' : 'แลกสิทธิ์'}
                                  </Button>
                                </div>
                              );
                            })}
                        </div>
                      ) : (
                        <div className="text-center py-4 space-y-1">
                          <span className="text-xl">🎟️</span>
                          <p className="text-xs text-muted-foreground">
                            ยังไม่มีรายการคูปองสิทธิ์พิเศษเปิดให้แลกในห้องนี้
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Recent Deeds Feed */}
                  <Card className="border border-border shadow-sm rounded-2xl overflow-hidden bg-card">
                    <CardHeader className="pb-3 bg-muted/30 border-b border-border">
                      <CardTitle className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                        <HeartHandshake className="w-4 h-4 text-primary" />
                        ความดีล่าสุด
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground">
                        รายการบันทึกล่าสุดในปีการศึกษา {profile.academicYear}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                      {profile.timeline.length > 0 ? (
                        <div className="divide-y divide-border max-h-[360px] overflow-y-auto">
                          {profile.timeline.slice(0, 8).map((item) => {
                            const kind = getConductTimelineKind({
                              type: item.type,
                              category: item.category,
                              is_reward_deduction: item.isRewardDeduction,
                            });
                            const meta = conductService.getConductCategoryMeta(
                              kind === 'reward' ? 'reward' : item.category,
                            );
                            return (
                              <div
                                key={item.id}
                                className="p-3 hover:bg-muted/30 transition-colors space-y-1.5"
                              >
                                <div className="flex justify-between items-start gap-2">
                                  <span
                                    className={cn(
                                      'text-xs font-bold px-2 py-0.5 rounded-md border',
                                      kind === 'reward'
                                        ? 'bg-bank-virtue-soft text-bank-virtue-ink border-bank-virtue-border'
                                        : meta.color,
                                    )}
                                  >
                                    {kind === 'reward'
                                      ? 'ใช้คะแนนแลกรางวัล/คูปอง 🎁'
                                      : meta.label || item.category}
                                  </span>
                                  <span className="text-xs text-muted-foreground font-medium shrink-0">
                                    {new Date(item.date).toLocaleDateString('th-TH', {
                                      day: 'numeric',
                                      month: 'short',
                                    })}
                                  </span>
                                </div>
                                <p className="text-xs font-bold text-foreground line-clamp-2 leading-snug">
                                  {item.title ||
                                    (kind === 'reward'
                                      ? 'ใช้คะแนนแลกรางวัล/คูปอง'
                                      : kind === 'deduct'
                                        ? 'บันทึกพฤติกรรมที่ต้องปรับปรุง'
                                        : 'ทำความดีสนับสนุนโรงเรียน')}
                                </p>
                                <div className="flex justify-between items-center text-xs">
                                  <span className="text-muted-foreground">
                                    {kind === 'reward' ? 'ไม่ลดเกียรติยศ' : 'บันทึกความประพฤติ'}
                                  </span>
                                  <span
                                    className={cn(
                                      'font-extrabold tabular-nums',
                                      kind === 'add'
                                        ? 'text-emerald-700'
                                        : kind === 'reward'
                                          ? 'text-bank-virtue-ink'
                                          : 'text-destructive',
                                    )}
                                  >
                                    {kind === 'add'
                                      ? `+${item.xp}`
                                      : kind === 'reward'
                                        ? `ใช้ ${item.xp}`
                                        : `-${item.xp}`}{' '}
                                    คะแนน
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-center py-6 text-muted-foreground text-xs font-semibold">
                          ยังไม่มีบันทึกการทำความดีในช่วงนี้
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* PRIVILEGE REDEMPTION CONFIRMATION DIALOG */}
      <Dialog
        open={!!redeemingPrivilege}
        onOpenChange={(open) => {
          if (!open) {
            setRedeemingPrivilege(null);
            setConfirmStudentCode('');
          }
        }}
      >
        <DialogContent className="sm:max-w-[420px] rounded-2xl bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-foreground text-center">
              ยืนยันการแลกคูปองสิทธิ์พิเศษ 🎟️
            </DialogTitle>
            <DialogDescription className="text-xs text-center text-muted-foreground">
              ระบบจะหักเฉพาะคะแนนความดีพร้อมแลก และไม่ลดคะแนนสะสมเกียรติยศของคุณ
            </DialogDescription>
          </DialogHeader>

          {redeemingPrivilege && (
            <div className="p-4 rounded-xl bg-bank-virtue-soft border border-bank-virtue-border text-center space-y-2 my-2">
              <span className="text-4xl block">{redeemingPrivilege.icon || '🎟️'}</span>
              <h3 className="text-sm font-extrabold text-foreground">{redeemingPrivilege.title}</h3>
              <p className="text-xs text-muted-foreground">{redeemingPrivilege.description}</p>
              <div className="pt-1 flex justify-center">
                <Badge className="bg-bank-virtue text-bank-virtue-foreground font-bold text-xs tabular-nums">
                  ใช้ {redeemingPrivilege.virtue_points_cost} คะแนนพร้อมแลก
                </Badge>
              </div>
            </div>
          )}

          <div className="space-y-1.5 py-1">
            <Label htmlFor="confirm-student-code" className="text-xs font-bold text-foreground">
              ยืนยันรหัสประจำตัวนักเรียน
            </Label>
            <Input
              id="confirm-student-code"
              type="text"
              inputMode="numeric"
              value={confirmStudentCode}
              onChange={(e) => setConfirmStudentCode(e.target.value)}
              placeholder="กรอกรหัสนักเรียนเพื่อยืนยันสิทธิ์"
              disabled={isRedeeming}
              className="rounded-xl text-center font-bold tracking-widest"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setRedeemingPrivilege(null);
                setConfirmStudentCode('');
              }}
              disabled={isRedeeming}
              className="flex-1 rounded-xl font-bold"
            >
              ยกเลิก
            </Button>
            <Button
              onClick={handleRedeem}
              disabled={isRedeeming || !confirmStudentCode.trim()}
              className="flex-1 rounded-xl font-bold bg-bank-virtue text-bank-virtue-foreground hover:bg-bank-virtue/90"
            >
              {isRedeeming ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin mr-1.5" /> กำลังแลกสิทธิ์...
                </>
              ) : (
                'ยืนยันการแลก 🌟'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
