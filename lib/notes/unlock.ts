import type { LessonProgress } from "@/lib/content/course-progress";
import { LEVEL_IDS, levelFromProfile, levelOf, type LevelId } from "@/lib/content/levels";
import type { Note } from "@/lib/notes/types";

/** The lessons the learner has finished: a lesson's curated note opens once its lesson is completed (the same moment the Done screen shows it). */
export function completedLessonIds(progress: LessonProgress[]): Set<string> {
  return new Set(progress.filter((row) => row.status === "completed").map((row) => row.lessonId));
}

/** What opens lesson notes: the finished lessons, and every level below the one the learner works at. */
export type NoteUnlock = { completed: Set<string>; coveredLevels: Set<LevelId> };

/**
 * A learner who chose A2, or started any A2 lesson, already knows A1, so every A1 note opens for them (PRD 8.7). Notes of
 * their own level still open lesson by lesson.
 */
export function noteUnlock(progress: LessonProgress[], profileLevel?: string | null): NoteUnlock {
  const reached = [levelFromProfile(profileLevel), ...progress.map((row) => levelOf(row.lessonId))].filter((level): level is LevelId => level !== null);
  const highest = Math.max(0, ...reached.map((level) => LEVEL_IDS.indexOf(level)));
  return { completed: completedLessonIds(progress), coveredLevels: new Set(LEVEL_IDS.slice(0, highest)) };
}

const asUnlock = (unlock: NoteUnlock | Set<string>): NoteUnlock => (unlock instanceof Set ? { completed: unlock, coveredLevels: new Set() } : unlock);

/** Only a curated lesson note can be locked. Personal notes, notes saved from Ask and general curated notes are always open. */
export function isNoteUnlocked(note: Pick<Note, "isSystem" | "lessonKey">, unlock: NoteUnlock | Set<string>): boolean {
  const { completed, coveredLevels } = asUnlock(unlock);
  if (!note.isSystem || note.lessonKey === null) return true;
  const level = levelOf(note.lessonKey);
  return completed.has(note.lessonKey) || (level !== null && coveredLevels.has(level));
}

/** The notes a learner can read and be quizzed on. */
export function unlockedNotes(notes: Note[], unlock: NoteUnlock | Set<string>): Note[] {
  return notes.filter((note) => isNoteUnlocked(note, unlock));
}

/**
 * Every note, with the locked ones stripped of their content on the server, so a locked note's text never reaches the
 * browser (not in the page, not in search). A locked note keeps its title, topic and lesson, so the learner can see what is coming.
 */
export function lockNotes(notes: Note[], unlock: NoteUnlock | Set<string>): Note[] {
  return notes.map((note) =>
    isNoteUnlocked(note, unlock) ? note : { ...note, isLocked: true, rule: "", body: "", examples: [], exceptions: "", tags: [], written: [] },
  );
}
