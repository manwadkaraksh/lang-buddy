import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import castJson from "@/content/a1/cast.json";
import courseJson from "@/content/a1/course.json";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { Avatar } from "@/components/learn/Avatar";
import { Cast, Course } from "@/lib/content/course-schema";
import { Lesson } from "@/lib/content/schema";

const cast = Cast.parse(castJson);
const course = Course.parse(courseJson);
const lessonIds = course.modules.flatMap((m) => m.lessonIds);
const lessons = lessonIds.map((id) => Lesson.parse(JSON.parse(readFileSync(`content/a1/lessons/${id}.json`, "utf-8"))));
const render = (lesson: Lesson, initialStep: number) => renderToStaticMarkup(createElement(LessonPlayer, { lesson, cast, initialStep }));

describe("every lesson in course.json", () => {
  it("has the module's lessons in order", () => {
    expect(course.modules[0].lessonIds).toEqual(["a1-00", "a1-01", "a1-02", "a1-03", "a1-04", "a1-05", "a1-06", "a1-07", "a1-08"]);
  });

  it.each(lessons.map((lesson) => [lesson.id, lesson] as const))("%s renders every step and the Done screen", (_id, lesson) => {
    for (let i = 0; i <= lesson.steps.length; i++) {
      const html = render(lesson, i);
      expect(html, `step ${i} of ${lesson.id}`).toContain("<h1");
    }
  });

  it.each(lessons.map((lesson) => [lesson.id, lesson] as const))("%s has a story line, a quiz of 8 (10 in lesson 26) and a task", (_id, lesson) => {
    expect(lesson.story.teaser).toBeTruthy();
    const quiz = lesson.steps.find((s) => s.type === "quiz");
    expect(quiz?.type === "quiz" ? quiz.questions.length : 0).toBe(lesson.id === "a1-26" ? 10 : 8);
    expect(lesson.task.checklist.length).toBeGreaterThan(0);
  });
});

describe("walk-on speakers", () => {
  it("shows a named walk-on on the stage, with a label and the line's mood", () => {
    const lesson = lessons.find((l) => l.id === "a1-04")!;
    const html = render(lesson, lesson.steps.findIndex((s) => s.type === "dialogue"));
    expect(html).toContain("Seller, neutral");
    expect(html).toContain('data-scene="flea-market"');
  });

  it("labels a walk-on's bubble with the name from the line", () => {
    const lesson = lessons.find((l) => l.id === "a1-05")!;
    const html = render(lesson, lesson.steps.findIndex((s) => s.type === "dialogue"));
    expect(html).toContain("Receptionist");
    expect(html).toContain('data-scene="waiting-room"');
  });

  it("draws four different generic faces and wraps a look number safely", () => {
    const faces = [0, 1, 2, 3].map((look) => renderToStaticMarkup(createElement(Avatar, { who: "extra", look, name: "X" })));
    expect(new Set(faces).size).toBe(4);
    expect(renderToStaticMarkup(createElement(Avatar, { who: "extra", look: 4, name: "X" }))).toBe(faces[0]);
  });

  it("names an unnamed walk-on 'Someone'", () => {
    expect(renderToStaticMarkup(createElement(Avatar, { who: "extra", mood: "happy" }))).toContain("Someone, happy");
  });

  it("keeps walk-ons out of Meet the cast and out of the Done screen's cast", () => {
    const lesson = lessons.find((l) => l.id === "a1-04")!;
    const done = render(lesson, lesson.steps.length);
    expect(done).not.toContain("Seller");
    expect(done).toContain("Maya, happy");
  });
});
