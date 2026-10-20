import { NOTE_TOPICS } from "@/lib/notes/config";
import type { TopicAccuracy } from "@/lib/progress/load-progress";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/**
 * Quiz accuracy by topic over the last 30 days, as words first and a thin bar second (the percentage and the
 * counts are in the text, so the bar adds nothing a screen reader needs). Topics with no answers are left out.
 */
export function AccuracyByTopic({ accuracy }: { accuracy: TopicAccuracy[] }) {
  const rows = NOTE_TOPICS.flatMap((topic) => {
    const entry = accuracy.find((candidate) => candidate.topic === topic);
    return entry && entry.attempts > 0 ? [entry] : [];
  });
  if (rows.length === 0) return null;

  return (
    <div>
      <h3 className={LABEL}>Quiz accuracy, last 30 days</h3>
      <ul className="mt-3 space-y-4">
        {rows.map(({ topic, attempts, correct }) => {
          const percent = Math.round((correct / attempts) * 100);
          return (
            <li key={topic} className="space-y-1.5">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-semibold">{topic}</span>
                <span className="text-ink-2">
                  {percent}% · {correct} of {attempts}
                </span>
              </p>
              <div aria-hidden className="h-2 overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
