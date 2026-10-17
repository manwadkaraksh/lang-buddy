import type { SupabaseClient } from "@supabase/supabase-js";
import { MESSAGES_PER_HOUR } from "@/lib/ai/chat-config";

export function isOverHourlyLimit(sentLastHour: number, limit: number = MESSAGES_PER_HOUR): boolean {
  return sentLastHour >= limit;
}

/**
 * Counts the learner's messages from the last hour straight from chat_messages,
 * so no extra service is needed. RLS means the count only ever covers their own rows.
 */
export async function countMessagesLastHour(supabase: SupabaseClient, userId: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from("chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("role", "user")
    .gte("created_at", since);
  if (error) throw error;
  return count ?? 0;
}
