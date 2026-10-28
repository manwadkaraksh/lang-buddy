import type { ProgressRow } from "@/lib/admin/learners";

// The learner journey: how many of the learners reach each stage, from signing up to finishing the first module.

export type FunnelStage = {
  key: "signed_up" | "finished_setup" | "opened_lesson" | "finished_lesson" | "finished_module_1";
  label: string;
  count: number;
  /** Share of everyone who signed up, as a whole percent. */
  percent: number;
  /** How many fewer than the stage before, or null for the first stage. */
  fewerThanBefore: number | null;
  /** True for the stage with the largest drop from the stage before. */
  isBiggestDrop: boolean;
};

export type FunnelInput = {
  /** Accounts, and how many of them finished setup (have a name). */
  signedUp: number;
  finishedSetup: number;
  progress: ProgressRow[];
  /** The lessons of the first module, in the course. */
  moduleOneLessons: string[];
};

export function buildFunnel({ signedUp, finishedSetup, progress, moduleOneLessons }: FunnelInput): FunnelStage[] {
  const opened = new Set(progress.map((row) => row.user_id));
  const finished = new Set(progress.filter((row) => row.status === "completed").map((row) => row.user_id));
  const doneByUser = new Map<string, Set<string>>();
  for (const row of progress) {
    if (row.status !== "completed") continue;
    doneByUser.set(row.user_id, (doneByUser.get(row.user_id) ?? new Set()).add(row.lesson_id));
  }
  const finishedModule =
    moduleOneLessons.length === 0 ? 0 : [...doneByUser.values()].filter((done) => moduleOneLessons.every((id) => done.has(id))).length;

  const counts: [FunnelStage["key"], string, number][] = [
    ["signed_up", "Signed up", signedUp],
    ["finished_setup", "Finished setup", finishedSetup],
    ["opened_lesson", "Opened a lesson", opened.size],
    ["finished_lesson", "Finished a lesson", finished.size],
    ["finished_module_1", "Finished Module 1", finishedModule],
  ];

  const drops = counts.map(([, , count], index) => (index === 0 ? 0 : counts[index - 1][2] - count));
  const biggest = Math.max(...drops);
  const biggestIndex = biggest > 0 ? drops.indexOf(biggest) : -1;

  return counts.map(([key, label, count], index) => ({
    key,
    label,
    count,
    percent: signedUp > 0 ? Math.round((count / signedUp) * 100) : 0,
    fewerThanBefore: index === 0 ? null : drops[index],
    isBiggestDrop: index === biggestIndex,
  }));
}

/** The sentence over the funnel. */
export function funnelSentence(stages: FunnelStage[]): string {
  const finishedLesson = stages.find((stage) => stage.key === "finished_lesson");
  const moduleOne = stages.find((stage) => stage.key === "finished_module_1");
  if (!finishedLesson || !moduleOne || stages[0].count === 0) return "Nobody has signed up yet.";
  if (finishedLesson.percent >= 50 && moduleOne.percent < 50) return "Most learners finish a lesson. Few have reached the end of Module 1.";
  if (finishedLesson.percent < 50) return "Many learners sign up but do not finish a lesson.";
  return "Most learners who sign up go on to finish Module 1.";
}
