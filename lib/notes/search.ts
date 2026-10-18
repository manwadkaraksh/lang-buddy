/**
 * Words too common to search on. Without this, "how do I say the" would match every note.
 * du, Sie, wo, ei and ie are deliberately not here: they are what a question about them is about.
 */
const STOP_WORDS = new Set([
  "the", "and", "for", "are", "but", "not", "you", "can", "how", "why", "what", "when", "where", "who",
  "this", "that", "with", "from", "have", "has", "was", "does", "did", "use", "say", "mean", "means",
  "do", "is", "it", "in", "on", "to", "of", "or", "an", "at", "be", "my", "we", "me", "so", "if", "as", "by", "up",
  "der", "die", "das", "ein", "eine", "und", "ist", "ich", "es", "wir", "mit", "von", "zu", "im", "am", "ja", "da",
]);

const MAX_TERMS = 12;
/** Words from this length on also match longer forms ("plural" finds "plurals"). Shorter ones match exactly, so "ei" does not find "eine". */
const PREFIX_FROM = 4;

/**
 * Turns the learner's words into a Postgres tsquery for `search_system_notes`: any word counts
 * (OR), and a longer word also matches longer forms. Letters only, so nothing typed can break the
 * query syntax. Returns null when nothing searchable is left.
 */
export function buildTsQuery(text: string): string | null {
  const terms = new Set<string>();
  for (const word of text.toLowerCase().split(/[^\p{L}]+/u)) {
    if (word.length >= 2 && !STOP_WORDS.has(word)) terms.add(word);
    if (terms.size === MAX_TERMS) break;
  }
  if (terms.size === 0) return null;
  return [...terms].map((term) => (term.length >= PREFIX_FROM ? `${term}:*` : term)).join(" | ");
}
