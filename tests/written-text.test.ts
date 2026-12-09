import { readdirSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import a1Cast from "@/content/a1/cast.json";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { WrittenText } from "@/components/learn/WrittenText";
import { collectCourseClips } from "@/lib/audio/course-clips";
import { Cast } from "@/lib/content/course-schema";
import { Lesson, type Written } from "@/lib/content/schema";
import { sentencesOf } from "@/lib/speech/practice";
import { voicedParts } from "@/lib/content/written";

const folder = "content/a1/lessons";
const lessons = readdirSync(folder)
  .filter((name) => name.endsWith(".json"))
  .map((name) => Lesson.parse(JSON.parse(readFileSync(`${folder}/${name}`, "utf-8"))));
const lesson = (id: string) => lessons.find((l) => l.id === id)!;
const moments = (l: Lesson) => l.steps.flatMap((step) => (step.type === "dialogue" ? step.moments : []));
const writtenIn = (id: string) => moments(lesson(id)).flatMap((m) => (m.written ? [m.written] : []));
const render = (written: Written, showEnglish = false) =>
  renderToStaticMarkup(createElement(WrittenText, { written, showEnglish, nameOf: (who: string) => who, lead: "maya" }));

describe("writing is never shown as speech", () => {
  it("has no scene line that is really writing, a text message or a display", () => {
    for (const l of lessons) {
      for (const m of moments(l)) {
        for (const line of m.lines) expect(line.stage ?? "", line.id).not.toMatch(/writing|\(text\)|the note|on the display/);
      }
    }
  });

  it("shows the fitness studio form, the emails, the letter, the card, the note, the display and the chat in their own shape", () => {
    expect(writtenIn("a1-61").map((w) => w.format)).toEqual(["form"]);
    expect(writtenIn("a1-51").map((w) => w.format)).toEqual(["email", "letter"]);
    expect(writtenIn("a1-60").map((w) => w.format)).toEqual(["email"]);
    expect(writtenIn("a1-62").map((w) => w.format)).toEqual(["card"]);
    expect(writtenIn("a1-e5").map((w) => w.format)).toEqual(["note"]);
    expect(writtenIn("a1-e4").map((w) => w.format)).toEqual(["screen"]);
    expect(writtenIn("a1-23").map((w) => w.format)).toEqual(["chat"]);
  });
});

describe("reading a written text aloud", () => {
  it("reads an email's subject, greeting, paragraphs and closing in the writer's voice", () => {
    const [email] = writtenIn("a1-60");
    const parts = voicedParts(email);
    expect(parts[0].text).toBe("Betreff: Zimmerreservierung vom 11. bis 13. Juli.");
    expect(parts[1].text).toBe("Sehr geehrte Damen und Herren,");
    expect(parts.at(-1)!.text).toBe("Mit freundlichen Grüßen");
    expect(new Set(parts.map((p) => p.speaker.who))).toEqual(new Set(["maya"]));
  });

  it("reads a form row by row with the ticked box, and a chat in each sender's voice", () => {
    const [form] = writtenIn("a1-61");
    const texts = voicedParts(form).map((p) => p.text);
    expect(texts).toContain("Nachname: Brooks.");
    expect(texts).toContain("Familienstand: ledig.");
    const [chat] = writtenIn("a1-23");
    expect(voicedParts(chat).map((p) => p.speaker.who)).toEqual(["jonas", "maya"]);
  });

  it("puts written texts in the course audio list, and keeps text messages for Say it practice", () => {
    const clips = new Set(collectCourseClips(lessons, []).map((clip) => clip.text));
    expect(clips.has("Liebe Lena,")).toBe(true);
    expect(sentencesOf(lesson("a1-23")).some((s) => s.de === "Treffen wir uns morgen um halb acht am Kino?")).toBe(true);
    expect(sentencesOf(lesson("a1-60")).some((s) => s.de.startsWith("Haben Sie noch ein Zimmer frei"))).toBe(false);
  });
});

describe("WrittenText", () => {
  it("shows an email with Von, An and Betreff, and English only when asked", () => {
    const [email] = writtenIn("a1-51");
    const html = render(email);
    for (const key of ["Von", "An", "Betreff", "Einweihungsparty am 14. Juni", "Liebe Lena,", "Liebe Grüße"]) expect(html).toContain(key);
    expect(html).not.toContain("Dear Lena,");
    expect(render(email, true)).toContain("Dear Lena,");
  });

  it("shows a form with its fields, the ticked box named for screen readers, and the signature line", () => {
    const [form] = writtenIn("a1-61");
    const html = render(form);
    for (const text of ["Anmeldung", "Fitnessstudio Prenzlauer Berg", "Nachname", "Brooks", "(ticked)", "Unterschrift", "Ort, Datum"]) expect(html).toContain(text);
  });

  it("puts the lead's chat messages on the right and names the others", () => {
    const [chat] = writtenIn("a1-23");
    const html = render(chat);
    expect(html).toContain("items-end");
    expect(html).toContain("18:42");
  });

  it("shows a display before the talk when the moment says so", () => {
    const l = lesson("a1-e4");
    const cast = Cast.parse(a1Cast);
    const html = renderToStaticMarkup(createElement(LessonPlayer, { lesson: l, cast, initialStep: l.steps.findIndex((s) => s.type === "dialogue") }));
    expect(html).toContain("flex-col-reverse");
    expect(html).toContain("A217 – Platz 6");
  });
});
