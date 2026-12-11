import React, { useState, useRef, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, RotateCw, CheckCircle2 } from 'lucide-react';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { playConductChime } from '@/lib/conductSound';
import { wasteLuckySpinsService } from '@/services/waste-bank.service';
import { useToast } from '@/hooks/use-toast';

export interface LuckyPrize {
  id: number;
  label: string;
  icon: string;
  points: number;
  fill: string;
}

const PRIZES: LuckyPrize[] = [
  { id: 0, label: 'โบนัส +10 แต้ม', icon: '🌟', points: 10, fill: 'hsl(var(--bank-waste))' },
  { id: 1, label: 'สติกเกอร์รักษ์โลก', icon: '🎁', points: 0, fill: 'hsl(var(--bank-savings))' },
  { id: 2, label: 'โบนัส +20 แต้ม', icon: '🚀', points: 20, fill: 'hsl(var(--bank-virtue))' },
  { id: 3, label: 'ดินสอไม้รักษ์โลก', icon: '✏️', points: 0, fill: 'hsl(var(--primary))' },
  { id: 4, label: 'แจ็กพอต +50 แต้ม', icon: '🏆', points: 50, fill: 'hsl(var(--destructive))' },
  { id: 5, label: 'นมกล่องพิเศษ', icon: '🧃', points: 0, fill: 'hsl(var(--bank-waste-ink))' },
  { id: 6, label: 'โบนัส +15 แต้ม', icon: '✨', points: 15, fill: 'hsl(var(--bank-virtue-ink))' },
  { id: 7, label: 'คูปองห้องเรียน', icon: '🎟️', points: 0, fill: 'hsl(var(--bank-savings-ink))' },
];

interface EcoLuckyWheelDialogProps {
  isOpen: boolean;
  onClose: () => void;
  student: {
    id: string;
    name: string;
    class: string;
    photo_url: string | null;
  };
  transactionId?: string | null;
  recordedBy?: string | null;
  onSpinComplete?: (prize: LuckyPrize) => void;
}

export const EcoLuckyWheelDialog: React.FC<EcoLuckyWheelDialogProps> = ({
  isOpen,
  onClose,
  student,
  transactionId,
  recordedBy,
  onSpinComplete,
}) => {
  const { toast } = useToast();
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [selectedPrize, setSelectedPrize] = useState<LuckyPrize | null>(null);
  const [hasSpun, setHasSpun] = useState(false);
  const rotationRef = useRef(0);
  const spinLockRef = useRef(false);

  // Reset state on open
  useEffect(() => {
    if (isOpen) {
      setIsSpinning(false);
      setSelectedPrize(null);
      setHasSpun(false);
    }
  }, [isOpen]);

  const numSlices = PRIZES.length;
  const sliceAngle = 360 / numSlices;

  const handleSpin = () => {
    if (isSpinning || hasSpun || spinLockRef.current) return;

    spinLockRef.current = true;
    setIsSpinning(true);
    setSelectedPrize(null);

    const randomIndex = Math.floor(Math.random() * numSlices);
    const targetPrize = PRIZES[randomIndex]!;

    const extraRounds = 5 + Math.floor(Math.random() * 3);
    const targetAngle =
      rotationRef.current +
      extraRounds * 360 +
      (360 - randomIndex * sliceAngle - sliceAngle / 2);

    rotationRef.current = targetAngle;
    setRotation(targetAngle);

    setTimeout(async () => {
      try {
        setIsSpinning(false);
        setSelectedPrize(targetPrize);
        playConductChime('add');

        const { error } = await wasteLuckySpinsService.recordSpin({
          student_id: student.id,
          student_name: student.name,
          student_class: student.class,
          transaction_id: transactionId || null,
          spin_result: `${targetPrize.icon} ${targetPrize.label}`,
          bonus_points_awarded: targetPrize.points,
          recorded_by: recordedBy || null,
        });

        if (error) throw error;

        setHasSpun(true);
        if (targetPrize.points > 0) {
          toast({
            title: '🎉 ได้รับโบนัสพิเศษ!',
            description: `${student.name} ได้รับ ${targetPrize.points} แต้ม`,
          });
        }
        onSpinComplete?.(targetPrize);
      } catch (err) {
        const message =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'กรุณาตรวจสอบสิทธิ์หรือลองใหม่อีกครั้ง';
        toast({
          title: 'บันทึกผลวงล้อไม่สำเร็จ',
          description: message,
          variant: 'destructive',
        });
      } finally {
        spinLockRef.current = false;
      }
    }, 4000);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSpinning && onClose()}>
      <DialogContent className="max-w-md w-full bg-card text-foreground border border-border p-6 shadow-xl rounded-2xl">
        <DialogHeader className="text-center sm:text-center space-y-1">
          <div className="flex items-center justify-center gap-2">
            <span className="text-2xl">🎡</span>
            <DialogTitle className="text-xl font-bold text-foreground">
              วงล้อเสี่ยงโชครักษ์โลก (Eco Lucky Wheel)
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            ส่งขยะครบ 20 ชิ้น รับสิทธิ์หมุนวงล้อลุ้นโชคแต้มสะสมและของรางวัลทันที!
          </DialogDescription>
        </DialogHeader>

        {/* Student Profile Info */}
        <div className="flex items-center justify-center gap-3 p-2.5 bg-muted/40 rounded-xl border border-border">
          <PersonAvatar name={student.name} photoUrl={student.photo_url} className="w-10 h-10 border border-bank-waste-border" />
          <div className="text-left min-w-0">
            <div className="font-semibold text-sm text-foreground truncate">{student.name}</div>
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                {student.class}
              </Badge>
              <span>ส่งขยะครบตามเกณฑ์ 🌟</span>
            </div>
          </div>
        </div>

        {/* Wheel Container */}
        <div className="relative flex flex-col items-center justify-center my-3">
          {/* Wheel Pointer at top */}
          <div className="absolute -top-3 z-20 flex flex-col items-center">
            <div className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-bank-savings drop-shadow-md" />
          </div>

          {/* SVG Wheel */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72">
            <svg
              viewBox="0 0 300 300"
              className="w-full h-full drop-shadow-lg"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: isSpinning
                  ? 'transform 4s cubic-bezier(0.12, 0.8, 0.2, 1)'
                  : 'none',
              }}
            >
              {PRIZES.map((prize, i) => {
                const startAngle = (i * sliceAngle * Math.PI) / 180;
                const endAngle = (((i + 1) * sliceAngle) * Math.PI) / 180;
                const x1 = 150 + 140 * Math.sin(startAngle);
                const y1 = 150 - 140 * Math.cos(startAngle);
                const x2 = 150 + 140 * Math.sin(endAngle);
                const y2 = 150 - 140 * Math.cos(endAngle);

                const midAngle = ((i + 0.5) * sliceAngle * Math.PI) / 180;
                const textX = 150 + 95 * Math.sin(midAngle);
                const textY = 150 - 95 * Math.cos(midAngle);
                const textRotate = (i + 0.5) * sliceAngle;

                return (
                  <g key={prize.id}>
                    <path
                      d={`M 150 150 L ${x1} ${y1} A 140 140 0 0 1 ${x2} ${y2} Z`}
                      fill={prize.fill}
                      stroke="hsl(var(--card))"
                      strokeWidth="2"
                    />
                    <g transform={`translate(${textX}, ${textY}) rotate(${textRotate})`}>
                      <text
                        x="0"
                        y="-4"
                        textAnchor="middle"
                        fill="hsl(var(--bank-waste-foreground))"
                        fontSize="18"
                        className="select-none"
                      >
                        {prize.icon}
                      </text>
                      <text
                        x="0"
                        y="12"
                        textAnchor="middle"
                        fill="hsl(var(--bank-waste-foreground))"
                        fontSize="10"
                        fontWeight="bold"
                        className="select-none"
                      >
                        {prize.points > 0 ? `+${prize.points} แต้ม` : prize.label}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Center Hub */}
              <circle cx="150" cy="150" r="28" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="4" />
              <circle cx="150" cy="150" r="20" fill="hsl(var(--muted))" />
            </svg>

            {/* Inner Center Icon */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-xl">🌱</span>
            </div>
          </div>
        </div>

        {/* Selected Prize Result Announcement */}
        {selectedPrize && (
          <div className="p-3 bg-bank-waste-soft border border-bank-waste-border rounded-xl text-center animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-center gap-1.5 text-xs text-bank-waste-ink font-medium mb-1">
              <Sparkles className="w-4 h-4 text-bank-savings" />
              <span>ยินดีด้วย! คุณได้รับ</span>
              <Sparkles className="w-4 h-4 text-bank-savings" />
            </div>
            <div className="text-lg font-bold text-foreground flex items-center justify-center gap-2">
              <span className="text-2xl">{selectedPrize.icon}</span>
              <span>{selectedPrize.label}</span>
            </div>
            {selectedPrize.points > 0 && (
              <Badge className="mt-1.5 bg-bank-waste text-bank-waste-foreground hover:bg-bank-waste/90 border-none px-2.5 py-0.5 text-xs font-semibold">
                +{selectedPrize.points} แต้มสะสมธนาคารขยะ
              </Badge>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between gap-3 pt-2">
          {!hasSpun ? (
            <Button
              onClick={handleSpin}
              disabled={isSpinning}
              className="w-full h-11 bg-bank-waste text-bank-waste-foreground font-semibold hover:bg-bank-waste/90 transition shadow-md flex items-center justify-center gap-2"
            >
              <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
              <span>{isSpinning ? 'กำลังหมุนวงล้อ...' : 'กดเพื่อหมุนวงล้อเสี่ยงโชค! 🎯'}</span>
            </Button>
          ) : (
            <Button
              onClick={onClose}
              className="w-full h-11 bg-bank-waste text-bank-waste-foreground font-semibold hover:bg-bank-waste/90 transition shadow-md flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>ตกลง / ปิดหน้าต่าง</span>
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
