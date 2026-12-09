import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { German } from "@/components/learn/German";
import { Button } from "@/components/ui/button";
import type { NextLesson } from "@/lib/learn/next-lesson";
import { lessonName } from "@/lib/content/lesson-id";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/** Today's one filled button: the next lesson of the course, or the one the learner has started. */
export function NextLessonCard({ lesson }: { lesson: NextLesson }) {
  const resuming = lesson.status === "started";
  return (
    <section aria-labelledby="next-lesson" className="space-y-3 rounded-lg border border-line bg-surface p-5 md:p-6">
      <h2 id="next-lesson" className={LABEL}>
        {resuming ? "Pick up where you left off" : "Your next lesson"}
      </h2>
      <p className="text-title">
        {lessonName(lesson)}: <German>{lesson.title}</German>
      </p>
      <p className="text-ink-2">{lesson.goal}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button asChild>
          <Link href={`/learn/${lesson.id}`}>
            {resuming ? "Continue lesson" : "Start lesson"} <ArrowRight aria-hidden />
          </Link>
        </Button>
        <span className="text-sm text-ink-2">About {lesson.minutes} minutes</span>
      </div>
    </section>
  );
}
