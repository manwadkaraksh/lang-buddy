import { WEEKLY_GOAL_DAYS } from "@/lib/progress/config";

// What the daily-goal step tells a learner about their pace (PRD 8.15). Every number comes from the real course (the minutes written in
// the lesson files) and the weekly goal, so nothing on screen is a promise the app cannot keep.

/** The lesson where the learner first orders at a bakery ("One coffee, one pretzel"); the milestone the pace card names. */
export const BAKERY_LESSON_ID = "a1-26";

/** Monday to Sunday, as shown under the bars. */
export const WEEK_DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;

/** Which days of the week are drawn as practice days: as many as the weekly goal asks for, with Thursday and Sunday as the rest days. */
export const PRACTICE_DAY_INDEXES: readonly number[] = [0, 1, 2, 4, 5];

export type PaceInput = {
  /** Minutes of every lesson in the course, optional warm-up included. */
  totalMinutes: number;
  /** Minutes from the first lesson up to and including the bakery lesson. */
  minutesToBakery: number;
};

export type Pace = { bakeryWeeks: number; courseWeeks: number };

/** Adds up lesson minutes in course order. The bakery total stops at (and includes) the bakery lesson; it is the full total if that lesson is missing. */
export function buildPaceInput(lessons: { id: string; minutes: number }[]): PaceInput {
  let totalMinutes = 0;
  let minutesToBakery = 0;
  let reachedBakery = false;
  for (const lesson of lessons) {
    totalMinutes += lesson.minutes;
    if (!reachedBakery) minutesToBakery += lesson.minutes;
    if (lesson.id === BAKERY_LESSON_ID) reachedBakery = true;
  }
  return { totalMinutes, minutesToBakery };
}

/** Whole weeks needed to get through some minutes of lessons at a daily goal, practising on the weekly goal's number of days. Rounded up, at least one. */
export function weeksFor(minutes: number, dailyGoalMinutes: number, daysPerWeek: number = WEEKLY_GOAL_DAYS): number {
  if (dailyGoalMinutes <= 0 || daysPerWeek <= 0) return 1;
  return Math.max(1, Math.ceil(minutes / (dailyGoalMinutes * daysPerWeek)));
}

export function paceFor(input: PaceInput, dailyGoalMinutes: number): Pace {
  return {
    bakeryWeeks: weeksFor(input.minutesToBakery, dailyGoalMinutes),
    courseWeeks: weeksFor(input.totalMinutes, dailyGoalMinutes),
  };
}

export function weeksText(weeks: number): string {
  return weeks === 1 ? "1 week" : `${weeks} weeks`;
}
