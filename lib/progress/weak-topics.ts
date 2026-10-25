import { NOTE_TOPICS, type NoteTopic } from "@/lib/notes/config";
import {
  CHAT_WINDOW_DAYS,
  MAX_WEAK_TOPICS,
  MIN_CHAT_DAYS,
  MIN_ERROR_RATE,
  MIN_MISTAKES,
  QUIZ_WINDOW_DAYS,
} from "@/lib/progress/config";

export type QuizAttemptRow = { topic: NoteTopic; correct: boolean; answeredAt: string };
export type ChatEventRow = { topic: NoteTopic; createdAt: string };

export type WeakTopic = {
  topic: NoteTopic;
  /** Why it is weak: quiz mistakes, repeated chat questions, or both. */
  source: "quiz" | "chat" | "both";
  /** Wrong answers and all answers on this topic in the quiz window. */
  mistakes: number;
  attempts: number;
  /** Separate days (UTC) the learner asked the tutor about it in the chat window. */
  chatDays: number;
};

const DAY = 24 * 60 * 60 * 1000;
const utcDay = (iso: string) => iso.slice(0, 10);

/**
 * The learner's weak topics, most important first, at most three (PRD 6.2). The single source for Today, Progress
 * and the tutor's system prompt, so they always agree. Plain code with tests, no AI.
 *
 * - Quiz: in the last 30 days a topic is weak with at least 2 wrong answers and at least a quarter of its answers wrong.
 * - Chat: a topic is a signal after questions on at least 3 separate days (UTC) in the last 14; many questions on one day count once.
 * - Ranking: mistakes, plus one point for a chat signal. Ties go to the higher error rate, then the latest mistake.
 * - A chat signal alone never outranks quiz mistakes: such topics only fill the list while fewer than three topics are weak from quizzes.
 * - "Other" is never ranked: it is not a topic a learner can practice.
 */
export function rankWeakTopics(params: {
  attempts: QuizAttemptRow[];
  chatEvents: ChatEventRow[];
  now?: number;
}): WeakTopic[] {
  const now = params.now ?? Date.now();
  const quizSince = now - QUIZ_WINDOW_DAYS * DAY;
  const chatSince = now - CHAT_WINDOW_DAYS * DAY;

  const quiz = new Map<NoteTopic, QuizTopicStat>();
  for (const row of params.attempts) {
    const at = Date.parse(row.answeredAt);
    if (at < quizSince || at > now) continue;
    const entry = quiz.get(row.topic) ?? { topic: row.topic, attempts: 0, mistakes: 0, lastMistake: 0 };
    entry.attempts += 1;
    if (!row.correct) {
      entry.mistakes += 1;
      entry.lastMistake = Math.max(entry.lastMistake, at);
    }
    quiz.set(row.topic, entry);
  }

  const days = new Map<NoteTopic, Set<string>>();
  for (const row of params.chatEvents) {
    const at = Date.parse(row.createdAt);
    if (at < chatSince || at > now) continue;
    days.set(row.topic, (days.get(row.topic) ?? new Set<string>()).add(utcDay(row.createdAt)));
  }

  return rankFromStats(
    [...quiz.values()],
    [...days].map(([topic, set]) => ({ topic, days: set.size })),
  );
}

/** A topic's quiz answers over the quiz window, already counted (by the database, or by `rankWeakTopics`). */
export type QuizTopicStat = { topic: NoteTopic; attempts: number; mistakes: number; lastMistake: number };
/** The separate days (UTC) a topic was asked about in the chat window, already counted. */
export type ChatTopicDayCount = { topic: NoteTopic; days: number };

/**
 * The same ranking as `rankWeakTopics`, from totals that were counted in the database (the SQL functions in migration
 * 0014), so a busy learner's history is never cut off by the API's row limit. `lastMistake` is a time in milliseconds.
 */
export function rankFromStats(quizStats: QuizTopicStat[], chatDays: ChatTopicDayCount[]): WeakTopic[] {
  const topics = NOTE_TOPICS.filter((topic) => topic !== "Other");
  const stats = new Map(quizStats.map((stat) => [stat.topic, stat]));
  const days = new Map(chatDays.map((entry) => [entry.topic, entry.days]));

  const hasChatSignal = (topic: NoteTopic) => (days.get(topic) ?? 0) >= MIN_CHAT_DAYS;
  const order = (topic: NoteTopic) => NOTE_TOPICS.indexOf(topic);
  const build = (topic: NoteTopic, source: WeakTopic["source"]): WeakTopic => ({
    topic,
    source,
    mistakes: stats.get(topic)?.mistakes ?? 0,
    attempts: stats.get(topic)?.attempts ?? 0,
    chatDays: days.get(topic) ?? 0,
  });

  const fromQuiz = topics
    .flatMap((topic) => {
      const { attempts, mistakes, lastMistake } = stats.get(topic) ?? { attempts: 0, mistakes: 0, lastMistake: 0 };
      if (mistakes < MIN_MISTAKES || mistakes / attempts < MIN_ERROR_RATE) return [];
      return [{ topic, score: mistakes + (hasChatSignal(topic) ? 1 : 0), errorRate: mistakes / attempts, lastMistake }];
    })
    .sort(
      (a, b) =>
        b.score - a.score || b.errorRate - a.errorRate || b.lastMistake - a.lastMistake || order(a.topic) - order(b.topic),
    )
    .slice(0, MAX_WEAK_TOPICS)
    .map(({ topic }) => build(topic, hasChatSignal(topic) ? "both" : "quiz"));

  const chatOnly = topics
    .filter((topic) => hasChatSignal(topic) && !fromQuiz.some((weak) => weak.topic === topic))
    .sort((a, b) => (days.get(b) ?? 0) - (days.get(a) ?? 0) || order(a) - order(b))
    .slice(0, MAX_WEAK_TOPICS - fromQuiz.length)
    .map((topic) => build(topic, "chat"));

  return [...fromQuiz, ...chatOnly];
}
