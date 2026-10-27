import { logger } from "@/lib/logger";
import type { Note } from "@/lib/notes/types";
import { shuffle, type Random } from "@/lib/quiz/build-questions";
import { MAX_TABLE_QUESTIONS_PER_NOTE } from "@/lib/quiz/config";
import {
  buildTopicQuestions,
  hasTopicMaterial,
  parseConjugationTable,
  planTopicNotes,
  tableQuestions,
  type ClaudeTopicQuestion,
  type TopicRequestNote,
} from "@/lib/quiz/note-questions";
import type { NoteBlankQuestion } from "@/lib/quiz/types";

/** Thrown by the writer when the learner has used up the hourly quiz allowance. */
export class QuizRateLimitedError extends Error {}

export type NoteQuiz = {
  questions: NoteBlankQuestion[];
  /** Why the topic questions are missing, if they are: the hourly limit, or a failed Claude call. */
  problem: "rate_limited" | "failed" | null;
};

/** Questions asked for beyond the need, because some of Claude's are dropped by the checks. */
const SPARE_QUESTIONS = 2;

/**
 * Builds a quiz from notes (PRD 8.8): questions from conjugation tables (no AI) and a quiz about the notes' topic (one Claude
 * call: new sentences and situations that test the rule in several formats, checked in code). Tables fill up to half the quiz when
 * there is other material too, and all of it when there is none. If Claude's questions cannot be written, the quiz still has the
 * table questions, and `problem` says why the rest is missing.
 */
export async function buildNoteQuiz(params: {
  notes: Note[];
  count: number;
  /** Asks Claude for the topic questions. May throw QuizRateLimitedError. */
  writeQuestions: (plan: TopicRequestNote[]) => Promise<ClaudeTopicQuestion[]>;
  random?: Random;
}): Promise<NoteQuiz> {
  const { notes, count, writeQuestions } = params;
  const random = params.random ?? Math.random;

  const tableNotes = notes.filter((note) => parseConjugationTable(note.body) !== null);
  const textNotes = notes.filter(hasTopicMaterial);

  const tableWanted = textNotes.length === 0 ? count : Math.ceil(count / 2);
  const perNote = Math.min(MAX_TABLE_QUESTIONS_PER_NOTE, Math.ceil(tableWanted / Math.max(tableNotes.length, 1)));
  const fromTables = shuffle(
    tableNotes.flatMap((note) => tableQuestions(note, perNote, random)),
    random,
  ).slice(0, tableWanted);

  const wanted = count - fromTables.length;
  let fromTopic: NoteBlankQuestion[] = [];
  let problem: NoteQuiz["problem"] = null;
  if (wanted > 0 && textNotes.length > 0) {
    const plan = planTopicNotes(textNotes, wanted + SPARE_QUESTIONS, random);
    try {
      fromTopic = buildTopicQuestions(plan, await writeQuestions(plan), random).slice(0, wanted);
    } catch (error) {
      problem = error instanceof QuizRateLimitedError ? "rate_limited" : "failed";
      if (problem === "failed") logger.error("note quiz writing failed", { type: String(error) });
    }
  }

  const questions = shuffle([...fromTables, ...fromTopic], random)
    .slice(0, count)
    .map((question, index) => ({ ...question, id: `q${index + 1}` }));
  return { questions, problem };
}
