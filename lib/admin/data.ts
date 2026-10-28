import "server-only";
import { readMonthlyBudgetEur } from "@/lib/ai/budget";
import { buildDropOff, mostCommonFirstLesson, biggestDropOffs } from "@/lib/admin/drop-off";
import { buildFunnel, type FunnelStage } from "@/lib/admin/funnel";
import { buildLearnerRows, type LearnerRow, type ProgressRow, type StatsRow } from "@/lib/admin/learners";
import type { LessonListRow } from "@/lib/admin/lists";
import { eachDay, type DateRange } from "@/lib/admin/range";
import { summariseSpend, type DailySpendRow, type SpendSummary } from "@/lib/admin/spend";
import { getAllLessonIds, getCourse, getLesson } from "@/lib/content/load";
import { logger } from "@/lib/logger";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchAllRows } from "@/lib/supabase/fetch-all";

// Everything the admin pages read. It uses the secret key, which skips Row Level Security, so every caller must have passed
// requireAdmin() first (the pages, the layout and the server action all do). Nothing here selects chat text, saved words, notes,
// answers or recordings: only counts, dates, progress rows, feedback the learner chose to send, and email addresses.

export const todayUtc = (now = new Date()) => now.toISOString().slice(0, 10);

/** Email addresses by account id. The accounts live in Supabase Auth, which is read a page at a time. */
async function loadEmails(): Promise<Map<string, string>> {
  const admin = createAdminClient();
  const emails = new Map<string, string>();
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) {
      logger.error("admin: reading accounts failed", { code: error.code ?? error.status });
      break;
    }
    for (const user of data.users) if (user.email) emails.set(user.id, user.email);
    if (data.users.length < 1000) break;
  }
  return emails;
}

async function loadProgress(): Promise<ProgressRow[]> {
  const admin = createAdminClient();
  const { data, error } = await fetchAllRows<ProgressRow>((from, to) =>
    admin
      .from("lesson_progress")
      .select("user_id, lesson_id, status, last_step_id, best_score, started_at, completed_at, updated_at")
      .order("user_id")
      .order("lesson_id")
      .range(from, to),
  );
  if (error) throw new Error(`admin: reading lesson progress failed (${error.code ?? "unknown"})`);
  return data;
}

/** The day the first account was made: how far back "all time" goes. */
export async function loadEarliestDay(): Promise<string> {
  const { data } = await createAdminClient().from("profiles").select("created_at").order("created_at", { ascending: true }).limit(1).maybeSingle();
  return data?.created_at ? String(data.created_at).slice(0, 10) : todayUtc();
}

// ---- Learners ----------------------------------------------------------------------------------------------------------------

export async function loadLearners(): Promise<LearnerRow[]> {
  const admin = createAdminClient();
  const [stats, progress, emails] = await Promise.all([admin.rpc("admin_learner_stats"), loadProgress(), loadEmails()]);
  if (stats.error) throw new Error(`admin: learner stats failed (${stats.error.code ?? "unknown"})`);
  return buildLearnerRows((stats.data ?? []) as StatsRow[], progress, emails, getAllLessonIds());
}

/** How many lessons the course has, for "lessons done" as a share of the course. */
export const totalLessons = () => getAllLessonIds().length;

export type LearnerLesson = {
  lessonId: string;
  number: string;
  title: string;
  status: "started" | "completed" | "not started";
  bestScore: number | null;
  startedAt: string | null;
  updatedAt: string | null;
  /** The step an unfinished learner is on. */
  stoppedAt: string | null;
};

/** One learner: their row of numbers, and every lesson in course order with where they are. */
export async function loadLearner(id: string): Promise<{ learner: LearnerRow; lessons: LearnerLesson[] } | null> {
  const learner = (await loadLearners()).find((row) => row.id === id);
  if (!learner) return null;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("lesson_progress")
    .select("user_id, lesson_id, status, last_step_id, best_score, started_at, completed_at, updated_at")
    .eq("user_id", id);
  if (error) throw new Error(`admin: reading a learner's progress failed (${error.code ?? "unknown"})`);
  const mine = new Map((data as ProgressRow[]).map((row) => [row.lesson_id, row]));

  const lessons = getAllLessonIds().flatMap((lessonId): LearnerLesson[] => {
    const lesson = getLesson(lessonId);
    if (!lesson) return [];
    const row = mine.get(lessonId);
    return [
      {
        lessonId,
        number: lesson.number,
        title: lesson.title,
        status: row?.status ?? "not started",
        bestScore: row?.best_score ?? null,
        startedAt: row?.started_at ?? null,
        updatedAt: row?.updated_at ?? null,
        stoppedAt: row && row.status === "started" ? stepTitle(lessonId, row.last_step_id) : null,
      },
    ];
  });
  return { learner, lessons };
}

/** The title of a step, from the lesson file. A learner who has not moved past the start has no step yet. */
export function stepTitle(lessonId: string, stepId: string | null): string {
  if (!stepId) return "The start";
  return getLesson(lessonId)?.steps.find((step) => step.id === stepId)?.title ?? "A step that has since been changed";
}

// ---- Lesson drop-off ---------------------------------------------------------------------------------------------------------

export type LessonDropOffRow = LessonListRow & { stuckAtTitled: { title: string; count: number }[] };

export function moduleOptions(): { id: string; label: string }[] {
  return getCourse().modules.map((module, index) => ({ id: module.id, label: `Module ${index + 1} · ${module.shortTitle}` }));
}

/** Every lesson in course order with how many learners opened and finished it. `range` limits it to lessons opened in that period. */
export async function loadLessonRows(range: Pick<DateRange, "from" | "to"> | null, now = new Date()): Promise<LessonDropOffRow[]> {
  const all = await loadProgress();
  const progress = range ? all.filter((row) => row.started_at.slice(0, 10) >= range.from && row.started_at.slice(0, 10) <= range.to) : all;
  const order = getAllLessonIds();
  const rows = buildDropOff(progress, order, now);
  const modules = getCourse().modules;

  return rows.flatMap((row, index): LessonDropOffRow[] => {
    const lesson = getLesson(row.lessonId);
    if (!lesson) return [];
    const moduleIndex = modules.findIndex((entry) => entry.lessonIds.includes(row.lessonId));
    const courseModule = modules[moduleIndex];
    return [
      {
        lessonId: row.lessonId,
        number: lesson.number,
        title: lesson.title,
        moduleId: courseModule?.id ?? "",
        moduleLabel: courseModule ? `Module ${moduleIndex + 1}` : "",
        order: index,
        started: row.started,
        completed: row.completed,
        completionRate: row.completionRate,
        stalled: row.stalled,
        stuckAtTitled: row.stuckAt.map(({ stepId, count }) => ({ title: stepTitle(row.lessonId, stepId === "start" ? null : stepId), count })),
      },
    ];
  });
}

// ---- Overview ----------------------------------------------------------------------------------------------------------------

export type RangeTotals = {
  learners: number;
  newLearners: number;
  activeLearners: number;
  lessonsCompleted: number;
  quizAnswers: number;
  chatMessages: number;
  speakingAttempts: number;
  translations: number;
};

export type DailyRow = {
  day: string;
  newLearners: number;
  activeLearners: number;
  lessonsCompleted: number;
  quizAnswers: number;
  chatMessages: number;
  speakingAttempts: number;
};

const n = (value: unknown) => Number(value ?? 0);

async function loadRangeTotals(from: string, to: string): Promise<RangeTotals> {
  const { data, error } = await createAdminClient().rpc("admin_range_totals", { from_day: from, to_day: to });
  if (error) throw new Error(`admin: range totals failed (${error.code ?? "unknown"})`);
  const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
  return {
    learners: n(row?.learners),
    newLearners: n(row?.new_learners),
    activeLearners: n(row?.active_learners),
    lessonsCompleted: n(row?.lessons_completed),
    quizAnswers: n(row?.quiz_answers),
    chatMessages: n(row?.chat_messages),
    speakingAttempts: n(row?.speaking_attempts),
    translations: n(row?.translations),
  };
}

async function loadDaily(from: string, to: string): Promise<DailyRow[]> {
  const { data, error } = await createAdminClient().rpc("admin_daily_series", { from_day: from, to_day: to });
  if (error) throw new Error(`admin: daily series failed (${error.code ?? "unknown"})`);
  const byDay = new Map((data as Record<string, unknown>[]).map((row) => [String(row.day), row]));
  // A day the database did not return is a quiet day, so the chart has no gaps.
  return eachDay(from, to).map((day) => {
    const row = byDay.get(day);
    return {
      day,
      newLearners: n(row?.new_learners),
      activeLearners: n(row?.active_learners),
      lessonsCompleted: n(row?.lessons_completed),
      quizAnswers: n(row?.quiz_answers),
      chatMessages: n(row?.chat_messages),
      speakingAttempts: n(row?.speaking_attempts),
    };
  });
}

export async function loadSpend(today: string): Promise<SpendSummary> {
  const monthStart = `${today.slice(0, 7)}-01`;
  const { data, error } = await createAdminClient().rpc("admin_claude_daily", { from_day: monthStart, to_day: today });
  if (error) throw new Error(`admin: reading Claude spend failed (${error.code ?? "unknown"})`);
  const rows = (data as Record<string, unknown>[]).map(
    (row): DailySpendRow => ({
      day: String(row.day),
      job: String(row.job),
      calls: n(row.calls),
      input_tokens: n(row.input_tokens),
      output_tokens: n(row.output_tokens),
      cost_micros: n(row.cost_micros),
    }),
  );
  return summariseSpend(rows, today, readMonthlyBudgetEur());
}

export type OverviewData = {
  totals: RangeTotals;
  previous: RangeTotals | null;
  daily: DailyRow[];
  funnel: FunnelStage[];
  spend: SpendSummary;
  stuck: LessonDropOffRow[];
  /** "Most learners start with Lesson 0", when there is a clear answer. */
  firstLesson: { number: string; title: string } | null;
};

export async function loadOverviewData(range: DateRange, today: string): Promise<OverviewData> {
  const admin = createAdminClient();
  const [totals, previous, daily, spend, progress, signedUp, finishedSetup, lessonRows] = await Promise.all([
    loadRangeTotals(range.from, range.to),
    range.previous ? loadRangeTotals(range.previous.from, range.previous.to) : Promise.resolve(null),
    loadDaily(range.from, range.to),
    loadSpend(today),
    loadProgress(),
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("profiles").select("id", { count: "exact", head: true }).not("display_name", "is", null),
    loadLessonRows(null),
  ]);

  const modules = getCourse().modules;
  const funnel = buildFunnel({
    signedUp: signedUp.count ?? 0,
    finishedSetup: finishedSetup.count ?? 0,
    progress,
    moduleOneLessons: modules[0]?.lessonIds ?? [],
  });
  const firstId = mostCommonFirstLesson(progress);
  const first = firstId ? getLesson(firstId) : null;

  return {
    totals,
    previous,
    daily,
    funnel,
    spend,
    stuck: biggestDropOffs(lessonRows),
    firstLesson: first ? { number: first.number, title: first.title } : null,
  };
}

// ---- Feedback ----------------------------------------------------------------------------------------------------------------

export type FeedbackStatus = "new" | "seen" | "done";

export type FeedbackItem = {
  id: string;
  number: number;
  kind: "bug" | "idea" | "other";
  message: string;
  page: string;
  appVersion: string;
  browser: string;
  viewport: string;
  theme: string;
  status: FeedbackStatus;
  createdAt: string;
  learnerId: string;
  email: string;
};

export async function loadFeedback(status: FeedbackStatus | "all"): Promise<FeedbackItem[]> {
  const admin = createAdminClient();
  let query = admin
    .from("feedback")
    .select("id, number, user_id, kind, message, page, app_version, browser, viewport, theme, status, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (status !== "all") query = query.eq("status", status);
  const [{ data, error }, emails] = await Promise.all([query, loadEmails()]);
  if (error) throw new Error(`admin: reading feedback failed (${error.code ?? "unknown"})`);
  return (data ?? []).map((row) => ({
    id: row.id as string,
    number: Number(row.number),
    kind: row.kind as FeedbackItem["kind"],
    message: row.message as string,
    page: row.page as string,
    appVersion: row.app_version as string,
    browser: row.browser as string,
    viewport: row.viewport as string,
    theme: row.theme as string,
    status: row.status as FeedbackStatus,
    createdAt: row.created_at as string,
    learnerId: row.user_id as string,
    email: emails.get(row.user_id as string) ?? "",
  }));
}

/** How many pieces of feedback have each status, for the filter chips and the sidebar badge. */
export async function loadFeedbackCounts(): Promise<Record<FeedbackStatus | "all", number>> {
  const admin = createAdminClient();
  const count = async (status?: FeedbackStatus) => {
    let query = admin.from("feedback").select("id", { count: "exact", head: true });
    if (status) query = query.eq("status", status);
    return (await query).count ?? 0;
  };
  const [all, fresh, seen, done] = await Promise.all([count(), count("new"), count("seen"), count("done")]);
  return { all, new: fresh, seen, done };
}

export async function updateFeedbackStatus(id: string, status: FeedbackStatus): Promise<boolean> {
  const { error } = await createAdminClient().from("feedback").update({ status }).eq("id", id);
  if (error) {
    logger.error("admin: changing a feedback status failed", { code: error.code });
    return false;
  }
  // Only what was done, never the message or who wrote it.
  logger.info("admin: feedback status changed", { status });
  return true;
}
