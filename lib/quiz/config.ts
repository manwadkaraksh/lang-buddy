// Quiz limits in one place (PRD 8.8).

/** Questions in one quiz. A learner with fewer words gets one question per word. */
export const QUIZ_LENGTH = 10;
/** Fewest saved words a quiz can start from (Claude needs other words to make wrong options). */
export const MIN_QUIZ_WORDS = 4;
/** Fewest questions a topic quiz built from notes can have. */
export const MIN_TOPIC_QUESTIONS = 3;
/** Questions one conjugation table gives in a quiz (more would repeat the same verb too often). */
export const MAX_TABLE_QUESTIONS_PER_NOTE = 4;
/** Quizzes one learner can start per hour; each one is a single Haiku call. */
export const QUIZZES_PER_HOUR = 10;
/** Wrong options on a multiple-choice question. */
export const WRONG_OPTIONS = 3;
/** Longest explanation we show (two or three sentences); a longer one is replaced by a plain one. */
export const MAX_EXPLANATION_CHARS = 520;

/** The kinds of question built from the learner's saved words. */
export const WORD_QUESTION_TYPES = ["meaning", "article", "blank", "plural"] as const;
export type WordQuestionType = (typeof WORD_QUESTION_TYPES)[number];

/** Every kind of question: the word ones, and a fill-in-the-blank taken from a note. */
export const QUESTION_TYPES = [...WORD_QUESTION_TYPES, "note_blank"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

/** Longest note for one wrong option (a single sentence). */
export const MAX_OPTION_NOTE_CHARS = 200;
