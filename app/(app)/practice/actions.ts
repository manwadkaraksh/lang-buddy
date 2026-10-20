"use server";

import { z } from "zod";
import { writeQuiz } from "@/lib/ai/write-quiz";
import { logger } from "@/lib/logger";
import { NOTE_TOPICS, type NoteTopic } from "@/lib/notes/config";
import { buildQuestions, planQuestions, type ClaudeQuestion } from "@/lib/quiz/build-questions";
import { MIN_QUIZ_WORDS, QUESTION_TYPES, QUIZ_LENGTH, QUIZZES_PER_HOUR } from "@/lib/quiz/config";
import { gradeReview } from "@/lib/quiz/grade";
import { countQuizzesLastHour, recordQuizRequest } from "@/lib/quiz/rate-limit";
import { selectQuizWords } from "@/lib/quiz/select-words";
import type { QuizQuestion } from "@/lib/quiz/types";
import { createClient } from "@/lib/supabase/server";
import { getSavedWords, SAVED_WORD_SELECT, toSavedWord, type SavedWordRow } from "@/lib/words/saved-words";

export type StartQuizResult =
  | { ok: true; questions: QuizQuestion[] }
  | { ok: false; reason: "unauthorized" | "not_enough_words" | "rate_limited" | "busy" };

/** How many times each of the learner's words was answered wrong, from their quiz history. */
async function wrongAnswerCounts(supabase: Awaited<ReturnType<typeof createClient>>): Promise<Map<string, number>> {
  const { data } = await supabase
    .from("quiz_attempts")
    .select("word_id")
    .eq("correct", false)
    .not("word_id", "is", null)
    .limit(5000);
  const counts = new Map<string, number>();
  for (const row of data ?? []) counts.set(row.word_id as string, (counts.get(row.word_id as string) ?? 0) + 1);
  return counts;
}

/**
 * Builds a quiz from the learner's own words (PRD 8.8). The words are picked in code, the right answers come from
 * the words themselves, and Claude (one Haiku call) only writes wrong options, explanations and blank sentences.
 * If that call fails, the quiz is built from the learner's other words instead, so it still works.
 */
export async function startQuiz(): Promise<StartQuizResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, reason: "unauthorized" };

  try {
    const words = await getSavedWords(supabase);
    if (words.length < MIN_QUIZ_WORDS) return { ok: false, reason: "not_enough_words" };

    if ((await countQuizzesLastHour(supabase, user.id)) >= QUIZZES_PER_HOUR) return { ok: false, reason: "rate_limited" };
    await recordQuizRequest(supabase, user.id);

    const { data: profile } = await supabase.from("profiles").select("level").eq("id", user.id).maybeSingle();
    const level = profile?.level ?? "A1";

    const chosen = selectQuizWords(words, await wrongAnswerCounts(supabase), QUIZ_LENGTH);
    const plan = planQuestions(chosen);

    let written: ClaudeQuestion[] | null = null;
    try {
      written = await writeQuiz({ plan, level });
    } catch (error) {
      // The quiz goes on with questions built from the learner's other words.
      logger.error("quiz writing failed", { type: String(error) });
    }
    return { ok: true, questions: buildQuestions(plan, words, written) };
  } catch (error) {
    logger.error("start quiz failed", { type: String(error) });
    return { ok: false, reason: "busy" };
  }
}

const answerSchema = z.object({
  wordId: z.string().uuid(),
  questionType: z.enum(QUESTION_TYPES),
  topic: z.enum(NOTE_TOPICS),
  correct: z.boolean(),
});

/** The topic of an answer. Article, plural and meaning questions have a fixed one; only a blank question's topic is read from the quiz. */
function topicFor(input: z.infer<typeof answerSchema>): NoteTopic {
  if (input.questionType === "article") return "Articles";
  if (input.questionType === "plural") return "Plurals";
  if (input.questionType === "meaning") return "Other";
  return input.topic;
}

/**
 * Saves one quiz answer and moves the word's FSRS card on: right is "Good", wrong is "Again".
 * The answer is checked in the browser for instant feedback; this only records the outcome of the learner's own
 * study, which affects nobody else. The owner always comes from the session.
 */
export async function recordAnswer(input: z.input<typeof answerSchema>): Promise<{ ok: boolean }> {
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { ok: false };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const { data: row } = await supabase
    .from("words")
    .select(SAVED_WORD_SELECT)
    .eq("id", parsed.data.wordId)
    .returns<SavedWordRow[]>()
    .maybeSingle();
  if (!row) return { ok: false };
  const word = toSavedWord(row);

  const { error } = await supabase.from("quiz_attempts").insert({
    user_id: user.id,
    word_id: word.id,
    question_type: parsed.data.questionType,
    topic: topicFor(parsed.data),
    correct: parsed.data.correct,
  });
  if (error) {
    logger.error("record answer failed", { code: error.code });
    return { ok: false };
  }

  const { error: reviewError } = await supabase
    .from("reviews")
    .upsert({ word_id: word.id, user_id: user.id, ...gradeReview(word.review, parsed.data.correct) }, { onConflict: "word_id" });
  if (reviewError) {
    logger.error("update review card failed", { code: reviewError.code });
    return { ok: false };
  }
  return { ok: true };
}
