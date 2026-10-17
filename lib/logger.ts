/**
 * Server-side logger. Use this instead of console.log (CLAUDE.md).
 * Never pass keys, magic-link tokens, emails or full user messages to it.
 */

const isDev = process.env.NODE_ENV === "development";

export const logger = {
  info(message: string, data?: Record<string, unknown>) {
    if (isDev) console.info(`[lang-buddy] ${message}`, data ?? "");
  },
  warn(message: string, data?: Record<string, unknown>) {
    console.warn(`[lang-buddy] ${message}`, data ?? "");
  },
  error(message: string, data?: Record<string, unknown>) {
    console.error(`[lang-buddy] ${message}`, data ?? "");
  },
};

/** Development-only cost log: token counts per Claude call (PRD section 10). */
export function logClaudeUsage(
  job: string,
  model: string,
  usage: { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null },
) {
  logger.info(`claude ${job}`, {
    model,
    inputTokens: usage.input_tokens,
    outputTokens: usage.output_tokens,
    cacheReadTokens: usage.cache_read_input_tokens ?? 0,
  });
}
