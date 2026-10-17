import type { LookupResult } from "@/lib/ai/lookup-schema";
import type { WordEntry } from "@/lib/words/types";

export type LookupDeps = {
  /** Entries already cached for this spelling (lowercase). */
  findCached: (form: string) => Promise<WordEntry[]>;
  askClaude: (word: string, sentence: string) => Promise<LookupResult>;
  /** Saves the entry and every spelling that should find it next time. */
  store: (result: LookupResult, forms: string[]) => Promise<WordEntry>;
};

export type ResolvedLookup = { entry: WordEntry; fromCache: boolean } | { notGerman: true };

/** All lowercase spellings that should point to a new entry. */
export function formsToStore(word: string, result: LookupResult): string[] {
  const all = [word, result.lemma, ...result.forms].map((f) => f.trim().toLowerCase()).filter(Boolean);
  return [...new Set(all)];
}

/**
 * Cache first, Claude only on a miss. A spelling that matches exactly one cached
 * entry is answered from the cache; no match, or several (for example essen the
 * verb and Essen the noun), is decided by Claude using the sentence.
 */
export async function resolveLookup(word: string, sentence: string, deps: LookupDeps): Promise<ResolvedLookup> {
  const cached = await deps.findCached(word.toLowerCase());
  if (cached.length === 1) return { entry: cached[0], fromCache: true };

  const result = await deps.askClaude(word, sentence);
  if (!result.isGermanWord || !result.lemma.trim()) return { notGerman: true };

  const entry = await deps.store(result, formsToStore(word, result));
  return { entry, fromCache: false };
}
