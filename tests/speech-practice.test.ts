import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Lesson } from "@/lib/content/schema";
import { isSayable, pickSentences, SESSION_LENGTH, sentencesOf } from "@/lib/speech/practice";

const folder = "content/a1/lessons";
const lessons = readdirSync(folder)
  .filter((name) => name.endsWith(".json"))
  .map((name) => Lesson.parse(JSON.parse(readFileSync(`${folder}/${name}`, "utf-8"))));
const byId = (ids: string[]) => ids.map((id) => lessons.find((lesson) => lesson.id === id)!);

describe("which lines are worth saying", () => {
  it("takes short sentences, not single words, not unfinished lines, not very long ones", () => {
    expect(isSayable("Moin! Gut geschlafen?")).toBe(true);
    expect(isSayable("Entschuldigung!")).toBe(false);
    expect(isSayable("Ent... schul... digung? Ist das richtig?")).toBe(false);
    expect(isSayable("Fast! Noch einmal: Ent-schul-di-gung.")).toBe(false); // syllables spelled with hyphens are not said that way
    expect(isSayable("Das Ergebnis ist null-eins.")).toBe(true); // a two-part word is fine
    expect(isSayable("Hallo wie geht es dir heute so mit allem was du gerade machst und tust")).toBe(false);
  });

  it("finds sayable scene lines in the course, each once, with the lesson they come from", () => {
    const sentences = sentencesOf(byId(["a1-01"])[0]);
    expect(sentences.length).toBeGreaterThan(3);
    expect(new Set(sentences.map((s) => s.de)).size).toBe(sentences.length);
    expect(sentences.every((s) => s.lessonId === "a1-01" && s.lessonNumber === "1" && s.en.length > 0)).toBe(true);
    expect(sentences.every((s) => isSayable(s.de))).toBe(true);
  });
});

describe("the Say it session", () => {
  const done = byId(["a1-01", "a1-02", "a1-03", "a1-05", "a1-06", "a1-07"]);

  it("is five sentences from different lessons when there are enough", () => {
    const picked = pickSentences(done, "learner:say:2026-10-25:0");
    expect(picked).toHaveLength(SESSION_LENGTH);
    expect(new Set(picked.map((s) => s.lessonId)).size).toBe(SESSION_LENGTH);
    expect(new Set(picked.map((s) => s.de)).size).toBe(SESSION_LENGTH);
  });

  it("takes more than one from a lesson when only a few lessons are finished, and nothing when none is", () => {
    const one = pickSentences(byId(["a1-01"]), "seed");
    expect(one).toHaveLength(SESSION_LENGTH);
    expect(one.every((s) => s.lessonId === "a1-01")).toBe(true);
    expect(pickSentences([], "seed")).toEqual([]);
  });

  it("is the same set for the same seed, and a different one for the next round", () => {
    const first = pickSentences(done, "learner:say:2026-10-25:0").map((s) => s.id);
    expect(pickSentences(done, "learner:say:2026-10-25:0").map((s) => s.id)).toEqual(first);
    expect(pickSentences(done, "learner:say:2026-10-25:1").map((s) => s.id)).not.toEqual(first);
  });
});
