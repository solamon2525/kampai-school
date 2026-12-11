import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Check, X, RotateCcw, Loader2, AlertCircle, Gift } from 'lucide-react';
import { rewardClaimsService, type RewardClaim } from '@/services/waste-bank.service';
import { useAuth } from '@/contexts/AuthProvider';
import { useToast } from '@/hooks/use-toast';
import { describeCameraError, startRearScanner } from '@/lib/qrCamera';
import { RewardCostDisplay } from '@/components/rewards/RewardCostDisplay';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { getFirstName, speakThai } from '@/lib/thaiSpeech';

interface Props {
  open: boolean;
  onClose: () => void;
  onAction: () => void; // Triggered when a claim is approved or rejected
}

export const ClaimQRScanner = ({ open, onClose, onAction }: Props) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [claim, setClaim] = useState<RewardClaim | null>(null);
  const [fetching, setFetching] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const elementId = 'claim-qr-scanner-region';

  const playFeedback = useCallback(() => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(50);
      }
      const AudioCtx =
        (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
      setTimeout(() => ctx.close().catch(() => { /* audio cleanup is best effort */ }), 250);
    } catch { /* scan feedback is optional */ }
  }, []);

  const stopCamera = useCallback(async () => {
    const s = scannerRef.current;
    if (s && s.isScanning) {
      try {
        await s.stop();
        await s.clear();
      } catch { /* camera cleanup is best effort */ }
    }
    scannerRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('เบราว์เซอร์ไม่รองรับการใช้กล้อง — โปรดเปิดผ่าน HTTPS หรือ localhost');
      return;
    }
    await new Promise((resolve) => requestAnimationFrame(resolve));
    try {
      const html5 = new Html5Qrcode(elementId);
      scannerRef.current = html5;
      await startRearScanner(html5, async (decoded) => {
        if (scannerRef.current && scannerRef.current.isScanning) {
          try {
            await scannerRef.current.stop();
          } catch { /* decoded result can continue after camera stop failure */ }
        }

        // Parse claim format: kampai-claim:{uuid}
        const match = decoded.match(/kampai-claim:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
        const claimId = match ? match[1] : decoded;

        playFeedback();
        setFetching(true);
        const { data, error: fetchErr } = await rewardClaimsService.getById(claimId);
        setFetching(false);
        if (fetchErr || !data) {
          setError('ไม่พบข้อมูลคำขอแลกรางวัลนี้ในระบบ');
          return;
        }
        if (data.status !== 'pending') {
          setError(`คำขอนี้ถูกดำเนินการไปแล้ว (สถานะปัจจุบัน: ${data.status === 'approved' ? 'อนุมัติแล้ว' : 'ปฏิเสธ'})`);
          return;
        }
        setClaim(data as RewardClaim);
      });
    } catch (err) {
      console.error('[ClaimQRScanner] camera error:', err);
      setError(describeCameraError(err));
    }
  }, [playFeedback]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setClaim(null);
    setFetching(false);
    setProcessing(false);
    setRejectDialogOpen(false);
    setRejectReason('');
    void startCamera();
    return () => {
      void stopCamera();
    };
  }, [open, startCamera, stopCamera]);

  const handleRescan = async () => {
    setClaim(null);
    setError(null);
    setProcessing(false);
    setRejectDialogOpen(false);
    setRejectReason('');
    await stopCamera();
    await startCamera();
  };

  const handleApprove = async () => {
    if (!claim || !user?.id) return;
    setProcessing(true);
    // v1.37.4: RPC อ่าน reviewer จาก auth.uid() เอง
    const { error: approveErr } = await rewardClaimsService.approve(claim.id);
    setProcessing(false);
    if (approveErr) {
      toast({ title: 'อนุมัติไม่สำเร็จ', description: approveErr.message, variant: 'destructive' });
    } else {
      toast({ title: 'อนุมัติสำเร็จ', description: `มอบของรางวัล "${claim.reward_name}" เรียบร้อย` });
      void speakThai([
        'อนุมัติมอบรางวัลสำเร็จ',
        `ชื่อ ${getFirstName(claim.students?.name ?? '')}`,
        `ได้รับรางวัล ${claim.reward_name}`,
      ]);
      onAction();
      onClose();
    }
  };

  const handleConfirmReject = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!claim || !user?.id) return;
    const reason = rejectReason.trim() || undefined;
    setProcessing(true);
    // v1.37.4: RPC คืน stock ให้อัตโนมัติ (idempotent กัน double-restore)
    const { error: rejectErr } = await rewardClaimsService.reject(claim.id, reason);
    setProcessing(false);
    if (rejectErr) {
      toast({ title: 'ดำเนินการไม่สำเร็จ', description: rejectErr.message, variant: 'destructive' });
    } else {
      setRejectDialogOpen(false);
      setRejectReason('');
      toast({ title: 'ปฏิเสธคำขอเรียบร้อย — คืน stock และคะแนนที่กันไว้แล้ว' });
      onAction();
      onClose();
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>สแกน QR อนุมัติของรางวัล</DialogTitle>
          </DialogHeader>

          {error ? (
            <div className="space-y-3">
              <div className="text-sm text-destructive p-4 bg-destructive/10 rounded-md flex gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div className="flex-1">{error}</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={onClose}>
                  ปิด
                </Button>
                <Button variant="default" onClick={() => void handleRescan()} className="gap-2">
                  <RotateCcw className="w-4 h-4" /> ลองใหม่
                </Button>
              </div>
            </div>
          ) : claim ? (
            <div className="space-y-4">
              <div className="rounded-xl border-2 border-bank-waste-border bg-bank-waste-soft p-4 space-y-3">
                {/* Student info */}
                <div className="flex items-center gap-3 pb-2 border-b border-bank-waste-border">
                  <PersonAvatar
                    name={claim.students?.name ?? '?'}
                    photoUrl={claim.students?.photo_url}
                    size="md"
                    className="w-10 h-10 aspect-square rounded-full shrink-0 ring-2 ring-bank-waste-border transform-gpu"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-foreground truncate">{claim.students?.name}</div>
                    <div className="text-xs text-muted-foreground">ชั้น {claim.students?.class}</div>
                  </div>
                </div>

                {/* Reward info */}
                <div className="flex items-center gap-3">
                  {claim.rewards?.image_url ? (
                    <img
                      src={claim.rewards.image_url}
                      alt={claim.reward_name}
                      decoding="async"
                      className="w-12 h-12 aspect-square rounded object-cover border border-border shrink-0 transform-gpu"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded bg-muted flex items-center justify-center border border-border shrink-0">
                      <Gift className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-muted-foreground">ของรางวัลที่ต้องการแลก</div>
                    <div className="font-semibold text-foreground truncate">{claim.reward_name}</div>
                    <RewardCostDisplay waste={claim.waste_points_used} virtue={claim.virtue_points_used} className="mt-1 text-xs" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Button variant="outline" onClick={() => void handleRescan()} disabled={processing} className="gap-1 col-span-1">
                  สแกนใหม่
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setRejectReason('');
                    setRejectDialogOpen(true);
                  }}
                  disabled={processing}
                  className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive gap-1 col-span-1"
                >
                  <X className="w-4 h-4" /> ปฏิเสธ
                </Button>
                <Button
                  onClick={() => void handleApprove()}
                  disabled={processing}
                  className="bg-bank-waste hover:bg-bank-waste/90 text-bank-waste-foreground gap-1 col-span-1"
                >
                  {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  อนุมัติ
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div id={elementId} className="w-full rounded-md overflow-hidden bg-foreground aspect-square" />
              {fetching && (
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" /> กำลังตรวจสอบคำขอ...
                </div>
              )}
              <Button variant="outline" onClick={onClose} className="w-full">
                ยกเลิก
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Reason Dialog */}
      <Dialog
        open={rejectDialogOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !processing) {
            setRejectDialogOpen(false);
            setRejectReason('');
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>ปฏิเสธคำขอแลกรางวัล</DialogTitle>
            <DialogDescription>
              {claim
                ? `ปฏิเสธคำขอแลก "${claim.reward_name}" ของ ${claim.students?.name ?? 'นักเรียน'} และคืนสต็อก/คะแนนที่กันไว้ทั้งสองกระเป๋า`
                : 'ระบุเหตุผลที่ปฏิเสธคำขอ (ไม่บังคับ)'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleConfirmReject(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="qr-claim-reject-reason">เหตุผลที่ปฏิเสธ (ไม่บังคับ)</Label>
              <Input
                id="qr-claim-reject-reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="เช่น ของรางวัลหมดชั่วคราว หรือรายการไม่ถูกต้อง"
                disabled={processing}
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRejectDialogOpen(false);
                  setRejectReason('');
                }}
                disabled={processing}
              >
                ยกเลิก
              </Button>
              <Button type="submit" variant="destructive" disabled={!claim || processing}>
                {processing ? 'กำลังบันทึก...' : 'ยืนยันปฏิเสธ'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};
