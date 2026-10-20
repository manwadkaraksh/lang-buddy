"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { condenseNoteBody } from "@/lib/ai/condense-note";
import { fitNoteBody } from "@/lib/notes/reply-body";
import { noteSuggestionSchema } from "@/lib/notes/suggestion";
import { createClient } from "@/lib/supabase/server";

/** Deletes the signed-in learner's whole tutor chat history, and the topic tags that came from it (PRD 6.2). */
export async function clearChatHistory() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const };

  const { error } = await supabase.from("chat_messages").delete().eq("user_id", user.id);
  if (error) return { ok: false as const };
  const { error: tagsError } = await supabase.from("chat_topic_events").delete().eq("user_id", user.id);
  if (tagsError) return { ok: false as const };

  revalidatePath("/ask");
  return { ok: true as const };
}

const messageIdSchema = z.string().uuid();

/**
 * Saves the note the tutor suggested under a reply: a new personal note (source "chat") for a draft. A pointer to a
 * curated note has nothing to save (the card links to it in Notes). The draft keeps the whole reply as its body, condensed to its gist when the reply is too long for a note. The suggestion and
 * the reply are read from the stored message, never taken from the browser. The reply is marked first, so pressing Save twice cannot save two notes.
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
    .select("suggested_note, suggestion_state, content")
    .eq("id", messageId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!row) return { ok: false };
  if (row.suggestion_state === "saved") return { ok: true };

  const suggestion = noteSuggestionSchema.safeParse(row.suggested_note);
  if (!suggestion.success || suggestion.data.kind === "existing") return { ok: false };

  const { data: claimed } = await supabase
    .from("chat_messages")
    .update({ suggestion_state: "saved" })
    .eq("id", messageId)
    .eq("user_id", user.id)
    .is("suggestion_state", null)
    .select("id");
  if (!claimed || claimed.length === 0) return { ok: false };

  const note = suggestion.data;
  // A draft keeps the whole reply. A reply too long for a note is condensed to its gist; if that fails the
  // save fails (and the card comes back) rather than saving a cut-off note.
  let body = "";
  if (note.kind === "draft") {
    try {
      body = (await fitNoteBody(String(row.content ?? ""), condenseNoteBody)) ?? "";
    } catch (error) {
      logger.error("condense note failed", { type: String(error) });
    }
    if (!body) {
      await supabase.from("chat_messages").update({ suggestion_state: null }).eq("id", messageId).eq("user_id", user.id);
      return { ok: false };
    }
  }
  const { error } = await supabase.from("notes").insert({
    owner_id: user.id,
    source: "chat",
    title: note.title,
    rule: note.rule,
    // The whole reply the learner saw, tables and explanations included, read from the stored message.
    body,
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
