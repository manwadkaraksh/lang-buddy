"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import packageInfo from "@/package.json";
import {
  cleanPage,
  cleanTheme,
  cleanViewport,
  feedbackInputSchema,
  isOverFeedbackLimit,
  summariseBrowser,
  type SendFeedbackResult,
} from "@/lib/feedback/schema";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";

/** Signs the learner out and sends them to the login page. */
export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * Saves feedback from the account menu (PRD 8.14). The user id comes from the session. The page, window size and theme come from
 * the browser and are cleaned here; the browser name comes from the request headers and the app version from the build.
 * Only the kind is logged, never the message.
 */
export async function sendFeedback(
  input: unknown,
): Promise<SendFeedbackResult> {
  const parsed = feedbackInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, reason: "unauthorized" };

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await supabase
    .from("feedback")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", since);
  if (countError) {
    logger.error("feedback limit check failed", { code: countError.code });
    return { ok: false, reason: "busy" };
  }
  if (isOverFeedbackLimit(count ?? 0)) return { ok: false, reason: "too_many" };

  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);
  const { error } = await supabase.from("feedback").insert({
    user_id: user.id,
    kind: parsed.data.kind,
    message: parsed.data.message,
    page: cleanPage(parsed.data.page),
    app_version: commit
      ? `${packageInfo.version} (${commit})`
      : packageInfo.version,
    browser: summariseBrowser((await headers()).get("user-agent")),
    viewport: cleanViewport(parsed.data.viewport),
    theme: cleanTheme(parsed.data.theme),
  });
  if (error) {
    logger.error("feedback save failed", { code: error.code });
    return { ok: false, reason: "busy" };
  }
  logger.info("feedback saved", { kind: parsed.data.kind });
  return { ok: true };
}
