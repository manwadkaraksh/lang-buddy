"use server";

import { z } from "zod";
import { checkClaudeBudget } from "@/lib/ai/budget";
import { writeNoteQuiz } from "@/lib/ai/write-note-quiz";
import { writeQuiz } from "@/lib/ai/write-quiz";
import { logger } from "@/lib/logger";
import { NOTE_TOPICS, type NoteTopic } from "@/lib/notes/config";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { completedLessonIds, unlockedNotes } from "@/lib/notes/unlock";
import { getAllNotes, NOTE_SELECT, toNote, type NoteRow } from "@/lib/notes/notes";
import {
  buildQuestions,
  shuffle,
  planQuestions,
  type ClaudeQuestion,
  type PlannedQuestion,
} from "@/lib/quiz/build-questions";
import { buildNoteQuiz, QuizRateLimitedError } from "@/lib/quiz/build-note-quiz";
import { MIN_QUIZ_WORDS, MIN_TOPIC_QUESTIONS, QUESTION_TYPES, QUIZ_LENGTH, QUIZZES_PER_HOUR } from "@/lib/quiz/config";
import { gradeReview } from "@/lib/quiz/grade";
import { isNoteQuizzable } from "@/lib/quiz/note-questions";
import { countQuizzesLastHour, recordQuizRequest } from "@/lib/quiz/rate-limit";
import { selectQuizWords } from "@/lib/quiz/select-words";
import { MIXED_TARGET, notesForTopic, quizTargetSchema } from "@/lib/quiz/targets";
import type { QuizQuestion } from "@/lib/quiz/types";
import { createClient } from "@/lib/supabase/server";
import { getSavedWords, SAVED_WORD_SELECT, toSavedWord, type SavedWordRow } from "@/lib/words/saved-words";

export type StartQuizResult =
  | { ok: true; questions: QuizQuestion[] }
  | { ok: false; reason: "unauthorized" | "not_enough_words" | "nothing_to_quiz" | "rate_limited" | "resting" | "busy" };

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** How many times each of the learner's words was answered wrong, from their quiz history. */
async function wrongAnswerCounts(supabase: Supabase): Promise<Map<string, number>> {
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

/** Spends one of the learner's hourly quizzes, or throws QuizRateLimitedError when there are none left. */
async function spendQuizAllowance(supabase: Supabase, userId: string): Promise<void> {
  if ((await countQuizzesLastHour(supabase, userId)) >= QUIZZES_PER_HOUR) throw new QuizRateLimitedError();
  await recordQuizRequest(supabase, userId);
}

/**
 * Builds a quiz (PRD 8.8). The words or notes are picked in code, the right answers come from the learner's own
 * words and notes, and Claude (one Haiku call, when needed) only writes wrong options, explanations and blank
 * sentences. If that call fails the quiz is built without it where it can be, so it still works.
 *
 * - Mixed ("Quiz me"): a mix of question kinds from the saved words.
 * - Articles or Plurals: only that kind of question from the saved nouns. No Claude call.
 * - Verbs, Cases, Word order, or one note: fill-in-the-blanks from the notes' conjugation tables (no Claude) and
 *   a topic quiz written about the notes' rules (one Claude call, which uses one of the hourly quizzes).
 */
export async function startQuiz(input: unknown = MIXED_TARGET): Promise<StartQuizResult> {
  const target = quizTargetSchema.safeParse(input);
  if (!target.success) return { ok: false, reason: "busy" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, reason: "unauthorized" };

  try {
    const { data: profile } = await supabase.from("profiles").select("level").eq("id", user.id).maybeSingle();
    const level = profile?.level ?? "A1";

    if (target.data.kind === "note" || (target.data.kind === "topic" && !["Articles", "Plurals"].includes(target.data.topic))) {
      let notes;
      if (target.data.kind === "note") {
        const { data: row } = await supabase
          .from("notes")
          .select(NOTE_SELECT)
          .eq("id", target.data.noteId)
          .returns<NoteRow[]>()
          .maybeSingle();
        const completed = completedLessonIds(await getLessonProgress(supabase));
        notes = row ? unlockedNotes([toNote(row)], completed).filter(isNoteQuizzable) : [];
      } else {
        const completed = completedLessonIds(await getLessonProgress(supabase));
        notes = notesForTopic(unlockedNotes(await getAllNotes(supabase), completed), target.data.topic as NoteTopic);
      }

      // Topic quizzes need Claude; while it rests, say so rather than fail quietly.
      if ((await checkClaudeBudget()) !== "ok") return { ok: false, reason: "resting" };
      const quiz = await buildNoteQuiz({
        notes,
        count: QUIZ_LENGTH,
        writeQuestions: async (plan) => {
          await spendQuizAllowance(supabase, user.id);
          return writeNoteQuiz({ plan, level });
        },
      });
      const needed = target.data.kind === "note" ? 1 : MIN_TOPIC_QUESTIONS;
      if (quiz.questions.length < needed) {
        if (quiz.problem === "rate_limited") return { ok: false, reason: "rate_limited" };
        return { ok: false, reason: quiz.problem === "failed" ? "busy" : "nothing_to_quiz" };
      }
      return { ok: true, questions: quiz.questions };
    }

    const words = await getSavedWords(supabase);
    const topic = target.data.kind === "topic" ? target.data.topic : null;
    const pool = words.filter((word) => {
      if (topic === "Articles") return Boolean(word.article);
      if (topic === "Plurals") return Boolean(word.article && word.plural && word.plural.trim() !== "-");
      return true;
    });
    if (pool.length < MIN_QUIZ_WORDS) return { ok: false, reason: "not_enough_words" };

    const chosen = selectQuizWords(pool, await wrongAnswerCounts(supabase), QUIZ_LENGTH);

    // One kind of question, built in code with no Claude call.
    if (topic) {
      const plan: PlannedQuestion[] = shuffle(
        chosen.map((word) => ({ word, kind: topic === "Articles" ? ("article" as const) : ("plural" as const) })),
        Math.random,
      );
      return { ok: true, questions: buildQuestions(plan, words, null) };
    }

    const plan = planQuestions(chosen);
    let written: ClaudeQuestion[] | null = null;
    try {
      // While Claude rests the quiz is built from the learner's words alone, and no quiz allowance is used.
      if ((await checkClaudeBudget()) === "ok") {
        await spendQuizAllowance(supabase, user.id);
        written = await writeQuiz({ plan, level });
      }
    } catch (error) {
      if (error instanceof QuizRateLimitedError) throw error;
      // The quiz goes on with questions built from the learner's other words.
      logger.error("quiz writing failed", { type: String(error) });
    }
    return { ok: true, questions: buildQuestions(plan, words, written) };
  } catch (error) {
    if (error instanceof QuizRateLimitedError) return { ok: false, reason: "rate_limited" };
    logger.error("start quiz failed", { type: String(error) });
    return { ok: false, reason: "busy" };
  }
}

const answerSchema = z
  .object({
    wordId: z.string().uuid().optional(),
    noteId: z.string().uuid().optional(),
    questionType: z.enum(QUESTION_TYPES),
    topic: z.enum(NOTE_TOPICS),
    correct: z.boolean(),
  })
  // A word question names a word, a note question names a note.
  .refine((input) => (input.questionType === "note_blank" ? Boolean(input.noteId) : Boolean(input.wordId)));

/** The topic of a word answer. Article, plural and meaning questions have a fixed one; only a blank question's topic is read from the quiz. */
function topicFor(input: z.infer<typeof answerSchema>): NoteTopic {
  if (input.questionType === "article") return "Articles";
  if (input.questionType === "plural") return "Plurals";
  if (input.questionType === "meaning") return "Other";
  return input.topic;
}

/**
 * Saves one quiz answer. A word answer also moves the word's FSRS card on: right is "Good", wrong is "Again". A note
 * answer is saved with the note's id and the note's own topic (read here, not taken from the browser) and has no card.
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

  if (parsed.data.questionType === "note_blank") {
    const { data: note } = await supabase.from("notes").select("topic").eq("id", parsed.data.noteId as string).maybeSingle();
    if (!note) return { ok: false };
    const { error } = await supabase.from("quiz_attempts").insert({
      user_id: user.id,
      note_id: parsed.data.noteId,
      question_type: "note_blank",
      topic: note.topic,
      correct: parsed.data.correct,
    });
    if (error) logger.error("record note answer failed", { code: error.code });
    return { ok: !error };
  }

  const { data: row } = await supabase
    .from("words")
    .select(SAVED_WORD_SELECT)
    .eq("id", parsed.data.wordId as string)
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
