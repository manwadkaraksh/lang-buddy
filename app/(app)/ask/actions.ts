"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { noteSuggestionSchema } from "@/lib/notes/suggestion";
import { createClient } from "@/lib/supabase/server";

/** Deletes the signed-in learner's whole tutor chat history. */
export async function clearChatHistory() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const };

  const { error } = await supabase.from("chat_messages").delete().eq("user_id", user.id);
  if (error) return { ok: false as const };

  revalidatePath("/ask");
  return { ok: true as const };
}

const messageIdSchema = z.string().uuid();

/**
 * Saves the note the tutor suggested under a reply: a bookmark for a Grammar Guide note, or a new
 * personal note (source "chat") for a draft. The suggestion is read from the stored reply, never taken
 * from the browser. The reply is marked first, so pressing Save twice cannot save two notes.
 */
export async function acceptNoteSuggestion(messageId: string): Promise<{ ok: boolean }> {
  if (!messageIdSchema.safeParse(messageId).success) return { ok: false };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const { data: row } = await supabase
    .from("chat_messages")
    .select("suggested_note, suggestion_state")
    .eq("id", messageId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!row) return { ok: false };
  if (row.suggestion_state === "saved") return { ok: true };

  const suggestion = noteSuggestionSchema.safeParse(row.suggested_note);
  if (!suggestion.success) return { ok: false };

  const { data: claimed } = await supabase
    .from("chat_messages")
    .update({ suggestion_state: "saved" })
    .eq("id", messageId)
    .eq("user_id", user.id)
    .is("suggestion_state", null)
    .select("id");
  if (!claimed || claimed.length === 0) return { ok: false };

  const note = suggestion.data;
  const { error } =
    note.kind === "existing"
      ? await supabase.from("saved_notes").insert({ user_id: user.id, note_id: note.noteId })
      : await supabase.from("notes").insert({
          owner_id: user.id,
          source: "chat",
          title: note.title,
          rule: note.rule,
          body: "",
          examples: note.examples,
          exceptions: "",
          topic: note.topic,
        });

  if (error && error.code !== "23505") {
    logger.error("accept note suggestion failed", { code: error.code });
    // Give the learner the card back so they can try again.
    await supabase.from("chat_messages").update({ suggestion_state: null }).eq("id", messageId).eq("user_id", user.id);
    return { ok: false };
  }
  return { ok: true };
}

/** "Not now": hides the suggestion under a reply for good. */
export async function dismissNoteSuggestion(messageId: string): Promise<{ ok: boolean }> {
  if (!messageIdSchema.safeParse(messageId).success) return { ok: false };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const { error } = await supabase
    .from("chat_messages")
    .update({ suggestion_state: "dismissed" })
    .eq("id", messageId)
    .eq("user_id", user.id)
    .is("suggestion_state", null);
  return { ok: !error };
}
