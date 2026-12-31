-- 647_math_runner_v5_godot_flagship.sql
-- Math Runner v5.0.0 (Godot 4.4.1 Shared-WASM Flagship):
--   1. Cloud Save table public.math_runner_profiles (strict admin-only RLS)
--   2. Validated SECURITY DEFINER RPCs (SET search_path = '', optimistic state_version lock,
--      idempotency replay, payload <= 65000 bytes, bounded delta <= 5000 stars)
--   3. Idempotent updates to public.educational_hub_items and public.game_docs
-- Note: Strictly additive/idempotent and non-destructive.

CREATE TABLE IF NOT EXISTS public.math_runner_profiles (
  student_id        uuid PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  runner_stars      int NOT NULL DEFAULT 0 CHECK (runner_stars BETWEEN 0 AND 1000000),
  best_score        int NOT NULL DEFAULT 0 CHECK (best_score BETWEEN 0 AND 100000000),
  runs_count        int NOT NULL DEFAULT 0 CHECK (runs_count BETWEEN 0 AND 1000000),
  wins_count        int NOT NULL DEFAULT 0 CHECK (wins_count BETWEEN 0 AND 1000000),
  total_solved      int NOT NULL DEFAULT 0 CHECK (total_solved BETWEEN 0 AND 10000000),
  total_boss_kills  int NOT NULL DEFAULT 0 CHECK (total_boss_kills BETWEEN 0 AND 1000000),
  save_state        jsonb NOT NULL DEFAULT jsonb_build_object(
    'schema_version', 2,
    'runnerStars', 0,
    'bestScore', 0,
    'runs', 0,
    'playsCount', 0,
    'wins', 0,
    'totalSolved', 0,
    'totalBossKills', 0,
    'bossesDefeated', 0,
    'unlockedHeroes', jsonb_build_array('kla_sprinter', 'volt_fox', 'hop_frog'),
    'upgrades', '{}'::jsonb,
    'biomesCleared', '[]'::jsonb,
    'topicMastery', '{}'::jsonb,
    'selectedHero', 'kla_sprinter',
    'selectedP2Hero', 'volt_fox',
    'selectedBiome', 0,
    'selectedMode', 'adventure',
    'localRival', false,
    'gradeFilter', 'auto',
    'mathMode', 'mixed',
    'equationMode', false,
    'difficulty', 'easy',
    'useCustomP1', false,
    'useCustomP2', false,
    'bgmVol', 80,
    'sfxVol', 100,
    'reduceShake', false,
    'reduceFlash', false,
    'largePrompt', false
  ),
  state_version     int NOT NULL DEFAULT 1 CHECK (state_version > 0),
  last_save_key     text,
  last_played_at    timestamptz NOT NULL DEFAULT now(),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.math_runner_profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'math_runner_profiles'
      AND policyname = 'math_runner_profiles_admin_all'
  ) THEN
    CREATE POLICY math_runner_profiles_admin_all ON public.math_runner_profiles
      FOR ALL TO authenticated
      USING ((SELECT public.is_admin()))
      WITH CHECK ((SELECT public.is_admin()));
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.math_runner_profiles TO authenticated;
REVOKE ALL ON public.math_runner_profiles FROM anon;

CREATE OR REPLACE FUNCTION public.get_math_runner_profile(p_student_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_student_id uuid;
  v_profile public.math_runner_profiles%ROWTYPE;
BEGIN
  IF p_student_code IS NULL OR btrim(p_student_code) = '' THEN
    RAISE EXCEPTION 'MR_STUDENT_NOT_FOUND';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'MR_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.math_runner_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.math_runner_profiles
  WHERE student_id = v_student_id;

  RETURN jsonb_build_object(
    'state_version', v_profile.state_version,
    'save_state', v_profile.save_state,
    'saved_at', v_profile.updated_at
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_math_runner_profile(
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
  v_profile public.math_runner_profiles%ROWTYPE;
  v_stars int;
  v_best_score int;
  v_runs int;
  v_wins int;
  v_solved int;
  v_bosses int;
  v_new_version int;
  v_merged_state jsonb;
  v_now timestamptz := now();
BEGIN
  IF p_idempotency_key IS NULL OR char_length(p_idempotency_key) NOT BETWEEN 8 AND 80
     OR p_idempotency_key !~ '^[a-zA-Z0-9:_-]+$' THEN
    RAISE EXCEPTION 'MR_INVALID_SAVE_KEY';
  END IF;

  IF p_state IS NULL OR jsonb_typeof(p_state) <> 'object'
     OR octet_length(p_state::text) > 65000 THEN
    RAISE EXCEPTION 'MR_INVALID_STATE';
  END IF;

  IF p_student_code IS NULL OR btrim(p_student_code) = '' THEN
    RAISE EXCEPTION 'MR_STUDENT_NOT_FOUND';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  WHERE s.student_code = btrim(p_student_code)
    AND s.is_active IS NOT FALSE
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'MR_STUDENT_NOT_FOUND';
  END IF;

  INSERT INTO public.math_runner_profiles (student_id)
  VALUES (v_student_id)
  ON CONFLICT (student_id) DO NOTHING;

  SELECT * INTO v_profile
  FROM public.math_runner_profiles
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
    RAISE EXCEPTION 'MR_SAVE_CONFLICT:%', v_profile.state_version;
  END IF;

  IF p_state ? 'upgrades' AND jsonb_typeof(p_state->'upgrades') NOT IN ('object', 'null') THEN
    RAISE EXCEPTION 'MR_INVALID_UPGRADE_LEVEL';
  END IF;

  IF p_state ? 'upgrades' AND jsonb_typeof(p_state->'upgrades') = 'object' THEN
    IF (SELECT count(*) FROM jsonb_each(p_state->'upgrades')) > 16
       OR EXISTS (
         SELECT 1
         FROM jsonb_each(p_state->'upgrades') AS u(k, v)
         WHERE jsonb_typeof(u.v) <> 'number'
            OR (u.v::text) !~ '^[0-3]$'
       ) THEN
      RAISE EXCEPTION 'MR_INVALID_UPGRADE_LEVEL';
    END IF;
  END IF;

  v_stars      := COALESCE((p_state->>'runnerStars')::int, v_profile.runner_stars);
  v_best_score := GREATEST(v_profile.best_score, COALESCE((p_state->>'bestScore')::int, 0));
  v_runs       := GREATEST(v_profile.runs_count, COALESCE((p_state->>'runs')::int, (p_state->>'playsCount')::int, 0));
  v_wins       := GREATEST(v_profile.wins_count, COALESCE((p_state->>'wins')::int, 0));
  v_solved     := GREATEST(v_profile.total_solved, COALESCE((p_state->>'totalSolved')::int, 0));
  v_bosses     := GREATEST(v_profile.total_boss_kills, COALESCE((p_state->>'totalBossKills')::int, (p_state->>'bossesDefeated')::int, 0));

  IF v_stars NOT BETWEEN 0 AND 1000000
     OR abs(v_stars - v_profile.runner_stars) > 5000
     OR v_best_score NOT BETWEEN 0 AND 100000000
     OR v_runs NOT BETWEEN 0 AND 1000000
     OR v_wins NOT BETWEEN 0 AND 1000000
     OR v_solved NOT BETWEEN 0 AND 10000000
     OR v_bosses NOT BETWEEN 0 AND 1000000 THEN
    RAISE EXCEPTION 'MR_STATE_OUT_OF_RANGE';
  END IF;

  v_merged_state := p_state || jsonb_build_object(
    'runnerStars', v_stars,
    'bestScore', v_best_score,
    'runs', v_runs,
    'playsCount', v_runs,
    'wins', v_wins,
    'totalSolved', v_solved,
    'totalBossKills', v_bosses,
    'bossesDefeated', v_bosses
  );

  v_new_version := v_profile.state_version + 1;

  UPDATE public.math_runner_profiles SET
    runner_stars     = v_stars,
    best_score       = v_best_score,
    runs_count       = v_runs,
    wins_count       = v_wins,
    total_solved     = v_solved,
    total_boss_kills = v_bosses,
    save_state       = v_merged_state,
    state_version    = v_new_version,
    last_save_key    = p_idempotency_key,
    last_played_at   = v_now,
    updated_at       = v_now
  WHERE student_id = v_student_id;

  RETURN jsonb_build_object(
    'state_version', v_new_version,
    'save_state', v_merged_state,
    'saved_at', v_now,
    'replayed', false
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_math_runner_profile(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.save_math_runner_profile(text, int, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_math_runner_profile(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_math_runner_profile(text, int, text, jsonb) TO anon, authenticated;

-- Bump Math Runner to v5.0.0 (Godot 4.4.1 Shared-WASM Flagship)
UPDATE public.educational_hub_items
SET description      = 'เกมวิ่งสู้สูตรคูณเรือธง Godot 4.4.1 v5.0 (Shared WASM, ไม่ซ้ำไฟล์ .wasm): 6 ดินแดนและ 6 บอสประจำชีวนิเวศ (กังหันลม, ป่าเห็ดเรืองแสง, ทะเลทรายพีระมิด, หิมะผลึกแก้ว, ภูเขาไฟหลอมทอง, อวกาศดวงดาว), 6 ฮีโร่พร้อมสกิลเฉพาะตัวและระบบ Custom Character Studio, 12 อุปสรรคที่แก้ด้วย กระโดด/สไลด์/แดช, 4 ซินเนอร์จีเครื่องหมาย (+−×÷), เวิร์กช็อปอัปเกรด 6 สายคืนแต้มฟรี 100%, ครบ 5 โหมด + Rival Ghost + KampaiVersus ออนไลน์ และบันทึกความก้าวหน้าขึ้น Cloud Save',
    build_version    = '5.0.0',
    thumbnail_url    = '/games/math/math-runner/cover.png',
    build_updated_at = now(),
    updated_at       = now()
WHERE game_slug = 'math-runner';

UPDATE public.game_docs d
SET game_format = 'เกมวิ่งสู้สูตรคูณ 4 เลน คณิตศาสตร์ ป.1–ป.6 (Godot 4.4.1 Shared WASM · 6 ดินแดน · 6 บอส · Cloud Save)',
    version     = 'v5.0.0',
    features    = ARRAY[
      'Godot 4.4.1 Shared-WASM Flagship (v5.0): ใช้ shared godot44.wasm ร่วมกับเกมเรือธงอื่นโดยไม่มีไฟล์ .wasm ซ้ำในโฟลเดอร์เกม (math_runner.pck ~340 KB <= 1.8 MB) พร้อมภาพปก 16:9 ปรับแต่งขนาดเหลือ 302.5 KB',
      '6 ดินแดน, 6 บอส & 12 อุปสรรคเชิงระบบ: ทุ่งกังหันสายลม, ป่าเห็ดเรืองแสง, ทะเลทรายพีระมิด, แดนหิมะผลึกแก้ว, ภูเขาไฟหลอมทอง และห้วงอวกาศดวงดาว มาพร้อมกลไกประจำด่าน สัญญาณภาพล่วงหน้า และประตูคำตอบแบบไม่เฉลยก่อนชน (No-Spoiler Answer Gates)',
      '6 ฮีโร่ + Custom Character Studio & Hi-bit Pipeline: เลือกเล่น 3 ฮีโร่เริ่มต้นและปลดล็อกเพิ่มด้วยดาวนักวิ่ง พร้อมระบบนำเข้าสไปรต์จาก Character Studio, เชดเดอร์ GLSL 4 ตัว, ระบบเสียง AudioDirector และรองรับ reduce_shake / reduce_flash ตามมาตรฐาน WCAG 2.3.1',
      '4 Operator Synergies (+−×÷) & Runner Workshop คืนแต้มฟรี 100%: ตอบเครื่องหมายเดิมติดกัน 2 ข้อปลดล็อกเอฟเฟกต์พิเศษ (ประกายหัวใจ, ดาบตัดอุปสรรค, คลื่นคะแนนทวีคูณ, เลนส์ชะลอเวลา) พร้อมอัปเกรด 6 สายที่ปิดอัตโนมัติในโหมดแข่งขันเพื่อความยุติธรรม 100%',
      '5 โหมด + Rival Ghost + KampaiVersus & Supabase Cloud Save: ผจญภัย 6 ด่าน, ไร้สิ้นสุด, แข่งเวลา 60 วิ, บอสรัช, เล่น 2 คนบนเครื่องเดียว (พร้อม Rival Ghost), ออนไลน์ผ่าน KampaiVersus และบันทึกดาวนักวิ่ง/ฮีโร่/อัปเกรด/สถิติความแม่นยำขึ้น public.math_runner_profiles ผ่าน SECURITY DEFINER RPC (optimistic lock + idempotency)'
    ],
    notes       = 'Math Runner v5.0.0 Godot 4.4.1 Shared-WASM Flagship Release: migrated from Canvas to Tier A Godot flagship (math_runner.pck 349,440 B <= 1.8 MB, 0 local .wasm files, cover.png 309,768 B), Hi-bit sprite/shader/audio pipeline, 3-screen web shell with remappable controls & mobile landscape handshake, Supabase Cloud Save table/RPCs (647: admin-only RLS, anon revoked, upgrade bounds 0..3, merged save_state reconciliation), 615/615 Godot headless tests, phase4-math-racers, verify:game:all, verify:godot:live, tsc & build PASS',
    updated_at  = now()
FROM public.educational_hub_items i
WHERE d.item_id = i.id
  AND i.game_slug = 'math-runner';
