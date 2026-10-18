import type { WordEntry } from "@/lib/words/types";

// A single word is letters, optionally joined by a hyphen or apostrophe (the same shape the tokenizer finds).
const SINGLE_WORD = /^[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*$/u;

/** True for one word like Zeitung or E-Mail; false for phrases, numbers and empty text. */
export function isSingleWord(text: string): boolean {
  return SINGLE_WORD.test(text.trim());
}

/** Entries that share a spelling, in a steady order: the one spelled exactly as typed first, then by word and part of speech. */
export function sortEntries(entries: WordEntry[], typed: string): WordEntry[] {
  const needle = typed.trim();
  const isExact = (entry: WordEntry) => (entry.lemma === needle ? 0 : 1);
  return [...entries].sort(
    (a, b) =>
      isExact(a) - isExact(b) ||
      a.lemma.localeCompare(b.lemma, "de") ||
      a.partOfSpeech.localeCompare(b.partOfSpeech),
  );
}
