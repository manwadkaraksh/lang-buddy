import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { collectCourseClips } from "@/lib/audio/course-clips";
import { Lesson } from "@/lib/content/schema";
import { hasSyllableHyphens, sentencesOf } from "@/lib/speech/practice";

// A learner must never hear, or be asked to say, a sentence that is wrong on purpose: they would learn it by ear.

const folder = "content/a1/lessons";
const lessons = readdirSync(folder)
  .filter((name) => name.endsWith(".json"))
  .map((name) => Lesson.parse(JSON.parse(readFileSync(`${folder}/${name}`, "utf-8"))));
const lesson = (id: string) => lessons.find((l) => l.id === id)!;
const voiced = new Set(collectCourseClips(lessons, []).map((clip) => clip.text));
const scene = (l: Lesson) => l.steps.flatMap((step) => (step.type === "dialogue" ? step.moments.flatMap((m) => m.lines) : []));

describe("audio never teaches a mistake", () => {
  it("has no voiced text with syllables split by hyphens, which would be read and scored in a wrong way", () => {
    for (const text of voiced) expect(hasSyllableHyphens(text), text).toBe(false);
    for (const l of lessons) for (const line of scene(l)) expect(hasSyllableHyphens(line.de), line.id).toBe(false);
  });

  it("marks the slips in scenes (Lesson 0 and Lesson 35) and does not voice or practice them", () => {
    const slips = [...scene(lesson("a1-00")), ...scene(lesson("a1-35"))].filter((line) => line.mistake);
    expect(slips.map((line) => line.id)).toEqual(["a1-00.scene.m1.1", "a1-35.scene.m2.1"]);
    for (const slip of slips) {
      expect(voiced.has(slip.de), slip.de).toBe(false);
      expect(sentencesOf(lesson(slip.id.slice(0, 5))).some((s) => s.id === slip.id)).toBe(false);
    }
  });

  it("does not voice what Maya says wrongly in a Watch out, only the reply", () => {
    const said = new Set<string>();
    const replies = new Set<string>();
    for (const l of lessons) {
      for (const step of l.steps) {
        if (step.type !== "mistakes") continue;
        for (const item of step.items) {
          said.add(item.said.de);
          replies.add(item.reply.de);
        }
      }
    }
    // A slip that happens to be a good sentence elsewhere (for example "Gute Nacht!") may still be voiced there; the rest must not be.
    const spoken = [...said].filter((text) => voiced.has(text));
    const everywhereElse = new Set(lessons.flatMap((l) => [...scene(l).filter((line) => !line.mistake).map((line) => line.de), ...l.words.map((w) => w.de)]));
    for (const text of spoken) expect(everywhereElse.has(text) || replies.has(text), text).toBe(true);
    expect(voiced.has("Ich möchte Wien, bitte.")).toBe(false);
    expect(voiced.has("Das kostet sehn Euro.")).toBe(false);
  });

  it("keeps the Lesson 0 scene free of hyphenated syllables and says Entschuldigung in the normal way", () => {
    const texts = scene(lesson("a1-00")).map((line) => line.de);
    expect(texts.some((text) => text.includes("Ent-schul"))).toBe(false);
    expect(texts).toContain("Fast! Noch einmal: Entschuldigung.");
  });
});
