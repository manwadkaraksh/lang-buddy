"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, Flag, ListChecks, Lock, Play } from "lucide-react";
import "@/components/learn/learn.css"; // the avatar colours
import { Avatar } from "@/components/learn/Avatar";
import { German } from "@/components/learn/German";
import { FOCUS_RING, LABEL } from "@/components/learn/styles";
import { buttonVariants } from "@/components/ui/button";
import type { CourseView as CourseViewData, LessonView, ModuleView } from "@/lib/learn/course-view";
import { cn } from "@/lib/utils";

const MODULE_STATUS_LABEL: Record<ModuleView["status"], string> = {
  done: "Done",
  "in-progress": "In progress",
  "start-here": "Start here",
  later: "Later",
};

function lessonLabel(lesson: LessonView): string {
  const state = { locked: "Locked", available: "Ready to start", started: "In progress", completed: "Completed" }[lesson.status];
  return `${lesson.isExtra ? "Extra" : "Lesson"} ${lesson.number}: ${lesson.title}. ${state}.`;
}

/** The course map: module cards, a winding path of lessons for the chosen module, and a panel for the chosen lesson. */
export function CourseView({ course }: { course: CourseViewData }) {
  const nextLesson = course.modules.flatMap((module) => module.lessons).find((lesson) => lesson.id === course.nextLessonId) ?? null;
  const startModule = course.modules.find((module) => module.lessons.some((lesson) => lesson.id === nextLesson?.id)) ?? course.modules[course.modules.length - 1];
  const [moduleId, setModuleId] = useState(startModule.id);
  const [lessonId, setLessonId] = useState<string | null>(nextLesson?.id ?? startModule.lessons[0]?.id ?? null);

  const current = course.modules.find((m) => m.id === moduleId) ?? startModule;
  const lesson = current.lessons.find((l) => l.id === lessonId) ?? current.lessons.find((l) => l.id === nextLesson?.id) ?? current.lessons[0] ?? null;
  const percent = course.total === 0 ? 0 : Math.round((course.completed / course.total) * 100);

  const chooseModule = (target: ModuleView) => {
    setModuleId(target.id);
    // Show the lesson to do next if it is in this module, otherwise the first one.
    setLessonId((target.lessons.find((l) => l.id === nextLesson?.id) ?? target.lessons.find((l) => l.status === "started" || l.status === "available") ?? target.lessons[0])?.id ?? null);
  };

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <p className="inline-flex rounded-full bg-brand-wash px-3 py-1 text-label uppercase text-brand-ink">{course.level} · Beginner</p>
        <h1 className="text-title-lg">{course.title}</h1>
        <p className="text-ink-2">
          {course.modules.length} modules · {course.total} lessons · {course.completed} done
        </p>
        <div
          role="progressbar"
          aria-label="Course progress"
          aria-valuemin={0}
          aria-valuemax={course.total}
          aria-valuenow={course.completed}
          className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-secondary"
        >
          <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
        </div>
      </header>

      <section aria-labelledby="modules-heading" className="space-y-2">
        <h2 id="modules-heading" className={LABEL}>
          Modules
        </h2>
        <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] lg:overflow-visible">
          {course.modules.map((item) => {
            const selected = item.id === current.id;
            return (
              <li key={item.id} className="w-56 shrink-0 lg:w-auto">
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => chooseModule(item)}
                  className={cn(
                    "flex h-full w-full flex-col gap-1 rounded-lg border px-4 py-3 text-left",
                    selected ? "border-brand bg-brand-wash" : "border-line bg-surface hover:bg-secondary/50",
                    FOCUS_RING,
                  )}
                >
                  <span className="flex items-center justify-between gap-2 text-label uppercase text-ink-2">
                    <span className="whitespace-nowrap">Module {item.number}</span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      {item.status === "later" && <Lock size={12} aria-hidden />}
                      {item.status === "done" && <Check size={12} aria-hidden />}
                      {MODULE_STATUS_LABEL[item.status]}
                    </span>
                  </span>
                  <span className="text-base font-extrabold leading-tight">{item.title}</span>
                  <span className="mt-auto pt-1 text-sm text-ink-2">
                    {item.completed} of {item.total} lessons
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="module-heading" className="min-w-0 rounded-lg border border-line bg-surface p-5 md:p-6">
          <p className={LABEL}>
            Module {current.number} · {current.lessons.length} lessons
          </p>
          <h2 id="module-heading" className="mt-1 text-title">
            {current.title}
          </h2>
          <p className="mt-2 max-w-prose text-ink-2">{current.description}</p>
          <LessonPath course={current} nextLessonId={course.nextLessonId} selectedId={lesson?.id ?? null} onSelect={setLessonId} />
        </section>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">{lesson && <LessonPanel lesson={lesson} isNext={lesson.id === course.nextLessonId} />}
          <p className="flex gap-2 rounded-lg border border-dashed border-line p-4 text-sm text-ink-2">
            <ListChecks size={16} aria-hidden className="mt-0.5 shrink-0" />
            <span>Lessons open in order, so each one builds on the last. Extras are optional. Every module ends with a checkpoint: a real-world task to try.</span>
          </p>
        </aside>
      </div>

      {/* On phones the next step is always one tap away, pinned above the tab bar. */}
      {lesson && <MobileBar lesson={lesson} isNext={lesson.id === course.nextLessonId} />}
    </div>
  );
}

// The path winds a little, in the left part of its width; the labels sit in a column beside it, so each lesson takes one short row.
const WINDING = [14, 24, 32, 24, 14, 6]; // node centre, share of the width, one per row
const ROW = 72; // px per row
const NODE = 48; // px, the node circle
const LABEL_AT = 44; // share of the width where the labels start

function LessonPath({ course, nextLessonId, selectedId, onSelect }: { course: ModuleView; nextLessonId: string | null; selectedId: string | null; onSelect: (id: string) => void }) {
  const rows = course.lessons.length;
  const height = rows * ROW;
  const center = (index: number) => ({ x: WINDING[index % WINDING.length], y: index * ROW + NODE / 2 });
  const segments = Array.from({ length: Math.max(rows - 1, 0) }, (_, i) => {
    const from = center(i);
    const to = center(i + 1);
    return `M${from.x} ${from.y} C${from.x} ${from.y + ROW * 0.55} ${to.x} ${to.y - ROW * 0.55} ${to.x} ${to.y}`;
  });

  return (
    <div className="mt-5 space-y-3">
      <div className="relative mx-auto w-full max-w-md" style={{ height }}>
        <svg aria-hidden viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {segments.map((d, i) => (
            <path key={i} d={d} fill="none" className="stroke-line" strokeWidth="3" strokeDasharray="1 8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        <ol className="contents">
          {course.lessons.map((lesson, i) => {
            const isNext = lesson.id === nextLessonId;
            const at = center(i);
            const selected = lesson.id === selectedId;
            const size = lesson.isExtra ? 40 : NODE;
            return (
              <li key={lesson.id} className="absolute inset-x-0" style={{ top: i * ROW, height: NODE }}>
                <button
                  type="button"
                  onClick={() => onSelect(lesson.id)}
                  aria-label={lessonLabel(lesson)}
                  aria-current={selected ? "true" : undefined}
                  style={{ left: `${at.x}%`, top: (NODE - size) / 2, width: size, height: size }}
                  className={cn(
                    "absolute grid -translate-x-1/2 place-items-center rounded-full border-2 font-bold",
                    lesson.isExtra ? "text-sm" : "text-lg",
                    lesson.status === "completed" && "border-brand bg-brand-wash text-brand-ink",
                    lesson.status === "locked" && "border-line bg-secondary text-ink-2",
                    (lesson.status === "available" || lesson.status === "started") && !isNext && "border-brand bg-surface text-brand-ink",
                    isNext && "border-brand bg-brand text-brand-foreground ring-4 ring-brand/20",
                    selected && !isNext && "ring-4 ring-brand/20",
                    FOCUS_RING,
                  )}
                >
                  {lesson.status === "completed" ? <Check size={20} aria-hidden /> : lesson.status === "locked" ? <Lock size={16} aria-hidden /> : isNext ? <Play size={20} aria-hidden /> : <span aria-hidden>{lesson.number}</span>}
                </button>
                <div className={cn("absolute right-0 flex min-w-0 flex-col justify-center", isNext && "pr-11")} style={{ left: `${LABEL_AT}%`, top: 0, minHeight: NODE }}>
                  <span className="text-sm font-bold leading-tight">
                    {lesson.isExtra ? "" : `${lesson.number}. `}
                    {lesson.title}
                  </span>
                  <span className="text-xs text-ink-2">
                    {lesson.isExtra && "Extra · "}
                    {lesson.minutes} min
                    {lesson.status === "locked" && " · Locked"}
                    {lesson.status === "started" && " · In progress"}
                    {lesson.status === "completed" && lesson.bestScore !== null && ` · ${lesson.bestScore}/${lesson.questionCount}`}
                  </span>
                </div>
                {isNext && (
                  <span className="absolute right-0 top-1" aria-hidden title="Los geht's!">
                    <Avatar who="maya" mood="happy" size={40} decorative />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="mx-auto flex max-w-md items-start gap-3 rounded-md border border-dashed border-line p-3">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-full border-2 border-dashed", course.isComplete ? "border-brand bg-brand-wash text-brand-ink" : "border-line text-ink-2")}>
          {course.isComplete ? <Check size={18} aria-hidden /> : <Flag size={16} aria-hidden />}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold">{course.isComplete ? "Checkpoint reached" : "Checkpoint"}</p>
          <p className="text-xs text-ink-2">{course.task}</p>
        </div>
      </div>
    </div>
  );
}

/** The right-hand panel: the chosen lesson, what you will learn in it and the one button to start it. */
function LessonPanel({ lesson, isNext }: { lesson: LessonView; isNext: boolean }) {
  const locked = lesson.status === "locked";
  return (
    <section aria-labelledby="lesson-heading" className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="space-y-2 bg-brand-wash p-5">
        <p className={LABEL}>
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
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <Clock size={14} aria-hidden /> {lesson.minutes} minutes
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ListChecks size={14} aria-hidden /> {lesson.stepCount} steps{lesson.questionCount > 0 ? ` + ${lesson.questionCount}-question quiz` : ""}
          </span>
        </p>
        <div className="hidden lg:block">
          <StartButton lesson={lesson} />
        </div>
        {locked && (
          <p className="text-sm text-ink-2">
            You can look at this lesson, but it opens once you finish {lesson.lockedBy ? `Lesson ${lesson.lockedBy.number}, ${lesson.lockedBy.title}` : "the lesson before it"}.
          </p>
        )}
      </div>
    </section>
  );
}

function startLabel(lesson: LessonView): string {
  if (lesson.status === "started") return "Continue lesson";
  if (lesson.status === "completed") return "Review lesson";
  return "Start lesson";
}

/** The one filled button on the screen. A locked lesson shows it disabled, with the word "Locked". */
function StartButton({ lesson, className }: { lesson: LessonView; className?: string }) {
  if (lesson.status === "locked") {
    return (
      <button type="button" disabled className={cn(buttonVariants({ size: "lg" }), "w-full", className)}>
        <Lock aria-hidden /> Locked
      </button>
    );
  }
  return (
    <Link href={`/learn/${lesson.id}`} className={cn(buttonVariants({ size: "lg", variant: lesson.status === "completed" ? "outline" : "default" }), "w-full", className)}>
      {startLabel(lesson)} <ArrowRight aria-hidden />
    </Link>
  );
}

function MobileBar({ lesson, isNext }: { lesson: LessonView; isNext: boolean }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-surface px-4 py-3 lg:hidden">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className={LABEL}>
            {isNext ? "Up next · " : ""}
            {lesson.isExtra ? "Extra " : "Lesson "}
            {lesson.number}
          </p>
          <p className="truncate font-bold">
            <German>{lesson.title}</German>
          </p>
          <p className="truncate text-sm text-ink-2">{lesson.minutes} min</p>
        </div>
        <StartButton lesson={lesson} className="w-auto shrink-0" />
      </div>
    </div>
  );
}
