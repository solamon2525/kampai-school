import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export type RoadBlitzTopicMastery = {
  correct: number;
  wrong: number;
};

export type RoadBlitzSaveState = {
  schema_version: number;
  bestScore: number;
  runs: number;
  wins: number;
  totalCorrect: number;
  totalAnswered: number;
  selectedGrade?: 'p12' | 'p34' | 'p56' | string;
  selectedSkin?: 'red' | 'cyan' | 'gold' | string;
  topicMastery?: Record<string, RoadBlitzTopicMastery>;
  [key: string]: unknown;
};

export type RoadBlitzCloudProfile = {
  state_version: number;
  save_state: RoadBlitzSaveState;
  saved_at: string;
  replayed?: boolean;
};

export const roadBlitzProfileQueryKey = (studentCode: string) => [
  'road-blitz-profile',
  studentCode.trim(),
];

type UntypedRpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;

export const roadBlitzProfileService = {
  async getState(studentCode: string): Promise<RoadBlitzCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('get_road_blitz_profile', {
      p_student_code: studentCode.trim(),
    });
    if (error) throw error;
    return data as RoadBlitzCloudProfile;
  },

  async saveState(params: {
    studentCode: string;
    expectedVersion: number;
    idempotencyKey: string;
    state: RoadBlitzSaveState;
  }): Promise<RoadBlitzCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('save_road_blitz_profile', {
      p_student_code: params.studentCode.trim(),
      p_expected_version: params.expectedVersion,
      p_idempotency_key: params.idempotencyKey,
      p_state: params.state as unknown as Json,
    });
    if (error) throw error;
    return data as RoadBlitzCloudProfile;
  },
};
