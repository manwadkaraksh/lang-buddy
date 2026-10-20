import type { NoteTopic } from "@/lib/notes/config";
import type { QuestionType } from "@/lib/quiz/config";

type Common = {
  id: string;
  wordId: string;
  topic: NoteTopic;
  /** Shown in the feedback sheet after the answer. */
  explanation: string;
};

/** What the question is about, for the picture of the word (article pill, English hint). */
type WordFace = {
  lemma: string;
  article: "der" | "die" | "das" | null;
  english: string;
};

export type MeaningQuestion = Common &
  WordFace & { kind: "meaning"; options: string[]; answer: string };

export type ArticleQuestion = Common &
  WordFace & { kind: "article"; article: "der" | "die" | "das"; options: string[]; answer: string };

export type BlankQuestion = Common &
  WordFace & {
    kind: "blank";
    /** German sentence with one "___" where the answer goes. */
    sentence: string;
    options: string[];
    answer: string;
  };

export type PluralQuestion = Common &
  WordFace & { kind: "plural"; article: "der" | "die" | "das"; answer: string };

export type QuizQuestion = MeaningQuestion | ArticleQuestion | BlankQuestion | PluralQuestion;

export type QuizQuestionOf<K extends QuestionType> = Extract<QuizQuestion, { kind: K }>;

/** Marks the gap in a fill-in-the-blank sentence. */
export const BLANK_MARK = "___";
