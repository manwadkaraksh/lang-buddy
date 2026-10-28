// What the admin page shows about each learner, worked out from counts and progress rows. Numbers and dates only: no chat text,
// words, notes, answers or recordings ever reach this code.

export type StatsRow = {
  user_id: string;
  display_name: string | null;
  level: string | null;
  created_at: string;
  words_saved: number;
  quiz_answers: number;
  quiz_correct: number;
  chat_messages: number;
  speaking_attempts: number;
  last_active: string | null;
};

export type ProgressRow = {
  user_id: string;
  lesson_id: string;
  status: "started" | "completed";
  last_step_id: string | null;
  best_score: number | null;
  started_at: string;
  completed_at: string | null;
  updated_at: string;
};

export type LearnerRow = {
  id: string;
  email: string;
  name: string;
  level: string;
  joinedAt: string;
  lastActive: string;
  lessonsStarted: number;
  lessonsCompleted: number;
  /** The furthest lesson in course order that the learner has opened, or null if none. */
  furthestLessonId: string | null;
  /** The lesson they are partway through, most recently touched, or null. */
  inProgressLessonId: string | null;
  wordsSaved: number;
  quizAnswers: number;
  /** Whole percent, or null before the first quiz answer. */
  quizAccuracy: number | null;
  chatMessages: number;
  speakingAttempts: number;
};

/** A learner counts as quiet after this many days without any activity. */
export const QUIET_AFTER_DAYS = 7;

export const MS_PER_DAY = 86_400_000;

export function daysSince(iso: string, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / MS_PER_DAY));
}

/** The furthest lesson in course order that has any progress. */
export function furthestLesson(rows: ProgressRow[], order: string[]): string | null {
  let best = -1;
  for (const row of rows) best = Math.max(best, order.indexOf(row.lesson_id));
  return best >= 0 ? order[best] : null;
}

/** The unfinished lesson that was touched last. */
export function inProgressLesson(rows: ProgressRow[]): string | null {
  const open = rows.filter((row) => row.status === "started").sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return open[0]?.lesson_id ?? null;
}

export function buildLearnerRows(
  stats: StatsRow[],
  progress: ProgressRow[],
  emails: Map<string, string>,
  order: string[],
): LearnerRow[] {
  const byUser = new Map<string, ProgressRow[]>();
  for (const row of progress) byUser.set(row.user_id, [...(byUser.get(row.user_id) ?? []), row]);

  return stats
    .map((row): LearnerRow => {
      const mine = byUser.get(row.user_id) ?? [];
      const answers = Number(row.quiz_answers);
      return {
        id: row.user_id,
        email: emails.get(row.user_id) ?? "",
        name: row.display_name ?? "",
        level: row.level ?? "",
        joinedAt: row.created_at,
        lastActive: row.last_active ?? row.created_at,
        lessonsStarted: mine.length,
        lessonsCompleted: mine.filter((entry) => entry.status === "completed").length,
        furthestLessonId: furthestLesson(mine, order),
        inProgressLessonId: inProgressLesson(mine),
        wordsSaved: Number(row.words_saved),
        quizAnswers: answers,
        quizAccuracy: answers > 0 ? Math.round((Number(row.quiz_correct) / answers) * 100) : null,
        chatMessages: Number(row.chat_messages),
        speakingAttempts: Number(row.speaking_attempts),
      };
    })
    .sort((a, b) => b.lastActive.localeCompare(a.lastActive));
}

export type ActivityState = "new" | "active" | "quiet";

/** A learner who has done nothing yet is "new", one who was active within a week is "active", the rest are "quiet". */
export function activityState(
  row: Pick<LearnerRow, "lessonsStarted" | "quizAnswers" | "chatMessages" | "lastActive">,
  now: Date,
): ActivityState {
  if (row.lessonsStarted === 0 && row.quizAnswers === 0 && row.chatMessages === 0) return "new";
  return daysSince(row.lastActive, now) >= QUIET_AFTER_DAYS ? "quiet" : "active";
}
