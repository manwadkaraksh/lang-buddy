import type { Course, CourseModule } from "./course-schema";

/** A learner's saved progress on one lesson, as the course path needs it (camelCase; the database row is snake_case). */
export type LessonProgress = {
  lessonId: string;
  status: "started" | "completed";
  lastStepId: string | null;
  score: number | null;
  bestScore: number | null;
  updatedAt: string | null;
};

export type LessonStatus = "locked" | "available" | "started" | "completed";

/** Extras (a1-e1) and a module's exam practice (a2-p1, last in its module) are not in the playlist: optional, never blocking the next lesson. */
export function isExtraLesson(lessonId: string): boolean {
  return /-[ep]\d+$/.test(lessonId);
}

/**
 * Lesson 0 ("How German sounds", a1-00) is a recommended start, not a requirement: it never blocks Lesson 1 or the module's
 * checkpoint, and it stops being offered as "next" once the learner has begun a later lesson.
 */
export function isOptionalLesson(lessonId: string): boolean {
  return /-00$/.test(lessonId);
}

export type LessonEntry = {
  lessonId: string;
  moduleId: string;
  /** Position in the whole course, from 0. */
  index: number;
  isExtra: boolean;
  /** Recommended but skippable (lesson 0). */
  isOptional: boolean;
  status: LessonStatus;
  progress: LessonProgress | null;
};

export type ModuleStatus = "done" | "in-progress" | "start-here" | "later";

export type ModuleEntry = {
  module: CourseModule;
  /** 1 for the first module. */
  number: number;
  lessons: LessonEntry[];
  /** Lessons completed, extras included. */
  completed: number;
  total: number;
  /** All the main (non-extra) lessons are done: the checkpoint is reached. */
  isComplete: boolean;
  status: ModuleStatus;
};

export type CoursePath = {
  modules: ModuleEntry[];
  lessons: LessonEntry[];
  completed: number;
  total: number;
  /** The first lesson in course order that is open and not finished, or null when the whole course is done. */
  next: LessonEntry | null;
};

/**
 * Works out the whole course map from `course.json` and the learner's progress rows.
 *
 * A main lesson opens when the previous main lesson is completed (the first lesson is always open; optional lesson 0 is skipped over). An extra opens when
 * the main lesson it follows is completed, but never blocks the next main lesson. A lesson the learner has already
 * started or completed is never shown as locked, even if the course order changed afterwards.
 */
export function buildCoursePath(course: Course, progress: LessonProgress[]): CoursePath {
  const byLesson = new Map(progress.map((row) => [row.lessonId, row]));
  const ids = course.modules.flatMap((module) => module.lessonIds.map((lessonId) => ({ lessonId, moduleId: module.id })));

  let lastMainCompleted = true; // "the previous main lesson is completed": nothing precedes the first lesson
  let index = 0;
  const lessons: LessonEntry[] = ids.map(({ lessonId, moduleId }) => {
    const row = byLesson.get(lessonId) ?? null;
    const isExtra = isExtraLesson(lessonId);
    const isOptional = isOptionalLesson(lessonId);
    let status: LessonStatus;
    if (row?.status === "completed") status = "completed";
    else if (row) status = "started";
    else status = lastMainCompleted ? "available" : "locked";
    if (!isExtra && !isOptional) lastMainCompleted = row?.status === "completed";
    return { lessonId, moduleId, index: index++, isExtra, isOptional, status, progress: row };
  });

  const modules: ModuleEntry[] = course.modules.map((module, i) => {
    const entries = lessons.filter((lesson) => lesson.moduleId === module.id);
    const completed = entries.filter((lesson) => lesson.status === "completed").length;
    const main = entries.filter((lesson) => !lesson.isExtra && !lesson.isOptional);
    const isComplete = main.length > 0 && main.every((lesson) => lesson.status === "completed");
    const touched = entries.some((lesson) => lesson.status === "started" || lesson.status === "completed");
    const firstOpen = entries.some((lesson) => lesson.status === "available");
    const status: ModuleStatus = isComplete ? "done" : touched ? "in-progress" : firstOpen ? "start-here" : "later";
    return { module, number: i + 1, lessons: entries, completed, total: entries.length, isComplete, status };
  });

  // An optional lesson is offered first, until the learner has started anything after it.
  const hasBegunLater = (lesson: LessonEntry) => lessons.some((other) => other.index > lesson.index && (other.status === "started" || other.status === "completed"));
  const next =
    lessons.find(
      (lesson) => (lesson.status === "available" || lesson.status === "started") && !(lesson.isOptional && lesson.status === "available" && hasBegunLater(lesson)),
    ) ?? null;
  return { modules, lessons, completed: lessons.filter((l) => l.status === "completed").length, total: lessons.length, next };
}

/** The step to open a lesson at: the saved step if it still exists in the lesson, otherwise the start. */
export function resumeStepIndex(stepIds: string[], lastStepId: string | null): number {
  if (!lastStepId) return 0;
  const index = stepIds.indexOf(lastStepId);
  return index < 0 ? 0 : index;
}
