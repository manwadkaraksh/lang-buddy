import type { LookupListResult } from "@/lib/ai/lookup-list-schema";
import type { LookupResult } from "@/lib/ai/lookup-schema";
import { MAX_SEARCH_ENTRIES } from "@/lib/words/config";
import { sortEntries } from "@/lib/words/dictionary-search";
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

/** The forms kept on the entry for display, spelled correctly (nouns keep their capital letter). */
export function displayForms(result: LookupResult): string[] {
  return [...new Set([result.lemma, ...result.forms].map((f) => f.trim()).filter(Boolean))];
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

/** A cached entry, and whether its spelling has already been searched for every meaning. */
export type CachedMatch = { entry: WordEntry; fullySearched: boolean };

export type SearchDeps = {
  /** Cached matches for this spelling (lowercase). */
  findCached: (form: string) => Promise<CachedMatch[]>;
  askClaude: (word: string) => Promise<LookupListResult>;
  /** Saves the entries, marks the spelling as fully searched and returns what the cache now holds for it. */
  store: (results: LookupResult[], word: string) => Promise<WordEntry[]>;
};

export type ResolvedSearch = { entries: WordEntry[]; fromCache: boolean } | { notGerman: true };

/**
 * A dictionary search has no sentence, so it must show every word that shares the spelling.
 * The cache answers only when the spelling is marked as fully searched; a word first cached
 * from a chat tap holds just one meaning, so it gets one Claude call for all of them.
 */
export async function resolveSearch(word: string, deps: SearchDeps): Promise<ResolvedSearch> {
  const cached = await deps.findCached(word.toLowerCase());
  const fromCache = () => ({ entries: sortEntries(cached.map((match) => match.entry), word), fromCache: true });
  if (cached.length > 0 && cached.every((match) => match.fullySearched)) return fromCache();

  const list = await deps.askClaude(word);
  const results: LookupResult[] = list.isGermanWord
    ? list.entries
        .filter((entry) => entry.lemma.trim())
        .slice(0, MAX_SEARCH_ENTRIES)
        .map((entry) => ({ ...entry, isGermanWord: true }))
    : [];

  if (results.length === 0) {
    // Claude found nothing, but earlier lookups did: trust those rather than saying it is not German.
    return cached.length > 0 ? fromCache() : { notGerman: true };
  }

  const entries = await deps.store(results, word);
  return { entries: sortEntries(entries, word), fromCache: false };
}
