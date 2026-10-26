import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { German, LessonIdProvider } from "@/components/learn/German";
import { SavedWordsProvider } from "@/components/SavedWordsProvider";
import { WordCardHost } from "@/components/WordCardHost";
import { lessonTag, moduleNumberOf } from "@/lib/learn/lesson-tag";

const inLesson = (child: ReactNode, lessonId: string | null = "a1-01") =>
  createElement(
    SavedWordsProvider,
    { initialForms: [], initialEntryIds: [] },
    createElement(WordCardHost, null, createElement(LessonIdProvider, { value: lessonId }, child)),
  );
const buttons = (html: string) => html.match(/<button/g)?.length ?? 0;

describe("tappable German in lessons", () => {
  it("makes every word a button inside a signed-in lesson", () => {
    const html = renderToStaticMarkup(inLesson(createElement(German, { tappable: true }, "Guten Morgen, Maya!")));
    expect(buttons(html)).toBe(3);
    expect(html).toContain('lang="de"');
  });

  it("stays plain text when not asked to be tappable", () => {
    const html = renderToStaticMarkup(inLesson(createElement(German, null, "Guten Morgen")));
    expect(buttons(html)).toBe(0);
    expect(html).toContain('lang="de"');
  });

  it("stays plain without a word card (the dev lesson pages)", () => {
    const html = renderToStaticMarkup(createElement(LessonIdProvider, { value: "a1-01" }, createElement(German, { tappable: true }, "Guten Morgen")));
    expect(buttons(html)).toBe(0);
    expect(html).toContain("Guten Morgen");
  });

  it("stays plain outside a lesson, where there is no lesson to tag a saved word with", () => {
    const html = renderToStaticMarkup(inLesson(createElement(German, { tappable: true }, "Guten Morgen"), null));
    expect(buttons(html)).toBe(0);
  });

  it("leaves English glosses in parentheses and ending fragments plain", () => {
    const html = renderToStaticMarkup(inLesson(createElement(German, { tappable: true }, "-er (people doing a job)")));
    expect(buttons(html)).toBe(0);
    const mixed = renderToStaticMarkup(inLesson(createElement(German, { tappable: true }, "-ung, -heit, die Wohnung (flat)")));
    expect(buttons(mixed)).toBe(2); // die, Wohnung
    expect(mixed).toContain("(flat)");
  });

  it("stays plain when the content is not a single string", () => {
    const html = renderToStaticMarkup(inLesson(createElement(German, { tappable: true }, "Hallo", "!")));
    expect(buttons(html)).toBe(0);
  });
});

describe("lesson tag for a saved word", () => {
  it("works out the lesson number and module on the server from the lesson id", () => {
    expect(lessonTag("a1-01")).toEqual({ lesson_key: "a1-01", lesson_number: "1", module_number: 1 });
    expect(moduleNumberOf("a1-01")).toBe(1);
  });

  it("gives nothing for an id that is not a lesson", () => {
    expect(lessonTag("nope")).toBeNull();
    expect(moduleNumberOf("nope")).toBeNull();
  });
});
