import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  PiggyBank,
  BookOpen,
  Palette,
  Heart,
  Bike,
  GraduationCap,
  Gift,
  Sparkles,
  Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { savingsErrorMessage, savingsGoalsService } from '@/services/savings.service';
import { formatBaht } from '@/lib/savings-statement';

const ICONS = [
  { id: 'piggy-bank', label: 'กระปุก', icon: PiggyBank },
  { id: 'book', label: 'หนังสือ', icon: BookOpen },
  { id: 'palette', label: 'ศิลปะ', icon: Palette },
  { id: 'heart', label: 'ครอบครัว', icon: Heart },
  { id: 'bike', label: 'กีฬา/จักรยาน', icon: Bike },
  { id: 'graduation-cap', label: 'ทุนการศึกษา', icon: GraduationCap },
  { id: 'gift', label: 'ของขวัญ', icon: Gift },
  { id: 'star', label: 'ความฝัน', icon: Sparkles },
] as const;

const PRESET_GOALS = [
  { title: 'ซื้อชุดนักเรียนใหม่', amount: 350, icon: 'graduation-cap' },
  { title: 'ซื้อสีไม้และเครื่องเขียน', amount: 120, icon: 'palette' },
  { title: 'ของขวัญวันแม่', amount: 100, icon: 'heart' },
  { title: 'ทุนการศึกษาต่อ ม.1', amount: 1000, icon: 'book' },
  { title: 'กระปุกออมสำรองฉุกเฉิน', amount: 500, icon: 'piggy-bank' },
] as const;

const goalSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'ชื่อเป้าหมายต้องมีความยาวอย่างน้อย 2 ตัวอักษร')
    .max(60, 'ชื่อเป้าหมายต้องไม่เกิน 60 ตัวอักษร'),
  targetAmount: z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v), 'กรุณาระบุจำนวนเต็มบาท (ไม่มีทศนิยม)')
    .refine((v) => {
      const n = Number(v);
      return Number.isInteger(n) && n > 0 && n < 100_000_000;
    }, 'ยอดเงินเป้าหมายต้องมากกว่า 0 และน้อยกว่า 100,000,000 บาท'),
  icon: z.string().default('piggy-bank'),
  targetDate: z.string().optional().default(''),
});

type GoalFormValues = z.infer<typeof goalSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentCode?: string;
  studentId?: string;
  onGoalCreated: () => void;
}

export const SavingsGoalDialog = ({
  open,
  onOpenChange,
  studentCode,
  studentId,
  onGoalCreated,
}: Props) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<GoalFormValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      title: '',
      targetAmount: '',
      icon: 'piggy-bank',
      targetDate: '',
    },
  });

  useEffect(() => {
    if (!open) {
      form.reset();
    }
  }, [open, form]);

  const createGoalMutation = useMutation({
    mutationFn: async (values: GoalFormValues) => {
      const amt = Number(values.targetAmount);
      if (studentCode) {
        const { error } = await savingsGoalsService.createByCode({
          code: studentCode,
          title: values.title,
          target_amount: amt,
          icon: values.icon,
          target_date: values.targetDate || null,
        });
        if (error) throw error;
      } else if (studentId) {
        const { error } = await savingsGoalsService.createByStudentId({
          student_id: studentId,
          title: values.title,
          target_amount: amt,
          icon: values.icon,
          target_date: values.targetDate || null,
        });
        if (error) throw error;
      } else {
        throw new Error('STUDENT_NOT_FOUND');
      }
      return { title: values.title, amount: amt };
    },
    onSuccess: async ({ title, amount }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['savings-goals'] }),
        queryClient.invalidateQueries({ queryKey: ['student-three-banks'] }),
      ]);
      toast({
        title: 'สร้างกระปุกออมเป้าหมายสำเร็จ!',
        description: `เป้าหมาย "${title}" จำนวน ${formatBaht(amount)}`,
      });
      form.reset();
      onGoalCreated();
      onOpenChange(false);
    },
    onError: (err) => {
      toast({
        title: 'สร้างเป้าหมายไม่สำเร็จ',
        description: savingsErrorMessage(err),
        variant: 'destructive',
      });
    },
  });

  const handleApplyPreset = (preset: (typeof PRESET_GOALS)[number]) => {
    form.setValue('title', preset.title, { shouldValidate: true });
    form.setValue('targetAmount', String(preset.amount), { shouldValidate: true });
    form.setValue('icon', preset.icon, { shouldValidate: true });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-4 sm:p-6 bg-card">
        <DialogHeader className="text-left border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <PiggyBank className="w-5 h-5 text-bank-savings shrink-0" />
            <DialogTitle className="text-foreground">
              ตั้งกระปุกออมเป้าหมาย &quot;ฝันที่เป็นจริง&quot;
            </DialogTitle>
          </div>
          <DialogDescription className="text-muted-foreground text-xs">
            กำหนดเป้าหมายเพื่อสร้างแรงบันดาลใจและวินัยการออมตามหลักเศรษฐกิจพอเพียง
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((values) => createGoalMutation.mutate(values))}
            className="space-y-4 py-2"
          >
            {/* Presets */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">เป้าหมายยอดนิยม (กดเพื่อเลือก):</Label>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_GOALS.map((p) => (
                  <button
                    key={p.title}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className="text-xs px-2.5 py-1 rounded-full border border-border bg-muted/40 hover:border-bank-savings-border hover:bg-bank-savings-soft text-foreground transition-colors"
                  >
                    {p.title} ({formatBaht(p.amount)})
                  </button>
                ))}
              </div>
            </div>

            {/* Goal Title */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-xs font-semibold text-foreground">ชื่อเป้าหมาย *</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="เช่น ซื้อรองเท้านักเรียนคู่ใหม่"
                      maxLength={60}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Target Amount */}
            <FormField
              control={form.control}
              name="targetAmount"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-xs font-semibold text-foreground">
                    ยอดเงินเป้าหมาย (บาท) *
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      inputMode="numeric"
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value.replace(/[^0-9]/g, ''))}
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                      placeholder="เช่น 300"
                      className="text-lg font-bold tabular-nums"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Icon Selector */}
            <FormField
              control={form.control}
              name="icon"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-xs font-semibold text-foreground">เลือกไอคอนกระปุก</FormLabel>
                  <FormControl>
                    <div className="grid grid-cols-4 gap-2">
                      {ICONS.map((item) => {
                        const IconComponent = item.icon;
                        const isSelected = field.value === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => field.onChange(item.id)}
                            className={cn(
                              'p-2 rounded-xl border flex flex-col items-center gap-1 transition-all',
                              isSelected
                                ? 'border-bank-savings bg-bank-savings-soft text-bank-savings-ink ring-2 ring-bank-savings/30 font-bold'
                                : 'border-border bg-card hover:bg-muted/40 text-muted-foreground',
                            )}
                          >
                            <IconComponent className="w-5 h-5" />
                            <span className="text-[11px]">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Optional Date */}
            <FormField
              control={form.control}
              name="targetDate"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-xs font-semibold text-foreground">
                    กำหนดวันที่อยากทำให้สำเร็จ (ไม่บังคับ)
                  </FormLabel>
                  <FormControl>
                    <Input type="date" {...field} className="text-xs" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Actions */}
            <div className="border-t border-border pt-3 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                ยกเลิก
              </Button>
              <Button
                type="submit"
                size="sm"
                className="bg-bank-savings hover:bg-bank-savings/90 text-bank-savings-foreground font-bold"
                disabled={createGoalMutation.isPending}
              >
                <Plus className="w-4 h-4 mr-1.5" />
                {createGoalMutation.isPending ? 'กำลังสร้าง...' : 'บันทึกเป้าหมาย'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
