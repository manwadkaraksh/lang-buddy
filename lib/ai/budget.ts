import * as Sentry from "@sentry/nextjs";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logger";
import { RESTING_COPY } from "@/lib/ai/resting-copy";
import { costMicros, type ClaudeUsage } from "@/lib/ai/pricing";

// The spending guard for Claude (PRD section 10). One monthly budget for everyone together, a daily cap of a tenth of it, and an
// off switch. When a limit is reached the Claude features rest; lessons, Practice built from saved words, cached dictionary
// entries, the Collection, listening and Say it keep working.

/** The month's budget in euros when CLAUDE_MONTHLY_BUDGET_EUR is not set. */
export const DEFAULT_MONTHLY_BUDGET_EUR = 10;
/** Each day may use at most this share of the month's budget, so a bug cannot burn the whole month in a day. */
export const DAILY_SHARE = 0.1;
/** A warning is logged once the month has used this share of the budget. */
export const WARN_SHARE = 0.8;

const MICROS_PER_EUR = 1_000_000;

export type BudgetDecision = "ok" | "off" | "resting_today" | "resting_month";

export type BudgetInput = { monthMicros: number; dayMicros: number; monthlyBudgetEur: number; enabled: boolean };

/** The decision as a plain function, so the limits can be tested without a database. */
export function decideBudget({ monthMicros, dayMicros, monthlyBudgetEur, enabled }: BudgetInput): BudgetDecision {
  if (!enabled) return "off";
  const monthBudget = monthlyBudgetEur * MICROS_PER_EUR;
  if (monthMicros >= monthBudget) return "resting_month";
  if (dayMicros >= monthBudget * DAILY_SHARE) return "resting_today";
  return "ok";
}

export function isOverWarning(monthMicros: number, monthlyBudgetEur: number): boolean {
  return monthMicros >= monthlyBudgetEur * MICROS_PER_EUR * WARN_SHARE;
}

/** The budget from the environment: a missing or invalid value falls back to the default rather than switching the guard off. */
export function readMonthlyBudgetEur(raw = process.env.CLAUDE_MONTHLY_BUDGET_EUR): number {
  const value = Number(raw);
  return raw !== undefined && raw.trim() !== "" && Number.isFinite(value) && value > 0 ? value : DEFAULT_MONTHLY_BUDGET_EUR;
}

/** CLAUDE_ENABLED=false switches every Claude feature off at once, without a deploy. */
export function readEnabled(raw = process.env.CLAUDE_ENABLED): boolean {
  return raw?.trim().toLowerCase() !== "false";
}

export { RESTING_COPY };

export class ClaudeRestingError extends Error {
  constructor(readonly decision: Exclude<BudgetDecision, "ok">) {
    super(`Claude is resting (${decision})`);
  }
}

const startOfMonth = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
const startOfDay = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

// Totals are read at most once every few seconds per server instance, so a busy minute does not mean a database read per request.
const CACHE_MS = 10_000;
let cached: { at: number; decision: BudgetDecision } | null = null;
let warnedMonth: string | null = null;

/** For tests: forget the cached decision. */
export function resetBudgetCache() {
  cached = null;
  warnedMonth = null;
}

/**
 * Whether Claude may be called right now. If the totals cannot be read it answers "ok" and logs the problem: the monthly limit in
 * the Anthropic Console is the hard stop, and a database hiccup should not switch the tutor off.
 */
export async function checkClaudeBudget(now = new Date()): Promise<BudgetDecision> {
  if (!readEnabled()) return "off";
  if (cached && now.getTime() - cached.at < CACHE_MS) return cached.decision;
  const monthlyBudgetEur = readMonthlyBudgetEur();
  try {
    const { data, error } = await createAdminClient()
      .rpc("claude_spend", { month_start: startOfMonth(now).toISOString(), day_start: startOfDay(now).toISOString() })
      .single<{ month_micros: number | string; day_micros: number | string }>();
    if (error || !data) throw error ?? new Error("no totals");
    const monthMicros = Number(data.month_micros);
    const dayMicros = Number(data.day_micros);
    const decision = decideBudget({ monthMicros, dayMicros, monthlyBudgetEur, enabled: true });
    const monthKey = now.toISOString().slice(0, 7);
    if (isOverWarning(monthMicros, monthlyBudgetEur) && warnedMonth !== monthKey) {
      warnedMonth = monthKey;
      const spend = { spentEur: Math.round(monthMicros / 10_000) / 100, budgetEur: monthlyBudgetEur };
      logger.warn("claude spending has passed 80% of the monthly budget", spend);
      Sentry.captureMessage("Claude spending has passed 80% of the monthly budget", { level: "warning", extra: spend });
    }
    cached = { at: now.getTime(), decision };
    return decision;
  } catch (error) {
    logger.error("claude budget check failed", { type: error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error) });
    return "ok";
  }
}

/** Throws ClaudeRestingError when Claude must not be called. */
export async function assertClaudeAvailable(): Promise<void> {
  const decision = await checkClaudeBudget();
  if (decision !== "ok") throw new ClaudeRestingError(decision);
}

/** Writes one row for a finished Claude call. It never throws: a failed write is logged and must not break the learner's request. */
export async function recordClaudeUsage(job: string, model: string, usage: ClaudeUsage): Promise<void> {
  if (!process.env.SUPABASE_SECRET_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) return;
  try {
    const { error } = await createAdminClient()
      .from("claude_usage")
      .insert({
        job,
        model,
        input_tokens: usage.input_tokens,
        output_tokens: usage.output_tokens,
        cache_read_tokens: usage.cache_read_input_tokens ?? 0,
        cost_micros: costMicros(model, usage),
      });
    if (error) throw error;
  } catch (error) {
    logger.warn("claude usage could not be recorded", { type: (error as { message?: string })?.message ?? String(error) });
  }
}
