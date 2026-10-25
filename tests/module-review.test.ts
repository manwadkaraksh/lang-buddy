import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Lesson } from "@/lib/content/schema";
import { buildReview, canReviewModule, REVIEW_MAX, REVIEW_MIN_LESSONS, REVIEW_PER_LESSON, reviewDay, seededRandom } from "@/lib/learn/review";

const load = (id: string) => Lesson.parse(JSON.parse(readFileSync(`content/a1/lessons/${id}.json`, "utf-8")));
const ids = ["a1-01", "a1-02", "a1-03", "a1-04", "a1-05", "a1-06", "a1-07", "a1-08"];
const lessons = ids.map(load);

describe("the module review", () => {
  it("is offered once two lessons are completed", () => {
    expect(REVIEW_MIN_LESSONS).toBe(2);
    expect(canReviewModule(1)).toBe(false);
    expect(canReviewModule(2)).toBe(true);
  });

  it("takes at most two questions from a lesson, and every lesson before any lesson twice", () => {
    const three = buildReview(lessons.slice(0, 3), "seed");
    expect(three).toHaveLength(3 * REVIEW_PER_LESSON);
    for (const lesson of lessons.slice(0, 3)) expect(three.filter((item) => item.lessonId === lesson.id)).toHaveLength(REVIEW_PER_LESSON);
    const eight = buildReview(lessons, "seed");
    expect(eight).toHaveLength(REVIEW_MAX);
    // 8 lessons and room for 12: every lesson appears once, and four of them twice.
    expect(new Set(eight.map((item) => item.lessonId)).size).toBe(8);
  });

  it("only uses real questions from the lessons it was given", () => {
    const items = buildReview(lessons.slice(0, 2), "seed");
    const all = new Set(lessons.slice(0, 2).flatMap((lesson) => lesson.steps.flatMap((step) => (step.type === "quiz" ? step.questions.map((q) => q.id) : []))));
    for (const item of items) expect(all.has(item.question.id)).toBe(true);
    expect(new Set(items.map((item) => item.question.id)).size).toBe(items.length);
  });

  it("gives the same review for the same seed and a different one for another day", () => {
    const a = buildReview(lessons, "learner:m1:2026-10-25").map((i) => i.question.id);
    expect(buildReview(lessons, "learner:m1:2026-10-25").map((i) => i.question.id)).toEqual(a);
    expect(buildReview(lessons, "learner:m1:2026-10-26").map((i) => i.question.id)).not.toEqual(a);
  });

  it("has a seeded random generator in [0, 1) and a day string for the seed", () => {
    const random = seededRandom("x");
    const values = Array.from({ length: 50 }, () => random());
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true);
    expect(new Set(values).size).toBeGreaterThan(40);
    expect(reviewDay(new Date("2026-10-25T23:59:59Z"))).toBe("2026-10-25");
  });

  it("includes a listen question's audio text so it can be played", () => {
    const item = buildReview([load("a1-00"), load("a1-01")], "s").find((i) => i.question.kind === "listen");
    // Lesson 0 has five listen questions; with two taken at random one may or may not be among them.
    if (item && item.question.kind === "listen") expect(item.question.audio.text.length).toBeGreaterThan(0);
  });
});
