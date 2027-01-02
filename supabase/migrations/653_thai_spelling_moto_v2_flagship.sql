-- 653_thai_spelling_moto_v2_flagship.sql
-- มอไซต์จอมลุยมาตรา v2.0.0 (Spelling Moto Master — SKYBOUND-Grade Flagship Overhaul):
--   1. Cloud Save table public.spelling_moto_profiles (strict admin-only RLS, anon revoked)
--   2. Validated SECURITY DEFINER RPCs get_spelling_moto_profile / save_spelling_moto_profile
--      (SET search_path = '', optimistic state_version, idempotency replay, payload <= 65000 B)
--   3. Idempotent updates to public.educational_hub_items (folder URL + grade_levels + v2.0.0)
--      and public.game_docs (v2.0.0)

CREATE TABLE IF NOT EXISTS public.spelling_moto_profiles (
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
    'mattraMastery', '{}'::jsonb
  ),
  state_version   int NOT NULL DEFAULT 1 CHECK (state_version > 0),
  last_save_key   text,
  last_played_at  timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.spelling_moto_profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'spelling_moto_profiles'
      AND policyname = 'spelling_moto_profiles_admin_all'
  ) THEN
    CREATE POLICY spelling_moto_profiles_admin_all ON public.spelling_moto_profiles
      FOR ALL TO authenticated
      USING ((SELECT public.is_admin()))
      WITH CHECK ((SELECT public.is_admin()));
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.spelling_moto_profiles TO authenticated;
REVOKE ALL ON public.spelling_moto_profiles FROM anon;

CREATE OR REPLACE FUNCTION public.get_spelling_moto_profile(p_student_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_student_id uuid;
  v_profile public.spelling_moto_profiles%ROWTYPE;
BEGIN
  IF p_student_code IS NULL OR btrim(p_student_code) = '' THEN
    RAISE EXCEPTION 'SM_STUDENT_NOT_FOUND';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'SM_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.spelling_moto_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.spelling_moto_profiles
  WHERE student_id = v_student_id;

  RETURN jsonb_build_object(
    'state_version', v_profile.state_version,
    'save_state', v_profile.save_state,
    'saved_at', v_profile.updated_at
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_spelling_moto_profile(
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
  v_profile public.spelling_moto_profiles%ROWTYPE;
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
    RAISE EXCEPTION 'SM_STUDENT_NOT_FOUND';
  END IF;
  IF p_idempotency_key IS NULL OR btrim(p_idempotency_key) = '' OR length(p_idempotency_key) > 128 THEN
    RAISE EXCEPTION 'SM_INVALID_IDEMPOTENCY_KEY';
  END IF;
  IF p_state IS NULL OR jsonb_typeof(p_state) <> 'object' THEN
    RAISE EXCEPTION 'SM_INVALID_STATE';
  END IF;
  IF octet_length(p_state::text) > 65000 THEN
    RAISE EXCEPTION 'SM_STATE_TOO_LARGE';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'SM_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.spelling_moto_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.spelling_moto_profiles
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
    RAISE EXCEPTION 'SM_SAVE_CONFLICT:%', v_profile.state_version;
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
    RAISE EXCEPTION 'SM_STATE_OUT_OF_RANGE';
  END IF;

  v_merged_state := p_state || jsonb_build_object(
    'bestScore', v_best_score,
    'runs', v_runs,
    'wins', v_wins,
    'totalCorrect', v_correct,
    'totalAnswered', v_answered
  );

  v_new_version := v_profile.state_version + 1;

  UPDATE public.spelling_moto_profiles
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

REVOKE ALL ON FUNCTION public.get_spelling_moto_profile(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_spelling_moto_profile(text, int, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_spelling_moto_profile(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_spelling_moto_profile(text, int, text, jsonb) TO anon, authenticated;

UPDATE public.educational_hub_items
SET external_url     = '/games/thai/spelling-moto/index.html',
    grade_levels     = ARRAY['ป.1','ป.2','ป.3','ป.4','ป.5','ป.6'],
    description      = 'เกมแอคชันซิ่งมอเตอร์ไซค์เก็บมาตราตัวสะกดภาษาไทย v2.0 (Flagship Overhaul): งานภาพ 2× Retina 3 ดินแดนไทย (ทุ่งคำไผ่อรุณรุ่ง · สนธยาดอยสูง · อ่าวครามราตรี) รถสปอร์ตเลือกได้ 3 สี, ครบทั้ง 9 มาตราตัวสะกด 162 คำ (ป.1–ป.6), ไนโตรอมตะ, คอมโบฟีเวอร์, บอสรถยักษ์สะกดผิด 3 เฟส, เอฟเฟกต์ PixelFX + เสียง WAV สตูดิโอ 14 เสียง + TTS อ่านคำไทย, โหมดฝึกซ้อม/แข่ง 2 คน และ Cloud Save บน Supabase',
    build_version    = '2.0.0',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'thai-spelling-moto';

UPDATE public.game_docs d
SET game_format = 'เกมแอคชันซิ่งมอเตอร์ไซค์ 2D ผจญภัย 3 ดินแดน ครบ 9 มาตราตัวสะกด ป.1–ป.6 (Spelling Moto Master v2.0 · 2× Retina · PixelFX · Studio WAV · Cloud Save)',
    version     = 'v2.0.0',
    features    = ARRAY[
      'งานภาพใหม่เต็มรูปแบบ 2× Retina WebP: หน้าปก Key Art เต็มจอ, ฉาก Parallax 3 ดินแดนไทย (ทุ่งนาและวัดเจดีย์อรุณรุ่ง · สนธยาดอยสูงโคมยี่เป็ง · อ่าวครามราตรีนีออน) และรถสปอร์ต #1 แอคชัน 6 ท่าทาง เลือกได้ 3 สี (แดงคำไผ่ · ฟ้าอันดามัน · มรกตพญานาค)',
      'คลังคำศัพท์ครบทั้ง 9 มาตราตัวสะกด 162 คำ (แม่ ก กา, กง, กม, เกย, เกอว, กก, กด, กน, กบ) แบ่งความยาก ป.1–ป.2 / ป.3–ป.4 / ป.5–ป.6 พร้อม Spaced Re-Queue วนคำที่พลาดกลับมาทบทวน, แถบเฉลยทันที และสรุปทบทวนจุดผิดหลังจบด่าน',
      'แมคคานิกระดับเกมแอคชัน: ฟิสิกส์ลื่น 120Hz (Coyote Time, Jump Buffer, Double Jump ขึ้นสะพานลอยฟ้า), แถบ NITRO อมตะ, Combo Fever ×1.5 และศึกบอส "รถบรรทุกยักษ์สะกดผิด" ท้ายแต่ละด่านทั้ง 3 โซน',
      'VFX และเสียงระดับสตูดิโอ: เอฟเฟกต์ Sprite Strip 5 ชุดจาก patch-gg/pixelfx (MIT) + คลังเสียง WAV สตูดิโอ 14 เสียง (sound-effects skill, peaks <= -1.0 dB) + เสียงเครื่องยนต์นุ่มนวลและเสียงอ่านคำไทย TTS (Audio v2)',
      'รองรับครบ 3 โหมด (ผจญภัย 3 ด่าน · ฝึกซ้อมไม่จำกัดหัวใจ · แข่ง 2 คน/ออนไลน์ KampaiVersus) + ปุ่มมือถือ WCAG >= 44px + Cloud Save บน Supabase (spelling_moto_profiles)'
    ],
    notes       = 'Spelling Moto Master v2.0.0 Flagship Overhaul: Modular folder /games/thai/spelling-moto/ (+ legacy redirect from spelling-moto.html), 2x Retina cel-shaded WebP art (art_source: code + cropped cover key.webp), 3 Thai biomes + 3 bike skins + Boss Monster Truck, 162 OBEC words across all 9 mattras (P1-P6) with Spaced Re-Queue & Mistake Review, 5 patch-gg/pixelfx (MIT) strips, 14 studio WAV SFX, and Supabase Cloud Save (spelling_moto_profiles + RPCs).',
    updated_at  = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'thai-spelling-moto';
