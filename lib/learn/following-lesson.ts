import { isExtraLesson, isOptionalLesson } from "@/lib/content/course-progress";

const isMainLesson = (id: string) => !isExtraLesson(id) && !isOptionalLesson(id);
import { getCourse, getCourseOf, getLesson } from "@/lib/content/load";

/** What the Done screen offers after a lesson: the next main lesson, and the module checkpoint if this lesson ends a module. */
export type FollowingLesson = {
  /** The next main lesson in course order, or null after the last lesson of the course. */
  next: { id: string; number: string; title: string; minutes: number; startsModule: string | null } | null;
  /** Set when this was the last main lesson of its module: the module and its real-world task. */
  finishedModule: { title: string; task: string } | null;
};

/**
 * The next main lesson after `lessonId`. It is always open once this lesson is completed: a main lesson opens after the
 * main lesson before it, and an extra is only reachable after its own main lesson. Extras are never offered as "next".
 */
export function followingLesson(lessonId: string): FollowingLesson {
  const modules = (getCourseOf(lessonId) ?? getCourse()).modules;
  const order = modules.flatMap((module) => module.lessonIds);
  const here = order.indexOf(lessonId);
  const nextId = order.slice(here + 1).find(isMainLesson) ?? null;
  const nextLesson = nextId ? getLesson(nextId) : null;
  const ownModule = modules.find((module) => module.lessonIds.includes(lessonId));
  const lastMainOfModule = ownModule ? ownModule.lessonIds.filter(isMainLesson).at(-1) : undefined;
  const nextModule = nextId ? modules.find((module) => module.lessonIds.includes(nextId)) : undefined;
  return {
    next: nextLesson
      ? { id: nextLesson.id, number: nextLesson.number, title: nextLesson.title, minutes: nextLesson.minutes, startsModule: nextModule && nextModule.id !== ownModule?.id ? nextModule.title : null }
      : null,
    finishedModule: ownModule && lastMainOfModule === lessonId ? { title: ownModule.title, task: ownModule.task } : null,
  };
}
