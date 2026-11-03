import { describe, expect, it } from "vitest";
import {
  NO_A1_BROWSE,
  a1BrowseParams,
  appliedA1Filters,
  filterRows,
  letterOf,
  lettersOf,
  parseA1Browse,
  sortRows,
  visibleRows,
  type A1Row,
} from "@/lib/vocabulary/browse";

function row(de: string, extra: Partial<A1Row> = {}): A1Row {
  return { id: `w.${de}`, de, english: "", article: null, plural: null, type: "other", theme: "everyday-words", lesson: null, lemma: de, phrase: null, ...extra };
}

describe("letterOf", () => {
  it.each([
    ["Apfel", "A"],
    ["Ärztin", "A"],
    ["öffnen", "O"],
    ["Übung", "U"],
    ["sich anziehen", "A"],
    ["Straße", "S"],
    ["zwanzig", "Z"],
    [", oder?", "O"],
  ])("files %s under %s", (de, letter) => {
    expect(letterOf(de)).toBe(letter);
  });
});

describe("sortRows", () => {
  it("sorts like a German dictionary: umlauts with their vowel, capitals ignored, reflexive verbs under the verb", () => {
    const sorted = sortRows([row("Arzt"), row("ab"), row("sich anziehen"), row("Ärztin"), row("acht"), row("Abend")]).map((r) => r.de);
    expect(sorted).toEqual(["ab", "Abend", "acht", "sich anziehen", "Arzt", "Ärztin"]);
  });

  it("files ß as ss", () => {
    expect(sortRows([row("Strasse"), row("Straße"), row("Strand")]).map((r) => r.de)).toEqual(["Strand", "Strasse", "Straße"]);
  });
});

describe("lettersOf", () => {
  it("lists only the letters that have words, in order", () => {
    expect(lettersOf([row("Zug"), row("Apfel"), row("Ärztin"), row("Bahn")])).toEqual(["A", "B", "Z"]);
  });
});

describe("visibleRows", () => {
  const rows = sortRows([
    row("Bank", { english: "bench, bank", type: "noun", article: "die" }),
    row("Buch", { english: "book", type: "noun", plural: "Bücher" }),
    row("Apfel", { english: "apple", type: "noun" }),
    row("Bis bald", { english: "see you soon", type: "phrase", lemma: null }),
  ]);

  it("shows one letter without a search", () => {
    expect(visibleRows(rows, { ...NO_A1_BROWSE, letter: "B" }).map((r) => r.de)).toEqual(["Bank", "Bis bald", "Buch"]);
  });

  it("searches every letter, in German or English, with ae/oe/ue for umlauts", () => {
    expect(visibleRows(rows, { ...NO_A1_BROWSE, letter: "B", query: "apple" }).map((r) => r.de)).toEqual(["Apfel"]);
    expect(visibleRows(rows, { ...NO_A1_BROWSE, query: "buecher" }).map((r) => r.de)).toEqual(["Buch"]);
    expect(visibleRows(rows, { ...NO_A1_BROWSE, query: "BÜCHER" }).map((r) => r.de)).toEqual(["Buch"]);
  });
});

describe("filterRows", () => {
  const rows = [
    row("Bank", { type: "noun", theme: "city-places" }),
    row("bauen", { type: "verb", theme: "home" }),
    row("Bis bald", { type: "phrase", theme: "communication", lemma: null }),
  ];
  const nothingSaved = () => false;

  it("filters by type and theme", () => {
    expect(filterRows(rows, { ...NO_A1_BROWSE, type: "verb" }, nothingSaved).map((r) => r.de)).toEqual(["bauen"]);
    expect(filterRows(rows, { ...NO_A1_BROWSE, theme: "communication" }, nothingSaved).map((r) => r.de)).toEqual(["Bis bald"]);
  });

  it("shows only what is not known yet", () => {
    const isKnown = (r: A1Row) => r.de === "bauen";
    expect(filterRows(rows, { ...NO_A1_BROWSE, isUnknownOnly: true }, nothingSaved, isKnown).map((r) => r.de)).toEqual(["Bank", "Bis bald"]);
  });

  it("shows only words not saved yet, and leaves out phrases, which cannot be saved", () => {
    const isSaved = (r: A1Row) => r.de === "Bank";
    expect(filterRows(rows, { ...NO_A1_BROWSE, isUnsavedOnly: true }, isSaved).map((r) => r.de)).toEqual(["bauen"]);
  });
});

describe("address bar", () => {
  const letters = ["A", "B", "Z"];

  it("reads the choices and ignores anything unknown", () => {
    expect(parseA1Browse({ letter: "b", type: "verb", theme: "home", saved: "no", q: "geh" }, letters)).toEqual({
      letter: "B",
      query: "geh",
      type: "verb",
      theme: "home",
      isUnsavedOnly: true,
      isUnknownOnly: false,
    });
    expect(parseA1Browse({ letter: "Q", type: "spaceship", theme: "mars" }, letters)).toEqual({ ...NO_A1_BROWSE, letter: "A" });
  });

  it("writes back only what is set", () => {
    expect(a1BrowseParams({ ...NO_A1_BROWSE, letter: "Z" })).toEqual({ letter: "Z" });
    expect(a1BrowseParams({ ...NO_A1_BROWSE, letter: "B", type: "noun", isUnsavedOnly: true })).toEqual({ letter: "B", type: "noun", saved: "no" });
  });

  it("names the filters that are on", () => {
    expect(appliedA1Filters({ ...NO_A1_BROWSE, type: "phrase", theme: "food-drink" }).map((f) => f.label)).toEqual(["Phrases", "Food & drink"]);
  });
});
