-- ============================================================================
-- Migration 613: Savings Bank Per-Custodian Withdrawal Limit & Custody Breakdown
-- ============================================================================
-- 1. Add get_student_savings_custody(p_student_id) RPC for UI account preview card
-- 2. Enforce per-custodian balance check in record_savings_transaction on withdraw
--    + lock non-admin teacher recorder identity from auth.uid() -> user_roles
-- 3. Guard update_savings_transaction & delete_savings_transaction against
--    creating or worsening per-custodian overdrafts
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_student_savings_custody(p_student_id uuid)
RETURNS TABLE(
  custodian_key text,
  custodian_staff_id uuid,
  custodian_administrator_id uuid,
  custodian_name text,
  custodian_photo_url text,
  deposit_count integer,
  withdraw_count integer,
  total_deposits numeric,
  total_withdrawals numeric,
  net_balance numeric,
  available_to_withdraw numeric
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    RAISE EXCEPTION 'NOT_AUTHORIZED' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    q.custodian_key,
    q.custodian_staff_id,
    q.custodian_administrator_id,
    q.custodian_name,
    q.custodian_photo_url,
    q.deposit_count,
    q.withdraw_count,
    q.total_deposits,
    q.total_withdrawals,
    q.net_balance,
    q.available_to_withdraw
  FROM (
    SELECT
      COALESCE(
        'staff:' || t.recorded_by_staff_id::text,
        'admin:' || t.recorded_by_administrator_id::text,
        'name:' || NULLIF(btrim(MAX(t.recorded_by)), ''),
        'unknown'
      ) AS custodian_key,
      t.recorded_by_staff_id AS custodian_staff_id,
      t.recorded_by_administrator_id AS custodian_administrator_id,
      COALESCE(s.name, a.name, NULLIF(btrim(MAX(t.recorded_by)), ''), 'ไม่ระบุผู้บันทึก') AS custodian_name,
      COALESCE(s.photo_url, a.photo_url) AS custodian_photo_url,
      COUNT(*) FILTER (WHERE t.transaction_type = 'deposit')::integer AS deposit_count,
      COUNT(*) FILTER (WHERE t.transaction_type = 'withdraw')::integer AS withdraw_count,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE 0 END), 0)::numeric(12,2) AS total_deposits,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'withdraw' THEN t.amount ELSE 0 END), 0)::numeric(12,2) AS total_withdrawals,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END), 0)::numeric(12,2) AS net_balance,
      GREATEST(0, COALESCE(SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END), 0))::numeric(12,2) AS available_to_withdraw
    FROM public.savings_transactions t
    LEFT JOIN public.staff s ON s.id = t.recorded_by_staff_id
    LEFT JOIN public.administrators a ON a.id = t.recorded_by_administrator_id
    WHERE t.student_id = p_student_id
    GROUP BY
      t.recorded_by_staff_id,
      t.recorded_by_administrator_id,
      s.name,
      s.photo_url,
      a.name,
      a.photo_url,
      CASE
        WHEN t.recorded_by_staff_id IS NULL AND t.recorded_by_administrator_id IS NULL
        THEN COALESCE(NULLIF(btrim(t.recorded_by), ''), 'unknown')
        ELSE NULL
      END
  ) q
  ORDER BY q.available_to_withdraw DESC, q.total_deposits DESC, q.custodian_name ASC;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_student_savings_custody(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_student_savings_custody(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.record_savings_transaction(
  p_student_id uuid,
  p_transaction_type text,
  p_amount numeric,
  p_transaction_date date DEFAULT CURRENT_DATE,
  p_notes text DEFAULT NULL::text,
  p_recorded_by text DEFAULT NULL::text,
  p_recorded_by_staff_id uuid DEFAULT NULL::uuid,
  p_recorded_by_administrator_id uuid DEFAULT NULL::uuid,
  p_academic_year text DEFAULT NULL::text,
  p_semester text DEFAULT NULL::text
)
RETURNS TABLE(transaction_id uuid, balance_after numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_balance numeric;
  v_min_balance numeric;
  v_custodian_balance numeric;
  v_custodian_min_before numeric;
  v_custodian_min_after numeric;
  v_id uuid;
  v_name text;
  v_class text;
  v_staff_id uuid := p_recorded_by_staff_id;
  v_admin_id uuid := p_recorded_by_administrator_id;
  v_recorder_name text := NULLIF(btrim(p_recorded_by), '');
  v_role RECORD;
  v_lookup_name text;
BEGIN
  IF NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    RAISE EXCEPTION 'NOT_AUTHORIZED' USING ERRCODE = '42501';
  END IF;

  IF p_transaction_type IS NULL OR p_transaction_type NOT IN ('deposit', 'withdraw') OR p_amount IS NULL
     OR p_amount <= 0 OR p_amount >= 100000000 OR p_amount <> trunc(p_amount) THEN
    RAISE EXCEPTION 'INVALID_AMOUNT' USING ERRCODE = 'P0001';
  END IF;

  -- Option A: non-admin teachers always record under their own linked staff/admin identity
  IF NOT COALESCE(public.is_admin(), false) THEN
    SELECT staff_id, administrator_id INTO v_role
    FROM public.user_roles
    WHERE user_id = auth.uid()
    LIMIT 1;

    IF v_role.staff_id IS NOT NULL THEN
      v_staff_id := v_role.staff_id;
      v_admin_id := NULL;
      SELECT name INTO v_lookup_name FROM public.staff WHERE id = v_staff_id;
      v_recorder_name := COALESCE(NULLIF(btrim(v_lookup_name), ''), v_recorder_name);
    ELSIF v_role.administrator_id IS NOT NULL THEN
      v_staff_id := NULL;
      v_admin_id := v_role.administrator_id;
      SELECT name INTO v_lookup_name FROM public.administrators WHERE id = v_admin_id;
      v_recorder_name := COALESCE(NULLIF(btrim(v_lookup_name), ''), v_recorder_name);
    END IF;
  END IF;

  IF v_staff_id IS NULL AND v_admin_id IS NULL THEN
    RAISE EXCEPTION 'RECORDER_REQUIRED' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_student_id::text, 0));

  SELECT name, class INTO v_name, v_class
  FROM public.students
  WHERE id = p_student_id AND is_active = true
  FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'STUDENT_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  SELECT COALESCE(SUM(CASE WHEN transaction_type = 'deposit' THEN amount ELSE -amount END), 0)
  INTO v_balance
  FROM public.savings_transactions
  WHERE student_id = p_student_id;

  IF p_transaction_type = 'withdraw' AND v_balance < p_amount THEN
    RAISE EXCEPTION 'INSUFFICIENT_BALANCE' USING ERRCODE = 'P0001';
  END IF;

  -- Per-custodian balance check before insert
  SELECT COALESCE(SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END), 0)
  INTO v_custodian_balance
  FROM public.savings_transactions t
  WHERE t.student_id = p_student_id
    AND (
      (v_staff_id IS NOT NULL AND t.recorded_by_staff_id = v_staff_id)
      OR (v_staff_id IS NULL AND v_admin_id IS NOT NULL AND t.recorded_by_administrator_id = v_admin_id)
    );

  IF p_transaction_type = 'withdraw' AND v_custodian_balance < p_amount THEN
    RAISE EXCEPTION 'INSUFFICIENT_CUSTODIAN_BALANCE:AVAILABLE=%', GREATEST(0, v_custodian_balance) USING ERRCODE = 'P0001';
  END IF;

  -- Track pre-existing custodian minimum running balance (safe for legacy rows)
  SELECT COALESCE(LEAST(0, MIN(running_bal)), 0)
  INTO v_custodian_min_before
  FROM (
    SELECT SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END)
      OVER (ORDER BY t.transaction_date, t.created_at, t.id) AS running_bal
    FROM public.savings_transactions t
    WHERE t.student_id = p_student_id
      AND (
        (v_staff_id IS NOT NULL AND t.recorded_by_staff_id = v_staff_id)
        OR (v_staff_id IS NULL AND v_admin_id IS NOT NULL AND t.recorded_by_administrator_id = v_admin_id)
      )
  ) sub;

  v_balance := v_balance + CASE WHEN p_transaction_type = 'deposit' THEN p_amount ELSE -p_amount END;

  INSERT INTO public.savings_transactions (
    student_id, student_name, student_class, transaction_type, amount, balance_after,
    transaction_date, notes, recorded_by, recorded_by_staff_id,
    recorded_by_administrator_id, academic_year, semester, created_at
  ) VALUES (
    p_student_id, v_name, v_class, p_transaction_type, p_amount, v_balance,
    COALESCE(p_transaction_date, current_date), NULLIF(trim(p_notes), ''), v_recorder_name,
    v_staff_id, v_admin_id, p_academic_year, p_semester, clock_timestamp()
  ) RETURNING id INTO v_id;

  WITH rebuilt AS (
    SELECT id,
      SUM(CASE WHEN transaction_type = 'deposit' THEN amount ELSE -amount END)
        OVER (ORDER BY transaction_date, created_at, id) AS balance
    FROM public.savings_transactions
    WHERE student_id = p_student_id
  )
  UPDATE public.savings_transactions t
  SET balance_after = rebuilt.balance
  FROM rebuilt
  WHERE t.id = rebuilt.id;

  SELECT MIN(t.balance_after) INTO v_min_balance
  FROM public.savings_transactions t
  WHERE t.student_id = p_student_id;

  IF v_min_balance < 0 THEN
    RAISE EXCEPTION 'INSUFFICIENT_BALANCE' USING ERRCODE = 'P0001';
  END IF;

  -- Prevent backdated withdrawals from creating a new negative running balance with this custodian
  IF p_transaction_type = 'withdraw' THEN
    SELECT COALESCE(MIN(running_bal), 0)
    INTO v_custodian_min_after
    FROM (
      SELECT SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END)
        OVER (ORDER BY t.transaction_date, t.created_at, t.id) AS running_bal
      FROM public.savings_transactions t
      WHERE t.student_id = p_student_id
        AND (
          (v_staff_id IS NOT NULL AND t.recorded_by_staff_id = v_staff_id)
          OR (v_staff_id IS NULL AND v_admin_id IS NOT NULL AND t.recorded_by_administrator_id = v_admin_id)
        )
    ) sub;

    IF v_custodian_min_after < 0 AND v_custodian_min_after < v_custodian_min_before THEN
      RAISE EXCEPTION 'INSUFFICIENT_CUSTODIAN_BALANCE:AVAILABLE=%', GREATEST(0, v_custodian_balance) USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN QUERY SELECT v_id, v_balance;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_savings_transaction(
  p_transaction_id uuid,
  p_transaction_type text DEFAULT NULL::text,
  p_amount numeric DEFAULT NULL::numeric,
  p_transaction_date date DEFAULT NULL::date,
  p_notes text DEFAULT NULL::text
)
RETURNS TABLE(transaction_id uuid, balance_after numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_student_id uuid;
  v_staff_id uuid;
  v_admin_id uuid;
  v_balance numeric;
  v_min_balance numeric;
  v_custodian_min_before numeric;
  v_custodian_min_after numeric;
  v_custodian_net numeric;
BEGIN
  IF NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    RAISE EXCEPTION 'NOT_AUTHORIZED' USING ERRCODE = '42501';
  END IF;

  SELECT student_id, recorded_by_staff_id, recorded_by_administrator_id
  INTO v_student_id, v_staff_id, v_admin_id
  FROM public.savings_transactions
  WHERE id = p_transaction_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_NOT_FOUND' USING ERRCODE = 'P0001'; END IF;

  IF p_transaction_type IS NOT NULL AND p_transaction_type NOT IN ('deposit', 'withdraw') THEN
    RAISE EXCEPTION 'INVALID_AMOUNT' USING ERRCODE = 'P0001';
  END IF;
  IF p_amount IS NOT NULL AND (p_amount <= 0 OR p_amount >= 100000000 OR p_amount <> trunc(p_amount)) THEN
    RAISE EXCEPTION 'INVALID_AMOUNT' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_student_id::text, 0));
  PERFORM 1 FROM public.savings_transactions WHERE id = p_transaction_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_NOT_FOUND' USING ERRCODE = 'P0001'; END IF;

  SELECT COALESCE(LEAST(0, MIN(running_bal)), 0)
  INTO v_custodian_min_before
  FROM (
    SELECT SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END)
      OVER (ORDER BY t.transaction_date, t.created_at, t.id) AS running_bal
    FROM public.savings_transactions t
    WHERE t.student_id = v_student_id
      AND (
        (v_staff_id IS NOT NULL AND t.recorded_by_staff_id = v_staff_id)
        OR (v_staff_id IS NULL AND v_admin_id IS NOT NULL AND t.recorded_by_administrator_id = v_admin_id)
      )
  ) sub;

  UPDATE public.savings_transactions
  SET transaction_type = COALESCE(p_transaction_type, transaction_type),
      amount = COALESCE(p_amount, amount),
      transaction_date = COALESCE(p_transaction_date, transaction_date),
      notes = CASE WHEN p_notes IS NULL THEN notes ELSE NULLIF(trim(p_notes), '') END
  WHERE id = p_transaction_id;

  WITH rebuilt AS (
    SELECT id,
      SUM(CASE WHEN transaction_type = 'deposit' THEN amount ELSE -amount END)
        OVER (ORDER BY transaction_date, created_at, id) AS balance
    FROM public.savings_transactions WHERE student_id = v_student_id
  )
  UPDATE public.savings_transactions t
  SET balance_after = rebuilt.balance
  FROM rebuilt WHERE t.id = rebuilt.id;

  SELECT MIN(t.balance_after) INTO v_min_balance
  FROM public.savings_transactions t WHERE t.student_id = v_student_id;
  IF v_min_balance < 0 THEN
    RAISE EXCEPTION 'INSUFFICIENT_BALANCE' USING ERRCODE = 'P0001';
  END IF;

  IF v_staff_id IS NOT NULL OR v_admin_id IS NOT NULL THEN
    SELECT COALESCE(MIN(running_bal), 0), COALESCE(SUM(signed_amt), 0)
    INTO v_custodian_min_after, v_custodian_net
    FROM (
      SELECT
        CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END AS signed_amt,
        SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END)
          OVER (ORDER BY t.transaction_date, t.created_at, t.id) AS running_bal
      FROM public.savings_transactions t
      WHERE t.student_id = v_student_id
        AND (
          (v_staff_id IS NOT NULL AND t.recorded_by_staff_id = v_staff_id)
          OR (v_staff_id IS NULL AND v_admin_id IS NOT NULL AND t.recorded_by_administrator_id = v_admin_id)
        )
    ) sub;

    IF v_custodian_min_after < 0 AND v_custodian_min_after < v_custodian_min_before THEN
      RAISE EXCEPTION 'INSUFFICIENT_CUSTODIAN_BALANCE:AVAILABLE=%', GREATEST(0, v_custodian_net) USING ERRCODE = 'P0001';
    END IF;
  END IF;

  SELECT SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END)
  INTO v_balance FROM public.savings_transactions t WHERE t.student_id = v_student_id;
  RETURN QUERY SELECT p_transaction_id, v_balance;
END;
$function$;

CREATE OR REPLACE FUNCTION public.delete_savings_transaction(p_transaction_id uuid)
RETURNS TABLE(transaction_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_student_id uuid;
  v_staff_id uuid;
  v_admin_id uuid;
  v_min_balance numeric;
  v_custodian_min_before numeric;
  v_custodian_min_after numeric;
  v_custodian_net numeric;
BEGIN
  IF NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    RAISE EXCEPTION 'NOT_AUTHORIZED' USING ERRCODE = '42501';
  END IF;

  SELECT student_id, recorded_by_staff_id, recorded_by_administrator_id
  INTO v_student_id, v_staff_id, v_admin_id
  FROM public.savings_transactions
  WHERE id = p_transaction_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_NOT_FOUND' USING ERRCODE = 'P0001'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_student_id::text, 0));
  PERFORM 1 FROM public.savings_transactions WHERE id = p_transaction_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_NOT_FOUND' USING ERRCODE = 'P0001'; END IF;

  SELECT COALESCE(LEAST(0, MIN(running_bal)), 0)
  INTO v_custodian_min_before
  FROM (
    SELECT SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END)
      OVER (ORDER BY t.transaction_date, t.created_at, t.id) AS running_bal
    FROM public.savings_transactions t
    WHERE t.student_id = v_student_id
      AND (
        (v_staff_id IS NOT NULL AND t.recorded_by_staff_id = v_staff_id)
        OR (v_staff_id IS NULL AND v_admin_id IS NOT NULL AND t.recorded_by_administrator_id = v_admin_id)
      )
  ) sub;

  DELETE FROM public.savings_transactions WHERE id = p_transaction_id;

  WITH rebuilt AS (
    SELECT id,
      SUM(CASE WHEN transaction_type = 'deposit' THEN amount ELSE -amount END)
        OVER (ORDER BY transaction_date, created_at, id) AS balance
    FROM public.savings_transactions WHERE student_id = v_student_id
  )
  UPDATE public.savings_transactions t
  SET balance_after = rebuilt.balance
  FROM rebuilt WHERE t.id = rebuilt.id;

  SELECT MIN(t.balance_after) INTO v_min_balance
  FROM public.savings_transactions t WHERE t.student_id = v_student_id;
  IF v_min_balance < 0 THEN
    RAISE EXCEPTION 'INSUFFICIENT_BALANCE' USING ERRCODE = 'P0001';
  END IF;

  IF v_staff_id IS NOT NULL OR v_admin_id IS NOT NULL THEN
    SELECT COALESCE(MIN(running_bal), 0), COALESCE(SUM(signed_amt), 0)
    INTO v_custodian_min_after, v_custodian_net
    FROM (
      SELECT
        CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END AS signed_amt,
        SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END)
          OVER (ORDER BY t.transaction_date, t.created_at, t.id) AS running_bal
      FROM public.savings_transactions t
      WHERE t.student_id = v_student_id
        AND (
          (v_staff_id IS NOT NULL AND t.recorded_by_staff_id = v_staff_id)
          OR (v_staff_id IS NULL AND v_admin_id IS NOT NULL AND t.recorded_by_administrator_id = v_admin_id)
        )
    ) sub;

    IF v_custodian_min_after < 0 AND v_custodian_min_after < v_custodian_min_before THEN
      RAISE EXCEPTION 'INSUFFICIENT_CUSTODIAN_BALANCE:AVAILABLE=%', GREATEST(0, v_custodian_net) USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN QUERY SELECT p_transaction_id;
END;
$function$;
