import { PRACTICE_DAY_INDEXES, paceFor, weeksText, WEEK_DAYS, type PaceInput } from "@/lib/onboarding/pace";
import { PreviewPanel } from "./PreviewPanel";

/** Step 2: the learner's week at the chosen goal, and how long the course takes at that pace (real lesson minutes, see lib/onboarding/pace.ts). */
export function WeekPanel({ goal, pace }: { goal: number; pace: PaceInput }) {
  const { bakeryWeeks, courseWeeks } = paceFor(pace, goal);
  // A longer goal draws taller bars, so the choice visibly changes the picture.
  const barHeight = `${30 + goal * 2}%`;
  return (
    <PreviewPanel label={`Your week with ${goal} minutes a day`}>
      <p className="sr-only">
        {PRACTICE_DAY_INDEXES.length} days a week, about {goal} minutes each.
      </p>
      <div aria-hidden className="grid grid-cols-7 gap-2">
        {WEEK_DAYS.map((day, index) => {
          const isPractice = PRACTICE_DAY_INDEXES.includes(index);
          return (
            <div key={day} className="flex flex-col items-center gap-2">
              <div className="flex h-28 w-full items-end xl:h-36 justify-center">
                <span
                  className={`w-full max-w-9 rounded-md transition-[height] duration-300 ease-out motion-reduce:transition-none ${isPractice ? "bg-brand" : "h-1 rounded-full bg-surface"}`}
                  style={isPractice ? { height: barHeight } : undefined}
                />
              </div>
              <span className="text-xs text-ink-2">{day}</span>
            </div>
          );
        })}
      </div>
      <div className="rounded-md bg-surface p-4">
        <p className="text-label uppercase text-ink-2">At this pace, about</p>
        <p className="text-title">Ordering at a bakery in {weeksText(bakeryWeeks)}</p>
        <p className="text-sm text-ink-2">The whole A1 course in about {weeksText(courseWeeks)}</p>
      </div>
    </PreviewPanel>
  );
}
