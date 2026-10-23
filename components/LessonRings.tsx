import Link from "next/link";
import type { ModuleEntry } from "@/lib/content/course-progress";

const RADIUS = 15;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/** One small ring that fills as the module's lessons are completed. The words beside it carry the number. */
function Ring({ done, total }: { done: number; total: number }) {
  const share = total === 0 ? 0 : done / total;
  return (
    <svg aria-hidden viewBox="0 0 36 36" className="size-10 shrink-0 -rotate-90">
      <circle cx="18" cy="18" r={RADIUS} fill="none" strokeWidth="4" className="stroke-line" />
      {done > 0 && (
        <circle
          cx="18"
          cy="18"
          r={RADIUS}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          className="stroke-brand"
          strokeDasharray={`${(share * CIRCUMFERENCE).toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`}
        />
      )}
    </svg>
  );
}

/** Lessons done per module as rings, matching the course map (PRD 8.12). Text first: the numbers are written out beside each ring. */
export function LessonRings({ modules }: { modules: ModuleEntry[] }) {
  return (
    <section aria-labelledby="lesson-rings" className="space-y-4 rounded-lg border border-line bg-surface p-5 md:p-6">
      <h2 id="lesson-rings" className={LABEL}>
        Lessons by module
      </h2>
      <ul className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {modules.map((entry) => (
          <li key={entry.module.id} className="flex items-center gap-3">
            <Ring done={entry.completed} total={entry.total} />
            <span className="min-w-0">
              <span className="block font-semibold leading-snug">
                {entry.number}. {entry.module.title}
              </span>
              <span className="block text-sm text-ink-2">
                {entry.completed} of {entry.total} lessons
              </span>
            </span>
          </li>
        ))}
      </ul>
      <Link
        href="/learn"
        className="inline-flex min-h-11 items-center font-semibold text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        Open the course
      </Link>
    </section>
  );
}
