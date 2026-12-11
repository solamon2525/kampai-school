import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, X, ClipboardCheck, Clock, CheckCircle2, XCircle, Globe2, User, QrCode, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthProvider';
import { rewardClaimsService } from '@/services/waste-bank.service';
import type { RewardClaim, RewardClaimStatus } from '@/services/waste-bank.service';
import { formatThaiDateFull } from '@/lib/thaiDate';
import { ClaimQRScanner } from './ClaimQRScanner';
import { AdminDirectRedeemDialog } from './AdminDirectRedeemDialog';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { RewardCostDisplay } from '@/components/rewards/RewardCostDisplay';
import { getOptimizedImageUrl } from '@/utils/imageOptimization';
import { getFirstName, speakThai } from '@/lib/thaiSpeech';

const STATUS_LABEL: Record<RewardClaimStatus, string> = {
  pending: 'รออนุมัติ',
  approved: 'อนุมัติแล้ว',
  rejected: 'ปฏิเสธ',
};

interface ClaimsApprovalProps {
  onAction?: () => void;
}

export const ClaimsApproval = ({ onAction }: ClaimsApprovalProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, staffId, administratorId } = useAuth();
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');
  const [claims, setClaims] = useState<RewardClaim[]>([]);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [showDirectRedeem, setShowDirectRedeem] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<RewardClaim | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchAll = useCallback(async () => {
    const { data, error } = filter === 'pending'
      ? await rewardClaimsService.listPending()
      : await rewardClaimsService.listAll();
    if (!error && data) setClaims(data as RewardClaim[]);
  }, [filter]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const handleActionCompleted = () => {
    fetchAll();
    void queryClient.invalidateQueries({ queryKey: ['rewards'] });
    void queryClient.invalidateQueries({ queryKey: ['rewards-stock-drift'] });
    void queryClient.invalidateQueries({ queryKey: ['waste-bank-showcase', 'public-results'] });
    void queryClient.invalidateQueries({ queryKey: ['conduct-scores'] });
    void queryClient.invalidateQueries({ queryKey: ['conduct-records'] });
    void queryClient.invalidateQueries({ queryKey: ['top-heroes'] });
    void queryClient.invalidateQueries({ queryKey: ['public-top-heroes'] });
    void queryClient.invalidateQueries({ queryKey: ['hall-of-fame-heroes'] });
    void queryClient.invalidateQueries({ queryKey: ['waste-student-summaries'] });
    void queryClient.invalidateQueries({ queryKey: ['waste-student-statement'] });
    void queryClient.invalidateQueries({ queryKey: ['waste-bank'] });
    void queryClient.invalidateQueries({ queryKey: ['parent-waste-balance'] });
    void queryClient.invalidateQueries({ queryKey: ['public-hero-profile'] });
    void queryClient.invalidateQueries({ queryKey: ['public-student-accumulated-score'] });
    void queryClient.invalidateQueries({ queryKey: ['student-three-banks'] });
    onAction?.();
  };

  const handleApprove = async (claim: RewardClaim) => {
    if (!user?.id) return;
    setProcessingId(claim.id);
    // v1.37.4: RPC อ่าน reviewer + approver จาก auth.uid() เอง — ไม่ต้องส่ง params
    const { error } = await rewardClaimsService.approve(claim.id);
    setProcessingId(null);
    if (error) {
      toast({ title: 'อนุมัติไม่สำเร็จ', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'อนุมัติสำเร็จ' });
      void speakThai([
        'อนุมัติมอบรางวัลสำเร็จ',
        `ชื่อ ${getFirstName(claim.students?.name ?? '')}`,
        `ได้รับรางวัล ${claim.reward_name}`,
      ]);
      handleActionCompleted();
    }
  };

  const openRejectDialog = (claim: RewardClaim) => {
    if (!user?.id) return;
    setRejectTarget(claim);
    setRejectReason('');
  };

  const handleConfirmReject = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!user?.id || !rejectTarget) return;
    const claimId = rejectTarget.id;
    const reason = rejectReason.trim() || undefined;
    setProcessingId(claimId);
    // v1.37.4: RPC อ่าน reviewer จาก auth.uid() + คืน stock อัตโนมัติ (idempotent)
    const { error } = await rewardClaimsService.reject(claimId, reason);
    setProcessingId(null);
    if (error) {
      toast({ title: 'ปฏิเสธไม่สำเร็จ', description: error.message, variant: 'destructive' });
    } else {
      setRejectTarget(null);
      setRejectReason('');
      toast({ title: 'ปฏิเสธคำขอสำเร็จ', description: 'คืน stock และคะแนนที่กันไว้ทั้งสองกระเป๋าแล้ว' });
      handleActionCompleted();
    }
  };

  const statusBadge = (s: RewardClaimStatus) => {
    if (s === 'pending') return <Badge variant="outline" className="bg-bank-savings-soft text-bank-savings-ink border-bank-savings-border gap-1"><Clock className="w-3 h-3" />{STATUS_LABEL[s]}</Badge>;
    if (s === 'approved') return <Badge variant="outline" className="bg-bank-waste-soft text-bank-waste-ink border-bank-waste-border gap-1"><CheckCircle2 className="w-3 h-3" />{STATUS_LABEL[s]}</Badge>;
    return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/40 gap-1"><XCircle className="w-3 h-3" />{STATUS_LABEL[s]}</Badge>;
  };

  const ownerBadge = (c: RewardClaim) => {
    const ownerStaff = c.rewards?.owner_staff_id ?? null;
    const ownerAdmin = c.rewards?.owner_administrator_id ?? null;
    if (!ownerStaff && !ownerAdmin) {
      return (
        <Badge variant="outline" className="gap-1 text-[10px] border-bank-virtue-border text-bank-virtue-ink bg-bank-virtue-soft">
          <Globe2 className="w-3 h-3" /> กลาง
        </Badge>
      );
    }
    const mine = (staffId && ownerStaff === staffId) || (administratorId && ownerAdmin === administratorId);
    return (
      <Badge variant="outline" className={`gap-1 text-[10px] ${mine ? 'border-bank-waste-border text-bank-waste-ink bg-bank-waste-soft' : ''}`}>
        <User className="w-3 h-3" /> {mine ? 'ของฉัน' : 'ของครู'}
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-muted-foreground text-sm">
          <ClipboardCheck className="w-4 h-4 text-bank-waste" /> อนุมัติหรือปฏิเสธคำขอแลกรางวัล
        </div>
        <div className="flex gap-2 items-center flex-wrap">
          <Button
            size="sm"
            onClick={() => setShowDirectRedeem(true)}
            className="gap-1.5 bg-bank-waste text-bank-waste-foreground hover:bg-bank-waste/90"
          >
            <Gift className="w-4 h-4" /> แลกรางวัลให้นักเรียน
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowScanner(true)}
            className="gap-1.5 border-bank-waste-border text-bank-waste-ink hover:bg-bank-waste-soft"
          >
            <QrCode className="w-4 h-4" /> สแกน QR อนุมัติ
          </Button>
          <Button size="sm" variant={filter === 'pending' ? 'default' : 'outline'} onClick={() => setFilter('pending')}>
            รออนุมัติ
          </Button>
          <Button size="sm" variant={filter === 'all' ? 'default' : 'outline'} onClick={() => setFilter('all')}>
            ทั้งหมด
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {claims.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-sm">
              {filter === 'pending' ? 'ไม่มีคำขอที่รออนุมัติของฉัน' : 'ยังไม่มีคำขอแลกรางวัล'}
            </div>
          ) : (
            <>
              {/* Mobile Stacked Cards (360x800) */}
              <div className="md:hidden divide-y divide-border">
                {claims.map((c) => (
                  <div key={c.id} className="p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PersonAvatar name={c.students?.name ?? 'ไม่ทราบชื่อ'} photoUrl={c.students?.photo_url} size="sm" className="shrink-0" />
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-foreground truncate">{c.students?.name ?? '—'}</div>
                          <div className="text-xs text-muted-foreground">
                            {c.students?.class ?? '—'} · {formatThaiDateFull(c.claimed_at)}
                          </div>
                        </div>
                      </div>
                      {statusBadge(c.status)}
                    </div>

                    <div className="flex items-center gap-2.5 rounded-lg bg-muted/40 border border-border p-2.5">
                      {c.rewards?.image_url ? (
                        <img
                          src={getOptimizedImageUrl(c.rewards.image_url, { width: 80, height: 80 })}
                          alt={c.reward_name}
                          decoding="async"
                          className="w-10 h-10 aspect-square rounded object-cover shrink-0 border border-border"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded bg-muted flex items-center justify-center shrink-0">
                          <Gift className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-semibold text-sm text-foreground truncate">{c.reward_name}</span>
                          {ownerBadge(c)}
                        </div>
                        <RewardCostDisplay waste={c.waste_points_used} virtue={c.virtue_points_used} className="text-xs" />
                      </div>
                    </div>

                    {c.status === 'pending' ? (
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive border-destructive/30 hover:bg-destructive/10 min-h-10 gap-1"
                          onClick={() => openRejectDialog(c)}
                          disabled={processingId === c.id}
                        >
                          <X className="w-4 h-4" /> ปฏิเสธ
                        </Button>
                        <Button
                          size="sm"
                          className="bg-bank-waste hover:bg-bank-waste/90 text-bank-waste-foreground min-h-10 gap-1"
                          onClick={() => void handleApprove(c)}
                          disabled={processingId === c.id}
                        >
                          <Check className="w-4 h-4" /> อนุมัติ
                        </Button>
                      </div>
                    ) : c.rejection_reason ? (
                      <p className="text-xs text-muted-foreground">เหตุผล: {c.rejection_reason}</p>
                    ) : null}
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">วันที่</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">นักเรียน</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">รางวัล</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">คะแนนที่ใช้</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">คงเหลือหลังแลก</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">สถานะ</th>
                      <th className="px-4 py-3 min-w-[90px]"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {claims.map((c) => (
                      <tr key={c.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 text-muted-foreground whitespace-nowrap text-xs">
                          {formatThaiDateFull(c.claimed_at)}
                          {c.academic_year && c.semester && (
                            <div className="text-[10px] text-muted-foreground/70">
                              เทอม {c.semester}/{c.academic_year}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <PersonAvatar name={c.students?.name ?? 'ไม่ทราบชื่อ'} photoUrl={c.students?.photo_url} size="sm" />
                            <div>
                              <div className="font-medium">{c.students?.name ?? '—'}</div>
                              <div className="text-xs text-muted-foreground">{c.students?.class}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {c.rewards?.image_url && (
                              <img
                                src={getOptimizedImageUrl(c.rewards.image_url, { width: 80, height: 80 })}
                                alt={c.reward_name}
                                decoding="async"
                                className="w-10 h-10 aspect-square rounded object-cover shrink-0 transform-gpu"
                              />
                            )}
                            <div className="space-y-1">
                              <div>{c.reward_name}</div>
                              {ownerBadge(c)}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3"><RewardCostDisplay waste={c.waste_points_used} virtue={c.virtue_points_used} /></td>
                        <td className="px-4 py-3 text-xs tabular-nums">
                          {c.waste_points_used > 0 ? <div className="text-bank-waste-ink">ขยะ {c.waste_balance_after ?? '—'}</div> : null}
                          {c.virtue_points_used > 0 ? <div className="text-bank-virtue-ink">ความดี {c.virtue_balance_after ?? '—'}</div> : null}
                        </td>
                        <td className="px-4 py-3">{statusBadge(c.status)}</td>
                        <td className="px-4 py-3 min-w-[90px]">
                          {c.status === 'pending' ? (
                            <div className="flex gap-1 justify-end">
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-bank-waste-ink border-bank-waste-border hover:bg-bank-waste-soft"
                                onClick={() => void handleApprove(c)}
                                disabled={processingId === c.id}
                                aria-label="อนุมัติคำขอ"
                              >
                                <Check className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-destructive border-destructive/30 hover:bg-destructive/10"
                                onClick={() => openRejectDialog(c)}
                                disabled={processingId === c.id}
                                aria-label="ปฏิเสธคำขอ"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          ) : (
                            c.rejection_reason && (
                              <span className="text-xs text-muted-foreground">{c.rejection_reason}</span>
                            )
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <ClaimQRScanner
        open={showScanner}
        onClose={() => setShowScanner(false)}
        onAction={handleActionCompleted}
      />

      <AdminDirectRedeemDialog
        open={showDirectRedeem}
        onOpenChange={setShowDirectRedeem}
        onSuccess={handleActionCompleted}
      />

      <Dialog
        open={!!rejectTarget}
        onOpenChange={(open) => {
          if (!open && processingId !== rejectTarget?.id) {
            setRejectTarget(null);
            setRejectReason('');
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>ปฏิเสธคำขอแลกรางวัล</DialogTitle>
            <DialogDescription>
              {rejectTarget
                ? `ปฏิเสธคำขอแลก "${rejectTarget.reward_name}" ของ ${rejectTarget.students?.name ?? 'นักเรียน'} และคืนสต็อก/คะแนนที่กันไว้ทั้งสองกระเป๋า`
                : 'ระบุเหตุผลที่ปฏิเสธคำขอ (ไม่บังคับ)'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmReject} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="claim-reject-reason">เหตุผลที่ปฏิเสธ (ไม่บังคับ)</Label>
              <Input
                id="claim-reject-reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="เช่น ของรางวัลหมดชั่วคราว หรือรายการไม่ถูกต้อง"
                disabled={!!rejectTarget && processingId === rejectTarget.id}
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRejectTarget(null);
                  setRejectReason('');
                }}
                disabled={!!rejectTarget && processingId === rejectTarget.id}
              >
                ยกเลิก
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={!rejectTarget || processingId === rejectTarget.id}
              >
                {rejectTarget && processingId === rejectTarget.id ? 'กำลังบันทึก...' : 'ยืนยันปฏิเสธ'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
