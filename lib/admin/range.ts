// The date range an admin page shows. It lives in the URL (?range=7d, or ?range=custom&from=2026-10-01&to=2026-10-27), so a view can be
// shared and the pages stay server-rendered. Days are UTC days written YYYY-MM-DD, both ends included.

export const RANGE_KEYS = ["today", "7d", "14d", "30d", "month", "all", "custom"] as const;
export type RangeKey = (typeof RANGE_KEYS)[number];

export type DateRange = {
  key: RangeKey;
  from: string;
  to: string;
  /** Number of days, both ends included. */
  days: number;
  /** "Last 7 days" */
  label: string;
  /** "21-27 Oct 2026" */
  caption: string;
  /** The window of the same length just before this one, or null when the app did not exist for all of it (nothing fair to compare with). */
  previous: { from: string; to: string } | null;
};

const DAY_MS = 86_400_000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const toMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (day: string, days: number) => toDay(toMs(day) + days * DAY_MS);
export const daysBetween = (from: string, to: string) => Math.round((toMs(to) - toMs(from)) / DAY_MS) + 1;
export const isDay = (value: unknown): value is string => typeof value === "string" && DAY.test(value) && !Number.isNaN(toMs(value));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const parts = (day: string) => ({ y: Number(day.slice(0, 4)), m: Number(day.slice(5, 7)) - 1, d: Number(day.slice(8, 10)) });

/** "27 Oct 2026" */
export function formatDay(day: string): string {
  const { y, m, d } = parts(day);
  return `${d} ${MONTHS[m]} ${y}`;
}

/** "27 Oct" */
export function formatShortDay(day: string): string {
  const { m, d } = parts(day);
  return `${d} ${MONTHS[m]}`;
}

/** "Thu 22 Oct" */
export function formatWeekdayDay(day: string): string {
  return `${new Date(toMs(day)).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })} ${formatShortDay(day)}`;
}

/** "1-27 Oct 2026", "28 Sep - 27 Oct 2026", or one day. */
export function formatCaption(from: string, to: string): string {
  if (from === to) return formatDay(from);
  const a = parts(from);
  const b = parts(to);
  if (a.y === b.y && a.m === b.m) return `${a.d}-${b.d} ${MONTHS[b.m]} ${b.y}`;
  return `${formatShortDay(from)}${a.y === b.y ? "" : ` ${a.y}`} - ${formatDay(to)}`;
}

const LABELS: Record<RangeKey, string> = {
  today: "Today",
  "7d": "Last 7 days",
  "14d": "Last 14 days",
  "30d": "Last 30 days",
  month: "This month",
  all: "All time",
  custom: "Custom range",
};

const clamp = (day: string, min: string, max: string) => (day < min ? min : day > max ? max : day);

/**
 * Turns the URL's choice into a range. Anything unknown or invalid falls back to `fallback`, so a hand-edited link cannot break a page.
 * `earliest` is the day the app began (the first account), `today` the current UTC day.
 */
export function resolveRange(
  params: { range?: string; from?: string; to?: string },
  today: string,
  earliest: string,
  fallback: RangeKey = "month",
): DateRange {
  const requested = RANGE_KEYS.find((key) => key === params.range) ?? fallback;
  let key: RangeKey = requested;
  let from: string;
  let to = today;

  switch (key) {
    case "today":
      from = today;
      break;
    case "7d":
      from = addDays(today, -6);
      break;
    case "14d":
      from = addDays(today, -13);
      break;
    case "30d":
      from = addDays(today, -29);
      break;
    case "month":
      from = `${today.slice(0, 7)}-01`;
      break;
    case "all":
      from = earliest < today ? earliest : today;
      break;
    case "custom": {
      if (isDay(params.from) && isDay(params.to)) {
        from = clamp(params.from, "2000-01-01", today);
        to = clamp(params.to, from, today);
      } else {
        key = fallback === "custom" ? "month" : fallback;
        return resolveRange({ range: key }, today, earliest, fallback === "custom" ? "month" : fallback);
      }
      break;
    }
  }

  const days = daysBetween(from, to);
  const previousTo = addDays(from, -1);
  const previousFrom = addDays(from, -days);
  // Compare only with a window that fully existed. One that begins before the app did would be a shorter period in disguise, and any
  // change against it would look huge. "All time" has no earlier window.
  const previous = key === "all" || previousFrom < earliest ? null : { from: previousFrom, to: previousTo };

  return { key, from, to, days, label: LABELS[key], caption: formatCaption(from, to), previous };
}

/** The choices in the picker, with the dates each one covers. */
export function rangePresets(today: string, earliest: string): { key: RangeKey; label: string; caption: string }[] {
  return (["today", "7d", "14d", "30d", "month", "all"] as const).map((key) => {
    const range = resolveRange({ range: key }, today, earliest);
    return { key, label: range.label, caption: key === "all" ? `Since ${formatShortDay(range.from)}` : range.caption };
  });
}

/** Every day from `from` to `to`, oldest first. */
export function eachDay(from: string, to: string): string[] {
  return Array.from({ length: daysBetween(from, to) }, (_, index) => addDays(from, index));
}

/** The query string for a range, to put on a link. */
export function rangeQuery(range: Pick<DateRange, "key" | "from" | "to">): string {
  return range.key === "custom" ? `range=custom&from=${range.from}&to=${range.to}` : `range=${range.key}`;
}
