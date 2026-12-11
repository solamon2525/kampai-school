import { useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  QrCode,
  Recycle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Plus,
  Minus,
  Trash2,
  Check,
  RotateCcw,
  ArrowLeft,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { StudentQRScanner } from '@/components/shared/StudentQRScanner';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import {
  RecorderSelect,
  EMPTY_RECORDER,
  type RecorderValue,
} from '@/components/admin/shared/RecorderSelect';
import {
  studentsService,
  wasteTransactionsService,
  wasteCategoriesService,
  wastePromotionsService,
  wasteSummaryService,
  savingsCustodyService,
  savingsTransactionsService,
  savingsErrorMessage,
  savingsSummaryService,
  conductService,
  CONDUCT_CATEGORIES,
  termService,
} from '@/services';
import type {
  WasteCategory,
  WastePromotion,
  WasteStudentSummary,
} from '@/services/waste-bank.service';
import type { SavingsStudentSummary, StudentSavingsCustody } from '@/services/savings.service';
import {
  SavingsAccountPreviewCard,
  findCustodianRow,
} from '@/components/admin/savings-bank/SavingsAccountPreviewCard';
import { computeRowPromotionPoints } from '@/lib/wasteBankHelpers';
import { formatBaht } from '@/lib/savings-statement';
import { getBangkokTodayIso } from '@/lib/thaiDate';
import { getFirstName, speakThai, thaiNumberToWords } from '@/lib/thaiSpeech';

const QUICK_AMOUNTS = [5, 10, 20, 50, 100] as const;
const WASTE_QUICK_QTYS = [1, 5, 10, 20] as const;
const CONDUCT_QUICK_SCORES = [1, 2, 3, 5, 10] as const;
const CONDUCT_CATEGORY_OPTIONS = Object.values(CONDUCT_CATEGORIES).filter((c) => c.key !== 'reward');
const CONDUCT_PRESETS = [
  {
    label: 'จิตอาสา +2',
    type: 'add' as const,
    category: 'publicMind',
    score: 2,
    reason: 'ช่วยงานจิตอาสา / บำเพ็ญประโยชน์',
  },
  {
    label: 'เวรประจำวัน +2',
    type: 'add' as const,
    category: 'responsibility',
    score: 2,
    reason: 'ปฏิบัติหน้าที่เวรประจำวันเรียบร้อย',
  },
  {
    label: 'ช่วยเหลือเพื่อน/ครู +2',
    type: 'add' as const,
    category: 'kindness',
    score: 2,
    reason: 'มีน้ำใจช่วยเหลือคุณครูและเพื่อน',
  },
  {
    label: 'เข้าแถวสาย -1',
    type: 'deduct' as const,
    category: 'discipline',
    score: 1,
    reason: 'มาสาย / เข้าแถวเคารพธงชาติสาย',
  },
  {
    label: 'ไม่ส่งงาน -2',
    type: 'deduct' as const,
    category: 'responsibility',
    score: 2,
    reason: 'ไม่ส่งงานตามกำหนด',
  },
] as const;

type Mode = 'scanning' | 'picking' | 'form-waste' | 'form-deposit' | 'form-withdraw' | 'form-conduct' | 'done';

interface ScannedStudent {
  id: string;
  name: string;
  class: string;
  class_number: number | null;
  student_code: string | null;
  photo_url: string | null;
}

interface LastResult {
  title: string;
  subtitle: string;
}

export default function ScanRecorder() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>('scanning');
  const [student, setStudent] = useState<ScannedStudent | null>(null);
  const [recorder, setRecorder] = useState<RecorderValue>(EMPTY_RECORDER);
  const [quickRepeat, setQuickRepeat] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastResult, setLastResult] = useState<LastResult | null>(null);
  const savingLockRef = useRef(false);

  // User-triggered default: TTS starts muted unless teacher enables it
  const [ttsEnabled, setTtsEnabled] = useState(
    () => localStorage.getItem('scan_savings_tts') === '1',
  );
  const toggleTts = () =>
    setTtsEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('scan_savings_tts', next ? '1' : '0');
      return next;
    });

  // Waste form state (selected category rows)
  const [wasteRows, setWasteRows] = useState<{ category_id: string; quantity: string }[]>([]);
  const [wasteNotes, setWasteNotes] = useState('');

  // Savings form state
  const [amount, setAmount] = useState('');
  const [savingsNotes, setSavingsNotes] = useState('');

  // Conduct form state
  const [conductType, setConductType] = useState<'add' | 'deduct'>('add');
  const [conductCategory, setConductCategory] = useState('publicMind');
  const [conductScore, setConductScore] = useState('2');
  const [conductReason, setConductReason] = useState('');

  // Load categories + active promotions via TanStack Query
  const wasteMetaQuery = useQuery({
    queryKey: ['scan-recorder', 'waste-meta'],
    queryFn: async () => {
      const [catRes, promoRes] = await Promise.all([
        wasteCategoriesService.getActive(),
        wastePromotionsService.getActive(),
      ]);
      if (catRes.error) throw catRes.error;
      if (promoRes.error) throw promoRes.error;
      return {
        categories: (catRes.data || []) as WasteCategory[],
        activePromos: (promoRes.data || []) as WastePromotion[],
      };
    },
    staleTime: 60_000,
  });

  const categories = useMemo(
    () => wasteMetaQuery.data?.categories ?? [],
    [wasteMetaQuery.data?.categories],
  );
  const activePromos = useMemo(
    () => wasteMetaQuery.data?.activePromos ?? [],
    [wasteMetaQuery.data?.activePromos],
  );

  // Load scanned student's 3-bank summaries via TanStack Query
  const studentOverviewQuery = useQuery({
    queryKey: ['scan-recorder', 'student-overview', student?.id],
    enabled: Boolean(student?.id),
    queryFn: async () => {
      const [w, s, c] = await Promise.all([
        wasteSummaryService.getForStudent(student!.id),
        savingsSummaryService.getForStudent(student!.id),
        conductService.getAccumulatedScore(student!.id).catch(() => null),
      ]);
      return {
        wasteSummary: (w.data as unknown as WasteStudentSummary | null) ?? null,
        savingsSummary: (s.data as unknown as SavingsStudentSummary | null) ?? null,
        conductSummary: c,
      };
    },
  });

  const wasteSummary = studentOverviewQuery.data?.wasteSummary ?? null;
  const savingsSummary = studentOverviewQuery.data?.savingsSummary ?? null;
  const conductSummary = studentOverviewQuery.data?.conductSummary ?? null;

  const custodyQuery = useQuery({
    queryKey: ['savings-account-preview', student?.id],
    enabled: Boolean(student?.id),
    queryFn: async () => {
      const { data, error } = await savingsCustodyService.getForStudent(student!.id);
      if (error) throw error;
      return (data ?? []) as StudentSavingsCustody[];
    },
  });
  const custodyRows = custodyQuery.data ?? [];
  const matchedCustodian = findCustodianRow(custodyRows, recorder.staffId, recorder.administratorId);
  const totalStudentBalance = Number(savingsSummary?.current_balance ?? 0);
  const custodianAvailable =
    recorder.staffId || recorder.administratorId
      ? Math.max(0, Math.min(totalStudentBalance, Number(matchedCustodian?.available_to_withdraw ?? 0)))
      : 0;
  const parsedSavingsAmt = Number(amount);
  const withdrawExceedsCustodian =
    mode === 'form-withdraw' &&
    Boolean(student) &&
    Boolean(recorder.staffId || recorder.administratorId) &&
    (custodianAvailable <= 0 || (Number.isFinite(parsedSavingsAmt) && parsedSavingsAmt > custodianAvailable));

  const handleScanned = async (studentId: string) => {
    const { data, error } = await studentsService.getById(studentId);
    if (error || !data) {
      toast({ title: 'ไม่พบนักเรียน', variant: 'destructive' });
      return;
    }
    setStudent({
      id: data.id,
      name: data.name,
      class: data.class,
      class_number: data.class_number,
      student_code: data.student_code,
      photo_url: data.photo_url,
    });
    setLastResult(null);
    setMode('picking');
  };

  const resetAll = () => {
    setStudent(null);
    setWasteRows([]);
    setWasteNotes('');
    setAmount('');
    setSavingsNotes('');
    setConductType('add');
    setConductCategory('publicMind');
    setConductScore('2');
    setConductReason('');
    setMode('scanning');
  };

  // Waste fast-tile helpers
  const tapWasteCategory = (categoryId: string) => {
    setWasteRows((prev) => {
      const idx = prev.findIndex((r) => r.category_id === categoryId);
      if (idx === -1) {
        return [...prev, { category_id: categoryId, quantity: '1' }];
      }
      return prev.map((r, i) => {
        if (i !== idx) return r;
        const cur = parseInt(r.quantity || '0', 10);
        return { ...r, quantity: String((Number.isFinite(cur) && cur > 0 ? cur : 0) + 1) };
      });
    });
  };

  const addWasteQty = (categoryId: string, delta: number) => {
    setWasteRows((prev) =>
      prev.map((r) => {
        if (r.category_id !== categoryId) return r;
        const cur = parseInt(r.quantity || '0', 10);
        const next = Math.max(1, (Number.isFinite(cur) && cur > 0 ? cur : 0) + delta);
        return { ...r, quantity: String(next) };
      }),
    );
  };

  const setWasteQty = (categoryId: string, value: string) => {
    const clean = value.replace(/[^0-9]/g, '');
    setWasteRows((prev) =>
      prev.map((r) => (r.category_id === categoryId ? { ...r, quantity: clean } : r)),
    );
  };

  const removeWasteCategory = (categoryId: string) => {
    setWasteRows((prev) => prev.filter((r) => r.category_id !== categoryId));
  };

  const addQuickSavingsAmount = (delta: number) => {
    setAmount((prev) => {
      const cur = parseInt(prev || '0', 10);
      return String((Number.isFinite(cur) && cur > 0 ? cur : 0) + delta);
    });
  };

  const handleSubmitWaste = async () => {
    if (!student || savingLockRef.current || saving) return;
    const valid = wasteRows
      .map((r) => {
        const cat = categories.find((c) => c.id === r.category_id);
        const qty = parseInt(r.quantity, 10);
        if (!cat || isNaN(qty) || qty <= 0) return null;
        return { cat, qty };
      })
      .filter((x): x is { cat: WasteCategory; qty: number } => x !== null);
    if (valid.length === 0) {
      toast({ title: 'แตะเลือกประเภทขยะและจำนวนอย่างน้อย 1 รายการ', variant: 'destructive' });
      return;
    }
    if (!recorder.name || (!recorder.staffId && !recorder.administratorId)) {
      toast({ title: 'เลือกผู้บันทึก', variant: 'destructive' });
      return;
    }
    savingLockRef.current = true;
    setSaving(true);
    try {
      const now = new Date();
      const transactionDate = getBangkokTodayIso(now);
      const userNotes = wasteNotes.trim();
      const payload = valid.map(({ cat, qty }) => {
        const { finalPoints, appliedPromotions } = computeRowPromotionPoints({
          quantity: qty,
          pointsPerItem: cat.points_per_item,
          categoryId: cat.id,
          promotions: activePromos,
          now,
        });
        const promoPrefix =
          appliedPromotions.length > 0
            ? `[${appliedPromotions.map((p) => p.badge_text || p.title).join(', ')}] `
            : '';
        const rowNotes = userNotes ? `${promoPrefix}${userNotes}` : promoPrefix.trim() || null;
        return {
          student_name: student.name,
          student_class: student.class,
          student_id: student.id,
          category_id: cat.id,
          quantity: qty,
          points_earned: finalPoints,
          transaction_date: transactionDate,
          notes: rowNotes,
          recorded_by: recorder.name || null,
          recorded_by_staff_id: recorder.staffId,
          recorded_by_administrator_id: recorder.administratorId,
        };
      });
      const { error } = await wasteTransactionsService.insertMany(payload);
      if (error) {
        toast({ title: 'บันทึกไม่สำเร็จ', description: error.message, variant: 'destructive' });
        return;
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['waste-student-summaries'] }),
        queryClient.invalidateQueries({ queryKey: ['waste-student-statement'] }),
        queryClient.invalidateQueries({ queryKey: ['waste-transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['waste-classroom-league'] }),
        queryClient.invalidateQueries({ queryKey: ['waste-bank-showcase', 'public-results'] }),
        queryClient.invalidateQueries({ queryKey: ['student-three-banks'] }),
        queryClient.invalidateQueries({ queryKey: ['scan-recorder', 'student-overview'] }),
      ]);
      const total = payload.reduce((s, p) => s + p.points_earned, 0);
      const subtitle = `${student.name} — ${valid.length} ประเภท · +${total} แต้ม`;
      toast({ title: 'บันทึกขยะสำเร็จ', description: subtitle });
      setLastResult({ title: 'บันทึกฝากขยะสำเร็จ', subtitle });
      if (quickRepeat) resetAll();
      else {
        setStudent(null);
        setMode('done');
      }
    } finally {
      savingLockRef.current = false;
      setSaving(false);
    }
  };

  const handleSubmitSavings = async (type: 'deposit' | 'withdraw') => {
    if (!student || savingLockRef.current || saving) return;
    const amt = Number(amount);
    if (!Number.isInteger(amt) || amt <= 0 || amt >= 100000000) {
      toast({ title: 'กรุณากรอกจำนวนเต็ม (ไม่มีทศนิยม)', variant: 'destructive' });
      return;
    }
    if (!recorder.name || (!recorder.staffId && !recorder.administratorId)) {
      toast({ title: 'เลือกผู้บันทึก', variant: 'destructive' });
      return;
    }
    savingLockRef.current = true;
    setSaving(true);
    try {
      const [{ data: latestSummary }, { data: custodyData, error: custodyError }] = await Promise.all([
        savingsSummaryService.getForStudent(student.id),
        savingsCustodyService.getForStudent(student.id),
      ]);
      if (custodyError) throw custodyError;
      const currentBalance = Number(
        latestSummary?.current_balance ?? savingsSummary?.current_balance ?? 0,
      );
      if (type === 'withdraw') {
        if (amt > currentBalance) {
          toast({
            title: 'ถอนไม่ได้',
            description: `ยอดคงเหลือรวมเพียง ${formatBaht(currentBalance)}`,
            variant: 'destructive',
          });
          return;
        }
        const custodian = findCustodianRow(
          (custodyData ?? []) as StudentSavingsCustody[],
          recorder.staffId,
          recorder.administratorId,
        );
        const custodianAvail = Math.max(
          0,
          Math.min(currentBalance, Number(custodian?.available_to_withdraw ?? 0)),
        );
        if (amt > custodianAvail) {
          toast({
            title: 'ถอนข้ามครูผู้รับฝากไม่ได้',
            description: `${recorder.name} มียอดที่นักเรียนฝากไว้เพียง ${formatBaht(custodianAvail)}`,
            variant: 'destructive',
          });
          return;
        }
      }
      const term = await termService.getActive();
      const { data: saved, error } = await savingsTransactionsService.insert({
        student_id: student.id,
        student_name: student.name,
        student_class: student.class,
        transaction_type: type,
        amount: amt,
        transaction_date: getBangkokTodayIso(),
        notes: savingsNotes.trim() || null,
        recorded_by: recorder.name,
        recorded_by_staff_id: recorder.staffId,
        recorded_by_administrator_id: recorder.administratorId,
        academic_year: term?.year ?? null,
        semester: term?.sem ?? null,
      });
      if (error) throw error;
      if (!saved?.[0]) throw new Error('ไม่ได้รับการยืนยันจากระบบ กรุณาตรวจสอบประวัติก่อนบันทึกซ้ำ');
      const balance_after = Number(saved[0].balance_after);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['savings-student-summaries'] }),
        queryClient.invalidateQueries({ queryKey: ['savings-transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['savings-stats'] }),
        queryClient.invalidateQueries({ queryKey: ['savings-bank'] }),
        queryClient.invalidateQueries({ queryKey: ['savings-statement'] }),
        queryClient.invalidateQueries({ queryKey: ['savings-account-preview'] }),
        queryClient.invalidateQueries({ queryKey: ['student-three-banks'] }),
        queryClient.invalidateQueries({ queryKey: ['scan-recorder', 'student-overview'] }),
      ]);
      const title = type === 'deposit' ? 'ฝากเงินสำเร็จ' : 'ถอนเงินสำเร็จ';
      const subtitle = `${student.name} — ${formatBaht(amt)} (คงเหลือ ${formatBaht(balance_after)})`;
      toast({ title, description: subtitle });
      setLastResult({ title, subtitle });

      if (ttsEnabled) {
        void speakThai([
          title,
          `ชื่อ ${getFirstName(student.name)}`,
          `${type === 'deposit' ? 'ฝาก' : 'ถอน'} ${thaiNumberToWords(amt)} บาท`,
          `ยอดคงเหลือ ${thaiNumberToWords(balance_after)} บาท`,
        ]);
      }

      if (quickRepeat) resetAll();
      else {
        setStudent(null);
        setMode('done');
      }
    } catch (error) {
      toast({
        title: 'บันทึกไม่สำเร็จ',
        description: savingsErrorMessage(error),
        variant: 'destructive',
      });
    } finally {
      savingLockRef.current = false;
      setSaving(false);
    }
  };

  const handleSubmitConduct = async () => {
    if (!student || savingLockRef.current || saving) return;
    const pts = Number(conductScore);
    if (!Number.isInteger(pts) || pts <= 0 || pts > 100) {
      toast({ title: 'กรอกคะแนนเป็นจำนวนเต็ม 1–100', variant: 'destructive' });
      return;
    }
    if (!conductReason.trim()) {
      toast({ title: 'กรุณาระบุเหตุผล', variant: 'destructive' });
      return;
    }
    if (!recorder.name || (!recorder.staffId && !recorder.administratorId)) {
      toast({ title: 'เลือกผู้บันทึก', variant: 'destructive' });
      return;
    }
    savingLockRef.current = true;
    setSaving(true);
    try {
      const term = await termService.getActive();
      const fallbackYear = String(new Date().getFullYear() + 543);
      const { error } = await conductService.insert({
        student_id: student.id,
        type: conductType,
        score: pts,
        category: conductCategory,
        reason: conductReason.trim(),
        recorded_by: recorder.name || null,
        recorded_by_staff_id: recorder.staffId,
        recorded_by_administrator_id: recorder.administratorId,
        academic_year: term?.year ?? fallbackYear,
        semester: term?.sem ?? '2',
      });
      if (error) throw error;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['conduct-scores'] }),
        queryClient.invalidateQueries({ queryKey: ['public-top-heroes'] }),
        queryClient.invalidateQueries({ queryKey: ['public-hero-profile'] }),
        queryClient.invalidateQueries({ queryKey: ['hall-of-fame-heroes'] }),
        queryClient.invalidateQueries({ queryKey: ['top-heroes'] }),
        queryClient.invalidateQueries({ queryKey: ['classroom-xp-sum'] }),
        queryClient.invalidateQueries({ queryKey: ['student-three-banks'] }),
        queryClient.invalidateQueries({ queryKey: ['scan-recorder', 'student-overview'] }),
      ]);
      const title =
        conductType === 'add' ? 'บันทึกคะแนนความดีสำเร็จ' : 'บันทึกหักคะแนนความประพฤติสำเร็จ';
      const subtitle = `${student.name} (${conductType === 'add' ? '+' : '-'}${pts} คะแนน) — ${conductReason.trim()}`;
      toast({ title, description: subtitle });
      setLastResult({ title, subtitle });
      if (quickRepeat) resetAll();
      else {
        setStudent(null);
        setMode('done');
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : err && typeof err === 'object' && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'เกิดข้อผิดพลาด';
      toast({ title: 'บันทึกไม่สำเร็จ', description: msg, variant: 'destructive' });
    } finally {
      savingLockRef.current = false;
      setSaving(false);
    }
  };

  const wasteTotal = useMemo(() => {
    const now = new Date();
    return wasteRows.reduce((sum, r) => {
      const cat = categories.find((c) => c.id === r.category_id);
      const qty = parseInt(r.quantity, 10);
      if (!cat || isNaN(qty) || qty <= 0) return sum;
      const { finalPoints } = computeRowPromotionPoints({
        quantity: qty,
        pointsPerItem: cat.points_per_item,
        categoryId: cat.id,
        promotions: activePromos,
        now,
      });
      return sum + finalPoints;
    }, 0);
  }, [wasteRows, categories, activePromos]);

  const wasteQtyByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of wasteRows) {
      const qty = parseInt(r.quantity || '0', 10);
      map.set(r.category_id, Number.isFinite(qty) ? qty : 0);
    }
    return map;
  }, [wasteRows]);

  return (
    <div className="container max-w-2xl mx-auto p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl font-extrabold text-foreground flex items-center gap-2">
          <QrCode className="w-5 h-5 text-bank-savings" />
          สแกนรับเข้าระบบ
        </h1>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={toggleTts}
            className={cn(
              'inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-colors',
              ttsEnabled
                ? 'bg-bank-savings-soft border-bank-savings-border text-bank-savings-ink'
                : 'border-border bg-card text-muted-foreground hover:bg-muted',
            )}
            title="เปิด/ปิดเสียงอ่านยืนยันยอดออมทรัพย์"
          >
            {ttsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{ttsEnabled ? 'เสียงอ่าน: เปิด' : 'เสียงอ่าน: ปิด'}</span>
          </button>
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={quickRepeat}
              onChange={(e) => setQuickRepeat(e.target.checked)}
              className="rounded border-input"
            />
            <span>
              <span className="font-semibold text-foreground">โหมดต่อเนื่อง</span> — สแกนต่อทันที
            </span>
          </label>
        </div>
      </div>

      <p className="text-xs text-muted-foreground hidden lg:block">
        กด <kbd className="px-1.5 py-0.5 bg-muted rounded border border-border text-[10px] font-mono">Ctrl+Shift+S</kbd>{' '}
        เปิดหน้านี้จากทุกที่
      </p>

      {/* Student preview header — sticky after scan */}
      {student && (
        <Card className="sticky top-2 z-10 border-bank-waste-border bg-bank-waste-soft/95 backdrop-blur">
          <CardContent className="p-3 flex items-center gap-3">
            <PersonAvatar
              name={student.name}
              photoUrl={student.photo_url}
              size="md"
              className="ring-2 ring-bank-waste shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="font-bold text-foreground truncate">{student.name}</div>
              <div className="text-xs text-muted-foreground">
                ชั้น {student.class}
                {student.class_number ? ` · เลขที่ ${student.class_number}` : ''}
              </div>
              <div className="flex flex-wrap gap-1 mt-1">
                {conductSummary && (
                  <Badge
                    variant="outline"
                    className="text-[10px] border-bank-virtue-border bg-card text-bank-virtue-ink"
                  >
                    ความดี {conductSummary.total} (แลกได้ {conductSummary.available})
                  </Badge>
                )}
                {wasteSummary && (
                  <Badge
                    variant="outline"
                    className="text-[10px] border-bank-waste-border bg-card text-bank-waste-ink"
                  >
                    ขยะ {wasteSummary.available_points ?? 0} แต้ม
                  </Badge>
                )}
                {savingsSummary && (
                  <Badge
                    variant="outline"
                    className="text-[10px] border-bank-savings-border bg-card text-bank-savings-ink"
                  >
                    เงินคงเหลือ {formatBaht(savingsSummary.current_balance)}
                  </Badge>
                )}
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetAll}
              className="gap-1 bg-card shrink-0"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">สแกนคนถัดไปทันที</span>
              <span className="sm:hidden">สแกนใหม่</span>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Recorder — visible during picking and forms */}
      {(mode === 'picking' || mode.startsWith('form-')) && (
        <Card className="border-border bg-card">
          <CardContent className="p-3">
            <RecorderSelect
              label="ผู้บันทึก"
              value={recorder}
              onChange={setRecorder}
              lockForNonAdmin
              required
            />
          </CardContent>
        </Card>
      )}

      {/* Mode: picking — choose bank action */}
      {mode === 'picking' && (
        <div className="grid grid-cols-1 gap-3">
          <button
            type="button"
            onClick={() => setMode('form-waste')}
            className="rounded-xl border-2 border-bank-waste-border bg-bank-waste-soft hover:bg-bank-waste-soft/80 p-4 flex items-center gap-3 text-left active:scale-[0.99] transition"
          >
            <div className="w-12 h-12 rounded-full bg-bank-waste text-bank-waste-foreground flex items-center justify-center shrink-0">
              <Recycle className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-bank-waste-ink">ฝากขยะ</div>
              <div className="text-xs text-muted-foreground">แตะเลือกประเภทขยะ + จำนวน → รับแต้มทันที</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('form-deposit')}
            className="rounded-xl border-2 border-bank-savings-border bg-bank-savings-soft hover:bg-bank-savings-soft/80 p-4 flex items-center gap-3 text-left active:scale-[0.99] transition"
          >
            <div className="w-12 h-12 rounded-full bg-bank-savings text-bank-savings-foreground flex items-center justify-center shrink-0">
              <ArrowDownToLine className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-bank-savings-ink">ฝากเงิน</div>
              <div className="text-xs text-muted-foreground">เพิ่มยอดเงินสะสมธนาคารพอเพียง</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('form-withdraw')}
            className="rounded-xl border-2 border-destructive/35 bg-destructive/5 hover:bg-destructive/10 p-4 flex items-center gap-3 text-left active:scale-[0.99] transition"
          >
            <div className="w-12 h-12 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shrink-0">
              <ArrowUpFromLine className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-destructive">ถอนเงิน</div>
              <div className="text-xs text-muted-foreground">
                คงเหลือ {formatBaht(savingsSummary?.current_balance)}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('form-conduct')}
            className="rounded-xl border-2 border-bank-virtue-border bg-bank-virtue-soft hover:bg-bank-virtue-soft/80 p-4 flex items-center gap-3 text-left active:scale-[0.99] transition"
          >
            <div className="w-12 h-12 rounded-full bg-bank-virtue text-bank-virtue-foreground flex items-center justify-center shrink-0">
              <Star className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-bank-virtue-ink">ความดี / ความประพฤติ</div>
              <div className="text-xs text-muted-foreground">
                {conductSummary
                  ? `สะสม ${conductSummary.total} คะแนน · พร้อมแลก ${conductSummary.available} คะแนน`
                  : 'บันทึกเพิ่ม/หักคะแนนความประพฤติ'}
              </div>
            </div>
          </button>
        </div>
      )}

      {/* Mode: form-waste (Fast tap-able category tiles + quick quantity chips) */}
      {mode === 'form-waste' && (
        <Card className="border-border bg-card">
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold flex items-center gap-2 text-bank-waste-ink">
                <Recycle className="w-5 h-5 text-bank-waste" /> ฝากขยะ
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setMode('picking')} className="gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> เปลี่ยน
              </Button>
            </div>

            {/* Tap-able category tiles */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">
                แตะเลือกประเภทขยะ (แตะซ้ำเพื่อบวก +1 ชิ้น)
              </Label>
              {wasteMetaQuery.isPending ? (
                <p className="text-xs text-muted-foreground py-3">กำลังโหลดประเภทขยะ...</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {categories.map((cat) => {
                    const qty = wasteQtyByCategory.get(cat.id) ?? 0;
                    const active = qty > 0;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => tapWasteCategory(cat.id)}
                        className={cn(
                          'relative rounded-xl border p-3 text-left transition-all active:scale-[0.98] min-h-16 flex flex-col justify-between',
                          active
                            ? 'border-bank-waste bg-bank-waste-soft ring-2 ring-bank-waste/25'
                            : 'border-border bg-card hover:bg-muted/50 hover:border-bank-waste-border',
                        )}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="text-xs sm:text-sm font-bold text-foreground leading-tight line-clamp-2">
                            {cat.name}
                          </span>
                          {active && (
                            <span className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-bank-waste text-bank-waste-foreground text-xs font-extrabold tabular-nums shrink-0">
                              {qty}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-bank-waste-ink mt-1 tabular-nums">
                          +{cat.points_per_item} แต้ม/ชิ้น
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Selected rows with quick quantity chips (+1 / +5 / +10 / +20) */}
            {wasteRows.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-foreground">
                    รายการที่เลือก ({wasteRows.length} ประเภท)
                  </Label>
                  <button
                    type="button"
                    onClick={() => setWasteRows([])}
                    className="text-xs font-semibold text-muted-foreground hover:text-destructive inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> ล้างทั้งหมด
                  </button>
                </div>

                {wasteRows.map((row) => {
                  const cat = categories.find((c) => c.id === row.category_id);
                  if (!cat) return null;
                  return (
                    <div
                      key={row.category_id}
                      className="rounded-xl border border-border bg-muted/25 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground truncate">{cat.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {cat.points_per_item} แต้ม/ชิ้น
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={row.quantity}
                            onChange={(e) => setWasteQty(row.category_id, e.target.value)}
                            aria-label={`จำนวน ${cat.name}`}
                            className="w-20 h-9 text-right font-extrabold tabular-nums bg-card"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeWasteCategory(row.category_id)}
                            aria-label={`ลบ ${cat.name}`}
                            className="h-9 w-9 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {WASTE_QUICK_QTYS.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => addWasteQty(row.category_id, q)}
                            className="min-h-8 px-2.5 py-1 rounded-lg border border-bank-waste-border bg-card text-xs font-bold tabular-nums text-bank-waste-ink hover:bg-bank-waste-soft transition-colors"
                          >
                            +{q} ชิ้น
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-1">
              <Label className="text-xs">หมายเหตุ (ไม่บังคับ)</Label>
              <Input value={wasteNotes} onChange={(e) => setWasteNotes(e.target.value)} />
            </div>

            <div className="flex items-center justify-between bg-bank-waste-soft border border-bank-waste-border rounded-xl px-3.5 py-2.5">
              <span className="text-xs font-bold text-bank-waste-ink">แต้มที่จะได้รับ</span>
              <span className="text-xl font-black text-bank-waste-ink tabular-nums">
                +{wasteTotal.toLocaleString('th-TH')} แต้ม
              </span>
            </div>

            <Button
              type="button"
              onClick={handleSubmitWaste}
              disabled={saving || wasteTotal === 0}
              className="w-full min-h-11 bg-bank-waste hover:bg-bank-waste/90 text-bank-waste-foreground font-bold gap-2"
            >
              <Check className="w-4 h-4" /> {saving ? 'กำลังบันทึก...' : 'บันทึกฝากขยะ'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Mode: form-deposit / form-withdraw */}
      {(mode === 'form-deposit' || mode === 'form-withdraw') && student && (
        <Card className="border-border bg-card">
          <CardContent className="p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2
                className={cn(
                  'font-bold flex items-center gap-2',
                  mode === 'form-deposit' ? 'text-bank-savings-ink' : 'text-destructive',
                )}
              >
                {mode === 'form-deposit' ? (
                  <>
                    <ArrowDownToLine className="w-5 h-5 text-bank-savings" /> ฝากเงิน
                  </>
                ) : (
                  <>
                    <ArrowUpFromLine className="w-5 h-5 text-destructive" /> ถอนเงิน
                  </>
                )}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setMode('picking')} className="gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> เปลี่ยน
              </Button>
            </div>

            <SavingsAccountPreviewCard
              studentName={student.name}
              studentClass={student.class}
              studentPhotoUrl={student.photo_url}
              summary={savingsSummary}
              custodyRows={custodyRows}
              loading={custodyQuery.isLoading}
              isError={custodyQuery.isError}
              onRetry={() => void custodyQuery.refetch()}
              selectedStaffId={recorder.staffId}
              selectedAdministratorId={recorder.administratorId}
              selectedRecorderName={recorder.name}
              transactionType={mode === 'form-deposit' ? 'deposit' : 'withdraw'}
              pendingAmount={Number.isFinite(parsedSavingsAmt) ? parsedSavingsAmt : 0}
              onFillMaxWithdraw={(maxAmt) => setAmount(String(maxAmt))}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs font-semibold">จำนวนเงิน (บาท)</Label>
                {amount && (
                  <button
                    type="button"
                    onClick={() => setAmount('')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-destructive"
                  >
                    <RotateCcw className="w-3 h-3" /> ล้างยอด
                  </button>
                )}
              </div>
              <Input
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onWheel={(e) => e.currentTarget.blur()}
                className="text-lg font-extrabold tabular-nums"
                autoFocus
              />
              {/* Additive quick-amount chips */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_AMOUNTS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => addQuickSavingsAmount(v)}
                    className="min-h-9 px-3 py-1 rounded-lg border border-border bg-card text-sm font-bold tabular-nums text-foreground hover:bg-bank-savings-soft hover:border-bank-savings-border hover:text-bank-savings-ink transition-colors active:translate-y-px"
                  >
                    +{v}
                  </button>
                ))}
                {mode === 'form-withdraw' && custodianAvailable > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmount(String(custodianAvailable))}
                    className="min-h-9 px-3 py-1 rounded-lg border border-primary/40 bg-primary/10 text-xs font-bold text-primary hover:bg-primary/15 transition-colors"
                  >
                    ถอนทั้งหมด ({formatBaht(custodianAvailable)})
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">หมายเหตุ (ไม่บังคับ)</Label>
              <Input value={savingsNotes} onChange={(e) => setSavingsNotes(e.target.value)} />
            </div>

            <Button
              type="button"
              onClick={() => handleSubmitSavings(mode === 'form-deposit' ? 'deposit' : 'withdraw')}
              disabled={saving || withdrawExceedsCustodian}
              className={cn(
                'w-full min-h-11 gap-2 font-bold',
                mode === 'form-deposit'
                  ? 'bg-bank-savings hover:bg-bank-savings/90 text-bank-savings-foreground'
                  : 'bg-destructive hover:bg-destructive/90 text-destructive-foreground',
              )}
            >
              <Check className="w-4 h-4" />
              {saving
                ? 'กำลังบันทึก...'
                : mode === 'form-deposit'
                  ? 'บันทึกฝากเงิน'
                  : 'บันทึกถอนเงิน'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Mode: form-conduct */}
      {mode === 'form-conduct' && (
        <Card className="border-border bg-card">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className={cn('font-bold flex items-center gap-2 text-bank-virtue-ink')}>
                <Star className="w-5 h-5 text-bank-virtue" />
                ความดี / ความประพฤติ
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setMode('picking')}
                className={cn('gap-1')}
              >
                <ArrowLeft className="w-3.5 h-3.5" /> เปลี่ยน
              </Button>
            </div>

            {conductSummary && (
              <div
                className={cn(
                  'flex items-center justify-between bg-bank-virtue-soft border border-bank-virtue-border rounded-md px-3 py-2 text-xs',
                )}
              >
                <span className={cn('font-medium text-bank-virtue-ink')}>คะแนนความดีปัจจุบัน</span>
                <span className={cn('font-bold text-bank-virtue-ink tabular-nums')}>
                  สะสม {conductSummary.total} · พร้อมแลก {conductSummary.available}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={conductType === 'add' ? 'default' : 'outline'}
                onClick={() => {
                  setConductType('add');
                  setConductCategory('publicMind');
                }}
                disabled={saving}
                className={cn(
                  'gap-1.5 font-bold',
                  conductType === 'add'
                    ? 'bg-bank-virtue hover:bg-bank-virtue/90 text-bank-virtue-foreground'
                    : 'border-border text-foreground',
                )}
              >
                <Plus className="w-4 h-4" /> บวกความดี
              </Button>
              <Button
                type="button"
                variant={conductType === 'deduct' ? 'default' : 'outline'}
                onClick={() => {
                  setConductType('deduct');
                  setConductCategory('discipline');
                }}
                disabled={saving}
                className={cn(
                  'gap-1.5 font-bold',
                  conductType === 'deduct'
                    ? 'bg-destructive hover:bg-destructive/90 text-destructive-foreground'
                    : 'border-border text-foreground',
                )}
              >
                <Minus className="w-4 h-4" /> หักคะแนน
              </Button>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">ทางลัดด่วน (แตะเพื่อกรอกอัตโนมัติ)</Label>
              <div className="flex flex-wrap gap-1.5">
                {CONDUCT_PRESETS.map((preset) => {
                  const activePreset =
                    conductType === preset.type &&
                    conductCategory === preset.category &&
                    conductScore === String(preset.score) &&
                    conductReason === preset.reason;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={saving}
                      onClick={() => {
                        setConductType(preset.type);
                        setConductCategory(preset.category);
                        setConductScore(String(preset.score));
                        setConductReason(preset.reason);
                      }}
                      className={cn(
                        'px-2.5 py-1 rounded-full border text-xs font-semibold transition-colors',
                        activePreset
                          ? preset.type === 'add'
                            ? 'bg-bank-virtue text-bank-virtue-foreground border-bank-virtue'
                            : 'bg-destructive text-destructive-foreground border-destructive'
                          : preset.type === 'add'
                            ? 'bg-bank-virtue-soft text-bank-virtue-ink border-bank-virtue-border hover:bg-bank-virtue-soft/80'
                            : 'bg-destructive/5 text-destructive border-destructive/30 hover:bg-destructive/10',
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">หมวดหมู่</Label>
              <Select value={conductCategory} onValueChange={setConductCategory} disabled={saving}>
                <SelectTrigger>
                  <SelectValue placeholder="เลือกหมวดหมู่" />
                </SelectTrigger>
                <SelectContent>
                  {CONDUCT_CATEGORY_OPTIONS.map((c) => (
                    <SelectItem key={c.key} value={c.key}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">เหตุผล *</Label>
              <Input
                value={conductReason}
                onChange={(e) => setConductReason(e.target.value)}
                placeholder="ระบุเหตุผลความดีหรือพฤติกรรม..."
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">จำนวนคะแนน</Label>
              <div className="flex flex-wrap gap-1.5">
                {CONDUCT_QUICK_SCORES.map((v) => {
                  const activeScore = conductScore === String(v);
                  return (
                    <button
                      key={v}
                      type="button"
                      disabled={saving}
                      onClick={() => setConductScore(String(v))}
                      className={cn(
                        'px-3 py-1.5 rounded-md border text-sm font-bold tabular-nums transition-colors',
                        activeScore
                          ? conductType === 'add'
                            ? 'border-bank-virtue bg-bank-virtue-soft text-bank-virtue-ink'
                            : 'border-destructive bg-destructive/10 text-destructive'
                          : 'border-border bg-card text-foreground hover:bg-muted',
                      )}
                    >
                      {conductType === 'add' ? `+${v}` : `-${v}`}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={saving}
                  onClick={() =>
                    setConductScore((prev) => {
                      const cur = parseInt(prev, 10);
                      if (isNaN(cur) || cur <= 1) return '1';
                      if (cur > 100) return '100';
                      return String(cur - 1);
                    })
                  }
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100}
                  step={1}
                  value={conductScore}
                  onChange={(e) => setConductScore(e.target.value)}
                  onBlur={() => {
                    const val = parseInt(conductScore, 10);
                    if (isNaN(val) || val < 1) setConductScore('1');
                    else if (val > 100) setConductScore('100');
                    else setConductScore(String(val));
                  }}
                  onWheel={(e) => e.currentTarget.blur()}
                  disabled={saving}
                  className={cn('w-20 text-center text-lg font-bold tabular-nums')}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={saving}
                  onClick={() =>
                    setConductScore((prev) => {
                      const cur = parseInt(prev, 10);
                      if (isNaN(cur) || cur < 1) return '1';
                      if (cur >= 100) return '100';
                      return String(cur + 1);
                    })
                  }
                >
                  <Plus className="w-4 h-4" />
                </Button>
                <span className={cn('text-xs text-muted-foreground')}>คะแนน (1–100)</span>
              </div>
            </div>

            <Button
              type="button"
              onClick={handleSubmitConduct}
              disabled={saving || !conductReason.trim()}
              className={cn(
                'w-full min-h-11 gap-2 font-bold',
                conductType === 'add'
                  ? 'bg-bank-virtue hover:bg-bank-virtue/90 text-bank-virtue-foreground'
                  : 'bg-destructive hover:bg-destructive/90 text-destructive-foreground',
              )}
            >
              <Check className="w-4 h-4" />
              {saving
                ? 'กำลังบันทึก...'
                : conductType === 'add'
                  ? `บันทึกความดี (+${Math.max(1, Math.min(100, parseInt(conductScore, 10) || 1))})`
                  : `บันทึกหักคะแนน (-${Math.max(1, Math.min(100, parseInt(conductScore, 10) || 1))})`}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Mode: done — instant next-scan CTA */}
      {mode === 'done' && (
        <Card className="border-border bg-card">
          <CardContent className="p-6 text-center space-y-3">
            <div className="w-16 h-16 mx-auto bg-bank-waste-soft border border-bank-waste-border rounded-full flex items-center justify-center">
              <Check className="w-8 h-8 text-bank-waste" />
            </div>
            <div className="font-bold text-foreground text-base">
              {lastResult?.title ?? 'พร้อมสแกนนักเรียนคนถัดไป'}
            </div>
            {lastResult?.subtitle && (
              <p className="text-xs text-muted-foreground">{lastResult.subtitle}</p>
            )}
            <Button
              type="button"
              onClick={resetAll}
              className="w-full min-h-11 gap-2 bg-bank-savings hover:bg-bank-savings/90 text-bank-savings-foreground font-bold"
            >
              <QrCode className="w-4 h-4" /> สแกนคนถัดไปทันที
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Scanner Dialog — open during mode === 'scanning' */}
      <StudentQRScanner
        open={mode === 'scanning'}
        onClose={() => {
          if (mode === 'scanning' && !student) setMode('done');
        }}
        onScanned={handleScanned}
      />
    </div>
  );
}
