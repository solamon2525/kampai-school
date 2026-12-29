import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export type ShiningMathSoulSaveState = {
  schema_version: number;
  bestScore: number;
  runs: number;
  wins: number;
  totalSolved: number;
  totalBossKills: number;
  shards: number;
  colosseumRank: number;
  advanceUnlocked: boolean;
  clearedDungeons: string[];
  unlockedClasses: string[];
  unlockedPalettes: string[];
  unlockedSouls: string[];
  ores: Record<string, number>;
  monsterCards: Record<string, number>;
  equipmentBag: Array<Record<string, unknown>>;
  equippedGear: Record<string, Record<string, unknown> | null>;
  claimedCardCompletion: boolean;
  [key: string]: unknown;
};

export type ShiningMathSoulCloudProfile = {
  state_version: number;
  save_state: ShiningMathSoulSaveState;
  saved_at: string;
  replayed?: boolean;
};

export const shiningMathSoulProfileQueryKey = (studentCode: string) => [
  'shining-math-soul-profile',
  studentCode.trim(),
];

type UntypedRpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;

export const shiningMathSoulProfileService = {
  async getState(studentCode: string): Promise<ShiningMathSoulCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('get_shining_math_soul_profile', {
      p_student_code: studentCode.trim(),
    });
    if (error) throw error;
    return data as ShiningMathSoulCloudProfile;
  },

  async saveState(params: {
    studentCode: string;
    expectedVersion: number;
    idempotencyKey: string;
    state: ShiningMathSoulSaveState;
  }): Promise<ShiningMathSoulCloudProfile> {
    const rpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc;
    const { data, error } = await rpc('save_shining_math_soul_profile', {
      p_student_code: params.studentCode.trim(),
      p_expected_version: params.expectedVersion,
      p_idempotency_key: params.idempotencyKey,
      p_state: params.state as unknown as Json,
    });
    if (error) throw error;
    return data as ShiningMathSoulCloudProfile;
  },
};
