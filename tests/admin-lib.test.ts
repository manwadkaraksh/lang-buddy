import { describe, expect, it } from "vitest";
import { buildFunnel, funnelSentence } from "@/lib/admin/funnel";
import { feedbackSentence, splitFeedback } from "@/lib/admin/feedback-text";
import type { LearnerRow, ProgressRow } from "@/lib/admin/learners";
import {
  countStates,
  filterLearners,
  filterLessons,
  lowestRate,
  paginate,
  parseLearnerParams,
  parseLessonParams,
  rateTone,
  sortLearners,
  sortLessons,
  withParams,
  type LessonListRow,
} from "@/lib/admin/lists";
import { addDays, eachDay, formatCaption, rangePresets, resolveRange } from "@/lib/admin/range";
import { busiestDaySentence, changePercent, cumulative, seriesStats, spendPace } from "@/lib/admin/series";
import { mostCommonFirstLesson } from "@/lib/admin/drop-off";

const NOW = new Date("2026-10-27T12:00:00Z");
const TODAY = "2026-10-27";
const EARLIEST = "2026-09-28";

describe("resolveRange", () => {
  it("covers the presets in UTC days, both ends included", () => {
    expect(resolveRange({ range: "today" }, TODAY, EARLIEST)).toMatchObject({ from: TODAY, to: TODAY, days: 1 });
    expect(resolveRange({ range: "7d" }, TODAY, EARLIEST)).toMatchObject({ from: "2026-10-21", to: TODAY, days: 7, caption: "21-27 Oct 2026" });
    expect(resolveRange({ range: "month" }, TODAY, EARLIEST)).toMatchObject({ from: "2026-10-01", days: 27, caption: "1-27 Oct 2026" });
    expect(resolveRange({ range: "all" }, TODAY, EARLIEST)).toMatchObject({ from: EARLIEST, caption: "28 Sep - 27 Oct 2026" });
  });

  it("defaults to the fallback for anything unknown or hand-edited", () => {
    expect(resolveRange({ range: "forever" }, TODAY, EARLIEST, "7d").key).toBe("7d");
    expect(resolveRange({}, TODAY, EARLIEST).key).toBe("month");
    expect(resolveRange({ range: "custom", from: "nonsense", to: "2026-10-01" }, TODAY, EARLIEST).key).toBe("month");
  });

  it("accepts a custom range and keeps it inside the past", () => {
    expect(resolveRange({ range: "custom", from: "2026-10-05", to: "2026-10-12" }, TODAY, EARLIEST)).toMatchObject({ key: "custom", from: "2026-10-05", to: "2026-10-12", days: 8 });
    expect(resolveRange({ range: "custom", from: "2026-10-05", to: "2027-01-01" }, TODAY, EARLIEST).to).toBe(TODAY);
    expect(resolveRange({ range: "custom", from: "2026-10-20", to: "2026-10-01" }, TODAY, EARLIEST).to).toBe("2026-10-20");
  });

  it("compares with the window just before, and with nothing when the app did not exist then", () => {
    expect(resolveRange({ range: "7d" }, TODAY, EARLIEST).previous).toEqual({ from: "2026-10-14", to: "2026-10-20" });
    expect(resolveRange({ range: "month" }, TODAY, "2026-08-01").previous).toEqual({ from: "2026-09-04", to: "2026-09-30" });
    // A window that only partly existed is not a fair comparison.
    expect(resolveRange({ range: "month" }, TODAY, EARLIEST).previous).toBeNull();
    expect(resolveRange({ range: "month" }, TODAY, "2026-10-01").previous).toBeNull();
    expect(resolveRange({ range: "all" }, TODAY, EARLIEST).previous).toBeNull();
  });

  it("lists the presets with the dates each covers", () => {
    const presets = rangePresets(TODAY, EARLIEST);
    expect(presets.map((preset) => preset.key)).toEqual(["today", "7d", "14d", "30d", "month", "all"]);
    expect(presets.find((preset) => preset.key === "all")?.caption).toBe("Since 28 Sep");
  });

  it("writes captions and counts days", () => {
    expect(formatCaption("2026-10-27", "2026-10-27")).toBe("27 Oct 2026");
    expect(formatCaption("2025-12-30", "2026-01-02")).toBe("30 Dec 2025 - 2 Jan 2026");
    expect(eachDay("2026-10-30", "2026-11-02")).toEqual(["2026-10-30", "2026-10-31", "2026-11-01", "2026-11-02"]);
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("series statistics", () => {
  const points = [
    { day: "2026-10-24", value: 4 },
    { day: "2026-10-25", value: 9 },
    { day: "2026-10-26", value: 2 },
    { day: TODAY, value: 1 },
  ];

  it("leaves today out of the best and worst day, because it is not over", () => {
    const stats = seriesStats(points, TODAY);
    expect(stats.total).toBe(16);
    expect(stats.high).toEqual({ day: "2026-10-25", value: 9 });
    expect(stats.low).toEqual({ day: "2026-10-26", value: 2 });
    expect(stats.average).toBe(5);
  });

  it("falls back to every day when the range is only today", () => {
    expect(seriesStats([{ day: TODAY, value: 3 }], TODAY).high?.value).toBe(3);
    expect(seriesStats([], TODAY)).toMatchObject({ total: 0, high: null, low: null, average: 0 });
  });

  it("writes the busiest-day sentence", () => {
    expect(busiestDaySentence(points, TODAY)).toBe("About 5 learners a day. The busiest day was Sun 25 Oct.");
    expect(busiestDaySentence([{ day: "2026-10-25", value: 0 }], TODAY)).toBe("No learner was active in this period.");
  });

  it("gives a change only when there is something to compare with", () => {
    expect(changePercent(150, 100)).toBe(50);
    expect(changePercent(50, 100)).toBe(-50);
    expect(changePercent(5, null)).toBeNull();
    expect(changePercent(5, 0)).toBeNull();
  });

  it("projects spend and builds a running total", () => {
    expect(spendPace(4.62, "2026-10-27", 10)).toMatchObject({ projected: 5.3, isWithinBudget: true });
    expect(cumulative([{ day: "a", value: 1.1 }, { day: "b", value: 0.25 }]).map((point) => point.value)).toEqual([1.1, 1.35]);
  });
});

const progress = (user: string, lesson: string, status: "started" | "completed", startedAt = "2026-10-10T10:00:00Z"): ProgressRow => ({
  user_id: user,
  lesson_id: lesson,
  status,
  last_step_id: null,
  best_score: null,
  started_at: startedAt,
  completed_at: status === "completed" ? startedAt : null,
  updated_at: startedAt,
});

describe("buildFunnel", () => {
  const rows = [
    progress("a", "l0", "completed"),
    progress("a", "l1", "completed"),
    progress("b", "l0", "completed"),
    progress("c", "l0", "started"),
  ];

  it("counts each stage and finds the biggest drop", () => {
    const stages = buildFunnel({ signedUp: 10, finishedSetup: 8, progress: rows, moduleOneLessons: ["l0", "l1"] });
    expect(stages.map((stage) => stage.count)).toEqual([10, 8, 3, 2, 1]);
    expect(stages.map((stage) => stage.percent)).toEqual([100, 80, 30, 20, 10]);
    expect(stages[2]).toMatchObject({ fewerThanBefore: 5, isBiggestDrop: true });
    expect(stages[0].fewerThanBefore).toBeNull();
  });

  it("says nothing is wrong when nobody has dropped", () => {
    const stages = buildFunnel({ signedUp: 0, finishedSetup: 0, progress: [], moduleOneLessons: [] });
    expect(stages.every((stage) => !stage.isBiggestDrop)).toBe(true);
    expect(funnelSentence(stages)).toBe("Nobody has signed up yet.");
  });

  it("writes the sentence from how far learners get", () => {
    const most = buildFunnel({ signedUp: 4, finishedSetup: 4, progress: [progress("a", "l0", "completed"), progress("b", "l0", "completed"), progress("c", "l0", "completed")], moduleOneLessons: ["l0", "l1"] });
    expect(funnelSentence(most)).toBe("Most learners finish a lesson. Few have reached the end of Module 1.");
  });

  it("finds the lesson most learners open first", () => {
    expect(
      mostCommonFirstLesson([
        progress("a", "l1", "started", "2026-10-02T10:00:00Z"),
        progress("a", "l0", "started", "2026-10-01T10:00:00Z"),
        progress("b", "l0", "started", "2026-10-03T10:00:00Z"),
        progress("c", "l1", "started", "2026-10-04T10:00:00Z"),
      ]),
    ).toBe("l0");
    expect(mostCommonFirstLesson([])).toBeNull();
  });
});

const learner = (overrides: Partial<LearnerRow>): LearnerRow => ({
  id: "u1",
  email: "ana@example.com",
  name: "Ana",
  level: "A1",
  joinedAt: "2026-10-02T10:00:00Z",
  lastActive: "2026-10-27T08:00:00Z",
  lessonsStarted: 3,
  lessonsCompleted: 2,
  furthestLessonId: "a1-02",
  inProgressLessonId: null,
  wordsSaved: 5,
  quizAnswers: 10,
  quizAccuracy: 70,
  chatMessages: 1,
  speakingAttempts: 0,
  ...overrides,
});

describe("learner lists", () => {
  const rows = [
    learner({ id: "a", name: "Ana", email: "ana@example.com" }),
    learner({ id: "b", name: "Bo", email: "bo@example.com", lastActive: "2026-10-01T08:00:00Z", joinedAt: "2026-09-29T08:00:00Z", lessonsCompleted: 9 }),
    learner({ id: "c", name: "", email: "cy@example.com", lessonsStarted: 0, lessonsCompleted: 0, quizAnswers: 0, chatMessages: 0 }),
  ];

  it("counts who is active, quiet and not started", () => {
    expect(countStates(rows, NOW)).toEqual({ all: 3, active: 1, quiet: 1, new: 1 });
  });

  it("filters by status, search and when they joined", () => {
    const none = { q: "", state: "all", joined: "any" } as const;
    expect(filterLearners(rows, { ...none, state: "quiet" }, NOW).map((row) => row.id)).toEqual(["b"]);
    expect(filterLearners(rows, { ...none, q: "CY@" }, NOW).map((row) => row.id)).toEqual(["c"]);
    expect(filterLearners(rows, { ...none, joined: "30d" }, NOW).map((row) => row.id)).toEqual(["a", "b", "c"]);
    expect(filterLearners(rows, { ...none, joined: "7d" }, NOW)).toEqual([]);
  });

  it("sorts either way and breaks ties by id", () => {
    expect(sortLearners(rows, "lessons", "desc").map((row) => row.id)).toEqual(["b", "a", "c"]);
    expect(sortLearners(rows, "last_active", "asc").map((row) => row.id)).toEqual(["b", "a", "c"]);
    // A learner with no name is sorted by email.
    expect(sortLearners(rows, "name", "asc").map((row) => row.id)).toEqual(["a", "b", "c"]);
  });

  it("pages ten at a time and clamps a page that is too high", () => {
    const many = Array.from({ length: 23 }, (_, index) => index);
    expect(paginate(many, 1)).toMatchObject({ from: 1, to: 10, total: 23, pages: 3 });
    expect(paginate(many, 3)).toMatchObject({ from: 21, to: 23, page: 3 });
    expect(paginate(many, 99).page).toBe(3);
    expect(paginate([], 1)).toMatchObject({ from: 0, to: 0, pages: 1 });
  });

  it("reads the URL safely", () => {
    expect(parseLearnerParams({ state: "quiet", sort: "name", page: "2", q: "  ana " })).toEqual({
      filters: { q: "ana", state: "quiet", joined: "any" },
      sort: "name",
      dir: "asc",
      page: 2,
    });
    expect(parseLearnerParams({ state: "x", sort: "x", dir: "x", page: "-4", joined: "x" })).toEqual({
      filters: { q: "", state: "all", joined: "any" },
      sort: "last_active",
      dir: "desc",
      page: 1,
    });
  });

  it("builds links that keep what is not being changed", () => {
    expect(withParams("/admin/learners", { q: "ana", page: "2" }, { page: undefined, state: "quiet" })).toBe("/admin/learners?q=ana&state=quiet");
    expect(withParams("/admin/learners", {}, {})).toBe("/admin/learners");
  });
});

describe("lesson lists", () => {
  const lesson = (n: number, started: number, completed: number, module = "m1"): LessonListRow => ({
    lessonId: `l${n}`,
    number: String(n),
    title: `Lesson ${n}`,
    moduleId: module,
    moduleLabel: "Module",
    order: n,
    started,
    completed,
    completionRate: started > 0 ? Math.round((completed / started) * 100) : null,
    stalled: started - completed,
  });
  const rows = [lesson(0, 10, 9), lesson(1, 12, 5), lesson(2, 0, 0), lesson(3, 4, 3, "m2")];
  const all = { module: "all", lesson: "all", minRate: 0, maxRate: 100, show: "all", count: 5 } as const;

  it("colours a finish rate and always keeps the number", () => {
    expect(rateTone(90)).toBe("good");
    expect(rateTone(80)).toBe("good");
    expect(rateTone(79)).toBe("warn");
    expect(rateTone(59)).toBe("bad");
    expect(rateTone(null)).toBe("none");
  });

  it("filters by module, lesson and finish rate", () => {
    expect(filterLessons(rows, { ...all, module: "m2" }).map((row) => row.lessonId)).toEqual(["l3"]);
    expect(filterLessons(rows, { ...all, minRate: 80 }).map((row) => row.lessonId)).toEqual(["l0"]);
    expect(filterLessons(rows, all)).toHaveLength(4);
    expect(filterLessons(rows, { ...all, minRate: 10 }).map((row) => row.lessonId)).not.toContain("l2");
  });

  it("shows the top or bottom lessons among those that were opened", () => {
    expect(filterLessons(rows, { ...all, show: "bottom", count: 2 }).map((row) => row.lessonId)).toEqual(["l1", "l3"]);
    expect(filterLessons(rows, { ...all, show: "top", count: 1 }).map((row) => row.lessonId)).toEqual(["l0"]);
  });

  it("sorts and finds the lowest rate", () => {
    expect(sortLessons(rows, "rate", "asc").map((row) => row.lessonId)).toEqual(["l2", "l1", "l3", "l0"]);
    expect(sortLessons(rows, "opened", "desc")[0].lessonId).toBe("l1");
    expect(lowestRate(rows)?.lessonId).toBe("l1");
    expect(lowestRate([lesson(2, 0, 0)])).toBeNull();
  });

  it("reads the URL safely", () => {
    expect(parseLessonParams({ min: "90", max: "10", show: "top", n: "7", sort: "rate" })).toMatchObject({
      filters: { minRate: 10, maxRate: 90, show: "top", count: 7 },
      sort: "rate",
      dir: "desc",
    });
    expect(parseLessonParams({ min: "abc", n: "0", show: "x" }).filters).toMatchObject({ minRate: 0, maxRate: 100, show: "all", count: 5 });
  });
});

describe("feedback text", () => {
  it("takes a short first line as the title and the rest as the body", () => {
    expect(splitFeedback("Practice would not start\nI pressed Quiz me and nothing happened.")).toEqual({
      title: "Practice would not start",
      body: "I pressed Quiz me and nothing happened.",
    });
  });

  it("takes the first sentence of a long one-line message as the title", () => {
    const text = "The map in Lesson 1 covers the Continue button. On my small phone I had to turn it sideways to carry on.";
    expect(splitFeedback(text)).toEqual({
      title: "The map in Lesson 1 covers the Continue button.",
      body: "On my small phone I had to turn it sideways to carry on.",
    });
  });

  it("keeps a short message whole, and shortens a very long unbroken one with an ellipsis", () => {
    expect(splitFeedback("Thanks, I love it")).toEqual({ title: "Thanks, I love it", body: "" });
    const long = "word ".repeat(40).trim();
    const { title, body } = splitFeedback(long);
    expect(title.endsWith("…")).toBe(true);
    expect(title.length).toBeLessThanOrEqual(92);
    expect(body).toBe(long);
  });

  it("summarises this week's new messages by kind", () => {
    const item = (kind: "bug" | "idea" | "other", status: "new" | "seen" | "done", day: string) => ({ kind, status, createdAt: `${day}T10:00:00Z` });
    expect(feedbackSentence([item("bug", "new", "2026-10-26"), item("bug", "new", "2026-10-25"), item("idea", "new", "2026-10-27"), item("other", "new", "2026-10-27")], NOW)).toBe(
      "4 new messages this week: 2 bugs to look at, 1 idea and 1 other message.",
    );
    expect(feedbackSentence([item("bug", "new", "2026-09-01"), item("idea", "done", "2026-10-26")], NOW)).toBe("No new messages this week.");
    expect(feedbackSentence([item("idea", "new", "2026-10-26")], NOW)).toBe("1 new message this week: 1 idea.");
  });
});
