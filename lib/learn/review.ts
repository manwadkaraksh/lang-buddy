import type { Lesson, Step } from "@/lib/content/schema";

// "Review this module": a short quiz made of questions the learner has already met, taken from the lessons of one module
// they have completed. It writes no new questions, is not part of lesson progress, and never blocks anything.

export type ReviewQuestion = Extract<Step, { type: "quiz" }>["questions"][number];

export type ReviewItem = {
  lessonId: string;
  lessonNumber: string;
  lessonTitle: string;
  question: ReviewQuestion;
};

/** Most questions in one review, so it stays a few minutes. */
export const REVIEW_MAX = 12;
/** Most questions taken from one lesson. */
export const REVIEW_PER_LESSON = 2;
/** The review is offered once this many of the module's lessons are completed. */
export const REVIEW_MIN_LESSONS = 2;

/** A small seeded random number generator (mulberry32), so the same learner gets the same review all day. */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function canReviewModule(completedLessons: number): boolean {
  return completedLessons >= REVIEW_MIN_LESSONS;
}

/**
 * Picks the review questions from the completed lessons of a module (in course order). Each lesson gives its questions in a
 * random order; the review takes one question from every lesson, then a second from every lesson, until it has REVIEW_MAX,
 * so every lesson is represented before any lesson is asked twice. The seed (learner, module, day) makes it repeatable.
 */
export function buildReview(lessons: Lesson[], seed: string): ReviewItem[] {
  const random = seededRandom(seed);
  const perLesson = lessons.map((lesson) => {
    const questions = lesson.steps.flatMap((step) => (step.type === "quiz" ? step.questions : []));
    return shuffled(questions, random)
      .slice(0, REVIEW_PER_LESSON)
      .map((question): ReviewItem => ({ lessonId: lesson.id, lessonNumber: lesson.number, lessonTitle: lesson.title, question }));
  });
  const picked: ReviewItem[] = [];
  for (let round = 0; round < REVIEW_PER_LESSON && picked.length < REVIEW_MAX; round += 1) {
    for (const list of perLesson) {
      if (list[round] && picked.length < REVIEW_MAX) picked.push(list[round]);
    }
  }
  return shuffled(picked, random);
}

/** The day, for the seed: the same review all day, a new one tomorrow. */
export function reviewDay(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}
