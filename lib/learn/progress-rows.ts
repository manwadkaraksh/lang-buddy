import type { SupabaseClient } from "@supabase/supabase-js";
import type { LessonProgress } from "@/lib/content/course-progress";
import { logger } from "@/lib/logger";

export type ProgressRow = {
  lesson_id: string;
  status: "started" | "completed";
  last_step_id: string | null;
  score: number | null;
  best_score: number | null;
  updated_at: string | null;
};

export const PROGRESS_COLUMNS = "lesson_id, status, last_step_id, score, best_score, updated_at";

export function toLessonProgress(row: ProgressRow): LessonProgress {
  return {
    lessonId: row.lesson_id,
    status: row.status,
    lastStepId: row.last_step_id,
    score: row.score,
    bestScore: row.best_score,
    updatedAt: row.updated_at,
  };
}

/**
 * All of the learner's lesson progress rows in one query (at most 70). If the table is not there yet (the migration has
 * not been applied) or the query fails, the course simply shows no progress instead of breaking the page.
 */
export async function getLessonProgress(supabase: SupabaseClient): Promise<LessonProgress[]> {
  const { data, error } = await supabase.from("lesson_progress").select(PROGRESS_COLUMNS);
  if (error) {
    logger.error("lesson progress failed", { code: error.code });
    return [];
  }
  return ((data ?? []) as ProgressRow[]).map(toLessonProgress);
}
