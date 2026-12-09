import type { Lesson } from "@/lib/content/schema";
import { seededRandom, shuffled } from "@/lib/learn/review";

// The Practice "Say it" session: a few sentences from lessons the learner has finished, each said aloud and scored (PRD 8.11).
// Nothing new is written for it: the sentences are the scene lines of the lessons, so they are exactly what the learner has seen.

export type PracticeSentence = {
  id: string;
  lessonId: string;
  lessonNumber: string;
  lessonTitle: string;
  de: string;
  en: string;
};

/** Sentences in one session. */
export const SESSION_LENGTH = 5;
const MIN_WORDS = 2;
const MAX_WORDS = 10;
const MAX_CHARS = 80;

/** Syllables split with hyphens ("Ent-schul-di-gung") are spelled for the eye, not said that way, so they are never a sentence to say. */
export const hasSyllableHyphens = (text: string): boolean => /\p{L}+-\p{Ll}+-\p{Ll}+/u.test(text);

/** A line worth saying: a short sentence, not a single word, not an unfinished one, nothing spelled in syllables. */
export function isSayable(de: string): boolean {
  const words = de.trim().split(/\s+/).filter(Boolean);
  return words.length >= MIN_WORDS && words.length <= MAX_WORDS && de.length <= MAX_CHARS && !/\.\.\.|…/.test(de) && !hasSyllableHyphens(de);
}

/** The sayable scene lines of a lesson, each once. */
export function sentencesOf(lesson: Lesson): PracticeSentence[] {
  const seen = new Set<string>();
  const result: PracticeSentence[] = [];
  for (const step of lesson.steps) {
    if (step.type !== "dialogue") continue;
    for (const moment of step.moments) {
      // Text messages are everyday sentences too; letters, forms and notices are read, not said.
      const messages = moment.written?.format === "chat" ? moment.written.messages : [];
      for (const line of [...moment.lines, ...messages]) {
        if (line.who === "narrator" || line.mistake || !isSayable(line.de) || seen.has(line.de)) continue;
        seen.add(line.de);
        result.push({ id: line.id, lessonId: lesson.id, lessonNumber: lesson.number, lessonTitle: lesson.title, de: line.de, en: line.en });
      }
    }
  }
  return result;
}

/**
 * Picks the session's sentences from the completed lessons: one from each of several lessons first (so a session is varied),
 * then more from the same lessons if there are few. The seed makes the same learner get the same set until they ask for more.
 */
export function pickSentences(lessons: Lesson[], seed: string, count = SESSION_LENGTH): PracticeSentence[] {
  const random = seededRandom(seed);
  const perLesson = shuffled(lessons, random)
    .map((lesson) => shuffled(sentencesOf(lesson), random))
    .filter((list) => list.length > 0);
  const picked: PracticeSentence[] = [];
  for (let round = 0; picked.length < count && perLesson.some((list) => list[round]); round += 1) {
    for (const list of perLesson) {
      if (list[round] && picked.length < count) picked.push(list[round]);
    }
  }
  return picked;
}
