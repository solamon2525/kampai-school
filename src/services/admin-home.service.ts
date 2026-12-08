import { supabase } from '@/integrations/supabase/client';

export interface AdminHomeStats {
  news: number;
  gallery: number;
  events: number;
  administrators: number;
  staff: number;
  admissions: number;
}

export interface BucketUsage {
  bucket_id: string;
  file_count: number;
  total_bytes: number;
}

export const adminHomeService = {
  async getStats(): Promise<AdminHomeStats> {
    const [newsRes, galleryRes, eventsRes, adminsRes, staffRes, admissionsRes] = await Promise.all([
      supabase.from('news').select('id', { count: 'exact', head: true }),
      supabase.from('gallery_albums' as never).select('id', { count: 'exact', head: true }),
      supabase.from('events').select('id', { count: 'exact', head: true }),
      supabase.from('administrators').select('id', { count: 'exact', head: true }),
      supabase.from('staff').select('id', { count: 'exact', head: true }),
      supabase.from('admissions').select('id', { count: 'exact', head: true }),
    ]);

    return {
      news: newsRes.count || 0,
      gallery: galleryRes.count || 0,
      events: eventsRes.count || 0,
      administrators: adminsRes.count || 0,
      staff: staffRes.count || 0,
      admissions: admissionsRes.count || 0,
    };
  },

  async getStorageUsage(): Promise<{ bucketUsage: BucketUsage[]; dbSize: number }> {
    const [storageRes, dbRes] = await Promise.all([
      supabase.rpc('get_storage_usage'),
      supabase.rpc('get_db_size'),
    ]);
    return {
      bucketUsage: (storageRes.data as BucketUsage[] | null) ?? [],
      dbSize: dbRes.data ? Number(dbRes.data) : 0,
    };
  },
};
