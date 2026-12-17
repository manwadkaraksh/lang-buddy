import { describe, expect, it } from "vitest";
import { buildCoursePath, isExtraLesson, isOptionalLesson, resumeStepIndex, type LessonProgress } from "@/lib/content/course-progress";
import { getCourse, getLesson } from "@/lib/content/load";
import { initialPlayerState, playerReducer } from "@/lib/content/player-reducer";
import { buildCourseView } from "@/lib/learn/course-view";

const course = getCourse();
const order = course.modules.flatMap((module) => module.lessonIds);

const row = (lessonId: string, status: LessonProgress["status"] = "completed", extra: Partial<LessonProgress> = {}): LessonProgress => ({
  lessonId,
  status,
  lastStepId: null,
  score: null,
  bestScore: null,
  updatedAt: null,
  ...extra,
});
const status = (path: ReturnType<typeof buildCoursePath>, id: string) => path.lessons.find((l) => l.lessonId === id)?.status;

describe("the course map", () => {
  it("opens only the first lesson for a new learner", () => {
    const path = buildCoursePath(course, []);
    expect(path.total).toBe(order.length);
    expect(path.completed).toBe(0);
    expect(status(path, "a1-00")).toBe("available");
    expect(status(path, "a1-01")).toBe("available"); // lesson 0 is recommended, never required
    expect(status(path, "a1-02")).toBe("locked");
    expect(status(path, "a1-65")).toBe("locked");
    expect(path.next?.lessonId).toBe("a1-00");
    expect(path.modules[0].status).toBe("start-here");
    expect(path.modules[1].status).toBe("later");
  });

  it("opens the next lesson when the one before it is completed, across modules", () => {
    const lastOfModuleOne = course.modules[0].lessonIds[course.modules[0].lessonIds.length - 1];
    const upTo = order.slice(0, order.indexOf(lastOfModuleOne) + 1).map((id) => row(id));
    const path = buildCoursePath(course, upTo);
    expect(path.modules[0].isComplete).toBe(true);
    expect(path.modules[0].status).toBe("done");
    expect(status(path, order[order.indexOf(lastOfModuleOne) + 1])).toBe("available");
    expect(path.modules[1].status).toBe("start-here");
  });

  it("treats extras as optional: they open after the lesson before them and never block the next lesson", () => {
    const through38 = order.slice(0, order.indexOf("a1-38") + 1).map((id) => row(id));
    const path = buildCoursePath(course, through38);
    expect(isExtraLesson("a1-e1")).toBe(true);
    expect(isExtraLesson("a1-39")).toBe(false);
    expect(status(path, "a1-e1")).toBe("available");
    expect(status(path, "a1-39")).toBe("available"); // E1 is skipped, 39 is still open
    expect(status(path, "a1-40")).toBe("locked");
  });

  it("treats lesson 0 as recommended but skippable", () => {
    expect(isOptionalLesson("a1-00")).toBe(true);
    expect(isOptionalLesson("a1-01")).toBe(false);
    expect(isOptionalLesson("a1-e1")).toBe(false);
    // Doing it first opens lesson 1 as usual, and the course moves on to lesson 1.
    const after0 = buildCoursePath(course, [row("a1-00")]);
    expect(after0.next?.lessonId).toBe("a1-01");
    // Skipping it: starting lesson 1 means lesson 0 is no longer pushed as "next", and lesson 2 opens after lesson 1.
    const skipped = buildCoursePath(course, [row("a1-01", "started")]);
    expect(skipped.next?.lessonId).toBe("a1-01");
    expect(status(skipped, "a1-00")).toBe("available");
    expect(status(buildCoursePath(course, [row("a1-01")]), "a1-02")).toBe("available");
    // The module is complete without it, and the counts leave it out.
    const throughModuleOne = order.slice(order.indexOf("a1-01"), order.indexOf("a1-08") + 1).map((id) => row(id));
    expect(buildCoursePath(course, throughModuleOne).modules[0].isComplete).toBe(true);
  });

  it("keeps a lesson the learner already started open, and offers it as the next one", () => {
    const path = buildCoursePath(course, [row("a1-01"), row("a1-02", "started"), row("a1-05", "started")]);
    expect(status(path, "a1-05")).toBe("started"); // never shown as locked
    expect(status(path, "a1-03")).toBe("locked"); // 02 is only started
    expect(path.next?.lessonId).toBe("a1-02");
    expect(path.modules[0].status).toBe("in-progress");
  });

  it("has no next lesson once everything is completed", () => {
    const path = buildCoursePath(course, order.map((id) => row(id)));
    expect(path.next).toBeNull();
    expect(path.completed).toBe(order.length);
    expect(path.modules.every((m) => m.status === "done")).toBe(true);
  });
});

describe("resuming", () => {
  it("returns to the saved step when it still exists, otherwise to the start", () => {
    const lesson = getLesson("a1-01")!;
    const ids = lesson.steps.map((s) => s.id);
    expect(resumeStepIndex(ids, ids[3])).toBe(3);
    expect(resumeStepIndex(ids, "a1-01.s.removed")).toBe(0);
    expect(resumeStepIndex(ids, null)).toBe(0);
  });

  it("restores the step, the answers and the ticks into the player, and carries on at the first unanswered question", () => {
    const lesson = getLesson("a1-01")!;
    const quizIndex = lesson.steps.findIndex((s) => s.type === "quiz");
    const quiz = lesson.steps[quizIndex];
    if (quiz.type !== "quiz") throw new Error("no quiz");
    const answers = { [quiz.questions[0].id]: { kind: "choice" as const, index: 0 }, [quiz.questions[1].id]: { kind: "choice" as const, index: 1 } };
    const restored = playerReducer(initialPlayerState(lesson), { type: "restore", stepIndex: quizIndex, answers, tasksDone: [true] }, lesson);
    expect(restored.stepIndex).toBe(quizIndex);
    expect(restored.answers).toEqual(answers);
    expect(restored.quizIndex).toBe(2);
    expect(restored.tasksDone).toHaveLength(lesson.task.checklist.length);
    expect(restored.tasksDone[0]).toBe(true);
  });
});

describe("the course view", () => {
  it("names the lesson to finish first for a locked lesson, and lists the words to learn", () => {
    const view = buildCourseView(course, getLesson, [row("a1-01")]);
    const lessons = view.modules.flatMap((m) => m.lessons);
    const locked = lessons.find((l) => l.id === "a1-03")!;
    expect(locked.status).toBe("locked");
    expect(locked.lockedBy).toEqual({ number: "2", title: getLesson("a1-02")!.title });
    const first = lessons.find((l) => l.id === "a1-02")!;
    expect(first.status).toBe("available");
    expect(first.words.length).toBeGreaterThan(0);
    expect(first.questionCount).toBe(8);
    expect(view.nextLessonId).toBe("a1-02");
    expect(view.completed).toBe(1);
  });

  it("leaves out modules with no lessons yet, so a level being built shows only its ready modules", () => {
    const full = getCourse("a2");
    // A2 is now finished, so pretend its last module is not built yet
    const a2 = { ...full, modules: full.modules.map((m, i) => (i === full.modules.length - 1 ? { ...m, lessonIds: [] } : m)) };
    const ready = a2.modules.filter((m) => m.lessonIds.length > 0);
    expect(ready.length).toBeLessThan(a2.modules.length);
    const view = buildCourseView(a2, getLesson, [], "priya");
    expect(view.modules.map((m) => m.id)).toEqual(ready.map((m) => m.id));
    expect(view.modules.every((m) => m.lessons.length > 0)).toBe(true);
    expect(view.modules[0].number).toBe(1);
  });
});
