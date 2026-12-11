import {
  PiggyBank,
  BookOpen,
  Palette,
  Heart,
  Bike,
  GraduationCap,
  Sparkles,
  Trophy,
  CheckCircle2,
  Trash2,
  Calendar,
  Gift,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatThaiDateMedium } from '@/lib/thaiDate';
import { formatBaht } from '@/lib/savings-statement';
import type { SavingsGoal } from '@/services/savings.service';

interface Props {
  goal: SavingsGoal;
  currentBalance: number;
  onStatusChange?: (goalId: string, status: 'achieved' | 'cancelled' | 'in_progress') => void;
  onDelete?: (goalId: string) => void;
  readOnly?: boolean;
}

const getGoalIcon = (iconName: string) => {
  switch (iconName) {
    case 'book':
      return <BookOpen className="w-5 h-5 text-bank-virtue" />;
    case 'palette':
      return <Palette className="w-5 h-5 text-bank-savings" />;
    case 'heart':
      return <Heart className="w-5 h-5 text-destructive" />;
    case 'bike':
      return <Bike className="w-5 h-5 text-bank-waste" />;
    case 'graduation-cap':
      return <GraduationCap className="w-5 h-5 text-bank-virtue-ink" />;
    case 'gift':
      return <Gift className="w-5 h-5 text-bank-savings-ink" />;
    case 'star':
      return <Sparkles className="w-5 h-5 text-bank-savings" />;
    case 'piggy-bank':
    default:
      return <PiggyBank className="w-5 h-5 text-bank-savings" />;
  }
};

export const SavingsGoalCard = ({
  goal,
  currentBalance,
  onStatusChange,
  onDelete,
  readOnly = false,
}: Props) => {
  const target = Number(goal.target_amount);
  const percent = target > 0 ? Math.min(100, Math.round((currentBalance / target) * 100)) : 0;
  const remaining = Math.max(0, target - currentBalance);
  const isAchieved = goal.status === 'achieved' || percent >= 100;

  return (
    <div
      className={cn(
        'relative rounded-2xl border p-4 transition-all shadow-xs flex flex-col justify-between overflow-hidden',
        isAchieved
          ? 'bg-bank-savings-soft/70 border-bank-savings-border ring-1 ring-bank-savings/30'
          : 'bg-card border-border hover:border-bank-savings-border',
      )}
    >
      <div>
        {/* Top Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                'p-2.5 rounded-xl flex items-center justify-center shrink-0',
                isAchieved ? 'bg-bank-savings-soft border border-bank-savings-border' : 'bg-muted',
              )}
            >
              {getGoalIcon(goal.icon)}
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-foreground text-sm line-clamp-1">{goal.title}</h4>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                เป้าหมาย: <span className="font-semibold text-foreground tabular-nums">{formatBaht(target)}</span>
              </p>
            </div>
          </div>

          {isAchieved ? (
            <Badge className="bg-bank-savings text-bank-savings-foreground font-extrabold text-[11px] border-0 gap-1 shrink-0">
              <Trophy className="w-3 h-3" />
              สำเร็จแล้ว!
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[11px] font-semibold text-muted-foreground shrink-0 tabular-nums">
              {percent}%
            </Badge>
          )}
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5 my-3">
          <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                isAchieved
                  ? 'bg-primary'
                  : percent >= 50
                    ? 'bg-bank-savings'
                    : 'bg-primary',
              )}
              style={{ width: `${percent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
            <span>สะสมแล้ว {formatBaht(currentBalance)}</span>
            {isAchieved ? (
              <span className="font-bold text-primary flex items-center gap-0.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> ครบแล้ว
              </span>
            ) : (
              <span>
                ขาดอีก <strong className="text-foreground">{formatBaht(remaining)}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Target Date (if set) */}
        {goal.target_date && (
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-2">
            <Calendar className="w-3 h-3 shrink-0" />
            <span>กำหนดเป้าหมาย: {formatThaiDateMedium(goal.target_date)}</span>
          </div>
        )}
      </div>

      {/* Action Footer (if editable) */}
      {!readOnly && (
        <div className="pt-3 mt-3 border-t border-border/70 flex items-center justify-between gap-2">
          {percent >= 100 && goal.status !== 'achieved' ? (
            <Button
              type="button"
              size="sm"
              className="h-8 text-xs font-bold bg-bank-savings hover:bg-bank-savings/90 text-bank-savings-foreground w-full"
              onClick={() => onStatusChange?.(goal.id, 'achieved')}
            >
              <Trophy className="w-3.5 h-3.5 mr-1" />
              กดรับความสำเร็จ
            </Button>
          ) : (
            <div className="w-full flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">
                {goal.status === 'achieved' ? 'บรรลุเป้าหมายแล้ว' : 'กำลังดำเนินการ'}
              </span>
              {onDelete && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => onDelete(goal.id)}
                  title="ลบเป้าหมายนี้"
                  aria-label="ลบเป้าหมายนี้"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
