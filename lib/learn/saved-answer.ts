import { z } from "zod";
import { allQuestions } from "@/lib/content/player-reducer";
import { isCorrect, type Given } from "@/lib/content/check-answer";
import { allExerciseQuestions, allPracticeQuestions } from "@/lib/content/exercise";
import type { Lesson } from "@/lib/content/schema";

/** The longest typed answer we accept (the longest accepted answers in the course are under 100 characters). */
export const MAX_TYPED_CHARS = 200;

/** What the browser sends for one answer. It is checked against the lesson's own answer key on the server. */
export const GivenSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("choice"), index: z.number().int().min(0).max(10) }),
  z.object({ kind: z.literal("order"), order: z.array(z.number().int().min(0).max(30)).max(30) }),
  z.object({ kind: z.literal("typed"), text: z.string().max(MAX_TYPED_CHARS) }),
]);

/** An answer as stored in `lesson_progress.answers`: what was given and whether the server found it right. */
export type StoredAnswer = Given & { correct: boolean };

/** Every question that can be answered and saved: the quiz first, then the exercises and the grammar practice (never scored). */
const answerableQuestions = (lesson: Lesson) => [...allQuestions(lesson), ...allExerciseQuestions(lesson), ...allPracticeQuestions(lesson)];

/** Looks a question up in the lesson (quiz or exercise) and checks the answer. Returns null when the question is not in the lesson. */
export function checkStoredAnswer(lesson: Lesson, questionId: string, given: Given): StoredAnswer | null {
  const question = answerableQuestions(lesson).find((q) => q.id === questionId);
  if (!question) return null;
  return { ...given, correct: isCorrect(question, given) };
}

/** The score from the stored answers: how many of the lesson's quiz questions are marked right. Exercise answers and unknown ids are ignored. */
export function scoreFromStored(lesson: Lesson, answers: Record<string, { correct?: boolean } | undefined>): number {
  return allQuestions(lesson).filter((q) => answers[q.id]?.correct === true).length;
}

/** Turns the stored answers back into what the player keeps in its state, dropping anything that is not in the lesson. */
export function answersForPlayer(lesson: Lesson, stored: Record<string, unknown>): Record<string, Given> {
  const result: Record<string, Given> = {};
  for (const question of answerableQuestions(lesson)) {
    const parsed = GivenSchema.safeParse(stored[question.id]);
    if (parsed.success) result[question.id] = parsed.data;
  }
  return result;
}
