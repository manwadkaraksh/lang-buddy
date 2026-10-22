import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import castJson from "@/content/a1/cast.json";
import a101 from "@/content/a1/lessons/a1-01.json";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { Cast } from "@/lib/content/course-schema";
import { lessonSpeakers } from "@/lib/content/lesson-speakers";
import { Lesson } from "@/lib/content/schema";

const lesson = Lesson.parse(a101);
const cast = Cast.parse(castJson);

describe("cast.json", () => {
  it("has six characters, Sophie among them", () => {
    expect(cast.characters.map((c) => c.id)).toEqual(["maya", "jonas", "schulz", "ozturk", "lena", "sophie"]);
  });

  it("introduces the first five in Lesson 1 and Sophie in lesson 11", () => {
    expect(cast.characters.filter((c) => c.introducedIn === "a1-01")).toHaveLength(5);
    expect(cast.characters.find((c) => c.id === "sophie")?.introducedIn).toBe("a1-11");
  });

  it("requires introducedIn for every character", () => {
    const withoutIt = { characters: [{ ...castJson.characters[0], introducedIn: undefined }] };
    expect(Cast.safeParse(withoutIt).success).toBe(false);
  });

  it("lets Sophie speak in a lesson", () => {
    const line = { id: "x.1", who: "sophie", mood: "happy", de: "Hallo!", en: "Hello!" };
    expect(Lesson.shape.steps.safeParse([{ id: "x.s", type: "dialogue", title: "t", moments: [{ id: "x.m", scene: "kitchen", time: "day", place: "p", lines: [line] }] }, { id: "x.f", type: "fact", title: "f", text: "t" }, { id: "x.f2", type: "fact", title: "f", text: "t" }]).success).toBe(true);
  });
});

describe("Meet the cast step", () => {
  it("shows only the people introduced in this lesson", () => {
    const html = renderToStaticMarkup(createElement(LessonPlayer, { lesson, cast, initialStep: 0 }));
    expect(html).toContain("You’ve met 0 of 5");
    expect(html).toContain("Frau Schulz");
    expect(html).not.toContain("Sophie");
  });

  it("introduces Sophie on her own in the lesson she first appears", () => {
    const sophieLesson = { ...lesson, id: "a1-11" };
    const html = renderToStaticMarkup(createElement(LessonPlayer, { lesson: sophieLesson, cast, initialStep: 0 }));
    expect(html).toContain("Sophie");
    expect(html).toContain("Maya&#x27;s sister");
    expect(html).not.toContain("Frau Schulz");
    expect(html).toContain("Someone new joins the story");
    expect(html).toContain("0 of 1");
  });
});

describe("lessonSpeakers", () => {
  it("lists who speaks in Lesson 1, in order, without the narrator", () => {
    expect(lessonSpeakers(lesson)).toEqual(["jonas", "maya", "schulz", "lena", "ozturk"]);
  });

  it("shows only those people on the Done screen", () => {
    const html = renderToStaticMarkup(createElement(LessonPlayer, { lesson, cast, initialStep: lesson.steps.length }));
    expect(html).toContain("Herr Öztürk, happy");
    expect(html).not.toContain("Sophie");
  });
});
