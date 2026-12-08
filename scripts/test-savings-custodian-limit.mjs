/**
 * Verification script for per-custodian savings withdrawal limits & custody summary math.
 *
 * Tests the exact 3 scenarios required:
 *   1. Student deposits 100 ฿ with Teacher A -> withdraws 60 ฿ with Teacher A (succeeds, remaining A = 40 ฿)
 *   2. Student attempts to withdraw 10 ฿ with Teacher B (rejected with INSUFFICIENT_CUSTODIAN_BALANCE)
 *   3. Student attempts to withdraw 50 ฿ with Teacher A (rejected because remaining with A = 40 ฿)
 *
 * Runs BOTH:
 *   Part A: Pure custody grouping/math unit check matching `buildSavingsCustodySummary`
 *   Part B: Live PostgreSQL RPC verification (`supabase db query --linked`) inside `BEGIN; ... ROLLBACK;`
 *           with clean nested subtransactions so zero production rows are modified.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// ── Part A: Pure custody calculation matching src/lib/savings-statement.ts ──────────────────────
const cents = (v) => Math.round(Number(v) * 100);

function computeCustody(rows) {
  const map = new Map();
  for (const row of rows) {
    const trimmedName = (row.recorded_by ?? '').trim();
    const staffId = row.recorded_by_staff_id ?? null;
    const adminId = row.recorded_by_administrator_id ?? null;
    const key = staffId ? `staff:${staffId}` : adminId ? `admin:${adminId}` : trimmedName ? `name:${trimmedName}` : 'unknown';
    const cur = map.get(key) ?? {
      custodian_key: key,
      custodian_name: trimmedName || 'ไม่ระบุผู้บันทึก',
      deposit_cents: 0,
      withdraw_cents: 0,
    };
    const amt = cents(row.amount);
    if (row.transaction_type === 'deposit') cur.deposit_cents += amt;
    else cur.withdraw_cents += amt;
    map.set(key, cur);
  }
  return Array.from(map.values()).map((c) => {
    const netCents = c.deposit_cents - c.withdraw_cents;
    return {
      ...c,
      net_balance: netCents / 100,
      available_to_withdraw: Math.max(0, netCents) / 100,
    };
  });
}

function tryWithdraw(rows, staffId, amount) {
  const holder = computeCustody(rows).find((c) => c.custodian_key === `staff:${staffId}`);
  const available = holder ? holder.available_to_withdraw : 0;
  if (amount > available) {
    return { ok: false, error: `INSUFFICIENT_CUSTODIAN_BALANCE:${available}:${amount}` };
  }
  return { ok: true, remaining: available - amount };
}

console.log('▶ Part A: Unit proof of 3 custodian withdrawal scenarios...');
const txns = [
  { transaction_type: 'deposit', amount: 100, recorded_by: 'ครู A', recorded_by_staff_id: 'staff-a' },
];
const step1 = tryWithdraw(txns, 'staff-a', 60);
assert.equal(step1.ok, true, 'Scenario 1: withdraw 60 from Teacher A must succeed');
assert.equal(step1.remaining, 40, 'Scenario 1: Teacher A remaining balance must be 40');
txns.push({ transaction_type: 'withdraw', amount: 60, recorded_by: 'ครู A', recorded_by_staff_id: 'staff-a' });

const step2 = tryWithdraw(txns, 'staff-b', 10);
assert.equal(step2.ok, false, 'Scenario 2: withdraw 10 from Teacher B must fail');
assert.ok(step2.error.startsWith('INSUFFICIENT_CUSTODIAN_BALANCE'), 'Scenario 2: error code must be INSUFFICIENT_CUSTODIAN_BALANCE');

const step3 = tryWithdraw(txns, 'staff-a', 50);
assert.equal(step3.ok, false, 'Scenario 3: withdraw 50 from Teacher A must fail when only 40 left');
assert.ok(step3.error.startsWith('INSUFFICIENT_CUSTODIAN_BALANCE'), 'Scenario 3: error code must be INSUFFICIENT_CUSTODIAN_BALANCE');

console.log('  ✓ Part A passed (A: +100 -> -60 = 40; B: -10 rejected; A: -50 rejected)');

// ── Part B: Live PostgreSQL RPC rollback test via supabase db query --linked ────────────────────
const skipDb = process.argv.includes('--unit-only');
if (skipDb) {
  console.log('⏭ Skipping Part B (--unit-only)');
  process.exit(0);
}

console.log('▶ Part B: Live database RPC verification (transactional rollback, zero side effects)...');

const sql = `
BEGIN;

CREATE TEMP TABLE _custody_test_report (
  step text PRIMARY KEY,
  passed boolean NOT NULL,
  detail text NOT NULL
) ON COMMIT DROP;

DO $$
DECLARE
  v_admin_user_id uuid;
  v_admin_id uuid;
  v_staff_a_id uuid;
  v_staff_a_name text;
  v_staff_b_id uuid;
  v_staff_b_name text;
  v_student_id uuid;
  v_avail_a numeric;
  v_avail_b numeric;
  v_err text;
BEGIN
  SELECT ur.user_id, ur.administrator_id
  INTO v_admin_user_id, v_admin_id
  FROM public.user_roles ur
  WHERE ur.role = 'admin'
  LIMIT 1;

  IF v_admin_user_id IS NULL THEN
    RAISE EXCEPTION 'No admin user found in user_roles to run test';
  END IF;

  -- Impersonate admin session so auth.uid() & is_admin() succeed inside RPCs
  PERFORM set_config('request.jwt.claim.sub', v_admin_user_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_user_id::text, 'role', 'authenticated')::text, true);

  SELECT id, name INTO v_staff_a_id, v_staff_a_name FROM public.staff ORDER BY id ASC LIMIT 1;
  SELECT id, name INTO v_staff_b_id, v_staff_b_name FROM public.staff WHERE id <> v_staff_a_id ORDER BY id ASC LIMIT 1;
  IF v_staff_a_id IS NULL OR v_staff_b_id IS NULL THEN
    RAISE EXCEPTION 'Need at least 2 staff rows to run Teacher A vs Teacher B test';
  END IF;

  -- Create isolated synthetic test student inside rolled-back transaction
  INSERT INTO public.students (name, class, student_code)
  VALUES ('__TEST_CUSTODY_STUDENT__', 'ป.1', '__TEST999__')
  RETURNING id INTO v_student_id;

  -- Step 1: Deposit 100 with Teacher A -> Withdraw 60 with Teacher A
  PERFORM public.record_savings_transaction(
    v_student_id, 'deposit', 100, CURRENT_DATE, 'test deposit A', v_staff_a_name, v_staff_a_id, NULL, '2569', '2'
  );
  PERFORM public.record_savings_transaction(
    v_student_id, 'withdraw', 60, CURRENT_DATE, 'test withdraw A', v_staff_a_name, v_staff_a_id, NULL, '2569', '2'
  );

  SELECT available_to_withdraw INTO v_avail_a
  FROM public.get_student_savings_custody(v_student_id)
  WHERE custodian_staff_id = v_staff_a_id;

  INSERT INTO _custody_test_report(step, passed, detail)
  VALUES (
    '1_deposit_100_withdraw_60_teacher_a',
    COALESCE(v_avail_a, -1) = 40,
    format('Teacher A (%s) remaining = %s', v_staff_a_name, COALESCE(v_avail_a::text, 'NULL'))
  );

  -- Step 2: Withdraw 10 with Teacher B -> must fail INSUFFICIENT_CUSTODIAN_BALANCE
  v_err := NULL;
  BEGIN
    PERFORM public.record_savings_transaction(
      v_student_id, 'withdraw', 10, CURRENT_DATE, 'test withdraw B', v_staff_b_name, v_staff_b_id, NULL, '2569', '2'
    );
  EXCEPTION WHEN OTHERS THEN
    v_err := SQLERRM;
  END;

  SELECT available_to_withdraw INTO v_avail_b
  FROM public.get_student_savings_custody(v_student_id)
  WHERE custodian_staff_id = v_staff_b_id;

  INSERT INTO _custody_test_report(step, passed, detail)
  VALUES (
    '2_withdraw_10_teacher_b_rejected',
    v_err LIKE 'INSUFFICIENT_CUSTODIAN_BALANCE%' AND v_avail_b IS NULL,
    format('error=%s', COALESCE(v_err, 'NONE (unexpected success)'))
  );

  -- Step 3: Withdraw 50 with Teacher A -> must fail (either INSUFFICIENT_BALANCE when total=40 or INSUFFICIENT_CUSTODIAN_BALANCE)
  v_err := NULL;
  BEGIN
    PERFORM public.record_savings_transaction(
      v_student_id, 'withdraw', 50, CURRENT_DATE, 'test over-withdraw A', v_staff_a_name, v_staff_a_id, NULL, '2569', '2'
    );
  EXCEPTION WHEN OTHERS THEN
    v_err := SQLERRM;
  END;

  SELECT available_to_withdraw INTO v_avail_a
  FROM public.get_student_savings_custody(v_student_id)
  WHERE custodian_staff_id = v_staff_a_id;

  INSERT INTO _custody_test_report(step, passed, detail)
  VALUES (
    '3_withdraw_50_teacher_a_rejected',
    (v_err LIKE 'INSUFFICIENT_CUSTODIAN_BALANCE%' OR v_err = 'INSUFFICIENT_BALANCE') AND COALESCE(v_avail_a, -1) = 40,
    format('error=%s; remaining A=%s', COALESCE(v_err, 'NONE'), COALESCE(v_avail_a::text, 'NULL'))
  );

  -- Step 4: Multi-custodian proof + Migration 614 RPCs (deposit 100 with Teacher B => total=140, A=40, B=100; try withdraw 50 with Teacher A => must fail strictly INSUFFICIENT_CUSTODIAN_BALANCE)
  PERFORM public.record_savings_transaction(
    v_student_id, 'deposit', 100, CURRENT_DATE, 'test deposit B', v_staff_b_name, v_staff_b_id, NULL, '2569', '2'
  );

  v_err := NULL;
  BEGIN
    PERFORM public.record_savings_transaction(
      v_student_id, 'withdraw', 50, CURRENT_DATE, 'test over-withdraw A with total 140', v_staff_a_name, v_staff_a_id, NULL, '2569', '2'
    );
  EXCEPTION WHEN OTHERS THEN
    v_err := SQLERRM;
  END;

  SELECT available_to_withdraw INTO v_avail_a
  FROM public.get_parent_savings_custody(v_student_id)
  WHERE custodian_staff_id = v_staff_a_id;

  SELECT available_to_withdraw INTO v_avail_b
  FROM public.get_student_savings_custody_by_code('__TEST999__')
  WHERE custodian_staff_id = v_staff_b_id;

  INSERT INTO _custody_test_report(step, passed, detail)
  VALUES (
    '4_multi_custodian_and_rpc_parity',
    v_err LIKE 'INSUFFICIENT_CUSTODIAN_BALANCE:AVAILABLE=40%'
      AND COALESCE(v_avail_a, -1) = 40
      AND COALESCE(v_avail_b, -1) = 100
      AND EXISTS (SELECT 1 FROM public.get_school_savings_custody() g WHERE g.student_id = v_student_id AND g.custodian_staff_id = v_staff_a_id AND g.available_to_withdraw = 40),
    format('error=%s; parentRPC A=%s; codeRPC B=%s', COALESCE(v_err, 'NONE'), COALESCE(v_avail_a::text, 'NULL'), COALESCE(v_avail_b::text, 'NULL'))
  );
END $$;

SELECT step, passed, detail FROM _custody_test_report ORDER BY step;

ROLLBACK;
`;

const tmpFile = path.join(os.tmpdir(), `kampai-custody-test-${Date.now()}.sql`);
fs.writeFileSync(tmpFile, sql, 'utf8');

try {
  const raw = execFileSync(
    process.platform === 'win32' ? 'cmd.exe' : 'supabase',
    process.platform === 'win32' ? ['/c', 'supabase', 'db', 'query', '--linked', '-f', tmpFile] : ['db', 'query', '--linked', '-f', tmpFile],
    { encoding: 'utf8' },
  );

  const jsonStart = raw.indexOf('{');
  assert.ok(jsonStart !== -1, `Expected JSON response from supabase CLI, got:\n${raw}`);
  const parsed = JSON.parse(raw.slice(jsonStart));
  const rows = parsed.rows ?? [];
  assert.equal(rows.length, 4, `Expected 4 scenario result rows, got ${rows.length}`);

  for (const row of rows) {
    console.log(`  ${row.passed ? '✓' : '✗'} ${row.step}: ${row.detail}`);
    assert.equal(row.passed, true, `Scenario failed: ${row.step} -> ${row.detail}`);
  }
  console.log('  ✓ Rolled back cleanly; all 3 live DB custodian scenarios PASSED!');
} finally {
  fs.rmSync(tmpFile, { force: true });
}
