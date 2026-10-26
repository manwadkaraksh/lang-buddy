import { describe, expect, it } from "vitest";
import { getAllLessonIds, getLesson } from "@/lib/content/load";
import { WEEKLY_GOAL_DAYS } from "@/lib/progress/config";
import { DAILY_GOAL_OPTIONS } from "@/lib/profile/schema";
import {
  BAKERY_LESSON_ID,
  buildPaceInput,
  paceFor,
  PRACTICE_DAY_INDEXES,
  WEEK_DAYS,
  weeksFor,
  weeksText,
} from "@/lib/onboarding/pace";

describe("the pace a daily goal gives", () => {
  it("rounds up whole weeks and never says zero", () => {
    expect(weeksFor(100, 20, 5)).toBe(1);
    expect(weeksFor(101, 20, 5)).toBe(2);
    expect(weeksFor(1, 30, 5)).toBe(1);
    expect(weeksFor(0, 10, 5)).toBe(1);
    expect(weeksFor(50, 0, 5)).toBe(1);
  });

  it("adds up minutes in course order and stops the bakery total at the bakery lesson", () => {
    const input = buildPaceInput([
      { id: "x-1", minutes: 10 },
      { id: BAKERY_LESSON_ID, minutes: 20 },
      { id: "x-3", minutes: 30 },
    ]);
    expect(input).toEqual({ totalMinutes: 60, minutesToBakery: 30 });
  });

  it("gives a longer course at a smaller goal", () => {
    const input = { totalMinutes: 979, minutesToBakery: 343 };
    const light = paceFor(input, 10);
    const serious = paceFor(input, 30);
    expect(light.courseWeeks).toBeGreaterThan(serious.courseWeeks);
    expect(light.bakeryWeeks).toBeGreaterThan(serious.bakeryWeeks);
    expect(serious.bakeryWeeks).toBeLessThan(serious.courseWeeks);
  });

  it("writes weeks in the singular and plural", () => {
    expect(weeksText(1)).toBe("1 week");
    expect(weeksText(4)).toBe("4 weeks");
  });
});

describe("the real course behind the numbers", () => {
  const lessons = getAllLessonIds().map((id) => {
    const lesson = getLesson(id);
    if (!lesson) throw new Error(`missing lesson ${id}`);
    return { id, minutes: lesson.minutes };
  });

  it("has the bakery lesson, and it comes before the end of the course", () => {
    expect(getAllLessonIds()).toContain(BAKERY_LESSON_ID);
    const input = buildPaceInput(lessons);
    expect(input.minutesToBakery).toBeGreaterThan(0);
    expect(input.minutesToBakery).toBeLessThan(input.totalMinutes);
  });

  it("gives every daily goal option a sensible pace", () => {
    const input = buildPaceInput(lessons);
    for (const goal of DAILY_GOAL_OPTIONS) {
      const pace = paceFor(input, goal);
      expect(pace.bakeryWeeks).toBeGreaterThanOrEqual(1);
      expect(pace.courseWeeks).toBeGreaterThanOrEqual(pace.bakeryWeeks);
    }
  });
});

describe("the week drawn under the bars", () => {
  it("shows as many practice days as the weekly goal asks for, all inside the week", () => {
    expect(PRACTICE_DAY_INDEXES).toHaveLength(WEEKLY_GOAL_DAYS);
    expect(new Set(PRACTICE_DAY_INDEXES).size).toBe(WEEKLY_GOAL_DAYS);
    for (const index of PRACTICE_DAY_INDEXES) expect(index).toBeLessThan(WEEK_DAYS.length);
  });
});
