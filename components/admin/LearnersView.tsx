import Link from "next/link";
import { ChevronDown, Search, X } from "lucide-react";
import { Meter } from "@/components/admin/Meter";
import { PageHeader } from "@/components/admin/PageHeader";
import { Pagination } from "@/components/admin/Pagination";
import { SortHeader } from "@/components/admin/SortHeader";
import { StatusPill } from "@/components/admin/StatusPill";
import { BUTTON_OUTLINE, CARD, CHIP, CHIP_ACTIVE, CHIP_IDLE, FIELD, FOCUS, LINK, TD, TH } from "@/components/admin/styles";
import { formatDate, formatNumber } from "@/lib/admin/format";
import { activityState, type ActivityState, type LearnerRow } from "@/lib/admin/learners";
import {
  JOINED_FILTERS,
  JOINED_LABEL,
  countStates,
  filterLearners,
  lastActiveText,
  lessonsPercent,
  paginate,
  sortLearners,
  withParams,
  type LearnerParams,
  type LearnerSort,
} from "@/lib/admin/lists";
import { cn } from "@/lib/utils";

const STATE_LABEL: Record<ActivityState, string> = { new: "Not started", active: "Active", quiet: "Quiet 7+ days" };

/** The Learners page, from data: a summary of who is active, filters, a sortable table and paging. */
export function LearnersView({
  rows,
  params,
  query,
  now,
  totalLessons,
  lessonNames,
  basePath = "/admin/learners",
  detailPath = "/admin/learners",
}: {
  rows: LearnerRow[];
  params: LearnerParams;
  /** The raw URL values, so links keep what is not being changed. */
  query: Record<string, string | undefined>;
  now: Date;
  totalLessons: number;
  /** Lesson id to "14. Everyday actions", for the furthest lesson. */
  lessonNames: Record<string, string>;
  basePath?: string;
  detailPath?: string;
}) {
  const counts = countStates(rows, now);
  const filtered = filterLearners(rows, params.filters, now);
  const sorted = sortLearners(filtered, params.sort, params.dir);
  const view = paginate(sorted, params.page);
  const href = (changes: Record<string, string | undefined>) => withParams(basePath, query, { page: undefined, ...changes });

  const segments = [
    { key: "active", count: counts.active, className: "bg-[var(--a-good)]", label: "Active" },
    { key: "quiet", count: counts.quiet, className: "bg-[var(--a-warn)]", label: "Quiet 7+ days" },
    { key: "new", count: counts.new, className: "bg-[var(--a-line)]", label: "Not started" },
  ] as const;

  const sortHref = (sort: LearnerSort, defaultDir: "asc" | "desc") =>
    href({ sort, dir: params.sort === sort ? (params.dir === "asc" ? "desc" : "asc") : defaultDir });
  const sortState = (sort: LearnerSort) => (params.sort === sort ? params.dir : null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learners"
        subtitle={`${formatNumber(rows.length)} accounts. Open a learner for their lesson-by-lesson progress. Only counts and dates are shown: never chat messages, saved words, notes or recordings.`}
      />

      <section aria-label="Who is active" className={cn(CARD, "space-y-3")}>
        <p className="font-semibold">
          {counts.active} active this week, {counts.quiet} {counts.quiet === 1 ? "has" : "have"} gone quiet, {counts.new} never started a lesson.
        </p>
        <div aria-hidden className="flex h-2.5 overflow-hidden rounded-full bg-[var(--a-subtle)]">
          {segments.map((segment) => (
            <div key={segment.key} className={segment.className} style={{ width: `${rows.length > 0 ? (segment.count / rows.length) * 100 : 0}%` }} />
          ))}
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--a-ink-2)]">
          {segments.map((segment) => (
            <li key={segment.key} className="inline-flex items-center gap-2">
              <span aria-hidden className={cn("size-3 rounded-[3px]", segment.className)} />
              {segment.label} {segment.count}
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <form action={basePath} className="flex min-w-0 flex-1 basis-72 gap-2">
          {Object.entries(query)
            .filter(([key, value]) => value !== undefined && !["q", "page"].includes(key))
            .map(([key, value]) => (
              <input key={key} type="hidden" name={key} value={value} />
            ))}
          <label htmlFor="learner-search" className="sr-only">
            Search by name or email
          </label>
          <div className="relative min-w-0 flex-1">
            <input id="learner-search" name="q" type="search" defaultValue={params.filters.q} placeholder="Search by name or email" className={cn(FIELD, "w-full", params.filters.q && "pr-12")} />
            {/* The page is rendered on the server, so clearing is a link back to the list without the search. */}
            {params.filters.q && (
              <Link
                href={href({ q: undefined })}
                aria-label="Clear search"
                className={cn("absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-[var(--a-ink-2)]", FOCUS)}
              >
                <X size={16} aria-hidden />
              </Link>
            )}
          </div>
          <button type="submit" className={cn(BUTTON_OUTLINE, FOCUS)}>
            <Search size={16} aria-hidden />
            <span className="max-sm:sr-only">Search</span>
          </button>
        </form>
        <nav aria-label="Filter learners by status" className="flex flex-wrap gap-2">
          {(["all", "active", "quiet", "new"] as const).map((state) => (
            <Link
              key={state}
              href={href({ state: state === "all" ? undefined : state })}
              aria-current={params.filters.state === state ? "true" : undefined}
              className={cn(CHIP, FOCUS, params.filters.state === state ? CHIP_ACTIVE : CHIP_IDLE)}
            >
              {state === "all" ? "Everyone" : STATE_LABEL[state]}
              <span className="text-[var(--a-ink-2)]">{counts[state]}</span>
            </Link>
          ))}
        </nav>
        <details className="relative">
          <summary className={cn(CHIP, CHIP_IDLE, FOCUS, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
            <span className="text-[var(--a-ink-2)]">Joined</span> {JOINED_LABEL[params.filters.joined]}
            <ChevronDown size={14} aria-hidden />
          </summary>
          <ul className="absolute right-0 z-20 mt-2 w-48 rounded-2xl border border-[var(--a-line)] bg-[var(--a-surface)] p-2 shadow-[0_12px_40px_rgb(0_0_0/0.18)]">
            {JOINED_FILTERS.map((joined) => (
              <li key={joined}>
                <Link
                  href={href({ joined: joined === "any" ? undefined : joined })}
                  aria-current={params.filters.joined === joined ? "true" : undefined}
                  className={cn("flex min-h-11 items-center rounded-xl px-3 text-sm", FOCUS, params.filters.joined === joined ? "bg-[var(--a-subtle)] font-bold" : "hover:bg-[var(--a-subtle)]")}
                >
                  {JOINED_LABEL[joined]}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </div>

      {view.total === 0 ? (
        <p className={cn(CARD, "text-[var(--a-ink-2)]")}>No learners match.</p>
      ) : (
        <div className="overflow-hidden rounded-[24px] border border-[var(--a-line)] bg-[var(--a-surface)] shadow-[var(--a-shadow)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-sm">
              <caption className="sr-only">Learners with their email, activity and progress</caption>
              <thead className="border-b border-[var(--a-line)]">
                <tr>
                  <SortHeader label="Learner" href={sortHref("name", "asc")} direction={sortState("name")} className="min-w-[14rem]" />
                  <th scope="col" className={TH}>Status</th>
                  <SortHeader label="Joined" href={sortHref("joined", "desc")} direction={sortState("joined")} />
                  <SortHeader label="Last active" href={sortHref("last_active", "desc")} direction={sortState("last_active")} />
                  <SortHeader label="Lessons done" href={sortHref("lessons", "desc")} direction={sortState("lessons")} className="w-72" />
                  <SortHeader label="Quiz answers" href={sortHref("quiz", "desc")} direction={sortState("quiz")} align="right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--a-line)]">
                {view.rows.map((row) => {
                  const state = activityState(row, now);
                  const percent = lessonsPercent(row.lessonsCompleted, totalLessons);
                  return (
                    <tr key={row.id}>
                      <th scope="row" className={cn(TD, "text-left font-normal")}>
                        <Link href={`${detailPath}/${row.id}`} className={cn(LINK, "rounded-sm", FOCUS)}>
                          {row.name || "No name yet"}
                        </Link>
                        <span className="block break-words text-[var(--a-ink-2)] [overflow-wrap:anywhere]">{row.email || "No email"}</span>
                      </th>
                      <td className={TD}>
                        <StatusPill tone={state === "active" ? "good" : state === "quiet" ? "warn" : "none"} dot={state !== "new"}>
                          {STATE_LABEL[state]}
                        </StatusPill>
                      </td>
                      <td className={TD}>{formatDate(row.joinedAt)}</td>
                      <td className={TD}>{lastActiveText(row.lastActive, now)}</td>
                      <td className={TD}>
                        <div className="flex items-center gap-3">
                          <Meter percent={percent} tone="teal" className="flex-1" />
                          <span className="w-10 text-right font-bold tabular-nums">{percent}%</span>
                        </div>
                        <p className="mt-1 text-xs text-[var(--a-ink-2)]">
                          {row.lessonsCompleted} of {totalLessons} done
                          {row.lessonsStarted > row.lessonsCompleted ? `, ${row.lessonsStarted - row.lessonsCompleted} open` : ""}
                          {row.furthestLessonId && lessonNames[row.furthestLessonId] ? ` · furthest ${lessonNames[row.furthestLessonId]}` : ""}
                        </p>
                      </td>
                      <td className={cn(TD, "text-right tabular-nums")}>
                        {formatNumber(row.quizAnswers)}
                        {row.quizAccuracy !== null && <span className="text-[var(--a-ink-2)]"> ({row.quizAccuracy}% right)</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            from={view.from}
            to={view.to}
            total={view.total}
            noun="learners"
            page={view.page}
            pages={view.pages}
            hrefFor={(page) => withParams(basePath, query, { page: page === 1 ? undefined : String(page) })}
          />
        </div>
      )}
    </div>
  );
}
