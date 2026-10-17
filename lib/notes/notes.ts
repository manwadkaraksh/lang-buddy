import type { SupabaseClient } from "@supabase/supabase-js";
import { GUIDE_SEARCH_LIMIT, NOTE_TOPICS, type NoteTopic } from "@/lib/notes/config";
import { buildTsQuery } from "@/lib/notes/search";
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
  created_at: string;
  updated_at: string;
};

export const NOTE_SELECT = "id, owner_id, title, rule, body, examples, exceptions, topic, created_at, updated_at";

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
    isSystem: row.owner_id === null,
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
  { query, topic }: { query: string; topic: NoteTopic | null },
): Promise<Note[]> {
  const tsQuery = buildTsQuery(query);
  if (query.trim() !== "" && tsQuery === null) return [];

  if (tsQuery) {
    const { data, error } = await supabase.rpc("search_system_notes", {
      query_text: tsQuery,
      topic_filter: topic,
      result_limit: GUIDE_SEARCH_LIMIT,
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

/** The ids of the system notes the learner has bookmarked. */
export async function getBookmarkedIds(supabase: SupabaseClient): Promise<string[]> {
  const { data, error } = await supabase.from("saved_notes").select("note_id").returns<{ note_id: string }[]>();
  if (error) throw new Error(`bookmarks load failed: ${error.code}`);
  return (data ?? []).map((row) => row.note_id);
}

type BookmarkRow = { created_at: string; notes: NoteRow | NoteRow[] | null };

/** My notes: the learner's own notes plus the system notes they bookmarked, newest first. */
export async function getMyNotes(supabase: SupabaseClient): Promise<Note[]> {
  const [own, bookmarks] = await Promise.all([
    supabase.from("notes").select(NOTE_SELECT).not("owner_id", "is", null).returns<NoteRow[]>(),
    supabase.from("saved_notes").select(`created_at, notes(${NOTE_SELECT})`).returns<BookmarkRow[]>(),
  ]);
  if (own.error) throw new Error(`my notes load failed: ${own.error.code}`);
  if (bookmarks.error) throw new Error(`bookmarks load failed: ${bookmarks.error.code}`);

  const notes = (own.data ?? []).map((row) => toNote(row));
  for (const bookmark of bookmarks.data ?? []) {
    const row = Array.isArray(bookmark.notes) ? bookmark.notes[0] : bookmark.notes;
    if (row) notes.push(toNote(row, bookmark.created_at));
  }
  return notes.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}
