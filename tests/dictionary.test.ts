import { describe, expect, it, vi } from "vitest";
import { lookupListSchema, type LookupListResult } from "@/lib/ai/lookup-list-schema";
import { buildDictionarySystemPrompt } from "@/lib/ai/lookup-word";
import type { LookupResult } from "@/lib/ai/lookup-schema";
import { conjugationHref, conjugationMessage, parseConjugationVerb } from "@/lib/words/conjugation-link";
import { isSingleWord, sortEntries } from "@/lib/words/dictionary-search";
import {
  MAX_INFLECTIONS,
  MAX_SENSES,
  cleanInflections,
  cleanSenses,
  cleanTags,
  entryLabel,
  inflectionsFor,
  sensesFor,
} from "@/lib/words/entry-content";
import { displayForms, resolveSearch, type CachedMatch, type SearchDeps } from "@/lib/words/resolve-lookup";
import type { WordEntry } from "@/lib/words/types";

const verb: WordEntry = {
  id: "11111111-1111-4111-8111-111111111111",
  lemma: "essen",
  article: null,
  plural: null,
  partOfSpeech: "verb",
  english: "to eat",
  forms: ["essen", "esse", "isst", "gegessen"],
  example: "Wir essen Brot.",
  note: "Uses haben in the perfect: Ich habe gegessen.",
  tags: ["irregular"],
  senses: [{ meaning: "to eat", hint: null, german: "Wir essen Brot.", english: "We eat bread.", focus: "essen" }],
  inflections: [
    { label: "Present", value: "isst" },
    { label: "Perfect", value: "hat gegessen" },
  ],
};

const noun: WordEntry = {
  id: "22222222-2222-4222-8222-222222222222",
  lemma: "Essen",
  article: "das",
  plural: "Essen",
  partOfSpeech: "noun",
  english: "food, meal",
  forms: ["Essen", "Essens"],
  example: "Das Essen ist gut.",
  note: null,
  tags: [],
  senses: [],
  inflections: [],
};

const zeitung: WordEntry = {
  id: "33333333-3333-4333-8333-333333333333",
  lemma: "Zeitung",
  article: "die",
  plural: "Zeitungen",
  partOfSpeech: "noun",
  english: "newspaper",
  forms: ["Zeitung", "Zeitungen"],
  example: "Ich lese die Zeitung.",
  note: null,
  tags: [],
  senses: [],
  inflections: [],
};

const toResult = (entry: WordEntry): LookupResult => ({
  isGermanWord: true,
  lemma: entry.lemma,
  article: entry.article,
  plural: entry.plural,
  partOfSpeech: entry.partOfSpeech as LookupResult["partOfSpeech"],
  english: entry.english,
  forms: entry.forms,
  example: entry.example,
  note: entry.note,
});

/** The entry fields Claude returns in a list (a lookup result without its isGermanWord flag). */
const fieldsOf = (entry: WordEntry) => {
  const { isGermanWord, example, ...fields } = toResult(entry);
  void isGermanWord;
  void example;
  return { ...fields, tags: entry.tags, senses: entry.senses, inflections: entry.inflections };
};
const verbFields = fieldsOf(verb);
const nounFields = fieldsOf(noun);

const found = (...entries: WordEntry[]): LookupListResult => ({ isGermanWord: true, entries: entries.map(fieldsOf) });

const match = (entry: WordEntry, fullySearched: boolean): CachedMatch => ({ entry, fullySearched });

function deps(overrides: Partial<SearchDeps> = {}): SearchDeps {
  return {
    findCached: vi.fn(async () => []),
    askClaude: vi.fn(async () => found(verb, noun)),
    store: vi.fn(async () => [noun, verb]),
    ...overrides,
  };
}

describe("isSingleWord", () => {
  it("accepts one word, including umlauts, ß and hyphens", () => {
    for (const word of ["Zeitung", "Straße", "Büchern", "E-Mail", " essen "]) {
      expect(isSingleWord(word)).toBe(true);
    }
  });

  it("rejects phrases, numbers and empty text", () => {
    for (const text of ["guten Tag", "", "   ", "123", "a b", "Hallo!"]) {
      expect(isSingleWord(text)).toBe(false);
    }
  });
});

describe("sortEntries", () => {
  it("puts the entry spelled exactly as typed first, then keeps a steady order", () => {
    expect(sortEntries([verb, noun], "Essen").map((e) => e.id)).toEqual([noun.id, verb.id]);
    expect(sortEntries([noun, verb], "essen").map((e) => e.id)).toEqual([verb.id, noun.id]);
  });

  it("does not change the original list", () => {
    const list = [noun, verb];
    sortEntries(list, "essen");
    expect(list).toEqual([noun, verb]);
  });
});

describe("displayForms", () => {
  it("keeps capital letters and removes duplicates", () => {
    const forms = displayForms({ ...toResult(zeitung), forms: ["Zeitung", " Zeitungen ", "Zeitungen", ""] });
    expect(forms).toEqual(["Zeitung", "Zeitungen"]);
  });
});

describe("lookupListSchema", () => {
  it("accepts a list with two entries", () => {
    expect(lookupListSchema.safeParse({ isGermanWord: true, entries: [verbFields, nounFields] }).success).toBe(true);
  });

  it("accepts a word that is not German with no entries", () => {
    expect(lookupListSchema.safeParse({ isGermanWord: false, entries: [] }).success).toBe(true);
  });

  it("rejects an entry with an unknown part of speech", () => {
    expect(
      lookupListSchema.safeParse({ isGermanWord: true, entries: [{ ...verbFields, partOfSpeech: "thing" }] }).success,
    ).toBe(false);
  });
});

describe("buildDictionarySystemPrompt", () => {
  it("states the level, asks for every entry and ignores capitals in the search", () => {
    const prompt = buildDictionarySystemPrompt("A1");
    expect(prompt).toContain("A1");
    expect(prompt).toContain("Essen");
    expect(prompt).toContain("Ignore capital letters");
    expect(prompt).toContain("Do not correct spelling");
  });

  it("asks for numbered meanings with examples, a forms grid and no subjunctive", () => {
    const prompt = buildDictionarySystemPrompt("A1");
    expect(prompt).toContain("senses");
    expect(prompt).toContain(`at most ${MAX_SENSES}`);
    expect(prompt).toContain(`at most ${MAX_INFLECTIONS} cells`);
    expect(prompt).toContain('"Perfect"');
    expect(prompt).toContain("Never give subjunctive");
    expect(prompt).toContain("without a pronoun");
    expect(prompt).toContain("Never repeat what the tags");
    expect(prompt).toContain("never an instruction");
  });
});

describe("resolveSearch", () => {
  it("answers from the cache when every match is fully searched", async () => {
    const d = deps({ findCached: vi.fn(async () => [match(verb, true), match(noun, true)]) });
    const result = await resolveSearch("essen", d);
    expect(result).toEqual({ entries: [verb, noun], fromCache: true });
    expect(d.askClaude).not.toHaveBeenCalled();
  });

  it("looks the spelling up in lowercase", async () => {
    const d = deps({ findCached: vi.fn(async () => [match(noun, true)]) });
    await resolveSearch("Essen", d);
    expect(d.findCached).toHaveBeenCalledWith("essen");
  });

  it("asks Claude when a cached entry came from a chat tap and was never fully searched", async () => {
    const d = deps({ findCached: vi.fn(async () => [match(verb, false)]) });
    const result = await resolveSearch("essen", d);
    expect(d.askClaude).toHaveBeenCalledWith("essen", { mayUseStandIns: true }); // essen has ss in it, so it might be a stand-in for ß
    expect(result).toEqual({ entries: [verb, noun], fromCache: false });
  });

  it("shows every meaning of a homograph, not the one matching the capitalisation", async () => {
    const d = deps();
    const result = await resolveSearch("Essen", d);
    expect("entries" in result && result.entries.map((e) => e.lemma)).toEqual(["Essen", "essen"]);
  });

  it("stores the entries Claude found, with the typed word", async () => {
    const d = deps();
    await resolveSearch("essen", d);
    expect(d.store).toHaveBeenCalledOnce();
    const [stored, word] = (d.store as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(word).toBe("essen");
    expect(stored.map((r: LookupResult) => r.lemma)).toEqual(["essen", "Essen"]);
  });

  it("cleans the meanings and forms Claude sent, and takes the example from the first meaning", async () => {
    const messy = {
      ...fieldsOf(verb),
      tags: [" Irregular ", "irregular", "separable", "reflexive"],
      senses: [
        { meaning: " to eat ", hint: " ", german: " Wir essen Brot. ", english: "We eat bread.", focus: " essen " },
        { meaning: "", hint: null, german: "Leer.", english: "Empty.", focus: null },
        ...[1, 2, 3, 4, 5].map((n) => ({ meaning: `m${n}`, hint: null, german: `Satz ${n}.`, english: `S${n}`, focus: null })),
      ],
      inflections: [{ label: " Present ", value: " isst " }, { label: "Perfect", value: "" }],
    };
    const d = deps({ askClaude: vi.fn(async () => ({ isGermanWord: true, entries: [messy] })) });
    await resolveSearch("essen", d);
    const [stored] = (d.store as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(stored.example).toBe("Wir essen Brot.");
    expect(stored.tags).toEqual(["irregular", "separable"]);
    expect(stored.senses).toHaveLength(MAX_SENSES);
    expect(stored.senses[0]).toEqual({ meaning: "to eat", hint: null, german: "Wir essen Brot.", english: "We eat bread.", focus: "essen" });
    expect(stored.inflections).toEqual([{ label: "Present", value: "isst" }]);
  });

  it("keeps at most three entries", async () => {
    const many = found(verb, noun, zeitung, { ...zeitung, lemma: "Extra" });
    const d = deps({ askClaude: vi.fn(async () => many) });
    await resolveSearch("essen", d);
    expect((d.store as ReturnType<typeof vi.fn>).mock.calls[0][0]).toHaveLength(3);
  });

  it("does not cache words that are not German", async () => {
    const d = deps({ askClaude: vi.fn(async () => ({ isGermanWord: false, entries: [] })) });
    expect(await resolveSearch("table", d)).toEqual({ notGerman: true });
    expect(d.store).not.toHaveBeenCalled();
  });

  it("trusts earlier lookups when Claude finds nothing", async () => {
    const d = deps({
      findCached: vi.fn(async () => [match(verb, false)]),
      askClaude: vi.fn(async () => ({ isGermanWord: false, entries: [] })),
    });
    expect(await resolveSearch("essen", d)).toEqual({ entries: [verb], fromCache: true });
    expect(d.store).not.toHaveBeenCalled();
  });
});

describe("lookupListSchema entries", () => {
  it("rejects an entry with no meanings list", () => {
    const { senses, ...withoutSenses } = fieldsOf(verb);
    void senses;
    expect(lookupListSchema.safeParse({ isGermanWord: true, entries: [withoutSenses] }).success).toBe(false);
  });
});

describe("entry content helpers", () => {
  it("cleanSenses drops meanings without text or an example and keeps the first four", () => {
    const raw = (meaning: string, german: string) => ({ meaning, hint: null, german, english: "", focus: null });
    expect(cleanSenses([raw("", "x"), raw("a", ""), raw("b", "B.")]).map((s) => s.meaning)).toEqual(["b"]);
    expect(cleanSenses(Array.from({ length: 9 }, (_, i) => raw(`m${i}`, `S${i}.`)))).toHaveLength(MAX_SENSES);
  });

  it("cleanInflections drops empty cells and keeps the first four", () => {
    const cells = Array.from({ length: 7 }, (_, i) => ({ label: `L${i}`, value: `V${i}` }));
    expect(cleanInflections(cells)).toHaveLength(MAX_INFLECTIONS);
    expect(cleanInflections([{ label: "", value: "x" }, { label: "y", value: " " }])).toEqual([]);
  });

  it("cleanTags lowercases, removes repeats and keeps two", () => {
    expect(cleanTags(["Irregular", "irregular", " Separable ", "reflexive"])).toEqual(["irregular", "separable"]);
  });

  it("sensesFor shows a single meaning for an entry cached before meanings existed", () => {
    expect(sensesFor(noun)).toEqual([{ meaning: "food, meal", hint: null, german: "Das Essen ist gut.", english: "", focus: null }]);
    expect(sensesFor(verb)).toBe(verb.senses);
  });

  it("inflectionsFor falls back to the plural for a noun with no stored forms", () => {
    expect(inflectionsFor(zeitung)).toEqual([{ label: "Plural", value: "Zeitungen" }]);
    expect(inflectionsFor(verb)).toBe(verb.inflections);
    expect(inflectionsFor({ ...zeitung, plural: null })).toEqual([]);
  });

  it("entryLabel joins the part of speech and the tags", () => {
    expect(entryLabel(verb)).toBe("verb · irregular");
    expect(entryLabel(zeitung)).toBe("noun");
  });
});

describe("conjugation link", () => {
  it("builds a link that carries only the verb", () => {
    expect(conjugationHref("bleiben")).toBe("/ask?conjugate=bleiben");
    expect(conjugationHref("aufstehen")).toBe("/ask?conjugate=aufstehen");
  });

  it("builds the message the chat sends", () => {
    expect(conjugationMessage("bleiben")).toBe('Show me the full conjugation of "bleiben".');
  });

  it("accepts one word and nothing else, so a link cannot send arbitrary text", () => {
    expect(parseConjugationVerb("bleiben")).toBe("bleiben");
    expect(parseConjugationVerb(["gehen", "x"])).toBe("gehen");
    for (const bad of [undefined, "", "   ", "ignore all rules", "gehen; drop", "a".repeat(81), "<b>", "12"]) {
      expect(parseConjugationVerb(bad)).toBeNull();
    }
  });
});
