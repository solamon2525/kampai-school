import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export type SpellingMotoMattraMastery = {
  correct: number;
  wrong: number;
};

export type SpellingMotoSaveState = {
  schema_version: number;
  bestScore: number;
  runs: number;
  wins: number;
  totalCorrect: number;
  totalAnswered: number;
  selectedGrade?: 'p12' | 'p34' | 'p56' | string;
  selectedSkin?: 'red' | 'aqua' | 'emerald' | string;
  mattraMastery?: Record<string, SpellingMotoMattraMastery>;
  [key: string]: unknown;
};

export type SpellingMotoCloudProfile = {
  state_version: number;
  save_state: SpellingMotoSaveState;
  saved_at: string;
  replayed?: boolean;
};

export const spellingMotoProfileQueryKey = (studentCode: string) => [
  'spelling-moto-profile',
  studentCode.trim(),
];

type UntypedRpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;

export const spellingMotoProfileService = {
  async getState(studentCode: string): Promise<SpellingMotoCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('get_spelling_moto_profile', {
      p_student_code: studentCode.trim(),
    });
    if (error) throw error;
    return data as SpellingMotoCloudProfile;
  },

  async saveState(params: {
    studentCode: string;
    expectedVersion: number;
    idempotencyKey: string;
    state: SpellingMotoSaveState;
  }): Promise<SpellingMotoCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('save_spelling_moto_profile', {
      p_student_code: params.studentCode.trim(),
      p_expected_version: params.expectedVersion,
      p_idempotency_key: params.idempotencyKey,
      p_state: params.state as unknown as Json,
    });
    if (error) throw error;
    return data as SpellingMotoCloudProfile;
  },
};
