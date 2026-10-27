import { z } from "zod";
import { NOTE_TOPICS } from "@/lib/notes/config";
import { NOTE_QUESTION_FORMATS } from "@/lib/quiz/types";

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
  /** One sentence for each wrong option, in the same order, saying why it is wrong. */
  wrongNotes: z.array(z.string()),
  explanation: z.string(),
  /** Blank questions only: the grammar topic the sentence practices; null for meaning questions. */
  topic: z.enum(NOTE_TOPICS).nullable(),
});

export const quizBatchSchema = z.object({ questions: z.array(quizQuestionSchema) });

export type QuizBatch = z.infer<typeof quizBatchSchema>;

/**
 * What Claude writes for one question about a note's topic (PRD 8.8). Also sent to Claude as the JSON schema.
 * The checks (a gap sentence contains the answer once, three wrong options, the format is known) are in code, not here.
 */
export const topicQuestionSchema = z.object({
  /** The `index` of the note in the request. */
  noteIndex: z.number().int(),
  /** How the question tests the rule: gap, situation, translate, mistake or meaning. */
  format: z.enum(NOTE_QUESTION_FORMATS),
  /** The English question; for `gap` a short instruction such as "Fill the gap". */
  prompt: z.string(),
  /** meaning only: the German phrase being asked about; null otherwise. */
  german: z.string().nullable(),
  /** gap only: a whole new German sentence that uses the answer once; null otherwise. */
  sentence: z.string().nullable(),
  /** gap only: the English of that sentence; null otherwise. */
  english: z.string().nullable(),
  /** The right option, spelled exactly as it will be shown. */
  answer: z.string(),
  wrongOptions: z.array(z.string()),
  /** One sentence for each wrong option, in the same order, saying why it is wrong. */
  wrongNotes: z.array(z.string()),
  explanation: z.string(),
});

export const topicQuizBatchSchema = z.object({ questions: z.array(topicQuestionSchema) });
