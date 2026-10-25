import type { SupabaseClient } from "@supabase/supabase-js";
import { MONTHLY_SECONDS_CEILING, TRIES_PER_HOUR } from "@/lib/speech/config";

/** The first moment of this calendar month (UTC): when the monthly ceilings start counting. */
export function monthStartIso(now = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

export type LimitDecision = "ok" | "too_many" | "resting";

/** The hourly limit is the learner's own; the monthly ceiling is everyone's and keeps the app inside Azure's free allowance. */
export function decideLimits(input: { triesLastHour: number; secondsThisMonth: number; seconds: number }): LimitDecision {
  if (input.secondsThisMonth + input.seconds > MONTHLY_SECONDS_CEILING) return "resting";
  if (input.triesLastHour >= TRIES_PER_HOUR) return "too_many";
  return "ok";
}

export async function countTriesLastHour(supabase: SupabaseClient, userId: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from("speech_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);
  if (error) throw error;
  return count ?? 0;
}

export async function secondsThisMonth(supabase: SupabaseClient): Promise<number> {
  const { data, error } = await supabase.rpc("speech_seconds_since", { since: monthStartIso() });
  if (error) throw error;
  return Number(data ?? 0);
}

/** Records one try and returns its id, so a try that fails before scoring can take it back. */
export async function recordTry(supabase: SupabaseClient, userId: string, seconds: number): Promise<string> {
  const { data, error } = await supabase.from("speech_requests").insert({ user_id: userId, seconds }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

export async function removeTry(supabase: SupabaseClient, id: string): Promise<void> {
  await supabase.from("speech_requests").delete().eq("id", id);
}
