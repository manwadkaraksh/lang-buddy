import type { LessonView, ModuleView } from "@/lib/learn/course-view";
import { lessonName } from "@/lib/content/lesson-id";

/** The numbers the module list and the module card show: main lessons only; extras and the optional lesson 0 are counted apart. */
export function moduleCounts(module: ModuleView) {
  const mains = module.lessons.filter((lesson) => !lesson.isExtra && !lesson.isOptional);
  const extras = module.lessons.length - mains.length;
  return { mains: mains.length, extras, mainsDone: mains.filter((lesson) => lesson.status === "completed").length };
}

/** The finished lessons at the start of a module, which the card folds away behind "N lessons done · Show". */
export function foldableLessons(module: ModuleView): LessonView[] {
  const firstOpen = module.lessons.findIndex((lesson) => lesson.status !== "completed");
  return firstOpen === -1 ? module.lessons : module.lessons.slice(0, firstOpen);
}

/** The first sentence of the module's task, for the checkpoint row. */
export function checkpointTitle(task: string): string {
  const first = task.split(/(?<=[.!?])\s/)[0] ?? task;
  return first.replace(/[.!?]$/, "");
}

export function startLabel(lesson: LessonView, short = false): string {
  if (lesson.status === "started") return short ? "Continue" : "Continue lesson";
  if (lesson.status === "completed") return short ? "Review" : "Review lesson";
  return short ? "Start" : "Start lesson";
}

export function lessonLabel(lesson: LessonView): string {
  const state = { locked: "Locked", available: "Ready to start", started: "In progress", completed: "Completed" }[lesson.status];
  return `${lessonName(lesson)}: ${lesson.title}. ${state}.`;
}
