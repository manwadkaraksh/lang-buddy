import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AccuracyByTopic } from "@/components/AccuracyByTopic";
import { SpeakingProgress } from "@/components/SpeakingProgress";
import { FocusNext } from "@/components/FocusNext";
import { LessonRings } from "@/components/LessonRings";
import { FormError } from "@/components/form-error";
import { PageContainer } from "@/components/PageContainer";
import { ProgressCalendar } from "@/components/ProgressCalendar";
import { ProgressSummaryCard } from "@/components/ProgressSummaryCard";
import { Button } from "@/components/ui/button";
import { buildCoursePath } from "@/lib/content/course-progress";
import { getCourse } from "@/lib/content/load";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { logger } from "@/lib/logger";
import { getAllNotes } from "@/lib/notes/notes";
import { completedLessonIds, unlockedNotes } from "@/lib/notes/unlock";
import { buildCalendar, weekSentence } from "@/lib/progress/activity";
import { CALENDAR_WEEKS } from "@/lib/progress/config";
import { weakTopicInsight } from "@/lib/progress/insight";
import { loadProgress, type Progress } from "@/lib/progress/load-progress";
import { loadWeakTopics } from "@/lib/progress/load-weak-topics";
import { loadSpeakingRows, summariseSpeaking } from "@/lib/progress/speaking";
import { topicAvailability } from "@/lib/quiz/targets";
import { createClient } from "@/lib/supabase/server";
import { getTimeZone } from "@/lib/time/timezone";
import { getWordCounts } from "@/lib/words/word-counts";
import { topicName } from "@/lib/notes/config";

export const metadata = { title: "Progress" };

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";
const CARD = "rounded-lg border border-line bg-surface p-5 md:p-6";

/**
 * Progress (PRD 8.12), reached from the card on Today. Insight first, number second, chart last:
 * this week in one sentence, the streak and weekly goal, what to focus on next, the calendar, then accuracy and words.
 */
export default async function Page() {
  const supabase = await createClient();
  const timeZone = await getTimeZone();

  let progress: Progress;
  try {
    progress = await loadProgress(supabase, timeZone);
  } catch (error) {
    logger.error("progress failed", { type: String(error) });
    return (
      <PageContainer className="space-y-6">
        <h1 className="font-german text-title-lg">Progress</h1>
        <FormError>We couldn&apos;t load your progress. Try again in a moment.</FormError>
      </PageContainer>
    );
  }

  const [counts, allNotes, weak, lessonProgress, speakingRows] = await Promise.all([
    getWordCounts(supabase),
    getAllNotes(supabase),
    // Without the ranking the page just has no Focus next card.
    loadWeakTopics(supabase).catch((error) => {
      logger.error("weak topics failed", { type: String(error) });
      return [];
    }),
    getLessonProgress(supabase),
    // Without the history (or before migration 0022) the card just says where to start.
    loadSpeakingRows(supabase, progress.today).catch((error) => {
      logger.error("speaking history failed", { type: String(error) });
      return [];
    }),
  ]);
  const speaking = summariseSpeaking(speakingRows, timeZone, progress.today);
  const coursePath = buildCoursePath(getCourse(), lessonProgress);

  return (
    <PageContainer className="max-w-6xl space-y-6">
      <Link
        href="/today"
        className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-semibold text-brand-ink hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <ArrowLeft size={16} aria-hidden /> Today
      </Link>

      <header className="space-y-2">
        <h1 className="font-german text-title-lg">Progress</h1>
        <p className="text-title">
          {weekSentence({
            days: progress.daysThisWeek,
            answers: progress.answersThisWeek,
            words: progress.wordsThisWeek,
            lessons: progress.lessonsThisWeek,
            hasHistory: progress.hasHistory,
          })}
        </p>
      </header>

      {/* DOM order is the phone order: week and focus, the calendar and accuracy, then words. From lg the week and
          focus sit in the right column with the words card under them, and the calendar column spans beside them. */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_auto_1fr]">
        <div className="space-y-6 lg:col-start-2 lg:row-start-1">
          <ProgressSummaryCard streak={progress.streak} daysThisWeek={progress.daysThisWeek} hasHistory={progress.hasHistory} />

          <FocusNext
            weakTopics={weak.map((entry) => ({ topic: entry.topic, insight: weakTopicInsight(entry) }))}
            availability={topicAvailability(counts, unlockedNotes(allNotes, completedLessonIds(lessonProgress)))}
            speakingHref="/practice/say"
            action={(topic) => (
              <Button asChild variant="outline" size="sm">
                <Link href={`/practice?topic=${encodeURIComponent(topic)}`}>
                  Practice<span className="sr-only"> {topicName(topic)}</span>
                </Link>
              </Button>
            )}
          />
        </div>

        <div className="space-y-6 lg:col-start-1 lg:row-span-3 lg:row-start-1">
          <ProgressCalendar weeks={buildCalendar(progress.activeDays, progress.today, CALENDAR_WEEKS)} />
          <LessonRings modules={coursePath.modules} />
          <AccuracyByTopic accuracy={progress.accuracy} />
          <SpeakingProgress summary={speaking} />
        </div>

        <section aria-labelledby="words" className={`${CARD} space-y-3 lg:col-start-2 lg:row-start-2`}>
          <h2 id="words" className={LABEL}>
            Words
          </h2>
          <p>
            <strong className="text-title">{progress.wordsTotal}</strong>{" "}
            <span className="text-ink-2">
              {progress.wordsTotal === 1 ? "word" : "words"} saved, {progress.wordsThisWeek} this week.
            </span>
          </p>
          <Link
            href="/collection"
            className="inline-flex min-h-11 items-center font-semibold text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            Open your Collection
          </Link>
        </section>
      </div>
    </PageContainer>
  );
}
