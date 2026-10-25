import { MIN_QUIZ_WORDS, QUIZ_LENGTH } from "@/lib/quiz/config";

/** What Today's "Your next step" card offers. The next lesson has its own card above it (components/NextLessonCard.tsx). */
export type NextStep =
  | { kind: "save-words"; wordCount: number }
  | { kind: "review"; dueCount: number; quizLength: number }
  | { kind: "practice"; quizLength: number };

/** Too few words for a quiz: save some. Words due: review them. Nothing due: practice anyway. */
export function nextStep(wordCount: number, dueCount: number): NextStep {
  if (wordCount < MIN_QUIZ_WORDS) return { kind: "save-words", wordCount };
  const quizLength = Math.min(QUIZ_LENGTH, wordCount);
  return dueCount > 0 ? { kind: "review", dueCount, quizLength } : { kind: "practice", quizLength };
}
