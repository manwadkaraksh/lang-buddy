import { describe, expect, it, vi } from "vitest";
import { lookupListSchema, type LookupListResult } from "@/lib/ai/lookup-list-schema";
import { buildDictionarySystemPrompt } from "@/lib/ai/lookup-word";
import type { LookupResult } from "@/lib/ai/lookup-schema";
import { isSingleWord, otherForms, sortEntries } from "@/lib/words/dictionary-search";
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
  note: null,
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
  const { isGermanWord, ...fields } = toResult(entry);
  void isGermanWord;
  return fields;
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

describe("otherForms", () => {
  it("leaves out the base form and plural, which have their own lines", () => {
    expect(otherForms(zeitung)).toEqual([]);
    expect(otherForms(verb)).toEqual(["esse", "isst", "gegessen"]);
  });

  it("ignores capitals when comparing and removes duplicates", () => {
    expect(otherForms({ ...zeitung, forms: ["zeitung", "ZEITUNGEN", "Zeitungs", "zeitungs"] })).toEqual(["Zeitungs"]);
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
    expect(d.askClaude).toHaveBeenCalledWith("essen");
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
