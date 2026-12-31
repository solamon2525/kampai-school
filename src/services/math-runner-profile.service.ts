import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export type MathRunnerTopicMasteryEntry = {
  correct: number;
  wrong: number;
  total: number;
};

export type MathRunnerSaveState = {
  schema_version: number;
  runnerStars: number;
  bestScore: number;
  runs: number;
  playsCount: number;
  wins: number;
  totalSolved: number;
  totalBossKills: number;
  bossesDefeated: number;
  unlockedHeroes: string[];
  upgrades: Record<string, number>;
  biomesCleared: string[];
  topicMastery: Record<string, MathRunnerTopicMasteryEntry>;
  selectedHero?: string;
  selectedP2Hero?: string;
  selectedBiome?: number;
  selectedMode?: string;
  localRival?: boolean;
  gradeFilter?: string;
  mathMode?: string;
  equationMode?: boolean;
  difficulty?: string;
  useCustomP1?: boolean;
  useCustomP2?: boolean;
  bgmVol?: number;
  sfxVol?: number;
  reduceShake?: boolean;
  reduceFlash?: boolean;
  largePrompt?: boolean;
  [key: string]: unknown;
};

export type MathRunnerCloudProfile = {
  state_version: number;
  save_state: MathRunnerSaveState;
  saved_at: string;
  replayed?: boolean;
};

export const mathRunnerProfileQueryKey = (studentCode: string) => [
  'math-runner-profile',
  studentCode.trim(),
];

type UntypedRpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;

export const mathRunnerProfileService = {
  async getState(studentCode: string): Promise<MathRunnerCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('get_math_runner_profile', {
      p_student_code: studentCode.trim(),
    });
    if (error) throw error;
    return data as MathRunnerCloudProfile;
  },

  async saveState(params: {
    studentCode: string;
    expectedVersion: number;
    idempotencyKey: string;
    state: MathRunnerSaveState;
  }): Promise<MathRunnerCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('save_math_runner_profile', {
      p_student_code: params.studentCode.trim(),
      p_expected_version: params.expectedVersion,
      p_idempotency_key: params.idempotencyKey,
      p_state: params.state as unknown as Json,
    });
    if (error) throw error;
    return data as MathRunnerCloudProfile;
  },
};
