-- 618_classroom_board_quiz_scores.sql
-- Dedicated classroom board quiz scores, round logs, RLS, and atomic RPCs.
-- Separate from game_scores / score_records / conduct_scores / xp_logs.

CREATE TABLE IF NOT EXISTS public.classroom_board_quiz_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  class_name TEXT NOT NULL DEFAULT 'ป.4',
  media_slug TEXT NOT NULL,
  total_points INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  wrong_count INTEGER NOT NULL DEFAULT 0,
  questions_answered INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  last_delta INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT classroom_board_quiz_scores_student_media_unique UNIQUE (student_id, media_slug)
);

CREATE INDEX IF NOT EXISTS idx_cbq_scores_media_class
  ON public.classroom_board_quiz_scores (media_slug, class_name);

CREATE INDEX IF NOT EXISTS idx_cbq_scores_student
  ON public.classroom_board_quiz_scores (student_id);

CREATE TABLE IF NOT EXISTS public.classroom_board_quiz_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  media_slug TEXT NOT NULL,
  question_key TEXT,
  chosen_label TEXT,
  is_correct BOOLEAN NOT NULL,
  points_delta INTEGER NOT NULL CHECK (points_delta IN (-1, 1)),
  points_after INTEGER NOT NULL,
  recorded_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cbq_logs_round_id
  ON public.classroom_board_quiz_logs (round_id);

CREATE INDEX IF NOT EXISTS idx_cbq_logs_media_created
  ON public.classroom_board_quiz_logs (media_slug, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cbq_logs_student_created
  ON public.classroom_board_quiz_logs (student_id, created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.classroom_board_quiz_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_board_quiz_logs ENABLE ROW LEVEL SECURITY;

-- Policies for classroom_board_quiz_scores
DROP POLICY IF EXISTS "classroom_board_quiz_scores_select_all" ON public.classroom_board_quiz_scores;
CREATE POLICY "classroom_board_quiz_scores_select_all"
  ON public.classroom_board_quiz_scores
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "classroom_board_quiz_scores_insert_teacher" ON public.classroom_board_quiz_scores;
CREATE POLICY "classroom_board_quiz_scores_insert_teacher"
  ON public.classroom_board_quiz_scores
  FOR INSERT
  WITH CHECK (public.is_teacher());

DROP POLICY IF EXISTS "classroom_board_quiz_scores_update_teacher" ON public.classroom_board_quiz_scores;
CREATE POLICY "classroom_board_quiz_scores_update_teacher"
  ON public.classroom_board_quiz_scores
  FOR UPDATE
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());

DROP POLICY IF EXISTS "classroom_board_quiz_scores_delete_teacher" ON public.classroom_board_quiz_scores;
CREATE POLICY "classroom_board_quiz_scores_delete_teacher"
  ON public.classroom_board_quiz_scores
  FOR DELETE
  USING (public.is_teacher());

-- Policies for classroom_board_quiz_logs
DROP POLICY IF EXISTS "classroom_board_quiz_logs_select_all" ON public.classroom_board_quiz_logs;
CREATE POLICY "classroom_board_quiz_logs_select_all"
  ON public.classroom_board_quiz_logs
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "classroom_board_quiz_logs_insert_teacher" ON public.classroom_board_quiz_logs;
CREATE POLICY "classroom_board_quiz_logs_insert_teacher"
  ON public.classroom_board_quiz_logs
  FOR INSERT
  WITH CHECK (public.is_teacher());

DROP POLICY IF EXISTS "classroom_board_quiz_logs_update_teacher" ON public.classroom_board_quiz_logs;
CREATE POLICY "classroom_board_quiz_logs_update_teacher"
  ON public.classroom_board_quiz_logs
  FOR UPDATE
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());

DROP POLICY IF EXISTS "classroom_board_quiz_logs_delete_teacher" ON public.classroom_board_quiz_logs;
CREATE POLICY "classroom_board_quiz_logs_delete_teacher"
  ON public.classroom_board_quiz_logs
  FOR DELETE
  USING (public.is_teacher());

-- Table grants
GRANT SELECT ON public.classroom_board_quiz_scores TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.classroom_board_quiz_scores TO authenticated, service_role;

GRANT SELECT ON public.classroom_board_quiz_logs TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.classroom_board_quiz_logs TO authenticated, service_role;

-- 1. Atomic round recording RPC (idempotent by p_round_id)
CREATE OR REPLACE FUNCTION public.record_classroom_board_quiz_round(
  p_media_slug text,
  p_question_key text,
  p_round_id uuid,
  p_entries jsonb
)
RETURNS TABLE (
  student_id uuid,
  total_points integer,
  correct_count integer,
  wrong_count integer,
  questions_answered integer,
  current_streak integer,
  best_streak integer,
  last_delta integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_entry jsonb;
  v_student_id uuid;
  v_chosen_label text;
  v_is_correct boolean;
  v_points_delta integer;
  v_class_name text;
  v_points_after integer;
BEGIN
  IF NOT public.is_teacher() THEN
    RAISE EXCEPTION 'Teacher role required' USING ERRCODE = '42501';
  END IF;

  IF p_media_slug IS NULL OR btrim(p_media_slug) = '' THEN
    RAISE EXCEPTION 'media_slug is required' USING ERRCODE = '22023';
  END IF;

  IF p_round_id IS NULL THEN
    RAISE EXCEPTION 'round_id is required' USING ERRCODE = '22023';
  END IF;

  IF p_entries IS NULL OR jsonb_typeof(p_entries) <> 'array' THEN
    RAISE EXCEPTION 'entries must be a JSON array' USING ERRCODE = '22023';
  END IF;

  -- Idempotency guard: if this round_id was already recorded, return current scores without double-applying
  IF EXISTS (
    SELECT 1
    FROM public.classroom_board_quiz_logs l
    WHERE l.round_id = p_round_id
  ) THEN
    RETURN QUERY
    SELECT
      sc.student_id,
      sc.total_points,
      sc.correct_count,
      sc.wrong_count,
      sc.questions_answered,
      sc.current_streak,
      sc.best_streak,
      sc.last_delta
    FROM public.classroom_board_quiz_scores sc
    WHERE sc.media_slug = p_media_slug;
    RETURN;
  END IF;

  FOR v_entry IN SELECT jsonb_array_elements(p_entries)
  LOOP
    v_student_id := (v_entry->>'student_id')::uuid;
    v_chosen_label := v_entry->>'chosen_label';
    v_is_correct := COALESCE((v_entry->>'is_correct')::boolean, false);
    v_points_delta := (v_entry->>'points_delta')::integer;

    IF v_student_id IS NULL THEN
      RAISE EXCEPTION 'student_id is required for each entry' USING ERRCODE = '22023';
    END IF;

    IF v_points_delta IS NULL OR v_points_delta NOT IN (-1, 1) THEN
      RAISE EXCEPTION 'points_delta must be -1 or 1' USING ERRCODE = '22023';
    END IF;

    SELECT COALESCE(s.class, 'ป.4')
      INTO v_class_name
      FROM public.students s
     WHERE s.id = v_student_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Student % not found', v_student_id USING ERRCODE = '23503';
    END IF;

    INSERT INTO public.classroom_board_quiz_scores AS sc (
      student_id,
      class_name,
      media_slug,
      total_points,
      correct_count,
      wrong_count,
      questions_answered,
      current_streak,
      best_streak,
      last_delta,
      updated_at
    )
    VALUES (
      v_student_id,
      v_class_name,
      p_media_slug,
      v_points_delta,
      CASE WHEN v_is_correct THEN 1 ELSE 0 END,
      CASE WHEN v_is_correct THEN 0 ELSE 1 END,
      1,
      CASE WHEN v_is_correct THEN 1 ELSE 0 END,
      CASE WHEN v_is_correct THEN 1 ELSE 0 END,
      v_points_delta,
      NOW()
    )
    ON CONFLICT ON CONSTRAINT classroom_board_quiz_scores_student_media_unique
    DO UPDATE SET
      class_name = EXCLUDED.class_name,
      total_points = sc.total_points + v_points_delta,
      correct_count = sc.correct_count + CASE WHEN v_is_correct THEN 1 ELSE 0 END,
      wrong_count = sc.wrong_count + CASE WHEN v_is_correct THEN 0 ELSE 1 END,
      questions_answered = sc.questions_answered + 1,
      current_streak = CASE WHEN v_is_correct THEN sc.current_streak + 1 ELSE 0 END,
      best_streak = GREATEST(
        sc.best_streak,
        CASE WHEN v_is_correct THEN sc.current_streak + 1 ELSE 0 END
      ),
      last_delta = v_points_delta,
      updated_at = NOW()
    RETURNING sc.total_points INTO v_points_after;

    INSERT INTO public.classroom_board_quiz_logs (
      round_id,
      student_id,
      media_slug,
      question_key,
      chosen_label,
      is_correct,
      points_delta,
      points_after,
      recorded_by
    )
    VALUES (
      p_round_id,
      v_student_id,
      p_media_slug,
      p_question_key,
      v_chosen_label,
      v_is_correct,
      v_points_delta,
      v_points_after,
      auth.uid()
    );
  END LOOP;

  RETURN QUERY
  SELECT
    sc.student_id,
    sc.total_points,
    sc.correct_count,
    sc.wrong_count,
    sc.questions_answered,
    sc.current_streak,
    sc.best_streak,
    sc.last_delta
  FROM public.classroom_board_quiz_scores sc
  WHERE sc.media_slug = p_media_slug;
END;
$$;

-- 2. Atomic undo round RPC
CREATE OR REPLACE FUNCTION public.undo_classroom_board_quiz_round(
  p_round_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_log record;
  v_reverted integer := 0;
BEGIN
  IF NOT public.is_teacher() THEN
    RAISE EXCEPTION 'Teacher role required' USING ERRCODE = '42501';
  END IF;

  IF p_round_id IS NULL THEN
    RETURN 0;
  END IF;

  FOR v_log IN
    SELECT
      l.student_id,
      l.media_slug,
      l.is_correct,
      l.points_delta
    FROM public.classroom_board_quiz_logs l
    WHERE l.round_id = p_round_id
  LOOP
    UPDATE public.classroom_board_quiz_scores sc
    SET
      total_points = sc.total_points - v_log.points_delta,
      correct_count = GREATEST(0, sc.correct_count - CASE WHEN v_log.is_correct THEN 1 ELSE 0 END),
      wrong_count = GREATEST(0, sc.wrong_count - CASE WHEN NOT v_log.is_correct THEN 1 ELSE 0 END),
      questions_answered = GREATEST(0, sc.questions_answered - 1),
      current_streak = CASE
        WHEN v_log.is_correct THEN GREATEST(0, sc.current_streak - 1)
        ELSE sc.current_streak
      END,
      last_delta = 0,
      updated_at = NOW()
    WHERE sc.student_id = v_log.student_id
      AND sc.media_slug = v_log.media_slug;

    v_reverted := v_reverted + 1;
  END LOOP;

  DELETE FROM public.classroom_board_quiz_logs l
  WHERE l.round_id = p_round_id;

  RETURN v_reverted;
END;
$$;

-- 3. Leaderboard RPC (single media or aggregated across all media)
CREATE OR REPLACE FUNCTION public.get_classroom_board_quiz_leaderboard(
  p_class text DEFAULT 'ป.4',
  p_media_slug text DEFAULT NULL
)
RETURNS TABLE (
  student_id uuid,
  student_code text,
  name text,
  class_name text,
  class_number integer,
  photo_url text,
  total_points integer,
  correct_count integer,
  wrong_count integer,
  questions_answered integer,
  current_streak integer,
  best_streak integer,
  accuracy_pct integer,
  last_delta integer,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH filtered_students AS (
    SELECT
      s.id AS student_id,
      s.student_code,
      s.name,
      s.class AS class_name,
      s.class_number,
      s.photo_url
    FROM public.students s
    WHERE COALESCE(s.is_active, true) = true
      AND (p_class IS NULL OR p_class = '' OR p_class = 'all' OR s.class = p_class)
  ),
  scored AS (
    SELECT
      sc.student_id,
      SUM(sc.total_points)::integer AS total_points,
      SUM(sc.correct_count)::integer AS correct_count,
      SUM(sc.wrong_count)::integer AS wrong_count,
      SUM(sc.questions_answered)::integer AS questions_answered,
      MAX(sc.current_streak)::integer AS current_streak,
      MAX(sc.best_streak)::integer AS best_streak,
      (ARRAY_AGG(sc.last_delta ORDER BY sc.updated_at DESC))[1]::integer AS last_delta,
      MAX(sc.updated_at) AS updated_at
    FROM public.classroom_board_quiz_scores sc
    WHERE (
      p_media_slug IS NULL
      OR p_media_slug = ''
      OR p_media_slug = 'all'
      OR sc.media_slug = p_media_slug
    )
    GROUP BY sc.student_id
  ),
  combined AS (
    SELECT
      fs.student_id,
      fs.student_code,
      fs.name,
      fs.class_name,
      fs.class_number,
      fs.photo_url,
      COALESCE(sc.total_points, 0)::integer AS total_points,
      COALESCE(sc.correct_count, 0)::integer AS correct_count,
      COALESCE(sc.wrong_count, 0)::integer AS wrong_count,
      COALESCE(sc.questions_answered, 0)::integer AS questions_answered,
      COALESCE(sc.current_streak, 0)::integer AS current_streak,
      COALESCE(sc.best_streak, 0)::integer AS best_streak,
      CASE
        WHEN COALESCE(sc.questions_answered, 0) > 0
          THEN ROUND((COALESCE(sc.correct_count, 0)::numeric / sc.questions_answered) * 100)::integer
        ELSE 0
      END AS accuracy_pct,
      COALESCE(sc.last_delta, 0)::integer AS last_delta,
      sc.updated_at
    FROM filtered_students fs
    LEFT JOIN scored sc ON sc.student_id = fs.student_id
  )
  SELECT
    c.student_id,
    c.student_code,
    c.name,
    c.class_name,
    c.class_number,
    c.photo_url,
    c.total_points,
    c.correct_count,
    c.wrong_count,
    c.questions_answered,
    c.current_streak,
    c.best_streak,
    c.accuracy_pct,
    c.last_delta,
    c.updated_at
  FROM combined c
  ORDER BY
    c.total_points DESC,
    c.accuracy_pct DESC,
    c.correct_count DESC,
    c.wrong_count ASC,
    c.class_number ASC NULLS LAST,
    c.name ASC;
$$;

-- 4. Reset scores RPC
CREATE OR REPLACE FUNCTION public.reset_classroom_board_quiz_scores(
  p_class text DEFAULT 'ป.4',
  p_media_slug text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted integer := 0;
BEGIN
  IF NOT public.is_teacher() THEN
    RAISE EXCEPTION 'Teacher role required' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.classroom_board_quiz_logs l
  WHERE (
    p_class IS NULL
    OR p_class = ''
    OR p_class = 'all'
    OR l.student_id IN (SELECT s.id FROM public.students s WHERE s.class = p_class)
  )
  AND (
    p_media_slug IS NULL
    OR p_media_slug = ''
    OR p_media_slug = 'all'
    OR l.media_slug = p_media_slug
  );

  DELETE FROM public.classroom_board_quiz_scores sc
  WHERE (
    p_class IS NULL
    OR p_class = ''
    OR p_class = 'all'
    OR sc.student_id IN (SELECT s.id FROM public.students s WHERE s.class = p_class)
  )
  AND (
    p_media_slug IS NULL
    OR p_media_slug = ''
    OR p_media_slug = 'all'
    OR sc.media_slug = p_media_slug
  );

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

-- Function execute grants
GRANT EXECUTE ON FUNCTION public.get_classroom_board_quiz_leaderboard(text, text)
  TO anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.record_classroom_board_quiz_round(text, text, uuid, jsonb)
  TO anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.undo_classroom_board_quiz_round(uuid)
  TO anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.reset_classroom_board_quiz_scores(text, text)
  TO anon, authenticated, service_role;
