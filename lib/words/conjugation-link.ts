import { MAX_WORD_CHARS } from "@/lib/words/config";
import { isSingleWord } from "@/lib/words/dictionary-search";

/**
 * "See full conjugation" opens the chat and asks the tutor about one verb. The link carries only the verb
 * (`/ask?conjugate=bleiben`); the message is built here, so a link can never make the chat send arbitrary text.
 */
export function conjugationHref(verb: string): string {
  return `/ask?conjugate=${encodeURIComponent(verb)}`;
}

/** The verb from a link, or null when it is missing or not a single word. */
export function parseConjugationVerb(value: string | string[] | undefined): string | null {
  const verb = (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  return verb.length > 0 && verb.length <= MAX_WORD_CHARS && isSingleWord(verb) ? verb : null;
}

/** The message sent to the tutor for a verb. */
export function conjugationMessage(verb: string): string {
  return `Show me the full conjugation of "${verb}".`;
}
