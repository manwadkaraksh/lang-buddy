import type { NoteTopic } from "@/lib/notes/config";
import type { WordQuestionType } from "@/lib/quiz/config";

type Common = {
  id: string;
  topic: NoteTopic;
  /** Shown in the feedback sheet after the answer. */
  explanation: string;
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

/**
 * A fill-in-the-blank taken from a note: its example sentence, or a cell of its conjugation table. The right
 * answer is always text from the note itself. Its topic is the note's topic.
 */
export type NoteBlankQuestion = Common & {
  kind: "note_blank";
  noteId: string;
  noteTitle: string;
  sentence: string;
  /** The English of the example sentence, or "Present of gehen" for a table cell. */
  hint: string;
  options: string[];
  answer: string;
};

export type WordQuestion = MeaningQuestion | ArticleQuestion | BlankQuestion | PluralQuestion;
export type QuizQuestion = WordQuestion | NoteBlankQuestion;

export type QuizQuestionOf<K extends WordQuestionType | "note_blank"> = Extract<QuizQuestion, { kind: K }>;

/** Marks the gap in a fill-in-the-blank sentence. */
export const BLANK_MARK = "___";
