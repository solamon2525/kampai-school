import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export type MathSurvivorsSaveState = {
  schema_version: number;
  bestScore: number;
  bestWave: number;
  runs: number;
  wins: number;
  totalSolved: number;
  totalBossKills: number;
  alchemistUnlocked: boolean;
  unlocks: string[];
  shards: number;
  talents: Record<string, number>;
  bestiary: Record<string, number>;
  relicsSeen: string[];
  endlessBestSec: number;
  bossRushClears: number;
  [key: string]: unknown;
};

export type MathSurvivorsCloudProfile = {
  state_version: number;
  save_state: MathSurvivorsSaveState;
  saved_at: string;
  replayed?: boolean;
};

export const mathSurvivorsProfileQueryKey = (studentCode: string) => [
  'math-survivors-profile',
  studentCode.trim(),
];

export const mathSurvivorsProfileService = {
  async getState(studentCode: string): Promise<MathSurvivorsCloudProfile> {
    const { data, error } = await supabase.rpc('get_math_survivors_profile', {
      p_student_code: studentCode.trim(),
    });
    if (error) throw error;
    return data as unknown as MathSurvivorsCloudProfile;
  },

  async saveState(params: {
    studentCode: string;
    expectedVersion: number;
    idempotencyKey: string;
    state: MathSurvivorsSaveState;
  }): Promise<MathSurvivorsCloudProfile> {
    const { data, error } = await supabase.rpc('save_math_survivors_profile', {
      p_student_code: params.studentCode.trim(),
      p_expected_version: params.expectedVersion,
      p_idempotency_key: params.idempotencyKey,
      p_state: params.state as unknown as Json,
    });
    if (error) throw error;
    return data as unknown as MathSurvivorsCloudProfile;
  },
};
