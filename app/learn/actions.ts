"use server";

import { z } from "zod";
import type { Given } from "@/lib/content/check-answer";
import { getCourse, getLesson } from "@/lib/content/load";
import type { Lesson } from "@/lib/content/schema";
import { answersForPlayer, checkStoredAnswer, GivenSchema, scoreFromStored, type StoredAnswer } from "@/lib/learn/saved-answer";
import { lessonWordRows } from "@/lib/learn/lesson-words";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";
import { newReviewRow } from "@/lib/words/new-review-card";

// Saving progress never throws into the player: every action returns { ok: false } on any problem and the lesson goes on.

const LessonId = z.string().regex(/^[a-z0-9][a-z0-9.-]*$/).max(24);
const StepId = z.string().max(80);
const QuestionId = z.string().max(80);

/** The signed-in user's id and the lesson they named, or null when either is not valid. */
/** The module (1 to 9) a lesson belongs to, from course.json. */
function moduleNumberOf(lessonId: string): number | null {
  const index = getCourse().modules.findIndex((module) => module.lessonIds.includes(lessonId));
  return index === -1 ? null : index + 1;
}

async function context(lessonId: string) {
  const id = LessonId.safeParse(lessonId);
  if (!id.success) return null;
  const lesson = getLesson(id.data);
  if (!lesson) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { supabase, userId: user.id, lesson };
}

export type OpenProgress =
  | { ok: true; progress: null }
  | { ok: true; progress: { status: "started" | "completed"; resumeStepId: string | null; answers: Record<string, Given>; tasksDone: boolean[]; bestScore: number | null } }
  | { ok: false };

/**
 * What the player needs when a lesson opens. A lesson in progress comes back with its saved step, answers and ticks; a
 * finished lesson comes back as a fresh run (nothing to resume) that remembers the best score.
 */
export async function openLessonProgress(lessonId: string): Promise<OpenProgress> {
  const ctx = await context(lessonId);
  if (!ctx) return { ok: false };
  const { data, error } = await ctx.supabase
    .from("lesson_progress")
    .select("status, last_step_id, answers, tasks_done, best_score")
    .eq("lesson_id", lessonId)
    .maybeSingle();
  if (error) {
    logger.error("open lesson progress failed", { code: error.code });
    return { ok: false };
  }
  if (!data) return { ok: true, progress: null };
  const started = data.status === "started";
  return {
    ok: true,
    progress: {
      status: data.status as "started" | "completed",
      resumeStepId: started ? (data.last_step_id as string | null) : null,
      answers: started ? answersForPlayer(ctx.lesson, (data.answers ?? {}) as Record<string, unknown>) : {},
      tasksDone: started ? padTasks(ctx.lesson, (data.tasks_done ?? []) as boolean[]) : ctx.lesson.task.checklist.map(() => false),
      bestScore: (data.best_score as number | null) ?? null,
    },
  };
}

function padTasks(lesson: Lesson, saved: boolean[]): boolean[] {
  return lesson.task.checklist.map((_, i) => saved[i] === true);
}

/** Makes sure a progress row exists (a new one starts as "started"); an existing row is left as it is. */
async function ensureRow(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, lessonId: string) {
  const { error } = await supabase.from("lesson_progress").upsert({ user_id: userId, lesson_id: lessonId }, { onConflict: "user_id,lesson_id", ignoreDuplicates: true });
  return !error;
}

export type SaveResult = { ok: boolean };

/** Remembers the step the learner is on, so the lesson reopens there. A finished lesson stays finished. */
export async function saveStep(lessonId: string, stepId: string): Promise<SaveResult> {
  const ctx = await context(lessonId);
  const step = StepId.safeParse(stepId);
  if (!ctx || !step.success || !ctx.lesson.steps.some((s) => s.id === step.data)) return { ok: false };
  if (!(await ensureRow(ctx.supabase, ctx.userId, lessonId))) return { ok: false };
  const { error } = await ctx.supabase
    .from("lesson_progress")
    .update({ last_step_id: step.data, updated_at: new Date().toISOString() })
    .eq("lesson_id", lessonId)
    .eq("status", "started");
  if (error) logger.error("save step failed", { code: error.code });
  return { ok: !error };
}

/** Saves one quiz answer, merged into the answers already saved. The server checks it against the lesson's answer key. */
export async function saveAnswer(lessonId: string, questionId: string, given: unknown): Promise<SaveResult> {
  const ctx = await context(lessonId);
  const question = QuestionId.safeParse(questionId);
  const parsed = GivenSchema.safeParse(given);
  if (!ctx || !question.success || !parsed.success) return { ok: false };
  const stored = checkStoredAnswer(ctx.lesson, question.data, parsed.data);
  if (!stored) return { ok: false };
  if (!(await ensureRow(ctx.supabase, ctx.userId, lessonId))) return { ok: false };

  const { data: row } = await ctx.supabase.from("lesson_progress").select("answers").eq("lesson_id", lessonId).maybeSingle();
  const answers = { ...((row?.answers ?? {}) as Record<string, StoredAnswer>), [question.data]: stored };
  const { error } = await ctx.supabase
    .from("lesson_progress")
    .update({ answers, updated_at: new Date().toISOString() })
    .eq("lesson_id", lessonId)
    .eq("status", "started");
  if (error) logger.error("save answer failed", { code: error.code });
  return { ok: !error };
}

/** Saves the ticks on the real-world task checklist. */
export async function saveTasks(lessonId: string, tasksDone: boolean[]): Promise<SaveResult> {
  const ctx = await context(lessonId);
  const parsed = z.array(z.boolean()).max(12).safeParse(tasksDone);
  if (!ctx || !parsed.success) return { ok: false };
  if (!(await ensureRow(ctx.supabase, ctx.userId, lessonId))) return { ok: false };
  const { error } = await ctx.supabase
    .from("lesson_progress")
    .update({ tasks_done: padTasks(ctx.lesson, parsed.data), updated_at: new Date().toISOString() })
    .eq("lesson_id", lessonId);
  if (error) logger.error("save tasks failed", { code: error.code });
  return { ok: !error };
}

const CompleteSchema = z.object({
  answers: z.record(QuestionId, GivenSchema),
  tasksDone: z.array(z.boolean()).max(12),
});

export type CompleteResult = { ok: true; score: number; bestScore: number } | { ok: false };

/**
 * Marks the lesson completed. The score is worked out here from the answers (each checked against the lesson), never taken
 * from the browser. A completed lesson never goes back to started, `best_score` keeps the maximum, and the first
 * completion date is kept.
 */
export async function completeLesson(lessonId: string, input: { answers: Record<string, Given>; tasksDone: boolean[] }): Promise<CompleteResult> {
  const ctx = await context(lessonId);
  const parsed = CompleteSchema.safeParse(input);
  if (!ctx || !parsed.success) return { ok: false };

  const checked: Record<string, StoredAnswer> = {};
  for (const [questionId, given] of Object.entries(parsed.data.answers)) {
    const stored = checkStoredAnswer(ctx.lesson, questionId, given);
    if (stored) checked[questionId] = stored;
  }
  const score = scoreFromStored(ctx.lesson, checked);

  const { data: existing } = await ctx.supabase.from("lesson_progress").select("best_score, completed_at").eq("lesson_id", lessonId).maybeSingle();
  const now = new Date().toISOString();
  const bestScore = Math.max(score, (existing?.best_score as number | null) ?? 0);
  const { error } = await ctx.supabase.from("lesson_progress").upsert(
    {
      user_id: ctx.userId,
      lesson_id: lessonId,
      status: "completed",
      last_step_id: null,
      score,
      best_score: bestScore,
      answers: checked,
      tasks_done: padTasks(ctx.lesson, parsed.data.tasksDone),
      completed_at: (existing?.completed_at as string | null) ?? now,
      updated_at: now,
    },
    { onConflict: "user_id,lesson_id" },
  );
  if (error) {
    logger.error("complete lesson failed", { code: error.code });
    return { ok: false };
  }
  return { ok: true, score, bestScore };
}

export type SaveWordsResult = { ok: true; added: number; alreadySaved: number } | { ok: false };

/**
 * Saves the lesson's words to the learner's Wortschatz, each with a new review card, and skips the ones they already have.
 * The words come from the lesson file on the server, never from the browser.
 */
export async function saveLessonWords(lessonId: string): Promise<SaveWordsResult> {
  const ctx = await context(lessonId);
  if (!ctx) return { ok: false };
  const rows = lessonWordRows(ctx.lesson);
  if (rows.length === 0) return { ok: true, added: 0, alreadySaved: 0 };

  const { data: have, error: haveError } = await ctx.supabase.from("words").select("lemma, part_of_speech").in("lemma", rows.map((row) => row.lemma));
  if (haveError) {
    logger.error("saved words lookup failed", { code: haveError.code });
    return { ok: false };
  }
  const saved = new Set(((have ?? []) as { lemma: string; part_of_speech: string }[]).map((row) => `${row.lemma}|${row.part_of_speech}`));
  const fresh = rows.filter((row) => !saved.has(`${row.lemma}|${row.part_of_speech}`));
  if (fresh.length === 0) return { ok: true, added: 0, alreadySaved: rows.length };

  const { data: inserted, error } = await ctx.supabase
    .from("words")
    .insert(fresh.map((row) => ({ ...row, user_id: ctx.userId, entry_id: null, example: null, lesson_key: ctx.lesson.id, lesson_number: ctx.lesson.number, module_number: moduleNumberOf(ctx.lesson.id) })))
    .select("id");
  if (error || !inserted) {
    logger.error("save lesson words failed", { code: error?.code });
    return { ok: false };
  }

  const { error: reviewError } = await ctx.supabase.from("reviews").insert(inserted.map((word) => newReviewRow(ctx.userId, word.id as string)));
  if (reviewError) {
    // A word without a card would never be reviewed, so undo the save.
    await ctx.supabase.from("words").delete().in("id", inserted.map((word) => word.id as string));
    logger.error("save lesson word cards failed", { code: reviewError.code });
    return { ok: false };
  }
  return { ok: true, added: fresh.length, alreadySaved: rows.length - fresh.length };
}
