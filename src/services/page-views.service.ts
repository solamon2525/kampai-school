import { supabase } from '@/integrations/supabase/client';

export interface VisitorStats {
  today: number;
  yesterday: number;
  thisWeek: number;
  thisMonth: number;
  thisYear: number;
  total: number;
}

export const pageViewsService = {
  async track(payload: {
    page_path: string;
    session_id: string;
    referrer: string | null;
    user_agent: string | null;
  }): Promise<void> {
    const { error } = await supabase.from('page_views').insert(payload as never);
    if (error) console.debug('page_views insert skipped:', error.message);
  },

  async getStats(): Promise<VisitorStats> {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toISOString();
    const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7).toISOString();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const yearStart = new Date(now.getFullYear(), 0, 1).toISOString();

    const queries = await Promise.all([
      supabase.from('page_views').select('*', { count: 'exact', head: true }).gte('visited_at', today),
      supabase.from('page_views').select('*', { count: 'exact', head: true }).gte('visited_at', yesterday).lt('visited_at', today),
      supabase.from('page_views').select('*', { count: 'exact', head: true }).gte('visited_at', weekAgo),
      supabase.from('page_views').select('*', { count: 'exact', head: true }).gte('visited_at', monthStart),
      supabase.from('page_views').select('*', { count: 'exact', head: true }).gte('visited_at', yearStart),
      supabase.from('page_views').select('*', { count: 'exact', head: true }),
    ]);

    return {
      today: queries[0].count ?? 0,
      yesterday: queries[1].count ?? 0,
      thisWeek: queries[2].count ?? 0,
      thisMonth: queries[3].count ?? 0,
      thisYear: queries[4].count ?? 0,
      total: queries[5].count ?? 0,
    };
  },
};
