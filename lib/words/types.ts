import { RESTING_COPY } from "@/lib/ai/resting-copy";
/** One meaning of a word: what it means, when it is used, and an example sentence. */
export type WordSense = {
  meaning: string;
  /** A few words on the context, such as "in a place or for a time". */
  hint: string | null;
  german: string;
  english: string;
  /** The word as written in the German sentence, shown in bold. */
  focus: string | null;
};

/** One cell of the forms grid, such as Present: bleibt or Plural: Bücher. */
export type Inflection = { label: string; value: string };

/** A dictionary entry as the app uses it (camelCase; the database rows are snake_case). */
export type WordEntry = {
  id: string;
  lemma: string;
  article: "der" | "die" | "das" | null;
  plural: string | null;
  partOfSpeech: string;
  /** The short headline meaning, for example "to stay, to remain". */
  english: string;
  /** Other spellings of the word (used to find it, not shown). */
  forms: string[];
  /** The first example sentence; the word card shows this one. */
  example: string;
  /** A short grammar remark, such as which auxiliary the verb takes in the perfect. */
  note: string | null;
  /** Short labels such as irregular or separable. */
  tags: string[];
  /** Numbered meanings, most common first. Empty for entries cached before the richer shape. */
  senses: WordSense[];
  inflections: Inflection[];
};

export type LookupErrorKind = "unauthorized" | "invalid" | "rate_limited" | "resting" | "busy";

/**
 * What /api/words/lookup returns: one entry for a word in a sentence, or every entry
 * that shares the spelling for a dictionary search (no sentence).
 */
export type LookupResponse =
  | { entry: WordEntry }
  | { entries: WordEntry[] }
  | { notGerman: true }
  | { error: LookupErrorKind };

export const LOOKUP_ERROR_COPY: Record<LookupErrorKind, string> = {
  unauthorized: "Your session has ended. Please sign in again.",
  invalid: "We couldn't read that word. Try tapping it again.",
  rate_limited: "You've looked up a lot of new words this hour. Take a short break and try again.",
  resting: RESTING_COPY,
  busy: "We couldn't look that word up. Try again.",
};
