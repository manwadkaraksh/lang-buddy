import { formatWeekdayDay } from "@/lib/admin/range";

// Statistics for a daily series: what the sparklines, the daily active chart and the spend pace say in words.

export type SeriesPoint = { day: string; value: number };

export type SeriesStats = {
  total: number;
  average: number;
  high: SeriesPoint | null;
  low: SeriesPoint | null;
};

/** Total, daily average, and the best and worst day. Ties go to the earlier day. Today is left out of the high and low (it is not over). */
export function seriesStats(points: SeriesPoint[], today: string): SeriesStats {
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const finished = points.filter((point) => point.day < today);
  const pool = finished.length > 0 ? finished : points;
  let high: SeriesPoint | null = null;
  let low: SeriesPoint | null = null;
  for (const point of pool) {
    if (!high || point.value > high.value) high = point;
    if (!low || point.value < low.value) low = point;
  }
  const counted = pool.length;
  return { total, average: counted > 0 ? pool.reduce((sum, point) => sum + point.value, 0) / counted : 0, high, low };
}

/** Change against the window before, as a whole percent, or null when there is nothing to compare with (no earlier data, or it was 0). */
export function changePercent(current: number, previous: number | null): number | null {
  if (previous === null || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** The sentence over the daily active chart: the daily average and the busiest day. */
export function busiestDaySentence(points: SeriesPoint[], today: string): string {
  const { average, high } = seriesStats(points, today);
  if (!high || high.value === 0) return "No learner was active in this period.";
  const typical = Math.max(1, Math.round(average));
  return `About ${typical} learner${typical === 1 ? "" : "s"} a day. The busiest day was ${formatWeekdayDay(high.day)}.`;
}

export type Pace = {
  /** Spent so far, in euros. */
  spent: number;
  /** What the month would cost at the pace so far. */
  projected: number;
  /** True while the projection is within the budget. */
  isWithinBudget: boolean;
};

/** Month-end projection from the spend so far: the daily average so far times the days in the month. */
export function spendPace(spentEur: number, today: string, budgetEur: number): Pace {
  const dayOfMonth = Number(today.slice(8, 10));
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const projected = dayOfMonth > 0 ? Math.round((spentEur / dayOfMonth) * daysInMonth * 100) / 100 : spentEur;
  return { spent: spentEur, projected, isWithinBudget: projected <= budgetEur };
}

/** Running total by day, for the spend line. */
export function cumulative(points: SeriesPoint[]): SeriesPoint[] {
  let running = 0;
  return points.map((point) => {
    running += point.value;
    return { day: point.day, value: Math.round(running * 100) / 100 };
  });
}
