import Link from "next/link";
import { PageContainer } from "@/components/PageContainer";
import { ProgressSummaryCard } from "@/components/ProgressSummaryCard";
import { Button } from "@/components/ui/button";
import { logger } from "@/lib/logger";
import { getAllNotes } from "@/lib/notes/notes";
import { weakTopicInsight } from "@/lib/progress/insight";
import { loadActivity, type Activity } from "@/lib/progress/load-progress";
import { loadWeakTopics } from "@/lib/progress/load-weak-topics";
import { requireProfile } from "@/lib/profile/queries";
import { isPractiseTopic, topicAvailability } from "@/lib/quiz/targets";
import { createClient } from "@/lib/supabase/server";
import { getTimeZone } from "@/lib/time/timezone";
import { getSavedWords } from "@/lib/words/saved-words";

export const metadata = { title: "Today" };

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

export default async function TodayPage() {
  const { profile } = await requireProfile();
  const supabase = await createClient();
  const timeZone = await getTimeZone();

  // Either piece can fail without taking the page down: it just leaves that card out.
  const [activity, weak, words, notes] = await Promise.all([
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
  ]);

  // The most important weak topic that can be practised today.
  const availability = topicAvailability(words, notes);
  const focus = weak.find((entry) => isPractiseTopic(entry.topic) && availability[entry.topic].available);

  return (
    <PageContainer className="space-y-6">
      <section className="space-y-2">
        <h1 className="font-german text-title-lg">
          <span lang="de">Hallo</span>, {profile?.display_name}!
        </h1>
        <p className="text-muted-foreground">
          Your goal is {profile?.daily_goal_minutes} minutes a day. Your next lesson and the words to review will show
          up here in a later milestone.
        </p>
      </section>

      {focus && (
        <section aria-labelledby="today-focus" className="space-y-3 rounded-lg border border-line bg-surface p-5 md:p-6">
          <h2 id="today-focus" className={LABEL}>
            Worth a few minutes
          </h2>
          <p className="text-title">{weakTopicInsight(focus)}</p>
          <Button asChild variant="outline">
            <Link href={`/practice?topic=${encodeURIComponent(focus.topic)}`}>
              Practise {focus.topic.toLowerCase()}
            </Link>
          </Button>
        </section>
      )}

      {activity && (
        <ProgressSummaryCard
          streak={activity.streak}
          daysThisWeek={activity.daysThisWeek}
          hasHistory={activity.hasHistory}
          href="/progress"
        />
      )}
    </PageContainer>
  );
}
