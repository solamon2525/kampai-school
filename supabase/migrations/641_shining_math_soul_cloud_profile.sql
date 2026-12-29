-- 641_shining_math_soul_cloud_profile.sql
-- Cloud Save & Meta-Progression storage for Shining Math Soul v1.0+.
-- Direct table access is strictly admin-only via RLS; student game clients read/write
-- exclusively through the validated SECURITY DEFINER RPCs below (optimistic version lock,
-- idempotency replay, and bounded shard/rank validation).

CREATE TABLE IF NOT EXISTS public.shining_math_soul_profiles (
  student_id        uuid PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  shards            int NOT NULL DEFAULT 0 CHECK (shards BETWEEN 0 AND 1000000),
  best_score        int NOT NULL DEFAULT 0 CHECK (best_score BETWEEN 0 AND 100000000),
  runs_count        int NOT NULL DEFAULT 0 CHECK (runs_count BETWEEN 0 AND 1000000),
  wins_count        int NOT NULL DEFAULT 0 CHECK (wins_count BETWEEN 0 AND 1000000),
  total_solved      int NOT NULL DEFAULT 0 CHECK (total_solved BETWEEN 0 AND 10000000),
  total_boss_kills  int NOT NULL DEFAULT 0 CHECK (total_boss_kills BETWEEN 0 AND 1000000),
  colosseum_rank    int NOT NULL DEFAULT 0 CHECK (colosseum_rank BETWEEN 0 AND 10),
  advance_unlocked  boolean NOT NULL DEFAULT false,
  save_state        jsonb NOT NULL DEFAULT jsonb_build_object(
    'schema_version', 1,
    'bestScore', 0,
    'runs', 0,
    'wins', 0,
    'totalSolved', 0,
    'totalBossKills', 0,
    'shards', 0,
    'colosseumRank', 0,
    'advanceUnlocked', false,
    'clearedDungeons', '[]'::jsonb,
    'unlockedClasses', jsonb_build_array('warrior', 'archer', 'sorceress', 'priestess'),
    'unlockedPalettes', jsonb_build_array('royal_blue', 'crimson_flame'),
    'unlockedSouls', jsonb_build_array('flame_dragon', 'frost_golem'),
    'ores', jsonb_build_object('bone', 3, 'scale', 2, 'mithril', 1, 'dark_matter', 0, 'orihalcon', 0),
    'monsterCards', '{}'::jsonb,
    'equipmentBag', '[]'::jsonb,
    'equippedGear', jsonb_build_object('weapon', null, 'armor', null, 'accessory', null),
    'claimedCardCompletion', false
  ),
  state_version     int NOT NULL DEFAULT 1 CHECK (state_version > 0),
  last_save_key     text,
  last_played_at    timestamptz NOT NULL DEFAULT now(),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shining_math_soul_profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'shining_math_soul_profiles'
      AND policyname = 'shining_math_soul_profiles_admin_all'
  ) THEN
    CREATE POLICY shining_math_soul_profiles_admin_all ON public.shining_math_soul_profiles
      FOR ALL TO authenticated
      USING ((SELECT public.is_admin()))
      WITH CHECK ((SELECT public.is_admin()));
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.shining_math_soul_profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.get_shining_math_soul_profile(p_student_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_student_id uuid;
  v_profile public.shining_math_soul_profiles%ROWTYPE;
BEGIN
  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'SMS_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.shining_math_soul_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.shining_math_soul_profiles
  WHERE student_id = v_student_id;

  RETURN jsonb_build_object(
    'state_version', v_profile.state_version,
    'save_state', v_profile.save_state,
    'saved_at', v_profile.updated_at
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_shining_math_soul_profile(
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
  v_profile public.shining_math_soul_profiles%ROWTYPE;
  v_shards int;
  v_best_score int;
  v_runs int;
  v_wins int;
  v_solved int;
  v_bosses int;
  v_colosseum int;
  v_advance boolean;
  v_new_version int;
BEGIN
  IF p_idempotency_key IS NULL OR char_length(p_idempotency_key) NOT BETWEEN 8 AND 80
     OR p_idempotency_key !~ '^[a-zA-Z0-9:_-]+$' THEN
    RAISE EXCEPTION 'SMS_INVALID_SAVE_KEY';
  END IF;
  IF p_state IS NULL OR jsonb_typeof(p_state) <> 'object'
     OR octet_length(p_state::text) > 65000 THEN
    RAISE EXCEPTION 'SMS_INVALID_STATE';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'SMS_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.shining_math_soul_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.shining_math_soul_profiles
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
    RAISE EXCEPTION 'SMS_SAVE_CONFLICT:%', v_profile.state_version;
  END IF;

  v_shards      := COALESCE((p_state->>'shards')::int, 0);
  v_best_score  := GREATEST(v_profile.best_score, COALESCE((p_state->>'bestScore')::int, 0));
  v_runs        := GREATEST(v_profile.runs_count, COALESCE((p_state->>'runs')::int, 0));
  v_wins        := GREATEST(v_profile.wins_count, COALESCE((p_state->>'wins')::int, 0));
  v_solved      := GREATEST(v_profile.total_solved, COALESCE((p_state->>'totalSolved')::int, 0));
  v_bosses      := GREATEST(v_profile.total_boss_kills, COALESCE((p_state->>'totalBossKills')::int, 0));
  v_colosseum   := GREATEST(v_profile.colosseum_rank, LEAST(10, GREATEST(0, COALESCE((p_state->>'colosseumRank')::int, 0))));
  v_advance     := v_profile.advance_unlocked OR COALESCE((p_state->>'advanceUnlocked')::boolean, false);

  IF v_shards NOT BETWEEN 0 AND 1000000
     OR abs(v_shards - v_profile.shards) > 5000
     OR v_best_score NOT BETWEEN 0 AND 100000000 THEN
    RAISE EXCEPTION 'SMS_STATE_OUT_OF_RANGE';
  END IF;

  v_new_version := v_profile.state_version + 1;
  UPDATE public.shining_math_soul_profiles SET
    shards            = v_shards,
    best_score        = v_best_score,
    runs_count        = v_runs,
    wins_count        = v_wins,
    total_solved      = v_solved,
    total_boss_kills  = v_bosses,
    colosseum_rank    = v_colosseum,
    advance_unlocked  = v_advance,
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

REVOKE ALL ON FUNCTION public.get_shining_math_soul_profile(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.save_shining_math_soul_profile(text, int, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_shining_math_soul_profile(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_shining_math_soul_profile(text, int, text, jsonb) TO anon, authenticated;
