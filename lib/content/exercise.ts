import type { Question } from "./check-answer";
import type { ExerciseQuestion, Lesson } from "./schema";

/** The two answers of a true/false statement, in the order they are shown and stored (index 0 and 1). German, as in the exam. */
export const TRUE_FALSE = ["richtig", "falsch"] as const;

/**
 * An exercise question as a quiz choice question, so answers are checked, stored and shown exactly like the quiz's: a true/false
 * statement becomes a choice between "richtig" and "falsch", and its answer is stored as option 0 or 1.
 */
export function exerciseAsQuestion(question: ExerciseQuestion): Extract<Question, { kind: "choice" }> {
  if (question.kind === "choice") return question;
  return { kind: "choice", id: question.id, q: question.statement, options: [...TRUE_FALSE], answer: question.answer ? 0 : 1, why: question.why, explain: question.explain };
}

/** Every grammar practice question in lesson order. Saved and checked like quiz answers, never scored. */
export function allPracticeQuestions(lesson: Lesson): Question[] {
  return lesson.steps.flatMap((step) => (step.type === "practice" ? step.questions : []));
}

/** Every Hören and Lesen exercise question in lesson order, as choice questions. Saved and checked like quiz answers, never scored. */
export function allExerciseQuestions(lesson: Lesson): Extract<Question, { kind: "choice" }>[] {
  return lesson.steps.flatMap((step) => (step.type === "exercise" ? step.questions.map(exerciseAsQuestion) : []));
}
