import { createEmptyCard, fsrs, Rating, State, type Card } from "ts-fsrs";
import type { ReviewSnapshot } from "@/lib/words/snapshot";

const scheduler = fsrs();

function toCard(review: ReviewSnapshot): Card {
  return {
    due: new Date(review.due),
    stability: review.stability,
    difficulty: review.difficulty,
    elapsed_days: review.elapsedDays,
    scheduled_days: review.scheduledDays,
    learning_steps: review.learningSteps,
    reps: review.reps,
    lapses: review.lapses,
    state: review.state as State,
    last_review: review.lastReview ? new Date(review.lastReview) : undefined,
  };
}

/**
 * Applies one quiz answer to a word's FSRS card: a right answer is "Good", a wrong one is "Again".
 * (A quiz cannot tell "Hard" or "Easy" apart, so it never uses them.) Returns the `reviews` columns to save.
 * A word with no card yet starts from an empty one.
 */
export function gradeReview(review: ReviewSnapshot | null, correct: boolean, now: Date = new Date()) {
  const card = review ? toCard(review) : createEmptyCard(now);
  const next = scheduler.next(card, now, correct ? Rating.Good : Rating.Again).card;
  return {
    due: next.due.toISOString(),
    stability: next.stability,
    difficulty: next.difficulty,
    elapsed_days: next.elapsed_days,
    scheduled_days: next.scheduled_days,
    learning_steps: next.learning_steps,
    reps: next.reps,
    lapses: next.lapses,
    state: next.state,
    last_review: next.last_review ? next.last_review.toISOString() : now.toISOString(),
  };
}
