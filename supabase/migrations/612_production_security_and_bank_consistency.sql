-- ============================================================================
-- Migration 612: Production Security Hardening, 3-Bank Consistency & Atomic RPCs
-- ============================================================================
-- 1. Remove unauthenticated PII read policy on public.students & narrow resolve_student_by_code
-- 2. Harden overly permissive RLS policies (reading_logs, c2_custom_game_plans, exam_submissions)
-- 3. Harden SECURITY DEFINER RPCs (record_reading_entry, create_savings_goal_by_code,
--    parents_of_student, line_ids_for_users)
-- 4. 3-Bank consistency: expose waste_points_spent & waste_points_pending in lookup_student_balance
-- 5. Protect audit/ledger tables with ON DELETE RESTRICT
-- 6. Add batched & atomic RPCs (parents_of_students, set_game_indicators,
--    set_lesson_plan_indicators, delete_exam_set, insert_conduct_scores_bulk)
-- ============================================================================

-- ── 1. Students PII Protection ──────────────────────────────────────────────
DROP POLICY IF EXISTS "public_read_active_students" ON public.students;
DROP POLICY IF EXISTS "parent_read_linked_students" ON public.students;
CREATE POLICY "parent_read_linked_students"
  ON public.students FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR public.is_teacher()
    OR public.is_my_student(students.id)
    OR EXISTS (
      SELECT 1 FROM public.parent_student_links psl
      WHERE psl.user_id = (SELECT auth.uid())
        AND psl.student_id = students.id
    )
  );

-- Narrow resolve_student_by_code to non-PII fields and support code or UUID
DROP FUNCTION IF EXISTS public.resolve_student_by_code(text);
CREATE OR REPLACE FUNCTION public.resolve_student_by_code(p_student_code text)
RETURNS TABLE (
  id uuid,
  name text,
  class text,
  room text,
  class_number integer,
  photo_url text,
  student_code text,
  is_active boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    s.id,
    s.name,
    s.class,
    s.room,
    s.class_number,
    s.photo_url,
    s.student_code,
    s.is_active
  FROM public.students s
  WHERE COALESCE(s.is_active, true) = true
    AND (
      btrim(s.student_code) = btrim(p_student_code)
      OR s.id::text = btrim(p_student_code)
    )
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.resolve_student_by_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_student_by_code(text) TO anon, authenticated, service_role;

-- ── 2. Overly Permissive RLS Hardening ──────────────────────────────────────
-- 2a. reading_logs: restrict writes to teacher/admin
DROP POLICY IF EXISTS "Staff manage reading_logs" ON public.reading_logs;
CREATE POLICY "Staff manage reading_logs"
  ON public.reading_logs FOR ALL
  TO authenticated
  USING (public.is_teacher() OR public.is_admin())
  WITH CHECK (public.is_teacher() OR public.is_admin());

REVOKE INSERT, UPDATE, DELETE ON public.reading_logs FROM anon;

-- 2b. c2_custom_game_plans: restrict writes to teacher/admin
DROP POLICY IF EXISTS "Allow public insert/update c2 plans" ON public.c2_custom_game_plans;
CREATE POLICY "Staff manage c2 plans"
  ON public.c2_custom_game_plans FOR ALL
  TO authenticated
  USING (public.is_teacher() OR public.is_admin())
  WITH CHECK (public.is_teacher() OR public.is_admin());

-- 2c. exam_submissions: guard anon inserts from spoofing graded_by / reviewed / OMR mode
CREATE OR REPLACE FUNCTION public.exam_submissions_guard_anon()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    NEW.graded_by := NULL;
    NEW.submission_mode := 'online';
    IF NEW.review_status = 'reviewed' THEN
      NEW.review_status := 'pending_review';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_exam_submissions_guard_anon ON public.exam_submissions;
CREATE TRIGGER trg_exam_submissions_guard_anon
  BEFORE INSERT ON public.exam_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.exam_submissions_guard_anon();

-- ── 3. Harden SECURITY DEFINER RPCs ─────────────────────────────────────────
-- 3a. record_reading_entry: staff inserts as 'approved'; public/student self-log inserts as 'pending' (max 5/day, pages 1..500)
CREATE OR REPLACE FUNCTION public.record_reading_entry(
  p_code TEXT,
  p_book_title TEXT,
  p_book_author TEXT DEFAULT NULL,
  p_book_category TEXT DEFAULT 'นิทาน/วรรณกรรม',
  p_pages_read INT DEFAULT 1,
  p_summary_notes TEXT DEFAULT NULL,
  p_rating INT DEFAULT 5,
  p_recorded_by TEXT DEFAULT NULL,
  p_recorded_by_staff_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student RECORD;
  v_id UUID;
  v_is_staff BOOLEAN := COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false);
  v_today_count INT;
  v_status TEXT;
BEGIN
  IF p_pages_read IS NULL OR p_pages_read <= 0 OR p_pages_read > 500 THEN
    RAISE EXCEPTION 'READING_INVALID_PAGES' USING ERRCODE = 'P0001';
  END IF;

  SELECT id, name, class INTO v_student
  FROM public.students
  WHERE btrim(student_code) = btrim(p_code) AND is_active = true
  LIMIT 1;

  IF v_student.id IS NULL THEN
    RAISE EXCEPTION 'STUDENT_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  IF NOT v_is_staff THEN
    SELECT COUNT(*) INTO v_today_count
    FROM public.reading_logs
    WHERE student_id = v_student.id AND reading_date = CURRENT_DATE;

    IF v_today_count >= 5 THEN
      RAISE EXCEPTION 'READING_DAILY_LIMIT' USING ERRCODE = 'P0001';
    END IF;
    v_status := 'pending';
  ELSE
    v_status := 'approved';
  END IF;

  INSERT INTO public.reading_logs (
    student_id,
    student_name,
    student_class,
    book_title,
    book_author,
    book_category,
    pages_read,
    summary_notes,
    rating,
    reading_date,
    points_earned,
    status,
    recorded_by,
    recorded_by_staff_id
  )
  VALUES (
    v_student.id,
    v_student.name,
    v_student.class,
    btrim(p_book_title),
    p_book_author,
    COALESCE(p_book_category, 'นิทาน/วรรณกรรม'),
    p_pages_read,
    p_summary_notes,
    COALESCE(p_rating, 5),
    CURRENT_DATE,
    p_pages_read,
    v_status,
    COALESCE(p_recorded_by, 'บันทึกผ่านระบบคำไผ่รักการอ่าน'),
    CASE WHEN v_is_staff THEN p_recorded_by_staff_id ELSE NULL END
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.record_reading_entry(TEXT, TEXT, TEXT, TEXT, INT, TEXT, INT, TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_reading_entry(TEXT, TEXT, TEXT, TEXT, INT, TEXT, INT, TEXT, UUID) TO anon, authenticated, service_role;

-- Award +15 Bond XP when a pending reading log is approved by staff
CREATE OR REPLACE FUNCTION public.reading_logs_approve_xp()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM 'approved' AND NEW.status = 'approved' AND NEW.student_id IS NOT NULL THEN
    UPDATE public.student_pets
    SET bond_xp = bond_xp + 15, updated_at = NOW()
    WHERE student_id = NEW.student_id AND is_equipped = true;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reading_logs_approve_xp ON public.reading_logs;
CREATE TRIGGER trg_reading_logs_approve_xp
  AFTER UPDATE OF status ON public.reading_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.reading_logs_approve_xp();

-- 3b. create_savings_goal_by_code: verify active student_code and cap at 10 in_progress goals
CREATE OR REPLACE FUNCTION public.create_savings_goal_by_code(
  p_code text,
  p_title text,
  p_target_amount numeric,
  p_icon text DEFAULT 'piggy-bank',
  p_category text DEFAULT 'general',
  p_target_date date DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_id uuid;
  v_active_goals int;
  v_new_id uuid;
BEGIN
  IF p_target_amount IS NULL OR p_target_amount <= 0 OR p_target_amount >= 100000000 THEN
    RAISE EXCEPTION 'INVALID_AMOUNT' USING ERRCODE = 'P0001';
  END IF;
  IF trim(p_title) IS NULL OR length(trim(p_title)) < 2 THEN
    RAISE EXCEPTION 'INVALID_TITLE' USING ERRCODE = 'P0001';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE btrim(s.student_code) = btrim(p_code) AND s.is_active = true;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'STUDENT_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  SELECT COUNT(*) INTO v_active_goals
  FROM public.savings_goals
  WHERE student_id = v_student_id AND status = 'in_progress';

  IF v_active_goals >= 10 THEN
    RAISE EXCEPTION 'MAX_ACTIVE_GOALS_REACHED' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.savings_goals (
    student_id, title, target_amount, icon, category, target_date
  ) VALUES (
    v_student_id, trim(p_title), trunc(p_target_amount), COALESCE(p_icon, 'piggy-bank'), COALESCE(p_category, 'general'), p_target_date
  ) RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_savings_goal_by_code(text, text, numeric, text, text, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_savings_goal_by_code(text, text, numeric, text, text, date) TO anon, authenticated, service_role;

-- 3c. parents_of_student: require teacher/admin
CREATE OR REPLACE FUNCTION public.parents_of_student(p_student_id uuid)
RETURNS TABLE (user_id uuid)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    RAISE EXCEPTION 'UNAUTHORIZED' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT psl.user_id
  FROM public.parent_student_links psl
  WHERE psl.student_id = p_student_id;
END;
$$;

REVOKE ALL ON FUNCTION public.parents_of_student(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.parents_of_student(uuid) TO authenticated, service_role;

-- 3d. line_ids_for_users: require teacher/admin (service_role bypasses)
CREATE OR REPLACE FUNCTION public.line_ids_for_users(p_user_ids uuid[])
RETURNS TABLE (user_id uuid, line_user_id text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() <> 'service_role'
     AND NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    RAISE EXCEPTION 'UNAUTHORIZED' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT l.user_id, l.line_user_id
  FROM public.line_user_links l
  WHERE l.user_id = ANY(p_user_ids) AND l.is_followed = true;
END;
$$;

REVOKE ALL ON FUNCTION public.line_ids_for_users(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.line_ids_for_users(uuid[]) TO authenticated, service_role;

-- ── 4. 3-Bank Consistency: lookup_student_balance ───────────────────────────
DROP FUNCTION IF EXISTS public.lookup_student_balance(text);
CREATE OR REPLACE FUNCTION public.lookup_student_balance(p_code text)
RETURNS TABLE(
  student_id uuid,
  full_name text,
  class_name text,
  photo_url text,
  waste_points_earned integer,
  waste_points_available integer,
  virtue_points_earned integer,
  virtue_points_spent integer,
  virtue_points_available integer,
  virtue_academic_year text,
  waste_points_spent integer,
  waste_points_pending integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH term AS (SELECT year FROM public.active_term()),
  virtue AS (
    SELECT
      s.id AS student_id,
      GREATEST(0, COALESCE(SUM(
        CASE
          WHEN cs.type = 'add' THEN cs.score
          WHEN cs.type = 'deduct' AND cs.reward_claim_id IS NULL AND cs.category != 'reward' THEN -cs.score
          ELSE 0
        END
      ), 0))::integer AS earned
    FROM public.students s
    CROSS JOIN term t
    LEFT JOIN public.conduct_scores cs
      ON cs.student_id = s.id AND cs.academic_year = t.year
    WHERE btrim(s.student_code) = btrim(p_code) AND s.is_active = true
    GROUP BY s.id
  ),
  spent_rewards AS (
    SELECT
      s.id AS student_id,
      (
        COALESCE((
          SELECT SUM(cs.score)
          FROM public.conduct_scores cs
          WHERE cs.student_id = s.id
            AND cs.academic_year = t.year
            AND (cs.reward_claim_id IS NOT NULL OR cs.category = 'reward')
        ), 0) +
        COALESCE((
          SELECT SUM(rc.virtue_points_used)
          FROM public.reward_claims rc
          WHERE rc.student_id = s.id
            AND rc.academic_year = t.year
            AND rc.status = 'pending'::public.reward_claim_status
        ), 0)
      )::integer AS spent
    FROM public.students s
    CROSS JOIN term t
    WHERE btrim(s.student_code) = btrim(p_code) AND s.is_active = true
  ),
  waste_pending AS (
    SELECT
      s.id AS student_id,
      COALESCE(SUM(COALESCE(rc.waste_points_used, rc.points_used, 0)), 0)::integer AS pending_pts
    FROM public.students s
    LEFT JOIN public.reward_claims rc
      ON rc.student_id = s.id
      AND rc.status = 'pending'::public.reward_claim_status
    WHERE btrim(s.student_code) = btrim(p_code) AND s.is_active = true
    GROUP BY s.id
  )
  SELECT
    w.student_id,
    w.full_name,
    w.class_name,
    w.photo_url,
    COALESCE(w.total_points_earned, 0)::integer,
    GREATEST(0, COALESCE(w.available_points, 0))::integer,
    v.earned,
    sr.spent,
    GREATEST(0, v.earned - sr.spent)::integer,
    t.year,
    COALESCE(w.total_points_spent, 0)::integer,
    COALESCE(wp.pending_pts, 0)::integer
  FROM public.waste_student_summary w
  JOIN virtue v ON v.student_id = w.student_id
  JOIN spent_rewards sr ON sr.student_id = w.student_id
  JOIN waste_pending wp ON wp.student_id = w.student_id
  CROSS JOIN term t
  WHERE btrim(w.student_code) = btrim(p_code)
  LIMIT 1;
$function$;

REVOKE ALL ON FUNCTION public.lookup_student_balance(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_student_balance(text) TO anon, authenticated, service_role;

-- ── 5. Audit/Ledger ON DELETE RESTRICT ──────────────────────────────────────
ALTER TABLE public.reading_logs
  DROP CONSTRAINT IF EXISTS reading_logs_student_id_fkey,
  ADD CONSTRAINT reading_logs_student_id_fkey
    FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE RESTRICT;

ALTER TABLE public.privilege_redemptions
  DROP CONSTRAINT IF EXISTS privilege_redemptions_student_id_fkey,
  ADD CONSTRAINT privilege_redemptions_student_id_fkey
    FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE RESTRICT;

ALTER TABLE public.waste_lucky_spins
  DROP CONSTRAINT IF EXISTS waste_lucky_spins_student_id_fkey,
  ADD CONSTRAINT waste_lucky_spins_student_id_fkey
    FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE RESTRICT;

-- ── 6. Batched & Atomic RPCs ────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.parents_of_students(p_student_ids uuid[])
RETURNS TABLE (student_id uuid, user_id uuid)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    RAISE EXCEPTION 'UNAUTHORIZED' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT psl.student_id, psl.user_id
  FROM public.parent_student_links psl
  WHERE psl.student_id = ANY(p_student_ids);
END;
$$;

REVOKE ALL ON FUNCTION public.parents_of_students(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.parents_of_students(uuid[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.set_game_indicators(
  p_edu_hub_item_id uuid,
  p_indicator_ids uuid[]
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    RAISE EXCEPTION 'UNAUTHORIZED' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.indicator_games
  WHERE edu_hub_item_id = p_edu_hub_item_id;

  IF COALESCE(array_length(p_indicator_ids, 1), 0) > 0 THEN
    INSERT INTO public.indicator_games (indicator_id, edu_hub_item_id, mapping_role, sort_order)
    SELECT
      ind_id,
      p_edu_hub_item_id,
      CASE WHEN ord = 1 THEN 'primary' ELSE 'supporting' END,
      (ord - 1)::integer
    FROM unnest(p_indicator_ids) WITH ORDINALITY AS t(ind_id, ord);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.set_game_indicators(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_game_indicators(uuid, uuid[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.set_lesson_plan_indicators(
  p_lesson_plan_id uuid,
  p_indicator_ids uuid[]
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    RAISE EXCEPTION 'UNAUTHORIZED' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.indicator_lesson_plans
  WHERE lesson_plan_id = p_lesson_plan_id;

  IF COALESCE(array_length(p_indicator_ids, 1), 0) > 0 THEN
    INSERT INTO public.indicator_lesson_plans (indicator_id, lesson_plan_id)
    SELECT ind_id, p_lesson_plan_id
    FROM unnest(p_indicator_ids) AS ind_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.set_lesson_plan_indicators(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_lesson_plan_indicators(uuid, uuid[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.delete_exam_set(p_exam_set_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    RAISE EXCEPTION 'UNAUTHORIZED' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.exam_submissions WHERE exam_set_id = p_exam_set_id;
  DELETE FROM public.exam_sets WHERE id = p_exam_set_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_exam_set(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_exam_set(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.insert_conduct_scores_bulk(p_records jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (COALESCE(public.is_teacher(), false) OR COALESCE(public.is_admin(), false)) THEN
    RAISE EXCEPTION 'UNAUTHORIZED' USING ERRCODE = '42501';
  END IF;

  IF p_records IS NULL OR jsonb_typeof(p_records) <> 'array' OR jsonb_array_length(p_records) = 0 THEN
    RETURN;
  END IF;

  INSERT INTO public.conduct_scores (
    student_id,
    type,
    score,
    category,
    reason,
    recorded_by,
    recorded_by_staff_id,
    recorded_by_administrator_id,
    academic_year,
    semester
  )
  SELECT
    (r->>'student_id')::uuid,
    COALESCE(r->>'type', 'add'),
    (r->>'score')::integer,
    COALESCE(r->>'category', 'other'),
    r->>'reason',
    r->>'recorded_by',
    NULLIF(r->>'recorded_by_staff_id', '')::uuid,
    NULLIF(r->>'recorded_by_administrator_id', '')::uuid,
    NULLIF(r->>'academic_year', ''),
    NULLIF(r->>'semester', '')
  FROM jsonb_array_elements(p_records) AS r;
END;
$$;

REVOKE ALL ON FUNCTION public.insert_conduct_scores_bulk(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.insert_conduct_scores_bulk(jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_public_conduct_feed(
  p_academic_year text DEFAULT NULL,
  p_semester text DEFAULT NULL,
  p_limit integer DEFAULT 200
)
RETURNS TABLE (
  id uuid,
  student_id uuid,
  type text,
  score integer,
  category text,
  reason text,
  recorded_by text,
  academic_year text,
  semester text,
  created_at timestamptz,
  student_name text,
  student_class text,
  student_photo_url text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    cs.id,
    cs.student_id,
    cs.type,
    cs.score,
    cs.category,
    cs.reason,
    cs.recorded_by,
    cs.academic_year,
    cs.semester,
    cs.created_at,
    s.name AS student_name,
    s.class AS student_class,
    s.photo_url AS student_photo_url
  FROM public.conduct_scores cs
  JOIN public.students s ON s.id = cs.student_id
  WHERE cs.type = 'add'
    AND COALESCE(s.is_active, true) = true
    AND (NULLIF(btrim(p_academic_year), '') IS NULL OR cs.academic_year = btrim(p_academic_year))
    AND (NULLIF(btrim(p_semester), '') IS NULL OR cs.semester = btrim(p_semester))
  ORDER BY cs.created_at DESC
  LIMIT COALESCE(NULLIF(p_limit, 0), 200);
$$;

REVOKE ALL ON FUNCTION public.get_public_conduct_feed(text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_conduct_feed(text, text, integer) TO anon, authenticated, service_role;
