import { activityState, daysSince, type ActivityState, type LearnerRow } from "@/lib/admin/learners";
import { addDays } from "@/lib/admin/range";

// Filtering, sorting and paging for the admin tables. All of it runs on the server from the URL, so a view can be shared.

export const PER_PAGE = 10;

export type SortDir = "asc" | "desc";

export function parseDir(value: string | undefined, fallback: SortDir): SortDir {
  return value === "asc" || value === "desc" ? value : fallback;
}

export function parsePage(value: string | undefined): number {
  const page = Math.floor(Number(value));
  return Number.isFinite(page) && page >= 1 ? Math.min(page, 10_000) : 1;
}

export function paginate<T>(rows: T[], page: number, perPage = PER_PAGE): { rows: T[]; page: number; pages: number; from: number; to: number; total: number } {
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const current = Math.min(page, pages);
  const start = (current - 1) * perPage;
  const slice = rows.slice(start, start + perPage);
  return { rows: slice, page: current, pages, from: rows.length === 0 ? 0 : start + 1, to: start + slice.length, total: rows.length };
}

// ---- Learners ----------------------------------------------------------------------------------------------------------------

export const LEARNER_SORTS = ["last_active", "joined", "lessons", "quiz", "name"] as const;
export type LearnerSort = (typeof LEARNER_SORTS)[number];

export const JOINED_FILTERS = ["any", "7d", "30d", "month"] as const;
export type JoinedFilter = (typeof JOINED_FILTERS)[number];

export const JOINED_LABEL: Record<JoinedFilter, string> = { any: "Any time", "7d": "Last 7 days", "30d": "Last 30 days", month: "This month" };

export type LearnerFilters = { q: string; state: ActivityState | "all"; joined: JoinedFilter };

export function joinedFrom(filter: JoinedFilter, today: string): string | null {
  if (filter === "7d") return addDays(today, -6);
  if (filter === "30d") return addDays(today, -29);
  if (filter === "month") return `${today.slice(0, 7)}-01`;
  return null;
}

/** Share of the course a learner has finished, as a whole percent. */
export const lessonsPercent = (done: number, total: number) => (total > 0 ? Math.round((done / total) * 100) : 0);

export function filterLearners(rows: LearnerRow[], filters: LearnerFilters, now: Date): LearnerRow[] {
  const query = filters.q.trim().toLowerCase();
  const since = joinedFrom(filters.joined, now.toISOString().slice(0, 10));
  return rows.filter((row) => {
    if (filters.state !== "all" && activityState(row, now) !== filters.state) return false;
    if (since && row.joinedAt.slice(0, 10) < since) return false;
    return !query || `${row.name} ${row.email}`.toLowerCase().includes(query);
  });
}

export function sortLearners(rows: LearnerRow[], sort: LearnerSort, dir: SortDir): LearnerRow[] {
  const key = (row: LearnerRow): number | string => {
    switch (sort) {
      case "joined":
        return row.joinedAt;
      case "lessons":
        return row.lessonsCompleted;
      case "quiz":
        return row.quizAnswers;
      case "name":
        return (row.name || row.email).toLowerCase();
      default:
        return row.lastActive;
    }
  };
  const sign = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const left = key(a);
    const right = key(b);
    const order = typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right));
    return order !== 0 ? order * sign : a.id.localeCompare(b.id);
  });
}

export type StateCounts = Record<ActivityState | "all", number>;

export function countStates(rows: LearnerRow[], now: Date): StateCounts {
  const counts: StateCounts = { all: rows.length, active: 0, quiet: 0, new: 0 };
  for (const row of rows) counts[activityState(row, now)] += 1;
  return counts;
}

/** "Today", "yesterday", "12 days ago". */
export function lastActiveText(iso: string, now: Date): string {
  const days = daysSince(iso, now);
  return days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}

// ---- Lesson drop-off ---------------------------------------------------------------------------------------------------------

export const LESSON_SORTS = ["course", "module", "opened", "finished", "rate", "stalled"] as const;
export type LessonSort = (typeof LESSON_SORTS)[number];

export type Tone = "good" | "warn" | "bad" | "none";

/** The colour class of a finish rate. The number is always shown too, so colour is never the only signal. */
export function rateTone(rate: number | null): Tone {
  if (rate === null) return "none";
  if (rate >= 80) return "good";
  if (rate >= 60) return "warn";
  return "bad";
}

export type LessonListRow = {
  lessonId: string;
  number: string;
  title: string;
  moduleId: string;
  moduleLabel: string;
  /** Position in the course, for sorting. */
  order: number;
  started: number;
  completed: number;
  completionRate: number | null;
  stalled: number;
};

export type LessonFilters = {
  module: string;
  lesson: string;
  minRate: number;
  maxRate: number;
  show: "all" | "top" | "bottom";
  count: number;
};

export function filterLessons<T extends LessonListRow>(rows: T[], filters: LessonFilters): T[] {
  const filtered = rows.filter((row) => {
    if (filters.module !== "all" && row.moduleId !== filters.module) return false;
    if (filters.lesson !== "all" && row.lessonId !== filters.lesson) return false;
    if (row.completionRate === null) return filters.minRate === 0 && filters.maxRate === 100;
    return row.completionRate >= filters.minRate && row.completionRate <= filters.maxRate;
  });
  if (filters.show === "all") return filtered;
  // Top and bottom compare lessons somebody has opened; a lesson nobody opened has no rate to rank.
  const ranked = filtered
    .filter((row) => row.completionRate !== null)
    .sort((a, b) => (filters.show === "top" ? 1 : -1) * ((b.completionRate ?? 0) - (a.completionRate ?? 0)) || a.order - b.order);
  return ranked.slice(0, filters.count);
}

export function sortLessons<T extends LessonListRow>(rows: T[], sort: LessonSort, dir: SortDir): T[] {
  const key = (row: LessonListRow): number => {
    switch (sort) {
      case "module":
        return row.order;
      case "opened":
        return row.started;
      case "finished":
        return row.completed;
      case "rate":
        return row.completionRate ?? -1;
      case "stalled":
        return row.stalled;
      default:
        return row.order;
    }
  };
  const sign = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => (key(a) - key(b)) * sign || a.order - b.order);
}

/** The lesson with the lowest finish rate among those that were opened, for the sentence over the chart. */
export function lowestRate<T extends LessonListRow>(rows: T[]): T | null {
  const opened = rows.filter((row) => row.completionRate !== null && row.started >= 1);
  if (opened.length === 0) return null;
  return opened.reduce((worst, row) => ((row.completionRate ?? 100) < (worst.completionRate ?? 100) ? row : worst));
}

// ---- Reading the URL ---------------------------------------------------------------------------------------------------------

export type LearnerParams = { filters: LearnerFilters; sort: LearnerSort; dir: SortDir; page: number };

/** Anything unknown falls back to the default, so a hand-edited link cannot break the page. */
export function parseLearnerParams(search: Record<string, string | undefined>): LearnerParams {
  const state = (["active", "quiet", "new"] as const).find((value) => value === search.state) ?? "all";
  const joined = JOINED_FILTERS.find((value) => value === search.joined) ?? "any";
  const sort = LEARNER_SORTS.find((value) => value === search.sort) ?? "last_active";
  const fallbackDir: SortDir = sort === "name" ? "asc" : "desc";
  return {
    filters: { q: (search.q ?? "").trim().slice(0, 100), state, joined },
    sort,
    dir: parseDir(search.dir, fallbackDir),
    page: parsePage(search.page),
  };
}

export type LessonParams = { filters: LessonFilters; sort: LessonSort; dir: SortDir };

const clampRate = (value: string | undefined, fallback: number) => {
  const number = Math.round(Number(value));
  return value !== undefined && value !== "" && Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : fallback;
};

export function parseLessonParams(search: Record<string, string | undefined>): LessonParams {
  const show = (["top", "bottom"] as const).find((value) => value === search.show) ?? "all";
  const count = Math.round(Number(search.n));
  const minRate = clampRate(search.min, 0);
  const maxRate = clampRate(search.max, 100);
  const sort = LESSON_SORTS.find((value) => value === search.sort) ?? "course";
  return {
    filters: {
      module: search.module && search.module !== "all" ? search.module.slice(0, 40) : "all",
      lesson: search.lesson && search.lesson !== "all" ? search.lesson.slice(0, 40) : "all",
      minRate: Math.min(minRate, maxRate),
      maxRate: Math.max(minRate, maxRate),
      show,
      count: Number.isFinite(count) && count >= 1 ? Math.min(count, 50) : 5,
    },
    sort,
    dir: parseDir(search.dir, sort === "course" || sort === "module" ? "asc" : "desc"),
  };
}

/** A link for the same page with some query values changed. A value of "" or undefined removes it. */
export function withParams(base: string, current: Record<string, string | undefined>, changes: Record<string, string | undefined>): string {
  const merged = { ...current, ...changes };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) if (value !== undefined && value !== "") query.set(key, value);
  const text = query.toString();
  return text ? `${base}?${text}` : base;
}
