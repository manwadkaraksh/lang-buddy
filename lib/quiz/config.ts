// Quiz limits in one place (PRD 8.8).

/** Questions in one quiz. A learner with fewer words gets one question per word. */
export const QUIZ_LENGTH = 10;
/** Fewest saved words a quiz can start from (Claude needs other words to make wrong options). */
export const MIN_QUIZ_WORDS = 4;
/** Quizzes one learner can start per hour; each one is a single Haiku call. */
export const QUIZZES_PER_HOUR = 10;
/** Wrong options on a multiple-choice question. */
export const WRONG_OPTIONS = 3;
/** Longest explanation we show; a longer one is replaced by a plain one. */
export const MAX_EXPLANATION_CHARS = 240;

export const QUESTION_TYPES = ["meaning", "article", "blank", "plural"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];
