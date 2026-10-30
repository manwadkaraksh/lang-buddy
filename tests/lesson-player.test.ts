import { describe, expect, it } from "vitest";
import a101 from "@/content/a1/lessons/a1-01.json";
import { correctAnswerText, isCorrect, normalizeTyped, type Question } from "@/lib/content/check-answer";
import { canContinue, initialPlayerState, playerReducer, stepFraction, type PlayerAction, type PlayerState } from "@/lib/content/player-reducer";
import { Lesson, Question as QuestionSchema } from "@/lib/content/schema";

const lesson = Lesson.parse(a101);
const run = (state: PlayerState, ...actions: PlayerAction[]) => actions.reduce((s, a) => playerReducer(s, a, lesson), state);
const stepIndex = (type: string) => lesson.steps.findIndex((s) => s.type === type);

const choice: Question = { kind: "choice", id: "t.c", q: "?", options: ["a", "b"], answer: 1, why: "" };
const order: Question = { kind: "order", id: "t.o", q: "?", tokens: ["Deutsch", "lerne", "ich"], answer: [2, 1, 0], why: "" };
const typed: Question = { kind: "typed", id: "t.t", q: "?", accept: ["Schönen Tag noch!", "Schönen Tag"], why: "" };

describe("isCorrect", () => {
  it("checks a choice by index", () => {
    expect(isCorrect(choice, { kind: "choice", index: 1 })).toBe(true);
    expect(isCorrect(choice, { kind: "choice", index: 0 })).toBe(false);
  });

  it("needs the exact token order", () => {
    expect(isCorrect(order, { kind: "order", order: [2, 1, 0] })).toBe(true);
    expect(isCorrect(order, { kind: "order", order: [0, 1, 2] })).toBe(false);
    expect(isCorrect(order, { kind: "order", order: [2, 1] })).toBe(false);
  });

  it("ignores case, spaces and closing punctuation when typed", () => {
    expect(isCorrect(typed, { kind: "typed", text: "  schönen   TAG noch " })).toBe(true);
    expect(isCorrect(typed, { kind: "typed", text: "Schönen Tag." })).toBe(true);
  });

  it("ignores commas and shows a gloss only when the lesson gives one", () => {
    const polite: Question = { kind: "typed", id: "t.p", q: "?", accept: ["Ein Wasser, bitte."], why: "" };
    expect(isCorrect(polite, { kind: "typed", text: "ein wasser bitte" })).toBe(true);
    expect(QuestionSchema.parse({ ...polite, id: "a1-01.q1", gloss: "das Wasser = water" }).gloss).toBe("das Wasser = water");
  });

  it("keeps umlauts exact and rejects empty text", () => {
    expect(isCorrect(typed, { kind: "typed", text: "Schonen Tag noch" })).toBe(false);
    expect(isCorrect(typed, { kind: "typed", text: " " })).toBe(false);
  });

  it("rejects an answer of the wrong kind", () => {
    expect(isCorrect(choice, { kind: "typed", text: "b" })).toBe(false);
  });

  it("writes out the answer only for typed and order questions", () => {
    expect(correctAnswerText(choice)).toBeNull();
    expect(correctAnswerText(order)).toBe("Ich lerne Deutsch");
    expect(correctAnswerText(typed)).toBe("Schönen Tag noch!");
    expect(normalizeTyped("Bis morgen!")).toBe("bis morgen");
  });
});

describe("playerReducer", () => {
  it("steps through the moments of the scene before leaving it", () => {
    const scene = stepIndex("dialogue");
    const moments = lesson.steps[scene].type === "dialogue" ? lesson.steps[scene].moments.length : 0;
    let state = initialPlayerState(lesson, scene);
    for (let i = 1; i < moments; i++) state = run(state, { type: "continue" });
    expect(state.stepIndex).toBe(scene);
    expect(state.momentIndex[lesson.steps[scene].id]).toBe(moments - 1);
    expect(run(state, { type: "continue" }).stepIndex).toBe(scene + 1);
  });

  it("goes back through moments, then steps", () => {
    const scene = stepIndex("dialogue");
    const state = run(initialPlayerState(lesson, scene), { type: "continue" }, { type: "back" });
    expect(state.stepIndex).toBe(scene);
    expect(run(state, { type: "back" }).stepIndex).toBe(scene - 1);
    expect(run(initialPlayerState(lesson), { type: "back" }).stepIndex).toBe(0);
  });

  it("blocks Continue only on an unanswered quiz question", () => {
    const quiz = stepIndex("quiz");
    expect(canContinue(lesson, initialPlayerState(lesson, 0))).toBe(true);
    let state = initialPlayerState(lesson, quiz);
    expect(canContinue(lesson, state)).toBe(false);
    state = run(state, { type: "answer", questionId: "a1-01.q1", given: { kind: "choice", index: 0 } });
    expect(canContinue(lesson, state)).toBe(true);
    expect(stepFraction(lesson, state)).toBeCloseTo(1 / 8);
  });

  it("locks an answer once given", () => {
    const state = run(
      initialPlayerState(lesson, stepIndex("quiz")),
      { type: "answer", questionId: "a1-01.q1", given: { kind: "choice", index: 0 } },
      { type: "answer", questionId: "a1-01.q1", given: { kind: "choice", index: 2 } },
    );
    expect(state.answers["a1-01.q1"]).toEqual({ kind: "choice", index: 0 });
  });

  it("reaches the Done screen after the last question", () => {
    const quiz = stepIndex("quiz");
    let state = initialPlayerState(lesson, quiz);
    for (let i = 0; i < 8; i++) state = run(state, { type: "continue" });
    expect(state.stepIndex).toBe(lesson.steps.length);
  });

  it("retakes the quiz with clean answers and replays the scene from the first moment", () => {
    const quiz = stepIndex("quiz");
    const scene = stepIndex("dialogue");
    let state = run(
      initialPlayerState(lesson, lesson.steps.length),
      { type: "setMoment", stepId: lesson.steps[scene].id, index: 3 },
      { type: "answer", questionId: "a1-01.q2", given: { kind: "choice", index: 0 } },
    );
    state = run(state, { type: "retakeQuiz" });
    expect(state.stepIndex).toBe(quiz);
    expect(state.answers).toEqual({});
    state = run(state, { type: "replayScene" });
    expect(state.stepIndex).toBe(scene);
    expect(state.momentIndex[lesson.steps[scene].id]).toBe(0);
  });

  it("records each explored item once", () => {
    const state = run(initialPlayerState(lesson), { type: "explore", stepId: "s", itemId: "x" }, { type: "explore", stepId: "s", itemId: "x" });
    expect(state.explored.s).toEqual(["x"]);
  });
});
