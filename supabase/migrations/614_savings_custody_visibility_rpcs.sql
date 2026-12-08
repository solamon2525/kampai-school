-- ============================================================================
-- Migration 614: Savings Custody Visibility RPCs (Parent, School Summary, Lookup)
-- ============================================================================
-- Enables showing "เงินฝากของเด็กอยู่กับครูคนไหนบ้าง" safely across:
--   1. Parent portal (`get_parent_savings_custody`)
--   2. Admin/Teacher Student Summary (`get_school_savings_custody`)
--   3. Public student-code digital passbook lookup (`get_student_savings_custody_by_code`)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_parent_savings_custody(p_student_id uuid)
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
  IF NOT (
    COALESCE(public.is_admin(), false)
    OR COALESCE(public.is_teacher(), false)
    OR EXISTS (
      SELECT 1
      FROM public.parent_student_links l
      WHERE l.user_id = auth.uid()
        AND l.student_id = p_student_id
    )
  ) THEN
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

REVOKE ALL ON FUNCTION public.get_parent_savings_custody(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_parent_savings_custody(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_school_savings_custody()
RETURNS TABLE(
  student_id uuid,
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
    q.student_id,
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
      t.student_id,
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
    GROUP BY
      t.student_id,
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
  ORDER BY q.student_id, q.available_to_withdraw DESC, q.total_deposits DESC, q.custodian_name ASC;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_school_savings_custody() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_school_savings_custody() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_student_savings_custody_by_code(p_code text)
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
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    JOIN public.students st ON st.id = t.student_id
    LEFT JOIN public.staff s ON s.id = t.recorded_by_staff_id
    LEFT JOIN public.administrators a ON a.id = t.recorded_by_administrator_id
    WHERE btrim(st.student_code) = btrim(p_code)
      AND btrim(COALESCE(p_code, '')) <> ''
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
$function$;

REVOKE ALL ON FUNCTION public.get_student_savings_custody_by_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_student_savings_custody_by_code(text) TO anon, authenticated, service_role;
