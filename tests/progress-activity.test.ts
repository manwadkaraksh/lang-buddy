import { describe, expect, it } from "vitest";
import {
  addDays,
  buildCalendar,
  currentStreak,
  daysThisWeek,
  goalText,
  localDate,
  streakText,
  weekSentence,
  weekStart,
} from "@/lib/progress/activity";
import { isValidTimeZone } from "@/lib/time/timezone";

// 2026-10-20 is a Tuesday.
const TODAY = "2026-10-20";

describe("dates", () => {
  it("finds the Monday of a week, for every day of it", () => {
    for (const date of ["2026-10-19", "2026-10-20", "2026-10-23", "2026-10-25"]) {
      expect(weekStart(date)).toBe("2026-10-19");
    }
    expect(weekStart("2026-10-26")).toBe("2026-10-26");
  });

  it("adds days across a month and a year", () => {
    expect(addDays("2026-10-30", 3)).toBe("2026-11-02");
    expect(addDays("2026-01-02", -3)).toBe("2025-12-30");
  });

  it("reads the date in the learner's time zone, not UTC", () => {
    const lateEveningUtc = Date.parse("2026-10-20T20:00:00Z");
    expect(localDate("UTC", lateEveningUtc)).toBe("2026-10-20");
    expect(localDate("Asia/Kolkata", lateEveningUtc)).toBe("2026-10-21"); // 01:30 the next morning
    expect(localDate("America/Los_Angeles", lateEveningUtc)).toBe("2026-10-20");
  });

  it("accepts real time zones only", () => {
    expect(isValidTimeZone("Asia/Kolkata")).toBe(true);
    expect(isValidTimeZone("Not/AZone")).toBe(false);
    expect(isValidTimeZone(undefined)).toBe(false);
  });
});

describe("currentStreak", () => {
  it("counts the days in a row up to today", () => {
    expect(currentStreak(["2026-10-18", "2026-10-19", "2026-10-20"], TODAY)).toBe(3);
  });

  it("does not break when today is not done yet", () => {
    expect(currentStreak(["2026-10-18", "2026-10-19"], TODAY)).toBe(2);
  });

  it("is zero after a whole day without activity", () => {
    expect(currentStreak(["2026-10-17", "2026-10-18"], TODAY)).toBe(0);
    expect(currentStreak([], TODAY)).toBe(0);
  });

  it("stops at the first gap", () => {
    expect(currentStreak(["2026-10-20", "2026-10-19", "2026-10-17"], TODAY)).toBe(2);
  });
});

describe("daysThisWeek", () => {
  it("counts Monday to Sunday of the current week only, each day once", () => {
    const days = ["2026-10-18", "2026-10-19", "2026-10-19", "2026-10-20", "2026-10-27"];
    expect(daysThisWeek(days, TODAY)).toBe(2);
  });
});

describe("buildCalendar", () => {
  const weeks = buildCalendar(["2026-10-19", "2026-10-20", "2026-09-22"], TODAY, 5);

  it("is five rows of seven, Monday first, ending with the current week", () => {
    expect(weeks).toHaveLength(5);
    expect(weeks.every((row) => row.length === 7)).toBe(true);
    expect(weeks[0][0].date).toBe("2026-09-21");
    expect(weeks[4][0].date).toBe("2026-10-19");
    expect(weeks[4][6].date).toBe("2026-10-25");
  });

  it("marks active days, today and the days still to come", () => {
    const flat = weeks.flat();
    expect(flat.filter((day) => day.isActive).map((day) => day.date)).toEqual(["2026-09-22", "2026-10-19", "2026-10-20"]);
    expect(flat.filter((day) => day.isToday).map((day) => day.date)).toEqual([TODAY]);
    expect(flat.filter((day) => day.isFuture)).toHaveLength(5); // Wed to Sun
  });
});

describe("the words about it", () => {
  it("summarises the week, leaving out what is zero", () => {
    expect(weekSentence({ days: 4, answers: 38, words: 23, hasHistory: true })).toBe(
      "This week: 4 days, 38 quiz answers, 23 new words.",
    );
    expect(weekSentence({ days: 1, answers: 1, words: 1, hasHistory: true })).toBe(
      "This week: 1 day, 1 quiz answer, 1 new word.",
    );
    expect(weekSentence({ days: 2, answers: 0, words: 5, hasHistory: true })).toBe("This week: 2 days, 5 new words.");
  });

  it("welcomes someone back after a quiet week, and never talks about losing anything", () => {
    const quiet = weekSentence({ days: 0, answers: 0, words: 0, hasHistory: true });
    expect(quiet).toMatch(/^Welcome back/);
    expect(weekSentence({ days: 0, answers: 0, words: 0, hasHistory: false })).not.toMatch(/Welcome back/);
    for (const text of [quiet, streakText(0, true), streakText(1, true), streakText(7, true), goalText(0)]) {
      expect(text).not.toMatch(/lost|broke|missed|failed/i);
    }
  });

  it("describes the streak", () => {
    expect(streakText(5, true)).toBe("5 days in a row");
    expect(streakText(1, true)).toBe("1 day so far. A good start.");
    expect(streakText(0, true)).toMatch(/Welcome back/);
    expect(streakText(0, false)).toMatch(/first day/);
  });

  it("describes the weekly goal and when it is reached", () => {
    expect(goalText(3)).toBe("3 of 5 days this week");
    expect(goalText(5)).toBe("Weekly goal reached: 5 of 5 days");
    expect(goalText(6)).toBe("Weekly goal reached: 6 of 5 days");
  });
});
