import type { SupabaseClient } from "@supabase/supabase-js";
import { logger } from "@/lib/logger";
import type { NoteTopic } from "@/lib/notes/config";
import { CHAT_WINDOW_DAYS, QUIZ_WINDOW_DAYS } from "@/lib/progress/config";
import { rankFromStats, type ChatTopicDayCount, type QuizTopicStat, type WeakTopic } from "@/lib/progress/weak-topics";

const DAY = 24 * 60 * 60 * 1000;

type QuizStatRow = { topic: NoteTopic; attempts: number; mistakes: number; last_mistake: string | null };
type ChatDayRow = { topic: NoteTopic; day: string };

/**
 * Loads the signed-in learner's weak topics. The quiz answers and chat tags are counted in the database (the
 * `quiz_topic_stats` and `chat_topic_days` functions, which run as the learner so row level security applies), so a
 * busy learner's history is never cut off by the API's row limit. The quiz answers are required: if that call fails it
 * throws an Error that names the problem. The chat tags only add weight, so if that call fails it is logged and the
 * ranking uses quiz answers alone.
 */
export async function loadWeakTopics(supabase: SupabaseClient, now: number = Date.now()): Promise<WeakTopic[]> {
  const [quiz, chat] = await Promise.all([
    supabase.rpc("quiz_topic_stats", { since: new Date(now - QUIZ_WINDOW_DAYS * DAY).toISOString() }),
    supabase.rpc("chat_topic_days", { since: new Date(now - CHAT_WINDOW_DAYS * DAY).toISOString() }),
  ]);
  if (quiz.error) throw new Error(`quiz topic stats failed: ${quiz.error.code} ${quiz.error.message}`);
  if (chat.error) {
    logger.warn("chat topic days failed, ranking from quiz answers only", {
      code: chat.error.code,
      message: chat.error.message,
    });
  }

  const quizStats: QuizTopicStat[] = ((quiz.data ?? []) as QuizStatRow[]).map((row) => ({
    topic: row.topic,
    attempts: row.attempts,
    mistakes: row.mistakes,
    lastMistake: row.last_mistake ? Date.parse(row.last_mistake) : 0,
  }));

  // One row per topic and day: count the days of each topic.
  const daysPerTopic = new Map<NoteTopic, number>();
  for (const row of chat.error ? [] : ((chat.data ?? []) as ChatDayRow[])) {
    daysPerTopic.set(row.topic, (daysPerTopic.get(row.topic) ?? 0) + 1);
  }
  const chatDays: ChatTopicDayCount[] = [...daysPerTopic].map(([topic, days]) => ({ topic, days }));

  return rankFromStats(quizStats, chatDays);
}
