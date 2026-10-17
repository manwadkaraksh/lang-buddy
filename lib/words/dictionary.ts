import type { LookupResult } from "@/lib/ai/lookup-schema";
import { createAdminClient } from "@/lib/supabase/admin";
import { displayForms, formsToStore, type CachedMatch } from "@/lib/words/resolve-lookup";
import type { WordEntry } from "@/lib/words/types";

// Data access for the shared dictionary cache. Uses the secret key, so server code only.

type EntryRow = {
  id: string;
  lemma: string;
  article: "der" | "die" | "das" | null;
  plural: string | null;
  part_of_speech: string;
  english: string;
  forms: string[];
  example: string;
  note: string | null;
};

const ENTRY_COLUMNS = "id, lemma, article, plural, part_of_speech, english, forms, example, note";

export function toWordEntry(row: EntryRow): WordEntry {
  return {
    id: row.id,
    lemma: row.lemma,
    article: row.article,
    plural: row.plural,
    partOfSpeech: row.part_of_speech,
    english: row.english,
    forms: row.forms,
    example: row.example,
    note: row.note,
  };
}

/** Every cached entry for a lowercase spelling, with whether that spelling was searched for all its meanings. */
export async function findFormMatches(form: string): Promise<CachedMatch[]> {
  const { data, error } = await createAdminClient()
    .from("dictionary_forms")
    .select(`fully_searched, dictionary_entries (${ENTRY_COLUMNS})`)
    .eq("form", form);
  if (error) throw error;
  return (data ?? []).flatMap((r) =>
    r.dictionary_entries
      ? [{ entry: toWordEntry(r.dictionary_entries as unknown as EntryRow), fullySearched: r.fully_searched as boolean }]
      : [],
  );
}

export async function findEntriesByForm(form: string): Promise<WordEntry[]> {
  return (await findFormMatches(form)).map((match) => match.entry);
}

export async function findEntryById(id: string): Promise<WordEntry | null> {
  const { data, error } = await createAdminClient()
    .from("dictionary_entries")
    .select(ENTRY_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? toWordEntry(data as EntryRow) : null;
}

/**
 * Saves a new entry (or refreshes the same lemma and part of speech) and the spellings that find it.
 * `spellings` are lowercase and only find the entry; the entry's own `forms` keep their capital letters.
 */
export async function storeEntry(result: LookupResult, spellings: string[], userId: string): Promise<WordEntry> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("dictionary_entries")
    .upsert(
      {
        lemma: result.lemma.trim(),
        article: result.article,
        plural: result.plural,
        part_of_speech: result.partOfSpeech,
        english: result.english,
        forms: displayForms(result),
        example: result.example,
        note: result.note,
        looked_up_by: userId,
      },
      { onConflict: "lemma,part_of_speech" },
    )
    .select(ENTRY_COLUMNS)
    .single();
  if (error) throw error;

  const { error: formsError } = await admin
    .from("dictionary_forms")
    .upsert(
      spellings.map((form) => ({ form, entry_id: data.id })),
      { onConflict: "form,entry_id", ignoreDuplicates: true },
    );
  if (formsError) throw formsError;

  return toWordEntry(data as EntryRow);
}

/**
 * Stores everything a dictionary search found, marks the typed spelling as fully searched, and
 * returns what the cache now holds for it, so the first answer matches every later one.
 */
export async function storeSearchResults(results: LookupResult[], word: string, userId: string): Promise<WordEntry[]> {
  for (const result of results) await storeEntry(result, formsToStore(word, result), userId);

  const form = word.toLowerCase();
  const { error } = await createAdminClient().from("dictionary_forms").update({ fully_searched: true }).eq("form", form);
  if (error) throw error;

  return findEntriesByForm(form);
}

/** New (uncached) lookups this learner triggered in the last hour; cache hits never count. */
export async function countLookupsLastHour(userId: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await createAdminClient()
    .from("dictionary_entries")
    .select("id", { count: "exact", head: true })
    .eq("looked_up_by", userId)
    .gte("created_at", since);
  if (error) throw error;
  return count ?? 0;
}
