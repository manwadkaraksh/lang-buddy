import Link from "next/link";
import { BetaTag } from "@/components/BetaTag";
import { MIN_TRIES_FOR_CHART, type SpeakingSummary } from "@/lib/progress/speaking";
import { cn } from "@/lib/utils";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

function weekLabel(start: string): string {
  return new Date(`${start}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/**
 * Speaking, by week: the sentence first, the numbers second, a thin bar last (the numbers are in the text, so the bar adds
 * nothing a screen reader needs). Before three tries it only says where to start, because a single try is not a trend.
 */
export function SpeakingProgress({ summary }: { summary: SpeakingSummary }) {
  const hasChart = summary.total >= MIN_TRIES_FOR_CHART;
  return (
    <section aria-labelledby="speaking" className="rounded-lg border border-line bg-surface p-5 md:p-6">
      <h2 id="speaking" className={`${LABEL} flex items-center gap-2`}>
        Speaking, last 8 weeks <BetaTag />
      </h2>
      <p className="mt-3">{summary.sentence}</p>
      {hasChart ? (
        <ul className="mt-4 space-y-3">
          {summary.weeks.map((week) => (
            <li key={week.start} className="space-y-1.5">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-semibold">Week of {weekLabel(week.start)}</span>
                <span className="text-ink-2">
                  average {week.average}, {week.tries} {week.tries === 1 ? "try" : "tries"}
                </span>
              </p>
              <div aria-hidden className="h-2 overflow-hidden rounded-full bg-secondary">
                <div className={cn("h-full rounded-full", week.tries < MIN_TRIES_FOR_CHART ? "bg-brand/40" : "bg-brand")} style={{ width: `${Math.min(Math.max(week.average, 2), 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3">
          <Link href="/practice/say" className="font-semibold text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
            Say a few sentences
          </Link>
        </p>
      )}
    </section>
  );
}
