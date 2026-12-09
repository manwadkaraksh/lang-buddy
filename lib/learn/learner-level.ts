import "server-only";
import { buildCoursePath, type LessonProgress } from "@/lib/content/course-progress";
import { DEFAULT_LEVEL, levelCode, levelFromProfile, type LevelId } from "@/lib/content/levels";
import { getCourse, getOpenLevels } from "@/lib/content/load";

/**
 * The level the learner is working in: the one saved on their profile when it is open, otherwise A1. A level saved while it
 * was open in development, or a course taken back out of production, falls back to A1 instead of showing an empty course.
 */
export function resolveLevel(saved: string | null | undefined, openLevels: LevelId[] = getOpenLevels()): LevelId {
  const level = levelFromProfile(saved);
  return level && openLevels.includes(level) ? level : DEFAULT_LEVEL;
}

/** One row of the level menu on Learn: plain data for the browser. */
export type LevelOption = {
  id: LevelId;
  /** "A2" */
  code: string;
  /** "Elementary" */
  name: string;
  completed: number;
  total: number;
};

/** The open levels with the learner's progress in each, in course order. */
export function levelOptions(progress: LessonProgress[], openLevels: LevelId[] = getOpenLevels()): LevelOption[] {
  return openLevels.map((id) => {
    const course = getCourse(id);
    const path = buildCoursePath(course, progress);
    return { id, code: levelCode(id), name: course.levelName, completed: path.completed, total: path.total };
  });
}
