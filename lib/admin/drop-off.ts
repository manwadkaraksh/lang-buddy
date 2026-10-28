import { QUIET_AFTER_DAYS, daysSince, type ProgressRow } from "@/lib/admin/learners";

// Where learners stop. For each lesson in course order: how many opened it, how many finished it, and where the rest stopped.

export type LessonDropOff = {
  lessonId: string;
  started: number;
  completed: number;
  /** Whole percent of those who opened the lesson and finished it, or null when nobody has opened it. */
  completionRate: number | null;
  /** Learners who opened it, did not finish it and have not been active for a week. */
  stalled: number;
  /** The step each unfinished learner is on, most common first. */
  stuckAt: { stepId: string; count: number }[];
};

export function buildDropOff(progress: ProgressRow[], order: string[], now: Date): LessonDropOff[] {
  const byLesson = new Map<string, ProgressRow[]>();
  for (const row of progress) byLesson.set(row.lesson_id, [...(byLesson.get(row.lesson_id) ?? []), row]);

  return order.map((lessonId): LessonDropOff => {
    const rows = byLesson.get(lessonId) ?? [];
    const open = rows.filter((row) => row.status === "started");
    const counts = new Map<string, number>();
    for (const row of open) {
      const step = row.last_step_id ?? "start";
      counts.set(step, (counts.get(step) ?? 0) + 1);
    }
    return {
      lessonId,
      started: rows.length,
      completed: rows.length - open.length,
      completionRate: rows.length > 0 ? Math.round(((rows.length - open.length) / rows.length) * 100) : null,
      stalled: open.filter((row) => daysSince(row.updated_at, now) >= QUIET_AFTER_DAYS).length,
      stuckAt: [...counts].map(([stepId, count]) => ({ stepId, count })).sort((a, b) => b.count - a.count),
    };
  });
}

/** The lessons where the most learners are stuck, so the biggest problems come first. Lessons with no one stuck are left out. */
export function biggestDropOffs<T extends { started: number; completed: number }>(rows: T[], limit = 5): T[] {
  return rows
    .filter((row) => row.started > row.completed)
    .sort((a, b) => b.started - b.completed - (a.started - a.completed))
    .slice(0, limit);
}

/** The lesson that most learners opened first (by the time they opened it), or null when nobody has opened a lesson. */
export function mostCommonFirstLesson(progress: ProgressRow[]): string | null {
  const first = new Map<string, ProgressRow>();
  for (const row of progress) {
    const current = first.get(row.user_id);
    if (!current || row.started_at < current.started_at) first.set(row.user_id, row);
  }
  const counts = new Map<string, number>();
  for (const row of first.values()) counts.set(row.lesson_id, (counts.get(row.lesson_id) ?? 0) + 1);
  let best: string | null = null;
  for (const [lessonId, count] of counts) if (!best || count > (counts.get(best) ?? 0)) best = lessonId;
  return best;
}
