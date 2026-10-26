import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import castJson from "@/content/a1/cast.json";
import a100 from "@/content/a1/lessons/a1-00.json";
import a101 from "@/content/a1/lessons/a1-01.json";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { stepHint } from "@/components/learn/player/player-copy";
import { Cast } from "@/lib/content/course-schema";
import { Lesson } from "@/lib/content/schema";

const cast = Cast.parse(castJson);
const render = (lesson: Lesson, initialStep: number) => renderToStaticMarkup(createElement(LessonPlayer, { lesson, cast, initialStep }));

describe.each([Lesson.parse(a100), Lesson.parse(a101)])("step hints in $id", (lesson) => {
  it.each(lesson.steps.map((step, index) => [step.id, step.type, index] as const))("step %s (%s) puts its hint in the header, not the footer", (_id, _type, index) => {
    const step = lesson.steps[index];
    const html = render(lesson, index);
    const footerAt = html.indexOf("<footer");
    expect(footerAt).toBeGreaterThan(-1);
    const hint = stepHint(lesson, step);
    if (hint) {
      const hintAt = html.indexOf(hint);
      expect(hintAt, `"${hint}" should be on the page`).toBeGreaterThan(-1);
      expect(hintAt).toBeLessThan(footerAt);
      expect(html.slice(footerAt)).not.toContain(hint);
    }
  });
});

describe("which steps carry a hint", () => {
  const lesson = Lesson.parse(a101);
  const first = (type: string) => lesson.steps.find((step) => step.type === type);

  it("says the lesson length on the story intro and how to use the other activities", () => {
    expect(stepHint(lesson, first("cast")!)).toBe(`Takes about ${lesson.minutes} minutes`);
    expect(stepHint(lesson, first("dialogue")!)).toBe("Read each moment, then go on");
  });

  it("has no hint on the quiz (it never shows a message beside the buttons), the common slips (their intro says it) or a fact", () => {
    for (const type of ["quiz", "mistakes", "fact"]) {
      const step = first(type);
      if (step) expect(stepHint(lesson, step)).toBe("");
    }
  });

  it("leaves nothing beside the buttons on the quiz either", () => {
    const html = render(lesson, lesson.steps.findIndex((s) => s.type === "quiz"));
    expect(html).not.toContain("Pick an answer to go on");
  });
});
