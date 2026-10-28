import "server-only";
import { logger } from "@/lib/logger";
import { createAdminClient } from "@/lib/supabase/admin";

// One row per learner per day they used the app (table activity_days: a learner id and a date, nothing else). The admin page counts
// active learners from it. It is written after the response is sent, so it never slows a page down, and a failure only logs.

/** Days already written by this server instance, so a busy learner does not cost a database call on every page. */
const written = new Set<string>();

export async function recordActivityDay(userId: string, now = new Date()): Promise<void> {
  const day = now.toISOString().slice(0, 10);
  const key = `${userId}:${day}`;
  if (written.has(key)) return;
  if (!process.env.SUPABASE_SECRET_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) return;
  try {
    const { error } = await createAdminClient()
      .from("activity_days")
      .upsert({ user_id: userId, day }, { onConflict: "user_id,day", ignoreDuplicates: true });
    if (error) throw error;
    written.add(key);
    // Keep the set small on a long-lived server: only today's keys matter.
    if (written.size > 5000) written.clear();
  } catch (error) {
    logger.warn("recording an activity day failed", { type: (error as { message?: string })?.message ?? String(error) });
  }
}
