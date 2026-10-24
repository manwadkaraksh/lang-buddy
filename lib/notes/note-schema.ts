import { z } from "zod";
import { LESSON_ID_PATTERN } from "../content/lesson-id";
import {
  MAX_BODY_CHARS,
  MAX_EXAMPLES,
  MAX_EXAMPLE_CHARS,
  MAX_EXCEPTIONS_CHARS,
  MAX_RULE_CHARS,
  MAX_TITLE_CHARS,
  NOTE_TOPICS,
} from "./config";

export const exampleSchema = z.object({
  german: z.string().trim().min(1).max(MAX_EXAMPLE_CHARS),
  english: z.string().trim().max(MAX_EXAMPLE_CHARS),
});

/** The content of a note, as a learner writes it and as a seed file holds it. */
export const noteContentSchema = z.object({
  title: z.string().trim().min(1).max(MAX_TITLE_CHARS),
  rule: z.string().trim().min(1).max(MAX_RULE_CHARS),
  body: z.string().trim().max(MAX_BODY_CHARS),
  examples: z.array(exampleSchema).max(MAX_EXAMPLES),
  exceptions: z.string().trim().max(MAX_EXCEPTIONS_CHARS),
  topic: z.enum(NOTE_TOPICS),
});

/**
 * A learner's own note. The rule line is optional: the editor has no rule field, so a new note has none, and older
 * notes and notes saved from chat keep theirs.
 */
export const personalNoteSchema = noteContentSchema.extend({ rule: z.string().trim().max(MAX_RULE_CHARS) });

/** A system note file in content/notes/. */
export const seedNoteSchema = noteContentSchema.extend({
  key: z.string().regex(/^[a-z0-9-]+$/).max(60),
  /** The lesson the note belongs to: "a1-05", or "a1-e1" for an extra. The seed script looks up its number and module. Left out for a general note. */
  lessonId: z.string().regex(LESSON_ID_PATTERN).optional(),
  /** Finer themes than the topic ("greetings", "numbers"), searchable. */
  tags: z.array(z.string().trim().min(1).max(30)).max(8).default([]),
});

export type NoteContent = z.infer<typeof noteContentSchema>;
export type SeedNote = z.infer<typeof seedNoteSchema>;
