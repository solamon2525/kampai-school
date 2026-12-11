-- ============================================================================
-- Migration 615: Three-Bank Integrity, Custodian Reconciliation & Virtue RPCs
-- ============================================================================
-- 1. get_savings_custodian_reconciliation(p_start, p_end)
--    Server-side full aggregation across ALL savings_transactions (fixes 1,000-row
--    client cap) joining both staff.photo_url and administrators.photo_url.
-- 2. Extend get_parent_savings_history & get_savings_history with
--    recorded_by_photo_url (staff + administrators fallback), keeping exact grants.
-- 3. cancel_classroom_privilege_redemption(p_redemption_id)
--    Atomically cancels redemption, deletes linked conduct_scores deduction, and
--    restores classroom_privileges.stock when finite.
-- 4. map_conduct_category_to_pillar(p_category) + get_student_virtue_profile +
--    get_top_heroes_enriched
--    Single source of truth for Virtue Honor XP (no fake +50 attendance bonus),
--    redeemable balance matching lookup_student_balance, 5-pillar breakdown, and
--    batched top heroes replacing the 40-query N+1 on HomeMainContent.
-- ============================================================================

-- ── 1. Savings Custodian Reconciliation RPC ──────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_savings_custodian_reconciliation(
  p_start date DEFAULT NULL,
  p_end date DEFAULT NULL
)
RETURNS TABLE (
  custodian_key text,
  custodian_staff_id uuid,
  custodian_administrator_id uuid,
  custodian_name text,
  custodian_photo_url text,
  deposit_count integer,
  withdraw_count integer,
  total_deposits numeric(12,2),
  total_withdrawals numeric(12,2),
  net_custody_balance numeric(12,2)
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF NOT (COALESCE(public.is_admin(), false) OR COALESCE(public.is_teacher(), false)) THEN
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
    q.net_custody_balance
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
      COALESCE(SUM(CASE WHEN t.transaction_type = 'deposit' THEN t.amount ELSE -t.amount END), 0)::numeric(12,2) AS net_custody_balance
    FROM public.savings_transactions t
    LEFT JOIN public.staff s ON s.id = t.recorded_by_staff_id
    LEFT JOIN public.administrators a ON a.id = t.recorded_by_administrator_id
    WHERE (p_start IS NULL OR t.transaction_date >= p_start)
      AND (p_end IS NULL OR t.transaction_date <= p_end)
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
  ORDER BY q.net_custody_balance DESC, q.total_deposits DESC, q.custodian_name ASC;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_savings_custodian_reconciliation(date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_savings_custodian_reconciliation(date, date) TO authenticated, service_role;

-- ── 2. Extend Savings History RPCs with recorded_by_photo_url ────────────────
DROP FUNCTION IF EXISTS public.get_parent_savings_history(uuid, integer);
CREATE FUNCTION public.get_parent_savings_history(
  p_student_id uuid,
  p_limit integer DEFAULT 100
)
RETURNS TABLE (
  txn_id uuid,
  transaction_type text,
  amount numeric,
  balance_after numeric,
  transaction_date date,
  notes text,
  recorded_by text,
  recorded_by_photo_url text,
  academic_year text,
  semester text,
  created_at timestamp with time zone
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT
    t.id AS txn_id,
    t.transaction_type,
    t.amount,
    t.balance_after,
    t.transaction_date,
    t.notes,
    COALESCE(NULLIF(btrim(t.recorded_by), ''), s.name, a.name) AS recorded_by,
    COALESCE(s.photo_url, a.photo_url) AS recorded_by_photo_url,
    t.academic_year,
    t.semester,
    t.created_at
  FROM public.savings_transactions t
  LEFT JOIN public.staff s ON s.id = t.recorded_by_staff_id
  LEFT JOIN public.administrators a ON a.id = t.recorded_by_administrator_id
  WHERE t.student_id = p_student_id
    AND (
      public.is_admin()
      OR public.is_teacher()
      OR EXISTS (
        SELECT 1
        FROM public.parent_student_links l
        WHERE l.user_id = auth.uid()
          AND l.student_id = p_student_id
      )
    )
  ORDER BY t.transaction_date DESC, t.created_at DESC, t.id DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 100), 1), 100);
$function$;

REVOKE ALL ON FUNCTION public.get_parent_savings_history(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_parent_savings_history(uuid, integer) TO authenticated, service_role;

DROP FUNCTION IF EXISTS public.get_savings_history(text, integer);
CREATE FUNCTION public.get_savings_history(
  p_code text,
  p_limit integer DEFAULT 50
)
RETURNS TABLE (
  txn_id uuid,
  transaction_type text,
  amount numeric,
  balance_after numeric,
  transaction_date date,
  notes text,
  recorded_by text,
  recorded_by_photo_url text,
  academic_year text,
  semester text,
  created_at timestamp with time zone
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT
    t.id AS txn_id,
    t.transaction_type,
    t.amount,
    t.balance_after,
    t.transaction_date,
    t.notes,
    COALESCE(NULLIF(btrim(t.recorded_by), ''), s.name, a.name) AS recorded_by,
    COALESCE(s.photo_url, a.photo_url) AS recorded_by_photo_url,
    t.academic_year,
    t.semester,
    t.created_at
  FROM public.savings_transactions t
  JOIN public.students st ON st.id = t.student_id
  LEFT JOIN public.staff s ON s.id = t.recorded_by_staff_id
  LEFT JOIN public.administrators a ON a.id = t.recorded_by_administrator_id
  WHERE btrim(st.student_code) = btrim(p_code)
  ORDER BY t.transaction_date DESC, t.created_at DESC, t.id DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200);
$function$;

REVOKE ALL ON FUNCTION public.get_savings_history(text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_savings_history(text, integer) TO anon, authenticated, service_role;

-- ── 3. Atomic Classroom Privilege Cancellation + Refund + Stock Restore ──────
CREATE OR REPLACE FUNCTION public.cancel_classroom_privilege_redemption(
  p_redemption_id uuid
)
RETURNS TABLE (
  redemption_id uuid,
  status text,
  refunded_points integer,
  stock_restored boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_redemption public.privilege_redemptions%ROWTYPE;
  v_conduct_score_id uuid;
  v_stock_rows integer := 0;
BEGIN
  IF NOT (COALESCE(public.is_admin(), false) OR COALESCE(public.is_teacher(), false)) THEN
    RAISE EXCEPTION 'NOT_AUTHORIZED' USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_redemption
  FROM public.privilege_redemptions
  WHERE id = p_redemption_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'REDEMPTION_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  IF v_redemption.status = 'cancelled' THEN
    RAISE EXCEPTION 'REDEMPTION_ALREADY_CANCELLED' USING ERRCODE = 'P0001';
  END IF;

  v_conduct_score_id := v_redemption.conduct_score_id;

  UPDATE public.privilege_redemptions
  SET status = 'cancelled',
      conduct_score_id = NULL
  WHERE id = p_redemption_id;

  IF v_conduct_score_id IS NOT NULL THEN
    DELETE FROM public.conduct_scores
    WHERE id = v_conduct_score_id;
  END IF;

  UPDATE public.classroom_privileges
  SET stock = stock + 1,
      updated_at = now()
  WHERE id = v_redemption.privilege_id
    AND stock IS NOT NULL;
  GET DIAGNOSTICS v_stock_rows = ROW_COUNT;

  RETURN QUERY
  SELECT
    p_redemption_id AS redemption_id,
    'cancelled'::text AS status,
    COALESCE(v_redemption.points_used, 0)::integer AS refunded_points,
    (v_stock_rows > 0) AS stock_restored;
END;
$function$;

REVOKE ALL ON FUNCTION public.cancel_classroom_privilege_redemption(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_classroom_privilege_redemption(uuid) TO authenticated, service_role;

-- ── 4. Shared Conduct Category -> 5 Virtue Pillar Mapper ─────────────────────
CREATE OR REPLACE FUNCTION public.map_conduct_category_to_pillar(p_category text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $function$
DECLARE
  v_clean text := lower(btrim(COALESCE(p_category, '')));
BEGIN
  IF v_clean IN ('publicmind', 'hygiene', 'จิตสาธารณะ', 'จิตอาสา', 'สุขอนามัย', 'สุขอนามัยและความสะอาด', 'สุขอนามัย/ความสะอาด', 'ความสะอาด')
     OR v_clean LIKE '%จิตสาธารณะ%'
     OR v_clean LIKE '%จิตอาสา%'
     OR v_clean LIKE '%สุขอนามัย%'
     OR v_clean LIKE '%ความสะอาด%' THEN
    RETURN 'publicMind';
  END IF;

  IF v_clean IN ('responsibility', 'leadership', 'property', 'ความรับผิดชอบ', 'วิชาการ', 'กีฬา', 'การบ้าน', 'เวร', 'เวรประจำวัน', 'ความเป็นผู้นำ', 'ความเป็นผู้นำและการทำงานเป็นทีม', 'ความเป็นผู้นำ/ทีม', 'ทรัพย์สิน', 'การดูแลรักษาทรัพย์สิน', 'การดูแลทรัพย์สิน')
     OR v_clean LIKE '%ความรับผิดชอบ%'
     OR v_clean LIKE '%วิชาการ%'
     OR v_clean LIKE '%กีฬา%'
     OR v_clean LIKE '%ผู้นำ%'
     OR v_clean LIKE '%ทรัพย์สิน%'
     OR v_clean LIKE '%การบ้าน%'
     OR v_clean LIKE '%เวร%' THEN
    RETURN 'responsibility';
  END IF;

  IF v_clean IN ('discipline', 'device', 'วินัย', 'ระเบียบวินัย', 'ตรงต่อเวลา', 'วินัยและตรงต่อเวลา', 'วินัย/ตรงต่อเวลา', 'มาสาย', 'ขาดเรียน', 'หนีเรียน', 'แต่งกาย', 'การใช้อุปกรณ์สื่อสาร', 'อุปกรณ์สื่อสาร', 'โทรศัพท์')
     OR v_clean LIKE '%วินัย%'
     OR v_clean LIKE '%ตรงต่อเวลา%'
     OR v_clean LIKE '%อุปกรณ์สื่อสาร%'
     OR v_clean LIKE '%โทรศัพท์%'
     OR v_clean LIKE '%การเรียน%'
     OR v_clean LIKE '%มาสาย%'
     OR v_clean LIKE '%ขาดเรียน%'
     OR v_clean LIKE '%หนีเรียน%'
     OR v_clean LIKE '%แต่งกาย%' THEN
    RETURN 'discipline';
  END IF;

  IF v_clean IN ('honesty', 'ซื่อสัตย์', 'ซื่อสัตย์สุจริต', 'ทุจริต', 'โกหก', 'ขโมย')
     OR v_clean LIKE '%ซื่อสัตย์%'
     OR v_clean LIKE '%ทุจริต%'
     OR v_clean LIKE '%โกหก%'
     OR v_clean LIKE '%ขโมย%' THEN
    RETURN 'honesty';
  END IF;

  RETURN 'kindness';
END;
$function$;

REVOKE ALL ON FUNCTION public.map_conduct_category_to_pillar(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.map_conduct_category_to_pillar(text) TO anon, authenticated, service_role;

-- ── 5. Single-Source-of-Truth Individual Student Virtue Profile RPC ──────────
CREATE OR REPLACE FUNCTION public.get_student_virtue_profile(
  p_student_id uuid,
  p_academic_year text DEFAULT NULL
)
RETURNS TABLE (
  student_id uuid,
  full_name text,
  class_name text,
  room text,
  photo_url text,
  academic_year text,
  honor_xp integer,
  spent_points integer,
  pending_points integer,
  redeemable_points integer,
  deeds_count integer,
  pillar_scores jsonb,
  pillar_counts jsonb,
  recent_deeds jsonb
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_year text := NULLIF(btrim(p_academic_year), '');
  v_is_privileged boolean := false;
BEGIN
  IF v_year IS NULL THEN
    SELECT t.year INTO v_year FROM public.active_term() t LIMIT 1;
    v_year := COALESCE(v_year, (EXTRACT(YEAR FROM NOW()) + 543)::text);
  END IF;

  v_is_privileged :=
    COALESCE(public.is_admin(), false)
    OR COALESCE(public.is_teacher(), false)
    OR EXISTS (
      SELECT 1
      FROM public.parent_student_links l
      WHERE l.user_id = auth.uid()
        AND l.student_id = p_student_id
    );

  RETURN QUERY
  WITH target_student AS (
    SELECT s.id, s.name, s.class, s.room, s.photo_url
    FROM public.students s
    WHERE s.id = p_student_id
      AND COALESCE(s.is_active, true) = true
    LIMIT 1
  ),
  year_conduct AS (
    SELECT
      cs.id,
      cs.type,
      cs.score,
      cs.category,
      cs.reason,
      cs.recorded_by,
      cs.recorded_by_staff_id,
      cs.recorded_by_administrator_id,
      cs.reward_claim_id,
      cs.semester,
      cs.created_at,
      (cs.reward_claim_id IS NOT NULL OR cs.category = 'reward') AS is_reward_deduction,
      public.map_conduct_category_to_pillar(cs.category) AS pillar
    FROM public.conduct_scores cs
    WHERE cs.student_id = p_student_id
      AND cs.academic_year = v_year
  ),
  agg AS (
    SELECT
      GREATEST(0, COALESCE(SUM(
        CASE
          WHEN yc.type = 'add' THEN yc.score
          WHEN yc.type = 'deduct' AND NOT yc.is_reward_deduction THEN -yc.score
          ELSE 0
        END
      ), 0))::integer AS honor_xp,
      COALESCE(SUM(
        CASE
          WHEN yc.is_reward_deduction THEN yc.score
          ELSE 0
        END
      ), 0)::integer AS spent_conduct,
      COUNT(*) FILTER (WHERE yc.type = 'add')::integer AS deeds_count,
      jsonb_build_object(
        'publicMind', GREATEST(0, COALESCE(SUM(CASE WHEN yc.pillar = 'publicMind' AND NOT yc.is_reward_deduction THEN CASE WHEN yc.type = 'add' THEN yc.score ELSE -yc.score END ELSE 0 END), 0))::integer,
        'responsibility', GREATEST(0, COALESCE(SUM(CASE WHEN yc.pillar = 'responsibility' AND NOT yc.is_reward_deduction THEN CASE WHEN yc.type = 'add' THEN yc.score ELSE -yc.score END ELSE 0 END), 0))::integer,
        'discipline', GREATEST(0, COALESCE(SUM(CASE WHEN yc.pillar = 'discipline' AND NOT yc.is_reward_deduction THEN CASE WHEN yc.type = 'add' THEN yc.score ELSE -yc.score END ELSE 0 END), 0))::integer,
        'honesty', GREATEST(0, COALESCE(SUM(CASE WHEN yc.pillar = 'honesty' AND NOT yc.is_reward_deduction THEN CASE WHEN yc.type = 'add' THEN yc.score ELSE -yc.score END ELSE 0 END), 0))::integer,
        'kindness', GREATEST(0, COALESCE(SUM(CASE WHEN yc.pillar = 'kindness' AND NOT yc.is_reward_deduction THEN CASE WHEN yc.type = 'add' THEN yc.score ELSE -yc.score END ELSE 0 END), 0))::integer
      ) AS pillar_scores,
      jsonb_build_object(
        'publicMind', COUNT(*) FILTER (WHERE yc.type = 'add' AND yc.pillar = 'publicMind')::integer,
        'responsibility', COUNT(*) FILTER (WHERE yc.type = 'add' AND yc.pillar = 'responsibility')::integer,
        'discipline', COUNT(*) FILTER (WHERE yc.type = 'add' AND yc.pillar = 'discipline')::integer,
        'honesty', COUNT(*) FILTER (WHERE yc.type = 'add' AND yc.pillar = 'honesty')::integer,
        'kindness', COUNT(*) FILTER (WHERE yc.type = 'add' AND yc.pillar = 'kindness')::integer,
        'punctuality', COUNT(*) FILTER (WHERE yc.type = 'add' AND yc.pillar = 'discipline' AND (yc.reason LIKE '%ตรงเวลา%' OR yc.reason LIKE '%เข้าแถว%'))::integer
      ) AS pillar_counts
    FROM year_conduct yc
  ),
  pending_claims AS (
    SELECT COALESCE(SUM(rc.virtue_points_used), 0)::integer AS pending_pts
    FROM public.reward_claims rc
    WHERE rc.student_id = p_student_id
      AND rc.academic_year = v_year
      AND rc.status = 'pending'::public.reward_claim_status
  ),
  recent AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', r.id,
          'type', r.type,
          'score', r.score,
          'category', r.category,
          'pillar', r.pillar,
          'reason', r.reason,
          'semester', r.semester,
          'created_at', r.created_at,
          'is_reward_deduction', r.is_reward_deduction,
          'recorded_by', r.recorder_name,
          'recorded_by_photo_url', r.recorder_photo_url
        )
        ORDER BY r.created_at DESC, r.id DESC
      ),
      '[]'::jsonb
    ) AS items
    FROM (
      SELECT
        yc.id,
        yc.type,
        yc.score,
        yc.category,
        yc.pillar,
        yc.reason,
        yc.semester,
        yc.created_at,
        yc.is_reward_deduction,
        COALESCE(NULLIF(btrim(yc.recorded_by), ''), st.name, ad.name) AS recorder_name,
        COALESCE(st.photo_url, ad.photo_url) AS recorder_photo_url
      FROM year_conduct yc
      LEFT JOIN public.staff st ON st.id = yc.recorded_by_staff_id
      LEFT JOIN public.administrators ad ON ad.id = yc.recorded_by_administrator_id
      WHERE v_is_privileged OR yc.type = 'add'
      ORDER BY yc.created_at DESC, yc.id DESC
      LIMIT 30
    ) r
  )
  SELECT
    ts.id AS student_id,
    ts.name AS full_name,
    ts.class AS class_name,
    ts.room,
    ts.photo_url,
    v_year AS academic_year,
    agg.honor_xp,
    (agg.spent_conduct + pc.pending_pts)::integer AS spent_points,
    pc.pending_pts AS pending_points,
    GREATEST(0, agg.honor_xp - (agg.spent_conduct + pc.pending_pts))::integer AS redeemable_points,
    agg.deeds_count,
    agg.pillar_scores,
    agg.pillar_counts,
    recent.items AS recent_deeds
  FROM target_student ts
  CROSS JOIN agg
  CROSS JOIN pending_claims pc
  CROSS JOIN recent;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_student_virtue_profile(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_student_virtue_profile(uuid, text) TO anon, authenticated, service_role;

-- ── 6. Batched Top Heroes Enriched RPC (Replaces 40-query N+1 on Homepage) ───
CREATE OR REPLACE FUNCTION public.get_top_heroes_enriched(
  p_limit integer DEFAULT 10,
  p_academic_year text DEFAULT NULL
)
RETURNS TABLE (
  student_id uuid,
  full_name text,
  class_name text,
  photo_url text,
  honor_xp integer,
  deeds_count integer,
  redeemable_points integer,
  pillar_scores jsonb
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_year text := NULLIF(btrim(p_academic_year), '');
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 10), 1), 50);
BEGIN
  IF v_year IS NULL THEN
    SELECT t.year INTO v_year FROM public.active_term() t LIMIT 1;
    v_year := COALESCE(v_year, (EXTRACT(YEAR FROM NOW()) + 543)::text);
  END IF;

  RETURN QUERY
  WITH per_student AS (
    SELECT
      s.id AS student_id,
      s.name AS full_name,
      s.class AS class_name,
      s.photo_url,
      GREATEST(0, COALESCE(SUM(
        CASE
          WHEN cs.type = 'add' THEN cs.score
          WHEN cs.type = 'deduct' AND cs.reward_claim_id IS NULL AND cs.category != 'reward' THEN -cs.score
          ELSE 0
        END
      ), 0))::integer AS honor_xp,
      COUNT(cs.id) FILTER (WHERE cs.type = 'add')::integer AS deeds_count,
      COALESCE(SUM(
        CASE
          WHEN cs.reward_claim_id IS NOT NULL OR cs.category = 'reward' THEN cs.score
          ELSE 0
        END
      ), 0)::integer AS spent_conduct,
      jsonb_build_object(
        'publicMind', GREATEST(0, COALESCE(SUM(CASE WHEN public.map_conduct_category_to_pillar(cs.category) = 'publicMind' AND cs.reward_claim_id IS NULL AND cs.category != 'reward' THEN CASE WHEN cs.type = 'add' THEN cs.score ELSE -cs.score END ELSE 0 END), 0))::integer,
        'responsibility', GREATEST(0, COALESCE(SUM(CASE WHEN public.map_conduct_category_to_pillar(cs.category) = 'responsibility' AND cs.reward_claim_id IS NULL AND cs.category != 'reward' THEN CASE WHEN cs.type = 'add' THEN cs.score ELSE -cs.score END ELSE 0 END), 0))::integer,
        'discipline', GREATEST(0, COALESCE(SUM(CASE WHEN public.map_conduct_category_to_pillar(cs.category) = 'discipline' AND cs.reward_claim_id IS NULL AND cs.category != 'reward' THEN CASE WHEN cs.type = 'add' THEN cs.score ELSE -cs.score END ELSE 0 END), 0))::integer,
        'honesty', GREATEST(0, COALESCE(SUM(CASE WHEN public.map_conduct_category_to_pillar(cs.category) = 'honesty' AND cs.reward_claim_id IS NULL AND cs.category != 'reward' THEN CASE WHEN cs.type = 'add' THEN cs.score ELSE -cs.score END ELSE 0 END), 0))::integer,
        'kindness', GREATEST(0, COALESCE(SUM(CASE WHEN public.map_conduct_category_to_pillar(cs.category) = 'kindness' AND cs.reward_claim_id IS NULL AND cs.category != 'reward' THEN CASE WHEN cs.type = 'add' THEN cs.score ELSE -cs.score END ELSE 0 END), 0))::integer
      ) AS pillar_scores
    FROM public.students s
    LEFT JOIN public.conduct_scores cs
      ON cs.student_id = s.id
      AND cs.academic_year = v_year
    WHERE COALESCE(s.is_active, true) = true
    GROUP BY s.id, s.name, s.class, s.photo_url
  ),
  pending_claims AS (
    SELECT
      rc.student_id,
      COALESCE(SUM(rc.virtue_points_used), 0)::integer AS pending_pts
    FROM public.reward_claims rc
    WHERE rc.academic_year = v_year
      AND rc.status = 'pending'::public.reward_claim_status
    GROUP BY rc.student_id
  )
  SELECT
    ps.student_id,
    ps.full_name,
    ps.class_name,
    ps.photo_url,
    ps.honor_xp,
    ps.deeds_count,
    GREATEST(0, ps.honor_xp - (ps.spent_conduct + COALESCE(pc.pending_pts, 0)))::integer AS redeemable_points,
    ps.pillar_scores
  FROM per_student ps
  LEFT JOIN pending_claims pc ON pc.student_id = ps.student_id
  WHERE ps.honor_xp > 0
  ORDER BY ps.honor_xp DESC, ps.deeds_count DESC, ps.full_name ASC
  LIMIT v_limit;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_top_heroes_enriched(integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_top_heroes_enriched(integer, text) TO anon, authenticated, service_role;
