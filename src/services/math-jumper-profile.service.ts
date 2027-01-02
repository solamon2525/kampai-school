import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export type MathJumperModeMastery = {
  correct: number;
  wrong: number;
};

export type MathJumperSaveState = {
  schema_version: number;
  bestScore: number;
  bestHeight: number;
  runs: number;
  totalCorrect: number;
  totalAnswered: number;
  selectedGrade?: 'p12' | 'p34' | 'p56' | string;
  selectedMode?: 'add' | 'sub' | 'mul' | 'div' | 'mix' | string;
  selectedDifficulty?: 'very_easy' | 'easy' | 'hard' | string;
  selectedSkin?: 'sky' | 'astro' | 'owl' | string;
  modeMastery?: Record<string, MathJumperModeMastery>;
  [key: string]: unknown;
};

export type MathJumperCloudProfile = {
  state_version: number;
  save_state: MathJumperSaveState;
  saved_at: string;
  replayed?: boolean;
};

export const mathJumperProfileQueryKey = (studentCode: string) => [
  'math-jumper-profile',
  studentCode.trim(),
];

type UntypedRpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;

export const mathJumperProfileService = {
  async getState(studentCode: string): Promise<MathJumperCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('get_math_jumper_profile', {
      p_student_code: studentCode.trim(),
    });
    if (error) throw error;
    return data as MathJumperCloudProfile;
  },

  async saveState(params: {
    studentCode: string;
    expectedVersion: number;
    idempotencyKey: string;
    state: MathJumperSaveState;
  }): Promise<MathJumperCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('save_math_jumper_profile', {
      p_student_code: params.studentCode.trim(),
      p_expected_version: params.expectedVersion,
      p_idempotency_key: params.idempotencyKey,
      p_state: params.state as unknown as Json,
    });
    if (error) throw error;
    return data as MathJumperCloudProfile;
  },
};
