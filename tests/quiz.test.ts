import { describe, expect, it } from "vitest";
import { buildQuestions, eligibleKinds, planQuestions, type ClaudeQuestion } from "@/lib/quiz/build-questions";
import { isPluralCorrect } from "@/lib/quiz/check-plural";
import { gradeReview } from "@/lib/quiz/grade";
import { selectQuizWords } from "@/lib/quiz/select-words";
import type { SavedWord } from "@/lib/words/snapshot";

const NOW = Date.parse("2026-10-20T12:00:00Z");
const day = 24 * 60 * 60 * 1000;
let counter = 0;

function word(lemma: string, overrides: Partial<SavedWord> = {}): SavedWord {
  counter += 1;
  return {
    id: `00000000-0000-4000-8000-${String(counter).padStart(12, "0")}`,
    entryId: null,
    german: lemma,
    lemma,
    article: null,
    plural: null,
    partOfSpeech: "noun",
    english: `meaning of ${lemma}`,
    example: null,
    source: "chat",
    createdAt: new Date(NOW - 30 * day).toISOString(),
    review: null,
    forms: [],
    ...overrides,
  };
}

const review = (dueOffsetDays: number): NonNullable<SavedWord["review"]> => ({
  due: new Date(NOW + dueOffsetDays * day).toISOString(),
  stability: 4,
  difficulty: 5,
  elapsedDays: 1,
  scheduledDays: 4,
  learningSteps: 0,
  reps: 2,
  lapses: 0,
  state: 2,
  lastReview: new Date(NOW - day).toISOString(),
});

describe("selectQuizWords", () => {
  it("puts due words first, the longest overdue first", () => {
    const late = word("Spät", { review: review(-5) });
    const earlier = word("Früh", { review: review(-1) });
    const later = word("Später", { review: review(10) });
    expect(selectQuizWords([later, earlier, late], new Map(), 3, NOW).map((w) => w.lemma)).toEqual([
      "Spät",
      "Früh",
      "Später",
    ]);
  });

  it("then words with the most wrong answers, then the newest", () => {
    const a = word("A", { review: review(5), createdAt: new Date(NOW - 3 * day).toISOString() });
    const b = word("B", { review: review(5), createdAt: new Date(NOW - 2 * day).toISOString() });
    const c = word("C", { review: review(5), createdAt: new Date(NOW - 1 * day).toISOString() });
    const wrong = new Map([
      [a.id, 1],
      [b.id, 3],
    ]);
    expect(selectQuizWords([a, b, c], wrong, 3, NOW).map((w) => w.lemma)).toEqual(["B", "A", "C"]);
  });

  it("treats a word without a card as due from the day it was saved, and stops at the count", () => {
    const words = ["A", "B", "C", "D"].map((lemma) => word(lemma));
    expect(selectQuizWords(words, new Map(), 2, NOW)).toHaveLength(2);
  });
});

describe("gradeReview", () => {
  it("brings a missed word back sooner than a known one", () => {
    const now = new Date(NOW);
    const right = gradeReview(review(0), true, now);
    const wrong = gradeReview(review(0), false, now);
    expect(Date.parse(wrong.due)).toBeLessThan(Date.parse(right.due));
    expect(wrong.lapses).toBe(1);
    expect(right.reps).toBe(3);
  });

  it("starts a word that has no card yet", () => {
    expect(gradeReview(null, true, new Date(NOW)).reps).toBe(1);
  });
});

describe("isPluralCorrect", () => {
  it("forgives capitals, spaces and a leading die", () => {
    expect(isPluralCorrect("  bücher ", "Bücher")).toBe(true);
    expect(isPluralCorrect("die Bücher", "Bücher")).toBe(true);
  });
  it("needs the umlaut", () => {
    expect(isPluralCorrect("Bucher", "Bücher")).toBe(false);
    expect(isPluralCorrect("", "Bücher")).toBe(false);
  });
});

describe("planQuestions", () => {
  it("only gives article and plural questions to nouns that have them", () => {
    expect(eligibleKinds(word("gehen", { partOfSpeech: "verb" }))).toEqual(["meaning", "blank"]);
    expect(eligibleKinds(word("Buch", { article: "das", plural: "Bücher" }))).toEqual([
      "meaning",
      "blank",
      "article",
      "plural",
    ]);
    expect(eligibleKinds(word("Milch", { article: "die" }))).toEqual(["meaning", "blank", "article"]);
  });

  it("mixes the kinds", () => {
    const words = Array.from({ length: 8 }, (_, i) => word(`Wort${i}`, { article: "das", plural: "Wörter" }));
    const kinds = new Set(planQuestions(words, () => 0.3).map((q) => q.kind));
    expect(kinds.size).toBe(4);
  });
});

describe("buildQuestions", () => {
  const book = word("Buch", { article: "das", plural: "Bücher", english: "book", forms: ["Buch", "Buches", "Bücher"] });
  const pool = [
    book,
    word("Tisch", { english: "table" }),
    word("Haus", { english: "house" }),
    word("Auto", { english: "car" }),
  ];

  it("builds article and plural questions without Claude", () => {
    const [article, plural] = buildQuestions(
      [
        { word: book, kind: "article" },
        { word: book, kind: "plural" },
      ],
      pool,
      null,
    );
    expect(article).toMatchObject({ kind: "article", answer: "das", topic: "Articles" });
    expect(plural).toMatchObject({ kind: "plural", answer: "Bücher", topic: "Plurals" });
  });

  it("falls back to the learner's other words for meaning when Claude gave nothing", () => {
    const [question] = buildQuestions([{ word: book, kind: "meaning" }], pool, null, () => 0.5);
    if (question.kind !== "meaning") throw new Error("expected a meaning question");
    expect(question.answer).toBe("book");
    expect(question.options).toHaveLength(4);
    expect(new Set(question.options).size).toBe(4);
  });

  it("uses Claude's wrong options but never its idea of the right answer", () => {
    const claude: ClaudeQuestion[] = [
      {
        id: 0,
        sentence: null,
        answer: "novel",
        wrongOptions: ["pen", "BOOK", "Pen", "desk"],
        explanation: "A book.",
        topic: null,
      },
    ];
    const [question] = buildQuestions([{ word: book, kind: "meaning" }], pool, claude, () => 0.5);
    if (question.kind !== "meaning") throw new Error("expected a meaning question");
    expect(question.answer).toBe("book");
    expect(question.options).not.toContain("novel");
    expect(question.options.filter((o) => o.toLowerCase() === "book")).toHaveLength(1);
    expect(question.explanation).toBe("A book.");
  });

  it("keeps a good blank question", () => {
    const claude: ClaudeQuestion[] = [
      {
        id: 0,
        sentence: "Ich lese ein ___.",
        answer: "Buch",
        wrongOptions: ["Bücher", "Tisch", "Haus"],
        explanation: "One book, so singular.",
        topic: "Plurals",
      },
    ];
    const [question] = buildQuestions([{ word: book, kind: "blank" }], pool, claude);
    expect(question).toMatchObject({ kind: "blank", answer: "Buch", topic: "Plurals" });
  });

  it("replaces a blank question whose answer is not a form of the word", () => {
    const claude: ClaudeQuestion[] = [
      {
        id: 0,
        sentence: "Ich lese ein ___.",
        answer: "Heft",
        wrongOptions: ["Bücher", "Tisch", "Haus"],
        explanation: "x",
        topic: "Other",
      },
    ];
    expect(buildQuestions([{ word: book, kind: "blank" }], pool, claude)[0].kind).toBe("meaning");
  });

  it("replaces a blank question with no gap or two gaps", () => {
    for (const sentence of ["Ich lese ein Buch.", "Ich ___ ein ___."]) {
      const claude: ClaudeQuestion[] = [
        { id: 0, sentence, answer: "Buch", wrongOptions: ["Bücher", "Tisch", "Haus"], explanation: "x", topic: "Other" },
      ];
      expect(buildQuestions([{ word: book, kind: "blank" }], pool, claude)[0].kind).toBe("meaning");
    }
  });
});
