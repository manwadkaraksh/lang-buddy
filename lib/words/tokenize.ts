export type Token = { text: string; isWord: boolean };

// A word is letters (any language, so Straße and Büchern work), optionally joined by a hyphen or apostrophe.
const WORD = /[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu;

/** Splits text into words and everything between them (spaces, punctuation, digits). */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  for (const match of text.matchAll(WORD)) {
    const start = match.index ?? 0;
    if (start > last) tokens.push({ text: text.slice(last, start), isWord: false });
    tokens.push({ text: match[0], isWord: true });
    last = start + match[0].length;
  }
  if (last < text.length) tokens.push({ text: text.slice(last), isWord: false });
  return tokens;
}

/**
 * The sentence in `context` that contains `word`, trimmed to `max` characters,
 * so a lookup gets useful context. Falls back to the word itself.
 */
export function sentenceAround(context: string, word: string, max: number): string {
  const sentences = context.split(/(?<=[.!?])\s+|\n+/);
  const lower = word.toLowerCase();
  const found = sentences.find((s) => s.toLowerCase().includes(lower));
  return (found ?? word).trim().slice(0, max);
}
