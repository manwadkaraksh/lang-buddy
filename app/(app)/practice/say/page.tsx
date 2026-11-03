import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { redirect } from "next/navigation";
import { BetaTag, SPEAKING_BETA_NOTE } from "@/components/BetaTag";
import { PageContainer } from "@/components/PageContainer";
import { SaySession } from "@/components/SaySession";
import { Button } from "@/components/ui/button";
import { getLesson } from "@/lib/content/load";
import type { Lesson } from "@/lib/content/schema";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { reviewDay } from "@/lib/learn/review";
import { pickSentences } from "@/lib/speech/practice";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Say it" };

/** Practice → Say it: five sentences from lessons the learner has finished, said aloud and scored. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const progress = await getLessonProgress(supabase);
  const lessons = progress.filter((row) => row.status === "completed").flatMap((row) => getLesson(row.lessonId) ?? []) as Lesson[];
  // "Say five more" asks for the next round, which is a different set.
  const round = Math.min(Math.max(Number.parseInt(params.round ?? "0", 10) || 0, 0), 50);
  const sentences = pickSentences(lessons, `${user.id}:say:${reviewDay()}:${round}`);

  return (
    <PageContainer className="max-w-2xl space-y-6">
      <BackLink href="/practice">Practice</BackLink>
      <header className="space-y-2">
        <h1 className="flex flex-wrap items-center gap-3 font-german text-title-lg">
          Say it <BetaTag />
        </h1>
        <p className="text-ink-2">Say sentences from lessons you have finished. It is optional, and nothing here is a test.</p>
        <p className="text-sm text-ink-2">Beta: {SPEAKING_BETA_NOTE}</p>
      </header>
      {sentences.length === 0 ? (
        <section className="space-y-4 rounded-lg border border-line bg-surface p-5 md:p-6">
          <p className="text-title">Finish a lesson first.</p>
          <p className="text-ink-2">Say it uses the sentences from lessons you have completed, so there is something to say.</p>
          <Button asChild>
            <Link href="/learn">Go to Learn</Link>
          </Button>
        </section>
      ) : (
        <SaySession sentences={sentences} nextRound={round + 1} />
      )}
    </PageContainer>
  );
}
