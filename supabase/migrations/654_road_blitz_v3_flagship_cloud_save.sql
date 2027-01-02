-- 654_road_blitz_v3_flagship_cloud_save.sql
-- Road Blitz v3.0.0 (ซิ่งทางหลวงดิจิทัล — Cyber & Coding Highway Flagship):
--   1. Cloud Save table public.road_blitz_profiles (strict admin-only RLS, anon revoked)
--   2. Validated SECURITY DEFINER RPCs get_road_blitz_profile / save_road_blitz_profile
--      (SET search_path = '', optimistic state_version, idempotency replay, payload <= 65000 B)
--   3. Idempotent updates to public.educational_hub_items and public.game_docs (v3.0.0)

CREATE TABLE IF NOT EXISTS public.road_blitz_profiles (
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
    'selectedGrade', 'p34',
    'selectedSkin', 'red',
    'topicMastery', '{}'::jsonb
  ),
  state_version   int NOT NULL DEFAULT 1 CHECK (state_version > 0),
  last_save_key   text,
  last_played_at  timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.road_blitz_profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'road_blitz_profiles'
      AND policyname = 'road_blitz_profiles_admin_all'
  ) THEN
    CREATE POLICY road_blitz_profiles_admin_all ON public.road_blitz_profiles
      FOR ALL TO authenticated
      USING ((SELECT public.is_admin()))
      WITH CHECK ((SELECT public.is_admin()));
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.road_blitz_profiles TO authenticated;
REVOKE ALL ON public.road_blitz_profiles FROM anon;

CREATE OR REPLACE FUNCTION public.get_road_blitz_profile(p_student_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_student_id uuid;
  v_profile public.road_blitz_profiles%ROWTYPE;
BEGIN
  IF p_student_code IS NULL OR btrim(p_student_code) = '' THEN
    RAISE EXCEPTION 'RB_STUDENT_NOT_FOUND';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'RB_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.road_blitz_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.road_blitz_profiles
  WHERE student_id = v_student_id;

  RETURN jsonb_build_object(
    'state_version', v_profile.state_version,
    'save_state', v_profile.save_state,
    'saved_at', v_profile.updated_at
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_road_blitz_profile(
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
  v_profile public.road_blitz_profiles%ROWTYPE;
  v_best_score int;
  v_runs int;
  v_wins int;
  v_correct int;
  v_answered int;
  v_new_version int;
  v_merged_state jsonb;
  v_now timestamptz := now();
BEGIN
  IF p_student_code IS NULL OR btrim(p_student_code) = '' THEN
    RAISE EXCEPTION 'RB_STUDENT_NOT_FOUND';
  END IF;
  IF p_idempotency_key IS NULL OR btrim(p_idempotency_key) = '' OR length(p_idempotency_key) > 128 THEN
    RAISE EXCEPTION 'RB_INVALID_IDEMPOTENCY_KEY';
  END IF;
  IF p_state IS NULL OR jsonb_typeof(p_state) <> 'object' THEN
    RAISE EXCEPTION 'RB_INVALID_STATE';
  END IF;
  IF octet_length(p_state::text) > 65000 THEN
    RAISE EXCEPTION 'RB_STATE_TOO_LARGE';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'RB_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.road_blitz_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.road_blitz_profiles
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
    RAISE EXCEPTION 'RB_SAVE_CONFLICT:%', v_profile.state_version;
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
    RAISE EXCEPTION 'RB_STATE_OUT_OF_RANGE';
  END IF;

  v_merged_state := p_state || jsonb_build_object(
    'bestScore', v_best_score,
    'runs', v_runs,
    'wins', v_wins,
    'totalCorrect', v_correct,
    'totalAnswered', v_answered
  );

  v_new_version := v_profile.state_version + 1;

  UPDATE public.road_blitz_profiles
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

REVOKE ALL ON FUNCTION public.get_road_blitz_profile(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_road_blitz_profile(text, int, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_road_blitz_profile(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_road_blitz_profile(text, int, text, jsonb) TO anon, authenticated;

UPDATE public.educational_hub_items
SET title            = '🏎️ Road Blitz — ซิ่งทางหลวงดิจิทัล',
    grade_levels     = ARRAY['ป.1','ป.2','ป.3','ป.4','ป.5','ป.6'],
    description      = 'เกมแข่งรถทางหลวงวิทยาการคำนวณ v3.0 (Flagship Overhaul): ภาพ 2× Retina เต็มจอ 3 ดินแดน (เมืองสีเขียว · สะพานสนธยาอ่าวทอง · ทางด่วนไซเบอร์ราตรี) เลือกรถซูเปอร์คาร์ 3 รุ่น, ประตูความรู้ดิจิทัล 3 เลน 45 ข้อ (ป.1–ป.6) ครบทั้งอัลกอริทึม โค้ดดิ้ง ลูป ตรรกะ ปลอดภัยไซเบอร์ และ AI, ระบบเฉียดฉิว Near-Miss + ไนโตรอมตะ + ยิงเลเซอร์ทลายไฟร์วอลล์บอส, PixelFX 5 ชุด + WAV สตูดิโอ 14 เสียง + Cloud Save บน Supabase',
    build_version    = '3.0.0',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'road-blitz';

UPDATE public.game_docs d
SET game_format = 'เกมแข่งรถทางหลวง 2D วิทยาการคำนวณ & พลเมืองดิจิทัล ป.1–ป.6 (Road Blitz v3.0 · 2× Retina · 3 Stages · Boss · PixelFX · Studio WAV · Cloud Save)',
    version     = 'v3.0.0',
    features    = ARRAY[
      'งานภาพใหม่ 2× Retina เต็มจอ 3 ดินแดน (ทางหลวงเมืองสีเขียว · สะพานสนธยาอ่าวทอง · ทางด่วนไซเบอร์ราตรี) ซูเปอร์คาร์เลือกได้ 3 คัน (Blitz GT-01 · Cyber Volt-X · Solar Fang-7), รถคู่แข่ง 5 แบบมีไฟเลี้ยวเตือนก่อนเปลี่ยนเลน และบอส Cyber-Juggernaut',
      'ระบบประตูความรู้ดิจิทัล 3 เลน (Knowledge Highway Gates): คลังโจทย์วิทยาการคำนวณ 45 ข้อ (ป.1–ป.2 / ป.3–ป.4 / ป.5–ป.6) ครอบคลุมอุปกรณ์ อัลกอริทึม โค้ดดิ้ง-ลูป ตรรกะ ดีบัก ปลอดภัยไซเบอร์ และ AI พร้อมเวลาอ่าน >= 5.5 วิ, TTS ภาษาไทย, Spaced Re-Queue และหน้าทบทวนจุดผิดหลังจบเกม',
      'แมคคานิกความเร็วสุดมันส์: เฉียดฉิว Near-Miss ชาร์จแถบ NITRO อมตะกันชนรถได้, เกราะ 3 ชั้น, Combo Fever ×1.5 และศึกยิง Data-Laser ทลายไฟร์วอลล์บอสท้ายแต่ละด่านทั้ง 3 โซน',
      'VFX และเสียงระดับสตูดิโอ: 5 ชุด patch-gg/pixelfx (MIT) + 14 เสียง WAV สตูดิโอ (sound-effects skill, peaks <= -1.0 dB) + เสียงเครื่องยนต์นุ่มนวลและ BGM 3 องก์ (Audio v2)',
      'ครบ 3 โหมด (ผจญภัย 3 ด่าน · ฝึกซ้อมไม่จำกัดเกราะ · แข่ง 2 คน/ออนไลน์ KampaiVersus) + ล็อกสัดส่วน 1:1 มือถือแนวตั้ง + Cloud Save บน Supabase (road_blitz_profiles)'
    ],
    notes       = 'Road Blitz v3.0.0 Flagship Overhaul: Full-viewport 1:1 responsive canvas, 2x Retina cel-shaded WebP vehicles & props (art_source: code + cropped cover key.webp), 3 scenic highway stages + turn-signal AI + Near-Miss + Nitro Shield + Boss Firewall Laser, 45 OBEC Computing & Digital Citizenship questions (P1-P6) via 3-lane Knowledge Gates with >= 5.5s read pacing + Spaced Re-Queue + Mistake Review, 5 patch-gg/pixelfx (MIT) strips, 14 studio WAV SFX, and Supabase Cloud Save (road_blitz_profiles + RPCs).',
    updated_at  = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'road-blitz';
