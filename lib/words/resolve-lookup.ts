import type { LookupListResult, RichFields } from "@/lib/ai/lookup-list-schema";
import type { LookupResult } from "@/lib/ai/lookup-schema";
import { MAX_SEARCH_ENTRIES } from "@/lib/words/config";
import { sortEntries } from "@/lib/words/dictionary-search";
import { alternativeSpellings, mayUseStandIns } from "@/lib/words/umlaut-spellings";
import { cleanInflections, cleanSenses, cleanTags } from "@/lib/words/entry-content";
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
  /** Cached matches for the other ae/oe/ue/ss spellings of the typed word, in one query. Left out, each spelling is asked on its own. */
  findCachedMany?: (forms: string[]) => Promise<CachedMatch[]>;
  /** `mayUseStandIns` is true when the typed word has ae, oe, ue or ss in it, so Claude knows the learner may have no umlaut key. */
  askClaude: (word: string, options?: { mayUseStandIns: boolean }) => Promise<LookupListResult>;
  /** Saves the entries, marks the spelling as fully searched and returns what the cache now holds for it. */
  store: (results: SearchResult[], word: string) => Promise<WordEntry[]>;
};

/** A dictionary search result ready to store: a lookup result plus tags, meanings and forms. */
export type SearchResult = LookupResult & RichFields;

export type ResolvedSearch = { entries: WordEntry[]; fromCache: boolean } | { notGerman: true };

/** The cached entries of a list of matches, each once (an entry can be found by several spellings). */
function uniqueEntries(matches: CachedMatch[]): WordEntry[] {
  const byId = new Map<string, WordEntry>();
  for (const { entry } of matches) if (!byId.has(entry.id)) byId.set(entry.id, entry);
  return [...byId.values()];
}

/**
 * A dictionary search has no sentence, so it must show every word that shares the spelling.
 * The cache answers only when the spelling is marked as fully searched; a word first cached
 * from a chat tap holds just one meaning, so it gets one Claude call for all of them.
 *
 * ae, oe, ue and ss are accepted for ä, ö, ü and ß (PRD 8.5). The typed spelling is always looked up first; then its other spellings
 * are looked up in the cache, and only the ones that are real entries are shown, so Steuer, neue and Wasser are never rewritten.
 * When both spellings are real words (Masse and Maße) both are returned, so the app never silently corrects the learner. When nothing
 * is cached, Claude is told the learner may be using stand-ins and returns the real spelling; the typed form is stored to point to it.
 */
export async function resolveSearch(word: string, deps: SearchDeps): Promise<ResolvedSearch> {
  const exact = await deps.findCached(word.toLowerCase());
  const spellings = alternativeSpellings(word);
  const others: CachedMatch[] = spellings.length
    ? deps.findCachedMany
      ? await deps.findCachedMany(spellings)
      : (await Promise.all(spellings.map((spelling) => deps.findCached(spelling)))).flat()
    : [];
  const fromCache = (matches: CachedMatch[]) => ({ entries: sortEntries(uniqueEntries(matches), word), fromCache: true });

  if (exact.length > 0 && exact.every((match) => match.fullySearched)) return fromCache([...exact, ...others]);
  // Nothing under the typed spelling, but its umlaut spelling is a known word ("Muenchen" for München): no Claude call needed.
  if (exact.length === 0 && others.length > 0 && others.every((match) => match.fullySearched)) return fromCache(others);

  const list = await deps.askClaude(word, { mayUseStandIns: mayUseStandIns(word) });
  const results: SearchResult[] = list.isGermanWord
    ? list.entries
        .filter((entry) => entry.lemma.trim())
        .slice(0, MAX_SEARCH_ENTRIES)
        .map((entry) => {
          const senses = cleanSenses(entry.senses);
          return {
            ...entry,
            isGermanWord: true,
            // The word card shows one example: the first meaning's.
            example: senses[0]?.german ?? "",
            tags: cleanTags(entry.tags),
            senses,
            inflections: cleanInflections(entry.inflections),
          };
        })
    : [];

  if (results.length === 0) {
    // Claude found nothing, but earlier lookups did: trust those rather than saying it is not German.
    const known = [...exact, ...others];
    return known.length > 0 ? fromCache(known) : { notGerman: true };
  }

  const entries = await deps.store(results, word);
  return { entries: sortEntries(entries, word), fromCache: false };
}
