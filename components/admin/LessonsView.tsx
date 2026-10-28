import Link from "next/link";
import { DateRangePicker, type Preset } from "@/components/admin/DateRangePicker";
import { OpenedFinishedBars } from "@/components/admin/charts";
import { Meter } from "@/components/admin/Meter";
import { PageHeader } from "@/components/admin/PageHeader";
import { SortHeader } from "@/components/admin/SortHeader";
import { StatusPill } from "@/components/admin/StatusPill";
import { BUTTON_OUTLINE, BUTTON_PRIMARY, CARD, CHIP, CHIP_ACTIVE, CHIP_IDLE, EYEBROW, FIELD, FOCUS, HEADING, LINK, TD, TH } from "@/components/admin/styles";
import type { LessonDropOffRow } from "@/lib/admin/data";
import { formatNumber } from "@/lib/admin/format";
import { filterLessons, lowestRate, rateTone, sortLessons, withParams, type LessonParams, type LessonSort } from "@/lib/admin/lists";
import { rangeQuery, type DateRange } from "@/lib/admin/range";
import { cn } from "@/lib/utils";

const SELECT = cn(FIELD, "w-full appearance-none pr-8");

/** The Lesson drop-off page, from data: filters, an opened-and-finished chart, and a sortable table of every lesson. */
export function LessonsView({
  rows,
  params,
  query,
  range,
  presets,
  earliest,
  today,
  modules,
  basePath = "/admin/lessons",
}: {
  rows: LessonDropOffRow[];
  params: LessonParams;
  query: Record<string, string | undefined>;
  range: DateRange;
  presets: Preset[];
  earliest: string;
  today: string;
  modules: { id: string; label: string }[];
  basePath?: string;
}) {
  const { filters } = params;
  const filtered = filterLessons(rows, filters);
  const sorted = sortLessons(filtered, params.sort, params.dir);
  const worst = lowestRate(filtered);
  const rangeKeep = Object.fromEntries(new URLSearchParams(rangeQuery(range)));
  const keepForPicker = Object.fromEntries(Object.entries(query).filter(([key, value]) => value !== undefined && !["range", "from", "to"].includes(key))) as Record<string, string>;

  const sortHref = (sort: LessonSort, defaultDir: "asc" | "desc") =>
    withParams(basePath, query, { sort, dir: params.sort === sort ? (params.dir === "asc" ? "desc" : "asc") : defaultDir });
  const sortState = (sort: LessonSort) => (params.sort === sort ? params.dir : null);
  const showHref = (show: "all" | "top" | "bottom") => withParams(basePath, query, { show: show === "all" ? undefined : show });
  const moduleLabel = (id: string) => modules.find((module) => module.id === id)?.label ?? id;

  const bars = filtered.map((row) => ({
    label: `L${row.number}`,
    opened: row.started,
    finished: row.completed,
    tone: rateTone(row.completionRate),
    title: `Lesson ${row.number}: ${row.title}`,
  }));
  const hasData = rows.some((row) => row.started > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lesson drop-off"
        subtitle="How many learners opened and finished each lesson. “Stalled” means they opened it, did not finish it and have been away for 7 days or more."
      >
        <DateRangePicker
          // A new range is a new picker, so the panel closes after a choice.
          key={`${range.key}-${range.from}-${range.to}`}
          label={range.label}
          caption={range.caption}
          currentKey={range.key}
          from={range.from}
          to={range.to}
          presets={presets}
          basePath={basePath}
          keep={keepForPicker}
          minDay={earliest}
          maxDay={today}
        />
      </PageHeader>

      <form action={basePath} className={cn(CARD, "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] lg:items-end")}>
        {Object.entries(rangeKeep).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        {params.sort !== "course" && <input type="hidden" name="sort" value={params.sort} />}
        <label className="space-y-1 text-xs font-semibold text-[var(--a-ink-2)]">
          Level
          <select disabled aria-describedby="level-note" className={cn(SELECT, "opacity-70")} defaultValue="A1">
            <option value="A1">A1</option>
          </select>
          <span id="level-note" className="sr-only">A1 is the only level so far.</span>
        </label>
        <label className="space-y-1 text-xs font-semibold text-[var(--a-ink-2)]">
          Module
          <select name="module" defaultValue={filters.module} className={SELECT}>
            <option value="all">All modules</option>
            {modules.map((module) => (
              <option key={module.id} value={module.id}>
                {module.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs font-semibold text-[var(--a-ink-2)]">
          Lesson
          <select name="lesson" defaultValue={filters.lesson} className={SELECT}>
            <option value="all">All lessons</option>
            {rows.map((row) => (
              <option key={row.lessonId} value={row.lessonId}>
                {row.number}. {row.title}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="space-y-1">
          <legend className="text-xs font-semibold text-[var(--a-ink-2)]">Finish rate, from and to (%)</legend>
          <div className="flex items-center gap-2">
            <input aria-label="Lowest finish rate" type="number" name="min" min={0} max={100} defaultValue={filters.minRate} className={cn(FIELD, "w-full min-w-0")} />
            <span aria-hidden className="text-[var(--a-ink-2)]">to</span>
            <input aria-label="Highest finish rate" type="number" name="max" min={0} max={100} defaultValue={filters.maxRate} className={cn(FIELD, "w-full min-w-0")} />
          </div>
        </fieldset>
        <div className="flex gap-2">
          <button type="submit" className={cn(BUTTON_PRIMARY, FOCUS)}>
            Apply filters
          </button>
          <Link href={withParams(basePath, rangeKeep, {})} className={cn(BUTTON_OUTLINE, FOCUS)}>
            Reset
          </Link>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Which lessons to show" className="flex gap-2">
          {(["all", "top", "bottom"] as const).map((show) => (
            <Link
              key={show}
              href={showHref(show)}
              aria-current={filters.show === show ? "true" : undefined}
              className={cn(CHIP, FOCUS, filters.show === show ? CHIP_ACTIVE : CHIP_IDLE)}
            >
              {show === "all" ? "All lessons" : show === "top" ? `Top ${filters.count}` : `Bottom ${filters.count}`}
            </Link>
          ))}
        </nav>
        <p className="text-sm text-[var(--a-ink-2)]">
          Showing {filtered.length} of {rows.length} lessons · {range.label.toLowerCase()}
        </p>
      </div>

      {!hasData ? (
        <p className={cn(CARD, "text-[var(--a-ink-2)]")}>No learner opened a lesson in this period.</p>
      ) : (
        <section aria-labelledby="opened" className={cn(CARD, "space-y-5")}>
          <div className="space-y-1">
            <h2 id="opened" className={EYEBROW}>
              Opened and finished · {range.label}
            </h2>
            <p className={HEADING}>
              {worst
                ? `Lesson ${worst.number} has the lowest finish rate here: ${worst.completionRate}% (${worst.completed} of ${worst.started}).`
                : "No lesson in this selection has been opened."}
            </p>
          </div>
          <OpenedFinishedBars bars={bars} />
        </section>
      )}

      {sorted.length === 0 ? (
        <p className={cn(CARD, "text-[var(--a-ink-2)]")}>No lessons match these filters.</p>
      ) : (
        <div className="overflow-hidden rounded-[24px] border border-[var(--a-line)] bg-[var(--a-surface)] shadow-[var(--a-shadow)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] text-sm">
              <caption className="sr-only">Lessons with how many learners opened, finished or stalled in each</caption>
              <thead className="border-b border-[var(--a-line)]">
                <tr>
                  <SortHeader label="Lesson" href={sortHref("course", "asc")} direction={sortState("course")} />
                  <SortHeader label="Module" href={sortHref("module", "asc")} direction={sortState("module")} />
                  <SortHeader label="Opened" href={sortHref("opened", "desc")} direction={sortState("opened")} align="right" />
                  <SortHeader label="Finished" href={sortHref("finished", "desc")} direction={sortState("finished")} align="right" />
                  <SortHeader label="Finish rate" href={sortHref("rate", "asc")} direction={sortState("rate")} className="w-64" />
                  <SortHeader label="Stalled" href={sortHref("stalled", "desc")} direction={sortState("stalled")} align="right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--a-line)]">
                {sorted.map((row) => {
                  const tone = rateTone(row.completionRate);
                  return (
                    <tr key={row.lessonId}>
                      <th scope="row" className={cn(TD, "text-left font-semibold")}>
                        {row.number}. {row.title}
                        {row.stuckAtTitled[0] && (
                          <span className="block text-xs font-normal text-[var(--a-ink-2)]">
                            {row.started - row.completed} unfinished · most stop at “{row.stuckAtTitled[0].title}” ({row.stuckAtTitled[0].count})
                          </span>
                        )}
                      </th>
                      <td className={cn(TD, "text-[var(--a-ink-2)]")}>{moduleLabel(row.moduleId).split(" · ")[0]}</td>
                      <td className={cn(TD, "text-right tabular-nums")}>{row.started > 0 ? formatNumber(row.started) : "–"}</td>
                      <td className={cn(TD, "text-right tabular-nums")}>{row.started > 0 ? formatNumber(row.completed) : "–"}</td>
                      <td className={TD}>
                        {row.completionRate === null ? (
                          <span className="text-[var(--a-ink-2)]">–</span>
                        ) : (
                          <div className="flex items-center gap-3">
                            <Meter percent={row.completionRate} tone={tone} className="w-24 shrink-0" />
                            <StatusPill tone={tone}>{row.completionRate}%</StatusPill>
                          </div>
                        )}
                      </td>
                      <td className={cn(TD, "text-right tabular-nums")}>{row.stalled > 0 ? row.stalled : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="text-sm text-[var(--a-ink-2)]">
        <Link href="/admin/learners" className={cn(LINK, FOCUS)}>
          See who is stuck
        </Link>{" "}
        in the learners list.
      </p>
    </div>
  );
}
