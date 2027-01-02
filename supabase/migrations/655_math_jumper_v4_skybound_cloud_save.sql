-- 655_math_jumper_v4_skybound_cloud_save.sql
-- Math Jumper v4.0.0 (ตะลุยเกาะลอยฟ้าคว้าคำตอบ — SKYBOUND Sky-Islands Flagship):
--   1. Cloud Save table public.math_jumper_profiles (strict admin-only RLS, anon revoked)
--   2. Validated SECURITY DEFINER RPCs get_math_jumper_profile / save_math_jumper_profile
--      (SET search_path = '', optimistic state_version, idempotency replay, payload <= 65000 B)
--   3. Idempotent updates to public.educational_hub_items and public.game_docs (v4.0.0)

CREATE TABLE IF NOT EXISTS public.math_jumper_profiles (
  student_id      uuid PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  best_score      int NOT NULL DEFAULT 0 CHECK (best_score BETWEEN 0 AND 100000000),
  best_height     int NOT NULL DEFAULT 0 CHECK (best_height BETWEEN 0 AND 10000000),
  runs_count      int NOT NULL DEFAULT 0 CHECK (runs_count BETWEEN 0 AND 1000000),
  total_correct   int NOT NULL DEFAULT 0 CHECK (total_correct BETWEEN 0 AND 10000000),
  total_answered  int NOT NULL DEFAULT 0 CHECK (total_answered BETWEEN 0 AND 10000000),
  save_state      jsonb NOT NULL DEFAULT jsonb_build_object(
    'schema_version', 1,
    'bestScore', 0,
    'bestHeight', 0,
    'runs', 0,
    'totalCorrect', 0,
    'totalAnswered', 0,
    'selectedGrade', 'p34',
    'selectedMode', 'mul',
    'selectedDifficulty', 'easy',
    'selectedSkin', 'sky',
    'modeMastery', '{}'::jsonb
  ),
  state_version   int NOT NULL DEFAULT 1 CHECK (state_version > 0),
  last_save_key   text,
  last_played_at  timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.math_jumper_profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'math_jumper_profiles'
      AND policyname = 'math_jumper_profiles_admin_all'
  ) THEN
    CREATE POLICY math_jumper_profiles_admin_all ON public.math_jumper_profiles
      FOR ALL TO authenticated
      USING ((SELECT public.is_admin()))
      WITH CHECK ((SELECT public.is_admin()));
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.math_jumper_profiles TO authenticated;
REVOKE ALL ON public.math_jumper_profiles FROM anon;

CREATE OR REPLACE FUNCTION public.get_math_jumper_profile(p_student_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_student_id uuid;
  v_profile public.math_jumper_profiles%ROWTYPE;
BEGIN
  IF p_student_code IS NULL OR btrim(p_student_code) = '' THEN
    RAISE EXCEPTION 'MJ_STUDENT_NOT_FOUND';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'MJ_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.math_jumper_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.math_jumper_profiles
  WHERE student_id = v_student_id;

  RETURN jsonb_build_object(
    'state_version', v_profile.state_version,
    'save_state', v_profile.save_state,
    'saved_at', v_profile.updated_at
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_math_jumper_profile(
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
  v_profile public.math_jumper_profiles%ROWTYPE;
  v_best_score int;
  v_best_height int;
  v_runs int;
  v_correct int;
  v_answered int;
  v_new_version int;
  v_merged_state jsonb;
  v_now timestamptz := now();
BEGIN
  IF p_student_code IS NULL OR btrim(p_student_code) = '' THEN
    RAISE EXCEPTION 'MJ_STUDENT_NOT_FOUND';
  END IF;
  IF p_idempotency_key IS NULL OR btrim(p_idempotency_key) = '' OR length(p_idempotency_key) > 128 THEN
    RAISE EXCEPTION 'MJ_INVALID_IDEMPOTENCY_KEY';
  END IF;
  IF p_state IS NULL OR jsonb_typeof(p_state) <> 'object' THEN
    RAISE EXCEPTION 'MJ_INVALID_STATE';
  END IF;
  IF octet_length(p_state::text) > 65000 THEN
    RAISE EXCEPTION 'MJ_STATE_TOO_LARGE';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'MJ_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.math_jumper_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.math_jumper_profiles
  WHERE student_id = v_student_id
  FOR UPDATE;

  IF v_profile.last_save_key IS NOT NULL AND v_profile.last_save_key = p_idempotency_key THEN
    RETURN jsonb_build_object(
      'state_version', v_profile.state_version,
      'save_state', v_profile.save_state,
      'saved_at', v_profile.updated_at,
      'replayed', true
    );
  END IF;

  IF p_expected_version IS DISTINCT FROM v_profile.state_version THEN
    RAISE EXCEPTION 'MJ_SAVE_CONFLICT:%', v_profile.state_version;
  END IF;

  v_best_score  := GREATEST(v_profile.best_score, COALESCE((p_state->>'bestScore')::int, 0));
  v_best_height := GREATEST(v_profile.best_height, COALESCE((p_state->>'bestHeight')::int, 0));
  v_runs        := GREATEST(v_profile.runs_count, COALESCE((p_state->>'runs')::int, 0));
  v_correct     := GREATEST(v_profile.total_correct, COALESCE((p_state->>'totalCorrect')::int, 0));
  v_answered    := GREATEST(v_profile.total_answered, COALESCE((p_state->>'totalAnswered')::int, 0));

  IF v_best_score NOT BETWEEN 0 AND 100000000
     OR v_best_height NOT BETWEEN 0 AND 10000000
     OR v_runs NOT BETWEEN 0 AND 1000000
     OR v_correct NOT BETWEEN 0 AND 10000000
     OR v_answered NOT BETWEEN 0 AND 10000000 THEN
    RAISE EXCEPTION 'MJ_STATE_OUT_OF_RANGE';
  END IF;

  v_merged_state := p_state || jsonb_build_object(
    'bestScore', v_best_score,
    'bestHeight', v_best_height,
    'runs', v_runs,
    'totalCorrect', v_correct,
    'totalAnswered', v_answered
  );

  v_new_version := v_profile.state_version + 1;

  UPDATE public.math_jumper_profiles
  SET best_score     = v_best_score,
      best_height    = v_best_height,
      runs_count     = v_runs,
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

REVOKE ALL ON FUNCTION public.get_math_jumper_profile(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_math_jumper_profile(text, int, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_math_jumper_profile(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_math_jumper_profile(text, int, text, jsonb) TO anon, authenticated;

UPDATE public.educational_hub_items
SET title            = '🚀 Math Jumper — ตะลุยเกาะลอยฟ้าคว้าคำตอบ',
    grade_levels     = ARRAY['ป.1','ป.2','ป.3','ป.4','ป.5','ป.6'],
    description      = 'เกมกระโดดเกาะลอยฟ้าคณิตศาสตร์ Phaser 3 v4.0 (SKYBOUND Sky-Islands Flagship): งานภาพ 2× Retina 3 โซน (หุบเขาเมฆลอยฟ้า · วิหารเมฆสนธยา · กาแล็กซีดาวคณิต) ฮีโร่ 4 ท่าทางเลือกได้ 3 สกิน, ปรับระดับ ป.1–ป.6 ครบ + − × ÷ ระคน และโหมดสมการ, ไอเทมจรวดเจ็ตแพ็ก + ไมล์สโตนโบนัส + PixelFX 5 ชุด + เสียง WAV สตูดิโอ 14 เสียง + โหมดฝึกซ้อม/โปรเจกเตอร์/ใบงาน A4/แข่ง 2 คน และ Cloud Save บน Supabase',
    build_version    = '4.0.0',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'math-jumper';

UPDATE public.game_docs d
SET game_format = 'Phaser 3 Sky-Islands Platformer คณิตศาสตร์ ป.1–ป.6 (Math Jumper v4.0 · 2× Retina · 3 Realms · Rocket Jetpack · PixelFX · Studio WAV · Cloud Save)',
    version     = 'v4.0.0',
    features    = ARRAY[
      'งานภาพใหม่ 2× Retina บน Phaser 3: ฉาก 3 โซนลอยฟ้าครอสเฟดลื่นไหล (หุบเขาเมฆลอยฟ้า · วิหารเมฆสนธยา · กาแล็กซีดาวคณิต), แท่นเกาะเมฆ/เกาะหญ้า/สปริงเด้ง และฮีโร่ 4 ท่าทาง (กระโดด-ตก-ร่อน-ฟีเวอร์) เลือกได้ 3 สกิน พร้อมรองรับ Character Studio',
      'ฟีเจอร์ใหม่เสริมความสนุก: ไอเทมจรวดเจ็ตแพ็กพุ่งทะยานไร้เทียมทาน, ไมล์สโตนความสูง (300m–2200m) แจกโบนัสและเติมโล่, โหมดฝึกซ้อมไม่ตกเหว (ไม่ส่งคะแนนแข่ง) และปุ่มพักเกม + auto-pause เมื่อสลับแท็บ',
      'VFX และเสียงระดับสตูดิโอ: แอนิเมชัน Sprite Strip 5 ชุดจาก patch-gg/pixelfx (MIT) ใน Phaser + คลังเสียง WAV สตูดิโอ 14 เสียง (sound-effects skill, peaks <= -1.0 dB) + BGM adventure 3 องก์ (Audio v2)',
      'คงฟีเจอร์ห้องเรียนครบถ้วน: ป.1–ป.6 (+ − × ÷ Mix + โหมดสมการ), createMasteryLoop ทบทวนข้อผิด, โหมดโปรเจกเตอร์, ใบงาน A4 พิมพ์แจกนักเรียน และ KampaiVersus 3 โหมด (เดี่ยว · Hot-seat · ออนไลน์ seed parity)',
      'Cloud Save บน Supabase (math_jumper_profiles): บันทึกคะแนนสูงสุด ความสูงสูงสุด ชุดฮีโร่ ระดับชั้น และสถิติรายโหมดข้ามเครื่องอัตโนมัติ'
    ],
    notes       = 'Math Jumper v4.0.0 SKYBOUND Sky-Islands Flagship: Phaser 3.88.2 upgraded with 2x Retina WebP art (art_source: code — 3 crossfading sky realms, 3 4-pose hero skins, textured cloud/grass/spring islands, coins/shield/rocket jetpack, refreshed 1280x720 cover.png), 5 patch-gg/pixelfx (MIT) Phaser animations, 14 studio WAV SFX, Practice mode, Sky Milestones, Pause/visibilitychange, preserving Projector/A4 Worksheet/Character Studio/KampaiVersus, plus Supabase Cloud Save (math_jumper_profiles + RPCs).',
    updated_at  = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'math-jumper';
