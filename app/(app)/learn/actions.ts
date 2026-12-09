"use server";

import { revalidatePath } from "next/cache";
import { isLevelId, levelCode } from "@/lib/content/levels";
import { isLevelOpen } from "@/lib/content/load";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";

/**
 * Saves the level the learner chose in the level menu on their profile, so Learn, Today, Progress and the tutor all follow it.
 * Only an open level is accepted (an unpublished course cannot be chosen in production).
 */
export async function chooseLevel(level: unknown): Promise<{ ok: boolean }> {
  if (!isLevelId(level) || !isLevelOpen(level)) return { ok: false };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const { error } = await supabase.from("profiles").update({ level: levelCode(level) }).eq("id", user.id);
  if (error) {
    logger.error("choose level failed", { code: error.code });
    return { ok: false };
  }
  revalidatePath("/learn");
  revalidatePath("/today");
  revalidatePath("/progress");
  return { ok: true };
}
