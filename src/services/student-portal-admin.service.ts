import { supabase } from '@/integrations/supabase/client';

export const gradeDataService = {
  getAll: () =>
    supabase.from('grade_data').select('*').order('order_position', { ascending: true }),
  insert: (payload: Record<string, unknown>) =>
    supabase.from('grade_data').insert(payload as never),
  update: (id: string, payload: Record<string, unknown>) =>
    supabase.from('grade_data').update(payload as never).eq('id', id),
  delete: (id: string) =>
    supabase.from('grade_data').delete().eq('id', id),
};

export const studentStatsService = {
  getAll: () =>
    supabase.from('student_stats').select('*').order('order_position', { ascending: true }),
  insert: (payload: Record<string, unknown>) =>
    supabase.from('student_stats').insert(payload as never),
  update: (id: string, payload: Record<string, unknown>) =>
    supabase.from('student_stats').update(payload as never).eq('id', id),
  delete: (id: string) =>
    supabase.from('student_stats').delete().eq('id', id),
};

export const studentShowcaseService = {
  deleteAchievement: (id: string) =>
    supabase.from('student_achievements').delete().eq('id', id),
  deleteActivity: (id: string) =>
    supabase.from('student_activities').delete().eq('id', id),
};
