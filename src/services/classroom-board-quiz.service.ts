import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

export type ClassroomBoardQuizLeaderboardRow =
  Database['public']['Functions']['get_classroom_board_quiz_leaderboard']['Returns'][number];

type LogTableRow = Database['public']['Tables']['classroom_board_quiz_logs']['Row'];
type StudentTableRow = Database['public']['Tables']['students']['Row'];

export type ClassroomBoardQuizStudentSummary = Pick<
  StudentTableRow,
  'id' | 'name' | 'class' | 'photo_url' | 'class_number'
>;

export type ClassroomBoardQuizLogRow = Pick<
  LogTableRow,
  | 'id'
  | 'round_id'
  | 'student_id'
  | 'media_slug'
  | 'question_key'
  | 'chosen_label'
  | 'is_correct'
  | 'points_delta'
  | 'points_after'
  | 'created_at'
> & {
  students: ClassroomBoardQuizStudentSummary;
};

type RawLogQueryRow = Omit<ClassroomBoardQuizLogRow, 'students'> & {
  students: ClassroomBoardQuizStudentSummary | ClassroomBoardQuizStudentSummary[];
};

function normalizeMediaSlug(mediaSlug?: string | null): string | undefined {
  if (!mediaSlug || mediaSlug === 'all') return undefined;
  return mediaSlug;
}

export const classroomBoardQuizService = {
  async getLeaderboard(
    className: string,
    mediaSlug?: string | null,
  ): Promise<ClassroomBoardQuizLeaderboardRow[]> {
    const { data, error } = await supabase.rpc('get_classroom_board_quiz_leaderboard', {
      p_class: className,
      p_media_slug: normalizeMediaSlug(mediaSlug),
    });

    if (error) throw error;
    return data ?? [];
  },

  async getRecentLogs(
    className: string,
    mediaSlug?: string | null,
    limit = 50,
  ): Promise<ClassroomBoardQuizLogRow[]> {
    let query = supabase
      .from('classroom_board_quiz_logs')
      .select(
        'id, round_id, student_id, media_slug, question_key, chosen_label, is_correct, points_delta, points_after, created_at, students!inner(id, name, class, photo_url, class_number)',
      )
      .order('created_at', { ascending: false })
      .limit(limit);

    if (className && className !== 'all') {
      query = query.eq('students.class', className);
    }

    const normalizedSlug = normalizeMediaSlug(mediaSlug);
    if (normalizedSlug) {
      query = query.eq('media_slug', normalizedSlug);
    }

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as unknown as RawLogQueryRow[];
    return rows.map((row) => ({
      ...row,
      students: Array.isArray(row.students) ? row.students[0] : row.students,
    }));
  },

  async resetScores(className: string, mediaSlug?: string | null): Promise<number> {
    const { data, error } = await supabase.rpc('reset_classroom_board_quiz_scores', {
      p_class: className,
      p_media_slug: normalizeMediaSlug(mediaSlug),
    });

    if (error) throw error;
    return data ?? 0;
  },
};
