/**
 * savings.service.ts
 * Supabase queries for ระบบ "ธนาคารพอเพียง" (Savings Bank)
 * — ฝาก/ถอนเงินจริง (บาท) สำหรับนักเรียนประถม
 */
import { supabase } from '@/integrations/supabase/client';
import { buildSavingsStatement } from '@/lib/savings-statement';
import type { Database, Json } from '@/integrations/supabase/types';

export type PublicSavingsSummary = Database['public']['Functions']['get_public_savings_leaderboard']['Returns'][number];

export const savingsErrorMessage = (error: unknown): string => {
  const message = error && typeof error === 'object' && 'message' in error ? String(error.message) : '';
  if (message.includes('INSUFFICIENT_CUSTODIAN_BALANCE')) {
    const match = message.match(/AVAILABLE=(\d+(?:\.\d+)?)/);
    const avail = match ? Number(match[1]).toLocaleString('th-TH', { maximumFractionDigits: 0 }) : null;
    return avail !== null
      ? `ยอดเงินที่ฝากไว้กับครูผู้รับฝากรายนี้มีเพียง ${avail} ฿ — ถอนได้เฉพาะยอดที่ฝากกับครูผู้รับฝากเท่านั้น`
      : 'ยอดเงินที่ฝากไว้กับครูผู้รับฝากรายนี้ไม่เพียงพอ — ถอนได้เฉพาะกับครูผู้รับฝากเท่านั้น';
  }
  if (message.includes('RECORDER_REQUIRED')) return 'กรุณาเลือกผู้บันทึกก่อนทำรายการ';
  if (message.includes('INSUFFICIENT_BALANCE')) return 'ยอดเงินไม่พอ หรือรายการนี้ทำให้ยอดย้อนหลังติดลบ กรุณาตรวจสอบประวัติ';
  if (message.includes('INVALID_AMOUNT')) return 'กรุณากรอกจำนวนเต็มบาทที่มากกว่า 0 และน้อยกว่า 100,000,000';
  if (message.includes('INVALID_TITLE')) return 'ชื่อเป้าหมายต้องมีความยาวอย่างน้อย 2 ตัวอักษร';
  if (message.includes('INVALID_STATUS')) return 'สถานะเป้าหมายไม่ถูกต้อง';
  if (message.includes('STUDENT_NOT_FOUND')) return 'ไม่พบข้อมูลนักเรียนจากรหัสนี้';
  if (message.includes('STUDENT_CODE_VERIFICATION_REQUIRED')) return 'กรุณายืนยันรหัสนักเรียนก่อนอัปเดตหรือสร้างเป้าหมาย';
  if (message.includes('UNAUTHORIZED')) return 'ไม่มีสิทธิ์ดำเนินการกับเป้าหมายการออมนี้';
  if (message.includes('NOT_AUTHORIZED')) return 'ไม่มีสิทธิ์บันทึกรายการ กรุณาเข้าสู่ระบบด้วยบัญชีครูหรือผู้ดูแล';
  return message || 'เกิดข้อผิดพลาด กรุณาลองใหม่';
};

// ─── Types ───────────────────────────────────────────────────────────────────
export type SavingsTransactionType = 'deposit' | 'withdraw';

export type SavingsTransaction = {
  id: string;
  student_id: string | null;
  student_name: string;
  student_class: string | null;
  transaction_type: SavingsTransactionType;
  amount: number;
  balance_after: number | null;
  transaction_date: string;
  notes: string | null;
  recorded_by: string | null;
  recorded_by_staff_id: string | null;
  recorded_by_administrator_id: string | null;
  academic_year: string | null;
  semester: string | null;
  created_at: string;
  students?: { photo_url: string | null } | null;
  recorder_staff?: { photo_url: string | null } | null;
  recorder_admin?: { photo_url: string | null } | null;
};

export type SavingsStudentSummary = {
  student_id: string | null;
  full_name: string | null;
  class_name: string | null;
  photo_url: string | null;
  student_code: string | null;
  total_transactions: number | null;
  deposit_count: number | null;
  withdraw_count: number | null;
  total_deposits: number | null;
  total_withdrawals: number | null;
  current_balance: number | null;
};

export type SaverTier = 'Diamond' | 'Platinum' | 'Gold' | 'Silver' | 'Bronze' | 'Beginner';

export const SAVER_TIER_THRESHOLDS: Array<{ tier: SaverTier; min: number }> = [
  { tier: 'Diamond', min: 100 },
  { tier: 'Platinum', min: 50 },
  { tier: 'Gold', min: 25 },
  { tier: 'Silver', min: 10 },
  { tier: 'Bronze', min: 3 },
  { tier: 'Beginner', min: 1 },
];

export const getSaverTier = (depositCount: number | null | undefined): SaverTier | null => {
  const c = Number(depositCount ?? 0);
  if (c < 1) return null;
  for (const { tier, min } of SAVER_TIER_THRESHOLDS) {
    if (c >= min) return tier;
  }
  return null;
};

export type StudentSavingsLookup = {
  student_id: string;
  full_name: string;
  class_name: string | null;
  photo_url: string | null;
  current_balance: number;
};

export type SavingsHistoryRow = {
  txn_id: string;
  transaction_type: SavingsTransactionType;
  amount: number;
  balance_after: number | null;
  transaction_date: string;
  notes: string | null;
  recorded_by: string | null;
  academic_year: string | null;
  semester: string | null;
  created_at: string;
};

export type PublicSavingsTransaction = {
  transaction_id: string;
  student_name: string;
  student_class: string | null;
  photo_url: string | null;
  transaction_type: SavingsTransactionType;
  transaction_date: string;
};

export type StudentSavingsCustody = {
  custodian_key: string;
  custodian_staff_id: string | null;
  custodian_administrator_id: string | null;
  custodian_name: string;
  custodian_photo_url: string | null;
  deposit_count: number;
  withdraw_count: number;
  total_deposits: number;
  total_withdrawals: number;
  net_balance: number;
  available_to_withdraw: number;
};

export type SchoolStudentSavingsCustody = StudentSavingsCustody & {
  student_id: string;
};

export const savingsCustodyService = {
  getForStudent: (studentId: string) =>
    supabase.rpc('get_student_savings_custody', { p_student_id: studentId }),

  getAllForSchool: () =>
    supabase.rpc('get_school_savings_custody'),
};

// ─── Transactions ─────────────────────────────────────────────────────────────
export const savingsTransactionsService = {
  getRecent: (limit = 50) =>
    supabase.rpc('get_public_savings_overview', { p_limit: limit }).returns<PublicSavingsTransaction[]>(),

  /**
   * Admin history must not silently stop at the most recent rows. Supabase's
   * API has a per-request row limit, so fetch the complete ledger in pages.
   */
  getAll: async () => {
    const pageSize = 1000;
    const rows: SavingsTransaction[] = [];

    for (let from = 0; ; from += pageSize) {
      const { data, error } = await supabase
        .from('savings_transactions')
        .select('*, students(photo_url), recorder_staff:staff!recorded_by_staff_id(photo_url), recorder_admin:administrators!recorded_by_administrator_id(photo_url)')
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, from + pageSize - 1);

      if (error) return { data: null, error };

      const page = (data ?? []) as unknown as SavingsTransaction[];
      rows.push(...page);
      if (page.length < pageSize) break;
    }

    return { data: rows, error: null };
  },

  getByStudent: (studentId: string) =>
    supabase
      .from('savings_transactions')
      .select('*')
      .eq('student_id', studentId)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false }),

  getInDateRange: (startISO: string, endISO: string) =>
    supabase
      .from('savings_transactions')
      .select('id, transaction_type, amount, transaction_date, student_id')
      .gte('transaction_date', startISO)
      .lte('transaction_date', endISO)
      .order('transaction_date', { ascending: false }),

  insert: (
    data: Omit<SavingsTransaction, 'id' | 'created_at' | 'students' | 'balance_after'>,
  ) => supabase.rpc('record_savings_transaction', {
    p_student_id: data.student_id,
    p_transaction_type: data.transaction_type,
    p_amount: data.amount,
    p_transaction_date: data.transaction_date,
    p_notes: data.notes,
    p_recorded_by: data.recorded_by,
    p_recorded_by_staff_id: data.recorded_by_staff_id,
    p_recorded_by_administrator_id: data.recorded_by_administrator_id,
    p_academic_year: data.academic_year,
    p_semester: data.semester,
  }),

  update: (
    id: string,
    data: Partial<Omit<SavingsTransaction, 'id' | 'created_at' | 'students'>>,
  ) => supabase.rpc('update_savings_transaction', {
    p_transaction_id: id,
    p_transaction_type: data.transaction_type,
    p_amount: data.amount,
    p_transaction_date: data.transaction_date,
    p_notes: data.notes,
  }),

  delete: (id: string) =>
    supabase.rpc('delete_savings_transaction', { p_transaction_id: id }),

  recordBatch: (params: {
    deposits: Array<{ student_id: string; amount: number; notes?: string }>;
    transaction_date?: string;
    notes?: string;
    recorded_by?: string | null;
    recorded_by_staff_id?: string | null;
    recorded_by_administrator_id?: string | null;
    academic_year?: string | null;
    semester?: string | null;
  }) =>
    supabase.rpc('record_batch_savings_deposits', {
      p_deposits: params.deposits as unknown as Json,
      p_transaction_date: params.transaction_date,
      p_recorded_by: params.recorded_by,
      p_recorded_by_staff_id: params.recorded_by_staff_id,
      p_recorded_by_administrator_id: params.recorded_by_administrator_id,
      p_academic_year: params.academic_year,
      p_semester: params.semester,
      p_notes: params.notes,
    }),
};

// ─── Summary VIEW ─────────────────────────────────────────────────────────────
/** Read-only admin statement. No partial page is returned on failure. */
export const savingsStatementService = {
  get: async (studentId: string, signal?: AbortSignal) => {
    const query = () => supabase.from('savings_transactions')
      .select('*, recorder_staff:staff!recorded_by_staff_id(photo_url), recorder_admin:administrators!recorded_by_administrator_id(photo_url)')
      .eq('student_id', studentId)
      .order('transaction_date').order('created_at', { nullsFirst: true }).order('id');
    type Row = NonNullable<Awaited<ReturnType<typeof query>>['data']>[number];
    const rows: Row[] = [];
    for (let from = 0; ; from += 1000) {
      const request = query().range(from, from + 999);
      const { data, error } = await (signal ? request.abortSignal(signal) : request);
      if (error) throw error;
      rows.push(...(data ?? []));
      if ((data?.length ?? 0) < 1000) break;
    }
    const request = supabase.from('savings_student_summary').select('*').eq('student_id', studentId);
    const { data: student, error } = await (signal ? request.abortSignal(signal) : request).single();
    if (error) throw error;
    const ledger = buildSavingsStatement(rows);
    const equalMoney = (a: number, b: number | null) => Math.round(a * 100) === Math.round(Number(b ?? 0) * 100);
    if (new Set(rows.map(row => row.id)).size !== rows.length ||
      !equalMoney(ledger.current, student.current_balance) ||
      !equalMoney(ledger.deposits, student.total_deposits) ||
      !equalMoney(ledger.withdrawals, student.total_withdrawals) ||
      rows.length !== Number(student.total_transactions ?? 0)) {
      throw new Error('ยอดประวัติไม่ตรงกับยอดสรุป อาจมีการบันทึกพร้อมกัน กรุณาโหลดใหม่ก่อนออกรายงาน');
    }
    return { student, rows };
  },
};

export type StudentCodeSavingsSummary = {
  student: StudentSavingsLookup | null;
  current_balance: number;
  goals: SavingsGoal[];
  activeGoal: SavingsGoal | null;
};

export const savingsSummaryService = {
  getAll: () =>
    supabase
      .from('savings_student_summary')
      .select('*')
      .order('current_balance', { ascending: false, nullsFirst: false }),

  getForStudent: (studentId: string) =>
    supabase
      .from('savings_student_summary')
      .select('*')
      .eq('student_id', studentId)
      .maybeSingle(),

  getForStudentCode: async (
    studentCode: string,
  ): Promise<{ data: StudentCodeSavingsSummary | null; error: unknown }> => {
    const trimmed = studentCode.trim();
    if (!trimmed) {
      return { data: { student: null, current_balance: 0, goals: [], activeGoal: null }, error: null };
    }

    const [lookupRes, goalsRes] = await Promise.all([
      savingsLookupService.lookupStudent(trimmed),
      savingsGoalsService.getByStudentCode(trimmed),
    ]);
    if (lookupRes.error) return { data: null, error: lookupRes.error };
    if (goalsRes.error) return { data: null, error: goalsRes.error };

    const student = (lookupRes.data ?? [])[0] ?? null;
    const goals = goalsRes.data ?? [];
    const activeGoal = goals.find((g) => g.status === 'in_progress') ?? null;

    return {
      data: {
        student,
        current_balance: Number(student?.current_balance ?? 0),
        goals,
        activeGoal,
      },
      error: null,
    };
  },

  getForParent: (studentId: string) =>
    supabase.rpc('get_parent_savings_summary', { p_student_id: studentId })
      .then((result) => ({ ...result, data: (result.data ?? [])[0] ?? null })),

  /**
   * Public leaderboard — sort by deposit_count DESC (จัดอันดับโดยจำนวนครั้งฝาก)
   * ❌ ห้ามแสดงตัวเลขเงินในที่สาธารณะ (privacy)
   */
  getLeaderboard: async (limit?: number) => {
    const rows: PublicSavingsSummary[] = [];
    for (let offset = 0; ; offset += 100) {
      const size = limit === undefined ? 100 : Math.min(100, limit - offset);
      if (size <= 0) break;
      const { data, error } = await supabase.rpc('get_public_savings_leaderboard', { p_limit: size, p_offset: offset });
      if (error) return { data: null, error };
      rows.push(...(data ?? []));
      if ((data?.length ?? 0) < size) break;
    }
    return { data: rows, error: null };
  },
};

export const savingsParentService = {
  getHistory: (studentId: string, limit = 100) =>
    supabase.rpc('get_parent_savings_history', { p_student_id: studentId, p_limit: limit }).returns<SavingsHistoryRow[]>(),

  getCustody: (studentId: string) =>
    supabase.rpc('get_parent_savings_custody', { p_student_id: studentId }).returns<StudentSavingsCustody[]>(),
};

// ─── Recorder Summary (per teacher who recorded transactions) ─────────────────
export type SavingsRecorderSummary = {
  recorder_name: string;
  recorded_by_staff_id: string | null;
  photo_url: string | null;
  deposit_count: number;
  withdraw_count: number;
  total_deposits: number;
  total_withdrawals: number;
};

export const savingsRecorderService = {
  getSummary: async (): Promise<{ data: SavingsRecorderSummary[] | null; error: unknown }> => {
    const { data, error } = await supabase
      .from('savings_transactions')
      .select(
        'recorded_by, recorded_by_staff_id, recorded_by_administrator_id, transaction_type, amount, staff!recorded_by_staff_id(photo_url)',
      )
      .not('recorded_by', 'is', null);

    if (error || !data) return { data: null, error };

    const map = new Map<string, SavingsRecorderSummary>();
    for (const txn of data as unknown as Array<{
      recorded_by: string | null;
      recorded_by_staff_id: string | null;
      recorded_by_administrator_id: string | null;
      transaction_type: string;
      amount: number;
      staff: { photo_url: string | null } | null;
    }>) {
      const key =
        txn.recorded_by_staff_id ??
        txn.recorded_by_administrator_id ??
        txn.recorded_by ??
        'unknown';
      if (!map.has(key)) {
        map.set(key, {
          recorder_name: txn.recorded_by ?? 'ไม่ระบุ',
          recorded_by_staff_id: txn.recorded_by_staff_id ?? null,
          photo_url: txn.staff?.photo_url ?? null,
          deposit_count: 0,
          withdraw_count: 0,
          total_deposits: 0,
          total_withdrawals: 0,
        });
      }
      const rec = map.get(key)!;
      if (txn.transaction_type === 'deposit') {
        rec.deposit_count++;
        rec.total_deposits += Number(txn.amount ?? 0);
      } else {
        rec.withdraw_count++;
        rec.total_withdrawals += Number(txn.amount ?? 0);
      }
    }

    const result = Array.from(map.values()).sort(
      (a, b) => b.deposit_count + b.withdraw_count - (a.deposit_count + a.withdraw_count),
    );
    return { data: result, error: null };
  },
};

// ─── Summary view preference (admin lock, persisted in school_settings) ──────
export type SavingsSummaryViewMode = 'table' | 'grid' | 'by-class';
export type SavingsSummarySortBy =
  | 'balance'
  | 'deposits'
  | 'deposit_count'
  | 'withdrawals'
  | 'transactions'
  | 'class'
  | 'name';

export type SavingsSummaryPreference = {
  viewMode: SavingsSummaryViewMode;
  sortBy: SavingsSummarySortBy;
};

const PREF_VIEW_KEY = 'savings_summary_view_mode';
const PREF_SORT_KEY = 'savings_summary_sort_by';
const DEFAULT_PREF: SavingsSummaryPreference = { viewMode: 'table', sortBy: 'balance' };

export const savingsViewPreferenceService = {
  load: async (): Promise<SavingsSummaryPreference> => {
    const { data } = await supabase
      .from('school_settings')
      .select('key, value')
      .in('key', [PREF_VIEW_KEY, PREF_SORT_KEY]);
    if (!data) return DEFAULT_PREF;
    const map = Object.fromEntries(data.map((r) => [r.key, r.value as string]));
    return {
      viewMode: (map[PREF_VIEW_KEY] as SavingsSummaryViewMode) ?? DEFAULT_PREF.viewMode,
      sortBy: (map[PREF_SORT_KEY] as SavingsSummarySortBy) ?? DEFAULT_PREF.sortBy,
    };
  },
  save: (pref: SavingsSummaryPreference) =>
    Promise.all([
      supabase.from('school_settings').upsert(
        { key: PREF_VIEW_KEY, value: pref.viewMode, category: 'savings', description: 'savings summary default view mode' },
        { onConflict: 'key' },
      ),
      supabase.from('school_settings').upsert(
        { key: PREF_SORT_KEY, value: pref.sortBy, category: 'savings', description: 'savings summary default sort' },
        { onConflict: 'key' },
      ),
    ]),
};

// ─── Public RPC lookups (by student_code, no auth) ────────────────────────────
export const savingsLookupService = {
  lookupStudent: (code: string) =>
    supabase
      .rpc('lookup_savings_balance' as never, { p_code: code } as never)
      .returns<StudentSavingsLookup[]>(),

  getStudentHistory: (code: string, limit = 50) =>
    supabase
      .rpc('get_savings_history' as never, { p_code: code, p_limit: limit } as never)
      .returns<SavingsHistoryRow[]>(),

  getStudentCustody: (code: string) =>
    supabase
      .rpc('get_student_savings_custody_by_code', { p_code: code })
      .returns<StudentSavingsCustody[]>(),
};

// ─── Savings Goals (กระปุกออมเป้าหมาย) ─────────────────────────────────────────
export type SavingsGoal = {
  id: string;
  student_id: string;
  title: string;
  target_amount: number;
  icon: string;
  category: string | null;
  notes: string | null;
  target_date: string | null;
  status: 'in_progress' | 'achieved' | 'cancelled';
  achieved_at: string | null;
  created_at: string;
};

export const savingsGoalsService = {
  getByStudentId: (studentId: string) =>
    supabase
      .rpc('get_student_savings_goals', { p_student_id: studentId })
      .returns<SavingsGoal[]>(),

  getByStudentCode: (code: string) =>
    supabase
      .rpc('get_student_savings_goals_by_code', { p_code: code })
      .returns<SavingsGoal[]>(),

  createByCode: (data: {
    code: string;
    title: string;
    target_amount: number;
    icon?: string;
    category?: string;
    target_date?: string | null;
  }) =>
    supabase.rpc('create_savings_goal_by_code', {
      p_code: data.code,
      p_title: data.title,
      p_target_amount: data.target_amount,
      p_icon: data.icon ?? 'piggy-bank',
      p_category: data.category ?? 'general',
      p_target_date: data.target_date ?? undefined,
    }),

  createByStudentId: (data: {
    student_id: string;
    title: string;
    target_amount: number;
    icon?: string;
    category?: string;
    target_date?: string | null;
    student_code?: string | null;
  }) =>
    supabase.rpc('create_savings_goal', {
      p_student_id: data.student_id,
      p_title: data.title,
      p_target_amount: data.target_amount,
      p_icon: data.icon ?? 'piggy-bank',
      p_category: data.category ?? 'general',
      p_target_date: data.target_date ?? undefined,
      p_student_code: data.student_code ?? undefined,
    }),

  updateStatus: (
    goalId: string,
    status: 'in_progress' | 'achieved' | 'cancelled',
    studentCode?: string,
  ) =>
    supabase.rpc('update_savings_goal_status', {
      p_goal_id: goalId,
      p_status: status,
      p_student_code: studentCode ?? undefined,
    }),

  delete: (goalId: string) =>
    supabase.rpc('delete_savings_goal', { p_goal_id: goalId }),
};

// ─── Backups & Backup Settings (school_settings + savings_backups) ───────────
export type SavingsBackupRow = Database['public']['Tables']['savings_backups']['Row'];

export type SavingsBackupSettings = {
  id_freq: string;
  id_email: string;
  id_id: string;
  id_enabled: string;
  frequency: string;
  teacherEmail: string;
  teacherId: string;
  enabled: boolean;
};

export type SavingsBackupTeacher = Pick<
  Database['public']['Tables']['staff']['Row'],
  'id' | 'name' | 'position' | 'email' | 'photo_url'
>;

export const savingsBackupsService = {
  getTeachers: async (): Promise<SavingsBackupTeacher[]> => {
    const { data, error } = await supabase
      .from('staff')
      .select('id, name, position, email, photo_url')
      .eq('staff_type', 'teaching')
      .order('order_position', { ascending: true });
    if (error) throw error;
    return data ?? [];
  },

  getSettings: async (): Promise<SavingsBackupSettings> => {
    const { data, error } = await supabase
      .from('school_settings')
      .select('id, key, value')
      .in('key', [
        'savings_backup_frequency',
        'savings_backup_teacher_email',
        'savings_backup_teacher_id',
        'savings_backup_enabled',
      ]);
    if (error) throw error;

    const settingsMap: Record<string, { id: string; value: string }> = {};
    (data ?? []).forEach((item) => {
      settingsMap[item.key] = { id: item.id, value: item.value || '' };
    });

    return {
      id_freq: settingsMap.savings_backup_frequency?.id || '',
      id_email: settingsMap.savings_backup_teacher_email?.id || '',
      id_id: settingsMap.savings_backup_teacher_id?.id || '',
      id_enabled: settingsMap.savings_backup_enabled?.id || '',
      frequency: settingsMap.savings_backup_frequency?.value || '7',
      teacherEmail: settingsMap.savings_backup_teacher_email?.value || '',
      teacherId: settingsMap.savings_backup_teacher_id?.value || '',
      enabled: (settingsMap.savings_backup_enabled?.value || 'true') === 'true',
    };
  },

  saveSettings: async (
    settings: Pick<SavingsBackupSettings, 'frequency' | 'teacherEmail' | 'teacherId' | 'enabled'>,
  ) => {
    const upsertRows = [
      {
        key: 'savings_backup_frequency',
        value: settings.frequency,
        category: 'savings_bank',
        description: 'ความถี่ในการส่งออกสำรองข้อมูลภายนอก (7, 15, 30 วัน)',
      },
      {
        key: 'savings_backup_teacher_email',
        value: settings.teacherEmail,
        category: 'savings_bank',
        description: 'อีเมลคุณครูผู้รับผิดชอบระบบสำรองข้อมูลสำหรับรับรายงาน',
      },
      {
        key: 'savings_backup_teacher_id',
        value: settings.teacherId,
        category: 'savings_bank',
        description: 'ID ของครูผู้รับผิดชอบจากตาราง staff',
      },
      {
        key: 'savings_backup_enabled',
        value: String(settings.enabled),
        category: 'savings_bank',
        description: 'เปิดใช้งานระบบส่งออกสำรองข้อมูลอัตโนมัติ',
      },
    ];

    const { error } = await supabase
      .from('school_settings')
      .upsert(upsertRows, { onConflict: 'key' });
    if (error) throw error;
  },

  listBackups: async (): Promise<{ backups: SavingsBackupRow[]; missingTable: boolean }> => {
    const { data, error } = await supabase
      .from('savings_backups')
      .select('*')
      .order('backup_date', { ascending: false });

    if (error) {
      if (error.code === 'PGRST205' || error.message?.includes('does not exist')) {
        return { backups: [], missingTable: true };
      }
      throw error;
    }
    return { backups: data ?? [], missingTable: false };
  },

  createSnapshot: async (summaries: SavingsStudentSummary[]) => {
    const totalBalance = summaries.reduce((sum, s) => sum + Number(s.current_balance ?? 0), 0);
    const totalSavers = summaries.filter((s) => Number(s.current_balance ?? 0) > 0).length;

    const packedData = summaries.map((s) => ({
      student_id: s.student_id,
      current_balance: Number(s.current_balance ?? 0),
      total_transactions: Number(s.total_transactions ?? 0),
    }));

    const {
      data: { user },
    } = await supabase.auth.getUser();

    let recorderName = 'ระบบแอดมิน';
    if (user) {
      const { data: roleRow } = await supabase
        .from('user_roles')
        .select('staff_id, administrator_id')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle();

      const adminId = roleRow?.administrator_id ?? user.id;
      const { data: admin } = await supabase
        .from('administrators')
        .select('id, name, photo_url')
        .eq('id', adminId)
        .maybeSingle();

      if (admin?.name) {
        recorderName = admin.name;
      } else {
        const staffId = roleRow?.staff_id ?? user.id;
        const { data: stf } = await supabase
          .from('staff')
          .select('id, name, position, email, photo_url')
          .eq('id', staffId)
          .maybeSingle();
        if (stf?.name) recorderName = stf.name;
      }
    }

    const { error } = await supabase.from('savings_backups').insert({
      backup_date: new Date().toISOString().split('T')[0],
      total_savers: totalSavers,
      total_balance: totalBalance,
      backup_data: packedData as unknown as Json,
      created_by: recorderName,
    });
    if (error) throw error;

    return { totalBalance, totalSavers };
  },

  deleteBackup: async (id: string) => {
    const { error } = await supabase.from('savings_backups').delete().eq('id', id);
    if (error) throw error;
  },
};

