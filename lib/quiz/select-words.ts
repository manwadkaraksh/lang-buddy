import type { SavedWord } from "@/lib/words/snapshot";

const time = (iso: string) => Date.parse(iso);

/** How many words are due for review now (a word never reviewed is due from the day it was saved). */
export function countDueWords(words: SavedWord[], now: number = Date.now()): number {
  return words.filter((word) => time(word.review?.due ?? word.createdAt) <= now).length;
}

/**
 * Picks the words for a quiz (PRD 8.8), plain code with no AI:
 * 1. words due in FSRS, the longest overdue first (a word never reviewed is due from the day it was saved),
 * 2. then words with the most wrong answers,
 * 3. then the most recently saved,
 * up to `count`. `wrongCounts` maps a word id to how many times it was answered wrong.
 * `now` is a parameter so it can be tested.
 */
export function selectQuizWords(
  words: SavedWord[],
  wrongCounts: ReadonlyMap<string, number>,
  count: number,
  now: number = Date.now(),
): SavedWord[] {
  const dueAt = (word: SavedWord) => time(word.review?.due ?? word.createdAt);
  const wrong = (word: SavedWord) => wrongCounts.get(word.id) ?? 0;
  const byNewest = (a: SavedWord, b: SavedWord) => time(b.createdAt) - time(a.createdAt);

  const due = words.filter((word) => dueAt(word) <= now).sort((a, b) => dueAt(a) - dueAt(b) || byNewest(a, b));
  const rest = words.filter((word) => dueAt(word) > now);
  const wronged = rest.filter((word) => wrong(word) > 0).sort((a, b) => wrong(b) - wrong(a) || byNewest(a, b));
  const others = rest.filter((word) => wrong(word) === 0).sort(byNewest);

  return [...due, ...wronged, ...others].slice(0, count);
}
