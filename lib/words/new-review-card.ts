import { createEmptyCard } from "ts-fsrs";

/** The `reviews` row for a word that was just saved: an empty FSRS card, due now. */
export function newReviewRow(userId: string, wordId: string, now: Date = new Date()) {
  const card = createEmptyCard(now);
  return {
    word_id: wordId,
    user_id: userId,
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: null,
  };
}
