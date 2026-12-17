import { afterEach, describe, expect, it, vi } from "vitest";
import { isLessonId } from "@/lib/content/lesson-id";
import { DEFAULT_LEVEL, levelCode, levelFromProfile, levelOf } from "@/lib/content/levels";
import { getAllLessonIds, getCast, getCourse, getCourseOf, getLesson, getOpenLevels, isLevelOpen } from "@/lib/content/load";
import { followingLesson } from "@/lib/learn/following-lesson";
import { levelOptions, resolveLevel } from "@/lib/learn/learner-level";
import { moduleNumberOf } from "@/lib/learn/lesson-tag";

afterEach(() => vi.unstubAllEnvs());

describe("level ids", () => {
  it("reads the level from a lesson or module id", () => {
    expect(levelOf("a1-05")).toBe("a1");
    expect(levelOf("a2-e3")).toBe("a2");
    expect(levelOf("a2-m1")).toBe("a2");
    expect(levelOf("b1-01")).toBeNull();
    expect(levelOf("cast.maya.sample")).toBeNull();
  });

  it("turns the profile's level into a level id and back", () => {
    expect(levelFromProfile("A2")).toBe("a2");
    expect(levelFromProfile(" a1 ")).toBe("a1");
    expect(levelFromProfile("C2")).toBeNull();
    expect(levelFromProfile(null)).toBeNull();
    expect(levelCode("a2")).toBe("A2");
  });

  it("accepts exam-practice lesson ids", () => {
    expect(isLessonId("a2-p1")).toBe(true);
    expect(isLessonId("a2-e5")).toBe(true);
    expect(isLessonId("a2-x1")).toBe(false);
  });
});

describe("loading by level", () => {
  it("keeps A1 as the default course and cast", () => {
    expect(getCourse().id).toBe("a1");
    expect(getCourse("a2").id).toBe("a2");
    expect(getCast().characters.map((c) => c.id)).toContain("sophie");
    expect(getCast("a2").characters.map((c) => c.id)).not.toContain("sophie");
  });

  it("finds a lesson's or module's course from its id", () => {
    expect(getCourseOf("a2-m1")?.level).toBe("A2");
    expect(getCourseOf("a1-12")?.level).toBe("A1");
    expect(getCourseOf("x9-01")).toBeNull();
  });

  it("lists the lesson ids of one level, or of every open level", () => {
    expect(getAllLessonIds("a1")).toHaveLength(71);
    expect(getAllLessonIds("a1").every((id) => levelOf(id) === "a1")).toBe(true);
    expect(getAllLessonIds("a2")).toEqual(["a2-00", "a2-01", "a2-02", "a2-03", "a2-04", "a2-p1", "a2-05", "a2-06", "a2-07", "a2-08", "a2-e1", "a2-p2", "a2-09", "a2-10", "a2-11", "a2-12", "a2-13", "a2-14", "a2-e2", "a2-p3", "a2-15", "a2-16", "a2-17", "a2-e3", "a2-p4", "a2-18", "a2-19", "a2-20", "a2-21", "a2-22", "a2-23", "a2-p5", "a2-24", "a2-25", "a2-26", "a2-27", "a2-28", "a2-29", "a2-p6", "a2-30", "a2-31", "a2-32", "a2-e4", "a2-33", "a2-34", "a2-35", "a2-p7", "a2-36", "a2-37", "a2-38", "a2-39", "a2-40", "a2-41", "a2-42", "a2-e5", "a2-p8", "a2-43", "a2-44", "a2-45", "a2-46", "a2-47", "a2-48", "a2-49", "a2-50", "a2-p9"]); // A2 lessons are added as they are converted
    expect(getAllLessonIds()).toEqual([...getAllLessonIds("a1"), ...getAllLessonIds("a2")]);
  });

  it("works out module numbers and the next lesson within the lesson's own level", () => {
    expect(moduleNumberOf("a1-09")).toBe(2);
    expect(followingLesson("a1-08").next?.id).toBe("a1-09");
  });
});

describe("published levels", () => {
  it("opens A1 and A2 to learners in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(getCourse("a2").published).toBe(true);
    expect(getOpenLevels()).toEqual(["a1", "a2"]);
  });

  it("hides an unpublished course in production only", () => {
    // A future level starts unpublished; A2 stands in for one here by switching its flag off for this test.
    const a2 = getCourse("a2");
    a2.published = false;
    try {
      expect(isLevelOpen("a2")).toBe(true); // tests and development see it
      vi.stubEnv("NODE_ENV", "production");
      expect(isLevelOpen("a2")).toBe(false);
      expect(isLevelOpen("a1")).toBe(true);
      expect(getOpenLevels()).toEqual(["a1"]);
      expect(getLesson("a1-01")?.id).toBe("a1-01");
    } finally {
      a2.published = true;
    }
  });
});

describe("the learner's level", () => {
  it("uses the saved level when it is open, otherwise A1", () => {
    expect(resolveLevel("A2", ["a1", "a2"])).toBe("a2");
    expect(resolveLevel("A2", ["a1"])).toBe(DEFAULT_LEVEL);
    expect(resolveLevel("B1", ["a1", "a2"])).toBe(DEFAULT_LEVEL);
    expect(resolveLevel(null, ["a1", "a2"])).toBe(DEFAULT_LEVEL);
  });

  it("gives one menu row per open level with the learner's progress", () => {
    const done = { status: "completed" as const, lastStepId: null, score: 8, bestScore: 8, updatedAt: null };
    const rows = levelOptions([{ lessonId: "a1-01", ...done }, { lessonId: "a1-02", ...done }], ["a1", "a2"]);
    expect(rows.map((row) => [row.code, row.name])).toEqual([
      ["A1", "Beginner"],
      ["A2", "Elementary"],
    ]);
    expect(rows[0]).toMatchObject({ completed: 2, total: 71 });
    expect(rows[1]).toMatchObject({ completed: 0, total: 65 });
  });
});
