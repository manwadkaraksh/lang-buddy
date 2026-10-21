import Link from "next/link";
import { NOTE_TOPICS } from "@/lib/notes/config";
import { describeAccuracy } from "@/lib/progress/accuracy";
import { quizTopicLabel } from "@/lib/quiz/summary";
import type { TopicAccuracy } from "@/lib/progress/load-progress";
import { cn } from "@/lib/utils";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/**
 * Quiz accuracy by topic over the last 30 days, as words first and a thin bar second (the numbers are in the text,
 * so the bar adds nothing a screen reader needs). Topics with no answers are left out. A topic with only a few
 * answers shows counts, an "Early days" label and a fainter bar, because one answer would swing it from 0% to 100%.
 * With no answers at all the card says where to start.
 */
export function AccuracyByTopic({ accuracy }: { accuracy: TopicAccuracy[] }) {
  const rows = NOTE_TOPICS.flatMap((topic) => {
    const entry = accuracy.find((candidate) => candidate.topic === topic);
    return entry && entry.attempts > 0 ? [entry] : [];
  });

  return (
    <section aria-labelledby="accuracy" className="rounded-lg border border-line bg-surface p-5 md:p-6">
      <h2 id="accuracy" className={LABEL}>
        Quiz accuracy, last 30 days
      </h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-ink-2">
          Your quiz accuracy by topic will appear here after your first quiz.{" "}
          <Link href="/practice" className="font-semibold text-brand-ink underline underline-offset-4">
            Go to Practice
          </Link>
        </p>
      ) : (
        <>
          <ul className="mt-4 space-y-4">
            {rows.map(({ topic, attempts, correct }) => {
              const { percent, text, isEarly } = describeAccuracy(correct, attempts);
              return (
                <li key={topic} className="space-y-1.5">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span className="flex flex-wrap items-baseline gap-2 font-semibold">
                      {quizTopicLabel(topic)}
                      {isEarly && (
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-ink-2">
                          Early days
                        </span>
                      )}
                    </span>
                    <span className="text-ink-2">{text}</span>
                  </p>
                  <div aria-hidden className="h-2 overflow-hidden rounded-full bg-secondary">
                    <div
                      className={cn("h-full rounded-full", isEarly ? "bg-brand/40" : "bg-brand")}
                      style={{ width: `${percent ?? Math.round((correct / attempts) * 100)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          {rows.some((row) => describeAccuracy(row.correct, row.attempts).isEarly) && (
            <p className="mt-4 text-sm text-ink-2">
              Topics with fewer than 5 answers show counts only, until there is enough to tell.
            </p>
          )}
        </>
      )}
    </section>
  );
}
