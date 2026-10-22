import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import castJson from "@/content/a1/cast.json";
import a101 from "@/content/a1/lessons/a1-01.json";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { Cast } from "@/lib/content/course-schema";
import { Lesson } from "@/lib/content/schema";

const lesson = Lesson.parse(a101);
const cast = Cast.parse(castJson);
const render = (initialStep: number) => renderToStaticMarkup(createElement(LessonPlayer, { lesson, cast, initialStep }));

describe("LessonPlayer render", () => {
  it.each(lesson.steps.map((step, index) => [step.id, index] as const))("renders step %s", (_id, index) => {
    const html = render(index);
    expect(html).toContain(`Step ${index + 1} of ${lesson.steps.length}`);
    expect(html).toContain("<h1");
  });

  it("renders the Done screen with the score, a motivating message, the task and the one way back", () => {
    const html = render(lesson.steps.length);
    expect(html).toContain("Weiter so!"); // no answers yet, so the lowest tone
    expect(html).toContain(lesson.task.text);
    expect(html).toContain("Back to course");
  });

  it("marks German text with lang=de and shows the quiz with Continue disabled", () => {
    const html = render(lesson.steps.findIndex((s) => s.type === "quiz"));
    expect(html).toContain('lang="de"');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Next question<\/button>/);
  });
});
