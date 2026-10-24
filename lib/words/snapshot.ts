import { z } from "zod";
import { MAX_WORD_CHARS } from "@/lib/words/config";

const timestamp = z.string().datetime({ offset: true });
const count = z.number().int().min(0);

/** The FSRS card of a saved word (camelCase; the `reviews` table is snake_case). */
export const reviewSnapshotSchema = z.object({
  due: timestamp,
  stability: z.number().finite(),
  difficulty: z.number().finite(),
  elapsedDays: count,
  scheduledDays: count,
  learningSteps: count,
  reps: count,
  lapses: count,
  state: z.number().int().min(0).max(3),
  lastReview: timestamp.nullable(),
});

/** Everything needed to put a deleted word and its card back exactly as they were (Undo). */
export const wordSnapshotSchema = z.object({
  id: z.string().uuid(),
  entryId: z.string().uuid().nullable(),
  german: z.string().trim().min(1).max(MAX_WORD_CHARS),
  lemma: z.string().trim().min(1).max(120),
  article: z.enum(["der", "die", "das"]).nullable(),
  plural: z.string().max(120).nullable(),
  partOfSpeech: z.string().min(1).max(40),
  english: z.string().min(1).max(300),
  example: z.string().max(500).nullable(),
  source: z.enum(["chat", "lesson", "dictionary", "translator"]),
  /** Set only on words saved from a lesson: "a1-05", its number ("5", "E1") and its module (1 to 9). */
  lessonKey: z.string().max(20).nullable().optional(),
  lessonNumber: z.string().max(8).nullable().optional(),
  moduleNumber: z.number().int().min(1).max(99).nullable().optional(),
  createdAt: timestamp,
  review: reviewSnapshotSchema.nullable(),
});

export type ReviewSnapshot = z.infer<typeof reviewSnapshotSchema>;
export type WordSnapshot = z.infer<typeof wordSnapshotSchema>;

/** A saved word as the Wortschatz list uses it: the snapshot plus the spellings that identify it. */
export type SavedWord = WordSnapshot & { forms: string[] };

/** The saved word without its list-only spellings: what Undo needs. */
export function toSnapshot(word: SavedWord): WordSnapshot {
  const { forms, ...snapshot } = word;
  void forms;
  return snapshot;
}

/** Rows to insert to restore a snapshot. The owner always comes from the session, never from the snapshot. */
export function snapshotToRows(userId: string, snapshot: WordSnapshot) {
  const word = {
    id: snapshot.id,
    user_id: userId,
    entry_id: snapshot.entryId,
    german: snapshot.german,
    lemma: snapshot.lemma,
    article: snapshot.article,
    plural: snapshot.plural,
    part_of_speech: snapshot.partOfSpeech,
    english: snapshot.english,
    example: snapshot.example,
    source: snapshot.source,
    lesson_key: snapshot.lessonKey ?? null,
    lesson_number: snapshot.lessonNumber ?? null,
    module_number: snapshot.moduleNumber ?? null,
    created_at: snapshot.createdAt,
  };
  const review = snapshot.review && {
    word_id: snapshot.id,
    user_id: userId,
    due: snapshot.review.due,
    stability: snapshot.review.stability,
    difficulty: snapshot.review.difficulty,
    elapsed_days: snapshot.review.elapsedDays,
    scheduled_days: snapshot.review.scheduledDays,
    learning_steps: snapshot.review.learningSteps,
    reps: snapshot.review.reps,
    lapses: snapshot.review.lapses,
    state: snapshot.review.state,
    last_review: snapshot.review.lastReview,
  };
  return { word, review };
}
