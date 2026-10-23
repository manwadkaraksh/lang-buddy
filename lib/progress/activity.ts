// Days, streak, weekly goal and the sentences about them (PRD 8.12). Pure code with tests.
// A "date" here is a plain "YYYY-MM-DD" in the learner's own time zone.

import { WEEKLY_GOAL_DAYS } from "@/lib/progress/config";

const DAY = 24 * 60 * 60 * 1000;

const toUtc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The calendar date in a time zone at a moment, for example "2026-10-20". */
export function localDate(timeZone: string, at: number = Date.now()): string {
  // The "en-CA" locale writes dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

export function addDays(date: string, days: number): string {
  return fromUtc(toUtc(date) + days * DAY);
}

/** The Monday of the week a date is in. */
export function weekStart(date: string): string {
  const weekday = new Date(toUtc(date)).getUTCDay(); // 0 is Sunday
  return addDays(date, -((weekday + 6) % 7));
}

export type CalendarDay = { date: string; isActive: boolean; isToday: boolean; isFuture: boolean };

/**
 * The last `weeks` weeks as rows of seven days, Monday to Sunday, ending with the current week. Days after today
 * are marked as future so the current week still has seven cells.
 */
export function buildCalendar(activeDays: Iterable<string>, today: string, weeks = 5): CalendarDay[][] {
  const active = new Set(activeDays);
  const first = addDays(weekStart(today), -(weeks - 1) * 7);
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const date = addDays(first, week * 7 + day);
      return { date, isActive: active.has(date), isToday: date === today, isFuture: date > today };
    }),
  );
}

/**
 * Days in a row with activity. Today not being done yet does not break it: the count then ends yesterday,
 * so the streak is only at risk once a whole day has passed.
 */
export function currentStreak(activeDays: Iterable<string>, today: string): number {
  const active = new Set(activeDays);
  let cursor = active.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (active.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Active days in the week (Monday to Sunday) that today is in. */
export function daysThisWeek(activeDays: Iterable<string>, today: string): number {
  const start = weekStart(today);
  const end = addDays(start, 6);
  return [...new Set(activeDays)].filter((date) => date >= start && date <= end).length;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * "This week: 4 days, 38 quiz answers, 23 new words, 2 lessons." Parts that are zero are left out; with nothing at all it
 * is a kind invitation, and "Welcome back" for someone who has been here before.
 */
export function weekSentence(params: { days: number; answers: number; words: number; lessons?: number; hasHistory: boolean }): string {
  const { days, answers, words, lessons = 0, hasHistory } = params;
  if (days === 0 && answers === 0 && words === 0 && lessons === 0) {
    return hasHistory
      ? "Welcome back. A lesson, a quiz or a saved word makes a start this week."
      : "A lesson, a quiz or a saved word makes a start this week.";
  }
  const parts = [count(days, "day", "days")];
  if (answers > 0) parts.push(count(answers, "quiz answer", "quiz answers"));
  if (words > 0) parts.push(count(words, "new word", "new words"));
  if (lessons > 0) parts.push(count(lessons, "lesson", "lessons"));
  return `This week: ${parts.join(", ")}.`;
}

/** The streak in words. Never says a streak was lost: after a gap it says "Welcome back". */
export function streakText(streak: number, hasHistory: boolean): string {
  if (streak >= 2) return `${streak} days in a row`;
  if (streak === 1) return "1 day so far. A good start.";
  return hasHistory ? "Welcome back. Today is a good day to begin again." : "Your first day is one lesson, one quiz or one saved word away.";
}

/** "3 of 5 days this week", or the goal reached. */
export function goalText(daysDone: number, goal: number = WEEKLY_GOAL_DAYS): string {
  return daysDone >= goal ? `Weekly goal reached: ${daysDone} of ${goal} days` : `${daysDone} of ${goal} days this week`;
}
