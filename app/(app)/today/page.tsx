import Link from "next/link";
import { FirstWeekCard } from "@/components/FirstWeekCard";
import { NextLessonCard } from "@/components/NextLessonCard";
import { NextStepCard } from "@/components/NextStepCard";
import { PageContainer } from "@/components/PageContainer";
import { ProgressSummaryCard } from "@/components/ProgressSummaryCard";
import { RecentlySavedCard } from "@/components/RecentlySavedCard";
import { Button } from "@/components/ui/button";
import { resolveLevel } from "@/lib/learn/learner-level";
import { nextLessonFor } from "@/lib/learn/next-lesson";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { logger } from "@/lib/logger";
import { getAllNotes } from "@/lib/notes/notes";
import { noteUnlock, unlockedNotes } from "@/lib/notes/unlock";
import { buildFirstWeekItems, isWithinFirstWeek, loadFirstWeekActivity, shouldShowFirstWeek } from "@/lib/onboarding/first-week";
import { weakTopicInsight } from "@/lib/progress/insight";
import { loadActivity, type Activity } from "@/lib/progress/load-progress";
import { loadWeakTopics } from "@/lib/progress/load-weak-topics";
import { requireProfile } from "@/lib/profile/queries";
import { nextStep } from "@/lib/quiz/next-step";
import { isPracticeTopic, topicAvailability } from "@/lib/quiz/targets";
import { createClient } from "@/lib/supabase/server";
import { getTimeZone } from "@/lib/time/timezone";
import { getRecentWords, getWordCounts } from "@/lib/words/word-counts";
import { topicName } from "@/lib/notes/config";

export const metadata = { title: "Today" };

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";
const RECENT_WORDS = 4;

export default async function TodayPage() {
  const { user, profile } = await requireProfile();
  const supabase = await createClient();
  const timeZone = await getTimeZone();

  // Either piece can fail without taking the page down: it just leaves that card out.
  // The first-week card only asks its two extra questions while the account is young.
  const isNewLearner = isWithinFirstWeek(user.created_at);
  const [activity, weak, counts, recentWords, allNotes, lessonProgress, firstWeekActivity] = await Promise.all([
    loadActivity(supabase, timeZone).catch((error): Activity | null => {
      logger.error("activity failed", { type: String(error) });
      return null;
    }),
    loadWeakTopics(supabase).catch((error) => {
      logger.error("weak topics failed", { type: String(error) });
      return [];
    }),
    getWordCounts(supabase),
    getRecentWords(supabase, RECENT_WORDS),
    getAllNotes(supabase),
    getLessonProgress(supabase),
    isNewLearner ? loadFirstWeekActivity(supabase) : null,
  ]);
  const nextLesson = nextLessonFor(lessonProgress, resolveLevel(profile?.level));
  const firstWeekItems = firstWeekActivity
    ? buildFirstWeekItems({ ...firstWeekActivity, hasStartedLesson: lessonProgress.length > 0, savedWords: counts.total }, nextLesson?.id ?? null)
    : [];

  // The most important weak topic that can be practiced today.
  const availability = topicAvailability(counts, unlockedNotes(allNotes, noteUnlock(lessonProgress, profile?.level)));
  const focus = weak.find((entry) => isPracticeTopic(entry.topic) && availability[entry.topic].available);

  return (
    <PageContainer className="max-w-6xl space-y-6">
      <header className="space-y-2">
        <h1 className="font-german text-title-lg">
          <span lang="de">Hallo</span>, {profile?.display_name}!
        </h1>
        <p className="text-ink-2">Here is what is worth your time today.</p>
      </header>

      {/* Phones read top to bottom in this order; from lg the second group sits in a column on the right. */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          {nextLesson && <NextLessonCard lesson={nextLesson} />}
          {/* New learners see the first-week checklist right under the lesson, before the next-step card. */}
          {shouldShowFirstWeek(firstWeekItems) && <FirstWeekCard items={firstWeekItems} userId={user.id} />}
          <NextStepCard step={nextStep(counts.total, counts.due)} quiet={Boolean(nextLesson)} />

          {focus && (
            <section aria-labelledby="today-focus" className="space-y-3 rounded-lg border border-line bg-surface p-5 md:p-6">
              <h2 id="today-focus" className={LABEL}>
                Worth a few minutes
              </h2>
              <p className="text-title">{weakTopicInsight(focus)}</p>
              <Button asChild variant="outline">
                <Link href={`/practice?topic=${encodeURIComponent(focus.topic)}`}>
                  Practice {topicName(focus.topic).toLowerCase()}
                </Link>
              </Button>
            </section>
          )}
        </div>

        <div className="space-y-6">
          {activity && (
            <ProgressSummaryCard
              streak={activity.streak}
              daysThisWeek={activity.daysThisWeek}
              hasHistory={activity.hasHistory}
              href="/progress"
            />
          )}
          <RecentlySavedCard words={recentWords} total={counts.total} />
        </div>
      </div>
    </PageContainer>
  );
}
