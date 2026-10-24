import { z } from "zod";
import type { NoteTopic } from "@/lib/notes/config";
import type { Note } from "@/lib/notes/types";
import { MAX_TABLE_QUESTIONS_PER_NOTE, MIN_QUIZ_WORDS, MIN_TOPIC_QUESTIONS } from "@/lib/quiz/config";
import { parseConjugationTable } from "@/lib/quiz/note-questions";
import type { SavedWord } from "@/lib/words/snapshot";

/** The topics a learner can practise: two from their saved words, the rest from the examples and tables in their notes. */
export const PRACTISE_TOPICS = [
  "Articles",
  "Plurals",
  "Pronouns",
  "Cases",
  "Prepositions",
  "Verbs",
  "Modal verbs",
  "Separable verbs",
  "Perfekt",
  "Word order",
  "Questions",
  "Adjectives",
  "Numbers & time",
  "Greetings & wishes",
  "Phrases",
] as const satisfies readonly NoteTopic[];
export type PractiseTopic = (typeof PRACTISE_TOPICS)[number];

export const isPractiseTopic = (value: unknown): value is PractiseTopic =>
  PRACTISE_TOPICS.some((topic) => topic === value);

/** What a quiz is made from: a mix of the learner's words (Quiz me), one topic, or one note. */
export const quizTargetSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("mixed") }),
  z.object({ kind: z.literal("topic"), topic: z.enum(PRACTISE_TOPICS) }),
  z.object({ kind: z.literal("note"), noteId: z.string().uuid() }),
]);
export type QuizTarget = z.infer<typeof quizTargetSchema>;

export const MIXED_TARGET: QuizTarget = { kind: "mixed" };

export type TopicAvailability = { available: boolean; reason: string | null };

/** The notes a topic quiz draws from. */
export const notesForTopic = (notes: Note[], topic: NoteTopic) => notes.filter((note) => note.topic === topic);

/** How many questions the examples and tables of these notes could give (a conjugation table gives plenty). */
export function noteQuestionSupply(notes: Note[]): number {
  return notes.reduce(
    (total, note) => total + note.examples.length + (parseConjugationTable(note.body) ? MAX_TABLE_QUESTIONS_PER_NOTE : 0),
    0,
  );
}

/**
 * Which topics the learner can practise now, and why not when they cannot. Articles and Plurals need saved nouns;
 * every other topic needs notes of that topic with example sentences (or, for verbs, a conjugation table).
 */
export function topicAvailability(words: SavedWord[], notes: Note[]): Record<PractiseTopic, TopicAvailability> {
  const nouns = words.filter((word) => word.article).length;
  const withPlural = words.filter((word) => word.article && word.plural && word.plural.trim() !== "-").length;

  const fromWords = (count: number, what: string): TopicAvailability =>
    count >= MIN_QUIZ_WORDS
      ? { available: true, reason: null }
      : { available: false, reason: `Needs at least ${MIN_QUIZ_WORDS} saved ${what}. You have ${count}.` };
  const fromNotes = (topic: NoteTopic): TopicAvailability =>
    noteQuestionSupply(notesForTopic(notes, topic)) >= MIN_TOPIC_QUESTIONS
      ? { available: true, reason: null }
      : { available: false, reason: `Needs notes about ${topic.toLowerCase()} with example sentences.` };

  return Object.fromEntries(
    PRACTISE_TOPICS.map((topic) => [
      topic,
      topic === "Articles" ? fromWords(nouns, "nouns") : topic === "Plurals" ? fromWords(withPlural, "nouns with a plural") : fromNotes(topic),
    ]),
  ) as Record<PractiseTopic, TopicAvailability>;
}
