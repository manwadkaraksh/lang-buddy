import type { SupabaseClient } from "@supabase/supabase-js";

// The hourly quiz limit counts rows in quiz_requests, written with the learner's own session
// (row level security means each learner only ever sees and counts their own rows).

export async function countQuizzesLastHour(supabase: SupabaseClient, userId: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from("quiz_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);
  if (error) throw error;
  return count ?? 0;
}

export async function recordQuizRequest(supabase: SupabaseClient, userId: string): Promise<void> {
  const { error } = await supabase.from("quiz_requests").insert({ user_id: userId });
  if (error) throw error;
}
