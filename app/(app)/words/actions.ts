"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { lessonTag } from "@/lib/learn/lesson-tag";
import { logger } from "@/lib/logger";
import { MAX_WORD_CHARS } from "@/lib/words/config";
import { findEntryById } from "@/lib/words/dictionary";
import { newReviewRow } from "@/lib/words/new-review-card";
import { SAVED_WORD_SELECT, toSavedWord, type SavedWordRow } from "@/lib/words/saved-words";
import { snapshotToRows, toSnapshot, wordSnapshotSchema, type WordSnapshot } from "@/lib/words/snapshot";

const saveSchema = z.object({
  entryId: z.string().uuid(),
  german: z.string().trim().min(1).max(MAX_WORD_CHARS),
  source: z.enum(["chat", "lesson", "dictionary", "translator"]),
  /** The lesson the word was tapped in. Only its id is sent; the number and module are worked out here. */
  lessonId: z.string().regex(/^[a-z0-9][a-z0-9.-]*$/).max(24).optional(),
});

export type SaveWordResult = { ok: true; wordId: string } | { ok: false };

/**
 * Saves a dictionary entry to the learner's Wortschatz and creates its FSRS card.
 * The word's content is copied from the cached entry on the server, never trusted from the browser.
 */
export async function saveWord(input: z.input<typeof saveSchema>): Promise<SaveWordResult> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const entry = await findEntryById(parsed.data.entryId);
  if (!entry) return { ok: false };

  const { data: word, error } = await supabase
    .from("words")
    .insert({
      user_id: user.id,
      entry_id: entry.id,
      german: parsed.data.german,
      lemma: entry.lemma,
      article: entry.article,
      plural: entry.plural,
      part_of_speech: entry.partOfSpeech,
      english: entry.english,
      example: entry.example,
      source: parsed.data.source,
      ...(parsed.data.source === "lesson" && parsed.data.lessonId ? lessonTag(parsed.data.lessonId) : {}),
    })
    .select("id")
    .single();

  if (error?.code === "23505") {
    // Already saved: treat it as success so the card just shows "Saved".
    const { data: existing } = await supabase
      .from("words")
      .select("id")
      .eq("lemma", entry.lemma)
      .eq("part_of_speech", entry.partOfSpeech)
      .maybeSingle();
    return existing ? { ok: true, wordId: existing.id as string } : { ok: false };
  }
  if (error || !word) {
    logger.error("save word failed", { code: error?.code });
    return { ok: false };
  }

  const { error: reviewError } = await supabase.from("reviews").insert(newReviewRow(user.id, word.id as string));
  if (reviewError) {
    // A word without a card would never be reviewed, so undo the save.
    await supabase.from("words").delete().eq("id", word.id);
    logger.error("save review card failed", { code: reviewError.code });
    return { ok: false };
  }

  return { ok: true, wordId: word.id as string };
}

export type DeleteWordResult = { ok: true; snapshot: WordSnapshot } | { ok: false };

/**
 * Deletes one of the learner's words (the review card goes with it, on delete cascade) and returns
 * what was removed, so Undo can put it back exactly as it was. RLS limits this to the learner's own words.
 * Also the Undo for saveWord, which ignores the snapshot.
 */
export async function deleteWord(wordId: string): Promise<DeleteWordResult> {
  if (!z.string().uuid().safeParse(wordId).success) return { ok: false };
  const supabase = await createClient();

  const { data: row } = await supabase
    .from("words")
    .select(SAVED_WORD_SELECT)
    .eq("id", wordId)
    .returns<SavedWordRow[]>()
    .maybeSingle();
  if (!row) return { ok: false };

  const { error } = await supabase.from("words").delete().eq("id", wordId);
  if (error) return { ok: false };

  return { ok: true, snapshot: toSnapshot(toSavedWord(row)) };
}

/** Undo for deleteWord: puts a deleted word and its card back. The owner is always the signed-in learner. */
export async function restoreWord(input: unknown): Promise<{ ok: boolean }> {
  const parsed = wordSnapshotSchema.safeParse(input);
  if (!parsed.success) return { ok: false };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const { word, review } = snapshotToRows(user.id, parsed.data);
  const { error } = await supabase.from("words").insert(word);
  if (error && error.code !== "23505") {
    logger.error("restore word failed", { code: error.code });
    return { ok: false };
  }

  // Words saved before cards existed would have none; give them a fresh one.
  const { error: reviewError } = await supabase
    .from("reviews")
    .insert(review ?? newReviewRow(user.id, word.id));
  if (reviewError && reviewError.code !== "23505") {
    await supabase.from("words").delete().eq("id", word.id);
    logger.error("restore review card failed", { code: reviewError.code });
    return { ok: false };
  }
  return { ok: true };
}
