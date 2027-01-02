import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export type SkyboundTopicMasteryEntry = {
  correct: number;
  wrong: number;
  total: number;
};

export type SkyboundSaveState = {
  schema_version: number;
  bestScore: number;
  runs: number;
  wins: number;
  totalCorrect: number;
  totalAnswered: number;
  selectedSubject?: string;
  selectedGrade?: string;
  topicMastery?: Record<string, SkyboundTopicMasteryEntry>;
  runSave?: Record<string, unknown> | null;
  [key: string]: unknown;
};

export type SkyboundCloudProfile = {
  state_version: number;
  save_state: SkyboundSaveState;
  saved_at: string;
  replayed?: boolean;
};

export const skyboundProfileQueryKey = (studentCode: string) => [
  'skybound-profile',
  studentCode.trim(),
];

type UntypedRpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;

export const skyboundProfileService = {
  async getState(studentCode: string): Promise<SkyboundCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('get_skybound_profile', {
      p_student_code: studentCode.trim(),
    });
    if (error) throw error;
    return data as SkyboundCloudProfile;
  },

  async saveState(params: {
    studentCode: string;
    expectedVersion: number;
    idempotencyKey: string;
    state: SkyboundSaveState;
  }): Promise<SkyboundCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('save_skybound_profile', {
      p_student_code: params.studentCode.trim(),
      p_expected_version: params.expectedVersion,
      p_idempotency_key: params.idempotencyKey,
      p_state: params.state as unknown as Json,
    });
    if (error) throw error;
    return data as SkyboundCloudProfile;
  },
};
