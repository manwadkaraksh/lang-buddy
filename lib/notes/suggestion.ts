import { z } from "zod";
import { exampleSchema, noteContentSchema } from "@/lib/notes/note-schema";
import { normalizeForSearch } from "@/lib/words/list";

/** How many Grammar Guide notes the tutor is shown with each message (PRD 6.1). */
export const MAX_NOTE_MATCHES = 5;
/** Most examples in a drafted note. */
export const MAX_SUGGESTION_EXAMPLES = 3;

/** A Grammar Guide note offered to the tutor as something it can point to. */
export type NoteMatch = { id: string; title: string; rule: string };

const draftFields = z.object({
  title: noteContentSchema.shape.title,
  rule: noteContentSchema.shape.rule,
  topic: noteContentSchema.shape.topic,
  examples: z.array(exampleSchema).max(MAX_SUGGESTION_EXAMPLES).default([]),
});

/** What is stored on the reply and shown on the card. */
export const noteSuggestionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("existing"), noteId: z.string().uuid(), title: z.string(), rule: z.string() }),
  draftFields.extend({ kind: z.literal("draft") }),
]);

export type NoteSuggestion = z.infer<typeof noteSuggestionSchema>;
export type SuggestionState = "saved" | "dismissed" | null;

/** A suggestion as the chat screen holds it. `messageId` is the stored reply it sits under. */
export type ChatSuggestion = { messageId: string; note: NoteSuggestion; state: SuggestionState };

/**
 * Checks what the tutor sent to `suggest_note` and turns it into a suggestion, or null.
 * - A pointer to an existing note must be one of the notes the tutor was shown, so an invented
 *   id is dropped. The title and rule come from our own copy, never from the tutor.
 * - A draft must fit the note limits and use a known topic.
 */
export function parseSuggestion(input: unknown, matches: NoteMatch[]): NoteSuggestion | null {
  if (typeof input !== "object" || input === null) return null;
  const { existingNoteId, ...rest } = input as Record<string, unknown>;

  if (typeof existingNoteId === "string" && existingNoteId !== "") {
    const match = matches.find((note) => note.id === existingNoteId);
    return match ? { kind: "existing", noteId: match.id, title: match.title, rule: match.rule } : null;
  }

  const draft = draftFields.safeParse(rest);
  return draft.success ? { kind: "draft", ...draft.data } : null;
}

/** What the learner already has, so the tutor does not offer it again. */
export type SuggestionHistory = {
  /** Grammar Guide notes the learner bookmarked. */
  bookmarkedIds: ReadonlySet<string>;
  /** Titles of every note the learner can see (Grammar Guide and their own), normalised. */
  noteTitles: ReadonlySet<string>;
  /** Suggestions already made in this conversation, answered or not (see `suggestionKey`). */
  suggestedKeys: ReadonlySet<string>;
};

export function normalizeTitle(title: string): string {
  return normalizeForSearch(title).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** Identifies a suggestion: a Grammar Guide note by id, a draft by its title. */
export function suggestionKey(suggestion: NoteSuggestion): string {
  return suggestion.kind === "existing" ? `existing:${suggestion.noteId}` : `draft:${normalizeTitle(suggestion.title)}`;
}

/**
 * True when a suggestion is worth showing. It is dropped when the learner already bookmarked that
 * Grammar Guide note, already has a note with that title, or was already offered it in this conversation
 * (even if they said "Not now"). These are rules in code, so no prompt can talk its way past them.
 */
export function isNewSuggestion(suggestion: NoteSuggestion, history: SuggestionHistory): boolean {
  if (history.suggestedKeys.has(suggestionKey(suggestion))) return false;
  if (suggestion.kind === "existing") return !history.bookmarkedIds.has(suggestion.noteId);
  return !history.noteTitles.has(normalizeTitle(suggestion.title));
}
