import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  List,
  Users,
  Trash2,
  Pencil,
  PiggyBank,
  Wallet,
  TrendingUp,
  QrCode,
  Database,
  UserCheck,
  LayoutGrid,
  RefreshCw,
  Coins,
  Volume2,
  VolumeX,
  RotateCcw,
} from 'lucide-react';
import { QuickStudentPicker } from '@/components/admin/waste-bank/QuickStudentPicker';
import { cn } from '@/lib/utils';
import { formatBaht } from '@/lib/savings-statement';
import { BackupsTabContent } from './BackupsTabContent';
import { TeacherSummaryTab } from './TeacherSummaryTab';
import { StudentSummaryTab } from './StudentSummaryTab';
import { ClassroomBatchDepositTab } from './ClassroomBatchDepositTab';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import {
  savingsCustodyService,
  savingsTransactionsService,
  savingsErrorMessage,
  savingsSummaryService,
  studentsService,
  termService,
} from '@/services';
import type {
  SavingsTransaction,
  SavingsStudentSummary,
  SavingsTransactionType,
  StudentSavingsCustody,
} from '@/services/savings.service';
import {
  SavingsAccountPreviewCard,
  findCustodianRow,
} from './SavingsAccountPreviewCard';
import { BankKpiStrip, BankTabBar, type BankKpiItem, type BankTabItem } from '@/components/bank';
import { TermBanner } from '@/components/admin/waste-bank/TermBanner';
import {
  RecorderSelect,
  EMPTY_RECORDER,
  type RecorderValue,
} from '@/components/admin/shared/RecorderSelect';
import { StudentQRScanner } from '@/components/shared/StudentQRScanner';
import { formatThaiDateMedium, getBangkokTodayIso } from '@/lib/thaiDate';
import { ThaiDatePicker } from '@/components/shared/ThaiDatePicker';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { ConfirmDialog } from '@/components/admin/shared/ConfirmDialog';
import { getFirstName, speakThai, thaiNumberToWords } from '@/lib/thaiSpeech';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const CLASSES = ['อ.1', 'อ.2', 'อ.3', 'ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'];
const QUICK_AMOUNTS = [5, 10, 20, 50, 100] as const;
const HISTORY_PAGE_SIZE = 50;

interface StudentOption {
  id: string;
  name: string;
  class: string;
  photo_url: string | null;
}

interface DepositConfirmation {
  studentName: string;
  photoUrl: string | null;
  amount: number;
  balanceAfter: number;
  transactionType: SavingsTransactionType;
}

type ActiveTab = 'record' | 'batch' | 'summary' | 'history' | 'backups' | 'teachers';

const MANAGEMENT_TABS: ReadonlyArray<BankTabItem<ActiveTab>> = [
  { value: 'record', label: 'บันทึกธุรกรรม', shortLabel: 'บันทึก', icon: TrendingUp },
  { value: 'batch', label: 'บันทึกประจำชั้น', shortLabel: 'ประจำชั้น', icon: Coins },
  { value: 'summary', label: 'สรุปยอดรายคน', shortLabel: 'รายคน', icon: Users },
  { value: 'history', label: 'ประวัติธุรกรรม', shortLabel: 'ประวัติ', icon: List },
  { value: 'teachers', label: 'สรุปรายครู', shortLabel: 'รายครู', icon: UserCheck },
  { value: 'backups', label: 'ระบบสำรองข้อมูล', shortLabel: 'สำรอง', icon: Database },
];

const editTxnSchema = z.object({
  transaction_type: z.enum(['deposit', 'withdraw']),
  amount: z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v), 'กรุณากรอกจำนวนเต็มบาท (ไม่มีทศนิยม)')
    .refine((v) => {
      const n = Number(v);
      return Number.isInteger(n) && n > 0 && n < 100_000_000;
    }, 'จำนวนเงินต้องมากกว่า 0 และน้อยกว่า 100,000,000 บาท'),
  transaction_date: z.string().min(10, 'กรุณาเลือกวันที่ทำรายการ'),
  notes: z.string().max(200, 'หมายเหตุต้องไม่เกิน 200 ตัวอักษร').optional().default(''),
});

type EditTxnValues = z.infer<typeof editTxnSchema>;

const fmtBaht = (n: number | null | undefined) => formatBaht(n, { empty: '—' });

export const SavingsBankManagement = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('record');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const today = getBangkokTodayIso();
  const [form, setForm] = useState({
    transaction_type: 'deposit' as SavingsTransactionType,
    student_class: '',
    student_id: '',
    student_name: '',
    amount: '',
    transaction_date: today,
    notes: '',
  });
  const [studentOptions, setStudentOptions] = useState<StudentOption[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [quickMode, setQuickMode] = useState(
    () => localStorage.getItem('savings_quick_mode') === '1',
  );
  const toggleQuickMode = () =>
    setQuickMode((prev) => {
      const next = !prev;
      localStorage.setItem('savings_quick_mode', next ? '1' : '0');
      return next;
    });

  // User-triggered default: TTS starts muted unless teacher explicitly enables it
  const [ttsEnabled, setTtsEnabled] = useState(
    () => localStorage.getItem('savings_tts_enabled') === '1',
  );
  const toggleTts = () =>
    setTtsEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('savings_tts_enabled', next ? '1' : '0');
      return next;
    });

  const [recorder, setRecorder] = useState<RecorderValue>(EMPTY_RECORDER);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [quickRepeat, setQuickRepeat] = useState(false);
  const [depositConfirmation, setDepositConfirmation] = useState<DepositConfirmation | null>(null);
  const [speechComplete, setSpeechComplete] = useState(true);
  const speechRequestRef = useRef(0);

  const [historyTypeFilter, setHistoryTypeFilter] = useState<'all' | SavingsTransactionType>('all');
  const [historyClassFilter, setHistoryClassFilter] = useState('all');
  const [historySearch, setHistorySearch] = useState('');
  const [historyPage, setHistoryPage] = useState(0);
  const [deleteTransactionId, setDeleteTransactionId] = useState<string | null>(null);
  const [editingTxn, setEditingTxn] = useState<SavingsTransaction | null>(null);

  const transactionsQuery = useQuery<SavingsTransaction[]>({
    queryKey: ['savings-transactions'],
    queryFn: async () => {
      const { data, error } = await savingsTransactionsService.getAll();
      if (error) throw error;
      return (data ?? []) as unknown as SavingsTransaction[];
    },
    staleTime: 30_000,
  });

  const summariesQuery = useQuery<SavingsStudentSummary[]>({
    queryKey: ['savings-student-summaries'],
    queryFn: async () => {
      const { data, error } = await savingsSummaryService.getAll();
      if (error) throw error;
      return (data ?? []) as unknown as SavingsStudentSummary[];
    },
    staleTime: 30_000,
  });

  const transactions = useMemo(
    () => transactionsQuery.data ?? [],
    [transactionsQuery.data],
  );
  const summaries = useMemo(
    () => summariesQuery.data ?? [],
    [summariesQuery.data],
  );
  const isRefreshing = transactionsQuery.isFetching || summariesQuery.isFetching;

  useEffect(() => {
    if (!form.student_class) {
      setStudentOptions([]);
      setForm((p) => ({ ...p, student_id: '', student_name: '' }));
      return;
    }
    let active = true;
    setLoadingStudents(true);
    (async () => {
      const { data } = await studentsService.getByClass(form.student_class);
      if (!active) return;
      const opts = (data || []).map((s) => ({
        id: s.id,
        name: s.name,
        class: s.class,
        photo_url: s.photo_url ?? null,
      }));
      setStudentOptions(opts);
      setLoadingStudents(false);
      // Keep student_id if still valid in newly loaded class (e.g. QR scan setting both class+id)
      setForm((p) => {
        const stillValid = p.student_id && opts.some((o) => o.id === p.student_id);
        if (stillValid) return p;
        return { ...p, student_id: '', student_name: '' };
      });
    })();
    return () => {
      active = false;
    };
  }, [form.student_class]);

  useEffect(() => {
    if (!depositConfirmation || !speechComplete) return;
    const delayMs = ttsEnabled ? 800 : 1800;
    const timer = window.setTimeout(() => {
      setDepositConfirmation(null);
      if (quickRepeat) setScannerOpen(true);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [depositConfirmation, quickRepeat, speechComplete, ttsEnabled]);

  const closeDepositConfirmation = (openScannerNow = false) => {
    speechRequestRef.current += 1;
    setDepositConfirmation(null);
    if (openScannerNow || quickRepeat) setScannerOpen(true);
  };

  const invalidateSavingsCaches = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['savings-student-summaries'] }),
      queryClient.invalidateQueries({ queryKey: ['savings-transactions'] }),
      queryClient.invalidateQueries({ queryKey: ['savings-stats'] }),
      queryClient.invalidateQueries({ queryKey: ['savings-bank'] }),
      queryClient.invalidateQueries({ queryKey: ['savings-statement'] }),
      queryClient.invalidateQueries({ queryKey: ['savings-account-preview'] }),
      queryClient.invalidateQueries({ queryKey: ['public-hero-profile'] }),
      queryClient.invalidateQueries({ queryKey: ['student-three-banks'] }),
    ]);
  };

  const refreshAll = async () => {
    await invalidateSavingsCaches();
  };

  const handleAddQuickAmount = (delta: number) => {
    setForm((p) => {
      const current = parseInt(p.amount || '0', 10);
      const next = (Number.isFinite(current) && current > 0 ? current : 0) + delta;
      return { ...p, amount: String(next) };
    });
  };

  const handleQRScanned = async (studentId: string) => {
    setScannerOpen(false);
    const { data, error } = await studentsService.getById(studentId);
    if (error || !data) {
      toast({
        title: 'ไม่พบนักเรียน',
        description: 'QR ไม่ถูกต้องหรือนักเรียนถูกลบ',
        variant: 'destructive',
      });
      return;
    }
    const { data: classmates } = await studentsService.getByClass(data.class);
    setStudentOptions(
      (classmates || []).map((s) => ({
        id: s.id,
        name: s.name,
        class: s.class,
        photo_url: s.photo_url ?? null,
      })),
    );
    setForm((p) => ({
      ...p,
      student_class: data.class,
      student_id: data.id,
      student_name: data.name,
    }));
    toast({ title: `เลือก: ${data.name} (${data.class})` });
  };

  const handleSubmit = async () => {
    if (submitLockRef.current || isSubmitting) return;
    if (!form.student_id) {
      toast({ title: 'กรุณาเลือกนักเรียน', variant: 'destructive' });
      return;
    }
    const amount = Number(form.amount);
    if (!Number.isInteger(amount) || amount <= 0 || amount >= 100000000) {
      toast({ title: 'กรุณากรอกจำนวนเต็ม (ไม่มีทศนิยม)', variant: 'destructive' });
      return;
    }
    if (!recorder.name || (!recorder.staffId && !recorder.administratorId)) {
      toast({ title: 'กรุณาเลือกผู้บันทึก', variant: 'destructive' });
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    try {
      if (form.transaction_type === 'withdraw') {
        const [{ data: summary }, { data: custodyData, error: custodyError }] = await Promise.all([
          savingsSummaryService.getForStudent(form.student_id),
          savingsCustodyService.getForStudent(form.student_id),
        ]);
        if (custodyError) throw custodyError;
        const current = Number(summary?.current_balance ?? 0);
        if (amount > current) {
          toast({
            title: 'ถอนไม่ได้',
            description: `ยอดคงเหลือรวมเพียง ${fmtBaht(current)} — ถอนเกินยอด`,
            variant: 'destructive',
          });
          return;
        }
        const rows = (custodyData ?? []) as StudentSavingsCustody[];
        const custodian = findCustodianRow(rows, recorder.staffId, recorder.administratorId);
        const custodianAvail = Math.max(0, Math.min(current, Number(custodian?.available_to_withdraw ?? 0)));
        if (amount > custodianAvail) {
          toast({
            title: 'ถอนข้ามครูผู้รับฝากไม่ได้',
            description: `${recorder.name} มียอดเงินฝากของนักเรียนคนนี้เพียง ${fmtBaht(custodianAvail)} (ถอนได้เฉพาะกับครูที่รับฝากเงินไว้เท่านั้น)`,
            variant: 'destructive',
          });
          return;
        }
      }

      const term = await termService.getActive();
      const studentOpt = studentOptions.find((s) => s.id === form.student_id);
      const { data: saved, error } = await savingsTransactionsService.insert({
        student_id: form.student_id,
        student_name: studentOpt?.name ?? form.student_name,
        student_class: form.student_class,
        transaction_type: form.transaction_type,
        amount,
        transaction_date: form.transaction_date,
        notes: form.notes || null,
        recorded_by: recorder.name,
        recorded_by_staff_id: recorder.staffId,
        recorded_by_administrator_id: recorder.administratorId,
        academic_year: term?.year ?? null,
        semester: term?.sem ?? null,
      });

      if (error) throw error;
      if (!saved?.[0]) throw new Error('ไม่ได้รับการยืนยันจากระบบ กรุณาตรวจสอบประวัติก่อนบันทึกซ้ำ');
      const balance_after = Number(saved[0].balance_after);

      toast({
        title: form.transaction_type === 'deposit' ? 'ฝากเงินสำเร็จ' : 'ถอนเงินสำเร็จ',
        description: `${studentOpt?.name} — ${fmtBaht(amount)} (คงเหลือ ${fmtBaht(balance_after)})`,
      });

      const studentName = studentOpt?.name ?? form.student_name;
      const transactionType = form.transaction_type;
      setDepositConfirmation({
        studentName,
        photoUrl: studentOpt?.photo_url ?? null,
        amount,
        balanceAfter: balance_after,
        transactionType,
      });

      const speechRequest = ++speechRequestRef.current;
      if (ttsEnabled) {
        setSpeechComplete(false);
        void speakThai([
          `${transactionType === 'deposit' ? 'ฝาก' : 'ถอน'}เงินสำเร็จ`,
          `ชื่อ ${getFirstName(studentName)}`,
          `${transactionType === 'deposit' ? 'ฝาก' : 'ถอน'} ${thaiNumberToWords(amount)} บาท`,
          `ยอดคงเหลือ ${thaiNumberToWords(balance_after)} บาท`,
        ]).then(({ spoken }) => {
          if (speechRequest !== speechRequestRef.current) return;
          if (spoken) setSpeechComplete(true);
          else {
            window.setTimeout(() => {
              if (speechRequest === speechRequestRef.current) setSpeechComplete(true);
            }, 3000);
          }
        });
      } else {
        setSpeechComplete(true);
      }

      setForm((p) => ({
        ...p,
        student_id: '',
        student_name: '',
        amount: '',
        notes: '',
      }));
      await invalidateSavingsCaches();
    } catch (err) {
      const msg = savingsErrorMessage(err);
      toast({ title: 'บันทึกไม่สำเร็จ', description: msg, variant: 'destructive' });
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const accountPreviewQuery = useQuery({
    queryKey: ['savings-account-preview', form.student_id],
    enabled: Boolean(form.student_id),
    queryFn: async () => {
      const [summaryRes, custodyRes] = await Promise.all([
        savingsSummaryService.getForStudent(form.student_id),
        savingsCustodyService.getForStudent(form.student_id),
      ]);
      if (summaryRes.error) throw summaryRes.error;
      if (custodyRes.error) throw custodyRes.error;
      return {
        summary: (summaryRes.data ?? null) as unknown as SavingsStudentSummary | null,
        custodyRows: (custodyRes.data ?? []) as StudentSavingsCustody[],
      };
    },
  });

  const selectedStudentOpt = useMemo(
    () => studentOptions.find((s) => s.id === form.student_id) ?? null,
    [studentOptions, form.student_id],
  );
  const previewSummary =
    accountPreviewQuery.data?.summary ??
    summaries.find((s) => s.student_id === form.student_id) ??
    null;
  const previewCustodyRows = accountPreviewQuery.data?.custodyRows ?? [];
  const matchedCustodian = findCustodianRow(
    previewCustodyRows,
    recorder.staffId,
    recorder.administratorId,
  );
  const totalStudentBalance = Number(previewSummary?.current_balance ?? 0);
  const custodianAvailable =
    recorder.staffId || recorder.administratorId
      ? Math.max(0, Math.min(totalStudentBalance, Number(matchedCustodian?.available_to_withdraw ?? 0)))
      : 0;
  const parsedAmount = Number(form.amount);
  const withdrawExceedsCustodian =
    form.transaction_type === 'withdraw' &&
    Boolean(form.student_id) &&
    Boolean(recorder.staffId || recorder.administratorId) &&
    (custodianAvailable <= 0 || (Number.isFinite(parsedAmount) && parsedAmount > custodianAvailable));

  const deleteTransactionMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await savingsTransactionsService.delete(id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast({ title: 'ลบรายการแล้ว' });
      await invalidateSavingsCaches();
    },
    onError: (error) => {
      toast({
        title: 'ลบไม่สำเร็จ',
        description: savingsErrorMessage(error),
        variant: 'destructive',
      });
    },
  });

  const confirmDeleteTransaction = () => {
    if (!deleteTransactionId) return;
    const id = deleteTransactionId;
    setDeleteTransactionId(null);
    deleteTransactionMutation.mutate(id);
  };

  // Edit transaction form (RHF + Zod)
  const editForm = useForm<EditTxnValues>({
    resolver: zodResolver(editTxnSchema),
    defaultValues: {
      transaction_type: 'deposit',
      amount: '',
      transaction_date: today,
      notes: '',
    },
  });

  const openEditDialog = (txn: SavingsTransaction) => {
    setEditingTxn(txn);
    editForm.reset({
      transaction_type: txn.transaction_type,
      amount: String(Math.round(Number(txn.amount ?? 0))),
      transaction_date: txn.transaction_date,
      notes: txn.notes ?? '',
    });
  };

  const updateTransactionMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: EditTxnValues }) => {
      const { error } = await savingsTransactionsService.update(id, {
        transaction_type: values.transaction_type,
        amount: Number(values.amount),
        transaction_date: values.transaction_date,
        notes: values.notes?.trim() ?? '',
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast({ title: 'แก้ไขรายการสำเร็จ', description: 'คำนวณยอดคงเหลือใหม่เรียบร้อยแล้ว' });
      setEditingTxn(null);
      await invalidateSavingsCaches();
    },
    onError: (error) => {
      toast({
        title: 'แก้ไขรายการไม่สำเร็จ',
        description: savingsErrorMessage(error),
        variant: 'destructive',
      });
    },
  });

  // Derived data
  const filteredTransactions = useMemo(() => {
    const normalizedSearch = historySearch.trim().toLocaleLowerCase('th-TH');
    return transactions.filter((t) => {
      if (historyTypeFilter !== 'all' && t.transaction_type !== historyTypeFilter) return false;
      if (historyClassFilter !== 'all' && t.student_class !== historyClassFilter) return false;
      if (normalizedSearch && !t.student_name.toLocaleLowerCase('th-TH').includes(normalizedSearch)) {
        return false;
      }
      return true;
    });
  }, [transactions, historyTypeFilter, historyClassFilter, historySearch]);

  const historyPageCount = Math.max(1, Math.ceil(filteredTransactions.length / HISTORY_PAGE_SIZE));
  const safeHistoryPage = Math.min(historyPage, historyPageCount - 1);
  const pagedTransactions = useMemo(
    () =>
      filteredTransactions.slice(
        safeHistoryPage * HISTORY_PAGE_SIZE,
        (safeHistoryPage + 1) * HISTORY_PAGE_SIZE,
      ),
    [filteredTransactions, safeHistoryPage],
  );

  const schoolTotals = useMemo(() => {
    return summaries.reduce(
      (acc, s) => ({
        deposits: acc.deposits + Number(s.total_deposits ?? 0),
        withdrawals: acc.withdrawals + Number(s.total_withdrawals ?? 0),
        balance: acc.balance + Number(s.current_balance ?? 0),
        savers: acc.savers + (Number(s.total_transactions ?? 0) > 0 ? 1 : 0),
      }),
      { deposits: 0, withdrawals: 0, balance: 0, savers: 0 },
    );
  }, [summaries]);

  const kpiItems: BankKpiItem[] = useMemo(
    () => [
      {
        key: 'savers',
        label: 'ผู้ออม',
        value: schoolTotals.savers,
        unit: 'คน',
        icon: Users,
        bank: 'savings',
      },
      {
        key: 'deposits',
        label: 'ยอดฝากรวม',
        value: formatBaht(schoolTotals.deposits, { suffix: '' }),
        unit: '฿',
        icon: ArrowDownToLine,
        tone: 'positive',
      },
      {
        key: 'withdrawals',
        label: 'ยอดถอนรวม',
        value: formatBaht(schoolTotals.withdrawals, { suffix: '' }),
        unit: '฿',
        icon: ArrowUpFromLine,
        tone: 'negative',
      },
      {
        key: 'balance',
        label: 'ยอดเงินคงเหลือสุทธิ',
        value: formatBaht(schoolTotals.balance, { suffix: '' }),
        unit: '฿',
        icon: Wallet,
        bank: 'savings',
      },
    ],
    [schoolTotals],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="text-xs font-bold uppercase tracking-[0.15em] text-bank-savings mb-1">
          ระบบบริการ
        </div>
        <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
          <PiggyBank className="w-7 h-7 text-bank-savings shrink-0" />
          ธนาคารพอเพียง
        </h2>
        <p className="text-sm text-muted-foreground font-medium mt-1">
          ระบบฝาก/ถอนเงินสำหรับนักเรียน — สอนวินัยการออมตามหลักปรัชญาเศรษฐกิจพอเพียง
        </p>
      </div>

      <TermBanner />

      {/* School totals — flat Light-only Quiet Operator KPI cards */}
      <BankKpiStrip
        items={kpiItems}
        bank="savings"
        columns={4}
        loading={summariesQuery.isPending}
        isError={summariesQuery.isError}
        errorMessage="โหลดยอดสะสมรวมไม่สำเร็จ"
        onRetry={() => void summariesQuery.refetch()}
      />

      {/* Tab navigation — horizontal scrollable on 360px */}
      <BankTabBar
        value={activeTab}
        onValueChange={setActiveTab}
        tabs={MANAGEMENT_TABS}
        bank="savings"
        ariaLabel="แท็บจัดการธนาคารพอเพียง"
      />

      {/* ─── Tab 1: Record ────────────────────────────────────────────── */}
      {activeTab === 'record' && (
        <div className={cn('bg-card rounded-2xl shadow-xs border border-border')}>
          <div className="px-4 sm:px-6 py-4 border-b border-border flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-base font-extrabold text-foreground">บันทึกฝาก/ถอนเงิน</h3>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={toggleTts}
                className={cn(
                  'flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors min-h-9',
                  ttsEnabled
                    ? 'bg-bank-savings-soft border-bank-savings-border text-bank-savings-ink'
                    : 'border-border text-muted-foreground hover:bg-muted',
                )}
                title="เปิด/ปิดเสียงอ่านยืนยันรายการหลังบันทึก"
              >
                {ttsEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>{ttsEnabled ? 'เปิดเสียงอ่าน' : 'ปิดเสียงอ่าน'}</span>
              </button>
              <button
                type="button"
                onClick={toggleQuickMode}
                className={cn(
                  'flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors min-h-9',
                  quickMode
                    ? 'bg-primary/10 border-primary text-primary'
                    : 'border-border text-muted-foreground hover:bg-muted',
                )}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                โหมดเลือกเร็ว
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            {/* Type toggle — SOLID HIGH CONTRAST */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, transaction_type: 'deposit' }))}
                className={cn(
                  'rounded-xl py-3.5 text-base font-extrabold transition flex items-center justify-center gap-2 active:translate-y-px',
                  form.transaction_type === 'deposit'
                    ? 'bg-bank-savings text-bank-savings-foreground shadow-sm ring-2 ring-bank-savings/30'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80',
                )}
              >
                <ArrowDownToLine className="w-5 h-5" /> ฝากเงิน
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, transaction_type: 'withdraw' }))}
                className={cn(
                  'rounded-xl py-3.5 text-base font-extrabold transition flex items-center justify-center gap-2 active:translate-y-px',
                  form.transaction_type === 'withdraw'
                    ? 'bg-destructive text-destructive-foreground shadow-sm ring-2 ring-destructive/30'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80',
                )}
              >
                <ArrowUpFromLine className="w-5 h-5" /> ถอนเงิน
              </button>
            </div>

            {/* Recorder ABOVE Student Preview so custodian withdrawal limit updates immediately */}
            <RecorderSelect value={recorder} onChange={setRecorder} lockForNonAdmin required />

            {/* QR Scanner shortcut */}
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => setScannerOpen(true)}
                className={cn(
                  'w-full gap-2 border-bank-savings-border bg-bank-savings-soft text-bank-savings-ink hover:bg-bank-savings-soft/80 font-bold',
                )}
              >
                <QrCode className="w-5 h-5" />
                สแกน QR นักเรียน
              </Button>
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={quickRepeat}
                  onChange={(e) => setQuickRepeat(e.target.checked)}
                  className="rounded border-border text-bank-savings focus:ring-bank-savings"
                />
                <span>
                  <span className="font-semibold text-foreground">โหมดต่อเนื่อง</span> — หลังบันทึกเปิดสแกนต่อทันที (เหมาะกับช่วงเช้านักเรียนต่อแถว)
                </span>
              </label>
            </div>

            {/* Class + Student */}
            {quickMode ? (
              <QuickStudentPicker
                classes={CLASSES}
                selectedClass={form.student_class}
                onClassChange={(v) => setForm((p) => ({ ...p, student_class: v }))}
                students={studentOptions}
                loadingStudents={loadingStudents}
                selectedStudentId={form.student_id}
                onStudentSelect={(id, name) =>
                  setForm((p) => ({ ...p, student_id: id, student_name: name }))
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    ชั้น
                  </Label>
                  <Select
                    value={form.student_class}
                    onValueChange={(v) => setForm((p) => ({ ...p, student_class: v }))}
                  >
                    <SelectTrigger className="border-border">
                      <SelectValue placeholder="เลือกชั้น" />
                    </SelectTrigger>
                    <SelectContent>
                      {CLASSES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    นักเรียน
                  </Label>
                  <Select
                    value={form.student_id}
                    onValueChange={(v) => setForm((p) => ({ ...p, student_id: v }))}
                    disabled={!form.student_class}
                  >
                    <SelectTrigger className="border-border">
                      <SelectValue
                        placeholder={form.student_class ? 'เลือกนักเรียน' : 'เลือกชั้นก่อน'}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {studentOptions.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          <div className="flex items-center gap-2">
                            <PersonAvatar name={s.name} photoUrl={s.photo_url} size="sm" />
                            <span>{s.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Account Preview Card (deposits, withdrawals, total & per-custodian limits) */}
            {form.student_id && (
              <SavingsAccountPreviewCard
                studentName={selectedStudentOpt?.name ?? form.student_name}
                studentClass={form.student_class || selectedStudentOpt?.class}
                studentPhotoUrl={selectedStudentOpt?.photo_url ?? previewSummary?.photo_url ?? null}
                summary={previewSummary}
                custodyRows={previewCustodyRows}
                loading={accountPreviewQuery.isLoading}
                isError={accountPreviewQuery.isError}
                onRetry={() => void accountPreviewQuery.refetch()}
                selectedStaffId={recorder.staffId}
                selectedAdministratorId={recorder.administratorId}
                selectedRecorderName={recorder.name}
                transactionType={form.transaction_type}
                pendingAmount={Number.isFinite(parsedAmount) ? parsedAmount : 0}
                onFillMaxWithdraw={(maxAmt) => setForm((p) => ({ ...p, amount: String(maxAmt) }))}
              />
            )}

            {/* Amount + Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    จำนวนเงิน (บาท)
                  </Label>
                  {form.amount && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, amount: '' }))}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-destructive"
                    >
                      <RotateCcw className="w-3 h-3" />
                      ล้างยอด
                    </button>
                  )}
                </div>
                <Input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={form.amount}
                  onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  onWheel={(e) => e.currentTarget.blur()}
                  placeholder="0"
                  className={cn('border-border font-bold tabular-nums text-base')}
                />
                {/* Additive quick-amount chips */}
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_AMOUNTS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => handleAddQuickAmount(v)}
                      className={cn(
                        'min-h-9 px-3 py-1 rounded-lg border border-border bg-card text-sm font-bold tabular-nums text-foreground transition-colors hover:bg-bank-savings-soft hover:border-bank-savings-border hover:text-bank-savings-ink active:translate-y-px',
                      )}
                    >
                      +{v}
                    </button>
                  ))}
                  {form.transaction_type === 'withdraw' &&
                    Boolean(form.student_id) &&
                    custodianAvailable > 0 && (
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, amount: String(custodianAvailable) }))}
                        className="min-h-9 px-3 py-1 rounded-lg border border-primary/40 bg-primary/10 text-xs font-bold text-primary hover:bg-primary/15 transition-colors"
                      >
                        ถอนทั้งหมด ({fmtBaht(custodianAvailable)})
                      </button>
                    )}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  วันที่
                </Label>
                <ThaiDatePicker
                  value={form.transaction_date}
                  onChange={(v) => setForm((p) => ({ ...p, transaction_date: v }))}
                  dateFormat="full"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                หมายเหตุ (ถ้ามี)
              </Label>
              <Input
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="เช่น ฝากประจำสัปดาห์"
                className="border-border"
              />
            </div>

            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || withdrawExceedsCustodian}
              size="lg"
              className={cn(
                'w-full text-base font-extrabold shadow-xs active:translate-y-px',
                form.transaction_type === 'deposit'
                  ? 'bg-bank-savings hover:bg-bank-savings/90 text-bank-savings-foreground'
                  : 'bg-destructive hover:bg-destructive/90 text-destructive-foreground',
              )}
            >
              {isSubmitting
                ? 'กำลังบันทึก...'
                : form.transaction_type === 'deposit'
                  ? 'บันทึกฝากเงิน'
                  : 'บันทึกถอนเงิน'}
            </Button>
          </div>
        </div>
      )}

      {/* Confirmation Dialog with instant skip/next-scan CTA */}
      <Dialog
        open={depositConfirmation !== null}
        onOpenChange={(open) => {
          if (!open && depositConfirmation) closeDepositConfirmation(false);
        }}
      >
        <DialogContent className="max-w-2xl border-border bg-card px-5 py-7 text-center sm:px-8 sm:py-8">
          {depositConfirmation && (
            <>
              <DialogHeader className="items-center text-center">
                <div className="mb-2 flex items-center gap-3">
                  <PersonAvatar
                    name={depositConfirmation.studentName}
                    photoUrl={depositConfirmation.photoUrl}
                    size="lg"
                    className="ring-4 ring-bank-savings-border"
                  />
                  <div className="text-left">
                    <DialogTitle className="text-xl font-extrabold text-foreground sm:text-2xl">
                      {depositConfirmation.transactionType === 'deposit'
                        ? 'ฝากเงินสำเร็จ'
                        : 'ถอนเงินสำเร็จ'}
                    </DialogTitle>
                    <DialogDescription className="mt-1 text-base font-semibold text-foreground/75 sm:text-lg">
                      {depositConfirmation.studentName}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-bank-savings-border bg-bank-savings-soft p-5">
                  <p className="text-sm font-bold text-bank-savings-ink sm:text-base">
                    {depositConfirmation.transactionType === 'deposit'
                      ? 'ยอดฝากล่าสุด'
                      : 'ยอดถอนล่าสุด'}
                  </p>
                  <p className="mt-2 text-3xl font-black tabular-nums text-bank-savings-ink sm:text-4xl">
                    {fmtBaht(depositConfirmation.amount)}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-primary p-5 text-primary-foreground">
                  <p className="text-sm font-bold sm:text-base">ยอดเงินสะสม</p>
                  <p className="mt-2 text-3xl font-black tabular-nums sm:text-4xl">
                    {fmtBaht(depositConfirmation.balanceAfter)}
                  </p>
                </div>
              </div>

              {ttsEnabled && (
                <p className="text-xs font-medium text-muted-foreground">
                  {speechComplete ? 'อ่านข้อมูลเรียบร้อยแล้ว' : 'กำลังอ่านข้อมูลยืนยันรายการ...'}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => closeDepositConfirmation(false)}
                >
                  ปิดหน้าต่าง
                </Button>
                <Button
                  type="button"
                  className="bg-bank-savings hover:bg-bank-savings/90 text-bank-savings-foreground font-bold gap-2"
                  onClick={() => closeDepositConfirmation(true)}
                >
                  <QrCode className="w-4 h-4" />
                  สแกนคนถัดไปทันที
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Tab Batch: Classroom Batch Deposit ────────────────────────── */}
      {activeTab === 'batch' && <ClassroomBatchDepositTab onSuccess={refreshAll} />}

      {/* ─── Tab 2: Summary ────────────────────────────────────────────── */}
      {activeTab === 'summary' && <StudentSummaryTab summaries={summaries} />}

      {/* ─── Tab 3: History ────────────────────────────────────────────── */}
      {activeTab === 'history' && (
        <div className={cn('bg-card rounded-2xl shadow-xs border border-border')}>
          <div className="px-4 sm:px-6 py-4 border-b border-border flex items-center gap-3 justify-between flex-wrap">
            <div>
              <h3 className="text-base font-extrabold text-foreground">ประวัติธุรกรรมทั้งหมด</h3>
              <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                แสดง {filteredTransactions.length.toLocaleString('th-TH')} จาก{' '}
                {transactions.length.toLocaleString('th-TH')} รายการ
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refreshAll()}
              disabled={isRefreshing}
              className="gap-2"
            >
              <RefreshCw className={cn('w-4 h-4', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'กำลังอัปเดต' : 'อัปเดตข้อมูล'}
            </Button>
          </div>

          <div className="px-4 sm:px-6 pt-4 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
            <div className="flex items-center gap-2 flex-wrap">
              <FilterChip
                active={historyTypeFilter === 'all'}
                onClick={() => {
                  setHistoryTypeFilter('all');
                  setHistoryPage(0);
                }}
              >
                ทั้งหมด
              </FilterChip>
              <FilterChip
                active={historyTypeFilter === 'deposit'}
                onClick={() => {
                  setHistoryTypeFilter('deposit');
                  setHistoryPage(0);
                }}
                accent="savings"
              >
                ฝาก
              </FilterChip>
              <FilterChip
                active={historyTypeFilter === 'withdraw'}
                onClick={() => {
                  setHistoryTypeFilter('withdraw');
                  setHistoryPage(0);
                }}
                accent="destructive"
              >
                ถอน
              </FilterChip>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:min-w-[340px]">
              <Select
                value={historyClassFilter}
                onValueChange={(v) => {
                  setHistoryClassFilter(v);
                  setHistoryPage(0);
                }}
              >
                <SelectTrigger className="sm:w-32">
                  <SelectValue placeholder="ทุกชั้น" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">ทุกชั้น</SelectItem>
                  {CLASSES.map((className) => (
                    <SelectItem key={className} value={className}>
                      {className}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                value={historySearch}
                onChange={(event) => {
                  setHistorySearch(event.target.value);
                  setHistoryPage(0);
                }}
                placeholder="ค้นหาชื่อนักเรียน"
                className="sm:flex-1"
              />
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-4">
            {transactionsQuery.isPending ? (
              <p className="text-center py-10 text-sm text-muted-foreground">กำลังโหลดประวัติธุรกรรม...</p>
            ) : transactionsQuery.isError ? (
              <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-center space-y-2">
                <p className="text-sm font-medium text-destructive">โหลดประวัติธุรกรรมไม่สำเร็จ</p>
                <Button variant="outline" size="sm" onClick={() => void transactionsQuery.refetch()}>
                  ลองใหม่
                </Button>
              </div>
            ) : pagedTransactions.length === 0 ? (
              <p className="text-center py-10 text-muted-foreground font-medium text-sm">
                ไม่มีรายการ
              </p>
            ) : (
              <>
                {/* Mobile Card List (360x800 friendly) */}
                <div className="space-y-2.5 md:hidden">
                  {pagedTransactions.map((t) => {
                    const isDeposit = t.transaction_type === 'deposit';
                    return (
                      <article
                        key={t.id}
                        className="rounded-xl border border-border bg-card p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PersonAvatar
                              name={t.student_name}
                              photoUrl={t.students?.photo_url}
                              size="sm"
                              className="shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-foreground truncate">
                                {t.student_name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {t.student_class ?? '—'} · {formatThaiDateMedium(t.transaction_date)}
                              </p>
                            </div>
                          </div>
                          <div className="text-right tabular-nums shrink-0">
                            <p
                              className={cn(
                                'text-base font-extrabold leading-none',
                                isDeposit ? 'text-bank-savings-ink' : 'text-destructive',
                              )}
                            >
                              {isDeposit ? '+' : '−'}
                              {fmtBaht(Number(t.amount))}
                            </p>
                            <p className="text-[11px] text-muted-foreground mt-1">
                              คงเหลือ {fmtBaht(Number(t.balance_after))}
                            </p>
                          </div>
                        </div>

                        {t.notes && (
                          <p className="text-xs text-muted-foreground bg-muted/40 rounded-lg px-2.5 py-1.5">
                            หมายเหตุ: {t.notes}
                          </p>
                        )}

                        <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0 text-xs text-muted-foreground">
                            {t.recorded_by ? (
                              <>
                                <PersonAvatar
                                  name={t.recorded_by}
                                  photoUrl={t.recorder_staff?.photo_url ?? t.recorder_admin?.photo_url}
                                  size="xs"
                                  className="shrink-0"
                                />
                                <span className="truncate font-medium text-foreground">
                                  {t.recorded_by}
                                </span>
                              </>
                            ) : (
                              <span>—</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => openEditDialog(t)}
                              aria-label={`แก้ไขรายการ ${t.student_name}`}
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => setDeleteTransactionId(t.id)}
                              aria-label={`ลบรายการ ${t.student_name}`}
                              className="h-8 w-8 hover:bg-destructive/10"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Desktop Table (md+) */}
                <div className="hidden md:block overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/60">
                      <tr>
                        <Th className="text-left">วันที่</Th>
                        <Th className="text-left">นักเรียน</Th>
                        <Th className="text-left">ชั้น</Th>
                        <Th className="text-center">ประเภท</Th>
                        <Th className="text-right">จำนวน</Th>
                        <Th className="text-right">คงเหลือหลัง</Th>
                        <Th className="text-left">ผู้บันทึก</Th>
                        <Th className="text-center">จัดการ</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedTransactions.map((t, idx) => (
                        <tr
                          key={t.id}
                          className={cn(
                            'border-t border-border/70',
                            idx % 2 === 1 && 'bg-muted/25',
                          )}
                        >
                          <td className="p-3 whitespace-nowrap text-muted-foreground font-medium">
                            <div>{formatThaiDateMedium(t.transaction_date)}</div>
                            <div className="text-[11px] text-muted-foreground/80 font-semibold mt-0.5">
                              {t.created_at
                                ? new Date(t.created_at).toLocaleTimeString('th-TH', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: false,
                                    timeZone: 'Asia/Bangkok',
                                  }) + ' น.'
                                : '—'}
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <PersonAvatar
                                name={t.student_name}
                                photoUrl={t.students?.photo_url}
                                size="sm"
                                className="shrink-0"
                              />
                              <div className="min-w-0">
                                <span className="font-bold text-foreground block truncate">
                                  {t.student_name}
                                </span>
                                {t.notes && (
                                  <span className="text-[11px] text-muted-foreground block truncate max-w-[200px]">
                                    {t.notes}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-muted-foreground font-medium">
                            {t.student_class}
                          </td>
                          <td className="p-3 text-center">
                            {t.transaction_type === 'deposit' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-bank-savings text-bank-savings-foreground text-xs font-bold">
                                <ArrowDownToLine className="w-3 h-3" /> ฝาก
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-destructive text-destructive-foreground text-xs font-bold">
                                <ArrowUpFromLine className="w-3 h-3" /> ถอน
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right tabular-nums font-extrabold text-foreground whitespace-nowrap">
                            {fmtBaht(Number(t.amount))}
                          </td>
                          <td className="p-3 text-right tabular-nums text-muted-foreground font-semibold whitespace-nowrap">
                            {fmtBaht(Number(t.balance_after))}
                          </td>
                          <td className="p-3 text-muted-foreground font-medium">
                            {t.recorded_by ? (
                              <div className="flex items-center gap-2">
                                <PersonAvatar
                                  name={t.recorded_by}
                                  photoUrl={
                                    t.recorder_staff?.photo_url ?? t.recorder_admin?.photo_url
                                  }
                                  size="xs"
                                  className="shrink-0"
                                />
                                <span>{t.recorded_by}</span>
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="p-3 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => openEditDialog(t)}
                                aria-label={`แก้ไขรายการ ${t.student_name}`}
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => setDeleteTransactionId(t.id)}
                                aria-label={`ลบรายการ ${t.student_name}`}
                                className="h-7 w-7 hover:bg-destructive/10"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-destructive" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {historyPageCount > 1 && (
                  <nav
                    aria-label="หน้าประวัติธุรกรรม"
                    className="flex flex-wrap items-center justify-between gap-2 pt-2"
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={safeHistoryPage === 0}
                      onClick={() => setHistoryPage((p) => Math.max(0, p - 1))}
                    >
                      ก่อนหน้า
                    </Button>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      หน้า {safeHistoryPage + 1} / {historyPageCount}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={safeHistoryPage + 1 >= historyPageCount}
                      onClick={() => setHistoryPage((p) => Math.min(historyPageCount - 1, p + 1))}
                    >
                      ถัดไป
                    </Button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ─── Tab 4: Backups ────────────────────────────────────────────── */}
      {activeTab === 'backups' && (
        <BackupsTabContent
          summaries={summaries}
          fetchSummaries={async () => {
            await summariesQuery.refetch();
          }}
        />
      )}

      {/* ─── Tab 5: Teacher recorder summary ────────────────────────────── */}
      {activeTab === 'teachers' && <TeacherSummaryTab />}

      {/* QR Scanner Dialog */}
      <StudentQRScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={handleQRScanned}
      />

      {/* Edit Transaction Dialog (wired to Migration 613 update_savings_transaction) */}
      <Dialog
        open={editingTxn !== null}
        onOpenChange={(open) => {
          if (!open) setEditingTxn(null);
        }}
      >
        <DialogContent className="max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>แก้ไขรายการธุรกรรม</DialogTitle>
            <DialogDescription>
              {editingTxn
                ? `${editingTxn.student_name} (${editingTxn.student_class ?? '—'}) · ยอดคงเหลือจะถูกคำนวณใหม่อัตโนมัติ`
                : ''}
            </DialogDescription>
          </DialogHeader>

          <Form {...editForm}>
            <form
              onSubmit={editForm.handleSubmit((values) => {
                if (!editingTxn) return;
                updateTransactionMutation.mutate({ id: editingTxn.id, values });
              })}
              className="space-y-4"
            >
              <FormField
                control={editForm.control}
                name="transaction_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold">ประเภทธุรกรรม</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="deposit">ฝากเงิน</SelectItem>
                        <SelectItem value="withdraw">ถอนเงิน</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold">จำนวนเงิน (บาท)</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        inputMode="numeric"
                        value={field.value}
                        onChange={(e) => field.onChange(e.target.value.replace(/[^0-9]/g, ''))}
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                        className="text-base font-bold tabular-nums"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="transaction_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold">วันที่ทำรายการ</FormLabel>
                    <FormControl>
                      <ThaiDatePicker
                        value={field.value}
                        onChange={field.onChange}
                        dateFormat="full"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold">หมายเหตุ</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="ระบุหมายเหตุ (ถ้ามี)" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingTxn(null)}
                  disabled={updateTransactionMutation.isPending}
                >
                  ยกเลิก
                </Button>
                <Button
                  type="submit"
                  className="bg-bank-savings hover:bg-bank-savings/90 text-bank-savings-foreground font-bold"
                  disabled={updateTransactionMutation.isPending}
                >
                  {updateTransactionMutation.isPending ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTransactionId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTransactionId(null);
        }}
        onConfirm={confirmDeleteTransaction}
        title="ลบรายการนี้?"
        description="ยอดเงินคงเหลือจะถูกคำนวณใหม่"
        confirmText="ลบรายการ"
        variant="destructive"
      />
    </div>
  );
};

// ─── Sub-components ──────────────────────────────────────────────────────────

const Th = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <th
    className={cn(
      'p-3 text-xs font-bold uppercase tracking-wider text-muted-foreground',
      className,
    )}
  >
    {children}
  </th>
);

const FilterChip = ({
  active,
  onClick,
  accent,
  children,
}: {
  active: boolean;
  onClick: () => void;
  accent?: 'savings' | 'destructive';
  children: React.ReactNode;
}) => {
  const activeClass =
    accent === 'savings'
      ? 'bg-bank-savings text-bank-savings-foreground shadow-2xs'
      : accent === 'destructive'
        ? 'bg-destructive text-destructive-foreground shadow-2xs'
        : 'bg-primary text-primary-foreground shadow-2xs';
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'min-h-8 px-3 py-1 rounded-full text-xs font-bold transition active:translate-y-px',
        active ? activeClass : 'bg-muted text-muted-foreground hover:bg-muted/80',
      )}
    >
      {children}
    </button>
  );
};
