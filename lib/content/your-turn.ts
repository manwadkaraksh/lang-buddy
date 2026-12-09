/** Words in a draft, counted the way the exam does: anything between spaces is a word ("E-Mail" is one, "z. B." is two). */
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** The line under the writing box: "34 words · aim for 30 to 40", and a plain count when the task gives no target. */
export function wordTargetText(words: number, target?: { min: number; max: number }): string {
  const count = `${words} ${words === 1 ? "word" : "words"}`;
  return target ? `${count} · aim for ${target.min} to ${target.max}` : count;
}

/** "die Tafel" as its article and the rest, so the article can be shown as a pill; words without an article come back whole. */
export function splitArticle(word: string): { article: "der" | "die" | "das" | null; rest: string } {
  const match = /^(der|die|das) (.+)$/.exec(word.trim());
  return match ? { article: match[1] as "der" | "die" | "das", rest: match[2] } : { article: null, rest: word.trim() };
}
