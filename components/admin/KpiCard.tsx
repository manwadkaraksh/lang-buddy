import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Sparkline } from "@/components/admin/charts";
import { StatusPill } from "@/components/admin/StatusPill";
import { formatShortDay } from "@/lib/admin/range";
import type { SeriesPoint, SeriesStats } from "@/lib/admin/series";
import { cn } from "@/lib/utils";

/**
 * One number for the period, with how it compares to the period before (or "no earlier data"), a trend line, and the best and worst day.
 * `iconClassName` is the pale background and colour of the round icon.
 */
export function KpiCard({
  icon: Icon,
  iconClassName,
  label,
  value,
  caption,
  change,
  points,
  stats,
}: {
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  iconClassName: string;
  label: string;
  value: string;
  caption: string;
  /** Whole percent against the period before, or null when there is nothing to compare with. */
  change: number | null;
  points: SeriesPoint[];
  stats: SeriesStats;
}) {
  const highIndex = stats.high ? points.findIndex((point) => point.day === stats.high?.day) : -1;
  const lowIndex = stats.low ? points.findIndex((point) => point.day === stats.low?.day) : -1;
  return (
    <div className="rounded-[24px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
      <div className="flex items-center gap-3">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", iconClassName)}>
          <Icon size={18} aria-hidden />
        </span>
        <p className="text-label uppercase text-[var(--a-ink-2)]">{label}</p>
      </div>
      <p className="mt-3 text-[2rem] font-extrabold leading-none tracking-tight">{value}</p>
      <div className="mt-2 flex min-h-6 items-center">
        {change === null ? (
          <StatusPill tone="none">no earlier data</StatusPill>
        ) : (
          <StatusPill tone={change > 0 ? "good" : change < 0 ? "warn" : "none"}>
            {change > 0 ? <ArrowUpRight size={12} aria-hidden /> : change < 0 ? <ArrowDownRight size={12} aria-hidden /> : <Minus size={12} aria-hidden />}
            {change > 0 ? `+${change}%` : `${change}%`}
            <span className="sr-only"> compared with the period before</span>
          </StatusPill>
        )}
      </div>
      <p className="mt-1 text-sm text-[var(--a-ink-2)]">{caption}</p>
      <div className="mt-3">
        <Sparkline values={points.map((point) => point.value)} highIndex={highIndex >= 0 ? highIndex : null} lowIndex={lowIndex >= 0 ? lowIndex : null} />
      </div>
      {stats.high && stats.low && points.length > 1 && (
        <p className="mt-1 flex flex-wrap justify-between gap-x-3 text-xs text-[var(--a-ink-2)]">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-1.5 rounded-full bg-[var(--a-good)]" />
            High <strong className="text-[var(--a-ink)]">{stats.high.value}</strong> {formatShortDay(stats.high.day)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-1.5 rounded-full bg-[var(--a-bad)]" />
            Low <strong className="text-[var(--a-ink)]">{stats.low.value}</strong> {formatShortDay(stats.low.day)}
          </span>
        </p>
      )}
    </div>
  );
}
