import { AlertTriangle, CheckCircle2, Recycle, Sparkles, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RewardRedemptionBreakdownProps {
  wasteUnitCost: number;
  virtueUnitCost: number;
  quantity: number;
  wasteAvailable: number;
  virtueAvailable: number;
  virtueEarned?: number;
  stock?: number | null;
  className?: string;
}

/**
 * Displays itemized redemption deductions separately for Waste Bank points (Forest Green)
 * and Virtue Bank points (Deep Navy) so the two independent currencies are never summed together.
 */
export const RewardRedemptionBreakdown = ({
  wasteUnitCost,
  virtueUnitCost,
  quantity,
  wasteAvailable,
  virtueAvailable,
  virtueEarned,
  stock,
  className,
}: RewardRedemptionBreakdownProps) => {
  const safeQty = Math.max(1, quantity);
  const wasteUnit = Math.max(0, Number(wasteUnitCost) || 0);
  const virtueUnit = Math.max(0, Number(virtueUnitCost) || 0);
  const wasteTotal = wasteUnit * safeQty;
  const virtueTotal = virtueUnit * safeQty;

  const wasteAfter = wasteAvailable - wasteTotal;
  const virtueAfter = virtueAvailable - virtueTotal;
  const wasteShort = wasteTotal > 0 && wasteAfter < 0;
  const virtueShort = virtueTotal > 0 && virtueAfter < 0;
  const stockShort = stock !== null && stock !== undefined && stock < safeQty;
  const bothActive = wasteTotal > 0 && virtueTotal > 0;

  return (
    <div className={cn('rounded-xl border border-border bg-card p-3 space-y-2.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">สรุปยอดที่จะหัก (แยกตามกระเป๋า)</span>
        <span className="tabular-nums">จำนวน ×{safeQty} ชิ้น</span>
      </div>

      {wasteTotal === 0 && virtueTotal === 0 ? (
        <div className="rounded-lg border border-border bg-muted/40 p-2.5 text-xs text-muted-foreground flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-bank-waste shrink-0" />
          <span>ไม่มีค่าใช้จ่าย (0 แต้ม)</span>
        </div>
      ) : (
        <div className={cn('grid gap-2.5', bothActive ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1')}>
          {wasteTotal > 0 && (
            <div
              className={cn(
                'rounded-lg border p-2.5 space-y-1.5',
                wasteShort
                  ? 'border-destructive/40 bg-destructive/10'
                  : 'border-bank-waste-border bg-bank-waste-soft',
              )}
            >
              <div className="flex items-center justify-between gap-1.5 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-bank-waste-ink">
                  <Recycle className="w-3.5 h-3.5 text-bank-waste shrink-0" />
                  แต้มธนาคารขยะ
                </span>
                {safeQty > 1 && (
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {wasteUnit.toLocaleString('th-TH')} × {safeQty}
                  </span>
                )}
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={cn(
                    'text-xl font-extrabold tabular-nums',
                    wasteShort ? 'text-destructive' : 'text-bank-waste-ink',
                  )}
                >
                  −{wasteTotal.toLocaleString('th-TH')}
                </span>
                <span className="text-[11px] font-medium text-muted-foreground">แต้มขยะ</span>
              </div>

              <div className="pt-1 border-t border-border/60 text-[11px] flex items-center gap-1 tabular-nums">
                {wasteShort ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />
                    <span className="text-destructive font-semibold">
                      มี {wasteAvailable.toLocaleString('th-TH')} · ขาดอีก {Math.abs(wasteAfter).toLocaleString('th-TH')}
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-bank-waste shrink-0" />
                    <span className="text-bank-waste-ink">
                      คงเหลือ {wasteAvailable.toLocaleString('th-TH')} →{' '}
                      <strong>{wasteAfter.toLocaleString('th-TH')}</strong>
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          {virtueTotal > 0 && (
            <div
              className={cn(
                'rounded-lg border p-2.5 space-y-1.5',
                virtueShort
                  ? 'border-destructive/40 bg-destructive/10'
                  : 'border-bank-virtue-border bg-bank-virtue-soft',
              )}
            >
              <div className="flex items-center justify-between gap-1.5 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-bank-virtue-ink">
                  <Star className="w-3.5 h-3.5 text-bank-virtue shrink-0" />
                  คะแนนความดีพร้อมแลก
                </span>
                {safeQty > 1 && (
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {virtueUnit.toLocaleString('th-TH')} × {safeQty}
                  </span>
                )}
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={cn(
                    'text-xl font-extrabold tabular-nums',
                    virtueShort ? 'text-destructive' : 'text-bank-virtue-ink',
                  )}
                >
                  −{virtueTotal.toLocaleString('th-TH')}
                </span>
                <span className="text-[11px] font-medium text-muted-foreground">คะแนนความดี</span>
              </div>

              <div className="pt-1 border-t border-border/60 text-[11px] flex items-center gap-1 tabular-nums">
                {virtueShort ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />
                    <span className="text-destructive font-semibold">
                      มี {virtueAvailable.toLocaleString('th-TH')} · ขาดอีก {Math.abs(virtueAfter).toLocaleString('th-TH')}
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-bank-virtue shrink-0" />
                    <span className="text-bank-virtue-ink">
                      คงเหลือ {virtueAvailable.toLocaleString('th-TH')} →{' '}
                      <strong>{virtueAfter.toLocaleString('th-TH')}</strong>
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {stockShort && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-2.5 py-2 text-xs text-destructive font-semibold flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>ของรางวัลในคลังไม่เพียงพอ (เหลือ {stock} ชิ้น)</span>
        </div>
      )}

      {virtueTotal > 0 && (
        <div className="pt-1.5 border-t border-border/60 text-[11px] text-bank-virtue-ink flex items-start gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-bank-virtue shrink-0 mt-0.5" />
          <span>
            หักเฉพาะคะแนนความดีพร้อมแลก — คะแนนสะสมเกียรติยศ
            {virtueEarned !== undefined ? ` (${virtueEarned.toLocaleString('th-TH')})` : ''} และอันดับหอเกียรติยศจะไม่ลดลง
          </span>
        </div>
      )}
    </div>
  );
};
