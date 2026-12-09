import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { Written } from "@/lib/content/schema";
import { GUIDE_SEARCH_LIMIT, NOTE_TOPICS, type NoteTopic } from "@/lib/notes/config";
import { logger } from "@/lib/logger";
import { fetchAllRows } from "@/lib/supabase/fetch-all";
import { buildTsQuery } from "@/lib/notes/search";
import {
  MAX_NOTE_MATCHES,
  noteSuggestionSchema,
  normalizeTitle,
  suggestionKey,
  type NoteMatch,
  type SuggestionHistory,
} from "@/lib/notes/suggestion";
import type { Note, NoteExample } from "@/lib/notes/types";

// Data access for notes. Maps snake_case rows to camelCase at this boundary.

export type NoteRow = {
  id: string;
  owner_id: string | null;
  title: string;
  rule: string;
  body: string;
  examples: NoteExample[] | null;
  exceptions: string;
  topic: NoteTopic;
  tags: string[] | null;
  written?: unknown;
  lesson_key: string | null;
  lesson_number: string | null;
  module_number: number | null;
  source: "system" | "chat" | "lesson" | "manual";
  created_at: string;
  updated_at: string;
};

export const NOTE_SELECT = "id, owner_id, title, rule, body, examples, exceptions, topic, tags, written, lesson_key, lesson_number, module_number, source, created_at, updated_at";

/** Texts that do not match the current shape are dropped rather than breaking the note. */
function parseWritten(value: unknown): Written[] {
  const parsed = z.array(Written).safeParse(value ?? []);
  return parsed.success ? parsed.data : [];
}

/** `addedAt` is when the learner bookmarked a system note; for other notes it is when they were written. */
export function toNote(row: NoteRow, addedAt?: string): Note {
  return {
    id: row.id,
    title: row.title,
    rule: row.rule,
    body: row.body,
    examples: row.examples ?? [],
    exceptions: row.exceptions,
    topic: row.topic,
    tags: row.tags ?? [],
    written: parseWritten(row.written),
    lessonKey: row.lesson_key,
    lessonNumber: row.lesson_number,
    moduleNumber: row.module_number,
    isSystem: row.owner_id === null,
    origin: row.owner_id === null ? (row.lesson_key ? "lesson" : "general") : row.source === "chat" ? "ask" : "mine",
    addedAt: addedAt ?? row.created_at,
    updatedAt: row.updated_at,
  };
}

export function parseTopic(value: unknown): NoteTopic | null {
  return NOTE_TOPICS.find((topic) => topic === value) ?? null;
}

/**
 * The Grammar Guide: every system note, or, when the learner searches, the best matches first.
 * A search that has no searchable words (only "the", "how"...) returns an empty list.
 */
export async function getGuideNotes(
  supabase: SupabaseClient,
  { query, topic, limit = GUIDE_SEARCH_LIMIT }: { query: string; topic: NoteTopic | null; limit?: number },
): Promise<Note[]> {
  const tsQuery = buildTsQuery(query);
  if (query.trim() !== "" && tsQuery === null) return [];

  if (tsQuery) {
    const { data, error } = await supabase.rpc("search_system_notes", {
      query_text: tsQuery,
      topic_filter: topic,
      result_limit: limit,
    });
    if (error) throw new Error(`grammar guide search failed: ${error.code}`);
    return ((data ?? []) as NoteRow[]).map((row) => toNote(row));
  }

  let request = supabase.from("notes").select(NOTE_SELECT).is("owner_id", null);
  if (topic) request = request.eq("topic", topic);
  const { data, error } = await request.order("title").returns<NoteRow[]>();
  if (error) throw new Error(`grammar guide load failed: ${error.code}`);
  return (data ?? []).map((row) => toNote(row));
}

/** Every note the learner can see: the curated notes (the same for everyone) and their own. Row Level Security does the filtering. */
export async function getAllNotes(supabase: SupabaseClient): Promise<Note[]> {
  const { data, error } = await fetchAllRows<NoteRow>((from, to) => supabase.from("notes").select(NOTE_SELECT).order("id").range(from, to).returns<NoteRow[]>());
  if (error) throw new Error(`notes load failed: ${error.code}`);
  return data.map((row) => toNote(row)).sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

/**
 * The Grammar Guide notes closest to a learner's message, for the tutor to point to (PRD 6.1).
 * A failed search is logged and returns nothing, so it never stops the chat.
 */
export async function findNoteMatches(supabase: SupabaseClient, message: string): Promise<NoteMatch[]> {
  try {
    const notes = await getGuideNotes(supabase, { query: message, topic: null, limit: MAX_NOTE_MATCHES });
    return notes.map(({ id, title, rule }) => ({ id, title, rule }));
  } catch (error) {
    logger.warn("note match search failed", { error: String(error) });
    return [];
  }
}

/**
 * What the learner already has and what they were already offered in this conversation, for
 * `isNewSuggestion`. If a lookup fails it is logged and treated as empty: better one repeat than no card.
 */
export async function loadSuggestionHistory(
  supabase: SupabaseClient,
  conversationId: string,
): Promise<SuggestionHistory> {
  const [bookmarks, titles, offered] = await Promise.all([
    supabase.from("saved_notes").select("note_id").returns<{ note_id: string }[]>(),
    supabase.from("notes").select("title").returns<{ title: string }[]>(),
    supabase
      .from("chat_messages")
      .select("suggested_note")
      .eq("conversation_id", conversationId)
      .not("suggested_note", "is", null)
      .returns<{ suggested_note: unknown }[]>(),
  ]);
  if (bookmarks.error || titles.error || offered.error) {
    logger.warn("suggestion history lookup failed", {
      code: bookmarks.error?.code ?? titles.error?.code ?? offered.error?.code,
    });
  }

  const suggestedKeys = new Set<string>();
  for (const row of offered.data ?? []) {
    const parsed = noteSuggestionSchema.safeParse(row.suggested_note);
    if (parsed.success) suggestedKeys.add(suggestionKey(parsed.data));
  }
  return {
    bookmarkedIds: new Set((bookmarks.data ?? []).map((row) => row.note_id)),
    noteTitles: new Set((titles.data ?? []).map((row) => normalizeTitle(row.title))),
    suggestedKeys,
  };
}
