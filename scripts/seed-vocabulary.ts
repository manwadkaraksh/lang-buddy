/**
 * Seeds the Dictionary with the A1 word list: every entry in content/a1/vocabulary.json goes into dictionary_entries
 * (source 'a1-list'), with the spellings that find it in dictionary_forms, and each searched spelling is marked as
 * fully searched, so a Dictionary search for an A1 word is answered without a Claude call. Any other word is looked
 * up by Claude as before. Safe to run again: entries are matched by lemma and part of speech and updated in place
 * (their ids stay the same, so saved words stay linked).
 *
 * Run: npm run seed:vocabulary   (needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local)
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { Vocabulary } from "../lib/content/vocabulary-schema";
import { displayForms, formsToStore } from "../lib/words/resolve-lookup";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  process.stderr.write("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.\n");
  process.exit(1);
}

// VOCAB_LEVEL=a2 seeds the A2 list. Its spellings that the A1 list already has are skipped, so an A1 entry is never overwritten.
const level = process.env.VOCAB_LEVEL === "a2" ? "a2" : "a1";
const readList = (name: string) => Vocabulary.parse(JSON.parse(readFileSync(join(process.cwd(), "content", name, "vocabulary.json"), "utf-8")));
const list = readList(level);
if (level === "a2") {
  const a1 = readList("a1");
  for (const spelling of Object.keys(list.spellings)) if (spelling in a1.spellings) delete list.spellings[spelling];
}

function fail(step: string, message: string): never {
  process.stderr.write(`${step} failed: ${message}\n`);
  process.exit(1);
}

async function main() {
  const supabase = createClient(url!, secret!, { auth: { persistSession: false, autoRefreshToken: false } });
  const spellings = Object.entries(list.spellings);
  let entryCount = 0;

  // A few hundred spellings per round keeps each request small.
  for (let start = 0; start < spellings.length; start += 200) {
    const chunk = spellings.slice(start, start + 200);
    const rows = chunk.flatMap(([, entries]) =>
      entries.map((entry) => ({
        lemma: entry.lemma,
        article: entry.article,
        plural: entry.plural,
        part_of_speech: entry.partOfSpeech,
        english: entry.english,
        forms: displayForms({ ...entry, isGermanWord: true, example: "" }),
        // The word card shows one example: the first meaning's, as a live search stores it.
        example: entry.senses[0].german,
        note: entry.note,
        tags: entry.tags,
        senses: entry.senses,
        inflections: entry.inflections,
        source: `${level}-list`,
      })),
    );
    // Two spellings can find the same entry (Bekannte, bekannte); upsert each lemma and part of speech once.
    const unique = [...new Map(rows.map((row) => [`${row.lemma}|${row.part_of_speech}`, row])).values()];
    const { data, error } = await supabase.from("dictionary_entries").upsert(unique, { onConflict: "lemma,part_of_speech" }).select("id, lemma, part_of_speech");
    if (error) fail("Saving entries", error.message);
    entryCount += unique.length;
    const idOf = new Map((data ?? []).map((row) => [`${row.lemma}|${row.part_of_speech}`, row.id as string]));

    const forms = chunk.flatMap(([spelling, entries]) =>
      entries.flatMap((entry) =>
        formsToStore(spelling, { ...entry, isGermanWord: true, example: "" }).map((form) => ({ form, entry_id: idOf.get(`${entry.lemma}|${entry.partOfSpeech}`)! })),
      ),
    );
    const uniqueForms = [...new Map(forms.map((row) => [`${row.form}|${row.entry_id}`, row])).values()];
    const { error: formsError } = await supabase.from("dictionary_forms").upsert(uniqueForms, { onConflict: "form,entry_id", ignoreDuplicates: true });
    if (formsError) fail("Saving spellings", formsError.message);

    const { error: searchedError } = await supabase
      .from("dictionary_forms")
      .update({ fully_searched: true })
      .in("form", chunk.map(([spelling]) => spelling));
    if (searchedError) fail("Marking spellings as searched", searchedError.message);
  }

  process.stdout.write(`Seeded ${entryCount} entries for ${spellings.length} spellings from the ${level.toUpperCase()} word list.\n`);
}

void main();
