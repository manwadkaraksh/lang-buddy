import { describe, expect, it } from "vitest";
import { checkGap, exampleShowsWord, isFormOf } from "@/lib/content/vocabulary-checks";

describe("exampleShowsWord", () => {
  it.each([
    ["Das Essen ist gut.", "Essen"],
    ["Ich esse einen Apfel.", "esse"],
    ["Ich stehe um sieben Uhr auf.", "stehe auf"],
    ["Ich rufe dich morgen an.", "rufe ... an"],
    ["Bitte geben Sie Ihren Mantel hier ab.", "geben Sie ... ab"],
  ])("finds the word in %s", (german, focus) => {
    expect(exampleShowsWord(german, focus)).toBe(true);
  });

  it("does not count part of a longer word", () => {
    expect(exampleShowsWord("Ich gehe nach Hause.", "geht")).toBe(false);
    expect(exampleShowsWord("Im Chemie-Praktikum lernen wir viel.", "Praktikum")).toBe(false);
  });

  it("needs a word to look for", () => {
    expect(exampleShowsWord("Ich bin müde.", null)).toBe(false);
  });
});

describe("isFormOf", () => {
  const fahren = { lemma: "fahren", plural: null, forms: ["fahre", "fährst", "fährt", "gefahren"], inflections: [{ value: "ist gefahren" }] };
  const kind = { lemma: "Kind", plural: "Kinder", forms: ["Kind", "Kinder"], inflections: [{ value: "Kinder" }] };
  const aufstehen = { lemma: "aufstehen", plural: null, forms: ["aufstehen"], inflections: [{ value: "steht auf" }, { value: "ist aufgestanden" }] };

  it("accepts listed forms, grid words and endings", () => {
    expect(isFormOf("fährt", fahren)).toBe(true);
    expect(isFormOf("Kindern", kind)).toBe(true);
    expect(isFormOf("steht", aufstehen)).toBe(true);
    expect(isFormOf("ziehe", { lemma: "anziehen", plural: null, forms: ["anziehen"], inflections: [{ value: "zieht sich an" }] })).toBe(true);
    expect(isFormOf("schönen", { lemma: "schön", plural: null, forms: [], inflections: [] })).toBe(true);
  });

  it("rejects a different word", () => {
    expect(isFormOf("geht", fahren)).toBe(false);
    expect(isFormOf("Hund", kind)).toBe(false);
  });
});

describe("checkGap", () => {
  const brot = { lemma: "Brot", plural: "Brote", forms: ["Brot", "Brote"], inflections: [], senses: [{ german: "Ich esse Brot." }] };
  const good = {
    sentence: "Ich kaufe ein ___ beim Bäcker.",
    answer: "Brot",
    wrong: [
      { option: "Buch", whyNot: "Buch means book." },
      { option: "Auto", whyNot: "Auto means car." },
      { option: "Bett", whyNot: "Bett means bed." },
    ],
  };

  it("passes a good question", () => {
    expect(checkGap(good, brot)).toEqual([]);
  });

  it("catches the usual mistakes", () => {
    expect(checkGap({ ...good, sentence: "Ich kaufe Brot." }, brot)).toContain("the sentence has 0 gaps");
    expect(checkGap({ ...good, answer: "Kuchen" }, brot)).toContain('"Kuchen" is not a form of Brot');
    expect(checkGap({ ...good, wrong: [...good.wrong.slice(0, 2), { option: "Brote", whyNot: "plural" }] }, brot)[0]).toMatch(/forms of the word/);
    expect(checkGap({ ...good, sentence: "Ich esse ___." }, brot)).toContain("the sentence is the card's own example");
  });
});
