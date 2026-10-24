import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getAllLessonIds, getCourse } from "@/lib/content/load";
import { lessonTag, browseNotes, NO_NOTE_BROWSE } from "@/lib/notes/browse";
import { seedNoteSchema } from "@/lib/notes/note-schema";
import type { Note } from "@/lib/notes/types";
import { isNoteQuizzable, parseConjugationTable, tableQuestions } from "@/lib/quiz/note-questions";

const folder = join(process.cwd(), "content", "notes");
const files = readdirSync(folder).filter((name) => name.endsWith(".json"));
const notes = files.map((name) => seedNoteSchema.parse(JSON.parse(readFileSync(join(folder, name), "utf-8"))));

const asNote = (seed: (typeof notes)[number], index: number): Note => ({
  id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
  title: seed.title,
  rule: seed.rule,
  body: seed.body,
  examples: seed.examples,
  exceptions: seed.exceptions,
  topic: seed.topic,
  tags: seed.tags,
  lessonKey: seed.lessonId,
  lessonNumber: seed.lessonId.replace(/^a1-/, "").replace(/^0/, "").toUpperCase(),
  moduleNumber: getCourse().modules.findIndex((m) => m.lessonIds.includes(seed.lessonId)) + 1,
  isSystem: true,
  addedAt: "2026-10-01T00:00:00Z",
  updatedAt: "2026-10-01T00:00:00Z",
});

describe("the lesson notes", () => {
  it("has exactly one note per lesson, keyed by the lesson id", () => {
    expect(notes.map((n) => n.lessonId).sort()).toEqual([...getAllLessonIds()].sort());
    notes.forEach((n) => expect(n.key).toBe(n.lessonId));
  });

  it("can be quizzed: every note has example sentences and a tag", () => {
    notes.map(asNote).forEach((n) => expect(isNoteQuizzable(n), n.title).toBe(true));
    notes.forEach((n) => expect(n.tags.length, n.key).toBeGreaterThan(0));
  });

  it("gives verb notes with a conjugation table real questions", () => {
    const withTable = notes.map(asNote).filter((n) => parseConjugationTable(n.body));
    expect(withTable.length).toBeGreaterThanOrEqual(8);
    for (const note of withTable) expect(tableQuestions(note, 3, () => 0.3).length, note.title).toBeGreaterThan(0);
  });

  it("names the verb in the hint, whether the title says 'Conjugation of' or the header does", () => {
    const find = (id: string) => notes.map(asNote).find((n) => n.lessonKey === id)!;
    expect(tableQuestions(find("a1-13"), 4, () => 0.2)[0].hint).toMatch(/^Present of regular verbs \(wohnen\)$|^Present of /i);
    expect(tableQuestions(find("a1-12"), 4, () => 0.2).every((q) => /^Present of (sein|haben)/.test(q.hint))).toBe(true);
    expect(tableQuestions(find("a1-41"), 4, () => 0.2).every((q) => /^Past of (sein|haben)$/.test(q.hint))).toBe(true);
  });

  it("filters by module and lesson and shows a tag", () => {
    const all = notes.map(asNote);
    expect(browseNotes(all, { ...NO_NOTE_BROWSE, module: "1" }).length).toBe(8);
    const one = browseNotes(all, { ...NO_NOTE_BROWSE, lesson: "a1-e1" });
    expect(one).toHaveLength(1);
    expect(lessonTag(one[0])).toBe("Lesson E1 · Module 6");
    expect(browseNotes(all, { ...NO_NOTE_BROWSE, query: "Lesson 12" }).map((n) => n.lessonKey)).toContain("a1-12");
  });
});
