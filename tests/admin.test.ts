import { beforeEach, describe, expect, it, vi } from "vitest";
import { biggestDropOffs, buildDropOff } from "@/lib/admin/drop-off";
import {
  activityState,
  buildLearnerRows,
  furthestLesson,
  inProgressLesson,
  type ProgressRow,
  type StatsRow,
} from "@/lib/admin/learners";
import { summariseSpend, type DailySpendRow } from "@/lib/admin/spend";

const NOW = new Date("2026-10-27T12:00:00Z");
const ORDER = ["a1-00", "a1-01", "a1-02", "a1-03"];

const progress = (overrides: Partial<ProgressRow>): ProgressRow => ({
  user_id: "u1",
  lesson_id: "a1-01",
  status: "started",
  last_step_id: null,
  best_score: null,
  started_at: "2026-10-20T10:00:00Z",
  completed_at: null,
  updated_at: "2026-10-26T10:00:00Z",
  ...overrides,
});

const stats = (overrides: Partial<StatsRow>): StatsRow => ({
  user_id: "u1",
  display_name: "Ana",
  level: "A1",
  created_at: "2026-10-01T10:00:00Z",
  words_saved: 4,
  quiz_answers: 10,
  quiz_correct: 7,
  chat_messages: 2,
  speaking_attempts: 0,
  last_active: "2026-10-26T10:00:00Z",
  ...overrides,
});

describe("furthestLesson and inProgressLesson", () => {
  it("takes the furthest lesson in course order, not the most recent one", () => {
    const rows = [progress({ lesson_id: "a1-03" }), progress({ lesson_id: "a1-01", updated_at: "2026-10-27T10:00:00Z" })];
    expect(furthestLesson(rows, ORDER)).toBe("a1-03");
  });

  it("is null before any lesson is opened", () => {
    expect(furthestLesson([], ORDER)).toBeNull();
    expect(inProgressLesson([])).toBeNull();
  });

  it("finds the unfinished lesson touched last", () => {
    const rows = [
      progress({ lesson_id: "a1-01", status: "completed" }),
      progress({ lesson_id: "a1-02", updated_at: "2026-10-25T10:00:00Z" }),
      progress({ lesson_id: "a1-03", updated_at: "2026-10-26T10:00:00Z" }),
    ];
    expect(inProgressLesson(rows)).toBe("a1-03");
  });
});

describe("buildLearnerRows", () => {
  it("joins the email, counts lessons and works out quiz accuracy", () => {
    const rows = buildLearnerRows(
      [stats({})],
      [progress({ lesson_id: "a1-00", status: "completed" }), progress({ lesson_id: "a1-01" })],
      new Map([["u1", "ana@example.com"]]),
      ORDER,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      email: "ana@example.com",
      name: "Ana",
      lessonsStarted: 2,
      lessonsCompleted: 1,
      furthestLessonId: "a1-01",
      inProgressLessonId: "a1-01",
      quizAccuracy: 70,
    });
  });

  it("copes with a learner who has done nothing and has no email on file", () => {
    const [row] = buildLearnerRows([stats({ quiz_answers: 0, quiz_correct: 0, chat_messages: 0, last_active: null })], [], new Map(), ORDER);
    expect(row.email).toBe("");
    expect(row.quizAccuracy).toBeNull();
    expect(row.lastActive).toBe("2026-10-01T10:00:00Z");
    expect(activityState(row, NOW)).toBe("new");
  });

  it("lists the most recently active learner first", () => {
    const rows = buildLearnerRows(
      [stats({ user_id: "old", last_active: "2026-10-01T10:00:00Z" }), stats({ user_id: "new", last_active: "2026-10-26T10:00:00Z" })],
      [],
      new Map(),
      ORDER,
    );
    expect(rows.map((row) => row.id)).toEqual(["new", "old"]);
  });

  it("does not trust numeric strings from the database", () => {
    const [row] = buildLearnerRows([stats({ words_saved: "6" as unknown as number, quiz_answers: "4" as unknown as number, quiz_correct: "1" as unknown as number })], [], new Map(), ORDER);
    expect(row.wordsSaved).toBe(6);
    expect(row.quizAccuracy).toBe(25);
  });
});

describe("activityState", () => {
  const active = { lessonsStarted: 1, quizAnswers: 0, chatMessages: 0 };
  it("is active within a week and quiet after it", () => {
    expect(activityState({ ...active, lastActive: "2026-10-21T13:00:00Z" }, NOW)).toBe("active");
    expect(activityState({ ...active, lastActive: "2026-10-20T11:00:00Z" }, NOW)).toBe("quiet");
  });
});

describe("buildDropOff", () => {
  it("counts who opened and finished each lesson, in course order, and where the others are", () => {
    const rows = buildDropOff(
      [
        progress({ user_id: "a", lesson_id: "a1-01", status: "completed" }),
        progress({ user_id: "b", lesson_id: "a1-01", last_step_id: "a1-01.quiz" }),
        progress({ user_id: "c", lesson_id: "a1-01", last_step_id: "a1-01.quiz" }),
        progress({ user_id: "d", lesson_id: "a1-01", last_step_id: "a1-01.scene", updated_at: "2026-10-01T10:00:00Z" }),
      ],
      ORDER,
      NOW,
    );
    expect(rows.map((row) => row.lessonId)).toEqual(ORDER);
    const lesson = rows[1];
    expect(lesson).toMatchObject({ started: 4, completed: 1, completionRate: 25, stalled: 1 });
    expect(lesson.stuckAt).toEqual([
      { stepId: "a1-01.quiz", count: 2 },
      { stepId: "a1-01.scene", count: 1 },
    ]);
    expect(rows[0]).toMatchObject({ started: 0, completionRate: null, stuckAt: [] });
  });

  it("puts a learner with no saved step at the start of the lesson", () => {
    const [row] = buildDropOff([progress({ lesson_id: "a1-00", last_step_id: null })], ["a1-00"], NOW);
    expect(row.stuckAt).toEqual([{ stepId: "start", count: 1 }]);
  });

  it("ranks the lessons with the most unfinished starts first and leaves out finished ones", () => {
    const rows = buildDropOff(
      [
        progress({ user_id: "a", lesson_id: "a1-00", status: "completed" }),
        progress({ user_id: "a", lesson_id: "a1-01" }),
        progress({ user_id: "b", lesson_id: "a1-01" }),
        progress({ user_id: "a", lesson_id: "a1-02" }),
      ],
      ORDER,
      NOW,
    );
    expect(biggestDropOffs(rows).map((row) => row.lessonId)).toEqual(["a1-01", "a1-02"]);
  });
});

describe("summariseSpend", () => {
  const day = (d: string, job: string, cost: number, calls = 1): DailySpendRow => ({ day: d, job, calls, input_tokens: 100 * calls, output_tokens: 50 * calls, cost_micros: cost });
  const TODAY = "2026-10-27";

  it("adds up the month and today, ignores last month, and groups by job with the dearest first", () => {
    const summary = summariseSpend(
      [
        day("2026-10-27", "tutor", 2_000_000),
        day("2026-10-10", "quiz", 500_000),
        day("2026-10-12", "tutor", 1_000_000),
        day("2026-09-30", "tutor", 9_000_000),
      ],
      TODAY,
      10,
    );
    expect(summary).toMatchObject({ monthEur: 3.5, dayEur: 2, budgetEur: 10, dailyCapEur: 1, monthPercent: 35 });
    expect(summary.byJob.map((row) => [row.job, row.calls, row.eur])).toEqual([
      ["tutor", 2, 3],
      ["quiz", 1, 0.5],
    ]);
    expect(summary.byJob[0].sharePercent).toBeCloseTo(85.7, 1);
    expect(summary.totals).toMatchObject({ calls: 3, eur: 3.5, inputTokens: 300, outputTokens: 150 });
  });

  it("builds a running total with a point for every day of the month so far", () => {
    const summary = summariseSpend([day("2026-10-02", "tutor", 1_000_000), day("2026-10-05", "quiz", 2_000_000)], "2026-10-06", 10);
    expect(summary.runningByDay.map((point) => point.value)).toEqual([0, 1, 1, 1, 3, 3]);
  });

  it("projects the month from the pace so far", () => {
    const summary = summariseSpend([day("2026-10-10", "tutor", 5_000_000)], "2026-10-10", 10);
    expect(summary.pace).toMatchObject({ spent: 5, projected: 15.5, isWithinBudget: false });
  });

  it("says when part of the month came before recording began, and says nothing in other months", () => {
    expect(summariseSpend([], TODAY, 10).recordedSince).toBe("2026-10-25");
    expect(summariseSpend([], "2026-11-03", 10).recordedSince).toBeNull();
    expect(summariseSpend([], "2026-10-10", 10).recordedSince).toBeNull();
  });

  it("shows zero for an empty month", () => {
    expect(summariseSpend([], TODAY, 10)).toMatchObject({ monthEur: 0, dayEur: 0, monthPercent: 0, byJob: [] });
  });
});

// The admin check is the only thing between a visitor and data read with the secret key, so it is tested on its own.
const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  profile: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: mocks.getUser },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mocks.profile }) }) }),
  }),
}));
vi.mock("react", async (importOriginal) => ({ ...(await importOriginal<typeof import("react")>()), cache: <T,>(fn: T) => fn }));

describe("requireAdmin", () => {
  beforeEach(() => {
    mocks.getUser.mockReset();
    mocks.profile.mockReset();
    mocks.notFound.mockClear();
  });

  it("lets an admin through and returns their id", async () => {
    const { requireAdmin } = await import("@/lib/admin/require-admin");
    mocks.getUser.mockResolvedValue({ data: { user: { id: "admin-1" } } });
    mocks.profile.mockResolvedValue({ data: { is_admin: true } });
    await expect(requireAdmin()).resolves.toBe("admin-1");
  });

  it("shows the not-found page to a learner who is not an admin", async () => {
    const { requireAdmin } = await import("@/lib/admin/require-admin");
    mocks.getUser.mockResolvedValue({ data: { user: { id: "learner-1" } } });
    mocks.profile.mockResolvedValue({ data: { is_admin: false } });
    await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalled();
  });

  it("shows the not-found page to someone who is not signed in, without asking the database", async () => {
    const { requireAdmin } = await import("@/lib/admin/require-admin");
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.profile).not.toHaveBeenCalled();
  });

  it("treats a missing profile row as not an admin", async () => {
    const { requireAdmin } = await import("@/lib/admin/require-admin");
    mocks.getUser.mockResolvedValue({ data: { user: { id: "ghost" } } });
    mocks.profile.mockResolvedValue({ data: null });
    await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
