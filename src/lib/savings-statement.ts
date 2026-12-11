import type { Tables } from '@/integrations/supabase/types';
import type { StudentSavingsCustody } from '@/services/savings.service';

type Transaction = Tables<'savings_transactions'>;
type TransactionWithPhoto = Transaction & {
  recorder_staff?: { photo_url: string | null } | null;
  recorder_admin?: { photo_url: string | null } | null;
};

const cents = (value: number) => Math.round(Number(value) * 100);

/** Rebuild the ledger before filtering; stored balance_after is only a snapshot. */
export function buildSavingsStatement<T extends Transaction>(transactions: T[], start = '', end = '') {
  let balance = 0;
  let opening = 0;
  let deposits = 0;
  let withdrawals = 0;
  let depositCount = 0;
  let withdrawCount = 0;
  const rows: Array<T & { ledgerBalance: number }> = [];
  const ordered = [...transactions].sort((a, b) =>
    a.transaction_date.localeCompare(b.transaction_date) ||
    (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id.localeCompare(b.id));
  for (const row of ordered) {
    if (!['deposit', 'withdraw'].includes(row.transaction_type) || !Number.isFinite(Number(row.amount))) {
      throw new Error('พบรายการที่ประเภทหรือจำนวนเงินไม่ถูกต้อง กรุณาตรวจสอบประวัติ');
    }
    const amount = cents(row.amount);
    const delta = row.transaction_type === 'deposit' ? amount : -amount;
    balance += delta;
    if (start && row.transaction_date < start) opening += delta;
    if ((!start || row.transaction_date >= start) && (!end || row.transaction_date <= end)) {
      if (row.transaction_type === 'deposit') { deposits += amount; depositCount++; }
      else { withdrawals += amount; withdrawCount++; }
      rows.push({ ...row, ledgerBalance: balance / 100 });
    }
  }
  return { rows, opening: opening / 100, deposits: deposits / 100, withdrawals: withdrawals / 100,
    depositCount, withdrawCount, closing: (opening + deposits - withdrawals) / 100, current: balance / 100 };
}

/**
 * Group a student's savings transactions by custodian teacher/admin, matching Migration 613 key rules
 * (`staff:<id>` -> `admin:<id>` -> `name:<recorded_by>` -> `unknown`) using integer-cent math.
 */
export function buildSavingsCustodySummary<T extends TransactionWithPhoto>(
  transactions: T[],
): StudentSavingsCustody[] {
  type Acc = {
    custodian_key: string;
    custodian_staff_id: string | null;
    custodian_administrator_id: string | null;
    custodian_name: string;
    custodian_photo_url: string | null;
    deposit_count: number;
    withdraw_count: number;
    deposit_cents: number;
    withdraw_cents: number;
  };

  const map = new Map<string, Acc>();

  for (const row of transactions) {
    const trimmedName = (row.recorded_by ?? '').trim();
    const staffId = row.recorded_by_staff_id ?? null;
    const adminId = row.recorded_by_administrator_id ?? null;
    const key = staffId
      ? `staff:${staffId}`
      : adminId
        ? `admin:${adminId}`
        : trimmedName
          ? `name:${trimmedName}`
          : 'unknown';

    const photo = row.recorder_staff?.photo_url ?? row.recorder_admin?.photo_url ?? null;
    const existing = map.get(key);
    const acc: Acc = existing ?? {
      custodian_key: key,
      custodian_staff_id: staffId,
      custodian_administrator_id: adminId,
      custodian_name: trimmedName || 'ไม่ระบุผู้บันทึก',
      custodian_photo_url: photo,
      deposit_count: 0,
      withdraw_count: 0,
      deposit_cents: 0,
      withdraw_cents: 0,
    };

    if (!acc.custodian_photo_url && photo) acc.custodian_photo_url = photo;
    if (acc.custodian_name === 'ไม่ระบุผู้บันทึก' && trimmedName) acc.custodian_name = trimmedName;

    const amountCents = cents(row.amount);
    if (row.transaction_type === 'deposit') {
      acc.deposit_count += 1;
      acc.deposit_cents += amountCents;
    } else if (row.transaction_type === 'withdraw') {
      acc.withdraw_count += 1;
      acc.withdraw_cents += amountCents;
    }
    map.set(key, acc);
  }

  return Array.from(map.values())
    .map((acc) => {
      const netCents = acc.deposit_cents - acc.withdraw_cents;
      return {
        custodian_key: acc.custodian_key,
        custodian_staff_id: acc.custodian_staff_id,
        custodian_administrator_id: acc.custodian_administrator_id,
        custodian_name: acc.custodian_name,
        custodian_photo_url: acc.custodian_photo_url,
        deposit_count: acc.deposit_count,
        withdraw_count: acc.withdraw_count,
        total_deposits: acc.deposit_cents / 100,
        total_withdrawals: acc.withdraw_cents / 100,
        net_balance: netCents / 100,
        available_to_withdraw: Math.max(0, netCents) / 100,
      };
    })
    .sort(
      (a, b) =>
        b.available_to_withdraw - a.available_to_withdraw ||
        b.total_deposits - a.total_deposits ||
        a.custodian_name.localeCompare(b.custodian_name, 'th'),
    );
}

/** Preserve numeric cells; neutralize spreadsheet formulas in untrusted text. */
export const safeStatementCell = (value: string | number) =>
  typeof value === 'string' && /^[\s\uFEFF]*[=+@-]/u.test(value) ? `'${value}` : value;

/**
 * Format Baht amounts consistently across Savings Bank surfaces.
 * Whole-baht by default (Migration 103 enforces integer baht); preserves 2 decimals
 * only when a legacy fractional value is encountered so satang are never lost.
 */
export function formatBaht(
  value: number | null | undefined,
  options?: { empty?: string; suffix?: string },
): string {
  const suffix = options?.suffix ?? ' ฿';
  if (value == null) return options?.empty ?? `0${suffix}`;
  const num = Number(value);
  if (!Number.isFinite(num)) return options?.empty ?? `0${suffix}`;
  const isWhole = Math.abs(num - Math.round(num)) < 0.005;
  const formatted = num.toLocaleString(
    'th-TH',
    isWhole
      ? { maximumFractionDigits: 0 }
      : { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  );
  return `${formatted}${suffix}`;
}
