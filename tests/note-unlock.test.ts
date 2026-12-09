import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NoteCard } from "@/components/NoteCard";
import { browseNotes, NO_NOTE_BROWSE } from "@/lib/notes/browse";
import type { LessonProgress } from "@/lib/content/course-progress";
import type { Note } from "@/lib/notes/types";
import { completedLessonIds, isNoteUnlocked, lockNotes, noteUnlock, unlockedNotes } from "@/lib/notes/unlock";
import { noteQuestionSupply, topicAvailability } from "@/lib/quiz/targets";

const note = (overrides: Partial<Note> = {}): Note => ({
  id: "n1",
  title: "Plural forms",
  rule: "Learn each plural.",
  body: "Die Katze, die Katzen.",
  examples: [{ german: "Die Katzen schlafen.", english: "The cats sleep." }],
  exceptions: "Some stay the same.",
  topic: "Plurals",
  tags: ["plural"],
  written: [],
  lessonKey: "a1-05",
  lessonNumber: "5",
  moduleNumber: 1,
  isSystem: true,
  origin: "lesson",
  addedAt: "2026-10-10T10:00:00Z",
  updatedAt: "2026-10-10T10:00:00Z",
  ...overrides,
});
const row = (lessonId: string, status: "started" | "completed"): LessonProgress => ({ lessonId, status, lastStepId: null, score: null, bestScore: null, updatedAt: null });

const lesson5 = note({ id: "l5" });
const lesson6 = note({ id: "l6", title: "Cases", topic: "Cases", lessonKey: "a1-06", lessonNumber: "6" });
const general = note({ id: "g", lessonKey: null, lessonNumber: null, moduleNumber: null, origin: "general" });
const mine = note({ id: "m", isSystem: false, origin: "mine", lessonKey: null });
const done = completedLessonIds([row("a1-05", "completed"), row("a1-06", "started")]);

describe("which notes are unlocked", () => {
  it("counts only completed lessons, not started ones", () => {
    expect([...done]).toEqual(["a1-05"]);
  });

  it("opens a lesson note once its lesson is completed", () => {
    expect(isNoteUnlocked(lesson5, done)).toBe(true);
    expect(isNoteUnlocked(lesson6, done)).toBe(false);
  });

  it("never locks general curated notes or the learner's own notes", () => {
    expect(isNoteUnlocked(general, new Set())).toBe(true);
    expect(isNoteUnlocked(mine, new Set())).toBe(true);
    expect(unlockedNotes([lesson5, lesson6, general, mine], new Set())).toEqual([general, mine]);
  });
});

describe("locking notes on the server", () => {
  const locked = lockNotes([lesson5, lesson6, mine], done);

  it("keeps the title, topic and lesson of a locked note but removes everything it teaches", () => {
    expect(locked[1]).toMatchObject({ id: "l6", title: "Cases", topic: "Cases", lessonKey: "a1-06", lessonNumber: "6", isLocked: true, rule: "", body: "", examples: [], exceptions: "", tags: [] });
  });

  it("leaves open notes exactly as they were", () => {
    expect(locked[0]).toBe(lesson5);
    expect(locked[2]).toBe(mine);
  });

  it("cannot be searched by what is inside a locked note", () => {
    expect(browseNotes(locked.slice(0, 2), { ...NO_NOTE_BROWSE, query: "Katzen" }).map((n) => n.id)).toEqual(["l5"]);
    expect(browseNotes(locked.slice(0, 2), { ...NO_NOTE_BROWSE, query: "Cases" }).map((n) => n.id)).toEqual(["l6"]);
  });
});

describe("a locked card", () => {
  const html = renderToStaticMarkup(createElement(NoteCard, { note: lockNotes([lesson6], done)[0], onOpen: () => {} }));
  it("says it is locked in words and shows no preview of the note", () => {
    expect(html).toContain("Locked");
    expect(html).toContain("Opens after you finish Lesson 6.");
    expect(html).not.toContain("Learn each plural");
  });
});

describe("practice only draws on unlocked notes", () => {
  const counts = { nouns: 0, nounsWithPlural: 0 };
  it("has no Cases quiz until a Cases note is unlocked", () => {
    const rich = note({ id: "c1", title: "Cases", topic: "Cases", lessonKey: "a1-06", lessonNumber: "6", examples: Array.from({ length: 6 }, (_, i) => ({ german: `Satz ${i}.`, english: `Sentence ${i}.` })) });
    expect(topicAvailability(counts, unlockedNotes([rich], new Set())).Cases.available).toBe(false);
    expect(topicAvailability(counts, unlockedNotes([rich], new Set(["a1-06"]))).Cases.available).toBe(true);
    expect(noteQuestionSupply(unlockedNotes([rich], new Set()))).toBe(0);
  });

  it("tells the learner to finish more lessons", () => {
    expect(topicAvailability(counts, []).Cases.reason).toContain("Finish more lessons");
  });
});

describe("choosing a higher level opens the notes below it", () => {
  const a1Note = note({ id: "a1", lessonKey: "a1-40", lessonNumber: "40" });
  const a2Note = note({ id: "a2", lessonKey: "a2-03", lessonNumber: "3" });

  it("keeps A1 notes lesson by lesson for an A1 learner", () => {
    expect(isNoteUnlocked(a1Note, noteUnlock([], "A1"))).toBe(false);
  });

  it("opens every A1 note once the learner chooses A2, but not the A2 notes", () => {
    const unlock = noteUnlock([], "A2");
    expect(isNoteUnlocked(a1Note, unlock)).toBe(true);
    expect(isNoteUnlocked(a2Note, unlock)).toBe(false);
  });

  it("keeps them open after starting an A2 lesson, even back at A1", () => {
    expect(isNoteUnlocked(a1Note, noteUnlock([row("a2-00", "started")], "A1"))).toBe(true);
    expect(lockNotes([a1Note], noteUnlock([], "A1"))[0].isLocked).toBe(true);
  });
});
