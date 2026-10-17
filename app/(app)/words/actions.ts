"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { MAX_WORD_CHARS } from "@/lib/words/config";
import { findEntryById } from "@/lib/words/dictionary";
import { newReviewRow } from "@/lib/words/new-review-card";

const saveSchema = z.object({
  entryId: z.string().uuid(),
  german: z.string().trim().min(1).max(MAX_WORD_CHARS),
  source: z.enum(["chat", "lesson", "dictionary", "translator"]),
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

/** Undo for saveWord. The review card goes with it (on delete cascade). RLS limits this to the learner's own words. */
export async function deleteWord(wordId: string): Promise<{ ok: boolean }> {
  if (!z.string().uuid().safeParse(wordId).success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("words").delete().eq("id", wordId);
  return { ok: !error };
}
