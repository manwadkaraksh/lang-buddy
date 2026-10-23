import { Check } from "lucide-react";
import type { CalendarDay } from "@/lib/progress/activity";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/** "Tuesday 14 October" from a YYYY-MM-DD date. UTC on purpose: the date already is the learner's local one. */
function longDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

/**
 * The last few weeks as a grid, Monday to Sunday. An active day is a filled circle with a check mark, today has a
 * dark outline, and days still to come are faint. Every day is also written out for screen readers, so colour and
 * shape never carry the meaning alone.
 */
export function ProgressCalendar({ weeks }: { weeks: CalendarDay[][] }) {
  return (
    <section aria-labelledby="calendar" className="rounded-lg border border-line bg-surface p-5 md:p-6">
      <h2 id="calendar" className={LABEL}>
        Days you practised
      </h2>
      <div className="mt-4 grid grid-cols-7 gap-y-2 text-center">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} aria-hidden className="text-sm text-ink-2">
            {weekday}
          </span>
        ))}
      </div>
      <ol className="mt-2 grid grid-cols-7 gap-y-1.5 md:gap-y-2">
        {weeks.flat().map((day) => (
          <li key={day.date} className="flex justify-center">
            <span className="sr-only">
              {longDate(day.date)}
              {day.isToday ? ", today" : ""}: {day.isFuture ? "not yet" : day.isActive ? "you practised" : "no practice"}
            </span>
            <span
              aria-hidden
              className={cn(
                "grid size-8 place-items-center rounded-full text-sm md:size-10",
                day.isActive ? "bg-brand text-brand-foreground" : "bg-secondary text-ink-2",
                day.isFuture && "bg-transparent",
                day.isToday && "border-2 border-ink",
              )}
            >
              {day.isActive ? <Check size={16} /> : Number(day.date.slice(8))}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 flex items-center gap-2 text-sm text-ink-2">
        <span aria-hidden className="grid size-5 place-items-center rounded-full bg-brand text-brand-foreground">
          <Check size={12} />
        </span>
        A lesson, a quiz answer, a saved word, or a question to the tutor.
      </p>
    </section>
  );
}
