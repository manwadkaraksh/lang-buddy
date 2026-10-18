import type { TranslatedWord, TranslatedWordInfo } from "@/lib/translator/types";
import type { WordEntry } from "@/lib/words/types";

export type TranslatedWordDeps = {
  /** An entry already in the shared dictionary for this base form and part of speech, if any. */
  findExisting: (lemma: string, partOfSpeech: string) => Promise<WordEntry | null>;
  /** Adds a new entry to the shared dictionary. `example` is the German sentence the word came from. */
  create: (word: TranslatedWordInfo, example: string) => Promise<WordEntry>;
};

/**
 * Turns the words Claude picked into shared dictionary entries, so each can be saved to the Collection like any
 * other word. An entry that already exists is reused and left as it is (a richer one from a Dictionary search is
 * never overwritten). A word that cannot be stored is left out; the translation does not depend on it.
 */
export async function resolveTranslatedWords(
  words: TranslatedWordInfo[],
  germanSentence: string,
  deps: TranslatedWordDeps,
  onError: (error: unknown) => void = () => undefined,
): Promise<TranslatedWord[]> {
  const resolved = await Promise.all(
    words.map(async (word): Promise<TranslatedWord | null> => {
      try {
        const entry = (await deps.findExisting(word.lemma, word.partOfSpeech)) ?? (await deps.create(word, germanSentence));
        return { entry, meaning: word.meaning };
      } catch (error) {
        onError(error);
        return null;
      }
    }),
  );
  return resolved.filter((word): word is TranslatedWord => word !== null);
}
