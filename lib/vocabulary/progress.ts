import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllRows } from "@/lib/supabase/fetch-all";
import { isKnown, type A1Progress } from "@/lib/quiz/a1-select";
import { getA1Rows } from "@/lib/vocabulary/list";
import type { VocabularyLevel } from "@/lib/vocabulary/browse";
import type { ReviewSnapshot } from "@/lib/words/snapshot";

// The learner's progress on the A1 word list (a1_progress, migration 0030). snake_case stops here.

type ProgressRow = {
  item_id: string;
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review: string | null;
  correct_streak: number;
};

export const A1_PROGRESS_SELECT =
  "item_id, due, stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses, state, last_review, correct_streak";

/** Postgres "relation does not exist": migration 0030 has not been applied yet. */
const MISSING_TABLE = "42P01";

export type A1ProgressResult = { progress: Map<string, A1Progress>; isReady: true } | { isReady: false };

/** Every progress row of the signed-in learner (Row Level Security keeps it to their own), by item id. */
export async function loadA1Progress(supabase: SupabaseClient): Promise<A1ProgressResult> {
  const { data, error } = await fetchAllRows<ProgressRow>((from, to) =>
    supabase.from("a1_progress").select(A1_PROGRESS_SELECT).order("item_id").range(from, to),
  );
  if (error) {
    if (error.code === MISSING_TABLE || error.code === "PGRST205") return { isReady: false };
    throw new Error(`a1 progress failed: ${error.code}`);
  }
  return {
    isReady: true,
    progress: new Map(
      data.map((row) => [row.item_id, { itemId: row.item_id, due: row.due, state: row.state, reps: row.reps, correctStreak: row.correct_streak }]),
    ),
  };
}

/** How many list items the learner knows, or null before migration 0030 is applied (or if reading fails). */
export async function countKnownA1(supabase: SupabaseClient, level: VocabularyLevel = "a1"): Promise<number | null> {
  const loaded = await loadA1Progress(supabase).catch(() => ({ isReady: false as const }));
  if (!loaded.isReady) return null;
  // The progress table holds every level; ids are unique across them, so a level counts only its own words.
  const ids = new Set(getA1Rows(level).map((row) => row.id));
  return [...loaded.progress.values()].filter((row) => ids.has(row.itemId) && isKnown(row)).length;
}

/** One row as the FSRS card the grader takes. */
export function toReviewSnapshot(row: ProgressRow): ReviewSnapshot {
  return {
    due: row.due,
    stability: row.stability,
    difficulty: row.difficulty,
    elapsedDays: row.elapsed_days,
    scheduledDays: row.scheduled_days,
    learningSteps: row.learning_steps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state,
    lastReview: row.last_review,
  };
}

export type { ProgressRow as A1ProgressRow };
