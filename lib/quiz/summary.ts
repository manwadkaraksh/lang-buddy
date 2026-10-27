import { topicName, type NoteTopic } from "@/lib/notes/config";
import { isPracticeTopic, type PracticeTopic, type TopicAvailability } from "@/lib/quiz/targets";
import type { QuizQuestion } from "@/lib/quiz/types";

type Answered = { question: QuizQuestion; correct: boolean };

/** Meaning questions are filed under "Other"; learners see them as Vocabulary. */
export const quizTopicLabel = (topic: NoteTopic) => (topic === "Other" ? "Vocabulary" : topicName(topic));

export type MissedGroup = { topic: NoteTopic; questions: QuizQuestion[] };

/** A word or sentence asked twice is listed once. */
export const questionKey = (question: QuizQuestion) =>
  question.kind === "note_blank" ? `${question.noteId}:${question.sentence}` : question.wordId;

/** The wrong answers of a quiz, one entry per word or sentence, grouped by topic in the order they were missed. */
export function groupMissed(results: Answered[]): MissedGroup[] {
  const seen = new Set<string>();
  const groups = new Map<NoteTopic, QuizQuestion[]>();
  for (const { question, correct } of results) {
    if (correct || seen.has(questionKey(question))) continue;
    seen.add(questionKey(question));
    groups.set(question.topic, [...(groups.get(question.topic) ?? []), question]);
  }
  return [...groups].map(([topic, questions]) => ({ topic, questions }));
}

/** The topic when a round on it can be started now, otherwise null (no button is shown). */
export function practicableTopic(
  topic: NoteTopic,
  availability: Record<PracticeTopic, TopicAvailability>,
): PracticeTopic | null {
  return isPracticeTopic(topic) && availability[topic].available ? topic : null;
}
