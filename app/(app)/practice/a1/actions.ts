"use server";

import { z } from "zod";
import { logger } from "@/lib/logger";
import { buildA1Quiz, topicOfFormat } from "@/lib/quiz/a1-questions";
import { parseA1Round, pickA1Round } from "@/lib/quiz/a1-select";
import { gradeReview } from "@/lib/quiz/grade";
import { A1_FORMATS, type QuizQuestion } from "@/lib/quiz/types";
import { createClient } from "@/lib/supabase/server";
import { a1EntryRef, getA1Sources, levelOfItem } from "@/lib/vocabulary/list";
import { A1_PROGRESS_SELECT, loadA1Progress, toReviewSnapshot, type A1ProgressRow } from "@/lib/vocabulary/progress";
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

export type StartA1QuizResult = { ok: true; questions: QuizQuestion[] } | { ok: false; reason: "not_ready" | "failed" };

const startSchema = z.object({
  round: z.object({ kind: z.string().max(20), value: z.string().max(40).optional() }),
  length: z.union([z.literal(10), z.literal(20)]),
  level: z.enum(["a1", "a2"]).default("a1"),
});

/**
 * Starts one round of the A1 vocabulary quiz: picks the words (due first, then missed, then new) and builds the
 * questions in code from the A1 word list. No Claude call, so it is instant and has no hourly limit.
 */
export async function startA1Quiz(input: unknown): Promise<StartA1QuizResult> {
  const parsed = startSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "failed" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, reason: "failed" };

  try {
    const loaded = await loadA1Progress(supabase);
    if (!loaded.isReady) return { ok: false, reason: "not_ready" };
    const sources = getA1Sources(parsed.data.level);
    const candidates = sources.map((source) => ({ id: source.item.id, type: source.type, theme: source.item.theme }));
    const ids = pickA1Round(candidates, loaded.progress, parseA1Round(parsed.data.round), parsed.data.length);
    const byId = new Map(sources.map((source) => [source.item.id, source]));
    const questions = buildA1Quiz(ids.map((id) => byId.get(id)!), sources);
    return questions.length > 0 ? { ok: true, questions } : { ok: false, reason: "failed" };
  } catch (error) {
    logger.error("a1 quiz start failed", { type: error instanceof Error ? error.message : String(error) });
    return { ok: false, reason: "failed" };
  }
}

const answerSchema = z.object({
  itemId: z.string().regex(/^w\.[a-z0-9-]+$/).max(80),
  format: z.enum(A1_FORMATS),
  correct: z.boolean(),
});

/**
 * Saves one answer of the A1 quiz: it moves the word's own FSRS card on (right is "Good", wrong is "Again"), counts the
 * answers right in a row (for "known"), and adds the answer to quiz_attempts so Progress and Focus next see it. The topic
 * is worked out here from the word and the format, never taken from the browser. The browser checks the answer for
 * instant feedback; this only records the learner's own study.
 */
export async function recordA1Answer(input: z.input<typeof answerSchema>): Promise<{ ok: boolean }> {
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const level = levelOfItem(parsed.data.itemId);
  const source = level ? getA1Sources(level).find((candidate) => candidate.item.id === parsed.data.itemId) : undefined;
  if (!source) return { ok: false };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const { data: row, error: readError } = await supabase
    .from("a1_progress")
    .select(A1_PROGRESS_SELECT)
    .eq("item_id", source.item.id)
    .returns<A1ProgressRow[]>()
    .maybeSingle();
  if (readError) {
    logger.error("a1 progress read failed", { code: readError.code });
    return { ok: false };
  }

  const { error } = await supabase.from("a1_progress").upsert(
    {
      user_id: user.id,
      item_id: source.item.id,
      ...gradeReview(row ? toReviewSnapshot(row) : null, parsed.data.correct),
      correct_streak: parsed.data.correct ? (row?.correct_streak ?? 0) + 1 : 0,
    },
    { onConflict: "user_id,item_id" },
  );
  if (error) {
    logger.error("a1 progress save failed", { code: error.code });
    return { ok: false };
  }

  const { error: attemptError } = await supabase.from("quiz_attempts").insert({
    user_id: user.id,
    vocab_item_id: source.item.id,
    question_type: "a1_word",
    topic: topicOfFormat(source, parsed.data.format),
    correct: parsed.data.correct,
  });
  if (attemptError) logger.error("a1 attempt save failed", { code: attemptError.code });
  return { ok: !attemptError };
}
