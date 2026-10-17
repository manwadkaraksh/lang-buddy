import type { SupabaseClient } from "@supabase/supabase-js";
import type { Direction } from "@/lib/translator/config";

// The hourly limit counts rows in translator_requests, written with the learner's own session
// (row level security means each learner only ever sees and counts their own rows).

export async function countRequestsLastHour(supabase: SupabaseClient, userId: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from("translator_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);
  if (error) throw error;
  return count ?? 0;
}

/** Records one request and returns its id, so a failed translation can take it back. */
export async function recordRequest(supabase: SupabaseClient, userId: string, direction: Direction): Promise<string> {
  const { data, error } = await supabase
    .from("translator_requests")
    .insert({ user_id: userId, direction })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function removeRequest(supabase: SupabaseClient, requestId: string): Promise<void> {
  await supabase.from("translator_requests").delete().eq("id", requestId);
}
