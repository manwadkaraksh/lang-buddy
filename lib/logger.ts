/**
 * Server-side logger. Use this instead of console.log (CLAUDE.md).
 * Never pass keys, magic-link tokens, emails or full user messages to it.
 */

import * as Sentry from "@sentry/nextjs";

const isDev = process.env.NODE_ENV === "development";

// Errors that were caught and logged are also reported to error tracking (which scrubs them), at most this many a minute, so one bad
// minute cannot use up the monthly quota.
const REPORTS_PER_MINUTE = 20;
let reportWindowStart = 0;
let reportsInWindow = 0;

function report(level: "error" | "warning", message: string, data?: Record<string, unknown>) {
  const now = Date.now();
  if (now - reportWindowStart > 60_000) {
    reportWindowStart = now;
    reportsInWindow = 0;
  }
  if (reportsInWindow >= REPORTS_PER_MINUTE) return;
  reportsInWindow += 1;
  Sentry.captureMessage(message, { level, extra: data });
}

export const logger = {
  info(message: string, data?: Record<string, unknown>) {
    if (isDev) console.info(`[lang-buddy] ${message}`, data ?? "");
  },
  warn(message: string, data?: Record<string, unknown>) {
    console.warn(`[lang-buddy] ${message}`, data ?? "");
  },
  error(message: string, data?: Record<string, unknown>) {
    console.error(`[lang-buddy] ${message}`, data ?? "");
    report("error", message, data);
  },
};

/**
 * Called after every Claude call. Logs token counts in development (PRD section 10) and, everywhere, records the cost for the
 * spending guard (lib/ai/budget.ts). It never throws, so a failed write cannot break the learner's request. The budget module
 * is loaded on demand because it logs through this file.
 */
export async function logClaudeUsage(
  job: string,
  model: string,
  usage: { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null },
) {
  logger.info(`claude ${job}`, {
    model,
    inputTokens: usage.input_tokens,
    outputTokens: usage.output_tokens,
    cacheReadTokens: usage.cache_read_input_tokens ?? 0,
  });
  try {
    const { recordClaudeUsage } = await import("@/lib/ai/budget");
    await recordClaudeUsage(job, model, usage);
  } catch (error) {
    logger.warn("claude usage could not be recorded", { type: String(error) });
  }
}
