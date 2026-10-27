import { describe, expect, it } from "vitest";
import {
  articleExplanation,
  articleOptionNotes,
  genderRule,
  pluralExplanation,
  pluralMiss,
  pluralPattern,
} from "@/lib/quiz/explain-noun";

describe("genderRule", () => {
  it("gives the ending rule only when it agrees with the saved article", () => {
    expect(genderRule("Wohnung", "die")).toMatch(/-ung/);
    expect(genderRule("Brötchen", "das")).toMatch(/-chen/);
    expect(genderRule("Wohnung", "der")).toBeNull();
  });

  it("knows days, months and seasons are masculine", () => {
    expect(genderRule("Sommer", "der")).toMatch(/masculine/);
    expect(genderRule("Montag", "die")).toBeNull();
  });

  it("does not treat a short word that merely ends the same way as a rule", () => {
    expect(genderRule("Ei", "das")).toBeNull();
  });
});

describe("articleExplanation and articleOptionNotes", () => {
  it("states the answer, the plural and the rule", () => {
    expect(articleExplanation("Wohnung", "die", "Wohnungen")).toBe(
      "It is die Wohnung, plural: die Wohnungen. Nouns ending in -ung are almost always feminine (die).",
    );
  });

  it("tells the learner to learn the article with the word when there is no rule", () => {
    expect(articleExplanation("Tisch", "der", "Tische")).toContain("learn Tisch together with its article");
  });

  it("explains each wrong article", () => {
    const notes = articleOptionNotes("Tisch", "der");
    expect(Object.keys(notes).sort()).toEqual(["das", "die"]);
    expect(notes.die).toContain("masculine");
    expect(notes.die).toContain("die goes with feminine nouns and with every plural");
  });
});

describe("pluralPattern", () => {
  it.each([
    ["Frau", "Frauen", "en"],
    ["Lampe", "Lampen", "n"],
    ["Lehrerin", "Lehrerinnen", "nen"],
    ["Tisch", "Tische", "e"],
    ["Hund", "Hunde", "e"],
    ["Stadt", "Städte", "umlaut-e"],
    ["Buch", "Bücher", "umlaut-er"],
    ["Kind", "Kinder", "er"],
    ["Mutter", "Mütter", "umlaut"],
    ["Lehrer", "Lehrer", "same"],
    ["Auto", "Autos", "s"],
  ])("%s -> %s is %s", (singular, plural, expected) => {
    expect(pluralPattern(singular, plural)).toBe(expected);
  });

});

describe("pluralExplanation and pluralMiss", () => {
  it("names the pattern", () => {
    expect(pluralExplanation("das Buch", "Buch", "Bücher")).toBe(
      "The plural of das Buch is die Bücher. This one adds -er and puts an umlaut on the vowel. Neuter nouns that add -er take an umlaut on a, o or u.",
    );
  });

  it("points at a missing umlaut, the singular, or the ending", () => {
    expect(pluralMiss("Bucher", "Buch", "Bücher")).toMatch(/umlaut/);
    expect(pluralMiss("Buch", "Buch", "Bücher")).toMatch(/singular/);
    expect(pluralMiss("Buche", "Buch", "Bücher")).toBeNull();
    expect(pluralMiss("Tischen", "Tisch", "Tische")).toMatch(/ending/);
  });

  it("says nothing for a right answer", () => {
    expect(pluralMiss("Bücher", "Buch", "Bücher")).toBeNull();
  });
});
