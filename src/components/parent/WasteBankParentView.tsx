import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import QRCode from 'react-qr-code';
import {
  Recycle,
  QrCode,
  Gift,
  History,
  Sparkles,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Plus,
  Minus,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { NoDataIllustration } from '@/components/ui/empty-illustrations';
import { useToast } from '@/hooks/use-toast';
import { useActiveChild } from '@/hooks/useActiveChild';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { RewardCostDisplay } from '@/components/rewards/RewardCostDisplay';
import { RewardRedemptionBreakdown } from '@/components/rewards/RewardRedemptionBreakdown';
import { maxAffordableQuantity } from '@/components/rewards/reward-cost';
import { BankTabBar, type BankTabItem } from '@/components/bank';
import { canAffordDualWalletReward } from '@/lib/wasteBankHelpers';
import { cn } from '@/lib/utils';
import {
  wasteSummaryService,
  wasteTransactionsService,
  rewardsService,
  rewardClaimsService,
  wasteCategoriesService,
} from '@/services/waste-bank.service';
import type {
  WasteStudentSummary,
  WasteTransaction,
  Reward,
  RewardClaim,
  WasteCategory,
  StudentBalanceLookup,
} from '@/services/waste-bank.service';
import { formatThaiDateFull } from '@/lib/thaiDate';

interface Props {
  studentId: string;
  studentName?: string | null;
}

type TabId = 'overview' | 'rewards' | 'history' | 'claims';

type ParentRewardClaim = Omit<RewardClaim, 'rewards'> & {
  rewards?: { image_url: string | null } | null;
};

const CLAIM_ERROR_MAP: Record<string, string> = {
  STUDENT_NOT_FOUND: 'ไม่พบข้อมูลรหัสนักเรียนในระบบ กรุณาติดต่อคุณครูประจำชั้น',
  REWARD_UNAVAILABLE: 'รางวัลนี้ปิดให้บริการชั่วคราว',
  INSUFFICIENT_POINTS: 'แต้มไม่เพียงพอสำหรับแลกรางวัลนี้',
  INSUFFICIENT_WASTE_POINTS: 'แต้มธนาคารขยะไม่เพียงพอสำหรับแลกรางวัลนี้',
  INSUFFICIENT_VIRTUE_POINTS: 'คะแนนความดีพร้อมแลกไม่เพียงพอสำหรับแลกรางวัลนี้',
  OUT_OF_STOCK: 'ของรางวัลหมดสต็อกแล้ว',
  INVALID_QUANTITY: 'จำนวนที่ต้องการแลกไม่ถูกต้อง',
};

function mapClaimError(message: string | undefined): string {
  if (!message) return 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';
  for (const key of Object.keys(CLAIM_ERROR_MAP)) {
    if (message.includes(key)) return CLAIM_ERROR_MAP[key];
  }
  return message;
}

export const WasteBankParentView = ({ studentId, studentName }: Props) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { activeChild, loading: childLoading } = useActiveChild();
  const [tab, setTab] = useState<TabId>('overview');
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [claimTarget, setClaimTarget] = useState<Reward | null>(null);
  const [claimQuantity, setClaimQuantity] = useState(1);

  const query = useQuery({
    queryKey: ['waste-bank', 'parent', studentId],
    queryFn: async () => {
      const [s, t, r, c, cats] = await Promise.all([
        wasteSummaryService.getForStudent(studentId),
        wasteTransactionsService.getByStudent(studentId),
        rewardsService.getActive(),
        rewardClaimsService.listForStudent(studentId),
        wasteCategoriesService.getActive(),
      ]);
      return {
        summary: (s.data as WasteStudentSummary | null) ?? null,
        transactions: (t.data as WasteTransaction[] | null) ?? [],
        rewards: (r.data as Reward[] | null) ?? [],
        claims: (c.data as ParentRewardClaim[] | null) ?? [],
        categories: (cats.data as WasteCategory[] | null) ?? [],
      };
    },
    enabled: Boolean(studentId),
  });

  const summary = query.data?.summary ?? null;
  const transactions = query.data?.transactions ?? [];
  const rewards = query.data?.rewards ?? [];
  const claims = useMemo(() => query.data?.claims ?? [], [query.data?.claims]);
  const categories = query.data?.categories ?? [];

  const matchedChild = activeChild?.id === studentId ? activeChild : null;
  const studentCode = (matchedChild?.student_code ?? summary?.student_code ?? '').trim();
  const hasStudentCode = studentCode.length > 0;
  const displayName = studentName ?? matchedChild?.name ?? summary?.full_name ?? 'นักเรียน';
  const displayPhotoUrl = matchedChild?.photo_url ?? summary?.photo_url ?? null;

  const balanceQuery = useQuery({
    queryKey: ['parent-waste-balance', studentCode],
    queryFn: async () => {
      const { data, error } = await rewardClaimsService.lookupStudent(studentCode);
      if (error) throw error;
      if (!data) return null;
      const row = Array.isArray(data) ? data[0] : data;
      return (row as StudentBalanceLookup | undefined) ?? null;
    },
    enabled: hasStudentCode,
  });

  const dualBalance = balanceQuery.data ?? null;
  const wasteAvailable = dualBalance?.waste_points_available ?? summary?.available_points ?? 0;
  const virtueAvailable = dualBalance?.virtue_points_available ?? 0;
  const hasDualBalance = Boolean(dualBalance);

  const claimMutation = useMutation({
    mutationFn: async ({ reward, quantity }: { reward: Reward; quantity: number }) => {
      if (!studentCode) {
        throw new Error('STUDENT_NOT_FOUND');
      }
      setClaimingId(reward.id);
      const { error } = await rewardClaimsService.claimByCode(studentCode, reward.id, quantity);
      if (error) throw error;
      return { reward, quantity };
    },
    onSuccess: ({ reward, quantity }) => {
      setClaimingId(null);
      toast({
        title: 'ส่งคำขอแลกแล้ว',
        description: `ขอแลก "${reward.name}"${quantity > 1 ? ` ×${quantity}` : ''} เรียบร้อย รอครูอนุมัติ`,
      });
      void queryClient.invalidateQueries({ queryKey: ['waste-bank', 'parent', studentId] });
      void queryClient.invalidateQueries({ queryKey: ['parent-waste-balance'] });
      void queryClient.invalidateQueries({ queryKey: ['waste-student-summaries'] });
      void queryClient.invalidateQueries({ queryKey: ['waste-student-statement'] });
      void queryClient.invalidateQueries({ queryKey: ['rewards'] });
      void queryClient.invalidateQueries({ queryKey: ['top-heroes'] });
      void queryClient.invalidateQueries({ queryKey: ['student-three-banks'] });
    },
    onError: (error: Error) => {
      setClaimingId(null);
      toast({
        title: 'ส่งคำขอไม่สำเร็จ',
        description: mapClaimError(error.message),
        variant: 'destructive',
      });
    },
  });

  const qrValue = `kampai-student:${studentId}`;

  const pendingClaimsCount = useMemo(
    () => claims.filter((c) => c.status === 'pending').length,
    [claims],
  );

  const tabs: ReadonlyArray<BankTabItem<TabId>> = [
    { value: 'overview', label: 'ภาพรวม', icon: Sparkles },
    { value: 'rewards', label: 'รางวัล', icon: Gift },
    { value: 'history', label: 'ประวัติฝากขยะ', shortLabel: 'ฝากขยะ', icon: History },
    { value: 'claims', label: 'ประวัติแลกรางวัล', shortLabel: 'แลกรางวัล', icon: Clock, badge: pendingClaimsCount || null },
  ];

  const missingCodeNotice = !query.isLoading && !childLoading && !hasStudentCode ? (
    <div className="flex items-start gap-2.5 rounded-xl border border-bank-savings-border bg-bank-savings-soft p-3.5 text-xs text-bank-savings-ink">
      <AlertTriangle className="w-4 h-4 shrink-0 text-bank-savings mt-0.5" />
      <span>
        นักเรียนคนนี้ยังไม่มีรหัสนักเรียนในระบบ กรุณาติดต่อคุณครูประจำชั้นเพื่อกำหนดรหัสนักเรียนก่อนทำรายการแลกรางวัล
      </span>
    </div>
  ) : null;

  const balanceUnavailableNotice =
    hasStudentCode && !balanceQuery.isLoading && (balanceQuery.isError || (balanceQuery.isFetched && !hasDualBalance)) ? (
      <div className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-destructive">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          ไม่สามารถตรวจสอบยอดแต้มขยะและคะแนนความดีพร้อมแลกได้ในขณะนี้ กรุณาลองใหม่อีกครั้งหรือติดต่อคุณครู
        </span>
      </div>
    ) : null;

  const maxTargetQty = useMemo(() => {
    if (!claimTarget || !dualBalance) return 1;
    return Math.max(1, maxAffordableQuantity(claimTarget, dualBalance));
  }, [claimTarget, dualBalance]);

  const targetEligibility = useMemo(() => {
    if (!claimTarget) return null;
    return canAffordDualWalletReward(
      { wasteAvailable, virtueAvailable },
      claimTarget,
      claimQuantity,
    );
  }, [claimTarget, wasteAvailable, virtueAvailable, claimQuantity]);

  return (
    <div className="space-y-6">
      {/* Hero: QR + Dual-Wallet Points */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-1 border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 text-foreground">
              <QrCode className="w-4 h-4 text-bank-waste" /> QR นักเรียน
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-3">
            <div className="bg-card border border-border p-3 rounded-lg">
              <QRCode value={qrValue} size={160} />
            </div>
            <p className="text-xs text-muted-foreground text-center">
              ให้ครูสแกนเพื่อฝากขยะหรือบันทึกรายการ
            </p>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 border-border border-t-4 border-t-bank-waste bg-card">
          <CardContent className="p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-muted-foreground text-sm min-w-0">
                <PersonAvatar
                  name={displayName}
                  photoUrl={displayPhotoUrl}
                  size="md"
                  className="ring-2 ring-bank-waste-border shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground truncate">
                    <Recycle className="w-4 h-4 text-bank-waste shrink-0" />
                    <span className="truncate">สรุปสำหรับ {displayName}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {hasStudentCode
                      ? `รหัสนักเรียน ${studentCode}`
                      : query.isLoading || childLoading
                        ? 'กำลังตรวจสอบรหัสนักเรียน...'
                        : 'ยังไม่มีรหัสนักเรียน'}
                  </div>
                </div>
              </div>
              {dualBalance?.virtue_academic_year && (
                <Badge variant="outline" className="bg-muted text-foreground border-border text-xs">
                  ปีการศึกษา {dualBalance.virtue_academic_year}
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
              <Stat label="ขยะรวม" value={`${Number(summary?.total_items ?? 0).toLocaleString('th-TH')} ชิ้น`} tone="neutral" />
              <Stat
                label="แต้มขยะสะสม"
                value={Number(dualBalance?.waste_points_earned ?? summary?.total_points_earned ?? 0).toLocaleString('th-TH')}
                tone="neutral"
              />
              <Stat
                label="ขยะพร้อมแลก"
                value={wasteAvailable.toLocaleString('th-TH')}
                tone="waste"
              />
              <Stat
                label="ความดีพร้อมแลก"
                value={hasStudentCode ? (balanceQuery.isLoading ? '...' : virtueAvailable.toLocaleString('th-TH')) : '—'}
                tone="virtue"
              />
            </div>

            {dualBalance && (
              <div className="text-xs text-muted-foreground space-y-1 rounded-xl bg-muted/50 border border-border p-3">
                {(dualBalance.waste_points_spent !== undefined || dualBalance.waste_points_pending !== undefined) && (
                  <p className="tabular-nums">
                    <strong className="text-bank-waste-ink">แต้มขยะ:</strong> สะสม {dualBalance.waste_points_earned}
                    {(dualBalance.waste_points_spent ?? 0) > 0 ? ` · ใช้แลกแล้ว ${dualBalance.waste_points_spent}` : ''}
                    {(dualBalance.waste_points_pending ?? 0) > 0 ? ` · รออนุมัติ ${dualBalance.waste_points_pending}` : ''}
                    {' '}→ คงเหลือพร้อมแลก <strong className="text-bank-waste-ink">{dualBalance.waste_points_available}</strong> แต้ม
                  </p>
                )}
                <p className="tabular-nums">
                  <strong className="text-bank-virtue-ink">คะแนนความดีปีการศึกษา {dualBalance.virtue_academic_year}:</strong> สะสมเกียรติยศ {dualBalance.virtue_points_earned} คะแนน
                  {dualBalance.virtue_points_spent > 0 ? ` · ใช้แลกแล้ว ${dualBalance.virtue_points_spent}` : ''}
                  {' '}— การแลกรางวัลใช้เฉพาะคะแนนพร้อมแลก ไม่ลดอันดับเกียรติยศ
                </p>
              </div>
            )}
            {missingCodeNotice}
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <BankTabBar
        value={tab}
        onValueChange={setTab}
        tabs={tabs}
        bank="waste"
        ariaLabel="เมนูธนาคารขยะสำหรับผู้ปกครอง"
      />

      {tab === 'overview' && (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4 sm:p-6 space-y-3">
              <h3 className="font-semibold text-foreground">วิธีใช้งาน</h3>
              <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                <li>นำขยะไปให้ครู → โชว์ QR จากหน้านี้</li>
                <li>ครูสแกน QR → บันทึกจำนวนและประเภทขยะ → แต้มเพิ่มอัตโนมัติ</li>
                <li>เลือกแลกรางวัลในแท็บ &quot;รางวัล&quot; → ตรวจสอบยอดแยกกระเป๋า → รอครูอนุมัติ</li>
              </ol>
            </CardContent>
          </Card>

          {categories.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-1.5">
                  <Recycle className="w-4 h-4 text-bank-waste" />
                  คะแนนขยะแต่ละประเภท
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2"
                    >
                      {cat.icon && <span className="text-lg leading-none">{cat.icon}</span>}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-foreground truncate">{cat.name}</div>
                        <div className="text-xs text-bank-waste-ink font-bold tabular-nums">
                          {cat.points_per_item} แต้ม/ชิ้น
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {tab === 'rewards' && (
        <div className="space-y-4">
          {missingCodeNotice}
          {balanceUnavailableNotice}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rewards.length === 0 ? (
              <div className="col-span-full">
                <EmptyState
                  variant="inline"
                  illustration={<NoDataIllustration />}
                  title="ยังไม่มีรางวัล"
                  description="รอครูเพิ่มรางวัลใหม่"
                />
              </div>
            ) : (
              rewards.map((r) => {
                const wasteCost = Number(r.waste_points_cost ?? r.points_cost ?? 0);
                const virtueCost = Number(r.virtue_points_cost ?? 0);
                const eligibility = canAffordDualWalletReward(
                  { wasteAvailable, virtueAvailable },
                  {
                    points_cost: r.points_cost,
                    waste_points_cost: wasteCost,
                    virtue_points_cost: virtueCost,
                    stock: r.stock,
                    is_active: r.is_active,
                  },
                  1,
                );
                const isClaimingThis = claimingId === r.id;
                const buttonDisabled =
                  !hasStudentCode ||
                  balanceQuery.isLoading ||
                  !hasDualBalance ||
                  !eligibility.eligible ||
                  claimMutation.isPending;

                let buttonLabel = 'แลกเลย';
                if (!hasStudentCode && !query.isLoading && !childLoading) {
                  buttonLabel = 'ต้องมีรหัสนักเรียน';
                } else if (balanceQuery.isLoading || (!hasStudentCode && (query.isLoading || childLoading))) {
                  buttonLabel = 'กำลังตรวจสอบแต้ม...';
                } else if (!hasDualBalance) {
                  buttonLabel = 'ไม่สามารถตรวจแต้มได้';
                } else if (isClaimingThis) {
                  buttonLabel = 'กำลังส่ง...';
                } else if (eligibility.reason === 'out_of_stock') {
                  buttonLabel = 'สินค้าหมด';
                } else if (eligibility.reason === 'inactive') {
                  buttonLabel = 'ปิดการแลก';
                } else if (eligibility.reason === 'insufficient_both') {
                  buttonLabel = `ขาดขยะ ${eligibility.missingWaste} · ความดี ${eligibility.missingVirtue}`;
                } else if (eligibility.reason === 'insufficient_waste') {
                  buttonLabel = `ขาดแต้มขยะอีก ${eligibility.missingWaste}`;
                } else if (eligibility.reason === 'insufficient_virtue') {
                  buttonLabel = `ขาดความดีอีก ${eligibility.missingVirtue}`;
                }

                return (
                  <Card key={r.id} className="overflow-hidden border-border flex flex-col">
                    <div className="aspect-video bg-muted overflow-hidden">
                      {r.image_url ? (
                        <img src={r.image_url} alt={r.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          <Gift className="w-12 h-12" />
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <h4 className="font-semibold text-foreground">{r.name}</h4>
                        {r.description && <p className="text-xs text-muted-foreground line-clamp-2">{r.description}</p>}
                      </div>
                      <div className="space-y-2.5 pt-2 border-t border-border/60">
                        <div className="flex items-center justify-between gap-2">
                          <RewardCostDisplay waste={wasteCost} virtue={virtueCost} />
                          <span className="text-xs text-muted-foreground shrink-0 tabular-nums">
                            {r.stock === null ? 'ไม่จำกัด' : `คงเหลือ ${r.stock}`}
                          </span>
                        </div>
                        <Button
                          className={cn(
                            'w-full min-h-10',
                            !buttonDisabled && 'bg-bank-waste hover:bg-bank-waste/90 text-bank-waste-foreground',
                          )}
                          disabled={buttonDisabled}
                          onClick={() => {
                            setClaimQuantity(1);
                            setClaimTarget(r);
                          }}
                        >
                          {buttonLabel}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <Card>
          <CardContent className="p-0">
            {transactions.length === 0 ? (
              <div className="text-center py-10 text-sm text-muted-foreground">ยังไม่มีประวัติ</div>
            ) : (
              <>
                {/* Mobile Stacked Cards (360x800) */}
                <div className="md:hidden divide-y divide-border">
                  {transactions.map((t) => (
                    <div key={t.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-semibold text-foreground truncate">
                          {t.waste_categories?.icon && <span className="mr-1">{t.waste_categories.icon}</span>}
                          {t.waste_categories?.name ?? '—'}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {formatThaiDateFull(t.transaction_date)}
                          {t.created_at
                            ? ` · ${new Date(t.created_at).toLocaleTimeString('th-TH', {
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: false,
                                timeZone: 'Asia/Bangkok',
                              })} น.`
                            : ''}
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className="text-sm font-extrabold text-bank-waste-ink">+{t.points_earned} แต้ม</div>
                        <div className="text-xs text-muted-foreground">{t.quantity} ชิ้น</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">วันที่</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">ประเภท</th>
                        <th className="text-right px-4 py-3 font-medium text-muted-foreground">จำนวน</th>
                        <th className="text-right px-4 py-3 font-medium text-muted-foreground">แต้ม</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((t) => (
                        <tr key={t.id} className="border-b border-border">
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                            <div>{formatThaiDateFull(t.transaction_date)}</div>
                            <div className="text-[10px] text-muted-foreground font-semibold mt-0.5">
                              {t.created_at
                                ? `${new Date(t.created_at).toLocaleTimeString('th-TH', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: false,
                                    timeZone: 'Asia/Bangkok',
                                  })} น.`
                                : '—'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-foreground">
                            {t.waste_categories?.icon && <span className="mr-1">{t.waste_categories.icon}</span>}
                            {t.waste_categories?.name ?? '—'}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">{t.quantity} ชิ้น</td>
                          <td className="px-4 py-3 text-right font-bold text-bank-waste-ink tabular-nums">+{t.points_earned}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'claims' && (
        <Card>
          <CardContent className="p-0">
            {claims.length === 0 ? (
              <div className="text-center py-10 text-sm text-muted-foreground">ยังไม่เคยแลกรางวัล</div>
            ) : (
              <>
                {/* Mobile Stacked Cards (360x800) */}
                <div className="md:hidden divide-y divide-border">
                  {claims.map((c) => {
                    const wasteUsed = Number(c.waste_points_used ?? c.points_used ?? 0);
                    const virtueUsed = Number(c.virtue_points_used ?? 0);
                    return (
                      <div key={c.id} className="p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {c.rewards?.image_url ? (
                              <img src={c.rewards.image_url} alt={c.reward_name} className="w-10 h-10 rounded object-cover shrink-0 border border-border" />
                            ) : (
                              <div className="w-10 h-10 rounded bg-muted flex items-center justify-center shrink-0">
                                <Gift className="w-5 h-5 text-muted-foreground" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-sm text-foreground truncate">{c.reward_name}</div>
                              <div className="text-xs text-muted-foreground">{formatThaiDateFull(c.claimed_at)}</div>
                            </div>
                          </div>
                          <ClaimStatusBadge status={c.status} />
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/60 text-xs">
                          <span className="text-muted-foreground">คะแนนที่ใช้</span>
                          <RewardCostDisplay waste={wasteUsed} virtue={virtueUsed} className="text-xs" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">วันที่</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">รางวัล</th>
                        <th className="text-right px-4 py-3 font-medium text-muted-foreground">แต้มที่ใช้</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">สถานะ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {claims.map((c) => {
                        const wasteUsed = Number(c.waste_points_used ?? c.points_used ?? 0);
                        const virtueUsed = Number(c.virtue_points_used ?? 0);
                        return (
                          <tr key={c.id} className="border-b border-border">
                            <td className="px-4 py-3 text-muted-foreground whitespace-nowrap text-xs">
                              {formatThaiDateFull(c.claimed_at)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                {c.rewards?.image_url && (
                                  <img src={c.rewards.image_url} alt={c.reward_name} className="w-8 h-8 rounded object-cover border border-border" />
                                )}
                                <span className="text-foreground">{c.reward_name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <RewardCostDisplay waste={wasteUsed} virtue={virtueUsed} className="justify-end text-xs" />
                            </td>
                            <td className="px-4 py-3">
                              <ClaimStatusBadge status={c.status} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Dual-Wallet Redemption ConfirmDialog with RewardRedemptionBreakdown */}
      <RedemptionConfirmDialog
        open={Boolean(claimTarget)}
        onOpenChange={(open) => {
          if (!open) setClaimTarget(null);
        }}
        reward={claimTarget}
        studentName={displayName}
        studentPhotoUrl={displayPhotoUrl}
        quantity={claimQuantity}
        maxQuantity={maxTargetQty}
        onQuantityChange={setClaimQuantity}
        wasteAvailable={wasteAvailable}
        virtueAvailable={virtueAvailable}
        virtueEarned={dualBalance?.virtue_points_earned}
        eligible={Boolean(targetEligibility?.eligible)}
        submitting={claimMutation.isPending}
        onConfirm={() => {
          if (!claimTarget || !studentCode || !targetEligibility?.eligible) return;
          const target = claimTarget;
          const qty = claimQuantity;
          setClaimTarget(null);
          claimMutation.mutate({ reward: target, quantity: qty });
        }}
      />
    </div>
  );
};

const ClaimStatusBadge = ({ status }: { status: RewardClaim['status'] }) => {
  if (status === 'pending') {
    return (
      <Badge variant="outline" className="bg-bank-savings-soft text-bank-savings-ink border-bank-savings-border gap-1 shrink-0">
        <Clock className="w-3 h-3" />
        รออนุมัติ
      </Badge>
    );
  }
  if (status === 'approved') {
    return (
      <Badge variant="outline" className="bg-bank-waste-soft text-bank-waste-ink border-bank-waste-border gap-1 shrink-0">
        <CheckCircle2 className="w-3 h-3" />
        อนุมัติแล้ว
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/40 gap-1 shrink-0">
      <XCircle className="w-3 h-3" />
      ปฏิเสธ
    </Badge>
  );
};

const RedemptionConfirmDialog = ({
  open,
  onOpenChange,
  reward,
  studentName,
  studentPhotoUrl,
  quantity,
  maxQuantity,
  onQuantityChange,
  wasteAvailable,
  virtueAvailable,
  virtueEarned,
  eligible,
  submitting,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reward: Reward | null;
  studentName: string;
  studentPhotoUrl: string | null;
  quantity: number;
  maxQuantity: number;
  onQuantityChange: (next: number) => void;
  wasteAvailable: number;
  virtueAvailable: number;
  virtueEarned?: number;
  eligible: boolean;
  submitting: boolean;
  onConfirm: () => void;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-md max-h-[92dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-foreground">
          <Gift className="w-5 h-5 text-bank-waste" />
          ยืนยันการขอแลกรางวัล
        </DialogTitle>
        <DialogDescription>
          ตรวจสอบจำนวนและยอดแต้มที่จะหักแยกตามกระเป๋าก่อนส่งคำขอให้ครูอนุมัติ
        </DialogDescription>
      </DialogHeader>

      {reward && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-3">
            <PersonAvatar name={studentName} photoUrl={studentPhotoUrl} size="sm" className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-xs text-muted-foreground">ขอแลกสำหรับ {studentName}</div>
              <div className="font-bold text-sm text-foreground truncate">{reward.name}</div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="parent-claim-qty" className="text-xs font-semibold text-foreground">
              จำนวนที่ต้องการแลก
              {reward.stock !== null && reward.stock !== undefined && (
                <span className="text-muted-foreground font-normal ml-1">(คงเหลือ {reward.stock} ชิ้น)</span>
              )}
            </Label>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-9 w-9"
                disabled={quantity <= 1 || submitting}
                onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
                aria-label="ลดจำนวน"
              >
                <Minus className="w-4 h-4" />
              </Button>
              <Input
                id="parent-claim-qty"
                type="number"
                inputMode="numeric"
                min={1}
                max={maxQuantity}
                value={quantity}
                disabled={submitting}
                onChange={(e) => {
                  const parsed = parseInt(e.target.value, 10);
                  if (Number.isNaN(parsed)) onQuantityChange(1);
                  else onQuantityChange(Math.max(1, Math.min(maxQuantity, parsed)));
                }}
                className="w-16 h-9 text-center font-bold tabular-nums"
              />
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-9 w-9"
                disabled={quantity >= maxQuantity || submitting}
                onClick={() => onQuantityChange(Math.min(maxQuantity, quantity + 1))}
                aria-label="เพิ่มจำนวน"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <RewardRedemptionBreakdown
            wasteUnitCost={Number(reward.waste_points_cost ?? reward.points_cost ?? 0)}
            virtueUnitCost={Number(reward.virtue_points_cost ?? 0)}
            quantity={quantity}
            wasteAvailable={wasteAvailable}
            virtueAvailable={virtueAvailable}
            virtueEarned={virtueEarned}
            stock={reward.stock}
          />
        </div>
      )}

      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
          ยกเลิก
        </Button>
        <Button
          type="button"
          onClick={onConfirm}
          disabled={!reward || !eligible || submitting}
          className="bg-bank-waste hover:bg-bank-waste/90 text-bank-waste-foreground"
        >
          {submitting ? 'กำลังส่ง...' : `ยืนยันแลกรางวัล${quantity > 1 ? ` ×${quantity}` : ''}`}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

const Stat = ({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'neutral' | 'waste' | 'virtue';
}) => (
  <div
    className={cn(
      'text-center rounded-xl border p-2.5',
      tone === 'waste' && 'bg-bank-waste-soft border-bank-waste-border',
      tone === 'virtue' && 'bg-bank-virtue-soft border-bank-virtue-border',
      tone === 'neutral' && 'bg-muted/40 border-border',
    )}
  >
    <div
      className={cn(
        'text-xl sm:text-2xl font-extrabold tabular-nums',
        tone === 'waste' && 'text-bank-waste-ink',
        tone === 'virtue' && 'text-bank-virtue-ink',
        tone === 'neutral' && 'text-foreground',
      )}
    >
      {value}
    </div>
    <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
  </div>
);
