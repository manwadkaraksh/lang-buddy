import Link from "next/link";
import { Meter } from "@/components/admin/Meter";
import { StatusPill } from "@/components/admin/StatusPill";
import { CARD, EYEBROW, FOCUS, HEADING, LINK } from "@/components/admin/styles";
import type { LessonDropOffRow } from "@/lib/admin/data";
import { rateTone } from "@/lib/admin/lists";
import { cn } from "@/lib/utils";

/** The lessons with the most unfinished starts. Each has a finish rate, shown as a number and a pill as well as colour. */
export function StopList({ rows, href }: { rows: LessonDropOffRow[]; href: string }) {
  return (
    <section aria-labelledby="stuck" className={`${CARD} space-y-4`}>
      <div className="space-y-1">
        <h2 id="stuck" className={EYEBROW}>
          Where learners stop · all time
        </h2>
        <p className={HEADING}>{rows.length === 0 ? "Nobody is stuck partway through a lesson." : "Lessons with the most unfinished starts."}</p>
      </div>
      {rows.length > 0 && (
        <ul className="divide-y divide-[var(--a-line)]">
          {rows.map((row) => {
            const tone = rateTone(row.completionRate);
            const unfinished = row.started - row.completed;
            return (
              <li key={row.lessonId} className="space-y-2 py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold">
                    Lesson {row.number}: {row.title}
                  </span>
                  <StatusPill tone={tone} className="shrink-0">
                    {row.completionRate}% finish
                  </StatusPill>
                </div>
                <Meter percent={row.completionRate ?? 0} tone={tone} />
                <p className="text-sm text-[var(--a-ink-2)]">
                  {unfinished} of {row.started} did not finish
                  {row.stalled > 0 ? `, ${row.stalled} stalled` : ""}
                  {row.stuckAtTitled[0] ? ` · most stop at “${row.stuckAtTitled[0].title}”` : ""}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <Link href={href} className={cn(LINK, "inline-flex min-h-11 items-center", FOCUS)}>
        See every lesson
      </Link>
    </section>
  );
}
