import { describe, expect, it } from "vitest";
import { getAllLessonIds } from "@/lib/content/load";
import { isOptionalLesson } from "@/lib/content/course-progress";
import {
  buildFirstWeekItems,
  FIRST_LESSON_ID,
  FIRST_WEEK_DAYS,
  isWithinFirstWeek,
  shouldShowFirstWeek,
  type FirstWeekActivity,
} from "@/lib/onboarding/first-week";

const nothing: FirstWeekActivity = { hasStartedLesson: false, savedWords: 0, hasAskedTutor: false, hasTriedQuiz: false };

describe("where onboarding sends a new learner", () => {
  it("is a lesson that exists in the course, and it is the optional warm-up", () => {
    expect(getAllLessonIds()).toContain(FIRST_LESSON_ID);
    expect(isOptionalLesson(FIRST_LESSON_ID)).toBe(true);
  });

  it("no longer sends anyone to the old module and lesson address", () => {
    const hrefs = buildFirstWeekItems(nothing, null).map((item) => item.href);
    expect(hrefs.join(" ")).not.toContain("module-1");
    expect(hrefs[0]).toBe(`/learn/${FIRST_LESSON_ID}`);
  });
});

describe("the first-week checklist", () => {
  it("lists the four things in order, all to do for a brand new learner", () => {
    const items = buildFirstWeekItems(nothing, "a1-00");
    expect(items.map((item) => item.id)).toEqual(["lesson", "word", "tutor", "quiz"]);
    expect(items.every((item) => !item.isDone)).toBe(true);
    expect(shouldShowFirstWeek(items)).toBe(true);
  });

  it("links the lesson item to the lesson Today offers, and the others to their tab", () => {
    const items = buildFirstWeekItems(nothing, "a1-03");
    expect(items.map((item) => item.href)).toEqual(["/learn/a1-03", "/dictionary", "/ask", "/practice"]);
  });

  it("ticks each item from what the learner did", () => {
    const items = buildFirstWeekItems({ hasStartedLesson: true, savedWords: 2, hasAskedTutor: false, hasTriedQuiz: false }, null);
    expect(items.map((item) => item.isDone)).toEqual([true, true, false, false]);
  });

  it("goes away when everything is done", () => {
    const items = buildFirstWeekItems({ hasStartedLesson: true, savedWords: 1, hasAskedTutor: true, hasTriedQuiz: true }, null);
    expect(shouldShowFirstWeek(items)).toBe(false);
  });

  it("tells the learner a quiz needs saved words", () => {
    expect(buildFirstWeekItems(nothing, null)[3].hint).toMatch(/at least 4 saved words/);
  });
});

describe("how long the card is offered", () => {
  const now = Date.parse("2026-10-25T12:00:00Z");
  const daysAgo = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000).toISOString();

  it("is for accounts up to two weeks old", () => {
    expect(isWithinFirstWeek(daysAgo(0), now)).toBe(true);
    expect(isWithinFirstWeek(daysAgo(FIRST_WEEK_DAYS), now)).toBe(true);
    expect(isWithinFirstWeek(daysAgo(FIRST_WEEK_DAYS + 1), now)).toBe(false);
  });

  it("is never shown when the account date is missing or unreadable", () => {
    expect(isWithinFirstWeek(undefined, now)).toBe(false);
    expect(isWithinFirstWeek("not a date", now)).toBe(false);
  });
});
