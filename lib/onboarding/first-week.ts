import type { SupabaseClient } from "@supabase/supabase-js";
import { logger } from "@/lib/logger";
import { MIN_QUIZ_WORDS } from "@/lib/quiz/config";

// "Your first week" (PRD 8.15): a short checklist on Today that names the four things a new learner can do. It ticks from what the
// learner actually did, so it needs no storage of its own, and it goes away when everything is done or after two weeks.

/** The lesson a new learner is sent to when onboarding ends: the short, skippable warm-up. */
export const FIRST_LESSON_ID = "a1-00";

/** The card is shown for this many days after the account is made. */
export const FIRST_WEEK_DAYS = 14;

export type FirstWeekItem = {
  id: "lesson" | "word" | "tutor" | "quiz";
  label: string;
  hint: string;
  href: string;
  isDone: boolean;
};

export type FirstWeekActivity = {
  /** Any lesson has been started or finished. */
  hasStartedLesson: boolean;
  savedWords: number;
  hasAskedTutor: boolean;
  hasTriedQuiz: boolean;
};

export function buildFirstWeekItems(activity: FirstWeekActivity, nextLessonId: string | null): FirstWeekItem[] {
  return [
    {
      id: "lesson",
      label: "Start a lesson",
      hint: "Lesson 0 is a short warm-up, and you can skip it.",
      href: `/learn/${nextLessonId ?? FIRST_LESSON_ID}`,
      isDone: activity.hasStartedLesson,
    },
    {
      id: "word",
      label: "Save your first word",
      hint: "Look a word up in the Dictionary and save it.",
      href: "/dictionary",
      isDone: activity.savedWords > 0,
    },
    {
      id: "tutor",
      label: "Ask the tutor a question",
      hint: "Ask about a sentence or a rule you want to understand.",
      href: "/ask",
      isDone: activity.hasAskedTutor,
    },
    {
      id: "quiz",
      label: "Try a quiz",
      hint: `A quiz needs at least ${MIN_QUIZ_WORDS} saved words.`,
      href: "/practice",
      isDone: activity.hasTriedQuiz,
    },
  ];
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whether the account is young enough for the card. A missing date means no card, never a card for everyone. */
export function isWithinFirstWeek(accountCreatedAt: string | undefined, now = Date.now()): boolean {
  if (!accountCreatedAt) return false;
  const created = Date.parse(accountCreatedAt);
  return Number.isFinite(created) && now - created <= FIRST_WEEK_DAYS * DAY_MS;
}

/** Shown while something is still to do. */
export function shouldShowFirstWeek(items: FirstWeekItem[]): boolean {
  return items.some((item) => !item.isDone);
}

/**
 * The two things Today does not already load: whether the learner has asked the tutor anything, and whether they have finished a
 * Practice quiz question (lesson questions do not count). A failed query counts as "not done" and never breaks the page.
 */
export async function loadFirstWeekActivity(supabase: SupabaseClient): Promise<Pick<FirstWeekActivity, "hasAskedTutor" | "hasTriedQuiz">> {
  const [chat, quiz] = await Promise.all([
    supabase.from("chat_messages").select("id").eq("role", "user").limit(1),
    supabase.from("quiz_attempts").select("id").is("lesson_id", null).limit(1),
  ]);
  if (chat.error) logger.error("first week chat check failed", { code: chat.error.code });
  if (quiz.error) logger.error("first week quiz check failed", { code: quiz.error.code });
  return { hasAskedTutor: (chat.data?.length ?? 0) > 0, hasTriedQuiz: (quiz.data?.length ?? 0) > 0 };
}
