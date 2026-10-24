import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllRows } from "@/lib/supabase/fetch-all";

type SavedRow = {
  entry_id: string | null;
  german: string;
  lemma: string;
  dictionary_entries: { forms: string[] } | { forms: string[] }[] | null;
};

export type SavedMarks = {
  /** Every lowercase spelling of the saved words. */
  forms: string[];
  /** The dictionary entries behind them. */
  entryIds: string[];
};

/**
 * Everything needed to mark the learner's saved words wherever they appear: every lowercase spelling
 * (what they tapped, the base form and the known forms), and the dictionary entries, which tell
 * apart words that share a spelling, like essen and Essen.
 */
export async function getSavedMarks(supabase: SupabaseClient): Promise<SavedMarks> {
  const { data } = await fetchAllRows<SavedRow>((from, to) =>
    supabase.from("words").select("entry_id, german, lemma, dictionary_entries(forms)").order("id").range(from, to).returns<SavedRow[]>(),
  );
  const forms = new Set<string>();
  const entryIds = new Set<string>();
  for (const row of data) {
    if (row.entry_id) entryIds.add(row.entry_id);
    forms.add(row.german.toLowerCase());
    forms.add(row.lemma.toLowerCase());
    const entry = Array.isArray(row.dictionary_entries) ? row.dictionary_entries[0] : row.dictionary_entries;
    for (const form of entry?.forms ?? []) forms.add(form.toLowerCase());
  }
  return { forms: [...forms], entryIds: [...entryIds] };
}
