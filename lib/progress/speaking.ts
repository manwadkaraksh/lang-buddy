import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, localDate, weekStart } from "@/lib/progress/activity";
import { fetchAllRows } from "@/lib/supabase/fetch-all";

// The "Speaking" card on Progress: the learner's average pronunciation score by week (PRD 8.12). Only the scores are kept, and
// only the learner's own rows are read.

/** Weeks of history shown. */
export const SPEAKING_WEEKS = 8;
/** The chart appears once there are this many tries; before that one lucky try would look like a trend. */
export const MIN_TRIES_FOR_CHART = 3;

export type SpeakingRow = { created_at: string; pron_score: number; accuracy: number; reference_text: string };

export type SpeakingWeek = { start: string; tries: number; average: number };

export type SpeakingSummary = {
  /** All tries in the weeks loaded. */
  total: number;
  /** Weeks that had tries, oldest first. */
  weeks: SpeakingWeek[];
  sentence: string;
};

/** The score a try counts as: the overall score, or the accuracy for a single word, where fluency means nothing. */
export function triesScore(row: Pick<SpeakingRow, "pron_score" | "accuracy" | "reference_text">): number {
  return row.reference_text.trim().split(/\s+/).length <= 1 ? row.accuracy : row.pron_score;
}

export function summariseSpeaking(rows: SpeakingRow[], timeZone: string, today: string): SpeakingSummary {
  const buckets = new Map<string, number[]>();
  for (const row of rows) {
    const week = weekStart(localDate(timeZone, new Date(row.created_at).getTime()));
    buckets.set(week, [...(buckets.get(week) ?? []), triesScore(row)]);
  }
  const weeks = [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([start, scores]): SpeakingWeek => ({ start, tries: scores.length, average: Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) }));

  const thisWeek = weeks.find((week) => week.start === weekStart(today));
  const earlier = weeks.filter((week) => week.start < weekStart(today)).at(-1);
  const total = rows.length;
  let sentence: string;
  if (total < MIN_TRIES_FOR_CHART) {
    sentence = "Say a few sentences in Practice and your average will show up here.";
  } else if (!thisWeek) {
    sentence = "You have not said anything this week yet. A sentence or two keeps it going.";
  } else if (!earlier) {
    sentence = `This week: ${thisWeek.tries} ${thisWeek.tries === 1 ? "try" : "tries"}, average ${thisWeek.average}.`;
  } else {
    const change = thisWeek.average - earlier.average;
    const against = change > 2 ? `up from ${earlier.average}` : change < -2 ? `down from ${earlier.average}, which is normal: every try helps` : `about the same as before (${earlier.average})`;
    sentence = `This week: ${thisWeek.tries} ${thisWeek.tries === 1 ? "try" : "tries"}, average ${thisWeek.average}, ${against}.`;
  }
  return { total, weeks, sentence };
}

/** The learner's scored tries from the last weeks, as rows. Throws on a database error. */
export async function loadSpeakingRows(supabase: SupabaseClient, today: string): Promise<SpeakingRow[]> {
  const since = addDays(weekStart(today), -(SPEAKING_WEEKS - 1) * 7);
  // A day of margin before the first Monday covers a time zone ahead of UTC.
  const { data, error } = await fetchAllRows<SpeakingRow>((from, to) =>
    supabase
      .from("speaking_attempts")
      .select("created_at, pron_score, accuracy, reference_text")
      .gte("created_at", `${addDays(since, -1)}T00:00:00Z`)
      .order("created_at")
      .order("id")
      .range(from, to),
  );
  if (error) throw new Error(`speaking history failed: ${error.code} ${error.message}`);
  return data.map((row) => ({ ...row, pron_score: Number(row.pron_score), accuracy: Number(row.accuracy) }));
}
