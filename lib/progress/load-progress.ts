import type { SupabaseClient } from "@supabase/supabase-js";
import type { NoteTopic } from "@/lib/notes/config";
import { currentStreak, daysThisWeek, localDate, weekStart } from "@/lib/progress/activity";
import { ACTIVITY_LOOKBACK_DAYS, QUIZ_WINDOW_DAYS } from "@/lib/progress/config";

const DAY = 24 * 60 * 60 * 1000;

/** The learner's activity: the days they were active (in their time zone) and what follows from them. */
export type Activity = {
  today: string;
  activeDays: string[];
  streak: number;
  daysThisWeek: number;
  hasHistory: boolean;
};

export type TopicAccuracy = { topic: NoteTopic; attempts: number; correct: number };

export type Progress = Activity & {
  answersThisWeek: number;
  wordsThisWeek: number;
  wordsTotal: number;
  /** Lessons completed since Monday. */
  lessonsThisWeek: number;
  /** Quiz answers per topic over the last 30 days. */
  accuracy: TopicAccuracy[];
};

/** Days with activity in the last 120, from the `activity_days` function. Throws an Error that names the problem. */
export async function loadActivity(supabase: SupabaseClient, timeZone: string, now: number = Date.now()): Promise<Activity> {
  const { data, error } = await supabase.rpc("activity_days", {
    tz: timeZone,
    since: new Date(now - ACTIVITY_LOOKBACK_DAYS * DAY).toISOString(),
  });
  if (error) throw new Error(`activity days failed: ${error.code} ${error.message}`);

  const today = localDate(timeZone, now);
  const activeDays = ((data ?? []) as { day: string }[]).map((row) => row.day);
  return {
    today,
    activeDays,
    streak: currentStreak(activeDays, today),
    daysThisWeek: daysThisWeek(activeDays, today),
    hasHistory: activeDays.length > 0,
  };
}

/** Everything the Progress screen shows. Throws an Error that names the problem. */
export async function loadProgress(supabase: SupabaseClient, timeZone: string, now: number = Date.now()): Promise<Progress> {
  const activity = await loadActivity(supabase, timeZone, now);
  const [counts, accuracy] = await Promise.all([
    supabase.rpc("progress_counts", { week_start: weekStart(activity.today), tz: timeZone }),
    supabase.rpc("quiz_accuracy_by_topic", { since: new Date(now - QUIZ_WINDOW_DAYS * DAY).toISOString() }),
  ]);
  if (counts.error) throw new Error(`progress counts failed: ${counts.error.code} ${counts.error.message}`);
  if (accuracy.error) throw new Error(`quiz accuracy failed: ${accuracy.error.code} ${accuracy.error.message}`);

  const row = ((counts.data ?? []) as { answers_this_week: number; words_this_week: number; words_total: number; lessons_this_week?: number }[])[0];
  return {
    ...activity,
    answersThisWeek: row?.answers_this_week ?? 0,
    wordsThisWeek: row?.words_this_week ?? 0,
    wordsTotal: row?.words_total ?? 0,
    // Zero until migration 0016 is applied: the old function does not return the column.
    lessonsThisWeek: row?.lessons_this_week ?? 0,
    accuracy: ((accuracy.data ?? []) as TopicAccuracy[]).map(({ topic, attempts, correct }) => ({ topic, attempts, correct })),
  };
}
