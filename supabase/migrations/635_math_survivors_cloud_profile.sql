-- 635_math_survivors_cloud_profile.sql
-- Cloud Save & Meta-Progression storage for Math Survivors v5.0+.
-- Direct table access is strictly admin-only via RLS; student game clients read/write
-- exclusively through the validated SECURITY DEFINER RPCs below (optimistic version lock,
-- idempotency replay, and bounded shard/talent validation).

CREATE TABLE IF NOT EXISTS public.math_survivors_profiles (
  student_id        uuid PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  shards            int NOT NULL DEFAULT 0 CHECK (shards BETWEEN 0 AND 1000000),
  best_score        int NOT NULL DEFAULT 0 CHECK (best_score BETWEEN 0 AND 100000000),
  runs_count        int NOT NULL DEFAULT 0 CHECK (runs_count BETWEEN 0 AND 1000000),
  wins_count        int NOT NULL DEFAULT 0 CHECK (wins_count BETWEEN 0 AND 1000000),
  total_solved      int NOT NULL DEFAULT 0 CHECK (total_solved BETWEEN 0 AND 10000000),
  total_boss_kills  int NOT NULL DEFAULT 0 CHECK (total_boss_kills BETWEEN 0 AND 1000000),
  endless_best_sec  int NOT NULL DEFAULT 0 CHECK (endless_best_sec BETWEEN 0 AND 1000000),
  boss_rush_clears  int NOT NULL DEFAULT 0 CHECK (boss_rush_clears BETWEEN 0 AND 100000),
  save_state        jsonb NOT NULL DEFAULT jsonb_build_object(
    'schema_version', 2,
    'bestScore', 0,
    'bestWave', 1,
    'runs', 0,
    'wins', 0,
    'totalSolved', 0,
    'totalBossKills', 0,
    'alchemistUnlocked', false,
    'unlocks', '[]'::jsonb,
    'shards', 0,
    'talents', '{}'::jsonb,
    'bestiary', '{}'::jsonb,
    'relicsSeen', '[]'::jsonb,
    'endlessBestSec', 0,
    'bossRushClears', 0
  ),
  state_version     int NOT NULL DEFAULT 1 CHECK (state_version > 0),
  last_save_key     text,
  last_played_at    timestamptz NOT NULL DEFAULT now(),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.math_survivors_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS math_survivors_profiles_admin_all ON public.math_survivors_profiles;
CREATE POLICY math_survivors_profiles_admin_all ON public.math_survivors_profiles
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

REVOKE ALL ON public.math_survivors_profiles FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.math_survivors_profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.get_math_survivors_profile(p_student_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_student_id uuid;
  v_profile public.math_survivors_profiles%ROWTYPE;
BEGIN
  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'MS_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.math_survivors_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.math_survivors_profiles
  WHERE student_id = v_student_id;

  RETURN jsonb_build_object(
    'state_version', v_profile.state_version,
    'save_state', v_profile.save_state,
    'saved_at', v_profile.updated_at
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_math_survivors_profile(
  p_student_code text,
  p_expected_version int,
  p_idempotency_key text,
  p_state jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_student_id uuid;
  v_profile public.math_survivors_profiles%ROWTYPE;
  v_shards int;
  v_best_score int;
  v_runs int;
  v_wins int;
  v_solved int;
  v_bosses int;
  v_endless_sec int;
  v_br_clears int;
  v_new_version int;
  v_t_key text;
  v_t_val int;
BEGIN
  IF p_idempotency_key IS NULL OR char_length(p_idempotency_key) NOT BETWEEN 8 AND 80
     OR p_idempotency_key !~ '^[a-zA-Z0-9:_-]+$' THEN
    RAISE EXCEPTION 'MS_INVALID_SAVE_KEY';
  END IF;
  IF p_state IS NULL OR jsonb_typeof(p_state) <> 'object'
     OR octet_length(p_state::text) > 65000 THEN
    RAISE EXCEPTION 'MS_INVALID_STATE';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'MS_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.math_survivors_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.math_survivors_profiles
  WHERE student_id = v_student_id
  FOR UPDATE;

  IF v_profile.last_save_key = p_idempotency_key THEN
    RETURN jsonb_build_object(
      'state_version', v_profile.state_version,
      'save_state', v_profile.save_state,
      'saved_at', v_profile.updated_at,
      'replayed', true
    );
  END IF;

  IF p_expected_version IS DISTINCT FROM v_profile.state_version THEN
    RAISE EXCEPTION 'MS_SAVE_CONFLICT:%', v_profile.state_version;
  END IF;

  v_shards      := COALESCE((p_state->>'shards')::int, 0);
  v_best_score  := GREATEST(v_profile.best_score, COALESCE((p_state->>'bestScore')::int, 0));
  v_runs        := GREATEST(v_profile.runs_count, COALESCE((p_state->>'runs')::int, 0));
  v_wins        := GREATEST(v_profile.wins_count, COALESCE((p_state->>'wins')::int, 0));
  v_solved      := GREATEST(v_profile.total_solved, COALESCE((p_state->>'totalSolved')::int, 0));
  v_bosses      := GREATEST(v_profile.total_boss_kills, COALESCE((p_state->>'totalBossKills')::int, 0));
  v_endless_sec := GREATEST(v_profile.endless_best_sec, COALESCE((p_state->>'endlessBestSec')::int, 0));
  v_br_clears   := GREATEST(v_profile.boss_rush_clears, COALESCE((p_state->>'bossRushClears')::int, 0));

  IF v_shards NOT BETWEEN 0 AND 1000000
     OR abs(v_shards - v_profile.shards) > 5000
     OR v_best_score NOT BETWEEN 0 AND 100000000 THEN
    RAISE EXCEPTION 'MS_STATE_OUT_OF_RANGE';
  END IF;

  -- Validate talent levels stay within cap (0..5)
  IF p_state ? 'talents' AND jsonb_typeof(p_state->'talents') = 'object' THEN
    FOR v_t_key, v_t_val IN
      SELECT key, COALESCE((value::text)::int, 0)
      FROM jsonb_each(p_state->'talents')
    LOOP
      IF v_t_val NOT BETWEEN 0 AND 5 THEN
        RAISE EXCEPTION 'MS_TALENT_OUT_OF_RANGE:%', v_t_key;
      END IF;
    END LOOP;
  END IF;

  v_new_version := v_profile.state_version + 1;
  UPDATE public.math_survivors_profiles SET
    shards            = v_shards,
    best_score        = v_best_score,
    runs_count        = v_runs,
    wins_count        = v_wins,
    total_solved      = v_solved,
    total_boss_kills  = v_bosses,
    endless_best_sec  = v_endless_sec,
    boss_rush_clears  = v_br_clears,
    save_state        = p_state,
    state_version     = v_new_version,
    last_save_key     = p_idempotency_key,
    last_played_at    = now(),
    updated_at        = now()
  WHERE student_id = v_student_id;

  RETURN jsonb_build_object(
    'state_version', v_new_version,
    'save_state', p_state,
    'saved_at', now(),
    'replayed', false
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_math_survivors_profile(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.save_math_survivors_profile(text, int, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_math_survivors_profile(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_math_survivors_profile(text, int, text, jsonb) TO anon, authenticated;
