import type { SupabaseClient } from "@supabase/supabase-js";
import type { NoteTopic } from "@/lib/notes/config";
import { CHAT_WINDOW_DAYS, QUIZ_WINDOW_DAYS } from "@/lib/progress/config";
import { rankWeakTopics, type WeakTopic } from "@/lib/progress/weak-topics";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Loads the signed-in learner's recent quiz answers and chat topic tags (row level security limits both to their
 * own rows) and ranks them. Throws if a query fails; callers that can carry on without it should catch.
 */
export async function loadWeakTopics(supabase: SupabaseClient, now: number = Date.now()): Promise<WeakTopic[]> {
  const [attempts, chatEvents] = await Promise.all([
    supabase
      .from("quiz_attempts")
      .select("topic, correct, answered_at")
      .gte("answered_at", new Date(now - QUIZ_WINDOW_DAYS * DAY).toISOString())
      .limit(5000),
    supabase
      .from("chat_topic_events")
      .select("topic, created_at")
      .gte("created_at", new Date(now - CHAT_WINDOW_DAYS * DAY).toISOString())
      .limit(5000),
  ]);
  if (attempts.error) throw attempts.error;
  if (chatEvents.error) throw chatEvents.error;

  return rankWeakTopics({
    now,
    attempts: (attempts.data ?? []).map((row) => ({
      topic: row.topic as NoteTopic,
      correct: row.correct as boolean,
      answeredAt: row.answered_at as string,
    })),
    chatEvents: (chatEvents.data ?? []).map((row) => ({
      topic: row.topic as NoteTopic,
      createdAt: row.created_at as string,
    })),
  });
}
