import type { SupabaseClient } from "@supabase/supabase-js";

type SavedRow = {
  german: string;
  lemma: string;
  dictionary_entries: { forms: string[] } | { forms: string[] }[] | null;
};

/**
 * Every lowercase spelling of the learner's saved words (what they tapped, the base form and
 * the known forms), so any saved word can be marked wherever it appears in the app.
 */
export async function getSavedForms(supabase: SupabaseClient): Promise<string[]> {
  const { data } = await supabase.from("words").select("german, lemma, dictionary_entries(forms)");
  const forms = new Set<string>();
  for (const row of (data ?? []) as SavedRow[]) {
    forms.add(row.german.toLowerCase());
    forms.add(row.lemma.toLowerCase());
    const entry = Array.isArray(row.dictionary_entries) ? row.dictionary_entries[0] : row.dictionary_entries;
    for (const form of entry?.forms ?? []) forms.add(form.toLowerCase());
  }
  return [...forms];
}
