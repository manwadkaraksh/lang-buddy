import { z } from "zod";
import type { NoteTopic } from "@/lib/notes/config";
import type { Note } from "@/lib/notes/types";
import { MAX_TABLE_QUESTIONS_PER_NOTE, MIN_QUIZ_WORDS, MIN_TOPIC_QUESTIONS } from "@/lib/quiz/config";
import { hasTopicMaterial, parseConjugationTable } from "@/lib/quiz/note-questions";
import type { WordCounts } from "@/lib/words/word-counts";

/** The topics a learner can practice: two from their saved words, the rest from the examples and tables in their notes. */
export const PRACTICE_TOPICS = [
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
export type PracticeTopic = (typeof PRACTICE_TOPICS)[number];

export const isPracticeTopic = (value: unknown): value is PracticeTopic =>
  PRACTICE_TOPICS.some((topic) => topic === value);

/** What a quiz is made from: a mix of the learner's words (Quiz me), one topic, or one note. */
export const quizTargetSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("mixed") }),
  z.object({ kind: z.literal("topic"), topic: z.enum(PRACTICE_TOPICS) }),
  z.object({ kind: z.literal("note"), noteId: z.string().uuid() }),
]);
export type QuizTarget = z.infer<typeof quizTargetSchema>;

export const MIXED_TARGET: QuizTarget = { kind: "mixed" };

/** `noteTitles` lists the unlocked notes a topic quiz draws from, so the learner can see where the questions come from (note topics only). */
export type TopicAvailability = { available: boolean; reason: string | null; noteTitles?: string[] };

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
 * Which topics the learner can practice now, and why not when they cannot. Articles and Plurals need saved nouns;
 * every other topic needs notes of that topic with example sentences (or, for verbs, a conjugation table).
 */
export function topicAvailability(counts: Pick<WordCounts, "nouns" | "nounsWithPlural">, notes: Note[]): Record<PracticeTopic, TopicAvailability> {
  const { nouns, nounsWithPlural: withPlural } = counts;

  const fromWords = (count: number, what: string): TopicAvailability =>
    count >= MIN_QUIZ_WORDS
      ? { available: true, reason: null }
      : { available: false, reason: `Needs at least ${MIN_QUIZ_WORDS} saved ${what}. You have ${count}.` };
  const fromNotes = (topic: NoteTopic): TopicAvailability =>
    noteQuestionSupply(notesForTopic(notes, topic)) >= MIN_TOPIC_QUESTIONS
      ? { available: true, reason: null, noteTitles: notesForTopic(notes, topic).filter(hasTopicMaterial).map((note) => note.title) }
      : { available: false, reason: `Needs notes about ${topic.toLowerCase()} with example sentences. Finish more lessons to unlock them.` };

  return Object.fromEntries(
    PRACTICE_TOPICS.map((topic) => [
      topic,
      topic === "Articles" ? fromWords(nouns, "nouns") : topic === "Plurals" ? fromWords(withPlural, "nouns with a plural") : fromNotes(topic),
    ]),
  ) as Record<PracticeTopic, TopicAvailability>;
}
