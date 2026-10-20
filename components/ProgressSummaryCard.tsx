import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { goalText, streakText } from "@/lib/progress/activity";
import { WEEKLY_GOAL_DAYS } from "@/lib/progress/config";
import { cn } from "@/lib/utils";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/**
 * Streak and weekly goal in one card. On Today the whole card is a link to the Progress screen
 * (`href`); on Progress itself it is plain. The weekly goal sits beside the streak so one missed day never
 * erases the week's progress.
 */
export function ProgressSummaryCard({
  streak,
  daysThisWeek,
  hasHistory,
  href,
}: {
  streak: number;
  daysThisWeek: number;
  hasHistory: boolean;
  href?: string;
}) {
  const body = (
    <>
      <div className="min-w-0 flex-1 space-y-3">
        <p className={LABEL}>Progress</p>
        <p className="text-title">{streakText(streak, hasHistory)}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-ink-2">
          <span aria-hidden className="flex gap-1.5">
            {Array.from({ length: WEEKLY_GOAL_DAYS }, (_, index) => (
              <span
                key={index}
                className={cn("size-3 rounded-full border", index < daysThisWeek ? "border-brand bg-brand" : "border-ink-2")}
              />
            ))}
          </span>
          <span>{goalText(daysThisWeek)}</span>
        </div>
      </div>
      {href && <ChevronRight aria-hidden className="shrink-0 text-ink-2" />}
    </>
  );

  const frame = "flex items-center gap-4 rounded-lg border border-line bg-surface p-5 md:p-6";
  return href ? (
    <Link
      href={href}
      className={cn(frame, "transition-colors duration-200 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring motion-reduce:transition-none")}
    >
      {body}
      <span className="sr-only">Open your progress</span>
    </Link>
  ) : (
    <section aria-label="Streak and weekly goal" className={frame}>
      {body}
    </section>
  );
}
