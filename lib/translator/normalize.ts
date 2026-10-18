import type { TranslationResult } from "@/lib/ai/translate-schema";
import { MAX_HINT_CHARS, MAX_TRANSLATED_WORDS } from "@/lib/translator/config";
import type { TranslatedWordInfo } from "@/lib/translator/types";

/** What the server has after reading Claude's answer, before the words become dictionary entries. */
export type NormalizedTranslation =
  | { translation: string; words: TranslatedWordInfo[]; hint: string | null }
  | { wrongLanguage: true }
  | { unusable: true };

/**
 * Turns Claude's answer into what the server needs. An "ok" answer with no text is treated as unusable.
 * Words with no base form or meaning are dropped, a word listed twice is kept once, and only the first few stay.
 * A grammar hint that is empty or too long is dropped rather than cut.
 */
export function toTranslateResponse(result: TranslationResult): NormalizedTranslation {
  if (result.status === "wrong_language") return { wrongLanguage: true };

  const translation = result.translation.trim();
  if (result.status === "unusable" || !translation) return { unusable: true };

  const seen = new Set<string>();
  const words: TranslatedWordInfo[] = [];
  for (const word of result.words) {
    const lemma = word.lemma.trim();
    const meaning = word.meaning.trim();
    const key = `${lemma.toLowerCase()}|${word.partOfSpeech}`;
    if (!lemma || !meaning || seen.has(key)) continue;
    seen.add(key);
    words.push({
      lemma,
      article: word.article,
      plural: word.plural?.trim() || null,
      partOfSpeech: word.partOfSpeech,
      meaning,
    });
    if (words.length === MAX_TRANSLATED_WORDS) break;
  }

  const hint = result.hint?.trim() ?? "";
  return { translation, words, hint: hint && hint.length <= MAX_HINT_CHARS ? hint : null };
}
