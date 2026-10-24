import Link from "next/link";
import { ArrowRight, Check, Clock, Flag, ListChecks, Lock } from "lucide-react";
import { Avatar } from "@/components/learn/Avatar";
import { German } from "@/components/learn/German";
import { LABEL } from "@/components/learn/styles";
import { buttonVariants } from "@/components/ui/button";
import type { LessonView, ModuleView } from "@/lib/learn/course-view";
import { cn } from "@/lib/utils";
import { checkpointTitle, startLabel } from "./course-helpers";

/** The one filled button on the screen. A locked lesson shows it disabled, with the word "Locked". */
export function StartButton({ lesson, short = false, className }: { lesson: LessonView; short?: boolean; className?: string }) {
  if (lesson.status === "locked") {
    return (
      <button type="button" disabled className={cn(buttonVariants({ size: "lg" }), "w-full", className)}>
        <Lock aria-hidden /> Locked
      </button>
    );
  }
  return (
    <Link href={`/learn/${lesson.id}`} className={cn(buttonVariants({ size: "lg", variant: lesson.status === "completed" ? "outline" : "default" }), "w-full", className)}>
      {startLabel(lesson, short)} <ArrowRight aria-hidden />
    </Link>
  );
}

/** The chosen lesson on wide and tablet screens: its goal, who you meet, what you will learn and the one button to start it. */
export function LessonCard({ lesson, isNext }: { lesson: LessonView; isNext: boolean }) {
  const locked = lesson.status === "locked";
  return (
    <section aria-labelledby="lesson-heading" className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="space-y-2 bg-brand-wash p-5">
        <p className="text-label uppercase text-brand-ink">
          {isNext ? "Up next · " : ""}
          {lesson.isExtra ? "Extra " : "Lesson "}
          {lesson.number}
        </p>
        <h2 id="lesson-heading" className="text-title">
          <German>{lesson.title}</German>
        </h2>
        <p>{lesson.goal}</p>
        {lesson.cast.length > 0 && (
          <div className="flex items-center gap-3 pt-1">
            <span className="text-sm text-ink-2">With</span>
            <ul className="flex -space-x-2" aria-label="Who you will meet">
              {lesson.cast.map((who) => (
                <li key={who}>
                  <Avatar who={who} mood="happy" size={36} className="rounded-full ring-2 ring-surface" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="space-y-4 p-5">
        {lesson.words.length > 0 && (
          <div className="space-y-2">
            <p className={LABEL}>You&apos;ll learn</p>
            <ul className="flex flex-wrap gap-2">
              {lesson.words.map((word) => (
                <li key={word} className="rounded-full border border-line px-3 py-1 text-sm">
                  <German>{word}</German>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="space-y-1 text-sm text-ink-2">
          <span className="flex items-center gap-1.5">
            <Clock size={14} aria-hidden /> {lesson.minutes} minutes
          </span>
          <span className="flex items-center gap-1.5">
            <ListChecks size={14} aria-hidden /> {lesson.stepCount} steps{lesson.questionCount > 0 ? ` + ${lesson.questionCount}-question quiz` : ""}
          </span>
        </p>
        <StartButton lesson={lesson} />
        {locked && (
          <p className="text-sm text-ink-2">
            You can look at this lesson, but it opens once you finish {lesson.lockedBy ? `Lesson ${lesson.lockedBy.number}, ${lesson.lockedBy.title}` : "the lesson before it"}.
          </p>
        )}
      </div>
    </section>
  );
}

/** The card for the module's checkpoint: the real-world task. It has no button; it is a goal to try after the lessons. */
export function CheckpointCard({ module }: { module: ModuleView }) {
  return (
    <section aria-labelledby="lesson-heading" className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="space-y-2 bg-brand-wash p-5">
        <p className="text-label uppercase text-brand-ink">Module {module.number} checkpoint</p>
        <h2 id="lesson-heading" className="text-title">
          {checkpointTitle(module.task)}
        </h2>
        <p>A real-world task to try once the lessons of this module are done.</p>
      </div>
      <p className="flex items-start gap-2 p-5 text-sm text-ink-2">
        {module.isComplete ? <Check size={16} aria-hidden className="mt-0.5 shrink-0" /> : <Flag size={16} aria-hidden className="mt-0.5 shrink-0" />}
        {module.isComplete ? "You have finished every lesson in this module. Try the task in real life." : "Finish the lessons in this module, then try the task in real life."}
      </p>
    </section>
  );
}

/** Below the wide layout the chosen lesson is always one tap away, in a bar that stays under the scrolling page. */
export function MobileBar({ lesson, module, isNext }: { lesson: LessonView | null; module: ModuleView; isNext: boolean }) {
  return (
    <div className="-mx-4 shrink-0 border-t border-line bg-bg px-4 py-3 md:-mx-8 md:px-8 lg:hidden">
      <div className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3">
        <div className="min-w-0 flex-1">
          {lesson ? (
            <>
              <p className={LABEL}>
                {isNext ? "Up next · " : ""}
                {lesson.isExtra ? "Extra " : "Lesson "}
                {lesson.number}
              </p>
              <p className="truncate font-bold">
                <German>{lesson.title}</German>
              </p>
              <p className="truncate text-sm text-ink-2">
                {lesson.minutes} min{lesson.questionCount > 0 ? ` · ${lesson.stepCount} steps + quiz` : ""}
              </p>
            </>
          ) : (
            <>
              <p className={LABEL}>Module {module.number} checkpoint</p>
              <p className="line-clamp-2 font-bold">{checkpointTitle(module.task)}</p>
            </>
          )}
        </div>
        {lesson && <StartButton lesson={lesson} short className="w-auto shrink-0" />}
      </div>
    </div>
  );
}
