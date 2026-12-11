import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  BarChart3,
  Gift,
  Search,
  Sparkles,
  History,
  Clock,
  CheckCircle2,
  XCircle,
  User,
  Globe2,
  QrCode,
  X,
  Recycle,
  Star,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import QRCode from 'react-qr-code';
import { rewardsService, rewardClaimsService } from '@/services/waste-bank.service';
import type { Reward, StudentBalanceLookup, StudentHistoryRow } from '@/services/waste-bank.service';
import { Badge } from '@/components/ui/badge';
import { RewardCard } from '@/components/rewards/RewardCard';
import { RewardClaimDialog } from '@/components/rewards/RewardClaimDialog';
import { cn } from '@/lib/utils';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { RewardCostDisplay } from '@/components/rewards/RewardCostDisplay';
import { BankWalletPill } from '@/components/bank';
import { getOptimizedImageUrl } from '@/utils/imageOptimization';
import {
  canAffordReward,
  compareRewardsByWalletCost,
  getRewardWalletKind,
  type RewardWalletKind,
} from '@/components/rewards/reward-cost';

function cleanThaiTitle(name: string | null): string | null {
  if (!name) return null;
  return name.trim().replace(/^(นาย|นางสาว|นาง|ดร\.|ครู|อาจารย์)\s*/, '');
}

type WalletFilter = 'all' | Exclude<RewardWalletKind, 'free'>;

export default function RewardsCatalog() {
  const [selected, setSelected] = useState<Reward | null>(null);
  const [claimOpen, setClaimOpen] = useState(false);
  const [balanceOpen, setBalanceOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeWallet, setActiveWallet] = useState<WalletFilter>('all');
  const [activeTeacherId, setActiveTeacherId] = useState<string | null | 'central'>(null);
  const [onlyAffordable, setOnlyAffordable] = useState(false);
  const [selectedClaimQr, setSelectedClaimQr] = useState<string | null>(null);
  // คงสถานะนักเรียนที่ตรวจแต้มแล้วเพื่อแสดงสิทธิ์แลกบนแคตตาล็อกและข้าม lookup ซ้ำ
  const [lookedUpCode, setLookedUpCode] = useState<string | null>(null);
  const [lookedUpStudent, setLookedUpStudent] = useState<StudentBalanceLookup | null>(null);

  const { data: rewards = [], isLoading } = useQuery({
    queryKey: ['rewards', 'active'],
    queryFn: async () => {
      const { data, error } = await rewardsService.getActive();
      if (error) throw error;
      return (data ?? []) as Reward[];
    },
  });

  const refreshLookedUpStudent = useCallback(async (codeToRefresh?: string | null) => {
    const targetCode = (codeToRefresh ?? lookedUpCode ?? '').trim();
    if (!targetCode) return;
    const { data, error } = await rewardClaimsService.lookupStudent(targetCode);
    if (error || !data) return;
    const rows = Array.isArray(data) ? data : [data];
    const row = rows[0] ?? null;
    if (row && row.student_id) {
      setLookedUpStudent(row as StudentBalanceLookup);
    }
  }, [lookedUpCode]);

  // Distinct categories from active rewards (sorted alphabetically)
  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const r of rewards) {
      if (r.category && r.category.trim()) set.add(r.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'th'));
  }, [rewards]);

  const teachers = useMemo(() => {
    const map = new Map<string, { id: string; name: string; photo_url: string | null }>();
    for (const r of rewards) {
      if (r.staff && r.owner_staff_id) {
        map.set(r.owner_staff_id, { id: r.owner_staff_id, name: r.staff.name, photo_url: r.staff.photo_url });
      } else if (r.administrators && r.owner_administrator_id) {
        map.set(r.owner_administrator_id, { id: r.owner_administrator_id, name: r.administrators.name, photo_url: r.administrators.photo_url });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'th'));
  }, [rewards]);

  // Filtered + sorted (separated wallet cost order — never sums waste + virtue)
  const filtered = useMemo(() => {
    let list = [...rewards];
    if (activeCategory !== null) {
      list = list.filter((r) => r.category === activeCategory);
    }
    if (activeWallet !== 'all') {
      list = list.filter((r) => getRewardWalletKind(r) === activeWallet);
    }
    if (activeTeacherId === 'central') {
      list = list.filter((r) => !r.owner_staff_id && !r.owner_administrator_id);
    } else if (activeTeacherId !== null) {
      list = list.filter((r) => r.owner_staff_id === activeTeacherId || r.owner_administrator_id === activeTeacherId);
    }
    if (onlyAffordable && lookedUpStudent) {
      list = list.filter((r) => canAffordReward(r, lookedUpStudent, 1));
    }
    return list.sort(compareRewardsByWalletCost);
  }, [rewards, activeCategory, activeWallet, activeTeacherId, onlyAffordable, lookedUpStudent]);

  const handleClaim = (reward: Reward) => {
    setSelected(reward);
    setClaimOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead
        title="แลกของรางวัล - ธนาคารขยะ"
        description="ใช้แต้มสะสมจากธนาคารขยะแลกของรางวัลจากทางโรงเรียน"
      />
      <SiteHeader />

      {/* max-w-7xl wrapper — Rule 14.11: ห้ามล้นกรอบ */}
      <div className="max-w-7xl mx-auto w-full bg-background flex-grow flex flex-col">
        {/* ── Compact Solid Hero (Rule 14.1 & 14.10) ────────────────────── */}
        <section className="bg-bank-waste text-bank-waste-foreground py-5 md:py-7">
          <div className="px-4">
            <Link
              to="/waste-bank"
              className="inline-flex items-center gap-1.5 text-bank-waste-foreground/85 hover:text-bank-waste-foreground text-xs md:text-sm mb-2 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              กลับไปธนาคารขยะ
            </Link>
            <h1 className="text-xl md:text-2xl lg:text-3xl font-bold leading-tight">
              <Gift className="inline w-5 h-5 md:w-6 md:h-6 mr-1.5 -mt-1" />
              แลกของรางวัลด้วยแต้มจากธนาคารขยะ
            </h1>
            <p className="text-xs md:text-sm text-bank-waste-foreground/85 mt-1.5 max-w-2xl">
              เก็บขยะ → สะสมแต้ม → แลกได้เอง · การแลกของรางวัลจะไม่ลดคะแนนความดีสะสมหรืออันดับของคุณในหอเกียรติยศ
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              <Button
                size="sm"
                onClick={() => setBalanceOpen(true)}
                className="bg-card text-bank-waste-ink hover:bg-card/90 font-semibold h-8 border border-bank-waste-border"
              >
                <Search className="w-3.5 h-3.5 mr-1.5" />
                {lookedUpStudent ? `ตรวจแต้ม / ประวัติ (${lookedUpStudent.full_name})` : 'ตรวจสอบแต้มของฉัน'}
              </Button>
              <Link to="/waste-bank/stats">
                <Button
                  size="sm"
                  variant="outline"
                  className="bg-transparent border-bank-waste-foreground/40 text-bank-waste-foreground hover:bg-bank-waste-foreground/15 hover:text-bank-waste-foreground h-8"
                >
                  <BarChart3 className="w-3.5 h-3.5 mr-1.5" />
                  ดูสถิติ
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* ── Looked-up Student Persistent Wallet Bar ───────────────────── */}
        {lookedUpStudent && (
          <section className="bg-bank-waste-soft border-b border-bank-waste-border px-4 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <PersonAvatar
                  name={lookedUpStudent.full_name}
                  photoUrl={lookedUpStudent.photo_url}
                  size="sm"
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-foreground truncate">
                    {lookedUpStudent.full_name}
                    {lookedUpStudent.class_name ? ` (${lookedUpStudent.class_name})` : ''}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <BankWalletPill bank="waste" value={lookedUpStudent.waste_points_available} label="ขยะพร้อมแลก" size="sm" />
                    <BankWalletPill bank="virtue" value={lookedUpStudent.virtue_points_available} label="ความดีพร้อมแลก" size="sm" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant={onlyAffordable ? 'default' : 'outline'}
                  className={cn(
                    'h-8 text-xs font-semibold',
                    onlyAffordable && 'bg-bank-waste text-bank-waste-foreground hover:bg-bank-waste/90',
                  )}
                  onClick={() => setOnlyAffordable((prev) => !prev)}
                >
                  เฉพาะที่แลกได้
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  onClick={() => setBalanceOpen(true)}
                >
                  ประวัติ/QR
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  aria-label="ล้างข้อมูลนักเรียนที่ตรวจสอบ"
                  onClick={() => {
                    setLookedUpStudent(null);
                    setLookedUpCode(null);
                    setOnlyAffordable(false);
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* ── Sticky Category + Wallet filter ───────────────────────────── */}
        <section className="sticky top-0 z-10 bg-background border-b border-border">
          <div
            className="px-4 py-2.5 overflow-x-auto scrollbar-hide"
          >
            <div className="flex items-center gap-2 min-w-max">
              <CategoryChip
                active={activeCategory === null}
                onClick={() => setActiveCategory(null)}
              >
                ทั้งหมด
              </CategoryChip>
              {categories.map((c) => (
                <CategoryChip
                  key={c}
                  active={activeCategory === c}
                  onClick={() => setActiveCategory(c)}
                >
                  {c}
                </CategoryChip>
              ))}
            </div>
          </div>

          {/* Wallet type chips (explicitly separate Waste vs Virtue wallets) */}
          <div className="px-4 pb-2.5 overflow-x-auto scrollbar-hide">
            <div className="flex items-center gap-1.5 min-w-max text-xs">
              <span className="font-semibold text-muted-foreground mr-1">กระเป๋าแต้ม:</span>
              {(
                [
                  { id: 'all', label: 'ทุกประเภทกระเป๋า', activeCls: 'bg-primary text-primary-foreground border-primary' },
                  { id: 'waste', label: 'แต้มขยะล้วน', icon: <Recycle className="w-3.5 h-3.5" />, activeCls: 'bg-bank-waste text-bank-waste-foreground border-bank-waste' },
                  { id: 'virtue', label: 'ความดีล้วน', icon: <Star className="w-3.5 h-3.5" />, activeCls: 'bg-bank-virtue text-bank-virtue-foreground border-bank-virtue' },
                  { id: 'mixed', label: 'ใช้ทั้ง 2 กระเป๋า', activeCls: 'bg-primary text-primary-foreground border-primary' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setActiveWallet(opt.id)}
                  className={cn(
                    'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap',
                    activeWallet === opt.id
                      ? cn(opt.activeCls, 'shadow-sm')
                      : 'bg-card text-foreground border-border hover:bg-muted/70',
                  )}
                >
                  {'icon' in opt ? opt.icon : null}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ── Teacher Filter Chips (Rule 14.13 PersonAvatar) ─────────────── */}
        <section className="bg-background border-b border-border pb-3 pt-2 px-4">
          <div className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-primary" /> คัดกรองตามครูผู้ดูแล:
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            <button
              onClick={() => setActiveTeacherId(null)}
              type="button"
              className={cn(
                'flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors border whitespace-nowrap',
                activeTeacherId === null
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                  : 'bg-card text-foreground hover:bg-muted/70 border-border',
              )}
            >
              <span>ครูทุกคน / ทั้งหมด</span>
            </button>
            <button
              onClick={() => setActiveTeacherId('central')}
              type="button"
              className={cn(
                'flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors border whitespace-nowrap',
                activeTeacherId === 'central'
                  ? 'bg-bank-virtue text-bank-virtue-foreground border-bank-virtue shadow-sm'
                  : 'bg-card text-foreground hover:bg-muted/70 border-border',
              )}
            >
              <Globe2 className="w-3.5 h-3.5" />
              <span>รางวัลกลาง</span>
            </button>
            {teachers.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTeacherId(t.id)}
                type="button"
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors border shrink-0 whitespace-nowrap',
                  activeTeacherId === t.id
                    ? 'bg-bank-waste text-bank-waste-foreground border-bank-waste shadow-sm'
                    : 'bg-card text-foreground hover:bg-muted/70 border-border',
                )}
              >
                <PersonAvatar
                  name={t.name}
                  photoUrl={t.photo_url}
                  size="xs"
                  className="w-5 h-5 shrink-0"
                />
                <span>ครู{cleanThaiTitle(t.name)}</span>
              </button>
            ))}
          </div>
        </section>

        {/* ── Single grid (sorted by separated wallet anchor cost) ───────── */}
        <main className="flex-1 px-4 py-5 md:py-6">
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="aspect-[3/4] rounded-2xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center space-y-2">
                <Gift className="w-10 h-10 mx-auto text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">
                  {onlyAffordable
                    ? 'ยังไม่มีรางวัลที่แต้มของคุณแลกได้ในตัวกรองนี้'
                    : activeCategory === null
                      ? 'ยังไม่มีของรางวัลตามตัวกรองที่เลือก'
                      : `ยังไม่มีรางวัลในหมวด "${activeCategory}"`}
                </p>
                {(activeCategory !== null || activeWallet !== 'all' || activeTeacherId !== null || onlyAffordable) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setActiveCategory(null);
                      setActiveWallet('all');
                      setActiveTeacherId(null);
                      setOnlyAffordable(false);
                    }}
                  >
                    ล้างตัวกรองทั้งหมด
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filtered.map((r, index) => (
                <RewardCard
                  key={r.id}
                  reward={r}
                  onClaim={handleClaim}
                  priority={index < 4}
                  student={lookedUpStudent}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      <Footer />

      <RewardClaimDialog
        reward={selected}
        open={claimOpen}
        onOpenChange={(v) => setClaimOpen(v)}
        initialCode={lookedUpCode ?? undefined}
        initialStudent={lookedUpStudent}
        onClaimed={() => {
          void refreshLookedUpStudent();
        }}
      />
      <BalanceCheckDialog
        open={balanceOpen}
        onOpenChange={setBalanceOpen}
        rewards={rewards}
        initialCode={lookedUpCode ?? ''}
        initialStudent={lookedUpStudent}
        onStudentResolved={(code, student) => {
          setLookedUpCode(code);
          setLookedUpStudent(student);
        }}
        onShowClaimQr={setSelectedClaimQr}
        onPickReward={(reward, code, student) => {
          setLookedUpCode(code);
          setLookedUpStudent(student);
          setSelected(reward);
          setBalanceOpen(false);
          setClaimOpen(true);
        }}
      />

      {/* Dialog for displaying QR Code for pending claim */}
      <Dialog open={!!selectedClaimQr} onOpenChange={(v) => !v && setSelectedClaimQr(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-primary" />
              รหัสอนุมัติของรางวัล
            </DialogTitle>
            <DialogDescription>
              ยื่นหน้าจอนี้ให้คุณครูสแกนเพื่ออนุมัติรับของรางวัลได้ทันที
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center p-6 space-y-4">
            {selectedClaimQr && (
              <div className="bg-card p-3.5 rounded-xl shadow-sm border border-border">
                <QRCode value={selectedClaimQr} size={180} />
              </div>
            )}
            <div className="text-xs text-muted-foreground text-center">
              * รหัสนี้ใช้สำหรับสแกนผ่านแอปพลิเคชันของคุณครูคำไผ่เท่านั้น
            </div>
          </div>
          <Button className="w-full" onClick={() => setSelectedClaimQr(null)}>
            ปิดหน้าต่าง
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── CategoryChip (inline) ──────────────────────────────────────────────────
function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      type="button"
      className={cn(
        'flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs md:text-sm font-medium transition-colors whitespace-nowrap',
        active
          ? 'bg-bank-waste text-bank-waste-foreground shadow-sm'
          : 'bg-muted text-foreground hover:bg-muted/70 border border-border',
      )}
    >
      {children}
    </button>
  );
}

// ─── Inline subcomponent: balance check (read-only lookup, no claim) ────────
function BalanceCheckDialog({
  open,
  onOpenChange,
  rewards,
  initialCode,
  initialStudent,
  onStudentResolved,
  onShowClaimQr,
  onPickReward,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rewards: Reward[];
  initialCode: string;
  initialStudent: StudentBalanceLookup | null;
  onStudentResolved: (code: string, student: StudentBalanceLookup) => void;
  onShowClaimQr: (qrValue: string) => void;
  /** เมื่อคลิก "แลกเลย" ใน eligible grid → เปิด RewardClaimDialog พร้อมข้ามขั้น lookup */
  onPickReward: (reward: Reward, code: string, student: StudentBalanceLookup) => void;
}) {
  const [code, setCode] = useState(initialCode);
  const [student, setStudent] = useState<StudentBalanceLookup | null>(initialStudent);
  const [history, setHistory] = useState<StudentHistoryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [goal, setGoal] = useState<{ rewardId: string; rewardName: string; wasteCost: number; virtueCost: number; imageUrl: string | null } | null>(null);
  const [showGoalSelector, setShowGoalSelector] = useState(false);

  const loadGoal = (trimmedCode: string) => {
    const savedGoal = localStorage.getItem(`kampai-goal:${trimmedCode}`);
    if (!savedGoal) {
      setGoal(null);
      return;
    }
    try {
      const parsed = JSON.parse(savedGoal) as { rewardId?: string };
      const rewardGoal = rewards.find((reward) => reward.id === parsed.rewardId);
      if (rewardGoal) {
        setGoal({
          rewardId: rewardGoal.id,
          rewardName: rewardGoal.name,
          wasteCost: rewardGoal.waste_points_cost,
          virtueCost: rewardGoal.virtue_points_cost,
          imageUrl: rewardGoal.image_url,
        });
      } else {
        setGoal(null);
      }
    } catch {
      setGoal(null);
    }
  };

  const handleLookup = async (overrideCode?: string) => {
    const trimmed = (overrideCode ?? code).trim();
    if (!trimmed) return;
    setLoading(true);
    setErr(null);
    setStudent(null);
    setHistory([]);
    const { data, error } = await rewardClaimsService.lookupStudent(trimmed);
    if (error) {
      setLoading(false);
      setErr(error.message ?? 'เกิดข้อผิดพลาด');
      return;
    }
    const rows = Array.isArray(data) ? data : data ? [data] : [];
    const row = rows[0] ?? null;
    if (!row || !row.student_id) {
      setLoading(false);
      setErr('ไม่พบนักเรียนที่ใช้รหัสนี้');
      return;
    }
    const resolved = row as StudentBalanceLookup;
    setStudent(resolved);
    onStudentResolved(trimmed, resolved);
    loadGoal(trimmed);

    const { data: hist } = await rewardClaimsService.getStudentHistory(trimmed, 30);
    setHistory((hist as StudentHistoryRow[]) ?? []);
    setLoading(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (v && initialCode && !history.length) {
          setCode(initialCode);
          if (initialStudent) {
            setStudent(initialStudent);
            loadGoal(initialCode);
          }
          void handleLookup(initialCode);
        }
        if (!v) {
          setErr(null);
          setShowGoalSelector(false);
        }
      }}
    >
      <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Search className="w-5 h-5 text-bank-waste" />
            ตรวจสอบแต้มของฉัน
          </DialogTitle>
          <DialogDescription>กรอกรหัสนักเรียนเพื่อดูแต้มคงเหลือและประวัติการแลก</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="balance-code">รหัสนักเรียน</Label>
            <div className="flex gap-2">
              <Input
                id="balance-code"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setErr(null);
                  setStudent(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && void handleLookup()}
                placeholder="เช่น 1234"
                autoFocus
              />
              <Button onClick={() => void handleLookup()} disabled={!code.trim() || loading}>
                {loading ? '...' : 'ตรวจ'}
              </Button>
            </div>
          </div>

          {student && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-bank-waste-soft border border-bank-waste-border">
                <div className="flex items-center gap-3">
                  <PersonAvatar name={student.full_name} photoUrl={student.photo_url} size="lg" className="ring-2 ring-bank-waste-border" />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-foreground truncate">{student.full_name}</div>
                    <div className="text-sm text-muted-foreground">{student.class_name ?? '—'}</div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-bank-waste-border pt-3">
                  <div className="bg-card p-2.5 rounded-lg border border-bank-waste-border text-center">
                    <div className="text-[11px] font-semibold text-bank-waste-ink inline-flex items-center justify-center gap-1">
                      <Recycle className="w-3.5 h-3.5 text-bank-waste" />
                      แต้มธนาคารขยะ
                    </div>
                    <div className="mt-1 text-base font-black text-bank-waste-ink tabular-nums">
                      {student.waste_points_available}{' '}
                      <span className="text-[10px] font-normal text-muted-foreground">พร้อมแลก</span>
                    </div>
                    <div className="text-[10px] text-muted-foreground tabular-nums">
                      สะสมตลอด {student.waste_points_earned}
                      {(student.waste_points_spent ?? 0) > 0 && ` · ใช้แล้ว ${student.waste_points_spent}`}
                      {(student.waste_points_pending ?? 0) > 0 && ` · รออนุมัติ ${student.waste_points_pending}`}
                    </div>
                  </div>
                  <div className="bg-card p-2.5 rounded-lg border border-bank-virtue-border text-center">
                    <div className="text-[11px] font-semibold text-bank-virtue-ink inline-flex items-center justify-center gap-1">
                      <Star className="w-3.5 h-3.5 text-bank-virtue" />
                      ความดี ({student.virtue_academic_year})
                    </div>
                    <div className="mt-1 text-base font-black text-bank-virtue-ink tabular-nums">
                      {student.virtue_points_available}{' '}
                      <span className="text-[10px] font-normal text-muted-foreground">พร้อมแลก</span>
                    </div>
                    <div className="text-[10px] text-muted-foreground tabular-nums">
                      สะสมเกียรติยศ {student.virtue_points_earned}
                    </div>
                  </div>
                </div>
                <div className="mt-2.5 p-2 rounded-lg bg-bank-virtue-soft border border-bank-virtue-border text-[11px] text-bank-virtue-ink flex items-start gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-bank-virtue shrink-0 mt-0.5" />
                  <span>
                    <strong>อุ่นใจได้:</strong> การแลกของรางวัลจะหักเฉพาะคะแนนความดีพร้อมแลกเท่านั้น โดยไม่ลดคะแนนสะสมเกียรติยศ ({student.virtue_points_earned}) หรืออันดับในหอเกียรติยศ
                  </span>
                </div>
              </div>

              {/* Goal Progress Section */}
              {goal ? (
                <div className="p-3.5 rounded-xl border border-dashed border-bank-savings-border bg-bank-savings-soft space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex gap-2 min-w-0">
                      {goal.imageUrl ? (
                        <img
                          src={getOptimizedImageUrl(goal.imageUrl, { width: 96, height: 96 })}
                          alt={goal.rewardName}
                          decoding="async"
                          loading="lazy"
                          className="w-9 h-9 rounded object-cover shrink-0 border border-border"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded bg-muted flex items-center justify-center shrink-0">
                          <Gift className="w-4 h-4 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-[10px] text-muted-foreground">เป้าหมายสะสม</div>
                        <div className="text-xs font-semibold text-foreground line-clamp-1">{goal.rewardName}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        localStorage.removeItem(`kampai-goal:${code.trim()}`);
                        setGoal(null);
                      }}
                      className="text-[10px] text-muted-foreground hover:text-destructive underline shrink-0"
                    >
                      ยกเลิก
                    </button>
                  </div>

                  {/* Progress bar */}
                  {(() => {
                    const rewardGoal = rewards.find((r) => r.id === goal.rewardId);
                    const isGoalMet = rewardGoal ? canAffordReward(rewardGoal, student) : false;
                    const ratios = [
                      goal.wasteCost > 0 ? student.waste_points_available / goal.wasteCost : 1,
                      goal.virtueCost > 0 ? student.virtue_points_available / goal.virtueCost : 1,
                    ];
                    const percent = Math.min(100, Math.round(Math.min(...ratios) * 100));
                    return (
                      <div className="space-y-1">
                        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                          <div
                            className={cn(
                              'h-full transition-all duration-500',
                              isGoalMet ? 'bg-bank-waste' : 'bg-bank-savings',
                            )}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="text-muted-foreground tabular-nums">
                            <RewardCostDisplay waste={goal.wasteCost} virtue={goal.virtueCost} /> ({percent}%)
                          </span>
                          <span className={cn('font-semibold', isGoalMet ? 'text-bank-waste-ink' : 'text-bank-savings-ink')}>
                            {isGoalMet ? '🎉 คะแนนถึงแล้ว แลกได้เลย!' : 'สะสมต่ออีกนิด'}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="space-y-2">
                  {showGoalSelector ? (
                    <div className="p-3 rounded-lg border border-border bg-card space-y-2">
                      <Label className="text-xs">เลือกเป้าหมายรางวัลของคุณ</Label>
                      <Select
                        onValueChange={(val) => {
                          const selectedReward = rewards.find((r) => r.id === val);
                          if (selectedReward) {
                            const goalData = {
                              rewardId: selectedReward.id,
                              rewardName: selectedReward.name,
                              wasteCost: selectedReward.waste_points_cost,
                              virtueCost: selectedReward.virtue_points_cost,
                              imageUrl: selectedReward.image_url,
                            };
                            localStorage.setItem(`kampai-goal:${code.trim()}`, JSON.stringify(goalData));
                            setGoal(goalData);
                            setShowGoalSelector(false);
                          }
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder="เลือกของรางวัล..." />
                        </SelectTrigger>
                        <SelectContent>
                          {rewards.map((r) => (
                            <SelectItem key={r.id} value={r.id} className="text-xs">
                              {r.name} (ขยะ {r.waste_points_cost} · ความดี {r.virtue_points_cost})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button size="sm" variant="ghost" className="w-full text-xs h-7" onClick={() => setShowGoalSelector(false)}>
                        ยกเลิก
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowGoalSelector(true)}
                      className="w-full py-2 border border-dashed border-border rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors flex items-center justify-center gap-1"
                    >
                      🎯 ตั้งเป้าหมายสะสมของรางวัล
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {student && (() => {
            const eligible = rewards
              .filter(
                (r) =>
                  r.is_active &&
                  canAffordReward(r, student) &&
                  (r.stock === null || r.stock === undefined || r.stock > 0),
              )
              .sort(compareRewardsByWalletCost);
            return (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Gift className="w-4 h-4 text-bank-waste" />
                  รางวัลที่คุณแลกได้เลย ({eligible.length})
                </div>
                {eligible.length === 0 ? (
                  <div className="text-xs text-center text-muted-foreground py-3 border border-dashed border-border rounded-lg">
                    ตอนนี้ยังไม่มีรางวัลที่แต้มของคุณแลกได้ — เก็บขยะเพิ่มอีกหน่อยนะ!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 max-h-[40vh] overflow-y-auto">
                    {eligible.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onPickReward(r, code.trim(), student)}
                        className="flex flex-col p-2 rounded-lg border border-bank-waste-border bg-bank-waste-soft/60 hover:bg-bank-waste-soft transition-colors text-left active:scale-95"
                      >
                        {r.image_url ? (
                          <img
                            src={getOptimizedImageUrl(r.image_url, { width: 240, height: 240 })}
                            alt={r.name}
                            className="w-full aspect-square rounded object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="w-full aspect-square rounded bg-muted flex items-center justify-center">
                            <Gift className="w-6 h-6 text-muted-foreground" />
                          </div>
                        )}
                        <div className="text-xs font-medium text-foreground truncate mt-1.5" title={r.name}>
                          {r.name}
                        </div>
                        <div className="flex items-center justify-between gap-1 mt-1">
                          <RewardCostDisplay waste={r.waste_points_cost} virtue={r.virtue_points_cost} className="text-[10px]" />
                          <span className="text-[10px] px-1.5 py-0.5 bg-bank-waste text-bank-waste-foreground rounded font-semibold">
                            แลกเลย
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {student && (
            <div className="space-y-2 max-h-[40vh] overflow-y-auto">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <History className="w-4 h-4 text-primary" />
                ประวัติการแลก ({history.length})
              </div>
              {history.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3 text-center">
                  ยังไม่มีการแลกรางวัล
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {history.map((h) => (
                    <li
                      key={h.claim_id}
                      className="flex items-center gap-2 p-2 rounded-lg border border-border bg-card"
                    >
                      {h.reward_image ? (
                        <img
                          src={getOptimizedImageUrl(h.reward_image, { width: 96, height: 96 })}
                          alt={h.reward_name}
                          className="w-9 h-9 rounded object-cover shrink-0"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded bg-muted flex items-center justify-center shrink-0">
                          <Gift className="w-4 h-4 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">{h.reward_name}</div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                          {h.waste_points_used > 0 ? <span>ขยะ −{h.waste_points_used} · เหลือ {h.waste_balance_after ?? '—'}</span> : null}
                          {h.virtue_points_used > 0 ? <span>ความดี −{h.virtue_points_used} · เหลือ {h.virtue_balance_after ?? '—'}</span> : null}
                          {h.academic_year && h.semester && (
                            <span>· เทอม {h.semester}/{h.academic_year}</span>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 flex items-center gap-1">
                        {h.status === 'pending' && (
                          <>
                            <Badge variant="outline" className="gap-1 text-[10px] border-bank-savings-border text-bank-savings-ink bg-bank-savings-soft">
                              <Clock className="w-3 h-3" /> รออนุมัติ
                            </Badge>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="w-7 h-7 p-0 text-bank-savings-ink hover:bg-bank-savings-soft"
                              onClick={() => onShowClaimQr(`kampai-claim:${h.claim_id}`)}
                              title="แสดง QR Code อนุมัติ"
                            >
                              <QrCode className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                        {h.status === 'approved' && (
                          <Badge variant="outline" className="gap-1 text-[10px] border-bank-waste-border text-bank-waste-ink bg-bank-waste-soft">
                            <CheckCircle2 className="w-3 h-3" /> สำเร็จ
                          </Badge>
                        )}
                        {h.status === 'rejected' && (
                          <Badge variant="outline" className="gap-1 text-[10px] border-destructive/40 text-destructive bg-destructive/10">
                            <XCircle className="w-3 h-3" /> ปฏิเสธ
                          </Badge>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {err && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/30 px-3 py-2 rounded-lg">
              {err}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
