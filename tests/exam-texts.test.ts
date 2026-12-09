import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Lesson, type Written } from "@/lib/content/schema";
import { examTextsOf } from "@/lib/notes/exam-texts";
import { toNote, type NoteRow } from "@/lib/notes/notes";
import { seedNoteSchema } from "@/lib/notes/note-schema";
import { lockNotes } from "@/lib/notes/unlock";
import { browseNotes, NO_NOTE_BROWSE } from "@/lib/notes/browse";

const lessonFile = (id: string) => `content/${id.slice(0, 2)}/lessons/${id}.json`;
const readLesson = (id: string) => Lesson.parse(JSON.parse(readFileSync(lessonFile(id), "utf-8")));
const notes = readdirSync("content/notes")
  .filter((name) => name.endsWith(".json"))
  .map((name) => seedNoteSchema.parse(JSON.parse(readFileSync(`content/notes/${name}`, "utf-8"))));
const formats = (id: string) => examTextsOf(readLesson(id)).map((written) => written.format);

const row = (overrides: Partial<NoteRow> = {}): NoteRow => ({
  id: "00000000-0000-4000-8000-000000000001",
  owner_id: null,
  title: "A formal email: booking a hotel",
  rule: "",
  body: "",
  examples: [],
  exceptions: "",
  topic: "Phrases",
  tags: [],
  lesson_key: "a1-60",
  lesson_number: "60",
  module_number: 9,
  source: "system",
  created_at: "2026-12-09T00:00:00Z",
  updated_at: "2026-12-09T00:00:00Z",
  ...overrides,
});

describe("exam texts in Notes", () => {
  it("keeps the forms, emails, letters and text messages the exams ask for, and leaves out what is only read", () => {
    expect(formats("a1-61")).toEqual(["form"]);
    expect(formats("a1-51")).toEqual(["email", "letter"]);
    expect(formats("a1-60")).toEqual(["email"]);
    expect(formats("a1-23")).toEqual(["chat"]);
    for (const id of ["a1-62", "a1-e4", "a1-e5", "a1-01"]) expect(formats(id), id).toEqual([]);
  });

  it("gives every note with an exam text the exam tag and a For the exam part, and no other note", () => {
    for (const note of notes) {
      if (!note.lessonId) continue;
      const hasText = examTextsOf(readLesson(note.lessonId)).length > 0;
      expect(note.tags.includes("exam writing"), note.key).toBe(hasText);
      expect(note.body.includes("**For the exam**"), note.key).toBe(hasText);
    }
  });

  it("reads the texts from a note row, and drops any that no longer fit the shape", () => {
    const [email] = examTextsOf(readLesson("a1-60"));
    expect(toNote(row({ written: [email] })).written).toEqual([email]);
    expect(toNote(row({ written: [{ format: "email" }] })).written).toEqual([]);
    expect(toNote(row({ written: null })).written).toEqual([]);
  });

  it("hides the texts of a locked note and finds an open note by the words in its texts", () => {
    const note = toNote(row({ written: examTextsOf(readLesson("a1-60")) as Written[] }));
    expect(lockNotes([note], new Set())[0].written).toEqual([]);
    expect(browseNotes([note], { ...NO_NOTE_BROWSE, query: "Doppelzimmer reservieren" })).toHaveLength(1);
  });
});
