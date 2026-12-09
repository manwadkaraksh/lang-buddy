import { levelCode, levelOf, type LevelId } from "@/lib/content/levels";

// The courses as the Words and Notes filters need them: every open level's modules with their lessons. Safe for the browser.

export type CourseIndexModule = {
  /** "a2-m1": unique across levels, so it is the Module filter's value. */
  id: string;
  level: LevelId;
  /** 1 to 9, within its level. */
  number: number;
  title: string;
  shortTitle: string;
  lessons: { key: string; number: string; title: string }[];
};
export type CourseIndex = CourseIndexModule[];

/** The levels the index covers, in course order. The Level filter only shows when there are two or more. */
export const levelsIn = (course: CourseIndex): LevelId[] => [...new Set(course.map((module) => module.level))];

/** The module a saved word or a lesson note belongs to ("a2-m1"), from its lesson id and module number; null for anything else. */
export function moduleKeyOf(item: { lessonKey?: string | null; moduleNumber?: number | null }): string | null {
  const level = item.lessonKey ? levelOf(item.lessonKey) : null;
  return level && item.moduleNumber ? `${level}-m${item.moduleNumber}` : null;
}

/** The level of a saved word or a lesson note, from its lesson; null when it does not come from a lesson. */
export const levelKeyOf = (item: { lessonKey?: string | null }): LevelId | null => (item.lessonKey ? levelOf(item.lessonKey) : null);

/** A module in a dropdown: "1. Greetings", with the level first when the learner has more than one ("A2 · 1. Moving in"). */
export function moduleOptionLabel(module: CourseIndexModule, course: CourseIndex): string {
  const name = `${module.number}. ${module.shortTitle}`;
  return levelsIn(course).length > 1 ? `${levelCode(module.level)} · ${name}` : name;
}

/** A module on a filter chip: "A2 · Module 1 · Moving in". */
export const moduleChipLabel = (module: CourseIndexModule): string => `${levelCode(module.level)} · Module ${module.number} · ${module.shortTitle}`;

/** Where a saved word or a lesson note comes from: "A1 · Lesson 12 · Module 2"; null when it is not from a lesson. */
export function lessonTagText(item: { lessonKey?: string | null; lessonNumber?: string | null; moduleNumber?: number | null }): string | null {
  const level = levelKeyOf(item);
  if (!level || !item.lessonNumber || !item.moduleNumber) return null;
  return `${levelCode(level)} · Lesson ${item.lessonNumber} · Module ${item.moduleNumber}`;
}

/** The Module filter's value from a link or an older saved choice: "a2-m1", or a bare number ("3") meaning that A1 module. */
export function parseModuleKey(value: string | undefined): string {
  if (!value) return "all";
  if (/^[a-z]\d-m\d$/.test(value)) return value;
  return /^[1-9]$/.test(value) ? `a1-m${value}` : "all";
}
