import { RESTING_COPY } from "@/lib/ai/resting-copy";
import type { WordEntry } from "@/lib/words/types";

export type TranslateErrorKind = "unauthorized" | "invalid" | "rate_limited" | "resting" | "busy";

/** A word of the German sentence worth learning, as Claude described it and after cleaning. */
export type TranslatedWordInfo = {
  lemma: string;
  article: "der" | "die" | "das" | null;
  plural: string | null;
  partOfSpeech: string;
  meaning: string;
};

/** A word under "Words in this sentence": its shared dictionary entry (so it can be saved) and what it means here. */
export type TranslatedWord = { entry: WordEntry; meaning: string };

/** What /api/translate returns. */
export type TranslateResponse =
  | { translation: string; words: TranslatedWord[]; hint: string | null }
  | { wrongLanguage: true }
  | { unusable: true }
  | { error: TranslateErrorKind };

export const TRANSLATE_ERROR_COPY: Record<TranslateErrorKind, string> = {
  unauthorized: "Your session has ended. Please sign in again.",
  invalid: "We couldn't read that text. Check it is between 1 and 500 characters.",
  rate_limited: "You've translated a lot this hour. Take a short break and try again.",
  resting: RESTING_COPY,
  busy: "We couldn't translate that. Try again.",
};
