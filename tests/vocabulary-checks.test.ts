import { describe, expect, it } from "vitest";
import { exampleShowsWord } from "@/lib/content/vocabulary-checks";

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
