import { logger } from "@/lib/logger";
import type { Note } from "@/lib/notes/types";
import { shuffle, type Random } from "@/lib/quiz/build-questions";
import { MAX_TABLE_QUESTIONS_PER_NOTE } from "@/lib/quiz/config";
import {
  buildSentenceQuestions,
  parseConjugationTable,
  pickSentences,
  tableQuestions,
  type ClaudeNoteQuestion,
  type SentenceCandidate,
} from "@/lib/quiz/note-questions";
import type { NoteBlankQuestion } from "@/lib/quiz/types";

/** Thrown by the writer when the learner has used up the hourly quiz allowance. */
export class QuizRateLimitedError extends Error {}

export type NoteQuiz = {
  questions: NoteBlankQuestion[];
  /** Why the sentence questions are missing, if they are: the hourly limit, or a failed Claude call. */
  problem: "rate_limited" | "failed" | null;
};

/** Sentences asked for beyond the need, because Claude's answer for some of them is dropped by the checks. */
const SPARE_SENTENCES = 2;

/**
 * Builds a quiz from notes (PRD 8.8): questions from conjugation tables (no AI) and from example sentences (one
 * Claude call, answers checked against the note's own text). Tables fill up to half the quiz when there are example
 * sentences too, and all of it when there are none. If the sentence questions cannot be written, the quiz still has
 * the table questions, and `problem` says why the rest is missing.
 */
export async function buildNoteQuiz(params: {
  notes: Note[];
  count: number;
  /** Asks Claude about the sentences. May throw QuizRateLimitedError. */
  writeSentences: (candidates: SentenceCandidate[]) => Promise<ClaudeNoteQuestion[]>;
  random?: Random;
}): Promise<NoteQuiz> {
  const { notes, count, writeSentences } = params;
  const random = params.random ?? Math.random;

  const tableNotes = notes.filter((note) => parseConjugationTable(note.body) !== null);
  const sentenceNotes = notes.filter((note) => note.examples.some((example) => example.german.trim() !== ""));

  const tableWanted = sentenceNotes.length === 0 ? count : Math.ceil(count / 2);
  const perNote = Math.min(MAX_TABLE_QUESTIONS_PER_NOTE, Math.ceil(tableWanted / Math.max(tableNotes.length, 1)));
  const fromTables = shuffle(
    tableNotes.flatMap((note) => tableQuestions(note, perNote, random)),
    random,
  ).slice(0, tableWanted);

  const sentencesWanted = count - fromTables.length;
  let fromSentences: NoteBlankQuestion[] = [];
  let problem: NoteQuiz["problem"] = null;
  if (sentencesWanted > 0 && sentenceNotes.length > 0) {
    const candidates = pickSentences(sentenceNotes, sentencesWanted + SPARE_SENTENCES, random);
    try {
      fromSentences = buildSentenceQuestions(candidates, await writeSentences(candidates), random).slice(0, sentencesWanted);
    } catch (error) {
      problem = error instanceof QuizRateLimitedError ? "rate_limited" : "failed";
      if (problem === "failed") logger.error("note quiz writing failed", { type: String(error) });
    }
  }

  const questions = shuffle([...fromTables, ...fromSentences], random)
    .slice(0, count)
    .map((question, index) => ({ ...question, id: `q${index + 1}` }));
  return { questions, problem };
}
