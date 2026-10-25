import type { SupabaseClient } from "@supabase/supabase-js";

// The hourly limit on new clips counts rows in audio_requests, written with the learner's own session (row level
// security means each learner only ever sees and counts their own rows). Same pattern as the translator.

export async function countNewClipsLastHour(supabase: SupabaseClient, userId: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from("audio_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);
  if (error) throw error;
  return count ?? 0;
}

/** The characters Azure has been asked to speak this calendar month (UTC), for all learners. */
export async function charactersThisMonth(supabase: SupabaseClient, monthStartIso: string): Promise<number> {
  const { data, error } = await supabase.rpc("audio_characters_since", { since: monthStartIso });
  if (error) throw error;
  return Number(data ?? 0);
}

/** Records one new clip and returns its id, so a failed clip can take it back. */
export async function recordNewClip(supabase: SupabaseClient, userId: string): Promise<string> {
  const { data, error } = await supabase.from("audio_requests").insert({ user_id: userId }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

export async function removeNewClip(supabase: SupabaseClient, requestId: string): Promise<void> {
  await supabase.from("audio_requests").delete().eq("id", requestId);
}
