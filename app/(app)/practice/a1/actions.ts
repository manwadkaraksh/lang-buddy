"use server";

import { z } from "zod";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";
import { a1EntryRef } from "@/lib/vocabulary/list";
import { findEntryByLemma } from "@/lib/words/dictionary";
import type { WordEntry } from "@/lib/words/types";

export type A1EntryResult = { ok: true; entry: WordEntry } | { ok: false };

/**
 * The full Dictionary entry for one word of the A1 list, for its card. Only list words can be asked for, and the entry
 * comes from the stored Dictionary (seeded from the list), so this never calls Claude.
 */
export async function getA1Entry(id: unknown): Promise<A1EntryResult> {
  const parsed = z.string().max(80).safeParse(id);
  if (!parsed.success) return { ok: false };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const ref = a1EntryRef(parsed.data);
  if (!ref) return { ok: false };
  try {
    const entry = await findEntryByLemma(ref.lemma, ref.partOfSpeech);
    return entry ? { ok: true, entry } : { ok: false };
  } catch (error) {
    logger.error("a1 entry failed", { type: error instanceof Error ? error.name : String(error) });
    return { ok: false };
  }
}
