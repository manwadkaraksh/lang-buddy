import type { NoteTopic } from "@/lib/notes/config";
import type { WordQuestionType } from "@/lib/quiz/config";

/**
 * What an A1 word-list question is about (PRD 8.8): the word or phrase, its meaning and one example. Shown with every
 * answer and in the results, so the learner always sees what the word means, right or wrong.
 */
/** The ways an A1 word-list item can be asked about. */
export const A1_FORMATS = ["article", "plural", "meaning", "translate", "verb_form", "pronoun", "situation", "gap"] as const;
export type A1Format = (typeof A1_FORMATS)[number];

export type A1About = {
  /** The list item, such as "w.bahnhof". */
  itemId: string;
  /** How it is asked, so the server can file the answer under the right topic. */
  format: A1Format;
  german: string;
  article: "der" | "die" | "das" | null;
  english: string;
  example: { german: string; english: string } | null;
  /** Words only: the Dictionary entry's base form, for Save to Collection. Null for a phrase. */
  lemma: string | null;
};

type Common = {
  id: string;
  topic: NoteTopic;
  /** Shown in the feedback sheet after the answer. */
  explanation: string;
  /** Why a wrong option is wrong, by option text. Shown when the learner picks that option. */
  optionNotes?: Record<string, string>;
  /** Only on questions from the A1 word list. */
  a1?: A1About;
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

/**
 * A multiple-choice question from the A1 word list that is not article, plural or meaning: the German for an English
 * word, a verb form, a pronoun, what to say in a situation, or a gap in a sentence. Built in code, or (the gap) written
 * once by a batch and checked. Its `wordId` is the list item's id.
 */
export type A1ChoiceQuestion = Common & {
  kind: "a1_choice";
  wordId: string;
  /** The small label above the question: "In German", "Verb form", "Pronoun", "What do you say?", "Fill the gap". */
  label: string;
  /** The question in English; empty when there is a sentence. */
  prompt: string;
  /** A German sentence with one "___", for the gap, verb form and pronoun questions. */
  sentence?: string;
  /** A line under the question: the sentence in English, or which form is asked for. */
  hint?: string;
  options: string[];
  answer: string;
  optionsAre: "de" | "en";
};

export type WordQuestion = MeaningQuestion | ArticleQuestion | BlankQuestion | PluralQuestion;
export type QuizQuestion = WordQuestion | NoteBlankQuestion | A1ChoiceQuestion;

export type QuizQuestionOf<K extends WordQuestionType | "note_blank" | "a1_choice"> = Extract<QuizQuestion, { kind: K }>;

/** Marks the gap in a fill-in-the-blank sentence. */
export const BLANK_MARK = "___";
