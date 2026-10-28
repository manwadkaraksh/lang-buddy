import type { DailyRow, FeedbackItem, LessonDropOffRow, OverviewData } from "@/lib/admin/data";
import { buildFunnel } from "@/lib/admin/funnel";
import type { LearnerRow, ProgressRow } from "@/lib/admin/learners";
import { eachDay } from "@/lib/admin/range";
import { summariseSpend, type DailySpendRow } from "@/lib/admin/spend";

// Sample data for the dev preview of the admin pages (app/dev/admin). It makes the pages checkable in a browser without a database or
// an admin account. Nothing here is real, and the preview route returns "not found" in production.

export const FIXTURE_TODAY = "2026-10-27";
export const FIXTURE_EARLIEST = "2026-09-28";
export const FIXTURE_NOW = new Date(`${FIXTURE_TODAY}T12:00:00Z`);

/** A repeatable pseudo-random number between 0 and 1, so the preview looks the same every time. */
const random = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

export function fixtureOverview(from: string, to: string): OverviewData {
  const days = eachDay(from, to);
  const daily: DailyRow[] = days.map((day, index) => ({
    day,
    newLearners: Math.floor(random(index + 1) * 3),
    activeLearners: 3 + Math.floor(random(index + 40) * 8),
    lessonsCompleted: 2 + Math.floor(random(index + 80) * 8),
    quizAnswers: 80 + Math.floor(random(index + 120) * 150),
    chatMessages: 30 + Math.floor(random(index + 160) * 35),
    speakingAttempts: 1 + Math.floor(random(index + 200) * 10),
  }));
  const sum = (pick: (row: DailyRow) => number) => daily.reduce((total, row) => total + pick(row), 0);

  const progress: ProgressRow[] = [];
  const addProgress = (user: string, lesson: string, status: "started" | "completed") =>
    progress.push({ user_id: user, lesson_id: lesson, status, last_step_id: null, best_score: null, started_at: "2026-10-05T10:00:00Z", completed_at: null, updated_at: "2026-10-20T10:00:00Z" });
  for (let user = 0; user < 31; user += 1) addProgress(`u${user}`, "a1-00", user < 24 ? "completed" : "started");
  for (let user = 0; user < 27; user += 1) addProgress(`u${user}`, "a1-01", "completed");
  for (let user = 0; user < 12; user += 1) for (const lesson of ["a1-02", "a1-03", "a1-04", "a1-05", "a1-06", "a1-07", "a1-08"]) addProgress(`u${user}`, lesson, "completed");

  const spendRows: DailySpendRow[] = eachDay("2026-10-01", FIXTURE_TODAY).flatMap((day, index) =>
    [
      ["tutor", 120_000],
      ["note-quiz", 60_000],
      ["quiz", 45_000],
      ["dictionary", 26_000],
      ["lookup", 18_000],
      ["translate", 13_000],
      ["topic-tag", 4_500],
    ].map(([job, cost]) => ({
      day,
      job: String(job),
      calls: 12 + Math.floor(random(index + String(job).length) * 20),
      input_tokens: Math.round(Number(cost) * (3 + random(index) * 2)),
      output_tokens: Math.round(Number(cost) * (0.5 + random(index + 3))),
      cost_micros: Math.round(Number(cost) * (0.6 + random(index + String(job).length * 7) * 0.8)),
    })),
  );

  return {
    totals: {
      learners: 38,
      newLearners: sum((row) => row.newLearners),
      activeLearners: 31,
      lessonsCompleted: 115,
      quizAnswers: sum((row) => row.quizAnswers),
      chatMessages: sum((row) => row.chatMessages),
      speakingAttempts: sum((row) => row.speakingAttempts),
      translations: 96,
    },
    previous: null,
    daily,
    funnel: buildFunnel({ signedUp: 38, finishedSetup: 33, progress, moduleOneLessons: ["a1-00", "a1-01", "a1-02", "a1-03", "a1-04", "a1-05", "a1-06", "a1-07", "a1-08"] }),
    spend: summariseSpend(spendRows, FIXTURE_TODAY, 10),
    stuck: fixtureLessons().filter((row) => row.started > row.completed).sort((a, b) => b.started - b.completed - (a.started - a.completed)).slice(0, 5),
    firstLesson: { number: "0", title: "How German sounds" },
  };
}

const LESSONS: [string, string, string, number, number, number, string[]][] = [
  ["0", "How German sounds", "a1-m1", 31, 24, 2, ["Quiz"]],
  ["1", "Hello, Moin, Servus", "a1-m1", 29, 24, 1, ["Meet the cast"]],
  ["2", "Survival phrases", "a1-m1", 24, 21, 0, ["Quiz"]],
  ["3", "Your phone number", "a1-m1", 21, 20, 0, []],
  ["4", "How much is it?", "a1-m1", 20, 18, 0, []],
  ["5", "Spell your name", "a1-m1", 18, 17, 0, []],
  ["6", "Who you are", "a1-m1", 17, 15, 0, []],
  ["7", "Ask the other person", "a1-m1", 15, 13, 1, []],
  ["8", "Na, alles gut?", "a1-m1", 13, 12, 0, []],
  ["9", "The verb comes second", "a1-m2", 12, 5, 4, ["Think it through", "Quiz"]],
  ["10", "Yes/no and W-questions", "a1-m2", 5, 4, 1, []],
  ["11", "I, you, we", "a1-m2", 4, 3, 0, []],
  ["12", "Be and have", "a1-m2", 2, 2, 0, []],
  ["13", "Verb stem and ending", "a1-m2", 0, 0, 0, []],
];

export function fixtureLessons(): LessonDropOffRow[] {
  return LESSONS.map(([number, title, moduleId, started, completed, stalled, stuck], order) => ({
    lessonId: `a1-${number.padStart(2, "0")}`,
    number,
    title,
    moduleId,
    moduleLabel: moduleId === "a1-m1" ? "Module 1" : "Module 2",
    order,
    started,
    completed,
    completionRate: started > 0 ? Math.round((completed / started) * 100) : null,
    stalled,
    stuckAtTitled: stuck.map((step, index) => ({ title: step, count: Math.max(1, started - completed - index) })),
  }));
}

export const FIXTURE_MODULES = [
  { id: "a1-m1", label: "Module 1 · Greetings" },
  { id: "a1-m2", label: "Module 2 · Core Verbs" },
];

const NAMES: [string, string, number, number, number, number, string, string][] = [
  ["Akshata Rao", "akshata.rao@example.com", 21, 289, 64, 0, "2026-10-02", "2026-10-27"],
  ["Chloé Martin", "chloe.martin@example.com", 13, 165, 79, 0, "2026-10-04", "2026-10-27"],
  ["Isabel García", "isabel.garcia@example.com", 2, 22, 86, 0, "2026-10-23", "2026-10-27"],
  ["James Carter", "j.carter@example.com", 10, 140, 72, 0, "2026-10-07", "2026-10-27"],
  ["", "r.kowalczyk.learning.german.2026@example.com", 0, 0, 0, 0, "2026-10-27", "2026-10-27"],
  ["Priya Nair", "priya.nair@example.com", 11, 175, 81, 0, "2026-10-09", "2026-10-27"],
  ["Sofia Lindqvist", "sofia.l@example.com", 7, 64, 69, 0, "2026-10-14", "2026-10-27"],
  ["Jack Wright", "jack.wright@example.com", 0, 0, 0, 1, "2026-10-26", "2026-10-26"],
  ["Marco Bianchi", "marco.bianchi@example.com", 9, 212, 74, 0, "2026-10-02", "2026-10-26"],
  ["Mei Chen", "mei.chen@example.com", 3, 18, 89, 0, "2026-10-20", "2026-10-26"],
  ["Tom O'Brien", "tom.obrien@example.com", 5, 90, 70, 0, "2026-10-01", "2026-10-12"],
  ["Dayo Okafor", "d.okafor@example.com", 4, 51, 66, 0, "2026-10-03", "2026-10-09"],
];

export function fixtureLearners(): LearnerRow[] {
  return NAMES.map(([name, email, done, answers, accuracy, , joined, last], index) => ({
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    email,
    name,
    level: "A1",
    joinedAt: `${joined}T10:00:00Z`,
    lastActive: `${last}T09:00:00Z`,
    lessonsStarted: done > 0 ? done + 1 : 0,
    lessonsCompleted: done,
    furthestLessonId: done > 0 ? `a1-${String(Math.min(done, 14)).padStart(2, "0")}` : null,
    inProgressLessonId: null,
    wordsSaved: done * 5,
    quizAnswers: answers,
    quizAccuracy: answers > 0 ? accuracy : null,
    chatMessages: answers > 0 ? 12 : 0,
    speakingAttempts: 0,
  }));
}

export const FIXTURE_LESSON_NAMES = Object.fromEntries(LESSONS.map(([number, title]) => [`a1-${number.padStart(2, "0")}`, `${number}. ${title}`]));

export function fixtureFeedback(): FeedbackItem[] {
  const base = { appVersion: "0.4.2", theme: "light" };
  return [
    { ...base, id: "f1", number: 128, kind: "bug", message: 'Practice on a note would not start.\nI opened the note "Verbs that change" and pressed Quiz me. The button showed a spinner and then nothing happened.', page: "/practice", browser: "Safari 18 on iPhone", viewport: "390x844", status: "new", createdAt: "2026-10-27T08:00:00Z", learnerId: "00000000-0000-4000-8000-000000000010", email: "mei.chen@example.com" },
    { ...base, id: "f2", number: 127, kind: "idea", message: "Could the scene play a bit slower the first time?\nI like the voices but Frau Schulz is fast for me.", page: "/learn/a1-07", browser: "Chrome 130", viewport: "1440x900", theme: "dark", status: "new", createdAt: "2026-10-26T08:00:00Z", learnerId: "00000000-0000-4000-8000-000000000011", email: "tom.obrien@example.com" },
    { ...base, id: "f3", number: 126, kind: "bug", message: "The map in Lesson 1 covers the Continue button.\nOn my small phone I had to turn it sideways to carry on.", page: "/learn/a1-01", browser: "Chrome 129 on Android", viewport: "360x740", theme: "dark", status: "new", createdAt: "2026-10-25T08:00:00Z", learnerId: "00000000-0000-4000-8000-000000000012", email: "d.okafor@example.com" },
  ];
}
