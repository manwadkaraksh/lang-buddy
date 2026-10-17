"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { noteContentSchema } from "@/lib/notes/note-schema";
import { NOTE_SELECT, toNote, type NoteRow } from "@/lib/notes/notes";
import { noteSnapshotSchema, type NoteSnapshot } from "@/lib/notes/snapshot";
import type { Note } from "@/lib/notes/types";

// Server actions for notes. The owner is always the signed-in learner, never something the browser sends,
// and Row Level Security limits every query to the learner's own rows.

const saveSchema = noteContentSchema.extend({ id: z.string().uuid().optional() });

async function currentUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

export type SaveNoteResult = { ok: true; note: Note } | { ok: false };

/** Creates a personal note, or updates one of the learner's own when an id is given. */
export async function saveNote(input: z.input<typeof saveSchema>): Promise<SaveNoteResult> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { id, ...content } = parsed.data;

  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false };

  const request = id
    ? supabase.from("notes").update({ ...content, updated_at: new Date().toISOString() }).eq("id", id)
    : supabase.from("notes").insert({ ...content, owner_id: userId, source: "manual" });
  const { data, error } = await request.select(NOTE_SELECT).returns<NoteRow[]>().maybeSingle();
  if (error || !data) {
    logger.error("save note failed", { code: error?.code });
    return { ok: false };
  }
  return { ok: true, note: toNote(data) };
}

export type DeleteNoteResult = { ok: true; snapshot: NoteSnapshot } | { ok: false };

/** Deletes one of the learner's own notes and returns what was removed, so Undo can put it back. */
export async function deleteNote(noteId: string): Promise<DeleteNoteResult> {
  if (!z.string().uuid().safeParse(noteId).success) return { ok: false };
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false };

  const { data: row } = await supabase
    .from("notes")
    .select(`${NOTE_SELECT}, source`)
    .eq("id", noteId)
    .eq("owner_id", userId)
    .returns<(NoteRow & { source: "manual" | "chat" })[]>()
    .maybeSingle();
  if (!row) return { ok: false };

  const { error } = await supabase.from("notes").delete().eq("id", noteId);
  if (error) return { ok: false };

  return {
    ok: true,
    snapshot: {
      id: row.id,
      title: row.title,
      rule: row.rule,
      body: row.body,
      examples: row.examples ?? [],
      exceptions: row.exceptions,
      topic: row.topic,
      source: row.source,
      createdAt: row.created_at,
    },
  };
}

/** Undo for deleteNote. */
export async function restoreNote(input: unknown): Promise<{ ok: boolean }> {
  const parsed = noteSnapshotSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false };

  const { createdAt, ...rest } = parsed.data;
  const { error } = await supabase.from("notes").insert({ ...rest, owner_id: userId, created_at: createdAt });
  if (error && error.code !== "23505") {
    logger.error("restore note failed", { code: error.code });
    return { ok: false };
  }
  return { ok: true };
}

/** Bookmarks a Grammar Guide note. Bookmarking twice is harmless. */
export async function bookmarkNote(noteId: string): Promise<{ ok: boolean }> {
  if (!z.string().uuid().safeParse(noteId).success) return { ok: false };
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false };

  const { error } = await supabase.from("saved_notes").insert({ user_id: userId, note_id: noteId });
  if (error && error.code !== "23505") {
    logger.error("bookmark note failed", { code: error.code });
    return { ok: false };
  }
  return { ok: true };
}

export async function removeBookmark(noteId: string): Promise<{ ok: boolean }> {
  if (!z.string().uuid().safeParse(noteId).success) return { ok: false };
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false };

  const { error } = await supabase.from("saved_notes").delete().eq("note_id", noteId).eq("user_id", userId);
  if (error) {
    logger.error("remove bookmark failed", { code: error.code });
    return { ok: false };
  }
  return { ok: true };
}
