import type { SupabaseClient } from "@supabase/supabase-js";
import { countDueWords } from "@/lib/quiz/select-words";
import { logger } from "@/lib/logger";
import { getSavedWords } from "@/lib/words/saved-words";
import type { SavedWord } from "@/lib/words/snapshot";

// The few numbers about a learner's words that Today, Practice and Progress show, counted in the database
// (`word_counts()`, migration 0023) instead of reading every word. PRD 8.13.

export type WordCounts = {
  total: number;
  /** Words due for review now (never reviewed counts from the day it was saved). */
  due: number;
  nouns: number;
  nounsWithPlural: number;
};

/** The same four numbers worked out in code from the word list: the fallback, and the reference the SQL must agree with. */
export function countsFromWords(words: SavedWord[], now: number = Date.now()): WordCounts {
  return {
    total: words.length,
    due: countDueWords(words, now),
    nouns: words.filter((word) => word.article).length,
    nounsWithPlural: words.filter((word) => word.article && word.plural && word.plural.trim() !== "-").length,
  };
}

/**
 * The learner's word counts, from the database function. If the function is not there yet (the migration is not applied) or
 * fails, the pages still work: it reads the words the old way and counts them, and says so in the log.
 */
export async function getWordCounts(supabase: SupabaseClient): Promise<WordCounts> {
  const { data, error } = await supabase.rpc("word_counts").single<{ total: number; due: number; nouns: number; nouns_with_plural: number }>();
  if (!error && data) return { total: data.total, due: data.due, nouns: data.nouns, nounsWithPlural: data.nouns_with_plural };
  logger.warn("word counts function failed, counting in code", { code: error?.code });
  return countsFromWords(await getSavedWords(supabase));
}

/** What the "Recently saved" card shows of a word. */
export type RecentWord = { id: string; lemma: string; article: SavedWord["article"]; english: string };

type RecentRow = { id: string; lemma: string; article: SavedWord["article"]; english: string };

/** The newest saved words, newest first: a query with a limit, so it never reads the whole list. */
export async function getRecentWords(supabase: SupabaseClient, limit: number): Promise<RecentWord[]> {
  const { data, error } = await supabase
    .from("words")
    .select("id, lemma, article, english")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(limit)
    .returns<RecentRow[]>();
  if (error) {
    logger.error("recent words failed", { code: error.code });
    return [];
  }
  return data ?? [];
}
