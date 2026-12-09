import type { LessonProgress } from "@/lib/content/course-progress";
import type { Note } from "@/lib/notes/types";

/** The lessons the learner has finished: a lesson's curated note opens once its lesson is completed (the same moment the Done screen shows it). */
export function completedLessonIds(progress: LessonProgress[]): Set<string> {
  return new Set(progress.filter((row) => row.status === "completed").map((row) => row.lessonId));
}

/** Only a curated lesson note can be locked. Personal notes, notes saved from Ask and general curated notes are always open. */
export function isNoteUnlocked(note: Pick<Note, "isSystem" | "lessonKey">, completed: Set<string>): boolean {
  return !note.isSystem || note.lessonKey === null || completed.has(note.lessonKey);
}

/** The notes a learner can read and be quizzed on. */
export function unlockedNotes(notes: Note[], completed: Set<string>): Note[] {
  return notes.filter((note) => isNoteUnlocked(note, completed));
}

/**
 * Every note, with the locked ones stripped of their content on the server, so a locked note's text never reaches the
 * browser (not in the page, not in search). A locked note keeps its title, topic and lesson, so the learner can see what is coming.
 */
export function lockNotes(notes: Note[], completed: Set<string>): Note[] {
  return notes.map((note) =>
    isNoteUnlocked(note, completed) ? note : { ...note, isLocked: true, rule: "", body: "", examples: [], exceptions: "", tags: [], written: [] },
  );
}
