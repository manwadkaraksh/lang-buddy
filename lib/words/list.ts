import type { SavedWord } from "@/lib/words/snapshot";

export type SourceFilter = "all" | SavedWord["source"];
export type ArticleFilter = "all" | "der" | "die" | "das" | "none";
export type SortMode = "newest" | "needs-practice";

export type WordFilters = { source: SourceFilter; article: ArticleFilter };

export const SOURCE_LABELS: Record<SavedWord["source"], string> = {
  chat: "Chat",
  lesson: "Lesson",
  dictionary: "Dictionary",
  translator: "Translator",
};

/** Lowercase, no accents, ß as "ss", so "Strasse" finds Straße and "buchern" finds Büchern. */
export function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim();
}

export function searchWords(words: SavedWord[], query: string): SavedWord[] {
  const needle = normalizeForSearch(query);
  if (!needle) return words;
  return words.filter((word) =>
    [word.german, word.lemma, word.plural ?? "", word.english].some((field) => normalizeForSearch(field).includes(needle)),
  );
}

export function filterWords(words: SavedWord[], filters: WordFilters): SavedWord[] {
  return words.filter((word) => {
    if (filters.source !== "all" && word.source !== filters.source) return false;
    if (filters.article === "none") return word.article === null;
    if (filters.article !== "all") return word.article === filters.article;
    return true;
  });
}

/**
 * "newest": most recently saved first.
 * "needs-practice": most lapses first, then the card that has been due longest, then newest.
 * Before any quiz every card has no lapses and is due from the day it was saved, so this
 * starts with the words saved longest ago and never practised.
 */
export function sortWords(words: SavedWord[], mode: SortMode): SavedWord[] {
  const byNewest = (a: SavedWord, b: SavedWord) => Date.parse(b.createdAt) - Date.parse(a.createdAt);
  if (mode === "newest") return [...words].sort(byNewest);

  const due = (word: SavedWord) => Date.parse(word.review?.due ?? word.createdAt);
  return [...words].sort(
    (a, b) => (b.review?.lapses ?? 0) - (a.review?.lapses ?? 0) || due(a) - due(b) || byNewest(a, b),
  );
}

export function listWords(words: SavedWord[], query: string, filters: WordFilters, mode: SortMode): SavedWord[] {
  return sortWords(filterWords(searchWords(words, query), filters), mode);
}
