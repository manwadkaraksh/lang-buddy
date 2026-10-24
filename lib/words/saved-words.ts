import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllRows } from "@/lib/supabase/fetch-all";
import type { ReviewSnapshot, SavedWord } from "@/lib/words/snapshot";

// Data access for the learner's saved words. Maps snake_case rows to camelCase at this boundary.

type ReviewRow = {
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
};

export type SavedWordRow = {
  id: string;
  entry_id: string | null;
  german: string;
  lemma: string;
  article: SavedWord["article"];
  plural: string | null;
  part_of_speech: string;
  english: string;
  example: string | null;
  source: SavedWord["source"];
  lesson_key: string | null;
  lesson_number: string | null;
  module_number: number | null;
  created_at: string;
  reviews: ReviewRow | ReviewRow[] | null;
  dictionary_entries: { forms: string[] } | { forms: string[] }[] | null;
};

/** The columns (and the joined review card and spellings) one saved word needs. */
export const SAVED_WORD_SELECT =
  "id, entry_id, german, lemma, article, plural, part_of_speech, english, example, source, lesson_key, lesson_number, module_number, created_at, " +
  "reviews(due, stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses, state, last_review), " +
  "dictionary_entries(forms)";

/** A to-one join can arrive as an object or a one-item list; normalise it. */
function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function toReview(row: ReviewRow | null): ReviewSnapshot | null {
  if (!row) return null;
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

export function toSavedWord(row: SavedWordRow): SavedWord {
  return {
    id: row.id,
    entryId: row.entry_id,
    german: row.german,
    lemma: row.lemma,
    article: row.article,
    plural: row.plural,
    partOfSpeech: row.part_of_speech,
    english: row.english,
    example: row.example,
    source: row.source,
    lessonKey: row.lesson_key,
    lessonNumber: row.lesson_number,
    moduleNumber: row.module_number,
    createdAt: row.created_at,
    review: toReview(one(row.reviews)),
    forms: one(row.dictionary_entries)?.forms ?? [],
  };
}

/** All of the signed-in learner's saved words, newest first. RLS limits the query to their own rows. */
export async function getSavedWords(supabase: SupabaseClient): Promise<SavedWord[]> {
  // Read in pages: one query returns at most 1,000 rows. The id keeps the order stable between pages.
  const { data } = await fetchAllRows<SavedWordRow>((from, to) =>
    supabase.from("words").select(SAVED_WORD_SELECT).order("created_at", { ascending: false }).order("id").range(from, to).returns<SavedWordRow[]>(),
  );
  return data.map(toSavedWord);
}
