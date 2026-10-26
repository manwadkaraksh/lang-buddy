import { describe, expect, it } from "vitest";
import { getAllLessonIds, getLesson } from "@/lib/content/load";
import { isCorrect, typedSpellingNote, type Question } from "@/lib/content/check-answer";
import { isPluralCorrect, pluralSpellingNote } from "@/lib/quiz/check-plural";
import { searchWords } from "@/lib/words/list";
import type { SavedWord } from "@/lib/words/snapshot";
import { resolveSearch, type CachedMatch, type SearchDeps } from "@/lib/words/resolve-lookup";
import type { WordEntry } from "@/lib/words/types";
import {
  alternativeSpellings,
  areStandInPair,
  foldUmlauts,
  hasUmlautLetter,
  mayUseStandIns,
  spellingCaption,
  standInNote,
} from "@/lib/words/umlaut-spellings";

describe("folding umlauts", () => {
  it("writes ä ö ü ß as ae oe ue ss and lowercases, nothing else", () => {
    expect(foldUmlauts("Bücher")).toBe("buecher");
    expect(foldUmlauts("Buecher")).toBe("buecher");
    expect(foldUmlauts("Straße")).toBe("strasse");
    expect(foldUmlauts("Schön")).toBe("schoen");
  });

  it("keeps words apart that only an umlaut separates from a plain letter", () => {
    expect(foldUmlauts("Bar")).not.toBe(foldUmlauts("Bär"));
    expect(foldUmlauts("schon")).not.toBe(foldUmlauts("schön"));
    expect(foldUmlauts("Bucher")).not.toBe(foldUmlauts("Bücher"));
  });

  it("knows what has an umlaut and what could be a stand-in", () => {
    expect(hasUmlautLetter("Müller")).toBe(true);
    expect(hasUmlautLetter("Mueller")).toBe(false);
    expect(mayUseStandIns("Mueller")).toBe(true);
    expect(mayUseStandIns("Wasser")).toBe(true);
    expect(mayUseStandIns("Haus")).toBe(false);
  });
});

describe("the other spellings of a typed word", () => {
  it("tries each ae, oe, ue and ss as an umlaut", () => {
    expect(alternativeSpellings("Muenchen")).toEqual(["münchen"]);
    expect(alternativeSpellings("Fuesse").sort()).toEqual(["fueße", "füsse", "füße"].sort());
    expect(alternativeSpellings("Buecher")).toEqual(["bücher"]);
    expect(alternativeSpellings("Strasse")).toEqual(["straße"]);
  });

  it("gives none for a word with no stand-in letters, and never the word itself", () => {
    expect(alternativeSpellings("Haus")).toEqual([]);
    expect(alternativeSpellings("Bücher")).toEqual([]);
    expect(alternativeSpellings("Muenchen")).not.toContain("muenchen");
  });

  it("lists made-up candidates too (Waßer, Steür, neü): they are only looked up, and never shown unless they are real cached entries", () => {
    // These produce candidates (they have ue/ss in them), but a candidate is only shown when it is a cached, real entry.
    expect(alternativeSpellings("Wasser")).toEqual(["waßer"]);
    expect(alternativeSpellings("Steuer")).toEqual(["steür"]); // a made-up word: it is not a cached entry, so it is never shown
    expect(alternativeSpellings("neue")).toEqual(["neü"]);
  });

  it("stays small for a long word", () => {
    expect(alternativeSpellings("Aussenministerium").length).toBeLessThanOrEqual(15);
    expect(alternativeSpellings("aeoeueaeoeueaeoeue").length).toBeLessThanOrEqual(15);
  });
});

describe("telling the learner about the spelling", () => {
  it("finds a pair of words that differ only by stand-ins", () => {
    expect(areStandInPair("masse", "maße")).toBe(true);
    expect(areStandInPair("essen", "essen")).toBe(false);
    expect(areStandInPair("bar", "bär")).toBe(false);
  });

  it("says both spellings are shown, or that the stand-in was read as the real word, or nothing", () => {
    expect(spellingCaption("Masse", ["Masse", "Maße"])).toEqual({ kind: "both", lemmas: ["Masse", "Maße"] });
    expect(spellingCaption("Muenchen", ["München"])).toEqual({ kind: "stand-in", lemma: "München" });
    expect(spellingCaption("München", ["München"])).toBeNull();
    expect(spellingCaption("essen", ["essen", "Essen"])).toBeNull();
  });

  it("gives the real spelling for a right answer typed with stand-ins, and not for one typed with the real letters", () => {
    expect(standInNote("buecher", ["bücher"])).toBe("bücher");
    expect(standInNote("bücher", ["bücher"])).toBeNull();
    expect(standInNote("schön", ["schoen"])).toBeNull();
    expect(standInNote("hund", ["bücher"])).toBeNull();
  });
});

describe("a dictionary search with ae/oe/ue/ss", () => {
  const entry = (id: string, lemma: string): WordEntry => ({ id, lemma } as unknown as WordEntry);
  const match = (id: string, lemma: string, fullySearched = true): CachedMatch => ({ entry: entry(id, lemma), fullySearched });

  function deps(cache: Record<string, CachedMatch[]>, claude: { entries: { lemma: string }[] } | null = null) {
    const asked: { word: string; mayUseStandIns?: boolean }[] = [];
    const stored: string[] = [];
    const d: SearchDeps = {
      findCached: async (form) => cache[form] ?? [],
      findCachedMany: async (forms) => forms.flatMap((form) => cache[form] ?? []),
      askClaude: async (word, options) => {
        asked.push({ word, mayUseStandIns: options?.mayUseStandIns });
        if (!claude) return { isGermanWord: false, entries: [] } as never;
        return { isGermanWord: true, entries: claude.entries.map((e) => ({ ...e, senses: [], tags: [], inflections: [] })) } as never;
      },
      store: async (results, word) => {
        stored.push(word);
        return results.map((r, i) => entry(`new${i}`, r.lemma));
      },
    };
    return { d, asked, stored };
  }

  it("finds München for Muenchen from the cache, with no Claude call", async () => {
    const { d, asked } = deps({ münchen: [match("1", "München")] });
    const result = await resolveSearch("Muenchen", d);
    expect("entries" in result && result.entries.map((e) => e.lemma)).toEqual(["München"]);
    expect(asked).toHaveLength(0);
  });

  it("shows both spellings when both are real words, the typed one first", async () => {
    const { d, asked } = deps({ masse: [match("1", "Masse")], maße: [match("2", "Maße")] });
    const result = await resolveSearch("Masse", d);
    expect("entries" in result && result.entries.map((e) => e.lemma)).toEqual(["Masse", "Maße"]);
    expect(asked).toHaveLength(0);
  });

  it("never rewrites a real word that merely contains the letters", async () => {
    const { d } = deps({ wasser: [match("1", "Wasser")] });
    const result = await resolveSearch("Wasser", d);
    expect("entries" in result && result.entries.map((e) => e.lemma)).toEqual(["Wasser"]);
  });

  it("asks Claude, and tells it about stand-ins, only when nothing is cached", async () => {
    const { d, asked, stored } = deps({}, { entries: [{ lemma: "Füße" }] });
    const result = await resolveSearch("Fuesse", d);
    expect("entries" in result && result.entries.map((e) => e.lemma)).toEqual(["Füße"]);
    expect(asked).toEqual([{ word: "Fuesse", mayUseStandIns: true }]);
    expect(stored).toEqual(["Fuesse"]); // the typed spelling is stored, so it points to the real entry next time
  });

  it("does not tell Claude about stand-ins for a word without the letters", async () => {
    const { d, asked } = deps({}, { entries: [{ lemma: "Haus" }] });
    await resolveSearch("Haus", d);
    expect(asked).toEqual([{ word: "Haus", mayUseStandIns: false }]);
  });

  it("still says not German when nothing is cached and Claude finds nothing", async () => {
    const { d } = deps({});
    expect(await resolveSearch("Xyzzy", d)).toEqual({ notGerman: true });
  });
});

describe("searching saved words", () => {
  const word = (lemma: string, plural: string | null = null) => ({ german: lemma, lemma, plural, english: "x" }) as unknown as SavedWord;
  const words = [word("Buch", "Bücher"), word("Straße"), word("Wasser"), word("Haus", "Häuser")];

  it("finds Bücher by Buecher, Bucher and Bücher alike", () => {
    for (const query of ["Buecher", "Bucher", "Bücher"]) expect(searchWords(words, query).map((w) => w.lemma)).toEqual(["Buch"]);
  });

  it("finds Straße by Strasse, and Häuser by Haeuser", () => {
    expect(searchWords(words, "Strasse").map((w) => w.lemma)).toEqual(["Straße"]);
    expect(searchWords(words, "Haeuser").map((w) => w.lemma)).toEqual(["Haus"]);
  });

  it("still finds plain words and returns everything for an empty search", () => {
    expect(searchWords(words, "wasser").map((w) => w.lemma)).toEqual(["Wasser"]);
    expect(searchWords(words, "  ")).toHaveLength(4);
  });
});

describe("typed quiz answers", () => {
  const typed = (accept: string[]) => ({ kind: "typed", id: "t", q: "?", accept, why: "" }) as unknown as Question;

  it("accept ae/oe/ue/ss for an umlaut word, with a note giving the real spelling", () => {
    const question = typed(["Bücher"]);
    expect(isCorrect(question, { kind: "typed", text: "Buecher" })).toBe(true);
    expect(typedSpellingNote(question, { kind: "typed", text: "Buecher" })).toBe("Bücher");
    expect(isCorrect(question, { kind: "typed", text: "Bücher" })).toBe(true);
    expect(typedSpellingNote(question, { kind: "typed", text: "Bücher" })).toBeNull();
  });

  it("still mark a word with neither the umlaut nor the stand-in wrong", () => {
    expect(isCorrect(typed(["Bücher"]), { kind: "typed", text: "Bucher" })).toBe(false);
    expect(isCorrect(typed(["Straße"]), { kind: "typed", text: "Strase" })).toBe(false);
  });

  it("accept the plural the same way, with the note", () => {
    expect(isPluralCorrect("Buecher", "Bücher")).toBe(true);
    expect(isPluralCorrect("die Buecher", "Bücher")).toBe(true);
    expect(isPluralCorrect("Bucher", "Bücher")).toBe(false);
    expect(pluralSpellingNote("Buecher", "Bücher")).toBe("Bücher");
    expect(pluralSpellingNote("Bücher", "Bücher")).toBeNull();
  });

  it("keep every typed question in the course safe: its umlaut answers are accepted with stand-ins, and unrelated words are still wrong", () => {
    let checked = 0;
    for (const id of getAllLessonIds()) {
      const lesson = getLesson(id);
      for (const step of lesson?.steps ?? []) {
        if (step.type !== "quiz") continue;
        for (const question of step.questions) {
          if (question.kind !== "typed") continue;
          for (const accepted of question.accept) {
            expect(isCorrect(question, { kind: "typed", text: accepted }), `${question.id} accepts its own answer`).toBe(true);
            if (hasUmlautLetter(accepted)) {
              checked += 1;
              const standIn = foldUmlauts(accepted);
              expect(isCorrect(question, { kind: "typed", text: standIn }), `${question.id} accepts "${standIn}"`).toBe(true);
            }
          }
          expect(isCorrect(question, { kind: "typed", text: "qqq zzz" }), question.id).toBe(false);
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
