-- 652_skybound_v2_edutainment_cloud_save.sql
-- SKYBOUND v2.0.0 (Edutainment Flagship + PixelFX + Studio WAV SFX + Cloud Save):
--   1. Cloud Save table public.skybound_profiles (strict admin-only RLS, anon revoked)
--   2. Validated SECURITY DEFINER RPCs get_skybound_profile / save_skybound_profile
--      (SET search_path = '', optimistic state_version, idempotency replay, payload <= 65000 B)
--   3. Idempotent updates to public.educational_hub_items and public.game_docs

CREATE TABLE IF NOT EXISTS public.skybound_profiles (
  student_id      uuid PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  best_score      int NOT NULL DEFAULT 0 CHECK (best_score BETWEEN 0 AND 100000000),
  runs_count      int NOT NULL DEFAULT 0 CHECK (runs_count BETWEEN 0 AND 1000000),
  wins_count      int NOT NULL DEFAULT 0 CHECK (wins_count BETWEEN 0 AND 1000000),
  total_correct   int NOT NULL DEFAULT 0 CHECK (total_correct BETWEEN 0 AND 10000000),
  total_answered  int NOT NULL DEFAULT 0 CHECK (total_answered BETWEEN 0 AND 10000000),
  save_state      jsonb NOT NULL DEFAULT jsonb_build_object(
    'schema_version', 1,
    'bestScore', 0,
    'runs', 0,
    'wins', 0,
    'totalCorrect', 0,
    'totalAnswered', 0,
    'selectedSubject', 'mixed',
    'selectedGrade', 'p34',
    'topicMastery', '{}'::jsonb,
    'runSave', null
  ),
  state_version   int NOT NULL DEFAULT 1 CHECK (state_version > 0),
  last_save_key   text,
  last_played_at  timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.skybound_profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'skybound_profiles'
      AND policyname = 'skybound_profiles_admin_all'
  ) THEN
    CREATE POLICY skybound_profiles_admin_all ON public.skybound_profiles
      FOR ALL TO authenticated
      USING ((SELECT public.is_admin()))
      WITH CHECK ((SELECT public.is_admin()));
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.skybound_profiles TO authenticated;
REVOKE ALL ON public.skybound_profiles FROM anon;

CREATE OR REPLACE FUNCTION public.get_skybound_profile(p_student_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_student_id uuid;
  v_profile public.skybound_profiles%ROWTYPE;
BEGIN
  IF p_student_code IS NULL OR btrim(p_student_code) = '' THEN
    RAISE EXCEPTION 'SKY_STUDENT_NOT_FOUND';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'SKY_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.skybound_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.skybound_profiles
  WHERE student_id = v_student_id;

  RETURN jsonb_build_object(
    'state_version', v_profile.state_version,
    'save_state', v_profile.save_state,
    'saved_at', v_profile.updated_at
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_skybound_profile(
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
  v_profile public.skybound_profiles%ROWTYPE;
  v_best_score int;
  v_runs int;
  v_wins int;
  v_correct int;
  v_answered int;
  v_new_version int;
  v_merged_state jsonb;
  v_now timestamptz := now();
BEGIN
  IF p_idempotency_key IS NULL OR char_length(p_idempotency_key) NOT BETWEEN 8 AND 80
     OR p_idempotency_key !~ '^[a-zA-Z0-9:_-]+$' THEN
    RAISE EXCEPTION 'SKY_INVALID_SAVE_KEY';
  END IF;

  IF p_state IS NULL OR jsonb_typeof(p_state) <> 'object'
     OR octet_length(p_state::text) > 65000 THEN
    RAISE EXCEPTION 'SKY_INVALID_STATE';
  END IF;

  IF p_student_code IS NULL OR btrim(p_student_code) = '' THEN
    RAISE EXCEPTION 'SKY_STUDENT_NOT_FOUND';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'SKY_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.skybound_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.skybound_profiles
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
    RAISE EXCEPTION 'SKY_SAVE_CONFLICT:%', v_profile.state_version;
  END IF;

  v_best_score := GREATEST(v_profile.best_score, COALESCE((p_state->>'bestScore')::int, 0));
  v_runs       := GREATEST(v_profile.runs_count, COALESCE((p_state->>'runs')::int, 0));
  v_wins       := GREATEST(v_profile.wins_count, COALESCE((p_state->>'wins')::int, 0));
  v_correct    := GREATEST(v_profile.total_correct, COALESCE((p_state->>'totalCorrect')::int, 0));
  v_answered   := GREATEST(v_profile.total_answered, COALESCE((p_state->>'totalAnswered')::int, 0));

  IF v_best_score NOT BETWEEN 0 AND 100000000
     OR v_runs NOT BETWEEN 0 AND 1000000
     OR v_wins NOT BETWEEN 0 AND 1000000
     OR v_correct NOT BETWEEN 0 AND 10000000
     OR v_answered NOT BETWEEN 0 AND 10000000 THEN
    RAISE EXCEPTION 'SKY_STATE_OUT_OF_RANGE';
  END IF;

  v_merged_state := p_state || jsonb_build_object(
    'bestScore', v_best_score,
    'runs', v_runs,
    'wins', v_wins,
    'totalCorrect', v_correct,
    'totalAnswered', v_answered
  );

  v_new_version := v_profile.state_version + 1;

  UPDATE public.skybound_profiles
  SET best_score     = v_best_score,
      runs_count     = v_runs,
      wins_count     = v_wins,
      total_correct  = v_correct,
      total_answered = v_answered,
      save_state     = v_merged_state,
      state_version  = v_new_version,
      last_save_key  = p_idempotency_key,
      last_played_at = v_now,
      updated_at     = v_now
  WHERE student_id = v_student_id;

  RETURN jsonb_build_object(
    'state_version', v_new_version,
    'save_state', v_merged_state,
    'saved_at', v_now,
    'replayed', false
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_skybound_profile(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_skybound_profile(text, int, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_skybound_profile(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_skybound_profile(text, int, text, jsonb) TO anon, authenticated;

UPDATE public.educational_hub_items
SET description      = 'เกมแอคชัน RPG ผจญภัยเหนือเมฆ v2.0 (Edutainment Flagship): ปลดผนึกความรู้ครบ 4 วิชา (คณิต·อังกฤษ·ไทย·วิทย์ ป.1–ป.6) ผ่านหีบสมบัติ (รางวัล x2), ระฆังลม 3 ใบ (รับบัฟดาบปัญญา +25%) และทำลายเกราะบอสผู้พิทักษ์ พร้อมเอฟเฟกต์ PixelFX, เสียง WAV สตูดิโอ 14 เสียง, ปุ่มลงแท่นบนมือถือ, ลดขนาดไฟล์โหลดเร็วขึ้น ~58% และ Cloud Save บน Supabase',
    build_version    = '2.0.0',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'skybound';

UPDATE public.game_docs d
SET game_format = 'เกมแอคชัน RPG 2D ผจญภัยปลดผนึกความรู้ 4 วิชา ป.1–ป.6 (SKYBOUND v2.0 · PixelFX · Studio WAV · Cloud Save)',
    version     = 'v2.0.0',
    features    = ARRAY[
      'ระบบปลดผนึกความรู้ 4 วิชา ป.1–ป.6 (SkyQuiz): เลือกได้ทั้ง ผสมทุกวิชา, คณิตศาสตร์ (สุ่มโจทย์ไม่ซ้ำ), ภาษาอังกฤษ, ภาษาไทย และวิทยาศาสตร์ พร้อม Spaced Re-Queue นำข้อที่ผิดกลับมาทบทวนและสรุปเฉลยหลังจบด่าน',
      'บูรณาการความรู้เข้ากับแมคคานิก RPG อย่างลงตัว: ตอบถูกที่หีบสมบัติรับเหรียญและยา x2 · ปลดผนึกระฆังลมรับบัฟดาบปัญญา +25% นาน 20 วิ · ตอบถูกตอนทำลายเกราะบอสทำให้บอสมึนงง 3.5 วิ + ดาเมจโบนัส 350!',
      'อัปเกรดเอฟเฟกต์และเสียงระดับสตูดิโอ: เพิ่ม 4 ชุด PixelFX (patch-gg/pixelfx MIT) และคลังเสียง WAV 14 เสียง (sound-effects skill, peaks <= -1.0 dB) พร้อมเปิดปุ่มควบคุมเสียงระหว่างเล่นได้ทันที',
      'ปรับปรุงมือถือและประสิทธิภาพเต็มรูปแบบ: เพิ่มปุ่ม ▼ ลงจากแท่นลอยบนมือถือ, แก้ null-guard เกราะบอส และย่อไฟล์ภาพ 2× Retina ลดขนาดโหลดลงกว่า 58% (จาก 2.91 MB เหลือ ~1.23 MB)',
      'Cloud Save บน Supabase (skybound_profiles): บันทึกเลเวล อาวุธ เกราะ ระฆัง โซน และสถิติความแม่นยำรายวิชาข้ามเครื่องอัตโนมัติพร้อม optimistic locking'
    ],
    notes       = 'SKYBOUND v2.0.0 Edutainment Flagship: SkyQuiz 4-subject P1-P6 Knowledge Seals (chest/bell/boss) + Spaced Re-Queue + Mistake Summary, 4 patch-gg/pixelfx (MIT) VFX strips + 14 studio WAV SFX, 2x Retina WebP optimization (-58% image bytes), mobile drop-through button, in-play sound toggle, boss shield null-guard, and Supabase Cloud Save (skybound_profiles + RPCs).',
    updated_at  = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'skybound';
