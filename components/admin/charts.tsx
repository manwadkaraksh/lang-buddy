import { formatShortDay, formatWeekdayDay } from "@/lib/admin/range";
import type { SeriesPoint } from "@/lib/admin/series";
import { cn } from "@/lib/utils";

// Charts drawn as plain HTML and SVG, so they need no library and render on the server. Each has a text description for screen readers;
// the colours come from the admin theme. No chart relies on colour alone: highs, lows and the busiest day are also written out.

/** Rounds a maximum up to a tidy axis top (4, 6, 8, 10, 12, 20, 50, 100 ...). */
export function niceMax(value: number): number {
  if (value <= 4) return 4;
  const steps = [6, 8, 10, 12, 16, 20, 25, 30, 40, 50, 60, 80, 100];
  const power = 10 ** Math.max(0, Math.floor(Math.log10(value)) - 1);
  for (const step of steps) if (value <= step * power) return step * power;
  return Math.ceil(value / (10 * power)) * 10 * power;
}

// ---- Sparkline ---------------------------------------------------------------------------------------------------------------

const SPARK_W = 100;
const SPARK_H = 36;

function sparkPoints(values: number[]): { x: number; y: number }[] {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  return values.map((value, index) => ({
    x: values.length === 1 ? SPARK_W / 2 : (index / (values.length - 1)) * SPARK_W,
    y: SPARK_H - 3 - ((value - min) / span) * (SPARK_H - 6),
  }));
}

/** A thin trend line with a dot on the highest and the lowest day. The numbers are written under it by the card. */
export function Sparkline({ values, highIndex, lowIndex }: { values: number[]; highIndex: number | null; lowIndex: number | null }) {
  if (values.length === 0) return <div className="h-9" />;
  const points = sparkPoints(values);
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(" ");
  const dot = (index: number | null, className: string) =>
    index === null ? null : (
      <span
        aria-hidden
        className={cn("absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[var(--a-surface)]", className)}
        style={{ left: `${points[index].x}%`, top: `${(points[index].y / SPARK_H) * 100}%` }}
      />
    );
  return (
    <div aria-hidden className="relative h-9">
      <svg viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} preserveAspectRatio="none" className="size-full overflow-visible">
        <path d={`${path} L${SPARK_W} ${SPARK_H} L0 ${SPARK_H} Z`} fill="var(--a-chart)" opacity="0.1" />
        <path d={path} fill="none" stroke="var(--a-ink-2)" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.7" />
      </svg>
      {dot(highIndex, "bg-[var(--a-good)]")}
      {dot(lowIndex, "bg-[var(--a-bad)]")}
    </div>
  );
}

// ---- Daily bars --------------------------------------------------------------------------------------------------------------

/**
 * One bar per day with a dashed average line. The busiest day is the darkest bar, days above the average are the middle colour, the rest
 * are pale, and today is outlined because it is not over. A visually hidden table gives the same numbers to screen readers.
 */
export function DailyBars({
  points,
  today,
  average,
  unit = "learners",
}: {
  points: SeriesPoint[];
  today: string;
  average: number;
  unit?: string;
}) {
  const max = niceMax(Math.max(...points.map((point) => point.value), 1));
  const busiest = points.filter((point) => point.day < today).reduce<SeriesPoint | null>((best, point) => (!best || point.value > best.value ? point : best), null);
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));
  const averageBottom = (average / max) * 100;

  return (
    <div>
      <div className="flex gap-3">
        <div aria-hidden className="relative h-56 w-6 shrink-0 text-right text-xs text-[var(--a-ink-2)] xl:h-72">
          {[max, max / 2, 0].map((tick) => (
            <span key={tick} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(tick / max) * 100}%` }}>
              {Math.round(tick)}
            </span>
          ))}
        </div>
        <div aria-hidden className="relative h-56 min-w-0 flex-1 xl:h-72">
          {[0, 50, 100].map((line) => (
            <div key={line} className="absolute inset-x-0 border-t border-[var(--a-line)]" style={{ bottom: `${line}%` }} />
          ))}
          <div
            className="absolute inset-x-0 z-10 border-t border-dashed border-[var(--a-ink-2)]"
            style={{ bottom: `${averageBottom}%` }}
          >
            <span className="absolute -top-5 right-0 rounded bg-[var(--a-surface)] px-1 text-xs text-[var(--a-ink-2)]">avg {average.toFixed(1)}</span>
          </div>
          <div className="absolute inset-0 flex items-end gap-[3px]">
            {points.map((point) => {
              const isToday = point.day === today;
              const isBusiest = busiest?.day === point.day && point.value > 0;
              return (
                <div key={point.day} className="flex h-full min-w-0 flex-1 items-end" title={`${formatWeekdayDay(point.day)}: ${point.value} ${unit}`}>
                  <div
                    className={cn(
                      "w-full rounded-t-[4px]",
                      isToday
                        ? "border border-dashed border-[var(--a-ink-2)] bg-transparent"
                        : isBusiest
                          ? "bg-[var(--a-chart-strong)]"
                          : point.value > average
                            ? "bg-[var(--a-chart)]"
                            : "bg-[var(--a-chart-soft)]",
                    )}
                    style={{ height: `${Math.max((point.value / max) * 100, point.value > 0 ? 2 : 0)}%` }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div aria-hidden className="ml-9 mt-2 flex h-5 gap-[3px] text-xs text-[var(--a-ink-2)]">
        {points.map((point, index) => (
          <div key={point.day} className="relative min-w-0 flex-1">
            {index % labelEvery === 0 && <span className="absolute left-0 whitespace-nowrap">{formatShortDay(point.day)}</span>}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--a-ink-2)]">
        {busiest && busiest.value > 0 && (
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className="size-3 rounded-[3px] bg-[var(--a-chart-strong)]" />
            Busiest day: {formatWeekdayDay(busiest.day)}, {busiest.value} {unit}
          </span>
        )}
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-[3px] bg-[var(--a-chart)]" />
          Above average
        </span>
        {points.some((point) => point.day === today) && <span>Today is outlined because the day isn’t over.</span>}
      </div>
      <table className="sr-only">
        <caption>Learners active on each day</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Active {unit}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.day}>
              <th scope="row">{formatWeekdayDay(point.day)}</th>
              <td>{point.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---- Spend line --------------------------------------------------------------------------------------------------------------

const LINE_W = 400;
const LINE_H = 120;

/** Money spent so far this month against an even pace to the budget. Written totals and a hidden table go with it. */
export function SpendLine({
  running,
  budgetEur,
  daysInMonth,
  monthStart,
  monthEnd,
}: {
  running: SeriesPoint[];
  budgetEur: number;
  daysInMonth: number;
  monthStart: string;
  monthEnd: string;
}) {
  const top = Math.max(budgetEur, ...running.map((point) => point.value), 1);
  const x = (index: number) => (index / Math.max(daysInMonth - 1, 1)) * LINE_W;
  const y = (value: number) => LINE_H - 4 - (value / top) * (LINE_H - 8);
  const path = running.map((point, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)} ${y(point.value).toFixed(1)}`).join(" ");
  const last = running.length - 1;
  return (
    <figure>
      <div aria-hidden className="relative h-28">
        <svg viewBox={`0 0 ${LINE_W} ${LINE_H}`} preserveAspectRatio="none" className="size-full overflow-visible">
          <line x1="0" y1={y(0)} x2={LINE_W} y2={y(budgetEur)} stroke="var(--a-ink-2)" strokeWidth="1.2" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
          {running.length > 0 && (
            <>
              <path d={`${path} L${x(last).toFixed(1)} ${LINE_H} L0 ${LINE_H} Z`} fill="var(--a-chart)" opacity="0.15" />
              <path d={path} fill="none" stroke="var(--a-chart)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </>
          )}
        </svg>
        {running.length > 0 && (
          <span
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--a-chart)] ring-2 ring-[var(--a-surface)]"
            style={{ left: `${(x(last) / LINE_W) * 100}%`, top: `${(y(running[last].value) / LINE_H) * 100}%` }}
          />
        )}
      </div>
      <div aria-hidden className="mt-1 flex justify-between text-xs text-[var(--a-ink-2)]">
        <span>{formatShortDay(monthStart)}</span>
        <span>{formatShortDay(monthEnd)}</span>
      </div>
      <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--a-ink-2)]">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-4 bg-[var(--a-chart)]" />
          Spent · €{(running[last]?.value ?? 0).toFixed(2)}
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="w-4 border-t border-dashed border-[var(--a-ink-2)]" />
          Even pace
        </span>
      </figcaption>
      <table className="sr-only">
        <caption>Claude spend so far this month, running total by day</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Spent so far (euros)</th>
          </tr>
        </thead>
        <tbody>
          {running.map((point) => (
            <tr key={point.day}>
              <th scope="row">{formatShortDay(point.day)}</th>
              <td>{point.value.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

// ---- Opened and finished -----------------------------------------------------------------------------------------------------

export type LessonBar = { label: string; opened: number; finished: number; tone: "good" | "warn" | "bad" | "none"; title: string };

const BAR_FILL = { good: "bg-[var(--a-good)]", warn: "bg-[var(--a-warn)]", bad: "bg-[var(--a-bad)]", none: "bg-[var(--a-line)]" } as const;

/** Two bars per lesson: how many opened it (pale) and how many finished it (coloured by the finish rate). */
export function OpenedFinishedBars({ bars }: { bars: LessonBar[] }) {
  const max = niceMax(Math.max(...bars.map((bar) => bar.opened), 1));
  const labelEvery = Math.max(1, Math.ceil(bars.length / 14));
  return (
    <div>
      <div aria-hidden className="relative h-56">
        {[0, 50, 100].map((line) => (
          <div key={line} className="absolute inset-x-0 border-t border-[var(--a-line)]" style={{ bottom: `${line}%` }} />
        ))}
        <div className="absolute inset-0 flex items-end gap-2">
          {bars.map((bar) => (
            <div key={bar.label} className="flex h-full min-w-0 flex-1 items-end justify-center gap-[3px]" title={`${bar.title}: ${bar.opened} opened, ${bar.finished} finished`}>
              <div className="w-full max-w-7 rounded-t-[4px] bg-[var(--a-chart-soft)]" style={{ height: `${(bar.opened / max) * 100}%` }} />
              <div className={cn("w-full max-w-7 rounded-t-[4px]", BAR_FILL[bar.tone])} style={{ height: `${(bar.finished / max) * 100}%` }} />
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-2 flex h-5 gap-2 text-xs text-[var(--a-ink-2)]">
        {bars.map((bar, index) => (
          <div key={bar.label} className="relative min-w-0 flex-1 text-center">
            {index % labelEvery === 0 && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{bar.label}</span>}
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--a-ink-2)]">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-[3px] bg-[var(--a-chart-soft)]" />
          Opened
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-[3px] bg-[var(--a-good)]" />
          Finished: 80% or more
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-[3px] bg-[var(--a-warn)]" />
          60 to 79%
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-[3px] bg-[var(--a-bad)]" />
          Under 60%
        </span>
      </div>
      <p className="sr-only">The table below has the same numbers for every lesson.</p>
    </div>
  );
}
