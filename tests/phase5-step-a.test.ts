import { describe, expect, it } from "vitest";
import preview from "@/content/dev/a2-steps-preview.json";
import { buildCoursePath, isExtraLesson } from "@/lib/content/course-progress";
import { Course } from "@/lib/content/course-schema";
import { lessonName } from "@/lib/content/lesson-id";
import { initialPlayerState, playerReducer } from "@/lib/content/player-reducer";
import { Lesson } from "@/lib/content/schema";
import { checkStoredAnswer, scoreFromStored } from "@/lib/learn/saved-answer";

const lesson = Lesson.parse(preview);
const practice = lesson.steps.find((step) => step.type === "practice")!;
if (practice.type !== "practice") throw new Error("the preview needs a practice step");

describe("Practise it", () => {
  it("saves and checks practice answers on the server, but never scores them", () => {
    const [first] = practice.questions;
    expect(checkStoredAnswer(lesson, first.id, { kind: "choice", index: 0 })).toMatchObject({ correct: true });
    expect(scoreFromStored(lesson, { [first.id]: { correct: true } })).toBe(0);
  });

  it("clears only the missed answers for another try", () => {
    const [a, b] = practice.questions;
    let state = initialPlayerState(lesson);
    state = playerReducer(state, { type: "answer", questionId: a.id, given: { kind: "choice", index: 0 } }, lesson);
    state = playerReducer(state, { type: "answer", questionId: b.id, given: { kind: "order", order: [0, 1, 2, 3, 4] } }, lesson);
    state = playerReducer(state, { type: "retryAnswers", questionIds: [b.id] }, lesson);
    expect(Object.keys(state.answers)).toEqual([a.id]);
  });
});

describe("exam practice", () => {
  it("is optional like an extra and is named Exam practice", () => {
    expect(isExtraLesson("a2-p1")).toBe(true);
    expect(isExtraLesson("a2-01")).toBe(false);
    expect(lessonName({ id: "a2-p1", number: "P1" })).toBe("Exam practice");
    expect(lessonName({ id: "a1-e1", number: "E1" })).toBe("Extra E1");
    expect(lessonName({ id: "a2-03", number: "3" })).toBe("Lesson 3");
  });

  it("opens when the module's last lesson is done and never blocks the next module", () => {
    const course = Course.parse({
      id: "a2", level: "A2", levelName: "Elementary", title: "A2",
      modules: [
        { id: "a2-m1", title: "M1", shortTitle: "M1", subtitle: "", description: "", task: "", lessonIds: ["a2-01", "a2-02", "a2-p1"] },
        { id: "a2-m2", title: "M2", shortTitle: "M2", subtitle: "", description: "", task: "", lessonIds: ["a2-03"] },
      ],
    });
    const done = (lessonId: string) => ({ lessonId, status: "completed" as const, lastStepId: null, score: null, bestScore: null, updatedAt: null });
    const path = buildCoursePath(course, [done("a2-01"), done("a2-02")]);
    const status = (id: string) => path.lessons.find((entry) => entry.lessonId === id)?.status;
    expect(status("a2-p1")).toBe("available");
    expect(status("a2-03")).toBe("available");
    expect(path.modules[0].isComplete).toBe(true);
  });
});
