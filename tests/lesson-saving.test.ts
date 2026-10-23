import { describe, expect, it } from "vitest";
import { getLesson } from "@/lib/content/load";
import { allQuestions } from "@/lib/content/player-reducer";
import { lessonWordRows } from "@/lib/learn/lesson-words";
import { answersForPlayer, checkStoredAnswer, GivenSchema, scoreFromStored, MAX_TYPED_CHARS } from "@/lib/learn/saved-answer";
import { weekSentence } from "@/lib/progress/activity";

const lesson = getLesson("a1-01")!;
const questions = allQuestions(lesson);

describe("checking an answer on the server", () => {
  it("marks a choice right or wrong from the lesson's own answer key", () => {
    const choice = questions.find((q) => q.kind === "choice")!;
    if (choice.kind !== "choice") throw new Error("not a choice");
    expect(checkStoredAnswer(lesson, choice.id, { kind: "choice", index: choice.answer })?.correct).toBe(true);
    expect(checkStoredAnswer(lesson, choice.id, { kind: "choice", index: (choice.answer + 1) % choice.options.length })?.correct).toBe(false);
  });

  it("checks typed answers the way the player does (case and a closing punctuation mark do not matter)", () => {
    const typed = questions.find((q) => q.kind === "typed")!;
    if (typed.kind !== "typed") throw new Error("not typed");
    expect(checkStoredAnswer(lesson, typed.id, { kind: "typed", text: `  ${typed.accept[0].toUpperCase()}  ` })?.correct).toBe(true);
    expect(checkStoredAnswer(lesson, typed.id, { kind: "typed", text: "zzz" })?.correct).toBe(false);
  });

  it("does not accept a question that is not in the lesson", () => {
    expect(checkStoredAnswer(lesson, "a1-99.q1", { kind: "choice", index: 0 })).toBeNull();
  });

  it("works out the score from the stored answers, ignoring unknown ids", () => {
    const stored = Object.fromEntries(questions.map((q, i) => [q.id, { correct: i < 5 }]));
    expect(scoreFromStored(lesson, { ...stored, "a1-99.q1": { correct: true } })).toBe(5);
    expect(scoreFromStored(lesson, {})).toBe(0);
  });

  it("limits what the browser may send", () => {
    expect(GivenSchema.safeParse({ kind: "typed", text: "x".repeat(MAX_TYPED_CHARS + 1) }).success).toBe(false);
    expect(GivenSchema.safeParse({ kind: "choice", index: -1 }).success).toBe(false);
    expect(GivenSchema.safeParse({ kind: "other" }).success).toBe(false);
    expect(GivenSchema.safeParse({ kind: "order", order: [1, 0, 2] }).success).toBe(true);
  });

  it("gives the player back only answers for questions that still exist", () => {
    const first = questions[0];
    const restored = answersForPlayer(lesson, { [first.id]: { kind: "choice", index: 1, correct: true }, "a1-01.gone": { kind: "choice", index: 0 }, [questions[1].id]: "junk" });
    expect(Object.keys(restored)).toEqual([first.id]);
  });
});

describe("the words saved from a lesson", () => {
  it("maps word types, leaves out small function words and repeats", () => {
    const rows = lessonWordRows(lesson);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.source === "lesson" && row.lemma === row.german)).toBe(true);
    expect(new Set(rows.map((r) => `${r.lemma}|${r.part_of_speech}`)).size).toBe(rows.length);

    const withNoun = getLesson("a1-47")!;
    const noun = lessonWordRows(withNoun).find((row) => row.german === "Urlaub");
    expect(noun).toMatchObject({ article: "der", part_of_speech: "noun" });

    const small = getLesson("a1-52")!; // mir and dir are "other"
    expect(lessonWordRows(small).some((row) => row.german === "mir")).toBe(false);
    expect(lessonWordRows(getLesson("a1-43")!).find((row) => row.german === "wehtun")?.part_of_speech).toBe("verb");
  });
});

describe("lessons in the weekly sentence", () => {
  it("adds completed lessons and treats a lesson as a way to make a start", () => {
    expect(weekSentence({ days: 4, answers: 38, words: 23, lessons: 2, hasHistory: true })).toBe("This week: 4 days, 38 quiz answers, 23 new words, 2 lessons.");
    expect(weekSentence({ days: 1, answers: 0, words: 0, lessons: 1, hasHistory: true })).toBe("This week: 1 day, 1 lesson.");
    expect(weekSentence({ days: 0, answers: 0, words: 0, lessons: 0, hasHistory: false })).toBe("A lesson, a quiz or a saved word makes a start this week.");
    // Existing callers that do not pass lessons keep working.
    expect(weekSentence({ days: 2, answers: 0, words: 5, hasHistory: true })).toBe("This week: 2 days, 5 new words.");
  });
});
