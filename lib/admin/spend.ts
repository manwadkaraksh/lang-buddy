import { DAILY_SHARE } from "@/lib/ai/budget";
import { spendPace, type Pace, type SeriesPoint } from "@/lib/admin/series";
import { eachDay } from "@/lib/admin/range";

// Claude spending for the admin page. It reads one row per day and job (the kept daily totals plus today's live rows): a job name, counts
// and a cost, never a learner or any text.

export type DailySpendRow = { day: string; job: string; calls: number; input_tokens: number; output_tokens: number; cost_micros: number };

export type SpendSummary = {
  monthEur: number;
  dayEur: number;
  budgetEur: number;
  dailyCapEur: number;
  /** Whole percent of the monthly budget used. */
  monthPercent: number;
  /** The first day of the month that the app was recording, when part of the month came before it. */
  recordedSince: string | null;
  pace: Pace;
  /** Running total for each day of the month so far, in euros. */
  runningByDay: SeriesPoint[];
  byJob: { job: string; calls: number; eur: number; sharePercent: number; inputTokens: number; outputTokens: number }[];
  totals: { calls: number; eur: number; inputTokens: number; outputTokens: number };
};

const MICROS_PER_EUR = 1_000_000;
const toEur = (micros: number) => Math.round(micros / 10_000) / 100;

/**
 * The day the spending guard shipped and the app began recording every Claude call. Calls before it (the Opus tutor chat in
 * mid-October cost about $6) were never recorded, so a month that contains this day shows less here than the Anthropic console does.
 */
export const RECORDING_STARTED = "2026-10-25";

export function summariseSpend(rows: DailySpendRow[], today: string, budgetEur: number): SpendSummary {
  const monthStart = `${today.slice(0, 7)}-01`;
  const inMonth = rows.filter((row) => row.day >= monthStart && row.day <= today);

  let month = 0;
  let day = 0;
  const perDay = new Map<string, number>();
  const jobs = new Map<string, { calls: number; micros: number; inputTokens: number; outputTokens: number }>();
  for (const row of inMonth) {
    const cost = Number(row.cost_micros);
    month += cost;
    if (row.day === today) day += cost;
    perDay.set(row.day, (perDay.get(row.day) ?? 0) + cost);
    const job = jobs.get(row.job) ?? { calls: 0, micros: 0, inputTokens: 0, outputTokens: 0 };
    jobs.set(row.job, {
      calls: job.calls + Number(row.calls),
      micros: job.micros + cost,
      inputTokens: job.inputTokens + Number(row.input_tokens),
      outputTokens: job.outputTokens + Number(row.output_tokens),
    });
  }

  let running = 0;
  const runningByDay: SeriesPoint[] = eachDay(monthStart, today).map((d) => {
    running += perDay.get(d) ?? 0;
    return { day: d, value: toEur(running) };
  });
  const byJob = [...jobs]
    .map(([job, value]) => ({
      job,
      calls: value.calls,
      eur: toEur(value.micros),
      sharePercent: month > 0 ? Math.round((value.micros / month) * 1000) / 10 : 0,
      inputTokens: value.inputTokens,
      outputTokens: value.outputTokens,
    }))
    .sort((a, b) => b.eur - a.eur);

  return {
    monthEur: toEur(month),
    dayEur: toEur(day),
    budgetEur,
    dailyCapEur: toEur(budgetEur * MICROS_PER_EUR * DAILY_SHARE),
    monthPercent: budgetEur > 0 ? Math.round((month / (budgetEur * MICROS_PER_EUR)) * 100) : 0,
    recordedSince: monthStart < RECORDING_STARTED && RECORDING_STARTED <= today ? RECORDING_STARTED : null,
    pace: spendPace(toEur(month), today, budgetEur),
    runningByDay,
    byJob,
    totals: {
      calls: byJob.reduce((sum, row) => sum + row.calls, 0),
      eur: toEur(month),
      inputTokens: byJob.reduce((sum, row) => sum + row.inputTokens, 0),
      outputTokens: byJob.reduce((sum, row) => sum + row.outputTokens, 0),
    },
  };
}
