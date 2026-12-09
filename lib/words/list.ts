import { lessonTagText, levelKeyOf, moduleChipLabel, moduleKeyOf, type CourseIndex } from "@/lib/content/course-index";
import { isLevelId, levelCode } from "@/lib/content/levels";
import { lessonChipLabel } from "@/lib/notes/browse";
import type { SavedWord } from "@/lib/words/snapshot";
import { foldUmlauts } from "@/lib/words/umlaut-spellings";

type Source = SavedWord["source"];

export type ArticleFilter = "all" | "der" | "die" | "das";
export type SavedPeriod = "any" | "week" | "month";
export type SortMode = "newest" | "oldest" | "az" | "needs-practice";

export type WordFilters = {
  /** "all", or a word type in lowercase as stored ("noun", "verb"). One at a time. */
  type: string;
  /** Only used while the type is "noun". */
  article: ArticleFilter;
  /** Empty means every source. */
  sources: Source[];
  saved: SavedPeriod;
  /** "all" or a level id ("a2"): only words saved from a lesson of that level. */
  level: string;
  /** "all" or a module id ("a2-m1"): only words saved from a lesson of that module. */
  module: string;
  /** "all" or a lesson id ("a1-12"): only words saved from that lesson. */
  lesson: string;
};

export const NO_FILTERS: WordFilters = { type: "all", article: "all", sources: [], saved: "any", level: "all", module: "all", lesson: "all" };

/** "A1 · Lesson 12 · Module 2" for a word saved from a lesson, or null for any other word. */
export const wordLessonTag = (word: Pick<SavedWord, "lessonKey" | "lessonNumber" | "moduleNumber">): string | null => lessonTagText(word);

/** How many words know their lesson: the Module and Lesson filters only appear when this is above zero. */
export const countLessonWords = (words: SavedWord[]) => words.filter((word) => word.lessonKey).length;

/** Shown on cards, in chips and in the Source filter, in this order. */
export const SOURCE_LABELS: Record<Source, string> = {
  dictionary: "Dictionary",
  translator: "Translate",
  chat: "Chat",
  lesson: "Lessons",
};

/** Where a word came from, as short as it can be: "Lesson 12" for a lesson word, otherwise the source's name. */
export function wordSourceLabel(word: Pick<SavedWord, "source" | "lessonNumber">): string {
  return word.source === "lesson" && word.lessonNumber ? `Lesson ${word.lessonNumber}` : SOURCE_LABELS[word.source];
}

export const SAVED_LABELS: Record<Exclude<SavedPeriod, "any">, string> = {
  week: "This week",
  month: "This month",
};

const DAY = 24 * 60 * 60 * 1000;
const PERIOD_DAYS: Record<Exclude<SavedPeriod, "any">, number> = { week: 7, month: 30 };

const TYPE_LABELS: Record<string, string> = {
  noun: "Nouns",
  verb: "Verbs",
  adjective: "Adjectives",
  adverb: "Adverbs",
  pronoun: "Pronouns",
  conjunction: "Conjunctions",
};
const TYPE_ORDER = Object.keys(TYPE_LABELS);

/** The word type as a lowercase key, so "Noun" and "noun" are one type. */
export const typeKey = (word: SavedWord) => word.partOfSpeech.trim().toLowerCase();

/** The plural name of a type for filters ("noun" becomes "Nouns"); a new type works without a code change. */
export function typeLabel(key: string): string {
  return TYPE_LABELS[key] ?? `${key.charAt(0).toUpperCase()}${key.slice(1)}s`;
}

/** The types the learner has words of, with counts: the known ones in a fixed order, then any others A to Z. */
export function wordTypes(words: SavedWord[]): { key: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const word of words) counts.set(typeKey(word), (counts.get(typeKey(word)) ?? 0) + 1);
  const rank = (key: string) => (TYPE_ORDER.includes(key) ? TYPE_ORDER.indexOf(key) : TYPE_ORDER.length);
  return [...counts.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => rank(a.key) - rank(b.key) || a.key.localeCompare(b.key));
}

/** How many words each source has. Every source is present, so the filter always lists all four. */
export function countBySource(words: SavedWord[]): Record<Source, number> {
  const counts: Record<Source, number> = { dictionary: 0, translator: 0, chat: 0, lesson: 0 };
  for (const word of words) counts[word.source] += 1;
  return counts;
}

export type AppliedFilter = { key: string; label: string };

/** One entry per active filter, for the removable chips. The article is shown by its own control, not a chip. */
export function appliedFilters(filters: WordFilters, course: CourseIndex = []): AppliedFilter[] {
  const applied: AppliedFilter[] = [];
  if (filters.type !== "all") applied.push({ key: "type", label: typeLabel(filters.type) });
  if (filters.level !== "all" && isLevelId(filters.level)) applied.push({ key: "level", label: levelCode(filters.level) });
  if (filters.module !== "all") {
    const entry = course.find((module) => module.id === filters.module);
    applied.push({ key: "module", label: entry ? moduleChipLabel(entry) : "One module" });
  }
  if (filters.lesson !== "all") applied.push({ key: "lesson", label: lessonChipLabel(filters.lesson, course) });
  for (const source of Object.keys(SOURCE_LABELS) as Source[]) {
    if (filters.sources.includes(source)) applied.push({ key: `source:${source}`, label: SOURCE_LABELS[source] });
  }
  if (filters.saved !== "any") applied.push({ key: "saved", label: SAVED_LABELS[filters.saved] });
  return applied;
}

/** Changing the type clears the article, which only makes sense for nouns. */
export function withType(filters: WordFilters, type: string): WordFilters {
  return { ...filters, type, article: type === "noun" ? filters.article : "all" };
}

/** Removes the filter a chip stands for. Removing the type also resets the article. */
export function withoutFilter(filters: WordFilters, key: string): WordFilters {
  if (key === "type") return withType(filters, "all");
  if (key === "saved") return { ...filters, saved: "any" };
  if (key === "level") return { ...filters, level: "all", module: "all", lesson: "all" };
  if (key === "module") return { ...filters, module: "all", lesson: "all" };
  if (key === "lesson") return { ...filters, lesson: "all" };
  if (key.startsWith("source:")) return { ...filters, sources: filters.sources.filter((s) => `source:${s}` !== key) };
  return filters;
}

/** Lowercase, no accents, ß as "ss", so "Strasse" finds Straße and "buchern" finds Büchern. */
export function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim();
}

/**
 * Like normalizeForSearch, but ä ö ü ß are written ae oe ue ss first, so a learner without an umlaut key finds Bücher by typing Buecher.
 * Other accents are still dropped.
 */
export function foldForSearch(text: string): string {
  return foldUmlauts(text)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim();
}

/** A word matches when the query matches either way of reading it: accents dropped ("bucher"), or umlauts as ae/oe/ue/ss ("buecher"). */
export function searchWords(words: SavedWord[], query: string): SavedWord[] {
  const needles = [...new Set([normalizeForSearch(query), foldForSearch(query)])].filter(Boolean);
  if (needles.length === 0) return words;
  return words.filter((word) =>
    [word.german, word.lemma, word.plural ?? "", word.english].some((field) => {
      const readings = [normalizeForSearch(field), foldForSearch(field)];
      return needles.some((needle) => readings.some((reading) => reading.includes(needle)));
    }),
  );
}

/** `now` is a parameter so "this week" can be tested. */
export function filterWords(words: SavedWord[], filters: WordFilters, now = Date.now()): SavedWord[] {
  const since = filters.saved === "any" ? null : now - PERIOD_DAYS[filters.saved] * DAY;
  return words.filter((word) => {
    if (filters.type !== "all" && typeKey(word) !== filters.type) return false;
    if (filters.article !== "all" && word.article !== filters.article) return false;
    if (filters.sources.length > 0 && !filters.sources.includes(word.source)) return false;
    if (filters.level !== "all" && levelKeyOf(word) !== filters.level) return false;
    if (filters.module !== "all" && moduleKeyOf(word) !== filters.module) return false;
    if (filters.lesson !== "all" && word.lessonKey !== filters.lesson) return false;
    if (since !== null && Date.parse(word.createdAt) < since) return false;
    return true;
  });
}

/**
 * "newest" and "oldest": by the day saved.
 * "az": by base form, ignoring case and accents.
 * "needs-practice": most lapses first, then the card that has been due longest, then newest.
 * Before any quiz every card has no lapses and is due from the day it was saved, so this
 * starts with the words saved longest ago and never practiced.
 */
export function sortWords(words: SavedWord[], mode: SortMode): SavedWord[] {
  const byNewest = (a: SavedWord, b: SavedWord) => Date.parse(b.createdAt) - Date.parse(a.createdAt);
  if (mode === "newest") return [...words].sort(byNewest);
  if (mode === "oldest") return [...words].sort((a, b) => -byNewest(a, b));
  if (mode === "az") {
    return [...words].sort(
      (a, b) => normalizeForSearch(a.lemma).localeCompare(normalizeForSearch(b.lemma), "de") || byNewest(a, b),
    );
  }

  const due = (word: SavedWord) => Date.parse(word.review?.due ?? word.createdAt);
  return [...words].sort(
    (a, b) => (b.review?.lapses ?? 0) - (a.review?.lapses ?? 0) || due(a) - due(b) || byNewest(a, b),
  );
}

export function listWords(
  words: SavedWord[],
  query: string,
  filters: WordFilters,
  mode: SortMode,
  now = Date.now(),
): SavedWord[] {
  return sortWords(filterWords(searchWords(words, query), filters, now), mode);
}
