import type { Written } from "@/lib/content/schema";
import type { NoteTopic } from "@/lib/notes/config";

export type NoteExample = { german: string; english: string };

/** Where a note comes from: a lesson, the general notes, written by the learner, or saved from an Ask reply. */
export type NoteOrigin = "lesson" | "general" | "mine" | "ask";

/** A note as the screens use it (camelCase; the `notes` table is snake_case). */
export type Note = {
  id: string;
  title: string;
  rule: string;
  body: string;
  examples: NoteExample[];
  exceptions: string;
  topic: NoteTopic;
  /** Finer themes than the topic ("greetings"), set on curated notes. */
  tags: string[];
  /** The lesson's exam-style texts (an email, letter, text messages or form) in their real shape; curated lesson notes only. */
  written: Written[];
  /** The lesson a curated lesson note belongs to ("a1-05"), with its number ("5", "E1") and its module number; null for other notes. */
  lessonKey: string | null;
  lessonNumber: string | null;
  moduleNumber: number | null;
  /** True for Grammar Guide notes (no owner). Learners can bookmark these but not edit them. */
  isSystem: boolean;
  /** Set on the server for a curated lesson note whose lesson is not finished yet: its content has been removed (see `lockNotes`). */
  isLocked?: boolean;
  /** Where the note comes from (see NoteOrigin). */
  origin: NoteOrigin;
  /** When the note was written, or when the learner bookmarked it. Used to sort My notes. */
  addedAt: string;
  updatedAt: string;
};
