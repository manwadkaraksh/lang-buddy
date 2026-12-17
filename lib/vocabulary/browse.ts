import type { PARTS_OF_SPEECH } from "@/lib/ai/lookup-schema";
import { VOCABULARY_THEMES } from "@/lib/content/vocabulary-schema";
import { foldForSearch, normalizeForSearch } from "@/lib/words/list";

// Browsing the A1 word list (Practice → A1 word list): plain functions, shared by the page and its tests.

/** The levels that have a word list. */
export type VocabularyLevel = "a1" | "a2";
export const levelLabel = (level: VocabularyLevel) => level.toUpperCase();

export type A1Type = "noun" | "verb" | "adjective" | "other" | "phrase";
export type A1Theme = (typeof VOCABULARY_THEMES)[number];

/** One row of the list, as the browser gets it. The full entry stays on the server until a word is opened. */
export type A1Row = {
  id: string;
  /** As taught: "Bank", "sich anziehen", "Bis bald". */
  de: string;
  english: string;
  article: "der" | "die" | "das" | null;
  /** Nouns: the plural, so a search for Bücher finds Buch. */
  plural: string | null;
  type: A1Type;
  theme: A1Theme;
  /** "Lesson 14", or null for words only on the Goethe list. */
  lesson: string | null;
  /** Words: the base form, for the saved mark. */
  lemma: string | null;
  /** Phrases: when to use it, and one more example. */
  phrase: { use: string; german: string; english: string } | null;
};

export const TYPE_LABELS: Record<A1Type, string> = {
  noun: "Nouns",
  verb: "Verbs",
  adjective: "Adjectives",
  other: "Other words",
  phrase: "Phrases",
};

export const THEME_LABELS: Record<A1Theme, string> = {
  "people-family": "People & family",
  "food-drink": "Food & drink",
  home: "Home",
  "time-calendar": "Time & calendar",
  "numbers-money": "Numbers & money",
  "travel-transport": "Travel & transport",
  "city-places": "Places in town",
  "shopping-clothes": "Shopping & clothes",
  "work-study": "Work & study",
  "body-health": "Body & health",
  "free-time": "Free time",
  "weather-nature": "Weather & nature",
  communication: "Talking to people",
  "everyday-words": "Small everyday words",
};

export function typeOf(partOfSpeech: (typeof PARTS_OF_SPEECH)[number] | null): A1Type {
  if (partOfSpeech === null) return "phrase";
  return partOfSpeech === "noun" || partOfSpeech === "verb" || partOfSpeech === "adjective" ? partOfSpeech : "other";
}

/**
 * Where a word is filed, as in a printed German dictionary: capitals ignored, ä ö ü filed with a o u, ß as ss,
 * a reflexive verb under the verb (sich anziehen under A) and a phrase under its first word (", oder?" under O).
 * The article is never part of it.
 */
export function sortKey(de: string): string {
  return normalizeForSearch(de.replace(/^[^\p{L}]+/u, "").replace(/^sich\s+/i, ""));
}

/** The letter a word is filed under. */
export function letterOf(de: string): string {
  const first = sortKey(de).charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : "#";
}

export function sortRows(rows: A1Row[]): A1Row[] {
  return [...rows].sort((a, b) => sortKey(a.de).localeCompare(sortKey(b.de), "de") || a.de.localeCompare(b.de, "de"));
}

/** The letters that have words, in order. */
export function lettersOf(rows: A1Row[]): string[] {
  return [...new Set(rows.map((row) => letterOf(row.de)))].sort();
}

export type A1Browse = {
  letter: string;
  query: string;
  type: A1Type | null;
  theme: A1Theme | null;
  /** True to show only words not yet in the Collection. */
  isUnsavedOnly: boolean;
  /** True to show only items the learner does not know yet from the A1 quiz. */
  isUnknownOnly: boolean;
};

export const NO_A1_BROWSE: A1Browse = { letter: "A", query: "", type: null, theme: null, isUnsavedOnly: false, isUnknownOnly: false };

/** Search in German (the word, its base form or its plural) or English, the same way as the Collection: capitals and accents ignored, ae/oe/ue/ss for ä/ö/ü/ß. */
export function searchRows(rows: A1Row[], query: string): A1Row[] {
  const needles = [...new Set([normalizeForSearch(query), foldForSearch(query)])].filter(Boolean);
  if (needles.length === 0) return rows;
  return rows.filter((row) =>
    [row.de, row.lemma ?? "", row.plural ?? "", row.english].some((field) => {
      const readings = [normalizeForSearch(field), foldForSearch(field)];
      return needles.some((needle) => readings.some((reading) => reading.includes(needle)));
    }),
  );
}

/** The type, theme, saved and known filters, before the letter or the search. */
export function filterRows(
  rows: A1Row[],
  browse: A1Browse,
  isSaved: (row: A1Row) => boolean,
  isKnown: (row: A1Row) => boolean = () => false,
): A1Row[] {
  return rows.filter(
    (row) =>
      (!browse.type || row.type === browse.type) &&
      (!browse.theme || row.theme === browse.theme) &&
      (!browse.isUnsavedOnly || (row.type !== "phrase" && !isSaved(row))) &&
      (!browse.isUnknownOnly || !isKnown(row)),
  );
}

/** What the page shows: with a search, every letter; without one, the chosen letter. */
export function visibleRows(filtered: A1Row[], browse: A1Browse): A1Row[] {
  return browse.query.trim() ? searchRows(filtered, browse.query) : filtered.filter((row) => letterOf(row.de) === browse.letter);
}

export function appliedA1Filters(browse: A1Browse): { key: "type" | "theme" | "saved" | "known"; label: string }[] {
  const applied: { key: "type" | "theme" | "saved" | "known"; label: string }[] = [];
  if (browse.type) applied.push({ key: "type", label: TYPE_LABELS[browse.type] });
  if (browse.theme) applied.push({ key: "theme", label: THEME_LABELS[browse.theme] });
  if (browse.isUnsavedOnly) applied.push({ key: "saved", label: "Not saved yet" });
  if (browse.isUnknownOnly) applied.push({ key: "known", label: "Not known yet" });
  return applied;
}

export function withoutA1Filter(browse: A1Browse, key: string): A1Browse {
  if (key === "type") return { ...browse, type: null };
  if (key === "theme") return { ...browse, theme: null };
  if (key === "saved") return { ...browse, isUnsavedOnly: false };
  if (key === "known") return { ...browse, isUnknownOnly: false };
  return browse;
}

const isType = (value: string | undefined): value is A1Type => !!value && value in TYPE_LABELS;
const isTheme = (value: string | undefined): value is A1Theme => !!value && value in THEME_LABELS;

/** The choices from the address bar (?letter=B&q=&type=noun&theme=home&saved=no&known=no); anything unknown is ignored. */
export function parseA1Browse(params: Record<string, string | undefined>, letters: string[]): A1Browse {
  const letter = params.letter?.toUpperCase();
  return {
    letter: letter && letters.includes(letter) ? letter : (letters[0] ?? "A"),
    query: (params.q ?? "").slice(0, 80),
    type: isType(params.type) ? params.type : null,
    theme: isTheme(params.theme) ? params.theme : null,
    isUnsavedOnly: params.saved === "no",
    isUnknownOnly: params.known === "no",
  };
}

export function a1BrowseParams(browse: A1Browse): Record<string, string> {
  return {
    letter: browse.letter,
    ...(browse.query.trim() ? { q: browse.query } : {}),
    ...(browse.type ? { type: browse.type } : {}),
    ...(browse.theme ? { theme: browse.theme } : {}),
    ...(browse.isUnsavedOnly ? { saved: "no" } : {}),
    ...(browse.isUnknownOnly ? { known: "no" } : {}),
  };
}
