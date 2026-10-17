import type { NoteTopic } from "@/lib/notes/config";

export type NoteExample = { german: string; english: string };

/** A note as the screens use it (camelCase; the `notes` table is snake_case). */
export type Note = {
  id: string;
  title: string;
  rule: string;
  body: string;
  examples: NoteExample[];
  exceptions: string;
  topic: NoteTopic;
  /** True for Grammar Guide notes (no owner). Learners can bookmark these but not edit them. */
  isSystem: boolean;
  /** When the note was written, or when the learner bookmarked it. Used to sort My notes. */
  addedAt: string;
  updatedAt: string;
};
