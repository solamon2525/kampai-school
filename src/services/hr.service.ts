import { supabase } from '@/integrations/supabase/client';

export const leaveService = {
  getAll: () =>
    supabase
      .from('leave_requests')
      .select('*, staff:staff_id(id, name, photo_url)')
      .order('created_at', { ascending: false }),

  insert: (payload: Record<string, unknown>) =>
    supabase.from('leave_requests').insert(payload as never),

  update: (id: string, payload: Record<string, unknown>) =>
    supabase.from('leave_requests').update(payload as never).eq('id', id),

  delete: (id: string) =>
    supabase.from('leave_requests').delete().eq('id', id),
};

export const paAssessmentService = {
  getAll: () =>
    supabase
      .from('pa_assessments')
      .select('*, staff:staff_id(id, name, photo_url)')
      .order('academic_year', { ascending: false }),

  insert: (payload: Record<string, unknown>) =>
    supabase.from('pa_assessments').insert(payload as never),

  update: (id: string, payload: Record<string, unknown>) =>
    supabase.from('pa_assessments').update(payload as never).eq('id', id),

  delete: (id: string) =>
    supabase.from('pa_assessments').delete().eq('id', id),
};
