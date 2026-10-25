import Link from "next/link";
import { NextLessonCard } from "@/components/NextLessonCard";
import { NextStepCard } from "@/components/NextStepCard";
import { PageContainer } from "@/components/PageContainer";
import { ProgressSummaryCard } from "@/components/ProgressSummaryCard";
import { RecentlySavedCard } from "@/components/RecentlySavedCard";
import { Button } from "@/components/ui/button";
import { nextLessonFor } from "@/lib/learn/next-lesson";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { logger } from "@/lib/logger";
import { getAllNotes } from "@/lib/notes/notes";
import { weakTopicInsight } from "@/lib/progress/insight";
import { loadActivity, type Activity } from "@/lib/progress/load-progress";
import { loadWeakTopics } from "@/lib/progress/load-weak-topics";
import { requireProfile } from "@/lib/profile/queries";
import { nextStep } from "@/lib/quiz/next-step";
import { countDueWords } from "@/lib/quiz/select-words";
import { isPracticeTopic, topicAvailability } from "@/lib/quiz/targets";
import { createClient } from "@/lib/supabase/server";
import { getTimeZone } from "@/lib/time/timezone";
import { getSavedWords } from "@/lib/words/saved-words";

export const metadata = { title: "Today" };

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";
const RECENT_WORDS = 4;

export default async function TodayPage() {
  const { profile } = await requireProfile();
  const supabase = await createClient();
  const timeZone = await getTimeZone();

  // Either piece can fail without taking the page down: it just leaves that card out.
  const [activity, weak, words, notes, lessonProgress] = await Promise.all([
    loadActivity(supabase, timeZone).catch((error): Activity | null => {
      logger.error("activity failed", { type: String(error) });
      return null;
    }),
    loadWeakTopics(supabase).catch((error) => {
      logger.error("weak topics failed", { type: String(error) });
      return [];
    }),
    getSavedWords(supabase),
    getAllNotes(supabase),
    getLessonProgress(supabase),
  ]);
  const nextLesson = nextLessonFor(lessonProgress);

  // The most important weak topic that can be practiced today.
  const availability = topicAvailability(words, notes);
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
          <NextStepCard step={nextStep(words.length, countDueWords(words))} quiet={Boolean(nextLesson)} />

          {focus && (
            <section aria-labelledby="today-focus" className="space-y-3 rounded-lg border border-line bg-surface p-5 md:p-6">
              <h2 id="today-focus" className={LABEL}>
                Worth a few minutes
              </h2>
              <p className="text-title">{weakTopicInsight(focus)}</p>
              <Button asChild variant="outline">
                <Link href={`/practice?topic=${encodeURIComponent(focus.topic)}`}>
                  Practice {focus.topic.toLowerCase()}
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
          <RecentlySavedCard words={words.slice(0, RECENT_WORDS)} total={words.length} />
        </div>
      </div>
    </PageContainer>
  );
}
