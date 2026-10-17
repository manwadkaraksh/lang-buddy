/** A dictionary entry as the app uses it (camelCase; the database rows are snake_case). */
export type WordEntry = {
  id: string;
  lemma: string;
  article: "der" | "die" | "das" | null;
  plural: string | null;
  partOfSpeech: string;
  english: string;
  forms: string[];
  example: string;
  note: string | null;
};

export type LookupErrorKind = "unauthorized" | "invalid" | "rate_limited" | "busy";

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
  busy: "We couldn't look that word up. Try again.",
};
