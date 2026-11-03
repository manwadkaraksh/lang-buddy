import { describe, expect, it } from "vitest";
import type { VocabularyEntry, VocabularyItem } from "@/lib/content/vocabulary-schema";
import { PERSONS, pronounOf, pronounQuestion } from "@/lib/quiz/a1-pronouns";
import { a1Formats, buildA1Question, buildA1Quiz, distractors, type A1Source } from "@/lib/quiz/a1-questions";
import { isKnown, orderForRound, pickA1Round, type A1Progress } from "@/lib/quiz/a1-select";
import type { A1Type } from "@/lib/vocabulary/browse";

const fixed = () => 0.42;

function entry(lemma: string, partOfSpeech: VocabularyEntry["partOfSpeech"], extra: Partial<VocabularyEntry> = {}): VocabularyEntry {
  return {
    lemma,
    article: null,
    plural: null,
    partOfSpeech,
    english: "",
    forms: [lemma],
    note: null,
    tags: [],
    senses: [{ meaning: "", hint: null, german: `Beispiel mit ${lemma}.`, english: `Example with ${lemma}.`, focus: lemma }],
    inflections: [],
    ...extra,
  };
}

function source(de: string, en: string, type: A1Type, extra: { item?: Partial<VocabularyItem>; entry?: Partial<VocabularyEntry> } = {}): A1Source {
  const partOfSpeech = type === "other" ? "adverb" : type === "phrase" ? "other" : type;
  return {
    item: {
      id: `w.${de.toLowerCase().replace(/[^a-z]+/g, "-")}`,
      de,
      kind: type === "phrase" ? "phrase" : "word",
      en,
      firstLesson: null,
      source: "lesson",
      theme: "everyday-words",
      ...(type === "phrase" ? { phrase: { use: "when you leave for a short time", german: `${de}, Anna!`, english: `${en}, Anna!` } } : { spelling: de.toLowerCase(), entry: { lemma: de, partOfSpeech } }),
      ...extra.item,
    },
    entry: type === "phrase" ? null : entry(de, partOfSpeech, extra.entry),
    gap: null,
    type,
  };
}

const nouns = [
  source("Bahnhof", "station", "noun", { item: { article: "der", plural: "Bahnhöfe" } }),
  source("Bank", "bench, bank", "noun", { item: { article: "die", plural: "Banken" } }),
  source("Zug", "train", "noun", { item: { article: "der", plural: "Züge" } }),
  source("Brot", "bread", "noun", { item: { article: "das", plural: "Brote" } }),
  source("Apfel", "apple", "noun", { item: { article: "der", plural: "Äpfel" } }),
];

describe("pronouns", () => {
  it("knows only the forms that mean one thing", () => {
    expect(pronounOf("ihn")).toMatchObject({ case: "accusative" });
    expect(pronounOf("mir")).toMatchObject({ case: "dative" });
    expect(pronounOf("er")).toMatchObject({ case: null });
    // uns is both accusative and dative, so either case is asked; sie and ihr have several meanings: asked about as words instead.
    expect(pronounOf("uns")).toMatchObject({ case: null });
    expect(pronounOf("sie")).toBeNull();
    expect(pronounOf("ihr")).toBeNull();
  });

  it("always gives three different wrong options, none of them the answer", () => {
    for (const person of PERSONS) {
      for (const asked of ["accusative", "dative"] as const) {
        const question = pronounQuestion(person, asked, fixed);
        expect(question.wrong).toHaveLength(3);
        expect(new Set(question.wrong).size).toBe(3);
        expect(question.wrong).not.toContain(question.answer);
        expect(question.sentence).toContain("___");
        for (const option of question.wrong) expect(question.optionNotes[option]).toBeTruthy();
      }
    }
  });

  it("uses the right case for the verb", () => {
    expect(pronounQuestion(PERSONS[2], "accusative", fixed).answer).toBe("ihn");
    expect(pronounQuestion(PERSONS[2], "dative", fixed).answer).toBe("ihm");
  });
});

describe("distractors", () => {
  it("takes words of the same type whose meaning is clearly different", () => {
    const wrong = distractors(nouns[0], [...nouns, source("Bahnsteig", "platform at the station", "noun")], fixed);
    expect(wrong).toHaveLength(3);
    expect(wrong.map((s) => s.item.de)).not.toContain("Bahnhof");
    // "platform at the station" shares "station" with the answer, so it could be read as right.
    expect(wrong.map((s) => s.item.de)).not.toContain("Bahnsteig");
  });
});

describe("formats", () => {
  it("asks nouns about their article and plural, and plural-only words not", () => {
    expect(a1Formats(nouns[0])).toEqual(expect.arrayContaining(["article", "plural", "meaning", "translate"]));
    const shoes = source("Schuhe", "shoes", "noun", { item: { article: "die" } });
    expect(a1Formats(shoes)).not.toContain("article");
  });

  it("asks verbs for their er/sie/es form when there are enough other forms", () => {
    const fahren = source("fahren", "to drive", "verb", {
      entry: { forms: ["fahren", "fahre", "fährst", "fährt", "gefahren"], inflections: [{ label: "Present", value: "fährt" }] },
    });
    expect(a1Formats(fahren)).toContain("verb_form");
    const question = buildA1Question("q", fahren, "verb_form", [fahren], fixed);
    expect(question).toMatchObject({ kind: "a1_choice", answer: "fährt" });
    if (question?.kind === "a1_choice") {
      expect(question.options).toHaveLength(4);
      expect(question.options.filter((option) => option === "fährt")).toHaveLength(1);
    }
  });

  it("asks phrases what you say", () => {
    const phrases = [source("Bis bald", "see you soon", "phrase"), source("Danke", "thank you", "phrase"), source("Hallo", "hello", "phrase"), source("Tschüss", "bye", "phrase")];
    const question = buildA1Question("q", phrases[0], "situation", phrases, fixed);
    expect(question).toMatchObject({ kind: "a1_choice", label: "What do you say?", answer: "Bis bald" });
    if (question?.kind === "a1_choice") expect(question.prompt).toBe("What do you say when you leave for a short time?");
  });
});

describe("buildA1Quiz", () => {
  it("mixes formats and always shows what the word means", () => {
    const questions = buildA1Quiz(nouns.slice(0, 4), nouns, fixed);
    expect(questions).toHaveLength(4);
    expect(new Set(questions.map((q) => q.a1?.format)).size).toBeGreaterThan(1);
    for (const question of questions) {
      expect(question.a1).toMatchObject({ english: expect.any(String), german: expect.any(String) });
      expect(question.a1?.example?.german).toBeTruthy();
    }
  });

  it("files answers under the grammar point", () => {
    const article = buildA1Question("q", nouns[0], "article", nouns, fixed);
    const plural = buildA1Question("q", nouns[0], "plural", nouns, fixed);
    expect(article?.topic).toBe("Articles");
    expect(plural?.topic).toBe("Plurals");
  });
});

describe("choosing words", () => {
  const candidates = [
    { id: "w.a", type: "noun" as const, theme: "home" as const },
    { id: "w.b", type: "noun" as const, theme: "home" as const },
    { id: "w.c", type: "verb" as const, theme: "home" as const },
    { id: "w.d", type: "verb" as const, theme: "food-drink" as const },
    { id: "w.e", type: "phrase" as const, theme: "communication" as const },
  ];
  const now = new Date("2026-11-03T12:00:00Z");
  const row = (itemId: string, due: string, correctStreak: number, state = 1): A1Progress => ({ itemId, due, state, reps: 1, correctStreak });

  it("asks what is due first, then what was missed, then new words in list order", () => {
    const progress = new Map([
      ["w.d", row("w.d", "2026-11-01T00:00:00Z", 1)],
      ["w.b", row("w.b", "2026-11-05T00:00:00Z", 0)],
      ["w.a", row("w.a", "2026-11-09T00:00:00Z", 2, 2)],
    ]);
    expect(orderForRound(candidates, progress, now).map((c) => c.id)).toEqual(["w.d", "w.b", "w.c", "w.e", "w.a"]);
  });

  it("keeps a round to its type or theme", () => {
    expect(pickA1Round(candidates, new Map(), { kind: "type", type: "verb" }, 10, now, fixed).sort()).toEqual(["w.c", "w.d"]);
    expect(pickA1Round(candidates, new Map(), { kind: "theme", theme: "home" }, 10, now, fixed).sort()).toEqual(["w.a", "w.b", "w.c"]);
  });

  it("counts a word as known after two right answers in a row in long-term review", () => {
    expect(isKnown(row("w.a", "2026-11-09T00:00:00Z", 2, 2))).toBe(true);
    expect(isKnown(row("w.a", "2026-11-09T00:00:00Z", 1, 2))).toBe(false);
    expect(isKnown(row("w.a", "2026-11-09T00:00:00Z", 2, 1))).toBe(false);
    expect(isKnown(undefined)).toBe(false);
  });
});
