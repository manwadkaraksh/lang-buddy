import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AccuracyByTopic } from "@/components/AccuracyByTopic";
import { FocusNext } from "@/components/FocusNext";
import { FormError } from "@/components/form-error";
import { PageContainer } from "@/components/PageContainer";
import { ProgressCalendar } from "@/components/ProgressCalendar";
import { ProgressSummaryCard } from "@/components/ProgressSummaryCard";
import { Button } from "@/components/ui/button";
import { logger } from "@/lib/logger";
import { getAllNotes } from "@/lib/notes/notes";
import { buildCalendar, weekSentence } from "@/lib/progress/activity";
import { CALENDAR_WEEKS } from "@/lib/progress/config";
import { weakTopicInsight } from "@/lib/progress/insight";
import { loadProgress, type Progress } from "@/lib/progress/load-progress";
import { loadWeakTopics } from "@/lib/progress/load-weak-topics";
import { topicAvailability } from "@/lib/quiz/targets";
import { createClient } from "@/lib/supabase/server";
import { getTimeZone } from "@/lib/time/timezone";
import { getSavedWords } from "@/lib/words/saved-words";

export const metadata = { title: "Progress" };

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";
const CARD = "rounded-lg border border-line bg-surface p-5 md:p-6";

/**
 * Progress (PRD 8.12), reached from the card on Today. Insight first, number second, chart last:
 * this week in one sentence, the streak and weekly goal, what to focus on next, the calendar, then the details.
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

  const [words, notes, weak] = await Promise.all([
    getSavedWords(supabase),
    getAllNotes(supabase),
    // Without the ranking the page just has no Focus next card.
    loadWeakTopics(supabase).catch((error) => {
      logger.error("weak topics failed", { type: String(error) });
      return [];
    }),
  ]);

  return (
    <PageContainer className="space-y-6">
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
            hasHistory: progress.hasHistory,
          })}
        </p>
      </header>

      <ProgressSummaryCard streak={progress.streak} daysThisWeek={progress.daysThisWeek} hasHistory={progress.hasHistory} />

      <FocusNext
        weakTopics={weak.map((entry) => ({ topic: entry.topic, insight: weakTopicInsight(entry) }))}
        availability={topicAvailability(words, notes)}
        action={(topic) => (
          <Button asChild variant="outline" size="sm">
            <Link href={`/practice?topic=${encodeURIComponent(topic)}`}>
              Practise<span className="sr-only"> {topic}</span>
            </Link>
          </Button>
        )}
      />

      <ProgressCalendar weeks={buildCalendar(progress.activeDays, progress.today, CALENDAR_WEEKS)} />

      <section aria-labelledby="details" className={`${CARD} space-y-6`}>
        <h2 id="details" className={LABEL}>
          Details
        </h2>
        <p>
          <strong className="text-title">{progress.wordsTotal}</strong>{" "}
          <span className="text-ink-2">
            {progress.wordsTotal === 1 ? "word" : "words"} saved, {progress.wordsThisWeek} this week
          </span>
        </p>
        <AccuracyByTopic accuracy={progress.accuracy} />
        {progress.accuracy.length === 0 && (
          <p className="text-ink-2">
            Your quiz accuracy by topic will appear here after your first quiz.{" "}
            <Link href="/practice" className="font-semibold text-brand-ink underline underline-offset-4">
              Go to Practice
            </Link>
          </p>
        )}
      </section>
    </PageContainer>
  );
}
