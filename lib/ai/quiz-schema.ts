import { z } from "zod";
import { NOTE_TOPICS } from "@/lib/notes/config";

/**
 * What Claude writes for one meaning or blank question. Also sent to Claude as the JSON schema.
 * The limits (three wrong options, the right answer being a real form of the word) are in the prompt and
 * enforced in code (lib/quiz/build-questions.ts), not here.
 */
export const quizQuestionSchema = z.object({
  /** The `id` of the word in the request. */
  id: z.number().int(),
  /** Blank questions only: the German sentence with one "___"; null for meaning questions. */
  sentence: z.string().nullable(),
  /** Blank questions only: the form of the word that fills the gap; null for meaning questions. */
  answer: z.string().nullable(),
  wrongOptions: z.array(z.string()),
  explanation: z.string(),
  /** Blank questions only: the grammar topic the sentence practises; null for meaning questions. */
  topic: z.enum(NOTE_TOPICS).nullable(),
});

export const quizBatchSchema = z.object({ questions: z.array(quizQuestionSchema) });

export type QuizBatch = z.infer<typeof quizBatchSchema>;
