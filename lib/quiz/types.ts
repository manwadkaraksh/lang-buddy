import type { NoteTopic } from "@/lib/notes/config";
import type { WordQuestionType } from "@/lib/quiz/config";

type Common = {
  id: string;
  topic: NoteTopic;
  /** Shown in the feedback sheet after the answer. */
  explanation: string;
  /** Why a wrong option is wrong, by option text. Shown when the learner picks that option. */
  optionNotes?: Record<string, string>;
};

/** What a word question is about, for the picture of the word (article pill, English hint). */
type WordFace = Common & {
  wordId: string;
  lemma: string;
  article: "der" | "die" | "das" | null;
  english: string;
};

export type MeaningQuestion = WordFace & { kind: "meaning"; options: string[]; answer: string };

export type ArticleQuestion = WordFace & {
  kind: "article";
  article: "der" | "die" | "das";
  options: string[];
  answer: string;
};

export type BlankQuestion = WordFace & {
  kind: "blank";
  /** German sentence with one "___" where the answer goes. */
  sentence: string;
  options: string[];
  answer: string;
};

export type PluralQuestion = WordFace & {
  kind: "plural";
  article: "der" | "die" | "das";
  answer: string;
};

/** The ways a topic question can test a note's rule: a gap in a new sentence, or one of the other formats. */
export const NOTE_QUESTION_FORMATS = ["gap", "situation", "translate", "mistake", "meaning"] as const;
export type NoteQuestionFormat = (typeof NOTE_QUESTION_FORMATS)[number];

/**
 * A question about a note's topic. Mostly written by Claude about the note's rule (a gap in a new sentence, what to say in a
 * situation, the German for an English phrase, the correct sentence of four, what a German phrase means); a conjugation table
 * gives plain gap questions in code. Its topic is the note's topic.
 */
export type NoteBlankQuestion = Common & {
  kind: "note_blank";
  noteId: string;
  noteTitle: string;
  /** The German sentence with the gap for `gap`; for the other formats the prompt, which keeps the question's identity. */
  sentence: string;
  /** The English of the sentence, or "Present of gehen" for a table cell. */
  hint: string;
  options: string[];
  answer: string;
  /** Absent means `gap`. */
  format?: NoteQuestionFormat;
  /** The English question, for the formats other than `gap`. */
  prompt?: string;
  /** A German line under the prompt (the phrase to explain), for the formats that have one. */
  german?: string;
  /** Whether the options are English (the meaning format) or German. */
  optionsAre?: "en" | "de";
};

export type WordQuestion = MeaningQuestion | ArticleQuestion | BlankQuestion | PluralQuestion;
export type QuizQuestion = WordQuestion | NoteBlankQuestion;

export type QuizQuestionOf<K extends WordQuestionType | "note_blank"> = Extract<QuizQuestion, { kind: K }>;

/** Marks the gap in a fill-in-the-blank sentence. */
export const BLANK_MARK = "___";
