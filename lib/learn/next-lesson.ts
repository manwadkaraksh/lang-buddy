import { buildCoursePath, type LessonProgress } from "@/lib/content/course-progress";
import { getCourse, getLesson } from "@/lib/content/load";
import type { LevelId } from "@/lib/content/levels";

/** The lesson Today offers: the first open lesson that is not finished. */
export type NextLesson = {
  id: string;
  number: string;
  title: string;
  goal: string;
  minutes: number;
  /** "started" means the learner has begun it and will pick up where they left off. */
  status: "available" | "started";
  /** True for an extra, which is optional. */
  isExtra: boolean;
};

/** The next lesson in the learner's level, or null when that course is done (or the lesson file is missing). */
export function nextLessonFor(progress: LessonProgress[], level?: LevelId): NextLesson | null {
  const entry = buildCoursePath(getCourse(level), progress).next;
  const lesson = entry ? getLesson(entry.lessonId) : null;
  if (!entry || !lesson || entry.status === "locked" || entry.status === "completed") return null;
  return { id: lesson.id, number: lesson.number, title: lesson.title, goal: lesson.goal, minutes: lesson.minutes, status: entry.status, isExtra: entry.isExtra };
}
